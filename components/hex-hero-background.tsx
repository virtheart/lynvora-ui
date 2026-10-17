"use client";

import { HexGrid, InkFlow, LinearGradient, ObjectTracker, Shader } from "shaders/react";
import { useShaderReadiness } from "@/components/app-ready";

export default function HexHeroBackground() {
  const { reduced, onReady, onUnavailable } = useShaderReadiness();

  if (reduced) {
    return (
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ background: "linear-gradient(180deg, #1f1f1f 0%, #000000 100%)" }}
      />
    );
  }

  return (
    <Shader
      className="absolute inset-0 -z-10"
      toneMapping="neutral"
      disableTelemetry
      onReady={onReady}
      onUnavailable={onUnavailable}
    >
      <LinearGradient colorA="#1f1f1f" colorB="#000000" angle={180} colorSpace="oklab" />
      <HexGrid
        id="hexgrid"
        colorA="#00000000"
        colorB="#3b3939"
        cells={25}
        thickness={1}
        colorSpace="oklab"
      />
      <InkFlow
        maskSource="hexgrid"
        colorMode="custom"
        color1="#3a2ff5"
        color2="#08c7ff"
        color3="#b000ff"
        colorSpace="oklab"
        colorSpeed={4}
        curl={39}
        force={3}
        decay={0.5}
      />
      <ObjectTracker
        layout="quadtree"
        boxStyle="corners"
        strokeColor="#ffffff"
        fillColor="#5a79911a"
      />
    </Shader>
  );
}
