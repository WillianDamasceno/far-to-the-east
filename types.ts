export type Theme = "desert" | "ww2-snow";

export interface Level {
  id: number;
  code: string;
  name: string;
  theme: Theme;
}

export interface TrainState {
  driverAlive: boolean;
  speed: number;
  distance: number;
}

export type GuardAlertState = "unaware" | "attention" | "aware";
export type GuardKind = "guard" | "ww2";
export type GuardTactic = "close" | "far";
export type GuardRole = "hunt" | "defend";
export type WeaponId = "revolver" | "shotgun" | "knife";
export type Motion =
  | "roof"
  | "jump"
  | "fall"
  | "climb"
  | "deck"
  | "drop"
  | "ground"
  | "mounted";
export type GameMode = "menu" | "play" | "pause" | "won" | "lost";

export type ShotResult =
  | "hit"
  | "miss"
  | "headshot"
  | "hatshot"
  | "knifeHit"
  | "knifeMiss"
  | "sneakKill"
  | null;

export interface Guard {
  x: number;
  y: number;
  dir: number;
  target: number;
  speed: number;
  wait: number;
  walking: boolean;
  sitting?: boolean;
  motion: "deck" | "roof" | "climb" | "fall" | "jump";
  hp: number;
  state: GuardAlertState;
  kind?: GuardKind;
  weapon?: WeaponId;
  tactic: GuardTactic;
  role?: GuardRole;
  fleeing?: boolean;
  hat?: boolean;
  attack: number;
  flash: number;
  landing?: number;
  takeoff?: number;
  progress?: number;
  search?: { x: number; motion: "roof" | "deck" } | null;
  dead?: false;
}

export interface Corpse {
  x: number;
  y: number;
  dir: number;
  motion: "deck" | "roof" | "climb" | "fall" | "jump";
  kind?: GuardKind;
  dead: true;
  hp?: 0;
  diedAt: number;
}

export interface DroppedHat {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  rot?: number;
  vrot?: number;
  floor?: number;
  motion: Motion;
  helmet?: boolean;
  landed: boolean;
}

export interface WoodenBox {
  car: number;
  x: number;
  w: number;
  h: number;
  stacked: boolean;
  hasBody?: boolean;
}

export interface Medkit {
  car: number;
  x: number;
  taken: boolean;
}

export interface GameState {
  level?: Level;
  theme?: Theme;
  x: number;
  y: number;
  vy?: number;
  t?: number;
  wind?: number;
  train?: TrainState;
  dir: number;
  walk?: number;
  hp: number;
  weapon?: WeaponId;
  ammo?: number;
  reload?: number;
  fire?: number;
  flash?: number;
  slash?: number;
  headshot?: number;
  sneakKill?: number;
  pickingUp?: boolean;
  pickup?: number;
  inside?: boolean;
  alert?: boolean;
  inSight?: boolean;
  guards: Guard[];
  corpses?: Corpse[];
  carryingCorpse?: Corpse | null;
  hats?: DroppedHat[];
  hat?: boolean;
  boxes?: WoodenBox[];
  meds?: Medkit[];
  money?: number;
  hasMoney?: boolean;
  mode?: GameMode;
  motion: Motion;
  target?: number;
  lastShot?: ShotResult;
  guardFired?: boolean;
  guardWeapon?: WeaponId;
  roll?: () => number;
  headshotRoll?: () => number;
  hatRoll?: () => number;
}
