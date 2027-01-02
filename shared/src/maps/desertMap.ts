import type {
  MapBounds,
  MapCollider,
  MapFutureObjectives,
  MapPatrolWaypoint,
  MapSpawnZoneBox,
  SmoothRampSpec,
  SpawnPoint,
} from '../types.js';

/**
 * TARİHİ KASABA (desert) oynanabilir sınırları: 105.0 m × 130.0 m, Y: [0.0, 16.0] m.
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §1–§2
 */
export const DESERT_MAP_BOUNDS: Readonly<MapBounds> = {
  minX: -52.5,
  maxX: 52.5,
  minY: 0.0,
  maxY: 16.0,
  minZ: -65.0,
  maxZ: 65.0,
} as const;

export const DESERT_SPAWN_ZONES: Readonly<{
  red: MapSpawnZoneBox;
  blue: MapSpawnZoneBox;
}> = {
  red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 },
  blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 },
} as const;

/**
 * TARİHİ KASABA — 6 Pürüzsüz Eğimli Taş Rampa (A Terası ×2 + Mid Short ×4).
 * Fizikte ΔY ≤ 0.25 m / ΔL = 1.0 m ardışık AABB basamaklarıyla, 3D sahnede tek parça eğimli prizmayla çizilir.
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §2.2
 */
export const DESERT_SMOOTH_RAMPS: readonly SmoothRampSpec[] = [
  {
    id: 'desert_ramp_a_n',
    zone: 'site_a',
    material: 'desert_stone_stair',
    minX: -52.5,
    maxX: -47.5,
    minZ: -24.0,
    maxZ: -12.0,
    startY: 0.0,
    endY: 3.0,
    axis: 'z+',
    colliderPrefix: 'a_ramp_n_',
    curbHeight: 0.35,
    curbMaterial: 'desert_sandstone_trim',
  },
  {
    id: 'desert_ramp_a_s',
    zone: 'site_a',
    material: 'desert_stone_stair',
    minX: -52.5,
    maxX: -47.5,
    minZ: 12.0,
    maxZ: 24.0,
    startY: 0.0,
    endY: 3.0,
    axis: 'z-',
    colliderPrefix: 'a_ramp_s_',
    curbHeight: 0.35,
    curbMaterial: 'desert_sandstone_trim',
  },
  {
    id: 'desert_ramp_short_wn',
    zone: 'mid',
    material: 'desert_stone_stair',
    minX: -16.8,
    maxX: -13.6,
    minZ: -21.0,
    maxZ: -9.0,
    startY: 0.0,
    endY: 2.4,
    axis: 'z+',
    colliderPrefix: 'mid_sw_rn_',
    curbHeight: 0.28,
    curbMaterial: 'desert_sandstone_trim',
  },
  {
    id: 'desert_ramp_short_ws',
    zone: 'mid',
    material: 'desert_stone_stair',
    minX: -16.8,
    maxX: -13.6,
    minZ: 9.0,
    maxZ: 21.0,
    startY: 0.0,
    endY: 2.4,
    axis: 'z-',
    colliderPrefix: 'mid_sw_rs_',
    curbHeight: 0.28,
    curbMaterial: 'desert_sandstone_trim',
  },
  {
    id: 'desert_ramp_short_en',
    zone: 'mid',
    material: 'desert_stone_stair',
    minX: 13.6,
    maxX: 16.8,
    minZ: -21.0,
    maxZ: -9.0,
    startY: 0.0,
    endY: 2.4,
    axis: 'z+',
    colliderPrefix: 'mid_se_rn_',
    curbHeight: 0.28,
    curbMaterial: 'desert_sandstone_trim',
  },
  {
    id: 'desert_ramp_short_es',
    zone: 'mid',
    material: 'desert_stone_stair',
    minX: 13.6,
    maxX: 16.8,
    minZ: 9.0,
    maxZ: 21.0,
    startY: 0.0,
    endY: 2.4,
    axis: 'z-',
    colliderPrefix: 'mid_se_rs_',
    curbHeight: 0.28,
    curbMaterial: 'desert_sandstone_trim',
  },
] as const;

function buildRampSteps(
  prefix: string,
  zone: MapCollider['zone'],
  material: MapCollider['material'],
  minX: number,
  maxX: number,
  count: number,
  stepHeight: number,
  startZ: number,
  direction: 1 | -1
): MapCollider[] {
  const steps: MapCollider[] = [];
  for (let i = 1; i <= count; i += 1) {
    const idx = String(i).padStart(2, '0');
    const maxY = Math.round(stepHeight * i * 100) / 100;
    const minZ = direction === 1 ? startZ + (i - 1) : startZ - i;
    const maxZ = direction === 1 ? startZ + i : startZ - (i - 1);
    steps.push({
      id: `${prefix}${idx}`,
      zone,
      category: 'ramp',
      material,
      minX,
      maxX,
      minY: 0.0,
      maxY,
      minZ,
      maxZ,
    });
  }
  return steps;
}

function mirror180(
  box: MapCollider,
  newId: string,
  newMaterial?: MapCollider['material']
): MapCollider {
  return {
    id: newId,
    zone: box.zone,
    category: box.category,
    material: newMaterial ?? box.material,
    minX: -box.maxX,
    maxX: -box.minX,
    minY: box.minY,
    maxY: box.maxY,
    minZ: -box.maxZ,
    maxZ: -box.minZ,
  };
}

function mirrorZ(box: MapCollider, newId: string): MapCollider {
  return {
    id: newId,
    zone: box.zone,
    category: box.category,
    material: box.material,
    minX: box.minX,
    maxX: box.maxX,
    minY: box.minY,
    maxY: box.maxY,
    minZ: -box.maxZ,
    maxZ: -box.minZ,
  };
}

// === B. Çapraz Köşe Üsler & Derin L/S-Kıvrımlı Çıkışlar (15 × 2 = 30, 180° simetrik) ===
const DESERT_RED_BASE_COLLIDERS: readonly MapCollider[] = [
  { id: 'base_banner_n_red', zone: 'spawn', category: 'wall', material: 'desert_spawn_red', minX: -52.5, maxX: -22.5, minY: 0.0, maxY: 5.6, minZ: -65.0, maxZ: -64.4 },
  { id: 'base_banner_w_red', zone: 'spawn', category: 'wall', material: 'desert_spawn_red', minX: -52.5, maxX: -51.9, minY: 0.0, maxY: 5.6, minZ: -64.4, maxZ: -41.0 },
  { id: 'base_s_wall_w_red', zone: 'spawn', category: 'wall', material: 'desert_fortress_wall', minX: -51.9, maxX: -45.2, minY: 0.0, maxY: 5.6, minZ: -42.2, maxZ: -41.0 },
  { id: 'base_s_arch_red', zone: 'spawn', category: 'wall', material: 'desert_arch_stone', minX: -45.2, maxX: -40.8, minY: 3.6, maxY: 5.6, minZ: -42.2, maxZ: -41.0 },
  { id: 'base_s_wall_e_red', zone: 'spawn', category: 'wall', material: 'desert_fortress_wall', minX: -40.8, maxX: -22.5, minY: 0.0, maxY: 5.6, minZ: -42.2, maxZ: -41.0 },
  { id: 'base_e_wall_n_red', zone: 'spawn', category: 'wall', material: 'desert_fortress_wall', minX: -23.7, maxX: -22.5, minY: 0.0, maxY: 5.6, minZ: -64.4, maxZ: -56.2 },
  { id: 'base_e_arch_red', zone: 'spawn', category: 'wall', material: 'desert_arch_stone', minX: -23.7, maxX: -22.5, minY: 3.6, maxY: 5.6, minZ: -56.2, maxZ: -51.8 },
  { id: 'base_e_wall_s_red', zone: 'spawn', category: 'wall', material: 'desert_fortress_wall', minX: -23.7, maxX: -22.5, minY: 0.0, maxY: 5.6, minZ: -51.8, maxZ: -42.2 },
  { id: 'base_l_baffle_s_red', zone: 'spawn', category: 'wall', material: 'desert_sandstone_wall', minX: -47.5, maxX: -36.5, minY: 0.0, maxY: 5.0, minZ: -37.2, maxZ: -36.0 },
  { id: 'base_l_wing_s_red', zone: 'spawn', category: 'wall', material: 'desert_sandstone_wall', minX: -32.5, maxX: -31.3, minY: 0.0, maxY: 4.8, minZ: -41.0, maxZ: -34.2 },
  { id: 'base_s_baffle_e_red', zone: 'spawn', category: 'wall', material: 'desert_sandstone_wall', minX: -18.5, maxX: -17.3, minY: 0.0, maxY: 5.2, minZ: -60.2, maxZ: -44.5 },
  { id: 'base_s_wing_e_red', zone: 'spawn', category: 'wall', material: 'desert_sandstone_wall', minX: -17.3, maxX: -10.5, minY: 0.0, maxY: 4.8, minZ: -45.7, maxZ: -44.5 },
  { id: 'base_corner_tower_red', zone: 'spawn', category: 'pillar', material: 'desert_fortress_wall', minX: -51.9, maxX: -48.5, minY: 0.0, maxY: 7.6, minZ: -64.4, maxZ: -61.0 },
  { id: 'base_crate_sw_red', zone: 'spawn', category: 'cover_med', material: 'desert_wood_crate', minX: -50.8, maxX: -48.8, minY: 0.0, maxY: 1.35, minZ: -44.6, maxZ: -43.0 },
  { id: 'base_crate_ne_red', zone: 'spawn', category: 'cover_med', material: 'desert_wood_crate', minX: -26.4, maxX: -24.6, minY: 0.0, maxY: 1.35, minZ: -63.6, maxZ: -61.6 },
];

const DESERT_BLUE_BASE_COLLIDERS: readonly MapCollider[] =
  DESERT_RED_BASE_COLLIDERS.map((box) =>
    mirror180(
      box,
      box.id.replace(/_red$/, '_blue'),
      box.material === 'desert_spawn_red' ? 'desert_spawn_blue' : undefined
    )
  );

// === C. Kuzey & Güney Bağlantı Koridorları (10 × 2 = 20, 180° simetrik) ===
const DESERT_CONN_N_COLLIDERS: readonly MapCollider[] = [
  { id: 'conn_house_w_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -12.0, maxX: -2.0, minY: 0.0, maxY: 5.2, minZ: -60.5, maxZ: -53.5 },
  { id: 'conn_house_w_roof_n', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: -12.4, maxX: -1.6, minY: 5.2, maxY: 5.8, minZ: -60.9, maxZ: -53.1 },
  { id: 'conn_house_e_n', zone: 'mid', category: 'wall', material: 'desert_timber_wall', minX: 6.0, maxX: 18.0, minY: 0.0, maxY: 5.2, minZ: -59.0, maxZ: -50.0 },
  { id: 'conn_house_e_roof_n', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: 5.6, maxX: 18.4, minY: 5.2, maxY: 5.8, minZ: -59.4, maxZ: -49.6 },
  { id: 'conn_baffle_far_n', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 25.0, maxX: 37.0, minY: 0.0, maxY: 5.0, minZ: -58.2, maxZ: -57.0 },
  { id: 'conn_corner_keep_n', zone: 'site_b', category: 'wall', material: 'desert_fortress_wall', minX: 43.0, maxX: 52.5, minY: 0.0, maxY: 5.6, minZ: -65.0, maxZ: -53.0 },
  { id: 'conn_mid_div_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -10.5, maxX: 4.5, minY: 0.0, maxY: 4.8, minZ: -45.7, maxZ: -44.5 },
  { id: 'conn_arch_b_n', zone: 'site_b', category: 'wall', material: 'desert_arch_stone', minX: 37.0, maxX: 43.0, minY: 3.6, maxY: 5.0, minZ: -58.2, maxZ: -57.0 },
  { id: 'conn_crate_mid_n', zone: 'mid', category: 'cover_med', material: 'desert_wood_crate', minX: -1.5, maxX: 1.5, minY: 0.0, maxY: 1.35, minZ: -49.5, maxZ: -47.8 },
  { id: 'conn_sandbag_e_n', zone: 'site_b', category: 'cover_low', material: 'desert_sandbag', minX: 21.5, maxX: 24.5, minY: 0.0, maxY: 0.9, minZ: -45.0, maxZ: -44.0 },
];

const DESERT_CONN_S_COLLIDERS: readonly MapCollider[] =
  DESERT_CONN_N_COLLIDERS.map((box) =>
    mirror180(box, box.id.replace(/_n$/, '_s'))
  );

// === D. Batı A Bölgesi — Uzun Çarşı, A Terası & 2 Eğimli Rampa (58) ===
const DESERT_SITE_A_Z_NORTH: readonly MapCollider[] = [
  { id: 'a_shop_n', zone: 'site_a', category: 'wall', material: 'desert_sandstone_wall', minX: -40.5, maxX: -33.5, minY: 0.0, maxY: 4.8, minZ: -29.5, maxZ: -24.5 },
  { id: 'a_shop_roof_n', zone: 'site_a', category: 'ceiling', material: 'desert_terracotta_roof', minX: -40.9, maxX: -33.1, minY: 4.8, maxY: 5.3, minZ: -29.9, maxZ: -24.1 },
  { id: 'a_stall_w_n', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -32.0, maxX: -25.2, minY: 0.0, maxY: 1.35, minZ: -16.6, maxZ: -15.6 },
  { id: 'a_pillar_n', zone: 'site_a', category: 'pillar', material: 'desert_arch_stone', minX: -36.6, maxX: -35.0, minY: 0.0, maxY: 4.2, minZ: -10.8, maxZ: -9.2 },
  { id: 'a_sandbag_out_n', zone: 'site_a', category: 'cover_low', material: 'desert_sandbag', minX: -39.8, maxX: -36.8, minY: 0.0, maxY: 0.9, minZ: -6.5, maxZ: -5.5 },
  { id: 'a_sandbag_in_n', zone: 'site_a', category: 'cover_low', material: 'desert_sandbag', minX: -26.5, maxX: -23.5, minY: 0.0, maxY: 0.9, minZ: -8.2, maxZ: -7.2 },
];

const DESERT_SITE_A_COLLIDERS: readonly MapCollider[] = [
  // Yükseltilmiş A Platformu (18)
  { id: 'a_terrace_deck', zone: 'site_a', category: 'catwalk', material: 'desert_stone_floor', minX: -52.5, maxX: -42.5, minY: 2.75, maxY: 3.0, minZ: -12.0, maxZ: 12.0 },
  { id: 'a_terrace_roof', zone: 'site_a', category: 'ceiling', material: 'desert_terracotta_roof', minX: -52.5, maxX: -42.3, minY: 6.2, maxY: 6.7, minZ: -12.2, maxZ: 12.2 },
  { id: 'a_arcade_pier_out_n', zone: 'site_a', category: 'pillar', material: 'desert_sandstone_trim', minX: -43.7, maxX: -42.5, minY: 0.0, maxY: 2.75, minZ: -12.0, maxZ: -10.6 },
  { id: 'a_arcade_pier_in_n', zone: 'site_a', category: 'pillar', material: 'desert_sandstone_trim', minX: -43.7, maxX: -42.5, minY: 0.0, maxY: 2.75, minZ: -4.6, maxZ: -3.2 },
  { id: 'a_arcade_pier_in_s', zone: 'site_a', category: 'pillar', material: 'desert_sandstone_trim', minX: -43.7, maxX: -42.5, minY: 0.0, maxY: 2.75, minZ: 3.2, maxZ: 4.6 },
  { id: 'a_arcade_pier_out_s', zone: 'site_a', category: 'pillar', material: 'desert_sandstone_trim', minX: -43.7, maxX: -42.5, minY: 0.0, maxY: 2.75, minZ: 10.6, maxZ: 12.0 },
  { id: 'a_terrace_para_n', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -43.1, maxX: -42.5, minY: 3.0, maxY: 3.92, minZ: -12.0, maxZ: -7.5 },
  { id: 'a_terrace_para_c', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -43.1, maxX: -42.5, minY: 3.0, maxY: 3.92, minZ: -3.2, maxZ: 3.2 },
  { id: 'a_terrace_para_s', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -43.1, maxX: -42.5, minY: 3.0, maxY: 3.92, minZ: 7.5, maxZ: 12.0 },
  { id: 'a_terrace_end_n', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -47.5, maxX: -43.1, minY: 3.0, maxY: 3.92, minZ: -12.0, maxZ: -11.4 },
  { id: 'a_terrace_end_s', zone: 'site_a', category: 'cover_med', material: 'desert_sandstone_trim', minX: -47.5, maxX: -43.1, minY: 3.0, maxY: 3.92, minZ: 11.4, maxZ: 12.0 },
  { id: 'a_terrace_col_out_n', zone: 'site_a', category: 'pillar', material: 'desert_arch_stone', minX: -43.1, maxX: -42.5, minY: 3.92, maxY: 6.2, minZ: -11.8, maxZ: -10.8 },
  { id: 'a_terrace_col_in_n', zone: 'site_a', category: 'pillar', material: 'desert_arch_stone', minX: -43.1, maxX: -42.5, minY: 3.92, maxY: 6.2, minZ: -3.2, maxZ: -2.2 },
  { id: 'a_terrace_col_in_s', zone: 'site_a', category: 'pillar', material: 'desert_arch_stone', minX: -43.1, maxX: -42.5, minY: 3.92, maxY: 6.2, minZ: 2.2, maxZ: 3.2 },
  { id: 'a_terrace_col_out_s', zone: 'site_a', category: 'pillar', material: 'desert_arch_stone', minX: -43.1, maxX: -42.5, minY: 3.92, maxY: 6.2, minZ: 10.8, maxZ: 11.8 },
  { id: 'a_terrace_crate', zone: 'site_a', category: 'cover_low', material: 'desert_wood_crate', minX: -49.0, maxX: -47.2, minY: 3.0, maxY: 3.9, minZ: -1.0, maxZ: 1.0 },
  { id: 'a_arcade_crate_n', zone: 'site_a', category: 'cover_med', material: 'desert_wood_crate', minX: -49.8, maxX: -48.0, minY: 0.0, maxY: 1.3, minZ: -6.5, maxZ: -5.0 },
  { id: 'a_arcade_crate_s', zone: 'site_a', category: 'cover_med', material: 'desert_wood_crate', minX: -49.8, maxX: -48.0, minY: 0.0, maxY: 1.3, minZ: 5.0, maxZ: 6.5 },
  // Kuzey & Güney Pürüzsüz A Rampaları (24 basamak + 2 bordür = 26)
  ...buildRampSteps('a_ramp_n_', 'site_a', 'desert_stone_stair', -52.5, -47.5, 12, 0.25, -24.0, 1),
  ...buildRampSteps('a_ramp_s_', 'site_a', 'desert_stone_stair', -52.5, -47.5, 12, 0.25, 24.0, -1),
  { id: 'a_ramp_curb_n', zone: 'site_a', category: 'wall', material: 'desert_sandstone_trim', minX: -47.5, maxX: -46.9, minY: 0.0, maxY: 1.45, minZ: -19.0, maxZ: -12.0 },
  { id: 'a_ramp_curb_s', zone: 'site_a', category: 'wall', material: 'desert_sandstone_trim', minX: -47.5, maxX: -46.9, minY: 0.0, maxY: 1.45, minZ: 12.0, maxZ: 19.0 },
  // Uzun Çarşı Dükkanları & Pazar Avlusu Siperleri (14)
  ...DESERT_SITE_A_Z_NORTH,
  ...DESERT_SITE_A_Z_NORTH.map((box) => mirrorZ(box, box.id.replace(/_n$/, '_s'))),
  { id: 'a_plaza_crate_main', zone: 'site_a', category: 'cover_med', material: 'desert_wood_crate', minX: -32.2, maxX: -30.0, minY: 0.0, maxY: 1.45, minZ: -1.2, maxZ: 1.2 },
  { id: 'a_plaza_crate_step', zone: 'site_a', category: 'cover_low', material: 'desert_wood_crate', minX: -30.0, maxX: -28.4, minY: 0.0, maxY: 0.9, minZ: -1.0, maxZ: 1.0 },
];

// === E. Orta Hat — Çift Kapı + İki Eğimli Short + Kemerli Alt Geçitler (93, %100 180° simetrik) ===
const DESERT_MID_180_NORTH: readonly MapCollider[] = [
  { id: 'mid_baffle_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -6.5, maxX: 2.5, minY: 0.0, maxY: 4.4, minZ: -12.2, maxZ: -11.0 },
  { id: 'mid_crate_w_n', zone: 'mid', category: 'cover_med', material: 'desert_wood_crate', minX: -8.2, maxX: -6.4, minY: 0.0, maxY: 1.35, minZ: -6.8, maxZ: -5.4 },
  { id: 'mid_sandbag_e_n', zone: 'mid', category: 'cover_low', material: 'desert_sandbag', minX: 5.2, maxX: 8.2, minY: 0.0, maxY: 0.9, minZ: -7.0, maxZ: -6.0 },
  { id: 'mid_pillar_c_n', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: -0.8, maxX: 0.8, minY: 0.0, maxY: 1.1, minZ: -18.0, maxZ: -16.8 },
  { id: 'underpass_in_w_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -16.8, maxX: -2.5, minY: 0.0, maxY: 3.2, minZ: -24.3, maxZ: -23.5 },
  { id: 'underpass_in_e_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: 2.5, maxX: 16.8, minY: 0.0, maxY: 3.2, minZ: -24.3, maxZ: -23.5 },
  { id: 'underpass_out_w_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -16.8, maxX: -2.5, minY: 0.0, maxY: 3.2, minZ: -29.0, maxZ: -28.2 },
  { id: 'underpass_out_e_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: 2.5, maxX: 16.8, minY: 0.0, maxY: 3.2, minZ: -29.0, maxZ: -28.2 },
  { id: 'underpass_roof_n', zone: 'mid', category: 'ceiling', material: 'desert_arch_stone', minX: -16.8, maxX: 16.8, minY: 3.2, maxY: 3.9, minZ: -29.0, maxZ: -23.5 },
];

const DESERT_MID_COLLIDERS: readonly MapCollider[] = [
  // A↔Mid ve Mid↔B Bölme Binaları & Kemerleri (14)
  { id: 'mid_div_w_n', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -20.0, maxX: -16.8, minY: 0.0, maxY: 5.2, minZ: -24.3, maxZ: -9.0 },
  { id: 'mid_div_w_s', zone: 'mid', category: 'wall', material: 'desert_sandstone_wall', minX: -20.0, maxX: -16.8, minY: 0.0, maxY: 5.2, minZ: 9.0, maxZ: 24.3 },
  { id: 'mid_div_e_n', zone: 'mid', category: 'wall', material: 'desert_timber_wall', minX: 16.8, maxX: 20.0, minY: 0.0, maxY: 5.2, minZ: -24.3, maxZ: -9.0 },
  { id: 'mid_div_e_s', zone: 'mid', category: 'wall', material: 'desert_timber_wall', minX: 16.8, maxX: 20.0, minY: 0.0, maxY: 5.2, minZ: 9.0, maxZ: 24.3 },
  { id: 'mid_div_w_roof_n', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: -20.0, maxX: -16.8, minY: 5.2, maxY: 5.8, minZ: -24.3, maxZ: -9.0 },
  { id: 'mid_div_w_roof_s', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: -20.0, maxX: -16.8, minY: 5.2, maxY: 5.8, minZ: 9.0, maxZ: 24.3 },
  { id: 'mid_div_e_roof_n', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: 16.8, maxX: 20.0, minY: 5.2, maxY: 5.8, minZ: -24.3, maxZ: -9.0 },
  { id: 'mid_div_e_roof_s', zone: 'mid', category: 'ceiling', material: 'desert_terracotta_roof', minX: 16.8, maxX: 20.0, minY: 5.2, maxY: 5.8, minZ: 9.0, maxZ: 24.3 },
  { id: 'mid_arch_pier_w_n', zone: 'mid', category: 'pillar', material: 'desert_arch_stone', minX: -20.0, maxX: -16.8, minY: 0.0, maxY: 5.2, minZ: -9.0, maxZ: -4.2 },
  { id: 'mid_arch_pier_w_s', zone: 'mid', category: 'pillar', material: 'desert_arch_stone', minX: -20.0, maxX: -16.8, minY: 0.0, maxY: 5.2, minZ: 4.2, maxZ: 9.0 },
  { id: 'mid_arch_pier_e_n', zone: 'mid', category: 'pillar', material: 'desert_arch_stone', minX: 16.8, maxX: 20.0, minY: 0.0, maxY: 5.2, minZ: -9.0, maxZ: -4.2 },
  { id: 'mid_arch_pier_e_s', zone: 'mid', category: 'pillar', material: 'desert_arch_stone', minX: 16.8, maxX: 20.0, minY: 0.0, maxY: 5.2, minZ: 4.2, maxZ: 9.0 },
  { id: 'mid_arch_lintel_w', zone: 'mid', category: 'wall', material: 'desert_arch_stone', minX: -20.0, maxX: -16.8, minY: 3.6, maxY: 5.2, minZ: -4.2, maxZ: 4.2 },
  { id: 'mid_arch_lintel_e', zone: 'mid', category: 'wall', material: 'desert_arch_stone', minX: 16.8, maxX: 20.0, minY: 3.6, maxY: 5.2, minZ: -4.2, maxZ: 4.2 },
  // Batı & Doğu Eğimli Short / Catwalk (2 platform + 4 korkuluk + 4 taşıyıcı sütun + 48 rampa basamağı = 58)
  { id: 'mid_short_w_deck', zone: 'mid', category: 'catwalk', material: 'desert_stone_floor', minX: -16.8, maxX: -13.6, minY: 2.15, maxY: 2.4, minZ: -9.0, maxZ: 9.0 },
  { id: 'mid_short_e_deck', zone: 'mid', category: 'catwalk', material: 'desert_stone_floor', minX: 13.6, maxX: 16.8, minY: 2.15, maxY: 2.4, minZ: -9.0, maxZ: 9.0 },
  { id: 'mid_short_w_rail_n', zone: 'mid', category: 'cover_med', material: 'desert_sandstone_trim', minX: -14.1, maxX: -13.6, minY: 2.4, maxY: 3.28, minZ: -9.0, maxZ: -2.4 },
  { id: 'mid_short_w_rail_s', zone: 'mid', category: 'cover_med', material: 'desert_sandstone_trim', minX: -14.1, maxX: -13.6, minY: 2.4, maxY: 3.28, minZ: 2.4, maxZ: 9.0 },
  { id: 'mid_short_e_rail_n', zone: 'mid', category: 'cover_med', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.1, minY: 2.4, maxY: 3.28, minZ: -9.0, maxZ: -2.4 },
  { id: 'mid_short_e_rail_s', zone: 'mid', category: 'cover_med', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.1, minY: 2.4, maxY: 3.28, minZ: 2.4, maxZ: 9.0 },
  { id: 'mid_short_w_pier_n', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: -14.3, maxX: -13.6, minY: 0.0, maxY: 2.15, minZ: -5.0, maxZ: -4.2 },
  { id: 'mid_short_w_pier_s', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: -14.3, maxX: -13.6, minY: 0.0, maxY: 2.15, minZ: 4.2, maxZ: 5.0 },
  { id: 'mid_short_e_pier_n', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.3, minY: 0.0, maxY: 2.15, minZ: -5.0, maxZ: -4.2 },
  { id: 'mid_short_e_pier_s', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.3, minY: 0.0, maxY: 2.15, minZ: 4.2, maxZ: 5.0 },
  ...buildRampSteps('mid_sw_rn_', 'mid', 'desert_stone_stair', -16.8, -13.6, 12, 0.2, -21.0, 1),
  ...buildRampSteps('mid_sw_rs_', 'mid', 'desert_stone_stair', -16.8, -13.6, 12, 0.2, 21.0, -1),
  ...buildRampSteps('mid_se_rn_', 'mid', 'desert_stone_stair', 13.6, 16.8, 12, 0.2, -21.0, 1),
  ...buildRampSteps('mid_se_rs_', 'mid', 'desert_stone_stair', 13.6, 16.8, 12, 0.2, 21.0, -1),
  // Orta Çift Kapılı Meydan & Alt Geçitler (3 + 9 × 2 = 21)
  { id: 'mid_door_w', zone: 'mid', category: 'wall', material: 'desert_arch_stone', minX: -11.2, maxX: -1.6, minY: 0.0, maxY: 4.8, minZ: -0.8, maxZ: 0.8 },
  { id: 'mid_door_e', zone: 'mid', category: 'wall', material: 'desert_arch_stone', minX: 1.6, maxX: 11.2, minY: 0.0, maxY: 4.8, minZ: -0.8, maxZ: 0.8 },
  { id: 'mid_door_lintel', zone: 'mid', category: 'wall', material: 'desert_arch_stone', minX: -1.6, maxX: 1.6, minY: 3.2, maxY: 4.8, minZ: -0.8, maxZ: 0.8 },
  ...DESERT_MID_180_NORTH,
  ...DESERT_MID_180_NORTH.map((box) => mirror180(box, box.id.replace(/_n$/, '_s'))),
];

// === F. Doğu B Bölgesi — 4 Odalı Taş Bedesten & Dar Kıvrımlı Tüneller (53, Z-simetrik) ===
const DESERT_SITE_B_Z_NORTH: readonly MapCollider[] = [
  // Bedesten kuzey dış duvarı (3)
  { id: 'b_bed_wall_nw', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 24.0, maxX: 32.4, minY: 0.0, maxY: 4.2, minZ: -14.0, maxZ: -13.2 },
  { id: 'b_bed_wall_ne', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 35.6, maxX: 44.0, minY: 0.0, maxY: 4.2, minZ: -14.0, maxZ: -13.2 },
  { id: 'b_bed_lintel_n', zone: 'site_b', category: 'wall', material: 'desert_arch_stone', minX: 32.4, maxX: 35.6, minY: 2.8, maxY: 4.2, minZ: -14.0, maxZ: -13.2 },
  // Bedesten batı/doğu kuzey yarı duvarları (2)
  { id: 'b_bed_wall_wn', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 24.0, maxX: 24.8, minY: 0.0, maxY: 4.2, minZ: -13.2, maxZ: -1.6 },
  { id: 'b_bed_wall_en', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 43.2, maxX: 44.0, minY: 0.0, maxY: 4.2, minZ: -13.2, maxZ: -1.6 },
  // 4 Odalı İç Bölme Duvarları kuzey yarısı (4)
  { id: 'b_bed_part_w_n', zone: 'site_b', category: 'wall', material: 'desert_timber_wall', minX: 24.8, maxX: 28.4, minY: 0.0, maxY: 4.2, minZ: -5.2, maxZ: -4.5 },
  { id: 'b_bed_part_c_n', zone: 'site_b', category: 'wall', material: 'desert_timber_wall', minX: 31.4, maxX: 36.6, minY: 0.0, maxY: 4.2, minZ: -5.2, maxZ: -4.5 },
  { id: 'b_bed_part_e_n', zone: 'site_b', category: 'wall', material: 'desert_timber_wall', minX: 39.6, maxX: 43.2, minY: 0.0, maxY: 4.2, minZ: -5.2, maxZ: -4.5 },
  { id: 'b_bed_spine_n', zone: 'site_b', category: 'wall', material: 'desert_timber_wall', minX: 33.6, maxX: 34.4, minY: 0.0, maxY: 4.2, minZ: -9.2, maxZ: -5.2 },
  // Bedesten kuzey çatı şeridi (1)
  { id: 'b_bed_roof_n', zone: 'site_b', category: 'ceiling', material: 'desert_terracotta_roof', minX: 23.6, maxX: 44.4, minY: 4.2, maxY: 4.8, minZ: -14.4, maxZ: -4.5 },
  // Bedesten iç & yan sokak siperleri kuzey yarısı (4)
  { id: 'b_bed_crate_w_n', zone: 'site_b', category: 'cover_med', material: 'desert_wood_crate', minX: 26.2, maxX: 27.8, minY: 0.0, maxY: 1.35, minZ: -11.2, maxZ: -9.8 },
  { id: 'b_bed_crate_e_n', zone: 'site_b', category: 'cover_med', material: 'desert_wood_crate', minX: 40.2, maxX: 41.8, minY: 0.0, maxY: 1.35, minZ: -11.2, maxZ: -9.8 },
  { id: 'b_bed_sandbag_n', zone: 'site_b', category: 'cover_low', material: 'desert_sandbag', minX: 29.4, maxX: 32.2, minY: 0.0, maxY: 0.9, minZ: -3.6, maxZ: -2.8 },
  { id: 'b_east_alley_crate_n', zone: 'site_b', category: 'cover_med', material: 'desert_wood_crate', minX: 46.5, maxX: 48.2, minY: 0.0, maxY: 1.35, minZ: -6.6, maxZ: -5.0 },
  // Kuzey Dar Kıvrımlı Taş Tünel & Doğu Arka Sokak (10)
  { id: 'b_tun_house_w_n', zone: 'site_b', category: 'wall', material: 'desert_timber_wall', minX: 22.0, maxX: 29.0, minY: 0.0, maxY: 4.6, minZ: -28.0, maxZ: -18.5 },
  { id: 'b_tun_house_w_rf_n', zone: 'site_b', category: 'ceiling', material: 'desert_terracotta_roof', minX: 21.6, maxX: 29.4, minY: 4.6, maxY: 5.1, minZ: -28.4, maxZ: -18.1 },
  { id: 'b_tun_house_e_n', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 35.0, maxX: 44.0, minY: 0.0, maxY: 4.8, minZ: -29.0, maxZ: -19.0 },
  { id: 'b_tun_house_e_rf_n', zone: 'site_b', category: 'ceiling', material: 'desert_terracotta_roof', minX: 34.6, maxX: 44.4, minY: 4.8, maxY: 5.3, minZ: -29.4, maxZ: -18.6 },
  { id: 'b_tun_roof_n', zone: 'site_b', category: 'ceiling', material: 'desert_arch_stone', minX: 29.0, maxX: 35.0, minY: 3.2, maxY: 3.9, minZ: -27.0, maxZ: -20.0 },
  { id: 'b_tun_kink_w_n', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 29.0, maxX: 31.8, minY: 0.0, maxY: 3.2, minZ: -25.5, maxZ: -24.7 },
  { id: 'b_tun_kink_e_n', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 32.2, maxX: 35.0, minY: 0.0, maxY: 3.2, minZ: -21.8, maxZ: -21.0 },
  { id: 'b_alley_alcove_n', zone: 'site_b', category: 'wall', material: 'desert_sandstone_wall', minX: 48.5, maxX: 52.5, minY: 0.0, maxY: 4.4, minZ: -24.0, maxZ: -20.0 },
  { id: 'b_alley_crate_n', zone: 'site_b', category: 'cover_med', material: 'desert_wood_crate', minX: 22.2, maxX: 23.8, minY: 0.0, maxY: 1.35, minZ: -16.4, maxZ: -15.0 },
  { id: 'b_alley_sandbag_n', zone: 'site_b', category: 'cover_low', material: 'desert_sandbag', minX: 31.0, maxX: 33.8, minY: 0.0, maxY: 0.9, minZ: -31.2, maxZ: -30.2 },
];

const DESERT_SITE_B_COLLIDERS: readonly MapCollider[] = [
  ...DESERT_SITE_B_Z_NORTH,
  ...DESERT_SITE_B_Z_NORTH.map((box) =>
    mirrorZ(
      box,
      box.id.endsWith('_nw')
        ? box.id.replace(/_nw$/, '_sw')
        : box.id.endsWith('_ne')
          ? box.id.replace(/_ne$/, '_se')
          : box.id.endsWith('_wn')
            ? box.id.replace(/_wn$/, '_ws')
            : box.id.endsWith('_en')
              ? box.id.replace(/_en$/, '_es')
              : box.id.replace(/_n$/, '_s')
    )
  ),
  // Orta Z = 0 elemanları (5)
  { id: 'b_bed_lintel_w', zone: 'site_b', category: 'wall', material: 'desert_arch_stone', minX: 24.0, maxX: 24.8, minY: 2.8, maxY: 4.2, minZ: -1.6, maxZ: 1.6 },
  { id: 'b_bed_lintel_e', zone: 'site_b', category: 'wall', material: 'desert_arch_stone', minX: 43.2, maxX: 44.0, minY: 2.8, maxY: 4.2, minZ: -1.6, maxZ: 1.6 },
  { id: 'b_bed_roof_w', zone: 'site_b', category: 'ceiling', material: 'desert_terracotta_roof', minX: 23.6, maxX: 30.5, minY: 4.2, maxY: 4.8, minZ: -4.5, maxZ: 4.5 },
  { id: 'b_bed_roof_e', zone: 'site_b', category: 'ceiling', material: 'desert_terracotta_roof', minX: 37.5, maxX: 44.4, minY: 4.2, maxY: 4.8, minZ: -4.5, maxZ: 4.5 },
  { id: 'b_bed_center_crate', zone: 'site_b', category: 'cover_med', material: 'desert_wood_crate', minX: 33.0, maxX: 35.0, minY: 0.0, maxY: 1.4, minZ: -1.0, maxZ: 1.0 },
];

/**
 * TARİHİ KASABA — 259 çakışmasız AABB çarpışma ve sahne kutusu (105×130 m).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §2.3
 */
export const DESERT_MAP_COLLIDERS: readonly MapCollider[] = [
  // === A. Dış Kabuk (5) ===
  { id: 'desert_shell_floor', zone: 'shell', category: 'floor', material: 'desert_sand_cobble', minX: -53.5, maxX: 53.5, minY: -0.6, maxY: 0.0, minZ: -66.0, maxZ: 66.0 },
  { id: 'desert_shell_wall_w', zone: 'shell', category: 'wall', material: 'desert_fortress_wall', minX: -53.5, maxX: -52.5, minY: 0.0, maxY: 6.2, minZ: -65.0, maxZ: 65.0 },
  { id: 'desert_shell_wall_e', zone: 'shell', category: 'wall', material: 'desert_fortress_wall', minX: 52.5, maxX: 53.5, minY: 0.0, maxY: 6.2, minZ: -65.0, maxZ: 65.0 },
  { id: 'desert_shell_wall_n', zone: 'shell', category: 'wall', material: 'desert_fortress_wall', minX: -53.5, maxX: 53.5, minY: 0.0, maxY: 6.2, minZ: -66.0, maxZ: -65.0 },
  { id: 'desert_shell_wall_s', zone: 'shell', category: 'wall', material: 'desert_fortress_wall', minX: -53.5, maxX: 53.5, minY: 0.0, maxY: 6.2, minZ: 65.0, maxZ: 66.0 },

  ...DESERT_RED_BASE_COLLIDERS,
  ...DESERT_BLUE_BASE_COLLIDERS,
  ...DESERT_CONN_N_COLLIDERS,
  ...DESERT_CONN_S_COLLIDERS,
  ...DESERT_SITE_A_COLLIDERS,
  ...DESERT_MID_COLLIDERS,
  ...DESERT_SITE_B_COLLIDERS,
] as const;

/**
 * TARİHİ KASABA — 16 Çapraz Köşe Takım Doğuş Noktası (8 Kırmızı NW, 8 Mavi SE — 4v4 / 6v6, 0 LOS).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §2.4
 */
export const DESERT_SPAWN_POINTS: readonly SpawnPoint[] = [
  { id: 'red_1', team: 'red', x: -46.5, y: 0.0, z: -61.8, yaw: -2.356 },
  { id: 'red_2', team: 'red', x: -40.0, y: 0.0, z: -61.8, yaw: -2.356 },
  { id: 'red_3', team: 'red', x: -33.5, y: 0.0, z: -61.8, yaw: -2.356 },
  { id: 'red_4', team: 'red', x: -27.5, y: 0.0, z: -59.0, yaw: -2.356 },
  { id: 'red_5', team: 'red', x: -49.0, y: 0.0, z: -55.5, yaw: -2.356 },
  { id: 'red_6', team: 'red', x: -49.0, y: 0.0, z: -49.0, yaw: -2.356 },
  { id: 'red_7', team: 'red', x: -36.5, y: 0.0, z: -45.5, yaw: -2.356 },
  { id: 'red_8', team: 'red', x: -27.5, y: 0.0, z: -46.0, yaw: -2.356 },
  { id: 'blue_1', team: 'blue', x: 46.5, y: 0.0, z: 61.8, yaw: 0.785 },
  { id: 'blue_2', team: 'blue', x: 40.0, y: 0.0, z: 61.8, yaw: 0.785 },
  { id: 'blue_3', team: 'blue', x: 33.5, y: 0.0, z: 61.8, yaw: 0.785 },
  { id: 'blue_4', team: 'blue', x: 27.5, y: 0.0, z: 59.0, yaw: 0.785 },
  { id: 'blue_5', team: 'blue', x: 49.0, y: 0.0, z: 55.5, yaw: 0.785 },
  { id: 'blue_6', team: 'blue', x: 49.0, y: 0.0, z: 49.0, yaw: 0.785 },
  { id: 'blue_7', team: 'blue', x: 36.5, y: 0.0, z: 45.5, yaw: 0.785 },
  { id: 'blue_8', team: 'blue', x: 27.5, y: 0.0, z: 46.0, yaw: 0.785 },
] as const;

/**
 * TARİHİ KASABA — 48 2.5D Çok Katlı Bot Devriye Noktası (zemin + Y=2.4m Short + Y=3.0m A Terası).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §2.5
 */
export const DESERT_PATROL_WAYPOINTS: readonly MapPatrolWaypoint[] = [
  // Üs Çıkışları (base, 8)
  { id: 'wp_base_s_gate_red', lane: 'base', x: -43.0, y: 0.0, z: -39.2 },
  { id: 'wp_base_l_exit_red', lane: 'base', x: -49.5, y: 0.0, z: -35.0 },
  { id: 'wp_base_e_gate_red', lane: 'base', x: -20.5, y: 0.0, z: -54.0 },
  { id: 'wp_base_s_exit_red', lane: 'base', x: -14.0, y: 0.0, z: -62.2 },
  { id: 'wp_base_n_gate_blue', lane: 'base', x: 43.0, y: 0.0, z: 39.2 },
  { id: 'wp_base_l_exit_blue', lane: 'base', x: 49.5, y: 0.0, z: 35.0 },
  { id: 'wp_base_w_gate_blue', lane: 'base', x: 20.5, y: 0.0, z: 54.0 },
  { id: 'wp_base_s_exit_blue', lane: 'base', x: 14.0, y: 0.0, z: 62.2 },

  // Kuzey/Güney Bağlantı (conn, 6)
  { id: 'wp_conn_n_mid', lane: 'conn', x: 2.0, y: 0.0, z: -55.0 },
  { id: 'wp_conn_n_east', lane: 'conn', x: 22.0, y: 0.0, z: -52.0 },
  { id: 'wp_conn_n_far', lane: 'conn', x: 39.5, y: 0.0, z: -52.0 },
  { id: 'wp_conn_s_mid', lane: 'conn', x: -2.0, y: 0.0, z: 55.0 },
  { id: 'wp_conn_s_west', lane: 'conn', x: -22.0, y: 0.0, z: 52.0 },
  { id: 'wp_conn_s_far', lane: 'conn', x: -39.5, y: 0.0, z: 52.0 },

  // Batı A & Teras (site_a / terrace, 12)
  { id: 'wp_a_ramp_base_n', lane: 'site_a', x: -49.5, y: 0.0, z: -26.0 },
  { id: 'wp_a_terrace_n', lane: 'terrace', x: -49.5, y: 3.0, z: -9.0 },
  { id: 'wp_a_terrace_c', lane: 'terrace', x: -46.5, y: 3.0, z: 0.0 },
  { id: 'wp_a_terrace_s', lane: 'terrace', x: -49.5, y: 3.0, z: 9.0 },
  { id: 'wp_a_ramp_base_s', lane: 'site_a', x: -49.5, y: 0.0, z: 26.0 },
  { id: 'wp_a_arcade_c', lane: 'site_a', x: -46.5, y: 0.0, z: 0.0 },
  { id: 'wp_a_bazaar_n', lane: 'site_a', x: -35.5, y: 0.0, z: -18.0 },
  { id: 'wp_a_bazaar_s', lane: 'site_a', x: -35.5, y: 0.0, z: 18.0 },
  { id: 'wp_a_plaza_ne', lane: 'site_a', x: -26.5, y: 0.0, z: -11.5 },
  { id: 'wp_a_plaza_se', lane: 'site_a', x: -26.5, y: 0.0, z: 11.5 },
  { id: 'wp_a_plaza_e', lane: 'site_a', x: -25.5, y: 0.0, z: 0.0 },
  { id: 'wp_a_plaza_w', lane: 'site_a', x: -36.5, y: 0.0, z: 0.0 },

  // Mid, Short & Alt Geçit (mid, 12)
  { id: 'wp_mid_short_wn', lane: 'mid', x: -15.2, y: 2.4, z: -6.0 },
  { id: 'wp_mid_short_ws', lane: 'mid', x: -15.2, y: 2.4, z: 6.0 },
  { id: 'wp_mid_short_en', lane: 'mid', x: 15.2, y: 2.4, z: -6.0 },
  { id: 'wp_mid_short_es', lane: 'mid', x: 15.2, y: 2.4, z: 6.0 },
  { id: 'wp_mid_under_wn', lane: 'mid', x: -10.0, y: 0.0, z: -26.2 },
  { id: 'wp_mid_under_cn', lane: 'mid', x: 0.0, y: 0.0, z: -26.2 },
  { id: 'wp_mid_under_en', lane: 'mid', x: 10.0, y: 0.0, z: -26.2 },
  { id: 'wp_mid_under_ws', lane: 'mid', x: -10.0, y: 0.0, z: 26.2 },
  { id: 'wp_mid_under_cs', lane: 'mid', x: 0.0, y: 0.0, z: 26.2 },
  { id: 'wp_mid_under_es', lane: 'mid', x: 10.0, y: 0.0, z: 26.2 },
  { id: 'wp_mid_door_n', lane: 'mid', x: 0.0, y: 0.0, z: -5.5 },
  { id: 'wp_mid_door_s', lane: 'mid', x: 0.0, y: 0.0, z: 5.5 },

  // Doğu B Bedesten & Tüneller (site_b, 10)
  { id: 'wp_b_entry_n', lane: 'site_b', x: 32.0, y: 0.0, z: -33.0 },
  { id: 'wp_b_tun_n', lane: 'site_b', x: 32.0, y: 0.0, z: -23.5 },
  { id: 'wp_b_court_n', lane: 'site_b', x: 32.0, y: 0.0, z: -16.5 },
  { id: 'wp_b_room_nw', lane: 'site_b', x: 29.5, y: 0.0, z: -8.5 },
  { id: 'wp_b_room_ne', lane: 'site_b', x: 38.5, y: 0.0, z: -8.5 },
  { id: 'wp_b_room_sw', lane: 'site_b', x: 29.5, y: 0.0, z: 8.5 },
  { id: 'wp_b_room_se', lane: 'site_b', x: 38.5, y: 0.0, z: 8.5 },
  { id: 'wp_b_east_alley', lane: 'site_b', x: 47.5, y: 0.0, z: 0.0 },
  { id: 'wp_b_tun_s', lane: 'site_b', x: 32.0, y: 0.0, z: 23.5 },
  { id: 'wp_b_entry_s', lane: 'site_b', x: 32.0, y: 0.0, z: 33.0 },
] as const;

/**
 * Gelecek CTF / Bomba (S&D) modları için salt-metadata hedef koordinatları (105×130 m).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §2.5
 */
export const DESERT_FUTURE_OBJECTIVES = {
  ctf: {
    flagRed: { id: 'ctf_flag_red', x: -37.5, y: 0.0, z: -53.0, radiusMeters: 2.0 },
    flagBlue: { id: 'ctf_flag_blue', x: 37.5, y: 0.0, z: 53.0, radiusMeters: 2.0 },
    escapeNorth: { id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -26.2, widthMeters: 3.9, lengthMeters: 33.6 },
    escapeSouth: { id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 26.2, widthMeters: 3.9, lengthMeters: 33.6 },
  },
  snd: {
    bombA: { id: 'snd_bomb_a', x: -31.0, y: 0.0, z: 0.0, radiusMeters: 4.8 },
    bombB: { id: 'snd_bomb_b', x: 34.0, y: 0.0, z: 0.0, radiusMeters: 4.5 },
    attackerTeam: 'red',
    defenderTeam: 'blue',
  },
} as const satisfies Readonly<MapFutureObjectives>;
