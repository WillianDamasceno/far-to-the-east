import { createGuards, updateGuards } from "./guards";
import { test, expect } from "bun:test";
import type { Corpse, DroppedHat, GameState } from "./types";
import {
  pitch,
  roof,
  floor,
  jump,
  moveJohn,
  carAt,
  groundY,
  windTarget,
  tryCollect,
  createMeds,
  collectItem,
  pickupCorpse,
  dropCorpse,
  MED_SPAWN_CHANCE,
} from "./movement";
function player(x: number, dir: number): GameState {
  return {
    x,
    dir,
    y: roof,
    vy: 0,
    hp: 3,
    motion: "roof",
    inside: false,
    alert: false,
    guards: createGuards(),
  };
}
function advance(s: GameState, dir: number, frames: number) {
  for (let i = 0; i < frames; i++) moveJohn(s, dir, 1 / 60);
}
for (let i = 1; i <= 4; i++)
  for (const dir of [-1, 1]) {
    const center = i * pitch - 16;
    test(`jump across gap ${i} direction ${dir}`, () => {
      const s = player(center - dir * 42, dir);
      jump(s);
      advance(s, dir, 50);
      expect(s.motion).toBe("roof");
      expect(carAt(s.x)).toBe(dir === 1 ? i : i - 1);
      expect(s.alert).toBe(false);
    });
    test(`fall, enter, exit and climb at gap ${i} direction ${dir}`, () => {
      const s = player(center - dir * 42, dir);
      advance(s, dir, 14);
      expect(s.motion).toBe("fall");
      jump(s);
      advance(s, 0, 35);
      expect(s.y).toBe(floor);
      expect(s.alert).toBe(false);
      advance(s, dir, 28);
      expect(s.inside).toBe(true);
      if (carAt(s.x) < 4) s.guards[carAt(s.x)].dir = -dir;
      updateGuards(s, 1 / 60);
      expect(s.alert).toBe(carAt(s.x) < 4);
      jump(s);
      expect(s.motion).toBe("deck");
      advance(s, -dir, 28);
      expect(s.inside).toBe(false);
      jump(s);
      advance(s, 0, 60);
      expect(s.motion).toBe("roof");
      expect(s.y).toBe(roof);
    });
  }
test("landing short drops John onto the bridge", () => {
  const s = player(194, 1);
  jump(s);
  advance(s, 1, 46);
  advance(s, 0, 40);
  expect(s.motion).toBe("deck");
});
function offTheBack(
  train: { speed: number; driverAlive?: boolean; distance?: number },
  jumping = false,
): GameState {
  const s: GameState = {
    ...player(60, -1),
    train: { driverAlive: true, distance: 0, ...train },
    hp: 3,
    mode: "play",
  };
  if (jumping) {
    advance(s, -1, 30);
    jump(s);
  }
  for (let i = 0; i < 400 && s.motion !== "ground"; i++)
    moveJohn(s, -1, 1 / 60);
  return s;
}
test("walking off the back of a moving train drops John to the ground and kills him", () => {
  const s = offTheBack({ speed: 150 });
  expect(s.motion).toBe("ground");
  expect(s.y).toBe(groundY);
  expect(s.mode).toBe("lost");
  expect(s.hp).toBe(0);
});
test("jumping off the back of a moving train is also fatal", () => {
  const s = offTheBack({ speed: 150 }, true);
  expect(s.motion).toBe("ground");
  expect(s.mode).toBe("lost");
});
test("jumping off a stopped train is safe, John can walk and climb back up", () => {
  const s = offTheBack({ speed: 0 });
  expect(s.motion).toBe("ground");
  expect(s.mode).toBe("play");
  advance(s, 1, 10);
  advance(s, -1, 30);
  expect(s.x).toBeLessThan(0);
  advance(s, 1, 40);
  expect(s.x).toBeLessThan(30);
  jump(s);
  expect(s.motion).toBe("climb");
  advance(s, 0, 90);
  expect(s.motion).toBe("roof");
  expect(s.y).toBe(roof);
  expect(s.x).toBe(24);
});
test("John cannot climb from the ground far from the train's rear ladder", () => {
  const s = offTheBack({ speed: 0 });
  s.x = -200;
  jump(s);
  expect(s.motion).toBe("ground");
});
test("the rear roof edge is the only way off, John stays on the front roof", () => {
  const s: GameState = {
    ...player(1200, 1),
    train: { driverAlive: true, speed: 150, distance: 0 },
    mode: "play",
  };
  advance(s, 1, 200);
  expect(s.motion).toBe("roof");
  expect(s.mode).toBe("play");
});
test("John keeps his full running speed while falling off the train", () => {
  const s: GameState = {
    ...player(10, -1),
    train: { driverAlive: true, speed: 150, distance: 0 },
    mode: "play",
  };
  advance(s, -1, 3);
  expect(s.motion).toBe("drop");
  const x0 = s.x;
  advance(s, -1, 6);
  expect(x0 - s.x).toBeCloseTo(112 * (6 / 60), 5);
  advance(s, 0, 6);
  expect(x0 - s.x).toBeCloseTo(112 * (12 / 60), 5);
});
test("the wind whips John's scarf outside but not between or inside wagons", () => {
  const fast = { driverAlive: true, speed: 150, distance: 0 };
  expect(windTarget({ motion: "roof", train: fast })).toBe(1);
  expect(windTarget({ motion: "jump", train: fast })).toBe(1);
  expect(windTarget({ motion: "climb", train: fast })).toBe(1);
  expect(windTarget({ motion: "ground", train: fast })).toBe(1);
  expect(windTarget({ motion: "deck", train: fast })).toBe(0);
  expect(windTarget({ motion: "deck", train: fast })).toBe(0);
  expect(windTarget({ motion: "fall", train: fast })).toBe(0);
  expect(windTarget({ motion: "roof", train: { driverAlive: true, speed: 75, distance: 0 } })).toBe(0.5);
  expect(windTarget({ motion: "roof", train: { driverAlive: true, speed: 0, distance: 0 } })).toBe(0);
});
const moneyCar = (extra: Partial<GameState> = {}): GameState => ({
  ...player(pitch * 2 + 157, 1),
  motion: "deck",
  y: floor,
  inside: true,
  inSight: false,
  money: 2,
  ...extra,
});
test("walking to the cash bag picks the money up without winning", () => {
  const s = moneyCar({ mode: "play" });
  tryCollect(s);
  expect(s.hasMoney).toBe(true);
  expect(s.mode).toBe("play");
});
test("the cash cannot be picked up in the wrong wagon, outside, or far from the bag, but can be taken while seen", () => {
  for (const extra of [
    { money: 1 },
    { inside: false },
    { x: pitch * 2 + 100 },
  ]) {
    const s = moneyCar(extra);
    tryCollect(s);
    expect(s.hasMoney).toBeFalsy();
  }
  const seen = moneyCar({ inSight: true });
  tryCollect(seen);
  expect(seen.hasMoney).toBe(true);
});
test("carrying the money off the rear of a moving train onto the horse wins", () => {
  const s: GameState = {
    ...player(60, -1),
    train: { driverAlive: true, speed: 150, distance: 0 },
    hasMoney: true,
    mode: "play",
  };
  for (let i = 0; i < 200 && s.mode === "play"; i++) moveJohn(s, -1, 1 / 60);
  expect(s.mode as string).toBe("won");
  expect(s.motion as string).toBe("mounted");
  expect(s.hp).toBe(3);
});
test("missing the horse with the money still means falling to the ground", () => {
  const s: GameState = {
    ...player(60, -1),
    train: { driverAlive: true, speed: 150, distance: 0 },
    hasMoney: true,
    hp: 3,
    mode: "play",
  };
  // Jump from far past the horse so John lands well behind it.
  s.x = -60;
  s.motion = "drop";
  s.y = roof;
  s.vy = -277;
  for (let i = 0; i < 400 && s.motion === "drop"; i++) moveJohn(s, -1, 1 / 60);
  expect(s.motion as string).toBe("ground");
  expect(s.mode as string).toBe("lost");
});
test("without the money the horse cannot be mounted", () => {
  const s: GameState = {
    ...player(60, -1),
    train: { driverAlive: true, speed: 150, distance: 0 },
    hp: 3,
    mode: "play",
  };
  for (let i = 0; i < 200 && s.motion !== "ground"; i++)
    moveJohn(s, -1, 1 / 60);
  expect(s.mode as string).toBe("lost");
});
test("with a stopped train John can walk to the horse on the ground and ride away", () => {
  const s: GameState = {
    ...player(60, -1),
    train: { driverAlive: false, speed: 0, distance: 0 },
    hasMoney: true,
    mode: "play",
  };
  s.x = 4;
  s.motion = "drop";
  s.y = roof;
  s.vy = -277;
  for (let i = 0; i < 400 && s.motion === "drop"; i++) moveJohn(s, -1, 1 / 60);
  expect(s.mode as string).toBe("won");
});
test("carrying the money slows John down, but he can still jump across gaps", () => {
  const light = player(100, 1);
  const heavy = { ...player(100, 1), hasMoney: true };
  advance(light, 1, 30);
  advance(heavy, 1, 30);
  expect(heavy.x - 100).toBeLessThan((light.x - 100) * 0.8);

  const center = pitch - 16;
  const jumper = { ...player(center - 30, 1), hasMoney: true };
  jump(jumper);
  advance(jumper, 1, 50);
  expect(jumper.motion).toBe("roof");
  expect(carAt(jumper.x)).toBe(1);
});
test("each wagon has a 25% chance to spawn medication that restores one heart", () => {
  expect(MED_SPAWN_CHANCE).toBe(0.25);
  const rolls = [0.24, 0.25, 0.1, 0.9];
  let idx = 0;
  const meds = createMeds(() => rolls[idx++]);
  expect(meds.map((m) => m.car)).toEqual([0, 2]);

  const s = moneyCar({ x: meds[1].x, hp: 2, meds });
  expect(collectItem(s)).toBe("med");
  expect(s.hp).toBe(3);
  expect(meds[1].taken).toBe(true);
  // Cannot take medication at full health.
  const full = moneyCar({ x: meds[0].x, money: 1, hp: 3, meds });
  expect(collectItem(full)).toBeNull();
});
test("John can pick up, carry, and drop a dead guard while the hat stays where it fell", () => {
  const corpse: Corpse = { x: 140, y: floor, dir: 1, motion: "deck", dead: true, hp: 0, diedAt: 1 };
  const hat: DroppedHat = { x: 160, y: floor, landed: true, motion: "deck" };
  const s = moneyCar({ x: 135, money: 3, corpses: [corpse], hats: [hat], t: 5 });
  expect(pickupCorpse(s)).toBe(true);
  expect(s.carryingCorpse).toBe(corpse);
  expect(s.corpses).toHaveLength(0);
  // Move John to another position and drop the body.
  s.x = 200;
  expect(dropCorpse(s)).toBe("dropped");
  expect(s.carryingCorpse).toBeNull();
  expect(s.corpses).toHaveLength(1);
  expect(s.corpses![0].x).toBe(200);
  // The hat stays where it fell.
  expect(s.hats![0].x).toBe(160);
});
test("hiding a carried body in a wooden box keeps living guards unaware", () => {
  const box = { car: 2, x: 100, w: 22, h: 20, stacked: false, hasBody: false };
  const corpse: Corpse = { x: pitch * 2 + 110, y: floor, dir: 1, motion: "deck", dead: true, hp: 0, diedAt: 1 };
  const s = moneyCar({
    x: pitch * 2 + 110,
    money: 0,
    boxes: [box],
    corpses: [],
    carryingCorpse: corpse,
  });
  expect(dropCorpse(s)).toBe("hidden");
  expect(box.hasBody).toBe(true);
  expect(s.carryingCorpse).toBeNull();
  expect(s.corpses).toHaveLength(0);

  // A living guard entering the same wagon stays unaware.
  const g = createGuards()[0];
  g.x = pitch * 2 + 40;
  g.dir = 1;
  g.wait = 99;
  s.guards = [g];
  s.motion = "roof";
  s.x = 50;
  updateGuards(s, 0.05);
  expect(g.state).toBe("unaware");
});
