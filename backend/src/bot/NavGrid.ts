import {
  AVM_MAP_COLLIDERS,
  AVM_PATROL_WAYPOINTS,
  DEFAULT_MAP_ID,
  MAP_BOUNDS,
  PLAYER_PHYSICS,
  getMapDefinition,
  type MapCollider,
  type MapId,
  type MapPatrolWaypoint,
} from '@breakshooter/shared';

export interface NavPoint {
  x: number;
  z: number;
  y?: number;
}

export type NavLane =
  | 'west'
  | 'mid'
  | 'east'
  | 'north'
  | 'south'
  | 'hangar'
  | 'west_yard'
  | 'control'
  | 'catwalk'
  | 'east_yard'
  | 'quay'
  | 'base'
  | 'conn'
  | 'site_a'
  | 'terrace'
  | 'site_b'
  | 'north_road'
  | 'south_road'
  | 'west_flank'
  | 'center_bridge'
  | 'catwalk_high'
  | 'east_bunker';

export interface PatrolWaypoint {
  id: string;
  lane: string;
  x: number;
  y: number;
  z: number;
}

export interface NavGridOptions {
  cellSize?: number;
  agentRadius?: number;
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
  multiLayer?: boolean;
  maxStepUp?: number;
  maxStepDown?: number;
  patrolWaypoints?: readonly MapPatrolWaypoint[];
}

const DEFAULT_CELL_SIZE = 0.5;
const DEFAULT_PORT_CELL_SIZE = 1.0;
const DEFAULT_AGENT_RADIUS = PLAYER_PHYSICS.halfWidth + 0.12; // 0.47 m
const DEFAULT_MAX_STEP_UP = PLAYER_PHYSICS.maxStepHeight; // 0.36 m
const DEFAULT_MAX_STEP_DOWN = 0.45;
const HEADROOM_MIN_CLEARANCE = 0.05;
const HEADROOM_MAX_CLEARANCE = 1.78;
const STEP_EPS = 1e-5;
const SAME_LAYER_SNAP_TOLERANCE = 0.65;
const SQRT2 = Math.SQRT2;

const NEIGHBOR_DC = [1, -1, 0, 0, 1, 1, -1, -1] as const;
const NEIGHBOR_DR = [0, 0, 1, -1, 1, -1, 1, -1] as const;
const NEIGHBOR_COST = [1, 1, 1, 1, SQRT2, SQRT2, SQRT2, SQRT2] as const;

function roundSurfaceY(y: number): number {
  return Math.round(y * 1000) / 1000;
}

/**
 * Harita AABB çarpışma kutularından tek seferde üretilen 2D (AVM) veya 2.5D çok katlı
 * (Terk Edilmiş Liman, Tarihi Kasaba, Karlı Askeri Üs) yürünebilir ızgara ve sıfır-tahsisli
 * (generation-indexed) 8-yönlü A* yol bulucu.
 */
export class NavGrid {
  public readonly cellSize: number;
  public readonly agentRadius: number;
  public readonly minX: number;
  public readonly maxX: number;
  public readonly minZ: number;
  public readonly maxZ: number;
  public readonly cols: number;
  public readonly rows: number;
  public readonly multiLayer: boolean;
  public readonly maxStepUp: number;
  public readonly maxStepDown: number;

  private readonly walkable: Uint8Array;
  private readonly cellNodeStart: Int32Array;
  private readonly cellNodeCount: Uint8Array;
  private readonly nodeCol: Int16Array;
  private readonly nodeRow: Int16Array;
  private readonly nodeY: Float32Array;
  private readonly nodeCount: number;

  private readonly gScore: Float32Array;
  private readonly fScore: Float32Array;
  private readonly parent: Int32Array;
  private readonly visitedGen: Uint32Array;
  private readonly closedGen: Uint32Array;
  private readonly heapIdx: Int32Array;
  private readonly heapPos: Int32Array;
  private searchGen = 0;

  private readonly patrolWaypoints: readonly PatrolWaypoint[];
  private readonly waypointsByLane: ReadonlyMap<string, readonly PatrolWaypoint[]>;

  constructor(
    colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS,
    options: NavGridOptions = {}
  ) {
    this.cellSize = options.cellSize ?? DEFAULT_CELL_SIZE;
    this.agentRadius = options.agentRadius ?? DEFAULT_AGENT_RADIUS;
    this.minX = options.minX ?? MAP_BOUNDS.minX;
    this.maxX = options.maxX ?? MAP_BOUNDS.maxX;
    this.minZ = options.minZ ?? MAP_BOUNDS.minZ;
    this.maxZ = options.maxZ ?? MAP_BOUNDS.maxZ;
    this.multiLayer = options.multiLayer ?? false;
    this.maxStepUp = options.maxStepUp ?? DEFAULT_MAX_STEP_UP;
    this.maxStepDown = options.maxStepDown ?? DEFAULT_MAX_STEP_DOWN;

    this.cols = Math.max(1, Math.round((this.maxX - this.minX) / this.cellSize));
    this.rows = Math.max(1, Math.round((this.maxZ - this.minZ) / this.cellSize));

    const totalCells = this.cols * this.rows;
    this.walkable = new Uint8Array(totalCells);
    this.cellNodeStart = new Int32Array(totalCells);
    this.cellNodeCount = new Uint8Array(totalCells);

    if (this.multiLayer) {
      const built = this.rasterizeMultiLayer(colliders);
      this.nodeCol = built.nodeCol;
      this.nodeRow = built.nodeRow;
      this.nodeY = built.nodeY;
      this.nodeCount = built.nodeCount;
    } else {
      this.walkable.fill(1);
      this.rasterizeSingleLayer(colliders);
      const built = this.buildSingleLayerNodes();
      this.nodeCol = built.nodeCol;
      this.nodeRow = built.nodeRow;
      this.nodeY = built.nodeY;
      this.nodeCount = built.nodeCount;
    }

    const bufSize = Math.max(1, this.nodeCount);
    this.gScore = new Float32Array(bufSize);
    this.fScore = new Float32Array(bufSize);
    this.parent = new Int32Array(bufSize);
    this.visitedGen = new Uint32Array(bufSize);
    this.closedGen = new Uint32Array(bufSize);
    this.heapIdx = new Int32Array(bufSize);
    this.heapPos = new Int32Array(bufSize);

    const sourceWaypoints = options.patrolWaypoints ?? AVM_PATROL_WAYPOINTS;
    const validWaypoints: PatrolWaypoint[] = [];
    const byLane = new Map<string, PatrolWaypoint[]>();

    for (const wp of sourceWaypoints) {
      const snapped = this.findNearestWalkable(
        wp.x,
        wp.z,
        this.multiLayer ? wp.y : undefined
      );
      const entry: PatrolWaypoint = {
        id: wp.id,
        lane: wp.lane,
        x: snapped.x,
        y: snapped.y ?? wp.y,
        z: snapped.z,
      };
      validWaypoints.push(entry);
      let list = byLane.get(wp.lane);
      if (!list) {
        list = [];
        byLane.set(wp.lane, list);
      }
      list.push(entry);
    }

    this.patrolWaypoints = validWaypoints;
    this.waypointsByLane = byLane;
  }

  private rasterizeSingleLayer(colliders: readonly MapCollider[]): void {
    const pad = this.agentRadius;
    const minHeightBlock = 0.05;
    const maxHeightBlock = PLAYER_PHYSICS.standingHeight;

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (box.category === 'floor' || box.category === 'ceiling') continue;
      if (box.maxY <= minHeightBlock || box.minY >= maxHeightBlock) continue;

      const bMinX = box.minX - pad;
      const bMaxX = box.maxX + pad;
      const bMinZ = box.minZ - pad;
      const bMaxZ = box.maxZ + pad;

      const cStart = Math.max(
        0,
        Math.floor((bMinX - this.minX) / this.cellSize)
      );
      const cEnd = Math.min(
        this.cols - 1,
        Math.floor((bMaxX - this.minX) / this.cellSize)
      );
      const rStart = Math.max(
        0,
        Math.floor((bMinZ - this.minZ) / this.cellSize)
      );
      const rEnd = Math.min(
        this.rows - 1,
        Math.floor((bMaxZ - this.minZ) / this.cellSize)
      );

      for (let r = rStart; r <= rEnd; r += 1) {
        const cz = this.minZ + (r + 0.5) * this.cellSize;
        if (cz < bMinZ || cz > bMaxZ) continue;
        const rowOffset = r * this.cols;
        for (let c = cStart; c <= cEnd; c += 1) {
          const cx = this.minX + (c + 0.5) * this.cellSize;
          if (cx >= bMinX && cx <= bMaxX) {
            this.walkable[rowOffset + c] = 0;
          }
        }
      }
    }

    // Dış sınır kenarlarına güvenlik payı
    for (let r = 0; r < this.rows; r += 1) {
      const cz = this.minZ + (r + 0.5) * this.cellSize;
      const nearZEdge = cz < this.minZ + pad || cz > this.maxZ - pad;
      const rowOffset = r * this.cols;
      for (let c = 0; c < this.cols; c += 1) {
        if (nearZEdge) {
          this.walkable[rowOffset + c] = 0;
          continue;
        }
        const cx = this.minX + (c + 0.5) * this.cellSize;
        if (cx < this.minX + pad || cx > this.maxX - pad) {
          this.walkable[rowOffset + c] = 0;
        }
      }
    }
  }

  private buildSingleLayerNodes(): {
    nodeCol: Int16Array;
    nodeRow: Int16Array;
    nodeY: Float32Array;
    nodeCount: number;
  } {
    let count = 0;
    const total = this.cols * this.rows;
    for (let i = 0; i < total; i += 1) {
      if (this.walkable[i] === 1) count += 1;
    }

    const nodeCol = new Int16Array(count);
    const nodeRow = new Int16Array(count);
    const nodeY = new Float32Array(count);

    let cursor = 0;
    for (let r = 0; r < this.rows; r += 1) {
      const rowOffset = r * this.cols;
      for (let c = 0; c < this.cols; c += 1) {
        const cellIdx = rowOffset + c;
        this.cellNodeStart[cellIdx] = cursor;
        if (this.walkable[cellIdx] === 1) {
          nodeCol[cursor] = c;
          nodeRow[cursor] = r;
          nodeY[cursor] = 0;
          this.cellNodeCount[cellIdx] = 1;
          cursor += 1;
        } else {
          this.cellNodeCount[cellIdx] = 0;
        }
      }
    }

    return { nodeCol, nodeRow, nodeY, nodeCount: count };
  }

  /**
   * 2.5D çok katlı rasterizasyon:
   * 1) Her (col, row) hücresinde floor | catwalk | ramp üst yüzeylerinden aday surfaceY katmanlarını toplar.
   * 2) Tüm çarpışma kutularına karşı agentRadius (0.47m) ve [sy + 0.05 .. sy + 1.78] kafa boşluğunu doğrular.
   * 3) Geçerli yüzeyleri CSR düğüm dizisine sıkıştırır.
   */
  private rasterizeMultiLayer(colliders: readonly MapCollider[]): {
    nodeCol: Int16Array;
    nodeRow: Int16Array;
    nodeY: Float32Array;
    nodeCount: number;
  } {
    const totalCells = this.cols * this.rows;
    const pad = this.agentRadius;
    const candidates: Array<number[] | null> = new Array(totalCells).fill(null);

    // 1. Yürünebilir yüzeylerden aday surfaceY yüksekliklerini topla
    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (
        box.category !== 'floor' &&
        box.category !== 'catwalk' &&
        box.category !== 'ramp'
      ) {
        continue;
      }

      const sy = roundSurfaceY(box.maxY);
      const cStart = Math.max(
        0,
        Math.floor((box.minX - this.minX) / this.cellSize) - 1
      );
      const cEnd = Math.min(
        this.cols - 1,
        Math.ceil((box.maxX - this.minX) / this.cellSize) + 1
      );
      const rStart = Math.max(
        0,
        Math.floor((box.minZ - this.minZ) / this.cellSize) - 1
      );
      const rEnd = Math.min(
        this.rows - 1,
        Math.ceil((box.maxZ - this.minZ) / this.cellSize) + 1
      );

      for (let r = rStart; r <= rEnd; r += 1) {
        const cz = this.minZ + (r + 0.5) * this.cellSize;
        if (
          cz < this.minZ + pad ||
          cz > this.maxZ - pad ||
          cz < box.minZ - STEP_EPS ||
          cz > box.maxZ + STEP_EPS
        ) {
          continue;
        }
        const rowOffset = r * this.cols;
        for (let c = cStart; c <= cEnd; c += 1) {
          const cx = this.minX + (c + 0.5) * this.cellSize;
          if (
            cx < this.minX + pad ||
            cx > this.maxX - pad ||
            cx < box.minX - STEP_EPS ||
            cx > box.maxX + STEP_EPS
          ) {
            continue;
          }

          const cellIdx = rowOffset + c;
          let list = candidates[cellIdx];
          if (!list) {
            list = [sy];
            candidates[cellIdx] = list;
          } else {
            let exists = false;
            for (let k = 0; k < list.length; k += 1) {
              if (Math.abs(list[k] - sy) < 1e-4) {
                exists = true;
                break;
              }
            }
            if (!exists) list.push(sy);
          }
        }
      }
    }

    // 2. Tüm çarpışma kutularına karşı agentRadius + [sy + 0.05 .. sy + 1.78] kafa boşluğunu ele
    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (box.maxY <= HEADROOM_MIN_CLEARANCE) continue;

      const bMinX = box.minX - pad;
      const bMaxX = box.maxX + pad;
      const bMinZ = box.minZ - pad;
      const bMaxZ = box.maxZ + pad;

      const cStart = Math.max(
        0,
        Math.floor((bMinX - this.minX) / this.cellSize)
      );
      const cEnd = Math.min(
        this.cols - 1,
        Math.floor((bMaxX - this.minX) / this.cellSize)
      );
      const rStart = Math.max(
        0,
        Math.floor((bMinZ - this.minZ) / this.cellSize)
      );
      const rEnd = Math.min(
        this.rows - 1,
        Math.floor((bMaxZ - this.minZ) / this.cellSize)
      );

      for (let r = rStart; r <= rEnd; r += 1) {
        const cz = this.minZ + (r + 0.5) * this.cellSize;
        if (cz <= bMinZ || cz >= bMaxZ) continue;
        const rowOffset = r * this.cols;
        for (let c = cStart; c <= cEnd; c += 1) {
          const cx = this.minX + (c + 0.5) * this.cellSize;
          if (cx <= bMinX || cx >= bMaxX) continue;

          const list = candidates[rowOffset + c];
          if (!list || list.length === 0) continue;

          for (let k = list.length - 1; k >= 0; k -= 1) {
            const sy = list[k];
            // Yürünebilir basamak/rampa üst yüzeyi agent'in tırmanabileceği maxStepUp içindeyse
            // (örn. 0.8–0.9 m derinlikli merdiven basamakları) kafa boşluğu engeli sayılmaz.
            if (
              (box.category === 'ramp' || box.category === 'catwalk') &&
              box.maxY <= sy + this.maxStepUp + STEP_EPS
            ) {
              continue;
            }
            const headMinY = sy + HEADROOM_MIN_CLEARANCE;
            const headMaxY = sy + HEADROOM_MAX_CLEARANCE;
            if (headMaxY > box.minY && headMinY < box.maxY) {
              list.splice(k, 1);
            }
          }
        }
      }
    }

    // 3. Hayatta kalan katmanları sıkıştır
    let totalNodes = 0;
    for (let i = 0; i < totalCells; i += 1) {
      const list = candidates[i];
      if (list && list.length > 0) {
        totalNodes += list.length;
      }
    }

    const nodeCol = new Int16Array(totalNodes);
    const nodeRow = new Int16Array(totalNodes);
    const nodeY = new Float32Array(totalNodes);

    let cursor = 0;
    for (let r = 0; r < this.rows; r += 1) {
      const rowOffset = r * this.cols;
      for (let c = 0; c < this.cols; c += 1) {
        const cellIdx = rowOffset + c;
        this.cellNodeStart[cellIdx] = cursor;
        const list = candidates[cellIdx];
        if (!list || list.length === 0) {
          this.cellNodeCount[cellIdx] = 0;
          this.walkable[cellIdx] = 0;
          continue;
        }
        if (list.length > 1) {
          list.sort((a, b) => a - b);
        }
        for (let k = 0; k < list.length; k += 1) {
          nodeCol[cursor] = c;
          nodeRow[cursor] = r;
          nodeY[cursor] = list[k];
          cursor += 1;
        }
        this.cellNodeCount[cellIdx] = list.length;
        this.walkable[cellIdx] = 1;
      }
    }

    return { nodeCol, nodeRow, nodeY, nodeCount: totalNodes };
  }

  public getNodeCount(): number {
    return this.nodeCount;
  }

  public getElevatedNodeCount(minY = 2.6): number {
    let count = 0;
    for (let i = 0; i < this.nodeCount; i += 1) {
      if (this.nodeY[i] >= minY) count += 1;
    }
    return count;
  }

  public getCellLayerYs(col: number, row: number): number[] {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return [];
    }
    const cellIdx = row * this.cols + col;
    const start = this.cellNodeStart[cellIdx];
    const count = this.cellNodeCount[cellIdx];
    const result: number[] = [];
    for (let i = 0; i < count; i += 1) {
      result.push(this.nodeY[start + i]);
    }
    return result;
  }

  public isCellWalkable(col: number, row: number): boolean {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return false;
    }
    return this.walkable[row * this.cols + col] === 1;
  }

  public isWorldWalkable(x: number, z: number, y?: number): boolean {
    const { col, row } = this.worldToCell(x, z);
    if (!this.isCellWalkable(col, row)) return false;
    if (y === undefined || !this.multiLayer) return true;

    const cellIdx = row * this.cols + col;
    const start = this.cellNodeStart[cellIdx];
    const count = this.cellNodeCount[cellIdx];
    for (let i = 0; i < count; i += 1) {
      if (Math.abs(this.nodeY[start + i] - y) <= this.maxStepDown + 0.05) {
        return true;
      }
    }
    return false;
  }

  public worldToCell(x: number, z: number): { col: number; row: number } {
    const col = Math.max(
      0,
      Math.min(this.cols - 1, Math.floor((x - this.minX) / this.cellSize))
    );
    const row = Math.max(
      0,
      Math.min(this.rows - 1, Math.floor((z - this.minZ) / this.cellSize))
    );
    return { col, row };
  }

  public cellToWorld(col: number, row: number, y?: number): NavPoint {
    const x = this.minX + (col + 0.5) * this.cellSize;
    const z = this.minZ + (row + 0.5) * this.cellSize;
    if (this.multiLayer && y !== undefined) {
      return { x, y, z };
    }
    return { x, z };
  }

  private nodeToWorld(nodeId: number): NavPoint {
    const col = this.nodeCol[nodeId];
    const row = this.nodeRow[nodeId];
    return this.cellToWorld(col, row, this.multiLayer ? this.nodeY[nodeId] : undefined);
  }

  private canStepBetween(fromY: number, toY: number): boolean {
    const dy = toY - fromY;
    return dy >= -this.maxStepDown - STEP_EPS && dy <= this.maxStepUp + STEP_EPS;
  }

  private hasBridgeLayer(
    col: number,
    row: number,
    fromY: number,
    toY: number
  ): boolean {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return false;
    }
    const cellIdx = row * this.cols + col;
    const start = this.cellNodeStart[cellIdx];
    const count = this.cellNodeCount[cellIdx];
    for (let i = 0; i < count; i += 1) {
      const midY = this.nodeY[start + i];
      if (this.canStepBetween(fromY, midY) && this.canStepBetween(midY, toY)) {
        return true;
      }
    }
    return false;
  }

  private findClosestLayerInCell(
    col: number,
    row: number,
    targetY?: number
  ): number {
    const cellIdx = row * this.cols + col;
    const count = this.cellNodeCount[cellIdx];
    if (count === 0) return -1;
    const start = this.cellNodeStart[cellIdx];
    if (count === 1 || targetY === undefined) {
      return start;
    }

    let bestNode = start;
    let bestDiff = Math.abs(this.nodeY[start] - targetY);
    for (let i = 1; i < count; i += 1) {
      const diff = Math.abs(this.nodeY[start + i] - targetY);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestNode = start + i;
      }
    }
    return bestNode;
  }

  private findNearestNode(x: number, z: number, y?: number): number {
    if (this.nodeCount === 0) return -1;
    const start = this.worldToCell(x, z);
    const direct = this.findClosestLayerInCell(start.col, start.row, y);

    if (direct !== -1) {
      if (
        !this.multiLayer ||
        y === undefined ||
        Math.abs(this.nodeY[direct] - y) <= SAME_LAYER_SNAP_TOLERANCE
      ) {
        return direct;
      }
    }

    const maxRadius = Math.max(this.cols, this.rows);
    let bestNode = direct;
    let bestScore =
      direct !== -1 && y !== undefined
        ? Math.pow(this.nodeY[direct] - y, 2) * 25
        : Infinity;

    // Yüksek kat hedefinde önce yakın halkalarda aynı katmanı ara
    const preferSameLayerRadius = this.multiLayer && y !== undefined ? 6 : 0;

    for (let radius = 1; radius <= maxRadius; radius += 1) {
      let foundExactLayerInRing = false;
      let foundAnyInRing = false;
      const minC = Math.max(0, start.col - radius);
      const maxC = Math.min(this.cols - 1, start.col + radius);
      const minR = Math.max(0, start.row - radius);
      const maxR = Math.min(this.rows - 1, start.row + radius);

      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          if (r !== minR && r !== maxR && c !== minC && c !== maxC) {
            continue;
          }
          const cellIdx = r * this.cols + c;
          const count = this.cellNodeCount[cellIdx];
          if (count === 0) continue;

          const cx = this.minX + (c + 0.5) * this.cellSize;
          const cz = this.minZ + (r + 0.5) * this.cellSize;
          const dx = cx - x;
          const dz = cz - z;
          const horizSq = dx * dx + dz * dz;
          const nodeStart = this.cellNodeStart[cellIdx];

          for (let k = 0; k < count; k += 1) {
            const nid = nodeStart + k;
            const dy =
              this.multiLayer && y !== undefined ? this.nodeY[nid] - y : 0;
            const score = horizSq + dy * dy * 25;
            foundAnyInRing = true;
            if (Math.abs(dy) <= SAME_LAYER_SNAP_TOLERANCE) {
              foundExactLayerInRing = true;
            }
            if (score < bestScore) {
              bestScore = score;
              bestNode = nid;
            }
          }
        }
      }

      if (foundExactLayerInRing) {
        return bestNode;
      }
      if (foundAnyInRing && radius > preferSameLayerRadius) {
        return bestNode;
      }
    }

    return bestNode;
  }

  public findNearestWalkable(x: number, z: number, y?: number): NavPoint {
    const nodeId = this.findNearestNode(x, z, y);
    if (nodeId !== -1) {
      return this.nodeToWorld(nodeId);
    }
    const start = this.worldToCell(x, z);
    return this.cellToWorld(start.col, start.row, this.multiLayer ? (y ?? 0) : undefined);
  }

  /**
   * İki dünya noktası arasındaki doğru hattın tamamen yürünebilir (ve 2.5D'de basamak kurallarına uygun)
   * hücrelerden geçip geçmediğini doğrular.
   */
  public hasWalkableLineOfSight(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    ay?: number,
    by?: number
  ): boolean {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);

    if (!this.multiLayer) {
      if (dist < 1e-4) {
        return this.isWorldWalkable(ax, az);
      }
      const stepSize = this.cellSize * 0.35;
      const steps = Math.max(1, Math.ceil(dist / stepSize));
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        if (!this.isWorldWalkable(ax + dx * t, az + dz * t)) {
          return false;
        }
      }
      return true;
    }

    // 2.5D çok katlı hat kontrolü
    const startCell = this.worldToCell(ax, az);
    const startNode = this.findClosestLayerInCell(startCell.col, startCell.row, ay);
    if (startNode === -1) return false;
    let curY = this.nodeY[startNode];
    if (ay !== undefined && Math.abs(curY - ay) > this.maxStepDown + 0.05) {
      return false;
    }

    if (dist < 1e-4) {
      return by === undefined || Math.abs(curY - by) <= this.maxStepDown + 0.05;
    }

    const stepSize = this.cellSize * 0.35;
    const steps = Math.max(1, Math.ceil(dist / stepSize));
    let prevCol = startCell.col;
    let prevRow = startCell.row;

    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const sx = ax + dx * t;
      const sz = az + dz * t;
      const cell = this.worldToCell(sx, sz);
      if (cell.col === prevCol && cell.row === prevRow) {
        continue;
      }

      const cellIdx = cell.row * this.cols + cell.col;
      const count = this.cellNodeCount[cellIdx];
      if (count === 0) return false;

      const start = this.cellNodeStart[cellIdx];
      const expectedY =
        ay !== undefined && by !== undefined ? ay + (by - ay) * t : curY;

      let chosenY = NaN;
      let bestDiff = Infinity;
      for (let k = 0; k < count; k += 1) {
        const candidateY = this.nodeY[start + k];
        if (!this.canStepBetween(curY, candidateY)) continue;
        const diff = Math.abs(candidateY - expectedY);
        if (diff < bestDiff) {
          bestDiff = diff;
          chosenY = candidateY;
        }
      }
      if (Number.isNaN(chosenY)) return false;

      // Çapraz hücre geçişinde köşe kesmeyi ve kat yükseklik farkını koru
      if (cell.col !== prevCol && cell.row !== prevRow) {
        if (
          !this.hasBridgeLayer(cell.col, prevRow, curY, chosenY) ||
          !this.hasBridgeLayer(prevCol, cell.row, curY, chosenY)
        ) {
          return false;
        }
      }

      curY = chosenY;
      prevCol = cell.col;
      prevRow = cell.row;
    }

    if (by !== undefined && Math.abs(curY - by) > this.maxStepDown + 0.05) {
      return false;
    }
    return true;
  }

  public getPatrolWaypoints(): readonly PatrolWaypoint[] {
    return this.patrolWaypoints;
  }

  public getPatrolWaypointsByLane(lane: string): readonly PatrolWaypoint[] {
    return this.waypointsByLane.get(lane) ?? [];
  }

  /**
   * 8-yönlü A* rota bulucu + line-of-sight rota yumuşatma.
   * Hem 2D `(startX, startZ, goalX, goalZ)` hem 3D `(startX, startY, startZ, goalX, goalY, goalZ)` çağrılarını destekler.
   */
  public findPath(
    startX: number,
    startZ: number,
    goalX: number,
    goalZ: number
  ): NavPoint[];
  public findPath(
    startX: number,
    startY: number,
    startZ: number,
    goalX: number,
    goalY: number,
    goalZ: number
  ): NavPoint[];
  public findPath(
    startX: number,
    a: number,
    b: number,
    c: number,
    goalY?: number,
    goalZ?: number
  ): NavPoint[] {
    const is3D = goalY !== undefined && goalZ !== undefined;
    const startY = is3D ? a : undefined;
    const startZ = is3D ? b : a;
    const goalX = is3D ? c : b;
    const resolvedGoalY = is3D ? goalY : undefined;
    const resolvedGoalZ = is3D ? goalZ : c;

    const startIdx = this.findNearestNode(startX, startZ, startY);
    const goalIdx = this.findNearestNode(goalX, resolvedGoalZ, resolvedGoalY);
    if (startIdx === -1 || goalIdx === -1) {
      return [];
    }

    const startPt = this.nodeToWorld(startIdx);
    const goalPt = this.nodeToWorld(goalIdx);

    if (startIdx === goalIdx) {
      return [goalPt];
    }

    // Doğrudan yürünür görüş hattı varsa A* çalıştırmadan tek segment döndür
    if (
      this.hasWalkableLineOfSight(
        startPt.x,
        startPt.z,
        goalPt.x,
        goalPt.z,
        startPt.y,
        goalPt.y
      )
    ) {
      return [goalPt];
    }

    this.searchGen += 1;
    if (this.searchGen >= 0xfffffff0) {
      this.visitedGen.fill(0);
      this.closedGen.fill(0);
      this.searchGen = 1;
    }
    const gen = this.searchGen;

    const goalCol = this.nodeCol[goalIdx];
    const goalRow = this.nodeRow[goalIdx];

    this.visitedGen[startIdx] = gen;
    this.gScore[startIdx] = 0;
    this.fScore[startIdx] = this.heuristic(
      this.nodeCol[startIdx],
      this.nodeRow[startIdx],
      goalCol,
      goalRow
    );
    this.parent[startIdx] = -1;

    let heapSize = 0;
    const pushOrDecrease = (idx: number): void => {
      let pos = this.heapPos[idx];
      if (pos < 0) {
        pos = heapSize;
        heapSize += 1;
        this.heapIdx[pos] = idx;
        this.heapPos[idx] = pos;
      }
      const f = this.fScore[idx];
      while (pos > 0) {
        const parentPos = (pos - 1) >> 1;
        const parentIdx = this.heapIdx[parentPos];
        if (this.fScore[parentIdx] <= f) break;
        this.heapIdx[pos] = parentIdx;
        this.heapPos[parentIdx] = pos;
        pos = parentPos;
      }
      this.heapIdx[pos] = idx;
      this.heapPos[idx] = pos;
    };

    const popMin = (): number => {
      const top = this.heapIdx[0];
      this.heapPos[top] = -1;
      heapSize -= 1;
      if (heapSize > 0) {
        const last = this.heapIdx[heapSize];
        const lastF = this.fScore[last];
        let pos = 0;
        while (true) {
          const left = (pos << 1) + 1;
          if (left >= heapSize) break;
          const right = left + 1;
          let smallest = left;
          if (
            right < heapSize &&
            this.fScore[this.heapIdx[right]] < this.fScore[this.heapIdx[left]]
          ) {
            smallest = right;
          }
          const smallIdx = this.heapIdx[smallest];
          if (this.fScore[smallIdx] >= lastF) break;
          this.heapIdx[pos] = smallIdx;
          this.heapPos[smallIdx] = pos;
          pos = smallest;
        }
        this.heapIdx[pos] = last;
        this.heapPos[last] = pos;
      }
      return top;
    };

    this.heapPos[startIdx] = -1;
    pushOrDecrease(startIdx);

    let found = false;
    while (heapSize > 0) {
      const current = popMin();
      if (current === goalIdx) {
        found = true;
        break;
      }

      this.closedGen[current] = gen;
      const curCol = this.nodeCol[current];
      const curRow = this.nodeRow[current];
      const curY = this.nodeY[current];
      const curG = this.gScore[current];

      for (let d = 0; d < 8; d += 1) {
        const dc = NEIGHBOR_DC[d];
        const dr = NEIGHBOR_DR[d];
        const nc = curCol + dc;
        const nr = curRow + dr;
        if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows) continue;

        const nCellIdx = nr * this.cols + nc;
        const nCount = this.cellNodeCount[nCellIdx];
        if (nCount === 0) continue;

        const nStart = this.cellNodeStart[nCellIdx];
        for (let k = 0; k < nCount; k += 1) {
          const nIdx = nStart + k;
          if (this.closedGen[nIdx] === gen) continue;

          const ny = this.nodeY[nIdx];
          if (this.multiLayer) {
            if (!this.canStepBetween(curY, ny)) continue;
            if (dc !== 0 && dr !== 0) {
              if (
                !this.hasBridgeLayer(curCol + dc, curRow, curY, ny) ||
                !this.hasBridgeLayer(curCol, curRow + dr, curY, ny)
              ) {
                continue;
              }
            }
          } else if (dc !== 0 && dr !== 0) {
            if (
              !this.isCellWalkable(curCol + dc, curRow) ||
              !this.isCellWalkable(curCol, curRow + dr)
            ) {
              continue;
            }
          }

          const stepCost =
            NEIGHBOR_COST[d] +
            (this.multiLayer ? Math.abs(ny - curY) * 0.15 : 0);
          const tentativeG = curG + stepCost;
          const isVisited = this.visitedGen[nIdx] === gen;
          if (!isVisited || tentativeG < this.gScore[nIdx]) {
            this.visitedGen[nIdx] = gen;
            this.parent[nIdx] = current;
            this.gScore[nIdx] = tentativeG;
            this.fScore[nIdx] =
              tentativeG + this.heuristic(nc, nr, goalCol, goalRow);
            if (!isVisited) {
              this.heapPos[nIdx] = -1;
            }
            pushOrDecrease(nIdx);
          }
        }
      }
    }

    if (!found) {
      return [];
    }

    const rawPath: NavPoint[] = [];
    let cur = goalIdx;
    while (cur !== -1) {
      rawPath.push(this.nodeToWorld(cur));
      cur = this.parent[cur];
    }
    rawPath.reverse();

    return this.smoothPath(rawPath);
  }

  private heuristic(
    c1: number,
    r1: number,
    c2: number,
    r2: number
  ): number {
    const dc = Math.abs(c1 - c2);
    const dr = Math.abs(r1 - r2);
    return dc + dr + (SQRT2 - 2) * Math.min(dc, dr);
  }

  private smoothPath(rawPath: NavPoint[]): NavPoint[] {
    if (rawPath.length <= 2) {
      return rawPath.length === 2 ? [rawPath[1]] : rawPath;
    }

    const smoothed: NavPoint[] = [];
    let anchorIdx = 0;

    while (anchorIdx < rawPath.length - 1) {
      let furthest = anchorIdx + 1;
      for (let probe = rawPath.length - 1; probe > anchorIdx + 1; probe -= 1) {
        if (
          this.hasWalkableLineOfSight(
            rawPath[anchorIdx].x,
            rawPath[anchorIdx].z,
            rawPath[probe].x,
            rawPath[probe].z,
            rawPath[anchorIdx].y,
            rawPath[probe].y
          )
        ) {
          furthest = probe;
          break;
        }
      }
      smoothed.push(rawPath[furthest]);
      anchorIdx = furthest;
    }

    return smoothed;
  }
}

const navGridCache = new Map<MapId, NavGrid>();

export function getNavGridForMap(mapId: MapId): NavGrid {
  const mapDef = getMapDefinition(mapId);
  const existing = navGridCache.get(mapDef.id);
  if (existing) {
    return existing;
  }

  const isMultiLayer = mapDef.id !== 'avm_food_court';
  const grid = new NavGrid(mapDef.colliders, {
    cellSize: isMultiLayer ? DEFAULT_PORT_CELL_SIZE : DEFAULT_CELL_SIZE,
    agentRadius: DEFAULT_AGENT_RADIUS,
    minX: mapDef.bounds.minX,
    maxX: mapDef.bounds.maxX,
    minZ: mapDef.bounds.minZ,
    maxZ: mapDef.bounds.maxZ,
    multiLayer: isMultiLayer,
    maxStepUp: DEFAULT_MAX_STEP_UP,
    maxStepDown: DEFAULT_MAX_STEP_DOWN,
    patrolWaypoints: mapDef.patrolWaypoints,
  });

  navGridCache.set(mapDef.id, grid);
  return grid;
}

export function getDefaultNavGrid(): NavGrid {
  return getNavGridForMap(DEFAULT_MAP_ID);
}
