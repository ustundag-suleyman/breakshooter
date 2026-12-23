import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ADS_ZOOM_FACTOR,
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  FORMAT_TEAM_CAPACITY,
  GRENADE_CONFIG,
  KNIFE_CONFIG,
  MAP_MATERIAL_IDS,
  MATCH_FORMATS,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  SERVER_TICK_DT,
  WEAPONS,
  calculateGrenadeDamage,
  createThrownGrenadeState,
  generatePelletDirections,
  getCombatSourceMeta,
  stepGrenadePhysics,
  type MapMaterialId,
  type PlayerMatchStat,
  type PlayerNetState,
  type PlayerPhysicsState,
} from '@breakshooter/shared';
import { EffectsPool } from '../EffectsPool.ts';
import {
  ADS_CAMERA_FOV_DEG,
  ADS_SENSITIVITY_MULTIPLIER,
  canUseAds,
  computeDamageCornerDecaySec,
  computeDamageCornerPeak,
  computeKdRatio,
  computeReloadShellCount,
  cycleEquipmentSlot,
  getSlotMoveSpeedMultiplier,
  resolveQuickToggleSlot,
  sortMatchStatsAndPickMvp,
} from '../equipment.ts';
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
  return {
    getMapTexture: (_id: MapMaterialId) => dummyTex as unknown as THREE.CanvasTexture,
    getTeamSkin: () => {
      throw new Error('not needed');
    },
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
    ammo: WEAPONS.rifle.magazineSize,
    reserveAmmo: WEAPONS.rifle.reserveAmmo,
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

describe('LocalPredictionController & RemotePlayerInterpolator (v0.3 stamina ve slot hızı)', () => {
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
            sprint: false,
            crouch: false,
            jump: false,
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

  it('3.0 sn koşuda stamina sıfırlanır, 2.0 sn dinlenmede %20 kilidi açılır ve 10.0 sn tam dolar', () => {
    const controller = new LocalPredictionController(makePhysicsState());
    controller.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));

    // Tam 3.0 sn (180 tick) boyunca koş -> stamina 0 ve sprintExhausted true
    const sprintTicks = Math.round(3.0 / SERVER_TICK_DT);
    for (let i = 0; i < sprintTicks; i += 1) {
      controller.applyLocalStep(
        {
          dt: SERVER_TICK_DT,
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
    }

    expect(controller.getState().stamina).toBe(0);
    expect(controller.getState().sprintExhausted).toBe(true);

    // 1.5 sn dinlen (15 < 20) -> hâlâ yorgun
    const partialRestTicks = Math.floor(1.5 / SERVER_TICK_DT);
    for (let i = 0; i < partialRestTicks; i += 1) {
      controller.applyLocalStep(
        {
          dt: SERVER_TICK_DT,
          forward: 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
    }
    expect(controller.getState().sprintExhausted).toBe(true);

    // +0.6 sn daha dinlen (toplam 2.1 sn -> ~21 >= 20) -> kilit açılır
    const unlockTicks = Math.ceil(0.6 / SERVER_TICK_DT);
    for (let i = 0; i < unlockTicks; i += 1) {
      controller.applyLocalStep(
        {
          dt: SERVER_TICK_DT,
          forward: 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
    }
    expect(controller.getState().stamina).toBeGreaterThanOrEqual(20);
    expect(controller.getState().sprintExhausted).toBe(false);

    // Kalan ~8.0 sn dinlenince tam 100'e ulaşır
    const fullRestTicks = Math.ceil(8.0 / SERVER_TICK_DT);
    for (let i = 0; i < fullRestTicks; i += 1) {
      controller.applyLocalStep(
        {
          dt: SERVER_TICK_DT,
          forward: 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        1.0
      );
    }
    expect(controller.getState().stamina).toBe(100);
  });

  it('mutabakatta bıçak slotunda +12% hız çarpanını uygular', () => {
    const controller = new LocalPredictionController(makePhysicsState());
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

describe('v0.3 1P/3P Pixel-Art Silah, Kırmızı 12 Cal Fişek, Bıçak, Bomba ve Efekt Havuzu', () => {
  it('3 ana silah, kırmızı 12 cal fişek, taktik bıçak ve el bombası doğru parça yapısına sahiptir', () => {
    const shotgun = buildWeaponMesh('shotgun');
    const rifle = buildWeaponMesh('rifle');
    const smg = buildWeaponMesh('smg');
    const shell = buildShotgunShellMesh();
    const knife = buildKnifeMesh();
    const grenadeWorld = buildGrenadeMesh(true);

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

    disposeObjectTree(shotgun.group);
    disposeObjectTree(rifle.group);
    disposeObjectTree(smg.group);
    disposeObjectTree(shell.group);
    shell.ownedTexture?.dispose();
    disposeObjectTree(knife.group);
    disposeObjectTree(grenadeWorld.group);
  });

  it('ViewmodelController Beretta kırmızı fişek yükleme, ADS, bıçak savurma ve bomba atma animasyonlarını çalıştırır', () => {
    const vm = new ViewmodelController();

    // Beretta Superpoze: 0.20..0.80 arasında kırmızı 12 cal fişek görünür, dışında gizli
    vm.setWeapon('shotgun');
    vm.setReloadShellCount(3);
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

    // MPT-76 & UZI ADS + reload
    for (const id of ['rifle', 'smg'] as const) {
      vm.setWeapon(id);
      vm.setAdsBlend(1);
      vm.triggerFire();
      vm.update(0.016, 5.5, true, false);
      vm.setAdsBlend(0);
      vm.setReloadState(true, 0.5);
      vm.update(0.016, 0, true, false);
      vm.setReloadState(true, 0.82);
      vm.update(0.016, 0, true, false);
      vm.setReloadState(false, 0);
    }

    // Bıçak savurma & El Bombası fırlatma
    vm.setActiveSlot('knife');
    vm.triggerMelee();
    vm.update(0.1, 6.0, true, false);
    vm.update(0.3, 0, true, false);

    vm.setActiveSlot('grenade');
    vm.triggerGrenadeThrow();
    vm.setActiveSlot('primary');
    vm.update(0.1, 2.0, true, false);
    vm.update(0.2, 2.0, true, false);

    vm.dispose();
  });

  it('EffectsPool mermi izi, kıvılcım ve bomba patlama efektlerini havuzdan hatasız yürütür', () => {
    const pool = new EffectsPool();
    pool.spawnTracer({ x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.5, z: -10 }, 'rifle');
    pool.spawnSparks({ x: 0, y: 1.5, z: -10 }, 'hit');
    pool.spawnExplosion({ x: 2, y: 0.4, z: -5 });

    for (let i = 0; i < 35; i += 1) {
      pool.update(0.02);
    }
    pool.clear();
    pool.dispose();
  });
});

describe('v0.3 Scroll slot geçişi, ADS kuralları, hasar vinyeti ve MVP sıralaması', () => {
  it('Scroll döngüsü primary <-> knife <-> grenade geçer ve 0 bombada grenade slotunu atlar', () => {
    expect(cycleEquipmentSlot('primary', 1, 1)).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 1)).toBe('grenade');
    expect(cycleEquipmentSlot('grenade', 1, 1)).toBe('primary');
    expect(cycleEquipmentSlot('primary', -1, 1)).toBe('grenade');

    // Bomba 0 iken grenade atlanır
    expect(cycleEquipmentSlot('primary', 1, 0)).toBe('knife');
    expect(cycleEquipmentSlot('knife', 1, 0)).toBe('primary');
    expect(cycleEquipmentSlot('primary', -1, 0)).toBe('knife');

    // Q hızlı geçişi boş bombaya dönemez
    expect(resolveQuickToggleSlot('primary', 'grenade', 0)).toBe('knife');
    expect(resolveQuickToggleSlot('primary', 'grenade', 1)).toBe('grenade');
    expect(resolveQuickToggleSlot('knife', 'primary', 0)).toBe('primary');
  });

  it('Sağ tık 1.25x ADS yalnızca canlı, aktif, primary slotta ve şarjör/fırlatma yokken çalışır', () => {
    expect(ADS_CAMERA_FOV_DEG).toBeCloseTo(60, 4);
    expect(ADS_SENSITIVITY_MULTIPLIER).toBeCloseTo(0.8, 4);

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
    expect(canUseAds({ ...base, held: false })).toBe(false);
    expect(canUseAds({ ...base, activeSlot: 'knife' })).toBe(false);
    expect(canUseAds({ ...base, activeSlot: 'grenade' })).toBe(false);
    expect(canUseAds({ ...base, isReloading: true })).toBe(false);
    expect(canUseAds({ ...base, isThrowingGrenade: true })).toBe(false);
    expect(canUseAds({ ...base, isAlive: false })).toBe(false);
    expect(canUseAds({ ...base, isSpectator: true })).toBe(false);
    expect(canUseAds({ ...base, inputBlocked: true })).toBe(false);
    expect(canUseAds({ ...base, controlActive: false })).toBe(false);
  });

  it('eksik fişek sayısını (1..4), slot hız çarpanlarını ve 4 köşe hasar eğrisini doğru hesaplar', () => {
    expect(computeReloadShellCount('shotgun', 0, 24)).toBe(4);
    expect(computeReloadShellCount('shotgun', 2, 24)).toBe(2);
    expect(computeReloadShellCount('shotgun', 3, 24)).toBe(1);
    expect(computeReloadShellCount('shotgun', 0, 2)).toBe(2);

    expect(getSlotMoveSpeedMultiplier('rifle', 'knife')).toBe(1.12);
    expect(getSlotMoveSpeedMultiplier('smg', 'grenade')).toBe(1.0);
    expect(getSlotMoveSpeedMultiplier('smg', 'primary')).toBe(1.1);

    const lightPeak = computeDamageCornerPeak(11);
    const mediumPeak = computeDamageCornerPeak(30);
    const heavyPeak = computeDamageCornerPeak(80);
    expect(lightPeak).toBeGreaterThanOrEqual(0.35);
    expect(mediumPeak).toBeGreaterThan(lightPeak);
    expect(heavyPeak).toBe(0.95);

    expect(computeDamageCornerDecaySec(17)).toBe(0.36);
    expect(computeDamageCornerDecaySec(30)).toBe(0.46);
    expect(computeDamageCornerDecaySec(80)).toBe(0.56);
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
});

describe('v0.3 Tablet algılama kuralı (yalnızca tablet, telefon ve masaüstü hariç)', () => {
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

describe('v0.3 Paylaşımlı sözleşme uyumu (silah dengesi, bıçak, bomba fiziği & kaynak meta)', () => {
  it('v0.3 sürümünü, yeni silah kapasitelerini, bıçak/bomba sabitlerini ve kaynak metayı kullanır', () => {
    expect(APP_VERSION).toBe('v0.3');
    expect(ADS_ZOOM_FACTOR).toBe(1.25);
    expect(MATCH_FORMATS).toContain('4v4');
    expect(FORMAT_TEAM_CAPACITY['4v4']).toBe(4);

    expect(WEAPONS.shotgun.typeLabel).toBe('Pompalı Tüfek');
    expect(WEAPONS.shotgun.name).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.damagePerPellet).toBe(10);
    expect(WEAPONS.shotgun.magazineSize).toBe(4);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(24);

    expect(WEAPONS.rifle.damagePerPellet).toBe(17);
    expect(WEAPONS.rifle.magazineSize).toBe(30);
    expect(WEAPONS.rifle.reserveAmmo).toBe(90);

    expect(WEAPONS.smg.damagePerPellet).toBe(11);
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(96);

    expect(KNIFE_CONFIG.damage).toBe(50);
    expect(KNIFE_CONFIG.rangeMeters).toBe(2.3);
    expect(KNIFE_CONFIG.cooldownMs).toBe(625);
    expect(KNIFE_CONFIG.moveSpeedMultiplier).toBe(1.12);

    expect(GRENADE_CONFIG.maxCarry).toBe(1);
    expect(GRENADE_CONFIG.poligonRegenSeconds).toBe(4.0);
    expect(GRENADE_CONFIG.maxDamage).toBe(30);
    expect(GRENADE_CONFIG.minDamage).toBe(8);
    expect(GRENADE_CONFIG.fuseSeconds).toBe(2.0);

    expect(getCombatSourceMeta('knife').shortName).toBe('Bıçak');
    expect(getCombatSourceMeta('grenade').shortName).toBe('El Bombası');
    expect(getCombatSourceMeta('shotgun').name).toBe('Beretta Superpoze');

    expect(calculateGrenadeDamage(1.0)).toBe(30);
    expect(calculateGrenadeDamage(1.5)).toBe(30);
    expect(calculateGrenadeDamage(5.0)).toBe(8);
    expect(calculateGrenadeDamage(5.5)).toBe(0);

    // Poligon el bombası fiziği paylaşımlı stepGrenadePhysics ile zemin üstünde kalır
    let g = createThrownGrenadeState({ x: 0, y: 1.62, z: -13.5 }, Math.PI, 0);
    for (let i = 0; i < 120; i += 1) {
      g = stepGrenadePhysics(g, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
    }
    expect(g.y).toBeGreaterThanOrEqual(GRENADE_CONFIG.radiusMeters - 0.01);

    // Havada dağılım yerden anlamlı biçimde geniştir
    const base = { x: 0, y: 0, z: -1 };
    const groundedDir = generatePelletDirections(base, WEAPONS.rifle, false, true, () => 0.99)[0];
    const airDir = generatePelletDirections(base, WEAPONS.rifle, false, false, () => 0.99)[0];
    const groundedAngle = Math.acos(Math.min(1, -groundedDir.z));
    const airAngle = Math.acos(Math.min(1, -airDir.z));
    expect(airAngle).toBeGreaterThan(groundedAngle * 3);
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
