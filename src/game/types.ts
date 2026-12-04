export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type DoorState = 'LOCKED' | 'OPEN';

export type BoostKey = 'arc' | 'cooldown' | 'speed' | 'damage' | 'vitality';

export type EnemyKind =
  | 'bat'
  | 'zombie'
  | 'eye_bat'
  | 'mace_zombie'
  | 'missile_bat'
  | 'bloat_zombie'
  | 'icosahedron_boss';

export type ProjectileKind = 'laser' | 'mace';

export interface BoostDefinition {
  key: BoostKey;
  label: string;
  detail: string;
  accent: string;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  moveSpeed: number;
  swordCooldown: number;
  swordTimer: number;
  swordRange: number;
  swordArc: number;
  swordDamage: number;
  hitFlashTimer: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  knockResist: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  spawnTimer: number;
  spawnDuration: number;
  hitFlashTimer: number;
  animPhase: number;
  // Shooter / Suicider / Boss state fields
  attackCooldown: number;
  telegraphTimer: number;
  aimAngle: number;
  dashState?: 'approach' | 'locking' | 'dashing';
  dashVx?: number;
  dashVy?: number;
  // Boss 3D orientation & spawning
  rotX?: number;
  rotY?: number;
  rotZ?: number;
  spawnedByBoss?: boolean;
}

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  life: number;
}

export interface ExplosionEffect {
  x: number;
  y: number;
  radius: number;
  color: string;
  elapsed: number;
  duration: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  arc: number;
  range: number;
  elapsed: number;
  duration: number;
  swingDirection: 1 | -1;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  elapsed: number;
  duration: number;
}

export interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  elapsed: number;
  duration: number;
}

export interface StatShrine {
  id: number;
  x: number;
  y: number;
  radius: number;
  boost: BoostDefinition;
  claimed: boolean;
  fadeTimer: number;
  pulsePhase: number;
}

export interface HudSnapshot {
  gameState: GameState;
  hp: number;
  maxHp: number;
  roomNumber: number;
  enemiesRemaining: number;
  totalEnemiesInRoom: number;
  totalDefeated: number;
  doorState: DoorState;
  activeBoosts: string[];
  bestRoom: number;
  bossHp: number | null;
  bossMaxHp: number | null;
}
