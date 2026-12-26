import * as THREE from 'three';
import type { EquipmentSlot, FirearmId, TeamId, WeaponId } from '@breakshooter/shared';
import { evaluateDeathFall3P } from './equipment.ts';
import type { TextureAtlas } from './TextureAtlas.ts';
import {
  buildGrenadeMesh,
  buildKnifeMesh,
  buildWeaponMesh,
  disposeObjectTree,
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
const ALL_FIREARM_IDS: readonly FirearmId[] = ['shotgun', 'rifle', 'smg', 'pistol'] as const;

/**
 * Gerçek insan oranlı (1.80m ayakta / 1.25m eğilirken) eklemli 3D pixel-art karakter.
 * v0.4:
 * - 3P elde Tisaş M1911 + 3 ana silah + Taktik Bıçak + El Bombası
 * - 3.0 sn doğuş koruması kalkanı
 * - 2.20 sn 3P ölümde yere devrilme yaşam döngüsü (0–0.45 devrilme, 0.45–1.85 yerde kalma, 1.85–2.20 kaybolma)
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly team: TeamId;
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
  private readonly bodyMaterials: THREE.MeshLambertMaterial[] = [];
  private readonly weaponMeshes: Record<FirearmId, ReturnType<typeof buildWeaponMesh>>;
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

  // v0.4 3P ölüm devrilme durumu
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
    isBot = false
  ) {
    this.team = team;
    this.isTeammate = isTeammate;
    this.isBot = isBot;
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

    // 3P Silah & Ekipman Yuvası (DESIGN_SYSTEM.md §5.1)
    this.weaponSocket.position.set(0.24, 1.18, -0.36);
    this.weaponMeshes = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
      pistol: buildWeaponMesh('pistol'),
    };
    this.weaponMeshes.pistol.group.scale.setScalar(1.15);
    this.weaponMeshes.pistol.group.position.set(0.04, 0.01, -0.02);

    for (const id of ALL_FIREARM_IDS) {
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
    this.root.add(this.shieldMesh);

    if (isTeammate) {
      this.nameplate = createNameplateSprite(nickname, team, isBot);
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

    // İsim etiketi, elde silah ve kalkan ölüm anında gizlenir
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
    for (let i = 0; i < this.bodyMaterials.length; i += 1) {
      this.bodyMaterials[i].emissive.setHex(0xffffff);
      this.bodyMaterials[i].emissiveIntensity = 0.65;
    }
  }

  public triggerMuzzleFlash(): void {
    if (this.currentSlot !== 'primary' && this.currentSlot !== 'pistol') return;
    this.muzzleFlashRemaining = 0.05;
    const firearmId: FirearmId =
      this.currentSlot === 'pistol' ? 'pistol' : this.currentWeapon;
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
    // 90 ms hit flash sönümü ölüm düşüşünde de temizlenir
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= dt;
      if (this.hitFlashRemaining <= 0) {
        for (let i = 0; i < this.bodyMaterials.length; i += 1) {
          this.bodyMaterials[i].emissive.setHex(0x000000);
          this.bodyMaterials[i].emissiveIntensity = 0;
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

    // Canlıya geçiş: varsa devrilmeyi anında sıfırla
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
      torsoBob = Math.abs(Math.sin(this.walkPhase)) * 0.028 * speedRatio * (1 - this.crouchBlend * 0.4);
    } else {
      this.leftLegPivot.rotation.set(this.crouchBlend * 0.28, 0, 0);
      this.rightLegPivot.rotation.set(-this.crouchBlend * 0.18, 0, 0);
    }

    this.upperRoot.position.y = -0.55 * this.crouchBlend + torsoBob;
    this.upperRoot.rotation.x = -0.14 * this.crouchBlend;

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
      this.nameplate.position.y = 2.1 - 0.55 * this.crouchBlend;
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
    disposeObjectTree(this.root);
    if (this.nameplate) {
      this.nameplate.material.map?.dispose();
      this.nameplate.material.dispose();
    }
  }
}
