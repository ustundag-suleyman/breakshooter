import * as THREE from 'three';
import {
  AVM_MAP_COLLIDERS,
  getMapDefinition,
  type MapCollider,
  type MapId,
  type MapMaterialId,
} from '@breakshooter/shared';
import type { TextureAtlas } from './TextureAtlas.ts';

const TILE_METERS = 2.0;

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
]);

interface GeometryAccumulator {
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
}

interface ColorGeometryAccumulator {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

function createGeometryAcc(): GeometryAccumulator {
  return { positions: [], normals: [], uvs: [], indices: [] };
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
    uMin, vMin,
    uMax, vMin,
    uMax, vMax,
    uMin, vMax
  );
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
  material: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, material);
  mesh.name = name;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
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
    0,
    uX,
    0,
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
    0,
    uX,
    0,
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
    0,
    uX,
    0,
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
    0,
    uX,
    0,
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
    0,
    uZ,
    0,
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
    0,
    uZ,
    0,
    vH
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
  extraTextures: THREE.Texture[]
): void {
  const pushMesh = (
    name: string,
    geom: THREE.BufferGeometry,
    mat: THREE.Material
  ): void => {
    const mesh = finalizeStaticMesh(name, geom, mat);
    group.add(mesh);
    geometries.push(geom);
    materials.push(mat);
  };

  // === 1. Puslu Soğuk İkindi Gökyüzü Kubbesi (port_decor_sky) ===
  {
    const skyTex = createPortSkyTexture();
    extraTextures.push(skyTex);
    const acc = createGeometryAcc();
    const minX = -210;
    const maxX = 210;
    const minY = -65;
    const maxY = 155;
    const minZ = -210;
    const maxZ = 210;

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
      depthWrite: false,
      fog: false,
    });
    pushMesh('port_decor_sky', buildTexturedGeometry(acc), skyMat);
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

export interface BuiltMapScene {
  group: THREE.Group;
  meshCount: number;
  dispose: () => void;
}

function buildCollidersScene(
  groupName: string,
  atlas: TextureAtlas,
  colliders: readonly MapCollider[],
  includePortDecor: boolean
): BuiltMapScene {
  const buckets = new Map<MapMaterialId, GeometryAccumulator>();

  for (let i = 0; i < colliders.length; i += 1) {
    const collider = colliders[i];
    let acc = buckets.get(collider.material);
    if (!acc) {
      acc = createGeometryAcc();
      buckets.set(collider.material, acc);
    }
    appendBoxCollider(acc, collider);
  }

  const group = new THREE.Group();
  group.name = groupName;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const extraTextures: THREE.Texture[] = [];

  for (const [materialId, acc] of buckets.entries()) {
    const geom = buildTexturedGeometry(acc);
    const mapTex = atlas.getMapTexture(materialId);
    const matOptions: THREE.MeshLambertMaterialParameters = {
      map: mapTex,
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

    const material = new THREE.MeshLambertMaterial(matOptions);
    const mesh = finalizeStaticMesh(`map_batch_${materialId}`, geom, material);

    group.add(mesh);
    geometries.push(geom);
    materials.push(material);
  }

  if (includePortDecor) {
    appendPortDecorMeshes(group, geometries, materials, extraTextures);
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
 * Seçili harita (AVM FOOD COURT veya TERK EDİLMİŞ LİMAN) için statik 3D sahneyi kurar.
 * - `avm_food_court`: 58 AABB → en fazla 14 statik draw call
 * - `abandoned_port`: 299 AABB (22 materyal) + 10 birleştirilmiş PortDecorSpec mesh = 32 statik draw call (<= 32)
 */
export function buildMapScene(mapId: MapId, atlas: TextureAtlas): BuiltMapScene {
  const mapDef = getMapDefinition(mapId);
  return buildCollidersScene(
    mapDef.id === 'abandoned_port' ? 'port_map_static' : 'avm_map_static',
    atlas,
    mapDef.colliders,
    mapDef.id === 'abandoned_port'
  );
}

/**
 * Geriye dönük uyumluluk: AVM_MAP_COLLIDERS (58 kutu) verisini 14 MapMaterialId grubunda
 * birleştirerek en fazla 14 statik draw call ile çizer.
 */
export function buildAvmMapScene(
  atlas: TextureAtlas,
  colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS
): BuiltMapScene {
  return buildCollidersScene('avm_map_static', atlas, colliders, false);
}
