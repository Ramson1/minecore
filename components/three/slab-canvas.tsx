"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import { damp, scrollState } from "@/lib/motion/scroll";

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

const SLAB_W = 3.1;
const SLAB_H = 2.33;
const SLAB_R = 0.13;

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** ShapeGeometry UVs are raw shape coordinates — normalise them to 0…1 for the photo. */
function makeSlabGeometry(w: number, h: number, r: number) {
  const geo = new THREE.ShapeGeometry(roundedRect(w, h, r), 10);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Slab                                                                */
/* ------------------------------------------------------------------ */

/** Textures are reused across route changes — one decode per photo per session. */
const textureCache = new Map<string, THREE.Texture>();

function Slab({ src }: { src: string }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(() => textureCache.get(src) ?? null);
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const geometry = useMemo(() => makeSlabGeometry(SLAB_W, SLAB_H, SLAB_R), []);
  const backGeometry = useMemo(() => makeSlabGeometry(SLAB_W * 1.045, SLAB_H * 1.05, SLAB_R * 1.2), []);
  const edgeGeometry = useMemo(() => new THREE.EdgesGeometry(geometry, 25), [geometry]);

  useEffect(() => {
    const cached = textureCache.get(src);
    if (cached) {
      // Already decoded earlier this session; state was seeded from the cache above.
      return;
    }
    let live = true;
    new THREE.TextureLoader().load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      textureCache.set(src, tex);
      if (live) setTexture(tex);
    });
    return () => {
      live = false;
    };
  }, [src]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      backGeometry.dispose();
      edgeGeometry.dispose();
    };
  }, [geometry, backGeometry, edgeGeometry]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Settle: tilted back on first paint, upright once the reader has moved down the hero.
    const settle = Math.max(0, 1 - Math.min(1, scrollState.y / (window.innerHeight * 0.55)));
    const targetRotX = -0.16 * settle + scrollState.pointerY * 0.07;
    const targetRotY = 0.22 * settle + scrollState.pointerX * 0.1 + Math.sin(t * 0.35) * 0.025;
    g.rotation.x = damp(g.rotation.x, targetRotX, 4, dt);
    g.rotation.y = damp(g.rotation.y, targetRotY, 4, dt);
    g.position.y = damp(g.position.y, Math.sin(t * 0.55) * 0.035, 3, dt);
    g.position.z = damp(g.position.z, -0.6 + scrollState.y * 0.0009, 3, dt);

    camera.position.set(scrollState.pointerX * 0.18, -scrollState.pointerY * 0.12, 5.3);
    camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={group} position={[0, 0, -0.6]} rotation={[-0.16, 0.22, 0]}>
      {texture && (
        <>
          {/* back plate — gives the slab thickness + a navy rim */}
          <mesh geometry={backGeometry} position={[0, 0, -0.06]}>
            <meshBasicMaterial color="#0d2338" toneMapped={false} />
          </mesh>

          {/* photo face */}
          <mesh geometry={geometry}>
            <meshBasicMaterial map={texture} toneMapped={false} />
          </mesh>

          {/* champagne hairline edge */}
          <lineSegments geometry={edgeGeometry} position={[0, 0, 0.004]}>
            <lineBasicMaterial color="#d9b66f" transparent opacity={0.7} toneMapped={false} />
          </lineSegments>
        </>
      )}

      {/* thin light bar under the slab — one gold accent */}
      <mesh position={[0, -SLAB_H / 2 - 0.2, -0.04]}>
        <planeGeometry args={[SLAB_W * 0.42, 0.012]} />
        <meshBasicMaterial color="#b58a4a" transparent opacity={0.8} toneMapped={false} />
      </mesh>
      <mesh position={[0, -SLAB_H / 2 - 0.2, -0.05]} scale={[3.2, 6, 1]}>
        <planeGeometry args={[SLAB_W * 0.42, 0.012]} />
        <meshBasicMaterial color="#b58a4a" transparent opacity={0.12} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function SlabScene({ src }: { src: string }) {
  return <Slab src={src} />;
}

export default function SlabCanvas({ src, active }: { src: string; active: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 32, near: 0.1, far: 30, position: [0, 0, 5.3] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      style={{ position: "absolute", inset: 0 }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <SlabScene src={src} />
    </Canvas>
  );
}
