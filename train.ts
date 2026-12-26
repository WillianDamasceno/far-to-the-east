import { engineX } from "./movement";
import type { TrainState } from "./types";

export const driverX = engineX + 40;
const cruiseSpeed = 150;
const deceleration = cruiseSpeed / 8;

export function createTrain(): TrainState {
  return { driverAlive: true, speed: cruiseSpeed, distance: 0 };
}

export function advanceTrain(train: TrainState, dt: number): void {
  if (train.driverAlive) {
    train.distance += train.speed * dt;
    return;
  }
  const movingTime = Math.min(dt, train.speed / deceleration);
  const nextSpeed = Math.max(0, train.speed - deceleration * dt);
  train.distance += ((train.speed + nextSpeed) * movingTime) / 2;
  train.speed = nextSpeed;
}
