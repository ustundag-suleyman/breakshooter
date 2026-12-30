import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  mergeGeometries,
  mergeVertices,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  DEFAULT_OPERATOR_ID,
  type EquipmentSlot,
  type FirearmId,
  type OperatorId,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { evaluateDeathFall3P } from './equipment.ts';
import type { VisualStyle } from './settings.ts';
import type { CharacterSkinTextures, TextureAtlas } from './TextureAtlas.ts';
import {
  buildGrenadeMesh,
  buildKnifeMesh,
  buildWeaponMesh,
} from './WeaponModels.ts';

function createNameplateSprite(
  nickname: string,
  team: TeamId,
  isBot = false
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 56);
  ctx.fillStyle = 'rgba(14, 17, 24, 0.84)';
  ctx.beginPath();
  ctx.roundRect(12, 8, 232, 34, 6);
  ctx.fill();

  const accent = team === 'red' ? '#FF9A94' : '#93C5FD';
  ctx.strokeStyle = team === 'red' ? 'rgba(218,70,62,0.65)' : 'rgba(59,130,246,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(128, 52);
  ctx.lineTo(121, 42);
  ctx.lineTo(135, 42);
  ctx.closePath();
  ctx.fill();

  const cleanName = nickname.slice(0, isBot ? 12 : 16);
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  if (isBot) {
    const nameWidth = ctx.measureText(cleanName).width;
    const badgeW = 44;
    const badgeH = 20;
    const gap = 8;
    const totalW = nameWidth + gap + badgeW;
    const startX = Math.max(20, 128 - totalW / 2);

    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.fillText(cleanName, startX, 25);

    const badgeX = startX + nameWidth + gap;
    const badgeY = 15;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = 'rgba(103, 206, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#93DBFF';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BOT', badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
  } else {
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(cleanName, 128, 25);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.28, 1);
  return sprite;
}

const MELEE_3P_SWING_DURATION_SEC = 0.28;
const ALL_FIREARM_IDS: readonly FirearmId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
] as const;

interface TrackedMaterial {
  material: THREE.MeshStandardMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
}

const SOFT_HERO_SEGMENTS = 2;
const SOFT_DETAIL_SEGMENTS = 1;
const CROUCH_DROP_Y = 0.548;
const CROUCH_TORSO_TILT_X = -0.1;

type BodyMaterialSlot =
  | 'pants'
  | 'torso'
  | 'limb'
  | 'headSide'
  | 'headFront'
  | 'fabric'
  | 'gear'
  | 'accent'
  | 'goggleLens'
  | 'watchGlass'
  | 'badge';

interface CachedPivotMeshEntry {
  slot: BodyMaterialSlot;
  geometry: THREE.BufferGeometry;
}

interface CachedBandanaTailSpec {
  name: string;
  geometry: THREE.BufferGeometry;
  position: readonly [number, number, number];
  rotation: readonly [number, number, number];
}

interface CachedOperatorBodyGeometries {
  leftLeg: CachedPivotMeshEntry[];
  rightLeg: CachedPivotMeshEntry[];
  upperRoot: CachedPivotMeshEntry[];
  head: CachedPivotMeshEntry[];
  leftArm: CachedPivotMeshEntry[];
  rightArm: CachedPivotMeshEntry[];
  bandanaTails: CachedBandanaTailSpec[];
}

const operatorBodyGeometryCache = new Map<string, CachedOperatorBodyGeometries>();

const _mergeMatrix = new THREE.Matrix4();
const _mergePos = new THREE.Vector3();
const _mergeEuler = new THREE.Euler();
const _mergeQuat = new THREE.Quaternion();
const _mergeScale = new THREE.Vector3();
const _mergeColor = new THREE.Color();

function normalizeGeometryForMerge(
  source: THREE.BufferGeometry,
  colorHex: number | null,
  matrix: THREE.Matrix4
): THREE.BufferGeometry {
  const nonIndexed = source.index ? source.toNonIndexed() : source.clone();
  source.dispose();
  nonIndexed.clearGroups();

  nonIndexed.applyMatrix4(matrix);

  for (const key of Object.keys(nonIndexed.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      nonIndexed.deleteAttribute(key);
    }
  }
  if (!nonIndexed.attributes.normal) {
    nonIndexed.computeVertexNormals();
  }
  if (!nonIndexed.attributes.uv) {
    const count = nonIndexed.attributes.position.count;
    nonIndexed.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2)
    );
  }

  if (colorHex !== null) {
    _mergeColor.setHex(colorHex);
    const count = nonIndexed.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const offset = i * 3;
      colors[offset] = _mergeColor.r;
      colors[offset + 1] = _mergeColor.g;
      colors[offset + 2] = _mergeColor.b;
    }
    nonIndexed.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }

  return nonIndexed;
}

function markSharedRigGeometry(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.userData.sharedRigGeometry = true;
  return geometry;
}

function finalizeMergedGeometry(
  geoms: THREE.BufferGeometry[],
  shared = false
): THREE.BufferGeometry | null {
  if (geoms.length === 0) return null;
  const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) {
    for (let i = 0; i < geoms.length; i += 1) {
      geoms[i].dispose();
    }
  }
  if (!merged) return null;
  const indexed = mergeVertices(merged, 1e-4);
  merged.dispose();
  indexed.clearGroups();
  return shared ? markSharedRigGeometry(indexed) : indexed;
}

function createSplitRoundedHeadGeometries(
  w: number,
  h: number,
  d: number,
  segments: number,
  radius: number,
  offsetY: number
): { sideGeo: THREE.BufferGeometry; frontGeo: THREE.BufferGeometry } {
  const raw = new RoundedBoxGeometry(w, h, d, segments, radius);
  raw.translate(0, offsetY, 0);

  const posAttr = raw.attributes.position as THREE.BufferAttribute;
  const normAttr = raw.attributes.normal as THREE.BufferAttribute;
  const uvAttr = raw.attributes.uv as THREE.BufferAttribute;

  const totalVerts = posAttr.count;
  const faceVerts = totalVerts / 6;
  const sideVerts = faceVerts * 5;

  const sliceRange = (startVert: number, vertCount: number): THREE.BufferGeometry => {
    const slice = new THREE.BufferGeometry();
    slice.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        (posAttr.array as Float32Array).slice(startVert * 3, (startVert + vertCount) * 3),
        3
      )
    );
    slice.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        (normAttr.array as Float32Array).slice(startVert * 3, (startVert + vertCount) * 3),
        3
      )
    );
    slice.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        (uvAttr.array as Float32Array).slice(startVert * 2, (startVert + vertCount) * 2),
        2
      )
    );
    const indexed = mergeVertices(slice, 1e-4);
    slice.dispose();
    return indexed;
  };

  const sideGeo = markSharedRigGeometry(sliceRange(0, sideVerts));
  const frontGeo = markSharedRigGeometry(sliceRange(sideVerts, faceVerts));
  raw.dispose();
  return { sideGeo, frontGeo };
}

class PivotMeshBatcher {
  private readonly buckets = new Map<BodyMaterialSlot, THREE.BufferGeometry[]>();

  public addGeometry(
    geometry: THREE.BufferGeometry,
    slot: BodyMaterialSlot,
    colorHex: number | null,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    scaleX = 1,
    scaleY = 1,
    scaleZ = 1,
    parentMatrix?: THREE.Matrix4
  ): void {
    _mergePos.set(x, y, z);
    _mergeEuler.set(rotX, rotY, rotZ);
    _mergeQuat.setFromEuler(_mergeEuler);
    _mergeScale.set(scaleX, scaleY, scaleZ);
    _mergeMatrix.compose(_mergePos, _mergeQuat, _mergeScale);
    if (parentMatrix) {
      _mergeMatrix.premultiply(parentMatrix);
    }

    const effectiveColor = slot === 'fabric' || slot === 'gear' ? colorHex : null;
    const prepared = normalizeGeometryForMerge(geometry, effectiveColor, _mergeMatrix);
    let list = this.buckets.get(slot);
    if (!list) {
      list = [];
      this.buckets.set(slot, list);
    }
    list.push(prepared);
  }

  public addRoundedBox(
    w: number,
    h: number,
    d: number,
    radius: number,
    segments: number,
    slot: BodyMaterialSlot,
    colorHex: number | null,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    parentMatrix?: THREE.Matrix4
  ): void {
    this.addGeometry(
      new RoundedBoxGeometry(w, h, d, segments, radius),
      slot,
      colorHex,
      x,
      y,
      z,
      rotX,
      rotY,
      rotZ,
      1,
      1,
      1,
      parentMatrix
    );
  }

  public addBox(
    w: number,
    h: number,
    d: number,
    slot: BodyMaterialSlot,
    colorHex: number | null,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    parentMatrix?: THREE.Matrix4
  ): void {
    this.addGeometry(
      new THREE.BoxGeometry(w, h, d),
      slot,
      colorHex,
      x,
      y,
      z,
      rotX,
      rotY,
      rotZ,
      1,
      1,
      1,
      parentMatrix
    );
  }

  public buildEntries(): CachedPivotMeshEntry[] {
    const entries: CachedPivotMeshEntry[] = [];
    for (const [slot, geoms] of this.buckets) {
      const indexed = finalizeMergedGeometry(geoms, true);
      if (!indexed) continue;
      entries.push({ slot, geometry: indexed });
    }
    this.buckets.clear();
    return entries;
  }
}

function getOrCreateOperatorBodyGeometries(
  operatorId: OperatorId,
  team: TeamId
): CachedOperatorBodyGeometries {
  const cacheKey = `${operatorId}:${team}`;
  const cached = operatorBodyGeometryCache.get(cacheKey);
  if (cached) return cached;

  const isRed = team === 'red';
  const vestHex = isRed ? 0x363b38 : 0x2e3b3e;
  const vestDarkHex = isRed ? 0x232826 : 0x1e282b;
  const vestHiHex = isRed ? 0x434a46 : 0x39494d;
  const gearDarkHex = 0x1b2028;
  const gearMidHex = 0x373f4d;
  const bootSoleHex = 0x12161c;
  const buckleMetalHex = 0x7c8796;
  const gloveHex = 0x1a1f27;
  const skinHex =
    operatorId === 'tilki'
      ? 0xdca072
      : operatorId === 'kurt'
        ? 0xd39162
        : operatorId === 'sahin'
          ? 0xd49466
          : 0xd6966a;

  // 1. Sol & Sağ Bacaklar (0.22 × 0.80 × 0.24 m, mevcut pivotlar Y = 0.80; pivot başına 2-3 draw call)
  const buildLegEntries = (side: -1 | 1): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();

    // Yuvarlatılmış uyluk & baldır (kamuflaj)
    batch.addRoundedBox(0.215, 0.4, 0.235, 0.042, SOFT_HERO_SEGMENTS, 'pants', null, 0, -0.2, 0);
    batch.addRoundedBox(0.195, 0.32, 0.215, 0.038, SOFT_HERO_SEGMENTS, 'pants', null, 0, -0.52, 0.004);

    // Yumuşak kavisli dizlik + diz kayışı
    batch.addRoundedBox(0.16, 0.135, 0.055, 0.022, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0, -0.36, -0.118);
    if (operatorId === 'sahin') {
      batch.addBox(0.138, 0.105, 0.032, 'gear', gearMidHex, 0, -0.36, -0.138);
    } else {
      batch.addBox(0.122, 0.092, 0.026, 'gear', gearMidHex, 0, -0.36, -0.136);
    }
    batch.addBox(0.208, 0.032, 0.225, 'gear', gearDarkHex, 0, -0.36, 0);

    // Operatöre özel uyluk kılıfı / yan cep
    if (operatorId === 'kaplan') {
      if (side === 1) {
        batch.addBox(0.232, 0.036, 0.248, 'gear', gearDarkHex, 0, -0.2, 0);
        batch.addRoundedBox(0.058, 0.17, 0.11, 0.018, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, 0.122, -0.21, -0.01, 0, 0, -0.04);
        batch.addBox(0.022, 0.045, 0.045, 'gear', gearMidHex, 0.145, -0.17, -0.01);
      } else {
        batch.addRoundedBox(0.048, 0.13, 0.115, 0.016, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, -0.118, -0.24, 0.01);
      }
    } else if (operatorId === 'tilki') {
      if (side === 1) {
        batch.addBox(0.228, 0.03, 0.244, 'gear', gearDarkHex, 0, -0.2, 0);
        batch.addRoundedBox(0.048, 0.145, 0.095, 0.016, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, 0.118, -0.21, -0.01, 0, 0, -0.04);
        batch.addBox(0.02, 0.038, 0.038, 'gear', gearMidHex, 0.138, -0.175, -0.01);
      } else {
        batch.addRoundedBox(0.04, 0.11, 0.095, 0.014, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, -0.114, -0.23, 0.01);
      }
    } else if (operatorId === 'kurt') {
      if (side === 1) {
        batch.addBox(0.232, 0.036, 0.248, 'gear', gearDarkHex, 0, -0.2, 0);
        batch.addRoundedBox(0.054, 0.18, 0.098, 0.018, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, 0.12, -0.215, -0.01, 0, 0, -0.04);
        batch.addBox(0.02, 0.04, 0.044, 'accent', null, 0.142, -0.165, -0.01);
      } else {
        batch.addRoundedBox(0.048, 0.125, 0.11, 0.016, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, -0.118, -0.24, 0.005);
      }
    } else {
      // Şahin: çift kayışlı ağır uyluk kılıfı ve zırhlı yan cep
      if (side === 1) {
        batch.addBox(0.236, 0.042, 0.252, 'gear', gearDarkHex, 0, -0.195, 0);
        batch.addRoundedBox(0.068, 0.18, 0.125, 0.02, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, 0.126, -0.21, -0.01, 0, 0, -0.04);
        batch.addBox(0.026, 0.052, 0.055, 'gear', gearMidHex, 0.152, -0.17, -0.01);
      } else {
        batch.addBox(0.234, 0.034, 0.25, 'gear', gearDarkHex, 0, -0.22, 0);
        batch.addRoundedBox(0.06, 0.15, 0.128, 0.018, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, -0.124, -0.235, 0.01);
      }
    }

    // Yuvarlatılmış burunlu taktik bot + dış taban (Y = -0.64..-0.80)
    batch.addRoundedBox(0.215, 0.135, 0.255, 0.034, SOFT_HERO_SEGMENTS, 'gear', gearDarkHex, 0, -0.71, -0.015);
    batch.addGeometry(
      new THREE.SphereGeometry(0.095, 8, 6),
      'gear',
      gearDarkHex,
      0,
      -0.735,
      -0.105,
      0,
      0,
      0,
      1.06,
      0.56,
      0.92
    );
    batch.addBox(0.228, 0.045, 0.295, 'gear', bootSoleHex, 0, -0.778, -0.022);

    return batch.buildEntries();
  };

  // 2. Gövde & Operatöre Özel Yumuşak 3D Hücum Yeleği (0.50 × 0.62 × 0.28 m, Y = 0.80..1.42; 4 draw call)
  const upperBatch = new PivotMeshBatcher();
  upperBatch.addRoundedBox(0.5, 0.62, 0.28, 0.055, SOFT_DETAIL_SEGMENTS, 'torso', null, 0, 1.11, 0);

  if (operatorId === 'kaplan') {
    upperBatch.addRoundedBox(0.525, 0.45, 0.335, 0.052, SOFT_HERO_SEGMENTS, 'fabric', vestHex, 0, 1.14, 0);
    upperBatch.addBox(0.36, 0.24, 0.045, 'fabric', vestHiHex, 0, 1.21, -0.168);
    upperBatch.addBox(0.36, 0.3, 0.045, 'fabric', vestDarkHex, 0, 1.18, 0.168);
    upperBatch.addBox(0.095, 0.14, 0.33, 'fabric', vestDarkHex, -0.165, 1.375, 0);
    upperBatch.addBox(0.095, 0.14, 0.33, 'fabric', vestDarkHex, 0.165, 1.375, 0);
    upperBatch.addBox(0.31, 0.052, 0.026, 'accent', null, 0, 1.29, -0.188);
    upperBatch.addBox(0.3, 0.052, 0.026, 'accent', null, 0, 1.28, 0.188);
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addRoundedBox(0.102, 0.148, 0.062, 0.018, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, i * 0.128, 1.035, -0.186);
      upperBatch.addBox(0.094, 0.042, 0.068, 'fabric', vestHex, i * 0.128, 1.095, -0.188);
    }
    upperBatch.addBox(0.535, 0.068, 0.315, 'gear', gearDarkHex, 0, 0.855, 0);
    upperBatch.addBox(0.11, 0.076, 0.036, 'gear', buckleMetalHex, 0, 0.855, -0.158);
    upperBatch.addBox(0.052, 0.042, 0.042, 'gear', gearDarkHex, 0, 0.855, -0.16);
    upperBatch.addRoundedBox(0.072, 0.125, 0.14, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, -0.282, 0.9, 0.015);
    upperBatch.addRoundedBox(0.06, 0.105, 0.11, 0.018, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, 0.278, 0.9, 0.03);

    upperBatch.addGeometry(new THREE.CylinderGeometry(0.125, 0.145, 0.055, 10, 1, true), 'gear', gearDarkHex, 0, 1.425, 0);
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.092, 0.102, 0.09, 10, 1, true), 'fabric', skinHex, 0, 1.455, 0);
  } else if (operatorId === 'tilki') {
    upperBatch.addRoundedBox(0.482, 0.43, 0.312, 0.048, SOFT_HERO_SEGMENTS, 'fabric', vestHex, 0, 1.145, 0);
    upperBatch.addBox(0.33, 0.21, 0.038, 'fabric', vestHiHex, 0, 1.21, -0.156);
    upperBatch.addBox(0.31, 0.28, 0.042, 'fabric', vestDarkHex, 0, 1.19, 0.158);
    upperBatch.addBox(0.082, 0.135, 0.305, 'fabric', vestDarkHex, -0.155, 1.375, 0);
    upperBatch.addBox(0.082, 0.135, 0.305, 'fabric', vestDarkHex, 0.155, 1.375, 0);
    upperBatch.addBox(0.29, 0.048, 0.024, 'accent', null, 0, 1.29, -0.175);
    upperBatch.addBox(0.28, 0.048, 0.024, 'accent', null, 0, 1.28, 0.176);
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addRoundedBox(0.088, 0.132, 0.052, 0.016, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, i * 0.114, 1.04, -0.172);
      upperBatch.addBox(0.082, 0.036, 0.056, 'fabric', vestHex, i * 0.114, 1.092, -0.174);
    }
    upperBatch.addBox(0.522, 0.062, 0.302, 'gear', gearDarkHex, 0, 0.855, 0);
    upperBatch.addBox(0.098, 0.068, 0.032, 'gear', buckleMetalHex, 0, 0.855, -0.152);
    upperBatch.addBox(0.046, 0.036, 0.038, 'gear', gearDarkHex, 0, 0.855, -0.154);
    upperBatch.addRoundedBox(0.056, 0.105, 0.115, 0.018, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, -0.272, 0.895, 0.015);

    upperBatch.addGeometry(new THREE.CylinderGeometry(0.122, 0.142, 0.05, 10, 1, true), 'gear', gearDarkHex, 0, 1.425, 0);
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.09, 0.1, 0.09, 10, 1, true), 'fabric', skinHex, 0, 1.455, 0);
  } else if (operatorId === 'kurt') {
    upperBatch.addRoundedBox(0.52, 0.45, 0.335, 0.05, SOFT_HERO_SEGMENTS, 'fabric', vestHex, 0, 1.14, 0);
    upperBatch.addBox(0.355, 0.24, 0.044, 'fabric', vestHiHex, 0, 1.21, -0.168);
    upperBatch.addBox(0.35, 0.29, 0.044, 'fabric', vestDarkHex, 0, 1.185, 0.168);
    upperBatch.addBox(0.092, 0.14, 0.328, 'fabric', vestDarkHex, -0.162, 1.375, 0);
    upperBatch.addBox(0.092, 0.14, 0.328, 'fabric', vestDarkHex, 0.162, 1.375, 0);
    upperBatch.addBox(0.305, 0.052, 0.026, 'accent', null, 0, 1.29, -0.188);
    upperBatch.addBox(0.295, 0.052, 0.026, 'accent', null, 0, 1.28, 0.188);
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addRoundedBox(0.1, 0.146, 0.06, 0.018, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, i * 0.126, 1.035, -0.185);
      upperBatch.addBox(0.092, 0.04, 0.066, 'fabric', vestHex, i * 0.126, 1.094, -0.187);
    }
    upperBatch.addBox(0.532, 0.068, 0.314, 'gear', gearDarkHex, 0, 0.855, 0);
    upperBatch.addBox(0.108, 0.074, 0.036, 'gear', buckleMetalHex, 0, 0.855, -0.158);
    upperBatch.addBox(0.05, 0.04, 0.042, 'gear', gearDarkHex, 0, 0.855, -0.16);
    upperBatch.addRoundedBox(0.068, 0.122, 0.135, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, -0.28, 0.9, 0.015);

    upperBatch.addGeometry(new THREE.CylinderGeometry(0.124, 0.144, 0.052, 10, 1, true), 'gear', gearDarkHex, 0, 1.425, 0);
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.094, 0.104, 0.092, 10, 1, true), 'fabric', skinHex, 0, 1.455, 0);
  } else {
    upperBatch.addRoundedBox(0.555, 0.47, 0.355, 0.054, SOFT_HERO_SEGMENTS, 'fabric', vestHex, 0, 1.145, 0);
    upperBatch.addRoundedBox(0.44, 0.23, 0.058, 0.022, SOFT_DETAIL_SEGMENTS, 'gear', gearMidHex, 0, 1.225, -0.178);
    upperBatch.addBox(0.36, 0.15, 0.026, 'fabric', vestHiHex, 0, 1.225, -0.198);
    upperBatch.addBox(0.4, 0.32, 0.052, 'fabric', vestDarkHex, 0, 1.185, 0.178);
    upperBatch.addBox(0.112, 0.155, 0.35, 'gear', gearDarkHex, -0.174, 1.375, 0);
    upperBatch.addBox(0.112, 0.155, 0.35, 'gear', gearDarkHex, 0.174, 1.375, 0);
    upperBatch.addBox(0.33, 0.056, 0.028, 'accent', null, 0, 1.298, -0.204);
    upperBatch.addBox(0.32, 0.056, 0.028, 'accent', null, 0, 1.285, 0.202);
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addRoundedBox(0.112, 0.158, 0.068, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, i * 0.136, 1.03, -0.198);
      upperBatch.addBox(0.104, 0.044, 0.074, 'fabric', vestHex, i * 0.136, 1.095, -0.2);
    }
    upperBatch.addBox(0.562, 0.078, 0.335, 'gear', gearDarkHex, 0, 0.855, 0);
    upperBatch.addBox(0.122, 0.084, 0.04, 'gear', buckleMetalHex, 0, 0.855, -0.168);
    upperBatch.addBox(0.056, 0.046, 0.046, 'gear', gearDarkHex, 0, 0.855, -0.17);
    upperBatch.addRoundedBox(0.082, 0.138, 0.155, 0.024, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, -0.298, 0.905, 0.012);
    upperBatch.addRoundedBox(0.078, 0.128, 0.142, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, 0.296, 0.905, 0.02);

    upperBatch.addGeometry(new THREE.CylinderGeometry(0.145, 0.165, 0.082, 10, 1, true), 'gear', gearDarkHex, 0, 1.438, 0);
    upperBatch.addBox(0.21, 0.055, 0.04, 'gear', gearMidHex, 0, 1.44, -0.138);
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.096, 0.106, 0.09, 10, 1, true), 'fabric', skinHex, 0, 1.458, 0);
  }

  // 3. Kafa (0.34 × 0.34 × 0.34 m) + Operatöre Özel Yumuşak 3D Baş & Yüz Aksesuarları (1.79-1.80 m ayakta / 1.24-1.25 m eğik)
  const { sideGeo, frontGeo } = createSplitRoundedHeadGeometries(
    0.34,
    0.34,
    0.34,
    SOFT_HERO_SEGMENTS,
    0.058,
    0.17
  );
  const headEntries: CachedPivotMeshEntry[] = [
    { slot: 'headSide', geometry: sideGeo },
    { slot: 'headFront', geometry: frontGeo },
  ];
  const headBatch = new PivotMeshBatcher();
  const bandanaTails: CachedBandanaTailSpec[] = [];

  if (operatorId === 'kaplan') {
    const helmetHex = 0x2f383f;
    const helmetHiHex = 0x45515c;

    // Kavisli / oval miğfer kubbesi (ayakta ~1.796 m, eğik ~1.249 m)
    headBatch.addGeometry(
      new THREE.SphereGeometry(0.228, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      'gear',
      helmetHex,
      0,
      0.216,
      0.012,
      0,
      0,
      0,
      0.96,
      0.7,
      1.03
    );
    headBatch.addRoundedBox(0.39, 0.056, 0.395, 0.024, SOFT_DETAIL_SEGMENTS, 'gear', helmetHex, 0, 0.252, 0.012);
    headBatch.addRoundedBox(0.048, 0.132, 0.24, 0.02, SOFT_DETAIL_SEGMENTS, 'gear', helmetHex, -0.186, 0.22, 0.04);
    headBatch.addRoundedBox(0.048, 0.132, 0.24, 0.02, SOFT_DETAIL_SEGMENTS, 'gear', helmetHex, 0.186, 0.22, 0.04);
    headBatch.addRoundedBox(0.37, 0.132, 0.068, 0.024, SOFT_DETAIL_SEGMENTS, 'gear', helmetHex, 0, 0.215, 0.178);
    headBatch.addBox(0.115, 0.024, 0.23, 'gear', helmetHiHex, 0, 0.361, 0.012);
    headBatch.addBox(0.404, 0.032, 0.408, 'accent', null, 0, 0.278, 0.012);

    // Alında yuvarlatılmış çerçeveli taktik gözlük + füme cam vizör + yan kayışlar + siperlik
    headBatch.addRoundedBox(0.325, 0.1, 0.072, 0.024, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0, 0.305, -0.182, -0.14);
    headBatch.addBox(0.046, 0.046, 0.078, 'gear', gearMidHex, 0, 0.28, -0.188, -0.14);
    headBatch.addBox(0.282, 0.07, 0.042, 'goggleLens', null, 0, 0.307, -0.204, -0.14);
    headBatch.addBox(0.024, 0.042, 0.26, 'gear', gearDarkHex, -0.194, 0.294, -0.03);
    headBatch.addBox(0.024, 0.042, 0.26, 'gear', gearDarkHex, 0.194, 0.294, -0.03);
    headBatch.addBox(0.365, 0.026, 0.088, 'gear', gearDarkHex, 0, 0.248, -0.198, 0.08);

    // İki yanda yuvarlatılmış kulak koruyucular
    headBatch.addRoundedBox(0.068, 0.135, 0.115, 0.026, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, -0.194, 0.165, 0.02);
    headBatch.addBox(0.022, 0.078, 0.068, 'gear', gearMidHex, -0.22, 0.165, 0.02);
    headBatch.addRoundedBox(0.068, 0.135, 0.115, 0.026, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0.194, 0.165, 0.02);
    headBatch.addBox(0.022, 0.078, 0.068, 'gear', gearMidHex, 0.22, 0.165, 0.02);

    // Yumuşak çene kayışı + alt çene pedi
    headBatch.addBox(0.026, 0.175, 0.036, 'gear', gearDarkHex, -0.168, 0.084, -0.082, 0.65);
    headBatch.addBox(0.026, 0.175, 0.036, 'gear', gearDarkHex, 0.168, 0.084, -0.082, 0.65);
    headBatch.addBox(0.185, 0.034, 0.052, 'gear', gearDarkHex, 0, 0.012, -0.158);

    // Sol yanaktan öne uzanan ince boom mikrofon + kapsül ucu
    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.009, 0.009, 0.16, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.185,
      0.092,
      -0.072,
      Math.PI / 2 - 0.28,
      0,
      -0.1
    );
    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.128,
      0.068,
      -0.162,
      0,
      0.22,
      Math.PI / 2
    );
    headBatch.addGeometry(
      new THREE.CapsuleGeometry(0.014, 0.018, 2, 6),
      'gear',
      gearMidHex,
      -0.072,
      0.068,
      -0.174,
      0,
      0,
      Math.PI / 2
    );
  } else if (operatorId === 'tilki') {
    const hairDarkHex = 0x2a221e;
    const hairHiHex = 0x42352e;

    headBatch.addRoundedBox(0.35, 0.064, 0.35, 0.024, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.318, 0.008);
    headBatch.addRoundedBox(0.33, 0.12, 0.06, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.26, 0.158);
    headBatch.addRoundedBox(0.092, 0.048, 0.175, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, -0.088, 0.334, -0.018, 0.11, 0.06, 0.06);
    headBatch.addRoundedBox(0.102, 0.052, 0.185, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0.005, 0.338, -0.012, 0.09, 0, -0.03);
    headBatch.addRoundedBox(0.09, 0.048, 0.17, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, 0.095, 0.332, -0.016, 0.1, -0.06, -0.06);
    headBatch.addBox(0.082, 0.04, 0.1, 'fabric', hairDarkHex, -0.072, 0.328, -0.122, 0.2, 0.08, 0.04);
    headBatch.addBox(0.076, 0.038, 0.095, 'fabric', hairHiHex, 0.078, 0.326, -0.12, 0.18, -0.08, -0.05);

    // Kavisli ince kafa bandı + yumuşak üst yastık (ayakta ~1.796 m, eğik ~1.243 m)
    headBatch.addGeometry(
      new THREE.TorusGeometry(0.19, 0.011, 6, 14, Math.PI),
      'gear',
      gearMidHex,
      0,
      0.174,
      0.02
    );
    headBatch.addBox(0.135, 0.02, 0.04, 'gear', gearDarkHex, 0, 0.366, 0.02);

    // İki yanda yuvarlatılmış aktif kulaklıklar + takım rengi kapak vurgusu
    for (const side of [-1, 1] as const) {
      headBatch.addBox(0.026, 0.128, 0.108, 'gear', bootSoleHex, side * 0.168, 0.174, 0.02);
      headBatch.addRoundedBox(0.066, 0.138, 0.118, 0.028, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, side * 0.194, 0.174, 0.02);
      headBatch.addBox(0.024, 0.082, 0.072, 'accent', null, side * 0.222, 0.174, 0.02);
    }

    // Sol yanaktan ağza uzanan ince silindirik/kapsüllü boom mikrofon
    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.186,
      0.104,
      -0.07,
      Math.PI / 2 - 0.25,
      0,
      -0.1
    );
    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.007, 0.007, 0.115, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.126,
      0.082,
      -0.162,
      0,
      0.22,
      Math.PI / 2
    );
    headBatch.addGeometry(
      new THREE.CapsuleGeometry(0.013, 0.018, 2, 6),
      'gear',
      gearMidHex,
      -0.068,
      0.082,
      -0.175,
      0,
      0,
      Math.PI / 2
    );
  } else if (operatorId === 'kurt') {
    const hairDarkHex = 0x1f1916;
    const hairHiHex = 0x332924;

    headBatch.addRoundedBox(0.348, 0.058, 0.348, 0.024, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.32, 0.006);
    headBatch.addRoundedBox(0.12, 0.046, 0.15, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, -0.082, 0.343, -0.028, 0.08, 0.08, 0.08);
    headBatch.addRoundedBox(0.13, 0.048, 0.16, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, 0.072, 0.344, -0.01, 0.06, -0.1, -0.08);
    headBatch.addRoundedBox(0.145, 0.044, 0.14, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, -0.02, 0.344, 0.068, -0.09, 0.05, 0.05);
    headBatch.addBox(0.105, 0.036, 0.095, 'fabric', hairHiHex, 0.02, 0.335, -0.102, 0.16, -0.08, -0.04);

    // Alnı saran yuvarlatılmış takım rengi bandana + ensede yuvarlak düğüm
    headBatch.addRoundedBox(0.376, 0.074, 0.376, 0.026, SOFT_DETAIL_SEGMENTS, 'accent', null, 0, 0.275, 0);
    headBatch.addGeometry(
      new THREE.SphereGeometry(0.048, 8, 6),
      'accent',
      null,
      0,
      0.268,
      0.192,
      0,
      0,
      0,
      1.15,
      0.92,
      0.88
    );

    const makeTailGeometry = (h: number): THREE.BufferGeometry => {
      const raw = new RoundedBoxGeometry(0.048, h, 0.032, SOFT_DETAIL_SEGMENTS, 0.013);
      raw.clearGroups();
      const indexed = mergeVertices(raw, 1e-4);
      indexed.clearGroups();
      raw.dispose();
      return markSharedRigGeometry(indexed);
    };

    bandanaTails.push(
      {
        name: 'kurt-bandana-tail-left',
        geometry: makeTailGeometry(0.24),
        position: [-0.055, 0.16, 0.215],
        rotation: [0.26, 0, -0.12],
      },
      {
        name: 'kurt-bandana-tail-right',
        geometry: makeTailGeometry(0.28),
        position: [0.055, 0.14, 0.215],
        rotation: [0.32, 0, 0.14],
      }
    );
  } else {
    const beretHex = 0x262b34;
    const beardHex = 0x3a2c22;
    const beardHiHex = 0x524034;

    headBatch.addBox(0.362, 0.022, 0.362, 'gear', gearDarkHex, 0, 0.284, 0);
    headBatch.addBox(0.368, 0.042, 0.368, 'accent', null, 0, 0.302, 0);
    // Yana yatık kavisli yumuşak bere (ayakta ~1.797 m, eğik ~1.243 m)
    headBatch.addGeometry(
      new THREE.SphereGeometry(0.212, 12, 8),
      'fabric',
      beretHex,
      0.03,
      0.32,
      0.012,
      0.03,
      0,
      -0.12,
      1.04,
      0.24,
      0.96
    );
    headBatch.addGeometry(
      new THREE.SphereGeometry(0.08, 8, 6),
      'fabric',
      beretHex,
      0.168,
      0.312,
      0.014,
      0,
      0,
      -0.32,
      0.84,
      0.54,
      1.38
    );
    // Önde parlak metalik altın rozet
    headBatch.addBox(0.062, 0.062, 0.022, 'gear', gearDarkHex, -0.062, 0.334, -0.184, -0.1, 0.12, -0.06);
    headBatch.addBox(0.048, 0.048, 0.022, 'badge', null, -0.062, 0.334, -0.193, -0.1, 0.12, -0.06);

    // Yüze doğal oturan yuvarlatılmış 3D gür sakal, yanak geçişi, çene ucu & bıyık
    headBatch.addRoundedBox(0.356, 0.122, 0.088, 0.034, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0, 0.058, -0.156);
    headBatch.addRoundedBox(0.056, 0.115, 0.145, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, -0.162, 0.072, -0.078);
    headBatch.addRoundedBox(0.056, 0.115, 0.145, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0.162, 0.072, -0.078);
    headBatch.addRoundedBox(0.235, 0.072, 0.076, 0.028, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0, -0.004, -0.152);
    headBatch.addBox(0.228, 0.046, 0.042, 'fabric', beardHiHex, 0, 0.112, -0.182);
    headBatch.addBox(0.044, 0.05, 0.036, 'fabric', beardHiHex, -0.098, 0.094, -0.18, 0, 0, 0.22);
    headBatch.addBox(0.044, 0.05, 0.036, 'fabric', beardHiHex, 0.098, 0.094, -0.18, 0, 0, -0.22);
  }

  headEntries.push(...headBatch.buildEntries());

  // 4. Sol & Sağ Kollar (0.18 × 0.60 × 0.18 m, önkol statik kırılımı kol pivotunda birleştirilir; 3-5 draw call)
  const buildArmEntries = (side: -1 | 1): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();
    const forearmMatrix = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -0.285, 0),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(side === -1 ? 0.14 : 0.12, 0, side === -1 ? 0.08 : -0.05)
      ),
      new THREE.Vector3(1, 1, 1)
    );

    if (operatorId === 'kaplan') {
      batch.addRoundedBox(0.22, 0.175, 0.22, 0.045, SOFT_DETAIL_SEGMENTS, 'gear', gearMidHex, side * 0.01, -0.03, 0);
      batch.addBox(0.23, 0.042, 0.23, 'accent', null, side * 0.01, -0.132, 0);
      batch.addRoundedBox(0.172, 0.26, 0.172, 0.042, SOFT_HERO_SEGMENTS, 'limb', null, 0, -0.145, 0);
      batch.addGeometry(new THREE.SphereGeometry(0.082, 8, 6), 'gear', gearDarkHex, 0, -0.285, 0.006);

      batch.addRoundedBox(0.156, 0.2, 0.156, 0.038, SOFT_HERO_SEGMENTS, 'limb', null, 0, -0.105, 0, 0, 0, 0, forearmMatrix);
      batch.addBox(0.164, 0.038, 0.164, 'gear', gearMidHex, 0, -0.195, 0, 0, 0, 0, forearmMatrix);
      batch.addRoundedBox(0.142, 0.115, 0.145, 0.034, SOFT_DETAIL_SEGMENTS, 'gear', gloveHex, 0, -0.258, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.048, 0.06, 0.052, 'gear', gloveHex, -side * 0.064, -0.242, -0.032, 0, 0, 0, forearmMatrix);
    } else if (operatorId === 'tilki') {
      batch.addRoundedBox(0.192, 0.135, 0.198, 0.04, SOFT_DETAIL_SEGMENTS, 'gear', gearMidHex, side * 0.008, -0.025, 0);
      batch.addBox(0.202, 0.038, 0.208, 'accent', null, side * 0.008, -0.105, 0);
      batch.addRoundedBox(0.166, 0.255, 0.166, 0.04, SOFT_HERO_SEGMENTS, 'limb', null, 0, -0.145, 0);
      batch.addBox(0.176, 0.046, 0.176, 'fabric', vestHex, 0, -0.252, 0);
      batch.addGeometry(new THREE.SphereGeometry(0.076, 8, 6), 'fabric', skinHex, 0, -0.285, 0.005);

      batch.addRoundedBox(0.146, 0.195, 0.146, 0.038, SOFT_HERO_SEGMENTS, 'fabric', skinHex, 0, -0.102, 0, 0, 0, 0, forearmMatrix);
      if (side === -1) {
        batch.addBox(0.158, 0.034, 0.158, 'gear', gearDarkHex, 0, -0.172, 0, 0, 0, 0, forearmMatrix);
        batch.addBox(0.056, 0.042, 0.028, 'gear', gearMidHex, -0.074, -0.172, -0.02, 0, 0, 0, forearmMatrix);
        batch.addBox(0.036, 0.026, 0.012, 'watchGlass', null, -0.084, -0.172, -0.02, 0, 0, 0, forearmMatrix);
      } else {
        batch.addBox(0.154, 0.028, 0.154, 'gear', gearDarkHex, 0, -0.176, 0, 0, 0, 0, forearmMatrix);
      }
      batch.addRoundedBox(0.138, 0.082, 0.142, 0.03, SOFT_DETAIL_SEGMENTS, 'fabric', gloveHex, 0, -0.232, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.128, 0.046, 0.13, 'fabric', skinHex, 0, -0.286, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.044, 0.054, 0.048, 'fabric', skinHex, -side * 0.062, -0.242, -0.032, 0, 0, 0, forearmMatrix);
    } else if (operatorId === 'kurt') {
      batch.addGeometry(
        new THREE.SphereGeometry(0.094, 10, 8),
        'fabric',
        skinHex,
        side * 0.006,
        -0.028,
        0,
        0,
        0,
        0,
        1.02,
        1.06,
        1.0
      );
      batch.addRoundedBox(0.174, 0.255, 0.174, 0.046, SOFT_HERO_SEGMENTS, 'fabric', skinHex, 0, -0.148, 0);
      batch.addBox(0.19, 0.052, 0.19, 'accent', null, 0, -0.125, 0);
      batch.addGeometry(new THREE.SphereGeometry(0.08, 8, 6), 'fabric', skinHex, 0, -0.285, 0.005);

      batch.addRoundedBox(0.154, 0.185, 0.154, 0.04, SOFT_HERO_SEGMENTS, 'fabric', skinHex, 0, -0.098, 0, 0, 0, 0, forearmMatrix);
      batch.addBox(0.164, 0.056, 0.164, 'gear', gearDarkHex, 0, -0.178, 0, 0, 0, 0, forearmMatrix);
      batch.addBox(0.168, 0.024, 0.168, 'accent', null, 0, -0.178, 0, 0, 0, 0, forearmMatrix);
      batch.addRoundedBox(0.142, 0.082, 0.145, 0.03, SOFT_DETAIL_SEGMENTS, 'fabric', gloveHex, 0, -0.238, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.13, 0.044, 0.132, 'fabric', skinHex, 0, -0.288, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.046, 0.056, 0.05, 'fabric', skinHex, -side * 0.064, -0.244, -0.032, 0, 0, 0, forearmMatrix);
    } else {
      batch.addRoundedBox(0.258, 0.21, 0.256, 0.052, SOFT_DETAIL_SEGMENTS, 'gear', gearMidHex, side * 0.018, -0.028, 0);
      batch.addBox(0.225, 0.068, 0.228, 'gear', gearDarkHex, side * 0.018, 0.055, 0);
      batch.addBox(0.268, 0.046, 0.266, 'accent', null, side * 0.018, -0.138, 0);
      batch.addRoundedBox(0.178, 0.26, 0.178, 0.042, SOFT_HERO_SEGMENTS, 'limb', null, 0, -0.148, 0);
      batch.addGeometry(new THREE.SphereGeometry(0.088, 8, 6), 'gear', gearDarkHex, 0, -0.285, 0.006);
      batch.addBox(0.11, 0.11, 0.055, 'gear', gearMidHex, 0, -0.285, 0.072);

      batch.addRoundedBox(0.162, 0.2, 0.162, 0.038, SOFT_HERO_SEGMENTS, 'limb', null, 0, -0.105, 0, 0, 0, 0, forearmMatrix);
      batch.addBox(0.178, 0.076, 0.178, 'gear', gearMidHex, 0, -0.175, 0, 0, 0, 0, forearmMatrix);
      batch.addBox(0.182, 0.026, 0.182, 'gear', gearDarkHex, 0, -0.208, 0, 0, 0, 0, forearmMatrix);
      batch.addRoundedBox(0.15, 0.12, 0.152, 0.034, SOFT_DETAIL_SEGMENTS, 'gear', gloveHex, 0, -0.26, -0.004, 0, 0, 0, forearmMatrix);
      batch.addBox(0.125, 0.038, 0.042, 'gear', gearMidHex, 0, -0.262, -0.066, 0, 0, 0, forearmMatrix);
      batch.addBox(0.052, 0.062, 0.055, 'gear', gloveHex, -side * 0.068, -0.242, -0.032, 0, 0, 0, forearmMatrix);
    }

    return batch.buildEntries();
  };

  const built: CachedOperatorBodyGeometries = {
    leftLeg: buildLegEntries(-1),
    rightLeg: buildLegEntries(1),
    upperRoot: upperBatch.buildEntries(),
    head: headEntries,
    leftArm: buildArmEntries(-1),
    rightArm: buildArmEntries(1),
    bandanaTails,
  };
  operatorBodyGeometryCache.set(cacheKey, built);
  return built;
}

/**
 * 3P elde tutulan statik silah/bıçak/bomba parçalarını tek vertex-renkli mesh'te birleştirir;
 * namlu parlaması (muzzleFlash) varsa ayrı animasyonlu alt düğüm olarak korunur.
 */
function flattenStaticEquipmentGroup(
  group: THREE.Group,
  preserveChild?: THREE.Object3D
): void {
  group.updateMatrixWorld(true);
  const invRoot = group.matrixWorld.clone().invert();
  const relMatrix = new THREE.Matrix4();
  const collected: THREE.BufferGeometry[] = [];
  const toDisposeMeshes: THREE.Mesh[] = [];

  const isDescendantOfPreserved = (obj: THREE.Object3D): boolean => {
    if (!preserveChild) return false;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur === preserveChild) return true;
      cur = cur.parent;
    }
    return false;
  };

  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (isDescendantOfPreserved(obj)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat || !('color' in mat)) return;
    const colorHex = (mat as THREE.MeshStandardMaterial).color.getHex();
    relMatrix.multiplyMatrices(invRoot, obj.matrixWorld);
    collected.push(normalizeGeometryForMerge(obj.geometry.clone(), colorHex, relMatrix));
    toDisposeMeshes.push(obj);
  });

  if (collected.length === 0) return;

  for (let i = 0; i < toDisposeMeshes.length; i += 1) {
    const mesh = toDisposeMeshes[i];
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) {
      for (const m of mesh.material) m.dispose();
    } else {
      mesh.material.dispose();
    }
  }

  for (let i = group.children.length - 1; i >= 0; i -= 1) {
    const child = group.children[i];
    if (child !== preserveChild) {
      group.remove(child);
    }
  }

  const indexed = finalizeMergedGeometry(collected);
  if (!indexed) return;
  const mergedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.16,
  });
  group.add(new THREE.Mesh(indexed, mergedMat));
}

/**
 * Gerçek insan oranlı (1.80m ayakta / 1.25m eğilirken) eklemli yumuşak 3D pixel-art operatör rig'i.
 * - 4 benzersiz yumuşak 3D operatör (Kaplan miğfer+gözlük, Tilki dik saç+kulaklık/mikrofon, Kurt bandana+bağcık+açık kaslı kol, Şahin bere+sakal+ağır omuzluk)
 * - Katmanlı yuvarlatılmış 3D hücum yeleği, 3'lü şarjör cebi, omuzluk, dizlik, yuvarlatılmış burunlu taktik bot & 32×32 dijital kamuflaj
 * - 3P elde Barrett M82 (sniper) dahil tüm 5 ateşli silah + Taktik Bıçak + El Bombası
 * - 3.0 sn doğuş koruması kalkanı & 2.20 sn 3P ölümde yere devrilme
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly team: TeamId;
  public readonly operatorId: OperatorId;
  public readonly isTeammate: boolean;
  public readonly isBot: boolean;

  private readonly upperRoot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly weaponSocket = new THREE.Group();
  private readonly shieldMesh: THREE.Mesh;
  private readonly shieldMaterial: THREE.MeshBasicMaterial;
  private readonly trackedMaterials: TrackedMaterial[] = [];
  private readonly bodyMaterials: Partial<Record<BodyMaterialSlot, THREE.MeshStandardMaterial>> = {};
  private readonly weaponMeshes: Record<FirearmId, ReturnType<typeof buildWeaponMesh>>;
  private readonly knifeMesh: ReturnType<typeof buildKnifeMesh>;
  private readonly grenadeMesh: ReturnType<typeof buildGrenadeMesh>;
  private readonly nameplate: THREE.Sprite | null;
  private bandanaTailLeft: THREE.Mesh | null = null;
  private bandanaTailRight: THREE.Mesh | null = null;
  private visualStyle: VisualStyle = 'stylized';
  private shadowsEnabled = false;

  private currentWeapon: WeaponId = 'rifle';
  private currentSlot: EquipmentSlot = 'primary';
  private crouchBlend = 0;
  private walkPhase = 0;
  private hitFlashRemaining = 0;
  private muzzleFlashRemaining = 0;
  private meleeSwingRemaining = 0;
  private shieldPulse = 0;

  // 3P ölüm devrilme durumu
  private prevAlive: boolean | null = null;
  private deathFallActive = false;
  private deathFallElapsedSec = 0;
  private deathFallSide: 1 | -1 = 1;
  private deathBaseX = 0;
  private deathBaseY = 0;
  private deathBaseZ = 0;
  private deathYaw = 0;
  private lastAliveX = 0;
  private lastAliveY = 0;
  private lastAliveZ = 0;
  private lastAliveYaw = 0;

  constructor(
    atlas: TextureAtlas,
    team: TeamId,
    nickname: string,
    isTeammate: boolean,
    isBot = false,
    operatorId: OperatorId = DEFAULT_OPERATOR_ID,
    visualStyle: VisualStyle = 'stylized',
    shadowsEnabled = false
  ) {
    this.team = team;
    this.operatorId = operatorId;
    this.isTeammate = isTeammate;
    this.isBot = isBot;
    this.visualStyle = visualStyle;
    this.shadowsEnabled = shadowsEnabled;
    const skin = atlas.getTeamSkin(team, operatorId, visualStyle);

    const isRed = team === 'red';
    const accentHex =
      visualStyle === 'stylized'
        ? isRed
          ? 0xf04438
          : 0x3b82f6
        : isRed
          ? 0xda463e
          : 0x3b82f6;
    const rimEmissiveHex =
      visualStyle === 'stylized'
        ? isRed
          ? 0x662220
          : 0x1d4378
        : isRed
          ? 0x351414
          : 0x12223c;

    this.buildSoftOperatorBody(operatorId, team, skin, {
      accentHex,
      rimEmissiveHex,
    });

    // 3P Silah & Ekipman Yuvası (DESIGN_SYSTEM.md §5.1 — Barrett M82 dahil; statik parçalar tek draw call'da birleştirilir)
    this.weaponSocket.position.set(0.24, 1.18, -0.36);
    this.weaponMeshes = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
      sniper: buildWeaponMesh('sniper'),
      pistol: buildWeaponMesh('pistol'),
    };
    for (const id of ALL_FIREARM_IDS) {
      flattenStaticEquipmentGroup(this.weaponMeshes[id].group, this.weaponMeshes[id].muzzleFlash);
    }
    this.weaponMeshes.pistol.group.scale.setScalar(1.15);
    this.weaponMeshes.pistol.group.position.set(0.04, 0.01, -0.02);
    this.weaponMeshes.sniper.group.scale.setScalar(0.95);
    this.weaponMeshes.sniper.group.position.set(0, 0.01, -0.04);

    for (const id of ALL_FIREARM_IDS) {
      this.weaponMeshes[id].group.visible = id === this.currentWeapon;
      this.weaponSocket.add(this.weaponMeshes[id].group);
    }

    this.knifeMesh = buildKnifeMesh();
    flattenStaticEquipmentGroup(this.knifeMesh.group);
    this.knifeMesh.group.scale.setScalar(1.25);
    this.knifeMesh.group.position.set(0.06, -0.02, -0.04);
    this.knifeMesh.group.rotation.set(0.2, 0.1, 0);
    this.knifeMesh.group.visible = false;
    this.weaponSocket.add(this.knifeMesh.group);

    this.grenadeMesh = buildGrenadeMesh(false);
    flattenStaticEquipmentGroup(this.grenadeMesh.group);
    this.grenadeMesh.group.scale.setScalar(1.35);
    this.grenadeMesh.group.position.set(0.06, 0.0, -0.02);
    this.grenadeMesh.group.visible = false;
    this.weaponSocket.add(this.grenadeMesh.group);

    this.upperRoot.add(this.leftArmPivot, this.rightArmPivot, this.weaponSocket);

    // 3.0 sn Doğuş Koruması yarı saydam kalkan kutusu
    this.shieldMaterial = new THREE.MeshBasicMaterial({
      color: 0x67ceff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.9, 0.86),
      this.shieldMaterial
    );
    this.shieldMesh.position.y = 0.95;
    this.shieldMesh.visible = false;
    this.shieldMesh.castShadow = false;
    this.shieldMesh.receiveShadow = false;
    this.root.add(this.shieldMesh);

    if (isTeammate) {
      this.nameplate = createNameplateSprite(nickname, team, isBot);
      this.nameplate.position.set(0, 2.1, 0);
      this.nameplate.castShadow = false;
      this.nameplate.receiveShadow = false;
      this.root.add(this.nameplate);
    } else {
      this.nameplate = null;
    }

    this.setVisualStyle(visualStyle, atlas, shadowsEnabled);
  }

  public getVisualStyle(): VisualStyle {
    return this.visualStyle;
  }

  public getShadowsEnabled(): boolean {
    return this.shadowsEnabled;
  }

  /**
   * VISUAL_STYLE_V1_5_0.md §3.3:
   * Maç veya Poligon sırasında pozisyon/animasyon sıfırlamadan `'stylized'` <-> `'classic'`
   * doku, malzeme (roughness/metalness/emissive) ve gölge bayraklarını canlı günceller.
   */
  public setVisualStyle(
    style: VisualStyle,
    atlas: TextureAtlas,
    shadowsEnabled: boolean
  ): void {
    this.visualStyle = style;
    const effectiveShadows = style === 'stylized' && shadowsEnabled;
    this.shadowsEnabled = effectiveShadows;

    const skin = atlas.getTeamSkin(this.team, this.operatorId, style);
    const isRed = this.team === 'red';
    const isStylized = style === 'stylized';

    const accentHex = isStylized
      ? isRed
        ? 0xf04438
        : 0x3b82f6
      : isRed
        ? 0xda463e
        : 0x3b82f6;
    const rimEmissiveHex = isStylized
      ? isRed
        ? 0x662220
        : 0x1d4378
      : isRed
        ? 0x351414
        : 0x12223c;

    const applyMat = (
      slot: BodyMaterialSlot,
      opts: {
        map?: THREE.CanvasTexture;
        colorHex?: number;
        roughness: number;
        metalness: number;
        emissiveHex: number;
        emissiveIntensity: number;
      }
    ): void => {
      const mat = this.bodyMaterials[slot];
      if (!mat) return;
      if (opts.map !== undefined && mat.map !== opts.map) {
        mat.map = opts.map;
        mat.needsUpdate = true;
      }
      if (opts.colorHex !== undefined) {
        mat.color.setHex(opts.colorHex);
      }
      mat.roughness = opts.roughness;
      mat.metalness = opts.metalness;
      if (this.hitFlashRemaining <= 0) {
        mat.emissive.setHex(opts.emissiveHex);
        mat.emissiveIntensity = opts.emissiveIntensity;
      }
      for (let i = 0; i < this.trackedMaterials.length; i += 1) {
        if (this.trackedMaterials[i].material === mat) {
          this.trackedMaterials[i].baseEmissiveHex = opts.emissiveHex;
          this.trackedMaterials[i].baseEmissiveIntensity = opts.emissiveIntensity;
          break;
        }
      }
    };

    const clothRoughness = 0.82;
    const clothMetalness = isStylized ? 0.02 : 0.06;
    const clothEmissiveInt = isStylized ? 0.22 : 0.09;

    applyMat('pants', {
      map: skin.pants,
      roughness: clothRoughness,
      metalness: clothMetalness,
      emissiveHex: rimEmissiveHex,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('torso', {
      map: skin.torso,
      roughness: clothRoughness,
      metalness: clothMetalness,
      emissiveHex: rimEmissiveHex,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('limb', {
      map: skin.limb,
      roughness: clothRoughness,
      metalness: clothMetalness,
      emissiveHex: rimEmissiveHex,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('fabric', {
      roughness: clothRoughness,
      metalness: clothMetalness,
      emissiveHex: rimEmissiveHex,
      emissiveIntensity: isStylized ? 0.2 : 0.08,
    });
    applyMat('headSide', {
      map: skin.headSide,
      roughness: isStylized ? 0.8 : 0.82,
      metalness: isStylized ? 0.01 : 0.06,
      emissiveHex: isStylized ? 0x3d2a20 : 0x1a1412,
      emissiveIntensity: isStylized ? 0.16 : 0.08,
    });
    applyMat('headFront', {
      map: skin.headFront,
      roughness: isStylized ? 0.8 : 0.82,
      metalness: isStylized ? 0.01 : 0.06,
      emissiveHex: isStylized ? 0x3d2a20 : 0x1f1713,
      emissiveIntensity: isStylized ? 0.16 : 0.1,
    });
    applyMat('gear', {
      roughness: 0.58,
      metalness: isStylized ? 0.12 : 0.18,
      emissiveHex: rimEmissiveHex,
      emissiveIntensity: isStylized ? 0.16 : 0.08,
    });
    applyMat('accent', {
      colorHex: accentHex,
      roughness: isStylized ? 0.44 : 0.48,
      metalness: isStylized ? 0.04 : 0.12,
      emissiveHex: accentHex,
      emissiveIntensity: isStylized ? 0.34 : 0.24,
    });
    applyMat('goggleLens', {
      roughness: isStylized ? 0.16 : 0.18,
      metalness: isStylized ? 0.52 : 0.45,
      emissiveHex: 0x0f1824,
      emissiveIntensity: isStylized ? 0.08 : 0.1,
    });
    applyMat('watchGlass', {
      roughness: isStylized ? 0.16 : 0.18,
      metalness: isStylized ? 0.52 : 0.45,
      emissiveHex: 0x0f1824,
      emissiveIntensity: isStylized ? 0.08 : 0.1,
    });
    applyMat('badge', {
      colorHex: isStylized ? 0xf8c33a : 0xfbbf24,
      roughness: isStylized ? 0.26 : 0.24,
      metalness: 0.78,
      emissiveHex: isStylized ? 0xf8c33a : 0xfbbf24,
      emissiveIntensity: isStylized ? 0.24 : 0.18,
    });

    // Gölge bayrakları: stylized modda karakter zemine net gölge atar (castShadow),
    // gölgede kararmamak için receiveShadow = false; kalkan ve nameplate daima false/false
    const muzzleFlashSet = new Set<THREE.Object3D>();
    for (const id of ALL_FIREARM_IDS) {
      muzzleFlashSet.add(this.weaponMeshes[id].muzzleFlash);
    }
    const isInsideMuzzleFlash = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (muzzleFlashSet.has(cur)) return true;
        cur = cur.parent;
      }
      return false;
    };

    const bodyGroups = [this.leftLegPivot, this.rightLegPivot, this.upperRoot];
    for (let g = 0; g < bodyGroups.length; g += 1) {
      bodyGroups[g].traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const allowShadow = effectiveShadows && !isInsideMuzzleFlash(obj);
        obj.castShadow = allowShadow;
        obj.receiveShadow = false;
      });
    }

    this.shieldMesh.castShadow = false;
    this.shieldMesh.receiveShadow = false;
    if (this.nameplate) {
      this.nameplate.castShadow = false;
      this.nameplate.receiveShadow = false;
    }
  }

  /**
   * Tüm 4 operatör (Kaplan, Tilki, Kurt, Şahin) için ortak köşeleri yuvarlatılmış, kavisli yumuşak 3D gövde.
   * Gövde geometrileri `${operatorId}:${team}` önbelleğinden paylaşılır; malzemeler hit flash için rig'e özeldir.
   */
  private buildSoftOperatorBody(
    operatorId: OperatorId,
    team: TeamId,
    skin: CharacterSkinTextures,
    palette: {
      accentHex: number;
      rimEmissiveHex: number;
    }
  ): void {
    const { accentHex, rimEmissiveHex } = palette;

    const makeTexturedStdMat = (
      map: THREE.CanvasTexture,
      roughness = 0.82,
      metalness = 0.06,
      emissiveHex = rimEmissiveHex,
      emissiveIntensity = 0.09
    ): THREE.MeshStandardMaterial => {
      const mat = new THREE.MeshStandardMaterial({
        map,
        roughness,
        metalness,
        emissive: emissiveHex,
        emissiveIntensity,
      });
      this.trackedMaterials.push({
        material: mat,
        baseEmissiveHex: emissiveHex,
        baseEmissiveIntensity: emissiveIntensity,
      });
      return mat;
    };

    const makeVertexColorStdMat = (
      roughness: number,
      metalness: number,
      emissiveHex = rimEmissiveHex,
      emissiveIntensity = 0.08
    ): THREE.MeshStandardMaterial => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness,
        metalness,
        emissive: emissiveHex,
        emissiveIntensity,
      });
      this.trackedMaterials.push({
        material: mat,
        baseEmissiveHex: emissiveHex,
        baseEmissiveIntensity: emissiveIntensity,
      });
      return mat;
    };

    const makeColorStdMat = (
      colorHex: number,
      roughness: number,
      metalness: number,
      emissiveHex = rimEmissiveHex,
      emissiveIntensity = 0.08
    ): THREE.MeshStandardMaterial => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness,
        metalness,
        emissive: emissiveHex,
        emissiveIntensity,
      });
      this.trackedMaterials.push({
        material: mat,
        baseEmissiveHex: emissiveHex,
        baseEmissiveIntensity: emissiveIntensity,
      });
      return mat;
    };

    const materials: Partial<Record<BodyMaterialSlot, THREE.MeshStandardMaterial>> = {
      pants: makeTexturedStdMat(skin.pants, 0.82, 0.06),
      torso: makeTexturedStdMat(skin.torso, 0.82, 0.06),
      headSide: makeTexturedStdMat(skin.headSide, 0.82, 0.06, 0x1a1412, 0.08),
      headFront: makeTexturedStdMat(skin.headFront, 0.82, 0.06, 0x1f1713, 0.1),
      fabric: makeVertexColorStdMat(0.82, 0.06),
      gear: makeVertexColorStdMat(0.58, 0.18),
      accent: makeColorStdMat(accentHex, 0.48, 0.12, accentHex, 0.24),
    };
    if (operatorId !== 'kurt') {
      materials.limb = makeTexturedStdMat(skin.limb, 0.82, 0.06);
    }
    if (operatorId === 'kaplan') {
      materials.goggleLens = makeColorStdMat(0x2c3846, 0.18, 0.45, 0x0f1824, 0.1);
    } else if (operatorId === 'tilki') {
      materials.watchGlass = makeColorStdMat(0x2c3846, 0.18, 0.45, 0x0f1824, 0.1);
    } else if (operatorId === 'sahin') {
      materials.badge = makeColorStdMat(0xfbbf24, 0.24, 0.78, 0xfbbf24, 0.18);
    }
    Object.assign(this.bodyMaterials, materials);

    const cached = getOrCreateOperatorBodyGeometries(operatorId, team);

    const attachEntries = (
      pivot: THREE.Group,
      entries: CachedPivotMeshEntry[]
    ): void => {
      for (let i = 0; i < entries.length; i += 1) {
        const entry = entries[i];
        const mat = materials[entry.slot];
        if (!mat) continue;
        pivot.add(new THREE.Mesh(entry.geometry, mat));
      }
    };

    this.leftLegPivot.position.set(-0.13, 0.8, 0);
    attachEntries(this.leftLegPivot, cached.leftLeg);

    this.rightLegPivot.position.set(0.13, 0.8, 0);
    attachEntries(this.rightLegPivot, cached.rightLeg);

    this.root.add(this.leftLegPivot, this.rightLegPivot, this.upperRoot);

    attachEntries(this.upperRoot, cached.upperRoot);

    this.headPivot.position.set(0, 1.42, 0);
    attachEntries(this.headPivot, cached.head);

    const accentMat = materials.accent!;
    for (let i = 0; i < cached.bandanaTails.length; i += 1) {
      const spec = cached.bandanaTails[i];
      const mesh = new THREE.Mesh(spec.geometry, accentMat);
      mesh.name = spec.name;
      mesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
      mesh.rotation.set(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
      this.headPivot.add(mesh);
      if (spec.name === 'kurt-bandana-tail-left') {
        this.bandanaTailLeft = mesh;
      } else if (spec.name === 'kurt-bandana-tail-right') {
        this.bandanaTailRight = mesh;
      }
    }

    this.upperRoot.add(this.headPivot);

    this.leftArmPivot.position.set(-0.34, 1.36, 0);
    attachEntries(this.leftArmPivot, cached.leftArm);
    this.leftArmPivot.rotation.set(1.05, 0, -0.25);

    this.rightArmPivot.position.set(0.34, 1.36, 0);
    attachEntries(this.rightArmPivot, cached.rightArm);
    this.rightArmPivot.rotation.set(1.15, 0, 0.05);
  }

  public setWeapon(weaponId: WeaponId): void {
    this.setEquipment(weaponId, this.currentSlot);
  }

  public setEquipment(weaponId: WeaponId, activeSlot: EquipmentSlot): void {
    if (this.currentWeapon === weaponId && this.currentSlot === activeSlot) return;

    for (const id of ALL_FIREARM_IDS) {
      this.weaponMeshes[id].muzzleFlash.visible = false;
    }
    this.currentWeapon = weaponId;
    this.currentSlot = activeSlot;

    for (const id of ALL_FIREARM_IDS) {
      this.weaponMeshes[id].group.visible =
        (activeSlot === 'primary' && id === weaponId) ||
        (activeSlot === 'pistol' && id === 'pistol');
    }
    this.knifeMesh.group.visible = activeSlot === 'knife';
    this.grenadeMesh.group.visible = activeSlot === 'grenade';
  }

  public isDeathFallActive(): boolean {
    return this.deathFallActive;
  }

  public resetDeathFall(): void {
    this.deathFallActive = false;
    this.deathFallElapsedSec = 0;
    this.root.rotation.set(0, this.lastAliveYaw, 0);
    this.root.scale.set(1, 1, 1);
    this.leftArmPivot.rotation.set(1.05, 0, -0.25);
    this.rightArmPivot.rotation.set(1.15, 0, 0.05);
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.headPivot.rotation.set(0, 0, 0);
    this.weaponSocket.visible = true;
    if (this.nameplate) {
      this.nameplate.visible = true;
    }
  }

  private startDeathFall(x: number, y: number, z: number, yaw: number): void {
    this.deathFallActive = true;
    this.deathFallElapsedSec = 0;
    this.deathBaseX = x;
    this.deathBaseY = y;
    this.deathBaseZ = z;
    this.deathYaw = yaw;
    this.deathFallSide = Math.sin(yaw * 3.7 + x * 1.3 + z * 0.7) >= 0 ? 1 : -1;

    this.weaponSocket.visible = false;
    this.shieldMesh.visible = false;
    if (this.nameplate) {
      this.nameplate.visible = false;
    }
    for (const id of ALL_FIREARM_IDS) {
      this.weaponMeshes[id].muzzleFlash.visible = false;
    }
    this.root.visible = true;
  }

  public triggerHitFlash(): void {
    this.hitFlashRemaining = 0.09; // 90 ms
    for (let i = 0; i < this.trackedMaterials.length; i += 1) {
      const m = this.trackedMaterials[i].material;
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 0.65;
    }
  }

  public triggerMuzzleFlash(): void {
    if (this.currentSlot !== 'primary' && this.currentSlot !== 'pistol') return;
    const firearmId: FirearmId =
      this.currentSlot === 'pistol' ? 'pistol' : this.currentWeapon;
    this.muzzleFlashRemaining = firearmId === 'sniper' ? 0.075 : 0.05;
    const flash = this.weaponMeshes[firearmId].muzzleFlash;
    flash.visible = true;
    flash.rotation.z = Math.random() * Math.PI * 2;
  }

  public triggerMeleeSwing(): void {
    this.meleeSwingRemaining = MELEE_3P_SWING_DURATION_SEC;
  }

  public update(
    dt: number,
    pose: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      pitch: number;
      speedHoriz: number;
      isCrouching: boolean;
      isGrounded: boolean;
      isAlive: boolean;
      awaitingDeploy?: boolean;
      spawnProtected: boolean;
    }
  ): void {
    // 90 ms hit flash sönümü ölüm düşüşünde de baz emissive değerlerine döner
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= dt;
      if (this.hitFlashRemaining <= 0) {
        for (let i = 0; i < this.trackedMaterials.length; i += 1) {
          const entry = this.trackedMaterials[i];
          entry.material.emissive.setHex(entry.baseEmissiveHex);
          entry.material.emissiveIntensity = entry.baseEmissiveIntensity;
        }
      }
    }

    if (!pose.isAlive) {
      if (this.prevAlive === true && !pose.awaitingDeploy) {
        this.startDeathFall(
          this.lastAliveX,
          this.lastAliveY,
          this.lastAliveZ,
          this.lastAliveYaw
        );
      }
      this.prevAlive = false;

      if (this.deathFallActive) {
        this.deathFallElapsedSec += dt;
        const fall = evaluateDeathFall3P(this.deathFallElapsedSec, this.deathFallSide);
        this.root.visible = fall.visible;

        if (fall.finished) {
          this.resetDeathFall();
          this.root.visible = false;
          return;
        }

        this.root.position.set(
          this.deathBaseX,
          this.deathBaseY + fall.yOffset,
          this.deathBaseZ
        );
        this.root.rotation.set(0, this.deathYaw, fall.tiltRad);
        this.root.scale.set(1, fall.scaleY, 1);

        this.upperRoot.position.y = 0;
        this.upperRoot.rotation.x = 0;
        this.leftLegPivot.scale.y = 1;
        this.rightLegPivot.scale.y = 1;
        this.leftLegPivot.position.y = 0.8;
        this.rightLegPivot.position.y = 0.8;
        this.leftLegPivot.rotation.set(0, 0, fall.leftLegRoll);
        this.rightLegPivot.rotation.set(0, 0, fall.rightLegRoll);
        this.leftArmPivot.rotation.set(0.35, 0, fall.leftArmRoll);
        this.rightArmPivot.rotation.set(0.35, 0, fall.rightArmRoll);
        this.headPivot.rotation.set(fall.headPitch, 0, 0);
        return;
      }

      this.root.visible = false;
      return;
    }

    if (this.deathFallActive) {
      this.resetDeathFall();
    }
    this.prevAlive = true;
    this.lastAliveX = pose.x;
    this.lastAliveY = pose.y;
    this.lastAliveZ = pose.z;
    this.lastAliveYaw = pose.yaw;

    this.root.visible = true;
    this.root.scale.set(1, 1, 1);
    this.root.position.set(pose.x, pose.y, pose.z);
    this.root.rotation.set(0, pose.yaw, 0);
    this.weaponSocket.visible = true;
    if (this.nameplate) {
      this.nameplate.visible = true;
    }

    // 120 ms yumuşak eğilme geçişi (1.80m <-> 1.25m)
    const targetCrouch = pose.isCrouching ? 1 : 0;
    const blendStep = Math.min(1, dt / 0.12);
    this.crouchBlend += (targetCrouch - this.crouchBlend) * blendStep;

    const legScaleY = 1 - this.crouchBlend * 0.44;
    this.leftLegPivot.scale.y = legScaleY;
    this.rightLegPivot.scale.y = legScaleY;
    this.leftLegPivot.position.y = 0.8 * legScaleY;
    this.rightLegPivot.position.y = 0.8 * legScaleY;

    // Yürüme / yavaş yürüme / zıplama bacak ve gövde animasyonu
    let torsoBob = 0;
    if (!pose.isGrounded) {
      this.leftLegPivot.rotation.set(0.35, 0, 0);
      this.rightLegPivot.rotation.set(-0.25, 0, 0);
    } else if (pose.speedHoriz > 0.35) {
      const speedRatio = Math.min(1.15, pose.speedHoriz / 5.5);
      const freq = 9 * (0.6 + 0.4 * speedRatio);
      this.walkPhase += dt * freq;
      const amp = 0.55 * (0.55 + 0.45 * speedRatio) * (1 - this.crouchBlend * 0.55);
      const swing = Math.sin(this.walkPhase) * amp;
      this.leftLegPivot.rotation.set(swing + this.crouchBlend * 0.22, 0, 0);
      this.rightLegPivot.rotation.set(-swing - this.crouchBlend * 0.14, 0, 0);
      torsoBob =
        Math.abs(Math.sin(this.walkPhase)) * 0.028 * speedRatio * (1 - this.crouchBlend * 0.4);
    } else {
      this.leftLegPivot.rotation.set(this.crouchBlend * 0.28, 0, 0);
      this.rightLegPivot.rotation.set(-this.crouchBlend * 0.18, 0, 0);
    }

    // Kurt bandana bağcıkları hareketle hafif salınır
    if (this.bandanaTailLeft && this.bandanaTailRight) {
      const moveRatio = Math.min(1, pose.speedHoriz / 5.5);
      const sway = Math.sin(this.walkPhase * 1.1) * 0.16 * moveRatio;
      const lift = 0.26 + 0.28 * moveRatio;
      this.bandanaTailLeft.rotation.set(lift + sway, 0, -0.12 - sway * 0.4);
      this.bandanaTailRight.rotation.set(lift + 0.06 - sway, 0, 0.14 + sway * 0.4);
    }

    this.upperRoot.position.y = -CROUCH_DROP_Y * this.crouchBlend + torsoBob;
    this.upperRoot.rotation.x = CROUCH_TORSO_TILT_X * this.crouchBlend;

    // Kafa ve silah nişan pitch takibi (±0.55 rad)
    const clampedHeadPitch = Math.max(-0.55, Math.min(0.55, pose.pitch));
    this.headPivot.rotation.set(clampedHeadPitch, 0, 0);

    // 3P Bıçak savurma kol animasyonu (280 ms)
    let rightArmRotX = 1.15 + clampedHeadPitch * 0.5;
    let rightArmRotY = 0;
    let socketRotY = 0;
    if (this.meleeSwingRemaining > 0) {
      this.meleeSwingRemaining = Math.max(0, this.meleeSwingRemaining - dt);
      const p = 1 - this.meleeSwingRemaining / MELEE_3P_SWING_DURATION_SEC;
      if (p < 0.28) {
        const t = p / 0.28;
        rightArmRotX = 1.15 + 0.9 * t;
        rightArmRotY = -0.2 * t;
      } else if (p < 0.65) {
        const t = (p - 0.28) / 0.37;
        rightArmRotX = 2.05 - 1.2 * t;
        rightArmRotY = -0.2 - 0.35 * t;
        socketRotY = 0.75 * t;
      } else {
        const t = (p - 0.65) / 0.35;
        rightArmRotX = 0.85 + 0.3 * t;
        rightArmRotY = -0.55 * (1 - t);
        socketRotY = 0.75 * (1 - t);
      }
    }

    this.weaponSocket.rotation.set(clampedHeadPitch * 0.65, socketRotY, 0);
    this.rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, 0.05);
    this.leftArmPivot.rotation.set(1.05 + clampedHeadPitch * 0.5, 0, -0.25);

    if (this.nameplate) {
      this.nameplate.position.y = 2.1 - CROUCH_DROP_Y * this.crouchBlend;
    }

    // 3.0 sn doğuş koruması kalkanı
    this.shieldMesh.visible = pose.spawnProtected;
    if (pose.spawnProtected) {
      this.shieldPulse += dt * 7;
      const shieldHeightScale = 1 - this.crouchBlend * 0.29;
      this.shieldMesh.scale.y = shieldHeightScale;
      this.shieldMesh.position.y = 0.95 * shieldHeightScale;
      this.shieldMaterial.opacity = 0.2 + Math.sin(this.shieldPulse) * 0.07;
    }

    // 3P namlu parlaması sönümü
    if (this.muzzleFlashRemaining > 0) {
      this.muzzleFlashRemaining -= dt;
      if (this.muzzleFlashRemaining <= 0) {
        for (const id of ALL_FIREARM_IDS) {
          this.weaponMeshes[id].muzzleFlash.visible = false;
        }
      }
    }
  }

  public dispose(): void {
    const disposedMaterials = new Set<THREE.Material>();
    this.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.geometry.userData?.sharedRigGeometry) {
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!disposedMaterials.has(mat)) {
          mat.dispose();
          disposedMaterials.add(mat);
        }
      }
    });
    for (let i = 0; i < this.trackedMaterials.length; i += 1) {
      const mat = this.trackedMaterials[i].material;
      if (!disposedMaterials.has(mat)) {
        mat.dispose();
        disposedMaterials.add(mat);
      }
    }
    if (!disposedMaterials.has(this.shieldMaterial)) {
      this.shieldMaterial.dispose();
      disposedMaterials.add(this.shieldMaterial);
    }
    if (this.nameplate) {
      this.nameplate.material.map?.dispose();
      this.nameplate.material.dispose();
    }
  }
}
