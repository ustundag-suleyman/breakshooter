import {
  AVM_MAP_COLLIDERS,
  PLAYER_PHYSICS,
  stepPlayerPhysics,
  type AABB,
  type PlayerInputPacket,
  type PlayerNetState,
  type PlayerPhysicsState,
} from '@breakshooter/shared';
import { getSlotMoveSpeedMultiplier } from './equipment.ts';

const MAX_PENDING_INPUTS = 90;
const SNAP_ERROR_DISTANCE = 1.6;
const SMOOTH_ERROR_DECAY = 16.0;

/**
 * İstemci tarafı hareket ve stamina tahmini (Client-side prediction) +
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
      serverPlayer.activeSlot
    );
    const serverStamina = Number.isFinite(serverPlayer.stamina)
      ? serverPlayer.stamina
      : PLAYER_PHYSICS.maxStamina;
    const serverExhausted = Boolean(serverPlayer.sprintExhausted);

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
        stamina: serverStamina,
        sprintExhausted: serverExhausted,
        staminaRegenDelayRemaining: 0,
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

    const estimatedRegenDelay =
      serverStamina < PLAYER_PHYSICS.maxStamina &&
      Math.abs(serverStamina - this.state.stamina) < 12
        ? this.state.staminaRegenDelayRemaining
        : 0;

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
      stamina: serverStamina,
      sprintExhausted: serverExhausted,
      staminaRegenDelayRemaining: estimatedRegenDelay,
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
  isGrounded: boolean;
  isAlive: boolean;
  awaitingDeploy: boolean;
  spawnProtected: boolean;
}

export interface InterpolatedRemotePose {
  x: number;
  y: number;
  z: number;
  speedHoriz: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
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
      out.speedHoriz = Math.hypot(latest.vx, latest.vz);
      out.yaw = latest.yaw;
      out.pitch = latest.pitch;
      out.isCrouching = latest.isCrouching;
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
      out.speedHoriz = Math.hypot(first.vx, first.vz);
      out.yaw = first.yaw;
      out.pitch = first.pitch;
      out.isCrouching = first.isCrouching;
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
      out.speedHoriz = Math.hypot(next.vx, next.vz);
      out.yaw = next.yaw;
      out.pitch = next.pitch;
      out.isCrouching = next.isCrouching;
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

    out.x = prev.x + (next.x - prev.x) * t;
    out.y = prev.y + (next.y - prev.y) * t;
    out.z = prev.z + (next.z - prev.z) * t;
    out.speedHoriz = Math.hypot(
      prev.vx + (next.vx - prev.vx) * t,
      prev.vz + (next.vz - prev.vz) * t
    );
    out.yaw = lerpAngle(prev.yaw, next.yaw, t);
    out.pitch = prev.pitch + (next.pitch - prev.pitch) * t;
    out.isCrouching = t < 0.5 ? prev.isCrouching : next.isCrouching;
    out.isGrounded = t < 0.5 ? prev.isGrounded : next.isGrounded;
    out.isAlive = next.isAlive;
    out.awaitingDeploy = next.awaitingDeploy;
    out.spawnProtected = next.spawnProtected;
    return true;
  }

  public clear(): void {
    this.tracks.clear();
  }
}
