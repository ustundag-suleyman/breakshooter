import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  FORMAT_TEAM_CAPACITY,
  MAP_MATERIAL_IDS,
  MATCH_FORMATS,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  SERVER_TICK_DT,
  WEAPONS,
  generatePelletDirections,
  type MapMaterialId,
  type PlayerNetState,
  type PlayerPhysicsState,
} from '@breakshooter/shared';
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
import { ViewmodelController, buildWeaponMesh, disposeObjectTree } from '../WeaponModels.ts';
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

    // 58 kutu × 6 yüz × 2 üçgen = 696 üçgen
    expect(totalTriangles).toBe(58 * 12);
    built.dispose();
    atlas.dispose();
  });
});

describe('LocalPredictionController & RemotePlayerInterpolator (v0.2 stamina dahil)', () => {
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

  it('koşuda stamina tüketir, sıfırlanınca yorulur ve %25 eşiğine kadar kilidi korur', () => {
    const controller = new LocalPredictionController(makePhysicsState());
    controller.reconcile(makeNetPlayer({ lastProcessedSeq: 0 }));

    // 4.1 sn boyunca koş -> stamina 0 ve sprintExhausted true olmalı
    const sprintTicks = Math.ceil(4.1 / SERVER_TICK_DT);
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

    // 2.0 sn dinlen (0.45s gecikme + 1.55s * 18/sn = ~27.9 >= 25) -> kilit açılır
    const restTicks = Math.ceil(2.0 / SERVER_TICK_DT);
    for (let i = 0; i < restTicks; i += 1) {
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

    expect(controller.getState().stamina).toBeGreaterThanOrEqual(
      PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold
    );
    expect(controller.getState().sprintExhausted).toBe(false);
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

describe('v0.2 Detaylı 1P/3P Pixel-Art Silah Modelleri', () => {
  it('3 silahın her biri 11–14 kutudan oluşur ve silaha özel animasyon parçalarına sahiptir', () => {
    const shotgun = buildWeaponMesh('shotgun');
    const rifle = buildWeaponMesh('rifle');
    const smg = buildWeaponMesh('smg');

    expect(shotgun.structuralPartCount).toBeGreaterThanOrEqual(11);
    expect(shotgun.structuralPartCount).toBeLessThanOrEqual(14);
    expect(shotgun.barrelPivot).not.toBeNull();

    expect(rifle.structuralPartCount).toBeGreaterThanOrEqual(11);
    expect(rifle.structuralPartCount).toBeLessThanOrEqual(14);
    expect(rifle.magazinePart).not.toBeNull();
    expect(rifle.chargingPart).not.toBeNull();

    expect(smg.structuralPartCount).toBeGreaterThanOrEqual(11);
    expect(smg.structuralPartCount).toBeLessThanOrEqual(14);
    expect(smg.magazinePart).not.toBeNull();
    expect(smg.chargingPart).not.toBeNull();

    disposeObjectTree(shotgun.group);
    disposeObjectTree(rifle.group);
    disposeObjectTree(smg.group);
  });

  it('ViewmodelController tüm silahlarda atış ve şarjör animasyonlarını hatasız çalıştırır', () => {
    const vm = new ViewmodelController();
    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      vm.setWeapon(id);
      vm.triggerFire();
      vm.update(0.016, 5.5, true, false);
      vm.setReloadState(true, 0.5);
      vm.update(0.016, 0, true, false);
      vm.setReloadState(true, 0.9);
      vm.update(0.016, 0, true, false);
      vm.setReloadState(false, 0);
      vm.update(0.016, 0, true, false);
    }
    vm.dispose();
  });
});

describe('v0.2 Tablet algılama kuralı (yalnızca tablet, telefon ve masaüstü hariç)', () => {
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

describe('v0.2 Paylaşımlı sözleşme uyumu (silah adları, 4v4, havada dağılım)', () => {
  it('v0.2 sürümünü, 4v4 kapasitesini ve iki katmanlı sonlu mermi silah tanımlarını kullanır', () => {
    expect(APP_VERSION).toBe('v0.2');
    expect(MATCH_FORMATS).toContain('4v4');
    expect(FORMAT_TEAM_CAPACITY['4v4']).toBe(4);

    expect(WEAPONS.shotgun.typeLabel).toBe('Pompalı Tüfek');
    expect(WEAPONS.shotgun.name).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.damagePerPellet).toBe(11);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(24);

    expect(WEAPONS.rifle.typeLabel).toBe('Tam Otomatik Tüfek');
    expect(WEAPONS.rifle.name).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.damagePerPellet).toBe(19);
    expect(WEAPONS.rifle.magazineSize).toBe(30);
    expect(WEAPONS.rifle.reserveAmmo).toBe(90);

    expect(WEAPONS.smg.typeLabel).toBe('Hafif Makineli Tüfek');
    expect(WEAPONS.smg.name).toBe('M11 UZI');
    expect(WEAPONS.smg.damagePerPellet).toBe(12);
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(128);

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
