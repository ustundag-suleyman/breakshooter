import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  AVM_MAP_MATERIAL_IDS,
  BOT_DIFFICULTY_CONFIG,
  DESERT_MAP_MATERIAL_IDS,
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
  SNOW_BASE_MAP_BOUNDS,
  SNOW_BASE_MAP_COLLIDERS,
  SNOW_BASE_MAP_MATERIAL_IDS,
  SNOW_BASE_PATROL_WAYPOINTS,
  SNOW_BASE_SMOOTH_RAMPS,
  SNOW_BASE_SPAWN_POINTS,
  SNOW_BASE_SPAWN_ZONES,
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

describe('v1.7.0 KARLI ASKERİ ÜS (snow_base, 105×130 m) Kayıt Defteri, Sürüm, Materyaller ve Sözleşme', () => {
  it('APP_VERSION v1.9.1, MAP_IDS, 63 materyal, 105×130 m MAP_REGISTRY.snow_base, spawnZones ve smoothRamps şartnameyle birebirdir', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(HELI_INTRO_CONFIG).toBe(PORT_HELI_INTRO_CONFIG);
    expect(MAP_IDS).toEqual([
      'avm_food_court',
      'abandoned_port',
      'desert',
      'snow_base',
    ]);

    expect(isValidMapId('snow_base')).toBe(true);
    expect(validateMapId('snow_base')).toEqual({
      valid: true,
      value: 'snow_base',
    });

    // 14 AVM + 22 Liman + 13 Tarihi Kasaba + 14 Karlı Askeri Üs = 63 benzersiz materyal
    expect(AVM_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(PORT_MAP_MATERIAL_IDS).toHaveLength(22);
    expect(DESERT_MAP_MATERIAL_IDS).toHaveLength(13);
    expect(SNOW_BASE_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(MAP_MATERIAL_IDS).toHaveLength(63);
    expect(new Set(MAP_MATERIAL_IDS).size).toBe(63);
    for (const mat of SNOW_BASE_MAP_MATERIAL_IDS) {
      expect(mat.startsWith('snow_')).toBe(true);
      expect(MAP_MATERIAL_IDS).toContain(mat);
    }

    const desert = getMapDefinition('desert');
    expect(desert.id).toBe('desert');
    expect(desert.name).toBe('TARİHİ KASABA');
    expect(desert.atmosphere).toBe('desert_sun');

    const snow = getMapDefinition('snow_base');
    expect(MAP_REGISTRY.snow_base).toBe(snow);
    expect(snow.id).toBe('snow_base');
    expect(snow.name).toBe('KARLI ASKERİ ÜS');
    expect(snow.atmosphere).toBe('snow_overcast');
    expect(snow.supportedFormats).toEqual(['4v4', '6v6']);
    expect(snow.defaultFormat).toBe('4v4');
    expect(snow.defaultEndCondition).toBe('kills_50');
    expect(snow.bounds).toEqual({
      minX: -52.5,
      maxX: 52.5,
      minY: 0,
      maxY: 22,
      minZ: -65,
      maxZ: 65,
    });
    expect(snow.spawnLines).toEqual({ redMaxZ: -41.0, blueMinZ: 41.0 });
    expect(snow.spawnZones).toEqual(SNOW_BASE_SPAWN_ZONES);
    expect(snow.spawnZones).toEqual({
      red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 },
      blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 },
    });
    expect(snow.smoothRamps).toBe(SNOW_BASE_SMOOTH_RAMPS);
    expect(SNOW_BASE_SMOOTH_RAMPS).toHaveLength(4);
    expect(snow.radarRangeMeters).toBe(36);
    expect(snow.cameraFarMeters).toBe(320);
    expect(snow.botVisionMultiplier).toBe(1.45);
    expect(snow.colliders).toBe(SNOW_BASE_MAP_COLLIDERS);
    expect(snow.spawnPoints).toBe(SNOW_BASE_SPAWN_POINTS);
    expect(snow.patrolWaypoints).toBe(SNOW_BASE_PATROL_WAYPOINTS);

    // Format doğrulama: 4v4 & 6v6 kabul; 1v1, 2v2 ve kaldırılan 8v8 reddedilir
    expect(getSupportedFormatsForMap('snow_base')).toEqual(['4v4', '6v6']);
    expect(isMapSupportedMatchFormat('snow_base', '4v4')).toBe(true);
    expect(isMapSupportedMatchFormat('snow_base', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('snow_base', '1v1')).toBe(false);
    expect(isMapSupportedMatchFormat('snow_base', '2v2')).toBe(false);
    expect(isMapSupportedMatchFormat('snow_base', '8v8' as never)).toBe(false);

    expect(validateFormatForMap('snow_base', '4v4')).toEqual({
      valid: true,
      value: '4v4',
    });
    expect(validateFormatForMap('snow_base', '6v6')).toEqual({
      valid: true,
      value: '6v6',
    });
    const invalidSmall = validateFormatForMap('snow_base', '2v2');
    expect(invalidSmall.valid).toBe(false);
    expect(invalidSmall.value).toBe('4v4');
    expect(validateFormatForMap('snow_base', '1v1').valid).toBe(false);
    expect(validateFormatForMap('snow_base', '8v8').valid).toBe(false);
  });
});

describe('v1.7.0 KARLI ASKERİ ÜS Geometrisi (105×130 m, 0 Çakışma, 4 Pürüzsüz Rampa, 16 Çapraz Köşe Spawn, 38 Devriye)', () => {
  it('tüm AABB kutuları benzersiz, min < max, 0 hacim çakışmalı, 14 snow_* materyalini kullanır ve 4 SmoothRampSpec basamakları ΔY <= 0.25 m ile eşleşir', () => {
    expect(SNOW_BASE_MAP_COLLIDERS).toHaveLength(230);

    const ids = new Set<string>();
    const usedMaterials = new Set<string>();

    for (const box of SNOW_BASE_MAP_COLLIDERS) {
      expect(ids.has(box.id), `Duplicate collider id: ${box.id}`).toBe(false);
      ids.add(box.id);
      usedMaterials.add(box.material);

      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minY).toBeLessThan(box.maxY);
      expect(box.minZ).toBeLessThan(box.maxZ);
      expect(box.minX).toBeGreaterThanOrEqual(SNOW_BASE_MAP_BOUNDS.minX - 1.01);
      expect(box.maxX).toBeLessThanOrEqual(SNOW_BASE_MAP_BOUNDS.maxX + 1.01);
      expect(box.minZ).toBeGreaterThanOrEqual(SNOW_BASE_MAP_BOUNDS.minZ - 1.01);
      expect(box.maxZ).toBeLessThanOrEqual(SNOW_BASE_MAP_BOUNDS.maxZ + 1.01);
      expect(box.maxY).toBeLessThanOrEqual(SNOW_BASE_MAP_BOUNDS.maxY);
    }

    expect(usedMaterials.size).toBe(14);
    for (const mat of SNOW_BASE_MAP_MATERIAL_IDS) {
      expect(usedMaterials.has(mat), `Unused snow material: ${mat}`).toBe(true);
    }

    // Tüm ikililerde 0 hacim çakışması
    for (let i = 0; i < SNOW_BASE_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < SNOW_BASE_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(SNOW_BASE_MAP_COLLIDERS[i], SNOW_BASE_MAP_COLLIDERS[j]),
          `Overlap detected: ${SNOW_BASE_MAP_COLLIDERS[i].id} <-> ${SNOW_BASE_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // Köprü altı hendek boşluğu Y: [0.0, 2.40 m] (> standingHeight 1.80 m)
    const bridgeDeck = SNOW_BASE_MAP_COLLIDERS.find((c) => c.id === 'bridge_deck')!;
    expect(bridgeDeck.minY).toBeCloseTo(2.4, 5);
    expect(bridgeDeck.maxY).toBeCloseTo(2.75, 5);
    expect(bridgeDeck.minY).toBeGreaterThan(PLAYER_PHYSICS.standingHeight);

    // 4 SmoothRampSpec (11 + 11 + 13 + 13 = 48 rampa basamağı); ΔY <= 0.25 m, ΔL = 1.0 m
    const allRamps = SNOW_BASE_MAP_COLLIDERS.filter((c) => c.category === 'ramp');
    expect(allRamps).toHaveLength(48);

    const expectedCounts: Record<string, number> = {
      bridge_ramp_n_: 11,
      bridge_ramp_s_: 11,
      gh_ramp_n_: 13,
      wt_ramp_s_: 13,
    };

    for (const ramp of SNOW_BASE_SMOOTH_RAMPS) {
      const steps = SNOW_BASE_MAP_COLLIDERS.filter((c) =>
        c.id.startsWith(ramp.colliderPrefix)
      ).sort((a, b) => a.maxY - b.maxY);
      expect(steps).toHaveLength(expectedCounts[ramp.colliderPrefix]);
      let prevY = ramp.startY;
      for (const s of steps) {
        expect(s.maxY - prevY).toBeLessThanOrEqual(0.25 + 1e-6);
        expect(s.maxY - prevY).toBeLessThanOrEqual(
          PLAYER_PHYSICS.maxStepHeight + 1e-6
        );
        expect(s.maxZ - s.minZ).toBeCloseTo(1.0, 5);
        expect(s.minX).toBeCloseTo(ramp.minX, 5);
        expect(s.maxX).toBeCloseTo(ramp.maxX, 5);
        prevY = s.maxY;
      }
      expect(prevY).toBeCloseTo(ramp.endY, 5);
    }
  });

  it('16 çapraz köşe doğuş noktası 180° simetrik, çakışmasız, 0 spawn-to-spawn LOS ve 0 arena-to-spawn LOS garantilidir', () => {
    expect(SNOW_BASE_SPAWN_POINTS).toHaveLength(16);
    const redSpawns = SNOW_BASE_SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = SNOW_BASE_SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(8);
    expect(blueSpawns).toHaveLength(8);

    for (let i = 0; i < 8; i += 1) {
      expect(redSpawns[i].x).toBeCloseTo(-blueSpawns[i].x, 5);
      expect(redSpawns[i].z).toBeCloseTo(-blueSpawns[i].z, 5);
      expect(redSpawns[i].y).toBe(0);
      expect(blueSpawns[i].y).toBe(0);
      expect(redSpawns[i].yaw).toBeCloseTo(-2.356, 3);
      expect(blueSpawns[i].yaw).toBeCloseTo(0.785, 3);

      expect(redSpawns[i].x).toBeGreaterThanOrEqual(SNOW_BASE_SPAWN_ZONES.red.minX);
      expect(redSpawns[i].x).toBeLessThanOrEqual(SNOW_BASE_SPAWN_ZONES.red.maxX);
      expect(redSpawns[i].z).toBeGreaterThanOrEqual(SNOW_BASE_SPAWN_ZONES.red.minZ);
      expect(redSpawns[i].z).toBeLessThanOrEqual(SNOW_BASE_SPAWN_ZONES.red.maxZ);
    }

    for (const sp of SNOW_BASE_SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of SNOW_BASE_MAP_COLLIDERS) {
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
            SNOW_BASE_MAP_COLLIDERS,
            0.05
          ),
          `Spawn-to-spawn LOS leak: ${r.id} <-> ${b.id}`
        ).toBe(false);
      }
    }

    // Ana savaş alanından (Z ∈ [-34, +34], zemin + köprü Y=2.75 + yüksek hat Y=3.2) tüm doğuşlara 0 doğrudan LOS
    for (const baseY of [0.0, 2.75, 3.2]) {
      const eyeY = baseY + eyeH;
      for (let ax = -50; ax <= 50; ax += 3) {
        for (let az = -34; az <= 34; az += 3) {
          const hasSupport = SNOW_BASE_MAP_COLLIDERS.some(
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
          if (SNOW_BASE_MAP_COLLIDERS.some((c) => aabbIntersects(standBox, c))) {
            continue;
          }
          const origin = { x: ax, y: eyeY, z: az };
          for (const sp of SNOW_BASE_SPAWN_POINTS) {
            expect(
              hasLineOfSight(
                origin,
                { x: sp.x, y: sp.y + eyeH, z: sp.z },
                SNOW_BASE_MAP_COLLIDERS,
                0.05
              ),
              `Arena-to-spawn LOS leak from (${ax},${eyeY},${az}) to ${sp.id}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('38 devriye noktası benzersizdir ve 0.0 / 0.04 / 2.75 / 3.2 m katmanlarını kapsar', () => {
    expect(SNOW_BASE_PATROL_WAYPOINTS).toHaveLength(38);
    const ids = new Set<string>();
    const ys = new Set<number>();
    for (const wp of SNOW_BASE_PATROL_WAYPOINTS) {
      expect(ids.has(wp.id)).toBe(false);
      ids.add(wp.id);
      ys.add(wp.y);
      expect(wp.x).toBeGreaterThanOrEqual(SNOW_BASE_MAP_BOUNDS.minX);
      expect(wp.x).toBeLessThanOrEqual(SNOW_BASE_MAP_BOUNDS.maxX);
      expect(wp.z).toBeGreaterThanOrEqual(SNOW_BASE_MAP_BOUNDS.minZ);
      expect(wp.z).toBeLessThanOrEqual(SNOW_BASE_MAP_BOUNDS.maxZ);
    }
    expect(ys.has(0)).toBe(true);
    expect(ys.has(0.04)).toBe(true);
    expect(ys.has(2.75)).toBe(true);
    expect(ys.has(3.2)).toBe(true);
  });
});

describe('v1.7.0 KARLI ASKERİ ÜS — Rampalar, Köprü Altı Hendek & 2.5D Çok Katlı NavGrid', () => {
  it('oyuncu zıplamadan Orta Köprü (Y=2.75m), Gözetleme Kulesi (Y=3.2m), Karakol (Y=3.2m) rampalarından çıkar ve köprü altı hendekten batı->doğu geçer', () => {
    // 1. Orta Çelik Köprü (Y=0 -> Y=2.75)
    let bridgeState = makeStandingState(0.0, 0.0, -17.0, Math.PI);
    for (let tick = 0; tick < 180; tick += 1) {
      bridgeState = stepPlayerPhysics(
        bridgeState,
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
        SNOW_BASE_MAP_COLLIDERS
      );
      expect(bridgeState.isGrounded).toBe(true);
    }
    expect(bridgeState.y).toBeCloseTo(2.75, 4);

    // 2. Köprü Altı Hendek Geçişi (Y=0.0, X: -9.0 -> +9.0, Z=2.5, bridge_deck Y[2.40, 2.75] altından)
    let underState = makeStandingState(-9.0, 0.0, 2.5, -Math.PI / 2);
    for (let tick = 0; tick < 210; tick += 1) {
      underState = stepPlayerPhysics(
        underState,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: -Math.PI / 2,
          pitch: 0,
        },
        SERVER_TICK_DT,
        SNOW_BASE_MAP_COLLIDERS
      );
      expect(underState.isGrounded).toBe(true);
      expect(underState.y).toBeCloseTo(0.0, 4);
    }
    expect(underState.x).toBeGreaterThan(8.0);

    // 3. Gözetleme Kulesi Güney Rampası (Y=0 -> Y=3.2)
    let wtState = makeStandingState(-19.8, 0.0, 27.6, 0.0);
    for (let tick = 0; tick < 190; tick += 1) {
      wtState = stepPlayerPhysics(
        wtState,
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
        SNOW_BASE_MAP_COLLIDERS
      );
      expect(wtState.isGrounded).toBe(true);
    }
    expect(wtState.y).toBeCloseTo(3.2, 4);

    // 4. Karakol Kuzey Rampası (Y=0 -> Y=3.2)
    let ghState = makeStandingState(-21.2, 0.0, -28.0, Math.PI);
    for (let tick = 0; tick < 190; tick += 1) {
      ghState = stepPlayerPhysics(
        ghState,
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
        SNOW_BASE_MAP_COLLIDERS
      );
      expect(ghState.isGrounded).toBe(true);
    }
    expect(ghState.y).toBeCloseTo(3.2, 4);
  });

  it('getNavGridForMap("snow_base") 105×130 m 2.5D çok katlı NavGrid üretir; köprü üstü (2.75m), köprü altı hendek (0m), yüksek hat (3.2m), 8 odalı sığınak ve 38 devriye noktası %100 bağlıdır', () => {
    const snowGrid = getNavGridForMap('snow_base');
    expect(getNavGridForMap('snow_base')).toBe(snowGrid);

    expect(snowGrid.cellSize).toBe(1.0);
    expect(snowGrid.multiLayer).toBe(true);
    expect(snowGrid.cols).toBe(105);
    expect(snowGrid.rows).toBe(130);
    expect(snowGrid.getElevatedNodeCount(2.5)).toBeGreaterThanOrEqual(150);

    // Köprü merkezinde (0, 0) hem Y=0.0 (hendek) hem Y=2.75 (köprü üstü) katmanı bulunur
    const centerCell = snowGrid.worldToCell(0.0, 0.0);
    const centerLayers = snowGrid.getCellLayerYs(centerCell.col, centerCell.row);
    expect(centerLayers).toContain(0);
    expect(centerLayers.some((y) => Math.abs(y - 2.75) < 0.01)).toBe(true);

    for (const sp of SNOW_BASE_SPAWN_POINTS) {
      expect(
        snowGrid.isWorldWalkable(sp.x, sp.z, sp.y),
        `Snow spawn ${sp.id} not walkable`
      ).toBe(true);
    }

    const redSpawn = SNOW_BASE_SPAWN_POINTS[0];
    const blueSpawn = SNOW_BASE_SPAWN_POINTS[8];
    const destinations = [
      { name: 'Orta Köprü Üstü', x: 0.0, y: 2.75, z: 0.0 },
      { name: 'Köprü Altı Hendek', x: 0.0, y: 0.0, z: 0.0 },
      { name: 'Karakol 2. Kat', x: -21.2, y: 3.2, z: -10.8 },
      { name: 'Yüksek Catwalk', x: -21.2, y: 3.2, z: 0.0 },
      { name: 'Gözetleme Kulesi Üstü', x: -21.2, y: 3.2, z: 10.8 },
      { name: 'Radar Kulesi Altı', x: -38.0, y: 0.0, z: -24.0 },
      { name: 'Tünel Konteyner İçi', x: -38.7, y: 0.0, z: 1.0 },
      { name: 'Operasyon Helipadi', x: -39.0, y: 0.0, z: 38.0 },
      { name: 'Sığınak Kuzey Holü', x: 25.0, y: 0.04, z: -24.0 },
      { name: 'Sığınak Doğu Cephanelik', x: 38.0, y: 0.04, z: 8.0 },
      { name: 'Sığınak Güney Holü', x: 40.0, y: 0.04, z: 24.0 },
    ];

    for (const sp of [redSpawn, blueSpawn]) {
      for (const dest of destinations) {
        const path = snowGrid.findPath(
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

    // Batıdan doğuya köprü altı hendek rotası zemin katında (Y=0.0) kalır
    const underPath = snowGrid.findPath(-10.0, 0.0, 0.0, 10.0, 0.0, 0.0);
    expect(underPath.length).toBeGreaterThan(0);
    for (const pt of underPath) {
      expect(pt.y ?? 0).toBeCloseTo(0.0, 2);
    }

    // NavGrid üzerindeki 38 hizalanmış devriye noktasının tamamı ulaşılabilirdir
    const snappedWaypoints = snowGrid.getPatrolWaypoints();
    expect(snappedWaypoints).toHaveLength(38);
    for (const wp of snappedWaypoints) {
      const path = snowGrid.findPath(
        redSpawn.x,
        redSpawn.y,
        redSpawn.z,
        wp.x,
        wp.y,
        wp.z
      );
      expect(path.length, `Unreachable snow waypoint: ${wp.id}`).toBeGreaterThan(
        0
      );
    }
  });
});

describe('v1.7.0 KARLI ASKERİ ÜS — RoomManager & MatchEngine (12.5 sn Sinematik Helikopter İniş Sekansı)', () => {
  it('snow_base çapraz köşe 16 helikopter iniş slotu 180° simetrik, 0 zemin kesişimli ve Y: 0.05..28.0 m boyunca 0 engellidir', () => {
    expect(HELI_INTRO_MAP_IDS).toContain('snow_base');
    expect(hasHeliIntro('snow_base')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);

    const pads = getHeliIntroPads('snow_base');
    expect(pads).toEqual(MAP_HELI_INTRO_PADS.snow_base);
    expect(pads.redHelipadCenter).toEqual({ x: -37.5, y: 0, z: -53.0 });
    expect(pads.blueHelipadCenter).toEqual({ x: 37.5, y: 0, z: 53.0 });

    const slots = getHeliDropSlots('snow_base');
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
      for (const collider of SNOW_BASE_MAP_COLLIDERS) {
        expect(
          aabbIntersects(standBox, collider),
          `Snow base heli drop slot ${slot.id} intersects ${collider.id}`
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
      for (const collider of SNOW_BASE_MAP_COLLIDERS) {
        expect(
          aabbIntersects(dropShaft, collider),
          `Snow base heli drop shaft ${slot.id} blocked by ${collider.id}`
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

    // evaluateHeliIntroPose snow_base pad & 4 fazlı kinematik
    const midHoverRed = evaluateHeliIntroPose('red', 0, 4.2, 'snow_base');
    expect(midHoverRed.phase).toBe('rope_deploy');
    expect(midHoverRed.helicopter.x).toBe(-37.5);
    expect(midHoverRed.helicopter.z).toBe(-53.0);
    expect(midHoverRed.helicopter.doorOpen01).toBe(1);
    expect(midHoverRed.helicopter.jumpLightState).toBe('green');

    const touchdownBlue = evaluateHeliIntroPose('blue', 7, 12.1, 'snow_base');
    expect(touchdownBlue.phase).toBe('touchdown');
    expect(touchdownBlue.player.x).toBe(slots.blue[7].x);
    expect(touchdownBlue.player.y).toBe(0);
    expect(touchdownBlue.player.z).toBe(slots.blue[7].z);
  });

  it('RoomManager snow_base format kurallarını, AVM<->snow_base geçişini ve bot maçı varsayılanlarını (4v4 + 12.5 sn helikopter introsu) uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // 1v1, 2v2 ve 8v8 reddedilir
    for (const badFormat of ['1v1', '2v2', '8v8'] as const) {
      const res = rm.createRoom('host_bad', {
        nickname: 'KarliHost',
        roomName: 'Karli Us',
        mapId: 'snow_base',
        format: badFormat as never,
        endCondition: 'kills_50',
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_SETTINGS');
    }

    // AVM (2v2) -> snow_base geçişinde format 4v4 / kills_50 atomik güncellenir
    const avmRoom = rm.createRoom('host_snow', {
      nickname: 'KarliLider',
      roomName: 'Karli Lobi',
      mapId: 'avm_food_court',
      format: '2v2',
      endCondition: 'kills_25',
    });
    expect(avmRoom.ok).toBe(true);
    if (!avmRoom.ok) return;

    const code = avmRoom.data.room.code;
    expect(rm.updateSettings('host_snow', { mapId: 'snow_base' }).ok).toBe(true);
    const snowState = rm.getRoomState(code);
    expect(snowState?.mapId).toBe('snow_base');
    expect(snowState?.format).toBe('4v4');
    expect(snowState?.endCondition).toBe('kills_50');
    expect(snowState?.maxTeamSize).toBe(4);

    // 6v6 güncellemesi kabul edilir
    expect(rm.updateSettings('host_snow', { format: '6v6' }).ok).toBe(true);
    expect(rm.getRoomState(code)?.format).toBe('6v6');

    // Bot maçı varsayılan 4v4 (8 oyuncu), 12.5 sn helikopter introsu aktif, botVisionMultiplier = 1.45
    const botMatch = rm.createBotMatch('bot_host_snow', {
      nickname: 'KomutanKar',
      mapId: 'snow_base',
      botDifficulty: 'medium',
    });
    expect(botMatch.ok).toBe(true);
    if (botMatch.ok) {
      const { room, snapshot } = botMatch.data;
      expect(room.mapId).toBe('snow_base');
      expect(room.format).toBe('4v4');
      expect(room.endCondition).toBe('kills_50');
      expect(room.players).toHaveLength(8);
      expect(snapshot.mapId).toBe('snow_base');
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

  it('MatchEngine snow_base maçı 12.5 sn helikopter introsuyla başlar, 750 tick sonunda zemine oturur, skipIntro ile atlanabilir; avm_food_court introsuz kalır', () => {
    const nowStart = 20_000;
    const snowEngine = new MatchEngine({
      mapId: 'snow_base',
      format: '4v4',
      endCondition: 'kills_50',
      players: [
        { id: 'sr1', nickname: 'KarKirmizi1', team: 'red', weaponId: 'rifle' },
        { id: 'sr2', nickname: 'KarKirmizi2', team: 'red', weaponId: 'smg' },
        { id: 'sb1', nickname: 'KarMavi1', team: 'blue', weaponId: 'sniper' },
        { id: 'sb2', nickname: 'KarMavi2', team: 'blue', weaponId: 'shotgun' },
      ],
      nowMs: nowStart,
    });

    expect(snowEngine.getMapId()).toBe('snow_base');
    expect(snowEngine.isIntroActive()).toBe(true);
    const snap = snowEngine.getSnapshot(nowStart);
    expect(snap.introTotalMs).toBe(12_500);
    expect(snap.introRemainingMs).toBe(12_500);
    const teamSlotKeys = new Set(
      snap.players.map((p) => `${p.team}:${p.introSlotIndex}`)
    );
    expect(teamSlotKeys.size).toBe(4);
    for (const p of snap.players) {
      expect(p.introSlotIndex).toBeDefined();
      expect(p.y).toBeGreaterThan(0);
      expect(p.isGrounded).toBe(false);
    }

    // 750 tick (12.5 sn @ 60 Hz) sonunda tüm oyuncular snow_base helikopter slotlarında zemine oturur
    const snowSlots = getHeliDropSlots('snow_base');
    let now = nowStart;
    for (let i = 0; i < 750; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      snowEngine.step(SERVER_TICK_DT, now);
    }
    expect(snowEngine.isIntroActive()).toBe(false);
    const landedSnap = snowEngine.getSnapshot(now);
    expect(landedSnap.introRemainingMs).toBe(0);
    expect(landedSnap.elapsedSeconds).toBe(0);
    for (const p of landedSnap.players) {
      const slot = snowSlots[p.team][p.introSlotIndex!];
      expect(p.x).toBeCloseTo(slot.x, 3);
      expect(p.y).toBe(0);
      expect(p.z).toBeCloseTo(slot.z, 3);
      expect(p.isGrounded).toBe(true);
      expect(p.spawnProtected).toBe(true);
    }

    // İniş sonrası ilk tick'te maç süresi ilerler ve aksiyonlar açılır
    now += Math.round(SERVER_TICK_DT * 1000);
    snowEngine.step(SERVER_TICK_DT, now);
    expect(snowEngine.getSnapshot(now).elapsedSeconds).toBeGreaterThan(0);
    expect(snowEngine.switchSlot('sr1', 'pistol', now).ok).toBe(true);

    // skipIntro: true ile intro atlanabilir
    const skippedEngine = new MatchEngine({
      mapId: 'snow_base',
      format: '4v4',
      endCondition: 'kills_50',
      skipIntro: true,
      players: [
        { id: 'kr1', nickname: 'KarSkipR', team: 'red', weaponId: 'rifle' },
        { id: 'kb1', nickname: 'KarSkipB', team: 'blue', weaponId: 'sniper' },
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

    // AVM sıfır regresyon: avm_food_court helikopter introsuz başlar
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

describe('v1.8.6 KARLI ASKERİ ÜS — Doğu Dış Koridoru Siperleri (4 collider, kalan geçiş >= 3.0 m, NavGrid bağlantısı)', () => {
  const EAST_IDS = ['sb_east_barrier_w', 'sb_east_sandbag_e', 'sb_east_crate_w', 'sb_east_crate_e'];
  const CORRIDOR_MIN_X = 48.0;
  const CORRIDOR_MAX_X = 52.5;

  it('4 yeni siper doğu koridorunda (X 48.0..52.5), mevcut materyalleri kullanır, aynı Z aralığında iki kenar birden dolu değildir ve her Z için serbest genişlik >= 3.0 m kalır', () => {
    const boxes = EAST_IDS.map((id) => {
      const box = SNOW_BASE_MAP_COLLIDERS.find((c) => c.id === id);
      expect(box, `Missing collider ${id}`).toBeDefined();
      return box!;
    });

    for (const box of boxes) {
      expect(box.zone).toBe('bunker');
      expect(SNOW_BASE_MAP_MATERIAL_IDS).toContain(box.material);
      expect(box.minX).toBeGreaterThanOrEqual(CORRIDOR_MIN_X);
      expect(box.maxX).toBeLessThanOrEqual(CORRIDOR_MAX_X);
      expect(box.minZ).toBeGreaterThanOrEqual(-41.0);
      expect(box.maxZ).toBeLessThanOrEqual(41.0);
      expect(box.maxY).toBeLessThanOrEqual(1.35);
    }

    // Aynı Z'de batı (bunker duvarı) ve doğu (kabuk duvarı) kenarı birden dolu değil
    const westBoxes = boxes.filter((b) => b.minX <= CORRIDOR_MIN_X + 0.01);
    const eastBoxes = boxes.filter((b) => b.maxX >= CORRIDOR_MAX_X - 0.01);
    expect(westBoxes).toHaveLength(2);
    expect(eastBoxes).toHaveLength(2);
    for (const w of westBoxes) {
      for (const e of eastBoxes) {
        const zOverlap = Math.min(w.maxZ, e.maxZ) - Math.max(w.minZ, e.minZ);
        expect(zOverlap, `${w.id} / ${e.id} aynı Z'de karşılıklı`).toBeLessThanOrEqual(0);
      }
    }

    // Her Z kesitinde koridorun kalan serbest genişliği (en geniş boşluk) >= 3.0 m
    const blockers = SNOW_BASE_MAP_COLLIDERS.filter(
      (c) =>
        c.maxY > 0.1 &&
        c.minY < 2.0 &&
        c.maxX > CORRIDOR_MIN_X + 0.01 &&
        c.minX < CORRIDOR_MAX_X - 0.01
    );
    for (let z = -41.0; z <= 41.0; z += 0.25) {
      const intervals = blockers
        .filter((c) => z > c.minZ && z < c.maxZ)
        .map((c) => [Math.max(c.minX, CORRIDOR_MIN_X), Math.min(c.maxX, CORRIDOR_MAX_X)] as const)
        .sort((a, b) => a[0] - b[0]);
      let cursor = CORRIDOR_MIN_X;
      let widestGap = 0;
      for (const [lo, hi] of intervals) {
        widestGap = Math.max(widestGap, lo - cursor);
        cursor = Math.max(cursor, hi);
      }
      widestGap = Math.max(widestGap, CORRIDOR_MAX_X - cursor);
      expect(widestGap, `Doğu koridoru Z=${z} kalan genişlik`).toBeGreaterThanOrEqual(3.0);
    }
  });

  it('NavGrid üzerinde doğu koridoru Z -21..+21 boyunca geçilebilirdir ve iki uç (Z ±39.5) birbirine bağlıdır', () => {
    const grid = getNavGridForMap('snow_base');
    for (let z = -21; z <= 21; z += 1) {
      expect(grid.isWorldWalkable(50.2, z, 0), `Doğu koridoru Z=${z} geçilemez`).toBe(true);
    }

    for (const [from, to] of [
      [-39.5, 39.5],
      [39.5, -39.5],
    ] as const) {
      const path = grid.findPath(50.2, 0, from, 50.2, 0, to);
      expect(path.length, `Doğu koridoru Z=${from} -> Z=${to} yolu yok`).toBeGreaterThan(0);
      const last = path[path.length - 1];
      expect(Math.hypot(last.x - 50.2, last.z - to)).toBeLessThan(1.6);
    }
  });
});

describe('v1.8.7 KARLI ASKERİ ÜS — Harita Geometri & Mimari Hizalama Düzeltmeleri (B1–B4, 230 collider)', () => {
  const byId = (id: string) => {
    const found = SNOW_BASE_MAP_COLLIDERS.find((c) => c.id === id);
    expect(found, `Missing snow_base collider: ${id}`).toBeDefined();
    return found!;
  };

  it('B1: köprü rampaları (X -4.4..4.4) tabliye ve korkuluklarla 0.00 m hizalıdır; hendek duvarları ±4.4 düzleminde birleşir', () => {
    const deck = byId('bridge_deck');
    const curbW = byId('bridge_curb_w');
    const curbE = byId('bridge_curb_e');
    for (const id of ['snow_ramp_bridge_n', 'snow_ramp_bridge_s'] as const) {
      const ramp = SNOW_BASE_SMOOTH_RAMPS.find((r) => r.id === id)!;
      expect(ramp.minX).toBeCloseTo(-4.4, 5);
      expect(ramp.maxX).toBeCloseTo(4.4, 5);
      expect(ramp.minX).toBeCloseTo(deck.minX, 5);
      expect(ramp.maxX).toBeCloseTo(deck.maxX, 5);
      expect(ramp.minX).toBeCloseTo(curbW.maxX, 5);
      expect(ramp.maxX).toBeCloseTo(curbE.minX, 5);
    }
    expect(byId('trench_wall_w2_n').maxX).toBeCloseTo(-4.4, 5);
    expect(byId('trench_wall_w2_s').maxX).toBeCloseTo(-4.4, 5);
    expect(byId('trench_wall_e1_n').minX).toBeCloseTo(4.4, 5);
    expect(byId('trench_wall_e1_s').minX).toBeCloseTo(4.4, 5);
  });

  it('B2: wt_rail_e wt_post_se direğini tam destekler, wt_rail_sw ve snow_ramp_wt_s (X -21.6..-18.8) hizalıdır, catwalk korkulukları Z -8.2..8.4 köşeleri kapatır', () => {
    const railE = byId('wt_rail_e');
    const postSE = byId('wt_post_se');
    expect(railE.maxZ).toBeCloseTo(13.6, 5);
    expect(postSE.minY).toBeCloseTo(railE.maxY, 5);
    expect(postSE.minX).toBeGreaterThanOrEqual(railE.minX - 1e-6);
    expect(postSE.maxX).toBeLessThanOrEqual(railE.maxX + 1e-6);
    expect(postSE.minZ).toBeGreaterThanOrEqual(railE.minZ - 1e-6);
    expect(postSE.maxZ).toBeLessThanOrEqual(railE.maxZ + 1e-6);

    const railSW = byId('wt_rail_sw');
    expect(railSW.maxX).toBeCloseTo(-21.6, 5);

    const rampWtS = SNOW_BASE_SMOOTH_RAMPS.find((r) => r.id === 'snow_ramp_wt_s')!;
    expect(rampWtS.minX).toBeCloseTo(-21.6, 5);
    expect(rampWtS.maxX).toBeCloseTo(-18.8, 5);
    expect(rampWtS.minX).toBeCloseTo(railSW.maxX, 5);
    expect(rampWtS.maxX).toBeCloseTo(railE.minX, 5);

    for (const id of ['wt_catwalk_rail_w', 'wt_catwalk_rail_e'] as const) {
      const rail = byId(id);
      expect(rail.minZ).toBeCloseTo(-8.2, 5);
      expect(rail.maxZ).toBeCloseTo(8.4, 5);
    }
  });

  it('B3: 14 sığınak iç bölme duvarı maxY=4.8 ile tavan kirişlerine (minY=4.8) 0.00 m oturur; taktik paravanlar korunur', () => {
    const roofMinY = byId('bunker_roof_c').minY;
    expect(roofMinY).toBeCloseTo(4.8, 5);

    const internalWalls = [
      'bunker_spine_1',
      'bunker_spine_2',
      'bunker_spine_3',
      'bunker_spine_4',
      'bunker_spine_5',
      'bunker_div_n1',
      'bunker_div_n2',
      'bunker_div_n3',
      'bunker_div_n4',
      'bunker_div_s1',
      'bunker_div_s2',
      'bunker_div_s3',
      'bunker_div_s4',
      'bunker_div_ce',
    ] as const;
    expect(internalWalls).toHaveLength(14);
    for (const id of internalWalls) {
      expect(byId(id).maxY, `${id} maxY`).toBeCloseTo(roofMinY, 5);
    }
    expect(byId('bunker_center_island').maxY).toBeCloseTo(2.5, 5);
    expect(byId('bunker_screen_n').maxY).toBeCloseTo(3.6, 5);
    expect(byId('bunker_screen_s').maxY).toBeCloseTo(3.6, 5);
  });

  it('B4: gh_wall_nw maxX=-19.8 ile gh_wall_ne duvarına 0.00 m birleşerek alt kat kör kuzey kapı oyuğunu kapatır; üst kat korkulukları korunur', () => {
    const ghWallNW = byId('gh_wall_nw');
    const ghWallNE = byId('gh_wall_ne');
    expect(ghWallNW.maxX).toBeCloseTo(-19.8, 5);
    expect(ghWallNW.maxX).toBeCloseTo(ghWallNE.minX, 5);

    expect(byId('gh_para_nw').maxX).toBeCloseTo(-22.6, 5);
    expect(byId('gh_para_ne').minX).toBeCloseTo(-19.8, 5);
  });
});
