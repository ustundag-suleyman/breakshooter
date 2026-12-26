import * as THREE from 'three';
import { AVM_MAP_COLLIDERS, type MapCollider, type MapMaterialId } from '@breakshooter/shared';
import type { TextureAtlas } from './TextureAtlas.ts';

const TILE_METERS = 2.0;

/**
 * Tek satırda sığacak materyallerde dikey V koordinatını kutu yüksekliğine 0..1 oturtur
 * (örn. saksı alt taş + üst yaprak, tezgah üst mermer + alt mozaik, bank tahta + ayak).
 */
const FULL_HEIGHT_V_MATERIALS = new Set<MapMaterialId>([
  'cover_wood_bench',
  'cover_counter_tile',
  'cover_planter_green',
  'spawn_wall_red',
  'spawn_wall_blue',
]);

interface GeometryAccumulator {
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
}

function pushQuad(
  acc: GeometryAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  normal: [number, number, number],
  uMax: number,
  vMax: number
): void {
  const base = acc.positions.length / 3;
  acc.positions.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2]
  );
  acc.normals.push(
    normal[0], normal[1], normal[2],
    normal[0], normal[1], normal[2],
    normal[0], normal[1], normal[2],
    normal[0], normal[1], normal[2]
  );
  // CanvasTexture flipY = true -> v=1 üst, v=0 alt
  acc.uvs.push(
    0, 0,
    uMax, 0,
    uMax, vMax,
    0, vMax
  );
  acc.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function appendBoxCollider(acc: GeometryAccumulator, box: MapCollider): void {
  const { minX, maxX, minY, maxY, minZ, maxZ, material } = box;
  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;

  const uX = Math.max(0.25, w / TILE_METERS);
  const uZ = Math.max(0.25, d / TILE_METERS);
  const vH = FULL_HEIGHT_V_MATERIALS.has(material) ? 1.0 : Math.max(0.25, h / TILE_METERS);

  // +Y (üst yüz)
  pushQuad(
    acc,
    [minX, maxY, maxZ],
    [maxX, maxY, maxZ],
    [maxX, maxY, minZ],
    [minX, maxY, minZ],
    [0, 1, 0],
    uX,
    uZ
  );

  // -Y (alt yüz — özellikle tavanın içten görünen yüzü)
  pushQuad(
    acc,
    [minX, minY, minZ],
    [maxX, minY, minZ],
    [maxX, minY, maxZ],
    [minX, minY, maxZ],
    [0, -1, 0],
    uX,
    uZ
  );

  // +Z (güney yüzü)
  pushQuad(
    acc,
    [minX, minY, maxZ],
    [maxX, minY, maxZ],
    [maxX, maxY, maxZ],
    [minX, maxY, maxZ],
    [0, 0, 1],
    uX,
    vH
  );

  // -Z (kuzey yüzü)
  pushQuad(
    acc,
    [maxX, minY, minZ],
    [minX, minY, minZ],
    [minX, maxY, minZ],
    [maxX, maxY, minZ],
    [0, 0, -1],
    uX,
    vH
  );

  // +X (doğu yüzü)
  pushQuad(
    acc,
    [maxX, minY, maxZ],
    [maxX, minY, minZ],
    [maxX, maxY, minZ],
    [maxX, maxY, maxZ],
    [1, 0, 0],
    uZ,
    vH
  );

  // -X (batı yüzü)
  pushQuad(
    acc,
    [minX, minY, minZ],
    [minX, minY, maxZ],
    [minX, maxY, maxZ],
    [minX, maxY, minZ],
    [-1, 0, 0],
    uZ,
    vH
  );
}

export interface BuiltMapScene {
  group: THREE.Group;
  meshCount: number;
  dispose: () => void;
}

/**
 * AVM_MAP_COLLIDERS (58 kutu) verisini 14 MapMaterialId grubunda birleştirerek
 * en fazla 14 statik draw call ile çizer.
 */
export function buildAvmMapScene(
  atlas: TextureAtlas,
  colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS
): BuiltMapScene {
  const buckets = new Map<MapMaterialId, GeometryAccumulator>();

  for (let i = 0; i < colliders.length; i += 1) {
    const collider = colliders[i];
    let acc = buckets.get(collider.material);
    if (!acc) {
      acc = { positions: [], normals: [], uvs: [], indices: [] };
      buckets.set(collider.material, acc);
    }
    appendBoxCollider(acc, collider);
  }

  const group = new THREE.Group();
  group.name = 'avm_map_static';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  for (const [materialId, acc] of buckets.entries()) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
    geom.setIndex(acc.indices);
    geom.computeBoundingSphere();

    const mapTex = atlas.getMapTexture(materialId);
    const matOptions: THREE.MeshLambertMaterialParameters = {
      map: mapTex,
    };

    if (materialId === 'fountain_water') {
      matOptions.emissive = new THREE.Color(0x0b2c3d);
      matOptions.emissiveIntensity = 0.28;
    } else if (materialId === 'mall_ceiling_grid') {
      matOptions.emissive = new THREE.Color(0x3a2618);
      matOptions.emissiveIntensity = 0.28;
    } else if (materialId === 'spawn_wall_red') {
      matOptions.emissive = new THREE.Color(0x2e0f0e);
      matOptions.emissiveIntensity = 0.14;
    } else if (materialId === 'spawn_wall_blue') {
      matOptions.emissive = new THREE.Color(0x0d1d3a);
      matOptions.emissiveIntensity = 0.14;
    }

    const material = new THREE.MeshLambertMaterial(matOptions);
    const mesh = new THREE.Mesh(geom, material);
    mesh.name = `map_batch_${materialId}`;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.frustumCulled = false;

    group.add(mesh);
    geometries.push(geom);
    materials.push(material);
  }

  return {
    group,
    meshCount: geometries.length,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
