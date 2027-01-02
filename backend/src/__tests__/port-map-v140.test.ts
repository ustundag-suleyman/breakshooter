import { afterEach, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import {
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  AVM_MAP_MATERIAL_IDS,
  BOT_DIFFICULTY_CONFIG,
  BOT_NAME_POOL,
  DEFAULT_MAP_ID,
  DESERT_MAP_MATERIAL_IDS,
  HELI_INTRO_CONFIG,
  HELI_INTRO_MAP_IDS,
  MAP_HELI_INTRO_PADS,
  MAP_IDS,
  MAP_MATERIAL_IDS,
  MAP_REGISTRY,
  PLAYER_PHYSICS,
  PORT_HELI_DROP_SLOTS,
  PORT_HELI_INTRO_CONFIG,
  PORT_MAP_BOUNDS,
  PORT_MAP_COLLIDERS,
  PORT_MAP_MATERIAL_IDS,
  PORT_PATROL_WAYPOINTS,
  PORT_SPAWN_POINTS,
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
  type AckResponse,
  type ClientToServerEvents,
  type MatchEndedEvent,
  type MatchSnapshot,
  type PlayerPhysicsState,
  type RoomState,
  type RoomSummary,
  type ServerToClientEvents,
  type SpawnPoint,
} from '@breakshooter/shared';
import { BotController } from '../bot/BotController.js';
import { getNavGridForMap } from '../bot/NavGrid.js';
import { MatchEngine } from '../match/MatchEngine.js';
import { RoomManager } from '../rooms/RoomManager.js';
import {
  createBreakshooterServer,
  type BreakshooterServerInstance,
} from '../server.js';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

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

function connectClient(url: string): Promise<TestSocket> {
  return new Promise((resolve, reject) => {
    const socket: TestSocket = createClient(url, {
      transports: ['websocket'],
      forceNew: true,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

describe('v1.4.0 Çoklu Harita Kayıt Defteri, Tipler ve Doğrulama', () => {
  it('MAP_REGISTRY, sürüm, materyaller, bot havuzu ve harita-format yardımcıları şartnameyle birebirdir', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(HELI_INTRO_CONFIG).toBe(PORT_HELI_INTRO_CONFIG);
    expect(PORT_HELI_INTRO_CONFIG.durationMs).toBe(12_500);
    expect(PORT_HELI_INTRO_CONFIG.exfilEndSec).toBe(18.5);
    expect(HELI_INTRO_MAP_IDS).toEqual([
      'abandoned_port',
      'desert',
      'snow_base',
    ]);
    expect(hasHeliIntro('abandoned_port')).toBe(true);
    expect(hasHeliIntro('desert')).toBe(true);
    expect(hasHeliIntro('snow_base')).toBe(true);
    expect(hasHeliIntro('avm_food_court')).toBe(false);
    expect(getHeliIntroPads('abandoned_port')).toEqual(
      MAP_HELI_INTRO_PADS.abandoned_port
    );
    expect(getHeliDropSlots('abandoned_port')).toBe(PORT_HELI_DROP_SLOTS);
    expect(MAP_IDS).toEqual([
      'avm_food_court',
      'abandoned_port',
      'desert',
      'snow_base',
    ]);
    expect(DEFAULT_MAP_ID).toBe('avm_food_court');
    expect(PLAYER_PHYSICS.maxStepHeight).toBe(0.36);

    expect(isValidMapId('avm_food_court')).toBe(true);
    expect(isValidMapId('abandoned_port')).toBe(true);
    expect(isValidMapId('unknown_map')).toBe(false);
    expect(isValidMapId(null)).toBe(false);

    expect(validateMapId(undefined)).toEqual({
      valid: true,
      value: 'avm_food_court',
    });
    expect(validateMapId('abandoned_port')).toEqual({
      valid: true,
      value: 'abandoned_port',
    });
    const invalidMap = validateMapId('desert_base');
    expect(invalidMap.valid).toBe(false);
    expect(invalidMap.error).toBe('Geçersiz harita seçimi.');

    const avm = getMapDefinition('avm_food_court');
    const port = getMapDefinition('abandoned_port');
    expect(MAP_REGISTRY.avm_food_court).toBe(avm);
    expect(MAP_REGISTRY.abandoned_port).toBe(port);

    expect(avm.name).toBe('AVM FOOD COURT');
    expect(avm.atmosphere).toBe('indoor_mall');
    expect(avm.supportedFormats).toEqual(['1v1', '2v2']);
    expect(avm.defaultFormat).toBe('2v2');
    expect(avm.defaultEndCondition).toBe('kills_25');
    expect(avm.spawnLines).toEqual({ redMaxZ: -19.5, blueMinZ: 19.5 });
    expect(avm.radarRangeMeters).toBe(20);
    expect(avm.cameraFarMeters).toBe(120);
    expect(avm.botVisionMultiplier).toBe(1.0);

    expect(port.name).toBe('TERK EDİLMİŞ LİMAN');
    expect(port.atmosphere).toBe('port_afternoon');
    expect(port.supportedFormats).toEqual(['4v4', '6v6']);
    expect(port.defaultFormat).toBe('6v6');
    expect(port.defaultEndCondition).toBe('kills_50');
    expect(port.bounds).toEqual({
      minX: -48,
      maxX: 48,
      minY: 0,
      maxY: 16,
      minZ: -57.5,
      maxZ: 57.5,
    });
    expect(port.spawnLines).toEqual({ redMaxZ: -45, blueMinZ: 45 });
    expect(port.radarRangeMeters).toBe(32);
    expect(port.cameraFarMeters).toBe(280);
    expect(port.botVisionMultiplier).toBe(1.45);

    expect(getSupportedFormatsForMap('avm_food_court')).toEqual(['1v1', '2v2']);
    expect(getSupportedFormatsForMap('abandoned_port')).toEqual([
      '4v4',
      '6v6',
    ]);
    expect(isMapSupportedMatchFormat('avm_food_court', '1v1')).toBe(true);
    expect(isMapSupportedMatchFormat('avm_food_court', '6v6')).toBe(false);
    expect(isMapSupportedMatchFormat('abandoned_port', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('abandoned_port', '8v8' as never)).toBe(false);
    expect(isMapSupportedMatchFormat('abandoned_port', '1v1')).toBe(false);
    expect(validateFormatForMap('abandoned_port', '8v8').valid).toBe(false);

    expect(validateFormatForMap('abandoned_port', '6v6')).toEqual({
      valid: true,
      value: '6v6',
    });
    const mismatched = validateFormatForMap('abandoned_port', '2v2');
    expect(mismatched.valid).toBe(false);
    expect(mismatched.error).toBe(
      'Seçili maç formatı bu haritada desteklenmiyor.'
    );

    // 14 AVM + 22 Liman + 13 Tarihi Kasaba + 14 Karlı Askeri Üs = 63 benzersiz materyal
    expect(AVM_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(PORT_MAP_MATERIAL_IDS).toHaveLength(22);
    expect(DESERT_MAP_MATERIAL_IDS).toHaveLength(13);
    expect(SNOW_BASE_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(MAP_MATERIAL_IDS).toHaveLength(63);
    expect(new Set(MAP_MATERIAL_IDS).size).toBe(63);

    // En az 20 benzersiz Türkçe bot ismi (büyük maçlarda isim çeşitliliği için yeterli)
    expect(BOT_NAME_POOL.length).toBeGreaterThanOrEqual(20);
    expect(new Set(BOT_NAME_POOL.map((n) => n.toLocaleLowerCase('tr'))).size).toBe(
      BOT_NAME_POOL.length
    );
  });
});

describe('v1.4.0 TERK EDİLMİŞ LİMAN Geometrisi (297 AABB, 16 Spawn, 55 Devriye)', () => {
  it('297 AABB kutusu benzersiz, 0 örtüşmeli, %100 Z-simetrik, spawn tavanları kaldırılmış ve 22 liman materyalinin tamamını kullanır', () => {
    expect(PORT_MAP_COLLIDERS).toHaveLength(297);
    expect(PORT_MAP_COLLIDERS.some((c) => c.id === 'spawn_canopy_n')).toBe(false);
    expect(PORT_MAP_COLLIDERS.some((c) => c.id === 'spawn_canopy_s')).toBe(false);

    const ids = new Set<string>();
    const usedMaterials = new Set<string>();

    for (const box of PORT_MAP_COLLIDERS) {
      expect(ids.has(box.id), `Duplicate collider id: ${box.id}`).toBe(false);
      ids.add(box.id);
      usedMaterials.add(box.material);

      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minY).toBeLessThan(box.maxY);
      expect(box.minZ).toBeLessThan(box.maxZ);
      expect(box.minX).toBeGreaterThanOrEqual(PORT_MAP_BOUNDS.minX - 0.65);
      expect(box.maxX).toBeLessThanOrEqual(PORT_MAP_BOUNDS.maxX + 0.65);
      expect(box.minZ).toBeGreaterThanOrEqual(PORT_MAP_BOUNDS.minZ - 0.65);
      expect(box.maxZ).toBeLessThanOrEqual(PORT_MAP_BOUNDS.maxZ + 0.65);
      expect(box.maxY).toBeLessThanOrEqual(PORT_MAP_BOUNDS.maxY);
    }

    expect(usedMaterials.size).toBe(22);
    for (const mat of PORT_MAP_MATERIAL_IDS) {
      expect(usedMaterials.has(mat), `Unused port material: ${mat}`).toBe(true);
    }

    // 44,000+ çiftin tamamında sıfır hacim örtüşmesi
    for (let i = 0; i < PORT_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < PORT_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(PORT_MAP_COLLIDERS[i], PORT_MAP_COLLIDERS[j]),
          `Overlap detected: ${PORT_MAP_COLLIDERS[i].id} <-> ${PORT_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // %100 Z <-> -Z ayna simetrisi
    for (const box of PORT_MAP_COLLIDERS) {
      const mirrorExists = PORT_MAP_COLLIDERS.some(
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

    // 60 rampa basamağının her biri ΔY = 0.30 m (<= 0.34 m) ve derinlik >= 0.55 m
    const ramps = PORT_MAP_COLLIDERS.filter((c) => c.category === 'ramp');
    expect(ramps).toHaveLength(60);
    for (const step of ramps) {
      expect(step.maxZ - step.minZ).toBeGreaterThanOrEqual(0.55);
      expect(step.maxY).toBeGreaterThanOrEqual(0.3 - 1e-6);
      expect(step.maxY).toBeLessThanOrEqual(3.0 + 1e-6);
    }
  });

  it('16 doğuş noktası (8 Kırmızı + 8 Mavi) çakışmasız, Z-simetrik, >= 5.5 m aralıklı ve 0 arena-spawn LOS garantilidir', () => {
    expect(PORT_SPAWN_POINTS).toHaveLength(16);
    const redSpawns = PORT_SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = PORT_SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(8);
    expect(blueSpawns).toHaveLength(8);

    // Takım içi minimum 5.5 m mesafe (gerçekte 7.0 m)
    for (const group of [redSpawns, blueSpawns]) {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const dist = Math.hypot(
            group[i].x - group[j].x,
            group[i].z - group[j].z
          );
          expect(dist).toBeGreaterThanOrEqual(5.5);
        }
      }
    }

    // Z <-> -Z simetrisi ve çarpışmasızlık
    for (let i = 0; i < 8; i += 1) {
      expect(redSpawns[i].x).toBe(blueSpawns[i].x);
      expect(redSpawns[i].z).toBe(-blueSpawns[i].z);
      expect(redSpawns[i].y).toBe(0);
      expect(blueSpawns[i].y).toBe(0);
    }

    for (const sp of PORT_SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of PORT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Spawn ${sp.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }

    // Arenadan (X ∈ [-47.5, +47.5], Z ∈ [-40, +40], hem zemin Y=1.62m hem yüksek köprü Y=4.92m) 16 doğuş kutusuna 0 LOS
    const eyeHeights = [
      getPlayerEyeHeight(false),
      3.3 + getPlayerEyeHeight(false),
    ];
    const hw = PLAYER_PHYSICS.halfWidth;
    const cornerOffsets = [
      { dx: 0, dz: 0 },
      { dx: -hw, dz: -hw },
      { dx: hw, dz: -hw },
      { dx: -hw, dz: hw },
      { dx: hw, dz: hw },
    ];

    for (const eyeY of eyeHeights) {
      const baseY = eyeY - getPlayerEyeHeight(false);
      for (let ax = -47.5; ax <= 47.5; ax += 2.5) {
        for (let az = -40.0; az <= 40.0; az += 2.5) {
          const standBox = getPlayerAABB(ax, baseY + 0.01, az, false);
          if (PORT_MAP_COLLIDERS.some((c) => aabbIntersects(standBox, c))) {
            continue;
          }

          const origin = { x: ax, y: eyeY, z: az };
          for (const sp of PORT_SPAWN_POINTS) {
            for (const off of cornerOffsets) {
              const target = {
                x: sp.x + off.dx,
                y: sp.y + getPlayerEyeHeight(false),
                z: sp.z + off.dz,
              };
              expect(
                hasLineOfSight(origin, target, PORT_MAP_COLLIDERS, 0.05),
                `LOS leak from (${ax},${eyeY},${az}) to ${sp.id} (${off.dx},${off.dz})`
              ).toBe(false);
            }
          }
        }
      }
    }
  });

  it('55 bot devriye noktası benzersiz, Z-simetrik ve çarpışmasızdır', () => {
    expect(PORT_PATROL_WAYPOINTS).toHaveLength(55);
    const ids = new Set<string>();
    const elevated = PORT_PATROL_WAYPOINTS.filter((wp) => wp.y >= 3.0);
    expect(elevated).toHaveLength(10);

    for (const wp of PORT_PATROL_WAYPOINTS) {
      expect(ids.has(wp.id)).toBe(false);
      ids.add(wp.id);

      const box = getPlayerAABB(wp.x, wp.y + 0.01, wp.z, false);
      for (const collider of PORT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Waypoint ${wp.id} intersects ${collider.id}`
        ).toBe(false);
      }

      const mirrorExists = PORT_PATROL_WAYPOINTS.some(
        (other) =>
          Math.abs(other.x - wp.x) < 1e-6 &&
          Math.abs(other.y - wp.y) < 1e-6 &&
          Math.abs(other.z - -wp.z) < 1e-6
      );
      expect(mirrorExists, `Missing Z-mirror for waypoint ${wp.id}`).toBe(true);
    }
  });
});

describe('v1.4.0 Fizik Motoru — Basamak Çıkma (Step-Up) & İnme (Step-Down Snap)', () => {
  it('oyuncu zıplamadan tüm 3 rampa hattında Y=0.0 -> Y=3.30m yüksek köprüye kesintisiz çıkar ve iner (her tick isGrounded=true)', () => {
    // 1. Kuzey merkez omurga rampası (ramp_mid -> catwalk_spine_n)
    let state = makeStandingState(0, 0, -32.0, Math.PI);
    for (let tick = 0; tick < 180; tick += 1) {
      state = stepPlayerPhysics(
        state,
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
        PORT_MAP_COLLIDERS
      );
      expect(state.isGrounded, `Lost ground climbing ramp_mid at tick ${tick}`).toBe(
        true
      );
    }
    expect(state.y).toBeCloseTo(3.3, 4);
    expect(state.z).toBeGreaterThan(-20.5);

    // Aynı rampadan geri iniş (Y=3.30 -> Y=0.0): step-down snap ile tek tick bile havalanmaz
    for (let tick = 0; tick < 190; tick += 1) {
      state = stepPlayerPhysics(
        state,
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
        PORT_MAP_COLLIDERS
      );
      expect(
        state.isGrounded,
        `Lost ground descending ramp_mid at tick ${tick} (y=${state.y}, z=${state.z})`
      ).toBe(true);
    }
    expect(state.y).toBeCloseTo(0.0, 4);
    expect(state.z).toBeLessThan(-31.5);

    // 2. Hangar asma kat rampası (ramp_hangar -> hangar_mezzanine)
    let hangarState = makeStandingState(-30.5, 0, -23.0, Math.PI);
    for (let tick = 0; tick < 150; tick += 1) {
      hangarState = stepPlayerPhysics(
        hangarState,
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
        PORT_MAP_COLLIDERS
      );
      expect(hangarState.isGrounded).toBe(true);
    }
    expect(hangarState.y).toBeCloseTo(3.3, 4);

    // 3. Doğu bakım atölyesi teras rampası (ramp_east -> workshop_roof_deck)
    let eastState = makeStandingState(34.5, 0, -21.5, Math.PI);
    for (let tick = 0; tick < 150; tick += 1) {
      eastState = stepPlayerPhysics(
        eastState,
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
        PORT_MAP_COLLIDERS
      );
      expect(eastState.isGrounded).toBe(true);
    }
    expect(eastState.y).toBeCloseTo(3.3, 4);
  });

  it('çapraz (X+Z) ve eğilerek rampa tırmanışı pürüzsüz çalışır; alçak tavan üst boşluk yoksa step-up engellenir', () => {
    // Çapraz (zig-zag) tırmanış
    let diag = makeStandingState(-0.6, 0, -32.0, Math.PI);
    for (let tick = 0; tick < 210; tick += 1) {
      const strafe = Math.floor(tick / 25) % 2 === 0 ? -0.25 : 0.25;
      diag = stepPlayerPhysics(
        diag,
        {
          forward: 1,
          strafe,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        PORT_MAP_COLLIDERS
      );
      expect(diag.isGrounded).toBe(true);
    }
    expect(diag.y).toBeCloseTo(3.3, 4);

    // Eğilerek (crouch) tırmanış
    let crouched = makeStandingState(0, 0, -32.0, Math.PI, { isCrouching: true });
    for (let tick = 0; tick < 300; tick += 1) {
      crouched = stepPlayerPhysics(
        crouched,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: true,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        PORT_MAP_COLLIDERS
      );
      expect(crouched.isGrounded).toBe(true);
      expect(crouched.isCrouching).toBe(true);
    }
    expect(crouched.y).toBeCloseTo(3.3, 4);

    // Alçak tavan (Y = 1.90 m) 0.30 m basamağa ayakta (1.80 m -> 2.10 m) çıkışı engeller
    const lowCeilRamp: AABB[] = [
      { minX: -10, maxX: 10, minY: -0.5, maxY: 0, minZ: -10, maxZ: 10 },
      { minX: -2, maxX: 2, minY: 0, maxY: 0.3, minZ: 1, maxZ: 3 },
      { minX: -2, maxX: 2, minY: 1.9, maxY: 2.5, minZ: -2, maxZ: 4 },
    ];
    let blocked = makeStandingState(0, 0, 0.3, Math.PI);
    for (let tick = 0; tick < 30; tick += 1) {
      blocked = stepPlayerPhysics(
        blocked,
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
        lowCeilRamp
      );
    }
    expect(blocked.y).toBeCloseTo(0, 4);
    expect(blocked.z).toBeLessThanOrEqual(1.0 - PLAYER_PHYSICS.halfWidth + 1e-3);
  });

  it('AVM sıfır regresyon: 0.78 m bank ve 0.88 m çiçekliğe yürüyerek çıkılmaz, üstünden inerken step-down snap tetiklenmez', () => {
    // AVM 0.78 m bank: atrium_bench_w_n -> X:[-5.2..-3.2], Y:[0..0.78], Z:[-9.5..-8.5]
    let state = makeStandingState(-4.2, 0, -10.2, Math.PI);
    for (let tick = 0; tick < 40; tick += 1) {
      state = stepPlayerPhysics(
        state,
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
        AVM_MAP_COLLIDERS
      );
    }
    expect(state.y).toBe(0);
    expect(state.z).toBeLessThanOrEqual(-9.5 - PLAYER_PHYSICS.halfWidth + 1e-3);

    // 0.78 m bank üstünden yürüyüp kenardan düşünce havalanır (0.78 > 0.36 -> step-down snap yok!)
    let dropState = makeStandingState(-4.2, 0.78, -8.8, Math.PI);
    let becameAirborne = false;
    for (let tick = 0; tick < 30; tick += 1) {
      dropState = stepPlayerPhysics(
        dropState,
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
        AVM_MAP_COLLIDERS
      );
      if (!dropState.isGrounded && dropState.y > 0.05) {
        becameAirborne = true;
        break;
      }
    }
    expect(becameAirborne).toBe(true);
  });
});

describe('v1.4.0 2.5D Çok Katlı NavGrid (TERK EDİLMİŞ LİMAN)', () => {
  it('getNavGridForMap AVM (0.5m 2D) ve Liman (1.0m 2.5D) önbelleklerini doğru üretir; köprü altı ve üstü aynı hücrede bulunur', () => {
    const avmGrid = getNavGridForMap('avm_food_court');
    const portGrid = getNavGridForMap('abandoned_port');
    expect(getNavGridForMap('abandoned_port')).toBe(portGrid);

    expect(avmGrid.cellSize).toBe(0.5);
    expect(avmGrid.multiLayer).toBe(false);
    expect(avmGrid.cols).toBe(72);
    expect(avmGrid.rows).toBe(104);

    expect(portGrid.cellSize).toBe(1.0);
    expect(portGrid.multiLayer).toBe(true);
    expect(portGrid.cols).toBe(96);
    expect(portGrid.rows).toBe(115);
    expect(portGrid.getNodeCount()).toBeGreaterThan(8000);
    expect(portGrid.getElevatedNodeCount(2.6)).toBeGreaterThan(500);

    // Batı gökyüzü köprüsü altında (-14.5, 0.0) hem Y=0.0 hem Y=3.30 katmanı mevcut
    const underBridgeCell = portGrid.worldToCell(-14.5, 0.0);
    const layers = portGrid.getCellLayerYs(
      underBridgeCell.col,
      underBridgeCell.row
    );
    expect(layers).toContain(0);
    expect(layers.some((y) => Math.abs(y - 3.3) < 0.01)).toBe(true);

    // Tüm 16 doğuş noktası ve 55 devriye noktası kendi Y katmanında yürünebilir
    for (const sp of PORT_SPAWN_POINTS) {
      expect(portGrid.isWorldWalkable(sp.x, sp.z, sp.y)).toBe(true);
    }
    for (const wp of PORT_PATROL_WAYPOINTS) {
      expect(
        portGrid.isWorldWalkable(wp.x, wp.z, wp.y),
        `Port waypoint ${wp.id} not walkable at y=${wp.y}`
      ).toBe(true);
    }
  });

  it('doğuş noktalarından kapalı binalara, kulübelere, tünellere ve Y=3.30m köprü/2. kat ağına geçerli 3D A* rotaları bulur', () => {
    const portGrid = getNavGridForMap('abandoned_port');
    const redSpawn = PORT_SPAWN_POINTS[0]; // (-42.5, 0, -54.5)
    const blueSpawn = PORT_SPAWN_POINTS[15]; // (42.5, 0, 54.5)

    const destinations = [
      { name: 'Yönetim 1. Kat', x: 0.0, y: 0.0, z: -5.5 },
      { name: 'Yönetim 2. Kat Kontrol Odası', x: 0.0, y: 3.3, z: -5.5 },
      { name: 'Batı Gökyüzü Köprüsü', x: -14.0, y: 3.3, z: 0.0 },
      { name: 'Doğu Gökyüzü Köprüsü', x: 14.0, y: 3.3, z: 0.0 },
      { name: 'Hangar İçi', x: -44.0, y: 0.0, z: 0.0 },
      { name: 'Hangar Asma Kat', x: -30.0, y: 3.3, z: 0.0 },
      { name: 'Bakım Atölyesi 1. Kat', x: 38.0, y: 0.0, z: 5.5 },
      { name: 'Bakım Atölyesi Çatı Terası', x: 38.0, y: 3.3, z: 0.0 },
      { name: 'Batı Güvenlik Kulübesi İçi', x: -22.6, y: 0.0, z: -34.4 },
      { name: 'Doğu Güvenlik Kulübesi İçi', x: 34.2, y: 0.0, z: 34.4 },
      { name: 'Batı Açık Konteyner Tüneli', x: -19.0, y: 0.0, z: -9.8 },
      { name: 'Doğu Açık Konteyner Tüneli', x: 19.0, y: 0.0, z: 9.8 },
    ];

    for (const sp of [redSpawn, blueSpawn]) {
      for (const dest of destinations) {
        const path = portGrid.findPath(sp.x, sp.y, sp.z, dest.x, dest.y, dest.z);
        expect(
          path.length,
          `No path from ${sp.id} to ${dest.name}`
        ).toBeGreaterThan(0);
        const last = path[path.length - 1];
        expect(Math.hypot(last.x - dest.x, last.z - dest.z)).toBeLessThan(1.5);
        expect(Math.abs((last.y ?? 0) - dest.y)).toBeLessThan(0.4);
      }
    }

    // Batı gökyüzü köprüsü altından kuzey->güney geçişi zemin katında (Y=0.0) kalır
    const underBridgePath = portGrid.findPath(-15.0, 0.0, -4.0, -15.0, 0.0, 4.0);
    expect(underBridgePath.length).toBeGreaterThan(0);
    for (const pt of underBridgePath) {
      expect(pt.y ?? 0).toBeCloseTo(0.0, 2);
    }
  });
});

describe('v1.4.0 Çoklu Harita RoomManager, MatchEngine (4v4/6v6), 3D Bot Nişanı ve Socket.IO', () => {
  let server: BreakshooterServerInstance | null = null;
  const sockets: TestSocket[] = [];

  afterEach(async () => {
    for (const s of sockets) {
      if (s.connected) s.disconnect();
    }
    sockets.length = 0;
    if (server) {
      await server.close();
      server = null;
    }
  });

  it('RoomManager mapId varsayılanı, format-harita doğrulaması, atomik harita geçişi ve quickMatch harita filtresini uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // 1. mapId verilmezse varsayılan avm_food_court kabul edilir ve 4v4/6v6 reddedilir
    const legacyBad = rm.createRoom('u1', {
      nickname: 'EskiIstemci',
      roomName: 'AVM',
      format: '4v4',
      endCondition: 'kills_25',
    });
    expect(legacyBad.ok).toBe(false);
    if (!legacyBad.ok) expect(legacyBad.error.code).toBe('INVALID_SETTINGS');

    const invalidMap = rm.createRoom('u1', {
      nickname: 'Gecersiz',
      roomName: 'Bilinmeyen',
      mapId: 'unknown_map' as never,
      format: '6v6',
      endCondition: 'kills_50',
    });
    expect(invalidMap.ok).toBe(false);
    if (!invalidMap.ok) expect(invalidMap.error.code).toBe('INVALID_MAP');

    // 2. abandoned_port 1v1/2v2/8v8 reddeder; 4v4/6v6 kabul eder
    const portBadFmt = rm.createRoom('u1', {
      nickname: 'LimanHost',
      roomName: 'Liman',
      mapId: 'abandoned_port',
      format: '2v2',
      endCondition: 'kills_50',
    });
    expect(portBadFmt.ok).toBe(false);
    if (!portBadFmt.ok) expect(portBadFmt.error.code).toBe('INVALID_SETTINGS');

    const portBadFmt8v8 = rm.createRoom('u1', {
      nickname: 'LimanHost',
      roomName: 'Liman',
      mapId: 'abandoned_port',
      format: '8v8' as never,
      endCondition: 'kills_50',
    });
    expect(portBadFmt8v8.ok).toBe(false);
    if (!portBadFmt8v8.ok) expect(portBadFmt8v8.error.code).toBe('INVALID_SETTINGS');

    const portRoom = rm.createRoom('h_port', {
      nickname: 'LimanHost',
      roomName: 'Terk Edilmiş Liman 6v6',
      mapId: 'abandoned_port',
      format: '6v6',
      endCondition: 'kills_50',
    });
    expect(portRoom.ok).toBe(true);
    if (!portRoom.ok) return;
    const portCode = portRoom.data.room.code;
    expect(portRoom.data.room.mapId).toBe('abandoned_port');
    expect(portRoom.data.room.format).toBe('6v6');
    expect(portRoom.data.room.maxTeamSize).toBe(6);
    expect(rm.getRoomSummary(portCode)?.mapId).toBe('abandoned_port');

    // 3. updateSettings: yalnızca mapId değişince uyumsuz format yeni haritanın defaultFormat'ına atomik geçer
    const avmRoom = rm.createRoom('h_avm', {
      nickname: 'AvmHost',
      roomName: 'AVM Oda',
      format: '2v2',
      endCondition: 'kills_25',
    });
    expect(avmRoom.ok).toBe(true);
    if (!avmRoom.ok) return;
    const avmCode = avmRoom.data.room.code;
    expect(avmRoom.data.room.mapId).toBe('avm_food_court');

    const switchToPort = rm.updateSettings('h_avm', {
      mapId: 'abandoned_port',
    });
    expect(switchToPort.ok).toBe(true);
    expect(rm.getRoomState(avmCode)?.mapId).toBe('abandoned_port');
    expect(rm.getRoomState(avmCode)?.format).toBe('6v6');
    expect(rm.getRoomState(avmCode)?.endCondition).toBe('kills_50');

    // { mapId, format } birlikte gönderildiğinde atomik doğrulanır
    const badCombo = rm.updateSettings('h_avm', {
      mapId: 'avm_food_court',
      format: '4v4',
    });
    expect(badCombo.ok).toBe(false);
    expect(rm.getRoomState(avmCode)?.mapId).toBe('abandoned_port');
    expect(rm.getRoomState(avmCode)?.format).toBe('6v6');

    const bad8v8Combo = rm.updateSettings('h_avm', {
      mapId: 'abandoned_port',
      format: '8v8' as never,
    });
    expect(bad8v8Combo.ok).toBe(false);
    if (!bad8v8Combo.ok) expect(bad8v8Combo.error.code).toBe('INVALID_SETTINGS');
    expect(rm.getRoomState(avmCode)?.format).toBe('6v6');

    const goodCombo = rm.updateSettings('h_avm', {
      mapId: 'abandoned_port',
      format: '4v4',
    });
    expect(goodCombo.ok).toBe(true);
    expect(rm.getRoomState(avmCode)?.format).toBe('4v4');

    // 4. İnsan sayısı > yeni harita kapasitesi iken harita geçişi reddedilir ve oda bozulmaz
    for (let i = 1; i <= 5; i += 1) {
      expect(
        rm.joinRoom(`p_port_${i}`, { nickname: `Limanci${i}`, code: portCode }).ok
      ).toBe(true);
    }
    // portCode odasında 6 gerçek insan var (> AVM 2v2 kapasitesi 4)
    const blockedShrink = rm.updateSettings('h_port', {
      mapId: 'avm_food_court',
    });
    expect(blockedShrink.ok).toBe(false);
    if (!blockedShrink.ok) expect(blockedShrink.error.code).toBe('INVALID_STATE');
    expect(rm.getRoomState(portCode)?.mapId).toBe('abandoned_port');
    expect(rm.getRoomState(portCode)?.format).toBe('6v6');

    // 5. quickMatch mapId ile doğru haritadaki odaya eşleştirir
    const qmPort = rm.quickMatch('qm_liman', {
      nickname: 'HizliLiman',
      mapId: 'abandoned_port',
      format: '4v4',
    });
    expect(qmPort.ok).toBe(true);
    if (qmPort.ok) {
      expect(qmPort.data.room.code).toBe(avmCode);
      expect(qmPort.data.room.mapId).toBe('abandoned_port');
    }

    rm.dispose();
  });

  it('abandoned_port 6v6 (12 oyuncu) bot maçı 12 benzersiz spawn, 1.45x görüş menzili, 3D dikey nişan ve yüksek performansla çalışır', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const botMatch = rm.createBotMatch('h_6v6', {
      nickname: 'Komutan',
      mapId: 'abandoned_port',
      format: '6v6',
      botDifficulty: 'medium',
      weaponId: 'sniper',
    });
    expect(botMatch.ok).toBe(true);
    if (!botMatch.ok) return;

    const { room, snapshot } = botMatch.data;
    expect(room.mapId).toBe('abandoned_port');
    expect(room.format).toBe('6v6');
    expect(room.endCondition).toBe('kills_50');
    expect(room.players).toHaveLength(12);
    expect(snapshot.mapId).toBe('abandoned_port');
    expect(snapshot.players).toHaveLength(12);

    // 11 botun tamamı benzersiz Türkçe isim alır
    const botNames = room.players
      .filter((p) => p.isBot)
      .map((p) => p.nickname.toLocaleLowerCase('tr'));
    expect(botNames).toHaveLength(11);
    expect(new Set(botNames).size).toBe(11);

    // 12 oyuncunun tamamı başlangıç helikopter intro pozunda benzersiz koordinat ve slot indeksine sahiptir
    expect(snapshot.introTotalMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    expect(snapshot.introRemainingMs).toBe(PORT_HELI_INTRO_CONFIG.durationMs);
    const spawnCoords = new Set(snapshot.players.map((p) => `${p.x},${p.z}`));
    expect(spawnCoords.size).toBe(12);
    const teamSlotKeys = new Set(
      snapshot.players.map((p) => `${p.team}:${p.introSlotIndex}`)
    );
    expect(teamSlotKeys.size).toBe(12);

    const engine = rm.getMatchEngine(room.code)!;
    expect(engine.getMapId()).toBe('abandoned_port');
    expect(engine.isIntroActive()).toBe(true);
    expect(engine.getBotController().getVisionRangeMeters()).toBeCloseTo(
      BOT_DIFFICULTY_CONFIG.medium.visionRangeMeters * 1.45,
      3
    );

    // 12.5 sn helikopter inişini (750 tick @ 60 Hz) tamamla -> tüm 12 oyuncu zemine oturur
    let now = 50_000;
    for (let i = 0; i < 750; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    expect(engine.isIntroActive()).toBe(false);
    const postIntroSnap = engine.getSnapshot(now);
    expect(postIntroSnap.introRemainingMs).toBe(0);
    expect(postIntroSnap.elapsedSeconds).toBe(0);
    for (const p of postIntroSnap.players) {
      expect(p.y).toBe(0);
      expect(p.isGrounded).toBe(true);
      expect(p.spawnProtected).toBe(true);
    }

    // 300 tick (5 sn @ 60 Hz) 12 oyunculu 6v6 aktif çatışma simülasyonu makul CPU bütçesinde biter
    const t0 = performance.now();
    for (let i = 0; i < 300; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(3000);

    // 3D dikey nişan (zemin Y=0 <-> köprü Y=3.30m) testi — Kuzey omurga köprüsü (0, 3.3, -20.5) <-> rampa tabanı (0, 0, -32.5)
    const verticalSpawns: SpawnPoint[] = [
      { id: 'r_high', team: 'red', x: 0.0, y: 3.3, z: -20.5, yaw: 0.0 },
      { id: 'b_low', team: 'blue', x: 0.0, y: 0.0, z: -32.5, yaw: Math.PI },
    ];
    let endedEvent: MatchEndedEvent | null = null;
    const verticalEngine = new MatchEngine({
      mapId: 'abandoned_port',
      format: '4v4',
      endCondition: 'kills_50',
      botDifficulty: 'hard',
      spawnPoints: verticalSpawns,
      skipIntro: true,
      rng: () => 0.99,
      nowMs: 80_000,
      players: [
        { id: 'bot_high', nickname: 'Kuzey', team: 'red', weaponId: 'rifle', isBot: true },
        { id: 'bot_low', nickname: 'Doruk', team: 'blue', weaponId: 'rifle', isBot: true },
      ],
      hooks: {
        onMatchEnded: (ev) => {
          endedEvent = ev;
        },
      },
    });
    expect(verticalEngine.isIntroActive()).toBe(false);

    const bc: BotController = verticalEngine.getBotController();
    const highView = verticalEngine.getPlayerState('bot_high')!;
    const lowView = verticalEngine.getPlayerState('bot_low')!;
    expect(
      bc.canSeeEnemy(
        { ...highView, actionLockUntilMs: 0, nextShotAllowedAtMs: 0 },
        { ...lowView, actionLockUntilMs: 0, nextShotAllowedAtMs: 0 }
      )
    ).toBe(true);

    let vNow = 80_000;
    for (let i = 0; i < 20; i += 1) {
      vNow += Math.round(SERVER_TICK_DT * 1000);
      verticalEngine.step(SERVER_TICK_DT, vNow);
    }
    // Köprüdeki bot aşağı nişan alır (pitch < -0.18), zemindeki bot yukarı nişan alır (pitch > +0.18)
    expect(verticalEngine.getPlayerState('bot_high')!.pitch).toBeLessThan(-0.18);
    expect(verticalEngine.getPlayerState('bot_low')!.pitch).toBeGreaterThan(0.18);

    // Maç sonu event'i mapId taşır
    verticalEngine.removePlayer('bot_low');
    expect(endedEvent).not.toBeNull();
    expect(endedEvent!.mapId).toBe('abandoned_port');

    rm.dispose();
  });

  it('Socket.IO üzerinden abandoned_port 6v6 bot maçı ve /api/rooms mapId yayını uçtan uca çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    sockets.push(host);

    const botMatchRes = await new Promise<
      AckResponse<{ room: RoomState; playerId: string; snapshot: MatchSnapshot }>
    >((resolve) => {
      host.emit(
        'room:create_bot_match',
        {
          nickname: 'LimanKaptani',
          mapId: 'abandoned_port',
          format: '6v6',
          botDifficulty: 'medium',
          weaponId: 'rifle',
        },
        resolve
      );
    });

    expect(botMatchRes.ok).toBe(true);
    if (!botMatchRes.ok) return;
    expect(botMatchRes.data.room.mapId).toBe('abandoned_port');
    expect(botMatchRes.data.room.format).toBe('6v6');
    expect(botMatchRes.data.room.endCondition).toBe('kills_50');
    expect(botMatchRes.data.room.players).toHaveLength(12);
    expect(botMatchRes.data.snapshot.mapId).toBe('abandoned_port');
    expect(botMatchRes.data.snapshot.players).toHaveLength(12);
    expect(botMatchRes.data.snapshot.introTotalMs).toBe(
      PORT_HELI_INTRO_CONFIG.durationMs
    );
    expect(botMatchRes.data.snapshot.introRemainingMs).toBe(
      PORT_HELI_INTRO_CONFIG.durationMs
    );

    const roomsRes = await fetch(`${baseUrl}/api/rooms`);
    const roomsJson = (await roomsRes.json()) as { rooms: RoomSummary[] };
    expect(roomsJson.rooms).toHaveLength(1);
    expect(roomsJson.rooms[0].mapId).toBe('abandoned_port');
    expect(roomsJson.rooms[0].format).toBe('6v6');
    expect(roomsJson.rooms[0].maxPlayers).toBe(12);
  });
});

describe('v1.7.0 TERK EDİLMİŞ LİMAN 12.5 sn Sinematik Helikopterle İple İniş Sekansı', () => {
  it('PORT_HELI_DROP_SLOTS harici bom (±2.35 m) slotları çarpışmasız, 180° simetrik ve duvarlardan >= 0.55 m açıktır', () => {
    expect(PORT_HELI_DROP_SLOTS.red).toHaveLength(8);
    expect(PORT_HELI_DROP_SLOTS.blue).toHaveLength(8);

    const allSlots = [...PORT_HELI_DROP_SLOTS.red, ...PORT_HELI_DROP_SLOTS.blue];
    const ids = new Set<string>();
    const hw = PLAYER_PHYSICS.halfWidth;
    for (const slot of allSlots) {
      expect(ids.has(slot.id)).toBe(false);
      ids.add(slot.id);
      expect(slot.y).toBe(0);

      // Zemin oyuncu kutusu hiçbir harita kutusuyla kesişmez
      const standBox = getPlayerAABB(slot.x, 0.001, slot.z, false);
      for (const collider of PORT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(standBox, collider),
          `Heli drop slot ${slot.id} intersects ${collider.id}`
        ).toBe(false);
      }

      // İple iniş koridoru (Y: 0.05..28.0) üstten tamamen açıktır ve duvarlardan >= 0.55 m serbesttir
      const dropShaft: AABB = {
        minX: slot.x - hw,
        maxX: slot.x + hw,
        minY: 0.05,
        maxY: 28.0,
        minZ: slot.z - hw,
        maxZ: slot.z + hw,
      };
      for (const collider of PORT_MAP_COLLIDERS) {
        expect(
          aabbIntersects(dropShaft, collider),
          `Heli drop shaft ${slot.id} blocked by ${collider.id}`
        ).toBe(false);
        if (collider.category === 'wall' && collider.maxY > 0.1) {
          const dx = Math.max(collider.minX - slot.x, 0, slot.x - collider.maxX);
          const dz = Math.max(collider.minZ - slot.z, 0, slot.z - collider.maxZ);
          expect(Math.hypot(dx, dz) - hw).toBeGreaterThanOrEqual(0.55 - 1e-6);
        }
      }
    }

    // Kırmızı <-> Mavi 180° simetrisi, YXZ bom eşleşmesi ve yön doğrulaması
    for (let i = 0; i < 8; i += 1) {
      const red = PORT_HELI_DROP_SLOTS.red[i];
      const blue = PORT_HELI_DROP_SLOTS.blue[i];
      const { side, zLocal } = getHeliIntroLocalSlotOffset(i);
      const expectedRed = transformHeliLocalToWorld(
        PORT_HELI_INTRO_CONFIG.redHelipadCenter.x,
        0,
        PORT_HELI_INTRO_CONFIG.redHelipadCenter.z,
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
      expect(red.yaw).toBe(Math.PI);
      expect(blue.yaw).toBe(0);
    }
  });

  it('evaluateHeliIntroPose 4 faz, YXZ rijit gövde kilidi, kızak/taban 0 kesişme, kapı/ışık ve 18.5 sn banked climb exfil hesaplar', () => {
    // 1. t=0 (approach): YXZ rijit gövde kilidi, kapı kapalı, ışık amber
    const r0 = evaluateHeliIntroPose('red', 0, 0);
    const b0 = evaluateHeliIntroPose('blue', 0, 0);
    expect(r0.phase).toBe('approach');
    expect(r0.player.phase).toBe('approach');
    expect(r0.helicopter.x).toBeCloseTo(-66, 5);
    expect(b0.helicopter.x).toBeCloseTo(66, 5);
    expect(r0.helicopter.y).toBeCloseTo(24.0, 5);
    expect(b0.helicopter.y).toBeCloseTo(24.0, 5);
    expect(r0.helicopter.z).toBeCloseTo(-b0.helicopter.z, 5);
    expect(r0.helicopter.yaw).toBeCloseTo(-Math.PI / 2, 5);
    expect(b0.helicopter.yaw).toBeCloseTo(Math.PI / 2, 5);
    expect(r0.helicopter.doorOpen01).toBe(0);
    expect(r0.helicopter.jumpLightState).toBe('amber');
    expect(r0.helicopter.ropeProgress01).toBe(0);
    expect(r0.helicopter.ropeLengthMeters).toBe(0);
    expect(r0.helicopter.visible).toBe(true);
    expect(r0.player.stepOutProgress01).toBe(0);
    expect(r0.player.descentProgress01).toBe(0);
    expect(r0.player.ropeGripActive).toBe(false);
    expect(r0.player.landingImpact01).toBe(0);

    // Flare anında (t=3.2 sn) tüm 8 slot YXZ dönüşümüne tam kilitli, kapı açılıyor, ışık henüz amber
    for (let slotIdx = 0; slotIdx < 8; slotIdx += 1) {
      const flare = evaluateHeliIntroPose('red', slotIdx, 3.2);
      const { side, zLocal } = getHeliIntroLocalSlotOffset(slotIdx);
      const expected = transformHeliLocalToWorld(
        flare.helicopter.x,
        flare.helicopter.y,
        flare.helicopter.z,
        flare.helicopter.yaw,
        flare.helicopter.pitch,
        flare.helicopter.roll,
        side * PORT_HELI_INTRO_CONFIG.playerCabinOffsetX,
        PORT_HELI_INTRO_CONFIG.playerAttachOffsetY,
        zLocal
      );
      expect(flare.player.x).toBeCloseTo(expected.x, 5);
      expect(flare.player.y).toBeCloseTo(expected.y, 5);
      expect(flare.player.z).toBeCloseTo(expected.z, 5);
      expect(flare.helicopter.doorOpen01).toBeGreaterThan(0);
      expect(flare.helicopter.doorOpen01).toBeLessThan(1);
      expect(flare.helicopter.jumpLightState).toBe('amber');
    }

    // t=3.6 sn -> jumpLightState green
    expect(evaluateHeliIntroPose('red', 0, 3.6).helicopter.jumpLightState).toBe(
      'green'
    );

    // 2a. t=4.2 (rope_deploy)
    const rRope = evaluateHeliIntroPose('red', 2, 4.2);
    expect(rRope.phase).toBe('rope_deploy');
    expect(rRope.player.phase).toBe('rope_deploy');
    expect(rRope.helicopter.x).toBe(PORT_HELI_INTRO_CONFIG.redHelipadCenter.x);
    expect(rRope.helicopter.z).toBe(PORT_HELI_INTRO_CONFIG.redHelipadCenter.z);
    expect(rRope.helicopter.doorOpen01).toBe(1);
    expect(rRope.helicopter.jumpLightState).toBe('green');
    expect(rRope.helicopter.ropeProgress01).toBeGreaterThan(0);
    expect(rRope.helicopter.ropeProgress01).toBeLessThan(1);
    expect(rRope.helicopter.ropeLengthMeters).toBeCloseTo(
      (rRope.helicopter.y + PORT_HELI_INTRO_CONFIG.ropeBoomAnchorY) *
        rRope.helicopter.ropeProgress01,
      5
    );

    // 2b. t=5.0 (step_out): kabinden (±1.05) harici boma (±2.35) çıkış
    const rStep = evaluateHeliIntroPose('red', 0, 5.0);
    expect(rStep.phase).toBe('step_out');
    expect(rStep.player.phase).toBe('step_out');
    expect(rStep.player.stepOutProgress01).toBeGreaterThan(0.5);
    expect(rStep.player.stepOutProgress01).toBeLessThan(1);
    expect(rStep.helicopter.ropeProgress01).toBe(1);

    // Kızak/gövde 0 kesişme garantisi: 2.35 - 0.35 (halfWidth) = 2.00 m > 1.78 m (en dış kızak)
    expect(
      PORT_HELI_INTRO_CONFIG.playerRopeOffsetX - PLAYER_PHYSICS.halfWidth
    ).toBeGreaterThan(1.78);

    // 3. t=8.5 (descending): harici bomda halat tutuşu aktif, iniş ortası
    const rDesc = evaluateHeliIntroPose('red', 3, 8.5);
    expect(rDesc.phase).toBe('descending');
    expect(rDesc.player.phase).toBe('descending');
    expect(rDesc.helicopter.ropeProgress01).toBe(1);
    expect(rDesc.player.stepOutProgress01).toBe(1);
    expect(rDesc.player.ropeGripActive).toBe(true);
    expect(rDesc.player.y).toBeGreaterThan(0);
    expect(rDesc.player.y).toBeLessThan(12.8);
    expect(rDesc.player.descentProgress01).toBeGreaterThan(0.35);
    expect(rDesc.player.descentProgress01).toBeLessThan(0.65);

    // Slot 0 tLand = 5.60 + 5.45 = 11.05 sn -> 11.25 sn'de landingImpact01 > 0
    const rImpact = evaluateHeliIntroPose('red', 0, 11.25);
    expect(rImpact.player.y).toBe(0);
    expect(rImpact.player.landingImpact01).toBeGreaterThan(0.5);
    expect(rImpact.player.ropeGripActive).toBe(false);

    // 4. t=12.1 (touchdown): herkes yerde, halat toplanıyor, helikopter banked climb'a başladı
    const rTouch = evaluateHeliIntroPose('red', 3, 12.1);
    expect(rTouch.phase).toBe('touchdown');
    expect(rTouch.player.phase).toBe('touchdown');
    expect(rTouch.player.x).toBe(PORT_HELI_DROP_SLOTS.red[3].x);
    expect(rTouch.player.y).toBe(0);
    expect(rTouch.player.z).toBe(PORT_HELI_DROP_SLOTS.red[3].z);
    expect(rTouch.player.descentProgress01).toBe(1);
    expect(rTouch.player.ropeGripActive).toBe(false);
    expect(rTouch.helicopter.ropeProgress01).toBeGreaterThan(0);
    expect(rTouch.helicopter.ropeProgress01).toBeLessThan(1);
    expect(rTouch.helicopter.visible).toBe(true);

    // 5. t=12.5 (done — kontrol açılır, helikopter uzaklaşmaya devam eder)
    const rDone = evaluateHeliIntroPose('red', 3, 12.5);
    expect(rDone.phase).toBe('done');
    expect(rDone.player.phase).toBe('done');
    expect(rDone.player.y).toBe(0);
    expect(rDone.helicopter.ropeProgress01).toBe(0);
    expect(rDone.helicopter.ropeLengthMeters).toBe(0);
    expect(rDone.helicopter.visible).toBe(true);
    expect(rDone.helicopter.x).toBeGreaterThan(0);
    expect(rDone.helicopter.y).toBeGreaterThan(PORT_HELI_INTRO_CONFIG.hoverAltitudeY);

    // 6. t=18.6 (exfilEndSec 18.5 sonrası helikopter görünmez)
    const rGone = evaluateHeliIntroPose('red', 0, 18.6);
    const bGone = evaluateHeliIntroPose('blue', 0, 18.6);
    expect(rGone.phase).toBe('done');
    expect(rGone.helicopter.visible).toBe(false);
    expect(bGone.helicopter.visible).toBe(false);
    expect(rGone.helicopter.x).toBeCloseTo(92, 5);
    expect(bGone.helicopter.x).toBeCloseTo(-92, 5);
    expect(rGone.helicopter.y).toBeCloseTo(42.0, 5);
    expect(rGone.helicopter.downwashIntensity).toBe(0);
  });

  it('MatchEngine intro sırasında süre, bot ve aksiyonları kilitler, yaw/pitch bakışına izin verir ve 12.5 sn sonunda herkesi aynı tickte çatışmaya başlatır', () => {
    let shotCount = 0;
    const engine = new MatchEngine({
      mapId: 'abandoned_port',
      format: '4v4',
      endCondition: 'time_600',
      nowMs: 100_000,
      players: [
        { id: 'h_red', nickname: 'Kaptan', team: 'red', weaponId: 'rifle' },
        { id: 'b_red', nickname: 'Kaya', team: 'red', weaponId: 'smg', isBot: true },
        { id: 'h_blue', nickname: 'Kartal', team: 'blue', weaponId: 'rifle' },
        { id: 'b_blue', nickname: 'Mert', team: 'blue', weaponId: 'shotgun', isBot: true },
      ],
      hooks: {
        onShot: () => {
          shotCount += 1;
        },
      },
    });

    expect(engine.isIntroActive()).toBe(true);
    const initialSnap = engine.getSnapshot(100_000);
    expect(initialSnap.introTotalMs).toBe(12_500);
    expect(initialSnap.introRemainingMs).toBe(12_500);
    expect(initialSnap.remainingSeconds).toBe(600);
    expect(initialSnap.elapsedSeconds).toBe(0);

    // Aksiyon kilitleri
    expect(
      engine.handleShoot(
        'h_red',
        { seq: 1, clientTimeMs: 100_000, yaw: 0, pitch: 0 },
        100_000
      )
    ).toBe(false);
    expect(
      engine.handleMelee(
        'h_red',
        { seq: 1, clientTimeMs: 100_000, yaw: 0, pitch: 0 },
        100_000
      )
    ).toBe(false);
    expect(
      engine.handleThrowGrenade(
        'h_red',
        { seq: 1, clientTimeMs: 100_000, yaw: 0, pitch: 0 },
        100_000
      )
    ).toBe(false);

    const healRes = engine.handleHeal('h_red', 100_000);
    expect(healRes.ok).toBe(false);
    if (!healRes.ok) {
      expect(healRes.error.code).toBe('INVALID_STATE');
      expect(healRes.error.message).toBe(
        'Helikopter inişi tamamlanmadan aksiyon alınamaz.'
      );
    }

    const reloadRes = engine.handleReload('h_red', 100_000);
    expect(reloadRes.ok).toBe(false);
    if (!reloadRes.ok) {
      expect(reloadRes.error.code).toBe('INVALID_STATE');
      expect(reloadRes.error.message).toBe(
        'Helikopter inişi tamamlanmadan aksiyon alınamaz.'
      );
    }

    const slotRes = engine.switchSlot('h_red', 'knife', 100_000);
    expect(slotRes.ok).toBe(false);
    if (!slotRes.ok) {
      expect(slotRes.error.code).toBe('INVALID_STATE');
      expect(slotRes.error.message).toBe(
        'Helikopter inişi tamamlanmadan aksiyon alınamaz.'
      );
    }

    // İniş sırasında hareket yoksayılır ama yaw/pitch ve lastProcessedSeq güncellenir
    expect(
      engine.enqueueInput('h_red', {
        seq: 7,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 1,
        sprint: false,
        crouch: true,
        jump: true,
        ads: true,
        yaw: 1.23,
        pitch: -0.45,
      })
    ).toBe(true);

    // 5.0 sn ilerlet (300 tick)
    let now = 100_000;
    for (let i = 0; i < 300; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    expect(engine.isIntroActive()).toBe(true);
    expect(shotCount).toBe(0);
    const midSnap = engine.getSnapshot(now);
    expect(midSnap.introRemainingMs).toBe(7_500);
    expect(midSnap.remainingSeconds).toBe(600);
    expect(midSnap.elapsedSeconds).toBe(0);

    const midRed = midSnap.players.find((p) => p.id === 'h_red')!;
    const expectedMidPose = evaluateHeliIntroPose('red', 0, 5.0);
    expect(midRed.yaw).toBeCloseTo(1.23, 2);
    expect(midRed.pitch).toBeCloseTo(-0.45, 2);
    expect(midRed.lastProcessedSeq).toBe(7);
    expect(midRed.x).toBeCloseTo(expectedMidPose.player.x, 2);
    expect(midRed.y).toBeCloseTo(expectedMidPose.player.y, 2);
    expect(midRed.z).toBeCloseTo(expectedMidPose.player.z, 2);
    expect(midRed.isCrouching).toBe(false);
    expect(midRed.isAds).toBe(false);
    expect(midRed.isGrounded).toBe(false);
    expect(midRed.spawnProtected).toBe(true);
    expect(midRed.spawnProtectionRemainingMs).toBe(
      PLAYER_PHYSICS.spawnProtectionSeconds * 1000
    );

    // İniş ortasında addPlayer ve replacePlayer benzersiz introSlotIndex ile mevcut irtifadan katılır
    expect(
      engine.addPlayer({
        id: 'late_intro_red',
        nickname: 'Destek',
        team: 'red',
        weaponId: 'smg',
      })
    ).toBe(true);
    const lateIntroState = engine.getPlayerState('late_intro_red')!;
    expect(lateIntroState.introSlotIndex).toBe(2);
    const expectedLatePose = evaluateHeliIntroPose('red', 2, 5.0);
    expect(lateIntroState.y).toBeCloseTo(expectedLatePose.player.y, 2);

    expect(
      engine.replacePlayer('b_blue', {
        id: 'human_rep_blue',
        nickname: 'YedekMavi',
        team: 'blue',
        weaponId: 'rifle',
      })
    ).toBe(true);
    const repState = engine.getPlayerState('human_rep_blue')!;
    expect(repState.introSlotIndex).toBe(1);
    const expectedRepPose = evaluateHeliIntroPose('blue', 1, 5.0);
    expect(repState.y).toBeCloseTo(expectedRepPose.player.y, 2);

    // Kalan 7.5 sn (450 tick) -> tam 12.5 sn sonunda herkes aynı tickte zemine oturur
    for (let i = 0; i < 450; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    expect(engine.isIntroActive()).toBe(false);
    const endIntroSnap = engine.getSnapshot(now);
    expect(endIntroSnap.introRemainingMs).toBe(0);
    expect(endIntroSnap.elapsedSeconds).toBe(0);
    expect(endIntroSnap.remainingSeconds).toBe(600);

    for (const p of endIntroSnap.players) {
      const slot = PORT_HELI_DROP_SLOTS[p.team][p.introSlotIndex!];
      expect(p.x).toBeCloseTo(slot.x, 3);
      expect(p.y).toBe(0);
      expect(p.z).toBeCloseTo(slot.z, 3);
      expect(p.vx).toBe(0);
      expect(p.vy).toBe(0);
      expect(p.vz).toBe(0);
      expect(p.isGrounded).toBe(true);
      expect(p.spawnProtected).toBe(true);
      expect(p.spawnProtectionRemainingMs).toBe(
        PLAYER_PHYSICS.spawnProtectionSeconds * 1000
      );
    }

    // İniş sonrası ilk tickte maç süresi akar, aksiyonlar açılır ve sonradan gelen oyuncu normal zemin spawn'a doğar
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const liveSnap = engine.getSnapshot(now);
    expect(liveSnap.elapsedSeconds).toBeGreaterThan(0);
    expect(liveSnap.remainingSeconds!).toBeLessThan(600);
    expect(engine.switchSlot('h_red', 'knife', now).ok).toBe(true);
    expect(engine.switchSlot('h_red', 'primary', now).ok).toBe(true);
    expect(
      engine.handleShoot(
        'h_red',
        { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 },
        now
      )
    ).toBe(true);
    expect(shotCount).toBeGreaterThanOrEqual(1);

    expect(
      engine.addPlayer({
        id: 'post_intro_blue',
        nickname: 'SonraGelen',
        team: 'blue',
        weaponId: 'rifle',
      })
    ).toBe(true);
    const postIntroPlayer = engine.getPlayerState('post_intro_blue')!;
    expect(postIntroPlayer.introSlotIndex).toBeUndefined();
    expect(postIntroPlayer.y).toBe(0);
    expect(postIntroPlayer.isGrounded).toBe(true);
    expect(
      PORT_SPAWN_POINTS.some(
        (sp) =>
          sp.team === 'blue' &&
          Math.abs(sp.x - postIntroPlayer.x) < 1e-3 &&
          Math.abs(sp.z - postIntroPlayer.z) < 1e-3
      )
    ).toBe(true);

    // AVM sıfır regresyon: intro hiç aktif olmaz
    const avmEngine = new MatchEngine({
      mapId: 'avm_food_court',
      format: '1v1',
      endCondition: 'kills_25',
      nowMs: 200_000,
      players: [
        { id: 'avm_r', nickname: 'AvmRed', team: 'red', weaponId: 'rifle' },
        { id: 'avm_b', nickname: 'AvmBlue', team: 'blue', weaponId: 'rifle' },
      ],
    });
    expect(avmEngine.isIntroActive()).toBe(false);
    const avmSnap = avmEngine.getSnapshot(200_000);
    expect(avmSnap.introTotalMs).toBe(0);
    expect(avmSnap.introRemainingMs).toBe(0);
    for (const p of avmSnap.players) {
      expect(p.introSlotIndex).toBeUndefined();
    }
  });
});
