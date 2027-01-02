import { afterEach, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  APP_VERSION,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  RATE_LIMITS,
  SERVER_TICK_DT,
  WEAPONS,
  type AckResponse,
  type ClientToServerEvents,
  type EquipmentSlot,
  type MatchEndedEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchMeleeEvent,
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

describe('Express + Socket.IO Çoklu İstemci Entegrasyon Testi (v0.7)', () => {
  let server: BreakshooterServerInstance | null = null;
  const sockets: TestSocket[] = [];
  const originalNodeEnv = process.env.NODE_ENV;
  const originalCorsOrigin = process.env.CORS_ORIGIN;
  const originalTrustProxy = process.env.TRUST_PROXY;
  const originalTrustedProxies = process.env.TRUSTED_PROXIES;
  const originalClientIpHeader = process.env.CLIENT_IP_HEADER;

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
    if (originalClientIpHeader === undefined) {
      delete process.env.CLIENT_IP_HEADER;
    } else {
      process.env.CLIENT_IP_HEADER = originalClientIpHeader;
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
    expect(healthJson.version).toBe('v1.9.1');
    expect(healthJson.status).toBe('ok');

    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    const pingRes = await new Promise<{
      sentAt: number;
      serverTimeMs: number;
      onlineCount?: number;
    }>((resolve) => {
      host.emit('net:ping', { sentAt: 12345 }, resolve);
    });
    expect(pingRes.sentAt).toBe(12345);
    expect(pingRes.serverTimeMs).toBeGreaterThan(0);
    expect(pingRes.onlineCount).toBe(2);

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

    const hostWeaponRes = await new Promise<AckResponse<{ weaponId: string }>>((resolve) => {
      host.emit('lobby:select_weapon', { weaponId: 'shotgun' }, resolve);
    });
    expect(hostWeaponRes.ok).toBe(true);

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
    expect(initialSnap.mapId).toBe('avm_food_court');
    expect(initialSnap.players).toHaveLength(2);
    expect(initialSnap.players.every((p) => !p.awaitingDeploy && p.isAlive)).toBe(true);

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

    const hostShotPromise = waitForEvent(host, 'match:shot');
    const shotEventPromise = waitForEvent(guest, 'match:shot');
    host.emit('player:shoot', {
      seq: 1,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });
    const [hostShotEvent, shotEvent] = (await Promise.all([
      hostShotPromise,
      shotEventPromise,
    ])) as [MatchShotEvent, MatchShotEvent];
    expect(shotEvent.shooterId).toBe(host.id);
    expect(shotEvent.weaponId).toBe('shotgun');
    expect(Number.isFinite(shotEvent.origin.x)).toBe(true);
    expect(Number.isFinite(shotEvent.origin.y)).toBe(true);
    expect(Number.isFinite(shotEvent.origin.z)).toBe(true);
    expect(shotEvent.origin.y).toBeGreaterThan(0);
    expect(shotEvent.hits).toHaveLength(8);
    expect(hostShotEvent).toEqual(shotEvent);

    const updatedSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 1)
    )) as MatchSnapshot;
    const hostNet = updatedSnap.players.find((p) => p.id === host.id)!;
    expect(hostNet.isAlive).toBe(true);
    expect(hostNet.ammo).toBe(5);
    expect(hostNet.reserveAmmo).toBe(WEAPONS.shotgun.reserveAmmo);
    expect(hostNet.pistolAmmo).toBe(PISTOL_CONFIG.magazineSize);
    expect(hostNet.pistolReserveAmmo).toBe(PISTOL_CONFIG.reserveAmmo);
    expect(hostNet.isAds).toBe(false);
    expect(hostNet.activeSlot).toBe('primary');
    expect(hostNet.grenades).toBe(1);
    expect(hostNet.healCharges).toBe(1);
    expect(hostNet.isHealing).toBe(false);
    expect(hostNet.healRemainingMs).toBe(0);
    expect(hostNet.healRechargeRemainingMs).toBe(0);
    expect(hostNet.slideKind).toBe('none');
    expect(hostNet.damageDealt).toBe(0);
    expect(hostNet.stamina).toBeLessThanOrEqual(100);
    expect(hostNet.sprintExhausted).toBe(false);
    expect(hostNet.spawnProtected).toBe(false);
    expect(updatedSnap.grenades).toEqual([]);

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
    expect(ended.mvp).not.toBeNull();
    expect(ended.mvp?.playerId).toBe(guest.id);
    expect(ended.stats[0]).toMatchObject({
      id: guest.id,
      damageDealt: 0,
      kdRatio: 0,
    });

    const transferredState = (await hostTransferPromise) as RoomState;
    expect(transferredState.hostId).toBe(guest.id);

    const returnRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      guest.emit('match:return_lobby', resolve);
    });
    expect(returnRes.ok).toBe(true);
  });

  it('room:quick_match, aktif maçta host match:return_lobby ve Socket.IO üzerinden 2v2 akışı çalışır', async () => {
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
          { nickname: 'Hizli1', format: '2v2' },
          resolve
        );
      }
    );
    expect(noRoom.ok).toBe(false);
    if (!noRoom.ok) expect(noRoom.error.code).toBe('NO_AVAILABLE_ROOM');
    expect(server.roomManager.getRoomCount()).toBe(0);

    // Host açık 2v2 oda kurar
    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'Host2',
          roomName: 'AVM 2v2',
          format: '2v2',
          endCondition: 'kills_25',
        },
        resolve
      );
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // quickJoiner room:quick_match ile 2v2 odaya katılır
    const quickJoined = await new Promise<
      AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>
    >((resolve) => {
      quickJoiner.emit(
        'room:quick_match',
        { nickname: 'Hizli1', format: '2v2', weaponId: 'rifle' },
        resolve
      );
    });
    expect(quickJoined.ok).toBe(true);
    if (!quickJoined.ok) return;
    expect(quickJoined.data.room.code).toBe(created.data.room.code);
    expect(quickJoined.data.room.maxTeamSize).toBe(2);
    expect(quickJoined.data.snapshot).toBeUndefined();

    // Maçı başlat -> aktif maçta üçüncü oyuncu room:quick_match ile doğrudan katılır ve snapshot alır
    const startRes = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:start', resolve);
    });
    expect(startRes.ok).toBe(true);

    const midJoiner = await connectClient(baseUrl);
    sockets.push(midJoiner);
    const hostMidSnapPromise = waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === midJoiner.id)
    );
    const midQuickJoined = await new Promise<
      AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>
    >((resolve) => {
      midJoiner.emit(
        'room:quick_match',
        { nickname: 'AktifHizli', format: '2v2', weaponId: 'smg' },
        resolve
      );
    });
    expect(midQuickJoined.ok).toBe(true);
    if (!midQuickJoined.ok) return;
    expect(midQuickJoined.data.room.code).toBe(created.data.room.code);
    expect(midQuickJoined.data.snapshot).toBeDefined();
    expect(
      midQuickJoined.data.snapshot?.players.some(
        (p) => p.id === midJoiner.id && !p.isBot && p.isAlive
      )
    ).toBe(true);
    const hostMidSnap = (await hostMidSnapPromise) as MatchSnapshot;
    expect(hostMidSnap.players.some((p) => p.id === midJoiner.id)).toBe(true);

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
    expect(returnedRoom.players).toHaveLength(3);
  });

  it('varsayılan (trustProxy=0) modda sahte x-forwarded-for, x-real-ip ve cf-connecting-ip rotasyonuyla şifre kilidi atlatılamaz', async () => {
    delete process.env.TRUST_PROXY;
    delete process.env.TRUSTED_PROXIES;
    process.env.CLIENT_IP_HEADER = 'cf-connecting-ip,true-client-ip';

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

    // Saldırgan her yeni soket bağlantısında farklı sahte XFF, X-Real-IP ve CF-Connecting-IP gönderir
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'x-forwarded-for': `203.0.113.${i + 1}`,
        'x-real-ip': `198.51.100.${i + 1}`,
        'cf-connecting-ip': `176.88.124.${i + 1}`,
        'true-client-ip': `176.88.125.${i + 1}`,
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
      'cf-connecting-ip': '176.88.124.250',
      'true-client-ip': '176.88.125.250',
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

  it('CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip + TRUST_PROXY=1 ile çok hoplu Render/Cloudflare XFF altında yeni soketlerde 6. yanlış deneme RATE_LIMITED döner', async () => {
    process.env.TRUST_PROXY = '1';
    process.env.CLIENT_IP_HEADER = 'cf-connecting-ip,true-client-ip';
    delete process.env.TRUSTED_PROXIES;

    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl, {
      'cf-connecting-ip': '198.51.100.1',
      'x-forwarded-for': '198.51.100.1, 172.71.195.10, 10.226.90.10',
    });
    sockets.push(host);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'CloudflareHost',
          roomName: 'Render CF Proxy Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    const realClientIp = '176.88.124.42';

    // Her yeni sokette değişen Cloudflare edge & Render LB hop IP'lerine rağmen cf-connecting-ip sabit kalır
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'cf-connecting-ip': realClientIp,
        'x-forwarded-for': `203.0.113.${i + 1}, ${realClientIp}, 172.71.195.${120 + i}, 10.226.90.${60 + i}`,
      });
      const res = await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `CFBot${i}`, code, password: 'yanlis' }, resolve);
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_PASSWORD');
      sock.disconnect();
    }

    // 6. yeni soket bağlantısında yanlış şifre denemesi RATE_LIMITED döner
    const sixthSock = await connectClient(baseUrl, {
      'cf-connecting-ip': realClientIp,
      'x-forwarded-for': '203.0.113.9, 176.88.124.42, 172.71.195.123, 10.226.90.65',
    });
    sockets.push(sixthSock);
    const sixthRes = await new Promise<AckResponse<unknown>>((resolve) => {
      sixthSock.emit(
        'room:join',
        { nickname: 'CFBlocked', code, password: 'yanlis' },
        resolve
      );
    });
    expect(sixthRes.ok).toBe(false);
    if (!sixthRes.ok) expect(sixthRes.error.code).toBe('RATE_LIMITED');

    // Farklı gerçek istemci IP'si (cf-connecting-ip) doğru şifreyle sorunsuz katılır
    const legitSock = await connectClient(baseUrl, {
      'cf-connecting-ip': '198.51.100.77',
      'x-forwarded-for': '198.51.100.77, 172.71.195.123, 10.226.90.65',
    });
    sockets.push(legitSock);
    const legitRes = await new Promise<AckResponse<unknown>>((resolve) => {
      legitSock.emit(
        'room:join',
        { nickname: 'TemizCF', code, password: 'dogru-sifre' },
        resolve
      );
    });
    expect(legitRes.ok).toBe(true);
  });

  it('CLIENT_IP_HEADER tanımsızken TRUST_PROXY=1 modunda sahte cf-connecting-ip yok sayılır', async () => {
    process.env.TRUST_PROXY = '1';
    delete process.env.CLIENT_IP_HEADER;
    delete process.env.TRUSTED_PROXIES;

    server = createBreakshooterServer({ enableGameLoop: false });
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
          nickname: 'NoCfHeaderHost',
          roomName: 'CF Spoof Ignore Test',
          format: '1v1',
          endCondition: 'kills_10',
          password: 'dogru-sifre',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    // Saldırgan her bağlantıda farklı sahte cf-connecting-ip gönderir; CLIENT_IP_HEADER tanımsız olduğundan XFF sağ ucu kullanılır
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sock = await connectClient(baseUrl, {
        'cf-connecting-ip': `176.88.124.${i + 1}`,
        'x-forwarded-for': `203.0.113.${i + 1}, 198.51.100.42`,
      });
      const res = await new Promise<AckResponse<unknown>>((resolve) => {
        sock.emit('room:join', { nickname: `FakeCF${i}`, code, password: 'yanlis' }, resolve);
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe('INVALID_PASSWORD');
      sock.disconnect();
    }

    const sixthSock = await connectClient(baseUrl, {
      'cf-connecting-ip': '176.88.124.250',
      'x-forwarded-for': '203.0.113.250, 198.51.100.42',
    });
    sockets.push(sixthSock);
    const blocked = await new Promise<AckResponse<unknown>>((resolve) => {
      sixthSock.emit(
        'room:join',
        { nickname: 'FakeCFBlocked', code, password: 'dogru-sifre' },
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
    const teammate = await connectClient(baseUrl);
    sockets.push(host, opponent, teammate);

    const created = await new Promise<
      AckResponse<{ room: RoomState; playerId: string }>
    >((resolve) => {
      host.emit(
        'room:create',
        {
          nickname: 'AfkHost',
          roomName: 'AFK Live',
          format: '2v2',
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
      teammate.emit('room:join', { nickname: 'Yedek', code }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit(
        'lobby:set_role',
        { role: 'red', targetPlayerId: teammate.id },
        resolve
      );
    });

    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });

    const transferPromise = waitForEvent(
      teammate,
      'room:state',
      (st) => st.status === 'finished' && st.hostId === teammate.id
    );
    const autoLobbyPromise = waitForEvent(
      teammate,
      'room:state',
      (st) => st.status === 'waiting'
    );

    // Mavi takımdaki Rakip ayrılınca maç biter -> host (AfkHost) işlem yapmaz -> 120ms'de yetki takım arkadaşına geçer -> 120ms sonra waiting'e döner
    opponent.emit('room:leave');

    const transferred = (await transferPromise) as RoomState;
    expect(transferred.hostId).toBe(teammate.id);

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

  it('tekil CORS_ORIGIN ayarında izinli Origin için ACAO döner, izinsiz Origin için ACAO başlığı hiç dönmez', async () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGIN = 'https://breakshooter.vercel.app';

    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const allowedRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://breakshooter.vercel.app' },
    });
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers.get('access-control-allow-origin')).toBe(
      'https://breakshooter.vercel.app'
    );

    const disallowedRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://evil.example' },
    });
    expect(disallowedRes.status).toBe(200);
    expect(disallowedRes.headers.get('access-control-allow-origin')).toBeNull();

    await server.close();
    server = null;

    // Açık tekil options.corsOrigin string'i verildiğinde de izinsiz origin'e ACAO dönmez
    server = createBreakshooterServer({
      enableGameLoop: false,
      corsOrigin: 'https://breakshooter.vercel.app',
    });
    const port2 = await server.start(0);
    const baseUrl2 = `http://127.0.0.1:${port2}`;

    const allowedExplicit = await fetch(`${baseUrl2}/health`, {
      headers: { Origin: 'https://breakshooter.vercel.app' },
    });
    expect(allowedExplicit.status).toBe(200);
    expect(allowedExplicit.headers.get('access-control-allow-origin')).toBe(
      'https://breakshooter.vercel.app'
    );

    const disallowedExplicit = await fetch(`${baseUrl2}/health`, {
      headers: { Origin: 'https://evil.example' },
    });
    expect(disallowedExplicit.status).toBe(200);
    expect(disallowedExplicit.headers.get('access-control-allow-origin')).toBeNull();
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
          endCondition: 'time_300',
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
        { format: '1v1', endCondition: 'time_600' },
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

  it('v0.3 Socket.IO: player:switch_slot (reload iptali), player:melee (match:melee) ve player:throw_grenade (snapshot.grenades + match:grenade_explode) uçtan uca çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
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
          nickname: 'Komando',
          roomName: 'v0.3 Combat Test',
          format: '1v1',
          endCondition: 'kills_10',
          weaponId: 'shotgun',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('room:join', { nickname: 'Rakip', code }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:deploy', {}, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('player:deploy', {}, resolve);
    });

    // 1 el ateş edip reload başlat, sonra bıçağa geç -> reload iptal olur
    host.emit('player:shoot', {
      seq: 1,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });
    await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.ammo === 5)
    );

    const reloadAck = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:reload', resolve);
    });
    expect(reloadAck.ok).toBe(true);

    const knifeSwitchAck = await new Promise<AckResponse<{ slot: EquipmentSlot }>>(
      (resolve) => {
        host.emit('player:switch_slot', { slot: 'knife' }, resolve);
      }
    );
    expect(knifeSwitchAck.ok).toBe(true);
    if (knifeSwitchAck.ok) expect(knifeSwitchAck.data.slot).toBe('knife');

    // Bıçak savur -> guest match:melee olayını alır
    const meleePromise = waitForEvent(guest, 'match:melee');
    host.emit('player:melee', {
      seq: 2,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });
    const meleeEvent = (await meleePromise) as MatchMeleeEvent;
    expect(meleeEvent.attackerId).toBe(host.id);
    expect(meleeEvent.team).toBe('red');

    // Bomba slotuna geç ve fırlat -> snapshot.grenades 1 olur, 2 sn sonra match:grenade_explode yayınlanır
    const grenadeSwitchAck = await new Promise<AckResponse<{ slot: EquipmentSlot }>>(
      (resolve) => {
        host.emit('player:switch_slot', { slot: 'grenade' }, resolve);
      }
    );
    expect(grenadeSwitchAck.ok).toBe(true);

    const thrownSnapPromise = waitForEvent(
      guest,
      'match:snapshot',
      (snap) => snap.grenades.length === 1
    );
    const hostExplodePromise = waitForEvent(
      host,
      'match:grenade_explode',
      undefined,
      4000
    );
    const explodePromise = waitForEvent(guest, 'match:grenade_explode', undefined, 4000);

    host.emit('player:throw_grenade', {
      seq: 3,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });

    const thrownSnap = (await thrownSnapPromise) as MatchSnapshot;
    expect(thrownSnap.grenades).toHaveLength(1);
    expect(thrownSnap.grenades[0].ownerId).toBe(host.id);
    const hostAfterThrow = thrownSnap.players.find((p) => p.id === host.id)!;
    expect(hostAfterThrow.grenades).toBe(0);
    expect(hostAfterThrow.activeSlot).toBe('primary');
    expect(hostAfterThrow.isReloading).toBe(false);

    // 0 bombayla tekrar grenade slotuna geçiş reddedilir
    const blockedSwitch = await new Promise<AckResponse<{ slot: EquipmentSlot }>>(
      (resolve) => {
        host.emit('player:switch_slot', { slot: 'grenade' }, resolve);
      }
    );
    expect(blockedSwitch.ok).toBe(false);

    const [hostExplodeEvent, explodeEvent] = (await Promise.all([
      hostExplodePromise,
      explodePromise,
    ])) as [MatchGrenadeExplodeEvent, MatchGrenadeExplodeEvent];
    expect(explodeEvent.ownerId).toBe(host.id);
    expect(explodeEvent.team).toBe('red');
    expect(explodeEvent.radius).toBe(GRENADE_CONFIG.blastRadiusMeters);
    expect(Number.isFinite(explodeEvent.position.x)).toBe(true);
    expect(Number.isFinite(explodeEvent.position.y)).toBe(true);
    expect(Number.isFinite(explodeEvent.position.z)).toBe(true);
    expect(hostExplodeEvent).toEqual(explodeEvent);
  });

  it('v0.4 Socket.IO: Tisaş M1911 tabanca slotu, ateş (weaponId: pistol), reload, ADS sunucu otoritesi ve bıçakta ADS reddi uçtan uca çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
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
          nickname: 'TabancaHost',
          roomName: 'v0.4 M1911 Test',
          format: '1v1',
          endCondition: 'kills_10',
          weaponId: 'rifle',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('room:join', { nickname: 'Rakip', code }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:deploy', {}, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('player:deploy', {}, resolve);
    });

    // Tabanca slotuna geç
    const pistolSwitchAck = await new Promise<AckResponse<{ slot: EquipmentSlot }>>(
      (resolve) => {
        host.emit('player:switch_slot', { slot: 'pistol' }, resolve);
      }
    );
    expect(pistolSwitchAck.ok).toBe(true);
    if (pistolSwitchAck.ok) expect(pistolSwitchAck.data.slot).toBe('pistol');

    // Tabancayla ateş -> match:shot weaponId === 'pistol' ve pistolAmmo 7 -> 6
    const pistolShotPromise = waitForEvent(guest, 'match:shot');
    host.emit('player:shoot', {
      seq: 1,
      clientTimeMs: Date.now(),
      yaw: Math.PI,
      pitch: 0,
    });
    const pistolShot = (await pistolShotPromise) as MatchShotEvent;
    expect(pistolShot.weaponId).toBe('pistol');
    expect(pistolShot.hits).toHaveLength(1);

    // Tabancada ads: true girdisi gönder -> snapshot.isAds === true, pistolAmmo === 6
    host.emit('player:input', {
      seq: 1,
      dt: 1 / 60,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });

    const pistolAdsSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) =>
        snap.players.some(
          (p) => p.id === host.id && p.lastProcessedSeq >= 1 && p.activeSlot === 'pistol'
        )
    )) as MatchSnapshot;
    const hostPistolNet = pistolAdsSnap.players.find((p) => p.id === host.id)!;
    expect(hostPistolNet.ammo).toBe(25);
    expect(hostPistolNet.reserveAmmo).toBe(150);
    expect(hostPistolNet.pistolAmmo).toBe(6);
    expect(hostPistolNet.pistolReserveAmmo).toBe(28);
    expect(hostPistolNet.isAds).toBe(true);
    expect(hostPistolNet.stamina).toBe(100);

    // Reload başlat -> isAds anında false olur
    const reloadAck = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:reload', resolve);
    });
    expect(reloadAck.ok).toBe(true);

    const reloadingSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.isReloading)
    )) as MatchSnapshot;
    expect(reloadingSnap.players.find((p) => p.id === host.id)!.isAds).toBe(false);

    // Bıçağa geç + ads: true gönder -> reload iptal olur ve sunucu isAds: false zorlar
    const knifeSwitchAck = await new Promise<AckResponse<{ slot: EquipmentSlot }>>(
      (resolve) => {
        host.emit('player:switch_slot', { slot: 'knife' }, resolve);
      }
    );
    expect(knifeSwitchAck.ok).toBe(true);

    host.emit('player:input', {
      seq: 2,
      dt: 1 / 60,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });

    const knifeSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) =>
        snap.players.some(
          (p) => p.id === host.id && p.lastProcessedSeq >= 2 && p.activeSlot === 'knife'
        )
    )) as MatchSnapshot;
    const hostKnifeNet = knifeSnap.players.find((p) => p.id === host.id)!;
    expect(hostKnifeNet.isReloading).toBe(false);
    expect(hostKnifeNet.isAds).toBe(false);
  });

  it('v1.9.1 Socket.IO: Omnimovement Sprint (6.1875 m/s + stamina), ADS sprint kesmesi (3.96 m/s), Slide (20 stamina) ve strict boolean doğrulaması canlı soket üzerinden çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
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
          nickname: 'V19Host',
          roomName: 'v1.9.1 Live Test',
          format: '1v1',
          endCondition: 'kills_10',
          weaponId: 'rifle',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('room:join', { nickname: 'Rakip', code }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:deploy', {}, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('player:deploy', {}, resolve);
    });

    // Başlangıç konumunu al (red_1: z = -21.2, +Z yönünde açık alan; yaw = Math.PI -> forward: +1 -> +Z)
    const deployedSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.isAlive)
    )) as MatchSnapshot;
    const z0 = deployedSnap.players.find((p) => p.id === host.id)!.z;

    // 1. Omnimovement Sprint (geri yönde forward: -1, sprint: true, 6 tick = 0.10 sn) -> 6.1875 * 0.1 = 0.61875 m ve stamina ~98.33
    for (let seq = 1; seq <= 6; seq += 1) {
      host.emit('player:input', {
        seq,
        dt: 1 / 60,
        forward: -1,
        strafe: 0,
        sprint: true,
        walk: false,
        crouch: false,
        jump: false,
        ads: false,
        yaw: Math.PI,
        pitch: 0,
      });
    }

    const sprintSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 6)
    )) as MatchSnapshot;
    const hostSprint = sprintSnap.players.find((p) => p.id === host.id)!;
    expect(Math.abs(hostSprint.z - z0)).toBeCloseTo(6.1875 * 0.1, 2);
    expect(hostSprint.stamina).toBeLessThan(99);
    expect(hostSprint.sprintExhausted).toBe(false);

    // 2. ADS + sprint: true (6 tick = 0.10 sn) -> ADS sprint'i keser, hız 4.95 * 0.8 = 3.96 m/s (0.396 m)
    for (let seq = 7; seq <= 12; seq += 1) {
      host.emit('player:input', {
        seq,
        dt: 1 / 60,
        forward: 1,
        strafe: 0,
        sprint: true,
        walk: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      });
    }

    const adsSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 12)
    )) as MatchSnapshot;
    const hostAds = adsSnap.players.find((p) => p.id === host.id)!;
    expect(hostAds.isAds).toBe(true);
    expect(hostAds.isSprinting).toBe(false);
    expect(Math.abs(hostAds.z - hostSprint.z)).toBeCloseTo(3.96 * 0.1, 2);

    // 3. Strict boolean reddi: string 'true' sprint/slide/ads reddedilir -> normal yürüyüş 4.95 * 0.1 = 0.495 m
    for (let seq = 13; seq <= 18; seq += 1) {
      host.emit('player:input', {
        seq,
        dt: 1 / 60,
        forward: 1,
        strafe: 0,
        sprint: 'true' as unknown as boolean,
        walk: true,
        crouch: false,
        jump: false,
        slide: 'true' as unknown as boolean,
        ads: 'false' as unknown as boolean,
        yaw: Math.PI,
        pitch: 0,
      });
    }

    const strictSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 18)
    )) as MatchSnapshot;
    const hostStrict = strictSnap.players.find((p) => p.id === host.id)!;
    expect(hostStrict.isAds).toBe(false);
    expect(hostStrict.isSprinting).toBe(false);
    expect(hostStrict.isSliding).toBe(false);
    expect(Math.abs(hostStrict.z - hostAds.z)).toBeCloseTo(4.95 * 0.1, 2);

    // 4. Canlı soket üzerinden sprint + slide tetikleme -> isSliding: true, stamina <= 80
    host.emit('player:input', {
      seq: 19,
      dt: 1 / 60,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      slide: true,
      ads: false,
      yaw: Math.PI,
      pitch: 0,
    });
    const slideSnap = (await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.lastProcessedSeq >= 19)
    )) as MatchSnapshot;
    const hostSlide = slideSnap.players.find((p) => p.id === host.id)!;
    expect(hostSlide.isSliding).toBe(true);
    expect(hostSlide.slideKind).toBe('sprint');
    expect(hostSlide.stamina).toBeLessThanOrEqual(
      PLAYER_PHYSICS.maxStamina - PLAYER_PHYSICS.slideStaminaCost + 0.5
    );
  });

  it('v0.7 Socket.IO: presence:updated ve net:ping onlineCount istemci bağlandıkça/ayrıldıkça 1 -> 2 -> 3 -> 2 -> 1 tam doğru güncellenir', async () => {
    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const pingOnline = (sock: TestSocket): Promise<number | undefined> =>
      new Promise((resolve) => {
        sock.emit('net:ping', { sentAt: Date.now() }, (res) => resolve(res.onlineCount));
      });

    // 1. istemci bağlanınca presence:updated(1) gelir
    const c1: TestSocket = createClient(baseUrl, {
      transports: ['websocket'],
      forceNew: true,
    });
    sockets.push(c1);
    const p1Promise = waitForEvent(c1, 'presence:updated', (p) => p.onlineCount === 1);
    await new Promise<void>((resolve, reject) => {
      c1.once('connect', () => resolve());
      c1.once('connect_error', reject);
    });
    expect((await p1Promise).onlineCount).toBe(1);
    expect(await pingOnline(c1)).toBe(1);

    // 2. istemci bağlanınca c1 ve c2 için onlineCount === 2
    const c1Sees2 = waitForEvent(c1, 'presence:updated', (p) => p.onlineCount === 2);
    const c2 = await connectClient(baseUrl);
    sockets.push(c2);
    expect((await c1Sees2).onlineCount).toBe(2);
    expect(await pingOnline(c1)).toBe(2);
    expect(await pingOnline(c2)).toBe(2);

    // 3. istemci bağlanınca onlineCount === 3
    const c1Sees3 = waitForEvent(c1, 'presence:updated', (p) => p.onlineCount === 3);
    const c2Sees3 = waitForEvent(c2, 'presence:updated', (p) => p.onlineCount === 3);
    const c3 = await connectClient(baseUrl);
    sockets.push(c3);
    expect((await c1Sees3).onlineCount).toBe(3);
    expect((await c2Sees3).onlineCount).toBe(3);
    expect(await pingOnline(c3)).toBe(3);

    // 3. istemci ayrılınca kalanlar 2 alır
    const c1Down2 = waitForEvent(c1, 'presence:updated', (p) => p.onlineCount === 2);
    const c2Down2 = waitForEvent(c2, 'presence:updated', (p) => p.onlineCount === 2);
    c3.disconnect();
    expect((await c1Down2).onlineCount).toBe(2);
    expect((await c2Down2).onlineCount).toBe(2);
    expect(await pingOnline(c1)).toBe(2);

    // 2. istemci ayrılınca c1 1 alır
    const c1Down1 = waitForEvent(c1, 'presence:updated', (p) => p.onlineCount === 1);
    c2.disconnect();
    expect((await c1Down1).onlineCount).toBe(1);
    expect(await pingOnline(c1)).toBe(1);
  });

  it('v0.7 Socket.IO: player:heal tam yaşam döngüsü (100 HP reddi, match:heal start/complete, 600 ms aksiyon kilidi, +50 HP ve allowHeal rate-limit)', async () => {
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
          nickname: 'IgneHost',
          roomName: 'v0.7 Heal Test',
          format: '1v1',
          endCondition: 'kills_10',
          weaponId: 'rifle',
        },
        resolve
      );
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('room:join', { nickname: 'AticiGuest', code, weaponId: 'rifle' }, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('match:start', resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      host.emit('player:deploy', {}, resolve);
    });
    await new Promise<AckResponse<unknown>>((resolve) => {
      guest.emit('player:deploy', {}, resolve);
    });

    const engine = server.roomManager.getMatchEngine(code)!;
    expect(engine.getPlayerState(host.id!)!.healCharges).toBe(1);

    // 100 HP iken player:heal INVALID_STATE döner ve hak harcamaz
    const fullHpAck = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:heal', resolve);
    });
    expect(fullHpAck.ok).toBe(false);
    if (!fullHpAck.ok) expect(fullHpAck.error.code).toBe('INVALID_STATE');
    expect(engine.getPlayerState(host.id!)!.healCharges).toBe(1);

    // İki oyuncuyu AVM haritasındaki açık x = 6.0 koridoruna yürüt (spawn koruma 3.0 sn de biter)
    let simNow = Date.now();
    let hostSeq = 0;
    let guestSeq = 0;
    const driveBoth = (
      ticks: number,
      hostMove: { forward: number; strafe: number },
      guestMove: { forward: number; strafe: number }
    ) => {
      for (let i = 0; i < ticks; i += 1) {
        engine.enqueueInput(host.id!, {
          seq: ++hostSeq,
          dt: SERVER_TICK_DT,
          forward: hostMove.forward,
          strafe: hostMove.strafe,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: Math.PI,
          pitch: 0,
        });
        engine.enqueueInput(guest.id!, {
          seq: ++guestSeq,
          dt: SERVER_TICK_DT,
          forward: guestMove.forward,
          strafe: guestMove.strafe,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        });
        simNow += Math.round(SERVER_TICK_DT * 1000);
        engine.step(SERVER_TICK_DT, simNow);
      }
    };

    // red_1 (-9.2, -21.2) -> x=0 -> z=-17.5 -> x=6.0; blue_1 (-9.2, +21.2) -> x=0 -> z=+17.5 -> x=6.0
    driveBoth(100, { forward: 0, strafe: -1 }, { forward: 0, strafe: 1 });
    driveBoth(42, { forward: 1, strafe: 0 }, { forward: 1, strafe: 0 });
    driveBoth(66, { forward: 0, strafe: -1 }, { forward: 0, strafe: 1 });

    const hostPos = engine.getPlayerState(host.id!)!;
    const guestPos = engine.getPlayerState(guest.id!)!;
    expect(hostPos.spawnProtected).toBe(false);
    expect(guestPos.spawnProtected).toBe(false);

    const aimYawToHost = Math.atan2(-(hostPos.x - guestPos.x), -(hostPos.z - guestPos.z));

    // guest, host'u üst gövdeden vurur (2 x 14 = 28 -> 72 HP; 3 atış = 42 -> 58 HP; uzak mesafe falloff ile de <= 65 HP)
    for (let s = 1; s <= 3; s += 1) {
      simNow += 150;
      engine.step(SERVER_TICK_DT, simNow);
      engine.handleShoot(
        guest.id!,
        { seq: s, clientTimeMs: simNow, yaw: aimYawToHost, pitch: -0.01 },
        simNow
      );
    }
    const damagedHp = engine.getPlayerState(host.id!)!.hp;
    expect(damagedHp).toBeLessThan(70);

    // host Socket.IO üzerinden player:heal gönderir -> match:heal(start) + immediate snapshot yayınlanır
    const startHealEventPromise = waitForEvent(
      guest,
      'match:heal',
      (ev) => ev.playerId === host.id && ev.phase === 'start'
    );
    const startSnapPromise = waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.id === host.id && p.isHealing && p.healCharges === 0)
    );

    const healAck = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:heal', resolve);
    });
    expect(healAck.ok).toBe(true);

    const startHealEv = (await startHealEventPromise) as MatchHealEvent;
    expect(startHealEv).toEqual({
      playerId: host.id,
      team: 'red',
      phase: 'start',
    });

    const startSnap = (await startSnapPromise) as MatchSnapshot;
    const hostHealingSnap = startSnap.players.find((p) => p.id === host.id)!;
    expect(hostHealingSnap.healCharges).toBe(0);
    expect(hostHealingSnap.isHealing).toBe(true);
    expect(hostHealingSnap.healRemainingMs).toBe(HEAL_INJECTOR_CONFIG.useDurationMs);

    // 600 ms boyunca slot değiştirme ve reload reddedilir
    const lockedSwitch = await new Promise<AckResponse<{ slot: EquipmentSlot }>>((resolve) => {
      host.emit('player:switch_slot', { slot: 'knife' }, resolve);
    });
    expect(lockedSwitch.ok).toBe(false);
    if (!lockedSwitch.ok) expect(lockedSwitch.error.code).toBe('INVALID_STATE');

    const lockedReload = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:reload', resolve);
    });
    expect(lockedReload.ok).toBe(false);
    if (!lockedReload.ok) expect(lockedReload.error.code).toBe('INVALID_STATE');

    // 600 ms ilerlet -> match:heal(complete) + immediate snapshot yayınlanır, +50 HP eklenir (max 100 HP)
    const completeHealPromise = waitForEvent(
      guest,
      'match:heal',
      (ev) => ev.playerId === host.id && ev.phase === 'complete'
    );
    const completeSnapPromise = waitForEvent(
      host,
      'match:snapshot',
      (snap) =>
        snap.players.some(
          (p) =>
            p.id === host.id &&
            !p.isHealing &&
            p.hp === Math.min(100, damagedHp + HEAL_INJECTOR_CONFIG.healAmount)
        )
    );

    for (let i = 0; i < 37; i += 1) {
      simNow += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, simNow);
    }

    const expectedHp = Math.min(100, damagedHp + HEAL_INJECTOR_CONFIG.healAmount);
    const completeEv = (await completeHealPromise) as MatchHealEvent;
    expect(completeEv).toEqual({
      playerId: host.id,
      team: 'red',
      phase: 'complete',
      healAmount: expectedHp - damagedHp,
      newHp: expectedHp,
    });

    const completeSnap = (await completeSnapPromise) as MatchSnapshot;
    const hostAfterHeal = completeSnap.players.find((p) => p.id === host.id)!;
    expect(hostAfterHeal.isHealing).toBe(false);
    expect(hostAfterHeal.healRemainingMs).toBe(0);
    expect(hostAfterHeal.healCharges).toBe(0);
    expect(hostAfterHeal.healRechargeRemainingMs).toBeGreaterThan(29_000);
    expect(hostAfterHeal.healRechargeRemainingMs).toBeLessThanOrEqual(
      HEAL_INJECTOR_CONFIG.rechargeCooldownMs
    );
    expect(hostAfterHeal.hp).toBe(expectedHp);

    // Rate-limit: guest art arda healBurst + 1 kez player:heal gönderirse sonuncusu RATE_LIMITED döner
    const burstResults: Array<AckResponse<{ ok: true }>> = [];
    for (let i = 0; i <= RATE_LIMITS.healBurst; i += 1) {
      const res = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
        guest.emit('player:heal', resolve);
      });
      burstResults.push(res);
    }
    const lastRes = burstResults[burstResults.length - 1];
    expect(lastRes.ok).toBe(false);
    if (!lastRes.ok) expect(lastRes.error.code).toBe('RATE_LIMITED');
  });

  it('v1.1.0 Socket.IO üzerinden 3v3/4v4/time_180 reddi, time_600 kabulü ve Yıkıcı Mod (shotgun_only) zorlaması çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: false });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    // Kaldırılan format ve süreler reddedilir
    const badFormat = await new Promise<AckResponse<{ room: RoomState; playerId: string }>>(
      (resolve) => {
        host.emit(
          'room:create',
          {
            nickname: 'HostV11',
            roomName: 'Gecersiz',
            format: '4v4' as never,
            endCondition: 'kills_25',
          },
          resolve
        );
      }
    );
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) expect(badFormat.error.code).toBe('INVALID_SETTINGS');

    const badEnd = await new Promise<AckResponse<{ room: RoomState; playerId: string }>>(
      (resolve) => {
        host.emit(
          'room:create',
          {
            nickname: 'HostV11',
            roomName: 'Gecersiz Sure',
            format: '2v2',
            endCondition: 'time_180' as never,
          },
          resolve
        );
      }
    );
    expect(badEnd.ok).toBe(false);
    if (!badEnd.ok) expect(badEnd.error.code).toBe('INVALID_SETTINGS');

    // Yıkıcı Mod + 10 Dakika (time_600) oda oluşturma
    const created = await new Promise<AckResponse<{ room: RoomState; playerId: string }>>(
      (resolve) => {
        host.emit(
          'room:create',
          {
            nickname: 'HostV11',
            roomName: 'Yikici AVM',
            format: '2v2',
            endCondition: 'time_600',
            gameMode: 'shotgun_only',
            weaponId: 'rifle',
          },
          resolve
        );
      }
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.data.room.gameMode).toBe('shotgun_only');
    expect(created.data.room.endCondition).toBe('time_600');
    expect(created.data.room.players[0].weaponId).toBe('shotgun');

    // Misafir katılır ve lobide rifle seçmeye çalışırsa reddedilir
    const joined = await new Promise<AckResponse<{ room: RoomState; playerId: string }>>(
      (resolve) => {
        guest.emit(
          'room:join',
          { nickname: 'GuestV11', code: created.data.room.code, weaponId: 'smg' },
          resolve
        );
      }
    );
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(
      joined.data.room.players.find((p) => p.id === joined.data.playerId)?.weaponId
    ).toBe('shotgun');

    const lobbyRifle = await new Promise<AckResponse<{ weaponId: string }>>((resolve) => {
      guest.emit('lobby:select_weapon', { weaponId: 'rifle' }, resolve);
    });
    expect(lobbyRifle.ok).toBe(false);
    if (!lobbyRifle.ok) expect(lobbyRifle.error.code).toBe('INVALID_WEAPON');

    // Maçı başlat ve deploy et -> tabanca ve bomba slotları reddedilir, bıçak kabul edilir
    const snapPromise = waitForEvent(host, 'match:snapshot');
    const started = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('match:start', resolve);
    });
    expect(started.ok).toBe(true);
    const snap = (await snapPromise) as MatchSnapshot;
    expect(snap.gameMode).toBe('shotgun_only');
    expect(snap.remainingSeconds).toBe(600);

    await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('player:deploy', resolve);
    });

    const pistolSwitch = await new Promise<AckResponse<{ slot: string }>>((resolve) => {
      host.emit('player:switch_slot', { slot: 'pistol' }, resolve);
    });
    expect(pistolSwitch.ok).toBe(false);
    if (!pistolSwitch.ok) expect(pistolSwitch.error.code).toBe('INVALID_SLOT');

    const grenadeSwitch = await new Promise<AckResponse<{ slot: string }>>((resolve) => {
      host.emit('player:switch_slot', { slot: 'grenade' }, resolve);
    });
    expect(grenadeSwitch.ok).toBe(false);
    if (!grenadeSwitch.ok) expect(grenadeSwitch.error.code).toBe('INVALID_SLOT');

    const knifeSwitch = await new Promise<AckResponse<{ slot: string }>>((resolve) => {
      host.emit('player:switch_slot', { slot: 'knife' }, resolve);
    });
    expect(knifeSwitch.ok).toBe(true);
  });
});
