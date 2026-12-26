import { createTrain } from "./train";
import { carAt, pitch, deckZone, engineX, horseX } from "./movement";
import type { GameState, Guard, GuardKind, Theme, TrainState, WeaponId } from "./types";

let c: CanvasRenderingContext2D, w: number;
const ink = "#251724",
  gold = "#efad57";
function r(
  x: number,
  y: number,
  a: number,
  b: number,
  color: string | CanvasGradient = ink,
): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), a, b);
}
function disc(x: number, y: number, radius: number, color: string): void {
  for (let i = -radius; i <= radius; i++) {
    let d = Math.round(Math.sqrt(radius ** 2 - i * i));
    r(x - d, y + i, d * 2, 1, color);
  }
}
function repeat(period: number, offset: number, fn: (x: number) => void): void {
  for (
    let x = (-Math.round(offset) % period) - period;
    x < w + period;
    x += period
  )
    fn(x);
}
function desert(t: number): void {
  const sky = c.createLinearGradient(0, 0, 0, 210);
  ["#dc6960", "#ff9964", "#ffcc79", "#ffe299"].forEach((v, i) =>
    sky.addColorStop(i / 3, v),
  );
  r(0, 0, w, 360, sky);
  let sun = Math.round(w * 0.77);
  disc(sun, 136, 48, "#ffda8044");
  disc(sun, 136, 40, "#ffea99");
  disc(sun, 136, 38, "#fff3b9");
  repeat(480, t * 3, (x) => {
    for (let [a, b, l] of [
      [8, 76, 83],
      [55, 82, 64],
      [295, 108, 58],
      [336, 113, 109],
      [360, 64, 46],
      [135, 120, 32],
    ]) {
      r(x + a, b, l, 2, "#ffcc86");
      r(x + a + 12, b - 2, (l * 0.55) | 0, 2, "#ffcc86");
      r(x + a - 9, b + 4, 24, 1, "#ffda8d");
    }
  });
  repeat(340, t * 6, (x) => {
    for (let [a, y, l] of [
      [15, 127, 23],
      [48, 104, 37],
      [92, 131, 13],
      [261, 145, 19],
    ]) {
      for (let i = 0; i < 80; i++) {
        let d = Math.floor(i * 0.09 + Math.max(0, i - 31) * 0.78);
        r(x + a - d, y + i, l + 2 * d, 1, "#cf6951");
        r(x + a - d, y + i, Math.floor(l * 0.42) + d, 1, "#ed8853");
      }
      r(x + a + 3, y - 3, l - 6, 4, "#cf6951");
      r(x + a + 5, y, 3, 20, "#ffac60");
    }
  });
  for (let [period, speed, y, h, light, dark] of [
    [229, 10, 171, 27, "#ffb356", "#e67a43"],
    [330, 17, 202, 54, "#ffac4c", "#c6553b"],
    [245, 29, 224, 41, "#eb7739", "#a14337"],
  ] as [number, number, number, number, string, string][]) {
    repeat(period, t * speed + period * 0.37, (x) => {
      for (let i = 0; i < period; i++) {
        let u = i / period,
          v = u < 0.68 ? u / 0.68 : (1 - u) / 0.32;
        let top = Math.round(y - h * v * v);
        r(x + i, top, 1, 280 - top, light);
        if (u >= 0.68) r(x + i, top, 1, 280 - top, dark);
        else {
          let edge = Math.round(y - h + h * Math.sqrt((0.68 - u) * 7));
          if (edge < y + 20) r(x + i, edge, 1, y + 20 - edge, dark);
        }
        r(x + i, top, 1, 1, "#ffce70");
      }
    });
  }
  for (let [x, y] of [
    [0.26, 130],
    [0.28, 124],
    [0.31, 128],
    [0.64, 111],
  ]) {
    let a = w * x;
    r(a, y, 2, 1);
    r(a + 2, y + 1, 2, 1);
    r(a + 4, y, 2, 1);
  }
  r(0, 241, w, 100, "#a54a33");
  repeat(185, t * 57, (x) => {
    for (let [a, b] of [
      [10, 184],
      [137, 208],
    ]) {
      r(x + a, b, 5, 70, "#753435");
      r(x + a - 7, b + 10, 4, 15, "#753435");
      r(x + a - 6, b + 22, 7, 4, "#753435");
      r(x + a + 9, b + 6, 4, 12, "#753435");
      r(x + a + 4, b + 15, 8, 4, "#753435");
    }
  });
  r(0, 304, w, 56, "#512632");
  repeat(19, t * 150, (x) => {
    r(x, 303, 12, 8);
    r(x, 311, 14, 2, "#994332");
  });
  r(0, 300, w, 3);
  r(0, 300, w, 1, "#ef9351");
  repeat(177, t * 190, (x) => {
    for (let i = 0; i < 46; i++)
      r(
        x + ((i * 47) % 177),
        315 + ((i * 17) % 45),
        2 + (i % 10),
        2,
        i % 2 ? ink : "#813637",
      );
  });
}
function snowyWW2(t: number, time = 0): void {
  // Cold overcast WW2 winter sky
  const sky = c.createLinearGradient(0, 0, 0, 220);
  ["#2a3444", "#46566c", "#74879c", "#b5c5d4"].forEach((v, i) =>
    sky.addColorStop(i / 3, v),
  );
  r(0, 0, w, 360, sky);
  // Pale winter sun diffused through clouds
  let sun = Math.round(w * 0.75);
  disc(sun, 108, 42, "#d8e6f233");
  disc(sun, 108, 26, "#e8f1f8aa");
  disc(sun, 108, 18, "#f4f8fc");
  // Heavy winter cloud bands
  repeat(440, t * 3, (x) => {
    for (let [a, b, l] of [
      [14, 52, 96],
      [78, 62, 72],
      [210, 44, 110],
      [310, 74, 88],
    ]) {
      r(x + a, b, l, 4, "#8a9cb0");
      r(x + a + 10, b - 2, (l * 0.65) | 0, 3, "#a8b9ca");
    }
  });
  // Distant jagged snow-capped Alpine peaks
  repeat(320, t * 7, (x) => {
    for (let [px, peakY, halfW] of [
      [70, 96, 85],
      [185, 118, 70],
      [265, 86, 95],
    ]) {
      for (let i = 0; i < 150; i++) {
        const y = peakY + i;
        if (y > 245) break;
        const span = Math.floor((i / 150) * halfW);
        r(x + px - span, y, span * 2, 1, "#4e6076");
        r(x + px - span, y, Math.max(1, Math.floor(span * 0.9)), 1, "#6b7f96");
        if (i < 42) {
          r(x + px - span, y, span * 2, 1, "#c7d6e4");
          r(x + px - span, y, Math.max(1, Math.floor(span * 0.85)), 1, "#e7f0f8");
        }
      }
    }
  });
  // Mid snowy ridges & dark evergreen pine forest
  for (let [period, speed, y, h, light, dark] of [
    [260, 14, 210, 34, "#a9bccd", "#7b91a6"],
    [220, 26, 228, 28, "#c9d7e4", "#98adc0"],
  ] as [number, number, number, number, string, string][]) {
    repeat(period, t * speed, (x) => {
      for (let i = 0; i < period; i++) {
        const u = i / period;
        const top = Math.round(y - h * Math.sin(u * Math.PI));
        r(x + i, top, 1, 260 - top, u < 0.55 ? light : dark);
        r(x + i, top, 1, 2, "#edf4fa");
      }
    });
  }
  // Snowy ground embankment
  r(0, 241, w, 65, "#c5d3e0");
  r(0, 241, w, 3, "#edf4fa");
  // Pine trees & WW2 timber watchtowers / telegraph poles
  repeat(240, t * 57, (x) => {
    // Snow-dusted pine trees
    for (let [tx, ty] of [
      [22, 198],
      [58, 206],
      [172, 194],
      [204, 208],
    ]) {
      r(x + tx, ty + 32, 4, 18, "#3a2d2b");
      for (let tier = 0; tier < 4; tier++) {
        const tw = 6 + tier * 5;
        r(x + tx + 2 - tw / 2, ty + tier * 8, tw, 9, "#24353d");
        r(x + tx + 2 - tw / 2, ty + tier * 8, tw, 2, "#dce8f2");
      }
    }
    // WW2 wooden guard watchtower silhouette
    const wx = x + 115;
    r(wx, 184, 3, 62, "#353c45");
    r(wx + 18, 184, 3, 62, "#353c45");
    r(wx + 2, 208, 17, 2, "#353c45");
    r(wx + 2, 228, 17, 2, "#353c45");
    r(wx - 4, 168, 29, 16, "#2c333c");
    r(wx - 6, 165, 33, 4, "#dce8f2");
    r(wx + 3, 173, 15, 6, "#627385");
  });
  // Frosted track bed & icy steel rails
  r(0, 304, w, 56, "#3b4552");
  repeat(19, t * 150, (x) => {
    r(x, 303, 12, 8, "#252c35");
    r(x, 311, 14, 2, "#7d8fa0");
  });
  r(0, 300, w, 3, "#2b333d");
  r(0, 300, w, 1, "#c8d8e6");
  repeat(177, t * 190, (x) => {
    for (let i = 0; i < 46; i++)
      r(
        x + ((i * 47) % 177),
        315 + ((i * 17) % 45),
        2 + (i % 10),
        2,
        i % 2 ? "#252c35" : "#8da0b2",
      );
  });
  // Wind-blown falling snow
  for (let i = 0; i < 65; i++) {
    const sx =
      ((i * 73 - time * (65 + (i % 4) * 18) - t * 22) % (w + 20) + w + 20) %
        (w + 20) -
      10;
    const sy = ((i * 53 + time * (32 + (i % 3) * 14)) % 355);
    r(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, "#f2f7fc");
  }
}
interface ScarfOpts {
  wind: number;
  t: number;
  carry?: boolean;
  carryCorpse?: boolean;
  hat?: boolean;
  weapon?: WeaponId;
  slash?: number;
}
function person(
  x: number,
  y: number,
  dir: number,
  walk: boolean,
  guard: Partial<Guard> | null = null,
  scarf: ScarfOpts = { wind: 1, t: 0 },
): void {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(dir, 1);
  const ww2 = guard?.kind === "ww2";
  let coat = guard ? (ww2 ? "#4e594d" : "#475376") : "#693237";
  if (guard?.sitting) {
    // Wooden crate/seat under the sitting guard.
    r(-10, -11, 18, 11, "#5c3324");
    r(-10, -11, 18, 2, "#8a5036");
    // Bent seated legs.
    r(-2, -11, 10, 5);
    r(5, -7, 5, 7);
    r(7, -3, 5, 3);
    c.translate(0, 8);
  } else {
    r(-6, -15, 12, 11);
    r(-7, -7, 5, 7);
    r(2, -8, 5, 8);
    r(5, -3, 5, 3);
    r(-7, -2, 7, 2);
    if (walk) r(-8, -5, 10, 5, "#42232b");
  }
  r(-7, -26, 14, 14);
  r(-5, -24, 10, 9, coat);
  r(-8, -22, 4, 10);
  if (ww2) {
    r(-8, -20, 4, 3, "#b81d1d");
    r(-7, -19, 2, 1, "#f2f2f2");
  }
  r(-6, -15, 13, 2, ww2 ? "#22252a" : "#a15631");
  r(1, -15, 3, 2, ww2 ? "#b4bec8" : gold);
  r(-5, -35, 12, 10);
  r(0, -33, 7, 6, "#df8546");
  r(5, -32, 2, 2);
  r(2, -28, 6, 3);
  r(-8, -27, 15, 4, guard ? (ww2 ? "#3a4339" : gold) : "#cb2f21");
  if (guard ? guard.hat !== false : scarf.hat !== false) {
    if (ww2) {
      // WW2 Stahlhelm steel helmet
      r(-8, -40, 16, 6, "#394148");
      r(-6, -42, 12, 3, "#4c565f");
      r(-10, -35, 18, 2, "#2a3036");
      r(-10, -37, 4, 3, "#394148");
    } else {
      r(-7, -41, 13, 8);
      r(-5, -42, 8, 2);
      r(-6, -37, 12, 2, "#a95932");
      r(-12, -35, 24, 3);
      r(-12, -36, 3, 2);
    }
  } else {
    r(-5, -36, 11, 3, "#3b221e");
  }
  if (guard && (guard.hp ?? 3) < 3) {
    // Blood on the shoulder and sleeve, mirrored with the sprite.
    r(-7, -23, 7, 4, "#880e24");
    r(-5, -24, 4, 4, "#e02a27");
    r(-6, -21, 2, 5, "#c11624");
    r(-2, -20, 1, 2, "#fa4530");
    if (guard.hp === 1) {
      r(-2, -22, 6, 6, "#8c1022");
      r(0, -21, 4, 4, "#ed3025");
      r(2, -18, 2, 7, "#ab1020");
      r(-2, -16, 2, 3, "#e12a23");
      r(3, -10, 1, 2, "#db2225");
    }
  }
  if (!guard && scarf.weapon === "knife") {
    const slash = scarf.slash ?? 0;
    const p = slash > 0 ? 1 - Math.min(1, slash / 0.14) : 0;
    const thrust = slash > 0 ? Math.round(Math.sin(p * Math.PI) * 9) : 0;
    const swingY = slash > 0 ? Math.round(-5 + p * 11) : 0;
    // Arm & hand thrusting forward during slash
    r(4, -22 + Math.round(swingY * 0.4), 9 + thrust, 5);
    r(9 + thrust, -21 + Math.round(swingY * 0.5), 4, 3, "#ed9954");
    // Bowie knife: grip, brass guard, and gleaming blade
    const kx = 12 + thrust;
    const ky = -22 + swingY;
    r(kx, ky, 3, 4, "#5c3324");
    r(kx + 2, ky - 2, 2, 7, gold);
    r(kx + 4, ky - 1, 9, 3, "#cfd8e3");
    r(kx + 5, ky - 1, 8, 1, "#ffffff");
    r(kx + 13, ky, 3, 2, "#e8eff7");
  } else if (guard?.weapon === "shotgun") {
    // Pump-action shotgun
    r(2, -21, 9, 4, "#6b3e26");
    r(9, -22, 16, 3, "#2b3036");
    r(10, -22, 14, 1, "#7b8694");
    r(13, -19, 6, 2, "#7c482c");
    r(9, -21, 4, 3, "#ed9954");
  } else {
    r(4, -22, 9, 5);
    r(9, -21, 4, 3, "#ed9954");
    r(11, -24, 10, 3);
    r(12, -24, 9, 1, "#ae9581");
    r(12, -22, 3, 6);
  }
  if (!guard && scarf.carryCorpse) {
    // Dead guard slung over John's shoulders (hatless).
    r(-15, -33, 24, 9, "#475376");
    r(-13, -34, 18, 3, "#5a688f");
    r(-19, -31, 6, 7, "#df8546");
    r(-18, -32, 5, 2, "#3b221e");
    r(7, -31, 9, 6, "#2a1a22");
    r(13, -29, 5, 5, "#42232b");
    r(-7, -31, 5, 4, "#c11624");
  }
  if (!guard && scarf.carry) {
    // Cash sack slung over his back.
    r(-17, -22, 10, 10, "#8a5a24");
    r(-16, -23, 8, 3, "#8a5a24");
    r(-15, -21, 6, 8, gold);
    r(-14, -26, 6, 4, "#8a5a24");
    r(-13, -27, 4, 2, ink);
    r(-12, -19, 2, 4, ink);
  }
  if (!guard) {
    // Red scarf: the headwind always blows it toward the rear of the train (screen
    // left), whichever way John faces. It hangs down when he is sheltered.
    const wind = scarf.wind;
    // Facing into the wind the tail starts at the front of the neck, so it streams clear of the face.
    const ax = dir === 1 ? -8 : Math.round(-8 + 14 * wind);
    const blow = -dir; // screen-left expressed in the mirrored sprite space
    for (let i = 0; i < 6; i++) {
      const wave = Math.round(
        Math.sin(scarf.t * 16 - i * 1.1) * 2.4 * wind * (i / 5),
      );
      const reach = Math.round(i * 3.4 * wind);
      const sx = ax + blow * reach - Math.round(i * 0.3 * (1 - wind));
      const sy = -26 + Math.round(i * 2.7 * (1 - wind)) + wave;
      r(sx - 2, sy, 5, 3, "#b92a21");
      r(sx - 2, sy + 2, 5, 1, "#eb4826");
    }
  }
  c.restore();
}
// Companion horse galloping beside the train. Its stride follows the train's
// real travel distance, so it slows to a trot and then stands as the train stops.
function horse(x: number, y: number, train: TrainState, time: number): void {
  const moving = Math.min(1, train.speed / 150);
  const phase = train.distance * 0.0201 * Math.PI * 2;
  const gallop = moving > 0.08;
  const bob = gallop ? Math.round(Math.abs(Math.sin(phase)) * 2 * moving) : 0;
  const coat = "#8a4a2f",
    shade = "#6b3526",
    light = "#b36a3d",
    dark = "#2c1a1e";
  c.save();
  c.translate(Math.round(x), Math.round(y));
  r(-22, -1, 54, 3, "#3b1c2a");
  const legs: [number, number][] = [
    [11, 0],
    [6, 0.5],
    [-9, 0.25],
    [-14, 0.75],
  ];
  const back = [1, 2];
  const drawLeg = ([lx, off]: [number, number], dim: boolean) => {
    const a = gallop ? phase * moving + off * Math.PI * 2 : 0;
    const swing = gallop ? Math.round(Math.sin(a) * 7 * moving) : 0;
    const lift = gallop ? Math.round(Math.max(0, Math.cos(a)) * 6 * moving) : 0;
    const col = dim ? shade : coat;
    r(lx - 1, -19 - bob, 5, 9, col);
    r(lx + swing * 0.5, -11 - lift - bob, 4, 7, col);
    r(lx + swing, -5 - lift, 4, 5, col);
    r(lx + swing, -2 - lift, 5, 2, dark);
  };
  back.forEach((i) => drawLeg(legs[i], true));
  // Tail streams behind the horse the faster it goes.
  const flick = gallop ? Math.sin(phase * 2) * 2 : Math.sin(time * 2.4) * 2;
  r(-22, -29 - bob, 6, 5, dark);
  r(-27 - Math.round(5 * moving), -27 - bob + Math.round(flick), 7, 3, dark);
  r(
    -24 - Math.round(7 * moving),
    -24 - bob + Math.round(flick * 1.5),
    6,
    8,
    dark,
  );
  // Body, belly and haunch highlights.
  r(-18, -30 - bob, 36, 14, coat);
  r(-16, -32 - bob, 32, 3, light);
  r(-17, -20 - bob, 34, 4, shade);
  r(-20, -28 - bob, 5, 11, coat);
  r(15, -29 - bob, 5, 12, coat);
  // Blanket and saddle.
  r(-6, -33 - bob, 14, 3, "#b92a21");
  r(-6, -33 - bob, 14, 1, gold);
  r(-4, -31 - bob, 10, 11, "#b92a21");
  r(-4, -22 - bob, 10, 2, gold);
  // Neck, mane and head (lowers into a gallop stretch).
  const stretch = Math.round(3 * moving);
  const nod = gallop
    ? Math.round(Math.sin(phase * 2 + 1) * 1.5)
    : Math.round(Math.sin(time * 1.3) * 1.5);
  r(14, -37 - bob, 8, 10, coat);
  r(17, -43 - bob + stretch + nod, 8, 9, coat);
  r(12, -40 - bob, 5, 11, dark);
  r(20, -47 - bob + stretch + nod, 3, 4, dark);
  r(23, -41 - bob + stretch + nod, 10, 7, light);
  r(30, -40 - bob + stretch + nod, 5, 6, coat);
  r(34, -38 - bob + stretch + nod, 2, 2, dark);
  r(25, -41 - bob + stretch + nod, 2, 2, dark);
  r(18, -48 - bob + stretch + nod, 2, 5, dark);
  [0, 3].forEach((i) => drawLeg(legs[i], false));
  c.restore();
}
function corpse(
  x: number,
  y: number,
  dir: number,
  age: number,
  kind: GuardKind = "guard",
): void {
  const ww2 = kind === "ww2";
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(dir, 1);
  if (age < 0.25) {
    // Topple backwards before lying down.
    c.rotate((-Math.PI / 2) * 0.7 * (age / 0.25) ** 2);
    person(0, 0, 1, false, { hp: 1, kind, weapon: ww2 ? "shotgun" : "revolver" });
    c.restore();
    return;
  }
  const coat = ww2 ? "#4e594d" : "#475376";
  r(-32, -2, 50, 3, "#6d0d1c");
  r(-26, -3, 24, 2, "#a3121f");
  r(-10, -3, 14, 2, "#8c1022");
  r(12, -6, 9, 6, "#42232b");
  r(-2, -8, 16, 7, "#2a1a22");
  r(-18, -11, 17, 10, coat);
  r(-1, -9, 3, 8, "#a15631");
  r(0, -9, 2, 2, gold);
  r(-15, -9, 14, 4, "#475376");
  r(-13, -9, 6, 6, "#e02a27");
  r(-9, -7, 4, 3, "#8c1022");
  r(-29, -11, 11, 10, "#df8546");
  r(-26, -8, 2, 2, "#2a1a22");
  r(-22, -8, 2, 2, "#2a1a22");
  r(-27, -4, 6, 1, "#8c1022");
  r(-8, -3, 9, 3, "#2a2a30");
  r(-4, -4, 3, 2, "#ed9954");
  c.restore();
}
function wagon(x: number, n: number, s: Partial<GameState>): void {
  const ww2 = s.theme === "ww2-snow";
  const body = ww2 ? "#545e6a" : "#823131";
  const plank = ww2 ? "#65707d" : "#9e4031";
  const trim = ww2 ? "#8b98a6" : gold;
  const winFrame = ww2 ? "#353c45" : "#54232a";
  const winTop = ww2 ? "#6f8294" : "#bc6340";
  const winMid = ww2 ? "#9eb4c7" : "#ffb755";
  const winBot = ww2 ? "#c8d9e6" : "#ffdc7a";
  const plateBg = ww2 ? "#2e353e" : "#58232a";
  const plateFg = ww2 ? "#dce6f0" : "#ffd578";
  const roofMain = ww2 ? "#424a54" : "#50303a";
  const roofTop = ww2 ? "#dfe9f2" : "#965443";
  const roofRim = ww2 ? "#8b98a6" : "#cc7142";
  const wheelRim = ww2 ? "#4b5561" : "#684039";
  const wheelHub = ww2 ? "#8b98a6" : "#b46741";
  const interior = ww2 ? "#2c333c" : "#40212a";
  const inWinOuter = ww2 ? "#596a7a" : "#995038";
  const inWinInner = ww2 ? "#9eb4c7" : "#ec984c";
  c.save();
  c.translate(x, 0);
  r(0, 277, 260, 6);
  for (let a of [31, 55, 205, 229]) {
    disc(a, 289, 11, ink);
    disc(a, 289, 8, wheelRim);
    disc(a, 289, 6, ink);
    disc(a, 289, 3, wheelHub);
    r(a - 10, 283, 20, 3);
  }
  r(8, 270, 244, 15);
  r(16, 285, 55, 5);
  r(189, 285, 55, 5);
  r(10, 216, 240, 62);
  r(13, 220, 234, 55, body);
  for (let i = 0; i < 57; i++) r(15 + i * 4, 222, 2, 51, plank);
  for (let y of [221, 255, 273]) r(13, y, 234, 2, trim);
  if (ww2) {
    // Steel armor plate seams & rivets
    for (let sx = 44; sx < 240; sx += 44) {
      r(sx, 222, 1, 51, "#353c45");
      for (let ry = 226; ry < 270; ry += 10) r(sx + 2, ry, 1, 1, "#9aa7b5");
    }
  }
  for (let a = 21; a < 234; a += 28) {
    r(a - 2, 225, 22, 28, winFrame);
    r(a, 226, 18, 25, trim);
    r(a + 1, 227, 16, 23);
    r(a + 3, 230, 12, 18, winTop);
    r(a + 3, 234, 12, 14, winMid);
    r(a + 3, 242, 12, 6, winBot);
    r(a + 3, 233, 12, 2);
    r(a + 8, 234, 2, 14);
    r(a - 2, 251, 22, 2, ww2 ? "#7a8794" : "#d27a3e");
    r(a, 260, 19, 10, ww2 ? "#353c45" : "#652329");
    r(a + 1, 261, 17, 8, ww2 ? "#4a5460" : "#91342b");
  }
  r(107, 257, 46, 16, ink);
  r(108, 258, 44, 14, trim);
  r(109, 259, 42, 12, plateBg);
  c.fillStyle = plateFg;
  c.font = "bold 11px monospace";
  c.textAlign = "center";
  c.fillText("0" + (n + 1), 130, 269);
  if (s.inside && n === carAt(s.x ?? 0)) {
    r(14, 220, 232, 54, interior);
    for (let i = 0; i < 8; i++) {
      r(21 + i * 28, 226, 18, 22, inWinOuter);
      r(23 + i * 28, 228, 14, 18, inWinInner);
    }
    const drawCrate = (bx: number, by: number, bw: number, bh: number) => {
      r(bx, by, bw, bh, ink);
      r(bx + 1, by + 1, bw - 2, bh - 2, "#7c482c");
      r(bx + 1, by + 1, bw - 2, 2, "#a8683e");
      r(bx + 1, by + bh - 3, bw - 2, 2, "#593121");
      // Plank seams and wooden frame rails
      r(bx + 1, by + Math.floor(bh / 2), bw - 2, 1, "#593121");
      r(bx + 3, by + 3, 2, bh - 6, "#965a36");
      r(bx + bw - 5, by + 3, 2, bh - 6, "#593121");
      // Diagonal brace
      for (let k = 0; k < Math.min(bw, bh) - 6; k += 2) {
        r(bx + 3 + k, by + 3 + k, 2, 2, "#965a36");
      }
    };
    for (const b of s.boxes ?? []) {
      if (b.car !== n) continue;
      drawCrate(b.x, 274 - b.h, b.w, b.h);
      if (b.hasBody) {
        // Subtle blood stain on the crate showing a body is hidden inside.
        r(b.x + 3, 274 - b.h + 2, 4, 2, "#8c1022");
        r(b.x + 4, 274 - b.h + 4, 2, 3, "#a3121f");
      }
      if (b.stacked) {
        const sw = Math.max(12, b.w - 6);
        const sh = 13;
        drawCrate(b.x + Math.floor((b.w - sw) / 2), 274 - b.h - sh + 1, sw, sh);
      }
    }

    if (s.money === n && !s.hasMoney) {
      disc(157, 265, 8, gold);
      r(153, 254, 8, 5, gold);
      c.fillStyle = ink;
      c.fillText("$", 157, 269);
    }
    if (s.meds?.some((m) => m.car === n && !m.taken)) {
      // First-aid medication tin with a red cross.
      r(67, 261, 16, 12, ink);
      r(68, 262, 14, 10, "#f5ecd7");
      r(72, 259, 6, 2, ink);
      r(74, 264, 2, 6, "#d12323");
      r(72, 266, 6, 2, "#d12323");
    }
  }
  r(4, 210, 252, 10);
  r(9, 207, 242, 5);
  r(14, 205, 232, 4);
  r(15, 206, 230, 2, roofTop);
  r(10, 209, 240, 4, roofMain);
  r(5, 215, 250, 1, roofRim);
  for (let a of [5, 249]) {
    r(a, 221, 6, 55);
    for (let y = 225; y < 277; y += 7) r(a, y, 6, 2, ww2 ? "#7a8794" : "#976144");
  }
  c.restore();
}
function driver(time: number): void {
  const pull = Math.round(2 * Math.sin(time * 1.6));
  const look = time % 8 > 6.5 ? -1 : 1;
  // Brass throttle and pedestal.
  r(44, 260, 10, 13);
  for (let i = 0; i < 10; i++) r(49 + (pull * i) / 10, 261 - i, 2, 2, gold);
  disc(50 + pull, 251, 3, ink);
  r(49 + pull, 250, 3, 2, "#f59448");
  // Work boots, denim overalls and rolled sleeves.
  r(34, 258, 5, 15);
  r(41, 258, 5, 15);
  r(36, 270, 5, 3);
  r(44, 270, 5, 3);
  r(32, 245, 15, 18);
  r(33, 246, 13, 10, "#f1c28a");
  r(34, 251, 11, 10, "#355577");
  for (const x of [35, 42]) {
    r(x, 246, 2, 8, "#355577");
    r(x, 252, 2, 2, gold);
  }
  r(31, 247, 4, 8, "#f4d6a1");
  r(31, 255, 4, 5, "#cf7543");
  r(44, 247, 4, 7, "#ffe1a3");
  r(46, 252, 5 + pull, 3, "#dc884e");
  r(33, 244, 13, 3, "#b4362c");
  // Striped engineer cap, silver hair and moustache.
  c.save();
  c.translate(40, 0);
  c.scale(look, 1);
  r(-6, 234, 12, 11);
  r(-3, 235, 9, 8, "#ed9855");
  r(-5, 235, 3, 6, "#e5c7a3");
  r(3, 237, 2, 2);
  r(5, 239, 3, 2, "#ed9855");
  r(1, 241, 6, 2, "#ffe5b3");
  r(-7, 230, 13, 6);
  r(-6, 231, 11, 3, "#507a98");
  for (const x of [-4, 0, 4]) r(x, 231, 1, 3, "#acc3bf");
  r(0, 234, 9, 2);
  c.restore();
}

function locomotive(
  engine: number,
  time: number,
  open: boolean,
  train: TrainState,
  theme: Theme = "desert",
): void {
  const ww2 = theme === "ww2-snow";
  const trim = ww2 ? "#8b98a6" : gold;
  const cab = ww2 ? "#47505b" : "#632735";
  const cabIn = ww2 ? "#2c333c" : "#452331";
  const boiler = ww2 ? "#3d4650" : "#493043";
  const boilerHi = ww2 ? "#6f7c8a" : "#96504a";
  const band = ww2 ? "#7c8996" : "#b56c48";
  const wheelCol = ww2 ? "#596470" : "#ad5541";
  const spokeCol = ww2 ? "#424a54" : "#974534";
  const steamCol = ww2 ? "#e4eef6" : "#fff0c6";
  c.save();
  c.translate(engine, 0);
  // Steam rises from the stack and trails behind the engine.
  for (let i = 11; i >= 0; i--) {
    const age = (time * 2.1 + i / 12) % 1;
    const x = 142 - 131 * age * age * (train.speed / 150);
    const y = 210 - 72 * age + Math.sin(age * 18) * 3;
    c.globalAlpha = (1 - age) * 0.82;
    disc(Math.round(x), Math.round(y), Math.round(5 + 19 * age), steamCol);
  }
  c.globalAlpha = 1;
  r(0, 272, 174, 13);
  r(4, 210, 52, 66, cab);
  r(0, 205, 61, 6);
  r(4, 206, 53, 1, ww2 ? "#e5eef5" : trim);
  r(0, 217, 61, 7);
  r(5, 216, 51, 2, trim);
  for (let a of [10, 33]) {
    r(a, 228, 18, 24);
    r(a + 2, 230, 14, 19, ww2 ? "#9eb4c7" : "#ffb358");
    if (a === 10) r(a + 8, 230, 2, 19);
  }
  r(5, 256, 50, 2, trim);
  if (open) {
    r(4, 218, 50, 55, cabIn);
    r(11, 224, 34, 21, ww2 ? "#9eb4c7" : "#f6a74b");
    r(27, 224, 3, 21);
    r(5, 273, 48, 2, trim);
  }
  c.save();
  if (!open) {
    c.beginPath();
    c.rect(35, 230, 14, 19);
    c.clip();
  }
  if (train.driverAlive) driver(time);
  c.restore();
  r(53, 241, 110, 35);
  r(56, 244, 103, 18, boiler);
  r(56, 245, 103, 3, boilerHi);
  for (let a of [65, 94, 120, 152]) r(a, 241, 3, 33, band);
  for (let a of [77, 104]) {
    disc(a, 234, 8, ink);
    r(a - 8, 234, 16, 8);
    r(a - 8, 235, 16, 2, trim);
  }
  r(135, 220, 14, 24);
  r(131, 214, 22, 11);
  r(130, 214, 24, 3, trim);
  r(159, 247, 8, 24);
  disc(166, 246, 9, ink);
  disc(167, 246, 6, trim);
  disc(168, 246, 4, "#ffefb1");
  r(158, 275, 17, 5, ww2 ? "#47505b" : "#b7442c");
  for (let i = 0; i < 19; i++) r(166, 280 + i, 8 + Math.floor(i * 0.8), 1);
  const angle = train.distance / 16;
  const dx = Math.round(6 * Math.cos(angle)),
    dy = Math.round(6 * Math.sin(angle));
  for (let a of [18, 48, 81, 114, 146]) {
    let d = a === 146 ? 10 : 16;
    disc(a, 300 - d, d, ink);
    disc(a, 300 - d, d - 3, wheelCol);
    disc(a, 300 - d, d - 5, ink);
    for (let k = 0; k < 8; k++) {
      const theta = angle + (k * Math.PI) / 4;
      for (let j = 3; j < d - 4; j++)
        r(
          a + j * Math.cos(theta),
          300 - d + j * Math.sin(theta),
          2,
          2,
          spokeCol,
        );
    }
    disc(a, 300 - d, 4, trim);
  }
  r(16 + dx, 282 + dy, 102, 4, ww2 ? "#7a8794" : "#af785d");
  r(16 + dx, 282 + dy, 102, 1, ww2 ? "#cdd8e3" : "#ffcb7a");
  for (const a of [18, 48, 81, 114]) disc(a + dx, 284 + dy, 2, trim);
  c.restore();
}
function station() {
  const sky = c.createLinearGradient(0, 0, 0, 240);
  ["#cb6564", "#ffad70", "#ffdf99", "#da7857"].forEach((v, i) =>
    sky.addColorStop(i / 3, v),
  );
  r(0, 0, w, 360, sky);
  disc(w * 0.88, 113, 34, "#ffe8a2");
  repeat(227, 0, (x) => {
    for (let [a, y, l] of [
      [12, 82, 58],
      [67, 89, 29],
      [120, 112, 84],
      [135, 108, 33],
    ])
      r(x + a, y, l, 2, "#ffd892");
    for (let i = 0; i < 227; i++) {
      let y =
        171 + Math.round(14 * Math.cos(i * 0.055) + 6 * Math.sin(i * 0.11));
      r(x + i, y, 1, 100, "#c26a55");
    }
    for (let a of [0, 59, 132, 177]) {
      const y = 192 + (a % 21);
      r(x + a, y, 58, 90, "#874149");
      r(x + a - 2, y, 62, 4, "#673044");
      r(x + a + 12, y - 16, 7, 16, "#874149");
      for (let i = 0; i < 4; i++)
        r(x + a + 5 + i * 12, y + 10, 6, 12, "#ffb556");
    }
  });
  // Telegraph lines beyond the platform
  repeat(132, 10, (x) => {
    r(x + 33, 134, 4, 132, "#603046");
    for (let y of [139, 146]) {
      r(x + 22, y, 26, 2, "#603046");
      for (let i = 0; i < 132; i++)
        r(x + 35 + i, y + Math.sin((i * Math.PI) / 132) * 12, 1, 1, "#603046");
    }
  });
  r(0, 249, w, 111, "#502735");
  // Passenger coaches and an eastbound steam engine
  const engine = w - 191;
  for (let x = engine - 260; x > -260; x -= 260) wagon(x, 0, { inside: false });
  locomotive(engine, 0, false, createTrain());
  r(0, 301, w, 3, "#e08c51");
  for (let y = 307; y < 360; y += 10) {
    r(0, y, w, 9, "#834137");
    r(0, y, w, 1, "#c17145");
    repeat(69, y * 4, (x) => {
      r(x, y, 2, 9);
      r(x + 5, y + 4, 26, 1, "#643334");
      r(x + 44, y + 6, 19, 1, "#a25239");
    });
  }
  // Timber canopy and cast iron brackets
  for (let side of [1, -1]) {
    c.save();
    if (side < 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    r(6, 0, 13, 326);
    r(9, 12, 3, 310, "#693343");
    r(2, 296, 21, 32);
    r(2, 295, 21, 3, "#a75e43");
    if (w < 340) c.scale(0.6, 0.6);
    for (let i = 0; i < 52; i++) r(16 + i, 64 - i, 8, 9);
    r(0, 18, 79, 4);
    r(0, 21, 60, 4);
    const x = Math.min(62, Math.round(w * 0.12));
    r(x, 13, 2, 32);
    if (side === 1) {
      disc(x, 55, 18, ink);
      disc(x, 55, 15, "#ac6445");
      disc(x, 55, 13, "#ffdc91");
      for (let i = 0; i < 12; i++)
        r(
          x + 11 * Math.sin((i * Math.PI) / 6),
          55 + 11 * Math.cos((i * Math.PI) / 6),
          1,
          2,
        );
      r(x - 1, 46, 2, 10);
      for (let i = 0; i < 6; i++) r(x + i, 54 - i, 2, 2);
    } else {
      disc(x, 54, 20, "#ffca632e");
      r(x - 8, 41, 18, 24);
      r(x - 6, 44, 14, 17, gold);
      r(x - 4, 47, 10, 12, "#fff3a8");
      r(x - 10, 40, 22, 4);
      r(x - 5, 37, 12, 4);
      r(x - 2, 65, 6, 3);
    }
    c.restore();
  }
  r(0, 0, w, 15);
  r(0, 5, w, 3, "#68323b");
  r(0, 14, w, 2, "#994937");
  repeat(18, 0, (x) => r(x, 15, 12, 3));
  for (let [x, y, l] of [
    [22, 313, 40],
    [30, 300, 25],
    [w - 60, 318, 32],
  ]) {
    r(x + 9, y - 4, 10, 5);
    r(x, y, l, 16);
    r(x + 2, y + 2, l - 4, 12, "#a24b32");
    r(x + 2, y + 6, l - 4, 2);
    for (let a of [5, l - 8]) r(x + a, y + 1, 3, 14, gold);
  }
}

export function draw(canvas: HTMLCanvasElement, s: GameState): void {
  w = Math.max(
    200,
    Math.round((360 * canvas.clientWidth) / canvas.clientHeight),
  );
  if (canvas.width !== w) {
    canvas.width = w;
    canvas.height = 360;
  }
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) return;
  c = ctx2d;
  if (s.mode === "menu") return station();
  const train = s.train ?? createTrain();
  const t = s.t ?? 0;
  const ww2 = s.theme === "ww2-snow";
  if (ww2) snowyWW2(train.distance / 150, t);
  else desert(train.distance / 150);
  const front = Math.max(0, Math.min(1, (s.x - engineX + 80) / 123));
  const cam = Math.round(s.x - w * 0.42 + front * Math.max(0, 154 - w * 0.58));
  const bridgeTrim = ww2 ? "#8b98a6" : gold;
  const bridgeWood = ww2 ? "#596470" : "#925340";
  const ladderCol = ww2 ? "#7a8794" : "#bc7542";
  for (let i = 0; i < 4; i++) {
    const start = i * pitch - cam;
    wagon(start, i, s);

    const bridge = start + 252;
    r(bridge, 273, 48, 8);
    r(bridge, 273, 48, 2, bridgeTrim);
    for (let j = 0; j < 48; j += 6) r(bridge + j, 277, 3, 2, bridgeWood);
    for (const side of [bridge + 3, bridge + 41]) {
      r(side, 206, 3, 67);
      r(side, 206, 1, 67, bridgeTrim);
    }
    for (let y = 211; y < 273; y += 9) {
      r(bridge + 3, y, 9, 2, ladderCol);
      r(bridge + 35, y, 9, 2, ladderCol);
    }
  }
  if (engineX - cam < w + 30)
    locomotive(engineX - cam, t, !!(s.inside && s.x >= engineX), train, s.theme);
  // The horse is anchored to the train, trailing behind the last wagon, so it
  // scrolls with the camera instead of staying fixed on the screen.
  const trail = horseX(s);
  if (trail - cam < w + 60 && trail - cam > -80)
    horse(trail - cam, 301, train, t);
  for (const g of [...(s.corpses ?? []), ...s.guards]) {
    const zone = deckZone(g.x);
    const gx = Math.round(g.x - cam);
    c.save();
    if (
      g.motion === "deck" &&
      zone % 2 === 0 &&
      !(s.inside && zone === 2 * carAt(s.x))
    ) {
      // Sitting guards stay hidden from outside so the money wagon isn't obvious.
      if (!g.dead && g.sitting) {
        c.restore();
        continue;
      }
      // The exterior wall hides the patrol except through the glass.
      const start = carAt(g.x) * pitch - cam;
      c.beginPath();
      for (let a = 21; a < 234; a += 28) {
        c.rect(start + a + 3, 235, 5, 13);
        c.rect(start + a + 10, 235, 5, 13);
      }
      c.clip();
      c.globalAlpha = 0.8;
    }
    if (g.dead) corpse(gx, g.y, g.dir, t - g.diedAt, g.kind);
    else
      person(
        gx,
        g.y,
        g.dir,
        g.walking && Math.sin(t * 14 + g.x * 0.01) > 0,
        g,
      );
    if (
      !g.dead &&
      g.flash > 0 &&
      s.motion === g.motion &&
      (s.motion === "roof" || deckZone(s.x) === zone)
    )
      r(gx, g.y - 22, Math.round(s.x - g.x), 1, "#ffda6a");
    c.restore();
  }
  for (const h of s.hats ?? []) {
    const zone = deckZone(h.x);
    if (
      h.motion === "deck" &&
      zone % 2 === 0 &&
      !(s.inside && zone === 2 * carAt(s.x))
    )
      continue;
    c.save();
    c.translate(Math.round(h.x - cam), Math.round(h.y));
    c.rotate(h.rot ?? 0);
    if (h.helmet) {
      r(-8, -7, 16, 5, "#394148");
      r(-6, -9, 12, 3, "#4c565f");
      r(-10, -2, 18, 2, "#2a3036");
    } else {
      r(-7, -8, 13, 6);
      r(-5, -9, 8, 2);
      r(-6, -4, 12, 2, "#a95932");
      r(-12, -3, 24, 3);
    }
    c.restore();
  }
  const y = s.y;
  let x = Math.round(s.x - cam);
  person(x, y, s.dir, !!(s.walk && Math.sin(t * 24) > 0), null, {
    wind: s.wind ?? 1,
    t,
    carry: !!s.hasMoney,
    carryCorpse: !!s.carryingCorpse,
    hat: s.hat !== false,
    weapon: s.weapon,
    slash: s.slash ?? 0,
  });
  if ((s.slash ?? 0) > 0) {
    const p = 1 - Math.min(1, (s.slash ?? 0) / 0.14);
    const alpha = Math.max(0, 1 - p * 0.85);
    const cx = x + s.dir * 10;
    const cy = Math.round(y) - 21;
    const start = s.dir === 1 ? -1.15 + p * 0.7 : Math.PI + 1.15 - p * 0.7;
    const end = s.dir === 1 ? -0.2 + p * 1.35 : Math.PI + 0.2 - p * 1.35;
    c.save();
    c.lineCap = "round";
    c.strokeStyle = `rgba(210, 230, 248, ${(alpha * 0.45).toFixed(2)})`;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(cx, cy, 20, Math.min(start, end), Math.max(start, end));
    c.stroke();
    c.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(cx, cy, 21, Math.min(start, end), Math.max(start, end));
    c.stroke();
    // Blade tip glint
    const tipA = end;
    const tx = cx + Math.cos(tipA) * 21;
    const ty = cy + Math.sin(tipA) * 21;
    r(tx - 1, ty - 1, 3, 3, "#ffffff");
    c.restore();
  }
  if ((s.flash ?? 0) > 0) {
    disc(x + s.dir * 24, Math.round(y) - 23, 5, "#ffbf42");
    r(x + s.dir * 24, y - 24, 3, 3, "#fffbe1");
  }
  if (s.pickingUp && (s.pickup ?? 0) > 0) {
    const cy = Math.round(y) - 54;
    c.save();
    c.beginPath();
    c.arc(x, cy, 10, 0, Math.PI * 2);
    c.strokeStyle = "#251724cc";
    c.lineWidth = 4;
    c.stroke();
    c.beginPath();
    c.arc(x, cy, 10, -Math.PI / 2, -Math.PI / 2 + (s.pickup ?? 0) * Math.PI * 2);
    c.strokeStyle = "#ffd578";
    c.lineWidth = 2.5;
    c.lineCap = "round";
    c.stroke();
    c.restore();
  }
}
