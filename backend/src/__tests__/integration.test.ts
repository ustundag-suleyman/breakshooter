import { afterEach, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import {
  APP_VERSION,
  type AckResponse,
  type ClientToServerEvents,
  type MatchEndedEvent,
  type MatchShotEvent,
  type MatchSnapshot,
  type RoomState,
  type ServerToClientEvents,
} from '@breakshooter/shared';
import {
  createBreakshooterServer,
  type BreakshooterServerInstance,
} from '../server.js';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function connectClient(url: string): Promise<TestSocket> {
  return new Promise((resolve, reject) => {
    const socket: TestSocket = createClient(url, {
      transports: ['websocket'],
      forceNew: true,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

function waitForEvent<K extends keyof ServerToClientEvents>(
  socket: TestSocket,
  event: K,
  predicate?: (arg: Parameters<ServerToClientEvents[K]>[0]) => boolean,
  timeoutMs = 5000
): Promise<Parameters<ServerToClientEvents[K]>[0]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, listener as never);
      reject(new Error(`Timeout waiting for event "${String(event)}"`));
    }, timeoutMs);

    const listener = (arg: Parameters<ServerToClientEvents[K]>[0]) => {
      if (!predicate || predicate(arg)) {
        clearTimeout(timer);
        socket.off(event, listener as never);
        resolve(arg);
      }
    };

    socket.on(event, listener as never);
  });
}

describe('Express + Socket.IO Çoklu İstemci Entegrasyon Testi', () => {
  let server: BreakshooterServerInstance | null = null;
  const sockets: TestSocket[] = [];

  afterEach(async () => {
    for (const s of sockets) {
      if (s.connected) s.disconnect();
    }
    sockets.length = 0;
    if (server) {
      await server.close();
      server = null;
    }
  });

  it('HTTP /health, /api/rooms ve iki istemcili 1v1 lobi + maç + deploy + ateş + kick/devir akışını uçtan uca doğrular', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    // 1. /health kontrolü
    const healthRes = await fetch(`${baseUrl}/health`);
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as {
      service: string;
      version: string;
      status: string;
    };
    expect(healthJson.service).toBe('breakshooter');
    expect(healthJson.version).toBe(APP_VERSION);
    expect(healthJson.status).toBe('ok');

    // 2. İki istemci bağlanır
    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    // 3. Ping ölçümü
    const pingRes = await new Promise<{ sentAt: number; serverTimeMs: number }>((resolve) => {
      host.emit('net:ping', { sentAt: 12345 }, resolve);
    });
    expect(pingRes.sentAt).toBe(12345);
    expect(pingRes.serverTimeMs).toBeGreaterThan(0);

    // 4. Host şifreli 1v1 oda kurar
    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'Kaptan',
          roomName: 'AVM Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'secret',
        },
        resolve
      );
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomCode = created.data.room.code;

    // 5. REST /api/rooms şifre sızdırmaz, hasPassword: true döner
    const roomsRes = await fetch(`${baseUrl}/api/rooms`);
    const roomsText = await roomsRes.text();
    expect(roomsText).not.toContain('secret');
    const roomsJson = JSON.parse(roomsText) as {
      rooms: Array<{ code: string; hasPassword: boolean }>;
    };
    expect(roomsJson.rooms[0].code).toBe(roomCode);
    expect(roomsJson.rooms[0].hasPassword).toBe(true);

    const singleRoomRes = await fetch(`${baseUrl}/api/rooms/${roomCode}`);
    expect(singleRoomRes.status).toBe(200);

    // 6. Guest yanlış şifreyle reddedilir, doğru şifreyle katılır
    const wrongJoin = await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit(
        'room:join',
        { nickname: 'Mert', code: roomCode, password: 'wrong' },
        resolve
      );
    });
    expect(wrongJoin.ok).toBe(false);

    const okJoin = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      guest.emit(
        'room:join',
        { nickname: 'Mert', code: roomCode, password: 'secret' },
        resolve
      );
    });
    expect(okJoin.ok).toBe(true);

    // 7. Lobi silah seçimi ve sohbet
    const weaponRes = await new Promise<AckResponse<{ weaponId: string }>>((resolve) => {
      guest.emit('lobby:select_weapon', { weaponId: 'smg' }, resolve);
    });
    expect(weaponRes.ok).toBe(true);

    const chatRes = await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('lobby:chat', { message: 'Hazır mısın?' }, resolve);
    });
    expect(chatRes.ok).toBe(true);

    // 8. Maçı başlat -> başlangıç snapshot'ında oyuncular awaitingDeploy durumunda
    const initialSnapPromise = waitForEvent(host, 'match:snapshot');
    const startRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:start', resolve);
    });
    expect(startRes.ok).toBe(true);

    const initialSnap = (await initialSnapPromise) as MatchSnapshot;
    expect(initialSnap.status).toBe('playing');
    expect(initialSnap.players).toHaveLength(2);
    expect(initialSnap.players.every((p) => p.awaitingDeploy && !p.isAlive)).toBe(true);

    // 9. Doğmadan önce silah seçimi + anında deploy
    const preDeploySelect = await new Promise<AckResponse<{ weaponId: string }>>((resolve) => {
      host.emit('player:select_weapon', { weaponId: 'shotgun' }, resolve);
    });
    expect(preDeploySelect.ok).toBe(true);

    const deployHost = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:deploy', {}, resolve);
    });
    expect(deployHost.ok).toBe(true);

    const deployGuest = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      guest.emit('player:deploy', { weaponId: 'smg' }, resolve);
    });
    expect(deployGuest.ok).toBe(true);

    // 10. Canlıyken silah değiştirme reddedilir
    const aliveSwitch = await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:select_weapon', { weaponId: 'rifle' }, resolve);
    });
    expect(aliveSwitch.ok).toBe(false);
    if (!aliveSwitch.ok) {
      expect(aliveSwitch.error.code).toBe('CANNOT_CHANGE_WEAPON_ALIVE');
    }

    // 11. Hareket girdisi + ateş -> match:shot yayını alınır ve lastProcessedSeq ilerler
    host.emit('player:input', {
      seq: 1,
      dt: 1 / 60,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      yaw: Math.PI,
      pitch: 0,
    });

    const shotEventPromise = waitForEvent(guest, 'match:shot');
    host.emit('player:shoot', {
      seq: 1,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });
    const shotEvent = (await shotEventPromise) as MatchShotEvent;
    expect(shotEvent.weaponId).toBe('shotgun');
    expect(shotEvent.hits).toHaveLength(8);

    const updatedSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 1)
    )) as MatchSnapshot;
    const hostNet = updatedSnap.players.find((p) => p.id === host.id)!;
    expect(hostNet.isAlive).toBe(true);
    expect(hostNet.ammo).toBe(5);
    expect(hostNet.spawnProtected).toBe(false); // ilk atışla spawn koruması bitti!

    // 12. Host ayrılınca maç kalan takıma (Mavi) yazılarak biter ve host yetkisi guest'e devredilir
    const endedPromise = waitForEvent(guest, 'match:ended');
    const hostTransferPromise = waitForEvent(
      guest,
      'room:state',
      (st) => st.hostId === guest.id && st.status === 'finished'
    );

    await new Promise<void>((resolve) => {
      host.emit('room:leave', () => resolve());
    });

    const ended = (await endedPromise) as MatchEndedEvent;
    expect(ended.winnerTeam).toBe('blue');

    const transferredState = (await hostTransferPromise) as RoomState;
    expect(transferredState.hostId).toBe(guest.id);

    // 13. Yeni host maçı lobiye döndürebilir
    const returnRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      guest.emit('match:return_lobby', resolve);
    });
    expect(returnRes.ok).toBe(true);
  });

  it('lobby:kick, lobby:update_settings ve sohbet spam rate-limit Socket.IO üzerinden doğru çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'Yonetici',
          roomName: 'Lobi Test',
          format: '2v2',
          endCondition: 'time_180',
        },
        resolve
      );
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    const joined = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      guest.emit('room:join', { nickname: 'Oyuncu2', code }, resolve);
    });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    // Host ayarları 3v3 / time_300 olarak günceller
    const updateRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit(
        'lobby:update_settings',
        { format: '3v3', endCondition: 'time_300' },
        resolve
      );
    });
    expect(updateRes.ok).toBe(true);

    // Arka arkaya anlık ikinci sohbet mesajı rate-limit'e takılır
    const firstChat = await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('lobby:chat', { message: 'İlk mesaj' }, resolve);
    });
    expect(firstChat.ok).toBe(true);

    const spamChat = await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('lobby:chat', { message: 'Spam mesaj' }, resolve);
    });
    expect(spamChat.ok).toBe(false);
    if (!spamChat.ok) expect(spamChat.error.code).toBe('RATE_LIMITED');

    // Host misafiri odadan çıkarır -> misafir room:kicked olayı alır
    const kickedPromise = waitForEvent(guest, 'room:kicked');
    const kickRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('lobby:kick', { targetPlayerId: joined.data.playerId }, resolve);
    });
    expect(kickRes.ok).toBe(true);

    const kickedPayload = (await kickedPromise) as { reason: string };
    expect(kickedPayload.reason).toContain('çıkarıldın');
  });
});
