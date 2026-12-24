import { WeaponPixelSprite } from '../../components/WeaponPixelSprite.tsx';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  ADS_ZOOM_FACTOR,
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  EQUIPMENT_SLOTS,
  FORMAT_TEAM_CAPACITY,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  MAP_MATERIAL_IDS,
  MATCH_FORMATS,
  PISTOL_CONFIG,
  PLAYER_HIT_ZONES,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  SERVER_TICK_DT,
  WEAPONS,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  classifyPlayerHitZone,
  createThrownGrenadeState,
  generatePelletDirections,
  getCombatSourceMeta,
  getFirearmAdsZoomFactor,
  stepGrenadePhysics,
  type MapMaterialId,
  type PlayerMatchStat,
  type PlayerNetState,
  type PlayerPhysicsState,
} from '@breakshooter/shared';
import { AudioEngine } from '../AudioEngine.ts';
import { CharacterRig } from '../CharacterRig.ts';
import { EffectsPool } from '../EffectsPool.ts';
import {
  ADS_CAMERA_FOV_DEG,
  ADS_SENSITIVITY_MULTIPLIER,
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
  FOOTSTEP_MIN_SPEED,
  WALK_CAMERA_BOB_AMPLITUDES,
  canUseAds,
  computeDamageCornerDecaySec,
  computeDamageCornerPeak,
  computeCrosshairMoveSpreadPx,
  computeCrosshairGapPx,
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
  getSlotMoveSpeedMultiplier,
  resolveDesktopCrouchInput,
  resolveQuickToggleSlot,
  shouldPlayFootstep,
  sortMatchStatsAndPickMvp,
} from '../equipment.ts';
import { MatchHud } from '../../components/MatchHud.tsx';
import type { HudTelemetry } from '../GameEngine.ts';
import { buildAvmMapScene } from '../MapBuilder.ts';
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
import type { TextureAtlas } from '../TextureAtlas.ts';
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

function makeMockAtlas(): TextureAtlas {
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const canvasTex = dummyTex as unknown as THREE.CanvasTexture;
  return {
    getMapTexture: (_id: MapMaterialId) => canvasTex,
    getTeamSkin: () => ({
      torso: canvasTex,
      pants: canvasTex,
      limb: canvasTex,
      headSide: canvasTex,
      headFront: canvasTex,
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
    ...overrides,
  };
}

function makeNetPlayer(overrides: Partial<PlayerNetState> = {}): PlayerNetState {
  return {
    id: 'p1',
    nickname: 'Kaptan',
    team: 'red',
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
    ammo: WEAPONS.rifle.magazineSize,
    reserveAmmo: WEAPONS.rifle.reserveAmmo,
    pistolAmmo: PISTOL_CONFIG.magazineSize,
    pistolReserveAmmo: PISTOL_CONFIG.reserveAmmo,
    isAds: false,
    isReloading: false,
    reloadRemainingMs: 0,
    stamina: PLAYER_PHYSICS.maxStamina,
    sprintExhausted: false,
    spawnProtected: false,
    spawnProtectionRemainingMs: 0,
    respawnRemainingMs: 0,
    kills: 0,
    deaths: 0,
    damageDealt: 0,
    ping: 24,
    lastProcessedSeq: 0,
    lastDeath: null,
    ...overrides,
  };
}

describe('MapBuilder statik AVM geometri birleştirme', () => {
  it('58 AVM kutusunu en fazla 14 statik materyal meshine birleştirir', () => {
    const atlas = makeMockAtlas();
    const built = buildAvmMapScene(atlas, AVM_MAP_COLLIDERS);

    expect(AVM_MAP_COLLIDERS.length).toBe(58);
    expect(built.meshCount).toBe(MAP_MATERIAL_IDS.length);
    expect(built.meshCount).toBeLessThanOrEqual(14);
    expect(built.group.children.length).toBe(built.meshCount);

    let totalTriangles = 0;
    for (const child of built.group.children) {
      expect(child).toBeInstanceOf(THREE.Mesh);
      const mesh = child as THREE.Mesh;
      const pos = mesh.geometry.getAttribute('position');
      const uv = mesh.geometry.getAttribute('uv');
      const index = mesh.geometry.getIndex();
      expect(pos.count).toBeGreaterThan(0);
      expect(uv.count).toBe(pos.count);
      expect(index).not.toBeNull();
      totalTriangles += (index?.count ?? 0) / 3;
    }

    expect(totalTriangles).toBe(58 * 12);
    built.dispose();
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

  it('Shift (walk: true) tüm yönlerde -%30 yavaş yürüme (3.85 m/s) uygular, ADS ile birleşir (3.08 m/s) ve eğilme önceliklidir (3.0 m/s)', () => {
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
          walk: true,
          sprint: false,
          crouch: false,
          jump: false,
          ads: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
      expect(pkt.walk).toBe(true);
      expect(pkt.sprint).toBe(false);
      const speed = Math.hypot(ctrl.getState().vx, ctrl.getState().vz);
      expect(speed).toBeCloseTo(PLAYER_PHYSICS.slowWalkSpeed, 4);
      expect(ctrl.getState().stamina).toBe(100);
      expect(ctrl.getState().sprintExhausted).toBe(false);
    }

    // Shift + ADS birlikte: 5.5 * 0.7 * 0.8 = 3.08 m/s
    const adsWalkCtrl = new LocalPredictionController(makePhysicsState());
    adsWalkCtrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
    const adsWalkPkt = adsWalkCtrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        walk: true,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(adsWalkPkt.walk).toBe(true);
    expect(adsWalkPkt.ads).toBe(true);
    expect(Math.hypot(adsWalkCtrl.getState().vx, adsWalkCtrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        PLAYER_PHYSICS.slowWalkSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // Eğilme + Shift durumunda eğilme hızı (3.0 m/s) önceliklidir, ekstra yavaşlatmaz
    const crouchWalkCtrl = new LocalPredictionController(makePhysicsState());
    crouchWalkCtrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
    crouchWalkCtrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        walk: true,
        sprint: false,
        crouch: true,
        jump: false,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(Math.hypot(crouchWalkCtrl.getState().vx, crouchWalkCtrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.crouchSpeed,
      4
    );
  });

  it('hızlı koşma (sprint: true) artık hız artışı sağlamaz; ADS açıkken yatay hız %20 düşer (4.4 m/s)', () => {
    const ctrl = new LocalPredictionController(makePhysicsState());
    ctrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));

    ctrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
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
    expect(Math.hypot(ctrl.getState().vx, ctrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed,
      4
    );
    expect(ctrl.getState().stamina).toBe(100);
    expect(ctrl.getState().sprintExhausted).toBe(false);

    const adsCtrl = new LocalPredictionController(makePhysicsState());
    adsCtrl.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));
    adsCtrl.applyLocalStep(
      {
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        walk: false,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      },
      1.0
    );
    expect(Math.hypot(adsCtrl.getState().vx, adsCtrl.getState().vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
  });

  it('mutabakatta M1911 (+8%), bıçak (+12%), bomba (1.0) ve ana silah hız çarpanlarını uygular', () => {
    const controller = new LocalPredictionController(makePhysicsState());

    controller.reconcile(makeNetPlayer({ activeSlot: 'pistol', weaponId: 'rifle' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(PISTOL_CONFIG.moveSpeedMultiplier);

    controller.reconcile(makeNetPlayer({ activeSlot: 'knife', weaponId: 'rifle' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(KNIFE_CONFIG.moveSpeedMultiplier);

    controller.reconcile(makeNetPlayer({ activeSlot: 'grenade', weaponId: 'smg' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(1.0);

    controller.reconcile(makeNetPlayer({ activeSlot: 'primary', weaponId: 'smg' }));
    expect(controller.getState().moveSpeedMultiplier).toBe(WEAPONS.smg.moveSpeedMultiplier);
  });

  it('diğer oyuncuları iki snapshot arasında pürüzsüz interpole eder ve doğuş sıçramasını anında uygular', () => {
    const interp = new RemotePlayerInterpolator();
    interp.pushSnapshot(1000, [makeNetPlayer({ id: 'enemy', x: 0, z: 0, yaw: 0 })]);
    interp.pushSnapshot(1100, [makeNetPlayer({ id: 'enemy', x: 0.6, z: 0.8, yaw: Math.PI / 2 })]);

    const out: InterpolatedRemotePose = {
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

    const ok = interp.sample('enemy', 1050, out);
    expect(ok).toBe(true);
    expect(out.x).toBeCloseTo(0.3, 3);
    expect(out.z).toBeCloseTo(0.4, 3);
    expect(out.yaw).toBeCloseTo(Math.PI / 4, 3);

    interp.pushSnapshot(1200, [makeNetPlayer({ id: 'enemy', x: 10, z: 20, yaw: Math.PI })]);
    interp.sample('enemy', 1150, out);
    expect(out.x).toBe(10);
    expect(out.z).toBe(20);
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
    vm.update(0.09, 5.5, true, false, false, 1, 0);
    expect(vm.getDrawProgress()).toBeCloseTo(0.5, 2);
    vm.update(0.12, 5.5, true, false, false, 1, 0);
    expect(vm.getDrawProgress()).toBe(1);

    // Mouse sway tepki verir ve hareketsizken sıfıra sönümlenir
    vm.pushLookDelta(35, -20);
    vm.update(0.016, 0, true, false, false, 0, 0);
    const swayAfterMove = vm.getSwayOffsets();
    expect(Math.abs(swayAfterMove.x)).toBeGreaterThan(0);
    expect(Math.abs(swayAfterMove.roll)).toBeGreaterThan(0);

    // M1911 ateş & 1.35 sn şarjör animasyonu (mag drop + slide pull)
    vm.triggerFire();
    vm.update(0.016, 0, true, false, false, 0, 0);
    vm.setReloadState(true, 0.35);
    vm.update(0.016, 0, true, false, false, 0, 0);
    vm.setReloadState(true, 0.8);
    vm.update(0.016, 0, true, false, false, 0, 0);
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

    // Bıçak & El Bombası
    vm.setActiveSlot('knife');
    vm.triggerMelee();
    vm.update(0.1, 6.0, true, false, true, -1, 0);
    vm.setActiveSlot('grenade');
    vm.triggerGrenadeThrow();
    vm.setActiveSlot('primary');
    vm.update(0.3, 0, true, false, false, 0, 0);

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

    // Q hızlı geçişi boş bombaya dönemez
    expect(resolveQuickToggleSlot('primary', 'grenade', 0)).toBe('pistol');
    expect(resolveQuickToggleSlot('primary', 'grenade', 1)).toBe('grenade');
    expect(resolveQuickToggleSlot('pistol', 'primary', 0)).toBe('primary');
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
      isSpectator: false,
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
    expect(canUseAds({ ...base, isSpectator: true })).toBe(false);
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

  it('v0.7 C aç/kapa eğilme (resolveDesktopCrouchInput), Beretta 1..6 fişek, slot hız çarpanları ve belirgin 4 köşe hasar eğrisini doğru hesaplar', () => {
    // v0.7 #2: C toggle + Ctrl hold yedeği
    expect(resolveDesktopCrouchInput(false, false)).toBe(false);
    expect(resolveDesktopCrouchInput(true, false)).toBe(true);
    expect(resolveDesktopCrouchInput(false, true)).toBe(true);
    expect(resolveDesktopCrouchInput(true, true)).toBe(true);

    // v0.7 #3: Beretta 6 fişek (1..6)
    expect(computeReloadShellCount('shotgun', 0, 30)).toBe(6);
    expect(computeReloadShellCount('shotgun', 2, 30)).toBe(4);
    expect(computeReloadShellCount('shotgun', 5, 30)).toBe(1);
    expect(computeReloadShellCount('shotgun', 0, 2)).toBe(2);
    expect(computeReloadShellCount('pistol', 3, 14)).toBe(4);

    expect(getSlotMoveSpeedMultiplier('rifle', 'pistol')).toBe(1.08);
    expect(getSlotMoveSpeedMultiplier('rifle', 'knife')).toBe(1.12);
    expect(getSlotMoveSpeedMultiplier('smg', 'grenade')).toBe(1.0);
    expect(getSlotMoveSpeedMultiplier('smg', 'primary')).toBe(1.1);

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

  it('v0.5 evaluateWalkCameraBob dururken/havada/reducedMotion iken 0, walk > slowWalk > crouch sıralaması ve ADS %75 sönümü üretir', () => {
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
        speedHoriz: 5.5,
        isGrounded: false,
        stance: 'walk',
        adsBlend: 0,
        reducedMotion: false,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // prefers-reduced-motion: reduce -> tam 0
    expect(
      evaluateWalkCameraBob({
        phase: Math.PI / 4,
        speedHoriz: 5.5,
        isGrounded: true,
        stance: 'walk',
        adsBlend: 0,
        reducedMotion: true,
      })
    ).toEqual({ offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 });

    // Tepe fazlarında walk > slowWalk > crouch ve tam tasarım genlikleri
    const walkVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 0,
      reducedMotion: false,
    });
    const slowVert = evaluateWalkCameraBob({
      phase: Math.PI / 4,
      speedHoriz: PLAYER_PHYSICS.slowWalkSpeed,
      isGrounded: true,
      stance: 'slowWalk',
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

    expect(walkVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.walk.vertical, 5);
    expect(walkVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.walk.pitch, 5);
    expect(slowVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.slowWalk.vertical, 5);
    expect(slowVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.slowWalk.pitch, 5);
    expect(crouchVert.offsetY).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.crouch.vertical, 5);
    expect(crouchVert.pitchRad).toBeCloseTo(WALK_CAMERA_BOB_AMPLITUDES.crouch.pitch, 5);

    expect(walkVert.offsetY).toBeGreaterThan(slowVert.offsetY);
    expect(slowVert.offsetY).toBeGreaterThan(crouchVert.offsetY);
    expect(walkVert.offsetY).toBeLessThanOrEqual(0.025);

    const walkHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.walkSpeed,
      isGrounded: true,
      stance: 'walk',
      adsBlend: 0,
      reducedMotion: false,
    });
    const slowHoriz = evaluateWalkCameraBob({
      phase: 0,
      speedHoriz: PLAYER_PHYSICS.slowWalkSpeed,
      isGrounded: true,
      stance: 'slowWalk',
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

    expect(walkHoriz.offsetX).toBeCloseTo(0.012, 5);
    expect(walkHoriz.rollRad).toBeCloseTo(0.006, 5);
    expect(slowHoriz.offsetX).toBeCloseTo(0.007, 5);
    expect(slowHoriz.rollRad).toBeCloseTo(0.0035, 5);
    expect(crouchHoriz.offsetX).toBeCloseTo(0.006, 5);
    expect(crouchHoriz.rollRad).toBeCloseTo(0.0028, 5);
    expect(walkHoriz.offsetX).toBeGreaterThan(slowHoriz.offsetX);
    expect(slowHoriz.offsetX).toBeGreaterThan(crouchHoriz.offsetX);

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

  it('v0.7.1 shouldPlayFootstep yalnızca normal ayakta yürürken yerde ve yeterli hızda true döner; slowWalk ve crouch her zaman false', () => {
    expect(FOOTSTEP_MIN_SPEED).toBe(0.8);

    // Normal ayakta yürüme, yerde ve yeterli hız -> true
    expect(shouldPlayFootstep('walk', true, FOOTSTEP_MIN_SPEED)).toBe(true);
    expect(shouldPlayFootstep('walk', true, PLAYER_PHYSICS.walkSpeed)).toBe(true);

    // Shift yavaş yürüme ('slowWalk') -> her zaman false
    expect(shouldPlayFootstep('slowWalk', true, PLAYER_PHYSICS.slowWalkSpeed)).toBe(false);
    expect(shouldPlayFootstep('slowWalk', true, PLAYER_PHYSICS.walkSpeed)).toBe(false);
    expect(shouldPlayFootstep('slowWalk', false, PLAYER_PHYSICS.slowWalkSpeed)).toBe(false);

    // C/Ctrl eğilme ('crouch') -> her zaman false
    expect(shouldPlayFootstep('crouch', true, PLAYER_PHYSICS.crouchSpeed)).toBe(false);
    expect(shouldPlayFootstep('crouch', true, PLAYER_PHYSICS.walkSpeed)).toBe(false);
    expect(shouldPlayFootstep('crouch', false, PLAYER_PHYSICS.crouchSpeed)).toBe(false);

    // Havada -> false
    expect(shouldPlayFootstep('walk', false, PLAYER_PHYSICS.walkSpeed)).toBe(false);

    // Düşük veya geçersiz hız -> false
    expect(shouldPlayFootstep('walk', true, 0)).toBe(false);
    expect(shouldPlayFootstep('walk', true, 0.5)).toBe(false);
    expect(shouldPlayFootstep('walk', true, 0.799)).toBe(false);
    expect(shouldPlayFootstep('walk', true, -2.5)).toBe(false);
    expect(shouldPlayFootstep('walk', true, Number.NaN)).toBe(false);
    expect(shouldPlayFootstep('walk', true, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('v0.7.1 AudioEngine.playFootstep yalnızca walk duruşunda ses düğümü üretir; slowWalk ve crouch 0 düğüm üretir, iniş darbesi korunur', () => {
    const createOscillator = vi.fn(() => ({
      type: 'sine' as OscillatorType,
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createBufferSource = vi.fn(() => ({
      buffer: null as AudioBuffer | null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createBiquadFilter = vi.fn(() => ({
      type: 'lowpass' as BiquadFilterType,
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      Q: { value: 1 },
      connect: vi.fn(),
    }));
    const createGain = vi.fn(() => ({
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        setTargetAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }));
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

    vi.stubGlobal('window', { AudioContext: audioContextCtor });
    try {
      // İlk koruma: bağlam henüz açılmamışken slowWalk/crouch AudioContext bile oluşturmaz
      const coldAudio = new AudioEngine();
      coldAudio.playFootstep('slowWalk');
      coldAudio.playFootstep('crouch');
      expect(audioContextCtor).not.toHaveBeenCalled();

      // Bağlam ısıtıldıktan sonra test
      const audio = new AudioEngine();
      audio.unlock();
      expect(audioContextCtor).toHaveBeenCalledTimes(1);

      createOscillator.mockClear();
      createBufferSource.mockClear();
      createBiquadFilter.mockClear();
      createGain.mockClear();

      // Shift yavaş yürüme ve C/Ctrl eğilme -> 0 ses düğümü
      audio.playFootstep('slowWalk');
      audio.playFootstep('crouch');
      expect(createOscillator).not.toHaveBeenCalled();
      expect(createBufferSource).not.toHaveBeenCalled();
      expect(createBiquadFilter).not.toHaveBeenCalled();
      expect(createGain).not.toHaveBeenCalled();

      // Normal ayakta yürüme ('walk') -> 1 ton + 1 gürültü (toplam 2 kaynak + 1 filtre + 2 kazanç)
      audio.playFootstep('walk');
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);

      // Varsayılan parametre de 'walk' olarak çalışır
      createOscillator.mockClear();
      createBufferSource.mockClear();
      createBiquadFilter.mockClear();
      createGain.mockClear();
      audio.playFootstep();
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);

      // Havadan yere iniş darbe sesi (playLandingImpact) aynen korunur
      createOscillator.mockClear();
      createBufferSource.mockClear();
      createBiquadFilter.mockClear();
      createGain.mockClear();
      audio.playLandingImpact(0.75);
      expect(createOscillator).toHaveBeenCalledTimes(1);
      expect(createBufferSource).toHaveBeenCalledTimes(1);
      expect(createBiquadFilter).toHaveBeenCalledTimes(1);
      expect(createGain).toHaveBeenCalledTimes(2);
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

describe('v0.7.1 Paylaşımlı sözleşme uyumu (Silah dengesi, Can İğnesi, doğuşta bomba, Shift -%30 & korunan kurallar)', () => {
  it('v0.7.2 sürümünü, yeni silah dengelerini, HEAL_INJECTOR_CONFIG sabitlerini, bölgesel hitboxları, bomba yenilenmesini ve 3 sn korumayı doğrular', () => {
    expect(APP_VERSION).toBe('v0.7.3');
    expect(ADS_ZOOM_FACTOR).toBe(1.25);
    expect(MATCH_FORMATS).toContain('4v4');
    expect(FORMAT_TEAM_CAPACITY['4v4']).toBe(4);

    expect(PLAYER_PHYSICS.walkSpeed).toBe(5.5);
    expect(PLAYER_PHYSICS.slowWalkSpeedMultiplier).toBe(0.7);
    expect(PLAYER_PHYSICS.slowWalkSpeed).toBeCloseTo(3.85, 4);
    expect(PLAYER_PHYSICS.crouchSpeed).toBe(3.0);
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

    // v0.7.2 silah dengesi: MPT-76 19/14/11 & 25/125, 9.0/sn
    expect(WEAPONS.rifle.fireRatePerSec).toBe(9.0);
    expect(WEAPONS.rifle.damagePerPellet).toBe(14);
    expect(WEAPONS.rifle.magazineSize).toBe(25);
    expect(WEAPONS.rifle.reserveAmmo).toBe(125);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'head')).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'upper')).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 5, 'lower')).toBe(11);

    // v0.7 silah dengesi: M11 UZI 16/12/11 & 32/160 (11.4/sn)
    expect(WEAPONS.smg.fireRatePerSec).toBe(11.4);
    expect(WEAPONS.smg.damagePerPellet).toBe(12);
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(160);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'head')).toBe(16);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'upper')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 5, 'lower')).toBe(10);

    // v0.7.2 silah dengesi: Tisaş M1911 16/12/10 & 7/21
    expect(PISTOL_CONFIG.typeLabel).toBe('Tabanca');
    expect(PISTOL_CONFIG.name).toBe('Tisaş M1911');
    expect(PISTOL_CONFIG.shortName).toBe('M1911');
    expect(PISTOL_CONFIG.damagePerPellet).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'head')).toBe(16);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'upper')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5, 'lower')).toBe(10);
    expect(PISTOL_CONFIG.fireRatePerSec).toBe(4.5);
    expect(PISTOL_CONFIG.magazineSize).toBe(7);
    expect(PISTOL_CONFIG.reserveAmmo).toBe(21);
    expect(PISTOL_CONFIG.semiAuto).toBe(true);
    expect(PISTOL_CONFIG.reloadSeconds).toBe(1.35);
    expect(PISTOL_CONFIG.adsZoomFactor).toBe(1.15);

    // v0.7 Beretta DT11: 8×10 bölgesiz, 6/30, falloff 10–23 m, min 0.35, spread 0.058
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.damagePerPellet).toBe(10);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(30);
    expect(WEAPONS.shotgun.falloffStartMeters).toBe(10);
    expect(WEAPONS.shotgun.falloffEndMeters).toBe(23);
    expect(WEAPONS.shotgun.minDamageRatio).toBe(0.35);
    expect(WEAPONS.shotgun.baseSpreadRad).toBe(0.058);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 10, 'head')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 10, 'upper')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 10, 'lower')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 14)).toBe(8);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 18)).toBe(6);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 23)).toBe(4);

    // v0.7 Can Yenileme İğnesi sözleşmesi
    expect(HEAL_INJECTOR_CONFIG.id).toBe('heal_injector');
    expect(HEAL_INJECTOR_CONFIG.maxCarry).toBe(1);
    expect(HEAL_INJECTOR_CONFIG.refillOnRespawn).toBe(true);
    expect(HEAL_INJECTOR_CONFIG.healAmount).toBe(30);
    expect(HEAL_INJECTOR_CONFIG.useDurationMs).toBe(600);
    expect(HEAL_INJECTOR_CONFIG.poligonResetDelayMs).toBe(2000);

    expect(WEAPONS.shotgun.adsZoomFactor).toBe(1.1);
    expect(WEAPONS.smg.adsZoomFactor).toBe(1.2);
    expect(WEAPONS.rifle.adsZoomFactor).toBe(1.25);

    expect(GRENADE_CONFIG.maxCarry).toBe(1);
    expect(GRENADE_CONFIG.refillOnRespawn).toBe(true);
    expect(GRENADE_CONFIG.poligonRegenSeconds).toBe(0);
    expect(GRENADE_CONFIG.throwSpeed).toBe(24.5);
    expect(GRENADE_CONFIG.throwUpwardBoost).toBe(4.1);
    expect(GRENADE_CONFIG.maxDamage).toBe(30);
    expect(GRENADE_CONFIG.minDamage).toBe(8);
    expect(GRENADE_CONFIG.fuseSeconds).toBe(2.0);

    expect(getCombatSourceMeta('pistol').shortName).toBe('M1911');
    expect(getCombatSourceMeta('pistol').name).toBe('Tisaş M1911');
    expect(getCombatSourceMeta('knife').shortName).toBe('Bıçak');
    expect(getCombatSourceMeta('grenade').shortName).toBe('El Bombası');

    expect(calculateGrenadeDamage(1.0)).toBe(30);
    expect(calculateGrenadeDamage(1.5)).toBe(30);
    expect(calculateGrenadeDamage(5.0)).toBe(8);
    expect(calculateGrenadeDamage(5.5)).toBe(0);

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

describe('v0.7.3 kill feed sprite ölçüsü', () => {
  it('weapon sprite SVG renders at 24×9 with the 8:3 source ratio', () => {
    const markup = renderToStaticMarkup(createElement(WeaponPixelSprite, { weaponId: 'smg', width: 24, height: 9 }));
    expect(markup).toContain('width="24"');
    expect(markup).toContain('height="9"');
    expect(markup).toContain('viewBox="0 0 64 24"');
    expect(markup).toContain('preserveAspectRatio="none"');
  });
});

describe('v0.7.2 MPT-76 hareket artısı ve Poligon mermi dağılımı', () => {
  it('MPT-76 artısını hız ve duruşa göre genişletir, diğer silahların yayılımını korur', () => {
    expect(computeCrosshairMoveSpreadPx('rifle', 'primary', false, 0)).toBe(0);
    expect(computeCrosshairMoveSpreadPx('rifle', 'primary', false, 3.85)).toBeCloseTo(9.828, 2);
    const fullSpeedSpread = computeCrosshairMoveSpreadPx('rifle', 'primary', false, 5.5);
    expect(fullSpeedSpread).toBeCloseTo(14.04, 2);
    expect(computeCrosshairGapPx(8.5, fullSpeedSpread, true)).toBeCloseTo(22.96, 1);
    expect(getWeaponDisplayName('shotgun')).toBe('Beretta DT11');
    expect(computeCrosshairMoveSpreadPx('rifle', 'primary', true, 0)).toBe(-2);
    expect(computeCrosshairMoveSpreadPx('rifle', 'primary', true, 3)).toBeCloseTo(3.744, 2);
    expect(computeCrosshairMoveSpreadPx('smg', 'primary', false, 5.5)).toBeCloseTo(3.85, 5);
    expect(computeCrosshairMoveSpreadPx('rifle', 'pistol', false, 5.5)).toBeCloseTo(3.85, 5);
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

describe('v0.7.2 arkaplansız şırınga HUD yapısı', () => {
  it('şırıngayı E ile sağlık satırının üstünde gösterir ve kutu/ek etiket üretmez', () => {
    const hud = {
      mode: 'poligon', fps: 60, hp: 42, maxHp: 100, isAlive: true,
      awaitingDeploy: false, deployRemainingMs: 0, respawnRemainingMs: 0,
      isCrouching: false, isGrounded: true, isSlowWalking: false,
      isSpectator: false, spectatingName: null, weaponId: 'rifle', pendingWeaponId: 'rifle',
      activeSlot: 'primary', grenades: 1, healCharges: 1, isHealing: true, healProgress: 0.5,
      healCornerOpacity: 0, healToastSeq: 0, healToastAmount: 30, adsBlend: 0,
      activeAdsZoomFactor: 1, meleeSwingActive: false, ammo: 25, maxAmmo: 25,
      reserveAmmo: 125, pistolAmmo: 7, pistolMaxAmmo: 7, pistolReserveAmmo: 21,
      isReloading: false, reloadProgress: 0, spawnProtected: false,
      spawnProtectionRemainingMs: 0, crosshairSpreadPx: 0, hitmarkerKind: 'none',
      hitmarkerIsHeadshot: false, hitmarkerSeq: 0, damageIndicatorAngleRad: null,
      damageIndicatorOpacity: 0, damageCornerOpacity: 0, deathFallActive: false,
      deathFallProgress: 0, deathFallVignetteOpacity: 0, lastDeath: null,
      poligonKills: 0, poligonLastDamageText: null, poligonLastDamageIsHeadshot: false,
      scoreRed: 0, scoreBlue: 0, remainingSeconds: null, elapsedSeconds: 0,
      isOvertime: false, targetKills: null,
    } as HudTelemetry;
    const markup = renderToStaticMarkup(createElement(MatchHud, {
      hud, pingMs: null, showPerformanceHud: false, killFeed: [], floatingDamages: [],
      healToast: null, localPlayerId: 'local', overtimeBannerVisible: false,
      isFullscreen: false, isTablet: false, isPhone: false, scoreboardOpen: false,
      onToggleFullscreen: () => undefined, onOpenMenu: () => undefined,
      onToggleScoreboard: () => undefined,
    }));

    expect(markup.indexOf('hud-heal-slot')).toBeLessThan(markup.indexOf('hud-pixel-hp'));
    expect(markup).toContain('Can İğnesi uygulanıyor');
    expect(markup).toContain('>E</span>');
    expect(markup).toContain('viewBox="0 0 24 24"');
    expect(markup).toContain('hud-heal-progress-bar');
    expect(markup).not.toContain('[E]');
    expect(markup).not.toContain('hud-heal-qty');
    expect(markup).not.toContain('hud-heal-amount');
    expect(markup).not.toContain('hud-heal-meta');
  });
});

describe('Ayarlar, yönlendirme ve biçimlendirme yardımcıları', () => {
  it('ayarları güvenli aralıklara sıkıştırır ve piksel oranını doğru hesaplar', () => {
    const clamped = clampGameSettings({
      mouseSensitivity: 9.5,
      volume: -20,
      muted: true,
      graphicsQuality: 'performance',
      showPerformanceHud: false,
    });

    expect(clamped.mouseSensitivity).toBe(3.0);
    expect(clamped.volume).toBe(0);
    expect(clamped.muted).toBe(true);
    expect(clamped.graphicsQuality).toBe('performance');
    expect(clamped.showPerformanceHud).toBe(false);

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
