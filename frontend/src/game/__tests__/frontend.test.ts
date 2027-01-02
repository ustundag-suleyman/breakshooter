import { readFileSync, statSync } from 'node:fs';
import { shouldPlayMenuMusicForRoute } from '../../App.tsx';
import { BotBadge, BotDifficultyBadge } from '../../components/BotBadge.tsx';
import { BrandMark } from '../../components/BrandMark.tsx';
import { CarbonSceneBg } from '../../components/CarbonSceneBg.tsx';
import { CreateBotMatchModal } from '../../components/CreateBotMatchModal.tsx';
import { CreateLobbyModal } from '../../components/CreateLobbyModal.tsx';
import { DeathOverlay } from '../../components/DeathOverlay.tsx';
import { DeployOverlay } from '../../components/DeployOverlay.tsx';
import { EscSettingsModal } from '../../components/EscSettingsModal.tsx';
import {
  formatCtfAnnouncement,
  resolveGameEscapeAction,
} from '../../components/GameView.tsx';
import {
  HOME_WEAPON_BAR_STATS,
  HomeHeroWeaponCard,
} from '../../components/HomeHeroWeaponCard.tsx';
import { HowToPlayModal } from '../../components/HowToPlayModal.tsx';
import {
  HelpCircleIcon,
  MusicIcon,
  MusicOffIcon,
  PixelPlusGlyph,
  SettingsIcon,
} from '../../components/Icons.tsx';
import { MatchEndOverlay } from '../../components/MatchEndOverlay.tsx';
import { MinimapRadar } from '../../components/MinimapRadar.tsx';
import { Modal, shouldModalHandleEscape } from '../../components/Modal.tsx';
import { PasswordPromptModal } from '../../components/PasswordPromptModal.tsx';
import {
  PixelOperatorAvatar,
  RankChevronGlyph,
} from '../../components/PixelOperatorAvatar.tsx';
import { PixelOperatorPortrait } from '../../components/PixelOperatorPortrait.tsx';
import { QuickNicknameModal } from '../../components/QuickNicknameModal.tsx';
import { ScoreboardOverlay } from '../../components/ScoreboardOverlay.tsx';
import {
  JOYSTICK_SPRINT_THRESHOLD,
  TabletTouchControls,
} from '../../components/TabletTouchControls.tsx';
import { WaitingLobbyView } from '../../components/WaitingLobbyView.tsx';
import { WeaponCardGrid } from '../../components/WeaponCardGrid.tsx';
import { WeaponPixelSprite } from '../../components/WeaponPixelSprite.tsx';
import { SettingsProvider } from '../../context/SettingsContext.tsx';
import { SocketProvider } from '../../context/SocketContext.tsx';
import { ToastProvider } from '../../context/ToastContext.tsx';
import {
  ACTIVE_GAME_MODES,
  UPCOMING_GAME_MODES,
} from '../../data/gameModes.ts';
import {
  DEFAULT_MAP_ID,
  MAP_CATALOG,
  MAP_CHOICES,
  getMapFormatHint,
  getMapLobbyFormatHint,
  getUnsupportedFormatTitle,
} from '../../data/maps.ts';
import { getRoomJoinActionState, HomePage } from '../../pages/HomePage.tsx';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  ADS_ZOOM_FACTOR,
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  AVM_MAP_MATERIAL_IDS,
  AVM_MATCH_FORMATS,
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  COMBAT_SOURCE_IDS,
  CTF_CONFIG,
  CTF_END_CONDITIONS,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_CTF_END_CONDITION,
  DEFAULT_GAME_MODE,
  DEFAULT_MATCH_END_CONDITION,
  DEFAULT_MATCH_FORMAT,
  DEFAULT_MATCH_MODE,
  DESERT_MAP_BOUNDS,
  DESERT_MAP_COLLIDERS,
  DESERT_MAP_MATERIAL_IDS,
  EQUIPMENT_SLOTS,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  HELI_INTRO_MAP_IDS,
  KNIFE_CONFIG,
  LARGE_FORMAT_END_CONDITIONS,
  LARGE_MAP_MATCH_FORMATS,
  MAP_IDS,
  MAP_MATERIAL_IDS,
  MAP_REGISTRY,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  MATCH_MODES,
  MATCH_MODE_LABELS,
  MATCH_MODE_SHORT_LABELS,
  OPERATOR_IDS,
  PISTOL_CONFIG,
  PLAYER_HIT_ZONES,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  PORT_HELI_DROP_SLOTS,
  PORT_HELI_INTRO_CONFIG,
  PORT_MAP_BOUNDS,
  PORT_MAP_COLLIDERS,
  PORT_MAP_MATERIAL_IDS,
  RADAR_CONFIG,
  SERVER_TICK_DT,
  SMALL_FORMAT_END_CONDITIONS,
  SNOW_BASE_MAP_MATERIAL_IDS,
  WEAPONS,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  classifyPlayerHitZone,
  computeCtfMvpScore,
  createThrownGrenadeState,
  evaluateHeliIntroPose,
  generatePelletDirections,
  getCombatSourceMeta,
  getDefaultEndConditionForFormat,
  getDefaultEndConditionForMode,
  getFirearmAdsZoomFactor,
  getHeliDropSlots,
  getHeliIntroPads,
  getLockedWeaponForGameMode,
  getMapDefinition,
  getSupportedEndConditionsForFormat,
  getSupportedFormatsForMap,
  hasHeliIntro,
  isAvmSupportedMatchFormat,
  isFormatSupportedEndCondition,
  isMapSupportedMatchFormat,
  isModeSupportedEndCondition,
  isRestrictedGameMode,
  isSlotAllowedInGameMode,
  isValidMapId,
  isValidMatchFormat,
  isValidMatchMode,
  stepGrenadePhysics,
  validateEndConditionForFormat,
  type CtfStateNet,
  type MapMaterialId,
  type PlayerMatchStat,
  type PlayerNetState,
  type PlayerPhysicsState,
  type RoomSummary,
} from '@breakshooter/shared';
import { CtfFlagVisuals } from '../CtfFlagVisuals.ts';
import {
  ALL_SFX_KEYS,
  AudioEngine,
  MAX_WORLD_VOICES,
  MENU_MUSIC_INTRO_GAIN,
  MENU_MUSIC_SRC,
  MENU_MUSIC_TARGET_GAIN,
  PRIORITY_SFX_KEYS,
  SECONDARY_SFX_KEYS,
  SFX_BASE_PATH,
  computeDistanceLowpassHz,
} from '../AudioEngine.ts';
import { HeliIntroScene, getHeliDownwashColor } from '../HeliIntroScene.ts';
import {
  getDefaultMapSurface,
  resolveColliderSurface,
  resolveImpactSurface,
  resolveSurfaceMaterial,
} from '../audioSurface.ts';
import { CharacterRig } from '../CharacterRig.ts';
import { EffectsPool } from '../EffectsPool.ts';
import {
  ADS_CAMERA_FOV_DEG,
  ADS_SENSITIVITY_MULTIPLIER,
  BASE_CAMERA_FOV_DEG,
  CAMERA_LANDING_DIP_MAX,
  DEATH_FALL_3P_ANGLE_RAD,
  DEATH_FALL_3P_STAY_END_SEC,
  DEATH_FALL_3P_TOTAL_SEC,
  DEATH_FALL_3P_TUMBLE_SEC,
  DEATH_FALL_DURATION_SEC,
  DEATH_FALL_GROUND_EYE_Y,
  DEATH_FALL_MAX_ROLL_RAD,
  DEATH_FALL_REDUCED_DURATION_SEC,
  DEATH_FALL_REDUCED_MAX_ROLL_RAD,
  DEATH_FALL_REDUCED_SOUND_AT_SEC,
  DEATH_FALL_SOUND_AT_SEC,
  FOOTSTEP_MIN_SPEED,
  SLIDE_CAMERA_ROLL_RAD,
  SLIDE_FOV_BONUS_DEG,
  SPRINT_FOV_BONUS_DEG,
  WALK_SLIDE_CAMERA_ROLL_RAD,
  WALK_SLIDE_FOV_BONUS_DEG,
  WALK_CAMERA_BOB_AMPLITUDES,
  canUseAds,
  computeDamageCornerDecaySec,
  computeDamageCornerPeak,
  computeCrosshairMoveSpreadPx,
  computeCrosshairGapPx,
  computeDynamicTargetFovDeg,
  computeSlideCameraRollRad,
  getWeaponDisplayName,
  computeKdRatio,
  computeReloadShellCount,
  cycleEquipmentSlot,
  evaluateDeathFall1P,
  evaluateDeathFall3P,
  evaluateWalkCameraBob,
  formatHitZoneLabel,
  getAdsCameraFovDeg,
  getAdsSensitivityMultiplier,
  getAvailableEquipmentSlots,
  getSlotMoveSpeedMultiplier,
  resolveDesktopCrouchInput,
  resolveGrenadeToggleSlot,
  shouldPlayFootstep,
  sortMatchStatsAndPickMvp,
} from '../equipment.ts';
import { MatchHud, getHeliIntroPhaseSubtitle } from '../../components/MatchHud.tsx';
import type { HudTelemetry } from '../GameEngine.ts';
import {
  DESERT_HERO_SHOT_PRESET,
  SNOW_BASE_HERO_SHOT_PRESET,
  buildAvmMapScene,
  buildMapScene,
} from '../MapBuilder.ts';
import {
  MinimapRenderer,
  clampToSquareBorder,
  computeEnemyPingAlpha,
  computeGrenadePingVisual,
  computeNorthMarkerPosition,
  worldToRadarMeters,
  worldToRadarScreen,
  type MinimapFrameState,
} from '../MinimapRenderer.ts';
import {
  LocalPredictionController,
  RemotePlayerInterpolator,
  type InterpolatedRemotePose,
} from '../PredictionController.ts';
import {
  DEFAULT_GAME_SETTINGS,
  clampGameSettings,
  getTargetPixelRatio,
} from '../settings.ts';
import { TextureAtlas } from '../TextureAtlas.ts';
import {
  ViewmodelController,
  buildGrenadeMesh,
  buildHealInjectorMesh,
  buildKnifeMesh,
  buildShotgunShellMesh,
  buildWeaponMesh,
  disposeObjectTree,
} from '../WeaponModels.ts';
import { detectDeviceInputMode } from '../../utils/device.ts';
import { parseRoute } from '../../utils/router.ts';
import { formatClock, getPerfClass, getPingClass } from '../../utils/format.ts';

function geometryContainsColor(mesh: THREE.Mesh, hex: number): boolean {
  const colors = mesh.geometry.getAttribute('color');
  if (!colors) return false;
  const expected = new THREE.Color(hex);
  for (let i = 0; i < colors.count; i += 1) {
    if (
      Math.abs(colors.getX(i) - expected.r) < 1e-5 &&
      Math.abs(colors.getY(i) - expected.g) < 1e-5 &&
      Math.abs(colors.getZ(i) - expected.b) < 1e-5
    ) return true;
  }
  return false;
}

function makeMockAtlas(): TextureAtlas {
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const canvasTex = dummyTex as unknown as THREE.CanvasTexture;
  return {
    getMapTexture: (_id: MapMaterialId) => canvasTex,
    getTeamSkin: () => ({
      headFront: canvasTex,
      headSide: canvasTex,
      torso: canvasTex,
      vest: canvasTex,
      upperArm: canvasTex,
      forearm: canvasTex,
      thigh: canvasTex,
      shin: canvasTex,
      gear: canvasTex,
      boot: canvasTex,
    }),
    getDummyTextures: () => {
      throw new Error('not needed');
    },
    getShotgunShellTexture: () => dummyTex,
    dispose: () => dummyTex.dispose(),
  } as unknown as TextureAtlas;
}

function makePhysicsState(overrides: Partial<PlayerPhysicsState> = {}): PlayerPhysicsState {
  return {
    x: POLIGON_SPAWN.x,
    y: POLIGON_SPAWN.y,
    z: POLIGON_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    isCrouching: false,
    isGrounded: true,
    moveSpeedMultiplier: 1.0,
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
    ...overrides,
  };
}

function makeNetPlayer(overrides: Partial<PlayerNetState> = {}): PlayerNetState {
  return {
    id: 'p1',
    nickname: 'Kaptan',
    team: 'red',
    operatorId: 'kaplan',
    isBot: false,
    x: 0,
    y: 0,
    z: -13.5,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    hp: PLAYER_PHYSICS.maxHp,
    isAlive: true,
    awaitingDeploy: false,
    deployRemainingMs: 0,
    isCrouching: false,
    isGrounded: true,
    weaponId: 'rifle',
    pendingWeaponId: 'rifle',
    activeSlot: 'primary',
    grenades: GRENADE_CONFIG.maxCarry,
    healCharges: HEAL_INJECTOR_CONFIG.maxCarry,
    isHealing: false,
    healRemainingMs: 0,
    healRechargeRemainingMs: 0,
    ammo: WEAPONS.rifle.magazineSize,
    reserveAmmo: WEAPONS.rifle.reserveAmmo,
    pistolAmmo: PISTOL_CONFIG.magazineSize,
    pistolReserveAmmo: PISTOL_CONFIG.reserveAmmo,
    isAds: false,
    isReloading: false,
    reloadRemainingMs: 0,
    stamina: PLAYER_PHYSICS.maxStamina,
    sprintExhausted: false,
    staminaRegenDelayRemaining: 0,
    isSprinting: false,
    isSliding: false,
    slideKind: 'none',
    slideDirX: 0,
    slideDirZ: 0,
    slideRemainingSec: 0,
    slideCooldownRemaining: 0,
    sprintSuppressRemaining: 0,
    spawnProtected: false,
    spawnProtectionRemainingMs: 0,
    respawnRemainingMs: 0,
    kills: 0,
    deaths: 0,
    damageDealt: 0,
    flagCaptures: 0,
    flagReturns: 0,
    carryingFlag: null,
    ping: 24,
    lastProcessedSeq: 0,
    lastDeath: null,
    ...overrides,
  };
}

describe('MapBuilder statik AVM geometri birleştirme', () => {
  it('58 AVM kutusunu en fazla 14 statik materyal meshine birleştirir (klasik 58*12 üçgen, stilize Vertex AO + tavan castShadow=false)', () => {
    const atlas = makeMockAtlas();
    const classicBuilt = buildAvmMapScene(atlas, AVM_MAP_COLLIDERS, 'classic');

    expect(AVM_MAP_COLLIDERS.length).toBe(58);
    expect(classicBuilt.meshCount).toBe(AVM_MAP_MATERIAL_IDS.length);
    expect(classicBuilt.meshCount).toBeLessThanOrEqual(14);
    expect(classicBuilt.group.children.length).toBe(classicBuilt.meshCount);

    let classicTriangles = 0;
    for (const child of classicBuilt.group.children) {
      expect(child).toBeInstanceOf(THREE.Mesh);
      const mesh = child as THREE.Mesh;
      const pos = mesh.geometry.getAttribute('position');
      const uv = mesh.geometry.getAttribute('uv');
      const index = mesh.geometry.getIndex();
      expect(pos.count).toBeGreaterThan(0);
      expect(uv.count).toBe(pos.count);
      expect(index).not.toBeNull();
      expect(mesh.geometry.getAttribute('color')).toBeUndefined();
      expect(mesh.castShadow).toBe(false);
      expect(mesh.receiveShadow).toBe(false);
      classicTriangles += (index?.count ?? 0) / 3;
    }

    expect(classicTriangles).toBe(58 * 12);
    classicBuilt.dispose();

    const stylizedBuilt = buildAvmMapScene(atlas, AVM_MAP_COLLIDERS, 'stylized');
    expect(stylizedBuilt.meshCount).toBe(AVM_MAP_MATERIAL_IDS.length);
    let stylizedTriangles = 0;
    let ceilingMesh: THREE.Mesh | null = null;
    for (const child of stylizedBuilt.group.children) {
      const mesh = child as THREE.Mesh;
      const index = mesh.geometry.getIndex();
      stylizedTriangles += (index?.count ?? 0) / 3;
      expect(mesh.geometry.getAttribute('color')).toBeDefined();
      expect((mesh.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
      if (mesh.name === 'map_batch_mall_ceiling_grid') {
        ceilingMesh = mesh;
      }
    }
    expect(stylizedTriangles).toBeGreaterThan(58 * 12);
    expect(ceilingMesh).not.toBeNull();
    expect(ceilingMesh!.castShadow).toBe(false);
    stylizedBuilt.dispose();
    atlas.dispose();
  });
});

describe('LocalPredictionController & RemotePlayerInterpolator (v0.5 Shift -%30 yavaş yürüme, ADS -%20 hız & M1911)', () => {
  it('yerel hareket tahminini uygular ve lastProcessedSeq ile sunucu mutabakatı yapar', () => {
    const controller = new LocalPredictionController(makePhysicsState());
    controller.reconcile(makeNetPlayer({ x: 0, y: 0, z: -13.5, lastProcessedSeq: 0 }));

    const packets = [];
    for (let i = 0; i < 6; i += 1) {
      packets.push(
        controller.applyLocalStep(
          {
            dt: SERVER_TICK_DT,
            forward: 1,
            strafe: 0,
            walk: false,
            sprint: false,
            crouch: false,
            jump: false,
            ads: false,
            yaw: Math.PI,
            pitch: 0,
          },
          1.0
        )
      );
    }

    expect(controller.getPendingCount()).toBe(6);
    const predictedZ = controller.getState().z;
    expect(predictedZ).toBeGreaterThan(-13.5);

    const midZ = -13.5 + PLAYER_PHYSICS.walkSpeed * SERVER_TICK_DT * 3;
    controller.reconcile(
      makeNetPlayer({
        x: 0,
        y: 0,
        z: midZ,
        lastProcessedSeq: packets[2].seq,
      })
    );

    expect(controller.getPendingCount()).toBe(3);
    expect(controller.getState().z).toBeCloseTo(predictedZ, 2);
  });

  it('Shift (sprint: true) 360° tüm yönlerde +%25 hızlı koşu (6.1875 m/s) uygular, stamina tüketir ve ADS/ateş anında keser', () => {
    const dirs: ReadonlyArray<{ forward: number; strafe: number }> = [
      { forward: 1, strafe: 0 },
      { forward: -1, strafe: 0 },
      { forward: 0, strafe: 1 },
      { forward: 0, strafe: -1 },
      { forward: 1, strafe: 1 },
    ];

    for (const dir of dirs) {
      const ctrl = new LocalPredictionController(makePhysicsState());
      ctrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
      const pkt = ctrl.applyLocalStep(
        {
          dt: SERVER_TICK_DT,
          forward: dir.forward,
          strafe: dir.strafe,
          walk: false,
          sprint: true,
          crouch: false,
          jump: false,
          ads: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
      expect(pkt.sprint).toBe(true);
      const speed = Math.hypot(ctrl.getState().vx, ctrl.getState().vz);
      expect(speed).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 4);
      expect(ctrl.getState().isSprinting).toBe(true);
      expect(ctrl.getState().stamina).toBeLessThan(PLAYER_PHYSICS.maxStamina);
    }

    // ADS açıkken sprint anında kesilir ve ADS yürüme hızı (4.95 * 0.8 = 3.96 m/s) uygulanır
    const adsCtrl = new LocalPredictionController(makePhysicsState());
    adsCtrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
    adsCtrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        walk: false,
        sprint: true,
        crouch: false,
        jump: false,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(adsCtrl.getState().isSprinting).toBe(false);
    expect(Math.hypot(adsCtrl.getState().vx, adsCtrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // Çömelme (sprint kapalı) hızı 2.80 m/s'dir
    const crouchCtrl = new LocalPredictionController(makePhysicsState());
    crouchCtrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
    crouchCtrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        walk: false,
        sprint: false,
        crouch: true,
        jump: false,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(crouchCtrl.getState().isCrouching).toBe(true);
    expect(Math.hypot(crouchCtrl.getState().vx, crouchCtrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.crouchSpeed,
      4
    );
  });

  it('v1.9.0 LocalPredictionController BO7 Slide + Slide-Cancel ve stamina sunucu mutabakatını sıfır kaymayla yapar', () => {
    const ctrl = new LocalPredictionController(makePhysicsState());
    ctrl.reconcile(makeNetPlayer({ x: 0, y: 0, z: -13.5, lastProcessedSeq: 0 }));

    // 1. Önce 1 tick sprint başlat, sonra 2. tick'te C (slide: true) tetikle
    const p1 = ctrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        crouch: false,
        jump: false,
        slide: false,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    const p2 = ctrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        crouch: false,
        jump: false,
        slide: true,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(p1.seq).toBe(1);
    expect(p2.slide).toBe(true);
    expect(ctrl.getState().isSliding).toBe(true);
    expect(ctrl.getState().stamina).toBeLessThanOrEqual(80);
    expect(Math.hypot(ctrl.getState().vx, ctrl.getState().vz)).toBeGreaterThan(6.5);

    // 2. Sunucudan kayma başlangıç snapshot'ı gelince stamina/slide alanları sıfır sapmayla mutabık kalır
    const snapState = { ...ctrl.getState() };
    ctrl.reconcile(
      makeNetPlayer({
        x: snapState.x,
        y: snapState.y,
        z: snapState.z,
        vx: snapState.vx,
        vy: snapState.vy,
        vz: snapState.vz,
        isSprinting: snapState.isSprinting,
        isSliding: snapState.isSliding,
        slideDirX: snapState.slideDirX,
        slideDirZ: snapState.slideDirZ,
        slideRemainingSec: snapState.slideRemainingSec,
        slideCooldownRemaining: snapState.slideCooldownRemaining,
        stamina: snapState.stamina,
        sprintExhausted: snapState.sprintExhausted,
        staminaRegenDelayRemaining: snapState.staminaRegenDelayRemaining,
        sprintSuppressRemaining: snapState.sprintSuppressRemaining,
        lastProcessedSeq: p2.seq,
      })
    );
    expect(ctrl.getState().isSliding).toBe(true);
    expect(ctrl.getState().stamina).toBeCloseTo(snapState.stamina, 3);

    // 3. Space ile Slide-Jump iptali -> kayma biter, cooldown 0.8 sn başlar
    ctrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: true,
        slide: false,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(ctrl.getState().isSliding).toBe(false);
    expect(ctrl.getState().slideCooldownRemaining).toBeGreaterThan(0.7);
  });

  it('mutabakatta M1911 (+15%), bıçak (+20%), bomba (1.0), SMG (+10%) ve Sniper (0.75) hız çarpanlarını uygular', () => {
    const controller = new LocalPredictionController(makePhysicsState());

    controller.reconcile(makeNetPlayer({ activeSlot: 'pistol', weaponId: 'rifle' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(PISTOL_CONFIG.moveSpeedMultiplier);

    controller.reconcile(makeNetPlayer({ activeSlot: 'knife', weaponId: 'rifle' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(KNIFE_CONFIG.moveSpeedMultiplier);

    controller.reconcile(makeNetPlayer({ activeSlot: 'grenade', weaponId: 'smg' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(1.0);

    controller.reconcile(makeNetPlayer({ activeSlot: 'primary', weaponId: 'smg' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(WEAPONS.smg.moveSpeedMultiplier);

    controller.reconcile(makeNetPlayer({ activeSlot: 'primary', weaponId: 'sniper' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(0.75);
    expect(controller.getState().moveSpeedMultiplier).toBe(WEAPONS.sniper.moveSpeedMultiplier);
  });

  it('diğer oyuncuları iki snapshot arasında pürüzsüz interpole eder, sprint/slide alanlarını taşır ve doğuş sıçramasını anında uygular', () => {
    const interp = new RemotePlayerInterpolator();
    interp.pushSnapshot(1000, [
      makeNetPlayer({
        id: 'enemy',
        x: 0,
        z: 0,
        yaw: 0,
        isSprinting: false,
        isSliding: true,
        slideDirX: 0,
        slideDirZ: -1,
      }),
    ]);
    interp.pushSnapshot(1100, [
      makeNetPlayer({
        id: 'enemy',
        x: 0.6,
        z: 0.8,
        yaw: Math.PI / 2,
        isSprinting: false,
        isSliding: true,
        slideDirX: 1,
        slideDirZ: 0,
      }),
    ]);

    const out: InterpolatedRemotePose = {
      x: 0,
      y: 0,
      z: 0,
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

    const ok = interp.sample('enemy', 1050, out);
    expect(ok).toBe(true);
    expect(out.x).toBeCloseTo(0.3, 3);
    expect(out.z).toBeCloseTo(0.4, 3);
    expect(out.yaw).toBeCloseTo(Math.PI / 4, 3);
    expect(out.isSliding).toBe(true);
    expect(out.slideDirX).toBeCloseTo(0.5, 3);
    expect(out.slideDirZ).toBeCloseTo(-0.5, 3);

    interp.pushSnapshot(1200, [
      makeNetPlayer({ id: 'enemy', x: 10, z: 20, yaw: Math.PI, isSprinting: true, isSliding: false }),
    ]);
    interp.sample('enemy', 1150, out);
    expect(out.x).toBe(10);
    expect(out.z).toBe(20);
    expect(out.isSprinting).toBe(true);
    expect(out.isSliding).toBe(false);
  });
});

describe('v0.4 1P/3P Pixel-Art Tisaş M1911, Silahlar, TurboDuty Kinematiği ve Efekt Havuzu', () => {
  it('Tisaş M1911 (11 parça), 3 ana silah, kırmızı 12 cal fişek, bıçak, el bombası ve can iğnesi (10 parça) doğru parça yapısına sahiptir', () => {
    const shotgun = buildWeaponMesh('shotgun');
    const rifle = buildWeaponMesh('rifle');
    const smg = buildWeaponMesh('smg');
    const pistol = buildWeaponMesh('pistol');
    const shell = buildShotgunShellMesh();
    const knife = buildKnifeMesh();
    const grenadeWorld = buildGrenadeMesh(true);
    const healInjector = buildHealInjectorMesh();

    expect(pistol.structuralPartCount).toBe(11);
    expect(pistol.slideGroup).not.toBeNull();
    expect(pistol.magazinePart).not.toBeNull();

    expect(shotgun.structuralPartCount).toBe(14);
    expect(shotgun.barrelPivot).not.toBeNull();
    expect(shotgun.topBreakLever).not.toBeNull();

    expect(rifle.structuralPartCount).toBe(14);
    expect(rifle.magazinePart).not.toBeNull();
    expect(rifle.chargingPart).not.toBeNull();

    expect(smg.structuralPartCount).toBe(13);
    expect(smg.magazinePart).not.toBeNull();
    expect(smg.chargingPart).not.toBeNull();

    expect(shell.structuralPartCount).toBe(5);
    expect(shell.ownedTexture?.magFilter).toBe(THREE.NearestFilter);
    expect(shell.ownedTexture?.generateMipmaps).toBe(false);

    expect(knife.structuralPartCount).toBe(8);
    expect(grenadeWorld.structuralPartCount).toBe(8);
    expect(grenadeWorld.ledMesh).not.toBeNull();

    expect(healInjector.structuralPartCount).toBe(10);
    expect(healInjector.plungerPart.children.length).toBe(2);
    expect(healInjector.serumPart).toBeInstanceOf(THREE.Mesh);

    disposeObjectTree(shotgun.group);
    disposeObjectTree(rifle.group);
    disposeObjectTree(smg.group);
    disposeObjectTree(pistol.group);
    disposeObjectTree(shell.group);
    shell.ownedTexture?.dispose();
    disposeObjectTree(knife.group);
    disposeObjectTree(grenadeWorld.group);
    disposeObjectTree(healInjector.group);
  });

  it('ViewmodelController M1911 ateş/reload, 180 ms draw, mouse sway, Beretta 6 fişek ve 1P Can İğnesi animasyonlarını yürütür', () => {
    const vm = new ViewmodelController();

    // Tisaş M1911 slot geçişi -> draw animasyonu sıfırdan başlar
    vm.setActiveSlot('pistol');
    expect(vm.getDrawProgress()).toBe(0);
    vm.update(0.09, 4.95, true, false, false, false, 1, 0);
    expect(vm.getDrawProgress()).toBeCloseTo(0.5, 2);
    vm.update(0.12, 4.95, true, false, false, false, 1, 0);
    expect(vm.getDrawProgress()).toBe(1);

    // Mouse sway tepki verir ve hareketsizken sıfıra sönümlenir
    vm.pushLookDelta(35, -20);
    vm.update(0.016, 0, true, false, false, false, 0, 0);
    const swayAfterMove = vm.getSwayOffsets();
    expect(Math.abs(swayAfterMove.x)).toBeGreaterThan(0);
    expect(Math.abs(swayAfterMove.roll)).toBeGreaterThan(0);

    // M1911 ateş & 1.35 sn şarjör animasyonu (mag drop + slide pull)
    vm.triggerFire();
    vm.update(0.016, 0, true, false, false, false, 0, 0);
    vm.setReloadState(true, 0.35);
    vm.update(0.016, 0, true, false, false, false, 0, 0);
    vm.setReloadState(true, 0.8);
    vm.update(0.016, 0, true, false, false, false, 0, 0);
    vm.setReloadState(false, 0);

    // v0.7 Beretta DT11 6 fişek kırmızı 12 cal yükleme
    vm.setActiveSlot('primary');
    vm.setWeapon('shotgun');
    vm.setReloadShellCount(6);
    expect(vm.getReloadShellCount()).toBe(6);
    vm.setReloadShellCount(9);
    expect(vm.getReloadShellCount()).toBe(WEAPONS.shotgun.magazineSize);
    vm.setReloadState(true, 0.1);
    vm.update(0.016, 0, true, false);
    expect(vm.isShellVisible()).toBe(false);
    vm.setReloadState(true, 0.45);
    vm.update(0.016, 0, true, false);
    expect(vm.isShellVisible()).toBe(true);
    vm.setReloadState(true, 0.9);
    vm.update(0.016, 0, true, false);
    expect(vm.isShellVisible()).toBe(false);
    vm.setReloadState(false, 0);

    // v0.7 Can Yenileme İğnesi 4 fazlı 1P animasyonu
    expect(vm.isHealInjectorVisible()).toBe(false);
    vm.setHealState(true, 0.15);
    vm.update(0.016, 0, true, false);
    expect(vm.isHealInjectorVisible()).toBe(true);
    vm.setHealState(true, 0.62);
    vm.update(0.016, 0, true, false);
    expect(vm.isHealInjectorVisible()).toBe(true);
    vm.setHealState(false, 0);
    vm.update(0.016, 0, true, false);
    expect(vm.isHealInjectorVisible()).toBe(false);

    // Bıçak & El Bombası (sprint & slide pozları dahil)
    vm.setActiveSlot('knife');
    vm.triggerMelee();
    vm.update(0.1, 6.1875, true, false, true, false, -1, 0);
    vm.setActiveSlot('grenade');
    vm.triggerGrenadeThrow();
    vm.setActiveSlot('primary');
    vm.update(0.3, 8.0, true, false, false, true, 0, 0);

    vm.dispose();
  });

  it('EffectsPool mermi izi (pistol dahil), kıvılcım ve bomba patlama efektlerini havuzdan hatasız yürütür', () => {
    const pool = new EffectsPool();
    pool.spawnTracer({ x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.5, z: -10 }, 'rifle');
    pool.spawnTracer({ x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.5, z: -8 }, 'pistol');
    pool.spawnSparks({ x: 0, y: 1.5, z: -10 }, 'hit');
    pool.spawnExplosion({ x: 2, y: 0.4, z: -5 });

    for (let i = 0; i < 35; i += 1) {
      pool.update(0.02);
    }
    pool.clear();
    pool.dispose();
  });
});

describe('v0.4 4 Slot Scroll, Silah Bazlı ADS FOV, 1P/3P Ölüm Yere Düşme ve MVP Sıralaması', () => {
  it('Scroll döngüsü primary <-> pistol <-> knife <-> grenade geçer ve 0 bombada grenade slotunu atlar', () => {
    expect(EQUIPMENT_SLOTS).toEqual(['primary', 'pistol', 'knife', 'grenade']);

    expect(cycleEquipmentSlot('primary', 1, 1)).toBe('pistol');
    expect(cycleEquipmentSlot('pistol', 1, 1)).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 1)).toBe('grenade');
    expect(cycleEquipmentSlot('grenade', 1, 1)).toBe('primary');
    expect(cycleEquipmentSlot('primary', -1, 1)).toBe('grenade');

    // Bomba 0 iken grenade atlanır
    expect(cycleEquipmentSlot('primary', 1, 0)).toBe('pistol');
    expect(cycleEquipmentSlot('pistol', 1, 0)).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 0)).toBe('primary');
    expect(cycleEquipmentSlot('primary', -1, 0)).toBe('knife');

    // v1.1.0 Yıkıcı Mod (shotgun_only) yalnızca primary <-> knife arasında döner
    expect(getAvailableEquipmentSlots(1, 'shotgun_only')).toEqual(['primary', 'knife']);
    expect(cycleEquipmentSlot('primary', 1, 1, 'shotgun_only')).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 1, 'shotgun_only')).toBe('primary');
    expect(cycleEquipmentSlot('primary', -1, 1, 'shotgun_only')).toBe('knife');
  });

  it('Silah bazlı ADS yakınlaştırma (1.10x / 1.15x / 1.20x / 1.25x), FOV ve hassasiyeti doğru hesaplar', () => {
    expect(ADS_CAMERA_FOV_DEG).toBeCloseTo(60, 4);
    expect(ADS_SENSITIVITY_MULTIPLIER).toBeCloseTo(0.8, 4);

    expect(getFirearmAdsZoomFactor('shotgun', 'primary')).toBe(1.1);
    expect(getFirearmAdsZoomFactor('rifle', 'pistol')).toBe(1.15);
    expect(getFirearmAdsZoomFactor('smg', 'primary')).toBe(1.2);
    expect(getFirearmAdsZoomFactor('rifle', 'primary')).toBe(1.25);
    expect(getFirearmAdsZoomFactor('rifle', 'knife')).toBe(1.0);

    expect(getAdsCameraFovDeg('shotgun', 'primary')).toBeCloseTo(75 / 1.1, 2);
    expect(getAdsCameraFovDeg('rifle', 'pistol')).toBeCloseTo(75 / 1.15, 2);
    expect(getAdsCameraFovDeg('smg', 'primary')).toBeCloseTo(75 / 1.2, 2);
    expect(getAdsCameraFovDeg('rifle', 'primary')).toBeCloseTo(60.0, 2);

    expect(getAdsSensitivityMultiplier('shotgun', 'primary')).toBeCloseTo(1 / 1.1, 3);
    expect(getAdsSensitivityMultiplier('rifle', 'pistol')).toBeCloseTo(1 / 1.15, 3);
    expect(getAdsSensitivityMultiplier('smg', 'primary')).toBeCloseTo(1 / 1.2, 3);
    expect(getAdsSensitivityMultiplier('rifle', 'primary')).toBeCloseTo(0.8, 3);

    const base = {
      held: true,
      controlActive: true,
      inputBlocked: false,
      isAlive: true,
      activeSlot: 'primary' as const,
      isReloading: false,
      isThrowingGrenade: false,
    };

    expect(canUseAds(base)).toBe(true);
    expect(canUseAds({ ...base, activeSlot: 'pistol' })).toBe(true);
    expect(canUseAds({ ...base, held: false })).toBe(false);
    expect(canUseAds({ ...base, activeSlot: 'knife' })).toBe(false);
    expect(canUseAds({ ...base, activeSlot: 'grenade' })).toBe(false);
    expect(canUseAds({ ...base, isReloading: true })).toBe(false);
    expect(canUseAds({ ...base, isThrowingGrenade: true })).toBe(false);
    expect(canUseAds({ ...base, isHealing: true })).toBe(false);
    expect(canUseAds({ ...base, isAlive: false })).toBe(false);
    expect(canUseAds({ ...base, inputBlocked: true })).toBe(false);
    expect(canUseAds({ ...base, controlActive: false })).toBe(false);
  });

  it('1P ölüm yere düşme eğrisi (0.75 sn normal ve 0.35 sn reduced-motion) doğru kinematik üretir', () => {
    const start = evaluateDeathFall1P(0, 1.62, 0, 1, false);
    expect(start.eyeHeight).toBeCloseTo(1.62, 3);
    expect(start.weaponVisible).toBe(true);
    expect(start.vignetteOpacity).toBe(0);
    expect(start.progress01).toBe(0);

    // 0.25 sn -> silah gizlenmiş, kamera hızlanarak iniyor
    const mid = evaluateDeathFall1P(0.25, 1.62, 0, 1, false);
    expect(mid.weaponVisible).toBe(false);
    expect(mid.eyeHeight).toBeLessThan(1.62);
    expect(mid.eyeHeight).toBeGreaterThan(DEATH_FALL_GROUND_EYE_Y);
    expect(mid.rollRad).toBeGreaterThan(0);

    // 0.66 sn -> zemin oturması (hafif mikro-sekme)
    const settle = evaluateDeathFall1P(0.66, 1.62, 0, 1, false);
    expect(settle.eyeHeight).toBeGreaterThan(DEATH_FALL_GROUND_EYE_Y);

    // 0.75 sn -> zemin 0.22 m, ±62° roll, 0.55 vinyet, tamamlandı
    const end = evaluateDeathFall1P(DEATH_FALL_DURATION_SEC, 1.62, 0, -1, false);
    expect(end.eyeHeight).toBeCloseTo(DEATH_FALL_GROUND_EYE_Y, 3);
    expect(Math.abs(end.rollRad)).toBeCloseTo(DEATH_FALL_MAX_ROLL_RAD, 3);
    expect(end.rollRad).toBeLessThan(0);
    expect(end.vignetteOpacity).toBeCloseTo(0.55, 3);
    expect(end.progress01).toBe(1);

    // Reduced motion -> 0.35 sn, maks ±15° roll, sekme yok, 0.45 vinyet
    const reducedEnd = evaluateDeathFall1P(
      DEATH_FALL_REDUCED_DURATION_SEC,
      1.62,
      0,
      1,
      true
    );
    expect(reducedEnd.eyeHeight).toBeCloseTo(DEATH_FALL_GROUND_EYE_Y, 3);
    expect(Math.abs(reducedEnd.rollRad)).toBeCloseTo(DEATH_FALL_REDUCED_MAX_ROLL_RAD, 3);
    expect(reducedEnd.vignetteOpacity).toBeCloseTo(0.45, 3);
    expect(reducedEnd.progress01).toBe(1);
  });

  it('3P ölüm devrilme yaşam döngüsü (0–0.45–1.85–2.20 sn) ve CharacterRig erken doğuş sıfırlaması doğru çalışır', () => {
    const tumbleEnd = evaluateDeathFall3P(DEATH_FALL_3P_TUMBLE_SEC, 1);
    expect(tumbleEnd.visible).toBe(true);
    expect(tumbleEnd.yOffset).toBeCloseTo(0.16, 3);
    expect(tumbleEnd.tiltRad).toBeCloseTo(DEATH_FALL_3P_ANGLE_RAD, 3);

    const stay = evaluateDeathFall3P(1.2, 1);
    expect(stay.visible).toBe(true);
    expect(stay.yOffset).toBeCloseTo(0.16, 3);
    expect(stay.scaleY).toBe(1);

    const fading = evaluateDeathFall3P((DEATH_FALL_3P_STAY_END_SEC + DEATH_FALL_3P_TOTAL_SEC) / 2, 1);
    expect(fading.visible).toBe(true);
    expect(fading.scaleY).toBeLessThan(1);

    const done = evaluateDeathFall3P(DEATH_FALL_3P_TOTAL_SEC, 1);
    expect(done.visible).toBe(false);
    expect(done.finished).toBe(true);

    // CharacterRig entegrasyonu: canlı -> ölü devrilme başlatır, 2.20 sn sonra kapanır, erken doğuşta anında sıfırlanır
    const atlas = makeMockAtlas();
    const rig = new CharacterRig(atlas, 'blue', 'Mert', false);
    rig.setEquipment('rifle', 'pistol');
    rig.triggerMuzzleFlash();

    const alivePose = {
      x: 2,
      y: 0,
      z: 3,
      yaw: 0.4,
      pitch: 0,
      speedHoriz: 0,
      isCrouching: false,
      isGrounded: true,
      isAlive: true,
      awaitingDeploy: false,
      spawnProtected: false,
    };

    rig.update(0.016, alivePose);
    expect(rig.root.visible).toBe(true);
    expect(rig.isDeathFallActive()).toBe(false);

    // Ölüm anı
    rig.update(0.45, { ...alivePose, isAlive: false });
    expect(rig.isDeathFallActive()).toBe(true);
    expect(rig.root.visible).toBe(true);
    expect(Math.abs(rig.root.rotation.z)).toBeCloseTo(DEATH_FALL_3P_ANGLE_RAD, 2);

    // Erken doğuşta anında sıfırlanır
    rig.update(0.016, alivePose);
    expect(rig.isDeathFallActive()).toBe(false);
    expect(rig.root.rotation.z).toBe(0);
    expect(rig.root.scale.y).toBe(1);

    // Tam 2.20 sn sonunda gizlenir
    rig.update(0.5, { ...alivePose, isAlive: false });
    rig.update(1.8, { ...alivePose, isAlive: false });
    expect(rig.isDeathFallActive()).toBe(false);
    expect(rig.root.visible).toBe(false);

    rig.dispose();
    atlas.dispose();
  });

  it('v1.8.5 Tüm 4 operatör (Kaplan, Tilki, Kurt, Şahin) sıfır-oval ince pahlı taktik blok, inverted-hull kontur, bütçe (stylized <=34 dc / <=9k tris, classic <=22 dc / <=4.8k tris) ve 1.79-1.805m / 1.24-1.255m kalibrasyonuna uyar', () => {
    const rigSource = readFileSync(
      new URL('../CharacterRig.ts', import.meta.url),
      'utf8'
    );
    const bodyBuilderSource = rigSource.slice(
      0,
      rigSource.indexOf('export class CharacterRig')
    );
    expect(rigSource).not.toContain('MeshLambertMaterial');
    expect(bodyBuilderSource).toContain('RoundedBoxGeometry');
    expect(bodyBuilderSource).toContain('mergeGeometries');
    expect(bodyBuilderSource).toContain('mergeVertices');
    expect(bodyBuilderSource).toContain('operatorBodyGeometryCache');
    expect(bodyBuilderSource).toContain('sharedRigGeometry');
    expect(bodyBuilderSource).toContain('sharedOutlineMaterial');
    expect(bodyBuilderSource).toContain('createInvertedHullOutlineGeometry');
    // v1.8.5 §1.1 & §5.3: Gövde, kafa, uzuv, mafsal ve operatör aksesuarlarında sıfır oval
    expect(bodyBuilderSource).not.toContain('SphereGeometry');
    expect(bodyBuilderSource).not.toContain('CylinderGeometry');
    expect(bodyBuilderSource).not.toContain('CapsuleGeometry');
    expect(bodyBuilderSource).not.toContain('TorusGeometry');

    const atlasSource = readFileSync(
      new URL('../TextureAtlas.ts', import.meta.url),
      'utf8'
    );
    expect(atlasSource).toContain("operatorId === 'kaplan'");
    expect(atlasSource).toContain("operatorId === 'tilki'");
    expect(atlasSource).toContain("operatorId === 'kurt'");
    expect(atlasSource).toContain('THREE.NearestFilter');

    const atlas = makeMockAtlas();

    const isVisibleInHierarchy = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const isUnderWeaponSocket = (rig: CharacterRig, obj: THREE.Object3D): boolean => {
      const socket = (rig as unknown as { weaponSocket: THREE.Object3D }).weaponSocket;
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur === socket) return true;
        cur = cur.parent;
      }
      return false;
    };

    const getGeometryByteLength = (geo: THREE.BufferGeometry): number => {
      let bytes = 0;
      for (const attr of Object.values(geo.attributes)) {
        bytes += (attr.array as ArrayBufferView).byteLength;
      }
      if (geo.index) {
        bytes += (geo.index.array as ArrayBufferView).byteLength;
      }
      return bytes;
    };

    const inspectRig = (rig: CharacterRig) => {
      let visibleDrawCalls = 0;
      let visibleBodyDrawCalls = 0;
      let visibleTriangles = 0;
      let indexedMeshCount = 0;
      let totalVisibleMeshes = 0;
      let outlineCount = 0;
      let nanVertexCount = 0;
      let glossyLensCount = 0;
      let goldBadgeCount = 0;
      const bodyStdMaterials = new Set<THREE.MeshStandardMaterial>();
      const bodyGeometries = new Set<THREE.BufferGeometry>();

      rig.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat.side === THREE.BackSide) {
            outlineCount += 1;
            expect(obj.userData.isRigOutline).toBe(true);
            expect(obj.castShadow).toBe(false);
            expect(obj.receiveShadow).toBe(false);
          }
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (mat.roughness <= 0.2 && mat.metalness >= 0.4) {
              glossyLensCount += 1;
            }
            const hex = mat.color.getHex();
            if (
              (hex === 0xfbbf24 || hex === 0xf5b82e || hex === 0xf8c33a) &&
              mat.metalness >= 0.7
            ) {
              goldBadgeCount += 1;
            }
          }
        }

        const posAttr = obj.geometry.getAttribute('position');
        if (posAttr) {
          for (let i = 0; i < posAttr.array.length; i += 1) {
            if (!Number.isFinite(posAttr.array[i])) {
              nanVertexCount += 1;
              break;
            }
          }
        }

        if (!isVisibleInHierarchy(obj)) return;
        totalVisibleMeshes += 1;
        const drawCalls = Math.max(1, obj.geometry.groups.length);
        visibleDrawCalls += drawCalls;
        if (obj.geometry.index !== null) {
          indexedMeshCount += 1;
        }
        const triCount = obj.geometry.index
          ? obj.geometry.index.count / 3
          : (posAttr?.count ?? 0) / 3;
        visibleTriangles += triCount;

        if (!isUnderWeaponSocket(rig, obj)) {
          visibleBodyDrawCalls += drawCalls;
          bodyGeometries.add(obj.geometry);
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              bodyStdMaterials.add(mat);
            }
          }
        }
      });

      return {
        visibleDrawCalls,
        visibleBodyDrawCalls,
        visibleTriangles,
        indexedMeshCount,
        totalVisibleMeshes,
        outlineCount,
        nanVertexCount,
        glossyLensCount,
        goldBadgeCount,
        bodyStdMaterialCount: bodyStdMaterials.size,
        bodyGeometries,
      };
    };

    const measureBoundsY = (rig: CharacterRig, includeOutlines = true): { minY: number; maxY: number } => {
      rig.root.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const v = new THREE.Vector3();
      rig.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !isVisibleInHierarchy(obj)) return;
        if (!includeOutlines && obj.userData?.isRigOutline) return;
        const pos = obj.geometry.getAttribute('position');
        if (!pos) return;
        for (let i = 0; i < pos.count; i += 1) {
          v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
          box.expandByPoint(v);
        }
      });
      return { minY: box.min.y, maxY: box.max.y };
    };

    const operators = ['kaplan', 'tilki', 'kurt', 'sahin'] as const;
    for (const opId of operators) {
      const team = opId === 'kaplan' || opId === 'kurt' ? 'red' : 'blue';
      const rig = new CharacterRig(atlas, team, opId, false, false, opId, 'stylized', true);
      const metrics = inspectRig(rig);

      // P1: v1.8.5 §5.2 stylized bütçesi (<=34 body dc, <=35 total dc, <=9.000 üçgen, 8..10 kontur)
      expect(metrics.visibleBodyDrawCalls).toBeGreaterThanOrEqual(24);
      expect(metrics.visibleBodyDrawCalls).toBeLessThanOrEqual(34);
      expect(metrics.visibleDrawCalls).toBeLessThanOrEqual(35);
      expect(metrics.visibleTriangles).toBeLessThanOrEqual(9000);
      expect(metrics.indexedMeshCount).toBe(metrics.totalVisibleMeshes);
      expect(metrics.outlineCount).toBeGreaterThanOrEqual(8);
      expect(metrics.outlineCount).toBeLessThanOrEqual(10);
      expect(metrics.nanVertexCount).toBe(0);

      // P2: Ayakta 1.79-1.805m, bot tabanı Y=0.00m ve eğik sabit 1.24-1.255m kalibrasyonu
      rig.update(0.016, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: 0,
        isCrouching: false,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
      const standingBounds = measureBoundsY(rig, true);
      const standingBodyBounds = measureBoundsY(rig, false);
      expect(standingBodyBounds.minY).toBeCloseTo(0, 2);
      expect(standingBounds.maxY).toBeGreaterThanOrEqual(1.79);
      expect(standingBounds.maxY).toBeLessThanOrEqual(1.805);

      // Tam eğilme (crouchBlend -> 1, durgun poz)
      rig.update(0.5, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: 0,
        isCrouching: true,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
      const crouchStaticMaxY = measureBoundsY(rig, true).maxY;
      expect(crouchStaticMaxY).toBeGreaterThanOrEqual(1.24);
      expect(crouchStaticMaxY).toBeLessThanOrEqual(1.255);

      let crouchWalkMaxY = crouchStaticMaxY;
      for (let step = 0; step < 12; step += 1) {
        rig.update(0.05, {
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          pitch: 0,
          speedHoriz: PLAYER_PHYSICS.crouchSpeed,
          isCrouching: true,
          isGrounded: true,
          isAlive: true,
          awaitingDeploy: false,
          spawnProtected: false,
        });
        crouchWalkMaxY = Math.max(crouchWalkMaxY, measureBoundsY(rig, true).maxY);
      }
      expect(crouchWalkMaxY).toBeLessThanOrEqual(1.265);

      // Operatöre özgü ayırt edici özellikler
      if (opId === 'kaplan') {
        expect(metrics.glossyLensCount).toBeGreaterThanOrEqual(1); // füme gözlük camı
      } else if (opId === 'tilki') {
        expect(metrics.glossyLensCount).toBeGreaterThanOrEqual(1); // bilek saati camı
      } else if (opId === 'kurt') {
        const tailLeft = rig.root.getObjectByName('kurt-bandana-tail-left') as THREE.Mesh | undefined;
        const tailRight = rig.root.getObjectByName('kurt-bandana-tail-right') as THREE.Mesh | undefined;
        expect(tailLeft).toBeInstanceOf(THREE.Mesh);
        expect(tailRight).toBeInstanceOf(THREE.Mesh);

        const initLeftRotX = tailLeft!.rotation.x;
        const initRightRotX = tailRight!.rotation.x;
        rig.update(0.14, {
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          pitch: 0,
          speedHoriz: 5.5,
          isCrouching: false,
          isGrounded: true,
          isAlive: true,
          awaitingDeploy: false,
          spawnProtected: false,
        });
        expect(tailLeft!.rotation.x).not.toBeCloseTo(initLeftRotX, 3);
        expect(tailRight!.rotation.x).not.toBeCloseTo(initRightRotX, 3);
      } else if (opId === 'sahin') {
        expect(metrics.goldBadgeCount).toBeGreaterThanOrEqual(1); // parlak metalik altın rozet
      }

      // Hit flash gövdedeki tüm MeshStandardMaterial'lerde parlar (kontur muaf!) ve 90 ms sonra baz değere döner
      rig.triggerHitFlash();
      const flashedMaterials = new Set<THREE.MeshStandardMaterial>();
      rig.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (obj.userData?.isRigOutline) {
            expect((mat as THREE.MeshBasicMaterial).color.getHex()).toBe(0x151921);
          }
          if (mat instanceof THREE.MeshStandardMaterial && mat.emissive.getHex() === 0xffffff) {
            flashedMaterials.add(mat);
          }
        }
      });
      expect(flashedMaterials.size).toBe(metrics.bodyStdMaterialCount);

      rig.update(0.12, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0.2,
        speedHoriz: 4,
        isCrouching: true,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
      let remainingFlashCount = 0;
      rig.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial && mat.emissive.getHex() === 0xffffff) {
            remainingFlashCount += 1;
          }
        }
      });
      expect(remainingFlashCount).toBe(0);

      // Klasik mod doğrulaması: kontur kapalı (0), <=22 gövde dc, <=4.800 üçgen
      rig.setVisualStyle('classic', atlas, true);
      const classicMetrics = inspectRig(rig);
      expect(classicMetrics.outlineCount).toBe(0);
      expect(classicMetrics.visibleBodyDrawCalls).toBeLessThanOrEqual(22);
      expect(classicMetrics.visibleDrawCalls).toBeLessThanOrEqual(23);
      expect(classicMetrics.visibleTriangles).toBeLessThanOrEqual(4800);

      rig.dispose();
    }

    // 8v8 (16 karakter) toplam bütçe + ortak geometri önbelleği + dispose() güvenliği
    const squadRigs: CharacterRig[] = [];
    const uniqueBodyGeometries = new Set<THREE.BufferGeometry>();
    let totalBodyDrawCalls16 = 0;
    let totalTriangles16 = 0;

    for (const team of ['red', 'blue'] as const) {
      for (const opId of operators) {
        for (let copy = 0; copy < 2; copy += 1) {
          const rig = new CharacterRig(atlas, team, `${opId}-${copy}`, false, false, opId);
          squadRigs.push(rig);
          const m = inspectRig(rig);
          totalBodyDrawCalls16 += m.visibleBodyDrawCalls;
          totalTriangles16 += m.visibleTriangles;
          for (const geo of m.bodyGeometries) {
            expect(geo.userData.sharedRigGeometry).toBe(true);
            uniqueBodyGeometries.add(geo);
          }
        }
      }
    }

    expect(squadRigs).toHaveLength(16);
    expect(totalBodyDrawCalls16).toBeLessThanOrEqual(544);
    expect(totalTriangles16).toBeLessThanOrEqual(144000);

    let totalUniqueBodyBufferBytes = 0;
    for (const geo of uniqueBodyGeometries) {
      totalUniqueBodyBufferBytes += getGeometryByteLength(geo);
    }
    expect(totalUniqueBodyBufferBytes).toBeLessThanOrEqual(6 * 1024 * 1024);

    // Aynı operatör+takım çiftleri aynı paylaşılan gövde geometrilerini kullanır ve birinin dispose() edilmesi ötekini bozmaz
    const kaplanA = squadRigs[0];
    const kaplanB = squadRigs[1];
    const sharedGeosA = inspectRig(kaplanA).bodyGeometries;
    const sharedGeosB = inspectRig(kaplanB).bodyGeometries;
    expect(sharedGeosA.size).toBe(sharedGeosB.size);
    for (const geo of sharedGeosA) {
      expect(sharedGeosB.has(geo)).toBe(true);
    }

    const sharedDisposeSpies = Array.from(sharedGeosA).map((geo) => vi.spyOn(geo, 'dispose'));
    kaplanA.dispose();
    for (const spy of sharedDisposeSpies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }

    // kaplanB hâlâ bağımsız olarak hit-flash ve dispose çalıştırabilir
    kaplanB.triggerHitFlash();
    let flashedOnB = 0;
    kaplanB.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || isUnderWeaponSocket(kaplanB, obj)) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial && mat.emissive.getHex() === 0xffffff) {
          flashedOnB += 1;
        }
      }
    });
    expect(flashedOnB).toBeGreaterThan(0);

    for (let i = 1; i < squadRigs.length; i += 1) {
      squadRigs[i].dispose();
    }

    atlas.dispose();
  });

  it('v1.9.0 Ctrl toggle eğilme (resolveDesktopCrouchInput), Beretta 1..6 fişek, yeni slot hız çarpanları ve belirgin 4 köşe hasar eğrisini doğru hesaplar', () => {
    // v1.9.0: Yalnızca Ctrl aç/kapa (toggle) eğilme
    expect(resolveDesktopCrouchInput(false)).toBe(false);
    expect(resolveDesktopCrouchInput(true)).toBe(true);

    // v0.7 #3: Beretta 6 fişek (1..6)
    expect(computeReloadShellCount('shotgun', 0, 30)).toBe(6);
    expect(computeReloadShellCount('shotgun', 2, 30)).toBe(4);
    expect(computeReloadShellCount('shotgun', 5, 30)).toBe(1);
    expect(computeReloadShellCount('shotgun', 0, 2)).toBe(2);
    expect(computeReloadShellCount('pistol', 3, 14)).toBe(4);

    expect(getSlotMoveSpeedMultiplier('rifle', 'pistol')).toBe(1.15);
    expect(getSlotMoveSpeedMultiplier('rifle', 'knife')).toBe(1.2);
    expect(getSlotMoveSpeedMultiplier('smg', 'grenade')).toBe(1.0);
    expect(getSlotMoveSpeedMultiplier('smg', 'primary')).toBe(1.1);
    expect(getSlotMoveSpeedMultiplier('sniper', 'primary')).toBe(0.75);

    // v0.7 #4: Belirginleştirilmiş 4 köşe kırmızı hasar eğrisi
    expect(computeDamageCornerPeak(0)).toBeCloseTo(0.58, 4);
    expect(computeDamageCornerPeak(-5)).toBeCloseTo(0.58, 4);
    expect(computeDamageCornerPeak(11)).toBeCloseTo(0.52 + (11 / 45) * 0.48, 4);
    expect(computeDamageCornerPeak(14)).toBeCloseTo(0.52 + (14 / 45) * 0.48, 4);
    expect(computeDamageCornerPeak(19)).toBeCloseTo(0.52 + (19 / 45) * 0.48, 4);
    expect(computeDamageCornerPeak(30)).toBeCloseTo(0.84, 4);
    expect(computeDamageCornerPeak(45)).toBeCloseTo(1.0, 4);
    expect(computeDamageCornerPeak(80)).toBe(1.0);

    expect(computeDamageCornerDecaySec(11)).toBe(0.46);
    expect(computeDamageCornerDecaySec(23)).toBe(0.46);
    expect(computeDamageCornerDecaySec(24)).toBe(0.56);
    expect(computeDamageCornerDecaySec(49)).toBe(0.56);
    expect(computeDamageCornerDecaySec(50)).toBe(0.68);
    expect(computeDamageCornerDecaySec(80)).toBe(0.68);
  });

  it('Maç sonu genel sıralaması ve MVP 5 kademeli deterministik kurala uyar', () => {
    expect(computeKdRatio(8, 0)).toBe(8);
    expect(computeKdRatio(7, 4)).toBe(1.75);

    const rows: PlayerMatchStat[] = [
      { id: 'p2', nickname: 'Mert', team: 'blue', kills: 10, deaths: 4, damageDealt: 1120, kdRatio: 2.5, ping: 30 },
      { id: 'p1', nickname: 'Kaptan', team: 'red', kills: 10, deaths: 5, damageDealt: 1350, kdRatio: 2.0, ping: 22 },
      { id: 'p3', nickname: 'Zeynep', team: 'red', kills: 10, deaths: 4, damageDealt: 1120, kdRatio: 2.5, ping: 40 },
      { id: 'p4', nickname: 'Ege', team: 'blue', kills: 6, deaths: 8, damageDealt: 700, kdRatio: 0.75, ping: 28 },
    ];

    const { sorted, mvp } = sortMatchStatsAndPickMvp(rows, 'red');
    expect(sorted.map((r) => r.id)).toEqual(['p1', 'p3', 'p2', 'p4']);
    expect(mvp?.playerId).toBe('p1');
    expect(mvp?.damageDealt).toBe(1350);

    const empty = sortMatchStatsAndPickMvp([], 'red');
    expect(empty.mvp).toBeNull();
  });

  it('v1.9.0 evaluateWalkCameraBob dururken/havada/slide/reducedMotion iken 0, sprint > walk > crouch sıralaması ve ADS %75 sönümü üretir', () => {
    expect(CAMERA_LANDING_DIP_MAX).toBeCloseTo(0.055, 4);

    // Dururken -> tam 0
    expect(
      evaluateWalkCameraBob({
        phase: Math.PI / 4,
        speedHoriz: 0,
        isGrounded: true,
        stance: 'walk',
        adsBlend: 0,
        reducedMotion: false,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // Havada -> tam 0
    expect(
      evaluateWalkCameraBob({
        phase: Math.PI / 4,
        speedHoriz: 4.95,
        isGrounded: false,
        stance: 'walk',
        adsBlend: 0,
        reducedMotion: false,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // Kayma ('slide') -> tam 0 (ayrı ±7° slideRoll uygulanır)
    expect(
      evaluateWalkCameraBob({
        phase: Math.PI / 4,
        speedHoriz: 8.0,
        isGrounded: true,
        stance: 'slide',
        adsBlend: 0,
        reducedMotion: false,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // prefers-reduced-motion: reduce -> tam 0
    expect(
      evaluateWalkCameraBob({
        phase: Math.PI / 4,
        speedHoriz: 4.95,
        isGrounded: true,
        stance: 'walk',
        adsBlend: 0,
        reducedMotion: true,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // Tepe fazlarında sprint > walk > crouch ve tam tasarım genlikleri
    const sprintVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.sprintSpeed,
      isGrounded: true,
      stance: 'sprint',
      adsBlend: 0,
      reducedMotion: false,
    });
    const walkVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 0,
      reducedMotion: false,
    });
    const crouchVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.crouchSpeed,
      isGrounded: true,
      stance: 'crouch',
      adsBlend: 0,
      reducedMotion: false,
    });

    expect(sprintVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.sprint.vertical, 5);
    expect(sprintVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.sprint.pitch, 5);
    expect(walkVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.walk.vertical, 5);
    expect(walkVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.walk.pitch, 5);
    expect(crouchVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.crouch.vertical, 5);
    expect(crouchVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.crouch.pitch, 5);

    expect(sprintVert.offsetY).toBeGreaterThan(walkVert.offsetY);
    expect(walkVert.offsetY).toBeGreaterThan(crouchVert.offsetY);

    const sprintHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.sprintSpeed,
      isGrounded: true,
      stance: 'sprint',
      adsBlend: 0,
      reducedMotion: false,
    });
    const walkHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 0,
      reducedMotion: false,
    });
    const crouchHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.crouchSpeed,
      isGrounded: true,
      stance: 'crouch',
      adsBlend: 0,
      reducedMotion: false,
    });

    expect(sprintHoriz.offsetX).toBeCloseTo(0.017, 5);
    expect(sprintHoriz.rollRad).toBeCloseTo(0.0085, 5);
    expect(walkHoriz.offsetX).toBeCloseTo(0.012, 5);
    expect(walkHoriz.rollRad).toBeCloseTo(0.006, 5);
    expect(crouchHoriz.offsetX).toBeCloseTo(0.006, 5);
    expect(crouchHoriz.rollRad).toBeCloseTo(0.0028, 5);
    expect(sprintHoriz.offsetX).toBeGreaterThan(walkHoriz.offsetX);
    expect(walkHoriz.offsetX).toBeGreaterThan(crouchHoriz.offsetX);

    // ADS açıkken (adsBlend = 1) tüm bileşenler tam %75 sönümlenir (× 0.25)
    const walkAdsVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 1,
      reducedMotion: false,
    });
    const walkAdsHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 1,
      reducedMotion: false,
    });
    expect(walkAdsVert.offsetY).toBeCloseTo(walkVert.offsetY * 0.25, 6);
    expect(walkAdsVert.pitchRad).toBeCloseTo(walkVert.pitchRad * 0.25, 6);
    expect(walkAdsHoriz.offsetX).toBeCloseTo(walkHoriz.offsetX * 0.25, 6);
    expect(walkAdsHoriz.rollRad).toBeCloseTo(walkHoriz.rollRad * 0.25, 6);

    // Bölge etiketleri
    expect(formatHitZoneLabel('head')).toBe('Kafa');
    expect(formatHitZoneLabel('upper')).toBe('Üst Gövde');
    expect(formatHitZoneLabel('lower')).toBe('Alt Gövde');
  });

  it('v1.9.0 shouldPlayFootstep walk ve sprint için yerde ve yeterli hızda true döner; crouch ve slide her zaman false', () => {
    expect(FOOTSTEP_MIN_SPEED).toBe(0.8);

    // Normal ayakta yürüme & hızlı koşu, yerde ve yeterli hız -> true
    expect(shouldPlayFootstep('walk', true, FOOTSTEP_MIN_SPEED)).toBe(true);
    expect(shouldPlayFootstep('walk', true, PLAYER_PHYSICS.walkSpeed)).toBe(true);
    expect(shouldPlayFootstep('sprint', true, PLAYER_PHYSICS.sprintSpeed)).toBe(true);

    // Ctrl eğilme ('crouch') -> tek sessiz hareket, her zaman false
    expect(shouldPlayFootstep('crouch', true, PLAYER_PHYSICS.crouchSpeed)).toBe(false);
    expect(shouldPlayFootstep('crouch', true, PLAYER_PHYSICS.walkSpeed)).toBe(false);
    expect(shouldPlayFootstep('crouch', false, PLAYER_PHYSICS.crouchSpeed)).toBe(false);

    // Kayma ('slide') -> sürtünme sesi kullanır, ayak sesi her zaman false
    expect(shouldPlayFootstep('slide', true, PLAYER_PHYSICS.slideStartSpeed)).toBe(false);
    expect(shouldPlayFootstep('slide', false, PLAYER_PHYSICS.slideStartSpeed)).toBe(false);

    // Havada -> false
    expect(shouldPlayFootstep('walk', false, PLAYER_PHYSICS.walkSpeed)).toBe(false);
    expect(shouldPlayFootstep('sprint', false, PLAYER_PHYSICS.sprintSpeed)).toBe(false);

    // Düşük veya geçersiz hız -> false
    expect(shouldPlayFootstep('walk', true, 0)).toBe(false);
    expect(shouldPlayFootstep('walk', true, 0.5)).toBe(false);
    expect(shouldPlayFootstep('walk', true, 0.799)).toBe(false);
    expect(shouldPlayFootstep('walk', true, -2.5)).toBe(false);
    expect(shouldPlayFootstep('walk', true, Number.NaN)).toBe(false);
    expect(shouldPlayFootstep('walk', true, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('AudioEngine.playFootstep walk (0.14625/0.18525) ve sprint (1.32x/1.08x) üretir; crouch 0 düğüm üretir, playSlideStart/stopSlide ve iniş darbesi çalışır', () => {
    type MockOscillator = {
      type: OscillatorType;
      frequency: {
        setValueAtTime: ReturnType<typeof vi.fn>;
        exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
      };
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    };
    type MockFilter = {
      type: BiquadFilterType;
      frequency: {
        setValueAtTime: ReturnType<typeof vi.fn>;
        exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
      };
      Q: { value: number };
      connect: ReturnType<typeof vi.fn>;
    };
    type MockGain = {
      gain: {
        value: number;
        setValueAtTime: ReturnType<typeof vi.fn>;
        exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
        setTargetAtTime: ReturnType<typeof vi.fn>;
      };
      connect: ReturnType<typeof vi.fn>;
    };

    const oscillators: MockOscillator[] = [];
    const filters: MockFilter[] = [];
    const gains: MockGain[] = [];

    const createOscillator = vi.fn(() => {
      const node: MockOscillator = {
        type: 'sine',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(node);
      return node;
    });
    const createBufferSource = vi.fn(() => ({
      buffer: null as AudioBuffer | null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createBiquadFilter = vi.fn(() => {
      const node: MockFilter = {
        type: 'lowpass',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        Q: { value: 1 },
        connect: vi.fn(),
      };
      filters.push(node);
      return node;
    });
    const createGain = vi.fn(() => {
      const node: MockGain = {
        gain: {
          value: 1,
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
          setTargetAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(node);
      return node;
    });
    const createBuffer = vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }));
    const audioContextCtor = vi.fn(() => ({
      state: 'running',
      currentTime: 1.0,
      sampleRate: 44100,
      destination: {},
      resume: vi.fn(),
      createGain,
      createBuffer,
      createOscillator,
      createBufferSource,
      createBiquadFilter,
    }));

    const clearRecordedNodes = () => {
      oscillators.length = 0;
      filters.length = 0;
      gains.length = 0;
      createOscillator.mockClear();
      createBufferSource.mockClear();
      createBiquadFilter.mockClear();
      createGain.mockClear();
    };

    vi.stubGlobal('window', { AudioContext: audioContextCtor });
    try {
      // İlk koruma: bağlam henüz açılmamışken crouch AudioContext bile oluşturmaz
      const coldAudio = new AudioEngine();
      coldAudio.playFootstep('crouch');
      expect(audioContextCtor).not.toHaveBeenCalled();

      // Bağlam ısıtıldıktan sonra test
      const audio = new AudioEngine();
      audio.unlock();
      expect(audioContextCtor).toHaveBeenCalledTimes(1);

      clearRecordedNodes();

      // Ctrl eğilme ('crouch') -> 0 ses düğümü
      audio.playFootstep('crouch');
      expect(createOscillator).not.toHaveBeenCalled();
      expect(createBufferSource).not.toHaveBeenCalled();
      expect(createBiquadFilter).not.toHaveBeenCalled();
      expect(createGain).not.toHaveBeenCalled();

      // Normal ayakta yürüme ('walk') -> 1. adım (pitchFactor = 0.94): triangle 0.14625 & bandpass 0.18525
      audio.playFootstep('walk');
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);

      expect(oscillators[0].type).toBe('triangle');
      expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(150 * 0.94, 1.0);
      expect(oscillators[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
        72 * 0.94,
        1.0 + 0.042
      );
      expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(0.14625, 1.0);
      expect(gains[0].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.14625, 6);

      expect(filters[0].type).toBe('bandpass');
      expect(filters[0].Q.value).toBe(1.4);
      expect(filters[0].frequency.setValueAtTime).toHaveBeenCalledWith(480 * 0.94, 1.0);
      expect(filters[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
        420 * 0.94,
        1.0 + 0.044
      );
      expect(gains[1].gain.setValueAtTime).toHaveBeenCalledWith(0.18525, 1.0);
      expect(gains[1].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.18525, 6);

      // Varsayılan parametre de 'walk' olarak çalışır ve 2. adımda ±%6 alternatif (pitchFactor = 1.06) uygular
      clearRecordedNodes();
      audio.playFootstep();
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);
      expect(oscillators[0].type).toBe('triangle');
      expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(150 * 1.06, 1.0);
      expect(oscillators[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
        72 * 1.06,
        1.0 + 0.042
      );
      expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(0.14625, 1.0);
      expect(filters[0].type).toBe('bandpass');
      expect(filters[0].Q.value).toBe(1.4);
      expect(filters[0].frequency.setValueAtTime).toHaveBeenCalledWith(480 * 1.06, 1.0);
      expect(filters[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
        420 * 1.06,
        1.0 + 0.044
      );
      expect(gains[1].gain.setValueAtTime).toHaveBeenCalledWith(0.18525, 1.0);

      // Sprint ('sprint') -> 1.32x kazanç ve 1.08x perde
      clearRecordedNodes();
      audio.playFootstep('sprint');
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(gains[0].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.14625 * 1.32, 6);
      expect(gains[1].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.18525 * 1.32, 6);

      // BO7 Kayma (playSlideStart / stopSlide) -> 3 katman (darbe + sürtünme + yerel whoosh) ve 60 ms yumuşak fade-out
      clearRecordedNodes();
      audio.playSlideStart('metal');
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(2);
      expect(createBiquadFilter).toHaveBeenCalledTimes(2);
      expect(filters[0].type).toBe('bandpass');
      expect(filters[0].Q.value).toBe(2.4);
      expect(filters[0].frequency.setValueAtTime).toHaveBeenCalledWith(1650, 1.0);
      audio.stopSlide();
      expect(gains[0].gain.setTargetAtTime).toHaveBeenCalledWith(0.0001, 1.0, 0.018);

      // Havadan yere iniş darbe sesi (playLandingImpact) kazançları ve düğümleriyle aynen korunur
      clearRecordedNodes();
      audio.playLandingImpact(0.75);
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);
      expect(oscillators[0].type).toBe('sine');
      expect(gains[0].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.14 * 0.75, 6);
      expect(filters[0].type).toBe('lowpass');
      expect(gains[1].gain.setValueAtTime.mock.calls[0][0]).toBeCloseTo(0.12 * 0.75, 6);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('v0.4 Tablet algılama kuralı (yalnızca tablet, telefon ve masaüstü hariç)', () => {
  it('dokunmatik + kısa kenar >= 600px için tablet, < 600px için phone, dokunmatiksiz için desktop döner', () => {
    expect(detectDeviceInputMode(false, 1440, 900)).toBe('desktop');
    expect(detectDeviceInputMode(false, 768, 1024)).toBe('desktop');
    expect(detectDeviceInputMode(true, 1024, 768)).toBe('tablet');
    expect(detectDeviceInputMode(true, 768, 1024)).toBe('tablet');
    expect(detectDeviceInputMode(true, 600, 800)).toBe('tablet');
    expect(detectDeviceInputMode(true, 390, 844)).toBe('phone');
    expect(detectDeviceInputMode(true, 844, 390)).toBe('phone');
    expect(detectDeviceInputMode(true, 599, 900)).toBe('phone');
  });
});

describe('v1.8.5 Paylaşımlı sözleşme uyumu (Çoklu Harita, Bayrak Taşıma, AVM 1v1/2v2, Liman/Kasaba/Karlı Üs 4v4/6v6, Bitiş koşulları, Pompalı/Sniper Modu, Bot Sistemi & Silah dengesi)', () => {
  it('v1.9.1 sürümünü, çoklu harita/mod/format/bitiş sabitlerini, varyant sözleşmesini, bot ve silah sabitlerini doğrular', () => {
    const frontendPkg = JSON.parse(
      readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')
    ) as { version: string };
    expect(APP_VERSION).toBe('v1.9.1');
    expect(frontendPkg.version).toBe('1.9.1');
    expect(MAP_IDS).toEqual([
      'avm_food_court',
      'abandoned_port',
      'desert',
      'snow_base',
    ]);
    expect(AVM_MAP_MATERIAL_IDS.length).toBe(14);
    expect(PORT_MAP_MATERIAL_IDS.length).toBe(22);
    expect(DESERT_MAP_MATERIAL_IDS.length).toBe(13);
    expect(SNOW_BASE_MAP_MATERIAL_IDS.length).toBe(14);
    expect(MAP_MATERIAL_IDS.length).toBe(63);
    expect(PLAYER_PHYSICS.maxStepHeight).toBe(0.36);
    expect(isValidMapId('avm_food_court')).toBe(true);
    expect(isValidMapId('abandoned_port')).toBe(true);
    expect(isValidMapId('desert')).toBe(true);
    expect(isValidMapId('snow_base')).toBe(true);
    expect(isValidMapId('invalid_map')).toBe(false);
    expect(getSupportedFormatsForMap('avm_food_court')).toEqual(['1v1', '2v2']);
    expect(getSupportedFormatsForMap('abandoned_port')).toEqual(['4v4', '6v6']);
    expect(getSupportedFormatsForMap('desert')).toEqual(['4v4', '6v6']);
    expect(getSupportedFormatsForMap('snow_base')).toEqual(['4v4', '6v6']);
    expect(isMapSupportedMatchFormat('abandoned_port', '4v4')).toBe(true);
    expect(isMapSupportedMatchFormat('abandoned_port', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('abandoned_port', '2v2')).toBe(false);
    expect(isMapSupportedMatchFormat('desert', '4v4')).toBe(true);
    expect(isMapSupportedMatchFormat('desert', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('desert', '2v2')).toBe(false);
    expect(isMapSupportedMatchFormat('snow_base', '4v4')).toBe(true);
    expect(isMapSupportedMatchFormat('snow_base', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('snow_base', '2v2')).toBe(false);
    expect(isValidMatchFormat('4v4')).toBe(true);
    expect(isValidMatchFormat('6v6')).toBe(true);
    expect(isValidMatchFormat('8v8')).toBe(false);
    expect(BOT_DIFFICULTIES).toEqual(['easy', 'medium', 'hard']);
    expect(DEFAULT_BOT_DIFFICULTY).toBe('medium');
    expect(BOT_DIFFICULTY_CONFIG.easy.label).toBe('Kolay');
    expect(BOT_DIFFICULTY_CONFIG.medium.label).toBe('Orta');
    expect(BOT_DIFFICULTY_CONFIG.hard.label).toBe('Zor');
    expect(RADAR_CONFIG).toEqual({
      rangeMeters: 20,
      enemyRevealDurationMs: 2500,
      grenadePingDurationMs: 1200,
    });
    expect(ADS_ZOOM_FACTOR).toBe(1.25);
    expect(MATCH_FORMATS).toEqual(['1v1', '2v2', '4v4', '6v6']);
    expect(AVM_MATCH_FORMATS).toEqual(['1v1', '2v2']);
    expect(LARGE_MAP_MATCH_FORMATS).toEqual(['4v4', '6v6']);
    expect(DEFAULT_MATCH_FORMAT).toBe('2v2');
    expect(FORMAT_TEAM_CAPACITY).toEqual({
      '1v1': 1,
      '2v2': 2,
      '4v4': 4,
      '6v6': 6,
    });
    expect('8v8' in FORMAT_TEAM_CAPACITY).toBe(false);
    expect(isAvmSupportedMatchFormat('1v1')).toBe(true);
    expect(isAvmSupportedMatchFormat('2v2')).toBe(true);
    expect(isAvmSupportedMatchFormat('4v4')).toBe(false);
    expect(isAvmSupportedMatchFormat('6v6')).toBe(false);
    expect(isAvmSupportedMatchFormat('8v8')).toBe(false);
    expect(MATCH_END_CONDITIONS).toEqual([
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
    ]);
    expect(SMALL_FORMAT_END_CONDITIONS).toEqual([
      'kills_10',
      'kills_25',
      'time_300',
      'time_600',
    ]);
    expect(LARGE_FORMAT_END_CONDITIONS).toEqual([
      'kills_50',
      'kills_75',
      'kills_100',
      'time_600',
      'time_900',
      'time_1200',
      'time_1800',
    ]);
    expect(getSupportedEndConditionsForFormat('2v2')).toEqual(SMALL_FORMAT_END_CONDITIONS);
    expect(getSupportedEndConditionsForFormat('6v6')).toEqual(LARGE_FORMAT_END_CONDITIONS);
    expect(getDefaultEndConditionForFormat('1v1')).toBe('kills_25');
    expect(getDefaultEndConditionForFormat('6v6')).toBe('kills_50');
    expect(isFormatSupportedEndCondition('2v2', 'kills_10')).toBe(true);
    expect(isFormatSupportedEndCondition('2v2', 'time_1800')).toBe(false);
    expect(isFormatSupportedEndCondition('4v4', 'time_1800')).toBe(true);
    expect(isFormatSupportedEndCondition('4v4', 'kills_10')).toBe(false);
    expect(validateEndConditionForFormat('2v2', 'time_1800').valid).toBe(false);
    expect(validateEndConditionForFormat('6v6', 'time_1800').valid).toBe(true);
    expect(DEFAULT_MATCH_END_CONDITION).toBe('kills_25');
    expect(MATCH_END_CONFIG.kills_10.label).toBe('10 Öldürme');
    expect(MATCH_END_CONFIG.kills_25.label).toBe('25 Öldürme');
    expect(MATCH_END_CONFIG.kills_50.label).toBe('50 Öldürme');
    expect(MATCH_END_CONFIG.kills_75.label).toBe('75 Öldürme');
    expect(MATCH_END_CONFIG.kills_100.label).toBe('100 Öldürme');
    expect(MATCH_END_CONFIG.time_300.label).toBe('5 Dakika');
    expect(MATCH_END_CONFIG.time_600.label).toBe('10 Dakika');
    expect(MATCH_END_CONFIG.time_900.label).toBe('15 Dakika');
    expect(MATCH_END_CONFIG.time_1200.label).toBe('20 Dakika');
    expect(MATCH_END_CONFIG.time_1800.label).toBe('30 Dakika');
    expect(MATCH_END_CONFIG.time_1800.shortLabel).toBe('30 dk');
    expect(GAME_MODES).toEqual(['standard', 'shotgun_only', 'sniper_only']);
    expect(DEFAULT_GAME_MODE).toBe('standard');
    expect(GAME_MODE_LABELS.standard).toBe('Standart');
    expect(GAME_MODE_LABELS.shotgun_only).toBe('Pompalı Modu');
    expect(GAME_MODE_LABELS.sniper_only).toBe('Sniper Modu');
    expect(GAME_MODE_DESCRIPTIONS.shotgun_only).toContain('Sadece Pompalı');
    expect(GAME_MODE_DESCRIPTIONS.sniper_only).toContain('Sadece Sniper');

    expect(PLAYER_PHYSICS.walkSpeed).toBe(4.95);
    expect(PLAYER_PHYSICS.sprintSpeedMultiplier).toBe(1.25);
    expect(PLAYER_PHYSICS.sprintSpeed).toBeCloseTo(6.1875, 4);
    expect(PLAYER_PHYSICS.crouchSpeed).toBe(2.8);
    expect(PLAYER_PHYSICS.slidingEyeHeight).toBe(0.95);
    expect(PLAYER_PHYSICS.adsMoveSpeedMultiplier).toBe(0.8);
    expect(PLAYER_PHYSICS.spawnProtectionSeconds).toBe(3.0);

    // Bölgesel hitbox sınırları (ayakta 0.80/1.42, eğilirken 0.45/0.90)
    expect(PLAYER_HIT_ZONES.standing).toEqual({ lowerMaxY: 0.8, upperMaxY: 1.42 });
    expect(PLAYER_HIT_ZONES.crouching).toEqual({ lowerMaxY: 0.45, upperMaxY: 0.9 });
    expect(classifyPlayerHitZone(0.5, 0, false)).toBe('lower');
    expect(classifyPlayerHitZone(1.1, 0, false)).toBe('upper');
    expect(classifyPlayerHitZone(1.6, 0, false)).toBe('head');
    expect(classifyPlayerHitZone(0.3, 0, true)).toBe('lower');
    expect(classifyPlayerHitZone(0.7, 0, true)).toBe('upper');
    expect(classifyPlayerHitZone(1.05, 0, true)).toBe('head');

    // v1.4.0 silah dengesi: MPT-76 19/14/11 & 25/150, 9.0/sn, moveSpreadRad 0.01521
    expect(WEAPONS.rifle.fireRatePerSec).toBe(9.0);
    expect(WEAPONS.rifle.damagePerPellet).toBe(14);
    expect(WEAPONS.rifle.magazineSize).toBe(25);
    expect(WEAPONS.rifle.reserveAmmo).toBe(150);
    expect(WEAPONS.rifle.moveSpreadRad).toBe(0.01521);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'head')).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'upper')).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'lower')).toBe(11);

    // v1.4.0 silah dengesi: Kwc M11 Uzi 16/12/10 & 32/192 (11.4/sn), moveSpreadRad 0.01085
    expect(WEAPONS.smg.name).toBe('Kwc M11 Uzi');
    expect(WEAPONS.smg.shortName).toBe('Kwc M11 Uzi');
    expect(WEAPONS.smg.fireRatePerSec).toBe(11.4);
    expect(WEAPONS.smg.damagePerPellet).toBe(12);
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(192);
    expect(WEAPONS.smg.moveSpreadRad).toBe(0.01085);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'head')).toBe(16);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'upper')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'lower')).toBe(10);

    // v1.9.0 silah dengesi: Barrett M82 100/70/60, 5/30 & moveSpeedMultiplier 0.75
    expect(WEAPONS.sniper.damagePerPellet).toBe(70);
    expect(WEAPONS.sniper.zoneDamage).toEqual({ head: 100, upper: 70, lower: 60 });
    expect(WEAPONS.sniper.magazineSize).toBe(5);
    expect(WEAPONS.sniper.reserveAmmo).toBe(30);
    expect(WEAPONS.sniper.moveSpeedMultiplier).toBe(0.75);
    expect(getSlotMoveSpeedMultiplier('sniper', 'primary')).toBe(0.75);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'head')).toBe(100);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'upper')).toBe(70);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'lower')).toBe(60);

    // v1.4.0 silah dengesi: Tisaş M1911 16/12/10 & 7/28
    expect(PISTOL_CONFIG.typeLabel).toBe('Tabanca');
    expect(PISTOL_CONFIG.name).toBe('Tisaş M1911');
    expect(PISTOL_CONFIG.shortName).toBe('M1911');
    expect(PISTOL_CONFIG.damagePerPellet).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'head')).toBe(16);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'upper')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'lower')).toBe(10);
    expect(PISTOL_CONFIG.fireRatePerSec).toBe(4.5);
    expect(PISTOL_CONFIG.magazineSize).toBe(7);
    expect(PISTOL_CONFIG.reserveAmmo).toBe(28);
    expect(PISTOL_CONFIG.semiAuto).toBe(true);
    expect(PISTOL_CONFIG.reloadSeconds).toBe(1.35);
    expect(PISTOL_CONFIG.adsZoomFactor).toBe(1.15);

    // v1.9.1 Beretta DT11: 1.15x mobilite, 8×11 (88) bölgesiz, 6/36, falloff 20–42 m, min 0.42, spread 0.052
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();
    expect(WEAPONS.shotgun.moveSpeedMultiplier).toBe(1.15);
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.damagePerPellet).toBe(11);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(36);
    expect(WEAPONS.shotgun.falloffStartMeters).toBe(20);
    expect(WEAPONS.shotgun.falloffEndMeters).toBe(42);
    expect(WEAPONS.shotgun.minDamageRatio).toBe(0.42);
    expect(WEAPONS.shotgun.baseSpreadRad).toBe(0.052);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'head')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'upper')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'lower')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 42)).toBe(Math.round(11 * 0.42));

    // v1.9.1 Can Yenileme İğnesi sözleşmesi (100 HP Tam Dolum + 30 sn yenilenme)
    expect(HEAL_INJECTOR_CONFIG.id).toBe('heal_injector');
    expect(HEAL_INJECTOR_CONFIG.maxCarry).toBe(1);
    expect(HEAL_INJECTOR_CONFIG.refillOnRespawn).toBe(true);
    expect(HEAL_INJECTOR_CONFIG.healAmount).toBe(100);
    expect(HEAL_INJECTOR_CONFIG.useDurationMs).toBe(600);
    expect(HEAL_INJECTOR_CONFIG.rechargeCooldownMs).toBe(30000);
    expect(HEAL_INJECTOR_CONFIG.poligonResetDelayMs).toBe(30000);

    expect(WEAPONS.shotgun.adsZoomFactor).toBe(1.1);
    expect(WEAPONS.smg.adsZoomFactor).toBe(1.2);
    expect(WEAPONS.rifle.adsZoomFactor).toBe(1.25);

    expect(GRENADE_CONFIG.maxCarry).toBe(1);
    expect(GRENADE_CONFIG.refillOnRespawn).toBe(true);
    expect(GRENADE_CONFIG.poligonRegenSeconds).toBe(0);
    expect(GRENADE_CONFIG.throwSpeed).toBe(24.5);
    expect(GRENADE_CONFIG.throwUpwardBoost).toBe(4.1);
    expect(GRENADE_CONFIG.maxDamage).toBe(50);
    expect(GRENADE_CONFIG.minDamage).toBe(8);
    expect(GRENADE_CONFIG.fullDamageRadiusMeters).toBe(2.0);
    expect(GRENADE_CONFIG.blastRadiusMeters).toBe(8.0);
    expect(GRENADE_CONFIG.fuseSeconds).toBe(2.0);

    expect(getCombatSourceMeta('pistol').shortName).toBe('M1911');
    expect(getCombatSourceMeta('pistol').name).toBe('Tisaş M1911');
    expect(getCombatSourceMeta('knife').shortName).toBe('Bıçak');
    expect(getCombatSourceMeta('grenade').shortName).toBe('El Bombası');

    expect(calculateGrenadeDamage(1.0)).toBe(50);
    expect(calculateGrenadeDamage(2.0)).toBe(50);
    expect(calculateGrenadeDamage(8.0)).toBe(8);
    expect(calculateGrenadeDamage(8.5)).toBe(0);

    let g = createThrownGrenadeState({ x: 0, y: 1.62, z: -13.5 }, Math.PI, 0);
    for (let i = 0; i < 120; i += 1) {
      g = stepGrenadePhysics(g, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
    }
    expect(g.y).toBeGreaterThanOrEqual(GRENADE_CONFIG.radiusMeters - 0.01);

    const base = { x: 0, y: 0, z: -1 };
    const groundedDir = generatePelletDirections(base, WEAPONS.rifle, false, true, () => 0.99)[0];
    const airDir = generatePelletDirections(base, WEAPONS.rifle, false, false, () => 0.99)[0];
    const groundedAngle = Math.acos(Math.min(1, -groundedDir.z));
    const airAngle = Math.acos(Math.min(1, -airDir.z));
    expect(airAngle).toBeGreaterThan(groundedAngle * 3);
  });
});

function makeTestHud(overrides: Partial<HudTelemetry> = {}): HudTelemetry {
  return {
    mode: 'poligon', matchMode: 'team_deathmatch', gameMode: 'standard', fps: 60, hp: 42, maxHp: 100, isAlive: true,
    awaitingDeploy: false, deployRemainingMs: 0, respawnRemainingMs: 0,
    isCrouching: false, isGrounded: true, isSprinting: false, isSliding: false,
    slideKind: 'none',
    stamina: PLAYER_PHYSICS.maxStamina, maxStamina: PLAYER_PHYSICS.maxStamina,
    sprintExhausted: false, slideCooldownRemaining: 0,
    weaponId: 'rifle', pendingWeaponId: 'rifle',
    activeSlot: 'primary', grenades: 1, healCharges: 1, isHealing: false, healProgress: 0,
    healRechargeRemainingMs: 0, healRechargeTotalMs: HEAL_INJECTOR_CONFIG.rechargeCooldownMs,
    healReadyFlashSeq: 0,
    healCornerOpacity: 0, healToastSeq: 0, healToastAmount: 30, adsBlend: 0,
    activeAdsZoomFactor: 1, meleeSwingActive: false, ammo: 25, maxAmmo: 25,
    reserveAmmo: 150, pistolAmmo: 7, pistolMaxAmmo: 7, pistolReserveAmmo: 28,
    isReloading: false, reloadProgress: 0, spawnProtected: false,
    spawnProtectionRemainingMs: 0, crosshairSpreadPx: 0, hitmarkerKind: 'none',
    hitmarkerIsHeadshot: false, hitmarkerSeq: 0, damageIndicatorAngleRad: null,
    damageIndicatorOpacity: 0, damageCornerOpacity: 0, deathFallActive: false,
    deathFallProgress: 0, deathFallVignetteOpacity: 0, lastDeath: null,
    poligonKills: 0, poligonLastDamageText: null, poligonLastDamageIsHeadshot: false,
    scoreRed: 0, scoreBlue: 0, remainingSeconds: null, elapsedSeconds: 0,
    isOvertime: false, targetKills: null, targetFlags: null,
    localTeam: null, carryingFlag: null, ctf: null,
    localBaseDistanceMeters: null, ctfDeliveryBlocked: false,
    introActive: false, introRemainingMs: 0, introTotalMs: 0, introPhase: 'done',
    ...overrides,
  };
}

describe('v0.9.1 kill feed sprite ölçüsü (48×18 / 36×14) ve Kwc M11 Uzi ad tutarlılığı', () => {
  it('tüm 6 silah/ekipman sprite SVG’sini 48×18 (8:3) ve preserveAspectRatio="none" ile üretir; CSS 48×18 ve <=600px 36×14 kurallarını korur', () => {
    for (const sourceId of COMBAT_SOURCE_IDS) {
      const markup = renderToStaticMarkup(
        createElement(WeaponPixelSprite, { weaponId: sourceId, width: 48, height: 18 })
      );
      expect(markup).toContain('width="48"');
      expect(markup).toContain('height="18"');
      expect(markup).toContain('viewBox="0 0 64 24"');
      expect(markup).toContain('preserveAspectRatio="none"');
      expect(markup).toContain('shape-rendering="crispEdges"');
    }

    const globalCssRaw = readFileSync(new URL('../../styles/global.css', import.meta.url), 'utf8');
    expect(globalCssRaw).toMatch(
      /\.kill-feed-weapon-icon\s*\{[^}]*flex:\s*0\s+0\s+48px;[^}]*width:\s*48px;[^}]*height:\s*18px;/s
    );
    expect(globalCssRaw).toMatch(
      /\.kill-feed-weapon-icon\s+svg\s*\{[^}]*image-rendering:\s*pixelated;[^}]*shape-rendering:\s*crispEdges;/s
    );
    expect(globalCssRaw).toMatch(
      /@media\s*\(max-width:\s*600px\)\s*\{[^@]*\.kill-feed-weapon-icon\s*\{[^}]*flex-basis:\s*36px;[^}]*width:\s*36px;[^}]*height:\s*14px;/s
    );
    expect(globalCssRaw).toMatch(
      /@media\s*\(max-width:\s*600px\)\s*\{[^@]*\.kill-feed\s*\{[^}]*max-width:\s*calc\(100vw\s*-\s*118px\);/s
    );
  });

  it('Kill Feed, WeaponCardGrid, DeathOverlay ve Poligon pill’lerinde Kwc M11 Uzi adını tutarlı gösterir', () => {
    expect(getWeaponDisplayName('shotgun')).toBe('Beretta DT11');
    expect(getWeaponDisplayName('rifle')).toBe('Sarsılmaz MPT-76');
    expect(getWeaponDisplayName('smg')).toBe('Kwc M11 Uzi');
    expect(getWeaponDisplayName('pistol')).toBe('Tisaş M1911');
    expect(getWeaponDisplayName('knife')).toBe('Taktik Bıçak');
    expect(getWeaponDisplayName('grenade')).toBe('El Bombası');

    const killFeedMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({ mode: 'multiplayer' }),
        pingMs: 18,
        showPerformanceHud: false,
        killFeed: [
          {
            id: 'kf-1',
            killerId: 'p1',
            killerName: 'Kaptan',
            killerTeam: 'red',
            victimId: 'p2',
            victimName: 'Mert',
            victimTeam: 'blue',
            weaponId: 'smg',
            isHeadshot: true,
            timestamp: 1000,
          },
          {
            id: 'kf-2',
            killerId: 'p2',
            killerName: 'Mert',
            killerTeam: 'blue',
            victimId: 'p1',
            victimName: 'Kaptan',
            victimTeam: 'red',
            weaponId: 'shotgun',
            isHeadshot: false,
            timestamp: 1001,
          },
        ],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'p1',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );

    expect(killFeedMarkup).toContain('aria-label="Kwc M11 Uzi"');
    expect(killFeedMarkup).toContain('title="Hafif Makineli Tüfek — Kwc M11 Uzi"');
    expect(killFeedMarkup).toContain('aria-label="Beretta DT11"');
    expect(killFeedMarkup).toContain('title="Pompalı Tüfek — Beretta DT11"');
    const killFeedIconSvgs =
      killFeedMarkup.match(/class="kill-feed-weapon-icon"[^>]*><svg[^>]*>/g) ?? [];
    expect(killFeedIconSvgs).toHaveLength(2);
    for (const iconSvg of killFeedIconSvgs) {
      expect(iconSvg).toContain('width="48"');
      expect(iconSvg).toContain('height="18"');
      expect(iconSvg).not.toContain('width="40"');
      expect(iconSvg).not.toContain('height="15"');
    }
    expect(killFeedMarkup).toContain('kill-feed-hs-badge');
    const legacyUpperPrefix = ['K', 'W', 'C'].join('');
    expect(killFeedMarkup).not.toContain(legacyUpperPrefix);

    const cardGridMarkup = renderToStaticMarkup(
      createElement(WeaponCardGrid, {
        selectedWeaponId: 'smg',
        onSelect: () => undefined,
      })
    );
    expect(cardGridMarkup).toContain('Kwc M11 Uzi');
    expect(cardGridMarkup).toContain('Beretta DT11');
    expect(cardGridMarkup).toContain('Sarsılmaz MPT-76');
    expect(cardGridMarkup).not.toContain(legacyUpperPrefix);

    const deathUziMarkup = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 4200,
        lastDeath: {
          killerId: 'p2',
          killerName: 'Mert',
          killerTeam: 'blue',
          weaponId: 'smg',
          isHeadshot: true,
        },
        selectedWeaponId: 'smg',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathUziMarkup).toContain('Kwc M11 Uzi');
    expect(deathUziMarkup).not.toContain(legacyUpperPrefix);

    const deathPistolMarkup = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 4200,
        lastDeath: {
          killerId: 'p2',
          killerName: 'Mert',
          killerTeam: 'blue',
          weaponId: 'pistol',
          isHeadshot: false,
        },
        selectedWeaponId: 'rifle',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathPistolMarkup).toContain('Tisaş M1911');
  });
});

describe('v0.7.4 MPT-76 hareket artısı (+%30), 160×160 nişangah tuvali ve Poligon mermi dağılımı', () => {
  it('MPT-76 artısını tek formülle hız, eğilme, Shift ve ADS durumlarına göre hesaplar; diğer silahları korur', () => {
    // Sabit ayakta -> 8.5 px
    expect(computeCrosshairMoveSpreadPx('rifle', 'primary', false, 0)).toBe(0);
    expect(computeCrosshairGapPx(8.5, 0, 0)).toBeCloseTo(8.5, 3);

    // Sabit eğilme -> 6.8 px
    const crouchStill = computeCrosshairMoveSpreadPx('rifle', 'primary', true, 0);
    expect(crouchStill).toBe(-2);
    expect(computeCrosshairGapPx(8.5, crouchStill, 0)).toBeCloseTo(6.8, 3);

    // Eğilip yürüme (2.80 m/s) -> çömelme bonusu uygulanır
    const crouchWalk = computeCrosshairMoveSpreadPx('rifle', 'primary', true, PLAYER_PHYSICS.crouchSpeed);
    expect(crouchWalk).toBeCloseTo(-2 + 25.12 * (2.8 / 4.95) * 0.75, 4);

    // Kayma sırasında (isSliding: true) çömelme bonusu uygulanmaz
    const slideSpread = computeCrosshairMoveSpreadPx('rifle', 'primary', false, PLAYER_PHYSICS.walkSpeed, true);
    expect(slideSpread).toBeCloseTo(25.12, 4);

    // Tam yürüme hızı (4.95 m/s) -> moveSpread 25.12, hipfire gap 29.852 px (kabul 29-31 px)
    const fullSpeedSpread = computeCrosshairMoveSpreadPx('rifle', 'primary', false, PLAYER_PHYSICS.walkSpeed);
    expect(fullSpeedSpread).toBeCloseTo(25.12, 4);
    const fullSpeedGap = computeCrosshairGapPx(8.5, fullSpeedSpread, 0);
    expect(fullSpeedGap).toBeCloseTo(29.852, 2);
    expect(fullSpeedGap).toBeGreaterThanOrEqual(29);
    expect(fullSpeedGap).toBeLessThanOrEqual(31);

    // ADS açıkken (adsBlend = 1, baseGap = 5.5)
    expect(computeCrosshairGapPx(5.5, 0, 1)).toBeCloseTo(5.5, 3);
    expect(computeCrosshairGapPx(5.5, fullSpeedSpread, 1)).toBeCloseTo(5.5 + 25.12 * 0.55, 3);

    // v1.4.0 / v1.9.0 UZI yürürken (4.95 m/s) +%30 nişangâh genişlemesi (~19.53 px)
    expect(computeCrosshairMoveSpreadPx('smg', 'primary', false, 0)).toBe(0);
    expect(computeCrosshairMoveSpreadPx('smg', 'primary', false, PLAYER_PHYSICS.walkSpeed)).toBeCloseTo(8.98, 4);
    expect(
      11.0 + computeCrosshairMoveSpreadPx('smg', 'primary', false, PLAYER_PHYSICS.walkSpeed) * 0.95
    ).toBeCloseTo(19.531, 3);
    expect(computeCrosshairMoveSpreadPx('smg', 'primary', true, 0)).toBe(-2);
    expect(
      computeCrosshairMoveSpreadPx('smg', 'primary', true, PLAYER_PHYSICS.crouchSpeed)
    ).toBeCloseTo(-2 + 8.98 * (2.8 / 4.95) * 0.75, 4);

    // Pompalı ve tabanca slotu
    expect(computeCrosshairMoveSpreadPx('shotgun', 'primary', false, PLAYER_PHYSICS.walkSpeed)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * 0.7,
      5
    );
    expect(computeCrosshairMoveSpreadPx('rifle', 'pistol', false, PLAYER_PHYSICS.walkSpeed)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * 0.7,
      5
    );
  });

  it('DynamicCrosshair 160×160 (c=80) tuvalinde MPT-76 tam hız boşluğunu kırpılmasız çizer', () => {
    const fullSpeedSpread = computeCrosshairMoveSpreadPx('rifle', 'primary', false, PLAYER_PHYSICS.walkSpeed);
    const markup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          weaponId: 'rifle',
          activeSlot: 'primary',
          crosshairSpreadPx: fullSpeedSpread,
          adsBlend: 0,
        }),
        pingMs: null,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );

    const svgMatch = markup.match(/<svg[^>]*data-crosshair-weapon="rifle"[^>]*>[\s\S]*?<\/svg>/);
    expect(svgMatch).not.toBeNull();
    const crosshairSvg = svgMatch![0];
    expect(crosshairSvg).toContain('width="160"');
    expect(crosshairSvg).toContain('height="160"');
    expect(crosshairSvg).toContain('viewBox="0 0 160 160"');
    expect(crosshairSvg).toContain('cx="80"');
    expect(crosshairSvg).toContain('cy="80"');

    const lineMatch = crosshairSvg.match(/<line x1="80" y1="([^"]+)" x2="80" y2="([^"]+)"/);
    expect(lineMatch).not.toBeNull();
    const topY1 = Number(lineMatch![1]);
    const topY2 = Number(lineMatch![2]);
    const renderedGap = 80 - topY2;
    expect(renderedGap).toBeCloseTo(29.852, 2);
    expect(topY1).toBeGreaterThan(0);

    // Tam hız + zıplama + geri tepme (~52 px spread) durumunda bile 160×160 tuvalde kırpılma olmaz
    const maxMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          weaponId: 'rifle',
          activeSlot: 'primary',
          crosshairSpreadPx: 52,
          adsBlend: 0,
        }),
        pingMs: null,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    const maxLineMatch = maxMarkup.match(/data-crosshair-weapon="rifle"[\s\S]*?<line x1="80" y1="([^"]+)" x2="80" y2="([^"]+)"/);
    expect(maxLineMatch).not.toBeNull();
    expect(Number(maxLineMatch![1])).toBeGreaterThan(0);
  });

  it('Poligon hareket hızını shared saçılma hesabına verir', () => {
    const base = { x: 0, y: 0, z: -1 };
    const stationary = generatePelletDirections(
      base,
      WEAPONS.rifle,
      false,
      true,
      () => 0.99,
      0
    )[0];
    const moving = generatePelletDirections(
      base,
      WEAPONS.rifle,
      false,
      true,
      () => 0.99,
      PLAYER_PHYSICS.walkSpeed
    )[0];
    const stationaryAngle = Math.acos(Math.min(1, -stationary.z));
    const movingAngle = Math.acos(Math.min(1, -moving.z));
    expect(movingAngle).toBeGreaterThan(stationaryAngle);
  });
});

describe('v0.7.4 arkaplansız yeşil + ve çapraz şırınga HUD yapısı', () => {
  it('PixelPlusGlyph ready, healing ve depleted durumlarında doğru 8×8 crispEdges renklerini üretir', () => {
    const readySvg = renderToStaticMarkup(createElement(PixelPlusGlyph, { size: 16 }));
    expect(readySvg).toContain('width="16"');
    expect(readySvg).toContain('height="16"');
    expect(readySvg).toContain('viewBox="0 0 8 8"');
    expect(readySvg).toContain('shape-rendering="crispEdges"');
    expect(readySvg).toContain('fill="#120E0E"');
    expect(readySvg).toContain('fill="#4ADE80"');
    expect(readySvg).toContain('fill="#86EFAC"');
    expect(readySvg).toContain('fill="#22C55E"');

    const healingSvg = renderToStaticMarkup(createElement(PixelPlusGlyph, { size: 16, healing: true }));
    expect(healingSvg).toContain('fill="#DCFCE7"');
    expect(healingSvg).toContain('fill="#86EFAC"');
    expect(healingSvg).toContain('fill="#4ADE80"');

    const depletedSvg = renderToStaticMarkup(createElement(PixelPlusGlyph, { size: 16, depleted: true }));
    expect(depletedSvg).toContain('fill="#4A5260"');
    expect(depletedSvg).toContain('fill="#5E6878"');
    expect(depletedSvg).toContain('fill="#39404B"');
  });

  it('.hud-heal-syringe-wrap içinde yeşil + şırınganın üstünde, Q sağda ve sağlık satırının üstünde yer alır', () => {
    const markup = renderToStaticMarkup(createElement(MatchHud, {
      hud: makeTestHud({ hp: 42, healCharges: 1, isHealing: true, healProgress: 0.5 }),
      pingMs: null, showPerformanceHud: false, killFeed: [], floatingDamages: [],
      healToast: { id: 1, amount: 50 }, localPlayerId: 'local', overtimeBannerVisible: false,
      isFullscreen: false, isTablet: false, isPhone: false, scoreboardOpen: false,
      onToggleFullscreen: () => undefined, onOpenMenu: () => undefined,
      onToggleScoreboard: () => undefined,
    }));

    const toastIdx = markup.indexOf('hud-heal-toast');
    const slotIdx = markup.indexOf('hud-heal-slot');
    const wrapIdx = markup.indexOf('hud-heal-syringe-wrap');
    const plusIdx = markup.indexOf('hud-heal-plus');
    const iconIdx = markup.indexOf('hud-heal-icon');
    const keyIdx = markup.indexOf('>Q</span>');
    const hpIdx = markup.indexOf('hud-pixel-hp');

    expect(toastIdx).toBeGreaterThan(-1);
    expect(toastIdx).toBeLessThan(slotIdx);
    expect(slotIdx).toBeLessThan(wrapIdx);
    expect(wrapIdx).toBeLessThan(plusIdx);
    expect(plusIdx).toBeLessThan(iconIdx);
    expect(iconIdx).toBeLessThan(keyIdx);
    expect(keyIdx).toBeLessThan(hpIdx);

    expect(markup).toContain('+50 HP');
    expect(markup).toContain('Can İğnesi uygulanıyor');
    expect(markup).toContain('viewBox="0 0 8 8"');
    expect(markup).toContain('viewBox="0 0 24 24"');
    expect(markup).toContain('hud-heal-progress-bar');
    expect(markup).toContain('Kwc M11 Uzi');
    expect(markup).not.toContain(['K', 'W', 'C'].join(''));
    expect(markup).not.toContain('[Q]');
    expect(markup).not.toContain('[E]');
    expect(markup).not.toContain('>E</span>');
    expect(markup).not.toContain('hud-heal-qty');
    expect(markup).not.toContain('hud-heal-amount');
    expect(markup).not.toContain('hud-heal-meta');

    // Tükendi (depleted) durumunda #4A5260 ve is-depleted sınıfı uygulanır
    const depletedMarkup = renderToStaticMarkup(createElement(MatchHud, {
      hud: makeTestHud({ hp: 70, healCharges: 0, isHealing: false }),
      pingMs: null, showPerformanceHud: false, killFeed: [], floatingDamages: [],
      healToast: null, localPlayerId: 'local', overtimeBannerVisible: false,
      isFullscreen: false, isTablet: false, isPhone: false, scoreboardOpen: false,
      onToggleFullscreen: () => undefined, onOpenMenu: () => undefined,
      onToggleScoreboard: () => undefined,
    }));
    expect(depletedMarkup).toContain('hud-heal-slot is-depleted');
    expect(depletedMarkup).toContain('fill="#4A5260"');
  });
});

describe('v0.9.1 Faz 1 + Faz 2: Koyu karbon menü, oyun içi karbon katmanlar, tek kaynaklı Esc kapanışı ve taktik mini harita', () => {
  it('HowToPlayModal karbon modal içinde v1.9.0 11 kontrol ve 6 kısayolu eksiksiz sunar; kapalıyken boş döner', () => {
    const closedMarkup = renderToStaticMarkup(
      createElement(HowToPlayModal, { open: false, onClose: () => undefined })
    );
    expect(closedMarkup).toBe('');

    const openMarkup = renderToStaticMarkup(
      createElement(HowToPlayModal, { open: true, onClose: () => undefined })
    );

    expect(openMarkup).toContain('modal-backdrop carbon-modal-backdrop');
    expect(openMarkup).toContain('modal-card carbon-modal wide');
    expect(openMarkup).toContain('Nasıl Oynanır');
    expect(openMarkup).toContain('Kontroller ve kısayollar');
    expect(openMarkup).toContain('Anladım');

    // v1.9.0: 11 kontrol + notlar
    const controlItems = openMarkup.match(/class="how-to-play-item(?:\s|")/g) ?? [];
    expect(controlItems.length).toBe(11);
    expect(openMarkup).toContain('Hareket');
    expect(openMarkup).toContain('4 yön + çapraz hareket');
    expect(openMarkup).toContain('<kbd>W</kbd>');
    expect(openMarkup).toContain('<kbd>A</kbd>');
    expect(openMarkup).toContain('<kbd>S</kbd>');
    expect(openMarkup).toContain('<kbd>D</kbd>');
    expect(openMarkup).toContain('Hızlı Koş');
    expect(openMarkup).toContain('Her yöne +%25 hız · 6 sn koşu / 4 sn dolum · Ateş/ADS keser');
    expect(openMarkup).toContain('<kbd>Shift</kbd>');
    expect(openMarkup).toContain('Kayma (Slide)');
    expect(openMarkup).toContain('Koşarken uzun, yürürken kısa her yöne kay · Space / C ile kes · Ateş &amp; ADS serbest');
    expect(openMarkup).toContain('<kbd>C</kbd>');
    expect(openMarkup).toContain('Eğil (Sessiz)');
    expect(openMarkup).toContain('Aç/kapa · Tek sessiz hareket · Shift/Space ile kalk');
    expect(openMarkup).toContain('<kbd>Ctrl</kbd>');
    expect(openMarkup).toContain('Havada dağılım artar · Kayarken Slide-Jump');
    expect(openMarkup).toContain('<kbd>Space</kbd>');
    expect(openMarkup).toContain('Her doğuşta 1 el bombası');
    expect(openMarkup).toContain('<kbd>Sol Tık</kbd>');
    expect(openMarkup).toContain('1.10x–3.20x (Barrett M82 Tam Ekran Dürbün) · -%20 hız');
    expect(openMarkup).toContain('<kbd>Sağ Tık</kbd>');
    expect(openMarkup).toContain('El Bombası');
    expect(openMarkup).toContain('Hızlı ele al / tekrar basınca önceki silaha dön');
    expect(openMarkup).toContain('<kbd>G</kbd>');
    expect(openMarkup).toContain('Silah / M1911 / Bıçak / Bomba');
    expect(openMarkup).toContain('<kbd>Scroll</kbd>');
    expect(openMarkup).toContain('Yedek mermi sınırlı');
    expect(openMarkup).toContain('<kbd>R</kbd>');
    expect(openMarkup).toContain('how-to-play-item-heal');
    expect(openMarkup).toContain('Can İğnesi');
    expect(openMarkup).toContain('Tam Dolum (100 HP) · 30 sn&#x27;de bir yenilenir · Doğuşta hazır');
    expect(openMarkup).toContain('<kbd>Q</kbd>');
    expect(openMarkup).not.toContain('<kbd>E</kbd>');

    // 6 kısayol (Slot + G Bomba + Tab + F + M + Esc)
    const shortcuts = openMarkup.match(/class="how-to-play-shortcut"/g) ?? [];
    expect(shortcuts.length).toBe(6);
    expect(openMarkup).toContain('<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd>');
    expect(openMarkup).toContain('Slot');
    expect(openMarkup).toContain('<kbd>G</kbd><span>Bomba</span>');
    expect(openMarkup).not.toContain('Hızlı Geçiş');
    expect(openMarkup).toContain('<kbd>Tab</kbd><span>Skor</span>');
    expect(openMarkup).toContain('<kbd>F</kbd><span>Tam Ekran</span>');
    expect(openMarkup).toContain('<kbd>M</kbd><span>Ses</span>');
    expect(openMarkup).toContain('<kbd>Esc</kbd><span>Menü</span>');
  });

  it('CarbonSceneBg statik /avm-hero-bg.webp kullanır (sıfır canvas) ve HelpCircleIcon 14×14 çizilir', () => {
    const bgMarkup = renderToStaticMarkup(createElement(CarbonSceneBg));
    expect(bgMarkup).toContain('class="carbon-scene-bg"');
    expect(bgMarkup).toContain('src="/avm-hero-bg.webp"');
    expect(bgMarkup).toContain('class="carbon-scene-img"');
    expect(bgMarkup).toContain('class="carbon-scene-scrim"');
    expect(bgMarkup).not.toContain('<canvas');

    const iconMarkup = renderToStaticMarkup(createElement(HelpCircleIcon, { size: 14 }));
    expect(iconMarkup).toContain('width="14"');
    expect(iconMarkup).toContain('height="14"');
    expect(iconMarkup).toContain('viewBox="0 0 24 24"');
  });

  it('WeaponCardGrid koyu karbon cephanelikte 104×39 (8:3) sprite, ✓ SEÇİLİ, Kwc M11 Uzi gösterir ve /sn içermez', () => {
    const normalMarkup = renderToStaticMarkup(
      createElement(WeaponCardGrid, {
        selectedWeaponId: 'smg',
        onSelect: () => undefined,
        showHotkeys: true,
      })
    );

    const previewSvgs = normalMarkup.match(/width="104" height="39" viewBox="0 0 64 24"/g) ?? [];
    expect(previewSvgs.length).toBe(4);
    expect(normalMarkup).toContain('weapon-card-preview');
    expect(normalMarkup).toContain('✓ SEÇİLİ');
    expect(normalMarkup).toContain('[1]');
    expect(normalMarkup).toContain('[2]');
    expect(normalMarkup).toContain('[3]');
    expect(normalMarkup).toContain('[4]');
    expect(normalMarkup).toContain('Beretta DT11');
    expect(normalMarkup).toContain('Hasar: 88');
    expect(normalMarkup).not.toContain('Saçma');
    expect(normalMarkup).not.toContain('8×10');
    expect(normalMarkup).not.toContain('8×11');
    expect(normalMarkup).toContain('Şarjör: 6 / 36');
    expect(normalMarkup).toContain('Sarsılmaz MPT-76');
    expect(normalMarkup).toContain('Kafa 19 · Üst 14 · Alt 11');
    expect(normalMarkup).toContain('Şarjör: 25 / 150');
    expect(normalMarkup).toContain('Kwc M11 Uzi');
    expect(normalMarkup).toContain('Yakın-Orta · Çok Seri');
    expect(normalMarkup).toContain('Kafa 16 · Üst 12 · Alt 10');
    expect(normalMarkup).toContain('Şarjör: 32 / 192');
    expect(normalMarkup).toContain('Barrett M82');
    expect(normalMarkup).toContain('Uzak Mesafe · Keskin Dürbün');
    expect(normalMarkup).toContain('Kafa 100 · Üst 70 · Alt 60');
    expect(normalMarkup).toContain('Şarjör: 5 / 30');
    expect(normalMarkup).not.toContain('/sn');
    expect(normalMarkup).not.toContain(['K', 'W', 'C'].join(''));

    const compactMarkup = renderToStaticMarkup(
      createElement(WeaponCardGrid, {
        selectedWeaponId: 'rifle',
        onSelect: () => undefined,
        showHotkeys: true,
        compact: true,
      })
    );
    expect(compactMarkup).not.toContain('weapon-card-preview');
    expect(compactMarkup).toContain('88 · 6/36');
    expect(compactMarkup).not.toContain('8×10');
    expect(compactMarkup).not.toContain('8×11');
    expect(compactMarkup).toContain('19/14/11 · 25/150');
    expect(compactMarkup).toContain('16/12/10 · 32/192');
    expect(compactMarkup).toContain('100/70/60 · 5/30');
    expect(compactMarkup).not.toContain('/sn');
    expect(compactMarkup).not.toContain(['K', 'W', 'C'].join(''));
  });

  it('Faz 2: menü ve oyun içi katmanlar (EscSettingsModal, DeployOverlay, DeathOverlay, ScoreboardOverlay, MatchEndOverlay) karbon stile geçer; çekirdek HUD korunur', () => {
    const createMarkup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(createMarkup).toContain('carbon-modal-backdrop');
    expect(createMarkup).toContain('modal-card carbon-modal');

    const pwMarkup = renderToStaticMarkup(
      createElement(PasswordPromptModal, {
        open: true,
        room: null,
        code: 'A7K9P2',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(pwMarkup).toContain('carbon-modal-backdrop');
    expect(pwMarkup).toContain('modal-card carbon-modal compact');
    expect(pwMarkup).toContain('password-room-summary');

    const quickNickMarkup = renderToStaticMarkup(
      createElement(QuickNicknameModal, {
        open: true,
        roomCode: 'A7K9P2',
        roomName: 'AVM Kapışma',
        initialValue: '',
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    expect(quickNickMarkup).toContain('carbon-modal-backdrop');
    expect(quickNickMarkup).toContain('modal-card carbon-modal compact');
    expect(quickNickMarkup).toContain('quick-nick-intro');

    // v0.9.1 Faz 2: EscSettingsModal koyu karbon modal + closeOnEscape={false}
    const escEl = EscSettingsModal({
      open: true,
      mode: 'poligon',
      settings: DEFAULT_GAME_SETTINGS,
      poligonWeaponId: 'rifle',
      onUpdateSettings: () => undefined,
      onSelectPoligonWeapon: () => undefined,
      onResume: () => undefined,
      onExit: () => undefined,
    });
    expect(escEl.type).toBe(Modal);
    expect((escEl.props as { variant?: string; closeOnEscape?: boolean }).variant).toBe('carbon');
    expect((escEl.props as { variant?: string; closeOnEscape?: boolean }).closeOnEscape).toBe(false);

    const escPoligonMarkup = renderToStaticMarkup(escEl);
    expect(escPoligonMarkup).toContain('modal-backdrop carbon-modal-backdrop');
    expect(escPoligonMarkup).toContain('modal-card carbon-modal wide');
    expect(escPoligonMarkup).toContain('v1.9.1');
    expect(escPoligonMarkup).toContain('19/14/11 · 25/150');
    expect(escPoligonMarkup).toContain('Q iğne');
    expect(escPoligonMarkup).not.toContain('/sn');

    // DeployOverlay & DeathOverlay karbon dış kabuk, .is-death, .combat-info-bar
    const deployMarkup = renderToStaticMarkup(
      createElement(DeployOverlay, {
        selectedWeaponId: 'shotgun',
        deployRemainingMs: 3200,
        deploying: false,
        onSelectWeapon: () => undefined,
        onDeploy: () => undefined,
      })
    );
    expect(deployMarkup).toContain('class="combat-overlay"');
    expect(deployMarkup).toContain('class="combat-overlay-card"');
    expect(deployMarkup).toContain('width="104" height="39"');
    expect(deployMarkup).toContain('Doğuşta 3 saniye hasar koruması aktif olur');

    const deathMarkup = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 4100,
        lastDeath: {
          killerId: 'p2',
          killerName: 'Mert',
          killerTeam: 'blue',
          weaponId: 'rifle',
          isHeadshot: true,
        },
        selectedWeaponId: 'rifle',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathMarkup).toContain('class="combat-overlay-card is-death"');
    expect(deathMarkup).toContain('class="combat-info-bar"');
    expect(deathMarkup).toContain('Yeniden doğuşta 3 saniye hasar koruması aktif olur');

    // ScoreboardOverlay
    const scoreboardMarkup = renderToStaticMarkup(
      createElement(ScoreboardOverlay, {
        visible: true,
        room: {
          code: 'A7K9P2',
          name: 'AVM Kapışma',
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          format: '1v1',
          endCondition: 'kills_10',
          gameMode: 'standard',
          botDifficulty: 'medium',
          status: 'playing',
          hasPassword: false,
          hostId: 'p1',
          maxTeamSize: 1,
          players: [],
          chat: [],
          createdAt: 1000,
        },
        snapshot: {
          serverTimeMs: 1000,
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          status: 'playing',
          scoreRed: 4,
          scoreBlue: 3,
          remainingSeconds: null,
          elapsedSeconds: 45,
          isOvertime: false,
          targetKills: 10,
          targetFlags: null,
          endCondition: 'kills_10',
          gameMode: 'standard',
          players: [makeNetPlayer({ id: 'p1', team: 'red' })],
          grenades: [],
        },
        localPlayerId: 'p1',
      })
    );
    expect(scoreboardMarkup).toContain('class="scoreboard-card"');
    expect(scoreboardMarkup).toContain('KIRMIZI TAKIM');
    expect(scoreboardMarkup).toContain('MAVİ TAKIM');

    // MatchEndOverlay karbon modal + altın MVP + yan yana 7 sütunlu karbon tablolar
    const matchEndMarkup = renderToStaticMarkup(
      createElement(MatchEndOverlay, {
        ended: {
          mapId: 'avm_food_court',
          winnerTeam: 'red',
          isOvertimeWin: false,
          scoreRed: 10,
          scoreBlue: 7,
          durationSeconds: 185,
          format: '1v1',
          endCondition: 'kills_10',
          mvp: {
            playerId: 'p1',
            nickname: 'Kaptan',
            team: 'red',
            kills: 10,
            deaths: 7,
            damageDealt: 1240,
            kdRatio: 1.43,
          },
          stats: [
            {
              id: 'p1',
              nickname: 'Kaptan',
              team: 'red',
              kills: 10,
              deaths: 7,
              damageDealt: 1240,
              kdRatio: 1.43,
              ping: 22,
            },
            {
              id: 'p2',
              nickname: 'Mert',
              team: 'blue',
              kills: 7,
              deaths: 10,
              damageDealt: 890,
              kdRatio: 0.7,
              ping: 30,
            },
          ],
          afkHostTimeoutSeconds: 15,
        },
        localPlayerId: 'p1',
        hostId: 'p1',
        returning: false,
        onReturnToLobby: () => undefined,
        onLeaveRoom: () => undefined,
      })
    );
    expect(matchEndMarkup).toContain('modal-backdrop carbon-modal-backdrop');
    expect(matchEndMarkup).toContain('modal-card carbon-modal match-end winner-red');
    expect(matchEndMarkup).toContain('match-end-mvp-card');
    expect(matchEndMarkup).toContain('match-end-team-panel red');
    expect(matchEndMarkup).toContain('match-end-team-panel blue');

    // Çekirdek HUD korunur + sol üst .hud-top-left içinde MinimapRadar ve altında hud-spawn-shield
    const mpHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          spawnProtected: true,
          spawnProtectionRemainingMs: 2400,
        }),
        pingMs: 20,
        showPerformanceHud: true,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        minimapVisible: true,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(mpHudMarkup).not.toContain('carbon-shell');
    expect(mpHudMarkup).not.toContain('carbon-modal');
    expect(mpHudMarkup).toContain('hud-heal-plus');
    expect(mpHudMarkup).toContain('width="160" height="160"');
    expect(mpHudMarkup).toContain('hud-score-capsule');
    expect(mpHudMarkup).toContain('hud-top-left');
    const minimapIdx = mpHudMarkup.indexOf('hud-minimap-frame');
    const shieldIdx = mpHudMarkup.indexOf('hud-spawn-shield');
    expect(minimapIdx).toBeGreaterThan(-1);
    expect(shieldIdx).toBeGreaterThan(minimapIdx);

    // Poligon modunda .hud-layer.is-poligon ve .hud-minimap-frame.is-poligon uygulanır
    const poligonHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({ mode: 'poligon' }),
        pingMs: null,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        minimapVisible: true,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(poligonHudMarkup).toContain('hud-layer is-poligon');
    expect(poligonHudMarkup).toContain('hud-minimap-frame is-poligon');
    expect(poligonHudMarkup).toContain('aria-label="Taktik mini harita"');

    // Overlay / gizli durumda MinimapRadar render edilmez
    expect(
      renderToStaticMarkup(createElement(MinimapRadar, { visible: false, isPoligon: false }))
    ).toBe('');
  });

  it('tek kaynaklı Escape kapanışı: Modal closeOnEscape=false iken dinleyici kurmaz, GameView tek Esc ile açar/kapatır', () => {
    expect(shouldModalHandleEscape(true, true, true)).toBe(true);
    expect(shouldModalHandleEscape(true, true, false)).toBe(false);
    expect(shouldModalHandleEscape(false, true, true)).toBe(false);
    expect(shouldModalHandleEscape(true, false, true)).toBe(false);

    // Açık menüde tek Esc basışı yalnızca resume döner (tekrar açılmaz)
    expect(
      resolveGameEscapeAction({
        isMatchEnded: false,
        escOpen: true,
        pointerLocked: false,
        repeat: false,
      })
    ).toBe('resume');

    // Kapalı & pointer lock yokken Esc menüyü açar
    expect(
      resolveGameEscapeAction({
        isMatchEnded: false,
        escOpen: false,
        pointerLocked: false,
        repeat: false,
      })
    ).toBe('open');

    // Kapalı & pointer lock aktifken browser pointerlockchange yönetir -> none
    expect(
      resolveGameEscapeAction({
        isMatchEnded: false,
        escOpen: false,
        pointerLocked: true,
        repeat: false,
      })
    ).toBe('none');

    // Tuş tekrarı veya maç sonu -> none
    expect(
      resolveGameEscapeAction({
        isMatchEnded: false,
        escOpen: true,
        pointerLocked: false,
        repeat: true,
      })
    ).toBe('none');
    expect(
      resolveGameEscapeAction({
        isMatchEnded: true,
        escOpen: false,
        pointerLocked: false,
        repeat: false,
      })
    ).toBe('none');
  });
});

describe('v0.9.1 MinimapRenderer: dönen radar matematiği, RADAR_CONFIG sönümleri ve Canvas 2D çizimi', () => {
  it('Three.js yaw sözleşmesiyle oyuncu sağa/sola döndükçe dünya noktalarını ve Kuzey (K) işaretini terslik olmadan döndürür', () => {
    // yaw = 0 -> oyuncu Kuzeye (-Z) bakıyor, sağ taraf Doğu (+X)
    const northInFront = worldToRadarMeters(0, -10, 0, 0, 0);
    expect(northInFront.rx).toBeCloseTo(0, 5);
    expect(northInFront.ry).toBeCloseTo(-10, 5); // yukarı (-Y)

    const eastOnRight = worldToRadarMeters(10, 0, 0, 0, 0);
    expect(eastOnRight.rx).toBeCloseTo(10, 5); // sağ (+X)
    expect(eastOnRight.ry).toBeCloseTo(0, 5);

    // Oyuncu 90° SAĞA döner -> yaw = -PI/2 (Doğuya +X bakar, sağ taraf Güney +Z olur)
    const eastNowInFront = worldToRadarMeters(10, 0, 0, 0, -Math.PI / 2);
    expect(eastNowInFront.rx).toBeCloseTo(0, 5);
    expect(eastNowInFront.ry).toBeCloseTo(-10, 5); // Doğu duvarı öne (yukarı) geldi!

    const southNowOnRight = worldToRadarMeters(0, 10, 0, 0, -Math.PI / 2);
    expect(southNowOnRight.rx).toBeCloseTo(10, 5); // Güney sağa geçti!
    expect(southNowOnRight.ry).toBeCloseTo(0, 5);

    const northNowOnLeft = worldToRadarMeters(0, -10, 0, 0, -Math.PI / 2);
    expect(northNowOnLeft.rx).toBeCloseTo(-10, 5); // Kuzey sola geçti!
    expect(northNowOnLeft.ry).toBeCloseTo(0, 5);

    // Poligon başlangıcı (0, -13.5, yaw = PI -> Güneye +Z bakar, sağ taraf Batı -X)
    const poligonTarget = worldToRadarMeters(-3, -7.5, POLIGON_SPAWN.x, POLIGON_SPAWN.z, POLIGON_SPAWN.yaw);
    expect(poligonTarget.rx).toBeCloseTo(3, 5); // sağ (+X)
    expect(poligonTarget.ry).toBeCloseTo(-6, 5); // ön (-Y)

    // Ekran koordinatı & menzil sınırı (RADAR_CONFIG.rangeMeters = 20)
    const inRange = worldToRadarScreen(0, -10, 0, 0, 0, 168);
    expect(inRange.inBounds).toBe(true);
    expect(inRange.x).toBeCloseTo(84, 3);
    expect(inRange.y).toBeCloseTo(42, 3); // 10m / 20m = yarım yarıçap yukarı

    const outRange = worldToRadarScreen(0, -25, 0, 0, 0, 168);
    expect(outRange.inBounds).toBe(false);

    // Dönen Kuzey (K) işareti konumları (168x168 -> inset 9)
    const kNorth = computeNorthMarkerPosition(0, 168);
    expect(kNorth.x).toBeCloseTo(84, 3);
    expect(kNorth.y).toBeCloseTo(9, 3); // üst orta

    const kTurnRight = computeNorthMarkerPosition(-Math.PI / 2, 168);
    expect(kTurnRight.x).toBeCloseTo(9, 3); // sol orta
    expect(kTurnRight.y).toBeCloseTo(84, 3);

    const kTurnLeft = computeNorthMarkerPosition(Math.PI / 2, 168);
    expect(kTurnLeft.x).toBeCloseTo(159, 3); // sağ orta
    expect(kTurnLeft.y).toBeCloseTo(84, 3);

    const kSouth = computeNorthMarkerPosition(Math.PI, 168);
    expect(kSouth.x).toBeCloseTo(84, 3);
    expect(kSouth.y).toBeCloseTo(159, 3); // alt orta

    // Menzil dışı kenar oku kenetleme
    const edge = clampToSquareBorder(30, 0, 168, 6);
    expect(edge.x).toBeCloseTo(162, 3);
    expect(edge.y).toBeCloseTo(84, 3);
    expect(edge.angleRad).toBeCloseTo(0, 5);
  });

  it('RADAR_CONFIG 2.5 sn düşman ateş sinyali ve 1.2 sn bomba patlama dalgası sönümlerini doğru hesaplar', () => {
    // Düşman pini: 0..1500 ms tam 1.0, 1500..2500 ms doğrusal 1 -> 0, >= 2500 ms 0
    expect(computeEnemyPingAlpha(-10)).toBe(0);
    expect(computeEnemyPingAlpha(0)).toBe(1);
    expect(computeEnemyPingAlpha(1500)).toBe(1);
    expect(computeEnemyPingAlpha(2000)).toBeCloseTo(0.5, 4);
    expect(computeEnemyPingAlpha(2500)).toBe(0);
    expect(computeEnemyPingAlpha(3000)).toBe(0);

    // Bomba dalgası: 0..1200 ms arası 1.2 m -> 8.0 m (GRENADE_CONFIG.blastRadiusMeters) genişler, 0.85 -> 0 sönümlenir
    const gStart = computeGrenadePingVisual(0);
    expect(gStart.active).toBe(true);
    expect(gStart.radiusMeters).toBeCloseTo(1.2, 4);
    expect(gStart.alpha).toBeCloseTo(0.85, 4);

    const gMid = computeGrenadePingVisual(600);
    expect(gMid.active).toBe(true);
    expect(gMid.radiusMeters).toBeCloseTo(4.6, 4);
    expect(gMid.alpha).toBeCloseTo(0.425, 4);

    const gNearEnd = computeGrenadePingVisual(1199);
    expect(gNearEnd.active).toBe(true);
    expect(gNearEnd.radiusMeters).toBeCloseTo(
      1.2 + (GRENADE_CONFIG.blastRadiusMeters - 1.2) * (1199 / 1200),
      4
    );
    expect(gNearEnd.radiusMeters).toBeGreaterThan(7.95);
    expect(gNearEnd.radiusMeters).toBeLessThanOrEqual(GRENADE_CONFIG.blastRadiusMeters);

    const gEnd = computeGrenadePingVisual(1200);
    expect(gEnd.active).toBe(false);
    expect(gEnd.alpha).toBe(0);
  });

  it('MinimapRenderer 56 AVM çarpışma kutusunu (floor/ceiling hariç) filtreler ve tüm modları hatasız çizer', () => {
    const renderer = new MinimapRenderer(AVM_MAP_COLLIDERS);
    expect(renderer.getDrawableColliderCount()).toBe(56);

    const rotateCalls: number[] = [];
    const fillTextCalls: string[] = [];
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      setTransform: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn((rad: number) => rotateCalls.push(rad)),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillText: vi.fn((text: string) => fillTextCalls.push(text)),
    };
    const mockCanvas = {
      clientWidth: 168,
      clientHeight: 168,
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    } as unknown as HTMLCanvasElement;

    const frame: MinimapFrameState = {
      mode: 'multiplayer',
      centerX: 0,
      centerZ: -5,
      centerYaw: -0.75,
      allies: [{ x: 2, z: -6, yaw: 0, team: 'red' }],
      alliesCount: 1,
      enemyPings: [
        { x: -3, z: 2, team: 'blue', ageMs: 300 },
        { x: 0, z: 24, team: 'blue', ageMs: 1800 }, // menzil dışı (> 20m) kenar oku
      ],
      enemyPingsCount: 2,
      grenadePings: [{ x: 1, z: -1, ageMs: 400 }],
      grenadePingsCount: 1,
      dummies: [],
      dummiesCount: 0,
      reducedMotion: false,
    };

    renderer.render(mockCanvas, frame);
    expect(mockCanvas.width).toBe(168);
    expect(mockCanvas.height).toBe(168);
    expect(rotateCalls[0]).toBeCloseTo(-0.75, 5);
    expect(fillTextCalls).toContain('K');

    // Poligon modunda da hatasız çizim
    renderer.render(mockCanvas, {
      ...frame,
      mode: 'poligon',
      alliesCount: 0,
      enemyPingsCount: 0,
      dummies: [{ x: -3, z: -7.5 }],
      dummiesCount: 1,
    });
  });
});

describe('Ayarlar, yönlendirme ve biçimlendirme yardımcıları', () => {
  it('ayarları güvenli aralıklara sıkıştırır ve piksel oranını doğru hesaplar', () => {
    const clamped = clampGameSettings({
      mouseSensitivity: 9.5,
      volume: -20,
      muted: true,
      menuMusicEnabled: false,
      graphicsQuality: 'performance',
      showPerformanceHud: false,
    });

    expect(clamped.mouseSensitivity).toBe(3.0);
    expect(clamped.volume).toBe(0);
    expect(clamped.muted).toBe(true);
    expect(clamped.menuMusicEnabled).toBe(false);
    expect(clamped.graphicsQuality).toBe('performance');
    expect(clamped.showPerformanceHud).toBe(false);

    // Geriye dönük uyumluluk: eski kayıtlarda menuMusicEnabled eksik veya geçersizse varsayılan true olur
    expect(DEFAULT_GAME_SETTINGS.menuMusicEnabled).toBe(true);
    expect(clampGameSettings({ volume: 55 }).menuMusicEnabled).toBe(true);
    expect(
      clampGameSettings({ menuMusicEnabled: 'invalid' as unknown as boolean }).menuMusicEnabled
    ).toBe(true);

    expect(clampGameSettings(null)).toEqual(DEFAULT_GAME_SETTINGS);
    expect(getTargetPixelRatio('standard', 2)).toBe(1.5);
    expect(getTargetPixelRatio('standard', 1.25)).toBe(1.25);
    expect(getTargetPixelRatio('performance', 2)).toBe(1.0);
  });

  it('rota çözümlemesi /, /poligon ve /room/:code yollarını doğru okur', () => {
    expect(parseRoute('/')).toEqual({ page: 'home' });
    expect(parseRoute('/poligon')).toEqual({ page: 'poligon' });
    expect(parseRoute('/room/a7k9p2')).toEqual({ page: 'room', code: 'A7K9P2' });
  });

  it('süre, FPS ve Ping durum renk sınıflarını doğru belirler', () => {
    expect(formatClock(185)).toBe('03:05');
    expect(getPerfClass(60)).toBe('perf-good');
    expect(getPerfClass(45)).toBe('perf-warn');
    expect(getPerfClass(30)).toBe('perf-bad');
    expect(getPingClass(24)).toBe('perf-good');
    expect(getPingClass(85)).toBe('perf-warn');
    expect(getPingClass(160)).toBe('perf-bad');
  });
});

describe('v1.0.0 Bot Sistemi arayüz bileşenleri, rozet standardı ve katılım kuralları', () => {
  it('BotBadge (default/compact/micro) ve BotDifficultyBadge (Kolay/Orta/Zor) doğru erişilebilir markup üretir', () => {
    const defBadge = renderToStaticMarkup(createElement(BotBadge));
    expect(defBadge).toContain('class="bot-badge"');
    expect(defBadge).toContain('aria-label="Bot oyuncu"');
    expect(defBadge).toContain('>BOT</span>');

    const compactBadge = renderToStaticMarkup(createElement(BotBadge, { variant: 'compact' }));
    expect(compactBadge).toContain('class="bot-badge is-compact"');

    const microBadge = renderToStaticMarkup(createElement(BotBadge, { variant: 'micro' }));
    expect(microBadge).toContain('class="bot-badge is-micro"');

    const easyBadge = renderToStaticMarkup(
      createElement(BotDifficultyBadge, { difficulty: 'easy' })
    );
    expect(easyBadge).toContain('badge-bot-diff is-easy');
    expect(easyBadge).toContain('Kolay');

    const medBadge = renderToStaticMarkup(
      createElement(BotDifficultyBadge, { difficulty: 'medium', prefix: 'Bot: ' })
    );
    expect(medBadge).toContain('badge-bot-diff is-medium');
    expect(medBadge).toContain('Bot: Orta');

    const hardBadge = renderToStaticMarkup(
      createElement(BotDifficultyBadge, { difficulty: 'hard' })
    );
    expect(hardBadge).toContain('badge-bot-diff is-hard');
    expect(hardBadge).toContain('Zor');
  });

  it('Oda Listesi katılım durumu: botlu oda humanCount < maxPlayers iken Katıl aktif kalır, yalnızca gerçek oyuncuyla tam dolunca İzle olur', () => {
    const baseRoom: RoomSummary = {
      code: 'B4M2Q8',
      name: 'Kaptan Bot Maçı',
      mapId: 'avm_food_court',
      matchMode: 'team_deathmatch',
      format: '2v2',
      endCondition: 'kills_25',
      gameMode: 'standard',
      status: 'playing',
      hasPassword: false,
      hostName: 'Kaptan',
      playerCount: 4,
      humanCount: 1,
      botCount: 3,
      botDifficulty: 'medium',
      maxPlayers: 4,
      redCount: 2,
      blueCount: 2,
      createdAt: 1000,
    };

    const botPlaying = getRoomJoinActionState(baseRoom);
    expect(botPlaying.hasBots).toBe(true);
    expect(botPlaying.humanCount).toBe(1);
    expect(botPlaying.botCount).toBe(3);
    expect(botPlaying.canJoinAsPlayer).toBe(true);
    expect(botPlaying.isFull).toBe(false);
    expect(botPlaying.showBotJoinableHint).toBe(true);

    const botWaiting = getRoomJoinActionState({ ...baseRoom, status: 'waiting' });
    expect(botWaiting.canJoinAsPlayer).toBe(true);
    expect(botWaiting.isFull).toBe(false);
    expect(botWaiting.showBotJoinableHint).toBe(false);

    const fullHumans = getRoomJoinActionState({
      ...baseRoom,
      humanCount: 4,
      botCount: 0,
      playerCount: 4,
    });
    expect(fullHumans.hasBots).toBe(false);
    expect(fullHumans.canJoinAsPlayer).toBe(false);
    expect(fullHumans.isFull).toBe(true);
    expect(fullHumans.showBotJoinableHint).toBe(false);
  });

  it('ScoreboardOverlay, MatchEndOverlay, DeathOverlay ve MatchHud botlarda tek standart BOT rozeti ve Ping: BOT gösterir (0 ms yok)', () => {
    const sbMarkup = renderToStaticMarkup(
      createElement(ScoreboardOverlay, {
        visible: true,
        room: {
          code: 'B4M2Q8',
          name: 'Bot Maçı',
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          format: '2v2',
          endCondition: 'kills_25',
          gameMode: 'standard',
          botDifficulty: 'medium',
          status: 'playing',
          hasPassword: false,
          hostId: 'p1',
          maxTeamSize: 2,
          players: [],
          chat: [],
          createdAt: 1000,
        },
        snapshot: {
          serverTimeMs: 1000,
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          status: 'playing',
          scoreRed: 8,
          scoreBlue: 6,
          remainingSeconds: null,
          elapsedSeconds: 50,
          isOvertime: false,
          targetKills: 25,
          targetFlags: null,
          endCondition: 'kills_25',
          gameMode: 'standard',
          players: [
            makeNetPlayer({ id: 'p1', nickname: 'Kaptan', team: 'red', isBot: false, ping: 22 }),
            makeNetPlayer({ id: 'bot_1', nickname: 'Kaya', team: 'blue', isBot: true, ping: 0 }),
          ],
          grenades: [],
        },
        localPlayerId: 'p1',
      })
    );
    expect(sbMarkup).toContain('bot-badge is-compact');
    expect(sbMarkup).toContain('scoreboard-ping-bot">BOT</span>');
    expect(sbMarkup).toContain('22 ms');
    expect(sbMarkup).not.toContain('0 ms');

    const { sorted, mvp } = sortMatchStatsAndPickMvp(
      [
        {
          id: 'bot_1',
          nickname: 'Kaya',
          team: 'red',
          isBot: true,
          kills: 15,
          deaths: 4,
          damageDealt: 1800,
          kdRatio: 3.75,
          ping: 0,
        },
        {
          id: 'p1',
          nickname: 'Kaptan',
          team: 'blue',
          isBot: false,
          kills: 9,
          deaths: 7,
          damageDealt: 1120,
          kdRatio: 1.29,
          ping: 24,
        },
      ],
      'red'
    );
    expect(mvp?.isBot).toBe(true);

    const endMarkup = renderToStaticMarkup(
      createElement(MatchEndOverlay, {
        ended: {
          mapId: 'avm_food_court',
          winnerTeam: 'red',
          isOvertimeWin: false,
          scoreRed: 25,
          scoreBlue: 19,
          durationSeconds: 180,
          format: '2v2',
          endCondition: 'kills_25',
          mvp,
          stats: sorted,
          afkHostTimeoutSeconds: 15,
        },
        localPlayerId: 'p1',
        hostId: 'p1',
        returning: false,
        onReturnToLobby: () => undefined,
        onLeaveRoom: () => undefined,
      })
    );
    expect(endMarkup).toContain('class="bot-badge"');
    expect(endMarkup).toContain('class="bot-badge is-compact"');
    expect(endMarkup).toContain('scoreboard-ping-bot">BOT</span>');
    expect(endMarkup).not.toContain('0 ms');

    const deathBotMarkup = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 4000,
        lastDeath: {
          killerId: 'bot_1',
          killerName: 'Kaya',
          killerTeam: 'blue',
          killerIsBot: true,
          weaponId: 'rifle',
          isHeadshot: true,
        },
        selectedWeaponId: 'rifle',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathBotMarkup).toContain('class="bot-badge"');
    expect(deathBotMarkup).toContain('Kaya');

    const hudBotMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
        }),
        pingMs: 18,
        showPerformanceHud: false,
        killFeed: [
          {
            id: 'kf-bot-1',
            killerId: 'bot_1',
            killerName: 'Kaya',
            killerTeam: 'red',
            killerIsBot: true,
            victimId: 'bot_2',
            victimName: 'Bora',
            victimTeam: 'blue',
            victimIsBot: true,
            weaponId: 'rifle',
            isHeadshot: true,
            timestamp: 1000,
          },
        ],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'p1',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(hudBotMarkup).toContain('bot-badge is-micro');
    expect(hudBotMarkup).toContain('width="48" height="18"');

    const tokensCss = readFileSync(
      new URL('../../styles/tokens.css', import.meta.url),
      'utf8'
    );
    const globalCss = readFileSync(
      new URL('../../styles/global.css', import.meta.url),
      'utf8'
    );
    expect(tokensCss).toContain('--carbon-bot-accent');
    expect(tokensCss).toContain('--carbon-diff-medium-text');
    expect(globalCss).toContain('.bot-badge.is-micro');
    expect(globalCss).toContain('.badge-bot-diff.is-hard');
    expect(globalCss).toContain('.scoreboard-ping-bot');
    expect(globalCss).toContain('.kill-feed-name');
  });
});

describe('v1.1.0 / v1.8.5 Tuş Düzeni (Q İğne / E Boş), AVM Format/Bitiş, Pompalı & Sniper Modu UI & Ana Sayfa Ayarlar Modalı', () => {
  it('CreateLobbyModal oyun modu seçicisini, AVM için pasif 4v4/6v6 formatlarını ve Maç Varyantı + bitiş koşullarını sunar', () => {
    const markup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(markup).toContain('modal-card carbon-modal xl');
    expect(markup).toContain('create-lobby-row-2');
    expect(markup).toContain('create-lobby-map-grid');
    expect(markup).toContain('create-lobby-mode-grid');
    expect(markup).toContain('aria-label="Harita Seçimi"');
    expect(markup).toContain('aria-label="Oyun Modu"');
    expect(markup).toContain('Takımlı Ölüm Maçı');
    expect(markup).toContain('Bayrak Taşıma');
    expect(markup).toContain('Bomba Kurma');
    expect(markup).toContain('Çok yakında');
    expect((markup.match(/is-mode-locked/g) ?? []).length).toBe(1);
    expect(markup).toContain('>Maç Formatı<');
    expect(markup).not.toContain('Maç Formatı (Takım Ölüm Maçı)');
    expect(markup).toContain('>Maç Varyantı<');
    expect(markup).toContain('value="Kaptan - AVM FOOD COURT"');
    expect(markup).toContain('placeholder="Kaptan - AVM FOOD COURT"');
    expect(markup).not.toContain('AVM Kapışma');
    expect(markup).toContain('AVM FOOD COURT');
    expect(markup).toContain('TERK EDİLMİŞ LİMAN');
    expect(markup).toContain('TARİHİ KASABA');
    expect(markup).toContain('KARLI ASKERİ ÜS');
    expect(markup).toContain('SEÇİLİ');
    expect((markup.match(/class="create-lobby-map-card\b/g) ?? []).length).toBe(4);
    expect((markup.match(/is-map-locked/g) ?? []).length).toBe(0);
    expect(markup).toContain('AVM FOOD COURT · 1v1 ve 2v2 için uygun (2–4 oyuncu)');
    expect(markup).toContain('>1v1<');
    expect(markup).toContain('>2v2<');
    expect(markup).toContain('>4v4<');
    expect(markup).toContain('>6v6<');
    expect(markup).not.toContain('>8v8<');
    expect(markup).not.toContain('3v3');
    // 2 kilitli format (4v4/6v6) + 6 kilitli bitiş koşulu (50/75/100 Öldürme, 15/20/30 Dakika)
    expect((markup.match(/is-option-locked/g) ?? []).length).toBe(8);
    expect(markup).toContain(
      '4v4 ve 6v6 Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerlidir.'
    );
    expect(markup).toContain('Standart');
    expect(markup).toContain('Pompalı Modu');
    expect(markup).toContain('Sniper Modu');
    expect(markup).not.toContain('Yıkıcı Mod');
    expect(markup).toContain('create-lobby-end-segmented');
    expect(markup).toContain('10 Öldürme');
    expect(markup).toContain('25 Öldürme');
    expect(markup).toContain('50 Öldürme');
    expect(markup).toContain('75 Öldürme');
    expect(markup).toContain('100 Öldürme');
    expect(markup).toContain('5 Dakika');
    expect(markup).toContain('10 Dakika');
    expect(markup).toContain('15 Dakika');
    expect(markup).toContain('20 Dakika');
    expect(markup).toContain('30 Dakika');
    expect(markup).toContain(
      '1v1 ve 2v2 maçlarda 10–25 öldürme veya 5–10 dakika seçilebilir.'
    );
    expect(markup).toContain('4v4 ve 6v6 maçlarda geçerli');
    expect(markup).not.toContain('3 Dakika');
  });

  it('WeaponCardGrid Pompalı Modunda yalnızca Beretta DT11 seçilebilir, diğer 3 silah kilitli/devre dışı görünür', () => {
    const markup = renderToStaticMarkup(
      createElement(WeaponCardGrid, {
        selectedWeaponId: 'rifle',
        gameMode: 'shotgun_only',
        onSelect: () => undefined,
        showHotkeys: true,
      })
    );
    expect(markup).toContain('weapon-mode-notice');
    expect(markup).toContain('Pompalı Modu (Sadece Pompalı)');
    expect(markup).toContain('Can İğnesi (Q)');
    const lockedMatches = markup.match(/is-mode-locked/g) ?? [];
    expect(lockedMatches.length).toBe(3);
    const kilitliMatches = markup.match(/>Kilitli</g) ?? [];
    expect(kilitliMatches.length).toBe(3);
    // Seçili kart Beretta DT11 olur
    const selectedIdx = markup.indexOf('✓ SEÇİLİ');
    const shotgunIdx = markup.indexOf('weapon-card-name">Beretta DT11');
    expect(selectedIdx).toBeGreaterThan(-1);
    expect(selectedIdx).toBeLessThan(shotgunIdx);
  });

  it('MatchHud ve TabletTouchControls Pompalı Modunda Slot 2 (Tabanca) ve Slot 4 (El Bombası) gizler; yalnızca Pompalı, Bıçak ve Q İğne gösterir', () => {
    const hudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          gameMode: 'shotgun_only',
          weaponId: 'shotgun',
          pendingWeaponId: 'shotgun',
          activeSlot: 'primary',
          grenades: 0,
        }),
        pingMs: 18,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'p1',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(hudMarkup).toContain('[1]');
    expect(hudMarkup).toContain('[3]');
    expect(hudMarkup).not.toContain('[2]');
    expect(hudMarkup).not.toContain('[4]');
    expect(hudMarkup).not.toContain('[4/G]');
    expect(hudMarkup).toContain('>Q</span>');
    expect(hudMarkup).not.toContain('>E</span>');

    const touchMarkup = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        visible: true,
        mode: 'multiplayer',
        gameMode: 'shotgun_only',
        isCrouching: false,
        activeSlot: 'primary',
        grenades: 0,
        hp: 80,
        maxHp: 100,
        healCharges: 1,
        isHealing: false,
        canReload: true,
        isReloading: false,
        onMoveChange: () => undefined,
        onLookDelta: () => undefined,
        onFireChange: () => undefined,
        onAdsChange: () => undefined,
        onJumpChange: () => undefined,
        onToggleCrouch: () => undefined,
        onReload: () => undefined,
        onHeal: () => undefined,
        onSelectSlot: () => undefined,
      })
    );
    expect(touchMarkup).toContain('>Silah<');
    expect(touchMarkup).toContain('>Bıçak<');
    expect(touchMarkup).not.toContain('M1911');
    expect(touchMarkup).not.toContain('💣');
  });

  it('ScoreboardOverlay ve MatchEndOverlay Pompalı Modu odalarında .badge-variant-shotgun rozeti gösterir', () => {
    const sbMarkup = renderToStaticMarkup(
      createElement(ScoreboardOverlay, {
        visible: true,
        room: {
          code: 'DM0001',
          name: 'Pompalı Arena',
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          format: '2v2',
          endCondition: 'kills_25',
          gameMode: 'shotgun_only',
          botDifficulty: 'medium',
          status: 'playing',
          hasPassword: false,
          hostId: 'p1',
          maxTeamSize: 2,
          players: [],
          chat: [],
          createdAt: 1000,
        },
        snapshot: {
          serverTimeMs: 1000,
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          status: 'playing',
          scoreRed: 12,
          scoreBlue: 10,
          remainingSeconds: null,
          elapsedSeconds: 80,
          isOvertime: false,
          targetKills: 25,
          targetFlags: null,
          endCondition: 'kills_25',
          gameMode: 'shotgun_only',
          players: [makeNetPlayer({ id: 'p1', weaponId: 'shotgun' })],
          grenades: [],
        },
        localPlayerId: 'p1',
      })
    );
    expect(sbMarkup).toContain('badge-variant-shotgun');
    expect(sbMarkup).toContain('Pompalı Modu');
    expect(sbMarkup).not.toContain('Yıkıcı Mod');

    const endMarkup = renderToStaticMarkup(
      createElement(MatchEndOverlay, {
        ended: {
          mapId: 'avm_food_court',
          matchMode: 'team_deathmatch',
          winnerTeam: 'red',
          isOvertimeWin: false,
          scoreRed: 25,
          scoreBlue: 19,
          durationSeconds: 180,
          format: '2v2',
          endCondition: 'kills_25',
          gameMode: 'shotgun_only',
          mvp: null,
          stats: [],
          afkHostTimeoutSeconds: 15,
        },
        localPlayerId: 'p1',
        hostId: 'p1',
        returning: false,
        onReturnToLobby: () => undefined,
        onLeaveRoom: () => undefined,
      })
    );
    expect(endMarkup).toContain('badge-variant-shotgun');
    expect(endMarkup).toContain('Pompalı Modu');
    expect(endMarkup).not.toContain('Yıkıcı Mod');
  });

  it('EscSettingsModal mode="home" ile closeOnEscape=true, ortak ayarlar, güncel Q tuş özeti ve Kapat alt çubuğu sunar', () => {
    const homeEl = EscSettingsModal({
      open: true,
      mode: 'home',
      settings: DEFAULT_GAME_SETTINGS,
      onUpdateSettings: () => undefined,
      onResume: () => undefined,
    });
    expect(homeEl.type).toBe(Modal);
    expect((homeEl.props as { variant?: string; closeOnEscape?: boolean }).variant).toBe('carbon');
    expect((homeEl.props as { closeOnEscape?: boolean }).closeOnEscape).toBe(true);

    const markup = renderToStaticMarkup(homeEl);
    expect(markup).toContain('AYARLAR');
    expect(markup).toContain('v1.9.1');
    expect(markup).toContain('Fare / Dokunmatik Hassasiyeti');
    expect(markup).toContain('Ses Düzeyi');
    expect(markup).toContain('Ana Sayfa Müziği');
    expect(markup).toContain('Makai Symphony - Dragon Castle (CC BY-NC 3.0)');
    expect(markup).toContain('Görsel Stil');
    expect(markup.indexOf('Ana Sayfa Müziği')).toBeGreaterThan(markup.indexOf('Ses Düzeyi'));
    expect(markup.indexOf('Görsel Stil')).toBeGreaterThan(markup.indexOf('Ana Sayfa Müziği'));
    expect(markup.indexOf('Görsel Stil')).toBeLessThan(markup.indexOf('Grafik Ölçeği'));
    expect(markup).toContain('Grafik Ölçeği');
    expect(markup).toContain('FPS + Ping Göstergesi');
    expect(markup).toContain('settings-keybinds-summary');
    expect(markup).toContain('Can İğnesi (Tam Dolum · 30 sn)');
    expect(markup).toContain('<kbd>Q</kbd>');
    expect(markup).toContain('Ayarlar otomatik kaydedilir.');
    expect(markup).toContain('>Kapat<');
    expect(markup).not.toContain('Oyuna Dön');
    expect(markup).not.toContain('Lobiye Dön');

    const iconMarkup = renderToStaticMarkup(createElement(SettingsIcon, { size: 14 }));
    expect(iconMarkup).toContain('width="14"');
    expect(iconMarkup).toContain('height="14"');

    const tokensCss = readFileSync(new URL('../../styles/tokens.css', import.meta.url), 'utf8');
    const globalCss = readFileSync(new URL('../../styles/global.css', import.meta.url), 'utf8');
    expect(tokensCss).toContain('--carbon-destructive-bg');
    expect(globalCss).toContain('.badge-destructive-mode');
    expect(globalCss).toContain('.carbon-shell .btn-settings');
    expect(globalCss).toContain('.weapon-card.is-mode-locked');
  });
});

describe('v1.3.2 Yeni Ana Sayfa Menü Tasarımı (2 Katmanlı Navigasyon, 3 Bölgeli OYNA, Holografik Vitrin & Alt Sekmeler)', () => {
  const renderHomeWithProviders = (props: Parameters<typeof HomePage>[0]) =>
    renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(SocketProvider, null, createElement(HomePage, props))
        )
      )
    );

  it('CarbonSceneBg variant="home" için /assets/home-hero-bg.jpg, lobby/room için /avm-hero-bg.webp kullanır', () => {
    const homeBg = renderToStaticMarkup(createElement(CarbonSceneBg, { variant: 'home' }));
    expect(homeBg).toContain('src="/assets/home-hero-bg.jpg"');
    expect(homeBg).not.toContain('<canvas');

    const lobbyBg = renderToStaticMarkup(createElement(CarbonSceneBg, { variant: 'lobby' }));
    expect(lobbyBg).toContain('src="/avm-hero-bg.webp"');

    const roomBg = renderToStaticMarkup(createElement(CarbonSceneBg, { variant: 'room' }));
    expect(roomBg).toContain('src="/avm-hero-bg.webp"');
  });

  it('BrandMark tactical varyantı kırmızı break, beyaz shooter, 18px artı ikonu ve v1.8.5 rozeti çizer', () => {
    const markup = renderToStaticMarkup(
      createElement(BrandMark, { variant: 'tactical' })
    );
    expect(markup).toContain('brand-word-break">break</span>');
    expect(markup).toContain('brand-word-shooter">shooter</span>');
    expect(markup).toContain('brand-crosshair-plus');
    expect(markup).toContain('width="18"');
    expect(markup).toContain('height="18"');
    expect(markup).toContain('v1.9.1');
  });

  it('PixelOperatorAvatar 44×44 crispEdges ve RankChevronGlyph çelik rütbe şeridini çizer', () => {
    const avatarMarkup = renderToStaticMarkup(createElement(PixelOperatorAvatar, { size: 44 }));
    expect(avatarMarkup).toContain('width="44"');
    expect(avatarMarkup).toContain('height="44"');
    expect(avatarMarkup).toContain('shape-rendering="crispEdges"');

    const rankMarkup = renderToStaticMarkup(createElement(RankChevronGlyph));
    expect(rankMarkup).toContain('rank-chevron-glyph');
  });

  it('HomeHeroWeaponCard 3 silahı normalize barlarla gösterir, Kwc M11 Uzi yazımını korur ve /sn içermez', () => {
    expect(HOME_WEAPON_BAR_STATS).toEqual({
      shotgun: { damage: 95, fireRate: 35, range: 54 },
      rifle: { damage: 76, fireRate: 74, range: 92 },
      smg: { damage: 64, fireRate: 94, range: 58 },
      sniper: { damage: 100, fireRate: 22, range: 100 },
    });

    const smgMarkup = renderToStaticMarkup(
      createElement(HomeHeroWeaponCard, {
        weaponId: 'smg',
        onClick: () => undefined,
      })
    );
    expect(smgMarkup).toContain('home-holo-weapon-card');
    expect(smgMarkup).toContain('Kwc M11 Uzi');
    expect(smgMarkup).not.toContain('KWC');
    expect(smgMarkup).toContain('Hasar');
    expect(smgMarkup).toContain('Atış Hızı');
    expect(smgMarkup).toContain('Menzil');
    expect(smgMarkup).toContain('width:64%');
    expect(smgMarkup).toContain('width:94%');
    expect(smgMarkup).toContain('width:58%');
    expect(smgMarkup).toContain('Silahları Değiştir →');
    expect(smgMarkup).not.toContain('/sn');
  });

  it('HomePage OYNA sekmesi 2 katmanlı navigasyon, 3 bölgeli Türkçe taktik yerleşim ve sade BOTLARLA OYNA kartını sunar', () => {
    const markup = renderHomeWithProviders({
      nickname: 'Kaptan',
      preferredWeapon: 'smg',
      onNicknameChange: () => undefined,
      onWeaponChange: () => undefined,
      onNavigateRoom: () => undefined,
      onNavigatePoligon: () => undefined,
    });

    // Arka plan & canlı WebGL olmaması
    expect(markup).toContain('src="/assets/home-hero-bg.jpg"');
    expect(markup).not.toContain('<canvas');

    // 2 katmanlı üst navigasyon (9 öğe, soldan sağa tam sıra)
    expect(markup).toContain('home-topbar');
    expect(markup).toContain('home-topbar-left');
    expect(markup).toContain('home-brand-tagline');
    expect(markup).toContain('Piksel-Art Temalı Online FPS Oyunu');
    expect(markup).toContain('Tarayıcı Tabanlı, İndirme Yok');
    const taglineHtml =
      markup.match(/<span[^>]*class="home-brand-tagline"[^>]*>([\s\S]*?)<\/span><\/div>/)?.[1] ?? '';
    expect(taglineHtml.replace(/<[^>]+>/g, '')).toBe(
      '| Piksel-Art Temalı Online FPS Oyunu | Tarayıcı Tabanlı, İndirme Yok |'
    );
    expect(markup).toContain('home-subnav');
    expect(markup).toContain('v1.9.1');
    expect(markup).toContain('NASIL OYNANIR');

    const subnavHtml = markup.match(/<nav[^>]*class="home-subnav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
    const expectedNavLabels = [
      'OYNA',
      'LOBİLER',
      'SİLAHLAR',
      'OPERATÖRLER',
      'OYUN MODLARI',
      'HARİTALAR',
      'POLİGON',
      'SIRALAMA',
      'AYARLAR',
    ];
    let prevNavIdx = -1;
    for (const label of expectedNavLabels) {
      const idx = subnavHtml.indexOf(label);
      expect(idx).toBeGreaterThan(prevNavIdx);
      prevNavIdx = idx;
    }
    expect(subnavHtml).not.toContain('ANTRENMAN');
    expect(subnavHtml).not.toContain('MAĞAZA');
    expect(subnavHtml).toContain('home-subnav-item--blue');
    expect(subnavHtml).toContain('home-subnav-item--yellow');
    expect((subnavHtml.match(/nav-soon-badge/g) ?? []).length).toBe(1);
    expect(subnavHtml).toContain('Yakında');

    // Sol + orta + sağ bölge Türkçe metinler ve sadeleştirilmiş BOTLARLA OYNA kartı
    expect(markup).toContain('OYUNCU KİMLİĞİ');
    expect(markup).toContain('2–16 KARAKTER · KAYDEDİLDİ');
    expect(markup).toContain('HIZLI MAÇ');
    expect(markup).toContain('HEMEN OYNA');
    expect(markup).toContain('BOTLARLA OYNA');
    expect(markup).toContain('bot-match-subhint');
    expect(markup).toContain('Harita, mod ve zorluk seçerek botlarla hemen oyna');
    expect(markup).toContain('btn-bot-match-steel');
    expect(markup).toContain('BOT MAÇI BAŞLAT');
    expect(markup).toContain('ÖZEL LOBİLER / LOBİ KODU');
    expect(markup).toContain('LOBİ KODU GİR:');
    expect(markup).toContain('LOBİ OLUŞTUR');
    expect(markup).not.toContain('home-col-bot');
    const homeColLeftHtml =
      markup.match(/<div class="home-col-left">([\s\S]*?)<\/div><div class="home-col-mid">/)?.[1] ??
      '';
    expect(homeColLeftHtml).toContain('custom-lobby-tile');
    expect(homeColLeftHtml).toContain('bot-match-tile');
    expect(homeColLeftHtml.indexOf('bot-match-tile')).toBeGreaterThan(
      homeColLeftHtml.indexOf('custom-lobby-tile')
    );
    expect(markup).not.toContain('POLİGON ANTRENMAN');
    expect(markup).toContain('AÇIK LOBİLER');
    expect(markup).toContain('TÜMÜ');
    expect(markup).toContain('BEKLEYEN');
    expect(markup).toContain('ŞİFRESİZ');

    // Holografik silah vitrini ve Kwc M11 Uzi koruması
    expect(markup).toContain('home-holo-weapon-card');
    expect(markup).toContain('Kwc M11 Uzi');
    expect(markup).not.toContain('KWC');

    // Hızlı Maç formatsız doğrudan katılım; bot inline seçicileri ana sayfadan kaldırılmış
    expect(markup).not.toContain('aria-label="Hızlı Maç Formatı"');
    expect(markup).toContain('Müsait herhangi bir açık lobiye anında gir');
    expect(markup).not.toContain('aria-label="Bot Maçı Oyun Modu"');
    expect(markup).not.toContain('aria-label="Bot Maçı Haritası"');
    expect(markup).not.toContain('aria-label="Bot Maçı Formatı"');
    expect(markup).not.toContain('aria-label="Bot Maçı Varyantı"');
    expect(markup).not.toContain('aria-label="Bot Zorluğu"');
    expect(markup).not.toContain('tactical-mode-grid');
    expect(markup).not.toContain('tactical-map-grid');
    expect(markup).not.toContain('QUICK MATCH');
    expect(markup).not.toContain('PLAY WITH BOTS');
    expect(markup).not.toContain('OPEN ROOMS');
    expect(markup).not.toContain('CREATE LOBBY');
  });

  it('CreateBotMatchModal normal lobi penceresiyle aynı karbon tasarımda harita, oyun modu, format, varyant, bot zorluğu ve bitiş koşullarını sunar', () => {
    const markup = renderToStaticMarkup(
      createElement(CreateBotMatchModal, {
        open: true,
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );

    expect(markup).toContain('modal-card carbon-modal xl');
    expect(markup).toContain('Bot Maçı Oluştur');
    expect(markup).toContain('İptal');
    expect(markup).toContain('Bot Maçı Başlat');
    expect(markup).toContain('create-lobby-form');
    expect(markup).toContain('create-lobby-row-2');
    expect(markup).toContain('create-lobby-map-grid');
    expect(markup).toContain('create-lobby-mode-grid');
    expect(markup).not.toContain('Lobi Adı');
    expect(markup).not.toContain('Lobi Şifresi');

    // Harita Seçimi
    expect(markup).toContain('aria-label="Harita Seçimi"');
    expect(markup).toContain('AVM FOOD COURT');
    expect(markup).toContain('TERK EDİLMİŞ LİMAN');
    expect(markup).toContain('TARİHİ KASABA');
    expect(markup).toContain('KARLI ASKERİ ÜS');
    expect(markup).toContain('SEÇİLİ');
    expect((markup.match(/class="create-lobby-map-card\b/g) ?? []).length).toBe(4);
    expect((markup.match(/is-map-locked/g) ?? []).length).toBe(0);
    expect(markup).toContain('AVM FOOD COURT · 1v1 ve 2v2 için uygun (2–4 oyuncu)');
    expect(MAP_CATALOG).toHaveLength(4);
    expect(MAP_CHOICES).toHaveLength(4);
    expect(MAP_CHOICES.some((m) => m.id === DEFAULT_MAP_ID && m.available)).toBe(true);
    expect(MAP_CHOICES.some((m) => m.id === 'abandoned_port' && m.available)).toBe(true);
    expect(MAP_CHOICES.some((m) => m.id === 'desert' && m.available)).toBe(true);
    expect(MAP_CHOICES.some((m) => m.id === 'snow_base' && m.available)).toBe(true);
    expect(MAP_CHOICES.find((m) => m.id === DEFAULT_MAP_ID)?.formats).toEqual(
      MAP_CATALOG[0].formats
    );
    expect(MAP_CHOICES.filter((m) => !m.available)).toHaveLength(0);

    // Oyun Modu
    expect(markup).toContain('aria-label="Oyun Modu"');
    expect(markup).toContain('Takımlı Ölüm Maçı');
    expect(markup).toContain('Bayrak Taşıma');
    expect(markup).toContain('Bomba Kurma');
    expect(markup).toContain('Çok yakında');
    expect((markup.match(/is-mode-locked/g) ?? []).length).toBe(1);

    // Maç Formatı ve Maç Varyantı
    expect(markup).toContain('>Maç Formatı<');
    expect(markup).toContain('>1v1<');
    expect(markup).toContain('>2v2<');
    expect(markup).toContain('>4v4<');
    expect(markup).toContain('>6v6<');
    expect(markup).not.toContain('>8v8<');
    expect(markup).not.toContain('3v3');
    expect((markup.match(/is-option-locked/g) ?? []).length).toBe(8);
    expect(markup).toContain(
      '4v4 ve 6v6 Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerlidir.'
    );
    expect(markup).toContain('>Maç Varyantı<');
    expect(markup).toContain('Standart');
    expect(markup).toContain('Pompalı Modu');
    expect(markup).toContain('Sniper Modu');
    expect(markup).not.toContain('Yıkıcı Mod');

    // Bot Zorluğu
    expect(markup).toContain('>Bot Zorluğu<');
    expect(markup).toContain('aria-label="Bot Zorluğu"');
    expect(markup).toContain('>Kolay<');
    expect(markup).toContain('>Orta<');
    expect(markup).toContain('>Zor<');

    // Maç Bitiş Koşulu
    expect(markup).toContain('>Maç Bitiş Koşulu<');
    expect(markup).toContain('create-lobby-end-segmented');
    expect(markup).toContain('10 Öldürme');
    expect(markup).toContain('25 Öldürme');
    expect(markup).toContain('50 Öldürme');
    expect(markup).toContain('75 Öldürme');
    expect(markup).toContain('100 Öldürme');
    expect(markup).toContain('5 Dakika');
    expect(markup).toContain('10 Dakika');
    expect(markup).toContain('15 Dakika');
    expect(markup).toContain('20 Dakika');
    expect(markup).toContain('30 Dakika');
    expect(markup).toContain(
      '1v1 ve 2v2 maçlarda 10–25 öldürme veya 5–10 dakika seçilebilir.'
    );
    expect(markup).toContain('Süre bazlı maçlarda eşitlik olursa Son Vuruş başlar.');
  });

  it('HomePage SİLAHLAR, LOBİLER, OPERATÖRLER, OYUN MODLARI, HARİTALAR ve SIRALAMA alt sekmelerini doğru render eder', () => {
    const baseProps = {
      nickname: 'Kaptan',
      preferredWeapon: 'rifle' as const,
      onNicknameChange: () => undefined,
      onWeaponChange: () => undefined,
      onNavigateRoom: () => undefined,
      onNavigatePoligon: () => undefined,
    };

    const weaponsMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'weapons' });
    expect(weaponsMarkup).toContain('BİRİNCİL SİLAH SEÇİMİ');
    expect(weaponsMarkup).toContain('SABİT YAN EKİPMANLAR');
    expect(weaponsMarkup).toContain('Tisaş M1911');
    expect(weaponsMarkup).toContain('Kafa 16 · Üst 12 · Alt 10 · 7/28');
    expect(weaponsMarkup).not.toContain('7/21');
    expect(weaponsMarkup).toContain('Taktik Bıçak');
    expect(weaponsMarkup).toContain('El Bombası');
    expect(weaponsMarkup).toContain('50 Tam Hasar · 8 m Menzil · Her doğuşta 1 adet');
    expect(weaponsMarkup).not.toContain('30 Tam Hasar');
    expect(weaponsMarkup).toContain('Can İğnesi');
    expect(weaponsMarkup).toContain('<kbd>Q</kbd>');
    expect(weaponsMarkup).toContain('home-holo-weapon-card');

    const roomsMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'rooms' });
    expect(roomsMarkup).toContain('home-rooms-browser');
    expect(roomsMarkup).toContain('LOBİ TARAYICISI');
    expect(roomsMarkup).toContain('LOBİ KODU GİR:');

    const operatorsMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'operators' });
    expect(operatorsMarkup).toContain('Kaplan');
    expect(operatorsMarkup).toContain('Tilki');
    expect(operatorsMarkup).toContain('Kurt');
    expect(operatorsMarkup).toContain('Şahin');
    expect(operatorsMarkup).toContain('operator-card-portrait');
    expect(operatorsMarkup).toContain('aria-label="Operatör seçimi"');

    const modesMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'modes' });
    expect(modesMarkup).toContain('home-stage--modes');
    expect(modesMarkup).toContain('home-modes-panel');
    expect(modesMarkup).toContain('home-maps-grid');
    expect(modesMarkup).toContain('home-col-hero');
    expect(modesMarkup).toContain('MOD REHBERİ');
    expect(modesMarkup).toContain('OYUN MODLARI');
    expect(modesMarkup).toContain('AKTİF MOD');
    expect(modesMarkup).toContain('Takımlı Ölüm Maçı');
    expect(modesMarkup).toContain('>1v1<');
    expect(modesMarkup).toContain('>2v2<');
    expect(modesMarkup).toContain('>4v4<');
    expect(modesMarkup).toContain('>6v6<');
    expect(modesMarkup).not.toContain('>8v8<');
    expect(modesMarkup).not.toContain('is-format-upcoming');
    expect(modesMarkup).toContain(
      'AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs: 4v4 ve 6v6'
    );
    expect(modesMarkup).toContain('Kırmızı vs Mavi · Hedefe ilk ulaşan takım kazanır');
    expect(modesMarkup).toContain(
      '1v1/2v2: 10/25 Öldürme, 5/10 dk · 4v4/6v6: 50/75/100 Öldürme, 10/15/20/30 dk'
    );
    expect(modesMarkup).toContain('Standart, Pompalı Modu ve Sniper Modu');
    expect(modesMarkup).toContain('home-mode-cover--ctf');
    expect(modesMarkup).toContain('Lobi Oluştur');
    expect(modesMarkup).toContain('Bot Maçı Başlat');
    expect(modesMarkup).not.toContain('Hemen Oyna');
    expect(modesMarkup).not.toContain('Poligonda Dene');
    expect(modesMarkup).not.toContain('Bot Maçı Kur');
    expect((modesMarkup.match(/home-map-card--soon/g) ?? []).length).toBe(1);
    expect(modesMarkup).toContain('Çok yakında');
    expect(modesMarkup).toContain('Bayrak Taşıma');
    expect(modesMarkup).toContain(
      '3 Bayrak · 15 dk veya 5 Bayrak · 20 dk · Süre sonunda eşitlikte Altın Bayrak'
    );
    expect(modesMarkup).toContain('Bomba Kurma');
    expect(modesMarkup).toContain('Bomba noktasını kur veya süre dolmadan imha et.');
    expect(modesMarkup).toContain(
      'Bomba Kurma modu sonraki güncellemelerde oynanabilir olacak.'
    );

    const mapsMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'maps' });
    expect(mapsMarkup).toContain('home-stage--maps');
    expect(mapsMarkup).toContain('home-maps-panel');
    expect(mapsMarkup).toContain('home-maps-grid');
    expect(mapsMarkup).toContain('home-col-hero');
    expect(mapsMarkup).toContain('HARİTALAR');
    expect(mapsMarkup).toContain('AVM FOOD COURT');
    expect(mapsMarkup).toContain('TERK EDİLMİŞ LİMAN');
    expect(mapsMarkup).toContain('TARİHİ KASABA');
    expect(mapsMarkup).toContain('KARLI ASKERİ ÜS');
    expect(mapsMarkup).not.toContain('ÇÖL KARAKOLU');
    expect(mapsMarkup).toContain('AKTİF HARİTA');
    expect(mapsMarkup).toContain('/avm-hero-bg.webp');
    expect(mapsMarkup).toContain('/port-hero-bg.webp');
    expect(mapsMarkup).toContain('/desert-hero-bg.webp');
    expect(mapsMarkup).toContain('/snow-base-hero-bg.webp');
    expect(mapsMarkup).toContain('1v1 ve 2v2 için uygun (2–4 oyuncu)');
    expect(mapsMarkup).toContain('4v4 ve 6v6 için uygun (8–12 oyuncu)');
    expect(mapsMarkup).not.toContain('>8v8<');
    expect(mapsMarkup).not.toContain('Hemen Oyna');
    expect(mapsMarkup).not.toContain('Poligonda Dene');
    expect(mapsMarkup).not.toContain('Bot Maçı Kur');
    expect((mapsMarkup.match(/<span>Lobi Oluştur<\/span>/g) ?? []).length).toBe(4);
    expect((mapsMarkup.match(/<span>Bot Maçı Başlat<\/span>/g) ?? []).length).toBe(4);
    expect((mapsMarkup.match(/home-map-card--soon/g) ?? []).length).toBe(0);

    const leaderboardMarkup = renderHomeWithProviders({ ...baseProps, initialTab: 'leaderboard' });
    expect(leaderboardMarkup).toContain('home-stage--soon');
    expect(leaderboardMarkup).toContain('YAKINDA');
    expect(leaderboardMarkup).toContain('SIRALAMA');
    expect(leaderboardMarkup).toContain('Küresel liderlik tablosu');
    expect(leaderboardMarkup).toContain('OYNA Sekmesine Dön');

    const tokensCss = readFileSync(new URL('../../styles/tokens.css', import.meta.url), 'utf8');
    const globalCss = readFileSync(new URL('../../styles/global.css', import.meta.url), 'utf8');
    expect(tokensCss).toContain('--carbon-subnav-bg');
    expect(tokensCss).toContain('--carbon-neon-red-border');
    expect(tokensCss).toContain('--carbon-steel-bg');
    expect(tokensCss).toContain('--carbon-holo-bg');
    expect(globalCss).toContain('.home-topbar');
    expect(globalCss).toContain('.home-topbar-left');
    expect(globalCss).toContain('.home-brand-tagline');
    expect(globalCss).toContain('@media (max-width: 1180px)');
    expect(globalCss).toContain('.home-subnav');
    expect(globalCss).toContain('.home-stage');
    expect(globalCss).toContain('.bot-match-subhint');
    expect(globalCss).toContain('.create-lobby-map-card.is-map-locked');
    expect(globalCss).not.toContain('.tactical-mode-grid');
    expect(globalCss).not.toContain('.tactical-map-grid');
    expect(globalCss).not.toContain('.bot-mode-note');
    expect(globalCss).not.toContain('.home-col-bot');
    expect(globalCss).toMatch(
      /\.home-stage:not\(\.home-stage--subview\)\s*>\s*\.home-col-hero\s*\{[^}]*min-height:\s*0;/s
    );
    expect(globalCss).toContain('.home-holo-weapon-card');
    expect(globalCss).toContain('text-transform: none;');

    // Geniş ekran (1920x1080+) yerleşim regresyonu: .home-stage tam genişlik yayılmalı
    // ve tüm alt sekmeler ana sayfa sol+orta menü genişliğine (--home-menu-width) sabitlenmeli
    const homeStageBlock = globalCss.match(/\.home-stage\s*\{[^}]*\}/)?.[0] ?? '';
    expect(homeStageBlock).toContain('max-width: none;');
    expect(homeStageBlock).not.toContain('max-width: 1400px');
    expect(homeStageBlock).toContain('--home-left-col: 324px;');
    expect(homeStageBlock).toContain('--home-mid-col: 415px;');
    expect(homeStageBlock).toContain('--home-col-gap: 18px;');
    expect(homeStageBlock).toContain(
      '--home-menu-width: calc(var(--home-left-col) + var(--home-col-gap) + var(--home-mid-col));'
    );
    expect(globalCss).toMatch(
      /\.home-stage--subview,\s*\.home-stage--rooms,\s*\.home-stage--operators,\s*\.home-stage--modes,\s*\.home-stage--maps,\s*\.home-stage--soon\s*\{\s*grid-template-columns:\s*minmax\(0,\s*var\(--home-menu-width\)\)\s*minmax\(260px,\s*1fr\);/
    );
    expect(globalCss).toContain('.create-lobby-form .segmented.create-lobby-format-segmented');
    expect(globalCss).toContain('.create-lobby-form .segmented.create-lobby-end-segmented');
    expect(globalCss).toContain('.tactical-choice-grid--4');
    expect(globalCss).toContain('grid-template-columns: repeat(4, minmax(0, 1fr));');
    expect(globalCss).toContain('grid-template-columns: repeat(5, minmax(0, 1fr));');
    expect(globalCss).toContain('grid-template-columns: repeat(3, minmax(0, 1fr));');
    expect(globalCss).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(globalCss).toContain('@media (min-width: 1680px)');
    expect(globalCss).toContain('--home-left-col: clamp(340px, 19.5vw, 410px);');
    expect(globalCss).toContain('--home-mid-col: clamp(435px, 25vw, 525px);');
    expect(globalCss).toContain('--home-left-col: 298px;');
    expect(globalCss).toContain('--home-mid-col: 382px;');

    // WaitingLobbyView BİTİŞ seçicisinin 3 sütunlu (3x3) ızgara kullandığını doğrula
    const lobbyMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(WaitingLobbyView, {
              room: {
                code: 'LB0001',
                name: 'Test Lobi',
                mapId: 'avm_food_court',
                matchMode: 'team_deathmatch',
                format: '2v2',
                endCondition: 'kills_25',
                gameMode: 'standard',
                botDifficulty: 'medium',
                status: 'waiting',
                hasPassword: false,
                hostId: 'p1',
                maxTeamSize: 2,
                players: [
                  {
                    id: 'p1',
                    nickname: 'Kaptan',
                    role: 'red',
                    weaponId: 'rifle',
                    operatorId: 'kaplan',
                    isHost: true,
                    isBot: false,
                    ping: 20,
                    joinedAt: 1000,
                  },
                ],
                chat: [],
                createdAt: 1000,
              },
              playerId: 'p1',
              preferredWeapon: 'rifle',
              preferredOperator: 'kaplan',
              onWeaponChange: () => undefined,
              onOperatorChange: () => undefined,
              onLeave: () => undefined,
            })
          )
        )
      )
    );
    expect(lobbyMarkup).toContain(
      'class="tactical-choice-grid tactical-choice-grid--4" role="radiogroup" aria-label="Maç Formatı"'
    );
    expect(lobbyMarkup).toContain(
      'class="tactical-choice-grid tactical-choice-grid--5 lobby-end-choice-grid" role="radiogroup" aria-label="Maç Bitiş Koşulu"'
    );
    for (const condId of MATCH_END_CONDITIONS.filter(
      (id) => MATCH_END_CONFIG[id].mode !== 'flags'
    )) {
      expect(lobbyMarkup).toContain(MATCH_END_CONFIG[condId].shortLabel);
    }
    expect((lobbyMarkup.match(/is-format-locked/g) ?? []).length).toBe(8);
    expect(lobbyMarkup).toContain('50–100 Öld ve 15–30 dk yalnızca 4v4/6v6 için');

    // WaitingLobbyView sağ sütun harita, oyun modları, maç varyantı ve üst çubuk müzik düğmesi
    const lobbyMusicBtnIdx = lobbyMarkup.indexOf('class="home-music-btn"');
    const lobbyMuteBtnIdx = lobbyMarkup.indexOf('class="home-mute-btn"');
    expect(lobbyMusicBtnIdx).toBeGreaterThan(-1);
    expect(lobbyMuteBtnIdx).toBeGreaterThan(lobbyMusicBtnIdx);
    expect(lobbyMarkup).toContain('aria-label="Ana sayfa müziğini kapat"');
    expect(lobbyMarkup).toContain(
      'title="Ana sayfa müziğini kapat — Makai Symphony - Dragon Castle"'
    );

    expect(lobbyMarkup).toContain('>OYUN HARİTALARI<');
    expect(lobbyMarkup).toContain('aria-label="Oyun Haritaları"');
    expect(lobbyMarkup).toContain('AVM FOOD COURT');
    expect(lobbyMarkup).toContain('TERK EDİLMİŞ LİMAN');
    expect(lobbyMarkup).toContain('TARİHİ KASABA');
    expect(lobbyMarkup).toContain('KARLI ASKERİ ÜS');
    expect(lobbyMarkup).toContain('lobby-map-selected-badge">SEÇİLİ</span>');
    expect(lobbyMarkup).toContain('lobby-map-format-chip">1v1</span>');
    expect(lobbyMarkup).toContain('lobby-map-format-chip">2v2</span>');
    expect(lobbyMarkup).toContain('lobby-map-format-chip">4v4</span>');
    expect(lobbyMarkup).toContain('lobby-map-format-chip">6v6</span>');
    expect(lobbyMarkup).not.toContain('lobby-map-format-chip">8v8</span>');
    expect(lobbyMarkup).not.toContain('>8v8<');
    expect((lobbyMarkup.match(/lobby-map-card is-map-locked/g) ?? []).length).toBe(0);

    expect(lobbyMarkup).toContain('>OYUN MODLARI<');
    expect(lobbyMarkup).toContain('aria-label="Oyun Modları"');
    expect(lobbyMarkup).toContain('Takımlı Ölüm Maçı');
    expect(lobbyMarkup).toContain('Bayrak Taşıma');
    expect(lobbyMarkup).toContain('Bomba Kurma');
    expect((lobbyMarkup.match(/lobby-playable-mode-btn is-mode-locked/g) ?? []).length).toBe(1);
    expect((lobbyMarkup.match(/lobby-soon-badge">Çok yakında</g) ?? []).length).toBe(1);

    expect(lobbyMarkup).toContain('>MAÇ VARYANTI<');
    expect(lobbyMarkup).toContain('aria-label="Maç Varyantı"');
    expect(lobbyMarkup).not.toContain('aria-label="Oyun Modu"');

    // Misafir (salt okunur) görünümünde HARİTA, OYUN MODU ve MAÇ VARYANTI kartları
    const guestLobbyMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(WaitingLobbyView, {
              room: {
                code: 'LB0001',
                name: 'Test Lobi',
                mapId: 'avm_food_court',
                matchMode: 'team_deathmatch',
                format: '2v2',
                endCondition: 'kills_25',
                gameMode: 'standard',
                botDifficulty: 'medium',
                status: 'waiting',
                hasPassword: false,
                hostId: 'p1',
                maxTeamSize: 2,
                players: [
                  {
                    id: 'p1',
                    nickname: 'Kaptan',
                    role: 'red',
                    weaponId: 'rifle',
                    operatorId: 'kaplan',
                    isHost: true,
                    isBot: false,
                    ping: 20,
                    joinedAt: 1000,
                  },
                  {
                    id: 'p2',
                    nickname: 'Mert',
                    role: 'blue',
                    weaponId: 'smg',
                    operatorId: 'tilki',
                    isHost: false,
                    isBot: false,
                    ping: 24,
                    joinedAt: 1005,
                  },
                ],
                chat: [],
                createdAt: 1000,
              },
              playerId: 'p2',
              preferredWeapon: 'smg',
              preferredOperator: 'tilki',
              onWeaponChange: () => undefined,
              onOperatorChange: () => undefined,
              onLeave: () => undefined,
            })
          )
        )
      )
    );
    expect(guestLobbyMarkup).toContain('lobby-readonly-grid');
    expect(guestLobbyMarkup).toContain('>HARİTA<');
    expect(guestLobbyMarkup).toContain('AVM FOOD COURT');
    expect(guestLobbyMarkup).toContain('>OYUN MODU<');
    expect(guestLobbyMarkup).toContain('Takımlı Ölüm Maçı');
    expect(guestLobbyMarkup).toContain('>MAÇ VARYANTI<');
    expect(guestLobbyMarkup).toContain('Standart');
    expect(guestLobbyMarkup).toContain('>FORMAT<');
    expect(guestLobbyMarkup).toContain('>BİTİŞ<');
    expect(guestLobbyMarkup).toContain('>BOT ZORLUĞU<');
  });
});

describe('Ana Sayfa Hızlı Maç Butonu Efekti ve MP3 Tema Müziği', () => {
  it('AudioEngine ana sayfa müziğini /audio/menu-theme.mp3 akışıyla oynatır; autoplay reddi, unlock, fade-in/out, ses/mute, görünürlük, SSR ve dispose temizliğini doğru yürütür', async () => {
    vi.useFakeTimers();

    expect(MENU_MUSIC_SRC).toBe('/audio/menu-theme.mp3');
    expect(MENU_MUSIC_TARGET_GAIN).toBe(0.05);

    // Eski Web Audio synth ana sayfa müziği kodunun tamamen kaldırıldığını doğrula
    const audioSource = readFileSync(
      new URL('../AudioEngine.ts', import.meta.url),
      'utf8'
    );
    expect(audioSource).not.toContain('MENU_LEAD_NOTES');
    expect(audioSource).not.toContain('MENU_BASS_WALK_HZ');
    expect(audioSource).not.toContain('MENU_CHORD_STABS');
    expect(audioSource).not.toContain('scheduleMusicFilteredTone');
    expect(audioSource).not.toContain('scheduleMenuKick');
    expect(audioSource).not.toContain('scheduleMenuSnare');
    expect(audioSource).not.toContain('scheduleMenuHiHat');
    expect(audioSource).not.toContain('triggerMenuMusicStep');

    // SSR / Node ortamında Audio tanımlı değilken hata fırlatmamalı
    vi.stubGlobal('Audio', undefined);
    try {
      const ssrAudio = new AudioEngine();
      expect(() => {
        ssrAudio.setMenuMusicActive(true);
        ssrAudio.unlock();
        ssrAudio.setVolume(80, false);
        ssrAudio.setMenuMusicEnabled(false);
        ssrAudio.dispose();
      }).not.toThrow();
      expect(ssrAudio.isMenuMusicPlaying()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }

    type MockHtmlAudio = {
      src: string;
      loop: boolean;
      preload: string;
      volume: number;
      paused: boolean;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    };

    const createdAudios: MockHtmlAudio[] = [];
    let nextPlayShouldReject = true;

    const AudioCtor = vi.fn((src?: string) => {
      const instance: MockHtmlAudio = {
        src: src ?? '',
        loop: false,
        preload: 'none',
        volume: 1,
        paused: true,
        play: vi.fn(() => {
          if (nextPlayShouldReject) {
            return Promise.reject(new Error('NotAllowedError'));
          }
          instance.paused = false;
          return Promise.resolve();
        }),
        pause: vi.fn(() => {
          instance.paused = true;
        }),
      };
      createdAudios.push(instance);
      return instance;
    });

    const docListeners = new Map<string, Set<() => void>>();
    let visibilityState: DocumentVisibilityState = 'visible';
    const mockDocument = {
      get visibilityState() {
        return visibilityState;
      },
      addEventListener: vi.fn((type: string, cb: () => void) => {
        if (!docListeners.has(type)) docListeners.set(type, new Set());
        docListeners.get(type)!.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: () => void) => {
        docListeners.get(type)?.delete(cb);
      }),
    };

    vi.stubGlobal('Audio', AudioCtor);
    vi.stubGlobal('document', mockDocument);

    try {
      const audio = new AudioEngine();

      // Autoplay reddi: hata fırlatmadan bekleme durumuna geçer
      audio.setMenuMusicActive(true);
      await Promise.resolve();
      expect(audio.isMenuMusicActive()).toBe(true);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      expect(AudioCtor).toHaveBeenCalledTimes(1);
      expect(AudioCtor).toHaveBeenCalledWith(MENU_MUSIC_SRC);

      const htmlAudio = createdAudios[0];
      expect(htmlAudio.src).toBe('/audio/menu-theme.mp3');
      expect(htmlAudio.loop).toBe(true);
      expect(htmlAudio.preload).toBe('auto');
      expect(htmlAudio.play).toHaveBeenCalledTimes(1);
      expect(htmlAudio.volume).toBe(0);

      // İlk kullanıcı jesti: unlock() sonrası müzik başlar ve ~600 ms fade-in ile hedef sese çıkar
      nextPlayShouldReject = false;
      audio.unlock();
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(true);
      expect(htmlAudio.play).toHaveBeenCalledTimes(2);

      vi.advanceTimersByTime(620);
      expect(htmlAudio.volume).toBeCloseTo(0.7 * MENU_MUSIC_TARGET_GAIN, 4);

      // Ses düzeyi ve mute senkronu
      audio.setVolume(100, false);
      expect(htmlAudio.volume).toBeCloseTo(MENU_MUSIC_TARGET_GAIN, 4);

      audio.setVolume(50, false);
      expect(htmlAudio.volume).toBeCloseTo(0.5 * MENU_MUSIC_TARGET_GAIN, 4);

      audio.setVolume(50, true);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      vi.advanceTimersByTime(340);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(1);
      expect(htmlAudio.volume).toBe(0);

      audio.setVolume(0, false);
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(false);

      audio.setVolume(70, false);
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(true);
      vi.advanceTimersByTime(620);
      expect(htmlAudio.volume).toBeCloseTo(0.7 * MENU_MUSIC_TARGET_GAIN, 4);

      // Fade-out sırasında tekrar açılırsa zamanlayıcı iptal edilir, pause edilmeden geri yükselir
      const pauseCountBeforeCancel = htmlAudio.pause.mock.calls.length;
      audio.setMenuMusicEnabled(false);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      vi.advanceTimersByTime(120);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeCancel);
      expect(htmlAudio.volume).toBeLessThan(0.7 * MENU_MUSIC_TARGET_GAIN);

      audio.setMenuMusicEnabled(true);
      expect(audio.isMenuMusicPlaying()).toBe(true);
      vi.advanceTimersByTime(620);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeCancel);
      expect(htmlAudio.volume).toBeCloseTo(0.7 * MENU_MUSIC_TARGET_GAIN, 4);

      // Tam kapatma: fade-out bitiminde pause() çağrılır
      audio.setMenuMusicEnabled(false);
      expect(audio.isMenuMusicEnabled()).toBe(false);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      vi.advanceTimersByTime(340);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeCancel + 1);
      expect(htmlAudio.volume).toBe(0);

      audio.setMenuMusicEnabled(true);
      await Promise.resolve();
      expect(audio.isMenuMusicEnabled()).toBe(true);
      expect(audio.isMenuMusicPlaying()).toBe(true);
      vi.advanceTimersByTime(620);

      // Sekme gizlenince fade-out ile duraklatılır, görünür olunca devam eder
      const pauseCountBeforeHide = htmlAudio.pause.mock.calls.length;
      visibilityState = 'hidden';
      for (const cb of docListeners.get('visibilitychange') ?? []) cb();
      expect(audio.isMenuMusicPlaying()).toBe(false);
      vi.advanceTimersByTime(340);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeHide + 1);

      visibilityState = 'visible';
      for (const cb of docListeners.get('visibilitychange') ?? []) cb();
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(true);
      vi.advanceTimersByTime(620);

      // Ana sayfadan çıkıldığında (Poligon/Oda) duraklatılır ve visibilitychange dinleyicisi temizlenir
      const pauseCountBeforeLeave = htmlAudio.pause.mock.calls.length;
      audio.setMenuMusicActive(false);
      expect(audio.isMenuMusicActive()).toBe(false);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      vi.advanceTimersByTime(340);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeLeave + 1);
      expect(mockDocument.removeEventListener).toHaveBeenCalledWith(
        'visibilitychange',
        expect.any(Function)
      );

      // Tekrar açıp dispose() ile anında durdurma, fade iptali ve dinleyici temizliği
      audio.setMenuMusicActive(true);
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(true);
      const pauseCountBeforeDispose = htmlAudio.pause.mock.calls.length;
      const removeListenerCountBeforeDispose = mockDocument.removeEventListener.mock.calls.length;

      audio.dispose();
      expect(audio.isMenuMusicActive()).toBe(false);
      expect(audio.isMenuMusicPlaying()).toBe(false);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeDispose + 1);
      expect(htmlAudio.volume).toBe(0);
      expect(mockDocument.removeEventListener).toHaveBeenCalledTimes(
        removeListenerCountBeforeDispose + 1
      );
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('AudioEngine.startMenuMusic eski play() denemesi geç çözülünce yeni denemeyi susturmaz; müzik kapatıldıysa duraklatır', async () => {
    vi.useFakeTimers();

    type MockHtmlAudio = {
      src: string;
      loop: boolean;
      preload: string;
      volume: number;
      paused: boolean;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    };

    const resolvers: Array<() => void> = [];
    const createdAudios: MockHtmlAudio[] = [];

    const AudioCtor = vi.fn((src?: string) => {
      const instance: MockHtmlAudio = {
        src: src ?? '',
        loop: false,
        preload: 'none',
        volume: 1,
        paused: true,
        play: vi.fn(() => {
          instance.paused = false;
          return new Promise<void>((resolve) => {
            resolvers.push(resolve);
          });
        }),
        pause: vi.fn(() => {
          instance.paused = true;
        }),
      };
      createdAudios.push(instance);
      return instance;
    });

    const mockDocument = {
      visibilityState: 'visible' as DocumentVisibilityState,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    vi.stubGlobal('Audio', AudioCtor);
    vi.stubGlobal('document', mockDocument);

    try {
      const audio = new AudioEngine();

      // 1. deneme tamponlarken kullanıcı tıklamasıyla unlock() yeni denemeyi başlatır
      audio.setMenuMusicActive(true);
      audio.unlock();

      expect(createdAudios).toHaveLength(1);
      const htmlAudio = createdAudios[0];
      expect(htmlAudio.play).toHaveBeenCalledTimes(2);
      expect(resolvers).toHaveLength(2);

      // 2. deneme başarıyla başlar, ardından 1. (eski) deneme geç çözülür -> aynı audio duraklatılmamalı
      resolvers[1]();
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(true);

      resolvers[0]();
      await Promise.resolve();
      expect(htmlAudio.pause).not.toHaveBeenCalled();
      expect(htmlAudio.paused).toBe(false);
      expect(audio.isMenuMusicPlaying()).toBe(true);

      vi.advanceTimersByTime(620);
      expect(htmlAudio.volume).toBeCloseTo(0.7 * MENU_MUSIC_TARGET_GAIN, 4);

      // Yeni bir bekleyen deneme varken müzik kapatılırsa geç çözülen deneme audio.pause() çağırmalı
      audio.setMenuMusicActive(false);
      vi.advanceTimersByTime(340);
      const pauseCountAfterStop = htmlAudio.pause.mock.calls.length;

      audio.setMenuMusicActive(true);
      expect(resolvers).toHaveLength(3);
      audio.setMenuMusicEnabled(false);

      resolvers[2]();
      await Promise.resolve();
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountAfterStop + 1);
      expect(htmlAudio.paused).toBe(true);
      expect(audio.isMenuMusicPlaying()).toBe(false);

      audio.dispose();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('HomePage üst çubuğunda ses butonunun solunda müzik aç/kapa düğmesi, parça atfı ve yaşam döngüsü bağlaması yer alır', () => {
    const musicOnIcon = renderToStaticMarkup(createElement(MusicIcon, { size: 16 }));
    const musicOffIcon = renderToStaticMarkup(createElement(MusicOffIcon, { size: 16 }));
    expect(musicOnIcon).toContain('<svg');
    expect(musicOnIcon).toContain('width="16"');
    expect(musicOffIcon).toContain('<line x1="2" y1="2" x2="22" y2="22"');

    const homeMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(HomePage, {
              nickname: 'Kaptan',
              preferredWeapon: 'rifle',
              onNicknameChange: () => undefined,
              onWeaponChange: () => undefined,
              onNavigateRoom: () => undefined,
              onNavigatePoligon: () => undefined,
            })
          )
        )
      )
    );

    const musicBtnIdx = homeMarkup.indexOf('class="home-music-btn"');
    const muteBtnIdx = homeMarkup.indexOf('class="home-mute-btn"');
    expect(musicBtnIdx).toBeGreaterThan(-1);
    expect(muteBtnIdx).toBeGreaterThan(musicBtnIdx);
    expect(homeMarkup).toContain('aria-pressed="true"');
    expect(homeMarkup).toContain('aria-label="Ana sayfa müziğini kapat"');
    expect(homeMarkup).toContain(
      'title="Ana sayfa müziğini kapat — Makai Symphony - Dragon Castle"'
    );

    const disabledSettingsMarkup = renderToStaticMarkup(
      createElement(EscSettingsModal, {
        open: true,
        mode: 'home',
        settings: { ...DEFAULT_GAME_SETTINGS, menuMusicEnabled: false },
        onUpdateSettings: () => undefined,
        onResume: () => undefined,
      })
    );
    expect(disabledSettingsMarkup).toContain('Ana Sayfa Müziği');
    expect(disabledSettingsMarkup).toContain(
      'Makai Symphony - Dragon Castle (CC BY-NC 3.0)'
    );
    expect(disabledSettingsMarkup).toContain('role="switch"');
    expect(disabledSettingsMarkup).toContain('aria-checked="false"');

    const homeSource = readFileSync(
      new URL('../../pages/HomePage.tsx', import.meta.url),
      'utf8'
    );
    expect(homeSource).not.toContain('setMenuMusicActive');
    expect(homeSource).toContain('onClick={toggleMenuMusic}');

    const appSource = readFileSync(
      new URL('../../App.tsx', import.meta.url),
      'utf8'
    );
    expect(appSource).toContain('shouldPlayMenuMusicForRoute');
    expect(appSource).toContain('matchEnded !== null');
    expect(appSource).toContain('audioEngine.setMenuMusicActive(menuMusicActive)');
    expect(appSource).toContain('audioEngine.setMenuMusicActive(false)');

    const gameViewSource = readFileSync(
      new URL('../../components/GameView.tsx', import.meta.url),
      'utf8'
    );
    expect(gameViewSource).toMatch(
      /if\s*\(\s*isMatchEnded\s*\)\s*\{\s*audioEngine\.setMapAmbience\(null\);/
    );

    const settingsSource = readFileSync(
      new URL('../../context/SettingsContext.tsx', import.meta.url),
      'utf8'
    );
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'click']) {
      expect(settingsSource).toContain(`'${ev}'`);
    }
    expect(settingsSource).toContain('capture: true');

    // Merkezi rota kuralı: anasayfa + bekleme lobisi/oda katılımı + maç sonu skorbordunda aktif; aktif maç (playing/overtime) ve poligonda kapalı
    expect(shouldPlayMenuMusicForRoute({ page: 'home' }, null)).toBe(true);
    expect(shouldPlayMenuMusicForRoute({ page: 'room', code: 'A7K9P2' }, null)).toBe(true);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'A7K9P2', status: 'waiting' }
      )
    ).toBe(true);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'A7K9P2', status: 'playing' }
      )
    ).toBe(false);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'A7K9P2', status: 'overtime' }
      )
    ).toBe(false);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'A7K9P2', status: 'finished' }
      )
    ).toBe(true);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'A7K9P2', status: 'playing' },
        true
      )
    ).toBe(true);
    expect(
      shouldPlayMenuMusicForRoute(
        { page: 'room', code: 'A7K9P2' },
        { code: 'OTHER1', status: 'playing' }
      )
    ).toBe(true);
    expect(shouldPlayMenuMusicForRoute({ page: 'poligon' }, null)).toBe(false);
    expect(shouldPlayMenuMusicForRoute({ page: 'poligon' }, null, true)).toBe(false);

    const lobbySource = readFileSync(
      new URL('../../components/WaitingLobbyView.tsx', import.meta.url),
      'utf8'
    );
    expect(lobbySource).toContain('onClick={toggleMenuMusic}');

    const settingsCtxSource = readFileSync(
      new URL('../../context/SettingsContext.tsx', import.meta.url),
      'utf8'
    );
    expect(settingsCtxSource).toContain('toggleMenuMusic');
    expect(settingsCtxSource).toContain('setMenuMusicEnabled(settings.menuMusicEnabled)');
  });

  it('global.css Hızlı Maç butonu animasyonları yalnızca .quick-match-tile kapsamındadır ve prefers-reduced-motion altında kapatılır', () => {
    const globalCss = readFileSync(
      new URL('../../styles/global.css', import.meta.url),
      'utf8'
    );

    expect(globalCss).toContain('@keyframes bs-quick-match-tile-pulse');
    expect(globalCss).toContain('@keyframes bs-quick-match-btn-pulse');
    expect(globalCss).toContain('@keyframes bs-quick-match-shimmer');
    expect(globalCss).toContain('@keyframes bs-quick-match-chevron-left');
    expect(globalCss).toContain('@keyframes bs-quick-match-chevron-right');
    expect(globalCss).toContain('@keyframes bs-quick-match-text-blink');
    expect(globalCss).toContain('opacity: 0.32;');
    expect(globalCss).toContain('.tactical-card.quick-match-tile:has(.btn-quick-match-hero:disabled)');
    expect(globalCss).toContain('.quick-match-tile .btn-quick-match-hero {');
    expect(globalCss).toContain('.quick-match-tile .btn-quick-match-hero::before {');
    expect(globalCss).toContain('.quick-match-tile .btn-quick-match-hero > * {');
    expect(globalCss).toContain(
      '.quick-match-tile .btn-quick-match-hero:not(:disabled) .btn-quick-match-chevrons:first-child'
    );
    expect(globalCss).toContain(
      '.quick-match-tile .btn-quick-match-hero:not(:disabled) .btn-quick-match-chevrons:last-child'
    );
    expect(globalCss).toContain(
      '.quick-match-tile .btn-quick-match-hero:not(:disabled) .btn-quick-match-main'
    );
    expect(globalCss).toContain('.quick-match-tile .btn-quick-match-hero:disabled');
    expect(globalCss).toContain('.quick-match-tile .btn-quick-match-hero:disabled::before');
    expect(globalCss).toContain(
      '.quick-match-tile .btn-quick-match-hero:disabled .btn-quick-match-main'
    );
    expect(globalCss).toContain('.home-music-btn,');

    // Bekleme lobisindeki .lobby-start-hero bu animasyonlardan etkilenmemeli
    const lobbyHeroBlock = globalCss.match(/\.lobby-start-hero\s*\{[^}]*\}/)?.[0] ?? '';
    expect(lobbyHeroBlock).not.toContain('animation:');

    // prefers-reduced-motion bloğunda Hızlı Maç animasyonlarının tamamı kapatılmış olmalı
    const reducedMotionIdx = globalCss.lastIndexOf('@media (prefers-reduced-motion: reduce)');
    expect(reducedMotionIdx).toBeGreaterThan(-1);
    const reducedMotionBlock = globalCss.slice(reducedMotionIdx);
    expect(reducedMotionBlock).toContain('.tactical-card.quick-match-tile');
    expect(reducedMotionBlock).toContain('.quick-match-tile .btn-quick-match-hero');
    expect(reducedMotionBlock).toContain('.quick-match-tile .btn-quick-match-hero::before');
    expect(reducedMotionBlock).toContain(
      '.quick-match-tile .btn-quick-match-hero .btn-quick-match-chevrons'
    );
    expect(reducedMotionBlock).toContain(
      '.quick-match-tile .btn-quick-match-hero .btn-quick-match-main'
    );
    expect(reducedMotionBlock).toContain('opacity: 1 !important;');
    expect(reducedMotionBlock).toContain('animation: none !important;');
  });
});

describe('v1.4.0 TERK EDİLMİŞ LİMAN (abandoned_port) — 22 Piksel Doku, Statik Sahne, 32 m Çok Katlı Radar & Çoklu Harita UI', () => {
  it('TextureAtlas tüm 22 yeni Liman materyalini NearestFilter/mipmapsız piksel-art olarak üretir ve port_fence_chainlink gerçek şeffaflık uygular', () => {
    const canvasRecords: Array<{
      width: number;
      height: number;
      clearRectCalls: number;
      fillRectCalls: number;
    }> = [];

    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        const rec = { width: 0, height: 0, clearRectCalls: 0, fillRectCalls: 0 };
        canvasRecords.push(rec);
        const ctx = {
          imageSmoothingEnabled: true,
          fillStyle: '',
          clearRect: () => {
            rec.clearRectCalls += 1;
          },
          fillRect: () => {
            rec.fillRectCalls += 1;
          },
        };
        return {
          get width() {
            return rec.width;
          },
          set width(v: number) {
            rec.width = v;
          },
          get height() {
            return rec.height;
          },
          set height(v: number) {
            rec.height = v;
          },
          getContext: () => ctx,
        };
      },
    });

    try {
      const atlas = new TextureAtlas();
      expect(PORT_MAP_MATERIAL_IDS).toHaveLength(22);

      let fenceClearCount = 0;
      for (const materialId of PORT_MAP_MATERIAL_IDS) {
        const beforeCount = canvasRecords.length;
        const tex = atlas.getMapTexture(materialId, 'classic');
        const rec = canvasRecords[beforeCount];
        expect(tex.magFilter).toBe(THREE.NearestFilter);
        expect(tex.minFilter).toBe(THREE.NearestFilter);
        expect(tex.generateMipmaps).toBe(false);
        expect(tex.colorSpace).toBe(THREE.SRGBColorSpace);
        expect(rec.fillRectCalls).toBeGreaterThan(0);

        if (materialId === 'port_asphalt_yard') {
          expect(rec.width).toBe(64);
          expect(rec.height).toBe(64);
        } else {
          expect(rec.width).toBe(32);
          expect(rec.height).toBe(32);
        }

        if (materialId === 'port_fence_chainlink') {
          fenceClearCount = rec.clearRectCalls;
        }
      }

      expect(fenceClearCount).toBeGreaterThan(0);
      atlas.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('buildMapScene("abandoned_port") 297 AABB + 10 dekor katmanını <= 32 statik draw call, alfa tel örgü ve gölge kurallarıyla üretir', () => {
    const atlas = makeMockAtlas();
    const avmBuilt = buildMapScene('avm_food_court', atlas, 'classic');
    expect(avmBuilt.meshCount).toBe(14);
    avmBuilt.dispose();

    const portBuilt = buildMapScene('abandoned_port', atlas, 'classic');
    expect(PORT_MAP_COLLIDERS).toHaveLength(297);
    expect(portBuilt.meshCount).toBeLessThanOrEqual(32);
    expect(portBuilt.meshCount).toBe(32);
    expect(portBuilt.group.children).toHaveLength(portBuilt.meshCount);

    const meshNames = new Set<string>();
    let fenceMesh: THREE.Mesh | null = null;

    for (const child of portBuilt.group.children) {
      expect(child).toBeInstanceOf(THREE.Mesh);
      const mesh = child as THREE.Mesh;
      meshNames.add(mesh.name);
      expect(mesh.matrixAutoUpdate).toBe(false);
      expect(mesh.castShadow).toBe(false);

      const pos = mesh.geometry.getAttribute('position');
      expect(pos.count).toBeGreaterThan(0);
      for (let i = 0; i < Math.min(pos.array.length, 300); i += 1) {
        expect(Number.isFinite(pos.array[i])).toBe(true);
      }

      if (mesh.name === 'map_batch_port_fence_chainlink') {
        fenceMesh = mesh;
      }
    }

    expect(fenceMesh).not.toBeNull();
    const fenceMat = fenceMesh!.material as THREE.MeshLambertMaterial;
    expect(fenceMat.alphaTest).toBe(0.5);
    expect(fenceMat.side).toBe(THREE.DoubleSide);

    for (const decorName of [
      'port_decor_sky',
      'port_decor_clouds',
      'port_decor_sea',
      'port_decor_ship',
      'port_decor_skyline',
      'port_decor_vehicles',
      'port_decor_cranes',
      'port_decor_arch',
      'port_decor_glass',
      'port_decor_markings',
    ]) {
      expect(meshNames.has(decorName)).toBe(true);
    }

    portBuilt.dispose();

    // Stilize modda da port_fence_chainlink ve gökyüzü/deniz/bulutlar asla gölge atmaz
    const portStylized = buildMapScene('abandoned_port', atlas, 'stylized');
    expect(portStylized.meshCount).toBe(32);
    const portArch = portStylized.group.children.find((child) => child.name === 'port_decor_arch') as
      | THREE.Mesh
      | undefined;
    expect(portArch).toBeDefined();
    expect(geometryContainsColor(portArch!, 0xd8e8f5)).toBe(false);
    expect(geometryContainsColor(portArch!, 0xc8d8e6)).toBe(false);
    const styFence = portStylized.group.children.find(
      (c) => c.name === 'map_batch_port_fence_chainlink'
    ) as THREE.Mesh | undefined;
    expect(styFence).toBeDefined();
    expect(styFence!.castShadow).toBe(false);
    for (const noShadow of [
      'port_decor_sky',
      'port_decor_clouds',
      'port_decor_sea',
      'port_decor_glass',
      'port_decor_markings',
    ]) {
      const m = portStylized.group.children.find((c) => c.name === noShadow) as
        | THREE.Mesh
        | undefined;
      expect(m).toBeDefined();
      expect(m!.castShadow).toBe(false);
    }
    const portSky = portStylized.group.children.find((c) => c.name === 'port_decor_sky') as
      | THREE.Mesh
      | undefined;
    expect(portSky).toBeDefined();
    expect(portSky!.renderOrder).toBe(-1000);
    const portSkyMat = portSky!.material as THREE.MeshBasicMaterial;
    expect(portSkyMat.depthTest).toBe(false);
    expect(portSkyMat.depthWrite).toBe(false);
    expect(portSkyMat.fog).toBe(false);
    expect(portSkyMat.side).toBe(THREE.BackSide);
    portSky!.geometry.computeBoundingBox();
    expect(portSky!.geometry.boundingBox!.min.x).toBe(-108);
    expect(portSky!.geometry.boundingBox!.max.x).toBe(108);
    expect(portSky!.geometry.boundingBox!.min.y).toBe(-28);
    expect(portSky!.geometry.boundingBox!.max.y).toBe(82);
    portStylized.dispose();
    atlas.dispose();
  });

  it('MinimapRenderer("abandoned_port") 32 m menzil, 60 rampa basamağı, 7 köprü/2F katmanı, doğu deniz şeridi ve centerY kat vurgusu çizer', () => {
    const portDef = getMapDefinition('abandoned_port');
    const renderer = new MinimapRenderer(portDef);
    expect(renderer.getMapId()).toBe('abandoned_port');
    expect(renderer.getRangeMeters()).toBe(32);
    expect(renderer.getRampCount()).toBe(60);
    expect(renderer.getCatwalkCount()).toBe(7);
    expect(PORT_MAP_BOUNDS).toEqual({
      minX: -48,
      maxX: 48,
      minY: 0,
      maxY: 16,
      minZ: -57.5,
      maxZ: 57.5,
    });

    const recordedFills: string[] = [];
    const recordedStrokes: string[] = [];
    const recordedAlphas: number[] = [];
    const dashCalls: number[][] = [];
    let currentFill = '';
    let currentStroke = '';
    let currentAlpha = 1;

    const mockCtx = {
      get fillStyle() {
        return currentFill;
      },
      set fillStyle(v: string) {
        currentFill = v;
        recordedFills.push(v);
      },
      get strokeStyle() {
        return currentStroke;
      },
      set strokeStyle(v: string) {
        currentStroke = v;
        recordedStrokes.push(v);
      },
      lineWidth: 1,
      get globalAlpha() {
        return currentAlpha;
      },
      set globalAlpha(v: number) {
        currentAlpha = v;
        recordedAlphas.push(v);
      },
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      setTransform: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn((d: number[]) => dashCalls.push(d)),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillText: vi.fn(),
    };
    const mockCanvas = {
      clientWidth: 168,
      clientHeight: 168,
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    } as unknown as HTMLCanvasElement;

    // 1. Zemin katı görünümü (centerY = 0): kesikli camgöbeği köprü + amber rampa + doğu deniz şeridi
    renderer.render(mockCanvas, {
      mode: 'multiplayer',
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
    });
    expect(recordedFills).toContain('rgba(30, 64, 94, 0.38)');
    expect(recordedFills).toContain('rgba(212, 164, 56, 0.22)');
    expect(recordedFills).toContain('rgba(56, 189, 248, 0.16)');
    expect(recordedStrokes).toContain('rgba(125, 211, 252, 0.72)');
    expect(dashCalls.some((d) => d.length === 2)).toBe(true);

    // 2. Yüksek köprü / 2. kat görünümü (centerY = 3.30 m): zemin 0.62 opaklık + parlak #7DD3FC köprü kenarı
    recordedFills.length = 0;
    recordedStrokes.length = 0;
    recordedAlphas.length = 0;
    renderer.render(mockCanvas, {
      mode: 'multiplayer',
      centerX: 0,
      centerY: 3.3,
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
    });
    expect(recordedAlphas).toContain(0.62);
    expect(recordedFills).toContain('rgba(56, 189, 248, 0.30)');
    expect(recordedStrokes).toContain('#7DD3FC');
  });

  it('CarbonSceneBg haritaya göre /port-hero-bg.webp ↔ /avm-hero-bg.webp geçişi yapar ve kapak görseli <= 240 KB hazırdır', () => {
    const portLobbyBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'lobby', mapId: 'abandoned_port' })
    );
    expect(portLobbyBg).toContain('src="/port-hero-bg.webp"');

    const portRoomBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'room', mapId: 'abandoned_port' })
    );
    expect(portRoomBg).toContain('src="/port-hero-bg.webp"');

    const avmLobbyBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'lobby', mapId: 'avm_food_court' })
    );
    expect(avmLobbyBg).toContain('src="/avm-hero-bg.webp"');

    const homeBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'home', mapId: 'abandoned_port' })
    );
    expect(homeBg).toContain('src="/assets/home-hero-bg.jpg"');

    const webpStat = statSync(
      new URL('../../../public/port-hero-bg.webp', import.meta.url)
    );
    expect(webpStat.size).toBeGreaterThan(20_000);
    expect(webpStat.size).toBeLessThanOrEqual(240 * 1024);
  });

  it('CreateLobbyModal, CreateBotMatchModal ve WaitingLobbyView TERK EDİLMİŞ LİMAN (4v4/6v6, is-dense) için doğru format ve metinleri sunar', () => {
    const portCreateMarkup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        initialMapId: 'abandoned_port',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(portCreateMarkup).toContain('value="Kaptan - TERK EDİLMİŞ LİMAN"');
    expect(portCreateMarkup).toContain('TERK EDİLMİŞ LİMAN · 4v4 ve 6v6 için uygun (8–12 oyuncu)');
    expect(portCreateMarkup).toContain('6v6 · Toplam 12 oyuncu (Kırmızı vs Mavi)');
    expect(portCreateMarkup).not.toContain('>8v8<');
    // 2 kilitli format (1v1/2v2) + 3 kilitli bitiş koşulu (10/25 Öldürme, 5 Dakika)
    expect((portCreateMarkup.match(/is-option-locked/g) ?? []).length).toBe(5);
    expect(portCreateMarkup).toContain('30 Dakika');
    expect(portCreateMarkup).toContain('1v1 ve 2v2 AVM Food Court haritasında geçerlidir.');
    expect(portCreateMarkup).toContain(
      '4v4 ve 6v6 maçlarda 50–100 öldürme veya 10–30 dakika seçilebilir.'
    );
    expect(portCreateMarkup).toContain('1v1 ve 2v2 maçlarda geçerli');

    const portBotMarkup = renderToStaticMarkup(
      createElement(CreateBotMatchModal, {
        open: true,
        initialMapId: 'abandoned_port',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(portBotMarkup).toContain('6v6 · Toplam 12 oyuncu (Sen + 11 bot)');
    expect(portBotMarkup).not.toContain('>8v8<');
    expect((portBotMarkup.match(/is-option-locked/g) ?? []).length).toBe(5);
    expect(portBotMarkup).toContain('30 Dakika');
    expect(portBotMarkup).toContain('1v1 ve 2v2 AVM Food Court haritasında geçerlidir.');
    expect(portBotMarkup).toContain(
      '4v4 ve 6v6 maçlarda 50–100 öldürme veya 10–30 dakika seçilebilir.'
    );

    const portLobbyMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(WaitingLobbyView, {
              room: {
                code: 'PT6600',
                name: 'Liman 6v6',
                mapId: 'abandoned_port',
                matchMode: 'team_deathmatch',
                format: '6v6',
                endCondition: 'kills_50',
                gameMode: 'standard',
                botDifficulty: 'medium',
                status: 'waiting',
                hasPassword: false,
                hostId: 'p1',
                maxTeamSize: 6,
                players: [
                  {
                    id: 'p1',
                    nickname: 'Kaptan',
                    role: 'red',
                    weaponId: 'sniper',
                    operatorId: 'sahin',
                    isHost: true,
                    isBot: false,
                    ping: 22,
                    joinedAt: 1000,
                  },
                ],
                chat: [],
                createdAt: 1000,
              },
              playerId: 'p1',
              preferredWeapon: 'sniper',
              preferredOperator: 'sahin',
              onWeaponChange: () => undefined,
              onOperatorChange: () => undefined,
              onLeave: () => undefined,
            })
          )
        )
      )
    );
    expect(portLobbyMarkup).toContain('src="/port-hero-bg.webp"');
    expect(portLobbyMarkup).toContain('open-room-map-badge is-port');
    expect(portLobbyMarkup).toContain('>TERK EDİLMİŞ LİMAN<');
    expect(portLobbyMarkup).not.toContain('>8v8<');
    expect((portLobbyMarkup.match(/lobby-col-team team-(red|blue) is-dense/g) ?? []).length).toBe(2);
    expect((portLobbyMarkup.match(/is-format-locked/g) ?? []).length).toBe(5);
    expect(portLobbyMarkup).toContain('>30 dk<');
    expect(portLobbyMarkup).toContain('1v1, 2v2 yalnızca AVM Food Court için');
    expect(portLobbyMarkup).toContain('10/25 Öld ve 5 dk yalnızca 1v1/2v2 için');

    // GameEngine.ts statik kaynak doğrulaması (AVM_MAP_COLLIDERS yok, port_afternoon + basamak yumuşatması + centerY)
    const engineSource = readFileSync(new URL('../GameEngine.ts', import.meta.url), 'utf8');
    expect(engineSource).not.toContain('AVM_MAP_COLLIDERS');
    expect(engineSource).toContain("atm === 'port_afternoon'");
    expect(engineSource).toContain('0x9fb4c7');
    expect(engineSource).toContain('0xa6bacb');
    expect(engineSource).toContain('1 - Math.exp(-dt * 18)');
    expect(engineSource).toContain('Math.abs(deltaY) <= 0.38');
    expect(engineSource).toContain('frame.centerY =');

    const mapRegPort = MAP_REGISTRY.abandoned_port;
    expect(mapRegPort.cameraFarMeters).toBe(280);
    expect(mapRegPort.radarRangeMeters).toBe(32);
    expect(mapRegPort.defaultFormat).toBe('6v6');
    expect(mapRegPort.defaultEndCondition).toBe('kills_50');
  });

  it('v1.4.0 Hızlı Maç mid-match snapshot desteği ve El Bombası 50 hasar / 8 m menzil güncellemeleri tüm katmanlarda tutarlıdır', () => {
    // 1. MatchHud Poligon El Bombası düğmesi title metni
    const poligonHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({ mode: 'poligon', grenades: 1 }),
        pingMs: null,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(poligonHudMarkup).toContain(
      'title="Patlayıcı — El Bombası (Her doğuşta 1 adet, 50 Tam Hasar, 8 m Menzil)"'
    );
    expect(poligonHudMarkup).not.toContain('30 Tam Hasar');

    // 2. MinimapRenderer bomba patlama dalgası GRENADE_CONFIG.blastRadiusMeters (8.0 m) kullanır
    const minimapSource = readFileSync(new URL('../MinimapRenderer.ts', import.meta.url), 'utf8');
    expect(minimapSource).toContain(
      'const GRENADE_END_RADIUS_METERS = GRENADE_CONFIG.blastRadiusMeters;'
    );
    expect(minimapSource).not.toContain('const GRENADE_END_RADIUS_METERS = 5.0;');
    const peakPing = computeGrenadePingVisual(1199);
    expect(peakPing.active).toBe(true);
    expect(peakPing.radiusMeters).toBeGreaterThan(7.95);
    expect(peakPing.radiusMeters).toBeLessThanOrEqual(8.0);

    // 3. SocketContext quickMatch mid-match snapshot işleme akışı (joinRoom ile birebir uyumlu)
    const socketCtxSource = readFileSync(
      new URL('../../context/SocketContext.tsx', import.meta.url),
      'utf8'
    );
    const quickMatchBlockMatch = socketCtxSource.match(
      /const quickMatch = useCallback\([\s\S]*?\n  \);/
    );
    expect(quickMatchBlockMatch).not.toBeNull();
    const quickMatchBlock = quickMatchBlockMatch![0];
    expect(quickMatchBlock).toContain("socket.emit('room:quick_match', payload, done)");
    expect(quickMatchBlock).toContain('snapshot?: MatchSnapshot');
    expect(quickMatchBlock).toContain('latestSnapshotRef.current = res.data.snapshot');
    expect(quickMatchBlock).toContain('applyRoomState(res.data.room)');
    expect(quickMatchBlock).toContain('sub.onSnapshot?.(res.data.snapshot)');
    expect(socketCtxSource).toMatch(
      /quickMatch:\s*\(\s*payload:\s*QuickMatchPayload\s*\)\s*=>\s*Promise<AckResponse<\{\s*room:\s*RoomState;\s*playerId:\s*string;\s*snapshot\?:\s*MatchSnapshot\s*\}>>/
    );

    // 4. HomePage handleQuickMatch devam eden maç / açık lobi ayrımı
    const homeSource = readFileSync(
      new URL('../../pages/HomePage.tsx', import.meta.url),
      'utf8'
    );
    expect(homeSource).toContain("res.data.room.status === 'playing' || res.data.room.status === 'overtime'");
    expect(homeSource).toContain("'Devam eden maça katıldın!'");
    expect(homeSource).toContain("'Uygun açık lobiye katıldın!'");
  });

  it('v1.4.0 audioMode ayarı varsayılan realistic olur, classic geri dönüşünü doğrular ve EscSettingsModal içinde görünür', () => {
    expect(DEFAULT_GAME_SETTINGS.audioMode).toBe('realistic');
    expect(clampGameSettings({ volume: 60 }).audioMode).toBe('realistic');
    expect(clampGameSettings({ audioMode: 'classic' }).audioMode).toBe('classic');
    expect(clampGameSettings({ audioMode: 'realistic' }).audioMode).toBe('realistic');
    expect(
      clampGameSettings({ audioMode: 'invalid' as unknown as 'realistic' }).audioMode
    ).toBe('realistic');

    const homeSettingsMarkup = renderToStaticMarkup(
      createElement(EscSettingsModal, {
        open: true,
        mode: 'home',
        settings: DEFAULT_GAME_SETTINGS,
        onUpdateSettings: () => undefined,
        onResume: () => undefined,
      })
    );
    expect(homeSettingsMarkup).toContain('Ses Sistemi');
    expect(homeSettingsMarkup).toContain('Gerçekçi');
    expect(homeSettingsMarkup).toContain('Piksel');
    expect(homeSettingsMarkup).not.toContain('Gerçekçi (CC0)');
    expect(homeSettingsMarkup).not.toContain('Klasik Sentez');
    expect(homeSettingsMarkup).toContain(
      'Gerçekçi: CC0 kayıtlar, 3D yön ve zemin akustiği · Piksel: Retro sentez ses motoru'
    );

    const classicEscMarkup = renderToStaticMarkup(
      createElement(EscSettingsModal, {
        open: true,
        mode: 'multiplayer',
        settings: { ...DEFAULT_GAME_SETTINGS, audioMode: 'classic' },
        onUpdateSettings: () => undefined,
        onResume: () => undefined,
      })
    );
    expect(classicEscMarkup).toContain('aria-label="Ses Sistemi"');
    expect(classicEscMarkup).toContain('Piksel');
    expect(classicEscMarkup).not.toContain('Klasik Sentez');

    const settingsCtxSource = readFileSync(
      new URL('../../context/SettingsContext.tsx', import.meta.url),
      'utf8'
    );
    expect(settingsCtxSource).toContain('setAudioMode(settings.audioMode)');
  });

  it('v1.4.0 resolveSurfaceMaterial ve resolveColliderSurface AVM fayans, Liman asfalt ve metal rampa/köprü/konteyner yüzeylerini doğru çözer', () => {
    const avmMap = getMapDefinition('avm_food_court');
    const portMap = getMapDefinition('abandoned_port');

    // AVM zemin ve fayans malzemeleri
    expect(resolveSurfaceMaterial(0, 0, -21, avmMap)).toBe('tile');
    expect(resolveColliderSurface('mall_floor_tile')).toBe('tile');
    expect(resolveColliderSurface('cover_counter_tile')).toBe('tile');
    expect(resolveColliderSurface('fountain_stone')).toBe('tile');

    // Liman asfalt zemin
    expect(resolveSurfaceMaterial(0, 0, -45, portMap)).toBe('asphalt');
    expect(resolveColliderSurface('port_asphalt_yard')).toBe('asphalt');
    expect(resolveColliderSurface('port_concrete_wall')).toBe('asphalt');

    // Liman metal rampa, üst geçit (catwalk) ve konteyner
    expect(resolveSurfaceMaterial(0, 0.6, -29.5, portMap)).toBe('metal');
    expect(resolveSurfaceMaterial(0, 3.3, -15, portMap)).toBe('metal');
    expect(resolveSurfaceMaterial(-40, 5.2, -40.7, portMap)).toBe('metal');

    expect(resolveColliderSurface('port_catwalk_grate')).toBe('metal');
    expect(resolveColliderSurface('port_ramp_tread')).toBe('metal');
    expect(resolveColliderSurface('port_container_rust')).toBe('metal');
    expect(resolveColliderSurface('port_container_blue')).toBe('metal');
    expect(resolveColliderSurface('port_container_olive')).toBe('metal');
    expect(resolveColliderSurface('port_container_mustard')).toBe('metal');
    expect(resolveColliderSurface('port_crane_yellow')).toBe('metal');
    expect(resolveColliderSurface('port_hangar_metal')).toBe('metal');
    expect(resolveColliderSurface('port_railing_steel')).toBe('metal');
    expect(resolveColliderSurface('port_barrel_cluster')).toBe('metal');
    expect(resolveColliderSurface('port_forklift_body')).toBe('metal');
    expect(resolveColliderSurface('port_truck_trailer')).toBe('metal');
    expect(resolveColliderSurface('port_truck_cab')).toBe('metal');

    // Duvar / konteyner çarpma yüzeyi çözümlemesi
    expect(resolveImpactSurface({ x: -40, y: 2.0, z: -40.0 }, portMap)).toBe('metal');
    expect(resolveImpactSurface({ x: 0, y: 0.0, z: -45 }, portMap)).toBe('asphalt');
  });

  it('v1.4.0 AudioEngine realistic <-> classic geçişi, 3D PannerNode + mesafe lowpass, yedek sentez, ses havuzu ve ortam döngüsünü doğru yönetir', async () => {
    expect(ALL_SFX_KEYS).toHaveLength(42);
    expect(MAX_WORLD_VOICES).toBe(18);
    expect(computeDistanceLowpassHz(2, 3.5, 58)).toBeCloseTo(19500, 0);
    expect(computeDistanceLowpassHz(58, 3.5, 58)).toBeCloseTo(1900, 0);
    expect(computeDistanceLowpassHz(25, 3.5, 58)).toBeLessThan(12000);
    expect(computeDistanceLowpassHz(25, 3.5, 58)).toBeGreaterThan(2200);

    type MockParam = {
      value: number;
      setValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
      setTargetAtTime: ReturnType<typeof vi.fn>;
    };
    const makeParam = (initial = 0): MockParam => {
      const p: MockParam = {
        value: initial,
        setValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        exponentialRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        setTargetAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
      };
      return p;
    };

    type MockBufferSource = {
      buffer: { key?: string; duration?: number } | null;
      loop: boolean;
      playbackRate: { value: number };
      onended: (() => void) | null;
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    };
    type MockPanner = {
      panningModel: PanningModelType;
      distanceModel: DistanceModelType;
      refDistance: number;
      maxDistance: number;
      rolloffFactor: number;
      positionX: MockParam;
      positionY: MockParam;
      positionZ: MockParam;
      connect: ReturnType<typeof vi.fn>;
    };
    type MockFilter = {
      type: BiquadFilterType;
      frequency: MockParam;
      Q: { value: number };
      connect: ReturnType<typeof vi.fn>;
    };

    const bufferSources: MockBufferSource[] = [];
    const panners: MockPanner[] = [];
    const filters: MockFilter[] = [];
    const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
    const listener = {
      positionX: makeParam(),
      positionY: makeParam(),
      positionZ: makeParam(),
      forwardX: makeParam(),
      forwardY: makeParam(),
      forwardZ: makeParam(),
      upX: makeParam(),
      upY: makeParam(),
      upZ: makeParam(),
    };

    let decodedCounter = 0;
    const urlByArrayBuffer = new WeakMap<ArrayBuffer, string>();

    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('target-break.m4a')) {
        return { ok: false, status: 404 };
      }
      const ab = new ArrayBuffer(8);
      urlByArrayBuffer.set(ab, url);
      return {
        ok: true,
        arrayBuffer: async () => ab,
      };
    });

    const createBufferSource = vi.fn(() => {
      const node: MockBufferSource = {
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        onended: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      bufferSources.push(node);
      return node;
    });
    const createPanner = vi.fn(() => {
      const node: MockPanner = {
        panningModel: 'equalpower',
        distanceModel: 'inverse',
        refDistance: 1,
        maxDistance: 10000,
        rolloffFactor: 1,
        positionX: makeParam(),
        positionY: makeParam(),
        positionZ: makeParam(),
        connect: vi.fn(),
      };
      panners.push(node);
      return node;
    });
    const createBiquadFilter = vi.fn(() => {
      const node: MockFilter = {
        type: 'lowpass',
        frequency: makeParam(350),
        Q: { value: 1 },
        connect: vi.fn(),
      };
      filters.push(node);
      return node;
    });
    const createOscillator = vi.fn(() => {
      const node = {
        type: 'sine' as OscillatorType,
        frequency: makeParam(440),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(node);
      return node;
    });
    const createGain = vi.fn(() => ({
      gain: makeParam(1),
      connect: vi.fn(),
    }));
    const createDynamicsCompressor = vi.fn(() => ({
      threshold: makeParam(-24),
      knee: makeParam(30),
      ratio: makeParam(12),
      attack: makeParam(0.003),
      release: makeParam(0.25),
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));
    const decodeAudioData = vi.fn(async (ab: ArrayBuffer) => {
      decodedCounter += 1;
      const url = urlByArrayBuffer.get(ab) ?? '';
      const key = url.replace(SFX_BASE_PATH, '').replace('.m4a', '');
      return { key, duration: 0.6, id: decodedCounter } as unknown as AudioBuffer;
    });
    const audioContextCtor = vi.fn(() => ({
      state: 'running',
      currentTime: 2.0,
      sampleRate: 44100,
      destination: {},
      listener,
      resume: vi.fn(),
      close: vi.fn(),
      createGain,
      createDynamicsCompressor,
      createPanner,
      createBiquadFilter,
      createOscillator,
      createBufferSource,
      createBuffer: vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      })),
      decodeAudioData,
    }));

    const docListeners = new Map<string, Set<() => void>>();
    let visibilityState: DocumentVisibilityState = 'visible';
    const mockDocument = {
      get visibilityState() {
        return visibilityState;
      },
      addEventListener: vi.fn((type: string, cb: () => void) => {
        if (!docListeners.has(type)) docListeners.set(type, new Set());
        docListeners.get(type)!.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: () => void) => {
        docListeners.get(type)?.delete(cb);
      }),
    };

    vi.stubGlobal('window', { AudioContext: audioContextCtor });
    vi.stubGlobal('document', mockDocument);
    vi.stubGlobal('fetch', fetchMock);

    try {
      // 1. Klasik modda unlock() hiçbir ağ isteği başlatmaz
      const classicOnly = new AudioEngine();
      classicOnly.setAudioMode('classic');
      classicOnly.unlock();
      expect(fetchMock).not.toHaveBeenCalled();
      classicOnly.dispose();

      // 2. Realistic modda tamponlar henüz hazır değilken otomatik klasik senteze düşer
      const audio = new AudioEngine();
      expect(audio.getAudioMode()).toBe('realistic');

      // İlk çağrı sırasında fetch henüz tamamlanmadığından prosedürel sentez devreye girer
      audio.playShot('rifle', 1.0);
      expect(oscillators.length).toBeGreaterThan(0);

      // Arka planda başlayan 42 dosyalık ön yüklemenin tamamlanmasını bekle (1 dosya 404 olsa da diğer 41 yüklenir)
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(fetchMock).toHaveBeenCalledTimes(42);
      expect(audio.hasBuffer('shot-rifle')).toBe(true);
      expect(audio.hasBuffer('ambience-port')).toBe(true);
      expect(audio.hasBuffer('target-break')).toBe(false);

      // 3. Dinleyici güncellemesi ve 3D PannerNode + mesafe lowpass filtresi
      bufferSources.length = 0;
      panners.length = 0;
      filters.length = 0;
      oscillators.length = 0;

      audio.updateListener(
        { x: 0, y: 1.62, z: 0 },
        { x: 0, y: 0, z: -1 },
        { x: 0, y: 1, z: 0 }
      );
      expect(listener.positionY.value).toBeCloseTo(1.62, 4);
      expect(listener.forwardZ.value).toBe(-1);

      audio.playShot('rifle', 0.8, {
        position: { x: 24, y: 1.6, z: 0 },
        maxDistance: 58,
      });
      expect(oscillators).toHaveLength(0);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('shot-rifle');
      expect(panners).toHaveLength(1);
      expect(panners[0].panningModel).toBe('HRTF');
      expect(panners[0].distanceModel).toBe('inverse');
      expect(panners[0].positionX.value).toBe(24);
      expect(filters).toHaveLength(1);
      expect(filters[0].type).toBe('lowpass');
      expect(filters[0].frequency.value).toBeLessThan(12000);
      expect(filters[0].frequency.value).toBeGreaterThan(2000);

      // 4. Metal / beton duvar darbesi seçimi
      bufferSources.length = 0;
      audio.playWallImpact(8, {
        position: { x: 8, y: 1.5, z: 0 },
        surface: 'metal',
      });
      expect(bufferSources[0].buffer?.key).toBe('wall-impact-metal');

      bufferSources.length = 0;
      audio.playWallImpact(8, {
        position: { x: 8, y: 1.5, z: 0 },
        surface: 'asphalt',
      });
      expect(bufferSources[0].buffer?.key).toBe('wall-impact-concrete');

      // 5. crouch her iki modda da 0 ses üretir
      bufferSources.length = 0;
      oscillators.length = 0;
      audio.playFootstep('crouch', { surface: 'asphalt' });
      expect(bufferSources).toHaveLength(0);
      expect(oscillators).toHaveLength(0);

      // 6. Pompalı reload (3 fişek + rack = 4 kaynak) ve cancelReload() anında durdurma
      bufferSources.length = 0;
      audio.playReload('shotgun', 3);
      expect(bufferSources).toHaveLength(4);
      audio.cancelReload();
      for (const src of bufferSources) {
        expect(src.stop).toHaveBeenCalledTimes(1);
      }

      // 7. Dünya ses havuzu üst sınırı (MAX_WORLD_VOICES = 18); yerel atışlar havuzu etkilemez
      bufferSources.length = 0;
      for (let i = 0; i < 24; i += 1) {
        audio.playFootstep('walk', {
          position: { x: 5 + (i % 4), y: 0, z: 0 },
          surface: 'metal',
          maxDistance: 22,
        });
      }
      expect(audio.getActiveWorldVoiceCount()).toBeLessThanOrEqual(MAX_WORLD_VOICES);
      const evictedCount = bufferSources.filter((s) => s.stop.mock.calls.length > 0).length;
      expect(evictedCount).toBeGreaterThanOrEqual(6);

      const voicesBeforeLocal = audio.getActiveWorldVoiceCount();
      audio.playShot('pistol', 1.0);
      expect(audio.getActiveWorldVoiceCount()).toBe(voicesBeforeLocal);

      // 8. Harita ortam sesi yaşam döngüsü (setMapAmbience, classic modda durma, tab gizleme, dispose)
      bufferSources.length = 0;
      audio.setMapAmbience('abandoned_port');
      expect(audio.isMapAmbiencePlaying()).toBe(true);
      const portAmbSrc = bufferSources[bufferSources.length - 1];
      expect(portAmbSrc.loop).toBe(true);
      expect(portAmbSrc.buffer?.key).toBe('ambience-port');

      // Classic moda geçince ortam sesi durur ve efektler eski senteze döner
      oscillators.length = 0;
      audio.setAudioMode('classic');
      expect(audio.isMapAmbiencePlaying()).toBe(false);
      expect(portAmbSrc.stop).toHaveBeenCalledTimes(1);
      audio.playShot('pistol', 1.0);
      expect(oscillators.length).toBeGreaterThan(0);

      // Realistic moda dönünce ortam sesi tekrar başlar
      bufferSources.length = 0;
      audio.setAudioMode('realistic');
      expect(audio.isMapAmbiencePlaying()).toBe(true);
      const resumedAmbSrc = bufferSources[bufferSources.length - 1];
      expect(resumedAmbSrc.buffer?.key).toBe('ambience-port');

      // Sekme gizlenince durur, görünür olunca devam eder
      visibilityState = 'hidden';
      for (const cb of docListeners.get('visibilitychange') ?? []) cb();
      expect(audio.isMapAmbiencePlaying()).toBe(false);
      expect(resumedAmbSrc.stop).toHaveBeenCalledTimes(1);

      visibilityState = 'visible';
      for (const cb of docListeners.get('visibilitychange') ?? []) cb();
      expect(audio.isMapAmbiencePlaying()).toBe(true);

      // null ile durdurma ve dispose temizliği
      audio.setMapAmbience(null);
      expect(audio.isMapAmbiencePlaying()).toBe(false);
      audio.setMapAmbience('avm_food_court');
      expect(audio.isMapAmbiencePlaying()).toBe(true);
      audio.dispose();
      expect(audio.isMapAmbiencePlaying()).toBe(false);
      expect(audio.getActiveWorldVoiceCount()).toBe(0);

      // 9. GameEngine 3D dinleyici, harita ortamı ve uzak ayak sesi entegrasyonu
      const engineSource = readFileSync(
        new URL('../GameEngine.ts', import.meta.url),
        'utf8'
      );
      expect(engineSource).toContain('this.audio.setMapAmbience(this.mapDef.id)');
      expect(engineSource).toContain('this.audio.setMapAmbience(null)');
      expect(engineSource).toContain('this.audio.updateListener(');
      expect(engineSource).toContain('resolveSurfaceMaterial(');
      expect(engineSource).toContain('remoteStepDistances');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('v1.4.0 gerçekçi mod Ton A ateşli silah isabeti (kendi shot-* tamponu, 1.55x, 750 Hz highpass, 35 ms Poligon ayrımı, kafa ayrımı yok), bıçak/bomba yedeği ve klasik mod koruması', async () => {
    type MockParam = {
      value: number;
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
      setTargetAtTime: ReturnType<typeof vi.fn>;
    };
    const makeParam = (initial = 0): MockParam => {
      const p: MockParam = {
        value: initial,
        setValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        linearRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        exponentialRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        setTargetAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
      };
      return p;
    };

    type MockBufferSource = {
      buffer: { key?: string; duration?: number } | null;
      loop: boolean;
      playbackRate: { value: number };
      onended: (() => void) | null;
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    };
    type MockOscillator = {
      type: OscillatorType;
      frequency: MockParam;
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    };
    type MockGain = {
      gain: MockParam;
      connect: ReturnType<typeof vi.fn>;
    };
    type MockFilter = {
      type: BiquadFilterType;
      frequency: MockParam;
      Q: { value: number };
      connect: ReturnType<typeof vi.fn>;
    };
    type MockPanner = {
      panningModel: PanningModelType;
      distanceModel: DistanceModelType;
      refDistance: number;
      maxDistance: number;
      rolloffFactor: number;
      positionX: MockParam;
      positionY: MockParam;
      positionZ: MockParam;
      connect: ReturnType<typeof vi.fn>;
    };

    const bufferSources: MockBufferSource[] = [];
    const oscillators: MockOscillator[] = [];
    const gains: MockGain[] = [];
    const filters: MockFilter[] = [];
    const panners: MockPanner[] = [];
    const urlByArrayBuffer = new WeakMap<ArrayBuffer, string>();
    let mockCurrentTime = 3.0;

    const fetchMock = vi.fn(async (url: string) => {
      const ab = new ArrayBuffer(8);
      urlByArrayBuffer.set(ab, url);
      return {
        ok: true,
        arrayBuffer: async () => ab,
      };
    });

    const audioContextCtor = vi.fn(() => ({
      state: 'running',
      get currentTime() {
        return mockCurrentTime;
      },
      sampleRate: 44100,
      destination: {},
      listener: {
        positionX: makeParam(),
        positionY: makeParam(),
        positionZ: makeParam(),
        forwardX: makeParam(),
        forwardY: makeParam(),
        forwardZ: makeParam(),
        upX: makeParam(),
        upY: makeParam(),
        upZ: makeParam(),
      },
      resume: vi.fn(),
      close: vi.fn(),
      createGain: vi.fn(() => {
        const node: MockGain = { gain: makeParam(1), connect: vi.fn() };
        gains.push(node);
        return node;
      }),
      createDynamicsCompressor: vi.fn(() => ({
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
        connect: vi.fn(),
        disconnect: vi.fn(),
      })),
      createPanner: vi.fn(() => {
        const node: MockPanner = {
          panningModel: 'equalpower',
          distanceModel: 'inverse',
          refDistance: 1,
          maxDistance: 10000,
          rolloffFactor: 1,
          positionX: makeParam(),
          positionY: makeParam(),
          positionZ: makeParam(),
          connect: vi.fn(),
        };
        panners.push(node);
        return node;
      }),
      createBiquadFilter: vi.fn(() => {
        const node: MockFilter = {
          type: 'lowpass',
          frequency: makeParam(350),
          Q: { value: 1 },
          connect: vi.fn(),
        };
        filters.push(node);
        return node;
      }),
      createOscillator: vi.fn(() => {
        const node: MockOscillator = {
          type: 'sine',
          frequency: makeParam(440),
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        oscillators.push(node);
        return node;
      }),
      createBufferSource: vi.fn(() => {
        const node: MockBufferSource = {
          buffer: null,
          loop: false,
          playbackRate: { value: 1 },
          onended: null,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        bufferSources.push(node);
        return node;
      }),
      createBuffer: vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      })),
      decodeAudioData: vi.fn(async (ab: ArrayBuffer) => {
        const url = urlByArrayBuffer.get(ab) ?? '';
        const key = url.replace(SFX_BASE_PATH, '').replace('.m4a', '');
        return { key, duration: 0.4 } as unknown as AudioBuffer;
      }),
    }));

    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vi.stubGlobal('window', { AudioContext: audioContextCtor });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const audio = new AudioEngine();
      audio.unlock();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(audio.hasBuffer('shot-rifle')).toBe(true);
      expect(audio.hasBuffer('shot-shotgun')).toBe(true);
      expect(audio.hasBuffer('shot-smg')).toBe(true);
      expect(audio.hasBuffer('shot-sniper')).toBe(true);
      expect(audio.hasBuffer('shot-pistol')).toBe(true);
      expect(audio.hasBuffer('hit-body')).toBe(true);
      expect(audio.hasBuffer('hit-headshot')).toBe(true);
      expect(audio.hasBuffer('grenade-explode')).toBe(true);

      const resetCaptured = () => {
        bufferSources.length = 0;
        oscillators.length = 0;
        gains.length = 0;
        filters.length = 0;
        panners.length = 0;
      };

      // 1. Her 5 ateşli silah gerçekçi modda kendi shot-${weapon} tamponunu Ton A (1.55x, 750 Hz highpass, Q=0.75)
      //    ve onaylı silah kazancı + 0.26–0.32 sn kuyruk sönümlemesiyle çalar; metalik/sentetik tık YOKTUR.
      const firearmCases = [
        ['rifle', 0.58],
        ['shotgun', 0.62],
        ['smg', 0.76],
        ['sniper', 0.54],
        ['pistol', 0.56],
      ] as const;

      for (const [weaponId, expectedGain] of firearmCases) {
        resetCaptured();
        audio.playHit(false, weaponId, false);
        expect(bufferSources).toHaveLength(1);
        expect(bufferSources[0].buffer?.key).toBe(`shot-${weaponId}`);
        expect(bufferSources[0].playbackRate.value).toBeCloseTo(1.55, 4);
        expect(bufferSources[0].start).toHaveBeenCalledWith(expect.closeTo(3.0, 5));
        expect(bufferSources[0].stop).toHaveBeenCalledWith(expect.closeTo(3.33, 5));

        expect(filters).toHaveLength(1);
        expect(filters[0].type).toBe('highpass');
        expect(filters[0].frequency.setValueAtTime).toHaveBeenCalledWith(
          750,
          expect.closeTo(3.0, 5)
        );
        expect(filters[0].Q.value).toBeCloseTo(0.75, 4);

        expect(gains).toHaveLength(1);
        expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
          1,
          expectedGain,
          expect.closeTo(3.0, 5)
        );
        expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
          2,
          expectedGain,
          expect.closeTo(3.26, 5)
        );
        expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(
          0.001,
          expect.closeTo(3.32, 5)
        );
        expect(oscillators).toHaveLength(0);
      }

      // 2. Kafa ayrımı YOK: isHeadshot true veya false ateşli silahta birebir aynı Ton A sesini çalar
      resetCaptured();
      audio.playHit(false, 'rifle', true);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('shot-rifle');
      expect(bufferSources[0].playbackRate.value).toBeCloseTo(1.55, 4);
      expect(filters).toHaveLength(1);
      expect(filters[0].type).toBe('highpass');
      expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
        1,
        0.58,
        expect.closeTo(3.0, 5)
      );
      expect(oscillators).toHaveLength(0);

      // 3. Öldürme (isKill=true): yalnızca mevcut 2 sinüs kill onay notası (0.26 / 0.28) eklenir
      resetCaptured();
      audio.playHit(true, 'shotgun', true);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('shot-shotgun');
      expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
        1,
        0.62,
        expect.closeTo(3.0, 5)
      );
      expect(oscillators).toHaveLength(2);
      expect(oscillators[0].type).toBe('sine');
      expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
        1046.5,
        expect.closeTo(3.012, 4)
      );
      expect(gains[1].gain.setValueAtTime).toHaveBeenCalledWith(
        0.26,
        expect.closeTo(3.012, 4)
      );
      expect(oscillators[1].type).toBe('sine');
      expect(oscillators[1].frequency.setValueAtTime).toHaveBeenCalledWith(
        1567.98,
        expect.closeTo(3.052, 4)
      );
      expect(gains[2].gain.setValueAtTime).toHaveBeenCalledWith(
        0.28,
        expect.closeTo(3.052, 4)
      );

      // 4. Poligon aynı kare zamanlama ayrımı: yerel playShot hemen ardından playHit ~35 ms gecikmeyle başlar
      mockCurrentTime = 4.0;
      audio.playShot('rifle', 1.0);
      resetCaptured();
      audio.playHit(false, 'rifle', false);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].start).toHaveBeenCalledWith(expect.closeTo(4.035, 5));
      expect(bufferSources[0].stop).toHaveBeenCalledWith(expect.closeTo(4.365, 5));
      expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
        1,
        0.58,
        expect.closeTo(4.035, 5)
      );
      expect(gains[0].gain.setValueAtTime).toHaveBeenNthCalledWith(
        2,
        0.58,
        expect.closeTo(4.295, 5)
      );
      expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(
        0.001,
        expect.closeTo(4.355, 5)
      );

      // Kısmi aralıkta (15 ms sonra) yalnızca kalan 20 ms kadar ötelenir (toplam 35 ms ayrım)
      mockCurrentTime = 4.015;
      resetCaptured();
      audio.playHit(false, 'rifle', true);
      expect(bufferSources[0].start).toHaveBeenCalledWith(expect.closeTo(4.035, 5));

      // Çevrimiçi maçta (>= 35 ms sonra) ekstra 0 ms gecikmeyle anında çalar
      mockCurrentTime = 4.05;
      resetCaptured();
      audio.playHit(false, 'rifle', false);
      expect(bufferSources[0].start).toHaveBeenCalledWith(expect.closeTo(4.05, 5));

      // Uzak oyuncu atışı (spatial.position dolu) yerel atış zamanlayıcısını etkilemez
      mockCurrentTime = 5.0;
      audio.playShot('rifle', 0.8, { position: { x: 10, y: 1.5, z: 0 } });
      resetCaptured();
      audio.playHit(false, 'rifle', false);
      expect(bufferSources[0].start).toHaveBeenCalledWith(expect.closeTo(5.0, 5));

      // 5. Bıçak, el bombası ve tanımsız kaynak isabetleri: kafa ayrımı olmadan tek tip hit-body + kısa kaynak vurgusu
      resetCaptured();
      audio.playHit(false, 'knife', true);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('hit-body');
      expect(oscillators).toHaveLength(1);
      expect(oscillators[0].type).toBe('sawtooth');
      expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
        1450,
        expect.closeTo(5.0, 5)
      );

      resetCaptured();
      audio.playHit(true, 'grenade', false);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('hit-body');
      expect(oscillators).toHaveLength(3);
      expect(oscillators[0].type).toBe('triangle');
      expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
        2100,
        expect.closeTo(5.0, 5)
      );

      resetCaptured();
      audio.playHit(false, undefined, true);
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('hit-body');
      expect(oscillators).toHaveLength(0);

      // 6. Patlama ayarları (spatial: gain 0.98, ref 6.5, max 60, rolloff 1.0; non-spatial: 0.94)
      resetCaptured();
      audio.playGrenadeExplode(12, { position: { x: 12, y: 1, z: 0 } });
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('grenade-explode');
      expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(
        0.98,
        expect.closeTo(5.0, 5)
      );
      expect(panners).toHaveLength(1);
      expect(panners[0].refDistance).toBe(6.5);
      expect(panners[0].maxDistance).toBe(60);
      expect(panners[0].rolloffFactor).toBe(1.0);

      resetCaptured();
      audio.playGrenadeExplode(0);
      expect(bufferSources[0].buffer?.key).toBe('grenade-explode');
      expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(
        0.94,
        expect.closeTo(5.0, 5)
      );

      // 7. Klasik Sentez modu bozulmadan korunur (kafa isabeti 3100/1850 sentez tonlarıyla çalar)
      audio.setAudioMode('classic');
      resetCaptured();
      audio.playHit(false, 'rifle', true);
      expect(bufferSources.some((s) => s.buffer?.key === 'shot-rifle')).toBe(false);
      expect(bufferSources.some((s) => s.buffer?.key === 'hit-headshot')).toBe(false);
      expect(
        oscillators.some((o) =>
          o.frequency.setValueAtTime.mock.calls.some((args) => args[0] === 3100)
        )
      ).toBe(true);
      expect(
        oscillators.some((o) =>
          o.frequency.setValueAtTime.mock.calls.some((args) => args[0] === 1850)
        )
      ).toBe(true);

      audio.dispose();

      // 8. GameEngine Poligon pompalı kafa isabeti öncelik takibi (head > upper > lower) ve sabit hasar korunumu
      const engineSource = readFileSync(
        new URL('../GameEngine.ts', import.meta.url),
        'utf8'
      );
      expect(engineSource).toContain(
        "hitZone === 'head' ||\n          (hitZone === 'upper' && lastHitZone !== 'head') ||\n          !lastHitZone"
      );
      expect(engineSource).toContain(
        'const dmg = weapon.zoneDamage\n          ? calculateWeaponDamage(weapon, bestDist, hitZone)\n          : calculateWeaponDamage(weapon, bestDist);'
      );
      expect(engineSource).toContain('`Kafa · ${pelletsHit} saçma -${totalDamageDealt}`');
      expect(engineSource).toContain('`Son Vuruş: ${pelletsHit} saçma -${totalDamageDealt}`');
      expect(engineSource).toContain('this.poligonLastDamageIsHeadshot = anyHeadshot;');
    } finally {
      randomSpy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('v1.4.0 Terk Edilmiş Liman helikopterle iple iniş sekansı: 3D sahne, pistler, kesintisiz intro müziği, 3D pervane/ip sesleri ve sinematik HUD', async () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(MENU_MUSIC_INTRO_GAIN).toBe(0.12);
    expect(ALL_SFX_KEYS).toContain('heli-rotor');
    expect(ALL_SFX_KEYS).toContain('heli-rope-deploy');
    expect(ALL_SFX_KEYS).toContain('heli-rope-slide');

    // 1. evaluateHeliIntroPose & PORT_HELI_DROP_SLOTS tüm fazlarda tutarlıdır (v1.7.0 12.5 + 6.0 sn)
    expect(PORT_HELI_DROP_SLOTS.red).toHaveLength(8);
    expect(PORT_HELI_DROP_SLOTS.blue).toHaveLength(8);
    const pApproach = evaluateHeliIntroPose('red', 0, 1.0);
    expect(pApproach.phase).toBe('approach');
    expect(pApproach.helicopter.visible).toBe(true);
    expect(pApproach.helicopter.ropeLengthMeters).toBe(0);

    const pRope = evaluateHeliIntroPose('red', 0, 4.1);
    expect(pRope.phase).toBe('rope_deploy');
    expect(pRope.helicopter.ropeProgress01).toBeGreaterThan(0);

    const pStepOut = evaluateHeliIntroPose('red', 0, 5.0);
    expect(pStepOut.phase).toBe('step_out');

    const pDesc = evaluateHeliIntroPose('blue', 3, 8.0);
    expect(pDesc.phase).toBe('descending');
    expect(pDesc.player.descentProgress01).toBeGreaterThan(0);
    expect(pDesc.player.descentProgress01).toBeLessThan(1);

    const pTouch = evaluateHeliIntroPose('red', 0, 12.1);
    expect(pTouch.phase).toBe('touchdown');
    expect(pTouch.player.y).toBe(0);

    const pDone = evaluateHeliIntroPose('red', 0, PORT_HELI_INTRO_CONFIG.exfilEndSec);
    expect(pDone.phase).toBe('done');
    expect(pDone.helicopter.visible).toBe(false);

    // 2. HeliIntroScene: aktif slot halat görünürlüğü, uzaklaşmada gizlenme ve temiz dispose()
    const heliScene = new HeliIntroScene();
    heliScene.update(1.0, 0.016, { red: [0, 1], blue: [0] });
    expect(heliScene.group.visible).toBe(true);
    const ropeRed0 = heliScene.group.getObjectByName('heli_rope_red_0');
    const ropeRed5 = heliScene.group.getObjectByName('heli_rope_red_5');
    expect(ropeRed0?.visible).toBe(false); // yaklaşma fazında halat henüz bırakılmadı
    expect(ropeRed5?.visible).toBe(false);

    heliScene.update(8.0, 0.016, { red: [0, 1], blue: [0] });
    expect(ropeRed0?.visible).toBe(true); // aktif slot 0 halatı görünür
    expect(ropeRed5?.visible).toBe(false); // boş slot 5 halatı gizli

    heliScene.update(PORT_HELI_INTRO_CONFIG.exfilEndSec, 0.016, { red: [0, 1], blue: [0] });
    expect(heliScene.isFinished(PORT_HELI_INTRO_CONFIG.exfilEndSec)).toBe(true);
    expect(heliScene.group.visible).toBe(false);
    heliScene.dispose();

    // 3. ViewmodelController inişte silah gizleme ve 11.8..12.5 sn yukarı çekişi
    const vm = new ViewmodelController();
    vm.setWeapon('rifle');
    vm.setIntroRaiseProgress(0);
    const rifleGroup = vm.root.getObjectByName('weapon_rifle');
    expect(rifleGroup?.visible).toBe(false);
    vm.setIntroRaiseProgress(0.5);
    expect(rifleGroup?.visible).toBe(true);
    vm.setIntroRaiseProgress(null);
    expect(rifleGroup?.visible).toBe(true);
    vm.dispose();

    // 4. Sinematik HUD (introActive = true): crosshair/minimap/can/silah gizli, letterbox + operasyon şeridi açık
    expect(getHeliIntroPhaseSubtitle('approach')).toBe('Helikopter bölgeye yaklaşıyor...');
    expect(getHeliIntroPhaseSubtitle('rope_deploy')).toBe('Halatlar açıldı · İnişe hazırlan!');
    expect(getHeliIntroPhaseSubtitle('step_out')).toBe(
      'Kapıdan dışarı adım atılıyor · Halata tutun!'
    );
    expect(getHeliIntroPhaseSubtitle('descending')).toBe(
      'İple iniş yapılıyor · Fareyle etrafına bakabilirsin'
    );
    expect(getHeliIntroPhaseSubtitle('touchdown')).toBe('Yere inildi · Silah hazırla!');

    const introHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          introActive: true,
          introRemainingMs: 6200,
          introTotalMs: 10000,
          introPhase: 'descending',
          spawnProtected: true,
          spawnProtectionRemainingMs: 3000,
        }),
        pingMs: 24,
        showPerformanceHud: true,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        combatStartBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        minimapVisible: true,
        mapId: 'abandoned_port',
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(introHudMarkup).toContain('hud-layer is-intro');
    expect(introHudMarkup).toContain('hud-intro-letterbox is-top');
    expect(introHudMarkup).toContain('hud-intro-letterbox is-bottom');
    expect(introHudMarkup).toContain('TERK EDİLMİŞ LİMAN · HAVA İNDİRME');
    expect(introHudMarkup).toContain('İple iniş yapılıyor · Fareyle etrafına bakabilirsin');
    expect(introHudMarkup).toContain('>7</span>');
    expect(introHudMarkup).toContain('hud-intro-progress-fill');
    expect(introHudMarkup).not.toContain('data-crosshair-weapon');
    expect(introHudMarkup).not.toContain('hud-pixel-weapon');
    expect(introHudMarkup).not.toContain('hud-vitals-cluster');
    expect(introHudMarkup).not.toContain('hud-minimap-frame');
    expect(introHudMarkup).not.toContain('hud-score-capsule');

    // Son 1 sn'de letterbox opaklığı yumuşakça düşer; iniş sonrası ÇATIŞMA BAŞLADI bildirimi görünür
    const fadeHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          introActive: true,
          introRemainingMs: 400,
          introTotalMs: 10000,
          introPhase: 'touchdown',
        }),
        pingMs: 24,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(fadeHudMarkup).toContain('opacity:0.4');

    const combatStartMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          introActive: false,
          introRemainingMs: 0,
          introTotalMs: 0,
          introPhase: 'done',
        }),
        pingMs: 24,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'local',
        overtimeBannerVisible: false,
        combatStartBannerVisible: true,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(combatStartMarkup).toContain('hud-combat-start-banner');
    expect(combatStartMarkup).toContain('ÇATIŞMA BAŞLADI');
    expect(combatStartMarkup).toContain('data-crosshair-weapon="rifle"');

    // 5. TabletTouchControls introLookOnly = true iken ateş/hareket tuşlarını gizler, bakışı tam ekran tutar
    const tabletIntroMarkup = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        visible: true,
        introLookOnly: true,
        mode: 'multiplayer',
        isCrouching: false,
        activeSlot: 'primary',
        grenades: 1,
        hp: 100,
        maxHp: 100,
        healCharges: 1,
        isHealing: false,
        canReload: false,
        isReloading: false,
        onMoveChange: () => undefined,
        onLookDelta: () => undefined,
        onFireChange: () => undefined,
        onAdsChange: () => undefined,
        onJumpChange: () => undefined,
        onToggleCrouch: () => undefined,
        onReload: () => undefined,
        onHeal: () => undefined,
        onSelectSlot: () => undefined,
      })
    );
    expect(tabletIntroMarkup).toContain('touch-look-zone is-intro-full');
    expect(tabletIntroMarkup).not.toContain('touch-joystick');
    expect(tabletIntroMarkup).not.toContain('touch-action-cluster');
    expect(tabletIntroMarkup).not.toContain('touch-slot-strip');

    // 6. AudioEngine intro müziği sürekliliği (0.05 -> 0.12 kesintisiz geçiş + ~1.3 sn yumuşak fade-out) ve helikopter/ip sesleri
    vi.useFakeTimers();
    const createdAudios: Array<{
      src: string;
      loop: boolean;
      preload: string;
      volume: number;
      paused: boolean;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }> = [];
    const AudioCtor = vi.fn((src?: string) => {
      const inst = {
        src: src ?? '',
        loop: false,
        preload: 'none',
        volume: 0,
        paused: true,
        play: vi.fn(() => {
          inst.paused = false;
          return Promise.resolve();
        }),
        pause: vi.fn(() => {
          inst.paused = true;
        }),
      };
      createdAudios.push(inst);
      return inst;
    });

    const makeParam = (initial = 0) => {
      const p = {
        value: initial,
        setValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        linearRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        exponentialRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        setTargetAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
      };
      return p;
    };
    const heliBufSources: Array<{
      buffer: { key?: string } | null;
      loop: boolean;
      playbackRate: { value: number };
      onended: (() => void) | null;
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    }> = [];
    const heliPanners: Array<{
      refDistance: number;
      maxDistance: number;
      rolloffFactor: number;
      positionX: ReturnType<typeof makeParam>;
      positionY: ReturnType<typeof makeParam>;
      positionZ: ReturnType<typeof makeParam>;
      connect: ReturnType<typeof vi.fn>;
    }> = [];
    const urlByAb = new WeakMap<ArrayBuffer, string>();
    const fetchMock = vi.fn(async (url: string) => {
      const ab = new ArrayBuffer(8);
      urlByAb.set(ab, url);
      return { ok: true, arrayBuffer: async () => ab };
    });
    const audioCtxCtor = vi.fn(() => ({
      state: 'running',
      currentTime: 1.0,
      sampleRate: 44100,
      destination: {},
      listener: {
        positionX: makeParam(),
        positionY: makeParam(),
        positionZ: makeParam(),
        forwardX: makeParam(),
        forwardY: makeParam(),
        forwardZ: makeParam(),
        upX: makeParam(),
        upY: makeParam(),
        upZ: makeParam(),
      },
      resume: vi.fn(),
      close: vi.fn(),
      createGain: vi.fn(() => ({ gain: makeParam(1), connect: vi.fn() })),
      createDynamicsCompressor: vi.fn(() => ({
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
        connect: vi.fn(),
        disconnect: vi.fn(),
      })),
      createPanner: vi.fn(() => {
        const node = {
          panningModel: 'equalpower' as PanningModelType,
          distanceModel: 'inverse' as DistanceModelType,
          refDistance: 1,
          maxDistance: 10000,
          rolloffFactor: 1,
          positionX: makeParam(),
          positionY: makeParam(),
          positionZ: makeParam(),
          connect: vi.fn(),
        };
        heliPanners.push(node);
        return node;
      }),
      createBiquadFilter: vi.fn(() => ({
        type: 'lowpass' as BiquadFilterType,
        frequency: makeParam(350),
        Q: { value: 1 },
        connect: vi.fn(),
      })),
      createOscillator: vi.fn(() => ({
        type: 'sine' as OscillatorType,
        frequency: makeParam(440),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      })),
      createBufferSource: vi.fn(() => {
        const node = {
          buffer: null as { key?: string } | null,
          loop: false,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        heliBufSources.push(node);
        return node;
      }),
      createBuffer: vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      })),
      decodeAudioData: vi.fn(async (ab: ArrayBuffer) => {
        const url = urlByAb.get(ab) ?? '';
        const key = url.replace(SFX_BASE_PATH, '').replace('.m4a', '');
        return { key, duration: 2.2 } as unknown as AudioBuffer;
      }),
    }));

    vi.stubGlobal('Audio', AudioCtor);
    vi.stubGlobal('window', { AudioContext: audioCtxCtor });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const audio = new AudioEngine();
      audio.setVolume(100, false);
      audio.setMenuMusicActive(true);
      await Promise.resolve();
      vi.advanceTimersByTime(620);

      const htmlAudio = createdAudios[0];
      expect(htmlAudio.volume).toBeCloseTo(MENU_MUSIC_TARGET_GAIN, 4);

      // Lobi -> Liman maçı geçişi: introMusicActive açılıp menuMusicActive kapanınca müzik kesilmez ve 0.12'ye güçlenir
      const pauseCountBeforeIntro = htmlAudio.pause.mock.calls.length;
      audio.setIntroMusicActive(true);
      audio.setMenuMusicActive(false);
      expect(audio.isIntroMusicActive()).toBe(true);
      expect(audio.isMenuMusicPlaying()).toBe(true);
      vi.advanceTimersByTime(620);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeIntro);
      expect(htmlAudio.volume).toBeCloseTo(MENU_MUSIC_INTRO_GAIN, 4);

      // Touchdown'da intro müziği kapatılınca ~1.3 sn yumuşak fade-out ile durur
      audio.setIntroMusicActive(false);
      vi.advanceTimersByTime(600);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeIntro);
      expect(htmlAudio.volume).toBeGreaterThan(0);
      expect(htmlAudio.volume).toBeLessThan(MENU_MUSIC_INTRO_GAIN);
      vi.advanceTimersByTime(800);
      expect(htmlAudio.pause).toHaveBeenCalledTimes(pauseCountBeforeIntro + 1);
      expect(htmlAudio.volume).toBe(0);

      // Müzik ayarı kapalıysa intro müziği hiç açılmaz
      audio.setMenuMusicEnabled(false);
      audio.setIntroMusicActive(true);
      await Promise.resolve();
      expect(audio.isMenuMusicPlaying()).toBe(false);
      audio.setIntroMusicActive(false);

      // Gerçekçi CC0 helikopter pervane 3D döngüsü + halat bırakma + halat süzülme + iniş darbesi
      vi.useRealTimers();
      audio.unlock();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(audio.hasBuffer('heli-rotor')).toBe(true);
      expect(audio.hasBuffer('heli-rope-deploy')).toBe(true);
      expect(audio.hasBuffer('heli-rope-slide')).toBe(true);
      heliBufSources.length = 0;
      heliPanners.length = 0;

      audio.startHeliRotorLoop({ x: -30, y: 18, z: -54.25 });
      expect(audio.isHeliRotorPlaying()).toBe(true);
      expect(heliBufSources[0].buffer?.key).toBe('heli-rotor');
      expect(heliBufSources[0].loop).toBe(true);
      expect(heliPanners[0].refDistance).toBe(14);
      expect(heliPanners[0].maxDistance).toBe(120);
      expect(heliPanners[0].rolloffFactor).toBe(0.9);

      audio.updateHeliRotorLoop({ x: 0, y: 15, z: -54.25 }, 0.8);
      expect(heliPanners[0].positionX.value).toBe(0);
      expect(heliPanners[0].positionY.value).toBe(15);

      audio.playHeliRopeDeploy();
      expect(heliBufSources.some((s) => s.buffer?.key === 'heli-rope-deploy')).toBe(true);

      audio.startHeliRopeSlide();
      expect(audio.isHeliRopeSlidePlaying()).toBe(true);
      expect(
        heliBufSources.some((s) => s.buffer?.key === 'heli-rope-slide' && s.loop === true)
      ).toBe(true);

      audio.stopHeliRopeSlide();
      expect(audio.isHeliRopeSlidePlaying()).toBe(false);
      audio.playLand('asphalt', 7.0);
      expect(heliBufSources.some((s) => s.buffer?.key === 'land-hard')).toBe(true);

      // Klasik Sentez modunda da pervane ve ip döngüleri hatasız çalışır
      audio.setAudioMode('classic');
      expect(audio.isHeliRotorPlaying()).toBe(true);
      audio.playHeliRopeDeploy();
      audio.startHeliRopeSlide();
      expect(audio.isHeliRopeSlidePlaying()).toBe(true);
      audio.dispose();
      expect(audio.isHeliRotorPlaying()).toBe(false);
      expect(audio.isHeliRopeSlidePlaying()).toBe(false);
      expect(audio.isIntroMusicActive()).toBe(false);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }

    // 7. MapBuilder pist boyaları ve GameEngine yaw/pitch koruma statik doğrulaması
    const mapBuilderSource = readFileSync(
      new URL('../MapBuilder.ts', import.meta.url),
      'utf8'
    );
    expect(mapBuilderSource).toContain('zCenter: -54.25');
    expect(mapBuilderSource).toContain('zCenter: 54.25');
    expect(mapBuilderSource).toContain('0xd4a438');
    expect(mapBuilderSource).toContain('0xdce3ea');
    expect(mapBuilderSource).toContain('0xc94444');
    expect(mapBuilderSource).toContain('0x3b74d6');

    const engineSource = readFileSync(
      new URL('../GameEngine.ts', import.meta.url),
      'utf8'
    );
    expect(engineSource).toContain('new HeliIntroScene(this.mapDef.id)');
    expect(engineSource).toContain('this.audio.setIntroMusicActive(true)');
    expect(engineSource).toContain('this.audio.startHeliRotorLoop(');
    expect(engineSource).toContain('this.audio.playHeliRopeDeploy()');
    expect(engineSource).toContain('this.audio.startHeliRopeSlide()');
    expect(engineSource).toContain('this.audio.playLandingImpact(0.95, {');
    expect(engineSource).toContain('surface: getDefaultMapSurface(this.mapDef.id)');
    expect(engineSource).toContain('justExitedIntro');
  });

  it('v1.4.0 yeni ölüm sesi önceliği/tetikleme gecikmeleri (0.04 / 0.0), 0.66 kazancı ve gerçekçi mod %20 kısılmış ayak sesi seviyeleri (0.208 / 0.24 / 0.272 / 0.32)', async () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(PRIORITY_SFX_KEYS).toContain('death-fall');
    expect(SECONDARY_SFX_KEYS).not.toContain('death-fall');
    expect(PRIORITY_SFX_KEYS).toHaveLength(30);
    expect(SECONDARY_SFX_KEYS).toHaveLength(12);
    expect(ALL_SFX_KEYS).toHaveLength(42);
    expect(DEATH_FALL_SOUND_AT_SEC).toBe(0.04);
    expect(DEATH_FALL_REDUCED_SOUND_AT_SEC).toBe(0.0);

    const makeParam = (initial = 0) => {
      const p = {
        value: initial,
        setValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        linearRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        exponentialRampToValueAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
        setTargetAtTime: vi.fn((v: number) => {
          p.value = v;
        }),
      };
      return p;
    };

    const bufferSources: Array<{
      buffer: { key?: string; duration?: number } | null;
      loop: boolean;
      playbackRate: { value: number };
      onended: (() => void) | null;
      connect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    }> = [];
    const gains: Array<{ gain: ReturnType<typeof makeParam>; connect: ReturnType<typeof vi.fn> }> = [];
    const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
    const urlByAb = new WeakMap<ArrayBuffer, string>();

    const fetchMock = vi.fn(async (url: string) => {
      const ab = new ArrayBuffer(8);
      urlByAb.set(ab, url);
      return { ok: true, arrayBuffer: async () => ab };
    });

    const audioCtxCtor = vi.fn(() => ({
      state: 'running',
      currentTime: 2.0,
      sampleRate: 44100,
      destination: {},
      listener: {
        positionX: makeParam(),
        positionY: makeParam(),
        positionZ: makeParam(),
        forwardX: makeParam(),
        forwardY: makeParam(),
        forwardZ: makeParam(),
        upX: makeParam(),
        upY: makeParam(),
        upZ: makeParam(),
      },
      resume: vi.fn(),
      close: vi.fn(),
      createGain: vi.fn(() => {
        const node = { gain: makeParam(1), connect: vi.fn() };
        gains.push(node);
        return node;
      }),
      createDynamicsCompressor: vi.fn(() => ({
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
        connect: vi.fn(),
        disconnect: vi.fn(),
      })),
      createPanner: vi.fn(() => ({
        panningModel: 'equalpower' as PanningModelType,
        distanceModel: 'inverse' as DistanceModelType,
        refDistance: 1,
        maxDistance: 10000,
        rolloffFactor: 1,
        positionX: makeParam(),
        positionY: makeParam(),
        positionZ: makeParam(),
        connect: vi.fn(),
      })),
      createBiquadFilter: vi.fn(() => ({
        type: 'lowpass' as BiquadFilterType,
        frequency: makeParam(350),
        Q: { value: 1 },
        connect: vi.fn(),
      })),
      createOscillator: vi.fn(() => {
        const node = {
          type: 'sine' as OscillatorType,
          frequency: makeParam(440),
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        oscillators.push(node);
        return node;
      }),
      createBufferSource: vi.fn(() => {
        const node = {
          buffer: null as { key?: string; duration?: number } | null,
          loop: false,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        bufferSources.push(node);
        return node;
      }),
      createBuffer: vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      })),
      decodeAudioData: vi.fn(async (ab: ArrayBuffer) => {
        const url = urlByAb.get(ab) ?? '';
        const key = url.replace(SFX_BASE_PATH, '').replace('.m4a', '');
        return { key, duration: 1.35 } as unknown as AudioBuffer;
      }),
    }));

    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vi.stubGlobal('window', { AudioContext: audioCtxCtor });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const audio = new AudioEngine();
      audio.unlock();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(audio.hasBuffer('death-fall')).toBe(true);

      // 1. playDeathFall() gerçekçi modda 'death-fall' örneğini ~0.66 kazançla çalar
      bufferSources.length = 0;
      gains.length = 0;
      oscillators.length = 0;
      audio.playDeathFall();
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toBe('death-fall');
      expect(gains).toHaveLength(1);
      expect(gains[0].gain.value).toBeCloseTo(0.66, 4);
      expect(oscillators).toHaveLength(0);

      // 2. Gerçekçi mod playFootstep yerel & uzak tile/metal kazançları (%20 kısılmış: 0.208 / 0.24 / 0.272 / 0.32)
      audio.updateListener({ x: 0, y: 1.62, z: 0 }, { x: 0, y: 0, z: -1 });

      bufferSources.length = 0;
      gains.length = 0;
      audio.playFootstep('walk', { surface: 'tile' });
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toMatch(/^step-tile-/);
      expect(gains[0].gain.value).toBeCloseTo(0.208, 4);

      bufferSources.length = 0;
      gains.length = 0;
      audio.playFootstep('walk', { surface: 'metal' });
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toMatch(/^step-metal-/);
      expect(gains[0].gain.value).toBeCloseTo(0.24, 4);

      bufferSources.length = 0;
      gains.length = 0;
      audio.playFootstep('walk', { surface: 'tile', position: { x: 4, y: 0, z: 0 } });
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toMatch(/^step-tile-/);
      expect(gains[0].gain.value).toBeCloseTo(0.272, 4);

      bufferSources.length = 0;
      gains.length = 0;
      audio.playFootstep('walk', { surface: 'metal', position: { x: 4, y: 0, z: 0 } });
      expect(bufferSources).toHaveLength(1);
      expect(bufferSources[0].buffer?.key).toMatch(/^step-metal-/);
      expect(gains[0].gain.value).toBeCloseTo(0.32, 4);

      // crouch yine 0 ses; sprint 1.32x kazanç üretir
      bufferSources.length = 0;
      gains.length = 0;
      audio.playFootstep('crouch', { surface: 'tile', position: { x: 2, y: 0, z: 0 } });
      expect(bufferSources).toHaveLength(0);
      expect(gains).toHaveLength(0);

      audio.playFootstep('sprint', { surface: 'tile' });
      expect(bufferSources).toHaveLength(1);
      expect(gains[0].gain.value).toBeCloseTo(0.208 * 1.32, 4);

      // Klasik Sentez playDeathFall yedeği korunur
      audio.setAudioMode('classic');
      bufferSources.length = 0;
      oscillators.length = 0;
      audio.playDeathFall();
      expect(oscillators).toHaveLength(2);
      expect(bufferSources).toHaveLength(1);

      audio.dispose();
    } finally {
      randomSpy.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('v1.5.0 ÇÖL KARAKOLU (desert), Stilize Görsel Motor (ACES/Gölge/Vertex AO), 4 Operatör Canlı Geçiş & Lobi UI', () => {
  it('visualStyle varsayılan stylized olur, eski kayıtları kırmadan clamp eder ve EscSettingsModal içinde Görsel Stil (Gelişmiş / Klasik) kontrolünü sunar', () => {
    expect(DEFAULT_GAME_SETTINGS.visualStyle).toBe('stylized');
    expect(clampGameSettings({ volume: 65 }).visualStyle).toBe('stylized');
    expect(clampGameSettings({ visualStyle: 'classic' }).visualStyle).toBe('classic');
    expect(clampGameSettings({ visualStyle: 'stylized' }).visualStyle).toBe('stylized');
    expect(
      clampGameSettings({ visualStyle: 'invalid' as unknown as 'stylized' }).visualStyle
    ).toBe('stylized');

    const markup = renderToStaticMarkup(
      createElement(EscSettingsModal, {
        open: true,
        mode: 'home',
        settings: DEFAULT_GAME_SETTINGS,
        onUpdateSettings: () => undefined,
        onResume: () => undefined,
      })
    );
    expect(markup).toContain('Görsel Stil');
    expect(markup).toContain('aria-label="Görsel Stil"');
    expect(markup).toContain('>Gelişmiş<');
    expect(markup).toContain('>Klasik<');
    expect(markup).toContain(
      'Gelişmiş: Gerçekçi güneş gölgeleri, derinlik tonlaması ve detaylı dokular · Klasik: Eski v1.4.0 sade piksel görünümü'
    );
    expect(markup).toContain(
      'Standart: 1.5× piksel oranı ve güneş gölgeleri · Performans: 1.0× oran, gölgeler otomatik kapalı'
    );
  });

  it('TextureAtlas 13 desert_* materyali ve 4 operatörü stylized (64/128, LinearMipmapLinearFilter, anisotropy=4) ve classic (32, NearestFilter, mipmaps=false) olarak üretir', () => {
    const canvasRecords: Array<{ width: number; height: number; fillRectCalls: number }> = [];

    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        const rec = { width: 0, height: 0, fillRectCalls: 0 };
        canvasRecords.push(rec);
        const ctx = {
          imageSmoothingEnabled: true,
          fillStyle: '',
          clearRect: () => undefined,
          fillRect: () => {
            rec.fillRectCalls += 1;
          },
        };
        return {
          get width() {
            return rec.width;
          },
          set width(v: number) {
            rec.width = v;
          },
          get height() {
            return rec.height;
          },
          set height(v: number) {
            rec.height = v;
          },
          getContext: () => ctx,
        };
      },
    });

    try {
      const atlas = new TextureAtlas();
      expect(DESERT_MAP_MATERIAL_IDS).toHaveLength(13);

      for (const materialId of DESERT_MAP_MATERIAL_IDS) {
        const idxSty = canvasRecords.length;
        const styTex = atlas.getMapTexture(materialId, 'stylized');
        const styRec = canvasRecords[idxSty];
        expect(styTex.magFilter).toBe(THREE.NearestFilter);
        expect(styTex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
        expect(styTex.generateMipmaps).toBe(true);
        expect(styTex.anisotropy).toBe(4);
        expect(styRec.fillRectCalls).toBeGreaterThan(0);
        const expectedSize =
          materialId === 'desert_sand_cobble' || materialId === 'desert_sandstone_wall'
            ? 128
            : 64;
        expect(styRec.width).toBe(expectedSize);
        expect(styRec.height).toBe(expectedSize);

        const idxCls = canvasRecords.length;
        const clsTex = atlas.getMapTexture(materialId, 'classic');
        const clsRec = canvasRecords[idxCls];
        expect(clsTex.magFilter).toBe(THREE.NearestFilter);
        expect(clsTex.minFilter).toBe(THREE.NearestFilter);
        expect(clsTex.generateMipmaps).toBe(false);
        expect(clsRec.width).toBe(32);
        expect(clsRec.height).toBe(32);
      }

      // v1.8.5 4 Operatör 10 segment slotu: stylized 128×128 vs classic 64×64
      const skinSlots = [
        'headFront',
        'headSide',
        'torso',
        'vest',
        'upperArm',
        'forearm',
        'thigh',
        'shin',
        'gear',
        'boot',
      ] as const;
      for (const opId of ['kaplan', 'tilki', 'kurt', 'sahin'] as const) {
        const beforeSty = canvasRecords.length;
        const stySkin = atlas.getTeamSkin('red', opId, 'stylized');
        expect(canvasRecords.length - beforeSty).toBe(10);
        expect(stySkin.upperArm).not.toBe(stySkin.forearm);
        expect(stySkin.thigh).not.toBe(stySkin.shin);
        for (let i = 0; i < skinSlots.length; i += 1) {
          const tex = stySkin[skinSlots[i]];
          expect(tex.magFilter).toBe(THREE.NearestFilter);
          expect(tex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
          expect(tex.generateMipmaps).toBe(true);
          expect(tex.anisotropy).toBe(4);
          expect(canvasRecords[beforeSty + i].width).toBe(128);
          expect(canvasRecords[beforeSty + i].height).toBe(128);
        }

        const beforeCls = canvasRecords.length;
        const clsSkin = atlas.getTeamSkin('blue', opId, 'classic');
        expect(canvasRecords.length - beforeCls).toBe(10);
        expect(clsSkin.upperArm).not.toBe(clsSkin.forearm);
        expect(clsSkin.thigh).not.toBe(clsSkin.shin);
        for (let i = 0; i < skinSlots.length; i += 1) {
          const tex = clsSkin[skinSlots[i]];
          expect(tex.magFilter).toBe(THREE.NearestFilter);
          expect(tex.minFilter).toBe(THREE.NearestFilter);
          expect(tex.generateMipmaps).toBe(false);
          expect(canvasRecords[beforeCls + i].width).toBe(64);
          expect(canvasRecords[beforeCls + i].height).toBe(64);
        }
      }

      atlas.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('buildMapScene("desert") 105×130 m AABB + pürüzsüz rampalar + 10 DesertDecorSpec meshini <= 23 statik draw call, Vertex AO ve gölge kurallarıyla kurar', () => {
    const atlas = makeMockAtlas();
    expect(DESERT_MAP_COLLIDERS.length).toBeGreaterThanOrEqual(240);
    expect(DESERT_MAP_BOUNDS).toEqual({
      minX: -52.5,
      maxX: 52.5,
      minY: 0,
      maxY: 16,
      minZ: -65,
      maxZ: 65,
    });

    const stylized = buildMapScene('desert', atlas, 'stylized');
    expect(stylized.meshCount).toBeLessThanOrEqual(23);
    expect(stylized.meshCount).toBe(23);

    const meshByName = new Map<string, THREE.Mesh>();
    for (const child of stylized.group.children) {
      expect(child).toBeInstanceOf(THREE.Mesh);
      const mesh = child as THREE.Mesh;
      expect(mesh.matrixAutoUpdate).toBe(false);
      meshByName.set(mesh.name, mesh);
    }

    const expectedDecors = [
      'desert_decor_sky_dome',
      'desert_decor_outer_dunes',
      'desert_decor_crenellations_quoins',
      'desert_decor_arches_balusters',
      'desert_decor_terracotta_cornices',
      'desert_decor_timber_pergolas',
      'desert_decor_kilims_banners',
      'desert_decor_crates_sandbags_details',
      'desert_decor_palms',
      'desert_decor_ground_paths',
    ];
    for (const name of expectedDecors) {
      expect(meshByName.has(name)).toBe(true);
    }
    const desertDetails = meshByName.get('desert_decor_crates_sandbags_details')!;
    expect(geometryContainsColor(desertDetails, 0xf6c86e)).toBe(false);

    // v1.8.7 §1.2: pergola duvar oturtma, Mid bölme ±24.3 korniş/quoin ve A Terası -43.1 üst kemer hizalaması
    const hasVertexMatching = (
      mesh: THREE.Mesh,
      predicate: (x: number, y: number, z: number) => boolean
    ): boolean => {
      const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i += 1) {
        if (predicate(pos.getX(i), pos.getY(i), pos.getZ(i))) return true;
      }
      return false;
    };

    const desertPergolas = meshByName.get('desert_decor_timber_pergolas')!;
    desertPergolas.geometry.computeBoundingBox();
    expect(desertPergolas.geometry.boundingBox!.min.x).toBeGreaterThanOrEqual(16.0);
    expect(desertPergolas.geometry.boundingBox!.max.x).toBeGreaterThanOrEqual(52.4);
    expect(desertPergolas.geometry.boundingBox!.max.x).toBeLessThanOrEqual(52.55);
    expect(
      hasVertexMatching(
        desertPergolas,
        (x, y, z) => x >= 52.45 && y <= 3.52 && z >= 5.0 && z <= 5.25
      )
    ).toBe(true);
    expect(
      hasVertexMatching(
        desertPergolas,
        (x, y, z) => x >= 52.45 && y <= 3.52 && z >= 10.25 && z <= 10.5
      )
    ).toBe(true);

    const desertCornices = meshByName.get('desert_decor_terracotta_cornices')!;
    for (const [xMin, xMax] of [[-20.3, -16.5], [16.5, 20.3]] as const) {
      expect(
        hasVertexMatching(
          desertCornices,
          (x, y, z) => x >= xMin && x <= xMax && y >= 5.2 && z <= -24.1 && z >= -24.6
        )
      ).toBe(true);
      expect(
        hasVertexMatching(
          desertCornices,
          (x, y, z) => x >= xMin && x <= xMax && y >= 5.2 && z >= 24.1 && z <= 24.6
        )
      ).toBe(true);
    }

    const desertQuoins = meshByName.get('desert_decor_crenellations_quoins')!;
    for (const [qx, qz] of [
      [-20.0, -24.3], [-16.8, -24.3], [-20.0, 24.3], [-16.8, 24.3],
      [16.8, -24.3], [20.0, -24.3], [16.8, 24.3], [20.0, 24.3],
    ] as const) {
      expect(
        hasVertexMatching(
          desertQuoins,
          (x, y, z) =>
            Math.abs(x - qx) <= 0.4 && y >= 0.05 && y <= 1.0 && Math.abs(z - qz) <= 0.3
        )
      ).toBe(true);
    }

    const desertArches = meshByName.get('desert_decor_arches_balusters')!;
    const archPos = desertArches.geometry.getAttribute('position') as THREE.BufferAttribute;
    let upperTerraceArchMinX = Infinity;
    for (let i = 0; i < archPos.count; i += 1) {
      if (archPos.getY(i) > 5.0) {
        upperTerraceArchMinX = Math.min(upperTerraceArchMinX, archPos.getX(i));
      }
    }
    expect(upperTerraceArchMinX).toBeGreaterThanOrEqual(-43.25);
    expect(upperTerraceArchMinX).toBeLessThanOrEqual(-43.05);

    const desertSky = meshByName.get('desert_decor_sky_dome')!;
    expect(desertSky.castShadow).toBe(false);
    expect(desertSky.receiveShadow).toBe(false);
    expect(desertSky.renderOrder).toBe(-1000);
    const desertSkyMat = desertSky.material as THREE.MeshBasicMaterial;
    expect(desertSkyMat.depthTest).toBe(false);
    expect(desertSkyMat.depthWrite).toBe(false);
    expect(desertSkyMat.fog).toBe(false);
    expect(desertSkyMat.side).toBe(THREE.BackSide);
    desertSky.geometry.computeBoundingBox();
    expect(desertSky.geometry.boundingBox!.min.x).toBe(-118);
    expect(desertSky.geometry.boundingBox!.max.x).toBe(118);
    expect(desertSky.geometry.boundingBox!.min.y).toBe(-28);
    expect(desertSky.geometry.boundingBox!.max.y).toBe(86);
    expect(meshByName.get('desert_decor_outer_dunes')!.castShadow).toBe(false);
    expect(meshByName.get('desert_decor_ground_paths')!.castShadow).toBe(false);
    expect(meshByName.get('desert_decor_ground_paths')!.receiveShadow).toBe(true);
    expect(meshByName.get('desert_decor_palms')!.castShadow).toBe(true);

    const floorMesh = meshByName.get('map_batch_desert_sand_cobble')!;
    expect(floorMesh.castShadow).toBe(false);
    expect(floorMesh.receiveShadow).toBe(true);
    expect(floorMesh.geometry.getAttribute('color')).toBeDefined();
    expect((floorMesh.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);

    const wallMesh = meshByName.get('map_batch_desert_sandstone_wall')!;
    expect(wallMesh.castShadow).toBe(true);
    expect(wallMesh.receiveShadow).toBe(true);
    stylized.dispose();

    // Klasik modda Vertex AO ve gölgeler tamamen kapalı
    const classic = buildMapScene('desert', atlas, 'classic');
    expect(classic.meshCount).toBe(23);
    for (const child of classic.group.children) {
      const mesh = child as THREE.Mesh;
      expect(mesh.castShadow).toBe(false);
      expect(mesh.receiveShadow).toBe(false);
      if (mesh.name.startsWith('map_batch_')) {
        expect(mesh.geometry.getAttribute('color')).toBeUndefined();
        expect((mesh.material as THREE.MeshLambertMaterial).vertexColors).toBe(false);
      }
    }
    classic.dispose();

    expect(DESERT_HERO_SHOT_PRESET.width).toBe(1920);
    expect(DESERT_HERO_SHOT_PRESET.height).toBe(1080);
    expect(DESERT_HERO_SHOT_PRESET.operators).toHaveLength(4);
    atlas.dispose();
  });

  it('CharacterRig setVisualStyle("stylized" <-> "classic") canlı geçişte malzeme ve gölge kurallarını uygular (kalkan & nameplate daima false/false)', () => {
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        const ctx = {
          fillStyle: '' as string | object,
          strokeStyle: '',
          lineWidth: 1,
          font: '',
          textBaseline: 'alphabetic',
          textAlign: 'start',
          clearRect: () => undefined,
          createLinearGradient: () => ({ addColorStop: () => undefined }),
          fillRect: () => undefined,
          strokeRect: () => undefined,
          beginPath: () => undefined,
          roundRect: () => undefined,
          fill: () => undefined,
          stroke: () => undefined,
          moveTo: () => undefined,
          lineTo: () => undefined,
          closePath: () => undefined,
          save: () => undefined,
          restore: () => undefined,
          measureText: (text: string) => ({ width: text.length * 10 }),
          fillText: () => undefined,
        };
        return {
          width: 0,
          height: 0,
          getContext: (type: string) => (type === '2d' ? ctx : null),
        };
      },
    });

    const atlas = makeMockAtlas();
    let rig: CharacterRig | null = null;
    try {
      rig = new CharacterRig(
        atlas,
        'red',
        'Kaptan',
        true,
        false,
        'kaplan',
        'stylized',
        true
      );

      expect(rig.getVisualStyle()).toBe('stylized');
      expect(rig.getShadowsEnabled()).toBe(true);

      let shadowMeshCount = 0;
      let outlineMeshCount = 0;
      let spriteCount = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          spriteCount += 1;
          expect(obj.castShadow).toBe(false);
          expect(obj.receiveShadow).toBe(false);
        } else if (obj instanceof THREE.Mesh) {
          if (obj.userData?.isRigOutline) {
            outlineMeshCount += 1;
            expect(obj.castShadow).toBe(false);
            expect(obj.receiveShadow).toBe(false);
          } else if (obj.material instanceof THREE.MeshBasicMaterial && obj.material.transparent) {
            // Spawn shield mesh
            expect(obj.castShadow).toBe(false);
            expect(obj.receiveShadow).toBe(false);
          } else {
            // Stilize karakter gölgede kararmamak için receiveShadow=false, zemine castShadow=true
            expect(obj.receiveShadow).toBe(false);
            if (obj.castShadow) {
              shadowMeshCount += 1;
            }
          }
        }
      });
      expect(spriteCount).toBe(1);
      expect(shadowMeshCount).toBeGreaterThan(0);
      expect(outlineMeshCount).toBeGreaterThanOrEqual(8);
      expect(outlineMeshCount).toBeLessThanOrEqual(10);

      // Canlı olarak klasik stile geç -> tüm gölgeler ve konturlar kapanır, stil classic olur
      rig.setVisualStyle('classic', atlas, true);
      expect(rig.getVisualStyle()).toBe('classic');
      expect(rig.getShadowsEnabled()).toBe(false);
      let classicOutlines = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          expect(obj.castShadow).toBe(false);
          expect(obj.receiveShadow).toBe(false);
          if (obj.userData?.isRigOutline) classicOutlines += 1;
        }
      });
      expect(classicOutlines).toBe(0);

      // Performans modunda stylized + shadowsEnabled=false (konturlar geri döner, gölge kapalı)
      rig.setVisualStyle('stylized', atlas, false);
      expect(rig.getVisualStyle()).toBe('stylized');
      expect(rig.getShadowsEnabled()).toBe(false);
      let restoredOutlines = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          expect(obj.castShadow).toBe(false);
          if (obj.userData?.isRigOutline) restoredOutlines += 1;
        }
      });
      expect(restoredOutlines).toBe(outlineMeshCount);
    } finally {
      rig?.dispose();
      atlas.dispose();
      vi.unstubAllGlobals();
    }
  });

  it('Çöl Karakolu ses yüzeyleri, prosedürel rüzgâr ortam sesi, 28 m minimap, katalog/format ipuçları ve GameEngine ACES/hot-swap uyumludur', () => {
    // 1. Akustik yüzey eşlemeleri
    expect(resolveColliderSurface('desert_sand_cobble')).toBe('asphalt');
    expect(resolveColliderSurface('desert_sandstone_wall')).toBe('asphalt');
    expect(resolveColliderSurface('desert_fortress_wall')).toBe('asphalt');
    expect(resolveColliderSurface('desert_timber_wall')).toBe('asphalt');
    expect(resolveColliderSurface('desert_wood_crate')).toBe('asphalt');
    expect(resolveColliderSurface('desert_sandbag')).toBe('asphalt');
    expect(resolveColliderSurface('desert_spawn_red')).toBe('asphalt');
    expect(resolveColliderSurface('desert_spawn_blue')).toBe('asphalt');
    expect(resolveColliderSurface('desert_sandstone_trim')).toBe('tile');
    expect(resolveColliderSurface('desert_arch_stone')).toBe('tile');
    expect(resolveColliderSurface('desert_stone_floor')).toBe('tile');
    expect(resolveColliderSurface('desert_stone_stair')).toBe('tile');
    expect(resolveColliderSurface('desert_terracotta_roof')).toBe('tile');

    const desertDef = getMapDefinition('desert');
    expect(resolveSurfaceMaterial(-37.5, 0, -53, desertDef)).toBe('asphalt');
    expect(resolveSurfaceMaterial(-45, 3.0, 0, desertDef)).toBe('tile');

    // 2. MinimapRenderer('desert'): 36 m menzil, 72 rampa basamağı, 3 yüksek platform (teras + 2 short), köşe spawnZones
    const minimap = new MinimapRenderer(desertDef);
    expect(minimap.getMapId()).toBe('desert');
    expect(minimap.getRangeMeters()).toBe(36);
    expect(minimap.getRampCount()).toBe(72);
    expect(minimap.getCatwalkCount()).toBe(3);

    const recordedFills: string[] = [];
    let currentFill = '';
    const mockCtx = {
      get fillStyle() {
        return currentFill;
      },
      set fillStyle(v: string) {
        currentFill = v;
        recordedFills.push(v);
      },
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      setTransform: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillText: vi.fn(),
    };
    const mockCanvas = {
      clientWidth: 168,
      clientHeight: 168,
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    } as unknown as HTMLCanvasElement;
    minimap.render(mockCanvas, {
      mode: 'multiplayer',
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
    });
    expect(recordedFills).toContain('rgba(196, 164, 112, 0.10)');

    // 3. Katalog, format ipuçları, CarbonSceneBg, CreateLobbyModal, WaitingLobbyView & CSS
    expect(MAP_CATALOG).toHaveLength(4);
    expect(MAP_CHOICES).toHaveLength(4);
    expect(getMapFormatHint('avm_food_court')).toBe(
      '4v4 ve 6v6 Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerlidir.'
    );
    expect(getMapFormatHint('desert')).toBe(
      '1v1 ve 2v2 AVM Food Court haritasında geçerlidir.'
    );
    expect(getMapLobbyFormatHint('avm_food_court')).toBe(
      '4v4 ve 6v6 yalnızca Liman, Tarihi Kasaba ve Karlı Askeri Üs için'
    );
    expect(getUnsupportedFormatTitle('avm_food_court')).toBe(
      'Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerli'
    );

    const desertBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'lobby', mapId: 'desert' })
    );
    expect(desertBg).toContain('src="/desert-hero-bg.webp"');

    const desertCreateMarkup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        initialMapId: 'desert',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(desertCreateMarkup).toContain('value="Kaptan - TARİHİ KASABA"');
    expect(desertCreateMarkup).toContain('4v4 · Toplam 8 oyuncu (Kırmızı vs Mavi)');

    const desertLobbyMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(WaitingLobbyView, {
              room: {
                code: 'DS4400',
                name: 'Kasaba 4v4',
                mapId: 'desert',
                matchMode: 'team_deathmatch',
                format: '4v4',
                endCondition: 'kills_50',
                gameMode: 'standard',
                botDifficulty: 'medium',
                status: 'waiting',
                hasPassword: false,
                hostId: 'p1',
                maxTeamSize: 4,
                players: [
                  {
                    id: 'p1',
                    nickname: 'Kaptan',
                    role: 'red',
                    weaponId: 'rifle',
                    operatorId: 'kaplan',
                    isHost: true,
                    isBot: false,
                    ping: 20,
                    joinedAt: 1000,
                  },
                ],
                chat: [],
                createdAt: 1000,
              },
              playerId: 'p1',
              preferredWeapon: 'rifle',
              preferredOperator: 'kaplan',
              onWeaponChange: () => undefined,
              onOperatorChange: () => undefined,
              onLeave: () => undefined,
            })
          )
        )
      )
    );
    expect(desertLobbyMarkup).toContain('src="/desert-hero-bg.webp"');
    expect(desertLobbyMarkup).toContain('open-room-map-badge is-desert');
    expect(desertLobbyMarkup).toContain('>TARİHİ KASABA<');

    const globalCss = readFileSync(new URL('../../styles/global.css', import.meta.url), 'utf8');
    expect(globalCss).toContain('.open-room-map-badge.is-desert');
    expect(globalCss).toContain('.open-room-map-badge.is-snow');
    expect(globalCss).toContain('#FDE68A');

    // 4. GameEngine ACESFilmic / NoToneMapping / PCFSoftShadowMap / desert_sun / snow_overcast / canlı hot-swap doğrulaması
    const engineSource = readFileSync(new URL('../GameEngine.ts', import.meta.url), 'utf8');
    expect(engineSource).toContain('THREE.ACESFilmicToneMapping');
    expect(engineSource).toContain('THREE.NoToneMapping');
    expect(engineSource).toContain('THREE.PCFSoftShadowMap');
    expect(engineSource).toContain("atm === 'desert_sun'");
    expect(engineSource).toContain("atm === 'snow_overcast'");
    expect(engineSource).toContain('this.hemiLight.groundColor.setHex(0xb08b60);');
    expect(engineSource).toContain('this.hemiLight.intensity = 1.02;');
    expect(engineSource).toContain('this.dirFillLight.intensity = 0.46;');
    expect(engineSource).toContain('applyVisualConfig(visualStyleChanged)');
    expect(engineSource).toContain('rig.setVisualStyle(style, this.atlas, shadowsEnabled)');
  });
});

describe('v1.6.0 KARLI ASKERİ ÜS (snow_base), Stilize Karakter Kalibrasyonu & UI Sözleşmesi', () => {
  const makeMockSnowAtlas = (): TextureAtlas => {
    const atlas = new TextureAtlas();
    const dummyTex = () => {
      const t = new THREE.CanvasTexture({ width: 64, height: 64 } as HTMLCanvasElement);
      return t;
    };
    vi.spyOn(atlas, 'getMapTexture').mockImplementation(() => dummyTex());
    vi.spyOn(atlas, 'getTeamSkin').mockImplementation(() => ({
      headFront: dummyTex(),
      headSide: dummyTex(),
      torso: dummyTex(),
      vest: dummyTex(),
      upperArm: dummyTex(),
      forearm: dummyTex(),
      thigh: dummyTex(),
      shin: dummyTex(),
      gear: dummyTex(),
      boot: dummyTex(),
    }));
    return atlas;
  };

  it('TextureAtlas 14 snow_* dokusunu stylized (128/64) ve classic (32) olarak üretir ve stilize operatör paletini kalibre eder', () => {
    const createdCanvases: Array<{
      width: number;
      height: number;
      fills: string[];
      paints: Array<{ x: number; y: number; w: number; h: number; color: string }>;
    }> = [];
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        const fills: string[] = [];
        const record = { width: 0, height: 0, fills, paints: [] as Array<{ x: number; y: number; w: number; h: number; color: string }> };
        createdCanvases.push(record);
        const ctx = {
          imageSmoothingEnabled: false,
          _fillStyle: '',
          get fillStyle() {
            return this._fillStyle;
          },
          set fillStyle(v: string) {
            this._fillStyle = v;
            fills.push(v);
          },
          fillRect: (x: number, y: number, w: number, h: number) => {
            record.paints.push({ x, y, w, h, color: ctx._fillStyle });
          },
          clearRect: () => undefined,
        };
        return {
          get width() {
            return record.width;
          },
          set width(v: number) {
            record.width = v;
            record.paints.length = 0;
          },
          get height() {
            return record.height;
          },
          set height(v: number) {
            record.height = v;
            record.paints.length = 0;
          },
          getContext: () => ctx,
        };
      },
    });

    const atlas = new TextureAtlas();
    try {
      const heroSnow = new Set<MapMaterialId>([
        'snow_ground',
        'snow_asphalt_road',
        'snow_concrete_wall',
        'snow_bunker_wall',
      ]);
      for (const matId of SNOW_BASE_MAP_MATERIAL_IDS) {
        const idxBefore = createdCanvases.length;
        const styTex = atlas.getMapTexture(matId, 'stylized');
        const expectedSize = heroSnow.has(matId) ? 128 : 64;
        expect(createdCanvases[idxBefore].width).toBe(expectedSize);
        expect(createdCanvases[idxBefore].height).toBe(expectedSize);
        expect(styTex.magFilter).toBe(THREE.NearestFilter);
        expect(styTex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
        expect(styTex.generateMipmaps).toBe(true);

        const idxClassic = createdCanvases.length;
        const clsTex = atlas.getMapTexture(matId, 'classic');
        expect(createdCanvases[idxClassic].width).toBe(32);
        expect(createdCanvases[idxClassic].height).toBe(32);
        expect(clsTex.magFilter).toBe(THREE.NearestFilter);
        expect(clsTex.minFilter).toBe(THREE.NearestFilter);
        expect(clsTex.generateMipmaps).toBe(false);
      }

      // v1.9.1 §3.2 Stilize 10-slot 128×128 karakter paleti (Kırmızı: mat füme/grafit, Mavi: değişmez)
      const idxRedSty = createdCanvases.length;
      atlas.getTeamSkin('red', 'kaplan', 'stylized');
      const redStyCanvases = createdCanvases.slice(idxRedSty);
      expect(redStyCanvases).toHaveLength(10);
      const redStyFills = redStyCanvases.flatMap((c) => c.fills);
      expect(redStyFills).toContain('#343840');
      expect(redStyFills).toContain('#E03E36');
      expect(redStyFills).toContain('#B8C0C8');
      expect(redStyFills).toContain('#3E434D');
      for (const slotIndex of [3, 4, 5, 6, 7]) {
        expect(createdCanvases[idxRedSty + slotIndex].fills).toContain('#E03E36');
      }

      const idxBlueSty = createdCanvases.length;
      atlas.getTeamSkin('blue', 'tilki', 'stylized');
      const blueStyCanvases = createdCanvases.slice(idxBlueSty);
      expect(blueStyCanvases).toHaveLength(10);
      const blueStyFills = blueStyCanvases.flatMap((c) => c.fills);
      expect(blueStyFills).toContain('#2B3E54');
      expect(blueStyFills).toContain('#3B82F6');
      expect(blueStyFills).toContain('#B8C0C8');
      expect(blueStyFills).toContain('#324050');
      for (const slotIndex of [3, 4, 5, 6, 7]) {
        expect(createdCanvases[idxBlueSty + slotIndex].fills).toContain('#3B82F6');
      }

      const teamTintRatio = (
        canvas: (typeof createdCanvases)[number],
        team: 'red' | 'blue'
      ): number => {
        const tintColors = new Set(
          team === 'red'
            ? ['#E03E36', '#FF5A52', '#9C211C']
            : ['#3B82F6', '#5CA4FF', '#1D4ED8']
        );
        const pixels = new Uint8Array(canvas.width * canvas.height);
        for (const paint of canvas.paints) {
          const x0 = Math.max(0, Math.floor(paint.x));
          const y0 = Math.max(0, Math.floor(paint.y));
          const x1 = Math.min(canvas.width, Math.ceil(paint.x + paint.w));
          const y1 = Math.min(canvas.height, Math.ceil(paint.y + paint.h));
          const isTint = tintColors.has(paint.color);
          for (let y = y0; y < y1; y += 1) {
            pixels.fill(isTint ? 1 : 0, y * canvas.width + x0, y * canvas.width + x1);
          }
        }
        let tinted = 0;
        for (const pixel of pixels) tinted += pixel;
        return tinted / pixels.length;
      };
      const ratioSlots = [
        { slot: 4, stylizedMin: 0.16, classicMin: 0.10 },
        { slot: 5, stylizedMin: 0.09, classicMin: 0.06 },
        { slot: 3, stylizedMin: 0.09, classicMin: 0.05 },
        { slot: 6, stylizedMin: 0.07, classicMin: 0.04 },
        { slot: 7, stylizedMin: 0.06, classicMin: 0.03 },
      ] as const;
      for (const team of ['red', 'blue'] as const) {
        for (const opId of ['kaplan', 'tilki', 'kurt', 'sahin'] as const) {
          for (const style of ['stylized', 'classic'] as const) {
            const before = createdCanvases.length;
            // Use a fresh atlas for each palette so the cache cannot make this
            // canvas-capture assertion inspect an empty slice.
            const ratioAtlas = new TextureAtlas();
            try {
              ratioAtlas.getTeamSkin(team, opId, style);
            } finally {
              ratioAtlas.dispose();
            }
            const segmentCanvases = createdCanvases.slice(before);
            expect(segmentCanvases).toHaveLength(10);
            for (const { slot, stylizedMin, classicMin } of ratioSlots) {
              const ratio = teamTintRatio(segmentCanvases[slot], team);
              expect(ratio).toBeGreaterThanOrEqual(style === 'stylized' ? stylizedMin : classicMin);
              expect(ratio).toBeLessThanOrEqual(0.25);
            }
          }
        }
      }
    } finally {
      atlas.dispose();
      vi.unstubAllGlobals();
    }
  });

  it('buildMapScene("snow_base") <= 26 statik draw call, 8 dekor katmanı, Vertex AO, PBR roughness/metalness ve SNOW_BASE_HERO_SHOT_PRESET ile kurulur', () => {
    const atlas = makeMockSnowAtlas();
    const stylized = buildMapScene('snow_base', atlas, 'stylized');
    expect(stylized.group.name).toBe('snow_base_map_static');
    expect(stylized.meshCount).toBeLessThanOrEqual(26);
    expect(stylized.meshCount).toBe(22);

    const meshByName = new Map<string, THREE.Mesh>();
    for (const child of stylized.group.children) {
      meshByName.set(child.name, child as THREE.Mesh);
    }
    expect([...meshByName.keys()].some((name) => /emissive_lights|light_halos/.test(name))).toBe(false);

    for (const decorName of [
      'snow_decor_sky_dome',
      'snow_decor_outer_terrain',
      'snow_decor_radar_tower',
      'snow_decor_bridge_truss',
      'snow_decor_bunker_buttresses',
      'snow_decor_barbed_wire',
      'snow_decor_roads_ground',
      'snow_decor_helipad',
    ]) {
      expect(meshByName.has(decorName)).toBe(true);
    }

    const skyDome = meshByName.get('snow_decor_sky_dome')!;
    expect(skyDome.castShadow).toBe(false);
    expect(skyDome.receiveShadow).toBe(false);
    expect(skyDome.renderOrder).toBe(-1000);
    const skyMat = skyDome.material as THREE.MeshBasicMaterial;
    expect(skyMat.depthTest).toBe(false);
    expect(skyMat.depthWrite).toBe(false);
    expect(skyMat.side).toBe(THREE.BackSide);

    // Zemin materyalleri gölge atmaz, çelik/duvar materyalleri gölge atar ve PBR roughness/metalness taşır
    expect(meshByName.get('map_batch_snow_ground')!.castShadow).toBe(false);
    expect(meshByName.get('map_batch_snow_asphalt_road')!.castShadow).toBe(false);
    expect(meshByName.get('map_batch_snow_bunker_floor')!.castShadow).toBe(false);
    const trussMesh = meshByName.get('map_batch_snow_steel_truss')!;
    expect(trussMesh.castShadow).toBe(true);
    expect(trussMesh.receiveShadow).toBe(true);
    const trussMat = trussMesh.material as THREE.MeshStandardMaterial;
    expect(trussMat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(trussMat.roughness).toBe(0.56);
    expect(trussMat.metalness).toBe(0.42);
    expect(trussMesh.geometry.getAttribute('color')).toBeDefined();

    // v1.8.7 §2.2: köprü rampa yan payandaları (±4.31) ve wt_ramp_s / gh_ramp_n orta ray + 5 dikey dikme
    const bridgeTruss = meshByName.get('snow_decor_bridge_truss')!;
    const btPos = bridgeTruss.geometry.getAttribute('position') as THREE.BufferAttribute;
    const hasTrussVertexNear = (tx: number, ty: number, tz: number, tol: number): boolean => {
      for (let i = 0; i < btPos.count; i += 1) {
        if (
          Math.abs(btPos.getX(i) - tx) <= tol &&
          Math.abs(btPos.getY(i) - ty) <= tol &&
          Math.abs(btPos.getZ(i) - tz) <= tol
        ) {
          return true;
        }
      }
      return false;
    };
    for (const rx of [-4.31, 4.31] as const) {
      expect(hasTrussVertexNear(rx, 0.56, -14.8, 0.12)).toBe(true);
      expect(hasTrussVertexNear(rx, 0.56, 14.8, 0.12)).toBe(true);
    }
    let bridgeRampStrutMaxAbsX = 0;
    let wtRampMinX = Infinity;
    let wtRampMaxX = -Infinity;
    let wtRampMinY = Infinity;
    let ghRampMinX = Infinity;
    let ghRampMaxX = -Infinity;
    let ghRampMinY = Infinity;
    for (let i = 0; i < btPos.count; i += 1) {
      const px = btPos.getX(i);
      const py = btPos.getY(i);
      const pz = btPos.getZ(i);
      if (Math.abs(pz) >= 14.0 && Math.abs(px) < 6.0) {
        bridgeRampStrutMaxAbsX = Math.max(bridgeRampStrutMaxAbsX, Math.abs(px));
      }
      if (pz >= 15.5 && px < -15.0) {
        wtRampMinX = Math.min(wtRampMinX, px);
        wtRampMaxX = Math.max(wtRampMaxX, px);
        wtRampMinY = Math.min(wtRampMinY, py);
      }
      if (pz <= -15.5 && px < -15.0) {
        ghRampMinX = Math.min(ghRampMinX, px);
        ghRampMaxX = Math.max(ghRampMaxX, px);
        ghRampMinY = Math.min(ghRampMinY, py);
      }
    }
    expect(bridgeRampStrutMaxAbsX).toBeGreaterThanOrEqual(4.3);
    expect(bridgeRampStrutMaxAbsX).toBeLessThanOrEqual(4.45);
    expect(wtRampMinX).toBeLessThanOrEqual(-21.5);
    expect(wtRampMaxX).toBeLessThanOrEqual(-18.8);
    expect(wtRampMinY).toBeLessThanOrEqual(0.1);
    expect(ghRampMinX).toBeLessThanOrEqual(-22.5);
    expect(ghRampMaxX).toBeLessThanOrEqual(-19.8);
    expect(ghRampMinY).toBeLessThanOrEqual(0.1);

    const postSteps = [0, 0.25, 0.5, 0.75, 1] as const;
    for (const sx of [-21.51, -18.89] as const) {
      expect(hasTrussVertexNear(sx, 0.58, 26.6, 0.06)).toBe(true);
      for (const t of postSteps) {
        expect(hasTrussVertexNear(sx, 0.02 + 3.2 * t, 26.6 - 13.0 * t, 0.06)).toBe(true);
      }
    }
    for (const sx of [-22.51, -19.89] as const) {
      expect(hasTrussVertexNear(sx, 0.58, -27.0, 0.06)).toBe(true);
      for (const t of postSteps) {
        expect(hasTrussVertexNear(sx, 0.02 + 3.2 * t, -27.0 + 13.0 * t, 0.06)).toBe(true);
      }
    }
    stylized.dispose();

    const classic = buildMapScene('snow_base', atlas, 'classic');
    expect(classic.meshCount).toBe(22);
    for (const child of classic.group.children) {
      const m = child as THREE.Mesh;
      expect(m.castShadow).toBe(false);
      expect(m.receiveShadow).toBe(false);
    }
    classic.dispose();

    expect(SNOW_BASE_HERO_SHOT_PRESET.width).toBe(1280);
    expect(SNOW_BASE_HERO_SHOT_PRESET.height).toBe(720);
    expect(SNOW_BASE_HERO_SHOT_PRESET.fovDeg).toBe(40);
    expect(SNOW_BASE_HERO_SHOT_PRESET.far).toBe(320);
    expect(SNOW_BASE_HERO_SHOT_PRESET.cameraPosition).toEqual([-58.0, 44.0, 56.0]);
    expect(SNOW_BASE_HERO_SHOT_PRESET.cameraLookAt).toEqual([-2.0, 2.8, -2.0]);
    expect(SNOW_BASE_HERO_SHOT_PRESET.operators).toHaveLength(4);
    atlas.dispose();
  });

  it('KARLI ASKERİ ÜS ses yüzeyleri, minimap, CarbonSceneBg, CreateLobbyModal ve WaitingLobbyView ile tam uyumludur', () => {
    expect(resolveColliderSurface('snow_steel_truss')).toBe('metal');
    expect(resolveColliderSurface('snow_catwalk_grate')).toBe('metal');
    expect(resolveColliderSurface('snow_ramp_tread')).toBe('metal');
    expect(resolveColliderSurface('snow_container_navy')).toBe('metal');
    expect(resolveColliderSurface('snow_container_red')).toBe('metal');
    expect(resolveColliderSurface('snow_ground')).toBe('asphalt');
    expect(resolveColliderSurface('snow_asphalt_road')).toBe('asphalt');
    expect(resolveColliderSurface('snow_concrete_wall')).toBe('asphalt');
    expect(resolveColliderSurface('snow_bunker_floor')).toBe('asphalt');
    expect(resolveColliderSurface('snow_bunker_wall')).toBe('asphalt');
    expect(resolveColliderSurface('snow_wood_crate')).toBe('asphalt');
    expect(resolveColliderSurface('snow_sandbag')).toBe('asphalt');
    expect(resolveColliderSurface('snow_spawn_red')).toBe('asphalt');
    expect(resolveColliderSurface('snow_spawn_blue')).toBe('asphalt');

    const snowDef = getMapDefinition('snow_base');
    const minimap = new MinimapRenderer(snowDef);
    expect(minimap.getMapId()).toBe('snow_base');
    expect(minimap.getRangeMeters()).toBe(36);

    const snowBg = renderToStaticMarkup(
      createElement(CarbonSceneBg, { variant: 'lobby', mapId: 'snow_base' })
    );
    expect(snowBg).toContain('src="/snow-base-hero-bg.webp"');

    const snowCreateMarkup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        initialMapId: 'snow_base',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(snowCreateMarkup).toContain('value="Kaptan - KARLI ASKERİ ÜS"');
    expect(snowCreateMarkup).toContain('4v4 · Toplam 8 oyuncu (Kırmızı vs Mavi)');

    const snowLobbyMarkup = renderToStaticMarkup(
      createElement(
        ToastProvider,
        null,
        createElement(
          SettingsProvider,
          null,
          createElement(
            SocketProvider,
            null,
            createElement(WaitingLobbyView, {
              room: {
                code: 'SN4400',
                name: 'Karlı Üs 4v4',
                mapId: 'snow_base',
                matchMode: 'team_deathmatch',
                format: '4v4',
                endCondition: 'kills_50',
                gameMode: 'standard',
                botDifficulty: 'medium',
                status: 'waiting',
                hasPassword: false,
                hostId: 'p1',
                maxTeamSize: 4,
                players: [
                  {
                    id: 'p1',
                    nickname: 'Kaptan',
                    role: 'red',
                    weaponId: 'rifle',
                    operatorId: 'kaplan',
                    isHost: true,
                    isBot: false,
                    ping: 20,
                    joinedAt: 1000,
                  },
                ],
                chat: [],
                createdAt: 1000,
              },
              playerId: 'p1',
              preferredWeapon: 'rifle',
              preferredOperator: 'kaplan',
              onWeaponChange: () => undefined,
              onOperatorChange: () => undefined,
              onLeave: () => undefined,
            })
          )
        )
      )
    );
    expect(snowLobbyMarkup).toContain('src="/snow-base-hero-bg.webp"');
    expect(snowLobbyMarkup).toContain('open-room-map-badge is-snow');
    expect(snowLobbyMarkup).toContain('>KARLI ASKERİ ÜS<');

    const audioSource = readFileSync(new URL('../AudioEngine.ts', import.meta.url), 'utf8');
    expect(audioSource).toContain("mapId === 'desert' || mapId === 'snow_base'");
    expect(audioSource).toContain('AMBIENCE_GAIN_SNOW_BASE');
  });
});

describe('v1.6.1 & v1.7.0 Çoklu Harita Helikopterle İple İniş (abandoned_port, desert, snow_base)', () => {
  it('HELI_INTRO_MAP_IDS, hasHeliIntro, getHeliIntroPads ve getHeliDropSlots sözleşmesini doğrular', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(HELI_INTRO_MAP_IDS).toEqual(['abandoned_port', 'desert', 'snow_base']);
    expect(hasHeliIntro('abandoned_port')).toBe(true);
    expect(hasHeliIntro('desert')).toBe(true);
    expect(hasHeliIntro('snow_base')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);

    const portPads = getHeliIntroPads('abandoned_port');
    expect(portPads.redHelipadCenter.z).toBeCloseTo(-54.25, 2);
    expect(portPads.blueHelipadCenter.z).toBeCloseTo(54.25, 2);

    const desertPads = getHeliIntroPads('desert');
    expect(desertPads.redHelipadCenter.x).toBeCloseTo(-37.5, 2);
    expect(desertPads.redHelipadCenter.z).toBeCloseTo(-53.0, 2);
    expect(desertPads.blueHelipadCenter.x).toBeCloseTo(37.5, 2);
    expect(desertPads.blueHelipadCenter.z).toBeCloseTo(53.0, 2);

    const snowPads = getHeliIntroPads('snow_base');
    expect(snowPads.redHelipadCenter.x).toBeCloseTo(-37.5, 2);
    expect(snowPads.redHelipadCenter.z).toBeCloseTo(-53.0, 2);
    expect(snowPads.blueHelipadCenter.x).toBeCloseTo(37.5, 2);
    expect(snowPads.blueHelipadCenter.z).toBeCloseTo(53.0, 2);

    for (const mapId of ['abandoned_port', 'desert', 'snow_base'] as const) {
      const slots = getHeliDropSlots(mapId);
      expect(slots.red).toHaveLength(8);
      expect(slots.blue).toHaveLength(8);
      const poseRed = evaluateHeliIntroPose('red', 0, 8.0, mapId);
      const poseBlue = evaluateHeliIntroPose('blue', 0, 8.0, mapId);
      const pads = getHeliIntroPads(mapId);
      expect(poseRed.phase).toBe('descending');
      expect(poseRed.helicopter.z).toBeCloseTo(pads.redHelipadCenter.z, 2);
      expect(poseBlue.helicopter.z).toBeCloseTo(pads.blueHelipadCenter.z, 2);
    }
  });

  it('HeliIntroScene haritaya göre pist pozisyonu, 16 downwash parçacığı, sürgülü kapı, atlama ışığı ve harici bom halat ankrajını uygular', () => {
    expect(getHeliDownwashColor('abandoned_port')).toBe(0xc8beac);
    expect(getHeliDownwashColor('desert')).toBe(0xdfb67e);
    expect(getHeliDownwashColor('snow_base')).toBe(0xe4effa);

    const cases = [
      { mapId: 'abandoned_port' as const, redX: 0, redZ: -54.25, blueX: 0, blueZ: 54.25, dustHex: 0xc8beac },
      { mapId: 'desert' as const, redX: -37.5, redZ: -53.0, blueX: 37.5, blueZ: 53.0, dustHex: 0xdfb67e },
      { mapId: 'snow_base' as const, redX: -37.5, redZ: -53.0, blueX: 37.5, blueZ: 53.0, dustHex: 0xe4effa },
    ];

    for (const tc of cases) {
      const scene = new HeliIntroScene(tc.mapId);
      const redPos = scene.getHelicopterPosition('red', 8.0);
      const bluePos = scene.getHelicopterPosition('blue', 8.0);
      expect(redPos.x).toBeCloseTo(tc.redX, 2);
      expect(redPos.z).toBeCloseTo(tc.redZ, 2);
      expect(bluePos.x).toBeCloseTo(tc.blueX, 2);
      expect(bluePos.z).toBeCloseTo(tc.blueZ, 2);

      // Faz 1 (t = 1.0 sn): sürgülü kapılar kapalı (0), atlama ışığı amber (0xf59e0b)
      scene.update(1.0, 0.016, { red: [0, 3], blue: [1] });
      const leftDoor = scene.group.getObjectByName('heli_door_left_red');
      const rightDoor = scene.group.getObjectByName('heli_door_right_red');
      const jumpLight = scene.group.getObjectByName('heli_jump_light_red') as THREE.Mesh | undefined;
      expect(leftDoor).toBeDefined();
      expect(rightDoor).toBeDefined();
      expect(jumpLight).toBeDefined();
      expect(leftDoor!.position.z).toBeCloseTo(0, 3);
      expect((jumpLight!.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xf59e0b);

      // Faz 3 (t = 8.0 sn): kapılar 4.95 m geriye kaymış, atlama ışığı yeşil (0x22c55e), halat ±2.35 m dış bomda
      scene.update(8.0, 0.016, { red: [0, 3], blue: [1] });
      const redUnit = scene.group.getObjectByName('heli_unit_red');
      const blueUnit = scene.group.getObjectByName('heli_unit_blue');
      expect(redUnit?.position.z).toBeCloseTo(tc.redZ, 2);
      expect(blueUnit?.position.z).toBeCloseTo(tc.blueZ, 2);
      expect(leftDoor!.position.z).toBeCloseTo(4.95, 2);
      expect(rightDoor!.position.z).toBeCloseTo(4.95, 2);
      expect((jumpLight!.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0x22c55e);

      const ropeRed0 = scene.group.getObjectByName('heli_rope_red_0');
      const ropeRed4 = scene.group.getObjectByName('heli_rope_red_4');
      expect(ropeRed0?.visible).toBe(true);
      expect(ropeRed4?.visible).toBe(false);
      // Harici bom mesafesi: |ropeZ - padZ| ≈ 2.35 m (gövde ±1.72 ve kızak ±1.78 tamamen dışı)
      expect(Math.abs(ropeRed0!.position.z - tc.redZ)).toBeGreaterThan(2.15);

      // 16 downwash parçacığı (8 iç + 8 dış halka)
      const dustRed0 = scene.group.getObjectByName('heli_dust_red_0') as THREE.Mesh | undefined;
      const dustRed15 = scene.group.getObjectByName('heli_dust_red_15') as THREE.Mesh | undefined;
      const dustBlue0 = scene.group.getObjectByName('heli_dust_blue_0') as THREE.Mesh | undefined;
      expect(dustRed0).toBeDefined();
      expect(dustRed15).toBeDefined();
      expect(dustBlue0).toBeDefined();
      expect((dustRed0!.material as THREE.MeshBasicMaterial).color.getHex()).toBe(tc.dustHex);
      expect((dustBlue0!.material as THREE.MeshBasicMaterial).color.getHex()).toBe(tc.dustHex);

      // 18.5 sn (exfilEndSec) bitiminde sahne gizlenir
      scene.update(PORT_HELI_INTRO_CONFIG.exfilEndSec, 0.016, { red: [0], blue: [0] });
      expect(scene.isFinished(PORT_HELI_INTRO_CONFIG.exfilEndSec)).toBe(true);
      expect(scene.group.visible).toBe(false);

      scene.dispose();
    }
  });

  it('MatchHud intro operasyon başlığını haritaya göre dinamik çizer ve GameEngine/GameView hasHeliIntro kullanır', () => {
    const renderIntroBanner = (mapId?: 'abandoned_port' | 'desert' | 'snow_base') =>
      renderToStaticMarkup(
        createElement(MatchHud, {
          hud: makeTestHud({
            mode: 'multiplayer',
            introActive: true,
            introRemainingMs: 5400,
            introTotalMs: 12500,
            introPhase: 'step_out',
          }),
          pingMs: 22,
          showPerformanceHud: false,
          killFeed: [],
          floatingDamages: [],
          healToast: null,
          localPlayerId: 'local',
          overtimeBannerVisible: false,
          combatStartBannerVisible: false,
          isFullscreen: false,
          isTablet: false,
          isPhone: false,
          scoreboardOpen: false,
          minimapVisible: true,
          mapId,
          onToggleFullscreen: () => undefined,
          onOpenMenu: () => undefined,
          onToggleScoreboard: () => undefined,
        })
      );

    expect(renderIntroBanner('abandoned_port')).toContain('TERK EDİLMİŞ LİMAN · HAVA İNDİRME');
    expect(renderIntroBanner('desert')).toContain('TARİHİ KASABA · HAVA İNDİRME');
    expect(renderIntroBanner('snow_base')).toContain('KARLI ASKERİ ÜS · HAVA İNDİRME');
    expect(renderIntroBanner(undefined)).toContain('TERK EDİLMİŞ LİMAN · HAVA İNDİRME');
    expect(renderIntroBanner('desert')).toContain('Kapıdan dışarı adım atılıyor · Halata tutun!');

    expect(getDefaultMapSurface('avm_food_court')).toBe('tile');
    expect(getDefaultMapSurface('abandoned_port')).toBe('asphalt');
    expect(getDefaultMapSurface('desert')).toBe('asphalt');
    expect(getDefaultMapSurface('snow_base')).toBe('asphalt');

    const gameViewSource = readFileSync(
      new URL('../../components/GameView.tsx', import.meta.url),
      'utf8'
    );
    expect(gameViewSource).toContain('hasHeliIntro(initialSnapshot.mapId)');
    expect(gameViewSource).not.toContain("initialSnapshot?.mapId === 'abandoned_port'");

    const engineSource = readFileSync(
      new URL('../GameEngine.ts', import.meta.url),
      'utf8'
    );
    expect(engineSource).toContain('if (!hasHeliIntro(this.mapDef.id)) return;');
    expect(engineSource).toContain('new HeliIntroScene(this.mapDef.id)');
    expect(engineSource).toContain('this.audio.playLandingImpact(0.95, {');
    expect(engineSource).toContain('surface: getDefaultMapSurface(this.mapDef.id)');
  });
});

describe('v1.8.5 11 Eklemli Taktik Kare CharacterRig, Pürüzsüz Rampalar (smoothRamps) & Köşe Üs Minimap (spawnZones)', () => {
  it('CharacterRig 11 eklem hiyerarşisini, canlı stilize pah+kontur <-> klasik blok geometri takasını ve diz/dirsek/bel esnek animasyonlarını uygular', () => {
    const atlas = makeMockAtlas();
    const rig = new CharacterRig(atlas, 'red', 'Kaplan', false, false, 'kaplan', 'stylized', true);

    // 1. 11 eklem + weaponSocket hiyerarşisi
    const pelvis = rig.root.getObjectByName('pelvis-pivot')!;
    const leftHip = rig.root.getObjectByName('left-hip-pivot')!;
    const leftKnee = rig.root.getObjectByName('left-knee-pivot')!;
    const rightHip = rig.root.getObjectByName('right-hip-pivot')!;
    const rightKnee = rig.root.getObjectByName('right-knee-pivot')!;
    const upper = rig.root.getObjectByName('upper-root')!;
    const head = rig.root.getObjectByName('head-pivot')!;
    const leftShoulder = rig.root.getObjectByName('left-shoulder-pivot')!;
    const leftElbow = rig.root.getObjectByName('left-elbow-pivot')!;
    const rightShoulder = rig.root.getObjectByName('right-shoulder-pivot')!;
    const rightElbow = rig.root.getObjectByName('right-elbow-pivot')!;
    const weaponSocket = rig.root.getObjectByName('weapon-socket')!;

    for (const node of [
      pelvis,
      leftHip,
      leftKnee,
      rightHip,
      rightKnee,
      upper,
      head,
      leftShoulder,
      leftElbow,
      rightShoulder,
      rightElbow,
      weaponSocket,
    ]) {
      expect(node).toBeDefined();
    }

    // 2. Canlı geometri takası (stylized oval !== classic blok, geri dönünce aynı önbellekli geometri)
    const collectGeos = () => {
      const set = new Set<THREE.BufferGeometry>();
      pelvis.traverse((o) => {
        if (o instanceof THREE.Mesh && o.parent !== weaponSocket && o.geometry.userData?.sharedRigGeometry) {
          set.add(o.geometry);
        }
      });
      return set;
    };
    const stylizedGeos = collectGeos();
    rig.setVisualStyle('classic', atlas, true);
    const classicGeos = collectGeos();
    expect(classicGeos.size).toBeGreaterThan(0);
    let overlapCount = 0;
    for (const g of stylizedGeos) {
      if (classicGeos.has(g)) overlapCount += 1;
    }
    expect(overlapCount).toBe(0);
    rig.setVisualStyle('stylized', atlas, true);
    const restoredGeos = collectGeos();
    expect(restoredGeos.size).toBe(stylizedGeos.size);
    for (const g of stylizedGeos) {
      expect(restoredGeos.has(g)).toBe(true);
    }

    // 3. Gerçek çömelme: bacak scale.y ezmesi YOK (=== 1), pelvis iner, dizler anatomik bükülür (< -0.9)
    rig.update(0.5, {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      speedHoriz: 0,
      isCrouching: true,
      isGrounded: true,
      isAlive: true,
      spawnProtected: false,
    });
    expect(leftHip.scale.y).toBe(1);
    expect(rightHip.scale.y).toBe(1);
    expect(pelvis.position.y).toBeLessThan(0.5);
    expect(leftKnee.rotation.x).toBeLessThan(-0.9);
    expect(rightKnee.rotation.x).toBeLessThan(-0.9);

    // 4. Koşu + Strafe yatışı + Zıplama + İniş süspansiyonu + Silah geri tepmesi + Helikopter halat tutuşu
    rig.update(0.4, {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      vx: 4.5,
      vz: -3.0,
      speedHoriz: 5.4,
      isCrouching: false,
      isGrounded: true,
      isAlive: true,
      spawnProtected: false,
    });
    expect(upper.rotation.z).toBeLessThan(-0.02); // sağa strafe'te gövde sola hafif yatar

    const prevElbow = rightElbow.rotation.x;
    rig.triggerMuzzleFlash();
    rig.update(0.03, {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      speedHoriz: 0,
      isCrouching: false,
      isGrounded: true,
      isAlive: true,
      spawnProtected: false,
    });
    expect(rightElbow.rotation.x).toBeGreaterThan(prevElbow);

    // Helikopter halat tutuşu: kollar yukarı kalkar, dizler bükülür, silah gizlenir
    rig.update(0.5, {
      x: 0,
      y: 8,
      z: 0,
      yaw: 0,
      pitch: 0,
      speedHoriz: 0,
      isCrouching: false,
      isGrounded: false,
      isAlive: true,
      spawnProtected: false,
      heliIntro: {
        active: true,
        phase: 'descending',
        ropeGripActive: true,
        landingImpact01: 0,
      },
    });
    expect(weaponSocket.visible).toBe(false);
    expect(leftShoulder.rotation.x).toBeGreaterThan(1.4);
    expect(rightShoulder.rotation.x).toBeGreaterThan(1.4);
    expect(leftElbow.rotation.x).toBeGreaterThan(1.0);
    expect(leftKnee.rotation.x).toBeLessThan(-0.65);

    rig.dispose();
    atlas.dispose();
  });

  it('MapBuilder smoothRamps pürüzsüz eğimli yüzey normalleri üretir ve MinimapRenderer 105×130 m köşe spawnZones çizer', () => {
    const desertAtlas = makeMockAtlas();
    const desertScene = buildMapScene('desert', desertAtlas, 'stylized');
    const desertRampMesh = desertScene.group.getObjectByName('map_batch_desert_stone_stair') as THREE.Mesh;
    expect(desertRampMesh).toBeDefined();
    const dNorm = desertRampMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    let desertSlopedVerts = 0;
    for (let i = 0; i < dNorm.count; i += 1) {
      const ny = dNorm.getY(i);
      const nz = Math.abs(dNorm.getZ(i));
      if (ny > 0.5 && ny < 0.998 && nz > 0.05) {
        desertSlopedVerts += 1;
      }
    }
    expect(desertSlopedVerts).toBeGreaterThan(0);
    desertScene.dispose();
    desertAtlas.dispose();

    const snowAtlas = makeMockAtlas();
    const snowScene = buildMapScene('snow_base', snowAtlas, 'stylized');
    const snowRampMesh = snowScene.group.getObjectByName('map_batch_snow_ramp_tread') as THREE.Mesh;
    expect(snowRampMesh).toBeDefined();
    const sNorm = snowRampMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    let snowSlopedVerts = 0;
    for (let i = 0; i < sNorm.count; i += 1) {
      const ny = sNorm.getY(i);
      const nz = Math.abs(sNorm.getZ(i));
      if (ny > 0.5 && ny < 0.998 && nz > 0.05) {
        snowSlopedVerts += 1;
      }
    }
    expect(snowSlopedVerts).toBeGreaterThan(0);
    snowScene.dispose();
    snowAtlas.dispose();

    // MinimapRenderer spawnZones: NW Kırmızı & SE Mavi köşe dikdörtgenlerini çizer + 105×130 m katalog metni
    const snowDef = getMapDefinition('snow_base');
    expect(snowDef.spawnZones).toBeDefined();
    const minimap = new MinimapRenderer(snowDef);
    const strokeRectSpy = vi.fn();
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      setTransform: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: strokeRectSpy,
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillText: vi.fn(),
    };
    const mockCanvas = {
      clientWidth: 168,
      clientHeight: 168,
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    } as unknown as HTMLCanvasElement;
    minimap.render(mockCanvas, {
      mode: 'multiplayer',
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
    });
    expect(strokeRectSpy).toHaveBeenCalledWith(-52.5, -65, 30, 24);
    expect(strokeRectSpy).toHaveBeenCalledWith(22.5, 41, 30, 24);

    expect(MAP_CATALOG.find((m) => m.id === 'desert')?.badgeTitle).toBe('TARİHİ KASABA · 105×130 m');
    expect(MAP_CATALOG.find((m) => m.id === 'snow_base')?.badgeTitle).toBe('KARLI ASKERİ ÜS · 105×130 m');
  });
});

describe('v1.8.5 Bayrak Taşıma (CTF), Ortogonal Oyun Modu × Maç Varyantı & Sniper Modu', () => {
  it('paylaşımlı v1.8.5 sözleşmesi, 4 harita CTF koordinatları ve Sniper Modu ekipman kilidi doğru çalışır', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(MATCH_MODES).toEqual(['team_deathmatch', 'capture_the_flag']);
    expect(DEFAULT_MATCH_MODE).toBe('team_deathmatch');
    expect(MATCH_MODE_LABELS.capture_the_flag).toBe('Bayrak Taşıma');
    expect(MATCH_MODE_SHORT_LABELS.capture_the_flag).toBe('BAYRAK');
    expect(isValidMatchMode('capture_the_flag')).toBe(true);
    expect(isValidMatchMode('bomb_defusal')).toBe(false);
    expect(CTF_END_CONDITIONS).toEqual(['flags_3', 'flags_5']);
    expect(DEFAULT_CTF_END_CONDITION).toBe('flags_3');
    expect(CTF_CONFIG.pickupRadiusMeters).toBe(2.0);
    expect(CTF_CONFIG.dropReturnSeconds).toBe(20.0);
    expect(CTF_CONFIG.carrierSpeedMultiplier).toBe(0.9);
    expect(CTF_CONFIG.enemyCarrierPingIntervalMs).toBe(2000);
    expect(getDefaultEndConditionForMode('capture_the_flag', '6v6')).toBe('flags_3');
    expect(isModeSupportedEndCondition('capture_the_flag', '2v2', 'flags_5')).toBe(true);
    expect(isModeSupportedEndCondition('capture_the_flag', '2v2', 'kills_25')).toBe(false);

    // Katalogda 2 aktif mod (TDM + Bayrak Taşıma) ve 1 yakında (Bomba Kurma)
    expect(ACTIVE_GAME_MODES.map((m) => m.id)).toEqual(['team_deathmatch', 'capture_the_flag']);
    expect(UPCOMING_GAME_MODES.map((m) => m.id)).toEqual(['bomb_defusal']);

    // 4 haritanın tamamında futureObjectives.ctf mevcut
    for (const mapId of MAP_IDS) {
      const def = getMapDefinition(mapId);
      expect(def.futureObjectives?.ctf).toBeDefined();
      expect(def.futureObjectives?.ctf.flagRed.radiusMeters).toBe(2.0);
      expect(def.futureObjectives?.ctf.flagBlue.radiusMeters).toBe(2.0);
    }

    // Sniper Modu kilitleri
    expect(getLockedWeaponForGameMode('sniper_only')).toBe('sniper');
    expect(getLockedWeaponForGameMode('shotgun_only')).toBe('shotgun');
    expect(getLockedWeaponForGameMode('standard')).toBeNull();
    expect(isRestrictedGameMode('sniper_only')).toBe(true);
    expect(isSlotAllowedInGameMode('sniper_only', 'primary')).toBe(true);
    expect(isSlotAllowedInGameMode('sniper_only', 'knife')).toBe(true);
    expect(isSlotAllowedInGameMode('sniper_only', 'pistol')).toBe(false);
    expect(isSlotAllowedInGameMode('sniper_only', 'grenade')).toBe(false);
    expect(getAvailableEquipmentSlots(1, 'sniper_only')).toEqual(['primary', 'knife']);
    expect(cycleEquipmentSlot('primary', 1, 1, 'sniper_only')).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 1, 'sniper_only')).toBe('primary');

    // WeaponCardGrid & DeathOverlay & DeployOverlay & MatchHud & TabletTouchControls (sniper_only)
    const gridMarkup = renderToStaticMarkup(
      createElement(WeaponCardGrid, {
        selectedWeaponId: 'rifle',
        gameMode: 'sniper_only',
        onSelect: () => undefined,
        showHotkeys: true,
      })
    );
    expect(gridMarkup).toContain('Sniper Modu (Sadece Sniper)');
    expect(gridMarkup).toContain('Barrett M82');
    expect(gridMarkup).toContain('badge-variant-sniper');
    expect((gridMarkup.match(/is-mode-locked/g) ?? []).length).toBe(3);

    const deathMarkup = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 3200,
        lastDeath: null,
        selectedWeaponId: 'sniper',
        gameMode: 'sniper_only',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathMarkup).toContain('Sniper Modu · Yalnızca Barrett M82 aktif');

    const deployMarkup = renderToStaticMarkup(
      createElement(DeployOverlay, {
        selectedWeaponId: 'sniper',
        gameMode: 'sniper_only',
        deployRemainingMs: 4000,
        deploying: false,
        onSelectWeapon: () => undefined,
        onDeploy: () => undefined,
      })
    );
    expect(deployMarkup).toContain('badge-variant-sniper');
    expect(deployMarkup).toContain('Sniper Modu');

    const sniperHudMarkup = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          gameMode: 'sniper_only',
          weaponId: 'sniper',
          pendingWeaponId: 'sniper',
          activeSlot: 'primary',
          grenades: 0,
        }),
        pingMs: 18,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        localPlayerId: 'p1',
        overtimeBannerVisible: false,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(sniperHudMarkup).toContain('[1]');
    expect(sniperHudMarkup).toContain('[3]');
    expect(sniperHudMarkup).not.toContain('[2]');
    expect(sniperHudMarkup).not.toContain('[4]');
    expect(sniperHudMarkup).not.toContain('[4/G]');

    const sniperTouchMarkup = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        visible: true,
        mode: 'multiplayer',
        gameMode: 'sniper_only',
        isCrouching: false,
        activeSlot: 'primary',
        grenades: 0,
        hp: 100,
        maxHp: 100,
        healCharges: 1,
        isHealing: false,
        canReload: false,
        isReloading: false,
        onMoveChange: () => undefined,
        onLookDelta: () => undefined,
        onFireChange: () => undefined,
        onAdsChange: () => undefined,
        onJumpChange: () => undefined,
        onToggleCrouch: () => undefined,
        onReload: () => undefined,
        onHeal: () => undefined,
        onSelectSlot: () => undefined,
      })
    );
    expect(sniperTouchMarkup).not.toContain('M1911');
    expect(sniperTouchMarkup).not.toContain('💣');
  });

  it('CTF taşıyıcı %10 hız cezası (×0.90) getSlotMoveSpeedMultiplier ve LocalPredictionController.reconcile ile birebir uygulanır', () => {
    expect(getSlotMoveSpeedMultiplier('rifle', 'primary', true)).toBeCloseTo(0.9, 5);
    expect(getSlotMoveSpeedMultiplier('sniper', 'primary', true)).toBeCloseTo(0.75 * 0.9, 5);
    expect(getSlotMoveSpeedMultiplier('rifle', 'knife', true)).toBeCloseTo(1.2 * 0.9, 5);

    const ctrl = new LocalPredictionController(makePhysicsState());
    ctrl.reconcile(
      makeNetPlayer({
        activeSlot: 'primary',
        weaponId: 'rifle',
        carryingFlag: 'blue',
      })
    );
    expect(ctrl.getState().moveSpeedMultiplier).toBeCloseTo(0.9, 5);

    ctrl.reconcile(
      makeNetPlayer({
        activeSlot: 'primary',
        weaponId: 'sniper',
        carryingFlag: 'blue',
      })
    );
    expect(ctrl.getState().moveSpeedMultiplier).toBeCloseTo(0.675, 5);
  });

  it('CtfFlagVisuals 4 haritada beacon tavanını korur, düşmüş bayrak eğimi/ışığını açar ve CharacterRig sırt bayrağı iki stilde de çalışır', () => {
    const avmVisuals = new CtfFlagVisuals(getMapDefinition('avm_food_court'));
    expect(avmVisuals.getBaseBeaconHeight('red')).toBeLessThanOrEqual(5.6);
    expect(avmVisuals.getBaseBeaconHeight('blue')).toBeLessThanOrEqual(5.6);

    const ctfState: CtfStateNet = {
      targetFlags: 3,
      redFlag: {
        team: 'red',
        status: 'dropped',
        baseX: 0,
        baseY: 0,
        baseZ: -22.75,
        x: 4,
        y: 0,
        z: -5,
        carrierId: null,
        carrierName: null,
        dropReturnRemainingMs: 12000,
      },
      blueFlag: {
        team: 'blue',
        status: 'carried',
        baseX: 0,
        baseY: 0,
        baseZ: 22.75,
        x: 2,
        y: 0,
        z: 10,
        carrierId: 'p1',
        carrierName: 'Kaptan',
        dropReturnRemainingMs: 0,
      },
    };
    avmVisuals.update(ctfState, 0.016, false);

    const redBundle = avmVisuals.getFlagBundleState('red');
    expect(redBundle.flagVisible).toBe(true);
    expect(redBundle.baseBeaconVisible).toBe(false);
    expect(redBundle.dropBeamVisible).toBe(true);
    expect(redBundle.dropRingVisible).toBe(true);
    expect(redBundle.poleTiltZ).toBeCloseTo(0.35, 2);

    const blueBundle = avmVisuals.getFlagBundleState('blue');
    expect(blueBundle.flagVisible).toBe(false);
    expect(blueBundle.baseBeaconVisible).toBe(false);
    avmVisuals.dispose();

    const snowVisuals = new CtfFlagVisuals(getMapDefinition('snow_base'));
    expect(snowVisuals.getBaseBeaconHeight('red')).toBe(14.0);
    snowVisuals.dispose();

    // CharacterRig flagSocket hem stylized hem classic modda korunur (document stub ile)
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') return {};
        const ctx = {
          fillStyle: '' as string | object,
          strokeStyle: '',
          lineWidth: 1,
          font: '',
          textBaseline: 'alphabetic',
          textAlign: 'start',
          clearRect: () => undefined,
          createLinearGradient: () => ({ addColorStop: () => undefined }),
          fillRect: () => undefined,
          strokeRect: () => undefined,
          beginPath: () => undefined,
          roundRect: () => undefined,
          fill: () => undefined,
          stroke: () => undefined,
          moveTo: () => undefined,
          lineTo: () => undefined,
          closePath: () => undefined,
          save: () => undefined,
          restore: () => undefined,
          measureText: (text: string) => ({ width: text.length * 10 }),
          fillText: () => undefined,
        };
        return {
          width: 0,
          height: 0,
          getContext: (type: string) => (type === '2d' ? ctx : null),
        };
      },
    });

    const atlas = makeMockAtlas();
    let rig: CharacterRig | null = null;
    try {
      rig = new CharacterRig(atlas, 'red', 'Kaptan', true, false, 'kaplan', 'stylized');
      const socket = rig.root.getObjectByName('flag-socket');
      expect(socket).toBeDefined();
      expect(socket?.visible).toBe(false);
      rig.setCarriedFlag('blue');
      expect(rig.getCarriedFlag()).toBe('blue');
      expect(socket?.visible).toBe(true);
      rig.setVisualStyle('classic', atlas, false);
      expect(rig.root.getObjectByName('flag-socket')?.visible).toBe(true);
      rig.setCarriedFlag(null);
      expect(socket?.visible).toBe(false);
    } finally {
      rig?.dispose();
      vi.unstubAllGlobals();
    }

    // Headless ortamda (document tanımsız) isTeammate=true güvenli fallback ile patlamaz
    const headlessRig = new CharacterRig(atlas, 'blue', 'Bot', true, true, 'kurt', 'stylized');
    expect(headlessRig.root.getObjectByName('flag-socket')).toBeDefined();
    headlessRig.dispose();
    atlas.dispose();
  });

  it('CTF Modalları, Bekleme Lobisi, MatchHud, MinimapRenderer, Skor/Maç Sonu ve CTF sesleri eksiksiz çalışır', () => {
    const ctfCreateMarkup = renderToStaticMarkup(
      createElement(CreateLobbyModal, {
        open: true,
        nickname: 'Kaptan',
        initialMatchMode: 'capture_the_flag',
        onClose: () => undefined,
        onSubmit: async () => ({ ok: true }),
      })
    );
    expect(ctfCreateMarkup).toContain('3 Bayrak');
    expect(ctfCreateMarkup).toContain('5 Bayrak');
    expect(ctfCreateMarkup).toContain('Altın Bayrak');

    const ctfLobbyRoom = {
      code: 'CTF180',
      name: 'Bayrak Operasyonu',
      mapId: 'desert' as const,
      matchMode: 'capture_the_flag' as const,
      format: '4v4' as const,
      endCondition: 'flags_3' as const,
      gameMode: 'sniper_only' as const,
      botDifficulty: 'medium' as const,
      status: 'waiting' as const,
      hasPassword: false,
      hostId: 'p1',
      maxTeamSize: 4,
      players: [
        {
          id: 'p1',
          nickname: 'Kaptan',
          role: 'red' as const,
          weaponId: 'sniper' as const,
          operatorId: 'sahin' as const,
          isHost: true,
          isBot: false,
          ping: 20,
          joinedAt: 1000,
        },
      ],
      chat: [],
      createdAt: 1000,
    };
    const renderCtfLobby = (endCondition: 'flags_3' | 'flags_5') =>
      renderToStaticMarkup(
        createElement(
          ToastProvider,
          null,
          createElement(
            SettingsProvider,
            null,
            createElement(
              SocketProvider,
              null,
              createElement(WaitingLobbyView, {
                room: {
                  ...ctfLobbyRoom,
                  endCondition,
                },
                playerId: 'p1',
                preferredWeapon: 'sniper',
                preferredOperator: 'sahin',
                onWeaponChange: () => undefined,
                onOperatorChange: () => undefined,
                onLeave: () => undefined,
              })
            )
          )
        )
      );
    const ctfLobbyMarkup = renderCtfLobby('flags_3');
    expect(ctfLobbyMarkup).toContain('badge-mode-ctf');
    expect(ctfLobbyMarkup).toContain('badge-variant-sniper');
    expect(ctfLobbyMarkup).toContain('3 BAYRAK');
    expect(ctfLobbyMarkup).toContain('5 BAYRAK');
    expect(ctfLobbyMarkup).toContain('15 dk tavan · Eşitlikte Altın Bayrak');
    expect(ctfLobbyMarkup).toContain('3 Bayrak · 15 dk tavan süre · Eşitlikte Altın Bayrak');
    expect(ctfLobbyMarkup).toContain('5 Bayrak · 20 dk tavan süre · Eşitlikte Altın Bayrak');

    const ctfLobbyFlags5Markup = renderCtfLobby('flags_5');
    expect(ctfLobbyFlags5Markup).toContain('20 dk tavan · Eşitlikte Altın Bayrak');
    expect(ctfLobbyFlags5Markup).toContain(
      'Bayrak Taşıma · 20 dk tavan · Eşitlikte Altın Bayrak'
    );

    // MatchHud CTF barı, taşıyıcı banner'ı, teslim engeli uyarısı & anonslar
    const ctfSnap: CtfStateNet = {
      targetFlags: 3,
      redFlag: {
        team: 'red',
        status: 'dropped',
        baseX: -37.5,
        baseY: 0,
        baseZ: -53,
        x: -10,
        y: 0,
        z: -12,
        carrierId: null,
        carrierName: null,
        dropReturnRemainingMs: 14000,
      },
      blueFlag: {
        team: 'blue',
        status: 'carried',
        baseX: 37.5,
        baseY: 0,
        baseZ: 53,
        x: -36,
        y: 0,
        z: -52,
        carrierId: 'p1',
        carrierName: 'Kaptan',
        dropReturnRemainingMs: 0,
      },
    };
    const hudBlocked = renderToStaticMarkup(
      createElement(MatchHud, {
        hud: makeTestHud({
          mode: 'multiplayer',
          matchMode: 'capture_the_flag',
          gameMode: 'standard',
          scoreRed: 2,
          scoreBlue: 1,
          remainingSeconds: 462,
          targetFlags: 3,
          localTeam: 'red',
          carryingFlag: 'blue',
          ctf: ctfSnap,
          localBaseDistanceMeters: 2,
          ctfDeliveryBlocked: true,
        }),
        pingMs: 18,
        showPerformanceHud: false,
        killFeed: [],
        floatingDamages: [],
        healToast: null,
        ctfAnnouncement: formatCtfAnnouncement(
          {
            id: 'e1',
            kind: 'capture',
            flagTeam: 'blue',
            actorId: 'p1',
            actorName: 'Kaptan',
            actorTeam: 'red',
            scoreRed: 2,
            scoreBlue: 1,
            timestamp: 1000,
          },
          'red'
        ),
        localPlayerId: 'p1',
        overtimeBannerVisible: true,
        isFullscreen: false,
        isTablet: false,
        isPhone: false,
        scoreboardOpen: false,
        onToggleFullscreen: () => undefined,
        onOpenMenu: () => undefined,
        onToggleScoreboard: () => undefined,
      })
    );
    expect(hudBlocked).toContain('HEDEF: 3 BAYRAK');
    expect(hudBlocked).toContain('DÜŞTÜ · 14s');
    expect(hudBlocked).toContain('TAŞINIYOR · Kaptan');
    expect(hudBlocked).toContain('KENDİ BAYRAĞINI ÖNCE İADE ET');
    expect(hudBlocked).toContain('ALTIN BAYRAK — İLK BAYRAK TESLİMİNİ YAPAN TAKIM KAZANIR!');
    expect(hudBlocked).toContain('KIRMIZI TAKIM BAYRAK TESLİM ETTİ!');
    expect(hudBlocked).toContain('data-ctf-marker="red"');

    // MinimapRenderer CTF ping çizimi
    const minimap = new MinimapRenderer(getMapDefinition('avm_food_court'));
    const arcSpy = vi.fn();
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      setTransform: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: arcSpy,
      fill: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillText: vi.fn(),
    };
    const mockCanvas = {
      clientWidth: 168,
      clientHeight: 168,
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
    } as unknown as HTMLCanvasElement;
    minimap.render(mockCanvas, {
      mode: 'multiplayer',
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
      ctf: {
        localTeam: 'red',
        localCarryingFlag: null,
        clockMs: 500,
        redFlag: {
          team: 'red',
          status: 'carried',
          baseX: 0,
          baseZ: -22.75,
          x: 0,
          z: -10,
          isFriendlyCarrier: false,
          isLocalCarrier: false,
          dropReturnRemainingMs: 0,
          carrierPingX: 3,
          carrierPingZ: -4,
          carrierPingAgeMs: 400,
        },
        blueFlag: {
          team: 'blue',
          status: 'dropped',
          baseX: 0,
          baseZ: 22.75,
          x: -2,
          z: 5,
          isFriendlyCarrier: false,
          isLocalCarrier: false,
          dropReturnRemainingMs: 10000,
        },
      },
    });
    expect(arcSpy).toHaveBeenCalled();

    // ScoreboardOverlay & MatchEndOverlay CTF sütunları, MVP & Altın Bayrak
    const ctfStats: PlayerMatchStat[] = [
      {
        id: 'p1',
        nickname: 'Kaptan',
        team: 'red',
        kills: 6,
        deaths: 3,
        damageDealt: 800,
        kdRatio: 2.0,
        ping: 20,
        flagCaptures: 2,
        flagReturns: 1,
        ctfScore: computeCtfMvpScore({
          flagCaptures: 2,
          flagReturns: 1,
          kills: 6,
          deaths: 3,
          damageDealt: 800,
        }),
      },
      {
        id: 'p2',
        nickname: 'Mert',
        team: 'blue',
        kills: 10,
        deaths: 4,
        damageDealt: 1100,
        kdRatio: 2.5,
        ping: 25,
        flagCaptures: 0,
        flagReturns: 0,
      },
    ];
    const { sorted: ctfSorted, mvp: ctfMvp } = sortMatchStatsAndPickMvp(
      ctfStats,
      'red',
      'capture_the_flag'
    );
    expect(ctfMvp?.playerId).toBe('p1');
    expect(ctfMvp?.flagCaptures).toBe(2);
    expect(ctfMvp?.flagReturns).toBe(1);

    const sbCtfMarkup = renderToStaticMarkup(
      createElement(ScoreboardOverlay, {
        visible: true,
        room: {
          code: 'CTF180',
          name: 'Bayrak Arena',
          mapId: 'avm_food_court',
          matchMode: 'capture_the_flag',
          format: '2v2',
          endCondition: 'flags_3',
          gameMode: 'sniper_only',
          botDifficulty: 'medium',
          status: 'overtime',
          hasPassword: false,
          hostId: 'p1',
          maxTeamSize: 2,
          players: [],
          chat: [],
          createdAt: 1000,
        },
        snapshot: {
          serverTimeMs: 1000,
          mapId: 'avm_food_court',
          matchMode: 'capture_the_flag',
          status: 'overtime',
          scoreRed: 2,
          scoreBlue: 2,
          remainingSeconds: 0,
          elapsedSeconds: 600,
          isOvertime: true,
          targetKills: null,
          targetFlags: 3,
          endCondition: 'flags_3',
          gameMode: 'sniper_only',
          players: [
            makeNetPlayer({
              id: 'p1',
              nickname: 'Kaptan',
              team: 'red',
              flagCaptures: 2,
              flagReturns: 1,
              carryingFlag: 'blue',
            }),
          ],
          grenades: [],
        },
        localPlayerId: 'p1',
      })
    );
    expect(sbCtfMarkup).toContain('>Bayrak<');
    expect(sbCtfMarkup).toContain('>İade<');
    expect(sbCtfMarkup).toContain('ALTIN BAYRAK');
    expect(sbCtfMarkup).toContain('scoreboard-carrier-flag');
    expect(sbCtfMarkup).toContain('badge-variant-sniper');

    const endCtfMarkup = renderToStaticMarkup(
      createElement(MatchEndOverlay, {
        ended: {
          mapId: 'avm_food_court',
          matchMode: 'capture_the_flag',
          winnerTeam: 'red',
          isOvertimeWin: true,
          scoreRed: 3,
          scoreBlue: 2,
          durationSeconds: 615,
          format: '2v2',
          endCondition: 'flags_3',
          gameMode: 'sniper_only',
          mvp: ctfMvp,
          stats: ctfSorted,
          afkHostTimeoutSeconds: 15,
        },
        localPlayerId: 'p1',
        hostId: 'p1',
        returning: false,
        onReturnToLobby: () => undefined,
        onLeaveRoom: () => undefined,
      })
    );
    expect(endCtfMarkup).toContain('ALTIN BAYRAK İLE ZAFER');
    expect(endCtfMarkup).toContain('Bayrak Taşıma');
    expect(endCtfMarkup).toContain('Sniper Modu');
    expect(endCtfMarkup).toContain('>BAYRAK<');
    expect(endCtfMarkup).toContain('>İADE<');

    // AudioEngine CTF ses metotları mevcut ve güvenli çalışır
    const audio = new AudioEngine();
    expect(() => {
      audio.playCtfPickup(true);
      audio.playCtfPickup(false);
      audio.playCtfDrop();
      audio.playCtfReturn();
      audio.playCtfCapture(true);
      audio.playCtfCapture(false);
      audio.playCtfCarrierPing();
      audio.playCtfOvertime();
    }).not.toThrow();
  });

  it('4 haritada base-dışı ctfSpawnPoints korunur ve büyük haritalarda ilk helikopter inişi standart HELI_DROP_SLOTS noktasını kullanır', () => {
    // 4 haritanın tamamında takım başına 8 base-dışı CTF spawn slotu tanımlıdır (ölüm sonrası yeniden doğuş / AVM CTF)
    for (const mapId of MAP_IDS) {
      const def = getMapDefinition(mapId);
      expect(def.ctfSpawnPoints?.red).toHaveLength(8);
      expect(def.ctfSpawnPoints?.blue).toHaveLength(8);
    }

    // Büyük haritalarda (abandoned_port, desert, snow_base) standart 4 argümanlı evaluateHeliIntroPose
    // TDM ve CTF'de ortak olarak HELI_DROP_SLOTS noktalarına iner ve helikopter gövdesi pozu aynıdır
    const heliMaps = ['abandoned_port', 'desert', 'snow_base'] as const;
    for (const mapId of heliMaps) {
      const dropSlots = getHeliDropSlots(mapId);
      for (const team of ['red', 'blue'] as const) {
        const refHeliPose = evaluateHeliIntroPose(
          team,
          0,
          PORT_HELI_INTRO_CONFIG.durationSec,
          mapId
        ).helicopter;
        for (const slotIndex of [0, 3, 7]) {
          const dropSlot = dropSlots[team][slotIndex];
          const pose = evaluateHeliIntroPose(
            team,
            slotIndex,
            PORT_HELI_INTRO_CONFIG.durationSec,
            mapId
          );

          expect(pose.player.x).toBeCloseTo(dropSlot.x, 4);
          expect(pose.player.y).toBeCloseTo(dropSlot.y, 4);
          expect(pose.player.z).toBeCloseTo(dropSlot.z, 4);
          expect(pose.helicopter).toEqual(refHeliPose);
        }
      }
    }

    // GameEngine.ts statik sözleşme doğrulaması:
    // - getHeliIntroLandingSlot override'ı bulunmaz; tüm evaluateHeliIntroPose çağrıları 4 parametreli standart inişi kullanır
    const engineSource = readFileSync(new URL('../GameEngine.ts', import.meta.url), 'utf8');
    expect(engineSource).not.toContain('getHeliIntroLandingSlot');

    const heliPoseCalls = [
      ...engineSource.matchAll(/evaluateHeliIntroPose\(([^)]*)\)/g),
    ];
    expect(heliPoseCalls).toHaveLength(4);
    for (const match of heliPoseCalls) {
      const args = match[1]
        .split(',')
        .map((arg) => arg.trim())
        .filter((arg) => arg.length > 0);
      expect(args).toHaveLength(4);
      expect(args[3]).toBe('this.mapDef.id');
    }
  });
});

describe('v1.9.0 Hareket, Sprint/Stamina, BO7 Omnimovement Slide, G Bomba, 3P Slide Pozu, HUD Stamina & Tablet Kontrolleri', () => {
  it('computeSlideCameraRollRad yönlü ±7° roll, ADS yarı sönüm ve reducedMotion = 0 üretir', () => {
    expect(SLIDE_CAMERA_ROLL_RAD).toBeCloseTo((7 * Math.PI) / 180, 5);
    expect(SPRINT_FOV_BONUS_DEG).toBe(3);
    expect(SLIDE_FOV_BONUS_DEG).toBe(5);

    // İleri kayma (yaw = 0, slideDir = (0, -1)) -> tutarlı -7°
    expect(computeSlideCameraRollRad(0, 0, -1, 0, false)).toBeCloseTo(-SLIDE_CAMERA_ROLL_RAD, 5);
    // Sağa kayma (yaw = 0, right = (1, 0), slideDir = (1, 0)) -> -7°
    expect(computeSlideCameraRollRad(0, 1, 0, 0, false)).toBeCloseTo(-SLIDE_CAMERA_ROLL_RAD, 5);
    // Sola kayma (yaw = 0, slideDir = (-1, 0)) -> +7°
    expect(computeSlideCameraRollRad(0, -1, 0, 0, false)).toBeCloseTo(SLIDE_CAMERA_ROLL_RAD, 5);
    // ADS açıkken (adsBlend = 1) -> yarıya iner (±3.5°)
    expect(computeSlideCameraRollRad(0, -1, 0, 1, false)).toBeCloseTo(
      SLIDE_CAMERA_ROLL_RAD * 0.5,
      5
    );
    // reducedMotion -> daima 0
    expect(computeSlideCameraRollRad(0, -1, 0, 0, true)).toBe(0);
    expect(computeSlideCameraRollRad(0, 1, 0, 0.5, true)).toBe(0);
  });

  it('computeDynamicTargetFovDeg 75/78/80°, ADS önceliği ve reducedMotion kuralını uygular', () => {
    expect(computeDynamicTargetFovDeg(false, 1.25, false, false, false)).toBe(BASE_CAMERA_FOV_DEG);
    expect(computeDynamicTargetFovDeg(false, 1.25, true, false, false)).toBe(78);
    expect(computeDynamicTargetFovDeg(false, 1.25, false, true, false)).toBe(80);
    expect(computeDynamicTargetFovDeg(false, 1.25, true, true, false)).toBe(80);
    // ADS önceliklidir (kayarken bile ADS FOV uygulanır)
    expect(computeDynamicTargetFovDeg(true, 1.25, false, true, false)).toBeCloseTo(60, 4);
    expect(computeDynamicTargetFovDeg(true, 3.2, false, true, true)).toBeCloseTo(75 / 3.2, 4);
    // reducedMotion sprint/slide FOV bonusunu 0° yapar
    expect(computeDynamicTargetFovDeg(false, 1.25, true, false, true)).toBe(75);
    expect(computeDynamicTargetFovDeg(false, 1.25, false, true, true)).toBe(75);
  });

  it('resolveGrenadeToggleSlot G ile el bombası alma, önceki slota dönme, stok 0 ve kısıtlı mod no-op kurallarını uygular', () => {
    // Ana silahtan bombaya geçiş -> previous = 'primary'
    expect(resolveGrenadeToggleSlot('primary', 'primary', 1, 'standard')).toEqual({
      nextSlot: 'grenade',
      nextPreviousSlot: 'primary',
    });
    // Tabancadan bombaya geçiş -> previous = 'pistol'
    expect(resolveGrenadeToggleSlot('pistol', 'primary', 1, 'standard')).toEqual({
      nextSlot: 'grenade',
      nextPreviousSlot: 'pistol',
    });
    // Bombadayken tekrar G -> kaydedilen önceki slota ('pistol') geri döner
    expect(resolveGrenadeToggleSlot('grenade', 'pistol', 1, 'standard')).toEqual({
      nextSlot: 'pistol',
      nextPreviousSlot: 'pistol',
    });
    // Stok 0 iken bombaya geçemez (sessiz no-op)
    expect(resolveGrenadeToggleSlot('primary', 'primary', 0, 'standard')).toEqual({
      nextSlot: null,
      nextPreviousSlot: 'primary',
    });
    // Kısıtlı modlarda (shotgun_only / sniper_only) sessiz no-op
    expect(resolveGrenadeToggleSlot('primary', 'primary', 1, 'shotgun_only')).toEqual({
      nextSlot: null,
      nextPreviousSlot: 'primary',
    });
    expect(resolveGrenadeToggleSlot('primary', 'primary', 1, 'sniper_only')).toEqual({
      nextSlot: null,
      nextPreviousSlot: 'primary',
    });
  });

  it('CharacterRig 3P BO7 slide pozunu (pelvis ~0.34 m, arkaya yatık gövde +0.48, boy <= 1.25 m) ve sprint koşusunu uygular', () => {
    const atlas = makeMockAtlas();
    const rig = new CharacterRig(atlas, 'red', 'Kaplan', false, false, 'kaplan', 'stylized', false);

    // 1. 3P Slide pozu (~0.5 sn kararlı hâl)
    for (let i = 0; i < 30; i += 1) {
      rig.update(0.02, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: 7.5,
        isCrouching: false,
        isSprinting: false,
        isSliding: true,
        slideDirX: 0,
        slideDirZ: -1,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: true,
      });
    }

    const pelvis = rig.root.getObjectByName('pelvis-pivot')!;
    const upperRoot = rig.root.getObjectByName('upper-root')!;
    expect(pelvis.position.y).toBeCloseTo(0.34, 2);
    expect(upperRoot.rotation.x).toBeCloseTo(0.48, 2);

    // Toplam 3P kayma yüksekliği sunucu alçak hitbox'ıyla (<= 1.25 m) örtüşür
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const partBox = new THREE.Box3();
    const weaponSocket = rig.root.getObjectByName('weapon-socket');
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
      if (obj.userData?.isRigOutline) return;
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur === weaponSocket || cur.name === 'flag-socket') return;
        cur = cur.parent;
      }
      if (obj.material instanceof THREE.MeshBasicMaterial) return; // kalkan hariç
      partBox.setFromObject(obj);
      box.union(partBox);
    });
    expect(box.max.y).toBeLessThanOrEqual(1.26);
    expect(box.max.y).toBeGreaterThan(1.0);

    // Omnimovement yana kaymada alt gövde yaw'ı açılanır, üst gövde telafi eder
    for (let i = 0; i < 25; i += 1) {
      rig.update(0.02, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: 7.2,
        isCrouching: false,
        isSprinting: false,
        isSliding: true,
        slideDirX: 1,
        slideDirZ: 0,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
    }
    expect(Math.abs(pelvis.rotation.y)).toBeGreaterThan(0.4);
    expect(pelvis.rotation.y + upperRoot.rotation.y).toBeCloseTo(0, 1);

    // 2. 3P Sprint koşu döngüsü (öne eğim ~ -0.16 rad)
    for (let i = 0; i < 30; i += 1) {
      rig.update(0.02, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: PLAYER_PHYSICS.sprintSpeed,
        isCrouching: false,
        isSprinting: true,
        isSliding: false,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
    }
    expect(pelvis.position.y).toBeGreaterThan(0.76);
    expect(upperRoot.rotation.x).toBeLessThan(-0.1);

    rig.dispose();
    atlas.dispose();
  });

  it('MatchHud piksel Stamina barı tüm durumları, [4/G] / [7/G] bomba etiketlerini ve TabletTouchControls bağlamsal Eğil/KAY/KALK modlarını doğru çizer', () => {
    const baseHudProps = {
      pingMs: 16,
      showPerformanceHud: false,
      killFeed: [],
      floatingDamages: [],
      healToast: null,
      localPlayerId: 'p1',
      overtimeBannerVisible: false,
      isFullscreen: false,
      isTablet: false,
      isPhone: false,
      scoreboardOpen: false,
      onToggleFullscreen: () => undefined,
      onOpenMenu: () => undefined,
      onToggleScoreboard: () => undefined,
    };

    // 1. Tam & beklemede: is-idle-full + [4/G] MP bomba etiketi + %20 çentik
    const idleMp = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        hud: makeTestHud({ mode: 'multiplayer', stamina: 100 }),
      })
    );
    expect(idleMp).toContain('role="progressbar"');
    expect(idleMp).toContain('aria-label="Dayanıklılık"');
    expect(idleMp).toContain('hud-stamina-wrap is-idle-full');
    expect(idleMp).toContain('hud-stamina-threshold-tick');
    expect(idleMp).toContain('[4/G]');

    // 2. Kayma (Slide): is-sliding + KAYMA etiketi + [7/G] Poligon etiketi
    const slidingPoligon = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        hud: makeTestHud({ mode: 'poligon', isSliding: true, stamina: 60 }),
      })
    );
    expect(slidingPoligon).toContain('hud-stamina-wrap is-sliding');
    expect(slidingPoligon).toContain('>KAYMA<');
    expect(slidingPoligon).toContain('[7/G]');

    // 3. Yorgun (Exhausted): is-exhausted + YORGUN etiketi + aria-valuetext
    const exhaustedHud = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        hud: makeTestHud({ sprintExhausted: true, stamina: 8 }),
      })
    );
    expect(exhaustedHud).toContain('hud-stamina-wrap is-exhausted');
    expect(exhaustedHud).toContain('>YORGUN<');
    expect(exhaustedHud).toContain('aria-valuetext="Yorgun, toparlanıyor"');

    // 4. TabletTouchControls: %85 eşik, KOŞ/YORGUN ve Eğil <-> KAY <-> KALK
    expect(JOYSTICK_SPRINT_THRESHOLD).toBe(0.85);

    const commonTouchProps = {
      visible: true,
      mode: 'multiplayer' as const,
      gameMode: 'standard' as const,
      isCrouching: false,
      activeSlot: 'primary' as const,
      grenades: 1,
      hp: 100,
      maxHp: 100,
      healCharges: 1,
      isHealing: false,
      canReload: true,
      isReloading: false,
      onMoveChange: () => undefined,
      onLookDelta: () => undefined,
      onFireChange: () => undefined,
      onAdsChange: () => undefined,
      onJumpChange: () => undefined,
      onToggleCrouch: () => undefined,
      onTriggerSlide: () => undefined,
      onReload: () => undefined,
      onHeal: () => undefined,
      onSelectSlot: () => undefined,
    };

    const touchSprintReady = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        ...commonTouchProps,
        isSprinting: true,
        isSliding: false,
        canSlide: true,
        sprintExhausted: false,
      })
    );
    expect(touchSprintReady).toContain('touch-joystick-sprint-ring');
    expect(touchSprintReady).toContain('>KOŞ<');
    expect(touchSprintReady).toContain('is-slide-ready');
    expect(touchSprintReady).toContain('>KAY<');

    const touchSliding = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        ...commonTouchProps,
        isSprinting: false,
        isSliding: true,
        canSlide: false,
        sprintExhausted: false,
      })
    );
    expect(touchSliding).toContain('is-sliding');
    expect(touchSliding).toContain('>KALK<');

    const touchExhausted = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        ...commonTouchProps,
        isSprinting: true,
        isSliding: false,
        canSlide: false,
        sprintExhausted: true,
      })
    );
    expect(touchExhausted).toContain('is-exhausted');
    expect(touchExhausted).toContain('>YORGUN<');
    expect(touchExhausted).toContain('>Eğil<');
  });
});

describe('v1.9.1 Kırmızı Takım Mat Füme Paleti, Walk-Slide / Sprint-Slide Ayrımı, 30 sn Can İğnesi HUD & Tablet Kontrolleri', () => {
  it('Kırmızı Takım 4 operatörde (Kaplan, Tilki, Kurt, Şahin) 2D doku, 3D vertex ve 2D portrelerde sıfır yeşil/zeytin sapması ve mat füme bandı doğrulanır; Mavi Takım değişmez', () => {
    const createdCanvases: Array<{ fills: string[] }> = [];
    const origDoc = globalThis.document;
    vi.stubGlobal('document', {
      createElement: () => {
        const record = { fills: [] as string[] };
        createdCanvases.push(record);
        let currentFill = '';
        return {
          width: 128,
          height: 128,
          getContext: () => ({
            set fillStyle(v: string) {
              currentFill = v;
            },
            get fillStyle() {
              return currentFill;
            },
            fillRect: () => {
              if (currentFill.startsWith('#')) {
                record.fills.push(currentFill.toUpperCase());
              }
            },
            clearRect: () => undefined,
            beginPath: () => undefined,
            moveTo: () => undefined,
            lineTo: () => undefined,
            closePath: () => undefined,
            fill: () => undefined,
            stroke: () => undefined,
            roundRect: () => undefined,
            measureText: () => ({ width: 20 }),
            fillText: () => undefined,
          }),
        };
      },
    });

    const parseHexRgb = (hex: string): [number, number, number] => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];

    try {
      const atlas = new TextureAtlas();
      const forbiddenOliveHexes = ['#4E5A4C', '#616E5D', '#4B554C', '#48544B', '#4D5B50', '#3C463E', '#3B433D'];
      const expectedBaseByOp: Record<string, string> = {
        kaplan: '#3C414A',
        kurt: '#3C414A',
        tilki: '#40454F',
        sahin: '#40454F',
      };

      for (const opId of OPERATOR_IDS) {
        const startIdx = createdCanvases.length;
        atlas.getTeamSkin('red', opId, 'stylized');
        const opCanvases = createdCanvases.slice(startIdx);
        expect(opCanvases).toHaveLength(10);
        const fills = opCanvases.flatMap((c) => c.fills);

        // Eski zeytin yeşili hex kodları tamamen kalkmış olmalı
        for (const badHex of forbiddenOliveHexes) {
          expect(fills).not.toContain(badHex);
        }
        // Mat füme/grafit ana ton ve canlı kırmızı takım şeritleri korunmalı
        expect(fills).toContain(expectedBaseByOp[opId]);
        expect(fills).toContain('#E03E36');
        expect(fills).toContain('#FF5A52');

        // Torso (slot 2) & Vest (slot 3) tüm hex renklerinde G kanalı baskın (yeşil) olmamalı
        for (const slotIdx of [2, 3]) {
          for (const hex of opCanvases[slotIdx].fills) {
            if (!/^#[0-9A-F]{6}$/.test(hex)) continue;
            if (hex === '#E03E36' || hex === '#FF5A52' || hex === '#9C211C') continue;
            const [r, g, b] = parseHexRgb(hex);
            expect(g).toBeLessThanOrEqual(b + 2);
            expect(Math.abs(r - g)).toBeLessThanOrEqual(10);
          }
        }
      }

      // Mavi takım paleti korunur
      const blueIdx = createdCanvases.length;
      atlas.getTeamSkin('blue', 'kaplan', 'stylized');
      const blueFills = createdCanvases.slice(blueIdx).flatMap((c) => c.fills);
      expect(blueFills).toContain('#3C506B');
      expect(blueFills).toContain('#3B82F6');

      atlas.dispose();
    } finally {
      vi.stubGlobal('document', origDoc);
    }

    // 3D CharacterRig kırmızı vertex renklerinde zeytin/mavi sapması yok
    const rigSource = readFileSync(new URL('../CharacterRig.ts', import.meta.url), 'utf8');
    expect(rigSource).not.toContain('0x768576');
    expect(rigSource).not.toContain('0x8a9a89');
    expect(rigSource).toContain('0x565b64');
    expect(rigSource).toContain('0x686e79');
    expect(rigSource).toContain('0x5c626c');
    expect(rigSource).toContain('0x707784');

    // 2D lobi portre ve avatarları kırmızı takımda mat füme (#3C414A / #383D46) + #E03E36 kullanır
    for (const opId of OPERATOR_IDS) {
      const portraitSvg = renderToStaticMarkup(
        createElement(PixelOperatorPortrait, { operatorId: opId, team: 'red' })
      );
      expect(portraitSvg).toContain('#3C414A');
      expect(portraitSvg).toContain('#383D46');
      expect(portraitSvg).toContain('#E03E36');

      const avatarSvg = renderToStaticMarkup(
        createElement(PixelOperatorAvatar, { operatorId: opId, team: 'red' })
      );
      expect(avatarSvg).toContain('#383D46');
      expect(avatarSvg).toContain('#E03E36');
    }
  });

  it('Sprint-Slide (+5° FOV / ±7° roll / 3P pelvis 0.34, tilt +0.48) ile Walk-Slide (+2.5° FOV / ±4° roll / 3P pelvis 0.38, tilt +0.30, boy <= 1.25 m) ayrışır', () => {
    expect(WALK_SLIDE_FOV_BONUS_DEG).toBe(2.5);
    expect(WALK_SLIDE_CAMERA_ROLL_RAD).toBeCloseTo((4 * Math.PI) / 180, 6);

    // 1P FOV & Roll ayrımı + ADS önceliği + reducedMotion = 0°
    expect(computeDynamicTargetFovDeg(false, 1.25, false, true, false, 'sprint')).toBe(80);
    expect(computeDynamicTargetFovDeg(false, 1.25, false, true, false, 'walk')).toBe(77.5);
    expect(computeDynamicTargetFovDeg(false, 1.25, false, true, true, 'walk')).toBe(75);
    expect(computeDynamicTargetFovDeg(true, 1.25, false, true, false, 'walk')).toBeCloseTo(60, 4);

    expect(computeSlideCameraRollRad(0, 0, -1, 0, false, 'sprint')).toBeCloseTo(
      -SLIDE_CAMERA_ROLL_RAD,
      5
    );
    expect(computeSlideCameraRollRad(0, 0, -1, 0, false, 'walk')).toBeCloseTo(
      -WALK_SLIDE_CAMERA_ROLL_RAD,
      5
    );
    expect(computeSlideCameraRollRad(0, 0, -1, 1, false, 'walk')).toBeCloseTo(
      -WALK_SLIDE_CAMERA_ROLL_RAD * 0.5,
      5
    );
    expect(computeSlideCameraRollRad(0, 0, -1, 0, true, 'walk')).toBe(0);

    // PredictionController slideKind mutabakatı
    const ctrl = new LocalPredictionController(makePhysicsState());
    ctrl.reconcile(
      makeNetPlayer({
        isSliding: true,
        slideKind: 'walk',
        slideRemainingSec: 0.42,
        lastProcessedSeq: 0,
      })
    );
    expect(ctrl.getState().slideKind).toBe('walk');

    // CharacterRig 3P Walk-Slide pozu (pelvis 0.38 m, upperRotX +0.30, boy <= 1.25 m)
    const atlas = makeMockAtlas();
    const rig = new CharacterRig(atlas, 'red', 'Sahin', false, false, 'sahin', 'stylized', false);
    for (let i = 0; i < 35; i += 1) {
      rig.update(0.02, {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        speedHoriz: 5.5,
        isCrouching: false,
        isSprinting: false,
        isSliding: true,
        slideKind: 'walk',
        slideDirX: 0,
        slideDirZ: -1,
        isGrounded: true,
        isAlive: true,
        awaitingDeploy: false,
        spawnProtected: false,
      });
    }

    const pelvis = rig.root.getObjectByName('pelvis-pivot')!;
    const upperRoot = rig.root.getObjectByName('upper-root')!;
    expect(pelvis.position.y).toBeCloseTo(0.38, 2);
    expect(upperRoot.rotation.x).toBeCloseTo(0.3, 2);

    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const partBox = new THREE.Box3();
    const weaponSocket = rig.root.getObjectByName('weapon-socket');
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
      if (obj.userData?.isRigOutline) return;
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur === weaponSocket || cur.name === 'flag-socket') return;
        cur = cur.parent;
      }
      if (obj.material instanceof THREE.MeshBasicMaterial) return;
      partBox.setFromObject(obj);
      box.union(partBox);
    });
    expect(box.max.y).toBeLessThanOrEqual(1.25);

    rig.dispose();
    atlas.dispose();
  });

  it('Q Can İğnesi HUD (recharging 30s->1s, clip-path, is-ready-flash, dinamik aria-label) ve Tablet .touch-btn-heal + 4 durumlu walk-slide butonu doğru çizilir', () => {
    const baseHudProps = {
      pingMs: 18,
      showPerformanceHud: false,
      killFeed: [] as const,
      floatingDamages: [] as const,
      healToast: null,
      localPlayerId: 'local',
      overtimeBannerVisible: false,
      isFullscreen: false,
      isTablet: false,
      isPhone: false,
      scoreboardOpen: false,
      onToggleFullscreen: () => undefined,
      onOpenMenu: () => undefined,
      onToggleScoreboard: () => undefined,
    };

    // 1. Recharging (18 sn kaldı)
    const rechargingHud = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        hud: makeTestHud({
          mode: 'multiplayer',
          hp: 100,
          healCharges: 0,
          isHealing: false,
          healRechargeRemainingMs: 17400,
          healRechargeTotalMs: 30000,
        }),
      })
    );
    expect(rechargingHud).toContain('hud-heal-slot is-recharging');
    expect(rechargingHud).toContain('hud-heal-syringe-stack');
    expect(rechargingHud).toContain('clip-path:inset(');
    expect(rechargingHud).toContain('hud-heal-recharge-bar');
    expect(rechargingHud).toContain('>18s<');
    expect(rechargingHud).toContain('aria-label="Can İğnesi yenileniyor, 18 saniye kaldı"');
    expect(rechargingHud).toContain('title="Can İğnesi · Q · Tam Dolum (100 HP) · 30 sn yenilenme"');

    // 2. Son 5 sn (is-soon)
    const soonHud = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        hud: makeTestHud({
          mode: 'multiplayer',
          hp: 70,
          healCharges: 0,
          isHealing: false,
          healRechargeRemainingMs: 4200,
          healRechargeTotalMs: 30000,
        }),
      })
    );
    expect(soonHud).toContain('hud-heal-slot is-recharging is-soon');
    expect(soonHud).toContain('>5s<');

    // 3. Ready-Flash (doldu!)
    const flashHud = renderToStaticMarkup(
      createElement(MatchHud, {
        ...baseHudProps,
        healReadyFlash: true,
        hud: makeTestHud({
          mode: 'multiplayer',
          hp: 100,
          healCharges: 1,
          isHealing: false,
          healRechargeRemainingMs: 0,
          healReadyFlashSeq: 1,
        }),
      })
    );
    expect(flashHud).toContain('hud-heal-slot is-ready-full is-ready-flash');
    expect(flashHud).toContain('aria-label="Can İğnesi hazır, Tam Dolum (100 HP), Q tuşu"');

    // 4. Tablet: Walk-Slide bağlamsal KAY (.is-walk-slide-ready) & Recharging heal butonu
    const commonTouchProps = {
      visible: true,
      mode: 'multiplayer' as const,
      gameMode: 'standard' as const,
      isCrouching: false,
      activeSlot: 'primary' as const,
      grenades: 1,
      hp: 80,
      maxHp: 100,
      healCharges: 0,
      isHealing: false,
      healRechargeRemainingMs: 11200,
      healRechargeTotalMs: 30000,
      canReload: true,
      isReloading: false,
      onMoveChange: () => undefined,
      onLookDelta: () => undefined,
      onFireChange: () => undefined,
      onAdsChange: () => undefined,
      onJumpChange: () => undefined,
      onToggleCrouch: () => undefined,
      onTriggerSlide: () => undefined,
      onReload: () => undefined,
      onHeal: () => undefined,
      onSelectSlot: () => undefined,
    };

    const touchWalkSlide = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        ...commonTouchProps,
        isMoving: true,
        isSprinting: false,
        isSliding: false,
        canSprintSlide: false,
        canWalkSlide: true,
      })
    );
    expect(touchWalkSlide).toContain('is-walk-slide-ready');
    expect(touchWalkSlide).toContain('>KAY<');
    expect(touchWalkSlide).toContain('aria-label="Kısa kay (Walk-Slide)"');
    expect(touchWalkSlide).toContain('touch-btn-heal recharging');
    expect(touchWalkSlide).toContain('touch-btn-heal-fill');
    expect(touchWalkSlide).toContain('>12s<');
    expect(touchWalkSlide).toContain('aria-label="Can İğnesi yenileniyor, 12 saniye kaldı"');

    // Dururken (!isMoving) Walk-Slide tetiklenmez, buton Eğil kalır
    const touchStanding = renderToStaticMarkup(
      createElement(TabletTouchControls, {
        ...commonTouchProps,
        healCharges: 1,
        healRechargeRemainingMs: 0,
        healReadyFlash: true,
        isMoving: false,
        isSprinting: false,
        isSliding: false,
        canWalkSlide: true,
      })
    );
    expect(touchStanding).not.toContain('is-walk-slide-ready');
    expect(touchStanding).toContain('>Eğil<');
    expect(touchStanding).toContain('touch-btn-heal ready is-ready-flash');
    expect(touchStanding).toContain('aria-label="Can İğnesi hazır, Tam Dolum (100 HP)"');

    // 5. DeathOverlay & DeployOverlay yeni Tam Dolum metinleri
    const deathHtml = renderToStaticMarkup(
      createElement(DeathOverlay, {
        respawnRemainingMs: 3000,
        lastDeath: null,
        selectedWeaponId: 'shotgun',
        onSelectWeapon: () => undefined,
      })
    );
    expect(deathHtml).toContain('1 can iğnesi ([Q] Tam Dolum)');
    expect(deathHtml).not.toContain('+50 HP');

    const deployHtml = renderToStaticMarkup(
      createElement(DeployOverlay, {
        selectedWeaponId: 'shotgun',
        deployRemainingMs: 3000,
        deploying: false,
        onSelectWeapon: () => undefined,
        onDeploy: () => undefined,
      })
    );
    expect(deployHtml).toContain('1 can iğnesi ([Q] Tam Dolum · 30 sn)');
    expect(deployHtml).not.toContain('+50 HP');
  });
});
