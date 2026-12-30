import * as THREE from 'three';
import { PLAYER_PHYSICS, type PoligonTarget } from '@breakshooter/shared';
import type { TextureAtlas } from './TextureAtlas.ts';
import { disposeObjectTree } from './WeaponModels.ts';

/**
 * Poligon Modu: 100 HP sabit piksel hedef manken.
 * Vuruşta 90 ms hit flash + üstte ince can çubuğu; 0 HP'de yıkılır, 3 sn sonra yeniden dikilir.
 */
export class PoligonDummy {
  public readonly spec: PoligonTarget;
  public readonly root = new THREE.Group();

  public hp: number;
  public isAlive = true;
  public respawnRemainingSec = 0;

  private readonly bodyPivot = new THREE.Group();
  private readonly hpBarGroup = new THREE.Group();
  private readonly hpFillMesh: THREE.Mesh;
  private readonly hpFillMaterial: THREE.MeshBasicMaterial;
  private readonly flashMaterials: THREE.MeshLambertMaterial[] = [];

  private hitFlashRemaining = 0;
  private fallAngle = 0;

  constructor(spec: PoligonTarget, atlas: TextureAtlas) {
    this.spec = spec;
    this.hp = spec.maxHp;

    this.root.position.set(spec.x, spec.y, spec.z);
    // Poligon başlangıcı (0, 0, -13.5) yönüne bakacak şekilde yönlendir
    const angleToSpawn = Math.atan2(-spec.x, -13.5 - spec.z);
    this.root.rotation.y = angleToSpawn + Math.PI;

    this.root.add(this.bodyPivot);

    const textures = atlas.getDummyTextures();
    const isCrouching = spec.stance === 'crouching';
    const scaleY = isCrouching ? 0.69 : 1.0;

    const baseMat = new THREE.MeshLambertMaterial({ color: 0x4b433f });
    const postMat = new THREE.MeshLambertMaterial({ color: 0x7a5436 });
    const torsoMat = new THREE.MeshLambertMaterial({ map: textures.torso });
    const headMat = new THREE.MeshLambertMaterial({ map: textures.head });
    this.flashMaterials.push(postMat, torsoMat, headMat);

    // Taban plakası (devrilmez)
    const standBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.08, 0.68),
      baseMat
    );
    standBase.position.y = 0.04;
    this.root.add(standBase);

    // Ayak direkleri
    const legH = 0.78 * scaleY;
    const legGeom = new THREE.BoxGeometry(0.18, legH, 0.18);
    const leftLeg = new THREE.Mesh(legGeom, postMat);
    leftLeg.position.set(-0.14, 0.08 + legH / 2, 0);
    const rightLeg = new THREE.Mesh(legGeom, postMat);
    rightLeg.position.set(0.14, 0.08 + legH / 2, 0);

    // Hedef tahtası gövde (0.56 × 0.62 × 0.24 m)
    const torsoH = 0.62 * scaleY;
    const torsoY = 0.08 + legH + torsoH / 2;
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, torsoH, 0.24),
      torsoMat
    );
    torso.position.y = torsoY;

    // Kollar (siluet okunabilirliği)
    const armGeom = new THREE.BoxGeometry(0.14, 0.48 * scaleY, 0.14);
    const leftArm = new THREE.Mesh(armGeom, postMat);
    leftArm.position.set(-0.35, torsoY, 0);
    const rightArm = new THREE.Mesh(armGeom, postMat);
    rightArm.position.set(0.35, torsoY, 0);

    // Kafa
    const headH = 0.34 * scaleY;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, headH, 0.34),
      headMat
    );
    head.position.y = 0.08 + legH + torsoH + headH / 2;

    this.bodyPivot.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);

    // Üstte ince 100 HP can çubuğu (sıfır canvas yeniden çizimi)
    this.hpBarGroup.position.set(0, spec.height + 0.24, 0);
    const barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x1c1818, side: THREE.DoubleSide })
    );
    this.hpFillMaterial = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      side: THREE.DoubleSide,
    });
    this.hpFillMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.06),
      this.hpFillMaterial
    );
    this.hpFillMesh.position.z = 0.005;
    this.hpBarGroup.add(barBg, this.hpFillMesh);
    this.root.add(this.hpBarGroup);
  }

  public applyDamage(damage: number): { destroyed: boolean; remainingHp: number } {
    if (!this.isAlive) {
      return { destroyed: false, remainingHp: 0 };
    }

    this.hp = Math.max(0, this.hp - damage);
    this.hitFlashRemaining = 0.09;
    for (let i = 0; i < this.flashMaterials.length; i += 1) {
      this.flashMaterials[i].emissive.setHex(0xffffff);
      this.flashMaterials[i].emissiveIntensity = 0.72;
    }

    this.syncHpBar();

    if (this.hp <= 0) {
      this.isAlive = false;
      this.respawnRemainingSec = PLAYER_PHYSICS.poligonTargetRespawnSeconds;
      this.hpBarGroup.visible = false;
      return { destroyed: true, remainingHp: 0 };
    }

    return { destroyed: false, remainingHp: this.hp };
  }

  private syncHpBar(): void {
    const ratio = Math.max(0.001, this.hp / this.spec.maxHp);
    this.hpFillMesh.scale.x = ratio;
    this.hpFillMesh.position.x = -(1 - ratio) * 0.35;

    if (this.hp > 60) {
      this.hpFillMaterial.color.setHex(0x4ade80);
    } else if (this.hp > 30) {
      this.hpFillMaterial.color.setHex(0xfbbf24);
    } else {
      this.hpFillMaterial.color.setHex(0xff9088);
    }
  }

  public update(dt: number, cameraWorldPos: THREE.Vector3): void {
    if (this.hitFlashRemaining > 0) {
      this.hitFlashRemaining -= dt;
      if (this.hitFlashRemaining <= 0) {
        for (let i = 0; i < this.flashMaterials.length; i += 1) {
          this.flashMaterials[i].emissive.setHex(0x000000);
          this.flashMaterials[i].emissiveIntensity = 0;
        }
      }
    }

    if (!this.isAlive) {
      this.respawnRemainingSec -= dt;
      // Arkaya devrilme animasyonu
      this.fallAngle = Math.min(Math.PI / 2, this.fallAngle + dt * 9.5);
      this.bodyPivot.rotation.x = this.fallAngle;

      if (this.respawnRemainingSec <= 0) {
        this.isAlive = true;
        this.hp = this.spec.maxHp;
        this.syncHpBar();
        this.hpBarGroup.visible = true;
      }
    } else if (this.fallAngle > 0) {
      // Hızlıca yeniden dikilme
      this.fallAngle = Math.max(0, this.fallAngle - dt * 11.0);
      this.bodyPivot.rotation.x = this.fallAngle;
    }

    // Can çubuğu kameraya döner
    if (this.hpBarGroup.visible) {
      this.hpBarGroup.lookAt(cameraWorldPos);
    }
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      // Can çubuğu asla gölge atmaz veya almaz
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur === this.hpBarGroup) {
          obj.castShadow = false;
          obj.receiveShadow = false;
          return;
        }
        cur = cur.parent;
      }
      obj.castShadow = enabled;
      obj.receiveShadow = enabled;
    });
  }

  public dispose(): void {
    disposeObjectTree(this.root);
  }
}
