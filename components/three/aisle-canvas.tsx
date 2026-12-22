"use client";

import { Canvas } from "@react-three/fiber";

import { DataHallScene } from "./data-hall";

/**
 * WebGL canvas for the data-hall scene.
 * Loaded lazily (client-only) by `Aisle3D`; never imported on the server.
 */
export default function AisleCanvas({
  active,
  quality = "high",
}: {
  active: boolean;
  quality?: "high" | "low";
}) {
  return (
    <Canvas
      dpr={[1, quality === "high" ? 1.5 : 1.2]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 54, near: 0.1, far: 90, position: [0, 1.58, 6.4] }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, stencil: false }}
      style={{ position: "absolute", inset: 0 }}
      onCreated={({ gl }) => {
        gl.setClearColor("#060f1b");
      }}
    >
      <DataHallScene quality={quality} />
    </Canvas>
  );
}
