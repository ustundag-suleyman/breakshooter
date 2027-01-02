import {
  AVM_MAP_COLLIDERS,
  PLAYER_PHYSICS,
  stepPlayerPhysics,
  type AABB,
  type PlayerInputPacket,
  type PlayerNetState,
  type PlayerPhysicsState,
  type SlideKind,
} from '@breakshooter/shared';
import { getSlotMoveSpeedMultiplier } from './equipment.ts';

const MAX_PENDING_INPUTS = 90;
const SNAP_ERROR_DISTANCE = 1.6;
const SMOOTH_ERROR_DECAY = 16.0;

/**
 * İstemci tarafı hareket tahmini (Client-side prediction: walk / 360° sprint / BO7 slide / eğilme / ADS) +
 * lastProcessedSeq tabanlı sunucu mutabakatı (Server reconciliation).
 */
export class LocalPredictionController {
  private state: PlayerPhysicsState;
  private pendingInputs: PlayerInputPacket[] = [];
  private nextSeq = 1;
  private renderOffsetX = 0;
  private renderOffsetY = 0;
  private renderOffsetZ = 0;
  private initialized = false;
  private readonly colliders: readonly AABB[];

  constructor(
    initialState: PlayerPhysicsState,
    colliders: readonly AABB[] = AVM_MAP_COLLIDERS
  ) {
    this.state = { ...initialState };
    this.colliders = colliders;
  }

  public reset(next: PlayerPhysicsState): void {
    this.state = { ...next };
    this.pendingInputs.length = 0;
    this.renderOffsetX = 0;
    this.renderOffsetY = 0;
    this.renderOffsetZ = 0;
    this.initialized = true;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public getState(): Readonly<PlayerPhysicsState> {
    return this.state;
  }

  public getPendingCount(): number {
    return this.pendingInputs.length;
  }

  public nextSequence(): number {
    return this.nextSeq++;
  }

  /**
   * 60 Hz yerel fizik adımı uygular ve sunucuya gönderilecek paketi döndürür.
   */
  public applyLocalStep(
    input: Omit<PlayerInputPacket, 'seq'>,
    moveSpeedMultiplier: number
  ): PlayerInputPacket {
    const packet: PlayerInputPacket = {
      seq: this.nextSeq++,
      ...input,
    };

    this.state.moveSpeedMultiplier = moveSpeedMultiplier;
    this.state = stepPlayerPhysics(this.state, packet, packet.dt, this.colliders);

    this.pendingInputs.push(packet);
    if (this.pendingInputs.length > MAX_PENDING_INPUTS) {
      this.pendingInputs.splice(0, this.pendingInputs.length - MAX_PENDING_INPUTS);
    }

    return packet;
  }

  /**
   * Sunucudan gelen otoriter oyuncu durumuyla mutabakat (reconciliation) yapar.
   */
  public reconcile(serverPlayer: PlayerNetState): void {
    const moveSpeedMultiplier = getSlotMoveSpeedMultiplier(
      serverPlayer.weaponId,
      serverPlayer.activeSlot,
      Boolean(serverPlayer.carryingFlag)
    );

    if (!this.initialized || !serverPlayer.isAlive) {
      this.reset({
        x: serverPlayer.x,
        y: serverPlayer.y,
        z: serverPlayer.z,
        vx: serverPlayer.vx,
        vy: serverPlayer.vy,
        vz: serverPlayer.vz,
        yaw: serverPlayer.yaw,
        pitch: serverPlayer.pitch,
        isCrouching: serverPlayer.isCrouching,
        isGrounded: serverPlayer.isGrounded,
        moveSpeedMultiplier,
        stamina: serverPlayer.stamina ?? PLAYER_PHYSICS.maxStamina,
        sprintExhausted: Boolean(serverPlayer.sprintExhausted),
        staminaRegenDelayRemaining: serverPlayer.staminaRegenDelayRemaining ?? 0,
        isSprinting: Boolean(serverPlayer.isSprinting),
        isSliding: Boolean(serverPlayer.isSliding),
        slideKind: serverPlayer.slideKind ?? 'none',
        slideRemainingSec: serverPlayer.slideRemainingSec ?? 0,
        slideCooldownRemaining: serverPlayer.slideCooldownRemaining ?? 0,
        slideDirX: serverPlayer.slideDirX ?? 0,
        slideDirZ: serverPlayer.slideDirZ ?? 0,
        sprintSuppressRemaining: serverPlayer.sprintSuppressRemaining ?? 0,
      });
      return;
    }

    const prevVisualX = this.state.x + this.renderOffsetX;
    const prevVisualY = this.state.y + this.renderOffsetY;
    const prevVisualZ = this.state.z + this.renderOffsetZ;

    // İşlenmiş paketleri kuyruktan düş
    let dropCount = 0;
    while (
      dropCount < this.pendingInputs.length &&
      this.pendingInputs[dropCount].seq <= serverPlayer.lastProcessedSeq
    ) {
      dropCount += 1;
    }
    if (dropCount > 0) {
      this.pendingInputs.splice(0, dropCount);
    }

    // Otoriter sunucu durumundan kalan paketleri tekrar oynat
    let reconciled: PlayerPhysicsState = {
      x: serverPlayer.x,
      y: serverPlayer.y,
      z: serverPlayer.z,
      vx: serverPlayer.vx,
      vy: serverPlayer.vy,
      vz: serverPlayer.vz,
      yaw: this.state.yaw,
      pitch: this.state.pitch,
      isCrouching: serverPlayer.isCrouching,
      isGrounded: serverPlayer.isGrounded,
      moveSpeedMultiplier,
      stamina: serverPlayer.stamina ?? PLAYER_PHYSICS.maxStamina,
      sprintExhausted: Boolean(serverPlayer.sprintExhausted),
      staminaRegenDelayRemaining: serverPlayer.staminaRegenDelayRemaining ?? 0,
      isSprinting: Boolean(serverPlayer.isSprinting),
      isSliding: Boolean(serverPlayer.isSliding),
      slideKind: serverPlayer.slideKind ?? 'none',
      slideRemainingSec: serverPlayer.slideRemainingSec ?? 0,
      slideCooldownRemaining: serverPlayer.slideCooldownRemaining ?? 0,
      slideDirX: serverPlayer.slideDirX ?? 0,
      slideDirZ: serverPlayer.slideDirZ ?? 0,
      sprintSuppressRemaining: serverPlayer.sprintSuppressRemaining ?? 0,
    };

    for (let i = 0; i < this.pendingInputs.length; i += 1) {
      const pending = this.pendingInputs[i];
      reconciled = stepPlayerPhysics(reconciled, pending, pending.dt, this.colliders);
    }

    const errX = prevVisualX - reconciled.x;
    const errY = prevVisualY - reconciled.y;
    const errZ = prevVisualZ - reconciled.z;
    const errDist = Math.hypot(errX, errY, errZ);

    this.state = reconciled;

    if (errDist >= SNAP_ERROR_DISTANCE) {
      // Doğuş / teleport durumunda doğrudan otur
      this.renderOffsetX = 0;
      this.renderOffsetY = 0;
      this.renderOffsetZ = 0;
    } else if (errDist > 0.004) {
      this.renderOffsetX = errX;
      this.renderOffsetY = errY;
      this.renderOffsetZ = errZ;
    }
  }

  public decayRenderOffset(dt: number): void {
    const factor = Math.exp(-SMOOTH_ERROR_DECAY * dt);
    this.renderOffsetX *= factor;
    this.renderOffsetY *= factor;
    this.renderOffsetZ *= factor;
    if (Math.abs(this.renderOffsetX) < 0.0005) this.renderOffsetX = 0;
    if (Math.abs(this.renderOffsetY) < 0.0005) this.renderOffsetY = 0;
    if (Math.abs(this.renderOffsetZ) < 0.0005) this.renderOffsetZ = 0;
  }

  public getRenderPosition(): { x: number; y: number; z: number } {
    return {
      x: this.state.x + this.renderOffsetX,
      y: this.state.y + this.renderOffsetY,
      z: this.state.z + this.renderOffsetZ,
    };
  }
}

export interface RemotePoseSample {
  timestampMs: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  slideDirX: number;
  slideDirZ: number;
  isGrounded: boolean;
  isAlive: boolean;
  awaitingDeploy: boolean;
  spawnProtected: boolean;
}

export interface InterpolatedRemotePose {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vz?: number;
  speedHoriz: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  slideDirX: number;
  slideDirZ: number;
  isGrounded: boolean;
  isAlive: boolean;
  awaitingDeploy: boolean;
  spawnProtected: boolean;
}

export const INTERPOLATION_DELAY_MS = 95;
const MAX_REMOTE_SAMPLES = 16;

function lerpAngle(a: number, b: number, t: number): number {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Diğer oyuncular için 95 ms tamponlu pürüzsüz interpolasyon.
 */
export class RemotePlayerInterpolator {
  private readonly tracks = new Map<string, RemotePoseSample[]>();

  public pushSnapshot(serverTimeMs: number, players: readonly PlayerNetState[]): void {
    const seen = new Set<string>();
    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      seen.add(p.id);
      let samples = this.tracks.get(p.id);
      if (!samples) {
        samples = [];
        this.tracks.set(p.id, samples);
      }

      const sample: RemotePoseSample = {
        timestampMs: serverTimeMs,
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx,
        vz: p.vz,
        yaw: p.yaw,
        pitch: p.pitch,
        isCrouching: p.isCrouching,
        isSprinting: Boolean(p.isSprinting),
        isSliding: Boolean(p.isSliding),
        slideKind: p.slideKind ?? 'none',
        slideDirX: p.slideDirX ?? 0,
        slideDirZ: p.slideDirZ ?? 0,
        isGrounded: p.isGrounded,
        isAlive: p.isAlive,
        awaitingDeploy: p.awaitingDeploy,
        spawnProtected: p.spawnProtected,
      };

      const last = samples[samples.length - 1];
      if (last && last.timestampMs === serverTimeMs) {
        samples[samples.length - 1] = sample;
      } else {
        samples.push(sample);
        if (samples.length > MAX_REMOTE_SAMPLES) {
          samples.shift();
        }
      }
    }

    for (const id of this.tracks.keys()) {
      if (!seen.has(id)) {
        this.tracks.delete(id);
      }
    }
  }

  public sample(
    playerId: string,
    renderServerTimeMs: number,
    out: InterpolatedRemotePose
  ): boolean {
    const samples = this.tracks.get(playerId);
    if (!samples || samples.length === 0) return false;

    const latest = samples[samples.length - 1];
    if (samples.length === 1 || renderServerTimeMs >= latest.timestampMs) {
      out.x = latest.x;
      out.y = latest.y;
      out.z = latest.z;
      out.vx = latest.vx;
      out.vz = latest.vz;
      out.speedHoriz = Math.hypot(latest.vx, latest.vz);
      out.yaw = latest.yaw;
      out.pitch = latest.pitch;
      out.isCrouching = latest.isCrouching;
      out.isSprinting = latest.isSprinting;
      out.isSliding = latest.isSliding;
      out.slideKind = latest.slideKind;
      out.slideDirX = latest.slideDirX;
      out.slideDirZ = latest.slideDirZ;
      out.isGrounded = latest.isGrounded;
      out.isAlive = latest.isAlive;
      out.awaitingDeploy = latest.awaitingDeploy;
      out.spawnProtected = latest.spawnProtected;
      return true;
    }

    if (renderServerTimeMs <= samples[0].timestampMs) {
      const first = samples[0];
      out.x = first.x;
      out.y = first.y;
      out.z = first.z;
      out.vx = first.vx;
      out.vz = first.vz;
      out.speedHoriz = Math.hypot(first.vx, first.vz);
      out.yaw = first.yaw;
      out.pitch = first.pitch;
      out.isCrouching = first.isCrouching;
      out.isSprinting = first.isSprinting;
      out.isSliding = first.isSliding;
      out.slideKind = first.slideKind;
      out.slideDirX = first.slideDirX;
      out.slideDirZ = first.slideDirZ;
      out.isGrounded = first.isGrounded;
      out.isAlive = first.isAlive;
      out.awaitingDeploy = first.awaitingDeploy;
      out.spawnProtected = first.spawnProtected;
      return true;
    }

    let prev = samples[0];
    let next = latest;
    for (let i = 1; i < samples.length; i += 1) {
      if (samples[i].timestampMs >= renderServerTimeMs) {
        prev = samples[i - 1];
        next = samples[i];
        break;
      }
    }

    // Doğuş / teleport varsa interpolasyon yerine doğrudan sıçra
    const dist = Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z);
    if (dist > 3.5 || !prev.isAlive || !next.isAlive) {
      out.x = next.x;
      out.y = next.y;
      out.z = next.z;
      out.vx = next.vx;
      out.vz = next.vz;
      out.speedHoriz = Math.hypot(next.vx, next.vz);
      out.yaw = next.yaw;
      out.pitch = next.pitch;
      out.isCrouching = next.isCrouching;
      out.isSprinting = next.isSprinting;
      out.isSliding = next.isSliding;
      out.slideKind = next.slideKind;
      out.slideDirX = next.slideDirX;
      out.slideDirZ = next.slideDirZ;
      out.isGrounded = next.isGrounded;
      out.isAlive = next.isAlive;
      out.awaitingDeploy = next.awaitingDeploy;
      out.spawnProtected = next.spawnProtected;
      return true;
    }

    const span = next.timestampMs - prev.timestampMs;
    const t =
      span > 0
        ? Math.max(0, Math.min(1, (renderServerTimeMs - prev.timestampMs) / span))
        : 1;

    const vx = prev.vx + (next.vx - prev.vx) * t;
    const vz = prev.vz + (next.vz - prev.vz) * t;
    const pick = t < 0.5 ? prev : next;
    out.x = prev.x + (next.x - prev.x) * t;
    out.y = prev.y + (next.y - prev.y) * t;
    out.z = prev.z + (next.z - prev.z) * t;
    out.vx = vx;
    out.vz = vz;
    out.speedHoriz = Math.hypot(vx, vz);
    out.yaw = lerpAngle(prev.yaw, next.yaw, t);
    out.pitch = prev.pitch + (next.pitch - prev.pitch) * t;
    out.isCrouching = pick.isCrouching;
    out.isSprinting = pick.isSprinting;
    out.isSliding = pick.isSliding;
    out.slideKind = pick.slideKind;
    out.slideDirX =
      prev.isSliding && next.isSliding
        ? prev.slideDirX + (next.slideDirX - prev.slideDirX) * t
        : pick.slideDirX;
    out.slideDirZ =
      prev.isSliding && next.isSliding
        ? prev.slideDirZ + (next.slideDirZ - prev.slideDirZ) * t
        : pick.slideDirZ;
    out.isGrounded = pick.isGrounded;
    out.isAlive = next.isAlive;
    out.awaitingDeploy = next.awaitingDeploy;
    out.spawnProtected = next.spawnProtected;
    return true;
  }

  public clear(): void {
    this.tracks.clear();
  }
}
