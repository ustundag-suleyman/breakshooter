import type {
  BotDifficulty,
  BotDifficultyConfig,
  CombatSourceId,
  CombatSourceMeta,
  CtfConfig,
  EquipmentSlot,
  FirearmConfig,
  FirearmId,
  GameMode,
  GrenadeConfig,
  HealInjectorConfig,
  KnifeConfig,
  LobbyRole,
  MapId,
  MapMaterialId,
  MatchEndCondition,
  MatchEndConfig,
  MatchFormat,
  MatchMode,
  OperatorConfig,
  OperatorId,
  PistolConfig,
  RadarConfig,
  TeamId,
  Vec3,
  WeaponConfig,
  WeaponId,
} from './types.js';

export const APP_VERSION = 'v1.9.1' as const;
export const DEFAULT_SERVER_PORT = 3001;
export const ADS_ZOOM_FACTOR = 1.25;

export const MAP_IDS: readonly MapId[] = [
  'avm_food_court',
  'abandoned_port',
  'desert',
  'snow_base',
] as const;
export const DEFAULT_MAP_ID: MapId = 'avm_food_court';

export const SERVER_TICK_HZ = 60;
export const SERVER_TICK_DT = 1 / SERVER_TICK_HZ;
export const SNAPSHOT_HZ = 30;
export const SNAPSHOT_TICK_INTERVAL = SERVER_TICK_HZ / SNAPSHOT_HZ;
export const POSITION_HISTORY_MS = 200;
export const MAX_LAG_COMPENSATION_MS = 200;
export const DEPLOY_TIMEOUT_SECONDS = 5.0;
export const AFK_HOST_TIMEOUT_SECONDS = 15;

export const TEAM_IDS: readonly TeamId[] = ['red', 'blue'] as const;
export const LOBBY_ROLES: readonly LobbyRole[] = ['red', 'blue'] as const;
export const MATCH_MODES: readonly MatchMode[] = [
  'team_deathmatch',
  'capture_the_flag',
] as const;
export const DEFAULT_MATCH_MODE: MatchMode = 'team_deathmatch';

export const MATCH_MODE_LABELS: Readonly<Record<MatchMode, string>> = {
  team_deathmatch: 'Takımlı Ölüm Maçı',
  capture_the_flag: 'Bayrak Taşıma',
} as const;

export const MATCH_MODE_SHORT_LABELS: Readonly<Record<MatchMode, string>> = {
  team_deathmatch: 'TDM',
  capture_the_flag: 'BAYRAK',
} as const;

export const MATCH_FORMATS: readonly MatchFormat[] = [
  '1v1',
  '2v2',
  '4v4',
  '6v6',
] as const;
export const AVM_MATCH_FORMATS: readonly MatchFormat[] = ['1v1', '2v2'] as const;
export const LARGE_MAP_MATCH_FORMATS: readonly MatchFormat[] = [
  '4v4',
  '6v6',
] as const;
export const MATCH_END_CONDITIONS: readonly MatchEndCondition[] = [
  'kills_10',
  'kills_25',
  'kills_50',
  'kills_75',
  'kills_100',
  'time_300',
  'time_600',
  'time_900',
  'time_1200',
  'time_1800',
  'flags_3',
  'flags_5',
] as const;
export const SMALL_FORMAT_END_CONDITIONS: readonly MatchEndCondition[] = [
  'kills_10',
  'kills_25',
  'time_300',
  'time_600',
] as const;
export const LARGE_FORMAT_END_CONDITIONS: readonly MatchEndCondition[] = [
  'kills_50',
  'kills_75',
  'kills_100',
  'time_600',
  'time_900',
  'time_1200',
  'time_1800',
] as const;
export const CTF_END_CONDITIONS: readonly MatchEndCondition[] = [
  'flags_3',
  'flags_5',
] as const;
export const DEFAULT_CTF_END_CONDITION: MatchEndCondition = 'flags_3';
export const GAME_MODES: readonly GameMode[] = [
  'standard',
  'shotgun_only',
  'sniper_only',
] as const;
export const OPERATOR_IDS: readonly OperatorId[] = [
  'kaplan',
  'tilki',
  'kurt',
  'sahin',
] as const;
export const WEAPON_IDS: readonly WeaponId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
] as const;
export const FIREARM_IDS: readonly FirearmId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
] as const;
export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'primary',
  'pistol',
  'knife',
  'grenade',
] as const;
export const COMBAT_SOURCE_IDS: readonly CombatSourceId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
  'knife',
  'grenade',
] as const;

export const FORMAT_TEAM_CAPACITY: Readonly<Record<MatchFormat, number>> = {
  '1v1': 1,
  '2v2': 2,
  '4v4': 4,
  '6v6': 6,
} as const;

export const MATCH_END_CONFIG: Readonly<Record<MatchEndCondition, MatchEndConfig>> = {
  kills_10: {
    id: 'kills_10',
    mode: 'kills',
    targetKills: 10,
    targetFlags: null,
    durationSeconds: null,
    label: '10 Öldürme',
    shortLabel: '10 Öld',
  },
  kills_25: {
    id: 'kills_25',
    mode: 'kills',
    targetKills: 25,
    targetFlags: null,
    durationSeconds: null,
    label: '25 Öldürme',
    shortLabel: '25 Öld',
  },
  kills_50: {
    id: 'kills_50',
    mode: 'kills',
    targetKills: 50,
    targetFlags: null,
    durationSeconds: null,
    label: '50 Öldürme',
    shortLabel: '50 Öld',
  },
  kills_75: {
    id: 'kills_75',
    mode: 'kills',
    targetKills: 75,
    targetFlags: null,
    durationSeconds: null,
    label: '75 Öldürme',
    shortLabel: '75 Öld',
  },
  kills_100: {
    id: 'kills_100',
    mode: 'kills',
    targetKills: 100,
    targetFlags: null,
    durationSeconds: null,
    label: '100 Öldürme',
    shortLabel: '100 Öld',
  },
  time_300: {
    id: 'time_300',
    mode: 'time',
    targetKills: null,
    targetFlags: null,
    durationSeconds: 300,
    label: '5 Dakika',
    shortLabel: '5 dk',
  },
  time_600: {
    id: 'time_600',
    mode: 'time',
    targetKills: null,
    targetFlags: null,
    durationSeconds: 600,
    label: '10 Dakika',
    shortLabel: '10 dk',
  },
  time_900: {
    id: 'time_900',
    mode: 'time',
    targetKills: null,
    targetFlags: null,
    durationSeconds: 900,
    label: '15 Dakika',
    shortLabel: '15 dk',
  },
  time_1200: {
    id: 'time_1200',
    mode: 'time',
    targetKills: null,
    targetFlags: null,
    durationSeconds: 1200,
    label: '20 Dakika',
    shortLabel: '20 dk',
  },
  time_1800: {
    id: 'time_1800',
    mode: 'time',
    targetKills: null,
    targetFlags: null,
    durationSeconds: 1800,
    label: '30 Dakika',
    shortLabel: '30 dk',
  },
  flags_3: {
    id: 'flags_3',
    mode: 'flags',
    targetKills: null,
    targetFlags: 3,
    durationSeconds: 900,
    label: '3 Bayrak',
    shortLabel: '3 Bayrak',
  },
  flags_5: {
    id: 'flags_5',
    mode: 'flags',
    targetKills: null,
    targetFlags: 5,
    durationSeconds: 1200,
    label: '5 Bayrak',
    shortLabel: '5 Bayrak',
  },
} as const;

export const CTF_CONFIG: Readonly<CtfConfig> = {
  pickupRadiusMeters: 2.0,
  maxInteractDeltaY: 1.8,
  dropReturnSeconds: 20.0,
  carrierSpeedMultiplier: 0.9,
  enemyCarrierPingIntervalMs: 2000,
  enemyCarrierPingVisibleMs: 1400,
  matchTimeLimitSeconds: 900,
  defaultTargetFlags: 3,
} as const;

export function getLockedWeaponForGameMode(gameMode: GameMode): WeaponId | null {
  if (gameMode === 'shotgun_only') return 'shotgun';
  if (gameMode === 'sniper_only') return 'sniper';
  return null;
}

export function isRestrictedGameMode(gameMode: GameMode): boolean {
  return gameMode !== 'standard';
}

export function isSlotAllowedInGameMode(
  gameMode: GameMode,
  slot: EquipmentSlot
): boolean {
  if (gameMode === 'standard') return true;
  return slot === 'primary' || slot === 'knife';
}

export function computeCtfMvpScore(stat: {
  flagCaptures: number;
  flagReturns: number;
  kills: number;
  deaths: number;
  damageDealt: number;
}): number {
  return Math.round(
    stat.flagCaptures * 450 +
      stat.flagReturns * 150 +
      stat.kills * 100 +
      stat.damageDealt * 0.25 -
      stat.deaths * 15
  );
}

export const DEFAULT_MATCH_FORMAT: MatchFormat = '2v2';
export const DEFAULT_MATCH_END_CONDITION: MatchEndCondition = 'kills_25';
export const DEFAULT_GAME_MODE: GameMode = 'standard';
export const DEFAULT_OPERATOR_ID: OperatorId = 'kaplan';
export const DEFAULT_WEAPON_ID: WeaponId = 'rifle';

export const OPERATORS: Readonly<Record<OperatorId, OperatorConfig>> = {
  kaplan: {
    id: 'kaplan',
    name: 'Kaplan',
    badgeLabel: 'MİĞFERLİ',
    shortDescription: '3D taktik miğfer, çene kayışı, ağır hücum yeleği ve siyah eldiven',
  },
  tilki: {
    id: 'tilki',
    name: 'Tilki',
    badgeLabel: 'MİĞFERSİZ',
    shortDescription: 'Kısa dik piksel saç, taktik kulaklık/mikrofon ve hafif keşif yeleği',
  },
  kurt: {
    id: 'kurt',
    name: 'Kurt',
    badgeLabel: 'BANDANALI',
    shortDescription: 'Takım renginde sarkan bağcıklı bandana, açık kaslı kol ve komando bakışı',
  },
  sahin: {
    id: 'sahin',
    name: 'Şahin',
    badgeLabel: 'SAKALLI & BERELİ',
    shortDescription: '3D taktik bere, gür piksel sakal/bıyık ve ağır zırhlı omuzluk',
  },
} as const;

export const OPERATOR_LIST: readonly OperatorConfig[] = [
  OPERATORS.kaplan,
  OPERATORS.tilki,
  OPERATORS.kurt,
  OPERATORS.sahin,
] as const;

export function getOperatorConfig(id: OperatorId): OperatorConfig {
  return OPERATORS[id];
}

export const GAME_MODE_LABELS: Readonly<Record<GameMode, string>> = {
  standard: 'Standart',
  shotgun_only: 'Pompalı Modu',
  sniper_only: 'Sniper Modu',
} as const;

export const GAME_MODE_DESCRIPTIONS: Readonly<Record<GameMode, string>> = {
  standard: 'Tüm silahlar ve ekipmanlar açık',
  shotgun_only: 'Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne',
  sniper_only: 'Sadece Sniper · Barrett M82 + Bıçak + Q İğne',
} as const;

export const BOT_DIFFICULTIES: readonly BotDifficulty[] = [
  'easy',
  'medium',
  'hard',
] as const;

export const DEFAULT_BOT_DIFFICULTY: BotDifficulty = 'medium';

export const BOT_DIFFICULTY_CONFIG: Readonly<
  Record<BotDifficulty, BotDifficultyConfig>
> = {
  easy: {
    id: 'easy',
    label: 'Kolay',
    shortLabel: 'Kolay',
    reactionTimeMs: 480,
    aimSpreadRad: 0.085,
    turnSpeedRadPerSec: 3.4,
    strafeChance: 0.25,
    healTendency: 0.35,
    grenadeTendency: 0.15,
    burstMinShots: 2,
    burstMaxShots: 4,
    burstPauseMs: 420,
    fovHalfAngleRad: (55 * Math.PI) / 180,
    visionRangeMeters: 30,
    headAimBias: 0.15,
    sprintTendency: 0.35,
    sprintStaminaReserve: 40,
    slideChance: 0.1,
    slideDecisionCooldownMs: 4800,
  },
  medium: {
    id: 'medium',
    label: 'Orta',
    shortLabel: 'Orta',
    reactionTimeMs: 280,
    aimSpreadRad: 0.045,
    turnSpeedRadPerSec: 5.4,
    strafeChance: 0.58,
    healTendency: 0.68,
    grenadeTendency: 0.42,
    burstMinShots: 3,
    burstMaxShots: 6,
    burstPauseMs: 260,
    fovHalfAngleRad: (60 * Math.PI) / 180,
    visionRangeMeters: 38,
    headAimBias: 0.38,
    sprintTendency: 0.7,
    sprintStaminaReserve: 25,
    slideChance: 0.35,
    slideDecisionCooldownMs: 2600,
  },
  hard: {
    id: 'hard',
    label: 'Zor',
    shortLabel: 'Zor',
    reactionTimeMs: 165,
    aimSpreadRad: 0.022,
    turnSpeedRadPerSec: 7.8,
    strafeChance: 0.85,
    healTendency: 0.9,
    grenadeTendency: 0.68,
    burstMinShots: 4,
    burstMaxShots: 7,
    burstPauseMs: 165,
    fovHalfAngleRad: (65 * Math.PI) / 180,
    visionRangeMeters: 44,
    headAimBias: 0.62,
    sprintTendency: 0.95,
    sprintStaminaReserve: 10,
    slideChance: 0.65,
    slideDecisionCooldownMs: 1500,
  },
} as const;

export const BOT_NAME_POOL: readonly string[] = [
  'Kaya',
  'Mert',
  'Bora',
  'Ege',
  'Arda',
  'Kerem',
  'Kaan',
  'Emre',
  'Atlas',
  'Demir',
  'Alp',
  'Onur',
  'Tuna',
  'Sarp',
  'Yaman',
  'Baran',
  'Doruk',
  'Kuzey',
  'Yiğit',
  'Çınar',
] as const;

export const WEAPONS: Readonly<Record<WeaponId, WeaponConfig>> = {
  shotgun: {
    id: 'shotgun',
    typeLabel: 'Pompalı Tüfek',
    name: 'Beretta DT11',
    shortName: 'Beretta DT11',
    damagePerPellet: 11,
    pellets: 8,
    fireRatePerSec: 1.75,
    magazineSize: 6,
    reserveAmmo: 36,
    reloadSeconds: 1.6,
    moveSpeedMultiplier: 1.15,
    adsZoomFactor: 1.1,
    baseSpreadRad: 0.052,
    airSpreadMultiplier: 1.45,
    falloffStartMeters: 20,
    falloffEndMeters: 42,
    minDamageRatio: 0.42,
    maxRangeMeters: 65,
  },
  rifle: {
    id: 'rifle',
    typeLabel: 'Tam Otomatik Tüfek',
    name: 'Sarsılmaz MPT-76',
    shortName: 'Sarsılmaz MPT-76',
    damagePerPellet: 14,
    zoneDamage: {
      head: 19,
      upper: 14,
      lower: 11,
    },
    pellets: 1,
    fireRatePerSec: 9.0,
    magazineSize: 25,
    reserveAmmo: 150,
    reloadSeconds: 1.8,
    moveSpeedMultiplier: 1.0,
    adsZoomFactor: 1.25,
    baseSpreadRad: 0.006,
    moveSpreadRad: 0.01521,
    airSpreadMultiplier: 4.5,
    falloffStartMeters: 30,
    falloffEndMeters: 55,
    minDamageRatio: 0.85,
    maxRangeMeters: 65,
  },
  smg: {
    id: 'smg',
    typeLabel: 'Hafif Makineli Tüfek',
    name: 'Kwc M11 Uzi',
    shortName: 'Kwc M11 Uzi',
    damagePerPellet: 12,
    zoneDamage: {
      head: 16,
      upper: 12,
      lower: 10,
    },
    pellets: 1,
    fireRatePerSec: 11.4,
    magazineSize: 32,
    reserveAmmo: 192,
    reloadSeconds: 1.4,
    moveSpeedMultiplier: 1.1,
    adsZoomFactor: 1.2,
    baseSpreadRad: 0.014,
    moveSpreadRad: 0.01085,
    airSpreadMultiplier: 2.8,
    falloffStartMeters: 16,
    falloffEndMeters: 34,
    minDamageRatio: 0.75,
    maxRangeMeters: 65,
  },
  sniper: {
    id: 'sniper',
    typeLabel: 'Keskin Nişancı Tüfeği',
    name: 'Barrett M82',
    shortName: 'Barrett M82',
    damagePerPellet: 70,
    zoneDamage: {
      head: 100,
      upper: 70,
      lower: 60,
    },
    pellets: 1,
    semiAuto: true,
    fireRatePerSec: 0.75,
    magazineSize: 5,
    reserveAmmo: 30,
    reloadSeconds: 2.6,
    moveSpeedMultiplier: 0.75,
    adsZoomFactor: 3.2,
    adsSpreadRad: 0.0006,
    baseSpreadRad: 0.045,
    moveSpreadRad: 0.075,
    airSpreadMultiplier: 3.0,
    falloffStartMeters: 55,
    falloffEndMeters: 80,
    minDamageRatio: 0.95,
    maxRangeMeters: 85,
  },
} as const;

export const WEAPON_LIST: readonly WeaponConfig[] = [
  WEAPONS.shotgun,
  WEAPONS.rifle,
  WEAPONS.smg,
  WEAPONS.sniper,
] as const;

export const PISTOL_CONFIG: Readonly<PistolConfig> = {
  id: 'pistol',
  typeLabel: 'Tabanca',
  name: 'Tisaş M1911',
  shortName: 'M1911',
  damagePerPellet: 12,
  zoneDamage: {
    head: 16,
    upper: 12,
    lower: 10,
  },
  pellets: 1,
  fireRatePerSec: 4.5,
  semiAuto: true,
  magazineSize: 7,
  reserveAmmo: 28,
  reloadSeconds: 1.35,
  moveSpeedMultiplier: 1.15,
  adsZoomFactor: 1.15,
  baseSpreadRad: 0.008,
  airSpreadMultiplier: 2.6,
  falloffStartMeters: 18,
  falloffEndMeters: 42,
  minDamageRatio: 0.72,
  maxRangeMeters: 65,
} as const;

export function getFirearmConfig(id: FirearmId): FirearmConfig {
  return id === 'pistol' ? PISTOL_CONFIG : WEAPONS[id];
}

export function getFirearmAdsZoomFactor(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot
): number {
  if (activeSlot === 'pistol') return PISTOL_CONFIG.adsZoomFactor;
  if (activeSlot === 'primary') return WEAPONS[weaponId].adsZoomFactor;
  return 1.0;
}

export const KNIFE_CONFIG: Readonly<KnifeConfig> = {
  id: 'knife',
  typeLabel: 'Yakın Dövüş',
  name: 'Taktik Bıçak',
  shortName: 'Bıçak',
  damage: 50,
  rangeMeters: 2.3,
  cooldownMs: 625,
  coneHalfAngleRad: (22 * Math.PI) / 180,
  moveSpeedMultiplier: 1.2,
} as const;

export const GRENADE_CONFIG: Readonly<GrenadeConfig> = {
  id: 'grenade',
  typeLabel: 'Patlayıcı',
  name: 'El Bombası',
  shortName: 'El Bombası',
  maxCarry: 1,
  refillOnRespawn: true,
  poligonRegenSeconds: 0,
  maxDamage: 50,
  minDamage: 8,
  fullDamageRadiusMeters: 2.0,
  blastRadiusMeters: 8.0,
  fuseSeconds: 2.0,
  throwSpeed: 24.5,
  throwUpwardBoost: 4.1,
  gravity: 18.0,
  bounceRestitution: 0.42,
  groundFriction: 0.72,
  radiusMeters: 0.12,
  throwAnimMs: 250,
} as const;

export const HEAL_INJECTOR_CONFIG: Readonly<HealInjectorConfig> = {
  id: 'heal_injector',
  name: 'Can İğnesi',
  shortName: 'İğne',
  maxCarry: 1,
  refillOnRespawn: true,
  healAmount: 100,
  useDurationMs: 600,
  rechargeCooldownMs: 30000,
  poligonResetDelayMs: 30000,
} as const;

export const RADAR_CONFIG: Readonly<RadarConfig> = {
  rangeMeters: 20,
  enemyRevealDurationMs: 2500,
  grenadePingDurationMs: 1200,
} as const;

export const COMBAT_SOURCES: Readonly<Record<CombatSourceId, CombatSourceMeta>> = {
  shotgun: {
    id: 'shotgun',
    typeLabel: WEAPONS.shotgun.typeLabel,
    name: WEAPONS.shotgun.name,
    shortName: WEAPONS.shotgun.shortName,
  },
  rifle: {
    id: 'rifle',
    typeLabel: WEAPONS.rifle.typeLabel,
    name: WEAPONS.rifle.name,
    shortName: WEAPONS.rifle.shortName,
  },
  smg: {
    id: 'smg',
    typeLabel: WEAPONS.smg.typeLabel,
    name: WEAPONS.smg.name,
    shortName: WEAPONS.smg.shortName,
  },
  sniper: {
    id: 'sniper',
    typeLabel: WEAPONS.sniper.typeLabel,
    name: WEAPONS.sniper.name,
    shortName: WEAPONS.sniper.shortName,
  },
  pistol: {
    id: PISTOL_CONFIG.id,
    typeLabel: PISTOL_CONFIG.typeLabel,
    name: PISTOL_CONFIG.name,
    shortName: PISTOL_CONFIG.shortName,
  },
  knife: {
    id: KNIFE_CONFIG.id,
    typeLabel: KNIFE_CONFIG.typeLabel,
    name: KNIFE_CONFIG.name,
    shortName: KNIFE_CONFIG.shortName,
  },
  grenade: {
    id: GRENADE_CONFIG.id,
    typeLabel: GRENADE_CONFIG.typeLabel,
    name: GRENADE_CONFIG.name,
    shortName: GRENADE_CONFIG.shortName,
  },
} as const;

export function getCombatSourceMeta(id: CombatSourceId): CombatSourceMeta {
  return COMBAT_SOURCES[id];
}

export const PLAYER_HIT_ZONES = {
  standing: {
    lowerMaxY: 0.8,
    upperMaxY: 1.42,
  },
  crouching: {
    lowerMaxY: 0.45,
    upperMaxY: 0.9,
  },
} as const;

export const PLAYER_PHYSICS = {
  maxHp: 100,
  halfWidth: 0.35,
  standingHeight: 1.8,
  standingEyeHeight: 1.62,
  crouchingHeight: 1.25,
  crouchingEyeHeight: 1.06,
  slidingHeight: 1.25,
  slidingEyeHeight: 0.95,
  walkSpeed: 4.95,
  sprintSpeedMultiplier: 1.25,
  sprintSpeed: 6.1875,
  crouchSpeed: 2.8,
  adsMoveSpeedMultiplier: 0.8,
  jumpVelocity: 6.2,
  gravity: 18.0,
  maxStepHeight: 0.36,
  maxStamina: 100,
  staminaDrainPerSec: 100 / 6,
  staminaRegenPerSec: 25,
  staminaRegenDelaySec: 0.8,
  staminaExhaustedRecoveryThreshold: 20,
  slideDurationSec: 0.9,
  slideStartSpeed: 8.0,
  slideEndSpeed: 2.4,
  slideStaminaCost: 20,
  walkSlideDurationSec: 0.55,
  walkSlideStartSpeed: 6.2,
  walkSlideEndSpeed: 2.2,
  walkSlideStaminaCost: 15,
  slideCooldownSec: 0.8,
  slideCancelGraceSec: 0.12,
  slideWallAbortMinSpeed: 1.0,
  slideJumpMaxSpeedMultiplier: 1.15,
  fireSprintSuppressSec: 0.22,
  respawnSeconds: 5.0,
  spawnProtectionSeconds: 3.0,
  poligonTargetRespawnSeconds: 3.0,
  maxPitchRad: Math.PI / 2 - 0.02,
} as const;

export const AVM_MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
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

export const PORT_MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
  'port_asphalt_yard',
  'port_concrete_wall',
  'port_office_plaster',
  'port_hangar_metal',
  'port_roof_tar',
  'port_fence_chainlink',
  'port_catwalk_grate',
  'port_ramp_tread',
  'port_railing_steel',
  'port_container_rust',
  'port_container_blue',
  'port_container_olive',
  'port_container_mustard',
  'port_crane_yellow',
  'port_forklift_body',
  'port_truck_trailer',
  'port_truck_cab',
  'port_crate_wood',
  'port_concrete_barrier',
  'port_barrel_cluster',
  'port_spawn_red',
  'port_spawn_blue',
] as const;

export const DESERT_MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
  'desert_sand_cobble',
  'desert_sandstone_wall',
  'desert_fortress_wall',
  'desert_sandstone_trim',
  'desert_arch_stone',
  'desert_stone_floor',
  'desert_stone_stair',
  'desert_terracotta_roof',
  'desert_timber_wall',
  'desert_wood_crate',
  'desert_sandbag',
  'desert_spawn_red',
  'desert_spawn_blue',
] as const;

export const SNOW_BASE_MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
  'snow_ground',
  'snow_asphalt_road',
  'snow_concrete_wall',
  'snow_bunker_floor',
  'snow_bunker_wall',
  'snow_steel_truss',
  'snow_catwalk_grate',
  'snow_ramp_tread',
  'snow_container_navy',
  'snow_container_red',
  'snow_wood_crate',
  'snow_sandbag',
  'snow_spawn_red',
  'snow_spawn_blue',
] as const;

export const MAP_MATERIAL_IDS: readonly MapMaterialId[] = [
  ...AVM_MAP_MATERIAL_IDS,
  ...PORT_MAP_MATERIAL_IDS,
  ...DESERT_MAP_MATERIAL_IDS,
  ...SNOW_BASE_MAP_MATERIAL_IDS,
] as const;

export const MAP_BOUNDS = {
  minX: -18.0,
  maxX: 18.0,
  minY: 0.0,
  maxY: 6.0,
  minZ: -26.0,
  maxZ: 26.0,
} as const;

export const PORT_HELI_INTRO_CONFIG = {
  durationMs: 12_500,
  durationSec: 12.5,
  doorOpenStartSec: 2.9,
  jumpLightGreenSec: 3.5,
  approachEndSec: 3.8,
  ropeDeployEndSec: 4.55,
  stepOutEndSec: 5.6,
  descentEndSec: 11.8,
  ropeRetractEndSec: 12.4,
  exfilStartSec: 12.0,
  exfilEndSec: 18.5,
  hoverAltitudeY: 14.5,
  playerCabinOffsetX: 1.05,
  playerRopeOffsetX: 2.35,
  playerAttachOffsetY: -1.6,
  playerStepOutOffsetY: -1.85,
  ropeBoomAnchorY: 1.12,
  slotLocalZ: [-3.9, -1.3, 1.3, 3.9] as const,
  redHelipadCenter: { x: 0.0, y: 0.0, z: -54.25 },
  blueHelipadCenter: { x: 0.0, y: 0.0, z: 54.25 },
} as const;

export const HELI_INTRO_CONFIG = PORT_HELI_INTRO_CONFIG;

export const HELI_INTRO_MAP_IDS: readonly MapId[] = [
  'abandoned_port',
  'desert',
  'snow_base',
] as const;

export function hasHeliIntro(mapId: MapId): boolean {
  return HELI_INTRO_MAP_IDS.includes(mapId);
}

export interface HeliIntroPads {
  readonly redHelipadCenter: Readonly<Vec3>;
  readonly blueHelipadCenter: Readonly<Vec3>;
}

export const MAP_HELI_INTRO_PADS: Readonly<
  Record<'abandoned_port' | 'desert' | 'snow_base', HeliIntroPads>
> = {
  abandoned_port: {
    redHelipadCenter: PORT_HELI_INTRO_CONFIG.redHelipadCenter,
    blueHelipadCenter: PORT_HELI_INTRO_CONFIG.blueHelipadCenter,
  },
  desert: {
    redHelipadCenter: { x: -37.5, y: 0.0, z: -53.0 },
    blueHelipadCenter: { x: 37.5, y: 0.0, z: 53.0 },
  },
  snow_base: {
    redHelipadCenter: { x: -37.5, y: 0.0, z: -53.0 },
    blueHelipadCenter: { x: 37.5, y: 0.0, z: 53.0 },
  },
} as const;

export function getHeliIntroPads(mapId: MapId): HeliIntroPads {
  if (mapId === 'desert') return MAP_HELI_INTRO_PADS.desert;
  if (mapId === 'snow_base') return MAP_HELI_INTRO_PADS.snow_base;
  return MAP_HELI_INTRO_PADS.abandoned_port;
}

export const VALIDATION = {
  nicknameMinLength: 2,
  nicknameMaxLength: 16,
  roomNameMinLength: 2,
  roomNameMaxLength: 32,
  roomCodeLength: 6,
  roomPasswordMaxLength: 32,
  chatMaxLength: 200,
  chatHistoryLimit: 60,
  maxInputDt: 0.1,
  minInputDt: 0.001,
} as const;

export const RATE_LIMITS = {
  inputMaxPerSecond: 120,
  inputBurst: 40,
  shootMaxPerSecond: 30,
  shootBurst: 10,
  meleeMaxPerSecond: 8,
  meleeBurst: 4,
  grenadeMaxPerSecond: 4,
  grenadeBurst: 3,
  healMaxPerSecond: 4,
  healBurst: 3,
  slotSwitchMaxPerSecond: 15,
  slotSwitchBurst: 10,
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
