// src/utils/trackData.js

export const TRACK_CONFIG = {
  roadWidth: 2000,       // Width of the road in "World Units"
  segmentLength: 200,    // Distance between lane markers
  laneCount: 3,          // Number of lanes
  colors: {
    sky: "#87CEEB",
    ground: "#2E8B57",
    road: "#555555",
    grass: "#1a5e3a",
    laneLine: "#ffffff",
    curb: "#cc0000" // Red and white curb
  },
  fov: 800,              // Field of view (Camera Focal Length)
  cameraHeight: 1000,    // Camera height from ground
  drawDistance: 3000,    // How far we can see (render distance)
};