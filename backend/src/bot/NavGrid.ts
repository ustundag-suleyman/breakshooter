import {
  AVM_MAP_COLLIDERS,
  MAP_BOUNDS,
  PLAYER_PHYSICS,
  type MapCollider,
} from '@breakshooter/shared';

export interface NavPoint {
  x: number;
  z: number;
}

export type NavLane = 'west' | 'mid' | 'east' | 'north' | 'south';

export interface PatrolWaypoint {
  id: string;
  lane: NavLane;
  x: number;
  z: number;
}

export interface NavGridOptions {
  cellSize?: number;
  agentRadius?: number;
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
}

const DEFAULT_CELL_SIZE = 0.5;
const DEFAULT_AGENT_RADIUS = PLAYER_PHYSICS.halfWidth + 0.12;
const SQRT2 = Math.SQRT2;

const NEIGHBOR_DC = [1, -1, 0, 0, 1, 1, -1, -1] as const;
const NEIGHBOR_DR = [0, 0, 1, -1, 1, -1, 1, -1] as const;
const NEIGHBOR_COST = [1, 1, 1, 1, SQRT2, SQRT2, SQRT2, SQRT2] as const;

const RAW_PATROL_WAYPOINTS: readonly PatrolWaypoint[] = [
  // Batı Mağaza Koridoru
  { id: 'west_n_entry', lane: 'west', x: -14.2, z: -16.8 },
  { id: 'west_n_inner', lane: 'west', x: -10.0, z: -10.5 },
  { id: 'west_n_outer', lane: 'west', x: -14.8, z: -7.5 },
  { id: 'west_mid_inner', lane: 'west', x: -9.8, z: 0.0 },
  { id: 'west_mid_outer', lane: 'west', x: -14.4, z: 0.0 },
  { id: 'west_s_outer', lane: 'west', x: -14.8, z: 7.5 },
  { id: 'west_s_inner', lane: 'west', x: -10.0, z: 10.5 },
  { id: 'west_s_entry', lane: 'west', x: -14.2, z: 16.8 },

  // Orta Atrium Koridoru
  { id: 'mid_n_west', lane: 'mid', x: -5.2, z: -14.0 },
  { id: 'mid_n_east', lane: 'mid', x: 5.2, z: -14.0 },
  { id: 'mid_n_center', lane: 'mid', x: 0.0, z: -11.2 },
  { id: 'mid_w_flank_n', lane: 'mid', x: -5.6, z: -4.8 },
  { id: 'mid_e_flank_n', lane: 'mid', x: 5.6, z: -4.8 },
  { id: 'mid_w_center', lane: 'mid', x: -4.8, z: 0.0 },
  { id: 'mid_e_center', lane: 'mid', x: 4.8, z: 0.0 },
  { id: 'mid_w_flank_s', lane: 'mid', x: -5.6, z: 4.8 },
  { id: 'mid_e_flank_s', lane: 'mid', x: 5.6, z: 4.8 },
  { id: 'mid_s_center', lane: 'mid', x: 0.0, z: 11.2 },
  { id: 'mid_s_west', lane: 'mid', x: -5.2, z: 14.0 },
  { id: 'mid_s_east', lane: 'mid', x: 5.2, z: 14.0 },

  // Doğu Yemek Koridoru
  { id: 'east_n_entry', lane: 'east', x: 14.2, z: -16.8 },
  { id: 'east_n_inner', lane: 'east', x: 9.8, z: -10.5 },
  { id: 'east_n_outer', lane: 'east', x: 15.0, z: -7.5 },
  { id: 'east_mid_inner', lane: 'east', x: 9.8, z: 0.0 },
  { id: 'east_mid_outer', lane: 'east', x: 15.0, z: 0.0 },
  { id: 'east_s_outer', lane: 'east', x: 15.0, z: 7.5 },
  { id: 'east_s_inner', lane: 'east', x: 9.8, z: 10.5 },
  { id: 'east_s_entry', lane: 'east', x: 14.2, z: 16.8 },

  // Kuzey & Güney Bağlantı Yaklaşımları
  { id: 'north_w', lane: 'north', x: -6.5, z: -21.2 },
  { id: 'north_e', lane: 'north', x: 6.5, z: -21.2 },
  { id: 'south_w', lane: 'south', x: -6.5, z: 21.2 },
  { id: 'south_e', lane: 'south', x: 6.5, z: 21.2 },
] as const;

/**
 * AVM haritasındaki AABB çarpışma kutularından tek seferde üretilen 2D yürünebilir ızgara
 * ve sıfır-tahsisli (generation-indexed) 8-yönlü A* yol bulucu.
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

  private readonly walkable: Uint8Array;
  private readonly gScore: Float32Array;
  private readonly fScore: Float32Array;
  private readonly parent: Int32Array;
  private readonly visitedGen: Uint32Array;
  private readonly closedGen: Uint32Array;
  private readonly heapIdx: Int32Array;
  private readonly heapPos: Int32Array;
  private searchGen = 0;

  private readonly patrolWaypoints: readonly PatrolWaypoint[];
  private readonly waypointsByLane: Readonly<Record<NavLane, readonly PatrolWaypoint[]>>;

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

    this.cols = Math.max(1, Math.round((this.maxX - this.minX) / this.cellSize));
    this.rows = Math.max(1, Math.round((this.maxZ - this.minZ) / this.cellSize));

    const total = this.cols * this.rows;
    this.walkable = new Uint8Array(total);
    this.walkable.fill(1);

    // Önceden tahsisli A* çalışma tamponları (tick başına GC baskısı yok)
    this.gScore = new Float32Array(total);
    this.fScore = new Float32Array(total);
    this.parent = new Int32Array(total);
    this.visitedGen = new Uint32Array(total);
    this.closedGen = new Uint32Array(total);
    this.heapIdx = new Int32Array(total);
    this.heapPos = new Int32Array(total);

    this.rasterizeColliders(colliders);

    const validWaypoints: PatrolWaypoint[] = [];
    const byLane: Record<NavLane, PatrolWaypoint[]> = {
      west: [],
      mid: [],
      east: [],
      north: [],
      south: [],
    };

    for (const wp of RAW_PATROL_WAYPOINTS) {
      const snapped = this.findNearestWalkable(wp.x, wp.z);
      const entry: PatrolWaypoint = {
        id: wp.id,
        lane: wp.lane,
        x: snapped.x,
        z: snapped.z,
      };
      validWaypoints.push(entry);
      byLane[wp.lane].push(entry);
    }

    this.patrolWaypoints = validWaypoints;
    this.waypointsByLane = byLane;
  }

  private rasterizeColliders(colliders: readonly MapCollider[]): void {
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

  public isCellWalkable(col: number, row: number): boolean {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return false;
    }
    return this.walkable[row * this.cols + col] === 1;
  }

  public isWorldWalkable(x: number, z: number): boolean {
    const { col, row } = this.worldToCell(x, z);
    return this.isCellWalkable(col, row);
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

  public cellToWorld(col: number, row: number): NavPoint {
    return {
      x: this.minX + (col + 0.5) * this.cellSize,
      z: this.minZ + (row + 0.5) * this.cellSize,
    };
  }

  public findNearestWalkable(x: number, z: number): NavPoint {
    const start = this.worldToCell(x, z);
    if (this.isCellWalkable(start.col, start.row)) {
      return this.cellToWorld(start.col, start.row);
    }

    const maxRadius = Math.max(this.cols, this.rows);
    let bestCol = start.col;
    let bestRow = start.row;
    let bestDistSq = Infinity;

    for (let radius = 1; radius <= maxRadius; radius += 1) {
      let foundInRing = false;
      const minC = Math.max(0, start.col - radius);
      const maxC = Math.min(this.cols - 1, start.col + radius);
      const minR = Math.max(0, start.row - radius);
      const maxR = Math.min(this.rows - 1, start.row + radius);

      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          if (
            r !== minR &&
            r !== maxR &&
            c !== minC &&
            c !== maxC
          ) {
            continue;
          }
          if (!this.isCellWalkable(c, r)) continue;
          const pt = this.cellToWorld(c, r);
          const dx = pt.x - x;
          const dz = pt.z - z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestCol = c;
            bestRow = r;
            foundInRing = true;
          }
        }
      }

      if (foundInRing) {
        return this.cellToWorld(bestCol, bestRow);
      }
    }

    return this.cellToWorld(start.col, start.row);
  }

  /**
   * İki dünya noktası arasındaki doğru hattın tamamen yürünebilir hücrelerden geçip geçmediğini doğrular.
   */
  public hasWalkableLineOfSight(
    ax: number,
    az: number,
    bx: number,
    bz: number
  ): boolean {
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) {
      return this.isWorldWalkable(ax, az);
    }

    const stepSize = this.cellSize * 0.35;
    const steps = Math.max(1, Math.ceil(dist / stepSize));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const sx = ax + dx * t;
      const sz = az + dz * t;
      if (!this.isWorldWalkable(sx, sz)) {
        return false;
      }
    }
    return true;
  }

  public getPatrolWaypoints(): readonly PatrolWaypoint[] {
    return this.patrolWaypoints;
  }

  public getPatrolWaypointsByLane(lane: NavLane): readonly PatrolWaypoint[] {
    return this.waypointsByLane[lane];
  }

  /**
   * 8-yönlü A* rota bulucu + line-of-sight rota yumuşatma.
   * Başlangıç/hedef engeldeyse en yakın yürünebilir hücreye yaslanır.
   */
  public findPath(
    startX: number,
    startZ: number,
    goalX: number,
    goalZ: number
  ): NavPoint[] {
    const startPt = this.findNearestWalkable(startX, startZ);
    const goalPt = this.findNearestWalkable(goalX, goalZ);

    const startCell = this.worldToCell(startPt.x, startPt.z);
    const goalCell = this.worldToCell(goalPt.x, goalPt.z);

    if (startCell.col === goalCell.col && startCell.row === goalCell.row) {
      return [goalPt];
    }

    // Doğrudan görüş hattı varsa A* çalıştırmadan tek segment döndür
    if (this.hasWalkableLineOfSight(startPt.x, startPt.z, goalPt.x, goalPt.z)) {
      return [goalPt];
    }

    this.searchGen += 1;
    if (this.searchGen >= 0xfffffff0) {
      this.visitedGen.fill(0);
      this.closedGen.fill(0);
      this.searchGen = 1;
    }
    const gen = this.searchGen;

    const startIdx = startCell.row * this.cols + startCell.col;
    const goalIdx = goalCell.row * this.cols + goalCell.col;

    this.visitedGen[startIdx] = gen;
    this.gScore[startIdx] = 0;
    this.fScore[startIdx] = this.heuristic(
      startCell.col,
      startCell.row,
      goalCell.col,
      goalCell.row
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
      const curRow = Math.floor(current / this.cols);
      const curCol = current - curRow * this.cols;
      const curG = this.gScore[current];

      for (let d = 0; d < 8; d += 1) {
        const dc = NEIGHBOR_DC[d];
        const dr = NEIGHBOR_DR[d];
        const nc = curCol + dc;
        const nr = curRow + dr;
        if (!this.isCellWalkable(nc, nr)) continue;

        // Çapraz köşe kesmeyi engelle
        if (dc !== 0 && dr !== 0) {
          if (
            !this.isCellWalkable(curCol + dc, curRow) ||
            !this.isCellWalkable(curCol, curRow + dr)
          ) {
            continue;
          }
        }

        const nIdx = nr * this.cols + nc;
        if (this.closedGen[nIdx] === gen) continue;

        const tentativeG = curG + NEIGHBOR_COST[d];
        const isVisited = this.visitedGen[nIdx] === gen;
        if (!isVisited || tentativeG < this.gScore[nIdx]) {
          this.visitedGen[nIdx] = gen;
          this.parent[nIdx] = current;
          this.gScore[nIdx] = tentativeG;
          this.fScore[nIdx] =
            tentativeG + this.heuristic(nc, nr, goalCell.col, goalCell.row);
          if (!isVisited) {
            this.heapPos[nIdx] = -1;
          }
          pushOrDecrease(nIdx);
        }
      }
    }

    if (!found) {
      return [];
    }

    // Ham hücre yolunu geriye doğru çıkar
    const rawPath: NavPoint[] = [];
    let cur = goalIdx;
    while (cur !== -1) {
      const r = Math.floor(cur / this.cols);
      const c = cur - r * this.cols;
      rawPath.push(this.cellToWorld(c, r));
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
            rawPath[probe].z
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

let cachedDefaultNavGrid: NavGrid | null = null;

export function getDefaultNavGrid(): NavGrid {
  if (!cachedDefaultNavGrid) {
    cachedDefaultNavGrid = new NavGrid(AVM_MAP_COLLIDERS);
  }
  return cachedDefaultNavGrid;
}
