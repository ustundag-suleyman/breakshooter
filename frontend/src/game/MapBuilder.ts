import * as THREE from 'three';
import {
  AVM_MAP_COLLIDERS,
  getMapDefinition,
  type MapCollider,
  type MapId,
  type MapMaterialId,
} from '@breakshooter/shared';
import type { VisualStyle } from './settings.ts';
import { getSnowMaterialSurfaceProps, type TextureAtlas } from './TextureAtlas.ts';

const TILE_METERS = 2.0;
const FLOOR_AO_SUBDIV_METERS = 2.0;

/**
 * Tek satırda sığacak materyallerde dikey V koordinatını kutu yüksekliğine 0..1 oturtur
 * (örn. saksı alt taş + üst yaprak, korkuluk, forklift/kamyon kupası, Jersey bariyer, üs bandı).
 */
const FULL_HEIGHT_V_MATERIALS = new Set<MapMaterialId>([
  'cover_wood_bench',
  'cover_counter_tile',
  'cover_planter_green',
  'spawn_wall_red',
  'spawn_wall_blue',
  'port_railing_steel',
  'port_forklift_body',
  'port_truck_cab',
  'port_concrete_barrier',
  'port_barrel_cluster',
  'port_spawn_red',
  'port_spawn_blue',
  'desert_stone_stair',
  'desert_wood_crate',
  'desert_sandbag',
  'desert_spawn_red',
  'desert_spawn_blue',
  'snow_ramp_tread',
  'snow_wood_crate',
  'snow_sandbag',
  'snow_spawn_red',
  'snow_spawn_blue',
  'snow_container_navy',
  'snow_container_red',
]);

/**
 * Gölge atmaması ZORUNLU çarpışma materyalleri (VISUAL_STYLE_V1_5_0.md §2.3 & §4, SNOW_BASE_SPEC_V1_6_0.md §2):
 * - mall_ceiling_grid: AVM kapalı tavanı zemini asla karartmamalı
 * - port_fence_chainlink: Tel örgü gölge gürültüsü üretmemeli
 * - Zemin döşemeleri: Alt boşluğa gölge atmasına gerek yok (yalnızca receiveShadow=true)
 */
const NO_CAST_SHADOW_MATERIALS = new Set<MapMaterialId>([
  'mall_ceiling_grid',
  'port_fence_chainlink',
  'mall_floor_tile',
  'port_asphalt_yard',
  'desert_sand_cobble',
  'snow_ground',
  'snow_asphalt_road',
  'snow_bunker_floor',
]);

interface GeometryAccumulator {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors?: number[];
  indices: number[];
}

interface ColorGeometryAccumulator {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

interface VertexAoProfile {
  tintR: number;
  tintG: number;
  tintB: number;
  factors: readonly [number, number, number, number];
}

interface ColliderSpatialGrid {
  cellSize: number;
  cells: Map<number, MapCollider[]>;
}

function getVertexAoProfile(mapId: MapId): VertexAoProfile {
  const c = new THREE.Color();
  if (mapId === 'snow_base') {
    c.setHex(0x3a4a5e);
    return { tintR: c.r, tintG: c.g, tintB: c.b, factors: [1.0, 0.82, 0.68, 0.58] };
  }
  if (mapId === 'desert') {
    c.setHex(0x4a3825);
    return { tintR: c.r, tintG: c.g, tintB: c.b, factors: [1.0, 0.8, 0.66, 0.56] };
  }
  if (mapId === 'abandoned_port') {
    c.setHex(0x222c38);
    return { tintR: c.r, tintG: c.g, tintB: c.b, factors: [1.0, 0.8, 0.66, 0.56] };
  }
  // avm_food_court
  c.setHex(0x473e37);
  return { tintR: c.r, tintG: c.g, tintB: c.b, factors: [1.0, 0.84, 0.72, 0.64] };
}

function buildColliderSpatialGrid(colliders: readonly MapCollider[]): ColliderSpatialGrid {
  const cellSize = 4.0;
  const cells = new Map<number, MapCollider[]>();
  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (box.category === 'floor') continue;
    const minCx = Math.floor((box.minX - 0.5) / cellSize);
    const maxCx = Math.floor((box.maxX + 0.5) / cellSize);
    const minCz = Math.floor((box.minZ - 0.5) / cellSize);
    const maxCz = Math.floor((box.maxZ + 0.5) / cellSize);
    for (let cx = minCx; cx <= maxCx; cx += 1) {
      for (let cz = minCz; cz <= maxCz; cz += 1) {
        const key = (cx + 2048) * 4096 + (cz + 2048);
        let list = cells.get(key);
        if (!list) {
          list = [];
          cells.set(key, list);
        }
        list.push(box);
      }
    }
  }
  return { cellSize, cells };
}

function isPointOccluded(
  px: number,
  py: number,
  pz: number,
  grid: ColliderSpatialGrid,
  selfBox: MapCollider
): boolean {
  const cx = Math.floor(px / grid.cellSize);
  const cz = Math.floor(pz / grid.cellSize);
  const key = (cx + 2048) * 4096 + (cz + 2048);
  const list = grid.cells.get(key);
  if (!list) return false;
  for (let i = 0; i < list.length; i += 1) {
    const b = list[i];
    if (b === selfBox) continue;
    if (
      px >= b.minX &&
      px <= b.maxX &&
      py >= b.minY &&
      py <= b.maxY &&
      pz >= b.minZ &&
      pz <= b.maxZ
    ) {
      return true;
    }
  }
  return false;
}

interface VertexAoContext {
  grid: ColliderSpatialGrid;
  profile: VertexAoProfile;
}

function createGeometryAcc(withVertexColors = false): GeometryAccumulator {
  return withVertexColors
    ? { positions: [], normals: [], uvs: [], colors: [], indices: [] }
    : { positions: [], normals: [], uvs: [], indices: [] };
}

function createColorAcc(): ColorGeometryAccumulator {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function pushQuad(
  acc: GeometryAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  normal: [number, number, number],
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number,
  ao?: VertexAoContext,
  selfBox?: MapCollider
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
    uMin, vMin,
    uMax, vMin,
    uMax, vMax,
    uMin, vMax
  );
  if (acc.colors) {
    if (ao && selfBox) {
      const [nx, ny, nz] = normal;
      const isVerticalFace = Math.abs(ny) < 0.1;
      // Yüz düzlemindeki 2 teğet birim ekseni
      let t1x = 1;
      let t1y = 0;
      let t1z = 0;
      let t2x = 0;
      let t2y = 0;
      let t2z = 1;
      if (Math.abs(nx) > 0.5) {
        t1x = 0; t1y = 0; t1z = 1;
        t2x = 0; t2y = 1; t2z = 0;
      } else if (Math.abs(nz) > 0.5) {
        t1x = 1; t1y = 0; t1z = 0;
        t2x = 0; t2y = 1; t2z = 0;
      }

      const cx = (p0[0] + p1[0] + p2[0] + p3[0]) * 0.25;
      const cy = (p0[1] + p1[1] + p2[1] + p3[1]) * 0.25;
      const cz = (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25;

      const corners: readonly [number, number, number][] = [p0, p1, p2, p3];
      const { tintR, tintG, tintB, factors } = ao.profile;
      const epsN = 0.14;
      const offsetT = 0.42;

      for (let i = 0; i < 4; i += 1) {
        const vx = corners[i][0];
        const vy = corners[i][1];
        const vz = corners[i][2];

        const d1 = (vx - cx) * t1x + (vy - cy) * t1y + (vz - cz) * t1z;
        const d2 = (vx - cx) * t2x + (vy - cy) * t2y + (vz - cz) * t2z;
        const s1 = d1 >= 0 ? 1 : -1;
        const s2 = d2 >= 0 ? 1 : -1;

        const baseX = vx + nx * epsN;
        const baseY = vy + ny * epsN;
        const baseZ = vz + nz * epsN;

        let occ = 0;
        if (
          isPointOccluded(
            baseX + s1 * t1x * offsetT,
            baseY + s1 * t1y * offsetT,
            baseZ + s1 * t1z * offsetT,
            ao.grid,
            selfBox
          )
        ) {
          occ += 1;
        }
        if (
          isPointOccluded(
            baseX + s2 * t2x * offsetT,
            baseY + s2 * t2y * offsetT,
            baseZ + s2 * t2z * offsetT,
            ao.grid,
            selfBox
          )
        ) {
          occ += 1;
        }
        if (
          isPointOccluded(
            baseX + s1 * t1x * offsetT + s2 * t2x * offsetT,
            baseY + s1 * t1y * offsetT + s2 * t2y * offsetT,
            baseZ + s1 * t1z * offsetT + s2 * t2z * offsetT,
            ao.grid,
            selfBox
          )
        ) {
          occ += 1;
        }

        let factor = factors[occ];
        if (isVerticalFace && vy <= 0.05) {
          factor = Math.min(factor, 0.88);
        }

        const r = tintR + (1 - tintR) * factor;
        const g = tintG + (1 - tintG) * factor;
        const b = tintB + (1 - tintB) * factor;
        acc.colors.push(r, g, b);
      }
    } else {
      acc.colors.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    }
  }
  acc.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

const _tmpColor = new THREE.Color();

function pushColoredQuad(
  acc: ColorGeometryAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  normal: [number, number, number],
  hex: number
): void {
  _tmpColor.setHex(hex);
  const r = _tmpColor.r;
  const g = _tmpColor.g;
  const b = _tmpColor.b;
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
  acc.colors.push(r, g, b, r, g, b, r, g, b, r, g, b);
  acc.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushColoredTri(
  acc: ColorGeometryAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  normal: [number, number, number],
  hex: number
): void {
  _tmpColor.setHex(hex);
  const r = _tmpColor.r;
  const g = _tmpColor.g;
  const b = _tmpColor.b;
  const base = acc.positions.length / 3;
  acc.positions.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2]
  );
  acc.normals.push(
    normal[0], normal[1], normal[2],
    normal[0], normal[1], normal[2],
    normal[0], normal[1], normal[2]
  );
  acc.colors.push(r, g, b, r, g, b, r, g, b);
  acc.indices.push(base, base + 1, base + 2);
}

function pushColoredBox(
  acc: ColorGeometryAccumulator,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  topHex: number,
  sideHex: number = topHex,
  bottomHex: number = sideHex
): void {
  // +Y
  pushColoredQuad(
    acc,
    [minX, maxY, maxZ],
    [maxX, maxY, maxZ],
    [maxX, maxY, minZ],
    [minX, maxY, minZ],
    [0, 1, 0],
    topHex
  );
  // -Y
  pushColoredQuad(
    acc,
    [minX, minY, minZ],
    [maxX, minY, minZ],
    [maxX, minY, maxZ],
    [minX, minY, maxZ],
    [0, -1, 0],
    bottomHex
  );
  // +Z
  pushColoredQuad(
    acc,
    [minX, minY, maxZ],
    [maxX, minY, maxZ],
    [maxX, maxY, maxZ],
    [minX, maxY, maxZ],
    [0, 0, 1],
    sideHex
  );
  // -Z
  pushColoredQuad(
    acc,
    [maxX, minY, minZ],
    [minX, minY, minZ],
    [minX, maxY, minZ],
    [maxX, maxY, minZ],
    [0, 0, -1],
    sideHex
  );
  // +X
  pushColoredQuad(
    acc,
    [maxX, minY, maxZ],
    [maxX, minY, minZ],
    [maxX, maxY, minZ],
    [maxX, maxY, maxZ],
    [1, 0, 0],
    sideHex
  );
  // -X
  pushColoredQuad(
    acc,
    [minX, minY, minZ],
    [minX, minY, maxZ],
    [minX, maxY, maxZ],
    [minX, maxY, minZ],
    [-1, 0, 0],
    sideHex
  );
}

function pushColoredFlatY(
  acc: ColorGeometryAccumulator,
  minX: number,
  maxX: number,
  y: number,
  minZ: number,
  maxZ: number,
  hex: number
): void {
  pushColoredQuad(
    acc,
    [minX, y, maxZ],
    [maxX, y, maxZ],
    [maxX, y, minZ],
    [minX, y, minZ],
    [0, 1, 0],
    hex
  );
}

function buildTexturedGeometry(acc: GeometryAccumulator): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
  if (acc.colors && acc.colors.length > 0) {
    geom.setAttribute('color', new THREE.Float32BufferAttribute(acc.colors, 3));
  }
  geom.setIndex(acc.indices);
  geom.computeBoundingSphere();
  return geom;
}

function buildColoredGeometry(acc: ColorGeometryAccumulator): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(acc.colors, 3));
  geom.setIndex(acc.indices);
  geom.computeBoundingSphere();
  return geom;
}

function finalizeStaticMesh(
  name: string,
  geom: THREE.BufferGeometry,
  material: THREE.Material,
  castShadow = false,
  receiveShadow = false
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, material);
  mesh.name = name;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.frustumCulled = false;
  return mesh;
}

function appendBoxCollider(
  acc: GeometryAccumulator,
  box: MapCollider,
  ao?: VertexAoContext
): void {
  const { minX, maxX, minY, maxY, minZ, maxZ, material } = box;
  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;

  const uX = Math.max(0.25, w / TILE_METERS);
  const uZ = Math.max(0.25, d / TILE_METERS);
  const vH = FULL_HEIGHT_V_MATERIALS.has(material) ? 1.0 : Math.max(0.25, h / TILE_METERS);

  // +Y (üst yüz): stylized modda büyük zemin levhalarını 2×2 m alt quad'lara böl (temas Vertex AO)
  if (ao && box.category === 'floor' && w > FLOOR_AO_SUBDIV_METERS && d > FLOOR_AO_SUBDIV_METERS) {
    const stepsX = Math.max(1, Math.ceil(w / FLOOR_AO_SUBDIV_METERS));
    const stepsZ = Math.max(1, Math.ceil(d / FLOOR_AO_SUBDIV_METERS));
    const dx = w / stepsX;
    const dz = d / stepsZ;
    for (let ix = 0; ix < stepsX; ix += 1) {
      const x0 = minX + ix * dx;
      const x1 = ix === stepsX - 1 ? maxX : x0 + dx;
      const u0 = (x0 - minX) / TILE_METERS;
      const u1 = (x1 - minX) / TILE_METERS;
      for (let iz = 0; iz < stepsZ; iz += 1) {
        const z0 = minZ + iz * dz;
        const z1 = iz === stepsZ - 1 ? maxZ : z0 + dz;
        const v0 = (maxZ - z1) / TILE_METERS;
        const v1 = (maxZ - z0) / TILE_METERS;
        pushQuad(
          acc,
          [x0, maxY, z1],
          [x1, maxY, z1],
          [x1, maxY, z0],
          [x0, maxY, z0],
          [0, 1, 0],
          u0,
          u1,
          v0,
          v1,
          ao,
          box
        );
      }
    }
  } else {
    pushQuad(
      acc,
      [minX, maxY, maxZ],
      [maxX, maxY, maxZ],
      [maxX, maxY, minZ],
      [minX, maxY, minZ],
      [0, 1, 0],
      0,
      uX,
      0,
      uZ,
      ao,
      box
    );
  }

  // -Y (alt yüz — özellikle tavanın içten görünen yüzü)
  pushQuad(
    acc,
    [minX, minY, minZ],
    [maxX, minY, minZ],
    [maxX, minY, maxZ],
    [minX, minY, maxZ],
    [0, -1, 0],
    0,
    uX,
    0,
    uZ,
    ao,
    box
  );

  // +Z (güney yüzü)
  pushQuad(
    acc,
    [minX, minY, maxZ],
    [maxX, minY, maxZ],
    [maxX, maxY, maxZ],
    [minX, maxY, maxZ],
    [0, 0, 1],
    0,
    uX,
    0,
    vH,
    ao,
    box
  );

  // -Z (kuzey yüzü)
  pushQuad(
    acc,
    [maxX, minY, minZ],
    [minX, minY, minZ],
    [minX, maxY, minZ],
    [maxX, maxY, minZ],
    [0, 0, -1],
    0,
    uX,
    0,
    vH,
    ao,
    box
  );

  // +X (doğu yüzü)
  pushQuad(
    acc,
    [maxX, minY, maxZ],
    [maxX, minY, minZ],
    [maxX, maxY, minZ],
    [maxX, maxY, maxZ],
    [1, 0, 0],
    0,
    uZ,
    0,
    vH,
    ao,
    box
  );

  // -X (batı yüzü)
  pushQuad(
    acc,
    [minX, minY, minZ],
    [minX, minY, maxZ],
    [minX, maxY, maxZ],
    [minX, maxY, minZ],
    [-1, 0, 0],
    0,
    uZ,
    0,
    vH,
    ao,
    box
  );
}

function createPortSkyTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([0x8f, 0xaa, 0xc2, 0xff]), 1, 1);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // 128×64 iki yarılı piksel gökyüzü tuvali:
  // Sol yarı (u: 0..0.5) temiz soğuk ikindi gradyanı, sağ yarı (u: 0.5..1.0) WSW güneş diski + 2 basamaklı piksel hale.
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const lerpHex = (c1: number, c2: number, t: number): string => {
    const r = Math.round(((c1 >> 16) & 255) * (1 - t) + ((c2 >> 16) & 255) * t);
    const g = Math.round(((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t);
    const b = Math.round((c1 & 255) * (1 - t) + (c2 & 255) * t);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  };

  // 16 temiz yatay piksel bantlı soğuk ikindi gökyüzü geçişi (tepe #6B8AA8 -> orta #8FAAC2 -> ufuk #B8C8D4)
  const steps = 16;
  const bandH = 64 / steps;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const color =
      t < 0.5
        ? lerpHex(0x6b8aa8, 0x8faac2, t * 2)
        : lerpHex(0x8faac2, 0xb8c8d4, (t - 0.5) * 2);
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.floor(i * bandH), 128, Math.ceil(bandH));
  }

  // Sağ yarıda alçak WSW (-0.65, 0.34, +0.55) bloklu piksel güneş diski (#FFF2D6) + 2 basamaklı piksel hale (#E3E1D4 / #CAD4DC)
  const sx = 110;
  const sy = 18;
  ctx.fillStyle = '#CAD4DC';
  ctx.fillRect(sx - 10, sy - 10, 20, 20);
  ctx.fillRect(sx - 12, sy - 6, 24, 12);
  ctx.fillRect(sx - 6, sy - 12, 12, 24);

  ctx.fillStyle = '#E3E1D4';
  ctx.fillRect(sx - 6, sy - 6, 12, 12);
  ctx.fillRect(sx - 8, sy - 4, 16, 8);
  ctx.fillRect(sx - 4, sy - 8, 8, 16);

  ctx.fillStyle = '#FFF2D6';
  ctx.fillRect(sx - 3, sy - 3, 6, 6);
  ctx.fillRect(sx - 4, sy - 2, 8, 4);
  ctx.fillRect(sx - 2, sy - 4, 4, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createPortSeaTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([0x36, 0x55, 0x6b, 0xff]), 1, 1);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#36556B';
  ctx.fillRect(0, 0, 64, 64);

  // Yatay piksel dalga şeritleri (#466B85 açık, #2B4659 koyu)
  for (let y = 0; y < 64; y += 4) {
    const phase = (y * 7) % 64;
    ctx.fillStyle = '#2B4659';
    ctx.fillRect(0, y + 2, 64, 1);
    for (let x = 0; x < 64; x += 16) {
      const wx = (x + phase) % 64;
      ctx.fillStyle = '#466B85';
      ctx.fillRect(wx, y, 8, 2);
      ctx.fillStyle = '#567E99';
      ctx.fillRect((wx + 2) % 64, y, 3, 1);
      ctx.fillStyle = '#263F52';
      ctx.fillRect((wx + 9) % 64, y + 2, 5, 1);
    }
  }

  // Seyrek piksel deniz köpüğü parlamaları (#9EBAC9)
  ctx.fillStyle = '#9EBAC9';
  ctx.fillRect(10, 8, 3, 1);
  ctx.fillRect(42, 24, 4, 1);
  ctx.fillRect(22, 44, 3, 1);
  ctx.fillRect(52, 56, 3, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * PORT_MAP_SPEC.md §7 — Görsel-Only Piksel Dekor Katmanı (tam 10 birleştirilmiş statik mesh):
 * 1. port_decor_sky       (puslu ikindi gökyüzü kubbesi + WSW piksel güneş & 2 basamaklı hale)
 * 2. port_decor_clouds    (14 çok katmanlı bloklu piksel bulut kümesi)
 * 3. port_decor_sea       (doğu piksel deniz yüzeyi, tekrarlı 64×64 dalga dokusu)
 * 4. port_decor_ship      (terk edilmiş 84 m kargo gemisi + doğu rıhtım beton kenarı + 12 baba + deniz köpüğü)
 * 5. port_decor_skyline   (3 dev STS gemi-rıhtım vinci + 4 köşe projektör direği + batı ufuk siloları)
 * 6. port_decor_vehicles  (6 forklift teker/mast/çatal/palet/lamba + 2 kamyon teker/tampon/ayna/egzoz/far)
 * 7. port_decor_cranes    (2 RTG avlu vinci üst arabası, 4 çelik halat, sarı-siyah spreader & üst çaprazlar)
 * 8. port_decor_arch      (hangar tavan çelik makas kirişleri + 12 sanayi lambası + paslı metal pencere kayıtları)
 * 9. port_decor_glass     (pencerelerin köşelerinde nişan ortasını kapatmayan yarı-şeffaf kırık cam parçaları)
 * 10. port_decor_markings (zemin sarı-siyah yükleme şeritleri, koridor yol çizgileri & üs eşik şeritleri)
 */
function appendPortDecorMeshes(
  group: THREE.Group,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  extraTextures: THREE.Texture[],
  visualStyle: VisualStyle
): void {
  const isStylized = visualStyle === 'stylized';
  const noShadowDecor = new Set([
    'port_decor_sky',
    'port_decor_clouds',
    'port_decor_sea',
    'port_decor_glass',
  ]);
  const pushMesh = (
    name: string,
    geom: THREE.BufferGeometry,
    mat: THREE.Material
  ): THREE.Mesh => {
    const cast = isStylized && !noShadowDecor.has(name) && name !== 'port_decor_markings';
    const receive = isStylized && !noShadowDecor.has(name);
    const mesh = finalizeStaticMesh(name, geom, mat, cast, receive);
    group.add(mesh);
    geometries.push(geom);
    materials.push(mat);
    return mesh;
  };

  // === 1. Puslu Soğuk İkindi Gökyüzü Kubbesi (port_decor_sky) ===
  {
    const skyTex = createPortSkyTexture();
    extraTextures.push(skyTex);
    const acc = createGeometryAcc();
    const minX = -108;
    const maxX = 108;
    const minY = -28;
    const maxY = 82;
    const minZ = -108;
    const maxZ = 108;

    // BackSide kullanılacağı için kutu yüzleri standart dışa bakan sargıda kurulur:
    // -X (batı — WSW güneş diski burada görünür: u 0.5..1.0)
    pushQuad(
      acc,
      [minX, minY, minZ],
      [minX, minY, maxZ],
      [minX, maxY, maxZ],
      [minX, maxY, minZ],
      [-1, 0, 0],
      0.51,
      0.99,
      0.01,
      0.99
    );
    // +X (doğu — deniz ufku: temiz gradyan u 0..0.5)
    pushQuad(
      acc,
      [maxX, minY, maxZ],
      [maxX, minY, minZ],
      [maxX, maxY, minZ],
      [maxX, maxY, maxZ],
      [1, 0, 0],
      0.01,
      0.49,
      0.01,
      0.99
    );
    // +Z (güney)
    pushQuad(
      acc,
      [minX, minY, maxZ],
      [maxX, minY, maxZ],
      [maxX, maxY, maxZ],
      [minX, maxY, maxZ],
      [0, 0, 1],
      0.01,
      0.49,
      0.01,
      0.99
    );
    // -Z (kuzey)
    pushQuad(
      acc,
      [maxX, minY, minZ],
      [minX, minY, minZ],
      [minX, maxY, minZ],
      [maxX, maxY, minZ],
      [0, 0, -1],
      0.01,
      0.49,
      0.01,
      0.99
    );
    // +Y (tepe / zenith)
    pushQuad(
      acc,
      [minX, maxY, maxZ],
      [maxX, maxY, maxZ],
      [maxX, maxY, minZ],
      [minX, maxY, minZ],
      [0, 1, 0],
      0.05,
      0.45,
      0.94,
      0.99
    );
    // -Y (alt ufuk tabanı)
    pushQuad(
      acc,
      [minX, minY, minZ],
      [maxX, minY, minZ],
      [maxX, minY, maxZ],
      [minX, minY, maxZ],
      [0, -1, 0],
      0.05,
      0.45,
      0.01,
      0.06
    );

    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = pushMesh('port_decor_sky', buildTexturedGeometry(acc), skyMat);
    skyMesh.renderOrder = -1000;
  }

  // === 2. Bloklu Piksel Bulut Katmanları (port_decor_clouds — 14 küme) ===
  {
    const acc = createColorAcc();
    const clouds: readonly [number, number, number, number, number, number][] = [
      // [cx, y, cz, w, h, d]
      [-98, 40, -110, 30, 4.2, 16],
      [-28, 37, -125, 34, 4.6, 18],
      [48, 36, -108, 36, 4.8, 18],
      [115, 39, -62, 32, 4.4, 20],
      [122, 35, 14, 38, 5.0, 22],
      [88, 38, 76, 36, 4.8, 20],
      [34, 34, 62, 32, 4.4, 18],
      [-14, 41, 118, 34, 4.6, 18],
      [-86, 38, 102, 30, 4.2, 16],
      [-118, 42, 32, 32, 4.4, 18],
      [-112, 36, -34, 28, 4.0, 16],
      [-42, 44, -22, 26, 3.8, 14],
      [22, 43, -44, 28, 4.0, 16],
      [62, 45, 22, 26, 3.8, 14],
    ];

    for (const [cx, y, cz, w, h, d] of clouds) {
      // Ana alt bulut katmanı
      pushColoredBox(
        acc,
        cx - w * 0.5,
        cx + w * 0.5,
        y,
        y + h,
        cz - d * 0.5,
        cz + d * 0.5,
        0xe6edf2,
        0xced9e3,
        0xa6b7c7
      );
      // Üst basamaklı bulut tepesi
      pushColoredBox(
        acc,
        cx - w * 0.34,
        cx + w * 0.28,
        y + h,
        y + h * 1.75,
        cz - d * 0.34,
        cz + d * 0.32,
        0xe6edf2,
        0xd6e0e9,
        0xb3c2d0
      );
      // Yan küçük bulut uzantısı
      pushColoredBox(
        acc,
        cx + w * 0.16,
        cx + w * 0.62,
        y + h * 0.2,
        y + h * 1.15,
        cz - d * 0.24,
        cz + d * 0.38,
        0xe6edf2,
        0xced9e3,
        0xa6b7c7
      );
    }

    const cloudMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      fog: true,
    });
    pushMesh('port_decor_clouds', buildColoredGeometry(acc), cloudMat);
  }

  // === 3. Doğu Piksel Deniz Yüzeyi (port_decor_sea) ===
  {
    const seaTex = createPortSeaTexture();
    extraTextures.push(seaTex);
    const acc = createGeometryAcc();
    const minX = 53.5;
    const maxX = 240.0;
    const minZ = -180.0;
    const maxZ = 180.0;
    const seaY = -1.6;
    const uRepeat = (maxX - minX) / 8.0;
    const vRepeat = (maxZ - minZ) / 8.0;

    pushQuad(
      acc,
      [minX, seaY, maxZ],
      [maxX, seaY, maxZ],
      [maxX, seaY, minZ],
      [minX, seaY, minZ],
      [0, 1, 0],
      0,
      uRepeat,
      0,
      vRepeat
    );

    const seaMat = new THREE.MeshLambertMaterial({
      map: seaTex,
    });
    pushMesh('port_decor_sea', buildTexturedGeometry(acc), seaMat);
  }

  // === 4. Terk Edilmiş Kargo Gemisi + Rıhtım Beton Kenarı & 12 Demir Baba (port_decor_ship) ===
  {
    const acc = createColorAcc();

    // Doğu rıhtım beton kenar uzantısı (X: +48.6..+53.5, Y: -1.4..-0.05, Z: -110..+110)
    pushColoredBox(acc, 48.6, 53.5, -1.4, -0.05, -110, 110, 0x747e88, 0x5c6570, 0x454d56);
    // Rıhtım kenar sarı-siyah emniyet eşiği
    pushColoredBox(acc, 53.15, 53.52, -0.05, 0.08, -108, 108, 0xb89135, 0x3b424c, 0x3b424c);

    // 12 adet demir rıhtım babası (X = +50.4, Z-simetrik)
    const bollardZs = [-55, -45, -35, -25, -15, -5, 5, 15, 25, 35, 45, 55];
    for (const bz of bollardZs) {
      // Kaide + gövde (#323A44)
      pushColoredBox(acc, 50.05, 50.75, -0.05, 0.14, bz - 0.35, bz + 0.35, 0x3d4652, 0x2b323b);
      pushColoredBox(acc, 50.15, 50.65, 0.14, 0.70, bz - 0.25, bz + 0.25, 0x323a44, 0x2a313a);
      // Üst sarı boyalı başlık (#C99A32)
      pushColoredBox(acc, 50.08, 50.72, 0.70, 0.85, bz - 0.30, bz + 0.30, 0xd4a53a, 0xc99a32);
    }

    // Rıhtım & gemi kenarı ince piksel köpük çizgileri (#9EBAC9)
    pushColoredFlatY(acc, 53.5, 54.4, -1.56, -110, 110, 0x9ebac9);
    pushColoredFlatY(acc, 67.1, 68.0, -1.56, -42.8, 42.8, 0x9ebac9);
    pushColoredFlatY(acc, 88.0, 88.9, -1.56, -42.8, 42.8, 0x9ebac9);
    pushColoredFlatY(acc, 67.1, 88.9, -1.56, -42.8, -42.0, 0x9ebac9);
    pushColoredFlatY(acc, 67.1, 88.9, -1.56, 42.0, 42.8, 0x9ebac9);

    // === Terk Edilmiş 84 m Kargo Gemisi (X: 68..88, Z: -42..+42) ===
    // Alt paslı oksit su hattı
    pushColoredBox(acc, 68.0, 88.0, -1.6, 1.8, -42.0, 42.0, 0x7a3a2e, 0x7a3a2e);
    // Ana gemi bordası (koyu donanma füme)
    pushColoredBox(acc, 68.0, 88.0, 1.8, 7.6, -42.0, 42.0, 0x4b5663, 0x333e4a);
    // Borda üst küpeşte ve pas akıntıları (#8C4B32)
    pushColoredBox(acc, 67.85, 68.15, 7.2, 8.2, -41.5, 41.5, 0x434f5d, 0x3b4652);
    const rustStreakZs = [-35, -24, -13, -2, 9, 21, 32];
    for (const rz of rustStreakZs) {
      pushColoredBox(acc, 67.88, 68.02, 2.0, 6.8, rz - 1.1, rz + 1.1, 0x8c4b32, 0x8c4b32);
    }
    // Baş kasara (Pruva, Kuzey)
    pushColoredBox(acc, 70.0, 86.0, 7.6, 10.2, -42.0, -31.0, 0x566270, 0x3d4957);
    pushColoredBox(acc, 72.5, 83.5, 7.6, 9.6, -45.5, -42.0, 0x4b5663, 0x333e4a);
    // Kıç köprü üstü kulesi (Güney-Orta: X 70..86, Y 7.6..18.5, Z +18..+34)
    pushColoredBox(acc, 70.0, 86.0, 7.6, 14.8, 18.0, 34.0, 0xd4dbe2, 0xc8cfd6);
    pushColoredBox(acc, 69.2, 86.8, 14.8, 16.9, 17.6, 33.4, 0xd4dbe2, 0xbfc7cf);
    // Koyu köprü cam bandı (#1D2A38)
    pushColoredBox(acc, 69.05, 86.95, 15.2, 16.5, 17.45, 29.0, 0x1d2a38, 0x1d2a38);
    // Köprü üstü tavan + radar direği
    pushColoredBox(acc, 71.0, 85.0, 16.9, 18.5, 19.0, 33.0, 0xb8c1ca, 0xc8cfd6);
    pushColoredBox(acc, 77.2, 78.8, 18.5, 24.8, 22.0, 23.6, 0x4a5562, 0x38424d);
    pushColoredBox(acc, 74.5, 81.5, 22.4, 23.1, 22.4, 23.2, 0x5c6775, 0x45505c);
    // Paslı gemi bacası (Y 18.5..23.5, #B55C3C & #2A3038)
    pushColoredBox(acc, 75.0, 81.0, 18.5, 22.2, 27.5, 32.5, 0xb55c3c, 0xb55c3c);
    pushColoredBox(acc, 74.8, 81.2, 22.2, 23.5, 27.3, 32.7, 0x2a3038, 0x2a3038);

    // Güverte konteyner yığınları (Z: -28..+14, Y: 7.6..15.4, 3 sıra)
    const deckColors = [0xb55c3c, 0x3e6b7e, 0x5a6d52, 0xb59449];
    const deckXCols = [70.2, 75.8, 81.4];
    const deckZRows = [-28, -17, -6, 5];
    let cIdx = 0;
    for (let xi = 0; xi < deckXCols.length; xi += 1) {
      const bx = deckXCols[xi];
      for (let zi = 0; zi < deckZRows.length; zi += 1) {
        const bz = deckZRows[zi];
        const layers = (xi + zi) % 3 === 0 ? 3 : 2;
        for (let ly = 0; ly < layers; ly += 1) {
          const hex = deckColors[(cIdx++) % deckColors.length];
          const y0 = 7.6 + ly * 2.6;
          pushColoredBox(acc, bx, bx + 4.8, y0, y0 + 2.55, bz, bz + 9.8, hex, hex);
        }
      }
    }

    // 2 güverte vinci direği & bom kolu
    for (const cz of [-19.5, 2.5]) {
      pushColoredBox(acc, 77.2, 78.8, 7.6, 19.6, cz - 0.8, cz + 0.8, 0xc4962e, 0xb28524);
      pushColoredBox(acc, 69.5, 78.0, 17.8, 18.8, cz - 0.45, cz + 0.45, 0xc4962e, 0x9e7620);
    }

    const shipMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('port_decor_ship', buildColoredGeometry(acc), shipMat);
  }

  // === 5. Harita Dışı Dev STS Vinçler, 4 Köşe Projektör Direği & Batı Ufuk Silueti (port_decor_skyline) ===
  {
    const acc = createColorAcc();

    // 3 Dev Gemi-Rıhtım Vinci (STS Cranes) — X: +52..+66, Z = -34, 0, +34, Y = 0..28 m
    const stsConfigs: readonly { z: number; body: number; dark: number }[] = [
      { z: -34, body: 0xc4962e, dark: 0x997320 },
      { z: 0, body: 0xb85a3a, dark: 0x8c4228 },
      { z: 34, body: 0xc4962e, dark: 0x997320 },
    ];
    for (const st of stsConfigs) {
      const z = st.z;
      // 4 dev bacak (A-iskele)
      const legCoords: readonly [number, number][] = [
        [52.6, z - 5.2],
        [52.6, z + 5.2],
        [63.2, z - 5.2],
        [63.2, z + 5.2],
      ];
      for (const [lx, lz] of legCoords) {
        pushColoredBox(acc, lx - 0.8, lx + 0.8, 0, 28.0, lz - 0.8, lz + 0.8, st.body, st.body);
      }
      // Yatay iskele kirişleri (Y=10, Y=21, Y=27)
      pushColoredBox(acc, 52.0, 64.0, 9.6, 11.0, z - 5.8, z - 4.6, st.dark, st.dark);
      pushColoredBox(acc, 52.0, 64.0, 9.6, 11.0, z + 4.6, z + 5.8, st.dark, st.dark);
      pushColoredBox(acc, 52.0, 64.0, 21.0, 22.8, z - 6.0, z + 6.0, st.body, st.dark);
      pushColoredBox(acc, 52.0, 64.0, 27.0, 28.4, z - 5.6, z + 5.6, st.body, st.body);
      // Makine dairesi
      pushColoredBox(acc, 54.0, 62.5, 22.8, 26.2, z - 3.6, z + 3.6, 0xced6de, 0xb4bec8);
      // Deniz üstüne uzanan 33 m yatay bom kolu (X: +49..+82, Y: 21.6..23.2)
      pushColoredBox(acc, 49.0, 82.0, 21.6, 23.0, z - 2.2, z - 1.2, st.body, st.dark);
      pushColoredBox(acc, 49.0, 82.0, 21.6, 23.0, z + 1.2, z + 2.2, st.body, st.dark);
      pushColoredBox(acc, 49.0, 82.0, 22.4, 23.2, z - 2.2, z + 2.2, st.dark, st.dark);
      // Üst kule direği & basamaklı bom gergi halatı silueti
      pushColoredBox(acc, 56.5, 59.5, 28.4, 33.2, z - 1.4, z + 1.4, st.body, st.dark);
      pushColoredBox(acc, 59.5, 65.5, 29.8, 30.6, z - 0.6, z + 0.6, 0x3b444f, 0x3b444f);
      pushColoredBox(acc, 65.5, 72.5, 26.8, 27.6, z - 0.6, z + 0.6, 0x3b444f, 0x3b444f);
      pushColoredBox(acc, 72.5, 79.5, 23.8, 24.6, z - 0.6, z + 0.6, 0x3b444f, 0x3b444f);
      // Asılı kanca kablosu ve spreader (deniz/gemi üzerinde)
      pushColoredBox(acc, 72.2, 72.5, 15.2, 21.6, z - 1.1, z - 0.8, 0x2b323b, 0x2b323b);
      pushColoredBox(acc, 72.2, 72.5, 15.2, 21.6, z + 0.8, z + 1.1, 0x2b323b, 0x2b323b);
      pushColoredBox(acc, 70.4, 74.2, 14.5, 15.3, z - 2.0, z + 2.0, 0xd4a438, 0x262c34);
    }

    // 4 Köşe Paslı Projektör Direği (X = ±50.5, Z = ±54.0, Y = 0..19.0 m)
    const towerCoords: readonly [number, number][] = [
      [-50.5, -54.0],
      [-50.5, 54.0],
      [50.5, -54.0],
      [50.5, 54.0],
    ];
    for (const [tx, tz] of towerCoords) {
      pushColoredBox(acc, tx - 0.65, tx + 0.65, 0, 1.4, tz - 0.65, tz + 0.65, 0x5c6672, 0x4a535e);
      pushColoredBox(acc, tx - 0.35, tx + 0.35, 1.4, 19.0, tz - 0.35, tz + 0.35, 0x454f5b, 0x3b444f);
      // Tepe çapraz bar ve 4'lü soğuk projektör kasası
      pushColoredBox(acc, tx - 1.8, tx + 1.8, 18.2, 18.7, tz - 0.5, tz + 0.5, 0x3c4550, 0x3c4550);
      for (const ox of [-1.3, -0.45, 0.45, 1.3]) {
        pushColoredBox(
          acc,
          tx + ox - 0.3,
          tx + ox + 0.3,
          18.7,
          19.4,
          tz - 0.45,
          tz + 0.45,
          0xdce7f2,
          0xdce7f2
        );
      }
    }

    // Batı Ufuk Endüstriyel Silueti (X: -92..-62 — tahıl siloları, eski tersane hangarları, su kulesi)
    // Tahıl siloları (kuzey-batı)
    for (const sz of [-44, -36, -28]) {
      pushColoredBox(acc, -84, -77, 0, 21.5, sz - 3.2, sz + 3.2, 0x697480, 0x5b6673);
      pushColoredBox(acc, -84.4, -76.6, 21.5, 22.8, sz - 3.5, sz + 3.5, 0x4f5a66, 0x4f5a66);
    }
    pushColoredBox(acc, -84, -77, 22.8, 25.0, -47, -25, 0x535e6b, 0x49535e);
    // Eski tersane hangar blokları (batı orta)
    pushColoredBox(acc, -90, -66, 0, 14.5, -18, 16, 0x5b6673, 0x515c68);
    pushColoredBox(acc, -88, -68, 14.5, 17.0, -16, 14, 0x4b5561, 0x4b5561);
    // Güney-batı su kulesi & baca
    pushColoredBox(acc, -78, -76.6, 0, 17.0, 28, 29.4, 0x4b5561, 0x4b5561);
    pushColoredBox(acc, -73.4, -72, 0, 17.0, 28, 29.4, 0x4b5561, 0x4b5561);
    pushColoredBox(acc, -78, -76.6, 0, 17.0, 32.6, 34, 0x4b5561, 0x4b5561);
    pushColoredBox(acc, -73.4, -72, 0, 17.0, 32.6, 34, 0x4b5561, 0x4b5561);
    pushColoredBox(acc, -79.2, -70.8, 17.0, 23.2, 26.8, 35.2, 0x677380, 0x596573);
    pushColoredBox(acc, -78.2, -71.8, 23.2, 24.8, 27.8, 34.2, 0x4a535e, 0x4a535e);
    // Uzak güney & kuzey çevre depoları (harita sonu derinliği)
    pushColoredBox(acc, -44, -8, 0, 11.0, -86, -72, 0x5b6673, 0x525d69);
    pushColoredBox(acc, 10, 44, 0, 9.5, -88, -74, 0x56616e, 0x4d5864);
    pushColoredBox(acc, -44, -8, 0, 11.0, 72, 86, 0x5b6673, 0x525d69);
    pushColoredBox(acc, 10, 44, 0, 9.5, 74, 88, 0x56616e, 0x4d5864);

    const skylineMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('port_decor_skyline', buildColoredGeometry(acc), skylineMat);
  }

  // === 6. 6 Forklift & 2 Kargo Kamyonu İnce Detayları (port_decor_vehicles) ===
  {
    const acc = createColorAcc();

    // 6 Forklift (AABB ile birebir hizalı)
    const forklifts: readonly {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      facingX: 1 | -1;
    }[] = [
      { minX: -44.2, maxX: -41.6, minZ: -16.2, maxZ: -14.2, facingX: 1 },
      { minX: -44.2, maxX: -41.6, minZ: 14.2, maxZ: 16.2, facingX: 1 },
      { minX: -7.8, maxX: -5.4, minZ: -25.6, maxZ: -23.6, facingX: 1 },
      { minX: -7.8, maxX: -5.4, minZ: 23.6, maxZ: 25.6, facingX: 1 },
      { minX: 27.8, maxX: 30.2, minZ: -19.2, maxZ: -17.2, facingX: -1 },
      { minX: 27.8, maxX: 30.2, minZ: 17.2, maxZ: 19.2, facingX: -1 },
    ];

    for (const fl of forklifts) {
      const cx = (fl.minX + fl.maxX) * 0.5;
      const cz = (fl.minZ + fl.maxZ) * 0.5;
      const frontX = fl.facingX === 1 ? fl.maxX : fl.minX;
      const dir = fl.facingX;

      // 4 bloklu siyah kauçuk tekerlek (#1C2128) + jant (#8A94A0)
      const wheelXs = [fl.minX + 0.45, fl.maxX - 0.45];
      const wheelZs = [fl.minZ - 0.08, fl.maxZ + 0.08];
      for (const wx of wheelXs) {
        for (const wz of wheelZs) {
          pushColoredBox(acc, wx - 0.30, wx + 0.30, 0.0, 0.62, wz - 0.14, wz + 0.14, 0x1c2128, 0x1c2128);
          pushColoredBox(acc, wx - 0.14, wx + 0.14, 0.16, 0.46, wz - 0.16, wz + 0.16, 0x8a94a0, 0x8a94a0);
        }
      }

      // Ön dikey çift çelik asansör direği (mast, Y: 0.25..2.55 m, #2C343E)
      const mastX0 = dir === 1 ? frontX : frontX - 0.16;
      const mastX1 = dir === 1 ? frontX + 0.16 : frontX;
      pushColoredBox(acc, mastX0, mastX1, 0.25, 2.55, cz - 0.46, cz - 0.32, 0x2c343e, 0x2c343e);
      pushColoredBox(acc, mastX0, mastX1, 0.25, 2.55, cz + 0.32, cz + 0.46, 0x2c343e, 0x2c343e);
      pushColoredBox(acc, mastX0, mastX1, 2.40, 2.55, cz - 0.46, cz + 0.46, 0x3a4452, 0x2c343e);
      pushColoredBox(acc, mastX0, mastX1, 1.35, 1.48, cz - 0.46, cz + 0.46, 0x3a4452, 0x2c343e);

      // Öne uzanan 1.10 m çift çelik çatal (forks, Y: 0.14..0.22 m, #6E7885)
      const forkStart = dir === 1 ? frontX + 0.14 : frontX - 1.24;
      const forkEnd = dir === 1 ? frontX + 1.24 : frontX - 0.14;
      pushColoredBox(acc, forkStart, forkEnd, 0.14, 0.22, cz - 0.40, cz - 0.24, 0x6e7885, 0x58626e);
      pushColoredBox(acc, forkStart, forkEnd, 0.14, 0.22, cz + 0.24, cz + 0.40, 0x6e7885, 0x58626e);

      // Çatallar üzerinde küçük ahşap palet + kargo kutusu (#9C7850)
      const palX0 = dir === 1 ? frontX + 0.24 : frontX - 1.14;
      const palX1 = dir === 1 ? frontX + 1.14 : frontX - 0.24;
      pushColoredBox(acc, palX0, palX1, 0.22, 0.34, cz - 0.56, cz + 0.56, 0x9c7850, 0x7d5e3c);
      pushColoredBox(acc, palX0 + 0.08, palX1 - 0.08, 0.34, 0.78, cz - 0.42, cz + 0.42, 0xb08b60, 0x8f6e48);

      // Tepe mat amber ikaz lambası (#E5A93B)
      pushColoredBox(acc, cx - 0.12, cx + 0.12, 2.25, 2.45, cz - 0.12, cz + 0.12, 0xe5a93b, 0xd4962c);
    }

    // 2 Terk Edilmiş Kargo Kamyonu (truck_trailer_n/s & truck_cab_n/s)
    for (const sign of [-1, 1] as const) {
      const zMin = sign === -1 ? -35.6 : 32.8;
      const zMax = sign === -1 ? -32.8 : 35.6;
      const cz = (zMin + zMax) * 0.5;

      // 6 adet büyük çiftli kamyon tekerleği (dorse 4 + kupa 2, #1A1F26 / #7C8694)
      const truckWheelXs = [-40.9, -39.2, -33.4];
      for (const wx of truckWheelXs) {
        for (const wz of [zMin - 0.06, zMax + 0.06]) {
          pushColoredBox(acc, wx - 0.52, wx + 0.52, 0.0, 1.04, wz - 0.20, wz + 0.20, 0x1a1f26, 0x1a1f26);
          pushColoredBox(acc, wx - 0.24, wx + 0.24, 0.28, 0.76, wz - 0.23, wz + 0.23, 0x7c8694, 0x7c8694);
        }
      }

      // Kupa ön tamponu (#262C34)
      pushColoredBox(acc, -32.20, -31.90, 0.30, 0.72, zMin + 0.15, zMax - 0.15, 0x323944, 0x262c34);
      // Sönük ön far camları (#DCE5EE)
      pushColoredBox(acc, -32.22, -32.12, 0.80, 1.08, zMin + 0.32, zMin + 0.76, 0xdce5ee, 0xdce5ee);
      pushColoredBox(acc, -32.22, -32.12, 0.80, 1.08, zMax - 0.76, zMax - 0.32, 0xdce5ee, 0xdce5ee);
      // Yan dikiz aynaları (#343E4A + cam #7D93A8)
      for (const mz of [zMin - 0.14, zMax + 0.14]) {
        pushColoredBox(acc, -33.18, -33.02, 1.75, 2.28, mz - 0.08, mz + 0.08, 0x343e4a, 0x7d93a8);
      }
      // Dikey paslı egzoz bacası (Y: 1.2..3.3 m, #59463D)
      pushColoredBox(acc, -35.15, -34.92, 1.2, 3.35, cz - 1.18, cz - 0.96, 0x59463d, 0x59463d);
      // Dorse altı yakıt deposu / şasi kirişi
      pushColoredBox(acc, -38.4, -35.4, 0.35, 0.88, zMin + 0.12, zMin + 0.65, 0x3c4550, 0x2e353e);
      pushColoredBox(acc, -38.4, -35.4, 0.35, 0.88, zMax - 0.65, zMax - 0.12, 0x3c4550, 0x2e353e);
    }

    const vehicleMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('port_decor_vehicles', buildColoredGeometry(acc), vehicleMat);
  }

  // === 7. 2 RTG Avlu Vinci Araba, Halat & Spreader Detayı (port_decor_cranes) ===
  {
    const acc = createColorAcc();

    for (const sign of [-1, 1] as const) {
      const zCenter = sign * 19.1;
      const zMin = sign === -1 ? -21.0 : 17.2;
      const zMax = sign === -1 ? -17.2 : 21.0;

      // Üst kiriş üzerinde hareketli piksel vinç arabası (trolley, Y: 7.8..8.5)
      pushColoredBox(acc, -19.5, -16.5, 7.8, 8.5, zCenter - 1.4, zCenter + 1.4, 0x4a5564, 0x38414c);
      pushColoredBox(acc, -18.8, -17.2, 8.5, 8.9, zCenter - 0.8, zCenter + 0.8, 0x5c6878, 0x38414c);
      // Kiriş üstü ray rayları
      pushColoredBox(acc, -25.8, -10.2, 7.8, 8.0, zMin + 0.4, zMin + 0.65, 0x2a3038, 0x2a3038);
      pushColoredBox(acc, -25.8, -10.2, 7.8, 8.0, zMax - 0.65, zMax - 0.4, 0x2a3038, 0x2a3038);

      // Aşağı sarkan 4 ince çelik halat (Y: 4.9..6.4 m)
      const cableOffsets: readonly [number, number][] = [
        [-19.2, zCenter - 0.95],
        [-16.8, zCenter - 0.95],
        [-19.2, zCenter + 0.95],
        [-16.8, zCenter + 0.95],
      ];
      for (const [cx, cz] of cableOffsets) {
        pushColoredBox(acc, cx - 0.05, cx + 0.05, 4.9, 6.4, cz - 0.05, cz + 0.05, 0x2b333d, 0x2b333d);
      }

      // Y = 4.6..4.9 m sarı-siyah konteyner yakalama kıskacı (spreader: 3.2×0.3×2.4 m)
      pushColoredBox(acc, -19.6, -16.4, 4.6, 4.9, zCenter - 1.2, zCenter - 0.9, 0xd4a438, 0x222830);
      pushColoredBox(acc, -19.6, -16.4, 4.6, 4.9, zCenter + 0.9, zCenter + 1.2, 0xd4a438, 0x222830);
      pushColoredBox(acc, -19.6, -19.2, 4.6, 4.9, zCenter - 0.9, zCenter + 0.9, 0x222830, 0xd4a438);
      pushColoredBox(acc, -16.8, -16.4, 4.6, 4.9, zCenter - 0.9, zCenter + 0.9, 0x222830, 0xd4a438);
      pushColoredBox(acc, -18.6, -17.4, 4.65, 5.0, zCenter - 0.6, zCenter + 0.6, 0x38414c, 0x2a313a);

      // Kabin koyu pencere camı bandı (crane_cab_n/s: X -24..-21.6, Y 4.8..6.4)
      pushColoredBox(acc, -21.62, -21.55, 5.2, 6.1, zCenter - 0.9, zCenter + 0.9, 0x243240, 0x243240);
      pushColoredBox(acc, -23.8, -21.8, 5.2, 6.1, zCenter - 1.15, zCenter - 1.08, 0x243240, 0x243240);
      pushColoredBox(acc, -23.8, -21.8, 5.2, 6.1, zCenter + 1.08, zCenter + 1.15, 0x243240, 0x243240);

      // Vinç yan bacakları arası yüksek çelik gergi kirişleri (Y: 3.4..3.75 m — geçişi asla engellemez)
      pushColoredBox(acc, -25.25, -24.75, 3.45, 3.75, zMin + 1.2, zMax - 1.2, 0x997320, 0x282e36);
      pushColoredBox(acc, -11.25, -10.75, 3.45, 3.75, zMin + 1.2, zMax - 1.2, 0x997320, 0x282e36);
    }

    const craneMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('port_decor_cranes', buildColoredGeometry(acc), craneMat);
  }

  // === 8 & 9. Hangar Tavan Çelik Makasları, Sanayi Lambaları, Pencere Kayıtları & Kırık Camlar ===
  {
    const archAcc = createColorAcc();
    const glassAcc = createColorAcc();

    // Hangar tavan çelik makas kirişleri & 12 sarkıt sanayi lambası (Z = -20, -12, -4, +4, +12, +20)
    const trussZs = [-20, -12, -4, 4, 12, 20];
    for (const tz of trussZs) {
      // Alt & üst makas kirişi
      pushColoredBox(archAcc, -47.4, -28.0, 6.60, 6.80, tz - 0.22, tz + 0.22, 0x49535e, 0x3e4752);
      pushColoredBox(archAcc, -47.4, -28.0, 7.05, 7.20, tz - 0.18, tz + 0.18, 0x49535e, 0x3e4752);
      // Dikey kafes bağlantıları
      for (let tx = -45.5; tx <= -29.5; tx += 3.2) {
        pushColoredBox(archAcc, tx - 0.1, tx + 0.1, 6.80, 7.05, tz - 0.14, tz + 0.14, 0x3e4752, 0x343d47);
      }
      // Her kirişte 2 adet sarkıt sanayi lambası (loş/aydınlık refleks yüzlü)
      for (const lx of [-42.5, -33.5]) {
        pushColoredBox(archAcc, lx - 0.06, lx + 0.06, 6.32, 6.60, tz - 0.06, tz + 0.06, 0x2e3640, 0x2e3640);
        pushColoredBox(archAcc, lx - 0.42, lx + 0.42, 6.20, 6.34, tz - 0.42, tz + 0.42, 0x36404b, 0x2b333d);
        pushColoredBox(archAcc, lx - 0.30, lx + 0.30, 6.13, 6.20, tz - 0.30, tz + 0.30, 0xd8e8f5, 0xc8d8e6);
      }
    }

    // Pencere çerçeve + köşe kırık cam yardımcıları (nişan ortasını asla kapatmaz!)
    const addWindowAlongZ = (
      xMid: number,
      z0: number,
      z1: number,
      y0: number,
      y1: number
    ): void => {
      const t = 0.08;
      // Paslı metal çerçeve kayıtları (#3A434E)
      pushColoredBox(archAcc, xMid - 0.08, xMid + 0.08, y0, y0 + t, z0, z1, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, xMid - 0.08, xMid + 0.08, y1 - t, y1, z0, z1, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, xMid - 0.08, xMid + 0.08, y0, y1, z0, z0 + t, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, xMid - 0.08, xMid + 0.08, y0, y1, z1 - t, z1, 0x3a434e, 0x3a434e);

      // Köşelerde kırık üçgen piksel cam parçaları (#9CB8C9, maks 0.42 m köşe payı)
      const s = Math.min(0.42, (z1 - z0) * 0.14);
      const h = 0.38;
      pushColoredTri(
        glassAcc,
        [xMid, y1 - t, z0 + t],
        [xMid, y1 - t, z0 + t + s],
        [xMid, y1 - t - h, z0 + t],
        [1, 0, 0],
        0x9cb8c9
      );
      pushColoredTri(
        glassAcc,
        [xMid, y1 - t, z1 - t],
        [xMid, y1 - t - h * 0.85, z1 - t],
        [xMid, y1 - t, z1 - t - s * 1.1],
        [1, 0, 0],
        0x9cb8c9
      );
      pushColoredTri(
        glassAcc,
        [xMid, y0 + t, z0 + t],
        [xMid, y0 + t + h * 0.72, z0 + t],
        [xMid, y0 + t, z0 + t + s * 0.85],
        [1, 0, 0],
        0x9cb8c9
      );
    };

    const addWindowAlongX = (
      zMid: number,
      x0: number,
      x1: number,
      y0: number,
      y1: number
    ): void => {
      const t = 0.08;
      pushColoredBox(archAcc, x0, x1, y0, y0 + t, zMid - 0.08, zMid + 0.08, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, x0, x1, y1 - t, y1, zMid - 0.08, zMid + 0.08, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, x0, x0 + t, y0, y1, zMid - 0.08, zMid + 0.08, 0x3a434e, 0x3a434e);
      pushColoredBox(archAcc, x1 - t, x1, y0, y1, zMid - 0.08, zMid + 0.08, 0x3a434e, 0x3a434e);

      const s = Math.min(0.42, (x1 - x0) * 0.14);
      const h = 0.38;
      pushColoredTri(
        glassAcc,
        [x0 + t, y1 - t, zMid],
        [x0 + t + s, y1 - t, zMid],
        [x0 + t, y1 - t - h, zMid],
        [0, 0, 1],
        0x9cb8c9
      );
      pushColoredTri(
        glassAcc,
        [x1 - t, y1 - t, zMid],
        [x1 - t, y1 - t - h * 0.85, zMid],
        [x1 - t - s * 1.1, y1 - t, zMid],
        [0, 0, 1],
        0x9cb8c9
      );
      pushColoredTri(
        glassAcc,
        [x1 - t, y0 + t, zMid],
        [x1 - t - s * 0.85, y0 + t, zMid],
        [x1 - t, y0 + t + h * 0.72, zMid],
        [0, 0, 1],
        0x9cb8c9
      );
    };

    // Yönetim Binası 1F pencereleri
    addWindowAlongZ(-7.75, -8.0, -1.8, 0.9, 2.3);
    addWindowAlongZ(-7.75, 1.8, 8.0, 0.9, 2.3);
    addWindowAlongZ(7.75, -8.0, -1.8, 0.9, 2.3);
    addWindowAlongZ(7.75, 1.8, 8.0, 0.9, 2.3);
    // Yönetim Binası 2F panoramik pencereleri
    addWindowAlongZ(-7.75, -9.0, -1.8, 4.2, 5.6);
    addWindowAlongZ(-7.75, 1.8, 9.0, 4.2, 5.6);
    addWindowAlongZ(7.75, -9.0, -1.8, 4.2, 5.6);
    addWindowAlongZ(7.75, 1.8, 9.0, 4.2, 5.6);
    addWindowAlongX(-9.75, -7.5, -1.8, 4.2, 5.6);
    addWindowAlongX(-9.75, 1.8, 7.5, 4.2, 5.6);
    addWindowAlongX(9.75, -7.5, -1.8, 4.2, 5.6);
    addWindowAlongX(9.75, 1.8, 7.5, 4.2, 5.6);
    // Rıhtım Bakım Atölyesi pencereleri
    addWindowAlongZ(32.25, -8.2, -1.8, 0.9, 2.3);
    addWindowAlongZ(32.25, 1.8, 8.2, 0.9, 2.3);
    addWindowAlongZ(43.75, -8.2, -1.8, 0.9, 2.3);
    addWindowAlongZ(43.75, 1.8, 8.2, 0.9, 2.3);
    // Hangar doğu nişan pencereleri
    addWindowAlongZ(-27.75, -10.5, -6.0, 0.9, 2.3);
    addWindowAlongZ(-27.75, 6.0, 10.5, 0.9, 2.3);
    // 4 Gümrük Güvenlik Kulübesi ön pencereleri
    addWindowAlongX(-31.8, -25.0, -20.2, 0.9, 2.3);
    addWindowAlongX(31.8, -25.0, -20.2, 0.9, 2.3);
    addWindowAlongX(-31.8, 31.8, 36.6, 0.9, 2.3);
    addWindowAlongX(31.8, 31.8, 36.6, 0.9, 2.3);

    const archMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('port_decor_arch', buildColoredGeometry(archAcc), archMat);

    const glassMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    pushMesh('port_decor_glass', buildColoredGeometry(glassAcc), glassMat);
  }

  // === 10. Zemin Yükleme Boyaları, Koridor İşaretleri & Üs Eşik Şeritleri (port_decor_markings) ===
  {
    const acc = createColorAcc();
    const yMark = 0.015;

    const addHazardBand = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      vertical = false
    ): void => {
      const span = vertical ? z1 - z0 : x1 - x0;
      const step = 0.65;
      const count = Math.max(2, Math.round(span / step));
      const seg = span / count;
      for (let i = 0; i < count; i += 1) {
        const hex = i % 2 === 0 ? 0xc99d36 : 0x2b313a;
        if (vertical) {
          pushColoredFlatY(acc, x0, x1, yMark, z0 + i * seg, z0 + (i + 1) * seg, hex);
        } else {
          pushColoredFlatY(acc, x0 + i * seg, x0 + (i + 1) * seg, yMark, z0, z1, hex);
        }
      }
    };

    // Hangar kuzey/güney kamyon yükleme kapı eşikleri
    addHazardBand(-42.2, -35.8, -26.2, -25.2);
    addHazardBand(-42.2, -35.8, 25.2, 26.2);
    // 6 Rampa taban uyarı şeritleri
    addHazardBand(-1.8, 1.8, -32.0, -31.15);
    addHazardBand(-1.8, 1.8, 31.15, 32.0);
    addHazardBand(-32.0, -29.0, -22.9, -22.1);
    addHazardBand(-32.0, -29.0, 22.1, 22.9);
    addHazardBand(33.0, 36.0, -21.4, -20.6);
    addHazardBand(33.0, 36.0, 20.6, 21.4);
    // Atölye giriş yükleme şeritleri
    addHazardBand(40.3, 43.5, -11.4, -10.6);
    addHazardBand(40.3, 43.5, 10.6, 11.4);

    // 4 ana koridor boyunca kesikli beyaz-gri yol şeritleri (#9AA6B2)
    const laneXs = [-35.5, -18.8, 18.8, 45.8];
    for (const lx of laneXs) {
      for (let z = -38; z <= 35; z += 5.5) {
        pushColoredFlatY(acc, lx - 0.14, lx + 0.14, yMark, z, z + 2.4, 0x9aa6b2);
      }
    }
    // Merkez doğu-batı bulvar şeridi (Y=0 köprü altı)
    for (let x = -25; x <= 29; x += 5.2) {
      if (Math.abs(x) < 9.5) continue;
      pushColoredFlatY(acc, x, x + 2.2, yMark, -0.14, 0.14, 0x9aa6b2);
    }

    // Konteyner park kılavuz köşe çizgileri (#B59449)
    const bayBoxes: readonly [number, number, number, number][] = [
      [-25.6, -22.2, -13.4, -5.8],
      [-25.6, -22.2, 5.8, 13.4],
      [24.0, 27.4, -13.6, -5.4],
      [24.0, 27.4, 5.4, 13.6],
    ];
    for (const [bx0, bx1, bz0, bz1] of bayBoxes) {
      pushColoredFlatY(acc, bx0, bx1, yMark, bz0 - 0.25, bz0, 0xb59449);
      pushColoredFlatY(acc, bx0, bx1, yMark, bz1, bz1 + 0.25, 0xb59449);
    }

    // Üs çıkış eşiklerinde yıpranmış Kırmızı (#B83B3B) / Mavi (#3562B8) sektör çizgileri
    const exitSpans: readonly [number, number][] = [
      [-43.0, -38.6],
      [-16.4, -12.0],
      [12.0, 16.4],
      [38.6, 43.0],
    ];
    for (const [ex0, ex1] of exitSpans) {
      pushColoredFlatY(acc, ex0, ex1, yMark, -45.0, -44.45, 0xb83b3b);
      pushColoredFlatY(acc, ex0, ex1, yMark, 44.45, 45.0, 0x3562b8);
    }

    // Açık Hava Helikopter Pistleri (Kırmızı Üs: 0, -54.25 · Mavi Üs: 0, +54.25 — sıfır ek draw call)
    const helipads: readonly { zCenter: number; teamHex: number }[] = [
      { zCenter: -54.25, teamHex: 0xc94444 },
      { zCenter: 54.25, teamHex: 0x3b74d6 },
    ];
    const yPadBase = 0.016;
    const yPadBorder = 0.021;
    const yPadGlyph = 0.023;
    for (const pad of helipads) {
      const zMin = pad.zCenter - 2.75; // ±51.5 .. ±57.0
      const zMax = pad.zCenter + 2.75;
      const xMin = -7.6;
      const xMax = 7.6;

      // Koyu asfalt pist tabanı
      pushColoredFlatY(acc, xMin, xMax, yPadBase, zMin, zMax, 0x262d36);
      pushColoredFlatY(acc, xMin + 0.45, xMax - 0.45, yPadBase + 0.002, zMin + 0.42, zMax - 0.42, 0x2d3540);

      // Sarı-amber (#D4A438) kesikli çevre çerçevesi (X kenarları 9 simetrik tire, Z kenarları 3 tire)
      const dashW = 1.1;
      const dashStepX = 1.62;
      for (let dx = -6.78; dx <= 6.2; dx += dashStepX) {
        pushColoredFlatY(acc, dx, Math.min(dx + dashW, 6.78), yPadBorder, zMin + 0.08, zMin + 0.34, 0xd4a438);
        pushColoredFlatY(acc, dx, Math.min(dx + dashW, 6.78), yPadBorder, zMax - 0.34, zMax - 0.08, 0xd4a438);
      }
      const dashZOffsets: readonly [number, number][] = [
        [-1.85, -0.92],
        [-0.46, 0.46],
        [0.92, 1.85],
      ];
      for (const [dz0, dz1] of dashZOffsets) {
        pushColoredFlatY(acc, xMin + 0.08, xMin + 0.34, yPadBorder, pad.zCenter + dz0, pad.zCenter + dz1, 0xd4a438);
        pushColoredFlatY(acc, xMax - 0.34, xMax - 0.08, yPadBorder, pad.zCenter + dz0, pad.zCenter + dz1, 0xd4a438);
      }

      // Ortada belirgin blok piksel "H" harfi (#DCE3EA) ve çevresinde ince kılavuz çerçevesi
      pushColoredFlatY(acc, -2.55, 2.55, yPadBorder, pad.zCenter - 2.12, pad.zCenter - 1.94, 0x8f9ba8);
      pushColoredFlatY(acc, -2.55, 2.55, yPadBorder, pad.zCenter + 1.94, pad.zCenter + 2.12, 0x8f9ba8);
      pushColoredFlatY(acc, -2.55, -2.37, yPadBorder, pad.zCenter - 1.94, pad.zCenter + 1.94, 0x8f9ba8);
      pushColoredFlatY(acc, 2.37, 2.55, yPadBorder, pad.zCenter - 1.94, pad.zCenter + 1.94, 0x8f9ba8);

      pushColoredFlatY(acc, -1.65, -0.95, yPadGlyph, pad.zCenter - 1.66, pad.zCenter + 1.66, 0xdce3ea);
      pushColoredFlatY(acc, 0.95, 1.65, yPadGlyph, pad.zCenter - 1.66, pad.zCenter + 1.66, 0xdce3ea);
      pushColoredFlatY(acc, -0.95, 0.95, yPadGlyph, pad.zCenter - 0.34, pad.zCenter + 0.34, 0xdce3ea);

      // 4 köşede takım tonlu yaklaşım işaretleri (#C94444 / #3B74D6)
      const corners: readonly [number, number][] = [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ];
      for (const [sx, sz] of corners) {
        const cx0 = sx < 0 ? xMin : xMax - 1.42;
        const cx1 = sx < 0 ? xMin + 1.42 : xMax;
        const czBand0 = sz < 0 ? zMin : zMax - 0.38;
        const czBand1 = sz < 0 ? zMin + 0.38 : zMax;
        pushColoredFlatY(acc, cx0, cx1, yPadGlyph, czBand0, czBand1, pad.teamHex);

        const cxBand0 = sx < 0 ? xMin : xMax - 0.38;
        const cxBand1 = sx < 0 ? xMin + 0.38 : xMax;
        const cz0 = sz < 0 ? zMin : zMax - 1.05;
        const cz1 = sz < 0 ? zMin + 1.05 : zMax;
        pushColoredFlatY(acc, cxBand0, cxBand1, yPadGlyph, cz0, cz1, pad.teamHex);
      }
    }

    const markMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    pushMesh('port_decor_markings', buildColoredGeometry(acc), markMat);
  }
}

function createDesertSkyTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([0x7c, 0xc2, 0xf2, 0xff]), 1, 1);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // 128×64 stilize çöl gökyüzü tuvali:
  // Tepe derin sıcak çöl mavisi (#4FA3E3) -> orta gök (#7CC2F2) -> ufuk altın-kum pusu (#EBD7B4),
  // güney-batıda bloklu altın güneş diski (#FFF4CC) + 6 krem-beyaz bulut şeridi (#F5EFE2).
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const lerpHex = (c1: number, c2: number, t: number): string => {
    const r = Math.round(((c1 >> 16) & 255) * (1 - t) + ((c2 >> 16) & 255) * t);
    const g = Math.round(((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t);
    const b = Math.round((c1 & 255) * (1 - t) + (c2 & 255) * t);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  };

  const steps = 20;
  const bandH = 64 / steps;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const color =
      t < 0.58
        ? lerpHex(0x4fa3e3, 0x7cc2f2, t / 0.58)
        : lerpHex(0x7cc2f2, 0xebd7b4, (t - 0.58) / 0.42);
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.floor(i * bandH), 128, Math.ceil(bandH));
  }

  // 6 hafif krem-beyaz çöl bulut şeridi (#F5EFE2)
  const cloudBands: readonly [number, number, number, number][] = [
    [10, 14, 22, 3],
    [38, 22, 18, 2],
    [68, 12, 20, 3],
    [94, 26, 16, 2],
    [20, 31, 14, 2],
    [76, 30, 18, 2],
  ];
  for (const [cx, cy, cw, ch] of cloudBands) {
    ctx.fillStyle = '#F5EFE2';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = '#EAE0CC';
    ctx.fillRect(cx + 2, cy + ch, Math.max(4, cw - 4), 1);
  }

  // Sağ yarıda güney-batı bloklu altın güneş diski (#FFF4CC) + sıcak hale
  const sx = 104;
  const sy = 16;
  ctx.fillStyle = '#F7E7C4';
  ctx.fillRect(sx - 9, sy - 9, 18, 18);
  ctx.fillRect(sx - 11, sy - 5, 22, 10);
  ctx.fillRect(sx - 5, sy - 11, 10, 22);

  ctx.fillStyle = '#FFF4CC';
  ctx.fillRect(sx - 5, sy - 5, 10, 10);
  ctx.fillRect(sx - 6, sy - 3, 12, 6);
  ctx.fillRect(sx - 3, sy - 6, 6, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * DESERT_MAP_SPEC.md §8 — Fizikten Bağımsız Zengin Mimari Dekor Katmanı (tam 10 birleştirilmiş statik mesh):
 * 1. desert_decor_sky_dome              (false/false)
 * 2. desert_decor_outer_dunes           (false/false)
 * 3. desert_decor_crenellations_quoins  (true/true)
 * 4. desert_decor_arches_balusters      (true/true)
 * 5. desert_decor_terracotta_cornices   (true/true)
 * 6. desert_decor_timber_pergolas       (true/true)
 * 7. desert_decor_kilims_banners        (true/true)
 * 8. desert_decor_crates_sandbags_details (true/true)
 * 9. desert_decor_palms                 (true/true)
 * 10. desert_decor_ground_paths         (false/true)
 */
function appendDesertDecorMeshes(
  group: THREE.Group,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  extraTextures: THREE.Texture[],
  visualStyle: VisualStyle
): void {
  const isStylized = visualStyle === 'stylized';
  const pushMesh = (
    name: string,
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    castStylized: boolean,
    receiveStylized: boolean
  ): THREE.Mesh => {
    const mesh = finalizeStaticMesh(
      name,
      geom,
      mat,
      isStylized && castStylized,
      isStylized && receiveStylized
    );
    group.add(mesh);
    geometries.push(geom);
    materials.push(mat);
    return mesh;
  };

  // === 1. Stilize Çöl Gökyüzü Kubbesi (desert_decor_sky_dome) ===
  {
    const skyTex = createDesertSkyTexture();
    extraTextures.push(skyTex);
    const acc = createGeometryAcc();
    const r = 96;
    const minY = -24;
    const maxY = 76;

    // -X (batı — altın ikindi güneşi u: 0.52..0.98)
    pushQuad(acc, [-r, minY, -r], [-r, minY, r], [-r, maxY, r], [-r, maxY, -r], [-1, 0, 0], 0.52, 0.98, 0.01, 0.99);
    // +X (doğu)
    pushQuad(acc, [r, minY, r], [r, minY, -r], [r, maxY, -r], [r, maxY, r], [1, 0, 0], 0.01, 0.48, 0.01, 0.99);
    // +Z (güney)
    pushQuad(acc, [-r, minY, r], [r, minY, r], [r, maxY, r], [-r, maxY, r], [0, 0, 1], 0.01, 0.48, 0.01, 0.99);
    // -Z (kuzey)
    pushQuad(acc, [r, minY, -r], [-r, minY, -r], [-r, maxY, -r], [r, maxY, -r], [0, 0, -1], 0.01, 0.48, 0.01, 0.99);
    // +Y (tepe)
    pushQuad(acc, [-r, maxY, r], [r, maxY, r], [r, maxY, -r], [-r, maxY, -r], [0, 1, 0], 0.05, 0.45, 0.94, 0.99);
    // -Y (alt)
    pushQuad(acc, [-r, minY, -r], [r, minY, -r], [r, minY, r], [-r, minY, r], [0, -1, 0], 0.05, 0.45, 0.01, 0.06);

    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = pushMesh('desert_decor_sky_dome', buildTexturedGeometry(acc), skyMat, false, false);
    skyMesh.renderOrder = -1000;
  }

  // === 2. Dış Kum Tepeleri, Sur Burçları & Uzak Çöl Kasabası Silueti (desert_decor_outer_dunes) ===
  {
    const acc = createColorAcc();

    // Oynanabilir kale dışına uzanan çöl kum ovası (4 kenar, kale içini kesmez)
    pushColoredFlatY(acc, -165, -43, -0.08, -165, 165, 0xdfc18e);
    pushColoredFlatY(acc, 43, 165, -0.08, -165, 165, 0xdfc18e);
    pushColoredFlatY(acc, -43, 43, -0.08, -165, -53, 0xdfc18e);
    pushColoredFlatY(acc, -43, 43, -0.08, 53, 165, 0xdfc18e);

    // Dalgalı çöl kum tepeleri (kademeli bloklu sırtlar)
    const dunes: readonly [number, number, number, number, number, number][] = [
      [-120, -60, 0, 5.2, -110, -20],
      [-105, -56, 0, 3.8, 10, 115],
      [58, 125, 0, 4.8, -120, -15],
      [62, 130, 0, 5.6, 15, 115],
      [-85, 85, 0, 4.4, -135, -72],
      [-85, 85, 0, 4.4, 72, 135],
      [-150, -90, 0, 9.0, -70, 70],
      [92, 155, 0, 8.5, -75, 75],
    ];
    for (const [x0, x1, y0, y1, z0, z1] of dunes) {
      pushColoredBox(acc, x0, x1, y0 - 0.5, y1 * 0.55, z0, z1, 0xdfc18e, 0xc7a572);
      const insetX = (x1 - x0) * 0.18;
      const insetZ = (z1 - z0) * 0.18;
      pushColoredBox(acc, x0 + insetX, x1 - insetX, y1 * 0.55, y1, z0 + insetZ, z1 - insetZ, 0xe5ca9b, 0xc7a572);
    }

    // 4 yönde harita dışı destek sur burçları
    const bastions: readonly [number, number][] = [
      [-45.2, -32], [-45.2, 0], [-45.2, 32],
      [45.2, -32], [45.2, 0], [45.2, 32],
      [-24, -55.2], [24, -55.2],
      [-24, 55.2], [24, 55.2],
    ];
    for (const [bx, bz] of bastions) {
      pushColoredBox(acc, bx - 2.2, bx + 2.2, -0.2, 6.2, bz - 2.2, bz + 2.2, 0xd8bf98, 0xc2a57c);
    }

    // Uzak çöl kasabası kubbe, minare ve taş ev siluetleri
    const townClusters: readonly [number, number, number][] = [
      [-76, -54, 1],
      [-82, 48, -1],
      [78, -46, 1],
      [76, 52, -1],
      [0, -88, 1],
      [0, 88, -1],
    ];
    for (const [tx, tz, dir] of townClusters) {
      pushColoredBox(acc, tx - 8, tx + 8, 0, 7.5, tz - 6, tz + 6, 0xc9ae84, 0xb6966c);
      pushColoredBox(acc, tx - 5, tx + 4, 7.5, 10.2, tz - 4, tz + 4, 0xd3b990, 0xb6966c);
      // Kubbe silueti
      pushColoredBox(acc, tx - 2.8, tx + 2.8, 10.2, 12.6, tz - 2.8, tz + 2.8, 0xdec69f, 0xc2a47a);
      // İnce minare / gözetleme kulesi
      const mx = tx + dir * 9.5;
      pushColoredBox(acc, mx - 1.6, mx + 1.6, 0, 17.5, tz - 1.6, tz + 1.6, 0xc9ae84, 0xb6966c);
      pushColoredBox(acc, mx - 2.1, mx + 2.1, 14.5, 15.6, tz - 2.1, tz + 2.1, 0xb6966c, 0xa2835b);
      pushColoredBox(acc, mx - 0.9, mx + 0.9, 17.5, 20.0, tz - 0.9, tz + 0.9, 0xdec69f, 0xc2a47a);
    }

    const duneMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_outer_dunes', buildColoredGeometry(acc), duneMat, false, false);
  }

  // === 3. Mazgal Dişleri & Çıkıntılı Köşe Taşları (desert_decor_crenellations_quoins) ===
  {
    const acc = createColorAcc();

    // Batı & Doğu kale sur mazgalları (Y = 5.80 -> 6.45 m, 1.0 m genişlik, 2.0 m adım)
    for (let z = -51.5; z <= 50.5; z += 2.0) {
      pushColoredBox(acc, -43.05, -41.95, 5.8, 6.45, z, z + 1.0, 0xd8bf98, 0xc2a57c);
      pushColoredBox(acc, 41.95, 43.05, 5.8, 6.45, z, z + 1.0, 0xd8bf98, 0xc2a57c);
    }
    // Kuzey & Güney kale sur mazgalları (X = -42..+42)
    for (let x = -41.5; x <= 40.5; x += 2.0) {
      pushColoredBox(acc, x, x + 1.0, 5.8, 6.45, -53.05, -51.95, 0xd8bf98, 0xc2a57c);
      pushColoredBox(acc, x, x + 1.0, 5.8, 6.45, 51.95, 53.05, 0xd8bf98, 0xc2a57c);
    }
    // 4 köşe gözetleme kulesi mazgalları (Y = 7.20 -> 7.95 m)
    const towerCenters: readonly [number, number][] = [
      [-40.2, -50.2],
      [40.2, -50.2],
      [-40.2, 50.2],
      [40.2, 50.2],
    ];
    for (const [cx, cz] of towerCenters) {
      const offsets: readonly [number, number][] = [
        [-1.4, -1.4], [0, -1.4], [1.4, -1.4],
        [-1.4, 1.4], [0, 1.4], [1.4, 1.4],
        [-1.4, 0], [1.4, 0],
      ];
      for (const [ox, oz] of offsets) {
        pushColoredBox(acc, cx + ox - 0.42, cx + ox + 0.42, 7.2, 7.95, cz + oz - 0.42, cz + oz + 0.42, 0xe2cba3, 0xc2a57c);
      }
    }

    // Çıkıntılı köşe taşları (quoins — ref-desert-ingame.jpg imzası: 0.08 m dışa taşan şaşırtmalı bloklar)
    const addCornerQuoins = (x: number, z: number, maxY: number): void => {
      for (let row = 0; row * 0.55 + 0.45 <= maxY; row += 1) {
        const y0 = 0.08 + row * 0.55;
        const y1 = y0 + 0.44;
        const longX = row % 2 === 0 ? 0.34 : 0.22;
        const longZ = row % 2 === 0 ? 0.22 : 0.34;
        const hex = row % 2 === 0 ? 0xdfc7a0 : 0xbfa179;
        pushColoredBox(acc, x - longX, x + longX, y0, y1, z - longZ, z + longZ, 0xe8d2ad, hex);
      }
    };

    const quoinCorners: readonly [number, number, number][] = [
      // Mid batı & doğu binaları
      [-15.2, -17.6, 4.7], [-11.4, -17.6, 4.7], [-15.2, -5.6, 4.7], [-11.4, -5.6, 4.7],
      [-15.2, 17.6, 4.7], [-11.4, 17.6, 4.7], [-15.2, 5.6, 4.7], [-11.4, 5.6, 4.7],
      [11.4, -17.6, 4.7], [15.2, -17.6, 4.7], [11.4, -5.6, 4.7], [15.2, -5.6, 4.7],
      [11.4, 17.6, 4.7], [15.2, 17.6, 4.7], [11.4, 5.6, 4.7], [15.2, 5.6, 4.7],
      // Kervansaray 4 dış köşesi
      [20.0, -10.8, 4.1], [34.0, -10.8, 4.1], [20.0, 10.8, 4.1], [34.0, 10.8, 4.1],
      // B kasaba evleri köşeleri
      [19.2, -15.2, 4.5], [25.0, -15.2, 4.5], [19.2, 15.2, 4.5], [25.0, 15.2, 4.5],
      [29.2, -15.6, 4.9], [37.6, -15.6, 4.9], [29.2, 15.6, 4.9], [37.6, 15.6, 4.9],
      // Üs orta kapı kule köşeleri
      [-2.4, -38.0, 5.1], [2.4, -38.0, 5.1], [-2.4, 38.0, 5.1], [2.4, 38.0, 5.1],
    ];
    for (const [qx, qz, qh] of quoinCorners) {
      addCornerQuoins(qx, qz, qh);
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_crenellations_quoins', buildColoredGeometry(acc), mat, true, true);
  }

  // === 4. Yuvarlatılmış Kemer Kavisleri, Balkon Korkulukları & Pencere Çerçeveleri (desert_decor_arches_balusters) ===
  {
    const acc = createColorAcc();

    // Z eksenine bakan (X açıklıklı) kademeli taş kemer kavisi (voussoirs + kilit taşı)
    const addArchAlongX = (x0: number, x1: number, yTop: number, z0: number, z1: number): void => {
      const steps = 3;
      const stepW = Math.min(0.42, (x1 - x0) * 0.14);
      const stepH = 0.24;
      for (let i = 0; i < steps; i += 1) {
        const w = stepW * (steps - i);
        const yMin = yTop - (i + 1) * stepH;
        const yMax = yTop - i * stepH;
        pushColoredBox(acc, x0, x0 + w, yMin, yMax, z0 - 0.06, z1 + 0.06, 0xe2cba3, 0xc4a77e);
        pushColoredBox(acc, x1 - w, x1, yMin, yMax, z0 - 0.06, z1 + 0.06, 0xe2cba3, 0xc4a77e);
      }
      // Ortada kilit taşı
      const xm = (x0 + x1) * 0.5;
      pushColoredBox(acc, xm - 0.28, xm + 0.28, yTop - 0.12, yTop + 0.42, z0 - 0.09, z1 + 0.09, 0xead5b2, 0xb5976e);
    };

    // X eksenine bakan (Z açıklıklı) kademeli taş kemer kavisi
    const addArchAlongZ = (x0: number, x1: number, yTop: number, z0: number, z1: number): void => {
      const steps = 3;
      const stepD = Math.min(0.46, (z1 - z0) * 0.14);
      const stepH = 0.25;
      for (let i = 0; i < steps; i += 1) {
        const d = stepD * (steps - i);
        const yMin = yTop - (i + 1) * stepH;
        const yMax = yTop - i * stepH;
        pushColoredBox(acc, x0 - 0.06, x1 + 0.06, yMin, yMax, z0, z0 + d, 0xe2cba3, 0xc4a77e);
        pushColoredBox(acc, x0 - 0.06, x1 + 0.06, yMin, yMax, z1 - d, z1, 0xe2cba3, 0xc4a77e);
      }
      const zm = (z0 + z1) * 0.5;
      pushColoredBox(acc, x0 - 0.09, x1 + 0.09, yTop - 0.12, yTop + 0.42, zm - 0.3, zm + 0.3, 0xead5b2, 0xb5976e);
    };

    // Üs 6 ana çıkış kemeri + 4 iç kemer
    for (const s of [-1, 1] as const) {
      const zMin = s === -1 ? -39.2 : 38.0;
      const zMax = s === -1 ? -38.0 : 39.2;
      addArchAlongX(-31.0, -26.6, 3.6, zMin, zMax);
      addArchAlongX(-2.4, 2.4, 3.6, zMin, zMax);
      addArchAlongX(26.6, 31.0, 3.6, zMin, zMax);

      const izMin = s === -1 ? -44.2 : 43.2;
      const izMax = s === -1 ? -43.2 : 44.2;
      addArchAlongX(-18.6, -13.8, 3.6, izMin, izMax);
      addArchAlongX(13.8, 18.6, 3.6, izMin, izMax);

      // Kervansaray kuzey/güney kapı kemerleri
      const vzMin = s === -1 ? -10.8 : 10.0;
      const vzMax = s === -1 ? -10.0 : 10.8;
      addArchAlongX(25.4, 28.6, 2.7, vzMin, vzMax);

      // B doğu sokak taş kemerleri
      const ezMin = s === -1 ? -10.4 : 9.0;
      const ezMax = s === -1 ? -9.0 : 10.4;
      addArchAlongX(34.0, 38.2, 3.1, ezMin, ezMax);
    }

    // A↔Mid ve Mid↔B merkez büyük kemerler (5.6 m)
    addArchAlongZ(-15.2, -11.4, 3.6, -2.8, 2.8);
    addArchAlongZ(11.4, 15.2, 3.6, -2.8, 2.8);

    // A Terası alt revak kemerleri (Y=3.0) & 2. kat teras üst kemerleri (Y=6.2)
    const arcadeSpans: readonly [number, number][] = [
      [-14.6, -8.8],
      [-7.4, -2.6],
      [-1.4, 1.4],
      [2.6, 7.4],
      [8.8, 14.6],
    ];
    for (const [z0, z1] of arcadeSpans) {
      addArchAlongZ(-36.8, -35.6, 3.0, z0, z1);
    }
    const upperTerraceSpans: readonly [number, number][] = [
      [-14.4, -6.4],
      [-5.4, -2.8],
      [-2.0, 2.0],
      [2.8, 5.4],
      [6.4, 14.4],
    ];
    for (const [z0, z1] of upperTerraceSpans) {
      addArchAlongZ(-36.4, -35.6, 6.2, z0, z1);
    }

    // A 2. Kat Teras oyma taş balkon korkuluk sütuncukları (balusters, ref-desert-ingame.jpg)
    const parapetSpans: readonly [number, number][] = [
      [-15.6, -10.3],
      [-6.1, -2.3],
      [2.3, 6.1],
      [10.3, 15.6],
    ];
    for (const [z0, z1] of parapetSpans) {
      // Üst korkuluk pervaz taşı
      pushColoredBox(acc, -36.28, -35.52, 4.12, 4.24, z0 - 0.25, z1 + 0.25, 0xead5b2, 0xc8ac83);
      for (let bz = z0 + 0.25; bz <= z1 - 0.25; bz += 0.58) {
        pushColoredBox(acc, -35.56, -35.46, 3.42, 4.1, bz - 0.1, bz + 0.1, 0xe2cba3, 0xb89a70);
      }
    }

    // Kervansaray pencerelerinde koyu iç çerçeve derinliği (#3B2D22)
    for (const wx of [20.0, 33.2]) {
      for (const [wz0, wz1] of [[-7.2, -4.4], [4.4, 7.2]] as const) {
        pushColoredBox(acc, wx - 0.05, wx + 0.85, 0.88, 0.98, wz0, wz1, 0x523e2e, 0x3b2d22);
        pushColoredBox(acc, wx - 0.05, wx + 0.85, 2.24, 2.34, wz0, wz1, 0x523e2e, 0x3b2d22);
        pushColoredBox(acc, wx - 0.05, wx + 0.85, 0.9, 2.3, wz0, wz0 + 0.1, 0x3b2d22, 0x3b2d22);
        pushColoredBox(acc, wx - 0.05, wx + 0.85, 0.9, 2.3, wz1 - 0.1, wz1, 0x3b2d22, 0x3b2d22);
      }
    }

    // Mid meydanı 4 sütunu başlık & kaide kabartmaları
    for (const [px, pz] of [[-4.6, -5.4], [-4.6, 5.4], [4.6, -5.4], [4.6, 5.4]] as const) {
      pushColoredBox(acc, px - 0.98, px + 0.98, 0.0, 0.34, pz - 0.98, pz + 0.98, 0xe2cba3, 0xc2a57c);
      pushColoredBox(acc, px - 1.02, px + 1.02, 4.35, 4.72, pz - 1.02, pz + 1.02, 0xead5b2, 0xc4a67d);
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_arches_balusters', buildColoredGeometry(acc), mat, true, true);
  }

  // === 5. Terakota Korniş Şeritleri & Konsol Dişleri (desert_decor_terracotta_cornices) ===
  {
    const acc = createColorAcc();

    const addTerracottaCornice = (
      x0: number,
      x1: number,
      yBase: number,
      z0: number,
      z1: number
    ): void => {
      const ov = 0.24;
      // 4 cephede çıkıntılı terakota korniş bandı
      pushColoredBox(acc, x0 - ov, x1 + ov, yBase, yBase + 0.24, z0 - ov, z0 + 0.12, 0xbe6847, 0x9e5034);
      pushColoredBox(acc, x0 - ov, x1 + ov, yBase, yBase + 0.24, z1 - 0.12, z1 + ov, 0xbe6847, 0x9e5034);
      pushColoredBox(acc, x0 - ov, x0 + 0.12, yBase, yBase + 0.24, z0 - ov, z1 + ov, 0xbe6847, 0x9e5034);
      pushColoredBox(acc, x1 - 0.12, x1 + ov, yBase, yBase + 0.24, z0 - ov, z1 + ov, 0xbe6847, 0x9e5034);
      // Korniş altında ritimli ahşap/taş konsol dişleri (corbels #6E4E37)
      for (let z = z0 + 0.6; z <= z1 - 0.6; z += 1.45) {
        pushColoredBox(acc, x0 - ov * 0.85, x0 + 0.04, yBase - 0.22, yBase, z - 0.12, z + 0.12, 0x6e4e37, 0x573c29);
        pushColoredBox(acc, x1 - 0.04, x1 + ov * 0.85, yBase - 0.22, yBase, z - 0.12, z + 0.12, 0x6e4e37, 0x573c29);
      }
      for (let x = x0 + 0.6; x <= x1 - 0.6; x += 1.45) {
        pushColoredBox(acc, x - 0.12, x + 0.12, yBase - 0.22, yBase, z0 - ov * 0.85, z0 + 0.04, 0x6e4e37, 0x573c29);
        pushColoredBox(acc, x - 0.12, x + 0.12, yBase - 0.22, yBase, z1 - 0.04, z1 + ov * 0.85, 0x6e4e37, 0x573c29);
      }
    };

    // A 2. kat teras çatısı
    addTerracottaCornice(-42.0, -35.4, 6.22, -16.2, 16.2);
    // Mid batı & doğu binaları
    for (const s of [-1, 1] as const) {
      const z0 = s === -1 ? -17.6 : 5.6;
      const z1 = s === -1 ? -5.6 : 17.6;
      addTerracottaCornice(-15.2, -11.4, 4.82, z0, z1);
      addTerracottaCornice(11.4, 15.2, 4.82, z0, z1);

      // B iç ve dış kasaba evleri
      const bz0 = s === -1 ? -23.6 : 15.2;
      const bz1 = s === -1 ? -15.2 : 23.6;
      addTerracottaCornice(19.2, 25.0, 4.62, bz0, bz1);
      const boz0 = s === -1 ? -24.8 : 15.6;
      const boz1 = s === -1 ? -15.6 : 24.8;
      addTerracottaCornice(29.2, 37.6, 5.02, boz0, boz1);
    }
    // B Kervansaray çatısı + eğimli orta mahya kiremit basamağı
    addTerracottaCornice(19.8, 34.2, 4.22, -11.0, 11.0);
    pushColoredBox(acc, 21.6, 32.4, 4.8, 5.25, -9.4, 9.4, 0xc87250, 0x9e5034);

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_terracotta_cornices', buildColoredGeometry(acc), mat, true, true);
  }

  // === 6. Ahşap Kirişler, Payandalar & Sokak Üstü Pergolalar (desert_decor_timber_pergolas) ===
  {
    const acc = createColorAcc();

    // B Bölgesi dar sokak üstü gölgelik ahşap pergolalar (Y = 3.90..4.30 m)
    const pergolas: readonly [number, number, number, number, number][] = [
      // [x0, x1, y, z0, z1]
      [15.2, 19.2, 3.95, -22.5, -16.0],
      [15.2, 19.2, 3.95, 16.0, 22.5],
      [25.0, 29.2, 4.05, -24.2, -20.2],
      [25.0, 29.2, 4.05, 20.2, 24.2],
      [15.2, 20.0, 3.95, -8.8, -4.4],
      [15.2, 20.0, 3.95, 4.4, 8.8],
      [34.0, 38.2, 4.0, -7.2, -2.0],
      [34.0, 38.2, 4.0, 2.0, 7.2],
    ];
    for (const [x0, x1, y, z0, z1] of pergolas) {
      // İki ana taşıyıcı kiriş
      pushColoredBox(acc, x0, x1, y, y + 0.22, z0, z0 + 0.24, 0x5e422e, 0x4a3323);
      pushColoredBox(acc, x0, x1, y, y + 0.22, z1 - 0.24, z1, 0x5e422e, 0x4a3323);
      // Enine ahşap çıta gölgelikleri
      for (let z = z0 + 0.5; z <= z1 - 0.4; z += 0.72) {
        pushColoredBox(acc, x0 - 0.1, x1 + 0.1, y + 0.22, y + 0.34, z - 0.09, z + 0.09, 0x6b4c35, 0x4a3323);
      }
      // Köşe çapraz payandalar
      pushColoredBox(acc, x0, x0 + 0.48, y - 0.46, y, z0 + 0.04, z0 + 0.2, 0x4a3323, 0x3b281b);
      pushColoredBox(acc, x1 - 0.48, x1, y - 0.46, y, z1 - 0.2, z1 - 0.04, 0x4a3323, 0x3b281b);
    }

    // Mid doğu ahşap cephesinde dışa taşan tavan mertek uçları & dikey ahşap dikmeler
    for (const s of [-1, 1] as const) {
      const z0 = s === -1 ? -17.2 : 6.0;
      const z1 = s === -1 ? -6.0 : 17.2;
      for (let z = z0; z <= z1; z += 1.8) {
        pushColoredBox(acc, 10.95, 11.45, 3.65, 3.88, z - 0.11, z + 0.11, 0x5e422e, 0x4a3323);
        pushColoredBox(acc, 15.15, 15.65, 3.65, 3.88, z - 0.11, z + 0.11, 0x5e422e, 0x4a3323);
      }
      // Mid batı ve doğu revak ahşap üst kirişleri
      pushColoredBox(acc, -11.4, -10.2, 3.4, 3.74, s === -1 ? -15.4 : 7.8, s === -1 ? -7.8 : 15.4, 0x5e422e, 0x4a3323);
      pushColoredBox(acc, 10.2, 11.4, 3.4, 3.74, s === -1 ? -15.4 : 7.8, s === -1 ? -7.8 : 15.4, 0x5e422e, 0x4a3323);
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_timber_pergolas', buildColoredGeometry(acc), mat, true, true);
  }

  // === 7. 10 Desenli Kilim, 12 Takım Sancağı & 4 Çizgili Pazar Tentesi (desert_decor_kilims_banners) ===
  {
    const acc = createColorAcc();

    // Duvar/kemer yüzünden sarkıtılmış desenli kilim yardımcısı
    const addDrapedKilimX = (cx: number, yTop: number, zFace: number, dirZ: 1 | -1): void => {
      const z0 = dirZ > 0 ? zFace + 0.02 : zFace - 0.09;
      const z1 = dirZ > 0 ? zFace + 0.09 : zFace - 0.02;
      // Ana bordo gövde + çivit orta panel + altın hardal şerit + krem saçak
      pushColoredBox(acc, cx - 0.68, cx + 0.68, yTop - 1.95, yTop, z0, z1, 0x8f352e, 0x8f352e);
      pushColoredBox(acc, cx - 0.46, cx + 0.46, yTop - 1.55, yTop - 0.28, z0 - 0.01, z1 + 0.01, 0x2e4a68, 0x2e4a68);
      pushColoredBox(acc, cx - 0.28, cx + 0.28, yTop - 1.18, yTop - 0.62, z0 - 0.02, z1 + 0.02, 0xc9973e, 0xc9973e);
      pushColoredBox(acc, cx - 0.68, cx + 0.68, yTop - 2.12, yTop - 1.95, z0, z1, 0xe5d7bd, 0xe5d7bd);
    };
    const addDrapedKilimZ = (xFace: number, yTop: number, cz: number, dirX: 1 | -1): void => {
      const x0 = dirX > 0 ? xFace + 0.02 : xFace - 0.09;
      const x1 = dirX > 0 ? xFace + 0.09 : xFace - 0.02;
      pushColoredBox(acc, x0, x1, yTop - 1.95, yTop, cz - 0.68, cz + 0.68, 0x8f352e, 0x8f352e);
      pushColoredBox(acc, x0 - 0.01, x1 + 0.01, yTop - 1.55, yTop - 0.28, cz - 0.46, cz + 0.46, 0x2e4a68, 0x2e4a68);
      pushColoredBox(acc, x0 - 0.02, x1 + 0.02, yTop - 1.18, yTop - 0.62, cz - 0.28, cz + 0.28, 0xc9973e, 0xc9973e);
      pushColoredBox(acc, x0, x1, yTop - 2.12, yTop - 1.95, cz - 0.68, cz + 0.68, 0xe5d7bd, 0xe5d7bd);
    };

    // 10 adet desenli kilim (Mid kemerleri, A teras parapeti, B kervansaray cephesi)
    addDrapedKilimZ(-15.2, 4.75, -1.8, -1);
    addDrapedKilimZ(-11.4, 4.75, 1.8, 1);
    addDrapedKilimZ(11.4, 4.75, -1.8, -1);
    addDrapedKilimZ(15.2, 4.75, 1.8, 1);
    addDrapedKilimZ(-35.6, 4.2, -13.0, 1);
    addDrapedKilimZ(-35.6, 4.2, 13.0, 1);
    addDrapedKilimZ(20.0, 4.1, -3.1, -1);
    addDrapedKilimZ(20.0, 4.1, 3.1, -1);
    addDrapedKilimX(27.0, 4.15, -10.8, -1);
    addDrapedKilimX(27.0, 4.15, 10.8, 1);

    // 6 Kırmızı Sancak (Kuzey kuleler ve kapılar) & 6 Mavi Sancak (Güney kuleler ve kapılar)
    const addTeamBanner = (cx: number, yTop: number, zFace: number, dirZ: 1 | -1, isRed: boolean): void => {
      const mainHex = isRed ? 0xc93832 : 0x2b62c4;
      const darkHex = isRed ? 0x8c221e : 0x1b3f85;
      const z0 = dirZ > 0 ? zFace + 0.03 : zFace - 0.11;
      const z1 = dirZ > 0 ? zFace + 0.11 : zFace - 0.03;
      // Ahşap sancak çubuğu
      pushColoredBox(acc, cx - 0.72, cx + 0.72, yTop - 0.08, yTop + 0.06, z0 - 0.03, z1 + 0.03, 0x5e422e, 0x4a3323);
      // Ana sancak gövdesi + koyu kenar + altın orta şerit + sivri alt uç
      pushColoredBox(acc, cx - 0.56, cx + 0.56, yTop - 2.15, yTop - 0.08, z0, z1, mainHex, mainHex);
      pushColoredBox(acc, cx - 0.56, cx - 0.44, yTop - 2.15, yTop - 0.08, z0 - 0.01, z1 + 0.01, darkHex, darkHex);
      pushColoredBox(acc, cx + 0.44, cx + 0.56, yTop - 2.15, yTop - 0.08, z0 - 0.01, z1 + 0.01, darkHex, darkHex);
      pushColoredBox(acc, cx - 0.12, cx + 0.12, yTop - 1.85, yTop - 0.35, z0 - 0.02, z1 + 0.02, 0xe8c996, 0xe8c996);
      pushColoredBox(acc, cx - 0.32, cx + 0.32, yTop - 2.48, yTop - 2.15, z0, z1, darkHex, darkHex);
    };

    const bannerPositionsX = [-40.2, -28.8, -5.0, 5.0, 28.8, 40.2];
    for (let i = 0; i < bannerPositionsX.length; i += 1) {
      const bx = bannerPositionsX[i];
      const isTower = i === 0 || i === 5;
      const yTop = isTower ? 6.85 : 5.1;
      const zN = isTower ? -48.4 : -38.0;
      const zS = isTower ? 48.4 : 38.0;
      addTeamBanner(bx, yTop, zN, 1, true);
      addTeamBanner(bx, yTop, zS, -1, false);
    }

    // A Pazarında 4 adet çizgili bez pazar tentesi (#EFE5D1 / #9E4A36, Y = 2.65..2.92 m)
    const awnings: readonly [number, number, number, number][] = [
      [-31.2, -26.4, -17.0, -13.4],
      [-31.2, -26.4, 13.4, 17.0],
      [-32.2, -27.2, -8.2, -4.6],
      [-32.2, -27.2, 4.6, 8.2],
    ];
    for (const [ax0, ax1, az0, az1] of awnings) {
      // 4 ince ahşap tente direği (kenarlarda, yürüme alanını kesmez)
      for (const [px, pz] of [[ax0 + 0.1, az0 + 0.1], [ax1 - 0.1, az0 + 0.1], [ax0 + 0.1, az1 - 0.1], [ax1 - 0.1, az1 - 0.1]] as const) {
        pushColoredBox(acc, px - 0.07, px + 0.07, 0.0, 2.72, pz - 0.07, pz + 0.07, 0x6b4c35, 0x4a3323);
      }
      // 6 çizgili kumaş şerit (krem / terakota kırmızı)
      const stripes = 6;
      const sw = (ax1 - ax0) / stripes;
      for (let i = 0; i < stripes; i += 1) {
        const hex = i % 2 === 0 ? 0xefe5d1 : 0x9e4a36;
        pushColoredBox(acc, ax0 + i * sw, ax0 + (i + 1) * sw, 2.72, 2.86, az0, az1, hex, hex);
      }
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_kilims_banners', buildColoredGeometry(acc), mat, true, true);
  }

  // === 8. Kasa/Kum Torbası İnce Detayları, Testiler & Kervansaray Fenerleri (desert_decor_crates_sandbags_details) ===
  {
    const acc = createColorAcc();

    // Duvar köşelerine yaslı küçük kırık testi / sepet aksesuarları (<= 0.45 m, yolu daraltmaz)
    const amphoras: readonly [number, number][] = [
      [-15.6, -6.2], [-15.6, 6.2],
      [-35.0, -15.4], [-35.0, 15.4],
      [19.5, -9.8], [19.5, 9.8],
      [25.5, -15.8], [25.5, 15.8],
      [-14.4, -42.7], [14.4, 42.7],
    ];
    for (const [ax, az] of amphoras) {
      pushColoredBox(acc, ax - 0.2, ax + 0.2, 0.0, 0.42, az - 0.2, az + 0.2, 0xba7852, 0x9e5e3c);
      pushColoredBox(acc, ax - 0.12, ax + 0.12, 0.42, 0.56, az - 0.12, az + 0.12, 0xc78862, 0x8f5233);
    }

    // Merkez sandık üstü bağlama çıtaları & kum torbası boğum şeritleri
    const crateTops: readonly [number, number, number, number, number][] = [
      [-25.4, -23.6, 1.35, -0.9, 0.9],
      [26.2, 27.8, 1.35, -0.8, 0.8],
      [-8.4, -6.8, 1.35, -13.6, -12.2],
      [6.8, 8.4, 1.35, 12.2, 13.6],
    ];
    for (const [x0, x1, y, z0, z1] of crateTops) {
      pushColoredBox(acc, x0 + 0.1, x1 - 0.1, y, y + 0.05, z0 + 0.1, z0 + 0.26, 0x6e4b2d, 0x543720);
      pushColoredBox(acc, x0 + 0.1, x1 - 0.1, y, y + 0.05, z1 - 0.26, z1 - 0.1, 0x6e4b2d, 0x543720);
    }

    // Kervansaray içi 4 asılı pirinç fener çerçevesi (#B88B44 + sıcak ışık camı #F6C86E)
    const lanterns: readonly [number, number][] = [
      [24.2, -5.0], [29.8, -5.0],
      [24.2, 5.0], [29.8, 5.0],
    ];
    for (const [lx, lz] of lanterns) {
      pushColoredBox(acc, lx - 0.04, lx + 0.04, 3.45, 4.2, lz - 0.04, lz + 0.04, 0x4a3b2c, 0x4a3b2c);
      pushColoredBox(acc, lx - 0.18, lx + 0.18, 3.32, 3.46, lz - 0.18, lz + 0.18, 0xb88b44, 0x916b2e);
      pushColoredBox(acc, lx - 0.14, lx + 0.14, 3.04, 3.32, lz - 0.14, lz + 0.14, 0xf6c86e, 0xf6c86e);
      pushColoredBox(acc, lx - 0.18, lx + 0.18, 2.94, 3.04, lz - 0.18, lz + 0.18, 0xb88b44, 0x916b2e);
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_crates_sandbags_details', buildColoredGeometry(acc), mat, true, true);
  }

  // === 9. 8 Bloklu-Stilize Çöl Hurma Palmiyesi (desert_decor_palms) ===
  {
    const acc = createColorAcc();

    const addDesertPalm = (px: number, pz: number, height: number, leanX: number, leanZ: number): void => {
      const segs = 7;
      const segH = height / segs;
      let cx = px;
      let cz = pz;
      for (let i = 0; i < segs; i += 1) {
        const t = i / (segs - 1);
        const r = 0.34 - t * 0.1;
        const y0 = i * segH;
        const y1 = y0 + segH + 0.04;
        cx = px + leanX * t * t;
        cz = pz + leanZ * t * t;
        const hex = i % 2 === 0 ? 0x7d5c3e : 0x64472e;
        pushColoredBox(acc, cx - r, cx + r, y0, y1, cz - r, cz + r, 0x8a6747, hex);
      }
      // Tepe taç göbeği
      const topY = height;
      pushColoredBox(acc, cx - 0.42, cx + 0.42, topY - 0.25, topY + 0.35, cz - 0.42, cz + 0.42, 0x4a6932, 0x5e8040);

      // 8 kademeli yelpaze palmiye yaprağı
      const dirs: readonly [number, number][] = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [0.72, 0.72], [-0.72, 0.72], [0.72, -0.72], [-0.72, -0.72],
      ];
      for (let d = 0; d < dirs.length; d += 1) {
        const [dx, dz] = dirs[d];
        const frondHex = d % 3 === 0 ? 0x769a50 : d % 2 === 0 ? 0x5e8040 : 0x4a6932;
        // İç yükselen segment
        const m1x = cx + dx * 0.95;
        const m1z = cz + dz * 0.95;
        pushColoredBox(acc, m1x - 0.48, m1x + 0.48, topY + 0.18, topY + 0.42, m1z - 0.48, m1z + 0.48, frondHex, 0x4a6932);
        // Orta geniş segment
        const m2x = cx + dx * 1.85;
        const m2z = cz + dz * 1.85;
        pushColoredBox(acc, m2x - 0.42, m2x + 0.42, topY - 0.05, topY + 0.24, m2z - 0.42, m2z + 0.42, frondHex, 0x4a6932);
        // Dış aşağı sarkan uç
        const m3x = cx + dx * 2.55;
        const m3z = cz + dz * 2.55;
        pushColoredBox(acc, m3x - 0.28, m3x + 0.28, topY - 0.55, topY - 0.08, m3z - 0.28, m3z + 0.28, 0x4a6932, 0x3d5828);
      }
    };

    // 4 dış köşe avlusu palmiyesi + 4 üs avlu köşesi palmiyesi (DESERT_MAP_SPEC.md §8 — 0 çakışma)
    const palms: readonly [number, number, number, number, number][] = [
      [-45.0, -36.0, 8.6, 0.5, 0.3],
      [45.0, -36.0, 8.4, -0.5, 0.3],
      [-45.0, 36.0, 8.6, 0.5, -0.3],
      [45.0, 36.0, 8.4, -0.5, -0.3],
      [-37.2, -45.5, 7.6, 0.35, 0.35],
      [37.2, -45.5, 7.6, -0.35, 0.35],
      [-37.2, 45.5, 7.6, 0.35, -0.35],
      [37.2, 45.5, 7.6, -0.35, -0.35],
    ];
    for (const [px, pz, ph, lx, lz] of palms) {
      addDesertPalm(px, pz, ph, lx, lz);
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('desert_decor_palms', buildColoredGeometry(acc), mat, true, true);
  }

  // === 10. Zemin Taş Yol Kenarları, Gelecek Bomba A/B Mozaikleri & CTF Madalyonları (desert_decor_ground_paths) ===
  {
    const acc = createColorAcc();
    const yMark = 0.014;

    // A↔Mid↔B ana merkez taş yürüyüş yolu bordürleri (#BFA988)
    pushColoredFlatY(acc, -22.0, 22.0, yMark, -2.2, -1.75, 0xbfa988);
    pushColoredFlatY(acc, -22.0, 22.0, yMark, 1.75, 2.2, 0xbfa988);
    // Mid kuzey-güney meydan taş yolu bordürleri
    pushColoredFlatY(acc, -2.2, -1.8, yMark, -36.0, -14.0, 0xbfa988);
    pushColoredFlatY(acc, 1.8, 2.2, yMark, -36.0, -14.0, 0xbfa988);
    pushColoredFlatY(acc, -2.2, -1.8, yMark, 14.0, 36.0, 0xbfa988);
    pushColoredFlatY(acc, 1.8, 2.2, yMark, 14.0, 36.0, 0xbfa988);
    // Mid meydan kare taş çerçevesi
    pushColoredFlatY(acc, -5.8, 5.8, yMark, -6.8, -6.35, 0xbfa988);
    pushColoredFlatY(acc, -5.8, 5.8, yMark, 6.35, 6.8, 0xbfa988);

    // Gelecek Bomba A (-24.5, 0) & Bomba B (+27.0, 0) sekizgen/kare taş mozaik çerçeveleri
    const addSiteMosaic = (cx: number, cz: number, radius: number, accentHex: number): void => {
      const r = radius;
      const t = 0.32;
      pushColoredFlatY(acc, cx - r, cx + r, yMark, cz - r, cz - r + t, 0xbfa988);
      pushColoredFlatY(acc, cx - r, cx + r, yMark, cz + r - t, cz + r, 0xbfa988);
      pushColoredFlatY(acc, cx - r, cx - r + t, yMark, cz - r, cz + r, 0xbfa988);
      pushColoredFlatY(acc, cx + r - t, cx + r, yMark, cz - r, cz + r, 0xbfa988);
      // İç ince hedef vurgusu
      const ir = r * 0.68;
      pushColoredFlatY(acc, cx - ir, cx + ir, yMark + 0.002, cz - ir, cz - ir + 0.16, accentHex);
      pushColoredFlatY(acc, cx - ir, cx + ir, yMark + 0.002, cz + ir - 0.16, cz + ir, accentHex);
      pushColoredFlatY(acc, cx - ir, cx - ir + 0.16, yMark + 0.002, cz - ir, cz + ir, accentHex);
      pushColoredFlatY(acc, cx + ir - 0.16, cx + ir, yMark + 0.002, cz - ir, cz + ir, accentHex);
    };
    addSiteMosaic(-24.5, 0.0, 4.2, 0xc9973e);
    addSiteMosaic(27.0, 0.0, 3.8, 0xc9973e);

    // Kuzey/Güney gelecek CTF Bayrak kaidesi taş madalyonları (0, ±46.5)
    addSiteMosaic(0.0, -46.5, 2.0, 0xb83832);
    addSiteMosaic(0.0, 46.5, 2.0, 0x2b62c4);

    // 3 üs çıkış eşiği takım taş şeritleri
    const exits: readonly [number, number][] = [
      [-31.0, -26.6],
      [-2.4, 2.4],
      [26.6, 31.0],
    ];
    for (const [ex0, ex1] of exits) {
      pushColoredFlatY(acc, ex0, ex1, yMark + 0.002, -38.1, -37.55, 0xb83832);
      pushColoredFlatY(acc, ex0, ex1, yMark + 0.002, 37.55, 38.1, 0x2b62c4);
    }

    const markMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    pushMesh('desert_decor_ground_paths', buildColoredGeometry(acc), markMat, false, true);
  }
}

function pushColoredBeam(
  acc: ColorGeometryAccumulator,
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  halfThickness: number,
  hex: number,
  capHex: number = hex
): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const ux = dx / len;
  const uy = dy / len;
  const uz = dz / len;

  // Kirişe dik iki birim eksen (v ve w)
  let refX = 0;
  let refY = 1;
  let refZ = 0;
  if (Math.abs(uy) > 0.92) {
    refX = 1;
    refY = 0;
    refZ = 0;
  }
  // v = normalize(u x ref)
  let vx = uy * refZ - uz * refY;
  let vy = uz * refX - ux * refZ;
  let vz = ux * refY - uy * refX;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  vx /= vLen;
  vy /= vLen;
  vz /= vLen;
  // w = u x v
  const wx = uy * vz - uz * vy;
  const wy = uz * vx - ux * vz;
  const wz = ux * vy - uy * vx;

  const h = halfThickness;
  const pt = (
    base: readonly [number, number, number],
    sv: number,
    sw: number
  ): [number, number, number] => [
    base[0] + (vx * sv + wx * sw) * h,
    base[1] + (vy * sv + wy * sw) * h,
    base[2] + (vz * sv + wz * sw) * h,
  ];

  const a00 = pt(a, -1, -1);
  const a10 = pt(a, 1, -1);
  const a11 = pt(a, 1, 1);
  const a01 = pt(a, -1, 1);
  const b00 = pt(b, -1, -1);
  const b10 = pt(b, 1, -1);
  const b11 = pt(b, 1, 1);
  const b01 = pt(b, -1, 1);

  pushColoredQuad(acc, a00, a10, b10, b00, [-wx, -wy, -wz], hex);
  pushColoredQuad(acc, a10, a11, b11, b10, [vx, vy, vz], hex);
  pushColoredQuad(acc, a11, a01, b01, b11, [wx, wy, wz], hex);
  pushColoredQuad(acc, a01, a00, b00, b01, [-vx, -vy, -vz], hex);
  pushColoredQuad(acc, a01, a11, a10, a00, [-ux, -uy, -uz], capHex);
  pushColoredQuad(acc, b00, b10, b11, b01, [ux, uy, uz], capHex);
}

function pushColoredOctaBeacon(
  acc: ColorGeometryAccumulator,
  cx: number,
  cy: number,
  cz: number,
  r: number,
  hex: number
): void {
  const top: [number, number, number] = [cx, cy + r, cz];
  const bot: [number, number, number] = [cx, cy - r, cz];
  const pxp: [number, number, number] = [cx + r, cy, cz];
  const pxn: [number, number, number] = [cx - r, cy, cz];
  const pzp: [number, number, number] = [cx, cy, cz + r];
  const pzn: [number, number, number] = [cx, cy, cz - r];

  const inv = 1 / Math.sqrt(3);
  pushColoredTri(acc, pzp, pxp, top, [inv, inv, inv], hex);
  pushColoredTri(acc, pxp, pzn, top, [inv, inv, -inv], hex);
  pushColoredTri(acc, pzn, pxn, top, [-inv, inv, -inv], hex);
  pushColoredTri(acc, pxn, pzp, top, [-inv, inv, inv], hex);

  pushColoredTri(acc, pxp, pzp, bot, [inv, -inv, inv], hex);
  pushColoredTri(acc, pzn, pxp, bot, [inv, -inv, -inv], hex);
  pushColoredTri(acc, pxn, pzn, bot, [-inv, -inv, -inv], hex);
  pushColoredTri(acc, pzp, pxn, bot, [-inv, -inv, inv], hex);
}

function pushColoredSlopedStripY(
  acc: ColorGeometryAccumulator,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  halfW: number,
  y: number,
  hex: number
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return;
  const nx = (-dz / len) * halfW;
  const nz = (dx / len) * halfW;
  pushColoredQuad(
    acc,
    [x0 - nx, y, z0 - nz],
    [x0 + nx, y, z0 + nz],
    [x1 + nx, y, z1 + nz],
    [x1 - nx, y, z1 - nz],
    [0, 1, 0],
    hex
  );
}

function pushColoredRidgePeak(
  acc: ColorGeometryAccumulator,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  height: number,
  baseY: number,
  sidesHex: readonly [number, number, number, number],
  capHex?: number
): void {
  const p0: [number, number, number] = [cx - rx, baseY, cz + rz];
  const p1: [number, number, number] = [cx + rx, baseY, cz + rz];
  const p2: [number, number, number] = [cx + rx, baseY, cz - rz];
  const p3: [number, number, number] = [cx - rx, baseY, cz - rz];
  const apex: [number, number, number] = [cx, baseY + height, cz];

  const computeTriNormal = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ): [number, number, number] => {
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const acx = c[0] - a[0];
    const acy = c[1] - a[1];
    const acz = c[2] - a[2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };

  pushColoredTri(acc, p0, p1, apex, computeTriNormal(p0, p1, apex), sidesHex[0]);
  pushColoredTri(acc, p1, p2, apex, computeTriNormal(p1, p2, apex), sidesHex[1]);
  pushColoredTri(acc, p2, p3, apex, computeTriNormal(p2, p3, apex), sidesHex[2]);
  pushColoredTri(acc, p3, p0, apex, computeTriNormal(p3, p0, apex), sidesHex[3]);

  if (capHex !== undefined) {
    const capR = Math.min(rx, rz) * 0.34;
    const capY = baseY + height * 0.72;
    pushColoredBox(
      acc,
      cx - capR,
      cx + capR,
      capY,
      baseY + height + 0.15,
      cz - capR,
      cz + capR,
      capHex,
      capHex
    );
  }
}

/**
 * SNOW_BASE_SPEC_V1_6_0.md §4.1 — KARLI ASKERİ ÜS (`snow_base`) 3D Dekor Katmanı (10 statik mesh → toplam 24 <= 26 draw call):
 * 1. snow_decor_sky_dome           (r=115 SphereGeometry, BackSide, depthTest/depthWrite=false, renderOrder=-1000)
 * 2. snow_decor_outer_terrain      (harita dışı arktik kar tepeleri + Doğu/KD dik bazalt kaya uçurumu & kar çıkıntıları)
 * 3. snow_decor_radar_tower        (KB Radar Kulesi: 3 kat X-kafes + Y=10.5 gözlem balkonu + dev kavisli parabolik çanak + anten)
 * 4. snow_decor_bridge_truss       (Orta Warren Truss köprü kafesleri + üst çapraz + gözetleme kulesi piramidal çatı + merdiven korkulukları)
 * 5. snow_decor_bunker_buttresses  (Sığınak dış duvar payandaları, kapı söveleri, çatı havalandırmaları, duvar üstü kar şeritleri)
 * 6. snow_decor_barbed_wire        (Üs ve helipad duvar üstü eğimli direkler + 3 yatay dikenli tel hattı)
 * 7. snow_decor_roads_ground       (Kardan temizlenmiş asfalt yol ağı, Kırmızı/Mavi üs taktik çizgileri, hendek drenaj tabanı)
 * 8. snow_decor_helipad            (GB Helipad 11.2×11.2 asfalt ped, r=4.6 beyaz-gri dış çember, keskin H harfi, 4 köşe fener tabanı)
 * 9. snow_decor_emissive_lights    (Radar/kule kırmızı ikaz ışıkları, üs/sığınak/helipad sıcak amber duvar lambaları — 0 PointLight)
 * 10. snow_decor_light_halos       (Yarı-şeffaf AdditiveBlending sıcak amber / kırmızı / mavi ışık haleleri)
 */
function buildSnowBaseDecor(
  group: THREE.Group,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  visualStyle: VisualStyle
): void {
  const isStylized = visualStyle === 'stylized';
  const pushMesh = (
    name: string,
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    castShadow: boolean,
    receiveShadow: boolean
  ): THREE.Mesh => {
    const mesh = finalizeStaticMesh(
      name,
      geom,
      mat,
      isStylized && castShadow,
      isStylized && receiveShadow
    );
    group.add(mesh);
    geometries.push(geom);
    materials.push(mat);
    return mesh;
  };

  // === 1. Arktik Gökyüzü Kubbesi (snow_decor_sky_dome, r = 115) ===
  {
    const skyGeom = new THREE.SphereGeometry(115, 24, 14);
    const posAttr = skyGeom.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;
    const colors = new Float32Array(count * 3);
    const cZenith = new THREE.Color(0x6e85a1);
    const cMid = new THREE.Color(0x94a9c2);
    const cHorizon = new THREE.Color(0xbccbde);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const ny = Math.max(0, Math.min(1, posAttr.getY(i) / 115));
      if (ny < 0.42) {
        tmp.lerpColors(cHorizon, cMid, ny / 0.42);
      } else {
        tmp.lerpColors(cMid, cZenith, (ny - 0.42) / 0.58);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    skyGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    const skyMesh = pushMesh('snow_decor_sky_dome', skyGeom, skyMat, false, false);
    skyMesh.renderOrder = -1000;
  }

  // === 2. Harita Dışı Arktik Kar Tepeleri + Doğu/KD Dik Bazalt Kaya Uçurumu (snow_decor_outer_terrain) ===
  {
    const acc = createColorAcc();

    // Geniş dış arktik kar eteği (harita sınırlarının dışında)
    const skirtY = -0.14;
    pushColoredFlatY(acc, -120, 120, skirtY, -120, -58.5, 0xd4e0ee);
    pushColoredFlatY(acc, -120, 120, skirtY, 58.5, 120, 0xd4e0ee);
    pushColoredFlatY(acc, -120, -48.5, skirtY, -58.5, 58.5, 0xd4e0ee);
    pushColoredFlatY(acc, 48.5, 120, skirtY, -58.5, 58.5, 0xd4e0ee);

    // Kuzey, Batı ve Güney düşük-poligon arktik kar tepeleri (Y: 0..14 m)
    const snowRidges: readonly [number, number, number, number, number][] = [
      // Kuzey hattı
      [-58, -78, 22, 18, 12.0],
      [-26, -82, 24, 20, 13.5],
      [6, -84, 26, 20, 14.0],
      [38, -80, 22, 18, 12.5],
      [-42, -66, 12, 8, 5.2],
      [28, -67, 13, 8, 5.6],
      // Batı hattı
      [-74, -46, 20, 22, 11.5],
      [-78, -14, 22, 24, 13.0],
      [-76, 20, 21, 22, 12.0],
      [-72, 52, 20, 22, 11.0],
      [-58, -22, 10, 12, 4.6],
      [-57, 10, 9, 13, 4.2],
      [-56, 38, 10, 12, 5.0],
      // Güney hattı
      [-44, 80, 24, 20, 12.5],
      [-12, 84, 26, 20, 13.8],
      [22, 82, 24, 20, 13.0],
      [54, 78, 22, 18, 11.5],
      [-28, 66, 12, 8, 4.8],
      [24, 67, 13, 8, 5.2],
    ];
    for (const [cx, cz, rx, rz, h] of snowRidges) {
      pushColoredRidgePeak(acc, cx, cz, rx, rz, h, -0.2, [
        0xe2ebf5,
        0xcfdceb,
        0xb9c9dc,
        0xd6e2f0,
      ]);
    }

    // Batı/Kuzeybatı ve Güney kar dışı kaya çıkıntıları (ref-snow-base.png kenar kayaları)
    const accentRocks: readonly [number, number, number, number, number][] = [
      [-54.5, -34.0, 3.6, 2.8, 3.0],
      [-55.5, 42.0, 4.2, 3.4, 3.2],
      [-35.0, 62.5, 4.4, 3.0, 2.8],
      [34.0, 62.0, 4.8, 3.2, 3.1],
    ];
    for (const [rx, rz, sx, sz, h] of accentRocks) {
      pushColoredRidgePeak(
        acc,
        rx,
        rz,
        sx,
        sz,
        h,
        -0.15,
        [0x465363, 0x323d4b, 0x26303c, 0x3b4858]
      );
    }

    // Doğu / Kuzeydoğu koyu bazalt kaya uçurumu ve arka karlı dağ sırtı (ref-snow-base.png sağ üst)
    const cliffBasaltCrags: readonly [number, number, number, number, number][] = [
      [53.5, -52, 6.5, 8.5, 6.8],
      [54.5, -37, 7.2, 10.0, 8.4],
      [53.8, -20, 6.8, 10.5, 9.2],
      [54.8, -3, 7.5, 11.0, 9.8],
      [54.0, 15, 7.0, 10.5, 8.8],
      [53.5, 33, 6.8, 10.0, 7.6],
      [53.0, 49, 6.2, 8.5, 6.4],
    ];
    for (const [cx, cz, rx, rz, h] of cliffBasaltCrags) {
      pushColoredRidgePeak(
        acc,
        cx,
        cz,
        rx,
        rz,
        h,
        -0.2,
        [0x465364, 0x323d4a, 0x252e3a, 0x3c4959]
      );
    }
    // Arka Doğu kar kaplı yüksek dağ sırtları (koyu bazalt uçurumun gerisinde karlı tepeler)
    const eastSnowBackRidges: readonly [number, number, number, number, number][] = [
      [72, -52, 20, 22, 13.5],
      [76, -24, 24, 25, 16.0],
      [78, 6, 25, 26, 15.2],
      [74, 36, 22, 24, 13.8],
      [68, 62, 18, 20, 11.5],
    ];
    for (const [cx, cz, rx, rz, h] of eastSnowBackRidges) {
      pushColoredRidgePeak(acc, cx, cz, rx, rz, h, -0.2, [
        0xdfe9f4,
        0xcad8e8,
        0xb4c5d8,
        0xd3e0ee,
      ]);
    }

    const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('snow_decor_outer_terrain', buildColoredGeometry(acc), terrainMat, false, false);
  }

  // === 3. Kuzeybatı Radar Kulesi (X = -29.0, Z = -22.0) (snow_decor_radar_tower) ===
  {
    const acc = createColorAcc();
    const rcx = -29.0;
    const rcz = -22.0;
    const xL = -32.4;
    const xR = -25.6;
    const zN = -25.4;
    const zS = -18.6;
    const steelDark = 0x343f4d;
    const steelMid = 0x435060;
    const steelLite = 0x566578;

    // 3 katmanlı diyagonal X-çapraz kafes kirişleri (Y: 0.5 -> 10.5 m)
    const tiers: readonly [number, number][] = [
      [0.5, 3.8],
      [3.8, 7.1],
      [7.1, 10.4],
    ];
    for (const [y0, y1] of tiers) {
      // Yatay çevre kirişleri
      pushColoredBeam(acc, [xL, y1, zN], [xR, y1, zN], 0.14, steelDark);
      pushColoredBeam(acc, [xL, y1, zS], [xR, y1, zS], 0.14, steelDark);
      pushColoredBeam(acc, [xL, y1, zN], [xL, y1, zS], 0.14, steelDark);
      pushColoredBeam(acc, [xR, y1, zN], [xR, y1, zS], 0.14, steelDark);
      // 4 yüzde X-çapraz diyagonal kafes
      pushColoredBeam(acc, [xL, y0, zN], [xR, y1, zN], 0.11, steelDark);
      pushColoredBeam(acc, [xR, y0, zN], [xL, y1, zN], 0.11, steelDark);
      pushColoredBeam(acc, [xL, y0, zS], [xR, y1, zS], 0.11, steelDark);
      pushColoredBeam(acc, [xR, y0, zS], [xL, y1, zS], 0.11, steelDark);
      pushColoredBeam(acc, [xL, y0, zN], [xL, y1, zS], 0.11, steelDark);
      pushColoredBeam(acc, [xL, y0, zS], [xL, y1, zN], 0.11, steelDark);
      pushColoredBeam(acc, [xR, y0, zN], [xR, y1, zS], 0.11, steelDark);
      pushColoredBeam(acc, [xR, y0, zS], [xR, y1, zN], 0.11, steelDark);
    }

    // Y = 10.5 m gözlem balkonu (8.4 × 8.4 m) + çevre korkulukları
    const bHalf = 4.2;
    pushColoredBox(
      acc,
      rcx - bHalf,
      rcx + bHalf,
      10.45,
      10.75,
      rcz - bHalf,
      rcz + bHalf,
      steelMid,
      steelDark
    );
    // Balkon korkuluk üst/orta çubukları ve köşe direkleri (Y: 10.75..11.65)
    for (const ry of [11.2, 11.62]) {
      pushColoredBeam(acc, [rcx - bHalf, ry, rcz - bHalf], [rcx + bHalf, ry, rcz - bHalf], 0.06, steelLite);
      pushColoredBeam(acc, [rcx - bHalf, ry, rcz + bHalf], [rcx + bHalf, ry, rcz + bHalf], 0.06, steelLite);
      pushColoredBeam(acc, [rcx - bHalf, ry, rcz - bHalf], [rcx - bHalf, ry, rcz + bHalf], 0.06, steelLite);
      pushColoredBeam(acc, [rcx + bHalf, ry, rcz - bHalf], [rcx + bHalf, ry, rcz + bHalf], 0.06, steelLite);
    }
    for (const sx of [-bHalf, 0, bHalf]) {
      for (const sz of [-bHalf, 0, bHalf]) {
        if (sx === 0 && sz === 0) continue;
        pushColoredBox(
          acc,
          rcx + sx - 0.08,
          rcx + sx + 0.08,
          10.75,
          11.68,
          rcz + sz - 0.08,
          rcz + sz + 0.08,
          steelLite,
          steelDark
        );
      }
    }

    // Döner kaide & çatal montaj kolu (Y: 10.75..13.8 m)
    pushColoredBox(acc, rcx - 1.5, rcx + 1.5, 10.75, 12.1, rcz - 1.5, rcz + 1.5, steelMid, steelDark);
    pushColoredBox(acc, rcx - 1.0, rcx + 1.0, 12.1, 13.6, rcz - 1.0, rcz + 1.0, steelLite, 0x303a46);

    // Dev kavisli parabolik radar çanağı (~9.5 m genişlik, ~5.2 m yükseklik, Güneydoğuya (+X,+Z) dönük)
    const yaw = Math.PI * 0.25; // +0.707 X, +0.707 Z yönüne bakar
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const dishCenterY = 15.6;
    const dishW = 9.5;
    const dishH = 5.2;
    const cols = 10;
    const rows = 5;

    const dishPoint = (u: number, v: number, backOffset = 0): [number, number, number] => {
      // u ∈ [-1, 1] yatay, v ∈ [-1, 1] dikey
      const localRight = u * (dishW * 0.5);
      const localUp = v * (dishH * 0.5);
      // Parabolik içbükey kavis (+fwd yönünde kenarlar öne kıvrılır)
      const curveFwd = (u * u * 1.45 + v * v * 0.55) - 0.55 - backOffset;
      return [
        rcx + rightX * localRight + fwdX * curveFwd,
        dishCenterY + localUp,
        rcz + rightZ * localRight + fwdZ * curveFwd,
      ];
    };

    for (let r = 0; r < rows; r += 1) {
      const v0 = -1 + (2 * r) / rows;
      const v1 = -1 + (2 * (r + 1)) / rows;
      for (let c = 0; c < cols; c += 1) {
        const u0 = -1 + (2 * c) / cols;
        const u1 = -1 + (2 * (c + 1)) / cols;
        const f00 = dishPoint(u0, v0, 0);
        const f10 = dishPoint(u1, v0, 0);
        const f11 = dishPoint(u1, v1, 0);
        const f01 = dishPoint(u0, v1, 0);
        const b00 = dishPoint(u0, v0, 0.28);
        const b10 = dishPoint(u1, v0, 0.28);
        const b11 = dishPoint(u1, v1, 0.28);
        const b01 = dishPoint(u0, v1, 0.28);

        const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const frontHex = isBorder ? 0x7a8898 : 0x667382;
        const backHex = 0x303a46;
        // Ön yüz (+fwd)
        pushColoredQuad(acc, f00, f10, f11, f01, [fwdX, 0.12, fwdZ], frontHex);
        // Arka yüz (-fwd)
        pushColoredQuad(acc, b10, b00, b01, b11, [-fwdX, -0.1, -fwdZ], backHex);
      }
    }

    // Çanak arka destek kafesi ve dikey/yatay kaburgalar
    const hubBack = dishPoint(0, 0, 1.35);
    for (const u of [-0.85, -0.4, 0.4, 0.85]) {
      pushColoredBeam(acc, hubBack, dishPoint(u, 0.8, 0.28), 0.13, 0x303a46);
      pushColoredBeam(acc, hubBack, dishPoint(u, -0.8, 0.28), 0.13, 0x303a46);
    }
    pushColoredBeam(acc, [rcx, 13.4, rcz], hubBack, 0.28, 0x303a46);

    // Ön alıcı (feed horn) üç ayaklı bom kolu
    const feedTip: [number, number, number] = [
      rcx + fwdX * 3.1,
      dishCenterY + 0.1,
      rcz + fwdZ * 3.1,
    ];
    pushColoredBeam(acc, dishPoint(-0.55, -0.55, 0), feedTip, 0.08, 0x3a4654);
    pushColoredBeam(acc, dishPoint(0.55, -0.55, 0), feedTip, 0.08, 0x3a4654);
    pushColoredBeam(acc, dishPoint(0, 0.65, 0), feedTip, 0.08, 0x3a4654);
    pushColoredBox(
      acc,
      feedTip[0] - 0.32,
      feedTip[0] + 0.32,
      feedTip[1] - 0.28,
      feedTip[1] + 0.28,
      feedTip[2] - 0.32,
      feedTip[2] + 0.32,
      0x566578,
      0x303a46
    );

    // Çanak üstü anten direği (Y: 18.2..20.4 m)
    pushColoredBox(acc, rcx - 0.1, rcx + 0.1, 18.1, 20.4, rcz - 0.1, rcz + 0.1, 0x5c6b7c, 0x384350);

    const radarMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('snow_decor_radar_tower', buildColoredGeometry(acc), radarMat, true, true);
  }

  // === 4. Orta Çelik Kafes Köprü (Warren Truss) + Gözetleme Piramit Çatısı & Korkuluklar (snow_decor_bridge_truss) ===
  {
    const acc = createColorAcc();
    const trussDark = 0x2e3743;
    const trussMid = 0x3e4a59;
    const trussHi = 0x526173;

    // Köprü iki yanında (X = ±3.8 m, Z: -3.6..+3.6, Y: 2.0..3.8 m) üçgen Warren truss kafesleri
    for (const bx of [-3.8, 3.8]) {
      // Üst ve alt yatay kirişler
      pushColoredBeam(acc, [bx, 3.8, -3.6], [bx, 3.8, 3.6], 0.14, trussDark, trussMid);
      pushColoredBeam(acc, [bx, 2.02, -3.6], [bx, 2.02, 3.6], 0.12, trussDark, trussMid);
      // 3 üçgen Warren diyagonal bölmesi (Z = -3.6 -> -1.2 -> +1.2 -> +3.6)
      const nodesZ = [-3.6, -2.4, -1.2, 0.0, 1.2, 2.4, 3.6];
      for (let i = 0; i < nodesZ.length - 1; i += 1) {
        const zA = nodesZ[i];
        const zB = nodesZ[i + 1];
        const yA = i % 2 === 0 ? 2.05 : 3.8;
        const yB = i % 2 === 0 ? 3.8 : 2.05;
        pushColoredBeam(acc, [bx, yA, zA], [bx, yB, zB], 0.11, trussMid, trussDark);
      }
      // Uç dikey kolonlar ve rampa yan eğimli destek payandaları
      pushColoredBeam(acc, [bx, 2.0, -3.6], [bx, 3.8, -3.6], 0.13, trussDark);
      pushColoredBeam(acc, [bx, 2.0, 3.6], [bx, 3.8, 3.6], 0.13, trussDark);
      pushColoredBeam(acc, [bx, 3.8, -3.6], [bx, 1.2, -5.2], 0.12, trussMid);
      pushColoredBeam(acc, [bx, 3.8, 3.6], [bx, 1.2, 5.2], 0.12, trussMid);
      pushColoredBeam(acc, [bx, 1.2, -5.2], [bx, 0.35, -7.2], 0.09, trussDark);
      pushColoredBeam(acc, [bx, 1.2, 5.2], [bx, 0.35, 7.2], 0.09, trussDark);
    }

    // Köprü üst giriş kemer çaprazları (Y = 3.8 m, Z = ±3.6 & Z = 0)
    for (const cz of [-3.6, 0.0, 3.6]) {
      pushColoredBeam(acc, [-3.8, 3.8, cz], [3.8, 3.8, cz], 0.13, trussDark);
      // Köşe çapraz köprü gussetleri
      pushColoredBeam(acc, [-3.8, 3.2, cz], [-3.0, 3.8, cz], 0.08, trussMid);
      pushColoredBeam(acc, [3.8, 3.2, cz], [3.0, 3.8, cz], 0.08, trussMid);
    }
    pushColoredBeam(acc, [-3.8, 3.8, -3.6], [3.8, 3.8, 0.0], 0.07, trussDark);
    pushColoredBeam(acc, [3.8, 3.8, -3.6], [-3.8, 3.8, 0.0], 0.07, trussDark);
    pushColoredBeam(acc, [-3.8, 3.8, 0.0], [3.8, 3.8, 3.6], 0.07, trussDark);
    pushColoredBeam(acc, [3.8, 3.8, 0.0], [-3.8, 3.8, 3.6], 0.07, trussDark);

    // Gözetleme Kulesi 4 yüzlü piramidal metal çatı (X: -22..-16, Z: 5.6..11.6, Y: 6.2..7.0 m) + tepe direği
    pushColoredRidgePeak(acc, -19.0, 8.6, 3.0, 3.0, 0.85, 6.2, [
      0x495666,
      0x3a4552,
      0x2f3945,
      0x404d5c,
    ]);
    pushColoredBox(acc, -19.08, -18.92, 7.0, 7.42, 8.52, 8.68, trussHi, trussDark);

    // Gözetleme Kulesi alt ayak çapraz destekleri (Y: 0.2..2.85)
    pushColoredBeam(acc, [-21.3, 0.3, 6.3], [-16.7, 2.8, 6.3], 0.07, trussDark);
    pushColoredBeam(acc, [-16.7, 0.3, 6.3], [-21.3, 2.8, 6.3], 0.07, trussDark);
    pushColoredBeam(acc, [-21.3, 0.3, 10.9], [-16.7, 2.8, 10.9], 0.07, trussDark);
    pushColoredBeam(acc, [-16.7, 0.3, 10.9], [-21.3, 2.8, 10.9], 0.07, trussDark);

    // Gözetleme Güney merdiveni & Karakol Kuzey merdiveni eğimli çelik korkulukları
    for (const sx of [-16.36, -13.84]) {
      pushColoredBeam(acc, [sx, 1.15, 17.2], [sx, 4.02, 10.0], 0.06, trussHi);
      pushColoredBeam(acc, [sx, 0.65, 17.2], [sx, 3.55, 10.0], 0.045, trussDark);
    }
    for (const sx of [-20.36, -17.84]) {
      pushColoredBeam(acc, [sx, 1.15, -20.0], [sx, 4.02, -12.8], 0.06, trussHi);
      pushColoredBeam(acc, [sx, 0.65, -20.0], [sx, 3.55, -12.8], 0.045, trussDark);
    }

    const trussMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('snow_decor_bridge_truss', buildColoredGeometry(acc), trussMat, true, true);
  }

  // === 5. Sığınak Dış Duvar Payandaları, Kapı Söveleri & Duvar Üstü Kar Şeritleri (snow_decor_bunker_buttresses) ===
  {
    const acc = createColorAcc();
    const buttressTop = 0x74808d;
    const buttressSide = 0x5b6470;
    const frameDark = 0x3b444f;
    const snowCap = 0xdbe5f0;

    // Sığınak Batı dış duvar payandaları (X = 13.4..14.0, kapı açıklıklarından uzak)
    const westButtressZ = [-25.0, -18.8, -13.2, -5.0, 0.0, 5.0, 13.2, 18.8, 25.0];
    for (const bz of westButtressZ) {
      pushColoredBox(acc, 13.4, 14.0, 0.0, 2.2, bz - 0.45, bz + 0.45, buttressTop, buttressSide);
      pushColoredBox(acc, 13.62, 14.0, 2.2, 3.85, bz - 0.38, bz + 0.38, buttressTop, buttressSide);
    }
    // Sığınak Kuzey & Güney dış duvar payandaları (kapı X=20..25 dışındaki duvarlarda)
    const nsButtressX = [16.5, 27.5, 34.0, 40.5];
    for (const bx of nsButtressX) {
      // Kuzey (Z = -28.6..-28.0)
      pushColoredBox(acc, bx - 0.45, bx + 0.45, 0.0, 2.2, -28.6, -28.0, buttressTop, buttressSide);
      pushColoredBox(acc, bx - 0.38, bx + 0.38, 2.2, 3.85, -28.38, -28.0, buttressTop, buttressSide);
      // Güney (Z = +28.0..+28.6)
      pushColoredBox(acc, bx - 0.45, bx + 0.45, 0.0, 2.2, 28.0, 28.6, buttressTop, buttressSide);
      pushColoredBox(acc, bx - 0.38, bx + 0.38, 2.2, 3.85, 28.0, 28.38, buttressTop, buttressSide);
    }

    // Sığınak 4 zırhlı kapı üst lento & çelik söve çerçeveleri
    const addDoorFrameZ = (x0: number, x1: number, zFace: number): void => {
      pushColoredBox(acc, x0 - 0.25, x1 + 0.25, 3.22, 3.44, zFace - 0.16, zFace + 0.16, frameDark, frameDark);
      pushColoredBox(acc, x0 - 0.2, x0 + 0.08, 0.04, 3.22, zFace - 0.14, zFace + 0.14, frameDark, frameDark);
      pushColoredBox(acc, x1 - 0.08, x1 + 0.2, 0.04, 3.22, zFace - 0.14, zFace + 0.14, frameDark, frameDark);
    };
    addDoorFrameZ(20.0, 25.0, -28.0);
    addDoorFrameZ(20.0, 25.0, 28.0);
    const addDoorFrameX = (z0: number, z1: number, xFace: number): void => {
      pushColoredBox(acc, xFace - 0.16, xFace + 0.16, 3.22, 3.44, z0 - 0.25, z1 + 0.25, frameDark, frameDark);
      pushColoredBox(acc, xFace - 0.14, xFace + 0.14, 0.04, 3.22, z0 - 0.2, z0 + 0.08, frameDark, frameDark);
      pushColoredBox(acc, xFace - 0.14, xFace + 0.14, 0.04, 3.22, z1 - 0.08, z1 + 0.2, frameDark, frameDark);
    };
    addDoorFrameX(-11.4, -7.4, 14.0);
    addDoorFrameX(7.4, 11.4, 14.0);

    // Sığınak tavan kirişleri üstünde ince kar birikimi ve havalandırma menfez kutuları (Y = 5.0..5.45)
    pushColoredBox(acc, 14.2, 42.8, 5.0, 5.14, -27.8, -23.2, snowCap, 0xc3d0df);
    pushColoredBox(acc, 14.2, 42.8, 5.0, 5.14, 23.2, 27.8, snowCap, 0xc3d0df);
    pushColoredBox(acc, 37.8, 42.8, 5.0, 5.14, -22.8, 22.8, snowCap, 0xc3d0df);
    pushColoredBox(acc, 14.4, 37.4, 5.0, 5.12, -2.2, 2.2, snowCap, 0xc3d0df);
    for (const [vx, vz] of [[39.8, -16.0], [39.8, 0.0], [39.8, 16.0], [22.0, -25.4], [22.0, 25.4]] as const) {
      pushColoredBox(acc, vx - 0.9, vx + 0.9, 5.14, 5.62, vz - 0.9, vz + 0.9, 0x525d6b, 0x3a434e);
    }

    const buttressMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('snow_decor_bunker_buttresses', buildColoredGeometry(acc), buttressMat, true, true);
  }

  // === 6. Üs & Helipad Duvar Üstü Dikenli Tel Çerçeveleri (snow_decor_barbed_wire) ===
  {
    const acc = createColorAcc();
    const wireHex = 0x4b5563;
    const postHex = 0x39424e;

    const addFenceRun = (
      x0: number,
      z0: number,
      x1: number,
      z1: number,
      yBase: number,
      tiltX: number,
      tiltZ: number
    ): void => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const count = Math.max(2, Math.floor(len / 3.2) + 1);
      for (let i = 0; i < count; i += 1) {
        const t = i / (count - 1);
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        pushColoredBeam(
          acc,
          [px, yBase, pz],
          [px + tiltX * 0.24, yBase + 0.78, pz + tiltZ * 0.24],
          0.032,
          postHex
        );
      }
      // 3 yatay dikenli tel çizgisi
      for (const h of [0.26, 0.52, 0.76]) {
        const f = h / 0.78;
        pushColoredBeam(
          acc,
          [x0 + tiltX * 0.24 * f, yBase + h, z0 + tiltZ * 0.24 * f],
          [x1 + tiltX * 0.24 * f, yBase + h, z1 + tiltZ * 0.24 * f],
          0.018,
          wireHex
        );
      }
    };

    // Kırmızı Üs duvarları (Y = 3.6..4.4 m)
    addFenceRun(-13.8, -54.5, 13.8, -54.5, 3.6, 0, -1);
    addFenceRun(-13.5, -54.0, -13.5, -37.0, 3.6, -1, 0);
    addFenceRun(13.5, -54.0, 13.5, -37.0, 3.6, 1, 0);
    addFenceRun(-13.8, -36.5, -9.8, -36.5, 3.6, 0, 1);
    addFenceRun(-5.0, -36.5, 5.0, -36.5, 3.6, 0, 1);
    addFenceRun(9.8, -36.5, 13.8, -36.5, 3.6, 0, 1);

    // Mavi Üs duvarları (Y = 3.6..4.4 m)
    addFenceRun(-13.8, 54.5, 13.8, 54.5, 3.6, 0, 1);
    addFenceRun(-13.5, 37.0, -13.5, 54.0, 3.6, -1, 0);
    addFenceRun(13.5, 37.0, 13.5, 54.0, 3.6, 1, 0);
    addFenceRun(-13.8, 36.5, -9.8, 36.5, 3.6, 0, -1);
    addFenceRun(-5.0, 36.5, 5.0, 36.5, 3.6, 0, -1);
    addFenceRun(9.8, 36.5, 13.8, 36.5, 3.6, 0, -1);

    // Helipad ve Radar batı çevre duvarları (Y = 3.0..3.8 m)
    addFenceRun(-47.2, -30.5, -35.2, -30.5, 3.0, 0, -1);
    addFenceRun(-47.2, 35.5, -25.2, 35.5, 3.0, 0, 1);
    addFenceRun(-24.5, 24.2, -24.5, 35.2, 3.0, 1, 0);
    addFenceRun(-24.5, 13.2, -24.5, 17.8, 3.0, 1, 0);

    const wireMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    pushMesh('snow_decor_barbed_wire', buildColoredGeometry(acc), wireMat, false, true);
  }

  // === 7. Kardan Temizlenmiş Asfalt Yol Ağı, Üs Avlu Çizgileri & Hendek Tabanı (snow_decor_roads_ground) ===
  {
    const acc = createColorAcc();
    const yRoad = 0.032;
    const yLine = 0.068;
    const roadHex = 0x3b434e;
    const yardHex = 0x38404b;
    let roadLayerIdx = 0;

    const addRoadSegment = (
      x0: number,
      z0: number,
      x1: number,
      z1: number,
      width: number
    ): void => {
      // Her kesişen yol şeridine milimetrik katman ofseti vererek uzak kamerada Z-fighting sıfırlanır
      const segY = yRoad + roadLayerIdx * 0.0022;
      roadLayerIdx += 1;
      pushColoredSlopedStripY(acc, x0, z0, x1, z1, width * 0.5, segY, roadHex);
    };

    // Kırmızı Üs & Mavi Üs asfalt avluları
    pushColoredFlatY(acc, -13.0, 13.0, yRoad, -54.0, -37.0, yardHex);
    pushColoredFlatY(acc, -13.0, 13.0, yRoad, 37.0, 54.0, yardHex);

    // Kırmızı ve Mavi Üs taktik zemin kare hatları ve taralı yasak alan şeritleri
    const addBaseMarkings = (signZ: -1 | 1, teamHex: number): void => {
      const zMid = signZ * 45.5;
      const zNear = signZ * 38.2;
      const zFar = signZ * 52.8;
      // Orta taktik kare
      pushColoredFlatY(acc, -5.4, 5.4, yLine, zMid - 4.0, zMid - 3.72, teamHex);
      pushColoredFlatY(acc, -5.4, 5.4, yLine, zMid + 3.72, zMid + 4.0, teamHex);
      pushColoredFlatY(acc, -5.4, -5.12, yLine, zMid - 4.0, zMid + 4.0, teamHex);
      pushColoredFlatY(acc, 5.12, 5.4, yLine, zMid - 4.0, zMid + 4.0, teamHex);
      // Yan park/toplanma çerçeveleri
      for (const sx of [-9.4, 9.4]) {
        pushColoredFlatY(acc, sx - 2.2, sx + 2.2, yLine, zMid - 2.6, zMid - 2.38, 0x8d9aa8);
        pushColoredFlatY(acc, sx - 2.2, sx + 2.2, yLine, zMid + 2.38, zMid + 2.6, 0x8d9aa8);
        pushColoredFlatY(acc, sx - 2.2, sx - 1.98, yLine, zMid - 2.6, zMid + 2.6, 0x8d9aa8);
        pushColoredFlatY(acc, sx + 1.98, sx + 2.2, yLine, zMid - 2.6, zMid + 2.6, 0x8d9aa8);
      }
      // Çıkış kapısı eşik şeritleri
      pushColoredFlatY(acc, -9.6, -5.2, yLine, zNear - 0.35, zNear + 0.35, teamHex);
      pushColoredFlatY(acc, 5.2, 9.6, yLine, zNear - 0.35, zNear + 0.35, teamHex);
      // Arka kapı önü taralı şeritler
      for (let i = -3; i <= 3; i += 1) {
        pushColoredFlatY(acc, i * 1.1 - 0.2, i * 1.1 + 0.2, yLine, zFar - 0.8, zFar + 0.8, teamHex);
      }
    };
    addBaseMarkings(-1, 0xd9443c);
    addBaseMarkings(1, 0x3678e6);

    // Ana temizlenmiş asfalt yol şeritleri (genişlik 4.8–5.6 m)
    // Kırmızı Batı çıkışı -> Köprü Kuzey + Batı Radar/Karakol ayrımı
    addRoadSegment(-7.4, -36.8, -5.2, -24.0, 5.2);
    addRoadSegment(-5.2, -24.0, 0.0, -7.2, 5.4);
    addRoadSegment(-7.4, -33.0, -24.0, -29.0, 4.8);
    addRoadSegment(-24.0, -29.0, -29.0, -15.0, 4.8);
    // Kırmızı Doğu çıkışı -> Sığınak Kuzey Kapısı & Köprü Doğu bağlantısı
    addRoadSegment(7.4, -36.8, 14.5, -31.0, 5.2);
    addRoadSegment(14.5, -31.0, 22.5, -27.8, 5.2);
    addRoadSegment(12.2, -31.0, 12.2, -7.2, 4.6);
    addRoadSegment(12.2, -13.0, 2.5, -9.2, 4.4);
    // Mavi Batı çıkışı -> Köprü Güney + Helipad Doğu kapısı
    addRoadSegment(-7.4, 36.8, -5.2, 24.0, 5.2);
    addRoadSegment(-5.2, 24.0, 0.0, 7.2, 5.4);
    addRoadSegment(-7.4, 31.0, -20.5, 22.0, 4.8);
    addRoadSegment(-20.5, 22.0, -27.5, 21.5, 4.8);
    // Mavi Doğu çıkışı -> Sığınak Güney Kapısı & Köprü Doğu bağlantısı
    addRoadSegment(7.4, 36.8, 14.5, 31.0, 5.2);
    addRoadSegment(14.5, 31.0, 22.5, 27.8, 5.2);
    addRoadSegment(12.2, 31.0, 12.2, 7.2, 4.6);
    addRoadSegment(12.2, 13.0, 2.5, 9.2, 4.4);

    // Hendek tabanı (X: -11..-4 ve +4..+10.8, Z: -3.4..+3.4): koyu ıslak drenaj/beton kanal + kenar kar birikintisi
    pushColoredFlatY(acc, -11.0, -4.0, yRoad, -3.4, 3.4, 0x2a313b);
    pushColoredFlatY(acc, 4.0, 10.8, yRoad, -3.4, 3.4, 0x2a313b);
    // Drenaj orta ızgara şeridi & hendek kenarı kar birikintisi
    pushColoredFlatY(acc, -10.8, -4.2, yLine, -0.45, 0.45, 0x1e242c);
    pushColoredFlatY(acc, 4.2, 10.6, yLine, -0.45, 0.45, 0x1e242c);
    pushColoredFlatY(acc, -11.0, -4.0, yLine, -3.4, -2.65, 0xdde6f0);
    pushColoredFlatY(acc, -11.0, -4.0, yLine, 2.65, 3.4, 0xdde6f0);
    pushColoredFlatY(acc, 4.0, 10.8, yLine, -3.4, -2.65, 0xdde6f0);
    pushColoredFlatY(acc, 4.0, 10.8, yLine, 2.65, 3.4, 0xdde6f0);

    const roadMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    pushMesh('snow_decor_roads_ground', buildColoredGeometry(acc), roadMat, false, true);
  }

  // === 8. Güneybatı Helikopter Pisti (X = -36.0, Z = +21.5) (snow_decor_helipad) ===
  {
    const acc = createColorAcc();
    const hcx = -36.0;
    const hcz = 21.5;
    const yPad = 0.018;
    const yMark = 0.025;

    // 11.2 × 11.2 m koyu asfalt ped + kenar çerçevesi
    pushColoredFlatY(acc, hcx - 5.85, hcx + 5.85, yPad - 0.002, hcz - 5.85, hcz + 5.85, 0x525e6c);
    pushColoredFlatY(acc, hcx - 5.6, hcx + 5.6, yPad, hcz - 5.6, hcz + 5.6, 0x353d47);

    // Keskin beyaz-gri dış çember (r = 4.6 m, kalınlık 0.38 m, 24 segment)
    const segs = 24;
    const rOut = 4.6;
    const rIn = 4.22;
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      pushColoredQuad(
        acc,
        [hcx + Math.cos(a0) * rIn, yMark, hcz + Math.sin(a0) * rIn],
        [hcx + Math.cos(a0) * rOut, yMark, hcz + Math.sin(a0) * rOut],
        [hcx + Math.cos(a1) * rOut, yMark, hcz + Math.sin(a1) * rOut],
        [hcx + Math.cos(a1) * rIn, yMark, hcz + Math.sin(a1) * rIn],
        [0, 1, 0],
        0xe4ecf5
      );
    }

    // Keskin H harfi (3.6 × 4.4 m, #E4ECF5)
    pushColoredFlatY(acc, hcx - 1.8, hcx - 1.15, yMark, hcz - 2.2, hcz + 2.2, 0xe4ecf5);
    pushColoredFlatY(acc, hcx + 1.15, hcx + 1.8, yMark, hcz - 2.2, hcz + 2.2, 0xe4ecf5);
    pushColoredFlatY(acc, hcx - 1.15, hcx + 1.15, yMark, hcz - 0.34, hcz + 0.34, 0xe4ecf5);

    // 4 köşe fener kaideleri
    for (const [ox, oz] of [[-4.9, -4.9], [4.9, -4.9], [-4.9, 4.9], [4.9, 4.9]] as const) {
      pushColoredBox(
        acc,
        hcx + ox - 0.24,
        hcx + ox + 0.24,
        0.02,
        0.2,
        hcz + oz - 0.24,
        hcz + oz + 0.24,
        0x485463,
        0x2e3640
      );
    }

    const heliMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    pushMesh('snow_decor_helipad', buildColoredGeometry(acc), heliMat, false, true);
  }

  // === 9 & 10. Sıcak Amber Duvar Lambaları, İkaz Fenerleri & Yarı-Şeffaf Haleler (0 PointLight) ===
  {
    const coreAcc = createColorAcc();
    const haloAcc = createColorAcc();

    const addLightFixture = (
      x: number,
      y: number,
      z: number,
      coreRadius: number,
      haloRadius: number,
      coreHex: number,
      haloHex: number
    ): void => {
      pushColoredOctaBeacon(coreAcc, x, y, z, coreRadius, coreHex);
      pushColoredOctaBeacon(haloAcc, x, y, z, haloRadius, haloHex);
    };

    const amberCore = 0xffd07a;
    const amberHalo = 0xffb44c;

    // Radar Kulesi ve Gözetleme Kulesi kırmızı ikaz ışıkları
    addLightFixture(-29.0, 20.52, -22.0, 0.26, 0.88, 0xff5a52, 0xff3b30);
    addLightFixture(-19.0, 7.52, 8.6, 0.2, 0.65, 0xff5a52, 0xff3b30);

    // Kırmızı/Mavi Üs arka kapı takım fenerleri
    addLightFixture(0.0, 3.25, -53.85, 0.24, 0.85, 0xff6b63, 0xff4b42);
    addLightFixture(0.0, 3.25, 53.85, 0.24, 0.85, 0x7cbcff, 0x4d9bff);

    // Kırmızı/Mavi Üs ön çıkış direkleri sıcak amber lambaları
    for (const sx of [-9.6, -5.2, 5.2, 9.6]) {
      addLightFixture(sx, 3.2, -35.85, 0.17, 0.68, amberCore, amberHalo);
      addLightFixture(sx, 3.2, 35.85, 0.17, 0.68, amberCore, amberHalo);
    }

    // Sığınak 4 zırhlı kapı üstü sıcak amber güvenlik lambaları
    addLightFixture(22.5, 3.6, -28.18, 0.22, 0.85, amberCore, amberHalo);
    addLightFixture(22.5, 3.6, 28.18, 0.22, 0.85, amberCore, amberHalo);
    addLightFixture(13.82, 3.6, -9.4, 0.22, 0.85, amberCore, amberHalo);
    addLightFixture(13.82, 3.6, 9.4, 0.22, 0.85, amberCore, amberHalo);

    // Sığınak içi 6 oda duvarında sıcak amber aplikler (Y = 2.9 m)
    const bunkerSconces: readonly [number, number][] = [
      [21.5, -20.5],
      [35.2, -20.5],
      [35.2, -6.5],
      [35.2, 6.5],
      [21.5, 20.5],
      [35.2, 20.5],
    ];
    for (const [lx, lz] of bunkerSconces) {
      addLightFixture(lx, 2.9, lz, 0.18, 0.78, amberCore, amberHalo);
    }

    // Helipad 4 köşe feneri + Helipad / Radar avlu köşe duvar lambaları
    for (const [ox, oz] of [[-4.9, -4.9], [4.9, -4.9], [-4.9, 4.9], [4.9, 4.9]] as const) {
      addLightFixture(-36.0 + ox, 0.28, 21.5 + oz, 0.14, 0.52, 0xffcc70, 0xffb24a);
    }
    addLightFixture(-35.0, 3.1, -29.85, 0.17, 0.68, amberCore, amberHalo);
    addLightFixture(-23.85, 3.1, 18.0, 0.17, 0.68, amberCore, amberHalo);
    addLightFixture(-23.85, 3.1, 24.0, 0.17, 0.68, amberCore, amberHalo);
    addLightFixture(-24.85, 3.1, 34.85, 0.17, 0.68, amberCore, amberHalo);

    const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    pushMesh('snow_decor_emissive_lights', buildColoredGeometry(coreAcc), coreMat, false, false);

    const haloMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.17,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    pushMesh('snow_decor_light_halos', buildColoredGeometry(haloAcc), haloMat, false, false);
  }
}

export interface BuiltMapScene {
  group: THREE.Group;
  meshCount: number;
  dispose: () => void;
}

function buildCollidersScene(
  groupName: string,
  mapId: MapId,
  atlas: TextureAtlas,
  colliders: readonly MapCollider[],
  visualStyle: VisualStyle
): BuiltMapScene {
  const isStylized = visualStyle === 'stylized';
  const aoContext: VertexAoContext | undefined = isStylized
    ? {
        grid: buildColliderSpatialGrid(colliders),
        profile: getVertexAoProfile(mapId),
      }
    : undefined;

  const buckets = new Map<MapMaterialId, GeometryAccumulator>();

  for (let i = 0; i < colliders.length; i += 1) {
    const collider = colliders[i];
    let acc = buckets.get(collider.material);
    if (!acc) {
      acc = createGeometryAcc(isStylized);
      buckets.set(collider.material, acc);
    }
    appendBoxCollider(acc, collider, aoContext);
  }

  const group = new THREE.Group();
  group.name = groupName;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const extraTextures: THREE.Texture[] = [];

  for (const [materialId, acc] of buckets.entries()) {
    const geom = buildTexturedGeometry(acc);
    const mapTex = atlas.getMapTexture(materialId, visualStyle);
    const snowProps = isStylized ? getSnowMaterialSurfaceProps(materialId) : null;

    let material: THREE.Material;
    if (snowProps) {
      material = new THREE.MeshStandardMaterial({
        map: mapTex,
        vertexColors: true,
        roughness: snowProps.roughness,
        metalness: snowProps.metalness,
      });
    } else {
      const matOptions: THREE.MeshLambertMaterialParameters = {
        map: mapTex,
        vertexColors: isStylized,
      };

      if (materialId === 'fountain_water') {
        matOptions.emissive = new THREE.Color(0x0c4a6e);
        matOptions.emissiveIntensity = 0.3;
      } else if (materialId === 'mall_ceiling_grid') {
        matOptions.emissive = new THREE.Color(0x1b2b3a);
        matOptions.emissiveIntensity = 0.22;
      } else if (materialId === 'port_fence_chainlink') {
        matOptions.alphaTest = 0.5;
        matOptions.side = THREE.DoubleSide;
      }

      material = new THREE.MeshLambertMaterial(matOptions);
    }

    const castShadow = isStylized && !NO_CAST_SHADOW_MATERIALS.has(materialId);
    const receiveShadow = isStylized && materialId !== 'port_fence_chainlink';
    const mesh = finalizeStaticMesh(
      `map_batch_${materialId}`,
      geom,
      material,
      castShadow,
      receiveShadow
    );

    group.add(mesh);
    geometries.push(geom);
    materials.push(material);
  }

  if (mapId === 'abandoned_port') {
    appendPortDecorMeshes(group, geometries, materials, extraTextures, visualStyle);
  } else if (mapId === 'desert') {
    appendDesertDecorMeshes(group, geometries, materials, extraTextures, visualStyle);
  } else if (mapId === 'snow_base') {
    buildSnowBaseDecor(group, geometries, materials, visualStyle);
  }

  return {
    group,
    meshCount: geometries.length,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of extraTextures) t.dispose();
    },
  };
}

/**
 * Seçili harita (AVM FOOD COURT, TERK EDİLMİŞ LİMAN, TARİHİ KASABA veya KARLI ASKERİ ÜS) için statik 3D sahneyi kurar.
 * - `avm_food_court`: 58 AABB → en fazla 14 statik draw call (`mall_ceiling_grid` daima `castShadow=false`)
 * - `abandoned_port`: 297 AABB (22 materyal) + 10 birleştirilmiş PortDecorSpec mesh = 32 statik draw call (`port_fence_chainlink` daima `castShadow=false`)
 * - `desert`: 198 AABB (13 materyal) + 10 birleştirilmiş DesertDecorSpec mesh = 23 statik draw call (`<= 23`)
 * - `snow_base`: 171 AABB (14 materyal) + 10 birleştirilmiş SnowBaseDecor mesh = 24 statik draw call (`<= 26`)
 */
export function buildMapScene(
  mapId: MapId,
  atlas: TextureAtlas,
  visualStyle: VisualStyle = 'stylized'
): BuiltMapScene {
  const mapDef = getMapDefinition(mapId);
  const groupName =
    mapDef.id === 'snow_base'
      ? 'snow_base_map_static'
      : mapDef.id === 'desert'
        ? 'desert_map_static'
        : mapDef.id === 'abandoned_port'
          ? 'port_map_static'
          : 'avm_map_static';
  return buildCollidersScene(
    groupName,
    mapDef.id,
    atlas,
    mapDef.colliders,
    visualStyle
  );
}

/**
 * SNOW_BASE_SPEC_V1_6_0.md §4.3 — `/snow-base-hero-bg.webp` kapak görseli için doğrulanmış
 * 3/4 taktik kamera ve 4 parlak stilize Kırmızı/Mavi operatör kompozisyon reçetesi (`0` AABB çakışması).
 */
export const SNOW_BASE_HERO_SHOT_PRESET = {
  width: 1280,
  height: 720,
  fovDeg: 40,
  near: 0.1,
  far: 280,
  cameraPosition: [-54, 42, 52] as const,
  cameraLookAt: [-2, 2.5, -2] as const,
  operators: [
    {
      id: 'snow_char_1_red_rifle',
      team: 'red' as const,
      operatorId: 'kaplan' as const,
      weaponId: 'rifle' as const,
      isCrouching: false,
      position: [-1.2, 1.2, -1.5] as const,
      yaw: 2.75,
      pitch: -0.02,
      muzzleFlash: true,
    },
    {
      id: 'snow_char_2_blue_smg',
      team: 'blue' as const,
      operatorId: 'tilki' as const,
      weaponId: 'smg' as const,
      isCrouching: true,
      position: [1.4, 1.2, 1.6] as const,
      yaw: -0.38,
      pitch: 0.02,
      muzzleFlash: false,
    },
    {
      id: 'snow_char_3_red_shotgun',
      team: 'red' as const,
      operatorId: 'kurt' as const,
      weaponId: 'shotgun' as const,
      isCrouching: false,
      position: [-28.0, 0.0, -3.5] as const,
      yaw: 3.0,
      pitch: -0.01,
      muzzleFlash: false,
    },
    {
      id: 'snow_char_4_blue_sniper',
      team: 'blue' as const,
      operatorId: 'sahin' as const,
      weaponId: 'sniper' as const,
      isCrouching: false,
      position: [-29.5, 0.0, 8.5] as const,
      yaw: 0.15,
      pitch: 0.0,
      muzzleFlash: false,
    },
  ] as const,
} as const;

/**
 * HANDOFF_SPLIT_V1_5_0.md §2 — `/desert-hero-bg.webp` kapak görseli için doğrulanmış
 * kamera, optik ve 4 stilize hero operatör kompozisyon reçetesi (`0` AABB çakışması, `%100` LOS açık).
 */
export const DESERT_HERO_SHOT_PRESET = {
  width: 1920,
  height: 1080,
  fovDeg: 58,
  near: 0.1,
  far: 240,
  cameraPosition: [-18.5, 4.4, -21.5] as const,
  cameraLookAt: [-29.5, 2.5, 2.5] as const,
  muzzlePointLight: {
    color: 0xffb84d,
    intensity: 1.3,
    distance: 6.5,
    decay: 2.0,
  },
  operators: [
    {
      id: 'desert_char_1_red_sniper',
      team: 'red' as const,
      operatorId: 'sahin' as const,
      weaponId: 'sniper' as const,
      isCrouching: false,
      position: [-36.9, 3.3, 0.3] as const,
      yaw: 1.65,
      pitch: -0.1,
      muzzleFlash: false,
    },
    {
      id: 'desert_char_2_red_rifle',
      team: 'red' as const,
      operatorId: 'kaplan' as const,
      weaponId: 'rifle' as const,
      isCrouching: false,
      position: [-24.5, 0.0, -10.5] as const,
      yaw: 2.55,
      pitch: -0.02,
      muzzleFlash: true,
    },
    {
      id: 'desert_char_3_blue_smg',
      team: 'blue' as const,
      operatorId: 'tilki' as const,
      weaponId: 'smg' as const,
      isCrouching: true,
      position: [-29.5, 0.0, -4.4] as const,
      yaw: -0.72,
      pitch: 0.03,
      muzzleFlash: false,
    },
    {
      id: 'desert_char_4_blue_shotgun',
      team: 'blue' as const,
      operatorId: 'kurt' as const,
      weaponId: 'shotgun' as const,
      isCrouching: false,
      position: [-16.2, 0.0, -1.2] as const,
      yaw: 1.15,
      pitch: -0.02,
      muzzleFlash: false,
    },
  ] as const,
} as const;

/**
 * Geriye dönük uyumluluk: AVM_MAP_COLLIDERS (58 kutu) verisini 14 MapMaterialId grubunda
 * birleştirerek en fazla 14 statik draw call ile çizer.
 */
export function buildAvmMapScene(
  atlas: TextureAtlas,
  colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS,
  visualStyle: VisualStyle = 'stylized'
): BuiltMapScene {
  return buildCollidersScene(
    'avm_map_static',
    'avm_food_court',
    atlas,
    colliders,
    visualStyle
  );
}
