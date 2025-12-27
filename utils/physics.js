// src/utils/physics.js

export function updateCar(car, keys, roadWidth, dt) {
  // car = { x, speedX, maxSpeedX, width, ... }
  
  const ACCEL = 80;       // How fast we build lateral speed
  const FRICTION = 0.92;  // How fast we slow down sideways (0.9 = slippery, 0.5 = sticky)
  const MAX_SPEED_X = 1500; 

  // 1. Input Handling (Acceleration)
  if (keys["ArrowLeft"]) {
    car.speedX -= ACCEL;
  }
  if (keys["ArrowRight"]) {
    car.speedX += ACCEL;
  }

  // 2. Apply Friction (Natural slow down when no keys pressed)
  car.speedX *= FRICTION;

  // 3. Update Position
  car.x += car.speedX * dt;

  // 4. Calculate Tilt (Visual rotation based on speed)
  // Max tilt is 0.1 radians (approx 5 degrees)
  car.tilt = (car.speedX / MAX_SPEED_X) * 0.3; 

  // 5. Clamp to Road Boundaries (with a little buffer)
  const limit = roadWidth / 2 - car.width;
  
  // Hard stop at edges (or you could make it slow down)
  if (car.x < -limit) {
    car.x = -limit;
    car.speedX = 0;
  }
  if (car.x > limit) {
    car.x = limit;
    car.speedX = 0;
  }

  return car;
}