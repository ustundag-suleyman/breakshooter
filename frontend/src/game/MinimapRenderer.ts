import {
  CTF_CONFIG,
  DEFAULT_MAP_ID,
  GRENADE_CONFIG,
  RADAR_CONFIG,
  getMapDefinition,
  type CtfFlagStatus,
  type MapCollider,
  type MapDefinition,
  type MapId,
  type TeamId,
} from '@breakshooter/shared';

export interface MinimapCtfFlagState {
  team: TeamId;
  status: CtfFlagStatus;
  baseX: number;
  baseZ: number;
  x: number;
  z: number;
  isFriendlyCarrier: boolean;
  isLocalCarrier: boolean;
  dropReturnRemainingMs: number;
  carrierPingX?: number;
  carrierPingZ?: number;
  carrierPingAgeMs?: number;
}

export interface MinimapCtfState {
  localTeam: TeamId | null;
  localCarryingFlag: TeamId | null;
  redFlag: MinimapCtfFlagState;
  blueFlag: MinimapCtfFlagState;
  clockMs: number;
}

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
  centerY?: number;
  centerZ: number;
  centerYaw: number;
  allies: readonly MinimapAllyBlip[];
  alliesCount: number;
  enemyPings: readonly MinimapEnemyPing[];
  enemyPingsCount: number;
  grenadePings: readonly MinimapGrenadePing[];
  grenadePingsCount: number;
  dummies: readonly MinimapDummyBlip[];
  dummiesCount: number;
  reducedMotion: boolean;
  ctf?: MinimapCtfState | null;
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
const GRENADE_END_RADIUS_METERS = GRENADE_CONFIG.blastRadiusMeters;
const UPPER_LEVEL_THRESHOLD_Y = 2.6;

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
 * El bombası patlama dalgası: 1.2 sn boyunca 1.2 m -> 8.0 m (GRENADE_CONFIG.blastRadiusMeters) genişler, 0.85 -> 0 sönümlenir.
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
 * Saf Canvas 2D oyuncu merkezli dönen kare taktik mini harita çizicisi (v1.4.0).
 * Çoklu harita (20 m AVM / 32 m Liman), amber rampa taraması ve yarı-şeffaf yüksek köprü katmanı destekler.
 * Sıfır per-frame React setState ve sıfır dinamik nesne tahsisi ile 60 FPS çalışır.
 */
export class MinimapRenderer {
  private readonly mapDef: MapDefinition;
  private readonly coverLowBoxes: MapCollider[] = [];
  private readonly coverMedBoxes: MapCollider[] = [];
  private readonly fountainWaterBoxes: MapCollider[] = [];
  private readonly interiorWallBoxes: MapCollider[] = [];
  private readonly shellWallBoxes: MapCollider[] = [];
  private readonly rampBoxes: MapCollider[] = [];
  private readonly catwalkBoxes: MapCollider[] = [];
  private readonly upperWallBoxes: MapCollider[] = [];

  private cachedCanvas: HTMLCanvasElement | null = null;
  private cachedCtx: CanvasRenderingContext2D | null = null;
  private lastPixelSize = 0;

  constructor(
    mapOrColliders: MapDefinition | MapId | readonly MapCollider[] = DEFAULT_MAP_ID
  ) {
    let colliders: readonly MapCollider[];
    if (typeof mapOrColliders === 'string') {
      this.mapDef = getMapDefinition(mapOrColliders);
      colliders = this.mapDef.colliders;
    } else if (Array.isArray(mapOrColliders)) {
      this.mapDef = getMapDefinition(DEFAULT_MAP_ID);
      colliders = mapOrColliders;
    } else {
      this.mapDef = mapOrColliders as MapDefinition;
      colliders = this.mapDef.colliders;
    }

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (box.category === 'floor' || box.category === 'ceiling') continue;

      if (box.category === 'ramp') {
        this.rampBoxes.push(box);
      } else if (box.category === 'catwalk') {
        this.catwalkBoxes.push(box);
      } else if (box.material === 'fountain_water') {
        this.fountainWaterBoxes.push(box);
      } else if (box.zone === 'shell') {
        this.shellWallBoxes.push(box);
      } else if (box.minY >= UPPER_LEVEL_THRESHOLD_Y) {
        this.upperWallBoxes.push(box);
      } else if (box.category === 'cover_low') {
        this.coverLowBoxes.push(box);
      } else if (box.category === 'cover_med') {
        this.coverMedBoxes.push(box);
      } else {
        this.interiorWallBoxes.push(box);
      }
    }
  }

  public getMapId(): MapId {
    return this.mapDef.id;
  }

  public getRangeMeters(): number {
    return this.mapDef.radarRangeMeters;
  }

  public getRampCount(): number {
    return this.rampBoxes.length;
  }

  public getCatwalkCount(): number {
    return this.catwalkBoxes.length;
  }

  public getDrawableColliderCount(): number {
    return (
      this.coverLowBoxes.length +
      this.coverMedBoxes.length +
      this.fountainWaterBoxes.length +
      this.interiorWallBoxes.length +
      this.shellWallBoxes.length +
      this.rampBoxes.length +
      this.catwalkBoxes.length +
      this.upperWallBoxes.length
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
    const rangeMeters = this.mapDef.radarRangeMeters;
    const midRangeRingMeters = rangeMeters / 2;
    const gridStepMeters = rangeMeters >= 28 ? 8 : 4;
    const scale = half / rangeMeters;
    const invScale = 1 / scale;
    const isCompact = cssSize <= 104;
    const isTabletSize = !isCompact && cssSize <= 148;
    const bounds = this.mapDef.bounds;
    const spawnLines = this.mapDef.spawnLines;
    const onUpperLevel = (state.centerY ?? 0) >= UPPER_LEVEL_THRESHOLD_Y;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Harita Dışı Boşluk
    ctx.fillStyle = '#090B0F';
    ctx.fillRect(0, 0, cssSize, cssSize);

    // 2–5. Oyuncu merkezli dönen dünya katmanı (zemin, deniz ipucu, spawn tonları, ızgara, geometri, rampalar & köprüler)
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(state.centerYaw);
    ctx.scale(scale, scale);
    ctx.translate(-state.centerX, -state.centerZ);

    const floorW = bounds.maxX - bounds.minX;
    const floorD = bounds.maxZ - bounds.minZ;

    // 2a. Harita Dışı Çevre İpucu (Liman doğu deniz şeridi / Tarihi Kasaba kum çerçevesi / Karlı Üs kar & bazalt uçurum çerçevesi)
    if (this.mapDef.id === 'abandoned_port') {
      ctx.fillStyle = 'rgba(30, 64, 94, 0.38)';
      ctx.fillRect(bounds.maxX, bounds.minZ - 16, 12, floorD + 32);
    } else if (this.mapDef.id === 'desert') {
      ctx.fillStyle = 'rgba(196, 164, 112, 0.10)';
      ctx.fillRect(bounds.minX - 10, bounds.minZ - 10, floorW + 20, floorD + 20);
    } else if (this.mapDef.id === 'snow_base') {
      ctx.fillStyle = 'rgba(196, 214, 232, 0.14)';
      ctx.fillRect(bounds.minX - 12, bounds.minZ - 12, floorW + 24, floorD + 24);
      ctx.fillStyle = 'rgba(45, 56, 70, 0.42)';
      ctx.fillRect(bounds.maxX, bounds.minZ - 12, 12, floorD + 24);
    }

    // 2b. Yürünebilir zemin & Kırmızı / Mavi spawn bölgeleri (köşe spawnZones veya tam-en spawnLines)
    ctx.fillStyle = '#151B24';
    ctx.fillRect(bounds.minX, bounds.minZ, floorW, floorD);

    const spawnZones = this.mapDef.spawnZones;
    if (spawnZones) {
      const red = spawnZones.red;
      const blue = spawnZones.blue;

      // NW Kırmızı Üs köşe dikdörtgeni
      ctx.fillStyle = 'rgba(218, 70, 62, 0.16)';
      ctx.fillRect(red.minX, red.minZ, red.maxX - red.minX, red.maxZ - red.minZ);
      ctx.strokeStyle = 'rgba(218, 70, 62, 0.48)';
      ctx.lineWidth = invScale;
      ctx.strokeRect(red.minX, red.minZ, red.maxX - red.minX, red.maxZ - red.minZ);

      // SE Mavi Üs köşe dikdörtgeni
      ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.fillRect(blue.minX, blue.minZ, blue.maxX - blue.minX, blue.maxZ - blue.minZ);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.48)';
      ctx.lineWidth = invScale;
      ctx.strokeRect(blue.minX, blue.minZ, blue.maxX - blue.minX, blue.maxZ - blue.minZ);
    } else {
      // Kırmızı Spawn (Kuzey)
      ctx.fillStyle = 'rgba(218, 70, 62, 0.16)';
      ctx.fillRect(
        bounds.minX,
        bounds.minZ,
        floorW,
        spawnLines.redMaxZ - bounds.minZ
      );
      ctx.strokeStyle = 'rgba(218, 70, 62, 0.40)';
      ctx.lineWidth = invScale;
      ctx.beginPath();
      ctx.moveTo(bounds.minX, spawnLines.redMaxZ);
      ctx.lineTo(bounds.maxX, spawnLines.redMaxZ);
      ctx.stroke();

      // Mavi Spawn (Güney)
      ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.fillRect(
        bounds.minX,
        spawnLines.blueMinZ,
        floorW,
        bounds.maxZ - spawnLines.blueMinZ
      );
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.40)';
      ctx.beginPath();
      ctx.moveTo(bounds.minX, spawnLines.blueMinZ);
      ctx.lineTo(bounds.maxX, spawnLines.blueMinZ);
      ctx.stroke();
    }

    // 3a. Dinamik aralıklı (4 m AVM / 8 m Liman) ince taktik ızgara
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.045)';
    ctx.lineWidth = invScale;
    ctx.beginPath();
    const gridStartX = Math.ceil((bounds.minX + 0.001) / gridStepMeters) * gridStepMeters;
    for (let x = gridStartX; x < bounds.maxX; x += gridStepMeters) {
      ctx.moveTo(x, bounds.minZ);
      ctx.lineTo(x, bounds.maxZ);
    }
    const gridStartZ = Math.ceil((bounds.minZ + 0.001) / gridStepMeters) * gridStepMeters;
    for (let z = gridStartZ; z < bounds.maxZ; z += gridStepMeters) {
      ctx.moveTo(bounds.minX, z);
      ctx.lineTo(bounds.maxX, z);
    }
    ctx.stroke();

    // 4a. Zemin Katı Engelleri (üst kattayken opaklık 0.62'ye inerek köprü/2F odağını güçlendirir)
    if (onUpperLevel) {
      ctx.save();
      ctx.globalAlpha = 0.62;
    }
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
    if (onUpperLevel) {
      ctx.restore();
    }

    // 4b. Rampalar / Merdivenler (amber basamak taraması)
    if (this.rampBoxes.length > 0) {
      this.drawColliderBucket(
        ctx,
        this.rampBoxes,
        'rgba(212, 164, 56, 0.22)',
        'rgba(234, 179, 8, 0.62)',
        invScale
      );
    }

    // 4c. Yüksek Yürüme Köprüleri & 2. Kat (yarı-şeffaf çelik-camgöbeği katman)
    if (this.catwalkBoxes.length > 0) {
      ctx.save();
      if (onUpperLevel) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 1.4 * invScale;
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 1.25 * invScale;
        ctx.setLineDash([2.5 * invScale, 2.0 * invScale]);
      }
      for (let i = 0; i < this.catwalkBoxes.length; i += 1) {
        const b = this.catwalkBoxes[i];
        const w = b.maxX - b.minX;
        const d = b.maxZ - b.minZ;
        ctx.fillRect(b.minX, b.minZ, w, d);
        ctx.strokeRect(b.minX, b.minZ, w, d);
      }
      ctx.restore();
    }

    // 4d. 2. Kat Duvarları & Korkulukları (minY >= 2.6: zemindeyken koridoru karartmaz, üst kattayken net çizilir)
    if (this.upperWallBoxes.length > 0) {
      if (onUpperLevel) {
        this.drawColliderBucket(
          ctx,
          this.upperWallBoxes,
          '#94A3B8',
          '#CBD5E1',
          invScale
        );
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
        ctx.lineWidth = 0.8 * invScale;
        for (let i = 0; i < this.upperWallBoxes.length; i += 1) {
          const b = this.upperWallBoxes[i];
          ctx.strokeRect(b.minX, b.minZ, b.maxX - b.minX, b.maxZ - b.minZ);
        }
        ctx.restore();
      }
    }

    // Dış spawn duvarlarında 1.5 px takım aksan şeridi (köşe spawnZones veya tam-en N/S)
    ctx.lineWidth = 1.5 * invScale;
    if (spawnZones) {
      const red = spawnZones.red;
      const blue = spawnZones.blue;
      ctx.strokeStyle = '#DA463E';
      ctx.beginPath();
      ctx.moveTo(red.minX, red.maxZ);
      ctx.lineTo(red.minX, red.minZ);
      ctx.lineTo(red.maxX, red.minZ);
      ctx.stroke();

      ctx.strokeStyle = '#3B82F6';
      ctx.beginPath();
      ctx.moveTo(blue.maxX, blue.minZ);
      ctx.lineTo(blue.maxX, blue.maxZ);
      ctx.lineTo(blue.minX, blue.maxZ);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#DA463E';
      ctx.beginPath();
      ctx.moveTo(bounds.minX, bounds.minZ);
      ctx.lineTo(bounds.maxX, bounds.minZ);
      ctx.stroke();

      ctx.strokeStyle = '#3B82F6';
      ctx.beginPath();
      ctx.moveTo(bounds.minX, bounds.maxZ);
      ctx.lineTo(bounds.maxX, bounds.maxZ);
      ctx.stroke();
    }

    ctx.restore();

    // 3b. Kesikli orta menzil halkası (10 m AVM / 16 m Liman)
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(half, half, midRangeRingMeters * scale, 0, Math.PI * 2);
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

    // 7. Canlı Takım Arkadaşları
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

    // 8b. v1.8.0 CTF Bayrak Kaidesi, Üste/Düşmüş İkonları, Dost Taşıyıcı & 2 sn Düşman Taşıyıcı Ping'i
    if (state.mode === 'multiplayer' && state.ctf) {
      this.drawCtfOverlay(ctx, state.ctf, {
        cssSize,
        half,
        scale,
        centerX: state.centerX,
        centerZ: state.centerZ,
        cosYaw,
        sinYaw,
        isCompact,
        reducedMotion: state.reducedMotion,
      });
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

  private drawCtfOverlay(
    ctx: CanvasRenderingContext2D,
    ctf: MinimapCtfState,
    view: {
      cssSize: number;
      half: number;
      scale: number;
      centerX: number;
      centerZ: number;
      cosYaw: number;
      sinYaw: number;
      isCompact: boolean;
      reducedMotion: boolean;
    }
  ): void {
    const flags: readonly MinimapCtfFlagState[] = [ctf.redFlag, ctf.blueFlag];
    const edgeInset = view.isCompact ? 7 : 9;
    const innerMin = edgeInset;
    const innerMax = view.cssSize - edgeInset;

    const project = (wx: number, wz: number) => {
      const dx = wx - view.centerX;
      const dz = wz - view.centerZ;
      const rx = dx * view.cosYaw - dz * view.sinYaw;
      const ry = dx * view.sinYaw + dz * view.cosYaw;
      return {
        rx,
        ry,
        sx: view.half + rx * view.scale,
        sy: view.half + ry * view.scale,
      };
    };

    const drawPixelFlagGlyph = (
      x: number,
      y: number,
      fillHex: string,
      alpha: number,
      scaleFactor = 1
    ) => {
      const s = scaleFactor;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      // Direk
      ctx.fillStyle = '#090B0F';
      ctx.fillRect(-3.5 * s, -5.5 * s, 2.2 * s, 10.5 * s);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-3.0 * s, -5.0 * s, 1.3 * s, 9.5 * s);
      // Flama
      ctx.fillStyle = fillHex;
      ctx.strokeStyle = '#090B0F';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-1.7 * s, -4.8 * s);
      ctx.lineTo(4.8 * s, -2.5 * s);
      ctx.lineTo(-1.7 * s, 0.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 1. Üs kaidesi halkaları (her zaman görünür)
    for (let i = 0; i < flags.length; i += 1) {
      const flag = flags[i];
      const baseP = project(flag.baseX, flag.baseZ);
      const inBounds =
        baseP.sx >= innerMin &&
        baseP.sx <= innerMax &&
        baseP.sy >= innerMin &&
        baseP.sy <= innerMax;
      if (!inBounds) continue;

      const isOwnBase = ctf.localTeam !== null && flag.team === ctf.localTeam;
      const canDeliverHere =
        isOwnBase && ctf.localCarryingFlag !== null && flag.status === 'at_base';
      const baseColor = flag.team === 'red' ? '#EF4444' : '#3B82F6';

      ctx.save();
      ctx.strokeStyle = canDeliverHere ? '#22C55E' : baseColor;
      ctx.lineWidth = canDeliverHere ? 1.8 : 1.25;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      ctx.arc(baseP.sx, baseP.sy, canDeliverHere ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.stroke();
      if (canDeliverHere) {
        ctx.setLineDash([]);
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(baseP.sx, baseP.sy, 9.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Bayrak durum ikonları (at_base, dropped, dost taşıyıcı, düşman taşıyıcı 2 sn ping)
    for (let i = 0; i < flags.length; i += 1) {
      const flag = flags[i];
      const teamColor = flag.team === 'red' ? '#EF4444' : '#3B82F6';

      if (flag.status === 'at_base') {
        const p = project(flag.baseX, flag.baseZ);
        const inBounds =
          p.sx >= innerMin && p.sx <= innerMax && p.sy >= innerMin && p.sy <= innerMax;
        if (inBounds) {
          drawPixelFlagGlyph(p.sx, p.sy, teamColor, 0.96, view.isCompact ? 0.85 : 1);
        } else {
          const edge = clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset);
          drawPixelFlagGlyph(edge.x, edge.y, teamColor, 0.78, view.isCompact ? 0.72 : 0.82);
        }
        continue;
      }

      if (flag.status === 'dropped') {
        const p = project(flag.x, flag.z);
        const inBounds =
          p.sx >= innerMin && p.sx <= innerMax && p.sy >= innerMin && p.sy <= innerMax;
        const blinkAlpha = view.reducedMotion
          ? 0.95
          : 0.55 + Math.abs(Math.sin((ctf.clockMs / 1000) * Math.PI * 2)) * 0.45;
        const drawX = inBounds
          ? p.sx
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).x;
        const drawY = inBounds
          ? p.sy
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).y;

        // Kalan 20 sn oran yayı
        const ratio = Math.max(
          0,
          Math.min(1, flag.dropReturnRemainingMs / (CTF_CONFIG.dropReturnSeconds * 1000))
        );
        ctx.save();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(
          drawX,
          drawY,
          view.isCompact ? 6.2 : 7.4,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * ratio
        );
        ctx.stroke();
        ctx.restore();

        drawPixelFlagGlyph(drawX, drawY, teamColor, blinkAlpha, view.isCompact ? 0.85 : 0.98);
        continue;
      }

      // status === 'carried'
      if (flag.isLocalCarrier) {
        continue; // Merkez okun kendi üzerinde kirlilik yapma
      }

      if (flag.isFriendlyCarrier) {
        // Dost taşıyıcı: canlı konumda parlak rakip-rengi bayrak rozeti + yumuşak halka
        const p = project(flag.x, flag.z);
        const inBounds =
          p.sx >= innerMin && p.sx <= innerMax && p.sy >= innerMin && p.sy <= innerMax;
        const drawX = inBounds
          ? p.sx
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).x;
        const drawY = inBounds
          ? p.sy
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).y;

        ctx.save();
        ctx.strokeStyle = '#FDE68A';
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(drawX, drawY, view.isCompact ? 5.8 : 7.0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawPixelFlagGlyph(drawX, drawY - 2, teamColor, 1, view.isCompact ? 0.82 : 0.92);
        continue;
      }

      // Düşman taşıyıcı: 2 sn periyotlu ping konumu + 1.4 sn genişleyen nabız halkası (anti-wallhack)
      if (
        typeof flag.carrierPingX === 'number' &&
        typeof flag.carrierPingZ === 'number'
      ) {
        const pingAgeMs = Math.max(0, flag.carrierPingAgeMs ?? 0);
        const visibleMs = CTF_CONFIG.enemyCarrierPingVisibleMs;
        const p = project(flag.carrierPingX, flag.carrierPingZ);
        const inBounds =
          p.sx >= innerMin && p.sx <= innerMax && p.sy >= innerMin && p.sy <= innerMax;
        const drawX = inBounds
          ? p.sx
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).x;
        const drawY = inBounds
          ? p.sy
          : clampToSquareBorder(p.rx, p.ry, view.cssSize, edgeInset).y;

        if (pingAgeMs <= visibleMs) {
          const t = pingAgeMs / Math.max(1, visibleMs);
          const pulseR = view.reducedMotion ? 7.5 : 3.0 + (13.0 - 3.0) * t;
          const pulseAlpha = view.reducedMotion ? 0.72 : 0.95 * (1 - t);

          ctx.save();
          ctx.strokeStyle = '#FBBF24';
          ctx.globalAlpha = pulseAlpha;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(drawX, drawY, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          drawPixelFlagGlyph(drawX, drawY, teamColor, 0.95 - t * 0.35, view.isCompact ? 0.85 : 0.95);
        } else {
          // 1.4–2.0 sn arası soluk son ping noktası
          drawPixelFlagGlyph(drawX, drawY, teamColor, 0.35, view.isCompact ? 0.75 : 0.82);
        }
      }
    }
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
