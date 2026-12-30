import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  AVM_MAP_MATERIAL_IDS,
  BOT_DIFFICULTY_CONFIG,
  DESERT_FUTURE_OBJECTIVES,
  DESERT_MAP_BOUNDS,
  DESERT_MAP_COLLIDERS,
  DESERT_MAP_MATERIAL_IDS,
  DESERT_PATROL_WAYPOINTS,
  DESERT_SPAWN_POINTS,
  HELI_INTRO_MAP_IDS,
  MAP_HELI_INTRO_PADS,
  MAP_IDS,
  MAP_MATERIAL_IDS,
  MAP_REGISTRY,
  PLAYER_PHYSICS,
  PORT_HELI_INTRO_CONFIG,
  PORT_MAP_MATERIAL_IDS,
  SERVER_TICK_DT,
  SNOW_BASE_MAP_MATERIAL_IDS,
  aabbIntersects,
  evaluateHeliIntroPose,
  getHeliDropSlots,
  getHeliIntroPads,
  getMapDefinition,
  getPlayerAABB,
  getPlayerEyeHeight,
  getSupportedFormatsForMap,
  hasHeliIntro,
  hasLineOfSight,
  isMapSupportedMatchFormat,
  isValidMapId,
  stepPlayerPhysics,
  validateFormatForMap,
  validateMapId,
  type AABB,
  type PlayerPhysicsState,
} from '@breakshooter/shared';
import { getNavGridForMap } from '../bot/NavGrid.js';
import { MatchEngine } from '../match/MatchEngine.js';
import { RoomManager } from '../rooms/RoomManager.js';

function makeStandingState(
  x: number,
  y: number,
  z: number,
  yaw: number,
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

describe('v1.5.0 TARİHİ KASABA (desert) Kayıt Defteri, Sürüm, Materyaller ve Doğrulama', () => {
  it('APP_VERSION v1.6.1, MAP_IDS, 63 materyal, MAP_REGISTRY.desert ve gelecek hedef rezervasyonları şartnameyle birebirdir', () => {
    expect(APP_VERSION).toBe('v1.6.1');
    expect(MAP_IDS).toEqual([
      'avm_food_court',
      'abandoned_port',
      'desert',
      'snow_base',
    ]);

    expect(isValidMapId('desert')).toBe(true);
    expect(validateMapId('desert')).toEqual({
      valid: true,
      value: 'desert',
    });

    // 14 AVM + 22 Liman + 13 Tarihi Kasaba + 14 Karlı Askeri Üs = 63 benzersiz materyal
    expect(AVM_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(PORT_MAP_MATERIAL_IDS).toHaveLength(22);
    expect(DESERT_MAP_MATERIAL_IDS).toHaveLength(13);
    expect(SNOW_BASE_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(MAP_MATERIAL_IDS).toHaveLength(63);
    expect(new Set(MAP_MATERIAL_IDS).size).toBe(63);
    for (const mat of DESERT_MAP_MATERIAL_IDS) {
      expect(mat.startsWith('desert_')).toBe(true);
      expect(MAP_MATERIAL_IDS).toContain(mat);
    }

    const desert = getMapDefinition('desert');
    expect(MAP_REGISTRY.desert).toBe(desert);
    expect(desert.id).toBe('desert');
    expect(desert.name).toBe('TARİHİ KASABA');
    expect(desert.atmosphere).toBe('desert_sun');
    expect(desert.supportedFormats).toEqual(['4v4', '6v6']);
    expect(desert.defaultFormat).toBe('4v4');
    expect(desert.defaultEndCondition).toBe('kills_50');
    expect(desert.bounds).toEqual({
      minX: -42,
      maxX: 42,
      minY: 0,
      maxY: 14,
      minZ: -52,
      maxZ: 52,
    });
    expect(desert.spawnLines).toEqual({ redMaxZ: -38.0, blueMinZ: 38.0 });
    expect(desert.radarRangeMeters).toBe(28);
    expect(desert.cameraFarMeters).toBe(240);
    expect(desert.botVisionMultiplier).toBe(1.3);
    expect(desert.colliders).toBe(DESERT_MAP_COLLIDERS);
    expect(desert.spawnPoints).toBe(DESERT_SPAWN_POINTS);
    expect(desert.patrolWaypoints).toBe(DESERT_PATROL_WAYPOINTS);
    expect(desert.futureObjectives).toBe(DESERT_FUTURE_OBJECTIVES);

    // Format doğrulama
    expect(getSupportedFormatsForMap('desert')).toEqual(['4v4', '6v6']);
    expect(isMapSupportedMatchFormat('desert', '4v4')).toBe(true);
    expect(isMapSupportedMatchFormat('desert', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('desert', '8v8' as never)).toBe(false);
    expect(isMapSupportedMatchFormat('desert', '1v1')).toBe(false);
    expect(isMapSupportedMatchFormat('desert', '2v2')).toBe(false);
    expect(validateFormatForMap('desert', '8v8').valid).toBe(false);

    expect(validateFormatForMap('desert', '4v4')).toEqual({
      valid: true,
      value: '4v4',
    });
    const invalidFormat = validateFormatForMap('desert', '2v2');
    expect(invalidFormat.valid).toBe(false);
    expect(invalidFormat.value).toBe('4v4');

    // Gelecek CTF & S&D koordinat rezervasyonları (DESERT_MAP_SPEC.md §7)
    expect(DESERT_FUTURE_OBJECTIVES.ctf.flagRed).toEqual({
      id: 'ctf_flag_red',
      x: 0,
      y: 0,
      z: -46.5,
      radiusMeters: 2.0,
    });
    expect(DESERT_FUTURE_OBJECTIVES.ctf.flagBlue).toEqual({
      id: 'ctf_flag_blue',
      x: 0,
      y: 0,
      z: 46.5,
      radiusMeters: 2.0,
    });
    expect(DESERT_FUTURE_OBJECTIVES.ctf.escapeNorth.z).toBe(
      -DESERT_FUTURE_OBJECTIVES.ctf.escapeSouth.z
    );
    expect(DESERT_FUTURE_OBJECTIVES.snd.bombA).toEqual({
      id: 'snd_bomb_a',
      x: -24.5,
      y: 0,
      z: 0,
      radiusMeters: 4.5,
    });
    expect(DESERT_FUTURE_OBJECTIVES.snd.bombB).toEqual({
      id: 'snd_bomb_b',
      x: 27.0,
      y: 0,
      z: 0,
      radiusMeters: 4.0,
    });
    expect(DESERT_FUTURE_OBJECTIVES.snd.attackerTeam).toBe('red');
    expect(DESERT_FUTURE_OBJECTIVES.snd.defenderTeam).toBe('blue');
  });
});

describe('v1.5.0 ÇÖL KARAKOLU Geometrisi (198 AABB, 16 Spawn, 57 Devriye)', () => {
  it('198 AABB kutusu benzersiz, 0 örtüşmeli, %100 Z-simetrik ve 13 desert_* materyalinin tamamını kullanır', () => {
    expect(DESERT_MAP_COLLIDERS).toHaveLength(198);

    const ids = new Set<string>();
    const usedMaterials = new Set<string>();

    for (const box of DESERT_MAP_COLLIDERS) {
      expect(ids.has(box.id), `Duplicate collider id: ${box.id}`).toBe(false);
      ids.add(box.id);
      usedMaterials.add(box.material);

      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minY).toBeLessThan(box.maxY);
      expect(box.minZ).toBeLessThan(box.maxZ);
      expect(box.minX).toBeGreaterThanOrEqual(DESERT_MAP_BOUNDS.minX - 1.01);
      expect(box.maxX).toBeLessThanOrEqual(DESERT_MAP_BOUNDS.maxX + 1.01);
      expect(box.minZ).toBeGreaterThanOrEqual(DESERT_MAP_BOUNDS.minZ - 1.01);
      expect(box.maxZ).toBeLessThanOrEqual(DESERT_MAP_BOUNDS.maxZ + 1.01);
      expect(box.maxY).toBeLessThanOrEqual(DESERT_MAP_BOUNDS.maxY);
    }

    expect(usedMaterials.size).toBe(13);
    for (const mat of DESERT_MAP_MATERIAL_IDS) {
      expect(usedMaterials.has(mat), `Unused desert material: ${mat}`).toBe(true);
    }

    // 19.503 çiftin tamamında sıfır hacim örtüşmesi
    for (let i = 0; i < DESERT_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < DESERT_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(DESERT_MAP_COLLIDERS[i], DESERT_MAP_COLLIDERS[j]),
          `Overlap detected: ${DESERT_MAP_COLLIDERS[i].id} <-> ${DESERT_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // %100 Z <-> -Z ayna simetrisi (desert_spawn_red <-> desert_spawn_blue eşleşmesi dahil)
    for (const box of DESERT_MAP_COLLIDERS) {
      const expectedMirrorMaterial =
        box.material === 'desert_spawn_red'
          ? 'desert_spawn_blue'
          : box.material === 'desert_spawn_blue'
            ? 'desert_spawn_red'
            : box.material;

      const mirrorExists = DESERT_MAP_COLLIDERS.some(
        (other) =>
          other.material === expectedMirrorMaterial &&
          other.category === box.category &&
          other.zone === box.zone &&
          Math.abs(other.minX - box.minX) < 1e-6 &&
          Math.abs(other.maxX - box.maxX) < 1e-6 &&
          Math.abs(other.minY - box.minY) < 1e-6 &&
          Math.abs(other.maxY - box.maxY) < 1e-6 &&
          Math.abs(other.minZ - -box.maxZ) < 1e-6 &&
          Math.abs(other.maxZ - -box.minZ) < 1e-6
      );
      expect(mirrorExists, `Missing Z-mirror for ${box.id}`).toBe(true);
    }

    // 2 merdiven × 10 basamak = 20 rampa kutusu; ΔY = 0.30 m <= maxStepHeight (0.36 m), derinlik = 1.0 m
    const ramps = DESERT_MAP_COLLIDERS.filter((c) => c.category === 'ramp');
    expect(ramps).toHaveLength(20);
    for (const step of ramps) {
      expect(step.maxX - step.minX).toBeCloseTo(3.2, 5);
      expect(step.maxZ - step.minZ).toBeCloseTo(1.0, 5);
      expect(step.maxY).toBeGreaterThanOrEqual(0.3 - 1e-6);
      expect(step.maxY).toBeLessThanOrEqual(3.0 + 1e-6);
    }
  });

  it('16 doğuş noktası çakışmasız, Z-simetrik, >= 2.50 m duvar açıklıklı, >= 8.63 m aralıklı ve 0 arena-spawn LOS garantilidir', () => {
    expect(DESERT_SPAWN_POINTS).toHaveLength(16);
    const redSpawns = DESERT_SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = DESERT_SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(8);
    expect(blueSpawns).toHaveLength(8);

    // Takım içi minimum mesafe >= 8.63 m
    for (const group of [redSpawns, blueSpawns]) {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const dist = Math.hypot(
            group[i].x - group[j].x,
            group[i].z - group[j].z
          );
          expect(dist).toBeGreaterThanOrEqual(8.63 - 1e-3);
        }
      }
    }

    // Z <-> -Z simetrisi ve yönelim
    for (let i = 0; i < 8; i += 1) {
      expect(redSpawns[i].x).toBe(blueSpawns[i].x);
      expect(redSpawns[i].z).toBe(-blueSpawns[i].z);
      expect(redSpawns[i].y).toBe(0);
      expect(blueSpawns[i].y).toBe(0);
      expect(redSpawns[i].yaw).toBeCloseTo(Math.PI, 6);
      expect(blueSpawns[i].yaw).toBe(0);
    }

    // Çarpışmasızlık ve >= 2.50 m duvar/engel açıklığı
    for (const sp of DESERT_SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Spawn ${sp.id} intersects ${collider.id}`
        ).toBe(false);

        if (collider.category === 'floor' || collider.category === 'ceiling') {
          continue;
        }
        if (collider.minY >= PLAYER_PHYSICS.standingHeight) {
          continue;
        }
        const dx = Math.max(collider.minX - sp.x, 0, sp.x - collider.maxX);
        const dz = Math.max(collider.minZ - sp.z, 0, sp.z - collider.maxZ);
        const clearance = Math.hypot(dx, dz);
        expect(
          clearance,
          `Spawn ${sp.id} too close to ${collider.id} (${clearance.toFixed(2)}m)`
        ).toBeGreaterThanOrEqual(2.5 - 1e-6);
      }
    }

    // Arenadan (X ∈ [-40, +40], Z ∈ [-32, +32], hem zemin Y=1.62m hem A 2. kat teras Y=4.92m) 16 doğuş kutusuna 0 LOS
    const baseLevels = [0.0, 3.3];
    const hw = PLAYER_PHYSICS.halfWidth;
    const cornerOffsets = [
      { dx: 0, dz: 0 },
      { dx: -hw, dz: -hw },
      { dx: hw, dz: -hw },
      { dx: -hw, dz: hw },
      { dx: hw, dz: hw },
    ];

    for (const baseY of baseLevels) {
      const eyeY = baseY + getPlayerEyeHeight(false);
      for (let ax = -40.0; ax <= 40.0; ax += 2.5) {
        for (let az = -32.0; az <= 32.0; az += 2.5) {
          const hasSupport = DESERT_MAP_COLLIDERS.some(
            (c) =>
              (c.category === 'floor' || c.category === 'catwalk') &&
              ax >= c.minX &&
              ax <= c.maxX &&
              az >= c.minZ &&
              az <= c.maxZ &&
              Math.abs(c.maxY - baseY) < 0.05
          );
          if (!hasSupport) continue;

          const standBox = getPlayerAABB(ax, baseY + 0.01, az, false);
          if (DESERT_MAP_COLLIDERS.some((c) => aabbIntersects(standBox, c))) {
            continue;
          }

          const origin = { x: ax, y: eyeY, z: az };
          for (const sp of DESERT_SPAWN_POINTS) {
            for (const off of cornerOffsets) {
              const target = {
                x: sp.x + off.dx,
                y: sp.y + getPlayerEyeHeight(false),
                z: sp.z + off.dz,
              };
              expect(
                hasLineOfSight(origin, target, DESERT_MAP_COLLIDERS, 0.05),
                `LOS leak from (${ax},${eyeY},${az}) to ${sp.id} (${off.dx},${off.dz})`
              ).toBe(false);
            }
          }
        }
      }
    }
  });

  it('57 bot devriye noktası benzersiz, Z-simetrik ve çarpışmasızdır', () => {
    expect(DESERT_PATROL_WAYPOINTS).toHaveLength(57);
    const ids = new Set<string>();
    const elevated = DESERT_PATROL_WAYPOINTS.filter((wp) => wp.y >= 3.0);
    expect(elevated).toHaveLength(3);

    for (const wp of DESERT_PATROL_WAYPOINTS) {
      expect(ids.has(wp.id)).toBe(false);
      ids.add(wp.id);

      const box = getPlayerAABB(wp.x, wp.y + 0.01, wp.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Waypoint ${wp.id} intersects ${collider.id}`
        ).toBe(false);
      }

      const mirrorExists = DESERT_PATROL_WAYPOINTS.some(
        (other) =>
          other.lane === wp.lane &&
          Math.abs(other.x - wp.x) < 1e-6 &&
          Math.abs(other.y - wp.y) < 1e-6 &&
          Math.abs(other.z - -wp.z) < 1e-6
      );
      expect(mirrorExists, `Missing Z-mirror for waypoint ${wp.id}`).toBe(true);
    }
  });
});

describe('v1.5.0 ÇÖL KARAKOLU — A Bölgesi Merdivenleri & 2.5D Çok Katlı NavGrid', () => {
  it('oyuncu zıplamadan A Bölgesi kuzey ve güney taş merdivenlerinden Y=3.30m 2. kat terasına yürüyerek çıkar ve iner', () => {
    // 1. Kuzey taş merdiveni (a_stair_s01_n..s10_n -> a_terrace_deck)
    let northState = makeStandingState(-40.0, 0.0, -27.0, Math.PI);
    for (let tick = 0; tick < 160; tick += 1) {
      northState = stepPlayerPhysics(
        northState,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        DESERT_MAP_COLLIDERS
      );
      expect(
        northState.isGrounded,
        `Lost ground climbing north stair at tick ${tick}`
      ).toBe(true);
    }
    expect(northState.y).toBeCloseTo(3.3, 4);
    expect(northState.z).toBeGreaterThan(-15.5);

    // Kuzey merdivenden geri iniş (Y=3.30 -> Y=0.0)
    for (let tick = 0; tick < 170; tick += 1) {
      northState = stepPlayerPhysics(
        northState,
        {
          forward: -1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        DESERT_MAP_COLLIDERS
      );
      expect(
        northState.isGrounded,
        `Lost ground descending north stair at tick ${tick}`
      ).toBe(true);
    }
    expect(northState.y).toBeCloseTo(0.0, 4);
    expect(northState.z).toBeLessThan(-26.5);

    // 2. Güney taş merdiveni (a_stair_s01_s..s10_s -> a_terrace_deck)
    let southState = makeStandingState(-40.0, 0.0, 27.0, 0.0);
    for (let tick = 0; tick < 160; tick += 1) {
      southState = stepPlayerPhysics(
        southState,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: 0.0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        DESERT_MAP_COLLIDERS
      );
      expect(
        southState.isGrounded,
        `Lost ground climbing south stair at tick ${tick}`
      ).toBe(true);
    }
    expect(southState.y).toBeCloseTo(3.3, 4);
    expect(southState.z).toBeLessThan(15.5);
  });

  it('getNavGridForMap("desert") 1.0m 2.5D çok katlı NavGrid üretir, 2. kat A terasını ve tüm bölgeleri %100 bağlar', () => {
    const desertGrid = getNavGridForMap('desert');
    expect(getNavGridForMap('desert')).toBe(desertGrid);

    expect(desertGrid.cellSize).toBe(1.0);
    expect(desertGrid.multiLayer).toBe(true);
    expect(desertGrid.cols).toBe(84);
    expect(desertGrid.rows).toBe(104);
    expect(desertGrid.getNodeCount()).toBeGreaterThan(6000);
    expect(desertGrid.getElevatedNodeCount(2.6)).toBeGreaterThanOrEqual(150);

    // A 2. kat teras revak altında (-39.0, 0.0) hem Y=0.0 hem Y=3.30 katmanı mevcuttur
    const arcadeCell = desertGrid.worldToCell(-39.0, 0.0);
    const layers = desertGrid.getCellLayerYs(arcadeCell.col, arcadeCell.row);
    expect(layers).toContain(0);
    expect(layers.some((y) => Math.abs(y - 3.3) < 0.01)).toBe(true);

    // Tüm 16 doğuş ve 57 devriye noktası kendi Y katmanında yürünebilirdir
    for (const sp of DESERT_SPAWN_POINTS) {
      expect(
        desertGrid.isWorldWalkable(sp.x, sp.z, sp.y),
        `Desert spawn ${sp.id} not walkable`
      ).toBe(true);
    }
    for (const wp of DESERT_PATROL_WAYPOINTS) {
      expect(
        desertGrid.isWorldWalkable(wp.x, wp.z, wp.y),
        `Desert waypoint ${wp.id} not walkable at y=${wp.y}`
      ).toBe(true);
    }

    // Kırmızı & Mavi üslerinden tüm kilit noktalara (2. kat teras, kapalı kaçış geçitleri, Kervansaray dahil) 3D A* yolu
    const redSpawn = DESERT_SPAWN_POINTS[0];
    const blueSpawn = DESERT_SPAWN_POINTS[15];
    const destinations = [
      { name: 'A 2. Kat Teras Kuzey', x: -39.0, y: 3.3, z: -13.5 },
      { name: 'A 2. Kat Teras Merkez', x: -38.8, y: 3.3, z: 0.0 },
      { name: 'A 2. Kat Teras Güney', x: -39.0, y: 3.3, z: 13.5 },
      { name: 'A Revak Altı', x: -39.0, y: 0.0, z: -10.5 },
      { name: 'A Pazar Meydanı', x: -29.0, y: 0.0, z: 0.0 },
      { name: 'Mid Sütunlu Meydan', x: 0.0, y: 0.0, z: 0.0 },
      { name: 'Kuzey Kapalı Kaçış Geçidi', x: 0.0, y: 0.0, z: -20.8 },
      { name: 'Güney Kapalı Kaçış Geçidi', x: 0.0, y: 0.0, z: 20.8 },
      { name: 'B Kervansaray Kuzey İç', x: 27.0, y: 0.0, z: -8.0 },
      { name: 'B Kervansaray Batı', x: 23.0, y: 0.0, z: 0.0 },
      { name: 'B Kervansaray Doğu', x: 31.0, y: 0.0, z: 0.0 },
      { name: 'B Doğu Arka Sokak', x: 38.0, y: 0.0, z: 0.0 },
    ];

    for (const sp of [redSpawn, blueSpawn]) {
      for (const dest of destinations) {
        const path = desertGrid.findPath(
          sp.x,
          sp.y,
          sp.z,
          dest.x,
          dest.y,
          dest.z
        );
        expect(
          path.length,
          `No path from ${sp.id} to ${dest.name}`
        ).toBeGreaterThan(0);
        const last = path[path.length - 1];
        expect(Math.hypot(last.x - dest.x, last.z - dest.z)).toBeLessThan(1.5);
        expect(Math.abs((last.y ?? 0) - dest.y)).toBeLessThan(0.4);
      }
    }

    // Tüm 57 devriye noktası birbirine ve merkeze %100 bağlıdır
    for (const wp of DESERT_PATROL_WAYPOINTS) {
      const path = desertGrid.findPath(0.0, 0.0, 0.0, wp.x, wp.y, wp.z);
      expect(path.length, `Unreachable waypoint from mid_center: ${wp.id}`).toBeGreaterThan(
        0
      );
    }

    // A <-> B merkez rotasyon mesafesi (a_plaza_center_w -> b_vault_w: ~52 m, yürüyüş süresi ~9.5 sn)
    const abPath = desertGrid.findPath(-29.0, 0.0, 0.0, 23.0, 0.0, 0.0);
    expect(abPath.length).toBeGreaterThan(0);
    let totalDist = 0;
    let prevX = -29.0;
    let prevZ = 0.0;
    for (const pt of abPath) {
      totalDist += Math.hypot(pt.x - prevX, pt.z - prevZ);
      prevX = pt.x;
      prevZ = pt.z;
    }
    expect(totalDist).toBeGreaterThanOrEqual(50);
    expect(totalDist).toBeLessThanOrEqual(64);
  });
});

describe('v1.6.1 TARİHİ KASABA — RoomManager & MatchEngine (10 sn Senkron Helikopter İniş Sekansı)', () => {
  it('desert 16 helikopter iniş slotu Z-simetrik, 0 zemin kesişimli ve Y: 0..25 m boyunca 0 tavan engellidir', () => {
    expect(HELI_INTRO_MAP_IDS).toContain('desert');
    expect(hasHeliIntro('desert')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);

    const pads = getHeliIntroPads('desert');
    expect(pads).toEqual(MAP_HELI_INTRO_PADS.desert);
    expect(pads.redHelipadCenter).toEqual({ x: 0, y: 0, z: -48.1 });
    expect(pads.blueHelipadCenter).toEqual({ x: 0, y: 0, z: 48.1 });

    const slots = getHeliDropSlots('desert');
    expect(slots.red).toHaveLength(8);
    expect(slots.blue).toHaveLength(8);

    const allSlots = [...slots.red, ...slots.blue];
    const ids = new Set<string>();
    const hw = PLAYER_PHYSICS.halfWidth;

    for (const slot of allSlots) {
      expect(ids.has(slot.id)).toBe(false);
      ids.add(slot.id);
      expect(slot.y).toBe(0);

      // Zemin oyuncu kutusu hiçbir collider ile kesişmez
      const standBox = getPlayerAABB(slot.x, 0.001, slot.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(standBox, collider),
          `Desert heli drop slot ${slot.id} intersects ${collider.id}`
        ).toBe(false);
      }

      // Y: 0.05..25.0 m dikey iniş koridorunda tavan/engel kesişimi sıfırdır
      const dropShaft: AABB = {
        minX: slot.x - hw,
        maxX: slot.x + hw,
        minY: 0.05,
        maxY: 25.0,
        minZ: slot.z - hw,
        maxZ: slot.z + hw,
      };
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(dropShaft, collider),
          `Desert heli drop shaft ${slot.id} blocked by ${collider.id}`
        ).toBe(false);
      }
    }

    // Z <-> -Z simetrisi ve yön doğrulaması
    for (let i = 0; i < 8; i += 1) {
      const red = slots.red[i];
      const blue = slots.blue[i];
      expect(red.x).toBe(blue.x);
      expect(red.z).toBe(-blue.z);
      expect(red.yaw).toBeCloseTo(Math.PI, 6);
      expect(blue.yaw).toBe(0);
    }

    // evaluateHeliIntroPose desert pad & slot koordinatlarını kullanır
    const midHoverRed = evaluateHeliIntroPose('red', 0, 3.0, 'desert');
    expect(midHoverRed.phase).toBe('rope_deploy');
    expect(midHoverRed.helicopter.x).toBe(0);
    expect(midHoverRed.helicopter.z).toBe(-48.1);
    expect(midHoverRed.player.x).toBe(slots.red[0].x);
    expect(midHoverRed.player.z).toBe(slots.red[0].z);

    const touchdownBlue = evaluateHeliIntroPose('blue', 7, 8.5, 'desert');
    expect(touchdownBlue.phase).toBe('touchdown');
    expect(touchdownBlue.player.x).toBe(slots.blue[7].x);
    expect(touchdownBlue.player.y).toBe(0);
    expect(touchdownBlue.player.z).toBe(slots.blue[7].z);
  });

  it('RoomManager desert oda oluşturma, bot maçı varsayılanı (4v4 + helikopter introsu), quickMatch filtresi ve AVM<->Çöl atomik format geçişini uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // 1. desert 1v1/2v2 ve kaldırılan 8v8 formatını reddeder
    const badFormat = rm.createRoom('host_1', {
      nickname: 'ColHost',
      roomName: 'Col Karakolu',
      mapId: 'desert',
      format: '2v2',
      endCondition: 'kills_50',
    });
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) expect(badFormat.error.code).toBe('INVALID_SETTINGS');

    const badFormat8v8 = rm.createRoom('host_1', {
      nickname: 'ColHost',
      roomName: 'Col Karakolu',
      mapId: 'desert',
      format: '8v8' as never,
      endCondition: 'kills_50',
    });
    expect(badFormat8v8.ok).toBe(false);
    if (!badFormat8v8.ok) expect(badFormat8v8.error.code).toBe('INVALID_SETTINGS');

    // 2. AVM (2v2, kills_25) -> desert geçişinde defaultFormat ('4v4') ve defaultEndCondition ('kills_50') atomik güncellenir
    const avmRoom = rm.createRoom('host_switch', {
      nickname: 'GecisHost',
      roomName: 'Gecis Lobisi',
      mapId: 'avm_food_court',
      format: '2v2',
      endCondition: 'kills_25',
    });
    expect(avmRoom.ok).toBe(true);
    if (!avmRoom.ok) return;

    const roomCode = avmRoom.data.room.code;

    const toDesert = rm.updateSettings('host_switch', { mapId: 'desert' });
    expect(toDesert.ok).toBe(true);
    const desertRoomState = rm.getRoomState(roomCode);
    expect(desertRoomState?.mapId).toBe('desert');
    expect(desertRoomState?.format).toBe('4v4');
    expect(desertRoomState?.endCondition).toBe('kills_50');
    expect(desertRoomState?.maxTeamSize).toBe(4);

    // 3. desert (4v4, kills_50) -> AVM geçişinde tekrar 2v2 / kills_25 olur
    const backToAvm = rm.updateSettings('host_switch', {
      mapId: 'avm_food_court',
    });
    expect(backToAvm.ok).toBe(true);
    const avmRoomState = rm.getRoomState(roomCode);
    expect(avmRoomState?.mapId).toBe('avm_food_court');
    expect(avmRoomState?.format).toBe('2v2');
    expect(avmRoomState?.endCondition).toBe('kills_25');

    // Tekrar desert'a al -> quickMatch(mapId: 'desert') sadece bu odayı bulur
    expect(rm.updateSettings('host_switch', { mapId: 'desert' }).ok).toBe(true);

    const qmDesert = rm.quickMatch('joiner_desert', {
      nickname: 'ColSavasci',
      mapId: 'desert',
    });
    expect(qmDesert.ok).toBe(true);
    if (qmDesert.ok) {
      expect(qmDesert.data.room.code).toBe(roomCode);
      expect(qmDesert.data.room.mapId).toBe('desert');
    }

    // 4. Bot maçı: format verilmezse desert varsayılan 4v4 (8 oyuncu), kills_50 ve 10 sn helikopter introsu ile başlar
    const botMatch = rm.createBotMatch('bot_host_desert', {
      nickname: 'Komutan',
      mapId: 'desert',
      botDifficulty: 'medium',
    });
    expect(botMatch.ok).toBe(true);
    if (botMatch.ok) {
      const { room, snapshot } = botMatch.data;
      expect(room.mapId).toBe('desert');
      expect(room.format).toBe('4v4');
      expect(room.endCondition).toBe('kills_50');
      expect(room.players).toHaveLength(8);
      expect(snapshot.mapId).toBe('desert');
      expect(snapshot.introTotalMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
      expect(snapshot.introRemainingMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
      const slotKeys = new Set(
        snapshot.players.map((p) => `${p.team}:${p.introSlotIndex}`)
      );
      expect(slotKeys.size).toBe(8);
      for (const p of snapshot.players) {
        expect(p.introSlotIndex).toBeDefined();
        expect(p.y).toBeGreaterThan(0);
        expect(p.isGrounded).toBe(false);
      }
      const engine = rm.getMatchEngine(room.code)!;
      expect(engine.isIntroActive()).toBe(true);
      expect(engine.getBotController().getVisionRangeMeters()).toBeCloseTo(
        BOT_DIFFICULTY_CONFIG.medium.visionRangeMeters * 1.3,
        3
      );
    }

    rm.dispose();
  });

  it('MatchEngine desert maçı 10 sn helikopter introsuyla başlar, 600 tick sonunda zemine oturur, skipIntro ile atlanabilir; avm_food_court introsuz kalır', () => {
    const nowStart = 10_000;
    const desertEngine = new MatchEngine({
      mapId: 'desert',
      format: '4v4',
      endCondition: 'kills_50',
      players: [
        { id: 'r1', nickname: 'Kirmizi1', team: 'red', weaponId: 'sniper' },
        { id: 'r2', nickname: 'Kirmizi2', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Mavi1', team: 'blue', weaponId: 'rifle' },
        { id: 'b2', nickname: 'Mavi2', team: 'blue', weaponId: 'smg' },
      ],
      nowMs: nowStart,
    });

    expect(desertEngine.getMapId()).toBe('desert');
    expect(desertEngine.isIntroActive()).toBe(true);
    const initSnap = desertEngine.getSnapshot(nowStart);
    expect(initSnap.mapId).toBe('desert');
    expect(initSnap.introTotalMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    expect(initSnap.introRemainingMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    const teamSlotKeys = new Set(
      initSnap.players.map((p) => `${p.team}:${p.introSlotIndex}`)
    );
    expect(teamSlotKeys.size).toBe(4);
    for (const p of initSnap.players) {
      expect(p.introSlotIndex).toBeDefined();
      expect(p.y).toBeGreaterThan(0);
      expect(p.isGrounded).toBe(false);
    }

    // 600 tick (10.0 sn @ 60 Hz) sonunda tüm oyuncular desert helikopter slotlarında zemine oturur
    const desertSlots = getHeliDropSlots('desert');
    let now = nowStart;
    for (let i = 0; i < 600; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      desertEngine.step(SERVER_TICK_DT, now);
    }
    expect(desertEngine.isIntroActive()).toBe(false);
    const landedSnap = desertEngine.getSnapshot(now);
    expect(landedSnap.introRemainingMs).toBe(0);
    expect(landedSnap.elapsedSeconds).toBe(0);
    for (const p of landedSnap.players) {
      const slot = desertSlots[p.team][p.introSlotIndex!];
      expect(p.x).toBeCloseTo(slot.x, 3);
      expect(p.y).toBe(0);
      expect(p.z).toBeCloseTo(slot.z, 3);
      expect(p.isGrounded).toBe(true);
      expect(p.spawnProtected).toBe(true);
    }

    // İniş sonrası ilk tick'te maç süresi ilerler ve aksiyonlar açılır
    now += Math.round(SERVER_TICK_DT * 1000);
    desertEngine.step(SERVER_TICK_DT, now);
    expect(desertEngine.getSnapshot(now).elapsedSeconds).toBeGreaterThan(0);
    expect(desertEngine.switchSlot('r1', 'pistol', now).ok).toBe(true);

    // skipIntro: true ile intro atlanabilir
    const skippedEngine = new MatchEngine({
      mapId: 'desert',
      format: '4v4',
      endCondition: 'kills_50',
      skipIntro: true,
      players: [
        { id: 'sr1', nickname: 'SkipRed', team: 'red', weaponId: 'sniper' },
        { id: 'sb1', nickname: 'SkipBlue', team: 'blue', weaponId: 'rifle' },
      ],
      nowMs: nowStart,
    });
    expect(skippedEngine.isIntroActive()).toBe(false);
    const skippedSnap = skippedEngine.getSnapshot(nowStart);
    expect(skippedSnap.introTotalMs).toBe(0);
    expect(skippedSnap.introRemainingMs).toBe(0);
    for (const p of skippedSnap.players) {
      expect(p.y).toBe(0);
      expect(p.isGrounded).toBe(true);
      expect(p.introSlotIndex).toBeUndefined();
    }
    skippedEngine.step(SERVER_TICK_DT, nowStart + 17);
    expect(skippedEngine.getSnapshot(nowStart + 17).elapsedSeconds).toBeGreaterThan(0);

    // AVM sıfır regresyon: avm_food_court hâlâ helikopter introsuz başlar
    const avmEngine = new MatchEngine({
      mapId: 'avm_food_court',
      format: '2v2',
      endCondition: 'kills_25',
      players: [
        { id: 'ar1', nickname: 'AvmR', team: 'red', weaponId: 'rifle' },
        { id: 'ab1', nickname: 'AvmB', team: 'blue', weaponId: 'rifle' },
      ],
      nowMs: nowStart,
    });
    expect(avmEngine.isIntroActive()).toBe(false);
    const avmSnap = avmEngine.getSnapshot(nowStart);
    expect(avmSnap.introTotalMs).toBe(0);
    expect(avmSnap.introRemainingMs).toBe(0);
  });
});
