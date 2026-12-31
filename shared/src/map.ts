import {
  AVM_MATCH_FORMATS,
  DEFAULT_MAP_ID,
  LARGE_MAP_MATCH_FORMATS,
  MAP_BOUNDS,
  MAP_IDS,
  PLAYER_PHYSICS,
} from './constants.js';
import {
  DESERT_FUTURE_OBJECTIVES,
  DESERT_MAP_BOUNDS,
  DESERT_MAP_COLLIDERS,
  DESERT_PATROL_WAYPOINTS,
  DESERT_SMOOTH_RAMPS,
  DESERT_SPAWN_POINTS,
  DESERT_SPAWN_ZONES,
} from './maps/desertMap.js';
import {
  PORT_FUTURE_OBJECTIVES,
  PORT_MAP_BOUNDS,
  PORT_MAP_COLLIDERS,
  PORT_PATROL_WAYPOINTS,
  PORT_SPAWN_POINTS,
} from './maps/portMap.js';
import {
  SNOW_BASE_FUTURE_OBJECTIVES,
  SNOW_BASE_MAP_BOUNDS,
  SNOW_BASE_MAP_COLLIDERS,
  SNOW_BASE_PATROL_WAYPOINTS,
  SNOW_BASE_SMOOTH_RAMPS,
  SNOW_BASE_SPAWN_POINTS,
  SNOW_BASE_SPAWN_ZONES,
} from './maps/snowBaseMap.js';
import type {
  MapCollider,
  MapDefinition,
  MapFutureObjectives,
  MapId,
  MapPatrolWaypoint,
  MatchFormat,
  PoligonSpawn,
  PoligonTarget,
  SpawnPoint,
  TeamId,
} from './types.js';

/**
 * Tek Katlı Kapalı AVM Haritası — 58 çakışmasız, Z-simetrik AABB çarpışma ve sahne kutusu.
 * Kaynak: design/AVM_MAP_SPEC.md §5
 */
export const AVM_MAP_COLLIDERS: readonly MapCollider[] = [
  // === Dış Kabuk (6) ===
  { id: 'shell_floor', zone: 'shell', category: 'floor', material: 'mall_floor_tile', minX: -18.5, maxX: 18.5, minY: -0.5, maxY: 0.0, minZ: -26.5, maxZ: 26.5 },
  { id: 'shell_ceiling', zone: 'shell', category: 'ceiling', material: 'mall_ceiling_grid', minX: -18.5, maxX: 18.5, minY: 6.0, maxY: 6.5, minZ: -26.5, maxZ: 26.5 },
  { id: 'shell_wall_w', zone: 'shell', category: 'wall', material: 'mall_wall_base', minX: -18.5, maxX: -18.0, minY: 0.0, maxY: 6.0, minZ: -26.0, maxZ: 26.0 },
  { id: 'shell_wall_e', zone: 'shell', category: 'wall', material: 'mall_wall_base', minX: 18.0, maxX: 18.5, minY: 0.0, maxY: 6.0, minZ: -26.0, maxZ: 26.0 },
  { id: 'shell_wall_n', zone: 'shell', category: 'wall', material: 'spawn_wall_red', minX: -18.5, maxX: 18.5, minY: 0.0, maxY: 6.0, minZ: -26.5, maxZ: -26.0 },
  { id: 'shell_wall_s', zone: 'shell', category: 'wall', material: 'spawn_wall_blue', minX: -18.5, maxX: 18.5, minY: 0.0, maxY: 6.0, minZ: 26.0, maxZ: 26.5 },

  // === Spawn Odası Kalkan Duvarları (8) ===
  { id: 'spawn_wall_fw_n', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: -18.0, maxX: -15.6, minY: 0.0, maxY: 6.0, minZ: -19.5, maxZ: -18.5 },
  { id: 'spawn_wall_fw_s', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: -18.0, maxX: -15.6, minY: 0.0, maxY: 6.0, minZ: 18.5, maxZ: 19.5 },
  { id: 'spawn_wall_mw_n', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: -12.0, maxX: -1.8, minY: 0.0, maxY: 6.0, minZ: -19.5, maxZ: -18.5 },
  { id: 'spawn_wall_mw_s', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: -12.0, maxX: -1.8, minY: 0.0, maxY: 6.0, minZ: 18.5, maxZ: 19.5 },
  { id: 'spawn_wall_me_n', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: 1.8, maxX: 12.0, minY: 0.0, maxY: 6.0, minZ: -19.5, maxZ: -18.5 },
  { id: 'spawn_wall_me_s', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: 1.8, maxX: 12.0, minY: 0.0, maxY: 6.0, minZ: 18.5, maxZ: 19.5 },
  { id: 'spawn_wall_fe_n', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: 15.6, maxX: 18.0, minY: 0.0, maxY: 6.0, minZ: -19.5, maxZ: -18.5 },
  { id: 'spawn_wall_fe_s', zone: 'spawn', category: 'wall', material: 'mall_wall_base', minX: 15.6, maxX: 18.0, minY: 0.0, maxY: 6.0, minZ: 18.5, maxZ: 19.5 },

  // === Anti-LOS Çıkış Paravanları ve Giriş Sütunları (6) ===
  { id: 'spawn_baffle_mid_n', zone: 'atrium', category: 'wall', material: 'mall_wall_base', minX: -3.6, maxX: 3.6, minY: 0.0, maxY: 3.4, minZ: -16.4, maxZ: -15.6 },
  { id: 'spawn_baffle_mid_s', zone: 'atrium', category: 'wall', material: 'mall_wall_base', minX: -3.6, maxX: 3.6, minY: 0.0, maxY: 3.4, minZ: 15.6, maxZ: 16.4 },
  { id: 'west_entry_kiosk_n', zone: 'shops', category: 'pillar', material: 'shop_facade_teal', minX: -15.0, maxX: -12.6, minY: 0.0, maxY: 3.2, minZ: -14.8, maxZ: -13.8 },
  { id: 'west_entry_kiosk_s', zone: 'shops', category: 'pillar', material: 'shop_facade_teal', minX: -15.0, maxX: -12.6, minY: 0.0, maxY: 3.2, minZ: 13.8, maxZ: 14.8 },
  { id: 'east_entry_pillar_n', zone: 'food', category: 'pillar', material: 'mall_column', minX: 12.6, maxX: 15.0, minY: 0.0, maxY: 6.0, minZ: -14.8, maxZ: -13.8 },
  { id: 'east_entry_pillar_s', zone: 'food', category: 'pillar', material: 'mall_column', minX: 12.6, maxX: 15.0, minY: 0.0, maxY: 6.0, minZ: 13.8, maxZ: 14.8 },

  // === Batı-Orta Bölme Duvarları ve Vitrin Tezgahları (6) ===
  { id: 'div_w_outer_n', zone: 'shops', category: 'wall', material: 'shop_facade_teal', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 6.0, minZ: -12.5, maxZ: -9.0 },
  { id: 'div_w_outer_s', zone: 'shops', category: 'wall', material: 'shop_facade_teal', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 6.0, minZ: 9.0, maxZ: 12.5 },
  { id: 'div_w_counter_n', zone: 'shops', category: 'cover_med', material: 'cover_counter_tile', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 0.88, minZ: -9.0, maxZ: -6.0 },
  { id: 'div_w_counter_s', zone: 'shops', category: 'cover_med', material: 'cover_counter_tile', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 0.88, minZ: 6.0, maxZ: 9.0 },
  { id: 'div_w_inner_n', zone: 'shops', category: 'wall', material: 'shop_facade_coral', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 6.0, minZ: -6.0, maxZ: -3.5 },
  { id: 'div_w_inner_s', zone: 'shops', category: 'wall', material: 'shop_facade_coral', minX: -8.5, maxX: -7.5, minY: 0.0, maxY: 6.0, minZ: 3.5, maxZ: 6.0 },

  // === Doğu-Orta Bölme Duvarları ve Servis Barları (6) ===
  { id: 'div_e_outer_n', zone: 'food', category: 'wall', material: 'food_facade_warm', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 6.0, minZ: -12.5, maxZ: -9.5 },
  { id: 'div_e_outer_s', zone: 'food', category: 'wall', material: 'food_facade_warm', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 6.0, minZ: 9.5, maxZ: 12.5 },
  { id: 'div_e_counter_n', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 0.88, minZ: -9.5, maxZ: -5.5 },
  { id: 'div_e_counter_s', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 0.88, minZ: 5.5, maxZ: 9.5 },
  { id: 'div_e_inner_n', zone: 'food', category: 'pillar', material: 'mall_column', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 6.0, minZ: -5.5, maxZ: -3.5 },
  { id: 'div_e_inner_s', zone: 'food', category: 'pillar', material: 'mall_column', minX: 7.5, maxX: 8.5, minY: 0.0, maxY: 6.0, minZ: 3.5, maxZ: 5.5 },

  // === Orta Meydan / Atrium (8) ===
  { id: 'atrium_fountain_base', zone: 'atrium', category: 'cover_med', material: 'fountain_stone', minX: -2.2, maxX: 2.2, minY: 0.0, maxY: 0.88, minZ: -2.2, maxZ: 2.2 },
  { id: 'atrium_fountain_spire', zone: 'atrium', category: 'pillar', material: 'fountain_water', minX: -0.9, maxX: 0.9, minY: 0.88, maxY: 1.72, minZ: -0.9, maxZ: 0.9 },
  { id: 'atrium_bench_w_n', zone: 'atrium', category: 'cover_low', material: 'cover_wood_bench', minX: -5.2, maxX: -3.2, minY: 0.0, maxY: 0.78, minZ: -9.5, maxZ: -8.5 },
  { id: 'atrium_bench_w_s', zone: 'atrium', category: 'cover_low', material: 'cover_wood_bench', minX: -5.2, maxX: -3.2, minY: 0.0, maxY: 0.78, minZ: 8.5, maxZ: 9.5 },
  { id: 'atrium_bench_e_n', zone: 'atrium', category: 'cover_low', material: 'cover_wood_bench', minX: 3.2, maxX: 5.2, minY: 0.0, maxY: 0.78, minZ: -9.5, maxZ: -8.5 },
  { id: 'atrium_bench_e_s', zone: 'atrium', category: 'cover_low', material: 'cover_wood_bench', minX: 3.2, maxX: 5.2, minY: 0.0, maxY: 0.78, minZ: 8.5, maxZ: 9.5 },
  { id: 'atrium_planter_c_n', zone: 'atrium', category: 'cover_med', material: 'cover_planter_green', minX: -1.6, maxX: 1.6, minY: 0.0, maxY: 0.88, minZ: -6.8, maxZ: -5.8 },
  { id: 'atrium_planter_c_s', zone: 'atrium', category: 'cover_med', material: 'cover_planter_green', minX: -1.6, maxX: 1.6, minY: 0.0, maxY: 0.88, minZ: 5.8, maxZ: 6.8 },

  // === Mağaza Koridoru — Batı (8) ===
  { id: 'shop_vitrine_wall_n', zone: 'shops', category: 'wall', material: 'shop_facade_teal', minX: -18.0, maxX: -16.2, minY: 0.0, maxY: 3.2, minZ: -11.0, maxZ: -8.0 },
  { id: 'shop_vitrine_wall_s', zone: 'shops', category: 'wall', material: 'shop_facade_teal', minX: -18.0, maxX: -16.2, minY: 0.0, maxY: 3.2, minZ: 8.0, maxZ: 11.0 },
  { id: 'shop_center_booth', zone: 'shops', category: 'wall', material: 'shop_facade_coral', minX: -18.0, maxX: -15.6, minY: 0.0, maxY: 3.2, minZ: -2.0, maxZ: 2.0 },
  { id: 'shop_mid_island', zone: 'shops', category: 'cover_med', material: 'cover_counter_tile', minX: -13.2, maxX: -11.2, minY: 0.0, maxY: 0.88, minZ: -1.5, maxZ: 1.5 },
  { id: 'shop_table_low_n', zone: 'shops', category: 'cover_low', material: 'cover_wood_bench', minX: -13.6, maxX: -11.2, minY: 0.0, maxY: 0.78, minZ: -8.4, maxZ: -7.4 },
  { id: 'shop_table_low_s', zone: 'shops', category: 'cover_low', material: 'cover_wood_bench', minX: -13.6, maxX: -11.2, minY: 0.0, maxY: 0.78, minZ: 7.4, maxZ: 8.4 },
  { id: 'shop_pillar_mid_n', zone: 'shops', category: 'pillar', material: 'shop_facade_coral', minX: -15.8, maxX: -14.4, minY: 0.0, maxY: 3.2, minZ: -5.2, maxZ: -4.0 },
  { id: 'shop_pillar_mid_s', zone: 'shops', category: 'pillar', material: 'shop_facade_coral', minX: -15.8, maxX: -14.4, minY: 0.0, maxY: 3.2, minZ: 4.0, maxZ: 5.2 },

  // === Yemek / Kolon Koridoru — Doğu (10) ===
  { id: 'food_center_stall', zone: 'food', category: 'wall', material: 'food_facade_warm', minX: 16.4, maxX: 18.0, minY: 0.0, maxY: 3.2, minZ: -2.2, maxZ: 2.2 },
  { id: 'food_side_stall_n', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 16.4, maxX: 18.0, minY: 0.0, maxY: 0.88, minZ: -11.0, maxZ: -7.0 },
  { id: 'food_side_stall_s', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 16.4, maxX: 18.0, minY: 0.0, maxY: 0.88, minZ: 7.0, maxZ: 11.0 },
  { id: 'food_col_mid_n', zone: 'food', category: 'pillar', material: 'mall_column', minX: 12.6, maxX: 13.8, minY: 0.0, maxY: 6.0, minZ: -8.0, maxZ: -6.8 },
  { id: 'food_col_mid_s', zone: 'food', category: 'pillar', material: 'mall_column', minX: 12.6, maxX: 13.8, minY: 0.0, maxY: 6.0, minZ: 6.8, maxZ: 8.0 },
  { id: 'food_col_center', zone: 'food', category: 'pillar', material: 'mall_column', minX: 12.6, maxX: 13.8, minY: 0.0, maxY: 6.0, minZ: -0.6, maxZ: 0.6 },
  { id: 'food_col_bench_n', zone: 'food', category: 'cover_low', material: 'cover_wood_bench', minX: 11.0, maxX: 12.6, minY: 0.0, maxY: 0.78, minZ: -7.9, maxZ: -6.9 },
  { id: 'food_col_bench_s', zone: 'food', category: 'cover_low', material: 'cover_wood_bench', minX: 11.0, maxX: 12.6, minY: 0.0, maxY: 0.78, minZ: 6.9, maxZ: 7.9 },
  { id: 'food_divider_mid_n', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 10.6, maxX: 12.4, minY: 0.0, maxY: 0.88, minZ: -4.2, maxZ: -3.2 },
  { id: 'food_divider_mid_s', zone: 'food', category: 'cover_med', material: 'cover_counter_tile', minX: 10.6, maxX: 12.4, minY: 0.0, maxY: 0.88, minZ: 3.2, maxZ: 4.2 },
] as const;

/**
 * 8 Takım Doğuş Noktası (4 Kırmızı Kuzey, 4 Mavi Güney — 4v4 tam simetrik, 0 LOS).
 * Kaynak: design/AVM_MAP_SPEC.md §6
 */
export const SPAWN_POINTS: readonly SpawnPoint[] = [
  { id: 'red_1', team: 'red', x: -9.2, y: 0.0, z: -21.2, yaw: Math.PI },
  { id: 'red_2', team: 'red', x: -3.0, y: 0.0, z: -24.0, yaw: Math.PI },
  { id: 'red_3', team: 'red', x: 3.0, y: 0.0, z: -24.0, yaw: Math.PI },
  { id: 'red_4', team: 'red', x: 9.2, y: 0.0, z: -21.2, yaw: Math.PI },
  { id: 'blue_1', team: 'blue', x: -9.2, y: 0.0, z: 21.2, yaw: 0.0 },
  { id: 'blue_2', team: 'blue', x: -3.0, y: 0.0, z: 24.0, yaw: 0.0 },
  { id: 'blue_3', team: 'blue', x: 3.0, y: 0.0, z: 24.0, yaw: 0.0 },
  { id: 'blue_4', team: 'blue', x: 9.2, y: 0.0, z: 21.2, yaw: 0.0 },
] as const;

/**
 * Poligon Tek Kişilik Başlangıç Noktası.
 * Kaynak: design/AVM_MAP_SPEC.md §7
 */
export const POLIGON_SPAWN: Readonly<PoligonSpawn> = {
  x: 0.0,
  y: 0.0,
  z: -13.5,
  yaw: Math.PI,
} as const;

const makeCtfSpawnPool = (
  red: readonly (readonly [number, number])[],
  blue: readonly (readonly [number, number])[],
  redYaw: number = Math.PI,
  blueYaw: number = 0
): Readonly<Record<TeamId, readonly SpawnPoint[]>> => ({
  red: red.map(([x, z], i) => ({
    id: `ctf_red_${i + 1}`,
    team: 'red' as const,
    x,
    y: 0,
    z,
    yaw: redYaw,
  })),
  blue: blue.map(([x, z], i) => ({
    id: `ctf_blue_${i + 1}`,
    team: 'blue' as const,
    x,
    y: 0,
    z,
    yaw: blueYaw,
  })),
});

const AVM_CTF_RED: readonly (readonly [number, number])[] = [
  [-16.8, -16.8],
  [-13.6, -16.6],
  [-10.4, -16.6],
  [-10.2, -12.0],
  [10.4, -16.6],
  [13.6, -16.6],
  [16.8, -16.8],
  [10.2, -12.0],
];
const AVM_CTF_SPAWNS = makeCtfSpawnPool(
  AVM_CTF_RED,
  AVM_CTF_RED.map(([x, z]) => [x, -z] as const),
  Math.PI,
  0
);

const PORT_CTF_RED: readonly (readonly [number, number])[] = [
  [-43.0, -43.2],
  [-28.0, -39.5],
  [-15.0, -43.2],
  [-5.5, -39.5],
  [5.5, -39.5],
  [15.0, -43.2],
  [28.0, -39.5],
  [43.0, -43.2],
];
const PORT_CTF_SPAWNS = makeCtfSpawnPool(
  PORT_CTF_RED,
  PORT_CTF_RED.map(([x, z]) => [x, -z] as const),
  Math.PI,
  0
);

const DESERT_CTF_RED: readonly (readonly [number, number])[] = [
  [-49.5, -39.0],
  [-43.0, -39.0],
  [-35.5, -39.0],
  [-49.5, -33.5],
  [-27.5, -37.5],
  [-20.5, -61.0],
  [-20.5, -53.0],
  [-14.5, -49.5],
];
const DESERT_CTF_SPAWNS = makeCtfSpawnPool(
  DESERT_CTF_RED,
  DESERT_CTF_RED.map(([x, z]) => [-x, -z] as const),
  -2.356,
  0.785
);

const SNOW_CTF_RED: readonly (readonly [number, number])[] = [
  [-49.5, -39.0],
  [-43.0, -39.0],
  [-35.5, -39.0],
  [-49.5, -34.5],
  [-27.5, -37.5],
  [-20.5, -61.0],
  [-20.5, -53.0],
  [-14.5, -49.5],
];
const SNOW_CTF_SPAWNS = makeCtfSpawnPool(
  SNOW_CTF_RED,
  SNOW_CTF_RED.map(([x, z]) => [-x, -z] as const),
  -2.356,
  0.785
);

/**
 * Poligon 12 Sabit 100 HP Hedef Mankeni.
 * Kaynak: design/AVM_MAP_SPEC.md §7
 */
export const POLIGON_TARGETS: readonly PoligonTarget[] = [
  { id: 'pt_atrium_close_l', zone: 'atrium', x: -3.0, y: 0.0, z: -7.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_close_r', zone: 'atrium', x: 3.0, y: 0.0, z: -7.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_cover_c', zone: 'atrium', x: 0.0, y: 0.0, z: -4.8, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_mid_l', zone: 'atrium', x: -4.5, y: 0.0, z: -1.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_mid_r', zone: 'atrium', x: 4.5, y: 0.0, z: -1.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_far_l', zone: 'atrium', x: -3.8, y: 0.0, z: 7.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_atrium_far_r', zone: 'atrium', x: 3.8, y: 0.0, z: 7.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_west_close', zone: 'shops', x: -11.0, y: 0.0, z: -10.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_west_cover', zone: 'shops', x: -12.4, y: 0.0, z: -6.2, stance: 'crouching', height: PLAYER_PHYSICS.crouchingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_west_mid', zone: 'shops', x: -10.0, y: 0.0, z: 3.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_east_mid', zone: 'food', x: 10.0, y: 0.0, z: -9.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
  { id: 'pt_east_long', zone: 'food', x: 9.8, y: 0.0, z: 11.5, stance: 'standing', height: PLAYER_PHYSICS.standingHeight, maxHp: PLAYER_PHYSICS.maxHp },
] as const;

/**
 * AVM FOOD COURT — 32 Z-simetrik 2D bot devriye noktası (3 koridor + kuzey/güney bağlantıları).
 */
export const AVM_PATROL_WAYPOINTS: readonly MapPatrolWaypoint[] = [
  // Batı Mağaza Koridoru
  { id: 'west_n_entry', lane: 'west', x: -14.2, y: 0.0, z: -16.8 },
  { id: 'west_n_inner', lane: 'west', x: -10.0, y: 0.0, z: -10.5 },
  { id: 'west_n_outer', lane: 'west', x: -14.8, y: 0.0, z: -7.5 },
  { id: 'west_mid_inner', lane: 'west', x: -9.8, y: 0.0, z: 0.0 },
  { id: 'west_mid_outer', lane: 'west', x: -14.4, y: 0.0, z: 0.0 },
  { id: 'west_s_outer', lane: 'west', x: -14.8, y: 0.0, z: 7.5 },
  { id: 'west_s_inner', lane: 'west', x: -10.0, y: 0.0, z: 10.5 },
  { id: 'west_s_entry', lane: 'west', x: -14.2, y: 0.0, z: 16.8 },

  // Orta Atrium Koridoru
  { id: 'mid_n_west', lane: 'mid', x: -5.2, y: 0.0, z: -14.0 },
  { id: 'mid_n_east', lane: 'mid', x: 5.2, y: 0.0, z: -14.0 },
  { id: 'mid_n_center', lane: 'mid', x: 0.0, y: 0.0, z: -11.2 },
  { id: 'mid_w_flank_n', lane: 'mid', x: -5.6, y: 0.0, z: -4.8 },
  { id: 'mid_e_flank_n', lane: 'mid', x: 5.6, y: 0.0, z: -4.8 },
  { id: 'mid_w_center', lane: 'mid', x: -4.8, y: 0.0, z: 0.0 },
  { id: 'mid_e_center', lane: 'mid', x: 4.8, y: 0.0, z: 0.0 },
  { id: 'mid_w_flank_s', lane: 'mid', x: -5.6, y: 0.0, z: 4.8 },
  { id: 'mid_e_flank_s', lane: 'mid', x: 5.6, y: 0.0, z: 4.8 },
  { id: 'mid_s_center', lane: 'mid', x: 0.0, y: 0.0, z: 11.2 },
  { id: 'mid_s_west', lane: 'mid', x: -5.2, y: 0.0, z: 14.0 },
  { id: 'mid_s_east', lane: 'mid', x: 5.2, y: 0.0, z: 14.0 },

  // Doğu Yemek Koridoru
  { id: 'east_n_entry', lane: 'east', x: 14.2, y: 0.0, z: -16.8 },
  { id: 'east_n_inner', lane: 'east', x: 9.8, y: 0.0, z: -10.5 },
  { id: 'east_n_outer', lane: 'east', x: 15.0, y: 0.0, z: -7.5 },
  { id: 'east_mid_inner', lane: 'east', x: 9.8, y: 0.0, z: 0.0 },
  { id: 'east_mid_outer', lane: 'east', x: 15.0, y: 0.0, z: 0.0 },
  { id: 'east_s_outer', lane: 'east', x: 15.0, y: 0.0, z: 7.5 },
  { id: 'east_s_inner', lane: 'east', x: 9.8, y: 0.0, z: 10.5 },
  { id: 'east_s_entry', lane: 'east', x: 14.2, y: 0.0, z: 16.8 },

  // Kuzey & Güney Bağlantı Yaklaşımları
  { id: 'north_w', lane: 'north', x: -6.5, y: 0.0, z: -21.2 },
  { id: 'north_e', lane: 'north', x: 6.5, y: 0.0, z: -21.2 },
  { id: 'south_w', lane: 'south', x: -6.5, y: 0.0, z: 21.2 },
  { id: 'south_e', lane: 'south', x: 6.5, y: 0.0, z: 21.2 },
] as const;

/**
 * AVM FOOD COURT — Bayrak Taşıma (CTF) hedef koordinatları.
 * Kaynak: design/V1_8_0_CTF_AND_VARIANTS_SPEC.md §3.2
 */
export const AVM_FUTURE_OBJECTIVES: Readonly<MapFutureObjectives> = {
  ctf: {
    flagRed: { id: 'ctf_flag_red', x: 0.0, y: 0.0, z: -22.75, radiusMeters: 2.0 },
    flagBlue: { id: 'ctf_flag_blue', x: 0.0, y: 0.0, z: 22.75, radiusMeters: 2.0 },
    escapeNorth: { id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -17.5, widthMeters: 3.6, lengthMeters: 3.0 },
    escapeSouth: { id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 17.5, widthMeters: 3.6, lengthMeters: 3.0 },
  },
} as const;

/**
 * Çoklu Harita Kayıt Defteri (MapRegistry) — v1.8.0.
 */
export const MAP_REGISTRY: Readonly<Record<MapId, MapDefinition>> = {
  avm_food_court: {
    id: 'avm_food_court',
    name: 'AVM FOOD COURT',
    atmosphere: 'indoor_mall',
    supportedFormats: AVM_MATCH_FORMATS,
    defaultFormat: '2v2',
    defaultEndCondition: 'kills_25',
    bounds: MAP_BOUNDS,
    spawnLines: { redMaxZ: -19.5, blueMinZ: 19.5 },
    radarRangeMeters: 20,
    cameraFarMeters: 120,
    botVisionMultiplier: 1.0,
    colliders: AVM_MAP_COLLIDERS,
    spawnPoints: SPAWN_POINTS,
    ctfSpawnPoints: AVM_CTF_SPAWNS,
    patrolWaypoints: AVM_PATROL_WAYPOINTS,
    futureObjectives: AVM_FUTURE_OBJECTIVES,
  },
  abandoned_port: {
    id: 'abandoned_port',
    name: 'TERK EDİLMİŞ LİMAN',
    atmosphere: 'port_afternoon',
    supportedFormats: LARGE_MAP_MATCH_FORMATS,
    defaultFormat: '6v6',
    defaultEndCondition: 'kills_50',
    bounds: PORT_MAP_BOUNDS,
    spawnLines: { redMaxZ: -45.0, blueMinZ: 45.0 },
    radarRangeMeters: 32,
    cameraFarMeters: 280,
    botVisionMultiplier: 1.45,
    colliders: PORT_MAP_COLLIDERS,
    spawnPoints: PORT_SPAWN_POINTS,
    ctfSpawnPoints: PORT_CTF_SPAWNS,
    patrolWaypoints: PORT_PATROL_WAYPOINTS,
    futureObjectives: PORT_FUTURE_OBJECTIVES,
  },
  desert: {
    id: 'desert',
    name: 'TARİHİ KASABA',
    atmosphere: 'desert_sun',
    supportedFormats: LARGE_MAP_MATCH_FORMATS,
    defaultFormat: '4v4',
    defaultEndCondition: 'kills_50',
    bounds: DESERT_MAP_BOUNDS,
    spawnLines: { redMaxZ: -41.0, blueMinZ: 41.0 },
    spawnZones: DESERT_SPAWN_ZONES,
    radarRangeMeters: 36,
    cameraFarMeters: 320,
    botVisionMultiplier: 1.45,
    colliders: DESERT_MAP_COLLIDERS,
    smoothRamps: DESERT_SMOOTH_RAMPS,
    spawnPoints: DESERT_SPAWN_POINTS,
    ctfSpawnPoints: DESERT_CTF_SPAWNS,
    patrolWaypoints: DESERT_PATROL_WAYPOINTS,
    futureObjectives: DESERT_FUTURE_OBJECTIVES,
  },
  snow_base: {
    id: 'snow_base',
    name: 'KARLI ASKERİ ÜS',
    atmosphere: 'snow_overcast',
    supportedFormats: LARGE_MAP_MATCH_FORMATS,
    defaultFormat: '4v4',
    defaultEndCondition: 'kills_50',
    bounds: SNOW_BASE_MAP_BOUNDS,
    spawnLines: { redMaxZ: -41.0, blueMinZ: 41.0 },
    spawnZones: SNOW_BASE_SPAWN_ZONES,
    radarRangeMeters: 36,
    cameraFarMeters: 320,
    botVisionMultiplier: 1.45,
    colliders: SNOW_BASE_MAP_COLLIDERS,
    smoothRamps: SNOW_BASE_SMOOTH_RAMPS,
    spawnPoints: SNOW_BASE_SPAWN_POINTS,
    ctfSpawnPoints: SNOW_CTF_SPAWNS,
    patrolWaypoints: SNOW_BASE_PATROL_WAYPOINTS,
    futureObjectives: SNOW_BASE_FUTURE_OBJECTIVES,
  },
} as const;

export function isValidMapId(value: unknown): value is MapId {
  return typeof value === 'string' && (MAP_IDS as readonly string[]).includes(value);
}

export function getMapDefinition(mapId: MapId): MapDefinition {
  return isValidMapId(mapId) ? MAP_REGISTRY[mapId] : MAP_REGISTRY[DEFAULT_MAP_ID];
}

export function getSupportedFormatsForMap(mapId: MapId): readonly MatchFormat[] {
  return getMapDefinition(mapId).supportedFormats;
}

export function isMapSupportedMatchFormat(
  mapId: MapId,
  format: MatchFormat
): boolean {
  return getSupportedFormatsForMap(mapId).includes(format);
}
