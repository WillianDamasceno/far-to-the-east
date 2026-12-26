import { createTrain, advanceTrain } from "./train";
import { isMuted, toggleMute, sfx, updateAmbience } from "./audio";
import {
  createGuards,
  shoot,
  threatened,
  updateGuards,
  weapons,
} from "./guards";
import { render } from "solid-js/web";
import { createSignal, onMount, Show } from "solid-js";
import "@fontsource/rye";
import "@fontsource/ibm-plex-mono/600.css";
import "./style.css";
import { draw } from "./scene";
import type { GameMode, GameState, Level } from "./types";
import {
  carAt,
  pitch,
  roof,
  jump,
  moveJohn,
  windTarget,
  createBoxes,
  createMeds,
  canInteract,
  collectItem,
  pickupCorpse,
  dropCorpse,
} from "./movement";
const LEVELS: Level[] = [
  { id: 1, code: "Train 01", name: "Dune Express", theme: "desert" },
  { id: 2, code: "Train 02", name: "Iron Frost", theme: "ww2-snow" },
];
const initial = (level: Level = LEVELS[0]): GameState => {
  const money = Math.floor(Math.random() * 4);
  return {
    level,
    theme: level.theme,
    x: 130,
    t: 0,
    wind: 1,
    train: createTrain(),
    dir: 1,
    hp: 3,
    weapon: "revolver",
    ammo: 6,
    reload: 0,
    fire: 0,
    flash: 0,
    slash: 0,
    headshot: 0,
    sneakKill: 0,
    pickingUp: false,
    pickup: 0,
    inside: false,
    alert: false,
    inSight: false,
    guards: createGuards(money, level.theme),
    corpses: [],
    carryingCorpse: null,
    hats: [],
    hat: true,
    boxes: createBoxes(),
    meds: createMeds(),
    money,
    hasMoney: false,
    mode: "play",
    motion: "roof",
    y: roof,
    vy: 0,
  };
};
let s: GameState = { ...initial(), mode: "menu" },
  keys = new Set<string>();
const car = () => carAt(s.x);
function action(k: string) {
  if (k === "Escape") {
    if (["pause", "play"].includes(s.mode ?? ""))
      s.mode = s.mode === "play" ? "pause" : "play";
    keys.clear();
    return;
  }
  if (s.mode !== "play") return;
  if (k === "KeyW") {
    const prev = s.motion;
    jump(s);
    if (prev === "roof" && s.motion === "jump") sfx.jump();
  }
  if (k === "Digit1") s.weapon = "revolver";
  if (k === "Digit2") s.weapon = "knife";
  if (k === "KeyE") s.weapon = s.weapon === "knife" ? "revolver" : "knife";
  if (k === "KeyR") {
    if (s.carryingCorpse) {
      dropCorpse(s);
      sfx.land();
      return;
    }
    if (pickupCorpse(s)) {
      sfx.land();
      return;
    }
    if (s.weapon === "revolver" && !s.reload && (s.ammo ?? 0) < 6) {
      s.reload = 2;
      sfx.reloadStart();
    }
  }
  if (k === "KeyQ" && !s.pickingUp && canInteract(s)) {
    s.pickingUp = true;
    s.pickup = 0;
  }
  if (k === "Space" && !s.fire) {
    const w = weapons[s.weapon ?? "revolver"] ?? weapons.revolver;
    if (w.melee) {
      s.fire = w.cooldown ?? 0.35;
      s.slash = 0.14;
      sfx.knifeSwing();
      shoot(s);
      if (s.lastShot === "sneakKill") {
        s.sneakKill = 1.4;
        sfx.sneakKill();
      } else if (s.lastShot === "knifeHit") sfx.knifeHit();
      return;
    }
    if (s.reload) return;
    s.fire = w.cooldown ?? 0.45;
    s.flash = 0.09;
    sfx.shot();
    s.ammo = (s.ammo ?? 6) - 1;
    if (!s.ammo) {
      s.reload = 2;
      sfx.reloadStart();
    }
    shoot(s);
    if (s.lastShot === "headshot") {
      s.headshot = 1.4;
      sfx.headshot();
    } else if (s.lastShot === "hit") sfx.hit();
    else if (s.lastShot === "miss" || s.lastShot === "hatshot") sfx.miss();
  }
}
function update(dt: number) {
  s.t = (s.t ?? 0) + dt;
  s.wind = (s.wind ?? 1) + (windTarget(s) - (s.wind ?? 1)) * Math.min(1, dt * 8);
  if (s.train) advanceTrain(s.train, dt);

  s.fire = Math.max(0, (s.fire ?? 0) - dt);
  s.flash = Math.max(0, (s.flash ?? 0) - dt);
  s.slash = Math.max(0, (s.slash ?? 0) - dt);
  s.headshot = Math.max(0, (s.headshot ?? 0) - dt);
  s.sneakKill = Math.max(0, (s.sneakKill ?? 0) - dt);
  if (s.reload) {
    s.reload = Math.max(0, s.reload - dt);
    if (!s.reload) {
      s.ammo = 6;
      sfx.reloadDone();
    }
  }
  const prevMotion = s.motion;
  const prevHp = s.hp;
  const prevMode = s.mode;
  const move = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  moveJohn(s, move, dt);
  if (
    (prevMotion === "jump" || prevMotion === "fall" || prevMotion === "drop") &&
    (s.motion === "roof" || s.motion === "deck" || s.motion === "ground")
  )
    sfx.land();
  updateGuards(s, dt);
  if (s.guardFired) {
    if (s.guardWeapon === "shotgun") sfx.shotgunShot();
    else sfx.guardShot();
  }
  if (s.hp < prevHp) sfx.hurt();
  s.inSight = threatened(s);
  if (keys.has("KeyQ") && canInteract(s)) {
    s.pickingUp = true;
    s.pickup = Math.min(1, (s.pickup ?? 0) + dt);
    if (s.pickup >= 1) {
      s.pickingUp = false;
      s.pickup = 0;
      const item = collectItem(s);
      if (item === "money") sfx.money();
      else if (item === "med") sfx.heal();
    }
  } else if (s.pickingUp) {
    s.pickingUp = false;
    s.pickup = 0;
  }
  if (s.mode === "won" && prevMode === "play") sfx.win();
  if (s.mode === "lost" && prevMode === "play") sfx.lose();
  updateAmbience(s.train?.speed ?? 0, s.wind, s.mode === "play", dt);
}
const controlsKey = "far-to-the-east:controls-hidden";
const controlsHidden = () => {
  try {
    return localStorage.getItem(controlsKey) === "true";
  } catch {
    return false;
  }
};
const saveControlsHidden = (hidden: boolean) => {
  try {
    localStorage.setItem(controlsKey, String(hidden));
  } catch {
    // Storage can be unavailable (private mode); the choice just won't persist.
  }
};
function LevelCard(props: { level: Level; onStart: (level: Level) => void }) {
  let preview!: HTMLCanvasElement;
  onMount(() => draw(preview, initial(props.level)));
  return (
    <button class="available" onClick={() => props.onStart(props.level)}>
      <canvas ref={preview} aria-hidden="true" />
      <span>{props.level.code}</span>
      <strong>{props.level.name}</strong>
    </button>
  );
}
function LevelMenu(props: { onStart: (level: Level) => void }) {
  return (
    <div class="selection">
      <h1>Far to the East</h1>
      <b>Select a train</b>
      <nav aria-label="Select a train">
        {LEVELS.map((level) => (
          <LevelCard level={level} onStart={props.onStart} />
        ))}
        {[3, 4, 5, 6].map((n) => (
          <button disabled aria-label={`Train 0${n}, locked`}>
            <span>Train 0{n}</span>
            <svg aria-hidden="true" viewBox="0 0 16 18" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M5 0h6v2h2v5h2v10H1V7h2V2h2zm0 7h6V2H5zm2 3v4h2v-4z"
              />
            </svg>
            Locked
          </button>
        ))}
      </nav>
    </div>
  );
}
function Game() {
  let canvas!: HTMLCanvasElement;
  const [ui, set] = createSignal<GameState & { car: number }>({
    ...s,
    car: car(),
  });
  const [controlsVisible, setControlsShown] = createSignal(!controlsHidden());
  const [muted, setMuted] = createSignal(isMuted());
  const setControlsVisible = (visible: boolean) => {
    setControlsShown(visible);
    saveControlsHidden(!visible);
  };
  const [titleOpacity, setTitleOpacity] = createSignal(1);
  let currentLevel = LEVELS[0];
  function reset(mode: GameMode = "play", level: Level = currentLevel) {
    currentLevel = level;
    keys.clear();
    s = { ...initial(level), mode };
    setTitleOpacity(1);
    set({ ...s, car: car() });
    draw(canvas, s);
  }
  onMount(() => {
    window.onkeydown = (e) => {
      if (s.mode === "menu") return;
      if (!e.repeat) {
        keys.add(e.code);
        action(e.code);
      }
    };
    window.onkeyup = (e) => keys.delete(e.code);
    window.onblur = () => {
      if (s.mode === "play") action("Escape");
    };
    new ResizeObserver(() => {
      if (s.mode === "menu") draw(canvas, s);
    }).observe(canvas);
    let last = performance.now();
    function frame(now: number) {
      if (s.mode === "play") update(Math.min(0.05, (now - last) / 1000));
      else updateAmbience(0, 0, false, 0);
      last = now;
      if ((s.t ?? 0) > 3 && titleOpacity() > 0)
        setTitleOpacity(Math.max(0, 1 - ((s.t ?? 0) - 3) / 0.6));
      if (s.mode !== "menu") draw(canvas, s);
      const prev = ui();
      const tracked: (keyof GameState)[] = [
        "hp",
        "ammo",
        "weapon",
        "mode",
        "inside",
        "motion",
        "alert",
        "inSight",
        "money",
        "hasMoney",
      ];
      if (
        tracked.some((k) => s[k] !== prev[k]) ||
        !!s.reload !== !!prev.reload ||
        !!s.headshot !== !!prev.headshot ||
        !!s.sneakKill !== !!prev.sneakKill ||
        !!s.carryingCorpse !== !!prev.carryingCorpse ||
        car() !== prev.car
      )
        set({ ...s, car: car() });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  const control = (key: string, label: string) => (
    <button
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        keys.add(key);
        action(key);
      }}
      onLostPointerCapture={() => keys.delete(key)}
    >
      {label}
    </button>
  );
  return (
    <main
      classList={{
        menu: ui().mode === "menu",
        "controls-hidden": !controlsVisible(),
      }}
    >
      <canvas ref={canvas} />
      <Show
        when={ui().mode !== "menu"}
        fallback={<LevelMenu onStart={(level) => reset("play", level)} />}
      >
        <header>
          <div>
            <strong>John</strong>
            <div class="hearts">
              {"♥".repeat(ui().hp)}
              <span>{"♥".repeat(3 - ui().hp)}</span>
            </div>
          </div>
          <div class="ammo">
            {ui().weapon === "knife"
              ? "Knife · Melee"
              : ui().reload
                ? "Reloading"
                : "Revolver"}
            <Show when={ui().weapon !== "knife"}>
              <div>
                {Array.from({ length: 6 }, (_, i) => (
                  <i classList={{ empty: i >= (ui().ammo ?? 0) }} />
                ))}
              </div>
            </Show>
          </div>
          <button
            class="pause"
            aria-label={muted() ? "Unmute sound" : "Mute sound"}
            onClick={() => setMuted(toggleMute())}
          >
            {muted() ? "🔇" : "🔊"}
          </button>
          <button
            class="pause"
            aria-label="Pause"
            onClick={() => action("Escape")}
          >
            Ⅱ
          </button>
        </header>
        <section style={{ opacity: titleOpacity() }}>
          <b>
            {ui().level?.code ?? "Train 01"} ·{" "}
            {ui().level?.name ?? "Dune Express"}
          </b>
        </section>
        <Show when={(ui().headshot ?? 0) > 0}>
          <div class="headshot" aria-live="polite">
            <svg class="blood-splatter" viewBox="0 0 320 140" aria-hidden="true">
              <g fill="#7a0608">
                <ellipse cx="160" cy="70" rx="112" ry="34" opacity="0.82" />
                <circle cx="72" cy="52" r="18" />
                <circle cx="248" cy="64" r="22" />
                <circle cx="118" cy="36" r="14" />
                <circle cx="204" cy="40" r="16" />
                <circle cx="145" cy="102" r="15" />
                <circle cx="195" cy="98" r="13" />
                <circle cx="42" cy="74" r="9" />
                <circle cx="282" cy="46" r="8" />
                <circle cx="276" cy="92" r="10" />
                <circle cx="90" cy="96" r="8" />
                <circle cx="165" cy="24" r="7" />
              </g>
              <g fill="#b80f0a">
                <ellipse cx="160" cy="70" rx="92" ry="24" opacity="0.9" />
                <path d="M96 86 q2 24 -4 34 q-5 -10 -3 -34 z" />
                <path d="M158 92 q4 28 -2 42 q-7 -12 -4 -42 z" />
                <path d="M222 84 q3 22 -3 32 q-5 -9 -2 -32 z" />
                <circle cx="56" cy="44" r="5" />
                <circle cx="264" cy="36" r="4" />
                <circle cx="294" cy="74" r="5" />
                <circle cx="30" cy="56" r="4" />
              </g>
            </svg>
            <span>HEAD SHOT</span>
          </div>
        </Show>
        <Show when={(ui().sneakKill ?? 0) > 0}>
          <div class="sneaky-death" aria-live="polite">
            <span>SNEAKY DEATH</span>
          </div>
        </Show>
        <div class="hint">
          {ui().inSight
            ? "Shoot the guard"
            : ui().carryingCorpse
              ? "R near a box to hide body · or R to drop"
              : ui().hasMoney
              ? "Get to the rear of the train and jump on the horse"
              : !ui().inside
                ? ui().motion === "deck"
                  ? "Walk into a wagon · W to climb"
                  : null
                : ui().money === car()
                  ? "Walk to the cash bag · Hold Q to take"
                  : "No cash here"}
        </div>
        <Show
          when={controlsVisible()}
          fallback={
            <button
              class="show-controls"
              aria-label="Show controls"
              onClick={() => setControlsVisible(true)}
            >
              ?
            </button>
          }
        >
          <footer>
            <div>
              {control("KeyA", "A")}
              {control("KeyD", "D")} Move
            </div>
            <div>
              {control("KeyW", "W")} {ui().motion === "deck" ? "Climb" : "Jump"}
            </div>

            <div>
              {control("Space", "Space")}{" "}
              {ui().weapon === "knife" ? "Slash" : "Shoot"}
            </div>
            <div>{control("KeyE", "E")} Weapon</div>
            <div>{control("KeyR", "R")} Reload</div>
            <div>{control("KeyQ", "Q")} Take</div>
            <button
              class="hide-controls"
              aria-label="Hide controls"
              onClick={() => setControlsVisible(false)}
            >
              ×
            </button>
          </footer>
        </Show>
        <Show when={ui().mode !== "play"}>
          <article classList={{ lost: ui().mode === "lost" }}>
            <Show
              when={ui().mode === "lost"}
              fallback={
                <h2>
                  {ui().mode === "won" ? "Money stolen!" : "Paused"}
                </h2>
              }
            >
              <div class="rip-title">
                <svg
                  class="blood-splatter"
                  viewBox="0 0 320 140"
                  aria-hidden="true"
                >
                  <g fill="#7a0608">
                    <ellipse cx="160" cy="70" rx="112" ry="34" opacity="0.82" />
                    <circle cx="72" cy="52" r="18" />
                    <circle cx="248" cy="64" r="22" />
                    <circle cx="118" cy="36" r="14" />
                    <circle cx="204" cy="40" r="16" />
                    <circle cx="145" cy="102" r="15" />
                    <circle cx="195" cy="98" r="13" />
                    <circle cx="42" cy="74" r="9" />
                    <circle cx="282" cy="46" r="8" />
                    <circle cx="276" cy="92" r="10" />
                    <circle cx="90" cy="96" r="8" />
                    <circle cx="165" cy="24" r="7" />
                  </g>
                  <g fill="#b80f0a">
                    <ellipse cx="160" cy="70" rx="92" ry="24" opacity="0.9" />
                    <path d="M96 86 q2 24 -4 34 q-5 -10 -3 -34 z" />
                    <path d="M158 92 q4 28 -2 42 q-7 -12 -4 -42 z" />
                    <path d="M222 84 q3 22 -3 32 q-5 -9 -2 -32 z" />
                    <circle cx="56" cy="44" r="5" />
                    <circle cx="264" cy="36" r="4" />
                    <circle cx="294" cy="74" r="5" />
                    <circle cx="30" cy="56" r="4" />
                  </g>
                </svg>
                <h2>R.I.P John</h2>
              </div>
            </Show>
            <Show when={ui().mode === "pause"}>
              <button onClick={() => action("Escape")}>Resume</button>
            </Show>
            <button onClick={() => reset()}>Restart train</button>
            <button onClick={() => reset("menu")}>Select a train</button>
          </article>
        </Show>
      </Show>
    </main>
  );
}
render(Game, document.getElementById("root")!);
