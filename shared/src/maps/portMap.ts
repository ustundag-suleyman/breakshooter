import { getHeliIntroPads, PORT_HELI_INTRO_CONFIG } from '../constants.js';
import type {
  HeliIntroPhase,
  HeliIntroPose,
  MapBounds,
  MapCollider,
  MapFutureObjectives,
  MapId,
  MapPatrolWaypoint,
  SpawnPoint,
  TeamId,
  Vec3,
} from '../types.js';

/**
 * TERK EDİLMİŞ LİMAN (abandoned_port) oynanabilir sınırları: 96.0 m × 115.0 m, Y: [0.0, 16.0] m.
 * Kaynak: design/PORT_MAP_SPEC.md §1
 */
export const PORT_MAP_BOUNDS: Readonly<MapBounds> = {
  minX: -48.0,
  maxX: 48.0,
  minY: 0.0,
  maxY: 16.0,
  minZ: -57.5,
  maxZ: 57.5,
} as const;

/**
 * TERK EDİLMİŞ LİMAN — 297 çakışmasız, %100 Z-simetrik AABB çarpışma ve sahne kutusu.
 * (Helikopterle iple iniş için spawn tavanları kaldırılmıştır.)
 * Kaynak: design/PORT_MAP_SPEC.md §4
 */
export const PORT_MAP_COLLIDERS: readonly MapCollider[] = [
  { id: 'port_shell_floor', zone: 'shell', category: 'floor', material: 'port_asphalt_yard', minX: -48.6, maxX: 48.6, minY: -0.6, maxY: 0.0, minZ: -58.1, maxZ: 58.1 },
  { id: 'port_shell_wall_n', zone: 'shell', category: 'wall', material: 'port_spawn_red', minX: -48.6, maxX: 48.6, minY: 0.0, maxY: 5.2, minZ: -58.1, maxZ: -57.5 },
  { id: 'port_shell_wall_s', zone: 'shell', category: 'wall', material: 'port_spawn_blue', minX: -48.6, maxX: 48.6, minY: 0.0, maxY: 5.2, minZ: 57.5, maxZ: 58.1 },
  { id: 'port_shell_base_w', zone: 'shell', category: 'wall', material: 'port_concrete_wall', minX: -48.6, maxX: -48.0, minY: 0.0, maxY: 1.2, minZ: -57.5, maxZ: 57.5 },
  { id: 'port_shell_fence_w', zone: 'shell', category: 'wall', material: 'port_fence_chainlink', minX: -48.6, maxX: -48.0, minY: 1.2, maxY: 4.8, minZ: -57.5, maxZ: 57.5 },
  { id: 'port_shell_base_e', zone: 'shell', category: 'wall', material: 'port_concrete_wall', minX: 48.0, maxX: 48.6, minY: 0.0, maxY: 1.2, minZ: -57.5, maxZ: 57.5 },
  { id: 'port_shell_fence_e', zone: 'shell', category: 'wall', material: 'port_fence_chainlink', minX: 48.0, maxX: 48.6, minY: 1.2, maxY: 4.8, minZ: -57.5, maxZ: 57.5 },
  { id: 'spawn_wall_w1_n', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -48.0, maxX: -43.0, minY: 0.0, maxY: 5.2, minZ: -46.8, maxZ: -45.0 },
  { id: 'spawn_wall_w1_s', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -48.0, maxX: -43.0, minY: 0.0, maxY: 5.2, minZ: 45.0, maxZ: 46.8 },
  { id: 'spawn_wall_w2_n', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -38.6, maxX: -16.4, minY: 0.0, maxY: 5.2, minZ: -46.8, maxZ: -45.0 },
  { id: 'spawn_wall_w2_s', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -38.6, maxX: -16.4, minY: 0.0, maxY: 5.2, minZ: 45.0, maxZ: 46.8 },
  { id: 'spawn_wall_mid_n', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -12.0, maxX: 12.0, minY: 0.0, maxY: 5.2, minZ: -46.8, maxZ: -45.0 },
  { id: 'spawn_wall_mid_s', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: -12.0, maxX: 12.0, minY: 0.0, maxY: 5.2, minZ: 45.0, maxZ: 46.8 },
  { id: 'spawn_wall_e2_n', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: 16.4, maxX: 38.6, minY: 0.0, maxY: 5.2, minZ: -46.8, maxZ: -45.0 },
  { id: 'spawn_wall_e2_s', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: 16.4, maxX: 38.6, minY: 0.0, maxY: 5.2, minZ: 45.0, maxZ: 46.8 },
  { id: 'spawn_wall_e1_n', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: 43.0, maxX: 48.0, minY: 0.0, maxY: 5.2, minZ: -46.8, maxZ: -45.0 },
  { id: 'spawn_wall_e1_s', zone: 'spawn', category: 'wall', material: 'port_concrete_wall', minX: 43.0, maxX: 48.0, minY: 0.0, maxY: 5.2, minZ: 45.0, maxZ: 46.8 },
  { id: 'spawn_inner_w1_n', zone: 'spawn', category: 'wall', material: 'port_spawn_red', minX: -48.0, maxX: -29.7, minY: 0.0, maxY: 5.2, minZ: -51.0, maxZ: -50.2 },
  { id: 'spawn_inner_w1_s', zone: 'spawn', category: 'wall', material: 'port_spawn_blue', minX: -48.0, maxX: -29.7, minY: 0.0, maxY: 5.2, minZ: 50.2, maxZ: 51.0 },
  { id: 'spawn_inner_w2_n', zone: 'spawn', category: 'wall', material: 'port_spawn_red', minX: -25.3, maxX: -2.2, minY: 0.0, maxY: 5.2, minZ: -51.0, maxZ: -50.2 },
  { id: 'spawn_inner_w2_s', zone: 'spawn', category: 'wall', material: 'port_spawn_blue', minX: -25.3, maxX: -2.2, minY: 0.0, maxY: 5.2, minZ: 50.2, maxZ: 51.0 },
  { id: 'spawn_inner_e2_n', zone: 'spawn', category: 'wall', material: 'port_spawn_red', minX: 2.2, maxX: 25.3, minY: 0.0, maxY: 5.2, minZ: -51.0, maxZ: -50.2 },
  { id: 'spawn_inner_e2_s', zone: 'spawn', category: 'wall', material: 'port_spawn_blue', minX: 2.2, maxX: 25.3, minY: 0.0, maxY: 5.2, minZ: 50.2, maxZ: 51.0 },
  { id: 'spawn_inner_e1_n', zone: 'spawn', category: 'wall', material: 'port_spawn_red', minX: 29.7, maxX: 48.0, minY: 0.0, maxY: 5.2, minZ: -51.0, maxZ: -50.2 },
  { id: 'spawn_inner_e1_s', zone: 'spawn', category: 'wall', material: 'port_spawn_blue', minX: 29.7, maxX: 48.0, minY: 0.0, maxY: 5.2, minZ: 50.2, maxZ: 51.0 },
  { id: 'spawn_baffle_w1_n', zone: 'spawn', category: 'wall', material: 'port_container_rust', minX: -46.2, maxX: -35.4, minY: 0.0, maxY: 5.2, minZ: -41.4, maxZ: -40.0 },
  { id: 'spawn_baffle_w1_s', zone: 'spawn', category: 'wall', material: 'port_container_rust', minX: -46.2, maxX: -35.4, minY: 0.0, maxY: 5.2, minZ: 40.0, maxZ: 41.4 },
  { id: 'spawn_baffle_w2_n', zone: 'spawn', category: 'wall', material: 'port_container_blue', minX: -19.6, maxX: -8.8, minY: 0.0, maxY: 5.2, minZ: -41.4, maxZ: -40.0 },
  { id: 'spawn_baffle_w2_s', zone: 'spawn', category: 'wall', material: 'port_container_blue', minX: -19.6, maxX: -8.8, minY: 0.0, maxY: 5.2, minZ: 40.0, maxZ: 41.4 },
  { id: 'spawn_baffle_e2_n', zone: 'spawn', category: 'wall', material: 'port_container_olive', minX: 8.8, maxX: 19.6, minY: 0.0, maxY: 5.2, minZ: -41.4, maxZ: -40.0 },
  { id: 'spawn_baffle_e2_s', zone: 'spawn', category: 'wall', material: 'port_container_olive', minX: 8.8, maxX: 19.6, minY: 0.0, maxY: 5.2, minZ: 40.0, maxZ: 41.4 },
  { id: 'spawn_baffle_e1_n', zone: 'spawn', category: 'wall', material: 'port_container_mustard', minX: 35.4, maxX: 46.2, minY: 0.0, maxY: 5.2, minZ: -41.4, maxZ: -40.0 },
  { id: 'spawn_baffle_e1_s', zone: 'spawn', category: 'wall', material: 'port_container_mustard', minX: 35.4, maxX: 46.2, minY: 0.0, maxY: 5.2, minZ: 40.0, maxZ: 41.4 },
  { id: 'ctrl_1f_ns_wl_n', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -7.5, maxX: -1.8, minY: 0.0, maxY: 3.0, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_1f_ns_wl_s', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -7.5, maxX: -1.8, minY: 0.0, maxY: 3.0, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_1f_ns_wr_n', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: 1.8, maxX: 7.5, minY: 0.0, maxY: 3.0, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_1f_ns_wr_s', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: 1.8, maxX: 7.5, minY: 0.0, maxY: 3.0, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_1f_ns_dl_n', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -1.8, maxX: 1.8, minY: 2.3, maxY: 3.0, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_1f_ns_dl_s', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -1.8, maxX: 1.8, minY: 2.3, maxY: 3.0, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_1f_w_hdr', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -8.0, maxX: -7.5, minY: 2.3, maxY: 3.0, minZ: -10.0, maxZ: 10.0 },
  { id: 'ctrl_1f_w_cp_n', zone: 'control', category: 'pillar', material: 'port_concrete_wall', minX: -8.0, maxX: -7.5, minY: 0.0, maxY: 2.3, minZ: -10.0, maxZ: -8.0 },
  { id: 'ctrl_1f_w_cp_s', zone: 'control', category: 'pillar', material: 'port_concrete_wall', minX: -8.0, maxX: -7.5, minY: 0.0, maxY: 2.3, minZ: 8.0, maxZ: 10.0 },
  { id: 'ctrl_1f_w_ws_n', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -8.0, maxX: -7.5, minY: 0.0, maxY: 0.9, minZ: -8.0, maxZ: -1.8 },
  { id: 'ctrl_1f_w_ws_s', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: -8.0, maxX: -7.5, minY: 0.0, maxY: 0.9, minZ: 1.8, maxZ: 8.0 },
  { id: 'ctrl_1f_e_hdr', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: 7.5, maxX: 8.0, minY: 2.3, maxY: 3.0, minZ: -10.0, maxZ: 10.0 },
  { id: 'ctrl_1f_e_cp_n', zone: 'control', category: 'pillar', material: 'port_concrete_wall', minX: 7.5, maxX: 8.0, minY: 0.0, maxY: 2.3, minZ: -10.0, maxZ: -8.0 },
  { id: 'ctrl_1f_e_cp_s', zone: 'control', category: 'pillar', material: 'port_concrete_wall', minX: 7.5, maxX: 8.0, minY: 0.0, maxY: 2.3, minZ: 8.0, maxZ: 10.0 },
  { id: 'ctrl_1f_e_ws_n', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: 7.5, maxX: 8.0, minY: 0.0, maxY: 0.9, minZ: -8.0, maxZ: -1.8 },
  { id: 'ctrl_1f_e_ws_s', zone: 'control', category: 'wall', material: 'port_concrete_wall', minX: 7.5, maxX: 8.0, minY: 0.0, maxY: 0.9, minZ: 1.8, maxZ: 8.0 },
  { id: 'ctrl_1f_desk', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: -2.6, maxX: 2.6, minY: 0.0, maxY: 0.88, minZ: -1.0, maxZ: 1.0 },
  { id: 'ctrl_floor_2f', zone: 'control', category: 'catwalk', material: 'port_concrete_wall', minX: -8.0, maxX: 8.0, minY: 3.0, maxY: 3.3, minZ: -10.0, maxZ: 10.0 },
  { id: 'ctrl_2f_w_hdr', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -8.0, maxX: -7.5, minY: 5.6, maxY: 6.3, minZ: -10.0, maxZ: 10.0 },
  { id: 'ctrl_2f_w_cp_n', zone: 'control', category: 'pillar', material: 'port_office_plaster', minX: -8.0, maxX: -7.5, minY: 3.3, maxY: 5.6, minZ: -10.0, maxZ: -9.0 },
  { id: 'ctrl_2f_w_cp_s', zone: 'control', category: 'pillar', material: 'port_office_plaster', minX: -8.0, maxX: -7.5, minY: 3.3, maxY: 5.6, minZ: 9.0, maxZ: 10.0 },
  { id: 'ctrl_2f_w_ws_n', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -8.0, maxX: -7.5, minY: 3.3, maxY: 4.2, minZ: -9.0, maxZ: -1.8 },
  { id: 'ctrl_2f_w_ws_s', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -8.0, maxX: -7.5, minY: 3.3, maxY: 4.2, minZ: 1.8, maxZ: 9.0 },
  { id: 'ctrl_2f_e_hdr', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: 7.5, maxX: 8.0, minY: 5.6, maxY: 6.3, minZ: -10.0, maxZ: 10.0 },
  { id: 'ctrl_2f_e_cp_n', zone: 'control', category: 'pillar', material: 'port_office_plaster', minX: 7.5, maxX: 8.0, minY: 3.3, maxY: 5.6, minZ: -10.0, maxZ: -9.0 },
  { id: 'ctrl_2f_e_cp_s', zone: 'control', category: 'pillar', material: 'port_office_plaster', minX: 7.5, maxX: 8.0, minY: 3.3, maxY: 5.6, minZ: 9.0, maxZ: 10.0 },
  { id: 'ctrl_2f_e_ws_n', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: 7.5, maxX: 8.0, minY: 3.3, maxY: 4.2, minZ: -9.0, maxZ: -1.8 },
  { id: 'ctrl_2f_e_ws_s', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: 7.5, maxX: 8.0, minY: 3.3, maxY: 4.2, minZ: 1.8, maxZ: 9.0 },
  { id: 'ctrl_2f_ns_hdr_n', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -7.5, maxX: 7.5, minY: 5.6, maxY: 6.3, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_2f_ns_hdr_s', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -7.5, maxX: 7.5, minY: 5.6, maxY: 6.3, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_2f_ns_wsl_n', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -7.5, maxX: -1.8, minY: 3.3, maxY: 4.2, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_2f_ns_wsl_s', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: -7.5, maxX: -1.8, minY: 3.3, maxY: 4.2, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_2f_ns_wsr_n', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: 1.8, maxX: 7.5, minY: 3.3, maxY: 4.2, minZ: -10.0, maxZ: -9.5 },
  { id: 'ctrl_2f_ns_wsr_s', zone: 'control', category: 'wall', material: 'port_office_plaster', minX: 1.8, maxX: 7.5, minY: 3.3, maxY: 4.2, minZ: 9.5, maxZ: 10.0 },
  { id: 'ctrl_2f_console', zone: 'control', category: 'cover_med', material: 'port_railing_steel', minX: -1.8, maxX: 1.8, minY: 3.3, maxY: 4.18, minZ: -1.2, maxZ: 1.2 },
  { id: 'ctrl_roof', zone: 'control', category: 'ceiling', material: 'port_roof_tar', minX: -8.4, maxX: 8.4, minY: 6.3, maxY: 6.7, minZ: -10.4, maxZ: 10.4 },
  { id: 'catwalk_spine_n', zone: 'catwalk', category: 'catwalk', material: 'port_catwalk_grate', minX: -1.8, maxX: 1.8, minY: 3.0, maxY: 3.3, minZ: -21.0, maxZ: -10.0 },
  { id: 'catwalk_spine_s', zone: 'catwalk', category: 'catwalk', material: 'port_catwalk_grate', minX: -1.8, maxX: 1.8, minY: 3.0, maxY: 3.3, minZ: 10.0, maxZ: 21.0 },
  { id: 'catwalk_bridge_w', zone: 'catwalk', category: 'catwalk', material: 'port_catwalk_grate', minX: -28.0, maxX: -8.0, minY: 3.0, maxY: 3.3, minZ: -1.8, maxZ: 1.8 },
  { id: 'catwalk_bridge_e', zone: 'catwalk', category: 'catwalk', material: 'port_catwalk_grate', minX: 8.0, maxX: 32.0, minY: 3.0, maxY: 3.3, minZ: -1.8, maxZ: 1.8 },
  { id: 'hangar_mezzanine', zone: 'hangar', category: 'catwalk', material: 'port_catwalk_grate', minX: -32.0, maxX: -28.0, minY: 3.0, maxY: 3.3, minZ: -12.0, maxZ: 12.0 },
  { id: 'workshop_roof_deck', zone: 'quay', category: 'catwalk', material: 'port_catwalk_grate', minX: 32.0, maxX: 44.0, minY: 3.0, maxY: 3.3, minZ: -10.5, maxZ: 10.5 },
  { id: 'ramp_mid_s01_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.3, minZ: -31.0, maxZ: -30.0 },
  { id: 'ramp_mid_s01_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.3, minZ: 30.0, maxZ: 31.0 },
  { id: 'ramp_mid_s02_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.6, minZ: -30.0, maxZ: -29.0 },
  { id: 'ramp_mid_s02_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.6, minZ: 29.0, maxZ: 30.0 },
  { id: 'ramp_mid_s03_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.9, minZ: -29.0, maxZ: -28.0 },
  { id: 'ramp_mid_s03_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 0.9, minZ: 28.0, maxZ: 29.0 },
  { id: 'ramp_mid_s04_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.2, minZ: -28.0, maxZ: -27.0 },
  { id: 'ramp_mid_s04_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.2, minZ: 27.0, maxZ: 28.0 },
  { id: 'ramp_mid_s05_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.5, minZ: -27.0, maxZ: -26.0 },
  { id: 'ramp_mid_s05_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.5, minZ: 26.0, maxZ: 27.0 },
  { id: 'ramp_mid_s06_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.8, minZ: -26.0, maxZ: -25.0 },
  { id: 'ramp_mid_s06_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 1.8, minZ: 25.0, maxZ: 26.0 },
  { id: 'ramp_mid_s07_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.1, minZ: -25.0, maxZ: -24.0 },
  { id: 'ramp_mid_s07_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.1, minZ: 24.0, maxZ: 25.0 },
  { id: 'ramp_mid_s08_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.4, minZ: -24.0, maxZ: -23.0 },
  { id: 'ramp_mid_s08_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.4, minZ: 23.0, maxZ: 24.0 },
  { id: 'ramp_mid_s09_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.7, minZ: -23.0, maxZ: -22.0 },
  { id: 'ramp_mid_s09_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 2.7, minZ: 22.0, maxZ: 23.0 },
  { id: 'ramp_mid_s10_n', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 3.0, minZ: -22.0, maxZ: -21.0 },
  { id: 'ramp_mid_s10_s', zone: 'catwalk', category: 'ramp', material: 'port_ramp_tread', minX: -1.8, maxX: 1.8, minY: 0.0, maxY: 3.0, minZ: 21.0, maxZ: 22.0 },
  { id: 'ramp_hangar_s01_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.3, minZ: -22.0, maxZ: -21.0 },
  { id: 'ramp_hangar_s01_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.3, minZ: 21.0, maxZ: 22.0 },
  { id: 'ramp_hangar_s02_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.6, minZ: -21.0, maxZ: -20.0 },
  { id: 'ramp_hangar_s02_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.6, minZ: 20.0, maxZ: 21.0 },
  { id: 'ramp_hangar_s03_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.9, minZ: -20.0, maxZ: -19.0 },
  { id: 'ramp_hangar_s03_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 0.9, minZ: 19.0, maxZ: 20.0 },
  { id: 'ramp_hangar_s04_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.2, minZ: -19.0, maxZ: -18.0 },
  { id: 'ramp_hangar_s04_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.2, minZ: 18.0, maxZ: 19.0 },
  { id: 'ramp_hangar_s05_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.5, minZ: -18.0, maxZ: -17.0 },
  { id: 'ramp_hangar_s05_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.5, minZ: 17.0, maxZ: 18.0 },
  { id: 'ramp_hangar_s06_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.8, minZ: -17.0, maxZ: -16.0 },
  { id: 'ramp_hangar_s06_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 1.8, minZ: 16.0, maxZ: 17.0 },
  { id: 'ramp_hangar_s07_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.1, minZ: -16.0, maxZ: -15.0 },
  { id: 'ramp_hangar_s07_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.1, minZ: 15.0, maxZ: 16.0 },
  { id: 'ramp_hangar_s08_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.4, minZ: -15.0, maxZ: -14.0 },
  { id: 'ramp_hangar_s08_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.4, minZ: 14.0, maxZ: 15.0 },
  { id: 'ramp_hangar_s09_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.7, minZ: -14.0, maxZ: -13.0 },
  { id: 'ramp_hangar_s09_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 2.7, minZ: 13.0, maxZ: 14.0 },
  { id: 'ramp_hangar_s10_n', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 3.0, minZ: -13.0, maxZ: -12.0 },
  { id: 'ramp_hangar_s10_s', zone: 'hangar', category: 'ramp', material: 'port_ramp_tread', minX: -32.0, maxX: -29.0, minY: 0.0, maxY: 3.0, minZ: 12.0, maxZ: 13.0 },
  { id: 'ramp_east_s01_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.3, minZ: -20.5, maxZ: -19.5 },
  { id: 'ramp_east_s01_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.3, minZ: 19.5, maxZ: 20.5 },
  { id: 'ramp_east_s02_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.6, minZ: -19.5, maxZ: -18.5 },
  { id: 'ramp_east_s02_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.6, minZ: 18.5, maxZ: 19.5 },
  { id: 'ramp_east_s03_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.9, minZ: -18.5, maxZ: -17.5 },
  { id: 'ramp_east_s03_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 0.9, minZ: 17.5, maxZ: 18.5 },
  { id: 'ramp_east_s04_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.2, minZ: -17.5, maxZ: -16.5 },
  { id: 'ramp_east_s04_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.2, minZ: 16.5, maxZ: 17.5 },
  { id: 'ramp_east_s05_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.5, minZ: -16.5, maxZ: -15.5 },
  { id: 'ramp_east_s05_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.5, minZ: 15.5, maxZ: 16.5 },
  { id: 'ramp_east_s06_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.8, minZ: -15.5, maxZ: -14.5 },
  { id: 'ramp_east_s06_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 1.8, minZ: 14.5, maxZ: 15.5 },
  { id: 'ramp_east_s07_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.1, minZ: -14.5, maxZ: -13.5 },
  { id: 'ramp_east_s07_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.1, minZ: 13.5, maxZ: 14.5 },
  { id: 'ramp_east_s08_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.4, minZ: -13.5, maxZ: -12.5 },
  { id: 'ramp_east_s08_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.4, minZ: 12.5, maxZ: 13.5 },
  { id: 'ramp_east_s09_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.7, minZ: -12.5, maxZ: -11.5 },
  { id: 'ramp_east_s09_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 2.7, minZ: 11.5, maxZ: 12.5 },
  { id: 'ramp_east_s10_n', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 3.0, minZ: -11.5, maxZ: -10.5 },
  { id: 'ramp_east_s10_s', zone: 'quay', category: 'ramp', material: 'port_ramp_tread', minX: 33.0, maxX: 36.0, minY: 0.0, maxY: 3.0, minZ: 10.5, maxZ: 11.5 },
  { id: 'catwalk_col_mid_n', zone: 'catwalk', category: 'pillar', material: 'port_hangar_metal', minX: -0.4, maxX: 0.4, minY: 0.0, maxY: 3.0, minZ: -16.0, maxZ: -15.2 },
  { id: 'catwalk_col_mid_s', zone: 'catwalk', category: 'pillar', material: 'port_hangar_metal', minX: -0.4, maxX: 0.4, minY: 0.0, maxY: 3.0, minZ: 15.2, maxZ: 16.0 },
  { id: 'catwalk_col_w', zone: 'catwalk', category: 'pillar', material: 'port_hangar_metal', minX: -18.4, maxX: -17.6, minY: 0.0, maxY: 3.0, minZ: -0.4, maxZ: 0.4 },
  { id: 'catwalk_col_e', zone: 'catwalk', category: 'pillar', material: 'port_hangar_metal', minX: 19.6, maxX: 20.4, minY: 0.0, maxY: 3.0, minZ: -0.4, maxZ: 0.4 },
  { id: 'rail_spine_w_n', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: -1.8, maxX: -1.55, minY: 3.3, maxY: 4.18, minZ: -20.6, maxZ: -12.2 },
  { id: 'rail_spine_w_s', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: -1.8, maxX: -1.55, minY: 3.3, maxY: 4.18, minZ: 12.2, maxZ: 20.6 },
  { id: 'rail_spine_e_n', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: 1.55, maxX: 1.8, minY: 3.3, maxY: 4.18, minZ: -20.6, maxZ: -12.2 },
  { id: 'rail_spine_e_s', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: 1.55, maxX: 1.8, minY: 3.3, maxY: 4.18, minZ: 12.2, maxZ: 20.6 },
  { id: 'rail_bw_n', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: -25.8, maxX: -10.2, minY: 3.3, maxY: 4.18, minZ: -1.8, maxZ: -1.55 },
  { id: 'rail_bw_s', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: -25.8, maxX: -10.2, minY: 3.3, maxY: 4.18, minZ: 1.55, maxZ: 1.8 },
  { id: 'rail_be_n', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: 10.2, maxX: 29.8, minY: 3.3, maxY: 4.18, minZ: -1.8, maxZ: -1.55 },
  { id: 'rail_be_s', zone: 'catwalk', category: 'cover_med', material: 'port_railing_steel', minX: 10.2, maxX: 29.8, minY: 3.3, maxY: 4.18, minZ: 1.55, maxZ: 1.8 },
  { id: 'rail_mezz_n', zone: 'hangar', category: 'cover_med', material: 'port_railing_steel', minX: -32.0, maxX: -31.75, minY: 3.3, maxY: 4.18, minZ: -11.6, maxZ: -2.0 },
  { id: 'rail_mezz_s', zone: 'hangar', category: 'cover_med', material: 'port_railing_steel', minX: -32.0, maxX: -31.75, minY: 3.3, maxY: 4.18, minZ: 2.0, maxZ: 11.6 },
  { id: 'rail_ws_w_n', zone: 'quay', category: 'cover_med', material: 'port_railing_steel', minX: 32.0, maxX: 32.3, minY: 3.3, maxY: 4.18, minZ: -10.5, maxZ: -2.2 },
  { id: 'rail_ws_w_s', zone: 'quay', category: 'cover_med', material: 'port_railing_steel', minX: 32.0, maxX: 32.3, minY: 3.3, maxY: 4.18, minZ: 2.2, maxZ: 10.5 },
  { id: 'rail_ws_e_n', zone: 'quay', category: 'cover_med', material: 'port_railing_steel', minX: 43.7, maxX: 44.0, minY: 3.3, maxY: 4.18, minZ: -10.5, maxZ: -2.0 },
  { id: 'rail_ws_e_s', zone: 'quay', category: 'cover_med', material: 'port_railing_steel', minX: 43.7, maxX: 44.0, minY: 3.3, maxY: 4.18, minZ: 2.0, maxZ: 10.5 },
  { id: 'hangar_wall_w', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -48.0, maxX: -47.4, minY: 0.0, maxY: 7.2, minZ: -25.0, maxZ: 25.0 },
  { id: 'hangar_roof', zone: 'hangar', category: 'ceiling', material: 'port_roof_tar', minX: -48.0, maxX: -27.5, minY: 7.2, maxY: 7.6, minZ: -25.0, maxZ: 25.0 },
  { id: 'hangar_ns_hdr_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -47.4, maxX: -28.0, minY: 4.2, maxY: 7.2, minZ: -25.0, maxZ: -24.4 },
  { id: 'hangar_ns_hdr_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -47.4, maxX: -28.0, minY: 4.2, maxY: 7.2, minZ: 24.4, maxZ: 25.0 },
  { id: 'hangar_ns_p1_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -47.4, maxX: -42.2, minY: 0.0, maxY: 4.2, minZ: -25.0, maxZ: -24.4 },
  { id: 'hangar_ns_p1_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -47.4, maxX: -42.2, minY: 0.0, maxY: 4.2, minZ: 24.4, maxZ: 25.0 },
  { id: 'hangar_ns_p2_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -35.8, maxX: -32.0, minY: 0.0, maxY: 4.2, minZ: -25.0, maxZ: -24.4 },
  { id: 'hangar_ns_p2_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -35.8, maxX: -32.0, minY: 0.0, maxY: 4.2, minZ: 24.4, maxZ: 25.0 },
  { id: 'hangar_e_top', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 5.6, maxY: 7.2, minZ: -25.0, maxZ: 25.0 },
  { id: 'hangar_e_mid_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 3.0, maxY: 5.6, minZ: -25.0, maxZ: -1.8 },
  { id: 'hangar_e_mid_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 3.0, maxY: 5.6, minZ: 1.8, maxZ: 25.0 },
  { id: 'hangar_e_1f_hdr', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 2.3, maxY: 3.0, minZ: -25.0, maxZ: 25.0 },
  { id: 'hangar_e_p1_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: -25.0, maxZ: -18.5 },
  { id: 'hangar_e_p1_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: 18.5, maxZ: 25.0 },
  { id: 'hangar_e_p2_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: -14.5, maxZ: -10.5 },
  { id: 'hangar_e_p2_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: 10.5, maxZ: 14.5 },
  { id: 'hangar_e_ws_n', zone: 'hangar', category: 'wall', material: 'port_concrete_wall', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 0.9, minZ: -10.5, maxZ: -6.0 },
  { id: 'hangar_e_ws_s', zone: 'hangar', category: 'wall', material: 'port_concrete_wall', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 0.9, minZ: 6.0, maxZ: 10.5 },
  { id: 'hangar_e_p3_n', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: -6.0, maxZ: -2.0 },
  { id: 'hangar_e_p3_s', zone: 'hangar', category: 'wall', material: 'port_hangar_metal', minX: -28.0, maxX: -27.5, minY: 0.0, maxY: 2.3, minZ: 2.0, maxZ: 6.0 },
  { id: 'hangar_forklift_base_n', zone: 'hangar', category: 'cover_med', material: 'port_forklift_body', minX: -44.2, maxX: -41.6, minY: 0.0, maxY: 1.1, minZ: -16.2, maxZ: -14.2 },
  { id: 'hangar_forklift_base_s', zone: 'hangar', category: 'cover_med', material: 'port_forklift_body', minX: -44.2, maxX: -41.6, minY: 0.0, maxY: 1.1, minZ: 14.2, maxZ: 16.2 },
  { id: 'hangar_forklift_cab_n', zone: 'hangar', category: 'pillar', material: 'port_forklift_body', minX: -43.8, maxX: -42.2, minY: 1.1, maxY: 2.25, minZ: -15.8, maxZ: -14.6 },
  { id: 'hangar_forklift_cab_s', zone: 'hangar', category: 'pillar', material: 'port_forklift_body', minX: -43.8, maxX: -42.2, minY: 1.1, maxY: 2.25, minZ: 14.6, maxZ: 15.8 },
  { id: 'hangar_cont_n', zone: 'hangar', category: 'wall', material: 'port_container_olive', minX: -41.4, maxX: -38.6, minY: 0.0, maxY: 2.6, minZ: -10.2, maxZ: -4.0 },
  { id: 'hangar_cont_s', zone: 'hangar', category: 'wall', material: 'port_container_olive', minX: -41.4, maxX: -38.6, minY: 0.0, maxY: 2.6, minZ: 4.0, maxZ: 10.2 },
  { id: 'hangar_mid_pallet', zone: 'hangar', category: 'cover_med', material: 'port_crate_wood', minX: -42.4, maxX: -38.8, minY: 0.0, maxY: 0.88, minZ: -1.4, maxZ: 1.4 },
  { id: 'ws_w_hdr', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 32.0, maxX: 32.5, minY: 2.3, maxY: 3.0, minZ: -10.5, maxZ: 10.5 },
  { id: 'ws_e_hdr', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 43.5, maxX: 44.0, minY: 2.3, maxY: 3.0, minZ: -10.5, maxZ: 10.5 },
  { id: 'ws_ns_hdr_n', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 32.5, maxX: 43.5, minY: 2.3, maxY: 3.0, minZ: -10.5, maxZ: -10.0 },
  { id: 'ws_ns_hdr_s', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 32.5, maxX: 43.5, minY: 2.3, maxY: 3.0, minZ: 10.0, maxZ: 10.5 },
  { id: 'ws_w_cp_n', zone: 'quay', category: 'pillar', material: 'port_concrete_wall', minX: 32.0, maxX: 32.5, minY: 0.0, maxY: 2.3, minZ: -10.5, maxZ: -8.2 },
  { id: 'ws_w_cp_s', zone: 'quay', category: 'pillar', material: 'port_concrete_wall', minX: 32.0, maxX: 32.5, minY: 0.0, maxY: 2.3, minZ: 8.2, maxZ: 10.5 },
  { id: 'ws_w_ws_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 32.0, maxX: 32.5, minY: 0.0, maxY: 0.9, minZ: -8.2, maxZ: -1.8 },
  { id: 'ws_w_ws_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 32.0, maxX: 32.5, minY: 0.0, maxY: 0.9, minZ: 1.8, maxZ: 8.2 },
  { id: 'ws_e_cp_n', zone: 'quay', category: 'pillar', material: 'port_concrete_wall', minX: 43.5, maxX: 44.0, minY: 0.0, maxY: 2.3, minZ: -10.5, maxZ: -8.2 },
  { id: 'ws_e_cp_s', zone: 'quay', category: 'pillar', material: 'port_concrete_wall', minX: 43.5, maxX: 44.0, minY: 0.0, maxY: 2.3, minZ: 8.2, maxZ: 10.5 },
  { id: 'ws_e_ws_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 43.5, maxX: 44.0, minY: 0.0, maxY: 0.9, minZ: -8.2, maxZ: -1.8 },
  { id: 'ws_e_ws_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 43.5, maxX: 44.0, minY: 0.0, maxY: 0.9, minZ: 1.8, maxZ: 8.2 },
  { id: 'ws_ns_wl_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 32.5, maxX: 40.3, minY: 0.0, maxY: 2.3, minZ: -10.5, maxZ: -10.0 },
  { id: 'ws_ns_wl_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 32.5, maxX: 40.3, minY: 0.0, maxY: 2.3, minZ: 10.0, maxZ: 10.5 },
  { id: 'ws_workbench', zone: 'quay', category: 'cover_med', material: 'port_crate_wood', minX: 36.4, maxX: 39.6, minY: 0.0, maxY: 0.88, minZ: -1.4, maxZ: 1.4 },
  { id: 'ws_barrels_n', zone: 'quay', category: 'cover_med', material: 'port_barrel_cluster', minX: 33.4, maxX: 35.0, minY: 0.0, maxY: 1.15, minZ: -7.2, maxZ: -5.6 },
  { id: 'ws_barrels_s', zone: 'quay', category: 'cover_med', material: 'port_barrel_cluster', minX: 33.4, maxX: 35.0, minY: 0.0, maxY: 1.15, minZ: 5.6, maxZ: 7.2 },
  { id: 'guard_w_roof_n', zone: 'west_yard', category: 'ceiling', material: 'port_roof_tar', minX: -25.4, maxX: -19.8, minY: 3.0, maxY: 3.3, minZ: -37.2, maxZ: -31.6 },
  { id: 'guard_w_roof_s', zone: 'west_yard', category: 'ceiling', material: 'port_roof_tar', minX: -25.4, maxX: -19.8, minY: 3.0, maxY: 3.3, minZ: 31.6, maxZ: 37.2 },
  { id: 'guard_w_back_n', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.4, maxX: -19.8, minY: 0.0, maxY: 3.0, minZ: -37.2, maxZ: -36.8 },
  { id: 'guard_w_back_s', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.4, maxX: -19.8, minY: 0.0, maxY: 3.0, minZ: 36.8, maxZ: 37.2 },
  { id: 'guard_w_fsill_n', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.0, maxX: -20.2, minY: 0.0, maxY: 0.9, minZ: -32.0, maxZ: -31.6 },
  { id: 'guard_w_fsill_s', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.0, maxX: -20.2, minY: 0.0, maxY: 0.9, minZ: 31.6, maxZ: 32.0 },
  { id: 'guard_w_flint_n', zone: 'west_yard', category: 'wall', material: 'port_office_plaster', minX: -25.0, maxX: -20.2, minY: 2.3, maxY: 3.0, minZ: -32.0, maxZ: -31.6 },
  { id: 'guard_w_flint_s', zone: 'west_yard', category: 'wall', material: 'port_office_plaster', minX: -25.0, maxX: -20.2, minY: 2.3, maxY: 3.0, minZ: 31.6, maxZ: 32.0 },
  { id: 'guard_w_side_n', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.4, maxX: -25.0, minY: 0.0, maxY: 3.0, minZ: -36.8, maxZ: -31.6 },
  { id: 'guard_w_side_s', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -25.4, maxX: -25.0, minY: 0.0, maxY: 3.0, minZ: 31.6, maxZ: 36.8 },
  { id: 'guard_w_dlint_n', zone: 'west_yard', category: 'wall', material: 'port_office_plaster', minX: -20.2, maxX: -19.8, minY: 2.3, maxY: 3.0, minZ: -36.8, maxZ: -34.4 },
  { id: 'guard_w_dlint_s', zone: 'west_yard', category: 'wall', material: 'port_office_plaster', minX: -20.2, maxX: -19.8, minY: 2.3, maxY: 3.0, minZ: 34.4, maxZ: 36.8 },
  { id: 'guard_w_dwall_n', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -20.2, maxX: -19.8, minY: 0.0, maxY: 3.0, minZ: -34.4, maxZ: -31.6 },
  { id: 'guard_w_dwall_s', zone: 'west_yard', category: 'wall', material: 'port_concrete_wall', minX: -20.2, maxX: -19.8, minY: 0.0, maxY: 3.0, minZ: 31.6, maxZ: 34.4 },
  { id: 'guard_e_roof_n', zone: 'quay', category: 'ceiling', material: 'port_roof_tar', minX: 31.4, maxX: 37.0, minY: 3.0, maxY: 3.3, minZ: -37.2, maxZ: -31.6 },
  { id: 'guard_e_roof_s', zone: 'quay', category: 'ceiling', material: 'port_roof_tar', minX: 31.4, maxX: 37.0, minY: 3.0, maxY: 3.3, minZ: 31.6, maxZ: 37.2 },
  { id: 'guard_e_back_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.4, maxX: 37.0, minY: 0.0, maxY: 3.0, minZ: -37.2, maxZ: -36.8 },
  { id: 'guard_e_back_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.4, maxX: 37.0, minY: 0.0, maxY: 3.0, minZ: 36.8, maxZ: 37.2 },
  { id: 'guard_e_fsill_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.8, maxX: 36.6, minY: 0.0, maxY: 0.9, minZ: -32.0, maxZ: -31.6 },
  { id: 'guard_e_fsill_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.8, maxX: 36.6, minY: 0.0, maxY: 0.9, minZ: 31.6, maxZ: 32.0 },
  { id: 'guard_e_flint_n', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 31.8, maxX: 36.6, minY: 2.3, maxY: 3.0, minZ: -32.0, maxZ: -31.6 },
  { id: 'guard_e_flint_s', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 31.8, maxX: 36.6, minY: 2.3, maxY: 3.0, minZ: 31.6, maxZ: 32.0 },
  { id: 'guard_e_side_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 36.6, maxX: 37.0, minY: 0.0, maxY: 3.0, minZ: -36.8, maxZ: -31.6 },
  { id: 'guard_e_side_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 36.6, maxX: 37.0, minY: 0.0, maxY: 3.0, minZ: 31.6, maxZ: 36.8 },
  { id: 'guard_e_dlint_n', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 31.4, maxX: 31.8, minY: 2.3, maxY: 3.0, minZ: -36.8, maxZ: -34.4 },
  { id: 'guard_e_dlint_s', zone: 'quay', category: 'wall', material: 'port_office_plaster', minX: 31.4, maxX: 31.8, minY: 2.3, maxY: 3.0, minZ: 34.4, maxZ: 36.8 },
  { id: 'guard_e_dwall_n', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.4, maxX: 31.8, minY: 0.0, maxY: 3.0, minZ: -34.4, maxZ: -31.6 },
  { id: 'guard_e_dwall_s', zone: 'quay', category: 'wall', material: 'port_concrete_wall', minX: 31.4, maxX: 31.8, minY: 0.0, maxY: 3.0, minZ: 31.6, maxZ: 34.4 },
  { id: 'wt_west_wl_n', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -20.6, maxX: -20.3, minY: 0.0, maxY: 2.6, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_west_wl_s', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -20.6, maxX: -20.3, minY: 0.0, maxY: 2.6, minZ: 6.0, maxZ: 13.6 },
  { id: 'wt_west_wr_n', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -17.7, maxX: -17.4, minY: 0.0, maxY: 2.6, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_west_wr_s', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -17.7, maxX: -17.4, minY: 0.0, maxY: 2.6, minZ: 6.0, maxZ: 13.6 },
  { id: 'wt_west_rf_n', zone: 'west_yard', category: 'ceiling', material: 'port_container_rust', minX: -20.6, maxX: -17.4, minY: 2.6, maxY: 2.9, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_west_rf_s', zone: 'west_yard', category: 'ceiling', material: 'port_container_rust', minX: -20.6, maxX: -17.4, minY: 2.6, maxY: 2.9, minZ: 6.0, maxZ: 13.6 },
  { id: 'wt_east_wl_n', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 17.4, maxX: 17.7, minY: 0.0, maxY: 2.6, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_east_wl_s', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 17.4, maxX: 17.7, minY: 0.0, maxY: 2.6, minZ: 6.0, maxZ: 13.6 },
  { id: 'wt_east_wr_n', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 20.3, maxX: 20.6, minY: 0.0, maxY: 2.6, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_east_wr_s', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 20.3, maxX: 20.6, minY: 0.0, maxY: 2.6, minZ: 6.0, maxZ: 13.6 },
  { id: 'wt_east_rf_n', zone: 'east_yard', category: 'ceiling', material: 'port_container_blue', minX: 17.4, maxX: 20.6, minY: 2.6, maxY: 2.9, minZ: -13.6, maxZ: -6.0 },
  { id: 'wt_east_rf_s', zone: 'east_yard', category: 'ceiling', material: 'port_container_blue', minX: 17.4, maxX: 20.6, minY: 2.6, maxY: 2.9, minZ: 6.0, maxZ: 13.6 },
  { id: 'cont_wm_a_bot_n', zone: 'west_yard', category: 'wall', material: 'port_container_olive', minX: -14.2, maxX: -11.6, minY: 0.0, maxY: 2.6, minZ: -14.2, maxZ: -6.8 },
  { id: 'cont_wm_a_bot_s', zone: 'west_yard', category: 'wall', material: 'port_container_olive', minX: -14.2, maxX: -11.6, minY: 0.0, maxY: 2.6, minZ: 6.8, maxZ: 14.2 },
  { id: 'cont_wm_a_top_n', zone: 'west_yard', category: 'wall', material: 'port_container_mustard', minX: -14.2, maxX: -11.6, minY: 2.6, maxY: 5.2, minZ: -14.2, maxZ: -6.8 },
  { id: 'cont_wm_a_top_s', zone: 'west_yard', category: 'wall', material: 'port_container_mustard', minX: -14.2, maxX: -11.6, minY: 2.6, maxY: 5.2, minZ: 6.8, maxZ: 14.2 },
  { id: 'cont_wm_b_n', zone: 'west_yard', category: 'wall', material: 'port_container_blue', minX: -25.2, maxX: -22.6, minY: 0.0, maxY: 2.6, minZ: -13.0, maxZ: -6.2 },
  { id: 'cont_wm_b_s', zone: 'west_yard', category: 'wall', material: 'port_container_blue', minX: -25.2, maxX: -22.6, minY: 0.0, maxY: 2.6, minZ: 6.2, maxZ: 13.0 },
  { id: 'cont_wm_c_n', zone: 'west_yard', category: 'wall', material: 'port_container_mustard', minX: -16.8, maxX: -10.4, minY: 0.0, maxY: 2.6, minZ: -26.8, maxZ: -24.2 },
  { id: 'cont_wm_c_s', zone: 'west_yard', category: 'wall', material: 'port_container_mustard', minX: -16.8, maxX: -10.4, minY: 0.0, maxY: 2.6, minZ: 24.2, maxZ: 26.8 },
  { id: 'cont_wm_d_n', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -16.0, maxX: -13.4, minY: 0.0, maxY: 2.6, minZ: -37.2, maxZ: -30.2 },
  { id: 'cont_wm_d_s', zone: 'west_yard', category: 'wall', material: 'port_container_rust', minX: -16.0, maxX: -13.4, minY: 0.0, maxY: 2.6, minZ: 30.2, maxZ: 37.2 },
  { id: 'cont_em_a_bot_n', zone: 'east_yard', category: 'wall', material: 'port_container_mustard', minX: 11.6, maxX: 14.2, minY: 0.0, maxY: 2.6, minZ: -14.2, maxZ: -6.8 },
  { id: 'cont_em_a_bot_s', zone: 'east_yard', category: 'wall', material: 'port_container_mustard', minX: 11.6, maxX: 14.2, minY: 0.0, maxY: 2.6, minZ: 6.8, maxZ: 14.2 },
  { id: 'cont_em_a_top_n', zone: 'east_yard', category: 'wall', material: 'port_container_olive', minX: 11.6, maxX: 14.2, minY: 2.6, maxY: 5.2, minZ: -14.2, maxZ: -6.8 },
  { id: 'cont_em_a_top_s', zone: 'east_yard', category: 'wall', material: 'port_container_olive', minX: 11.6, maxX: 14.2, minY: 2.6, maxY: 5.2, minZ: 6.8, maxZ: 14.2 },
  { id: 'cont_em_b_bot_n', zone: 'east_yard', category: 'wall', material: 'port_container_rust', minX: 24.4, maxX: 27.0, minY: 0.0, maxY: 2.6, minZ: -13.2, maxZ: -5.8 },
  { id: 'cont_em_b_bot_s', zone: 'east_yard', category: 'wall', material: 'port_container_rust', minX: 24.4, maxX: 27.0, minY: 0.0, maxY: 2.6, minZ: 5.8, maxZ: 13.2 },
  { id: 'cont_em_b_top_n', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 24.4, maxX: 27.0, minY: 2.6, maxY: 5.2, minZ: -13.2, maxZ: -5.8 },
  { id: 'cont_em_b_top_s', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 24.4, maxX: 27.0, minY: 2.6, maxY: 5.2, minZ: 5.8, maxZ: 13.2 },
  { id: 'cont_em_c_n', zone: 'east_yard', category: 'wall', material: 'port_container_olive', minX: 10.4, maxX: 16.8, minY: 0.0, maxY: 2.6, minZ: -26.8, maxZ: -24.2 },
  { id: 'cont_em_c_s', zone: 'east_yard', category: 'wall', material: 'port_container_olive', minX: 10.4, maxX: 16.8, minY: 0.0, maxY: 2.6, minZ: 24.2, maxZ: 26.8 },
  { id: 'cont_em_d_n', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 22.0, maxX: 24.6, minY: 0.0, maxY: 2.6, minZ: -36.8, maxZ: -29.2 },
  { id: 'cont_em_d_s', zone: 'east_yard', category: 'wall', material: 'port_container_blue', minX: 22.0, maxX: 24.6, minY: 0.0, maxY: 2.6, minZ: 29.2, maxZ: 36.8 },
  { id: 'cont_quay_n', zone: 'quay', category: 'wall', material: 'port_container_mustard', minX: 40.0, maxX: 42.6, minY: 0.0, maxY: 2.6, minZ: -28.0, maxZ: -22.0 },
  { id: 'cont_quay_s', zone: 'quay', category: 'wall', material: 'port_container_mustard', minX: 40.0, maxX: 42.6, minY: 0.0, maxY: 2.6, minZ: 22.0, maxZ: 28.0 },
  { id: 'crane_leg_wn_n', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -25.6, maxX: -24.4, minY: 0.0, maxY: 6.4, minZ: -21.0, maxZ: -19.8 },
  { id: 'crane_leg_wn_s', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -25.6, maxX: -24.4, minY: 0.0, maxY: 6.4, minZ: 19.8, maxZ: 21.0 },
  { id: 'crane_leg_ws_n', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -25.6, maxX: -24.4, minY: 0.0, maxY: 6.4, minZ: -18.4, maxZ: -17.2 },
  { id: 'crane_leg_ws_s', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -25.6, maxX: -24.4, minY: 0.0, maxY: 6.4, minZ: 17.2, maxZ: 18.4 },
  { id: 'crane_leg_en_n', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -11.6, maxX: -10.4, minY: 0.0, maxY: 6.4, minZ: -21.0, maxZ: -19.8 },
  { id: 'crane_leg_en_s', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -11.6, maxX: -10.4, minY: 0.0, maxY: 6.4, minZ: 19.8, maxZ: 21.0 },
  { id: 'crane_leg_es_n', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -11.6, maxX: -10.4, minY: 0.0, maxY: 6.4, minZ: -18.4, maxZ: -17.2 },
  { id: 'crane_leg_es_s', zone: 'west_yard', category: 'pillar', material: 'port_crane_yellow', minX: -11.6, maxX: -10.4, minY: 0.0, maxY: 6.4, minZ: 17.2, maxZ: 18.4 },
  { id: 'crane_bridge_n', zone: 'west_yard', category: 'ceiling', material: 'port_crane_yellow', minX: -26.0, maxX: -10.0, minY: 6.4, maxY: 7.8, minZ: -21.0, maxZ: -17.2 },
  { id: 'crane_bridge_s', zone: 'west_yard', category: 'ceiling', material: 'port_crane_yellow', minX: -26.0, maxX: -10.0, minY: 6.4, maxY: 7.8, minZ: 17.2, maxZ: 21.0 },
  { id: 'crane_cab_n', zone: 'west_yard', category: 'ceiling', material: 'port_crane_yellow', minX: -24.0, maxX: -21.6, minY: 4.8, maxY: 6.4, minZ: -20.2, maxZ: -18.0 },
  { id: 'crane_cab_s', zone: 'west_yard', category: 'ceiling', material: 'port_crane_yellow', minX: -24.0, maxX: -21.6, minY: 4.8, maxY: 6.4, minZ: 18.0, maxZ: 20.2 },
  { id: 'truck_trailer_n', zone: 'hangar', category: 'wall', material: 'port_truck_trailer', minX: -42.0, maxX: -35.0, minY: 0.0, maxY: 3.2, minZ: -35.6, maxZ: -32.8 },
  { id: 'truck_trailer_s', zone: 'hangar', category: 'wall', material: 'port_truck_trailer', minX: -42.0, maxX: -35.0, minY: 0.0, maxY: 3.2, minZ: 32.8, maxZ: 35.6 },
  { id: 'truck_cab_n', zone: 'hangar', category: 'wall', material: 'port_truck_cab', minX: -35.0, maxX: -32.2, minY: 0.0, maxY: 2.7, minZ: -35.4, maxZ: -33.0 },
  { id: 'truck_cab_s', zone: 'hangar', category: 'wall', material: 'port_truck_cab', minX: -35.0, maxX: -32.2, minY: 0.0, maxY: 2.7, minZ: 33.0, maxZ: 35.4 },
  { id: 'forklift_mid_base_n', zone: 'control', category: 'cover_med', material: 'port_forklift_body', minX: -7.8, maxX: -5.4, minY: 0.0, maxY: 1.1, minZ: -25.6, maxZ: -23.6 },
  { id: 'forklift_mid_base_s', zone: 'control', category: 'cover_med', material: 'port_forklift_body', minX: -7.8, maxX: -5.4, minY: 0.0, maxY: 1.1, minZ: 23.6, maxZ: 25.6 },
  { id: 'forklift_mid_cab_n', zone: 'control', category: 'pillar', material: 'port_forklift_body', minX: -7.4, maxX: -5.8, minY: 1.1, maxY: 2.25, minZ: -25.2, maxZ: -24.0 },
  { id: 'forklift_mid_cab_s', zone: 'control', category: 'pillar', material: 'port_forklift_body', minX: -7.4, maxX: -5.8, minY: 1.1, maxY: 2.25, minZ: 24.0, maxZ: 25.2 },
  { id: 'forklift_east_base_n', zone: 'quay', category: 'cover_med', material: 'port_forklift_body', minX: 27.8, maxX: 30.2, minY: 0.0, maxY: 1.1, minZ: -19.2, maxZ: -17.2 },
  { id: 'forklift_east_base_s', zone: 'quay', category: 'cover_med', material: 'port_forklift_body', minX: 27.8, maxX: 30.2, minY: 0.0, maxY: 1.1, minZ: 17.2, maxZ: 19.2 },
  { id: 'forklift_east_cab_n', zone: 'quay', category: 'pillar', material: 'port_forklift_body', minX: 28.2, maxX: 29.8, minY: 1.1, maxY: 2.25, minZ: -18.8, maxZ: -17.6 },
  { id: 'forklift_east_cab_s', zone: 'quay', category: 'pillar', material: 'port_forklift_body', minX: 28.2, maxX: 29.8, minY: 1.1, maxY: 2.25, minZ: 17.6, maxZ: 18.8 },
  { id: 'cover_mid_bar_w_n', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: -7.8, maxX: -4.6, minY: 0.0, maxY: 0.88, minZ: -16.2, maxZ: -15.2 },
  { id: 'cover_mid_bar_w_s', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: -7.8, maxX: -4.6, minY: 0.0, maxY: 0.88, minZ: 15.2, maxZ: 16.2 },
  { id: 'cover_mid_bar_e_n', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: 4.6, maxX: 7.8, minY: 0.0, maxY: 0.88, minZ: -16.2, maxZ: -15.2 },
  { id: 'cover_mid_bar_e_s', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: 4.6, maxX: 7.8, minY: 0.0, maxY: 0.88, minZ: 15.2, maxZ: 16.2 },
  { id: 'cover_mid_n_bar_n', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: -2.4, maxX: 2.4, minY: 0.0, maxY: 0.88, minZ: -36.4, maxZ: -35.4 },
  { id: 'cover_mid_n_bar_s', zone: 'control', category: 'cover_med', material: 'port_concrete_barrier', minX: -2.4, maxX: 2.4, minY: 0.0, maxY: 0.88, minZ: 35.4, maxZ: 36.4 },
  { id: 'cover_blvd_w_n', zone: 'west_yard', category: 'cover_med', material: 'port_concrete_barrier', minX: -23.6, maxX: -20.4, minY: 0.0, maxY: 0.88, minZ: -4.2, maxZ: -3.2 },
  { id: 'cover_blvd_w_s', zone: 'west_yard', category: 'cover_med', material: 'port_concrete_barrier', minX: -23.6, maxX: -20.4, minY: 0.0, maxY: 0.88, minZ: 3.2, maxZ: 4.2 },
  { id: 'cover_blvd_e_n', zone: 'east_yard', category: 'cover_med', material: 'port_barrel_cluster', minX: 14.2, maxX: 16.4, minY: 0.0, maxY: 1.15, minZ: -4.2, maxZ: -2.6 },
  { id: 'cover_blvd_e_s', zone: 'east_yard', category: 'cover_med', material: 'port_barrel_cluster', minX: 14.2, maxX: 16.4, minY: 0.0, maxY: 1.15, minZ: 2.6, maxZ: 4.2 },
  { id: 'cover_quay_crates_m_n', zone: 'quay', category: 'cover_low', material: 'port_crate_wood', minX: 46.5, maxX: 48.0, minY: 0.0, maxY: 0.88, minZ: -7.2, maxZ: -4.8 },
  { id: 'cover_quay_crates_m_s', zone: 'quay', category: 'cover_low', material: 'port_crate_wood', minX: 46.5, maxX: 48.0, minY: 0.0, maxY: 0.88, minZ: 4.8, maxZ: 7.2 },
] as const;

/**
 * TERK EDİLMİŞ LİMAN — 16 Takım Doğuş Noktası (8 Kırmızı Kuzey, 8 Mavi Güney — 4v4 / 6v6).
 * Kaynak: design/PORT_MAP_SPEC.md §5
 */
export const PORT_SPAWN_POINTS: readonly SpawnPoint[] = [
  { id: 'red_1', team: 'red', x: -42.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_2', team: 'red', x: -35.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_3', team: 'red', x: -19.0, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_4', team: 'red', x: -11.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_5', team: 'red', x: 11.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_6', team: 'red', x: 19.0, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_7', team: 'red', x: 35.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'red_8', team: 'red', x: 42.5, y: 0.0, z: -54.5, yaw: Math.PI },
  { id: 'blue_1', team: 'blue', x: -42.5, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_2', team: 'blue', x: -35.5, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_3', team: 'blue', x: -19.0, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_4', team: 'blue', x: -11.5, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_5', team: 'blue', x: 11.5, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_6', team: 'blue', x: 19.0, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_7', team: 'blue', x: 35.5, y: 0.0, z: 54.5, yaw: 0.0 },
  { id: 'blue_8', team: 'blue', x: 42.5, y: 0.0, z: 54.5, yaw: 0.0 },
] as const;

/**
 * TERK EDİLMİŞ LİMAN — 55 Z-simetrik 2.5D çok katlı bot devriye noktası (zemin + Y=3.30m köprü ağı).
 * Kaynak: design/PORT_MAP_SPEC.md §6
 */
export const PORT_PATROL_WAYPOINTS: readonly MapPatrolWaypoint[] = [
  { id: 'wp_hangar_apron_n', lane: 'hangar', x: -39.0, y: 0.0, z: -29.0 },
  { id: 'wp_hangar_apron_s', lane: 'hangar', x: -39.0, y: 0.0, z: 29.0 },
  { id: 'wp_hangar_outer_n', lane: 'hangar', x: -44.0, y: 0.0, z: -8.0 },
  { id: 'wp_hangar_outer_s', lane: 'hangar', x: -44.0, y: 0.0, z: 8.0 },
  { id: 'wp_hangar_mid_w', lane: 'hangar', x: -44.0, y: 0.0, z: 0.0 },
  { id: 'wp_hangar_inner_n', lane: 'hangar', x: -35.0, y: 0.0, z: -10.0 },
  { id: 'wp_hangar_inner_s', lane: 'hangar', x: -35.0, y: 0.0, z: 10.0 },
  { id: 'wp_hangar_mid_e', lane: 'hangar', x: -35.0, y: 0.0, z: 0.0 },
  { id: 'wp_hangar_ramp_base_n', lane: 'hangar', x: -30.5, y: 0.0, z: -23.5 },
  { id: 'wp_hangar_ramp_base_s', lane: 'hangar', x: -30.5, y: 0.0, z: 23.5 },
  { id: 'wp_wy_exit_n', lane: 'west_yard', x: -28.0, y: 0.0, z: -40.0 },
  { id: 'wp_wy_exit_s', lane: 'west_yard', x: -28.0, y: 0.0, z: 40.0 },
  { id: 'wp_wy_guard_n', lane: 'west_yard', x: -22.6, y: 0.0, z: -34.4 },
  { id: 'wp_wy_guard_s', lane: 'west_yard', x: -22.6, y: 0.0, z: 34.4 },
  { id: 'wp_wy_crane_n', lane: 'west_yard', x: -18.0, y: 0.0, z: -19.0 },
  { id: 'wp_wy_crane_s', lane: 'west_yard', x: -18.0, y: 0.0, z: 19.0 },
  { id: 'wp_wy_tunnel_n', lane: 'west_yard', x: -19.0, y: 0.0, z: -9.8 },
  { id: 'wp_wy_tunnel_s', lane: 'west_yard', x: -19.0, y: 0.0, z: 9.8 },
  { id: 'wp_wy_blvd', lane: 'west_yard', x: -15.0, y: 0.0, z: 0.0 },
  { id: 'wp_mid_plaza_n', lane: 'control', x: -4.0, y: 0.0, z: -33.0 },
  { id: 'wp_mid_plaza_s', lane: 'control', x: -4.0, y: 0.0, z: 33.0 },
  { id: 'wp_mid_ramp_base_n', lane: 'control', x: 0.0, y: 0.0, z: -32.5 },
  { id: 'wp_mid_ramp_base_s', lane: 'control', x: 0.0, y: 0.0, z: 32.5 },
  { id: 'wp_mid_court_n', lane: 'control', x: 3.5, y: 0.0, z: -13.0 },
  { id: 'wp_mid_court_s', lane: 'control', x: 3.5, y: 0.0, z: 13.0 },
  { id: 'wp_ctrl_1f_n', lane: 'control', x: 0.0, y: 0.0, z: -5.5 },
  { id: 'wp_ctrl_1f_s', lane: 'control', x: 0.0, y: 0.0, z: 5.5 },
  { id: 'wp_ctrl_1f_w', lane: 'control', x: -4.5, y: 0.0, z: 0.0 },
  { id: 'wp_ctrl_1f_e', lane: 'control', x: 4.5, y: 0.0, z: 0.0 },
  { id: 'wp_ey_exit_n', lane: 'east_yard', x: 27.0, y: 0.0, z: -40.0 },
  { id: 'wp_ey_exit_s', lane: 'east_yard', x: 27.0, y: 0.0, z: 40.0 },
  { id: 'wp_ey_lane_n', lane: 'east_yard', x: 19.0, y: 0.0, z: -22.0 },
  { id: 'wp_ey_lane_s', lane: 'east_yard', x: 19.0, y: 0.0, z: 22.0 },
  { id: 'wp_ey_tunnel_n', lane: 'east_yard', x: 19.0, y: 0.0, z: -9.8 },
  { id: 'wp_ey_tunnel_s', lane: 'east_yard', x: 19.0, y: 0.0, z: 9.8 },
  { id: 'wp_ey_blvd', lane: 'east_yard', x: 15.0, y: 0.0, z: 0.0 },
  { id: 'wp_quay_guard_n', lane: 'quay', x: 34.2, y: 0.0, z: -34.4 },
  { id: 'wp_quay_guard_s', lane: 'quay', x: 34.2, y: 0.0, z: 34.4 },
  { id: 'wp_quay_apron_n', lane: 'quay', x: 34.5, y: 0.0, z: -22.5 },
  { id: 'wp_quay_apron_s', lane: 'quay', x: 34.5, y: 0.0, z: 22.5 },
  { id: 'wp_ws_1f_n', lane: 'quay', x: 38.0, y: 0.0, z: -5.5 },
  { id: 'wp_ws_1f_s', lane: 'quay', x: 38.0, y: 0.0, z: 5.5 },
  { id: 'wp_quay_sea_mid', lane: 'quay', x: 45.8, y: 0.0, z: 0.0 },
  { id: 'wp_quay_sea_n', lane: 'quay', x: 45.8, y: 0.0, z: -16.0 },
  { id: 'wp_quay_sea_s', lane: 'quay', x: 45.8, y: 0.0, z: 16.0 },
  { id: 'wp_cw_mezz_n', lane: 'catwalk', x: -30.0, y: 3.3, z: -8.0 },
  { id: 'wp_cw_mezz_s', lane: 'catwalk', x: -30.0, y: 3.3, z: 8.0 },
  { id: 'wp_cw_bridge_w', lane: 'catwalk', x: -18.0, y: 3.3, z: 0.0 },
  { id: 'wp_cw_spine_n', lane: 'catwalk', x: 0.0, y: 3.3, z: -16.0 },
  { id: 'wp_cw_spine_s', lane: 'catwalk', x: 0.0, y: 3.3, z: 16.0 },
  { id: 'wp_ctrl_2f_n', lane: 'catwalk', x: 0.0, y: 3.3, z: -5.5 },
  { id: 'wp_ctrl_2f_s', lane: 'catwalk', x: 0.0, y: 3.3, z: 5.5 },
  { id: 'wp_cw_bridge_e', lane: 'catwalk', x: 20.0, y: 3.3, z: 0.0 },
  { id: 'wp_ws_roof_n', lane: 'catwalk', x: 38.0, y: 3.3, z: -5.5 },
  { id: 'wp_ws_roof_s', lane: 'catwalk', x: 38.0, y: 3.3, z: 5.5 },
] as const;

/**
 * Three.js Euler('YXZ') dönüşüm sırasıyla birebir özdeş (R = R_y(yaw) · R_x(pitch) · R_z(roll))
 * saf lokal -> dünya koordinat dönüşümü.
 */
export function transformHeliLocalToWorld(
  hx: number,
  hy: number,
  hz: number,
  yaw: number,
  pitch: number,
  roll: number,
  lx: number,
  ly: number,
  lz: number
): Vec3 {
  // 1. Z (roll)
  const cz = Math.cos(roll);
  const sz = Math.sin(roll);
  const x1 = lx * cz - ly * sz;
  const y1 = lx * sz + ly * cz;
  const z1 = lz;
  // 2. X (pitch)
  const cx = Math.cos(pitch);
  const sx = Math.sin(pitch);
  const x2 = x1;
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;
  // 3. Y (yaw)
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return {
    x: hx + (x2 * cy + z2 * sy),
    y: hy + y2,
    z: hz + (-x2 * sy + z2 * cy),
  };
}

/**
 * Slot indeksi (0..7) için helikopter lokal harici bom / kapı ofsetini döndürür.
 * 0..3 -> sağ kapı (+1), 4..7 -> sol kapı (-1); zLocal ∈ {-3.9, -1.3, +1.3, +3.9}.
 */
export function getHeliIntroLocalSlotOffset(slotIndex: number): {
  side: 1 | -1;
  zLocal: number;
  rowIdx: number;
} {
  const safeSlotIndex = ((Math.trunc(slotIndex) % 8) + 8) % 8;
  const side: 1 | -1 = safeSlotIndex < 4 ? 1 : -1;
  const rowIdx = safeSlotIndex % 4;
  const zLocal = PORT_HELI_INTRO_CONFIG.slotLocalZ[rowIdx];
  return { side, zLocal, rowIdx };
}

/**
 * TERK EDİLMİŞ LİMAN — Maç başı senkron helikopterle harici bom (x_local = ±2.35 m) iniş hedefleri.
 * Kaynak: design/V1_7_0_HELI_AND_CHARACTER_SPEC.md §A.1 & §A.3
 */
export const PORT_HELI_DROP_SLOTS: Readonly<Record<TeamId, readonly SpawnPoint[]>> = {
  red: [
    { id: 'red_heli_1', team: 'red', x: 3.9, y: 0.0, z: -51.9, yaw: Math.PI },
    { id: 'red_heli_2', team: 'red', x: 1.3, y: 0.0, z: -51.9, yaw: Math.PI },
    { id: 'red_heli_3', team: 'red', x: -1.3, y: 0.0, z: -51.9, yaw: Math.PI },
    { id: 'red_heli_4', team: 'red', x: -3.9, y: 0.0, z: -51.9, yaw: Math.PI },
    { id: 'red_heli_5', team: 'red', x: 3.9, y: 0.0, z: -56.6, yaw: Math.PI },
    { id: 'red_heli_6', team: 'red', x: 1.3, y: 0.0, z: -56.6, yaw: Math.PI },
    { id: 'red_heli_7', team: 'red', x: -1.3, y: 0.0, z: -56.6, yaw: Math.PI },
    { id: 'red_heli_8', team: 'red', x: -3.9, y: 0.0, z: -56.6, yaw: Math.PI },
  ],
  blue: [
    { id: 'blue_heli_1', team: 'blue', x: -3.9, y: 0.0, z: 51.9, yaw: 0.0 },
    { id: 'blue_heli_2', team: 'blue', x: -1.3, y: 0.0, z: 51.9, yaw: 0.0 },
    { id: 'blue_heli_3', team: 'blue', x: 1.3, y: 0.0, z: 51.9, yaw: 0.0 },
    { id: 'blue_heli_4', team: 'blue', x: 3.9, y: 0.0, z: 51.9, yaw: 0.0 },
    { id: 'blue_heli_5', team: 'blue', x: -3.9, y: 0.0, z: 56.6, yaw: 0.0 },
    { id: 'blue_heli_6', team: 'blue', x: -1.3, y: 0.0, z: 56.6, yaw: 0.0 },
    { id: 'blue_heli_7', team: 'blue', x: 1.3, y: 0.0, z: 56.6, yaw: 0.0 },
    { id: 'blue_heli_8', team: 'blue', x: 3.9, y: 0.0, z: 56.6, yaw: 0.0 },
  ],
} as const;

/**
 * TARİHİ KASABA (desert, 105×130 m) — Çapraz köşe NW Kırmızı / SE Mavi harici bom iniş hedefleri.
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §1.3
 */
export const DESERT_HELI_DROP_SLOTS: Readonly<Record<TeamId, readonly SpawnPoint[]>> = {
  red: [
    { id: 'red_heli_1', team: 'red', x: -33.6, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_2', team: 'red', x: -36.2, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_3', team: 'red', x: -38.8, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_4', team: 'red', x: -41.4, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_5', team: 'red', x: -33.6, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_6', team: 'red', x: -36.2, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_7', team: 'red', x: -38.8, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_8', team: 'red', x: -41.4, y: 0.0, z: -55.35, yaw: -2.356 },
  ],
  blue: [
    { id: 'blue_heli_1', team: 'blue', x: 33.6, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_2', team: 'blue', x: 36.2, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_3', team: 'blue', x: 38.8, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_4', team: 'blue', x: 41.4, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_5', team: 'blue', x: 33.6, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_6', team: 'blue', x: 36.2, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_7', team: 'blue', x: 38.8, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_8', team: 'blue', x: 41.4, y: 0.0, z: 55.35, yaw: 0.785 },
  ],
} as const;

/**
 * KARLI ASKERİ ÜS (snow_base, 105×130 m) — Çapraz köşe NW Kırmızı / SE Mavi harici bom iniş hedefleri.
 * Kaynak: design/V1_7_0_MAP_REWORK_SPEC.md §1.3
 */
export const SNOW_BASE_HELI_DROP_SLOTS: Readonly<Record<TeamId, readonly SpawnPoint[]>> = {
  red: [
    { id: 'red_heli_1', team: 'red', x: -33.6, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_2', team: 'red', x: -36.2, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_3', team: 'red', x: -38.8, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_4', team: 'red', x: -41.4, y: 0.0, z: -50.65, yaw: -2.356 },
    { id: 'red_heli_5', team: 'red', x: -33.6, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_6', team: 'red', x: -36.2, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_7', team: 'red', x: -38.8, y: 0.0, z: -55.35, yaw: -2.356 },
    { id: 'red_heli_8', team: 'red', x: -41.4, y: 0.0, z: -55.35, yaw: -2.356 },
  ],
  blue: [
    { id: 'blue_heli_1', team: 'blue', x: 33.6, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_2', team: 'blue', x: 36.2, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_3', team: 'blue', x: 38.8, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_4', team: 'blue', x: 41.4, y: 0.0, z: 50.65, yaw: 0.785 },
    { id: 'blue_heli_5', team: 'blue', x: 33.6, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_6', team: 'blue', x: 36.2, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_7', team: 'blue', x: 38.8, y: 0.0, z: 55.35, yaw: 0.785 },
    { id: 'blue_heli_8', team: 'blue', x: 41.4, y: 0.0, z: 55.35, yaw: 0.785 },
  ],
} as const;

export function getHeliDropSlots(
  mapId: MapId
): Readonly<Record<TeamId, readonly SpawnPoint[]>> {
  if (mapId === 'desert') return DESERT_HELI_DROP_SLOTS;
  if (mapId === 'snow_base') return SNOW_BASE_HELI_DROP_SLOTS;
  return PORT_HELI_DROP_SLOTS;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function smoothstep01(value: number): number {
  const c = clamp01(value);
  return c * c * (3 - 2 * c);
}

/**
 * 12.5 sn sinematik helikopterle iple iniş sekansı (+ 6.0 sn banked climb uzaklaşma)
 * için YXZ rijit gövde dönüşümlü saf ve deterministik helikopter + oyuncu pozu hesaplayıcı.
 * Kaynak: design/V1_7_0_HELI_AND_CHARACTER_SPEC.md §A.2–§A.3
 */
export function evaluateHeliIntroPose(
  team: TeamId,
  slotIndex: number,
  elapsedSec: number,
  mapId: MapId = 'abandoned_port',
  landingSlot?: SpawnPoint
): HeliIntroPose {
  const cfg = PORT_HELI_INTRO_CONFIG;
  const dir = team === 'red' ? 1 : -1;
  const zDir = team === 'red' ? -1 : 1;
  const pads = getHeliIntroPads(mapId);
  const pad = team === 'red' ? pads.redHelipadCenter : pads.blueHelipadCenter;
  const safeSlotIndex = ((Math.trunc(slotIndex) % 8) + 8) % 8;
  const { side, zLocal, rowIdx } = getHeliIntroLocalSlotOffset(safeSlotIndex);
  const slot = landingSlot ?? getHeliDropSlots(mapId)[team][safeSlotIndex];
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const baseYaw = team === 'red' ? -Math.PI / 2 : Math.PI / 2;
  const hoverY = cfg.hoverAltitudeY;
  const boomY = cfg.ropeBoomAnchorY;

  // Faz 1: approach [0.0, 3.80)
  if (t < cfg.approachEndSec) {
    const u = clamp01(t / cfg.approachEndSec);
    const ease = 1 - Math.pow(1 - u, 3);
    const hx = pad.x + dir * (-66.0 * (1 - ease));
    const hy = hoverY + 9.5 * Math.pow(1 - u, 2);
    const hz = pad.z + zDir * (10.0 * Math.pow(1 - u, 2));
    const pitch =
      -0.15 * (1 - u) +
      0.17 * Math.sin(clamp01((u - 0.52) / 0.48) * Math.PI);
    const roll = dir * -0.09 * Math.sin(u * Math.PI);
    const doorOpen01 = smoothstep01(
      (t - cfg.doorOpenStartSec) / (cfg.approachEndSec - cfg.doorOpenStartSec)
    );
    const jumpLightState: 'amber' | 'green' =
      t >= cfg.jumpLightGreenSec ? 'green' : 'amber';
    const downwashIntensity = clamp01((u - 0.45) / 0.55);
    const playerWorld = transformHeliLocalToWorld(
      hx,
      hy,
      hz,
      baseYaw,
      pitch,
      roll,
      side * cfg.playerCabinOffsetX,
      cfg.playerAttachOffsetY,
      zLocal
    );
    const phase: HeliIntroPhase = 'approach';

    return {
      phase,
      elapsedSec: t,
      helicopter: {
        x: hx,
        y: hy,
        z: hz,
        yaw: baseYaw,
        pitch,
        roll,
        visible: true,
        doorOpen01,
        jumpLightState,
        ropeProgress01: 0,
        ropeLengthMeters: 0,
        rotorSpeed: 1.05,
        downwashIntensity,
      },
      player: {
        x: playerWorld.x,
        y: playerWorld.y,
        z: playerWorld.z,
        phase,
        stepOutProgress01: 0,
        descentProgress01: 0,
        ropeGripActive: false,
        landingImpact01: 0,
      },
    };
  }

  // Faz 2: rope_deploy [3.80, 4.55) & step_out [4.55, 5.60)
  if (t < cfg.stepOutEndSec) {
    const hx = pad.x;
    const hy = hoverY + Math.sin(t * 2.1) * 0.11;
    const hz = pad.z;
    const pitch = Math.cos(t * 1.4) * 0.018;
    const roll = Math.sin(t * 1.6) * 0.022;
    const ropeProgress01 = smoothstep01(
      (t - cfg.approachEndSec) / (cfg.ropeDeployEndSec - cfg.approachEndSec)
    );
    const ropeLengthMeters = (hy + boomY) * ropeProgress01;
    const pStep = smoothstep01((t - (4.35 + rowIdx * 0.06)) / 1.05);
    const lx =
      side *
      (cfg.playerCabinOffsetX +
        (cfg.playerRopeOffsetX - cfg.playerCabinOffsetX) * pStep);
    const ly =
      cfg.playerAttachOffsetY +
      Math.sin(pStep * Math.PI) * 0.1 +
      (cfg.playerStepOutOffsetY - cfg.playerAttachOffsetY) * pStep;
    const playerWorld = transformHeliLocalToWorld(
      hx,
      hy,
      hz,
      baseYaw,
      pitch,
      roll,
      lx,
      ly,
      zLocal
    );
    const phase: HeliIntroPhase =
      t < cfg.ropeDeployEndSec ? 'rope_deploy' : 'step_out';

    return {
      phase,
      elapsedSec: t,
      helicopter: {
        x: hx,
        y: hy,
        z: hz,
        yaw: baseYaw,
        pitch,
        roll,
        visible: true,
        doorOpen01: 1,
        jumpLightState: 'green',
        ropeProgress01,
        ropeLengthMeters,
        rotorSpeed: 1.1,
        downwashIntensity: 1.0,
      },
      player: {
        x: playerWorld.x,
        y: playerWorld.y,
        z: playerWorld.z,
        phase,
        stepOutProgress01: pStep,
        descentProgress01: 0,
        ropeGripActive: pStep >= 0.72,
        landingImpact01: 0,
      },
    };
  }

  const slotDelay = rowIdx * 0.15;
  const slotDur = 5.45;
  const tLand = cfg.stepOutEndSec + slotDelay + slotDur;
  const tSinceLand = t - tLand;
  const landingImpact01 =
    tSinceLand >= 0 && tSinceLand < 0.45
      ? Math.sin((tSinceLand / 0.45) * Math.PI)
      : 0;

  // Faz 3: descending [5.60, 11.80)
  if (t < cfg.descentEndSec) {
    const hx = pad.x;
    const hy = hoverY + Math.sin(t * 2.1) * 0.11;
    const hz = pad.z;
    const pitch = Math.cos(t * 1.4) * 0.018;
    const roll = Math.sin(t * 1.6) * 0.022;
    const u = clamp01((t - (cfg.stepOutEndSec + slotDelay)) / slotDur);
    const s = 0.22 * u * u + 0.56 * u + 0.22 * (3 * u * u - 2 * u * u * u);
    const descentStartWorld = transformHeliLocalToWorld(
      hx,
      hy,
      hz,
      baseYaw,
      pitch,
      roll,
      side * cfg.playerRopeOffsetX,
      cfg.playerStepOutOffsetY,
      zLocal
    );
    const yStart = landingSlot ? descentStartWorld.y : hy + cfg.playerStepOutOffsetY;
    const env = Math.sin(u * Math.PI);
    const swayX = Math.sin(t * 2.9 + safeSlotIndex * 1.25) * 0.065 * env;
    const swayZ = Math.cos(t * 2.5 + safeSlotIndex * 0.95) * 0.055 * env;
    const travel = smoothstep01(u);
    const playerX = landingSlot
      ? descentStartWorld.x + (slot.x - descentStartWorld.x) * travel + swayX
      : slot.x + swayX;
    const playerZ = landingSlot
      ? descentStartWorld.z + (slot.z - descentStartWorld.z) * travel + swayZ
      : slot.z + swayZ;
    const phase: HeliIntroPhase = 'descending';

    return {
      phase,
      elapsedSec: t,
      helicopter: {
        x: hx,
        y: hy,
        z: hz,
        yaw: baseYaw,
        pitch,
        roll,
        visible: true,
        doorOpen01: 1,
        jumpLightState: 'green',
        ropeProgress01: 1,
        ropeLengthMeters: hy + boomY,
        rotorSpeed: 1.12,
        downwashIntensity: 1.0,
      },
      player: {
        x: playerX,
        y: Math.max(0, yStart * (1 - s)),
        z: playerZ,
        phase,
        stepOutProgress01: 1,
        descentProgress01: s,
        ropeGripActive: u < 0.98,
        landingImpact01,
      },
    };
  }

  // Faz 4: touchdown [11.80, 12.50) & done / exfil [12.00, 18.50)
  const phase: HeliIntroPhase = t < cfg.durationSec ? 'touchdown' : 'done';
  const ropeProgress01 =
    t < cfg.ropeRetractEndSec
      ? 1 -
        clamp01(
          (t - cfg.descentEndSec) / (cfg.ropeRetractEndSec - cfg.descentEndSec)
        )
      : 0;

  const exfilDz = mapId === 'abandoned_port' ? 18.0 : 20.0;
  const exfilYawDrift = mapId === 'abandoned_port' ? 0.28 : 0.3;

  let hx: number;
  let hy: number;
  let hz: number;
  let yaw: number;
  let pitch: number;
  let roll: number;
  let rotorSpeed: number;
  let downwashIntensity: number;

  if (t < cfg.exfilStartSec) {
    hx = pad.x;
    hy = hoverY + Math.sin(t * 2.1) * 0.11;
    hz = pad.z;
    yaw = baseYaw;
    pitch = Math.cos(t * 1.4) * 0.018;
    roll = Math.sin(t * 1.6) * 0.022;
    rotorSpeed = 1.12;
    downwashIntensity = 1.0;
  } else {
    const v = clamp01(
      (t - cfg.exfilStartSec) / (cfg.exfilEndSec - cfg.exfilStartSec)
    );
    const vEase = v * v;
    hx = pad.x + dir * (92.0 * vEase);
    hy = hoverY + 27.5 * Math.pow(v, 1.45);
    hz = pad.z + zDir * (exfilDz * vEase);
    yaw = baseYaw + dir * exfilYawDrift * smoothstep01(v);
    pitch = -0.26 * Math.sin(Math.min(1, v * 2.4) * Math.PI * 0.5);
    roll = dir * 0.28 * Math.sin(Math.min(1, v * 1.4) * Math.PI);
    downwashIntensity = Math.max(0, 1 - v * 2.8);
    rotorSpeed = 1.24;
  }

  const visible = t < cfg.exfilEndSec;
  const ropeLengthMeters = (hy + boomY) * ropeProgress01;

  return {
    phase,
    elapsedSec: t,
    helicopter: {
      x: hx,
      y: hy,
      z: hz,
      yaw,
      pitch,
      roll,
      visible,
      doorOpen01: 1,
      jumpLightState: 'green',
      ropeProgress01,
      ropeLengthMeters,
      rotorSpeed,
      downwashIntensity,
    },
    player: {
      x: slot.x,
      y: 0,
      z: slot.z,
      phase,
      stepOutProgress01: 1,
      descentProgress01: 1,
      ropeGripActive: false,
      landingImpact01,
    },
  };
}

/**
 * TERK EDİLMİŞ LİMAN — Bayrak Taşıma (CTF) hedef koordinatları.
 * Kaynak: design/V1_8_0_CTF_AND_VARIANTS_SPEC.md §3.2
 */
export const PORT_FUTURE_OBJECTIVES: Readonly<MapFutureObjectives> = {
  ctf: {
    flagRed: { id: 'ctf_flag_red', x: 0.0, y: 0.0, z: -54.25, radiusMeters: 2.0 },
    flagBlue: { id: 'ctf_flag_blue', x: 0.0, y: 0.0, z: 54.25, radiusMeters: 2.0 },
    escapeNorth: { id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -48.5, widthMeters: 3.4, lengthMeters: 32.0 },
    escapeSouth: { id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 48.5, widthMeters: 3.4, lengthMeters: 32.0 },
  },
} as const;
