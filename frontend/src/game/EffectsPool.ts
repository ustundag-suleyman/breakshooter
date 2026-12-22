import * as THREE from 'three';
import type { Vec3, WeaponId } from '@breakshooter/shared';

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

const TRACER_POOL_SIZE = 48;
const SPARK_POOL_SIZE = 96;
const SPARK_GRAVITY = 14.0;

/**
 * Sabit boyutlu nesne havuzu (Object Pooling):
 * Mermi izi (tracer) ve piksel kıvılcım parçacıkları için oyun döngüsünde
 * SIFIR yeni Vector3 / Quaternion / Mesh tahsisi yapar.
 */
export class EffectsPool {
  public readonly group = new THREE.Group();

  private readonly tracerGeometry: THREE.BoxGeometry;
  private readonly sparkGeometry: THREE.BoxGeometry;
  private readonly tracers: TracerSlot[] = [];
  private readonly sparks: SparkSlot[] = [];
  private tracerCursor = 0;
  private sparkCursor = 0;

  // Paylaşımlı geçici matematik nesneleri (GC sıfır)
  private readonly tmpStart = new THREE.Vector3();
  private readonly tmpEnd = new THREE.Vector3();
  private readonly tmpMid = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly unitZ = new THREE.Vector3(0, 0, 1);

  constructor() {
    this.group.name = 'pooled_effects';
    this.tracerGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.sparkGeometry = new THREE.BoxGeometry(0.065, 0.065, 0.065);

    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.tracerGeometry, material);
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
  }

  public spawnTracer(start: Vec3, end: Vec3, weaponId: WeaponId): void {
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

    if (weaponId === 'shotgun') {
      thickness = 0.014;
      colorHex = 0xfde68a;
      duration = 0.075;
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
  }

  public dispose(): void {
    this.tracerGeometry.dispose();
    this.sparkGeometry.dispose();
    for (let i = 0; i < TRACER_POOL_SIZE; i += 1) {
      this.tracers[i].material.dispose();
    }
    for (let i = 0; i < SPARK_POOL_SIZE; i += 1) {
      this.sparks[i].material.dispose();
    }
  }
}
