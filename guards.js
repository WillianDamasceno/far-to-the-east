import { driverX } from "./train";
import { pitch, carAt, deckZone, roof, floor, engineX } from "./movement";

export function createGuards(money = null, theme = "desert") {
  const ww2 = theme === "ww2-snow";
  const make = (extra) => ({
    speed: 33 + Math.random() * 13,
    walking: false,
    motion: "deck",
    y: floor,
    hp: 3,
    state: "unaware",
    kind: ww2 ? "ww2" : "guard",
    weapon: ww2 ? "shotgun" : "revolver",
    tactic: Math.random() < (ww2 ? 0.3 : 0.5) ? "far" : "close",
    attack: ww2 ? 1.3 : 1,
    flash: 0,
    ...extra,
  });
  const guards = Array.from({ length: 4 }, (_, i) =>
    make({
      x: i * pitch + (i % 2 ? 65 : 195),
      dir: i % 2 ? 1 : -1,
      target: i * pitch + (i % 2 ? 220 : 40),
      wait: Math.random() * 1.4,
    }),
  );
  if (money !== null && money >= 0 && money < 4) {
    for (const [offset, dir] of [
      [95, 1],
      [205, -1],
    ]) {
      guards.push(
        make({
          x: money * pitch + offset,
          dir,
          target: money * pitch + offset,
          wait: 0,
          sitting: true,
        }),
      );
    }
  }
  return guards;
}
// unaware: slow patrol, no idea where John is.
// attention: fast search, still no idea where John is.
// aware: fast, knows exactly where John is.
const rank = { unaware: 0, attention: 1, aware: 2 };
export function alertGuard(g, state) {
  if (rank[state] > rank[g.state ?? "unaware"]) g.state = state;
}
function sameArea(s, g) {
  if (s.motion !== g.motion) return false;
  if (s.motion === "roof") return Math.abs(s.x - g.x) <= 125;
  return s.motion === "deck" && deckZone(s.x) === deckZone(g.x);
}
function canSeeJohn(s, g) {
  return sameArea(s, g) && (s.x - g.x) * g.dir > 0;
}
export const threatened = (s) => s.guards.some((g) => canSeeJohn(s, g));

export const weapons = {
  revolver: {
    hitChance: 0.75,
    closeRange: 50,
    maxRange: 200,
    minHitChance: 0.25,
    damage: 1,
    cooldown: 0.45,
  },
  shotgun: {
    hitChance: 0.9,
    closeRange: 55,
    maxRange: 145,
    minHitChance: 0.15,
    damage: 2,
    cooldown: 1.9,
  },
  knife: {
    melee: true,
    range: 34,
    cooldown: 0.35,
  },
};

export function hitChanceAt(weapon, distance) {
  const w = weapons[weapon ?? "revolver"] ?? weapons.revolver;
  if (distance <= w.closeRange) return w.hitChance;
  if (distance >= w.maxRange) return w.minHitChance;
  const t = (distance - w.closeRange) / (w.maxRange - w.closeRange);
  return w.hitChance + t * (w.minHitChance - w.hitChance);
}

export const HEADSHOT_CHANCE = 0.05;
export const HAT_SHOT_CHANCE = 0.15;

function dropHat(s, target, dir) {
  target.hat = false;
  (s.hats ??= []).push({
    x: target.x,
    y: target.y - 36,
    vx: dir * 55,
    vy: -115,
    rot: 0,
    vrot: dir * 7,
    floor: target.motion === "roof" ? roof : floor,
    motion: target.motion,
    helmet: target.kind === "ww2",
    landed: false,
  });
}

export function shoot(
  s,
  roll = s.roll ?? Math.random,
  headshotRoll = s.headshotRoll ?? Math.random,
  hatRoll = s.hatRoll ?? Math.random,
) {
  const w = weapons[s.weapon ?? "revolver"] ?? weapons.revolver;
  let nearest,
    distance = Infinity;
  for (const g of s.guards) {
    const ahead = (g.x - s.x) * s.dir;
    if (sameArea(s, g) && ahead >= 0 && ahead < distance) {
      nearest = g;
      distance = ahead;
    }
  }
  const driverAhead = (driverX - s.x) * s.dir;
  s.lastShot = null;
  if (w.melee) {
    if (
      s.train?.driverAlive &&
      s.motion === "deck" &&
      deckZone(s.x) === deckZone(driverX) &&
      driverAhead >= 0 &&
      driverAhead <= w.range &&
      driverAhead < distance
    ) {
      s.train.driverAlive = false;
      s.lastShot = "knifeHit";
      return true;
    }
    if (!nearest || distance > w.range) {
      s.lastShot = "knifeMiss";
      return false;
    }
    if (nearest.state === "unaware") {
      nearest.hp = 0;
      s.lastShot = "sneakKill";
    } else {
      nearest.hp--;
      s.lastShot = "knifeHit";
      alertGuard(nearest, "attention");
      nearest.role = "hunt";
      nearest.dir = Math.sign(s.x - nearest.x) || nearest.dir;
    }
    if (nearest.hp === 0) {
      if (nearest.hat !== false) dropHat(s, nearest, s.dir);
      s.guards.splice(s.guards.indexOf(nearest), 1);
      (s.corpses ??= []).push({
        x: nearest.x,
        y: nearest.y,
        dir: nearest.dir,
        motion: nearest.motion,
        kind: nearest.kind,
        dead: true,
        hp: 0,
        diedAt: s.t ?? 0,
      });
    }
    return true;
  }
  if (
    s.train?.driverAlive &&
    s.motion === "deck" &&
    deckZone(s.x) === deckZone(driverX) &&
    driverAhead >= 0 &&
    driverAhead < distance
  ) {
    if (roll() >= hitChanceAt(s.weapon, driverAhead)) {
      s.lastShot = "miss";
      return false;
    }
    s.train.driverAlive = false;
    s.lastShot = headshotRoll() < HEADSHOT_CHANCE ? "headshot" : "hit";
    return true;
  }
  if (!nearest) return false;
  if (roll() >= hitChanceAt(s.weapon, distance)) {
    if (nearest.hat !== false && hatRoll() < HAT_SHOT_CHANCE) {
      dropHat(s, nearest, s.dir);
      alertGuard(nearest, "attention");
      nearest.dir = Math.sign(s.x - nearest.x) || nearest.dir;
      s.lastShot = "hatshot";
      return false;
    }
    s.lastShot = "miss";
    return false;
  }
  const isHeadshot = headshotRoll() < HEADSHOT_CHANCE;
  s.lastShot = isHeadshot ? "headshot" : "hit";
  nearest.hp = isHeadshot ? 0 : nearest.hp - 1;
  // A wounded guard turns toward the shot and starts searching for John.
  alertGuard(nearest, "attention");
  nearest.role = "hunt";
  nearest.dir = Math.sign(s.x - nearest.x) || nearest.dir;
  if (
    nearest.hp === 1 &&
    !nearest.fleeing &&
    s.guards.some((g) => g !== nearest && g.state === "unaware") &&
    Math.random() < 0.5
  )
    nearest.fleeing = true;
  if (nearest.hp === 0) {
    s.guards.splice(s.guards.indexOf(nearest), 1);
    (s.corpses ??= []).push({
      x: nearest.x,
      y: nearest.y,
      dir: nearest.dir,
      motion: nearest.motion,
      dead: true,
      hp: 0,
      diedAt: s.t ?? 0,
    });
  }
  return true;
}

function chooseDestination(g) {
  const here = carAt(g.x);
  let next = here;
  if (Math.random() < 0.42) {
    next += here === 0 ? 1 : here === 3 ? -1 : Math.random() < 0.5 ? -1 : 1;
  }
  const left = g.x - here * pitch > 130;
  g.target = next * pitch + (left ? 32 : 170) + Math.random() * 58;
  g.wait = Math.random() < 0.55 ? 0.7 + Math.random() * 3.3 : 0;
}

const gaps = [pitch - 16, 2 * pitch - 16, 3 * pitch - 16, engineX - 16];
function approach(g, target, dt) {
  const delta = target - g.x;
  if (!delta) return;
  g.dir = Math.sign(delta);
  g.walking = true;
  g.x += g.dir * Math.min(Math.abs(delta), dt * (60 + g.speed * 0.65));
}

function chase(g, s, dt, keepFar = false) {
  if (g.motion === "climb" || g.motion === "fall") {
    const up = g.motion === "climb";
    const end = up ? roof : floor;
    g.y +=
      Math.sign(end - g.y) *
      Math.min(Math.abs(end - g.y), dt * (up ? 145 : 185));
    if (!up) approach(g, g.landing, dt);
    if (g.y === end) {
      if (up) approach(g, g.landing, dt);
      if (!up || g.x === g.landing) g.motion = up ? "roof" : "deck";
    }
    return;
  }
  if (g.motion === "jump") {
    g.progress = Math.min(1, g.progress + dt / 0.72);
    g.x = g.takeoff + (g.landing - g.takeoff) * g.progress;
    g.y = roof - 37 * 4 * g.progress * (1 - g.progress);
    if (g.progress === 1) g.motion = "roof";
    return;
  }
  const above = ["roof", "jump", "climb"].includes(s.motion);
  if (above !== (g.motion === "roof")) {
    // Prefer the closest real platform, breaking ties toward John.
    const cost = (x) => Math.abs(g.x - x) + 0.25 * Math.abs(s.x - x);
    const gap = gaps.reduce((a, b) => (cost(a) < cost(b) ? a : b));
    const edge = above ? gap : gap + Math.sign(g.x - gap) * 20;
    approach(g, edge, dt);
    if (g.x === edge) {
      g.motion = above ? "climb" : "fall";
      g.dir = s.x < gap ? -1 : 1;
      g.landing = above ? gap + 32 * g.dir : gap;
    }
    return;
  }
  const dir = s.x < g.x ? -1 : 1;
  g.dir = dir;
  const dist = Math.abs(s.x - g.x);
  const desired = keepFar ? (above ? 105 : 155) : 42;
  if (sameArea(s, g)) {
    if (keepFar && dist < desired - 8) {
      // Back away from John while keeping him in sight and staying in bounds.
      let retreat = s.x - desired * dir;
      if (above) {
        const car = carAt(g.x);
        const minX = car * pitch + 24;
        const maxX = car < 4 ? car * pitch + 236 : engineX + 35;
        retreat = Math.max(minX, Math.min(maxX, retreat));
      } else if (deckZone(g.x) % 2 === 0) {
        const car = carAt(g.x);
        const minX = car * pitch + 24;
        const maxX = car < 4 ? car * pitch + 236 : engineX + 35;
        retreat = Math.max(minX, Math.min(maxX, retreat));
      } else {
        retreat = g.x;
      }
      approach(g, retreat, dt);
      g.dir = dir;
      return;
    }
    if (dist <= desired) return;
  }
  if (above) {
    if (s.motion !== "roof" && dist <= 32) return;
    const gap = gaps.find(
      (x) =>
        (x - g.x) * dir > 0 && (x - g.x) * dir <= 30 && (s.x - x) * dir > 0,
    );
    if (gap !== undefined) {
      g.motion = "jump";
      g.takeoff = g.x;
      g.landing = gap + 32 * dir;
      g.progress = 0;
      return;
    }
  }
  approach(g, sameArea(s, g) ? s.x - desired * dir : s.x, dt);
}

export const moneyX = (s) => s.money * pitch + 157;
const trainStopped = (s) =>
  s.train && !s.train.driverAlive && s.train.speed === 0;

function together(a, b) {
  if (a.motion !== b.motion) return false;
  if (a.motion === "roof") return Math.abs(a.x - b.x) <= 125;
  return a.motion === "deck" && deckZone(a.x) === deckZone(b.x);
}
// A guard who knows where John is (or is running for help) warns any unaware guard he meets.
function shareAwareness(guards) {
  for (const a of guards)
    if (a.state === "aware" || a.fleeing)
      for (const b of guards) if (together(a, b)) alertGuard(b, "attention");
}

function nearestUnaware(g, guards) {
  let best,
    dist = Infinity;
  for (const other of guards) {
    if (other === g || other.state !== "unaware") continue;
    const d = Math.abs(other.x - g.x);
    if (d < dist) {
      best = other;
      dist = d;
    }
  }
  return best;
}

function searchTarget(g) {
  g.search ??= {
    x: 20 + Math.random() * (engineX - 60),
    motion: Math.random() < 0.3 ? "roof" : "deck",
  };
  return g.search;
}

export function updateGuards(s, dt) {
  s.guardFired = false;
  for (const h of s.hats ?? []) {
    if (h.landed) continue;
    h.vy += 420 * dt;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.rot += h.vrot * dt;
    if (h.y >= h.floor) {
      h.y = h.floor;
      h.vx = 0;
      h.vy = 0;
      h.vrot = 0;
      h.rot = 0;
      h.landed = true;
    }
  }
  const stopped = trainStopped(s);
  // Guards never leave the train: a John on the ground is chased to the nearest end.
  const offTrain = s.motion === "ground" || s.motion === "drop";
  const john = offTrain
    ? { ...s, x: Math.max(40, Math.min(engineX - 40, s.x)), motion: "deck" }
    : s;
  shareAwareness(s.guards);
  for (const g of s.guards) {
    g.walking = false;
    g.flash = Math.max(0, g.flash - dt);
    // When the train stops every guard runs: some hunt John, some protect the money.
    if (stopped) {
      if (!g.role) g.role = Math.random() < 0.5 ? "hunt" : "defend";
      alertGuard(g, "attention");
    }
    if (canSeeJohn(s, g) || (g.sitting && sameArea(s, g))) {
      alertGuard(g, "aware");
      s.alert = true;
    }
    // Spotting a dead guard means someone is around.
    if (s.corpses?.some((d) => sameArea(d, g) && (d.x - g.x) * g.dir > 0))
      alertGuard(g, "attention");
    if (g.state !== "unaware") {
      g.sitting = false;
      if (g.fleeing) {
        const ally = nearestUnaware(g, s.guards);
        if (ally) {
          chase(g, ally, dt);
          if (together(g, ally)) alertGuard(ally, "attention");
        } else {
          g.fleeing = false;
        }
      }
      if (!g.fleeing) {
        const defend = stopped && g.role === "defend";
        const knows = g.state === "aware";
        const target = defend
          ? { x: moneyX(s), motion: "deck" }
          : knows
            ? john
            : searchTarget(g);
        chase(
          g,
          target,
          dt,
          !defend && knows && !offTrain && g.tactic === "far",
        );
        if (
          !defend &&
          !knows &&
          g.motion === target.motion &&
          Math.abs(g.x - target.x) <= 42
        )
          g.search = null;
        if (defend && knows && g.motion === "deck" && sameArea(s, g))
          g.dir = Math.sign(s.x - g.x) || g.dir;
      }
      if (!canSeeJohn(s, g)) {
        g.attack = g.weapon === "shotgun" ? 1.3 : 1;
        continue;
      }
      g.attack -= dt;
      if (g.attack <= 0) {
        const w = weapons[g.weapon ?? "revolver"] ?? weapons.revolver;
        g.flash = 0.14;
        g.attack = g.weapon === "shotgun" ? w.cooldown : 1.5;
        s.guardFired = true;
        s.guardWeapon = g.weapon ?? "revolver";
        const roll = s.roll ?? Math.random;
        const hatRoll = s.hatRoll ?? Math.random;
        if (roll() >= hitChanceAt(g.weapon ?? "revolver", Math.abs(s.x - g.x))) {
          if (s.hat !== false && hatRoll() < HAT_SHOT_CHANCE) {
            dropHat(s, s, g.dir);
          }
          continue;
        }
        s.hp = Math.max(0, s.hp - (w.damage ?? 1));
        if (s.hp === 0) {
          s.mode = "lost";
          return;
        }
      }
      continue;
    }
    if (g.sitting) continue;
    if (g.wait > 0) {
      g.wait -= dt;
      continue;
    }
    const delta = g.target - g.x;
    g.dir = Math.sign(delta);
    g.walking = true;
    if (Math.abs(delta) <= dt * g.speed) {
      g.x = g.target;
      chooseDestination(g);
    } else g.x += dt * g.speed * g.dir;
  }
}
