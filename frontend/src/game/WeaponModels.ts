import * as THREE from 'three';
import {
  DEFAULT_OPERATOR_ID,
  GRENADE_CONFIG,
  WEAPONS,
  type EquipmentSlot,
  type FirearmId,
  type OperatorId,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { createShotgunShellTexture } from './TextureAtlas.ts';

export interface WeaponBuildResult {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  muzzleFlash: THREE.Group;
  magazinePart: THREE.Mesh | null;
  barrelPivot: THREE.Group | null;
  topBreakLever: THREE.Mesh | null;
  chargingPart: THREE.Mesh | null;
  slideGroup: THREE.Group | null;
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

export interface HealInjectorBuildResult {
  group: THREE.Group;
  plungerPart: THREE.Group;
  serumPart: THREE.Mesh;
  serumMaterial: THREE.MeshLambertMaterial;
  structuralPartCount: number;
}

const VIEWMODEL_SCALE = 0.26;
const MELEE_ANIM_DURATION_SEC = 0.34;
const GRENADE_THROW_DURATION_SEC = GRENADE_CONFIG.throwAnimMs / 1000;
const DRAW_DURATION_SEC = 0.18;
const DRAW_REDUCED_DURATION_SEC = 0.08;

const SWAY_RATE = 14.0;
const SWAY_MAX_OFFSET = 0.03 * VIEWMODEL_SCALE;
const SWAY_MAX_ROLL = 0.055;
const STRAFE_ROLL_MAX = 0.036;
const STRAFE_ROLL_RATE = 12.0;
const LANDING_DIP_MAX = 0.045 * VIEWMODEL_SCALE;
const LANDING_DIP_RECOVER_RATE = 13.0;
const AIR_RISE_MAX = 0.012 * VIEWMODEL_SCALE;
const PISTOL_SLIDE_KICK_Z = 0.042;
const PISTOL_SLIDE_RECOVER_RATE = 24.0;

interface WeaponRestSpec {
  restPos: THREE.Vector3;
  adsPos: THREE.Vector3;
  adsRot: THREE.Euler;
  recoilZ: number;
  recoilPitch: number;
  recoverRate: number;
  flashDuration: number;
}

/**
 * DESIGN_SYSTEM.md §6.2 silah bazlı 1P duruş, ADS hizalama ve geri tepme değerleri.
 */
const WEAPON_VIEWMODEL_SPECS: Record<FirearmId, WeaponRestSpec> = {
  shotgun: {
    restPos: new THREE.Vector3(0.26, -0.24, -0.46).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.135, -0.208, -0.42).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.012, 0.02, 0),
    recoilZ: 0.105 * VIEWMODEL_SCALE,
    recoilPitch: 0.155,
    recoverRate: 9.5,
    flashDuration: 0.055,
  },
  pistol: {
    restPos: new THREE.Vector3(0.21, -0.21, -0.37).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.082, -0.168, -0.33).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.01, 0.024, 0),
    recoilZ: 0.048 * VIEWMODEL_SCALE,
    recoilPitch: 0.088,
    recoverRate: 17.5,
    flashDuration: 0.035,
  },
  smg: {
    restPos: new THREE.Vector3(0.22, -0.21, -0.38).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.09, -0.178, -0.345).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.012, 0.022, 0),
    recoilZ: 0.026 * VIEWMODEL_SCALE,
    recoilPitch: 0.034,
    recoverRate: 22.0,
    flashDuration: 0.03,
  },
  rifle: {
    restPos: new THREE.Vector3(0.24, -0.22, -0.44).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.086, -0.184, -0.39).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.01, 0.02, 0),
    recoilZ: 0.042 * VIEWMODEL_SCALE,
    recoilPitch: 0.052,
    recoverRate: 16.5,
    flashDuration: 0.04,
  },
  sniper: {
    restPos: new THREE.Vector3(0.27, -0.25, -0.5).multiplyScalar(VIEWMODEL_SCALE),
    adsPos: new THREE.Vector3(0.0, -0.14, -0.36).multiplyScalar(VIEWMODEL_SCALE),
    adsRot: new THREE.Euler(0.008, 0.015, 0),
    recoilZ: 0.145 * VIEWMODEL_SCALE,
    recoilPitch: 0.21,
    recoverRate: 6.5,
    flashDuration: 0.075,
  },
};

const ALL_FIREARM_IDS: readonly FirearmId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
] as const;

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

function makeMuzzleFlash(weaponId: FirearmId): THREE.Group {
  const flash = new THREE.Group();
  flash.visible = false;

  if (weaponId === 'sniper') {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    const barH = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.065, 0.055),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    const barV = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.26, 0.055),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    flash.add(core, barH, barV);
  } else if (weaponId === 'shotgun') {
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
  } else if (weaponId === 'pistol') {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.065),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.032, 0.032),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.13, 0.032),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    flash.add(core, crossH, crossV);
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
  const primer = makeBox(0.01, 0.01, 0.004, 0xc29732, 0, 0, 0.049);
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

  const bladeMain = makeBox(0.01, 0.036, 0.19, 0xc9d3df, 0, 0.012, -0.14);
  const bladeEdge = makeBox(0.008, 0.009, 0.185, 0xf4f8fc, 0, -0.008, -0.14);
  const bladeSpine = makeBox(0.012, 0.011, 0.15, 0x647082, 0, 0.032, -0.12);
  const bladeTip = makeBox(0.009, 0.022, 0.038, 0xe2eaf3, 0, 0.016, -0.248);
  const fullerGroove = makeBox(0.012, 0.007, 0.11, 0x475161, 0, 0.018, -0.11);
  const crossGuard = makeBox(0.044, 0.056, 0.018, 0x2b303a, 0, 0.006, -0.038);
  const handleGrip = makeBox(0.026, 0.032, 0.12, 0x22252c, 0, 0.002, 0.032);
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
  const hazardBand = makeBox(0.1, 0.014, 0.1, 0xfbbf24, 0, 0, 0);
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
 * v0.7 1P Pixel-Art Can Yenileme İğnesi 3D Modeli (DESIGN_SYSTEM.md §6.6, 10 yapısal kutu):
 * Eksen: +Y piston başlığı -> -Y gümüş iğne ucu.
 */
export function buildHealInjectorMesh(): HealInjectorBuildResult {
  const group = new THREE.Group();
  group.name = 'equipment_heal_injector';

  const needleTip = makeBox(0.007, 0.044, 0.007, 0xe2e8f0, 0, -0.098, 0);
  const needleCollar = makeBox(0.022, 0.018, 0.022, 0x4a5260, 0, -0.068, 0);
  const lowerCap = makeBox(0.036, 0.016, 0.036, 0x2b303a, 0, -0.052, 0);

  const medStripeWhite = makeBox(0.038, 0.014, 0.038, 0xfaf7f5, 0, -0.038, 0);
  const medStripeRed = makeBox(0.04, 0.008, 0.014, 0xda463e, 0, 0, 0.014);
  medStripeWhite.add(medStripeRed);

  const chassisFront = makeBox(0.04, 0.092, 0.012, 0x2b303a, 0, 0.012, 0.014);
  const chassisBack = makeBox(0.04, 0.092, 0.012, 0x2b303a, 0, 0.012, -0.014);

  const serumMaterial = new THREE.MeshLambertMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 0.45,
  });
  const serumPart = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.084, 0.028),
    serumMaterial
  );
  serumPart.position.set(0, 0.012, 0);

  const fingerFlange = makeBox(0.064, 0.012, 0.034, 0x4a5260, 0, 0.062, 0);

  const plungerPart = new THREE.Group();
  plungerPart.name = 'heal_injector_plunger';
  const plungerRod = makeBox(0.014, 0.072, 0.014, 0x94a3b8, 0, 0.096, 0);
  const plungerCap = makeBox(0.042, 0.014, 0.042, 0xda463e, 0, 0.132, 0);
  plungerPart.add(plungerRod, plungerCap);

  group.add(
    needleTip,
    needleCollar,
    lowerCap,
    medStripeWhite,
    chassisFront,
    chassisBack,
    serumPart,
    fingerFlange,
    plungerPart
  );

  return {
    group,
    plungerPart,
    serumPart,
    serumMaterial,
    structuralPartCount: 10,
  };
}

/**
 * 4 ateşli silah için DESIGN_SYSTEM.md §6 ölçülerine göre 1P/3P 3D pixel-art blok modelleri
 * (namlu yönü -Z, 60+ FPS korunur):
 * - Beretta DT11 (14 kutu)
 * - Sarsılmaz MPT-76 (14 kutu)
 * - Kwc M11 Uzi (13 kutu)
 * - Tisaş M1911 (11 yapısal parça + hareketli sürgü & çıkarılabilir 7'lik şarjör)
 */
export function buildWeaponMesh(weaponId: FirearmId): WeaponBuildResult {
  const group = new THREE.Group();
  group.name = `weapon_${weaponId}`;

  let muzzleZ = -0.5;
  let muzzleY = 0.03;
  let magazinePart: THREE.Mesh | null = null;
  let barrelPivot: THREE.Group | null = null;
  let topBreakLever: THREE.Mesh | null = null;
  let chargingPart: THREE.Mesh | null = null;
  let slideGroup: THREE.Group | null = null;
  let structuralPartCount = 0;

  if (weaponId === 'pistol') {
    // Tisaş M1911 (DESIGN_SYSTEM.md §6.1, 11 yapısal blok)
    const slide = new THREE.Group();
    slide.name = 'm1911_slide_group';

    const slideMain = makeBox(0.036, 0.044, 0.255, 0x252a33, 0, 0.036, -0.015);
    const slideTop = makeBox(0.03, 0.008, 0.245, 0x3e4654, 0, 0.06, -0.015);
    const ejectPort = makeBox(0.038, 0.018, 0.056, 0x6e7785, 0, 0.042, -0.02);
    const frontSight = makeBox(0.008, 0.012, 0.012, 0xfbbf24, 0, 0.066, -0.132);
    const rearSight = makeBox(0.026, 0.011, 0.012, 0x1f242c, 0, 0.065, 0.102);
    slide.add(slideMain, slideTop, ejectPort, frontSight, rearSight);

    const barrelTip = makeBox(0.022, 0.022, 0.036, 0x8c96a6, 0, 0.038, -0.152);
    const frameLower = makeBox(0.034, 0.028, 0.22, 0x353c48, 0, 0.004, -0.008);
    const hammer = makeBox(0.014, 0.024, 0.024, 0x757f8f, 0, 0.032, 0.122);
    const triggerGuard = makeBox(0.02, 0.032, 0.058, 0x2b303a, 0, -0.024, 0.004);
    const triggerBlade = makeBox(0.01, 0.02, 0.014, 0xb6c0cc, 0, 0.003, 0.012);
    triggerGuard.add(triggerBlade);

    const gripFrame = makeBox(0.032, 0.118, 0.056, 0x242830, 0, -0.058, 0.072, -0.22);
    const walnutPanels = makeBox(0.038, 0.094, 0.046, 0x8c4e28, 0, -0.056, 0.072, -0.22);
    const walnutGrain = makeBox(0.04, 0.056, 0.018, 0x5e3218, 0, 0, 0);
    walnutPanels.add(walnutGrain);

    const mag7 = makeBox(0.024, 0.106, 0.044, 0x4b5463, 0, -0.068, 0.074, -0.22);
    const magBase = makeBox(0.028, 0.014, 0.05, 0x1b1f26, 0, -0.055, 0);
    mag7.add(magBase);

    group.add(
      slide,
      barrelTip,
      frameLower,
      hammer,
      triggerGuard,
      gripFrame,
      walnutPanels,
      mag7
    );

    slideGroup = slide;
    magazinePart = mag7;
    muzzleZ = -0.175;
    muzzleY = 0.038;
    structuralPartCount = 11;
  } else if (weaponId === 'shotgun') {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.01, -0.08);

    const upperBarrel = makeBox(0.036, 0.036, 0.52, 0x262b33, 0, 0.034, -0.26);
    const lowerBarrel = makeBox(0.036, 0.036, 0.5, 0x2f3540, 0, -0.006, -0.25);
    const barrelRib = makeBox(0.02, 0.012, 0.49, 0x474f5e, 0, 0.056, -0.25);
    const interBarrelSpacer = makeBox(0.028, 0.01, 0.44, 0x1b1f26, 0, 0.014, -0.23);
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
    const stockWalnut = makeBox(0.06, 0.108, 0.3, 0x844a26, 0, -0.044, 0.27, 0.16);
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
    const upperReceiver = makeBox(0.072, 0.058, 0.3, 0x353b45, 0, 0.028, 0.0);
    const lowerReceiver = makeBox(0.066, 0.044, 0.24, 0x2a2f38, 0, -0.02, 0.02);
    const picatinnyRail = makeBox(0.044, 0.018, 0.52, 0x7a8290, 0, 0.064, -0.11);
    const rearSightBlock = makeBox(0.042, 0.032, 0.034, 0x242830, 0, 0.086, 0.1);
    const frontSightBlock = makeBox(0.026, 0.036, 0.028, 0x242830, 0, 0.088, -0.35);
    const handguardBody = makeBox(0.066, 0.072, 0.26, 0x4a525f, 0, 0.016, -0.27);
    const coolingSlotsUpper = makeBox(0.071, 0.014, 0.2, 0x1d2128, 0, 0.028, -0.27);
    const coolingSlotsLower = makeBox(0.071, 0.014, 0.2, 0x1d2128, 0, 0.004, -0.27);
    const barrel = makeBox(0.028, 0.028, 0.17, 0x20242b, 0, 0.024, -0.48);
    const flashHider = makeBox(0.038, 0.038, 0.062, 0x171a20, 0, 0.024, -0.58);
    const mag762 = makeBox(0.042, 0.175, 0.082, 0x232730, 0, -0.112, -0.08, 0.08);
    const pistolGrip = makeBox(0.046, 0.118, 0.06, 0x21252c, 0, -0.088, 0.09, -0.26);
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
  } else if (weaponId === 'sniper') {
    // v1.3.0 Barrett M82 (DESIGN_SYSTEM.md §6.1.1, 12 yapısal blok, namlu -Z)
    const muzzleBrake = makeBox(0.072, 0.056, 0.115, 0x2b313c, 0, 0.044, -0.785);
    const brakeVent = makeBox(0.076, 0.028, 0.042, 0x12151b, 0, 0, -0.01);
    muzzleBrake.add(brakeVent);

    const barrelMain = makeBox(0.032, 0.032, 0.44, 0x252a33, 0, 0.044, -0.51);
    const handguard = makeBox(0.054, 0.052, 0.21, 0x333a47, 0, 0.038, -0.265);
    const bipod = makeBox(0.058, 0.024, 0.195, 0x1b2028, 0, 0.002, -0.34);
    const receiverMain = makeBox(0.064, 0.088, 0.41, 0x2c323d, 0, 0.034, 0.025);
    const topRail = makeBox(0.03, 0.012, 0.38, 0x4e5869, 0, 0.082, -0.01);

    const scopeGroup = new THREE.Group();
    scopeGroup.name = 'barrett_scope_group';
    const scopeMountFront = makeBox(0.024, 0.036, 0.026, 0x1c2028, 0, 0.098, -0.09);
    const scopeMountRear = makeBox(0.024, 0.036, 0.026, 0x1c2028, 0, 0.098, 0.06);
    const scopeTube = makeBox(0.036, 0.036, 0.32, 0x1f242d, 0, 0.124, -0.02);
    const scopeObj = makeBox(0.052, 0.052, 0.068, 0x2d3542, 0, 0.124, -0.195);
    const scopeObjLens = makeBox(0.042, 0.042, 0.008, 0x38bdf8, 0, 0.124, -0.23);
    const scopeOcular = makeBox(0.044, 0.044, 0.052, 0x2d3542, 0, 0.124, 0.15);
    const scopeOcularLens = makeBox(0.034, 0.034, 0.008, 0x38bdf8, 0, 0.124, 0.177);
    scopeGroup.add(
      scopeMountFront,
      scopeMountRear,
      scopeTube,
      scopeObj,
      scopeObjLens,
      scopeOcular,
      scopeOcularLens
    );

    const boltHandle = makeBox(0.046, 0.018, 0.034, 0x8c96a6, 0.042, 0.048, 0.085);
    const mag5 = makeBox(0.046, 0.145, 0.128, 0x1d222b, 0, -0.072, -0.055);
    const magBase = makeBox(0.05, 0.016, 0.134, 0x4e5869, 0, -0.072, 0);
    mag5.add(magBase);

    const pistolGrip = makeBox(0.036, 0.118, 0.052, 0x1a1e26, 0, -0.056, 0.125, -0.2);
    const triggerGuard = makeBox(0.026, 0.036, 0.074, 0x2f3642, 0, -0.026, 0.068);
    const stockMain = makeBox(0.056, 0.098, 0.245, 0x252a33, 0, 0.026, 0.34);
    const stockPad = makeBox(0.06, 0.11, 0.024, 0x14171d, 0, 0.024, 0.468);
    const cheekRest = makeBox(0.048, 0.018, 0.115, 0x4a5363, 0, 0.08, 0.31);

    group.add(
      muzzleBrake,
      barrelMain,
      handguard,
      bipod,
      receiverMain,
      topRail,
      scopeGroup,
      boltHandle,
      mag5,
      pistolGrip,
      triggerGuard,
      stockMain,
      stockPad,
      cheekRest
    );

    magazinePart = mag5;
    chargingPart = boltHandle;
    muzzleZ = -0.855;
    muzzleY = 0.044;
    structuralPartCount = 12;
  } else {
    const boxReceiver = makeBox(0.066, 0.084, 0.26, 0x272b33, 0, 0.014, -0.02);
    const receiverRib = makeBox(0.07, 0.024, 0.21, 0x3f4652, 0, 0.014, -0.02);
    const topChargingKnob = makeBox(0.03, 0.028, 0.034, 0x687180, 0, 0.068, -0.03);
    const barrelNut = makeBox(0.044, 0.044, 0.036, 0x4d5563, 0, 0.018, -0.165);
    const shortBarrel = makeBox(0.026, 0.026, 0.105, 0x1a1d23, 0, 0.018, -0.23);
    const sightEarsFront = makeBox(0.04, 0.024, 0.022, 0x353b45, 0, 0.066, -0.13);
    const frontSightDot = makeBox(0.01, 0.012, 0.012, 0x67ceff, 0, 0.07, -0.13);
    const sightEarsRear = makeBox(0.04, 0.024, 0.022, 0x353b45, 0, 0.066, 0.09);
    const gripHousing = makeBox(0.048, 0.112, 0.064, 0x1e2128, 0, -0.072, -0.01, -0.06);
    const inGripMag = makeBox(0.032, 0.195, 0.042, 0x464f5e, 0, -0.145, -0.01, -0.06);
    const wireStockTop = makeBox(0.014, 0.014, 0.17, 0x7e8796, 0.02, 0.036, 0.19);
    const wireStockBot = makeBox(0.014, 0.014, 0.17, 0x7e8796, -0.02, -0.01, 0.19);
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
    slideGroup,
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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * v0.4 Birinci Şahıs Silah + Tisaş M1911 + Taktik Bıçak + El Bombası Viewmodel Kontrolcüsü:
 * - Silah bazlı ADS konumlandırma & salınım sönümleme
 * - TurboDuty 1P kinematiği: yaylı mouse sway (±0.030m, ±0.055 rad, ADS %70 sönüm),
 *   strafe roll (±0.036 rad), figure-8 yürüme/koşma bob, zıplama yükselmesi & iniş landingDip,
 *   180 ms aşağıdan yukarı silah çekiş (draw) animasyonu, prefers-reduced-motion uyumu
 * - Tisaş M1911 1.35 sn şarjör + sürgü geri tepmesi, Beretta kırmızı 12 cal fişek, MPT-76 & UZI
 * - 1P ölümde 0.22 sn silah düşüşü desteği
 * - Sıfır per-frame tahsis (GC baskısız)
 */
export class ViewmodelController {
  public readonly root = new THREE.Group();

  private readonly models: Record<FirearmId, WeaponBuildResult>;
  private readonly knifeModel: KnifeBuildResult;
  private readonly grenadeModel: GrenadeBuildResult;
  private readonly shotgunShell: ShotgunShellBuildResult;
  private readonly healInjector: HealInjectorBuildResult;

  // v1.3.0 1P el/kol görünümü (seçili operatöre ve takıma göre güncellenir)
  private readonly fpArmsGroup = new THREE.Group();
  private readonly fpLeftSleeveMat = new THREE.MeshLambertMaterial({ color: 0x2a313d });
  private readonly fpRightSleeveMat = new THREE.MeshLambertMaterial({ color: 0x2a313d });
  private readonly fpWristMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  private readonly fpGloveMat = new THREE.MeshLambertMaterial({ color: 0x171a21 });
  private readonly fpFingerMat = new THREE.MeshLambertMaterial({ color: 0x171a21 });
  private readonly fpAccentMat = new THREE.MeshLambertMaterial({ color: 0xda463e });
  private operatorId: OperatorId = DEFAULT_OPERATOR_ID;
  private team: TeamId = 'red';
  private scopeHidden = false;
  private sniperBoltCycleElapsed = 99;

  private readonly magBaseY: Record<FirearmId, number>;
  private readonly magBaseZ: Record<FirearmId, number>;
  private readonly magBaseRotX: Record<FirearmId, number>;
  private readonly chargingBaseZ: Record<FirearmId, number>;
  private readonly slideBaseZ: Record<FirearmId, number>;

  private currentWeapon: WeaponId = 'rifle';
  private activeSlot: EquipmentSlot = 'primary';
  private adsBlend = 0;
  private recoilZ = 0;
  private recoilPitch = 0;
  private pistolSlideKickZ = 0;
  private flashRemaining = 0;
  private bobPhase = 0;

  // TurboDuty 1P kinematiği
  private reducedMotion = false;
  private swayTargetX = 0;
  private swayTargetY = 0;
  private swayTargetRoll = 0;
  private swayX = 0;
  private swayY = 0;
  private swayRoll = 0;
  private strafeRoll = 0;
  private airRiseY = 0;
  private landingDipY = 0;
  private wasGrounded = true;
  private airPeakFallSpeed = 0;
  private drawElapsedSec = DRAW_DURATION_SEC;
  private drawTotalSec = DRAW_DURATION_SEC;

  // 1P ölümde silah düşüşü
  private deathDropY = 0;
  private deathDropPitch = 0;
  private deathDropVisible = true;

  private reloadActive = false;
  private reloadProgress = 0;
  private reloadShellCount: number = WEAPONS.shotgun.magazineSize;

  private meleeAnimRemSec = 0;
  private grenadeThrowAnimRemSec = 0;
  private healAnimActive = false;
  private healAnimProgress = 0;

  constructor(sharedShellTexture?: THREE.Texture) {
    this.root.name = 'viewmodel_root';
    this.models = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
      sniper: buildWeaponMesh('sniper'),
      pistol: buildWeaponMesh('pistol'),
    };
    this.knifeModel = buildKnifeMesh();
    this.grenadeModel = buildGrenadeMesh(false);
    this.shotgunShell = buildShotgunShellMesh(sharedShellTexture);
    this.shotgunShell.group.visible = false;
    this.healInjector = buildHealInjectorMesh();
    this.healInjector.group.scale.setScalar(VIEWMODEL_SCALE);
    this.healInjector.group.visible = false;

    if (this.models.shotgun.barrelPivot) {
      this.models.shotgun.barrelPivot.add(this.shotgunShell.group);
    }

    this.magBaseY = {
      shotgun: this.models.shotgun.magazinePart?.position.y ?? 0,
      rifle: this.models.rifle.magazinePart?.position.y ?? 0,
      smg: this.models.smg.magazinePart?.position.y ?? 0,
      sniper: this.models.sniper.magazinePart?.position.y ?? 0,
      pistol: this.models.pistol.magazinePart?.position.y ?? 0,
    };
    this.magBaseZ = {
      shotgun: this.models.shotgun.magazinePart?.position.z ?? 0,
      rifle: this.models.rifle.magazinePart?.position.z ?? 0,
      smg: this.models.smg.magazinePart?.position.z ?? 0,
      sniper: this.models.sniper.magazinePart?.position.z ?? 0,
      pistol: this.models.pistol.magazinePart?.position.z ?? 0,
    };
    this.magBaseRotX = {
      shotgun: this.models.shotgun.magazinePart?.rotation.x ?? 0,
      rifle: this.models.rifle.magazinePart?.rotation.x ?? 0,
      smg: this.models.smg.magazinePart?.rotation.x ?? 0,
      sniper: this.models.sniper.magazinePart?.rotation.x ?? 0,
      pistol: this.models.pistol.magazinePart?.rotation.x ?? 0,
    };
    this.chargingBaseZ = {
      shotgun: this.models.shotgun.chargingPart?.position.z ?? 0,
      rifle: this.models.rifle.chargingPart?.position.z ?? 0,
      smg: this.models.smg.chargingPart?.position.z ?? 0,
      sniper: this.models.sniper.chargingPart?.position.z ?? 0,
      pistol: this.models.pistol.chargingPart?.position.z ?? 0,
    };
    this.slideBaseZ = {
      shotgun: this.models.shotgun.slideGroup?.position.z ?? 0,
      rifle: this.models.rifle.slideGroup?.position.z ?? 0,
      smg: this.models.smg.slideGroup?.position.z ?? 0,
      sniper: this.models.sniper.slideGroup?.position.z ?? 0,
      pistol: this.models.pistol.slideGroup?.position.z ?? 0,
    };

    for (const id of ALL_FIREARM_IDS) {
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

    this.root.add(this.healInjector.group);

    // v1.3.0 1P el/kol grubu (sağ tutuş eli + sol destek önkolu, operatöre göre renklenir)
    this.buildFirstPersonArms();
    this.setOperatorAppearance(this.operatorId, this.team);
    this.root.add(this.fpArmsGroup);

    this.applyTransform(0, 0, false, false);
  }

  private buildFirstPersonArms(): void {
    this.fpArmsGroup.name = 'fp_operator_arms';
    this.fpArmsGroup.scale.setScalar(VIEWMODEL_SCALE);

    const rightForearm = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.1, 0.32),
      this.fpRightSleeveMat
    );
    rightForearm.position.set(0.055, -0.145, 0.27);
    rightForearm.rotation.set(0.18, -0.16, 0.08);

    const rightWrist = new THREE.Mesh(
      new THREE.BoxGeometry(0.118, 0.106, 0.055),
      this.fpWristMat
    );
    rightWrist.position.set(0.032, -0.115, 0.13);
    rightWrist.rotation.set(0.15, -0.12, 0.08);

    const rightStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.122, 0.108, 0.035),
      this.fpAccentMat
    );
    rightStripe.position.set(0.048, -0.135, 0.21);
    rightStripe.rotation.set(0.18, -0.16, 0.08);

    const rightHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.085, 0.1),
      this.fpGloveMat
    );
    rightHand.position.set(0.015, -0.095, 0.075);

    const rightFingers = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.045, 0.055),
      this.fpFingerMat
    );
    rightFingers.position.set(0.005, -0.095, 0.028);

    const leftForearm = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.095, 0.34),
      this.fpLeftSleeveMat
    );
    leftForearm.position.set(-0.22, -0.175, 0.04);
    leftForearm.rotation.set(0.24, 0.56, -0.22);

    const leftWrist = new THREE.Mesh(
      new THREE.BoxGeometry(0.112, 0.1, 0.05),
      this.fpWristMat
    );
    leftWrist.position.set(-0.11, -0.115, -0.1);
    leftWrist.rotation.set(0.22, 0.5, -0.18);

    const leftHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.074, 0.096),
      this.fpGloveMat
    );
    leftHand.position.set(-0.04, -0.078, -0.175);

    const leftFingers = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.04, 0.056),
      this.fpFingerMat
    );
    leftFingers.position.set(-0.015, -0.072, -0.215);

    this.fpArmsGroup.add(
      rightForearm,
      rightWrist,
      rightStripe,
      rightHand,
      rightFingers,
      leftForearm,
      leftWrist,
      leftHand,
      leftFingers
    );
  }

  /**
   * v1.3.0 1P el ve kol görünümünü seçili operatöre ve takım rengine uyarlar (DESIGN_SYSTEM.md §5.3 B).
   */
  public setOperatorAppearance(operatorId: OperatorId, team: TeamId): void {
    this.operatorId = operatorId;
    this.team = team;
    const isBlue = team === 'blue';
    const accentHex = isBlue ? 0x3b82f6 : 0xda463e;
    const camoHex = isBlue ? 0x2f4146 : 0x2b323f;
    const skinHex = 0xe3a373;

    this.fpAccentMat.color.setHex(accentHex);

    if (operatorId === 'kurt') {
      this.fpLeftSleeveMat.color.setHex(skinHex);
      this.fpRightSleeveMat.color.setHex(skinHex);
      this.fpWristMat.color.setHex(accentHex);
      this.fpGloveMat.color.setHex(0x1d2129);
      this.fpFingerMat.color.setHex(skinHex);
    } else if (operatorId === 'tilki') {
      this.fpLeftSleeveMat.color.setHex(skinHex);
      this.fpRightSleeveMat.color.setHex(camoHex);
      this.fpWristMat.color.setHex(0x1f242d);
      this.fpGloveMat.color.setHex(0x282f3a);
      this.fpFingerMat.color.setHex(skinHex);
    } else if (operatorId === 'sahin') {
      this.fpLeftSleeveMat.color.setHex(camoHex);
      this.fpRightSleeveMat.color.setHex(camoHex);
      this.fpWristMat.color.setHex(0x475569);
      this.fpGloveMat.color.setHex(0x14171e);
      this.fpFingerMat.color.setHex(0x262c38);
    } else {
      this.fpLeftSleeveMat.color.setHex(camoHex);
      this.fpRightSleeveMat.color.setHex(camoHex);
      this.fpWristMat.color.setHex(0x3b4454);
      this.fpGloveMat.color.setHex(0x15181f);
      this.fpFingerMat.color.setHex(0x15181f);
    }
  }

  public setScopeHidden(hidden: boolean): void {
    if (this.scopeHidden === hidden) return;
    this.scopeHidden = hidden;
    this.syncSlotVisibility();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  private getActiveFirearmId(): FirearmId {
    return this.activeSlot === 'pistol' ? 'pistol' : this.currentWeapon;
  }

  private resetAnimatedParts(firearmId: FirearmId): void {
    const m = this.models[firearmId];
    if (m.magazinePart) {
      m.magazinePart.position.y = this.magBaseY[firearmId];
      m.magazinePart.position.z = this.magBaseZ[firearmId];
      m.magazinePart.rotation.x = this.magBaseRotX[firearmId];
    }
    if (m.barrelPivot) m.barrelPivot.rotation.x = 0;
    if (m.topBreakLever) m.topBreakLever.rotation.y = 0;
    if (m.chargingPart) m.chargingPart.position.z = this.chargingBaseZ[firearmId];
    if (m.slideGroup) m.slideGroup.position.z = this.slideBaseZ[firearmId];
    if (firearmId === 'shotgun') {
      this.shotgunShell.group.visible = false;
    }
  }

  private syncSlotVisibility(): void {
    const displaySlot: EquipmentSlot =
      this.grenadeThrowAnimRemSec > 0 ? 'grenade' : this.activeSlot;
    const canShow = this.deathDropVisible && !this.scopeHidden;

    for (const id of ALL_FIREARM_IDS) {
      const show =
        canShow &&
        ((displaySlot === 'primary' && id === this.currentWeapon) ||
          (displaySlot === 'pistol' && id === 'pistol'));
      this.models[id].group.visible = show;
      if (!show) {
        this.models[id].muzzleFlash.visible = false;
      }
    }
    this.knifeModel.group.visible = canShow && displaySlot === 'knife';
    this.grenadeModel.group.visible = canShow && displaySlot === 'grenade';
    this.fpArmsGroup.visible = canShow && !this.healAnimActive;
    if (!canShow) {
      this.healInjector.group.visible = false;
    }
  }

  public triggerDraw(): void {
    this.drawTotalSec = this.reducedMotion ? DRAW_REDUCED_DURATION_SEC : DRAW_DURATION_SEC;
    this.drawElapsedSec = 0;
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
    if (this.activeSlot === 'primary') {
      this.triggerDraw();
    }
    this.syncSlotVisibility();
  }

  public setActiveSlot(slot: EquipmentSlot): void {
    if (this.activeSlot === slot) return;
    if (this.activeSlot === 'primary' || this.activeSlot === 'pistol') {
      this.resetAnimatedParts(this.getActiveFirearmId());
      this.models[this.getActiveFirearmId()].muzzleFlash.visible = false;
      this.reloadActive = false;
      this.reloadProgress = 0;
    }
    this.activeSlot = slot;
    this.recoilZ = 0;
    this.recoilPitch = 0;
    this.pistolSlideKickZ = 0;
    this.flashRemaining = 0;
    if (slot !== 'knife') {
      this.meleeAnimRemSec = 0;
    }
    this.triggerDraw();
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

  public setDeathFallDrop(dropYUnscaled: number, dropPitch: number, visible: boolean): void {
    this.deathDropY = dropYUnscaled * VIEWMODEL_SCALE;
    this.deathDropPitch = dropPitch;
    if (this.deathDropVisible !== visible) {
      this.deathDropVisible = visible;
      this.syncSlotVisibility();
    }
  }

  /**
   * Fare veya dokunmatik dönüş hareketinden 1P yaylı salınım (Mouse Sway) hedefini besler.
   */
  public pushLookDelta(dxPx: number, dyPx: number): void {
    if (!Number.isFinite(dxPx) || !Number.isFinite(dyPx)) return;
    const clampedDx = clamp(dxPx, -80, 80);
    const clampedDy = clamp(dyPx, -80, 80);
    this.swayTargetX = clamp(
      this.swayTargetX - clampedDx * 0.00055 * VIEWMODEL_SCALE,
      -SWAY_MAX_OFFSET,
      SWAY_MAX_OFFSET
    );
    this.swayTargetY = clamp(
      this.swayTargetY + clampedDy * 0.00045 * VIEWMODEL_SCALE,
      -SWAY_MAX_OFFSET,
      SWAY_MAX_OFFSET
    );
    this.swayTargetRoll = clamp(
      this.swayTargetRoll - clampedDx * 0.0011,
      -SWAY_MAX_ROLL,
      SWAY_MAX_ROLL
    );
  }

  public triggerFire(): void {
    const firearmId = this.getActiveFirearmId();
    const spec = WEAPON_VIEWMODEL_SPECS[firearmId];
    this.recoilZ = Math.min(spec.recoilZ * 1.45, this.recoilZ + spec.recoilZ);
    this.recoilPitch = Math.min(spec.recoilPitch * 1.45, this.recoilPitch + spec.recoilPitch);
    this.flashRemaining = spec.flashDuration;

    if (firearmId === 'pistol') {
      this.pistolSlideKickZ = PISTOL_SLIDE_KICK_Z;
    } else if (firearmId === 'sniper') {
      this.sniperBoltCycleElapsed = 0;
    }

    if (!this.scopeHidden) {
      const flash = this.models[firearmId].muzzleFlash;
      flash.visible = true;
      flash.rotation.z = Math.random() * Math.PI * 2;
    }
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

  public isHealInjectorVisible(): boolean {
    return this.healInjector.group.visible;
  }

  public getReloadShellCount(): number {
    return this.reloadShellCount;
  }

  public getDrawProgress(): number {
    return this.drawTotalSec > 0 ? clamp01(this.drawElapsedSec / this.drawTotalSec) : 1;
  }

  public getSwayOffsets(): { x: number; y: number; roll: number } {
    return { x: this.swayX, y: this.swayY, roll: this.swayRoll };
  }

  public setReloadShellCount(count: number): void {
    this.reloadShellCount = Math.max(
      1,
      Math.min(WEAPONS.shotgun.magazineSize, Math.round(count))
    );
  }

  public setHealState(isHealing: boolean, progress01: number): void {
    this.healAnimActive = isHealing;
    this.healAnimProgress = clamp01(progress01);
    if (!isHealing) {
      this.healInjector.group.visible = false;
      this.healInjector.plungerPart.position.y = 0;
      this.healInjector.serumPart.scale.y = 1;
      this.healInjector.serumPart.position.y = 0.012;
      this.healInjector.serumMaterial.color.setHex(0x4ade80);
      this.healInjector.serumMaterial.emissiveIntensity = 0.45;
    }
  }

  public setReloadState(isReloading: boolean, progress01: number): void {
    const canReloadSlot = this.activeSlot === 'primary' || this.activeSlot === 'pistol';
    this.reloadActive = isReloading && canReloadSlot;
    this.reloadProgress = clamp01(progress01);
    if (!this.reloadActive) {
      this.shotgunShell.group.visible = false;
    }
  }

  public update(
    dt: number,
    moveSpeed: number,
    isGrounded: boolean,
    isCrouching: boolean,
    isSlowWalking = false,
    strafeInput = 0,
    verticalVel = 0
  ): void {
    const firearmId = this.getActiveFirearmId();
    const spec = WEAPON_VIEWMODEL_SPECS[firearmId];

    // Geri tepme ve M1911 sürgü toparlanması
    const decay = Math.exp(-spec.recoverRate * dt);
    this.recoilZ *= decay;
    this.recoilPitch *= decay;
    if (this.pistolSlideKickZ > 0.0001) {
      this.pistolSlideKickZ *= Math.exp(-PISTOL_SLIDE_RECOVER_RATE * dt);
      if (this.pistolSlideKickZ < 0.0001) this.pistolSlideKickZ = 0;
    }
    if (this.sniperBoltCycleElapsed < 1.0) {
      this.sniperBoltCycleElapsed += dt;
    }

    // Namlu parlaması zamanlayıcısı
    if (this.flashRemaining > 0) {
      this.flashRemaining -= dt;
      if (this.flashRemaining <= 0) {
        for (const id of ALL_FIREARM_IDS) {
          this.models[id].muzzleFlash.visible = false;
        }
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

    // 180 ms slot çekiş animasyonu ilerlemesi
    if (this.drawElapsedSec < this.drawTotalSec) {
      this.drawElapsedSec = Math.min(this.drawTotalSec, this.drawElapsedSec + dt);
    }

    // Kritik sönümlü mouse sway yayı
    const swayAlpha = 1 - Math.exp(-SWAY_RATE * dt);
    this.swayX += (this.swayTargetX - this.swayX) * swayAlpha;
    this.swayY += (this.swayTargetY - this.swayY) * swayAlpha;
    this.swayRoll += (this.swayTargetRoll - this.swayRoll) * swayAlpha;

    const targetDecay = Math.exp(-SWAY_RATE * 1.15 * dt);
    this.swayTargetX *= targetDecay;
    this.swayTargetY *= targetDecay;
    this.swayTargetRoll *= targetDecay;

    // Yana yürüme eğimi (Strafe Roll ±0.036 rad)
    const targetStrafeRoll = -clamp(strafeInput, -1, 1) * STRAFE_ROLL_MAX;
    this.strafeRoll += (targetStrafeRoll - this.strafeRoll) * (1 - Math.exp(-STRAFE_ROLL_RATE * dt));

    // Zıplama yükselmesi ve yere iniş ağırlık çökmesi (landingDip)
    if (!isGrounded) {
      if (verticalVel < 0) {
        this.airPeakFallSpeed = Math.max(this.airPeakFallSpeed, Math.abs(verticalVel));
      }
      this.airRiseY += (AIR_RISE_MAX - this.airRiseY) * (1 - Math.exp(-10 * dt));
    } else {
      if (!this.wasGrounded) {
        const impactStrength = clamp(Math.max(this.airPeakFallSpeed, 3.0) / 12.0, 0.25, 1.0);
        this.landingDipY = -LANDING_DIP_MAX * impactStrength;
        this.airPeakFallSpeed = 0;
      }
      this.airRiseY *= Math.exp(-12 * dt);
      this.landingDipY *= Math.exp(-LANDING_DIP_RECOVER_RATE * dt);
      if (Math.abs(this.landingDipY) < 0.00005) this.landingDipY = 0;
    }
    this.wasGrounded = isGrounded;

    // Figure-8 normal / yavaş yürüme / eğilme fazı (DESIGN_SYSTEM.md §6.3)
    if (isGrounded && moveSpeed > 0.35) {
      const freq = isCrouching ? 5.2 : isSlowWalking ? 6.3 : 9.0;
      this.bobPhase += dt * freq;
    }

    this.applyTransform(moveSpeed, isGrounded ? 1 : 0, isCrouching, isSlowWalking);
  }

  private getDrawOffsets(): { y: number; pitch: number } {
    if (this.drawElapsedSec >= this.drawTotalSec) {
      return { y: 0, pitch: 0 };
    }
    const t = clamp01(this.drawElapsedSec / Math.max(0.001, this.drawTotalSec));
    const easeOut = 1 - Math.pow(1 - t, 3);
    const rem = 1 - easeOut;
    const amp = this.reducedMotion ? 0.5 : 1.0;
    return {
      y: -0.14 * VIEWMODEL_SCALE * amp * rem,
      pitch: -0.45 * amp * rem,
    };
  }

  private getHealWeaponOffsets(): { y: number; pitch: number } {
    if (!this.healAnimActive) {
      return { y: 0, pitch: 0 };
    }
    const p = this.healAnimProgress;
    let factor = 1;
    if (p < 0.22) {
      factor = smoothstep01(p / 0.22);
    } else if (p > 0.78) {
      factor = 1 - smoothstep01((p - 0.78) / 0.22);
    }
    return {
      y: -0.28 * VIEWMODEL_SCALE * factor,
      pitch: -0.55 * factor,
    };
  }

  private applyHealInjectorTransform(): void {
    if (!this.healAnimActive || !this.deathDropVisible || this.healAnimProgress >= 0.995) {
      this.healInjector.group.visible = false;
      return;
    }

    const p = this.healAnimProgress;
    const S = VIEWMODEL_SCALE;
    const motionAmp = this.reducedMotion ? 0.5 : 1.0;

    let x = 0.11;
    let y = -0.15;
    let z = -0.31;
    let rotX = -0.15;
    let rotZ = 0.2;
    let plungerOffsetY = 0;
    let serumScaleY = 1;
    let serumGlow = 0.45;
    let serumColorHex = 0x4ade80;

    if (p < 0.22) {
      // Faz 1 (0.00–0.22): Sağ-alttan ön görüşe yükseliş
      const t = smoothstep01(p / 0.22);
      x = 0.2 + (0.11 - 0.2) * t;
      y = -0.34 + (-0.15 - -0.34) * t;
      z = -0.34 + (-0.31 - -0.34) * t;
      rotX = -0.15 * t;
      rotZ = 0.2 * t;
    } else if (p < 0.44) {
      // Faz 2 (0.22–0.44): İçeri/sola açılanıp kısa batırma hamlesi
      const t = smoothstep01((p - 0.22) / 0.22);
      x = 0.11 + (0.03 - 0.11) * t * motionAmp;
      y = -0.15 + (-0.19 - -0.15) * t * motionAmp;
      z = -0.31 + (-0.27 - -0.31) * t * motionAmp;
      rotX = -0.15 + (-0.36 - -0.15) * t * motionAmp;
      rotZ = 0.2 + (0.58 - 0.2) * t * motionAmp;
    } else if (p < 0.78) {
      // Faz 3 (0.44–0.78): Piston basma + serum boşalma/parlama
      const t = smoothstep01((p - 0.44) / 0.34);
      const jitterY = this.reducedMotion
        ? 0
        : -0.006 * Math.sin(t * Math.PI);
      x = 0.11 + (0.03 - 0.11) * motionAmp;
      y = -0.15 + (-0.19 - -0.15) * motionAmp + jitterY;
      z = -0.31 + (-0.27 - -0.31) * motionAmp;
      rotX = -0.15 + (-0.36 - -0.15) * motionAmp;
      rotZ = 0.2 + (0.58 - 0.2) * motionAmp;
      plungerOffsetY = -0.068 * t;
      serumScaleY = 1 - 0.85 * t;
      serumGlow = 0.45 + 0.5 * Math.sin(t * Math.PI);
      serumColorHex = t > 0.25 ? 0x86efac : 0x4ade80;
    } else {
      // Faz 4 (0.78–1.00): İğne görüşten aşağı-sağa çekilir
      const t = smoothstep01((p - 0.78) / 0.22);
      const startX = 0.11 + (0.03 - 0.11) * motionAmp;
      const startY = -0.15 + (-0.19 - -0.15) * motionAmp;
      const startZ = -0.31 + (-0.27 - -0.31) * motionAmp;
      const startRotX = -0.15 + (-0.36 - -0.15) * motionAmp;
      const startRotZ = 0.2 + (0.58 - 0.2) * motionAmp;
      x = startX + (0.22 - startX) * t;
      y = startY + (-0.38 - startY) * t;
      z = startZ + (-0.35 - startZ) * t;
      rotX = startRotX * (1 - t);
      rotZ = startRotZ * (1 - t);
      plungerOffsetY = -0.068;
      serumScaleY = 0.15;
      serumGlow = 0.35 * (1 - t);
      serumColorHex = 0x86efac;
    }

    this.healInjector.group.visible = true;
    this.healInjector.group.position.set(x * S, y * S + this.deathDropY, z * S);
    this.healInjector.group.rotation.set(rotX + this.deathDropPitch, 0.12, rotZ);
    this.healInjector.plungerPart.position.y = plungerOffsetY;
    this.healInjector.serumPart.scale.y = serumScaleY;
    this.healInjector.serumPart.position.y = 0.012 - 0.042 * (1 - serumScaleY);
    this.healInjector.serumMaterial.color.setHex(serumColorHex);
    this.healInjector.serumMaterial.emissiveIntensity = serumGlow;
  }

  private applyTransform(
    moveSpeed: number,
    groundFactor: number,
    isCrouching: boolean,
    isSlowWalking: boolean
  ): void {
    const displaySlot: EquipmentSlot =
      this.grenadeThrowAnimRemSec > 0 ? 'grenade' : this.activeSlot;

    const motionScale = this.reducedMotion ? 0.3 : 1.0;
    const speedFactor = groundFactor * Math.min(1, moveSpeed / 5.5);
    const baseDraw = this.getDrawOffsets();
    const healDrop = this.getHealWeaponOffsets();
    const draw = {
      y: baseDraw.y + healDrop.y,
      pitch: baseDraw.pitch + healDrop.pitch,
    };

    this.applyHealInjectorTransform();
    this.fpArmsGroup.visible =
      this.deathDropVisible && !this.scopeHidden && !this.healAnimActive;

    if (displaySlot === 'knife') {
      this.applyKnifeTransform(speedFactor, isCrouching, isSlowWalking, motionScale, draw);
      this.fpArmsGroup.position.copy(this.knifeModel.group.position);
      this.fpArmsGroup.rotation.copy(this.knifeModel.group.rotation);
      return;
    }

    if (displaySlot === 'grenade') {
      this.applyGrenadeTransform(speedFactor, isCrouching, isSlowWalking, motionScale, draw);
      this.fpArmsGroup.position.copy(this.grenadeModel.group.position);
      this.fpArmsGroup.rotation.copy(this.grenadeModel.group.rotation);
      return;
    }

    const activeFirearmId: FirearmId = displaySlot === 'pistol' ? 'pistol' : this.currentWeapon;
    this.applyFirearmTransform(
      activeFirearmId,
      speedFactor,
      isCrouching,
      isSlowWalking,
      motionScale,
      draw
    );
    this.fpArmsGroup.position.copy(this.models[activeFirearmId].group.position);
    this.fpArmsGroup.rotation.copy(this.models[activeFirearmId].group.rotation);
  }

  private applyKnifeTransform(
    speedFactor: number,
    isCrouching: boolean,
    isSlowWalking: boolean,
    motionScale: number,
    draw: { y: number; pitch: number }
  ): void {
    const grp = this.knifeModel.group;
    const bobAmp =
      (isCrouching ? 0.005 : isSlowWalking ? 0.0065 : 0.011) *
      speedFactor *
      motionScale *
      VIEWMODEL_SCALE;
    const bobX = Math.sin(this.bobPhase) * bobAmp;
    const bobY = -Math.abs(Math.cos(this.bobPhase)) * bobAmp;

    let animX = 0;
    let animY = 0;
    let animZ = 0;
    let animRotX = 0;
    let animRotY = 0;
    let animRotZ = 0;

    if (this.meleeAnimRemSec > 0) {
      const p = 1 - this.meleeAnimRemSec / MELEE_ANIM_DURATION_SEC;
      if (p < 0.18) {
        const t = smoothstep01(p / 0.18);
        animX = 0.06 * VIEWMODEL_SCALE * t;
        animY = 0.05 * VIEWMODEL_SCALE * t;
        animRotY = -0.35 * t;
        animRotZ = -0.45 * t;
      } else if (p < 0.52) {
        const t = smoothstep01((p - 0.18) / 0.34);
        animX = (0.06 - 0.26 * t) * VIEWMODEL_SCALE;
        animY = (0.05 - 0.15 * t) * VIEWMODEL_SCALE;
        animZ = -0.09 * VIEWMODEL_SCALE * Math.sin(t * Math.PI);
        animRotX = -0.55 * t;
        animRotY = -0.35 + 1.5 * t;
        animRotZ = -0.45 + 1.55 * t;
      } else {
        const t = 1 - smoothstep01((p - 0.52) / 0.48);
        animX = -0.2 * VIEWMODEL_SCALE * t;
        animY = -0.1 * VIEWMODEL_SCALE * t;
        animRotX = -0.55 * t;
        animRotY = 1.15 * t;
        animRotZ = 1.1 * t;
      }
    }

    grp.position.set(
      KNIFE_REST_POS.x + bobX + this.swayX * motionScale + animX,
      KNIFE_REST_POS.y +
        bobY +
        this.swayY * motionScale +
        (this.airRiseY + this.landingDipY) * motionScale +
        draw.y +
        this.deathDropY +
        animY,
      KNIFE_REST_POS.z + animZ
    );
    grp.rotation.set(
      KNIFE_REST_ROT.x + draw.pitch + this.deathDropPitch + animRotX,
      KNIFE_REST_ROT.y + animRotY,
      KNIFE_REST_ROT.z + (this.swayRoll + this.strafeRoll) * motionScale + animRotZ
    );
  }

  private applyGrenadeTransform(
    speedFactor: number,
    isCrouching: boolean,
    isSlowWalking: boolean,
    motionScale: number,
    draw: { y: number; pitch: number }
  ): void {
    const grp = this.grenadeModel.group;
    const bobAmp =
      (isCrouching ? 0.0045 : isSlowWalking ? 0.0055 : 0.009) *
      speedFactor *
      motionScale *
      VIEWMODEL_SCALE;
    const bobX = Math.sin(this.bobPhase) * bobAmp;
    const bobY = -Math.abs(Math.cos(this.bobPhase)) * bobAmp;

    let animY = 0;
    let animZ = 0;
    let animRotX = 0;

    if (this.grenadeThrowAnimRemSec > 0) {
      const p = 1 - this.grenadeThrowAnimRemSec / GRENADE_THROW_DURATION_SEC;
      if (p < 0.36) {
        const t = smoothstep01(p / 0.36);
        animZ = 0.08 * VIEWMODEL_SCALE * t;
        animY = 0.04 * VIEWMODEL_SCALE * t;
        animRotX = 0.25 * t;
      } else if (p < 0.84) {
        const t = smoothstep01((p - 0.36) / 0.48);
        animZ = (0.08 - 0.24 * t) * VIEWMODEL_SCALE;
        animY = (0.04 + 0.04 * t) * VIEWMODEL_SCALE;
        animRotX = 0.25 - 0.9 * t;
      } else {
        const t = smoothstep01((p - 0.84) / 0.16);
        animZ = (-0.16 - 0.04 * t) * VIEWMODEL_SCALE;
        animY = (0.08 - 0.1 * t) * VIEWMODEL_SCALE;
        animRotX = -0.65;
      }
    }

    grp.position.set(
      GRENADE_REST_POS.x + bobX + this.swayX * motionScale,
      GRENADE_REST_POS.y +
        bobY +
        this.swayY * motionScale +
        (this.airRiseY + this.landingDipY) * motionScale +
        draw.y +
        this.deathDropY +
        animY,
      GRENADE_REST_POS.z + animZ
    );
    grp.rotation.set(
      GRENADE_REST_ROT.x + draw.pitch + this.deathDropPitch + animRotX,
      GRENADE_REST_ROT.y,
      GRENADE_REST_ROT.z + (this.swayRoll + this.strafeRoll) * motionScale
    );
  }

  private applyFirearmTransform(
    id: FirearmId,
    speedFactor: number,
    isCrouching: boolean,
    isSlowWalking: boolean,
    motionScale: number,
    draw: { y: number; pitch: number }
  ): void {
    const spec = WEAPON_VIEWMODEL_SPECS[id];
    const model = this.models[id];
    const grp = model.group;

    // ADS açıkken sway/strafe %70, bob %72, landingDip %55 sönümlenir (DESIGN_SYSTEM.md §6.3)
    const effectiveAds = this.reloadActive ? 0 : this.adsBlend;
    const swayDamp = (1 - 0.7 * effectiveAds) * motionScale;
    const bobDamp = (1 - 0.72 * effectiveAds) * motionScale;
    const dipDamp = (1 - 0.55 * effectiveAds) * motionScale;

    const baseBobAmp = isCrouching ? 0.006 : isSlowWalking ? 0.007 : 0.012;
    const bobX = Math.sin(this.bobPhase) * baseBobAmp * speedFactor * bobDamp * VIEWMODEL_SCALE;
    const bobY =
      -Math.abs(Math.cos(this.bobPhase)) * baseBobAmp * speedFactor * bobDamp * VIEWMODEL_SCALE;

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
    let magOffsetZ = 0;
    let magRotDeltaX = 0;
    let barrelBreakRotX = 0;
    let leverRotY = 0;
    let chargingOffsetZ = 0;
    let slideOffsetZ = id === 'pistol' ? this.pistolSlideKickZ : 0;

    this.shotgunShell.group.visible = false;

    if (this.reloadActive) {
      const p = this.reloadProgress;

      if (id === 'pistol') {
        // Tisaş M1911 (1.35s, DESIGN_SYSTEM.md §6.1):
        // 0.00–0.16 yatış -> 0.16–0.42 şarjör çıkarma -> 0.42–0.74 oturtma -> 0.74–0.94 sürgü -> 0.94–1.00 dönüş
        let tilt = 1;
        if (p < 0.16) tilt = smoothstep01(p / 0.16);
        else if (p > 0.94) tilt = 1 - smoothstep01((p - 0.94) / 0.06);

        reloadRoll = 0.42 * tilt;
        reloadPitch = 0.16 * tilt;
        reloadX = -0.025 * VIEWMODEL_SCALE * tilt;
        reloadY = -0.02 * VIEWMODEL_SCALE * tilt;

        if (p >= 0.16 && p < 0.42) {
          const t = smoothstep01((p - 0.16) / 0.26);
          magOffsetY = -0.19 * t;
          magOffsetZ = 0.042 * t;
        } else if (p >= 0.42 && p < 0.74) {
          const t = smoothstep01((p - 0.42) / 0.32);
          magOffsetY = -0.19 * (1 - t);
          magOffsetZ = 0.042 * (1 - t);
        }

        // p ≈ 0.68 tok kilit darbesi
        const seatPulse = Math.exp(-Math.pow((p - 0.68) / 0.032, 2));
        reloadY += seatPulse * 0.016 * VIEWMODEL_SCALE;
        reloadPitch -= seatPulse * 0.03;

        // 0.75–0.84 sürgü geri çekiş -> 0.84–0.90 yayla ileri bırakma
        if (p >= 0.75 && p < 0.84) {
          slideOffsetZ = Math.max(slideOffsetZ, 0.052 * smoothstep01((p - 0.75) / 0.09));
        } else if (p >= 0.84 && p < 0.9) {
          slideOffsetZ = Math.max(
            slideOffsetZ,
            0.052 * (1 - smoothstep01((p - 0.84) / 0.06))
          );
        }
        const snapPulse = Math.exp(-Math.pow((p - 0.88) / 0.026, 2));
        reloadPitch += snapPulse * 0.035;
      } else if (id === 'shotgun') {
        let openFactor = 0;
        if (p < 0.2) {
          openFactor = smoothstep01(p / 0.2);
          leverRotY = -0.35 * smoothstep01(p / 0.12);
        } else if (p < 0.8) {
          openFactor = 1;
          leverRotY = -0.35 * (1 - smoothstep01((p - 0.2) / 0.14));

          const shellCount = this.reloadShellCount;
          const sliceSpan = 0.6 / shellCount;
          const rel = p - 0.2;
          const shellIdx = Math.min(shellCount - 1, Math.floor(rel / sliceSpan));
          const u = clamp01((rel - shellIdx * sliceSpan) / sliceSpan);

          const chamberY = shellIdx % 2 === 0 ? 0.034 : -0.006;

          if (u < 0.94) {
            this.shotgunShell.group.visible = true;
            if (u < 0.55) {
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
              const t = smoothstep01((u - 0.55) / 0.33);
              const sz = 0.03 * (1 - t) - 0.09 * t;
              this.shotgunShell.group.position.set(0, chamberY, sz);
              this.shotgunShell.group.rotation.set(0, 0, 0);
            }
          }

          if (u > 0.72) {
            const seatPulse = Math.exp(-Math.pow((u - 0.86) / 0.07, 2));
            reloadZ += seatPulse * 0.024 * VIEWMODEL_SCALE;
            reloadPitch -= seatPulse * 0.025;
          }
        } else {
          openFactor = 1 - smoothstep01((p - 0.8) / 0.2);
          const closePulse = Math.exp(-Math.pow((p - 0.9) / 0.045, 2));
          reloadPitch += closePulse * 0.09;
        }

        barrelBreakRotX = -0.62 * openFactor;
        reloadRoll = openFactor * 0.26;
        reloadPitch += openFactor * 0.1;
        reloadY = -openFactor * 0.03 * VIEWMODEL_SCALE;
      } else if (id === 'rifle') {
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
          const t = smoothstep01((p - 0.42) / 0.3);
          magOffsetY = -0.22 * (1 - t);
          magRotDeltaX = 0.18 * (1 - t);
        }

        const seatPulse = Math.exp(-Math.pow((p - 0.68) / 0.03, 2));
        reloadY += seatPulse * 0.018 * VIEWMODEL_SCALE;

        if (p >= 0.74 && p < 0.84) {
          chargingOffsetZ = 0.095 * smoothstep01((p - 0.74) / 0.1);
        } else if (p >= 0.84 && p < 0.91) {
          chargingOffsetZ = 0.095 * (1 - smoothstep01((p - 0.84) / 0.07));
        }
        const boltPulse = Math.exp(-Math.pow((p - 0.89) / 0.025, 2));
        reloadZ += boltPulse * 0.016 * VIEWMODEL_SCALE;
      } else if (id === 'sniper') {
        // v1.3.0 Barrett M82 (2.60s, DESIGN_SYSTEM.md §6.1.1)
        let tilt = 1;
        if (p < 0.14) tilt = smoothstep01(p / 0.14);
        else if (p > 0.92) tilt = 1 - smoothstep01((p - 0.92) / 0.08);

        reloadRoll = 0.28 * tilt;
        reloadPitch = 0.14 * tilt;
        reloadY = -0.045 * VIEWMODEL_SCALE * tilt;

        if (p >= 0.14 && p < 0.44) {
          magOffsetY = -0.24 * smoothstep01((p - 0.14) / 0.3);
        } else if (p >= 0.44 && p < 0.74) {
          magOffsetY = -0.24 * (1 - smoothstep01((p - 0.44) / 0.3));
        }

        const seatPulse = Math.exp(-Math.pow((p - 0.68) / 0.032, 2));
        reloadY += seatPulse * 0.022 * VIEWMODEL_SCALE;
        reloadPitch -= seatPulse * 0.03;

        if (p >= 0.74 && p < 0.83) {
          chargingOffsetZ = 0.075 * smoothstep01((p - 0.74) / 0.09);
        } else if (p >= 0.83 && p < 0.92) {
          chargingOffsetZ = 0.075 * (1 - smoothstep01((p - 0.83) / 0.09));
        }
        const boltPulse = Math.exp(-Math.pow((p - 0.9) / 0.025, 2));
        reloadZ += boltPulse * 0.018 * VIEWMODEL_SCALE;
      } else {
        let tilt = 1;
        if (p < 0.14) tilt = smoothstep01(p / 0.14);
        else if (p > 0.92) tilt = 1 - smoothstep01((p - 0.92) / 0.08);

        reloadRoll = 0.46 * tilt;
        reloadX = -0.035 * VIEWMODEL_SCALE * tilt;
        reloadY = -0.03 * VIEWMODEL_SCALE * tilt;

        if (p >= 0.14 && p < 0.4) {
          magOffsetY = -0.2 * smoothstep01((p - 0.14) / 0.26);
        } else if (p >= 0.4 && p < 0.7) {
          magOffsetY = -0.2 * (1 - smoothstep01((p - 0.4) / 0.3));
        }

        const seatPulse = Math.exp(-Math.pow((p - 0.66) / 0.03, 2));
        reloadY += seatPulse * 0.015 * VIEWMODEL_SCALE;

        if (p >= 0.72 && p < 0.82) {
          chargingOffsetZ = 0.09 * smoothstep01((p - 0.72) / 0.1);
        } else if (p >= 0.82 && p < 0.89) {
          chargingOffsetZ = 0.09 * (1 - smoothstep01((p - 0.82) / 0.07));
        }
        const boltPulse = Math.exp(-Math.pow((p - 0.87) / 0.025, 2));
        reloadZ += boltPulse * 0.014 * VIEWMODEL_SCALE;
      }
    }

    // Barrett M82 atış sonrası mekanik sürgü döngüsü (t ≈ 0.38–0.64 sn)
    if (
      !this.reloadActive &&
      id === 'sniper' &&
      this.sniperBoltCycleElapsed >= 0.38 &&
      this.sniperBoltCycleElapsed < 0.64
    ) {
      const u = (this.sniperBoltCycleElapsed - 0.38) / 0.26;
      chargingOffsetZ = 0.068 * Math.sin(Math.PI * clamp01(u));
    }

    const effectiveRecoilPitch = this.recoilPitch * (1 - 0.22 * effectiveAds);

    grp.position.set(
      baseX + bobX + this.swayX * swayDamp + reloadX,
      baseY +
        bobY +
        this.swayY * swayDamp +
        (this.airRiseY + this.landingDipY) * dipDamp +
        draw.y +
        this.deathDropY +
        reloadY,
      baseZ + this.recoilZ + reloadZ
    );
    grp.rotation.set(
      adsRotX + effectiveRecoilPitch + draw.pitch + this.deathDropPitch + reloadPitch,
      adsRotY,
      adsRotZ + (this.swayRoll + this.strafeRoll) * swayDamp + reloadRoll
    );

    if (model.magazinePart) {
      model.magazinePart.position.y = this.magBaseY[id] + magOffsetY;
      model.magazinePart.position.z = this.magBaseZ[id] + magOffsetZ;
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
    if (model.slideGroup) {
      model.slideGroup.position.z = this.slideBaseZ[id] + slideOffsetZ;
    }
  }

  public getMuzzleWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    const firearmId = this.getActiveFirearmId();
    const model = this.models[firearmId];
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
