import * as THREE from 'three';
import {
  AVM_MAP_COLLIDERS,
  DEFAULT_GAME_MODE,
  DEFAULT_OPERATOR_ID,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  RADAR_CONFIG,
  SERVER_TICK_DT,
  WEAPONS,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  clampPitch,
  classifyPlayerHitZone,
  createThrownGrenadeState,
  generatePelletDirections,
  getAimDirection,
  getFirearmAdsZoomFactor,
  getFirearmConfig,
  getPlayerEyeHeight,
  normalizeYaw,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  stepGrenadePhysics,
  stepPlayerPhysics,
  type AABB,
  type EquipmentSlot,
  type FirearmId,
  type GameMode,
  type GrenadeNetState,
  type GrenadePhysicsState,
  type HitZone,
  type MatchDamageTakenEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchHitConfirmEvent,
  type MatchMeleeEvent,
  type MatchShotEvent,
  type MatchSnapshot,
  type OperatorId,
  type PlayerInputPacket,
  type PlayerNetState,
  type PlayerPhysicsState,
  type PlayerShootPacket,
  type TeamId,
  type Vec3,
  type WeaponId,
} from '@breakshooter/shared';
import type { AudioEngine } from './AudioEngine.ts';
import { CharacterRig } from './CharacterRig.ts';
import { EffectsPool } from './EffectsPool.ts';
import {
  BASE_CAMERA_FOV_DEG,
  CAMERA_BOB_DAMP_RATE,
  CAMERA_LANDING_DIP_MAX,
  DEATH_FALL_REDUCED_SOUND_AT_SEC,
  DEATH_FALL_SOUND_AT_SEC,
  SNIPER_ADS_SENSITIVITY_MULTIPLIER,
  SNIPER_SCOPE_ADS_THRESHOLD,
  WHEEL_MIN_DELTA_Y,
  WHEEL_SWITCH_DEBOUNCE_MS,
  canUseAds,
  computeDamageCornerDecaySec,
  computeDamageCornerPeak,
  computeCrosshairMoveSpreadPx,
  computeReloadShellCount,
  cycleEquipmentSlot,
  evaluateDeathFall1P,
  evaluateWalkCameraBob,
  formatHitZoneLabel,
  getSlotMoveSpeedMultiplier,
  resolveDesktopCrouchInput,
  shouldPlayFootstep,
  type WalkCameraBobStance,
} from './equipment.ts';
import { buildAvmMapScene, type BuiltMapScene } from './MapBuilder.ts';
import {
  MinimapRenderer,
  type MinimapAllyBlip,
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
  isSlowWalking: boolean;
  isSpectator: boolean;
  spectatingName: string | null;
  spectatingIsBot: boolean;
  weaponId: WeaponId;
  pendingWeaponId: WeaponId;
  activeSlot: EquipmentSlot;
  grenades: number;
  healCharges: number;
  isHealing: boolean;
  healProgress: number;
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
const STEP_STRIDE_METERS = 2.05;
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
  private mpGameMode: GameMode = DEFAULT_GAME_MODE;
  private readonly localPlayerId: string;
  private readonly audio: AudioEngine;
  private readonly callbacks: GameEngineCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly atlas: TextureAtlas;
  private readonly mapScene: BuiltMapScene;
  private readonly viewmodel: ViewmodelController;
  private readonly effects: EffectsPool;
  private readonly accentPointLights: THREE.PointLight[] = [];
  private readonly worldGrenadePool: GrenadeBuildResult[] = [];
  private localOperatorId: OperatorId;
  private lastAppliedFpOperator: OperatorId | null = null;
  private lastAppliedFpTeam: TeamId | null = null;
  private prevSniperScopeActive = false;
  private readonly minimapRenderer = new MinimapRenderer();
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
    centerZ: 0,
    centerYaw: 0,
    isSpectator: false,
    spectatedTeam: null,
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
  private latestSnapshot: MatchSnapshot | null = null;
  private localTeam: TeamId | null = null;
  private isSpectator = false;
  private spectateIndex = 0;
  private spectatingName: string | null = null;
  private spectatingIsBot = false;
  private prevSpawnProtected = false;
  private prevIsReloading = false;
  private prevLocalAliveFlag = false;
  private lastReloadTotalMs = 1800;
  private localReloadAudioAtMs = 0;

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

  // Can yenileme iğnesi görsel onayı (yeşil köşe parıltısı + toast)
  private healCornerActive = false;
  private healCornerElapsedSec = 0;
  private healCornerOpacity = 0;
  private healToastSeq = 0;
  private healToastAmount = 0;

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
  private touchCrouch = false;
  private touchJump = false;
  private crouchToggled = false;
  private readonly keys = new Set<string>();
  private yaw: number;
  private pitch = 0;
  private smoothEyeHeight: number = PLAYER_PHYSICS.standingEyeHeight;
  private isCurrentlySlowWalking = false;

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
  private readonly tmpPose: InterpolatedRemotePose = {
    x: 0,
    y: 0,
    z: 0,
    speedHoriz: 0,
    yaw: 0,
    pitch: 0,
    isCrouching: false,
    isGrounded: true,
    isAlive: false,
    awaitingDeploy: false,
    spawnProtected: false,
  };

  constructor(options: GameEngineOptions) {
    this.container = options.container;
    this.mode = options.mode;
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

    // 1. Renderer (60+ FPS: gölge haritası yok, antialias kapalı keskin piksel)
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.applyGraphicsQuality();
    this.renderer.setSize(
      Math.max(1, this.container.clientWidth),
      Math.max(1, this.container.clientHeight)
    );
    this.container.appendChild(this.renderer.domElement);

    // 2. Sahne & Kamera (v1.3.0 endüstriyel arena atmosferi + hafif sis)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x13161d);
    this.scene.fog = new THREE.FogExp2(0x181c24, 0.0115);

    const aspect =
      Math.max(1, this.container.clientWidth) /
      Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(BASE_CAMERA_FOV_DEG, aspect, 0.04, 120);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // 3. v1.3.0 3 Noktalı Endüstriyel Taktik Işık Dengesi (DESIGN_SYSTEM.md §5.4)
    const hemi = new THREE.HemisphereLight(0xdce6f5, 0x3b3330, 0.95);
    const dirKey = new THREE.DirectionalLight(0xffcfa3, 0.85);
    dirKey.position.set(14, 24, 12);
    dirKey.castShadow = false;
    const dirRim = new THREE.DirectionalLight(0x8bb8e8, 0.42);
    dirRim.position.set(-16, 16, -18);
    dirRim.castShadow = false;
    this.scene.add(hemi, dirKey, dirRim);

    const warmAtriumN = new THREE.PointLight(0xff6b3d, 0.65, 18);
    warmAtriumN.position.set(0, 4.2, -10);
    const warmAtriumS = new THREE.PointLight(0xff6b3d, 0.65, 18);
    warmAtriumS.position.set(0, 4.2, 10);
    const showAccentLights = this.settings.graphicsQuality !== 'performance';
    warmAtriumN.visible = showAccentLights;
    warmAtriumS.visible = showAccentLights;
    this.accentPointLights.push(warmAtriumN, warmAtriumS);
    this.scene.add(warmAtriumN, warmAtriumS);

    // 4. Statik AVM Haritası (en fazla 14 birleştirilmiş mesh)
    this.atlas = new TextureAtlas();
    this.mapScene = buildAvmMapScene(this.atlas, AVM_MAP_COLLIDERS);
    this.scene.add(this.mapScene.group);

    // 5. 1P Viewmodel, Pooled Efektler & Dünya El Bombası Havuzu
    this.viewmodel = new ViewmodelController(this.atlas.getShotgunShellTexture());
    this.viewmodel.setReducedMotion(this.reducedMotion);
    this.viewmodel.setWeapon(options.initialWeaponId);
    this.viewmodel.setOperatorAppearance(this.localOperatorId, 'red');
    this.lastAppliedFpOperator = this.localOperatorId;
    this.lastAppliedFpTeam = 'red';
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
    this.yaw = POLIGON_SPAWN.yaw;
    this.poligonState = {
      x: POLIGON_SPAWN.x,
      y: POLIGON_SPAWN.y,
      z: POLIGON_SPAWN.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: POLIGON_SPAWN.yaw,
      pitch: 0,
      isCrouching: false,
      isGrounded: true,
      moveSpeedMultiplier: getSlotMoveSpeedMultiplier(this.poligonWeaponId, 'primary'),
      stamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: false,
      staminaRegenDelayRemaining: 0,
    };

    this.prediction = new LocalPredictionController({ ...this.poligonState });

    if (this.mode === 'poligon') {
      for (let i = 0; i < POLIGON_TARGETS.length; i += 1) {
        const dummy = new PoligonDummy(POLIGON_TARGETS[i], this.atlas);
        this.dummies.push(dummy);
        this.scene.add(dummy.root);
      }
    } else if (options.initialSnapshot) {
      this.handleSnapshot(options.initialSnapshot);
    }

    this.bindEvents();
    this.fpsWindowStartMs = performance.now();
    this.lastFrameMs = this.fpsWindowStartMs;
    this.pushHudTelemetry();
    this.rafId = window.requestAnimationFrame(this.frameLoop);
  }

  public getStaticMeshCount(): number {
    return this.mapScene.meshCount;
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas && !this.disposed) {
      this.renderMinimap(performance.now());
    }
  }

  public updateSettings(next: GameSettings): void {
    const prevQuality = this.settings.graphicsQuality;
    this.settings = { ...next };
    this.audio.setVolume(next.volume, next.muted);
    if (prevQuality !== next.graphicsQuality) {
      this.applyGraphicsQuality();
    }
  }

  public setTouchMode(enabled: boolean): void {
    this.touchMode = enabled;
    this.crouchToggled = false;
    if (!enabled) {
      this.touchForward = 0;
      this.touchStrafe = 0;
      this.touchCrouch = false;
      this.touchJump = false;
      this.touchFiring = false;
      this.touchAdsHeld = false;
      this.semiAutoShotConsumed = false;
    } else if (this.pointerLocked) {
      this.exitPointerLock();
    }
  }

  public setTouchMove(forward: number, strafe: number, _sprint = false): void {
    this.touchForward = Math.max(-1, Math.min(1, forward));
    this.touchStrafe = Math.max(-1, Math.min(1, strafe));
  }

  public setTouchCrouch(crouching: boolean): void {
    this.touchCrouch = crouching;
  }

  public setTouchJump(jumping: boolean): void {
    this.touchJump = jumping;
  }

  public setTouchAds(held: boolean): void {
    this.touchAdsHeld = held;
    if (held) {
      this.audio.unlock();
    }
  }

  public setTouchFiring(firing: boolean): void {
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
    if (!this.touchMode || this.inputBlocked || this.isSpectator || this.deathFallActive) return;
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
    if (this.inputBlocked || this.isSpectator || this.deathFallActive) return;
    if (this.grenadeThrowAnimRemSec > 0 || this.isLocalHealing()) return;

    if (this.mode === 'poligon') {
      if (slot === 'grenade' && this.poligonGrenadeStock <= 0) {
        return;
      }
      if (this.poligonActiveSlot === slot) return;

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

    if (this.mpGameMode === 'shotgun_only' && (slot === 'pistol' || slot === 'grenade')) {
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    const availableGrenades = this.getEffectiveMpGrenades(localNet);
    if (slot === 'grenade' && availableGrenades <= 0) return;

    const currentSlot = this.getEffectiveMpActiveSlot(localNet);
    if (currentSlot === slot) return;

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
   * v0.7 Her doğuşta tek seferlik Can Yenileme İğnesi (E / tablet İğne, +30 HP, 600 ms).
   * Poligon'da can 100 olsa da animasyon + ses + 2.0 sn yenileme tam test edilir.
   * Çok oyunculuda yalnızca healCharges > 0 && hp < 100 && !isHealing iken tetiklenir.
   */
  public triggerHeal(): void {
    if (this.inputBlocked || this.isSpectator || this.deathFallActive) return;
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
    const isSelf = event.playerId === this.localPlayerId && !this.isSpectator;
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
    this.resetWalkCameraState();
    this.viewmodel.setDeathFallDrop(0, 0, true);
  }

  /** Sunucu 30 Hz anlık görüntüsünü uygular */
  public handleSnapshot(snapshot: MatchSnapshot): void {
    if (this.mode !== 'multiplayer' || this.disposed) return;

    this.latestSnapshot = snapshot;
    if (snapshot.gameMode) {
      this.mpGameMode = snapshot.gameMode;
    }
    this.interpolator.pushSnapshot(snapshot.serverTimeMs, snapshot.players);
    this.syncRemoteGrenadesFromSnapshot(snapshot.grenades ?? []);

    const localNet = snapshot.players.find((p) => p.id === this.localPlayerId) ?? null;

    if (!localNet) {
      this.isSpectator = true;
      this.localTeam = null;
      this.enemyShotPings.clear();
      this.crouchToggled = false;
      this.mpLocalHealActive = false;
      this.mpLocalHealElapsedSec = 0;
      this.mpHealGraceUntilMs = 0;
      this.viewmodel.setHealState(false, 0);
      this.resetLocalDeathFall();
      this.viewmodel.setVisible(false);
    } else {
      this.isSpectator = false;
      this.localTeam = localNet.team;
      const netOpId: OperatorId = localNet.operatorId ?? this.localOperatorId;
      if (
        this.lastAppliedFpOperator !== netOpId ||
        this.lastAppliedFpTeam !== localNet.team
      ) {
        this.localOperatorId = netOpId;
        this.lastAppliedFpOperator = netOpId;
        this.lastAppliedFpTeam = localNet.team;
        this.viewmodel.setOperatorAppearance(netOpId, localNet.team);
      }

      const wasInitialized = this.prediction.isInitialized();
      const prevAlive = wasInitialized && this.prevLocalAliveFlag;
      const nowAlive = localNet.isAlive && !localNet.awaitingDeploy;
      this.prevLocalAliveFlag = nowAlive;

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
        this.mpSlotGraceUntilMs = 0;
        this.mpGrenadeThrowLockUntilMs = 0;
        this.mpLocalHealActive = false;
        this.mpLocalHealElapsedSec = 0;
        this.mpHealGraceUntilMs = 0;
        this.crouchToggled = false;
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
        if (!wasInitialized || !prevAlive) {
          this.resetLocalDeathFall();
          this.crouchToggled = false;
          this.mpLocalHealActive = false;
          this.mpLocalHealElapsedSec = 0;
          this.mpHealGraceUntilMs = 0;
          this.viewmodel.setHealState(false, 0);
          this.yaw = localNet.yaw;
          this.pitch = 0;
          this.smoothEyeHeight = getPlayerEyeHeight(localNet.isCrouching);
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
            yaw: localNet.yaw,
            pitch: 0,
            isCrouching: localNet.isCrouching,
            isGrounded: localNet.isGrounded,
            moveSpeedMultiplier: getSlotMoveSpeedMultiplier(
              localNet.weaponId,
              this.mpLocalActiveSlot
            ),
            stamina: localNet.stamina ?? PLAYER_PHYSICS.maxStamina,
            sprintExhausted: Boolean(localNet.sprintExhausted),
            staminaRegenDelayRemaining: 0,
          });
        } else {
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
      if (p.id === this.localPlayerId && !this.isSpectator) continue;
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
          remoteOpId
        );
        this.remoteRigs.set(p.id, rig);
        this.scene.add(rig.root);
      }
      rig.setEquipment(p.weaponId, p.activeSlot ?? 'primary');
    }

    for (const [id, rig] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.remoteRigs.delete(id);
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
        if (g.ownerId !== this.localPlayerId || this.isSpectator) {
          const dist = Math.hypot(
            g.x - this.camera.position.x,
            g.y - this.camera.position.y,
            g.z - this.camera.position.z
          );
          const atten = Math.max(0.1, 1 - dist / 28);
          this.audio.playGrenadeThrow(atten * 0.75);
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
          this.audio.playGrenadeBounce(dist, impactSpeed);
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

    const isSelf = event.shooterId === this.localPlayerId && !this.isSpectator;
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
      this.audio.playShot(event.weaponId, attenuation * 0.78);

      // v0.9.1 Taktik Mini Harita: düşman ateşli silahla ateş ettiğinde son konumunu 2.5 sn göster
      if (!this.isSpectator && this.localTeam !== null) {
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
          }
        }
      }
    }

    if (!isSelf && closestRemoteWallDist < 28) {
      this.audio.playWallImpact(closestRemoteWallDist);
    }
  }

  /** Sunucudan gelen 3P Taktik Bıçak savurma olayı */
  public handleMeleeEvent(event: MatchMeleeEvent): void {
    if (this.disposed) return;

    const isSelf = event.attackerId === this.localPlayerId && !this.isSpectator;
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
      this.audio.playMeleeSwing(attenuation * 0.85);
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
    this.audio.playGrenadeExplode(dist);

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

    if (event.isFatal && this.mode === 'multiplayer' && !this.isSpectator) {
      this.startLocalDeathFall(event.attackerX, event.attackerZ);
    }

    this.pushHudTelemetry();
  }

  public handleOvertime(): void {
    if (this.disposed) return;
    this.audio.playOvertime();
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

  private applyGraphicsQuality(): void {
    const ratio = getTargetPixelRatio(
      this.settings.graphicsQuality,
      typeof window !== 'undefined' ? window.devicePixelRatio : 1
    );
    this.renderer.setPixelRatio(ratio);
    const showAccent = this.settings.graphicsQuality !== 'performance';
    for (let i = 0; i < this.accentPointLights.length; i += 1) {
      this.accentPointLights[i].visible = showAccent;
    }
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
    this.firingHeld = false;
    this.adsHeld = false;
    this.touchAdsHeld = false;
    this.semiAutoShotConsumed = false;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    if (this.inputBlocked || this.isSpectator || this.deathFallActive || !this.isControlActive()) {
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

    // v0.7 #2: C tuşu aç/kapa (toggle) eğilme; Ctrl basılı tutma yedeği readMoveInput içinde korunur
    if (e.code === 'KeyC' && !e.repeat && !this.isSpectator && !this.deathFallActive) {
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

    // v1.1.0: Q tuşu Can Yenileme İğnesi (+30 HP, her doğuşta 1 kez); E tuşu tamamen boştur
    if (e.code === 'KeyQ' && !e.repeat && !this.isSpectator && !this.deathFallActive) {
      this.triggerHeal();
      return;
    }

    if (this.mode === 'multiplayer' && !this.isSpectator && !this.deathFallActive && !e.repeat) {
      const localNet = this.getLocalNetPlayer();
      if (localNet && localNet.isAlive && !localNet.awaitingDeploy) {
        if (e.code === 'Digit1' || e.key === '1') {
          this.switchSlot('primary');
          return;
        }
        if (e.code === 'Digit2' || e.key === '2') {
          if (this.mpGameMode !== 'shotgun_only') {
            this.switchSlot('pistol');
          }
          return;
        }
        if (e.code === 'Digit3' || e.key === '3') {
          this.switchSlot('knife');
          return;
        }
        if (e.code === 'Digit4' || e.key === '4') {
          if (this.mpGameMode !== 'shotgun_only') {
            this.switchSlot('grenade');
          }
          return;
        }
      }
    }

    if (e.code === 'KeyR' && !e.repeat) {
      this.triggerReload();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked || this.inputBlocked || this.isSpectator || this.deathFallActive) {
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
    if (this.inputBlocked || this.touchMode || this.deathFallActive) return;
    if (!this.pointerLocked) return;

    if (this.isSpectator) {
      if (e.button === 0) this.cycleSpectate(1);
      else if (e.button === 2) this.cycleSpectate(-1);
      return;
    }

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

  public cycleSpectate(delta: number): void {
    const alive = this.getAliveRemotePlayers();
    if (alive.length === 0) return;
    this.spectateIndex = (this.spectateIndex + delta + alive.length) % alive.length;
    this.pushHudTelemetry();
  }

  private getAliveRemotePlayers(): PlayerNetState[] {
    if (!this.latestSnapshot) return [];
    const list: PlayerNetState[] = [];
    for (let i = 0; i < this.latestSnapshot.players.length; i += 1) {
      const p = this.latestSnapshot.players[i];
      if (p.isAlive && p.id !== this.localPlayerId) {
        list.push(p);
      }
    }
    return list;
  }

  public triggerReload(): void {
    if (this.grenadeThrowAnimRemSec > 0 || this.deathFallActive || this.isLocalHealing()) return;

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
    if (this.grenadeThrowAnimRemSec > 0 || this.deathFallActive || this.isLocalHealing()) return;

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

    this.viewmodel.triggerMelee();
    this.audio.playMeleeSwing(1.0);
    this.callbacks.onSendMelee?.(this.buildShootPacket());
  }

  private tryMeleePoligon(nowPerfMs: number): void {
    if (nowPerfMs < this.poligonNextMeleeAtMs) return;
    this.poligonNextMeleeAtMs = nowPerfMs + KNIFE_CONFIG.cooldownMs;
    this.meleeSwingHudRemSec = 0.22;

    this.viewmodel.triggerMelee();
    this.audio.playMeleeSwing(1.0);

    const origin: Vec3 = {
      x: this.poligonState.x,
      y: this.poligonState.y + getPlayerEyeHeight(this.poligonState.isCrouching),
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

        const wallHit = raycastMap(origin, dir, dist, AVM_MAP_COLLIDERS);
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
      y: this.poligonState.y + getPlayerEyeHeight(this.poligonState.isCrouching),
      z: this.poligonState.z,
    };
    const spawn = createThrownGrenadeState(
      eyeOrigin,
      this.yaw,
      this.pitch,
      AVM_MAP_COLLIDERS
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

      const next = stepGrenadePhysics(g, dt, AVM_MAP_COLLIDERS);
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
        this.audio.playGrenadeBounce(dist, Math.hypot(prevVx, prevVy, prevVz));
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
        if (!raycastMap(blastOrigin, dir, dLen, AVM_MAP_COLLIDERS)) {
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
      y: st.y + getPlayerEyeHeight(st.isCrouching),
      z: st.z,
    };
    const dir = getAimDirection(this.yaw, this.pitch);
    const maxDist = getFirearmConfig(firearmId).maxRangeMeters;
    const wallHit = raycastMap(origin, dir, maxDist, AVM_MAP_COLLIDERS);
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
          pos.isCrouching
        );
        if (hit && hit.distance < wallHit.distance) {
          return;
        }
      }
    }

    this.audio.playWallImpact(wallHit.distance);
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
      y: this.poligonState.y + getPlayerEyeHeight(this.poligonState.isCrouching),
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
      isPoligonAdsShot
    );

    let totalDamageDealt = 0;
    let pelletsHit = 0;
    let anyKill = false;
    let anyHeadshot = false;
    let lastHitZone: HitZone | undefined;
    let closestWallDist = Infinity;
    const damageByDummy = new Map<PoligonDummy, { dmg: number; hitPoint: Vec3 }>();

    for (let i = 0; i < pelletDirs.length; i += 1) {
      const dir = pelletDirs[i];
      const wallHit = raycastMap(origin, dir, weapon.maxRangeMeters, AVM_MAP_COLLIDERS);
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
        if (weapon.zoneDamage) {
          lastHitZone = hitZone;
          if (hitZone === 'head') {
            anyHeadshot = true;
          }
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
      if (weapon.zoneDamage && lastHitZone) {
        this.poligonLastDamageText = `${formatHitZoneLabel(lastHitZone)} -${totalDamageDealt}`;
        this.poligonLastDamageIsHeadshot = lastHitZone === 'head';
      } else {
        this.poligonLastDamageText =
          weapon.pellets > 1
            ? `Son Vuruş: ${pelletsHit} saçma -${totalDamageDealt}`
            : `Son Vuruş: ${weapon.shortName} -${totalDamageDealt}`;
        this.poligonLastDamageIsHeadshot = false;
      }
    } else if (closestWallDist < 28) {
      this.audio.playWallImpact(closestWallDist);
    }

    this.pushHudTelemetry();
  }

  private readMoveInput(): {
    forward: number;
    strafe: number;
    walk: boolean;
    sprint: boolean;
    crouch: boolean;
    jump: boolean;
  } {
    if (!this.isControlActive() || this.inputBlocked || this.isSpectator || this.deathFallActive) {
      return { forward: 0, strafe: 0, walk: false, sprint: false, crouch: false, jump: false };
    }

    if (this.touchMode) {
      return {
        forward: this.touchForward,
        strafe: this.touchStrafe,
        walk: false,
        sprint: false,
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
    const walk = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const ctrlHeld = this.keys.has('ControlLeft') || this.keys.has('ControlRight');
    const crouch = resolveDesktopCrouchInput(this.crouchToggled, ctrlHeld);
    const jump = this.keys.has('Space');

    return { forward, strafe, walk, sprint: false, crouch, jump };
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
        const stepped = stepGrenadePhysics(track, dt, AVM_MAP_COLLIDERS);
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

    // Basılı tutarak sürekli ateş / bıçak (M1911 yarı otomatik olduğundan semiAutoShotConsumed korur)
    const wantFire = this.touchMode ? this.touchFiring : this.firingHeld;
    if (wantFire && this.isControlActive() && !this.inputBlocked && !this.deathFallActive) {
      this.tryPrimaryAction(nowMs, true);
    }

    // 60 Hz sabit adımlı fizik
    this.physicsAccumSec = Math.min(0.1, this.physicsAccumSec + dt);
    const move = this.readMoveInput();
    let localGrounded = true;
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
          this.poligonHealResetRemSec = HEAL_INJECTOR_CONFIG.poligonResetDelayMs / 1000;
          this.viewmodel.setHealState(false, 0);
          this.triggerHealCompleteFeedback(HEAL_INJECTOR_CONFIG.healAmount);
        }
      } else if (this.poligonHealResetRemSec > 0) {
        this.poligonHealResetRemSec -= dt;
        if (this.poligonHealResetRemSec <= 0) {
          this.poligonHealResetRemSec = 0;
          this.poligonHealCharges = HEAL_INJECTOR_CONFIG.maxCarry;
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
        isSpectator: false,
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
        this.poligonState = stepPlayerPhysics(
          this.poligonState,
          {
            forward: move.forward,
            strafe: move.strafe,
            walk: move.walk,
            sprint: false,
            crouch: move.crouch,
            jump: move.jump,
            ads: adsEligible,
            yaw: this.yaw,
            pitch: this.pitch,
          },
          SERVER_TICK_DT,
          AVM_MAP_COLLIDERS
        );
        this.stepPoligonGrenades(SERVER_TICK_DT);
      }

      localGrounded = this.poligonState.isGrounded;
      const horizSpeed = Math.hypot(this.poligonState.vx, this.poligonState.vz);
      const isSlowWalking =
        !this.poligonState.isCrouching && move.walk && horizSpeed > 0.1;
      this.isCurrentlySlowWalking = isSlowWalking;

      this.updateWalkCameraAndFootsteps(
        dt,
        horizSpeed,
        this.poligonState.vy,
        this.poligonState.isGrounded,
        this.poligonState.isCrouching,
        isSlowWalking,
        move.crouch,
        move.walk
      );

      this.updateFirstPersonCamera(
        dt,
        this.poligonState.x,
        this.poligonState.y,
        this.poligonState.z,
        this.poligonState.isCrouching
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
        isSlowWalking,
        move.strafe,
        this.poligonState.vy
      );

      this.tmpCamPos.copy(this.camera.position);
      for (let i = 0; i < this.dummies.length; i += 1) {
        this.dummies[i].update(dt, this.tmpCamPos);
      }
    } else {
      const localNet = this.getLocalNetPlayer();

      if (this.deathFallActive) {
        this.physicsAccumSec = 0;
        this.isCurrentlySlowWalking = false;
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
        this.viewmodel.update(dt, 0, true, false, false, 0, 0);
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
        !localNet.awaitingDeploy &&
        !this.isSpectator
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
          isSpectator: false,
          isAlive: true,
          activeSlot: effectiveSlot,
          isReloading: localNet.isReloading,
          isThrowingGrenade: this.grenadeThrowAnimRemSec > 0,
          isHealing: effectiveHealing,
        });
        activeZoomFactor = getFirearmAdsZoomFactor(localNet.weaponId, effectiveSlot);

        const speedMult = getSlotMoveSpeedMultiplier(localNet.weaponId, effectiveSlot);
        while (this.physicsAccumSec >= SERVER_TICK_DT) {
          this.physicsAccumSec -= SERVER_TICK_DT;
          const packet = this.prediction.applyLocalStep(
            {
              dt: SERVER_TICK_DT,
              forward: move.forward,
              strafe: move.strafe,
              walk: move.walk,
              sprint: false,
              crouch: move.crouch,
              jump: move.jump,
              ads: adsEligible,
              yaw: this.yaw,
              pitch: this.pitch,
            },
            speedMult
          );
          this.callbacks.onSendInput?.(packet);
        }

        this.prediction.decayRenderOffset(dt);
        const st = this.prediction.getState();
        const pos = this.prediction.getRenderPosition();
        const horizSpeed = Math.hypot(st.vx, st.vz);
        localGrounded = st.isGrounded;

        const isSlowWalking = !st.isCrouching && move.walk && horizSpeed > 0.1;
        this.isCurrentlySlowWalking = isSlowWalking;

        this.updateWalkCameraAndFootsteps(
          dt,
          horizSpeed,
          st.vy,
          st.isGrounded,
          st.isCrouching,
          isSlowWalking,
          move.crouch,
          move.walk
        );
        this.updateFirstPersonCamera(dt, pos.x, pos.y, pos.z, st.isCrouching);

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
          isSlowWalking,
          move.strafe,
          st.vy
        );
      } else {
        this.physicsAccumSec = 0;
        this.isCurrentlySlowWalking = false;
        this.resetWalkCameraState();
        adsEligible = false;
        activeZoomFactor = 1.0;
        if (this.isSpectator) {
          this.updateSpectatorCamera();
        } else if (this.deathFallCompleted && localNet && !localNet.awaitingDeploy) {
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
        } else {
          this.camera.position.set(0, 4.4, -12);
          this.camera.lookAt(0, 1.2, 0);
        }
      }

      // Diğer oyuncuların pürüzsüz interpolasyonu & 3P ölüm devrilmesi
      const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
      const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
      for (const [id, rig] of this.remoteRigs.entries()) {
        if (this.interpolator.sample(id, renderServerTimeMs, this.tmpPose)) {
          rig.update(dt, this.tmpPose);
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
      !this.isSpectator &&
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

    const targetFov = adsEligible
      ? BASE_CAMERA_FOV_DEG / Math.max(1, activeZoomFactor)
      : BASE_CAMERA_FOV_DEG;
    this.currentFov += (targetFov - this.currentFov) * adsStep;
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

    // 3D Çizim
    this.renderer.render(this.scene, this.camera);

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
    horizSpeed: number,
    verticalVel: number,
    isGrounded: boolean,
    isCrouching: boolean,
    isSlowWalking: boolean,
    inputCrouch: boolean,
    inputWalk: boolean
  ): void {
    // 1. Havadan yere iniş oturması (cameraLandingDip, max -0.055 m) + iniş darbe sesi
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
        this.audio.playLandingImpact(impactStrength);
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

    // 2. Adım fazı ilerlemesi & yalnızca normal ayakta yürürken sol/sağ AVM ayak sesi
    // (120/144 Hz sub-tick sızıntısını önlemek için fizik durumuna ek olarak o karedeki
    // crouch/walk girdisi de dikkate alınır; Shift yavaş yürüme ve C/Ctrl eğilme sessizdir.)
    const stance: WalkCameraBobStance = isCrouching
      ? 'crouch'
      : isSlowWalking
        ? 'slowWalk'
        : 'walk';
    const footstepStance: WalkCameraBobStance =
      isCrouching || inputCrouch
        ? 'crouch'
        : isSlowWalking || inputWalk
          ? 'slowWalk'
          : 'walk';

    if (isGrounded && horizSpeed > 0.15) {
      const prevBucket = Math.floor((this.walkBobPhase - 0.75 * Math.PI) / Math.PI);
      this.walkBobPhase += dt * (horizSpeed / STEP_STRIDE_METERS) * Math.PI;
      const nextBucket = Math.floor((this.walkBobPhase - 0.75 * Math.PI) / Math.PI);
      if (
        nextBucket > prevBucket &&
        shouldPlayFootstep(footstepStance, isGrounded, horizSpeed)
      ) {
        this.audio.playFootstep('walk');
      }
    }

    // 3. Yürüyüş kamerası hedef salınımı & yumuşak başlama/durma sönümü (exp(-12 * dt))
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
    isCrouching: boolean
  ): void {
    const targetEye = getPlayerEyeHeight(isCrouching);
    this.smoothEyeHeight += (targetEye - this.smoothEyeHeight) * Math.min(1, dt * 16);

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
      y + this.smoothEyeHeight + this.camBobOffsetY + this.cameraLandingDip,
      z + rightZ * this.camBobOffsetX
    );
    this.camera.rotation.set(
      clampPitch(this.pitch + this.camBobPitch + shakePitch),
      this.yaw,
      this.camBobRoll + shakeRoll
    );
  }

  private updateSpectatorCamera(): void {
    const alive = this.getAliveRemotePlayers();
    if (alive.length === 0) {
      this.spectatingName = null;
      this.spectatingIsBot = false;
      this.camera.position.set(0, 4.6, -13.0);
      this.camera.lookAt(0, 1.1, 0);
      return;
    }

    const idx = this.spectateIndex % alive.length;
    const target = alive[idx];
    this.spectatingName = target.nickname;
    this.spectatingIsBot = Boolean(target.isBot);

    const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
    const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
    const hasPose = this.interpolator.sample(target.id, renderServerTimeMs, this.tmpPose);
    const tx = hasPose ? this.tmpPose.x : target.x;
    const ty = hasPose ? this.tmpPose.y : target.y;
    const tz = hasPose ? this.tmpPose.z : target.z;
    const tyaw = hasPose ? this.tmpPose.yaw : target.yaw;

    const eyeOrigin: Vec3 = { x: tx, y: ty + 1.85, z: tz };
    const backDir: Vec3 = {
      x: Math.sin(tyaw),
      y: 0.25,
      z: Math.cos(tyaw),
    };
    const len = Math.hypot(backDir.x, backDir.y, backDir.z) || 1;
    backDir.x /= len;
    backDir.y /= len;
    backDir.z /= len;

    const desiredDist = 3.2;
    const wallHit = raycastMap(eyeOrigin, backDir, desiredDist, AVM_MAP_COLLIDERS);
    const camDist = wallHit ? Math.max(0.5, wallHit.distance - 0.35) : desiredDist;

    this.camera.position.set(
      eyeOrigin.x + backDir.x * camDist,
      Math.min(5.7, eyeOrigin.y + backDir.y * camDist),
      eyeOrigin.z + backDir.z * camDist
    );
    this.camera.lookAt(
      tx - Math.sin(tyaw) * 6,
      ty + 1.4,
      tz - Math.cos(tyaw) * 6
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
        speed
      );
      const reloadTotal =
        this.poligonReloadSlot === 'pistol'
          ? PISTOL_CONFIG.reloadSeconds
          : cfg.reloadSeconds;

      this.callbacks.onHudUpdate({
        mode: 'poligon',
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
        isSlowWalking: this.isCurrentlySlowWalking,
        isSpectator: false,
        spectatingName: null,
        spectatingIsBot: false,
        weaponId: this.poligonWeaponId,
        pendingWeaponId: this.poligonWeaponId,
        activeSlot: this.poligonActiveSlot,
        grenades: this.poligonGrenadeStock,
        healCharges: this.poligonHealCharges,
        isHealing: this.poligonIsHealing,
        healProgress: this.poligonIsHealing
          ? Math.max(0, Math.min(1, this.poligonHealElapsedSec / HEAL_USE_DURATION_SEC))
          : 0,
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
      speed
    );
    const dmgOpacity = Math.max(0, Math.min(1, this.damageIndicatorRemSec / 0.55));

    this.callbacks.onHudUpdate({
      mode: 'multiplayer',
      gameMode: snap?.gameMode ?? this.mpGameMode,
      fps: this.currentFps,
      hp: localNet?.hp ?? PLAYER_PHYSICS.maxHp,
      maxHp: PLAYER_PHYSICS.maxHp,
      isAlive: localNet?.isAlive ?? false,
      awaitingDeploy: localNet?.awaitingDeploy ?? false,
      deployRemainingMs: localNet?.deployRemainingMs ?? 0,
      respawnRemainingMs: localNet?.respawnRemainingMs ?? 0,
      isCrouching: localNet?.isAlive ? predState.isCrouching : false,
      isGrounded: localNet?.isAlive ? predState.isGrounded : true,
      isSlowWalking: localNet?.isAlive ? this.isCurrentlySlowWalking : false,
      isSpectator: this.isSpectator,
      spectatingName: this.spectatingName,
      spectatingIsBot: this.spectatingIsBot,
      weaponId: activeWeaponId,
      pendingWeaponId: localNet?.pendingWeaponId ?? activeWeaponId,
      activeSlot: effectiveSlot,
      grenades: effectiveGrenades,
      healCharges: effectiveHealCharges,
      isHealing: isMpHealing,
      healProgress: mpHealProgress,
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
    frame.isSpectator = false;
    frame.spectatedTeam = null;

    if (this.mode === 'poligon') {
      frame.centerX = this.poligonState.x;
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
    } else {
      const snap = this.latestSnapshot;
      const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
      const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;

      if (this.isSpectator) {
        frame.isSpectator = true;
        const alive = this.getAliveRemotePlayers();
        let spectatedId: string | null = null;
        if (alive.length > 0) {
          const target = alive[this.spectateIndex % alive.length];
          spectatedId = target.id;
          frame.spectatedTeam = target.team;
          const hasPose = this.interpolator.sample(target.id, renderServerTimeMs, this.tmpPose);
          frame.centerX = hasPose ? this.tmpPose.x : target.x;
          frame.centerZ = hasPose ? this.tmpPose.z : target.z;
          frame.centerYaw = hasPose ? this.tmpPose.yaw : target.yaw;
        } else {
          frame.centerX = 0;
          frame.centerZ = 0;
          frame.centerYaw = 0;
        }

        if (snap) {
          let allyCount = 0;
          for (
            let i = 0;
            i < snap.players.length && allyCount < this.mmAlliesPool.length;
            i += 1
          ) {
            const p = snap.players[i];
            if (!p.isAlive || p.awaitingDeploy || p.id === spectatedId) continue;
            const hasPose = this.interpolator.sample(p.id, renderServerTimeMs, this.tmpPose);
            const slot = this.mmAlliesPool[allyCount++];
            slot.x = hasPose ? this.tmpPose.x : p.x;
            slot.z = hasPose ? this.tmpPose.z : p.z;
            slot.yaw = hasPose ? this.tmpPose.yaw : p.yaw;
            slot.team = p.team;
          }
          frame.alliesCount = allyCount;
        }
      } else {
        const pos = this.prediction.getRenderPosition();
        frame.centerX = pos.x;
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
    this.exitPointerLock();
    this.unbindEvents();

    for (const rig of this.remoteRigs.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.remoteRigs.clear();
    this.remoteGrenades.clear();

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
