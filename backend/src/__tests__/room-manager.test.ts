import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  AVM_MATCH_FORMATS,
  DEFAULT_MATCH_END_CONDITION,
  FORMAT_TEAM_CAPACITY,
  LARGE_FORMAT_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  RATE_LIMITS,
  SMALL_FORMAT_END_CONDITIONS,
  type MatchEndCondition,
  type MatchSnapshot,
  type RoomState,
} from '@breakshooter/shared';
import { RoomManager } from '../rooms/RoomManager.js';
import {
  ClientRateLimiter,
  createExpressTrustProxySetting,
  extractClientIp,
  isPrivateOrLoopbackIp,
  resolveProxyTrustConfig,
} from '../security/rateLimiter.js';
import { resolveCorsOrigin } from '../server.js';

describe('RoomManager — Oda, 4v4, Hızlı Maç, Şifre IP Rate-Limit, Aktif Maç Lobi Dönüşü, 15 sn AFK Host', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('şifreli oda şifre sızdırmaz ve IP+oda anahtarıyla reconnect sonrası bile rate-limit uygular', () => {
    const rateLimiter = new ClientRateLimiter();
    const rm = new RoomManager({ enableGameLoop: false, rateLimiter });

    const created = rm.createRoom('p1', {
      nickname: 'Kaptan_99',
      roomName: 'AVM Kapışma #1',
      format: '1v1',
      endCondition: 'kills_10',
      password: 'gizli-sifre',
    });

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const code = created.data.room.code;
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
    expect(created.data.room.hasPassword).toBe(true);
    expect(JSON.stringify(created.data.room)).not.toContain('gizli-sifre');

    const summaries = rm.listRooms();
    expect(summaries).toHaveLength(1);
    expect(summaries[0].hasPassword).toBe(true);
    expect(JSON.stringify(summaries)).not.toContain('gizli-sifre');

    // Aynı IP'den farklı soket ID'leri + aralarında disconnect (removeClient) ile denemeler sayacı SIFIRLAMAZ
    const attackerIp = '203.0.113.42';
    const now = 50_000;
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const sockId = `attacker_sock_${i}`;
      const bad = rm.joinRoom(
        sockId,
        { nickname: 'Misafir', code, password: 'yanlis' },
        { nowMs: now + i * 100, clientIp: attackerIp }
      );
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error.code).toBe('INVALID_PASSWORD');
      rateLimiter.removeClient(sockId); // soket kopsa da IP sayacı korunur
    }

    // Yeni soket ID ile aynı IP'den doğru şifre gelse bile RATE_LIMITED döner
    const blocked = rm.joinRoom(
      'attacker_reconnected',
      { nickname: 'Misafir', code, password: 'gizli-sifre' },
      { nowMs: now + 1000, clientIp: `::ffff:${attackerIp}` }
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('RATE_LIMITED');

    // Farklı IP'deki oyuncu doğru şifre ve davet linkiyle katılabilir
    const joined = rm.joinRoom(
      'p2',
      {
        nickname: 'Mert_TR',
        code: `https://breakshooter.vercel.app/room/${code}`,
        password: 'gizli-sifre',
      },
      { nowMs: now + 1200, clientIp: '198.51.100.7' }
    );
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.data.room.players).toHaveLength(2);
      expect(joined.data.room.players.find((p) => p.id === 'p2')?.role).toBe('blue');
    }
  });

  it('extractClientIp varsayılan (trustProxy=0) modda XFF/X-Real-IP başlıklarını yok sayar ve doğrudan address kullanır', () => {
    // Proxy güveni açıkça etkinleştirilmedikçe XFF ve X-Real-IP kesinlikle yok sayılır
    expect(
      extractClientIp({
        headers: {
          'x-forwarded-for': '203.0.113.9, 198.51.100.42',
          'x-real-ip': '203.0.113.10',
        },
        address: '127.0.0.1',
      })
    ).toBe('127.0.0.1');

    expect(
      extractClientIp(
        {
          headers: {
            'x-forwarded-for': '203.0.113.9',
            'x-real-ip': '203.0.113.10',
          },
          address: '::ffff:10.0.0.5',
        },
        { hopCount: 0 }
      )
    ).toBe('10.0.0.5');

    expect(extractClientIp({ address: '0:0:0:0:0:0:0:1' })).toBe('::1');
    expect(extractClientIp({ address: '::FFFF:c633:642a' })).toBe('198.51.100.42');
  });

  it('extractClientIp trustProxy>0 iken yalnızca güvenilir proxy eşinden sağdan hopCount kadar okur, public peer ve allowlist dışı eşleri reddeder', () => {
    // 1. trustProxy=1 + private/loopback proxy: en sağdaki gerçek istemci IP'si alınır (başa sahte IP ekleme etkisiz)
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.42' },
          address: '127.0.0.1',
        },
        { hopCount: 1 }
      )
    ).toBe('198.51.100.42');

    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': ['203.0.113.1, 203.0.113.2', '::ffff:198.51.100.42'] },
          address: '10.204.0.12',
        },
        { hopCount: 1 }
      )
    ).toBe('198.51.100.42');

    // hopCount=2 (ör. Cloudflare -> Render -> Backend): sağdan 2. IP alınır
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.42, 173.245.48.1' },
          address: '10.0.0.5',
        },
        { hopCount: 2 }
      )
    ).toBe('198.51.100.42');

    // Geçersiz XFF değerinde x-real-ip yerine doğrudan peer IP'ye düşer
    expect(
      extractClientIp(
        {
          headers: {
            'x-forwarded-for': 'not-an-ip; drop table',
            'x-real-ip': '203.0.113.99',
          },
          address: '::ffff:127.0.0.1',
        },
        { hopCount: 1 }
      )
    ).toBe('127.0.0.1');

    // x-real-ip yalnızca x-forwarded-for yoksa VE güvenilir proxy koşulu sağlanıyorsa yedek kullanılır
    expect(
      extractClientIp(
        {
          headers: { 'x-real-ip': '198.51.100.55' },
          address: '172.16.0.10',
        },
        { hopCount: 1 }
      )
    ).toBe('198.51.100.55');

    // 2. trustProxy=1 olsa bile public (güvenilir olmayan) peer IP'den gelen XFF / X-Real-IP YOK SAYILIR
    expect(
      extractClientIp(
        {
          headers: {
            'x-forwarded-for': '203.0.113.1, 198.51.100.42',
            'x-real-ip': '198.51.100.55',
          },
          address: '198.51.100.99',
        },
        { hopCount: 1 }
      )
    ).toBe('198.51.100.99');

    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '198.51.100.42' },
          address: '::ffff:203.0.113.50',
        },
        { hopCount: 1 }
      )
    ).toBe('203.0.113.50');

    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '198.51.100.42' },
          address: '2001:db8::5',
        },
        { hopCount: 1 }
      )
    ).toBe('2001:db8::5');

    // 3. TRUSTED_PROXIES allowlist verildiğinde yalnızca listedeki proxy'lerin başlıkları kabul edilir
    const allowlistConfig = resolveProxyTrustConfig(
      {},
      { TRUST_PROXY: '1', TRUSTED_PROXIES: '10.0.0.5, ::ffff:10.0.0.6' }
    );
    expect(allowlistConfig.hopCount).toBe(1);

    // Listede olan proxy (IPv4 veya IPv4-mapped IPv6): kabul
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.42' },
          address: '::ffff:10.0.0.5',
        },
        allowlistConfig
      )
    ).toBe('198.51.100.42');

    // Private/loopback olsa bile allowlist'te OLMAYAN proxy: reddedilir (peer IP döner)
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.42' },
          address: '10.0.0.99',
        },
        allowlistConfig
      )
    ).toBe('10.0.0.99');

    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '198.51.100.42' },
          address: '127.0.0.1',
        },
        allowlistConfig
      )
    ).toBe('127.0.0.1');

    // Geçersiz TRUSTED_PROXIES değeri fail-closed davranır (hiçbir proxy'ye güvenilmez)
    const invalidAllowlist = resolveProxyTrustConfig(
      {},
      { TRUST_PROXY: 'true', TRUSTED_PROXIES: 'not-an-ip' }
    );
    expect(invalidAllowlist.hopCount).toBe(1);
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '198.51.100.42' },
          address: '127.0.0.1',
        },
        invalidAllowlist
      )
    ).toBe('127.0.0.1');

    // Ortam değişkeni ayrıştırma ve Express trust proxy tutarlılığı
    expect(resolveProxyTrustConfig({}, {}).hopCount).toBe(0);
    expect(resolveProxyTrustConfig({}, { TRUST_PROXY: 'false' }).hopCount).toBe(0);
    expect(resolveProxyTrustConfig({}, { TRUST_PROXY: '0' }).hopCount).toBe(0);
    expect(resolveProxyTrustConfig({}, { TRUST_PROXY: 'true' }).hopCount).toBe(1);
    expect(resolveProxyTrustConfig({}, { TRUST_PROXY: '2' }).hopCount).toBe(2);
    expect(resolveProxyTrustConfig({}, { TRUST_PROXY: '-1' }).hopCount).toBe(0);

    expect(createExpressTrustProxySetting(resolveProxyTrustConfig({}, {}))).toBe(false);
    const expressTrustFn = createExpressTrustProxySetting(allowlistConfig);
    expect(typeof expressTrustFn).toBe('function');
    if (typeof expressTrustFn === 'function') {
      expect(expressTrustFn('10.0.0.5', 0)).toBe(true);
      expect(expressTrustFn('10.0.0.99', 0)).toBe(false);
      expect(expressTrustFn('203.0.113.1', 0)).toBe(false);
      expect(expressTrustFn('10.0.0.5', 1)).toBe(false);
    }

    // RFC1918 / RFC6598 CGNAT / loopback / link-local / ULA kapsam doğrulaması
    expect(isPrivateOrLoopbackIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrLoopbackIp('10.0.0.1')).toBe(true);
    expect(isPrivateOrLoopbackIp('100.63.255.255')).toBe(false);
    expect(isPrivateOrLoopbackIp('100.64.0.0')).toBe(true);
    expect(isPrivateOrLoopbackIp('100.64.12.34')).toBe(true);
    expect(isPrivateOrLoopbackIp('100.127.255.255')).toBe(true);
    expect(isPrivateOrLoopbackIp('::ffff:100.64.0.5')).toBe(true);
    expect(isPrivateOrLoopbackIp('100.128.0.0')).toBe(false);
    expect(isPrivateOrLoopbackIp('100.128.0.1')).toBe(false);
    expect(isPrivateOrLoopbackIp('172.16.0.1')).toBe(true);
    expect(isPrivateOrLoopbackIp('172.31.255.254')).toBe(true);
    expect(isPrivateOrLoopbackIp('172.32.0.1')).toBe(false);
    expect(isPrivateOrLoopbackIp('192.168.1.1')).toBe(true);
    expect(isPrivateOrLoopbackIp('169.254.10.20')).toBe(true);
    expect(isPrivateOrLoopbackIp('::1')).toBe(true);
    expect(isPrivateOrLoopbackIp('fc00::1')).toBe(true);
    expect(isPrivateOrLoopbackIp('fd12:3456::1')).toBe(true);
    expect(isPrivateOrLoopbackIp('fe80::1')).toBe(true);
    expect(isPrivateOrLoopbackIp('203.0.113.1')).toBe(false);
    expect(isPrivateOrLoopbackIp('2001:db8::1')).toBe(false);
  });

  it('extractClientIp CGNAT proxy eşlerini ve CLIENT_IP_HEADER başlıklarını yalnızca TRUST_PROXY>0 + güvenilir eş + açık yapılandırma varken okur', () => {
    const cfConfig = resolveProxyTrustConfig(
      {},
      { TRUST_PROXY: '1', CLIENT_IP_HEADER: 'cf-connecting-ip, true-client-ip' }
    );
    expect(cfConfig.hopCount).toBe(1);
    expect(cfConfig.clientIpHeaders).toEqual(['cf-connecting-ip', 'true-client-ip']);

    // 1. RFC 6598 CGNAT (100.64.0.0/10) Render iç proxy eşi güvenilir sayılır
    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '176.88.124.42',
            'x-forwarded-for': '203.0.113.9, 176.88.124.42, 172.71.195.123, 10.226.90.65',
          },
          address: '100.64.12.34',
        },
        cfConfig
      )
    ).toBe('176.88.124.42');

    // CGNAT eşinde cf-connecting-ip yoksa sıradaki true-client-ip kullanılır
    expect(
      extractClientIp(
        {
          headers: {
            'true-client-ip': '176.88.124.99',
            'x-forwarded-for': '176.88.124.99, 172.71.195.123',
          },
          address: '::ffff:100.127.0.10',
        },
        cfConfig
      )
    ).toBe('176.88.124.99');

    // clientIpHeaders içinde çoklu/geçersiz değer varsa reddedilir ve bir sonraki başlığa/XFF'ye düşer
    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '203.0.113.9, 176.88.124.42',
            'true-client-ip': '176.88.124.55',
          },
          address: '100.64.0.1',
        },
        cfConfig
      )
    ).toBe('176.88.124.55');

    // Hiçbir clientIpHeader mevcut değilse mevcut sağdan hopCount XFF mantığına düşer
    expect(
      extractClientIp(
        {
          headers: { 'x-forwarded-for': '203.0.113.1, 198.51.100.42' },
          address: '100.64.5.5',
        },
        cfConfig
      )
    ).toBe('198.51.100.42');

    // 2. CGNAT aralığı dışındaki public IP (100.128.0.1, 100.63.255.255) güvenilir proxy sayılmaz
    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '176.88.124.42',
            'x-forwarded-for': '176.88.124.42',
          },
          address: '100.128.0.1',
        },
        cfConfig
      )
    ).toBe('100.128.0.1');

    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '176.88.124.42',
            'x-forwarded-for': '176.88.124.42',
          },
          address: '100.63.255.255',
        },
        cfConfig
      )
    ).toBe('100.63.255.255');

    // 3. CLIENT_IP_HEADER tanımsızken sahte cf-connecting-ip başlığı KESİNLİKLE yok sayılır
    const noClientHeaderConfig = resolveProxyTrustConfig({}, { TRUST_PROXY: '1' });
    expect(noClientHeaderConfig.clientIpHeaders).toEqual([]);
    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '203.0.113.77',
            'true-client-ip': '203.0.113.88',
            'x-forwarded-for': '198.51.100.42',
          },
          address: '100.64.12.34',
        },
        noClientHeaderConfig
      )
    ).toBe('198.51.100.42');

    // 4. TRUST_PROXY=0 iken CLIENT_IP_HEADER tanımlı olsa bile sahte cf-connecting-ip KESİNLİKLE yok sayılır
    const disabledProxyConfig = resolveProxyTrustConfig(
      {},
      { TRUST_PROXY: '0', CLIENT_IP_HEADER: 'cf-connecting-ip,true-client-ip' }
    );
    expect(disabledProxyConfig.hopCount).toBe(0);
    expect(
      extractClientIp(
        {
          headers: {
            'cf-connecting-ip': '203.0.113.77',
            'true-client-ip': '203.0.113.88',
            'x-forwarded-for': '198.51.100.42',
          },
          address: '127.0.0.1',
        },
        disabledProxyConfig
      )
    ).toBe('127.0.0.1');
  });

  it('2v2 (4 oyuncu) dahil tüm AVM format kapasitelerini, dolu oda reddini ve uyumsuz format/süre reddini uygular', () => {
    expect(MATCH_FORMATS).toEqual(['1v1', '2v2', '4v4', '6v6']);
    expect(AVM_MATCH_FORMATS).toEqual(['1v1', '2v2']);
    expect(FORMAT_TEAM_CAPACITY['2v2']).toBe(2);
    expect(FORMAT_TEAM_CAPACITY['6v6']).toBe(6);

    const rm = new RoomManager({ enableGameLoop: false });

    // Kaldırılan 3v3, 8v8, AVM için 4v4, time_180 ve geçersiz gameMode reddedilir
    expect(
      rm.createRoom('bad1', {
        nickname: 'Bad1',
        roomName: 'Eski Format',
        format: '3v3' as never,
        endCondition: 'kills_25',
      }).ok
    ).toBe(false);
    expect(
      rm.createRoom('bad8', {
        nickname: 'Bad8',
        roomName: 'Kaldirilan 8v8',
        mapId: 'abandoned_port',
        format: '8v8' as never,
        endCondition: 'kills_50',
      }).ok
    ).toBe(false);
    expect(
      rm.createRoom('bad2', {
        nickname: 'Bad2',
        roomName: 'Eski Format 4',
        format: '4v4' as never,
        endCondition: 'kills_25',
      }).ok
    ).toBe(false);
    expect(
      rm.createRoom('bad3', {
        nickname: 'Bad3',
        roomName: 'Eski Sure',
        format: '2v2',
        endCondition: 'time_180' as never,
      }).ok
    ).toBe(false);
    expect(
      rm.createRoom('bad4', {
        nickname: 'Bad4',
        roomName: 'Gecersiz Mod',
        format: '2v2',
        endCondition: 'time_600',
        gameMode: 'invalid_mode' as never,
      }).ok
    ).toBe(false);

    const created2v2 = rm.createRoom('h1', {
      nickname: 'Host2v2',
      roomName: 'AVM 2v2',
      format: '2v2',
      endCondition: 'time_600',
    });
    expect(created2v2.ok).toBe(true);
    if (!created2v2.ok) return;
    expect(created2v2.data.room.endCondition).toBe('time_600');
    expect(created2v2.data.room.gameMode).toBe('standard');
    const code2v2 = created2v2.data.room.code;

    // 3 oyuncu daha katılır -> 2 Kırmızı + 2 Mavi = 4 aktif oyuncu
    for (let i = 2; i <= 4; i += 1) {
      const res = rm.joinRoom(`p${i}`, { nickname: `Player${i}`, code: code2v2 });
      expect(res.ok).toBe(true);
    }

    const summary2v2 = rm.getRoomSummary(code2v2)!;
    expect(summary2v2.maxPlayers).toBe(4);
    expect(summary2v2.playerCount).toBe(4);
    expect(summary2v2.redCount).toBe(2);
    expect(summary2v2.blueCount).toBe(2);
    expect(summary2v2.gameMode).toBe('standard');

    // 5. kişi tüm takım slotları dolu olduğundan ROOM_FULL alır
    const p5 = rm.joinRoom('p5', { nickname: 'Fazla1', code: code2v2 });
    expect(p5.ok).toBe(false);
    if (!p5.ok) expect(p5.error.code).toBe('ROOM_FULL');

    // Dolu takıma takım değiştirme denemesi TEAM_FULL döner
    const switchRes = rm.setRole('p2', 'red');
    expect(switchRes.ok).toBe(false);
    if (!switchRes.ok) expect(switchRes.error.code).toBe('TEAM_FULL');
  });

  it('quickMatch (Hızlı Maç) şifresiz + uygun (waiting/playing/overtime) + en dolu & en eski odayı seçer; uygun oda yoksa yeni oda kurmadan NO_AVAILABLE_ROOM döner', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // Hiç oda yokken yeni oda KURMAZ ve NO_AVAILABLE_ROOM döner
    const emptyRes = rm.quickMatch('qm0', { nickname: 'Hizli0', format: '2v2' });
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.error.code).toBe('NO_AVAILABLE_ROOM');
    expect(rm.getRoomCount()).toBe(0);

    // Şifreli 2v2 oda (elenmeli)
    rm.createRoom('h_pw', {
      nickname: 'HostPW',
      roomName: 'Şifreli Oda',
      format: '2v2',
      endCondition: 'kills_25',
      password: '123',
    });

    // Farklı format (1v1) oda (elenmeli)
    rm.createRoom('h_1v1', {
      nickname: 'Host1',
      roomName: 'BirBir',
      format: '1v1',
      endCondition: 'kills_25',
    });

    // Dolu 2v2 oda (4/4 gerçek insan -> elenmeli)
    const fullRoom = rm.createRoom('h_full', {
      nickname: 'HostFull',
      roomName: 'Dolu Oda',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!fullRoom.ok) throw new Error('create failed');
    rm.joinRoom('f2', { nickname: 'Full2', code: fullRoom.data.room.code });
    rm.joinRoom('f3', { nickname: 'Full3', code: fullRoom.data.room.code });
    rm.joinRoom('f4', { nickname: 'Full4', code: fullRoom.data.room.code });

    // Finished durumundaki 2v2 oda (1/4 ama bitmiş -> elenmeli)
    const finishedRoom = rm.createRoom('h_fin', {
      nickname: 'HostFin',
      roomName: 'Biten Oda',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!finishedRoom.ok) throw new Error('create failed');
    rm.joinRoom('fin2', { nickname: 'Fin2', code: finishedRoom.data.room.code });
    rm.startMatch('h_fin');
    rm.leaveRoom('fin2');
    expect(rm.getRoomState(finishedRoom.data.room.code)?.status).toBe('finished');

    // Şifreli + playing 2v2 oda (2/4 ama şifreli -> elenmeli)
    const lockedPlaying = rm.createRoom('h_pw_play', {
      nickname: 'HostPWPlay',
      roomName: 'Şifreli Aktif',
      format: '2v2',
      endCondition: 'kills_25',
      password: 'gizli',
    });
    if (!lockedPlaying.ok) throw new Error('create failed');
    rm.joinRoom('pw_p2', {
      nickname: 'PWPlay2',
      code: lockedPlaying.data.room.code,
      password: 'gizli',
    });
    rm.startMatch('h_pw_play');

    // Tamamen gerçek insanla dolu playing 2v2 oda (4/4 -> elenmeli)
    const fullPlaying = rm.createRoom('h_fp', {
      nickname: 'HostFullPlay',
      roomName: 'Dolu Aktif',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!fullPlaying.ok) throw new Error('create failed');
    rm.joinRoom('fp2', { nickname: 'FP2', code: fullPlaying.data.room.code });
    rm.joinRoom('fp3', { nickname: 'FP3', code: fullPlaying.data.room.code });
    rm.joinRoom('fp4', { nickname: 'FP4', code: fullPlaying.data.room.code });
    rm.startMatch('h_fp');

    // Şu ana kadar uygun 2v2 oda yok -> NO_AVAILABLE_ROOM, oda sayısı 6 kalır
    const noneEligible = rm.quickMatch('qm1', { nickname: 'Hizli1', format: '2v2' });
    expect(noneEligible.ok).toBe(false);
    if (!noneEligible.ok) expect(noneEligible.error.code).toBe('NO_AVAILABLE_ROOM');
    expect(rm.getRoomCount()).toBe(6);

    // 3 uygun 2v2 oda oluştur:
    // roomOldOne: 1/4 (eski)
    // roomOldTwo: 2/4 (en dolu + eski) -> BU SEÇİLMELİ
    // roomNewTwo: 2/4 (en dolu ama daha yeni)
    const roomOldOne = rm.createRoom('h_a', {
      nickname: 'HostA',
      roomName: 'Oda A',
      format: '2v2',
      endCondition: 'kills_25',
    });
    const roomOldTwo = rm.createRoom('h_b', {
      nickname: 'HostB',
      roomName: 'Oda B',
      format: '2v2',
      endCondition: 'kills_25',
    });
    const roomNewTwo = rm.createRoom('h_c', {
      nickname: 'HostC',
      roomName: 'Oda C',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!roomOldOne.ok || !roomOldTwo.ok || !roomNewTwo.ok) throw new Error('create failed');

    rm.joinRoom('b2', { nickname: 'MateB', code: roomOldTwo.data.room.code });
    rm.joinRoom('c2', { nickname: 'MateC', code: roomNewTwo.data.room.code });

    const matched = rm.quickMatch('qm2', {
      nickname: 'HizliOyuncu',
      format: '2v2',
      weaponId: 'smg',
    });
    expect(matched.ok).toBe(true);
    if (matched.ok) {
      expect(matched.data.room.code).toBe(roomOldTwo.data.room.code);
      expect(matched.data.snapshot).toBeUndefined();
      const joinedPlayer = matched.data.room.players.find((p) => p.id === 'qm2');
      expect(joinedPlayer?.role).toBe('blue');
      expect(joinedPlayer?.weaponId).toBe('smg');
    }

    // Bir kişi daha Hızlı Maç yaparsa Oda B (3/4 -> en dolu) dolar (4/4)
    const matched2 = rm.quickMatch('qm3', { nickname: 'Hizli3', format: '2v2' });
    expect(matched2.ok).toBe(true);
    if (matched2.ok) {
      expect(matched2.data.room.code).toBe(roomOldTwo.data.room.code);
      expect(matched2.data.room.players.find((p) => p.id === 'qm3')?.role).toBe('red');
    }

    // Artık Oda B (4/4) dolu, sıradaki en dolu oda Oda C (2/4) olmalı
    const matched3 = rm.quickMatch('qm4', { nickname: 'Hizli4', format: '2v2' });
    expect(matched3.ok).toBe(true);
    if (matched3.ok) {
      expect(matched3.data.room.code).toBe(roomNewTwo.data.room.code);
    }

    rm.dispose();
  });

  it('quickMatch devam eden (playing ve overtime) şifresiz, botlu veya boş slotlu maçlara katılır; botu değiştirir veya boş slota eklenir ve snapshot döndürür', () => {
    const snapshots: Array<{
      roomCode: string;
      snapshot: MatchSnapshot;
      volatile?: boolean;
    }> = [];
    const rm = new RoomManager({
      enableGameLoop: false,
      hooks: {
        onMatchSnapshot: (roomCode, snapshot, options) => {
          snapshots.push({ roomCode, snapshot, volatile: options?.volatile });
        },
      },
    });

    // 1. 6v6 Terk Edilmiş Liman bot maçı (1 insan + 11 bot / 12, playing) -> format/map filtresiz quickMatch botun yerini alır
    const botMatch = rm.createBotMatch('h_port_bot', {
      nickname: 'Komutan',
      mapId: 'abandoned_port',
      format: '6v6',
      endCondition: 'kills_50',
    });
    expect(botMatch.ok).toBe(true);
    if (!botMatch.ok) return;
    const botCode = botMatch.data.room.code;
    expect(botMatch.data.room.status).toBe('playing');
    expect(botMatch.data.room.players.filter((p) => p.isBot)).toHaveLength(11);

    snapshots.length = 0;
    const qmBot = rm.quickMatch('qm_bot_join', {
      nickname: 'HizliLiman',
      weaponId: 'smg',
    });
    expect(qmBot.ok).toBe(true);
    if (!qmBot.ok) return;
    expect(qmBot.data.room.code).toBe(botCode);
    expect(qmBot.data.room.status).toBe('playing');
    expect(qmBot.data.room.players).toHaveLength(12);
    expect(qmBot.data.room.players.filter((p) => p.isBot)).toHaveLength(10);
    expect(qmBot.data.room.players.filter((p) => !p.isBot)).toHaveLength(2);
    expect(
      qmBot.data.room.chat.some(
        (m) => m.isSystem && m.message.includes('(BOT) yerine HizliLiman maça katıldı.')
      )
    ).toBe(true);
    expect(qmBot.data.snapshot).toBeDefined();
    expect(qmBot.data.snapshot?.mapId).toBe('abandoned_port');
    const qmBotSnapPlayer = qmBot.data.snapshot?.players.find(
      (p) => p.id === 'qm_bot_join'
    );
    expect(qmBotSnapPlayer?.isBot).toBe(false);
    expect(qmBotSnapPlayer?.isAlive).toBe(true);
    expect(qmBotSnapPlayer?.awaitingDeploy).toBe(false);
    expect(rm.getMatchEngine(botCode)?.getPlayerState('qm_bot_join')?.weaponId).toBe('smg');
    expect(
      snapshots.some(
        (s) =>
          s.roomCode === botCode &&
          s.volatile === false &&
          s.snapshot.players.some((p) => p.id === 'qm_bot_join')
      )
    ).toBe(true);

    // 2. Boş slotlu playing 2v2 oda (2/4 insan, 0 bot) -> quickMatch engine.addPlayer ile boş slota katılır
    const openPlaying = rm.createRoom('h_open_play', {
      nickname: 'AcikHost',
      roomName: 'Aktif 2v2',
      format: '2v2',
      endCondition: 'time_300',
    });
    expect(openPlaying.ok).toBe(true);
    if (!openPlaying.ok) return;
    const openCode = openPlaying.data.room.code;
    rm.joinRoom('p_open_2', { nickname: 'AcikMisafir', code: openCode });
    expect(rm.startMatch('h_open_play').ok).toBe(true);

    snapshots.length = 0;
    const qmOpen = rm.quickMatch('qm_open_join', {
      nickname: 'SonradanGelen',
      format: '2v2',
    });
    expect(qmOpen.ok).toBe(true);
    if (!qmOpen.ok) return;
    expect(qmOpen.data.room.code).toBe(openCode);
    expect(qmOpen.data.room.players).toHaveLength(3);
    expect(qmOpen.data.snapshot).toBeDefined();
    expect(
      qmOpen.data.snapshot?.players.some(
        (p) => p.id === 'qm_open_join' && !p.isBot && p.isAlive
      )
    ).toBe(true);
    expect(
      qmOpen.data.room.chat.some(
        (m) => m.isSystem && m.message.includes('SonradanGelen') && m.message.includes('maça katıldı.')
      )
    ).toBe(true);
    expect(snapshots.some((s) => s.roomCode === openCode && s.volatile === false)).toBe(true);

    // 3. Overtime durumundaki 2v2 oda (3/4 -> hâlâ 1 boş slot) -> quickMatch overtime'a da katılır
    const openEngine = rm.getMatchEngine(openCode)!;
    openEngine.deploy('h_open_play');
    openEngine.deploy('p_open_2');
    let now = Date.now();
    for (let sec = 0; sec < 300; sec += 1) {
      now += 1000;
      openEngine.step(1.0, now);
    }
    expect(rm.getRoomState(openCode)?.status).toBe('overtime');

    const qmOvertime = rm.quickMatch('qm_ot_join', {
      nickname: 'UzatmaOyuncusu',
      format: '2v2',
    });
    expect(qmOvertime.ok).toBe(true);
    if (!qmOvertime.ok) return;
    expect(qmOvertime.data.room.code).toBe(openCode);
    expect(qmOvertime.data.room.status).toBe('overtime');
    expect(qmOvertime.data.room.players).toHaveLength(4);
    expect(qmOvertime.data.snapshot?.status).toBe('overtime');
    expect(
      qmOvertime.data.snapshot?.players.some((p) => p.id === 'qm_ot_join')
    ).toBe(true);

    // Artık 2v2 oda 4/4 insanla doldu -> 5. oyuncu NO_AVAILABLE_ROOM alır
    const qmFull = rm.quickMatch('qm_full_reject', {
      nickname: 'Sigmayan',
      format: '2v2',
    });
    expect(qmFull.ok).toBe(false);
    if (!qmFull.ok) expect(qmFull.error.code).toBe('NO_AVAILABLE_ROOM');

    rm.dispose();
  });

  it('aktif maçta (playing ve overtime) Host match:return_lobby ile odayı bekleme lobisine döndürür, non-host NOT_HOST alır', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createRoom('h1', {
      nickname: 'Host',
      roomName: 'Lobi Dönüş Test',
      format: '1v1',
      endCondition: 'time_300',
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    rm.joinRoom('p2', { nickname: 'Rakip', code });

    // Waiting durumunda zaten lobide -> INVALID_STATE
    const waitingRes = rm.returnToLobby('h1');
    expect(waitingRes.ok).toBe(false);
    if (!waitingRes.ok) expect(waitingRes.error.code).toBe('INVALID_STATE');

    // Maçı başlat (playing)
    expect(rm.startMatch('h1').ok).toBe(true);
    expect(rm.getRoomState(code)?.status).toBe('playing');

    // Non-host -> NOT_HOST
    const nonHostRes = rm.returnToLobby('p2');
    expect(nonHostRes.ok).toBe(false);
    if (!nonHostRes.ok) expect(nonHostRes.error.code).toBe('NOT_HOST');

    // Host aktif playing maçtan lobiye döner -> mevcut takımlar korunur
    const activeReturn = rm.returnToLobby('h1');
    expect(activeReturn.ok).toBe(true);
    const afterPlaying = rm.getRoomState(code)!;
    expect(afterPlaying.status).toBe('waiting');
    expect(rm.getMatchEngine(code)).toBeNull();
    expect(afterPlaying.players.find((p) => p.id === 'h1')?.role).toBe('red');
    expect(afterPlaying.players.find((p) => p.id === 'p2')?.role).toBe('blue');

    // Tekrar başlat ve overtime'a sok -> Host overtime'da da lobiye dönebilir!
    expect(rm.startMatch('h1').ok).toBe(true);
    const engine = rm.getMatchEngine(code)!;
    engine.deploy('h1');
    engine.deploy('p2');
    let now = Date.now();
    for (let sec = 0; sec < 300; sec += 1) {
      now += 1000;
      engine.step(1.0, now);
    }
    expect(rm.getRoomState(code)?.status).toBe('overtime');

    const overtimeReturn = rm.returnToLobby('h1');
    expect(overtimeReturn.ok).toBe(true);
    expect(rm.getRoomState(code)?.status).toBe('waiting');
    expect(rm.getMatchEngine(code)).toBeNull();
  });

  it('maç sonu 15 sn AFK Host yetkiyi sıradaki oyuncuya devreder; tüm oyuncular AFK ise veya tek oyuncu varsa oda waiting lobisine döner', () => {
    vi.useFakeTimers();

    const stateUpdates: RoomState[] = [];
    const rm = new RoomManager({
      enableGameLoop: false,
      hooks: {
        onRoomStateChanged: (_code, state) => stateUpdates.push(state),
      },
    });

    // Senaryo 1: 2v2 maç bitiyor -> 15 sn sonra host p3'e devredilir, 15 sn daha geçince oda waiting'e döner
    const created = rm.createRoom('h1', {
      nickname: 'HostAFK',
      roomName: 'AFK Test',
      format: '2v2',
      endCondition: 'time_300',
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    rm.joinRoom('p2', { nickname: 'NextHost', code }); // blue
    rm.joinRoom('p3', { nickname: 'YedekHost', code }); // blue -> red'e taşı
    expect(rm.setRole('h1', 'red', 'p3').ok).toBe(true);
    rm.startMatch('h1');
    const engine = rm.getMatchEngine(code)!;
    engine.deploy('h1');
    engine.deploy('p2');

    let simNow = Date.now();
    for (let i = 0; i < 6; i += 1) {
      simNow += 150;
      engine.step(0.15, simNow);
    }
    // Mavi takımdaki p2 ayrılınca maç finished olur, odada h1 (host) ve p3 (red) kalır!
    rm.leaveRoom('p2');

    expect(rm.getRoomState(code)?.status).toBe('finished');
    expect(rm.getRoomState(code)?.hostId).toBe('h1');

    // 14.9 sn geçince henüz devir olmaz
    vi.advanceTimersByTime(AFK_HOST_TIMEOUT_SECONDS * 1000 - 100);
    expect(rm.getRoomState(code)?.hostId).toBe('h1');
    expect(rm.getRoomState(code)?.status).toBe('finished');

    // 15.0 sn dolunca yetki p3'e devredilir, sistem mesajı ve room:state yayınlanır
    vi.advanceTimersByTime(100);
    const afterFirstTimeout = rm.getRoomState(code)!;
    expect(afterFirstTimeout.hostId).toBe('p3');
    expect(afterFirstTimeout.players.find((p) => p.id === 'p3')?.isHost).toBe(true);
    expect(afterFirstTimeout.status).toBe('finished');
    expect(
      afterFirstTimeout.chat.some((m) => m.isSystem && m.message.includes('YedekHost'))
    ).toBe(true);
    expect(stateUpdates[stateUpdates.length - 1]?.hostId).toBe('p3');

    // Yeni host p3 de 15 sn işlem yapmazsa devredilecek başka yeni aday kalmadığı için oda otomatik waiting'e döner
    vi.advanceTimersByTime(AFK_HOST_TIMEOUT_SECONDS * 1000);
    expect(rm.getRoomState(code)?.status).toBe('waiting');
    expect(rm.getMatchEngine(code)).toBeNull();

    // Senaryo 2: Tek oyuncu kalmış odada 15 sn sonra direkt waiting lobisine döner
    rm.leaveRoom('p3'); // sadece h1 kaldı (yeniden host)
    rm.joinRoom('b1', { nickname: 'Rakip2', code });
    rm.startMatch('h1');
    rm.leaveRoom('b1'); // sadece h1 kaldı ve maç finished oldu
    expect(rm.getRoomState(code)?.status).toBe('finished');
    expect(rm.getRoomState(code)?.players).toHaveLength(1);

    vi.advanceTimersByTime(AFK_HOST_TIMEOUT_SECONDS * 1000);
    expect(rm.getRoomState(code)?.status).toBe('waiting');

    // Senaryo 3: Host erken işlem yaparsa (returnToLobby) zamanlayıcı temizlenir
    rm.joinRoom('b2', { nickname: 'Rakip3', code }); // blue
    rm.joinRoom('s1', { nickname: 'Takimdas', code }); // blue -> red'e taşı
    expect(rm.setRole('h1', 'red', 's1').ok).toBe(true);
    rm.startMatch('h1');
    rm.leaveRoom('b2'); // finished, odada [h1, s1]
    expect(rm.getRoomState(code)?.status).toBe('finished');

    vi.advanceTimersByTime(5_000);
    expect(rm.returnToLobby('h1').ok).toBe(true);
    expect(rm.getRoomState(code)?.status).toBe('waiting');

    // 20 sn daha geçse de host değişmez (timer temizlendi!)
    vi.advanceTimersByTime(20_000);
    expect(rm.getRoomState(code)?.hostId).toBe('h1');

    rm.dispose();
  });

  it('host yetkisi, otomatik host devri, kick, boş oda temizliği ve sohbet XSS koruması çalışır', () => {
    const kickedCalls: Array<{ playerId: string; code: string; reason: string }> = [];
    const rm = new RoomManager({
      enableGameLoop: false,
      hooks: {
        onPlayerKicked: (playerId, code, reason) =>
          kickedCalls.push({ playerId, code, reason }),
      },
    });

    const created = rm.createRoom('p1', {
      nickname: 'HostOne',
      roomName: 'AVM',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    rm.joinRoom('p2', { nickname: 'PlayerTwo', code });
    rm.joinRoom('p3', { nickname: 'PlayerThree', code });

    expect(rm.updateSettings('p2', { format: '1v1' }).ok).toBe(false);
    expect(rm.setRole('p2', 'red', 'p3').ok).toBe(false);
    expect(rm.kickPlayer('p2', 'p3').ok).toBe(false);

    expect(rm.setRole('p1', 'red', 'p3').ok).toBe(true);
    expect(rm.kickPlayer('p1', 'p3').ok).toBe(true);
    expect(kickedCalls).toHaveLength(1);

    const pureScript = rm.sendChatMessage('p1', '<script>alert(1)</script>');
    expect(pureScript.ok).toBe(false);
    const mixed = rm.sendChatMessage('p1', '<b>Selam</b> <img src=x onerror=alert(1)> ekip!');
    expect(mixed.ok).toBe(true);
    if (mixed.ok) {
      expect(mixed.data.chatMessage.message).toBe('Selam ekip!');
    }

    rm.leaveRoom('p1');
    expect(rm.getRoomState(code)?.hostId).toBe('p2');
    rm.leaveRoom('p2');
    expect(rm.getRoomCount()).toBe(0);
  });

  it('v1.1.0 Yıkıcı Mod (shotgun_only) oda oluşturma, lobi geçişi, bot ekleme ve silah zorlama kurallarını uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    // 1. Doğrudan shotgun_only oda kurulduğunda rifle istense bile host shotgun alır
    const created = rm.createRoom('h1', {
      nickname: 'HostYikici',
      roomName: 'Yıkıcı AVM',
      format: '2v2',
      endCondition: 'time_600',
      gameMode: 'shotgun_only',
      weaponId: 'rifle',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;
    expect(created.data.room.gameMode).toBe('shotgun_only');
    expect(created.data.room.players[0].weaponId).toBe('shotgun');
    expect(rm.getRoomSummary(code)?.gameMode).toBe('shotgun_only');

    // 2. Yeni katılan oyuncu smg istese de shotgun alır
    const joined = rm.joinRoom('p2', { nickname: 'Misafir', code, weaponId: 'smg' });
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.data.room.players.find((p) => p.id === 'p2')?.weaponId).toBe('shotgun');
    }

    // 3. Lobide rifle/smg seçimi reddedilir, shotgun kabul edilir
    const badSelect = rm.selectLobbyWeapon('p2', 'rifle');
    expect(badSelect.ok).toBe(false);
    if (!badSelect.ok) expect(badSelect.error.code).toBe('INVALID_WEAPON');
    expect(rm.selectLobbyWeapon('p2', 'shotgun').ok).toBe(true);

    // 4. Bot eklemede rifle reddedilir, silah verilmezse shotgun atanır
    const badBot = rm.addBot('h1', { team: 'red', weaponId: 'smg' });
    expect(badBot.ok).toBe(false);
    if (!badBot.ok) expect(badBot.error.code).toBe('INVALID_WEAPON');
    const goodBot = rm.addBot('h1', { team: 'red' });
    expect(goodBot.ok).toBe(true);
    if (goodBot.ok) expect(goodBot.data.bot.weaponId).toBe('shotgun');

    // 5. Standart odadan Yıkıcı Moda geçildiğinde mevcut tüm oyuncular ve botlar shotgun'a zorlanır
    const std = rm.createRoom('s1', {
      nickname: 'StdHost',
      roomName: 'Std Oda',
      format: '2v2',
      endCondition: 'kills_25',
      weaponId: 'rifle',
    });
    expect(std.ok).toBe(true);
    if (!std.ok) return;
    const stdCode = std.data.room.code;
    rm.joinRoom('s2', { nickname: 'StdGuest', code: stdCode, weaponId: 'smg' });
    rm.addBot('s1', { team: 'red', weaponId: 'rifle' });

    const toDestructive = rm.updateSettings('s1', { gameMode: 'shotgun_only' });
    expect(toDestructive.ok).toBe(true);
    const updatedState = rm.getRoomState(stdCode)!;
    expect(updatedState.gameMode).toBe('shotgun_only');
    for (const p of updatedState.players) {
      expect(p.weaponId).toBe('shotgun');
    }

    // 6. createBotMatch shotgun_only modda tüm oyuncuları ve botları shotgun ile başlatır
    const botMatch = rm.createBotMatch('bm1', {
      nickname: 'SoloPompa',
      format: '2v2',
      endCondition: 'kills_10',
      gameMode: 'shotgun_only',
      weaponId: 'smg',
    });
    expect(botMatch.ok).toBe(true);
    if (!botMatch.ok) return;
    expect(botMatch.data.room.gameMode).toBe('shotgun_only');
    expect(botMatch.data.snapshot.gameMode).toBe('shotgun_only');
    for (const p of botMatch.data.snapshot.players) {
      expect(p.weaponId).toBe('shotgun');
      expect(p.grenades).toBe(0);
      expect(p.pistolAmmo).toBe(0);
      expect(p.pistolReserveAmmo).toBe(0);
    }

    rm.dispose();
  });

  it('resolveCorsOrigin production ortamında CORS_ORIGIN tanımsızken false, tekil/çoklu origin tanımlıysa string[] allowlist, dev ortamında true döner', () => {
    expect(resolveCorsOrigin(undefined, { NODE_ENV: 'production' })).toBe(false);
    expect(resolveCorsOrigin(undefined, { NODE_ENV: 'production', CORS_ORIGIN: '   ' })).toBe(
      false
    );
    expect(
      resolveCorsOrigin(undefined, {
        NODE_ENV: 'production',
        CORS_ORIGIN: 'https://breakshooter.vercel.app',
      })
    ).toEqual(['https://breakshooter.vercel.app']);
    expect(
      resolveCorsOrigin(undefined, {
        NODE_ENV: 'production',
        CORS_ORIGIN: 'https://a.vercel.app, https://b.vercel.app ',
      })
    ).toEqual(['https://a.vercel.app', 'https://b.vercel.app']);
    expect(
      resolveCorsOrigin(undefined, {
        NODE_ENV: 'production',
        CORS_ORIGIN: '*',
      })
    ).toBe('*');
    expect(resolveCorsOrigin(undefined, { NODE_ENV: 'development' })).toBe(true);
    expect(resolveCorsOrigin(undefined, {})).toBe(true);
    expect(resolveCorsOrigin('https://explicit.example', { NODE_ENV: 'production' })).toBe(
      'https://explicit.example'
    );
  });

  it('ClientRateLimiter.allowHeal burst/refill limitlerini uygular ve removeClient ile temizlenir', () => {
    const limiter = new ClientRateLimiter();
    const baseMs = 100_000;

    for (let i = 0; i < RATE_LIMITS.healBurst; i += 1) {
      expect(limiter.allowHeal('p1', baseMs)).toBe(true);
    }
    expect(limiter.allowHeal('p1', baseMs)).toBe(false);

    // 4/sn -> 250 ms sonra 1 token dolar
    expect(limiter.allowHeal('p1', baseMs + 250)).toBe(true);
    expect(limiter.allowHeal('p1', baseMs + 250)).toBe(false);

    // removeClient sonrası sayaç sıfırlanır
    limiter.removeClient('p1');
    expect(limiter.allowHeal('p1', baseMs + 250)).toBe(true);
  });

  it('createRoom, updateSettings ve createBotMatch format bazlı bitiş koşulu kısıtlarını (1v1/2v2 vs 4v4/6v6, time_1800 dahil) ve atomik geçişleri uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const smallBlocked: readonly MatchEndCondition[] = [
      'kills_50',
      'kills_75',
      'kills_100',
      'time_900',
      'time_1200',
      'time_1800',
    ];
    const largeBlocked: readonly MatchEndCondition[] = [
      'kills_10',
      'kills_25',
      'time_300',
    ];

    // 1. Küçük format (1v1/2v2) varsayılanı kills_25; SMALL_FORMAT_END_CONDITIONS kabul, büyük koşullar reddedilir
    const defaultBot = rm.createBotMatch('def_host', {
      nickname: 'DefHost',
      format: '1v1',
    });
    expect(defaultBot.ok).toBe(true);
    if (defaultBot.ok) {
      expect(defaultBot.data.room.endCondition).toBe(DEFAULT_MATCH_END_CONDITION);
      expect(defaultBot.data.room.endCondition).toBe('kills_25');
      expect(defaultBot.data.snapshot.targetKills).toBe(25);
    }

    for (const cond of smallBlocked) {
      const badCreate = rm.createRoom('bad_small_create', {
        nickname: 'BadSmall',
        roomName: 'Kucuk Oda',
        format: '2v2',
        endCondition: cond,
      });
      expect(badCreate.ok).toBe(false);
      if (!badCreate.ok) {
        expect(badCreate.error.code).toBe('INVALID_SETTINGS');
        expect(badCreate.error.message).toBe(
          'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.'
        );
      }

      const badBot = rm.createBotMatch('bad_small_bot', {
        nickname: 'BadSmallBot',
        format: '1v1',
        endCondition: cond,
      });
      expect(badBot.ok).toBe(false);
      if (!badBot.ok) expect(badBot.error.code).toBe('INVALID_SETTINGS');
    }

    const smallRoom = rm.createRoom('small_host', {
      nickname: 'SmallHost',
      roomName: 'AVM Kucuk',
      format: '2v2',
      endCondition: 'kills_10',
    });
    expect(smallRoom.ok).toBe(true);
    if (!smallRoom.ok) return;
    const smallCode = smallRoom.data.room.code;

    for (const cond of SMALL_FORMAT_END_CONDITIONS) {
      expect(rm.updateSettings('small_host', { endCondition: cond }).ok).toBe(true);
      expect(rm.getRoomState(smallCode)?.endCondition).toBe(cond);
    }
    for (const cond of smallBlocked) {
      const badUpdate = rm.updateSettings('small_host', { endCondition: cond });
      expect(badUpdate.ok).toBe(false);
      if (!badUpdate.ok) expect(badUpdate.error.code).toBe('INVALID_SETTINGS');
    }

    // 2. Büyük format (4v4/6v6 — abandoned_port): LARGE_FORMAT_END_CONDITIONS (time_600 & time_1800 dahil) kabul, küçük koşullar reddedilir
    for (const cond of largeBlocked) {
      const badCreate = rm.createRoom('bad_large_create', {
        nickname: 'BadLarge',
        roomName: 'Buyuk Oda',
        mapId: 'abandoned_port',
        format: '6v6',
        endCondition: cond,
      });
      expect(badCreate.ok).toBe(false);
      if (!badCreate.ok) expect(badCreate.error.code).toBe('INVALID_SETTINGS');

      const badBot = rm.createBotMatch('bad_large_bot', {
        nickname: 'BadLargeBot',
        mapId: 'abandoned_port',
        format: '4v4',
        endCondition: cond,
      });
      expect(badBot.ok).toBe(false);
      if (!badBot.ok) expect(badBot.error.code).toBe('INVALID_SETTINGS');
    }

    const largeRoom = rm.createRoom('large_host', {
      nickname: 'LargeHost',
      roomName: 'Liman Uzun',
      mapId: 'abandoned_port',
      format: '6v6',
      endCondition: 'time_1800',
    });
    expect(largeRoom.ok).toBe(true);
    if (!largeRoom.ok) return;
    const largeCode = largeRoom.data.room.code;
    expect(largeRoom.data.room.endCondition).toBe('time_1800');

    for (const cond of LARGE_FORMAT_END_CONDITIONS) {
      expect(rm.updateSettings('large_host', { endCondition: cond }).ok).toBe(true);
      expect(rm.getRoomState(largeCode)?.endCondition).toBe(cond);
    }
    for (const cond of largeBlocked) {
      const badUpdate = rm.updateSettings('large_host', { endCondition: cond });
      expect(badUpdate.ok).toBe(false);
      if (!badUpdate.ok) expect(badUpdate.error.code).toBe('INVALID_SETTINGS');
    }

    // 3. createBotMatch tüm büyük format koşullarını (time_1800 dahil) MatchEngine snapshot'ına aktarır
    for (let i = 0; i < LARGE_FORMAT_END_CONDITIONS.length; i += 1) {
      const cond = LARGE_FORMAT_END_CONDITIONS[i];
      const cfg = MATCH_END_CONFIG[cond];
      const botMatch = rm.createBotMatch(`bot_cond_${i}`, {
        nickname: `BotCond${i}`,
        mapId: 'abandoned_port',
        format: '4v4',
        endCondition: cond,
      });
      expect(botMatch.ok).toBe(true);
      if (!botMatch.ok) continue;
      expect(botMatch.data.room.endCondition).toBe(cond);
      expect(botMatch.data.snapshot.endCondition).toBe(cond);
      expect(botMatch.data.snapshot.targetKills).toBe(cfg.targetKills);
      expect(botMatch.data.snapshot.remainingSeconds).toBe(cfg.durationSeconds);
    }

    // 4. updateSettings harita/format geçişinde uyumsuz endCondition atomik olarak yeni harita varsayılanına geçer; ortak time_600 korunur
    expect(rm.updateSettings('small_host', { endCondition: 'kills_25' }).ok).toBe(true);
    expect(rm.updateSettings('small_host', { mapId: 'abandoned_port' }).ok).toBe(true);
    expect(rm.getRoomState(smallCode)?.format).toBe('6v6');
    expect(rm.getRoomState(smallCode)?.endCondition).toBe('kills_50');

    expect(rm.updateSettings('small_host', { endCondition: 'time_600' }).ok).toBe(true);
    expect(rm.updateSettings('small_host', { mapId: 'avm_food_court' }).ok).toBe(true);
    expect(rm.getRoomState(smallCode)?.format).toBe('2v2');
    expect(rm.getRoomState(smallCode)?.endCondition).toBe('time_600');

    // Büyük haritada time_1800 seçiliyken AVM'ye geçilince atomik kills_25 olur
    expect(rm.updateSettings('large_host', { endCondition: 'time_1800' }).ok).toBe(true);
    expect(rm.updateSettings('large_host', { mapId: 'avm_food_court' }).ok).toBe(true);
    expect(rm.getRoomState(largeCode)?.format).toBe('2v2');
    expect(rm.getRoomState(largeCode)?.endCondition).toBe('kills_25');

    rm.dispose();
  });
});
