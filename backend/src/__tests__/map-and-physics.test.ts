import { describe, expect, it } from 'vitest';
import {
  ADS_ZOOM_FACTOR,
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  COMBAT_SOURCES,
  EQUIPMENT_SLOTS,
  FIREARM_IDS,
  GRENADE_CONFIG,
  KNIFE_CONFIG,
  MAP_MATERIAL_IDS,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  WEAPONS,
  aabbIntersects,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  canStandUp,
  createThrownGrenadeState,
  generatePelletDirections,
  getAimDirection,
  getCombatSourceMeta,
  getFirearmAdsZoomFactor,
  getFirearmConfig,
  getPlayerAABB,
  getPlayerEyeHeight,
  getPlayerHeight,
  isValidCombatSourceId,
  isValidEquipmentSlot,
  isValidFirearmId,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  sanitizePlayerInput,
  stepGrenadePhysics,
  stepPlayerPhysics,
  type AABB,
  type PlayerPhysicsState,
} from '@breakshooter/shared';

function makeStandingState(
  x: number,
  y: number,
  z: number,
  yaw = 0,
  overrides: Partial<PlayerPhysicsState> = {}
): PlayerPhysicsState {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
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

describe('AVM Harita Geometrisi, v0.4 Sabitleri ve Bütünlüğü', () => {
  it('tam olarak 58 benzersiz, çakışmasız, Z-simetrik AABB kutusu, 14 materyal grubu ve v0.4 sabitleri içerir', () => {
    expect(APP_VERSION).toBe('v0.4');
    expect(ADS_ZOOM_FACTOR).toBe(1.25);
    expect(EQUIPMENT_SLOTS).toEqual(['primary', 'pistol', 'knife', 'grenade']);
    expect(FIREARM_IDS).toEqual(['shotgun', 'rifle', 'smg', 'pistol']);
    expect(isValidEquipmentSlot('pistol')).toBe(true);
    expect(isValidCombatSourceId('pistol')).toBe(true);
    expect(isValidFirearmId('pistol')).toBe(true);
    expect(isValidFirearmId('knife')).toBe(false);

    expect(KNIFE_CONFIG.damage).toBe(50);
    expect(KNIFE_CONFIG.rangeMeters).toBe(2.3);
    expect(KNIFE_CONFIG.cooldownMs).toBe(625);
    expect(KNIFE_CONFIG.moveSpeedMultiplier).toBe(1.12);

    expect(GRENADE_CONFIG.maxCarry).toBe(1);
    expect(GRENADE_CONFIG.refillOnRespawn).toBe(false);
    expect(GRENADE_CONFIG.poligonRegenSeconds).toBe(0);
    expect(GRENADE_CONFIG.maxDamage).toBe(30);
    expect(GRENADE_CONFIG.minDamage).toBe(8);
    expect(GRENADE_CONFIG.fullDamageRadiusMeters).toBe(1.5);
    expect(GRENADE_CONFIG.blastRadiusMeters).toBe(5.0);
    expect(GRENADE_CONFIG.fuseSeconds).toBe(2.0);

    expect(PLAYER_PHYSICS.adsMoveSpeedMultiplier).toBe(0.8);
    expect(PLAYER_PHYSICS.spawnProtectionSeconds).toBe(3.0);

    expect(WEAPONS.shotgun.adsZoomFactor).toBe(1.1);
    expect(WEAPONS.rifle.adsZoomFactor).toBe(1.25);
    expect(WEAPONS.smg.adsZoomFactor).toBe(1.2);

    expect(PISTOL_CONFIG).toEqual({
      id: 'pistol',
      typeLabel: 'Tabanca',
      name: 'Tisaş M1911',
      shortName: 'M1911',
      damagePerPellet: 24,
      pellets: 1,
      fireRatePerSec: 4.5,
      semiAuto: true,
      magazineSize: 7,
      reserveAmmo: 14,
      reloadSeconds: 1.35,
      moveSpeedMultiplier: 1.08,
      adsZoomFactor: 1.15,
      baseSpreadRad: 0.008,
      airSpreadMultiplier: 2.6,
      falloffStartMeters: 18,
      falloffEndMeters: 42,
      minDamageRatio: 0.72,
      maxRangeMeters: 65,
    });

    expect(getFirearmConfig('pistol')).toBe(PISTOL_CONFIG);
    expect(getFirearmConfig('rifle')).toBe(WEAPONS.rifle);
    expect(getFirearmAdsZoomFactor('shotgun', 'primary')).toBe(1.1);
    expect(getFirearmAdsZoomFactor('rifle', 'primary')).toBe(1.25);
    expect(getFirearmAdsZoomFactor('smg', 'primary')).toBe(1.2);
    expect(getFirearmAdsZoomFactor('rifle', 'pistol')).toBe(1.15);
    expect(getFirearmAdsZoomFactor('rifle', 'knife')).toBe(1.0);
    expect(getFirearmAdsZoomFactor('rifle', 'grenade')).toBe(1.0);

    expect(COMBAT_SOURCES.pistol.name).toBe('Tisaş M1911');
    expect(getCombatSourceMeta('pistol').shortName).toBe('M1911');
    expect(COMBAT_SOURCES.knife.name).toBe('Taktik Bıçak');
    expect(getCombatSourceMeta('grenade').name).toBe('El Bombası');
    expect(getCombatSourceMeta('shotgun').name).toBe('Beretta Superpoze');
    expect(AVM_MAP_COLLIDERS).toHaveLength(58);

    const ids = new Set<string>();
    const materials = new Set<string>();
    const coverLowBoxes = AVM_MAP_COLLIDERS.filter((b) => b.category === 'cover_low');
    const coverMedBoxes = AVM_MAP_COLLIDERS.filter((b) => b.category === 'cover_med');

    expect(coverLowBoxes).toHaveLength(8);
    expect(coverMedBoxes).toHaveLength(12);

    for (const box of coverLowBoxes) {
      expect(box.minY).toBe(0);
      expect(box.maxY).toBe(0.78);
    }

    for (const box of coverMedBoxes) {
      expect(box.minY).toBe(0);
      expect(box.maxY).toBe(0.88);
    }

    const fountainBase = AVM_MAP_COLLIDERS.find((b) => b.id === 'atrium_fountain_base')!;
    const fountainSpire = AVM_MAP_COLLIDERS.find((b) => b.id === 'atrium_fountain_spire')!;
    expect(fountainBase.maxY).toBe(0.88);
    expect(fountainSpire.minY).toBe(0.88);
    expect(fountainSpire.maxY).toBe(1.72);

    for (const box of AVM_MAP_COLLIDERS) {
      expect(ids.has(box.id)).toBe(false);
      ids.add(box.id);
      materials.add(box.material);
      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minY).toBeLessThan(box.maxY);
      expect(box.minZ).toBeLessThan(box.maxZ);
    }

    expect(materials.size).toBe(14);
    for (const mat of MAP_MATERIAL_IDS) {
      expect(materials.has(mat)).toBe(true);
    }

    // 58 kutu arasında sıfır iç hacim çakışması (Z-fighting / çarpışma çakışması yok)
    for (let i = 0; i < AVM_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < AVM_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(AVM_MAP_COLLIDERS[i], AVM_MAP_COLLIDERS[j]),
          `Overlap detected: ${AVM_MAP_COLLIDERS[i].id} <-> ${AVM_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // %100 Z <-> -Z ayna simetrisi
    for (const box of AVM_MAP_COLLIDERS) {
      const mirrorExists = AVM_MAP_COLLIDERS.some(
        (other) =>
          Math.abs(other.minX - box.minX) < 1e-6 &&
          Math.abs(other.maxX - box.maxX) < 1e-6 &&
          Math.abs(other.minY - box.minY) < 1e-6 &&
          Math.abs(other.maxY - box.maxY) < 1e-6 &&
          Math.abs(other.minZ - -box.maxZ) < 1e-6 &&
          Math.abs(other.maxZ - -box.minZ) < 1e-6
      );
      expect(mirrorExists, `Missing Z-mirror for ${box.id}`).toBe(true);
    }
  });

  it('8 takım doğuş noktası (4v4) ve 12 Poligon hedefi çakışmasız, simetrik ve >= 6.0m aralıklıdır', () => {
    expect(SPAWN_POINTS).toHaveLength(8);
    const redSpawns = SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(4);
    expect(blueSpawns).toHaveLength(4);

    // Takım içi minimum 6.00m aralık
    for (const group of [redSpawns, blueSpawns]) {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const dist = Math.hypot(group[i].x - group[j].x, group[i].z - group[j].z);
          expect(dist).toBeGreaterThanOrEqual(6.0 - 1e-6);
        }
      }
    }

    // Z <-> -Z simetrisi (red_i <-> blue_i)
    for (let i = 0; i < 4; i += 1) {
      expect(redSpawns[i].x).toBe(blueSpawns[i].x);
      expect(redSpawns[i].z).toBe(-blueSpawns[i].z);
    }

    for (const sp of SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of AVM_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Spawn ${sp.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }

    const poligonStartBox = getPlayerAABB(
      POLIGON_SPAWN.x,
      POLIGON_SPAWN.y + 0.001,
      POLIGON_SPAWN.z,
      false
    );
    for (const collider of AVM_MAP_COLLIDERS) {
      expect(aabbIntersects(poligonStartBox, collider)).toBe(false);
    }

    expect(POLIGON_TARGETS).toHaveLength(12);
    for (const target of POLIGON_TARGETS) {
      expect(target.maxHp).toBe(100);
      const box = getPlayerAABB(
        target.x,
        target.y + 0.001,
        target.z,
        target.stance === 'crouching'
      );
      for (const collider of AVM_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Poligon target ${target.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }
  });

  it('arenadan (Z ∈ [-12,+12], X ∈ [-17.5,+17.5]) 8 doğuş noktasına doğrudan görüş hattı (LOS) sıfırdır', () => {
    const eyeY = getPlayerEyeHeight(false);
    const hw = PLAYER_PHYSICS.halfWidth;
    const cornerOffsets = [
      { dx: 0, dz: 0 },
      { dx: -hw, dz: -hw },
      { dx: hw, dz: -hw },
      { dx: -hw, dz: hw },
      { dx: hw, dz: hw },
    ];

    for (let ax = -17.5; ax <= 17.5; ax += 1.0) {
      for (let az = -12.0; az <= 12.0; az += 1.0) {
        const standBox = getPlayerAABB(ax, 0.01, az, false);
        const insideCollider = AVM_MAP_COLLIDERS.some((c) => aabbIntersects(standBox, c));
        if (insideCollider) continue;

        const origin = { x: ax, y: eyeY, z: az };
        for (const sp of SPAWN_POINTS) {
          for (const off of cornerOffsets) {
            const tx = sp.x + off.dx;
            const tz = sp.z + off.dz;
            const vx = tx - origin.x;
            const vz = tz - origin.z;
            const dist = Math.hypot(vx, vz);
            const dir = { x: vx / dist, y: 0, z: vz / dist };

            const wallHit = raycastMap(origin, dir, dist - 0.05, AVM_MAP_COLLIDERS);
            expect(
              wallHit,
              `LOS leak from (${ax},${az}) to ${sp.id} offset (${off.dx},${off.dz})`
            ).not.toBeNull();
          }
        }
      }
    }
  });
});

describe('3D Oyuncu Fiziği (Eğilme, Tavan Altı, Zıplama, Fıskiye 2. Zıplama, Stamina, AABB Kayma)', () => {
  it('eğilme boy ve göz yüksekliğini düşürür ve eğilirken koşma hızını engeller', () => {
    expect(getPlayerHeight(false)).toBe(1.8);
    expect(getPlayerEyeHeight(false)).toBe(1.62);
    expect(getPlayerHeight(true)).toBe(1.25);
    expect(getPlayerEyeHeight(true)).toBe(1.06);

    const start = makeStandingState(0, 0, -10, Math.PI); // +Z yönüne bakar
    const crouchedSprint = stepPlayerPhysics(
      start,
      { forward: 1, strafe: 0, sprint: true, crouch: true, jump: false, yaw: Math.PI, pitch: 0 },
      SERVER_TICK_DT,
      AVM_MAP_COLLIDERS
    );

    expect(crouchedSprint.isCrouching).toBe(true);
    expect(Math.abs(crouchedSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.crouchSpeed, 3);
    expect(crouchedSprint.stamina).toBe(PLAYER_PHYSICS.maxStamina);

    const standingSprint = stepPlayerPhysics(
      start,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: Math.PI, pitch: 0 },
      SERVER_TICK_DT,
      AVM_MAP_COLLIDERS
    );
    expect(standingSprint.isCrouching).toBe(false);
    expect(Math.abs(standingSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 3);
    expect(standingSprint.stamina).toBeLessThan(PLAYER_PHYSICS.maxStamina);
  });

  it('alçak tavan altında eğilen oyuncu tavan altından çıkmadan ayağa kalkamaz', () => {
    const lowCeilingColliders: AABB[] = [
      { minX: -10, maxX: 10, minY: -0.5, maxY: 0, minZ: -10, maxZ: 10 },
      { minX: -2, maxX: 2, minY: 1.5, maxY: 2.2, minZ: -2, maxZ: 2 },
    ];

    let state = makeStandingState(0, 0, 0, 0, { isCrouching: true });
    expect(canStandUp(0, 0, 0, lowCeilingColliders)).toBe(false);

    state = stepPlayerPhysics(
      state,
      { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowCeilingColliders
    );
    expect(state.isCrouching).toBe(true);

    for (let i = 0; i < 60; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        lowCeilingColliders
      );
    }
    expect(state.z).toBeLessThan(-2.35);
    expect(state.isCrouching).toBe(false);
  });

  it('v0.2 harita yüksekliklerinde hem 0.78m bank hem 0.88m çiçeklik üstüne tek zıplamayla çıkılabilir', () => {
    // 0.78m bank: atrium_bench_w_n -> X:[-5.2..-3.2], Y:[0..0.78], Z:[-9.5..-8.5]
    let benchState = makeStandingState(-4.2, 0, -10.2, Math.PI);
    let landedOnBench = false;

    for (let tick = 0; tick < 60; tick += 1) {
      benchState = stepPlayerPhysics(
        benchState,
        {
          forward: benchState.z < -9.0 ? 1 : 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (benchState.isGrounded && Math.abs(benchState.y - 0.78) < 0.01) {
        landedOnBench = true;
        break;
      }
    }
    expect(landedOnBench).toBe(true);
    expect(benchState.z).toBeGreaterThan(-9.5);
    expect(benchState.z).toBeLessThan(-8.5);

    // Tam ileri basılı tutulursa 0.78m bank tek zıplamayla üstünden atlanarak karşıya geçilebilir
    let vaultState = makeStandingState(-4.2, 0, -10.2, Math.PI);
    for (let tick = 0; tick < 60; tick += 1) {
      vaultState = stepPlayerPhysics(
        vaultState,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
    }
    expect(vaultState.isGrounded).toBe(true);
    expect(vaultState.z).toBeGreaterThan(-8.5);

    // 0.88m çiçeklik: atrium_planter_c_n -> X:[-1.6..1.6], Y:[0..0.88], Z:[-6.8..-5.8]
    let planterState = makeStandingState(0, 0, -7.5, Math.PI);
    let landedOnPlanter = false;

    for (let tick = 0; tick < 60; tick += 1) {
      planterState = stepPlayerPhysics(
        planterState,
        {
          forward: planterState.z < -6.3 ? 1 : 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (planterState.isGrounded && Math.abs(planterState.y - 0.88) < 0.01) {
        landedOnPlanter = true;
        break;
      }
    }
    expect(landedOnPlanter).toBe(true);
    expect(planterState.z).toBeGreaterThan(-6.8);
    expect(planterState.z).toBeLessThan(-5.8);
  });

  it('merkezi fıskiyede 1. zıplamayla tabana (0.88m), 2. zıplamayla kule tepesine (1.72m) çıkılabilir', () => {
    // atrium_fountain_base: X:[-2.2..2.2], Y:[0..0.88], Z:[-2.2..2.2]
    // atrium_fountain_spire: X:[-0.9..0.9], Y:[0.88..1.72], Z:[-0.9..0.9]
    let state = makeStandingState(0, 0, -2.9, Math.PI); // +Z yönüne bakar
    let landedOnBase = false;

    for (let tick = 0; tick < 60; tick += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (state.isGrounded && Math.abs(state.y - 0.88) < 0.01) {
        landedOnBase = true;
        break;
      }
    }
    expect(landedOnBase).toBe(true);
    expect(state.z).toBeGreaterThan(-2.2);
    expect(state.z).toBeLessThan(-0.9);

    // 2. zıplama: fıskiye tabanından (0.88m) fıskiye kulesi tepesine (1.72m)
    let landedOnSpire = false;
    for (let tick = 0; tick < 60; tick += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (state.isGrounded && Math.abs(state.y - 1.72) < 0.01) {
        landedOnSpire = true;
        break;
      }
    }
    expect(landedOnSpire).toBe(true);
    expect(state.z).toBeGreaterThan(-0.9);
    expect(state.z).toBeLessThan(0.9);
  });

  it('v0.3 koşu dayanıklılığı (stamina) 3.0 sn koşuda biter, 0 gecikmeyle 10.0 sn tam dolar ve %20 eşiğine kadar yorgun kilitler', () => {
    expect(PLAYER_PHYSICS.staminaDrainPerSec).toBeCloseTo(100 / 3, 6);
    expect(PLAYER_PHYSICS.staminaRegenPerSec).toBe(10);
    expect(PLAYER_PHYSICS.staminaRegenDelaySec).toBe(0);
    expect(PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold).toBe(20);

    const openFloor: AABB[] = [
      { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
    ];

    let state = makeStandingState(0, 0, 0, 0);

    // Dururken Shift basmak stamina harcamaz
    for (let i = 0; i < 60; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 0, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBe(100);
    expect(state.sprintExhausted).toBe(false);

    // 1.5 sn (90 tick) koşu -> tam 50 stamina harcanır
    for (let i = 0; i < 90; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(50, 2);
    expect(state.sprintExhausted).toBe(false);
    expect(Math.abs(state.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 2);

    // 1.5 sn daha (toplam 3.0 sn / 180 tick) koşu -> 0'a iner ve sprintExhausted = true olur
    for (let i = 0; i < 90; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBe(0);
    expect(state.sprintExhausted).toBe(true);

    // 0 gecikme: ilk tickte bile Shift basılı tutulsa yürüyüş hızında kalır ve dolum hemen başlar
    state = stepPlayerPhysics(
      state,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(state.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);
    expect(state.stamina).toBeCloseTo(10 / 60, 4);
    expect(state.sprintExhausted).toBe(true);

    // 1.9 sn'ye tamamla (113 tick daha -> toplam 114 tick = 1.9 sn -> 19 stamina < 20): hala yorgun
    for (let i = 0; i < 113; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(19, 2);
    expect(state.sprintExhausted).toBe(true);
    expect(Math.abs(state.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);

    // 0.1 sn daha (6 tick -> tam 2.0 sn / 120 tick -> 20 stamina): yorgunluk kalkar!
    for (let i = 0; i < 6; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(20, 2);
    expect(state.sprintExhausted).toBe(false);

    // 8.0 sn daha (toplam 10.0 sn / 600 tick) dolum -> tam 100.0 stamina
    for (let i = 0; i < 480; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBe(100);
    expect(state.sprintExhausted).toBe(false);

    // Tekrar koşulabilir
    state = stepPlayerPhysics(
      state,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(state.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 2);
  });

  it('duvara çapraz yürürken AABB eksen kayması çalışır ve duvardan geçilmez', () => {
    let state = makeStandingState(17.4, 0, -13.0, 0);

    for (let i = 0; i < 30; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 1, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
    }

    expect(state.x).toBeCloseTo(18.0 - PLAYER_PHYSICS.halfWidth, 3);
    expect(state.z).toBeLessThan(-14.5);
  });

  it('v0.4 ADS (ads: true) yürüyüş/eğilmede -%20 hız düşüşü uygular, sprinti kilitler ve stamina dolumunu sürdürür', () => {
    const openFloor: AABB[] = [
      { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
    ];

    // sanitizePlayerInput ads bayrağını güvenli biçimde boolean'a çevirir
    const sanitizedAds = sanitizePlayerInput({
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      ads: true,
      yaw: 0,
      pitch: 0,
    });
    expect(sanitizedAds?.ads).toBe(true);

    const sanitizedNoAds = sanitizePlayerInput({
      seq: 2,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      yaw: 0,
      pitch: 0,
    });
    expect(sanitizedNoAds?.ads).toBe(false);

    // 1. Ayakta yürürken ADS -> walkSpeed * 0.80 (4.4 m/s)
    const walkAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(walkAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // 2. Eğilirken ADS -> crouchSpeed * 0.80 (2.4 m/s)
    const crouchAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: true,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(crouchAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.crouchSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // 3. Sprint basılıyken ADS -> sprint kapanır (walkSpeed * 0.80), stamina harcanmaz ve dolmaya devam eder
    let sprintAdsState = makeStandingState(0, 0, 0, 0, {
      stamina: 15,
      sprintExhausted: true,
    });
    for (let i = 0; i < 60; i += 1) {
      sprintAdsState = stepPlayerPhysics(
        sprintAdsState,
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          ads: true,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(Math.abs(sprintAdsState.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
    expect(sprintAdsState.stamina).toBeCloseTo(25, 2);
    expect(sprintAdsState.sprintExhausted).toBe(false);

    // 4. Tabanca hız çarpanı (1.08) + ADS (0.80) birlikte çarpılır
    const pistolAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, {
        moveSpeedMultiplier: PISTOL_CONFIG.moveSpeedMultiplier,
      }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(pistolAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        PISTOL_CONFIG.moveSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
  });
});

describe('Havada Atış Dağılımı (airSpreadMultiplier) ve Raycast', () => {
  it('havadayken (isGrounded === false) tüm silahların dağılımı artar ve eğilme indirimi uygulanmaz', () => {
    const baseDir = getAimDirection(0, 0);
    // rng = 1 -> açı 2π (cos=1, sin=0), radialFraction = sqrt(1) = 1 -> maksimum yayılım açısı
    const maxRng = () => 1;

    const angleOf = (dir: { x: number; y: number; z: number }) =>
      Math.acos(Math.max(-1, Math.min(1, dir.x * baseDir.x + dir.y * baseDir.y + dir.z * baseDir.z)));

    // Sarsılmaz MPT-76: yerde 0.006 rad, havada min 0.032 rad (eğilse bile!)
    const [rifleGround] = generatePelletDirections(baseDir, WEAPONS.rifle, false, true, maxRng);
    const [rifleAir] = generatePelletDirections(baseDir, WEAPONS.rifle, false, false, maxRng);
    const [rifleAirCrouch] = generatePelletDirections(baseDir, WEAPONS.rifle, true, false, maxRng);
    expect(angleOf(rifleGround)).toBeCloseTo(WEAPONS.rifle.baseSpreadRad, 4);
    expect(angleOf(rifleAir)).toBeCloseTo(0.032, 4);
    expect(angleOf(rifleAirCrouch)).toBeCloseTo(0.032, 4);

    // M11 UZI: yerde 0.014 rad, havada 0.014 * 2.8 = 0.0392 rad
    const [smgGround] = generatePelletDirections(baseDir, WEAPONS.smg, false, true, maxRng);
    const [smgAir] = generatePelletDirections(baseDir, WEAPONS.smg, true, false, maxRng);
    expect(angleOf(smgGround)).toBeCloseTo(WEAPONS.smg.baseSpreadRad, 4);
    expect(angleOf(smgAir)).toBeCloseTo(
      WEAPONS.smg.baseSpreadRad * WEAPONS.smg.airSpreadMultiplier,
      4
    );

    // Beretta Superpoze: 8 saçma, havada 1.45x daha geniş halka
    const shotgunGround = generatePelletDirections(baseDir, WEAPONS.shotgun, false, true, maxRng);
    const shotgunAir = generatePelletDirections(baseDir, WEAPONS.shotgun, true, false, maxRng);
    expect(shotgunGround).toHaveLength(8);
    expect(shotgunAir).toHaveLength(8);
    expect(angleOf(shotgunAir[1])).toBeCloseTo(
      WEAPONS.shotgun.baseSpreadRad * WEAPONS.shotgun.airSpreadMultiplier,
      3
    );
    expect(angleOf(shotgunAir[1])).toBeGreaterThan(angleOf(shotgunGround[1]) * 1.4);

    // Tisaş M1911: yerde 0.008 rad, eğilmede 0.006 rad, havada 0.008 * 2.6 = 0.0208 rad (eğilme indirimi yok)
    const [pistolGround] = generatePelletDirections(baseDir, PISTOL_CONFIG, false, true, maxRng);
    const [pistolCrouch] = generatePelletDirections(baseDir, PISTOL_CONFIG, true, true, maxRng);
    const [pistolAir] = generatePelletDirections(baseDir, PISTOL_CONFIG, true, false, maxRng);
    expect(angleOf(pistolGround)).toBeCloseTo(PISTOL_CONFIG.baseSpreadRad, 4);
    expect(angleOf(pistolCrouch)).toBeCloseTo(PISTOL_CONFIG.baseSpreadRad * 0.75, 4);
    expect(angleOf(pistolAir)).toBeCloseTo(
      PISTOL_CONFIG.baseSpreadRad * PISTOL_CONFIG.airSpreadMultiplier,
      4
    );

    // Tisaş M1911 mesafe hasar düşüşü: <=18m -> 24, 30m -> 21, >=42m -> 17 (24 * 0.72)
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5)).toBe(24);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 18)).toBe(24);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 30)).toBe(21);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42)).toBe(17);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 65)).toBe(17);
  });

  it('duvar arkasına saklanan oyuncuyu harita raycast engeller', () => {
    const shooterEye = { x: 0, y: getPlayerEyeHeight(false), z: -18.0 };
    const targetPos = { x: 0, y: 0, z: -14.0 };
    const dir = getAimDirection(Math.PI, 0);

    const wallHit = raycastMap(shooterEye, dir, 65, AVM_MAP_COLLIDERS);
    const targetHit = raycastPlayerBox(shooterEye, dir, 65, targetPos, false);

    expect(wallHit).not.toBeNull();
    expect(targetHit).not.toBeNull();
    expect(wallHit!.distance).toBeLessThan(targetHit!.distance);

    const occludedTargetHit = raycastPlayerBox(
      shooterEye,
      dir,
      wallHit!.distance,
      targetPos,
      false
    );
    expect(occludedTargetHit).toBeNull();
  });

  it('0.88m orta siper alt gövde atışlarını engellerken eğilen/ayakta göz hizasından nişana izin verir', () => {
    // atrium_planter_c_n: X:[-1.6..1.6], Y:[0..0.88], Z:[-6.8..-5.8]
    const lowBodyRay = { x: 0, y: 0.7, z: -9.0 };
    const dir = getAimDirection(Math.PI, 0);
    const wallHit = raycastMap(lowBodyRay, dir, 10, AVM_MAP_COLLIDERS);
    expect(wallHit).not.toBeNull();
    expect(wallHit!.colliderId).toBe('atrium_planter_c_n');

    // Eğilmiş göz (1.06m > 0.88m) ve ayakta göz (1.62m > 0.88m) siper üstünden geçer
    const crouchEyeClear = raycastMap(
      { x: 0, y: getPlayerEyeHeight(true), z: -9.0 },
      dir,
      4.0,
      AVM_MAP_COLLIDERS
    );
    expect(crouchEyeClear).toBeNull();
  });

  it('raycastAABB yüzey normalini doğru döndürür', () => {
    const box: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 4, maxZ: 6 };
    const hit = raycastAABB({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.distance).toBeCloseTo(4, 5);
    expect(hit!.normal).toEqual({ x: 0, y: 0, z: -1 });
  });
});

describe('El Bombası Fiziği (stepGrenadePhysics) ve Hasar Düşüşü (calculateGrenadeDamage)', () => {
  it('calculateGrenadeDamage <= 1.5m tam 30, 1.5–5.0m doğrusal düşüş (min 8) ve > 5.0m 0 döndürür', () => {
    expect(calculateGrenadeDamage(0)).toBe(30);
    expect(calculateGrenadeDamage(1.0)).toBe(30);
    expect(calculateGrenadeDamage(1.5)).toBe(30);
    expect(calculateGrenadeDamage(3.25)).toBe(19);
    expect(calculateGrenadeDamage(5.0)).toBe(8);
    expect(calculateGrenadeDamage(5.001)).toBe(0);
    expect(calculateGrenadeDamage(12)).toBe(0);
  });

  it('stepGrenadePhysics duvar, tavan ve zemin sekmesini restitution=0.42 ve sürtünmeyle uygular, duvardan geçmez', () => {
    // 1. Duvar sekmesi: doğu duvarına (minX = 18.0, açık koridor z = -5.0) doğru fırlat
    let wallGrenade = createThrownGrenadeState(
      { x: 16.5, y: 1.62, z: -5.0 },
      -Math.PI / 2, // +X yönü
      0,
      AVM_MAP_COLLIDERS
    );
    expect(wallGrenade.vx).toBeGreaterThan(15);

    let bouncedBack = false;
    for (let i = 0; i < 120; i += 1) {
      wallGrenade = stepGrenadePhysics(wallGrenade, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
      expect(wallGrenade.x).toBeLessThanOrEqual(18.0 - GRENADE_CONFIG.radiusMeters + 1e-4);
      if (wallGrenade.vx < 0) {
        bouncedBack = true;
      }
    }
    expect(bouncedBack).toBe(true);
    expect(wallGrenade.y).toBeCloseTo(GRENADE_CONFIG.radiusMeters, 2);

    // 2. Duvara yapışık oyuncunun gözünden (shell_wall_e önünde z = -5.0) fırlatıldığında duvar içine gömülmez
    const tightSpawn = createThrownGrenadeState(
      { x: 17.64, y: 1.62, z: -5.0 },
      -Math.PI / 2,
      0,
      AVM_MAP_COLLIDERS
    );
    const r = GRENADE_CONFIG.radiusMeters;
    const spawnBox: AABB = {
      minX: tightSpawn.x - r,
      maxX: tightSpawn.x + r,
      minY: tightSpawn.y - r,
      maxY: tightSpawn.y + r,
      minZ: tightSpawn.z - r,
      maxZ: tightSpawn.z + r,
    };
    for (const box of AVM_MAP_COLLIDERS) {
      expect(aabbIntersects(spawnBox, box)).toBe(false);
    }

    // 3. Tavan sekmesi: yukarı fırlatıldığında 6.0m tavandan seker
    let ceilingGrenade = createThrownGrenadeState(
      { x: 0, y: 1.62, z: -10 },
      0,
      PLAYER_PHYSICS.maxPitchRad,
      AVM_MAP_COLLIDERS
    );
    let hitCeiling = false;
    for (let i = 0; i < 60; i += 1) {
      const prevVy = ceilingGrenade.vy;
      ceilingGrenade = stepGrenadePhysics(ceilingGrenade, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
      expect(ceilingGrenade.y).toBeLessThanOrEqual(6.0 - r + 1e-4);
      if (prevVy > 0 && ceilingGrenade.vy < 0 && ceilingGrenade.y > 5.0) {
        hitCeiling = true;
      }
    }
    expect(hitCeiling).toBe(true);
  });
});
