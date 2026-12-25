import {
  AVM_MAP_COLLIDERS,
  MAP_BOUNDS,
  RADAR_CONFIG,
  type MapCollider,
  type TeamId,
} from '@breakshooter/shared';

export interface MinimapAllyBlip {
  x: number;
  z: number;
  yaw: number;
  team: TeamId;
}

export interface MinimapEnemyPing {
  x: number;
  z: number;
  team: TeamId;
  ageMs: number;
}

export interface MinimapGrenadePing {
  x: number;
  z: number;
  ageMs: number;
}

export interface MinimapDummyBlip {
  x: number;
  z: number;
}

export interface MinimapFrameState {
  mode: 'multiplayer' | 'poligon';
  centerX: number;
  centerZ: number;
  centerYaw: number;
  isSpectator: boolean;
  spectatedTeam: TeamId | null;
  allies: readonly MinimapAllyBlip[];
  alliesCount: number;
  enemyPings: readonly MinimapEnemyPing[];
  enemyPingsCount: number;
  grenadePings: readonly MinimapGrenadePing[];
  grenadePingsCount: number;
  dummies: readonly MinimapDummyBlip[];
  dummiesCount: number;
  reducedMotion: boolean;
}

export interface RadarPoint {
  rx: number;
  ry: number;
}

export interface RadarScreenPoint {
  x: number;
  y: number;
  inBounds: boolean;
}

export interface RadarEdgePoint {
  x: number;
  y: number;
  angleRad: number;
}

export interface GrenadePingVisual {
  active: boolean;
  radiusMeters: number;
  alpha: number;
}

const ENEMY_PULSE_DURATION_MS = 650;
const ENEMY_HOLD_RATIO = 0.6; // 1500 ms tam parlak + 1000 ms kademeli sönüm (toplam 2500 ms)
const GRENADE_START_RADIUS_METERS = 1.2;
const GRENADE_END_RADIUS_METERS = 5.0;
const GRID_STEP_METERS = 4;
const MID_RANGE_RING_METERS = 10;
const RED_SPAWN_LINE_Z = -19.5;
const BLUE_SPAWN_LINE_Z = 19.5;

/**
 * Dünya koordinatını (wx, wz) oyuncu merkezli ve bakışı daima -Y (yukarı) olacak
 * şekilde metre cinsinden radar düzlemine (rx sağ +, ry aşağı +) dönüştürür.
 * shared/src/physics.ts sözleşmesi: forward = (-sin(yaw), -cos(yaw)), right = (cos(yaw), -sin(yaw)).
 */
export function worldToRadarMeters(
  wx: number,
  wz: number,
  playerX: number,
  playerZ: number,
  playerYaw: number
): RadarPoint {
  const dx = wx - playerX;
  const dz = wz - playerZ;
  const cos = Math.cos(playerYaw);
  const sin = Math.sin(playerYaw);
  return {
    rx: dx * cos - dz * sin,
    ry: dx * sin + dz * cos,
  };
}

/**
 * Dünya noktasını kare radarın piksel koordinatlarına (0..sizePx) dönüştürür.
 */
export function worldToRadarScreen(
  wx: number,
  wz: number,
  playerX: number,
  playerZ: number,
  playerYaw: number,
  sizePx: number,
  rangeMeters: number = RADAR_CONFIG.rangeMeters
): RadarScreenPoint {
  const half = sizePx / 2;
  const scale = half / rangeMeters;
  const { rx, ry } = worldToRadarMeters(wx, wz, playerX, playerZ, playerYaw);
  return {
    x: half + rx * scale,
    y: half + ry * scale,
    inBounds: Math.abs(rx) <= rangeMeters && Math.abs(ry) <= rangeMeters,
  };
}

/**
 * Verilen (rx, ry) yön vektörünü kare radarın iç kenarına (insetPx pay ile) kenetler.
 */
export function clampToSquareBorder(
  rx: number,
  ry: number,
  sizePx: number,
  insetPx: number
): RadarEdgePoint {
  const half = sizePx / 2;
  const halfInner = Math.max(1, half - insetPx);
  const denom = Math.max(Math.abs(rx), Math.abs(ry), 1e-6);
  const t = halfInner / denom;
  return {
    x: half + rx * t,
    y: half + ry * t,
    angleRad: Math.atan2(ry, rx),
  };
}

/**
 * Dönen Kuzey (K, dünya -Z yönü) işaretçisinin kare iç kenarındaki piksel konumunu hesaplar.
 */
export function computeNorthMarkerPosition(
  playerYaw: number,
  sizePx: number
): { x: number; y: number } {
  const nx = Math.sin(playerYaw);
  const ny = -Math.cos(playerYaw);
  const inset = sizePx <= 104 ? 7 : 9;
  const clamped = clampToSquareBorder(nx, ny, sizePx, inset);
  return { x: clamped.x, y: clamped.y };
}

/**
 * Düşman ateş sinyalinin opaklık eğrisi:
 * ilk %60 (0–1500 ms) tam parlak 1.0, kalan %40 (1500–2500 ms) doğrusal 1 -> 0 sönüm.
 */
export function computeEnemyPingAlpha(
  ageMs: number,
  revealDurationMs: number = RADAR_CONFIG.enemyRevealDurationMs
): number {
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs >= revealDurationMs || revealDurationMs <= 0) {
    return 0;
  }
  const holdMs = revealDurationMs * ENEMY_HOLD_RATIO;
  if (ageMs <= holdMs) return 1;
  const fadeSpan = Math.max(1, revealDurationMs - holdMs);
  return Math.max(0, Math.min(1, 1 - (ageMs - holdMs) / fadeSpan));
}

/**
 * El bombası patlama dalgası: 1.2 sn boyunca 1.2 m -> 5.0 m genişler, 0.85 -> 0 sönümlenir.
 */
export function computeGrenadePingVisual(
  ageMs: number,
  durationMs: number = RADAR_CONFIG.grenadePingDurationMs
): GrenadePingVisual {
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs >= durationMs || durationMs <= 0) {
    return { active: false, radiusMeters: 0, alpha: 0 };
  }
  const t = ageMs / durationMs;
  return {
    active: true,
    radiusMeters:
      GRENADE_START_RADIUS_METERS +
      (GRENADE_END_RADIUS_METERS - GRENADE_START_RADIUS_METERS) * t,
    alpha: 0.85 * (1 - t),
  };
}

/**
 * Saf Canvas 2D oyuncu merkezli dönen kare taktik mini harita çizicisi (v0.9.1).
 * Sıfır per-frame React setState ve sıfır dinamik nesne tahsisi ile 60 FPS çalışır.
 */
export class MinimapRenderer {
  private readonly coverLowBoxes: MapCollider[] = [];
  private readonly coverMedBoxes: MapCollider[] = [];
  private readonly fountainWaterBoxes: MapCollider[] = [];
  private readonly interiorWallBoxes: MapCollider[] = [];
  private readonly shellWallBoxes: MapCollider[] = [];

  private cachedCanvas: HTMLCanvasElement | null = null;
  private cachedCtx: CanvasRenderingContext2D | null = null;
  private lastPixelSize = 0;

  constructor(colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS) {
    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (box.category === 'floor' || box.category === 'ceiling') continue;

      if (box.material === 'fountain_water') {
        this.fountainWaterBoxes.push(box);
      } else if (box.category === 'cover_low') {
        this.coverLowBoxes.push(box);
      } else if (box.category === 'cover_med') {
        this.coverMedBoxes.push(box);
      } else if (box.zone === 'shell') {
        this.shellWallBoxes.push(box);
      } else {
        this.interiorWallBoxes.push(box);
      }
    }
  }

  public getDrawableColliderCount(): number {
    return (
      this.coverLowBoxes.length +
      this.coverMedBoxes.length +
      this.fountainWaterBoxes.length +
      this.interiorWallBoxes.length +
      this.shellWallBoxes.length
    );
  }

  public render(canvas: HTMLCanvasElement, state: MinimapFrameState): void {
    const cssSize = Math.max(1, Math.round(canvas.clientWidth || 168));
    const dpr = Math.min(
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      2
    );
    const pixelSize = Math.max(1, Math.round(cssSize * dpr));

    if (canvas !== this.cachedCanvas) {
      this.cachedCanvas = canvas;
      this.cachedCtx = canvas.getContext('2d');
      this.lastPixelSize = 0;
    }

    const ctx = this.cachedCtx;
    if (!ctx) return;

    if (this.lastPixelSize !== pixelSize || canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
      this.lastPixelSize = pixelSize;
    }

    const half = cssSize / 2;
    const rangeMeters = RADAR_CONFIG.rangeMeters;
    const scale = half / rangeMeters;
    const invScale = 1 / scale;
    const isCompact = cssSize <= 104;
    const isTabletSize = !isCompact && cssSize <= 148;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Harita Dışı Boşluk
    ctx.fillStyle = '#090B0F';
    ctx.fillRect(0, 0, cssSize, cssSize);

    // 2–4. Oyuncu merkezli dönen dünya katmanı (zemin, spawn tonları, 4m ızgara, 56 AVM kutusu)
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(state.centerYaw);
    ctx.scale(scale, scale);
    ctx.translate(-state.centerX, -state.centerZ);

    const floorW = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;
    const floorD = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ;

    // 2. Yürünebilir AVM zemini & Kırmızı / Mavi spawn bölgeleri
    ctx.fillStyle = '#151B24';
    ctx.fillRect(MAP_BOUNDS.minX, MAP_BOUNDS.minZ, floorW, floorD);

    // Kırmızı Spawn (Z: -26..-19.5)
    ctx.fillStyle = 'rgba(218, 70, 62, 0.16)';
    ctx.fillRect(
      MAP_BOUNDS.minX,
      MAP_BOUNDS.minZ,
      floorW,
      RED_SPAWN_LINE_Z - MAP_BOUNDS.minZ
    );
    ctx.strokeStyle = 'rgba(218, 70, 62, 0.40)';
    ctx.lineWidth = invScale;
    ctx.beginPath();
    ctx.moveTo(MAP_BOUNDS.minX, RED_SPAWN_LINE_Z);
    ctx.lineTo(MAP_BOUNDS.maxX, RED_SPAWN_LINE_Z);
    ctx.stroke();

    // Mavi Spawn (Z: +19.5..+26)
    ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
    ctx.fillRect(
      MAP_BOUNDS.minX,
      BLUE_SPAWN_LINE_Z,
      floorW,
      MAP_BOUNDS.maxZ - BLUE_SPAWN_LINE_Z
    );
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.40)';
    ctx.beginPath();
    ctx.moveTo(MAP_BOUNDS.minX, BLUE_SPAWN_LINE_Z);
    ctx.lineTo(MAP_BOUNDS.maxX, BLUE_SPAWN_LINE_Z);
    ctx.stroke();

    // 3a. 4 m aralıklı ince taktik ızgara
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.045)';
    ctx.lineWidth = invScale;
    ctx.beginPath();
    for (let x = -16; x <= 16; x += GRID_STEP_METERS) {
      ctx.moveTo(x, MAP_BOUNDS.minZ);
      ctx.lineTo(x, MAP_BOUNDS.maxZ);
    }
    for (let z = -24; z <= 24; z += GRID_STEP_METERS) {
      ctx.moveTo(MAP_BOUNDS.minX, z);
      ctx.lineTo(MAP_BOUNDS.maxX, z);
    }
    ctx.stroke();

    // 4. Harita Geometrisi (56 kutu: cover_low -> cover_med -> fıskiye suyu -> duvar & sütun -> dış duvar)
    this.drawColliderBucket(
      ctx,
      this.coverLowBoxes,
      '#273244',
      'rgba(148, 163, 184, 0.30)',
      invScale
    );
    this.drawColliderBucket(
      ctx,
      this.coverMedBoxes,
      '#334155',
      'rgba(203, 213, 225, 0.36)',
      invScale
    );
    this.drawColliderBucket(
      ctx,
      this.fountainWaterBoxes,
      '#1D6FA5',
      '#38BDF8',
      invScale
    );
    this.drawColliderBucket(
      ctx,
      this.interiorWallBoxes,
      '#556275',
      '#8B9BB2',
      invScale
    );
    this.drawColliderBucket(
      ctx,
      this.shellWallBoxes,
      '#64748B',
      '#8B9BB2',
      invScale
    );

    // Kuzey / Güney dış spawn duvarlarında 1.5 px takım aksan şeridi
    ctx.lineWidth = 1.5 * invScale;
    ctx.strokeStyle = '#DA463E';
    ctx.beginPath();
    ctx.moveTo(MAP_BOUNDS.minX, MAP_BOUNDS.minZ);
    ctx.lineTo(MAP_BOUNDS.maxX, MAP_BOUNDS.minZ);
    ctx.stroke();

    ctx.strokeStyle = '#3B82F6';
    ctx.beginPath();
    ctx.moveTo(MAP_BOUNDS.minX, MAP_BOUNDS.maxZ);
    ctx.lineTo(MAP_BOUNDS.maxX, MAP_BOUNDS.maxZ);
    ctx.stroke();

    ctx.restore();

    // 3b. 10 m kesikli merkez menzil halkası
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(half, half, MID_RANGE_RING_METERS * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const cosYaw = Math.cos(state.centerYaw);
    const sinYaw = Math.sin(state.centerYaw);

    // 5. Bomba Patlama Dalgası (1.2 sn, turuncu #FB923C, 1.2 m -> 5.0 m)
    for (let i = 0; i < state.grenadePingsCount; i += 1) {
      const g = state.grenadePings[i];
      const vis = computeGrenadePingVisual(g.ageMs);
      if (!vis.active) continue;

      const dx = g.x - state.centerX;
      const dz = g.z - state.centerZ;
      const rx = dx * cosYaw - dz * sinYaw;
      const ry = dx * sinYaw + dz * cosYaw;
      const sx = half + rx * scale;
      const sy = half + ry * scale;
      const rPx = vis.radiusMeters * scale;

      if (sx + rPx < 0 || sx - rPx > cssSize || sy + rPx < 0 || sy - rPx > cssSize) {
        continue;
      }

      ctx.save();
      ctx.globalAlpha = vis.alpha;
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Poligon Hedef Mankenleri (yalnızca canlı/ayakta olanlar)
    if (state.mode === 'poligon' && state.dummiesCount > 0) {
      const dummyR = isCompact ? 2.4 : isTabletSize ? 2.8 : 3.2;
      for (let i = 0; i < state.dummiesCount; i += 1) {
        const d = state.dummies[i];
        const dx = d.x - state.centerX;
        const dz = d.z - state.centerZ;
        const rx = dx * cosYaw - dz * sinYaw;
        const ry = dx * sinYaw + dz * cosYaw;
        const sx = half + rx * scale;
        const sy = half + ry * scale;

        if (sx < -dummyR || sx > cssSize + dummyR || sy < -dummyR || sy > cssSize + dummyR) {
          continue;
        }

        ctx.beginPath();
        ctx.arc(sx, sy, dummyR, 0, Math.PI * 2);
        ctx.fillStyle = '#FBBF24';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#090B0F';
        ctx.stroke();

        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(sx - 0.6, sy - 0.6, 1.2, 1.2);
      }
    }

    // 7. Canlı Takım Arkadaşları (veya İzleyici modunda iki takımın tüm canlı oyuncuları)
    if (state.alliesCount > 0) {
      const allyR = isCompact ? 2.8 : isTabletSize ? 3.4 : 3.8;
      for (let i = 0; i < state.alliesCount; i += 1) {
        const ally = state.allies[i];
        const dx = ally.x - state.centerX;
        const dz = ally.z - state.centerZ;
        const rx = dx * cosYaw - dz * sinYaw;
        const ry = dx * sinYaw + dz * cosYaw;
        const sx = half + rx * scale;
        const sy = half + ry * scale;

        if (sx < -allyR - 2 || sx > cssSize + allyR + 2 || sy < -allyR - 2 || sy > cssSize + allyR + 2) {
          continue;
        }

        const fill = ally.team === 'red' ? '#FF5A52' : '#60A5FA';

        // Kısa 2 px bakış tırnağı
        const relYaw = ally.yaw - state.centerYaw;
        const dirX = -Math.sin(relYaw);
        const dirY = -Math.cos(relYaw);
        ctx.strokeStyle = fill;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + dirX * allyR, sy + dirY * allyR);
        ctx.lineTo(sx + dirX * (allyR + 2.2), sy + dirY * (allyR + 2.2));
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sx, sy, allyR, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#090B0F';
        ctx.stroke();
      }
    }

    // 8. Düşman Ateş Sinyalleri (2.5 sn sönüm; menzil dışı kenar yön oku)
    if (state.enemyPingsCount > 0) {
      const enemyR = isCompact ? 3.0 : isTabletSize ? 3.6 : 4.2;
      const edgeInset = 6;
      const innerMin = edgeInset;
      const innerMax = cssSize - edgeInset;

      for (let i = 0; i < state.enemyPingsCount; i += 1) {
        const ping = state.enemyPings[i];
        const alpha = computeEnemyPingAlpha(ping.ageMs);
        if (alpha <= 0.005) continue;

        const dx = ping.x - state.centerX;
        const dz = ping.z - state.centerZ;
        const rx = dx * cosYaw - dz * sinYaw;
        const ry = dx * sinYaw + dz * cosYaw;
        const sx = half + rx * scale;
        const sy = half + ry * scale;
        const color = ping.team === 'red' ? '#FF4D45' : '#38BDF8';

        ctx.save();
        if (sx >= innerMin && sx <= innerMax && sy >= innerMin && sy <= innerMax) {
          // İlk 650 ms genişleyen nabız halkası
          if (ping.ageMs < ENEMY_PULSE_DURATION_MS) {
            if (state.reducedMotion) {
              ctx.globalAlpha = 0.55 * alpha;
              ctx.strokeStyle = color;
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.arc(sx, sy, enemyR + 3.5, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              const pT = ping.ageMs / ENEMY_PULSE_DURATION_MS;
              const pulseR = 4.5 + (13 - 4.5) * pT;
              ctx.globalAlpha = 0.85 * (1 - pT);
              ctx.strokeStyle = color;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Parlak düşman çekirdek noktası
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(sx, sy, enemyR, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = '#090B0F';
          ctx.stroke();
        } else {
          // Menzil dışı: kare iç kenarına kenetlenen küçük 5 px yön üçgeni
          const edge = clampToSquareBorder(rx, ry, cssSize, edgeInset);
          const triSize = isCompact ? 4.2 : 5;
          ctx.globalAlpha = alpha;
          ctx.translate(edge.x, edge.y);
          ctx.rotate(edge.angleRad);
          ctx.beginPath();
          ctx.moveTo(triSize, 0);
          ctx.lineTo(-triSize * 0.75, -triSize * 0.72);
          ctx.lineTo(-triSize * 0.75, triSize * 0.72);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = '#090B0F';
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 9a. 90° Bakış Konisi (FOV Konisi — merkezden yukarıya ±45°)
    const fovRadius = cssSize * 0.38;
    const fovGrad = ctx.createRadialGradient(half, half, 2, half, half, fovRadius);
    fovGrad.addColorStop(0, 'rgba(243, 245, 248, 0.16)');
    fovGrad.addColorStop(1, 'rgba(243, 245, 248, 0)');
    ctx.fillStyle = fovGrad;
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.arc(half, half, fovRadius, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.closePath();
    ctx.fill();

    // 9b. Merkez Oyuncu Yön Oku (daima yukarı bakan keskin beyaz chevron)
    const chevScale = isCompact ? 0.78 : isTabletSize ? 0.9 : 1.0;
    if (state.isSpectator && state.spectatedTeam) {
      ctx.beginPath();
      ctx.arc(half, half, 7.5 * chevScale, 0, Math.PI * 2);
      ctx.strokeStyle = state.spectatedTeam === 'red' ? '#DA463E' : '#3B82F6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(half, half);
    ctx.beginPath();
    ctx.moveTo(0, -6.5 * chevScale);
    ctx.lineTo(5.0 * chevScale, 4.5 * chevScale);
    ctx.lineTo(0, 1.8 * chevScale);
    ctx.lineTo(-5.0 * chevScale, 4.5 * chevScale);
    ctx.closePath();
    ctx.fillStyle = '#F3F5F8';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#090B0F';
    ctx.stroke();
    ctx.restore();

    // 10. Dönen Kuzey (K) İşareti
    const northPos = computeNorthMarkerPosition(state.centerYaw, cssSize);
    const badgeSize = isCompact ? 12 : 14;
    const badgeHalf = badgeSize / 2;

    ctx.fillStyle = '#090B0F';
    ctx.fillRect(northPos.x - badgeHalf, northPos.y - badgeHalf, badgeSize, badgeSize);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      northPos.x - badgeHalf + 0.5,
      northPos.y - badgeHalf + 0.5,
      badgeSize - 1,
      badgeSize - 1
    );

    ctx.fillStyle = '#FF9A94';
    ctx.font = `700 ${isCompact ? 7.5 : 8.5}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', northPos.x, northPos.y + 0.5);
  }

  private drawColliderBucket(
    ctx: CanvasRenderingContext2D,
    boxes: readonly MapCollider[],
    fillStyle: string,
    strokeStyle: string,
    lineWidth: number
  ): void {
    if (boxes.length === 0) return;
    ctx.fillStyle = fillStyle;
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;

    for (let i = 0; i < boxes.length; i += 1) {
      const b = boxes[i];
      const w = b.maxX - b.minX;
      const d = b.maxZ - b.minZ;
      ctx.fillRect(b.minX, b.minZ, w, d);
      ctx.strokeRect(b.minX, b.minZ, w, d);
    }
  }
}
