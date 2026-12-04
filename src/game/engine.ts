import {gameAudio} from './audio';
import {renderIcosahedronBoss} from './icosahedron';
import {
  AttackId,
  BoostDefinition,
  DoorState,
  Enemy,
  EnemyKind,
  ExplosionEffect,
  FloatingLabel,
  GameState,
  HudSnapshot,
  LightningEffect,
  Particle,
  Player,
  Projectile,
  SlashEffect,
  StatShrine,
} from './types';

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 600;
const WALL_THICKNESS = 44;
const DOOR_WIDTH = 104;
const DOOR_HALF = DOOR_WIDTH / 2;
const DOOR_CENTER_X = ARENA_WIDTH / 2;
const TRANSITION_DURATION = 0.24;

const ATTACK_LABELS: Record<AttackId, string> = {
  sword: 'Sword',
  fireball: 'Fireball',
  scythe: 'Scythe',
  lightning: 'Lightning',
  shield: 'Shield',
  slow_aura: 'Slow Aura',
  poison_aura: 'Poison Aura',
};

const ABILITY_UNLOCK_POOL: BoostDefinition[] = [
  {
    key: 'unlock_fireball',
    label: 'Fireball',
    detail: 'Auto ranged bolt',
    accent: '#F97316',
    unlockAttack: 'fireball',
  },
  {
    key: 'unlock_scythe',
    label: 'Scythe',
    detail: 'Orbiting blade',
    accent: '#E2E8F0',
    unlockAttack: 'scythe',
  },
  {
    key: 'unlock_lightning',
    label: 'Lightning',
    detail: 'Random sky strike',
    accent: '#FACC15',
    unlockAttack: 'lightning',
  },
  {
    key: 'unlock_shield',
    label: 'Shield',
    detail: 'Guards your heading',
    accent: '#38BDF8',
    unlockAttack: 'shield',
  },
  {
    key: 'unlock_slow_aura',
    label: 'Slowing Aura',
    detail: 'Chills nearby foes',
    accent: '#22D3EE',
    unlockAttack: 'slow_aura',
  },
  {
    key: 'unlock_poison_aura',
    label: 'Poison Aura',
    detail: 'Ticks area damage',
    accent: '#4ADE80',
    unlockAttack: 'poison_aura',
  },
];

const BOOST_POOL: BoostDefinition[] = [
  {
    key: 'arc',
    label: 'Wider Arc',
    detail: '+22 deg sword',
    accent: '#38BDF8',
  },
  {
    key: 'cooldown',
    label: 'Sword Tempo',
    detail: '-14% sword delay',
    accent: '#38BDF8',
  },
  {
    key: 'reach',
    label: 'Longer Reach',
    detail: '+18 sword range',
    accent: '#38BDF8',
  },
  {
    key: 'damage',
    label: 'Keen Edge',
    detail: '+1 sword damage',
    accent: '#F59E0B',
  },
  {
    key: 'speed',
    label: 'Swift Step',
    detail: '+12% move speed',
    accent: '#10B981',
  },
  {
    key: 'vitality',
    label: 'Vitality',
    detail: '+1 HP restored',
    accent: '#10B981',
  },
  {
    key: 'fireball_damage',
    label: 'Molten Core',
    detail: '+1 fireball dmg',
    accent: '#F97316',
    requiresAttack: 'fireball',
  },
  {
    key: 'fireball_size',
    label: 'Blazing Orb',
    detail: '+40% fireball size',
    accent: '#FB923C',
    requiresAttack: 'fireball',
  },
  {
    key: 'fireball_cooldown',
    label: 'Rapid Ember',
    detail: '-18% fireball cd',
    accent: '#F97316',
    requiresAttack: 'fireball',
  },
  {
    key: 'fireball_count',
    label: 'Split Fireball',
    detail: '+1 fireball bolt',
    accent: '#FB923C',
    requiresAttack: 'fireball',
  },
  {
    key: 'scythe_size',
    label: 'Giant Scythe',
    detail: '+38% scythe size',
    accent: '#E2E8F0',
    requiresAttack: 'scythe',
  },
  {
    key: 'scythe_speed',
    label: 'Whirling Edge',
    detail: '+25% orbit speed',
    accent: '#CBD5E1',
    requiresAttack: 'scythe',
  },
  {
    key: 'scythe_count',
    label: 'Extra Scythe',
    detail: '+1 orbiting scythe',
    accent: '#E2E8F0',
    requiresAttack: 'scythe',
  },
  {
    key: 'scythe_damage',
    label: 'Honed Crescent',
    detail: '+0.5 scythe dmg',
    accent: '#94A3B8',
    requiresAttack: 'scythe',
  },
  {
    key: 'lightning_count',
    label: 'Chain Strike',
    detail: '+1 extra strike',
    accent: '#7DD3FC',
    requiresAttack: 'lightning',
  },
  {
    key: 'lightning_cooldown',
    label: 'Storm Cadence',
    detail: '-20% lightning cd',
    accent: '#FACC15',
    requiresAttack: 'lightning',
  },
  {
    key: 'lightning_damage',
    label: 'High Voltage',
    detail: '+1 lightning dmg',
    accent: '#FACC15',
    requiresAttack: 'lightning',
  },
  {
    key: 'shield_size',
    label: 'Bulwark Shield',
    detail: '+28 deg shield arc',
    accent: '#38BDF8',
    requiresAttack: 'shield',
  },
  {
    key: 'shield_count',
    label: 'Split Bucklers',
    detail: '+1 smaller shield',
    accent: '#7DD3FC',
    requiresAttack: 'shield',
  },
  {
    key: 'aura_area',
    label: 'Expanding Auras',
    detail: '+28 aura radius',
    accent: '#2DD4BF',
    requiresAnyAttack: ['slow_aura', 'poison_aura'],
  },
  {
    key: 'slow_strength',
    label: 'Deep Chill',
    detail: '+14% enemy slow',
    accent: '#22D3EE',
    requiresAttack: 'slow_aura',
  },
  {
    key: 'poison_rate',
    label: 'Festering Spores',
    detail: '+28% poison ticks',
    accent: '#4ADE80',
    requiresAttack: 'poison_aura',
  },
];

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;

  private gameState: GameState = 'TITLE_MENU';
  private roomNumber = 1;
  private bestRoom = 1;
  private totalDefeated = 0;
  private totalEnemiesInRoom = 5;
  private doorState: DoorState = 'LOCKED';
  private doorOpenAnim = 0;
  private transitionTimer = 0;
  private swingDirection: 1 | -1 = 1;
  private nextEntityId = 1;
  private screenShake = 0;

  private player: Player;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private lightningBolts: LightningEffect[] = [];
  private explosions: ExplosionEffect[] = [];
  private slashes: SlashEffect[] = [];
  private particles: Particle[] = [];
  private floatingLabels: FloatingLabel[] = [];
  private shrines: StatShrine[] = [];
  private scytheHitTimers = new Map<number, number>();
  private shieldHitTimers = new Map<number, number>();
  private shrineGraceTimer = 0;
  private activeBoosts: string[] = [];

  private keysDown = new Set<string>();
  private touchMoveVector = {x: 0, y: 0};
  private lastHudSignature = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D rendering context.');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;

    try {
      const savedBest = window.localStorage.getItem('stone_blade_best_room');
      if (savedBest) {
        const parsed = parseInt(savedBest, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          this.bestRoom = parsed;
        }
      }
    } catch {
      // Ignore storage failures in restricted frames
    }

    this.player = this.createInitialPlayer();
    this.setupRoom(1, false);
    this.emitHud(true);
  }

  private createInitialPlayer(): Player {
    return {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT - WALL_THICKNESS - 58,
      vx: 0,
      vy: 0,
      radius: 16,
      facingAngle: -Math.PI / 2,
      hp: 5,
      maxHp: 5,
      invulnTimer: 0,
      moveSpeed: 242,
      unlockedAttacks: ['sword'],
      swordCooldown: 0.68,
      swordTimer: 0.25,
      swordRange: 138,
      swordArc: (114 * Math.PI) / 180,
      swordDamage: 1,
      fireballCooldown: 1.3,
      fireballTimer: 0.55,
      fireballDamage: 1,
      fireballRadius: 8,
      fireballCount: 1,
      scytheAngle: 0,
      scytheOrbitRadius: 72,
      scytheAngularSpeed: 3.6,
      scytheRadius: 15,
      scytheDamage: 0.5,
      scytheCount: 1,
      lightningCooldown: 2.25,
      lightningTimer: 1.15,
      lightningDamage: 1.5,
      lightningCount: 1,
      shieldCount: 1,
      shieldOrbitRadius: 31,
      shieldArc: (74 * Math.PI) / 180,
      shieldBlockFlash: 0,
      slowAuraRadius: 118,
      slowAuraStrength: 0.32,
      poisonAuraRadius: 108,
      poisonTickInterval: 0.75,
      poisonTimer: 0.35,
      poisonDamage: 0.5,
      poisonPulseTimer: 0,
      hitFlashTimer: 0,
    };
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.keysDown.clear();
  }

  public resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(ARENA_WIDTH * dpr);
    const targetH = Math.round(ARENA_HEIGHT * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  public startNewRun(): void {
    gameAudio.unlock();
    this.player = this.createInitialPlayer();
    this.roomNumber = 1;
    this.totalDefeated = 0;
    this.activeBoosts = [];
    this.slashes = [];
    this.projectiles = [];
    this.lightningBolts = [];
    this.explosions = [];
    this.particles = [];
    this.floatingLabels = [];
    this.shrines = [];
    this.scytheHitTimers.clear();
    this.shieldHitTimers.clear();
    this.transitionTimer = 0;
    this.screenShake = 0;
    this.gameState = 'PLAYING';
    this.setupRoom(1, true);
    gameAudio.playRoomEnter();
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.keysDown.clear();
      this.emitHud(true);
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud(true);
    }
  }

  public setKeyState(code: string, isPressed: boolean): void {
    if (isPressed) {
      this.keysDown.add(code);
    } else {
      this.keysDown.delete(code);
    }
  }

  public clearInputs(): void {
    this.keysDown.clear();
    this.touchMoveVector = {x: 0, y: 0};
  }

  public setTouchVector(x: number, y: number): void {
    this.touchMoveVector = {x, y};
  }

  public getState(): GameState {
    return this.gameState;
  }

  private isBossRoom(room: number): boolean {
    return room > 0 && room % 5 === 0;
  }

  private pickSpawnPoint(minDistanceFromPlayer = 210): {x: number; y: number} {
    const minX = WALL_THICKNESS + 36;
    const maxX = ARENA_WIDTH - WALL_THICKNESS - 36;
    const minY = WALL_THICKNESS + 36;
    const maxY = ARENA_HEIGHT - WALL_THICKNESS - 135;

    let sx = minX + Math.random() * (maxX - minX);
    let sy = minY + Math.random() * (maxY - minY);

    for (let attempt = 0; attempt < 16; attempt++) {
      const distToPlayer = Math.hypot(sx - this.player.x, sy - this.player.y);
      if (distToPlayer >= minDistanceFromPlayer) break;
      sx = minX + Math.random() * (maxX - minX);
      sy = minY + Math.random() * (maxY - minY);
    }
    return {x: sx, y: sy};
  }

  private createEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    room: number,
    spawnDelay: number,
    spawnedByBoss = false
  ): Enemy {
    const isEarly = room <= 5;
    const scaleStep = Math.max(0, room - 1);
    const speedBonus = isEarly
      ? Math.min(18, scaleStep * 3)
      : Math.min(64, 18 + (room - 5) * 4.5);
    const id = this.nextEntityId++;

    switch (kind) {
      case 'zombie': {
        const hp = isEarly ? 2 : 3 + Math.floor((room - 5) / 5);
        return {
          id,
          kind,
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: isEarly ? 0.5 : 0.4,
          radius: 17,
          hp,
          maxHp: hp,
          speed: (isEarly ? 52 : 62 + speedBonus * 0.45) * (0.94 + Math.random() * 0.12),
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: 0,
          telegraphTimer: 0,
          aimAngle: 0,
          spawnedByBoss,
        };
      }
      case 'eye_bat': {
        const hp = isEarly ? 1 : 2 + Math.floor((room - 5) / 7);
        return {
          id,
          kind,
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: 0.9,
          radius: 15,
          hp,
          maxHp: hp,
          speed: (isEarly ? 105 : 126) + speedBonus * 0.55,
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: (isEarly ? 1.7 : 1.1) + Math.random() * 0.9,
          telegraphTimer: 0,
          aimAngle: Math.atan2(this.player.y - y, this.player.x - x),
          spawnedByBoss,
        };
      }
      case 'mace_zombie': {
        const hp = isEarly ? 2 : 3 + Math.floor((room - 5) / 5);
        return {
          id,
          kind,
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: isEarly ? 0.48 : 0.38,
          radius: 18,
          hp,
          maxHp: hp,
          speed: (isEarly ? 48 : 58) + speedBonus * 0.4,
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: (isEarly ? 1.9 : 1.3) + Math.random() * 0.8,
          telegraphTimer: 0,
          aimAngle: Math.atan2(this.player.y - y, this.player.x - x),
          spawnedByBoss,
        };
      }
      case 'missile_bat': {
        const hp = room >= 8 ? 2 : 1;
        return {
          id,
          kind,
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: 0.85,
          radius: 14,
          hp,
          maxHp: hp,
          speed: (isEarly ? 98 : 118) + speedBonus * 0.5,
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: (isEarly ? 0.95 : 0.6) + Math.random() * 0.5,
          telegraphTimer: 0,
          aimAngle: Math.atan2(this.player.y - y, this.player.x - x),
          dashState: 'approach',
          dashVx: 0,
          dashVy: 0,
          spawnedByBoss,
        };
      }
      case 'bloat_zombie': {
        const hp = isEarly ? 2 : 4 + Math.floor((room - 5) / 6);
        return {
          id,
          kind,
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: isEarly ? 0.65 : 0.55,
          radius: 19,
          hp,
          maxHp: hp,
          speed: (isEarly ? 44 : 52) + speedBonus * 0.35,
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: 0,
          telegraphTimer: 0,
          aimAngle: 0,
          spawnedByBoss,
        };
      }
      case 'icosahedron_boss': {
        const tier = Math.max(1, Math.floor(room / 5));
        const hp = tier === 1 ? 16 : 26 + (tier - 2) * 16;
        const initAngle = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.6);
        const speed = tier === 1 ? 52 : 64 + Math.min(36, (tier - 1) * 10);
        return {
          id,
          kind,
          x,
          y,
          vx: Math.cos(initAngle) * speed,
          vy: Math.sin(initAngle) * speed,
          knockVx: 0,
          knockVy: 0,
          knockResist: tier === 1 ? 0.22 : 0.16,
          radius: 44,
          hp,
          maxHp: hp,
          speed,
          spawnTimer: 0.6,
          spawnDuration: 0.6,
          hitFlashTimer: 0,
          animPhase: 0,
          attackCooldown: tier === 1 ? 2.6 : 1.8,
          telegraphTimer: 0,
          aimAngle: 0,
          rotX: 0.4,
          rotY: 0.7,
          rotZ: 0.1,
        };
      }
      case 'bat':
      default: {
        const hp = room >= 7 && Math.random() < Math.min(0.4, (room - 6) * 0.06) ? 2 : 1;
        return {
          id,
          kind: 'bat',
          x,
          y,
          vx: 0,
          vy: 0,
          knockVx: 0,
          knockVy: 0,
          knockResist: 1,
          radius: hp > 1 ? 15 : 14,
          hp,
          maxHp: hp,
          speed: ((isEarly ? 92 : 112) + speedBonus) * (0.92 + Math.random() * 0.16),
          spawnTimer: spawnDelay,
          spawnDuration: Math.max(0.38, spawnDelay),
          hitFlashTimer: 0,
          animPhase: Math.random() * Math.PI * 2,
          attackCooldown: 0,
          telegraphTimer: 0,
          aimAngle: 0,
          spawnedByBoss,
        };
      }
    }
  }

  private chooseRoomRoster(room: number): EnemyKind[] {
    if (room === 1) {
      return ['bat', 'bat', 'bat', 'bat'];
    }
    if (room === 2) {
      return ['bat', 'bat', 'bat', 'zombie'];
    }
    if (room === 3) {
      return ['bat', 'bat', 'zombie', 'eye_bat', 'missile_bat'];
    }
    if (room === 4) {
      return ['bat', 'zombie', 'eye_bat', 'mace_zombie', 'bloat_zombie'];
    }

    const total = Math.min(20, 5 + Math.floor((room - 2) * 1.05));
    const weights: Array<{kind: EnemyKind; w: number}> = [
      {kind: 'bat', w: Math.max(1.2, 4 - room * 0.15)},
      {kind: 'zombie', w: 2.2},
      {kind: 'eye_bat', w: 1.8 + Math.min(1.5, room * 0.08)},
      {kind: 'mace_zombie', w: 1.5 + Math.min(1.5, room * 0.08)},
      {kind: 'missile_bat', w: 1.5 + Math.min(1.4, room * 0.07)},
      {kind: 'bloat_zombie', w: 1.4 + Math.min(1.3, room * 0.06)},
    ];
    const totalWeight = weights.reduce((acc, item) => acc + item.w, 0);

    const roster: EnemyKind[] = [];
    for (let i = 0; i < total; i++) {
      let roll = Math.random() * totalWeight;
      let picked: EnemyKind = 'bat';
      for (const item of weights) {
        roll -= item.w;
        if (roll <= 0) {
          picked = item.kind;
          break;
        }
      }
      roster.push(picked);
    }
    return roster;
  }

  private pickBossSpawnVariant(room: number): EnemyKind {
    const tier = Math.max(1, Math.floor(room / 5));
    const pool: EnemyKind[] =
      tier === 1
        ? ['bat', 'bat', 'zombie', 'eye_bat']
        : tier === 2
          ? ['bat', 'zombie', 'eye_bat', 'mace_zombie', 'missile_bat', 'bloat_zombie']
          : ['zombie', 'eye_bat', 'mace_zombie', 'missile_bat', 'bloat_zombie', 'eye_bat'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private setupRoom(room: number, spawnEnemies: boolean): void {
    this.roomNumber = room;
    if (room > this.bestRoom) {
      this.bestRoom = room;
      try {
        window.localStorage.setItem('stone_blade_best_room', String(this.bestRoom));
      } catch {
        // Ignore storage errors
      }
    }

    this.player.x = ARENA_WIDTH / 2;
    this.player.y = ARENA_HEIGHT - WALL_THICKNESS - 54;
    this.player.facingAngle = -Math.PI / 2;
    this.player.swordTimer = 0.28;
    this.player.fireballTimer = 0.55;
    this.player.lightningTimer = 1.2;

    this.enemies = [];
    this.projectiles = [];
    this.lightningBolts = [];
    this.explosions = [];
    this.shrines = [];
    this.slashes = [];
    this.scytheHitTimers.clear();
    this.shieldHitTimers.clear();
    this.doorState = 'LOCKED';
    this.doorOpenAnim = 0;

    if (!spawnEnemies) {
      this.totalEnemiesInRoom = 5;
      return;
    }

    if (this.isBossRoom(room)) {
      const boss = this.createEnemy(
        'icosahedron_boss',
        ARENA_WIDTH / 2,
        ARENA_HEIGHT * 0.36,
        room,
        0.55
      );
      this.enemies.push(boss);
      this.totalEnemiesInRoom = 1;
      gameAudio.playBossSpawn();
      this.floatingLabels.push({
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT * 0.24,
        text: `Chamber ${room} · The Icosahedron`,
        color: '#818CF8',
        elapsed: 0,
        duration: 1.8,
      });
      return;
    }

    const roster = this.chooseRoomRoster(room);
    this.totalEnemiesInRoom = roster.length;

    roster.forEach((kind, i) => {
      const pt = this.pickSpawnPoint(210);
      const delay = 0.36 + (i % 5) * 0.05;
      this.enemies.push(this.createEnemy(kind, pt.x, pt.y, room, delay));
    });
  }

  private getMovementInput(): {x: number; y: number} {
    let ix = this.touchMoveVector.x;
    let iy = this.touchMoveVector.y;

    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) ix -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) ix += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) iy -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) iy += 1;

    const len = Math.hypot(ix, iy);
    if (len > 0.001) {
      return {x: ix / len, y: iy / len};
    }
    return {x: 0, y: 0};
  }

  private update(dt: number): void {
    if (this.gameState !== 'PLAYING') {
      this.updateAmbientEffects(dt * 0.4);
      return;
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 28);
    }

    if (this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - dt);
      this.updateParticlesAndLabels(dt);
      if (this.transitionTimer === 0) {
        this.emitHud(true);
      }
      return;
    }

    if (this.doorState === 'OPEN' && this.doorOpenAnim < 1) {
      this.doorOpenAnim = Math.min(1, this.doorOpenAnim + dt * 5.2);
    }

    if (this.shrineGraceTimer > 0) {
      this.shrineGraceTimer = Math.max(0, this.shrineGraceTimer - dt);
    }

    this.updatePlayer(dt);
    this.updateAutoSword(dt);
    this.updateAutoFireball(dt);
    this.updateOrbitingScythe(dt);
    this.updateAutoLightning(dt);
    this.updatePoisonAura(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateExplosions(dt);
    this.updateShrines(dt);
    this.checkDoorEntry();
    this.updateParticlesAndLabels(dt);

    if (this.enemies.length === 0 && this.doorState === 'LOCKED') {
      this.unlockDoorAndSpawnShrines();
    }

    this.emitHud(false);
  }

  private updateAmbientEffects(dt: number): void {
    for (const shrine of this.shrines) {
      shrine.pulsePhase += dt * 3;
    }
    for (const enemy of this.enemies) {
      if (enemy.kind === 'icosahedron_boss') {
        enemy.rotX = (enemy.rotX ?? 0) + dt * 0.6;
        enemy.rotY = (enemy.rotY ?? 0) + dt * 0.9;
        enemy.rotZ = (enemy.rotZ ?? 0) + dt * 0.4;
      }
    }
  }

  private updatePlayer(dt: number): void {
    const move = this.getMovementInput();
    this.player.vx = move.x * this.player.moveSpeed;
    this.player.vy = move.y * this.player.moveSpeed;

    if (move.x !== 0 || move.y !== 0) {
      this.player.facingAngle = Math.atan2(move.y, move.x);
    }

    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    const minX = WALL_THICKNESS + this.player.radius;
    const maxX = ARENA_WIDTH - WALL_THICKNESS - this.player.radius;
    const minY = WALL_THICKNESS + this.player.radius;
    const maxY = ARENA_HEIGHT - WALL_THICKNESS - this.player.radius;

    const inDoorwayX = Math.abs(this.player.x - DOOR_CENTER_X) < DOOR_HALF - 10;
    const allowTopRecess = this.doorState === 'OPEN' && inDoorwayX;

    this.player.x = clamp(this.player.x, minX, maxX);
    this.player.y = clamp(
      this.player.y,
      allowTopRecess ? WALL_THICKNESS - 14 : minY,
      maxY
    );

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }
    if (this.player.hitFlashTimer > 0) {
      this.player.hitFlashTimer = Math.max(0, this.player.hitFlashTimer - dt);
    }
  }

  private updateAutoSword(dt: number): void {
    this.player.swordTimer -= dt;
    if (this.player.swordTimer <= 0) {
      this.player.swordTimer += this.player.swordCooldown;
      this.performSwordSwing();
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const slash = this.slashes[i];
      slash.x = this.player.x;
      slash.y = this.player.y;
      slash.elapsed += dt;
      if (slash.elapsed >= slash.duration) {
        this.slashes.splice(i, 1);
      }
    }
  }

  private performSwordSwing(): void {
    const angle = this.player.facingAngle;
    const arc = this.player.swordArc;
    const range = this.player.swordRange;

    this.slashes.push({
      x: this.player.x,
      y: this.player.y,
      angle,
      arc,
      range,
      elapsed: 0,
      duration: 0.16,
      swingDirection: this.swingDirection,
    });
    this.swingDirection = this.swingDirection === 1 ? -1 : 1;

    gameAudio.playSwing();

    let hitAny = false;
    let killedAny = false;
    let bossDied = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.spawnTimer > 0) continue;

      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = Math.hypot(dx, dy);

      if (dist > range + enemy.radius) continue;

      let insideCone = dist <= this.player.radius + enemy.radius + 6;
      if (!insideCone && dist > 0.001) {
        const angleToEnemy = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(angleToEnemy - angle));
        const angularAllowance =
          arc * 0.5 + Math.asin(Math.min(1, enemy.radius / dist));
        insideCone = diff <= angularAllowance;
      }

      if (!insideCone) continue;

      hitAny = true;
      const nx = dist > 0.001 ? dx / dist : Math.cos(angle);
      const ny = dist > 0.001 ? dy / dist : Math.sin(angle);
      const result = this.damageEnemyAtIndex(
        i,
        this.player.swordDamage,
        nx,
        ny,
        360,
        '#38BDF8'
      );
      if (result.killed) killedAny = true;
      if (result.bossDied) bossDied = true;
    }

    if (bossDied) {
      this.handleBossShatter();
    } else if (killedAny) {
      gameAudio.playKill();
      this.screenShake = Math.max(this.screenShake, 2.2);
    } else if (hitAny) {
      gameAudio.playHit();
    }
  }

  private damageEnemyAtIndex(
    index: number,
    damage: number,
    knockNx: number,
    knockNy: number,
    knockSpeed: number,
    sparkColor: string
  ): {killed: boolean; bossDied: boolean} {
    const enemy = this.enemies[index];
    if (!enemy) return {killed: false, bossDied: false};

    enemy.hp -= damage;
    enemy.hitFlashTimer = 0.09;

    const knockStrength = knockSpeed * enemy.knockResist;
    enemy.knockVx = knockNx * knockStrength;
    enemy.knockVy = knockNy * knockStrength;

    this.emitBurst(enemy.x, enemy.y, sparkColor, 5, 110);

    if (enemy.hp > 0) {
      return {killed: false, bossDied: false};
    }

    this.totalDefeated += 1;
    let bossDied = false;

    if (enemy.kind === 'bloat_zombie') {
      const blastX = clamp(
        enemy.x + knockNx * 10,
        WALL_THICKNESS + 16,
        ARENA_WIDTH - WALL_THICKNESS - 16
      );
      const blastY = clamp(
        enemy.y + knockNy * 10,
        WALL_THICKNESS + 16,
        ARENA_HEIGHT - WALL_THICKNESS - 16
      );
      this.triggerExplosion(blastX, blastY, 68, '#EAB308');
    } else if (enemy.kind === 'icosahedron_boss') {
      bossDied = true;
      this.emitBurst(enemy.x, enemy.y, '#818CF8', 28, 260);
      this.emitBurst(enemy.x, enemy.y, '#38BDF8', 18, 210);
      this.screenShake = Math.max(this.screenShake, 8);
    } else {
      this.emitBurst(enemy.x, enemy.y, this.getEnemyBurstColor(enemy.kind), 10, 165);
    }

    this.scytheHitTimers.delete(enemy.id);
    this.shieldHitTimers.delete(enemy.id);
    this.enemies.splice(index, 1);
    return {killed: true, bossDied};
  }

  private handleBossShatter(): void {
    gameAudio.playBossDefeat();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const rem = this.enemies[i];
      if (rem.spawnedByBoss) {
        this.emitBurst(rem.x, rem.y, '#818CF8', 8, 130);
        this.totalDefeated += 1;
        this.scytheHitTimers.delete(rem.id);
        this.shieldHitTimers.delete(rem.id);
        this.enemies.splice(i, 1);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.fromPlayer);

    const hasLockedAbility = ABILITY_UNLOCK_POOL.some(
      (b) => b.unlockAttack && !this.player.unlockedAttacks.includes(b.unlockAttack)
    );

    if (hasLockedAbility) {
      this.floatingLabels.push({
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT * 0.34,
        text: 'Boss Defeated · Choose a New Ability',
        color: '#38BDF8',
        elapsed: 0,
        duration: 2.1,
      });
    } else {
      this.player.maxHp += 1;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
      this.player.swordDamage += 1;
      this.player.fireballDamage += 1;
      this.player.lightningDamage += 1;
      this.player.poisonDamage = Number((this.player.poisonDamage + 0.5).toFixed(2));
      this.player.scytheDamage = Math.min(
        this.player.swordDamage - 0.5,
        this.player.scytheDamage + 0.5
      );
      this.floatingLabels.push({
        x: this.player.x,
        y: this.player.y - 28,
        text: 'Boss Surge: All Attacks Empowered',
        color: '#F59E0B',
        elapsed: 0,
        duration: 2.0,
      });
    }

    this.emitHud(true);
  }

  private updateAutoFireball(dt: number): void {
    if (!this.player.unlockedAttacks.includes('fireball')) return;

    this.player.fireballTimer -= dt;
    if (this.player.fireballTimer > 0) return;

    this.player.fireballTimer += this.player.fireballCooldown;
    const baseAngle = this.player.facingAngle;
    const speed = 415;
    const count = this.player.fireballCount;
    const spread = 0.18;

    for (let k = 0; k < count; k++) {
      const offset = (k - (count - 1) * 0.5) * spread;
      const angle = baseAngle + offset;
      this.projectiles.push({
        id: this.nextEntityId++,
        kind: 'fireball',
        x: this.player.x + Math.cos(angle) * (this.player.radius + 6),
        y: this.player.y + Math.sin(angle) * (this.player.radius + 6),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: this.player.fireballRadius,
        angle,
        spin: 0,
        life: 2.4,
        fromPlayer: true,
        damage: this.player.fireballDamage,
      });
    }
    gameAudio.playFireball();
  }

  private updatePoisonAura(dt: number): void {
    if (this.player.poisonPulseTimer > 0) {
      this.player.poisonPulseTimer = Math.max(0, this.player.poisonPulseTimer - dt);
    }

    if (!this.player.unlockedAttacks.includes('poison_aura')) return;

    this.player.poisonTimer -= dt;
    if (this.player.poisonTimer > 0) return;

    this.player.poisonTimer += this.player.poisonTickInterval;
    let hitAny = false;
    let killedAny = false;
    let bossDied = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.spawnTimer > 0) continue;

      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.player.poisonAuraRadius + enemy.radius) continue;

      hitAny = true;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;
      const result = this.damageEnemyAtIndex(
        i,
        this.player.poisonDamage,
        nx,
        ny,
        35,
        '#4ADE80'
      );
      if (result.killed) killedAny = true;
      if (result.bossDied) bossDied = true;
    }

    if (hitAny) {
      this.player.poisonPulseTimer = 0.22;
      if (bossDied) {
        this.handleBossShatter();
      } else if (killedAny) {
        gameAudio.playKill();
      } else {
        gameAudio.playPoisonTick();
      }
    }
  }

  private isInterceptedByShield(
    targetX: number,
    targetY: number,
    targetRadius: number
  ): boolean {
    if (!this.player.unlockedAttacks.includes('shield')) return false;

    const dx = targetX - this.player.x;
    const dy = targetY - this.player.y;
    const dist = Math.hypot(dx, dy);

    if (
      dist > this.player.shieldOrbitRadius + targetRadius + 7 ||
      dist < this.player.radius * 0.55
    ) {
      return false;
    }

    const angleToTarget = Math.atan2(dy, dx);
    const angularAllowance =
      this.player.shieldArc * 0.5 +
      Math.asin(Math.min(1, targetRadius / Math.max(1, dist)));

    for (let k = 0; k < this.player.shieldCount; k++) {
      const shieldAngle =
        this.player.facingAngle + (Math.PI * 2 * k) / this.player.shieldCount;
      const diff = Math.abs(normalizeAngle(angleToTarget - shieldAngle));
      if (diff <= angularAllowance) {
        return true;
      }
    }
    return false;
  }

  private updateOrbitingScythe(dt: number): void {
    if (!this.player.unlockedAttacks.includes('scythe')) return;

    this.player.scytheAngle =
      (this.player.scytheAngle + this.player.scytheAngularSpeed * dt) % (Math.PI * 2);

    for (const [id, remaining] of this.scytheHitTimers.entries()) {
      const next = remaining - dt;
      if (next <= 0) {
        this.scytheHitTimers.delete(id);
      } else {
        this.scytheHitTimers.set(id, next);
      }
    }

    let hitAny = false;
    let killedAny = false;
    let bossDied = false;
    const count = this.player.scytheCount;

    for (let k = 0; k < count; k++) {
      const angle = this.player.scytheAngle + (Math.PI * 2 * k) / count;
      const sx = this.player.x + Math.cos(angle) * this.player.scytheOrbitRadius;
      const sy = this.player.y + Math.sin(angle) * this.player.scytheOrbitRadius;

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];
        if (enemy.spawnTimer > 0) continue;
        if (this.scytheHitTimers.has(enemy.id)) continue;

        const dx = enemy.x - sx;
        const dy = enemy.y - sy;
        const dist = Math.hypot(dx, dy);
        if (dist > this.player.scytheRadius + enemy.radius) continue;

        this.scytheHitTimers.set(enemy.id, 0.42);
        hitAny = true;

        const pdx = enemy.x - this.player.x;
        const pdy = enemy.y - this.player.y;
        const pDist = Math.hypot(pdx, pdy) || 1;
        const result = this.damageEnemyAtIndex(
          i,
          this.player.scytheDamage,
          pdx / pDist,
          pdy / pDist,
          195,
          '#E2E8F0'
        );
        if (result.killed) killedAny = true;
        if (result.bossDied) bossDied = true;
      }
    }

    if (bossDied) {
      this.handleBossShatter();
    } else if (killedAny) {
      gameAudio.playKill();
    } else if (hitAny) {
      gameAudio.playScytheHit();
    }
  }

  private updateAutoLightning(dt: number): void {
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const bolt = this.lightningBolts[i];
      bolt.elapsed += dt;
      if (bolt.elapsed >= bolt.duration) {
        this.lightningBolts.splice(i, 1);
      }
    }

    if (!this.player.unlockedAttacks.includes('lightning')) return;

    this.player.lightningTimer -= dt;
    if (this.player.lightningTimer > 0) return;

    const activeIds: number[] = [];
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].spawnTimer <= 0) {
        activeIds.push(this.enemies[i].id);
      }
    }

    if (activeIds.length === 0) {
      this.player.lightningTimer = 0.15;
      return;
    }

    this.player.lightningTimer += this.player.lightningCooldown;
    const strikes = Math.min(this.player.lightningCount, activeIds.length);
    let bossDied = false;

    for (let sIdx = 0; sIdx < strikes; sIdx++) {
      if (activeIds.length === 0) break;
      const pickPos = Math.floor(Math.random() * activeIds.length);
      const targetId = activeIds.splice(pickPos, 1)[0];
      const targetIdx = this.enemies.findIndex((e) => e.id === targetId);
      if (targetIdx === -1) continue;

      const target = this.enemies[targetIdx];
      const tx = target.x;
      const ty = target.y;

      const segments = 7;
      const startY = Math.max(12, ty - 260);
      const points: Array<{x: number; y: number}> = [
        {x: tx + (Math.random() - 0.5) * 18, y: startY},
      ];
      for (let s = 1; s < segments; s++) {
        const frac = s / segments;
        const py = startY + (ty - startY) * frac;
        const px = tx + (Math.random() - 0.5) * 28;
        points.push({x: px, y: py});
      }
      points.push({x: tx, y: ty});

      this.lightningBolts.push({
        targetX: tx,
        targetY: ty,
        points,
        elapsed: 0,
        duration: 0.24,
      });

      this.emitBurst(tx, ty, '#FEF08A', 10, 150);

      const kdx = tx - this.player.x;
      const kdy = ty - this.player.y;
      const kDist = Math.hypot(kdx, kdy) || 1;
      const result = this.damageEnemyAtIndex(
        targetIdx,
        this.player.lightningDamage,
        kdx / kDist,
        kdy / kDist,
        210,
        '#38BDF8'
      );
      if (result.bossDied) bossDied = true;
    }

    gameAudio.playLightning();
    this.screenShake = Math.max(this.screenShake, 2.0);

    if (bossDied) {
      this.handleBossShatter();
    }
  }

  private getEnemyBurstColor(kind: EnemyKind): string {
    switch (kind) {
      case 'zombie':
        return '#65A30D';
      case 'eye_bat':
        return '#C084FC';
      case 'mace_zombie':
        return '#84CC16';
      case 'missile_bat':
        return '#F97316';
      case 'bloat_zombie':
        return '#EAB308';
      case 'icosahedron_boss':
        return '#818CF8';
      case 'bat':
      default:
        return '#EF4444';
    }
  }

  private triggerExplosion(x: number, y: number, radius: number, color: string): void {
    this.explosions.push({
      x,
      y,
      radius,
      color,
      elapsed: 0,
      duration: 0.28,
    });
    this.emitBurst(x, y, color, 16, 220);
    this.screenShake = Math.max(this.screenShake, 5.5);
    gameAudio.playExplosion();

    const distToPlayer = Math.hypot(this.player.x - x, this.player.y - y);
    if (distToPlayer <= radius + this.player.radius * 0.65) {
      this.damagePlayerFromPoint(x, y);
    }
  }

  private unlockDoorAndSpawnShrines(): void {
    this.doorState = 'OPEN';
    this.doorOpenAnim = 0;
    this.shrineGraceTimer = 0.45;
    gameAudio.playDoorOpen();

    this.emitBurst(DOOR_CENTER_X, WALL_THICKNESS, '#F59E0B', 14, 150);
    this.floatingLabels.push({
      x: DOOR_CENTER_X,
      y: WALL_THICKNESS + 36,
      text: 'Door Unlocked',
      color: '#F59E0B',
      elapsed: 0,
      duration: 1.3,
    });

    if (this.isBossRoom(this.roomNumber)) {
      const lockedAbilities = ABILITY_UNLOCK_POOL.filter(
        (b) =>
          b.unlockAttack && !this.player.unlockedAttacks.includes(b.unlockAttack)
      );

      if (lockedAbilities.length > 0) {
        const shuffled = [...lockedAbilities];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        const chosen = shuffled.slice(0, 3);
        const centerY = ARENA_HEIGHT * 0.48;
        const offsets =
          chosen.length === 1
            ? [0]
            : chosen.length === 2
              ? [-95, 95]
              : [-155, 0, 155];

        this.shrines = chosen.map((boost, idx) => ({
          id: this.nextEntityId++,
          x: ARENA_WIDTH / 2 + offsets[idx],
          y: centerY,
          radius: 20,
          boost,
          claimed: false,
          fadeTimer: 0,
          pulsePhase: idx * ((Math.PI * 2) / Math.max(1, chosen.length)),
        }));
        return;
      }
    }

    const available = BOOST_POOL.filter((b) => {
      if (
        b.requiresAttack &&
        !this.player.unlockedAttacks.includes(b.requiresAttack)
      ) {
        return false;
      }
      if (
        b.requiresAnyAttack &&
        !b.requiresAnyAttack.some((atk) => this.player.unlockedAttacks.includes(atk))
      ) {
        return false;
      }
      if (b.key === 'vitality' && this.player.hp >= this.player.maxHp) {
        return false;
      }
      if (b.key === 'arc' && this.player.swordArc >= (210 * Math.PI) / 180) {
        return false;
      }
      if (b.key === 'cooldown' && this.player.swordCooldown <= 0.28) {
        return false;
      }
      if (b.key === 'reach' && this.player.swordRange >= 210) {
        return false;
      }
      if (b.key === 'speed' && this.player.moveSpeed >= 380) {
        return false;
      }
      if (b.key === 'fireball_count' && this.player.fireballCount >= 3) {
        return false;
      }
      if (b.key === 'fireball_size' && this.player.fireballRadius >= 16) {
        return false;
      }
      if (b.key === 'fireball_cooldown' && this.player.fireballCooldown <= 0.48) {
        return false;
      }
      if (b.key === 'scythe_count' && this.player.scytheCount >= 3) {
        return false;
      }
      if (b.key === 'scythe_size' && this.player.scytheRadius >= 29) {
        return false;
      }
      if (b.key === 'scythe_speed' && this.player.scytheAngularSpeed >= 7) {
        return false;
      }
      if (
        b.key === 'scythe_damage' &&
        this.player.scytheDamage + 0.5 >= this.player.swordDamage
      ) {
        return false;
      }
      if (b.key === 'lightning_count' && this.player.lightningCount >= 4) {
        return false;
      }
      if (b.key === 'lightning_cooldown' && this.player.lightningCooldown <= 0.65) {
        return false;
      }
      if (b.key === 'shield_count' && this.player.shieldCount >= 4) {
        return false;
      }
      if (b.key === 'shield_size' && this.player.shieldArc >= (152 * Math.PI) / 180) {
        return false;
      }
      if (
        b.key === 'aura_area' &&
        this.player.slowAuraRadius >= 230 &&
        this.player.poisonAuraRadius >= 230
      ) {
        return false;
      }
      if (b.key === 'slow_strength' && this.player.slowAuraStrength >= 0.72) {
        return false;
      }
      if (b.key === 'poison_rate' && this.player.poisonTickInterval <= 0.24) {
        return false;
      }
      return true;
    });

    const fallback = BOOST_POOL.filter(
      (b) =>
        (!b.requiresAttack ||
          this.player.unlockedAttacks.includes(b.requiresAttack)) &&
        (!b.requiresAnyAttack ||
          b.requiresAnyAttack.some((atk) => this.player.unlockedAttacks.includes(atk)))
    );
    const pool = available.length >= 3 ? [...available] : [...fallback];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const chosen = pool.slice(0, 3);
    const centerY = ARENA_HEIGHT * 0.48;
    const offsets = [-150, 0, 150];

    this.shrines = chosen.map((boost, idx) => ({
      id: this.nextEntityId++,
      x: ARENA_WIDTH / 2 + offsets[idx],
      y: centerY,
      radius: 18,
      boost,
      claimed: false,
      fadeTimer: 0,
      pulsePhase: idx * ((Math.PI * 2) / 3),
    }));
  }

  private updateEnemies(dt: number): void {
    const minX = WALL_THICKNESS;
    const maxX = ARENA_WIDTH - WALL_THICKNESS;
    const minY = WALL_THICKNESS;
    const maxY = ARENA_HEIGHT - WALL_THICKNESS;

    if (this.player.shieldBlockFlash > 0) {
      this.player.shieldBlockFlash = Math.max(0, this.player.shieldBlockFlash - dt);
    }
    for (const [id, remaining] of this.shieldHitTimers.entries()) {
      const next = remaining - dt;
      if (next <= 0) {
        this.shieldHitTimers.delete(id);
      } else {
        this.shieldHitTimers.set(id, next);
      }
    }

    const hasSlowAura = this.player.unlockedAttacks.includes('slow_aura');
    const hasShield = this.player.unlockedAttacks.includes('shield');

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const distToPlayerRaw = Math.hypot(
        this.player.x - enemy.x,
        this.player.y - enemy.y
      );
      const isSlowed =
        hasSlowAura &&
        enemy.spawnTimer <= 0 &&
        distToPlayerRaw <= this.player.slowAuraRadius + enemy.radius;
      const slowMult = isSlowed ? 1 - this.player.slowAuraStrength : 1;

      enemy.animPhase +=
        dt *
        slowMult *
        (enemy.kind === 'zombie' ||
        enemy.kind === 'mace_zombie' ||
        enemy.kind === 'bloat_zombie'
          ? 7
          : 13);

      if (enemy.kind === 'icosahedron_boss') {
        const spinBoost = enemy.telegraphTimer > 0 ? 2.6 : 1;
        enemy.rotX = (enemy.rotX ?? 0) + dt * 0.75 * spinBoost * slowMult;
        enemy.rotY = (enemy.rotY ?? 0) + dt * 1.1 * spinBoost * slowMult;
        enemy.rotZ = (enemy.rotZ ?? 0) + dt * 0.55 * spinBoost * slowMult;
      }

      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
      }

      if (enemy.spawnTimer > 0) {
        enemy.spawnTimer = Math.max(0, enemy.spawnTimer - dt);
        continue;
      }

      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      const angleToPlayer = Math.atan2(dy, dx);

      let moveX = 0;
      let moveY = 0;

      if (enemy.kind === 'eye_bat') {
        // Avoidant flyer: retreats if too close, approaches if far, strafes at mid-range
        const preferredMin = 190;
        const preferredMax = 290;
        const strafeSign = enemy.id % 2 === 0 ? 1 : -1;
        const perpX = -Math.sin(angleToPlayer) * strafeSign;
        const perpY = Math.cos(angleToPlayer) * strafeSign;

        if (dist < preferredMin && dist > 0.001) {
          moveX = (-dx / dist) * enemy.speed * 1.05 + perpX * enemy.speed * 0.45;
          moveY = (-dy / dist) * enemy.speed * 1.05 + perpY * enemy.speed * 0.45;
        } else if (dist > preferredMax && dist > 0.001) {
          moveX = (dx / dist) * enemy.speed * 0.9 + perpX * enemy.speed * 0.35;
          moveY = (dy / dist) * enemy.speed * 0.9 + perpY * enemy.speed * 0.35;
        } else {
          moveX = perpX * enemy.speed * 0.78;
          moveY = perpY * enemy.speed * 0.78;
        }

        if (enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          moveX *= 0.35;
          moveY *= 0.35;
          if (enemy.telegraphTimer <= 0) {
            // Fire fast inaccurate laser along telegraphed aimAngle
            const laserSpeed = 385;
            this.projectiles.push({
              id: this.nextEntityId++,
              kind: 'laser',
              x: enemy.x + Math.cos(enemy.aimAngle) * 14,
              y: enemy.y + Math.sin(enemy.aimAngle) * 14,
              vx: Math.cos(enemy.aimAngle) * laserSpeed,
              vy: Math.sin(enemy.aimAngle) * laserSpeed,
              radius: 5,
              angle: enemy.aimAngle,
              spin: 0,
              life: 2.5,
            });
            gameAudio.playLaser();
            enemy.attackCooldown = 1.7 + Math.random() * 0.65;
          }
        } else {
          enemy.attackCooldown -= dt;
          if (enemy.attackCooldown <= 0) {
            // Less accurate laser aim with +/- 16 degree scatter
            const inaccuracy = (Math.random() - 0.5) * 0.56;
            enemy.aimAngle = angleToPlayer + inaccuracy;
            enemy.telegraphTimer = 0.36;
          }
        }
      } else if (enemy.kind === 'mace_zombie') {
        if (enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          enemy.aimAngle = angleToPlayer;
          moveX = 0;
          moveY = 0;
          if (enemy.telegraphTimer <= 0) {
            const maceSpeed = 255;
            this.projectiles.push({
              id: this.nextEntityId++,
              kind: 'mace',
              x: enemy.x + Math.cos(enemy.aimAngle) * 16,
              y: enemy.y + Math.sin(enemy.aimAngle) * 16,
              vx: Math.cos(enemy.aimAngle) * maceSpeed,
              vy: Math.sin(enemy.aimAngle) * maceSpeed,
              radius: 10,
              angle: enemy.aimAngle,
              spin: 12,
              life: 3.2,
            });
            gameAudio.playMaceThrow();
            enemy.attackCooldown = 2.1 + Math.random() * 0.7;
          }
        } else {
          if (dist > 165 && dist > 0.001) {
            moveX = (dx / dist) * enemy.speed;
            moveY = (dy / dist) * enemy.speed;
          } else if (dist < 115 && dist > 0.001) {
            moveX = (-dx / dist) * enemy.speed * 0.6;
            moveY = (-dy / dist) * enemy.speed * 0.6;
          }
          enemy.aimAngle = angleToPlayer;
          enemy.attackCooldown -= dt;
          if (enemy.attackCooldown <= 0 && dist < 440) {
            enemy.telegraphTimer = 0.48;
          }
        }
      } else if (enemy.kind === 'missile_bat') {
        if (enemy.dashState === 'approach') {
          if (dist > 0.001) {
            moveX = (dx / dist) * enemy.speed;
            moveY = (dy / dist) * enemy.speed;
          }
          enemy.attackCooldown -= dt;
          if (enemy.attackCooldown <= 0 && dist < 320) {
            enemy.dashState = 'locking';
            enemy.telegraphTimer = 0.44;
            enemy.aimAngle = angleToPlayer;
            gameAudio.playMissileLock();
          }
        } else if (enemy.dashState === 'locking') {
          enemy.telegraphTimer -= dt;
          moveX = 0;
          moveY = 0;
          if (enemy.telegraphTimer <= 0) {
            enemy.dashState = 'dashing';
            const dashSpeed = 510;
            enemy.dashVx = Math.cos(enemy.aimAngle) * dashSpeed;
            enemy.dashVy = Math.sin(enemy.aimAngle) * dashSpeed;
          }
        } else if (enemy.dashState === 'dashing') {
          moveX = enemy.dashVx ?? 0;
          moveY = enemy.dashVy ?? 0;
          if (Math.random() < 0.65) {
            this.particles.push({
              x: enemy.x - Math.cos(enemy.aimAngle) * 10,
              y: enemy.y - Math.sin(enemy.aimAngle) * 10,
              vx: (Math.random() - 0.5) * 40,
              vy: (Math.random() - 0.5) * 40,
              size: 3,
              color: '#F97316',
              alpha: 1,
              elapsed: 0,
              duration: 0.18,
            });
          }
        }
      } else if (enemy.kind === 'icosahedron_boss') {
        // Duke-of-Flies style drifting bounce + periodic enemy spawning
        moveX = enemy.vx;
        moveY = enemy.vy;

        const tier = Math.max(1, Math.floor(this.roomNumber / 5));
        const maxMinions = tier === 1 ? 4 : 7;

        if (enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          moveX *= 0.45;
          moveY *= 0.45;
          if (enemy.telegraphTimer <= 0) {
            this.spawnBossMinions(enemy);
            const hpRatio = enemy.hp / enemy.maxHp;
            const baseInterval =
              tier === 1 ? 3.1 : Math.max(1.5, 2.5 - (tier - 1) * 0.22);
            enemy.attackCooldown = hpRatio < 0.5 ? baseInterval * 0.82 : baseInterval;
          }
        } else {
          enemy.attackCooldown -= dt;
          if (enemy.attackCooldown <= 0) {
            const activeMinions = this.enemies.filter(
              (e) => e.kind !== 'icosahedron_boss'
            ).length;
            if (activeMinions < maxMinions) {
              enemy.telegraphTimer = 0.52;
            } else {
              enemy.attackCooldown = 0.65;
            }
          }
        }
      } else {
        // Standard chasers: bat, zombie, bloat_zombie
        if (dist > 0.001) {
          moveX = (dx / dist) * enemy.speed;
          moveY = (dy / dist) * enemy.speed;
        }
      }

      // Pairwise separation (skip dashing missile bats and boss)
      let sepX = 0;
      let sepY = 0;
      if (enemy.dashState !== 'dashing' && enemy.kind !== 'icosahedron_boss') {
        for (let j = 0; j < this.enemies.length; j++) {
          if (i === j) continue;
          const other = this.enemies[j];
          if (other.spawnTimer > 0) continue;
          const sx = enemy.x - other.x;
          const sy = enemy.y - other.y;
          const sDist = Math.hypot(sx, sy);
          const desired = enemy.radius + other.radius + 8;
          if (sDist > 0.001 && sDist < desired) {
            const push = ((desired - sDist) / desired) * 140;
            sepX += (sx / sDist) * push;
            sepY += (sy / sDist) * push;
          }
        }
      }

      const decay = Math.exp(-10 * dt);
      enemy.knockVx *= decay;
      enemy.knockVy *= decay;

      const effectiveMoveX = moveX * slowMult;
      const effectiveMoveY = moveY * slowMult;

      const nextX = enemy.x + (effectiveMoveX + sepX + enemy.knockVx) * dt;
      const nextY = enemy.y + (effectiveMoveY + sepY + enemy.knockVy) * dt;

      if (enemy.kind === 'icosahedron_boss') {
        const hitLeft = nextX <= minX + enemy.radius;
        const hitRight = nextX >= maxX - enemy.radius;
        const hitTop = nextY <= minY + enemy.radius;
        const hitBottom = nextY >= maxY - enemy.radius;
        if (hitLeft || hitRight) {
          enemy.vx = -enemy.vx;
        }
        if (hitTop || hitBottom) {
          enemy.vy = -enemy.vy;
        }
        enemy.x = clamp(nextX, minX + enemy.radius, maxX - enemy.radius);
        enemy.y = clamp(nextY, minY + enemy.radius, maxY - enemy.radius);
      } else if (enemy.kind === 'missile_bat' && enemy.dashState === 'dashing') {
        const hitWall =
          nextX <= minX + enemy.radius ||
          nextX >= maxX - enemy.radius ||
          nextY <= minY + enemy.radius ||
          nextY >= maxY - enemy.radius;

        enemy.x = clamp(nextX, minX + enemy.radius, maxX - enemy.radius);
        enemy.y = clamp(nextY, minY + enemy.radius, maxY - enemy.radius);

        if (hitWall) {
          this.triggerExplosion(enemy.x, enemy.y, 72, '#F97316');
          this.totalDefeated += 1;
          this.enemies.splice(i, 1);
          continue;
        }
      } else {
        enemy.x = clamp(nextX, minX + enemy.radius, maxX - enemy.radius);
        enemy.y = clamp(nextY, minY + enemy.radius, maxY - enemy.radius);
      }

      // Shield deflection check before player body contact
      const contactDist = Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y);
      if (
        hasShield &&
        !this.shieldHitTimers.has(enemy.id) &&
        contactDist <= this.player.shieldOrbitRadius + enemy.radius + 5 &&
        this.isInterceptedByShield(enemy.x, enemy.y, enemy.radius)
      ) {
        this.player.shieldBlockFlash = 0.14;
        gameAudio.playShieldBlock();
        this.emitBurst(enemy.x, enemy.y, '#38BDF8', 8, 150);

        if (enemy.kind === 'missile_bat' && enemy.dashState === 'dashing') {
          this.explosions.push({
            x: enemy.x,
            y: enemy.y,
            radius: 44,
            color: '#38BDF8',
            elapsed: 0,
            duration: 0.22,
          });
          this.totalDefeated += 1;
          this.shieldHitTimers.delete(enemy.id);
          this.scytheHitTimers.delete(enemy.id);
          this.enemies.splice(i, 1);
          continue;
        }

        const pushDx = enemy.x - this.player.x;
        const pushDy = enemy.y - this.player.y;
        const pushDist = Math.hypot(pushDx, pushDy) || 1;
        const pnx = pushDx / pushDist;
        const pny = pushDy / pushDist;
        enemy.knockVx = pnx * 300 * Math.max(0.55, enemy.knockResist);
        enemy.knockVy = pny * 300 * Math.max(0.55, enemy.knockResist);
        enemy.x = clamp(
          this.player.x + pnx * (this.player.shieldOrbitRadius + enemy.radius + 6),
          minX + enemy.radius,
          maxX - enemy.radius
        );
        enemy.y = clamp(
          this.player.y + pny * (this.player.shieldOrbitRadius + enemy.radius + 6),
          minY + enemy.radius,
          maxY - enemy.radius
        );
        this.shieldHitTimers.set(enemy.id, 0.25);
        continue;
      }

      // Contact check with player
      if (contactDist < this.player.radius + enemy.radius - 2) {
        if (enemy.kind === 'bloat_zombie') {
          this.triggerExplosion(enemy.x, enemy.y, 70, '#EAB308');
          this.totalDefeated += 1;
          this.enemies.splice(i, 1);
          continue;
        }

        if (enemy.kind === 'missile_bat' && enemy.dashState === 'dashing') {
          this.triggerExplosion(enemy.x, enemy.y, 68, '#F97316');
          this.totalDefeated += 1;
          this.enemies.splice(i, 1);
          continue;
        }

        if (this.player.invulnTimer <= 0) {
          this.damagePlayer(enemy);
        }
      }
    }
  }

  private spawnBossMinions(boss: Enemy): void {
    const tier = Math.max(1, Math.floor(this.roomNumber / 5));
    const count = tier >= 2 && Math.random() < 0.55 ? 2 : 1;

    for (let k = 0; k < count; k++) {
      const variant = this.pickBossSpawnVariant(this.roomNumber);
      const angle = Math.random() * Math.PI * 2;
      const offset = boss.radius + 26;
      const sx = clamp(
        boss.x + Math.cos(angle) * offset,
        WALL_THICKNESS + 24,
        ARENA_WIDTH - WALL_THICKNESS - 24
      );
      const sy = clamp(
        boss.y + Math.sin(angle) * offset,
        WALL_THICKNESS + 24,
        ARENA_HEIGHT - WALL_THICKNESS - 24
      );

      const minion = this.createEnemy(variant, sx, sy, this.roomNumber, 0.42, true);
      this.enemies.push(minion);
      this.totalEnemiesInRoom += 1;
      this.emitBurst(sx, sy, '#818CF8', 6, 110);
    }
  }

  private updateProjectiles(dt: number): void {
    const minX = WALL_THICKNESS;
    const maxX = ARENA_WIDTH - WALL_THICKNESS;
    const minY = WALL_THICKNESS;
    const maxY = ARENA_HEIGHT - WALL_THICKNESS;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.angle += proj.spin * dt;

      if (proj.fromPlayer && proj.kind === 'fireball' && Math.random() < 0.55) {
        this.particles.push({
          x: proj.x - Math.cos(proj.angle) * 6 + (Math.random() - 0.5) * 4,
          y: proj.y - Math.sin(proj.angle) * 6 + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          size: 2.5,
          color: Math.random() < 0.5 ? '#F97316' : '#FACC15',
          alpha: 1,
          elapsed: 0,
          duration: 0.16,
        });
      }

      const hitWall =
        proj.x - proj.radius <= minX ||
        proj.x + proj.radius >= maxX ||
        proj.y - proj.radius <= minY ||
        proj.y + proj.radius >= maxY;

      if (hitWall || proj.life <= 0) {
        const sparkColor =
          proj.kind === 'fireball'
            ? '#F97316'
            : proj.kind === 'laser'
              ? '#E879F9'
              : '#94A3B8';
        this.emitBurst(proj.x, proj.y, sparkColor, 6, 95);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        let hitEnemyIndex = -1;
        for (let j = 0; j < this.enemies.length; j++) {
          const enemy = this.enemies[j];
          if (enemy.spawnTimer > 0) continue;
          const dist = Math.hypot(enemy.x - proj.x, enemy.y - proj.y);
          if (dist <= enemy.radius + proj.radius) {
            hitEnemyIndex = j;
            break;
          }
        }

        if (hitEnemyIndex !== -1) {
          const pSpeed = Math.hypot(proj.vx, proj.vy) || 1;
          const result = this.damageEnemyAtIndex(
            hitEnemyIndex,
            proj.damage ?? this.player.fireballDamage,
            proj.vx / pSpeed,
            proj.vy / pSpeed,
            240,
            '#F97316'
          );
          this.emitBurst(proj.x, proj.y, '#FACC15', 8, 140);
          if (result.bossDied) {
            this.handleBossShatter();
          } else if (result.killed) {
            gameAudio.playKill();
          } else {
            gameAudio.playHit();
          }
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      if (this.isInterceptedByShield(proj.x, proj.y, proj.radius)) {
        this.player.shieldBlockFlash = 0.14;
        gameAudio.playShieldBlock();
        this.emitBurst(proj.x, proj.y, '#38BDF8', 7, 130);
        this.projectiles.splice(i, 1);
        continue;
      }

      const distToPlayer = Math.hypot(this.player.x - proj.x, this.player.y - proj.y);
      if (distToPlayer < this.player.radius + proj.radius - 1) {
        const sparkColor = proj.kind === 'laser' ? '#E879F9' : '#94A3B8';
        this.emitBurst(proj.x, proj.y, sparkColor, 8, 120);
        if (this.player.invulnTimer <= 0) {
          this.damagePlayerFromPoint(proj.x, proj.y);
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateExplosions(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const exp = this.explosions[i];
      exp.elapsed += dt;
      if (exp.elapsed >= exp.duration) {
        this.explosions.splice(i, 1);
      }
    }
  }

  private damagePlayer(sourceEnemy: Enemy): void {
    this.damagePlayerFromPoint(sourceEnemy.x, sourceEnemy.y);
    const dx = sourceEnemy.x - this.player.x;
    const dy = sourceEnemy.y - this.player.y;
    const d = Math.hypot(dx, dy) || 1;
    sourceEnemy.knockVx = (dx / d) * 240 * sourceEnemy.knockResist;
    sourceEnemy.knockVy = (dy / d) * 240 * sourceEnemy.knockResist;
  }

  private damagePlayerFromPoint(sourceX: number, sourceY: number): void {
    if (this.player.invulnTimer > 0) return;

    this.player.hp = Math.max(0, this.player.hp - 1);
    this.player.invulnTimer = 0.85;
    this.player.hitFlashTimer = 0.14;
    this.screenShake = Math.max(this.screenShake, 6);

    const dx = this.player.x - sourceX;
    const dy = this.player.y - sourceY;
    const d = Math.hypot(dx, dy) || 1;
    this.emitBurst(
      this.player.x + (dx / d) * 4,
      this.player.y + (dy / d) * 4,
      '#EF4444',
      12,
      180
    );
    gameAudio.playPlayerHit();

    if (this.player.hp <= 0) {
      this.gameState = 'GAME_OVER';
      this.keysDown.clear();
      this.emitHud(true);
    }
  }

  private updateShrines(dt: number): void {
    for (let i = this.shrines.length - 1; i >= 0; i--) {
      const shrine = this.shrines[i];
      shrine.pulsePhase += dt * 4;

      if (shrine.claimed) {
        shrine.fadeTimer += dt;
        if (shrine.fadeTimer >= 0.25) {
          this.shrines.splice(i, 1);
        }
        continue;
      }

      if (this.shrineGraceTimer > 0) continue;

      const dist = Math.hypot(this.player.x - shrine.x, this.player.y - shrine.y);
      if (dist <= this.player.radius + shrine.radius + 4) {
        this.applyBoost(shrine.boost);
        this.emitBurst(shrine.x, shrine.y, shrine.boost.accent, 14, 150);
        this.floatingLabels.push({
          x: shrine.x,
          y: shrine.y - 18,
          text: shrine.boost.unlockAttack
            ? `Unlocked ${ATTACK_LABELS[shrine.boost.unlockAttack]}!`
            : `${shrine.boost.label} (${shrine.boost.detail})`,
          color: shrine.boost.accent,
          elapsed: 0,
          duration: 1.5,
        });
        gameAudio.playPickup();

        for (const s of this.shrines) {
          s.claimed = true;
          s.fadeTimer = 0;
        }
        this.emitHud(true);
        break;
      }
    }
  }

  private applyBoost(boost: BoostDefinition): void {
    if (boost.unlockAttack) {
      if (!this.player.unlockedAttacks.includes(boost.unlockAttack)) {
        this.player.unlockedAttacks.push(boost.unlockAttack);
      }
      if (boost.unlockAttack === 'fireball') {
        this.player.fireballTimer = 0.25;
      } else if (boost.unlockAttack === 'lightning') {
        this.player.lightningTimer = 0.4;
      } else if (boost.unlockAttack === 'poison_aura') {
        this.player.poisonTimer = 0.25;
      }
      return;
    }

    switch (boost.key) {
      case 'arc':
        this.player.swordArc = Math.min(
          (220 * Math.PI) / 180,
          this.player.swordArc + (22 * Math.PI) / 180
        );
        this.activeBoosts.push('Wider Arc');
        break;
      case 'cooldown':
        this.player.swordCooldown = Math.max(
          0.26,
          this.player.swordCooldown * 0.86
        );
        this.activeBoosts.push('Sword Tempo');
        break;
      case 'reach':
        this.player.swordRange = Math.min(220, this.player.swordRange + 18);
        this.activeBoosts.push('Longer Reach');
        break;
      case 'speed':
        this.player.moveSpeed = Math.min(390, this.player.moveSpeed * 1.12);
        this.activeBoosts.push('Swift Step');
        break;
      case 'damage':
        this.player.swordDamage += 1;
        this.activeBoosts.push('Keen Edge');
        break;
      case 'vitality':
        if (this.player.hp < this.player.maxHp) {
          this.player.hp += 1;
        } else {
          this.player.maxHp += 1;
          this.player.hp += 1;
        }
        this.activeBoosts.push('Vitality');
        break;
      case 'fireball_damage':
        this.player.fireballDamage += 1;
        this.activeBoosts.push('Molten Core');
        break;
      case 'fireball_size':
        this.player.fireballRadius = Math.min(16, this.player.fireballRadius + 3);
        this.activeBoosts.push('Blazing Orb');
        break;
      case 'fireball_cooldown':
        this.player.fireballCooldown = Math.max(
          0.45,
          this.player.fireballCooldown * 0.82
        );
        this.activeBoosts.push('Rapid Ember');
        break;
      case 'fireball_count':
        this.player.fireballCount = Math.min(3, this.player.fireballCount + 1);
        this.activeBoosts.push('Split Fireball');
        break;
      case 'scythe_size':
        this.player.scytheRadius = Math.min(29, this.player.scytheRadius + 5);
        this.activeBoosts.push('Giant Scythe');
        break;
      case 'scythe_count':
        this.player.scytheCount = Math.min(3, this.player.scytheCount + 1);
        this.activeBoosts.push('Extra Scythe');
        break;
      case 'scythe_speed':
        this.player.scytheAngularSpeed = Math.min(
          7.2,
          this.player.scytheAngularSpeed * 1.25
        );
        this.activeBoosts.push('Whirling Edge');
        break;
      case 'scythe_damage':
        this.player.scytheDamage = Math.min(
          this.player.swordDamage - 0.5,
          Number((this.player.scytheDamage + 0.5).toFixed(2))
        );
        this.activeBoosts.push('Honed Crescent');
        break;
      case 'lightning_damage':
        this.player.lightningDamage += 1;
        this.activeBoosts.push('High Voltage');
        break;
      case 'lightning_cooldown':
        this.player.lightningCooldown = Math.max(
          0.62,
          this.player.lightningCooldown * 0.8
        );
        this.activeBoosts.push('Storm Cadence');
        break;
      case 'lightning_count':
        this.player.lightningCount = Math.min(4, this.player.lightningCount + 1);
        this.activeBoosts.push('Chain Strike');
        break;
      case 'shield_size':
        this.player.shieldArc = Math.min(
          (156 * Math.PI) / 180,
          this.player.shieldArc + (28 * Math.PI) / 180
        );
        this.activeBoosts.push('Bulwark Shield');
        break;
      case 'shield_count':
        this.player.shieldCount = Math.min(4, this.player.shieldCount + 1);
        this.player.shieldArc = Math.max(
          (38 * Math.PI) / 180,
          this.player.shieldArc * 0.82
        );
        this.activeBoosts.push('Split Bucklers');
        break;
      case 'aura_area':
        this.player.slowAuraRadius = Math.min(230, this.player.slowAuraRadius + 28);
        this.player.poisonAuraRadius = Math.min(230, this.player.poisonAuraRadius + 28);
        this.activeBoosts.push('Expanding Auras');
        break;
      case 'slow_strength':
        this.player.slowAuraStrength = Math.min(
          0.74,
          Number((this.player.slowAuraStrength + 0.14).toFixed(2))
        );
        this.activeBoosts.push('Deep Chill');
        break;
      case 'poison_rate':
        this.player.poisonTickInterval = Math.max(
          0.22,
          Number((this.player.poisonTickInterval * 0.78).toFixed(3))
        );
        this.activeBoosts.push('Festering Spores');
        break;
    }
  }

  private checkDoorEntry(): void {
    if (this.doorState !== 'OPEN') return;

    const inDoorX = Math.abs(this.player.x - DOOR_CENTER_X) < DOOR_HALF - 12;
    const inDoorY = this.player.y <= WALL_THICKNESS + 4;

    if (inDoorX && inDoorY) {
      this.transitionTimer = TRANSITION_DURATION;
      gameAudio.playRoomEnter();
      this.setupRoom(this.roomNumber + 1, true);
      this.emitHud(true);
    }
  }

  private updateParticlesAndLabels(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.elapsed += dt;
      if (p.elapsed >= p.duration) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy *= Math.exp(-5 * dt);
    }

    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const lbl = this.floatingLabels[i];
      lbl.elapsed += dt;
      lbl.y -= 28 * dt;
      if (lbl.elapsed >= lbl.duration) {
        this.floatingLabels.splice(i, 1);
      }
    }
  }

  private emitBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 2.5,
        color,
        alpha: 1,
        elapsed: 0,
        duration: 0.25 + Math.random() * 0.2,
      });
    }
  }

  private emitHud(force: boolean): void {
    const boss = this.enemies.find((e) => e.kind === 'icosahedron_boss');
    const bossHp = boss ? boss.hp : null;
    const bossMaxHp = boss ? boss.maxHp : null;

    const signature = `${this.gameState}|${this.player.hp}/${this.player.maxHp}|${this.roomNumber}|${this.enemies.length}/${this.totalEnemiesInRoom}|${this.totalDefeated}|${this.doorState}|${this.player.unlockedAttacks.join(',')}|${this.activeBoosts.length}|${this.bestRoom}|${bossHp ?? 'none'}`;
    if (!force && signature === this.lastHudSignature) return;
    this.lastHudSignature = signature;

    this.onHudChange({
      gameState: this.gameState,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      roomNumber: this.roomNumber,
      enemiesRemaining: this.enemies.length,
      totalEnemiesInRoom: this.totalEnemiesInRoom,
      totalDefeated: this.totalDefeated,
      doorState: this.doorState,
      unlockedAttacks: [...this.player.unlockedAttacks],
      activeBoosts: [...this.activeBoosts],
      bestRoom: this.bestRoom,
      bossHp,
      bossMaxHp,
    });
  }

  private render(): void {
    this.resizeCanvas();
    const dpr = this.canvas.width / ARENA_WIDTH;
    const ctx = this.ctx;

    ctx.save();
    ctx.scale(dpr, dpr);

    if (this.screenShake > 0.1) {
      const ox = (Math.random() - 0.5) * this.screenShake * 2;
      const oy = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(ox, oy);
    }

    if (this.transitionTimer > 0) {
      const t = 1 - this.transitionTimer / TRANSITION_DURATION;
      const eased = 1 - Math.pow(1 - t, 3);
      ctx.fillStyle = '#0B0D11';
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      ctx.translate(0, (1 - eased) * -ARENA_HEIGHT * 0.28);
      ctx.globalAlpha = 0.25 + 0.75 * eased;
    }

    this.renderStoneChamber(ctx);
    this.renderDoors(ctx);
    this.renderAuras(ctx);
    this.renderShrines(ctx);
    this.renderSlashes(ctx);
    this.renderExplosions(ctx);
    this.renderEnemies(ctx);
    this.renderLightningBolts(ctx);
    this.renderProjectiles(ctx);
    this.renderPlayer(ctx);
    this.renderShields(ctx);
    this.renderOrbitingScythe(ctx);
    this.renderParticles(ctx);
    this.renderFloatingLabels(ctx);

    ctx.restore();
  }

  private renderStoneChamber(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.strokeStyle = '#1B1F28';
    ctx.lineWidth = 1;
    const tileSize = 64;
    ctx.beginPath();
    for (
      let x = WALL_THICKNESS + tileSize;
      x < ARENA_WIDTH - WALL_THICKNESS;
      x += tileSize
    ) {
      ctx.moveTo(x, WALL_THICKNESS);
      ctx.lineTo(x, ARENA_HEIGHT - WALL_THICKNESS);
    }
    for (
      let y = WALL_THICKNESS + tileSize;
      y < ARENA_HEIGHT - WALL_THICKNESS;
      y += tileSize
    ) {
      ctx.moveTo(WALL_THICKNESS, y);
      ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS, y);
    }
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(ARENA_WIDTH / 2 - 42, ARENA_HEIGHT / 2 - 42, 84, 84);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#202531';
    ctx.fillRect(0, 0, ARENA_WIDTH, WALL_THICKNESS);
    ctx.fillRect(0, ARENA_HEIGHT - WALL_THICKNESS, ARENA_WIDTH, WALL_THICKNESS);
    ctx.fillRect(0, 0, WALL_THICKNESS, ARENA_HEIGHT);
    ctx.fillRect(ARENA_WIDTH - WALL_THICKNESS, 0, WALL_THICKNESS, ARENA_HEIGHT);

    ctx.strokeStyle = '#333B4D';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      WALL_THICKNESS,
      WALL_THICKNESS,
      ARENA_WIDTH - WALL_THICKNESS * 2,
      ARENA_HEIGHT - WALL_THICKNESS * 2
    );

    const corners = [
      [8, 8],
      [ARENA_WIDTH - WALL_THICKNESS + 8, 8],
      [8, ARENA_HEIGHT - WALL_THICKNESS + 8],
      [ARENA_WIDTH - WALL_THICKNESS + 8, ARENA_HEIGHT - WALL_THICKNESS + 8],
    ];
    ctx.fillStyle = '#2A3040';
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, WALL_THICKNESS - 16, WALL_THICKNESS - 16);
    }
  }

  private renderDoors(ctx: CanvasRenderingContext2D): void {
    const doorLeft = DOOR_CENTER_X - DOOR_HALF;

    ctx.fillStyle = '#151821';
    ctx.fillRect(doorLeft + 10, ARENA_HEIGHT - WALL_THICKNESS, DOOR_WIDTH - 20, WALL_THICKNESS);
    ctx.strokeStyle = '#333B4D';
    ctx.lineWidth = 2;
    ctx.strokeRect(doorLeft + 10, ARENA_HEIGHT - WALL_THICKNESS, DOOR_WIDTH - 20, WALL_THICKNESS);

    const isOpen = this.doorState === 'OPEN';

    if (isOpen) {
      const grad = ctx.createLinearGradient(
        DOOR_CENTER_X,
        WALL_THICKNESS,
        DOOR_CENTER_X,
        WALL_THICKNESS + 110
      );
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(doorLeft + 8, WALL_THICKNESS);
      ctx.lineTo(doorLeft + DOOR_WIDTH - 8, WALL_THICKNESS);
      ctx.lineTo(doorLeft + DOOR_WIDTH + 26, WALL_THICKNESS + 110);
      ctx.lineTo(doorLeft - 26, WALL_THICKNESS + 110);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = isOpen ? '#080A0E' : '#161A23';
    ctx.fillRect(doorLeft, 4, DOOR_WIDTH, WALL_THICKNESS - 4);

    const retract = isOpen ? this.doorOpenAnim : 0;
    if (retract < 0.98) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(doorLeft, 4, DOOR_WIDTH, WALL_THICKNESS - 4);
      ctx.clip();

      const slideOffset = retract * (WALL_THICKNESS + 4);
      ctx.fillStyle = '#475569';
      const barCount = 5;
      const spacing = DOOR_WIDTH / (barCount + 1);
      for (let b = 1; b <= barCount; b++) {
        const bx = doorLeft + b * spacing - 3;
        ctx.fillRect(bx, 6 - slideOffset, 6, WALL_THICKNESS - 8);
      }

      ctx.fillStyle = '#334155';
      ctx.fillRect(doorLeft + 4, WALL_THICKNESS * 0.45 - slideOffset, DOOR_WIDTH - 8, 6);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(DOOR_CENTER_X, WALL_THICKNESS * 0.5 - slideOffset, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.strokeStyle = isOpen ? '#F59E0B' : '#475569';
    ctx.lineWidth = isOpen ? 3 : 2;
    ctx.strokeRect(doorLeft, 4, DOOR_WIDTH, WALL_THICKNESS - 4);

    if (isOpen) {
      const bob = Math.sin(performance.now() * 0.006) * 3;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(DOOR_CENTER_X - 10, WALL_THICKNESS + 22 + bob);
      ctx.lineTo(DOOR_CENTER_X, WALL_THICKNESS + 12 + bob);
      ctx.lineTo(DOOR_CENTER_X + 10, WALL_THICKNESS + 22 + bob);
      ctx.stroke();
    }
  }

  private renderAuras(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const now = performance.now() * 0.001;

    if (p.unlockedAttacks.includes('slow_aura')) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.065)';
      ctx.beginPath();
      ctx.arc(0, 0, p.slowAuraRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-now * 0.35);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, p.slowAuraRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (p.unlockedAttacks.includes('poison_aura')) {
      const pulseBoost = p.poisonPulseTimer > 0 ? p.poisonPulseTimer / 0.22 : 0;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = `rgba(74, 222, 128, ${0.075 + pulseBoost * 0.08})`;
      ctx.beginPath();
      ctx.arc(0, 0, p.poisonAuraRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(now * 0.45);
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.38 + pulseBoost * 0.35})`;
      ctx.lineWidth = 1.5 + pulseBoost;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, p.poisonAuraRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  private renderShields(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    if (!p.unlockedAttacks.includes('shield')) return;

    const isFlash = p.shieldBlockFlash > 0;
    ctx.save();
    ctx.translate(p.x, p.y);

    for (let k = 0; k < p.shieldCount; k++) {
      const shieldAngle = p.facingAngle + (Math.PI * 2 * k) / p.shieldCount;
      const startA = shieldAngle - p.shieldArc * 0.5;
      const endA = shieldAngle + p.shieldArc * 0.5;

      // Outer cyan aura rim
      ctx.strokeStyle = isFlash
        ? 'rgba(224, 242, 254, 0.95)'
        : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = isFlash ? 8 : 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, p.shieldOrbitRadius, startA, endA);
      ctx.stroke();

      // Crisp inner steel core
      ctx.strokeStyle = isFlash ? '#FFFFFF' : '#E2E8F0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.shieldOrbitRadius, startA + 0.04, endA - 0.04);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderShrines(ctx: CanvasRenderingContext2D): void {
    for (const shrine of this.shrines) {
      const alpha = shrine.claimed ? Math.max(0, 1 - shrine.fadeTimer / 0.25) : 1;
      const pulse = 1 + Math.sin(shrine.pulsePhase) * 0.08;
      const isAbility = Boolean(shrine.boost.unlockAttack);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(shrine.x, shrine.y);

      ctx.strokeStyle = shrine.boost.accent;
      ctx.globalAlpha = alpha * (isAbility ? 0.55 : 0.35);
      ctx.lineWidth = isAbility ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, shrine.radius * 1.38 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      if (isAbility) {
        ctx.globalAlpha = alpha * 0.28;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, shrine.radius * 1.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = isAbility ? '#19202E' : '#242936';
      ctx.strokeStyle = shrine.boost.accent;
      ctx.lineWidth = isAbility ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, shrine.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = shrine.boost.accent;
      ctx.beginPath();
      ctx.moveTo(0, -8 * pulse);
      ctx.lineTo(8 * pulse, 0);
      ctx.lineTo(0, 8 * pulse);
      ctx.lineTo(-8 * pulse, 0);
      ctx.closePath();
      ctx.fill();

      if (isAbility) {
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = shrine.boost.accent;
        ctx.fillText('ABILITY', 0, -shrine.radius - 11);
      }

      ctx.font = '600 12px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E6EDF3';
      ctx.fillText(shrine.boost.label, 0, shrine.radius + 18);

      ctx.font = '400 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(shrine.boost.detail, 0, shrine.radius + 33);

      ctx.restore();
    }
  }

  private renderSlashes(ctx: CanvasRenderingContext2D): void {
    for (const slash of this.slashes) {
      const progress = clamp(slash.elapsed / slash.duration, 0, 1);
      const fade = 1 - progress;
      const startAngle = slash.angle - slash.arc * 0.5;
      const endAngle = slash.angle + slash.arc * 0.5;

      ctx.save();
      ctx.translate(slash.x, slash.y);

      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, slash.range);
      grad.addColorStop(0, `rgba(56, 189, 248, ${0.04 * fade})`);
      grad.addColorStop(0.65, `rgba(56, 189, 248, ${0.22 * fade})`);
      grad.addColorStop(1, `rgba(224, 242, 254, ${0.42 * fade})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, slash.range, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();

      const sweepT = Math.min(1, progress * 1.8);
      const bladeAngle =
        slash.swingDirection === 1
          ? startAngle + slash.arc * sweepT
          : endAngle - slash.arc * sweepT;

      ctx.strokeStyle = `rgba(224, 242, 254, ${0.85 * fade})`;
      ctx.lineWidth = 3.5 * fade + 1;
      ctx.beginPath();
      ctx.arc(0, 0, slash.range - 2, startAngle, endAngle);
      ctx.stroke();

      if (progress < 0.75) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * (1 - progress / 0.75)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(bladeAngle) * 18, Math.sin(bladeAngle) * 18);
        ctx.lineTo(
          Math.cos(bladeAngle) * (slash.range + 4),
          Math.sin(bladeAngle) * (slash.range + 4)
        );
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private renderExplosions(ctx: CanvasRenderingContext2D): void {
    for (const exp of this.explosions) {
      const t = clamp(exp.elapsed / exp.duration, 0, 1);
      const fade = 1 - t;
      const currentR = exp.radius * (0.45 + 0.6 * t);

      ctx.save();
      ctx.translate(exp.x, exp.y);
      ctx.globalAlpha = fade * 0.35;
      ctx.fillStyle = exp.color;
      ctx.beginPath();
      ctx.arc(0, 0, currentR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3 * fade + 1;
      ctx.beginPath();
      ctx.arc(0, 0, currentR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);

      if (proj.kind === 'fireball') {
        ctx.rotate(proj.angle);
        // Flame wake
        ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.beginPath();
        ctx.moveTo(proj.radius + 3, 0);
        ctx.lineTo(-proj.radius * 2.1, -proj.radius * 0.85);
        ctx.lineTo(-proj.radius * 1.4, 0);
        ctx.lineTo(-proj.radius * 2.1, proj.radius * 0.85);
        ctx.closePath();
        ctx.fill();

        // Outer fireball glow
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fill();

        // Bright molten core
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(1.5, 0, proj.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (proj.kind === 'laser') {
        ctx.rotate(proj.angle);
        ctx.fillStyle = 'rgba(232, 121, 249, 0.35)';
        ctx.fillRect(-14, -4, 24, 8);
        ctx.fillStyle = '#F5D0FE';
        ctx.fillRect(-10, -2, 18, 4);
      } else {
        // Spiked iron mace projectile
        ctx.rotate(proj.angle);
        ctx.fillStyle = '#64748B';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        for (let s = 0; s < 6; s++) {
          const sa = (Math.PI * 2 * s) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(sa - 0.22) * (proj.radius - 3), Math.sin(sa - 0.22) * (proj.radius - 3));
          ctx.lineTo(Math.cos(sa) * (proj.radius + 4), Math.sin(sa) * (proj.radius + 4));
          ctx.lineTo(Math.cos(sa + 0.22) * (proj.radius - 3), Math.sin(sa + 0.22) * (proj.radius - 3));
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  private renderLightningBolts(ctx: CanvasRenderingContext2D): void {
    for (const bolt of this.lightningBolts) {
      const fade = Math.max(0, 1 - bolt.elapsed / bolt.duration);
      ctx.save();

      // Electric ground impact ring
      ctx.globalAlpha = fade * 0.75;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(
        bolt.targetX,
        bolt.targetY,
        14 + (1 - fade) * 22,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Outer cyan lightning glow
      ctx.globalAlpha = fade * 0.55;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      bolt.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      // Bright electric yellow-white core bolt
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      bolt.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.restore();
    }
  }

  private renderOrbitingScythe(ctx: CanvasRenderingContext2D): void {
    if (!this.player.unlockedAttacks.includes('scythe')) return;

    const p = this.player;
    ctx.save();

    // Subtle orbit track around player
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.scytheOrbitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const count = p.scytheCount;
    const scale = p.scytheRadius / 15;
    for (let k = 0; k < count; k++) {
      const angle = p.scytheAngle + (Math.PI * 2 * k) / count;
      const sx = p.x + Math.cos(angle) * p.scytheOrbitRadius;
      const sy = p.y + Math.sin(angle) * p.scytheOrbitRadius;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle + Math.PI * 0.5);
      ctx.scale(scale, scale);

      // Scythe shaft
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(10, -4);
      ctx.stroke();

      // Curved crescent scythe blade
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.quadraticCurveTo(16, -15, -4, -14);
      ctx.quadraticCurveTo(7, -10, 6, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    for (const enemy of this.enemies) {
      if (enemy.spawnTimer > 0) {
        const spawnT = 1 - enemy.spawnTimer / enemy.spawnDuration;
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.strokeStyle = this.getEnemyBurstColor(enemy.kind);
        ctx.globalAlpha = 0.25 + spawnT * 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * (1.7 - spawnT * 0.7), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const isFlashing = enemy.hitFlashTimer > 0;

      if (enemy.kind === 'icosahedron_boss') {
        renderIcosahedronBoss(
          ctx,
          enemy.x,
          enemy.y,
          enemy.radius,
          enemy.rotX ?? 0,
          enemy.rotY ?? 0,
          enemy.rotZ ?? 0,
          enemy.animPhase,
          enemy.telegraphTimer > 0,
          isFlashing
        );
        continue;
      }

      ctx.save();
      ctx.translate(enemy.x, enemy.y);

      if (enemy.kind === 'zombie') {
        this.renderZombieShape(ctx, enemy, isFlashing, false, false);
      } else if (enemy.kind === 'mace_zombie') {
        this.renderZombieShape(ctx, enemy, isFlashing, true, false);
      } else if (enemy.kind === 'bloat_zombie') {
        this.renderZombieShape(ctx, enemy, isFlashing, false, true);
      } else if (enemy.kind === 'eye_bat') {
        this.renderEyeBatShape(ctx, enemy, isFlashing);
      } else if (enemy.kind === 'missile_bat') {
        this.renderMissileBatShape(ctx, enemy, isFlashing);
      } else {
        this.renderClassicBatShape(ctx, enemy, isFlashing);
      }

      if (
        this.player.unlockedAttacks.includes('slow_aura') &&
        Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y) <=
          this.player.slowAuraRadius + enemy.radius
      ) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.52)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
        const bw = 24;
        ctx.fillStyle = '#0B0D11';
        ctx.fillRect(-bw / 2, -enemy.radius - 11, bw, 4);
        ctx.fillStyle = this.getEnemyBurstColor(enemy.kind);
        ctx.fillRect(-bw / 2, -enemy.radius - 11, bw * (enemy.hp / enemy.maxHp), 4);
      }

      ctx.restore();
    }
  }

  private renderClassicBatShape(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    isFlashing: boolean
  ): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, enemy.radius + 5, enemy.radius * 0.75, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const flap = Math.sin(enemy.animPhase);
    const wingSpan = enemy.radius * 1.55;
    const wingTipY = flap * 8 - 3;

    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#991B1B';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-wingSpan, wingTipY);
    ctx.lineTo(-wingSpan * 0.55, 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(wingSpan, wingTipY);
    ctx.lineTo(wingSpan * 0.55, 6);
    ctx.closePath();
    ctx.fill();

    const r = enemy.radius * 0.78;
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#EF4444';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();

    const toPlayerAngle = Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
    const lookX = Math.cos(toPlayerAngle) * 2;
    const lookY = Math.sin(toPlayerAngle) * 1.5;

    ctx.fillStyle = isFlashing ? '#111318' : '#FEE2E2';
    ctx.beginPath();
    ctx.arc(-3.5 + lookX, -1 + lookY, 1.8, 0, Math.PI * 2);
    ctx.arc(3.5 + lookX, -1 + lookY, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderEyeBatShape(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    isFlashing: boolean
  ): void {
    // Telegraph sightline before laser shot
    if (enemy.telegraphTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(enemy.aimAngle) * 240, Math.sin(enemy.aimAngle) * 240);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, enemy.radius + 5, enemy.radius * 0.72, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const flap = Math.sin(enemy.animPhase * 1.15);
    const wingSpan = enemy.radius * 1.65;
    const wingTipY = flap * 7 - 4;

    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#7E22CE';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-wingSpan, wingTipY);
    ctx.lineTo(-wingSpan * 0.65, 7);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(wingSpan, wingTipY);
    ctx.lineTo(wingSpan * 0.65, 7);
    ctx.closePath();
    ctx.fill();

    // Floating Eye sclera
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#F8FAFC';
    ctx.strokeStyle = isFlashing ? '#FFFFFF' : '#A855F7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookAngle =
      enemy.telegraphTimer > 0
        ? enemy.aimAngle
        : Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
    const lx = Math.cos(lookAngle) * 3.5;
    const ly = Math.sin(lookAngle) * 3.5;

    ctx.fillStyle = enemy.telegraphTimer > 0 ? '#E879F9' : '#9333EA';
    ctx.beginPath();
    ctx.arc(lx, ly, 4.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0B0D11';
    ctx.beginPath();
    ctx.arc(lx * 1.15, ly * 1.15, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderMissileBatShape(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    isFlashing: boolean
  ): void {
    const faceAngle =
      enemy.dashState === 'approach'
        ? Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x)
        : enemy.aimAngle;

    if (enemy.dashState === 'locking') {
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(enemy.aimAngle) * 340, Math.sin(enemy.aimAngle) * 340);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, enemy.radius + 4, enemy.radius * 0.7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(faceAngle);

    // Swept delta missile-bat wings
    const r = enemy.radius;
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#C2410C';
    ctx.beginPath();
    ctx.moveTo(r * 0.6, 0);
    ctx.lineTo(-r * 0.9, -r * 1.15);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.9, r * 1.15);
    ctx.closePath();
    ctx.fill();

    // Sleek dart nose
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#F97316';
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(-r * 0.55, -r * 0.45);
    ctx.lineTo(-r * 0.55, r * 0.45);
    ctx.closePath();
    ctx.fill();

    // Glowing thruster / warhead core
    ctx.fillStyle = enemy.dashState === 'locking' ? '#FEF08A' : '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderZombieShape(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    isFlashing: boolean,
    hasMace: boolean,
    isBloat: boolean
  ): void {
    // Volatile danger radius ring on bloat suicider zombie
    if (isBloat) {
      const pulse = 0.2 + 0.14 * Math.sin(enemy.animPhase * 1.8);
      ctx.save();
      ctx.strokeStyle = `rgba(234, 179, 8, ${pulse})`;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, enemy.radius + 3, enemy.radius * 0.9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const angleToPlayer =
      hasMace && enemy.telegraphTimer > 0
        ? enemy.aimAngle
        : Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);

    const shamble = Math.sin(enemy.animPhase) * 0.14;

    ctx.save();
    ctx.rotate(angleToPlayer + shamble);

    const bodyW = isBloat ? enemy.radius * 1.45 : enemy.radius * 1.15;
    const bodyH = isBloat ? enemy.radius * 1.6 : enemy.radius * 1.4;

    // Outstretched zombie arms
    ctx.fillStyle = isFlashing
      ? '#FFFFFF'
      : isBloat
        ? '#A16207'
        : hasMace
          ? '#3F6212'
          : '#4D7C0F';
    ctx.fillRect(2, -bodyH * 0.55, enemy.radius * 0.85, 5);
    if (!hasMace) {
      ctx.fillRect(2, bodyH * 0.55 - 5, enemy.radius * 0.85, 5);
    }

    // Rectangular hunched torso
    ctx.fillStyle = isFlashing
      ? '#FFFFFF'
      : isBloat
        ? '#CA8A04'
        : hasMace
          ? '#365314'
          : '#4D7C0F';
    ctx.strokeStyle = isFlashing
      ? '#FFFFFF'
      : isBloat
        ? '#FACC15'
        : '#84CC16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-bodyW * 0.5, -bodyH * 0.5, bodyW, bodyH, 5);
    ctx.fill();
    ctx.stroke();

    // Square zombie head
    const headSize = isBloat ? 14 : 13;
    ctx.fillStyle = isFlashing
      ? '#FFFFFF'
      : isBloat
        ? '#EAB308'
        : '#65A30D';
    ctx.fillRect(-headSize * 0.45, -headSize * 0.5, headSize, headSize);

    // Volatile pulsing sac on bloat zombie
    if (isBloat && !isFlashing) {
      const coreR = 4.2 + Math.sin(enemy.animPhase * 2) * 1.2;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(-2, 0, coreR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    ctx.fillStyle = isFlashing ? '#111318' : '#ECFCCB';
    ctx.fillRect(3, -3.5, 2.5, 2.5);
    ctx.fillRect(3, 1, 2.5, 2.5);

    // Spiked mace held by mace zombie
    if (hasMace) {
      const windupOffset = enemy.telegraphTimer > 0 ? -0.9 : 0.25;
      ctx.save();
      ctx.translate(4, bodyH * 0.52);
      ctx.rotate(windupOffset);

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();

      ctx.fillStyle = enemy.telegraphTimer > 0 ? '#FCA5A5' : '#CBD5E1';
      ctx.beginPath();
      ctx.arc(17, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#EF4444';
      ctx.fillRect(15, -7, 4, 2);
      ctx.fillRect(15, 5, 4, 2);
      ctx.fillRect(22, -2, 2, 4);
      ctx.restore();
    }

    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      p.swordRange * 0.52,
      p.facingAngle - p.swordArc * 0.5,
      p.facingAngle + p.swordArc * 0.5
    );
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, p.radius + 2, p.radius * 0.9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.facingAngle);

    const cooldownRatio = clamp(1 - p.swordTimer / p.swordCooldown, 0, 1);
    const bladeGlow = cooldownRatio > 0.8 ? '#7DD3FC' : '#94A3B8';
    ctx.save();
    ctx.translate(8, 12);
    ctx.rotate(0.28);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-3, -2, 6, 4);
    ctx.fillStyle = bladeGlow;
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.lineTo(22, 0);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const isHit = p.hitFlashTimer > 0;
    ctx.fillStyle = isHit ? '#FCA5A5' : '#2E3440';
    ctx.strokeStyle = isHit ? '#EF4444' : '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(p.radius - 2, 0);
    ctx.lineTo(3, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(3, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.elapsed / p.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.restore();
    }
  }

  private renderFloatingLabels(ctx: CanvasRenderingContext2D): void {
    for (const lbl of this.floatingLabels) {
      const alpha = Math.max(0, 1 - lbl.elapsed / lbl.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '600 13px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = lbl.color;
      ctx.fillText(lbl.text, lbl.x, lbl.y);
      ctx.restore();
    }
  }
}
