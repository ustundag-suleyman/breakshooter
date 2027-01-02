import * as THREE from 'three';
import {
  CTF_CONFIG,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  DEFAULT_OPERATOR_ID,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  PORT_HELI_INTRO_CONFIG,
  RADAR_CONFIG,
  SERVER_TICK_DT,
  WEAPONS,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  clampPitch,
  classifyPlayerHitZone,
  createThrownGrenadeState,
  evaluateHeliIntroPose,
  generatePelletDirections,
  getAimDirection,
  getFirearmAdsZoomFactor,
  getFirearmConfig,
  getMapDefinition,
  getPlayerEyeHeight,
  hasHeliIntro,
  isSlotAllowedInGameMode,
  normalizeYaw,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  stepGrenadePhysics,
  stepPlayerPhysics,
  type AABB,
  type CtfFlagNetState,
  type CtfStateNet,
  type EquipmentSlot,
  type FirearmId,
  type GameMode,
  type GrenadeNetState,
  type GrenadePhysicsState,
  type HeliIntroPhase,
  type HitZone,
  type MapCollider,
  type MapDefinition,
  type MapId,
  type MatchCtfEvent,
  type MatchDamageTakenEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchHitConfirmEvent,
  type MatchMeleeEvent,
  type MatchMode,
  type MatchShotEvent,
  type MatchSnapshot,
  type OperatorId,
  type PlayerInputPacket,
  type PlayerNetState,
  type PlayerPhysicsState,
  type PlayerShootPacket,
  type RaycastHit,
  type SlideKind,
  type TeamId,
  type Vec3,
  type WeaponId,
} from '@breakshooter/shared';
import type { AudioEngine } from './AudioEngine.ts';
import {
  getDefaultMapSurface,
  resolveColliderSurface,
  resolveImpactSurface,
  resolveSurfaceMaterial,
} from './audioSurface.ts';
import {
  CharacterRig,
  type CharacterRigHeliIntroState,
  type CharacterRigPoseInput,
} from './CharacterRig.ts';
import { EffectsPool } from './EffectsPool.ts';
import {
  BASE_CAMERA_FOV_DEG,
  CAMERA_BOB_DAMP_RATE,
  CAMERA_LANDING_DIP_MAX,
  DEATH_FALL_REDUCED_SOUND_AT_SEC,
  DEATH_FALL_SOUND_AT_SEC,
  FOOTSTEP_MIN_SPEED,
  SNIPER_ADS_SENSITIVITY_MULTIPLIER,
  SNIPER_SCOPE_ADS_THRESHOLD,
  WHEEL_MIN_DELTA_Y,
  WHEEL_SWITCH_DEBOUNCE_MS,
  canUseAds,
  computeDamageCornerDecaySec,
  computeDamageCornerPeak,
  computeCrosshairMoveSpreadPx,
  computeDynamicTargetFovDeg,
  computeReloadShellCount,
  computeSlideCameraRollRad,
  cycleEquipmentSlot,
  evaluateDeathFall1P,
  evaluateWalkCameraBob,
  formatHitZoneLabel,
  getSlotMoveSpeedMultiplier,
  resolveDesktopCrouchInput,
  resolveGrenadeToggleSlot,
  shouldPlayFootstep,
  type WalkCameraBobStance,
} from './equipment.ts';
import { buildMapScene, type BuiltMapScene } from './MapBuilder.ts';
import { CtfFlagVisuals } from './CtfFlagVisuals.ts';
import { HeliIntroScene } from './HeliIntroScene.ts';
import {
  MinimapRenderer,
  type MinimapAllyBlip,
  type MinimapCtfState,
  type MinimapDummyBlip,
  type MinimapEnemyPing,
  type MinimapFrameState,
  type MinimapGrenadePing,
} from './MinimapRenderer.ts';
import { PoligonDummy } from './PoligonDummy.ts';
import {
  INTERPOLATION_DELAY_MS,
  LocalPredictionController,
  RemotePlayerInterpolator,
  type InterpolatedRemotePose,
} from './PredictionController.ts';
import { getTargetPixelRatio, type GameSettings } from './settings.ts';
import { TextureAtlas } from './TextureAtlas.ts';
import {
  ViewmodelController,
  buildGrenadeMesh,
  disposeObjectTree,
  type GrenadeBuildResult,
} from './WeaponModels.ts';

export type EngineSessionMode = 'multiplayer' | 'poligon';

export interface FloatingDamageEvent {
  id: number;
  damage: number;
  isKill: boolean;
  slot: number;
  isHeadshot?: boolean;
  hitZone?: HitZone;
}

export interface HudTelemetry {
  mode: EngineSessionMode;
  matchMode: MatchMode;
  gameMode: GameMode;
  fps: number;
  hp: number;
  maxHp: number;
  isAlive: boolean;
  awaitingDeploy: boolean;
  deployRemainingMs: number;
  respawnRemainingMs: number;
  isCrouching: boolean;
  isGrounded: boolean;
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  stamina: number;
  maxStamina: number;
  sprintExhausted: boolean;
  slideCooldownRemaining: number;
  weaponId: WeaponId;
  pendingWeaponId: WeaponId;
  activeSlot: EquipmentSlot;
  grenades: number;
  healCharges: number;
  isHealing: boolean;
  healProgress: number;
  healRechargeRemainingMs: number;
  healRechargeTotalMs: number;
  healReadyFlashSeq: number;
  healCornerOpacity: number;
  healToastSeq: number;
  healToastAmount: number;
  adsBlend: number;
  activeAdsZoomFactor: number;
  meleeSwingActive: boolean;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  pistolAmmo: number;
  pistolMaxAmmo: number;
  pistolReserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  spawnProtected: boolean;
  spawnProtectionRemainingMs: number;
  crosshairSpreadPx: number;
  hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill';
  hitmarkerIsHeadshot: boolean;
  hitmarkerSeq: number;
  damageIndicatorAngleRad: number | null;
  damageIndicatorOpacity: number;
  damageCornerOpacity: number;
  deathFallActive: boolean;
  deathFallProgress: number;
  deathFallVignetteOpacity: number;
  lastDeath: PlayerNetState['lastDeath'];
  // Poligon telemetry
  poligonKills: number;
  poligonLastDamageText: string | null;
  poligonLastDamageIsHeadshot: boolean;
  // Multiplayer match info
  scoreRed: number;
  scoreBlue: number;
  remainingSeconds: number | null;
  elapsedSeconds: number;
  isOvertime: boolean;
  targetKills: number | null;
  targetFlags: number | null;
  localTeam: TeamId | null;
  carryingFlag: TeamId | null;
  ctf: CtfStateNet | null;
  localBaseDistanceMeters: number | null;
  ctfDeliveryBlocked: boolean;
  // Terk Edilmiş Liman helikopterle iple iniş sekansı telemetrisi
  introActive: boolean;
  introRemainingMs: number;
  introTotalMs: number;
  introPhase: HeliIntroPhase;
}

export interface GameEngineCallbacks {
  onHudUpdate: (hud: HudTelemetry) => void;
  onFloatingDamage?: (event: FloatingDamageEvent) => void;
  onPointerLockChange: (locked: boolean) => void;
  onSendInput?: (packet: PlayerInputPacket) => void;
  onSendShoot?: (packet: PlayerShootPacket) => void;
  onSendReload?: () => void;
  onSendSwitchSlot?: (slot: EquipmentSlot) => void;
  onSendMelee?: (packet: PlayerShootPacket) => void;
  onSendThrowGrenade?: (packet: PlayerShootPacket) => void;
  onSendHeal?: (onResult?: (ok: boolean) => void) => void;
  getServerClockOffsetMs?: () => number;
}

export interface GameEngineOptions {
  container: HTMLElement;
  mode: EngineSessionMode;
  mapId?: MapId;
  matchMode?: MatchMode;
  gameMode?: GameMode;
  localPlayerId: string;
  initialWeaponId: WeaponId;
  initialOperatorId?: OperatorId;
  settings: GameSettings;
  audio: AudioEngine;
  callbacks: GameEngineCallbacks;
  initialSnapshot?: MatchSnapshot | null;
}

interface LocalPoligonGrenade extends GrenadePhysicsState {
  id: string;
  fuseRemainingMs: number;
  bounceSoundCooldownSec: number;
}

interface RemoteGrenadeTrack {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseRemainingMs: number;
  bounceSoundCooldownSec: number;
}

const BASE_MOUSE_RAD_PER_PX = 0.0022;
const TOUCH_LOOK_RAD_PER_PX = 0.0044;
const MAX_MOUSE_SPIKE_PX = 320;
const POINTER_LOCK_IGNORE_INITIAL_EVENTS = 2;
const HUD_PUSH_INTERVAL_SEC = 0.05; // ~20 Hz React HUD senkronu
const WALK_STEP_STRIDE_METERS = 2.0;
const SPRINT_STEP_STRIDE_METERS = 1.82;
const DRY_FIRE_COOLDOWN_MS = 260;
const AIR_CROSSHAIR_SPREAD_PX = 20;
const ADS_LERP_RATE = 30; // ~95 ms pürüzsüz silah bazlı FOV geçişi
const WORLD_GRENADE_POOL_SIZE = 12;
const HEAL_USE_DURATION_SEC = HEAL_INJECTOR_CONFIG.useDurationMs / 1000;
const HEAL_REDUCED_ANIM_DURATION_SEC = 0.3;
const HEAL_CORNER_TOTAL_SEC = 0.42;
const HEAL_CORNER_RISE_SEC = 0.08;

/**
 * Saf Three.js 3D Pixel-Art FPS Oyun Motoru (React Three Fiber YOK).
 * v0.5:
 * - Bölgesel vuruş hasarı (Kafa / Üst Gövde / Alt Gövde) + Poligon/MP altın kafa geri bildirimi
 * - Shift ile -%30 yavaş yürüme (hızlı koşma & stamina kaldırıldı)
 * - Yürüyüş kamerası baş salınımı (evaluateWalkCameraBob) + iniş oturması (cameraLandingDip) + sol/sağ ayak sesi
 * - Korunan v0.4: Tisaş M1911 (7/21, 4 slot Scroll), maç başı 1 bomba, silah bazlı ADS & -%20 hız,
 *   TurboDuty ham fare & silah salınımı, 1P/3P ölümde yere düşme animasyonu
 */
export class GameEngine {
  private readonly container: HTMLElement;
  private readonly mode: EngineSessionMode;
  private readonly mapDef: MapDefinition;
  private mpGameMode: GameMode = DEFAULT_GAME_MODE;
  private readonly localPlayerId: string;
  private readonly audio: AudioEngine;
  private readonly callbacks: GameEngineCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly dirKeyLight: THREE.DirectionalLight;
  private readonly dirFillLight: THREE.DirectionalLight;
  private readonly atlas: TextureAtlas;
  private mapScene: BuiltMapScene;
  private readonly viewmodel: ViewmodelController;
  private readonly effects: EffectsPool;
  private readonly worldGrenadePool: GrenadeBuildResult[] = [];
  private localOperatorId: OperatorId;
  private prevSniperScopeActive = false;
  private readonly minimapRenderer: MinimapRenderer;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private readonly enemyShotPings = new Map<
    string,
    { x: number; z: number; team: TeamId; atMs: number }
  >();
  private readonly grenadeRadarPings: Array<{ x: number; z: number; atMs: number }> = [];
  private readonly mmAlliesPool: MinimapAllyBlip[] = Array.from({ length: 16 }, () => ({
    x: 0,
    z: 0,
    yaw: 0,
    team: 'red' as TeamId,
  }));
  private readonly mmEnemyPool: MinimapEnemyPing[] = Array.from({ length: 16 }, () => ({
    x: 0,
    z: 0,
    team: 'red' as TeamId,
    ageMs: 0,
  }));
  private readonly mmGrenadePool: MinimapGrenadePing[] = Array.from({ length: 12 }, () => ({
    x: 0,
    z: 0,
    ageMs: 0,
  }));
  private readonly mmDummyPool: MinimapDummyBlip[] = Array.from({ length: 16 }, () => ({
    x: 0,
    z: 0,
  }));
  private readonly mmFrameState: MinimapFrameState = {
    mode: 'poligon',
    centerX: 0,
    centerY: 0,
    centerZ: 0,
    centerYaw: 0,
    allies: [],
    alliesCount: 0,
    enemyPings: [],
    enemyPingsCount: 0,
    grenadePings: [],
    grenadePingsCount: 0,
    dummies: [],
    dummiesCount: 0,
    reducedMotion: false,
  };

  // Çok oyunculu durum
  private readonly prediction: LocalPredictionController;
  private readonly interpolator = new RemotePlayerInterpolator();
  private readonly remoteRigs = new Map<string, CharacterRig>();
  private readonly remoteGrenades = new Map<string, RemoteGrenadeTrack>();
  private readonly remoteStepDistances = new Map<string, number>();
  private readonly remoteSlidingStates = new Map<string, boolean>();
  private readonly remoteMoveMults = new Map<string, number>();
  private readonly colliderById = new Map<string, MapCollider>();
  private latestSnapshot: MatchSnapshot | null = null;
  private localTeam: TeamId | null = null;
  private prevSpawnProtected = false;
  private prevIsReloading = false;
  private prevLocalAliveFlag = false;
  private lastReloadTotalMs = 1800;
  private localReloadAudioAtMs = 0;

  // Çoklu harita 12.5 sn helikopterle iple iniş (+ 6.0 sn uzaklaşma = 18.5 sn) durumu
  private heliIntroScene: HeliIntroScene | null = null;
  private heliIntroStarted = false;
  private heliIntroActive = false;
  private heliIntroExfilRunning = false;
  private heliIntroTotalMs = 0;
  private heliIntroElapsedSec = 0;
  private heliIntroRemainingMs = 0;
  private heliIntroPhase: HeliIntroPhase = 'done';
  private heliIntroSlotIndex = 0;
  private heliDoorOpenPlayed = false;
  private heliRopeDeployPlayed = false;
  private heliRopeSlideStarted = false;
  private heliLocalLanded = false;
  private heliTouchdownHandled = false;
  private heliEquipClickPlayed = false;
  private heliIntroInputAccumSec = 0;
  private readonly heliActiveSlotsRed: number[] = [];
  private readonly heliActiveSlotsBlue: number[] = [];

  // Poligon durumu (sonlu şarjör + Tisaş M1911 7/21 + patlama sonrası yenilenen tek bomba)
  private readonly dummies: PoligonDummy[] = [];
  private readonly poligonGrenades: LocalPoligonGrenade[] = [];
  private poligonGrenadeSeq = 0;
  private poligonState: PlayerPhysicsState;
  private poligonWeaponId: WeaponId;
  private poligonActiveSlot: EquipmentSlot = 'primary';
  private poligonGrenadeStock: number = GRENADE_CONFIG.maxCarry;
  private poligonHealCharges: number = HEAL_INJECTOR_CONFIG.maxCarry;
  private poligonIsHealing = false;
  private poligonHealElapsedSec = 0;
  private poligonHealResetRemSec = 0;
  private poligonAmmo: number;
  private poligonReserveAmmo: number;
  private poligonPistolAmmo: number = PISTOL_CONFIG.magazineSize;
  private poligonPistolReserveAmmo: number = PISTOL_CONFIG.reserveAmmo;
  private poligonIsReloading = false;
  private poligonReloadSlot: 'primary' | 'pistol' = 'primary';
  private poligonReloadRemSec = 0;
  private poligonNextShotAtMs = 0;
  private poligonNextMeleeAtMs = 0;
  private poligonKills = 0;
  private poligonLastDamageText: string | null = null;
  private poligonLastDamageIsHeadshot = false;

  // Çok oyunculu yerel ateş/slot/bıçak/bomba tahmini (0 ms tepki + çift ses engeli)
  private mpNextShotAtMs = 0;
  private mpNextMeleeAtMs = 0;
  private mpShootSeq = 1;
  private mpLocalWeaponId: WeaponId;
  private mpLocalActiveSlot: EquipmentSlot = 'primary';
  private mpSlotGraceUntilMs = 0;
  private mpGrenadeThrowLockUntilMs = 0;
  private mpLocalHealActive = false;
  private mpLocalHealElapsedSec = 0;
  private mpHealGraceUntilMs = 0;
  private mpHealStartSoundAtMs = 0;
  private nextDryFireAtMs = 0;
  private semiAutoShotConsumed = false;

  // Can yenileme iğnesi görsel onayı (yeşil köşe parıltısı + toast + 30 sn dolum parlaması)
  private healCornerActive = false;
  private healCornerElapsedSec = 0;
  private healCornerOpacity = 0;
  private healToastSeq = 0;
  private healToastAmount = 0;
  private healReadyFlashSeq = 0;
  private prevMpHealCharges = HEAL_INJECTOR_CONFIG.maxCarry;
  private prevMpHealRechargeMs = 0;
  private prevMpHealAlive = false;

  // Ortak ekipman & animasyon zamanlayıcıları
  private grenadeThrowAnimRemSec = 0;
  private meleeSwingHudRemSec = 0;
  private lastWheelSwitchAtMs = 0;
  private ledClockSec = 0;

  // 1P ölümde yere düşme animasyonu durumu
  private deathFallActive = false;
  private deathFallCompleted = false;
  private deathFallStartedAtMs = 0;
  private deathFallElapsedSec = 0;
  private deathFallProgress = 0;
  private deathFallVignetteOpacity = 0;
  private deathFallStartEyeY: number = PLAYER_PHYSICS.standingEyeHeight;
  private deathFallStartPitch = 0;
  private deathFallSide: 1 | -1 = 1;
  private deathFallSoundPlayed = false;
  private deathFallPosX = 0;
  private deathFallPosY = 0;
  private deathFallPosZ = 0;
  private deathFallYaw = 0;

  // Giriş, ADS & kamera (masaüstü Pointer Lock + tablet dokunmatik)
  private settings: GameSettings;
  private pointerLocked = false;
  private pointerLockIgnoreEvents = 0;
  private touchMode = false;
  private inputBlocked = false;
  private firingHeld = false;
  private adsHeld = false;
  private touchAdsHeld = false;
  private adsBlend = 0;
  private currentActiveZoom = 1.0;
  private currentFov = BASE_CAMERA_FOV_DEG;
  private lastAppliedFov = BASE_CAMERA_FOV_DEG;
  private touchFiring = false;
  private touchForward = 0;
  private touchStrafe = 0;
  private touchSprint = false;
  private touchCrouch = false;
  private touchJump = false;
  private crouchToggled = false;
  private slidePressQueued = false;
  private previousNonGrenadeSlot: EquipmentSlot = 'primary';
  private localFireSprintSuppressSec = 0;
  private readonly keys = new Set<string>();
  private yaw: number;
  private pitch = 0;
  private smoothEyeHeight: number = PLAYER_PHYSICS.standingEyeHeight;
  private smoothBaseY: number | null = null;
  private smoothSlideRoll = 0;
  private prevLocalSliding = false;
  private prevStepCameraGrounded = true;

  // v0.5 yürüyüş kamerası baş salınımı & yere iniş oturması
  private walkBobPhase = 0;
  private camBobOffsetX = 0;
  private camBobOffsetY = 0;
  private camBobRoll = 0;
  private camBobPitch = 0;
  private cameraLandingDip = 0;
  private cameraWasGrounded = true;
  private cameraPeakFallSpeed = 0;

  // Vuruş hissiyatı efektleri & 4 köşe hasar vinyeti
  private hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill' = 'none';
  private hitmarkerIsHeadshot = false;
  private hitmarkerRemainingSec = 0;
  private hitmarkerSeq = 0;
  private floatingDamageSeq = 0;
  private damageAttackerX = 0;
  private damageAttackerZ = 0;
  private damageIndicatorRemSec = 0;
  private damageCornerOpacity = 0;
  private damageCornerPeak = 0;
  private damageCornerElapsedSec = 0;
  private damageCornerRiseSec = 0.04;
  private damageCornerDecaySec = 0.36;
  private screenShakeRemSec = 0;
  private screenShakeTotalSec = 0.085;
  private screenShakeAmp = 0.012;
  private reducedMotion = false;
  private crosshairKickPx = 0;
  private airSpreadPx = 0;

  // Döngü & FPS ölçümü
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private physicsAccumSec = 0;
  private hudAccumSec = 0;
  private fpsFrames = 0;
  private fpsWindowStartMs = 0;
  private currentFps = 60;
  private disposed = false;

  // Sıfır-tahsis çalışma nesneleri
  private readonly tmpMuzzle = new THREE.Vector3();
  private readonly tmpCamPos = new THREE.Vector3();
  private readonly tmpListenerForward = new THREE.Vector3();
  private readonly tmpListenerUp = new THREE.Vector3();
  private readonly tmpProjectVec = new THREE.Vector3();
  private readonly tmpCamDir = new THREE.Vector3();
  private readonly tmpToMarker = new THREE.Vector3();

  // v1.8.0 CTF 3D sahne, ses ve ekran-içi işaretçi durumları
  private mpMatchMode: MatchMode = DEFAULT_MATCH_MODE;
  private ctfVisuals: CtfFlagVisuals | null = null;
  private ctfMarkerEls: Record<TeamId, HTMLDivElement | null> = {
    red: null,
    blue: null,
  };
  private lastEnemyCarrierPingAtMs = 0;
  private readonly mmCtfState: MinimapCtfState = {
    localTeam: null,
    localCarryingFlag: null,
    clockMs: 0,
    redFlag: {
      team: 'red',
      status: 'at_base',
      baseX: 0,
      baseZ: 0,
      x: 0,
      z: 0,
      isFriendlyCarrier: false,
      isLocalCarrier: false,
      dropReturnRemainingMs: 0,
    },
    blueFlag: {
      team: 'blue',
      status: 'at_base',
      baseX: 0,
      baseZ: 0,
      x: 0,
      z: 0,
      isFriendlyCarrier: false,
      isLocalCarrier: false,
      dropReturnRemainingMs: 0,
    },
  };
  private readonly tmpPose: InterpolatedRemotePose = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    speedHoriz: 0,
    yaw: 0,
    pitch: 0,
    isCrouching: false,
    isSprinting: false,
    isSliding: false,
    slideKind: 'none',
    slideDirX: 0,
    slideDirZ: 0,
    isGrounded: true,
    isAlive: false,
    awaitingDeploy: false,
    spawnProtected: false,
  };
  private readonly tmpRemoteHeliIntro: CharacterRigHeliIntroState = {
    active: false,
    phase: 'done',
    ropeGripActive: false,
    landingImpact01: 0,
  };
  private readonly tmpRigPose: CharacterRigPoseInput = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    speedHoriz: 0,
    yaw: 0,
    pitch: 0,
    isCrouching: false,
    isSprinting: false,
    isSliding: false,
    slideKind: 'none',
    slideDirX: 0,
    slideDirZ: 0,
    isGrounded: true,
    isAlive: false,
    awaitingDeploy: false,
    spawnProtected: false,
  };

  constructor(options: GameEngineOptions) {
    this.container = options.container;
    this.mode = options.mode;
    const resolvedMapId: MapId =
      this.mode === 'poligon'
        ? DEFAULT_MAP_ID
        : (options.initialSnapshot?.mapId ?? options.mapId ?? DEFAULT_MAP_ID);
    this.mapDef = getMapDefinition(resolvedMapId);
    for (let i = 0; i < this.mapDef.colliders.length; i += 1) {
      this.colliderById.set(this.mapDef.colliders[i].id, this.mapDef.colliders[i]);
    }
    this.minimapRenderer = new MinimapRenderer(this.mapDef);
    this.mpMatchMode =
      options.matchMode ?? options.initialSnapshot?.matchMode ?? DEFAULT_MATCH_MODE;
    this.mpGameMode =
      options.gameMode ?? options.initialSnapshot?.gameMode ?? DEFAULT_GAME_MODE;
    this.localPlayerId = options.localPlayerId;
    this.settings = { ...options.settings };
    this.audio = options.audio;
    this.callbacks = options.callbacks;
    this.mpLocalWeaponId = options.initialWeaponId;
    this.localOperatorId = options.initialOperatorId ?? DEFAULT_OPERATOR_ID;
    this.poligonWeaponId = options.initialWeaponId;
    this.poligonAmmo = WEAPONS[options.initialWeaponId].magazineSize;
    this.poligonReserveAmmo = WEAPONS[options.initialWeaponId].reserveAmmo;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // 1. Renderer (v1.5.0: ACESFilmic + PCFSoftShadowMap stilize mod / NoToneMapping gölgesiz klasik mod)
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyGraphicsQuality();
    this.renderer.setSize(
      Math.max(1, this.container.clientWidth),
      Math.max(1, this.container.clientHeight)
    );
    this.container.appendChild(this.renderer.domElement);

    // 2. Sahne & Kamera (75° taban FOV, AVM 120 m / Çöl 240 m / Liman 280 m uzak kırpma)
    this.scene = new THREE.Scene();

    const aspect =
      Math.max(1, this.container.clientWidth) /
      Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(
      BASE_CAMERA_FOV_DEG,
      aspect,
      0.04,
      this.mapDef.cameraFarMeters
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // 3. Harita atmosferi & görsel stile göre 3-noktalı ışıklandırma + tek yönlü güneş gölgesi
    this.hemiLight = new THREE.HemisphereLight(0xfffdf5, 0x5c534e, 1.0);
    this.dirKeyLight = new THREE.DirectionalLight(0xfff6e8, 1.0);
    this.dirFillLight = new THREE.DirectionalLight(0xcfe8ff, 0.3);
    this.dirFillLight.castShadow = false;
    this.scene.add(this.hemiLight, this.dirKeyLight, this.dirFillLight);

    // 4. Statik Harita Sahnesi (AVM <= 14, Çöl <= 23, Liman <= 32 statik draw call)
    this.atlas = new TextureAtlas();
    const maxAniso =
      typeof this.renderer.capabilities?.getMaxAnisotropy === 'function'
        ? this.renderer.capabilities.getMaxAnisotropy()
        : 4;
    this.atlas.setMaxAnisotropy(maxAniso);
    this.mapScene = buildMapScene(this.mapDef.id, this.atlas, this.settings.visualStyle);
    this.scene.add(this.mapScene.group);
    if (this.mode === 'multiplayer' && this.mpMatchMode === 'capture_the_flag') {
      this.ensureCtfVisuals();
    }
    this.applyVisualConfig(false);

    // 5. 1P Viewmodel (asla gölge atmaz/almaz), Pooled Efektler & Dünya El Bombası Havuzu
    this.viewmodel = new ViewmodelController(this.atlas.getShotgunShellTexture());
    this.viewmodel.setReducedMotion(this.reducedMotion);
    this.viewmodel.setWeapon(options.initialWeaponId);
    this.viewmodel.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    this.camera.add(this.viewmodel.root);

    this.effects = new EffectsPool();
    this.scene.add(this.effects.group);

    for (let i = 0; i < WORLD_GRENADE_POOL_SIZE; i += 1) {
      const g = buildGrenadeMesh(true);
      g.group.scale.setScalar(1.45);
      g.group.visible = false;
      this.scene.add(g.group);
      this.worldGrenadePool.push(g);
    }

    // 6. Başlangıç fizik durumu
    const defaultSpawn =
      this.mode === 'poligon'
        ? POLIGON_SPAWN
        : (this.mapDef.spawnPoints[0] ?? POLIGON_SPAWN);
    this.yaw = defaultSpawn.yaw;
    this.poligonState = {
      x: defaultSpawn.x,
      y: defaultSpawn.y,
      z: defaultSpawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: defaultSpawn.yaw,
      pitch: 0,
      isCrouching: false,
      isGrounded: true,
      moveSpeedMultiplier: getSlotMoveSpeedMultiplier(this.poligonWeaponId, 'primary'),
      stamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: false,
      staminaRegenDelayRemaining: 0,
      isSprinting: false,
      isSliding: false,
      slideKind: 'none',
      slideRemainingSec: 0,
      slideCooldownRemaining: 0,
      slideDirX: 0,
      slideDirZ: 0,
      sprintSuppressRemaining: 0,
    };
    this.smoothBaseY = defaultSpawn.y;
    this.prevStepCameraGrounded = true;

    this.prediction = new LocalPredictionController(
      { ...this.poligonState },
      this.mapDef.colliders
    );

    if (this.mode === 'poligon') {
      const shadowsEnabled = this.isDynamicShadowsEnabled();
      for (let i = 0; i < POLIGON_TARGETS.length; i += 1) {
        const dummy = new PoligonDummy(POLIGON_TARGETS[i], this.atlas);
        dummy.setShadowsEnabled(shadowsEnabled);
        this.dummies.push(dummy);
        this.scene.add(dummy.root);
      }
    } else if (options.initialSnapshot) {
      this.handleSnapshot(options.initialSnapshot);
    }

    this.audio.setAudioMode(this.settings.audioMode);
    this.audio.setMapAmbience(this.mapDef.id);

    this.bindEvents();
    this.fpsWindowStartMs = performance.now();
    this.lastFrameMs = this.fpsWindowStartMs;
    this.pushHudTelemetry();
    this.rafId = window.requestAnimationFrame(this.frameLoop);
  }

  public getStaticMeshCount(): number {
    return this.mapScene.meshCount;
  }

  public getMapId(): MapId {
    return this.mapDef.id;
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas && !this.disposed) {
      this.renderMinimap(performance.now());
    }
  }

  public setCtfMarkerRefs(
    redEl: HTMLDivElement | null,
    blueEl: HTMLDivElement | null
  ): void {
    this.ctfMarkerEls.red = redEl;
    this.ctfMarkerEls.blue = blueEl;
  }

  private ensureCtfVisuals(): void {
    if (this.ctfVisuals || this.disposed) return;
    this.ctfVisuals = new CtfFlagVisuals(this.mapDef);
    this.scene.add(this.ctfVisuals.group);
  }

  public updateSettings(next: GameSettings): void {
    const prevQuality = this.settings.graphicsQuality;
    const prevVisualStyle = this.settings.visualStyle;
    this.settings = { ...next };
    this.audio.setVolume(next.volume, next.muted);
    this.audio.setAudioMode(next.audioMode);
    const qualityChanged = prevQuality !== next.graphicsQuality;
    const visualStyleChanged = prevVisualStyle !== next.visualStyle;
    if (qualityChanged) {
      this.applyGraphicsQuality();
    }
    if (visualStyleChanged || qualityChanged) {
      this.applyVisualConfig(visualStyleChanged);
    }
  }

  public setTouchMode(enabled: boolean): void {
    const prevTouchMode = this.touchMode;
    this.touchMode = enabled;
    this.crouchToggled = false;
    if (!enabled) {
      this.touchForward = 0;
      this.touchStrafe = 0;
      this.touchSprint = false;
      this.touchCrouch = false;
      this.touchJump = false;
      this.touchFiring = false;
      this.touchAdsHeld = false;
      this.slidePressQueued = false;
      this.semiAutoShotConsumed = false;
    } else if (this.pointerLocked) {
      this.exitPointerLock();
    }
    if (prevTouchMode !== enabled && this.isDynamicShadowsEnabled()) {
      this.applyVisualConfig(false);
    }
  }

  public setTouchMove(forward: number, strafe: number, sprint = false): void {
    this.touchForward = Math.max(-1, Math.min(1, forward));
    this.touchStrafe = Math.max(-1, Math.min(1, strafe));
    this.touchSprint = Boolean(sprint);
  }

  public triggerTouchSlide(): void {
    if (this.inputBlocked || this.deathFallActive || this.heliIntroActive) return;
    this.slidePressQueued = true;
  }

  public setTouchCrouch(crouching: boolean): void {
    this.touchCrouch = crouching;
  }

  public setTouchJump(jumping: boolean): void {
    this.touchJump = jumping;
  }

  public setTouchAds(held: boolean): void {
    if (this.heliIntroActive) {
      this.touchAdsHeld = false;
      return;
    }
    this.touchAdsHeld = held;
    if (held) {
      this.audio.unlock();
    }
  }

  public setTouchFiring(firing: boolean): void {
    if (this.heliIntroActive) {
      this.touchFiring = false;
      return;
    }
    this.touchFiring = firing;
    if (!firing) {
      this.semiAutoShotConsumed = false;
      return;
    }
    this.semiAutoShotConsumed = false;
    if (this.isControlActive() && !this.inputBlocked) {
      this.audio.unlock();
      this.tryPrimaryAction(performance.now());
    }
  }

  private getCurrentAdsSensScale(): number {
    const activeWeapon =
      this.mode === 'poligon' ? this.poligonWeaponId : this.mpLocalWeaponId;
    const activeSlot =
      this.mode === 'poligon'
        ? this.poligonActiveSlot
        : (this.getLocalNetPlayer()
            ? this.getEffectiveMpActiveSlot(this.getLocalNetPlayer()!)
            : this.mpLocalActiveSlot);
    if (activeSlot === 'primary' && activeWeapon === 'sniper') {
      return 1 + (SNIPER_ADS_SENSITIVITY_MULTIPLIER - 1) * this.adsBlend;
    }
    const effectiveZoom = 1 + (Math.max(1, this.currentActiveZoom) - 1) * this.adsBlend;
    return 1 / effectiveZoom;
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.touchMode || this.inputBlocked || this.deathFallActive) return;
    const sens =
      this.settings.mouseSensitivity * TOUCH_LOOK_RAD_PER_PX * this.getCurrentAdsSensScale();
    this.yaw = normalizeYaw(this.yaw - dx * sens);
    this.pitch = clampPitch(this.pitch - dy * sens);
    this.viewmodel.pushLookDelta(dx * 0.65, dy * 0.65);
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.crouchToggled = false;
      this.slidePressQueued = false;
      this.localFireSprintSuppressSec = 0;
      this.firingHeld = false;
      this.adsHeld = false;
      this.touchAdsHeld = false;
      this.adsBlend = 0;
      this.prevSniperScopeActive = false;
      this.viewmodel.setScopeHidden(false);
      this.touchFiring = false;
      this.semiAutoShotConsumed = false;
      this.touchForward = 0;
      this.touchStrafe = 0;
      this.touchSprint = false;
      this.touchJump = false;
    }
  }

  private isControlActive(): boolean {
    return this.touchMode || this.pointerLocked;
  }

  /**
   * TurboDuty benzeri ham fare için önce `unadjustedMovement: true` dener;
   * desteklemeyen tarayıcıda standart `requestPointerLock()` yedeğine düşer.
   */
  public requestPointerLock(): void {
    this.audio.unlock();
    if (this.touchMode) return;
    const canvas = this.renderer.domElement as HTMLCanvasElement & {
      requestPointerLock?: (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    if (document.pointerLockElement === canvas || !canvas.requestPointerLock) return;

    try {
      const maybePromise = canvas.requestPointerLock({ unadjustedMovement: true });
      if (maybePromise && typeof (maybePromise as Promise<void>).catch === 'function') {
        (maybePromise as Promise<void>).catch(() => {
          try {
            const fallback = canvas.requestPointerLock?.();
            if (fallback && typeof (fallback as Promise<void>).catch === 'function') {
              (fallback as Promise<void>).catch(() => {});
            }
          } catch {
            // Ignore fallback rejection
          }
        });
      }
    } catch {
      try {
        const fallback = canvas.requestPointerLock();
        if (fallback && typeof (fallback as Promise<void>).catch === 'function') {
          (fallback as Promise<void>).catch(() => {});
        }
      } catch {
        // Ignore pointer lock rejection
      }
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  /**
   * Poligon Antrenman'da 1/2/3: ana silahı seçip primary slota geçer,
   * ana silah + Tisaş M1911 (7/21) cephanesini yeniler; el bombasını yenilemez (#1, #2).
   */
  public setPoligonWeapon(weaponId: WeaponId): void {
    if (this.mode !== 'poligon') return;
    const cfg = WEAPONS[weaponId];
    this.poligonWeaponId = weaponId;
    this.poligonActiveSlot = 'primary';
    this.previousNonGrenadeSlot = 'primary';
    this.poligonAmmo = cfg.magazineSize;
    this.poligonReserveAmmo = cfg.reserveAmmo;
    this.poligonPistolAmmo = PISTOL_CONFIG.magazineSize;
    this.poligonPistolReserveAmmo = PISTOL_CONFIG.reserveAmmo;
    this.poligonIsReloading = false;
    this.poligonReloadRemSec = 0;
    this.semiAutoShotConsumed = false;
    this.poligonState.moveSpeedMultiplier = getSlotMoveSpeedMultiplier(weaponId, 'primary');
    this.viewmodel.setWeapon(weaponId);
    this.viewmodel.setActiveSlot('primary');
    this.viewmodel.setReloadState(false, 0);
    this.audio.cancelReload();
    this.audio.playEquipClick();
    this.pushHudTelemetry();
  }

  /**
   * Aktif ekipman slotunu değiştirir (`primary` | `pistol` | `knife` | `grenade`).
   * Şarjör doldurma iptal edilir; 180 ms silah çekiş animasyonu oynar; bıçak/bombada ADS kapanır.
   */
  public switchSlot(slot: EquipmentSlot): void {
    if (this.inputBlocked || this.deathFallActive || this.heliIntroActive) return;
    if (this.grenadeThrowAnimRemSec > 0 || this.isLocalHealing()) return;

    if (this.mode === 'poligon') {
      if (slot === 'grenade' && this.poligonGrenadeStock <= 0) {
        return;
      }
      if (this.poligonActiveSlot === slot) return;

      if (slot === 'grenade' && this.poligonActiveSlot !== 'grenade') {
        this.previousNonGrenadeSlot = this.poligonActiveSlot;
      } else if (slot !== 'grenade') {
        this.previousNonGrenadeSlot = slot;
      }

      this.poligonActiveSlot = slot;
      this.poligonIsReloading = false;
      this.poligonReloadRemSec = 0;
      this.semiAutoShotConsumed = false;
      this.poligonState.moveSpeedMultiplier = getSlotMoveSpeedMultiplier(
        this.poligonWeaponId,
        slot
      );
      if (slot !== 'primary' && slot !== 'pistol') {
        this.adsHeld = false;
        this.touchAdsHeld = false;
      }
      this.audio.cancelReload();
      this.audio.playEquipClick();
      this.viewmodel.setActiveSlot(slot);
      this.viewmodel.setReloadState(false, 0);
      this.pushHudTelemetry();
      return;
    }

    if (!isSlotAllowedInGameMode(this.mpGameMode, slot)) {
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    const availableGrenades = this.getEffectiveMpGrenades(localNet);
    if (slot === 'grenade' && availableGrenades <= 0) return;

    const currentSlot = this.getEffectiveMpActiveSlot(localNet);
    if (currentSlot === slot) return;

    if (slot === 'grenade' && currentSlot !== 'grenade') {
      this.previousNonGrenadeSlot = currentSlot;
    } else if (slot !== 'grenade') {
      this.previousNonGrenadeSlot = slot;
    }

    this.mpLocalActiveSlot = slot;
    this.mpSlotGraceUntilMs = performance.now() + 240;
    this.semiAutoShotConsumed = false;

    if (slot !== 'primary' && slot !== 'pistol') {
      this.adsHeld = false;
      this.touchAdsHeld = false;
    }
    this.audio.cancelReload();
    this.audio.playEquipClick();
    this.viewmodel.setActiveSlot(slot);
    this.viewmodel.setReloadState(false, 0);
    this.callbacks.onSendSwitchSlot?.(slot);
    this.pushHudTelemetry();
  }

  private triggerGrenadeToggle(): void {
    if (
      this.inputBlocked ||
      this.deathFallActive ||
      this.heliIntroActive ||
      this.grenadeThrowAnimRemSec > 0 ||
      this.isLocalHealing()
    ) {
      return;
    }

    if (this.mode === 'poligon') {
      const res = resolveGrenadeToggleSlot(
        this.poligonActiveSlot,
        this.previousNonGrenadeSlot,
        this.poligonGrenadeStock,
        'standard'
      );
      this.previousNonGrenadeSlot = res.nextPreviousSlot;
      if (res.nextSlot) {
        this.switchSlot(res.nextSlot);
      }
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    const currentSlot = this.getEffectiveMpActiveSlot(localNet);
    const availableGrenades = this.getEffectiveMpGrenades(localNet);
    const res = resolveGrenadeToggleSlot(
      currentSlot,
      this.previousNonGrenadeSlot,
      availableGrenades,
      this.mpGameMode
    );
    this.previousNonGrenadeSlot = res.nextPreviousSlot;
    if (res.nextSlot) {
      this.switchSlot(res.nextSlot);
    }
  }

  private getEffectiveMpActiveSlot(localNet: PlayerNetState): EquipmentSlot {
    if (performance.now() < this.mpSlotGraceUntilMs) {
      return this.mpLocalActiveSlot;
    }
    return localNet.activeSlot ?? 'primary';
  }

  private getEffectiveMpGrenades(localNet: PlayerNetState): number {
    if (performance.now() < this.mpGrenadeThrowLockUntilMs) {
      return 0;
    }
    return typeof localNet.grenades === 'number' ? localNet.grenades : 0;
  }

  private isLocalHealing(): boolean {
    if (this.mode === 'poligon') {
      return this.poligonIsHealing;
    }
    if (this.mpLocalHealActive) return true;
    const localNet = this.getLocalNetPlayer();
    return Boolean(localNet?.isHealing);
  }

  private cancelLocalMpHeal(): void {
    this.mpLocalHealActive = false;
    this.mpLocalHealElapsedSec = 0;
    this.mpHealGraceUntilMs = 0;
    this.viewmodel.setHealState(false, 0);
    this.pushHudTelemetry();
  }

  private triggerHealCompleteFeedback(amount: number): void {
    this.audio.playHealComplete();
    this.healCornerActive = true;
    this.healCornerElapsedSec = 0;
    this.healCornerOpacity = 0;
    if (amount > 0) {
      this.healToastSeq += 1;
      this.healToastAmount = Math.round(amount);
    }
  }

  /**
   * v0.7 Her doğuşta tek seferlik Can Yenileme İğnesi (E / tablet İğne, +50 HP, 600 ms).
   * Poligon'da can 100 olsa da animasyon + ses + 2.0 sn yenileme tam test edilir.
   * Çok oyunculuda yalnızca healCharges > 0 && hp < 100 && !isHealing iken tetiklenir.
   */
  public triggerHeal(): void {
    if (this.inputBlocked || this.deathFallActive || this.heliIntroActive) return;
    if (this.grenadeThrowAnimRemSec > 0) return;

    if (this.mode === 'poligon') {
      if (this.poligonHealCharges <= 0 || this.poligonIsHealing) return;
      this.poligonHealCharges = 0;
      this.poligonIsHealing = true;
      this.poligonHealElapsedSec = 0;
      this.poligonHealResetRemSec = 0;
      this.poligonIsReloading = false;
      this.poligonReloadRemSec = 0;
      this.adsHeld = false;
      this.touchAdsHeld = false;
      this.firingHeld = false;
      this.touchFiring = false;
      this.audio.cancelReload();
      this.audio.unlock();
      this.audio.playHealInjectStart();
      this.viewmodel.setReloadState(false, 0);
      this.viewmodel.setHealState(true, 0);
      this.pushHudTelemetry();
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    if (this.mpLocalHealActive || localNet.isHealing) return;
    const charges = typeof localNet.healCharges === 'number' ? localNet.healCharges : 0;
    if (charges <= 0 || localNet.hp >= PLAYER_PHYSICS.maxHp) return;

    this.mpLocalHealActive = true;
    this.mpLocalHealElapsedSec = 0;
    this.mpHealGraceUntilMs = performance.now() + 300;
    this.mpHealStartSoundAtMs = performance.now();
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.firingHeld = false;
    this.touchFiring = false;
    this.audio.cancelReload();
    this.audio.unlock();
    this.audio.playHealInjectStart();
    this.viewmodel.setReloadState(false, 0);
    this.viewmodel.setHealState(true, 0);
    this.callbacks.onSendHeal?.((ok) => {
      if (!ok && !this.disposed) {
        this.cancelLocalMpHeal();
      }
    });
    this.pushHudTelemetry();
  }

  /** Sunucudan gelen Can Yenileme İğnesi başlangıç/tamamlanma olayı */
  public handleHealEvent(event: MatchHealEvent): void {
    if (this.disposed) return;
    const isSelf = event.playerId === this.localPlayerId;
    if (!isSelf) return;

    if (event.phase === 'start') {
      if (!this.mpLocalHealActive) {
        this.mpLocalHealActive = true;
        this.mpLocalHealElapsedSec = 0;
        this.adsHeld = false;
        this.touchAdsHeld = false;
        this.audio.cancelReload();
        this.viewmodel.setReloadState(false, 0);
        this.viewmodel.setHealState(true, 0);
      }
      if (performance.now() - this.mpHealStartSoundAtMs > 300) {
        this.mpHealStartSoundAtMs = performance.now();
        this.audio.playHealInjectStart();
      }
      this.pushHudTelemetry();
      return;
    }

    if (event.phase === 'complete') {
      this.mpLocalHealActive = false;
      this.mpLocalHealElapsedSec = 0;
      this.mpHealGraceUntilMs = 0;
      this.viewmodel.setHealState(false, 0);
      this.triggerHealCompleteFeedback(
        event.healAmount ?? HEAL_INJECTOR_CONFIG.healAmount
      );
      this.pushHudTelemetry();
    }
  }

  private startLocalDeathFall(attackerX?: number, attackerZ?: number): void {
    if (this.deathFallActive || this.deathFallCompleted) return;
    const renderPos = this.prediction.getRenderPosition();
    this.deathFallPosX = renderPos.x;
    this.deathFallPosY = renderPos.y;
    this.deathFallPosZ = renderPos.z;
    this.deathFallYaw = this.yaw;
    this.deathFallStartEyeY = this.smoothEyeHeight;
    this.deathFallStartPitch = this.pitch;

    if (typeof attackerX === 'number' && typeof attackerZ === 'number') {
      const dx = attackerX - renderPos.x;
      const dz = attackerZ - renderPos.z;
      const rightDot = dx * Math.cos(this.yaw) + dz * -Math.sin(this.yaw);
      this.deathFallSide = rightDot >= 0 ? -1 : 1;
    } else {
      this.deathFallSide = Math.random() < 0.5 ? 1 : -1;
    }

    this.deathFallActive = true;
    this.deathFallCompleted = false;
    this.deathFallStartedAtMs = performance.now();
    this.deathFallElapsedSec = 0;
    this.deathFallProgress = 0;
    this.deathFallVignetteOpacity = 0;
    this.deathFallSoundPlayed = false;

    this.firingHeld = false;
    this.touchFiring = false;
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.crouchToggled = false;
    this.slidePressQueued = false;
    this.localFireSprintSuppressSec = 0;
    this.smoothSlideRoll = 0;
    if (this.prevLocalSliding) {
      this.prevLocalSliding = false;
      this.audio.stopSlide('local', true);
    }
    this.semiAutoShotConsumed = false;
    this.mpLocalHealActive = false;
    this.mpLocalHealElapsedSec = 0;
    this.mpHealGraceUntilMs = 0;
    this.audio.cancelReload();
    this.viewmodel.setReloadState(false, 0);
    this.viewmodel.setHealState(false, 0);
    this.viewmodel.setDeathFallDrop(0, 0, true);
    this.viewmodel.setVisible(true);
    this.pushHudTelemetry();
  }

  private resetWalkCameraState(): void {
    this.camBobOffsetX = 0;
    this.camBobOffsetY = 0;
    this.camBobRoll = 0;
    this.camBobPitch = 0;
    this.cameraLandingDip = 0;
    this.cameraWasGrounded = true;
    this.cameraPeakFallSpeed = 0;
  }

  private resetLocalDeathFall(): void {
    this.deathFallActive = false;
    this.deathFallCompleted = false;
    this.deathFallElapsedSec = 0;
    this.deathFallProgress = 0;
    this.deathFallVignetteOpacity = 0;
    this.deathFallSoundPlayed = false;
    this.smoothBaseY = null;
    this.prevStepCameraGrounded = true;
    this.resetWalkCameraState();
    this.viewmodel.setDeathFallDrop(0, 0, true);
  }

  /** Sunucu 30 Hz anlık görüntüsünü uygular */
  public handleSnapshot(snapshot: MatchSnapshot): void {
    if (this.mode !== 'multiplayer' || this.disposed) return;

    this.latestSnapshot = snapshot;
    if (snapshot.matchMode) {
      this.mpMatchMode = snapshot.matchMode;
      if (snapshot.matchMode === 'capture_the_flag') {
        this.ensureCtfVisuals();
      }
    }
    if (snapshot.gameMode) {
      this.mpGameMode = snapshot.gameMode;
    }
    // Düşman taşıyıcı 2 sn ping güncellemesinde hafif sonar tıkı
    if (snapshot.ctf && this.localTeam !== null) {
      const ownFlag =
        this.localTeam === 'red' ? snapshot.ctf.redFlag : snapshot.ctf.blueFlag;
      if (
        ownFlag.status === 'carried' &&
        typeof ownFlag.carrierPingAtMs === 'number' &&
        ownFlag.carrierPingAtMs > this.lastEnemyCarrierPingAtMs
      ) {
        if (this.lastEnemyCarrierPingAtMs > 0) {
          this.audio.playCtfCarrierPing();
        }
        this.lastEnemyCarrierPingAtMs = ownFlag.carrierPingAtMs;
      } else if (ownFlag.status !== 'carried') {
        this.lastEnemyCarrierPingAtMs = 0;
      }
    }
    this.interpolator.pushSnapshot(snapshot.serverTimeMs, snapshot.players);
    this.syncRemoteGrenadesFromSnapshot(snapshot.grenades ?? []);

    const localNet = snapshot.players.find((p) => p.id === this.localPlayerId) ?? null;
    const prevIntroActive = this.heliIntroActive;
    this.syncHeliIntroFromSnapshot(snapshot, localNet);

    if (!localNet) {
      this.localTeam = null;
      this.enemyShotPings.clear();
      this.crouchToggled = false;
      this.mpLocalHealActive = false;
      this.mpLocalHealElapsedSec = 0;
      this.mpHealGraceUntilMs = 0;
      this.prevMpHealAlive = false;
      this.prevMpHealCharges = 0;
      this.prevMpHealRechargeMs = 0;
      this.viewmodel.setHealState(false, 0);
      this.resetLocalDeathFall();
      this.viewmodel.setVisible(false);
    } else {
      this.localTeam = localNet.team;
      const netOpId: OperatorId = localNet.operatorId ?? this.localOperatorId;
      if (this.localOperatorId !== netOpId) {
        this.localOperatorId = netOpId;
      }

      const wasInitialized = this.prediction.isInitialized();
      const prevAlive = wasInitialized && this.prevLocalAliveFlag;
      const nowAlive = localNet.isAlive && !localNet.awaitingDeploy;
      this.prevLocalAliveFlag = nowAlive;

      // v1.9.1: Can İğnesi 30 sn dolum parlaması yalnızca canlıyken 0 -> 1 geçişinde tetiklenir (respawn'da artmaz)
      const nextHealCharges =
        typeof localNet.healCharges === 'number' ? localNet.healCharges : 0;
      const nextHealRechargeMs =
        typeof localNet.healRechargeRemainingMs === 'number'
          ? localNet.healRechargeRemainingMs
          : 0;
      if (
        nowAlive &&
        this.prevMpHealAlive &&
        this.prevMpHealCharges === 0 &&
        nextHealCharges > 0 &&
        this.prevMpHealRechargeMs > 0
      ) {
        this.healReadyFlashSeq += 1;
      }
      this.prevMpHealCharges = nextHealCharges;
      this.prevMpHealRechargeMs = nextHealRechargeMs;
      this.prevMpHealAlive = nowAlive;

      if (this.mpLocalWeaponId !== localNet.weaponId) {
        this.audio.cancelReload();
      }
      this.mpLocalWeaponId = localNet.weaponId;
      this.viewmodel.setWeapon(localNet.weaponId);

      if (!nowAlive) {
        // Canlıdan ölüme geçişte (awaitingDeploy değilse) 0.75 sn 1P yere düşme animasyonu başlat
        if (prevAlive && !localNet.awaitingDeploy) {
          this.startLocalDeathFall();
        } else if (localNet.awaitingDeploy) {
          this.resetLocalDeathFall();
        }

        this.mpLocalActiveSlot = 'primary';
        this.previousNonGrenadeSlot = 'primary';
        this.mpSlotGraceUntilMs = 0;
        this.mpGrenadeThrowLockUntilMs = 0;
        this.mpLocalHealActive = false;
        this.mpLocalHealElapsedSec = 0;
        this.mpHealGraceUntilMs = 0;
        this.crouchToggled = false;
        this.slidePressQueued = false;
        this.localFireSprintSuppressSec = 0;
        this.smoothSlideRoll = 0;
        if (this.prevLocalSliding) {
          this.prevLocalSliding = false;
          this.audio.stopSlide('local', true);
        }
        this.grenadeThrowAnimRemSec = 0;
        this.adsHeld = false;
        this.touchAdsHeld = false;
        this.semiAutoShotConsumed = false;
        this.viewmodel.setHealState(false, 0);
        this.prediction.reset({
          x: localNet.x,
          y: localNet.y,
          z: localNet.z,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: localNet.yaw,
          pitch: 0,
          isCrouching: false,
          isGrounded: true,
          moveSpeedMultiplier: getSlotMoveSpeedMultiplier(localNet.weaponId, 'primary'),
          stamina: PLAYER_PHYSICS.maxStamina,
          sprintExhausted: false,
          staminaRegenDelayRemaining: 0,
          isSprinting: false,
          isSliding: false,
          slideKind: 'none',
          slideRemainingSec: 0,
          slideCooldownRemaining: 0,
          slideDirX: 0,
          slideDirZ: 0,
          sprintSuppressRemaining: 0,
        });
        if (localNet.awaitingDeploy) {
          this.yaw = localNet.yaw;
          this.pitch = 0;
        }
        this.firingHeld = false;
        this.touchFiring = false;
        this.prevSpawnProtected = false;
        if (this.prevIsReloading) {
          this.audio.cancelReload();
        }
        this.prevIsReloading = false;
        if (!this.deathFallActive) {
          this.viewmodel.setActiveSlot('primary');
          this.viewmodel.setVisible(false);
        }
      } else {
        const justExitedIntro = prevIntroActive && !this.heliIntroActive;
        if (!wasInitialized || !prevAlive) {
          this.resetLocalDeathFall();
          this.crouchToggled = false;
          this.slidePressQueued = false;
          this.localFireSprintSuppressSec = 0;
          this.smoothSlideRoll = 0;
          this.prevLocalSliding = false;
          this.previousNonGrenadeSlot = 'primary';
          this.mpLocalHealActive = false;
          this.mpLocalHealElapsedSec = 0;
          this.mpHealGraceUntilMs = 0;
          this.viewmodel.setHealState(false, 0);
          if (!this.heliIntroActive || !wasInitialized) {
            this.yaw = localNet.yaw;
            this.pitch = 0;
          }
          this.smoothEyeHeight = getPlayerEyeHeight(
            localNet.isCrouching,
            Boolean(localNet.isSliding)
          );
          this.smoothBaseY = localNet.y;
          this.prevStepCameraGrounded = localNet.isGrounded;
          this.mpLocalActiveSlot = localNet.activeSlot ?? 'primary';
          this.mpSlotGraceUntilMs = 0;
          this.mpGrenadeThrowLockUntilMs = 0;
          this.grenadeThrowAnimRemSec = 0;
          this.prediction.reset({
            x: localNet.x,
            y: localNet.y,
            z: localNet.z,
            vx: localNet.vx,
            vy: localNet.vy,
            vz: localNet.vz,
            yaw: this.yaw,
            pitch: this.pitch,
            isCrouching: localNet.isCrouching,
            isGrounded: localNet.isGrounded,
            moveSpeedMultiplier: getSlotMoveSpeedMultiplier(
              localNet.weaponId,
              this.mpLocalActiveSlot,
              Boolean(localNet.carryingFlag)
            ),
            stamina: localNet.stamina ?? PLAYER_PHYSICS.maxStamina,
            sprintExhausted: Boolean(localNet.sprintExhausted),
            staminaRegenDelayRemaining: localNet.staminaRegenDelayRemaining ?? 0,
            isSprinting: Boolean(localNet.isSprinting),
            isSliding: Boolean(localNet.isSliding),
            slideKind: localNet.slideKind ?? 'none',
            slideRemainingSec: localNet.slideRemainingSec ?? 0,
            slideCooldownRemaining: localNet.slideCooldownRemaining ?? 0,
            slideDirX: localNet.slideDirX ?? 0,
            slideDirZ: localNet.slideDirZ ?? 0,
            sprintSuppressRemaining: localNet.sprintSuppressRemaining ?? 0,
          });
        } else if (justExitedIntro) {
          // Çatışma anı: oyuncuyu zemin slotuna oturt ama kamera açısını (this.yaw / this.pitch) KORU
          this.smoothEyeHeight = getPlayerEyeHeight(localNet.isCrouching, false);
          this.smoothBaseY = localNet.y;
          this.prevStepCameraGrounded = true;
          this.mpLocalActiveSlot = localNet.activeSlot ?? 'primary';
          this.mpSlotGraceUntilMs = 0;
          this.prediction.reset({
            x: localNet.x,
            y: localNet.y,
            z: localNet.z,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: this.yaw,
            pitch: this.pitch,
            isCrouching: false,
            isGrounded: true,
            moveSpeedMultiplier: getSlotMoveSpeedMultiplier(
              localNet.weaponId,
              this.mpLocalActiveSlot,
              Boolean(localNet.carryingFlag)
            ),
            stamina: localNet.stamina ?? PLAYER_PHYSICS.maxStamina,
            sprintExhausted: false,
            staminaRegenDelayRemaining: 0,
            isSprinting: false,
            isSliding: false,
            slideKind: 'none',
            slideRemainingSec: 0,
            slideCooldownRemaining: 0,
            slideDirX: 0,
            slideDirZ: 0,
            sprintSuppressRemaining: 0,
          });
        } else if (!this.heliIntroActive) {
          if (performance.now() >= this.mpSlotGraceUntilMs) {
            this.mpLocalActiveSlot = localNet.activeSlot ?? 'primary';
          }
          this.prediction.reconcile(localNet);
        }

        const effectiveSlot = this.getEffectiveMpActiveSlot(localNet);
        this.viewmodel.setActiveSlot(effectiveSlot);
        this.viewmodel.setVisible(true);

        if (this.prevSpawnProtected && !localNet.spawnProtected) {
          this.audio.playShieldDrop();
        }
        this.prevSpawnProtected = localNet.spawnProtected;

        // Sunucu reload başlangıcı: yerel 0 ms ses zaten başlamadıysa çal
        if (!this.prevIsReloading && localNet.isReloading) {
          const isPistolSlot = effectiveSlot === 'pistol';
          const firearmId: FirearmId = isPistolSlot ? 'pistol' : localNet.weaponId;
          const curAmmo = isPistolSlot
            ? (localNet.pistolAmmo ?? PISTOL_CONFIG.magazineSize)
            : localNet.ammo;
          const curRes = isPistolSlot
            ? (localNet.pistolReserveAmmo ?? PISTOL_CONFIG.reserveAmmo)
            : localNet.reserveAmmo;
          const shellCount = computeReloadShellCount(firearmId, curAmmo, curRes);
          this.viewmodel.setReloadShellCount(shellCount);
          this.lastReloadTotalMs = Math.max(
            200,
            getFirearmConfig(firearmId).reloadSeconds * 1000
          );
          if (performance.now() - this.localReloadAudioAtMs > 450) {
            this.audio.playReload(firearmId, shellCount);
          }
        } else if (this.prevIsReloading && !localNet.isReloading) {
          if (performance.now() - this.localReloadAudioAtMs > 250) {
            this.audio.cancelReload();
          }
        }
        this.prevIsReloading = localNet.isReloading;
      }
    }

    // Diğer oyuncuların 3D karakter riglerini ve 3P aktif ekipmanını senkronize et
    const activeIds = new Set<string>();
    for (let i = 0; i < snapshot.players.length; i += 1) {
      const p = snapshot.players[i];
      if (p.id === this.localPlayerId) continue;
      activeIds.add(p.id);

      const isTeammate = this.localTeam !== null && p.team === this.localTeam;
      const remoteOpId: OperatorId = p.operatorId ?? DEFAULT_OPERATOR_ID;
      let rig = this.remoteRigs.get(p.id);
      if (
        !rig ||
        rig.team !== p.team ||
        rig.isTeammate !== isTeammate ||
        rig.operatorId !== remoteOpId
      ) {
        if (rig) {
          this.scene.remove(rig.root);
          rig.dispose();
        }
        rig = new CharacterRig(
          this.atlas,
          p.team,
          p.nickname,
          isTeammate,
          Boolean(p.isBot),
          remoteOpId,
          this.settings.visualStyle,
          this.isDynamicShadowsEnabled()
        );
        this.remoteRigs.set(p.id, rig);
        this.scene.add(rig.root);
      }
      rig.setEquipment(p.weaponId, p.activeSlot ?? 'primary');
      rig.setCarriedFlag(p.isAlive && !p.awaitingDeploy ? (p.carryingFlag ?? null) : null);
      this.remoteMoveMults.set(
        p.id,
        getSlotMoveSpeedMultiplier(
          p.weaponId,
          p.activeSlot ?? 'primary',
          Boolean(p.carryingFlag)
        )
      );
    }

    for (const [id, rig] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.remoteRigs.delete(id);
        this.remoteStepDistances.delete(id);
        this.remoteSlidingStates.delete(id);
        this.remoteMoveMults.delete(id);
        this.audio.stopSlide(id, false);
      }
    }

    // Ölen veya odadan çıkan düşmanların aktif radar ateş pinlerini anında temizle
    const snapshotIds = new Set<string>();
    for (let i = 0; i < snapshot.players.length; i += 1) {
      const p = snapshot.players[i];
      snapshotIds.add(p.id);
      if (!p.isAlive || p.awaitingDeploy) {
        this.enemyShotPings.delete(p.id);
      }
    }
    for (const id of this.enemyShotPings.keys()) {
      if (!snapshotIds.has(id)) {
        this.enemyShotPings.delete(id);
      }
    }

    this.pushHudTelemetry();
  }

  private syncHeliIntroFromSnapshot(
    snapshot: MatchSnapshot,
    localNet: PlayerNetState | null
  ): void {
    if (!hasHeliIntro(this.mapDef.id)) return;

    const remainingMs =
      typeof snapshot.introRemainingMs === 'number' ? snapshot.introRemainingMs : 0;
    const totalMs =
      typeof snapshot.introTotalMs === 'number' && snapshot.introTotalMs > 0
        ? snapshot.introTotalMs
        : PORT_HELI_INTRO_CONFIG.durationMs;

    if (remainingMs > 0) {
      const serverElapsedSec = Math.max(0, (totalMs - remainingMs) / 1000);
      this.heliActiveSlotsRed.length = 0;
      this.heliActiveSlotsBlue.length = 0;
      for (let i = 0; i < snapshot.players.length; i += 1) {
        const p = snapshot.players[i];
        if (!p.isAlive || p.awaitingDeploy) continue;
        if (typeof p.introSlotIndex === 'number') {
          if (p.team === 'red') this.heliActiveSlotsRed.push(p.introSlotIndex);
          else this.heliActiveSlotsBlue.push(p.introSlotIndex);
        }
      }

      if (localNet && typeof localNet.introSlotIndex === 'number') {
        this.heliIntroSlotIndex = localNet.introSlotIndex;
      }

      if (!this.heliIntroStarted) {
        this.heliIntroStarted = true;
        this.heliIntroActive = true;
        this.heliIntroExfilRunning = true;
        this.heliIntroTotalMs = totalMs;
        this.heliIntroElapsedSec = serverElapsedSec;
        this.heliIntroRemainingMs = remainingMs;

        if (!this.heliIntroScene) {
          this.heliIntroScene = new HeliIntroScene(this.mapDef.id);
          this.scene.add(this.heliIntroScene.group);
        }

        // Girdi kilidi (bakış serbest, hareket/ateş/ADS sıfır)
        this.firingHeld = false;
        this.touchFiring = false;
        this.adsHeld = false;
        this.touchAdsHeld = false;
        this.crouchToggled = false;
        if (serverElapsedSec < PORT_HELI_INTRO_CONFIG.descentEndSec) {
          this.viewmodel.setIntroRaiseProgress(0);
        }

        // Ses & müzik başlangıcı (geç katılımda geçmiş tetikleyicileri atla)
        if (serverElapsedSec < PORT_HELI_INTRO_CONFIG.descentEndSec) {
          this.audio.setIntroMusicActive(true);
        }
        if (serverElapsedSec >= PORT_HELI_INTRO_CONFIG.doorOpenStartSec) {
          this.heliDoorOpenPlayed = true;
        }
        if (serverElapsedSec >= PORT_HELI_INTRO_CONFIG.approachEndSec) {
          this.heliRopeDeployPlayed = true;
        }
        if (
          serverElapsedSec >= PORT_HELI_INTRO_CONFIG.stepOutEndSec &&
          serverElapsedSec < PORT_HELI_INTRO_CONFIG.descentEndSec
        ) {
          this.heliRopeSlideStarted = true;
          this.audio.startHeliRopeSlide();
        }
        if (serverElapsedSec >= PORT_HELI_INTRO_CONFIG.descentEndSec) {
          this.heliRopeSlideStarted = true;
          this.heliLocalLanded = true;
          this.heliTouchdownHandled = true;
        }
        if (serverElapsedSec >= 12.0) {
          this.heliEquipClickPlayed = true;
        }

        const myTeam: TeamId = localNet?.team ?? this.localTeam ?? 'red';
        const heliPos = this.heliIntroScene.getHelicopterPosition(
          myTeam,
          serverElapsedSec
        );
        this.audio.startHeliRotorLoop(heliPos);
      } else {
        this.heliIntroTotalMs = totalMs;
        const drift = serverElapsedSec - this.heliIntroElapsedSec;
        if (Math.abs(drift) > 0.25) {
          this.heliIntroElapsedSec = serverElapsedSec;
        } else if (Math.abs(drift) > 0.03) {
          this.heliIntroElapsedSec += drift * 0.25;
        }
        this.heliIntroRemainingMs = Math.max(
          0,
          totalMs - this.heliIntroElapsedSec * 1000
        );
      }

      const myTeam: TeamId = localNet?.team ?? this.localTeam ?? 'red';
      this.heliIntroPhase = evaluateHeliIntroPose(
        myTeam,
        this.heliIntroSlotIndex,
        this.heliIntroElapsedSec,
        this.mapDef.id
      ).phase;
      return;
    }

    if (this.heliIntroActive) {
      this.heliIntroActive = false;
      this.heliIntroRemainingMs = 0;
      this.heliIntroPhase = 'done';
      this.heliIntroElapsedSec = Math.max(
        this.heliIntroElapsedSec,
        PORT_HELI_INTRO_CONFIG.durationSec
      );
      this.audio.stopHeliRopeSlide();
      this.audio.setIntroMusicActive(false);
      this.viewmodel.setIntroRaiseProgress(null);
      this.viewmodel.setVisible(true);
    }
  }

  private disposeHeliIntroScene(): void {
    if (this.heliIntroScene) {
      this.scene.remove(this.heliIntroScene.group);
      this.heliIntroScene.dispose();
      this.heliIntroScene = null;
    }
    if (this.ctfVisuals) {
      this.scene.remove(this.ctfVisuals.group);
      this.ctfVisuals.dispose();
      this.ctfVisuals = null;
    }
    this.heliIntroExfilRunning = false;
    this.audio.stopHeliRotorLoop(false);
    this.audio.stopHeliRopeSlide(false);
  }

  private syncRemoteGrenadesFromSnapshot(grenades: readonly GrenadeNetState[]): void {
    const seen = new Set<string>();
    for (let i = 0; i < grenades.length; i += 1) {
      const g = grenades[i];
      seen.add(g.id);
      const prev = this.remoteGrenades.get(g.id);
      if (!prev) {
        this.remoteGrenades.set(g.id, {
          x: g.x,
          y: g.y,
          z: g.z,
          vx: g.vx,
          vy: g.vy,
          vz: g.vz,
          fuseRemainingMs: g.fuseRemainingMs,
          bounceSoundCooldownSec: 0,
        });
        if (g.ownerId !== this.localPlayerId) {
          const dist = Math.hypot(
            g.x - this.camera.position.x,
            g.y - this.camera.position.y,
            g.z - this.camera.position.z
          );
          const atten = Math.max(0.1, 1 - dist / 28);
          this.audio.playGrenadeThrow(atten * 0.75, {
            position: { x: g.x, y: g.y, z: g.z },
            maxDistance: 28,
          });
        }
      } else {
        const bouncedY = prev.vy < -1.1 && g.vy > 0.35;
        const bouncedX = Math.abs(prev.vx) > 1.8 && Math.sign(prev.vx) !== Math.sign(g.vx);
        const bouncedZ = Math.abs(prev.vz) > 1.8 && Math.sign(prev.vz) !== Math.sign(g.vz);
        if ((bouncedY || bouncedX || bouncedZ) && prev.bounceSoundCooldownSec <= 0) {
          const dist = Math.hypot(
            g.x - this.camera.position.x,
            g.y - this.camera.position.y,
            g.z - this.camera.position.z
          );
          const impactSpeed = Math.hypot(prev.vx, prev.vy, prev.vz);
          const bouncePos: Vec3 = { x: g.x, y: g.y, z: g.z };
          this.audio.playGrenadeBounce(dist, impactSpeed, {
            position: bouncePos,
            surface: resolveImpactSurface(bouncePos, this.mapDef),
            maxDistance: 26,
          });
          prev.bounceSoundCooldownSec = 0.14;
        }
        prev.x = g.x;
        prev.y = g.y;
        prev.z = g.z;
        prev.vx = g.vx;
        prev.vy = g.vy;
        prev.vz = g.vz;
        prev.fuseRemainingMs = g.fuseRemainingMs;
      }
    }

    for (const id of this.remoteGrenades.keys()) {
      if (!seen.has(id)) {
        this.remoteGrenades.delete(id);
      }
    }
  }

  /**
   * Sunucudan gelen atış olayı (yerel oyuncu için ses dedupe, ana silah + Tisaş M1911).
   */
  public handleShotEvent(event: MatchShotEvent): void {
    if (this.disposed) return;

    const isSelf = event.shooterId === this.localPlayerId;
    let tracerStart: Vec3 = event.origin;

    if (isSelf) {
      this.viewmodel.getMuzzleWorldPosition(this.tmpMuzzle);
      tracerStart = {
        x: this.tmpMuzzle.x,
        y: this.tmpMuzzle.y,
        z: this.tmpMuzzle.z,
      };
    } else {
      const rig = this.remoteRigs.get(event.shooterId);
      if (rig) {
        rig.triggerMuzzleFlash();
      }
      const dist = Math.hypot(
        event.origin.x - this.camera.position.x,
        event.origin.y - this.camera.position.y,
        event.origin.z - this.camera.position.z
      );
      const attenuation = Math.max(0.1, 1 - dist / 46);
      this.audio.playShot(event.weaponId, attenuation * 0.78, {
        position: event.origin,
        maxDistance: 58,
      });

      // v0.9.1 Taktik Mini Harita: düşman ateşli silahla ateş ettiğinde son konumunu 2.5 sn göster
      if (this.localTeam !== null) {
        let shooterTeam: TeamId | null = null;
        let shooterAlive = true;
        if (this.latestSnapshot) {
          for (let i = 0; i < this.latestSnapshot.players.length; i += 1) {
            const p = this.latestSnapshot.players[i];
            if (p.id === event.shooterId) {
              shooterTeam = p.team;
              shooterAlive = p.isAlive && !p.awaitingDeploy;
              break;
            }
          }
        }
        if (shooterTeam === null && rig) {
          shooterTeam = rig.team;
        }
        if (shooterTeam !== null && shooterTeam !== this.localTeam && shooterAlive) {
          this.enemyShotPings.set(event.shooterId, {
            x: event.origin.x,
            z: event.origin.z,
            team: shooterTeam,
            atMs: performance.now(),
          });
        }
      }
    }

    let closestRemoteWallDist = Infinity;
    let closestRemoteWallPoint: Vec3 | null = null;

    for (let i = 0; i < event.hits.length; i += 1) {
      const hit = event.hits[i];
      this.effects.spawnTracer(tracerStart, hit.endPoint, event.weaponId);
      if (hit.hitPlayerId) {
        this.effects.spawnSparks(hit.endPoint, 'hit');
        const hitRig = this.remoteRigs.get(hit.hitPlayerId);
        if (hitRig) {
          hitRig.triggerHitFlash();
        }
      } else if (hit.hitWall) {
        this.effects.spawnSparks(hit.endPoint, 'wall');
        if (!isSelf) {
          const wallDist = Math.hypot(
            hit.endPoint.x - this.camera.position.x,
            hit.endPoint.y - this.camera.position.y,
            hit.endPoint.z - this.camera.position.z
          );
          if (wallDist < closestRemoteWallDist) {
            closestRemoteWallDist = wallDist;
            closestRemoteWallPoint = hit.endPoint;
          }
        }
      }
    }

    if (!isSelf && closestRemoteWallPoint && closestRemoteWallDist < 28) {
      this.audio.playWallImpact(closestRemoteWallDist, {
        position: closestRemoteWallPoint,
        surface: resolveImpactSurface(closestRemoteWallPoint, this.mapDef),
        maxDistance: 30,
      });
    }
  }

  /** Sunucudan gelen 3P Taktik Bıçak savurma olayı */
  public handleMeleeEvent(event: MatchMeleeEvent): void {
    if (this.disposed) return;

    const isSelf = event.attackerId === this.localPlayerId;
    if (!isSelf) {
      const rig = this.remoteRigs.get(event.attackerId);
      if (rig) {
        rig.triggerMeleeSwing();
      }
      const dist = Math.hypot(
        event.origin.x - this.camera.position.x,
        event.origin.y - this.camera.position.y,
        event.origin.z - this.camera.position.z
      );
      const attenuation = Math.max(0.08, 1 - dist / 18);
      this.audio.playMeleeSwing(attenuation * 0.85, {
        position: event.origin,
        maxDistance: 18,
      });
    }

    if (event.hitPlayerId) {
      const hitRig = this.remoteRigs.get(event.hitPlayerId);
      if (hitRig) {
        hitRig.triggerHitFlash();
        this.effects.spawnSparks(
          {
            x: hitRig.root.position.x,
            y: hitRig.root.position.y + 1.1,
            z: hitRig.root.position.z,
          },
          'hit'
        );
      }
    }
  }

  /** Sunucudan gelen El Bombası patlama olayı */
  public handleGrenadeExplode(event: MatchGrenadeExplodeEvent): void {
    if (this.disposed) return;
    this.remoteGrenades.delete(event.id);
    this.triggerExplosionVisualsAndAudio(event.position);
  }

  private triggerExplosionVisualsAndAudio(position: Vec3): void {
    this.effects.spawnExplosion(position);
    this.grenadeRadarPings.push({
      x: position.x,
      z: position.z,
      atMs: performance.now(),
    });
    if (this.grenadeRadarPings.length > 12) {
      this.grenadeRadarPings.shift();
    }
    const dist = Math.hypot(
      position.x - this.camera.position.x,
      position.y - this.camera.position.y,
      position.z - this.camera.position.z
    );
    this.audio.playGrenadeExplode(dist, {
      position,
      maxDistance: 60,
    });

    if (dist <= 8 && !this.reducedMotion) {
      const amp = Math.max(0.15, Math.min(1, 1 - dist / 8)) * 0.035;
      this.screenShakeAmp = Math.max(this.screenShakeAmp, amp);
      this.screenShakeTotalSec = 0.22;
      this.screenShakeRemSec = Math.max(this.screenShakeRemSec, 0.22);
    }
  }

  /** Yalnızca ateş edene / vurana gelen isabet, kafa vuruşu ve öldürme onayı */
  public handleHitConfirm(event: MatchHitConfirmEvent): void {
    if (this.disposed) return;
    const isHeadshot = Boolean(event.isHeadshot);
    this.hitmarkerKind = event.isKill ? 'kill' : isHeadshot ? 'headshot' : 'hit';
    this.hitmarkerIsHeadshot = isHeadshot;
    this.hitmarkerRemainingSec = event.isKill ? 0.22 : isHeadshot ? 0.17 : 0.12;
    this.hitmarkerSeq += 1;
    this.audio.playHit(event.isKill, event.source, isHeadshot);
    if (event.damage > 0) {
      this.emitFloatingDamage(event.damage, event.isKill, isHeadshot, event.hitZone);
    }
    this.pushHudTelemetry();
  }

  /** Yalnızca hasar alana gelen yön yayı + 4 köşe hasar vinyeti + ölümcülse 1P yere düşme */
  public handleDamageTaken(event: MatchDamageTakenEvent): void {
    if (this.disposed) return;
    this.damageAttackerX = event.attackerX;
    this.damageAttackerZ = event.attackerZ;
    this.damageIndicatorRemSec = 0.55;

    const nextPeak = computeDamageCornerPeak(event.damage);
    this.damageCornerPeak = Math.max(this.damageCornerOpacity, nextPeak);
    this.damageCornerRiseSec = 0.04;
    this.damageCornerDecaySec = computeDamageCornerDecaySec(event.damage);
    this.damageCornerElapsedSec = 0;

    if (!this.reducedMotion) {
      this.screenShakeAmp = Math.max(this.screenShakeAmp, 0.012);
      this.screenShakeTotalSec = 0.085;
      this.screenShakeRemSec = Math.max(this.screenShakeRemSec, 0.085);
    }
    this.audio.playDamageTaken();

    if (event.isFatal && this.mode === 'multiplayer') {
      this.startLocalDeathFall(event.attackerX, event.attackerZ);
    }

    this.pushHudTelemetry();
  }

  public handleOvertime(matchMode?: MatchMode): void {
    if (this.disposed) return;
    if ((matchMode ?? this.mpMatchMode) === 'capture_the_flag') {
      this.audio.playCtfOvertime();
    } else {
      this.audio.playOvertime();
    }
  }

  public handleCtfEvent(event: MatchCtfEvent): void {
    if (this.disposed) return;
    const isFriendlyActor =
      this.localTeam !== null && event.actorTeam === this.localTeam;
    if (event.kind === 'pickup') {
      this.audio.playCtfPickup(isFriendlyActor);
    } else if (event.kind === 'drop') {
      this.audio.playCtfDrop();
    } else if (event.kind === 'return') {
      this.audio.playCtfReturn();
    } else if (event.kind === 'capture') {
      this.audio.playCtfCapture(isFriendlyActor);
    }
  }

  private emitFloatingDamage(
    damage: number,
    isKill: boolean,
    isHeadshot = false,
    hitZone?: HitZone
  ): void {
    const id = ++this.floatingDamageSeq;
    const slot = (id - 1) % 6;
    this.callbacks.onFloatingDamage?.({
      id,
      damage: Math.round(damage),
      isKill,
      slot,
      isHeadshot,
      hitZone,
    });
  }

  private isDynamicShadowsEnabled(): boolean {
    return (
      this.settings.visualStyle === 'stylized' &&
      this.settings.graphicsQuality === 'standard'
    );
  }

  /**
   * VISUAL_STYLE_V1_5_0.md §1.2, §2.1 & §2.3 + DESERT_MAP_SPEC.md §9.2:
   * Sayfa yenilemeden ACESFilmic/NoToneMapping, tek yönlü güneş PCFSoftShadowMap,
   * 3 harita ışık/sis profili, statik harita Vertex AO/doku ve 3P operatör canlı geçişi.
   */
  private applyVisualConfig(rebuildMap: boolean): void {
    const style = this.settings.visualStyle;
    const isStylized = style === 'stylized';
    const shadowsEnabled = this.isDynamicShadowsEnabled();

    // 1. Renderer tonlama & gölge haritası
    this.renderer.toneMapping = isStylized
      ? THREE.ACESFilmicToneMapping
      : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = isStylized
      ? this.mapDef.id === 'snow_base' || this.mapDef.id === 'desert'
        ? 1.04
        : this.mapDef.id === 'abandoned_port'
          ? 1.02
          : 0.98
      : 1.0;
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.needsUpdate = true;

    // 2. Harita atmosferi (snow_overcast | desert_sun | port_afternoon | indoor_mall) ışık & sis profili
    const atm = this.mapDef.atmosphere;
    if (atm === 'snow_overcast') {
      if (isStylized) {
        this.scene.background = new THREE.Color(0x9ab0c8);
        this.scene.fog = new THREE.Fog(0xb4c5d8, 72, 265);
        this.hemiLight.color.setHex(0xcfe0f2);
        this.hemiLight.groundColor.setHex(0x6e7d90);
        this.hemiLight.intensity = 1.06;
        this.dirKeyLight.color.setHex(0xf2f6ff);
        this.dirKeyLight.intensity = 1.28;
        this.dirKeyLight.position.set(-48, 68, 42);
        this.dirKeyLight.shadow.bias = -0.00055;
        this.dirKeyLight.shadow.normalBias = 0.048;
        this.dirKeyLight.shadow.camera.left = -68;
        this.dirKeyLight.shadow.camera.right = 68;
        this.dirKeyLight.shadow.camera.top = 78;
        this.dirKeyLight.shadow.camera.bottom = -78;
        this.dirKeyLight.shadow.camera.near = 10;
        this.dirKeyLight.shadow.camera.far = 235;
        this.dirFillLight.color.setHex(0x9ec2e8);
        this.dirFillLight.intensity = 0.46;
        this.dirFillLight.position.set(38, 28, -32);
      } else {
        this.scene.background = new THREE.Color(0xa3b7cc);
        this.scene.fog = new THREE.Fog(0xb4c5d8, 80, 280);
        this.hemiLight.color.setHex(0xd5e4f2);
        this.hemiLight.groundColor.setHex(0x6c7a8c);
        this.hemiLight.intensity = 1.05;
        this.dirKeyLight.color.setHex(0xf2f6ff);
        this.dirKeyLight.intensity = 1.05;
        this.dirKeyLight.position.set(-48, 68, 42);
        this.dirFillLight.color.setHex(0x9ec2e8);
        this.dirFillLight.intensity = 0.34;
        this.dirFillLight.position.set(38, 28, -32);
      }
    } else if (atm === 'desert_sun') {
      if (isStylized) {
        this.scene.background = new THREE.Color(0x7cc2f2);
        this.scene.fog = new THREE.Fog(0xe6d3b3, 68, 245);
        this.hemiLight.color.setHex(0xbfe0ff);
        this.hemiLight.groundColor.setHex(0xb08b60);
        this.hemiLight.intensity = 1.02;
        this.dirKeyLight.color.setHex(0xffe8be);
        this.dirKeyLight.intensity = 1.65;
        this.dirKeyLight.position.set(-46, 72, 38);
        this.dirKeyLight.shadow.bias = -0.0005;
        this.dirKeyLight.shadow.normalBias = 0.045;
        this.dirKeyLight.shadow.camera.left = -66;
        this.dirKeyLight.shadow.camera.right = 66;
        this.dirKeyLight.shadow.camera.top = 76;
        this.dirKeyLight.shadow.camera.bottom = -76;
        this.dirKeyLight.shadow.camera.near = 10;
        this.dirKeyLight.shadow.camera.far = 225;
        this.dirFillLight.color.setHex(0x8fbce8);
        this.dirFillLight.intensity = 0.46;
        this.dirFillLight.position.set(0.55, 0.45, -0.5);
      } else {
        this.scene.background = new THREE.Color(0x90c8ee);
        this.scene.fog = new THREE.Fog(0xe2cfaf, 76, 260);
        this.hemiLight.color.setHex(0xd8ecff);
        this.hemiLight.groundColor.setHex(0x8a7154);
        this.hemiLight.intensity = 1.08;
        this.dirKeyLight.color.setHex(0xfff2d6);
        this.dirKeyLight.intensity = 0.96;
        this.dirKeyLight.position.set(-0.62, 0.85, 0.48);
        this.dirFillLight.color.setHex(0xb0d2f2);
        this.dirFillLight.intensity = 0.32;
        this.dirFillLight.position.set(0.55, 0.45, -0.5);
      }
    } else if (atm === 'port_afternoon') {
      this.scene.background = new THREE.Color(0x9fb4c7);
      this.scene.fog = new THREE.Fog(0xa6bacb, 58, 215);
      if (isStylized) {
        this.hemiLight.color.setHex(0xdceaf8);
        this.hemiLight.groundColor.setHex(0x55606d);
        this.hemiLight.intensity = 0.95;
        this.dirKeyLight.color.setHex(0xfff0d9);
        this.dirKeyLight.intensity = 1.32;
        this.dirKeyLight.position.set(-48, 56, 34);
        this.dirKeyLight.shadow.bias = -0.0006;
        this.dirKeyLight.shadow.normalBias = 0.05;
        this.dirKeyLight.shadow.camera.left = -64;
        this.dirKeyLight.shadow.camera.right = 64;
        this.dirKeyLight.shadow.camera.top = 68;
        this.dirKeyLight.shadow.camera.bottom = -68;
        this.dirKeyLight.shadow.camera.near = 10;
        this.dirKeyLight.shadow.camera.far = 200;
        this.dirFillLight.color.setHex(0x9cc2e4);
        this.dirFillLight.intensity = 0.34;
        this.dirFillLight.position.set(0.55, 0.42, -0.48);
      } else {
        this.hemiLight.color.setHex(0xdceaf8);
        this.hemiLight.groundColor.setHex(0x5b636e);
        this.hemiLight.intensity = 1.08;
        this.dirKeyLight.color.setHex(0xfff0d9);
        this.dirKeyLight.intensity = 0.92;
        this.dirKeyLight.position.set(-0.62, 0.72, 0.44);
        this.dirFillLight.color.setHex(0xa8cbe8);
        this.dirFillLight.intensity = 0.36;
        this.dirFillLight.position.set(0.55, 0.42, -0.48);
      }
    } else {
      // indoor_mall (AVM FOOD COURT)
      this.scene.background = new THREE.Color(0x1c1818);
      this.scene.fog = null;
      if (isStylized) {
        this.hemiLight.color.setHex(0xfffdf5);
        this.hemiLight.groundColor.setHex(0x6e645c);
        this.hemiLight.intensity = 1.05;
        this.dirKeyLight.color.setHex(0xfff5e6);
        this.dirKeyLight.intensity = 0.92;
        this.dirKeyLight.position.set(12, 22, 10);
        this.dirKeyLight.shadow.bias = -0.0005;
        this.dirKeyLight.shadow.normalBias = 0.045;
        this.dirKeyLight.shadow.camera.left = -24;
        this.dirKeyLight.shadow.camera.right = 24;
        this.dirKeyLight.shadow.camera.top = 30;
        this.dirKeyLight.shadow.camera.bottom = -30;
        this.dirKeyLight.shadow.camera.near = 2;
        this.dirKeyLight.shadow.camera.far = 60;
        this.dirFillLight.color.setHex(0xcfe8ff);
        this.dirFillLight.intensity = 0.28;
        this.dirFillLight.position.set(-0.4, 0.6, -0.5);
      } else {
        this.hemiLight.color.setHex(0xfffdf5);
        this.hemiLight.groundColor.setHex(0x5c534e);
        this.hemiLight.intensity = 1.15;
        this.dirKeyLight.color.setHex(0xfff6e8);
        this.dirKeyLight.intensity = 0.72;
        this.dirKeyLight.position.set(0.45, 1.0, 0.35);
        this.dirFillLight.color.setHex(0xcfe8ff);
        this.dirFillLight.intensity = 0.25;
        this.dirFillLight.position.set(-0.4, 0.6, -0.5);
      }
    }

    this.dirKeyLight.castShadow = shadowsEnabled;
    const shadowRes = this.touchMode ? 1024 : 2048;
    if (
      this.dirKeyLight.shadow.mapSize.width !== shadowRes ||
      this.dirKeyLight.shadow.mapSize.height !== shadowRes
    ) {
      this.dirKeyLight.shadow.mapSize.set(shadowRes, shadowRes);
      if (this.dirKeyLight.shadow.map) {
        this.dirKeyLight.shadow.map.dispose();
        this.dirKeyLight.shadow.map = null;
      }
    }
    this.dirKeyLight.shadow.camera.updateProjectionMatrix();

    // 3. Statik harita canlı yenileme (sadece visualStyle değiştiğinde)
    if (rebuildMap) {
      this.scene.remove(this.mapScene.group);
      this.mapScene.dispose();
      this.mapScene = buildMapScene(this.mapDef.id, this.atlas, style);
      this.scene.add(this.mapScene.group);
    }

    // 4. Aktif 3P operatörler ve Poligon mankenleri canlı stil/gölge güncellemesi
    for (const rig of this.remoteRigs.values()) {
      rig.setVisualStyle(style, this.atlas, shadowsEnabled);
    }
    for (let i = 0; i < this.dummies.length; i += 1) {
      this.dummies[i].setShadowsEnabled(shadowsEnabled);
    }
  }

  private applyGraphicsQuality(): void {
    const ratio = getTargetPixelRatio(
      this.settings.graphicsQuality,
      typeof window !== 'undefined' ? window.devicePixelRatio : 1
    );
    this.renderer.setPixelRatio(ratio);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
  }

  private readonly onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private readonly onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;
    if (locked && !wasLocked) {
      // macOS / tarayıcı pointer-lock sıçrama koruması (ilk 2 olay yoksayılır)
      this.pointerLockIgnoreEvents = POINTER_LOCK_IGNORE_INITIAL_EVENTS;
    }
    if (!locked) {
      this.keys.clear();
      this.crouchToggled = false;
      this.slidePressQueued = false;
      this.localFireSprintSuppressSec = 0;
      this.firingHeld = false;
      this.adsHeld = false;
      this.adsBlend = 0;
      this.prevSniperScopeActive = false;
      this.viewmodel.setScopeHidden(false);
      this.semiAutoShotConsumed = false;
    }
    this.callbacks.onPointerLockChange(locked);
  };

  private readonly onWindowBlur = (): void => {
    this.keys.clear();
    this.crouchToggled = false;
    this.slidePressQueued = false;
    this.localFireSprintSuppressSec = 0;
    this.firingHeld = false;
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.semiAutoShotConsumed = false;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    if (
      this.inputBlocked ||
      this.deathFallActive ||
      this.heliIntroActive ||
      !this.isControlActive()
    ) {
      return;
    }
    if (Math.abs(e.deltaY) < WHEEL_MIN_DELTA_Y) return;
    e.preventDefault();

    const nowMs = performance.now();
    if (nowMs - this.lastWheelSwitchAtMs < WHEEL_SWITCH_DEBOUNCE_MS) return;

    const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
    let currentSlot: EquipmentSlot;
    let grenades: number;

    if (this.mode === 'poligon') {
      currentSlot = this.poligonActiveSlot;
      grenades = this.poligonGrenadeStock;
    } else {
      const localNet = this.getLocalNetPlayer();
      if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
      currentSlot = this.getEffectiveMpActiveSlot(localNet);
      grenades = this.getEffectiveMpGrenades(localNet);
    }

    const nextSlot = cycleEquipmentSlot(
      currentSlot,
      dir,
      grenades,
      this.mode === 'multiplayer' ? this.mpGameMode : 'standard'
    );
    if (nextSlot !== currentSlot) {
      this.lastWheelSwitchAtMs = nowMs;
      this.switchSlot(nextSlot);
    }
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    if (e.code === 'Tab') {
      e.preventDefault();
      return;
    }

    // Poligon Antrenman kısayolları: 1-4 ana silah (Barrett M82 dahil), 5 M1911, 6 Bıçak, 7 Bomba, Q Can İğnesi (E boş)
    if (this.mode === 'poligon') {
      if (e.code === 'Digit1' || e.key === '1') {
        this.setPoligonWeapon('shotgun');
        return;
      }
      if (e.code === 'Digit2' || e.key === '2') {
        this.setPoligonWeapon('rifle');
        return;
      }
      if (e.code === 'Digit3' || e.key === '3') {
        this.setPoligonWeapon('smg');
        return;
      }
      if (e.code === 'Digit4' || e.key === '4') {
        this.setPoligonWeapon('sniper');
        return;
      }
      if (e.code === 'Digit5' || e.key === '5') {
        this.switchSlot('pistol');
        return;
      }
      if (e.code === 'Digit6' || e.key === '6') {
        this.switchSlot('knife');
        return;
      }
      if (e.code === 'Digit7' || e.key === '7') {
        this.switchSlot('grenade');
        return;
      }
      if (e.code === 'KeyG' && !e.repeat) {
        this.triggerGrenadeToggle();
        return;
      }
      if (e.code === 'KeyQ' && !e.repeat) {
        this.triggerHeal();
        return;
      }
    }

    if (!this.isControlActive()) return;

    if (e.code === 'Space' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      e.preventDefault();
    }

    this.keys.add(e.code);

    // v1.9.0: Ctrl tek başına aç/kapa (toggle) çömelme tuşudur (C artık yalnızca Slide tetikler)
    if (
      (e.code === 'ControlLeft' || e.code === 'ControlRight') &&
      !e.repeat &&
      !this.deathFallActive &&
      !this.heliIntroActive
    ) {
      if (this.mode === 'poligon') {
        this.crouchToggled = !this.crouchToggled;
        return;
      }
      const localNet = this.getLocalNetPlayer();
      if (localNet && localNet.isAlive && !localNet.awaitingDeploy) {
        this.crouchToggled = !this.crouchToggled;
      }
      return;
    }

    // v1.9.0: C tuşu edge-triggered BO7 Omnimovement Slide (koşarken kay, kayarken iptal)
    if (e.code === 'KeyC' && !e.repeat && !this.deathFallActive && !this.heliIntroActive) {
      if (this.mode === 'poligon') {
        this.slidePressQueued = true;
        return;
      }
      const localNet = this.getLocalNetPlayer();
      if (localNet && localNet.isAlive && !localNet.awaitingDeploy) {
        this.slidePressQueued = true;
      }
      return;
    }

    // v1.9.0: G tuşu el bombasını hızlı ele al / tekrar basınca önceki slota dön
    if (e.code === 'KeyG' && !e.repeat && !this.deathFallActive && !this.heliIntroActive) {
      this.triggerGrenadeToggle();
      return;
    }

    // v1.1.0: Q tuşu Can Yenileme İğnesi (+50 HP, her doğuşta 1 kez); E tuşu tamamen boştur
    if (e.code === 'KeyQ' && !e.repeat && !this.deathFallActive && !this.heliIntroActive) {
      this.triggerHeal();
      return;
    }

    if (
      this.mode === 'multiplayer' &&
      !this.deathFallActive &&
      !this.heliIntroActive &&
      !e.repeat
    ) {
      const localNet = this.getLocalNetPlayer();
      if (localNet && localNet.isAlive && !localNet.awaitingDeploy) {
        if (e.code === 'Digit1' || e.key === '1') {
          this.switchSlot('primary');
          return;
        }
        if (e.code === 'Digit2' || e.key === '2') {
          if (isSlotAllowedInGameMode(this.mpGameMode, 'pistol')) {
            this.switchSlot('pistol');
          }
          return;
        }
        if (e.code === 'Digit3' || e.key === '3') {
          this.switchSlot('knife');
          return;
        }
        if (e.code === 'Digit4' || e.key === '4') {
          if (isSlotAllowedInGameMode(this.mpGameMode, 'grenade')) {
            this.switchSlot('grenade');
          }
          return;
        }
      }
    }

    if (e.code === 'KeyR' && !e.repeat && !this.heliIntroActive) {
      this.triggerReload();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked || this.inputBlocked || this.deathFallActive) {
      return;
    }

    if (this.pointerLockIgnoreEvents > 0) {
      this.pointerLockIgnoreEvents -= 1;
      return;
    }

    if (
      Math.abs(e.movementX) > MAX_MOUSE_SPIKE_PX ||
      Math.abs(e.movementY) > MAX_MOUSE_SPIKE_PX
    ) {
      return;
    }

    const sens =
      this.settings.mouseSensitivity * BASE_MOUSE_RAD_PER_PX * this.getCurrentAdsSensScale();
    this.yaw = normalizeYaw(this.yaw - e.movementX * sens);
    this.pitch = clampPitch(this.pitch - e.movementY * sens);
    this.viewmodel.pushLookDelta(e.movementX, e.movementY);
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (this.inputBlocked || this.touchMode || this.deathFallActive || this.heliIntroActive) {
      return;
    }
    if (!this.pointerLocked) return;

    if (e.button === 0) {
      this.firingHeld = true;
      this.semiAutoShotConsumed = false;
      this.tryPrimaryAction(performance.now());
    } else if (e.button === 2) {
      this.adsHeld = true;
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.firingHeld = false;
      this.semiAutoShotConsumed = false;
    } else if (e.button === 2) {
      this.adsHeld = false;
    }
  };

  public triggerReload(): void {
    if (
      this.grenadeThrowAnimRemSec > 0 ||
      this.deathFallActive ||
      this.heliIntroActive ||
      this.isLocalHealing()
    ) {
      return;
    }

    if (this.mode === 'poligon') {
      if (this.poligonActiveSlot !== 'primary' && this.poligonActiveSlot !== 'pistol') return;
      if (this.poligonIsReloading) return;

      const isPistol = this.poligonActiveSlot === 'pistol';
      const firearmId: FirearmId = isPistol ? 'pistol' : this.poligonWeaponId;
      const cfg = getFirearmConfig(firearmId);
      const curAmmo = isPistol ? this.poligonPistolAmmo : this.poligonAmmo;
      const curRes = isPistol ? this.poligonPistolReserveAmmo : this.poligonReserveAmmo;

      if (curAmmo >= cfg.magazineSize || curRes <= 0) {
        return;
      }

      const shellCount = computeReloadShellCount(firearmId, curAmmo, curRes);
      this.poligonIsReloading = true;
      this.poligonReloadSlot = isPistol ? 'pistol' : 'primary';
      this.poligonReloadRemSec = cfg.reloadSeconds;
      this.adsHeld = false;
      this.touchAdsHeld = false;
      this.viewmodel.setReloadShellCount(shellCount);
      this.audio.playReload(firearmId, shellCount);
      this.pushHudTelemetry();
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.isReloading) return;
    const slot = this.getEffectiveMpActiveSlot(localNet);
    if (slot !== 'primary' && slot !== 'pistol') return;

    const isPistol = slot === 'pistol';
    const firearmId: FirearmId = isPistol ? 'pistol' : localNet.weaponId;
    const cfg = getFirearmConfig(firearmId);
    const curAmmo = isPistol
      ? (localNet.pistolAmmo ?? PISTOL_CONFIG.magazineSize)
      : localNet.ammo;
    const curRes = isPistol
      ? (localNet.pistolReserveAmmo ?? PISTOL_CONFIG.reserveAmmo)
      : localNet.reserveAmmo;

    if (curAmmo >= cfg.magazineSize || curRes <= 0) return;

    const shellCount = computeReloadShellCount(firearmId, curAmmo, curRes);
    this.localReloadAudioAtMs = performance.now();
    this.lastReloadTotalMs = Math.max(200, cfg.reloadSeconds * 1000);
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.viewmodel.setReloadShellCount(shellCount);
    this.audio.playReload(firearmId, shellCount);
    this.callbacks.onSendReload?.();
  }

  /** Aktif ekipman slotuna göre ateş (ana silah / yarı otomatik M1911) / bıçak / bomba */
  private tryPrimaryAction(nowPerfMs: number, isHoldRepeat = false): void {
    if (
      this.grenadeThrowAnimRemSec > 0 ||
      this.deathFallActive ||
      this.heliIntroActive ||
      this.isLocalHealing()
    ) {
      return;
    }

    if (this.mode === 'poligon') {
      if (this.poligonActiveSlot === 'knife') {
        this.tryMeleePoligon(nowPerfMs);
      } else if (this.poligonActiveSlot === 'grenade') {
        if (!isHoldRepeat) this.tryThrowGrenadePoligon(nowPerfMs);
      } else if (this.poligonActiveSlot === 'pistol') {
        if (isHoldRepeat && this.semiAutoShotConsumed) return;
        this.tryFirePoligon(nowPerfMs, true);
      } else {
        if (isHoldRepeat && WEAPONS[this.poligonWeaponId].semiAuto && this.semiAutoShotConsumed) {
          return;
        }
        this.tryFirePoligon(nowPerfMs, false);
      }
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    const slot = this.getEffectiveMpActiveSlot(localNet);

    if (slot === 'knife') {
      this.tryMeleeMultiplayer(nowPerfMs);
    } else if (slot === 'grenade') {
      if (!isHoldRepeat) this.tryThrowGrenadeMultiplayer(nowPerfMs, localNet);
    } else if (slot === 'pistol') {
      if (isHoldRepeat && this.semiAutoShotConsumed) return;
      this.tryFireMultiplayer(nowPerfMs, localNet, true);
    } else {
      if (isHoldRepeat && WEAPONS[localNet.weaponId].semiAuto && this.semiAutoShotConsumed) {
        return;
      }
      this.tryFireMultiplayer(nowPerfMs, localNet, false);
    }
  }

  private buildShootPacket(): PlayerShootPacket {
    const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
    const estimatedServerNow = Date.now() + offsetMs;
    const clientTimeMs = Math.round(estimatedServerNow - INTERPOLATION_DELAY_MS);
    return {
      seq: this.mpShootSeq++,
      clientTimeMs,
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }

  private tryMeleeMultiplayer(nowPerfMs: number): void {
    if (nowPerfMs < this.mpNextMeleeAtMs) return;
    this.mpNextMeleeAtMs = nowPerfMs + KNIFE_CONFIG.cooldownMs;
    this.meleeSwingHudRemSec = 0.22;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;

    this.viewmodel.triggerMelee();
    this.audio.playMeleeSwing(1.0);
    this.callbacks.onSendMelee?.(this.buildShootPacket());
  }

  private tryMeleePoligon(nowPerfMs: number): void {
    if (nowPerfMs < this.poligonNextMeleeAtMs) return;
    this.poligonNextMeleeAtMs = nowPerfMs + KNIFE_CONFIG.cooldownMs;
    this.meleeSwingHudRemSec = 0.22;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;

    this.viewmodel.triggerMelee();
    this.audio.playMeleeSwing(1.0);

    const origin: Vec3 = {
      x: this.poligonState.x,
      y:
        this.poligonState.y +
        getPlayerEyeHeight(this.poligonState.isCrouching, this.poligonState.isSliding),
      z: this.poligonState.z,
    };
    const aimDir = getAimDirection(this.yaw, this.pitch);
    const cosCone = Math.cos(KNIFE_CONFIG.coneHalfAngleRad);

    let bestDummy: PoligonDummy | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < this.dummies.length; i += 1) {
      const dummy = this.dummies[i];
      if (!dummy.isAlive) continue;

      const targetY = Math.max(
        dummy.spec.y + 0.1,
        Math.min(dummy.spec.y + dummy.spec.height, origin.y)
      );
      const dx = dummy.spec.x - origin.x;
      const dy = targetY - origin.y;
      const dz = dummy.spec.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);

      if (dist > KNIFE_CONFIG.rangeMeters || dist >= bestDist) continue;

      if (dist >= 1e-4) {
        const dir: Vec3 = { x: dx / dist, y: dy / dist, z: dz / dist };
        const dot = dir.x * aimDir.x + dir.y * aimDir.y + dir.z * aimDir.z;
        if (dot < cosCone) continue;

        const wallHit = raycastMap(origin, dir, dist, this.mapDef.colliders);
        if (wallHit) continue;
      }

      bestDist = dist;
      bestDummy = dummy;
    }

    if (bestDummy) {
      const hitPoint: Vec3 = {
        x: bestDummy.spec.x,
        y: bestDummy.spec.y + bestDummy.spec.height * 0.6,
        z: bestDummy.spec.z,
      };
      this.effects.spawnSparks(hitPoint, 'hit');
      const res = bestDummy.applyDamage(KNIFE_CONFIG.damage);
      if (res.destroyed) {
        this.poligonKills += 1;
        this.effects.spawnSparks(hitPoint, 'break');
        this.audio.playTargetBreak();
      }
      this.hitmarkerKind = res.destroyed ? 'kill' : 'hit';
      this.hitmarkerIsHeadshot = false;
      this.hitmarkerRemainingSec = res.destroyed ? 0.22 : 0.12;
      this.hitmarkerSeq += 1;
      this.audio.playHit(res.destroyed, 'knife', false);
      this.emitFloatingDamage(KNIFE_CONFIG.damage, res.destroyed, false);
      this.poligonLastDamageText = `Son Vuruş: Bıçak -${KNIFE_CONFIG.damage}`;
      this.poligonLastDamageIsHeadshot = false;
    }

    this.pushHudTelemetry();
  }

  private tryThrowGrenadeMultiplayer(
    nowPerfMs: number,
    localNet: PlayerNetState
  ): void {
    if (this.getEffectiveMpGrenades(localNet) <= 0) return;

    this.mpGrenadeThrowLockUntilMs = nowPerfMs + 450;
    this.grenadeThrowAnimRemSec = GRENADE_CONFIG.throwAnimMs / 1000;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;
    this.mpLocalActiveSlot = 'primary';
    this.mpSlotGraceUntilMs = nowPerfMs + 350;
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.firingHeld = false;

    this.viewmodel.triggerGrenadeThrow();
    this.viewmodel.setActiveSlot('primary');
    this.audio.cancelReload();
    this.audio.playGrenadeThrow(1.0);
    this.callbacks.onSendThrowGrenade?.(this.buildShootPacket());
    this.pushHudTelemetry();
  }

  private tryThrowGrenadePoligon(_nowPerfMs: number): void {
    if (this.poligonGrenadeStock <= 0) return;

    // Poligon'da stok patlamaya kadar 0 kalır; böylece havadayken ikinci bomba atılamaz.
    this.poligonGrenadeStock = 0;
    this.grenadeThrowAnimRemSec = GRENADE_CONFIG.throwAnimMs / 1000;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;
    this.poligonActiveSlot = 'primary';
    this.poligonState.moveSpeedMultiplier = getSlotMoveSpeedMultiplier(
      this.poligonWeaponId,
      'primary'
    );
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.firingHeld = false;

    const eyeOrigin: Vec3 = {
      x: this.poligonState.x,
      y:
        this.poligonState.y +
        getPlayerEyeHeight(this.poligonState.isCrouching, this.poligonState.isSliding),
      z: this.poligonState.z,
    };
    const spawn = createThrownGrenadeState(
      eyeOrigin,
      this.yaw,
      this.pitch,
      this.mapDef.colliders
    );

    this.poligonGrenades.push({
      id: `poligon_grn_${++this.poligonGrenadeSeq}`,
      ...spawn,
      fuseRemainingMs: GRENADE_CONFIG.fuseSeconds * 1000,
      bounceSoundCooldownSec: 0,
    });

    this.viewmodel.triggerGrenadeThrow();
    this.viewmodel.setActiveSlot('primary');
    this.audio.cancelReload();
    this.audio.playGrenadeThrow(1.0);
    this.pushHudTelemetry();
  }

  private stepPoligonGrenades(dt: number): void {
    if (this.poligonGrenades.length === 0) return;

    const dtMs = dt * 1000;
    const r = GRENADE_CONFIG.radiusMeters;
    const hw = PLAYER_PHYSICS.halfWidth;

    for (let i = this.poligonGrenades.length - 1; i >= 0; i -= 1) {
      const g = this.poligonGrenades[i];
      if (g.bounceSoundCooldownSec > 0) {
        g.bounceSoundCooldownSec = Math.max(0, g.bounceSoundCooldownSec - dt);
      }

      const prevPos: Vec3 = { x: g.x, y: g.y, z: g.z };
      const prevVx = g.vx;
      const prevVy = g.vy;
      const prevVz = g.vz;

      const next = stepGrenadePhysics(g, dt, this.mapDef.colliders);
      g.x = next.x;
      g.y = next.y;
      g.z = next.z;
      g.vx = next.vx;
      g.vy = next.vy;
      g.vz = next.vz;

      const moveX = g.x - prevPos.x;
      const moveY = g.y - prevPos.y;
      const moveZ = g.z - prevPos.z;
      const moveDist = Math.hypot(moveX, moveY, moveZ);
      const speed = Math.hypot(g.vx, g.vy, g.vz);
      let bouncedDummy = false;

      if (moveDist >= 1e-4 && speed >= 1.5) {
        const moveDir: Vec3 = {
          x: moveX / moveDist,
          y: moveY / moveDist,
          z: moveZ / moveDist,
        };
        let closestDist = moveDist;
        let closestPoint: Vec3 | null = null;
        let closestNormal: Vec3 | null = null;

        for (let d = 0; d < this.dummies.length; d += 1) {
          const dummy = this.dummies[d];
          if (!dummy.isAlive) continue;
          const expandedBox: AABB = {
            minX: dummy.spec.x - hw - r,
            maxX: dummy.spec.x + hw + r,
            minY: dummy.spec.y - r,
            maxY: dummy.spec.y + dummy.spec.height + r,
            minZ: dummy.spec.z - hw - r,
            maxZ: dummy.spec.z + hw + r,
          };
          const hit = raycastAABB(prevPos, moveDir, closestDist, expandedBox);
          if (hit && hit.distance <= closestDist) {
            closestDist = hit.distance;
            closestPoint = hit.point;
            closestNormal = hit.normal;
          }
        }

        if (closestPoint && closestNormal) {
          g.x = closestPoint.x + closestNormal.x * 0.02;
          g.y = Math.max(r, closestPoint.y + closestNormal.y * 0.02);
          g.z = closestPoint.z + closestNormal.z * 0.02;
          g.vx *= -0.03;
          g.vz *= -0.03;
          g.vy = Math.min(g.vy * 0.15, 0.15);
          bouncedDummy = true;
        }
      }

      const bouncedWallOrFloor =
        (prevVy < -1.1 && g.vy > 0.35) ||
        (Math.abs(prevVx) > 1.8 && Math.sign(prevVx) !== Math.sign(g.vx)) ||
        (Math.abs(prevVz) > 1.8 && Math.sign(prevVz) !== Math.sign(g.vz));

      if ((bouncedWallOrFloor || bouncedDummy) && g.bounceSoundCooldownSec <= 0) {
        const dist = Math.hypot(
          g.x - this.camera.position.x,
          g.y - this.camera.position.y,
          g.z - this.camera.position.z
        );
        const bouncePos: Vec3 = { x: g.x, y: g.y, z: g.z };
        this.audio.playGrenadeBounce(dist, Math.hypot(prevVx, prevVy, prevVz), {
          position: bouncePos,
          surface: resolveImpactSurface(bouncePos, this.mapDef),
          maxDistance: 26,
        });
        g.bounceSoundCooldownSec = 0.12;
      }

      g.fuseRemainingMs = Math.max(0, g.fuseRemainingMs - dtMs);
      if (g.fuseRemainingMs <= 0) {
        this.poligonGrenades.splice(i, 1);
        this.detonatePoligonGrenade(g);
      }
    }
  }

  private detonatePoligonGrenade(g: LocalPoligonGrenade): void {
    const pos: Vec3 = { x: g.x, y: g.y, z: g.z };
    this.triggerExplosionVisualsAndAudio(pos);

    const blastOrigin: Vec3 = {
      x: g.x,
      y: Math.max(0.15, g.y + 0.15),
      z: g.z,
    };

    let totalDamage = 0;
    let hitsCount = 0;
    let anyKill = false;

    for (let i = 0; i < this.dummies.length; i += 1) {
      const dummy = this.dummies[i];
      if (!dummy.isAlive) continue;

      const centerY = dummy.spec.y + dummy.spec.height * 0.55;
      const dist = Math.hypot(
        dummy.spec.x - blastOrigin.x,
        centerY - blastOrigin.y,
        dummy.spec.z - blastOrigin.z
      );
      if (dist > GRENADE_CONFIG.blastRadiusMeters) continue;

      const chestY = dummy.spec.y + (dummy.spec.stance === 'crouching' ? 0.65 : 0.95);
      const headY = dummy.spec.y + dummy.spec.height * 0.9;
      const targets: Vec3[] = [
        { x: dummy.spec.x, y: chestY, z: dummy.spec.z },
        { x: dummy.spec.x, y: headY, z: dummy.spec.z },
      ];
      let hasLos = false;
      for (let t = 0; t < targets.length; t += 1) {
        const dx = targets[t].x - blastOrigin.x;
        const dy = targets[t].y - blastOrigin.y;
        const dz = targets[t].z - blastOrigin.z;
        const dLen = Math.hypot(dx, dy, dz);
        if (dLen < 0.05) {
          hasLos = true;
          break;
        }
        const dir: Vec3 = { x: dx / dLen, y: dy / dLen, z: dz / dLen };
        if (!raycastMap(blastOrigin, dir, dLen, this.mapDef.colliders)) {
          hasLos = true;
          break;
        }
      }
      if (!hasLos) continue;

      const dmg = calculateGrenadeDamage(dist);
      if (dmg <= 0) continue;

      hitsCount += 1;
      totalDamage += dmg;
      const res = dummy.applyDamage(dmg);
      if (res.destroyed) {
        anyKill = true;
        this.poligonKills += 1;
        this.effects.spawnSparks(
          { x: dummy.spec.x, y: centerY, z: dummy.spec.z },
          'break'
        );
        this.audio.playTargetBreak();
      }
    }

    if (totalDamage > 0) {
      this.hitmarkerKind = anyKill ? 'kill' : 'hit';
      this.hitmarkerIsHeadshot = false;
      this.hitmarkerRemainingSec = anyKill ? 0.22 : 0.12;
      this.hitmarkerSeq += 1;
      this.audio.playHit(anyKill, 'grenade', false);
      this.emitFloatingDamage(totalDamage, anyKill, false);
      this.poligonLastDamageText =
        hitsCount > 1
          ? `Son Vuruş: Bomba (${hitsCount}) -${totalDamage}`
          : `Son Vuruş: Bomba -${totalDamage}`;
      this.poligonLastDamageIsHeadshot = false;
    }

    this.poligonGrenadeStock = GRENADE_CONFIG.maxCarry;
    this.pushHudTelemetry();
  }

  private predictLocalWallImpactSound(firearmId: FirearmId): void {
    const st = this.prediction.getState();
    const origin: Vec3 = {
      x: st.x,
      y: st.y + getPlayerEyeHeight(st.isCrouching, st.isSliding),
      z: st.z,
    };
    const dir = getAimDirection(this.yaw, this.pitch);
    const maxDist = getFirearmConfig(firearmId).maxRangeMeters;
    const wallHit = raycastMap(origin, dir, maxDist, this.mapDef.colliders);
    if (!wallHit) return;

    const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
    const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
    if (this.latestSnapshot) {
      for (let i = 0; i < this.latestSnapshot.players.length; i += 1) {
        const p = this.latestSnapshot.players[i];
        if (p.id === this.localPlayerId || !p.isAlive) continue;
        if (this.localTeam && p.team === this.localTeam) continue;
        const hasPose = this.interpolator.sample(p.id, renderServerTimeMs, this.tmpPose);
        const pos = hasPose ? this.tmpPose : p;
        const hit = raycastPlayerBox(
          origin,
          dir,
          wallHit.distance,
          { x: pos.x, y: pos.y, z: pos.z },
          pos.isCrouching,
          Boolean(pos.isSliding)
        );
        if (hit && hit.distance < wallHit.distance) {
          return;
        }
      }
    }

    const hitCollider = wallHit.colliderId
      ? this.colliderById.get(wallHit.colliderId)
      : undefined;
    const surface = hitCollider
      ? resolveColliderSurface(hitCollider.material)
      : resolveImpactSurface(wallHit.point, this.mapDef);
    this.audio.playWallImpact(wallHit.distance, {
      position: wallHit.point,
      surface,
      maxDistance: 30,
    });
  }

  private tryFireMultiplayer(
    nowPerfMs: number,
    localNet: PlayerNetState,
    isPistol: boolean
  ): void {
    if (localNet.isReloading) return;

    const firearmId: FirearmId = isPistol ? 'pistol' : localNet.weaponId;
    const firearm = getFirearmConfig(firearmId);
    const curAmmo = isPistol
      ? (localNet.pistolAmmo ?? PISTOL_CONFIG.magazineSize)
      : localNet.ammo;
    const curRes = isPistol
      ? (localNet.pistolReserveAmmo ?? PISTOL_CONFIG.reserveAmmo)
      : localNet.reserveAmmo;

    if (curAmmo <= 0) {
      if (curRes <= 0) {
        if (nowPerfMs >= this.nextDryFireAtMs) {
          this.nextDryFireAtMs = nowPerfMs + DRY_FIRE_COOLDOWN_MS;
          this.audio.playDryFire();
        }
        if (firearm.semiAuto) this.semiAutoShotConsumed = true;
      } else {
        this.triggerReload();
      }
      return;
    }

    if (nowPerfMs < this.mpNextShotAtMs) return;

    if (firearm.semiAuto) {
      this.semiAutoShotConsumed = true;
    }

    this.mpNextShotAtMs = nowPerfMs + 1000 / firearm.fireRatePerSec;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;

    this.audio.playShot(firearmId, 1.0);
    this.predictLocalWallImpactSound(firearmId);
    this.viewmodel.triggerFire();
    if (firearmId === 'sniper' && !this.reducedMotion) {
      this.screenShakeAmp = Math.max(this.screenShakeAmp, 0.016);
      this.screenShakeTotalSec = 0.1;
      this.screenShakeRemSec = Math.max(this.screenShakeRemSec, 0.1);
    }
    this.crosshairKickPx = Math.min(
      18,
      this.crosshairKickPx +
        (firearmId === 'sniper'
          ? 14
          : firearmId === 'shotgun'
            ? 12
            : firearmId === 'pistol'
              ? 6.5
              : 4.5)
    );

    if (curAmmo === 1 && curRes > 0) {
      const shellCount = computeReloadShellCount(firearmId, 0, curRes);
      this.localReloadAudioAtMs = nowPerfMs;
      this.lastReloadTotalMs = Math.max(200, firearm.reloadSeconds * 1000);
      this.adsHeld = false;
      this.touchAdsHeld = false;
      this.viewmodel.setReloadShellCount(shellCount);
      this.audio.playReload(firearmId, shellCount);
    }

    this.callbacks.onSendShoot?.(this.buildShootPacket());
  }

  private tryFirePoligon(nowPerfMs: number, isPistol: boolean): void {
    const firearmId: FirearmId = isPistol ? 'pistol' : this.poligonWeaponId;
    const weapon = getFirearmConfig(firearmId);
    if (this.poligonIsReloading) return;

    const curAmmo = isPistol ? this.poligonPistolAmmo : this.poligonAmmo;
    const curRes = isPistol ? this.poligonPistolReserveAmmo : this.poligonReserveAmmo;

    if (curAmmo <= 0) {
      if (curRes <= 0) {
        if (nowPerfMs >= this.nextDryFireAtMs) {
          this.nextDryFireAtMs = nowPerfMs + DRY_FIRE_COOLDOWN_MS;
          this.audio.playDryFire();
        }
        if (weapon.semiAuto) this.semiAutoShotConsumed = true;
        return;
      }
      this.triggerReload();
      return;
    }

    if (nowPerfMs < this.poligonNextShotAtMs) return;

    if (weapon.semiAuto) {
      this.semiAutoShotConsumed = true;
    }

    if (isPistol) {
      this.poligonPistolAmmo -= 1;
    } else {
      this.poligonAmmo -= 1;
    }
    this.poligonNextShotAtMs = nowPerfMs + 1000 / weapon.fireRatePerSec;
    this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec;

    this.audio.playShot(firearmId, 1.0);
    this.viewmodel.triggerFire();
    if (firearmId === 'sniper' && !this.reducedMotion) {
      this.screenShakeAmp = Math.max(this.screenShakeAmp, 0.016);
      this.screenShakeTotalSec = 0.1;
      this.screenShakeRemSec = Math.max(this.screenShakeRemSec, 0.1);
    }
    this.crosshairKickPx = Math.min(
      18,
      this.crosshairKickPx +
        (firearmId === 'sniper'
          ? 14
          : firearmId === 'shotgun'
            ? 12
            : firearmId === 'pistol'
              ? 6.5
              : 4.5)
    );

    const remainingAmmo = isPistol ? this.poligonPistolAmmo : this.poligonAmmo;
    if (remainingAmmo === 0 && curRes > 0) {
      const shellCount = computeReloadShellCount(firearmId, 0, curRes);
      this.poligonIsReloading = true;
      this.poligonReloadSlot = isPistol ? 'pistol' : 'primary';
      this.poligonReloadRemSec = weapon.reloadSeconds;
      this.adsHeld = false;
      this.touchAdsHeld = false;
      this.viewmodel.setReloadShellCount(shellCount);
      this.audio.playReload(firearmId, shellCount);
    }

    const origin: Vec3 = {
      x: this.poligonState.x,
      y:
        this.poligonState.y +
        getPlayerEyeHeight(this.poligonState.isCrouching, this.poligonState.isSliding),
      z: this.poligonState.z,
    };

    this.viewmodel.getMuzzleWorldPosition(this.tmpMuzzle);
    const muzzleVec: Vec3 = {
      x: this.tmpMuzzle.x,
      y: this.tmpMuzzle.y,
      z: this.tmpMuzzle.z,
    };

    const baseDir = getAimDirection(this.yaw, this.pitch);
    const isPoligonAdsShot = !isPistol && this.adsBlend > SNIPER_SCOPE_ADS_THRESHOLD;
    const pelletDirs = generatePelletDirections(
      baseDir,
      weapon,
      this.poligonState.isCrouching,
      this.poligonState.isGrounded,
      Math.random,
      Math.hypot(this.poligonState.vx, this.poligonState.vz),
      isPoligonAdsShot,
      this.poligonState.isSliding
    );

    let totalDamageDealt = 0;
    let pelletsHit = 0;
    let anyKill = false;
    let anyHeadshot = false;
    let lastHitZone: HitZone | undefined;
    let closestWallDist = Infinity;
    let closestWallHit: RaycastHit | null = null;
    const damageByDummy = new Map<PoligonDummy, { dmg: number; hitPoint: Vec3 }>();

    for (let i = 0; i < pelletDirs.length; i += 1) {
      const dir = pelletDirs[i];
      const wallHit = raycastMap(origin, dir, weapon.maxRangeMeters, this.mapDef.colliders);
      let bestDist = wallHit ? wallHit.distance : weapon.maxRangeMeters;
      let hitPoint: Vec3 = wallHit
        ? wallHit.point
        : {
            x: origin.x + dir.x * weapon.maxRangeMeters,
            y: origin.y + dir.y * weapon.maxRangeMeters,
            z: origin.z + dir.z * weapon.maxRangeMeters,
          };
      let hitDummy: PoligonDummy | null = null;

      for (let d = 0; d < this.dummies.length; d += 1) {
        const dummy = this.dummies[d];
        if (!dummy.isAlive) continue;
        const hit = raycastPlayerBox(
          origin,
          dir,
          bestDist,
          { x: dummy.spec.x, y: dummy.spec.y, z: dummy.spec.z },
          dummy.spec.stance === 'crouching'
        );
        if (hit && hit.distance < bestDist) {
          bestDist = hit.distance;
          hitPoint = hit.point;
          hitDummy = dummy;
        }
      }

      this.effects.spawnTracer(muzzleVec, hitPoint, firearmId);

      if (hitDummy) {
        this.effects.spawnSparks(hitPoint, 'hit');
        const hitZone = classifyPlayerHitZone(
          hitPoint.y,
          hitDummy.spec.y,
          hitDummy.spec.stance === 'crouching'
        );
        const dmg = weapon.zoneDamage
          ? calculateWeaponDamage(weapon, bestDist, hitZone)
          : calculateWeaponDamage(weapon, bestDist);
        if (
          hitZone === 'head' ||
          (hitZone === 'upper' && lastHitZone !== 'head') ||
          !lastHitZone
        ) {
          lastHitZone = hitZone;
        }
        if (hitZone === 'head') {
          anyHeadshot = true;
        }
        totalDamageDealt += dmg;
        pelletsHit += 1;
        const prev = damageByDummy.get(hitDummy);
        damageByDummy.set(hitDummy, {
          dmg: (prev?.dmg ?? 0) + dmg,
          hitPoint,
        });
      } else if (wallHit) {
        this.effects.spawnSparks(hitPoint, 'wall');
        if (wallHit.distance < closestWallDist) {
          closestWallDist = wallHit.distance;
          closestWallHit = wallHit;
        }
      }
    }

    for (const [dummy, info] of damageByDummy.entries()) {
      const res = dummy.applyDamage(info.dmg);
      if (res.destroyed) {
        anyKill = true;
        this.poligonKills += 1;
        this.effects.spawnSparks(
          { x: dummy.spec.x, y: dummy.spec.y + dummy.spec.height * 0.65, z: dummy.spec.z },
          'break'
        );
        this.audio.playTargetBreak();
      }
    }

    if (totalDamageDealt > 0) {
      this.hitmarkerKind = anyKill ? 'kill' : anyHeadshot ? 'headshot' : 'hit';
      this.hitmarkerIsHeadshot = anyHeadshot;
      this.hitmarkerRemainingSec = anyKill ? 0.22 : anyHeadshot ? 0.17 : 0.12;
      this.hitmarkerSeq += 1;
      this.audio.playHit(anyKill, firearmId, anyHeadshot);
      this.emitFloatingDamage(totalDamageDealt, anyKill, anyHeadshot, lastHitZone);
      if (weapon.pellets > 1) {
        this.poligonLastDamageText = anyHeadshot
          ? `Kafa · ${pelletsHit} saçma -${totalDamageDealt}`
          : `Son Vuruş: ${pelletsHit} saçma -${totalDamageDealt}`;
        this.poligonLastDamageIsHeadshot = anyHeadshot;
      } else if (weapon.zoneDamage && lastHitZone) {
        this.poligonLastDamageText = `${formatHitZoneLabel(lastHitZone)} -${totalDamageDealt}`;
        this.poligonLastDamageIsHeadshot = lastHitZone === 'head';
      } else {
        this.poligonLastDamageText = `Son Vuruş: ${weapon.shortName} -${totalDamageDealt}`;
        this.poligonLastDamageIsHeadshot = anyHeadshot;
      }
    } else if (closestWallHit && closestWallDist < 28) {
      const hitCollider = closestWallHit.colliderId
        ? this.colliderById.get(closestWallHit.colliderId)
        : undefined;
      const surface = hitCollider
        ? resolveColliderSurface(hitCollider.material)
        : resolveImpactSurface(closestWallHit.point, this.mapDef);
      this.audio.playWallImpact(closestWallDist, {
        position: closestWallHit.point,
        surface,
        maxDistance: 30,
      });
    }

    this.pushHudTelemetry();
  }

  private readMoveInput(): {
    forward: number;
    strafe: number;
    sprint: boolean;
    crouch: boolean;
    jump: boolean;
  } {
    if (
      !this.isControlActive() ||
      this.inputBlocked ||
      this.deathFallActive ||
      this.heliIntroActive
    ) {
      return { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false };
    }

    if (this.touchMode) {
      return {
        forward: this.touchForward,
        strafe: this.touchStrafe,
        sprint: this.touchSprint,
        crouch: this.touchCrouch,
        jump: this.touchJump,
      };
    }

    const forward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafe =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const crouch = resolveDesktopCrouchInput(this.crouchToggled);
    const jump = this.keys.has('Space');

    return { forward, strafe, sprint, crouch, jump };
  }

  private getLocalNetPlayer(): PlayerNetState | null {
    if (!this.latestSnapshot) return null;
    for (let i = 0; i < this.latestSnapshot.players.length; i += 1) {
      if (this.latestSnapshot.players[i].id === this.localPlayerId) {
        return this.latestSnapshot.players[i];
      }
    }
    return null;
  }

  private updateWorldGrenadeMeshes(dt: number): void {
    this.ledClockSec += dt;

    let poolIdx = 0;

    if (this.mode === 'poligon') {
      for (
        let i = 0;
        i < this.poligonGrenades.length && poolIdx < WORLD_GRENADE_POOL_SIZE;
        i += 1
      ) {
        const g = this.poligonGrenades[i];
        this.applyWorldGrenadeVisual(this.worldGrenadePool[poolIdx++], g, dt);
      }
    } else {
      for (const track of this.remoteGrenades.values()) {
        if (poolIdx >= WORLD_GRENADE_POOL_SIZE) break;
        if (track.bounceSoundCooldownSec > 0) {
          track.bounceSoundCooldownSec = Math.max(0, track.bounceSoundCooldownSec - dt);
        }
        const stepped = stepGrenadePhysics(track, dt, this.mapDef.colliders);
        track.x = stepped.x;
        track.y = stepped.y;
        track.z = stepped.z;
        track.vx = stepped.vx;
        track.vy = stepped.vy;
        track.vz = stepped.vz;
        track.fuseRemainingMs = Math.max(0, track.fuseRemainingMs - dt * 1000);
        this.applyWorldGrenadeVisual(this.worldGrenadePool[poolIdx++], track, dt);
      }
    }

    for (let i = poolIdx; i < WORLD_GRENADE_POOL_SIZE; i += 1) {
      this.worldGrenadePool[i].group.visible = false;
    }
  }

  private applyWorldGrenadeVisual(
    slot: GrenadeBuildResult,
    g: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      fuseRemainingMs: number;
    },
    dt: number
  ): void {
    slot.group.visible = true;
    slot.group.position.set(g.x, g.y, g.z);

    const speed = Math.hypot(g.vx, g.vy, g.vz);
    if (speed > 0.15) {
      slot.group.rotation.x += dt * speed * 1.4;
      slot.group.rotation.z += dt * speed * 1.1;
    }

    if (slot.ledMesh && slot.ledMaterial) {
      const fuseRatio = Math.max(
        0,
        Math.min(1, g.fuseRemainingMs / (GRENADE_CONFIG.fuseSeconds * 1000))
      );
      const blinkHz = 4 + (1 - fuseRatio) * 8;
      const blinkOn = Math.sin(this.ledClockSec * Math.PI * 2 * blinkHz) > 0;
      slot.ledMesh.visible = blinkOn;
      slot.ledMaterial.color.setHex(fuseRatio < 0.3 ? 0xff7068 : 0xff4d45);
    }
  }

  private readonly frameLoop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));

    // FPS ölçümü (500ms pencere)
    this.fpsFrames += 1;
    if (nowMs - this.fpsWindowStartMs >= 500) {
      this.currentFps = Math.round(
        (this.fpsFrames * 1000) / Math.max(1, nowMs - this.fpsWindowStartMs)
      );
      this.fpsFrames = 0;
      this.fpsWindowStartMs = nowMs;
    }

    if (this.grenadeThrowAnimRemSec > 0) {
      this.grenadeThrowAnimRemSec = Math.max(0, this.grenadeThrowAnimRemSec - dt);
    }
    if (this.meleeSwingHudRemSec > 0) {
      this.meleeSwingHudRemSec = Math.max(0, this.meleeSwingHudRemSec - dt);
    }
    if (this.localFireSprintSuppressSec > 0) {
      this.localFireSprintSuppressSec = Math.max(0, this.localFireSprintSuppressSec - dt);
    }

    // Basılı tutarak sürekli ateş / bıçak (M1911 yarı otomatik olduğundan semiAutoShotConsumed korur)
    const wantFire = this.touchMode ? this.touchFiring : this.firingHeld;
    if (
      wantFire &&
      this.isControlActive() &&
      !this.inputBlocked &&
      !this.deathFallActive &&
      !this.heliIntroActive
    ) {
      this.tryPrimaryAction(nowMs, true);
    }

    // 60 Hz sabit adımlı fizik
    this.physicsAccumSec = Math.min(0.1, this.physicsAccumSec + dt);
    const move = this.readMoveInput();
    const isFiringForPhysics = Boolean(wantFire || this.localFireSprintSuppressSec > 0);
    let localGrounded = true;
    let localSprinting = false;
    let localSliding = false;
    let localSlideKind: SlideKind = 'none';
    let adsEligible = false;
    let activeZoomFactor = 1.0;
    let forceHudPush = false;

    const healAnimDurationSec = this.reducedMotion
      ? HEAL_REDUCED_ANIM_DURATION_SEC
      : HEAL_USE_DURATION_SEC;

    if (this.mode === 'poligon') {
      if (this.poligonIsHealing) {
        this.poligonHealElapsedSec += dt;
        forceHudPush = true;
        if (this.poligonHealElapsedSec >= HEAL_USE_DURATION_SEC) {
          this.poligonIsHealing = false;
          this.poligonHealElapsedSec = 0;
          this.poligonHealResetRemSec = HEAL_INJECTOR_CONFIG.rechargeCooldownMs / 1000;
          this.viewmodel.setHealState(false, 0);
          this.triggerHealCompleteFeedback(HEAL_INJECTOR_CONFIG.healAmount);
        }
      } else if (this.poligonHealResetRemSec > 0) {
        this.poligonHealResetRemSec -= dt;
        if (this.poligonHealResetRemSec <= 0) {
          this.poligonHealResetRemSec = 0;
          this.poligonHealCharges = HEAL_INJECTOR_CONFIG.maxCarry;
          this.healReadyFlashSeq += 1;
          forceHudPush = true;
        }
      }

      if (this.poligonIsReloading) {
        this.poligonReloadRemSec -= dt;
        if (this.poligonReloadRemSec <= 0) {
          if (this.poligonReloadSlot === 'pistol') {
            const loaded = Math.min(
              PISTOL_CONFIG.magazineSize - this.poligonPistolAmmo,
              this.poligonPistolReserveAmmo
            );
            this.poligonPistolAmmo += loaded;
            this.poligonPistolReserveAmmo -= loaded;
          } else {
            const cfg = WEAPONS[this.poligonWeaponId];
            const loaded = Math.min(
              cfg.magazineSize - this.poligonAmmo,
              this.poligonReserveAmmo
            );
            this.poligonAmmo += loaded;
            this.poligonReserveAmmo -= loaded;
          }
          this.poligonIsReloading = false;
          this.poligonReloadRemSec = 0;
        }
      }

      adsEligible = canUseAds({
        held: this.touchMode ? this.touchAdsHeld : this.adsHeld,
        controlActive: this.isControlActive(),
        inputBlocked: this.inputBlocked,
        isAlive: true,
        activeSlot: this.poligonActiveSlot,
        isReloading: this.poligonIsReloading,
        isThrowingGrenade: this.grenadeThrowAnimRemSec > 0,
        isHealing: this.poligonIsHealing,
      });
      activeZoomFactor = getFirearmAdsZoomFactor(
        this.poligonWeaponId,
        this.poligonActiveSlot
      );

      this.poligonState.moveSpeedMultiplier = getSlotMoveSpeedMultiplier(
        this.poligonWeaponId,
        this.poligonActiveSlot
      );

      while (this.physicsAccumSec >= SERVER_TICK_DT) {
        this.physicsAccumSec -= SERVER_TICK_DT;
        const slideEdge = this.slidePressQueued;
        this.slidePressQueued = false;
        this.poligonState = stepPlayerPhysics(
          this.poligonState,
          {
            forward: move.forward,
            strafe: move.strafe,
            walk: false,
            sprint: move.sprint,
            crouch: move.crouch,
            jump: move.jump,
            slide: slideEdge,
            ads: adsEligible,
            firing: isFiringForPhysics,
            yaw: this.yaw,
            pitch: this.pitch,
          },
          SERVER_TICK_DT,
          this.mapDef.colliders
        );
        if (
          !this.poligonState.isCrouching &&
          (move.sprint || move.jump || this.poligonState.isSliding)
        ) {
          this.crouchToggled = false;
          move.crouch = false;
          if (this.touchMode && this.touchCrouch) {
            this.touchCrouch = false;
          }
        }
        this.stepPoligonGrenades(SERVER_TICK_DT);
      }

      localGrounded = this.poligonState.isGrounded;
      localSprinting = this.poligonState.isSprinting;
      localSliding = this.poligonState.isSliding;
      localSlideKind = this.poligonState.slideKind;
      const horizSpeed = Math.hypot(this.poligonState.vx, this.poligonState.vz);

      this.updateWalkCameraAndFootsteps(
        dt,
        this.poligonState.x,
        this.poligonState.y,
        this.poligonState.z,
        horizSpeed,
        this.poligonState.vy,
        this.poligonState.isGrounded,
        this.poligonState.isCrouching,
        this.poligonState.isSprinting,
        this.poligonState.isSliding,
        this.poligonState.slideKind,
        move.crouch
      );

      this.updateFirstPersonCamera(
        dt,
        this.poligonState.x,
        this.poligonState.y,
        this.poligonState.z,
        this.poligonState.isCrouching,
        this.poligonState.isSliding,
        this.poligonState.slideKind,
        this.poligonState.isGrounded,
        this.poligonState.slideDirX,
        this.poligonState.slideDirZ
      );

      const reloadTotal =
        this.poligonReloadSlot === 'pistol'
          ? PISTOL_CONFIG.reloadSeconds
          : WEAPONS[this.poligonWeaponId].reloadSeconds;
      const reloadProgress = this.poligonIsReloading
        ? 1 - this.poligonReloadRemSec / reloadTotal
        : 0;
      this.viewmodel.setVisible(true);
      this.viewmodel.setReloadState(this.poligonIsReloading, reloadProgress);
      this.viewmodel.setHealState(
        this.poligonIsHealing,
        this.poligonIsHealing ? this.poligonHealElapsedSec / healAnimDurationSec : 0
      );
      this.viewmodel.update(
        dt,
        horizSpeed,
        this.poligonState.isGrounded,
        this.poligonState.isCrouching,
        this.poligonState.isSprinting,
        this.poligonState.isSliding,
        move.strafe,
        this.poligonState.vy,
        this.poligonState.slideKind
      );

      this.tmpCamPos.copy(this.camera.position);
      for (let i = 0; i < this.dummies.length; i += 1) {
        this.dummies[i].update(dt, this.tmpCamPos);
      }
    } else {
      const localNet = this.getLocalNetPlayer();

      // Terk Edilmiş Liman helikopter inişi ve 10..15.5 sn uzaklaşma saati
      if (this.heliIntroActive || this.heliIntroExfilRunning) {
        this.heliIntroElapsedSec += dt;
        if (this.heliIntroActive) {
          const maxIntroSec =
            (this.heliIntroTotalMs || PORT_HELI_INTRO_CONFIG.durationMs) / 1000;
          if (this.heliIntroElapsedSec > maxIntroSec) {
            this.heliIntroElapsedSec = maxIntroSec;
          }
          this.heliIntroRemainingMs = Math.max(
            0,
            (this.heliIntroTotalMs || PORT_HELI_INTRO_CONFIG.durationMs) -
              this.heliIntroElapsedSec * 1000
          );
        }
      }

      if (this.heliIntroActive) {
        this.physicsAccumSec = 0;
        this.slidePressQueued = false;
        adsEligible = false;
        activeZoomFactor = 1.0;

        const t = this.heliIntroElapsedSec;
        const myTeam: TeamId = localNet?.team ?? this.localTeam ?? 'red';
        const introPose = evaluateHeliIntroPose(
          myTeam,
          this.heliIntroSlotIndex,
          t,
          this.mapDef.id
        );
        this.heliIntroPhase = introPose.phase;

        // Ses & olay zamanlaması (v1.7.0 4 fazlı 12.5 sn sinematik tek seferlik tetikleyiciler)
        if (!this.heliDoorOpenPlayed && t >= PORT_HELI_INTRO_CONFIG.doorOpenStartSec) {
          this.heliDoorOpenPlayed = true;
          this.audio.playEquipClick();
        }
        if (!this.heliRopeDeployPlayed && t >= PORT_HELI_INTRO_CONFIG.approachEndSec) {
          this.heliRopeDeployPlayed = true;
          this.audio.playHeliRopeDeploy();
        }
        if (
          !this.heliRopeSlideStarted &&
          (t >= PORT_HELI_INTRO_CONFIG.stepOutEndSec || introPose.player.ropeGripActive)
        ) {
          this.heliRopeSlideStarted = true;
          this.audio.startHeliRopeSlide();
        }
        // Oyuncunun kendi slotu yere bastığı anda (-0.095 m dip + yüzey iniş darbesi)
        if (
          !this.heliLocalLanded &&
          (introPose.player.landingImpact01 > 0.01 ||
            t >= PORT_HELI_INTRO_CONFIG.descentEndSec)
        ) {
          this.heliLocalLanded = true;
          this.audio.stopHeliRopeSlide();
          this.audio.playLandingImpact(0.95, {
            surface: getDefaultMapSurface(this.mapDef.id),
          });
          if (!this.reducedMotion) {
            this.cameraLandingDip = -0.095;
          }
        }
        if (!this.heliTouchdownHandled && t >= PORT_HELI_INTRO_CONFIG.descentEndSec) {
          this.heliTouchdownHandled = true;
          this.audio.stopHeliRopeSlide();
          this.audio.setIntroMusicActive(false);
        }
        if (!this.heliEquipClickPlayed && t >= 12.0) {
          this.heliEquipClickPlayed = true;
          this.audio.playEquipClick();
        }

        // Yere iniş diz çökmesi sönümleme
        if (this.reducedMotion) {
          this.cameraLandingDip = 0;
        } else if (this.cameraLandingDip !== 0) {
          this.cameraLandingDip *= Math.exp(-CAMERA_BOB_DAMP_RATE * dt);
          if (Math.abs(this.cameraLandingDip) < 0.0001) {
            this.cameraLandingDip = 0;
          }
        }

        // 1P kamera hissi: Faz 1 kabin titreşimi + %25 helikopter roll, Faz 2 kapı çıkışı, Faz 3 halat salınımı & iniş roll
        let vibY = 0;
        let vibPitch = 0;
        let vibRoll = 0;
        let swayX = 0;
        if (!this.reducedMotion) {
          if (t < PORT_HELI_INTRO_CONFIG.approachEndSec) {
            vibY = Math.sin(t * 26) * 0.011;
            vibPitch = Math.cos(t * 23) * 0.003;
            vibRoll = Math.sin(t * 19) * 0.004 + introPose.helicopter.roll * 0.25;
          } else if (t < PORT_HELI_INTRO_CONFIG.stepOutEndSec) {
            vibY = Math.sin(t * 22) * 0.008;
            vibPitch = Math.cos(t * 18) * 0.0025;
            vibRoll = introPose.helicopter.roll * 0.2;
          } else if (t < PORT_HELI_INTRO_CONFIG.descentEndSec) {
            const descentEnv = Math.sin(
              Math.max(0, Math.min(1, introPose.player.descentProgress01)) * Math.PI
            );
            swayX = Math.sin(t * 2.9) * 0.022 * descentEnv;
            vibRoll =
              Math.sin(t * 2.9) * 0.012 * descentEnv +
              introPose.player.landingImpact01 * 0.014;
            vibPitch = Math.cos(t * 4.2) * 0.005 * descentEnv;
          } else {
            vibRoll = introPose.player.landingImpact01 * 0.014;
          }
        }

        this.camera.position.set(
          introPose.player.x + swayX,
          introPose.player.y + PLAYER_PHYSICS.standingEyeHeight + vibY + this.cameraLandingDip,
          introPose.player.z
        );
        this.camera.rotation.set(
          clampPitch(this.pitch + vibPitch),
          this.yaw,
          vibRoll
        );

        // Silah Viewmodel: 0..11.8 sn gizli (eller kabin/halatta), 11.8..12.5 sn yukarı çekiş
        if (t < PORT_HELI_INTRO_CONFIG.descentEndSec) {
          this.viewmodel.setIntroRaiseProgress(0);
        } else {
          const raiseProgress = Math.max(
            0,
            Math.min(1, (t - PORT_HELI_INTRO_CONFIG.descentEndSec) / 0.7)
          );
          this.viewmodel.setIntroRaiseProgress(raiseProgress);
          this.viewmodel.setVisible(true);
        }
        this.viewmodel.update(dt, 0, true, false, false, false, 0, 0);

        // İniş sırasında etrafa bakış açısını periyodik olarak sunucuya ilet (~20 Hz)
        this.heliIntroInputAccumSec += dt;
        if (this.heliIntroInputAccumSec >= 0.05) {
          this.heliIntroInputAccumSec = 0;
          this.callbacks.onSendInput?.({
            seq: this.prediction.nextSequence(),
            dt: SERVER_TICK_DT,
            forward: 0,
            strafe: 0,
            sprint: false,
            walk: false,
            crouch: false,
            jump: false,
            slide: false,
            ads: false,
            firing: false,
            yaw: this.yaw,
            pitch: this.pitch,
          });
        }
      } else if (this.deathFallActive) {
        this.physicsAccumSec = 0;
        this.slidePressQueued = false;
        adsEligible = false;
        activeZoomFactor = 1.0;

        this.deathFallElapsedSec = Math.max(
          this.deathFallElapsedSec + dt,
          (nowMs - this.deathFallStartedAtMs) / 1000
        );
        const soundAt = this.reducedMotion
          ? DEATH_FALL_REDUCED_SOUND_AT_SEC
          : DEATH_FALL_SOUND_AT_SEC;
        if (!this.deathFallSoundPlayed && this.deathFallElapsedSec >= soundAt) {
          this.deathFallSoundPlayed = true;
          this.audio.playDeathFall();
        }

        const fall = evaluateDeathFall1P(
          this.deathFallElapsedSec,
          this.deathFallStartEyeY,
          this.deathFallStartPitch,
          this.deathFallSide,
          this.reducedMotion
        );
        this.deathFallProgress = fall.progress01;
        this.deathFallVignetteOpacity = fall.vignetteOpacity;

        this.camera.position.set(
          this.deathFallPosX,
          this.deathFallPosY + fall.eyeHeight,
          this.deathFallPosZ
        );
        this.camera.rotation.set(
          clampPitch(fall.pitchRad),
          this.deathFallYaw,
          fall.rollRad
        );
        this.viewmodel.setDeathFallDrop(
          fall.weaponDropY,
          fall.weaponDropPitch,
          fall.weaponVisible
        );
        this.viewmodel.update(dt, 0, true, false, false, false, 0, 0);
        forceHudPush = true;

        if (fall.progress01 >= 1) {
          this.deathFallActive = false;
          this.deathFallCompleted = true;
          this.viewmodel.setVisible(false);
          this.viewmodel.setDeathFallDrop(0, 0, true);
        }
      } else if (
        localNet &&
        localNet.isAlive &&
        !localNet.awaitingDeploy
      ) {
        const serverHealing = Boolean(localNet.isHealing);
        if (this.mpLocalHealActive) {
          this.mpLocalHealElapsedSec += dt;
          forceHudPush = true;
          if (nowMs >= this.mpHealGraceUntilMs && !serverHealing) {
            this.mpLocalHealActive = false;
            this.mpLocalHealElapsedSec = 0;
          }
        } else if (serverHealing) {
          this.mpLocalHealActive = true;
          this.mpLocalHealElapsedSec = Math.max(
            0,
            HEAL_USE_DURATION_SEC - (localNet.healRemainingMs ?? 0) / 1000
          );
          forceHudPush = true;
        }
        const effectiveHealing = this.mpLocalHealActive || serverHealing;

        const effectiveSlot = this.getEffectiveMpActiveSlot(localNet);
        adsEligible = canUseAds({
          held: this.touchMode ? this.touchAdsHeld : this.adsHeld,
          controlActive: this.isControlActive(),
          inputBlocked: this.inputBlocked,
          isAlive: true,
          activeSlot: effectiveSlot,
          isReloading: localNet.isReloading,
          isThrowingGrenade: this.grenadeThrowAnimRemSec > 0,
          isHealing: effectiveHealing,
        });
        activeZoomFactor = getFirearmAdsZoomFactor(localNet.weaponId, effectiveSlot);

        const speedMult = getSlotMoveSpeedMultiplier(
          localNet.weaponId,
          effectiveSlot,
          Boolean(localNet.carryingFlag)
        );
        while (this.physicsAccumSec >= SERVER_TICK_DT) {
          this.physicsAccumSec -= SERVER_TICK_DT;
          const slideEdge = this.slidePressQueued;
          this.slidePressQueued = false;
          const packet = this.prediction.applyLocalStep(
            {
              dt: SERVER_TICK_DT,
              forward: move.forward,
              strafe: move.strafe,
              walk: false,
              sprint: move.sprint,
              crouch: move.crouch,
              jump: move.jump,
              slide: slideEdge,
              ads: adsEligible,
              firing: isFiringForPhysics,
              yaw: this.yaw,
              pitch: this.pitch,
            },
            speedMult
          );
          const steppedState = this.prediction.getState();
          if (
            !steppedState.isCrouching &&
            (move.sprint || move.jump || steppedState.isSliding)
          ) {
            this.crouchToggled = false;
            move.crouch = false;
            if (this.touchMode && this.touchCrouch) {
              this.touchCrouch = false;
            }
          }
          this.callbacks.onSendInput?.(packet);
        }

        this.prediction.decayRenderOffset(dt);
        const st = this.prediction.getState();
        const pos = this.prediction.getRenderPosition();
        const horizSpeed = Math.hypot(st.vx, st.vz);
        localGrounded = st.isGrounded;
        localSprinting = st.isSprinting;
        localSliding = st.isSliding;
        localSlideKind = st.slideKind;

        this.updateWalkCameraAndFootsteps(
          dt,
          pos.x,
          pos.y,
          pos.z,
          horizSpeed,
          st.vy,
          st.isGrounded,
          st.isCrouching,
          st.isSprinting,
          st.isSliding,
          st.slideKind,
          move.crouch
        );
        this.updateFirstPersonCamera(
          dt,
          pos.x,
          pos.y,
          pos.z,
          st.isCrouching,
          st.isSliding,
          st.slideKind,
          st.isGrounded,
          st.slideDirX,
          st.slideDirZ
        );

        const reloadProgress = localNet.isReloading
          ? 1 - localNet.reloadRemainingMs / this.lastReloadTotalMs
          : 0;
        const healAnimP = effectiveHealing
          ? this.mpLocalHealElapsedSec / healAnimDurationSec
          : 0;
        this.viewmodel.setReloadState(localNet.isReloading, reloadProgress);
        this.viewmodel.setHealState(effectiveHealing, healAnimP);
        this.viewmodel.update(
          dt,
          horizSpeed,
          st.isGrounded,
          st.isCrouching,
          st.isSprinting,
          st.isSliding,
          move.strafe,
          st.vy,
          st.slideKind
        );
      } else {
        this.physicsAccumSec = 0;
        this.slidePressQueued = false;
        this.smoothSlideRoll = 0;
        if (this.prevLocalSliding) {
          this.prevLocalSliding = false;
          this.audio.stopSlide('local', true);
        }
        this.resetWalkCameraState();
        adsEligible = false;
        activeZoomFactor = 1.0;
        if (this.deathFallCompleted && localNet && !localNet.awaitingDeploy) {
          // Ölüm düşüşü bittikten sonra yeniden doğana dek kamera zeminde dinlenir
          const endPose = evaluateDeathFall1P(
            1,
            this.deathFallStartEyeY,
            this.deathFallStartPitch,
            this.deathFallSide,
            this.reducedMotion
          );
          this.camera.position.set(
            this.deathFallPosX,
            this.deathFallPosY + endPose.eyeHeight,
            this.deathFallPosZ
          );
          this.camera.rotation.set(
            clampPitch(endPose.pitchRad),
            this.deathFallYaw,
            endPose.rollRad
          );
        } else if (localNet) {
          const eyeY = getPlayerEyeHeight(false);
          this.camera.position.set(localNet.x, localNet.y + eyeY, localNet.z);
          this.camera.rotation.set(0, localNet.yaw, 0);
        } else if (this.mapDef.id === 'snow_base') {
          this.camera.position.set(-34.0, 9.5, 28.0);
          this.camera.lookAt(0.0, 2.8, 0.0);
        } else if (this.mapDef.id === 'desert') {
          this.camera.position.set(-22.0, 5.2, -19.5);
          this.camera.lookAt(-36.0, 2.8, 2.0);
        } else if (this.mapDef.id === 'abandoned_port') {
          this.camera.position.set(-18.5, 5.2, -31.5);
          this.camera.lookAt(6.0, 2.4, 1.5);
        } else {
          this.camera.position.set(0, 4.4, -12);
          this.camera.lookAt(0, 1.2, 0);
        }
      }

      // Helikopter 3D sahnesi ve 3D pervane sesi (0..15.5 sn, çatışma başladıktan sonra da uzaklaşma devam eder)
      if (this.heliIntroScene && this.heliIntroExfilRunning) {
        this.heliIntroScene.update(this.heliIntroElapsedSec, dt, {
          red: this.heliActiveSlotsRed,
          blue: this.heliActiveSlotsBlue,
        });

        const myTeam: TeamId = localNet?.team ?? this.localTeam ?? 'red';
        const heliPose = evaluateHeliIntroPose(
          myTeam,
          0,
          this.heliIntroElapsedSec,
          this.mapDef.id
        ).helicopter;
        let rotorGainScale = 1.0;
        if (this.heliIntroElapsedSec > PORT_HELI_INTRO_CONFIG.exfilStartSec) {
          const exfilT = Math.max(
            0,
            Math.min(
              1,
              (this.heliIntroElapsedSec - PORT_HELI_INTRO_CONFIG.exfilStartSec) /
                (PORT_HELI_INTRO_CONFIG.exfilEndSec - PORT_HELI_INTRO_CONFIG.exfilStartSec)
            )
          );
          rotorGainScale = Math.max(0, 1 - exfilT);
        }
        this.audio.updateHeliRotorLoop(
          { x: heliPose.x, y: heliPose.y, z: heliPose.z },
          rotorGainScale
        );

        if (this.heliIntroScene.isFinished(this.heliIntroElapsedSec)) {
          this.audio.stopHeliRotorLoop(true);
          this.scene.remove(this.heliIntroScene.group);
          this.heliIntroScene.dispose();
          this.heliIntroScene = null;
          this.heliIntroExfilRunning = false;
        }
      }

      // v1.8.0 CTF 3D bayrak kaidesi, dalgalanma ve düşmüş bayrak halkası güncellemesi
      if (this.ctfVisuals && this.latestSnapshot?.ctf) {
        this.ctfVisuals.update(this.latestSnapshot.ctf, dt, this.reducedMotion);
      }

      // Diğer oyuncuların pürüzsüz interpolasyonu, 3P ölüm devrilmesi ve 3D ayak sesleri
      const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
      const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
      const snapPlayers = this.latestSnapshot?.players;
      for (const [id, rig] of this.remoteRigs.entries()) {
        if (this.interpolator.sample(id, renderServerTimeMs, this.tmpPose)) {
          this.tmpRigPose.x = this.tmpPose.x;
          this.tmpRigPose.y = this.tmpPose.y;
          this.tmpRigPose.z = this.tmpPose.z;
          this.tmpRigPose.vx = this.tmpPose.vx;
          this.tmpRigPose.vz = this.tmpPose.vz;
          this.tmpRigPose.speedHoriz = this.tmpPose.speedHoriz;
          this.tmpRigPose.yaw = this.tmpPose.yaw;
          this.tmpRigPose.pitch = this.tmpPose.pitch;
          this.tmpRigPose.isCrouching = this.tmpPose.isCrouching;
          this.tmpRigPose.isSprinting = this.tmpPose.isSprinting;
          this.tmpRigPose.isSliding = this.tmpPose.isSliding;
          this.tmpRigPose.slideKind = this.tmpPose.slideKind;
          this.tmpRigPose.slideDirX = this.tmpPose.slideDirX;
          this.tmpRigPose.slideDirZ = this.tmpPose.slideDirZ;
          this.tmpRigPose.isGrounded = this.tmpPose.isGrounded;
          this.tmpRigPose.isAlive = this.tmpPose.isAlive;
          this.tmpRigPose.awaitingDeploy = this.tmpPose.awaitingDeploy;
          this.tmpRigPose.spawnProtected = this.tmpPose.spawnProtected;
          this.tmpRigPose.heliIntro = undefined;

          if (this.heliIntroActive && snapPlayers) {
            let remoteNet: PlayerNetState | null = null;
            for (let si = 0; si < snapPlayers.length; si += 1) {
              if (snapPlayers[si].id === id) {
                remoteNet = snapPlayers[si];
                break;
              }
            }
            if (remoteNet && remoteNet.isAlive && typeof remoteNet.introSlotIndex === 'number') {
              const rPose = evaluateHeliIntroPose(
                remoteNet.team,
                remoteNet.introSlotIndex,
                this.heliIntroElapsedSec,
                this.mapDef.id
              );
              this.tmpRigPose.x = rPose.player.x;
              this.tmpRigPose.y = rPose.player.y;
              this.tmpRigPose.z = rPose.player.z;
              this.tmpRigPose.vx = 0;
              this.tmpRigPose.vz = 0;
              this.tmpRigPose.speedHoriz = 0;
              this.tmpRigPose.isGrounded = rPose.player.y <= 0.05;
              this.tmpRigPose.isCrouching = false;
              this.tmpRigPose.isSprinting = false;
              this.tmpRigPose.isSliding = false;
              this.tmpRigPose.slideKind = 'none';
              this.tmpRigPose.slideDirX = 0;
              this.tmpRigPose.slideDirZ = 0;
              this.tmpRemoteHeliIntro.active = true;
              this.tmpRemoteHeliIntro.phase = rPose.phase;
              this.tmpRemoteHeliIntro.ropeGripActive = rPose.player.ropeGripActive;
              this.tmpRemoteHeliIntro.landingImpact01 = rPose.player.landingImpact01;
              this.tmpRigPose.heliIntro = this.tmpRemoteHeliIntro;
            }
          }
          rig.update(dt, this.tmpRigPose);

          // v1.9.1 Uzak oyuncu 3D kayma sürtünme sesi (sprint 24 m / walk 18 m menzil, cancel'da yumuşak kesim)
          const wasRemoteSliding = this.remoteSlidingStates.get(id) ?? false;
          const isRemoteSliding =
            !this.heliIntroActive &&
            this.tmpPose.isAlive &&
            !this.tmpPose.awaitingDeploy &&
            this.tmpPose.isSliding;
          const distToCam = Math.hypot(
            this.tmpPose.x - this.camera.position.x,
            this.tmpPose.y - this.camera.position.y,
            this.tmpPose.z - this.camera.position.z
          );
          if (!wasRemoteSliding && isRemoteSliding) {
            const remoteSlideKind: SlideKind =
              this.tmpPose.slideKind === 'walk' ? 'walk' : 'sprint';
            const remoteSlideMaxDist = remoteSlideKind === 'walk' ? 18 : 24;
            if (distToCam <= remoteSlideMaxDist) {
              const surface = resolveSurfaceMaterial(
                this.tmpPose.x,
                this.tmpPose.y,
                this.tmpPose.z,
                this.mapDef
              );
              this.audio.playSlideStart(
                surface,
                {
                  position: {
                    x: this.tmpPose.x,
                    y: this.tmpPose.y,
                    z: this.tmpPose.z,
                  },
                  surface,
                  maxDistance: remoteSlideMaxDist,
                },
                id,
                remoteSlideKind
              );
            }
          } else if (wasRemoteSliding && !isRemoteSliding) {
            this.audio.stopSlide(id, true);
          }
          this.remoteSlidingStates.set(id, isRemoteSliding);

          // v1.9.0 Uzak oyuncu 3D yürüyüş (22 m) & sprint (28 m) ayak sesi; crouch ve slide sessiz
          if (
            !this.heliIntroActive &&
            this.tmpPose.isAlive &&
            !this.tmpPose.awaitingDeploy &&
            this.tmpPose.isGrounded &&
            !this.tmpPose.isCrouching &&
            !this.tmpPose.isSliding &&
            this.tmpPose.speedHoriz >= FOOTSTEP_MIN_SPEED
          ) {
            const isRemoteSprint = this.tmpPose.isSprinting;
            const maxDist = isRemoteSprint ? 28 : 22;
            const stride = isRemoteSprint
              ? SPRINT_STEP_STRIDE_METERS
              : WALK_STEP_STRIDE_METERS;
            if (distToCam <= maxDist) {
              const accum =
                (this.remoteStepDistances.get(id) ?? 0) + this.tmpPose.speedHoriz * dt;
              if (accum >= stride) {
                this.remoteStepDistances.set(id, accum % stride);
                const surface = resolveSurfaceMaterial(
                  this.tmpPose.x,
                  this.tmpPose.y,
                  this.tmpPose.z,
                  this.mapDef
                );
                this.audio.playFootstep(isRemoteSprint ? 'sprint' : 'walk', {
                  position: {
                    x: this.tmpPose.x,
                    y: this.tmpPose.y,
                    z: this.tmpPose.z,
                  },
                  surface,
                  maxDistance: maxDist,
                });
              } else {
                this.remoteStepDistances.set(id, accum);
              }
            }
          } else {
            this.remoteStepDistances.set(id, 0);
          }
        }
      }
    }

    // Silah bazlı ADS yumuşak geçiş (~95 ms, ADS_LERP_RATE = 30; reducedMotion: 60)
    this.currentActiveZoom = activeZoomFactor;
    const adsRate = this.reducedMotion ? 60 : ADS_LERP_RATE;
    const adsStep = 1 - Math.exp(-adsRate * dt);
    const targetAds = adsEligible ? 1 : 0;
    this.adsBlend += (targetAds - this.adsBlend) * adsStep;
    if (targetAds === 0 && this.adsBlend < 0.004) this.adsBlend = 0;
    if (targetAds === 1 && this.adsBlend > 0.996) this.adsBlend = 1;

    this.viewmodel.setAdsBlend(this.adsBlend);

    // v1.3.0 Barrett M82 Tam Ekran Dürbün: adsBlend > 0.55 iken 1P model gizlenir & optik tık çalar
    const scopeWeaponId =
      this.mode === 'poligon' ? this.poligonWeaponId : this.mpLocalWeaponId;
    const scopeSlot =
      this.mode === 'poligon'
        ? this.poligonActiveSlot
        : (this.getLocalNetPlayer()
            ? this.getEffectiveMpActiveSlot(this.getLocalNetPlayer()!)
            : this.mpLocalActiveSlot);
    const sniperScopeActive =
      !this.deathFallActive &&
      adsEligible &&
      scopeSlot === 'primary' &&
      scopeWeaponId === 'sniper' &&
      this.adsBlend > SNIPER_SCOPE_ADS_THRESHOLD;
    if (sniperScopeActive !== this.prevSniperScopeActive) {
      this.prevSniperScopeActive = sniperScopeActive;
      this.audio.playScopeToggle(sniperScopeActive);
      forceHudPush = true;
    }
    this.viewmodel.setScopeHidden(sniperScopeActive);

    const targetFov = computeDynamicTargetFovDeg(
      adsEligible,
      activeZoomFactor,
      localSprinting,
      localSliding,
      this.reducedMotion,
      localSlideKind
    );
    const fovRate =
      adsEligible || this.adsBlend > 0.05
        ? adsRate
        : localSliding
          ? 18
          : localSprinting
            ? 10
            : 12;
    const fovStep = 1 - Math.exp(-fovRate * dt);
    this.currentFov += (targetFov - this.currentFov) * fovStep;
    if (Math.abs(this.currentFov - targetFov) < 0.02) {
      this.currentFov = targetFov;
    }
    if (Math.abs(this.currentFov - this.lastAppliedFov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
      this.lastAppliedFov = this.currentFov;
    }

    // Dünya el bombaları (Poligon + Çok Oyunculu)
    this.updateWorldGrenadeMeshes(dt);

    // Havada (+20px) yumuşak nişangah genişleme
    const targetAirSpread = localGrounded ? 0 : AIR_CROSSHAIR_SPREAD_PX;
    const airRate = localGrounded ? 18 : 12;
    this.airSpreadPx += (targetAirSpread - this.airSpreadPx) * Math.min(1, dt * airRate);
    if (localGrounded && this.airSpreadPx < 0.05) {
      this.airSpreadPx = 0;
    }

    // Efekt zamanlayıcıları
    this.effects.update(dt);
    this.crosshairKickPx = Math.max(0, this.crosshairKickPx - dt * 42);

    if (this.hitmarkerRemainingSec > 0) {
      this.hitmarkerRemainingSec -= dt;
      if (this.hitmarkerRemainingSec <= 0) {
        this.hitmarkerKind = 'none';
        this.hitmarkerIsHeadshot = false;
      }
    }

    if (this.damageIndicatorRemSec > 0) {
      this.damageIndicatorRemSec = Math.max(0, this.damageIndicatorRemSec - dt);
    }

    if (this.damageCornerPeak > 0) {
      this.damageCornerElapsedSec += dt;
      if (this.damageCornerElapsedSec <= this.damageCornerRiseSec) {
        const riseT =
          this.damageCornerElapsedSec / Math.max(0.001, this.damageCornerRiseSec);
        this.damageCornerOpacity = Math.max(
          this.damageCornerOpacity,
          this.damageCornerPeak * riseT
        );
      } else {
        const decayElapsed = this.damageCornerElapsedSec - this.damageCornerRiseSec;
        const decayT = Math.min(
          1,
          decayElapsed / Math.max(0.01, this.damageCornerDecaySec)
        );
        const eased = Math.pow(1 - decayT, 2.2);
        this.damageCornerOpacity = this.damageCornerPeak * eased;
        if (decayT >= 1 || this.damageCornerOpacity < 0.004) {
          this.damageCornerOpacity = 0;
          this.damageCornerPeak = 0;
        }
      }
    }

    // v0.7 Yeşil iyileşme köşe parıltısı (0.42 sn: 80 ms yükseliş + 340 ms yumuşak sönüm)
    if (this.healCornerActive) {
      this.healCornerElapsedSec += dt;
      const peakOp = this.reducedMotion ? 0.45 : 0.85;
      if (this.healCornerElapsedSec <= HEAL_CORNER_RISE_SEC) {
        this.healCornerOpacity =
          peakOp * (this.healCornerElapsedSec / HEAL_CORNER_RISE_SEC);
      } else {
        const decayT = Math.min(
          1,
          (this.healCornerElapsedSec - HEAL_CORNER_RISE_SEC) /
            (HEAL_CORNER_TOTAL_SEC - HEAL_CORNER_RISE_SEC)
        );
        this.healCornerOpacity = peakOp * Math.pow(1 - decayT, 1.8);
        if (decayT >= 1 || this.healCornerOpacity < 0.004) {
          this.healCornerOpacity = 0;
          this.healCornerActive = false;
        }
      }
      forceHudPush = true;
    }

    if (this.screenShakeRemSec > 0) {
      this.screenShakeRemSec = Math.max(0, this.screenShakeRemSec - dt);
      if (this.screenShakeRemSec <= 0) {
        this.screenShakeAmp = 0.012;
      }
    }

    // 3D Dinleyici konum ve yön senkronu (sıfır tahsis)
    this.camera.updateMatrixWorld();
    this.camera.getWorldDirection(this.tmpListenerForward);
    this.tmpListenerUp.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListener(
      this.camera.position,
      this.tmpListenerForward,
      this.tmpListenerUp
    );

    // 3D Çizim
    this.renderer.render(this.scene, this.camera);

    // v1.8.0 CTF 3D ekran-içi işaretçi projeksiyonu (sıfır React re-render)
    if (this.mode === 'multiplayer' && this.mpMatchMode === 'capture_the_flag') {
      this.updateCtfWorldMarkers();
    }

    // Sol Üst Kare Taktik Mini Harita (saf Canvas 2D, sıfır React re-render)
    this.renderMinimap(performance.now());

    // ~20 Hz React HUD senkronu (ölüm düşüşünde pürüzsüz vinyet + anında overlay geçişi)
    this.hudAccumSec += dt;
    if (forceHudPush || this.hudAccumSec >= HUD_PUSH_INTERVAL_SEC) {
      this.hudAccumSec = 0;
      this.pushHudTelemetry();
    }

    this.rafId = window.requestAnimationFrame(this.frameLoop);
  };

  private updateWalkCameraAndFootsteps(
    dt: number,
    x: number,
    y: number,
    z: number,
    horizSpeed: number,
    verticalVel: number,
    isGrounded: boolean,
    isCrouching: boolean,
    isSprinting: boolean,
    isSliding: boolean,
    slideKind: SlideKind,
    inputCrouch: boolean
  ): void {
    // 0. v1.9.1 Yerel BO7 Kayma sürtünme sesi (sprint vs walk ayrımı, bitiş/iptalde 60 ms yumuşak kes)
    if (!this.prevLocalSliding && isSliding) {
      const slideSurface = resolveSurfaceMaterial(x, y, z, this.mapDef);
      this.audio.playSlideStart(
        slideSurface,
        undefined,
        'local',
        slideKind === 'walk' ? 'walk' : 'sprint'
      );
    } else if (this.prevLocalSliding && !isSliding) {
      this.audio.stopSlide('local', true);
    }
    this.prevLocalSliding = isSliding;

    // 1. Havadan yere iniş oturması (cameraLandingDip, max -0.055 m) + zemin bazlı iniş darbe sesi
    if (!isGrounded) {
      if (verticalVel < 0) {
        this.cameraPeakFallSpeed = Math.max(
          this.cameraPeakFallSpeed,
          Math.abs(verticalVel)
        );
      }
    } else {
      if (!this.cameraWasGrounded) {
        const impactStrength = Math.max(
          0.25,
          Math.min(1, Math.max(this.cameraPeakFallSpeed, 3.0) / 11.5)
        );
        if (!this.reducedMotion) {
          this.cameraLandingDip = -CAMERA_LANDING_DIP_MAX * impactStrength;
        }
        const landSurface = resolveSurfaceMaterial(x, y, z, this.mapDef);
        this.audio.playLandingImpact(impactStrength, { surface: landSurface });
        this.cameraPeakFallSpeed = 0;
      }
      if (this.reducedMotion) {
        this.cameraLandingDip = 0;
      } else if (this.cameraLandingDip !== 0) {
        this.cameraLandingDip *= Math.exp(-CAMERA_BOB_DAMP_RATE * dt);
        if (Math.abs(this.cameraLandingDip) < 0.0001) {
          this.cameraLandingDip = 0;
        }
      }
    }
    this.cameraWasGrounded = isGrounded;

    // 2. Adım fazı ilerlemesi & zemin bazlı yürüyüş (2.0 m) / sprint (1.82 m) ayak sesi;
    // crouch oyundaki tek sessiz harekettir, slide sürtünme sesi kullanır.
    const stance: WalkCameraBobStance = isSliding
      ? 'slide'
      : isCrouching
        ? 'crouch'
        : isSprinting
          ? 'sprint'
          : 'walk';
    const footstepStance: WalkCameraBobStance = isSliding
      ? 'slide'
      : isCrouching || inputCrouch
        ? 'crouch'
        : isSprinting
          ? 'sprint'
          : 'walk';

    if (!isSliding && isGrounded && horizSpeed > 0.15) {
      const stride =
        footstepStance === 'sprint' ? SPRINT_STEP_STRIDE_METERS : WALK_STEP_STRIDE_METERS;
      const prevBucket = Math.floor((this.walkBobPhase - 0.75 * Math.PI) / Math.PI);
      this.walkBobPhase += dt * (horizSpeed / stride) * Math.PI;
      const nextBucket = Math.floor((this.walkBobPhase - 0.75 * Math.PI) / Math.PI);
      if (
        nextBucket > prevBucket &&
        shouldPlayFootstep(footstepStance, isGrounded, horizSpeed)
      ) {
        const stepSurface = resolveSurfaceMaterial(x, y, z, this.mapDef);
        this.audio.playFootstep(footstepStance === 'sprint' ? 'sprint' : 'walk', {
          surface: stepSurface,
        });
      }
    }

    // 3. Yürüyüş/koşu kamerası hedef salınımı & yumuşak başlama/durma sönümü (exp(-12 * dt))
    const targetBob = evaluateWalkCameraBob({
      phase: this.walkBobPhase,
      speedHoriz: horizSpeed,
      isGrounded,
      stance,
      adsBlend: this.adsBlend,
      reducedMotion: this.reducedMotion,
    });
    const blend = 1 - Math.exp(-CAMERA_BOB_DAMP_RATE * dt);
    this.camBobOffsetX += (targetBob.offsetX - this.camBobOffsetX) * blend;
    this.camBobOffsetY += (targetBob.offsetY - this.camBobOffsetY) * blend;
    this.camBobRoll += (targetBob.rollRad - this.camBobRoll) * blend;
    this.camBobPitch += (targetBob.pitchRad - this.camBobPitch) * blend;

    if (Math.abs(this.camBobOffsetX) < 1e-5) this.camBobOffsetX = 0;
    if (Math.abs(this.camBobOffsetY) < 1e-5) this.camBobOffsetY = 0;
    if (Math.abs(this.camBobRoll) < 1e-5) this.camBobRoll = 0;
    if (Math.abs(this.camBobPitch) < 1e-5) this.camBobPitch = 0;
  }

  private updateFirstPersonCamera(
    dt: number,
    x: number,
    y: number,
    z: number,
    isCrouching: boolean,
    isSliding: boolean,
    slideKind: SlideKind,
    isGrounded: boolean,
    slideDirX: number,
    slideDirZ: number
  ): void {
    const targetEye = getPlayerEyeHeight(isCrouching, isSliding);
    const eyeRate = isSliding ? (slideKind === 'walk' ? 16 : 18) : 16;
    this.smoothEyeHeight += (targetEye - this.smoothEyeHeight) * Math.min(1, dt * eyeRate);

    // v1.9.1 Yönlü BO7 kayma kamera yatışı (sprint ±7° / walk ±4°, reducedMotion 0°, bitince 14 rad/s toparlanma)
    const targetSlideRoll = isSliding
      ? computeSlideCameraRollRad(
          this.yaw,
          slideDirX,
          slideDirZ,
          this.adsBlend,
          this.reducedMotion,
          slideKind === 'walk' ? 'walk' : 'sprint'
        )
      : 0;
    const slideRollRate = isSliding ? 18 : 14;
    this.smoothSlideRoll +=
      (targetSlideRoll - this.smoothSlideRoll) * (1 - Math.exp(-slideRollRate * dt));
    if (!isSliding && Math.abs(this.smoothSlideRoll) < 0.0005) {
      this.smoothSlideRoll = 0;
    }

    // 1P Basamak Kamera Yumuşatması: yerdeyken |Δy| <= 0.38 m basamak geçişlerinde ~60 ms yumuşatma,
    // doğuş / teleport / zıplama / yüksek düşüşte anında oturma.
    if (this.smoothBaseY === null) {
      this.smoothBaseY = y;
    } else {
      const deltaY = y - this.smoothBaseY;
      if (isGrounded && this.prevStepCameraGrounded && Math.abs(deltaY) <= 0.38) {
        const stepBlend = 1 - Math.exp(-dt * 18);
        this.smoothBaseY += deltaY * stepBlend;
        if (Math.abs(y - this.smoothBaseY) < 0.0005) {
          this.smoothBaseY = y;
        }
      } else {
        this.smoothBaseY = y;
      }
    }
    this.prevStepCameraGrounded = isGrounded;

    let shakePitch = 0;
    let shakeRoll = 0;
    if (this.screenShakeRemSec > 0 && !this.reducedMotion) {
      const intensity =
        (this.screenShakeRemSec / Math.max(0.01, this.screenShakeTotalSec)) *
        this.screenShakeAmp;
      shakePitch = (Math.random() * 2 - 1) * intensity;
      shakeRoll = (Math.random() * 2 - 1) * intensity;
    }

    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    this.camera.position.set(
      x + rightX * this.camBobOffsetX,
      this.smoothBaseY + this.smoothEyeHeight + this.camBobOffsetY + this.cameraLandingDip,
      z + rightZ * this.camBobOffsetX
    );
    this.camera.rotation.set(
      clampPitch(this.pitch + this.camBobPitch + shakePitch),
      this.yaw,
      this.camBobRoll + this.smoothSlideRoll + shakeRoll
    );
  }

  private computeDamageAngle(playerX: number, playerZ: number): number | null {
    if (this.damageIndicatorRemSec <= 0) return null;
    const dx = this.damageAttackerX - playerX;
    const dz = this.damageAttackerZ - playerZ;
    const fwdDot = dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw);
    const rightDot = dx * Math.cos(this.yaw) + dz * -Math.sin(this.yaw);
    return Math.atan2(rightDot, fwdDot);
  }

  private pushHudTelemetry(): void {
    if (this.mode === 'poligon') {
      const cfg = WEAPONS[this.poligonWeaponId];
      const speed = Math.hypot(this.poligonState.vx, this.poligonState.vz);
      const moveSpread = computeCrosshairMoveSpreadPx(
        this.poligonWeaponId,
        this.poligonActiveSlot,
        this.poligonState.isCrouching,
        speed,
        this.poligonState.isSliding
      );
      const reloadTotal =
        this.poligonReloadSlot === 'pistol'
          ? PISTOL_CONFIG.reloadSeconds
          : cfg.reloadSeconds;

      this.callbacks.onHudUpdate({
        mode: 'poligon',
        matchMode: 'team_deathmatch',
        gameMode: 'standard',
        fps: this.currentFps,
        hp: PLAYER_PHYSICS.maxHp,
        maxHp: PLAYER_PHYSICS.maxHp,
        isAlive: true,
        awaitingDeploy: false,
        deployRemainingMs: 0,
        respawnRemainingMs: 0,
        isCrouching: this.poligonState.isCrouching,
        isGrounded: this.poligonState.isGrounded,
        isSprinting: this.poligonState.isSprinting,
        isSliding: this.poligonState.isSliding,
        slideKind: this.poligonState.slideKind,
        stamina: this.poligonState.stamina,
        maxStamina: PLAYER_PHYSICS.maxStamina,
        sprintExhausted: this.poligonState.sprintExhausted,
        slideCooldownRemaining: this.poligonState.slideCooldownRemaining,
        weaponId: this.poligonWeaponId,
        pendingWeaponId: this.poligonWeaponId,
        activeSlot: this.poligonActiveSlot,
        grenades: this.poligonGrenadeStock,
        healCharges: this.poligonHealCharges,
        isHealing: this.poligonIsHealing,
        healProgress: this.poligonIsHealing
          ? Math.max(0, Math.min(1, this.poligonHealElapsedSec / HEAL_USE_DURATION_SEC))
          : 0,
        healRechargeRemainingMs: this.poligonIsHealing
          ? 0
          : Math.max(0, Math.round(this.poligonHealResetRemSec * 1000)),
        healRechargeTotalMs: HEAL_INJECTOR_CONFIG.rechargeCooldownMs,
        healReadyFlashSeq: this.healReadyFlashSeq,
        healCornerOpacity: this.healCornerOpacity,
        healToastSeq: this.healToastSeq,
        healToastAmount: this.healToastAmount,
        adsBlend: this.adsBlend,
        activeAdsZoomFactor: getFirearmAdsZoomFactor(
          this.poligonWeaponId,
          this.poligonActiveSlot
        ),
        meleeSwingActive: this.meleeSwingHudRemSec > 0,
        ammo: this.poligonAmmo,
        maxAmmo: cfg.magazineSize,
        reserveAmmo: this.poligonReserveAmmo,
        pistolAmmo: this.poligonPistolAmmo,
        pistolMaxAmmo: PISTOL_CONFIG.magazineSize,
        pistolReserveAmmo: this.poligonPistolReserveAmmo,
        isReloading: this.poligonIsReloading,
        reloadProgress: this.poligonIsReloading
          ? Math.max(0, Math.min(1, 1 - this.poligonReloadRemSec / reloadTotal))
          : 0,
        spawnProtected: false,
        spawnProtectionRemainingMs: 0,
        crosshairSpreadPx: Math.max(-2, moveSpread + this.airSpreadPx + this.crosshairKickPx),
        hitmarkerKind: this.hitmarkerKind,
        hitmarkerIsHeadshot: this.hitmarkerIsHeadshot,
        hitmarkerSeq: this.hitmarkerSeq,
        damageIndicatorAngleRad: null,
        damageIndicatorOpacity: 0,
        damageCornerOpacity: 0,
        deathFallActive: false,
        deathFallProgress: 0,
        deathFallVignetteOpacity: 0,
        lastDeath: null,
        poligonKills: this.poligonKills,
        poligonLastDamageText: this.poligonLastDamageText,
        poligonLastDamageIsHeadshot: this.poligonLastDamageIsHeadshot,
        scoreRed: 0,
        scoreBlue: 0,
        remainingSeconds: null,
        elapsedSeconds: 0,
        isOvertime: false,
        targetKills: null,
        targetFlags: null,
        localTeam: null,
        carryingFlag: null,
        ctf: null,
        localBaseDistanceMeters: null,
        ctfDeliveryBlocked: false,
        introActive: false,
        introRemainingMs: 0,
        introTotalMs: 0,
        introPhase: 'done',
      });
      return;
    }

    const snap = this.latestSnapshot;
    const localNet = this.getLocalNetPlayer();
    const activeWeaponId = localNet?.weaponId ?? this.mpLocalWeaponId;
    const effectiveSlot = localNet ? this.getEffectiveMpActiveSlot(localNet) : 'primary';
    const effectiveGrenades = localNet ? this.getEffectiveMpGrenades(localNet) : 0;
    const isMpHealing = Boolean(
      localNet?.isAlive && (this.mpLocalHealActive || localNet.isHealing)
    );
    const effectiveHealCharges =
      isMpHealing && performance.now() < this.mpHealGraceUntilMs
        ? 0
        : (localNet?.healCharges ?? 0);
    const mpHealProgress = isMpHealing
      ? Math.max(
          0,
          Math.min(
            1,
            this.mpLocalHealActive
              ? this.mpLocalHealElapsedSec / HEAL_USE_DURATION_SEC
              : 1 - (localNet?.healRemainingMs ?? 0) / HEAL_INJECTOR_CONFIG.useDurationMs
          )
        )
      : 0;
    const cfg = WEAPONS[activeWeaponId];
    const predState = this.prediction.getState();
    const speed = Math.hypot(predState.vx, predState.vz);
    const moveSpread = computeCrosshairMoveSpreadPx(
      activeWeaponId,
      effectiveSlot,
      predState.isCrouching,
      speed,
      predState.isSliding
    );
    const dmgOpacity = Math.max(0, Math.min(1, this.damageIndicatorRemSec / 0.55));
    const mpAliveActive = Boolean(localNet?.isAlive && !localNet.awaitingDeploy);

    this.callbacks.onHudUpdate({
      mode: 'multiplayer',
      matchMode: snap?.matchMode ?? this.mpMatchMode,
      gameMode: snap?.gameMode ?? this.mpGameMode,
      fps: this.currentFps,
      hp: localNet?.hp ?? PLAYER_PHYSICS.maxHp,
      maxHp: PLAYER_PHYSICS.maxHp,
      isAlive: localNet?.isAlive ?? true,
      awaitingDeploy: localNet?.awaitingDeploy ?? false,
      deployRemainingMs: localNet?.deployRemainingMs ?? 0,
      respawnRemainingMs: localNet?.respawnRemainingMs ?? 0,
      isCrouching: mpAliveActive ? predState.isCrouching : false,
      isGrounded: mpAliveActive ? predState.isGrounded : true,
      isSprinting: mpAliveActive ? predState.isSprinting : false,
      isSliding: mpAliveActive ? predState.isSliding : false,
      slideKind: mpAliveActive ? predState.slideKind : 'none',
      stamina: mpAliveActive ? predState.stamina : PLAYER_PHYSICS.maxStamina,
      maxStamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: mpAliveActive ? predState.sprintExhausted : false,
      slideCooldownRemaining: mpAliveActive ? predState.slideCooldownRemaining : 0,
      weaponId: activeWeaponId,
      pendingWeaponId: localNet?.pendingWeaponId ?? activeWeaponId,
      activeSlot: effectiveSlot,
      grenades: effectiveGrenades,
      healCharges: effectiveHealCharges,
      isHealing: isMpHealing,
      healProgress: mpHealProgress,
      healRechargeRemainingMs:
        mpAliveActive && !isMpHealing && effectiveHealCharges <= 0
          ? Math.max(0, Math.round(localNet?.healRechargeRemainingMs ?? 0))
          : 0,
      healRechargeTotalMs: HEAL_INJECTOR_CONFIG.rechargeCooldownMs,
      healReadyFlashSeq: this.healReadyFlashSeq,
      healCornerOpacity: this.healCornerOpacity,
      healToastSeq: this.healToastSeq,
      healToastAmount: this.healToastAmount,
      adsBlend: this.adsBlend,
      activeAdsZoomFactor: getFirearmAdsZoomFactor(activeWeaponId, effectiveSlot),
      meleeSwingActive: this.meleeSwingHudRemSec > 0,
      ammo: localNet?.ammo ?? cfg.magazineSize,
      maxAmmo: cfg.magazineSize,
      reserveAmmo: localNet?.reserveAmmo ?? cfg.reserveAmmo,
      pistolAmmo: localNet?.pistolAmmo ?? PISTOL_CONFIG.magazineSize,
      pistolMaxAmmo: PISTOL_CONFIG.magazineSize,
      pistolReserveAmmo: localNet?.pistolReserveAmmo ?? PISTOL_CONFIG.reserveAmmo,
      isReloading: localNet?.isReloading ?? false,
      reloadProgress:
        localNet && localNet.isReloading
          ? Math.max(0, Math.min(1, 1 - localNet.reloadRemainingMs / this.lastReloadTotalMs))
          : 0,
      spawnProtected: localNet?.spawnProtected ?? false,
      spawnProtectionRemainingMs: localNet?.spawnProtectionRemainingMs ?? 0,
      crosshairSpreadPx: Math.max(-2, moveSpread + this.airSpreadPx + this.crosshairKickPx),
      hitmarkerKind: this.hitmarkerKind,
      hitmarkerIsHeadshot: this.hitmarkerIsHeadshot,
      hitmarkerSeq: this.hitmarkerSeq,
      damageIndicatorAngleRad: localNet
        ? this.computeDamageAngle(predState.x, predState.z)
        : null,
      damageIndicatorOpacity: dmgOpacity,
      damageCornerOpacity: this.damageCornerOpacity,
      deathFallActive: this.deathFallActive,
      deathFallProgress: this.deathFallProgress,
      deathFallVignetteOpacity: this.deathFallVignetteOpacity,
      lastDeath: localNet?.lastDeath ?? null,
      poligonKills: 0,
      poligonLastDamageText: null,
      poligonLastDamageIsHeadshot: false,
      scoreRed: snap?.scoreRed ?? 0,
      scoreBlue: snap?.scoreBlue ?? 0,
      remainingSeconds: snap?.remainingSeconds ?? null,
      elapsedSeconds: snap?.elapsedSeconds ?? 0,
      isOvertime: snap?.isOvertime ?? false,
      targetKills: snap?.targetKills ?? null,
      targetFlags: snap?.targetFlags ?? snap?.ctf?.targetFlags ?? null,
      localTeam: this.localTeam,
      carryingFlag: localNet?.carryingFlag ?? null,
      ctf: snap?.ctf ?? null,
      localBaseDistanceMeters:
        snap?.ctf && this.localTeam
          ? (() => {
              const own =
                this.localTeam === 'red' ? snap.ctf.redFlag : snap.ctf.blueFlag;
              return Math.round(
                Math.hypot(predState.x - own.baseX, predState.z - own.baseZ)
              );
            })()
          : null,
      ctfDeliveryBlocked: Boolean(
        snap?.ctf &&
          this.localTeam &&
          localNet?.carryingFlag &&
          (this.localTeam === 'red' ? snap.ctf.redFlag : snap.ctf.blueFlag).status !==
            'at_base'
      ),
      introActive: this.heliIntroActive,
      introRemainingMs: this.heliIntroActive ? Math.round(this.heliIntroRemainingMs) : 0,
      introTotalMs: this.heliIntroActive ? this.heliIntroTotalMs : 0,
      introPhase: this.heliIntroActive ? this.heliIntroPhase : 'done',
    });
  }

  private renderMinimap(nowPerfMs: number): void {
    const canvas = this.minimapCanvas;
    if (!canvas || this.disposed) return;

    const frame = this.mmFrameState;
    frame.mode = this.mode;
    frame.reducedMotion = this.reducedMotion;
    frame.allies = this.mmAlliesPool;
    frame.enemyPings = this.mmEnemyPool;
    frame.grenadePings = this.mmGrenadePool;
    frame.dummies = this.mmDummyPool;
    frame.alliesCount = 0;
    frame.enemyPingsCount = 0;
    frame.grenadePingsCount = 0;
    frame.dummiesCount = 0;

    if (this.mode === 'poligon') {
      frame.centerX = this.poligonState.x;
      frame.centerY = this.poligonState.y;
      frame.centerZ = this.poligonState.z;
      frame.centerYaw = this.yaw;

      let dummyCount = 0;
      for (let i = 0; i < this.dummies.length && dummyCount < this.mmDummyPool.length; i += 1) {
        const d = this.dummies[i];
        if (!d.isAlive) continue;
        const slot = this.mmDummyPool[dummyCount++];
        slot.x = d.spec.x;
        slot.z = d.spec.z;
      }
      frame.dummiesCount = dummyCount;
      frame.ctf = null;
    } else {
      const snap = this.latestSnapshot;
      const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
      const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
      const pos = this.prediction.getRenderPosition();
      frame.centerX = pos.x;
      frame.centerY = pos.y;
      frame.centerZ = pos.z;
      frame.centerYaw = this.yaw;

      if (snap && this.localTeam !== null) {
        let allyCount = 0;
        for (
          let i = 0;
          i < snap.players.length && allyCount < this.mmAlliesPool.length;
          i += 1
        ) {
          const p = snap.players[i];
          if (
            p.id === this.localPlayerId ||
            !p.isAlive ||
            p.awaitingDeploy ||
            p.team !== this.localTeam
          ) {
            continue;
          }
          const hasPose = this.interpolator.sample(p.id, renderServerTimeMs, this.tmpPose);
          const slot = this.mmAlliesPool[allyCount++];
          slot.x = hasPose ? this.tmpPose.x : p.x;
          slot.z = hasPose ? this.tmpPose.z : p.z;
          slot.yaw = hasPose ? this.tmpPose.yaw : p.yaw;
          slot.team = p.team;
        }
        frame.alliesCount = allyCount;
      }

      let enemyCount = 0;
      for (const [id, ping] of this.enemyShotPings.entries()) {
        const ageMs = Math.max(0, nowPerfMs - ping.atMs);
        if (ageMs >= RADAR_CONFIG.enemyRevealDurationMs) {
          this.enemyShotPings.delete(id);
          continue;
        }
        if (enemyCount < this.mmEnemyPool.length) {
          const slot = this.mmEnemyPool[enemyCount++];
          slot.x = ping.x;
          slot.z = ping.z;
          slot.team = ping.team;
          slot.ageMs = ageMs;
        }
      }
      frame.enemyPingsCount = enemyCount;

      // v1.8.0 CTF minimap verisi (dost taşıyıcı canlı konum, düşman taşıyıcı 2 sn ping)
      if (snap?.ctf && this.mpMatchMode === 'capture_the_flag') {
        const ctfOut = this.mmCtfState;
        ctfOut.localTeam = this.localTeam;
        const localNetPlayer = this.getLocalNetPlayer();
        ctfOut.localCarryingFlag = localNetPlayer?.carryingFlag ?? null;
        ctfOut.clockMs = nowPerfMs;

        const fillMinimapFlag = (
          target: MinimapCtfState['redFlag'],
          src: CtfFlagNetState
        ) => {
          target.team = src.team;
          target.status = src.status;
          target.baseX = src.baseX;
          target.baseZ = src.baseZ;
          target.x = src.x;
          target.z = src.z;
          target.dropReturnRemainingMs = src.dropReturnRemainingMs;
          target.isLocalCarrier =
            src.status === 'carried' && src.carrierId === this.localPlayerId;
          target.isFriendlyCarrier =
            src.status === 'carried' &&
            this.localTeam !== null &&
            src.team !== this.localTeam;

          // Dost taşıyıcı canlı pozisyonunu interpolatordan güncelle
          if (target.isFriendlyCarrier && src.carrierId && !target.isLocalCarrier) {
            if (this.interpolator.sample(src.carrierId, renderServerTimeMs, this.tmpPose)) {
              target.x = this.tmpPose.x;
              target.z = this.tmpPose.z;
            }
          }
          target.carrierPingX = src.carrierPingX;
          target.carrierPingZ = src.carrierPingZ;
          target.carrierPingAgeMs =
            typeof src.carrierPingAtMs === 'number'
              ? Math.max(0, snap.serverTimeMs - src.carrierPingAtMs)
              : undefined;
        };

        fillMinimapFlag(ctfOut.redFlag, snap.ctf.redFlag);
        fillMinimapFlag(ctfOut.blueFlag, snap.ctf.blueFlag);
        frame.ctf = ctfOut;
      } else {
        frame.ctf = null;
      }
    }

    // Bomba patlama dalgaları (Poligon + Çok Oyunculu, 1.2 sn)
    let grnCount = 0;
    for (let i = this.grenadeRadarPings.length - 1; i >= 0; i -= 1) {
      const ping = this.grenadeRadarPings[i];
      const ageMs = Math.max(0, nowPerfMs - ping.atMs);
      if (ageMs >= RADAR_CONFIG.grenadePingDurationMs) {
        this.grenadeRadarPings.splice(i, 1);
        continue;
      }
      if (grnCount < this.mmGrenadePool.length) {
        const slot = this.mmGrenadePool[grnCount++];
        slot.x = ping.x;
        slot.z = ping.z;
        slot.ageMs = ageMs;
      }
    }
    frame.grenadePingsCount = grnCount;

    this.minimapRenderer.render(canvas, frame);
  }

  /**
   * v1.8.0 CTF ekran-içi 3D hedef/bayrak işaretçilerini doğrudan DOM ref üzerinde günceller
   * (0 React re-render, nişangâha <64 px yaklaşınca opacity 0.20 + etiket gizli, ekran dışı kenar oku).
   */
  private updateCtfWorldMarkers(): void {
    const redEl = this.ctfMarkerEls.red;
    const blueEl = this.ctfMarkerEls.blue;
    if (!redEl && !blueEl) return;

    const snap = this.latestSnapshot;
    const ctf = snap?.ctf;
    const localNet = this.getLocalNetPlayer();
    const show =
      Boolean(ctf) &&
      !this.heliIntroActive &&
      !this.deathFallActive &&
      Boolean(localNet && localNet.isAlive && !localNet.awaitingDeploy);

    if (!show || !ctf || !snap || !localNet) {
      if (redEl) redEl.style.display = 'none';
      if (blueEl) blueEl.style.display = 'none';
      return;
    }

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const edgeMargin = 48;
    const localTeam = localNet.team;
    const localCarrying = localNet.carryingFlag ?? null;
    const ownFlag = localTeam === 'red' ? ctf.redFlag : ctf.blueFlag;
    const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
    const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
    const camPos = this.camera.position;
    this.camera.getWorldDirection(this.tmpCamDir);

    const projectFlag = (flag: CtfFlagNetState, el: HTMLDivElement | null) => {
      if (!el) return;
      const isOwnFlag = flag.team === localTeam;

      // Yerel oyuncu bu bayrağı bizzat taşıyorsa bu bayrağın 3D pinini gizle
      if (flag.status === 'carried' && flag.carrierId === this.localPlayerId) {
        el.style.display = 'none';
        return;
      }

      let wx = flag.baseX;
      let wy = flag.baseY + 2.6;
      let wz = flag.baseZ;
      let label = '';
      let tone: 'red' | 'blue' | 'deliver' | 'warn' | 'base' = flag.team;
      let baseOpacity = 0.94;
      let prominent = false;

      if (flag.status === 'at_base') {
        wx = flag.baseX;
        wy = flag.baseY + 2.6;
        wz = flag.baseZ;
        if (!isOwnFlag) {
          label = 'ELE GEÇİR';
          tone = flag.team;
        } else if (localCarrying !== null) {
          label = 'TESLİM ET';
          tone = 'deliver';
          prominent = true;
        } else {
          label = 'ÜS';
          tone = 'base';
          baseOpacity = 0.45;
        }
      } else if (flag.status === 'dropped') {
        wx = flag.x;
        wy = flag.y + 2.2;
        wz = flag.z;
        const sec = Math.max(1, Math.ceil(flag.dropReturnRemainingMs / 1000));
        if (isOwnFlag) {
          label =
            localCarrying !== null ? `ÖNCE İADE ET · ${sec}s` : `İADE ET · ${sec}s`;
          tone = 'warn';
          prominent = true;
        } else {
          label = `BAYRAĞI AL · ${sec}s`;
          tone = flag.team;
          prominent = true;
        }
      } else {
        // status === 'carried'
        if (!isOwnFlag) {
          // Takım arkadaşımız rakip bayrağı taşıyor — canlı takip
          wx = flag.x;
          wy = flag.y + 2.35;
          wz = flag.z;
          if (flag.carrierId && this.interpolator.sample(flag.carrierId, renderServerTimeMs, this.tmpPose)) {
            wx = this.tmpPose.x;
            wy = this.tmpPose.y + 2.35;
            wz = this.tmpPose.z;
          }
          label = 'ESKORT';
          tone = localTeam;
        } else {
          // Düşman bizim bayrağımızı taşıyor — yalnızca 2 sn ping konumu (anti-wallhack)
          if (
            typeof flag.carrierPingX !== 'number' ||
            typeof flag.carrierPingZ !== 'number'
          ) {
            // Henüz ping yoksa kendi kilitli kaidemizi göster (eğer taşıyorsak)
            if (localCarrying !== null) {
              wx = flag.baseX;
              wy = flag.baseY + 2.6;
              wz = flag.baseZ;
              label = 'KİLİTLİ';
              tone = 'warn';
            } else {
              el.style.display = 'none';
              return;
            }
          } else {
            wx = flag.carrierPingX;
            wy = (flag.carrierPingY ?? 0) + 2.35;
            wz = flag.carrierPingZ;
            const pingAgeMs =
              typeof flag.carrierPingAtMs === 'number'
                ? Math.max(0, snap.serverTimeMs - flag.carrierPingAtMs)
                : 0;
            const inVisibleWindow = pingAgeMs <= CTF_CONFIG.enemyCarrierPingVisibleMs;
            label =
              localCarrying !== null && ownFlag.status !== 'at_base'
                ? 'ÖNCE İADE ET'
                : 'SON KONUM';
            tone = 'warn';
            baseOpacity = inVisibleWindow ? 0.94 : 0.36;
          }
        }
      }

      const distMeters = Math.round(
        Math.hypot(wx - camPos.x, wy - camPos.y, wz - camPos.z)
      );

      this.tmpToMarker.set(wx - camPos.x, wy - camPos.y, wz - camPos.z);
      const isBehind = this.tmpToMarker.dot(this.tmpCamDir) <= 0;

      this.tmpProjectVec.set(wx, wy, wz).project(this.camera);
      let sx = (this.tmpProjectVec.x * 0.5 + 0.5) * width;
      let sy = (-this.tmpProjectVec.y * 0.5 + 0.5) * height;

      let offscreen =
        isBehind ||
        sx < edgeMargin ||
        sx > width - edgeMargin ||
        sy < edgeMargin ||
        sy > height - edgeMargin;

      if (isBehind) {
        sx = width - sx;
        sy = height - sy;
      }

      let edgeAngleDeg = 0;
      if (offscreen) {
        const dx = sx - cx;
        const dy = sy - cy;
        const maxDx = Math.max(1, cx - edgeMargin);
        const maxDy = Math.max(1, cy - edgeMargin);
        const scaleClamp = Math.max(
          Math.abs(dx) / maxDx,
          Math.abs(dy) / maxDy,
          1e-4
        );
        sx = cx + dx / scaleClamp;
        sy = cy + dy / scaleClamp;
        edgeAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      }

      const distToCrosshair = Math.hypot(sx - cx, sy - cy);
      const nearCrosshair = !offscreen && distToCrosshair < 64;
      const finalOpacity = nearCrosshair ? 0.2 : baseOpacity;

      el.style.display = 'flex';
      el.style.opacity = finalOpacity.toFixed(2);
      el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
      el.dataset.tone = tone;
      el.dataset.prominent = prominent ? '1' : '0';
      el.dataset.offscreen = offscreen ? '1' : '0';
      el.dataset.nearCrosshair = nearCrosshair ? '1' : '0';

      const textEl = el.querySelector<HTMLElement>('.hud-ctf-marker-label');
      if (textEl) {
        const nextText =
          label === 'KİLİTLİ' ? label : `${label} · ${distMeters}m`;
        if (textEl.textContent !== nextText) {
          textEl.textContent = nextText;
        }
      }
      const arrowEl = el.querySelector<HTMLElement>('.hud-ctf-marker-arrow');
      if (arrowEl) {
        arrowEl.style.transform = `rotate(${Math.round(edgeAngleDeg)}deg)`;
      }
    };

    projectFlag(ctf.redFlag, redEl);
    projectFlag(ctf.blueFlag, blueEl);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.minimapCanvas = null;
    this.enemyShotPings.clear();
    this.grenadeRadarPings.length = 0;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.audio.cancelReload();
    this.audio.stopSlide('local', false);
    for (const id of this.remoteSlidingStates.keys()) {
      this.audio.stopSlide(id, false);
    }
    this.remoteSlidingStates.clear();
    this.prevLocalSliding = false;
    this.audio.setIntroMusicActive(false);
    this.audio.setMapAmbience(null);
    this.disposeHeliIntroScene();
    this.exitPointerLock();
    this.unbindEvents();

    for (const rig of this.remoteRigs.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.remoteRigs.clear();
    this.remoteGrenades.clear();
    this.remoteStepDistances.clear();
    this.remoteMoveMults.clear();

    for (let i = 0; i < this.worldGrenadePool.length; i += 1) {
      this.scene.remove(this.worldGrenadePool[i].group);
      disposeObjectTree(this.worldGrenadePool[i].group);
    }
    this.worldGrenadePool.length = 0;

    for (let i = 0; i < this.dummies.length; i += 1) {
      this.scene.remove(this.dummies[i].root);
      this.dummies[i].dispose();
    }
    this.dummies.length = 0;
    this.poligonGrenades.length = 0;

    this.effects.dispose();
    this.viewmodel.dispose();
    this.mapScene.dispose();
    this.atlas.dispose();
    this.interpolator.clear();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
