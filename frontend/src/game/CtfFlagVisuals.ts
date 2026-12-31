import * as THREE from 'three';
import {
  CTF_CONFIG,
  type CtfFlagNetState,
  type CtfStateNet,
  type MapDefinition,
  type TeamId,
} from '@breakshooter/shared';

const RED_FLAG_HEX = 0xef4444;
const BLUE_FLAG_HEX = 0x3b82f6;
const AMBER_WARN_HEX = 0xf59e0b;
const AMBER_BRIGHT_HEX = 0xfbbf24;

/**
 * 256×160 keskin pixel-taktik takım bayrağı kumaş dokusu üretir (V1_8_0_CTF_AND_VARIANTS_SPEC.md §4.2).
 * Headless / test ortamında canvas yoksa güvenli şekilde null döner (materyal temel renk ile çalışır).
 */
export function createCtfFlagClothTexture(team: TeamId): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (
    !ctx ||
    typeof ctx.createLinearGradient !== 'function' ||
    typeof ctx.fillRect !== 'function' ||
    typeof ctx.strokeRect !== 'function' ||
    typeof ctx.beginPath !== 'function' ||
    typeof ctx.moveTo !== 'function' ||
    typeof ctx.lineTo !== 'function' ||
    typeof ctx.closePath !== 'function' ||
    typeof ctx.fill !== 'function' ||
    typeof ctx.stroke !== 'function'
  ) {
    return null;
  }

  const isRed = team === 'red';
  const grad = ctx.createLinearGradient(0, 0, 0, 160);
  if (!grad || typeof grad.addColorStop !== 'function') return null;
  if (isRed) {
    grad.addColorStop(0, '#DC2626');
    grad.addColorStop(1, '#991B1B');
  } else {
    grad.addColorStop(0, '#2563EB');
    grad.addColorStop(1, '#1E3A8A');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 160);

  // Koyu şerit kenarlık
  ctx.fillStyle = isRed ? '#450A0A' : '#172554';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillRect(0, 150, 256, 10);
  ctx.fillRect(0, 0, 12, 160);
  ctx.fillRect(244, 0, 12, 160);

  // Altın / buz ince iç çerçeve
  ctx.strokeStyle = isRed ? '#FDE68A' : '#BFDBFE';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 16, 220, 128);

  // Merkez beyaz keskin pixel-taktik amblem (Kırmızı: çift şevron/kalkan, Mavi: yıldız/kalkan)
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = isRed ? '#7F1D1D' : '#1E3A8A';
  ctx.lineWidth = 3;

  if (isRed) {
    // Çift şevron
    ctx.beginPath();
    ctx.moveTo(86, 102);
    ctx.lineTo(128, 68);
    ctx.lineTo(170, 102);
    ctx.lineTo(156, 114);
    ctx.lineTo(128, 92);
    ctx.lineTo(100, 114);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(92, 72);
    ctx.lineTo(128, 42);
    ctx.lineTo(164, 72);
    ctx.lineTo(152, 82);
    ctx.lineTo(128, 62);
    ctx.lineTo(104, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // 4 köşeli keskin taktik yıldız / kalkan
    ctx.beginPath();
    ctx.moveTo(128, 36);
    ctx.lineTo(144, 64);
    ctx.lineTo(174, 80);
    ctx.lineTo(144, 96);
    ctx.lineTo(128, 124);
    ctx.lineTo(112, 96);
    ctx.lineTo(82, 80);
    ctx.lineTo(112, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bayrak kumaşının Z ekseninde rüzgâr dalgalanmasını sıfır GC ile uygular.
 */
export function animateFlagClothGeometry(
  geometry: THREE.PlaneGeometry,
  width: number,
  elapsedSec: number,
  waveSpeed: number,
  baseAmp: number,
  tipAmp: number,
  reducedMotion: boolean
): void {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const halfW = width * 0.5;
  const phase = reducedMotion ? 0 : elapsedSec * waveSpeed;
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    // Plane merkezde [-halfW, +halfW]; sol kenar (-halfW) direğe bağlı, u ∈ [0, 1]
    const u = Math.max(0, Math.min(1, (x + halfW) / Math.max(0.001, width)));
    const amp = reducedMotion ? 0.025 * u : (baseAmp + u * tipAmp) * Math.min(1, u * 3.5);
    const z = Math.sin(u * 4.8 - phase) * amp;
    posAttr.setZ(i, z);
  }
  posAttr.needsUpdate = true;
}

interface TeamFlagVisualBundle {
  team: TeamId;
  teamHex: number;
  baseGroup: THREE.Group;
  baseRingMat: THREE.MeshBasicMaterial;
  baseBeacon: THREE.Mesh;
  baseBeaconMat: THREE.MeshBasicMaterial;
  flagGroup: THREE.Group;
  flagPivot: THREE.Group;
  clothGeo: THREE.PlaneGeometry;
  clothMat: THREE.MeshStandardMaterial;
  clothTex: THREE.CanvasTexture | null;
  dropBeam: THREE.Mesh;
  dropBeamMat: THREE.MeshBasicMaterial;
  dropRingMesh: THREE.Mesh;
  dropRingMat: THREE.MeshBasicMaterial;
  lastDropSegmentCount: number;
}

const FLAG_CLOTH_WIDTH = 1.18;
const FLAG_CLOTH_HEIGHT = 0.74;
const DROP_RING_SEGMENTS = 36;

/**
 * 4 haritada CTF 3D üs kaideleri, 2.0 m etkileşim halkaları, dikey beacon sütunları,
 * dalgalanan bayrak direkleri ve düşmüş bayrak 20 sn geri sayım zemin halkası.
 */
export class CtfFlagVisuals {
  public readonly group = new THREE.Group();
  private readonly bundles: Record<TeamId, TeamFlagVisualBundle>;
  private readonly mapId: MapDefinition['id'];
  private elapsedSec = 0;

  constructor(mapDef: MapDefinition) {
    this.mapId = mapDef.id;
    this.group.name = 'ctf-flag-visuals';

    const ctfObj = mapDef.futureObjectives?.ctf;
    const redPos = ctfObj?.flagRed ?? { x: 0, y: 0, z: -22.75 };
    const bluePos = ctfObj?.flagBlue ?? { x: 0, y: 0, z: 22.75 };

    this.bundles = {
      red: this.buildTeamBundle('red', redPos.x, redPos.y, redPos.z),
      blue: this.buildTeamBundle('blue', bluePos.x, bluePos.y, bluePos.z),
    };
  }

  private buildTeamBundle(
    team: TeamId,
    baseX: number,
    baseY: number,
    baseZ: number
  ): TeamFlagVisualBundle {
    const teamHex = team === 'red' ? RED_FLAG_HEX : BLUE_FLAG_HEX;
    const isAvm = this.mapId === 'avm_food_court';
    const beaconHeight = isAvm ? 5.6 : 14.0;
    const dropBeamHeight = isAvm ? 5.2 : 8.5;

    // 1. Sabit Üs Kaidesi (çarpışmasız, sekizgen platform + kenar halkası + direk soketi + 2.0 m etkileşim halkası + beacon)
    const baseGroup = new THREE.Group();
    baseGroup.name = `ctf-base-${team}`;
    baseGroup.position.set(baseX, baseY, baseZ);

    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x26303d,
      roughness: 0.72,
      metalness: 0.25,
    });
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.22, 0.12, 8),
      pedestalMat
    );
    pedestal.position.y = 0.06;
    pedestal.receiveShadow = true;
    baseGroup.add(pedestal);

    const rimMat = new THREE.MeshStandardMaterial({
      color: teamHex,
      emissive: teamHex,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.2,
    });
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.04, 8), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.125;
    baseGroup.add(rim);

    const socketMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.65,
    });
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10),
      socketMat
    );
    socket.position.y = 0.14;
    baseGroup.add(socket);

    const baseRingMat = new THREE.MeshBasicMaterial({
      color: teamHex,
      transparent: true,
      opacity: 0.64,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.86, CTF_CONFIG.pickupRadiusMeters, 32),
      baseRingMat
    );
    baseRing.name = `ctf-base-ring-${team}`;
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.032;
    baseGroup.add(baseRing);

    const baseBeaconMat = new THREE.MeshBasicMaterial({
      color: teamHex,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const baseBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, beaconHeight, 12, 1, true),
      baseBeaconMat
    );
    baseBeacon.name = `ctf-base-beacon-${team}`;
    baseBeacon.position.y = beaconHeight * 0.5;
    baseGroup.add(baseBeacon);

    this.group.add(baseGroup);

    // 2. Hareketli Bayrak Grubu (at_base veya dropped iken görünür; carried iken gizli)
    const flagGroup = new THREE.Group();
    flagGroup.name = `ctf-flag-${team}`;
    flagGroup.position.set(baseX, baseY, baseZ);

    const flagPivot = new THREE.Group();
    flagPivot.name = `ctf-flag-pivot-${team}`;
    flagGroup.add(flagPivot);

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.55,
      roughness: 0.35,
    });
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 2.85, 8),
      poleMat
    );
    pole.position.y = 1.425;
    pole.castShadow = true;
    flagPivot.add(pole);

    const finialMat = new THREE.MeshStandardMaterial({
      color: AMBER_BRIGHT_HEX,
      metalness: 0.72,
      roughness: 0.24,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
    });
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), finialMat);
    finial.position.y = 2.91;
    flagPivot.add(finial);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.04, 10),
      rimMat
    );
    collar.position.y = 2.8;
    flagPivot.add(collar);

    const clothTex = createCtfFlagClothTexture(team);
    const clothGeo = new THREE.PlaneGeometry(FLAG_CLOTH_WIDTH, FLAG_CLOTH_HEIGHT, 10, 4);
    const clothMat = new THREE.MeshStandardMaterial({
      color: clothTex ? 0xffffff : teamHex,
      map: clothTex ?? undefined,
      emissive: teamHex,
      emissiveIntensity: 0.22,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.name = `ctf-flag-cloth-${team}`;
    clothMesh.position.set(FLAG_CLOTH_WIDTH * 0.5 + 0.03, 2.4, 0);
    clothMesh.castShadow = true;
    flagPivot.add(clothMesh);

    // 3. Yerde Düşmüş Bayrak Görselleri (acil ışık sütunu + 20 sn geri sayım zemin halkası)
    const dropBeamMat = new THREE.MeshBasicMaterial({
      color: AMBER_BRIGHT_HEX,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const dropBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, dropBeamHeight, 12, 1, true),
      dropBeamMat
    );
    dropBeam.name = `ctf-drop-beam-${team}`;
    dropBeam.position.y = dropBeamHeight * 0.5;
    dropBeam.visible = false;
    flagGroup.add(dropBeam);

    const dropRingMat = new THREE.MeshBasicMaterial({
      color: teamHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const dropRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.82, CTF_CONFIG.pickupRadiusMeters, DROP_RING_SEGMENTS),
      dropRingMat
    );
    dropRingMesh.name = `ctf-drop-ring-${team}`;
    dropRingMesh.rotation.x = -Math.PI / 2;
    dropRingMesh.position.y = 0.04;
    dropRingMesh.visible = false;
    flagGroup.add(dropRingMesh);

    this.group.add(flagGroup);

    return {
      team,
      teamHex,
      baseGroup,
      baseRingMat,
      baseBeacon,
      baseBeaconMat,
      flagGroup,
      flagPivot,
      clothGeo,
      clothMat,
      clothTex,
      dropBeam,
      dropBeamMat,
      dropRingMesh,
      dropRingMat,
      lastDropSegmentCount: DROP_RING_SEGMENTS,
    };
  }

  public getBaseBeaconHeight(team: TeamId): number {
    const geom = this.bundles[team].baseBeacon.geometry as THREE.CylinderGeometry;
    return geom.parameters.height;
  }

  public getFlagBundleState(team: TeamId): {
    flagVisible: boolean;
    baseBeaconVisible: boolean;
    dropBeamVisible: boolean;
    dropRingVisible: boolean;
    poleTiltZ: number;
    position: { x: number; y: number; z: number };
  } {
    const b = this.bundles[team];
    return {
      flagVisible: b.flagGroup.visible,
      baseBeaconVisible: b.baseBeacon.visible,
      dropBeamVisible: b.dropBeam.visible,
      dropRingVisible: b.dropRingMesh.visible,
      poleTiltZ: b.flagPivot.rotation.z,
      position: {
        x: b.flagGroup.position.x,
        y: b.flagGroup.position.y,
        z: b.flagGroup.position.z,
      },
    };
  }

  public update(ctf: CtfStateNet, dt: number, reducedMotion = false): void {
    this.elapsedSec += Math.max(0, dt);
    this.updateSingleFlag(this.bundles.red, ctf.redFlag, reducedMotion);
    this.updateSingleFlag(this.bundles.blue, ctf.blueFlag, reducedMotion);
  }

  private updateSingleFlag(
    bundle: TeamFlagVisualBundle,
    state: CtfFlagNetState,
    reducedMotion: boolean
  ): void {
    bundle.baseGroup.position.set(state.baseX, state.baseY, state.baseZ);

    const atBase = state.status === 'at_base';
    const isDropped = state.status === 'dropped';

    // Üs kaidesi halkası & dikey beacon
    if (atBase) {
      const pulse = reducedMotion ? 0.64 : 0.64 + Math.sin(this.elapsedSec * 1.2 * Math.PI * 2) * 0.14;
      bundle.baseRingMat.color.setHex(bundle.teamHex);
      bundle.baseRingMat.opacity = pulse;
      bundle.baseBeacon.visible = true;
    } else {
      bundle.baseRingMat.color.setHex(AMBER_WARN_HEX);
      bundle.baseRingMat.opacity = 0.2;
      bundle.baseBeacon.visible = false;
    }

    if (state.status === 'carried') {
      bundle.flagGroup.visible = false;
      bundle.dropBeam.visible = false;
      bundle.dropRingMesh.visible = false;
      return;
    }

    bundle.flagGroup.visible = true;
    if (atBase) {
      bundle.flagGroup.position.set(state.baseX, state.baseY, state.baseZ);
      bundle.flagPivot.rotation.set(0, 0, 0);
      bundle.dropBeam.visible = false;
      bundle.dropRingMesh.visible = false;
    } else if (isDropped) {
      bundle.flagGroup.position.set(state.x, state.y, state.z);
      bundle.flagPivot.rotation.set(0, 0, 0.35); // ~20° yatık direk
      bundle.dropBeam.visible = true;
      bundle.dropBeamMat.opacity = reducedMotion
        ? 0.24
        : 0.25 + Math.sin(this.elapsedSec * 2.2 * Math.PI * 2) * 0.09;

      // 20 sn geri sayım zemin halkası (kalan süre oranına göre yay küçülür, son 5 sn kehribar yanıp söner)
      bundle.dropRingMesh.visible = true;
      const ratio = Math.max(
        0.02,
        Math.min(1, state.dropReturnRemainingMs / (CTF_CONFIG.dropReturnSeconds * 1000))
      );
      const targetSegs = Math.max(2, Math.round(ratio * DROP_RING_SEGMENTS));
      if (targetSegs !== bundle.lastDropSegmentCount) {
        bundle.lastDropSegmentCount = targetSegs;
        const thetaLen = (targetSegs / DROP_RING_SEGMENTS) * Math.PI * 2;
        bundle.dropRingMesh.geometry.dispose();
        bundle.dropRingMesh.geometry = new THREE.RingGeometry(
          1.82,
          CTF_CONFIG.pickupRadiusMeters,
          targetSegs,
          1,
          0,
          thetaLen
        );
      }
      const isUrgent = state.dropReturnRemainingMs <= 5000;
      if (isUrgent) {
        bundle.dropRingMat.color.setHex(AMBER_BRIGHT_HEX);
        bundle.dropRingMat.opacity = reducedMotion
          ? 0.85
          : 0.55 + Math.abs(Math.sin(this.elapsedSec * 6.0)) * 0.4;
      } else {
        bundle.dropRingMat.color.setHex(bundle.teamHex);
        bundle.dropRingMat.opacity = 0.78;
      }
    }

    animateFlagClothGeometry(
      bundle.clothGeo,
      FLAG_CLOTH_WIDTH,
      this.elapsedSec,
      5.2,
      0.04,
      0.11,
      reducedMotion
    );
  }

  public dispose(): void {
    const disposedMats = new Set<THREE.Material>();
    this.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!disposedMats.has(mat)) {
          mat.dispose();
          disposedMats.add(mat);
        }
      }
    });
    this.bundles.red.clothTex?.dispose();
    this.bundles.blue.clothTex?.dispose();
  }
}
