export type TeamId = 'red' | 'blue';
export type LobbyRole = TeamId;
export type MatchMode = 'team_deathmatch' | 'capture_the_flag';
export type MatchFormat = '1v1' | '2v2' | '4v4' | '6v6';
export type MatchEndCondition =
  | 'kills_10'
  | 'kills_25'
  | 'kills_50'
  | 'kills_75'
  | 'kills_100'
  | 'time_300'
  | 'time_600'
  | 'time_900'
  | 'time_1200'
  | 'time_1800'
  | 'flags_3'
  | 'flags_5';
export type GameMode = 'standard' | 'shotgun_only' | 'sniper_only';
export type RoomStatus = 'waiting' | 'playing' | 'overtime' | 'finished';
export type OperatorId = 'kaplan' | 'tilki' | 'kurt' | 'sahin';
export type WeaponId = 'shotgun' | 'rifle' | 'smg' | 'sniper';
export type FirearmId = WeaponId | 'pistol';
export type EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade';
export type CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade';
export type HitZone = 'head' | 'upper' | 'lower';
export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type SlideKind = 'none' | 'sprint' | 'walk';

export interface OperatorConfig {
  id: OperatorId;
  name: string;
  badgeLabel: string;
  shortDescription: string;
}

export interface BotDifficultyConfig {
  id: BotDifficulty;
  label: string;
  shortLabel: string;
  reactionTimeMs: number;
  aimSpreadRad: number;
  turnSpeedRadPerSec: number;
  strafeChance: number;
  healTendency: number;
  grenadeTendency: number;
  burstMinShots: number;
  burstMaxShots: number;
  burstPauseMs: number;
  fovHalfAngleRad: number;
  visionRangeMeters: number;
  headAimBias: number;
  sprintTendency: number;
  sprintStaminaReserve: number;
  slideChance: number;
  slideDecisionCooldownMs: number;
}

export interface FirearmHitZoneDamage {
  head: number;
  upper: number;
  lower: number;
}

export interface CombatSourceMeta {
  id: CombatSourceId;
  typeLabel: string;
  name: string;
  shortName: string;
}

export interface KnifeConfig {
  id: 'knife';
  typeLabel: string;
  name: string;
  shortName: string;
  damage: number;
  rangeMeters: number;
  cooldownMs: number;
  coneHalfAngleRad: number;
  moveSpeedMultiplier: number;
}

export interface GrenadeConfig {
  id: 'grenade';
  typeLabel: string;
  name: string;
  shortName: string;
  maxCarry: number;
  refillOnRespawn: boolean;
  poligonRegenSeconds: number;
  maxDamage: number;
  minDamage: number;
  fullDamageRadiusMeters: number;
  blastRadiusMeters: number;
  fuseSeconds: number;
  throwSpeed: number;
  throwUpwardBoost: number;
  gravity: number;
  bounceRestitution: number;
  groundFriction: number;
  radiusMeters: number;
  throwAnimMs: number;
}

export interface HealInjectorConfig {
  id: 'heal_injector';
  name: string;
  shortName: string;
  maxCarry: number;
  refillOnRespawn: boolean;
  healAmount: number;
  useDurationMs: number;
  rechargeCooldownMs: number;
  poligonResetDelayMs: number;
}

export interface RadarConfig {
  rangeMeters: number;
  enemyRevealDurationMs: number;
  grenadePingDurationMs: number;
}

export interface MatchHealEvent {
  playerId: string;
  team: TeamId;
  phase: 'start' | 'complete';
  healAmount?: number;
  newHp?: number;
}

export interface GrenadePhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface GrenadeNetState extends GrenadePhysicsState {
  id: string;
  ownerId: string;
  team: TeamId;
  fuseRemainingMs: number;
}

export interface FirearmConfig {
  id: FirearmId;
  typeLabel: string;
  name: string;
  shortName: string;
  damagePerPellet: number;
  zoneDamage?: FirearmHitZoneDamage;
  pellets: number;
  fireRatePerSec: number;
  semiAuto?: boolean;
  magazineSize: number;
  reserveAmmo: number;
  reloadSeconds: number;
  moveSpeedMultiplier: number;
  adsZoomFactor: number;
  adsSpreadRad?: number;
  baseSpreadRad: number;
  moveSpreadRad?: number;
  airSpreadMultiplier: number;
  falloffStartMeters: number;
  falloffEndMeters: number;
  minDamageRatio: number;
  maxRangeMeters: number;
}

export interface WeaponConfig extends FirearmConfig {
  id: WeaponId;
}

export interface PistolConfig extends FirearmConfig {
  id: 'pistol';
  semiAuto: true;
}

export interface MatchEndConfig {
  id: MatchEndCondition;
  mode: 'kills' | 'time' | 'flags';
  targetKills: number | null;
  targetFlags: number | null;
  durationSeconds: number | null;
  label: string;
  shortLabel: string;
}

export type CtfFlagStatus = 'at_base' | 'carried' | 'dropped';

export interface CtfFlagNetState {
  team: TeamId;
  status: CtfFlagStatus;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  carrierId: string | null;
  carrierName: string | null;
  dropReturnRemainingMs: number;
  carrierPingX?: number;
  carrierPingY?: number;
  carrierPingZ?: number;
  carrierPingAtMs?: number;
}

export interface CtfStateNet {
  targetFlags: number;
  redFlag: CtfFlagNetState;
  blueFlag: CtfFlagNetState;
}

export type CtfEventKind = 'pickup' | 'drop' | 'return' | 'capture';

export interface MatchCtfEvent {
  id: string;
  kind: CtfEventKind;
  flagTeam: TeamId;
  actorId: string | null;
  actorName: string | null;
  actorTeam: TeamId | null;
  autoReturn?: boolean;
  scoreRed: number;
  scoreBlue: number;
  timestamp: number;
}

export interface CtfConfig {
  pickupRadiusMeters: number;
  maxInteractDeltaY: number;
  dropReturnSeconds: number;
  carrierSpeedMultiplier: number;
  enemyCarrierPingIntervalMs: number;
  enemyCarrierPingVisibleMs: number;
  matchTimeLimitSeconds: number;
  defaultTargetFlags: number;
}

export type MapId = 'avm_food_court' | 'abandoned_port' | 'desert' | 'snow_base';
export type MapAtmosphere =
  | 'indoor_mall'
  | 'port_afternoon'
  | 'desert_sun'
  | 'snow_overcast';

export type MapZone =
  | 'shell'
  | 'spawn'
  | 'atrium'
  | 'shops'
  | 'food'
  | 'hangar'
  | 'west_yard'
  | 'control'
  | 'catwalk'
  | 'east_yard'
  | 'quay'
  | 'site_a'
  | 'mid'
  | 'site_b'
  | 'radar'
  | 'helipad'
  | 'watchtower'
  | 'bunker'
  | 'bridge';

export type ColliderCategory =
  | 'floor'
  | 'ceiling'
  | 'wall'
  | 'pillar'
  | 'cover_med'
  | 'cover_low'
  | 'catwalk'
  | 'ramp';

export type MapMaterialId =
  | 'mall_floor_tile'
  | 'mall_ceiling_grid'
  | 'mall_wall_base'
  | 'spawn_wall_red'
  | 'spawn_wall_blue'
  | 'mall_column'
  | 'shop_facade_teal'
  | 'shop_facade_coral'
  | 'food_facade_warm'
  | 'cover_wood_bench'
  | 'cover_counter_tile'
  | 'cover_planter_green'
  | 'fountain_stone'
  | 'fountain_water'
  | 'port_asphalt_yard'
  | 'port_concrete_wall'
  | 'port_office_plaster'
  | 'port_hangar_metal'
  | 'port_roof_tar'
  | 'port_fence_chainlink'
  | 'port_catwalk_grate'
  | 'port_ramp_tread'
  | 'port_railing_steel'
  | 'port_container_rust'
  | 'port_container_blue'
  | 'port_container_olive'
  | 'port_container_mustard'
  | 'port_crane_yellow'
  | 'port_forklift_body'
  | 'port_truck_trailer'
  | 'port_truck_cab'
  | 'port_crate_wood'
  | 'port_concrete_barrier'
  | 'port_barrel_cluster'
  | 'port_spawn_red'
  | 'port_spawn_blue'
  | 'desert_sand_cobble'
  | 'desert_sandstone_wall'
  | 'desert_fortress_wall'
  | 'desert_sandstone_trim'
  | 'desert_arch_stone'
  | 'desert_stone_floor'
  | 'desert_stone_stair'
  | 'desert_terracotta_roof'
  | 'desert_timber_wall'
  | 'desert_wood_crate'
  | 'desert_sandbag'
  | 'desert_spawn_red'
  | 'desert_spawn_blue'
  | 'snow_ground'
  | 'snow_asphalt_road'
  | 'snow_concrete_wall'
  | 'snow_bunker_floor'
  | 'snow_bunker_wall'
  | 'snow_steel_truss'
  | 'snow_catwalk_grate'
  | 'snow_ramp_tread'
  | 'snow_container_navy'
  | 'snow_container_red'
  | 'snow_wood_crate'
  | 'snow_sandbag'
  | 'snow_spawn_red'
  | 'snow_spawn_blue';

export interface MapObjectivePoint {
  id: string;
  x: number;
  y: number;
  z: number;
  radiusMeters: number;
}

export interface MapCorridorReservation {
  id: string;
  x: number;
  y: number;
  z: number;
  widthMeters: number;
  lengthMeters: number;
}

export interface MapFutureObjectives {
  ctf: {
    flagRed: MapObjectivePoint;
    flagBlue: MapObjectivePoint;
    escapeNorth: MapCorridorReservation;
    escapeSouth: MapCorridorReservation;
  };
  snd?: {
    bombA: MapObjectivePoint;
    bombB: MapObjectivePoint;
    attackerTeam: TeamId;
    defenderTeam: TeamId;
  };
}

export interface MapBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface MapPatrolWaypoint {
  id: string;
  lane: string;
  x: number;
  y: number;
  z: number;
}

export interface SmoothRampSpec {
  id: string;
  zone: MapZone;
  material: MapMaterialId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startY: number;
  endY: number;
  axis: 'x+' | 'x-' | 'z+' | 'z-';
  colliderPrefix: string;
  curbHeight?: number;
  curbMaterial?: MapMaterialId;
}

export interface MapSpawnZoneBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  atmosphere: MapAtmosphere;
  supportedFormats: readonly MatchFormat[];
  defaultFormat: MatchFormat;
  defaultEndCondition: MatchEndCondition;
  bounds: MapBounds;
  spawnLines: { redMaxZ: number; blueMinZ: number };
  spawnZones?: Readonly<{ red: MapSpawnZoneBox; blue: MapSpawnZoneBox }>;
  radarRangeMeters: number;
  cameraFarMeters: number;
  botVisionMultiplier: number;
  colliders: readonly MapCollider[];
  smoothRamps?: readonly SmoothRampSpec[];
  spawnPoints: readonly SpawnPoint[];
  ctfSpawnPoints?: Readonly<Record<TeamId, readonly SpawnPoint[]>>;
  patrolWaypoints: readonly MapPatrolWaypoint[];
  futureObjectives?: Readonly<MapFutureObjectives>;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface MapCollider extends AABB {
  id: string;
  zone: MapZone;
  category: ColliderCategory;
  material: MapMaterialId;
}

export interface SpawnPoint {
  id: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export type HeliIntroPhase =
  | 'approach'
  | 'rope_deploy'
  | 'step_out'
  | 'descending'
  | 'touchdown'
  | 'done';

export interface HeliIntroHelicopterPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  visible: boolean;
  doorOpen01: number;
  jumpLightState: 'amber' | 'green';
  ropeProgress01: number;
  ropeLengthMeters: number;
  rotorSpeed: number;
  downwashIntensity: number;
}

export interface HeliIntroPlayerPose {
  x: number;
  y: number;
  z: number;
  phase: HeliIntroPhase;
  stepOutProgress01: number;
  descentProgress01: number;
  ropeGripActive: boolean;
  landingImpact01: number;
}

export interface HeliIntroPose {
  phase: HeliIntroPhase;
  elapsedSec: number;
  helicopter: HeliIntroHelicopterPose;
  player: HeliIntroPlayerPose;
}

export interface PoligonSpawn {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PoligonTarget {
  id: string;
  zone: MapZone;
  x: number;
  y: number;
  z: number;
  stance: 'standing' | 'crouching';
  height: number;
  maxHp: number;
}

export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isGrounded: boolean;
  moveSpeedMultiplier: number;
  stamina: number;
  sprintExhausted: boolean;
  staminaRegenDelayRemaining: number;
  // v1.9.0 / v1.9.1 Sprint & BO7 Omnimovement Slide alanları
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  slideRemainingSec: number;
  slideCooldownRemaining: number;
  slideDirX: number;
  slideDirZ: number;
  sprintSuppressRemaining: number;
}

export interface PlayerMoveInput {
  forward: number;
  strafe: number;
  sprint: boolean;
  /** @deprecated v1.9.0'da yavaş yürüme kaldırıldı; geriye dönük yoksayılır */
  walk?: boolean;
  crouch: boolean;
  jump: boolean;
  /** Edge-triggered: C tuşuna (veya tablet KAY/KALK butonuna) basılan tick'te true */
  slide?: boolean;
  ads?: boolean;
  /** Ateş/bıçak/bomba eylemi aktifken true — sprint'i anında keser, slide'ı kesmez */
  firing?: boolean;
  yaw: number;
  pitch: number;
}

export interface RaycastHit {
  hit: true;
  distance: number;
  point: Vec3;
  normal: Vec3;
  colliderId?: string;
}

export type ErrorCode =
  | 'INVALID_NICKNAME'
  | 'INVALID_ROOM_NAME'
  | 'INVALID_PASSWORD'
  | 'INVALID_MAP'
  | 'INVALID_SETTINGS'
  | 'INVALID_WEAPON'
  | 'INVALID_OPERATOR'
  | 'INVALID_SLOT'
  | 'INVALID_ROLE'
  | 'INVALID_MESSAGE'
  | 'ROOM_NOT_FOUND'
  | 'NO_AVAILABLE_ROOM'
  | 'ROOM_FULL'
  | 'TEAM_FULL'
  | 'NOT_IN_ROOM'
  | 'NOT_HOST'
  | 'INVALID_STATE'
  | 'INSUFFICIENT_PLAYERS'
  | 'CANNOT_CHANGE_WEAPON_ALIVE'
  | 'PLAYER_NOT_FOUND'
  | 'BOT_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'KICKED';

export interface ApiError {
  code: ErrorCode;
  message: string;
}

export type AckResponse<T = { ok: true }> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

export type AckCallback<T = { ok: true }> = (response: AckResponse<T>) => void;

export interface RoomPlayer {
  id: string;
  nickname: string;
  role: LobbyRole;
  weaponId: WeaponId;
  operatorId: OperatorId;
  isHost: boolean;
  isBot: boolean;
  ping: number;
  joinedAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string | null;
  senderName: string;
  senderRole: TeamId | 'system';
  message: string;
  timestamp: number;
  isSystem: boolean;
}

export interface RoomSummary {
  code: string;
  name: string;
  mapId: MapId;
  matchMode: MatchMode;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode: GameMode;
  status: RoomStatus;
  hasPassword: boolean;
  hostName: string;
  playerCount: number;
  humanCount: number;
  botCount: number;
  botDifficulty: BotDifficulty;
  maxPlayers: number;
  redCount: number;
  blueCount: number;
  createdAt: number;
}

export interface RoomState {
  code: string;
  name: string;
  mapId: MapId;
  matchMode: MatchMode;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode: GameMode;
  botDifficulty: BotDifficulty;
  status: RoomStatus;
  hasPassword: boolean;
  hostId: string;
  maxTeamSize: number;
  players: RoomPlayer[];
  chat: ChatMessage[];
  createdAt: number;
}

export interface PlayerInputPacket {
  seq: number;
  dt: number;
  forward: number;
  strafe: number;
  sprint: boolean;
  walk?: boolean;
  crouch: boolean;
  jump: boolean;
  slide?: boolean;
  ads?: boolean;
  firing?: boolean;
  yaw: number;
  pitch: number;
}

export interface PlayerShootPacket {
  seq: number;
  clientTimeMs: number;
  yaw: number;
  pitch: number;
}

export interface PlayerDeathInfo {
  killerId: string;
  killerName: string;
  killerTeam: TeamId;
  killerIsBot?: boolean;
  weaponId: CombatSourceId;
  isHeadshot?: boolean;
}

export interface PlayerNetState {
  id: string;
  nickname: string;
  team: TeamId;
  operatorId: OperatorId;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  hp: number;
  isAlive: boolean;
  awaitingDeploy: boolean;
  deployRemainingMs: number;
  isCrouching: boolean;
  isGrounded: boolean;
  weaponId: WeaponId;
  pendingWeaponId: WeaponId;
  activeSlot: EquipmentSlot;
  grenades: number;
  healCharges: number;
  isHealing: boolean;
  healRemainingMs: number;
  healRechargeRemainingMs: number;
  ammo: number;
  reserveAmmo: number;
  pistolAmmo: number;
  pistolReserveAmmo: number;
  isAds: boolean;
  isReloading: boolean;
  reloadRemainingMs: number;
  stamina: number;
  sprintExhausted: boolean;
  staminaRegenDelayRemaining: number;
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  slideDirX: number;
  slideDirZ: number;
  slideRemainingSec: number;
  slideCooldownRemaining: number;
  sprintSuppressRemaining: number;
  spawnProtected: boolean;
  spawnProtectionRemainingMs: number;
  respawnRemainingMs: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  flagCaptures: number;
  flagReturns: number;
  carryingFlag: TeamId | null;
  ping: number;
  lastProcessedSeq: number;
  lastDeath: PlayerDeathInfo | null;
  introSlotIndex?: number;
}

export interface MatchSnapshot {
  serverTimeMs: number;
  mapId: MapId;
  matchMode: MatchMode;
  status: RoomStatus;
  scoreRed: number;
  scoreBlue: number;
  remainingSeconds: number | null;
  elapsedSeconds: number;
  isOvertime: boolean;
  targetKills: number | null;
  targetFlags: number | null;
  endCondition: MatchEndCondition;
  gameMode: GameMode;
  introTotalMs?: number;
  introRemainingMs?: number;
  ctf?: CtfStateNet;
  players: PlayerNetState[];
  grenades: GrenadeNetState[];
}

export interface ShotHitInfo {
  endPoint: Vec3;
  hitPlayerId?: string;
  hitWall: boolean;
  hitZone?: HitZone;
}

export interface MatchShotEvent {
  shooterId: string;
  weaponId: FirearmId;
  origin: Vec3;
  hits: ShotHitInfo[];
}

export interface MatchHitConfirmEvent {
  targetId: string;
  damage: number;
  isKill: boolean;
  source?: CombatSourceId;
  hitZone?: HitZone;
  isHeadshot?: boolean;
}

export interface MatchDamageTakenEvent {
  attackerId: string;
  attackerName: string;
  attackerX: number;
  attackerZ: number;
  weaponId: CombatSourceId;
  damage: number;
  newHp: number;
  isFatal: boolean;
  hitZone?: HitZone;
}

export interface MatchKillFeedEvent {
  id: string;
  killerId: string;
  killerName: string;
  killerTeam: TeamId;
  killerIsBot?: boolean;
  victimId: string;
  victimName: string;
  victimTeam: TeamId;
  victimIsBot?: boolean;
  weaponId: CombatSourceId;
  isHeadshot?: boolean;
  timestamp: number;
}

export interface MatchMeleeEvent {
  attackerId: string;
  team: TeamId;
  origin: Vec3;
  yaw: number;
  pitch: number;
  hitPlayerId?: string;
}

export interface MatchGrenadeExplodeEvent {
  id: string;
  ownerId: string;
  team: TeamId;
  position: Vec3;
  radius: number;
}

export interface MatchOvertimeEvent {
  message: 'SON VURUŞ' | 'ALTIN BAYRAK';
  matchMode?: MatchMode;
}

export interface MatchMvpInfo {
  playerId: string;
  nickname: string;
  team: TeamId;
  isBot?: boolean;
  kills: number;
  deaths: number;
  damageDealt: number;
  kdRatio: number;
  flagCaptures?: number;
  flagReturns?: number;
  ctfScore?: number;
}

export interface PlayerMatchStat {
  id: string;
  nickname: string;
  team: TeamId;
  isBot?: boolean;
  kills: number;
  deaths: number;
  damageDealt: number;
  kdRatio: number;
  ping: number;
  flagCaptures?: number;
  flagReturns?: number;
  ctfScore?: number;
}

export interface MatchEndedEvent {
  mapId: MapId;
  matchMode?: MatchMode;
  winnerTeam: TeamId;
  isOvertimeWin: boolean;
  scoreRed: number;
  scoreBlue: number;
  durationSeconds: number;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode?: GameMode;
  mvp: MatchMvpInfo | null;
  stats: PlayerMatchStat[];
  afkHostTimeoutSeconds: number;
}
