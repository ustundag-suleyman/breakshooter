import { randomInt } from 'node:crypto';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  DEFAULT_MATCH_END_CONDITION,
  DEFAULT_MATCH_FORMAT,
  DEFAULT_WEAPON_ID,
  FORMAT_TEAM_CAPACITY,
  ROOM_CODE_ALPHABET,
  SERVER_TICK_DT,
  SNAPSHOT_TICK_INTERVAL,
  VALIDATION,
  isValidLobbyRole,
  isValidMatchEndCondition,
  isValidMatchFormat,
  isValidWeaponId,
  normalizeRoomCode,
  validateChatMessage,
  validateNickname,
  validateRoomName,
  validateRoomPassword,
  type AckResponse,
  type ChatMessage,
  type CreateRoomPayload,
  type EquipmentSlot,
  type ErrorCode,
  type JoinRoomPayload,
  type LobbyRole,
  type MatchDamageTakenEvent,
  type MatchEndCondition,
  type MatchEndedEvent,
  type MatchFormat,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchHitConfirmEvent,
  type MatchKillFeedEvent,
  type MatchMeleeEvent,
  type MatchOvertimeEvent,
  type MatchShotEvent,
  type MatchSnapshot,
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
  passwordHash: PasswordHash | null;
  format: MatchFormat;
  endCondition: MatchEndCondition;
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
      return fail('INVALID_ROOM_NAME', nameCheck.error ?? 'Geçersiz oda adı.');
    }

    const format = payload?.format ?? DEFAULT_MATCH_FORMAT;
    if (!isValidMatchFormat(format)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
    }

    const endCondition = payload?.endCondition ?? DEFAULT_MATCH_END_CONDITION;
    if (!isValidMatchEndCondition(endCondition)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç bitiş koşulu.');
    }

    const passwordCheck = validateRoomPassword(payload?.password);
    if (!passwordCheck.valid) {
      return fail('INVALID_PASSWORD', passwordCheck.error ?? 'Geçersiz oda şifresi.');
    }

    const weaponId: WeaponId = isValidWeaponId(payload?.weaponId)
      ? payload.weaponId
      : DEFAULT_WEAPON_ID;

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
      isHost: true,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    const room: InternalRoom = {
      code,
      name: nameCheck.value,
      passwordHash: passwordCheck.value ? hashRoomPassword(passwordCheck.value) : null,
      format,
      endCondition,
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

    this.pushSystemMessage(room, `${hostPlayer.nickname} odayı oluşturdu.`);
    this.emitRoomsChanged();

    return ok({ room: this.toRoomState(room), playerId });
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

    const code = normalizeRoomCode(payload?.code);
    const room = this.rooms.get(code);
    if (!room) {
      return fail('ROOM_NOT_FOUND', 'Bu oda bulunamadı veya kapatıldı.');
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
        return fail('INVALID_PASSWORD', 'Oda şifresi hatalı, lütfen tekrar dene.');
      }

      this.rateLimiter.clearPasswordFailures(rateLimitKey, code);
    }

    const assignedRole = this.pickJoinRole(room);
    if (!assignedRole) {
      return fail('ROOM_FULL', 'Oda kapasitesi tamamen dolu.');
    }

    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const weaponId: WeaponId = isValidWeaponId(payload?.weaponId)
      ? payload.weaponId
      : DEFAULT_WEAPON_ID;

    const player: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: assignedRole,
      weaponId,
      isHost: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    room.players.set(playerId, player);
    this.playerToRoom.set(playerId, code);

    const roleLabel =
      assignedRole === 'red'
        ? 'Kırmızı takıma'
        : assignedRole === 'blue'
          ? 'Mavi takıma'
          : 'izleyici olarak';
    this.pushSystemMessage(room, `${player.nickname} ${roleLabel} katıldı.`);

    this.emitRoomState(room);
    this.emitRoomsChanged();

    return ok({
      room: this.toRoomState(room),
      playerId,
      snapshot: room.engine ? room.engine.getSnapshot() : undefined,
    });
  }

  /**
   * Şifresiz, `waiting` durumunda, seçilen formatta aktif oyuncu boşluğu olan
   * en dolu ve en eski odaya katılır. Uygun oda yoksa yeni oda kurmaz, NO_AVAILABLE_ROOM döner.
   */
  public quickMatch(
    playerId: string,
    payload: QuickMatchPayload
  ): AckResponse<{ room: RoomState; playerId: string }> {
    const nickCheck = validateNickname(payload?.nickname);
    if (!nickCheck.valid) {
      return fail('INVALID_NICKNAME', nickCheck.error ?? 'Geçersiz kullanıcı adı.');
    }

    const format = payload?.format;
    if (!isValidMatchFormat(format)) {
      return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
    }

    const maxActivePlayers = FORMAT_TEAM_CAPACITY[format] * 2;
    const candidates: InternalRoom[] = [];

    for (const room of this.rooms.values()) {
      if (room.passwordHash !== null) continue;
      if (room.status !== 'waiting') continue;
      if (room.format !== format) continue;
      if (room.players.has(playerId)) continue;
      const activeCount = this.countActivePlayers(room);
      if (activeCount >= maxActivePlayers) continue;
      candidates.push(room);
    }

    if (candidates.length === 0) {
      return fail(
        'NO_AVAILABLE_ROOM',
        `${format} için şu an uygun açık oda bulunamadı. Yeni bir lobi oluşturabilirsin.`
      );
    }

    candidates.sort((a, b) => {
      const activeDiff = this.countActivePlayers(b) - this.countActivePlayers(a);
      if (activeDiff !== 0) return activeDiff;
      if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
      return a.createdOrder - b.createdOrder;
    });

    const targetRoom = candidates[0];
    if (this.playerToRoom.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const assignedRole = this.pickActiveTeamRole(targetRoom);
    if (!assignedRole) {
      return fail(
        'NO_AVAILABLE_ROOM',
        `${format} için şu an uygun açık oda bulunamadı. Yeni bir lobi oluşturabilirsin.`
      );
    }

    const weaponId: WeaponId = isValidWeaponId(payload?.weaponId)
      ? payload.weaponId
      : DEFAULT_WEAPON_ID;

    const player: RoomPlayer = {
      id: playerId,
      nickname: nickCheck.value,
      role: assignedRole,
      weaponId,
      isHost: false,
      ping: 0,
      joinedAt: ++this.joinSequence,
    };

    targetRoom.players.set(playerId, player);
    this.playerToRoom.set(playerId, targetRoom.code);

    const roleLabel = assignedRole === 'red' ? 'Kırmızı takıma' : 'Mavi takıma';
    this.pushSystemMessage(targetRoom, `${player.nickname} ${roleLabel} katıldı.`);

    this.emitRoomState(targetRoom);
    this.emitRoomsChanged();

    return ok({
      room: this.toRoomState(targetRoom),
      playerId,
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

    if (room.players.size === 0) {
      this.stopMatchLoop(room);
      this.clearAfkHostTimer(room);
      room.engine = null;
      this.rooms.delete(code);
      this.rateLimiter.clearRoomPasswordFailures(code);
      this.emitRoomsChanged();
      return;
    }

    this.pushSystemMessage(room, `${leaving.nickname} odadan ayrıldı.`);

    if (room.hostId === playerId) {
      this.transferHost(room);
      if (room.status === 'finished') {
        this.startAfkHostTimer(room);
      }
    }

    if (room.engine && leaving.role !== 'spectator') {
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
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Maç sırasında takım değiştirilemez.');
    }

    if (!isValidLobbyRole(role)) {
      return fail('INVALID_ROLE', 'Geçersiz rol seçimi.');
    }

    const effectiveTargetId = targetPlayerId ?? actorId;
    if (effectiveTargetId !== actorId && room.hostId !== actorId) {
      return fail('NOT_HOST', 'Başka oyuncuların takımını yalnızca oda yöneticisi değiştirebilir.');
    }

    const target = room.players.get(effectiveTargetId);
    if (!target) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu odada bulunamadı.');
    }

    if (target.role === role) {
      return ok({ ok: true });
    }

    if (role === 'spectator') {
      if (this.countRole(room, 'spectator') >= VALIDATION.maxSpectatorsPerRoom) {
        return fail('ROOM_FULL', 'İzleyici kapasitesi dolu.');
      }
    } else {
      const maxPerTeam = FORMAT_TEAM_CAPACITY[room.format];
      if (this.countRole(room, role) >= maxPerTeam) {
        return fail(
          'TEAM_FULL',
          'Bu takım dolu. Diğer takıma geçebilir veya izleyici olarak katılabilirsin.'
        );
      }
    }

    target.role = role;
    this.emitRoomState(room);
    this.emitRoomsChanged();
    return ok({ ok: true });
  }

  public selectLobbyWeapon(
    playerId: string,
    weaponId: WeaponId
  ): AckResponse<{ weaponId: WeaponId }> {
    const room = this.getRoomForPlayer(playerId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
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

    const player = room.players.get(playerId);
    if (!player) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu odada bulunamadı.');
    }

    player.weaponId = weaponId;
    this.emitRoomState(room);
    return ok({ weaponId });
  }

  public updateSettings(
    actorId: string,
    payload: UpdateRoomSettingsPayload
  ): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Oda ayarlarını yalnızca oda yöneticisi değiştirebilir.');
    }

    if (room.status !== 'waiting') {
      return fail('INVALID_STATE', 'Maç devam ederken oda ayarları değiştirilemez.');
    }

    let nextName = room.name;
    if (payload.roomName !== undefined) {
      const check = validateRoomName(payload.roomName);
      if (!check.valid) {
        return fail('INVALID_ROOM_NAME', check.error ?? 'Geçersiz oda adı.');
      }
      nextName = check.value;
    }

    let nextFormat = room.format;
    if (payload.format !== undefined) {
      if (!isValidMatchFormat(payload.format)) {
        return fail('INVALID_SETTINGS', 'Geçersiz maç formatı.');
      }
      nextFormat = payload.format;
    }

    let nextEndCondition = room.endCondition;
    if (payload.endCondition !== undefined) {
      if (!isValidMatchEndCondition(payload.endCondition)) {
        return fail('INVALID_SETTINGS', 'Geçersiz maç bitiş koşulu.');
      }
      nextEndCondition = payload.endCondition;
    }

    room.name = nextName;
    room.format = nextFormat;
    room.endCondition = nextEndCondition;

    // Format küçüldüyse taşan oyuncuları izleyiciye al
    const cap = FORMAT_TEAM_CAPACITY[room.format];
    for (const team of ['red', 'blue'] as const) {
      const members = this.getTeamMembersSorted(room, team);
      if (members.length > cap) {
        // Host'u takımda koru, en son katılanlardan başlayarak izleyiciye aktar
        const removable = members
          .filter((p) => !p.isHost)
          .sort((a, b) => b.joinedAt - a.joinedAt);
        const overflow = members.length - cap;
        for (let i = 0; i < overflow && i < removable.length; i += 1) {
          removable[i].role = 'spectator';
          this.pushSystemMessage(
            room,
            `${removable[i].nickname} format değişikliği nedeniyle izleyiciye alındı.`
          );
        }
      }
    }

    this.pushSystemMessage(room, 'Oda ayarları güncellendi.');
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
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Oyuncu çıkarma yetkisi yalnızca oda yöneticisindedir.');
    }

    if (actorId === targetPlayerId) {
      return fail('INVALID_STATE', 'Kendini odadan çıkaramazsın.');
    }

    const target = room.players.get(targetPlayerId);
    if (!target) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu odada bulunamadı.');
    }

    room.players.delete(targetPlayerId);
    room.afkTimedOutHostIds.delete(targetPlayerId);
    this.playerToRoom.delete(targetPlayerId);

    if (room.engine && target.role !== 'spectator') {
      room.engine.removePlayer(targetPlayerId);
      if (room.engine && room.engine.isFinished()) {
        this.stopMatchLoop(room);
        room.status = 'finished';
      }
    }

    const reason = 'Oda yöneticisi tarafından odadan çıkarıldın.';
    this.pushSystemMessage(room, `${target.nickname} odadan çıkarıldı.`);
    this.hooks.onPlayerKicked?.(targetPlayerId, room.code, reason);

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
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    const player = room.players.get(playerId);
    if (!player) {
      return fail('PLAYER_NOT_FOUND', 'Oyuncu odada bulunamadı.');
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
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Maçı yalnızca oda yöneticisi başlatabilir.');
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

    const activePlayers: MatchPlayerInit[] = [];
    for (const p of room.players.values()) {
      if (p.role === 'red' || p.role === 'blue') {
        activePlayers.push({
          id: p.id,
          nickname: p.nickname,
          team: p.role,
          weaponId: p.weaponId,
          ping: p.ping,
        });
      }
    }

    const roomCode = room.code;
    this.clearAfkHostTimer(room);
    room.afkTimedOutHostIds.clear();
    room.status = 'playing';
    room.engine = new MatchEngine({
      format: room.format,
      endCondition: room.endCondition,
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

    return ok({ ok: true });
  }

  public returnToLobby(actorId: string): AckResponse<{ ok: true }> {
    const room = this.getRoomForPlayer(actorId);
    if (!room) {
      return fail('NOT_IN_ROOM', 'Bir odada değilsin.');
    }

    if (room.hostId !== actorId) {
      return fail('NOT_HOST', 'Lobiye dönüşü yalnızca oda yöneticisi başlatabilir.');
    }

    if (
      room.status !== 'playing' &&
      room.status !== 'overtime' &&
      room.status !== 'finished'
    ) {
      return fail('INVALID_STATE', 'Oda zaten bekleme lobisinde.');
    }

    const wasActiveMatch = room.status === 'playing' || room.status === 'overtime';
    this.transitionRoomToLobby(
      room,
      wasActiveMatch
        ? 'Oda yöneticisi maçı sonlandırıp odayı bekleme lobisine döndürdü.'
        : 'Oda bekleme lobisine döndü.'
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
      .filter((p) => p.id !== room.hostId && !room.afkTimedOutHostIds.has(p.id))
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
      `Host ${AFK_HOST_TIMEOUT_SECONDS} sn içinde işlem yapmadığı için oda otomatik bekleme lobisine döndü.`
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

  private transferHost(room: InternalRoom): void {
    let nextHost: RoomPlayer | null = null;
    for (const candidate of room.players.values()) {
      candidate.isHost = false;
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

  private pickJoinRole(room: InternalRoom): LobbyRole | null {
    const spectatorCount = this.countRole(room, 'spectator');
    if (room.status !== 'waiting') {
      return spectatorCount < VALIDATION.maxSpectatorsPerRoom ? 'spectator' : null;
    }

    const activeRole = this.pickActiveTeamRole(room);
    if (activeRole) return activeRole;

    return spectatorCount < VALIDATION.maxSpectatorsPerRoom ? 'spectator' : null;
  }

  private countActivePlayers(room: InternalRoom): number {
    let count = 0;
    for (const p of room.players.values()) {
      if (p.role === 'red' || p.role === 'blue') count += 1;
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
    throw new Error('Benzersiz oda kodu üretilemedi.');
  }

  private toRoomSummary(room: InternalRoom): RoomSummary {
    const redCount = this.countRole(room, 'red');
    const blueCount = this.countRole(room, 'blue');
    const spectatorCount = this.countRole(room, 'spectator');
    const maxPlayers = FORMAT_TEAM_CAPACITY[room.format] * 2;
    const host = room.players.get(room.hostId);

    return {
      code: room.code,
      name: room.name,
      format: room.format,
      endCondition: room.endCondition,
      status: room.status,
      hasPassword: room.passwordHash !== null,
      hostName: host?.nickname ?? '',
      playerCount: redCount + blueCount,
      maxPlayers,
      redCount,
      blueCount,
      spectatorCount,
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
      format: room.format,
      endCondition: room.endCondition,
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
