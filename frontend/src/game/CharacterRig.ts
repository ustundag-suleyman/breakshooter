import * as THREE from 'three';
import type { EquipmentSlot, TeamId, WeaponId } from '@breakshooter/shared';
import type { TextureAtlas } from './TextureAtlas.ts';
import {
  buildGrenadeMesh,
  buildKnifeMesh,
  buildWeaponMesh,
  disposeObjectTree,
} from './WeaponModels.ts';

function createNameplateSprite(nickname: string, team: TeamId): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 56);
  ctx.fillStyle = 'rgba(28, 24, 24, 0.76)';
  ctx.beginPath();
  ctx.roundRect(12, 8, 232, 34, 8);
  ctx.fill();

  const accent = team === 'red' ? '#FF9A94' : '#8CC4FF';
  ctx.strokeStyle = team === 'red' ? 'rgba(255,122,115,0.65)' : 'rgba(140,196,255,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Alt takım oku
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(128, 52);
  ctx.lineTo(121, 42);
  ctx.lineTo(135, 42);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nickname.slice(0, 16), 128, 25);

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

/**
 * Gerçek insan oranlı (1.80m ayakta / 1.25m eğilirken) eklemli 3D pixel-art karakter.
 * v0.3: 3P elde aktif ekipman (ana silah / Taktik Bıçak / El Bombası) + 280 ms bıçak savurma animasyonu.
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly team: TeamId;

  private readonly upperRoot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly weaponSocket = new THREE.Group();
  private readonly shieldMesh: THREE.Mesh;
  private readonly shieldMaterial: THREE.MeshBasicMaterial;
  private readonly bodyMaterials: THREE.MeshLambertMaterial[] = [];
  private readonly weaponMeshes: Record<WeaponId, ReturnType<typeof buildWeaponMesh>>;
  private readonly knifeMesh: ReturnType<typeof buildKnifeMesh>;
  private readonly grenadeMesh: ReturnType<typeof buildGrenadeMesh>;
  private readonly nameplate: THREE.Sprite | null;

  private currentWeapon: WeaponId = 'rifle';
  private currentSlot: EquipmentSlot = 'primary';
  private crouchBlend = 0;
  private walkPhase = 0;
  private hitFlashRemaining = 0;
  private muzzleFlashRemaining = 0;
  private meleeSwingRemaining = 0;
  private shieldPulse = 0;

  constructor(
    atlas: TextureAtlas,
    team: TeamId,
    nickname: string,
    isTeammate: boolean
  ) {
    this.team = team;
    const skin = atlas.getTeamSkin(team);

    const makeBodyMat = (map: THREE.CanvasTexture) => {
      const mat = new THREE.MeshLambertMaterial({ map });
      this.bodyMaterials.push(mat);
      return mat;
    };

    const pantsMat = makeBodyMat(skin.pants);
    const torsoMat = makeBodyMat(skin.torso);
    const limbMat = makeBodyMat(skin.limb);
    const headSideMat = makeBodyMat(skin.headSide);
    const headFrontMat = makeBodyMat(skin.headFront);

    // Sol & Sağ Bacak (0.22 × 0.80 × 0.24 m), pivot Y = 0.80
    const legGeom = new THREE.BoxGeometry(0.22, 0.8, 0.24);
    this.leftLegPivot.position.set(-0.13, 0.8, 0);
    const leftLegMesh = new THREE.Mesh(legGeom, pantsMat);
    leftLegMesh.position.y = -0.4;
    this.leftLegPivot.add(leftLegMesh);

    this.rightLegPivot.position.set(0.13, 0.8, 0);
    const rightLegMesh = new THREE.Mesh(legGeom, pantsMat);
    rightLegMesh.position.y = -0.4;
    this.rightLegPivot.add(rightLegMesh);

    this.root.add(this.leftLegPivot, this.rightLegPivot, this.upperRoot);

    // Gövde (0.50 × 0.62 × 0.28 m), Y = 0.80..1.42
    const torsoMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.62, 0.28),
      torsoMat
    );
    torsoMesh.position.y = 1.11;
    this.upperRoot.add(torsoMesh);

    // Kafa + Kask (0.36 × 0.38 × 0.36 m)
    this.headPivot.position.set(0, 1.42, 0);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), [
      headSideMat,
      headSideMat,
      headSideMat,
      headSideMat,
      headSideMat,
      headFrontMat,
    ]);
    headMesh.position.y = 0.19;
    this.headPivot.add(headMesh);
    this.upperRoot.add(this.headPivot);

    // Sol & Sağ Kol
    const armGeom = new THREE.BoxGeometry(0.18, 0.6, 0.18);
    this.leftArmPivot.position.set(-0.34, 1.36, 0);
    const leftArmMesh = new THREE.Mesh(armGeom, limbMat);
    leftArmMesh.position.y = -0.26;
    this.leftArmPivot.add(leftArmMesh);
    this.leftArmPivot.rotation.set(1.05, 0, -0.25);

    this.rightArmPivot.position.set(0.34, 1.36, 0);
    const rightArmMesh = new THREE.Mesh(armGeom, limbMat);
    rightArmMesh.position.y = -0.26;
    this.rightArmPivot.add(rightArmMesh);
    this.rightArmPivot.rotation.set(1.15, 0, 0.05);

    // 3P Silah & Ekipman Yuvası
    this.weaponSocket.position.set(0.24, 1.18, -0.36);
    this.weaponMeshes = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
    };
    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      this.weaponMeshes[id].group.visible = id === this.currentWeapon;
      this.weaponSocket.add(this.weaponMeshes[id].group);
    }

    this.knifeMesh = buildKnifeMesh();
    this.knifeMesh.group.scale.setScalar(1.25);
    this.knifeMesh.group.position.set(0.06, -0.02, -0.04);
    this.knifeMesh.group.rotation.set(0.2, 0.1, 0);
    this.knifeMesh.group.visible = false;
    this.weaponSocket.add(this.knifeMesh.group);

    this.grenadeMesh = buildGrenadeMesh(false);
    this.grenadeMesh.group.scale.setScalar(1.35);
    this.grenadeMesh.group.position.set(0.06, 0.0, -0.02);
    this.grenadeMesh.group.visible = false;
    this.weaponSocket.add(this.grenadeMesh.group);

    this.upperRoot.add(this.leftArmPivot, this.rightArmPivot, this.weaponSocket);

    // 2 sn Doğuş Koruması yarı saydam kalkan kutusu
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
    this.root.add(this.shieldMesh);

    if (isTeammate) {
      this.nameplate = createNameplateSprite(nickname, team);
      this.nameplate.position.set(0, 2.1, 0);
      this.root.add(this.nameplate);
    } else {
      this.nameplate = null;
    }
  }

  public setWeapon(weaponId: WeaponId): void {
    this.setEquipment(weaponId, this.currentSlot);
  }

  public setEquipment(weaponId: WeaponId, activeSlot: EquipmentSlot): void {
    if (this.currentWeapon === weaponId && this.currentSlot === activeSlot) return;

    this.weaponMeshes[this.currentWeapon].muzzleFlash.visible = false;
    this.currentWeapon = weaponId;
    this.currentSlot = activeSlot;

    for (const id of ['shotgun', 'rifle', 'smg'] as const) {
      this.weaponMeshes[id].group.visible =
        activeSlot === 'primary' && id === weaponId;
    }
    this.knifeMesh.group.visible = activeSlot === 'knife';
    this.grenadeMesh.group.visible = activeSlot === 'grenade';
  }

  public triggerHitFlash(): void {
    this.hitFlashRemaining = 0.09; // 90 ms
    for (let i = 0; i < this.bodyMaterials.length; i += 1) {
      this.bodyMaterials[i].emissive.setHex(0xffffff);
      this.bodyMaterials[i].emissiveIntensity = 0.65;
    }
  }

  public triggerMuzzleFlash(): void {
    if (this.currentSlot !== 'primary') return;
    this.muzzleFlashRemaining = 0.05;
    const flash = this.weaponMeshes[this.currentWeapon].muzzleFlash;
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
      spawnProtected: boolean;
    }
  ): void {
    this.root.visible = pose.isAlive;
    if (!pose.isAlive) return;

    this.root.position.set(pose.x, pose.y, pose.z);
    this.root.rotation.y = pose.yaw;

    // 120 ms yumuşak eğilme geçişi (1.80m <-> 1.25m)
    const targetCrouch = pose.isCrouching ? 1 : 0;
    const blendStep = Math.min(1, dt / 0.12);
    this.crouchBlend += (targetCrouch - this.crouchBlend) * blendStep;

    const legScaleY = 1 - this.crouchBlend * 0.44;
    this.leftLegPivot.scale.y = legScaleY;
    this.rightLegPivot.scale.y = legScaleY;
    this.leftLegPivot.position.y = 0.8 * legScaleY;
    this.rightLegPivot.position.y = 0.8 * legScaleY;

    // Yürüme / koşma / zıplama bacak ve gövde animasyonu
    let torsoBob = 0;
    if (!pose.isGrounded) {
      this.leftLegPivot.rotation.x = 0.35;
      this.rightLegPivot.rotation.x = -0.25;
    } else if (pose.speedHoriz > 0.35) {
      const isSprint = pose.speedHoriz > 6.3 && !pose.isCrouching;
      const freq = isSprint ? 13 : 9;
      this.walkPhase += dt * freq;
      const amp = (isSprint ? 0.82 : 0.55) * (1 - this.crouchBlend * 0.55);
      const swing = Math.sin(this.walkPhase) * amp;
      this.leftLegPivot.rotation.x = swing + this.crouchBlend * 0.22;
      this.rightLegPivot.rotation.x = -swing - this.crouchBlend * 0.14;
      torsoBob = Math.abs(Math.sin(this.walkPhase)) * 0.03 * (1 - this.crouchBlend * 0.4);
    } else {
      this.leftLegPivot.rotation.x = this.crouchBlend * 0.28;
      this.rightLegPivot.rotation.x = -this.crouchBlend * 0.18;
    }

    this.upperRoot.position.y = -0.55 * this.crouchBlend + torsoBob;
    this.upperRoot.rotation.x = -0.14 * this.crouchBlend;

    // Kafa ve silah nişan pitch takibi (±0.55 rad)
    const clampedHeadPitch = Math.max(-0.55, Math.min(0.55, pose.pitch));
    this.headPivot.rotation.x = clampedHeadPitch;

    // 3P Bıçak savurma kol animasyonu (280 ms: +1.15 -> +2.05 -> +0.85 -> +1.15)
    let rightArmRotX = 1.15 + clampedHeadPitch * 0.5;
    let rightArmRotY = 0;
    let socketRotY = 0;
    if (this.meleeSwingRemaining > 0) {
      this.meleeSwingRemaining = Math.max(0, this.meleeSwingRemaining - dt);
      const p = 1 - this.meleeSwingRemaining / MELEE_3P_SWING_DURATION_SEC;
      if (p < 0.28) {
        const t = p / 0.28;
        rightArmRotX = 1.15 + 0.90 * t;
        rightArmRotY = -0.2 * t;
      } else if (p < 0.65) {
        const t = (p - 0.28) / 0.37;
        rightArmRotX = 2.05 - 1.20 * t;
        rightArmRotY = -0.2 - 0.35 * t;
        socketRotY = 0.75 * t;
      } else {
        const t = (p - 0.65) / 0.35;
        rightArmRotX = 0.85 + 0.30 * t;
        rightArmRotY = -0.55 * (1 - t);
        socketRotY = 0.75 * (1 - t);
      }
    }

    this.weaponSocket.rotation.set(clampedHeadPitch * 0.65, socketRotY, 0);
    this.rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, 0.05);
    this.leftArmPivot.rotation.x = 1.05 + clampedHeadPitch * 0.5;

    // İsim etiketi eğilince aşağı iner
    if (this.nameplate) {
      this.nameplate.position.y = 2.1 - 0.55 * this.crouchBlend;
    }

    // 2 sn doğuş koruması kalkanı
    this.shieldMesh.visible = pose.spawnProtected;
    if (pose.spawnProtected) {
      this.shieldPulse += dt * 7;
      const shieldHeightScale = 1 - this.crouchBlend * 0.29;
      this.shieldMesh.scale.y = shieldHeightScale;
      this.shieldMesh.position.y = 0.95 * shieldHeightScale;
      this.shieldMaterial.opacity = 0.2 + Math.sin(this.shieldPulse) * 0.07;
    }

    // 90 ms hit flash sönümü
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= dt;
      if (this.hitFlashRemaining <= 0) {
        for (let i = 0; i < this.bodyMaterials.length; i += 1) {
          this.bodyMaterials[i].emissive.setHex(0x000000);
          this.bodyMaterials[i].emissiveIntensity = 0;
        }
      }
    }

    // 3P namlu parlaması sönümü
    if (this.muzzleFlashRemaining > 0) {
      this.muzzleFlashRemaining -= dt;
      if (this.muzzleFlashRemaining <= 0) {
        this.weaponMeshes[this.currentWeapon].muzzleFlash.visible = false;
      }
    }
  }

  public dispose(): void {
    disposeObjectTree(this.root);
    if (this.nameplate) {
      this.nameplate.material.map?.dispose();
      this.nameplate.material.dispose();
    }
  }
}
