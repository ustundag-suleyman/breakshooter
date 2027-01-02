import {
  BOT_DIFFICULTY_CONFIG,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  GRENADE_CONFIG,
  KNIFE_CONFIG,
  PLAYER_PHYSICS,
  VALIDATION,
  WEAPONS,
  clampPitch,
  getMapDefinition,
  getPlayerEyeHeight,
  hasLineOfSight,
  isSlotAllowedInGameMode,
  normalizeYaw,
  raycastMap,
  type BotDifficulty,
  type BotDifficultyConfig,
  type CtfFlagStatus,
  type EquipmentSlot,
  type GameMode,
  type MapCollider,
  type MapDefinition,
  type MapId,
  type MatchMode,
  type PlayerInputPacket,
  type PlayerShootPacket,
  type SlideKind,
  type TeamId,
  type Vec3,
  type WeaponId,
} from '@breakshooter/shared';
import {
  NavGrid,
  getNavGridForMap,
  type NavPoint,
  type PatrolWaypoint,
} from './NavGrid.js';

export interface BotPlayerView {
  id: string;
  team: TeamId;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  hp: number;
  isAlive: boolean;
  awaitingDeploy: boolean;
  isCrouching: boolean;
  isGrounded: boolean;
  weaponId: WeaponId;
  activeSlot: EquipmentSlot;
  ammo: number;
  reserveAmmo: number;
  pistolAmmo: number;
  pistolReserveAmmo: number;
  grenades: number;
  healCharges: number;
  healRechargeRemainingMs?: number;
  isAds?: boolean;
  isHealing: boolean;
  isReloading: boolean;
  spawnProtected: boolean;
  actionLockUntilMs: number;
  nextShotAllowedAtMs: number;
  carryingFlag?: TeamId | null;
  stamina?: number;
  sprintExhausted?: boolean;
  isSprinting?: boolean;
  isSliding?: boolean;
  slideKind?: SlideKind;
  slideCooldownRemaining?: number;
  sprintSuppressRemaining?: number;
}

export interface BotCtfFlagView {
  team: TeamId;
  status: CtfFlagStatus;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  carrierId: string | null;
  dropReturnRemainingMs: number;
  carrierPingX?: number;
  carrierPingY?: number;
  carrierPingZ?: number;
  carrierPingAtMs?: number;
}

export interface BotCtfState {
  redFlag: BotCtfFlagView;
  blueFlag: BotCtfFlagView;
}

export type CtfBotRole =
  | 'CARRIER'
  | 'DEFENDER_INTERCEPT'
  | 'ESCORT'
  | 'ATTACKER';

export interface BotActionBridge {
  isFinished: () => boolean;
  deploy: (botId: string) => void;
  enqueueInput: (botId: string, input: PlayerInputPacket) => void;
  shoot: (botId: string, packet: PlayerShootPacket, nowMs: number) => boolean;
  melee?: (botId: string, packet: PlayerShootPacket, nowMs: number) => boolean;
  reload: (botId: string, nowMs: number) => void;
  switchSlot: (botId: string, slot: EquipmentSlot, nowMs: number) => boolean;
  throwGrenade: (botId: string, packet: PlayerShootPacket, nowMs: number) => boolean;
  heal: (botId: string, nowMs: number) => boolean;
}

export interface BotControllerOptions {
  mapId?: MapId;
  matchMode?: MatchMode;
  difficulty?: BotDifficulty;
  gameMode?: GameMode;
  colliders?: readonly MapCollider[];
  navGrid?: NavGrid;
  visionRangeMultiplier?: number;
  rng?: () => number;
}

type BotState = 'PATROL' | 'INVESTIGATE' | 'ENGAGE' | 'HEAL_RETREAT';

interface BotBrain {
  state: BotState;
  ctfRole: CtfBotRole | null;
  preferredLane: string;
  deployDelayMs: number;
  decisionAccumMs: number;
  path: NavPoint[];
  pathIndex: number;
  repathCooldownMs: number;
  targetEnemyId: string | null;
  targetFirstSeenMs: number;
  lastEnemyVisibleMs: number;
  lastKnownEnemyPos: { x: number; y: number; z: number; seenAtMs: number } | null;
  alertPos: { x: number; y: number; z: number; alertAtMs: number } | null;
  desiredYaw: number;
  desiredPitch: number;
  strafeDir: -1 | 0 | 1;
  strafeTimerMs: number;
  burstShotsRemaining: number;
  burstPauseRemainingMs: number;
  healCheckCooldownMs: number;
  grenadeCheckCooldownMs: number;
  retreatDir: NavPoint | null;
  stuckCheckPos: NavPoint;
  stuckTimerMs: number;
  stuckRecoveryTimerMs: number;
  stuckRecoveryTarget: NavPoint | null;
  inputSeq: number;
  shootSeq: number;
  lastWaypointId: string | null;
  wantsSprint: boolean;
  sprintDecisionHoldMs: number;
  slideDecisionCooldownMs: number;
  lastDamagedAtMs: number;
  lastFireActionMs: number;
}

const DECISION_INTERVAL_MS = 80; // ~12.5 Hz karar döngüsü
const ALERT_MEMORY_MS = 4_500;
const LAST_KNOWN_MEMORY_MS = 3_500;
const STUCK_CHECK_WINDOW_MS = 550;
const STUCK_MIN_PROGRESS_METERS = 0.24;
const STUCK_RECOVERY_DURATION_MS = 380;
const WAYPOINT_REACH_RADIUS = 0.72;
const HEAL_HP_THRESHOLD = 50;
const GRENADE_MIN_DIST = GRENADE_CONFIG.blastRadiusMeters + 1.5; // 8.0 m patlama yarıçapı + 1.5 m güvenli tampon (9.5 m)
const GRENADE_MAX_DIST = 20.0;
const GRENADE_OBSTACLE_CLEARANCE_METERS = Math.max(
  4.5,
  GRENADE_CONFIG.blastRadiusMeters * 0.65
); // Yakın duvar/sütundan geri sekip kendi patlama menziline düşmesini önler
const GRENADE_FRIENDLY_CLEARANCE_METERS = Math.max(
  3.5,
  GRENADE_CONFIG.blastRadiusMeters * 0.55
);
const CLOSE_PROXIMITY_AWARENESS_METERS = 2.6;
const DEFAULT_PRIMARY_LANES: readonly string[] = ['west', 'mid', 'east'] as const;

interface WeaponCombatRange {
  minDist: number;
  idealDist: number;
  maxDist: number;
}

const WEAPON_COMBAT_RANGES: Readonly<Record<WeaponId, WeaponCombatRange>> = {
  shotgun: { minDist: 2.8, idealDist: 6.5, maxDist: 10.5 },
  smg: { minDist: 4.5, idealDist: 11.0, maxDist: 16.5 },
  rifle: { minDist: 7.5, idealDist: 17.5, maxDist: 25.0 },
  sniper: { minDist: 12.0, idealDist: 24.0, maxDist: 38.0 },
};

function computeYawTo(dx: number, dz: number): number {
  return normalizeYaw(Math.atan2(-dx, -dz));
}

function approachAngle(current: number, target: number, maxStep: number): number {
  const diff = normalizeYaw(target - current);
  if (Math.abs(diff) <= maxStep) {
    return normalizeYaw(target);
  }
  return normalizeYaw(current + Math.sign(diff) * maxStep);
}

function approachValue(current: number, target: number, maxStep: number): number {
  const diff = target - current;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

/**
 * Sunucu tarafı taktik bot yapay zekâsı:
 * - Gerçek oyuncularla birebir aynı fizik, görüş hattı, ateş hızı, dağılım, şarjör, Can İğnesi ve El Bombası kurallarına uyar.
 * - ~12.5 Hz karar döngüsü + 60 Hz yumuşak nişan ve hareket girdisi üretir.
 */
export class BotController {
  private readonly mapDef: MapDefinition;
  private readonly matchMode: MatchMode;
  private readonly difficulty: BotDifficulty;
  private readonly gameMode: GameMode;
  private readonly config: BotDifficultyConfig;
  private readonly visionRangeMeters: number;
  private readonly visionRangeSq: number;
  private readonly visionMultiplier: number;
  private readonly radarRangeSq: number;
  private readonly availableLanes: readonly string[];
  private readonly colliders: readonly MapCollider[];
  private readonly navGrid: NavGrid;
  private readonly rng: () => number;
  private readonly brains = new Map<string, BotBrain>();
  private botOrderCounter = 0;

  constructor(options: BotControllerOptions = {}) {
    this.mapDef = getMapDefinition(options.mapId ?? DEFAULT_MAP_ID);
    this.matchMode = options.matchMode ?? DEFAULT_MATCH_MODE;
    this.difficulty = options.difficulty ?? DEFAULT_BOT_DIFFICULTY;
    this.gameMode = options.gameMode ?? DEFAULT_GAME_MODE;
    this.config = BOT_DIFFICULTY_CONFIG[this.difficulty];
    this.visionMultiplier =
      options.visionRangeMultiplier ?? this.mapDef.botVisionMultiplier;
    this.visionRangeMeters = this.config.visionRangeMeters * this.visionMultiplier;
    this.visionRangeSq = this.visionRangeMeters * this.visionRangeMeters;
    this.radarRangeSq =
      this.mapDef.radarRangeMeters * this.mapDef.radarRangeMeters;
    this.colliders = options.colliders ?? this.mapDef.colliders;
    this.navGrid =
      options.navGrid ??
      (this.colliders === this.mapDef.colliders
        ? getNavGridForMap(this.mapDef.id)
        : new NavGrid(this.colliders));
    this.rng = options.rng ?? Math.random;

    const discoveredLanes: string[] = [];
    for (const wp of this.navGrid.getPatrolWaypoints()) {
      if (wp.lane === 'north' || wp.lane === 'south' || wp.lane === 'base') continue;
      if (!discoveredLanes.includes(wp.lane)) {
        discoveredLanes.push(wp.lane);
      }
    }
    this.availableLanes =
      discoveredLanes.length > 0 ? discoveredLanes : DEFAULT_PRIMARY_LANES;
  }

  public getDifficulty(): BotDifficulty {
    return this.difficulty;
  }

  public getNavGrid(): NavGrid {
    return this.navGrid;
  }

  public getVisionRangeMeters(): number {
    return this.visionRangeMeters;
  }

  public getBotCtfRole(botId: string): CtfBotRole | null {
    return this.brains.get(botId)?.ctfRole ?? null;
  }

  public registerBot(botId: string, initialYaw = 0, x = 0, z = 0): void {
    const lane = this.availableLanes[this.botOrderCounter % this.availableLanes.length];
    const staggerMs = (this.botOrderCounter * 17) % DECISION_INTERVAL_MS;
    this.botOrderCounter += 1;

    this.brains.set(botId, {
      state: 'PATROL',
      ctfRole: null,
      preferredLane: lane,
      deployDelayMs: 300 + this.rng() * 300,
      decisionAccumMs: staggerMs,
      path: [],
      pathIndex: 0,
      repathCooldownMs: 0,
      targetEnemyId: null,
      targetFirstSeenMs: 0,
      lastEnemyVisibleMs: 0,
      lastKnownEnemyPos: null,
      alertPos: null,
      desiredYaw: initialYaw,
      desiredPitch: 0,
      strafeDir: 0,
      strafeTimerMs: 0,
      burstShotsRemaining: this.rollBurstSize(),
      burstPauseRemainingMs: 0,
      healCheckCooldownMs: 0,
      grenadeCheckCooldownMs: 800,
      retreatDir: null,
      stuckCheckPos: { x, z },
      stuckTimerMs: 0,
      stuckRecoveryTimerMs: 0,
      stuckRecoveryTarget: null,
      inputSeq: 0,
      shootSeq: 0,
      lastWaypointId: null,
      wantsSprint: false,
      sprintDecisionHoldMs: 0,
      slideDecisionCooldownMs: 600,
      lastDamagedAtMs: -Infinity,
      lastFireActionMs: -Infinity,
    });
  }

  public unregisterBot(botId: string): void {
    this.brains.delete(botId);
  }

  public onBotRespawn(botId: string, yaw: number, x: number, z: number): void {
    const existing = this.brains.get(botId);
    if (!existing) {
      this.registerBot(botId, yaw, x, z);
      return;
    }

    // Her doğuşta taze koridor veya mevcut koridordan yeni rota seç
    const laneShift = this.rng() < 0.55 ? 1 : 0;
    const currentIdx = Math.max(0, this.availableLanes.indexOf(existing.preferredLane));
    const laneIdx = (currentIdx + laneShift) % this.availableLanes.length;
    existing.preferredLane = this.availableLanes[laneIdx];
    existing.state = 'PATROL';
    existing.ctfRole = null;
    existing.path = [];
    existing.pathIndex = 0;
    existing.repathCooldownMs = 0;
    existing.targetEnemyId = null;
    existing.targetFirstSeenMs = 0;
    existing.lastEnemyVisibleMs = 0;
    existing.lastKnownEnemyPos = null;
    existing.alertPos = null;
    existing.desiredYaw = yaw;
    existing.desiredPitch = 0;
    existing.strafeDir = 0;
    existing.strafeTimerMs = 0;
    existing.burstShotsRemaining = this.rollBurstSize();
    existing.burstPauseRemainingMs = 0;
    existing.healCheckCooldownMs = 0;
    existing.grenadeCheckCooldownMs = 700;
    existing.retreatDir = null;
    existing.stuckCheckPos = { x, z };
    existing.stuckTimerMs = 0;
    existing.stuckRecoveryTimerMs = 0;
    existing.stuckRecoveryTarget = null;
    existing.wantsSprint = false;
    existing.sprintDecisionHoldMs = 0;
    existing.slideDecisionCooldownMs = 600;
    existing.lastDamagedAtMs = -Infinity;
    existing.lastFireActionMs = -Infinity;
  }

  /**
   * Yakındaki düşman silah sesini algılar (duvar arkası wallhack değil, radar menzilinde ses yönü).
   */
  public notifyShot(
    shooterId: string,
    shooterTeam: TeamId,
    origin: Vec3,
    allPlayers: Iterable<BotPlayerView>,
    nowMs: number
  ): void {
    const hearRadiusSq = this.radarRangeSq;
    for (const player of allPlayers) {
      if (!player.isBot || !player.isAlive) continue;
      if (player.id === shooterId || player.team === shooterTeam) continue;
      const brain = this.brains.get(player.id);
      if (!brain) continue;

      const dx = origin.x - player.x;
      const dz = origin.z - player.z;
      if (dx * dx + dz * dz > hearRadiusSq) continue;

      // Aktif olarak düşman görüyorsa ses alarmıyla hedefi bozma
      if (brain.state === 'ENGAGE' && brain.targetEnemyId !== null) continue;

      const noiseX = (this.rng() - 0.5) * 1.4;
      const noiseZ = (this.rng() - 0.5) * 1.4;
      brain.alertPos = {
        x: origin.x + noiseX,
        y: Math.max(0, origin.y - 1.4),
        z: origin.z + noiseZ,
        alertAtMs: nowMs,
      };
    }
  }

  /**
   * Hasar alan bot saldırganın yönünü fark eder (anlık 180° değil, turnSpeed ile döner).
   */
  public notifyDamage(
    victimId: string,
    attackerX: number,
    attackerZ: number,
    nowMs: number,
    attackerY = 0
  ): void {
    const brain = this.brains.get(victimId);
    if (!brain) return;
    brain.lastDamagedAtMs = nowMs;
    brain.sprintDecisionHoldMs = 0;
    brain.alertPos = {
      x: attackerX,
      y: attackerY,
      z: attackerZ,
      alertAtMs: nowMs,
    };
  }

  /**
   * 60 Hz sunucu adımı içinde bot kararlarını ve hareket/ateş aksiyonlarını işletir.
   */
  public update(
    dt: number,
    nowMs: number,
    players: readonly BotPlayerView[],
    bridge: BotActionBridge,
    ctfState: BotCtfState | null = null
  ): void {
    if (bridge.isFinished()) return;

    const dtMs = dt * 1000;
    const clampedInputDt = Math.max(
      VALIDATION.minInputDt,
      Math.min(VALIDATION.maxInputDt, dt)
    );

    const activeCtfState =
      this.matchMode === 'capture_the_flag' && ctfState ? ctfState : null;
    const ctfRoles = activeCtfState
      ? this.assignCtfRoles(players, activeCtfState)
      : null;

    for (let i = 0; i < players.length; i += 1) {
      if (bridge.isFinished()) return;

      const bot = players[i];
      if (!bot.isBot) continue;

      let brain = this.brains.get(bot.id);
      if (!brain) {
        this.registerBot(bot.id, bot.yaw, bot.x, bot.z);
        brain = this.brains.get(bot.id)!;
      }

      if (bot.awaitingDeploy) {
        brain.deployDelayMs -= dtMs;
        if (brain.deployDelayMs <= 0) {
          bridge.deploy(bot.id);
        }
        continue;
      }

      if (!bot.isAlive) {
        brain.ctfRole = null;
        continue;
      }

      brain.ctfRole = ctfRoles ? (ctfRoles.get(bot.id) ?? 'ATTACKER') : null;

      // Zamanlayıcıları ilerlet
      brain.decisionAccumMs += dtMs;
      brain.repathCooldownMs = Math.max(0, brain.repathCooldownMs - dtMs);
      brain.strafeTimerMs = Math.max(0, brain.strafeTimerMs - dtMs);
      brain.burstPauseRemainingMs = Math.max(
        0,
        brain.burstPauseRemainingMs - dtMs
      );
      brain.healCheckCooldownMs = Math.max(0, brain.healCheckCooldownMs - dtMs);
      brain.grenadeCheckCooldownMs = Math.max(
        0,
        brain.grenadeCheckCooldownMs - dtMs
      );
      brain.sprintDecisionHoldMs = Math.max(
        0,
        brain.sprintDecisionHoldMs - dtMs
      );
      brain.slideDecisionCooldownMs = Math.max(
        0,
        brain.slideDecisionCooldownMs - dtMs
      );
      if (brain.stuckRecoveryTimerMs > 0) {
        brain.stuckRecoveryTimerMs = Math.max(
          0,
          brain.stuckRecoveryTimerMs - dtMs
        );
        if (brain.stuckRecoveryTimerMs === 0) {
          brain.stuckRecoveryTarget = null;
        }
      }

      let visibleEnemy: BotPlayerView | null = null;
      if (brain.decisionAccumMs >= DECISION_INTERVAL_MS) {
        brain.decisionAccumMs -= DECISION_INTERVAL_MS;
        visibleEnemy = this.runDecisionTick(
          bot,
          brain,
          players,
          bridge,
          nowMs,
          activeCtfState
        );
        if (bridge.isFinished()) return;
      } else if (brain.targetEnemyId) {
        visibleEnemy = this.findVisibleEnemyById(bot, brain.targetEnemyId, players);
      }

      // 60 Hz yumuşak dönüş ve nişan
      const maxYawStep = this.config.turnSpeedRadPerSec * dt;
      const maxPitchStep = this.config.turnSpeedRadPerSec * 0.85 * dt;

      if (visibleEnemy) {
        const aimAngles = this.computeAimAngles(bot, visibleEnemy);
        brain.desiredYaw = aimAngles.yaw;
        brain.desiredPitch = aimAngles.pitch;
      }

      const nextYaw = approachAngle(bot.yaw, brain.desiredYaw, maxYawStep);
      const nextPitch = clampPitch(
        approachValue(bot.pitch, brain.desiredPitch, maxPitchStep)
      );

      // Hareket girdisi hesapla (v1.9.0 zorluk bazlı sprint & taktik slide dahil)
      const move = this.computeMovementInput(
        bot,
        brain,
        visibleEnemy,
        nextYaw,
        nextPitch,
        dtMs,
        nowMs,
        activeCtfState
      );

      brain.inputSeq += 1;
      bridge.enqueueInput(bot.id, {
        seq: brain.inputSeq,
        dt: clampedInputDt,
        forward: move.forward,
        strafe: move.strafe,
        sprint: move.sprint,
        walk: false,
        crouch: false,
        jump: false,
        slide: move.slide,
        firing: move.firing,
        ads: move.ads,
        yaw: nextYaw,
        pitch: nextPitch,
      });

      // Ateş kararı (tepki süresi, görüş hattı, burst ve açısal hizalama kontrolüyle)
      if (visibleEnemy && !bot.isHealing && nowMs >= bot.actionLockUntilMs) {
        this.tryCombatFire(
          bot,
          brain,
          visibleEnemy,
          nextYaw,
          nextPitch,
          bridge,
          nowMs
        );
      }
    }
  }

  private assignCtfRoles(
    players: readonly BotPlayerView[],
    ctfState: BotCtfState
  ): Map<string, CtfBotRole> {
    const roles = new Map<string, CtfBotRole>();
    const teams: readonly TeamId[] = ['red', 'blue'];

    for (const team of teams) {
      const ownFlag = team === 'red' ? ctfState.redFlag : ctfState.blueFlag;
      const enemyFlag = team === 'red' ? ctfState.blueFlag : ctfState.redFlag;
      const unassigned: BotPlayerView[] = [];

      for (let i = 0; i < players.length; i += 1) {
        const p = players[i];
        if (!p.isBot || !p.isAlive || p.team !== team) continue;
        if (
          p.carryingFlag === 'red' ||
          p.carryingFlag === 'blue' ||
          enemyFlag.carrierId === p.id
        ) {
          roles.set(p.id, 'CARRIER');
        } else {
          unassigned.push(p);
        }
      }

      // 2. SAVUNMA / TAKİP: Kendi bayrağımız dropped veya düşman tarafından carried ise
      if (
        unassigned.length > 0 &&
        (ownFlag.status === 'dropped' || ownFlag.status === 'carried')
      ) {
        const refX =
          ownFlag.status === 'dropped'
            ? ownFlag.x
            : (ownFlag.carrierPingX ?? ownFlag.baseX);
        const refZ =
          ownFlag.status === 'dropped'
            ? ownFlag.z
            : (ownFlag.carrierPingZ ?? ownFlag.baseZ);

        unassigned.sort((a, b) => {
          const da = Math.hypot(a.x - refX, a.z - refZ);
          const db = Math.hypot(b.x - refX, b.z - refZ);
          return da - db || a.id.localeCompare(b.id);
        });

        const defenderCount = unassigned.length >= 3 ? 2 : 1;
        for (let k = 0; k < defenderCount && unassigned.length > 0; k += 1) {
          const defBot = unassigned.shift()!;
          roles.set(defBot.id, 'DEFENDER_INTERCEPT');
        }
      }

      // 3. ESKORT: Dost taşıyıcı varsa en yakın 1 boş bot eskort olur
      if (
        unassigned.length > 0 &&
        enemyFlag.status === 'carried' &&
        enemyFlag.carrierId !== null
      ) {
        unassigned.sort((a, b) => {
          const da = Math.hypot(a.x - enemyFlag.x, a.z - enemyFlag.z);
          const db = Math.hypot(b.x - enemyFlag.x, b.z - enemyFlag.z);
          return da - db || a.id.localeCompare(b.id);
        });
        const escortBot = unassigned.shift()!;
        roles.set(escortBot.id, 'ESCORT');
      }

      // 4. HÜCUM: Kalan botlar
      for (let i = 0; i < unassigned.length; i += 1) {
        roles.set(unassigned[i].id, 'ATTACKER');
      }
    }

    return roles;
  }

  private resolveCtfObjectivePoint(
    bot: BotPlayerView,
    role: CtfBotRole,
    ctfState: BotCtfState
  ): { x: number; y: number; z: number } | null {
    const ownFlag = bot.team === 'red' ? ctfState.redFlag : ctfState.blueFlag;
    const enemyFlag = bot.team === 'red' ? ctfState.blueFlag : ctfState.redFlag;

    if (role === 'CARRIER') {
      if (ownFlag.status === 'at_base') {
        return { x: ownFlag.baseX, y: ownFlag.baseY, z: ownFlag.baseZ };
      }
      if (ownFlag.status === 'dropped') {
        const distToOwnDropped = Math.hypot(
          ownFlag.x - bot.x,
          ownFlag.z - bot.z
        );
        if (distToOwnDropped < 22) {
          return { x: ownFlag.x, y: ownFlag.y, z: ownFlag.z };
        }
      }
      // Kendi bayrağımız üste değilse kendi üs civarında güvenli pozisyon al
      return { x: ownFlag.baseX, y: ownFlag.baseY, z: ownFlag.baseZ };
    }

    if (role === 'DEFENDER_INTERCEPT') {
      if (ownFlag.status === 'dropped') {
        return { x: ownFlag.x, y: ownFlag.y, z: ownFlag.z };
      }
      if (ownFlag.status === 'carried') {
        // Anti-cheat: yalnızca 2 sn'lik ping koordinatı kullanılır
        return {
          x: ownFlag.carrierPingX ?? ownFlag.baseX,
          y: ownFlag.carrierPingY ?? ownFlag.baseY,
          z: ownFlag.carrierPingZ ?? ownFlag.baseZ,
        };
      }
      return { x: ownFlag.baseX, y: ownFlag.baseY, z: ownFlag.baseZ };
    }

    if (role === 'ESCORT') {
      if (enemyFlag.status === 'carried') {
        return { x: enemyFlag.x, y: enemyFlag.y, z: enemyFlag.z };
      }
      return { x: ownFlag.baseX, y: ownFlag.baseY, z: ownFlag.baseZ };
    }

    // ATTACKER
    if (enemyFlag.status === 'dropped') {
      return { x: enemyFlag.x, y: enemyFlag.y, z: enemyFlag.z };
    }
    return { x: enemyFlag.baseX, y: enemyFlag.baseY, z: enemyFlag.baseZ };
  }

  private runDecisionTick(
    bot: BotPlayerView,
    brain: BotBrain,
    players: readonly BotPlayerView[],
    bridge: BotActionBridge,
    nowMs: number,
    ctfState: BotCtfState | null
  ): BotPlayerView | null {
    // Eski alarm/son görülen belleklerini temizle
    if (brain.alertPos && nowMs - brain.alertPos.alertAtMs > ALERT_MEMORY_MS) {
      brain.alertPos = null;
    }
    if (
      brain.lastKnownEnemyPos &&
      nowMs - brain.lastKnownEnemyPos.seenAtMs > LAST_KNOWN_MEMORY_MS
    ) {
      brain.lastKnownEnemyPos = null;
    }

    // 1. Görüş konisi + duvar kontrolü ile en iyi düşmanı bul
    const visibleEnemy = this.selectBestVisibleEnemy(
      bot,
      brain,
      players,
      ctfState
    );

    if (visibleEnemy) {
      const lostLongAgo = nowMs - brain.lastEnemyVisibleMs > 1_200;
      if (brain.targetEnemyId !== visibleEnemy.id || lostLongAgo) {
        brain.targetEnemyId = visibleEnemy.id;
        brain.targetFirstSeenMs = nowMs;
      }
      brain.lastEnemyVisibleMs = nowMs;
      brain.lastKnownEnemyPos = {
        x: visibleEnemy.x,
        y: visibleEnemy.y,
        z: visibleEnemy.z,
        seenAtMs: nowMs,
      };
      brain.alertPos = null;
    } else if (
      brain.targetEnemyId &&
      nowMs - brain.lastEnemyVisibleMs > 350
    ) {
      brain.targetEnemyId = null;
    }

    // 2. Can İğnesi kontrolü (taşıyıcıda <= 55 HP ve 1.5x öncelik; normalde <= 50 HP)
    const isCarrier = brain.ctfRole === 'CARRIER';
    const healThreshold = isCarrier ? 55 : HEAL_HP_THRESHOLD;
    const healTendency = isCarrier
      ? Math.min(1, this.config.healTendency * 1.5)
      : this.config.healTendency;
    if (
      bot.hp <= healThreshold &&
      bot.healCharges > 0 &&
      !bot.isHealing &&
      nowMs >= bot.actionLockUntilMs &&
      brain.healCheckCooldownMs <= 0
    ) {
      brain.healCheckCooldownMs = 1_100;
      if (this.rng() <= healTendency) {
        const started = bridge.heal(bot.id, nowMs);
        if (started) {
          brain.state = 'HEAL_RETREAT';
          brain.sprintDecisionHoldMs = 0;
          brain.retreatDir = this.computeRetreatDirection(
            bot,
            visibleEnemy ?? brain.lastKnownEnemyPos
          );
          return visibleEnemy;
        }
      }
    }

    if (bot.isHealing) {
      brain.state = 'HEAL_RETREAT';
      return visibleEnemy;
    }

    // 3. Silah / şarjör / tabanca / yakın bıçak yönetimi
    this.manageWeaponsAndReload(bot, brain, visibleEnemy, bridge, nowMs);

    // 4. El Bombası fırsatı (kısıtlı varyantlarda kapalı)
    if (
      isSlotAllowedInGameMode(this.gameMode, 'grenade') &&
      bot.grenades > 0 &&
      !bot.isHealing &&
      nowMs >= bot.actionLockUntilMs &&
      brain.grenadeCheckCooldownMs <= 0
    ) {
      const grenadeTarget = visibleEnemy
        ? { x: visibleEnemy.x, z: visibleEnemy.z }
        : brain.lastKnownEnemyPos &&
            nowMs - brain.lastKnownEnemyPos.seenAtMs <= 2_500
          ? { x: brain.lastKnownEnemyPos.x, z: brain.lastKnownEnemyPos.z }
          : null;

      if (grenadeTarget) {
        const dx = grenadeTarget.x - bot.x;
        const dz = grenadeTarget.z - bot.z;
        const dist = Math.hypot(dx, dz);

        if (dist >= GRENADE_MIN_DIST && dist <= GRENADE_MAX_DIST) {
          brain.grenadeCheckCooldownMs = 1_500;
          if (
            this.rng() <= this.config.grenadeTendency &&
            this.isSafeGrenadeThrow(bot, grenadeTarget, dist, players)
          ) {
            const throwYaw = computeYawTo(dx, dz);
            const throwPitch = clampPitch(
              Math.min(0.24, Math.max(0.06, 0.04 + (dist - 6) * 0.014))
            );
            brain.desiredYaw = throwYaw;
            brain.desiredPitch = throwPitch;
            if (bridge.switchSlot(bot.id, 'grenade', nowMs)) {
              brain.shootSeq += 1;
              const thrown = bridge.throwGrenade(
                bot.id,
                {
                  seq: brain.shootSeq,
                  clientTimeMs: nowMs,
                  yaw: throwYaw,
                  pitch: throwPitch,
                },
                nowMs
              );
              if (thrown) {
                brain.lastFireActionMs = nowMs;
              } else {
                bridge.switchSlot(bot.id, 'primary', nowMs);
              }
              return visibleEnemy;
            }
          }
        }
      }
    }

    // 5. Durum makinesi geçişleri ve rota güncelleme
    if (visibleEnemy) {
      brain.state = 'ENGAGE';
      const dist = Math.hypot(
        visibleEnemy.x - bot.x,
        visibleEnemy.y - bot.y,
        visibleEnemy.z - bot.z
      );
      const range = this.getCombatRange(bot);

      // Strafe yönünü periyodik olarak yenile
      if (brain.strafeTimerMs <= 0) {
        brain.strafeTimerMs = 420 + this.rng() * 520;
        if (this.rng() <= this.config.strafeChance) {
          brain.strafeDir = this.rng() < 0.5 ? -1 : 1;
        } else {
          brain.strafeDir = 0;
        }
      }

      // CTF Taşıyıcısı düşman görse bile üsse kaçış rotasını korur
      if (ctfState && brain.ctfRole === 'CARRIER') {
        const objective = this.resolveCtfObjectivePoint(
          bot,
          'CARRIER',
          ctfState
        );
        if (
          objective &&
          (brain.repathCooldownMs <= 0 || brain.pathIndex >= brain.path.length)
        ) {
          brain.path = this.navGrid.findPath(
            bot.x,
            bot.y,
            bot.z,
            objective.x,
            objective.y,
            objective.z
          );
          brain.pathIndex = 0;
          brain.repathCooldownMs = 500;
        }
        return visibleEnemy;
      }

      // Pompalı veya yakın bıçak gibi kısa menzilde hedef uzaksa ona doğru A* ile yaklaş
      if (dist > range.maxDist && brain.repathCooldownMs <= 0) {
        brain.path = this.navGrid.findPath(
          bot.x,
          bot.y,
          bot.z,
          visibleEnemy.x,
          visibleEnemy.y,
          visibleEnemy.z
        );
        brain.pathIndex = 0;
        brain.repathCooldownMs = 450;
      } else if (dist <= range.maxDist) {
        brain.path = [];
        brain.pathIndex = 0;
      }
      return visibleEnemy;
    }

    // 5b. CTF Rol Bazlı Hedef Navigasyonu (görüşte düşman yokken)
    if (ctfState && brain.ctfRole) {
      const objective = this.resolveCtfObjectivePoint(
        bot,
        brain.ctfRole,
        ctfState
      );
      if (objective) {
        const distToObj = Math.hypot(
          objective.x - bot.x,
          objective.y - bot.y,
          objective.z - bot.z
        );
        const stopRadius = brain.ctfRole === 'ESCORT' ? 5.0 : 1.0;
        brain.state = 'PATROL';
        if (distToObj > stopRadius) {
          if (
            brain.repathCooldownMs <= 0 ||
            brain.pathIndex >= brain.path.length
          ) {
            brain.path = this.navGrid.findPath(
              bot.x,
              bot.y,
              bot.z,
              objective.x,
              objective.y,
              objective.z
            );
            brain.pathIndex = 0;
            brain.repathCooldownMs = brain.ctfRole === 'CARRIER' ? 450 : 650;
          }
          return null;
        }
      }
    }

    // Görüşte düşman yoksa son bilinen konumu veya ses/hasar alarmını araştır
    const investigatePos =
      brain.lastKnownEnemyPos !== null
        ? {
            x: brain.lastKnownEnemyPos.x,
            y: brain.lastKnownEnemyPos.y,
            z: brain.lastKnownEnemyPos.z,
          }
        : brain.alertPos !== null
          ? { x: brain.alertPos.x, y: brain.alertPos.y, z: brain.alertPos.z }
          : null;

    if (investigatePos) {
      brain.state = 'INVESTIGATE';
      const distToInvestigate = Math.hypot(
        investigatePos.x - bot.x,
        investigatePos.y - bot.y,
        investigatePos.z - bot.z
      );
      if (distToInvestigate < 1.35) {
        brain.alertPos = null;
        brain.lastKnownEnemyPos = null;
      } else if (
        brain.repathCooldownMs <= 0 ||
        brain.pathIndex >= brain.path.length
      ) {
        brain.path = this.navGrid.findPath(
          bot.x,
          bot.y,
          bot.z,
          investigatePos.x,
          investigatePos.y,
          investigatePos.z
        );
        brain.pathIndex = 0;
        brain.repathCooldownMs = 600;
      }
      return null;
    }

    // Varsayılan: stratejik koridor devriyesi
    brain.state = 'PATROL';
    if (brain.pathIndex >= brain.path.length) {
      const nextWp = this.pickNextPatrolWaypoint(bot, brain);
      if (nextWp) {
        brain.lastWaypointId = nextWp.id;
        brain.path = this.navGrid.findPath(
          bot.x,
          bot.y,
          bot.z,
          nextWp.x,
          nextWp.y,
          nextWp.z
        );
        brain.pathIndex = 0;
        brain.repathCooldownMs = 700;
      }
    }

    return null;
  }

  private manageWeaponsAndReload(
    bot: BotPlayerView,
    brain: BotBrain,
    visibleEnemy: BotPlayerView | null,
    bridge: BotActionBridge,
    nowMs: number
  ): void {
    if (bot.isHealing || nowMs < bot.actionLockUntilMs) return;

    const primaryCfg = WEAPONS[bot.weaponId];
    const allowPistol = isSlotAllowedInGameMode(this.gameMode, 'pistol');
    const enemyDist = visibleEnemy
      ? Math.hypot(
          visibleEnemy.x - bot.x,
          visibleEnemy.y - bot.y,
          visibleEnemy.z - bot.z
        )
      : Infinity;

    const sniperCloseMeleeOpportunity =
      bot.weaponId === 'sniper' &&
      visibleEnemy !== null &&
      enemyDist < 2.2 &&
      (bot.isReloading || nowMs < bot.nextShotAllowedAtMs || bot.ammo <= 0);

    const carrierKnifeEscape =
      brain.ctfRole === 'CARRIER' &&
      visibleEnemy === null &&
      bot.weaponId === 'sniper' &&
      !bot.isReloading;

    if (bot.activeSlot === 'primary') {
      if (sniperCloseMeleeOpportunity || carrierKnifeEscape) {
        bridge.switchSlot(bot.id, 'knife', nowMs);
        return;
      }

      if (bot.ammo <= 0) {
        if (!allowPistol) {
          if (!bot.isReloading && bot.reserveAmmo > 0) {
            bridge.reload(bot.id, nowMs);
          } else if (bot.reserveAmmo <= 0) {
            bridge.switchSlot(bot.id, 'knife', nowMs);
          }
          return;
        }
        if (visibleEnemy && enemyDist <= 16 && bot.pistolAmmo > 0) {
          bridge.switchSlot(bot.id, 'pistol', nowMs);
          return;
        }
        if (!bot.isReloading && bot.reserveAmmo > 0) {
          bridge.reload(bot.id, nowMs);
        } else if (bot.reserveAmmo <= 0 && bot.pistolAmmo > 0) {
          bridge.switchSlot(bot.id, 'pistol', nowMs);
        }
        return;
      }

      // Çatışma dışındayken yarıdan az mermi varsa taktik şarjör tazele
      if (
        !visibleEnemy &&
        !bot.isReloading &&
        bot.ammo < Math.ceil(primaryCfg.magazineSize * 0.45) &&
        bot.reserveAmmo > 0
      ) {
        bridge.reload(bot.id, nowMs);
      }
      return;
    }

    if (bot.activeSlot === 'pistol') {
      if (!allowPistol) {
        bridge.switchSlot(bot.id, 'primary', nowMs);
        return;
      }
      // Güvenli anlarda ana silaha dön
      if (!visibleEnemy && (bot.ammo > 0 || bot.reserveAmmo > 0)) {
        if (
          bridge.switchSlot(bot.id, 'primary', nowMs) &&
          bot.ammo === 0 &&
          bot.reserveAmmo > 0
        ) {
          bridge.reload(bot.id, nowMs);
        }
        return;
      }
      if (bot.pistolAmmo <= 0) {
        if (bot.pistolReserveAmmo > 0 && !bot.isReloading) {
          bridge.reload(bot.id, nowMs);
        } else if (bot.ammo > 0 || bot.reserveAmmo > 0) {
          bridge.switchSlot(bot.id, 'primary', nowMs);
        }
      }
      return;
    }

    // Bıçak slotunda kalma koşulları: mermi bittiyse, taşıyıcı sniper kaçışıysa veya sniper yakın bıçak fırsatındaysa
    if (bot.activeSlot === 'knife') {
      if (carrierKnifeEscape || sniperCloseMeleeOpportunity) {
        return;
      }
      if (bot.ammo > 0 || bot.reserveAmmo > 0) {
        bridge.switchSlot(bot.id, 'primary', nowMs);
      }
      return;
    }

    // Bomba slotunda kaldıysa ana silaha dön
    if (bot.activeSlot === 'grenade') {
      bridge.switchSlot(bot.id, 'primary', nowMs);
    }
  }

  private tryCombatFire(
    bot: BotPlayerView,
    brain: BotBrain,
    enemy: BotPlayerView,
    currentYaw: number,
    currentPitch: number,
    bridge: BotActionBridge,
    nowMs: number
  ): void {
    if (bot.activeSlot === 'knife') {
      const dist = Math.hypot(
        enemy.x - bot.x,
        enemy.y - bot.y,
        enemy.z - bot.z
      );
      if (
        dist <= KNIFE_CONFIG.rangeMeters &&
        nowMs - brain.targetFirstSeenMs >= this.config.reactionTimeMs
      ) {
        const yawErr = Math.abs(normalizeYaw(brain.desiredYaw - currentYaw));
        if (yawErr <= KNIFE_CONFIG.coneHalfAngleRad * 1.1) {
          brain.shootSeq += 1;
          const swung = bridge.melee?.(
            bot.id,
            {
              seq: brain.shootSeq,
              clientTimeMs: nowMs,
              yaw: currentYaw,
              pitch: currentPitch,
            },
            nowMs
          );
          if (swung) {
            brain.lastFireActionMs = nowMs;
          }
        }
      }
      return;
    }

    if (bot.activeSlot !== 'primary' && bot.activeSlot !== 'pistol') return;
    if (!isSlotAllowedInGameMode(this.gameMode, bot.activeSlot)) return;
    if (bot.isReloading) return;
    if (nowMs < bot.nextShotAllowedAtMs) return;

    // Zorluk tepki süresi gecikmesi
    if (nowMs - brain.targetFirstSeenMs < this.config.reactionTimeMs) {
      return;
    }

    const isSniperPrimary =
      bot.activeSlot === 'primary' && bot.weaponId === 'sniper';

    // Kontrollü seri atış (burst) veya keskin nişancı tekil atış molası
    const dist = Math.hypot(enemy.x - bot.x, enemy.z - bot.z);

    // Keskin nişancı tüfeği >= 6 m mesafede dürbün (ADS) oturmadan ateş etme
    if (isSniperPrimary && dist >= 6.0 && bot.isAds === false) {
      return;
    }

    if (brain.burstPauseRemainingMs > 0 && (dist > 6.5 || isSniperPrimary)) {
      return;
    }

    // Nişan hizalama kontrolü
    const yawErr = Math.abs(normalizeYaw(brain.desiredYaw - currentYaw));
    const pitchErr = Math.abs(brain.desiredPitch - currentPitch);
    const yawTolerance = isSniperPrimary
      ? Math.max(0.08, this.config.aimSpreadRad * 1.6)
      : Math.max(0.16, this.config.aimSpreadRad * 2.4);
    const pitchTolerance = isSniperPrimary ? 0.16 : 0.28;
    if (yawErr > yawTolerance || pitchErr > pitchTolerance) {
      return;
    }

    // Kontrollü nişan sapması (üçgen dağılım: merkeze yakın, hile hissi vermeyen insan sapması)
    const aimScale = isSniperPrimary ? 0.75 : 1.0;
    const spreadYaw =
      (this.rng() + this.rng() - 1) * this.config.aimSpreadRad * aimScale;
    const spreadPitch =
      (this.rng() + this.rng() - 1) * this.config.aimSpreadRad * 0.7 * aimScale;

    brain.shootSeq += 1;
    const fired = bridge.shoot(
      bot.id,
      {
        seq: brain.shootSeq,
        clientTimeMs: nowMs,
        yaw: normalizeYaw(currentYaw + spreadYaw),
        pitch: clampPitch(currentPitch + spreadPitch),
      },
      nowMs
    );

    if (fired) {
      brain.lastFireActionMs = nowMs;
    }

    if (fired && bot.activeSlot === 'primary' && bot.weaponId !== 'shotgun') {
      if (isSniperPrimary) {
        brain.burstShotsRemaining = 1;
        brain.burstPauseRemainingMs = Math.round(
          1000 / WEAPONS.sniper.fireRatePerSec + this.config.burstPauseMs
        );
      } else {
        brain.burstShotsRemaining -= 1;
        if (brain.burstShotsRemaining <= 0) {
          brain.burstShotsRemaining = this.rollBurstSize();
          brain.burstPauseRemainingMs = this.config.burstPauseMs;
        }
      }
    }
  }

  private isReadyToFireOrSuppressed(
    bot: BotPlayerView,
    brain: BotBrain,
    visibleEnemy: BotPlayerView | null,
    currentYaw: number,
    currentPitch: number,
    nowMs: number
  ): boolean {
    if (
      (bot.sprintSuppressRemaining ?? 0) > 0 ||
      nowMs - brain.lastFireActionMs < PLAYER_PHYSICS.fireSprintSuppressSec * 1000
    ) {
      return true;
    }

    if (!visibleEnemy || bot.isHealing || nowMs < bot.actionLockUntilMs) {
      return false;
    }

    if (nowMs - brain.targetFirstSeenMs < this.config.reactionTimeMs) {
      return false;
    }

    if (bot.activeSlot === 'knife') {
      const dist = Math.hypot(
        visibleEnemy.x - bot.x,
        visibleEnemy.y - bot.y,
        visibleEnemy.z - bot.z
      );
      const yawErr = Math.abs(normalizeYaw(brain.desiredYaw - currentYaw));
      return (
        dist <= KNIFE_CONFIG.rangeMeters &&
        yawErr <= KNIFE_CONFIG.coneHalfAngleRad * 1.1
      );
    }

    if (bot.activeSlot !== 'primary' && bot.activeSlot !== 'pistol') {
      return false;
    }
    if (!isSlotAllowedInGameMode(this.gameMode, bot.activeSlot)) {
      return false;
    }
    if (bot.isReloading || nowMs < bot.nextShotAllowedAtMs) {
      return false;
    }
    const ammo = bot.activeSlot === 'pistol' ? bot.pistolAmmo : bot.ammo;
    if (ammo <= 0) {
      return false;
    }

    const isSniperPrimary =
      bot.activeSlot === 'primary' && bot.weaponId === 'sniper';
    const dist = Math.hypot(visibleEnemy.x - bot.x, visibleEnemy.z - bot.z);
    if (isSniperPrimary && dist >= 6.0 && bot.isAds === false) {
      return false;
    }
    if (brain.burstPauseRemainingMs > 0 && (dist > 6.5 || isSniperPrimary)) {
      return false;
    }

    const yawErr = Math.abs(normalizeYaw(brain.desiredYaw - currentYaw));
    const pitchErr = Math.abs(brain.desiredPitch - currentPitch);
    const yawTolerance = isSniperPrimary
      ? Math.max(0.08, this.config.aimSpreadRad * 1.6)
      : Math.max(0.16, this.config.aimSpreadRad * 2.4);
    const pitchTolerance = isSniperPrimary ? 0.16 : 0.28;
    return yawErr <= yawTolerance && pitchErr <= pitchTolerance;
  }

  private getRemainingPathDistance(bot: BotPlayerView, brain: BotBrain): number {
    if (brain.pathIndex >= brain.path.length) return 0;
    let total = 0;
    let prevX = bot.x;
    let prevZ = bot.z;
    for (let i = brain.pathIndex; i < brain.path.length; i += 1) {
      const pt = brain.path[i];
      total += Math.hypot(pt.x - prevX, pt.z - prevZ);
      prevX = pt.x;
      prevZ = pt.z;
    }
    return total;
  }

  private evaluateBotSprint(
    bot: BotPlayerView,
    brain: BotBrain,
    visibleEnemy: BotPlayerView | null,
    moveLen: number,
    ads: boolean,
    firingOrSuppressed: boolean,
    nowMs: number
  ): boolean {
    const stamina = bot.stamina ?? PLAYER_PHYSICS.maxStamina;
    const exhausted = Boolean(bot.sprintExhausted);
    const sliding = Boolean(bot.isSliding);

    if (
      ads ||
      firingOrSuppressed ||
      !bot.isGrounded ||
      exhausted ||
      sliding ||
      brain.stuckRecoveryTimerMs > 0 ||
      moveLen <= 0.1 ||
      stamina <= 0
    ) {
      if (exhausted) {
        brain.wantsSprint = false;
        brain.sprintDecisionHoldMs = 0;
      }
      return false;
    }

    const remainingDist = this.getRemainingPathDistance(bot, brain);

    // 1. CTF Bayrak Taşıyıcı (üsse kaçış rotası, rezerv aranmaz)
    const isCarrierEscape =
      brain.ctfRole === 'CARRIER' && brain.pathIndex < brain.path.length;
    // 2. İyileşme veya ateş altında düşük can kaçışı (rezerv aranmaz)
    const isUrgentRetreat =
      brain.state === 'HEAL_RETREAT' ||
      (nowMs - brain.lastDamagedAtMs <= 1200 && bot.hp <= 60);

    if (isCarrierEscape || isUrgentRetreat) {
      if (brain.sprintDecisionHoldMs <= 0) {
        brain.wantsSprint =
          this.rng() <= Math.min(1, this.config.sprintTendency * 1.4);
        brain.sprintDecisionHoldMs = 1000 + this.rng() * 1200;
      }
      return brain.wantsSprint;
    }

    // Rutin bağlamlarda zorluk stamina rezervine uyulur
    if (stamina <= this.config.sprintStaminaReserve) {
      brain.wantsSprint = false;
      return false;
    }

    // 3. CTF rol intikali (hedef > 7.0 m)
    const isCtfLongTransit =
      (brain.ctfRole === 'DEFENDER_INTERCEPT' ||
        brain.ctfRole === 'ESCORT' ||
        brain.ctfRole === 'ATTACKER') &&
      remainingDist > 7.0;

    // 4. Yakın menzil kovalama (shotgun / smg / knife, hedef > range.maxDist)
    const isCloseRangeChase =
      brain.state === 'ENGAGE' &&
      visibleEnemy !== null &&
      (bot.weaponId === 'shotgun' ||
        bot.weaponId === 'smg' ||
        bot.activeSlot === 'knife') &&
      Math.hypot(
        visibleEnemy.x - bot.x,
        visibleEnemy.y - bot.y,
        visibleEnemy.z - bot.z
      ) > this.getCombatRange(bot).maxDist;

    // 5. Uzun mesafe devriye / alarm araştırma (kalan rota >= 7.5 m)
    const isLongPatrolOrInvestigate =
      (brain.state === 'PATROL' || brain.state === 'INVESTIGATE') &&
      remainingDist >= 7.5;

    if (isCtfLongTransit || isCloseRangeChase || isLongPatrolOrInvestigate) {
      if (brain.sprintDecisionHoldMs <= 0) {
        brain.wantsSprint = this.rng() <= this.config.sprintTendency;
        brain.sprintDecisionHoldMs = 1000 + this.rng() * 1200;
      }
      return brain.wantsSprint;
    }

    brain.wantsSprint = false;
    return false;
  }

  private evaluateBotSlide(
    bot: BotPlayerView,
    brain: BotBrain,
    visibleEnemy: BotPlayerView | null,
    moveDirX: number,
    moveDirZ: number,
    moveLen: number,
    wantsSprintNow: boolean,
    ads: boolean,
    firingOrSuppressed: boolean,
    nowMs: number
  ): boolean {
    if (Boolean(bot.isSliding)) {
      return false;
    }

    const stamina = bot.stamina ?? PLAYER_PHYSICS.maxStamina;
    if (
      !bot.isGrounded ||
      Boolean(bot.sprintExhausted) ||
      ads ||
      firingOrSuppressed ||
      (bot.slideCooldownRemaining ?? 0) > 0 ||
      brain.slideDecisionCooldownMs > 0 ||
      moveLen <= 0.1
    ) {
      return false;
    }

    const isSprintSlideCandidate =
      (Boolean(bot.isSprinting) || wantsSprintNow) &&
      stamina >= PLAYER_PHYSICS.slideStaminaCost;
    const isWalkSlideCandidate =
      !isSprintSlideCandidate &&
      stamina >= PLAYER_PHYSICS.walkSlideStaminaCost;

    if (!isSprintSlideCandidate && !isWalkSlideCandidate) {
      return false;
    }

    const enemyDist = visibleEnemy
      ? Math.hypot(
          visibleEnemy.x - bot.x,
          visibleEnemy.y - bot.y,
          visibleEnemy.z - bot.z
        )
      : Infinity;

    const contactPeek =
      visibleEnemy !== null &&
      nowMs - brain.targetFirstSeenMs <= 260 &&
      enemyDist >= 4.5 &&
      enemyDist <= (isWalkSlideCandidate ? 12.0 : 18.0) &&
      !(bot.activeSlot === 'primary' && bot.weaponId === 'sniper');

    const evasiveDamage = nowMs - brain.lastDamagedAtMs <= 450;

    const gapClose =
      visibleEnemy !== null &&
      (bot.weaponId === 'shotgun' ||
        bot.weaponId === 'smg' ||
        bot.activeSlot === 'knife') &&
      enemyDist >= 5.0 &&
      enemyDist <= (isWalkSlideCandidate ? 12.0 : 9.5);

    if (!contactPeek && !evasiveDamage && !gapClose) {
      return false;
    }

    // Anti-duvar doğrulaması: sprint-slide (0.90 sn) >= 4.2 m, walk-slide (0.55 sn) >= 2.4 m engelsiz hat
    const requiredClearance = isSprintSlideCandidate ? 4.2 : 2.4;
    const clearSlidePath = this.navGrid.hasWalkableLineOfSight(
      bot.x,
      bot.z,
      bot.x + moveDirX * requiredClearance,
      bot.z + moveDirZ * requiredClearance,
      bot.y,
      bot.y
    );
    if (!clearSlidePath) {
      return false;
    }

    if (this.rng() <= this.config.slideChance) {
      brain.slideDecisionCooldownMs = this.config.slideDecisionCooldownMs;
      return true;
    }

    brain.slideDecisionCooldownMs = 900;
    return false;
  }

  private computeMovementInput(
    bot: BotPlayerView,
    brain: BotBrain,
    visibleEnemy: BotPlayerView | null,
    currentYaw: number,
    currentPitch: number,
    dtMs: number,
    nowMs: number,
    ctfState: BotCtfState | null = null
  ): {
    forward: number;
    strafe: number;
    ads: boolean;
    sprint: boolean;
    slide: boolean;
    firing: boolean;
  } {
    let moveWorldX = 0;
    let moveWorldZ = 0;
    let wantsMove = false;
    let ads = false;

    // Takılma kurtarma aktifse en yakın yürünebilir hücreye yönel
    if (brain.stuckRecoveryTimerMs > 0 && brain.stuckRecoveryTarget) {
      const dx = brain.stuckRecoveryTarget.x - bot.x;
      const dz = brain.stuckRecoveryTarget.z - bot.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.15) {
        moveWorldX = dx / len;
        moveWorldZ = dz / len;
        wantsMove = true;
      }
    } else if (brain.state === 'HEAL_RETREAT') {
      if (brain.retreatDir) {
        const probeX = bot.x + brain.retreatDir.x * 1.4;
        const probeZ = bot.z + brain.retreatDir.z * 1.4;
        if (
          this.navGrid.hasWalkableLineOfSight(
            bot.x,
            bot.z,
            probeX,
            probeZ,
            bot.y,
            bot.y
          )
        ) {
          moveWorldX = brain.retreatDir.x;
          moveWorldZ = brain.retreatDir.z;
          wantsMove = true;
        }
      }
    } else if (brain.state === 'ENGAGE' && visibleEnemy) {
      const toX = visibleEnemy.x - bot.x;
      const toZ = visibleEnemy.z - bot.z;
      const horizDist = Math.hypot(toX, toZ) || 1;
      const dist = Math.hypot(toX, visibleEnemy.y - bot.y, toZ) || 1;
      const dirX = toX / horizDist;
      const dirZ = toZ / horizDist;
      const range = this.getCombatRange(bot);

      // CTF Taşıyıcısı üsse kaçış rotasını sürdürürken ateş eder
      if (
        ctfState &&
        brain.ctfRole === 'CARRIER' &&
        brain.pathIndex < brain.path.length
      ) {
        const step = this.followPath(bot, brain);
        moveWorldX += step.x;
        moveWorldZ += step.z;
        wantsMove = step.active;
      } else if (dist > range.maxDist && brain.pathIndex < brain.path.length) {
        // Pompalı gibi yakın menzil silahında hedef uzaksa ona doğru A* ile yaklaş
        const step = this.followPath(bot, brain);
        moveWorldX += step.x;
        moveWorldZ += step.z;
        wantsMove = step.active;
      } else if (dist > range.idealDist + 2.5) {
        const probeX = bot.x + dirX * 1.4;
        const probeZ = bot.z + dirZ * 1.4;
        if (
          this.navGrid.hasWalkableLineOfSight(
            bot.x,
            bot.z,
            probeX,
            probeZ,
            bot.y,
            bot.y
          )
        ) {
          moveWorldX += dirX * 0.85;
          moveWorldZ += dirZ * 0.85;
          wantsMove = true;
        }
      } else if (dist < range.minDist) {
        const probeX = bot.x - dirX * 1.4;
        const probeZ = bot.z - dirZ * 1.4;
        if (
          this.navGrid.hasWalkableLineOfSight(
            bot.x,
            bot.z,
            probeX,
            probeZ,
            bot.y,
            bot.y
          )
        ) {
          moveWorldX -= dirX * 0.85;
          moveWorldZ -= dirZ * 0.85;
          wantsMove = true;
        }
      }

      // Duvara çarpmadan veya köprüden düşmeden sağa-sola strafe
      if (brain.strafeDir !== 0 && brain.ctfRole !== 'CARRIER') {
        const rightX = -dirZ;
        const rightZ = dirX;
        const sX = rightX * brain.strafeDir;
        const sZ = rightZ * brain.strafeDir;
        const probeX = bot.x + sX * 1.5;
        const probeZ = bot.z + sZ * 1.5;
        if (
          this.navGrid.hasWalkableLineOfSight(
            bot.x,
            bot.z,
            probeX,
            probeZ,
            bot.y,
            bot.y
          )
        ) {
          moveWorldX += sX;
          moveWorldZ += sZ;
          wantsMove = true;
        } else {
          // Diğer yöne dönmeyi dene
          const altX = bot.x - sX * 1.5;
          const altZ = bot.z - sZ * 1.5;
          if (
            this.navGrid.hasWalkableLineOfSight(
              bot.x,
              bot.z,
              altX,
              altZ,
              bot.y,
              bot.y
            )
          ) {
            brain.strafeDir = (brain.strafeDir * -1) as -1 | 1;
            moveWorldX -= sX;
            moveWorldZ -= sZ;
            wantsMove = true;
          } else {
            brain.strafeDir = 0;
          }
        }
      }

      // Uzun mesafede tüfekle hafif ADS; keskin nişancı tüfeğinde >= 6 m mesafede daima dürbün (ADS)
      if (
        bot.activeSlot === 'primary' &&
        !bot.isReloading &&
        !bot.isHealing &&
        ((bot.weaponId === 'sniper' && dist >= 6.0) ||
          (bot.weaponId === 'rifle' && dist >= 16))
      ) {
        ads = true;
      }

      // Keskin nişancı dürbündeyken ve ideal mesafedeyken atış isabeti için sabit nişan tut (taşıyıcı hariç)
      if (
        bot.weaponId === 'sniper' &&
        ads &&
        brain.ctfRole !== 'CARRIER' &&
        dist >= range.minDist &&
        dist <= range.maxDist
      ) {
        moveWorldX = 0;
        moveWorldZ = 0;
        wantsMove = false;
      }
    } else {
      const step = this.followPath(bot, brain);
      moveWorldX = step.x;
      moveWorldZ = step.z;
      wantsMove = step.active;

      // Düşman görünmüyorken yürüyüş yönüne veya alarm yönüne bak
      if (brain.alertPos && brain.state === 'INVESTIGATE' && !wantsMove) {
        brain.desiredYaw = computeYawTo(
          brain.alertPos.x - bot.x,
          brain.alertPos.z - bot.z
        );
        brain.desiredPitch = 0;
      } else if (wantsMove) {
        brain.desiredYaw = computeYawTo(moveWorldX, moveWorldZ);
        brain.desiredPitch = 0;
      }
    }

    // Takılma algılayıcı (stuck detector)
    if (wantsMove && brain.stuckRecoveryTimerMs <= 0) {
      brain.stuckTimerMs += dtMs;
      if (brain.stuckTimerMs >= STUCK_CHECK_WINDOW_MS) {
        const moved = Math.hypot(
          bot.x - brain.stuckCheckPos.x,
          bot.z - brain.stuckCheckPos.z
        );
        brain.stuckCheckPos = { x: bot.x, z: bot.z };
        brain.stuckTimerMs = 0;

        if (moved < STUCK_MIN_PROGRESS_METERS) {
          const nearest = this.navGrid.findNearestWalkable(bot.x, bot.z, bot.y);
          const distToNearest = Math.hypot(nearest.x - bot.x, nearest.z - bot.z);
          if (distToNearest > 0.2) {
            brain.stuckRecoveryTarget = nearest;
          } else {
            // Açık bir komşu noktaya kay
            const escapeAngle = this.rng() * Math.PI * 2;
            brain.stuckRecoveryTarget = this.navGrid.findNearestWalkable(
              bot.x + Math.cos(escapeAngle) * 2.2,
              bot.z + Math.sin(escapeAngle) * 2.2,
              bot.y
            );
          }
          brain.stuckRecoveryTimerMs = STUCK_RECOVERY_DURATION_MS;
          brain.path = [];
          brain.pathIndex = 0;
          brain.repathCooldownMs = 0;
        }
      }
    } else {
      brain.stuckCheckPos = { x: bot.x, z: bot.z };
      brain.stuckTimerMs = 0;
    }

    const firing = this.isReadyToFireOrSuppressed(
      bot,
      brain,
      visibleEnemy,
      currentYaw,
      currentPitch,
      nowMs
    );

    const moveLen = Math.hypot(moveWorldX, moveWorldZ);
    if (moveLen < 1e-4) {
      return {
        forward: 0,
        strafe: 0,
        ads,
        sprint: false,
        slide: false,
        firing,
      };
    }

    const nx = moveWorldX / moveLen;
    const nz = moveWorldZ / moveLen;

    const sprint = this.evaluateBotSprint(
      bot,
      brain,
      visibleEnemy,
      moveLen,
      ads,
      firing,
      nowMs
    );

    const slide = this.evaluateBotSlide(
      bot,
      brain,
      visibleEnemy,
      nx,
      nz,
      moveLen,
      sprint,
      ads,
      firing,
      nowMs
    );

    // Dünya yönünü bot'un mevcut yaw eksenine izdüşür
    const fwdX = -Math.sin(currentYaw);
    const fwdZ = -Math.cos(currentYaw);
    const rightX = Math.cos(currentYaw);
    const rightZ = -Math.sin(currentYaw);

    const forward = Math.max(-1, Math.min(1, nx * fwdX + nz * fwdZ));
    const strafe = Math.max(-1, Math.min(1, nx * rightX + nz * rightZ));

    return {
      forward,
      strafe,
      ads,
      sprint: Boolean(bot.isSliding) ? false : sprint,
      slide: Boolean(bot.isSliding) ? false : slide,
      firing,
    };
  }

  private followPath(
    bot: BotPlayerView,
    brain: BotBrain
  ): { x: number; z: number; active: boolean } {
    while (brain.pathIndex < brain.path.length) {
      const target = brain.path[brain.pathIndex];
      const dx = target.x - bot.x;
      const dz = target.z - bot.z;
      const dist = Math.hypot(dx, dz);
      const yOk = target.y === undefined || Math.abs(target.y - bot.y) <= 0.75;
      if (dist <= WAYPOINT_REACH_RADIUS && yOk) {
        brain.pathIndex += 1;
        continue;
      }
      if (dist < 1e-4) {
        brain.pathIndex += 1;
        continue;
      }
      return { x: dx / dist, z: dz / dist, active: true };
    }
    return { x: 0, z: 0, active: false };
  }

  private getCombatRange(bot: BotPlayerView): WeaponCombatRange {
    if (bot.activeSlot === 'knife') {
      return { minDist: 0.7, idealDist: 1.4, maxDist: 2.0 };
    }
    const base = WEAPON_COMBAT_RANGES[bot.weaponId];
    if (this.visionMultiplier <= 1.0) {
      return base;
    }
    if (bot.weaponId === 'sniper' || bot.weaponId === 'rifle') {
      return {
        minDist: base.minDist,
        idealDist: base.idealDist * Math.min(1.3, this.visionMultiplier),
        maxDist: base.maxDist * this.visionMultiplier,
      };
    }
    return base;
  }

  private selectBestVisibleEnemy(
    bot: BotPlayerView,
    brain: BotBrain,
    players: readonly BotPlayerView[],
    ctfState: BotCtfState | null = null
  ): BotPlayerView | null {
    let best: BotPlayerView | null = null;
    let bestScore = Infinity;

    const ownFlag = ctfState
      ? bot.team === 'red'
        ? ctfState.redFlag
        : ctfState.blueFlag
      : null;
    const enemyFlag = ctfState
      ? bot.team === 'red'
        ? ctfState.blueFlag
        : ctfState.redFlag
      : null;

    for (let i = 0; i < players.length; i += 1) {
      const candidate = players[i];
      if (!candidate.isAlive || candidate.team === bot.team) continue;

      const dx = candidate.x - bot.x;
      const dz = candidate.z - bot.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > this.visionRangeSq) continue;

      const dist = Math.sqrt(distSq);
      let score = dist;
      if (candidate.id === brain.targetEnemyId) {
        score *= 0.85;
      }
      // CTF'de kendi bayrağımızı taşıyan düşmana ve dost taşıyıcıya yakın tehdide öncelik ver
      if (ownFlag && ownFlag.carrierId === candidate.id) {
        score *= 0.55;
      } else if (
        brain.ctfRole === 'ESCORT' &&
        enemyFlag &&
        enemyFlag.status === 'carried'
      ) {
        const distToFriendlyCarrier = Math.hypot(
          candidate.x - enemyFlag.x,
          candidate.z - enemyFlag.z
        );
        if (distToFriendlyCarrier <= 14) {
          score *= 0.72;
        }
      }
      if (candidate.spawnProtected) {
        score += 10;
      }
      // En iyi mevcut skordan daha kötü aday için pahalı ışın dökümünü atla
      if (score >= bestScore) continue;
      if (!this.canSeeEnemy(bot, candidate)) continue;

      bestScore = score;
      best = candidate;
    }

    return best;
  }

  private findVisibleEnemyById(
    bot: BotPlayerView,
    enemyId: string,
    players: readonly BotPlayerView[]
  ): BotPlayerView | null {
    for (let i = 0; i < players.length; i += 1) {
      const candidate = players[i];
      if (candidate.id === enemyId) {
        if (!candidate.isAlive || candidate.team === bot.team) return null;
        return this.canSeeEnemy(bot, candidate) ? candidate : null;
      }
    }
    return null;
  }

  /**
   * Gerçek görüş hattı + görüş konisi kontrolü: duvar arkasını kesinlikle görmez.
   */
  public canSeeEnemy(bot: BotPlayerView, enemy: BotPlayerView): boolean {
    const dx = enemy.x - bot.x;
    const dz = enemy.z - bot.z;
    const horizDistSq = dx * dx + dz * dz;
    if (horizDistSq > this.visionRangeSq) {
      return false;
    }
    const horizDist = Math.sqrt(horizDistSq);

    // İleri görüş konisi kontrolü (çok yakın temas hariç)
    if (horizDist > CLOSE_PROXIMITY_AWARENESS_METERS) {
      const fwdX = -Math.sin(bot.yaw);
      const fwdZ = -Math.cos(bot.yaw);
      const dot = (dx * fwdX + dz * fwdZ) / horizDist;
      if (dot < Math.cos(this.config.fovHalfAngleRad)) {
        return false;
      }
    }

    const botEye: Vec3 = {
      x: bot.x,
      y: bot.y + getPlayerEyeHeight(bot.isCrouching, Boolean(bot.isSliding)),
      z: bot.z,
    };

    const enemyLow = enemy.isCrouching || Boolean(enemy.isSliding);
    const chestY = enemy.y + (enemyLow ? 0.65 : 1.05);
    const headY = enemy.y + (enemyLow ? 1.02 : 1.52);

    return (
      this.hasClearRay(botEye, { x: enemy.x, y: chestY, z: enemy.z }) ||
      this.hasClearRay(botEye, { x: enemy.x, y: headY, z: enemy.z })
    );
  }

  private hasClearRay(origin: Vec3, target: Vec3): boolean {
    return hasLineOfSight(origin, target, this.colliders, 0.08);
  }

  private computeAimAngles(
    bot: BotPlayerView,
    enemy: BotPlayerView
  ): { yaw: number; pitch: number } {
    const botEyeY =
      bot.y + getPlayerEyeHeight(bot.isCrouching, Boolean(bot.isSliding));
    const enemyLow = enemy.isCrouching || Boolean(enemy.isSliding);
    const chestY = enemy.y + (enemyLow ? 0.65 : 1.05);
    const headY = enemy.y + (enemyLow ? 1.02 : 1.52);
    const targetY = chestY + (headY - chestY) * this.config.headAimBias;

    const dx = enemy.x - bot.x;
    const dz = enemy.z - bot.z;
    const dy = targetY - botEyeY;
    const horizDist = Math.max(0.05, Math.hypot(dx, dz));

    return {
      yaw: computeYawTo(dx, dz),
      pitch: clampPitch(Math.atan2(dy, horizDist)),
    };
  }

  private isSafeGrenadeThrow(
    bot: BotPlayerView,
    target: NavPoint,
    dist: number,
    players: readonly BotPlayerView[]
  ): boolean {
    // 8.0 m patlama yarıçapı nedeniyle bot kendi menziline/kendine zarar verecek kadar yakına atmasın
    if (dist < GRENADE_MIN_DIST) return false;

    // Yakın önünde duvar/sütun varsa bomba geri sekip kendi patlama menziline düşer — fırlatma
    const botEye: Vec3 = {
      x: bot.x,
      y: bot.y + getPlayerEyeHeight(bot.isCrouching, Boolean(bot.isSliding)),
      z: bot.z,
    };
    const dx = target.x - bot.x;
    const dz = target.z - bot.z;
    const len = Math.max(0.01, dist);
    const throwDir: Vec3 = { x: dx / len, y: 0.14, z: dz / len };
    const dirLen = Math.hypot(throwDir.x, throwDir.y, throwDir.z);
    throwDir.x /= dirLen;
    throwDir.y /= dirLen;
    throwDir.z /= dirLen;

    const obstacleCheckDist = Math.min(
      dist - 0.5,
      GRENADE_OBSTACLE_CLEARANCE_METERS
    );
    const nearObstacle = raycastMap(
      botEye,
      throwDir,
      obstacleCheckDist,
      this.colliders
    );
    if (nearObstacle) return false;

    // Dost oyuncunun üzerine gereksiz bomba fırlatma
    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      if (!p.isAlive || p.id === bot.id || p.team !== bot.team) continue;
      const mateDist = Math.hypot(p.x - target.x, p.z - target.z);
      if (mateDist < GRENADE_FRIENDLY_CLEARANCE_METERS) {
        return false;
      }
    }

    return true;
  }

  private computeRetreatDirection(
    bot: BotPlayerView,
    threat: { x: number; z: number } | null
  ): NavPoint | null {
    if (!threat) return null;
    const dx = bot.x - threat.x;
    const dz = bot.z - threat.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return null;
    return { x: dx / len, z: dz / len };
  }

  private pickNextPatrolWaypoint(
    bot: BotPlayerView,
    brain: BotBrain
  ): PatrolWaypoint | null {
    const laneWaypoints = this.navGrid.getPatrolWaypointsByLane(
      brain.preferredLane
    );
    const allWaypoints = this.navGrid.getPatrolWaypoints();
    const pool =
      laneWaypoints.length > 0 && this.rng() < 0.72
        ? laneWaypoints
        : allWaypoints;

    if (pool.length === 0) return null;

    // Düşman yarısına ve mevcut konumdan yeterince uzağa yönelme eğilimi
    const enemyHalfSign = bot.team === 'red' ? 1 : -1;
    const minDist = this.mapDef.bounds.maxZ > 35 ? 10.0 : 4.5;
    const forwardThreshold = -(this.mapDef.bounds.maxZ * 0.25);
    const candidates: PatrolWaypoint[] = [];
    for (let i = 0; i < pool.length; i += 1) {
      const wp = pool[i];
      if (wp.id === brain.lastWaypointId) continue;
      const dist = Math.hypot(wp.x - bot.x, wp.z - bot.z);
      if (dist < minDist) continue;
      candidates.push(wp);
    }

    const activePool = candidates.length > 0 ? candidates : pool;

    // %65 ihtimalle orta veya düşman tarafına doğru ileri devriye seç
    const forwardBias = activePool.filter(
      (wp) => wp.z * enemyHalfSign >= forwardThreshold
    );
    const finalPool =
      forwardBias.length > 0 && this.rng() < 0.65 ? forwardBias : activePool;

    const picked = finalPool[Math.floor(this.rng() * finalPool.length)];
    // Koridor değiştirme şansı
    if (this.rng() < 0.25) {
      brain.preferredLane =
        this.availableLanes[Math.floor(this.rng() * this.availableLanes.length)];
    }
    return picked ?? null;
  }

  private rollBurstSize(): number {
    const span = Math.max(
      1,
      this.config.burstMaxShots - this.config.burstMinShots + 1
    );
    return this.config.burstMinShots + Math.floor(this.rng() * span);
  }
}
