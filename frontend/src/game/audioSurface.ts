import type { MapDefinition, MapId, MapMaterialId, Vec3 } from '@breakshooter/shared';

export type SurfaceMaterial = 'tile' | 'asphalt' | 'metal';

const METAL_MATERIALS: ReadonlySet<MapMaterialId> = new Set<MapMaterialId>([
  'port_catwalk_grate',
  'port_ramp_tread',
  'port_container_rust',
  'port_container_blue',
  'port_container_olive',
  'port_container_mustard',
  'port_crane_yellow',
  'port_hangar_metal',
  'port_railing_steel',
  'port_barrel_cluster',
  'port_forklift_body',
  'port_truck_trailer',
  'port_truck_cab',
  'snow_steel_truss',
  'snow_catwalk_grate',
  'snow_ramp_tread',
  'snow_container_navy',
  'snow_container_red',
]);

const TILE_MATERIALS: ReadonlySet<MapMaterialId> = new Set<MapMaterialId>([
  'mall_floor_tile',
  'cover_counter_tile',
  'fountain_stone',
  'desert_sandstone_trim',
  'desert_arch_stone',
  'desert_stone_floor',
  'desert_stone_stair',
  'desert_terracotta_roof',
]);

const FOOT_SURFACE_TOLERANCE_Y = 0.35;
const IMPACT_SURFACE_TOLERANCE = 0.16;

/**
 * Harita çarpışma materyalini akustik yüzey sınıfına (`tile` | `asphalt` | `metal`) eşler.
 */
export function resolveColliderSurface(material: MapMaterialId): SurfaceMaterial {
  if (METAL_MATERIALS.has(material)) {
    return 'metal';
  }
  if (TILE_MATERIALS.has(material)) {
    return 'tile';
  }
  if (
    material.startsWith('port_') ||
    material.startsWith('desert_') ||
    material.startsWith('snow_')
  ) {
    return 'asphalt';
  }
  return 'tile';
}

export function getDefaultMapSurface(
  mapOrId: MapDefinition | MapId
): SurfaceMaterial {
  const mapId = typeof mapOrId === 'string' ? mapOrId : mapOrId.id;
  return mapId === 'abandoned_port' ||
    mapId === 'desert' ||
    mapId === 'snow_base'
    ? 'asphalt'
    : 'tile';
}

/**
 * Oyuncunun ayak tabanı `(x, y, z)` altındaki en uygun çarpışma kutusu üst yüzeyini
 * (`|y - maxY| <= 0.35`, `x` ve `z` kutu içinde) bularak akustik yüzey türünü döndürür.
 */
export function resolveSurfaceMaterial(
  x: number,
  y: number,
  z: number,
  mapDef: MapDefinition
): SurfaceMaterial {
  const colliders = mapDef.colliders;
  let bestMaterial: MapMaterialId | null = null;
  let bestDiff = Infinity;
  let bestIsSpecific = false;

  for (let i = 0; i < colliders.length; i += 1) {
    const c = colliders[i];
    if (c.category === 'ceiling') continue;
    if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;

    const diff = Math.abs(y - c.maxY);
    if (diff > FOOT_SURFACE_TOLERANCE_Y) continue;

    const isSpecific = c.category !== 'floor';
    const isCloser = diff < bestDiff - 0.02;
    const isTieBetter =
      Math.abs(diff - bestDiff) <= 0.02 && isSpecific && !bestIsSpecific;

    if (isCloser || isTieBetter) {
      bestDiff = diff;
      bestMaterial = c.material;
      bestIsSpecific = isSpecific;
    }
  }

  if (bestMaterial !== null) {
    return resolveColliderSurface(bestMaterial);
  }
  return getDefaultMapSurface(mapDef);
}

/**
 * Mermi veya bomba sekme noktasındaki en yakın çarpışma yüzeyini bularak akustik yüzey türünü döndürür.
 */
export function resolveImpactSurface(
  point: Vec3,
  mapDef: MapDefinition
): SurfaceMaterial {
  const colliders = mapDef.colliders;
  let bestMaterial: MapMaterialId | null = null;
  let bestDistSq = Infinity;
  let bestIsSpecific = false;

  for (let i = 0; i < colliders.length; i += 1) {
    const c = colliders[i];
    if (
      point.x < c.minX - IMPACT_SURFACE_TOLERANCE ||
      point.x > c.maxX + IMPACT_SURFACE_TOLERANCE ||
      point.y < c.minY - IMPACT_SURFACE_TOLERANCE ||
      point.y > c.maxY + IMPACT_SURFACE_TOLERANCE ||
      point.z < c.minZ - IMPACT_SURFACE_TOLERANCE ||
      point.z > c.maxZ + IMPACT_SURFACE_TOLERANCE
    ) {
      continue;
    }

    const dx = point.x < c.minX ? c.minX - point.x : point.x > c.maxX ? point.x - c.maxX : 0;
    const dy = point.y < c.minY ? c.minY - point.y : point.y > c.maxY ? point.y - c.maxY : 0;
    const dz = point.z < c.minZ ? c.minZ - point.z : point.z > c.maxZ ? point.z - c.maxZ : 0;
    const distSq = dx * dx + dy * dy + dz * dz;

    const isSpecific = c.category !== 'floor' && c.category !== 'ceiling';
    const isCloser = distSq < bestDistSq - 1e-4;
    const isTieBetter =
      Math.abs(distSq - bestDistSq) <= 1e-4 && isSpecific && !bestIsSpecific;

    if (isCloser || isTieBetter) {
      bestDistSq = distSq;
      bestMaterial = c.material;
      bestIsSpecific = isSpecific;
    }
  }

  if (bestMaterial !== null) {
    return resolveColliderSurface(bestMaterial);
  }
  return getDefaultMapSurface(mapDef);
}
