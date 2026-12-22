import * as THREE from 'three';
import {
  AVM_MAP_COLLIDERS,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  SERVER_TICK_DT,
  WEAPONS,
  calculateWeaponDamage,
  clampPitch,
  generatePelletDirections,
  getAimDirection,
  getPlayerEyeHeight,
  normalizeYaw,
  raycastMap,
  raycastPlayerBox,
  stepPlayerPhysics,
  type MatchDamageTakenEvent,
  type MatchHitConfirmEvent,
  type MatchShotEvent,
  type MatchSnapshot,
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
import { buildAvmMapScene, type BuiltMapScene } from './MapBuilder.ts';
import { PoligonDummy } from './PoligonDummy.ts';
import {
  INTERPOLATION_DELAY_MS,
  LocalPredictionController,
  RemotePlayerInterpolator,
  type InterpolatedRemotePose,
} from './PredictionController.ts';
import { getTargetPixelRatio, type GameSettings } from './settings.ts';
import { TextureAtlas } from './TextureAtlas.ts';
import { ViewmodelController } from './WeaponModels.ts';

export type GameMode = 'multiplayer' | 'poligon';

export interface FloatingDamageEvent {
  id: number;
  damage: number;
  isKill: boolean;
  slot: number;
}

export interface HudTelemetry {
  mode: GameMode;
  fps: number;
  hp: number;
  maxHp: number;
  isAlive: boolean;
  awaitingDeploy: boolean;
  deployRemainingMs: number;
  respawnRemainingMs: number;
  isCrouching: boolean;
  isGrounded: boolean;
  stamina: number;
  maxStamina: number;
  sprintExhausted: boolean;
  isSpectator: boolean;
  spectatingName: string | null;
  weaponId: WeaponId;
  pendingWeaponId: WeaponId;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  spawnProtected: boolean;
  spawnProtectionRemainingMs: number;
  crosshairSpreadPx: number;
  hitmarkerKind: 'none' | 'hit' | 'kill';
  hitmarkerSeq: number;
  damageIndicatorAngleRad: number | null;
  damageIndicatorOpacity: number;
  lastDeath: PlayerNetState['lastDeath'];
  // Poligon telemetry
  poligonKills: number;
  poligonLastDamageText: string | null;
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
  getServerClockOffsetMs?: () => number;
}

export interface GameEngineOptions {
  container: HTMLElement;
  mode: GameMode;
  localPlayerId: string;
  initialWeaponId: WeaponId;
  settings: GameSettings;
  audio: AudioEngine;
  callbacks: GameEngineCallbacks;
  initialSnapshot?: MatchSnapshot | null;
}

const BASE_MOUSE_RAD_PER_PX = 0.0022;
const TOUCH_LOOK_RAD_PER_PX = 0.0044;
const HUD_PUSH_INTERVAL_SEC = 0.05; // ~20 Hz React HUD senkronu (60+ FPS renderi bölmez)
const STEP_DIST_WALK = 2.05;
const STEP_DIST_SPRINT = 2.45;
const DRY_FIRE_COOLDOWN_MS = 260;
const AIR_CROSSHAIR_SPREAD_PX = 20;

/**
 * Saf Three.js 3D Pixel-Art FPS Oyun Motoru (React Three Fiber YOK).
 * Çok oyunculu (prediction/reconciliation + interpolation) ve yerel Poligon Antrenman
 * modunu tek temiz çekirdekte çalıştırır.
 */
export class GameEngine {
  private readonly container: HTMLElement;
  private readonly mode: GameMode;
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

  // Çok oyunculu durum
  private readonly prediction: LocalPredictionController;
  private readonly interpolator = new RemotePlayerInterpolator();
  private readonly remoteRigs = new Map<string, CharacterRig>();
  private latestSnapshot: MatchSnapshot | null = null;
  private localTeam: TeamId | null = null;
  private isSpectator = false;
  private spectateIndex = 0;
  private spectatingName: string | null = null;
  private prevSpawnProtected = false;
  private prevIsReloading = false;
  private prevLocalAliveFlag = false;
  private lastReloadTotalMs = 1800;
  private localReloadAudioAtMs = 0;

  // Poligon durumu (sonlu şarjör + yedek mermi + stamina)
  private readonly dummies: PoligonDummy[] = [];
  private poligonState: PlayerPhysicsState;
  private poligonWeaponId: WeaponId;
  private poligonAmmo: number;
  private poligonReserveAmmo: number;
  private poligonIsReloading = false;
  private poligonReloadRemSec = 0;
  private poligonNextShotAtMs = 0;
  private poligonKills = 0;
  private poligonLastDamageText: string | null = null;

  // Çok oyunculu yerel ateş tahmini (0 ms ses/tepme + çift ses engeli)
  private mpNextShotAtMs = 0;
  private mpShootSeq = 1;
  private mpLocalWeaponId: WeaponId;
  private nextDryFireAtMs = 0;

  // Giriş & kamera (masaüstü Pointer Lock + tablet dokunmatik)
  private settings: GameSettings;
  private pointerLocked = false;
  private touchMode = false;
  private inputBlocked = false;
  private firingHeld = false;
  private touchFiring = false;
  private touchForward = 0;
  private touchStrafe = 0;
  private touchSprint = false;
  private touchCrouch = false;
  private touchJump = false;
  private readonly keys = new Set<string>();
  private yaw: number;
  private pitch = 0;
  private smoothEyeHeight: number = PLAYER_PHYSICS.standingEyeHeight;

  // Vuruş hissiyatı efektleri
  private hitmarkerKind: 'none' | 'hit' | 'kill' = 'none';
  private hitmarkerRemainingSec = 0;
  private hitmarkerSeq = 0;
  private floatingDamageSeq = 0;
  private damageAttackerX = 0;
  private damageAttackerZ = 0;
  private damageIndicatorRemSec = 0;
  private screenShakeRemSec = 0;
  private reducedMotion = false;
  private crosshairKickPx = 0;
  private airSpreadPx = 0;
  private stepDistAccum = 0;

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
    spawnProtected: false,
  };

  constructor(options: GameEngineOptions) {
    this.container = options.container;
    this.mode = options.mode;
    this.localPlayerId = options.localPlayerId;
    this.settings = { ...options.settings };
    this.audio = options.audio;
    this.callbacks = options.callbacks;
    this.mpLocalWeaponId = options.initialWeaponId;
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

    // 2. Sahne & Kamera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1c1818);

    const aspect =
      Math.max(1, this.container.clientWidth) /
      Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.04, 120);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // 3. Hafif 3-noktalı AVM ışıklandırması (DESIGN_SYSTEM.md §4.1, castShadow = false)
    const hemi = new THREE.HemisphereLight(0xfffdf5, 0x5c534e, 1.15);
    const dirKey = new THREE.DirectionalLight(0xfff6e8, 0.72);
    dirKey.position.set(0.45, 1.0, 0.35);
    dirKey.castShadow = false;
    const dirFill = new THREE.DirectionalLight(0xcfe8ff, 0.25);
    dirFill.position.set(-0.4, 0.6, -0.5);
    dirFill.castShadow = false;
    this.scene.add(hemi, dirKey, dirFill);

    // 4. Statik AVM Haritası (en fazla 14 birleştirilmiş mesh)
    this.atlas = new TextureAtlas();
    this.mapScene = buildAvmMapScene(this.atlas, AVM_MAP_COLLIDERS);
    this.scene.add(this.mapScene.group);

    // 5. 1P Viewmodel & Pooled Efektler
    this.viewmodel = new ViewmodelController();
    this.viewmodel.setWeapon(options.initialWeaponId);
    this.camera.add(this.viewmodel.root);

    this.effects = new EffectsPool();
    this.scene.add(this.effects.group);

    // 6. Başlangıç fizik durumu (stamina dahil)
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
      moveSpeedMultiplier: WEAPONS[this.poligonWeaponId].moveSpeedMultiplier,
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
    if (!enabled) {
      this.touchForward = 0;
      this.touchStrafe = 0;
      this.touchSprint = false;
      this.touchCrouch = false;
      this.touchJump = false;
      this.touchFiring = false;
    } else if (this.pointerLocked) {
      this.exitPointerLock();
    }
  }

  public setTouchMove(forward: number, strafe: number, sprint: boolean): void {
    this.touchForward = Math.max(-1, Math.min(1, forward));
    this.touchStrafe = Math.max(-1, Math.min(1, strafe));
    this.touchSprint = sprint;
  }

  public setTouchCrouch(crouching: boolean): void {
    this.touchCrouch = crouching;
  }

  public setTouchJump(jumping: boolean): void {
    this.touchJump = jumping;
  }

  public setTouchFiring(firing: boolean): void {
    this.touchFiring = firing;
    if (firing && this.isControlActive() && !this.inputBlocked) {
      this.audio.unlock();
      this.tryFire(performance.now());
    }
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.touchMode || this.inputBlocked || this.isSpectator) return;
    const sens = this.settings.mouseSensitivity * TOUCH_LOOK_RAD_PER_PX;
    this.yaw = normalizeYaw(this.yaw - dx * sens);
    this.pitch = clampPitch(this.pitch - dy * sens);
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.firingHeld = false;
      this.touchFiring = false;
      this.touchForward = 0;
      this.touchStrafe = 0;
      this.touchSprint = false;
      this.touchJump = false;
    }
  }

  private isControlActive(): boolean {
    return this.touchMode || this.pointerLocked;
  }

  public requestPointerLock(): void {
    this.audio.unlock();
    if (this.touchMode) return;
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try {
        const maybePromise = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {
            // Kullanıcı veya tarayıcı reddettiyse sessizce yoksay
          });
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
   * Poligon Antrenman'da 1/2/3 (aynı silah dahil) ile silah seçimi ve tam şarjör/yedek yenileme.
   */
  public setPoligonWeapon(weaponId: WeaponId): void {
    if (this.mode !== 'poligon') return;
    const cfg = WEAPONS[weaponId];
    this.poligonWeaponId = weaponId;
    this.poligonAmmo = cfg.magazineSize;
    this.poligonReserveAmmo = cfg.reserveAmmo;
    this.poligonIsReloading = false;
    this.poligonReloadRemSec = 0;
    this.poligonState.moveSpeedMultiplier = cfg.moveSpeedMultiplier;
    this.viewmodel.setWeapon(weaponId);
    this.viewmodel.setReloadState(false, 0);
    this.audio.cancelReload();
    this.audio.playEquipClick();
    this.pushHudTelemetry();
  }

  /** Sunucu 30 Hz anlık görüntüsünü uygular */
  public handleSnapshot(snapshot: MatchSnapshot): void {
    if (this.mode !== 'multiplayer' || this.disposed) return;

    this.latestSnapshot = snapshot;
    this.interpolator.pushSnapshot(snapshot.serverTimeMs, snapshot.players);

    const localNet = snapshot.players.find((p) => p.id === this.localPlayerId) ?? null;

    if (!localNet) {
      this.isSpectator = true;
      this.localTeam = null;
      this.viewmodel.setVisible(false);
    } else {
      this.isSpectator = false;
      this.localTeam = localNet.team;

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
          moveSpeedMultiplier: WEAPONS[localNet.weaponId].moveSpeedMultiplier,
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
        this.viewmodel.setVisible(false);
      } else {
        if (!wasInitialized || !prevAlive) {
          this.yaw = localNet.yaw;
          this.pitch = 0;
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
            moveSpeedMultiplier: WEAPONS[localNet.weaponId].moveSpeedMultiplier,
            stamina: localNet.stamina ?? PLAYER_PHYSICS.maxStamina,
            sprintExhausted: Boolean(localNet.sprintExhausted),
            staminaRegenDelayRemaining: 0,
          });
        } else {
          this.prediction.reconcile(localNet);
        }

        this.viewmodel.setVisible(true);

        if (this.prevSpawnProtected && !localNet.spawnProtected) {
          this.audio.playShieldDrop();
        }
        this.prevSpawnProtected = localNet.spawnProtected;

        // Sunucu reload başlangıcı: yerel 0 ms ses zaten başlamadıysa çal
        if (!this.prevIsReloading && localNet.isReloading) {
          this.lastReloadTotalMs = Math.max(
            200,
            WEAPONS[localNet.weaponId].reloadSeconds * 1000
          );
          if (performance.now() - this.localReloadAudioAtMs > 450) {
            this.audio.playReload(localNet.weaponId);
          }
        }
        this.prevIsReloading = localNet.isReloading;
      }
    }

    // Diğer oyuncuların 3D karakter riglerini senkronize et
    const activeIds = new Set<string>();
    for (let i = 0; i < snapshot.players.length; i += 1) {
      const p = snapshot.players[i];
      if (p.id === this.localPlayerId && !this.isSpectator) continue;
      activeIds.add(p.id);

      let rig = this.remoteRigs.get(p.id);
      if (!rig || rig.team !== p.team) {
        if (rig) {
          this.scene.remove(rig.root);
          rig.dispose();
        }
        const isTeammate = this.localTeam !== null && p.team === this.localTeam;
        rig = new CharacterRig(this.atlas, p.team, p.nickname, isTeammate);
        this.remoteRigs.set(p.id, rig);
        this.scene.add(rig.root);
      }
      rig.setWeapon(p.weaponId);
    }

    for (const [id, rig] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.remoteRigs.delete(id);
      }
    }

    this.pushHudTelemetry();
  }

  /**
   * Sunucudan gelen atış olayı:
   * - Yerel oyuncu için (isSelf): atış ve duvar isabet sesleri 0 ms yerel tetiklemede çalındığı için
   *   çift ses ENGELLENİR; yalnızca yetkili mermi izi ve kıvılcım çizilir.
   * - Diğer oyuncular için: 3P namlu parlaması + mesafeye göre atış ve duvar isabet sesi çalınır.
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

  /** Yalnızca ateş edene gelen isabet/öldürme onayı (hitmarker + oyuncu isabet sesi + kayan hasar) */
  public handleHitConfirm(event: MatchHitConfirmEvent): void {
    if (this.disposed) return;
    this.hitmarkerKind = event.isKill ? 'kill' : 'hit';
    this.hitmarkerRemainingSec = event.isKill ? 0.22 : 0.12;
    this.hitmarkerSeq += 1;
    this.audio.playHit(event.isKill);
    if (event.damage > 0) {
      this.emitFloatingDamage(event.damage, event.isKill);
    }
    this.pushHudTelemetry();
  }

  /** Yalnızca hasar alana gelen yön göstergesi + ekran sarsıntısı */
  public handleDamageTaken(event: MatchDamageTakenEvent): void {
    if (this.disposed) return;
    this.damageAttackerX = event.attackerX;
    this.damageAttackerZ = event.attackerZ;
    this.damageIndicatorRemSec = 0.55;
    if (!this.reducedMotion) {
      this.screenShakeRemSec = 0.085;
    }
    this.audio.playDamageTaken();
    this.pushHudTelemetry();
  }

  public handleOvertime(): void {
    if (this.disposed) return;
    this.audio.playOvertime();
  }

  private emitFloatingDamage(damage: number, isKill: boolean): void {
    const id = ++this.floatingDamageSeq;
    const slot = (id - 1) % 6;
    this.callbacks.onFloatingDamage?.({ id, damage: Math.round(damage), isKill, slot });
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
    this.pointerLocked = locked;
    if (!locked) {
      this.keys.clear();
      this.firingHeld = false;
    }
    this.callbacks.onPointerLockChange(locked);
  };

  private readonly onWindowBlur = (): void => {
    this.keys.clear();
    this.firingHeld = false;
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    if (e.code === 'Tab') {
      e.preventDefault();
      return;
    }

    // Poligon Antrenman'da 1/2/3 ile anlık silah değiştirme / tam mermi yenileme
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
    }

    if (!this.isControlActive()) return;

    if (e.code === 'Space' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
      e.preventDefault();
    }

    this.keys.add(e.code);

    if (e.code === 'KeyR' && !e.repeat) {
      this.triggerReload();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked || this.inputBlocked) return;
    if (this.isSpectator) return;

    const sens = this.settings.mouseSensitivity * BASE_MOUSE_RAD_PER_PX;
    this.yaw = normalizeYaw(this.yaw - e.movementX * sens);
    this.pitch = clampPitch(this.pitch - e.movementY * sens);
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (this.inputBlocked || this.touchMode) return;
    if (!this.pointerLocked) return;

    // İzleyici modunda Sol/Sağ tık ile canlı oyuncu değiştirme
    if (this.isSpectator) {
      if (e.button === 0) this.cycleSpectate(1);
      else if (e.button === 2) this.cycleSpectate(-1);
      return;
    }

    // Yalnızca Sol Tık ateş (sağ tık yakınlaştırma YOK)
    if (e.button === 0) {
      this.firingHeld = true;
      this.tryFire(performance.now());
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.firingHeld = false;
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
    if (this.mode === 'poligon') {
      const cfg = WEAPONS[this.poligonWeaponId];
      if (
        this.poligonIsReloading ||
        this.poligonAmmo >= cfg.magazineSize ||
        this.poligonReserveAmmo <= 0
      ) {
        return;
      }
      this.poligonIsReloading = true;
      this.poligonReloadRemSec = cfg.reloadSeconds;
      this.audio.playReload(this.poligonWeaponId);
      this.pushHudTelemetry();
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.isReloading) return;
    if (localNet.ammo >= WEAPONS[localNet.weaponId].magazineSize) return;
    if (localNet.reserveAmmo <= 0) return;

    // 0 ms yerel çok aşamalı şarjör sesi başlat
    this.localReloadAudioAtMs = performance.now();
    this.lastReloadTotalMs = Math.max(
      200,
      WEAPONS[localNet.weaponId].reloadSeconds * 1000
    );
    this.audio.playReload(localNet.weaponId);
    this.callbacks.onSendReload?.();
  }

  /**
   * Çok oyunculuda yerel ateş anında 0 ms duvar isabeti ön kontrolü:
   * Işın bir rakibe değil doğrudan harita duvarına vuruyorsa anında duvar sesi çalar.
   */
  private predictLocalWallImpactSound(weaponId: WeaponId): void {
    const st = this.prediction.getState();
    const origin: Vec3 = {
      x: st.x,
      y: st.y + getPlayerEyeHeight(st.isCrouching),
      z: st.z,
    };
    const dir = getAimDirection(this.yaw, this.pitch);
    const maxDist = WEAPONS[weaponId].maxRangeMeters;
    const wallHit = raycastMap(origin, dir, maxDist, AVM_MAP_COLLIDERS);
    if (!wallHit) return;

    // Daha yakında bir rakip varsa duvar isabet sesi çalma (oyuncu isabeti olacak)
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

  private tryFire(nowPerfMs: number): void {
    if (this.mode === 'poligon') {
      this.tryFirePoligon(nowPerfMs);
      return;
    }

    const localNet = this.getLocalNetPlayer();
    if (!localNet || !localNet.isAlive || localNet.awaitingDeploy) return;
    if (localNet.isReloading) return;

    // 0/0 boş mermi: metalik kuru tetik sesi, reload başlatılmaz
    if (localNet.ammo <= 0) {
      if (localNet.reserveAmmo <= 0) {
        if (nowPerfMs >= this.nextDryFireAtMs) {
          this.nextDryFireAtMs = nowPerfMs + DRY_FIRE_COOLDOWN_MS;
          this.audio.playDryFire();
        }
      } else {
        this.triggerReload();
      }
      return;
    }

    if (nowPerfMs < this.mpNextShotAtMs) return;

    const weapon = WEAPONS[localNet.weaponId];
    this.mpNextShotAtMs = nowPerfMs + 1000 / weapon.fireRatePerSec;

    // 0 ms yerel tepki: atış sesi + duvar öngörü sesi + geri tepme + namlu parlaması + nişangah açılması
    this.audio.playShot(localNet.weaponId, 1.0);
    this.predictLocalWallImpactSound(localNet.weaponId);
    this.viewmodel.triggerFire();
    this.crosshairKickPx = Math.min(
      18,
      this.crosshairKickPx + (localNet.weaponId === 'shotgun' ? 12 : 4.5)
    );

    // Son mermiyi sıktıysa ve yedek mermi varsa 0 ms reload sesini peşinen hazırla
    if (localNet.ammo === 1 && localNet.reserveAmmo > 0) {
      this.localReloadAudioAtMs = nowPerfMs;
      this.lastReloadTotalMs = Math.max(200, weapon.reloadSeconds * 1000);
      this.audio.playReload(localNet.weaponId);
    }

    const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
    const estimatedServerNow = Date.now() + offsetMs;
    const clientTimeMs = Math.round(estimatedServerNow - INTERPOLATION_DELAY_MS);

    this.callbacks.onSendShoot?.({
      seq: this.mpShootSeq++,
      clientTimeMs,
      yaw: this.yaw,
      pitch: this.pitch,
    });
  }

  private tryFirePoligon(nowPerfMs: number): void {
    const weapon = WEAPONS[this.poligonWeaponId];
    if (this.poligonIsReloading) return;

    if (this.poligonAmmo <= 0) {
      if (this.poligonReserveAmmo <= 0) {
        if (nowPerfMs >= this.nextDryFireAtMs) {
          this.nextDryFireAtMs = nowPerfMs + DRY_FIRE_COOLDOWN_MS;
          this.audio.playDryFire();
        }
        return;
      }
      this.triggerReload();
      return;
    }

    if (nowPerfMs < this.poligonNextShotAtMs) return;

    this.poligonAmmo -= 1;
    this.poligonNextShotAtMs = nowPerfMs + 1000 / weapon.fireRatePerSec;

    this.audio.playShot(weapon.id, 1.0);
    this.viewmodel.triggerFire();
    this.crosshairKickPx = Math.min(
      18,
      this.crosshairKickPx + (weapon.id === 'shotgun' ? 12 : 4.5)
    );

    if (this.poligonAmmo === 0 && this.poligonReserveAmmo > 0) {
      this.poligonIsReloading = true;
      this.poligonReloadRemSec = weapon.reloadSeconds;
      this.audio.playReload(weapon.id);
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
    // Havadayken (!isGrounded) airSpreadMultiplier uygulanır
    const pelletDirs = generatePelletDirections(
      baseDir,
      weapon,
      this.poligonState.isCrouching,
      this.poligonState.isGrounded
    );

    let totalDamageDealt = 0;
    let pelletsHit = 0;
    let anyKill = false;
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

      this.effects.spawnTracer(muzzleVec, hitPoint, weapon.id);

      if (hitDummy) {
        this.effects.spawnSparks(hitPoint, 'hit');
        const dmg = calculateWeaponDamage(weapon, bestDist);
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
      this.hitmarkerKind = anyKill ? 'kill' : 'hit';
      this.hitmarkerRemainingSec = anyKill ? 0.22 : 0.12;
      this.hitmarkerSeq += 1;
      this.audio.playHit(anyKill);
      this.emitFloatingDamage(totalDamageDealt, anyKill);
      this.poligonLastDamageText =
        weapon.pellets > 1
          ? `Son Hasar: ${pelletsHit} saçma = ${totalDamageDealt} HP`
          : `Son Hasar: ${totalDamageDealt} HP`;
    } else if (closestWallDist < 28) {
      this.audio.playWallImpact(closestWallDist);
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
    if (!this.isControlActive() || this.inputBlocked || this.isSpectator) {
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
    const crouch =
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight') ||
      this.keys.has('KeyC');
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

    // Basılı tutarak sürekli ateş (masaüstü + tablet)
    const wantFire = this.touchMode ? this.touchFiring : this.firingHeld;
    if (wantFire && this.isControlActive() && !this.inputBlocked) {
      this.tryFire(nowMs);
    }

    // 60 Hz sabit adımlı fizik
    this.physicsAccumSec = Math.min(0.1, this.physicsAccumSec + dt);
    const move = this.readMoveInput();
    let localGrounded = true;

    if (this.mode === 'poligon') {
      if (this.poligonIsReloading) {
        this.poligonReloadRemSec -= dt;
        if (this.poligonReloadRemSec <= 0) {
          const cfg = WEAPONS[this.poligonWeaponId];
          const loaded = Math.min(
            cfg.magazineSize - this.poligonAmmo,
            this.poligonReserveAmmo
          );
          this.poligonAmmo += loaded;
          this.poligonReserveAmmo -= loaded;
          this.poligonIsReloading = false;
          this.poligonReloadRemSec = 0;
        }
      }

      while (this.physicsAccumSec >= SERVER_TICK_DT) {
        this.physicsAccumSec -= SERVER_TICK_DT;
        this.poligonState = stepPlayerPhysics(
          this.poligonState,
          {
            ...move,
            yaw: this.yaw,
            pitch: this.pitch,
          },
          SERVER_TICK_DT,
          AVM_MAP_COLLIDERS
        );
      }

      localGrounded = this.poligonState.isGrounded;
      const horizSpeed = Math.hypot(this.poligonState.vx, this.poligonState.vz);
      const effectiveSprint =
        !this.poligonState.isCrouching &&
        !this.poligonState.sprintExhausted &&
        this.poligonState.stamina > 0 &&
        move.sprint &&
        horizSpeed > 6.3;

      this.updateFootsteps(
        dt,
        horizSpeed,
        this.poligonState.isGrounded,
        this.poligonState.isCrouching,
        effectiveSprint
      );

      this.updateFirstPersonCamera(
        dt,
        this.poligonState.x,
        this.poligonState.y,
        this.poligonState.z,
        this.poligonState.isCrouching
      );

      const reloadTotal = WEAPONS[this.poligonWeaponId].reloadSeconds;
      const reloadProgress = this.poligonIsReloading
        ? 1 - this.poligonReloadRemSec / reloadTotal
        : 0;
      this.viewmodel.setVisible(true);
      this.viewmodel.setReloadState(this.poligonIsReloading, reloadProgress);
      this.viewmodel.update(
        dt,
        horizSpeed,
        this.poligonState.isGrounded,
        this.poligonState.isCrouching
      );

      this.tmpCamPos.copy(this.camera.position);
      for (let i = 0; i < this.dummies.length; i += 1) {
        this.dummies[i].update(dt, this.tmpCamPos);
      }
    } else {
      const localNet = this.getLocalNetPlayer();

      if (localNet && localNet.isAlive && !localNet.awaitingDeploy && !this.isSpectator) {
        const speedMult = WEAPONS[localNet.weaponId].moveSpeedMultiplier;
        while (this.physicsAccumSec >= SERVER_TICK_DT) {
          this.physicsAccumSec -= SERVER_TICK_DT;
          const packet = this.prediction.applyLocalStep(
            {
              dt: SERVER_TICK_DT,
              forward: move.forward,
              strafe: move.strafe,
              sprint: move.sprint,
              crouch: move.crouch,
              jump: move.jump,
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

        const effectiveSprint =
          !st.isCrouching &&
          !st.sprintExhausted &&
          st.stamina > 0 &&
          move.sprint &&
          horizSpeed > 6.3;

        this.updateFootsteps(dt, horizSpeed, st.isGrounded, st.isCrouching, effectiveSprint);
        this.updateFirstPersonCamera(dt, pos.x, pos.y, pos.z, st.isCrouching);

        const reloadProgress = localNet.isReloading
          ? 1 - localNet.reloadRemainingMs / this.lastReloadTotalMs
          : 0;
        this.viewmodel.setReloadState(localNet.isReloading, reloadProgress);
        this.viewmodel.update(dt, horizSpeed, st.isGrounded, st.isCrouching);
      } else {
        this.physicsAccumSec = 0;
        if (this.isSpectator) {
          this.updateSpectatorCamera();
        } else if (localNet) {
          const eyeY = getPlayerEyeHeight(false);
          this.camera.position.set(localNet.x, localNet.y + eyeY, localNet.z);
          this.camera.rotation.set(0, localNet.yaw, 0);
        } else {
          this.camera.position.set(0, 4.4, -12);
          this.camera.lookAt(0, 1.2, 0);
        }
      }

      // Diğer oyuncuların pürüzsüz interpolasyonu
      const offsetMs = this.callbacks.getServerClockOffsetMs?.() ?? 0;
      const renderServerTimeMs = Date.now() + offsetMs - INTERPOLATION_DELAY_MS;
      for (const [id, rig] of this.remoteRigs.entries()) {
        if (this.interpolator.sample(id, renderServerTimeMs, this.tmpPose)) {
          rig.update(dt, this.tmpPose);
        }
      }
    }

    // Havada (+20px) yumuşak nişangah genişleme & yere inince hızlı toparlama (#21)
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
      }
    }

    if (this.damageIndicatorRemSec > 0) {
      this.damageIndicatorRemSec = Math.max(0, this.damageIndicatorRemSec - dt);
    }

    if (this.screenShakeRemSec > 0) {
      this.screenShakeRemSec = Math.max(0, this.screenShakeRemSec - dt);
    }

    // 3D Çizim
    this.renderer.render(this.scene, this.camera);

    // Kısık frekanslı (~20 Hz) React HUD senkronu
    this.hudAccumSec += dt;
    if (this.hudAccumSec >= HUD_PUSH_INTERVAL_SEC) {
      this.hudAccumSec = 0;
      this.pushHudTelemetry();
    }

    this.rafId = window.requestAnimationFrame(this.frameLoop);
  };

  private updateFootsteps(
    dt: number,
    horizSpeed: number,
    isGrounded: boolean,
    isCrouching: boolean,
    isSprinting: boolean
  ): void {
    if (!isGrounded || horizSpeed < 0.8) {
      this.stepDistAccum = 0;
      return;
    }
    this.stepDistAccum += horizSpeed * dt;
    const threshold = isSprinting && !isCrouching ? STEP_DIST_SPRINT : STEP_DIST_WALK;
    if (this.stepDistAccum >= threshold) {
      this.stepDistAccum -= threshold;
      this.audio.playFootstep(isCrouching, isSprinting && !isCrouching);
    }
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
      const intensity = (this.screenShakeRemSec / 0.085) * 0.012;
      shakePitch = (Math.random() * 2 - 1) * intensity;
      shakeRoll = (Math.random() * 2 - 1) * intensity;
    }

    this.camera.position.set(x, y + this.smoothEyeHeight, z);
    this.camera.rotation.set(
      clampPitch(this.pitch + shakePitch),
      this.yaw,
      shakeRoll
    );
  }

  private updateSpectatorCamera(): void {
    const alive = this.getAliveRemotePlayers();
    if (alive.length === 0) {
      this.spectatingName = null;
      this.camera.position.set(0, 4.6, -13.0);
      this.camera.lookAt(0, 1.1, 0);
      return;
    }

    const idx = this.spectateIndex % alive.length;
    const target = alive[idx];
    this.spectatingName = target.nickname;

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
      const moveSpread = this.poligonState.isCrouching ? -2 : Math.min(6, speed * 0.7);

      this.callbacks.onHudUpdate({
        mode: 'poligon',
        fps: this.currentFps,
        hp: PLAYER_PHYSICS.maxHp,
        maxHp: PLAYER_PHYSICS.maxHp,
        isAlive: true,
        awaitingDeploy: false,
        deployRemainingMs: 0,
        respawnRemainingMs: 0,
        isCrouching: this.poligonState.isCrouching,
        isGrounded: this.poligonState.isGrounded,
        stamina: this.poligonState.stamina,
        maxStamina: PLAYER_PHYSICS.maxStamina,
        sprintExhausted: this.poligonState.sprintExhausted,
        isSpectator: false,
        spectatingName: null,
        weaponId: this.poligonWeaponId,
        pendingWeaponId: this.poligonWeaponId,
        ammo: this.poligonAmmo,
        maxAmmo: cfg.magazineSize,
        reserveAmmo: this.poligonReserveAmmo,
        isReloading: this.poligonIsReloading,
        reloadProgress: this.poligonIsReloading
          ? Math.max(0, Math.min(1, 1 - this.poligonReloadRemSec / cfg.reloadSeconds))
          : 0,
        spawnProtected: false,
        spawnProtectionRemainingMs: 0,
        crosshairSpreadPx: Math.max(-2, moveSpread + this.airSpreadPx + this.crosshairKickPx),
        hitmarkerKind: this.hitmarkerKind,
        hitmarkerSeq: this.hitmarkerSeq,
        damageIndicatorAngleRad: null,
        damageIndicatorOpacity: 0,
        lastDeath: null,
        poligonKills: this.poligonKills,
        poligonLastDamageText: this.poligonLastDamageText,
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
    const cfg = WEAPONS[activeWeaponId];
    const predState = this.prediction.getState();
    const speed = Math.hypot(predState.vx, predState.vz);
    const moveSpread = predState.isCrouching ? -2 : Math.min(6, speed * 0.7);
    const dmgOpacity = Math.max(0, Math.min(1, this.damageIndicatorRemSec / 0.55));

    this.callbacks.onHudUpdate({
      mode: 'multiplayer',
      fps: this.currentFps,
      hp: localNet?.hp ?? PLAYER_PHYSICS.maxHp,
      maxHp: PLAYER_PHYSICS.maxHp,
      isAlive: localNet?.isAlive ?? false,
      awaitingDeploy: localNet?.awaitingDeploy ?? false,
      deployRemainingMs: localNet?.deployRemainingMs ?? 0,
      respawnRemainingMs: localNet?.respawnRemainingMs ?? 0,
      isCrouching: localNet?.isAlive ? predState.isCrouching : false,
      isGrounded: localNet?.isAlive ? predState.isGrounded : true,
      stamina: localNet?.isAlive ? predState.stamina : PLAYER_PHYSICS.maxStamina,
      maxStamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: localNet?.isAlive ? predState.sprintExhausted : false,
      isSpectator: this.isSpectator,
      spectatingName: this.spectatingName,
      weaponId: activeWeaponId,
      pendingWeaponId: localNet?.pendingWeaponId ?? activeWeaponId,
      ammo: localNet?.ammo ?? cfg.magazineSize,
      maxAmmo: cfg.magazineSize,
      reserveAmmo: localNet?.reserveAmmo ?? cfg.reserveAmmo,
      isReloading: localNet?.isReloading ?? false,
      reloadProgress:
        localNet && localNet.isReloading
          ? Math.max(0, Math.min(1, 1 - localNet.reloadRemainingMs / this.lastReloadTotalMs))
          : 0,
      spawnProtected: localNet?.spawnProtected ?? false,
      spawnProtectionRemainingMs: localNet?.spawnProtectionRemainingMs ?? 0,
      crosshairSpreadPx: Math.max(-2, moveSpread + this.airSpreadPx + this.crosshairKickPx),
      hitmarkerKind: this.hitmarkerKind,
      hitmarkerSeq: this.hitmarkerSeq,
      damageIndicatorAngleRad: localNet
        ? this.computeDamageAngle(predState.x, predState.z)
        : null,
      damageIndicatorOpacity: dmgOpacity,
      lastDeath: localNet?.lastDeath ?? null,
      poligonKills: 0,
      poligonLastDamageText: null,
      scoreRed: snap?.scoreRed ?? 0,
      scoreBlue: snap?.scoreBlue ?? 0,
      remainingSeconds: snap?.remainingSeconds ?? null,
      elapsedSeconds: snap?.elapsedSeconds ?? 0,
      isOvertime: snap?.isOvertime ?? false,
      targetKills: snap?.targetKills ?? null,
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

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

    for (let i = 0; i < this.dummies.length; i += 1) {
      this.scene.remove(this.dummies[i].root);
      this.dummies[i].dispose();
    }
    this.dummies.length = 0;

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
