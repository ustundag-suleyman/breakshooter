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
 * KARLI ASKERİ ÜS (snow_base) oynanabilir sınırları: 105.0 m × 130.0 m, Y: [0.0, 22.0] m.
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §1 & §3
 */
export const SNOW_BASE_MAP_BOUNDS: Readonly<MapBounds> = {
  minX: -52.5,
  maxX: 52.5,
  minY: 0.0,
  maxY: 22.0,
  minZ: -65.0,
  maxZ: 65.0,
} as const;

export const SNOW_BASE_SPAWN_ZONES: Readonly<{
  red: MapSpawnZoneBox;
  blue: MapSpawnZoneBox;
}> = {
  red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 },
  blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 },
} as const;

/**
 * KARLI ASKERİ ÜS — 4 Pürüzsüz Eğimli Çelik Rampa (Orta Köprü ×2 + Karakol/Gözetleme Kulesi ×2).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §3.2
 */
export const SNOW_BASE_SMOOTH_RAMPS: readonly SmoothRampSpec[] = [
  {
    id: 'snow_ramp_bridge_n',
    zone: 'bridge',
    material: 'snow_ramp_tread',
    minX: -4.4,
    maxX: 4.4,
    minZ: -15.8,
    maxZ: -4.8,
    startY: 0.0,
    endY: 2.75,
    axis: 'z+',
    colliderPrefix: 'bridge_ramp_n_',
    curbHeight: 0.32,
    curbMaterial: 'snow_steel_truss',
  },
  {
    id: 'snow_ramp_bridge_s',
    zone: 'bridge',
    material: 'snow_ramp_tread',
    minX: -4.4,
    maxX: 4.4,
    minZ: 4.8,
    maxZ: 15.8,
    startY: 0.0,
    endY: 2.75,
    axis: 'z-',
    colliderPrefix: 'bridge_ramp_s_',
    curbHeight: 0.32,
    curbMaterial: 'snow_steel_truss',
  },
  {
    id: 'snow_ramp_gh_n',
    zone: 'watchtower',
    material: 'snow_ramp_tread',
    minX: -22.6,
    maxX: -19.8,
    minZ: -27.0,
    maxZ: -14.0,
    startY: 0.0,
    endY: 3.2,
    axis: 'z+',
    colliderPrefix: 'gh_ramp_n_',
    curbHeight: 0.28,
    curbMaterial: 'snow_steel_truss',
  },
  {
    id: 'snow_ramp_wt_s',
    zone: 'watchtower',
    material: 'snow_ramp_tread',
    minX: -21.6,
    maxX: -18.8,
    minZ: 13.6,
    maxZ: 26.6,
    startY: 0.0,
    endY: 3.2,
    axis: 'z-',
    colliderPrefix: 'wt_ramp_s_',
    curbHeight: 0.28,
    curbMaterial: 'snow_steel_truss',
  },
] as const;

function buildSnowRampSteps(
  prefix: string,
  zone: MapCollider['zone'],
  minX: number,
  maxX: number,
  count: number,
  stepHeight: number,
  capMaxY: number,
  startZ: number,
  direction: 1 | -1
): MapCollider[] {
  const steps: MapCollider[] = [];
  for (let i = 1; i <= count; i += 1) {
    const idx = String(i).padStart(2, '0');
    const maxY = Math.min(capMaxY, Math.round(stepHeight * i * 100) / 100);
    const minZ = direction === 1 ? startZ + (i - 1) : startZ - i;
    const maxZ = direction === 1 ? startZ + i : startZ - (i - 1);
    steps.push({
      id: `${prefix}${idx}`,
      zone,
      category: 'ramp',
      material: 'snow_ramp_tread',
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

// === B. Çapraz Köşe Askeri Üsler & L/S Çıkış Koridorları (13 × 2 = 26, 180° simetrik) ===
const SNOW_RED_BASE_COLLIDERS: readonly MapCollider[] = [
  { id: 'sb_base_gate_n_red', zone: 'spawn', category: 'wall', material: 'snow_spawn_red', minX: -41.5, maxX: -33.5, minY: 0.0, maxY: 3.8, minZ: -65.0, maxZ: -64.3 },
  { id: 'sb_base_s_w_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -52.5, maxX: -45.2, minY: 0.0, maxY: 3.8, minZ: -42.0, maxZ: -41.0 },
  { id: 'sb_base_s_e_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -40.6, maxX: -22.5, minY: 0.0, maxY: 3.8, minZ: -42.0, maxZ: -41.0 },
  { id: 'sb_base_e_n_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -23.5, maxX: -22.5, minY: 0.0, maxY: 3.8, minZ: -65.0, maxZ: -56.2 },
  { id: 'sb_base_e_s_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -23.5, maxX: -22.5, minY: 0.0, maxY: 3.8, minZ: -51.6, maxZ: -42.0 },
  { id: 'sb_base_l_baffle_s_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -47.5, maxX: -36.5, minY: 0.0, maxY: 3.4, minZ: -37.2, maxZ: -36.0 },
  { id: 'sb_base_l_wing_s_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -32.5, maxX: -31.5, minY: 0.0, maxY: 3.4, minZ: -41.0, maxZ: -34.5 },
  { id: 'sb_base_s_baffle_e_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -18.5, maxX: -17.3, minY: 0.0, maxY: 3.4, minZ: -60.2, maxZ: -44.5 },
  { id: 'sb_base_s_wing_e_red', zone: 'spawn', category: 'wall', material: 'snow_concrete_wall', minX: -17.3, maxX: -10.5, minY: 0.0, maxY: 3.4, minZ: -45.7, maxZ: -44.5 },
  { id: 'sb_base_barrier_in_red', zone: 'spawn', category: 'cover_med', material: 'snow_concrete_wall', minX: -49.8, maxX: -46.6, minY: 0.0, maxY: 1.4, minZ: -44.2, maxZ: -43.2 },
  { id: 'sb_base_crate_in_red', zone: 'spawn', category: 'cover_med', material: 'snow_wood_crate', minX: -26.2, maxX: -24.4, minY: 0.0, maxY: 1.35, minZ: -63.2, maxZ: -61.2 },
  { id: 'sb_road_cont_n_red', zone: 'bridge', category: 'wall', material: 'snow_container_navy', minX: -2.0, maxX: 4.5, minY: 0.0, maxY: 2.7, minZ: -56.5, maxZ: -53.8 },
  { id: 'sb_road_bar_n_red', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: 12.0, maxX: 17.5, minY: 0.0, maxY: 1.35, minZ: -49.5, maxZ: -48.5 },
];

const SNOW_BLUE_BASE_COLLIDERS: readonly MapCollider[] =
  SNOW_RED_BASE_COLLIDERS.map((box) =>
    mirror180(
      box,
      box.id.replace(/_red$/, '_blue'),
      box.material === 'snow_spawn_red' ? 'snow_spawn_blue' : undefined
    )
  );

// === C. Orta Çelik Kafes Köprü (Y=2.75m), Geçilebilir Hendek & İleri Komuta ===
const SNOW_TRENCH_NORTH: readonly MapCollider[] = [
  { id: 'trench_wall_w1_n', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: -16.0, maxX: -11.5, minY: 0.0, maxY: 1.25, minZ: -5.6, maxZ: -4.8 },
  { id: 'trench_wall_w2_n', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: -8.0, maxX: -4.4, minY: 0.0, maxY: 1.25, minZ: -5.6, maxZ: -4.8 },
  { id: 'trench_wall_e1_n', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: 4.4, maxX: 8.5, minY: 0.0, maxY: 1.25, minZ: -5.6, maxZ: -4.8 },
  { id: 'trench_wall_e2_n', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: 12.0, maxX: 16.0, minY: 0.0, maxY: 1.25, minZ: -5.6, maxZ: -4.8 },
];

const SNOW_MID_CMD_NORTH: readonly MapCollider[] = [
  { id: 'mid_cmd_main_n', zone: 'bridge', category: 'wall', material: 'snow_concrete_wall', minX: -7.5, maxX: 3.5, minY: 0.0, maxY: 3.6, minZ: -25.5, maxZ: -24.5 },
  { id: 'mid_cmd_wing_n', zone: 'bridge', category: 'wall', material: 'snow_concrete_wall', minX: 2.5, maxX: 3.5, minY: 0.0, maxY: 3.6, minZ: -29.2, maxZ: -25.5 },
  { id: 'mid_cmd_bar_n', zone: 'bridge', category: 'cover_med', material: 'snow_concrete_wall', minX: 6.5, maxX: 11.0, minY: 0.0, maxY: 1.3, minZ: -21.5, maxZ: -20.5 },
  { id: 'mid_cmd_sandbag_n', zone: 'bridge', category: 'cover_low', material: 'snow_sandbag', minX: -11.2, maxX: -7.8, minY: 0.0, maxY: 0.95, minZ: -12.0, maxZ: -11.0 },
];

const SNOW_BRIDGE_COLLIDERS: readonly MapCollider[] = [
  // Köprü Tabliyesi, Korkuluklar & 4 Taşıyıcı Ayak (7) — Alt boşluk Y: 0.0..2.40 m tamamen geçilebilir
  { id: 'bridge_deck', zone: 'bridge', category: 'catwalk', material: 'snow_asphalt_road', minX: -4.4, maxX: 4.4, minY: 2.4, maxY: 2.75, minZ: -4.8, maxZ: 4.8 },
  { id: 'bridge_curb_w', zone: 'bridge', category: 'cover_low', material: 'snow_steel_truss', minX: -4.8, maxX: -4.4, minY: 2.4, maxY: 3.65, minZ: -4.8, maxZ: 4.8 },
  { id: 'bridge_curb_e', zone: 'bridge', category: 'cover_low', material: 'snow_steel_truss', minX: 4.4, maxX: 4.8, minY: 2.4, maxY: 3.65, minZ: -4.8, maxZ: 4.8 },
  { id: 'bridge_pier_nw', zone: 'bridge', category: 'pillar', material: 'snow_steel_truss', minX: -4.8, maxX: -4.0, minY: 0.0, maxY: 2.4, minZ: -4.8, maxZ: -4.2 },
  { id: 'bridge_pier_ne', zone: 'bridge', category: 'pillar', material: 'snow_steel_truss', minX: 4.0, maxX: 4.8, minY: 0.0, maxY: 2.4, minZ: -4.8, maxZ: -4.2 },
  { id: 'bridge_pier_sw', zone: 'bridge', category: 'pillar', material: 'snow_steel_truss', minX: -4.8, maxX: -4.0, minY: 0.0, maxY: 2.4, minZ: 4.2, maxZ: 4.8 },
  { id: 'bridge_pier_se', zone: 'bridge', category: 'pillar', material: 'snow_steel_truss', minX: 4.0, maxX: 4.8, minY: 0.0, maxY: 2.4, minZ: 4.2, maxZ: 4.8 },
  // Kuzey & Güney Pürüzsüz Köprü Rampaları (22)
  ...buildSnowRampSteps('bridge_ramp_n_', 'bridge', -4.4, 4.4, 11, 0.25, 2.75, -15.8, 1),
  ...buildSnowRampSteps('bridge_ramp_s_', 'bridge', -4.4, 4.4, 11, 0.25, 2.75, 15.8, -1),
  // Hendek İstinat Duvarları & Köprü Altı Siperleri (10)
  ...SNOW_TRENCH_NORTH,
  ...SNOW_TRENCH_NORTH.map((box) => mirrorZ(box, box.id.replace(/_n$/, '_s'))),
  { id: 'trench_sandbag_w', zone: 'bridge', category: 'cover_low', material: 'snow_sandbag', minX: -7.4, maxX: -6.2, minY: 0.0, maxY: 0.92, minZ: -1.5, maxZ: 1.5 },
  { id: 'trench_sandbag_e', zone: 'bridge', category: 'cover_low', material: 'snow_sandbag', minX: 6.2, maxX: 7.4, minY: 0.0, maxY: 0.92, minZ: -1.5, maxZ: 1.5 },
  // Kuzey & Güney İleri Komuta Yapıları (8)
  ...SNOW_MID_CMD_NORTH,
  ...SNOW_MID_CMD_NORTH.map((box) => mirror180(box, box.id.replace(/_n$/, '_s'))),
];

// === D. Batı Bölgesi — Radar Kulesi, Konteyner Labirenti & Operasyon Helipadi (27) ===
const SNOW_WEST_COLLIDERS: readonly MapCollider[] = [
  // Radar Kulesi (6)
  { id: 'radar_leg_nw', zone: 'radar', category: 'pillar', material: 'snow_steel_truss', minX: -41.8, maxX: -40.6, minY: 0.0, maxY: 11.5, minZ: -27.8, maxZ: -26.6 },
  { id: 'radar_leg_ne', zone: 'radar', category: 'pillar', material: 'snow_steel_truss', minX: -35.4, maxX: -34.2, minY: 0.0, maxY: 11.5, minZ: -27.8, maxZ: -26.6 },
  { id: 'radar_leg_sw', zone: 'radar', category: 'pillar', material: 'snow_steel_truss', minX: -41.8, maxX: -40.6, minY: 0.0, maxY: 11.5, minZ: -21.4, maxZ: -20.2 },
  { id: 'radar_leg_se', zone: 'radar', category: 'pillar', material: 'snow_steel_truss', minX: -35.4, maxX: -34.2, minY: 0.0, maxY: 11.5, minZ: -21.4, maxZ: -20.2 },
  { id: 'radar_wall_w', zone: 'radar', category: 'wall', material: 'snow_concrete_wall', minX: -52.5, maxX: -43.5, minY: 0.0, maxY: 3.0, minZ: -31.5, maxZ: -30.5 },
  { id: 'radar_crate_e', zone: 'radar', category: 'cover_med', material: 'snow_wood_crate', minX: -31.5, maxX: -29.5, minY: 0.0, maxY: 1.35, minZ: -25.0, maxZ: -23.0 },

  // Sıkışık Konteyner Labirenti (14 — içi geçilebilir tünel konteyner dahil)
  { id: 'lab_cont_1_red', zone: 'radar', category: 'wall', material: 'snow_container_red', minX: -48.0, maxX: -42.0, minY: 0.0, maxY: 2.7, minZ: -13.0, maxZ: -10.3 },
  { id: 'lab_cont_2_navy', zone: 'radar', category: 'wall', material: 'snow_container_navy', minX: -48.0, maxX: -42.0, minY: 2.7, maxY: 5.4, minZ: -13.0, maxZ: -10.3 },
  { id: 'lab_cont_3_navy', zone: 'radar', category: 'wall', material: 'snow_container_navy', minX: -38.5, maxX: -35.8, minY: 0.0, maxY: 2.7, minZ: -14.0, maxZ: -7.5 },
  { id: 'lab_cont_4_red', zone: 'radar', category: 'wall', material: 'snow_container_red', minX: -32.5, maxX: -29.8, minY: 0.0, maxY: 2.7, minZ: -11.0, maxZ: -4.5 },
  { id: 'lab_tun_w', zone: 'radar', category: 'wall', material: 'snow_container_navy', minX: -40.2, maxX: -39.9, minY: 0.0, maxY: 2.6, minZ: -2.5, maxZ: 4.5 },
  { id: 'lab_tun_e', zone: 'radar', category: 'wall', material: 'snow_container_navy', minX: -37.5, maxX: -37.2, minY: 0.0, maxY: 2.6, minZ: -2.5, maxZ: 4.5 },
  { id: 'lab_tun_roof', zone: 'radar', category: 'ceiling', material: 'snow_container_navy', minX: -40.2, maxX: -37.2, minY: 2.6, maxY: 2.9, minZ: -2.5, maxZ: 4.5 },
  { id: 'lab_cont_5_red', zone: 'radar', category: 'wall', material: 'snow_container_red', minX: -48.5, maxX: -45.8, minY: 0.0, maxY: 2.7, minZ: -4.0, maxZ: 3.0 },
  { id: 'lab_cont_6_navy', zone: 'radar', category: 'wall', material: 'snow_container_navy', minX: -33.5, maxX: -28.0, minY: 0.0, maxY: 2.7, minZ: 3.5, maxZ: 6.2 },
  { id: 'lab_cont_7_red', zone: 'helipad', category: 'wall', material: 'snow_container_red', minX: -45.0, maxX: -39.0, minY: 0.0, maxY: 2.7, minZ: 9.5, maxZ: 12.2 },
  { id: 'lab_cont_8_navy', zone: 'helipad', category: 'wall', material: 'snow_container_navy', minX: -45.0, maxX: -39.0, minY: 2.7, maxY: 5.4, minZ: 9.5, maxZ: 12.2 },
  { id: 'lab_cont_9_red', zone: 'helipad', category: 'wall', material: 'snow_container_red', minX: -34.5, maxX: -31.8, minY: 0.0, maxY: 2.7, minZ: 12.0, maxZ: 18.5 },
  { id: 'lab_crate_mid', zone: 'radar', category: 'cover_med', material: 'snow_wood_crate', minX: -44.0, maxX: -42.2, minY: 0.0, maxY: 1.35, minZ: 3.2, maxZ: 4.8 },
  { id: 'lab_sandbag_s', zone: 'helipad', category: 'cover_low', material: 'snow_sandbag', minX: -39.2, maxX: -36.2, minY: 0.0, maxY: 0.95, minZ: 17.5, maxZ: 18.5 },

  // Güneybatı Operasyon Helikopter Pisti (7)
  { id: 'heli_wall_s', zone: 'helipad', category: 'wall', material: 'snow_concrete_wall', minX: -52.5, maxX: -26.0, minY: 0.0, maxY: 3.0, minZ: 51.0, maxZ: 52.0 },
  { id: 'heli_wall_es', zone: 'helipad', category: 'wall', material: 'snow_concrete_wall', minX: -27.0, maxX: -26.0, minY: 0.0, maxY: 3.0, minZ: 40.0, maxZ: 51.0 },
  { id: 'heli_wall_en', zone: 'helipad', category: 'wall', material: 'snow_concrete_wall', minX: -27.0, maxX: -26.0, minY: 0.0, maxY: 3.0, minZ: 27.0, maxZ: 33.0 },
  { id: 'heli_cont_navy_1', zone: 'helipad', category: 'wall', material: 'snow_container_navy', minX: -35.0, maxX: -28.6, minY: 0.0, maxY: 2.7, minZ: 44.2, maxZ: 46.9 },
  { id: 'heli_cont_red_top', zone: 'helipad', category: 'wall', material: 'snow_container_red', minX: -35.0, maxX: -28.6, minY: 2.7, maxY: 5.4, minZ: 44.2, maxZ: 46.9 },
  { id: 'heli_cont_red_2', zone: 'helipad', category: 'wall', material: 'snow_container_red', minX: -35.0, maxX: -28.6, minY: 0.0, maxY: 2.7, minZ: 46.9, maxZ: 49.6 },
  { id: 'heli_barrier_sw', zone: 'helipad', category: 'cover_med', material: 'snow_concrete_wall', minX: -22.5, maxX: -18.5, minY: 0.0, maxY: 1.35, minZ: 43.5, maxZ: 44.5 },
];

// === E. Batı-Orta Gözetleme Kulesi + Yükseltilmiş Geçit (Y=3.20m) + 2 Katlı Karakol & Çift Rampa ===
const SNOW_WATCHTOWER_COLLIDERS: readonly MapCollider[] = [
  // Gözetleme Kulesi (15)
  { id: 'wt_leg_nw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -24.0, maxX: -23.4, minY: 0.0, maxY: 2.9, minZ: 8.0, maxZ: 8.6 },
  { id: 'wt_leg_ne', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -19.0, maxX: -18.4, minY: 0.0, maxY: 2.9, minZ: 8.0, maxZ: 8.6 },
  { id: 'wt_leg_sw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -24.0, maxX: -23.4, minY: 0.0, maxY: 2.9, minZ: 13.0, maxZ: 13.6 },
  { id: 'wt_leg_se', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -19.0, maxX: -18.4, minY: 0.0, maxY: 2.9, minZ: 13.0, maxZ: 13.6 },
  { id: 'wt_deck', zone: 'watchtower', category: 'catwalk', material: 'snow_catwalk_grate', minX: -24.0, maxX: -18.4, minY: 2.9, maxY: 3.2, minZ: 8.0, maxZ: 13.6 },
  { id: 'wt_rail_w', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -24.0, maxX: -23.6, minY: 3.2, maxY: 4.1, minZ: 8.0, maxZ: 13.6 },
  { id: 'wt_rail_e', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -18.8, maxX: -18.4, minY: 3.2, maxY: 4.1, minZ: 8.0, maxZ: 13.6 },
  { id: 'wt_rail_nw', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -23.6, maxX: -22.6, minY: 3.2, maxY: 4.1, minZ: 8.0, maxZ: 8.4 },
  { id: 'wt_rail_ne', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -19.8, maxX: -18.8, minY: 3.2, maxY: 4.1, minZ: 8.0, maxZ: 8.4 },
  { id: 'wt_rail_sw', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -23.6, maxX: -21.6, minY: 3.2, maxY: 4.1, minZ: 13.2, maxZ: 13.6 },
  { id: 'wt_post_nw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -24.0, maxX: -23.7, minY: 4.1, maxY: 5.8, minZ: 8.0, maxZ: 8.3 },
  { id: 'wt_post_ne', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -18.7, maxX: -18.4, minY: 4.1, maxY: 5.8, minZ: 8.0, maxZ: 8.3 },
  { id: 'wt_post_sw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -24.0, maxX: -23.7, minY: 4.1, maxY: 5.8, minZ: 13.3, maxZ: 13.6 },
  { id: 'wt_post_se', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -18.7, maxX: -18.4, minY: 4.1, maxY: 5.8, minZ: 13.3, maxZ: 13.6 },
  { id: 'wt_roof', zone: 'watchtower', category: 'ceiling', material: 'snow_steel_truss', minX: -24.4, maxX: -18.0, minY: 5.8, maxY: 6.2, minZ: 7.6, maxZ: 14.0 },

  // Yüksek Çelik Geçit (7 — taşıyıcı ayaklar hendek Z[-4.8..+4.8] dışında!)
  { id: 'wt_catwalk_deck', zone: 'watchtower', category: 'catwalk', material: 'snow_catwalk_grate', minX: -22.6, maxX: -19.8, minY: 2.9, maxY: 3.2, minZ: -7.6, maxZ: 8.0 },
  { id: 'wt_catwalk_rail_w', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -22.6, maxX: -22.3, minY: 3.2, maxY: 4.1, minZ: -8.2, maxZ: 8.4 },
  { id: 'wt_catwalk_rail_e', zone: 'watchtower', category: 'cover_low', material: 'snow_steel_truss', minX: -20.1, maxX: -19.8, minY: 3.2, maxY: 4.1, minZ: -8.2, maxZ: 8.4 },
  { id: 'wt_catwalk_pier_nw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -22.6, maxX: -22.0, minY: 0.0, maxY: 2.9, minZ: -6.4, maxZ: -5.8 },
  { id: 'wt_catwalk_pier_ne', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -20.4, maxX: -19.8, minY: 0.0, maxY: 2.9, minZ: -6.4, maxZ: -5.8 },
  { id: 'wt_catwalk_pier_sw', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -22.6, maxX: -22.0, minY: 0.0, maxY: 2.9, minZ: 5.8, maxZ: 6.4 },
  { id: 'wt_catwalk_pier_se', zone: 'watchtower', category: 'pillar', material: 'snow_steel_truss', minX: -20.4, maxX: -19.8, minY: 0.0, maxY: 2.9, minZ: 5.8, maxZ: 6.4 },

  // 2 Katlı Beton Karakol (16)
  { id: 'gh_wall_w', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -24.4, maxX: -23.8, minY: 0.0, maxY: 2.9, minZ: -14.0, maxZ: -7.6 },
  { id: 'gh_wall_en', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -18.2, maxX: -17.6, minY: 0.0, maxY: 2.9, minZ: -14.0, maxZ: -12.2 },
  { id: 'gh_wall_es', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -18.2, maxX: -17.6, minY: 0.0, maxY: 2.9, minZ: -9.4, maxZ: -7.6 },
  { id: 'gh_wall_sw', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -23.8, maxX: -22.6, minY: 0.0, maxY: 2.9, minZ: -8.2, maxZ: -7.6 },
  { id: 'gh_wall_se', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -19.8, maxX: -18.2, minY: 0.0, maxY: 2.9, minZ: -8.2, maxZ: -7.6 },
  { id: 'gh_wall_nw', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -23.8, maxX: -19.8, minY: 0.0, maxY: 2.9, minZ: -14.0, maxZ: -13.4 },
  { id: 'gh_wall_ne', zone: 'watchtower', category: 'wall', material: 'snow_bunker_wall', minX: -19.8, maxX: -18.2, minY: 0.0, maxY: 2.9, minZ: -14.0, maxZ: -13.4 },
  { id: 'gh_deck', zone: 'watchtower', category: 'catwalk', material: 'snow_concrete_wall', minX: -24.4, maxX: -17.6, minY: 2.9, maxY: 3.2, minZ: -14.0, maxZ: -7.6 },
  { id: 'gh_para_w', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -24.4, maxX: -23.8, minY: 3.2, maxY: 4.15, minZ: -14.0, maxZ: -7.6 },
  { id: 'gh_para_en', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -18.2, maxX: -17.6, minY: 3.2, maxY: 4.15, minZ: -14.0, maxZ: -12.2 },
  { id: 'gh_para_es', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -18.2, maxX: -17.6, minY: 3.2, maxY: 4.15, minZ: -9.4, maxZ: -7.6 },
  { id: 'gh_para_sw', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -23.8, maxX: -22.6, minY: 3.2, maxY: 4.15, minZ: -8.2, maxZ: -7.6 },
  { id: 'gh_para_se', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -19.8, maxX: -18.2, minY: 3.2, maxY: 4.15, minZ: -8.2, maxZ: -7.6 },
  { id: 'gh_para_nw', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -23.8, maxX: -22.6, minY: 3.2, maxY: 4.15, minZ: -14.0, maxZ: -13.4 },
  { id: 'gh_para_ne', zone: 'watchtower', category: 'cover_low', material: 'snow_concrete_wall', minX: -19.8, maxX: -18.2, minY: 3.2, maxY: 4.15, minZ: -14.0, maxZ: -13.4 },
  { id: 'gh_crate_base', zone: 'watchtower', category: 'cover_med', material: 'snow_wood_crate', minX: -16.8, maxX: -14.8, minY: 0.0, maxY: 1.35, minZ: -14.8, maxZ: -12.8 },

  // 2 Pürüzsüz Eğimli Çelik Rampa (13 + 13 = 26)
  ...buildSnowRampSteps('wt_ramp_s_', 'watchtower', -21.6, -18.8, 13, 0.25, 3.2, 26.6, -1),
  ...buildSnowRampSteps('gh_ramp_n_', 'watchtower', -22.6, -19.8, 13, 0.25, 3.2, -27.0, 1),
];

// === F. Doğu 8 Odalı Dar Beton Askeri Sığınak Kompleksi (X[+16, +48], Z[-32, +32]) ===
const SNOW_BUNKER_COLLIDERS: readonly MapCollider[] = [
  // Zemin (1)
  { id: 'bunker_floor_slab', zone: 'bunker', category: 'floor', material: 'snow_bunker_floor', minX: 16.0, maxX: 48.0, minY: 0.0, maxY: 0.04, minZ: -32.0, maxZ: 32.0 },

  // Dış Duvarlar & 7 Zırhlı Kapı Lentosu (18)
  { id: 'bunker_wall_n1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 23.0, minY: 0.04, maxY: 4.8, minZ: -32.0, maxZ: -30.8 },
  { id: 'bunker_lintel_nw', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 23.0, maxX: 27.0, minY: 3.4, maxY: 4.8, minZ: -32.0, maxZ: -30.8 },
  { id: 'bunker_wall_n2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 27.0, maxX: 39.0, minY: 0.04, maxY: 4.8, minZ: -32.0, maxZ: -30.8 },
  { id: 'bunker_lintel_ne', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 39.0, maxX: 43.0, minY: 3.4, maxY: 4.8, minZ: -32.0, maxZ: -30.8 },
  { id: 'bunker_wall_n3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 43.0, maxX: 48.0, minY: 0.04, maxY: 4.8, minZ: -32.0, maxZ: -30.8 },
  { id: 'bunker_wall_s1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 23.0, minY: 0.04, maxY: 4.8, minZ: 30.8, maxZ: 32.0 },
  { id: 'bunker_lintel_sw', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 23.0, maxX: 27.0, minY: 3.4, maxY: 4.8, minZ: 30.8, maxZ: 32.0 },
  { id: 'bunker_wall_s2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 27.0, maxX: 39.0, minY: 0.04, maxY: 4.8, minZ: 30.8, maxZ: 32.0 },
  { id: 'bunker_lintel_se', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 39.0, maxX: 43.0, minY: 3.4, maxY: 4.8, minZ: 30.8, maxZ: 32.0 },
  { id: 'bunker_wall_s3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 43.0, maxX: 48.0, minY: 0.04, maxY: 4.8, minZ: 30.8, maxZ: 32.0 },
  { id: 'bunker_wall_e', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 46.8, maxX: 48.0, minY: 0.04, maxY: 4.8, minZ: -30.8, maxZ: 30.8 },
  { id: 'bunker_wall_w1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 0.04, maxY: 4.8, minZ: -30.8, maxZ: -14.0 },
  { id: 'bunker_lintel_wn', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 3.4, maxY: 4.8, minZ: -14.0, maxZ: -10.0 },
  { id: 'bunker_wall_w2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 0.04, maxY: 4.8, minZ: -10.0, maxZ: -2.0 },
  { id: 'bunker_lintel_wc', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 3.4, maxY: 4.8, minZ: -2.0, maxZ: 2.0 },
  { id: 'bunker_wall_w3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 0.04, maxY: 4.8, minZ: 2.0, maxZ: 10.0 },
  { id: 'bunker_lintel_ws', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 3.4, maxY: 4.8, minZ: 10.0, maxZ: 14.0 },
  { id: 'bunker_wall_w4', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 16.0, maxX: 17.2, minY: 0.04, maxY: 4.8, minZ: 14.0, maxZ: 30.8 },

  // 8 Odalı İç Bölme Duvarları (17 — güney iç dar köşe perdesi dahil)
  { id: 'bunker_spine_1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 31.6, maxX: 32.4, minY: 0.04, maxY: 4.8, minZ: -30.8, maxZ: -24.0 },
  { id: 'bunker_spine_2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 31.6, maxX: 32.4, minY: 0.04, maxY: 4.8, minZ: -20.4, maxZ: -8.8 },
  { id: 'bunker_spine_3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 31.6, maxX: 32.4, minY: 0.04, maxY: 4.8, minZ: -5.2, maxZ: 5.2 },
  { id: 'bunker_spine_4', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 31.6, maxX: 32.4, minY: 0.04, maxY: 4.8, minZ: 8.8, maxZ: 20.4 },
  { id: 'bunker_spine_5', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 31.6, maxX: 32.4, minY: 0.04, maxY: 4.8, minZ: 24.0, maxZ: 30.8 },
  { id: 'bunker_div_n1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 17.2, maxX: 22.2, minY: 0.04, maxY: 4.8, minZ: -16.4, maxZ: -15.6 },
  { id: 'bunker_div_n2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 25.8, maxX: 31.6, minY: 0.04, maxY: 4.8, minZ: -16.4, maxZ: -15.6 },
  { id: 'bunker_div_n3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 32.4, maxX: 37.8, minY: 0.04, maxY: 4.8, minZ: -16.4, maxZ: -15.6 },
  { id: 'bunker_div_n4', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 41.4, maxX: 46.8, minY: 0.04, maxY: 4.8, minZ: -16.4, maxZ: -15.6 },
  { id: 'bunker_div_s1', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 17.2, maxX: 22.2, minY: 0.04, maxY: 4.8, minZ: 15.6, maxZ: 16.4 },
  { id: 'bunker_div_s2', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 25.8, maxX: 31.6, minY: 0.04, maxY: 4.8, minZ: 15.6, maxZ: 16.4 },
  { id: 'bunker_div_s3', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 32.4, maxX: 37.8, minY: 0.04, maxY: 4.8, minZ: 15.6, maxZ: 16.4 },
  { id: 'bunker_div_s4', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 41.4, maxX: 46.8, minY: 0.04, maxY: 4.8, minZ: 15.6, maxZ: 16.4 },
  { id: 'bunker_div_ce', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 36.0, maxX: 46.8, minY: 0.04, maxY: 4.8, minZ: -0.4, maxZ: 0.4 },
  { id: 'bunker_center_island', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 22.4, maxX: 25.6, minY: 0.04, maxY: 2.5, minZ: -2.4, maxZ: 2.4 },
  { id: 'bunker_screen_n', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 26.0, maxX: 26.8, minY: 0.04, maxY: 3.6, minZ: -26.0, maxZ: -23.0 },
  { id: 'bunker_screen_s', zone: 'bunker', category: 'wall', material: 'snow_bunker_wall', minX: 26.0, maxX: 26.8, minY: 0.04, maxY: 3.6, minZ: 23.0, maxZ: 26.0 },

  // İç & Dış Taktik Siperler + Tavan Kirişleri (17)
  { id: 'bunker_desk_1', zone: 'bunker', category: 'cover_med', material: 'snow_steel_truss', minX: 38.0, maxX: 43.2, minY: 0.04, maxY: 1.15, minZ: -25.5, maxZ: -24.0 },
  { id: 'bunker_desk_2', zone: 'bunker', category: 'cover_med', material: 'snow_steel_truss', minX: 38.0, maxX: 43.2, minY: 0.04, maxY: 1.15, minZ: -9.2, maxZ: -7.6 },
  { id: 'bunker_desk_3', zone: 'bunker', category: 'cover_med', material: 'snow_steel_truss', minX: 38.0, maxX: 43.2, minY: 0.04, maxY: 1.15, minZ: 7.6, maxZ: 9.2 },
  { id: 'bunker_desk_4', zone: 'bunker', category: 'cover_med', material: 'snow_steel_truss', minX: 38.0, maxX: 43.2, minY: 0.04, maxY: 1.15, minZ: 24.0, maxZ: 25.5 },
  { id: 'bunker_crate_nw', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 21.6, maxX: 24.2, minY: 0.04, maxY: 1.35, minZ: -24.2, maxZ: -22.5 },
  { id: 'bunker_crate_sw', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 21.6, maxX: 24.2, minY: 0.04, maxY: 1.35, minZ: 22.5, maxZ: 24.2 },
  { id: 'bunker_crate_ne', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 35.2, maxX: 37.4, minY: 0.04, maxY: 1.35, minZ: -13.6, maxZ: -12.0 },
  { id: 'bunker_crate_se', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 35.2, maxX: 37.4, minY: 0.04, maxY: 1.35, minZ: 12.0, maxZ: 13.6 },
  { id: 'bunker_sandbag_nw', zone: 'bunker', category: 'cover_low', material: 'snow_sandbag', minX: 19.2, maxX: 22.0, minY: 0.04, maxY: 0.95, minZ: -12.5, maxZ: -11.5 },
  { id: 'bunker_sandbag_sw', zone: 'bunker', category: 'cover_low', material: 'snow_sandbag', minX: 19.2, maxX: 22.0, minY: 0.04, maxY: 0.95, minZ: 11.5, maxZ: 12.5 },
  { id: 'bunker_sandbag_c', zone: 'bunker', category: 'cover_low', material: 'snow_sandbag', minX: 34.2, maxX: 35.2, minY: 0.04, maxY: 0.95, minZ: -4.8, maxZ: -1.8 },
  { id: 'bunker_roof_n', zone: 'bunker', category: 'ceiling', material: 'snow_bunker_wall', minX: 16.0, maxX: 48.0, minY: 4.8, maxY: 5.2, minZ: -32.0, maxZ: -26.0 },
  { id: 'bunker_roof_s', zone: 'bunker', category: 'ceiling', material: 'snow_bunker_wall', minX: 16.0, maxX: 48.0, minY: 4.8, maxY: 5.2, minZ: 26.0, maxZ: 32.0 },
  { id: 'bunker_roof_e', zone: 'bunker', category: 'ceiling', material: 'snow_bunker_wall', minX: 41.5, maxX: 48.0, minY: 4.8, maxY: 5.2, minZ: -26.0, maxZ: 26.0 },
  { id: 'bunker_roof_c', zone: 'bunker', category: 'ceiling', material: 'snow_bunker_wall', minX: 16.0, maxX: 41.5, minY: 4.8, maxY: 5.2, minZ: -3.0, maxZ: 3.0 },
  { id: 'bunker_ext_crate_n', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 12.4, maxX: 14.8, minY: 0.0, maxY: 1.35, minZ: -26.0, maxZ: -23.5 },
  { id: 'bunker_ext_crate_s', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 12.4, maxX: 14.8, minY: 0.0, maxY: 1.35, minZ: 23.5, maxZ: 26.0 },
];

/**
 * KARLI ASKERİ ÜS — 230 çakışmasız AABB çarpışma ve sahne kutusu (105×130 m).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §3.3
 */
export const SNOW_BASE_MAP_COLLIDERS: readonly MapCollider[] = [
  // === A. Dış Kabuk (5) ===
  { id: 'snow_shell_floor', zone: 'shell', category: 'floor', material: 'snow_ground', minX: -53.5, maxX: 53.5, minY: -0.6, maxY: 0.0, minZ: -66.0, maxZ: 66.0 },
  { id: 'snow_shell_wall_w', zone: 'shell', category: 'wall', material: 'snow_concrete_wall', minX: -53.5, maxX: -52.5, minY: 0.0, maxY: 4.2, minZ: -65.0, maxZ: 65.0 },
  { id: 'snow_shell_wall_e', zone: 'shell', category: 'wall', material: 'snow_concrete_wall', minX: 52.5, maxX: 53.5, minY: 0.0, maxY: 4.2, minZ: -65.0, maxZ: 65.0 },
  { id: 'snow_shell_wall_n', zone: 'shell', category: 'wall', material: 'snow_concrete_wall', minX: -53.5, maxX: 53.5, minY: 0.0, maxY: 4.2, minZ: -66.0, maxZ: -65.0 },
  { id: 'snow_shell_wall_s', zone: 'shell', category: 'wall', material: 'snow_concrete_wall', minX: -53.5, maxX: 53.5, minY: 0.0, maxY: 4.2, minZ: 65.0, maxZ: 66.0 },

  // === B. Çapraz Köşe Askeri Üsler & Kuzeydoğu Cephane Yolu (26 + 4 + 4 = 34) ===
  ...SNOW_RED_BASE_COLLIDERS,
  ...SNOW_BLUE_BASE_COLLIDERS,
  { id: 'sb_ne_cont_red', zone: 'bunker', category: 'wall', material: 'snow_container_red', minX: 26.0, maxX: 32.0, minY: 0.0, maxY: 2.7, minZ: -54.5, maxZ: -51.8 },
  { id: 'sb_ne_cont_navy', zone: 'bunker', category: 'wall', material: 'snow_container_navy', minX: 38.0, maxX: 44.0, minY: 0.0, maxY: 2.7, minZ: -48.0, maxZ: -45.3 },
  { id: 'sb_ne_sandbag', zone: 'bunker', category: 'cover_low', material: 'snow_sandbag', minX: 18.0, maxX: 21.5, minY: 0.0, maxY: 0.95, minZ: -40.5, maxZ: -39.5 },
  { id: 'sb_ne_crate', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 45.0, maxX: 47.4, minY: 0.0, maxY: 1.35, minZ: -42.0, maxZ: -40.2 },
  { id: 'sb_east_barrier_w', zone: 'bunker', category: 'cover_med', material: 'snow_concrete_wall', minX: 48.0, maxX: 48.9, minY: 0.0, maxY: 1.35, minZ: -21.0, maxZ: -17.0 },
  { id: 'sb_east_sandbag_e', zone: 'bunker', category: 'cover_low', material: 'snow_sandbag', minX: 51.4, maxX: 52.5, minY: 0.0, maxY: 0.95, minZ: -6.0, maxZ: -2.0 },
  { id: 'sb_east_crate_w', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 48.0, maxX: 49.4, minY: 0.0, maxY: 1.35, minZ: 14.0, maxZ: 15.4 },
  { id: 'sb_east_crate_e', zone: 'bunker', category: 'cover_med', material: 'snow_wood_crate', minX: 51.1, maxX: 52.5, minY: 0.0, maxY: 1.35, minZ: 20.0, maxZ: 21.4 },

  ...SNOW_BRIDGE_COLLIDERS,
  ...SNOW_WEST_COLLIDERS,
  ...SNOW_WATCHTOWER_COLLIDERS,
  ...SNOW_BUNKER_COLLIDERS,
] as const;

/**
 * KARLI ASKERİ ÜS — 16 Çapraz Köşe Takım Doğuş Noktası (8 Kırmızı NW, 8 Mavi SE — 4v4 / 6v6, 0 LOS).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §3.4
 */
export const SNOW_BASE_SPAWN_POINTS: readonly SpawnPoint[] = [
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
 * KARLI ASKERİ ÜS — 38 2.5D Çok Katlı Bot Devriye Noktası (zemin + Y=0.04m sığınak + Y=2.75m köprü + Y=3.2m catwalk).
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §3.5
 */
export const SNOW_BASE_PATROL_WAYPOINTS: readonly MapPatrolWaypoint[] = [
  // Üs & Bağlantı Yolları (north_road / south_road, 8)
  { id: 'wp_sb_north_gate', lane: 'north_road', x: -43.0, y: 0.0, z: -39.0 },
  { id: 'wp_sb_north_l', lane: 'north_road', x: -49.5, y: 0.0, z: -34.5 },
  { id: 'wp_sb_north_e_gate', lane: 'north_road', x: -20.5, y: 0.0, z: -54.0 },
  { id: 'wp_sb_north_road', lane: 'north_road', x: 10.0, y: 0.0, z: -56.0 },
  { id: 'wp_sb_south_gate', lane: 'south_road', x: 43.0, y: 0.0, z: 39.0 },
  { id: 'wp_sb_south_l', lane: 'south_road', x: 49.5, y: 0.0, z: 34.5 },
  { id: 'wp_sb_south_w_gate', lane: 'south_road', x: 20.5, y: 0.0, z: 54.0 },
  { id: 'wp_sb_south_road', lane: 'south_road', x: -10.0, y: 0.0, z: 56.0 },

  // Batı Radar, Konteyner Labirenti & Helipad (west_flank, 10)
  { id: 'wp_sb_radar', lane: 'west_flank', x: -38.0, y: 0.0, z: -24.0 },
  { id: 'wp_sb_lab_nw', lane: 'west_flank', x: -44.0, y: 0.0, z: -16.5 },
  { id: 'wp_sb_lab_tunnel', lane: 'west_flank', x: -38.7, y: 0.0, z: 1.0 },
  { id: 'wp_sb_lab_mid_e', lane: 'west_flank', x: -34.5, y: 0.0, z: -1.0 },
  { id: 'wp_sb_lab_mid_w', lane: 'west_flank', x: -42.0, y: 0.0, z: 6.5 },
  { id: 'wp_sb_lab_south', lane: 'west_flank', x: -36.0, y: 0.0, z: 15.0 },
  { id: 'wp_sb_helipad', lane: 'west_flank', x: -39.0, y: 0.0, z: 38.0 },
  { id: 'wp_sb_heli_gate', lane: 'west_flank', x: -22.5, y: 0.0, z: 36.5 },
  { id: 'wp_sb_heli_n', lane: 'west_flank', x: -29.0, y: 0.0, z: 26.0 },
  { id: 'wp_sb_heli_nw', lane: 'west_flank', x: -46.0, y: 0.0, z: 24.0 },

  // Orta Köprü & Çukur Hendek (center_bridge, 7)
  { id: 'wp_sb_bridge_n', lane: 'center_bridge', x: 0.0, y: 0.0, z: -18.5 },
  { id: 'wp_sb_bridge_top', lane: 'center_bridge', x: 0.0, y: 2.75, z: 0.0 },
  { id: 'wp_sb_bridge_under', lane: 'center_bridge', x: 0.0, y: 0.0, z: 0.0 },
  { id: 'wp_sb_bridge_s', lane: 'center_bridge', x: 0.0, y: 0.0, z: 18.5 },
  { id: 'wp_sb_trench_w', lane: 'center_bridge', x: -10.0, y: 0.0, z: 0.0 },
  { id: 'wp_sb_trench_e', lane: 'center_bridge', x: 10.0, y: 0.0, z: 0.0 },
  { id: 'wp_sb_trench_bunker', lane: 'center_bridge', x: 14.5, y: 0.0, z: 0.0 },

  // Gözetleme Kulesi / Catwalk / Karakol (catwalk_high, 5)
  { id: 'wp_sb_gh_ramp_base', lane: 'catwalk_high', x: -21.2, y: 0.0, z: -28.5 },
  { id: 'wp_sb_gh_top', lane: 'catwalk_high', x: -21.2, y: 3.2, z: -10.8 },
  { id: 'wp_sb_catwalk_mid', lane: 'catwalk_high', x: -21.2, y: 3.2, z: 0.0 },
  { id: 'wp_sb_wt_top', lane: 'catwalk_high', x: -21.2, y: 3.2, z: 10.8 },
  { id: 'wp_sb_wt_ramp_base', lane: 'catwalk_high', x: -19.8, y: 0.0, z: 28.0 },

  // Doğu 8 Odalı Beton Sığınak (east_bunker, 8)
  { id: 'wp_sb_bunk_nw', lane: 'east_bunker', x: 25.0, y: 0.04, z: -24.0 },
  { id: 'wp_sb_bunk_ne', lane: 'east_bunker', x: 40.0, y: 0.04, z: -24.0 },
  { id: 'wp_sb_bunk_mid_nw', lane: 'east_bunker', x: 25.0, y: 0.04, z: -10.0 },
  { id: 'wp_sb_bunk_mid_ne', lane: 'east_bunker', x: 38.0, y: 0.04, z: -8.0 },
  { id: 'wp_sb_bunk_mid_w', lane: 'east_bunker', x: 20.0, y: 0.04, z: 0.0 },
  { id: 'wp_sb_bunk_mid_se', lane: 'east_bunker', x: 38.0, y: 0.04, z: 8.0 },
  { id: 'wp_sb_bunk_sw', lane: 'east_bunker', x: 25.0, y: 0.04, z: 24.0 },
  { id: 'wp_sb_bunk_se', lane: 'east_bunker', x: 40.0, y: 0.04, z: 24.0 },
] as const;

/**
 * KARLI ASKERİ ÜS — Bayrak Taşıma (CTF) hedef koordinatları.
 * Kaynak: design/V1_8_0_CTF_AND_VARIANTS_SPEC.md §3.2
 */
export const SNOW_BASE_FUTURE_OBJECTIVES: Readonly<MapFutureObjectives> = {
  ctf: {
    flagRed: { id: 'ctf_flag_red', x: -37.5, y: 0.0, z: -53.0, radiusMeters: 2.0 },
    flagBlue: { id: 'ctf_flag_blue', x: 37.5, y: 0.0, z: 53.0, radiusMeters: 2.0 },
    escapeNorth: { id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -31.5, widthMeters: 5.0, lengthMeters: 28.0 },
    escapeSouth: { id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 31.5, widthMeters: 5.0, lengthMeters: 28.0 },
  },
} as const;
