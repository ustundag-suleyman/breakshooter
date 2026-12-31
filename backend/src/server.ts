import { createServer, type Server as HttpServer } from 'node:http';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import {
  APP_VERSION,
  DEFAULT_SERVER_PORT,
  validateNickname,
  type ClientToServerEvents,
  type InterServerEvents,
  type ServerToClientEvents,
  type SocketData,
} from '@breakshooter/shared';
import { RoomManager } from './rooms/RoomManager.js';
import {
  ClientRateLimiter,
  createExpressTrustProxySetting,
  extractClientIp,
  resolveProxyTrustConfig,
} from './security/rateLimiter.js';

export {
  createExpressTrustProxySetting,
  extractClientIp,
  isPrivateOrLoopbackIp,
  isTrustedProxyPeer,
  resolveProxyTrustConfig,
  type ProxyTrustConfig,
  type ProxyTrustOptions,
  type ResolvedProxyTrustConfig,
} from './security/rateLimiter.js';

export interface BreakshooterServerOptions {
  port?: number;
  corsOrigin?: string | string[] | boolean;
  trustProxy?: number | boolean | string;
  trustedProxies?: string[] | string;
  clientIpHeaders?: string[] | string;
  enableGameLoop?: boolean;
  afkHostTimeoutMs?: number;
}

/**
 * CORS origin çözümleyici:
 * - Açıkça verilmişse onu kullanır.
 * - `CORS_ORIGIN` env tanımlıysa virgülle ayrılmış allowlist dizisi (`string[]`) döner (tekil değerde de dizi döner; `*` hariç).
 * - `NODE_ENV === 'production'` iken `CORS_ORIGIN` tanımsızsa güvenlik gereği `false` döner.
 * - Geliştirme/test ortamlarında varsayılan `true` döner.
 */
export function resolveCorsOrigin(
  explicitOrigin?: string | string[] | boolean,
  env: NodeJS.ProcessEnv = process.env
): string | string[] | boolean {
  if (explicitOrigin !== undefined) {
    return explicitOrigin;
  }

  const rawEnvOrigin = env.CORS_ORIGIN?.trim();
  if (rawEnvOrigin) {
    const origins = rawEnvOrigin
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
    if (origins.length > 0) {
      return origins.length === 1 && origins[0] === '*' ? '*' : origins;
    }
  }

  if (env.NODE_ENV === 'production') {
    return false;
  }

  return true;
}

export interface BreakshooterServerInstance {
  app: Express;
  httpServer: HttpServer;
  io: SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >;
  roomManager: RoomManager;
  rateLimiter: ClientRateLimiter;
  start: (port?: number) => Promise<number>;
  close: () => Promise<void>;
}

const LOBBY_BROADCAST_ROOM = 'lobby:browser';

function socketRoomKey(code: string): string {
  return `room:${code}`;
}

export function createBreakshooterServer(
  options: BreakshooterServerOptions = {}
): BreakshooterServerInstance {
  const app = express();
  const resolvedCorsOrigin = resolveCorsOrigin(options.corsOrigin);
  const corsOrigin =
    typeof resolvedCorsOrigin === 'string' && resolvedCorsOrigin !== '*'
      ? resolvedCorsOrigin.trim()
        ? [resolvedCorsOrigin.trim()]
        : false
      : resolvedCorsOrigin;
  const proxyTrustConfig = resolveProxyTrustConfig({
    trustProxy: options.trustProxy,
    trustedProxies: options.trustedProxies,
    clientIpHeaders: options.clientIpHeaders,
  });

  app.set('trust proxy', createExpressTrustProxySetting(proxyTrustConfig));
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: '32kb' }));

  const httpServer = createServer(app);
  const io = new SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
    perMessageDeflate: false,
    httpCompression: false,
    pingInterval: 10_000,
    pingTimeout: 15_000,
  });

  const rateLimiter = new ClientRateLimiter();

  const getOnlineCount = (excludeSocketId?: string): number => {
    const sockets = io.sockets.sockets;
    if (excludeSocketId && sockets.has(excludeSocketId)) {
      return Math.max(0, sockets.size - 1);
    }
    return sockets.size;
  };

  const broadcastPresence = (excludeSocketId?: string): void => {
    io.emit('presence:updated', { onlineCount: getOnlineCount(excludeSocketId) });
  };

  const roomManager = new RoomManager({
    enableGameLoop: options.enableGameLoop ?? true,
    afkHostTimeoutMs: options.afkHostTimeoutMs,
    rateLimiter,
    hooks: {
      onRoomsChanged: (rooms) => {
        io.to(LOBBY_BROADCAST_ROOM).emit('rooms:update', rooms);
      },
      onRoomStateChanged: (roomCode, state) => {
        io.to(socketRoomKey(roomCode)).emit('room:state', state);
      },
      onPlayerKicked: (playerId, roomCode, reason) => {
        const targetSocket = io.sockets.sockets.get(playerId);
        if (targetSocket) {
          targetSocket.leave(socketRoomKey(roomCode));
          targetSocket.join(LOBBY_BROADCAST_ROOM);
          targetSocket.data.roomCode = null;
          targetSocket.emit('room:kicked', { reason });
          targetSocket.emit('rooms:update', roomManager.listRooms());
        }
      },
      onMatchSnapshot: (roomCode, snapshot, opts) => {
        if (opts?.volatile) {
          io.to(socketRoomKey(roomCode)).volatile.emit('match:snapshot', snapshot);
        } else {
          io.to(socketRoomKey(roomCode)).emit('match:snapshot', snapshot);
        }
      },
      onMatchShot: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:shot', event);
      },
      onMatchMelee: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:melee', event);
      },
      onMatchGrenadeExplode: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:grenade_explode', event);
      },
      onMatchHeal: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:heal', event);
      },
      onMatchHitConfirm: (shooterId, event) => {
        io.to(shooterId).emit('match:hit_confirm', event);
      },
      onMatchDamageTaken: (victimId, event) => {
        io.to(victimId).emit('match:damage_taken', event);
      },
      onMatchKillFeed: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:kill_feed', event);
      },
      onMatchOvertime: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:overtime', event);
      },
      onMatchCtfEvent: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:ctf_event', event);
      },
      onMatchEnded: (roomCode, event) => {
        io.to(socketRoomKey(roomCode)).emit('match:ended', event);
      },
    },
  });

  // REST uç noktaları (şifre asla dönmez, yalnızca hasPassword döner)
  app.get('/health', (_req, res) => {
    res.json({
      service: 'breakshooter',
      version: APP_VERSION,
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      roomsCount: roomManager.getRoomCount(),
      connectedClients: io.engine.clientsCount,
      timestamp: Date.now(),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({
      service: 'breakshooter',
      version: APP_VERSION,
      rooms: roomManager.listRooms(),
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const summary = roomManager.getRoomSummary(req.params.code);
    if (!summary) {
      res.status(404).json({
        error: {
          code: 'ROOM_NOT_FOUND',
          message: 'Bu lobi bulunamadı veya kapatıldı.',
        },
      });
      return;
    }
    res.json({ room: summary });
  });

  io.on(
    'connection',
    (
      socket: Socket<
        ClientToServerEvents,
        ServerToClientEvents,
        InterServerEvents,
        SocketData
      >
    ) => {
      socket.data.playerId = socket.id;
      socket.data.nickname = null;
      socket.data.roomCode = null;
      const clientIp = extractClientIp(socket.handshake, proxyTrustConfig);
      socket.join(LOBBY_BROADCAST_ROOM);

      socket.emit('rooms:update', roomManager.listRooms());
      broadcastPresence();

      socket.on('room:list', (ack) => {
        if (typeof ack === 'function') {
          ack({ ok: true, data: { rooms: roomManager.listRooms() } });
        }
      });

      socket.on('room:check', (payload, ack) => {
        if (typeof ack !== 'function') return;
        const summary = roomManager.getRoomSummary(payload?.code ?? '');
        if (!summary) {
          ack({
            ok: false,
            error: {
              code: 'ROOM_NOT_FOUND',
              message: 'Bu lobi bulunamadı veya kapatıldı.',
            },
          });
          return;
        }
        ack({ ok: true, data: { room: summary } });
      });

      socket.on('room:create', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla deneme yaptın. Birkaç saniye sonra tekrar dene.',
            },
          });
          return;
        }

        const prevRoomCode = socket.data.roomCode;
        const result = roomManager.createRoom(socket.id, payload);
        if (!result.ok) {
          ack?.(result);
          return;
        }

        if (prevRoomCode && prevRoomCode !== result.data.room.code) {
          socket.leave(socketRoomKey(prevRoomCode));
        }

        const nickCheck = validateNickname(payload?.nickname);
        if (nickCheck.valid) socket.data.nickname = nickCheck.value;

        socket.leave(LOBBY_BROADCAST_ROOM);
        socket.join(socketRoomKey(result.data.room.code));
        socket.data.roomCode = result.data.room.code;

        ack?.(result);
      });

      socket.on('room:create_bot_match', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla deneme yaptın. Birkaç saniye sonra tekrar dene.',
            },
          });
          return;
        }

        const prevRoomCode = socket.data.roomCode;
        const result = roomManager.createBotMatch(socket.id, payload);
        if (!result.ok) {
          ack?.(result);
          return;
        }

        if (prevRoomCode && prevRoomCode !== result.data.room.code) {
          socket.leave(socketRoomKey(prevRoomCode));
        }

        const nickCheck = validateNickname(payload?.nickname);
        if (nickCheck.valid) socket.data.nickname = nickCheck.value;

        socket.leave(LOBBY_BROADCAST_ROOM);
        socket.join(socketRoomKey(result.data.room.code));
        socket.data.roomCode = result.data.room.code;

        ack?.(result);
      });

      socket.on('room:join', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla deneme yaptın. Birkaç saniye sonra tekrar dene.',
            },
          });
          return;
        }

        const prevRoomCode = socket.data.roomCode;
        const result = roomManager.joinRoom(socket.id, payload, { clientIp });
        if (!result.ok) {
          ack?.(result);
          return;
        }

        if (prevRoomCode && prevRoomCode !== result.data.room.code) {
          socket.leave(socketRoomKey(prevRoomCode));
        }

        const nickCheck = validateNickname(payload?.nickname);
        if (nickCheck.valid) socket.data.nickname = nickCheck.value;

        socket.leave(LOBBY_BROADCAST_ROOM);
        socket.join(socketRoomKey(result.data.room.code));
        socket.data.roomCode = result.data.room.code;

        ack?.(result);
      });

      socket.on('room:quick_match', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla deneme yaptın. Birkaç saniye sonra tekrar dene.',
            },
          });
          return;
        }

        const prevRoomCode = socket.data.roomCode;
        const result = roomManager.quickMatch(socket.id, payload);
        if (!result.ok) {
          ack?.(result);
          return;
        }

        if (prevRoomCode && prevRoomCode !== result.data.room.code) {
          socket.leave(socketRoomKey(prevRoomCode));
        }

        const nickCheck = validateNickname(payload?.nickname);
        if (nickCheck.valid) socket.data.nickname = nickCheck.value;

        socket.leave(LOBBY_BROADCAST_ROOM);
        socket.join(socketRoomKey(result.data.room.code));
        socket.data.roomCode = result.data.room.code;

        ack?.(result);
      });

      socket.on('room:leave', (ack) => {
        const currentCode = socket.data.roomCode;
        roomManager.leaveRoom(socket.id);
        if (currentCode) {
          socket.leave(socketRoomKey(currentCode));
        }
        socket.data.roomCode = null;
        socket.join(LOBBY_BROADCAST_ROOM);
        socket.emit('rooms:update', roomManager.listRooms());
      broadcastPresence();
        ack?.({ ok: true, data: { ok: true } });
      });

      socket.on('lobby:set_role', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.setRole(
          socket.id,
          payload?.role,
          payload?.targetPlayerId
        );
        ack?.(result);
      });

      socket.on('lobby:select_weapon', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.selectLobbyWeapon(socket.id, payload?.weaponId);
        ack?.(result);
      });

      socket.on('lobby:select_operator', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.selectLobbyOperator(
          socket.id,
          payload?.operatorId
        );
        ack?.(result);
      });

      socket.on('lobby:update_settings', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.updateSettings(socket.id, payload ?? {});
        ack?.(result);
      });

      socket.on('lobby:add_bot', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.addBot(socket.id, payload);
        ack?.(result);
      });

      socket.on('lobby:remove_bot', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.removeBot(socket.id, payload?.botId ?? '');
        ack?.(result);
      });

      socket.on('lobby:fill_bots', (ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.fillBots(socket.id);
        ack?.(result);
      });

      socket.on('lobby:clear_bots', (ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.clearBots(socket.id);
        ack?.(result);
      });

      socket.on('lobby:kick', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.kickPlayer(socket.id, payload?.targetPlayerId ?? '');
        ack?.(result);
      });

      socket.on('lobby:chat', (payload, ack) => {
        if (!rateLimiter.allowChat(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok hızlı mesaj gönderiyorsun. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.sendChatMessage(socket.id, payload?.message ?? '');
        ack?.(result);
      });

      socket.on('match:start', (ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.startMatch(socket.id);
        ack?.(result);
      });

      socket.on('match:return_lobby', (ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin. Lütfen biraz bekle.',
            },
          });
          return;
        }
        const result = roomManager.returnToLobby(socket.id);
        ack?.(result);
      });

      socket.on('player:input', (input) => {
        if (!input || typeof input !== 'object') return;
        if (!rateLimiter.allowInput(socket.id)) return;
        roomManager.handlePlayerInput(socket.id, input);
      });

      socket.on('player:shoot', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        if (!rateLimiter.allowShoot(socket.id)) return;
        roomManager.handlePlayerShoot(socket.id, payload);
      });

      socket.on('player:reload', (ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin.',
            },
          });
          return;
        }
        const result = roomManager.handlePlayerReload(socket.id);
        ack?.(result);
      });

      socket.on('player:switch_slot', (payload, ack) => {
        if (!rateLimiter.allowSlotSwitch(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin.',
            },
          });
          return;
        }
        const result = roomManager.handlePlayerSwitchSlot(
          socket.id,
          payload?.slot
        );
        ack?.(result);
      });

      socket.on('player:melee', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        if (!rateLimiter.allowMelee(socket.id)) return;
        roomManager.handlePlayerMelee(socket.id, payload);
      });

      socket.on('player:throw_grenade', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        if (!rateLimiter.allowGrenade(socket.id)) return;
        roomManager.handlePlayerThrowGrenade(socket.id, payload);
      });

      socket.on('player:heal', (ack) => {
        const respond = typeof ack === 'function' ? ack : undefined;
        if (!rateLimiter.allowHeal(socket.id)) {
          respond?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin.',
            },
          });
          return;
        }
        const result = roomManager.handlePlayerHeal(socket.id);
        respond?.(result);
      });

      socket.on('player:select_weapon', (payload, ack) => {
        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin.',
            },
          });
          return;
        }
        const result = roomManager.handlePlayerSelectWeapon(
          socket.id,
          payload?.weaponId
        );
        ack?.(result);
      });

      socket.on('player:deploy', (payloadOrAck, maybeAck) => {
        const isCallbackOnly = typeof payloadOrAck === 'function';
        const ack = isCallbackOnly ? payloadOrAck : maybeAck;
        const payload = isCallbackOnly ? undefined : payloadOrAck;

        if (!rateLimiter.allowAction(socket.id)) {
          ack?.({
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: 'Çok fazla istek gönderdin.',
            },
          });
          return;
        }
        const result = roomManager.handlePlayerDeploy(socket.id, payload?.weaponId);
        ack?.(result);
      });

      socket.on('net:ping', (payload, ack) => {
        if (typeof ack === 'function') {
          ack({
            sentAt: typeof payload?.sentAt === 'number' ? payload.sentAt : Date.now(),
            serverTimeMs: Date.now(),
            onlineCount: getOnlineCount(),
          });
        }
      });

      socket.on('net:report_ping', (payload) => {
        if (typeof payload?.ping !== 'number' || !Number.isFinite(payload.ping)) {
          return;
        }
        if (!socket.data.roomCode) return;
        if (!rateLimiter.allowPingReport(socket.id)) return;
        roomManager.updatePlayerPing(socket.id, payload.ping);
      });

      socket.on('disconnect', () => {
        roomManager.leaveRoom(socket.id);
        rateLimiter.removeClient(socket.id);
        broadcastPresence(socket.id);
      });
    }
  );

  return {
    app,
    httpServer,
    io,
    roomManager,
    rateLimiter,
    start: (port = options.port ?? DEFAULT_SERVER_PORT) =>
      new Promise<number>((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(port, () => {
          httpServer.off('error', reject);
          const addr = httpServer.address();
          const boundPort = typeof addr === 'object' && addr ? addr.port : port;
          resolve(boundPort);
        });
      }),
    close: async () => {
      roomManager.dispose();
      await new Promise<void>((resolve) => {
        io.close(() => resolve());
      });
      if (httpServer.listening) {
        await new Promise<void>((resolve) => {
          httpServer.close(() => resolve());
        });
      }
    },
  };
}
