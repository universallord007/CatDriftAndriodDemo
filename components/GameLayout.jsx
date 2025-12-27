"use client";

import React from "react";
import CanvasGame from "./CanvasGame"; 
// import HUD from "./HUD";  <-- DELETE THIS LINE

export default function GameLayout() {
  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* The 3D Game Layer (Now includes the UI internally) */}
      <div className="absolute inset-0 z-0">
        <CanvasGame />
      </div>

      {/* DELETE THE HUD LAYER BELOW */}
    </div>
  );
}