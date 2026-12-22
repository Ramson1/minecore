"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { damp, scrollState, stageProgress } from "@/lib/motion/scroll";

/* ------------------------------------------------------------------ */
/* Layout constants (world units ≈ metres)                             */
/* ------------------------------------------------------------------ */

const AISLE_HALF = 1.68;
const RACK_W = 0.86;
const RACK_H = 2.4;
const RACK_D = 1.04;
const RACKS_PER_SIDE = 22;
const RACK_START_Z = 3.2;
const RACK_STEP = 1.22;
const STRIPS_PER_RACK = 6;

const RACK_Z: number[] = Array.from({ length: RACKS_PER_SIDE }, (_, k) => RACK_START_Z - k * RACK_STEP);
const RACK_COUNT = RACKS_PER_SIDE * 2;
const STRIP_COUNT = RACK_COUNT * STRIPS_PER_RACK;
const LIGHT_COUNT = 16;

/** Deterministic pseudo-random so server and client agree on layout. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Rack bodies — one instanced draw call for the whole hall            */
/* ------------------------------------------------------------------ */

function RackBodies() {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (const side of [-1, 1]) {
      for (const z of RACK_Z) {
        dummy.position.set(side * (AISLE_HALF + RACK_W / 2), RACK_H / 2, z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, RACK_COUNT]} frustumCulled={false}>
      <boxGeometry args={[RACK_W, RACK_H, RACK_D]} />
      <meshStandardMaterial color="#0d253e" roughness={0.58} metalness={0.38} />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* LED strips on the aisle-facing rack faces — two colours per instance */
/* ------------------------------------------------------------------ */

function RackLeds() {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const rand = seeded(1337);
    const gold = new THREE.Color("#d9b66f");
    const ice = new THREE.Color("#8fb6de");
    const dim = new THREE.Color("#2b4a6b");
    let i = 0;
    for (const side of [-1, 1]) {
      for (const z of RACK_Z) {
        for (let s = 0; s < STRIPS_PER_RACK; s++) {
          const y = 0.28 + s * 0.36 + rand() * 0.06;
          dummy.position.set(side * (AISLE_HALF - 0.012), y, z + (rand() - 0.5) * 0.3);
          dummy.scale.set(1, 1, 0.35 + rand() * 0.5);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          const roll = rand();
          mesh.setColorAt(i, roll > 0.82 ? gold : roll > 0.45 ? ice : dim);
          i++;
        }
      }
    }
    dummy.scale.set(1, 1, 1);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, STRIP_COUNT]} frustumCulled={false}>
      <boxGeometry args={[0.016, 0.022, 0.72]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* Overhead light bars + floor guide lines                            */
/* ------------------------------------------------------------------ */

function CeilingBars() {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let k = 0; k < LIGHT_COUNT; k++) {
      dummy.position.set(0, 3.05, 2 - k * 2.6);
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, LIGHT_COUNT]} frustumCulled={false}>
      <boxGeometry args={[1.5, 0.035, 0.16]} />
      <meshBasicMaterial color="#7ea3cc" toneMapped={false} transparent opacity={0.6} />
    </instancedMesh>
  );
}

function FloorGuides() {
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (AISLE_HALF - 0.42), 0.012, -16]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, 60]} />
          <meshBasicMaterial color="#b58a4a" toneMapped={false} transparent opacity={0.75} />
        </mesh>
      ))}
      {/* second, wider soft band = cheap light spill on the floor */}
      {[-1, 1].map((side) => (
        <mesh key={`band-${side}`} position={[side * (AISLE_HALF - 0.42), 0.008, -16]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.36, 60]} />
          <meshBasicMaterial color="#b58a4a" toneMapped={false} transparent opacity={0.06} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Drifting dust particles                                             */
/* ------------------------------------------------------------------ */

const DUST_COUNT = 320;

function Dust() {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const rand = seeded(4242);
    const arr = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      arr[i * 3] = (rand() - 0.5) * 5.2;
      arr[i * 3 + 1] = rand() * 3.4;
      arr[i * 3 + 2] = 6 - rand() * 40;
    }
    return arr;
  }, []);

  useFrame((state) => {
    const pts = ref.current;
    if (!pts) return;
    const t = state.clock.elapsedTime;
    pts.position.y = Math.sin(t * 0.12) * 0.18;
    pts.rotation.y = Math.sin(t * 0.05) * 0.04;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.022}
        color="#e2c48a"
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Light at the end of the hall — canvas-generated radial glow         */
/* ------------------------------------------------------------------ */

function makeGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(232,206,150,0.95)");
  g.addColorStop(0.28, "rgba(217,182,111,0.42)");
  g.addColorStop(0.62, "rgba(120,96,52,0.1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function EndGlow() {
  const texture = useMemo(() => makeGlowTexture(), []);
  if (!texture) return null;
  return (
    <mesh position={[0, 1.7, -26]} scale={[7, 7, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Camera rig — scroll drives the dolly, pointer adds a gentle sway    */
/* ------------------------------------------------------------------ */

const CAM_START_Z = 6.4;
const CAM_TRAVEL = 19.5; // stops mid-aisle: racks stay in frame at full progress
const CAM_BASE_Y = 1.58;

function CameraRig() {
  const { camera } = useThree();
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = stageProgress.hero ?? 0;
    const t = state.clock.elapsedTime;

    // Dolly through the aisle with scroll; asymptotic so it never snaps.
    const z = CAM_START_Z - p * CAM_TRAVEL;
    const sway = Math.sin(t * 0.22) * 0.05 + scrollState.pointerX * 0.2;
    const breathe = CAM_BASE_Y + Math.sin(p * Math.PI) * 0.42 - scrollState.pointerY * 0.1;

    target.set(sway, breathe, z);
    camera.position.set(
      damp(camera.position.x, target.x, 3.4, dt),
      damp(camera.position.y, target.y, 3.4, dt),
      damp(camera.position.z, target.z, 5.5, dt),
    );

    lookAt.set(scrollState.pointerX * 0.5, 1.42 + (p - 0.5) * 0.25, camera.position.z - 9);
    camera.lookAt(lookAt);
  });

  return null;
}

/* ------------------------------------------------------------------ */
/* Scene assembly                                                      */
/* ------------------------------------------------------------------ */

export function DataHallScene({ quality = "high" }: { quality?: "high" | "low" }) {
  return (
    <>
      <color attach="background" args={["#060f1b"]} />
      <fogExp2 attach="fog" args={["#060f1b", 0.052]} />

      <ambientLight intensity={0.42} color="#28425f" />
      <hemisphereLight args={["#1c3a5c", "#040b13", 0.55]} />
      <directionalLight position={[0, 7, 5]} intensity={0.55} color="#9db8d6" />
      <pointLight position={[0, 2.75, -2]} intensity={7} distance={13} decay={1.9} color="#d9b66f" />
      <pointLight position={[0, 2.75, -14]} intensity={7} distance={16} decay={1.9} color="#d9b66f" />
      <pointLight position={[0, 1.7, -9]} intensity={6} distance={12} decay={1.9} color="#2b6fb0" />

      <RackBodies />
      <RackLeds />
      <CeilingBars />
      <FloorGuides />
      {quality === "high" && <Dust />}
      <EndGlow />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -18]}>
        <planeGeometry args={[14, 72]} />
        <meshStandardMaterial color="#071625" roughness={0.34} metalness={0.55} />
      </mesh>

      <CameraRig />
    </>
  );
}
