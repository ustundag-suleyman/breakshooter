import { randomInt } from 'node:crypto';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  BOT_NAME_POOL,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  DEFAULT_WEAPON_ID,
  FORMAT_TEAM_CAPACITY,
  GAME_MODE_LABELS,
  OPERATOR_IDS,
  ROOM_CODE_ALPHABET,
  SERVER_TICK_DT,
  SNAPSHOT_TICK_INTERVAL,
  VALIDATION,
  WEAPONS,
  WEAPON_IDS,
  getDefaultEndConditionForFormat,
  getDefaultEndConditionForMode,
  getLockedWeaponForGameMode,
  getMapDefinition,
  isFormatSupportedEndCondition,
  isMapSupportedMatchFormat,
  isModeSupportedEndCondition,
  isValidBotDifficulty,
  isValidGameMode,
  isValidLobbyRole,
  isValidMapId,
  isValidMatchFormat,
  isValidMatchMode,
  isValidOperatorId,
  isValidTeamId,
  isValidWeaponId,
  normalizeRoomCode,
  validateChatMessage,
  validateEndConditionForMode,
  validateMapId,
  validateNickname,
  validateOperatorId,
  validateRoomName,
  validateRoomPassword,
  type AckResponse,
  type BotDifficulty,
  type ChatMessage,
  type CreateBotMatchPayload,
  type CreateRoomPayload,
  type EquipmentSlot,
  type ErrorCode,
  type GameMode,
  type JoinRoomPayload,
  type LobbyRole,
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
  type MatchOvertimeEvent,
  type MatchShotEvent,
  type MatchSnapshot,
  type OperatorId,
  type QuickMatchPayload,
  type RoomPlayer,
  type RoomState,
  type RoomStatus,
  type RoomSummary,
  type TeamId,
  type UpdateRoomSettingsPayload,
  type WeaponId,
} from '@breakshooter/shared';
import { MatchEngine, type MatchPlayerInit } from '../match/MatchEngine.js';
import {
  hashRoomPassword,
  verifyRoomPassword,
  type PasswordHash,
} from '../security/password.js';
import { ClientRateLimiter } from '../security/rateLimiter.js';

export interface RoomManagerHooks {
  onRoomsChanged?: (rooms: RoomSummary[]) => void;
  onRoomStateChanged?: (roomCode: string, state: RoomState) => void;
  onPlayerKicked?: (playerId: string, roomCode: string, reason: string) => void;
  onMatchSnapshot?: (
    roomCode: string,
    snapshot: MatchSnapshot,
    options?: { volatile?: boolean }
  ) => void;
  onMatchShot?: (roomCode: string, event: MatchShotEvent) => void;
  onMatchMelee?: (roomCode: string, event: MatchMeleeEvent) => void;
  onMatchGrenadeExplode?: (
    roomCode: string,
    event: MatchGrenadeExplodeEvent
  ) => void;
  onMatchHeal?: (roomCode: string, event: MatchHealEvent) => void;
  onMatchHitConfirm?: (shooterId: string, event: MatchHitConfirmEvent) => void;
  onMatchDamageTaken?: (victimId: string, event: MatchDamageTakenEvent) => void;
  onMatchKillFeed?: (roomCode: string, event: MatchKillFeedEvent) => void;
  onMatchOvertime?: (roomCode: string, event: MatchOvertimeEvent) => void;
  onMatchCtfEvent?: (roomCode: string, event: MatchCtfEvent) => void;
  onMatchEnded?: (roomCode: string, event: MatchEndedEvent) => void;
}

export interface RoomManagerOptions {
  hooks?: RoomManagerHooks;
  /** Testlerde deterministik adım kontrolü için gerçek zamanlayıcıyı kapatır */
  enableGameLoop?: boolean;
  rateLimiter?: ClientRateLimiter;
  /** Maç sonu AFK host zaman aşımı (ms). Varsayılan: AFK_HOST_TIMEOUT_SECONDS * 1000 (15_000) */
  afkHostTimeoutMs?: number;
}

export interface JoinRoomContext {
  nowMs?: number;
  clientIp?: string;
}

interface InternalRoom {
  code: string;
  name: string;
  mapId: MapId;
  matchMode: MatchMode;
  passwordHash: PasswordHash | null;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode: GameMode;
  botDifficulty: BotDifficulty;
  status: RoomStatus;
  hostId: string;
  players: Map<string, RoomPlayer>;
  chatHistory: ChatMessage[];
  createdAt: number;
  createdOrder: number;
  engine: MatchEngine | null;
  loopTimer: ReturnType<typeof setInterval> | null;
  afkHostTimer: ReturnType<typeof setTimeout> | null;
  afkTimedOutHostIds: Set<string>;
  lastLoopTimestamp: number;
  accumulatorMs: number;
  ticksSinceSnapshot: number;
}

function fail<T>(code: ErrorCode, message: string): AckResponse<T> {
  return { ok: false, error: { code, message } };
}

function ok<T>(data: T): AckResponse<T> {
  return { ok: true, data };
}

const TICK_MS = SERVER_TICK_DT * 1000;
const MAX_FRAME_DELTA_MS = 100;
const UNSUPPORTED_MAP_FORMAT_MESSAGE =
  'Seçili maç formatı bu haritada desteklenmiyor.';
const UNSUPPORTED_FORMAT_END_CONDITION_MESSAGE =
  'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.';

export class RoomManager {
  private readonly rooms = new Map<string, InternalRoom>();
  private readonly playerToRoom = new Map<string, string>();
  private readonly hooks: RoomManagerHooks;
  private readonly enableGameLoop: boolean;
  private readonly rateLimiter: ClientRateLimiter;
  private readonly afkHostTimeoutMs: number;
  private roomSequence = 0;
  private joinSequence = 0;
  private chatSequence = 0;
  private botSequence = 0;

  constructor(options: RoomManagerOptions = {}) {
    this.hooks = options.hooks ?? {};
    this.enableGameLoop = options.enableGameLoop ?? true;
    this.rateLimiter = options.rateLimiter ?? new ClientRateLimiter();
    this.afkHostTimeoutMs =
      options.afkHostTimeoutMs ?? AFK_HOST_TIMEOUT_SECONDS * 1000;
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public listRooms(): RoomSummary[] {
    const list: RoomSummary[] = [];
    for (const room of this.rooms.values()) {
      list.push(this.toRoomSummary(room));
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }

  public getRoomSummary(rawCode: string): RoomSummary | null {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    return room ? this.toRoomSummary(room) : null;
  }

  public getRoomState(rawCode: string): RoomState | null {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    return room ? this.toRoomState(room) : null;
  }

  public getPlayerRoomCode(playerId: string): string | null {
    return this.playerToRoom.get(playerId) ?? null;
  }

  public getMatchEngine(rawCode: string): MatchEngine | null {
    const code = normalizeRoomCode(rawCode);
    return this.rooms.get(code)?.engine ?? null;
  }

  public createRoom(
    playerId: string,
    payload: CreateRoomPayload
  ): AckResponse<{ room: RoomState; playerId: string }> {
    const nickCheck = validateNickname(payload?.nickname);
    if (!nickCheck.valid) {
      return fail('INVALID_NICKNAME', nickCheck.error ?? 'Geçersiz kullanıcı adı.');
    }

    const nameCheck = validateRoomName(payload?.roomName);
    if (!nameCheck.valid) {
      return fail('INVALID_ROOM_NAME', nameCheck.error ?? 'Geçersiz lobi adı.');
    }

    const mapCheck = validateMapId(payload?.mapId);
    if (!mapCheck.valid) {
      return fail('INVALID_MAP', mapCheck.error ?? 'Geçersiz harita seçimi.');
    }
    const mapId = mapCheck.value;
    const mapDef = getMapDefinition(mapId);

    const format = payload?.format ?? mapDef.defaultFormat;
    if (!isValidMatchFormat(format)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
    }
    if (!isMapSupportedMatchFormat(mapId, format)) {
      return fail('INVALID_SETTINGS', UNSUPPORTED_MAP_FORMAT_MESSAGE);
    }

    const matchMode = payload?.matchMode ?? DEFAULT_MATCH_MODE;
    if (!isValidMatchMode(matchMode)) {
      return fail('INVALID_SETTINGS', 'Geçersiz oyun modu.');
    }

    let endCondition: MatchEndCondition;
    if (payload?.endCondition !== undefined) {
      const endCheck = validateEndConditionForMode(
        matchMode,
        format,
        payload.endCondition
      );
      if (!endCheck.valid) {
        return fail(
          'INVALID_SETTINGS',
          endCheck.error ?? UNSUPPORTED_FORMAT_END_CONDITION_MESSAGE
        );
      }
      endCondition = endCheck.value;
    } else if (matchMode === 'capture_the_flag') {
      endCondition = getDefaultEndConditionForMode('capture_the_flag', format);
    } else {
      endCondition = isFormatSupportedEndCondition(
        format,
        mapDef.defaultEndCondition
      )
        ? mapDef.defaultEndCondition
        : getDefaultEndConditionForFormat(format);
    }

    const gameMode = payload?.gameMode ?? DEFAULT_GAME_MODE;
    if (!isValidGameMode(gameMode)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç varyantı.');
    }

    const botDifficulty = payload?.botDifficulty ?? DEFAULT_BOT_DIFFICULTY;
    if (!isValidBotDifficulty(botDifficulty)) {
      return fail('INVALID_SETTINGS', 'Geçersiz bot zorluk seviyesi.');
    }

    const passwordCheck = validateRoomPassword(payload?.password);
    if (!passwordCheck.valid) {
      return fail('INVALID_PASSWORD', passwordCheck.error ?? 'Geçersiz lobi şifresi.');
    }

    const operatorCheck = validateOperatorId(payload?.operatorId);
    if (!operatorCheck.valid) {
      return fail('INVALID_OPERATOR', operatorCheck.error ?? 'Geçersiz operatör seçimi.');
    }

    const lockedWeapon = getLockedWeaponForGameMode(gameMode);
    const weaponId: WeaponId =
      lockedWeapon ??
      (isValidWeaponId(payload?.weaponId)
        ? payload.weaponId
        : DEFAULT_WEAPON_ID);

    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const code = this.generateUniqueRoomCode();
    const now = Date.now();
    const hostPlayer: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: 'red',
      weaponId,
      operatorId: operatorCheck.value,
      isHost: true,
      isBot: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    const room: InternalRoom = {
      code,
      name: nameCheck.value,
      mapId,
      matchMode,
      passwordHash: passwordCheck.value ? hashRoomPassword(passwordCheck.value) : null,
      format,
      endCondition,
      gameMode,
      botDifficulty,
      status: 'waiting',
      hostId: playerId,
      players: new Map([[playerId, hostPlayer]]),
      chatHistory: [],
      createdAt: now,
      createdOrder: ++this.roomSequence,
      engine: null,
      loopTimer: null,
      afkHostTimer: null,
      afkTimedOutHostIds: new Set(),
      lastLoopTimestamp: 0,
      accumulatorMs: 0,
      ticksSinceSnapshot: 0,
    };

    this.rooms.set(code, room);
    this.playerToRoom.set(playerId, code);

    this.pushSystemMessage(room, `${hostPlayer.nickname} lobiyi oluşturdu.`);
    this.emitRoomsChanged();

    return ok({ room: this.toRoomState(room), playerId });
  }

  /**
   * Tek tıkla şifresiz bot maçı oluşturur, oyuncuyu Kırmızı takıma yerleştirir,
   * her iki takımdaki tüm boş yerleri dengeli silah dağılımlı botlarla doldurur ve maçı anında başlatır.
   */
  public createBotMatch(
    playerId: string,
    payload: CreateBotMatchPayload
  ): AckResponse<{ room: RoomState; playerId: string; snapshot: MatchSnapshot }> {
    const nickCheck = validateNickname(payload?.nickname);
    if (!nickCheck.valid) {
      return fail('INVALID_NICKNAME', nickCheck.error ?? 'Geçersiz kullanıcı adı.');
    }

    const mapCheck = validateMapId(payload?.mapId);
    if (!mapCheck.valid) {
      return fail('INVALID_MAP', mapCheck.error ?? 'Geçersiz harita seçimi.');
    }
    const mapId = mapCheck.value;
    const mapDef = getMapDefinition(mapId);

    const format = payload?.format ?? mapDef.defaultFormat;
    if (!isValidMatchFormat(format)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
    }
    if (!isMapSupportedMatchFormat(mapId, format)) {
      return fail('INVALID_SETTINGS', UNSUPPORTED_MAP_FORMAT_MESSAGE);
    }

    const matchMode = payload?.matchMode ?? DEFAULT_MATCH_MODE;
    if (!isValidMatchMode(matchMode)) {
      return fail('INVALID_SETTINGS', 'Geçersiz oyun modu.');
    }

    let endCondition: MatchEndCondition;
    if (payload?.endCondition !== undefined) {
      const endCheck = validateEndConditionForMode(
        matchMode,
        format,
        payload.endCondition
      );
      if (!endCheck.valid) {
        return fail(
          'INVALID_SETTINGS',
          endCheck.error ?? UNSUPPORTED_FORMAT_END_CONDITION_MESSAGE
        );
      }
      endCondition = endCheck.value;
    } else if (matchMode === 'capture_the_flag') {
      endCondition = getDefaultEndConditionForMode('capture_the_flag', format);
    } else {
      endCondition = isFormatSupportedEndCondition(
        format,
        mapDef.defaultEndCondition
      )
        ? mapDef.defaultEndCondition
        : getDefaultEndConditionForFormat(format);
    }

    const gameMode = payload?.gameMode ?? DEFAULT_GAME_MODE;
    if (!isValidGameMode(gameMode)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç varyantı.');
    }

    const botDifficulty = payload?.botDifficulty ?? DEFAULT_BOT_DIFFICULTY;
    if (!isValidBotDifficulty(botDifficulty)) {
      return fail('INVALID_SETTINGS', 'Geçersiz bot zorluk seviyesi.');
    }

    const operatorCheck = validateOperatorId(payload?.operatorId);
    if (!operatorCheck.valid) {
      return fail('INVALID_OPERATOR', operatorCheck.error ?? 'Geçersiz operatör seçimi.');
    }

    const lockedWeapon = getLockedWeaponForGameMode(gameMode);
    const weaponId: WeaponId =
      lockedWeapon ??
      (isValidWeaponId(payload?.weaponId)
        ? payload.weaponId
        : DEFAULT_WEAPON_ID);

    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const rawRoomName = `${nickCheck.value} Bot Maçı`;
    const roomNameCheck = validateRoomName(
      rawRoomName.slice(0, VALIDATION.roomNameMaxLength)
    );
    const roomName = roomNameCheck.valid ? roomNameCheck.value : 'Bot Maçı';

    const code = this.generateUniqueRoomCode();
    const now = Date.now();
    const hostPlayer: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: 'red',
      weaponId,
      operatorId: operatorCheck.value,
      isHost: true,
      isBot: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    const room: InternalRoom = {
      code,
      name: roomName,
      mapId,
      matchMode,
      passwordHash: null,
      format,
      endCondition,
      gameMode,
      botDifficulty,
      status: 'waiting',
      hostId: playerId,
      players: new Map([[playerId, hostPlayer]]),
      chatHistory: [],
      createdAt: now,
      createdOrder: ++this.roomSequence,
      engine: null,
      loopTimer: null,
      afkHostTimer: null,
      afkTimedOutHostIds: new Set(),
      lastLoopTimestamp: 0,
      accumulatorMs: 0,
      ticksSinceSnapshot: 0,
    };

    this.rooms.set(code, room);
    this.playerToRoom.set(playerId, code);

    this.fillEmptyTeamSlotsWithBots(room);
    this.startMatchInternal(room);

    return ok({
      room: this.toRoomState(room),
      playerId,
      snapshot: room.engine!.getSnapshot(),
    });
  }

  public joinRoom(
    playerId: string,
    payload: JoinRoomPayload,
    nowMsOrContext: number | JoinRoomContext = Date.now()
  ): AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }> {
    const nowMs =
      typeof nowMsOrContext === 'number'
        ? nowMsOrContext
        : (nowMsOrContext.nowMs ?? Date.now());
    const rateLimitKey =
      typeof nowMsOrContext === 'number'
        ? playerId
        : (nowMsOrContext.clientIp ?? playerId);

    const nickCheck = validateNickname(payload?.nickname);
    if (!nickCheck.valid) {
      return fail('INVALID_NICKNAME', nickCheck.error ?? 'Geçersiz kullanıcı adı.');
    }

    const operatorCheck = validateOperatorId(payload?.operatorId);
    if (!operatorCheck.valid) {
      return fail('INVALID_OPERATOR', operatorCheck.error ?? 'Geçersiz operatör seçimi.');
    }

    const code = normalizeRoomCode(payload?.code);
    const room = this.rooms.get(code);
    if (!room) {
      return fail('ROOM_NOT_FOUND', 'Bu lobi bulunamadı veya kapatıldı.');
    }

    if (room.players.has(playerId)) {
      return ok({
        room: this.toRoomState(room),
        playerId,
        snapshot: room.engine ? room.engine.getSnapshot() : undefined,
      });
    }

    if (room.passwordHash) {
      if (this.rateLimiter.isPasswordRateLimited(rateLimitKey, code, nowMs)) {
        return fail(
          'RATE_LIMITED',
          'Çok fazla hatalı şifre denemesi yaptın. Lütfen biraz bekleyip tekrar dene.'
        );
      }

      const validPassword = verifyRoomPassword(payload?.password, room.passwordHash);
      if (!validPassword) {
        this.rateLimiter.recordPasswordFailure(rateLimitKey, code, nowMs);
        return fail('INVALID_PASSWORD', 'Lobi şifresi hatalı, lütfen tekrar dene.');
      }

      this.rateLimiter.clearPasswordFailures(rateLimitKey, code);
    }

    const joinPlan = this.planHumanJoin(room);
    if (!joinPlan) {
      return fail('ROOM_FULL', 'Bu lobi dolu.');
    }

    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    const weaponId: WeaponId =
      lockedWeapon ??
      (isValidWeaponId(payload?.weaponId)
        ? payload.weaponId
        : DEFAULT_WEAPON_ID);

    const player: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: joinPlan.role,
      weaponId,
      operatorId: operatorCheck.value,
      isHost: false,
      isBot: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    const isActiveMatch =
      (room.status === 'playing' || room.status === 'overtime') &&
      room.engine !== null;

    if (joinPlan.replacedBot) {
      room.players.delete(joinPlan.replacedBot.id);
    }

    room.players.set(playerId, player);
    this.playerToRoom.set(playerId, code);

    if (isActiveMatch && room.engine) {
      const humanInit: MatchPlayerInit = {
        id: player.id,
        nickname: player.nickname,
        team: player.role,
        weaponId: player.weaponId,
        operatorId: player.operatorId,
        ping: player.ping,
        isBot: false,
      };
      if (joinPlan.replacedBot) {
        room.engine.replacePlayer(joinPlan.replacedBot.id, humanInit);
        this.pushSystemMessage(
          room,
          `${joinPlan.replacedBot.nickname} (BOT) yerine ${player.nickname} maça katıldı.`
        );
      } else {
        room.engine.addPlayer(humanInit);
        const roleLabel =
          player.role === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
        this.pushSystemMessage(
          room,
          `${player.nickname} ${roleLabel} maça katıldı.`
        );
      }
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    } else if (joinPlan.replacedBot) {
      const roleLabel =
        player.role === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
      this.pushSystemMessage(
        room,
        `${joinPlan.replacedBot.nickname} (BOT) yerine ${player.nickname} ${roleLabel} katıldı.`
      );
    } else {
      const roleLabel =
        player.role === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
      this.pushSystemMessage(room, `${player.nickname} ${roleLabel} katıldı.`);
    }

    this.emitRoomState(room);
    this.emitRoomsChanged();

    return ok({
      room: this.toRoomState(room),
      playerId,
      snapshot: room.engine ? room.engine.getSnapshot() : undefined,
    });
  }

  /**
   * Şifresiz, `waiting` veya devam eden (`playing`/`overtime`) durumda, boş yeri veya bot ile değiştirilebilir yeri olan
   * en dolu ve en eski açık odaya katılır. `format` verilmezse müsait herhangi bir açık oda seçilir;
   * verilirse o formata göre filtrelenir. Uygun oda yoksa yeni oda kurmaz, NO_AVAILABLE_ROOM döner.
   */
  public quickMatch(
    playerId: string,
    payload: QuickMatchPayload
  ): AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }> {
    const nickCheck = validateNickname(payload?.nickname);
    if (!nickCheck.valid) {
      return fail('INVALID_NICKNAME', nickCheck.error ?? 'Geçersiz kullanıcı adı.');
    }

    const requestedMapId = payload?.mapId;
    if (requestedMapId !== undefined && !isValidMapId(requestedMapId)) {
      return fail('INVALID_MAP', 'Geçersiz harita seçimi.');
    }

    const format = payload?.format;
    if (format !== undefined) {
      if (!isValidMatchFormat(format)) {
        return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
      }
      const validationMapId = requestedMapId ?? DEFAULT_MAP_ID;
      if (!isMapSupportedMatchFormat(validationMapId, format)) {
        return fail('INVALID_SETTINGS', UNSUPPORTED_MAP_FORMAT_MESSAGE);
      }
    }

    const operatorCheck = validateOperatorId(payload?.operatorId);
    if (!operatorCheck.valid) {
      return fail('INVALID_OPERATOR', operatorCheck.error ?? 'Geçersiz operatör seçimi.');
    }

    const noAvailableRoomMessage =
      format !== undefined
        ? `${format} için şu an uygun açık lobi bulunamadı. Yeni bir lobi oluşturabilirsin.`
        : 'Şu an uygun açık lobi bulunamadı. Yeni bir lobi oluşturabilirsin.';

    const candidates: InternalRoom[] = [];

    for (const room of this.rooms.values()) {
      if (room.passwordHash !== null) continue;
      const isWaiting = room.status === 'waiting';
      const isActiveMatch =
        (room.status === 'playing' || room.status === 'overtime') &&
        room.engine !== null;
      if (!isWaiting && !isActiveMatch) continue;
      if (requestedMapId !== undefined && room.mapId !== requestedMapId) continue;
      if (format !== undefined && room.format !== format) continue;
      if (room.players.has(playerId)) continue;
      // Boş slot VEYA değiştirilebilir bot varsa gerçek oyuncu için uygundur
      const maxActivePlayers = FORMAT_TEAM_CAPACITY[room.format] * 2;
      const humanActiveCount = this.countHumanActivePlayers(room);
      if (humanActiveCount >= maxActivePlayers) continue;
      candidates.push(room);
    }

    if (candidates.length === 0) {
      return fail('NO_AVAILABLE_ROOM', noAvailableRoomMessage);
    }

    candidates.sort((a, b) => {
      const humanDiff =
        this.countHumanActivePlayers(b) - this.countHumanActivePlayers(a);
      if (humanDiff !== 0) return humanDiff;
      const activeDiff = this.countActivePlayers(b) - this.countActivePlayers(a);
      if (activeDiff !== 0) return activeDiff;
      if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
      return a.createdOrder - b.createdOrder;
    });

    const targetRoom = candidates[0];
    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const slotPlan = this.planHumanActiveTeamSlot(targetRoom);
    if (!slotPlan) {
      return fail('NO_AVAILABLE_ROOM', noAvailableRoomMessage);
    }

    const lockedWeapon = getLockedWeaponForGameMode(targetRoom.gameMode);
    const weaponId: WeaponId =
      lockedWeapon ??
      (isValidWeaponId(payload?.weaponId)
        ? payload.weaponId
        : DEFAULT_WEAPON_ID);

    const isActiveMatch =
      (targetRoom.status === 'playing' || targetRoom.status === 'overtime') &&
      targetRoom.engine !== null;

    if (slotPlan.replacedBot) {
      targetRoom.players.delete(slotPlan.replacedBot.id);
    }

    const player: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: slotPlan.team,
      weaponId,
      operatorId: operatorCheck.value,
      isHost: false,
      isBot: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    targetRoom.players.set(playerId, player);
    this.playerToRoom.set(playerId, targetRoom.code);

    const roleLabel = slotPlan.team === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
    if (isActiveMatch && targetRoom.engine) {
      const humanInit: MatchPlayerInit = {
        id: player.id,
        nickname: player.nickname,
        team: player.role,
        weaponId: player.weaponId,
        operatorId: player.operatorId,
        ping: player.ping,
        isBot: false,
      };
      if (slotPlan.replacedBot) {
        targetRoom.engine.replacePlayer(slotPlan.replacedBot.id, humanInit);
        this.pushSystemMessage(
          targetRoom,
          `${slotPlan.replacedBot.nickname} (BOT) yerine ${player.nickname} maça katıldı.`
        );
      } else {
        targetRoom.engine.addPlayer(humanInit);
        this.pushSystemMessage(
          targetRoom,
          `${player.nickname} ${roleLabel} maça katıldı.`
        );
      }
      this.hooks.onMatchSnapshot?.(
        targetRoom.code,
        targetRoom.engine.getSnapshot(),
        { volatile: false }
      );
    } else if (slotPlan.replacedBot) {
      this.pushSystemMessage(
        targetRoom,
        `${slotPlan.replacedBot.nickname} (BOT) yerine ${player.nickname} ${roleLabel} katıldı.`
      );
    } else {
      this.pushSystemMessage(targetRoom, `${player.nickname} ${roleLabel} katıldı.`);
    }

    this.emitRoomState(targetRoom);
    this.emitRoomsChanged();

    return ok({
      room: this.toRoomState(targetRoom),
      playerId,
      snapshot: targetRoom.engine ? targetRoom.engine.getSnapshot() : undefined,
    });
  }

  public leaveRoom(playerId: string): void {
    const code = this.playerToRoom.get(playerId);
    if (!code) return;

    this.playerToRoom.delete(playerId);
    const room = this.rooms.get(code);
    if (!room) return;

    const leaving = room.players.get(playerId);
    if (!leaving) return;

    room.players.delete(playerId);
    room.afkTimedOutHostIds.delete(playerId);

    // Anti-Zombie: Odada hiç gerçek insan kalmadıysa botlar/timerlar durdurulup oda anında kapatılır
    if (this.countHumans(room) === 0) {
      this.destroyRoom(room);
      return;
    }

    this.pushSystemMessage(room, `${leaving.nickname} lobiden ayrıldı.`);

    if (room.hostId === playerId) {
      this.transferHost(room);
      if (room.status === 'finished') {
        this.startAfkHostTimer(room);
      }
    }

    if (room.engine) {
      room.engine.removePlayer(playerId);
      if (room.engine && room.engine.isFinished()) {
        this.stopMatchLoop(room);
        room.status = 'finished';
      }
    }

    this.emitRoomState(room);
    this.emitRoomsChanged();
  }

  public setRole(
    actorId: string,
    role: LobbyRole,
    targetPlayerId?: string
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (!isValidLobbyRole(role)) {
      return fail('INVALID_ROLE', 'Geçersiz rol seçimi.');
    }

    const effectiveTargetId = targetPlayerId ?? actorId;
    if (effectiveTargetId !== actorId && room.hostId !== actorId) {
      return fail('NOT_HOST', 'Başka oyuncuların takımını yalnızca lobi yöneticisi değiştirebilir.');
    }

    const target = room.players.get(effectiveTargetId);
    if (!target) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu lobide bulunamadı.');
    }

    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Maç sırasında takım değiştirilemez.');
    }

    if (target.role === role) {
      return ok({ ok: true });
    }

    const maxPerTeam = FORMAT_TEAM_CAPACITY[room.format];

    if (target.isBot) {
      if (this.countRole(room, role) >= maxPerTeam) {
        return fail('TEAM_FULL', 'Hedef takımda bot için boş yer yok.');
      }
      target.role = role;
      this.emitRoomState(room);
      this.emitRoomsChanged();
      return ok({ ok: true });
    }

    if (this.countRole(room, role) >= maxPerTeam) {
      // Gerçek oyuncu dolu takıma geçerken varsa bir bot yer açar
      const botToReplace = this.pickRemovableBotInTeam(room, role);
      if (!botToReplace) {
        return fail('TEAM_FULL', 'Bu takım dolu.');
      }
      room.players.delete(botToReplace.id);
      const roleLabel = role === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
      this.pushSystemMessage(
        room,
        `${botToReplace.nickname} (BOT) yerine ${target.nickname} ${roleLabel} geçti.`
      );
    }

    target.role = role;
    this.emitRoomState(room);
    this.emitRoomsChanged();
    return ok({ ok: true });
  }

  public addBot(
    actorId: string,
    payload: { team: TeamId; weaponId?: WeaponId }
  ): AckResponse<{ bot: RoomPlayer }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }
    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Bot ekleme yetkisi yalnızca lobi yöneticisindedir.');
    }
    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Botlar yalnızca bekleme lobisinde eklenebilir.');
    }

    const team = payload?.team;
    if (!isValidTeamId(team)) {
      return fail('INVALID_ROLE', 'Geçersiz takım seçimi.');
    }

    if (payload?.weaponId !== undefined && !isValidWeaponId(payload.weaponId)) {
      return fail('INVALID_WEAPON', 'Geçersiz silah seçimi.');
    }

    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    if (
      lockedWeapon &&
      payload?.weaponId !== undefined &&
      payload.weaponId !== lockedWeapon
    ) {
      return fail(
        'INVALID_WEAPON',
        `${GAME_MODE_LABELS[room.gameMode]} sırasında yalnızca ${WEAPONS[lockedWeapon].name} kullanılabilir.`
      );
    }

    const cap = FORMAT_TEAM_CAPACITY[room.format];
    if (this.countRole(room, team) >= cap) {
      return fail('TEAM_FULL', 'Bu takımda bot için boş yer yok.');
    }

    const weaponId =
      lockedWeapon ??
      (payload?.weaponId ?? this.pickBalancedBotWeapon(room, team));
    const bot = this.createBotPlayer(room, team, weaponId);
    room.players.set(bot.id, bot);

    const teamLabel = team === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
    this.pushSystemMessage(room, `${bot.nickname} (BOT) ${teamLabel} eklendi.`);
    this.emitRoomState(room);
    this.emitRoomsChanged();

    return ok({ bot: { ...bot } });
  }

  public removeBot(
    actorId: string,
    botId: string
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }
    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Bot çıkarma yetkisi yalnızca lobi yöneticisindedir.');
    }
    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Botlar yalnızca bekleme lobisinde çıkarılabilir.');
    }

    const bot = room.players.get(botId);
    if (!bot || !bot.isBot) {
      return fail('BOT_NOT_FOUND', 'Belirtilen bot lobide bulunamadı.');
    }

    room.players.delete(botId);
    this.pushSystemMessage(room, `${bot.nickname} (BOT) lobiden çıkarıldı.`);
    this.emitRoomState(room);
    this.emitRoomsChanged();
    return ok({ ok: true });
  }

  public fillBots(actorId: string): AckResponse<{ addedCount: number }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }
    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Bot doldurma yetkisi yalnızca lobi yöneticisindedir.');
    }
    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Botlar yalnızca bekleme lobisinde eklenebilir.');
    }

    const addedCount = this.fillEmptyTeamSlotsWithBots(room);
    if (addedCount > 0) {
      this.pushSystemMessage(
        room,
        `Boş takım yerleri ${addedCount} bot ile dolduruldu.`
      );
      this.emitRoomState(room);
      this.emitRoomsChanged();
    }

    return ok({ addedCount });
  }

  public clearBots(actorId: string): AckResponse<{ removedCount: number }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }
    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Bot temizleme yetkisi yalnızca lobi yöneticisindedir.');
    }
    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Botlar yalnızca bekleme lobisinde temizlenebilir.');
    }

    let removedCount = 0;
    for (const [id, p] of room.players.entries()) {
      if (p.isBot) {
        room.players.delete(id);
        removedCount += 1;
      }
    }

    if (removedCount > 0) {
      this.pushSystemMessage(room, `${removedCount} bot lobiden temizlendi.`);
      this.emitRoomState(room);
      this.emitRoomsChanged();
    }

    return ok({ removedCount });
  }

  public selectLobbyWeapon(
    playerId: string,
    weaponId: WeaponId
  ): AckResponse<{ weaponId: WeaponId }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (room.status !== 'waiting') {
      return fail(
        'INVALID_STATE',
        'Lobi silah seçimi yalnızca bekleme lobisinde kullanılabilir.'
      );
    }

    if (!isValidWeaponId(weaponId)) {
      return fail('INVALID_WEAPON', 'Geçersiz silah seçimi.');
    }

    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    if (lockedWeapon && weaponId !== lockedWeapon) {
      return fail(
        'INVALID_WEAPON',
        `${GAME_MODE_LABELS[room.gameMode]} sırasında yalnızca ${WEAPONS[lockedWeapon].name} seçilebilir.`
      );
    }

    const player = room.players.get(playerId);
    if (!player) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu lobide bulunamadı.');
    }

    player.weaponId = weaponId;
    this.emitRoomState(room);
    return ok({ weaponId });
  }

  public selectLobbyOperator(
    playerId: string,
    operatorId: OperatorId
  ): AckResponse<{ operatorId: OperatorId }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (!isValidOperatorId(operatorId)) {
      return fail('INVALID_OPERATOR', 'Geçersiz operatör seçimi.');
    }

    const player = room.players.get(playerId);
    if (!player) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu lobide bulunamadı.');
    }

    player.operatorId = operatorId;
    if (room.engine && room.engine.setPlayerOperator(playerId, operatorId)) {
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    }
    this.emitRoomState(room);
    return ok({ operatorId });
  }

  public updateSettings(
    actorId: string,
    payload: UpdateRoomSettingsPayload
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Lobi ayarlarını yalnızca lobi yöneticisi değiştirebilir.');
    }

    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Maç devam ederken lobi ayarları değiştirilemez.');
    }

    let nextName = room.name;
    if (payload.roomName !== undefined) {
      const check = validateRoomName(payload.roomName);
      if (!check.valid) {
        return fail('INVALID_ROOM_NAME', check.error ?? 'Geçersiz lobi adı.');
      }
      nextName = check.value;
    }

    let nextMapId = room.mapId;
    if (payload.mapId !== undefined) {
      if (!isValidMapId(payload.mapId)) {
        return fail('INVALID_MAP', 'Geçersiz harita seçimi.');
      }
      nextMapId = payload.mapId;
    }
    const nextMapDef = getMapDefinition(nextMapId);

    let nextFormat = room.format;
    if (payload.format !== undefined) {
      if (!isValidMatchFormat(payload.format)) {
        return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
      }
      if (!isMapSupportedMatchFormat(nextMapId, payload.format)) {
        return fail('INVALID_SETTINGS', UNSUPPORTED_MAP_FORMAT_MESSAGE);
      }
      nextFormat = payload.format;
    } else if (
      payload.mapId !== undefined &&
      !isMapSupportedMatchFormat(nextMapId, nextFormat)
    ) {
      nextFormat = nextMapDef.defaultFormat;
    }

    let nextMatchMode = room.matchMode;
    if (payload.matchMode !== undefined) {
      if (!isValidMatchMode(payload.matchMode)) {
        return fail('INVALID_SETTINGS', 'Geçersiz oyun modu.');
      }
      nextMatchMode = payload.matchMode;
    }

    let nextEndCondition = room.endCondition;
    if (payload.endCondition !== undefined) {
      const endCheck = validateEndConditionForMode(
        nextMatchMode,
        nextFormat,
        payload.endCondition
      );
      if (!endCheck.valid) {
        return fail(
          'INVALID_SETTINGS',
          endCheck.error ?? UNSUPPORTED_FORMAT_END_CONDITION_MESSAGE
        );
      }
      nextEndCondition = endCheck.value;
    } else if (
      !isModeSupportedEndCondition(nextMatchMode, nextFormat, nextEndCondition)
    ) {
      if (nextMatchMode === 'capture_the_flag') {
        nextEndCondition = getDefaultEndConditionForMode(
          'capture_the_flag',
          nextFormat
        );
      } else {
        nextEndCondition = isModeSupportedEndCondition(
          'team_deathmatch',
          nextFormat,
          nextMapDef.defaultEndCondition
        )
          ? nextMapDef.defaultEndCondition
          : getDefaultEndConditionForMode('team_deathmatch', nextFormat);
      }
    }

    let nextGameMode = room.gameMode;
    if (payload.gameMode !== undefined) {
      if (!isValidGameMode(payload.gameMode)) {
        return fail('INVALID_SETTINGS', 'Geçersiz maç varyantı.');
      }
      nextGameMode = payload.gameMode;
    }

    let nextBotDifficulty = room.botDifficulty;
    if (payload.botDifficulty !== undefined) {
      if (!isValidBotDifficulty(payload.botDifficulty)) {
        return fail('INVALID_SETTINGS', 'Geçersiz bot zorluk seviyesi.');
      }
      nextBotDifficulty = payload.botDifficulty;
    }

    const nextCap = FORMAT_TEAM_CAPACITY[nextFormat];
    if (this.countHumans(room) > nextCap * 2) {
      return fail(
        'INVALID_STATE',
        'Bu format için lobide çok fazla oyuncu var. Önce oyuncu sayısını azaltın.'
      );
    }

    room.mapId = nextMapId;
    room.matchMode = nextMatchMode;
    room.name = nextName;
    room.format = nextFormat;
    room.endCondition = nextEndCondition;
    room.gameMode = nextGameMode;
    room.botDifficulty = nextBotDifficulty;

    // Kısıtlı varyanta (Pompalı Modu / Sniper Modu) geçildiyse odadaki tüm oyuncuların ve botların silahı kilitlenir
    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    if (lockedWeapon) {
      for (const p of room.players.values()) {
        p.weaponId = lockedWeapon;
      }
    }

    // Format küçüldüyse:
    // (a) Önce taşan takımlardaki fazla botları (en son eklenenden başlayarak) odadan çıkar
    const cap = FORMAT_TEAM_CAPACITY[room.format];
    for (const team of ['red', 'blue'] as const) {
      const members = this.getTeamMembersSorted(room, team);
      if (members.length > cap) {
        let overflow = members.length - cap;
        const removableBots = members
          .filter((p) => p.isBot)
          .sort((a, b) => b.joinedAt - a.joinedAt);
        for (let i = 0; i < removableBots.length && overflow > 0; i += 1) {
          const bot = removableBots[i];
          room.players.delete(bot.id);
          overflow -= 1;
          this.pushSystemMessage(
            room,
            `${bot.nickname} (BOT) format değişikliği nedeniyle çıkarıldı.`
          );
        }
      }
    }

    // (b) Hâlâ bir takımda taşan gerçek oyuncu varsa karşı takımdaki boş slota veya bot yerine taşı
    for (const team of ['red', 'blue'] as const) {
      const members = this.getTeamMembersSorted(room, team);
      if (members.length > cap) {
        let overflow = members.length - cap;
        const otherTeam: TeamId = team === 'red' ? 'blue' : 'red';
        const targetTeamLabel = otherTeam === 'red' ? 'Kırmızı' : 'Mavi';
        const movableHumans = members
          .filter((p) => !p.isBot)
          .sort(
            (a, b) =>
              Number(a.isHost) - Number(b.isHost) || b.joinedAt - a.joinedAt
          );
        for (let i = 0; i < movableHumans.length && overflow > 0; i += 1) {
          const human = movableHumans[i];
          if (this.countRole(room, otherTeam) >= cap) {
            const botToReplace = this.pickRemovableBotInTeam(room, otherTeam);
            if (botToReplace) {
              room.players.delete(botToReplace.id);
              this.pushSystemMessage(
                room,
                `${botToReplace.nickname} (BOT) format değişikliği nedeniyle çıkarıldı.`
              );
            }
          }
          human.role = otherTeam;
          overflow -= 1;
          this.pushSystemMessage(
            room,
            `${human.nickname} format değişikliği nedeniyle ${targetTeamLabel} takıma taşındı.`
          );
        }
      }
    }

    this.pushSystemMessage(room, 'Lobi ayarları güncellendi.');
    this.emitRoomState(room);
    this.emitRoomsChanged();
    return ok({ ok: true });
  }

  public kickPlayer(
    actorId: string,
    targetPlayerId: string
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Oyuncu çıkarma yetkisi yalnızca lobi yöneticisindedir.');
    }

    if (actorId === targetPlayerId) {
      return fail('INVALID_STATE', 'Kendini lobiden çıkaramazsın.');
    }

    const target = room.players.get(targetPlayerId);
    if (!target) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu lobide bulunamadı.');
    }

    room.players.delete(targetPlayerId);
    room.afkTimedOutHostIds.delete(targetPlayerId);
    if (!target.isBot) {
      this.playerToRoom.delete(targetPlayerId);
    }

    if (this.countHumans(room) === 0) {
      this.destroyRoom(room);
      return ok({ ok: true });
    }

    if (room.engine) {
      room.engine.removePlayer(targetPlayerId);
      if (room.engine && room.engine.isFinished()) {
        this.stopMatchLoop(room);
        room.status = 'finished';
      }
    }

    const reason = 'Lobi yöneticisi tarafından lobiden çıkarıldın.';
    const displayName = target.isBot ? `${target.nickname} (BOT)` : target.nickname;
    this.pushSystemMessage(room, `${displayName} lobiden çıkarıldı.`);
    if (!target.isBot) {
      this.hooks.onPlayerKicked?.(targetPlayerId, room.code, reason);
    }

    this.emitRoomState(room);
    this.emitRoomsChanged();
    return ok({ ok: true });
  }

  public sendChatMessage(
    playerId: string,
    rawMessage: string
  ): AckResponse<{ chatMessage: ChatMessage }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    const player = room.players.get(playerId);
    if (!player) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu lobide bulunamadı.');
    }

    const check = validateChatMessage(rawMessage);
    if (!check.valid) {
      return fail('INVALID_MESSAGE', check.error ?? 'Geçersiz mesaj.');
    }

    const chatMessage: ChatMessage = {
      id: `msg_${++this.chatSequence}`,
      senderId: player.id,
      senderName: player.nickname,
      senderRole: player.role,
      message: check.value,
      timestamp: Date.now(),
      isSystem: false,
    };

    room.chatHistory.push(chatMessage);
    if (room.chatHistory.length > VALIDATION.chatHistoryLimit) {
      room.chatHistory.shift();
    }

    this.emitRoomState(room);
    return ok({ chatMessage });
  }

  public startMatch(actorId: string): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Maçı yalnızca lobi yöneticisi başlatabilir.');
    }

    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Maç zaten başlamış durumda.');
    }

    const redCount = this.countRole(room, 'red');
    const blueCount = this.countRole(room, 'blue');
    if (redCount < 1 || blueCount < 1) {
      return fail(
        'INSUFFICIENT_PLAYERS',
        'Başlamak için her iki takımda en az 1 oyuncu gerekir.'
      );
    }

    this.startMatchInternal(room);
    return ok({ ok: true });
  }

  private startMatchInternal(room: InternalRoom): void {
    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    const activePlayers: MatchPlayerInit[] = [];
    for (const p of room.players.values()) {
      if (p.role === 'red' || p.role === 'blue') {
        activePlayers.push({
          id: p.id,
          nickname: p.nickname,
          team: p.role,
          weaponId: lockedWeapon ?? p.weaponId,
          operatorId: p.operatorId,
          ping: p.isBot ? 0 : p.ping,
          isBot: p.isBot,
        });
      }
    }

    const roomCode = room.code;
    this.clearAfkHostTimer(room);
    room.afkTimedOutHostIds.clear();
    room.status = 'playing';
    room.engine = new MatchEngine({
      mapId: room.mapId,
      matchMode: room.matchMode,
      format: room.format,
      endCondition: room.endCondition,
      gameMode: room.gameMode,
      botDifficulty: room.botDifficulty,
      players: activePlayers,
      hooks: {
        onShot: (event) => this.hooks.onMatchShot?.(roomCode, event),
        onMelee: (event) => this.hooks.onMatchMelee?.(roomCode, event),
        onGrenadeExplode: (event) => {
          this.hooks.onMatchGrenadeExplode?.(roomCode, event);
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
        },
        onHeal: (event) => {
          this.hooks.onMatchHeal?.(roomCode, event);
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
        },
        onHitConfirm: (shooterId, event) =>
          this.hooks.onMatchHitConfirm?.(shooterId, event),
        onDamageTaken: (victimId, event) =>
          this.hooks.onMatchDamageTaken?.(victimId, event),
        onKillFeed: (event) => {
          this.hooks.onMatchKillFeed?.(roomCode, event);
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
        },
        onCtfEvent: (event) => {
          this.hooks.onMatchCtfEvent?.(roomCode, event);
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
        },
        onOvertime: (event) => {
          room.status = 'overtime';
          this.hooks.onMatchOvertime?.(roomCode, event);
          this.emitRoomState(room);
          this.emitRoomsChanged();
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
        },
        onMatchEnded: (event) => {
          this.stopMatchLoop(room);
          room.status = 'finished';
          room.afkTimedOutHostIds.clear();
          if (room.engine) {
            this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
              volatile: false,
            });
          }
          this.hooks.onMatchEnded?.(roomCode, event);
          this.emitRoomState(room);
          this.emitRoomsChanged();
          this.startAfkHostTimer(room);
        },
      },
    });

    this.pushSystemMessage(room, 'Maç başladı! İyi oyunlar.');
    this.emitRoomState(room);
    this.emitRoomsChanged();
    this.hooks.onMatchSnapshot?.(roomCode, room.engine.getSnapshot(), {
      volatile: false,
    });

    if (this.enableGameLoop) {
      this.startMatchLoop(room);
    }
  }

  public returnToLobby(actorId: string): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir lobide değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Lobiye dönüşü yalnızca lobi yöneticisi başlatabilir.');
    }

    if (
      room.status !== 'playing' &&
      room.status !== 'overtime' &&
      room.status !== 'finished'
    ) {
      return fail('INVALID_STATE', 'Lobi zaten bekleme durumunda.');
    }

    const wasActiveMatch = room.status === 'playing' || room.status === 'overtime';
    this.transitionRoomToLobby(
      room,
      wasActiveMatch
        ? 'Lobi yöneticisi maçı sonlandırıp bekleme lobisine döndü.'
        : 'Maç bekleme lobisine döndü.'
    );
    return ok({ ok: true });
  }

  public handlePlayerInput(playerId: string, rawInput: unknown): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) return;
    room.engine.enqueueInput(playerId, rawInput);
  }

  public handlePlayerShoot(playerId: string, rawPacket: unknown): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) return;
    room.engine.handleShoot(playerId, rawPacket, Date.now());
  }

  public handlePlayerReload(playerId: string): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) {
      return fail('INVALID_STATE', 'Aktif bir maçta değilsin.');
    }
    return room.engine.handleReload(playerId, Date.now());
  }

  public handlePlayerSwitchSlot(
    playerId: string,
    slot: EquipmentSlot
  ): AckResponse<{ slot: EquipmentSlot }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) {
      return fail('INVALID_STATE', 'Aktif bir maçta değilsin.');
    }
    const result = room.engine.switchSlot(playerId, slot, Date.now());
    if (result.ok) {
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    }
    return result;
  }

  public handlePlayerHeal(playerId: string): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) {
      return fail('INVALID_STATE', 'Aktif bir maçta değilsin.');
    }
    return room.engine.handleHeal(playerId, Date.now());
  }

  public handlePlayerMelee(playerId: string, rawPacket: unknown): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) return;
    room.engine.handleMelee(playerId, rawPacket, Date.now());
  }

  public handlePlayerThrowGrenade(playerId: string, rawPacket: unknown): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) return;
    const thrown = room.engine.handleThrowGrenade(playerId, rawPacket, Date.now());
    if (thrown) {
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    }
  }

  public handlePlayerSelectWeapon(
    playerId: string,
    weaponId: WeaponId
  ): AckResponse<{ weaponId: WeaponId }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) {
      return fail('INVALID_STATE', 'Aktif bir maçta değilsin.');
    }
    const result = room.engine.selectWeapon(playerId, weaponId);
    if (result.ok) {
      const lobbyPlayer = room.players.get(playerId);
      if (lobbyPlayer) {
        lobbyPlayer.weaponId = weaponId;
      }
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    }
    return result;
  }

  public handlePlayerDeploy(
    playerId: string,
    weaponId?: WeaponId
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room || !room.engine) {
      return fail('INVALID_STATE', 'Aktif bir maçta değilsin.');
    }
    const result = room.engine.deploy(playerId, weaponId);
    if (result.ok) {
      if (weaponId && isValidWeaponId(weaponId)) {
        const lobbyPlayer = room.players.get(playerId);
        if (lobbyPlayer) {
          lobbyPlayer.weaponId = weaponId;
        }
      }
      this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(), {
        volatile: false,
      });
    }
    return result;
  }

  public updatePlayerPing(playerId: string, ping: number): void {
    const room = this.getRoomForPlayer(playerId);
    if (!room) return;
    const player = room.players.get(playerId);
    if (!player) return;
    const sanitized = Math.max(0, Math.min(999, Math.round(ping)));
    player.ping = sanitized;
    room.engine?.updatePlayerPing(playerId, sanitized);
  }

  public dispose(): void {
    for (const room of this.rooms.values()) {
      this.stopMatchLoop(room);
      this.clearAfkHostTimer(room);
      room.engine = null;
    }
    this.rooms.clear();
    this.playerToRoom.clear();
  }

  private startMatchLoop(room: InternalRoom): void {
    this.stopMatchLoop(room);
    room.lastLoopTimestamp = Date.now();
    room.accumulatorMs = 0;
    room.ticksSinceSnapshot = 0;

    room.loopTimer = setInterval(() => {
      if (!room.engine || room.engine.isFinished()) {
        this.stopMatchLoop(room);
        return;
      }

      const now = Date.now();
      const deltaMs = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, now - room.lastLoopTimestamp));
      room.lastLoopTimestamp = now;
      room.accumulatorMs += deltaMs;

      let simTimeMs = now - room.accumulatorMs;
      while (room.accumulatorMs >= TICK_MS) {
        room.accumulatorMs -= TICK_MS;
        simTimeMs += TICK_MS;
        room.engine.step(SERVER_TICK_DT, Math.round(simTimeMs));
        room.ticksSinceSnapshot += 1;

        if (room.engine.isFinished()) {
          this.stopMatchLoop(room);
          return;
        }
      }

      if (room.ticksSinceSnapshot >= SNAPSHOT_TICK_INTERVAL) {
        room.ticksSinceSnapshot = 0;
        this.hooks.onMatchSnapshot?.(room.code, room.engine.getSnapshot(now), {
          volatile: true,
        });
      }
    }, 8);
  }

  private stopMatchLoop(room: InternalRoom): void {
    if (room.loopTimer !== null) {
      clearInterval(room.loopTimer);
      room.loopTimer = null;
    }
  }

  private startAfkHostTimer(room: InternalRoom): void {
    this.clearAfkHostTimer(room);
    if (room.status !== 'finished' || room.players.size === 0) {
      return;
    }

    const roomCode = room.code;
    room.afkHostTimer = setTimeout(() => {
      this.handleAfkHostTimeout(roomCode);
    }, this.afkHostTimeoutMs);
  }

  private clearAfkHostTimer(room: InternalRoom): void {
    if (room.afkHostTimer !== null) {
      clearTimeout(room.afkHostTimer);
      room.afkHostTimer = null;
    }
  }

  private handleAfkHostTimeout(roomCode: string): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    room.afkHostTimer = null;
    if (room.status !== 'finished') {
      return;
    }

    room.afkTimedOutHostIds.add(room.hostId);

    const candidates = Array.from(room.players.values())
      .filter(
        (p) => !p.isBot && p.id !== room.hostId && !room.afkTimedOutHostIds.has(p.id)
      )
      .sort((a, b) => a.joinedAt - b.joinedAt);

    if (candidates.length > 0) {
      const previousHost = room.players.get(room.hostId);
      const nextHost = candidates[0];
      for (const p of room.players.values()) {
        p.isHost = p.id === nextHost.id;
      }
      room.hostId = nextHost.id;

      const prevLabel = previousHost ? ` (${previousHost.nickname})` : '';
      this.pushSystemMessage(
        room,
        `Host${prevLabel} ${AFK_HOST_TIMEOUT_SECONDS} sn işlem yapmadığı için yetki ${nextHost.nickname} oyuncusuna devredildi.`
      );
      this.emitRoomState(room);
      this.emitRoomsChanged();
      this.startAfkHostTimer(room);
      return;
    }

    this.transitionRoomToLobby(
      room,
      `Host ${AFK_HOST_TIMEOUT_SECONDS} sn içinde işlem yapmadığı için maç otomatik olarak bekleme lobisine döndü.`
    );
  }

  private transitionRoomToLobby(room: InternalRoom, systemMessage: string): void {
    this.stopMatchLoop(room);
    this.clearAfkHostTimer(room);
    room.afkTimedOutHostIds.clear();
    room.engine = null;
    room.status = 'waiting';
    this.pushSystemMessage(room, systemMessage);
    this.emitRoomState(room);
    this.emitRoomsChanged();
  }

  private getRoomForPlayer(playerId: string): InternalRoom | null {
    const code = this.playerToRoom.get(playerId);
    if (!code) return null;
    return this.rooms.get(code) ?? null;
  }

  private destroyRoom(room: InternalRoom): void {
    this.stopMatchLoop(room);
    this.clearAfkHostTimer(room);
    room.engine = null;
    for (const p of room.players.values()) {
      if (!p.isBot) {
        this.playerToRoom.delete(p.id);
      }
    }
    room.players.clear();
    this.rooms.delete(room.code);
    this.rateLimiter.clearRoomPasswordFailures(room.code);
    this.emitRoomsChanged();
  }

  private transferHost(room: InternalRoom): void {
    let nextHost: RoomPlayer | null = null;
    for (const candidate of room.players.values()) {
      candidate.isHost = false;
      if (candidate.isBot) continue;
      if (!nextHost || candidate.joinedAt < nextHost.joinedAt) {
        nextHost = candidate;
      }
    }
    if (nextHost) {
      nextHost.isHost = true;
      room.hostId = nextHost.id;
      this.pushSystemMessage(room, `Host yetkisi ${nextHost.nickname} oyuncusuna geçti.`);
    }
  }

  private createBotPlayer(
    room: InternalRoom,
    team: TeamId,
    weaponId: WeaponId
  ): RoomPlayer {
    return {
      id: `bot_${++this.botSequence}`,
      nickname: this.pickBotName(room),
      role: team,
      weaponId,
      operatorId: this.pickRandomBotOperator(),
      isHost: false,
      isBot: true,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };
  }

  private pickRandomBotOperator(): OperatorId {
    return OPERATOR_IDS[randomInt(0, OPERATOR_IDS.length)];
  }

  private pickBotName(room: InternalRoom): string {
    const used = new Set<string>();
    for (const p of room.players.values()) {
      used.add(p.nickname.toLocaleLowerCase('tr'));
    }
    for (let i = 0; i < BOT_NAME_POOL.length; i += 1) {
      const candidate = BOT_NAME_POOL[(this.botSequence + i) % BOT_NAME_POOL.length];
      if (!used.has(candidate.toLocaleLowerCase('tr'))) {
        return candidate;
      }
    }
    return `Bot${this.botSequence + 1}`;
  }

  private pickBalancedBotWeapon(room: InternalRoom, team: TeamId): WeaponId {
    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    if (lockedWeapon) {
      return lockedWeapon;
    }
    const counts: Record<WeaponId, number> = {
      rifle: 0,
      smg: 0,
      shotgun: 0,
      sniper: 0,
    };
    for (const p of room.players.values()) {
      if (p.role === team) {
        counts[p.weaponId] += 1;
      }
    }
    const preferredOrder: readonly WeaponId[] = ['rifle', 'smg', 'shotgun', 'sniper'];
    let bestCount = Infinity;
    for (const w of preferredOrder) {
      if (counts[w] < bestCount) {
        bestCount = counts[w];
      }
    }
    const leastUsed = preferredOrder.filter((w) => counts[w] === bestCount);
    const bestWeapon =
      leastUsed.length > 0
        ? leastUsed[randomInt(0, leastUsed.length)]
        : DEFAULT_WEAPON_ID;
    return WEAPON_IDS.includes(bestWeapon) ? bestWeapon : DEFAULT_WEAPON_ID;
  }

  private fillEmptyTeamSlotsWithBots(room: InternalRoom): number {
    const cap = FORMAT_TEAM_CAPACITY[room.format];
    let added = 0;
    for (const team of ['red', 'blue'] as const) {
      let count = this.countRole(room, team);
      while (count < cap) {
        const weaponId = this.pickBalancedBotWeapon(room, team);
        const bot = this.createBotPlayer(room, team, weaponId);
        room.players.set(bot.id, bot);
        count += 1;
        added += 1;
      }
    }
    return added;
  }

  private pickRemovableBotInTeam(
    room: InternalRoom,
    team: TeamId
  ): RoomPlayer | null {
    let newest: RoomPlayer | null = null;
    for (const p of room.players.values()) {
      if (p.isBot && p.role === team) {
        if (!newest || p.joinedAt > newest.joinedAt) {
          newest = p;
        }
      }
    }
    return newest;
  }

  private pickTeamWithMostBots(
    room: InternalRoom
  ): { team: TeamId; replacedBot: RoomPlayer } | null {
    let redBots = 0;
    let blueBots = 0;
    let redHumans = 0;
    let blueHumans = 0;

    for (const p of room.players.values()) {
      if (p.role === 'red') {
        if (p.isBot) redBots += 1;
        else redHumans += 1;
      } else if (p.role === 'blue') {
        if (p.isBot) blueBots += 1;
        else blueHumans += 1;
      }
    }

    if (redBots === 0 && blueBots === 0) {
      return null;
    }

    let chosenTeam: TeamId;
    if (redBots !== blueBots) {
      chosenTeam = redBots > blueBots ? 'red' : 'blue';
    } else if (redHumans !== blueHumans) {
      chosenTeam = redHumans < blueHumans ? 'red' : 'blue';
    } else {
      chosenTeam = 'blue';
    }

    const bot = this.pickRemovableBotInTeam(room, chosenTeam);
    if (!bot) return null;
    return { team: chosenTeam, replacedBot: bot };
  }

  private pickActiveTeamRole(room: InternalRoom): TeamId | null {
    const cap = FORMAT_TEAM_CAPACITY[room.format];
    const redCount = this.countRole(room, 'red');
    const blueCount = this.countRole(room, 'blue');

    if (blueCount < cap && blueCount <= redCount) {
      return 'blue';
    }
    if (redCount < cap) {
      return 'red';
    }
    if (blueCount < cap) {
      return 'blue';
    }
    return null;
  }

  private planHumanActiveTeamSlot(
    room: InternalRoom
  ): { team: TeamId; replacedBot: RoomPlayer | null } | null {
    const emptyTeam = this.pickActiveTeamRole(room);
    if (emptyTeam) {
      return { team: emptyTeam, replacedBot: null };
    }
    const botReplacement = this.pickTeamWithMostBots(room);
    if (botReplacement) {
      return {
        team: botReplacement.team,
        replacedBot: botReplacement.replacedBot,
      };
    }
    return null;
  }

  private planHumanJoin(
    room: InternalRoom
  ): { role: LobbyRole; replacedBot: RoomPlayer | null } | null {
    if (room.status === 'finished') {
      return null;
    }

    // Hem waiting hem de playing/overtime durumunda boş slot veya bot varsa gerçek oyuncu maça/takıma girer
    const teamSlot = this.planHumanActiveTeamSlot(room);
    if (teamSlot) {
      return { role: teamSlot.team, replacedBot: teamSlot.replacedBot };
    }

    return null;
  }

  private countActivePlayers(room: InternalRoom): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (p.role === 'red' || p.role === 'blue') count += 1;
    }
    return count;
  }

  private countHumanActivePlayers(room: InternalRoom): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (!p.isBot && (p.role === 'red' || p.role === 'blue')) count += 1;
    }
    return count;
  }

  private countHumans(room: InternalRoom): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (!p.isBot) count += 1;
    }
    return count;
  }

  private countBots(room: InternalRoom): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (p.isBot) count += 1;
    }
    return count;
  }

  private countRole(room: InternalRoom, role: LobbyRole): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (p.role === role) count += 1;
    }
    return count;
  }

  private getTeamMembersSorted(room: InternalRoom, team: TeamId): RoomPlayer[] {
    const members: RoomPlayer[] = [];
    for (const p of room.players.values()) {
      if (p.role === team) members.push(p);
    }
    return members.sort((a, b) => a.joinedAt - b.joinedAt);
  }

  private pushSystemMessage(room: InternalRoom, message: string): void {
    room.chatHistory.push({
      id: `sys_${++this.chatSequence}`,
      senderId: null,
      senderName: 'Sistem',
      senderRole: 'system',
      message,
      timestamp: Date.now(),
      isSystem: true,
    });
    if (room.chatHistory.length > VALIDATION.chatHistoryLimit) {
      room.chatHistory.shift();
    }
  }

  private generateUniqueRoomCode(): string {
    for (let attempt = 0; attempt < 64; attempt += 1) {
      let code = '';
      for (let i = 0; i < VALIDATION.roomCodeLength; i += 1) {
        code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Benzersiz lobi kodu üretilemedi.');
  }

  private toRoomSummary(room: InternalRoom): RoomSummary {
    const redCount = this.countRole(room, 'red');
    const blueCount = this.countRole(room, 'blue');
    const humanCount = this.countHumans(room);
    const botCount = this.countBots(room);
    const maxPlayers = FORMAT_TEAM_CAPACITY[room.format] * 2;
    const host = room.players.get(room.hostId);

    return {
      code: room.code,
      name: room.name,
      mapId: room.mapId,
      matchMode: room.matchMode,
      format: room.format,
      endCondition: room.endCondition,
      gameMode: room.gameMode,
      status: room.status,
      hasPassword: room.passwordHash !== null,
      hostName: host?.nickname ?? '',
      playerCount: redCount + blueCount,
      humanCount,
      botCount,
      botDifficulty: room.botDifficulty,
      maxPlayers,
      redCount,
      blueCount,
      createdAt: room.createdAt,
    };
  }

  private toRoomState(room: InternalRoom): RoomState {
    const players = Array.from(room.players.values())
      .map((p) => ({ ...p }))
      .sort((a, b) => a.joinedAt - b.joinedAt);

    return {
      code: room.code,
      name: room.name,
      mapId: room.mapId,
      matchMode: room.matchMode,
      format: room.format,
      endCondition: room.endCondition,
      gameMode: room.gameMode,
      botDifficulty: room.botDifficulty,
      status: room.status,
      hasPassword: room.passwordHash !== null,
      hostId: room.hostId,
      maxTeamSize: FORMAT_TEAM_CAPACITY[room.format],
      players,
      chat: room.chatHistory.map((m) => ({ ...m })),
      createdAt: room.createdAt,
    };
  }

  private emitRoomsChanged(): void {
    this.hooks.onRoomsChanged?.(this.listRooms());
  }

  private emitRoomState(room: InternalRoom): void {
    this.hooks.onRoomStateChanged?.(room.code, this.toRoomState(room));
  }
}
