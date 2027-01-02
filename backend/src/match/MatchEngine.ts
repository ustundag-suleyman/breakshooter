import {
  AFK_HOST_TIMEOUT_SECONDS,
  CTF_CONFIG,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  DEFAULT_OPERATOR_ID,
  GAME_MODE_LABELS,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  MATCH_END_CONFIG,
  MAX_LAG_COMPENSATION_MS,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  PORT_HELI_INTRO_CONFIG,
  POSITION_HISTORY_MS,
  WEAPONS,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  classifyPlayerHitZone,
  computeCtfMvpScore,
  createThrownGrenadeState,
  evaluateHeliIntroPose,
  generatePelletDirections,
  getAimDirection,
  getFirearmConfig,
  getHeliDropSlots,
  getLockedWeaponForGameMode,
  getMapDefinition,
  getPlayerEyeHeight,
  getPlayerHeight,
  hasHeliIntro,
  isRestrictedGameMode,
  isSlotAllowedInGameMode,
  isValidEquipmentSlot,
  isValidWeaponId,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  sanitizePlayerInput,
  sanitizeShootPacket,
  stepGrenadePhysics,
  stepPlayerPhysics,
  type AABB,
  type AckResponse,
  type BotDifficulty,
  type CombatSourceId,
  type CtfFlagNetState,
  type CtfFlagStatus,
  type EquipmentSlot,
  type FirearmId,
  type GameMode,
  type GrenadeNetState,
  type HitZone,
  type MapCollider,
  type MapDefinition,
  type MapId,
  type MatchCtfEvent,
  type MatchDamageTakenEvent,
  type MatchEndCondition,
  type MatchEndedEvent,
  type MatchFormat,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchHitConfirmEvent,
  type MatchKillFeedEvent,
  type MatchMeleeEvent,
  type MatchMode,
  type MatchMvpInfo,
  type MatchOvertimeEvent,
  type MatchShotEvent,
  type MatchSnapshot,
  type OperatorId,
  type PlayerDeathInfo,
  type PlayerInputPacket,
  type PlayerMatchStat,
  type PlayerNetState,
  type PlayerShootPacket,
  type RoomStatus,
  type ShotHitInfo,
  type SlideKind,
  type SpawnPoint,
  type TeamId,
  type Vec3,
  type WeaponId,
} from '@breakshooter/shared';
import {
  BotController,
  type BotActionBridge,
  type BotCtfState,
} from '../bot/BotController.js';
import type { NavGrid } from '../bot/NavGrid.js';

export interface MatchPlayerInit {
  id: string;
  nickname: string;
  team: TeamId;
  weaponId: WeaponId;
  operatorId?: OperatorId;
  ping?: number;
  isBot?: boolean;
}

export interface MatchEngineHooks {
  onShot?: (event: MatchShotEvent) => void;
  onMelee?: (event: MatchMeleeEvent) => void;
  onGrenadeExplode?: (event: MatchGrenadeExplodeEvent) => void;
  onHeal?: (event: MatchHealEvent) => void;
  onHitConfirm?: (shooterId: string, event: MatchHitConfirmEvent) => void;
  onDamageTaken?: (victimId: string, event: MatchDamageTakenEvent) => void;
  onKillFeed?: (event: MatchKillFeedEvent) => void;
  onOvertime?: (event: MatchOvertimeEvent) => void;
  onCtfEvent?: (event: MatchCtfEvent) => void;
  onMatchEnded?: (event: MatchEndedEvent) => void;
}

export interface MatchEngineOptions {
  mapId?: MapId;
  matchMode?: MatchMode;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode?: GameMode;
  players: readonly MatchPlayerInit[];
  botDifficulty?: BotDifficulty;
  navGrid?: NavGrid;
  hooks?: MatchEngineHooks;
  nowMs?: number;
  colliders?: readonly MapCollider[];
  spawnPoints?: readonly SpawnPoint[];
  skipIntro?: boolean;
  rng?: () => number;
}

interface InternalPlayer {
  id: string;
  nickname: string;
  team: TeamId;
  operatorId: OperatorId;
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
  deployRemainingMs: number;
  isCrouching: boolean;
  isGrounded: boolean;
  weaponId: WeaponId;
  pendingWeaponId: WeaponId;
  activeSlot: EquipmentSlot;
  grenades: number;
  healCharges: number;
  isHealing: boolean;
  healRemainingMs: number;
  healRechargeRemainingMs: number;
  ammo: number;
  reserveAmmo: number;
  pistolAmmo: number;
  pistolReserveAmmo: number;
  isAds: boolean;
  isReloading: boolean;
  reloadRemainingMs: number;
  stamina: number;
  sprintExhausted: boolean;
  staminaRegenDelayRemaining: number;
  isSprinting: boolean;
  isSliding: boolean;
  slideKind: SlideKind;
  slideRemainingSec: number;
  slideCooldownRemaining: number;
  slideDirX: number;
  slideDirZ: number;
  sprintSuppressRemaining: number;
  nextShotAllowedAtMs: number;
  nextMeleeAllowedAtMs: number;
  actionLockUntilMs: number;
  spawnProtected: boolean;
  spawnProtectionRemainingMs: number;
  respawnRemainingMs: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  flagCaptures: number;
  flagReturns: number;
  carryingFlag: TeamId | null;
  ping: number;
  lastProcessedSeq: number;
  lastDeath: PlayerDeathInfo | null;
  introSlotIndex?: number;
  lastSpawnId?: string;
  inputQueue: PlayerInputPacket[];
  inputTimeBudgetSec: number;
}

interface InternalCtfFlag {
  team: TeamId;
  status: CtfFlagStatus;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  carrierId: string | null;
  carrierName: string | null;
  dropReturnRemainingMs: number;
  carrierPingX?: number;
  carrierPingY?: number;
  carrierPingZ?: number;
  carrierPingAtMs?: number;
  nextPingAtMs: number;
}

interface InternalGrenade {
  id: string;
  ownerId: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseRemainingMs: number;
}

interface PlayerPoseRecord {
  x: number;
  y: number;
  z: number;
  isCrouching: boolean;
  isSliding: boolean;
  isAlive: boolean;
}

interface PositionHistoryFrame {
  timestampMs: number;
  poses: Map<string, PlayerPoseRecord>;
}

const MAX_INPUT_QUEUE = 12;
const MAX_INPUT_BUDGET_SEC = 0.12;
const HISTORY_RETENTION_MS = POSITION_HISTORY_MS + 60;
const CLOCK_SKEW_FALLBACK_MS = 5_000;
const HIT_ZONE_PRIORITY: Readonly<Record<HitZone, number>> = {
  lower: 1,
  upper: 2,
  head: 3,
};

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export class MatchEngine {
  private readonly mapId: MapId;
  private readonly mapDef: MapDefinition;
  private readonly matchMode: MatchMode;
  private readonly format: MatchFormat;
  private readonly endCondition: MatchEndCondition;
  private readonly gameMode: GameMode;
  private readonly targetKills: number | null;
  private readonly targetFlags: number | null;
  private readonly introTotalMs: number;
  private readonly colliders: readonly MapCollider[];
  private readonly spawnPoints: readonly SpawnPoint[];
  private readonly hooks: MatchEngineHooks;
  private readonly rng: () => number;
  private readonly botController: BotController;
  private readonly botActionBridge: BotActionBridge;
  private readonly players = new Map<string, InternalPlayer>();
  private readonly playerViewsBuffer: InternalPlayer[] = [];
  private readonly grenades: InternalGrenade[] = [];
  private readonly history: PositionHistoryFrame[] = [];
  private readonly ctfFlags: Record<TeamId, InternalCtfFlag> | null;

  private botCount = 0;
  private status: RoomStatus = 'playing';
  private scoreRed = 0;
  private scoreBlue = 0;
  private remainingSeconds: number | null;
  private elapsedSeconds = 0;
  private introRemainingMs: number;
  private isOvertime = false;
  private currentTimeMs: number;
  private killFeedSeq = 0;
  private grenadeSeq = 0;
  private ctfEventSeq = 0;
  private spawnCounter: Record<TeamId, number> = { red: 0, blue: 0 };

  constructor(options: MatchEngineOptions) {
    this.mapId = options.mapId ?? DEFAULT_MAP_ID;
    this.mapDef = getMapDefinition(this.mapId);
    this.matchMode = options.matchMode ?? DEFAULT_MATCH_MODE;
    this.format = options.format;
    this.endCondition = options.endCondition;
    this.gameMode = options.gameMode ?? DEFAULT_GAME_MODE;
    const endCfg = MATCH_END_CONFIG[options.endCondition];
    this.targetKills =
      this.matchMode === 'team_deathmatch' ? endCfg.targetKills : null;
    this.targetFlags =
      this.matchMode === 'capture_the_flag'
        ? (endCfg.targetFlags ?? CTF_CONFIG.defaultTargetFlags)
        : null;
    const ctfDurationSeconds =
      this.targetFlags === 5
        ? MATCH_END_CONFIG.flags_5.durationSeconds
        : this.targetFlags === 3
          ? MATCH_END_CONFIG.flags_3.durationSeconds
          : CTF_CONFIG.matchTimeLimitSeconds;
    this.remainingSeconds =
      this.matchMode === 'capture_the_flag'
        ? ctfDurationSeconds
        : endCfg.durationSeconds;
    const enableHeliIntro =
      hasHeliIntro(this.mapId) && !options.skipIntro;
    this.introTotalMs = enableHeliIntro
      ? PORT_HELI_INTRO_CONFIG.durationMs
      : 0;
    this.introRemainingMs = this.introTotalMs;
    this.colliders = options.colliders ?? this.mapDef.colliders;
    this.spawnPoints = options.spawnPoints ?? this.mapDef.spawnPoints;
    this.hooks = options.hooks ?? {};
    this.rng = options.rng ?? (() => Math.random());
    this.currentTimeMs = options.nowMs ?? Date.now();
    if (this.matchMode === 'capture_the_flag') {
      const ctfObj = this.mapDef.futureObjectives?.ctf;
      const redBase = ctfObj?.flagRed ?? {
        x: 0,
        y: 0,
        z: this.mapDef.bounds.minZ + 3.0,
      };
      const blueBase = ctfObj?.flagBlue ?? {
        x: 0,
        y: 0,
        z: this.mapDef.bounds.maxZ - 3.0,
      };
      this.ctfFlags = {
        red: {
          team: 'red',
          status: 'at_base',
          baseX: redBase.x,
          baseY: redBase.y,
          baseZ: redBase.z,
          x: redBase.x,
          y: redBase.y,
          z: redBase.z,
          carrierId: null,
          carrierName: null,
          dropReturnRemainingMs: 0,
          nextPingAtMs: 0,
        },
        blue: {
          team: 'blue',
          status: 'at_base',
          baseX: blueBase.x,
          baseY: blueBase.y,
          baseZ: blueBase.z,
          x: blueBase.x,
          y: blueBase.y,
          z: blueBase.z,
          carrierId: null,
          carrierName: null,
          dropReturnRemainingMs: 0,
          nextPingAtMs: 0,
        },
      };
    } else {
      this.ctfFlags = null;
    }
    this.botController = new BotController({
      mapId: this.mapId,
      matchMode: this.matchMode,
      difficulty: options.botDifficulty ?? DEFAULT_BOT_DIFFICULTY,
      gameMode: this.gameMode,
      colliders: this.colliders,
      navGrid: options.navGrid,
      visionRangeMultiplier: this.mapDef.botVisionMultiplier,
      rng: this.rng,
    });
    this.botActionBridge = {
      isFinished: () => this.isFinished(),
      deploy: (botId) => {
        this.deploy(botId);
      },
      enqueueInput: (botId, input) => {
        this.enqueueInput(botId, input);
      },
      shoot: (botId, packet, nowMs) => this.handleShoot(botId, packet, nowMs),
      melee: (botId, packet, nowMs) => this.handleMelee(botId, packet, nowMs),
      reload: (botId, nowMs) => {
        this.handleReload(botId, nowMs);
      },
      switchSlot: (botId, slot, nowMs) =>
        this.switchSlot(botId, slot, nowMs).ok,
      throwGrenade: (botId, packet, nowMs) =>
        this.handleThrowGrenade(botId, packet, nowMs),
      heal: (botId, nowMs) => this.handleHeal(botId, nowMs).ok,
    };

    const teamIndex: Record<TeamId, number> = { red: 0, blue: 0 };
    const getInitialCtfPool = (team: TeamId): readonly SpawnPoint[] =>
      this.mapDef.ctfSpawnPoints?.[team] ??
      this.spawnPoints.filter((sp) => sp.team === team);
    const shuffledSlotIndices: Record<TeamId, number[]> =
      !enableHeliIntro && this.matchMode === 'capture_the_flag'
        ? {
            red: this.shuffleIndices(getInitialCtfPool('red').length),
            blue: this.shuffleIndices(getInitialCtfPool('blue').length),
          }
        : { red: [], blue: [] };

    for (const init of options.players) {
      if (enableHeliIntro) {
        const slots = getHeliDropSlots(this.mapId)[init.team];
        const slotIndex = teamIndex[init.team] % slots.length;
        teamIndex[init.team] += 1;
        const slot = slots[slotIndex];
        const initialPose = evaluateHeliIntroPose(
          init.team,
          slotIndex,
          0,
          this.mapId
        );

        const internal = this.createInternalPlayer(init, {
          id: slot.id,
          x: initialPose.player.x,
          y: initialPose.player.y,
          z: initialPose.player.z,
          yaw: slot.yaw,
        });
        internal.isGrounded = false;
        internal.introSlotIndex = slotIndex;
        internal.lastSpawnId = slot.id;
        this.players.set(init.id, internal);
        if (internal.isBot) {
          this.botCount += 1;
          this.botController.registerBot(
            internal.id,
            slot.yaw,
            slot.x,
            slot.z
          );
        }
        continue;
      }

      const spawnPool =
        this.matchMode === 'capture_the_flag'
          ? this.mapDef.ctfSpawnPoints?.[init.team] ??
            this.spawnPoints.filter((sp) => sp.team === init.team)
          : this.spawnPoints.filter((sp) => sp.team === init.team);
      const teamSpawns = spawnPool;
      let previewSpawn: SpawnPoint;
      if (teamSpawns.length > 0) {
        const orderIdx = teamIndex[init.team] % teamSpawns.length;
        const spawnIdx =
          this.matchMode === 'capture_the_flag' &&
          shuffledSlotIndices[init.team].length === teamSpawns.length
            ? shuffledSlotIndices[init.team][orderIdx]
            : orderIdx;
        previewSpawn = teamSpawns[spawnIdx];
      } else {
        previewSpawn = this.pickSpawnPoint(init.team, init.id);
      }
      teamIndex[init.team] += 1;

      const internal = this.createInternalPlayer(init, previewSpawn);
      this.players.set(init.id, internal);
      if (internal.isBot) {
        this.botCount += 1;
        this.botController.registerBot(
          internal.id,
          previewSpawn.yaw,
          previewSpawn.x,
          previewSpawn.z
        );
      }
    }

    this.recordHistoryFrame(this.currentTimeMs);
  }

  public isIntroActive(): boolean {
    return this.introRemainingMs > 0;
  }

  public getMapId(): MapId {
    return this.mapId;
  }

  public getBotController(): BotController {
    return this.botController;
  }

  public getGameMode(): GameMode {
    return this.gameMode;
  }

  public getMatchMode(): MatchMode {
    return this.matchMode;
  }

  private createInternalPlayer(
    init: MatchPlayerInit,
    previewSpawn: { id?: string; x: number; y: number; z: number; yaw: number }
  ): InternalPlayer {
    const lockedWeapon = getLockedWeaponForGameMode(this.gameMode);
    const isRestricted = isRestrictedGameMode(this.gameMode);
    const effectiveWeaponId: WeaponId = lockedWeapon ?? init.weaponId;
    const weapon = WEAPONS[effectiveWeaponId];
    return {
      id: init.id,
      nickname: init.nickname,
      team: init.team,
      operatorId: init.operatorId ?? DEFAULT_OPERATOR_ID,
      isBot: Boolean(init.isBot),
      x: previewSpawn.x,
      y: previewSpawn.y,
      z: previewSpawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: previewSpawn.yaw,
      pitch: 0,
      hp: PLAYER_PHYSICS.maxHp,
      isAlive: true,
      awaitingDeploy: false,
      deployRemainingMs: 0,
      isCrouching: false,
      isGrounded: true,
      weaponId: effectiveWeaponId,
      pendingWeaponId: effectiveWeaponId,
      activeSlot: 'primary',
      grenades: isRestricted ? 0 : GRENADE_CONFIG.maxCarry,
      healCharges: HEAL_INJECTOR_CONFIG.maxCarry,
      isHealing: false,
      healRemainingMs: 0,
      healRechargeRemainingMs: 0,
      ammo: weapon.magazineSize,
      reserveAmmo: weapon.reserveAmmo,
      pistolAmmo: isRestricted ? 0 : PISTOL_CONFIG.magazineSize,
      pistolReserveAmmo: isRestricted ? 0 : PISTOL_CONFIG.reserveAmmo,
      isAds: false,
      isReloading: false,
      reloadRemainingMs: 0,
      stamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: false,
      staminaRegenDelayRemaining: 0,
      isSprinting: false,
      isSliding: false,
      slideKind: 'none',
      slideRemainingSec: 0,
      slideCooldownRemaining: 0,
      slideDirX: 0,
      slideDirZ: 0,
      sprintSuppressRemaining: 0,
      nextShotAllowedAtMs: 0,
      nextMeleeAllowedAtMs: 0,
      actionLockUntilMs: 0,
      spawnProtected: true,
      spawnProtectionRemainingMs: PLAYER_PHYSICS.spawnProtectionSeconds * 1000,
      respawnRemainingMs: 0,
      kills: 0,
      deaths: 0,
      damageDealt: 0,
      flagCaptures: 0,
      flagReturns: 0,
      carryingFlag: null,
      ping: init.isBot ? 0 : (init.ping ?? 0),
      lastProcessedSeq: 0,
      lastDeath: null,
      lastSpawnId: previewSpawn.id,
      inputQueue: [],
      inputTimeBudgetSec: 0.05,
    };
  }

  /**
   * Aktif maç sırasında yeni oyuncuyu (gerçek oyuncu veya bot) takıma ekler.
   * Oyuncu seçili silahıyla doğrudan canlı doğar (3 sn doğuş koruması + tam can/ekipman).
   */
  public addPlayer(init: MatchPlayerInit): boolean {
    if (this.status === 'finished') return false;
    if (this.players.has(init.id)) return false;

    if (this.isIntroActive()) {
      const slotIndex = this.pickFreeIntroSlotIndex(init.team);
      const slots = getHeliDropSlots(this.mapId)[init.team];
      const safeSlotIndex =
        ((Math.trunc(slotIndex) % slots.length) + slots.length) % slots.length;
      const slot = slots[safeSlotIndex];
      const introElapsedSec =
        (this.introTotalMs - this.introRemainingMs) / 1000;
      const pose = evaluateHeliIntroPose(
        init.team,
        slotIndex,
        introElapsedSec,
        this.mapId
      );
      const internal = this.createInternalPlayer(init, {
        id: slot.id,
        x: pose.player.x,
        y: pose.player.y,
        z: pose.player.z,
        yaw: slot.yaw,
      });
      internal.introSlotIndex = slotIndex;
      internal.lastSpawnId = slot.id;
      internal.isGrounded =
        pose.player.phase === 'touchdown' ||
        pose.player.phase === 'done' ||
        pose.player.y <= 1e-4;
      this.players.set(init.id, internal);
      if (internal.isBot) {
        this.botCount += 1;
        this.botController.registerBot(
          internal.id,
          slot.yaw,
          slot.x,
          slot.z
        );
      }

      this.recordHistoryFrame(this.currentTimeMs);
      return true;
    }

    const previewSpawn = this.pickSpawnPoint(init.team, init.id);
    const internal = this.createInternalPlayer(init, previewSpawn);
    this.players.set(init.id, internal);
    if (internal.isBot) {
      this.botCount += 1;
      this.botController.registerBot(
        internal.id,
        previewSpawn.yaw,
        previewSpawn.x,
        previewSpawn.z
      );
    }

    this.recordHistoryFrame(this.currentTimeMs);
    return true;
  }

  /**
   * Aktif maç sırasında bir oyuncuyu (tipik olarak bot) atomik şekilde yeni oyuncuyla değiştirir.
   * Takım skoru geri alınmaz ve arada takım boşalmış sayılıp maç bitirilmez.
   */
  public replacePlayer(
    removePlayerId: string,
    replacement: MatchPlayerInit
  ): boolean {
    if (this.status === 'finished') return false;
    const existing = this.players.get(removePlayerId);
    if (!existing) return false;
    if (replacement.id !== removePlayerId && this.players.has(replacement.id)) {
      return false;
    }

    this.dropCarriedFlag(existing, this.currentTimeMs);
    this.players.delete(removePlayerId);
    if (existing.isBot) {
      this.botCount = Math.max(0, this.botCount - 1);
      this.botController.unregisterBot(removePlayerId);
    }
    for (let i = this.grenades.length - 1; i >= 0; i -= 1) {
      if (this.grenades[i].ownerId === removePlayerId) {
        this.grenades.splice(i, 1);
      }
    }

    if (this.isIntroActive()) {
      const slotIndex =
        existing.team === replacement.team &&
        existing.introSlotIndex !== undefined
          ? existing.introSlotIndex
          : this.pickFreeIntroSlotIndex(replacement.team);
      const slots = getHeliDropSlots(this.mapId)[replacement.team];
      const safeSlotIndex =
        ((Math.trunc(slotIndex) % slots.length) + slots.length) % slots.length;
      const slot = slots[safeSlotIndex];
      const introElapsedSec =
        (this.introTotalMs - this.introRemainingMs) / 1000;
      const pose = evaluateHeliIntroPose(
        replacement.team,
        slotIndex,
        introElapsedSec,
        this.mapId
      );
      const internal = this.createInternalPlayer(replacement, {
        id: slot.id,
        x: pose.player.x,
        y: pose.player.y,
        z: pose.player.z,
        yaw: slot.yaw,
      });
      internal.introSlotIndex = slotIndex;
      internal.lastSpawnId = slot.id;
      internal.isGrounded =
        pose.player.phase === 'touchdown' ||
        pose.player.phase === 'done' ||
        pose.player.y <= 1e-4;
      this.players.set(replacement.id, internal);
      if (internal.isBot) {
        this.botCount += 1;
        this.botController.registerBot(
          internal.id,
          slot.yaw,
          slot.x,
          slot.z
        );
      }

      this.recordHistoryFrame(this.currentTimeMs);
      return true;
    }

    const previewSpawn = this.pickSpawnPoint(replacement.team, replacement.id);
    const internal = this.createInternalPlayer(replacement, previewSpawn);
    this.players.set(replacement.id, internal);
    if (internal.isBot) {
      this.botCount += 1;
      this.botController.registerBot(
        internal.id,
        previewSpawn.yaw,
        previewSpawn.x,
        previewSpawn.z
      );
    }

    this.recordHistoryFrame(this.currentTimeMs);
    return true;
  }

  public getStatus(): RoomStatus {
    return this.status;
  }

  public isFinished(): boolean {
    return this.status === 'finished';
  }

  public getScores(): { red: number; blue: number } {
    return { red: this.scoreRed, blue: this.scoreBlue };
  }

  public updatePlayerPing(playerId: string, ping: number): void {
    const player = this.players.get(playerId);
    if (!player) return;
    player.ping = Math.max(0, Math.min(999, Math.round(ping)));
  }

  public setPlayerOperator(playerId: string, operatorId: OperatorId): boolean {
    const player = this.players.get(playerId);
    if (!player) return false;
    player.operatorId = operatorId;
    return true;
  }

  /**
   * Yalnızca oyuncu doğmadan önce (awaitingDeploy) veya ölüyken (isAlive === false) silah seçer.
   * Canlıyken (isAlive === true) kesinlikle reddedilir.
   */
  public selectWeapon(
    playerId: string,
    weaponId: WeaponId
  ): AckResponse<{ weaponId: WeaponId }> {
    const player = this.players.get(playerId);
    if (!player) {
      return {
        ok: false,
        error: { code: 'PLAYER_NOT_FOUND', message: 'Oyuncu maçta bulunamadı.' },
      };
    }

    if (!isValidWeaponId(weaponId)) {
      return {
        ok: false,
        error: { code: 'INVALID_WEAPON', message: 'Geçersiz silah seçimi.' },
      };
    }

    const lockedWeapon = getLockedWeaponForGameMode(this.gameMode);
    if (lockedWeapon && weaponId !== lockedWeapon) {
      return {
        ok: false,
        error: {
          code: 'INVALID_WEAPON',
          message: `${GAME_MODE_LABELS[this.gameMode]} sırasında yalnızca ${WEAPONS[lockedWeapon].name} seçilebilir.`,
        },
      };
    }

    if (player.isAlive) {
      return {
        ok: false,
        error: {
          code: 'CANNOT_CHANGE_WEAPON_ALIVE',
          message: 'Canlıyken silah değiştirilemez.',
        },
      };
    }

    player.pendingWeaponId = weaponId;
    if (player.awaitingDeploy) {
      player.weaponId = weaponId;
      player.ammo = WEAPONS[weaponId].magazineSize;
      player.reserveAmmo = WEAPONS[weaponId].reserveAmmo;
    }

    return { ok: true, data: { weaponId } };
  }

  /**
   * Geriye dönük uyumluluk için korunur: awaitingDeploy aktifse anında doğuş tetikler,
   * oyuncu zaten canlı doğmuşsa mevcut durumu bozmadan güvenli yanıt döner.
   * Ölüm geri sayımı sırasında (!isAlive && !awaitingDeploy) kullanılamaz.
   */
  public deploy(
    playerId: string,
    weaponId?: WeaponId
  ): AckResponse<{ ok: true }> {
    if (this.status === 'finished') {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Maç sona erdi.' },
      };
    }

    const player = this.players.get(playerId);
    if (!player) {
      return {
        ok: false,
        error: { code: 'PLAYER_NOT_FOUND', message: 'Oyuncu maçta bulunamadı.' },
      };
    }

    if (!player.awaitingDeploy && !player.isAlive) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Anında doğuş yalnızca maç başlangıcında kullanılabilir.',
        },
      };
    }

    if (weaponId !== undefined) {
      if (!isValidWeaponId(weaponId)) {
        return {
          ok: false,
          error: { code: 'INVALID_WEAPON', message: 'Geçersiz silah seçimi.' },
        };
      }
      const lockedWeapon = getLockedWeaponForGameMode(this.gameMode);
      if (lockedWeapon && weaponId !== lockedWeapon) {
        return {
          ok: false,
          error: {
            code: 'INVALID_WEAPON',
            message: `${GAME_MODE_LABELS[this.gameMode]} sırasında yalnızca ${WEAPONS[lockedWeapon].name} kullanılabilir.`,
          },
        };
      }
    }

    if (player.isAlive && !player.awaitingDeploy) {
      if (weaponId !== undefined && weaponId !== player.weaponId) {
        return {
          ok: false,
          error: {
            code: 'CANNOT_CHANGE_WEAPON_ALIVE',
            message: 'Canlıyken silah değiştirilemez.',
          },
        };
      }
      return { ok: true, data: { ok: true } };
    }

    if (weaponId !== undefined) {
      player.pendingWeaponId = weaponId;
    }

    this.spawnPlayer(player);
    this.recordHistoryFrame(this.currentTimeMs);
    return { ok: true, data: { ok: true } };
  }

  public enqueueInput(playerId: string, rawInput: unknown): boolean {
    if (this.status === 'finished') return false;
    const player = this.players.get(playerId);
    if (!player || !player.isAlive) return false;

    const sanitized = sanitizePlayerInput(rawInput);
    if (!sanitized) return false;

    if (sanitized.seq <= player.lastProcessedSeq) {
      return false;
    }

    if (player.inputQueue.length >= MAX_INPUT_QUEUE) {
      player.inputQueue.shift();
    }
    player.inputQueue.push(sanitized);
    return true;
  }

  public switchSlot(
    playerId: string,
    slot: EquipmentSlot,
    nowMs = this.currentTimeMs
  ): AckResponse<{ slot: EquipmentSlot }> {
    if (this.status === 'finished') {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Maç sona erdi.' },
      };
    }

    const player = this.players.get(playerId);
    if (!player) {
      return {
        ok: false,
        error: { code: 'PLAYER_NOT_FOUND', message: 'Oyuncu maçta bulunamadı.' },
      };
    }

    if (this.isIntroActive()) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Helikopter inişi tamamlanmadan aksiyon alınamaz.',
        },
      };
    }

    if (!player.isAlive) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Ölüyken ekipman değiştirilemez.' },
      };
    }

    if (player.isHealing || nowMs < player.actionLockUntilMs) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'İşlem tamamlanmadan ekipman değiştirilemez.',
        },
      };
    }

    if (!isValidEquipmentSlot(slot)) {
      return {
        ok: false,
        error: { code: 'INVALID_SLOT', message: 'Geçersiz ekipman slotu.' },
      };
    }

    if (!isSlotAllowedInGameMode(this.gameMode, slot)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_SLOT',
          message: `${GAME_MODE_LABELS[this.gameMode]} sırasında tabanca ve el bombası kapalıdır.`,
        },
      };
    }

    if (slot === 'grenade' && player.grenades <= 0) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'El bombası kalmadı.' },
      };
    }

    if (player.activeSlot !== slot) {
      player.activeSlot = slot;
      if (player.isReloading) {
        player.isReloading = false;
        player.reloadRemainingMs = 0;
      }
      if (!this.canPlayerAds(player)) {
        player.isAds = false;
      }
    }

    return { ok: true, data: { slot: player.activeSlot } };
  }

  public handleReload(
    playerId: string,
    nowMs = this.currentTimeMs
  ): AckResponse<{ ok: true }> {
    if (this.status === 'finished') {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Maç sona erdi.' },
      };
    }

    const player = this.players.get(playerId);
    if (!player) {
      return {
        ok: false,
        error: { code: 'PLAYER_NOT_FOUND', message: 'Oyuncu maçta bulunamadı.' },
      };
    }

    if (this.isIntroActive()) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Helikopter inişi tamamlanmadan aksiyon alınamaz.',
        },
      };
    }

    if (!player.isAlive) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Ölüyken şarjör doldurulamaz.' },
      };
    }

    if (player.activeSlot !== 'primary' && player.activeSlot !== 'pistol') {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Şarjör yalnızca ateşli silah seçiliyken doldurulabilir.',
        },
      };
    }

    if (player.isHealing || nowMs < player.actionLockUntilMs) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: player.isHealing
            ? 'Can iğnesi uygulanırken şarjör doldurulamaz.'
            : 'Fırlatma işlemi tamamlanmadan şarjör doldurulamaz.',
        },
      };
    }

    const isPistol = player.activeSlot === 'pistol';
    const firearm = isPistol ? PISTOL_CONFIG : WEAPONS[player.weaponId];
    const currentAmmo = isPistol ? player.pistolAmmo : player.ammo;
    const currentReserve = isPistol ? player.pistolReserveAmmo : player.reserveAmmo;

    if (player.isReloading || currentAmmo >= firearm.magazineSize) {
      return { ok: true, data: { ok: true } };
    }

    if (currentReserve <= 0) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Yedek mermi kalmadı.' },
      };
    }

    player.isReloading = true;
    player.reloadRemainingMs = firearm.reloadSeconds * 1000;
    player.isAds = false;
    return { ok: true, data: { ok: true } };
  }

  /**
   * Gecikme telafili (200 ms geçmiş tamponlu) hitscan ateş işleyici (ana silah ve Tisaş M1911 tabanca).
   */
  public handleShoot(
    playerId: string,
    rawPacket: unknown,
    nowMs = this.currentTimeMs
  ): boolean {
    if (this.status !== 'playing' && this.status !== 'overtime') {
      return false;
    }

    if (this.isIntroActive()) {
      return false;
    }

    const packet = sanitizeShootPacket(rawPacket);
    if (!packet) return false;

    const shooter = this.players.get(playerId);
    if (!shooter || !shooter.isAlive) {
      return false;
    }

    if (shooter.activeSlot !== 'primary' && shooter.activeSlot !== 'pistol') {
      return false;
    }

    if (!isSlotAllowedInGameMode(this.gameMode, shooter.activeSlot)) {
      return false;
    }

    if (shooter.isHealing || nowMs < shooter.actionLockUntilMs) {
      return false;
    }

    const isPistol = shooter.activeSlot === 'pistol';
    const firearmId: FirearmId = isPistol ? 'pistol' : shooter.weaponId;
    const firearm = getFirearmConfig(firearmId);
    if (shooter.isReloading) {
      return false;
    }

    if (nowMs < shooter.nextShotAllowedAtMs) {
      return false;
    }

    const currentAmmo = isPistol ? shooter.pistolAmmo : shooter.ammo;
    const currentReserve = isPistol ? shooter.pistolReserveAmmo : shooter.reserveAmmo;
    if (currentAmmo <= 0) {
      if (currentReserve > 0) {
        shooter.isReloading = true;
        shooter.reloadRemainingMs = firearm.reloadSeconds * 1000;
        shooter.isAds = false;
      }
      return false;
    }

    // Atış onaylandı: nişan açısını güncelle, mermiyi düş, ateşli silahlar arası ortak atış hızı kilidini kur
    shooter.yaw = packet.yaw;
    shooter.pitch = packet.pitch;
    shooter.isSprinting = false;
    shooter.sprintSuppressRemaining = PLAYER_PHYSICS.fireSprintSuppressSec;
    if (isPistol) {
      shooter.pistolAmmo -= 1;
    } else {
      shooter.ammo -= 1;
    }
    shooter.nextShotAllowedAtMs = nowMs + 1000 / firearm.fireRatePerSec - 1;

    // İlk ateşle birlikte 3 sn doğuş koruması anında biter
    if (shooter.spawnProtected) {
      shooter.spawnProtected = false;
      shooter.spawnProtectionRemainingMs = 0;
    }

    // Atış anındaki sunucu otoriter dürbün (ADS) durumunu otomatik şarjör değişiminden önce yakala
    const effectiveShotAds =
      shooter.isAds &&
      !shooter.isReloading &&
      !shooter.isHealing &&
      shooter.activeSlot === 'primary';

    // Şarjör boşaldıysa ve yedek mermi varsa otomatik şarjör doldurma başlat
    const remainingAmmo = isPistol ? shooter.pistolAmmo : shooter.ammo;
    if (remainingAmmo === 0 && currentReserve > 0) {
      shooter.isReloading = true;
      shooter.reloadRemainingMs = firearm.reloadSeconds * 1000;
      shooter.isAds = false;
    }

    const origin: Vec3 = {
      x: shooter.x,
      y: shooter.y + getPlayerEyeHeight(shooter.isCrouching, shooter.isSliding),
      z: shooter.z,
    };

    const baseDir = getAimDirection(packet.yaw, packet.pitch);
    const shooterHorizontalSpeed = Math.hypot(shooter.vx, shooter.vz);
    const pelletDirs = generatePelletDirections(
      baseDir,
      firearm,
      shooter.isCrouching,
      shooter.isGrounded,
      this.rng,
      shooterHorizontalSpeed,
      effectiveShotAds,
      shooter.isSliding
    );

    const rewoundPoses = this.getRewoundPoses(packet.clientTimeMs, nowMs, shooter.ping);
    const hits: ShotHitInfo[] = [];
    const damageByVictim = new Map<
      string,
      { totalDamage: number; hitZone?: HitZone; isHeadshot: boolean }
    >();

    for (let p = 0; p < pelletDirs.length; p += 1) {
      const dir = pelletDirs[p];
      const wallHit = raycastMap(origin, dir, firearm.maxRangeMeters, this.colliders);
      const maxTargetDist = wallHit ? wallHit.distance : firearm.maxRangeMeters;

      let closestVictimId: string | null = null;
      let closestVictimPose: PlayerPoseRecord | null = null;
      let closestDist = maxTargetDist;
      let closestPoint: Vec3 = wallHit
        ? wallHit.point
        : {
            x: origin.x + dir.x * firearm.maxRangeMeters,
            y: origin.y + dir.y * firearm.maxRangeMeters,
            z: origin.z + dir.z * firearm.maxRangeMeters,
          };

      for (const candidate of this.players.values()) {
        if (candidate.id === shooter.id) continue;
        // Dost ateşi KESİNLİKLE kapalı
        if (candidate.team === shooter.team) continue;
        if (!candidate.isAlive) continue;

        const pose = rewoundPoses.get(candidate.id) ?? {
          x: candidate.x,
          y: candidate.y,
          z: candidate.z,
          isCrouching: candidate.isCrouching,
          isSliding: candidate.isSliding,
          isAlive: candidate.isAlive,
        };
        if (!pose.isAlive) continue;

        // Duvar arkası maxTargetDist ile engelli; bölgesel ayrım isabet yüksekliğinden hesaplanır
        const hit = raycastPlayerBox(
          origin,
          dir,
          closestDist,
          { x: pose.x, y: pose.y, z: pose.z },
          pose.isCrouching,
          pose.isSliding
        );

        if (hit && hit.distance < closestDist) {
          closestDist = hit.distance;
          closestPoint = hit.point;
          closestVictimId = candidate.id;
          closestVictimPose = pose;
        }
      }

      if (closestVictimId && closestVictimPose) {
        const hitZone = classifyPlayerHitZone(
          closestPoint.y,
          closestVictimPose.y,
          closestVictimPose.isCrouching,
          closestVictimPose.isSliding
        );

        hits.push({
          endPoint: {
            x: round3(closestPoint.x),
            y: round3(closestPoint.y),
            z: round3(closestPoint.z),
          },
          hitPlayerId: closestVictimId,
          hitWall: false,
          hitZone,
        });

        const dmg = calculateWeaponDamage(firearm, closestDist, hitZone);
        const prev = damageByVictim.get(closestVictimId);
        if (!prev) {
          damageByVictim.set(closestVictimId, {
            totalDamage: dmg,
            hitZone,
            isHeadshot: hitZone === 'head',
          });
        } else {
          prev.totalDamage += dmg;
          if (
            !prev.hitZone ||
            HIT_ZONE_PRIORITY[hitZone] > HIT_ZONE_PRIORITY[prev.hitZone]
          ) {
            prev.hitZone = hitZone;
          }
          if (hitZone === 'head') {
            prev.isHeadshot = true;
          }
        }
      } else {
        hits.push({
          endPoint: {
            x: round3(closestPoint.x),
            y: round3(closestPoint.y),
            z: round3(closestPoint.z),
          },
          hitWall: Boolean(wallHit),
        });
      }
    }

    this.hooks.onShot?.({
      shooterId: shooter.id,
      weaponId: firearmId,
      origin: {
        x: round3(origin.x),
        y: round3(origin.y),
        z: round3(origin.z),
      },
      hits,
    });

    if (this.botCount > 0) {
      this.botController.notifyShot(
        shooter.id,
        shooter.team,
        origin,
        this.players.values(),
        nowMs
      );
    }

    for (const [victimId, hitSummary] of damageByVictim.entries()) {
      if (this.isFinished()) break;

      const victim = this.players.get(victimId);
      if (!victim || !victim.isAlive) continue;

      this.applyDamage(
        shooter,
        victim,
        hitSummary.totalDamage,
        firearmId,
        shooter.x,
        shooter.z,
        nowMs,
        hitSummary.hitZone,
        hitSummary.isHeadshot
      );
    }

    return true;
  }

  /**
   * Taktik Bıçak yakın dövüş saldırısı (50 hasar, 2.3 m menzil, 22° tarama konisi, 625 ms cooldown, duvar engeli).
   */
  public handleMelee(
    playerId: string,
    rawPacket: unknown,
    nowMs = this.currentTimeMs
  ): boolean {
    if (this.status !== 'playing' && this.status !== 'overtime') {
      return false;
    }

    if (this.isIntroActive()) {
      return false;
    }

    const packet = sanitizeShootPacket(rawPacket);
    if (!packet) return false;

    const attacker = this.players.get(playerId);
    if (!attacker || !attacker.isAlive) {
      return false;
    }

    if (attacker.activeSlot !== 'knife') {
      return false;
    }

    if (
      attacker.isHealing ||
      nowMs < attacker.actionLockUntilMs ||
      nowMs < attacker.nextMeleeAllowedAtMs
    ) {
      return false;
    }

    attacker.yaw = packet.yaw;
    attacker.pitch = packet.pitch;
    attacker.isSprinting = false;
    attacker.sprintSuppressRemaining = PLAYER_PHYSICS.fireSprintSuppressSec;
    attacker.nextMeleeAllowedAtMs = nowMs + KNIFE_CONFIG.cooldownMs;

    if (attacker.spawnProtected) {
      attacker.spawnProtected = false;
      attacker.spawnProtectionRemainingMs = 0;
    }

    const origin: Vec3 = {
      x: attacker.x,
      y: attacker.y + getPlayerEyeHeight(attacker.isCrouching, attacker.isSliding),
      z: attacker.z,
    };
    const aimDir = getAimDirection(packet.yaw, packet.pitch);
    const cosCone = Math.cos(KNIFE_CONFIG.coneHalfAngleRad);
    const rewoundPoses = this.getRewoundPoses(
      packet.clientTimeMs,
      nowMs,
      attacker.ping
    );

    let bestVictim: InternalPlayer | null = null;
    let bestDist = Infinity;

    for (const candidate of this.players.values()) {
      if (candidate.id === attacker.id) continue;
      if (candidate.team === attacker.team) continue;
      if (!candidate.isAlive) continue;

      const pose = rewoundPoses.get(candidate.id) ?? {
        x: candidate.x,
        y: candidate.y,
        z: candidate.z,
        isCrouching: candidate.isCrouching,
        isSliding: candidate.isSliding,
        isAlive: candidate.isAlive,
      };
      if (!pose.isAlive) continue;

      const targetHeight = getPlayerHeight(pose.isCrouching, pose.isSliding);
      const targetY = Math.max(
        pose.y + 0.1,
        Math.min(pose.y + targetHeight, origin.y)
      );
      const dx = pose.x - origin.x;
      const dy = targetY - origin.y;
      const dz = pose.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);

      if (dist > KNIFE_CONFIG.rangeMeters || dist >= bestDist) {
        continue;
      }

      if (dist >= 1e-4) {
        const dir: Vec3 = { x: dx / dist, y: dy / dist, z: dz / dist };
        const dot = dir.x * aimDir.x + dir.y * aimDir.y + dir.z * aimDir.z;
        if (dot < cosCone) {
          continue;
        }

        const wallHit = raycastMap(origin, dir, dist, this.colliders);
        if (wallHit) {
          continue;
        }
      }

      bestDist = dist;
      bestVictim = candidate;
    }

    const effectiveHitId =
      bestVictim && !bestVictim.spawnProtected ? bestVictim.id : undefined;

    this.hooks.onMelee?.({
      attackerId: attacker.id,
      team: attacker.team,
      origin: {
        x: round3(origin.x),
        y: round3(origin.y),
        z: round3(origin.z),
      },
      yaw: round3(packet.yaw),
      pitch: round3(packet.pitch),
      hitPlayerId: effectiveHitId,
    });

    if (bestVictim) {
      this.applyDamage(
        attacker,
        bestVictim,
        KNIFE_CONFIG.damage,
        'knife',
        attacker.x,
        attacker.z,
        nowMs
      );
    }

    return true;
  }

  /**
   * El bombası fırlatma: yaşam başına 1 adet (yeniden doğuşta yenilenir), aynı yaşamda 0 iken sessiz ret; güvenli fırlatma noktası, primary slota dönüş ve 250 ms kilit.
   */
  public handleThrowGrenade(
    playerId: string,
    rawPacket: unknown,
    nowMs = this.currentTimeMs
  ): boolean {
    if (this.status !== 'playing' && this.status !== 'overtime') {
      return false;
    }

    if (this.isIntroActive()) {
      return false;
    }

    if (!isSlotAllowedInGameMode(this.gameMode, 'grenade')) {
      return false;
    }

    const packet = sanitizeShootPacket(rawPacket);
    if (!packet) return false;

    const thrower = this.players.get(playerId);
    if (!thrower || !thrower.isAlive) {
      return false;
    }

    if (thrower.activeSlot !== 'grenade') {
      return false;
    }

    if (thrower.grenades <= 0) {
      return false;
    }

    if (thrower.isHealing || nowMs < thrower.actionLockUntilMs) {
      return false;
    }

    thrower.yaw = packet.yaw;
    thrower.pitch = packet.pitch;
    thrower.isSprinting = false;
    thrower.sprintSuppressRemaining = PLAYER_PHYSICS.fireSprintSuppressSec;
    thrower.grenades -= 1;
    thrower.activeSlot = 'primary';
    thrower.actionLockUntilMs = nowMs + GRENADE_CONFIG.throwAnimMs;
    thrower.isAds = false;
    if (thrower.isReloading) {
      thrower.isReloading = false;
      thrower.reloadRemainingMs = 0;
    }

    if (thrower.spawnProtected) {
      thrower.spawnProtected = false;
      thrower.spawnProtectionRemainingMs = 0;
    }

    const eyeOrigin: Vec3 = {
      x: thrower.x,
      y: thrower.y + getPlayerEyeHeight(thrower.isCrouching, thrower.isSliding),
      z: thrower.z,
    };
    const spawnState = createThrownGrenadeState(
      eyeOrigin,
      packet.yaw,
      packet.pitch,
      this.colliders
    );

    this.grenades.push({
      id: `grn_${++this.grenadeSeq}_${nowMs}`,
      ownerId: thrower.id,
      team: thrower.team,
      x: spawnState.x,
      y: spawnState.y,
      z: spawnState.z,
      vx: spawnState.vx,
      vy: spawnState.vy,
      vz: spawnState.vz,
      fuseRemainingMs: GRENADE_CONFIG.fuseSeconds * 1000,
    });

    return true;
  }

  /**
   * Can yenileme iğnesi (Q): Tam Dolum (100 HP), 600 ms aksiyon kilidi, 30 sn otomatik yenilenme (doğuşta hazır).
   */
  public handleHeal(
    playerId: string,
    nowMs = this.currentTimeMs
  ): AckResponse<{ ok: true }> {
    if (this.status !== 'playing' && this.status !== 'overtime') {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Maç sona erdi.' },
      };
    }

    const player = this.players.get(playerId);
    if (!player) {
      return {
        ok: false,
        error: { code: 'PLAYER_NOT_FOUND', message: 'Oyuncu maçta bulunamadı.' },
      };
    }

    if (this.isIntroActive()) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Helikopter inişi tamamlanmadan aksiyon alınamaz.',
        },
      };
    }

    if (!player.isAlive || player.awaitingDeploy) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Ölüyken can iğnesi kullanılamaz.' },
      };
    }

    if (player.isHealing || nowMs < player.actionLockUntilMs) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STATE',
          message: 'Başka bir işlem devam ederken can iğnesi kullanılamaz.',
        },
      };
    }

    if (player.healCharges <= 0) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Can iğnesi hakkın kalmadı.' },
      };
    }

    if (player.hp >= PLAYER_PHYSICS.maxHp) {
      return {
        ok: false,
        error: { code: 'INVALID_STATE', message: 'Canın zaten dolu.' },
      };
    }

    player.healCharges -= 1;
    player.isHealing = true;
    player.healRemainingMs = HEAL_INJECTOR_CONFIG.useDurationMs;
    player.actionLockUntilMs = nowMs + HEAL_INJECTOR_CONFIG.useDurationMs;
    if (player.isReloading) {
      player.isReloading = false;
      player.reloadRemainingMs = 0;
    }
    player.isAds = false;

    this.hooks.onHeal?.({
      playerId: player.id,
      team: player.team,
      phase: 'start',
    });

    return { ok: true, data: { ok: true } };
  }

  /**
   * 60 Hz sabit adımlı sunucu otoriteli simülasyon.
   */
  public step(dt: number, nowMs = this.currentTimeMs + Math.round(dt * 1000)): void {
    if (this.status === 'finished') return;

    this.currentTimeMs = nowMs;
    const dtMs = dt * 1000;

    if (this.isIntroActive()) {
      this.introRemainingMs = Math.max(0, this.introRemainingMs - dtMs);
      if (this.introRemainingMs < 1e-4) {
        this.introRemainingMs = 0;
      }

      if (this.introRemainingMs <= 0) {
        for (const player of this.players.values()) {
          while (player.inputQueue.length > 0) {
            const nextInput = player.inputQueue.shift()!;
            player.yaw = nextInput.yaw;
            player.pitch = nextInput.pitch;
            player.lastProcessedSeq = nextInput.seq;
          }
          const slots = getHeliDropSlots(this.mapId)[player.team];
          const rawSlotIndex = player.introSlotIndex ?? 0;
          const safeSlotIndex =
            ((Math.trunc(rawSlotIndex) % slots.length) + slots.length) %
            slots.length;
          const slot = slots[safeSlotIndex];
          player.x = slot.x;
          player.y = 0;
          player.z = slot.z;
          player.lastSpawnId = slot.id;
          player.vx = 0;
          player.vy = 0;
          player.vz = 0;
          player.isCrouching = false;
          player.isAds = false;
          player.isGrounded = true;
          player.healCharges = HEAL_INJECTOR_CONFIG.maxCarry;
          player.isHealing = false;
          player.healRemainingMs = 0;
          player.healRechargeRemainingMs = 0;
          player.stamina = PLAYER_PHYSICS.maxStamina;
          player.sprintExhausted = false;
          player.staminaRegenDelayRemaining = 0;
          player.isSprinting = false;
          player.isSliding = false;
          player.slideKind = 'none';
          player.slideRemainingSec = 0;
          player.slideCooldownRemaining = 0;
          player.slideDirX = 0;
          player.slideDirZ = 0;
          player.sprintSuppressRemaining = 0;
          player.spawnProtected = true;
          player.spawnProtectionRemainingMs =
            PLAYER_PHYSICS.spawnProtectionSeconds * 1000;
          player.inputQueue.length = 0;
          player.inputTimeBudgetSec = 0.05;
        }
        this.recordHistoryFrame(nowMs);
        return;
      }

      const introElapsedSec =
        (this.introTotalMs - this.introRemainingMs) / 1000;

      for (const player of this.players.values()) {
        while (player.inputQueue.length > 0) {
          const nextInput = player.inputQueue.shift()!;
          player.yaw = nextInput.yaw;
          player.pitch = nextInput.pitch;
          player.lastProcessedSeq = nextInput.seq;
        }
        const slotIndex = player.introSlotIndex ?? 0;
        const pose = evaluateHeliIntroPose(
          player.team,
          slotIndex,
          introElapsedSec,
          this.mapId
        );
        player.x = pose.player.x;
        player.y = pose.player.y;
        player.z = pose.player.z;
        player.vx = 0;
        player.vy = 0;
        player.vz = 0;
        player.isCrouching = false;
        player.isAds = false;
        player.isSprinting = false;
        player.isSliding = false;
        player.slideKind = 'none';
        player.slideRemainingSec = 0;
        player.slideCooldownRemaining = 0;
        player.slideDirX = 0;
        player.slideDirZ = 0;
        player.sprintSuppressRemaining = 0;
        player.isGrounded =
          pose.player.phase === 'touchdown' ||
          pose.player.phase === 'done' ||
          pose.player.y <= 1e-4;
      }

      this.recordHistoryFrame(nowMs);
      return;
    }

    this.elapsedSeconds += dt;

    if (this.botCount > 0) {
      this.playerViewsBuffer.length = 0;
      for (const p of this.players.values()) {
        this.playerViewsBuffer.push(p);
      }
      this.botController.update(
        dt,
        nowMs,
        this.playerViewsBuffer,
        this.botActionBridge,
        this.getBotCtfState()
      );
      if (this.isFinished()) return;
    }

    for (const player of this.players.values()) {
      if (player.awaitingDeploy) {
        player.deployRemainingMs = Math.max(0, player.deployRemainingMs - dtMs);
        if (player.deployRemainingMs <= 0) {
          this.spawnPlayer(player);
        }
        continue;
      }

      if (!player.isAlive) {
        player.respawnRemainingMs = Math.max(0, player.respawnRemainingMs - dtMs);
        if (player.respawnRemainingMs <= 0) {
          this.spawnPlayer(player);
        }
        continue;
      }

      // 3 sn doğuş koruması geri sayımı
      if (player.spawnProtected) {
        player.spawnProtectionRemainingMs = Math.max(
          0,
          player.spawnProtectionRemainingMs - dtMs
        );
        if (player.spawnProtectionRemainingMs <= 0) {
          player.spawnProtected = false;
        }
      }

      // Can yenileme iğnesi geri sayımı (600 ms sonunda canlıysa Tam Dolum 100 HP + 30 sn yenilenme sayacı)
      if (player.isHealing) {
        player.healRemainingMs = Math.max(0, player.healRemainingMs - dtMs);
        if (player.healRemainingMs <= 0) {
          player.isHealing = false;
          player.healRemainingMs = 0;
          player.actionLockUntilMs = 0;
          const prevHp = player.hp;
          player.hp = Math.min(
            PLAYER_PHYSICS.maxHp,
            player.hp + HEAL_INJECTOR_CONFIG.healAmount
          );
          const applied = player.hp - prevHp;
          if (player.healCharges < HEAL_INJECTOR_CONFIG.maxCarry) {
            player.healRechargeRemainingMs = HEAL_INJECTOR_CONFIG.rechargeCooldownMs;
          }
          this.hooks.onHeal?.({
            playerId: player.id,
            team: player.team,
            phase: 'complete',
            healAmount: applied,
            newHp: player.hp,
          });
        }
      } else if (
        player.healCharges < HEAL_INJECTOR_CONFIG.maxCarry &&
        player.healRechargeRemainingMs > 0
      ) {
        player.healRechargeRemainingMs = Math.max(
          0,
          player.healRechargeRemainingMs - dtMs
        );
        if (player.healRechargeRemainingMs <= 1e-4) {
          player.healRechargeRemainingMs = 0;
          player.healCharges = HEAL_INJECTOR_CONFIG.maxCarry;
        }
      }

      // Şarjör doldurma geri sayımı (sonlu yedek mermi: ana silah veya tabanca için eksik kadar aktar)
      if (player.isReloading) {
        player.reloadRemainingMs = Math.max(0, player.reloadRemainingMs - dtMs);
        if (player.reloadRemainingMs <= 0) {
          player.isReloading = false;
          if (player.activeSlot === 'pistol') {
            const needed = Math.max(0, PISTOL_CONFIG.magazineSize - player.pistolAmmo);
            const loaded = Math.min(needed, player.pistolReserveAmmo);
            player.pistolAmmo += loaded;
            player.pistolReserveAmmo -= loaded;
          } else if (player.activeSlot === 'primary') {
            const weapon = WEAPONS[player.weaponId];
            const needed = Math.max(0, weapon.magazineSize - player.ammo);
            const loaded = Math.min(needed, player.reserveAmmo);
            player.ammo += loaded;
            player.reserveAmmo -= loaded;
          }
        }
      }

      if (!this.canPlayerAds(player)) {
        player.isAds = false;
      }

      // Fizik entegrasyonu (hız hilesine karşı zaman bütçesi sınırlı)
      player.inputTimeBudgetSec = Math.min(
        MAX_INPUT_BUDGET_SEC,
        player.inputTimeBudgetSec + dt
      );

      const moveSpeedMultiplier = this.getMoveSpeedMultiplier(player);

      if (player.inputQueue.length > 0) {
        while (player.inputQueue.length > 0) {
          const nextInput = player.inputQueue[0];
          if (nextInput.dt > player.inputTimeBudgetSec + 1e-4) {
            break;
          }
          player.inputQueue.shift();
          player.inputTimeBudgetSec = Math.max(
            0,
            player.inputTimeBudgetSec - nextInput.dt
          );

          const effectiveAds = this.canPlayerAds(player) && Boolean(nextInput.ads);
          player.isAds = effectiveAds;

          const nextState = stepPlayerPhysics(
            {
              x: player.x,
              y: player.y,
              z: player.z,
              vx: player.vx,
              vy: player.vy,
              vz: player.vz,
              yaw: player.yaw,
              pitch: player.pitch,
              isCrouching: player.isCrouching,
              isGrounded: player.isGrounded,
              moveSpeedMultiplier,
              stamina: player.stamina,
              sprintExhausted: player.sprintExhausted,
              staminaRegenDelayRemaining: player.staminaRegenDelayRemaining,
              isSprinting: player.isSprinting,
              isSliding: player.isSliding,
              slideKind: player.slideKind,
              slideRemainingSec: player.slideRemainingSec,
              slideCooldownRemaining: player.slideCooldownRemaining,
              slideDirX: player.slideDirX,
              slideDirZ: player.slideDirZ,
              sprintSuppressRemaining: player.sprintSuppressRemaining,
            },
            {
              ...nextInput,
              sprint: nextInput.sprint === true,
              walk: false,
              slide: nextInput.slide === true,
              firing: nextInput.firing === true,
              ads: effectiveAds,
            },
            nextInput.dt,
            this.colliders
          );

          player.x = nextState.x;
          player.y = nextState.y;
          player.z = nextState.z;
          player.vx = nextState.vx;
          player.vy = nextState.vy;
          player.vz = nextState.vz;
          player.yaw = nextState.yaw;
          player.pitch = nextState.pitch;
          player.isCrouching = nextState.isCrouching;
          player.isGrounded = nextState.isGrounded;
          player.stamina = nextState.stamina;
          player.sprintExhausted = nextState.sprintExhausted;
          player.staminaRegenDelayRemaining = nextState.staminaRegenDelayRemaining;
          player.isSprinting = nextState.isSprinting;
          player.isSliding = nextState.isSliding;
          player.slideKind = nextState.slideKind;
          player.slideRemainingSec = nextState.slideRemainingSec;
          player.slideCooldownRemaining = nextState.slideCooldownRemaining;
          player.slideDirX = nextState.slideDirX;
          player.slideDirZ = nextState.slideDirZ;
          player.sprintSuppressRemaining = nextState.sprintSuppressRemaining;
          player.lastProcessedSeq = nextInput.seq;
        }
      } else {
        const effectiveAds = this.canPlayerAds(player) && player.isAds;
        player.isAds = effectiveAds;

        const idleState = stepPlayerPhysics(
          {
            x: player.x,
            y: player.y,
            z: player.z,
            vx: player.vx,
            vy: player.vy,
            vz: player.vz,
            yaw: player.yaw,
            pitch: player.pitch,
            isCrouching: player.isCrouching,
            isGrounded: player.isGrounded,
            moveSpeedMultiplier,
            stamina: player.stamina,
            sprintExhausted: player.sprintExhausted,
            staminaRegenDelayRemaining: player.staminaRegenDelayRemaining,
            isSprinting: player.isSprinting,
            isSliding: player.isSliding,
            slideKind: player.slideKind,
            slideRemainingSec: player.slideRemainingSec,
            slideCooldownRemaining: player.slideCooldownRemaining,
            slideDirX: player.slideDirX,
            slideDirZ: player.slideDirZ,
            sprintSuppressRemaining: player.sprintSuppressRemaining,
          },
          {
            forward: 0,
            strafe: 0,
            sprint: false,
            walk: false,
            crouch: player.isCrouching,
            jump: false,
            slide: false,
            firing: false,
            ads: effectiveAds,
            yaw: player.yaw,
            pitch: player.pitch,
          },
          dt,
          this.colliders
        );

        player.x = idleState.x;
        player.y = idleState.y;
        player.z = idleState.z;
        player.vx = idleState.vx;
        player.vy = idleState.vy;
        player.vz = idleState.vz;
        player.isCrouching = idleState.isCrouching;
        player.isGrounded = idleState.isGrounded;
        player.stamina = idleState.stamina;
        player.sprintExhausted = idleState.sprintExhausted;
        player.staminaRegenDelayRemaining = idleState.staminaRegenDelayRemaining;
        player.isSprinting = idleState.isSprinting;
        player.isSliding = idleState.isSliding;
        player.slideKind = idleState.slideKind;
        player.slideRemainingSec = idleState.slideRemainingSec;
        player.slideCooldownRemaining = idleState.slideCooldownRemaining;
        player.slideDirX = idleState.slideDirX;
        player.slideDirZ = idleState.slideDirZ;
        player.sprintSuppressRemaining = idleState.sprintSuppressRemaining;
      }
    }

    this.recordHistoryFrame(nowMs);

    // 60 Hz el bombası fiziği, düşman çarpma sekmesi ve 2.0 sn fünye patlaması
    if (this.grenades.length > 0) {
      const exploded: InternalGrenade[] = [];
      for (let i = this.grenades.length - 1; i >= 0; i -= 1) {
        const grenade = this.grenades[i];
        const prevPos: Vec3 = { x: grenade.x, y: grenade.y, z: grenade.z };
        const next = stepGrenadePhysics(grenade, dt, this.colliders);
        grenade.x = next.x;
        grenade.y = next.y;
        grenade.z = next.z;
        grenade.vx = next.vx;
        grenade.vy = next.vy;
        grenade.vz = next.vz;

        this.resolveGrenadeEnemyImpact(grenade, prevPos);

        grenade.fuseRemainingMs = Math.max(0, grenade.fuseRemainingMs - dtMs);
        if (grenade.fuseRemainingMs <= 0) {
          this.grenades.splice(i, 1);
          exploded.push(grenade);
        }
      }

      for (const grenade of exploded) {
        if (this.isFinished()) break;
        this.detonateGrenade(grenade, nowMs);
      }
    }

    if (this.isFinished()) return;

    if (this.matchMode === 'capture_the_flag') {
      this.stepCtf(dtMs, nowMs);
      if (this.isFinished()) return;
    }

    // Süre bazlı maç kontrolü + eşitlikte uzatma ("Son Vuruş" veya "Altın Bayrak")
    if (this.status === 'playing' && this.remainingSeconds !== null) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - dt);
      if (this.remainingSeconds <= 0) {
        if (this.scoreRed > this.scoreBlue) {
          this.finishMatch('red', false);
        } else if (this.scoreBlue > this.scoreRed) {
          this.finishMatch('blue', false);
        } else {
          this.status = 'overtime';
          this.isOvertime = true;
          this.hooks.onOvertime?.({
            message:
              this.matchMode === 'capture_the_flag'
                ? 'ALTIN BAYRAK'
                : 'SON VURUŞ',
            matchMode: this.matchMode,
          });
        }
      }
    }
  }

  public removePlayer(playerId: string): void {
    const existing = this.players.get(playerId);
    if (!existing) return;
    this.dropCarriedFlag(existing, this.currentTimeMs);
    this.players.delete(playerId);
    if (existing.isBot) {
      this.botCount = Math.max(0, this.botCount - 1);
      this.botController.unregisterBot(playerId);
    }

    for (let i = this.grenades.length - 1; i >= 0; i -= 1) {
      if (this.grenades[i].ownerId === playerId) {
        this.grenades.splice(i, 1);
      }
    }

    if (this.status === 'finished') return;

    let redCount = 0;
    let blueCount = 0;
    for (const p of this.players.values()) {
      if (p.team === 'red') redCount += 1;
      else blueCount += 1;
    }

    if (redCount === 0 && blueCount > 0) {
      this.finishMatch('blue', this.isOvertime);
    } else if (blueCount === 0 && redCount > 0) {
      this.finishMatch('red', this.isOvertime);
    }
  }

  public getPlayerState(playerId: string): PlayerNetState | null {
    const p = this.players.get(playerId);
    return p ? this.toPlayerNetState(p) : null;
  }

  public getSnapshot(nowMs = this.currentTimeMs): MatchSnapshot {
    const players: PlayerNetState[] = [];
    for (const p of this.players.values()) {
      players.push(this.toPlayerNetState(p));
    }

    const grenades: GrenadeNetState[] = this.grenades.map((g) => ({
      id: g.id,
      ownerId: g.ownerId,
      team: g.team,
      x: round3(g.x),
      y: round3(g.y),
      z: round3(g.z),
      vx: round3(g.vx),
      vy: round3(g.vy),
      vz: round3(g.vz),
      fuseRemainingMs: Math.round(g.fuseRemainingMs),
    }));

    return {
      serverTimeMs: nowMs,
      mapId: this.mapId,
      matchMode: this.matchMode,
      status: this.status,
      scoreRed: this.scoreRed,
      scoreBlue: this.scoreBlue,
      remainingSeconds:
        this.remainingSeconds !== null ? round3(this.remainingSeconds) : null,
      elapsedSeconds: round3(this.elapsedSeconds),
      isOvertime: this.isOvertime,
      targetKills: this.targetKills,
      targetFlags: this.targetFlags,
      endCondition: this.endCondition,
      gameMode: this.gameMode,
      introTotalMs: this.introTotalMs,
      introRemainingMs: Math.round(this.introRemainingMs),
      ...(this.matchMode === 'capture_the_flag' && this.ctfFlags
        ? {
            ctf: {
              targetFlags: this.targetFlags ?? CTF_CONFIG.defaultTargetFlags,
              redFlag: this.toCtfFlagNetState(this.ctfFlags.red, true),
              blueFlag: this.toCtfFlagNetState(this.ctfFlags.blue, true),
            },
          }
        : {}),
      players,
      grenades,
    };
  }

  private toCtfFlagNetState(
    flag: InternalCtfFlag,
    maskCarriedPosition = true
  ): CtfFlagNetState {
    const maskPosition = maskCarriedPosition && flag.status === 'carried';
    return {
      team: flag.team,
      status: flag.status,
      baseX: round3(flag.baseX),
      baseY: round3(flag.baseY),
      baseZ: round3(flag.baseZ),
      x: round3(
        maskPosition ? (flag.carrierPingX ?? flag.baseX) : flag.x
      ),
      y: round3(
        maskPosition ? (flag.carrierPingY ?? flag.baseY) : flag.y
      ),
      z: round3(
        maskPosition ? (flag.carrierPingZ ?? flag.baseZ) : flag.z
      ),
      carrierId: flag.carrierId,
      carrierName: flag.carrierName,
      dropReturnRemainingMs: Math.round(flag.dropReturnRemainingMs),
      ...(flag.carrierPingX !== undefined
        ? { carrierPingX: round3(flag.carrierPingX) }
        : {}),
      ...(flag.carrierPingY !== undefined
        ? { carrierPingY: round3(flag.carrierPingY) }
        : {}),
      ...(flag.carrierPingZ !== undefined
        ? { carrierPingZ: round3(flag.carrierPingZ) }
        : {}),
      ...(flag.carrierPingAtMs !== undefined
        ? { carrierPingAtMs: flag.carrierPingAtMs }
        : {}),
    };
  }

  private getBotCtfState(): BotCtfState | null {
    if (this.matchMode !== 'capture_the_flag' || !this.ctfFlags) {
      return null;
    }
    return {
      redFlag: this.toCtfFlagNetState(this.ctfFlags.red, false),
      blueFlag: this.toCtfFlagNetState(this.ctfFlags.blue, false),
    };
  }

  private resetFlagToBase(flag: InternalCtfFlag): void {
    if (flag.carrierId) {
      const prevCarrier = this.players.get(flag.carrierId);
      if (prevCarrier && prevCarrier.carryingFlag === flag.team) {
        prevCarrier.carryingFlag = null;
      }
    }
    flag.status = 'at_base';
    flag.x = flag.baseX;
    flag.y = flag.baseY;
    flag.z = flag.baseZ;
    flag.carrierId = null;
    flag.carrierName = null;
    flag.dropReturnRemainingMs = 0;
    flag.carrierPingX = undefined;
    flag.carrierPingY = undefined;
    flag.carrierPingZ = undefined;
    flag.carrierPingAtMs = undefined;
    flag.nextPingAtMs = 0;
  }

  private dropFlagAt(
    flag: InternalCtfFlag,
    rawX: number,
    rawY: number,
    rawZ: number,
    actor: InternalPlayer | null,
    nowMs: number
  ): void {
    const bounds = this.mapDef.bounds;
    const margin = 0.6;
    const minX = bounds.minX + margin;
    const maxX = bounds.maxX - margin;
    const minZ = bounds.minZ + margin;
    const maxZ = bounds.maxZ - margin;
    const safeX =
      minX <= maxX ? Math.max(minX, Math.min(maxX, rawX)) : rawX;
    const safeZ =
      minZ <= maxZ ? Math.max(minZ, Math.min(maxZ, rawZ)) : rawZ;

    const downHit = raycastMap(
      { x: safeX, y: rawY + 0.4, z: safeZ },
      { x: 0, y: -1, z: 0 },
      30,
      this.colliders
    );
    const groundY = downHit ? Math.max(0, downHit.point.y) : 0;

    flag.status = 'dropped';
    flag.x = safeX;
    flag.y = groundY;
    flag.z = safeZ;
    flag.carrierId = null;
    flag.carrierName = null;
    flag.dropReturnRemainingMs = CTF_CONFIG.dropReturnSeconds * 1000;
    flag.carrierPingX = undefined;
    flag.carrierPingY = undefined;
    flag.carrierPingZ = undefined;
    flag.carrierPingAtMs = undefined;
    flag.nextPingAtMs = 0;

    this.hooks.onCtfEvent?.({
      id: `ctf_${++this.ctfEventSeq}_${nowMs}`,
      kind: 'drop',
      flagTeam: flag.team,
      actorId: actor ? actor.id : null,
      actorName: actor ? actor.nickname : null,
      actorTeam: actor ? actor.team : null,
      scoreRed: this.scoreRed,
      scoreBlue: this.scoreBlue,
      timestamp: nowMs,
    });
  }

  private dropCarriedFlag(player: InternalPlayer, nowMs: number): void {
    if (
      this.matchMode !== 'capture_the_flag' ||
      !this.ctfFlags ||
      player.carryingFlag === null
    ) {
      return;
    }
    const flagTeam = player.carryingFlag;
    const flag = this.ctfFlags[flagTeam];
    player.carryingFlag = null;
    if (flag.status !== 'carried' || flag.carrierId !== player.id) {
      return;
    }
    this.dropFlagAt(flag, player.x, player.y, player.z, player, nowMs);
  }

  private getCtfInteractDistance(
    player: InternalPlayer,
    tx: number,
    ty: number,
    tz: number
  ): number | null {
    const dy = Math.abs(player.y - ty);
    if (dy > CTF_CONFIG.maxInteractDeltaY) {
      return null;
    }
    const dist = Math.hypot(player.x - tx, player.y - ty, player.z - tz);
    if (dist > CTF_CONFIG.pickupRadiusMeters) {
      return null;
    }
    return dist;
  }

  private assignFlagCarrier(
    flag: InternalCtfFlag,
    carrier: InternalPlayer,
    nowMs: number
  ): void {
    flag.status = 'carried';
    flag.carrierId = carrier.id;
    flag.carrierName = carrier.nickname;
    flag.x = carrier.x;
    flag.y = carrier.y;
    flag.z = carrier.z;
    flag.dropReturnRemainingMs = 0;
    flag.carrierPingX = carrier.x;
    flag.carrierPingY = carrier.y;
    flag.carrierPingZ = carrier.z;
    flag.carrierPingAtMs = nowMs;
    flag.nextPingAtMs = nowMs + CTF_CONFIG.enemyCarrierPingIntervalMs;

    carrier.carryingFlag = flag.team;
    if (carrier.spawnProtected) {
      carrier.spawnProtected = false;
      carrier.spawnProtectionRemainingMs = 0;
    }

    this.hooks.onCtfEvent?.({
      id: `ctf_${++this.ctfEventSeq}_${nowMs}`,
      kind: 'pickup',
      flagTeam: flag.team,
      actorId: carrier.id,
      actorName: carrier.nickname,
      actorTeam: carrier.team,
      scoreRed: this.scoreRed,
      scoreBlue: this.scoreBlue,
      timestamp: nowMs,
    });
  }

  private stepCtf(dtMs: number, nowMs: number): void {
    if (!this.ctfFlags || this.isIntroActive() || this.isFinished()) {
      return;
    }

    const teams: readonly TeamId[] = ['red', 'blue'];

    // 1. Taşınan bayrak konumları & 2 sn düşman taşıyıcı ping güncellemesi
    for (const team of teams) {
      const flag = this.ctfFlags[team];
      if (flag.status !== 'carried') continue;
      const carrier = flag.carrierId ? this.players.get(flag.carrierId) : null;
      if (!carrier || !carrier.isAlive) {
        if (carrier && carrier.carryingFlag === flag.team) {
          carrier.carryingFlag = null;
        }
        this.dropFlagAt(flag, flag.x, flag.y, flag.z, carrier ?? null, nowMs);
        continue;
      }
      flag.x = carrier.x;
      flag.y = carrier.y;
      flag.z = carrier.z;
      if (nowMs >= flag.nextPingAtMs) {
        flag.carrierPingX = carrier.x;
        flag.carrierPingY = carrier.y;
        flag.carrierPingZ = carrier.z;
        flag.carrierPingAtMs = nowMs;
        flag.nextPingAtMs = nowMs + CTF_CONFIG.enemyCarrierPingIntervalMs;
      }
    }

    // 2. Düşmüş bayrak 20 sn otomatik iade sayacı
    for (const team of teams) {
      const flag = this.ctfFlags[team];
      if (flag.status !== 'dropped') continue;
      flag.dropReturnRemainingMs = Math.max(0, flag.dropReturnRemainingMs - dtMs);
      if (flag.dropReturnRemainingMs <= 0) {
        this.resetFlagToBase(flag);
        this.hooks.onCtfEvent?.({
          id: `ctf_${++this.ctfEventSeq}_${nowMs}`,
          kind: 'return',
          flagTeam: flag.team,
          actorId: null,
          actorName: null,
          actorTeam: null,
          autoReturn: true,
          scoreRed: this.scoreRed,
          scoreBlue: this.scoreBlue,
          timestamp: nowMs,
        });
      }
    }

    // 3. Bayrak alma (at_base / dropped) & anında iade (dropped)
    for (const team of teams) {
      const flag = this.ctfFlags[team];
      if (flag.status === 'carried') continue;

      let bestPlayer: InternalPlayer | null = null;
      let bestDist = Infinity;
      let bestIsReturn = false;

      for (const player of this.players.values()) {
        if (!player.isAlive || player.awaitingDeploy) continue;
        const isFriendly = player.team === flag.team;
        if (flag.status === 'at_base') {
          if (isFriendly || player.carryingFlag !== null) continue;
        } else {
          // dropped: dost iade edebilir, rakip taşıyıcı değilse alabilir
          if (!isFriendly && player.carryingFlag !== null) continue;
        }

        const dist = this.getCtfInteractDistance(player, flag.x, flag.y, flag.z);
        if (dist === null) continue;

        const isBetter =
          bestPlayer === null ||
          dist < bestDist - 1e-6 ||
          (Math.abs(dist - bestDist) <= 1e-6 &&
            ((isFriendly && !bestIsReturn) ||
              (isFriendly === bestIsReturn &&
                player.id.localeCompare(bestPlayer.id) < 0)));

        if (isBetter) {
          bestPlayer = player;
          bestDist = dist;
          bestIsReturn = isFriendly;
        }
      }

      if (!bestPlayer) continue;

      if (bestIsReturn) {
        this.resetFlagToBase(flag);
        bestPlayer.flagReturns += 1;
        this.hooks.onCtfEvent?.({
          id: `ctf_${++this.ctfEventSeq}_${nowMs}`,
          kind: 'return',
          flagTeam: flag.team,
          actorId: bestPlayer.id,
          actorName: bestPlayer.nickname,
          actorTeam: bestPlayer.team,
          autoReturn: false,
          scoreRed: this.scoreRed,
          scoreBlue: this.scoreBlue,
          timestamp: nowMs,
        });
      } else {
        this.assignFlagCarrier(flag, bestPlayer, nowMs);
      }
    }

    // 4. Teslim (capture) kontrolü: kendi bayrağı at_base iken kendi kaidesine <= 2.0 m ulaşma
    const captureCandidates: Array<{
      enemyFlag: InternalCtfFlag;
      carrier: InternalPlayer;
      dist: number;
    }> = [];

    for (const enemyTeam of teams) {
      const enemyFlag = this.ctfFlags[enemyTeam];
      if (enemyFlag.status !== 'carried' || !enemyFlag.carrierId) continue;
      const carrier = this.players.get(enemyFlag.carrierId);
      if (!carrier || !carrier.isAlive || carrier.awaitingDeploy) continue;
      const ownFlag = this.ctfFlags[carrier.team];
      if (ownFlag.status !== 'at_base') continue;
      const dist = this.getCtfInteractDistance(
        carrier,
        ownFlag.baseX,
        ownFlag.baseY,
        ownFlag.baseZ
      );
      if (dist !== null) {
        captureCandidates.push({ enemyFlag, carrier, dist });
      }
    }

    if (captureCandidates.length === 0) return;
    captureCandidates.sort(
      (a, b) => a.dist - b.dist || a.carrier.id.localeCompare(b.carrier.id)
    );

    for (const { enemyFlag, carrier } of captureCandidates) {
      if (this.isFinished()) break;
      const ownFlag = this.ctfFlags[carrier.team];
      if (
        enemyFlag.status !== 'carried' ||
        enemyFlag.carrierId !== carrier.id ||
        ownFlag.status !== 'at_base'
      ) {
        continue;
      }

      if (carrier.team === 'red') {
        this.scoreRed += 1;
      } else {
        this.scoreBlue += 1;
      }
      carrier.flagCaptures += 1;

      this.resetFlagToBase(this.ctfFlags.red);
      this.resetFlagToBase(this.ctfFlags.blue);
      for (const p of this.players.values()) {
        p.carryingFlag = null;
      }

      this.hooks.onCtfEvent?.({
        id: `ctf_${++this.ctfEventSeq}_${nowMs}`,
        kind: 'capture',
        flagTeam: enemyFlag.team,
        actorId: carrier.id,
        actorName: carrier.nickname,
        actorTeam: carrier.team,
        scoreRed: this.scoreRed,
        scoreBlue: this.scoreBlue,
        timestamp: nowMs,
      });

      if (this.status === 'overtime') {
        this.finishMatch(carrier.team, true);
        return;
      }

      if (this.targetFlags !== null) {
        if (this.scoreRed >= this.targetFlags) {
          this.finishMatch('red', false);
          return;
        }
        if (this.scoreBlue >= this.targetFlags) {
          this.finishMatch('blue', false);
          return;
        }
      }
    }
  }

  private canPlayerAds(player: InternalPlayer): boolean {
    return (
      player.isAlive &&
      !player.isReloading &&
      !player.isHealing &&
      (player.activeSlot === 'primary' || player.activeSlot === 'pistol')
    );
  }

  private getMoveSpeedMultiplier(player: InternalPlayer): number {
    let mult: number;
    if (player.activeSlot === 'pistol') {
      mult = PISTOL_CONFIG.moveSpeedMultiplier;
    } else if (player.activeSlot === 'knife') {
      mult = KNIFE_CONFIG.moveSpeedMultiplier;
    } else if (player.activeSlot === 'grenade') {
      mult = 1.0;
    } else {
      mult = WEAPONS[player.weaponId].moveSpeedMultiplier;
    }
    if (player.carryingFlag !== null) {
      mult *= CTF_CONFIG.carrierSpeedMultiplier;
    }
    return mult;
  }

  private resolveGrenadeEnemyImpact(
    grenade: InternalGrenade,
    prevPos: Vec3
  ): void {
    const moveX = grenade.x - prevPos.x;
    const moveY = grenade.y - prevPos.y;
    const moveZ = grenade.z - prevPos.z;
    const moveDist = Math.hypot(moveX, moveY, moveZ);
    const speed = Math.hypot(grenade.vx, grenade.vy, grenade.vz);
    if (moveDist < 1e-4 || speed < 1.5) return;

    const moveDir: Vec3 = {
      x: moveX / moveDist,
      y: moveY / moveDist,
      z: moveZ / moveDist,
    };
    const r = GRENADE_CONFIG.radiusMeters;
    const hw = PLAYER_PHYSICS.halfWidth;

    let closestDist = moveDist;
    let closestPoint: Vec3 | null = null;
    let closestNormal: Vec3 | null = null;

    for (const candidate of this.players.values()) {
      if (candidate.id === grenade.ownerId || candidate.team === grenade.team) {
        continue;
      }
      if (!candidate.isAlive) continue;

      const expandedBox: AABB = {
        minX: candidate.x - hw - r,
        maxX: candidate.x + hw + r,
        minY: candidate.y - r,
        maxY: candidate.y + getPlayerHeight(candidate.isCrouching, candidate.isSliding) + r,
        minZ: candidate.z - hw - r,
        maxZ: candidate.z + hw + r,
      };

      const hit = raycastAABB(prevPos, moveDir, closestDist, expandedBox);
      if (hit && hit.distance <= closestDist) {
        closestDist = hit.distance;
        closestPoint = hit.point;
        closestNormal = hit.normal;
      }
    }

    if (closestPoint && closestNormal) {
      grenade.x = closestPoint.x + closestNormal.x * 0.02;
      grenade.y = Math.max(r, closestPoint.y + closestNormal.y * 0.02);
      grenade.z = closestPoint.z + closestNormal.z * 0.02;
      grenade.vx *= -0.03;
      grenade.vz *= -0.03;
      grenade.vy = Math.min(grenade.vy * 0.15, 0.15);
    }
  }

  private hasBlastLineOfSight(
    blastOrigin: Vec3,
    victim: InternalPlayer
  ): boolean {
    const lowStance = victim.isCrouching || victim.isSliding;
    const chestY = victim.y + (lowStance ? 0.65 : 0.95);
    const headY = victim.y + getPlayerEyeHeight(victim.isCrouching, victim.isSliding);
    const sampleTargets: Vec3[] = [
      { x: victim.x, y: chestY, z: victim.z },
      { x: victim.x, y: headY, z: victim.z },
    ];

    for (const target of sampleTargets) {
      const dx = target.x - blastOrigin.x;
      const dy = target.y - blastOrigin.y;
      const dz = target.z - blastOrigin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.05) {
        return true;
      }
      const dir: Vec3 = { x: dx / dist, y: dy / dist, z: dz / dist };
      const wallHit = raycastMap(
        blastOrigin,
        dir,
        Math.max(0, dist - 0.02),
        this.colliders
      );
      if (!wallHit) {
        return true;
      }
    }

    return false;
  }

  private detonateGrenade(grenade: InternalGrenade, nowMs: number): void {
    const pos: Vec3 = {
      x: round3(grenade.x),
      y: round3(grenade.y),
      z: round3(grenade.z),
    };

    this.hooks.onGrenadeExplode?.({
      id: grenade.id,
      ownerId: grenade.ownerId,
      team: grenade.team,
      position: pos,
      radius: GRENADE_CONFIG.blastRadiusMeters,
    });

    const owner = this.players.get(grenade.ownerId);
    if (!owner) return;

    const upHit = raycastMap(
      { x: grenade.x, y: grenade.y, z: grenade.z },
      { x: 0, y: 1, z: 0 },
      0.15,
      this.colliders
    );
    const blastOrigin: Vec3 = {
      x: grenade.x,
      y: grenade.y + (upHit ? Math.max(0, upHit.distance - 0.02) : 0.15),
      z: grenade.z,
    };

    const affected: Array<{
      victim: InternalPlayer;
      damage: number;
      dist: number;
    }> = [];

    for (const victim of this.players.values()) {
      // Kendi bombası, dost ateşi ve doğuş koruması hasar almaz
      if (victim.id === grenade.ownerId || victim.team === grenade.team) {
        continue;
      }
      if (!victim.isAlive || victim.spawnProtected) {
        continue;
      }

      const victimHeight = getPlayerHeight(victim.isCrouching, victim.isSliding);
      const clampedY = Math.max(
        victim.y,
        Math.min(victim.y + victimHeight, grenade.y)
      );
      const dist = Math.hypot(
        grenade.x - victim.x,
        grenade.y - clampedY,
        grenade.z - victim.z
      );
      if (dist > GRENADE_CONFIG.blastRadiusMeters) {
        continue;
      }

      if (!this.hasBlastLineOfSight(blastOrigin, victim)) {
        continue;
      }

      const damage = calculateGrenadeDamage(dist);
      if (damage > 0) {
        affected.push({ victim, damage, dist });
      }
    }

    affected.sort((a, b) => a.dist - b.dist);

    for (const entry of affected) {
      if (this.isFinished()) break;
      this.applyDamage(
        owner,
        entry.victim,
        entry.damage,
        'grenade',
        grenade.x,
        grenade.z,
        nowMs
      );
    }
  }

  private applyDamage(
    attacker: InternalPlayer,
    victim: InternalPlayer,
    rawDamage: number,
    source: CombatSourceId,
    damageOriginX: number,
    damageOriginZ: number,
    nowMs: number,
    hitZone?: HitZone,
    isHeadshot = false
  ): void {
    if (this.isFinished() || !victim.isAlive || victim.spawnProtected) {
      return;
    }
    if (rawDamage <= 0) {
      return;
    }

    const effectiveDamage = Math.min(rawDamage, victim.hp);
    victim.hp = Math.max(0, victim.hp - rawDamage);
    attacker.damageDealt += effectiveDamage;
    const isKill = victim.hp === 0;

    this.hooks.onHitConfirm?.(attacker.id, {
      targetId: victim.id,
      damage: rawDamage,
      isKill,
      source,
      ...(hitZone ? { hitZone } : {}),
      isHeadshot,
    });

    this.hooks.onDamageTaken?.(victim.id, {
      attackerId: attacker.id,
      attackerName: attacker.nickname,
      attackerX: round3(damageOriginX),
      attackerZ: round3(damageOriginZ),
      weaponId: source,
      damage: rawDamage,
      newHp: victim.hp,
      isFatal: isKill,
      ...(hitZone ? { hitZone } : {}),
    });

    if (!isKill && victim.isBot) {
      this.botController.notifyDamage(
        victim.id,
        damageOriginX,
        damageOriginZ,
        nowMs,
        attacker.y
      );
    }

    if (isKill) {
      this.applyKill(attacker, victim, source, nowMs, isHeadshot);
    }
  }

  private applyKill(
    attacker: InternalPlayer,
    victim: InternalPlayer,
    source: CombatSourceId,
    nowMs: number,
    isHeadshot = false
  ): void {
    victim.isAlive = false;
    victim.awaitingDeploy = false;
    victim.respawnRemainingMs =
      (this.matchMode === 'capture_the_flag'
        ? 12
        : PLAYER_PHYSICS.respawnSeconds) * 1000;
    victim.spawnProtected = false;
    victim.spawnProtectionRemainingMs = 0;
    victim.isAds = false;
    victim.isReloading = false;
    victim.reloadRemainingMs = 0;
    victim.isHealing = false;
    victim.healRemainingMs = 0;
    victim.healRechargeRemainingMs = 0;
    victim.actionLockUntilMs = 0;
    victim.vx = 0;
    victim.vy = 0;
    victim.vz = 0;
    victim.isSprinting = false;
    victim.isSliding = false;
    victim.slideKind = 'none';
    victim.slideRemainingSec = 0;
    victim.slideCooldownRemaining = 0;
    victim.slideDirX = 0;
    victim.slideDirZ = 0;
    victim.sprintSuppressRemaining = 0;
    victim.inputQueue.length = 0;
    victim.deaths += 1;
    victim.lastDeath = {
      killerId: attacker.id,
      killerName: attacker.nickname,
      killerTeam: attacker.team,
      killerIsBot: attacker.isBot,
      weaponId: source,
      isHeadshot,
    };

    this.dropCarriedFlag(victim, nowMs);

    attacker.kills += 1;
    if (this.matchMode === 'team_deathmatch') {
      if (attacker.team === 'red') {
        this.scoreRed += 1;
      } else {
        this.scoreBlue += 1;
      }
    }

    this.hooks.onKillFeed?.({
      id: `kf_${++this.killFeedSeq}_${nowMs}`,
      killerId: attacker.id,
      killerName: attacker.nickname,
      killerTeam: attacker.team,
      killerIsBot: attacker.isBot,
      victimId: victim.id,
      victimName: victim.nickname,
      victimTeam: victim.team,
      victimIsBot: victim.isBot,
      weaponId: source,
      isHeadshot,
      timestamp: nowMs,
    });

    if (this.matchMode !== 'team_deathmatch') {
      return;
    }

    // Son Vuruş uzatmasında ilk öldürme maçı hemen bitirir
    if (this.status === 'overtime') {
      this.finishMatch(attacker.team, true);
      return;
    }

    // Öldürme hedefli maçlarda hedefe ulaşıldığında maç biter
    if (this.targetKills !== null) {
      if (this.scoreRed >= this.targetKills) {
        this.finishMatch('red', false);
      } else if (this.scoreBlue >= this.targetKills) {
        this.finishMatch('blue', false);
      }
    }
  }

  private finishMatch(winnerTeam: TeamId, isOvertimeWin: boolean): void {
    if (this.status === 'finished') return;
    this.status = 'finished';
    this.grenades.length = 0;

    const isCtf = this.matchMode === 'capture_the_flag';
    const stats: PlayerMatchStat[] = [];
    for (const p of this.players.values()) {
      const kdRatio =
        p.deaths === 0 ? p.kills : Number((p.kills / p.deaths).toFixed(2));
      const damageRounded = Math.round(p.damageDealt);
      stats.push({
        id: p.id,
        nickname: p.nickname,
        team: p.team,
        isBot: p.isBot,
        kills: p.kills,
        deaths: p.deaths,
        damageDealt: damageRounded,
        kdRatio,
        ping: p.ping,
        ...(isCtf
          ? {
              flagCaptures: p.flagCaptures,
              flagReturns: p.flagReturns,
              ctfScore: computeCtfMvpScore({
                flagCaptures: p.flagCaptures,
                flagReturns: p.flagReturns,
                kills: p.kills,
                deaths: p.deaths,
                damageDealt: damageRounded,
              }),
            }
          : {}),
      });
    }

    // Deterministik genel sıralama:
    // CTF: ctfScore -> flagCaptures -> flagReturns -> kills -> damageDealt -> deaths -> kazanan takım -> nickname -> id
    // TDM: kills -> damageDealt -> deaths -> kazanan takım -> nickname -> id
    stats.sort((a, b) => {
      if (isCtf) {
        const ctfDiff = (b.ctfScore ?? 0) - (a.ctfScore ?? 0);
        if (ctfDiff !== 0) return ctfDiff;
        const capDiff = (b.flagCaptures ?? 0) - (a.flagCaptures ?? 0);
        if (capDiff !== 0) return capDiff;
        const retDiff = (b.flagReturns ?? 0) - (a.flagReturns ?? 0);
        if (retDiff !== 0) return retDiff;
      }
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (b.damageDealt !== a.damageDealt) return b.damageDealt - a.damageDealt;
      if (a.deaths !== b.deaths) return a.deaths - b.deaths;
      const teamRankA = a.team === winnerTeam ? 0 : 1;
      const teamRankB = b.team === winnerTeam ? 0 : 1;
      if (teamRankA !== teamRankB) return teamRankA - teamRankB;
      const nickCmp = a.nickname.localeCompare(b.nickname, 'tr', {
        sensitivity: 'base',
      });
      if (nickCmp !== 0) return nickCmp;
      const exactCmp = a.nickname.localeCompare(b.nickname, 'tr');
      if (exactCmp !== 0) return exactCmp;
      return a.id.localeCompare(b.id);
    });

    const top = stats[0] ?? null;
    const mvp: MatchMvpInfo | null = top
      ? {
          playerId: top.id,
          nickname: top.nickname,
          team: top.team,
          isBot: top.isBot,
          kills: top.kills,
          deaths: top.deaths,
          damageDealt: top.damageDealt,
          kdRatio: top.kdRatio,
          ...(isCtf
            ? {
                flagCaptures: top.flagCaptures ?? 0,
                flagReturns: top.flagReturns ?? 0,
                ctfScore: top.ctfScore ?? 0,
              }
            : {}),
        }
      : null;

    this.hooks.onMatchEnded?.({
      mapId: this.mapId,
      matchMode: this.matchMode,
      winnerTeam,
      isOvertimeWin,
      scoreRed: this.scoreRed,
      scoreBlue: this.scoreBlue,
      durationSeconds: Math.max(0, Math.round(this.elapsedSeconds)),
      format: this.format,
      endCondition: this.endCondition,
      gameMode: this.gameMode,
      mvp,
      stats,
      afkHostTimeoutSeconds: AFK_HOST_TIMEOUT_SECONDS,
    });
  }

  private spawnPlayer(player: InternalPlayer): void {
    const keepInitialSlot =
      player.awaitingDeploy && this.matchMode !== 'capture_the_flag';
    const spawn = keepInitialSlot
      ? {
          id: player.lastSpawnId,
          x: player.x,
          y: player.y,
          z: player.z,
          yaw: player.yaw,
        }
      : this.pickSpawnPoint(player.team, player.id);
    const lockedWeapon = getLockedWeaponForGameMode(this.gameMode);
    const isRestricted = isRestrictedGameMode(this.gameMode);
    const chosenWeapon: WeaponId = lockedWeapon ?? player.pendingWeaponId;
    const weaponCfg = WEAPONS[chosenWeapon];

    player.x = spawn.x;
    player.y = spawn.y;
    player.z = spawn.z;
    if (spawn.id) {
      player.lastSpawnId = spawn.id;
    }
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.yaw = spawn.yaw;
    player.pitch = 0;
    player.hp = PLAYER_PHYSICS.maxHp;
    player.isAlive = true;
    player.awaitingDeploy = false;
    player.deployRemainingMs = 0;
    player.respawnRemainingMs = 0;
    player.isCrouching = false;
    player.isGrounded = true;
    player.weaponId = chosenWeapon;
    player.pendingWeaponId = chosenWeapon;
    player.activeSlot = 'primary';
    // Her spawn'da stok maxCarry'a kurulur; kısıtlı varyantlarda (Pompalı/Sniper Modu) el bombası kapalıdır (0).
    if (isRestricted) {
      player.grenades = 0;
    } else if (GRENADE_CONFIG.refillOnRespawn) {
      player.grenades = GRENADE_CONFIG.maxCarry;
    }
    if (HEAL_INJECTOR_CONFIG.refillOnRespawn) {
      player.healCharges = HEAL_INJECTOR_CONFIG.maxCarry;
    }
    player.isHealing = false;
    player.healRemainingMs = 0;
    player.healRechargeRemainingMs = 0;
    player.ammo = weaponCfg.magazineSize;
    player.reserveAmmo = weaponCfg.reserveAmmo;
    player.pistolAmmo = isRestricted ? 0 : PISTOL_CONFIG.magazineSize;
    player.pistolReserveAmmo = isRestricted ? 0 : PISTOL_CONFIG.reserveAmmo;
    player.isAds = false;
    player.isReloading = false;
    player.reloadRemainingMs = 0;
    player.stamina = PLAYER_PHYSICS.maxStamina;
    player.sprintExhausted = false;
    player.staminaRegenDelayRemaining = 0;
    player.isSprinting = false;
    player.isSliding = false;
    player.slideKind = 'none';
    player.slideRemainingSec = 0;
    player.slideCooldownRemaining = 0;
    player.slideDirX = 0;
    player.slideDirZ = 0;
    player.sprintSuppressRemaining = 0;
    player.nextShotAllowedAtMs = 0;
    player.nextMeleeAllowedAtMs = 0;
    player.actionLockUntilMs = 0;
    player.spawnProtected = true;
    player.spawnProtectionRemainingMs =
      PLAYER_PHYSICS.spawnProtectionSeconds * 1000;
    player.lastDeath = null;
    player.inputQueue.length = 0;
    player.inputTimeBudgetSec = 0.05;

    if (player.isBot) {
      this.botController.onBotRespawn(player.id, player.yaw, player.x, player.z);
    }
  }

  private randomIndex(length: number): number {
    if (length <= 1) return 0;
    const raw = this.rng();
    const clamped = raw <= 0 ? 0 : raw >= 1 ? 0.999999999999 : raw;
    return Math.floor(clamped * length);
  }

  private shuffleIndices(length: number): number[] {
    const indices = Array.from({ length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = this.randomIndex(i + 1);
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    return indices;
  }

  private pickFreeIntroSlotIndex(team: TeamId): number {
    const used = new Set<number>();
    for (const p of this.players.values()) {
      if (p.team === team && p.introSlotIndex !== undefined) {
        used.add(p.introSlotIndex);
      }
    }
    const slotCount = getHeliDropSlots(this.mapId)[team].length;
    for (let i = 0; i < slotCount; i += 1) {
      if (!used.has(i)) {
        return i;
      }
    }
    return 0;
  }

  private pickSpawnPoint(team: TeamId, excludePlayerId: string): SpawnPoint {
    if (this.matchMode === 'capture_the_flag') {
      return this.pickCtfSpawnPoint(team, excludePlayerId);
    }

    const candidates = this.spawnPoints.filter((sp) => sp.team === team);
    if (candidates.length === 0) {
      return {
        id: `${team}_fallback`,
        team,
        x: 0,
        y: 0,
        z:
          team === 'red'
            ? this.mapDef.bounds.minZ + 2.5
            : this.mapDef.bounds.maxZ - 2.5,
        yaw: team === 'red' ? Math.PI : 0,
      };
    }

    const aliveTeammates: InternalPlayer[] = [];
    for (const p of this.players.values()) {
      if (p.id !== excludePlayerId && p.team === team && p.isAlive) {
        aliveTeammates.push(p);
      }
    }

    if (aliveTeammates.length === 0) {
      const idx = this.spawnCounter[team] % candidates.length;
      this.spawnCounter[team] += 1;
      return candidates[idx];
    }

    // Canlı takım arkadaşlarına en uzak doğuş noktasını seç
    let bestSpawn = candidates[0];
    let bestMinDistSq = -1;
    for (const sp of candidates) {
      let minDistSq = Infinity;
      for (const mate of aliveTeammates) {
        const dx = sp.x - mate.x;
        const dz = sp.z - mate.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minDistSq) minDistSq = d2;
      }
      if (minDistSq > bestMinDistSq) {
        bestMinDistSq = minDistSq;
        bestSpawn = sp;
      }
    }

    return bestSpawn;
  }

  private pickCtfSpawnPoint(team: TeamId, excludePlayerId: string): SpawnPoint {
    const candidates =
      this.mapDef.ctfSpawnPoints?.[team] ??
      this.spawnPoints.filter((sp) => sp.team === team);
    if (candidates.length === 0) {
      return {
        id: `${team}_fallback`,
        team,
        x: 0,
        y: 0,
        z:
          team === 'red'
            ? this.mapDef.bounds.minZ + 2.5
            : this.mapDef.bounds.maxZ - 2.5,
        yaw: team === 'red' ? Math.PI : 0,
      };
    }

    const alivePlayers: InternalPlayer[] = [];
    const aliveEnemies: InternalPlayer[] = [];
    for (const p of this.players.values()) {
      if (p.id === excludePlayerId || !p.isAlive || p.awaitingDeploy) continue;
      alivePlayers.push(p);
      if (p.team !== team) {
        aliveEnemies.push(p);
      }
    }

    const playerClearDist = 3.0;
    const enemySafeDist = this.mapId === 'avm_food_court' ? 8.0 : 12.0;
    const lastSpawnId = this.players.get(excludePlayerId)?.lastSpawnId;

    const scored = candidates.map((sp) => {
      let minPlayerDist = Infinity;
      for (const other of alivePlayers) {
        const dist = Math.hypot(sp.x - other.x, sp.z - other.z);
        if (dist < minPlayerDist) minPlayerDist = dist;
      }
      let minEnemyDist = Infinity;
      for (const enemy of aliveEnemies) {
        const dist = Math.hypot(sp.x - enemy.x, sp.z - enemy.z);
        if (dist < minEnemyDist) minEnemyDist = dist;
      }
      return { sp, minPlayerDist, minEnemyDist };
    });

    const noOverlap = scored.filter((c) => c.minPlayerDist >= playerClearDist);
    const safeCandidates = noOverlap.filter(
      (c) => c.minEnemyDist >= enemySafeDist
    );

    if (safeCandidates.length > 0) {
      const withoutLast = lastSpawnId
        ? safeCandidates.filter((c) => c.sp.id !== lastSpawnId)
        : safeCandidates;
      const pool = withoutLast.length > 0 ? withoutLast : safeCandidates;
      return pool[this.randomIndex(pool.length)].sp;
    }

    const fallbackBase = noOverlap.length > 0 ? noOverlap : scored;
    let maxMinEnemyDist = -1;
    let hasFiniteEnemyDist = false;
    for (const c of fallbackBase) {
      if (Number.isFinite(c.minEnemyDist)) {
        hasFiniteEnemyDist = true;
        if (c.minEnemyDist > maxMinEnemyDist) {
          maxMinEnemyDist = c.minEnemyDist;
        }
      }
    }

    let safeBand = fallbackBase;
    if (hasFiniteEnemyDist) {
      safeBand = fallbackBase.filter(
        (c) => c.minEnemyDist >= maxMinEnemyDist - 2.0
      );
    } else {
      let maxMinPlayerDist = -1;
      for (const c of fallbackBase) {
        if (
          Number.isFinite(c.minPlayerDist) &&
          c.minPlayerDist > maxMinPlayerDist
        ) {
          maxMinPlayerDist = c.minPlayerDist;
        }
      }
      if (maxMinPlayerDist >= 0) {
        safeBand = fallbackBase.filter(
          (c) => c.minPlayerDist >= maxMinPlayerDist - 2.0
        );
      }
    }

    const withoutLast = lastSpawnId
      ? safeBand.filter((c) => c.sp.id !== lastSpawnId)
      : safeBand;
    const pool = withoutLast.length > 0 ? withoutLast : safeBand;
    return pool[this.randomIndex(pool.length)].sp;
  }

  private recordHistoryFrame(timestampMs: number): void {
    const poses = new Map<string, PlayerPoseRecord>();
    for (const p of this.players.values()) {
      poses.set(p.id, {
        x: p.x,
        y: p.y,
        z: p.z,
        isCrouching: p.isCrouching,
        isSliding: p.isSliding,
        isAlive: p.isAlive,
      });
    }

    const last = this.history[this.history.length - 1];
    if (last && last.timestampMs === timestampMs) {
      last.poses = poses;
    } else {
      this.history.push({ timestampMs, poses });
    }

    const cutoff = timestampMs - HISTORY_RETENTION_MS;
    while (this.history.length > 2 && this.history[0].timestampMs < cutoff) {
      this.history.shift();
    }
  }

  private getRewoundPoses(
    clientTimeMs: number,
    nowMs: number,
    shooterPingMs: number
  ): Map<string, PlayerPoseRecord> {
    if (this.history.length === 0) {
      return new Map();
    }

    let targetTimeMs: number;
    if (Math.abs(nowMs - clientTimeMs) <= CLOCK_SKEW_FALLBACK_MS) {
      targetTimeMs = Math.max(
        nowMs - MAX_LAG_COMPENSATION_MS,
        Math.min(nowMs, clientTimeMs)
      );
    } else {
      const halfRtt = Math.max(0, Math.min(MAX_LAG_COMPENSATION_MS, shooterPingMs / 2));
      targetTimeMs = nowMs - halfRtt;
    }

    if (targetTimeMs <= this.history[0].timestampMs) {
      return this.history[0].poses;
    }

    const newest = this.history[this.history.length - 1];
    if (targetTimeMs >= newest.timestampMs) {
      return newest.poses;
    }

    let prev = this.history[0];
    let next = newest;
    for (let i = 1; i < this.history.length; i += 1) {
      if (this.history[i].timestampMs >= targetTimeMs) {
        prev = this.history[i - 1];
        next = this.history[i];
        break;
      }
    }

    const span = next.timestampMs - prev.timestampMs;
    const alpha = span > 0 ? (targetTimeMs - prev.timestampMs) / span : 1;
    const interpolated = new Map<string, PlayerPoseRecord>();

    for (const [id, nextPose] of next.poses.entries()) {
      const prevPose = prev.poses.get(id);
      if (!prevPose) {
        interpolated.set(id, nextPose);
        continue;
      }
      interpolated.set(id, {
        x: prevPose.x + (nextPose.x - prevPose.x) * alpha,
        y: prevPose.y + (nextPose.y - prevPose.y) * alpha,
        z: prevPose.z + (nextPose.z - prevPose.z) * alpha,
        isCrouching: alpha < 0.5 ? prevPose.isCrouching : nextPose.isCrouching,
        isSliding: alpha < 0.5 ? prevPose.isSliding : nextPose.isSliding,
        isAlive: prevPose.isAlive && nextPose.isAlive,
      });
    }

    return interpolated;
  }

  private toPlayerNetState(p: InternalPlayer): PlayerNetState {
    return {
      id: p.id,
      nickname: p.nickname,
      team: p.team,
      operatorId: p.operatorId,
      isBot: p.isBot,
      x: round3(p.x),
      y: round3(p.y),
      z: round3(p.z),
      vx: round3(p.vx),
      vy: round3(p.vy),
      vz: round3(p.vz),
      yaw: round3(p.yaw),
      pitch: round3(p.pitch),
      hp: p.hp,
      isAlive: p.isAlive,
      awaitingDeploy: p.awaitingDeploy,
      deployRemainingMs: Math.round(p.deployRemainingMs),
      isCrouching: p.isCrouching,
      isGrounded: p.isGrounded,
      weaponId: p.weaponId,
      pendingWeaponId: p.pendingWeaponId,
      activeSlot: p.activeSlot,
      grenades: p.grenades,
      healCharges: p.healCharges,
      isHealing: p.isHealing,
      healRemainingMs: Math.round(p.healRemainingMs),
      healRechargeRemainingMs: Math.round(p.healRechargeRemainingMs),
      ammo: p.ammo,
      reserveAmmo: p.reserveAmmo,
      pistolAmmo: p.pistolAmmo,
      pistolReserveAmmo: p.pistolReserveAmmo,
      isAds: p.isAds,
      isReloading: p.isReloading,
      reloadRemainingMs: Math.round(p.reloadRemainingMs),
      stamina: round3(p.stamina),
      sprintExhausted: p.sprintExhausted,
      staminaRegenDelayRemaining: round3(p.staminaRegenDelayRemaining),
      isSprinting: p.isSprinting,
      isSliding: p.isSliding,
      slideKind: p.slideKind,
      slideDirX: round3(p.slideDirX),
      slideDirZ: round3(p.slideDirZ),
      slideRemainingSec: round3(p.slideRemainingSec),
      slideCooldownRemaining: round3(p.slideCooldownRemaining),
      sprintSuppressRemaining: round3(p.sprintSuppressRemaining),
      spawnProtected: p.spawnProtected,
      spawnProtectionRemainingMs: Math.round(p.spawnProtectionRemainingMs),
      respawnRemainingMs: Math.round(p.respawnRemainingMs),
      kills: p.kills,
      deaths: p.deaths,
      damageDealt: Math.round(p.damageDealt),
      flagCaptures: p.flagCaptures,
      flagReturns: p.flagReturns,
      carryingFlag: p.carryingFlag,
      ping: p.ping,
      lastProcessedSeq: p.lastProcessedSeq,
      lastDeath: p.lastDeath ? { ...p.lastDeath } : null,
      ...(this.introTotalMs > 0 && p.introSlotIndex !== undefined
        ? { introSlotIndex: p.introSlotIndex }
        : {}),
    };
  }
}
