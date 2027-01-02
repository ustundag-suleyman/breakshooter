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
  type SlideKind,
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
const PELVIS_SLIDE_Y = 0.34;
const PELVIS_WALK_SLIDE_Y = 0.38;
const UPPER_CROUCH_OFFSET_Y = -0.106;
const UPPER_CROUCH_TILT_X = -0.52;
const UPPER_SLIDE_OFFSET_Y = -0.06;
const UPPER_SLIDE_TILT_X = 0.48;
const UPPER_WALK_SLIDE_OFFSET_Y = -0.108;
const UPPER_WALK_SLIDE_TILT_X = 0.3;
const NAMEPLATE_CROUCH_DROP_Y = 0.548;
const NAMEPLATE_SLIDE_DROP_Y = 0.65;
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
  isSprinting?: boolean;
  isSliding?: boolean;
  slideKind?: SlideKind;
  slideDirX?: number;
  slideDirZ?: number;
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

const HERO_BEVEL_SEGMENTS = 2;
const LIMB_BEVEL_SEGMENTS = 1;
const OUTLINE_THICKNESS_M = 0.0085;

/**
 * V1_8_5_SQUARE_CHARACTER_SPEC.md §3.1:
 * Modül düzeyinde paylaşımlı koyu kömür inverted-hull siluet kontur malzemesi
 * (dispose sırasında paylaşımlı olduğu için silinmez).
 */
const sharedOutlineMaterial = new THREE.MeshBasicMaterial({
  color: 0x151921,
  side: THREE.BackSide,
  depthWrite: true,
  fog: true,
});
sharedOutlineMaterial.userData.sharedRigMaterial = true;

type BodyMaterialSlot =
  | 'headFront'
  | 'headSide'
  | 'torso'
  | 'vest'
  | 'upperArm'
  | 'forearm'
  | 'thigh'
  | 'shin'
  | 'gear'
  | 'boot'
  | 'fabric'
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

interface CachedPivotBundle {
  entries: CachedPivotMeshEntry[];
  outline: THREE.BufferGeometry | null;
}

interface CachedOperatorBodyGeometries {
  leftHip: CachedPivotBundle;
  leftKnee: CachedPivotBundle;
  rightHip: CachedPivotBundle;
  rightKnee: CachedPivotBundle;
  upperRoot: CachedPivotBundle;
  head: CachedPivotBundle;
  leftShoulder: CachedPivotBundle;
  leftElbow: CachedPivotBundle;
  rightShoulder: CachedPivotBundle;
  rightElbow: CachedPivotBundle;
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

function remapGeometryUvV(
  geometry: THREE.BufferGeometry,
  vMin: number,
  vMax: number
): THREE.BufferGeometry {
  const uv = geometry.getAttribute('uv');
  if (uv) {
    const span = vMax - vMin;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setY(i, vMin + uv.getY(i) * span);
    }
    uv.needsUpdate = true;
  }
  return geometry;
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
 * V1_8_5_SQUARE_CHARACTER_SPEC.md §3.1:
 * Bir pivotun kontur alacak hero geometrilerini birleştirir, eş-konumlu vertex'ler
 * için pürüzsüz ortalama normal hesaplar, `thickness` kadar dışa şişirir ve yalnızca
 * `position` + `index` ile minimum VRAM'li paylaşımlı kontur geometrisi üretir.
 */
function createInvertedHullOutlineGeometry(
  geoms: THREE.BufferGeometry[],
  thickness = OUTLINE_THICKNESS_M
): THREE.BufferGeometry | null {
  if (geoms.length === 0) return null;
  const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
  if (geoms.length > 1) {
    for (let i = 0; i < geoms.length; i += 1) {
      geoms[i].dispose();
    }
  }
  if (!merged) return null;

  if (!merged.attributes.normal) {
    merged.computeVertexNormals();
  }

  const posAttr = merged.attributes.position as THREE.BufferAttribute;
  const normAttr = merged.attributes.normal as THREE.BufferAttribute;
  const smoothMap = new Map<string, [number, number, number]>();

  for (let i = 0; i < posAttr.count; i += 1) {
    const key = `${Math.round(posAttr.getX(i) * 1e4)},${Math.round(
      posAttr.getY(i) * 1e4
    )},${Math.round(posAttr.getZ(i) * 1e4)}`;
    let acc = smoothMap.get(key);
    if (!acc) {
      acc = [0, 0, 0];
      smoothMap.set(key, acc);
    }
    acc[0] += normAttr.getX(i);
    acc[1] += normAttr.getY(i);
    acc[2] += normAttr.getZ(i);
  }

  for (const acc of smoothMap.values()) {
    const len = Math.hypot(acc[0], acc[1], acc[2]);
    if (len > 1e-6) {
      acc[0] /= len;
      acc[1] /= len;
      acc[2] /= len;
    }
  }

  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    const sn = smoothMap.get(key)!;
    posAttr.setXYZ(
      i,
      x + sn[0] * thickness,
      y + sn[1] * thickness,
      z + sn[2] * thickness
    );
  }
  posAttr.needsUpdate = true;

  for (const attrKey of Object.keys(merged.attributes)) {
    if (attrKey !== 'position') {
      merged.deleteAttribute(attrKey);
    }
  }

  const indexed = mergeVertices(merged, 1e-4);
  merged.dispose();
  indexed.clearGroups();
  return markSharedRigGeometry(indexed);
}

/**
 * V1_8_5_SQUARE_CHARACTER_SPEC.md §1.4:
 * İnce pahlı kare kafayı (0.340 × 0.336 × 0.340 m) 5 yan/arka yüz (headSide)
 * ve -Z ön yüz (headFront) olarak böler; -Z yüzü ters/aynalı olmadan dik oturur.
 */
function createSplitBeveledHeadGeometries(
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
  private readonly outlineGeoms: THREE.BufferGeometry[] = [];
  private readonly collectOutline: boolean;

  constructor(collectOutline: boolean) {
    this.collectOutline = collectOutline;
  }

  private pushOutlineShell(
    outlineSource: THREE.BufferGeometry,
    matrix: THREE.Matrix4
  ): void {
    const nonIdx = outlineSource.index ? outlineSource.toNonIndexed() : outlineSource.clone();
    outlineSource.dispose();
    nonIdx.clearGroups();
    nonIdx.applyMatrix4(matrix);
    for (const key of Object.keys(nonIdx.attributes)) {
      if (key !== 'position' && key !== 'normal') {
        nonIdx.deleteAttribute(key);
      }
    }
    if (!nonIdx.attributes.normal) {
      nonIdx.computeVertexNormals();
    }
    this.outlineGeoms.push(nonIdx);
  }

  public addOutlineOnlyRoundedBox(
    w: number,
    h: number,
    d: number,
    radius: number,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0
  ): void {
    if (!this.collectOutline) return;
    _mergePos.set(x, y, z);
    _mergeEuler.set(rotX, rotY, rotZ);
    _mergeQuat.setFromEuler(_mergeEuler);
    _mergeScale.set(1, 1, 1);
    _mergeMatrix.compose(_mergePos, _mergeQuat, _mergeScale);
    const shell =
      radius > 0
        ? new RoundedBoxGeometry(w, h, d, LIMB_BEVEL_SEGMENTS, radius)
        : new THREE.BoxGeometry(w, h, d);
    this.pushOutlineShell(shell, _mergeMatrix);
  }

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
    outlineShell?: THREE.BufferGeometry | null
  ): void {
    _mergePos.set(x, y, z);
    _mergeEuler.set(rotX, rotY, rotZ);
    _mergeQuat.setFromEuler(_mergeEuler);
    _mergeScale.set(1, 1, 1);
    _mergeMatrix.compose(_mergePos, _mergeQuat, _mergeScale);

    const effectiveColor = slot === 'fabric' || slot === 'gear' ? colorHex : null;
    const prepared = normalizeGeometryForMerge(geometry, effectiveColor, _mergeMatrix);
    let list = this.buckets.get(slot);
    if (!list) {
      list = [];
      this.buckets.set(slot, list);
    }
    list.push(prepared);

    if (this.collectOutline && outlineShell) {
      this.pushOutlineShell(outlineShell, _mergeMatrix);
    } else if (outlineShell) {
      outlineShell.dispose();
    }
  }

  public addBeveledBlock(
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
    includeOutline = true,
    outlineUseBox = false
  ): void {
    const geo =
      radius > 0 && segments > 0
        ? new RoundedBoxGeometry(w, h, d, segments, radius)
        : new THREE.BoxGeometry(w, h, d);
    const shell =
      this.collectOutline && includeOutline
        ? outlineUseBox || radius <= 0
          ? new THREE.BoxGeometry(w, h, d)
          : new RoundedBoxGeometry(w, h, d, LIMB_BEVEL_SEGMENTS, radius)
        : null;
    this.addGeometry(geo, slot, colorHex, x, y, z, rotX, rotY, rotZ, shell);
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
    includeOutline = false
  ): void {
    const shell =
      this.collectOutline && includeOutline ? new THREE.BoxGeometry(w, h, d) : null;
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
      shell
    );
  }

  public buildBundle(extraEntries: CachedPivotMeshEntry[] = []): CachedPivotBundle {
    const entries: CachedPivotMeshEntry[] = [...extraEntries];
    for (const [slot, geoms] of this.buckets) {
      const indexed = finalizeMergedGeometry(geoms, true);
      if (!indexed) continue;
      entries.push({ slot, geometry: indexed });
    }
    this.buckets.clear();
    const outline = this.collectOutline
      ? createInvertedHullOutlineGeometry(this.outlineGeoms, OUTLINE_THICKNESS_M)
      : null;
    this.outlineGeoms.length = 0;
    return { entries, outline };
  }
}

function getOperatorSkinHex(operatorId: OperatorId): number {
  return operatorId === 'tilki'
    ? 0xf0b082
    : operatorId === 'kurt'
      ? 0xe49e6e
      : operatorId === 'sahin'
        ? 0xe8a577
        : 0xeca979;
}

/**
 * Breakshooter v1.8.5 — Seçenek 1: Hafif Pahlı Taktik Kare (Sıfır Oval):
 * Önbellek anahtarı `${visualStyle}:${operatorId}:${team}`:
 * - Gövde, kafa, uzuv, mafsal ve 4 operatör aksesuarında yalnızca ince pahlı
 *   `RoundedBoxGeometry` ve `BoxGeometry` kullanılır (oval/küre/kapsül/silindir/torus YOK).
 * - `stylized`: ince kenar pahı (`0.010–0.022 m`) + 10 pivotta pürüzsüz ortalama normalli
 *   koyu kömür (`#151921`, `0.0085 m`) inverted-hull siluet konturu.
 * - `classic`: aynı sıfır-oval taktik kare siluet, sade pah (`0.008–0.010 m`), kontur kapalı.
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
  const heroSeg = isStylized ? HERO_BEVEL_SEGMENTS : LIMB_BEVEL_SEGMENTS;
  const limbSeg = LIMB_BEVEL_SEGMENTS;
  const detailSeg = isStylized ? LIMB_BEVEL_SEGMENTS : 0;

  const rHero = (sty: number) => (isStylized ? sty : 0.01);
  const rLimb = (sty: number) => (isStylized ? sty : 0.008);
  const rDetail = (sty: number) => (isStylized ? sty : 0);

  // v1.9.1 §3.3 Takım & Ekipman Paleti (Kırmızı: mat füme/grafit, Mavi: değişmez)
  const gearMidHex = isRed ? 0x666c76 : 0x7588a1;
  const gearDarkHex = isRed ? 0x525760 : 0x5d7087;
  const gearStrapHex = isRed ? 0x424750 : 0x4b5461;
  const gloveHex = isRed ? 0x484e57 : 0x545f6e;
  const buckleMetalHex = 0xc5d1df;
  const teamBrightHex = isRed ? 0xe03e36 : 0x3b82f6;
  const teamGearStripeHex = isRed ? 0xff5a52 : 0x5ca4ff;
  const skinHex = getOperatorSkinHex(operatorId);

  // =========================================================================
  // 1. UYLUKLAR (leftHipPivot / rightHipPivot, Y: 0 .. -0.39)
  // =========================================================================
  const buildHipBundle = (side: -1 | 1): CachedPivotBundle => {
    const batch = new PivotMeshBatcher(isStylized);
    // İçe gömülü bindirmeli kare-pahlı uyluk bloğu (üst +0.0125, alt -0.4025 -> boşluksuz)
    batch.addBeveledBlock(
      0.21,
      0.415,
      0.22,
      rLimb(0.016),
      limbSeg,
      'thigh',
      null,
      0,
      -0.195,
      0,
      0,
      0,
      0,
      true
    );

    if (side === 1) {
      // Sağ uyluk: Kaplan & Tilki için koyu 3D tabanca kılıfı (stylized); Kurt & Şahin'de kamuflaj taktik cep
      const useGearHolster =
        isStylized && (operatorId === 'kaplan' || operatorId === 'tilki');
      if (useGearHolster) {
        batch.addBeveledBlock(
          0.06,
          0.17,
          0.112,
          rDetail(0.012),
          detailSeg,
          'gear',
          gearDarkHex,
          0.118,
          -0.195,
          -0.008,
          0,
          0,
          0,
          true,
          true
        );
        batch.addBox(0.224, 0.034, 0.232, 'gear', gearStrapHex, 0, -0.175, 0, 0, 0, 0, false);
      } else {
        batch.addBeveledBlock(
          0.056,
          0.162,
          0.112,
          rDetail(0.012),
          detailSeg,
          'thigh',
          null,
          0.116,
          -0.195,
          -0.006,
          0,
          0,
          0,
          true,
          true
        );
      }
    } else {
      // Sol uyluk: yan kamuflaj kargo cebi
      batch.addBeveledBlock(
        0.046,
        0.134,
        0.11,
        rDetail(0.012),
        detailSeg,
        'thigh',
        null,
        -0.113,
        -0.21,
        0.008,
        0,
        0,
        0,
        true,
        true
      );
    }

    return batch.buildBundle();
  };

  // =========================================================================
  // 2. DİZ MAFSALI + BALDIR + KARE DİZLİK + BOT (left/rightKneePivot, Y: 0 .. -0.41)
  // =========================================================================
  const buildKneeBundle = (): CachedPivotBundle => {
    const batch = new PivotMeshBatcher(isStylized);

    // Baldır üst bindirmesi (üst +0.0225 uyluğa gömülür, alt -0.2725 bota bindirilir)
    batch.addBeveledBlock(
      0.192,
      0.295,
      0.202,
      rLimb(0.015),
      limbSeg,
      'shin',
      null,
      0,
      -0.125,
      0,
      0,
      0,
      0,
      true
    );

    // §1.3 Gömülü kare blok diz mafsalı çekirdeği + ön kare pahlı dizlik
    const kneePadW = operatorId === 'sahin' ? 0.174 : 0.16;
    const kneePadH = operatorId === 'sahin' ? 0.148 : 0.138;
    const kneePadD = operatorId === 'sahin' ? 0.056 : 0.044;

    if (isStylized) {
      batch.addBeveledBlock(
        0.172,
        0.112,
        0.184,
        rLimb(0.014),
        limbSeg,
        'gear',
        gearStrapHex,
        0,
        0,
        0.004,
        0,
        0,
        0,
        true,
        true
      );
      batch.addBeveledBlock(
        kneePadW,
        kneePadH,
        kneePadD,
        rDetail(0.012),
        detailSeg,
        'gear',
        gearDarkHex,
        0,
        0.006,
        -0.106,
        0,
        0,
        0,
        true,
        true
      );
      batch.addBox(
        0.124,
        0.102,
        0.024,
        'gear',
        gearMidHex,
        0,
        0.006,
        -0.122,
        0,
        0,
        0,
        false
      );
      batch.addBox(0.204, 0.032, 0.212, 'gear', gearStrapHex, 0, 0.004, 0, 0, 0, 0, false);
      // v1.8.6 §1.2 #4: dizlik üst kenarı takım şeridi (gear slotu -> ek draw call yok)
      batch.addBox(
        0.19,
        0.02,
        0.02,
        'gear',
        teamGearStripeHex,
        0,
        0.006 + kneePadH / 2 - 0.002,
        -0.118,
        0,
        0,
        0,
        false
      );
      // v1.8.6 §1.2 #5: bot üst manşeti takım bandı (paça/bot birleşimi, kontur hariç)
      batch.addBox(
        0.212,
        0.025,
        0.258,
        'gear',
        teamGearStripeHex,
        0,
        -0.262,
        -0.014,
        0,
        0,
        0,
        false
      );
    } else {
      // Classic mod: sıfır-oval gömülü mafsal + sade kare dizlik (draw call bütçesi <= 22 için boot/shin'e entegre)
      batch.addBox(0.172, 0.11, 0.184, 'shin', null, 0, 0, 0.004);
      batch.addBox(kneePadW, kneePadH, kneePadD, 'boot', null, 0, 0.006, -0.106);
    }

    // §1.4 Bot gövdesi + kalın dişli taban (taban alt ucu -0.385 - 0.023 = -0.408 m -> atletik duruşta Y_world = 0.000 ± 0.001 m!)
    batch.addBeveledBlock(
      0.204,
      0.135,
      0.244,
      rLimb(0.015),
      limbSeg,
      'boot',
      null,
      0,
      -0.318,
      -0.014,
      0,
      0,
      0,
      true
    );
    batch.addBeveledBlock(
      0.218,
      0.046,
      0.284,
      rLimb(0.008),
      limbSeg,
      'boot',
      null,
      0,
      -0.385,
      -0.022,
      0,
      0,
      0,
      true,
      true
    );

    return batch.buildBundle();
  };

  // =========================================================================
  // 3. BEL / GÖVDE / HÜCUM YELEĞİ / ŞARJÖR CEPLERİ / KEMER (upperRoot)
  // =========================================================================
  const upperBatch = new PivotMeshBatcher(isStylized);
  const vestW =
    operatorId === 'sahin'
      ? 0.556
      : operatorId === 'tilki'
        ? 0.488
        : operatorId === 'kurt'
          ? 0.506
          : 0.52;
  const vestH = operatorId === 'sahin' ? 0.46 : operatorId === 'tilki' ? 0.435 : 0.45;
  const vestD =
    operatorId === 'sahin'
      ? 0.354
      : operatorId === 'tilki'
        ? 0.314
        : operatorId === 'kurt'
          ? 0.326
          : 0.334;

  // §1.3 Pelvis kapatma bloğu + ana gövde (torso dijital kamuflaj)
  upperBatch.addBeveledBlock(
    0.47,
    0.13,
    0.268,
    rLimb(0.016),
    limbSeg,
    'torso',
    null,
    0,
    0.025,
    0,
    0,
    0,
    0,
    true,
    true
  );
  upperBatch.addBeveledBlock(
    0.486,
    0.61,
    0.276,
    rHero(0.02),
    heroSeg,
    'torso',
    null,
    0,
    0.31,
    0,
    0,
    0,
    0,
    true
  );

  // §1.4 Hücum yeleği + ön/arka balistik plaka + omuz askıları + 3'lü şarjör cebi (vest MOLLE dokulu!)
  upperBatch.addBeveledBlock(
    vestW,
    vestH,
    vestD,
    rHero(0.02),
    heroSeg,
    'vest',
    null,
    0,
    0.34,
    0,
    0,
    0,
    0,
    true
  );
  upperBatch.addBeveledBlock(
    0.348,
    0.24,
    0.04,
    rDetail(0.012),
    detailSeg,
    'vest',
    null,
    0,
    0.405,
    -(vestD * 0.5 + 0.006),
    0,
    0,
    0,
    true,
    true
  );
  upperBatch.addBeveledBlock(
    0.348,
    0.28,
    0.04,
    rDetail(0.012),
    detailSeg,
    'vest',
    null,
    0,
    0.39,
    vestD * 0.5 + 0.006,
    0,
    0,
    0,
    true,
    true
  );
  // Omuz askıları
  upperBatch.addBox(0.092, 0.13, vestD - 0.01, 'vest', null, -0.16, 0.57, 0);
  upperBatch.addBox(0.092, 0.13, vestD - 0.01, 'vest', null, 0.16, 0.57, 0);
  // 3'lü kare pahlı şarjör cebi
  for (let i = -1; i <= 1; i += 1) {
    upperBatch.addBeveledBlock(
      0.098,
      0.146,
      0.058,
      rDetail(0.012),
      detailSeg,
      'vest',
      null,
      i * 0.122,
      0.232,
      -(vestD * 0.5 + 0.022),
      0,
      0,
      0,
      true,
      true
    );
  }

  // Göğüs & sırt yüksek görünürlüklü takım barları (accent, kontur hariç)
  upperBatch.addBox(
    0.296,
    0.056,
    0.024,
    'accent',
    null,
    0,
    0.468,
    -(vestD * 0.5 + 0.024),
    0,
    0,
    0,
    false
  );
  upperBatch.addBox(
    0.296,
    0.056,
    0.024,
    'accent',
    null,
    0,
    0.468,
    vestD * 0.5 + 0.024,
    0,
    0,
    0,
    false
  );

  // v1.8.6 §1.2 #3: yelek omuz askıları üstü ince takım kutuları (stylized; classic'te yalnızca doku)
  if (isStylized) {
    for (const sx of [-1, 1] as const) {
      upperBatch.addBox(
        0.05,
        0.02,
        0.24,
        'accent',
        null,
        sx * 0.182,
        0.6395,
        0,
        0,
        0,
        0,
        false
      );
    }
  }

  // Bel kemeri + metal toka + yan cepler + kare yaka
  const beltSlot: BodyMaterialSlot = isStylized ? 'gear' : 'vest';
  upperBatch.addBeveledBlock(
    vestW + 0.018,
    0.07,
    vestD - 0.014,
    rDetail(0.01),
    detailSeg,
    beltSlot,
    gearDarkHex,
    0,
    0.058,
    0,
    0,
    0,
    0,
    true,
    true
  );
  upperBatch.addBox(
    0.104,
    0.076,
    0.032,
    beltSlot,
    buckleMetalHex,
    0,
    0.058,
    -(vestD * 0.5),
    0,
    0,
    0,
    false
  );
  upperBatch.addBox(
    0.056,
    0.11,
    0.102,
    beltSlot,
    gearDarkHex,
    -(vestW * 0.5 + 0.022),
    0.095,
    0.01,
    0,
    0,
    0,
    false
  );
  upperBatch.addBox(
    0.052,
    0.1,
    0.094,
    beltSlot,
    gearDarkHex,
    vestW * 0.5 + 0.02,
    0.095,
    0.02,
    0,
    0,
    0,
    false
  );

  if (operatorId === 'sahin') {
    // §4.5 Şahin yüksek zırhlı boyun yakası
    upperBatch.addBeveledBlock(
      0.268,
      0.078,
      0.258,
      rDetail(0.013),
      detailSeg,
      beltSlot,
      gearMidHex,
      0,
      0.612,
      0,
      0,
      0,
      0,
      true,
      true
    );
  } else {
    upperBatch.addBeveledBlock(
      0.22,
      0.058,
      0.22,
      rDetail(0.012),
      detailSeg,
      beltSlot,
      gearDarkHex,
      0,
      0.606,
      0,
      0,
      0,
      0,
      true,
      true
    );
  }

  // =========================================================================
  // 4. KAFA + 4 OPERATÖR AKSESUARI (headPivot @ Y = +0.62 -> tepe ~0.372 m)
  //    Ayakta: 0.80 + 0.62 + 0.372 (+0.0085 outline) = 1.792..1.8005 m
  //    Çömelme: 0.872 + 0.372 (+0.0085 outline) = 1.244..1.2525 m
  // =========================================================================
  const { sideGeo, frontGeo } = createSplitBeveledHeadGeometries(
    0.34,
    0.336,
    0.34,
    heroSeg,
    rHero(0.018),
    0.168
  );
  const headBaseEntries: CachedPivotMeshEntry[] = [
    { slot: 'headSide', geometry: sideGeo },
    { slot: 'headFront', geometry: frontGeo },
  ];
  const headBatch = new PivotMeshBatcher(isStylized);
  headBatch.addOutlineOnlyRoundedBox(0.34, 0.336, 0.34, rHero(0.018), 0, 0.168, 0);

  // Kare boyun bloğu (headPivot tabanında, çene altı)
  if (operatorId === 'kaplan') {
    headBatch.addBox(0.168, 0.088, 0.168, 'gear', 0xffc69c, 0, 0.016, 0, 0, 0, 0, false);
  } else {
    headBatch.addBox(0.168, 0.088, 0.168, 'fabric', skinHex, 0, 0.016, 0, 0, 0, 0, false);
  }

  const bandanaTails: CachedBandanaTailSpec[] = [];

  if (operatorId === 'kaplan') {
    // §4.2 KAPLAN — Miğferli Ağır Piyade (v1.9.1 Kırmızı: mat füme balistik miğfer)
    const helmetHex = isRed ? 0x565b64 : 0x627c9c;
    const helmetHiHex = isRed ? 0x686e79 : 0x7692b3;
    const goggleFrameHex = 0x72808e;

    // Ana kare-pahlı balistik miğfer kabuğu (top: 0.285 + 0.0725 = 0.3575)
    headBatch.addBeveledBlock(
      0.392,
      0.145,
      0.402,
      rHero(0.018),
      heroSeg,
      'gear',
      helmetHex,
      0,
      0.285,
      0.01,
      0,
      0,
      0,
      true
    );
    // Üst miğfer tepe tablası (top: 0.348 + 0.022 = 0.370 m -> stylized +outline = 1.7987 m)
    headBatch.addBeveledBlock(
      0.312,
      0.044,
      0.33,
      rLimb(0.014),
      limbSeg,
      'gear',
      helmetHiHex,
      0,
      0.348,
      0.01,
      0,
      0,
      0,
      true,
      true
    );
    // Merkez tepe takım şeridi + ön/arka alın düşüş şeridi (referanstaki en ayırt edici detay!)
    const stripeSlot: BodyMaterialSlot = isStylized ? 'accent' : 'gear';
    headBatch.addBox(
      0.064,
      0.02,
      0.365,
      stripeSlot,
      teamGearStripeHex,
      0,
      0.361,
      0.008,
      0,
      0,
      0,
      false
    );
    headBatch.addBox(
      0.064,
      0.066,
      0.02,
      stripeSlot,
      teamGearStripeHex,
      0,
      0.332,
      -0.194,
      0,
      0,
      0,
      false
    );
    headBatch.addBox(
      0.064,
      0.066,
      0.02,
      stripeSlot,
      teamGearStripeHex,
      0,
      0.332,
      0.21,
      0,
      0,
      0,
      false
    );

    // v1.8.6 §1.2 #1: kask yan takım bandı (2 küçük kutu, stylized)
    if (isStylized) {
      for (const sx of [-1, 1] as const) {
        headBatch.addBox(0.02, 0.05, 0.2, 'accent', null, sx * 0.204, 0.322, 0.01, 0, 0, 0, false);
      }
    }

    // Yan kulak koruma zırh blokları + alt kulaklık çıkıntısı
    for (const side of [-1, 1] as const) {
      headBatch.addBeveledBlock(
        0.056,
        0.155,
        0.242,
        rDetail(0.013),
        detailSeg,
        'gear',
        helmetHex,
        side * 0.194,
        0.205,
        0.036,
        0,
        0,
        0,
        true,
        true
      );
      headBatch.addBeveledBlock(
        0.046,
        0.095,
        0.11,
        rDetail(0.011),
        detailSeg,
        'gear',
        gearDarkHex,
        side * 0.212,
        0.16,
        0.024,
        0,
        0,
        0,
        true,
        true
      );
    }

    // Ön çıkıntılı açık arduvaz-gri (#586470) kare gözlük çerçevesi + gömülü mavi-gri vizör camı + çapraz parlama şeritleri
    headBatch.addBeveledBlock(
      0.336,
      0.112,
      0.072,
      rDetail(0.013),
      detailSeg,
      'gear',
      goggleFrameHex,
      0,
      0.29,
      -0.184,
      -0.05,
      0,
      0,
      true,
      true
    );
    // Üst/alt/yan çıkıntılı çerçeve kenarlıkları + burun köprüsü (düz tuğla görünümünü kırar)
    headBatch.addBox(0.324, 0.018, 0.024, 'gear', 0x8796a6, 0, 0.336, -0.214, -0.05, 0, 0, false);
    headBatch.addBox(0.324, 0.016, 0.024, 'gear', goggleFrameHex, 0, 0.244, -0.21, -0.05, 0, 0, false);
    headBatch.addBox(0.022, 0.088, 0.024, 'gear', goggleFrameHex, -0.154, 0.29, -0.212, -0.05, 0, 0, false);
    headBatch.addBox(0.022, 0.088, 0.024, 'gear', goggleFrameHex, 0.154, 0.29, -0.212, -0.05, 0, 0, false);
    headBatch.addBox(0.024, 0.028, 0.02, 'gear', gearDarkHex, 0, 0.256, -0.218, -0.05, 0, 0, false);
    // Koyu yansımalı mavi-gri vizör camı
    headBatch.addBox(
      0.284,
      0.072,
      0.032,
      'goggleLens',
      null,
      0,
      0.29,
      -0.21,
      -0.05,
      0,
      0,
      false
    );
    // Vizör camı üzerinde iki keskin çapraz parlama şeridi (ek draw call olmadan)
    headBatch.addBox(0.022, 0.058, 0.006, 'gear', 0xdcebf9, -0.064, 0.292, -0.228, -0.05, 0, -0.52, false);
    headBatch.addBox(0.011, 0.054, 0.006, 'gear', 0xb8d4ee, -0.032, 0.29, -0.228, -0.05, 0, -0.52, false);
    headBatch.addBox(0.016, 0.048, 0.006, 'gear', 0xc9e0f5, 0.072, 0.292, -0.228, -0.05, 0, -0.52, false);
    headBatch.addBox(0.408, 0.038, 0.388, 'gear', gearStrapHex, 0, 0.286, 0.01, 0, 0, 0, false);

    // Kare çene kayışı + kare boom mikrofon (kontur hariç)
    headBatch.addBox(0.022, 0.15, 0.032, 'gear', gearStrapHex, -0.172, 0.088, -0.045);
    headBatch.addBox(0.022, 0.15, 0.032, 'gear', gearStrapHex, 0.172, 0.088, -0.045);
    headBatch.addBox(0.352, 0.024, 0.04, 'gear', gearStrapHex, 0, 0.008, -0.065);
    headBatch.addBox(0.011, 0.14, 0.011, 'gear', gearStrapHex, -0.168, 0.092, -0.082, 1.28, 0, -0.14);
    headBatch.addBox(0.024, 0.02, 0.022, 'gear', gearMidHex, -0.074, 0.072, -0.178);
  } else if (operatorId === 'tilki') {
    // §4.3 TİLKİ — Kulaklıklı Keşif Uzmanı (alın ve kulaklık üstünden yükselen sıcak kestane-kahve dikenli saç)
    const hairDarkHex = 0x4e3a2d;
    const hairBackHex = 0x423025;
    const hairMidHex = 0x5f4737;
    const hairHiHex = 0x735744;

    // Saç tabanı & arka ense saç bloğu
    headBatch.addBeveledBlock(
      0.354,
      0.064,
      0.356,
      rDetail(0.013),
      detailSeg,
      'fabric',
      hairDarkHex,
      0,
      0.308,
      0.008,
      0,
      0,
      0,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.34,
      0.158,
      0.066,
      rDetail(0.012),
      detailSeg,
      'fabric',
      hairBackHex,
      0,
      0.236,
      0.162,
      0,
      0,
      0,
      true,
      true
    );
    // 6 katmanlı, alın ve kulaklık köprüsünün üstünden belirgin yükselen dikenli/taranmış blok saç tutamları (tepe = 0.3702 m)
    headBatch.addBeveledBlock(
      0.09,
      0.082,
      0.136,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairHiHex,
      -0.096,
      0.306,
      -0.042,
      0.18,
      0.1,
      0.22,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.1,
      0.088,
      0.144,
      rDetail(0.012),
      detailSeg,
      'fabric',
      hairMidHex,
      -0.012,
      0.306,
      -0.05,
      0.2,
      0.04,
      0.14,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.094,
      0.084,
      0.138,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairHiHex,
      0.082,
      0.304,
      -0.042,
      0.18,
      -0.1,
      -0.14,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.084,
      0.074,
      0.118,
      rDetail(0.01),
      detailSeg,
      'fabric',
      hairMidHex,
      -0.064,
      0.306,
      -0.114,
      0.24,
      0.08,
      0.16,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.088,
      0.078,
      0.12,
      rDetail(0.01),
      detailSeg,
      'fabric',
      hairHiHex,
      0.048,
      0.306,
      -0.112,
      0.24,
      -0.06,
      -0.12,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.106,
      0.066,
      0.14,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairDarkHex,
      0,
      0.316,
      0.045,
      -0.14,
      0,
      0.06,
      true,
      true
    );

    // Kare-pahlı aktif kulaklık & köprü kafa bandı (dikenli saç tutamlarının hemen arkasında oturur)
    headBatch.addBeveledBlock(
      0.398,
      0.024,
      0.048,
      rLimb(0.008),
      limbSeg,
      'gear',
      gearMidHex,
      0,
      0.332,
      0.058,
      0,
      0,
      0,
      true,
      true
    );
    // v1.8.6 §1.2 #1: kulaklık köprü bandı üstü takım şeridi (gear slotu -> ek draw call yok)
    if (isStylized) {
      headBatch.addBox(0.404, 0.012, 0.03, 'gear', teamGearStripeHex, 0, 0.3475, 0.058, 0, 0, 0, false);
    }
    for (const side of [-1, 1] as const) {
      headBatch.addBeveledBlock(
        0.028,
        0.162,
        0.046,
        rLimb(0.008),
        limbSeg,
        'gear',
        gearMidHex,
        side * 0.194,
        0.252,
        0.04,
        0,
        0,
        0,
        true,
        true
      );
      headBatch.addBeveledBlock(
        0.072,
        0.148,
        0.124,
        rDetail(0.013),
        detailSeg,
        'gear',
        gearDarkHex,
        side * 0.198,
        0.168,
        0.024,
        0,
        0,
        0,
        true,
        true
      );
      // Kulaklık dış takım rengi belirgin kare vurgusu (fabric saf canlı renk -> ek draw call yok, bütçe <= 34 korunur)
      headBatch.addBox(
        0.024,
        0.098,
        0.082,
        'fabric',
        isRed ? 0xf24840 : 0x4594ff,
        side * 0.23,
        0.168,
        0.024,
        0,
        0,
        0,
        false
      );
    }
    // Kare boom mikrofon
    headBatch.addBox(0.011, 0.14, 0.011, 'gear', gearStrapHex, -0.17, 0.102, -0.078, 1.32, 0, -0.12);
    headBatch.addBox(0.024, 0.02, 0.022, 'gear', gearMidHex, -0.072, 0.082, -0.178);
  } else if (operatorId === 'kurt') {
    // §4.4 KURT — Bandanalı Komando (hacimli kestane-kahve dağınık saç + yana savrulan 2 kırmızı bandana kurdelesi)
    const hairDarkHex = 0x3d2d24;
    const hairMidHex = 0x523e32;
    const hairHiHex = 0x644c3d;

    // Dağınık açılı blok saç tabanı + 5 hacimli üst tutam (tepe = 0.3681 m)
    headBatch.addBeveledBlock(
      0.348,
      0.056,
      0.348,
      rDetail(0.012),
      detailSeg,
      'fabric',
      hairDarkHex,
      0,
      0.31,
      0.006,
      0,
      0,
      0,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.106,
      0.068,
      0.14,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairMidHex,
      0,
      0.32,
      -0.02,
      0.14,
      0,
      0.04,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.112,
      0.066,
      0.144,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairHiHex,
      -0.084,
      0.314,
      -0.028,
      0.16,
      0.1,
      0.18,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.112,
      0.066,
      0.144,
      rDetail(0.011),
      detailSeg,
      'fabric',
      hairMidHex,
      0.082,
      0.314,
      -0.018,
      0.16,
      -0.1,
      -0.16,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.102,
      0.056,
      0.122,
      rDetail(0.01),
      detailSeg,
      'fabric',
      hairHiHex,
      -0.078,
      0.316,
      0.066,
      -0.14,
      0.06,
      0.14,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.102,
      0.056,
      0.122,
      rDetail(0.01),
      detailSeg,
      'fabric',
      hairDarkHex,
      0.078,
      0.316,
      0.066,
      -0.14,
      -0.06,
      -0.14,
      true,
      true
    );

    // Alnı saran kare-pahlı takım bandanası + sağ-arka (izleyici sağında görünen -X) kare düğüm
    headBatch.addBeveledBlock(
      0.378,
      0.076,
      0.378,
      rLimb(0.014),
      limbSeg,
      'accent',
      null,
      0,
      0.266,
      0,
      0,
      0,
      0,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.078,
      0.076,
      0.076,
      rDetail(0.012),
      detailSeg,
      'accent',
      null,
      -0.186,
      0.26,
      0.108,
      0,
      0.35,
      0,
      true,
      true
    );

    // 2 adet önden ve 3/4 açıdan açıkça görünen, yana savrulan animasyonlu kırmızı blok bandana kurdelesi
    const makeSideTailGeometry = (lengthX: number, heightY: number): THREE.BufferGeometry => {
      const raw = isStylized
        ? new RoundedBoxGeometry(lengthX, heightY, 0.028, LIMB_BEVEL_SEGMENTS, 0.008)
        : new THREE.BoxGeometry(lengthX, heightY, 0.028);
      raw.translate(-lengthX * 0.5, 0, 0);
      raw.clearGroups();
      const indexed = mergeVertices(raw, 1e-4);
      indexed.clearGroups();
      raw.dispose();
      return markSharedRigGeometry(indexed);
    };

    bandanaTails.push(
      {
        name: 'kurt-bandana-tail-left',
        geometry: makeSideTailGeometry(0.22, 0.048),
        position: [-0.188, 0.268, 0.102],
        rotation: [0.12, 0.28, -0.14],
      },
      {
        name: 'kurt-bandana-tail-right',
        geometry: makeSideTailGeometry(0.24, 0.046),
        position: [-0.188, 0.246, 0.118],
        rotation: [0.18, 0.22, 0.56],
      }
    );
  } else {
    // §4.5 ŞAHİN — Bereli Ağır Zırhlı Komutan (v1.9.1 Kırmızı: mat füme bere, Mavi: arduvaz-mavi)
    const beretTrimHex = isRed ? 0x292d34 : 0x2c3746;
    const beretMainHex = isRed ? 0x383d46 : 0x3e4d60;
    const beretCrownHex = isRed ? 0x4a505c : 0x506278;
    const beretDroopHex = isRed ? 0x323740 : 0x364456;
    const beardHex = 0x4d3a2c;
    const beardDarkHex = 0x3d2d21;
    const mustacheHex = 0x634c3a;

    // Alt bere kenar şeridi + takım rengi bere bandı
    headBatch.addBox(0.366, 0.022, 0.366, 'fabric', beretTrimHex, 0, 0.28, 0);
    headBatch.addBox(0.372, 0.04, 0.372, 'fabric', teamBrightHex, 0, 0.3, 0);
    // Ana yana yatık bere gövdesi + üst taç + sağ sarkma kıvrımı (tepe = 0.3712 m)
    headBatch.addBeveledBlock(
      0.39,
      0.068,
      0.378,
      rHero(0.018),
      heroSeg,
      'fabric',
      beretMainHex,
      0.022,
      0.316,
      0.008,
      0.02,
      0,
      -0.09,
      true
    );
    headBatch.addBeveledBlock(
      0.31,
      0.028,
      0.305,
      rLimb(0.014),
      limbSeg,
      'fabric',
      beretCrownHex,
      0.016,
      0.339,
      0.008,
      0.02,
      0,
      -0.09,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.114,
      0.098,
      0.278,
      rLimb(0.016),
      limbSeg,
      'fabric',
      beretDroopHex,
      0.184,
      0.294,
      0.014,
      0,
      0,
      -0.24,
      true,
      true
    );
    // Ön parlak altın kalkan rozet (koyu taban + metalik altın kalkan, kontur hariç)
    headBatch.addBox(0.066, 0.07, 0.024, 'fabric', beretTrimHex, -0.068, 0.328, -0.184, -0.08, 0.1, -0.06);
    headBatch.addBox(0.05, 0.054, 0.024, 'badge', null, -0.068, 0.328, -0.196, -0.08, 0.1, -0.06);

    // Katmanlı 3D sıcak kahve sakal (#4D3A2C / #634C3A): bıyık/ağız/çene/yanak ayrımı açıkça okunur
    // Alt çene sakal bloğu (ağız aralığının altında)
    headBatch.addBeveledBlock(
      0.296,
      0.066,
      0.072,
      rLimb(0.013),
      limbSeg,
      'fabric',
      beardHex,
      0,
      0.036,
      -0.156,
      0,
      0,
      0,
      true,
      true
    );
    headBatch.addBeveledBlock(
      0.224,
      0.036,
      0.068,
      rDetail(0.011),
      detailSeg,
      'fabric',
      beardDarkHex,
      0,
      0.002,
      -0.15,
      0,
      0,
      0,
      true,
      true
    );
    // Sol & sağ yanak/favori sakal katmanları (ağız bölgesini açık bırakarak yanak konturu oluşturur)
    for (const side of [-1, 1] as const) {
      headBatch.addBeveledBlock(
        0.072,
        0.122,
        0.168,
        rDetail(0.012),
        detailSeg,
        'fabric',
        beardHex,
        side * 0.15,
        0.068,
        -0.088,
        0,
        0,
        0,
        true,
        true
      );
      headBatch.addBox(
        0.048,
        0.074,
        0.04,
        'fabric',
        mustacheHex,
        side * 0.132,
        0.078,
        -0.164,
        0,
        0,
        0,
        false
      );
    }
    // Üst gür bıyık bloğu (ağız aralığının hemen üstünde sıcak vurgu tonuyla)
    headBatch.addBeveledBlock(
      0.214,
      0.034,
      0.046,
      rDetail(0.009),
      detailSeg,
      'fabric',
      mustacheHex,
      0,
      0.108,
      -0.178,
      0,
      0,
      0,
      false
    );
    // Alt dudak altı hafif çene vurgusu
    headBatch.addBox(0.112, 0.022, 0.02, 'fabric', mustacheHex, 0, 0.048, -0.188, 0, 0, 0, false);
  }

  // =========================================================================
  // 5. OMUZ & ÜST KOL (leftShoulderPivot / rightShoulderPivot, Y: 0 .. -0.27)
  // =========================================================================
  const buildShoulderBundle = (side: -1 | 1): CachedPivotBundle => {
    const batch = new PivotMeshBatcher(isStylized);

    // §1.3 İçe gömülü üst kol bindirmesi (alt -0.2775 dirseği örter)
    batch.addBeveledBlock(
      0.166,
      0.285,
      0.168,
      rLimb(0.015),
      limbSeg,
      'upperArm',
      null,
      0,
      -0.135,
      0,
      0,
      0,
      0,
      true
    );

    // v1.8.6 §1.2 #2: omuz kapağı takım şeridi (upperArm pazubantı UV bandından -> ek draw call yok)
    if (isStylized && operatorId !== 'sahin') {
      const capStripe = remapGeometryUvV(new THREE.BoxGeometry(0.235, 0.035, 0.235), 0.4, 0.52);
      batch.addGeometry(capStripe, 'upperArm', null, side * 0.008, -0.052, 0, 0, 0, 0, null);
    }

    if (operatorId === 'sahin') {
      // §4.5 Şahin ekstra iri pahlı zırhlı omuzluklar + üst zırh + takım şeridi
      const pauldronHex = isRed ? 0x5c626c : 0x6f86a3;
      const pauldronHiHex = isRed ? 0x707784 : 0x88a2c2;
      batch.addBeveledBlock(
        0.254,
        0.188,
        0.254,
        rLimb(0.016),
        limbSeg,
        'gear',
        pauldronHex,
        side * 0.018,
        -0.022,
        0,
        0,
        0,
        0,
        true
      );
      batch.addBeveledBlock(
        0.22,
        0.044,
        0.22,
        rDetail(0.012),
        detailSeg,
        'gear',
        pauldronHiHex,
        side * 0.018,
        0.066,
        0,
        0,
        0,
        0,
        true,
        true
      );
      batch.addBox(
        0.266,
        0.044,
        0.266,
        'gear',
        teamGearStripeHex,
        side * 0.018,
        -0.068,
        0,
        0,
        0,
        0,
        false
      );
    } else if (operatorId === 'kurt') {
      // §4.4 Kurt: omuzluk yok, 3D çıkıntılı takım pazubantı (upperArm pazubantı UV bandından)
      const bandGeo = remapGeometryUvV(
        new THREE.BoxGeometry(0.184, 0.056, 0.184),
        0.41,
        0.56
      );
      batch.addGeometry(bandGeo, 'upperArm', null, 0, -0.135, 0, 0, 0, 0, null);
    } else {
      // Kaplan & Tilki: üniforma omuz kapağı (referansla birebir kamuflaj / lacivert omuz)
      const capW = operatorId === 'tilki' ? 0.184 : 0.196;
      const capGeo = remapGeometryUvV(
        new RoundedBoxGeometry(capW, 0.115, capW, limbSeg, rLimb(0.014)),
        0.68,
        0.96
      );
      const capShell = isStylized
        ? new RoundedBoxGeometry(capW, 0.115, capW, LIMB_BEVEL_SEGMENTS, 0.014)
        : null;
      batch.addGeometry(
        capGeo,
        'upperArm',
        null,
        side * 0.008,
        -0.032,
        0,
        0,
        0,
        0,
        capShell
      );
    }

    return batch.buildBundle();
  };

  // =========================================================================
  // 6. DİRSEK MAFSALI + ÖNKOL + ELDİVEN (left/rightElbowPivot, Y: 0 .. -0.28)
  // =========================================================================
  const buildElbowBundle = (side: -1 | 1): CachedPivotBundle => {
    const batch = new PivotMeshBatcher(isStylized);

    // §1.3 Önkol üst bindirmesi (+0.021 üst kola gömülür)
    batch.addBeveledBlock(
      0.15,
      0.218,
      0.152,
      rLimb(0.014),
      limbSeg,
      'forearm',
      null,
      0,
      -0.088,
      0,
      0,
      0,
      0,
      true
    );

    if (operatorId === 'tilki') {
      // Gömülü blok dirsek çekirdeği (kıvrık kol/ten geçişi)
      const elbowCore = remapGeometryUvV(
        new RoundedBoxGeometry(0.136, 0.092, 0.14, limbSeg, rLimb(0.013)),
        0.52,
        0.78
      );
      batch.addGeometry(
        elbowCore,
        'forearm',
        null,
        0,
        0,
        0,
        0,
        0,
        0,
        isStylized ? new THREE.BoxGeometry(0.136, 0.092, 0.14) : null
      );
      // Parmaksız eldiven + sol bilekte 3D kare taktik saat
      batch.addBeveledBlock(
        0.14,
        0.084,
        0.142,
        rDetail(0.012),
        detailSeg,
        'gear',
        gloveHex,
        0,
        -0.228,
        -0.004,
        0,
        0,
        0,
        true,
        true
      );
      // Parmaksız uç ten bloğu (forearm ten UV bölgesinden)
      const fingers = remapGeometryUvV(
        new THREE.BoxGeometry(0.128, 0.03, 0.13),
        0.35,
        0.65
      );
      batch.addGeometry(fingers, 'forearm', null, 0, -0.274, -0.004, 0, 0, 0, null);
      if (side === -1) {
        // Sol bilekte dış/ön-yan açılardan net okunan 3D taktik saat (çerçeve + parlak kadran)
        batch.addBox(0.166, 0.042, 0.166, 'gear', gearDarkHex, 0, -0.17, 0, 0, 0, 0, false);
        batch.addBox(0.022, 0.048, 0.058, 'gear', buckleMetalHex, -0.084, -0.17, -0.018, 0, 0, 0, false);
        batch.addBox(0.016, 0.036, 0.044, 'watchGlass', null, -0.092, -0.17, -0.018);
        batch.addBox(0.052, 0.046, 0.02, 'gear', buckleMetalHex, -0.018, -0.17, -0.084, 0, 0, 0, false);
        batch.addBox(0.038, 0.034, 0.014, 'watchGlass', null, -0.018, -0.17, -0.092);
      } else {
        batch.addBox(0.156, 0.028, 0.156, 'gear', gearDarkHex, 0, -0.174, 0, 0, 0, 0, false);
      }
    } else if (operatorId === 'kurt') {
      // Ten tonunda gömülü kare dirsek bloğu + 3D takım bileklik + parmaksız komando eldiveni
      const elbowCore = remapGeometryUvV(
        new RoundedBoxGeometry(0.136, 0.092, 0.14, limbSeg, rLimb(0.013)),
        0.55,
        0.85
      );
      batch.addGeometry(
        elbowCore,
        'forearm',
        null,
        0,
        0,
        0,
        0,
        0,
        0,
        isStylized ? new THREE.BoxGeometry(0.136, 0.092, 0.14) : null
      );
      const wristWrap = remapGeometryUvV(
        new THREE.BoxGeometry(0.166, 0.048, 0.166),
        0.13,
        0.34
      );
      batch.addGeometry(wristWrap, 'forearm', null, 0, -0.168, 0, 0, 0, 0, null);
      batch.addBeveledBlock(
        0.14,
        0.084,
        0.142,
        rDetail(0.012),
        detailSeg,
        'gear',
        gloveHex,
        0,
        -0.23,
        -0.004,
        0,
        0,
        0,
        true,
        true
      );
      const fingers = remapGeometryUvV(
        new THREE.BoxGeometry(0.128, 0.028, 0.13),
        0.55,
        0.82
      );
      batch.addGeometry(fingers, 'forearm', null, 0, -0.275, -0.004, 0, 0, 0, null);
    } else {
      // Kaplan & Şahin: koyu gömülü blok dirsek + arka kare pahlı dirseklik + eldiven
      batch.addBeveledBlock(
        0.136,
        0.092,
        0.14,
        rDetail(0.013),
        detailSeg,
        'gear',
        gearDarkHex,
        0,
        0,
        0,
        0,
        0,
        0,
        true,
        true
      );
      batch.addBeveledBlock(
        0.118,
        0.096,
        0.038,
        rDetail(0.01),
        detailSeg,
        'gear',
        gearMidHex,
        0,
        0,
        0.072,
        0,
        0,
        0,
        true,
        true
      );
      if (operatorId === 'sahin') {
        // §4.5 Şahin ağır zırhlı önkol manşet bloğu
        batch.addBeveledBlock(
          0.178,
          0.088,
          0.178,
          rDetail(0.012),
          detailSeg,
          'gear',
          gearMidHex,
          0,
          -0.16,
          0,
          0,
          0,
          0,
          true,
          true
        );
      }
      batch.addBeveledBlock(
        0.14,
        0.104,
        0.142,
        rDetail(0.013),
        detailSeg,
        'gear',
        gloveHex,
        0,
        -0.236,
        -0.004,
        0,
        0,
        0,
        true,
        true
      );
    }

    return batch.buildBundle();
  };

  const built: CachedOperatorBodyGeometries = {
    leftHip: buildHipBundle(-1),
    leftKnee: buildKneeBundle(),
    rightHip: buildHipBundle(1),
    rightKnee: buildKneeBundle(),
    upperRoot: upperBatch.buildBundle(),
    head: headBatch.buildBundle(headBaseEntries),
    leftShoulder: buildShoulderBundle(-1),
    leftElbow: buildElbowBundle(-1),
    rightShoulder: buildShoulderBundle(1),
    rightElbow: buildElbowBundle(1),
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
 * Gerçek insan oranlı (1.80 m ayakta / 1.25 m eğilirken) 11 eklemli operatör rig'i (v1.8.5).
 * - `stylized` mod: Seçenek 1 hafif pahlı taktik kare bloklar (sıfır oval) + 10 slotlu 128×128 doku + koyu kömür inverted-hull siluet konturu
 * - `classic` mod: aynı sıfır-oval taktik kare siluet, sade pah, 64×64 doku, kontursuz (setVisualStyle ile canlı geometri takası)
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

  // Yumuşatılmış eklem açıları (iki elli taktik silah tutuşu + ayakta düz bot tabanı)
  private curPelvisY = PELVIS_STANDING_Y;
  private curUpperY = 0;
  private curUpperRotX = 0;
  private curUpperRotY = 0;
  private curUpperRotZ = 0;
  private curPelvisRotY = 0;
  private slideBlend = 0;
  private lastSlideKind: SlideKind = 'sprint';
  private curLHipX = 0.03;
  private curLHipZ = -0.025;
  private curRHipX = 0.01;
  private curRHipZ = 0.025;
  private curLKneeX = -0.03;
  private curRKneeX = -0.01;
  private curLShX = 0.68;
  private curLShY = -0.76;
  private curLShZ = 0.14;
  private curRShX = 0.34;
  private curRShY = 0.88;
  private curRShZ = -0.08;
  private curLElbX = 0.94;
  private curRElbX = 1.24;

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
    this.leftHipPivot.position.set(-0.135, 0, 0);
    this.leftKneePivot.name = 'left-knee-pivot';
    this.leftKneePivot.position.set(0, -0.39, 0);
    this.leftHipPivot.add(this.leftKneePivot);

    this.rightHipPivot.name = 'right-hip-pivot';
    this.rightHipPivot.position.set(0.135, 0, 0);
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
    this.weaponSocket.position.set(0.02, 0.31, -0.26);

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
    const accentHex = team === 'red' ? 0xe03e36 : 0x3b82f6;

    this.initBodyMaterials(operatorId, skin, accentHex);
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
    this.weaponMeshes.pistol.group.position.set(0.0, 0.0, -0.02);
    this.weaponMeshes.smg.group.position.set(0.0, 0.01, 0.06);
    this.weaponMeshes.sniper.group.scale.setScalar(0.92);
    this.weaponMeshes.sniper.group.position.set(0, -0.01, -0.02);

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
    accentHex: number
  ): void {
    const makeTexturedStdMat = (
      map: THREE.CanvasTexture,
      roughness: number,
      metalness: number,
      emissiveHex: number,
      emissiveIntensity: number,
      vertexColors = false
    ): THREE.MeshStandardMaterial => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map,
        vertexColors,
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
      emissiveHex: number,
      emissiveIntensity: number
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
      emissiveHex: number,
      emissiveIntensity: number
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

    // §2.4 PBR Malzeme & Aydınlatma Kalibrasyonu (gölgede kararmayan okunaklı taktik tonlar)
    const materials: Partial<Record<BodyMaterialSlot, THREE.MeshStandardMaterial>> = {
      headFront: makeTexturedStdMat(skin.headFront, 0.8, 0.02, 0x261b15, 0.1),
      headSide: makeTexturedStdMat(skin.headSide, 0.8, 0.02, 0x261b15, 0.1),
      torso: makeTexturedStdMat(skin.torso, 0.84, 0.03, 0x22272f, 0.1),
      vest: makeTexturedStdMat(skin.vest, 0.8, 0.05, 0x20262e, 0.1),
      upperArm: makeTexturedStdMat(skin.upperArm, 0.84, 0.03, 0x22272f, 0.1),
      forearm: makeTexturedStdMat(skin.forearm, 0.84, 0.03, 0x22272f, 0.1),
      thigh: makeTexturedStdMat(skin.thigh, 0.84, 0.03, 0x22272f, 0.1),
      shin: makeTexturedStdMat(skin.shin, 0.84, 0.03, 0x22272f, 0.1),
      gear: makeTexturedStdMat(skin.gear, 0.6, 0.15, 0x20262f, 0.1, true),
      boot: makeTexturedStdMat(skin.boot, 0.72, 0.08, 0x1f1c1a, 0.09),
      accent: makeColorStdMat(accentHex, 0.46, 0.06, accentHex, 0.22),
    };
    if (operatorId !== 'kaplan') {
      materials.fabric = makeVertexColorStdMat(0.82, 0.03, 0x201a17, 0.09);
    }
    if (operatorId === 'kaplan') {
      materials.goggleLens = makeColorStdMat(0x2d4156, 0.14, 0.55, 0x1b2d42, 0.16);
    } else if (operatorId === 'tilki') {
      materials.watchGlass = makeColorStdMat(0x36526d, 0.14, 0.55, 0x223b54, 0.2);
    } else if (operatorId === 'sahin') {
      materials.badge = makeColorStdMat(0xf7be36, 0.24, 0.8, 0xf5b82e, 0.22);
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

    const attachBundle = (
      pivot: THREE.Group,
      bundle: CachedPivotBundle
    ): void => {
      for (let i = 0; i < bundle.entries.length; i += 1) {
        const entry = bundle.entries[i];
        const mat = this.bodyMaterials[entry.slot];
        if (!mat) continue;
        const mesh = new THREE.Mesh(entry.geometry, mat);
        pivot.add(mesh);
        this.bodyMeshes.push(mesh);
      }
      if (bundle.outline) {
        const outlineMesh = new THREE.Mesh(bundle.outline, sharedOutlineMaterial);
        outlineMesh.name = `${pivot.name}-outline`;
        outlineMesh.userData.isRigOutline = true;
        outlineMesh.castShadow = false;
        outlineMesh.receiveShadow = false;
        pivot.add(outlineMesh);
        this.bodyMeshes.push(outlineMesh);
      }
    };

    attachBundle(this.leftHipPivot, cached.leftHip);
    attachBundle(this.leftKneePivot, cached.leftKnee);
    attachBundle(this.rightHipPivot, cached.rightHip);
    attachBundle(this.rightKneePivot, cached.rightKnee);
    attachBundle(this.upperRoot, cached.upperRoot);
    attachBundle(this.headPivot, cached.head);
    attachBundle(this.leftShoulderPivot, cached.leftShoulder);
    attachBundle(this.leftElbowPivot, cached.leftElbow);
    attachBundle(this.rightShoulderPivot, cached.rightShoulder);
    attachBundle(this.rightElbowPivot, cached.rightElbow);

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
   * V1_8_5_SQUARE_CHARACTER_SPEC.md §5.1:
   * Maç veya Poligon sırasında pozisyon/animasyon sıfırlamadan `'stylized'` (Seçenek 1 ince pah + kontur)
   * <-> `'classic'` (kontursuz sade pah) geometri takasını, 10 segment dokusunu ve gölge bayraklarını canlı günceller.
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
    const isStylized = style === 'stylized';
    const accentHex = this.team === 'red' ? 0xe03e36 : 0x3b82f6;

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

    // §2.4 PBR Malzeme Kalibrasyonu
    const clothRough = isStylized ? 0.84 : 0.88;
    const clothEmissiveInt = isStylized ? 0.1 : 0.06;

    applyMat('torso', {
      map: skin.torso,
      roughness: clothRough,
      metalness: 0.03,
      emissiveHex: 0x22272f,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('upperArm', {
      map: skin.upperArm,
      roughness: clothRough,
      metalness: 0.03,
      emissiveHex: 0x22272f,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('forearm', {
      map: skin.forearm,
      roughness: clothRough,
      metalness: 0.03,
      emissiveHex: 0x22272f,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('thigh', {
      map: skin.thigh,
      roughness: clothRough,
      metalness: 0.03,
      emissiveHex: 0x22272f,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('shin', {
      map: skin.shin,
      roughness: clothRough,
      metalness: 0.03,
      emissiveHex: 0x22272f,
      emissiveIntensity: clothEmissiveInt,
    });
    applyMat('vest', {
      map: skin.vest,
      roughness: isStylized ? 0.8 : 0.86,
      metalness: 0.05,
      emissiveHex: 0x20262e,
      emissiveIntensity: isStylized ? 0.1 : 0.06,
    });
    applyMat('gear', {
      map: skin.gear,
      roughness: isStylized ? 0.6 : 0.68,
      metalness: 0.15,
      emissiveHex: 0x20262f,
      emissiveIntensity: isStylized ? 0.1 : 0.05,
    });
    applyMat('boot', {
      map: skin.boot,
      roughness: isStylized ? 0.72 : 0.8,
      metalness: 0.08,
      emissiveHex: 0x1f1c1a,
      emissiveIntensity: isStylized ? 0.09 : 0.05,
    });
    applyMat('headFront', {
      map: skin.headFront,
      roughness: isStylized ? 0.8 : 0.84,
      metalness: 0.02,
      emissiveHex: 0x261b15,
      emissiveIntensity: isStylized ? 0.1 : 0.06,
    });
    applyMat('headSide', {
      map: skin.headSide,
      roughness: isStylized ? 0.8 : 0.84,
      metalness: 0.02,
      emissiveHex: 0x261b15,
      emissiveIntensity: isStylized ? 0.1 : 0.06,
    });
    applyMat('fabric', {
      roughness: isStylized ? 0.82 : 0.86,
      metalness: 0.03,
      emissiveHex: 0x201a17,
      emissiveIntensity: isStylized ? 0.09 : 0.05,
    });
    applyMat('accent', {
      colorHex: accentHex,
      roughness: isStylized ? 0.46 : 0.5,
      metalness: 0.06,
      emissiveHex: accentHex,
      emissiveIntensity: isStylized ? 0.22 : 0.18,
    });
    applyMat('goggleLens', {
      colorHex: 0x2d4156,
      roughness: isStylized ? 0.14 : 0.18,
      metalness: 0.55,
      emissiveHex: 0x1b2d42,
      emissiveIntensity: 0.16,
    });
    applyMat('watchGlass', {
      colorHex: 0x36526d,
      roughness: isStylized ? 0.14 : 0.18,
      metalness: 0.55,
      emissiveHex: 0x223b54,
      emissiveIntensity: 0.2,
    });
    applyMat('badge', {
      colorHex: 0xf7be36,
      roughness: isStylized ? 0.24 : 0.26,
      metalness: 0.8,
      emissiveHex: 0xf5b82e,
      emissiveIntensity: isStylized ? 0.22 : 0.16,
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
      const allowShadow =
        effectiveShadows &&
        !obj.userData?.isRigOutline &&
        !isInsideMuzzleFlash(obj);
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
    this.curPelvisRotY = 0;
    this.slideBlend = 0;
    this.lastSlideKind = 'sprint';
    this.curUpperY = 0;
    this.curUpperRotX = 0;
    this.curUpperRotY = 0;
    this.curUpperRotZ = 0;
    this.curLHipX = 0.03;
    this.curLHipZ = -0.025;
    this.curRHipX = 0.01;
    this.curRHipZ = 0.025;
    this.curLKneeX = -0.03;
    this.curRKneeX = -0.01;
    this.curLShX = 0.68;
    this.curLShY = -0.76;
    this.curLShZ = 0.14;
    this.curRShX = 0.34;
    this.curRShY = 0.88;
    this.curRShZ = -0.08;
    this.curLElbX = 0.94;
    this.curRElbX = 1.24;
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
    this.pelvisPivot.rotation.set(0, this.curPelvisRotY, 0);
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

    // Ekipman yuvasını iki elli taktik kavrama noktasına hizala
    if (this.currentSlot === 'primary') {
      this.weaponSocket.position.set(0.02, 0.31, -0.26);
      this.weaponSocket.rotation.set(
        -0.42 - this.curUpperRotX * 0.55 + headPitch * 0.65,
        0.58 + socketRotY,
        0
      );
    } else if (this.currentSlot === 'pistol') {
      this.weaponSocket.position.set(0.02, 0.32, -0.36);
      this.weaponSocket.rotation.set(
        -this.curUpperRotX * 0.55 + headPitch * 0.65,
        0.04 + socketRotY,
        0
      );
    } else if (this.currentSlot === 'knife') {
      this.weaponSocket.position.set(0.2, 0.32, -0.34);
      this.weaponSocket.rotation.set(
        -this.curUpperRotX * 0.55 + headPitch * 0.65,
        socketRotY,
        0
      );
    } else {
      this.weaponSocket.position.set(0.2, 0.38, -0.3);
      this.weaponSocket.rotation.set(
        -this.curUpperRotX * 0.55 + headPitch * 0.65,
        socketRotY,
        0
      );
    }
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
        this.pelvisPivot.rotation.set(0, 0, 0);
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

    // 120 ms yumuşak eğilme geçişi & BO7 90 ms (sprint) / 80 ms (walk) giriş / 120 ms çıkış kayma geçişi
    const targetSlide = Boolean(pose.isSliding) && !pose.heliIntro?.active ? 1 : 0;
    if (targetSlide > 0) {
      this.lastSlideKind = pose.slideKind === 'walk' ? 'walk' : 'sprint';
    }
    const isWalkSlidePose = this.lastSlideKind === 'walk';
    const slideDur = targetSlide > this.slideBlend ? (isWalkSlidePose ? 0.08 : 0.09) : 0.12;
    const slideStep = safeDt > 0 ? Math.min(1, safeDt / slideDur) : 1;
    this.slideBlend += (targetSlide - this.slideBlend) * slideStep;
    const sb = this.slideBlend;

    const targetCrouch = pose.isCrouching && !pose.isSliding && !pose.heliIntro?.active ? 1 : 0;
    const blendStep = safeDt > 0 ? Math.min(1, safeDt / 0.12) : 1;
    this.crouchBlend += (targetCrouch - this.crouchBlend) * blendStep;
    const cb = this.crouchBlend;
    const lowStanceBlend = Math.max(cb, sb);

    const clampedHeadPitch = clamp(pose.pitch, -0.55, 0.55);

    // Lokal ileri & yana (strafe) hız bileşenleri
    let strafeRatio = 0;
    if (typeof pose.vx === 'number' && typeof pose.vz === 'number') {
      const rightX = Math.cos(pose.yaw);
      const rightZ = -Math.sin(pose.yaw);
      const strafeSpeed = pose.vx * rightX + pose.vz * rightZ;
      strafeRatio = clamp(strafeSpeed / 4.95, -1, 1);
    }

    // Hedef eklem açıları (V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.4.2 + V1_9_0_MOVEMENT_SLIDE_SPEC.md §7)
    let tPelvisY = PELVIS_STANDING_Y + Math.sin(this.idleClockSec * 2.1) * 0.006 * (1 - lowStanceBlend);
    let tPelvisRotY = 0;
    let tUpperY = UPPER_CROUCH_OFFSET_Y * cb;
    let tUpperRotX = Math.sin(this.idleClockSec * 2.1) * 0.015 * (1 - lowStanceBlend);
    let tUpperRotY = 0;
    let tUpperRotZ = -strafeRatio * 0.085;

    // Ayakta durgun kalça/diz açıları: baldırlar dik (hipX + kneeX = 0 -> bot tabanı tam Y=0.000m) + hafif atletik aralık
    let tLHipX = 0.03;
    let tLHipZ = -0.012;
    let tRHipX = 0.01;
    let tRHipZ = 0.012;
    let tLKneeX = -0.03;
    let tRKneeX = -0.01;

    // Silah sınıfına göre iki elli taktik omuz & dirsek tutuşu (sağ el kabzada, sol el ön kundakta)
    let tLShX = 0.68 + clampedHeadPitch * 0.4;
    let tLShY = -0.76;
    let tLShZ = 0.14;
    let tRShX = 0.34 + clampedHeadPitch * 0.4;
    let tRShY = 0.88;
    let tRShZ = -0.08;
    let tLElbX = 0.94;
    let tRElbX = 1.24;

    if (this.currentSlot === 'pistol') {
      tLShX = 0.85 + clampedHeadPitch * 0.48;
      tLShY = -0.58;
      tLShZ = 0.22;
      tRShX = 0.85 + clampedHeadPitch * 0.48;
      tRShY = 0.42;
      tRShZ = -0.14;
      tLElbX = 0.58;
      tRElbX = 0.58;
    } else if (this.currentSlot === 'knife') {
      tLShX = 0.28;
      tLShY = -0.18;
      tLShZ = 0.08;
      tRShX = 0.72 + clampedHeadPitch * 0.45;
      tRShY = 0.16;
      tRShZ = -0.08;
      tLElbX = 0.42;
      tRElbX = 0.58;
    } else if (this.currentSlot === 'grenade') {
      tLShX = 0.45;
      tLShY = -0.22;
      tLShZ = 0.1;
      tRShX = 1.05 + clampedHeadPitch * 0.45;
      tRShY = 0.18;
      tRShZ = -0.1;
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
        tLHipZ = -0.02;
        tRHipX = 0.38;
        tRHipZ = 0.02;
        tLKneeX = -0.78 - 0.24 * landImpact;
        tRKneeX = -0.72 - 0.24 * landImpact;
        tLShX = 1.65;
        tLShY = -0.18;
        tLShZ = 0.15;
        tRShX = 1.65;
        tRShY = 0.18;
        tRShZ = -0.15;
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
        // 2 & 3. Yürüyüş / Sprint Koşu + Strafe + 4. Gerçek Çömelme + v1.9.0 BO7 Kayma harmanı
        const isMoving = pose.speedHoriz > 0.35;
        const isSprinting =
          Boolean(pose.isSprinting) && !pose.isCrouching && !pose.isSliding;
        const speedRatio = isMoving ? clamp(pose.speedHoriz / 4.95, 0, 1.3) : 0;

        if (isMoving) {
          const freq = isSprinting
            ? 11.2 * clamp(speedRatio / 1.25, 0.72, 1.05)
            : 9.0 * (0.6 + 0.4 * Math.min(1.15, speedRatio));
          this.walkPhase += safeDt * freq;
          const phi = this.walkPhase;
          const sinPhi = Math.sin(phi);
          const strideScale = (1 - cb * 0.48) * (isSprinting ? 1.18 : 1.0);

          const runBounce = Math.abs(sinPhi) * 0.032 * speedRatio * (1 - cb * 0.65);
          tPelvisY = PELVIS_STANDING_Y + runBounce;
          tUpperRotX = (isSprinting ? -0.16 : -0.09) * Math.min(1.1, speedRatio);
          tUpperRotY = -sinPhi * (isSprinting ? 0.13 : 0.1) * Math.min(1.15, speedRatio);

          tLHipX = clamp(sinPhi * 0.62 * speedRatio * strideScale, -0.95, 0.95);
          tRHipX = clamp(-sinPhi * 0.62 * speedRatio * strideScale, -0.95, 0.95);
          tLHipZ = -strafeRatio * 0.08;
          tRHipZ = strafeRatio * 0.08;

          const leftFlex = Math.max(0, -Math.sin(phi - 0.45));
          const rightFlex = Math.max(0, Math.sin(phi - 0.45));
          tLKneeX = -(0.1 + leftFlex * (isSprinting ? 0.92 : 0.82) * Math.min(1.2, speedRatio));
          tRKneeX = -(0.1 + rightFlex * (isSprinting ? 0.92 : 0.82) * Math.min(1.2, speedRatio));

          // Hafif koşu kol salınımı
          const armSwing = isSprinting ? 0.055 : 0.04;
          tLShX += -sinPhi * armSwing * speedRatio;
          tRShX += sinPhi * armSwing * speedRatio;
        }

        // 4. Gerçek Çömelme (pelvisPivot 0.80 -> 0.44 m + dizler -1.15 / -1.08 + bel eğimi)
        if (cb > 0.001) {
          const crouchPelvis =
            PELVIS_CROUCH_Y + (isMoving ? Math.abs(Math.sin(this.walkPhase)) * 0.01 * speedRatio : 0);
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

        // 4b. v1.9.1 BO7 Omnimovement Slide Pozu:
        // Sprint-slide (pelvis 0.34 m, gövde +0.48 rad) vs Walk-slide (pelvis 0.38 m, gövde +0.30 rad, boy <= 1.25 m)
        if (sb > 0.001) {
          let hipYawOffset = 0;
          const sdx = pose.slideDirX ?? 0;
          const sdz = pose.slideDirZ ?? 0;
          if (Math.hypot(sdx, sdz) > 0.05) {
            const localFwd = sdx * -Math.sin(pose.yaw) + sdz * -Math.cos(pose.yaw);
            const localRight = sdx * Math.cos(pose.yaw) + sdz * -Math.sin(pose.yaw);
            const relSlideYaw = Math.atan2(-localRight, localFwd);
            hipYawOffset = clamp(relSlideYaw, -0.65, 0.65) * sb;
          }

          const targetSlidePelvisY = isWalkSlidePose ? PELVIS_WALK_SLIDE_Y : PELVIS_SLIDE_Y;
          const targetSlideUpperY = isWalkSlidePose
            ? UPPER_WALK_SLIDE_OFFSET_Y
            : UPPER_SLIDE_OFFSET_Y;
          const targetSlideTiltX = isWalkSlidePose
            ? UPPER_WALK_SLIDE_TILT_X
            : UPPER_SLIDE_TILT_X;

          tPelvisY = tPelvisY * (1 - sb) + targetSlidePelvisY * sb;
          tPelvisRotY = hipYawOffset;
          tUpperY = tUpperY * (1 - sb) + targetSlideUpperY * sb;
          tUpperRotX = tUpperRotX * (1 - sb) + targetSlideTiltX * sb;
          tUpperRotY = tUpperRotY * (1 - sb) - hipYawOffset;
          tUpperRotZ = tUpperRotZ * (1 - sb);

          // Ön bacak (sağ) & Arka bacak (sol destek diz)
          const rHipSlideX = isWalkSlidePose ? 1.05 : 1.28;
          const rHipSlideZ = isWalkSlidePose ? 0.06 : 0.08;
          const rKneeSlideX = isWalkSlidePose ? -0.36 : -0.18;
          const lHipSlideX = isWalkSlidePose ? 0.62 : 0.52;
          const lHipSlideZ = isWalkSlidePose ? -0.1 : -0.12;
          const lKneeSlideX = isWalkSlidePose ? -1.24 : -1.32;

          tRHipX = tRHipX * (1 - sb) + rHipSlideX * sb;
          tRHipZ = tRHipZ * (1 - sb) + rHipSlideZ * sb;
          tRKneeX = tRKneeX * (1 - sb) + rKneeSlideX * sb;

          tLHipX = tLHipX * (1 - sb) + lHipSlideX * sb;
          tLHipZ = tLHipZ * (1 - sb) + lHipSlideZ * sb;
          tLKneeX = tLKneeX * (1 - sb) + lKneeSlideX * sb;

          // Kollar arkaya yatık gövdeden öne doğru hedefe doğrultulur
          const armSlideComp = isWalkSlidePose ? 0.12 : 0.18;
          tLShX -= armSlideComp * sb;
          tRShX -= armSlideComp * sb;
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
    this.curPelvisRotY = lerp(this.curPelvisRotY, tPelvisRotY);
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

    // Kurt yana savrulan bandana kurdeleleri hareketle/sprintte rüzgârda canlı dalgalanır
    if (this.bandanaTailLeft && this.bandanaTailRight) {
      const moveRatio = clamp(pose.speedHoriz / 4.95, 0, 1.25);
      const sway = Math.sin(this.walkPhase * 1.15) * 0.16 * moveRatio;
      const idleWave = Math.sin(this.idleClockSec * 2.6) * 0.03;
      const liftX = 0.12 + 0.24 * moveRatio;
      this.bandanaTailLeft.rotation.set(
        liftX + sway,
        0.28 + 0.22 * moveRatio + idleWave,
        -0.14 - 0.14 * moveRatio - sway * 0.45
      );
      this.bandanaTailRight.rotation.set(
        liftX + 0.06 - sway,
        0.22 + 0.26 * moveRatio - idleWave,
        0.56 - 0.22 * moveRatio + sway * 0.45
      );
    }

    // CTF taşıyıcı sırt bayrağı hızla senkron dalgalanır
    if (this.carriedFlagTeam !== null && this.flagSocket.visible) {
      const speedNorm = clamp(pose.speedHoriz / 4.95, 0, 1.25);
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
      this.nameplate.position.y =
        2.1 - Math.max(NAMEPLATE_CROUCH_DROP_Y * cb, NAMEPLATE_SLIDE_DROP_Y * sb);
    }

    // 3.0 sn doğuş koruması kalkanı (çömelme & kayma ile aynı 0.71× yükseklik)
    this.shieldMesh.visible = pose.spawnProtected;
    if (pose.spawnProtected) {
      this.shieldPulse += safeDt * 7;
      const shieldHeightScale = 1 - lowStanceBlend * 0.29;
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
        if (!disposedMaterials.has(mat) && !mat.userData?.sharedRigMaterial) {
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
