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
  type HeliIntroPhase,
  type OperatorId,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { evaluateDeathFall3P } from './equipment.ts';
import {
  animateFlagClothGeometry,
  createCtfFlagClothTexture,
} from './CtfFlagVisuals.ts';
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
): THREE.Sprite | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') {
    return null;
  }
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');
  if (
    !ctx ||
    typeof ctx.clearRect !== 'function' ||
    typeof ctx.beginPath !== 'function' ||
    typeof ctx.roundRect !== 'function' ||
    typeof ctx.moveTo !== 'function' ||
    typeof ctx.lineTo !== 'function' ||
    typeof ctx.closePath !== 'function' ||
    typeof ctx.fill !== 'function' ||
    typeof ctx.stroke !== 'function' ||
    typeof ctx.measureText !== 'function' ||
    typeof ctx.fillText !== 'function'
  ) {
    return null;
  }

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
const LANDING_SUSPENSION_DURATION_SEC = 0.18;
const PELVIS_STANDING_Y = 0.8;
const PELVIS_CROUCH_Y = 0.44;
const UPPER_CROUCH_OFFSET_Y = -0.106;
const UPPER_CROUCH_TILT_X = -0.52;
const NAMEPLATE_CROUCH_DROP_Y = 0.548;
const JOINT_SMOOTH_RATE = 16;

const ALL_FIREARM_IDS: readonly FirearmId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
] as const;

export interface CharacterRigHeliIntroState {
  active: boolean;
  phase: HeliIntroPhase;
  ropeGripActive: boolean;
  landingImpact01: number;
}

export interface CharacterRigPoseInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speedHoriz: number;
  /** Opsiyonel dünya hız vektörü (verilirse lokal forwardSpeed & strafeSpeed hesaplanır) */
  vx?: number;
  vz?: number;
  isCrouching: boolean;
  isGrounded: boolean;
  isAlive: boolean;
  awaitingDeploy?: boolean;
  spawnProtected: boolean;
  /** Helikopter inişi aktifken 3P halat tutuş & iniş esneme durumu */
  heliIntro?: CharacterRigHeliIntroState;
}

interface TrackedMaterial {
  material: THREE.MeshStandardMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
}

const SOFT_HERO_SEGMENTS = 2;
const SOFT_DETAIL_SEGMENTS = 1;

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
  leftHip: CachedPivotMeshEntry[];
  leftKnee: CachedPivotMeshEntry[];
  rightHip: CachedPivotMeshEntry[];
  rightKnee: CachedPivotMeshEntry[];
  upperRoot: CachedPivotMeshEntry[];
  head: CachedPivotMeshEntry[];
  leftShoulder: CachedPivotMeshEntry[];
  leftElbow: CachedPivotMeshEntry[];
  rightShoulder: CachedPivotMeshEntry[];
  rightElbow: CachedPivotMeshEntry[];
  bandanaTails: CachedBandanaTailSpec[];
}

const operatorBodyGeometryCache = new Map<string, CachedOperatorBodyGeometries>();

const _mergeMatrix = new THREE.Matrix4();
const _mergePos = new THREE.Vector3();
const _mergeEuler = new THREE.Euler();
const _mergeQuat = new THREE.Quaternion();
const _mergeScale = new THREE.Vector3();
const _mergeColor = new THREE.Color();

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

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

/**
 * Klasik mod için 6 yüzlü yuvarlatılmış küp kafayı 5 yan/arka yüz (headSide) ve
 * -Z ön yüz (headFront) olarak ayırır.
 */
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

/**
 * Stilize (v1.7.0) mod için elipsoid oval kafa (SphereGeometry(0.178, 14, 10), ölçek 0.90/1.04/0.94):
 * -Z yüz yarımküresini headFront dokusuna düzlemsel UV ile, yan/arka/tepeyi headSide dokusuna ayırır.
 */
function createSplitOvalHeadGeometries(
  radius: number,
  widthSegs: number,
  heightSegs: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  offsetY: number
): { sideGeo: THREE.BufferGeometry; frontGeo: THREE.BufferGeometry } {
  const sphere = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  sphere.scale(scaleX, scaleY, scaleZ);
  sphere.translate(0, offsetY, 0);
  const nonIdx = sphere.toNonIndexed();
  sphere.dispose();

  const pos = nonIdx.attributes.position as THREE.BufferAttribute;
  const norm = nonIdx.attributes.normal as THREE.BufferAttribute;
  const uv = nonIdx.attributes.uv as THREE.BufferAttribute;

  const frontPos: number[] = [];
  const frontNorm: number[] = [];
  const frontUv: number[] = [];
  const sidePos: number[] = [];
  const sideNorm: number[] = [];
  const sideUv: number[] = [];

  const rx = radius * scaleX;
  const ry = radius * scaleY;
  const rz = radius * scaleZ;

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;

    const isFrontFace =
      cz < -rz * 0.34 &&
      Math.abs(cx) < rx * 0.88 &&
      cy > offsetY - ry * 0.82 &&
      cy < offsetY + ry * 0.72;

    if (isFrontFace) {
      for (let k = 0; k < 3; k += 1) {
        const vx = pos.getX(i + k);
        const vy = pos.getY(i + k);
        const vz = pos.getZ(i + k);
        frontPos.push(vx, vy, vz);
        frontNorm.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
        const fu = clamp(0.5 + vx / (rx * 1.72), 0.02, 0.98);
        const fv = clamp((vy - (offsetY - ry * 0.85)) / (ry * 1.62), 0.02, 0.98);
        frontUv.push(fu, fv);
      }
    } else {
      for (let k = 0; k < 3; k += 1) {
        sidePos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
        sideNorm.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
        sideUv.push(uv.getX(i + k), uv.getY(i + k));
      }
    }
  }
  nonIdx.dispose();

  const buildIndexed = (
    p: number[],
    n: number[],
    u: number[]
  ): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    const indexed = mergeVertices(g, 1e-4);
    g.dispose();
    return markSharedRigGeometry(indexed);
  };

  return {
    sideGeo: buildIndexed(sidePos, sideNorm, sideUv),
    frontGeo: buildIndexed(frontPos, frontNorm, frontUv),
  };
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
    rotZ = 0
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
      rotZ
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
    rotZ = 0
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
      rotZ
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

function getOperatorSkinHex(operatorId: OperatorId, visualStyle: VisualStyle): number {
  if (visualStyle === 'stylized') {
    return operatorId === 'tilki'
      ? 0xf4bd92
      : operatorId === 'kurt'
        ? 0xebb082
        : operatorId === 'sahin'
          ? 0xedb386
          : 0xf0b78b;
  }
  return operatorId === 'tilki'
    ? 0xdca072
    : operatorId === 'kurt'
      ? 0xd39162
      : operatorId === 'sahin'
        ? 0xd49466
        : 0xd6966a;
}

/**
 * V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.1–B.3:
 * Önbellek anahtarı `${visualStyle}:${operatorId}:${team}`:
 * - `stylized`: CapsuleGeometry, konik CylinderGeometry ve elipsoid SphereGeometry ile oval/organik 11-eklemli gövde
 * - `classic`: Mevcut küp/blok siluet kimliğini koruyan 11-eklemli gövde
 */
function getOrCreateOperatorBodyGeometries(
  visualStyle: VisualStyle,
  operatorId: OperatorId,
  team: TeamId
): CachedOperatorBodyGeometries {
  const cacheKey = `${visualStyle}:${operatorId}:${team}`;
  const cached = operatorBodyGeometryCache.get(cacheKey);
  if (cached) return cached;

  const isStylized = visualStyle === 'stylized';
  const isRed = team === 'red';
  const vestHex = isStylized
    ? isRed
      ? 0x6e484b
      : 0x486a90
    : isRed
      ? 0x363b38
      : 0x2e3b3e;
  const vestDarkHex = isStylized
    ? isRed
      ? 0x4f3437
      : 0x354f6e
    : isRed
      ? 0x232826
      : 0x1e282b;
  const vestHiHex = isStylized
    ? isRed
      ? 0x85575b
      : 0x5d84b0
    : isRed
      ? 0x434a46
      : 0x39494d;
  const gearDarkHex = isStylized ? 0x3e4652 : 0x1b2028;
  const gearMidHex = isStylized ? 0x525d6d : 0x373f4d;
  const bootSoleHex = isStylized ? 0x282f38 : 0x12161c;
  const buckleMetalHex = 0x8b97a8;
  const gloveHex = isStylized ? 0x343c47 : 0x1a1f27;
  const skinHex = getOperatorSkinHex(operatorId, visualStyle);

  // =========================================================================
  // 1. UYLUKLAR (leftHipPivot / rightHipPivot, Y: 0 .. -0.39)
  // =========================================================================
  const buildHipEntries = (side: -1 | 1): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();
    if (isStylized) {
      // Kalça başı + konik kaslı uyluk
      batch.addGeometry(new THREE.SphereGeometry(0.104, 8, 6), 'pants', null, 0, -0.015, 0);
      batch.addGeometry(
        new THREE.CylinderGeometry(0.104, 0.082, 0.38, 10),
        'pants',
        null,
        0,
        -0.195,
        0
      );
      // Operatöre özel uyluk kılıfı / yan cep (gear slotu — tek draw call)
      if (side === 1) {
        batch.addGeometry(
          new THREE.CylinderGeometry(0.106, 0.102, 0.036, 10),
          'gear',
          gearDarkHex,
          0,
          -0.19,
          0
        );
        batch.addGeometry(
          new THREE.CapsuleGeometry(0.038, 0.095, 3, 6),
          'gear',
          vestDarkHex,
          0.108,
          -0.2,
          -0.01,
          0,
          0,
          -0.05
        );
      } else {
        batch.addGeometry(
          new THREE.CapsuleGeometry(0.032, 0.075, 3, 6),
          'gear',
          vestDarkHex,
          -0.104,
          -0.22,
          0.01
        );
      }
    } else {
      batch.addRoundedBox(0.215, 0.39, 0.23, 0.036, SOFT_DETAIL_SEGMENTS, 'pants', null, 0, -0.195, 0);
      if (side === 1) {
        batch.addBox(0.232, 0.036, 0.244, 'gear', gearDarkHex, 0, -0.19, 0);
        batch.addRoundedBox(0.056, 0.16, 0.105, 0.016, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, 0.118, -0.2, -0.01, 0, 0, -0.04);
      } else {
        batch.addRoundedBox(0.046, 0.125, 0.108, 0.014, SOFT_DETAIL_SEGMENTS, 'gear', vestDarkHex, -0.114, -0.22, 0.01);
      }
    }
    return batch.buildEntries();
  };

  // =========================================================================
  // 2. DİZ + BALDIR + BOT (leftKneePivot / rightKneePivot, Y: 0 .. -0.41)
  // =========================================================================
  const buildKneeEntries = (): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();
    if (isStylized) {
      // Diz eklemi küresi + konik baldır
      batch.addGeometry(new THREE.SphereGeometry(0.08, 8, 6), 'pants', null, 0, 0, 0);
      batch.addGeometry(
        new THREE.CylinderGeometry(0.08, 0.06, 0.29, 10),
        'pants',
        null,
        0,
        -0.155,
        0
      );
      // Ön kavisli dizlik + kayış
      batch.addGeometry(
        new THREE.CapsuleGeometry(0.046, 0.045, 3, 6),
        'gear',
        operatorId === 'sahin' ? gearMidHex : gearDarkHex,
        0,
        0.005,
        -0.072,
        0,
        0,
        0,
        1.18,
        1.0,
        0.58
      );
      batch.addGeometry(
        new THREE.CylinderGeometry(0.084, 0.082, 0.028, 10),
        'gear',
        gearDarkHex,
        0,
        -0.005,
        0
      );
      // Yatay burunlu oval taktik bot (taban tam -0.41 m -> ayakta Y_world = 0.00 m!)
      batch.addGeometry(
        new THREE.CylinderGeometry(0.068, 0.074, 0.11, 8),
        'gear',
        gearDarkHex,
        0,
        -0.315,
        -0.005
      );
      batch.addGeometry(
        new THREE.CapsuleGeometry(0.072, 0.13, 4, 8),
        'gear',
        gearDarkHex,
        0,
        -0.338,
        -0.032,
        Math.PI / 2,
        0,
        0
      );
      batch.addBox(0.15, 0.03, 0.265, 'gear', bootSoleHex, 0, -0.395, -0.032);
    } else {
      // Klasik blok diz + baldır + bot (taban tam -0.41 m)
      batch.addRoundedBox(0.195, 0.27, 0.21, 0.03, SOFT_DETAIL_SEGMENTS, 'pants', null, 0, -0.135, 0.004);
      batch.addRoundedBox(0.155, 0.125, 0.052, 0.02, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0, 0.01, -0.108);
      batch.addBox(0.124, 0.088, 0.024, 'gear', gearMidHex, 0, 0.01, -0.126);
      batch.addBox(0.202, 0.03, 0.218, 'gear', gearDarkHex, 0, 0.01, 0);
      batch.addRoundedBox(0.21, 0.135, 0.25, 0.03, SOFT_HERO_SEGMENTS, 'gear', gearDarkHex, 0, -0.32, -0.015);
      batch.addBox(0.224, 0.044, 0.288, 'gear', bootSoleHex, 0, -0.388, -0.022);
    }
    return batch.buildEntries();
  };

  // =========================================================================
  // 3. BEL / GÖVDE / HÜCUM YELEĞİ / BOYUN (upperRoot, Y: 0 .. +0.62)
  // =========================================================================
  const upperBatch = new PivotMeshBatcher();
  if (isStylized) {
    // Pelvis geçiş elipsoidi (bacak bükülünce boşluk bırakmaz)
    upperBatch.addGeometry(
      new THREE.SphereGeometry(0.22, 10, 8),
      'fabric',
      vestDarkHex,
      0,
      0.02,
      0,
      0,
      0,
      0,
      1.06,
      0.52,
      0.72
    );
    // V-Taper atletik gövde (geniş omuz, ince bel)
    const torsoScaleX = operatorId === 'sahin' ? 1.07 : operatorId === 'tilki' ? 0.94 : 1.0;
    upperBatch.addGeometry(
      new THREE.CylinderGeometry(0.235, 0.185, 0.56, 12),
      'torso',
      null,
      0,
      0.32,
      0,
      0,
      0,
      0,
      torsoScaleX,
      1.0,
      0.64
    );
    // Oval hücum yeleği + göğüs/sırt plakası
    upperBatch.addGeometry(
      new THREE.CylinderGeometry(0.255, 0.215, 0.42, 12),
      'fabric',
      vestHex,
      0,
      0.34,
      0,
      0,
      0,
      0,
      torsoScaleX,
      1.0,
      0.72
    );
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.11, 0.15, 3, 8),
      'fabric',
      vestHiHex,
      0,
      0.405,
      -0.142,
      0,
      0,
      Math.PI / 2,
      0.95,
      1.05,
      0.38
    );
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.12, 0.16, 3, 8),
      'fabric',
      vestDarkHex,
      0,
      0.385,
      0.142,
      0,
      0,
      Math.PI / 2,
      0.95,
      1.05,
      0.38
    );
    // 3 kapsül şarjör cebi (ön)
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addGeometry(
        new THREE.CapsuleGeometry(0.036, 0.088, 3, 6),
        'fabric',
        vestDarkHex,
        i * 0.108 * torsoScaleX,
        0.235,
        -0.172,
        0,
        0,
        0,
        1.12,
        1.0,
        0.72
      );
    }
    // Göğüs ve sırt takım şeritleri (accent)
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.024, 0.25 * torsoScaleX, 2, 6),
      'accent',
      null,
      0,
      0.485,
      -0.174,
      0,
      0,
      Math.PI / 2,
      1.0,
      1.0,
      0.55
    );
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.024, 0.24 * torsoScaleX, 2, 6),
      'accent',
      null,
      0,
      0.475,
      0.174,
      0,
      0,
      Math.PI / 2,
      1.0,
      1.0,
      0.55
    );
    // Oval bel kemeri (TorusGeometry) + metal toka + yan cepler
    upperBatch.addGeometry(
      new THREE.TorusGeometry(0.21, 0.032, 6, 14),
      'gear',
      gearDarkHex,
      0,
      0.065,
      0,
      Math.PI / 2,
      0,
      0,
      1.08 * torsoScaleX,
      0.74,
      1.0
    );
    upperBatch.addBox(0.095, 0.066, 0.032, 'gear', buckleMetalHex, 0, 0.065, -0.168);
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.036, 0.068, 3, 6),
      'fabric',
      vestDarkHex,
      -0.245 * torsoScaleX,
      0.11,
      0.01
    );
    upperBatch.addGeometry(
      new THREE.CapsuleGeometry(0.032, 0.058, 3, 6),
      'fabric',
      vestDarkHex,
      0.242 * torsoScaleX,
      0.11,
      0.02
    );
    // Şahin ağır göğüs zırhı + yaka
    if (operatorId === 'sahin') {
      upperBatch.addGeometry(
        new THREE.CylinderGeometry(0.145, 0.165, 0.08, 10, 1, true),
        'gear',
        gearDarkHex,
        0,
        0.61,
        0
      );
      upperBatch.addBox(0.2, 0.052, 0.036, 'gear', gearMidHex, 0, 0.615, -0.135);
    } else {
      upperBatch.addGeometry(
        new THREE.CylinderGeometry(0.122, 0.142, 0.052, 10, 1, true),
        'gear',
        gearDarkHex,
        0,
        0.602,
        0
      );
    }
    // Boyun
    upperBatch.addGeometry(
      new THREE.CylinderGeometry(0.088, 0.105, 0.1, 10),
      'fabric',
      skinHex,
      0,
      0.62,
      0
    );
  } else {
    // Klasik blok gövde (pelvisPivot'a göre Y: 0..+0.62)
    const vestW = operatorId === 'sahin' ? 0.555 : operatorId === 'tilki' ? 0.482 : 0.52;
    const vestD = operatorId === 'sahin' ? 0.355 : operatorId === 'tilki' ? 0.312 : 0.335;
    upperBatch.addRoundedBox(0.5, 0.62, 0.28, 0.048, SOFT_DETAIL_SEGMENTS, 'torso', null, 0, 0.31, 0);
    upperBatch.addRoundedBox(vestW, 0.45, vestD, 0.046, SOFT_HERO_SEGMENTS, 'fabric', vestHex, 0, 0.34, 0);
    upperBatch.addBox(0.35, 0.23, 0.044, 'fabric', vestHiHex, 0, 0.41, -(vestD * 0.5));
    upperBatch.addBox(0.35, 0.29, 0.044, 'fabric', vestDarkHex, 0, 0.385, vestD * 0.5);
    upperBatch.addBox(0.092, 0.14, vestD - 0.005, 'fabric', vestDarkHex, -0.162, 0.575, 0);
    upperBatch.addBox(0.092, 0.14, vestD - 0.005, 'fabric', vestDarkHex, 0.162, 0.575, 0);
    upperBatch.addBox(0.305, 0.052, 0.026, 'accent', null, 0, 0.49, -(vestD * 0.5 + 0.02));
    upperBatch.addBox(0.295, 0.052, 0.026, 'accent', null, 0, 0.48, vestD * 0.5 + 0.02);
    for (let i = -1; i <= 1; i += 1) {
      upperBatch.addRoundedBox(0.098, 0.144, 0.058, 0.016, SOFT_DETAIL_SEGMENTS, 'fabric', vestDarkHex, i * 0.124, 0.235, -(vestD * 0.5 + 0.02));
    }
    upperBatch.addBox(vestW + 0.015, 0.068, vestD - 0.02, 'gear', gearDarkHex, 0, 0.055, 0);
    upperBatch.addBox(0.108, 0.074, 0.036, 'gear', buckleMetalHex, 0, 0.055, -(vestD * 0.5 - 0.005));
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.124, 0.144, 0.052, 10, 1, true), 'gear', gearDarkHex, 0, 0.625, 0);
    upperBatch.addGeometry(new THREE.CylinderGeometry(0.092, 0.102, 0.09, 10, 1, true), 'fabric', skinHex, 0, 0.645, 0);
  }

  // =========================================================================
  // 4. KAFA + 4 OPERATÖR AKSESUARI (headPivot @ Y = +0.62 -> tepe 0.375..0.377 m)
  // =========================================================================
  const { sideGeo, frontGeo } = isStylized
    ? createSplitOvalHeadGeometries(0.178, 14, 10, 0.9, 1.04, 0.94, 0.185)
    : createSplitRoundedHeadGeometries(0.34, 0.34, 0.34, SOFT_HERO_SEGMENTS, 0.058, 0.17);

  const headEntries: CachedPivotMeshEntry[] = [
    { slot: 'headSide', geometry: sideGeo },
    { slot: 'headFront', geometry: frontGeo },
  ];
  const headBatch = new PivotMeshBatcher();
  const bandanaTails: CachedBandanaTailSpec[] = [];

  if (operatorId === 'kaplan') {
    const helmetHex = isStylized ? 0x3b4652 : 0x2f383f;
    const helmetHiHex = isStylized ? 0x52606e : 0x45515c;

    if (isStylized) {
      // Oval balistik miğfer kubbesi (tepe 0.216 + 0.205*0.78 = 0.376 m -> ayakta 1.796 m)
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        'gear',
        helmetHex,
        0,
        0.216,
        0.008,
        0,
        0,
        0,
        0.94,
        0.78,
        1.0
      );
      headBatch.addGeometry(
        new THREE.CylinderGeometry(0.185, 0.192, 0.052, 12),
        'gear',
        helmetHex,
        0,
        0.238,
        0.01,
        0,
        0,
        0,
        0.95,
        1.0,
        1.0
      );
      // Yan kulak zırhı + arka ense siperi + tepe rayı
      headBatch.addGeometry(new THREE.CapsuleGeometry(0.048, 0.065, 3, 6), 'gear', helmetHex, -0.168, 0.185, 0.025, 0, 0, 0, 0.65, 1.0, 1.25);
      headBatch.addGeometry(new THREE.CapsuleGeometry(0.048, 0.065, 3, 6), 'gear', helmetHex, 0.168, 0.185, 0.025, 0, 0, 0, 0.65, 1.0, 1.25);
      headBatch.addBox(0.1, 0.022, 0.2, 'gear', helmetHiHex, 0, 0.365, 0.008);
      // Takım aksan miğfer bandı
      headBatch.addGeometry(
        new THREE.TorusGeometry(0.186, 0.014, 6, 14),
        'accent',
        null,
        0,
        0.268,
        0.008,
        Math.PI / 2,
        0,
        0,
        0.96,
        1.02,
        1.0
      );
      // Oval taktik gözlük çerçevesi + goggleLens vizör + boom mikrofon
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.046, 0.19, 3, 8),
        'gear',
        gearDarkHex,
        0,
        0.292,
        -0.168,
        -0.14,
        0,
        Math.PI / 2,
        1.0,
        1.0,
        0.65
      );
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.032, 0.165, 3, 8),
        'goggleLens',
        null,
        0,
        0.294,
        -0.188,
        -0.14,
        0,
        Math.PI / 2,
        1.0,
        1.0,
        0.48
      );
    } else {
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
      headBatch.addBox(0.115, 0.024, 0.23, 'gear', helmetHiHex, 0, 0.361, 0.012);
      headBatch.addBox(0.404, 0.032, 0.408, 'accent', null, 0, 0.278, 0.012);
      headBatch.addRoundedBox(0.325, 0.1, 0.072, 0.024, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0, 0.305, -0.182, -0.14);
      headBatch.addBox(0.282, 0.07, 0.042, 'goggleLens', null, 0, 0.307, -0.204, -0.14);
      headBatch.addRoundedBox(0.068, 0.135, 0.115, 0.026, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, -0.194, 0.165, 0.02);
      headBatch.addRoundedBox(0.068, 0.135, 0.115, 0.026, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, 0.194, 0.165, 0.02);
    }

    // Boom mikrofon (her iki modda)
    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.172,
      0.095,
      -0.072,
      Math.PI / 2 - 0.28,
      0,
      -0.1
    );
    headBatch.addGeometry(
      new THREE.CapsuleGeometry(0.013, 0.018, 2, 6),
      'gear',
      gearMidHex,
      -0.072,
      0.072,
      -0.168,
      0,
      0,
      Math.PI / 2
    );
  } else if (operatorId === 'tilki') {
    const hairDarkHex = 0x2a221e;
    const hairHiHex = 0x42352e;

    if (isStylized) {
      // Kavisli şekilli saç tutamları + oval kafa bandı + aktif kulaklıklar (tepe 0.376 m)
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.174, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        'fabric',
        hairDarkHex,
        0,
        0.215,
        0.012,
        0,
        0,
        0,
        0.92,
        0.88,
        0.96
      );
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.03, 0.105, 3, 6),
        'fabric',
        hairHiHex,
        -0.068,
        0.326,
        -0.018,
        Math.PI / 2 + 0.12,
        0.08,
        0.06
      );
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.032, 0.115, 3, 6),
        'fabric',
        hairDarkHex,
        0.006,
        0.335,
        -0.014,
        Math.PI / 2 + 0.1,
        0,
        -0.04
      );
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.029, 0.1, 3, 6),
        'fabric',
        hairHiHex,
        0.072,
        0.328,
        -0.018,
        Math.PI / 2 + 0.11,
        -0.08,
        -0.06
      );

      headBatch.addGeometry(
        new THREE.TorusGeometry(0.182, 0.011, 6, 14, Math.PI),
        'gear',
        gearMidHex,
        0,
        0.183,
        0.016
      );
      headBatch.addBox(0.12, 0.018, 0.036, 'gear', gearDarkHex, 0, 0.367, 0.016);

      for (const side of [-1, 1] as const) {
        headBatch.addGeometry(
          new THREE.CylinderGeometry(0.056, 0.056, 0.052, 10),
          'gear',
          gearDarkHex,
          side * 0.175,
          0.182,
          0.016,
          0,
          0,
          Math.PI / 2
        );
        headBatch.addGeometry(
          new THREE.CylinderGeometry(0.038, 0.038, 0.022, 8),
          'accent',
          null,
          side * 0.204,
          0.182,
          0.016,
          0,
          0,
          Math.PI / 2
        );
      }
    } else {
      headBatch.addRoundedBox(0.35, 0.064, 0.35, 0.024, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.318, 0.008);
      headBatch.addRoundedBox(0.33, 0.12, 0.06, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.26, 0.158);
      headBatch.addRoundedBox(0.092, 0.048, 0.175, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, -0.088, 0.334, -0.018, 0.11, 0.06, 0.06);
      headBatch.addRoundedBox(0.102, 0.052, 0.185, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0.005, 0.338, -0.012, 0.09, 0, -0.03);
      headBatch.addRoundedBox(0.09, 0.048, 0.17, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, 0.095, 0.332, -0.016, 0.1, -0.06, -0.06);
      headBatch.addGeometry(new THREE.TorusGeometry(0.19, 0.011, 6, 14, Math.PI), 'gear', gearMidHex, 0, 0.174, 0.02);
      headBatch.addBox(0.135, 0.02, 0.04, 'gear', gearDarkHex, 0, 0.366, 0.02);
      for (const side of [-1, 1] as const) {
        headBatch.addRoundedBox(0.066, 0.138, 0.118, 0.028, SOFT_DETAIL_SEGMENTS, 'gear', gearDarkHex, side * 0.194, 0.174, 0.02);
        headBatch.addBox(0.024, 0.082, 0.072, 'accent', null, side * 0.222, 0.174, 0.02);
      }
    }

    headBatch.addGeometry(
      new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6, 1, true),
      'gear',
      gearDarkHex,
      -0.174,
      0.106,
      -0.07,
      Math.PI / 2 - 0.25,
      0,
      -0.1
    );
    headBatch.addGeometry(
      new THREE.CapsuleGeometry(0.012, 0.018, 2, 6),
      'gear',
      gearMidHex,
      -0.068,
      0.084,
      -0.17,
      0,
      0,
      Math.PI / 2
    );
  } else if (operatorId === 'kurt') {
    const hairDarkHex = 0x1f1916;
    const hairHiHex = 0x332924;

    if (isStylized) {
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
        'fabric',
        hairDarkHex,
        0,
        0.225,
        0.006,
        0,
        0,
        0,
        0.92,
        0.84,
        0.96
      );
      headBatch.addGeometry(new THREE.CapsuleGeometry(0.024, 0.1, 3, 6), 'fabric', hairHiHex, -0.055, 0.352, -0.018, Math.PI / 2, 0.1, 0.08);
      headBatch.addGeometry(new THREE.CapsuleGeometry(0.024, 0.11, 3, 6), 'fabric', hairDarkHex, 0.048, 0.352, -0.01, Math.PI / 2, -0.1, -0.08);
      // Oval kafayı saran takım rengi bandana + ense düğümü
      headBatch.addGeometry(
        new THREE.TorusGeometry(0.165, 0.026, 6, 14),
        'accent',
        null,
        0,
        0.272,
        0,
        Math.PI / 2,
        0,
        0,
        0.98,
        1.04,
        1.18
      );
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.046, 8, 6),
        'accent',
        null,
        0,
        0.268,
        0.184,
        0,
        0,
        0,
        1.12,
        0.9,
        0.88
      );
    } else {
      headBatch.addRoundedBox(0.348, 0.058, 0.348, 0.024, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, 0, 0.32, 0.006);
      headBatch.addRoundedBox(0.12, 0.048, 0.15, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairDarkHex, -0.082, 0.352, -0.028, 0.08, 0.08, 0.08);
      headBatch.addRoundedBox(0.13, 0.048, 0.16, 0.02, SOFT_DETAIL_SEGMENTS, 'fabric', hairHiHex, 0.072, 0.352, -0.01, 0.06, -0.1, -0.08);
      headBatch.addRoundedBox(0.376, 0.074, 0.376, 0.026, SOFT_DETAIL_SEGMENTS, 'accent', null, 0, 0.275, 0);
      headBatch.addGeometry(new THREE.SphereGeometry(0.048, 8, 6), 'accent', null, 0, 0.268, 0.192, 0, 0, 0, 1.15, 0.92, 0.88);
    }

    const makeTailGeometry = (h: number): THREE.BufferGeometry => {
      const raw = isStylized
        ? new THREE.CapsuleGeometry(0.022, Math.max(0.04, h - 0.044), 3, 6)
        : new RoundedBoxGeometry(0.048, h, 0.032, SOFT_DETAIL_SEGMENTS, 0.013);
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
        position: [-0.052, 0.162, 0.205],
        rotation: [0.26, 0, -0.12],
      },
      {
        name: 'kurt-bandana-tail-right',
        geometry: makeTailGeometry(0.28),
        position: [0.052, 0.142, 0.205],
        rotation: [0.32, 0, 0.14],
      }
    );
  } else {
    // Şahin: yana yatık oval bere + metalik altın rozet + 3D sakal/bıyık (tepe ~0.376 m)
    const beretHex = 0x262b34;
    const beardHex = 0x3a2c22;
    const beardHiHex = 0x524034;

    if (isStylized) {
      headBatch.addGeometry(
        new THREE.TorusGeometry(0.162, 0.018, 6, 14),
        'accent',
        null,
        0,
        0.296,
        0.004,
        Math.PI / 2,
        0,
        0,
        0.96,
        1.02,
        1.0
      );
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.198, 12, 8),
        'fabric',
        beretHex,
        0.024,
        0.324,
        0.008,
        0.02,
        0,
        -0.1,
        1.02,
        0.26,
        0.96
      );
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.072, 8, 6),
        'fabric',
        beretHex,
        0.156,
        0.312,
        0.01,
        0,
        0,
        -0.28,
        0.84,
        0.54,
        1.32
      );
      headBatch.addBox(0.058, 0.058, 0.02, 'gear', gearDarkHex, -0.056, 0.326, -0.172, -0.1, 0.12, -0.06);
      headBatch.addBox(0.046, 0.046, 0.02, 'badge', null, -0.056, 0.326, -0.181, -0.1, 0.12, -0.06);

      // Oval çeneyi saran kavisli 3D gür sakal ve bıyık
      headBatch.addGeometry(
        new THREE.SphereGeometry(0.152, 10, 8),
        'fabric',
        beardHex,
        0,
        0.068,
        -0.065,
        0,
        0,
        0,
        0.96,
        0.58,
        0.82
      );
      headBatch.addGeometry(
        new THREE.CapsuleGeometry(0.032, 0.13, 3, 6),
        'fabric',
        beardHiHex,
        0,
        0.118,
        -0.162,
        0,
        0,
        Math.PI / 2,
        0.82,
        1.0,
        0.65
      );
    } else {
      headBatch.addBox(0.362, 0.022, 0.362, 'gear', gearDarkHex, 0, 0.284, 0);
      headBatch.addBox(0.368, 0.042, 0.368, 'accent', null, 0, 0.302, 0);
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
      headBatch.addBox(0.062, 0.062, 0.022, 'gear', gearDarkHex, -0.062, 0.334, -0.184, -0.1, 0.12, -0.06);
      headBatch.addBox(0.048, 0.048, 0.022, 'badge', null, -0.062, 0.334, -0.193, -0.1, 0.12, -0.06);
      headBatch.addRoundedBox(0.356, 0.122, 0.088, 0.034, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0, 0.058, -0.156);
      headBatch.addRoundedBox(0.056, 0.115, 0.145, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, -0.162, 0.072, -0.078);
      headBatch.addRoundedBox(0.056, 0.115, 0.145, 0.022, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0.162, 0.072, -0.078);
      headBatch.addRoundedBox(0.235, 0.072, 0.076, 0.028, SOFT_DETAIL_SEGMENTS, 'fabric', beardHex, 0, -0.004, -0.152);
      headBatch.addBox(0.228, 0.046, 0.042, 'fabric', beardHiHex, 0, 0.112, -0.182);
    }
  }

  headEntries.push(...headBatch.buildEntries());

  // =========================================================================
  // 5. OMUZ & ÜST KOL (leftShoulderPivot / rightShoulderPivot, Y: 0 .. -0.27)
  // =========================================================================
  const buildShoulderEntries = (side: -1 | 1): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();
    if (isStylized) {
      if (operatorId === 'kurt') {
        // Açık kaslı oval omuz + üst kol + takım pazubantı
        batch.addGeometry(
          new THREE.SphereGeometry(0.098, 10, 8),
          'fabric',
          skinHex,
          side * 0.006,
          -0.02,
          0,
          0,
          0,
          0,
          1.02,
          1.08,
          0.96
        );
        batch.addGeometry(new THREE.CylinderGeometry(0.08, 0.064, 0.26, 10), 'fabric', skinHex, 0, -0.145, 0);
        batch.addGeometry(new THREE.CylinderGeometry(0.082, 0.076, 0.052, 10), 'accent', null, 0, -0.115, 0);
      } else {
        // Omuz deltoidi + konik üst kol (limb dokusu takım şeridi içerir) + zırhlı omuzluk
        const padScale = operatorId === 'sahin' ? 1.18 : operatorId === 'tilki' ? 0.92 : 1.04;
        batch.addGeometry(
          new THREE.SphereGeometry(0.098, 10, 8),
          'gear',
          gearMidHex,
          side * 0.012,
          -0.02,
          0,
          0,
          0,
          0,
          1.02 * padScale,
          1.08 * padScale,
          0.96 * padScale
        );
        batch.addGeometry(new THREE.CylinderGeometry(0.078, 0.062, 0.26, 10), 'limb', null, 0, -0.145, 0);
      }
    } else {
      if (operatorId === 'kurt') {
        batch.addRoundedBox(0.174, 0.26, 0.174, 0.036, SOFT_DETAIL_SEGMENTS, 'fabric', skinHex, 0, -0.135, 0);
        batch.addBox(0.188, 0.05, 0.188, 'accent', null, 0, -0.115, 0);
      } else {
        const padW = operatorId === 'sahin' ? 0.24 : operatorId === 'tilki' ? 0.188 : 0.21;
        batch.addRoundedBox(padW, 0.165, padW, 0.038, SOFT_DETAIL_SEGMENTS, 'gear', gearMidHex, side * 0.012, -0.025, 0);
        batch.addRoundedBox(0.172, 0.255, 0.172, 0.036, SOFT_DETAIL_SEGMENTS, 'limb', null, 0, -0.14, 0);
      }
    }
    return batch.buildEntries();
  };

  // =========================================================================
  // 6. DİRSEK + ÖNKOL + ELDİVEN (leftElbowPivot / rightElbowPivot, Y: 0 .. -0.28)
  // =========================================================================
  const buildElbowEntries = (side: -1 | 1): CachedPivotMeshEntry[] => {
    const batch = new PivotMeshBatcher();
    if (isStylized) {
      if (operatorId === 'tilki') {
        // Açık önkol + sol bilekte taktik saat (watchGlass) + parmaksız eldiven
        batch.addGeometry(new THREE.SphereGeometry(0.063, 8, 6), 'fabric', skinHex, 0, 0, 0);
        batch.addGeometry(new THREE.CylinderGeometry(0.062, 0.048, 0.21, 10), 'fabric', skinHex, 0, -0.11, 0);
        batch.addGeometry(new THREE.CapsuleGeometry(0.05, 0.058, 4, 8), 'fabric', gloveHex, 0, -0.236, -0.006);
        if (side === -1) {
          batch.addGeometry(new THREE.CylinderGeometry(0.055, 0.055, 0.032, 8), 'gear', gearDarkHex, 0, -0.172, 0);
          batch.addBox(0.036, 0.026, 0.014, 'watchGlass', null, -0.058, -0.172, -0.016);
        } else {
          batch.addGeometry(new THREE.CylinderGeometry(0.054, 0.054, 0.026, 8), 'gear', gearDarkHex, 0, -0.174, 0);
        }
      } else if (operatorId === 'kurt') {
        // Açık kaslı önkol + takım bileklik + eldiven
        batch.addGeometry(new THREE.SphereGeometry(0.065, 8, 6), 'fabric', skinHex, 0, 0, 0);
        batch.addGeometry(new THREE.CylinderGeometry(0.064, 0.05, 0.21, 10), 'fabric', skinHex, 0, -0.11, 0);
        batch.addGeometry(new THREE.CylinderGeometry(0.058, 0.056, 0.042, 8), 'accent', null, 0, -0.176, 0);
        batch.addGeometry(new THREE.CapsuleGeometry(0.052, 0.058, 4, 8), 'fabric', gloveHex, 0, -0.238, -0.006);
      } else {
        // Kaplan & Şahin: dirsek mafsalı + üniformalı konik önkol + taktik eldiven
        batch.addGeometry(new THREE.SphereGeometry(0.063, 8, 6), 'gear', gearDarkHex, 0, 0, 0);
        batch.addGeometry(new THREE.CylinderGeometry(0.062, 0.048, 0.21, 10), 'limb', null, 0, -0.11, 0);
        if (operatorId === 'sahin') {
          batch.addGeometry(new THREE.CylinderGeometry(0.064, 0.058, 0.068, 8), 'gear', gearMidHex, 0, -0.165, 0);
        }
        batch.addGeometry(new THREE.CapsuleGeometry(0.052, 0.06, 4, 8), 'gear', gloveHex, 0, -0.24, -0.006);
      }
    } else {
      if (operatorId === 'tilki') {
        batch.addGeometry(new THREE.SphereGeometry(0.072, 8, 6), 'fabric', skinHex, 0, 0, 0);
        batch.addRoundedBox(0.146, 0.195, 0.146, 0.032, SOFT_DETAIL_SEGMENTS, 'fabric', skinHex, 0, -0.102, 0);
        batch.addRoundedBox(0.138, 0.095, 0.14, 0.026, SOFT_DETAIL_SEGMENTS, 'fabric', gloveHex, 0, -0.232, -0.004);
        if (side === -1) {
          batch.addBox(0.158, 0.034, 0.158, 'gear', gearDarkHex, 0, -0.172, 0);
          batch.addBox(0.036, 0.026, 0.012, 'watchGlass', null, -0.084, -0.172, -0.02);
        } else {
          batch.addBox(0.154, 0.028, 0.154, 'gear', gearDarkHex, 0, -0.174, 0);
        }
      } else if (operatorId === 'kurt') {
        batch.addGeometry(new THREE.SphereGeometry(0.076, 8, 6), 'fabric', skinHex, 0, 0, 0);
        batch.addRoundedBox(0.154, 0.185, 0.154, 0.034, SOFT_DETAIL_SEGMENTS, 'fabric', skinHex, 0, -0.098, 0);
        batch.addBox(0.166, 0.044, 0.166, 'accent', null, 0, -0.176, 0);
        batch.addRoundedBox(0.142, 0.095, 0.144, 0.026, SOFT_DETAIL_SEGMENTS, 'fabric', gloveHex, 0, -0.236, -0.004);
      } else {
        batch.addGeometry(new THREE.SphereGeometry(0.078, 8, 6), 'gear', gearDarkHex, 0, 0, 0);
        batch.addRoundedBox(0.156, 0.2, 0.156, 0.032, SOFT_DETAIL_SEGMENTS, 'limb', null, 0, -0.105, 0);
        if (operatorId === 'sahin') {
          batch.addBox(0.176, 0.074, 0.176, 'gear', gearMidHex, 0, -0.172, 0);
        }
        batch.addRoundedBox(0.144, 0.11, 0.146, 0.03, SOFT_DETAIL_SEGMENTS, 'gear', gloveHex, 0, -0.242, -0.004);
      }
    }
    return batch.buildEntries();
  };

  const built: CachedOperatorBodyGeometries = {
    leftHip: buildHipEntries(-1),
    leftKnee: buildKneeEntries(),
    rightHip: buildHipEntries(1),
    rightKnee: buildKneeEntries(),
    upperRoot: upperBatch.buildEntries(),
    head: headEntries,
    leftShoulder: buildShoulderEntries(-1),
    leftElbow: buildElbowEntries(-1),
    rightShoulder: buildShoulderEntries(1),
    rightElbow: buildElbowEntries(1),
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
 * Gerçek insan oranlı (1.80 m ayakta / 1.25 m eğilirken) 11 eklemli operatör rig'i (v1.7.0).
 * - `stylized` mod: oval/organik kapsül + konik silindir + elipsoid gövde & 4 operatör aksesuarı
 * - `classic` mod: korunan küp/blok siluet (setVisualStyle ile canlı geometri takası)
 * - Her iki modda da diz, dirsek, bel (nefes/torsiyon/strafe yatışı), gerçek çömelme,
 *   zıplama, 180 ms iniş süspansiyonu, geri tepme, bıçak savurma ve helikopter halat tutuşu animasyonları
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly team: TeamId;
  public readonly operatorId: OperatorId;
  public readonly isTeammate: boolean;
  public readonly isBot: boolean;

  // 11 eklemli iskelet hiyerarşisi (V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.2)
  private readonly pelvisPivot = new THREE.Group();
  private readonly leftHipPivot = new THREE.Group();
  private readonly leftKneePivot = new THREE.Group();
  private readonly rightHipPivot = new THREE.Group();
  private readonly rightKneePivot = new THREE.Group();
  private readonly upperRoot = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly leftShoulderPivot = new THREE.Group();
  private readonly leftElbowPivot = new THREE.Group();
  private readonly rightShoulderPivot = new THREE.Group();
  private readonly rightElbowPivot = new THREE.Group();
  private readonly weaponSocket = new THREE.Group();
  private readonly flagSocket = new THREE.Group();
  private readonly flagClothGeo: THREE.PlaneGeometry;
  private readonly flagClothMesh: THREE.Mesh;
  private readonly flagClothMatRed: THREE.MeshStandardMaterial;
  private readonly flagClothMatBlue: THREE.MeshStandardMaterial;
  private readonly flagClothTexRed: THREE.CanvasTexture | null;
  private readonly flagClothTexBlue: THREE.CanvasTexture | null;
  private carriedFlagTeam: TeamId | null = null;
  private flagWavePhase = 0;

  private readonly shieldMesh: THREE.Mesh;
  private readonly shieldMaterial: THREE.MeshBasicMaterial;
  private readonly trackedMaterials: TrackedMaterial[] = [];
  private readonly bodyMaterials: Partial<Record<BodyMaterialSlot, THREE.MeshStandardMaterial>> = {};
  private readonly bodyMeshes: THREE.Mesh[] = [];
  private readonly weaponMeshes: Record<FirearmId, ReturnType<typeof buildWeaponMesh>>;
  private readonly knifeMesh: ReturnType<typeof buildKnifeMesh>;
  private readonly grenadeMesh: ReturnType<typeof buildGrenadeMesh>;
  private readonly nameplate: THREE.Sprite | null;
  private bandanaTailLeft: THREE.Mesh | null = null;
  private bandanaTailRight: THREE.Mesh | null = null;

  private visualStyle: VisualStyle = 'stylized';
  private currentGeometryStyle: VisualStyle = 'stylized';
  private shadowsEnabled = false;

  private currentWeapon: WeaponId = 'rifle';
  private currentSlot: EquipmentSlot = 'primary';
  private crouchBlend = 0;
  private walkPhase = 0;
  private idleClockSec = 0;
  private prevGrounded = true;
  private landingSuspendRemaining = 0;
  private recoilKickRemaining = 0;
  private recoilKickDuration = 0.11;
  private hitFlashRemaining = 0;
  private muzzleFlashRemaining = 0;
  private meleeSwingRemaining = 0;
  private shieldPulse = 0;

  // Yumuşatılmış eklem açıları (ani poz atlamasını önler)
  private curPelvisY = PELVIS_STANDING_Y;
  private curUpperY = 0;
  private curUpperRotX = 0;
  private curUpperRotY = 0;
  private curUpperRotZ = 0;
  private curLHipX = 0.04;
  private curLHipZ = 0;
  private curRHipX = -0.03;
  private curRHipZ = 0;
  private curLKneeX = -0.08;
  private curRKneeX = -0.06;
  private curLShX = 0.62;
  private curLShY = 0.28;
  private curLShZ = -0.22;
  private curRShX = 0.68;
  private curRShY = 0;
  private curRShZ = 0.06;
  private curLElbX = 0.82;
  private curRElbX = 0.68;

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
    this.currentGeometryStyle = visualStyle;
    this.shadowsEnabled = shadowsEnabled;

    // İskelet pivot isimleri ve sabit ofsetleri (V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.2)
    this.pelvisPivot.name = 'pelvis-pivot';
    this.pelvisPivot.position.set(0, PELVIS_STANDING_Y, 0);

    this.leftHipPivot.name = 'left-hip-pivot';
    this.leftHipPivot.position.set(-0.125, 0, 0);
    this.leftKneePivot.name = 'left-knee-pivot';
    this.leftKneePivot.position.set(0, -0.39, 0);
    this.leftHipPivot.add(this.leftKneePivot);

    this.rightHipPivot.name = 'right-hip-pivot';
    this.rightHipPivot.position.set(0.125, 0, 0);
    this.rightKneePivot.name = 'right-knee-pivot';
    this.rightKneePivot.position.set(0, -0.39, 0);
    this.rightHipPivot.add(this.rightKneePivot);

    this.upperRoot.name = 'upper-root';
    this.upperRoot.position.set(0, 0, 0);

    this.headPivot.name = 'head-pivot';
    this.headPivot.position.set(0, 0.62, 0);

    this.leftShoulderPivot.name = 'left-shoulder-pivot';
    this.leftShoulderPivot.position.set(-0.31, 0.55, 0);
    this.leftElbowPivot.name = 'left-elbow-pivot';
    this.leftElbowPivot.position.set(0, -0.27, 0);
    this.leftShoulderPivot.add(this.leftElbowPivot);

    this.rightShoulderPivot.name = 'right-shoulder-pivot';
    this.rightShoulderPivot.position.set(0.31, 0.55, 0);
    this.rightElbowPivot.name = 'right-elbow-pivot';
    this.rightElbowPivot.position.set(0, -0.27, 0);
    this.rightShoulderPivot.add(this.rightElbowPivot);

    this.weaponSocket.name = 'weapon-socket';
    this.weaponSocket.position.set(0.2, 0.37, -0.34);

    // v1.8.0 CTF Taşıyıcı Sırt Bayrağı Soketi (V1_8_0_CTF_AND_VARIANTS_SPEC.md §4.3)
    this.flagSocket.name = 'flag-socket';
    this.flagSocket.position.set(0, 0.42, 0.2);
    this.flagSocket.rotation.set(-0.24, 0, 0);
    this.flagSocket.visible = false;

    const backPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 1.55, 8),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.55,
        roughness: 0.35,
      })
    );
    backPole.position.y = 0.52;
    this.flagSocket.add(backPole);

    const backFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.72,
        roughness: 0.24,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
      })
    );
    backFinial.position.y = 1.32;
    this.flagSocket.add(backFinial);

    this.flagClothTexRed = createCtfFlagClothTexture('red');
    this.flagClothTexBlue = createCtfFlagClothTexture('blue');
    this.flagClothMatRed = new THREE.MeshStandardMaterial({
      color: this.flagClothTexRed ? 0xffffff : 0xef4444,
      map: this.flagClothTexRed ?? undefined,
      emissive: 0xef4444,
      emissiveIntensity: 0.24,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    this.flagClothMatBlue = new THREE.MeshStandardMaterial({
      color: this.flagClothTexBlue ? 0xffffff : 0x3b82f6,
      map: this.flagClothTexBlue ?? undefined,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.24,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    this.flagClothGeo = new THREE.PlaneGeometry(0.74, 0.46, 8, 3);
    this.flagClothMesh = new THREE.Mesh(this.flagClothGeo, this.flagClothMatRed);
    this.flagClothMesh.name = 'carried-flag-cloth';
    this.flagClothMesh.position.set(0.39, 1.04, 0);
    this.flagSocket.add(this.flagClothMesh);

    this.upperRoot.add(
      this.headPivot,
      this.leftShoulderPivot,
      this.rightShoulderPivot,
      this.weaponSocket,
      this.flagSocket
    );
    this.pelvisPivot.add(this.leftHipPivot, this.rightHipPivot, this.upperRoot);
    this.root.add(this.pelvisPivot);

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

    this.initBodyMaterials(operatorId, skin, { accentHex, rimEmissiveHex });
    this.attachBodyGeometries(visualStyle);

    // 3P Silah & Ekipman Yuvası (statik parçalar tek draw call'da birleştirilir)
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

    // Başlangıç kol/bacak duruşu
    this.applyCurrentJointTransforms(0, 0);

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
      if (this.nameplate) {
        this.nameplate.position.set(0, 2.1, 0);
        this.nameplate.castShadow = false;
        this.nameplate.receiveShadow = false;
        this.root.add(this.nameplate);
      }
    } else {
      this.nameplate = null;
    }

    this.setVisualStyle(visualStyle, atlas, shadowsEnabled);
  }

  public getVisualStyle(): VisualStyle {
    return this.visualStyle;
  }

  public setCarriedFlag(team: TeamId | null): void {
    this.carriedFlagTeam = team;
    if (team === null) {
      this.flagSocket.visible = false;
      return;
    }
    this.flagClothMesh.material =
      team === 'red' ? this.flagClothMatRed : this.flagClothMatBlue;
    this.flagSocket.visible = true;
  }

  public getCarriedFlag(): TeamId | null {
    return this.carriedFlagTeam;
  }

  public getShadowsEnabled(): boolean {
    return this.shadowsEnabled;
  }

  private initBodyMaterials(
    operatorId: OperatorId,
    skin: CharacterSkinTextures,
    palette: { accentHex: number; rimEmissiveHex: number }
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
  }

  private clearBodyMeshes(): void {
    for (let i = 0; i < this.bodyMeshes.length; i += 1) {
      const mesh = this.bodyMeshes[i];
      mesh.parent?.remove(mesh);
    }
    this.bodyMeshes.length = 0;
    this.bandanaTailLeft = null;
    this.bandanaTailRight = null;
  }

  private attachBodyGeometries(style: VisualStyle): void {
    this.clearBodyMeshes();
    this.currentGeometryStyle = style;

    const cached = getOrCreateOperatorBodyGeometries(style, this.operatorId, this.team);

    const attachEntries = (
      pivot: THREE.Group,
      entries: CachedPivotMeshEntry[]
    ): void => {
      for (let i = 0; i < entries.length; i += 1) {
        const entry = entries[i];
        const mat = this.bodyMaterials[entry.slot];
        if (!mat) continue;
        const mesh = new THREE.Mesh(entry.geometry, mat);
        pivot.add(mesh);
        this.bodyMeshes.push(mesh);
      }
    };

    attachEntries(this.leftHipPivot, cached.leftHip);
    attachEntries(this.leftKneePivot, cached.leftKnee);
    attachEntries(this.rightHipPivot, cached.rightHip);
    attachEntries(this.rightKneePivot, cached.rightKnee);
    attachEntries(this.upperRoot, cached.upperRoot);
    attachEntries(this.headPivot, cached.head);
    attachEntries(this.leftShoulderPivot, cached.leftShoulder);
    attachEntries(this.leftElbowPivot, cached.leftElbow);
    attachEntries(this.rightShoulderPivot, cached.rightShoulder);
    attachEntries(this.rightElbowPivot, cached.rightElbow);

    const accentMat = this.bodyMaterials.accent!;
    for (let i = 0; i < cached.bandanaTails.length; i += 1) {
      const spec = cached.bandanaTails[i];
      const mesh = new THREE.Mesh(spec.geometry, accentMat);
      mesh.name = spec.name;
      mesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
      mesh.rotation.set(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
      this.headPivot.add(mesh);
      this.bodyMeshes.push(mesh);
      if (spec.name === 'kurt-bandana-tail-left') {
        this.bandanaTailLeft = mesh;
      } else if (spec.name === 'kurt-bandana-tail-right') {
        this.bandanaTailRight = mesh;
      }
    }
  }

  /**
   * V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.1:
   * Maç veya Poligon sırasında pozisyon/animasyon sıfırlamadan `'stylized'` (oval/organik)
   * <-> `'classic'` (küp/blok) geometri takasını, dokuları, malzemeleri ve gölge bayraklarını canlı günceller.
   */
  public setVisualStyle(
    style: VisualStyle,
    atlas: TextureAtlas,
    shadowsEnabled: boolean
  ): void {
    this.visualStyle = style;
    const effectiveShadows = style === 'stylized' && shadowsEnabled;
    this.shadowsEnabled = effectiveShadows;

    if (style !== this.currentGeometryStyle) {
      this.attachBodyGeometries(style);
    }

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

    this.pelvisPivot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const allowShadow = effectiveShadows && !isInsideMuzzleFlash(obj);
      obj.castShadow = allowShadow;
      obj.receiveShadow = false;
    });

    this.shieldMesh.castShadow = false;
    this.shieldMesh.receiveShadow = false;
    if (this.nameplate) {
      this.nameplate.castShadow = false;
      this.nameplate.receiveShadow = false;
    }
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
    this.curPelvisY = PELVIS_STANDING_Y;
    this.curUpperY = 0;
    this.curUpperRotX = 0;
    this.curUpperRotY = 0;
    this.curUpperRotZ = 0;
    this.curLHipX = 0.04;
    this.curLHipZ = 0;
    this.curRHipX = -0.03;
    this.curRHipZ = 0;
    this.curLKneeX = -0.08;
    this.curRKneeX = -0.06;
    this.curLShX = 0.62;
    this.curLShY = 0.28;
    this.curLShZ = -0.22;
    this.curRShX = 0.68;
    this.curRShY = 0;
    this.curRShZ = 0.06;
    this.curLElbX = 0.82;
    this.curRElbX = 0.68;
    this.applyCurrentJointTransforms(0, 0);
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
    // 90–140 ms dirsek/omuz/gövde geri tepmesi (V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.4.2)
    this.recoilKickDuration =
      firearmId === 'sniper' || firearmId === 'shotgun' ? 0.14 : 0.1;
    this.recoilKickRemaining = this.recoilKickDuration;
    const flash = this.weaponMeshes[firearmId].muzzleFlash;
    flash.visible = true;
    flash.rotation.z = Math.random() * Math.PI * 2;
  }

  public triggerMeleeSwing(): void {
    this.meleeSwingRemaining = MELEE_3P_SWING_DURATION_SEC;
  }

  private applyCurrentJointTransforms(headPitch: number, socketRotY: number): void {
    this.pelvisPivot.position.y = this.curPelvisY;
    this.upperRoot.position.y = this.curUpperY;
    this.upperRoot.rotation.set(this.curUpperRotX, this.curUpperRotY, this.curUpperRotZ);

    this.leftHipPivot.scale.set(1, 1, 1);
    this.rightHipPivot.scale.set(1, 1, 1);
    this.leftHipPivot.rotation.set(this.curLHipX, 0, this.curLHipZ);
    this.rightHipPivot.rotation.set(this.curRHipX, 0, this.curRHipZ);
    this.leftKneePivot.rotation.set(clamp(this.curLKneeX, -1.35, 0), 0, 0);
    this.rightKneePivot.rotation.set(clamp(this.curRKneeX, -1.35, 0), 0, 0);

    // Kafa bel eğimini telafi eder (çömelirken ileri düz bakış + kesin 1.25 m yükseklik)
    this.headPivot.rotation.set(-this.curUpperRotX + headPitch, 0, 0);

    this.leftShoulderPivot.rotation.set(this.curLShX, this.curLShY, this.curLShZ);
    this.rightShoulderPivot.rotation.set(this.curRShX, this.curRShY, this.curRShZ);
    this.leftElbowPivot.rotation.set(clamp(this.curLElbX, 0.05, 1.85), 0, 0);
    this.rightElbowPivot.rotation.set(clamp(this.curRElbX, 0.05, 1.85), 0, 0);

    this.weaponSocket.rotation.set(-this.curUpperRotX * 0.55 + headPitch * 0.65, socketRotY, 0);
  }

  public update(dt: number, pose: CharacterRigPoseInput): void {
    const safeDt = Math.max(0, dt);

    // 90 ms hit flash sönümü ölüm düşüşünde de baz emissive değerlerine döner
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= safeDt;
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
        this.deathFallElapsedSec += safeDt;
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

        this.pelvisPivot.position.y = PELVIS_STANDING_Y;
        this.upperRoot.position.y = 0;
        this.upperRoot.rotation.set(0, 0, 0);
        this.leftHipPivot.scale.set(1, 1, 1);
        this.rightHipPivot.scale.set(1, 1, 1);
        this.leftHipPivot.rotation.set(0, 0, fall.leftLegRoll);
        this.rightHipPivot.rotation.set(0, 0, fall.rightLegRoll);
        // Ölüm devrilmesinde diz ve dirsekler gevşek salınır (-0.28 / +0.25 rad)
        this.leftKneePivot.rotation.set(-0.28, 0, 0);
        this.rightKneePivot.rotation.set(-0.28, 0, 0);
        this.leftShoulderPivot.rotation.set(0.35, 0, fall.leftArmRoll);
        this.rightShoulderPivot.rotation.set(0.35, 0, fall.rightArmRoll);
        this.leftElbowPivot.rotation.set(0.25, 0, 0);
        this.rightElbowPivot.rotation.set(0.25, 0, 0);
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
    if (this.nameplate) {
      this.nameplate.visible = true;
    }

    this.idleClockSec += safeDt;

    // 180 ms iniş süspansiyonu algılama (havadan yere basış)
    if (!this.prevGrounded && pose.isGrounded && !pose.heliIntro?.active) {
      this.landingSuspendRemaining = LANDING_SUSPENSION_DURATION_SEC;
    }
    this.prevGrounded = pose.isGrounded;
    let landingEnv = 0;
    if (this.landingSuspendRemaining > 0) {
      this.landingSuspendRemaining = Math.max(0, this.landingSuspendRemaining - safeDt);
      const p = 1 - this.landingSuspendRemaining / LANDING_SUSPENSION_DURATION_SEC;
      landingEnv = Math.sin(p * Math.PI);
    }

    // 90–140 ms silah geri tepmesi zarfı
    let recoilKick = 0;
    if (this.recoilKickRemaining > 0) {
      this.recoilKickRemaining = Math.max(0, this.recoilKickRemaining - safeDt);
      recoilKick = this.recoilKickDuration > 0 ? this.recoilKickRemaining / this.recoilKickDuration : 0;
    }

    // 120 ms yumuşak eğilme geçişi (1.80 m <-> 1.25 m, bacak scale.y ezmeden!)
    const targetCrouch = pose.isCrouching && !pose.heliIntro?.active ? 1 : 0;
    const blendStep = Math.min(1, safeDt / 0.12);
    this.crouchBlend += (targetCrouch - this.crouchBlend) * blendStep;
    const cb = this.crouchBlend;

    const clampedHeadPitch = clamp(pose.pitch, -0.55, 0.55);

    // Lokal ileri & yana (strafe) hız bileşenleri
    let strafeRatio = 0;
    if (typeof pose.vx === 'number' && typeof pose.vz === 'number') {
      const rightX = Math.cos(pose.yaw);
      const rightZ = -Math.sin(pose.yaw);
      const strafeSpeed = pose.vx * rightX + pose.vz * rightZ;
      strafeRatio = clamp(strafeSpeed / 5.5, -1, 1);
    }

    // Hedef eklem açıları (V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.4.2)
    let tPelvisY = PELVIS_STANDING_Y + Math.sin(this.idleClockSec * 2.1) * 0.006 * (1 - cb);
    let tUpperY = UPPER_CROUCH_OFFSET_Y * cb;
    let tUpperRotX = Math.sin(this.idleClockSec * 2.1) * 0.015 * (1 - cb);
    let tUpperRotY = 0;
    let tUpperRotZ = -strafeRatio * 0.085;

    let tLHipX = 0.04;
    let tLHipZ = 0;
    let tRHipX = -0.03;
    let tRHipZ = 0;
    let tLKneeX = -0.08;
    let tRKneeX = -0.06;

    // Silah sınıfına göre baz omuz & dirsek tutuşu
    let tLShX = 0.62 + clampedHeadPitch * 0.42;
    let tLShY = 0.28;
    let tLShZ = -0.22;
    let tRShX = 0.68 + clampedHeadPitch * 0.42;
    let tRShY = 0;
    let tRShZ = 0.06;
    let tLElbX = 0.82;
    let tRElbX = 0.68;

    if (this.currentSlot === 'pistol') {
      tLShX = 0.88 + clampedHeadPitch * 0.48;
      tLShY = 0.22;
      tLShZ = -0.18;
      tRShX = 0.88 + clampedHeadPitch * 0.48;
      tRShZ = 0.08;
      tLElbX = 0.42;
      tRElbX = 0.42;
    } else if (this.currentSlot === 'knife') {
      tLShX = 0.28;
      tLShY = 0.08;
      tLShZ = -0.14;
      tRShX = 0.72 + clampedHeadPitch * 0.45;
      tRShZ = 0.08;
      tLElbX = 0.35;
      tRElbX = 0.58;
    } else if (this.currentSlot === 'grenade') {
      tLShX = 0.45;
      tLShY = 0.14;
      tLShZ = -0.16;
      tRShX = 1.05 + clampedHeadPitch * 0.45;
      tRShZ = 0.12;
      tLElbX = 0.52;
      tRElbX = 0.85;
    }

    const heli = pose.heliIntro;
    let socketRotY = 0;

    if (heli?.active) {
      const landImpact = clamp(heli.landingImpact01, 0, 1);
      if (heli.ropeGripActive) {
        // 9. Helikopter İnişi — halat tutuşu & bükük diz fast-rope duruşu
        this.weaponSocket.visible = false;
        tPelvisY = 0.74 - 0.16 * landImpact;
        tUpperY = 0;
        tUpperRotX = -0.12;
        tUpperRotY = 0;
        tUpperRotZ = 0;
        tLHipX = 0.46;
        tRHipX = 0.38;
        tLKneeX = -0.78 - 0.24 * landImpact;
        tRKneeX = -0.72 - 0.24 * landImpact;
        tLShX = 1.65;
        tLShY = 0.18;
        tLShZ = -0.15;
        tRShX = 1.65;
        tRShY = -0.18;
        tRShZ = 0.15;
        tLElbX = 1.15;
        tRElbX = 1.15;
      } else if (heli.phase === 'approach' || heli.phase === 'rope_deploy' || heli.phase === 'step_out') {
        // Kabin içi / kapı eşiği hazırlık pozu
        this.weaponSocket.visible = false;
        tPelvisY = 0.76;
        tUpperY = 0;
        tUpperRotX = -0.08;
        tLHipX = 0.22;
        tRHipX = 0.14;
        tLKneeX = -0.34;
        tRKneeX = -0.26;
        tLShX = 0.95;
        tRShX = 0.95;
        tLElbX = 0.85;
        tRElbX = 0.85;
      } else {
        // Touchdown: yere basış esnemesi + silah çekişi
        this.weaponSocket.visible = true;
        tPelvisY = PELVIS_STANDING_Y - 0.16 * landImpact;
        tUpperY = 0;
        tUpperRotX = -0.12 * landImpact;
        tLHipX = 0.04 + 0.28 * landImpact;
        tRHipX = -0.03 + 0.22 * landImpact;
        tLKneeX = -0.08 - 0.48 * landImpact;
        tRKneeX = -0.06 - 0.44 * landImpact;
      }
    } else {
      this.weaponSocket.visible = true;

      if (!pose.isGrounded) {
        // 5. Zıplama / Havada (diz çekme)
        tPelvisY = PELVIS_STANDING_Y + 0.04;
        tUpperY = 0;
        tUpperRotX = -0.08;
        tLHipX = 0.54;
        tRHipX = 0.22;
        tLKneeX = -0.88;
        tRKneeX = -0.56;
        tLShX -= 0.07;
        tRShX -= 0.06;
        tLElbX = Math.max(0.05, tLElbX - 0.06);
        tRElbX = Math.max(0.05, tRElbX - 0.04);
      } else {
        // 2 & 3. Koşu / Yürüyüş + Strafe + 4. Gerçek Çömelme harmanı
        const isMoving = pose.speedHoriz > 0.35;
        const speedRatio = isMoving ? clamp(pose.speedHoriz / 5.5, 0, 1.15) : 0;

        if (isMoving) {
          const freq = 9.0 * (0.6 + 0.4 * speedRatio);
          this.walkPhase += safeDt * freq;
          const phi = this.walkPhase;
          const sinPhi = Math.sin(phi);
          const strideScale = 1 - cb * 0.48;

          const runBounce = Math.abs(sinPhi) * 0.032 * speedRatio * (1 - cb * 0.65);
          tPelvisY = PELVIS_STANDING_Y + runBounce;
          tUpperRotX = -0.09 * speedRatio;
          tUpperRotY = -sinPhi * 0.1 * speedRatio;

          tLHipX = sinPhi * 0.62 * speedRatio * strideScale;
          tRHipX = -sinPhi * 0.62 * speedRatio * strideScale;
          tLHipZ = -strafeRatio * 0.08;
          tRHipZ = strafeRatio * 0.08;

          const leftFlex = Math.max(0, -Math.sin(phi - 0.45));
          const rightFlex = Math.max(0, Math.sin(phi - 0.45));
          tLKneeX = -(0.1 + leftFlex * 0.82 * speedRatio);
          tRKneeX = -(0.1 + rightFlex * 0.82 * speedRatio);

          // Hafif koşu kol salınımı
          tLShX += -sinPhi * 0.04 * speedRatio;
          tRShX += sinPhi * 0.04 * speedRatio;
        }

        // 4. Gerçek Çömelme (pelvisPivot 0.80 -> 0.44 m + dizler -1.15 / -1.08 + bel eğimi)
        if (cb > 0.001) {
          const crouchPelvis = PELVIS_CROUCH_Y + (isMoving ? Math.abs(Math.sin(this.walkPhase)) * 0.01 * speedRatio : 0);
          tPelvisY = tPelvisY * (1 - cb) + crouchPelvis * cb;
          tUpperRotX = tUpperRotX * (1 - cb) + UPPER_CROUCH_TILT_X * cb;
          tLHipX = tLHipX * (1 - cb) + (0.92 + (isMoving ? Math.sin(this.walkPhase) * 0.22 * speedRatio : 0)) * cb;
          tRHipX = tRHipX * (1 - cb) + (0.56 - (isMoving ? Math.sin(this.walkPhase) * 0.22 * speedRatio : 0)) * cb;
          tLKneeX = tLKneeX * (1 - cb) + -1.15 * cb;
          tRKneeX = tRKneeX * (1 - cb) + -1.08 * cb;
          tLShX += 0.12 * cb;
          tRShX += 0.1 * cb;
          tLElbX += 0.08 * cb;
          tRElbX += 0.1 * cb;
        }
      }

      // 6. İniş Süspansiyonu (180 ms darbe emilimi)
      if (landingEnv > 0.001) {
        tPelvisY -= 0.14 * landingEnv;
        tUpperRotX -= 0.11 * landingEnv;
        tLHipX += 0.24 * landingEnv;
        tRHipX += 0.24 * landingEnv;
        tLKneeX -= 0.44 * landingEnv;
        tRKneeX -= 0.44 * landingEnv;
        tLShX -= 0.06 * landingEnv;
        tRShX -= 0.06 * landingEnv;
        tLElbX += 0.1 * landingEnv;
        tRElbX += 0.1 * landingEnv;
      }

      // 7. Silah Geri Tepmesi (90–140 ms omuz + dirsek + gövde tepmesi)
      if (recoilKick > 0.001) {
        tUpperRotX += 0.045 * recoilKick;
        tLShX += 0.12 * recoilKick;
        tRShX += 0.12 * recoilKick;
        tLElbX += 0.14 * recoilKick;
        tRElbX += 0.2 * recoilKick;
      }

      // 8. 3P Bıçak Savurma (280 ms bel torsiyonu + omuz/dirsek açılımı)
      if (this.meleeSwingRemaining > 0) {
        this.meleeSwingRemaining = Math.max(0, this.meleeSwingRemaining - safeDt);
        const p = 1 - this.meleeSwingRemaining / MELEE_3P_SWING_DURATION_SEC;
        if (p < 0.28) {
          const t = p / 0.28;
          tUpperRotY += 0.24 * t;
          tRShX = 0.72 + (1.85 - 0.72) * t;
          tRShY = -0.2 * t;
          tRElbX = 0.58 + (0.95 - 0.58) * t;
          tLShX = 0.42;
        } else if (p < 0.65) {
          const t = (p - 0.28) / 0.37;
          tUpperRotY += 0.24 - 0.54 * t;
          tRShX = 1.85 - (1.85 - 0.45) * t;
          tRShY = -0.2 - 0.35 * t;
          tRElbX = 0.95 - (0.95 - 0.18) * t;
          socketRotY = 0.75 * t;
          tLShX = 0.42;
        } else {
          const t = (p - 0.65) / 0.35;
          tUpperRotY += -0.3 * (1 - t);
          tRShX = 0.45 + (0.72 - 0.45) * t;
          tRShY = -0.55 * (1 - t);
          tRElbX = 0.18 + (0.55 - 0.18) * t;
          socketRotY = 0.75 * (1 - t);
          tLShX = 0.42;
        }
      }
    }

    // Eklem geçiş yumuşatması (1 - exp(-16 * dt))
    const alpha = safeDt > 0 ? 1 - Math.exp(-JOINT_SMOOTH_RATE * safeDt) : 1;
    const lerp = (cur: number, target: number): number => cur + (target - cur) * alpha;

    this.curPelvisY = lerp(this.curPelvisY, tPelvisY);
    this.curUpperY = lerp(this.curUpperY, tUpperY);
    this.curUpperRotX = lerp(this.curUpperRotX, tUpperRotX);
    this.curUpperRotY = lerp(this.curUpperRotY, tUpperRotY);
    this.curUpperRotZ = lerp(this.curUpperRotZ, tUpperRotZ);
    this.curLHipX = lerp(this.curLHipX, tLHipX);
    this.curLHipZ = lerp(this.curLHipZ, tLHipZ);
    this.curRHipX = lerp(this.curRHipX, tRHipX);
    this.curRHipZ = lerp(this.curRHipZ, tRHipZ);
    this.curLKneeX = lerp(this.curLKneeX, clamp(tLKneeX, -1.35, 0));
    this.curRKneeX = lerp(this.curRKneeX, clamp(tRKneeX, -1.35, 0));
    this.curLShX = lerp(this.curLShX, tLShX);
    this.curLShY = lerp(this.curLShY, tLShY);
    this.curLShZ = lerp(this.curLShZ, tLShZ);
    this.curRShX = lerp(this.curRShX, tRShX);
    this.curRShY = lerp(this.curRShY, tRShY);
    this.curRShZ = lerp(this.curRShZ, tRShZ);
    this.curLElbX = lerp(this.curLElbX, clamp(tLElbX, 0.05, 1.85));
    this.curRElbX = lerp(this.curRElbX, clamp(tRElbX, 0.05, 1.85));

    this.applyCurrentJointTransforms(clampedHeadPitch, socketRotY);

    // Kurt bandana bağcıkları hareketle hafif salınır
    if (this.bandanaTailLeft && this.bandanaTailRight) {
      const moveRatio = clamp(pose.speedHoriz / 5.5, 0, 1);
      const sway = Math.sin(this.walkPhase * 1.1) * 0.16 * moveRatio;
      const lift = 0.26 + 0.28 * moveRatio;
      this.bandanaTailLeft.rotation.set(lift + sway, 0, -0.12 - sway * 0.4);
      this.bandanaTailRight.rotation.set(lift + 0.06 - sway, 0, 0.14 + sway * 0.4);
    }

    // CTF taşıyıcı sırt bayrağı hızla senkron dalgalanır
    if (this.carriedFlagTeam !== null && this.flagSocket.visible) {
      const speedNorm = clamp(pose.speedHoriz / 6, 0, 1);
      this.flagWavePhase += safeDt * (4.6 + speedNorm * 4.4);
      animateFlagClothGeometry(
        this.flagClothGeo,
        0.74,
        this.flagWavePhase,
        1.0,
        0.03,
        0.075 * speedNorm + 0.03,
        false
      );
    }

    if (this.nameplate) {
      this.nameplate.position.y = 2.1 - NAMEPLATE_CROUCH_DROP_Y * cb;
    }

    // 3.0 sn doğuş koruması kalkanı
    this.shieldMesh.visible = pose.spawnProtected;
    if (pose.spawnProtected) {
      this.shieldPulse += safeDt * 7;
      const shieldHeightScale = 1 - cb * 0.29;
      this.shieldMesh.scale.y = shieldHeightScale;
      this.shieldMesh.position.y = 0.95 * shieldHeightScale;
      this.shieldMaterial.opacity = 0.2 + Math.sin(this.shieldPulse) * 0.07;
    }

    // 3P namlu parlaması sönümü
    if (this.muzzleFlashRemaining > 0) {
      this.muzzleFlashRemaining -= safeDt;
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
    if (!disposedMaterials.has(this.flagClothMatRed)) {
      this.flagClothMatRed.dispose();
      disposedMaterials.add(this.flagClothMatRed);
    }
    if (!disposedMaterials.has(this.flagClothMatBlue)) {
      this.flagClothMatBlue.dispose();
      disposedMaterials.add(this.flagClothMatBlue);
    }
    this.flagClothTexRed?.dispose();
    this.flagClothTexBlue?.dispose();
    if (this.nameplate) {
      this.nameplate.material.map?.dispose();
      this.nameplate.material.dispose();
    }
  }
}
