import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  AckResponse,
  ChatMessage,
  ClientToServerEvents,
  CreateBotMatchPayload,
  CreateRoomPayload,
  EquipmentSlot,
  JoinRoomPayload,
  LobbyRole,
  MatchCtfEvent,
  MatchDamageTakenEvent,
  MatchEndedEvent,
  MatchGrenadeExplodeEvent,
  MatchHealEvent,
  MatchHitConfirmEvent,
  MatchKillFeedEvent,
  MatchMeleeEvent,
  MatchOvertimeEvent,
  MatchShotEvent,
  MatchSnapshot,
  OperatorId,
  PlayerInputPacket,
  PlayerShootPacket,
  QuickMatchPayload,
  RoomPlayer,
  RoomState,
  RoomStatus,
  RoomSummary,
  ServerToClientEvents,
  TeamId,
  UpdateRoomSettingsPayload,
  WeaponId,
} from '@breakshooter/shared';
import { useToast } from './ToastContext.tsx';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export interface MatchEventSubscribers {
  onSnapshot?: (snapshot: MatchSnapshot) => void;
  onShot?: (event: MatchShotEvent) => void;
  onMelee?: (event: MatchMeleeEvent) => void;
  onGrenadeExplode?: (event: MatchGrenadeExplodeEvent) => void;
  onHeal?: (event: MatchHealEvent) => void;
  onHitConfirm?: (event: MatchHitConfirmEvent) => void;
  onDamageTaken?: (event: MatchDamageTakenEvent) => void;
  onKillFeed?: (event: MatchKillFeedEvent) => void;
  onCtfEvent?: (event: MatchCtfEvent) => void;
  onOvertime?: (event: MatchOvertimeEvent) => void;
  onEnded?: (event: MatchEndedEvent) => void;
}

interface SocketContextValue {
  connectionStatus: ConnectionStatus;
  pingMs: number | null;
  onlineCount: number | null;
  playerId: string | null;
  rooms: RoomSummary[];
  roomsLoaded: boolean;
  currentRoom: RoomState | null;
  matchEnded: MatchEndedEvent | null;
  kickedReason: string | null;
  latestSnapshotRef: MutableRefObject<MatchSnapshot | null>;
  getServerClockOffsetMs: () => number;
  subscribeMatchEvents: (sub: MatchEventSubscribers) => () => void;
  clearKickedReason: () => void;
  reconnectNow: () => void;
  refreshRooms: () => Promise<AckResponse<{ rooms: RoomSummary[] }>>;
  checkRoom: (code: string) => Promise<AckResponse<{ room: RoomSummary }>>;
  createRoom: (
    payload: CreateRoomPayload
  ) => Promise<AckResponse<{ room: RoomState; playerId: string }>>;
  createBotMatch: (
    payload: CreateBotMatchPayload
  ) => Promise<AckResponse<{ room: RoomState; playerId: string; snapshot: MatchSnapshot }>>;
  joinRoom: (
    payload: JoinRoomPayload
  ) => Promise<AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>>;
  quickMatch: (
    payload: QuickMatchPayload
  ) => Promise<AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>>;
  leaveRoom: () => Promise<void>;
  setRole: (role: LobbyRole, targetPlayerId?: string) => Promise<AckResponse<{ ok: true }>>;
  selectLobbyWeapon: (weaponId: WeaponId) => Promise<AckResponse<{ weaponId: WeaponId }>>;
  selectLobbyOperator: (
    operatorId: OperatorId
  ) => Promise<AckResponse<{ operatorId: OperatorId }>>;
  updateRoomSettings: (
    payload: UpdateRoomSettingsPayload
  ) => Promise<AckResponse<{ ok: true }>>;
  addBot: (team: TeamId, weaponId?: WeaponId) => Promise<AckResponse<{ bot: RoomPlayer }>>;
  removeBot: (botId: string) => Promise<AckResponse<{ ok: true }>>;
  fillBots: () => Promise<AckResponse<{ addedCount: number }>>;
  clearBots: () => Promise<AckResponse<{ removedCount: number }>>;
  kickPlayer: (targetPlayerId: string) => Promise<AckResponse<{ ok: true }>>;
  sendChat: (message: string) => Promise<AckResponse<{ chatMessage: ChatMessage }>>;
  startMatch: () => Promise<AckResponse<{ ok: true }>>;
  returnToLobby: () => Promise<AckResponse<{ ok: true }>>;
  deployPlayer: (weaponId?: WeaponId) => Promise<AckResponse<{ ok: true }>>;
  selectMatchWeapon: (weaponId: WeaponId) => Promise<AckResponse<{ weaponId: WeaponId }>>;
  sendInput: (packet: PlayerInputPacket) => void;
  sendShoot: (packet: PlayerShootPacket) => void;
  sendReload: () => void;
  sendSwitchSlot: (slot: EquipmentSlot) => void;
  sendMelee: (packet: PlayerShootPacket) => void;
  sendThrowGrenade: (packet: PlayerShootPacket) => void;
  sendHeal: (onResult?: (res: AckResponse<{ ok: true }>) => void) => void;
}

function getBackendUrl(): string {
  const envUrl = import.meta.env.VITE_BACKEND_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim();
  }
  return 'http://localhost:3001';
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { pushToast } = useToast();

  const socketRef = useRef<TypedSocket | null>(null);
  const latestSnapshotRef = useRef<MatchSnapshot | null>(null);
  const subscribersRef = useRef<Set<MatchEventSubscribers>>(new Set());
  const clockOffsetMsRef = useRef<number>(0);
  const prevHostIdRef = useRef<string | null>(null);
  const currentRoomCodeRef = useRef<string | null>(null);
  const prevRoomStatusRef = useRef<RoomStatus | null>(null);
  const seenChatIdsRef = useRef<Set<string>>(new Set());
  const playerIdRef = useRef<string | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [currentRoom, setCurrentRoom] = useState<RoomState | null>(null);
  const [matchEnded, setMatchEnded] = useState<MatchEndedEvent | null>(null);
  const [kickedReason, setKickedReason] = useState<string | null>(null);

  const clearRoomClientState = useCallback(() => {
    prevHostIdRef.current = null;
    currentRoomCodeRef.current = null;
    prevRoomStatusRef.current = null;
    seenChatIdsRef.current.clear();
    latestSnapshotRef.current = null;
    setCurrentRoom(null);
    setMatchEnded(null);
  }, []);

  const applyRoomState = useCallback(
    (room: RoomState) => {
      const prevHost = prevHostIdRef.current;
      const prevStatus = prevRoomStatusRef.current;
      const sameRoom = currentRoomCodeRef.current === room.code;
      const myId = playerIdRef.current;
      const isActiveMatch = room.status === 'playing' || room.status === 'overtime';
      const wasActiveMatch = prevStatus === 'playing' || prevStatus === 'overtime';

      if (sameRoom && prevHost && prevHost !== room.hostId && myId && room.hostId === myId) {
        pushToast('Artık lobinin yöneticisi (Host) sensin.', 'info');
      }

      if (sameRoom) {
        if (isActiveMatch && wasActiveMatch) {
          for (const msg of room.chat) {
            if (msg.isSystem && !seenChatIdsRef.current.has(msg.id)) {
              pushToast(msg.message, 'info');
            }
          }
        }
        for (const msg of room.chat) {
          seenChatIdsRef.current.add(msg.id);
        }
      } else {
        seenChatIdsRef.current.clear();
        for (const msg of room.chat) {
          seenChatIdsRef.current.add(msg.id);
        }
        if (isActiveMatch && room.chat.length > 0) {
          const lastMsg = room.chat[room.chat.length - 1];
          if (
            lastMsg.isSystem &&
            lastMsg.message.includes('(BOT) yerine') &&
            Date.now() - lastMsg.timestamp < 5000
          ) {
            pushToast(lastMsg.message, 'info');
          }
        }
      }

      prevHostIdRef.current = room.hostId;
      currentRoomCodeRef.current = room.code;
      prevRoomStatusRef.current = room.status;
      setCurrentRoom(room);

      if (room.status === 'waiting') {
        setMatchEnded(null);
        latestSnapshotRef.current = null;
      }
    },
    [pushToast]
  );

  useEffect(() => {
    const socket: TypedSocket = io(getBackendUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 600,
      reconnectionDelayMax: 3000,
      timeout: 8000,
    });
    socketRef.current = socket;

    const measurePing = () => {
      if (!socket.connected) return;
      const sentAtPerf = performance.now();
      const sentAtWall = Date.now();
      socket.emit('net:ping', { sentAt: sentAtWall }, (res) => {
        const rtt = Math.max(1, Math.round(performance.now() - sentAtPerf));
        setPingMs(rtt);
        if (typeof res?.onlineCount === 'number') {
          setOnlineCount(res.onlineCount);
        }
        if (typeof res?.serverTimeMs === 'number') {
          const estimatedNow = Date.now();
          const sampleOffset = res.serverTimeMs + rtt / 2 - estimatedNow;
          clockOffsetMsRef.current =
            clockOffsetMsRef.current === 0
              ? sampleOffset
              : clockOffsetMsRef.current * 0.75 + sampleOffset * 0.25;
        }
        if (currentRoomCodeRef.current) {
          socket.emit('net:report_ping', { ping: rtt });
        }
      });
    };

    socket.on('connect', () => {
      const id = socket.id ?? null;
      playerIdRef.current = id;
      setPlayerId(id);
      setConnectionStatus('connected');

      if (currentRoomCodeRef.current) {
        clearRoomClientState();
      }

      measurePing();
      socket.emit('room:list', (res) => {
        if (res.ok) {
          setRooms(res.data.rooms);
          setRoomsLoaded(true);
        }
      });
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
      setOnlineCount(null);
    });

    socket.on('connect_error', () => {
      setConnectionStatus('disconnected');
      setOnlineCount(null);
    });

    socket.on('presence:updated', (payload) => {
      if (typeof payload?.onlineCount === 'number') {
        setOnlineCount(payload.onlineCount);
      }
    });

    socket.on('rooms:update', (nextRooms) => {
      setRooms(nextRooms);
      setRoomsLoaded(true);
    });

    socket.on('room:state', (room) => {
      applyRoomState(room);
    });

    socket.on('room:kicked', ({ reason }) => {
      clearRoomClientState();
      const msg = reason || 'Lobi yöneticisi tarafından lobiden çıkarıldın.';
      setKickedReason(msg);
      pushToast(msg, 'danger');
    });

    socket.on('match:snapshot', (snapshot) => {
      latestSnapshotRef.current = snapshot;
      for (const sub of subscribersRef.current) {
        sub.onSnapshot?.(snapshot);
      }
    });

    socket.on('match:shot', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onShot?.(event);
      }
    });

    socket.on('match:melee', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onMelee?.(event);
      }
    });

    socket.on('match:grenade_explode', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onGrenadeExplode?.(event);
      }
    });

    socket.on('match:heal', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onHeal?.(event);
      }
    });

    socket.on('match:hit_confirm', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onHitConfirm?.(event);
      }
    });

    socket.on('match:damage_taken', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onDamageTaken?.(event);
      }
    });

    socket.on('match:kill_feed', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onKillFeed?.(event);
      }
    });

    socket.on('match:ctf_event', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onCtfEvent?.(event);
      }
    });

    socket.on('match:overtime', (event) => {
      for (const sub of subscribersRef.current) {
        sub.onOvertime?.(event);
      }
    });

    socket.on('match:ended', (event) => {
      setMatchEnded(event);
      for (const sub of subscribersRef.current) {
        sub.onEnded?.(event);
      }
    });

    const pingInterval = window.setInterval(measurePing, 2500);

    return () => {
      window.clearInterval(pingInterval);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [applyRoomState, clearRoomClientState, pushToast]);

  const subscribeMatchEvents = useCallback((sub: MatchEventSubscribers) => {
    subscribersRef.current.add(sub);
    return () => {
      subscribersRef.current.delete(sub);
    };
  }, []);

  const getServerClockOffsetMs = useCallback(() => clockOffsetMsRef.current, []);

  const reconnectNow = useCallback(() => {
    setConnectionStatus('connecting');
    socketRef.current?.connect();
  }, []);

  const emitWithAck = useCallback(
    <T,>(
      emitFn: (socket: TypedSocket, done: (res: AckResponse<T>) => void) => void
    ): Promise<AckResponse<T>> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected) {
          resolve({
            ok: false,
            error: {
              code: 'INVALID_STATE',
              message: 'Sunucuya bağlı değilsin. Bağlantıyı kontrol edip tekrar dene.',
            },
          });
          return;
        }

        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve({
              ok: false,
              error: {
                code: 'INVALID_STATE',
                message: 'Sunucu yanıt vermedi. Lütfen tekrar dene.',
              },
            });
          }
        }, 7000);

        emitFn(socket, (res) => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timer);
            resolve(res);
          }
        });
      });
    },
    []
  );

  const refreshRooms = useCallback(async () => {
    const res = await emitWithAck<{ rooms: RoomSummary[] }>((socket, done) => {
      socket.emit('room:list', done);
    });
    if (res.ok) {
      setRooms(res.data.rooms);
      setRoomsLoaded(true);
    }
    return res;
  }, [emitWithAck]);

  const checkRoom = useCallback(
    (code: string) =>
      emitWithAck<{ room: RoomSummary }>((socket, done) => {
        socket.emit('room:check', { code }, done);
      }),
    [emitWithAck]
  );

  const createRoom = useCallback(
    async (payload: CreateRoomPayload) => {
      const res = await emitWithAck<{ room: RoomState; playerId: string }>((socket, done) => {
        socket.emit('room:create', payload, done);
      });
      if (res.ok) {
        playerIdRef.current = res.data.playerId;
        setPlayerId(res.data.playerId);
        applyRoomState(res.data.room);
      }
      return res;
    },
    [applyRoomState, emitWithAck]
  );

  const createBotMatch = useCallback(
    async (payload: CreateBotMatchPayload) => {
      const res = await emitWithAck<{
        room: RoomState;
        playerId: string;
        snapshot: MatchSnapshot;
      }>((socket, done) => {
        socket.emit('room:create_bot_match', payload, done);
      });
      if (res.ok) {
        playerIdRef.current = res.data.playerId;
        setPlayerId(res.data.playerId);
        if (res.data.snapshot) {
          latestSnapshotRef.current = res.data.snapshot;
        }
        applyRoomState(res.data.room);
        if (res.data.snapshot) {
          for (const sub of subscribersRef.current) {
            sub.onSnapshot?.(res.data.snapshot);
          }
        }
      }
      return res;
    },
    [applyRoomState, emitWithAck]
  );

  const joinRoom = useCallback(
    async (payload: JoinRoomPayload) => {
      const res = await emitWithAck<{
        room: RoomState;
        playerId: string;
        snapshot?: MatchSnapshot;
      }>((socket, done) => {
        socket.emit('room:join', payload, done);
      });
      if (res.ok) {
        playerIdRef.current = res.data.playerId;
        setPlayerId(res.data.playerId);
        if (res.data.snapshot) {
          latestSnapshotRef.current = res.data.snapshot;
        }
        applyRoomState(res.data.room);
        if (res.data.snapshot) {
          for (const sub of subscribersRef.current) {
            sub.onSnapshot?.(res.data.snapshot);
          }
        }
      }
      return res;
    },
    [applyRoomState, emitWithAck]
  );

  const quickMatch = useCallback(
    async (payload: QuickMatchPayload) => {
      const res = await emitWithAck<{
        room: RoomState;
        playerId: string;
        snapshot?: MatchSnapshot;
      }>((socket, done) => {
        socket.emit('room:quick_match', payload, done);
      });
      if (res.ok) {
        playerIdRef.current = res.data.playerId;
        setPlayerId(res.data.playerId);
        if (res.data.snapshot) {
          latestSnapshotRef.current = res.data.snapshot;
        }
        applyRoomState(res.data.room);
        if (res.data.snapshot) {
          for (const sub of subscribersRef.current) {
            sub.onSnapshot?.(res.data.snapshot);
          }
        }
      }
      return res;
    },
    [applyRoomState, emitWithAck]
  );

  const leaveRoom = useCallback(async () => {
    const socket = socketRef.current;
    clearRoomClientState();
    if (socket && socket.connected) {
      await new Promise<void>((resolve) => {
        socket.emit('room:leave', () => resolve());
        window.setTimeout(resolve, 900);
      });
    }
  }, [clearRoomClientState]);

  const setRole = useCallback(
    (role: LobbyRole, targetPlayerId?: string) =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('lobby:set_role', { role, targetPlayerId }, done);
      }),
    [emitWithAck]
  );

  const selectLobbyWeapon = useCallback(
    (weaponId: WeaponId) =>
      emitWithAck<{ weaponId: WeaponId }>((socket, done) => {
        socket.emit('lobby:select_weapon', { weaponId }, done);
      }),
    [emitWithAck]
  );

  const selectLobbyOperator = useCallback(
    (operatorId: OperatorId) =>
      emitWithAck<{ operatorId: OperatorId }>((socket, done) => {
        socket.emit('lobby:select_operator', { operatorId }, done);
      }),
    [emitWithAck]
  );

  const updateRoomSettings = useCallback(
    (payload: UpdateRoomSettingsPayload) =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('lobby:update_settings', payload, done);
      }),
    [emitWithAck]
  );

  const addBot = useCallback(
    (team: TeamId, weaponId?: WeaponId) =>
      emitWithAck<{ bot: RoomPlayer }>((socket, done) => {
        socket.emit('lobby:add_bot', weaponId ? { team, weaponId } : { team }, done);
      }),
    [emitWithAck]
  );

  const removeBot = useCallback(
    (botId: string) =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('lobby:remove_bot', { botId }, done);
      }),
    [emitWithAck]
  );

  const fillBots = useCallback(
    () =>
      emitWithAck<{ addedCount: number }>((socket, done) => {
        socket.emit('lobby:fill_bots', done);
      }),
    [emitWithAck]
  );

  const clearBots = useCallback(
    () =>
      emitWithAck<{ removedCount: number }>((socket, done) => {
        socket.emit('lobby:clear_bots', done);
      }),
    [emitWithAck]
  );

  const kickPlayer = useCallback(
    (targetPlayerId: string) =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('lobby:kick', { targetPlayerId }, done);
      }),
    [emitWithAck]
  );

  const sendChat = useCallback(
    (message: string) =>
      emitWithAck<{ chatMessage: ChatMessage }>((socket, done) => {
        socket.emit('lobby:chat', { message }, done);
      }),
    [emitWithAck]
  );

  const startMatch = useCallback(
    () =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('match:start', done);
      }),
    [emitWithAck]
  );

  const returnToLobby = useCallback(
    () =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('match:return_lobby', done);
      }),
    [emitWithAck]
  );

  const deployPlayer = useCallback(
    (weaponId?: WeaponId) =>
      emitWithAck<{ ok: true }>((socket, done) => {
        socket.emit('player:deploy', weaponId ? { weaponId } : {}, done);
      }),
    [emitWithAck]
  );

  const selectMatchWeapon = useCallback(
    (weaponId: WeaponId) =>
      emitWithAck<{ weaponId: WeaponId }>((socket, done) => {
        socket.emit('player:select_weapon', { weaponId }, done);
      }),
    [emitWithAck]
  );

  const sendInput = useCallback((packet: PlayerInputPacket) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:input', packet);
    }
  }, []);

  const sendShoot = useCallback((packet: PlayerShootPacket) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:shoot', packet);
    }
  }, []);

  const sendReload = useCallback(() => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:reload');
    }
  }, []);

  const sendSwitchSlot = useCallback((slot: EquipmentSlot) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:switch_slot', { slot });
    }
  }, []);

  const sendMelee = useCallback((packet: PlayerShootPacket) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:melee', packet);
    }
  }, []);

  const sendThrowGrenade = useCallback((packet: PlayerShootPacket) => {
    const socket = socketRef.current;
    if (socket && socket.connected) {
      socket.emit('player:throw_grenade', packet);
    }
  }, []);

  const sendHeal = useCallback(
    (onResult?: (res: AckResponse<{ ok: true }>) => void) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        onResult?.({
          ok: false,
          error: {
            code: 'INVALID_STATE',
            message: 'Sunucuya bağlı değilsin.',
          },
        });
        return;
      }
      socket.emit('player:heal', (res) => {
        onResult?.(res);
      });
    },
    []
  );

  const clearKickedReason = useCallback(() => setKickedReason(null), []);

  const value = useMemo<SocketContextValue>(
    () => ({
      connectionStatus,
      pingMs,
      onlineCount,
      playerId,
      rooms,
      roomsLoaded,
      currentRoom,
      matchEnded,
      kickedReason,
      latestSnapshotRef,
      getServerClockOffsetMs,
      subscribeMatchEvents,
      clearKickedReason,
      reconnectNow,
      refreshRooms,
      checkRoom,
      createRoom,
      createBotMatch,
      joinRoom,
      quickMatch,
      leaveRoom,
      setRole,
      selectLobbyWeapon,
      selectLobbyOperator,
      updateRoomSettings,
      addBot,
      removeBot,
      fillBots,
      clearBots,
      kickPlayer,
      sendChat,
      startMatch,
      returnToLobby,
      deployPlayer,
      selectMatchWeapon,
      sendInput,
      sendShoot,
      sendReload,
      sendSwitchSlot,
      sendMelee,
      sendThrowGrenade,
      sendHeal,
    }),
    [
      connectionStatus,
      pingMs,
      onlineCount,
      playerId,
      rooms,
      roomsLoaded,
      currentRoom,
      matchEnded,
      kickedReason,
      getServerClockOffsetMs,
      subscribeMatchEvents,
      clearKickedReason,
      reconnectNow,
      refreshRooms,
      checkRoom,
      createRoom,
      createBotMatch,
      joinRoom,
      quickMatch,
      leaveRoom,
      setRole,
      selectLobbyWeapon,
      selectLobbyOperator,
      updateRoomSettings,
      addBot,
      removeBot,
      fillBots,
      clearBots,
      kickPlayer,
      sendChat,
      startMatch,
      returnToLobby,
      deployPlayer,
      selectMatchWeapon,
      sendInput,
      sendShoot,
      sendReload,
      sendSwitchSlot,
      sendMelee,
      sendThrowGrenade,
      sendHeal,
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
}
