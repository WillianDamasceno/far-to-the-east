import { test, expect } from "bun:test";
import {
  createGuards,
  updateGuards,
  shoot,
  threatened,
  alertGuard,
  weapons,
  hitChanceAt,
  HEADSHOT_CHANCE,
  HAT_SHOT_CHANCE,
} from "./guards";
import { pitch, deckZone, floor } from "./movement";
import type { GameState, Guard, GuardAlertState } from "./types";

function state(...positions: number[]): GameState {
  const guards = createGuards().slice(0, positions.length);
  guards.forEach((g, i) =>
    Object.assign(g, { x: positions[i], wait: 0, speed: 40, tactic: "close" }),
  );
  return {
    motion: "deck",
    x: 100,
    y: floor,
    dir: 1,
    guards,
    alert: false,
    hp: 3,
    roll: () => 0,
    headshotRoll: () => 1,
  };
}
test("guard waits, crosses a platform and spots John in the next wagon", () => {
  const s = state(240);
  s.x = pitch + 100;
  const g = s.guards[0];
  g.wait = 1;
  g.target = pitch + 50;
  updateGuards(s, 0.5);
  expect(g.x).toBe(240);
  updateGuards(s, 0.5);
  for (let i = 0; i < 18; i++) updateGuards(s, 0.05);
  expect(deckZone(g.x)).toBe(1);
  expect(s.alert).toBe(false);
  for (let i = 0; i < 20; i++) updateGuards(s, 0.05);
  expect(s.alert).toBe(true);
  expect(g.walking).toBe(true);
  updateGuards(s, 2);
  expect(s.hp).toBe(2);
});
test("guard on bridge cannot shoot through walls or see the roof", () => {
  const s = state(275);
  expect(threatened(s)).toBe(false);
  s.x = 280;
  expect(threatened(s)).toBe(false);
  s.guards[0].dir = 1;
  expect(threatened(s)).toBe(true);
  s.motion = "roof";
  expect(threatened(s)).toBe(false);
  shoot(s);
  expect(s.guards[0].hp).toBe(3);
  expect(s.guards.length).toBe(1);
});
test("shots hit only the closest visible guard in the firing direction", () => {
  const s = state(90, 190, 130, 350);
  for (let hit = 0; hit < 3; hit++) shoot(s);
  expect(s.guards.map((g) => g.x)).toEqual([90, 190, 350]);
  s.dir = -1;
  for (let hit = 0; hit < 3; hit++) shoot(s);
  expect(s.guards.map((g) => g.x)).toEqual([190, 350]);
});
for (const dir of [-1, 1]) {
  test(`enter behind guard facing ${dir}, stay hidden until he turns`, () => {
    const s = state(130);
    const g = s.guards[0];
    s.x = 130 - dir * 90;
    g.dir = dir;
    g.wait = 3;
    g.target = 130 - dir * 60;
    for (let i = 0; i < 60; i++) updateGuards(s, 0.05);
    expect(s.alert).toBe(false);
    expect(s.hp).toBe(3);
    for (let i = 0; i < 4; i++) updateGuards(s, 0.05);
    expect(s.alert).toBe(true);
    expect(g.state).toBe("aware");
    s.x = 130 + dir * 90;
    updateGuards(s, 0.05);
    expect(threatened(s)).toBe(true);
    expect(s.alert).toBe(true);
  });
}
test("John can shoot a guard walking away without being spotted", () => {
  const s = state(150);
  Object.assign(s.guards[0], { dir: 1, target: 200 });
  updateGuards(s, 0.1);
  expect(s.alert).toBe(false);
  expect(s.guards[0].walking).toBe(true);
  for (let hit = 0; hit < 3; hit++) shoot(s);
  expect(s.guards).toHaveLength(0);
});
test("detection survives shooting the last guard and returning to the roof", () => {
  const s = state(150);
  updateGuards(s, 0.05);
  expect(s.alert).toBe(true);
  for (let hit = 0; hit < 3; hit++) shoot(s);
  s.motion = "roof";
  updateGuards(s, 3);
  expect(threatened(s)).toBe(false);
  expect(s.alert).toBe(true);
  expect(s.hp).toBe(3);
});
test("a sighting alerts only the guard who saw John, not the others", () => {
  const s = state(160, 650);
  s.guards[1].wait = 3;
  updateGuards(s, 0.05);
  expect(s.alert).toBe(true);
  expect(s.guards[0].state).toBe("aware");
  expect(s.guards[1].state).toBe("unaware");
  for (let i = 0; i < 40; i++) updateGuards(s, 0.05);
  expect(s.guards[1].x).toBe(650);
  expect(s.guards[1].state).toBe("unaware");
});
test("an aware guard keeps chasing John after he leaves the wagon", () => {
  const s = state(160, 650);
  s.guards[1].wait = 99;
  updateGuards(s, 0.05);
  s.motion = "roof";
  s.x = 160;
  for (let i = 0; i < 400; i++) updateGuards(s, 0.05);
  expect(s.guards[0].state).toBe("aware");
  expect(s.guards[0].motion).not.toBe("deck");
  expect(s.guards[1].x).toBe(650);
});
for (const dir of [-1, 1]) {
  test(`pursue across roofs and descend in direction ${dir}`, () => {
    const s = state(dir === 1 ? 80 : 1100);
    s.alert = true;
    s.guards[0].state = "aware";
    s.motion = "roof";
    s.x = dir === 1 ? 1050 : 80;
    const g = s.guards[0];
    const visited = new Set();
    for (let i = 0; i < 900 && !threatened(s); i++) {
      updateGuards(s, 1 / 60);
      visited.add(g.motion);
    }
    expect(visited.has("climb")).toBe(true);
    expect(visited.has("jump")).toBe(true);
    expect(g.motion).toBe("roof");
    expect(threatened(s)).toBe(true);
    for (let i = 0; i < 125; i++) updateGuards(s, 1 / 60);
    expect(s.hp).toBe(2);
    s.motion = "deck";
    expect(threatened(s)).toBe(false);
    for (let i = 0; i < 450 && !threatened(s); i++) {
      updateGuards(s, 1 / 60);
      visited.add(g.motion);
    }
    expect(visited.has("fall")).toBe(true);
    expect(g.motion).toBe("deck");
    expect(threatened(s)).toBe(true);
  });
}
test("John can shoot a pursuing rooftop guard without hitting guards below", () => {
  const s = state(120, 170);
  s.motion = "roof";
  s.alert = true;
  s.guards[1].motion = "roof";
  for (let hit = 0; hit < 3; hit++) shoot(s);
  expect(s.guards.map((g) => g.x)).toEqual([120]);
});
test("each guard takes three hits and shields the guard behind him", () => {
  const s = state(150, 190);
  shoot(s);
  expect(s.guards.map((g) => g.hp)).toEqual([2, 3]);
  updateGuards(s, 0.05);
  shoot(s);
  expect(s.guards.map((g) => g.hp)).toEqual([1, 3]);
  shoot(s);
  expect(s.guards.map((g) => g.hp)).toEqual([3]);
});
test("when the train stops, guards either hunt John or defend the money wagon", () => {
  const s = state(100, 400, 700, 1000);
  s.money = 2;
  s.x = 100;
  s.train = { driverAlive: false, speed: 0, distance: 0 };
  s.guards.forEach((g) => (g.role = "defend"));
  s.guards[0].role = "hunt";
  for (let i = 0; i < 600; i++) updateGuards(s, 0.05);
  expect(s.guards.slice(1).map((g) => deckZone(g.x))).toEqual([4, 4, 4]);
  expect(s.guards.every((g) => g.state !== "unaware")).toBe(true);
  expect(s.guards[0].x).toBeGreaterThan(40);
});
test("guards keep patrolling while the train is still moving or slowing", () => {
  const s = state(100);
  s.train = { driverAlive: false, speed: 40, distance: 0 };
  updateGuards(s, 0.05);
  expect(s.guards[0].role).toBeUndefined();
});
test("guards that picked a role when the train stopped get one, each of the two roles possible", () => {
  const roles = new Set();
  for (let i = 0; i < 60; i++) {
    const s = state(100);
    s.money = 1;
    s.train = { driverAlive: false, speed: 0, distance: 0 };
    updateGuards(s, 0.05);
    roles.add(s.guards[0].role);
  }
  expect([...roles].sort()).toEqual(["defend", "hunt"]);
});
test("a guard that is shot starts hunting John even before John is detected", () => {
  const s = state(400, 1000);
  s.x = 350;
  s.guards[0].dir = -1;
  s.guards[0].wait = 99;
  s.guards[1].wait = 99;
  shoot(s);
  expect(s.guards[0].hp).toBe(2);
  expect(s.alert).toBe(false);
  expect(s.guards[0].dir).toBe(-1);
  expect(s.guards[0].state).toBe("attention");
  expect(s.guards[1].state).toBe("unaware");
});
test("a wounded defender drops his post and turns on John", () => {
  const s = state(700);
  s.money = 2;
  s.x = 100;
  s.train = { driverAlive: false, speed: 0, distance: 0 };
  s.guards[0].role = "defend";
  s.x = 650;
  s.guards[0].x = 700;
  s.guards[0].dir = -1;
  shoot(s);
  expect(s.guards[0].role as string).toBe("hunt");
  // He turns toward the shot, so he sees John and now knows where he is.
  updateGuards(s, 0.05);
  expect(s.guards[0].state).toBe("aware");
});
test("an aware guard entering a wagon with an unaware guard alerts him", () => {
  const s = state(100, 700);
  s.x = 1100;
  s.guards[0].state = "aware";
  s.guards[1].wait = 99;
  updateGuards(s, 0.05);
  expect(s.guards[1].state).toBe("unaware");
  s.guards[0].x = 700 - 40;
  s.guards[0].motion = "deck";
  updateGuards(s, 0.05);
  expect(s.guards[1].state).toBe("attention");
  s.guards[1].search = { x: 100, motion: "deck" };
  const before = s.guards[1].x;
  for (let i = 0; i < 20; i++) updateGuards(s, 0.05);
  expect(s.guards[1].x).toBeLessThan(before);
});
test("guards in different wagons or layers do not share awareness", () => {
  const s = state(100, 400, 1000);
  s.x = 1100;
  s.guards.forEach((g) => (g.wait = 99));
  s.guards[0].state = "aware";
  s.guards[2].motion = "roof";
  updateGuards(s, 0.05);
  expect(s.guards[1].state).toBe("unaware");
  expect(s.guards[2].state).toBe("unaware");
});
test("a guard killed by the third hit leaves a corpse where he fell", () => {
  const s = state(150);
  s.t = 12;
  for (let hit = 0; hit < 2; hit++) shoot(s);
  expect(s.corpses ?? []).toHaveLength(0);
  shoot(s);
  expect(s.guards).toHaveLength(0);
  expect(s.corpses).toEqual([
    expect.objectContaining({ x: 150, motion: "deck", dead: true, diedAt: 12 }),
  ]);
  expect(threatened(s)).toBe(false);
});
test("a guard who sees a dead guard starts looking for John", () => {
  const s = state(100, 700, 1000);
  s.x = 1100;
  s.guards.forEach((g) => (g.wait = 99));
  s.guards[0].dir = 1;
  s.guards[1].dir = -1;
  s.guards[2].dir = -1;
  s.corpses = [
    { x: 200, y: 273, dir: 1, motion: "deck", dead: true, diedAt: 0 },
  ];
  updateGuards(s, 0.05);
  expect(s.guards[0].state).toBe("attention");
  expect(s.guards[1].state).toBe("unaware");
  expect(s.guards[2].state).toBe("unaware");
  expect(s.alert).toBeFalsy();
});
test("a guard facing away from, or in another wagon or layer than, a corpse does not notice it", () => {
  const s = state(100, 100, 100);
  s.x = 1100;
  s.guards.forEach((g) => (g.wait = 99));
  s.guards[0].dir = -1;
  s.guards[1].dir = 1;
  s.guards[1].motion = "roof";
  s.guards[2].dir = 1;
  s.guards[2].x = 700;
  s.corpses = [
    { x: 200, y: 273, dir: 1, motion: "deck", dead: true, diedAt: 0 },
  ];
  updateGuards(s, 0.05);
  expect(s.guards.map((g) => g.state)).toEqual([
    "unaware",
    "unaware",
    "unaware",
  ]);
});
test("a guard who turns toward a corpse while patrolling notices it", () => {
  const s = state(100);
  s.x = 1100;
  const g = s.guards[0];
  g.dir = -1;
  g.target = 150;
  s.corpses = [
    { x: 200, y: 273, dir: 1, motion: "deck", dead: true, diedAt: 0 },
  ];
  updateGuards(s, 0.05);
  expect(g.state).toBe("unaware");
  for (let i = 0; i < 5; i++) updateGuards(s, 0.05);
  expect(g.state).toBe("attention");
});

const walked = (g: Guard, seconds: number) => {
  const x0 = g.x;
  return (s: GameState) => {
    for (let i = 0; i < seconds * 20; i++) updateGuards(s, 0.05);
    return Math.abs(g.x - x0);
  };
};
test("unaware walks slow, attention and aware walk fast", () => {
  const make = (st: GuardAlertState) => {
    const s = state2(st);
    return walked(s.guards[0], 1)(s);
  };
  const state2 = (st: GuardAlertState): GameState => {
    const s = state(600);
    const g = s.guards[0];
    s.x = 1100;
    g.speed = 40;
    g.wait = 0;
    g.target = 1000;
    g.dir = 1;
    g.state = st;
    g.search = { x: 1000, motion: "deck" };
    if (st === "aware") s.x = 1000;
    return s;
  };
  const slow = make("unaware");
  const attention = make("attention");
  const aware = make("aware");
  expect(attention).toBeGreaterThan(slow * 1.5);
  expect(aware).toBeCloseTo(attention, 5);
});
test("attention guards search without knowing where John is", () => {
  const s = state(100);
  s.x = 30;
  const g = s.guards[0];
  g.state = "attention";
  g.dir = 1;
  g.search = { x: 600, motion: "deck" };
  for (let i = 0; i < 40; i++) updateGuards(s, 0.05);
  expect(g.x).toBeGreaterThan(100);
  expect(g.state).toBe("attention");
});
test("an attention guard becomes aware as soon as he sees John", () => {
  const s = state(100);
  s.x = 160;
  const g = s.guards[0];
  g.state = "attention";
  g.dir = 1;
  g.search = { x: 600, motion: "deck" };
  updateGuards(s, 0.05);
  expect(g.state as string).toBe("aware");
  expect(s.alert).toBe(true);
});
test("states never go backwards", () => {
  const s = state(100);
  s.x = 1100;
  const g = s.guards[0];
  g.state = "aware";
  alertGuard(g, "attention");
  alertGuard(g, "unaware");
  expect(g.state).toBe("aware");
});
test("revolver has a 75% chance to hit at close range and falls off with distance", () => {
  expect(weapons.revolver.hitChance).toBe(0.75);
  expect(hitChanceAt("revolver", 0)).toBe(0.75);
  expect(hitChanceAt("revolver", 50)).toBe(0.75);
  expect(hitChanceAt("revolver", 125)).toBeCloseTo(0.5, 5);
  expect(hitChanceAt("revolver", 200)).toBe(0.25);
  expect(hitChanceAt("revolver", 300)).toBe(0.25);

  const close = state(150); // distance 50 -> 75%
  expect(shoot(close, () => 0.75)).toBe(false);
  expect(close.guards[0].hp).toBe(3);
  expect(shoot(close, () => 0.74)).toBe(true);
  expect(close.guards[0].hp).toBe(2);

  const far = state(230);
  far.x = 30; // distance 200 -> 25%
  expect(shoot(far, () => 0.25)).toBe(false);
  expect(far.guards[0].hp).toBe(3);
  expect(shoot(far, () => 0.24)).toBe(true);
  expect(far.guards[0].hp).toBe(2);
});
test("guards with the far tactic back away to keep distance while facing John", () => {
  const s = state(120);
  s.x = 60;
  const g = s.guards[0];
  g.state = "aware";
  g.tactic = "far";
  for (let i = 0; i < 40; i++) updateGuards(s, 0.05);
  expect(g.x - s.x).toBeGreaterThan(140);
  expect(g.dir).toBe(-1);
  expect(deckZone(g.x)).toBe(0);
});
test("guards can spawn with either close or far tactics", () => {
  const tactics = new Set();
  for (let i = 0; i < 40; i++)
    for (const g of createGuards()) tactics.add(g.tactic);
  expect([...tactics].sort()).toEqual(["close", "far"]);
});
test("a badly hurt guard can run to warn an unaware guard and set him to attention", () => {
  const s = state(150, 700);
  s.x = 100;
  s.guards[1].wait = 99;
  const g = s.guards[0];
  g.hp = 1;
  g.state = "attention";
  g.fleeing = true;
  for (let i = 0; i < 200 && s.guards[1].state === "unaware"; i++)
    updateGuards(s, 0.05);
  expect(s.guards[1].state).toBe("attention");
  // Once no unaware guards remain, he stops fleeing.
  updateGuards(s, 0.05);
  expect(g.fleeing).toBe(false);
});
test("shots have a 5% headshot chance that instantly kills the guard", () => {
  expect(HEADSHOT_CHANCE).toBe(0.05);
  const s = state(150);
  expect(shoot(s, () => 0, () => 0.05)).toBe(true);
  expect(s.lastShot).toBe("hit");
  expect(s.guards[0].hp).toBe(2);

  const s2 = state(150);
  expect(shoot(s2, () => 0, () => 0.04)).toBe(true);
  expect(s2.lastShot).toBe("headshot");
  expect(s2.guards).toHaveLength(0);
  expect(s2.corpses).toHaveLength(1);
});
test("the money wagon always spawns two sitting guards who stay seated until alerted", () => {
  const guards = createGuards(2);
  const sitting = guards.filter((g) => g.sitting);
  expect(sitting).toHaveLength(2);
  expect(sitting.every((g) => deckZone(g.x) === 4)).toBe(true);
  const s: GameState = {
    motion: "roof",
    x: 100,
    y: floor,
    dir: 1,
    guards: sitting,
    alert: false,
    hp: 3,
  };
  const xs = sitting.map((g) => g.x);
  for (let i = 0; i < 20; i++) updateGuards(s, 0.05);
  expect(sitting.map((g) => g.x)).toEqual(xs);
  expect(sitting.every((g) => g.sitting)).toBe(true);

  // Entering the money wagon from either end instantly alerts both sitting guards.
  s.motion = "deck";
  s.x = 2 * pitch + 25;
  updateGuards(s, 0.05);
  expect(s.alert).toBe(true);
  expect(sitting.every((g) => !g.sitting && g.state === "aware")).toBe(true);
});
test("missed shots have a 15% chance to shoot off a guard's or John's hat with no damage", () => {
  expect(HAT_SHOT_CHANCE).toBe(0.15);
  // John misses a guard -> hat shot knocks guard's hat off, no damage
  const s = state(150);
  expect(shoot(s, () => 0.99, () => 1, () => 0.14)).toBe(false);
  expect(s.lastShot).toBe("hatshot");
  expect(s.guards[0].hp).toBe(3);
  expect(s.guards[0].hat).toBe(false);
  expect(s.hats).toHaveLength(1);
  // Hat falls and lands on the floor
  for (let i = 0; i < 40; i++) updateGuards(s, 0.05);
  expect(s.hats![0].landed).toBe(true);

  // Guard misses John -> hat shot knocks John's hat off, no damage
  const s2 = state(150);
  s2.y = 273;
  s2.hat = true;
  s2.roll = () => 0.99;
  s2.hatRoll = () => 0.14;
  s2.guards[0].dir = -1;
  s2.guards[0].state = "aware";
  s2.guards[0].attack = 0.01;
  updateGuards(s2, 0.05);
  expect(s2.hp).toBe(3);
  expect(s2.hat).toBe(false);
  expect(s2.hats).toHaveLength(1);
});
test("guards can shoot while walking toward John", () => {
  const s = state(220);
  s.x = 30;
  const g = s.guards[0];
  g.dir = -1;
  g.state = "aware";
  g.attack = 0.02;
  updateGuards(s, 0.05);
  expect(g.walking).toBe(true);
  expect(g.x).toBeLessThan(220);
  expect(s.guardFired).toBe(true);
  expect(s.hp).toBe(2);
});
test("knife requires very close range, insta-kills unaware guards, and deals 1 damage to alerted guards", () => {
  // Too far -> misses
  const far = state(160);
  far.weapon = "knife";
  expect(shoot(far)).toBe(false);
  expect(far.lastShot).toBe("knifeMiss");
  expect(far.guards[0].hp).toBe(3);

  // Close to an unaware guard -> sneaky instant kill
  const sneak = state(125);
  sneak.weapon = "knife";
  expect(shoot(sneak)).toBe(true);
  expect(sneak.lastShot).toBe("sneakKill");
  expect(sneak.guards).toHaveLength(0);
  expect(sneak.corpses).toHaveLength(1);

  // Close to an aware guard -> normal 1 HP hit
  const fight = state(125);
  fight.weapon = "knife";
  fight.guards[0].state = "aware";
  expect(shoot(fight)).toBe(true);
  expect(fight.lastShot).toBe("knifeHit");
  expect(fight.guards[0].hp).toBe(2);
});
test("WW2 snowy scenario spawns shotgun soldiers who deal 2 hearts per shot", () => {
  const soldiers = createGuards(1, "ww2-snow");
  expect(soldiers.every((g) => g.kind === "ww2" && g.weapon === "shotgun")).toBe(true);
  expect(weapons.shotgun.damage).toBe(2);
  expect(hitChanceAt("shotgun", 40)).toBe(0.9);
  expect(hitChanceAt("shotgun", 150)).toBe(0.15);

  const s: GameState = {
    motion: "deck",
    x: 100,
    y: floor,
    dir: 1,
    guards: [{ ...soldiers[0], x: 145, dir: -1, state: "aware", attack: 0.01 }],
    alert: true,
    hp: 3,
    roll: () => 0,
  };
  updateGuards(s, 0.05);
  expect(s.guardFired).toBe(true);
  expect(s.guardWeapon).toBe("shotgun");
  expect(s.hp).toBe(1);
});
