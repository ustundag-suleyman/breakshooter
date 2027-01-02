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
  DESERT_SMOOTH_RAMPS,
  DESERT_SPAWN_POINTS,
  DESERT_SPAWN_ZONES,
  HELI_INTRO_CONFIG,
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
  getHeliIntroLocalSlotOffset,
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
  transformHeliLocalToWorld,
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

describe('v1.7.0 TARİHİ KASABA (desert, 105×130 m) Kayıt Defteri, Sürüm, Materyaller ve Sözleşme', () => {
  it('APP_VERSION v1.9.1, MAP_IDS, 63 materyal, 105×130 m MAP_REGISTRY.desert, spawnZones, smoothRamps ve gelecek hedefler şartnameyle birebirdir', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(HELI_INTRO_CONFIG).toBe(PORT_HELI_INTRO_CONFIG);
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
      minX: -52.5,
      maxX: 52.5,
      minY: 0,
      maxY: 16,
      minZ: -65,
      maxZ: 65,
    });
    expect(desert.spawnLines).toEqual({ redMaxZ: -41.0, blueMinZ: 41.0 });
    expect(desert.spawnZones).toEqual(DESERT_SPAWN_ZONES);
    expect(desert.spawnZones).toEqual({
      red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 },
      blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 },
    });
    expect(desert.smoothRamps).toBe(DESERT_SMOOTH_RAMPS);
    expect(DESERT_SMOOTH_RAMPS).toHaveLength(6);
    expect(desert.radarRangeMeters).toBe(36);
    expect(desert.cameraFarMeters).toBe(320);
    expect(desert.botVisionMultiplier).toBe(1.45);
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

    // Gelecek CTF & S&D koordinat rezervasyonları (V1_7_0_MAP_REWORK_SPEC.md §2.5)
    expect(DESERT_FUTURE_OBJECTIVES.ctf.flagRed).toEqual({
      id: 'ctf_flag_red',
      x: -37.5,
      y: 0,
      z: -53.0,
      radiusMeters: 2.0,
    });
    expect(DESERT_FUTURE_OBJECTIVES.ctf.flagBlue).toEqual({
      id: 'ctf_flag_blue',
      x: 37.5,
      y: 0,
      z: 53.0,
      radiusMeters: 2.0,
    });
    expect(DESERT_FUTURE_OBJECTIVES.ctf.escapeNorth.z).toBe(
      -DESERT_FUTURE_OBJECTIVES.ctf.escapeSouth.z
    );
    expect(DESERT_FUTURE_OBJECTIVES.snd.bombA).toEqual({
      id: 'snd_bomb_a',
      x: -31.0,
      y: 0,
      z: 0,
      radiusMeters: 4.8,
    });
    expect(DESERT_FUTURE_OBJECTIVES.snd.bombB).toEqual({
      id: 'snd_bomb_b',
      x: 34.0,
      y: 0,
      z: 0,
      radiusMeters: 4.5,
    });
    expect(DESERT_FUTURE_OBJECTIVES.snd.attackerTeam).toBe('red');
    expect(DESERT_FUTURE_OBJECTIVES.snd.defenderTeam).toBe('blue');
  });
});

describe('v1.7.0 TARİHİ KASABA Geometrisi (105×130 m, 0 Çakışma, 6 Pürüzsüz Rampa, 16 Çapraz Köşe Spawn, 48 Devriye)', () => {
  it('tüm AABB kutuları benzersiz, 0 hacim çakışmalı, 13 desert_* materyalini kullanır ve 6 SmoothRampSpec basamakları ΔY <= 0.25 m ile eşleşir', () => {
    expect(DESERT_MAP_COLLIDERS.length).toBeGreaterThanOrEqual(250);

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

    // Tüm ikililerde sıfır hacim örtüşmesi
    for (let i = 0; i < DESERT_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < DESERT_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(DESERT_MAP_COLLIDERS[i], DESERT_MAP_COLLIDERS[j]),
          `Overlap detected: ${DESERT_MAP_COLLIDERS[i].id} <-> ${DESERT_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // 6 SmoothRampSpec × 12 basamak = 72 rampa kutusu; ΔY <= 0.25 m, ΔL = 1.0 m
    const allRamps = DESERT_MAP_COLLIDERS.filter((c) => c.category === 'ramp');
    expect(allRamps).toHaveLength(72);

    for (const ramp of DESERT_SMOOTH_RAMPS) {
      const steps = DESERT_MAP_COLLIDERS.filter((c) =>
        c.id.startsWith(ramp.colliderPrefix)
      ).sort((a, b) => a.maxY - b.maxY);
      expect(steps).toHaveLength(12);
      let prevY = ramp.startY;
      for (const step of steps) {
        expect(step.category).toBe('ramp');
        expect(step.maxY - prevY).toBeLessThanOrEqual(0.25 + 1e-6);
        expect(step.maxY - prevY).toBeLessThanOrEqual(
          PLAYER_PHYSICS.maxStepHeight + 1e-6
        );
        expect(step.maxZ - step.minZ).toBeCloseTo(1.0, 5);
        expect(step.minX).toBeCloseTo(ramp.minX, 5);
        expect(step.maxX).toBeCloseTo(ramp.maxX, 5);
        prevY = step.maxY;
      }
      expect(prevY).toBeCloseTo(ramp.endY, 5);
    }
  });

  it('16 çapraz köşe doğuş noktası 180° simetrik, çakışmasız, 0 spawn-to-spawn LOS ve 0 arena-to-spawn LOS garantilidir', () => {
    expect(DESERT_SPAWN_POINTS).toHaveLength(16);
    const redSpawns = DESERT_SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = DESERT_SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(8);
    expect(blueSpawns).toHaveLength(8);

    // 180° simetri, köşe bölge kapsaması ve yönelim
    for (let i = 0; i < 8; i += 1) {
      expect(redSpawns[i].x).toBeCloseTo(-blueSpawns[i].x, 5);
      expect(redSpawns[i].z).toBeCloseTo(-blueSpawns[i].z, 5);
      expect(redSpawns[i].y).toBe(0);
      expect(blueSpawns[i].y).toBe(0);
      expect(redSpawns[i].yaw).toBeCloseTo(-2.356, 3);
      expect(blueSpawns[i].yaw).toBeCloseTo(0.785, 3);

      expect(redSpawns[i].x).toBeGreaterThanOrEqual(DESERT_SPAWN_ZONES.red.minX);
      expect(redSpawns[i].x).toBeLessThanOrEqual(DESERT_SPAWN_ZONES.red.maxX);
      expect(redSpawns[i].z).toBeGreaterThanOrEqual(DESERT_SPAWN_ZONES.red.minZ);
      expect(redSpawns[i].z).toBeLessThanOrEqual(DESERT_SPAWN_ZONES.red.maxZ);

      expect(blueSpawns[i].x).toBeGreaterThanOrEqual(DESERT_SPAWN_ZONES.blue.minX);
      expect(blueSpawns[i].x).toBeLessThanOrEqual(DESERT_SPAWN_ZONES.blue.maxX);
      expect(blueSpawns[i].z).toBeGreaterThanOrEqual(DESERT_SPAWN_ZONES.blue.minZ);
      expect(blueSpawns[i].z).toBeLessThanOrEqual(DESERT_SPAWN_ZONES.blue.maxZ);
    }

    // Takım içi minimum mesafe >= 5.0 m ve sıfır çarpışma
    for (const group of [redSpawns, blueSpawns]) {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const dist = Math.hypot(
            group[i].x - group[j].x,
            group[i].z - group[j].z
          );
          expect(dist).toBeGreaterThanOrEqual(5.0);
        }
      }
    }

    for (const sp of DESERT_SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Spawn ${sp.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }

    // Spawn-to-spawn LOS = 0
    const eyeH = getPlayerEyeHeight(false);
    for (const r of redSpawns) {
      for (const b of blueSpawns) {
        expect(
          hasLineOfSight(
            { x: r.x, y: r.y + eyeH, z: r.z },
            { x: b.x, y: b.y + eyeH, z: b.z },
            DESERT_MAP_COLLIDERS,
            0.05
          ),
          `Spawn-to-spawn LOS leak: ${r.id} <-> ${b.id}`
        ).toBe(false);
      }
    }

    // Ana savaş arenasından (X ∈ [-50, +50], Z ∈ [-34, +34], zemin + Short + A Terası) tüm 16 spawna 0 LOS
    for (const baseY of [0.0, 2.4, 3.0]) {
      const eyeY = baseY + eyeH;
      for (let ax = -50.0; ax <= 50.0; ax += 3.0) {
        for (let az = -34.0; az <= 34.0; az += 3.0) {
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
            expect(
              hasLineOfSight(
                origin,
                { x: sp.x, y: sp.y + eyeH, z: sp.z },
                DESERT_MAP_COLLIDERS,
                0.05
              ),
              `Arena-to-spawn LOS leak from (${ax},${eyeY},${az}) to ${sp.id}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('48 bot devriye noktası benzersizdir, çarpışmasızdır ve 0.0 / 2.4 / 3.0 m katmanlarını kapsar', () => {
    expect(DESERT_PATROL_WAYPOINTS).toHaveLength(48);
    const ids = new Set<string>();
    const ys = new Set<number>();

    for (const wp of DESERT_PATROL_WAYPOINTS) {
      expect(ids.has(wp.id)).toBe(false);
      ids.add(wp.id);
      ys.add(wp.y);

      const box = getPlayerAABB(wp.x, wp.y + 0.01, wp.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Waypoint ${wp.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }

    expect(ys.has(0)).toBe(true);
    expect(ys.has(2.4)).toBe(true);
    expect(ys.has(3.0)).toBe(true);
  });
});

describe('v1.7.0 TARİHİ KASABA — Eğimli Rampalar & 2.5D Çok Katlı NavGrid', () => {
  it('oyuncu zıplamadan A Terası (Y=3.0m) ve Mid Short (Y=2.4m) rampalarından yürüyerek çıkar ve iner', () => {
    // 1. A Terası Kuzey Rampası (a_ramp_n_01..12 -> a_terrace_deck Y=3.0)
    let northState = makeStandingState(-49.5, 0.0, -25.0, Math.PI);
    for (let tick = 0; tick < 180; tick += 1) {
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
        `Lost ground climbing desert A north ramp at tick ${tick}`
      ).toBe(true);
    }
    expect(northState.y).toBeCloseTo(3.0, 4);
    expect(northState.z).toBeGreaterThan(-11.5);

    // Geri iniş (Y=3.0 -> Y=0.0)
    for (let tick = 0; tick < 190; tick += 1) {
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
        `Lost ground descending desert A north ramp at tick ${tick}`
      ).toBe(true);
    }
    expect(northState.y).toBeCloseTo(0.0, 4);
    expect(northState.z).toBeLessThan(-24.5);

    // 2. A Terası Güney Rampası (a_ramp_s_01..12 -> a_terrace_deck Y=3.0)
    let southState = makeStandingState(-49.5, 0.0, 25.0, 0.0);
    for (let tick = 0; tick < 180; tick += 1) {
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
      expect(southState.isGrounded).toBe(true);
    }
    expect(southState.y).toBeCloseTo(3.0, 4);
    expect(southState.z).toBeLessThan(11.5);

    // 3. Mid Batı Short Rampası (mid_sw_rn_01..12 -> mid_short_w_deck Y=2.4)
    let shortState = makeStandingState(-15.3, 0.0, -22.0, Math.PI);
    for (let tick = 0; tick < 180; tick += 1) {
      shortState = stepPlayerPhysics(
        shortState,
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
      expect(shortState.isGrounded).toBe(true);
    }
    expect(shortState.y).toBeCloseTo(2.4, 4);
    expect(shortState.z).toBeGreaterThan(-8.5);
  });

  it('getNavGridForMap("desert") 105×130 m 2.5D çok katlı NavGrid üretir ve 48 devriye noktasını %100 bağlar', () => {
    const desertGrid = getNavGridForMap('desert');
    expect(getNavGridForMap('desert')).toBe(desertGrid);

    expect(desertGrid.cellSize).toBe(1.0);
    expect(desertGrid.multiLayer).toBe(true);
    expect(desertGrid.cols).toBe(105);
    expect(desertGrid.rows).toBe(130);
    expect(desertGrid.getNodeCount()).toBeGreaterThan(10_000);
    expect(desertGrid.getElevatedNodeCount(2.2)).toBeGreaterThanOrEqual(250);

    // A 2. kat teras revak altında (-46.5, 0.0) hem Y=0.0 hem Y=3.0 katmanı mevcuttur
    const arcadeCell = desertGrid.worldToCell(-46.5, 0.0);
    const layers = desertGrid.getCellLayerYs(arcadeCell.col, arcadeCell.row);
    expect(layers).toContain(0);
    expect(layers.some((y) => Math.abs(y - 3.0) < 0.01)).toBe(true);

    // Tüm 16 doğuş ve 48 devriye noktası yürünebilir ve Kırmızı/Mavi üslerden erişilebilirdir
    for (const sp of DESERT_SPAWN_POINTS) {
      expect(
        desertGrid.isWorldWalkable(sp.x, sp.z, sp.y),
        `Desert spawn ${sp.id} not walkable`
      ).toBe(true);
    }

    const redSpawn = DESERT_SPAWN_POINTS[0];
    const blueSpawn = DESERT_SPAWN_POINTS[8];
    const destinations = [
      { name: 'A 2. Kat Teras Merkez', x: -46.5, y: 3.0, z: 0.0 },
      { name: 'A Revak Altı', x: -46.5, y: 0.0, z: 0.0 },
      { name: 'Mid Batı Short', x: -15.2, y: 2.4, z: 0.0 },
      { name: 'Mid Doğu Short', x: 15.2, y: 2.4, z: 0.0 },
      { name: 'Mid Çift Kapı', x: 0.0, y: 0.0, z: 0.0 },
      { name: 'Kuzey Kemerli Alt Geçit', x: 0.0, y: 0.0, z: -26.2 },
      { name: 'Güney Kemerli Alt Geçit', x: 0.0, y: 0.0, z: 26.2 },
      { name: 'B Bedesten Oda NW', x: 29.5, y: 0.0, z: -8.5 },
      { name: 'B Bedesten Oda SE', x: 38.5, y: 0.0, z: 8.5 },
      { name: 'B Kuzey Kıvrımlı Tünel', x: 32.0, y: 0.0, z: -23.5 },
      { name: 'B Doğu Yan Sokak', x: 47.5, y: 0.0, z: 0.0 },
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
        expect(Math.hypot(last.x - dest.x, last.z - dest.z)).toBeLessThan(1.6);
        expect(Math.abs((last.y ?? 0) - dest.y)).toBeLessThan(0.4);
      }
    }

    const snappedWaypoints = desertGrid.getPatrolWaypoints();
    expect(snappedWaypoints).toHaveLength(48);
    for (const wp of snappedWaypoints) {
      const path = desertGrid.findPath(
        redSpawn.x,
        redSpawn.y,
        redSpawn.z,
        wp.x,
        wp.y,
        wp.z
      );
      expect(path.length, `Unreachable desert waypoint: ${wp.id}`).toBeGreaterThan(
        0
      );
    }
  });
});

describe('v1.7.0 TARİHİ KASABA — RoomManager & MatchEngine (12.5 sn Sinematik Helikopter İniş Sekansı)', () => {
  it('desert çapraz köşe 16 helikopter iniş slotu 180° simetrik, 0 zemin kesişimli ve Y: 0.05..28.0 m boyunca 0 engellidir', () => {
    expect(HELI_INTRO_MAP_IDS).toContain('desert');
    expect(hasHeliIntro('desert')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);

    const pads = getHeliIntroPads('desert');
    expect(pads).toEqual(MAP_HELI_INTRO_PADS.desert);
    expect(pads.redHelipadCenter).toEqual({ x: -37.5, y: 0, z: -53.0 });
    expect(pads.blueHelipadCenter).toEqual({ x: 37.5, y: 0, z: 53.0 });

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

      const standBox = getPlayerAABB(slot.x, 0.001, slot.z, false);
      for (const collider of DESERT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(standBox, collider),
          `Desert heli drop slot ${slot.id} intersects ${collider.id}`
        ).toBe(false);
      }

      const dropShaft: AABB = {
        minX: slot.x - hw,
        maxX: slot.x + hw,
        minY: 0.05,
        maxY: 28.0,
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

    // 180° simetri, YXZ bom koordinat eşleşmesi ve yön doğrulaması
    for (let i = 0; i < 8; i += 1) {
      const red = slots.red[i];
      const blue = slots.blue[i];
      const { side, zLocal } = getHeliIntroLocalSlotOffset(i);
      const expectedRed = transformHeliLocalToWorld(
        pads.redHelipadCenter.x,
        0,
        pads.redHelipadCenter.z,
        -Math.PI / 2,
        0,
        0,
        side * PORT_HELI_INTRO_CONFIG.playerRopeOffsetX,
        0,
        zLocal
      );
      expect(red.x).toBeCloseTo(expectedRed.x, 5);
      expect(red.z).toBeCloseTo(expectedRed.z, 5);
      expect(red.x).toBeCloseTo(-blue.x, 5);
      expect(red.z).toBeCloseTo(-blue.z, 5);
      expect(red.yaw).toBeCloseTo(-2.356, 3);
      expect(blue.yaw).toBeCloseTo(0.785, 3);
    }

    // evaluateHeliIntroPose desert pad & 4 fazlı kinematik
    const midHoverRed = evaluateHeliIntroPose('red', 0, 4.2, 'desert');
    expect(midHoverRed.phase).toBe('rope_deploy');
    expect(midHoverRed.helicopter.x).toBe(-37.5);
    expect(midHoverRed.helicopter.z).toBe(-53.0);
    expect(midHoverRed.helicopter.doorOpen01).toBe(1);
    expect(midHoverRed.helicopter.jumpLightState).toBe('green');

    const touchdownBlue = evaluateHeliIntroPose('blue', 7, 12.1, 'desert');
    expect(touchdownBlue.phase).toBe('touchdown');
    expect(touchdownBlue.player.x).toBe(slots.blue[7].x);
    expect(touchdownBlue.player.y).toBe(0);
    expect(touchdownBlue.player.z).toBe(slots.blue[7].z);
  });

  it('RoomManager desert oda oluşturma, bot maçı varsayılanı (4v4 + 12.5 sn helikopter introsu), quickMatch filtresi ve AVM<->Çöl atomik format geçişini uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // 1. desert 1v1/2v2 ve kaldırılan 8v8 formatını reddeder
    const badFormat = rm.createRoom('host_1', {
      nickname: 'ColHost',
      roomName: 'Tarihi Kasaba',
      mapId: 'desert',
      format: '2v2',
      endCondition: 'kills_50',
    });
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) expect(badFormat.error.code).toBe('INVALID_SETTINGS');

    const badFormat8v8 = rm.createRoom('host_1', {
      nickname: 'ColHost',
      roomName: 'Tarihi Kasaba',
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

    // 4. Bot maçı: format verilmezse desert varsayılan 4v4 (8 oyuncu), kills_50 ve 12.5 sn helikopter introsu ile başlar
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
        BOT_DIFFICULTY_CONFIG.medium.visionRangeMeters * 1.45,
        3
      );
    }

    rm.dispose();
  });

  it('MatchEngine desert maçı 12.5 sn helikopter introsuyla başlar, 750 tick sonunda zemine oturur, skipIntro ile atlanabilir; avm_food_court introsuz kalır', () => {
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
    expect(initSnap.introTotalMs).toBe(12_500);
    expect(initSnap.introRemainingMs).toBe(12_500);
    const teamSlotKeys = new Set(
      initSnap.players.map((p) => `${p.team}:${p.introSlotIndex}`)
    );
    expect(teamSlotKeys.size).toBe(4);
    for (const p of initSnap.players) {
      expect(p.introSlotIndex).toBeDefined();
      expect(p.y).toBeGreaterThan(0);
      expect(p.isGrounded).toBe(false);
    }

    // 750 tick (12.5 sn @ 60 Hz) sonunda tüm oyuncular desert helikopter slotlarında zemine oturur
    const desertSlots = getHeliDropSlots('desert');
    let now = nowStart;
    for (let i = 0; i < 750; i += 1) {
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

describe('v1.8.7 TARİHİ KASABA — Harita Geometri & Mimari Hizalama Düzeltmeleri (A1–A3, 259 collider)', () => {
  const byId = (id: string) => {
    const found = DESERT_MAP_COLLIDERS.find((c) => c.id === id);
    expect(found, `Missing desert collider: ${id}`).toBeDefined();
    return found!;
  };

  it('A1: Bedesten kuzey/güney kapıları (Z ±13.2..±9.2) tamamen açıktır, b_bed_spine_n/s b_bed_part_c_n/s (Z ±5.2) ile 0.00 m T-birleşim yapar ve oyuncu X=34.0 hattından engelsiz yürür', () => {
    expect(DESERT_MAP_COLLIDERS).toHaveLength(259);

    const spineN = byId('b_bed_spine_n');
    const spineS = byId('b_bed_spine_s');
    const partCN = byId('b_bed_part_c_n');
    const partCS = byId('b_bed_part_c_s');

    expect(spineN.minZ).toBeCloseTo(-9.2, 5);
    expect(spineN.maxZ).toBeCloseTo(-5.2, 5);
    expect(spineN.maxZ).toBeCloseTo(partCN.minZ, 5);

    expect(spineS.minZ).toBeCloseTo(5.2, 5);
    expect(spineS.maxZ).toBeCloseTo(9.2, 5);
    expect(spineS.minZ).toBeCloseTo(partCS.maxZ, 5);

    const northDoorHall: AABB = {
      minX: 32.4,
      maxX: 35.6,
      minY: 0.01,
      maxY: 2.75,
      minZ: -13.2,
      maxZ: -9.2,
    };
    const southDoorHall: AABB = {
      minX: 32.4,
      maxX: 35.6,
      minY: 0.01,
      maxY: 2.75,
      minZ: 9.2,
      maxZ: 13.2,
    };
    for (const c of DESERT_MAP_COLLIDERS) {
      expect(aabbIntersects(northDoorHall, c), `North Bedesten door blocked by ${c.id}`).toBe(false);
      expect(aabbIntersects(southDoorHall, c), `South Bedesten door blocked by ${c.id}`).toBe(false);
    }

    // Oyuncu X=34.0 hattından kuzey ve güney kapılarından engelsiz içeri yürür
    let northWalk = makeStandingState(34.0, 0.0, -15.0, Math.PI);
    for (let tick = 0; tick < 50; tick += 1) {
      northWalk = stepPlayerPhysics(
        northWalk,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, yaw: Math.PI, pitch: 0 },
        SERVER_TICK_DT,
        DESERT_MAP_COLLIDERS
      );
      expect(northWalk.isGrounded).toBe(true);
    }
    expect(northWalk.x).toBeCloseTo(34.0, 3);
    expect(northWalk.z).toBeGreaterThan(-11.0);
    expect(northWalk.z).toBeLessThan(-9.5);

    let southWalk = makeStandingState(34.0, 0.0, 15.0, 0.0);
    for (let tick = 0; tick < 50; tick += 1) {
      southWalk = stepPlayerPhysics(
        southWalk,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0.0, pitch: 0 },
        SERVER_TICK_DT,
        DESERT_MAP_COLLIDERS
      );
      expect(southWalk.isGrounded).toBe(true);
    }
    expect(southWalk.x).toBeCloseTo(34.0, 3);
    expect(southWalk.z).toBeLessThan(11.0);
    expect(southWalk.z).toBeGreaterThan(9.5);
  });

  it('A2: A Terası rampaları batı surla (X=-52.5) 0.00 m birleşir, Mid Short rampaları deck genişliğiyle (X ±13.6..±16.8) birebir hizalıdır', () => {
    const wallW = byId('desert_shell_wall_w');
    const aTerrace = byId('a_terrace_deck');
    const rampAN = DESERT_SMOOTH_RAMPS.find((r) => r.id === 'desert_ramp_a_n')!;
    const rampAS = DESERT_SMOOTH_RAMPS.find((r) => r.id === 'desert_ramp_a_s')!;
    expect(rampAN.minX).toBeCloseTo(-52.5, 5);
    expect(rampAN.maxX).toBeCloseTo(-47.5, 5);
    expect(rampAS.minX).toBeCloseTo(-52.5, 5);
    expect(rampAS.maxX).toBeCloseTo(-47.5, 5);
    expect(rampAN.minX).toBeCloseTo(wallW.maxX, 5);
    expect(rampAN.minX).toBeCloseTo(aTerrace.minX, 5);

    const shortWDeck = byId('mid_short_w_deck');
    const shortEDeck = byId('mid_short_e_deck');
    for (const id of ['desert_ramp_short_wn', 'desert_ramp_short_ws'] as const) {
      const r = DESERT_SMOOTH_RAMPS.find((s) => s.id === id)!;
      expect(r.minX).toBeCloseTo(shortWDeck.minX, 5);
      expect(r.maxX).toBeCloseTo(shortWDeck.maxX, 5);
    }
    for (const id of ['desert_ramp_short_en', 'desert_ramp_short_es'] as const) {
      const r = DESERT_SMOOTH_RAMPS.find((s) => s.id === id)!;
      expect(r.minX).toBeCloseTo(shortEDeck.minX, 5);
      expect(r.maxX).toBeCloseTo(shortEDeck.maxX, 5);
    }
  });

  it('A3: conn_mid_div_n/s üs kanatlarıyla, mid_div_* alt geçit duvarlarıyla 0.00 m birleşir; kemer ayakları maxY=5.2, 4 mid_short taşıyıcı sütun ve A terası kolon hizalaması tamdır', () => {
    const connN = byId('conn_mid_div_n');
    const connS = byId('conn_mid_div_s');
    const wingRed = byId('base_s_wing_e_red');
    const wingBlue = byId('base_s_wing_e_blue');
    expect(connN.minZ).toBeCloseTo(-45.7, 5);
    expect(connN.maxZ).toBeCloseTo(-44.5, 5);
    expect(connN.minX).toBeCloseTo(wingRed.maxX, 5);
    expect(connN.minZ).toBeCloseTo(wingRed.minZ, 5);
    expect(connN.maxZ).toBeCloseTo(wingRed.maxZ, 5);
    expect(connS.minZ).toBeCloseTo(44.5, 5);
    expect(connS.maxZ).toBeCloseTo(45.7, 5);
    expect(connS.maxX).toBeCloseTo(wingBlue.minX, 5);
    expect(connS.minZ).toBeCloseTo(wingBlue.minZ, 5);
    expect(connS.maxZ).toBeCloseTo(wingBlue.maxZ, 5);

    const underN = byId('underpass_in_w_n');
    const underS = byId('underpass_in_w_s');
    for (const id of ['mid_div_w_n', 'mid_div_e_n', 'mid_div_w_roof_n', 'mid_div_e_roof_n'] as const) {
      expect(byId(id).minZ).toBeCloseTo(-24.3, 5);
      expect(byId(id).minZ).toBeCloseTo(underN.minZ, 5);
    }
    for (const id of ['mid_div_w_s', 'mid_div_e_s', 'mid_div_w_roof_s', 'mid_div_e_roof_s'] as const) {
      expect(byId(id).maxZ).toBeCloseTo(24.3, 5);
      expect(byId(id).maxZ).toBeCloseTo(underS.maxZ, 5);
    }

    for (const id of ['mid_arch_pier_w_n', 'mid_arch_pier_w_s', 'mid_arch_pier_e_n', 'mid_arch_pier_e_s'] as const) {
      expect(byId(id).maxY).toBeCloseTo(5.2, 5);
    }

    const shortWDeck = byId('mid_short_w_deck');
    const shortEDeck = byId('mid_short_e_deck');
    const pierSpecs = [
      { id: 'mid_short_w_pier_n', minX: -14.3, maxX: -13.6, minZ: -5.0, maxZ: -4.2, deck: shortWDeck },
      { id: 'mid_short_w_pier_s', minX: -14.3, maxX: -13.6, minZ: 4.2, maxZ: 5.0, deck: shortWDeck },
      { id: 'mid_short_e_pier_n', minX: 13.6, maxX: 14.3, minZ: -5.0, maxZ: -4.2, deck: shortEDeck },
      { id: 'mid_short_e_pier_s', minX: 13.6, maxX: 14.3, minZ: 4.2, maxZ: 5.0, deck: shortEDeck },
    ] as const;
    for (const spec of pierSpecs) {
      const pier = byId(spec.id);
      expect(pier.category).toBe('pillar');
      expect(pier.material).toBe('desert_sandstone_trim');
      expect(pier.minX).toBeCloseTo(spec.minX, 5);
      expect(pier.maxX).toBeCloseTo(spec.maxX, 5);
      expect(pier.minY).toBeCloseTo(0.0, 5);
      expect(pier.maxY).toBeCloseTo(spec.deck.minY, 5);
      expect(pier.minZ).toBeCloseTo(spec.minZ, 5);
      expect(pier.maxZ).toBeCloseTo(spec.maxZ, 5);
    }

    const paraC = byId('a_terrace_para_c');
    for (const id of ['a_terrace_col_out_n', 'a_terrace_col_in_n', 'a_terrace_col_in_s', 'a_terrace_col_out_s'] as const) {
      const col = byId(id);
      expect(col.minX).toBeCloseTo(-43.1, 5);
      expect(col.minX).toBeCloseTo(paraC.minX, 5);
    }
  });
});
