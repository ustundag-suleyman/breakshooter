import * as THREE from 'three';
import type { WeaponId } from '@breakshooter/shared';

interface WeaponBuildResult {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  muzzleFlash: THREE.Group;
  magazinePart: THREE.Mesh;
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
 * 3 silah için görsel olarak ayrışan 3D pixel-art blok modeli (namlu yönü -Z).
 */
export function buildWeaponMesh(weaponId: WeaponId): WeaponBuildResult {
  const group = new THREE.Group();
  group.name = `weapon_${weaponId}`;
  let muzzleZ = -0.5;
  let muzzleY = 0.03;
  let magazinePart: THREE.Mesh;

  if (weaponId === 'shotgun') {
    // 12 Cal. Yarı Otomatik Tüfek (~0.88m): koyu çelik gövde, ahşap kundak, çift boru namlu + kırmızı fişek penceresi
    const receiver = makeBox(0.09, 0.1, 0.3, 0x2c3038, 0, 0, 0.02);
    const ejection = makeBox(0.095, 0.035, 0.09, 0xda463e, 0, 0.015, 0.01);
    const topBarrel = makeBox(0.045, 0.045, 0.44, 0x22262d, 0, 0.038, -0.34);
    const underTube = makeBox(0.04, 0.04, 0.38, 0x3b414c, 0, -0.008, -0.3);
    const forend = makeBox(0.078, 0.068, 0.24, 0x9c5e35, 0, -0.015, -0.24);
    const stock = makeBox(0.075, 0.11, 0.26, 0x7a4624, 0, -0.045, 0.27, 0.16);
    const grip = makeBox(0.055, 0.12, 0.07, 0x7a4624, 0, -0.085, 0.13, -0.28);
    const frontSight = makeBox(0.018, 0.024, 0.022, 0xfef08a, 0, 0.07, -0.53);

    magazinePart = forend;
    muzzleZ = -0.58;
    muzzleY = 0.038;
    group.add(receiver, ejection, topBarrel, underTube, forend, stock, grip, frontSight);
  } else if (weaponId === 'rifle') {
    // Tam Otomatik Tüfek (~0.82m): mat grafit gövde, taktik kum/gri ray, kavisli alt şarjör, sarı gez/arpacık
    const receiver = makeBox(0.075, 0.095, 0.32, 0x353a42, 0, 0.01, 0.0);
    const topRail = makeBox(0.052, 0.022, 0.34, 0x6c737e, 0, 0.064, -0.03);
    const handguard = makeBox(0.068, 0.074, 0.24, 0x4c535f, 0, 0.012, -0.26);
    const barrel = makeBox(0.032, 0.032, 0.22, 0x22262c, 0, 0.018, -0.45);
    const muzzleBrake = makeBox(0.044, 0.044, 0.06, 0x1b1e24, 0, 0.018, -0.56);
    const stock = makeBox(0.062, 0.1, 0.22, 0x2d323a, 0, -0.012, 0.26);
    const grip = makeBox(0.048, 0.12, 0.062, 0x23272e, 0, -0.085, 0.09, -0.25);
    const mag = makeBox(0.044, 0.17, 0.078, 0x252930, 0, -0.11, -0.09, 0.2);
    const sightBack = makeBox(0.038, 0.026, 0.025, 0xfbbf24, 0, 0.082, 0.1);
    const sightFront = makeBox(0.018, 0.03, 0.02, 0xfbbf24, 0, 0.084, -0.35);

    magazinePart = mag;
    muzzleZ = -0.6;
    muzzleY = 0.018;
    group.add(
      receiver,
      topRail,
      handguard,
      barrel,
      muzzleBrake,
      stock,
      grip,
      mag,
      sightBack,
      sightFront
    );
  } else {
    // Hafif Makineli Tüfek (~0.56m): kompakt kömür gövde, dikey şarjör, katlanır destek, neon mavi nişangah
    const receiver = makeBox(0.068, 0.088, 0.25, 0x25282e, 0, 0.01, -0.02);
    const sideStripe = makeBox(0.074, 0.026, 0.22, 0x4e5663, 0, 0.022, -0.02);
    const barrel = makeBox(0.03, 0.03, 0.15, 0x1a1c21, 0, 0.016, -0.21);
    const brace = makeBox(0.048, 0.075, 0.15, 0x343942, 0, 0.0, 0.17);
    const grip = makeBox(0.046, 0.11, 0.056, 0x1d2026, 0, -0.075, 0.04, -0.18);
    const mag = makeBox(0.036, 0.18, 0.048, 0x3b424f, 0, -0.11, -0.08, 0.04);
    const neonSight = makeBox(0.022, 0.026, 0.024, 0x38bdf8, 0, 0.066, -0.1);

    magazinePart = mag;
    muzzleZ = -0.3;
    muzzleY = 0.016;
    group.add(receiver, sideStripe, barrel, brace, grip, mag, neonSight);
  }

  const muzzleFlash = makeMuzzleFlash(weaponId);
  muzzleFlash.position.set(0, muzzleY, muzzleZ - 0.04);
  group.add(muzzleFlash);

  return {
    group,
    muzzleLocal: new THREE.Vector3(0, muzzleY, muzzleZ),
    muzzleFlash,
    magazinePart,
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
 * silah-özel şarjör animasyonu, yürüme salınımı ve namlu parlaması içerir.
 */
export class ViewmodelController {
  public readonly root = new THREE.Group();

  private readonly models: Record<WeaponId, WeaponBuildResult>;
  private readonly magBaseY: Record<WeaponId, number>;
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
      shotgun: this.models.shotgun.magazinePart.position.y,
      rifle: this.models.rifle.magazinePart.position.y,
      smg: this.models.smg.magazinePart.position.y,
    };

    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      const m = this.models[id];
      m.group.scale.setScalar(VIEWMODEL_SCALE);
      m.group.visible = id === this.currentWeapon;
      this.root.add(m.group);
    }

    this.applyWeaponTransform(0, 0, false);
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.currentWeapon === weaponId) return;
    this.models[this.currentWeapon].group.visible = false;
    this.models[this.currentWeapon].muzzleFlash.visible = false;
    this.models[this.currentWeapon].magazinePart.position.y =
      this.magBaseY[this.currentWeapon];

    this.currentWeapon = weaponId;
    this.models[weaponId].group.visible = true;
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

    // Yürüme / koşma hafif viewmodel salınımı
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
    const bobX = Math.cos(this.bobPhase) * 0.008 * bobAmp / VIEWMODEL_SCALE;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.009 * bobAmp / VIEWMODEL_SCALE;

    let reloadX = 0;
    let reloadY = 0;
    let reloadZ = 0;
    let reloadPitch = 0;
    let reloadRoll = 0;
    let magOffsetY = 0;

    if (this.reloadActive) {
      const p = this.reloadProgress;
      const env = Math.sin(p * Math.PI);
      if (id === 'shotgun') {
        // Sola yatar + 2 ritmik fişek yükleme dürtmesi
        reloadRoll = env * 0.36;
        reloadY = -env * 0.04 * VIEWMODEL_SCALE;
        const pump = Math.sin(p * Math.PI * 4) * 0.5 + 0.5;
        reloadZ = pump * env * 0.03 * VIEWMODEL_SCALE;
      } else if (id === 'rifle') {
        // Hafif aşağı iner, alt şarjör düşer/takılır
        reloadY = -env * 0.1 * VIEWMODEL_SCALE;
        reloadPitch = -env * 0.24;
        magOffsetY = p > 0.18 && p < 0.78 ? -Math.sin(((p - 0.18) / 0.6) * Math.PI) * 0.14 : 0;
      } else {
        // Hızlı yan çevirme + hızlı şarjör değişimi
        reloadRoll = env * 0.44;
        reloadX = -env * 0.04 * VIEWMODEL_SCALE;
        reloadY = -env * 0.05 * VIEWMODEL_SCALE;
        magOffsetY = p > 0.2 && p < 0.75 ? -Math.sin(((p - 0.2) / 0.55) * Math.PI) * 0.12 : 0;
      }
    }

    grp.position.set(
      spec.restPos.x + bobX + reloadX,
      spec.restPos.y - bobY + reloadY,
      spec.restPos.z + this.recoilZ + reloadZ
    );
    grp.rotation.set(this.recoilPitch + reloadPitch, 0, reloadRoll);
    model.magazinePart.position.y = this.magBaseY[id] + magOffsetY;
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
