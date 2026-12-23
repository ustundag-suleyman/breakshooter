import * as THREE from 'three';
import { GRENADE_CONFIG, type EquipmentSlot, type WeaponId } from '@breakshooter/shared';
import { createShotgunShellTexture } from './TextureAtlas.ts';

export interface WeaponBuildResult {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  muzzleFlash: THREE.Group;
  magazinePart: THREE.Mesh | null;
  barrelPivot: THREE.Group | null;
  topBreakLever: THREE.Mesh | null;
  chargingPart: THREE.Mesh | null;
  structuralPartCount: number;
}

export interface KnifeBuildResult {
  group: THREE.Group;
  structuralPartCount: number;
}

export interface GrenadeBuildResult {
  group: THREE.Group;
  ledMesh: THREE.Mesh | null;
  ledMaterial: THREE.MeshBasicMaterial | null;
  structuralPartCount: number;
}

export interface ShotgunShellBuildResult {
  group: THREE.Group;
  structuralPartCount: number;
  ownedTexture: THREE.Texture | null;
}

const VIEWMODEL_SCALE = 0.26;
const MELEE_ANIM_DURATION_SEC = 0.34;
const GRENADE_THROW_DURATION_SEC = GRENADE_CONFIG.throwAnimMs / 1000;

interface WeaponRestSpec {
  restPos: THREE.Vector3;
  adsPos: THREE.Vector3;
  adsRot: THREE.Euler;
  recoilZ: number;
  recoilPitch: number;
  recoverRate: number;
  flashDuration: number;
}

const WEAPON_VIEWMODEL_SPECS: Record<WeaponId, WeaponRestSpec> = {
  shotgun: {
    restPos: new THREE.Vector3(0.26, -0.24, -0.46).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.10, -0.200, -0.41).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.015, 0.025, 0),
    recoilZ: 0.11 * VIEWMODEL_SCALE,
    recoilPitch: 0.16,
    recoverRate: 8.5,
    flashDuration: 0.055,
  },
  rifle: {
    restPos: new THREE.Vector3(0.24, -0.22, -0.44).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.09, -0.185, -0.39).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.010, 0.020, 0),
    recoilZ: 0.045 * VIEWMODEL_SCALE,
    recoilPitch: 0.055,
    recoverRate: 16.0,
    flashDuration: 0.04,
  },
  smg: {
    restPos: new THREE.Vector3(0.22, -0.21, -0.38).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.085, -0.175, -0.34).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.012, 0.022, 0),
    recoilZ: 0.028 * VIEWMODEL_SCALE,
    recoilPitch: 0.035,
    recoverRate: 21.0,
    flashDuration: 0.03,
  },
};

const KNIFE_REST_POS = new THREE.Vector3(0.24, -0.22, -0.34).multiplyScalar(VIEWMODEL_SCALE);
const KNIFE_REST_ROT = new THREE.Euler(0.28, 0.42, 0.18);

const GRENADE_REST_POS = new THREE.Vector3(0.21, -0.21, -0.36).multiplyScalar(VIEWMODEL_SCALE);
const GRENADE_REST_ROT = new THREE.Euler(0.05, 0.25, -0.08);

function makeBox(
  w: number,
  h: number,
  d: number,
  colorHex: number,
  x: number,
  y: number,
  z: number,
  rotX = 0
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.x = rotX;
  return mesh;
}

function makeMuzzleFlash(weaponId: WeaponId): THREE.Group {
  const flash = new THREE.Group();
  flash.visible = false;

  if (weaponId === 'shotgun') {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    const barH = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.055, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    const barV = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.24, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    flash.add(core, barH, barV);
  } else if (weaponId === 'rifle') {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.075, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.16, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    flash.add(core, cross, crossV);
  } else {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    const flare = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.032, 0.032),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    flash.add(core, flare);
  }

  return flash;
}

/**
 * Kırmızı 12 kalibre pixel-art fişek modeli (DESIGN_SYSTEM.md §6.2 A):
 * Kırmızı oluklu kovan (#DA463E/#B82822 16×16 NearestFilter doku), pirinç dip tablası,
 * tırnak çıkıntısı, kapsül ve koyu kırmızı kapalı uç (5 kutu).
 */
export function buildShotgunShellMesh(
  sharedShellTexture?: THREE.Texture
): ShotgunShellBuildResult {
  const group = new THREE.Group();
  group.name = 'shotgun_shell_12cal';

  const ownedTexture = sharedShellTexture ? null : createShotgunShellTexture();
  const hullTexture = sharedShellTexture ?? ownedTexture!;

  const hullMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.024, 0.056),
    new THREE.MeshLambertMaterial({ map: hullTexture })
  );
  hullMesh.position.set(0, 0, 0);

  const brassHead = makeBox(0.026, 0.026, 0.018, 0xe4b84d, 0, 0, 0.037);
  const brassRim = makeBox(0.029, 0.029, 0.005, 0xf7d774, 0, 0, 0.047);
  const primer = makeBox(0.010, 0.010, 0.004, 0xc29732, 0, 0, 0.049);
  const crimpTip = makeBox(0.022, 0.022, 0.007, 0x6e1616, 0, 0, -0.031);

  group.add(hullMesh, brassHead, brassRim, primer, crimpTip);
  return {
    group,
    structuralPartCount: 5,
    ownedTexture,
  };
}

/**
 * Taktik Bıçak 1P/3P 3D Pixel-Art modeli (DESIGN_SYSTEM.md §6.3, 8 yapısal kutu).
 */
export function buildKnifeMesh(): KnifeBuildResult {
  const group = new THREE.Group();
  group.name = 'equipment_knife';

  const bladeMain = makeBox(0.010, 0.036, 0.190, 0xc9d3df, 0, 0.012, -0.140);
  const bladeEdge = makeBox(0.008, 0.009, 0.185, 0xf4f8fc, 0, -0.008, -0.140);
  const bladeSpine = makeBox(0.012, 0.011, 0.150, 0x647082, 0, 0.032, -0.120);
  const bladeTip = makeBox(0.009, 0.022, 0.038, 0xe2eaf3, 0, 0.016, -0.248);
  const fullerGroove = makeBox(0.012, 0.007, 0.110, 0x475161, 0, 0.018, -0.110);
  const crossGuard = makeBox(0.044, 0.056, 0.018, 0x2b303a, 0, 0.006, -0.038);
  const handleGrip = makeBox(0.026, 0.032, 0.120, 0x22252c, 0, 0.002, 0.032);
  const accentRing = makeBox(0.028, 0.034, 0.014, 0xda463e, 0, 0.002, 0.008);
  const pommel = makeBox(0.028, 0.034, 0.018, 0x525b69, 0, 0.002, 0.098);

  handleGrip.add(accentRing);
  group.add(
    bladeMain,
    bladeEdge,
    bladeSpine,
    bladeTip,
    fullerGroove,
    crossGuard,
    handleGrip,
    pommel
  );

  return {
    group,
    structuralPartCount: 8,
  };
}

/**
 * El Bombası 1P/3P/Dünya 3D Pixel-Art modeli (DESIGN_SYSTEM.md §6.4, 7-8 kutu).
 * `withLiveLed = true` iken fünye kısaldıkça hızlanan kırmızı uyarı LED'i içerir.
 */
export function buildGrenadeMesh(withLiveLed = false): GrenadeBuildResult {
  const group = new THREE.Group();
  group.name = withLiveLed ? 'world_grenade' : 'equipment_grenade';

  const bodyCore = makeBox(0.092, 0.108, 0.092, 0x4a6642, 0, 0, 0);
  const bodyRibTop = makeBox(0.098, 0.022, 0.098, 0x384e32, 0, 0.022, 0);
  const bodyRibBot = makeBox(0.098, 0.022, 0.098, 0x384e32, 0, -0.022, 0);
  const hazardBand = makeBox(0.100, 0.014, 0.100, 0xfbbf24, 0, 0, 0);
  const fuseCollar = makeBox(0.044, 0.024, 0.044, 0x7a8290, 0, 0.066, 0);
  const spoonLever = makeBox(0.016, 0.088, 0.022, 0x586170, 0.052, 0.024, 0);
  const pullPinRing = makeBox(0.026, 0.026, 0.008, 0xe2e8f0, -0.032, 0.072, 0);

  group.add(
    bodyCore,
    bodyRibTop,
    bodyRibBot,
    hazardBand,
    fuseCollar,
    spoonLever,
    pullPinRing
  );

  let ledMesh: THREE.Mesh | null = null;
  let ledMaterial: THREE.MeshBasicMaterial | null = null;

  if (withLiveLed) {
    ledMaterial = new THREE.MeshBasicMaterial({ color: 0xff4d45 });
    ledMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.026), ledMaterial);
    ledMesh.position.set(0, 0.084, 0);
    group.add(ledMesh);
  }

  return {
    group,
    ledMesh,
    ledMaterial,
    structuralPartCount: withLiveLed ? 8 : 7,
  };
}

/**
 * 3 silah için DESIGN_SYSTEM.md §6 ölçülerine göre detaylı 1P/3P 3D pixel-art blok modelleri
 * (namlu yönü -Z, model başına 13–14 kutu ile 60+ FPS korunur):
 * - Beretta Superpoze (üst üste çift namlu + kırma pivotu + üst kırma mandalı)
 * - Sarsılmaz MPT-76 (tam boy Picatinny ray + soğutma yarıklı el kundağı + 7.62 şarjör)
 * - M11 UZI (kutu gövde + üst kurma kolu + kabza içi dikey şarjör + tel dipçik)
 */
export function buildWeaponMesh(weaponId: WeaponId): WeaponBuildResult {
  const group = new THREE.Group();
  group.name = `weapon_${weaponId}`;

  let muzzleZ = -0.5;
  let muzzleY = 0.03;
  let magazinePart: THREE.Mesh | null = null;
  let barrelPivot: THREE.Group | null = null;
  let topBreakLever: THREE.Mesh | null = null;
  let chargingPart: THREE.Mesh | null = null;
  let structuralPartCount = 0;

  if (weaponId === 'shotgun') {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.01, -0.08);

    const upperBarrel = makeBox(0.036, 0.036, 0.52, 0x262b33, 0, 0.034, -0.26);
    const lowerBarrel = makeBox(0.036, 0.036, 0.50, 0x2f3540, 0, -0.006, -0.25);
    const barrelRib = makeBox(0.020, 0.012, 0.49, 0x474f5e, 0, 0.056, -0.25);
    const interBarrelSpacer = makeBox(0.028, 0.010, 0.44, 0x1b1f26, 0, 0.014, -0.23);
    const brassBead = makeBox(0.012, 0.014, 0.014, 0xfbbf24, 0, 0.067, -0.49);
    const forendWalnut = makeBox(0.064, 0.056, 0.24, 0x9a5a32, 0, -0.026, -0.14);
    const forendCheckering = makeBox(0.068, 0.028, 0.14, 0x754120, 0, -0.026, -0.14);
    pivot.add(
      upperBarrel,
      lowerBarrel,
      barrelRib,
      interBarrelSpacer,
      brassBead,
      forendWalnut,
      forendCheckering
    );

    const receiverSteel = makeBox(0.068, 0.088, 0.19, 0xb6c0cc, 0, 0.014, 0.01);
    const receiverEngrave = makeBox(0.072, 0.042, 0.13, 0x8893a3, 0, 0.018, 0.01);
    const lever = makeBox(0.022, 0.016, 0.075, 0x525b69, 0, 0.063, 0.07);
    const stockWalnut = makeBox(0.060, 0.108, 0.30, 0x844a26, 0, -0.044, 0.27, 0.16);
    const buttPad = makeBox(0.062, 0.112, 0.028, 0x232020, 0, -0.068, 0.42, 0.16);
    const wristGrip = makeBox(0.048, 0.088, 0.11, 0x754120, 0, -0.048, 0.13, -0.45);
    const triggerGuard = makeBox(0.024, 0.036, 0.078, 0x3c434f, 0, -0.045, 0.03);

    group.add(
      pivot,
      receiverSteel,
      receiverEngrave,
      lever,
      stockWalnut,
      buttPad,
      wristGrip,
      triggerGuard
    );

    barrelPivot = pivot;
    topBreakLever = lever;
    muzzleZ = -0.61;
    muzzleY = 0.044;
    structuralPartCount = 14;
  } else if (weaponId === 'rifle') {
    const upperReceiver = makeBox(0.072, 0.058, 0.30, 0x353b45, 0, 0.028, 0.00);
    const lowerReceiver = makeBox(0.066, 0.044, 0.24, 0x2a2f38, 0, -0.020, 0.02);
    const picatinnyRail = makeBox(0.044, 0.018, 0.52, 0x7a8290, 0, 0.064, -0.11);
    const rearSightBlock = makeBox(0.042, 0.032, 0.034, 0x242830, 0, 0.086, 0.10);
    const frontSightBlock = makeBox(0.026, 0.036, 0.028, 0x242830, 0, 0.088, -0.35);
    const handguardBody = makeBox(0.066, 0.072, 0.26, 0x4a525f, 0, 0.016, -0.27);
    const coolingSlotsUpper = makeBox(0.071, 0.014, 0.20, 0x1d2128, 0, 0.028, -0.27);
    const coolingSlotsLower = makeBox(0.071, 0.014, 0.20, 0x1d2128, 0, 0.004, -0.27);
    const barrel = makeBox(0.028, 0.028, 0.17, 0x20242b, 0, 0.024, -0.48);
    const flashHider = makeBox(0.038, 0.038, 0.062, 0x171a20, 0, 0.024, -0.58);
    const mag762 = makeBox(0.042, 0.175, 0.082, 0x232730, 0, -0.112, -0.08, 0.08);
    const pistolGrip = makeBox(0.046, 0.118, 0.060, 0x21252c, 0, -0.088, 0.09, -0.26);
    const chargingHandle = makeBox(0.056, 0.018, 0.036, 0x626a78, 0, 0.048, 0.15);
    const adjStock = makeBox(0.058, 0.106, 0.23, 0x2e343d, 0, 0.002, 0.27);

    group.add(
      upperReceiver,
      lowerReceiver,
      picatinnyRail,
      rearSightBlock,
      frontSightBlock,
      handguardBody,
      coolingSlotsUpper,
      coolingSlotsLower,
      barrel,
      flashHider,
      mag762,
      pistolGrip,
      chargingHandle,
      adjStock
    );

    magazinePart = mag762;
    chargingPart = chargingHandle;
    muzzleZ = -0.62;
    muzzleY = 0.024;
    structuralPartCount = 14;
  } else {
    const boxReceiver = makeBox(0.066, 0.084, 0.26, 0x272b33, 0, 0.014, -0.02);
    const receiverRib = makeBox(0.070, 0.024, 0.21, 0x3f4652, 0, 0.014, -0.02);
    const topChargingKnob = makeBox(0.030, 0.028, 0.034, 0x687180, 0, 0.068, -0.03);
    const barrelNut = makeBox(0.044, 0.044, 0.036, 0x4d5563, 0, 0.018, -0.165);
    const shortBarrel = makeBox(0.026, 0.026, 0.105, 0x1a1d23, 0, 0.018, -0.23);
    const sightEarsFront = makeBox(0.040, 0.024, 0.022, 0x353b45, 0, 0.066, -0.13);
    const frontSightDot = makeBox(0.010, 0.012, 0.012, 0x67ceff, 0, 0.070, -0.13);
    const sightEarsRear = makeBox(0.040, 0.024, 0.022, 0x353b45, 0, 0.066, 0.09);
    const gripHousing = makeBox(0.048, 0.112, 0.064, 0x1e2128, 0, -0.072, -0.01, -0.06);
    const inGripMag = makeBox(0.032, 0.195, 0.042, 0x464f5e, 0, -0.145, -0.01, -0.06);
    const wireStockTop = makeBox(0.014, 0.014, 0.17, 0x7e8796, 0.020, 0.036, 0.19);
    const wireStockBot = makeBox(0.014, 0.014, 0.17, 0x7e8796, -0.020, -0.010, 0.19);
    const wireStockButt = makeBox(0.052, 0.078, 0.018, 0x565e6b, 0, 0.012, 0.275);

    group.add(
      boxReceiver,
      receiverRib,
      topChargingKnob,
      barrelNut,
      shortBarrel,
      sightEarsFront,
      frontSightDot,
      sightEarsRear,
      gripHousing,
      inGripMag,
      wireStockTop,
      wireStockBot,
      wireStockButt
    );

    magazinePart = inGripMag;
    chargingPart = topChargingKnob;
    muzzleZ = -0.295;
    muzzleY = 0.018;
    structuralPartCount = 13;
  }

  const muzzleFlash = makeMuzzleFlash(weaponId);
  muzzleFlash.position.set(0, muzzleY, muzzleZ - 0.04);
  group.add(muzzleFlash);

  return {
    group,
    muzzleLocal: new THREE.Vector3(0, muzzleY, muzzleZ),
    muzzleFlash,
    magazinePart,
    barrelPivot,
    topBreakLever,
    chargingPart,
    structuralPartCount,
  };
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) m.dispose();
      } else {
        obj.material.dispose();
      }
    }
  });
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * v0.3 Birinci Şahıs Silah + Taktik Bıçak + El Bombası Viewmodel Kontrolcüsü:
 * - Sağ tık 1.25x ADS konumlandırma & salınım sönümleme
 * - Beretta Superpoze kırma + eksik fişek sayısı kadar (1..4) kırmızı 12 cal pixel-art fişek yükleme
 * - Sarsılmaz MPT-76 & M11 UZI çok aşamalı şarjör + kurma kolu animasyonları
 * - Taktik Bıçak 340 ms çapraz savurma & El Bombası 250 ms fırlatma animasyonu
 * - Sıfır per-frame tahsis (GC baskısız)
 */
export class ViewmodelController {
  public readonly root = new THREE.Group();

  private readonly models: Record<WeaponId, WeaponBuildResult>;
  private readonly knifeModel: KnifeBuildResult;
  private readonly grenadeModel: GrenadeBuildResult;
  private readonly shotgunShell: ShotgunShellBuildResult;

  private readonly magBaseY: Record<WeaponId, number>;
  private readonly magBaseRotX: Record<WeaponId, number>;
  private readonly chargingBaseZ: Record<WeaponId, number>;

  private currentWeapon: WeaponId = 'rifle';
  private activeSlot: EquipmentSlot = 'primary';
  private adsBlend = 0;
  private recoilZ = 0;
  private recoilPitch = 0;
  private flashRemaining = 0;
  private bobPhase = 0;

  private reloadActive = false;
  private reloadProgress = 0;
  private reloadShellCount = 4;

  private meleeAnimRemSec = 0;
  private grenadeThrowAnimRemSec = 0;

  constructor(sharedShellTexture?: THREE.Texture) {
    this.root.name = 'viewmodel_root';
    this.models = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
    };
    this.knifeModel = buildKnifeMesh();
    this.grenadeModel = buildGrenadeMesh(false);
    this.shotgunShell = buildShotgunShellMesh(sharedShellTexture);
    this.shotgunShell.group.visible = false;

    // Kırmızı 12 cal fişek Beretta Superpoze'nin kırma namlu pivotuna bağlanır (sıfır GC)
    if (this.models.shotgun.barrelPivot) {
      this.models.shotgun.barrelPivot.add(this.shotgunShell.group);
    }

    this.magBaseY = {
      shotgun: this.models.shotgun.magazinePart?.position.y ?? 0,
      rifle: this.models.rifle.magazinePart?.position.y ?? 0,
      smg: this.models.smg.magazinePart?.position.y ?? 0,
    };
    this.magBaseRotX = {
      shotgun: this.models.shotgun.magazinePart?.rotation.x ?? 0,
      rifle: this.models.rifle.magazinePart?.rotation.x ?? 0,
      smg: this.models.smg.magazinePart?.rotation.x ?? 0,
    };
    this.chargingBaseZ = {
      shotgun: this.models.shotgun.chargingPart?.position.z ?? 0,
      rifle: this.models.rifle.chargingPart?.position.z ?? 0,
      smg: this.models.smg.chargingPart?.position.z ?? 0,
    };

    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      const m = this.models[id];
      m.group.scale.setScalar(VIEWMODEL_SCALE);
      m.group.visible = id === this.currentWeapon && this.activeSlot === 'primary';
      this.root.add(m.group);
    }

    this.knifeModel.group.scale.setScalar(VIEWMODEL_SCALE);
    this.knifeModel.group.visible = false;
    this.root.add(this.knifeModel.group);

    this.grenadeModel.group.scale.setScalar(VIEWMODEL_SCALE);
    this.grenadeModel.group.visible = false;
    this.root.add(this.grenadeModel.group);

    this.applyTransform(0, 0, false);
  }

  private resetAnimatedParts(weaponId: WeaponId): void {
    const m = this.models[weaponId];
    if (m.magazinePart) {
      m.magazinePart.position.y = this.magBaseY[weaponId];
      m.magazinePart.rotation.x = this.magBaseRotX[weaponId];
    }
    if (m.barrelPivot) m.barrelPivot.rotation.x = 0;
    if (m.topBreakLever) m.topBreakLever.rotation.y = 0;
    if (m.chargingPart) m.chargingPart.position.z = this.chargingBaseZ[weaponId];
    if (weaponId === 'shotgun') {
      this.shotgunShell.group.visible = false;
    }
  }

  private syncSlotVisibility(): void {
    const displaySlot: EquipmentSlot =
      this.grenadeThrowAnimRemSec > 0 ? 'grenade' : this.activeSlot;

    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      const show = displaySlot === 'primary' && id === this.currentWeapon;
      this.models[id].group.visible = show;
      if (!show) {
        this.models[id].muzzleFlash.visible = false;
      }
    }
    this.knifeModel.group.visible = displaySlot === 'knife';
    this.grenadeModel.group.visible = displaySlot === 'grenade';
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.currentWeapon === weaponId) return;
    this.models[this.currentWeapon].muzzleFlash.visible = false;
    this.resetAnimatedParts(this.currentWeapon);

    this.currentWeapon = weaponId;
    this.resetAnimatedParts(weaponId);
    this.recoilZ = 0;
    this.recoilPitch = 0;
    this.flashRemaining = 0;
    this.reloadActive = false;
    this.reloadProgress = 0;
    this.syncSlotVisibility();
  }

  public setActiveSlot(slot: EquipmentSlot): void {
    if (this.activeSlot === slot) return;
    if (this.activeSlot === 'primary') {
      this.resetAnimatedParts(this.currentWeapon);
      this.reloadActive = false;
      this.reloadProgress = 0;
    }
    this.activeSlot = slot;
    if (slot !== 'knife') {
      this.meleeAnimRemSec = 0;
    }
    this.syncSlotVisibility();
  }

  public getActiveSlot(): EquipmentSlot {
    return this.activeSlot;
  }

  public setAdsBlend(blend01: number): void {
    this.adsBlend = clamp01(blend01);
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public triggerFire(): void {
    const spec = WEAPON_VIEWMODEL_SPECS[this.currentWeapon];
    this.recoilZ = Math.min(spec.recoilZ * 1.45, this.recoilZ + spec.recoilZ);
    this.recoilPitch = Math.min(spec.recoilPitch * 1.45, this.recoilPitch + spec.recoilPitch);
    this.flashRemaining = spec.flashDuration;

    const flash = this.models[this.currentWeapon].muzzleFlash;
    flash.visible = true;
    flash.rotation.z = Math.random() * Math.PI * 2;
  }

  public triggerMelee(): void {
    this.meleeAnimRemSec = MELEE_ANIM_DURATION_SEC;
  }

  public triggerGrenadeThrow(): void {
    this.grenadeThrowAnimRemSec = GRENADE_THROW_DURATION_SEC;
    this.syncSlotVisibility();
  }

  public isShellVisible(): boolean {
    return this.shotgunShell.group.visible;
  }

  public setReloadShellCount(count: number): void {
    this.reloadShellCount = Math.max(1, Math.min(4, Math.round(count)));
  }

  public setReloadState(isReloading: boolean, progress01: number): void {
    this.reloadActive = isReloading && this.activeSlot === 'primary';
    this.reloadProgress = clamp01(progress01);
    if (!this.reloadActive) {
      this.shotgunShell.group.visible = false;
    }
  }

  public update(dt: number, moveSpeed: number, isGrounded: boolean, isCrouching: boolean): void {
    const spec = WEAPON_VIEWMODEL_SPECS[this.currentWeapon];

    // Geri tepme toparlanması
    const decay = Math.exp(-spec.recoverRate * dt);
    this.recoilZ *= decay;
    this.recoilPitch *= decay;

    // Namlu parlaması zamanlayıcısı
    if (this.flashRemaining > 0) {
      this.flashRemaining -= dt;
      if (this.flashRemaining <= 0) {
        this.models[this.currentWeapon].muzzleFlash.visible = false;
      }
    }

    // Bıçak savurma zamanlayıcısı (340 ms)
    if (this.meleeAnimRemSec > 0) {
      this.meleeAnimRemSec = Math.max(0, this.meleeAnimRemSec - dt);
    }

    // El bombası fırlatma zamanlayıcısı (250 ms)
    if (this.grenadeThrowAnimRemSec > 0) {
      this.grenadeThrowAnimRemSec = Math.max(0, this.grenadeThrowAnimRemSec - dt);
      if (this.grenadeThrowAnimRemSec <= 0) {
        this.syncSlotVisibility();
      }
    }

    // Yürüme / koşma viewmodel salınımı
    if (isGrounded && moveSpeed > 0.4) {
      const freq = moveSpeed > 6.5 ? 12.5 : isCrouching ? 6.5 : 9.2;
      this.bobPhase += dt * freq;
    }

    this.applyTransform(moveSpeed, isGrounded ? 1 : 0, isCrouching);
  }

  private applyTransform(
    moveSpeed: number,
    groundFactor: number,
    isCrouching: boolean
  ): void {
    const displaySlot: EquipmentSlot =
      this.grenadeThrowAnimRemSec > 0 ? 'grenade' : this.activeSlot;

    const bobScale =
      groundFactor * Math.min(1, moveSpeed / 6.0) * (isCrouching ? 0.45 : 1.0);

    if (displaySlot === 'knife') {
      this.applyKnifeTransform(bobScale);
      return;
    }

    if (displaySlot === 'grenade') {
      this.applyGrenadeTransform(bobScale);
      return;
    }

    this.applyPrimaryWeaponTransform(bobScale);
  }

  private applyKnifeTransform(bobScale: number): void {
    const grp = this.knifeModel.group;
    const bobX = Math.cos(this.bobPhase) * 0.009 * bobScale * VIEWMODEL_SCALE;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.010 * bobScale * VIEWMODEL_SCALE;

    let animX = 0;
    let animY = 0;
    let animZ = 0;
    let animRotX = 0;
    let animRotY = 0;
    let animRotZ = 0;

    if (this.meleeAnimRemSec > 0) {
      const p = 1 - this.meleeAnimRemSec / MELEE_ANIM_DURATION_SEC;
      if (p < 0.18) {
        // Sağ-yukarı geri çekiş
        const t = smoothstep01(p / 0.18);
        animX = 0.06 * VIEWMODEL_SCALE * t;
        animY = 0.05 * VIEWMODEL_SCALE * t;
        animRotY = -0.35 * t;
        animRotZ = -0.45 * t;
      } else if (p < 0.52) {
        // Sağ-üstten sol-alta sert çapraz kesim
        const t = smoothstep01((p - 0.18) / 0.34);
        animX = (0.06 - 0.26 * t) * VIEWMODEL_SCALE;
        animY = (0.05 - 0.15 * t) * VIEWMODEL_SCALE;
        animZ = -0.09 * VIEWMODEL_SCALE * Math.sin(t * Math.PI);
        animRotX = -0.55 * t;
        animRotY = -0.35 + 1.50 * t;
        animRotZ = -0.45 + 1.55 * t;
      } else {
        // Dinlenme konumuna akıcı dönüş
        const t = 1 - smoothstep01((p - 0.52) / 0.48);
        animX = -0.20 * VIEWMODEL_SCALE * t;
        animY = -0.10 * VIEWMODEL_SCALE * t;
        animRotX = -0.55 * t;
        animRotY = 1.15 * t;
        animRotZ = 1.10 * t;
      }
    }

    grp.position.set(
      KNIFE_REST_POS.x + bobX + animX,
      KNIFE_REST_POS.y - bobY + animY,
      KNIFE_REST_POS.z + animZ
    );
    grp.rotation.set(
      KNIFE_REST_ROT.x + animRotX,
      KNIFE_REST_ROT.y + animRotY,
      KNIFE_REST_ROT.z + animRotZ
    );
  }

  private applyGrenadeTransform(bobScale: number): void {
    const grp = this.grenadeModel.group;
    const bobX = Math.cos(this.bobPhase) * 0.008 * bobScale * VIEWMODEL_SCALE;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.009 * bobScale * VIEWMODEL_SCALE;

    let animY = 0;
    let animZ = 0;
    let animRotX = 0;

    if (this.grenadeThrowAnimRemSec > 0) {
      const p = 1 - this.grenadeThrowAnimRemSec / GRENADE_THROW_DURATION_SEC;
      if (p < 0.36) {
        // 0–90 ms geri çekiş
        const t = smoothstep01(p / 0.36);
        animZ = 0.08 * VIEWMODEL_SCALE * t;
        animY = 0.04 * VIEWMODEL_SCALE * t;
        animRotX = 0.25 * t;
      } else if (p < 0.84) {
        // 90–210 ms öne hızlı fırlatma
        const t = smoothstep01((p - 0.36) / 0.48);
        animZ = (0.08 - 0.24 * t) * VIEWMODEL_SCALE;
        animY = (0.04 + 0.04 * t) * VIEWMODEL_SCALE;
        animRotX = 0.25 - 0.90 * t;
      } else {
        // 210–250 ms serbest bırakış
        const t = smoothstep01((p - 0.84) / 0.16);
        animZ = (-0.16 - 0.04 * t) * VIEWMODEL_SCALE;
        animY = (0.08 - 0.10 * t) * VIEWMODEL_SCALE;
        animRotX = -0.65;
      }
    }

    grp.position.set(
      GRENADE_REST_POS.x + bobX,
      GRENADE_REST_POS.y - bobY + animY,
      GRENADE_REST_POS.z + animZ
    );
    grp.rotation.set(
      GRENADE_REST_ROT.x + animRotX,
      GRENADE_REST_ROT.y,
      GRENADE_REST_ROT.z
    );
  }

  private applyPrimaryWeaponTransform(bobScale: number): void {
    const id = this.currentWeapon;
    const spec = WEAPON_VIEWMODEL_SPECS[id];
    const model = this.models[id];
    const grp = model.group;

    // ADS sırasında salınım %70, görsel geri tepme pitch'i %22 sönümlenir
    const effectiveAds = this.reloadActive ? 0 : this.adsBlend;
    const bobDamp = 1 - 0.70 * effectiveAds;
    const bobX = Math.cos(this.bobPhase) * 0.008 * bobScale * bobDamp * VIEWMODEL_SCALE;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.009 * bobScale * bobDamp * VIEWMODEL_SCALE;

    const baseX = spec.restPos.x + (spec.adsPos.x - spec.restPos.x) * effectiveAds;
    const baseY = spec.restPos.y + (spec.adsPos.y - spec.restPos.y) * effectiveAds;
    const baseZ = spec.restPos.z + (spec.adsPos.z - spec.restPos.z) * effectiveAds;

    const adsRotX = spec.adsRot.x * effectiveAds;
    const adsRotY = spec.adsRot.y * effectiveAds;
    const adsRotZ = spec.adsRot.z * effectiveAds;

    let reloadX = 0;
    let reloadY = 0;
    let reloadZ = 0;
    let reloadPitch = 0;
    let reloadRoll = 0;
    let magOffsetY = 0;
    let magRotDeltaX = 0;
    let barrelBreakRotX = 0;
    let leverRotY = 0;
    let chargingOffsetZ = 0;

    this.shotgunShell.group.visible = false;

    if (this.reloadActive) {
      const p = this.reloadProgress;

      if (id === 'shotgun') {
        // Beretta Superpoze (DESIGN_SYSTEM.md §6.2 B):
        // 0.00–0.20: namlu öne/aşağı kırılır (-0.62 rad), mandal döner (-0.35 rad)
        // 0.20–0.80: reloadShellCount (1..4) adet kırmızı 12 cal fişek tek tek hazneye sürülür
        // 0.80–1.00: namlu tok biçimde yukarı kapanır ve kilitlenir
        let openFactor = 0;
        if (p < 0.20) {
          openFactor = smoothstep01(p / 0.20);
          leverRotY = -0.35 * smoothstep01(p / 0.12);
        } else if (p < 0.80) {
          openFactor = 1;
          leverRotY = -0.35 * (1 - smoothstep01((p - 0.20) / 0.14));

          const shellCount = this.reloadShellCount;
          const sliceSpan = 0.60 / shellCount;
          const rel = p - 0.20;
          const shellIdx = Math.min(shellCount - 1, Math.floor(rel / sliceSpan));
          const u = clamp01((rel - shellIdx * sliceSpan) / sliceSpan);

          const chamberY = shellIdx % 2 === 0 ? 0.034 : -0.006;

          if (u < 0.94) {
            this.shotgunShell.group.visible = true;
            if (u < 0.55) {
              // Parabolik yayla sağ-alttan hazne ağzına yaklaşma
              const t = smoothstep01(u / 0.55);
              const arcY = Math.sin(t * Math.PI) * 0.038;
              const sx = 0.11 * (1 - t);
              const sy = (chamberY - 0.09) * (1 - t) + chamberY * t + arcY;
              const sz = 0.12 * (1 - t) + 0.03 * t;
              this.shotgunShell.group.position.set(sx, sy, sz);
              this.shotgunShell.group.rotation.set(
                0.28 * (1 - t),
                -0.42 * (1 - t),
                0
              );
            } else {
              // Fişeğin kırık namlu ekseninde hazneye sürülmesi
              const t = smoothstep01((u - 0.55) / 0.33);
              const sz = 0.03 * (1 - t) - 0.09 * t;
              this.shotgunShell.group.position.set(0, chamberY, sz);
              this.shotgunShell.group.rotation.set(0, 0, 0);
            }
          }

          // Fişek oturma mikro-tepkisi (u ~ 0.84)
          if (u > 0.72) {
            const seatPulse = Math.exp(-Math.pow((u - 0.86) / 0.07, 2));
            reloadZ += seatPulse * 0.024 * VIEWMODEL_SCALE;
            reloadPitch -= seatPulse * 0.025;
          }
        } else {
          openFactor = 1 - smoothstep01((p - 0.80) / 0.20);
          // p ≈ 0.90 tok kilit darbesi
          const closePulse = Math.exp(-Math.pow((p - 0.90) / 0.045, 2));
          reloadPitch += closePulse * 0.09;
        }

        barrelBreakRotX = -0.62 * openFactor;
        reloadRoll = openFactor * 0.26;
        reloadPitch += openFactor * 0.10;
        reloadY = -openFactor * 0.03 * VIEWMODEL_SCALE;
      } else if (id === 'rifle') {
        // Sarsılmaz MPT-76 (1.8s): 0.00–0.16 yatış -> 0.16–0.42 çıkarma -> 0.42–0.72 oturtma -> 0.72–0.94 kurma kolu
        let tilt = 1;
        if (p < 0.16) tilt = smoothstep01(p / 0.16);
        else if (p > 0.94) tilt = 1 - smoothstep01((p - 0.94) / 0.06);

        reloadRoll = 0.18 * tilt;
        reloadPitch = 0.14 * tilt;
        reloadY = -0.04 * VIEWMODEL_SCALE * tilt;

        if (p >= 0.16 && p < 0.42) {
          const t = smoothstep01((p - 0.16) / 0.26);
          magOffsetY = -0.22 * t;
          magRotDeltaX = 0.18 * t;
        } else if (p >= 0.42 && p < 0.72) {
          const t = smoothstep01((p - 0.42) / 0.30);
          magOffsetY = -0.22 * (1 - t);
          magRotDeltaX = 0.18 * (1 - t);
        }

        // p ≈ 0.68 tok şarjör oturtma darbesi
        const seatPulse = Math.exp(-Math.pow((p - 0.68) / 0.03, 2));
        reloadY += seatPulse * 0.018 * VIEWMODEL_SCALE;

        // 0.74–0.84 kurma kolu çekiş, 0.84–0.90 yayla bırakma
        if (p >= 0.74 && p < 0.84) {
          chargingOffsetZ = 0.095 * smoothstep01((p - 0.74) / 0.10);
        } else if (p >= 0.84 && p < 0.91) {
          chargingOffsetZ = 0.095 * (1 - smoothstep01((p - 0.84) / 0.07));
        }
        const boltPulse = Math.exp(-Math.pow((p - 0.89) / 0.025, 2));
        reloadZ += boltPulse * 0.016 * VIEWMODEL_SCALE;
      } else {
        // M11 UZI (1.4s): 0.00–0.14 yan yatma -> 0.14–0.40 çıkarma -> 0.40–0.70 oturtma -> 0.70–0.92 üst sürgü
        let tilt = 1;
        if (p < 0.14) tilt = smoothstep01(p / 0.14);
        else if (p > 0.92) tilt = 1 - smoothstep01((p - 0.92) / 0.08);

        reloadRoll = 0.46 * tilt;
        reloadX = -0.035 * VIEWMODEL_SCALE * tilt;
        reloadY = -0.03 * VIEWMODEL_SCALE * tilt;

        if (p >= 0.14 && p < 0.40) {
          magOffsetY = -0.20 * smoothstep01((p - 0.14) / 0.26);
        } else if (p >= 0.40 && p < 0.70) {
          magOffsetY = -0.20 * (1 - smoothstep01((p - 0.40) / 0.30));
        }

        const seatPulse = Math.exp(-Math.pow((p - 0.66) / 0.03, 2));
        reloadY += seatPulse * 0.015 * VIEWMODEL_SCALE;

        if (p >= 0.72 && p < 0.82) {
          chargingOffsetZ = 0.090 * smoothstep01((p - 0.72) / 0.10);
        } else if (p >= 0.82 && p < 0.89) {
          chargingOffsetZ = 0.090 * (1 - smoothstep01((p - 0.82) / 0.07));
        }
        const boltPulse = Math.exp(-Math.pow((p - 0.87) / 0.025, 2));
        reloadZ += boltPulse * 0.014 * VIEWMODEL_SCALE;
      }
    }

    const effectiveRecoilPitch = this.recoilPitch * (1 - 0.22 * effectiveAds);

    grp.position.set(
      baseX + bobX + reloadX,
      baseY - bobY + reloadY,
      baseZ + this.recoilZ + reloadZ
    );
    grp.rotation.set(
      adsRotX + effectiveRecoilPitch + reloadPitch,
      adsRotY,
      adsRotZ + reloadRoll
    );

    if (model.magazinePart) {
      model.magazinePart.position.y = this.magBaseY[id] + magOffsetY;
      model.magazinePart.rotation.x = this.magBaseRotX[id] + magRotDeltaX;
    }
    if (model.barrelPivot) {
      model.barrelPivot.rotation.x = barrelBreakRotX;
    }
    if (model.topBreakLever) {
      model.topBreakLever.rotation.y = leverRotY;
    }
    if (model.chargingPart) {
      model.chargingPart.position.z = this.chargingBaseZ[id] + chargingOffsetZ;
    }
  }

  public getMuzzleWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    const model = this.models[this.currentWeapon];
    out.copy(model.muzzleLocal);
    model.group.localToWorld(out);
    return out;
  }

  public dispose(): void {
    disposeObjectTree(this.root);
    if (this.shotgunShell.ownedTexture) {
      this.shotgunShell.ownedTexture.dispose();
    }
  }
}
