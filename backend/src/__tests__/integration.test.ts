import { afterEach, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  APP_VERSION,
  RATE_LIMITS,
  WEAPONS,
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

function connectClient(
  url: string,
  extraHeaders?: Record<string, string>
): Promise<TestSocket> {
  return new Promise((resolve, reject) => {
    const socket: TestSocket = createClient(url, {
      transports: ['websocket'],
      forceNew: true,
      extraHeaders,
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

describe('Express + Socket.IO Çoklu İstemci Entegrasyon Testi (v0.2)', () => {
  let server: BreakshooterServerInstance | null = null;
  const sockets: TestSocket[] = [];
  const originalNodeEnv = process.env.NODE_ENV;
  const originalCorsOrigin = process.env.CORS_ORIGIN;
  const originalTrustProxy = process.env.TRUST_PROXY;
  const originalTrustedProxies = process.env.TRUSTED_PROXIES;

  afterEach(async () => {
    for (const s of sockets) {
      if (s.connected) s.disconnect();
    }
    sockets.length = 0;
    if (server) {
      await server.close();
      server = null;
    }
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
    if (originalCorsOrigin === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = originalCorsOrigin;
    }
    if (originalTrustProxy === undefined) {
      delete process.env.TRUST_PROXY;
    } else {
      process.env.TRUST_PROXY = originalTrustProxy;
    }
    if (originalTrustedProxies === undefined) {
      delete process.env.TRUSTED_PROXIES;
    } else {
      process.env.TRUSTED_PROXIES = originalTrustedProxies;
    }
  });

  it('HTTP /health, /api/rooms ve iki istemcili 1v1 lobi + maç + deploy + ateş + reserveAmmo/stamina + devir akışını uçtan uca doğrular', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/health`);
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as {
      service: string;
      version: string;
      status: string;
    };
    expect(healthJson.service).toBe('breakshooter');
    expect(healthJson.version).toBe(APP_VERSION);
    expect(healthJson.version).toBe('v0.2');
    expect(healthJson.status).toBe('ok');

    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    const pingRes = await new Promise<{ sentAt: number; serverTimeMs: number }>((resolve) => {
      host.emit('net:ping', { sentAt: 12345 }, resolve);
    });
    expect(pingRes.sentAt).toBe(12345);
    expect(pingRes.serverTimeMs).toBeGreaterThan(0);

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

    const weaponRes = await new Promise<AckResponse<{ weaponId: string }>>((resolve) => {
      guest.emit('lobby:select_weapon', { weaponId: 'smg' }, resolve);
    });
    expect(weaponRes.ok).toBe(true);

    const chatRes = await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('lobby:chat', { message: 'Hazır mısın?' }, resolve);
    });
    expect(chatRes.ok).toBe(true);

    const initialSnapPromise = waitForEvent(host, 'match:snapshot');
    const startRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:start', resolve);
    });
    expect(startRes.ok).toBe(true);

    const initialSnap = (await initialSnapPromise) as MatchSnapshot;
    expect(initialSnap.status).toBe('playing');
    expect(initialSnap.players).toHaveLength(2);
    expect(initialSnap.players.every((p) => p.awaitingDeploy && !p.isAlive)).toBe(true);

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

    const aliveSwitch = await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:select_weapon', { weaponId: 'rifle' }, resolve);
    });
    expect(aliveSwitch.ok).toBe(false);
    if (!aliveSwitch.ok) {
      expect(aliveSwitch.error.code).toBe('CANNOT_CHANGE_WEAPON_ALIVE');
    }

    host.emit('player:input', {
      seq: 1,
      dt: 1 / 60,
      forward: 1,
      strafe: 0,
      sprint: true,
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
    expect(hostNet.reserveAmmo).toBe(WEAPONS.shotgun.reserveAmmo);
    expect(hostNet.stamina).toBeLessThanOrEqual(100);
    expect(hostNet.sprintExhausted).toBe(false);
    expect(hostNet.spawnProtected).toBe(false);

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
    expect(ended.afkHostTimeoutSeconds).toBe(AFK_HOST_TIMEOUT_SECONDS);

    const transferredState = (await hostTransferPromise) as RoomState;
    expect(transferredState.hostId).toBe(guest.id);

    const returnRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      guest.emit('match:return_lobby', resolve);
    });
    expect(returnRes.ok).toBe(true);
  });

  it('room:quick_match, aktif maçta host match:return_lobby ve Socket.IO üzerinden 4v4 akışı çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    const quickJoiner = await connectClient(baseUrl);
    sockets.push(host, quickJoiner);

    // Uygun oda yokken room:quick_match NO_AVAILABLE_ROOM döner ve oda kurmaz
    const noRoom = await new Promise<AckResponse<{ room: RoomState; playerId: string }>>(
      (resolve) => {
        quickJoiner.emit(
          'room:quick_match',
          { nickname: 'Hizli1', format: '4v4' },
          resolve
        );
      }
    );
    expect(noRoom.ok).toBe(false);
    if (!noRoom.ok) expect(noRoom.error.code).toBe('NO_AVAILABLE_ROOM');
    expect(server.roomManager.getRoomCount()).toBe(0);

    // Host açık 4v4 oda kurar
    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'Host4',
          roomName: 'AVM 4v4',
          format: '4v4',
          endCondition: 'kills_25',
        },
        resolve
      );
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // quickJoiner room:quick_match ile 4v4 odaya katılır
    const quickJoined = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      quickJoiner.emit(
        'room:quick_match',
        { nickname: 'Hizli1', format: '4v4', weaponId: 'rifle' },
        resolve
      );
    });
    expect(quickJoined.ok).toBe(true);
    if (!quickJoined.ok) return;
    expect(quickJoined.data.room.code).toBe(created.data.room.code);
    expect(quickJoined.data.room.maxTeamSize).toBe(4);

    // Maçı başlat -> aktif maçta non-host return_lobby reddedilir, Host return_lobby ile odayı waiting'e döndürür
    const startRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:start', resolve);
    });
    expect(startRes.ok).toBe(true);

    const nonHostReturn = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      quickJoiner.emit('match:return_lobby', resolve);
    });
    expect(nonHostReturn.ok).toBe(false);
    if (!nonHostReturn.ok) expect(nonHostReturn.error.code).toBe('NOT_HOST');

    const lobbyReturnEvent = waitForEvent(
      quickJoiner,
      'room:state',
      (st) => st.status === 'waiting'
    );
    const hostReturn = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:return_lobby', resolve);
    });
    expect(hostReturn.ok).toBe(true);

    const returnedRoom = (await lobbyReturnEvent) as RoomState;
    expect(returnedRoom.status).toBe('waiting');
    expect(returnedRoom.players).toHaveLength(2);
  });

  it('varsayılan (trustProxy=0) modda sahte x-forwarded-for ve x-real-ip rotasyonuyla şifre kilidi atlatılamaz', async () => {
    delete process.env.TRUST_PROXY;
    delete process.env.TRUSTED_PROXIES;

    server = createBreakshooterServer({ enableGameLoop: false });
    expect(server.app.get('trust proxy')).toBe(false);

    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    sockets.push(host);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'KorumaliHost',
          roomName: 'Spoof Direnç Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    // Saldırgan her yeni soket bağlantısında farklı sahte XFF ve X-Real-IP gönderir
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'x-forwarded-for': `203.0.113.${i + 1}`,
        'x-real-ip': `198.51.100.${i + 1}`,
      });
      const res = await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `Spoof${i}`, code, password: 'yanlis' }, resolve);
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_PASSWORD');
      sock.disconnect();
    }

    // 6. denemede yine farklı sahte başlıklar + doğru şifre gönderilse bile gerçek peer (127.0.0.1) kilitlidir!
    const sixthAttempt = await connectClient(baseUrl, {
      'x-forwarded-for': '203.0.113.250',
      'x-real-ip': '198.51.100.250',
    });
    sockets.push(sixthAttempt);
    const blocked = await new Promise<AckResponse<unknown>>((resolve) => {
      sixthAttempt.emit(
        'room:join',
        { nickname: 'SpoofBlocked', code, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('RATE_LIMITED');
  });

  it('trustProxy=1 (Render tek hop) modda sağdaki gerçek IP alınır: başa sahte XFF ekleyerek kilit aşılamaz, başka gerçek IP etkilenmez', async () => {
    server = createBreakshooterServer({ enableGameLoop: false, trustProxy: 1 });
    expect(typeof server.app.get('trust proxy')).toBe('function');

    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl, { 'x-forwarded-for': '198.51.100.1' });
    sockets.push(host);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'RenderHost',
          roomName: 'Render Proxy Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    const realAttackerIp = '198.51.100.42';

    // Saldırgan XFF başına her seferinde farklı sahte IP koyar; Render sağa gerçek IP'yi ekler
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'x-forwarded-for': `203.0.113.${i + 1}, ${realAttackerIp}`,
      });
      const res = await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `Bot${i}`, code, password: 'yanlis' }, resolve);
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_PASSWORD');
      sock.disconnect();
    }

    // Reconnect sonrası başa yeni sahte IP + doğru şifre gönderilse bile sağdaki gerçek IP RATE_LIMITED!
    const reconnected = await connectClient(baseUrl, {
      'x-forwarded-for': `203.0.113.99, ${realAttackerIp}`,
    });
    sockets.push(reconnected);
    const blocked = await new Promise<AckResponse<unknown>>((resolve) => {
      reconnected.emit(
        'room:join',
        { nickname: 'ReconnectBot', code, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('RATE_LIMITED');

    // Farklı gerçek IP'den bağlanan kullanıcı doğru şifreyle sorunsuz katılır
    const legit = await connectClient(baseUrl, {
      'x-forwarded-for': '203.0.113.5, 198.51.100.88',
    });
    sockets.push(legit);
    const okJoin = await new Promise<AckResponse<unknown>>((resolve) => {
      legit.emit(
        'room:join',
        { nickname: 'TemizOyuncu', code, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(okJoin.ok).toBe(true);
  });

  it('TRUSTED_PROXIES allowlist ortam değişkeni yalnızca listedeki proxy eşinin XFF başlığını kabul eder', async () => {
    process.env.TRUST_PROXY = '1';
    process.env.TRUSTED_PROXIES = '10.0.0.5';

    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    sockets.push(host);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'AllowlistHost',
          roomName: 'Allowlist Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    // Peer 127.0.0.1, TRUSTED_PROXIES (10.0.0.5) içinde olmadığı için XFF tamamen yok sayılır
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'x-forwarded-for': `198.51.100.${i + 10}`,
      });
      const res = await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `Deny${i}`, code, password: 'yanlis' }, resolve);
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_PASSWORD');
      sock.disconnect();
    }

    const blocked = await connectClient(baseUrl, {
      'x-forwarded-for': '198.51.100.200',
    });
    sockets.push(blocked);
    const res = await new Promise<AckResponse<unknown>>((resolve) => {
      blocked.emit(
        'room:join',
        { nickname: 'DenyBlocked', code, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('RATE_LIMITED');

    // Şimdi 127.0.0.1 allowlist'e alındığında XFF kabul edilir (sağdaki IP) ve farklı gerçek istemci katılabilir
    host.disconnect();
    blocked.disconnect();
    await server.close();
    server = null;

    process.env.TRUSTED_PROXIES = '10.0.0.5, 127.0.0.1';
    server = createBreakshooterServer({ enableGameLoop: false });
    const port2 = await server.start(0);
    const baseUrl2 = `http://127.0.0.1:${port2}`;

    const host2 = await connectClient(baseUrl2, { 'x-forwarded-for': '198.51.100.1' });
    sockets.push(host2);
    const created2 = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host2.emit(
        'room:create',
        {
          nickname: 'AllowHost2',
          roomName: 'Allowlist Ok',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created2.ok) throw new Error('create failed');
    const code2 = created2.data.room.code;

    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl2, {
        'x-forwarded-for': `203.0.113.${i + 1}, 198.51.100.77`,
      });
      await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `Bad${i}`, code: code2, password: 'yanlis' }, resolve);
      });
      sock.disconnect();
    }

    const otherRealClient = await connectClient(baseUrl2, {
      'x-forwarded-for': '203.0.113.9, 198.51.100.88',
    });
    sockets.push(otherRealClient);
    const joinRes2 = await new Promise<AckResponse<unknown>>((resolve) => {
      otherRealClient.emit(
        'room:join',
        { nickname: 'IzinliOyuncu', code: code2, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(joinRes2.ok).toBe(true);
  });

  it('maç sonu AFK host zaman aşımı Socket.IO üzerinden host devrini ve ardından lobiye dönüşü yayınlar', async () => {
    server = createBreakshooterServer({
      enableGameLoop: false,
      afkHostTimeoutMs: 120,
    });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    const opponent = await connectClient(baseUrl);
    const spectator = await connectClient(baseUrl);
    sockets.push(host, opponent, spectator);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'AfkHost',
          roomName: 'AFK Live',
          format: '1v1',
          endCondition: 'kills_10',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    await new Promise<AckResponse<unknown>>((resolve) => {
      opponent.emit('room:join', { nickname: 'Rakip', code }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      spectator.emit('room:join', { nickname: 'Yedek', code }, resolve);
    });

    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });

    const transferPromise = waitForEvent(
      spectator,
      'room:state',
      (st) => st.status === 'finished' && st.hostId === spectator.id
    );
    const autoLobbyPromise = waitForEvent(
      spectator,
      'room:state',
      (st) => st.status === 'waiting'
    );

    // Rakip ayrılınca maç biter -> host (AfkHost) işlem yapmaz -> 120ms'de yetki spectator'a geçer -> 120ms sonra waiting'e döner
    opponent.emit('room:leave');

    const transferred = (await transferPromise) as RoomState;
    expect(transferred.hostId).toBe(spectator.id);

    const backInLobby = (await autoLobbyPromise) as RoomState;
    expect(backInLobby.status).toBe('waiting');
  });

  it('NODE_ENV=production iken CORS_ORIGIN tanımsızsa cross-origin isteklere Access-Control-Allow-Origin dönmez', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ORIGIN;

    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const res = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://unauthorized.example' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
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

    const updateRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit(
        'lobby:update_settings',
        { format: '4v4', endCondition: 'time_300' },
        resolve
      );
    });
    expect(updateRes.ok).toBe(true);

    const firstChat = await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('lobby:chat', { message: 'İlk mesaj' }, resolve);
    });
    expect(firstChat.ok).toBe(true);

    const spamChat = await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('lobby:chat', { message: 'Spam mesaj' }, resolve);
    });
    expect(spamChat.ok).toBe(false);
    if (!spamChat.ok) expect(spamChat.error.code).toBe('RATE_LIMITED');

    const kickedPromise = waitForEvent(guest, 'room:kicked');
    const kickRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('lobby:kick', { targetPlayerId: joined.data.playerId }, resolve);
    });
    expect(kickRes.ok).toBe(true);

    const kickedPayload = (await kickedPromise) as { reason: string };
    expect(kickedPayload.reason).toContain('çıkarıldın');
  });
});
