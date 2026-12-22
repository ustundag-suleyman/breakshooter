import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  MAP_MATERIAL_IDS,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  aabbIntersects,
  canStandUp,
  getAimDirection,
  getPlayerAABB,
  getPlayerEyeHeight,
  getPlayerHeight,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  stepPlayerPhysics,
  type AABB,
  type PlayerPhysicsState,
} from '@breakshooter/shared';

function makeStandingState(x: number, y: number, z: number, yaw = 0): PlayerPhysicsState {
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
  };
}

describe('AVM Harita Geometrisi ve Bütünlüğü', () => {
  it('tam olarak 58 benzersiz, çakışmasız AABB kutusu ve 14 materyal grubu içerir', () => {
    expect(APP_VERSION).toBe('v0.1');
    expect(AVM_MAP_COLLIDERS).toHaveLength(58);

    const ids = new Set<string>();
    const materials = new Set<string>();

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
  });

  it('6 takım doğuş noktası ve 12 Poligon hedefi hiçbir duvarla çakışmaz', () => {
    expect(SPAWN_POINTS).toHaveLength(6);
    expect(SPAWN_POINTS.filter((s) => s.team === 'red')).toHaveLength(3);
    expect(SPAWN_POINTS.filter((s) => s.team === 'blue')).toHaveLength(3);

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

  it('spawn odaları arasında doğrudan görüş hattı (LOS) duvarlarca engellenir', () => {
    const redMid = SPAWN_POINTS.find((s) => s.id === 'red_2')!;
    const blueMid = SPAWN_POINTS.find((s) => s.id === 'blue_2')!;
    const origin = { x: redMid.x, y: getPlayerEyeHeight(false), z: redMid.z };
    const dir = getAimDirection(Math.PI, 0); // +Z yönü (Mavi spawn'a doğru)
    const dist = Math.abs(blueMid.z - redMid.z);

    const wallHit = raycastMap(origin, dir, dist, AVM_MAP_COLLIDERS);
    expect(wallHit).not.toBeNull();
    expect(wallHit!.distance).toBeLessThan(dist);
    expect(wallHit!.colliderId).toBe('spawn_baffle_mid_n');
  });
});

describe('3D Oyuncu Fiziği (Eğilme, Tavan Altı, Zıplama, AABB Kayma)', () => {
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

    const standingSprint = stepPlayerPhysics(
      start,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: Math.PI, pitch: 0 },
      SERVER_TICK_DT,
      AVM_MAP_COLLIDERS
    );
    expect(standingSprint.isCrouching).toBe(false);
    expect(Math.abs(standingSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 3);
  });

  it('alçak tavan altında eğilen oyuncu tavan altından çıkmadan ayağa kalkamaz', () => {
    const lowCeilingColliders: AABB[] = [
      { minX: -10, maxX: 10, minY: -0.5, maxY: 0, minZ: -10, maxZ: 10 }, // zemin
      { minX: -2, maxX: 2, minY: 1.5, maxY: 2.2, minZ: -2, maxZ: 2 }, // 1.50m alçak tavan
    ];

    // Tavan altında eğilmiş başla
    let state: PlayerPhysicsState = {
      ...makeStandingState(0, 0, 0, 0),
      isCrouching: true,
    };

    expect(canStandUp(0, 0, 0, lowCeilingColliders)).toBe(false);

    // Eğilme tuşu bırakılsa bile alçak tavan nedeniyle eğili kalır
    state = stepPlayerPhysics(
      state,
      { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowCeilingColliders
    );
    expect(state.isCrouching).toBe(true);

    // Tavanın dışına çıkınca ayağa kalkabilir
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

  it('zıplama ile 1.00m bank üstüne çıkılabilir ancak 1.15m tezgah üstüne çıkılamaz', () => {
    // 1.00m bank: atrium_bench_w_n -> X:[-5.2..-3.2], Y:[0..1.0], Z:[-9.5..-8.5]
    let benchState = makeStandingState(-4.2, 0, -10.2, Math.PI); // +Z yönünde banka bakıyor
    let landedOnBench = false;

    for (let tick = 0; tick < 60; tick += 1) {
      benchState = stepPlayerPhysics(
        benchState,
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
      if (benchState.isGrounded && Math.abs(benchState.y - 1.0) < 0.01) {
        landedOnBench = true;
        break;
      }
    }
    expect(landedOnBench).toBe(true);
    expect(benchState.z).toBeGreaterThan(-9.5);
    expect(benchState.z).toBeLessThan(-8.5);

    // 1.15m çiçeklik: atrium_planter_c_n -> X:[-1.6..1.6], Y:[0..1.15], Z:[-6.8..-5.8]
    let counterState = makeStandingState(0, 0, -7.5, Math.PI);
    let landedOnCounter = false;

    for (let tick = 0; tick < 60; tick += 1) {
      counterState = stepPlayerPhysics(
        counterState,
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
      if (counterState.isGrounded && counterState.y >= 1.1) {
        landedOnCounter = true;
      }
    }
    expect(landedOnCounter).toBe(false);
    expect(counterState.z).toBeLessThanOrEqual(-6.8 - PLAYER_PHYSICS.halfWidth + 1e-3);
  });

  it('duvara çapraz yürürken AABB eksen kayması çalışır ve duvardan geçilmez', () => {
    // Doğu dış duvarı X = 18.0 (Z = -13.0 açık koridor bölgesi)
    let state = makeStandingState(17.4, 0, -13.0, 0); // -Z ileri, +X sağ

    for (let i = 0; i < 30; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 1, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
    }

    // X ekseninde duvar yüzeyinde durur (18.0 - 0.35 = 17.65), Z ekseninde serbestçe kayar
    expect(state.x).toBeCloseTo(18.0 - PLAYER_PHYSICS.halfWidth, 3);
    expect(state.z).toBeLessThan(-14.5);
  });
});

describe('Raycast ve Duvar Arkası Engelleme', () => {
  it('duvar arkasına saklanan oyuncuyu harita raycast engeller', () => {
    // spawn_baffle_mid_n: X:[-3.6..3.6], Y:[0..3.4], Z:[-16.4..-15.6]
    const shooterEye = { x: 0, y: getPlayerEyeHeight(false), z: -18.0 };
    const targetPos = { x: 0, y: 0, z: -14.0 };
    const dir = getAimDirection(Math.PI, 0); // +Z yönü

    const wallHit = raycastMap(shooterEye, dir, 65, AVM_MAP_COLLIDERS);
    const targetHit = raycastPlayerBox(shooterEye, dir, 65, targetPos, false);

    expect(wallHit).not.toBeNull();
    expect(targetHit).not.toBeNull();
    expect(wallHit!.distance).toBeLessThan(targetHit!.distance);

    // Duvar mesafesi üst sınır olarak verildiğinde hedefe isabet olmaz
    const occludedTargetHit = raycastPlayerBox(
      shooterEye,
      dir,
      wallHit!.distance,
      targetPos,
      false
    );
    expect(occludedTargetHit).toBeNull();
  });

  it('1.15m bel hizası siper arkasında eğilen oyuncu yatay atışlardan tam korunur', () => {
    // atrium_planter_c_n: X:[-1.6..1.6], Y:[0..1.15], Z:[-6.8..-5.8]
    const crouchShooterEye = { x: 0, y: getPlayerEyeHeight(true), z: -9.0 }; // 1.06m < 1.15m
    const dir = getAimDirection(Math.PI, 0);
    const wallHit = raycastMap(crouchShooterEye, dir, 10, AVM_MAP_COLLIDERS);
    expect(wallHit).not.toBeNull();
    expect(wallHit!.colliderId).toBe('atrium_planter_c_n');

    // Ayaktaki göz (1.62m > 1.15m) siper üstünden geçer
    const standShooterEye = { x: 0, y: getPlayerEyeHeight(false), z: -9.0 };
    const clearHit = raycastMap(standShooterEye, dir, 4.0, AVM_MAP_COLLIDERS);
    expect(clearHit).toBeNull();
  });

  it('raycastAABB yüzey normalini doğru döndürür', () => {
    const box: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 4, maxZ: 6 };
    const hit = raycastAABB({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.distance).toBeCloseTo(4, 5);
    expect(hit!.normal).toEqual({ x: 0, y: 0, z: -1 });
  });
});
