import * as THREE from 'three';
import type { WeaponId } from '@breakshooter/shared';

export interface WeaponBuildResult {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  muzzleFlash: THREE.Group;
  magazinePart: THREE.Mesh | null;
  barrelPivot: THREE.Group | null;
  chargingPart: THREE.Mesh | null;
  structuralPartCount: number;
}

const VIEWMODEL_SCALE = 0.26;

interface WeaponRestSpec {
  restPos: THREE.Vector3;
  recoilZ: number;
  recoilPitch: number;
  recoverRate: number;
  flashDuration: number;
}

const WEAPON_VIEWMODEL_SPECS: Record<WeaponId, WeaponRestSpec> = {
  shotgun: {
    restPos: new THREE.Vector3(0.26, -0.24, -0.46).multiplyScalar(VIEWMODEL_SCALE),
    recoilZ: 0.11 * VIEWMODEL_SCALE,
    recoilPitch: 0.16,
    recoverRate: 8.5,
    flashDuration: 0.055,
  },
  rifle: {
    restPos: new THREE.Vector3(0.24, -0.22, -0.44).multiplyScalar(VIEWMODEL_SCALE),
    recoilZ: 0.045 * VIEWMODEL_SCALE,
    recoilPitch: 0.055,
    recoverRate: 16.0,
    flashDuration: 0.04,
  },
  smg: {
    restPos: new THREE.Vector3(0.22, -0.21, -0.38).multiplyScalar(VIEWMODEL_SCALE),
    recoilZ: 0.028 * VIEWMODEL_SCALE,
    recoilPitch: 0.035,
    recoverRate: 21.0,
    flashDuration: 0.03,
  },
};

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
 * 3 silah için DESIGN_SYSTEM.md §6 ölçülerine göre detaylı 1P/3P 3D pixel-art blok modelleri
 * (namlu yönü -Z, model başına 12–14 kutu ile 60+ FPS korunur):
 * - Beretta Superpoze (üst üste çift namlu + kırma pivotu)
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
  let chargingPart: THREE.Mesh | null = null;
  let structuralPartCount = 0;

  if (weaponId === 'shotgun') {
    // Pompalı Tüfek — Beretta Superpoze (14 kutu, kırma namlu pivotu)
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
    const topBreakLever = makeBox(0.022, 0.016, 0.075, 0x525b69, 0, 0.063, 0.07);
    const stockWalnut = makeBox(0.060, 0.108, 0.30, 0x844a26, 0, -0.044, 0.27, 0.16);
    const buttPad = makeBox(0.062, 0.112, 0.028, 0x232020, 0, -0.068, 0.42, 0.16);
    const wristGrip = makeBox(0.048, 0.088, 0.11, 0x754120, 0, -0.048, 0.13, -0.45);
    const triggerGuard = makeBox(0.024, 0.036, 0.078, 0x3c434f, 0, -0.045, 0.03);

    group.add(
      pivot,
      receiverSteel,
      receiverEngrave,
      topBreakLever,
      stockWalnut,
      buttPad,
      wristGrip,
      triggerGuard
    );

    barrelPivot = pivot;
    muzzleZ = -0.61;
    muzzleY = 0.044;
    structuralPartCount = 14;
  } else if (weaponId === 'rifle') {
    // Tam Otomatik Tüfek — Sarsılmaz MPT-76 (14 kutu)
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
    // Hafif Makineli Tüfek — M11 UZI (13 kutu)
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

/**
 * Birinci Şahıs Silah Viewmodel kontrolcüsü:
 * Kameraya yakın ölçeklendirilmiş (duvar içine girmez), geri tepme,
 * silah-özel şarjör animasyonu (Superpoze kırma, MPT-76 şarjör+kurma kolu,
 * M11 UZI kabza içi şarjör+üst kurma kolu), yürüme salınımı ve namlu parlaması içerir.
 */
export class ViewmodelController {
  public readonly root = new THREE.Group();

  private readonly models: Record<WeaponId, WeaponBuildResult>;
  private readonly magBaseY: Record<WeaponId, number>;
  private readonly chargingBaseZ: Record<WeaponId, number>;
  private currentWeapon: WeaponId = 'rifle';
  private recoilZ = 0;
  private recoilPitch = 0;
  private flashRemaining = 0;
  private bobPhase = 0;
  private reloadActive = false;
  private reloadProgress = 0;

  constructor() {
    this.root.name = 'viewmodel_root';
    this.models = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
    };
    this.magBaseY = {
      shotgun: this.models.shotgun.magazinePart?.position.y ?? 0,
      rifle: this.models.rifle.magazinePart?.position.y ?? 0,
      smg: this.models.smg.magazinePart?.position.y ?? 0,
    };
    this.chargingBaseZ = {
      shotgun: this.models.shotgun.chargingPart?.position.z ?? 0,
      rifle: this.models.rifle.chargingPart?.position.z ?? 0,
      smg: this.models.smg.chargingPart?.position.z ?? 0,
    };

    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      const m = this.models[id];
      m.group.scale.setScalar(VIEWMODEL_SCALE);
      m.group.visible = id === this.currentWeapon;
      this.root.add(m.group);
    }

    this.applyWeaponTransform(0, 0, false);
  }

  private resetAnimatedParts(weaponId: WeaponId): void {
    const m = this.models[weaponId];
    if (m.magazinePart) m.magazinePart.position.y = this.magBaseY[weaponId];
    if (m.barrelPivot) m.barrelPivot.rotation.x = 0;
    if (m.chargingPart) m.chargingPart.position.z = this.chargingBaseZ[weaponId];
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.currentWeapon === weaponId) return;
    this.models[this.currentWeapon].group.visible = false;
    this.models[this.currentWeapon].muzzleFlash.visible = false;
    this.resetAnimatedParts(this.currentWeapon);

    this.currentWeapon = weaponId;
    this.models[weaponId].group.visible = true;
    this.resetAnimatedParts(weaponId);
    this.recoilZ = 0;
    this.recoilPitch = 0;
    this.flashRemaining = 0;
    this.reloadActive = false;
    this.reloadProgress = 0;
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

  public setReloadState(isReloading: boolean, progress01: number): void {
    this.reloadActive = isReloading;
    this.reloadProgress = Math.max(0, Math.min(1, progress01));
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

    // Yürüme / koşma viewmodel salınımı (stamina bitince hız 5.5m/s'ye indiğinde yürüyüş temposuna düşer)
    if (isGrounded && moveSpeed > 0.4) {
      const freq = moveSpeed > 6.5 ? 12.5 : isCrouching ? 6.5 : 9.2;
      this.bobPhase += dt * freq;
    }

    this.applyWeaponTransform(moveSpeed, isGrounded ? 1 : 0, isCrouching);
  }

  private applyWeaponTransform(
    moveSpeed: number,
    groundFactor: number,
    isCrouching: boolean
  ): void {
    const id = this.currentWeapon;
    const spec = WEAPON_VIEWMODEL_SPECS[id];
    const model = this.models[id];
    const grp = model.group;

    const bobAmp =
      groundFactor * Math.min(1, moveSpeed / 6.0) * (isCrouching ? 0.45 : 1.0) * VIEWMODEL_SCALE;
    const bobX = (Math.cos(this.bobPhase) * 0.008 * bobAmp) / VIEWMODEL_SCALE;
    const bobY = (Math.abs(Math.sin(this.bobPhase)) * 0.009 * bobAmp) / VIEWMODEL_SCALE;

    let reloadX = 0;
    let reloadY = 0;
    let reloadZ = 0;
    let reloadPitch = 0;
    let reloadRoll = 0;
    let magOffsetY = 0;
    let barrelBreakRotX = 0;
    let chargingOffsetZ = 0;

    if (this.reloadActive) {
      const p = this.reloadProgress;
      const env = Math.sin(p * Math.PI);

      if (id === 'shotgun') {
        // Beretta Superpoze: baskül açılır (namlu öne 0.55 rad kırılır), 2 fişek darbesi ve sert kapama
        let openFactor = 0;
        if (p < 0.16) {
          openFactor = p / 0.16;
        } else if (p < 0.84) {
          openFactor = 1;
        } else {
          openFactor = Math.max(0, 1 - (p - 0.84) / 0.16);
        }
        barrelBreakRotX = -0.55 * openFactor;
        reloadRoll = env * 0.24;
        reloadY = -env * 0.035 * VIEWMODEL_SCALE;
        // 2 hızlı fişek yükleme darbesi (p ~ 0.34 ve p ~ 0.60)
        const pulse1 = Math.exp(-Math.pow((p - 0.35) / 0.06, 2));
        const pulse2 = Math.exp(-Math.pow((p - 0.60) / 0.06, 2));
        reloadZ = (pulse1 + pulse2) * 0.032 * VIEWMODEL_SCALE;
        // Kapama anında yukarı toparlama
        if (p > 0.86) {
          reloadPitch = Math.sin(((p - 0.86) / 0.14) * Math.PI) * 0.08;
        }
      } else if (id === 'rifle') {
        // Sarsılmaz MPT-76: hafif aşağı iner, 7.62 şarjör düşüp oturur, son %18'de kurma kolu çekilir
        reloadY = -env * 0.10 * VIEWMODEL_SCALE;
        reloadPitch = -env * 0.22;
        if (p > 0.16 && p < 0.74) {
          magOffsetY = -Math.sin(((p - 0.16) / 0.58) * Math.PI) * 0.16;
        }
        if (p > 0.80) {
          chargingOffsetZ = Math.sin(((p - 0.80) / 0.20) * Math.PI) * 0.085;
        }
      } else {
        // M11 UZI: hızlı yan yatma (+0.44 rad), kabza içi şarjör kayıp oturur, finalde üst kurma kolu çekilir
        reloadRoll = env * 0.44;
        reloadX = -env * 0.04 * VIEWMODEL_SCALE;
        reloadY = -env * 0.05 * VIEWMODEL_SCALE;
        if (p > 0.14 && p < 0.72) {
          magOffsetY = -Math.sin(((p - 0.14) / 0.58) * Math.PI) * 0.15;
        }
        if (p > 0.78) {
          chargingOffsetZ = Math.sin(((p - 0.78) / 0.22) * Math.PI) * 0.08;
        }
      }
    }

    grp.position.set(
      spec.restPos.x + bobX + reloadX,
      spec.restPos.y - bobY + reloadY,
      spec.restPos.z + this.recoilZ + reloadZ
    );
    grp.rotation.set(this.recoilPitch + reloadPitch, 0, reloadRoll);

    if (model.magazinePart) {
      model.magazinePart.position.y = this.magBaseY[id] + magOffsetY;
    }
    if (model.barrelPivot) {
      model.barrelPivot.rotation.x = barrelBreakRotX;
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
  }
}
