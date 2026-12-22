import type {
  LobbyRole,
  MapMaterialId,
  MatchEndCondition,
  MatchEndConfig,
  MatchFormat,
  TeamId,
  WeaponConfig,
  WeaponId,
} from './types.js';

export const APP_VERSION = 'v0.2' as const;
export const DEFAULT_SERVER_PORT = 3001;

export const SERVER_TICK_HZ = 60;
export const SERVER_TICK_DT = 1 / SERVER_TICK_HZ;
export const SNAPSHOT_HZ = 30;
export const SNAPSHOT_TICK_INTERVAL = SERVER_TICK_HZ / SNAPSHOT_HZ;
export const POSITION_HISTORY_MS = 200;
export const MAX_LAG_COMPENSATION_MS = 200;
export const DEPLOY_TIMEOUT_SECONDS = 5.0;
export const AFK_HOST_TIMEOUT_SECONDS = 15;

export const TEAM_IDS: readonly TeamId[] = ['red', 'blue'] as const;
export const LOBBY_ROLES: readonly LobbyRole[] = ['red', 'blue', 'spectator'] as const;
export const MATCH_FORMATS: readonly MatchFormat[] = ['1v1', '2v2', '3v3', '4v4'] as const;
export const MATCH_END_CONDITIONS: readonly MatchEndCondition[] = [
  'kills_10',
  'kills_25',
  'time_180',
  'time_300',
] as const;
export const WEAPON_IDS: readonly WeaponId[] = ['shotgun', 'rifle', 'smg'] as const;

export const FORMAT_TEAM_CAPACITY: Readonly<Record<MatchFormat, number>> = {
  '1v1': 1,
  '2v2': 2,
  '3v3': 3,
  '4v4': 4,
} as const;

export const MATCH_END_CONFIG: Readonly<Record<MatchEndCondition, MatchEndConfig>> = {
  kills_10: {
    id: 'kills_10',
    mode: 'kills',
    targetKills: 10,
    durationSeconds: null,
    label: '10 Öldürme',
    shortLabel: '10 Öld',
  },
  kills_25: {
    id: 'kills_25',
    mode: 'kills',
    targetKills: 25,
    durationSeconds: null,
    label: '25 Öldürme',
    shortLabel: '25 Öld',
  },
  time_180: {
    id: 'time_180',
    mode: 'time',
    targetKills: null,
    durationSeconds: 180,
    label: '3 Dakika',
    shortLabel: '3 dk',
  },
  time_300: {
    id: 'time_300',
    mode: 'time',
    targetKills: null,
    durationSeconds: 300,
    label: '5 Dakika',
    shortLabel: '5 dk',
  },
} as const;

export const DEFAULT_MATCH_FORMAT: MatchFormat = '2v2';
export const DEFAULT_MATCH_END_CONDITION: MatchEndCondition = 'kills_25';
export const DEFAULT_WEAPON_ID: WeaponId = 'rifle';

export const WEAPONS: Readonly<Record<WeaponId, WeaponConfig>> = {
  shotgun: {
    id: 'shotgun',
    typeLabel: 'Pompalı Tüfek',
    name: 'Beretta Superpoze',
    shortName: 'Beretta Superpoze',
    damagePerPellet: 11,
    pellets: 8,
    fireRatePerSec: 1.4,
    magazineSize: 6,
    reserveAmmo: 24,
    reloadSeconds: 1.6,
    moveSpeedMultiplier: 1.0,
    baseSpreadRad: 0.065,
    airSpreadMultiplier: 1.45,
    falloffStartMeters: 7,
    falloffEndMeters: 18,
    minDamageRatio: 0.3,
    maxRangeMeters: 65,
  },
  rifle: {
    id: 'rifle',
    typeLabel: 'Tam Otomatik Tüfek',
    name: 'Sarsılmaz MPT-76',
    shortName: 'Sarsılmaz MPT-76',
    damagePerPellet: 19,
    pellets: 1,
    fireRatePerSec: 9.5,
    magazineSize: 30,
    reserveAmmo: 90,
    reloadSeconds: 1.8,
    moveSpeedMultiplier: 1.0,
    baseSpreadRad: 0.006,
    airSpreadMultiplier: 4.5,
    falloffStartMeters: 30,
    falloffEndMeters: 55,
    minDamageRatio: 0.85,
    maxRangeMeters: 65,
  },
  smg: {
    id: 'smg',
    typeLabel: 'Hafif Makineli Tüfek',
    name: 'M11 UZI',
    shortName: 'M11 UZI',
    damagePerPellet: 12,
    pellets: 1,
    fireRatePerSec: 15.0,
    magazineSize: 32,
    reserveAmmo: 128,
    reloadSeconds: 1.4,
    moveSpeedMultiplier: 1.1,
    baseSpreadRad: 0.014,
    airSpreadMultiplier: 2.8,
    falloffStartMeters: 16,
    falloffEndMeters: 34,
    minDamageRatio: 0.75,
    maxRangeMeters: 65,
  },
} as const;

export const WEAPON_LIST: readonly WeaponConfig[] = [
  WEAPONS.shotgun,
  WEAPONS.rifle,
  WEAPONS.smg,
] as const;

export const PLAYER_PHYSICS = {
  maxHp: 100,
  halfWidth: 0.35,
  standingHeight: 1.8,
  standingEyeHeight: 1.62,
  crouchingHeight: 1.25,
  crouchingEyeHeight: 1.06,
  walkSpeed: 5.5,
  sprintSpeed: 7.8,
  crouchSpeed: 3.0,
  jumpVelocity: 6.2,
  gravity: 18.0,
  maxStamina: 100,
  staminaDrainPerSec: 25,
  staminaRegenPerSec: 18,
  staminaRegenDelaySec: 0.45,
  staminaExhaustedRecoveryThreshold: 25,
  respawnSeconds: 5.0,
  spawnProtectionSeconds: 2.0,
  poligonTargetRespawnSeconds: 3.0,
  maxPitchRad: Math.PI / 2 - 0.02,
} as const;

export const MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
  'mall_floor_tile',
  'mall_ceiling_grid',
  'mall_wall_base',
  'spawn_wall_red',
  'spawn_wall_blue',
  'mall_column',
  'shop_facade_teal',
  'shop_facade_coral',
  'food_facade_warm',
  'cover_wood_bench',
  'cover_counter_tile',
  'cover_planter_green',
  'fountain_stone',
  'fountain_water',
] as const;

export const MAP_BOUNDS = {
  minX: -18.0,
  maxX: 18.0,
  minY: 0.0,
  maxY: 6.0,
  minZ: -26.0,
  maxZ: 26.0,
} as const;

export const VALIDATION = {
  nicknameMinLength: 2,
  nicknameMaxLength: 16,
  roomNameMinLength: 2,
  roomNameMaxLength: 32,
  roomCodeLength: 6,
  roomPasswordMaxLength: 32,
  chatMaxLength: 200,
  chatHistoryLimit: 60,
  maxSpectatorsPerRoom: 8,
  maxInputDt: 0.1,
  minInputDt: 0.001,
} as const;

export const RATE_LIMITS = {
  inputMaxPerSecond: 120,
  inputBurst: 40,
  shootMaxPerSecond: 30,
  shootBurst: 10,
  chatMinIntervalMs: 650,
  chatWindowMs: 10_000,
  chatMaxPerWindow: 6,
  actionWindowMs: 10_000,
  actionMaxPerWindow: 30,
  passwordFailWindowMs: 60_000,
  passwordMaxFailuresPerWindow: 5,
  pingReportMinIntervalMs: 500,
} as const;

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
