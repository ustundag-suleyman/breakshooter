import * as THREE from 'three';
import type { FirearmId, Vec3 } from '@breakshooter/shared';

interface TracerSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  remainingSec: number;
  totalSec: number;
}

interface SparkSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  remainingSec: number;
  totalSec: number;
  vx: number;
  vy: number;
  vz: number;
}

interface ExplosionFlashSlot {
  coreMesh: THREE.Mesh;
  coreMaterial: THREE.MeshBasicMaterial;
  outerMesh: THREE.Mesh;
  outerMaterial: THREE.MeshBasicMaterial;
  active: boolean;
  remainingSec: number;
  totalSec: number;
}

interface SmokeSlot {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  remainingSec: number;
  totalSec: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
}

const TRACER_POOL_SIZE = 48;
const SPARK_POOL_SIZE = 128;
const EXPLOSION_FLASH_POOL_SIZE = 8;
const SMOKE_POOL_SIZE = 32;
const SPARK_GRAVITY = 14.0;

/**
 * Sabit boyutlu nesne havuzu (Object Pooling):
 * Mermi izi (tracer), piksel kıvılcım, bomba patlama flaşı ve piksel duman blokları için
 * oyun döngüsünde SIFIR yeni Vector3 / Quaternion / Mesh tahsisi yapar.
 */
export class EffectsPool {
  public readonly group = new THREE.Group();

  private readonly unitBoxGeometry: THREE.BoxGeometry;
  private readonly sparkGeometry: THREE.BoxGeometry;
  private readonly smokeGeometry: THREE.BoxGeometry;
  private readonly tracers: TracerSlot[] = [];
  private readonly sparks: SparkSlot[] = [];
  private readonly explosionFlashes: ExplosionFlashSlot[] = [];
  private readonly smokes: SmokeSlot[] = [];
  private tracerCursor = 0;
  private sparkCursor = 0;
  private flashCursor = 0;
  private smokeCursor = 0;

  // Paylaşımlı geçici matematik nesneleri (GC sıfır)
  private readonly tmpStart = new THREE.Vector3();
  private readonly tmpEnd = new THREE.Vector3();
  private readonly tmpMid = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly unitZ = new THREE.Vector3(0, 0, 1);

  constructor() {
    this.group.name = 'pooled_effects';
    this.unitBoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.sparkGeometry = new THREE.BoxGeometry(0.065, 0.065, 0.065);
    this.smokeGeometry = new THREE.BoxGeometry(0.24, 0.24, 0.24);

    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.unitBoxGeometry, material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.tracers.push({
        mesh,
        material,
        active: false,
        remainingSec: 0,
        totalSec: 0.08,
      });
    }

    for (let i = 0; i < SPARK_POOL_SIZE; i += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sparkGeometry, material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.sparks.push({
        mesh,
        material,
        active: false,
        remainingSec: 0,
        totalSec: 0.26,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }

    for (let i = 0; i < EXPLOSION_FLASH_POOL_SIZE; i += 1) {
      const coreMaterial = new THREE.MeshBasicMaterial({
        color: 0xfff7d6,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const outerMaterial = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const coreMesh = new THREE.Mesh(this.unitBoxGeometry, coreMaterial);
      const outerMesh = new THREE.Mesh(this.unitBoxGeometry, outerMaterial);
      coreMesh.visible = false;
      outerMesh.visible = false;
      coreMesh.frustumCulled = false;
      outerMesh.frustumCulled = false;
      this.group.add(outerMesh, coreMesh);
      this.explosionFlashes.push({
        coreMesh,
        coreMaterial,
        outerMesh,
        outerMaterial,
        active: false,
        remainingSec: 0,
        totalSec: 0.24,
      });
    }

    for (let i = 0; i < SMOKE_POOL_SIZE; i += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: 0x484141,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeometry, material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.smokes.push({
        mesh,
        material,
        active: false,
        remainingSec: 0,
        totalSec: 0.52,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 1,
      });
    }
  }

  public spawnTracer(start: Vec3, end: Vec3, weaponId: FirearmId): void {
    const slot = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % TRACER_POOL_SIZE;

    this.tmpStart.set(start.x, start.y, start.z);
    this.tmpEnd.set(end.x, end.y, end.z);
    this.tmpDir.subVectors(this.tmpEnd, this.tmpStart);
    const length = this.tmpDir.length();
    if (length < 0.05) return;

    this.tmpDir.multiplyScalar(1 / length);
    this.tmpMid.addVectors(this.tmpStart, this.tmpEnd).multiplyScalar(0.5);
    this.tmpQuat.setFromUnitVectors(this.unitZ, this.tmpDir);

    let thickness = 0.018;
    let colorHex = 0xfef3c7;
    let duration = 0.085;

    if (weaponId === 'sniper') {
      thickness = 0.025;
      colorHex = 0xfffbeb;
      duration = 0.135;
    } else if (weaponId === 'shotgun') {
      thickness = 0.014;
      colorHex = 0xfde68a;
      duration = 0.075;
    } else if (weaponId === 'pistol') {
      thickness = 0.015;
      colorHex = 0xfef08a;
      duration = 0.072;
    } else if (weaponId === 'smg') {
      thickness = 0.012;
      colorHex = 0xe0f2fe;
      duration = 0.065;
    }

    slot.mesh.position.copy(this.tmpMid);
    slot.mesh.quaternion.copy(this.tmpQuat);
    slot.mesh.scale.set(thickness, thickness, length);
    slot.material.color.setHex(colorHex);
    slot.material.opacity = 0.92;
    slot.mesh.visible = true;
    slot.active = true;
    slot.remainingSec = duration;
    slot.totalSec = duration;
  }

  public spawnSparks(
    point: Vec3,
    kind: 'wall' | 'hit' | 'break'
  ): void {
    const count = kind === 'break' ? 12 : kind === 'hit' ? 6 : 4;
    const speed = kind === 'break' ? 4.8 : kind === 'hit' ? 3.8 : 2.8;
    const duration = kind === 'break' ? 0.36 : 0.26;

    for (let i = 0; i < count; i += 1) {
      const slot = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % SPARK_POOL_SIZE;

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const horiz = (0.4 + Math.random() * 0.7) * speed;
      const up = (0.45 + Math.random() * 0.85) * speed;

      slot.mesh.position.set(point.x, point.y, point.z);
      const scale = kind === 'hit' ? 1.08 : kind === 'break' ? 1.25 : 0.9;
      slot.mesh.scale.setScalar(scale);

      let colorHex: number;
      if (kind === 'hit') {
        colorHex = i % 2 === 0 ? 0xff5a52 : 0xfde047;
      } else if (kind === 'break') {
        colorHex = i % 2 === 0 ? 0xfacc15 : 0xda463e;
      } else {
        colorHex = i % 2 === 0 ? 0xe5e0d8 : 0xfef08a;
      }

      slot.material.color.setHex(colorHex);
      slot.material.opacity = 1;
      slot.mesh.visible = true;
      slot.active = true;
      slot.remainingSec = duration;
      slot.totalSec = duration;
      slot.vx = Math.cos(angle) * horiz;
      slot.vy = up;
      slot.vz = Math.sin(angle) * horiz;
    }
  }

  /**
   * El bombası patlama efekti (DESIGN_SYSTEM.md §6.4):
   * - İç/dış piksel ateş & şok küpleri (0.35 m -> 2.6 m, 240 ms)
   * - 15 piksel şarapnel kıvılcımı (5.5–9.5 m/s, 380 ms)
   * - 7 piksel duman bloğu (+2.2 m/s yükseliş, 520 ms)
   */
  public spawnExplosion(position: Vec3): void {
    // 1. Ateş küpü / Şok flaşı
    const flash = this.explosionFlashes[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % EXPLOSION_FLASH_POOL_SIZE;
    const cy = Math.max(0.2, position.y + 0.15);
    flash.coreMesh.position.set(position.x, cy, position.z);
    flash.outerMesh.position.set(position.x, cy, position.z);
    flash.coreMesh.rotation.set(0.3, Math.random() * Math.PI, 0.2);
    flash.outerMesh.rotation.set(-0.2, Math.random() * Math.PI, 0.4);
    flash.coreMesh.scale.setScalar(0.28);
    flash.outerMesh.scale.setScalar(0.35);
    flash.coreMaterial.color.setHex(0xfff7d6);
    flash.coreMaterial.opacity = 0.95;
    flash.outerMaterial.color.setHex(0xfb923c);
    flash.outerMaterial.opacity = 0.72;
    flash.coreMesh.visible = true;
    flash.outerMesh.visible = true;
    flash.active = true;
    flash.totalSec = 0.24;
    flash.remainingSec = 0.24;

    // 2. 15 Piksel şarapnel kıvılcımı (#FFF3B0, #FB923C, #DA463E)
    const shrapnelColors = [0xfff3b0, 0xfb923c, 0xda463e];
    const shrapnelCount = 15;
    for (let i = 0; i < shrapnelCount; i += 1) {
      const slot = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % SPARK_POOL_SIZE;

      const angle = (Math.PI * 2 * i) / shrapnelCount + (Math.random() - 0.5) * 0.45;
      const speed = 5.5 + Math.random() * 4.0;
      const elev = 0.25 + Math.random() * 0.7;

      slot.mesh.position.set(position.x, cy, position.z);
      slot.mesh.scale.setScalar(1.35);
      slot.material.color.setHex(shrapnelColors[i % shrapnelColors.length]);
      slot.material.opacity = 1;
      slot.mesh.visible = true;
      slot.active = true;
      slot.totalSec = 0.38;
      slot.remainingSec = 0.38;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = elev * speed;
      slot.vz = Math.sin(angle) * speed;
    }

    // 3. 7 Piksel duman bloğu (#484141, #6E6664, #2E2929)
    const smokeColors = [0x484141, 0x6e6664, 0x2e2929];
    const smokeCount = 7;
    for (let i = 0; i < smokeCount; i += 1) {
      const slot = this.smokes[this.smokeCursor];
      this.smokeCursor = (this.smokeCursor + 1) % SMOKE_POOL_SIZE;

      const angle = (Math.PI * 2 * i) / smokeCount + (Math.random() - 0.5) * 0.6;
      const spread = 0.35 + Math.random() * 0.6;

      slot.mesh.position.set(
        position.x + Math.cos(angle) * 0.25,
        cy + Math.random() * 0.2,
        position.z + Math.sin(angle) * 0.25
      );
      slot.mesh.rotation.set(Math.random(), Math.random(), Math.random());
      slot.baseScale = 0.9 + Math.random() * 0.45;
      slot.mesh.scale.setScalar(slot.baseScale);
      slot.material.color.setHex(smokeColors[i % smokeColors.length]);
      slot.material.opacity = 0.72;
      slot.mesh.visible = true;
      slot.active = true;
      slot.totalSec = 0.52;
      slot.remainingSec = 0.52;
      slot.vx = Math.cos(angle) * spread * 2.0;
      slot.vy = 1.7 + Math.random() * 0.9;
      slot.vz = Math.sin(angle) * spread * 2.0;
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      const slot = this.tracers[i];
      if (!slot.active) continue;
      slot.remainingSec -= dt;
      if (slot.remainingSec <= 0) {
        slot.active = false;
        slot.mesh.visible = false;
      } else {
        slot.material.opacity = (slot.remainingSec / slot.totalSec) * 0.92;
      }
    }

    for (let i = 0; i < SPARK_POOL_SIZE; i += 1) {
      const slot = this.sparks[i];
      if (!slot.active) continue;
      slot.remainingSec -= dt;
      if (slot.remainingSec <= 0) {
        slot.active = false;
        slot.mesh.visible = false;
      } else {
        slot.vy -= SPARK_GRAVITY * dt;
        slot.mesh.position.x += slot.vx * dt;
        slot.mesh.position.y += slot.vy * dt;
        slot.mesh.position.z += slot.vz * dt;
        if (slot.mesh.position.y < 0.03) {
          slot.mesh.position.y = 0.03;
          slot.vy *= -0.35;
        }
        const ratio = slot.remainingSec / slot.totalSec;
        slot.material.opacity = ratio;
        slot.mesh.rotation.x += dt * 8;
        slot.mesh.rotation.y += dt * 10;
      }
    }

    for (let i = 0; i < EXPLOSION_FLASH_POOL_SIZE; i += 1) {
      const slot = this.explosionFlashes[i];
      if (!slot.active) continue;
      slot.remainingSec -= dt;
      if (slot.remainingSec <= 0) {
        slot.active = false;
        slot.coreMesh.visible = false;
        slot.outerMesh.visible = false;
      } else {
        const progress = 1 - slot.remainingSec / slot.totalSec;
        const easeOut = 1 - Math.pow(1 - progress, 2);
        const outerScale = 0.35 + easeOut * 2.25; // 0.35 m -> 2.6 m
        const coreScale = 0.25 + easeOut * 1.35;
        slot.outerMesh.scale.setScalar(outerScale);
        slot.coreMesh.scale.setScalar(coreScale);
        slot.outerMesh.rotation.y += dt * 5;
        slot.coreMesh.rotation.x += dt * 6;
        const remainRatio = slot.remainingSec / slot.totalSec;
        slot.coreMaterial.opacity = remainRatio * 0.95;
        slot.outerMaterial.opacity = remainRatio * 0.72;
        if (progress > 0.45) {
          slot.outerMaterial.color.setHex(0xda463e);
        }
      }
    }

    for (let i = 0; i < SMOKE_POOL_SIZE; i += 1) {
      const slot = this.smokes[i];
      if (!slot.active) continue;
      slot.remainingSec -= dt;
      if (slot.remainingSec <= 0) {
        slot.active = false;
        slot.mesh.visible = false;
      } else {
        const progress = 1 - slot.remainingSec / slot.totalSec;
        slot.mesh.position.x += slot.vx * dt;
        slot.mesh.position.y += slot.vy * dt;
        slot.mesh.position.z += slot.vz * dt;
        slot.vx *= Math.exp(-3 * dt);
        slot.vz *= Math.exp(-3 * dt);
        slot.mesh.scale.setScalar(slot.baseScale * (1 + progress * 1.1));
        slot.mesh.rotation.y += dt * 2.2;
        slot.material.opacity = (1 - progress) * 0.72;
      }
    }
  }

  public clear(): void {
    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      this.tracers[i].active = false;
      this.tracers[i].mesh.visible = false;
    }
    for (let i = 0; i < SPARK_POOL_SIZE; i += 1) {
      this.sparks[i].active = false;
      this.sparks[i].mesh.visible = false;
    }
    for (let i = 0; i < EXPLOSION_FLASH_POOL_SIZE; i += 1) {
      this.explosionFlashes[i].active = false;
      this.explosionFlashes[i].coreMesh.visible = false;
      this.explosionFlashes[i].outerMesh.visible = false;
    }
    for (let i = 0; i < SMOKE_POOL_SIZE; i += 1) {
      this.smokes[i].active = false;
      this.smokes[i].mesh.visible = false;
    }
  }

  public dispose(): void {
    this.unitBoxGeometry.dispose();
    this.sparkGeometry.dispose();
    this.smokeGeometry.dispose();
    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      this.tracers[i].material.dispose();
    }
    for (let i = 0; i < SPARK_POOL_SIZE; i += 1) {
      this.sparks[i].material.dispose();
    }
    for (let i = 0; i < EXPLOSION_FLASH_POOL_SIZE; i += 1) {
      this.explosionFlashes[i].coreMaterial.dispose();
      this.explosionFlashes[i].outerMaterial.dispose();
    }
    for (let i = 0; i < SMOKE_POOL_SIZE; i += 1) {
      this.smokes[i].material.dispose();
    }
  }
}
