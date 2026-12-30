import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  AVM_MAP_MATERIAL_IDS,
  BOT_DIFFICULTY_CONFIG,
  DESERT_MAP_MATERIAL_IDS,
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
  SNOW_BASE_SPAWN_POINTS,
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

describe('v1.6.0 KARLI ASKERİ ÜS (snow_base) Kayıt Defteri, Sürüm, Materyaller ve Tarihi Kasaba Adı', () => {
  it('APP_VERSION v1.6.1, MAP_IDS, 63 materyal, MAP_REGISTRY.snow_base ve MAP_REGISTRY.desert adı şartnameyle birebirdir', () => {
    expect(APP_VERSION).toBe('v1.6.1');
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

    // desert haritası görünen adı TARİHİ KASABA, id ve atmosphere korunur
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
      minX: -47.5,
      maxX: 47.5,
      minY: 0,
      maxY: 22,
      minZ: -57.5,
      maxZ: 57.5,
    });
    expect(snow.spawnLines).toEqual({ redMaxZ: -36.0, blueMinZ: 36.0 });
    expect(snow.radarRangeMeters).toBe(32);
    expect(snow.cameraFarMeters).toBe(280);
    expect(snow.botVisionMultiplier).toBe(1.4);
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

describe('v1.6.0 KARLI ASKERİ ÜS Geometrisi (171 AABB, 16 Spawn, 25 Devriye)', () => {
  it('171 AABB kutusu benzersiz, min < max, 0 hacim çakışmalı, 14 snow_* materyalini kullanır ve tüm rampalar <= maxStepHeight uyumludur', () => {
    expect(SNOW_BASE_MAP_COLLIDERS).toHaveLength(171);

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

    // 14.535 ikilinin tamamında 0 hacim çakışması
    for (let i = 0; i < SNOW_BASE_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < SNOW_BASE_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(SNOW_BASE_MAP_COLLIDERS[i], SNOW_BASE_MAP_COLLIDERS[j]),
          `Overlap detected: ${SNOW_BASE_MAP_COLLIDERS[i].id} <-> ${SNOW_BASE_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // Rampa basamak farkları <= PLAYER_PHYSICS.maxStepHeight (0.36 m)
    const rampPrefixes = [
      { prefix: 'bridge_ramp_n', count: 4, topY: 1.2 },
      { prefix: 'bridge_ramp_s', count: 4, topY: 1.2 },
      { prefix: 'wt_stair_s', count: 9, topY: 3.2 },
      { prefix: 'gh_stair_n', count: 9, topY: 3.2 },
    ];
    for (const ramp of rampPrefixes) {
      const steps = SNOW_BASE_MAP_COLLIDERS.filter((c) =>
        c.id.startsWith(ramp.prefix)
      ).sort((a, b) => a.maxY - b.maxY);
      expect(steps).toHaveLength(ramp.count);
      let prevY = 0;
      for (const s of steps) {
        expect(s.maxY - prevY).toBeLessThanOrEqual(
          PLAYER_PHYSICS.maxStepHeight + 1e-6
        );
        prevY = s.maxY;
      }
      expect(ramp.topY - prevY).toBeLessThanOrEqual(
        PLAYER_PHYSICS.maxStepHeight + 1e-6
      );
    }
  });

  it('16 doğuş noktası Z-simetrik, çakışmasız ve zemin/köprü savaş alanından 0 doğrudan LOS garantilidir', () => {
    expect(SNOW_BASE_SPAWN_POINTS).toHaveLength(16);
    const redSpawns = SNOW_BASE_SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = SNOW_BASE_SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(8);
    expect(blueSpawns).toHaveLength(8);

    for (let i = 0; i < 8; i += 1) {
      expect(redSpawns[i].x).toBe(blueSpawns[i].x);
      expect(redSpawns[i].z).toBe(-blueSpawns[i].z);
      expect(redSpawns[i].y).toBe(0);
      expect(blueSpawns[i].y).toBe(0);
      expect(redSpawns[i].yaw).toBeCloseTo(Math.PI, 6);
      expect(blueSpawns[i].yaw).toBe(0);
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

    // Zemin (Y=0.0) ve Orta Köprü (Y=1.2) savaş alanından (Z ∈ [-35, +35]) tüm doğuşlara 0 doğrudan LOS
    for (const baseY of [0.0, 1.2]) {
      const eyeY = baseY + getPlayerEyeHeight(false);
      for (let ax = -46; ax <= 46; ax += 3) {
        for (let az = -35; az <= 35; az += 3) {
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
            const target = {
              x: sp.x,
              y: sp.y + getPlayerEyeHeight(false),
              z: sp.z,
            };
            expect(
              hasLineOfSight(origin, target, SNOW_BASE_MAP_COLLIDERS, 0.05),
              `LOS leak from (${ax},${eyeY},${az}) to ${sp.id}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('25 devriye noktası benzersizdir ve 0.0 / 0.04 / 1.2 / 3.2 m katmanlarını kapsar', () => {
    expect(SNOW_BASE_PATROL_WAYPOINTS).toHaveLength(25);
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
    expect(ys.has(1.2)).toBe(true);
    expect(ys.has(3.2)).toBe(true);
  });
});

describe('v1.6.0 KARLI ASKERİ ÜS — Merdiven/Köprü Yürüyüşü & 2.5D Çok Katlı NavGrid', () => {
  it('oyuncu zıplamadan Orta Köprü (Y=1.2m), Gözetleme Merdiveni (Y=3.2m) ve Karakol Merdiveninden (Y=3.2m) yürüyerek çıkar', () => {
    // 1. Orta Çelik Köprü (Y=0 -> Y=1.2)
    let bridgeState = makeStandingState(0.0, 0.0, -8.2, Math.PI);
    for (let tick = 0; tick < 100; tick += 1) {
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
    expect(bridgeState.y).toBeCloseTo(1.2, 4);

    // 2. Gözetleme Kulesi Güney Merdiveni (Y=0 -> Y=3.2)
    let wtState = makeStandingState(-15.1, 0.0, 18.2, 0.0);
    for (let tick = 0; tick < 105; tick += 1) {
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

    // 3. Karakol Kuzey Merdiveni (Y=0 -> Y=3.2)
    let ghState = makeStandingState(-19.1, 0.0, -21.0, Math.PI);
    for (let tick = 0; tick < 120; tick += 1) {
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

  it('getNavGridForMap("snow_base") 1.0m 2.5D çok katlı NavGrid üretir; köprü (1.2m), yüksek hat (3.2m) ve sığınak (0.04m) %100 bağlıdır', () => {
    const snowGrid = getNavGridForMap('snow_base');
    expect(getNavGridForMap('snow_base')).toBe(snowGrid);

    expect(snowGrid.cellSize).toBe(1.0);
    expect(snowGrid.multiLayer).toBe(true);
    expect(snowGrid.cols).toBe(95);
    expect(snowGrid.rows).toBe(115);
    expect(snowGrid.getElevatedNodeCount(3.0)).toBeGreaterThanOrEqual(50);

    for (const sp of SNOW_BASE_SPAWN_POINTS) {
      expect(
        snowGrid.isWorldWalkable(sp.x, sp.z, sp.y),
        `Snow spawn ${sp.id} not walkable`
      ).toBe(true);
    }

    const redSpawn = SNOW_BASE_SPAWN_POINTS[0];
    const blueSpawn = SNOW_BASE_SPAWN_POINTS[15];
    const destinations = [
      { name: 'Orta Köprü Üstü', x: 0.0, y: 1.2, z: 0.0 },
      { name: 'Karakol 2. Kat', x: -19.0, y: 3.2, z: -9.4 },
      { name: 'Yüksek Catwalk', x: -19.0, y: 3.2, z: 0.0 },
      { name: 'Gözetleme Kulesi Üstü', x: -19.0, y: 3.2, z: 8.6 },
      { name: 'Radar Kulesi Altı', x: -29.0, y: 0.0, z: -22.0 },
      { name: 'Helipad Merkezi', x: -36.0, y: 0.0, z: 21.5 },
      { name: 'Sığınak Kuzey Holü', x: 22.5, y: 0.04, z: -23.5 },
      { name: 'Sığınak Doğu Cephanelik', x: 30.2, y: 0.04, z: 0.0 },
      { name: 'Sığınak Güney Holü', x: 22.5, y: 0.04, z: 23.5 },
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

    // NavGrid üzerindeki 25 hizalanmış devriye noktasının tamamı ulaşılabilirdir
    const snappedWaypoints = snowGrid.getPatrolWaypoints();
    expect(snappedWaypoints).toHaveLength(25);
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

describe('v1.6.1 KARLI ASKERİ ÜS — RoomManager & MatchEngine (10 sn Senkron Helikopter İniş Sekansı)', () => {
  it('snow_base 16 helikopter iniş slotu Z-simetrik, 0 zemin kesişimli ve Y: 0..25 m boyunca 0 tavan engellidir', () => {
    expect(HELI_INTRO_MAP_IDS).toContain('snow_base');
    expect(hasHeliIntro('snow_base')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);

    const pads = getHeliIntroPads('snow_base');
    expect(pads).toEqual(MAP_HELI_INTRO_PADS.snow_base);
    expect(pads.redHelipadCenter).toEqual({ x: 0, y: 0, z: -49.8 });
    expect(pads.blueHelipadCenter).toEqual({ x: 0, y: 0, z: 49.8 });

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

      // Zemin oyuncu kutusu hiçbir collider ile kesişmez
      const standBox = getPlayerAABB(slot.x, 0.001, slot.z, false);
      for (const collider of SNOW_BASE_MAP_COLLIDERS) {
        expect(
          aabbIntersects(standBox, collider),
          `Snow base heli drop slot ${slot.id} intersects ${collider.id}`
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
      for (const collider of SNOW_BASE_MAP_COLLIDERS) {
        expect(
          aabbIntersects(dropShaft, collider),
          `Snow base heli drop shaft ${slot.id} blocked by ${collider.id}`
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

    // evaluateHeliIntroPose snow_base pad & slot koordinatlarını kullanır
    const midHoverRed = evaluateHeliIntroPose('red', 0, 3.0, 'snow_base');
    expect(midHoverRed.phase).toBe('rope_deploy');
    expect(midHoverRed.helicopter.x).toBe(0);
    expect(midHoverRed.helicopter.z).toBe(-49.8);
    expect(midHoverRed.player.x).toBe(slots.red[0].x);
    expect(midHoverRed.player.z).toBe(slots.red[0].z);

    const touchdownBlue = evaluateHeliIntroPose('blue', 7, 8.5, 'snow_base');
    expect(touchdownBlue.phase).toBe('touchdown');
    expect(touchdownBlue.player.x).toBe(slots.blue[7].x);
    expect(touchdownBlue.player.y).toBe(0);
    expect(touchdownBlue.player.z).toBe(slots.blue[7].z);
  });

  it('RoomManager snow_base format kurallarını, AVM<->snow_base geçişini ve bot maçı varsayılanlarını (4v4 + helikopter introsu) uygular', () => {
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

    // Bot maçı varsayılan 4v4 (8 oyuncu), 10 sn helikopter introsu aktif, botVisionMultiplier = 1.4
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
        BOT_DIFFICULTY_CONFIG.medium.visionRangeMeters * 1.4,
        3
      );
    }

    rm.dispose();
  });

  it('MatchEngine snow_base maçı 10 sn helikopter introsuyla başlar, 600 tick sonunda zemine oturur, skipIntro ile atlanabilir; avm_food_court introsuz kalır', () => {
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
    expect(snap.introTotalMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    expect(snap.introRemainingMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    const teamSlotKeys = new Set(
      snap.players.map((p) => `${p.team}:${p.introSlotIndex}`)
    );
    expect(teamSlotKeys.size).toBe(4);
    for (const p of snap.players) {
      expect(p.introSlotIndex).toBeDefined();
      expect(p.y).toBeGreaterThan(0);
      expect(p.isGrounded).toBe(false);
    }

    // 600 tick (10.0 sn @ 60 Hz) sonunda tüm oyuncular snow_base helikopter slotlarında zemine oturur
    const snowSlots = getHeliDropSlots('snow_base');
    let now = nowStart;
    for (let i = 0; i < 600; i += 1) {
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
