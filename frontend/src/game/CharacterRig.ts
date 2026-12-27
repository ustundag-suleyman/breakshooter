import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  DEFAULT_OPERATOR_ID,
  type EquipmentSlot,
  type FirearmId,
  type OperatorId,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { evaluateDeathFall3P } from './equipment.ts';
import type { CharacterSkinTextures, TextureAtlas } from './TextureAtlas.ts';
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
const ALL_FIREARM_IDS: readonly FirearmId[] = [
  'shotgun',
  'rifle',
  'smg',
  'sniper',
  'pistol',
] as const;

type RigBodyMaterial = THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;

interface TrackedMaterial {
  material: RigBodyMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
}

const KAPLAN_ROUNDED_SEGMENTS = 3;

/**
 * Gerçek insan oranlı (1.80m ayakta / 1.25m eğilirken) eklemli 3D pixel-art operatör rig'i.
 * v1.3.0:
 * - 4 benzersiz 3D operatör (Kaplan miğferli, Tilki saç+kulaklık/mikrofon, Kurt bandana+bağcık+açık kol, Şahin bere+sakal+ağır omuzluk)
 * - Katmanlı 3D hücum yeleği, 3'lü şarjör cebi, omuzluk, dizlik, taktik bot & 32×32 dijital kamuflaj
 * - 3P elde Barrett M82 (sniper) dahil tüm 5 ateşli silah + Taktik Bıçak + El Bombası
 * - 3.0 sn doğuş koruması kalkanı & 2.20 sn 3P ölümde yere devrilme
 */
export class CharacterRig {
  public readonly root = new THREE.Group();
  public readonly team: TeamId;
  public readonly operatorId: OperatorId;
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
  private readonly trackedMaterials: TrackedMaterial[] = [];
  private readonly weaponMeshes: Record<FirearmId, ReturnType<typeof buildWeaponMesh>>;
  private readonly knifeMesh: ReturnType<typeof buildKnifeMesh>;
  private readonly grenadeMesh: ReturnType<typeof buildGrenadeMesh>;
  private readonly nameplate: THREE.Sprite | null;
  private bandanaTailLeft: THREE.Mesh | null = null;
  private bandanaTailRight: THREE.Mesh | null = null;

  private currentWeapon: WeaponId = 'rifle';
  private currentSlot: EquipmentSlot = 'primary';
  private crouchBlend = 0;
  private walkPhase = 0;
  private hitFlashRemaining = 0;
  private muzzleFlashRemaining = 0;
  private meleeSwingRemaining = 0;
  private shieldPulse = 0;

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
    operatorId: OperatorId = DEFAULT_OPERATOR_ID
  ) {
    this.team = team;
    this.operatorId = operatorId;
    this.isTeammate = isTeammate;
    this.isBot = isBot;
    const skin = atlas.getTeamSkin(team, operatorId);

    const isRed = team === 'red';
    const accentHex = isRed ? 0xda463e : 0x3b82f6;
    const rimEmissiveHex = isRed ? 0x351414 : 0x12223c;
    const vestHex = isRed ? 0x363b38 : 0x2e3b3e;
    const vestDarkHex = isRed ? 0x232826 : 0x1e282b;
    const gearDarkHex = 0x1b2028;
    const gearMidHex = 0x373f4d;

    if (operatorId === 'kaplan') {
      this.buildKaplanSoftBody(skin, {
        accentHex,
        rimEmissiveHex,
        vestHex,
        vestDarkHex,
        gearDarkHex,
        gearMidHex,
      });
    } else {
      const makeBodyMat = (
        map: THREE.CanvasTexture,
        emissiveHex = rimEmissiveHex,
        emissiveIntensity = 0.09
      ) => {
        const mat = new THREE.MeshLambertMaterial({
          map,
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

      const makeColorMat = (
        colorHex: number,
        emissiveHex = rimEmissiveHex,
        emissiveIntensity = 0.08
      ) => {
        const mat = new THREE.MeshLambertMaterial({
          color: colorHex,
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

      const addGearBox = (
        parent: THREE.Object3D,
        w: number,
        h: number,
        d: number,
        mat: THREE.MeshLambertMaterial,
        x: number,
        y: number,
        z: number,
        rotX = 0,
        rotY = 0,
        rotZ = 0
      ): THREE.Mesh => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, y, z);
        mesh.rotation.set(rotX, rotY, rotZ);
        parent.add(mesh);
        return mesh;
      };

      const pantsMat = makeBodyMat(skin.pants);
      const torsoMat = makeBodyMat(skin.torso);
      const limbMat = makeBodyMat(skin.limb);
      const headSideMat = makeBodyMat(skin.headSide, 0x1a1412, 0.08);
      const headFrontMat = makeBodyMat(skin.headFront, 0x1f1713, 0.1);

      const vestMat = makeColorMat(vestHex);
      const vestDarkMat = makeColorMat(vestDarkHex);
      const gearDarkMat = makeColorMat(gearDarkHex);
      const gearMidMat = makeColorMat(gearMidHex);
      const accentMat = makeColorMat(accentHex, accentHex, 0.24);

      // Sol & Sağ Bacak (0.22 × 0.80 × 0.24 m), pivot Y = 0.80 + 3D dizlik + ağır taktik bot
      const legGeom = new THREE.BoxGeometry(0.22, 0.8, 0.24);
      this.leftLegPivot.position.set(-0.13, 0.8, 0);
      const leftLegMesh = new THREE.Mesh(legGeom, pantsMat);
      leftLegMesh.position.y = -0.4;
      this.leftLegPivot.add(leftLegMesh);
      addGearBox(this.leftLegPivot, 0.16, 0.14, 0.05, gearDarkMat, 0, -0.34, -0.13); // dizlik
      addGearBox(this.leftLegPivot, 0.24, 0.16, 0.29, gearDarkMat, 0, -0.72, -0.02); // bot

      this.rightLegPivot.position.set(0.13, 0.8, 0);
      const rightLegMesh = new THREE.Mesh(legGeom, pantsMat);
      rightLegMesh.position.y = -0.4;
      this.rightLegPivot.add(rightLegMesh);
      addGearBox(this.rightLegPivot, 0.16, 0.14, 0.05, gearDarkMat, 0, -0.34, -0.13); // dizlik
      addGearBox(this.rightLegPivot, 0.24, 0.16, 0.29, gearDarkMat, 0, -0.72, -0.02); // bot

      this.root.add(this.leftLegPivot, this.rightLegPivot, this.upperRoot);

      // Ana Gövde (0.50 × 0.62 × 0.28 m), Y = 0.80..1.42
      const torsoMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.62, 0.28),
        torsoMat
      );
      torsoMesh.position.y = 1.11;
      this.upperRoot.add(torsoMesh);

      // Katmanlı 3D Hücum Yeleği + 3'lü Şarjör Cepleri + Sırt Plakası + Takım Göğüs Şeridi
      const vestDepth = operatorId === 'tilki' ? 0.31 : operatorId === 'sahin' ? 0.36 : 0.34;
      const vestWidth = operatorId === 'tilki' ? 0.48 : operatorId === 'sahin' ? 0.56 : 0.53;
      const vestHeight = operatorId === 'tilki' ? 0.44 : 0.49;
      addGearBox(this.upperRoot, vestWidth, vestHeight, vestDepth, vestMat, 0, 1.14, 0);
      // Ön göğüs takım şeridi
      addGearBox(
        this.upperRoot,
        0.34,
        0.055,
        0.025,
        accentMat,
        0,
        1.29,
        -(vestDepth / 2 + 0.01)
      );
      // Sırt takım şeridi
      addGearBox(
        this.upperRoot,
        0.32,
        0.055,
        0.025,
        accentMat,
        0,
        1.28,
        vestDepth / 2 + 0.01
      );
      // 3'lü çıkıntılı ön şarjör cepleri
      for (let i = -1; i <= 1; i += 1) {
        addGearBox(
          this.upperRoot,
          0.105,
          0.15,
          0.055,
          vestDarkMat,
          i * 0.135,
          1.03,
          -(vestDepth / 2 + 0.026)
        );
      }
      // Şahin için ekstra ağır zırhlı göğüs plakası
      if (operatorId === 'sahin') {
        addGearBox(this.upperRoot, 0.46, 0.2, 0.05, gearMidMat, 0, 1.24, -(vestDepth / 2 + 0.02));
      }

      // Kafa (0.34 × 0.34 × 0.34 m) — 1.42..1.76 m (aksesuarla tam 1.80 m sınırında)
      this.headPivot.position.set(0, 1.42, 0);
      const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), [
        headSideMat,
        headSideMat,
        headSideMat,
        headSideMat,
        headSideMat,
        headFrontMat,
      ]);
      headMesh.position.y = 0.17;
      this.headPivot.add(headMesh);

      // Tilki / Kurt / Şahin 3D Baş / Yüz Aksesuarları
      if (operatorId === 'tilki') {
        // Tilki: Miğfersiz 3D kısa dik piksel saç + aktif kulaklıklar + kafa bandı + boom mikrofon
        const hairDarkMat = makeColorMat(0x2a221e);
        const hairHiMat = makeColorMat(0x42352e);
        addGearBox(this.headPivot, 0.35, 0.08, 0.35, hairDarkMat, 0, 0.35, 0.01);
        addGearBox(this.headPivot, 0.1, 0.06, 0.22, hairHiMat, -0.09, 0.395, -0.02, 0.18);
        addGearBox(this.headPivot, 0.1, 0.07, 0.24, hairDarkMat, 0.01, 0.4, -0.01, 0.1);
        addGearBox(this.headPivot, 0.09, 0.055, 0.2, hairHiMat, 0.1, 0.39, -0.02, 0.15);
        // Kafa bandı + iki kulak kapsülü
        addGearBox(this.headPivot, 0.39, 0.035, 0.05, gearMidMat, 0, 0.38, 0.02);
        addGearBox(this.headPivot, 0.065, 0.14, 0.12, gearDarkMat, -0.195, 0.19, 0.02);
        addGearBox(this.headPivot, 0.025, 0.08, 0.07, accentMat, -0.22, 0.19, 0.02);
        addGearBox(this.headPivot, 0.065, 0.14, 0.12, gearDarkMat, 0.195, 0.19, 0.02);
        addGearBox(this.headPivot, 0.025, 0.08, 0.07, accentMat, 0.22, 0.19, 0.02);
        // Sol yanaktan ağza uzanan ince boom mikrofon
        addGearBox(this.headPivot, 0.025, 0.025, 0.2, gearDarkMat, -0.18, 0.1, -0.1);
        addGearBox(this.headPivot, 0.12, 0.025, 0.025, gearMidMat, -0.12, 0.09, -0.19);
      } else if (operatorId === 'kurt') {
        // Kurt: Alnı saran takım renginde 3D bandana + arkadan sarkan 2 bağcık + dağınık üst saç
        const hairMat = makeColorMat(0x1f1916);
        addGearBox(this.headPivot, 0.35, 0.07, 0.35, hairMat, 0, 0.35, 0.01);
        addGearBox(this.headPivot, 0.38, 0.075, 0.38, accentMat, 0, 0.275, 0); // alın bandanası
        // Ense arkasından serbest sarkan 2 bağcık (update içinde hafif salınır)
        this.bandanaTailLeft = addGearBox(
          this.headPivot,
          0.045,
          0.24,
          0.035,
          accentMat,
          -0.055,
          0.16,
          0.215,
          0.26,
          0,
          -0.12
        );
        this.bandanaTailRight = addGearBox(
          this.headPivot,
          0.045,
          0.28,
          0.035,
          accentMat,
          0.055,
          0.14,
          0.215,
          0.32,
          0,
          0.14
        );
      } else if (operatorId === 'sahin') {
        // Şahin: Yana yatık 3D taktik bere + takım şeridi + metalik rozet + çıkıntılı 3D gür sakal/bıyık
        const beretMat = makeColorMat(0x262b34);
        const badgeMat = makeColorMat(0xfbbf24, 0xfbbf24, 0.2);
        const beardMat = makeColorMat(0x3a2c22);
        const beardHiMat = makeColorMat(0x524034);
        // Yana yatık bere
        addGearBox(this.headPivot, 0.37, 0.045, 0.37, accentMat, 0, 0.31, 0); // bere bandı
        addGearBox(this.headPivot, 0.41, 0.1, 0.39, beretMat, 0.035, 0.365, 0.01, 0, 0, -0.14);
        addGearBox(this.headPivot, 0.055, 0.055, 0.02, badgeMat, -0.06, 0.35, -0.195); // rozet
        // Gür çıkıntılı 3D piksel sakal & bıyık
        addGearBox(this.headPivot, 0.355, 0.12, 0.07, beardMat, 0, 0.06, -0.165); // ana sakal
        addGearBox(this.headPivot, 0.24, 0.06, 0.065, beardMat, 0, -0.01, -0.16); // çene ucu
        addGearBox(this.headPivot, 0.22, 0.04, 0.03, beardHiMat, 0, 0.115, -0.19); // bıyık
      }

      this.upperRoot.add(this.headPivot);

      // Sol & Sağ Kol + Omuzluklar (Şahin'de ekstra kalın, Tilki'de hafif, Kurt'ta açık kaslı kol)
      const armGeom = new THREE.BoxGeometry(0.18, 0.6, 0.18);
      const padW = operatorId === 'sahin' ? 0.25 : operatorId === 'tilki' ? 0.19 : 0.22;
      const padH = operatorId === 'sahin' ? 0.2 : operatorId === 'tilki' ? 0.13 : 0.17;
      const padD = operatorId === 'sahin' ? 0.25 : 0.22;

      this.leftArmPivot.position.set(-0.34, 1.36, 0);
      const leftArmMesh = new THREE.Mesh(armGeom, limbMat);
      leftArmMesh.position.y = -0.26;
      this.leftArmPivot.add(leftArmMesh);
      if (operatorId !== 'kurt') {
        addGearBox(this.leftArmPivot, padW, padH, padD, gearMidMat, -0.01, -0.03, 0);
        addGearBox(this.leftArmPivot, padW + 0.01, 0.04, padD + 0.01, accentMat, -0.01, -0.14, 0);
      } else {
        addGearBox(this.leftArmPivot, 0.2, 0.05, 0.2, accentMat, 0, -0.12, 0);
      }
      this.leftArmPivot.rotation.set(1.05, 0, -0.25);

      this.rightArmPivot.position.set(0.34, 1.36, 0);
      const rightArmMesh = new THREE.Mesh(armGeom, limbMat);
      rightArmMesh.position.y = -0.26;
      this.rightArmPivot.add(rightArmMesh);
      if (operatorId !== 'kurt') {
        addGearBox(this.rightArmPivot, padW, padH, padD, gearMidMat, 0.01, -0.03, 0);
        addGearBox(this.rightArmPivot, padW + 0.01, 0.04, padD + 0.01, accentMat, 0.01, -0.14, 0);
      } else {
        addGearBox(this.rightArmPivot, 0.2, 0.05, 0.2, accentMat, 0, -0.12, 0);
      }
      this.rightArmPivot.rotation.set(1.15, 0, 0.05);
    }

    // 3P Silah & Ekipman Yuvası (DESIGN_SYSTEM.md §5.1 — Barrett M82 dahil)
    this.weaponSocket.position.set(0.24, 1.18, -0.36);
    this.weaponMeshes = {
      shotgun: buildWeaponMesh('shotgun'),
      rifle: buildWeaponMesh('rifle'),
      smg: buildWeaponMesh('smg'),
      sniper: buildWeaponMesh('sniper'),
      pistol: buildWeaponMesh('pistol'),
    };
    this.weaponMeshes.pistol.group.scale.setScalar(1.15);
    this.weaponMeshes.pistol.group.position.set(0.04, 0.01, -0.02);
    this.weaponMeshes.sniper.group.scale.setScalar(0.95);
    this.weaponMeshes.sniper.group.position.set(0, 0.01, -0.04);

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

  /**
   * Yalnızca Kaplan operatörü için köşeleri yuvarlatılmış, kavisli yumuşak 3D prototip gövde.
   * Mevcut 1.80m / 1.25m oranlarını, tüm pivotları ve NearestFilter piksel-art kamuflaj dokularını korur;
   * kesinlikle siyah outline / kontur kullanmaz.
   */
  private buildKaplanSoftBody(
    skin: CharacterSkinTextures,
    palette: {
      accentHex: number;
      rimEmissiveHex: number;
      vestHex: number;
      vestDarkHex: number;
      gearDarkHex: number;
      gearMidHex: number;
    }
  ): void {
    const { accentHex, rimEmissiveHex, vestHex, vestDarkHex, gearDarkHex, gearMidHex } = palette;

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

    const addRoundedPart = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      radius: number,
      mat: THREE.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      rotX = 0,
      rotY = 0,
      rotZ = 0
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(
        new RoundedBoxGeometry(w, h, d, KAPLAN_ROUNDED_SEGMENTS, radius),
        mat
      );
      mesh.position.set(x, y, z);
      mesh.rotation.set(rotX, rotY, rotZ);
      parent.add(mesh);
      return mesh;
    };

    const addMesh = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      mat: THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[],
      x: number,
      y: number,
      z: number,
      rotX = 0,
      rotY = 0,
      rotZ = 0,
      scaleX = 1,
      scaleY = 1,
      scaleZ = 1
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rotX, rotY, rotZ);
      if (scaleX !== 1 || scaleY !== 1 || scaleZ !== 1) {
        mesh.scale.set(scaleX, scaleY, scaleZ);
      }
      parent.add(mesh);
      return mesh;
    };

    // Malzemeler: kumaş/kamuflaj (0.82/0.06), zırh/miğfer/bot (0.58/0.18), gözlük camı (0.18/0.45), takım vurgusu (0.48/0.12)
    const pantsMat = makeTexturedStdMat(skin.pants, 0.82, 0.06);
    const torsoMat = makeTexturedStdMat(skin.torso, 0.82, 0.06);
    const limbMat = makeTexturedStdMat(skin.limb, 0.82, 0.06);
    const headSideMat = makeTexturedStdMat(skin.headSide, 0.82, 0.06, 0x1a1412, 0.08);
    const headFrontMat = makeTexturedStdMat(skin.headFront, 0.82, 0.06, 0x1f1713, 0.1);

    const neckSkinMat = makeColorStdMat(0xd6966a, 0.82, 0.06, 0x1a1412, 0.08);
    const vestMat = makeColorStdMat(vestHex, 0.82, 0.06);
    const vestHiMat = makeColorStdMat(this.team === 'red' ? 0x434a46 : 0x39494d, 0.82, 0.06);
    const vestDarkMat = makeColorStdMat(vestDarkHex, 0.82, 0.06);
    const helmetMat = makeColorStdMat(0x2f383f, 0.58, 0.18);
    const helmetHiMat = makeColorStdMat(0x45515c, 0.58, 0.18);
    const gearDarkMat = makeColorStdMat(gearDarkHex, 0.58, 0.18);
    const gearMidMat = makeColorStdMat(gearMidHex, 0.58, 0.18);
    const bootSoleMat = makeColorStdMat(0x12161c, 0.58, 0.18);
    const buckleMetalMat = makeColorStdMat(0x7c8796, 0.42, 0.48);
    const goggleLensMat = makeColorStdMat(0x2c3846, 0.18, 0.45, 0x0f1824, 0.1);
    const gloveMat = makeColorStdMat(0x1a1f27, 0.72, 0.12);
    const accentMat = makeColorStdMat(accentHex, 0.48, 0.12, accentHex, 0.24);

    // 1. Sol & Sağ Bacaklar (0.22 × 0.80 × 0.24 m, mevcut pivotlar Y = 0.80)
    const buildLeg = (pivot: THREE.Group, side: -1 | 1): void => {
      pivot.position.set(side * 0.13, 0.8, 0);
      // Yuvarlatılmış uyluk & baldır
      addRoundedPart(pivot, 0.215, 0.4, 0.235, 0.042, pantsMat, 0, -0.2, 0);
      addRoundedPart(pivot, 0.195, 0.32, 0.215, 0.038, pantsMat, 0, -0.52, 0.004);
      // Yumuşak kavisli dizlik + diz kayışı
      addRoundedPart(pivot, 0.16, 0.135, 0.055, 0.022, gearDarkMat, 0, -0.36, -0.118);
      addRoundedPart(pivot, 0.122, 0.092, 0.026, 0.012, gearMidMat, 0, -0.36, -0.136);
      addRoundedPart(pivot, 0.208, 0.032, 0.225, 0.01, gearDarkMat, 0, -0.36, 0);

      if (side === 1) {
        // Sağ uylukta küçük taktik kılıf & bacak kayışı
        addRoundedPart(pivot, 0.232, 0.036, 0.248, 0.012, gearDarkMat, 0, -0.2, 0);
        addRoundedPart(pivot, 0.058, 0.17, 0.11, 0.018, vestDarkMat, 0.122, -0.21, -0.01, 0, 0, -0.04);
        addRoundedPart(pivot, 0.022, 0.045, 0.045, 0.008, gearMidMat, 0.145, -0.17, -0.01);
      } else {
        // Sol uylukta küçük yan cep
        addRoundedPart(pivot, 0.048, 0.13, 0.115, 0.016, vestDarkMat, -0.118, -0.24, 0.01);
      }

      // Yuvarlatılmış burunlu taktik bot + dış taban (Y = -0.64..-0.80)
      addRoundedPart(pivot, 0.215, 0.135, 0.255, 0.034, gearDarkMat, 0, -0.71, -0.015);
      addMesh(
        pivot,
        new THREE.SphereGeometry(0.095, 12, 8),
        gearDarkMat,
        0,
        -0.735,
        -0.105,
        0,
        0,
        0,
        1.06,
        0.56,
        0.92
      );
      addRoundedPart(pivot, 0.228, 0.045, 0.295, 0.014, bootSoleMat, 0, -0.778, -0.022);
    };

    buildLeg(this.leftLegPivot, -1);
    buildLeg(this.rightLegPivot, 1);
    this.root.add(this.leftLegPivot, this.rightLegPivot, this.upperRoot);

    // 2. Gövde & Hücum Yeleği (0.50 × 0.62 × 0.28 m, Y = 0.80..1.42)
    addRoundedPart(this.upperRoot, 0.5, 0.62, 0.28, 0.055, torsoMat, 0, 1.11, 0);
    // Yuvarlatılmış hücum yeleği + ön/arka balistik plakalar
    addRoundedPart(this.upperRoot, 0.525, 0.45, 0.335, 0.052, vestMat, 0, 1.14, 0);
    addRoundedPart(this.upperRoot, 0.36, 0.24, 0.045, 0.018, vestHiMat, 0, 1.21, -0.168);
    addRoundedPart(this.upperRoot, 0.36, 0.3, 0.045, 0.018, vestDarkMat, 0, 1.18, 0.168);
    // Yuvarlatılmış omuz askıları
    addRoundedPart(this.upperRoot, 0.095, 0.14, 0.33, 0.028, vestDarkMat, -0.165, 1.375, 0);
    addRoundedPart(this.upperRoot, 0.095, 0.14, 0.33, 0.028, vestDarkMat, 0.165, 1.375, 0);
    // Ön & arka takım şeritleri
    addRoundedPart(this.upperRoot, 0.31, 0.052, 0.026, 0.01, accentMat, 0, 1.29, -0.188);
    addRoundedPart(this.upperRoot, 0.3, 0.052, 0.026, 0.01, accentMat, 0, 1.28, 0.188);
    // 3'lü yuvarlatılmış ön şarjör cepleri + üst kapaklar
    for (let i = -1; i <= 1; i += 1) {
      addRoundedPart(
        this.upperRoot,
        0.102,
        0.148,
        0.062,
        0.018,
        vestDarkMat,
        i * 0.128,
        1.035,
        -0.186
      );
      addRoundedPart(
        this.upperRoot,
        0.094,
        0.042,
        0.068,
        0.012,
        vestMat,
        i * 0.128,
        1.095,
        -0.188
      );
    }
    // Bel kemeri + yuvarlatılmış metal toka + yan bel çantaları
    addRoundedPart(this.upperRoot, 0.535, 0.068, 0.315, 0.02, gearDarkMat, 0, 0.855, 0);
    addRoundedPart(this.upperRoot, 0.11, 0.076, 0.036, 0.012, buckleMetalMat, 0, 0.855, -0.158);
    addRoundedPart(this.upperRoot, 0.052, 0.042, 0.042, 0.008, gearDarkMat, 0, 0.855, -0.16);
    addRoundedPart(this.upperRoot, 0.072, 0.125, 0.14, 0.022, vestDarkMat, -0.282, 0.9, 0.015);
    addRoundedPart(this.upperRoot, 0.06, 0.105, 0.11, 0.018, vestDarkMat, 0.278, 0.9, 0.03);

    // Kısa silindirik ten rengi boyun + koyu yaka halkası
    addMesh(
      this.upperRoot,
      new THREE.CylinderGeometry(0.125, 0.145, 0.055, 14),
      gearDarkMat,
      0,
      1.425,
      0
    );
    addMesh(
      this.upperRoot,
      new THREE.CylinderGeometry(0.092, 0.102, 0.09, 14),
      neckSkinMat,
      0,
      1.455,
      0
    );

    // 3. Kafa (0.34 × 0.34 × 0.34 m) + Kavisli Miğfer, Gözlük, Kulaklık, Çene Kayışı & Boom Mikrofon
    this.headPivot.position.set(0, 1.42, 0);
    addMesh(
      this.headPivot,
      new RoundedBoxGeometry(0.34, 0.34, 0.34, KAPLAN_ROUNDED_SEGMENTS, 0.058),
      [headSideMat, headSideMat, headSideMat, headSideMat, headSideMat, headFrontMat],
      0,
      0.17,
      0
    );

    // Kavisli / oval miğfer kubbesi (1.80m sınırında: 1.42 + 0.222 + 0.228*0.72 ≈ 1.806m)
    addMesh(
      this.headPivot,
      new THREE.SphereGeometry(0.228, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      helmetMat,
      0,
      0.222,
      0.012,
      0,
      0,
      0,
      0.96,
      0.72,
      1.03
    );
    // Alt miğfer çemberi + yan/arka korumalar + üst sırt + yumuşak takım şeridi
    addRoundedPart(this.headPivot, 0.39, 0.058, 0.395, 0.026, helmetMat, 0, 0.258, 0.012);
    addRoundedPart(this.headPivot, 0.048, 0.135, 0.24, 0.02, helmetMat, -0.186, 0.225, 0.04);
    addRoundedPart(this.headPivot, 0.048, 0.135, 0.24, 0.02, helmetMat, 0.186, 0.225, 0.04);
    addRoundedPart(this.headPivot, 0.37, 0.135, 0.068, 0.026, helmetMat, 0, 0.22, 0.178);
    addRoundedPart(this.headPivot, 0.115, 0.032, 0.34, 0.014, helmetHiMat, 0, 0.372, 0.014);
    addRoundedPart(this.headPivot, 0.404, 0.032, 0.408, 0.014, accentMat, 0, 0.285, 0.012);

    // Alında yuvarlatılmış çerçeveli taktik gözlük + hafif parlak füme cam vizör + yan kayışlar
    addRoundedPart(this.headPivot, 0.325, 0.102, 0.072, 0.026, gearDarkMat, 0, 0.312, -0.182, -0.14);
    addRoundedPart(this.headPivot, 0.046, 0.048, 0.078, 0.012, gearMidMat, 0, 0.286, -0.188, -0.14);
    addRoundedPart(this.headPivot, 0.282, 0.072, 0.042, 0.018, goggleLensMat, 0, 0.314, -0.204, -0.14);
    addRoundedPart(this.headPivot, 0.024, 0.044, 0.26, 0.01, gearDarkMat, -0.194, 0.3, -0.03);
    addRoundedPart(this.headPivot, 0.024, 0.044, 0.26, 0.01, gearDarkMat, 0.194, 0.3, -0.03);
    // İnce kavisli siperlik
    addRoundedPart(this.headPivot, 0.365, 0.028, 0.088, 0.012, gearDarkMat, 0, 0.252, -0.198, 0.08);

    // İki yanda yuvarlatılmış kulak koruyucular
    addRoundedPart(this.headPivot, 0.068, 0.135, 0.115, 0.026, gearDarkMat, -0.194, 0.165, 0.02);
    addRoundedPart(this.headPivot, 0.022, 0.078, 0.068, 0.009, gearMidMat, -0.22, 0.165, 0.02);
    addRoundedPart(this.headPivot, 0.068, 0.135, 0.115, 0.026, gearDarkMat, 0.194, 0.165, 0.02);
    addRoundedPart(this.headPivot, 0.022, 0.078, 0.068, 0.009, gearMidMat, 0.22, 0.165, 0.02);

    // Yumuşak çene kayışı + alt çene pedi
    addRoundedPart(this.headPivot, 0.026, 0.175, 0.036, 0.01, gearDarkMat, -0.168, 0.084, -0.082, 0.65);
    addRoundedPart(this.headPivot, 0.026, 0.175, 0.036, 0.01, gearDarkMat, 0.168, 0.084, -0.082, 0.65);
    addRoundedPart(this.headPivot, 0.185, 0.034, 0.052, 0.014, gearDarkMat, 0, 0.012, -0.158);

    // Sol yanaktan öne uzanan ince boom mikrofon + kapsül ucu
    addMesh(
      this.headPivot,
      new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8),
      gearDarkMat,
      -0.185,
      0.092,
      -0.072,
      Math.PI / 2 - 0.28,
      0,
      -0.1
    );
    addMesh(
      this.headPivot,
      new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8),
      gearDarkMat,
      -0.128,
      0.068,
      -0.162,
      0,
      0.22,
      Math.PI / 2
    );
    addMesh(
      this.headPivot,
      new THREE.CapsuleGeometry(0.014, 0.018, 4, 8),
      gearMidMat,
      -0.072,
      0.068,
      -0.174,
      0,
      0,
      Math.PI / 2
    );

    this.upperRoot.add(this.headPivot);

    // 4. Sol & Sağ Kollar (0.18 × 0.60 × 0.18 m, mevcut pivotlar altında)
    const buildArm = (pivot: THREE.Group, side: -1 | 1): void => {
      pivot.position.set(side * 0.34, 1.36, 0);
      // Yuvarlatılmış omuzluk pedi + takım şeridi
      addRoundedPart(pivot, 0.22, 0.175, 0.22, 0.045, gearMidMat, side * 0.01, -0.03, 0);
      addRoundedPart(pivot, 0.23, 0.042, 0.23, 0.016, accentMat, side * 0.01, -0.132, 0);
      // Üst kol
      addRoundedPart(pivot, 0.172, 0.26, 0.172, 0.042, limbMat, 0, -0.145, 0);
      // Yuvarlak dirsek bağlantısı
      addMesh(pivot, new THREE.SphereGeometry(0.082, 12, 10), gearDarkMat, 0, -0.285, 0.006);
      // Hafif doğal kırılımlı önkol + eldivenli el parçası
      const forearmGroup = new THREE.Group();
      forearmGroup.position.set(0, -0.285, 0);
      forearmGroup.rotation.set(side === -1 ? 0.14 : 0.12, 0, side === -1 ? 0.08 : -0.05);
      addRoundedPart(forearmGroup, 0.156, 0.2, 0.156, 0.038, limbMat, 0, -0.105, 0);
      addRoundedPart(forearmGroup, 0.164, 0.038, 0.164, 0.014, gearMidMat, 0, -0.195, 0);
      addRoundedPart(forearmGroup, 0.142, 0.115, 0.145, 0.034, gloveMat, 0, -0.258, -0.004);
      addRoundedPart(
        forearmGroup,
        0.048,
        0.06,
        0.052,
        0.016,
        gloveMat,
        -side * 0.064,
        -0.242,
        -0.032
      );
      pivot.add(forearmGroup);
    };

    buildArm(this.leftArmPivot, -1);
    this.leftArmPivot.rotation.set(1.05, 0, -0.25);

    buildArm(this.rightArmPivot, 1);
    this.rightArmPivot.rotation.set(1.15, 0, 0.05);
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
    // 90 ms hit flash sönümü ölüm düşüşünde de baz emissive değerlerine döner
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= dt;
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
      torsoBob =
        Math.abs(Math.sin(this.walkPhase)) * 0.028 * speedRatio * (1 - this.crouchBlend * 0.4);
    } else {
      this.leftLegPivot.rotation.set(this.crouchBlend * 0.28, 0, 0);
      this.rightLegPivot.rotation.set(-this.crouchBlend * 0.18, 0, 0);
    }

    // Kurt bandana bağcıkları hareketle hafif salınır
    if (this.bandanaTailLeft && this.bandanaTailRight) {
      const moveRatio = Math.min(1, pose.speedHoriz / 5.5);
      const sway = Math.sin(this.walkPhase * 1.1) * 0.16 * moveRatio;
      const lift = 0.26 + 0.28 * moveRatio;
      this.bandanaTailLeft.rotation.set(lift + sway, 0, -0.12 - sway * 0.4);
      this.bandanaTailRight.rotation.set(lift + 0.06 - sway, 0, 0.14 + sway * 0.4);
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
