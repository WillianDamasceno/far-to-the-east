import { expect, test } from "bun:test";
import { createTrain, advanceTrain, driverX } from "./train";
import { shoot, createGuards } from "./guards";
import { floor } from "./movement";
import type { GameState } from "./types";

const cab = (): GameState & { train: NonNullable<GameState["train"]> } => ({
  train: createTrain(),
  motion: "deck",
  x: driverX - 22,
  y: floor,
  dir: 1,
  hp: 3,
  guards: [],
  roll: () => 0,
  headshotRoll: () => 1,
});
test("shooting the driver slows the train to a permanent stop", () => {
  const s = cab();
  advanceTrain(s.train, 2);
  shoot(s);
  expect(s.train.driverAlive).toBe(false);
  expect(s.train.speed).toBe(150);
  advanceTrain(s.train, 4);
  expect(s.train.speed).toBe(75);
  advanceTrain(s.train, 5);
  expect(s.train.speed).toBe(0);
  expect(s.train.distance).toBe(900);
  advanceTrain(s.train, 10);
  expect(s.train.distance).toBe(900);
  expect(createTrain().driverAlive).toBe(true);
});
test("the cab walls, roof, firing direction and nearer guards protect the driver", () => {
  const s = cab();
  shoot({ ...s, motion: "roof" });
  shoot({ ...s, x: driverX - 50 });
  shoot({ ...s, dir: -1 });
  s.guards = [{ ...createGuards()[0], x: s.x + 10 }];
  shoot(s);
  expect(s.guards[0].hp).toBe(2);
  expect(s.train.driverAlive).toBe(true);
});
