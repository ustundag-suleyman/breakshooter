import * as THREE from 'three';
import {
  PORT_HELI_INTRO_CONFIG,
  evaluateHeliIntroPose,
  getHeliIntroLocalSlotOffset,
  getHeliIntroPads,
  transformHeliLocalToWorld,
  type MapId,
  type TeamId,
} from '@breakshooter/shared';

interface ColorGeoAcc {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

const _tmpColor = new THREE.Color();

function createColorAcc(): ColorGeoAcc {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function pushColoredQuad(
  acc: ColorGeoAcc,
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

function pushBox(
  acc: ColorGeoAcc,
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
  pushColoredQuad(
    acc,
    [minX, maxY, maxZ],
    [maxX, maxY, maxZ],
    [maxX, maxY, minZ],
    [minX, maxY, minZ],
    [0, 1, 0],
    topHex
  );
  pushColoredQuad(
    acc,
    [minX, minY, minZ],
    [maxX, minY, minZ],
    [maxX, minY, maxZ],
    [minX, minY, maxZ],
    [0, -1, 0],
    bottomHex
  );
  pushColoredQuad(
    acc,
    [minX, minY, maxZ],
    [maxX, minY, maxZ],
    [maxX, maxY, maxZ],
    [minX, maxY, maxZ],
    [0, 0, 1],
    sideHex
  );
  pushColoredQuad(
    acc,
    [maxX, minY, minZ],
    [minX, minY, minZ],
    [minX, maxY, minZ],
    [maxX, maxY, minZ],
    [0, 0, -1],
    sideHex
  );
  pushColoredQuad(
    acc,
    [maxX, minY, maxZ],
    [maxX, minY, minZ],
    [maxX, maxY, minZ],
    [maxX, maxY, maxZ],
    [1, 0, 0],
    sideHex
  );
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

function buildColoredGeometry(acc: ColorGeoAcc): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(acc.colors, 3));
  geom.setIndex(acc.indices);
  geom.computeBoundingSphere();
  return geom;
}

interface DustPuffState {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  angleRad: number;
  phaseOffset: number;
  isOuterRing: boolean;
}

interface HelicopterUnit {
  team: TeamId;
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  leftDoorFrontLeaf: THREE.Mesh;
  rightDoorFrontLeaf: THREE.Mesh;
  jumpLightMesh: THREE.Mesh;
  jumpLightMat: THREE.MeshBasicMaterial;
  strobeLight: THREE.Mesh;
  navPortLight: THREE.Mesh;
  navStarboardLight: THREE.Mesh;
  ropes: THREE.Mesh[];
  dustPuffs: DustPuffState[];
  padCenter: { x: number; z: number };
}

const DUST_PUFF_COUNT = 16;
const DOOR_SLIDE_DISTANCE_METERS = 4.95;
const DOOR_FRONT_LEAF_EXTRA_SLIDE = 4.9;
const JUMP_LIGHT_AMBER_HEX = 0xf59e0b;
const JUMP_LIGHT_GREEN_HEX = 0x22c55e;

export function getHeliDownwashColor(mapId: MapId): number {
  if (mapId === 'desert') return 0xdfb67e;
  if (mapId === 'snow_base') return 0xe4effa;
  return 0xc8beac;
}

function getHeliDownwashProfile(mapId: MapId): {
  color: number;
  maxOpacity: number;
  maxRadius: number;
} {
  if (mapId === 'desert') {
    return { color: 0xdfb67e, maxOpacity: 0.38, maxRadius: 9.6 };
  }
  if (mapId === 'snow_base') {
    return { color: 0xe4effa, maxOpacity: 0.42, maxRadius: 10.2 };
  }
  return { color: 0xc8beac, maxOpacity: 0.32, maxRadius: 8.8 };
}

/**
 * 12.5 sn senkron helikopterle iple iniş (+ 6.0 sn uzaklaşma = 18.5 sn) 3D sahnesi
 * (`abandoned_port`, `desert`, `snow_base`).
 *
 * Sıfır-kesişmeli gövde koordinat sözleşmesi (`V1_7_0_HELI_AND_CHARACTER_SPEC.md §A.1`):
 * - Burun / Kokpit: `-Z` (`z: -6.65..-9.85`)
 * - Kabin Tabanı & Tavanı: `x: -1.72..+1.72`, `z: -6.65..+6.65`
 * - İniş Kızakları: `x: ±1.52..±1.78`
 * - Animasyonlu Sürgülü Yan Kapılar: `x: ±1.76..±1.84`, kapalı `[-4.85,+4.85]` → açık `[+4.95,+9.85]`
 * - Harici Fast-Rope Çelik Bomları: `x: ±1.68..±2.44` (halat makara ankrajı `±2.35, y = +1.12, z ∈ {-3.9,-1.3,+1.3,+3.9}`)
 * - Kuyruk Bomu & Kuyruk Pervanesi: `+Z` (`z: +6.85..+15.85`)
 * - `root.rotation.order = 'YXZ'` ile `rotation.set(pitch, yaw, roll)` doğrudan uygulanır.
 */
export class HeliIntroScene {
  public readonly group = new THREE.Group();

  private readonly mapId: MapId;
  private readonly units: Record<TeamId, HelicopterUnit>;
  private readonly ownedGeometries: THREE.BufferGeometry[] = [];
  private readonly ownedMaterials: THREE.Material[] = [];
  private animClockSec = 0;
  private disposed = false;

  constructor(mapId: MapId = 'abandoned_port') {
    this.mapId = mapId;
    this.group.name =
      mapId === 'abandoned_port'
        ? 'port_heli_intro_scene'
        : `${mapId}_heli_intro_scene`;

    const sharedRopeGeo = new THREE.CylinderGeometry(0.055, 0.06, 1.0, 6, 1);
    const sharedRopeMat = new THREE.MeshLambertMaterial({ color: 0x9e8c68 });
    const sharedDustGeo = new THREE.BoxGeometry(1.45, 0.34, 1.45);
    this.ownedGeometries.push(sharedRopeGeo, sharedDustGeo);
    this.ownedMaterials.push(sharedRopeMat);

    this.units = {
      red: this.buildHelicopterUnit('red', sharedRopeGeo, sharedRopeMat, sharedDustGeo),
      blue: this.buildHelicopterUnit('blue', sharedRopeGeo, sharedRopeMat, sharedDustGeo),
    };
  }

  private buildHelicopterUnit(
    team: TeamId,
    ropeGeo: THREE.BufferGeometry,
    ropeMat: THREE.Material,
    dustGeo: THREE.BufferGeometry
  ): HelicopterUnit {
    const teamStripeHex = team === 'red' ? 0xd64545 : 0x3b82f6;
    const teamStripeDarkHex = team === 'red' ? 0xa32f2f : 0x2563eb;
    const hullDark = 0x2e3834;
    const hullMid = 0x3d4944;
    const hullLight = 0x4b5852;
    const metalDark = 0x21272a;
    const metalMid = 0x333c42;
    const glassDark = 0x223548;
    const glassHighlight = 0x36506b;
    const amberGlow = 0xf5a623;
    const cabinFloor = 0x252c2f;

    const root = new THREE.Group();
    root.name = `heli_unit_${team}`;
    root.rotation.order = 'YXZ';
    root.visible = false;

    // 1. Birleştirilmiş Zırhlı Gövde & Açık Kabin Çerçevesi (1 draw call)
    const hullAcc = createColorAcc();

    // Kabin taban güvertesi (y: -1.96..-1.66 -> oyuncu ayakları y=-1.60'ta tam zeminde)
    pushBox(hullAcc, -1.72, 1.72, -1.96, -1.66, -6.65, 6.65, cabinFloor, hullDark, metalDark);
    // Taban yan korkuluk eşiği (alçak 18 cm eşik, yan görüşü kapatmaz)
    pushBox(hullAcc, -1.74, -1.56, -1.66, -1.48, -6.35, 6.35, hullMid, hullDark);
    pushBox(hullAcc, 1.56, 1.74, -1.66, -1.48, -6.35, 6.35, hullMid, hullDark);
    // Taban orta yürüme ızgarası
    pushBox(hullAcc, -0.52, 0.52, -1.66, -1.62, -6.2, 6.2, metalMid, metalDark);

    // Kabin üst tavan plakası ve dış zırh kabuğu (y: +1.18..+1.58 — flare eğiminde bile tüm 8 slotta tam baş boşluğu)
    pushBox(hullAcc, -1.72, 1.72, 1.18, 1.58, -6.7, 6.7, hullMid, hullDark, 0x28302d);
    // Kabin içi enine çelik tavan kirişleri (oyuncu yukarı bakınca gerçekçi kabin tavanı)
    for (let rz = -5.6; rz <= 5.61; rz += 1.86) {
      pushBox(hullAcc, -1.62, 1.62, 1.06, 1.18, rz - 0.12, rz + 0.12, metalDark, metalMid, metalDark);
    }
    // Kabin içi sıcak amber tavan şerit ışıkları
    pushBox(hullAcc, -0.14, 0.14, 1.10, 1.17, -4.6, -2.2, amberGlow, amberGlow, amberGlow);
    pushBox(hullAcc, -0.14, 0.14, 1.10, 1.17, 2.2, 4.6, amberGlow, amberGlow, amberGlow);
    // Harici Çelik Fast-Rope Bomları (±1.68 -> ±2.44 m, ankraj ±2.35 m, y = +1.12 m — gövde & kızak dışı!)
    const boomX = PORT_HELI_INTRO_CONFIG.playerRopeOffsetX;
    const boomY = PORT_HELI_INTRO_CONFIG.ropeBoomAnchorY;
    for (const side of [-1, 1] as const) {
      const innerX = side * 1.68;
      const outerX = side * 2.44;
      const railMinX = Math.min(innerX, outerX);
      const railMaxX = Math.max(innerX, outerX);
      // Boyuna dış çelik taşıyıcı ray (z: -4.45..+4.45, ±2.28..±2.42)
      const extMinX = Math.min(side * 2.28, side * 2.42);
      const extMaxX = Math.max(side * 2.28, side * 2.42);
      pushBox(hullAcc, extMinX, extMaxX, boomY - 0.04, boomY + 0.12, -4.45, 4.45, metalMid, metalDark);

      // 4 slot hizasında yatay bom kolu + makara yuvası + üst destek payandası
      for (const zLocal of PORT_HELI_INTRO_CONFIG.slotLocalZ) {
        pushBox(hullAcc, railMinX, railMaxX, boomY - 0.03, boomY + 0.11, zLocal - 0.12, zLocal + 0.12, metalMid, metalDark);
        // Makara ankrajı (±2.35, +1.12, zLocal)
        pushBox(
          hullAcc,
          side * boomX - 0.11,
          side * boomX + 0.11,
          boomY - 0.12,
          boomY + 0.06,
          zLocal - 0.14,
          zLocal + 0.14,
          0x4b5563,
          metalDark
        );
        // Tavan kenarından bom ucuna çapraz payanda bloğu
        const midX = side * 2.02;
        pushBox(hullAcc, midX - 0.24, midX + 0.24, boomY + 0.11, boomY + 0.28, zLocal - 0.07, zLocal + 0.07, metalDark, metalDark);
      }
    }

    // Takım rengi taktik gövde şeridi (tavan kenarı boyunca)
    pushBox(hullAcc, -1.77, -1.70, 1.24, 1.48, -6.55, 6.55, teamStripeHex, teamStripeHex, teamStripeDarkHex);
    pushBox(hullAcc, 1.70, 1.77, 1.24, 1.48, -6.55, 6.55, teamStripeHex, teamStripeHex, teamStripeDarkHex);

    // 4 köşe kabin dikmesi (yan kapı eşiği z: -4.85..+4.85 arasında kapılar açılınca %100 serbest!)
    pushBox(hullAcc, -1.70, -1.42, -1.66, 1.18, -6.65, -4.9, hullMid, hullDark);
    pushBox(hullAcc, 1.42, 1.70, -1.66, 1.18, -6.65, -4.9, hullMid, hullDark);
    pushBox(hullAcc, -1.70, -1.42, -1.66, 1.18, 4.9, 6.65, hullMid, hullDark);
    pushBox(hullAcc, 1.42, 1.70, -1.66, 1.18, 4.9, 6.65, hullMid, hullDark);
    // Dış kapı sürgü rayı (+Z kuyruk yanına uzanır)
    pushBox(hullAcc, -1.86, -1.72, 1.06, 1.16, -4.95, 9.85, metalDark, metalDark);
    pushBox(hullAcc, 1.72, 1.86, 1.06, 1.16, -4.95, 9.85, metalDark, metalDark);

    // Ön kokpit bölme duvarı (ortası açık/camlı — sıcak amber kokpit paneli içeriden görünür)
    pushBox(hullAcc, -1.48, -0.78, -1.66, 1.18, -6.65, -6.38, hullDark, metalDark);
    pushBox(hullAcc, 0.78, 1.48, -1.66, 1.18, -6.65, -6.38, hullDark, metalDark);
    pushBox(hullAcc, -0.78, 0.78, -1.66, -0.42, -6.65, -6.38, metalDark, hullDark);
    pushBox(hullAcc, -0.78, 0.78, 0.72, 1.18, -6.65, -6.38, metalDark, hullDark);

    // Arka kargo bölmesi (kapalı zırhlı duvar)
    pushBox(hullAcc, -1.62, 1.62, -1.66, 1.18, 6.45, 6.85, hullDark, hullMid);

    // Eğimli koyu camlı kokpit & burun konisi (-Z yönü)
    pushBox(hullAcc, -1.54, 1.54, -1.82, -0.62, -8.85, -6.65, hullMid, hullDark, metalDark);
    pushBox(hullAcc, -1.22, 1.22, -1.62, -0.78, -9.85, -8.85, hullLight, hullMid, metalDark);
    // Burun alt radar kubbesi
    pushBox(hullAcc, -0.74, 0.74, -1.98, -1.56, -9.45, -7.85, metalDark, metalDark);
    // Takım rengi burun şeritleri
    pushBox(hullAcc, -1.58, -1.52, -1.28, -0.96, -8.6, -6.7, teamStripeHex, teamStripeHex);
    pushBox(hullAcc, 1.52, 1.58, -1.28, -0.96, -8.6, -6.7, teamStripeHex, teamStripeHex);
    // Kokpit iç sıcak amber gösterge konsolu
    pushBox(hullAcc, -1.05, 1.05, -0.62, -0.18, -7.85, -6.85, amberGlow, 0xd97706, metalDark);
    // Kokpit üst tavanı & eğimli koyu cam blokları
    pushBox(hullAcc, -1.36, 1.36, 0.68, 1.34, -8.05, -6.65, hullMid, hullDark);
    pushBox(hullAcc, -1.44, 1.44, -0.58, 0.70, -8.65, -7.95, glassHighlight, glassDark);
    pushBox(hullAcc, -1.48, -1.36, -0.58, 0.74, -8.35, -6.68, glassHighlight, glassDark);
    pushBox(hullAcc, 1.36, 1.48, -0.58, 0.74, -8.35, -6.68, glassHighlight, glassDark);

    // Çift türbin motor kaportası & egzozlar (tavan üstü)
    pushBox(hullAcc, -1.38, -0.46, 1.58, 2.26, -2.55, 2.75, hullLight, hullMid);
    pushBox(hullAcc, 0.46, 1.38, 1.58, 2.26, -2.55, 2.75, hullLight, hullMid);
    pushBox(hullAcc, -1.22, -0.62, 1.72, 2.12, -2.75, -2.55, metalDark, metalDark);
    pushBox(hullAcc, 0.62, 1.22, 1.72, 2.12, -2.75, -2.55, metalDark, metalDark);
    pushBox(hullAcc, -1.24, -0.60, 1.76, 2.14, 2.75, 3.25, 0x4a423d, 0x352f2b);
    pushBox(hullAcc, 0.60, 1.24, 1.76, 2.14, 2.75, 3.25, 0x4a423d, 0x352f2b);
    // Motor üstü takım şeridi
    pushBox(hullAcc, -1.41, -1.37, 1.82, 2.02, -2.1, 2.1, teamStripeHex, teamStripeHex);
    pushBox(hullAcc, 1.37, 1.41, 1.82, 2.02, -2.1, 2.1, teamStripeHex, teamStripeHex);

    // Ana rotor şaftı & dişli kutusu kulesi
    pushBox(hullAcc, -0.55, 0.55, 1.58, 2.32, -0.75, 0.75, metalMid, metalDark);
    pushBox(hullAcc, -0.22, 0.22, 2.32, 2.88, -0.22, 0.22, metalDark, metalDark);

    // Yan kısa silah/kanatçık direkleri (navigasyon ışıkları bunların ucuna oturur)
    pushBox(hullAcc, -2.75, -1.70, 0.78, 1.10, -1.1, 0.55, hullMid, hullDark);
    pushBox(hullAcc, 1.70, 2.75, 0.78, 1.10, -1.1, 0.55, hullMid, hullDark);

    // Zırhlı kuyruk bomu (+Z yönü, basamaklı incelen piksel siluet)
    pushBox(hullAcc, -1.16, 1.16, -0.82, 1.04, 6.85, 9.6, hullMid, hullDark);
    pushBox(hullAcc, -0.78, 0.78, -0.25, 1.06, 9.6, 12.8, hullMid, hullDark);
    pushBox(hullAcc, -0.48, 0.48, 0.16, 1.08, 12.8, 15.65, hullLight, hullDark);
    // Kuyruk bomu takım kimlik bandı
    pushBox(hullAcc, -0.82, 0.82, -0.26, 1.09, 10.65, 11.45, teamStripeHex, teamStripeHex, teamStripeDarkHex);

    // Yatay kuyruk kanatçıkları & dikey kuyruk yüzgeci
    pushBox(hullAcc, -2.45, 2.45, 0.58, 0.74, 13.55, 14.65, hullLight, hullMid);
    pushBox(hullAcc, -0.18, 0.18, 0.85, 3.12, 14.35, 15.85, hullLight, hullMid);
    pushBox(hullAcc, -0.21, 0.21, 2.42, 2.94, 14.5, 15.8, teamStripeHex, teamStripeHex);

    // Ağır iniş kızakları & bağlantı ayakları
    pushBox(hullAcc, -1.78, -1.52, -2.62, -2.40, -5.6, 4.9, metalMid, metalDark);
    pushBox(hullAcc, 1.52, 1.78, -2.62, -2.40, -5.6, 4.9, metalMid, metalDark);
    // Kızak ön kalkık uçları
    pushBox(hullAcc, -1.78, -1.52, -2.44, -2.18, -6.25, -5.6, metalMid, metalDark);
    pushBox(hullAcc, 1.52, 1.78, -2.44, -2.18, -6.25, -5.6, metalMid, metalDark);
    // 4 dikey kızak desteği
    for (const sz of [-3.4, 2.8]) {
      pushBox(hullAcc, -1.72, -1.52, -2.42, -1.94, sz - 0.16, sz + 0.16, metalDark, metalDark);
      pushBox(hullAcc, 1.52, 1.72, -2.42, -1.94, sz - 0.16, sz + 0.16, metalDark, metalDark);
    }

    const hullGeo = buildColoredGeometry(hullAcc);
    const hullMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.name = `heli_hull_${team}`;
    hullMesh.frustumCulled = false;
    root.add(hullMesh);
    this.ownedGeometries.push(hullGeo);
    this.ownedMaterials.push(hullMat);

    // 1b. 2 Adet Animasyonlu Teleskopik Sürgülü Yan Kapı (kapalı: [-4.85,+4.85] -> açık: [+4.95,+9.85])
    const buildSlidingDoor = (
      side: -1 | 1,
      doorName: string
    ): { doorGroup: THREE.Group; frontLeaf: THREE.Mesh } => {
      const doorGroup = new THREE.Group();
      doorGroup.name = doorName;
      const x0 = side < 0 ? -1.84 : 1.76;
      const x1 = side < 0 ? -1.76 : 1.84;

      const buildLeafMesh = (
        z0: number,
        z1: number,
        xShift: number,
        leafName: string
      ): THREE.Mesh => {
        const leafAcc = createColorAcc();
        // Alt zırhlı panel (y: -1.52..0.02)
        pushBox(leafAcc, x0 + xShift, x1 + xShift, -1.52, 0.02, z0, z1, hullLight, hullMid, hullDark);
        // Takım aksan şeridi
        pushBox(
          leafAcc,
          x0 + xShift - 0.008,
          x1 + xShift + 0.008,
          -0.22,
          -0.02,
          z0 + 0.08,
          z1 - 0.08,
          teamStripeHex,
          teamStripeHex
        );
        // Üst çerçeve + koyu zırhlı cam (y: 0.02..1.08)
        pushBox(leafAcc, x0 + xShift, x1 + xShift, 0.88, 1.08, z0, z1, hullMid, hullDark);
        pushBox(leafAcc, x0 + xShift, x1 + xShift, 0.02, 0.88, z0, z0 + 0.28, hullMid, hullDark);
        pushBox(leafAcc, x0 + xShift, x1 + xShift, 0.02, 0.88, z1 - 0.28, z1, hullMid, hullDark);
        pushBox(leafAcc, x0 + xShift, x1 + xShift, 0.02, 0.88, z0 + 0.28, z1 - 0.28, glassHighlight, glassDark);

        const geo = buildColoredGeometry(leafAcc);
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
        this.ownedGeometries.push(geo);
        this.ownedMaterials.push(mat);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = leafName;
        mesh.frustumCulled = false;
        return mesh;
      };

      const rearLeaf = buildLeafMesh(0.0, 4.85, 0, `${doorName}_rear`);
      const frontLeaf = buildLeafMesh(-4.85, 0.0, side * 0.02, `${doorName}_front`);
      doorGroup.add(rearLeaf, frontLeaf);
      root.add(doorGroup);
      return { doorGroup, frontLeaf };
    };

    const leftDoorBuilt = buildSlidingDoor(-1, `heli_door_left_${team}`);
    const rightDoorBuilt = buildSlidingDoor(1, `heli_door_right_${team}`);

    // 1c. Kabin & Kapı Üstü Atlama Işığı (amber -> green @ 3.50 sn)
    const jumpAcc = createColorAcc();
    pushBox(jumpAcc, -0.38, 0.38, 1.01, 1.12, -0.14, 0.14, 0xffffff, 0xffffff, 0xffffff);
    pushBox(jumpAcc, -1.7, -1.56, 0.98, 1.1, -0.65, 0.65, 0xffffff, 0xffffff, 0xffffff);
    pushBox(jumpAcc, 1.56, 1.7, 0.98, 1.1, -0.65, 0.65, 0xffffff, 0xffffff, 0xffffff);
    const jumpLightGeo = buildColoredGeometry(jumpAcc);
    const jumpLightMat = new THREE.MeshBasicMaterial({ color: JUMP_LIGHT_AMBER_HEX });
    const jumpLightMesh = new THREE.Mesh(jumpLightGeo, jumpLightMat);
    jumpLightMesh.name = `heli_jump_light_${team}`;
    jumpLightMesh.frustumCulled = false;
    root.add(jumpLightMesh);
    this.ownedGeometries.push(jumpLightGeo);
    this.ownedMaterials.push(jumpLightMat);

    // 2. Dönen 4 Kanatlı Ana Pervane + Yarı Saydam Dönme Diski
    const mainRotor = new THREE.Group();
    mainRotor.name = `heli_main_rotor_${team}`;
    mainRotor.position.set(0, 2.94, 0);

    const bladeAcc = createColorAcc();
    pushBox(bladeAcc, -0.36, 0.36, -0.1, 0.14, -0.36, 0.36, metalMid, metalDark);
    // +X / -X kanatlar
    pushBox(bladeAcc, -7.8, 7.8, -0.04, 0.05, -0.22, 0.22, 0x1b2024, 0x14181b);
    pushBox(bladeAcc, -7.8, -7.1, -0.03, 0.06, -0.23, 0.23, 0xd4a438, 0xd4a438);
    pushBox(bladeAcc, 7.1, 7.8, -0.03, 0.06, -0.23, 0.23, 0xd4a438, 0xd4a438);
    // +Z / -Z kanatlar
    pushBox(bladeAcc, -0.22, 0.22, -0.04, 0.05, -7.8, 7.8, 0x1b2024, 0x14181b);
    pushBox(bladeAcc, -0.23, 0.23, -0.03, 0.06, -7.8, -7.1, 0xd4a438, 0xd4a438);
    pushBox(bladeAcc, -0.23, 0.23, -0.03, 0.06, 7.1, 7.8, 0xd4a438, 0xd4a438);

    const bladeGeo = buildColoredGeometry(bladeAcc);
    const bladeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.frustumCulled = false;
    mainRotor.add(bladeMesh);

    const rotorDiscGeo = new THREE.CircleGeometry(7.75, 24);
    const rotorDiscMat = new THREE.MeshBasicMaterial({
      color: 0x1b2228,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rotorDisc = new THREE.Mesh(rotorDiscGeo, rotorDiscMat);
    rotorDisc.rotation.x = -Math.PI / 2;
    rotorDisc.position.y = -0.02;
    rotorDisc.frustumCulled = false;
    mainRotor.add(rotorDisc);

    root.add(mainRotor);
    this.ownedGeometries.push(bladeGeo, rotorDiscGeo);
    this.ownedMaterials.push(bladeMat, rotorDiscMat);

    // 3. Dönen Kuyruk Pervanesi
    const tailRotor = new THREE.Group();
    tailRotor.name = `heli_tail_rotor_${team}`;
    tailRotor.position.set(-0.34, 2.38, 15.22);

    const tailAcc = createColorAcc();
    pushBox(tailAcc, -0.08, 0.14, -0.14, 0.14, -0.14, 0.14, metalMid, metalDark);
    pushBox(tailAcc, -0.04, 0.04, -1.55, 1.55, -0.11, 0.11, 0x1c2227, 0x14181b);
    pushBox(tailAcc, -0.04, 0.04, -0.11, 0.11, -1.55, 1.55, 0x1c2227, 0x14181b);
    pushBox(tailAcc, -0.05, 0.05, 1.25, 1.55, -0.12, 0.12, 0xd4a438, 0xd4a438);
    pushBox(tailAcc, -0.05, 0.05, -1.55, -1.25, -0.12, 0.12, 0xd4a438, 0xd4a438);

    const tailBladeGeo = buildColoredGeometry(tailAcc);
    const tailBladeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const tailBladeMesh = new THREE.Mesh(tailBladeGeo, tailBladeMat);
    tailBladeMesh.frustumCulled = false;
    tailRotor.add(tailBladeMesh);
    root.add(tailRotor);
    this.ownedGeometries.push(tailBladeGeo);
    this.ownedMaterials.push(tailBladeMat);

    // 4. Kanat Ucu & Kuyruk Navigasyon / Strobe Işıkları (Kırmızı / Yeşil / Beyaz)
    const navGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const whiteStrobeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const navPortLight = new THREE.Mesh(navGeo, redLightMat);
    navPortLight.position.set(-2.82, 0.96, -0.28);
    const navStarboardLight = new THREE.Mesh(navGeo, greenLightMat);
    navStarboardLight.position.set(2.82, 0.96, -0.28);
    const strobeLight = new THREE.Mesh(navGeo, whiteStrobeMat);
    strobeLight.position.set(0, 3.24, 15.1);

    root.add(navPortLight, navStarboardLight, strobeLight);
    this.ownedGeometries.push(navGeo);
    this.ownedMaterials.push(redLightMat, greenLightMat, whiteStrobeMat);

    this.group.add(root);

    // 5. 8 Adet Kalın Örgü Halat (her slot için bağımsız, yalnızca aktif slotta görünür)
    const ropes: THREE.Mesh[] = [];
    for (let s = 0; s < 8; s += 1) {
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.name = `heli_rope_${team}_${s}`;
      rope.visible = false;
      rope.frustumCulled = false;
      this.group.add(rope);
      ropes.push(rope);
    }

    // 6. Güçlendirilmiş Pervane Rüzgar Tozu / Kar Halkası (16 parçacık: 8 iç hızlı + 8 dış geniş)
    const pads = getHeliIntroPads(this.mapId);
    const padCenter =
      team === 'red'
        ? {
            x: pads.redHelipadCenter.x,
            z: pads.redHelipadCenter.z,
          }
        : {
            x: pads.blueHelipadCenter.x,
            z: pads.blueHelipadCenter.z,
          };
    const downwashProfile = getHeliDownwashProfile(this.mapId);
    const dustPuffs: DustPuffState[] = [];
    for (let i = 0; i < DUST_PUFF_COUNT; i += 1) {
      const isOuterRing = i >= 8;
      const ringIndex = i % 8;
      const dustMat = new THREE.MeshBasicMaterial({
        color: downwashProfile.color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const dustMesh = new THREE.Mesh(dustGeo, dustMat);
      dustMesh.name = `heli_dust_${team}_${i}`;
      dustMesh.visible = false;
      dustMesh.frustumCulled = false;
      this.group.add(dustMesh);
      this.ownedMaterials.push(dustMat);
      dustPuffs.push({
        mesh: dustMesh,
        material: dustMat,
        angleRad: (ringIndex / 8) * Math.PI * 2 + (isOuterRing ? Math.PI / 8 : 0),
        phaseOffset: (ringIndex / 8 + (isOuterRing ? 0.5 : 0)) % 1,
        isOuterRing,
      });
    }

    return {
      team,
      root,
      mainRotor,
      tailRotor,
      leftDoor: leftDoorBuilt.doorGroup,
      rightDoor: rightDoorBuilt.doorGroup,
      leftDoorFrontLeaf: leftDoorBuilt.frontLeaf,
      rightDoorFrontLeaf: rightDoorBuilt.frontLeaf,
      jumpLightMesh,
      jumpLightMat,
      strobeLight,
      navPortLight,
      navStarboardLight,
      ropes,
      dustPuffs,
      padCenter,
    };
  }

  public isFinished(elapsedSec: number): boolean {
    return elapsedSec >= PORT_HELI_INTRO_CONFIG.exfilEndSec;
  }

  public getHelicopterPosition(
    team: TeamId,
    elapsedSec: number
  ): { x: number; y: number; z: number } {
    const pose = evaluateHeliIntroPose(team, 0, elapsedSec, this.mapId);
    return {
      x: pose.helicopter.x,
      y: pose.helicopter.y,
      z: pose.helicopter.z,
    };
  }

  public update(
    elapsedSec: number,
    dt: number,
    activeSlots: { red: readonly number[]; blue: readonly number[] }
  ): void {
    if (this.disposed) return;

    this.animClockSec += Math.max(0, dt);

    if (elapsedSec >= PORT_HELI_INTRO_CONFIG.exfilEndSec) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    this.updateUnit(this.units.red, elapsedSec, dt, activeSlots.red);
    this.updateUnit(this.units.blue, elapsedSec, dt, activeSlots.blue);
  }

  private updateUnit(
    unit: HelicopterUnit,
    elapsedSec: number,
    dt: number,
    activeSlotIndices: readonly number[]
  ): void {
    const pose = evaluateHeliIntroPose(unit.team, 0, elapsedSec, this.mapId);
    const heli = pose.helicopter;

    unit.root.visible = heli.visible;
    if (heli.visible) {
      unit.root.position.set(heli.x, heli.y, heli.z);
      unit.root.rotation.set(heli.pitch, heli.yaw, heli.roll);

      // Sürgülü yan kapı animasyonu (doorOpen01 * 4.95 m) + ön yaprak teleskopik katlanma
      const doorSlide = heli.doorOpen01 * DOOR_SLIDE_DISTANCE_METERS;
      const frontExtraSlide = heli.doorOpen01 * DOOR_FRONT_LEAF_EXTRA_SLIDE;
      unit.leftDoor.position.z = doorSlide;
      unit.rightDoor.position.z = doorSlide;
      unit.leftDoorFrontLeaf.position.z = frontExtraSlide;
      unit.rightDoorFrontLeaf.position.z = frontExtraSlide;

      // Kabin atlama ışığı (amber < 3.5 sn -> green >= 3.5 sn)
      unit.jumpLightMat.color.setHex(
        heli.jumpLightState === 'green' ? JUMP_LIGHT_GREEN_HEX : JUMP_LIGHT_AMBER_HEX
      );

      // Ana pervane ve kuyruk pervanesi dönüşü
      unit.mainRotor.rotation.y += dt * 24.0 * heli.rotorSpeed;
      unit.tailRotor.rotation.x += dt * 34.0 * heli.rotorSpeed;

      // Navigasyon & strobe ışık yanıp sönmesi
      const strobeCycle = (this.animClockSec * 2.4 + (unit.team === 'red' ? 0 : 0.45)) % 1;
      unit.strobeLight.visible = strobeCycle < 0.14 || (strobeCycle > 0.22 && strobeCycle < 0.34);
      const navPulse = Math.sin(this.animClockSec * 5.0) > -0.35;
      unit.navPortLight.visible = navPulse;
      unit.navStarboardLight.visible = navPulse;
    }

    // Halatlar: üst ankraj harici fast-rope bomuna (±2.35, +1.12, zLocal) YXZ dönüşümüyle kilitli
    const ropeLen = heli.visible ? Math.max(0, heli.ropeLengthMeters) : 0;
    const isDescendingWindow =
      elapsedSec >= PORT_HELI_INTRO_CONFIG.stepOutEndSec &&
      elapsedSec < PORT_HELI_INTRO_CONFIG.descentEndSec;

    for (let s = 0; s < unit.ropes.length; s += 1) {
      const rope = unit.ropes[s];
      const isOccupied = activeSlotIndices.includes(s);
      if (!isOccupied || ropeLen <= 0.08) {
        rope.visible = false;
        continue;
      }

      const { side, zLocal } = getHeliIntroLocalSlotOffset(s);
      const anchorWorld = transformHeliLocalToWorld(
        heli.x,
        heli.y,
        heli.z,
        heli.yaw,
        heli.pitch,
        heli.roll,
        side * PORT_HELI_INTRO_CONFIG.playerRopeOffsetX,
        PORT_HELI_INTRO_CONFIG.ropeBoomAnchorY,
        zLocal
      );

      const visualLen = Math.min(Math.max(0.1, anchorWorld.y), Math.max(0.1, ropeLen));
      const swayAmp = isDescendingWindow ? 0.012 : 0.006;
      const swayX = Math.sin(elapsedSec * 2.9 + s * 1.25) * swayAmp;
      const swayZ = Math.cos(elapsedSec * 2.5 + s * 0.95) * swayAmp;
      const bottomOffsetX = Math.sin(elapsedSec * 2.9 + s * 1.25) * (isDescendingWindow ? 0.045 : 0.02);
      const bottomOffsetZ = Math.cos(elapsedSec * 2.5 + s * 0.95) * (isDescendingWindow ? 0.038 : 0.018);

      rope.visible = true;
      rope.scale.set(1, visualLen, 1);
      rope.position.set(
        anchorWorld.x + bottomOffsetX * 0.5,
        anchorWorld.y - visualLen * 0.5,
        anchorWorld.z + bottomOffsetZ * 0.5
      );
      rope.rotation.set(swayZ, 0, -swayX);
    }

    // Güçlendirilmiş harita bazlı downwash halkası (8 iç hızlı + 8 dış geniş)
    const downwash = heli.visible ? heli.downwashIntensity : 0;
    const downwashProfile = getHeliDownwashProfile(this.mapId);
    for (let i = 0; i < unit.dustPuffs.length; i += 1) {
      const puff = unit.dustPuffs[i];
      if (downwash <= 0.02) {
        puff.mesh.visible = false;
        continue;
      }

      const speed = puff.isOuterRing ? 0.78 : 1.18;
      const cycle = (this.animClockSec * speed + puff.phaseOffset) % 1;
      const minR = puff.isOuterRing ? 2.8 : 1.8;
      const maxR = puff.isOuterRing ? downwashProfile.maxRadius : downwashProfile.maxRadius * 0.62;
      const radius = minR + cycle * (maxR - minR);
      const swirlAngle = puff.angleRad + this.animClockSec * (puff.isOuterRing ? 0.45 : 0.78);
      const px = unit.padCenter.x + Math.cos(swirlAngle) * radius;
      const pz = unit.padCenter.z + Math.sin(swirlAngle) * radius;
      const py = 0.08 + cycle * (puff.isOuterRing ? 0.82 : 0.48);
      const scale = (puff.isOuterRing ? 0.95 : 0.65) + cycle * (puff.isOuterRing ? 2.1 : 1.45);
      const ringOpacity = puff.isOuterRing
        ? downwashProfile.maxOpacity * 0.82
        : downwashProfile.maxOpacity;
      const alpha = Math.sin(cycle * Math.PI) * ringOpacity * downwash;

      puff.mesh.visible = alpha > 0.01;
      puff.mesh.position.set(px, py, pz);
      puff.mesh.rotation.y = swirlAngle;
      puff.mesh.scale.set(scale, 0.7 + cycle * 0.65, scale);
      puff.material.opacity = alpha;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.group.visible = false;
    this.group.clear();

    for (let i = 0; i < this.ownedGeometries.length; i += 1) {
      this.ownedGeometries[i].dispose();
    }
    this.ownedGeometries.length = 0;

    for (let i = 0; i < this.ownedMaterials.length; i += 1) {
      this.ownedMaterials[i].dispose();
    }
    this.ownedMaterials.length = 0;
  }
}
