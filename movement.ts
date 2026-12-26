import type { Corpse, GameState, Medkit, WoodenBox } from "./types";

export const pitch = 292;
export const engineX = 4 * pitch;
export const cabEnd = engineX + 43;
export const roof = 205,
  floor = 273;
export const carAt = (x: number): number => Math.floor(x / pitch);
const gapCenter = (x: number): number => Math.round((x + 16) / pitch) * pitch - 16;
// Even zones are wagon interiors, odd zones are the connecting platforms.
export function deckZone(x: number): number {
  const center = gapCenter(x);
  return Math.abs(x - center) < 30
    ? 2 * Math.round((center + 16) / pitch) - 1
    : 2 * carAt(x);
}
const overGap = (x: number): boolean => Math.abs(x - gapCenter(x)) < 20;
// The companion horse trails behind the train, anchored in train coordinates.
export const horseGap = 70,
  horseBack = 268,
  mountReach = 40;
export const horseX = (s: Pick<GameState, "t" | "train">): number =>
  -horseGap +
  14 * Math.sin((s.t ?? 0) * 0.7) * Math.min(1, (s.train?.speed ?? 150) / 150);
function mount(s: GameState): void {
  s.motion = "mounted";
  s.mode = "won";
  s.x = horseX(s);
  s.y = horseBack + 2;
  s.vy = 0;
  s.dir = 1;
  s.walk = 0;
}
// Landing on, or walking up to, the horse with the money wins the level.
function tryMount(s: GameState): boolean {
  return !!(
    s.hasMoney &&
    s.y >= horseBack &&
    Math.abs(s.x - horseX(s)) <= mountReach &&
    (mount(s), true)
  );
}
export const MED_SPAWN_CHANCE = 0.25;

export function createBoxes(roll: () => number = Math.random): WoodenBox[] {
  const boxes: WoodenBox[] = [];
  for (let car = 0; car < 4; car++) {
    const count = 1 + Math.floor(roll() * 3);
    const placed: WoodenBox[] = [];
    for (let k = 0; k < count; k++) {
      for (let tries = 0; tries < 10; tries++) {
        const w = 18 + Math.floor(roll() * 9);
        const h = 16 + Math.floor(roll() * 9);
        const x = 24 + Math.floor(roll() * (224 - 24 - w));
        const cx = x + w / 2;
        if (Math.abs(cx - 157) < 22 || Math.abs(cx - 75) < 20) continue;
        if (placed.some((p) => x < p.x + p.w + 6 && x + w + 6 > p.x)) continue;
        const box: WoodenBox = { car, x, w, h, stacked: roll() < 0.35 };
        placed.push(box);
        boxes.push(box);
        break;
      }
    }
  }
  return boxes;
}

export function createMeds(roll: () => number = Math.random): Medkit[] {
  const meds: Medkit[] = [];
  for (let i = 0; i < 4; i++) {
    if (roll() < MED_SPAWN_CHANCE) {
      meds.push({ car: i, x: i * pitch + 75, taken: false });
    }
  }
  return meds;
}

// John can pick up the cash bag whenever standing next to it inside the money wagon.
export const canCollect = (s: GameState): boolean =>
  !s.hasMoney &&
  !!s.inside &&
  carAt(s.x) === s.money &&
  Math.abs((s.x % pitch) - 157) < 16;

export const nearbyMed = (s: GameState): Medkit | null =>
  s.inside && s.hp < 3
    ? (s.meds ?? []).find(
        (m) => !m.taken && m.car === carAt(s.x) && Math.abs(s.x - m.x) < 18,
      ) ?? null
    : null;

export const nearbyCorpse = (s: GameState): Corpse | null =>
  !s.carryingCorpse && (s.motion === "deck" || s.motion === "roof")
    ? (s.corpses ?? []).find(
        (d) =>
          d.motion === s.motion &&
          (s.motion === "roof" || deckZone(s.x) === deckZone(d.x)) &&
          Math.abs(s.x - d.x) < 24,
      ) ?? null
    : null;

export const canInteract = (s: GameState): boolean => canCollect(s) || !!nearbyMed(s);

export function pickupCorpse(s: GameState): boolean {
  const corpse = nearbyCorpse(s);
  if (!corpse || !s.corpses) return false;
  s.corpses.splice(s.corpses.indexOf(corpse), 1);
  s.carryingCorpse = corpse;
  return true;
}

export const nearbyBox = (s: GameState): WoodenBox | null =>
  s.carryingCorpse && s.inside
    ? (s.boxes ?? []).find(
        (b) =>
          b.car === carAt(s.x) &&
          !b.hasBody &&
          Math.abs(s.x - (b.car * pitch + b.x + b.w / 2)) < b.w / 2 + 16,
      ) ?? null
    : null;

export function dropCorpse(s: GameState): "hidden" | "dropped" | false {
  if (!s.carryingCorpse) return false;
  const box = nearbyBox(s);
  if (box) {
    box.hasBody = true;
    s.carryingCorpse = null;
    return "hidden";
  }
  const onRoof = s.motion === "roof" || s.motion === "jump";
  (s.corpses ??= []).push({
    ...s.carryingCorpse,
    x: s.x,
    y: onRoof ? roof : floor,
    dir: s.dir,
    motion: onRoof ? "roof" : "deck",
    dead: true,
    hp: 0,
    diedAt: (s.t ?? 0) - 10,
  });
  s.carryingCorpse = null;
  return "dropped";
}

export function collectItem(s: GameState): "money" | "med" | null {
  if (canCollect(s)) {
    s.hasMoney = true;
    return "money";
  }
  const med = nearbyMed(s);
  if (med) {
    med.taken = true;
    s.hp = Math.min(3, s.hp + 1);
    return "med";
  }
  return null;
}

export function tryCollect(s: GameState): void {
  if (canCollect(s)) s.hasMoney = true;
}
export const rearEdge = 6,
  groundY = 322,
  lethalSpeed = 20;
const speed = 112;
const carrySpeed = 82;
const climbSpeed = 155;
const carryClimbSpeed = 120;
const gravity = 740;
const moveSpeed = (s: GameState): number =>
  s.hasMoney || s.carryingCorpse ? carrySpeed : speed;

export function jump(s: GameState): void {
  if (s.motion === "roof") {
    s.motion = "jump";
    s.vy = -277;
  } else if (s.motion === "deck" && !s.inside) {
    s.motion = "climb";
    s.target = gapCenter(s.x) + s.dir * 32;
  } else if (s.motion === "ground" && s.x > -45 && s.x < 30) {
    // Climb back up the ladder at the rear of the train.
    s.motion = "climb";
    s.target = 24;
  }
}

export function moveJohn(s: GameState, direction: number, dt: number): void {
  s.walk = 0;
  const v = moveSpeed(s);
  if (s.motion === "climb") {
    const cv = s.hasMoney || s.carryingCorpse ? carryClimbSpeed : climbSpeed;
    const target = s.target ?? s.x;
    s.y = Math.max(roof, s.y - cv * dt);
    if (s.y === roof) {
      const step = Math.min(Math.abs(target - s.x), v * dt);
      s.x += Math.sign(target - s.x) * step;
      if (s.x === target) s.motion = "roof";
    }
    return;
  }
  if (s.motion === "drop") {
    // Off the back of the train: John lands on the ground beside the track.
    const vy = s.vy ?? 0;
    s.y += vy * dt + (gravity * dt * dt) / 2;
    s.vy = vy + gravity * dt;
    // Keep current running speed in the air; the player can still steer.
    if (direction) s.dir = direction;
    s.x += (direction || s.dir) * v * dt;
    if (tryMount(s)) return;
    if (s.y >= groundY) {
      s.y = groundY;
      s.vy = 0;
      s.motion = "ground";
      // Hitting the ground next to a moving train is fatal.
      if ((s.train?.speed ?? 0) > lethalSpeed) {
        s.hp = 0;
        s.mode = "lost";
      }
    }
    return;
  }
  if (s.motion === "ground") {
    if (direction) s.dir = direction;
    s.walk = direction;
    s.x = Math.max(-600, Math.min(cabEnd + 400, s.x + direction * v * dt));
    tryMount(s);
    return;
  }
  if (s.motion !== "fall") {
    if (direction) s.dir = direction;
    s.walk = direction;
    const onRoof = s.motion === "roof" || s.motion === "jump";
    s.x = Math.min(
      cabEnd,
      Math.max(onRoof ? -Infinity : 24, s.x + direction * v * dt),
    );
    if (onRoof && s.x < rearEdge) {
      // Walked or jumped off the back end of the last wagon.
      if (s.motion === "roof") s.vy = 0;
      s.motion = "drop";
      s.inside = false;
      s.walk = 0;
      return;
    }
  }
  if (s.motion === "deck") {
    s.inside = deckZone(s.x) % 2 === 0;
    return;
  }
  if (s.motion === "jump" || s.motion === "fall") {
    const vy = s.vy ?? 0;
    s.y += vy * dt + (gravity * dt * dt) / 2;
    s.vy = vy + gravity * dt;
    if (s.motion === "fall") {
      s.x += (gapCenter(s.x) - s.x) * Math.min(1, dt * 14);
      if (s.y >= floor) {
        s.y = floor;
        s.motion = "deck";
        s.vy = 0;
      }
      return;
    }
    if (s.y < roof) return;
    s.y = roof;
    s.motion = "roof";
    s.vy = 0;
  }
  if (overGap(s.x)) s.motion = "fall";
}

// How strongly the wind whips John's scarf: none between or inside wagons,
// full strength outside while the train is at speed.
export function windTarget(s: Pick<GameState, "motion" | "train">): number {
  if (s.motion === "deck" || s.motion === "fall") return 0;
  return Math.max(0, Math.min(1, (s.train?.speed ?? 150) / 150));
}
