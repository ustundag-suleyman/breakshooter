import { afterEach, describe, expect, it, vi } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import {
  AVM_MAP_COLLIDERS,
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  BOT_NAME_POOL,
  DEFAULT_BOT_DIFFICULTY,
  HEAL_INJECTOR_CONFIG,
  MAP_BOUNDS,
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  getPlayerHeight,
  isValidBotDifficulty,
  type AckResponse,
  type ClientToServerEvents,
  type MapCollider,
  type MatchEndedEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
  type MatchKillFeedEvent,
  type MatchShotEvent,
  type MatchSnapshot,
  type PlayerInputPacket,
  type RoomPlayer,
  type RoomState,
  type RoomSummary,
  type ServerToClientEvents,
  type SpawnPoint,
} from '@breakshooter/shared';
import {
  BotController,
  type BotActionBridge,
  type BotPlayerView,
} from '../bot/BotController.js';
import { NavGrid, getDefaultNavGrid } from '../bot/NavGrid.js';
import { MatchEngine } from '../match/MatchEngine.js';
import { RoomManager } from '../rooms/RoomManager.js';
import {
  createBreakshooterServer,
  type BreakshooterServerInstance,
} from '../server.js';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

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

describe('v1.0.0 Ortak Bot Sabitleri ve Doğrulama', () => {
  it('zorluk sabitleri, etiketler, tepki/sapma sıralaması ve 16 bot ismi şartnameyle uyumludur', () => {
    expect(BOT_DIFFICULTIES).toEqual(['easy', 'medium', 'hard']);
    expect(DEFAULT_BOT_DIFFICULTY).toBe('medium');
    expect(isValidBotDifficulty('easy')).toBe(true);
    expect(isValidBotDifficulty('medium')).toBe(true);
    expect(isValidBotDifficulty('hard')).toBe(true);
    expect(isValidBotDifficulty('insane')).toBe(false);

    const easy = BOT_DIFFICULTY_CONFIG.easy;
    const medium = BOT_DIFFICULTY_CONFIG.medium;
    const hard = BOT_DIFFICULTY_CONFIG.hard;

    expect(easy.label).toBe('Kolay');
    expect(medium.label).toBe('Orta');
    expect(hard.label).toBe('Zor');

    // Zor bile sıfır tepkili / sıfır sapmalı aimbot olamaz
    expect(hard.reactionTimeMs).toBeGreaterThanOrEqual(120);
    expect(hard.aimSpreadRad).toBeGreaterThan(0.01);

    // Kademeli sıralama: easy > medium > hard tepki & sapma, hard > medium > easy dönüş & taktik eğilim
    expect(easy.reactionTimeMs).toBeGreaterThan(medium.reactionTimeMs);
    expect(medium.reactionTimeMs).toBeGreaterThan(hard.reactionTimeMs);
    expect(easy.aimSpreadRad).toBeGreaterThan(medium.aimSpreadRad);
    expect(medium.aimSpreadRad).toBeGreaterThan(hard.aimSpreadRad);
    expect(hard.turnSpeedRadPerSec).toBeGreaterThan(medium.turnSpeedRadPerSec);
    expect(medium.turnSpeedRadPerSec).toBeGreaterThan(easy.turnSpeedRadPerSec);
    expect(hard.strafeChance).toBeGreaterThan(easy.strafeChance);
    expect(hard.healTendency).toBeGreaterThan(easy.healTendency);
    expect(hard.grenadeTendency).toBeGreaterThan(easy.grenadeTendency);

    expect(BOT_NAME_POOL.length).toBeGreaterThanOrEqual(20);
    expect(new Set(BOT_NAME_POOL).size).toBe(BOT_NAME_POOL.length);
    for (const name of BOT_NAME_POOL) {
      expect(name.toUpperCase()).not.toContain('BOT');
    }
  });
});

describe('v1.0.0 NavGrid & A* Yol Bulma', () => {
  it('tüm 8 doğuş noktası ve 3 koridor devriye noktaları yürünebilir ve engellerle çakışmaz', () => {
    const grid = getDefaultNavGrid();
    expect(grid.cols).toBe(72);
    expect(grid.rows).toBe(104);

    for (const sp of SPAWN_POINTS) {
      expect(grid.isWorldWalkable(sp.x, sp.z)).toBe(true);
    }

    const westWps = grid.getPatrolWaypointsByLane('west');
    const midWps = grid.getPatrolWaypointsByLane('mid');
    const eastWps = grid.getPatrolWaypointsByLane('east');
    expect(westWps.length).toBeGreaterThanOrEqual(4);
    expect(midWps.length).toBeGreaterThanOrEqual(6);
    expect(eastWps.length).toBeGreaterThanOrEqual(4);

    for (const wp of grid.getPatrolWaypoints()) {
      expect(grid.isWorldWalkable(wp.x, wp.z)).toBe(true);
    }
  });

  it('her doğuş noktasından Orta Atrium ve 3 koridor arasında engelsiz geçerli A* rotaları üretir', () => {
    const grid = new NavGrid(AVM_MAP_COLLIDERS);

    const targets = [
      { name: 'Orta Atrium Batı', x: -4.8, z: 0.0 },
      { name: 'Orta Atrium Doğu', x: 4.8, z: 0.0 },
      { name: 'Batı Mağazalar', x: -10.0, z: 0.0 },
      { name: 'Doğu Yemek', x: 10.0, z: 0.0 },
    ];

    const blockingBoxes = AVM_MAP_COLLIDERS.filter(
      (c) =>
        c.category !== 'floor' &&
        c.category !== 'ceiling' &&
        c.maxY > 0.05 &&
        c.minY < PLAYER_PHYSICS.standingHeight
    );

    for (const sp of SPAWN_POINTS) {
      for (const target of targets) {
        const path = grid.findPath(sp.x, sp.z, target.x, target.z);
        expect(path.length).toBeGreaterThan(0);

        const last = path[path.length - 1];
        expect(Math.hypot(last.x - target.x, last.z - target.z)).toBeLessThan(1.0);

        // Her ara segmentin tamamen yürünebilir ve hiçbir engel kutusuyla kesişmediğini doğrula
        let prevX = sp.x;
        let prevZ = sp.z;
        for (const pt of path) {
          expect(grid.isWorldWalkable(pt.x, pt.z)).toBe(true);
          expect(grid.hasWalkableLineOfSight(prevX, prevZ, pt.x, pt.z)).toBe(true);

          for (const box of blockingBoxes) {
            const insideBox =
              pt.x > box.minX - PLAYER_PHYSICS.halfWidth + 0.05 &&
              pt.x < box.maxX + PLAYER_PHYSICS.halfWidth - 0.05 &&
              pt.z > box.minZ - PLAYER_PHYSICS.halfWidth + 0.05 &&
              pt.z < box.maxZ + PLAYER_PHYSICS.halfWidth - 0.05;
            expect(insideBox).toBe(false);
          }

          prevX = pt.x;
          prevZ = pt.z;
        }
      }
    }
  });

  it('Batı koridordan Doğu koridora geçişte engel etrafından dolaşan geçerli rota bulur ve duvar içini en yakın yürünebilir hücreye yaslar', () => {
    const grid = getDefaultNavGrid();
    const crossPath = grid.findPath(-14.4, -7.5, 14.8, 7.5);
    expect(crossPath.length).toBeGreaterThanOrEqual(2);

    // Orta fıskiye (0, 0) içi yürünebilir değildir; en yakın yürünebilir hücre fıskiye dışındadır
    expect(grid.isWorldWalkable(0, 0)).toBe(false);
    const snapped = grid.findNearestWalkable(0, 0);
    expect(grid.isWorldWalkable(snapped.x, snapped.z)).toBe(true);
    expect(Math.hypot(snapped.x, snapped.z)).toBeGreaterThan(2.2);
  });
});

describe('v1.0.0 BotController & MatchEngine Simülasyonu', () => {
  it('botlar awaitingDeploy sonrası otomatik doğar, koridorlarda yürüyüp takılmadan ilerler', () => {
    const rng = createSeededRng(101);
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_25',
      botDifficulty: 'medium',
      rng,
      nowMs: 10_000,
      players: [
        { id: 'h1', nickname: 'Oyuncu', team: 'red', weaponId: 'rifle', isBot: false },
        { id: 'b1', nickname: 'Kaya', team: 'red', weaponId: 'smg', isBot: true },
        { id: 'b2', nickname: 'Mert', team: 'blue', weaponId: 'rifle', isBot: true },
        { id: 'b3', nickname: 'Bora', team: 'blue', weaponId: 'shotgun', isBot: true },
      ],
    });

    // 0.8 sn adım: tüm botlar otomatik deploy olmuş olmalı (0.3–0.6 sn)
    let now = 10_000;
    for (let i = 0; i < 48; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    const startPositions = new Map<string, { x: number; z: number }>();
    for (const botId of ['b1', 'b2', 'b3']) {
      const state = engine.getPlayerState(botId)!;
      expect(state.isBot).toBe(true);
      expect(state.awaitingDeploy).toBe(false);
      expect(state.isAlive).toBe(true);
      startPositions.set(botId, { x: state.x, z: state.z });
    }

    // 4 sn daha simüle et (240 tick)
    for (let i = 0; i < 240; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    for (const botId of ['b1', 'b2', 'b3']) {
      const state = engine.getPlayerState(botId)!;
      const start = startPositions.get(botId)!;
      const moved = Math.hypot(state.x - start.x, state.z - start.z);
      expect(moved).toBeGreaterThan(2.5);
      expect(state.x).toBeGreaterThan(MAP_BOUNDS.minX);
      expect(state.x).toBeLessThan(MAP_BOUNDS.maxX);
      expect(state.z).toBeGreaterThan(MAP_BOUNDS.minZ);
      expect(state.z).toBeLessThan(MAP_BOUNDS.maxZ);
    }
  });

  it('duvar arkasındaki düşmana ateş etmez (wallhack yok), açık görüş hattında tepki süresi sonrası ateş eder', () => {
    const wallSpawns: SpawnPoint[] = [
      // Kuzey paravan duvarı spawn_baffle_mid_n (z: -16.4 .. -15.6, y: 0..3.4) iki oyuncuyu tamamen ayırır
      { id: 'r_wall', team: 'red', x: 0, y: 0, z: -17.4, yaw: Math.PI },
      { id: 'b_wall', team: 'blue', x: 0, y: 0, z: -14.4, yaw: 0 },
    ];

    const wallShots: MatchShotEvent[] = [];
    const wallEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      botDifficulty: 'hard',
      spawnPoints: wallSpawns,
      rng: createSeededRng(202),
      nowMs: 20_000,
      players: [
        { id: 'bot_r', nickname: 'Kaya', team: 'red', weaponId: 'rifle', isBot: true },
        { id: 'human_b', nickname: 'Hedef', team: 'blue', weaponId: 'rifle', isBot: false },
      ],
      hooks: {
        onShot: (ev) => wallShots.push(ev),
      },
    });

    wallEngine.deploy('bot_r');
    wallEngine.deploy('human_b');

    // Duvar arkasında iken ilk 0.4 sn boyunca (henüz dolanmadan) tek bir atış dahi yapmamalı
    let now = 20_000;
    for (let i = 0; i < 24; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      wallEngine.step(SERVER_TICK_DT, now);
    }
    expect(wallShots.filter((s) => s.shooterId === 'bot_r')).toHaveLength(0);

    // Şimdi açık görüş hattı (Atrium batı koridoru, arada engel yok, mesafe 10 m)
    const openSpawns: SpawnPoint[] = [
      { id: 'r_open', team: 'red', x: -4.8, y: 0, z: -5.0, yaw: Math.PI },
      { id: 'b_open', team: 'blue', x: -4.8, y: 0, z: 5.0, yaw: 0 },
    ];
    const openShots: Array<{ timeMs: number; event: MatchShotEvent }> = [];
    const openEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      botDifficulty: 'hard',
      spawnPoints: openSpawns,
      rng: createSeededRng(303),
      nowMs: 30_000,
      players: [
        { id: 'bot_r', nickname: 'Kaya', team: 'red', weaponId: 'rifle', isBot: true },
        { id: 'human_b', nickname: 'Hedef', team: 'blue', weaponId: 'rifle', isBot: false },
      ],
      hooks: {
        onShot: (ev) => openShots.push({ timeMs: now, event: ev }),
      },
    });

    openEngine.deploy('bot_r');
    openEngine.deploy('human_b');

    now = 30_000;
    const startMs = now;
    for (let i = 0; i < 90; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      openEngine.step(SERVER_TICK_DT, now);
    }

    const botShots = openShots.filter((s) => s.event.shooterId === 'bot_r');
    expect(botShots.length).toBeGreaterThan(0);
    // İlk atış hard tepki süresi (165 ms) geçmeden gerçekleşmez (aimbot değil)
    expect(botShots[0].timeMs - startMs).toBeGreaterThanOrEqual(
      BOT_DIFFICULTY_CONFIG.hard.reactionTimeMs
    );
  });

  it('Easy / Medium / Hard zorluk farkı ilk tepki süresi ve isabet performansında ölçülebilir fark yaratır', () => {
    const runBenchmark = (difficulty: 'easy' | 'medium' | 'hard') => {
      const spawns: SpawnPoint[] = [
        // 16 m mesafe, bot hedefin hafif sağına bakarak başlar (dönüş hızı + tepki + sapma testi)
        { id: 'r_b', team: 'red', x: -4.8, y: 0, z: -8.0, yaw: Math.PI - 0.55 },
        { id: 'b_b', team: 'blue', x: -4.8, y: 0, z: 8.0, yaw: 0 },
      ];
      let firstShotDelayMs = Infinity;
      let hitCount = 0;
      let totalShots = 0;
      let now = 50_000;
      const startMs = now;

      const engine = new MatchEngine({
        format: '1v1',
        endCondition: 'kills_25',
        botDifficulty: difficulty,
        spawnPoints: spawns,
        rng: createSeededRng(777),
        nowMs: startMs,
        players: [
          { id: 'bot_r', nickname: 'Kaya', team: 'red', weaponId: 'rifle', isBot: true },
          { id: 'target_b', nickname: 'Hedef', team: 'blue', weaponId: 'rifle', isBot: false },
        ],
        hooks: {
          onShot: (ev) => {
            if (ev.shooterId !== 'bot_r') return;
            totalShots += 1;
            if (firstShotDelayMs === Infinity) {
              firstShotDelayMs = now - startMs;
            }
            if (ev.hits.some((h) => h.hitPlayerId === 'target_b')) {
              hitCount += 1;
            }
          },
        },
      });

      engine.deploy('bot_r');
      engine.deploy('target_b');

      // 3.5 sn sonra hedef spawn korumasından çıkıp 2.5 sn boyunca açıkta kalsın
      for (let i = 0; i < 360; i += 1) {
        now += Math.round(SERVER_TICK_DT * 1000);
        engine.step(SERVER_TICK_DT, now);
      }

      return { firstShotDelayMs, hitCount, totalShots };
    };

    const easy = runBenchmark('easy');
    const medium = runBenchmark('medium');
    const hard = runBenchmark('hard');

    expect(hard.totalShots).toBeGreaterThan(0);
    expect(medium.totalShots).toBeGreaterThan(0);
    expect(easy.totalShots).toBeGreaterThan(0);

    // Hard daha hızlı tepki verir, Easy en yavaş tepki verir
    expect(hard.firstShotDelayMs).toBeLessThan(medium.firstShotDelayMs);
    expect(medium.firstShotDelayMs).toBeLessThan(easy.firstShotDelayMs);
    // Hard açıkça Easy'den daha fazla isabet kaydeder
    expect(hard.hitCount).toBeGreaterThan(easy.hitCount);
  });

  it('hasarlı bot (<= 50 HP) Can İğnesi kullanır (+50 HP) ve uygun menzilde El Bombası fırlatıp ana silaha döner', () => {
    const spawns: SpawnPoint[] = [
      { id: 'r_t', team: 'red', x: -4.8, y: 0, z: -6.0, yaw: Math.PI },
      { id: 'b_t', team: 'blue', x: -4.8, y: 0, z: 6.0, yaw: 0 }, // 12 m (bomba için ideal 9.5–20 m)
    ];

    const healEvents: MatchHealEvent[] = [];
    const grenadeExplosions: MatchGrenadeExplodeEvent[] = [];

    // rng = 0.05 döndürerek hem Can İğnesi hem El Bombası olasılık kontrolünün deterministik geçmesini sağla
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_25',
      botDifficulty: 'hard',
      spawnPoints: spawns,
      rng: () => 0.05,
      nowMs: 60_000,
      players: [
        { id: 'bot_r', nickname: 'Kaya', team: 'red', weaponId: 'rifle', isBot: true },
        { id: 'human_b', nickname: 'Rakip', team: 'blue', weaponId: 'rifle', isBot: false },
      ],
      hooks: {
        onHeal: (ev) => healEvents.push(ev),
        onGrenadeExplode: (ev) => grenadeExplosions.push(ev),
      },
    });

    engine.deploy('bot_r');
    engine.deploy('human_b');

    // Doğuş korumasını 3.1 sn geçir
    let now = 60_000;
    for (let i = 0; i < 190; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    // Bu aşamada bot 12 m mesafedeki rakibe el bombasını fırlatmış ve ana silaha dönmüş olmalı
    const stateAfterCombat = engine.getPlayerState('bot_r')!;
    expect(stateAfterCombat.grenades).toBe(0);
    expect(stateAfterCombat.activeSlot).toBe('primary');

    // İnsan oyuncu bot'u <= 50 HP altına indirecek kadar vursun (4-5 MPT-76 atışı)
    let shootSeq = 1;
    for (let shot = 0; shot < 6; shot += 1) {
      const botNow = engine.getPlayerState('bot_r')!;
      const humanNow = engine.getPlayerState('human_b')!;
      if (!botNow.isAlive || botNow.hp <= 45) break;
      const dx = botNow.x - humanNow.x;
      const dz = botNow.z - humanNow.z;
      const yaw = Math.atan2(-dx, -dz);
      engine.handleShoot(
        'human_b',
        { seq: shootSeq++, clientTimeMs: now, yaw, pitch: -0.04 },
        now
      );
      for (let t = 0; t < 8; t += 1) {
        now += Math.round(SERVER_TICK_DT * 1000);
        engine.step(SERVER_TICK_DT, now);
      }
    }

    // 1.5 sn daha ilerle: bot Can İğnesi'ni başlatıp +50 HP tamamlamalı ve bomba patlamalı
    for (let i = 0; i < 120; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    const botHeals = healEvents.filter((e) => e.playerId === 'bot_r');
    expect(botHeals.some((e) => e.phase === 'start')).toBe(true);
    expect(botHeals.some((e) => e.phase === 'complete')).toBe(true);
    const completed = botHeals.find((e) => e.phase === 'complete')!;
    expect(completed.healAmount).toBeGreaterThan(0);
    expect(completed.healAmount).toBeLessThanOrEqual(HEAL_INJECTOR_CONFIG.healAmount);

    expect(grenadeExplosions.some((g) => g.ownerId === 'bot_r')).toBe(true);
  });

  it('botlar 8.0 m patlama yarıçapı nedeniyle kendi menziline düşecek kadar yakındaki (7.5 m) düşmana el bombası atmaz, 12.0 m mesafede güvenle atar', () => {
    const controller = new BotController({
      difficulty: 'hard',
      rng: () => 0.05,
    });
    controller.registerBot('bot_safe', Math.PI, -4.8, -6.0);

    const botView: BotPlayerView = {
      id: 'bot_safe',
      team: 'red',
      isBot: true,
      x: -4.8,
      y: 0,
      z: -6.0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: 0,
      hp: 100,
      isAlive: true,
      awaitingDeploy: false,
      isCrouching: false,
      isGrounded: true,
      weaponId: 'rifle',
      activeSlot: 'primary',
      ammo: 25,
      reserveAmmo: 150,
      pistolAmmo: 7,
      pistolReserveAmmo: 28,
      grenades: 1,
      healCharges: 1,
      isHealing: false,
      isReloading: false,
      spawnProtected: false,
      actionLockUntilMs: 0,
      nextShotAllowedAtMs: 0,
    };

    const closeEnemy: BotPlayerView = {
      ...botView,
      id: 'enemy_close',
      team: 'blue',
      isBot: false,
      z: 1.5, // 7.5 m (< 8.0 m blastRadiusMeters ve < 9.5 m GRENADE_MIN_DIST)
      yaw: 0,
    };

    let throwCount = 0;
    const bridge: BotActionBridge = {
      isFinished: () => false,
      deploy: () => {},
      enqueueInput: () => {},
      shoot: () => false,
      reload: () => {},
      switchSlot: () => true,
      throwGrenade: () => {
        throwCount += 1;
        botView.grenades = Math.max(0, botView.grenades - 1);
        return true;
      },
      heal: () => false,
    };

    let now = 10_000;
    for (let i = 0; i < 120; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      controller.update(SERVER_TICK_DT, now, [botView, closeEnemy], bridge);
    }
    expect(throwCount).toBe(0);
    expect(botView.grenades).toBe(1);

    // 12.0 m güvenli mesafedeki düşmana bomba atışı yapılır
    const safeEnemy: BotPlayerView = {
      ...closeEnemy,
      id: 'enemy_safe',
      z: 6.0, // 12.0 m (>= 9.5 m)
    };
    for (let i = 0; i < 120; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      controller.update(SERVER_TICK_DT, now, [botView, safeEnemy], bridge);
    }
    expect(throwCount).toBe(1);
    expect(botView.grenades).toBe(0);
  });

  it('maç içi bot -> insan değişiminde (replacePlayer) skor korunur, maç bitmez ve KillFeed/MVP isBot etiketlerini taşır', () => {
    const killFeed: MatchKillFeedEvent[] = [];
    let matchEnded: MatchEndedEvent | null = null;
    const spawns: SpawnPoint[] = [
      { id: 'r1', team: 'red', x: -4.8, y: 0, z: -4.0, yaw: Math.PI },
      { id: 'b1', team: 'blue', x: -4.8, y: 0, z: 4.0, yaw: 0 },
    ];

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      botDifficulty: 'easy',
      spawnPoints: spawns,
      rng: createSeededRng(505),
      nowMs: 70_000,
      players: [
        { id: 'h_red', nickname: 'Kaptan', team: 'red', weaponId: 'shotgun', isBot: false },
        { id: 'bot_blue', nickname: 'Kaya', team: 'blue', weaponId: 'rifle', isBot: true },
      ],
      hooks: {
        onKillFeed: (ev) => killFeed.push(ev),
        onMatchEnded: (ev) => {
          matchEnded = ev;
        },
      },
    });

    engine.deploy('h_red');
    engine.deploy('bot_blue');

    let now = 70_000;
    // 3.2 sn sonra bot doğuş koruması kalksın
    for (let i = 0; i < 195; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    // Kaptan bot'u öldürerek 1 skor kazansın
    let seq = 1;
    while (engine.getScores().red === 0 && seq < 20) {
      const me = engine.getPlayerState('h_red')!;
      const bot = engine.getPlayerState('bot_blue')!;
      const yaw = Math.atan2(-(bot.x - me.x), -(bot.z - me.z));
      engine.handleShoot(
        'h_red',
        { seq: seq++, clientTimeMs: now, yaw, pitch: -0.02 },
        now
      );
      for (let t = 0; t < 40; t += 1) {
        now += Math.round(SERVER_TICK_DT * 1000);
        engine.step(SERVER_TICK_DT, now);
      }
    }

    expect(engine.getScores().red).toBe(1);
    expect(killFeed.length).toBeGreaterThanOrEqual(1);
    expect(killFeed[0].killerIsBot).toBe(false);
    expect(killFeed[0].victimIsBot).toBe(true);

    // Şimdi maç ortasında bot_blue yerine gerçek oyuncu h_blue gelsin!
    const replaced = engine.replacePlayer('bot_blue', {
      id: 'h_blue',
      nickname: 'YeniRakip',
      team: 'blue',
      weaponId: 'smg',
      isBot: false,
    });
    expect(replaced).toBe(true);
    expect(engine.isFinished()).toBe(false);
    expect(matchEnded).toBeNull();
    // Takım skoru kesinlikle korunur
    expect(engine.getScores().red).toBe(1);

    expect(engine.getPlayerState('bot_blue')).toBeNull();
    const newHuman = engine.getPlayerState('h_blue')!;
    expect(newHuman.isBot).toBe(false);
    expect(newHuman.team).toBe('blue');
    expect(newHuman.awaitingDeploy).toBe(false);
    expect(newHuman.isAlive).toBe(true);
    expect(newHuman.hp).toBe(PLAYER_PHYSICS.maxHp);
  });

  it('2v2 (3 bot + 1 insan) 600 tick simülasyonu düşük maliyetle ve hatasız tamamlanır', () => {
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_25',
      botDifficulty: 'medium',
      rng: createSeededRng(909),
      nowMs: 100_000,
      players: [
        { id: 'h1', nickname: 'Oyuncu', team: 'red', weaponId: 'rifle', isBot: false },
        { id: 'b1', nickname: 'Kaya', team: 'red', weaponId: 'smg', isBot: true },
        { id: 'b2', nickname: 'Mert', team: 'blue', weaponId: 'shotgun', isBot: true },
        { id: 'b3', nickname: 'Bora', team: 'blue', weaponId: 'rifle', isBot: true },
      ],
    });

    const t0 = performance.now();
    let now = 100_000;
    for (let i = 0; i < 600; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const elapsedMs = performance.now() - t0;

    // 10 saniyelik 2v2 60Hz simülasyonu (600 tick) makul CPU bütçesinde (< 2000 ms) bitmeli
    expect(elapsedMs).toBeLessThan(2000);
    const snap = engine.getSnapshot();
    expect(snap.players).toHaveLength(4);
    expect(snap.players.filter((p) => p.isBot)).toHaveLength(3);
  });

  it('v1.1.0 Yıkıcı Mod (shotgun_only) bot maçında botlar yalnızca shotgun/knife/heal kullanır, asla tabanca veya bomba kullanmaz', () => {
    let grenadeExplosions = 0;
    const shotWeapons = new Set<string>();
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_25',
      gameMode: 'shotgun_only',
      botDifficulty: 'hard',
      rng: createSeededRng(777),
      nowMs: 200_000,
      players: [
        { id: 'h1', nickname: 'Oyuncu', team: 'red', weaponId: 'rifle', isBot: false },
        { id: 'b1', nickname: 'Kaya', team: 'red', weaponId: 'smg', isBot: true },
        { id: 'b2', nickname: 'Mert', team: 'blue', weaponId: 'rifle', isBot: true },
        { id: 'b3', nickname: 'Bora', team: 'blue', weaponId: 'smg', isBot: true },
      ],
      hooks: {
        onShot: (ev) => {
          shotWeapons.add(ev.weaponId);
        },
        onGrenadeExplode: () => {
          grenadeExplosions += 1;
        },
      },
    });

    let now = 200_000;
    for (let i = 0; i < 420; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
      const snap = engine.getSnapshot(now);
      expect(snap.gameMode).toBe('shotgun_only');
      expect(snap.grenades).toHaveLength(0);
      for (const p of snap.players) {
        expect(p.weaponId).toBe('shotgun');
        expect(p.grenades).toBe(0);
        expect(p.pistolAmmo).toBe(0);
        expect(p.activeSlot === 'primary' || p.activeSlot === 'knife').toBe(true);
      }
    }

    expect(grenadeExplosions).toBe(0);
    for (const w of shotWeapons) {
      expect(w).toBe('shotgun');
    }
  });
});

describe('v1.0.0 RoomManager Bot Yönetimi, Gerçek Oyuncu Değişimi, Anti-Zombie ve Host Güvenliği', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('createBotMatch şifresiz oda kurar, dengeli botlarla doldurur ve anında başlatır', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const res = rm.createBotMatch('h1', {
      nickname: 'Kaptan',
      format: '2v2',
      endCondition: 'kills_25',
      botDifficulty: 'hard',
      weaponId: 'rifle',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const { room, snapshot } = res.data;
    expect(room.hasPassword).toBe(false);
    expect(room.status).toBe('playing');
    expect(room.botDifficulty).toBe('hard');
    expect(room.gameMode).toBe('standard');
    expect(room.players).toHaveLength(4);
    expect(room.players.filter((p) => !p.isBot)).toHaveLength(1);
    expect(room.players.filter((p) => p.isBot)).toHaveLength(3);

    const redPlayers = room.players.filter((p) => p.role === 'red');
    const bluePlayers = room.players.filter((p) => p.role === 'blue');
    expect(redPlayers).toHaveLength(2);
    expect(bluePlayers).toHaveLength(2);

    // Dengeli silah dağılımı (mavi takımda farklı silahlar atanır)
    const blueWeapons = new Set(bluePlayers.map((p) => p.weaponId));
    expect(blueWeapons.size).toBe(2);

    // Botlar asla host değil ve ping=0, isimlerinde [BOT] yok
    for (const bot of room.players.filter((p) => p.isBot)) {
      expect(bot.isHost).toBe(false);
      expect(bot.ping).toBe(0);
      expect(bot.nickname.toUpperCase()).not.toContain('BOT');
    }

    // RoomSummary alanları tutarlı
    const summary = rm.getRoomSummary(room.code)!;
    expect(summary.playerCount).toBe(4);
    expect(summary.humanCount).toBe(1);
    expect(summary.botCount).toBe(3);
    expect(summary.botDifficulty).toBe('hard');

    expect(snapshot.players).toHaveLength(4);
    expect(snapshot.players.filter((p) => p.isBot)).toHaveLength(3);
  });

  it('lobide addBot/removeBot/fillBots/clearBots, zorluk güncelleme, bot takım taşıma ve format küçültmede önce bot çıkarma çalışır', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createRoom('h1', {
      nickname: 'Host',
      roomName: 'Bot Lobi',
      format: '2v2',
      endCondition: 'kills_10',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    // İkinci gerçek oyuncu katılsın (mavi takıma)
    rm.joinRoom('h2', { nickname: 'Ali', code });
    // Host olmayan bot ekleyemez
    const nonHostAdd = rm.addBot('h2', { team: 'red' });
    expect(nonHostAdd.ok).toBe(false);
    if (!nonHostAdd.ok) expect(nonHostAdd.error.code).toBe('NOT_HOST');

    // Host tekil bot ekler
    const added = rm.addBot('h1', { team: 'red', weaponId: 'shotgun' });
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    const botId = added.data.bot.id;
    expect(added.data.bot.isBot).toBe(true);
    expect(added.data.bot.weaponId).toBe('shotgun');

    // Geçersiz rol (ör. kaldırılan spectator) reddedilir, bot diğer takıma taşınabilir
    const botSpec = rm.setRole('h1', 'spectator' as never, botId);
    expect(botSpec.ok).toBe(false);
    if (!botSpec.ok) expect(botSpec.error.code).toBe('INVALID_ROLE');

    const botMove = rm.setRole('h1', 'blue', botId);
    expect(botMove.ok).toBe(true);
    expect(rm.getRoomState(code)!.players.find((p) => p.id === botId)?.role).toBe('blue');

    // Kalan tüm boş yerleri doldur (2v2 = 4 slot, mevcut 3 kişi -> +1 bot)
    const filled = rm.fillBots('h1');
    expect(filled.ok).toBe(true);
    if (filled.ok) expect(filled.data.addedCount).toBe(1);

    // Zorluğu güncelle ve formatı 2v2 -> 1v1 küçült: ÖNCE botlar çıkarılır, gerçek oyuncular takımda korunur!
    const updated = rm.updateSettings('h1', { format: '1v1', botDifficulty: 'hard' });
    expect(updated.ok).toBe(true);

    const stateAfterShrink = rm.getRoomState(code)!;
    expect(stateAfterShrink.botDifficulty).toBe('hard');
    expect(stateAfterShrink.players.find((p) => p.id === 'h1')?.role).toBe('red');
    expect(stateAfterShrink.players.find((p) => p.id === 'h2')?.role).toBe('blue');
    expect(stateAfterShrink.players.filter((p) => p.role === 'red')).toHaveLength(1);
    expect(stateAfterShrink.players.filter((p) => p.role === 'blue')).toHaveLength(1);
    expect(stateAfterShrink.players).toHaveLength(2);

    // Tekrar 2v2'ye genişletip tekil bot çıkarma ve tümünü temizlemeyi doğrula
    expect(rm.updateSettings('h1', { format: '2v2' }).ok).toBe(true);
    expect(rm.fillBots('h1').ok).toBe(true);
    const oneBot = rm.getRoomState(code)!.players.find((p) => p.isBot)!;
    const removed = rm.removeBot('h1', oneBot.id);
    expect(removed.ok).toBe(true);

    const missing = rm.removeBot('h1', 'nonexistent_bot');
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe('BOT_NOT_FOUND');

    const cleared = rm.clearBots('h1');
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.data.removedCount).toBe(1);
    expect(rm.getRoomState(code)!.players.filter((p) => p.isBot)).toHaveLength(0);
  });

  it('bekleme lobisinde joinRoom, quickMatch ve setRole botun yerini gerçek oyuncuya devreder', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createRoom('h1', {
      nickname: 'Host',
      roomName: 'Dolacak Oda',
      format: '2v2',
      endCondition: 'kills_10',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    // 2v2 tamamen botlarla dolu (Red: h1 + 1 bot, Blue: 2 bot)
    rm.fillBots('h1');
    expect(rm.getRoomState(code)!.players).toHaveLength(4);

    // quickMatch botlu bekleme odasını uygun görür ve en çok botu olan Mavi takımdan bir botu çıkarır
    const qm = rm.quickMatch('h2', { nickname: 'Mert', format: '2v2' });
    expect(qm.ok).toBe(true);
    if (!qm.ok) return;
    expect(qm.data.room.code).toBe(code);
    expect(qm.data.room.players.find((p) => p.id === 'h2')?.role).toBe('blue');
    expect(qm.data.room.players.filter((p) => p.isBot)).toHaveLength(2);

    // joinRoom ile 3. ve 4. gerçek oyuncular kalan 2 botun yerini alır
    const j3 = rm.joinRoom('h3', { nickname: 'Can', code });
    const j4 = rm.joinRoom('h4', { nickname: 'Deniz', code });
    expect(j3.ok && j4.ok).toBe(true);
    expect(rm.getRoomState(code)!.players.filter((p) => p.isBot)).toHaveLength(0);
    expect(rm.getRoomState(code)!.players.filter((p) => !p.isBot)).toHaveLength(4);

    // 5. gerçek oyuncu tüm slotlar insanlarla dolu olduğu için ROOM_FULL alır
    const j5 = rm.joinRoom('h5', { nickname: 'FazlaOyuncu', code });
    expect(j5.ok).toBe(false);
    if (!j5.ok) {
      expect(j5.error.code).toBe('ROOM_FULL');
    }
  });

  it('maç devam ederken joinRoom botun yerini alır, skor korunur ve sistem mesajı yayınlanır', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createBotMatch('h1', {
      nickname: 'Kaptan',
      format: '2v2',
      endCondition: 'kills_25',
      botDifficulty: 'medium',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    // 2. gerçek oyuncu maç ortasında katılır -> mavi takımdaki bir botun yerini alır
    const joined = rm.joinRoom('h2', { nickname: 'Arda', code });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;

    const h2Room = joined.data.room.players.find((p) => p.id === 'h2')!;
    expect(h2Room.role).toBe('blue');
    expect(joined.data.room.players.filter((p) => p.isBot)).toHaveLength(2);
    expect(
      joined.data.room.chat.some((m) => m.isSystem && m.message.includes('yerine Arda maça katıldı.'))
    ).toBe(true);

    // MatchEngine içinde h2 aktif ve doğrudan canlı doğar
    const engine = rm.getMatchEngine(code)!;
    const h2Net = engine.getPlayerState('h2')!;
    expect(h2Net.team).toBe('blue');
    expect(h2Net.awaitingDeploy).toBe(false);
    expect(h2Net.isAlive).toBe(true);
    expect(h2Net.isBot).toBe(false);

    // Kalan 2 botun yerini de 2 gerçek oyuncu alsın -> 5. oyuncu ROOM_FULL alır
    rm.joinRoom('h3', { nickname: 'Ege', code });
    rm.joinRoom('h4', { nickname: 'Tuna', code });
    const j5 = rm.joinRoom('h5', { nickname: 'Yedek', code });
    expect(j5.ok).toBe(false);
    if (!j5.ok) {
      expect(j5.error.code).toBe('ROOM_FULL');
    }

    // Bir insan (h4) çıkıp boşluk bırakınca yeni oyuncu h5 o takıma katılabilir
    const h4Team = rm.getRoomState(code)!.players.find((p) => p.id === 'h4')!.role;
    rm.leaveRoom('h4');
    const lateJoin = rm.joinRoom('h5', { nickname: 'Yedek', code });
    expect(lateJoin.ok).toBe(true);
    expect(engine.getPlayerState('h5')?.team).toBe(h4Team);
  });

  it('son gerçek oyuncu ayrıldığında botlu oda anında silinir (anti-zombie), host asla bota geçmez ve returnToLobby botları korur', () => {
    vi.useFakeTimers();
    const rm = new RoomManager({ enableGameLoop: false, afkHostTimeoutMs: 500 });

    // 1. Tek insan + 3 bot: son insan çıkınca oda anında kapanır
    const soloBotMatch = rm.createBotMatch('solo', {
      nickname: 'TekKisi',
      format: '2v2',
    });
    expect(soloBotMatch.ok).toBe(true);
    if (!soloBotMatch.ok) return;
    expect(rm.getRoomCount()).toBe(1);
    rm.leaveRoom('solo');
    expect(rm.getRoomCount()).toBe(0);

    // 2. İki insan + 2 bot: host ayrılınca yetki bota değil diğer gerçek insana geçer
    const created = rm.createRoom('h1', {
      nickname: 'Host1',
      roomName: 'Host Guvenligi',
      format: '2v2',
      endCondition: 'kills_10',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    // Önce botlar eklensin (daha küçük joinedAt!), sonra 2. gerçek oyuncu gelsin
    rm.addBot('h1', { team: 'red' });
    rm.addBot('h1', { team: 'blue' });
    rm.joinRoom('h2', { nickname: 'Insan2', code });

    rm.leaveRoom('h1');
    const afterHostLeave = rm.getRoomState(code)!;
    expect(afterHostLeave.hostId).toBe('h2');
    expect(afterHostLeave.players.find((p) => p.id === 'h2')?.isHost).toBe(true);
    for (const bot of afterHostLeave.players.filter((p) => p.isBot)) {
      expect(bot.isHost).toBe(false);
    }

    // Maçı başlat ve lobiye dön -> botlar takımlarda kalır
    rm.fillBots('h2');
    const started = rm.startMatch('h2');
    expect(started.ok).toBe(true);
    const returned = rm.returnToLobby('h2');
    expect(returned.ok).toBe(true);
    const lobbyState = rm.getRoomState(code)!;
    expect(lobbyState.status).toBe('waiting');
    expect(lobbyState.players.filter((p) => p.isBot)).toHaveLength(3);

    // AFK host timeout'ta (yalnızca 1 insan + 3 bot varken) host bota geçmez, oda otomatik lobiye döner
    rm.startMatch('h2');
    const engine = rm.getMatchEngine(code)!;
    // Maçı bitir (tüm mavi oyuncuları çıkararak h2 kırmızı kazansın)
    for (const p of lobbyState.players.filter((pl) => pl.role === 'blue')) {
      engine.removePlayer(p.id);
    }
    expect(rm.getRoomState(code)!.status).toBe('finished');

    vi.advanceTimersByTime(600);
    const afterAfk = rm.getRoomState(code)!;
    expect(afterAfk.status).toBe('waiting');
    expect(afterAfk.hostId).toBe('h2');
    expect(afterAfk.players.find((p) => p.isBot && p.isHost)).toBeUndefined();

    // Son gerçek oyuncu çıkınca oda silinir
    rm.leaveRoom('h2');
    expect(rm.getRoomCount()).toBe(0);
  });
});

describe('v1.0.0 Socket.IO Bot Sistemi Uçtan Uca Entegrasyonu', () => {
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

  it('room:create_bot_match, maç içi gerçek oyuncu değişimi ve son insan çıkınca anti-zombie temizliği Socket.IO üzerinden çalışır', async () => {
    server = createBreakshooterServer({ enableGameLoop: true });
    const port = await server.start(0);
    const baseUrl = `http://127.0.0.1:${port}`;

    const host = await connectClient(baseUrl);
    const guest = await connectClient(baseUrl);
    sockets.push(host, guest);

    const botMatchRes = await new Promise<
      AckResponse<{ room: RoomState; playerId: string; snapshot: MatchSnapshot }>
    >((resolve) => {
      host.emit(
        'room:create_bot_match',
        {
          nickname: 'Kaptan',
          format: '2v2',
          endCondition: 'kills_10',
          botDifficulty: 'medium',
          weaponId: 'rifle',
        },
        resolve
      );
    });

    expect(botMatchRes.ok).toBe(true);
    if (!botMatchRes.ok) return;
    const code = botMatchRes.data.room.code;
    expect(botMatchRes.data.room.status).toBe('playing');
    expect(botMatchRes.data.room.players.filter((p) => p.isBot)).toHaveLength(3);

    // REST /api/rooms humanCount, botCount, botDifficulty döndürür
    const roomsRes = await fetch(`${baseUrl}/api/rooms`);
    const roomsJson = (await roomsRes.json()) as { rooms: RoomSummary[] };
    expect(roomsJson.rooms).toHaveLength(1);
    expect(roomsJson.rooms[0].humanCount).toBe(1);
    expect(roomsJson.rooms[0].botCount).toBe(3);
    expect(roomsJson.rooms[0].botDifficulty).toBe('medium');

    // Botlar canlı 60Hz döngüde otomatik deploy olur
    const liveSnap = await waitForEvent(
      host,
      'match:snapshot',
      (snap) => snap.players.some((p) => p.isBot && p.isAlive),
      3000
    );
    expect(liveSnap.players.some((p) => p.isBot && p.isAlive)).toBe(true);

    // İkinci gerçek oyuncu maç ortasında katılır ve bir botun yerini alır
    const roomStatePromise = waitForEvent(
      host,
      'room:state',
      (state) => state.players.some((p) => p.nickname === 'Misafir')
    );

    const joinRes = await new Promise<
      AckResponse<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>
    >((resolve) => {
      guest.emit('room:join', { nickname: 'Misafir', code }, resolve);
    });
    expect(joinRes.ok).toBe(true);
    if (!joinRes.ok) return;
    expect(joinRes.data.room.players.filter((p) => p.isBot)).toHaveLength(2);
    expect(joinRes.data.snapshot?.players.some((p) => p.nickname === 'Misafir')).toBe(true);

    const updatedRoom = await roomStatePromise;
    expect(
      updatedRoom.chat.some((c) => c.isSystem && c.message.includes('yerine Misafir maça katıldı.'))
    ).toBe(true);

    // Her iki gerçek oyuncu ayrılınca botlu oda anında kapanır
    host.disconnect();
    guest.disconnect();

    // Kısa bekleme sonrası /api/rooms boş olmalı
    await new Promise((r) => setTimeout(r, 150));
    const afterRoomsRes = await fetch(`${baseUrl}/api/rooms`);
    const afterRoomsJson = (await afterRoomsRes.json()) as { rooms: RoomSummary[] };
    expect(afterRoomsJson.rooms).toHaveLength(0);
  });

  it('lobide lobby:add_bot, lobby:remove_bot, lobby:fill_bots, lobby:clear_bots ve botDifficulty ayarları Socket.IO ile çalışır', async () => {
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
          nickname: 'Lider',
          roomName: 'Bot Deneme',
          format: '2v2',
          endCondition: 'kills_10',
        },
        resolve
      );
    });
    expect(created.ok).toBe(true);

    const added = await new Promise<AckResponse<{ bot: RoomPlayer }>>((resolve) => {
      host.emit('lobby:add_bot', { team: 'blue', weaponId: 'smg' }, resolve);
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.data.bot.isBot).toBe(true);

    const diffUpdate = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('lobby:update_settings', { botDifficulty: 'easy' }, resolve);
    });
    expect(diffUpdate.ok).toBe(true);

    const filled = await new Promise<AckResponse<{ addedCount: number }>>((resolve) => {
      host.emit('lobby:fill_bots', resolve);
    });
    expect(filled.ok).toBe(true);
    if (filled.ok) expect(filled.data.addedCount).toBe(2);

    const removed = await new Promise<AckResponse<{ ok: true }>>((resolve) => {
      host.emit('lobby:remove_bot', { botId: added.data.bot.id }, resolve);
    });
    expect(removed.ok).toBe(true);

    const cleared = await new Promise<AckResponse<{ removedCount: number }>>((resolve) => {
      host.emit('lobby:clear_bots', resolve);
    });
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.data.removedCount).toBe(2);
  });
});

describe('v1.9.0 Bot Sprint & Bot Slide (Paylaşımlı Fizik, Sıfır Avantaj, Anti-Duvar)', () => {
  const OPEN_BOT_FLOOR: readonly MapCollider[] = [
    {
      id: 'bot_open_floor',
      zone: 'atrium',
      category: 'floor',
      material: 'mall_floor_tile',
      minX: -30,
      maxX: 30,
      minY: -1,
      maxY: 0,
      minZ: -30,
      maxZ: 30,
    },
  ];

  it('BOT_DIFFICULTY_CONFIG v1.9.0 sprint & slide alanları kademeli sıralama sözleşmesine uyar', () => {
    const easy = BOT_DIFFICULTY_CONFIG.easy;
    const medium = BOT_DIFFICULTY_CONFIG.medium;
    const hard = BOT_DIFFICULTY_CONFIG.hard;

    expect(easy.sprintTendency).toBe(0.35);
    expect(medium.sprintTendency).toBe(0.7);
    expect(hard.sprintTendency).toBe(0.95);
    expect(hard.sprintTendency).toBeGreaterThan(medium.sprintTendency);
    expect(medium.sprintTendency).toBeGreaterThan(easy.sprintTendency);

    expect(easy.sprintStaminaReserve).toBe(40);
    expect(medium.sprintStaminaReserve).toBe(25);
    expect(hard.sprintStaminaReserve).toBe(10);
    expect(easy.sprintStaminaReserve).toBeGreaterThan(medium.sprintStaminaReserve);
    expect(medium.sprintStaminaReserve).toBeGreaterThan(hard.sprintStaminaReserve);

    expect(easy.slideChance).toBe(0.1);
    expect(medium.slideChance).toBe(0.35);
    expect(hard.slideChance).toBe(0.65);
    expect(hard.slideChance).toBeGreaterThan(medium.slideChance);
    expect(medium.slideChance).toBeGreaterThan(easy.slideChance);

    expect(easy.slideDecisionCooldownMs).toBe(4800);
    expect(medium.slideDecisionCooldownMs).toBe(2600);
    expect(hard.slideDecisionCooldownMs).toBe(1500);
    expect(easy.slideDecisionCooldownMs).toBeGreaterThan(medium.slideDecisionCooldownMs);
    expect(medium.slideDecisionCooldownMs).toBeGreaterThan(hard.slideDecisionCooldownMs);
  });

  it('CTF bayrak taşıyan bot uzun mesafede sprint açar, stamina düşer ve sprintExhausted olunca %20 dolana kadar tekrar koşamaz (sıfır avantaj)', () => {
    let now = 40_000;
    const spawns: SpawnPoint[] = [
      { id: 'bot_r1', team: 'red', x: 0, y: 0, z: 22.0, yaw: 0 },
      { id: 'hum_b1', team: 'blue', x: -16, y: 0, z: 24.5, yaw: 0 },
    ];
    const navGrid = new NavGrid(OPEN_BOT_FLOOR);
    const engine = new MatchEngine({
      mapId: 'avm_food_court',
      matchMode: 'capture_the_flag',
      format: '1v1',
      endCondition: 'flags_3',
      botDifficulty: 'hard',
      players: [
        { id: 'bot_r', nickname: 'Kaya', team: 'red', weaponId: 'rifle', isBot: true },
        { id: 'hum_b', nickname: 'Rakip', team: 'blue', weaponId: 'rifle', isBot: false },
      ],
      colliders: OPEN_BOT_FLOOR,
      spawnPoints: spawns,
      navGrid,
      nowMs: now,
      rng: () => 0.05,
    });

    // CTF başlangıcında bot'u doğrudan mavi bayrak kaidesine (z=22.75) yaklaştır ki bayrağı hemen alıp üsse kaçsın
    // Rakip insan oyuncu bot'un arkasında (z=24.5) bırakılır ki 4 sn koşu boyunca ateş sprinti kesmesin
    const internalPlayers = (
      engine as unknown as {
        players: Map<string, { x: number; y: number; z: number; yaw: number }>;
      }
    ).players;
    const botInternal = internalPlayers.get('bot_r')!;
    botInternal.x = 0;
    botInternal.y = 0;
    botInternal.z = 22.2;
    botInternal.yaw = 0;
    const humInternal = internalPlayers.get('hum_b')!;
    humInternal.x = -16;
    humInternal.y = 0;
    humInternal.z = 24.5;

    let sawSprinting = false;
    let sawExhausted = false;
    let sawRecovered = false;

    // 6.0 sn sprint (360 tick) + 0.8 sn delay (48 tick) + 0.8 sn recovery (48 tick) = 456 tick -> 560 tick penceresinde hepsi gözlenir
    for (let tick = 0; tick < 560; tick += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
      const st = engine.getPlayerState('bot_r');
      if (!st) break;

      if (st.isSprinting) {
        sawSprinting = true;
        // Sıfır avantaj: bot hızı paylaşımlı fizik sprint üst sınırını asla aşamaz
        expect(Math.hypot(st.vx, st.vz)).toBeLessThanOrEqual(
          PLAYER_PHYSICS.sprintSpeed + 0.05
        );
      }

      if (st.sprintExhausted) {
        sawExhausted = true;
        // Exhausted kilitliyken stamina < 20 olduğu sürece bot kesinlikle sprint yapamaz
        if (st.stamina < PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold) {
          expect(st.isSprinting).toBe(false);
        }
      } else if (sawExhausted && st.stamina >= PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold) {
        sawRecovered = true;
      }
    }

    expect(sawSprinting).toBe(true);
    expect(sawExhausted).toBe(true);
    expect(sawRecovered).toBe(true);
  });

  it('bot ateş etmeye geçtiğinde veya ADS açtığında sprint girdisi anında kesilir', () => {
    const navGrid = new NavGrid(OPEN_BOT_FLOOR);
    const controller = new BotController({
      difficulty: 'hard',
      colliders: OPEN_BOT_FLOOR,
      navGrid,
      rng: () => 0.1,
    });

    const inputs: PlayerInputPacket[] = [];
    let shotsFired = 0;
    const bridge: BotActionBridge = {
      isFinished: () => false,
      deploy: () => {},
      enqueueInput: (_id, input) => inputs.push(input),
      shoot: () => {
        shotsFired += 1;
        return true;
      },
      reload: () => {},
      switchSlot: () => true,
      throwGrenade: () => false,
      heal: () => false,
    };

    // 1. Sniper bot 20 m düşmana bakarken ADS açar ve sprint: false gönderir
    controller.registerBot('sniper_bot', Math.PI, 0, -10);
    const sniperBot: BotPlayerView = {
      id: 'sniper_bot',
      team: 'red',
      isBot: true,
      x: 0,
      y: 0,
      z: -10,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: 0,
      hp: 100,
      isAlive: true,
      awaitingDeploy: false,
      isCrouching: false,
      isGrounded: true,
      weaponId: 'sniper',
      activeSlot: 'primary',
      ammo: 5,
      reserveAmmo: 30,
      pistolAmmo: 7,
      pistolReserveAmmo: 28,
      grenades: 1,
      healCharges: 1,
      isAds: true,
      isHealing: false,
      isReloading: false,
      spawnProtected: false,
      actionLockUntilMs: 0,
      nextShotAllowedAtMs: 0,
      stamina: 100,
      sprintExhausted: false,
      isSprinting: true,
      isSliding: false,
    };
    const enemyFar: BotPlayerView = {
      ...sniperBot,
      id: 'enemy_far',
      team: 'blue',
      isBot: false,
      z: 10,
      yaw: 0,
    };

    let now = 10_000;
    for (let i = 0; i < 15; i += 1) {
      now += 20;
      controller.update(SERVER_TICK_DT, now, [sniperBot, enemyFar], bridge);
    }
    const lastSniperInput = inputs[inputs.length - 1];
    expect(lastSniperInput.ads).toBe(true);
    expect(lastSniperInput.sprint).toBe(false);

    // 2. Rifle bot tepki süresi dolup ateş ederken sprint: false ve firing: true gönderir
    inputs.length = 0;
    controller.registerBot('rifle_bot', Math.PI, 0, -5);
    const rifleBot: BotPlayerView = {
      ...sniperBot,
      id: 'rifle_bot',
      z: -5,
      weaponId: 'rifle',
      ammo: 25,
      reserveAmmo: 150,
      isAds: false,
    };
    const enemyMid: BotPlayerView = {
      ...enemyFar,
      id: 'enemy_mid',
      z: 5,
    };

    for (let i = 0; i < 20; i += 1) {
      now += 20;
      controller.update(SERVER_TICK_DT, now, [rifleBot, enemyMid], bridge);
    }
    expect(shotsFired).toBeGreaterThan(0);
    const fireTickInputs = inputs.filter((inp) => inp.firing === true);
    expect(fireTickInputs.length).toBeGreaterThan(0);
    for (const inp of fireTickInputs) {
      expect(inp.sprint).toBe(false);
    }
  });

  it('hasar altında koşan hard bot engelsiz hatta taktik slide tetikler, 20 stamina düşer, cooldowna uyar ve snapshot 1.25 m alçak hitbox bildirir', () => {
    let now = 60_000;
    const spawns: SpawnPoint[] = [
      { id: 'r_bot', team: 'red', x: 0, y: 0, z: -20, yaw: Math.PI },
      { id: 'b_hum', team: 'blue', x: 0, y: 0, z: -25, yaw: Math.PI },
    ];
    const navGrid = new NavGrid(OPEN_BOT_FLOOR, {
      patrolWaypoints: [
        { id: 'wp_far_south', lane: 'mid', x: 0, y: 0, z: 20 },
      ],
    });
    const engine = new MatchEngine({
      mapId: 'avm_food_court',
      matchMode: 'team_deathmatch',
      format: '1v1',
      endCondition: 'kills_10',
      botDifficulty: 'hard',
      players: [
        { id: 'bot_r', nickname: 'Bora', team: 'red', weaponId: 'smg', isBot: true },
        { id: 'hum_b', nickname: 'Hedef', team: 'blue', weaponId: 'rifle', isBot: false },
      ],
      colliders: OPEN_BOT_FLOOR,
      spawnPoints: spawns,
      navGrid,
      nowMs: now,
      rng: () => 0.05,
    });

    // Başlangıç slideDecisionCooldownMs (600 ms) ve sprint başlangıcı için 0.8 sn ilerlet
    for (let i = 0; i < 48; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    const beforeHit = engine.getPlayerState('bot_r')!;
    expect(beforeHit.isSprinting).toBe(true);
    const staminaBeforeSlide = beforeHit.stamina;

    // Bot arkasından hasar bildirimi alır -> EVASIVE_DAMAGE tetikleyicisiyle engelsiz açık alanda kayar
    engine.getBotController().notifyDamage('bot_r', 0, -25, now, 0);

    let slideStartAtMs = -1;
    let slideCount = 0;
    let prevSliding = false;
    let sawSlideSnapshot = false;

    for (let i = 0; i < 75; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
      const st = engine.getPlayerState('bot_r')!;
      if (st.isSliding && !prevSliding) {
        slideCount += 1;
        if (slideStartAtMs < 0) {
          slideStartAtMs = now;
          expect(st.stamina).toBeLessThanOrEqual(
            staminaBeforeSlide - PLAYER_PHYSICS.slideStaminaCost + 1.0
          );
          expect(getPlayerHeight(st.isCrouching, st.isSliding)).toBe(1.25);
          const snap = engine.getSnapshot(now);
          const netBot = snap.players.find((p) => p.id === 'bot_r')!;
          expect(netBot.isSliding).toBe(true);
          expect(netBot.slideKind).toBe('sprint');
          sawSlideSnapshot = true;
        }
      }
      prevSliding = st.isSliding;
    }

    expect(sawSlideSnapshot).toBe(true);
    // 1.25 sn (75 tick) penceresinde 0.8 sn fizik + 1.5 sn AI cooldown nedeniyle 2. kayma yapılamaz
    expect(slideCount).toBe(1);
  });

  it('v1.9.1 anti-duvar kontrolü: sprint-slide < 4.2 m duvarda engellenir; walk-slide < 2.4 m engellenir ve >= 2.4 m açıkta tetiklenir', () => {
    // 1. Duvar z = [3.4, 4.4] (> 2.4 m ama < 4.2 m): sprint-slide engellenir, walk-slide serbesttir
    const midWallColliders: readonly MapCollider[] = [
      ...OPEN_BOT_FLOOR,
      {
        id: 'mid_front_wall',
        zone: 'atrium',
        category: 'wall',
        material: 'mall_wall_base',
        minX: -12,
        maxX: 12,
        minY: 0,
        maxY: 4,
        minZ: 3.4,
        maxZ: 4.4,
      },
    ];
    const midNavGrid = new NavGrid(midWallColliders);
    expect(midNavGrid.hasWalkableLineOfSight(0, 0, 0, 4.2, 0, 0)).toBe(false);
    expect(midNavGrid.hasWalkableLineOfSight(0, 0, 0, 2.4, 0, 0)).toBe(true);

    const controller = new BotController({
      difficulty: 'hard',
      colliders: midWallColliders,
      navGrid: midNavGrid,
      rng: () => 0.01,
    });
    controller.registerBot('wall_bot', Math.PI, 0, 0);

    const inputs: PlayerInputPacket[] = [];
    const bridge: BotActionBridge = {
      isFinished: () => false,
      deploy: () => {},
      enqueueInput: (_id, input) => inputs.push(input),
      shoot: () => false,
      reload: () => {},
      switchSlot: () => true,
      throwGrenade: () => false,
      heal: () => false,
    };

    const wallBot: BotPlayerView = {
      id: 'wall_bot',
      team: 'red',
      isBot: true,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 6.1875,
      yaw: Math.PI,
      pitch: 0,
      hp: 80,
      isAlive: true,
      awaitingDeploy: false,
      isCrouching: false,
      isGrounded: true,
      weaponId: 'smg',
      activeSlot: 'primary',
      ammo: 32,
      reserveAmmo: 192,
      pistolAmmo: 7,
      pistolReserveAmmo: 28,
      grenades: 1,
      healCharges: 1,
      healRechargeRemainingMs: 0,
      isHealing: false,
      isReloading: false,
      spawnProtected: false,
      actionLockUntilMs: 0,
      nextShotAllowedAtMs: 0,
      stamina: 100,
      sprintExhausted: false,
      isSprinting: true,
      isSliding: false,
      slideKind: 'none',
      slideCooldownRemaining: 0,
    };

    // Bot +Z yönündeki duvara (3.4 m < 4.2 m) doğru koşarken hasar alır -> sprint-slide engellenir
    let now = 20_000;
    const internalBrain = (
      controller as unknown as {
        brains: Map<
          string,
          {
            path: Array<{ x: number; z: number }>;
            pathIndex: number;
            repathCooldownMs: number;
            slideDecisionCooldownMs: number;
          }
        >;
      }
    ).brains.get('wall_bot')!;
    internalBrain.path = [{ x: 0, z: 10 }];
    internalBrain.pathIndex = 0;
    internalBrain.repathCooldownMs = 5_000;
    internalBrain.slideDecisionCooldownMs = 0;

    controller.notifyDamage('wall_bot', 0, -10, now, 0);
    for (let i = 0; i < 10; i += 1) {
      now += 17;
      internalBrain.path = [{ x: 0, z: 10 }];
      internalBrain.pathIndex = 0;
      internalBrain.repathCooldownMs = 5_000;
      controller.update(SERVER_TICK_DT, now, [wallBot], bridge);
    }

    expect(inputs.some((inp) => inp.forward > 0.5)).toBe(true);
    expect(inputs.some((inp) => inp.slide === true)).toBe(false);

    // 2. Aynı z = [3.4, 4.4] duvarı önünde sprintte OLMAYAN bot (walk-slide, 2.4 m temiz) acil kaçışta walk-slide tetikler
    const walkController = new BotController({
      difficulty: 'hard',
      colliders: midWallColliders,
      navGrid: midNavGrid,
      rng: () => 0.01,
    });
    walkController.registerBot('walk_bot', Math.PI, 0, 0);
    const walkInputs: PlayerInputPacket[] = [];
    const walkBridge: BotActionBridge = {
      ...bridge,
      enqueueInput: (_id, input) => walkInputs.push(input),
    };
    const walkBrain = (
      walkController as unknown as {
        brains: Map<
          string,
          {
            path: Array<{ x: number; z: number }>;
            pathIndex: number;
            repathCooldownMs: number;
            slideDecisionCooldownMs: number;
          }
        >;
      }
    ).brains.get('walk_bot')!;
    // Kısa mesafe hedef (< 7.5 m) + hp=80 -> wantsSprintNow false, walk-slide (stamina 50 >= 15) tetiklenir
    walkBrain.path = [{ x: 0, z: 5 }];
    walkBrain.pathIndex = 0;
    walkBrain.repathCooldownMs = 5_000;
    walkBrain.slideDecisionCooldownMs = 0;

    let walkNow = 20_000;
    walkController.notifyDamage('walk_bot', 0, -10, walkNow, 0);
    const walkingBot: BotPlayerView = {
      ...wallBot,
      id: 'walk_bot',
      vz: 4.95,
      stamina: 50,
      isSprinting: false,
    };
    for (let i = 0; i < 10; i += 1) {
      walkNow += 17;
      walkBrain.path = [{ x: 0, z: 5 }];
      walkBrain.pathIndex = 0;
      walkBrain.repathCooldownMs = 5_000;
      walkController.update(SERVER_TICK_DT, walkNow, [walkingBot], walkBridge);
    }
    expect(walkInputs.some((inp) => inp.slide === true && inp.sprint === false)).toBe(true);

    // 3. Yakın duvar z = [1.4, 2.2] (< 2.4 m): walk-slide da anti-duvar kontrolüyle engellenir
    const nearWallColliders: readonly MapCollider[] = [
      ...OPEN_BOT_FLOOR,
      {
        id: 'near_front_wall',
        zone: 'atrium',
        category: 'wall',
        material: 'mall_wall_base',
        minX: -12,
        maxX: 12,
        minY: 0,
        maxY: 4,
        minZ: 1.4,
        maxZ: 2.2,
      },
    ];
    const nearNavGrid = new NavGrid(nearWallColliders);
    expect(nearNavGrid.hasWalkableLineOfSight(0, 0, 0, 2.4, 0, 0)).toBe(false);
    const nearWalkController = new BotController({
      difficulty: 'hard',
      colliders: nearWallColliders,
      navGrid: nearNavGrid,
      rng: () => 0.01,
    });
    nearWalkController.registerBot('near_walk_bot', Math.PI, 0, 0);
    const nearWalkInputs: PlayerInputPacket[] = [];
    const nearWalkBridge: BotActionBridge = {
      ...bridge,
      enqueueInput: (_id, input) => nearWalkInputs.push(input),
    };
    const nearWalkBrain = (
      nearWalkController as unknown as {
        brains: Map<
          string,
          {
            path: Array<{ x: number; z: number }>;
            pathIndex: number;
            repathCooldownMs: number;
            slideDecisionCooldownMs: number;
          }
        >;
      }
    ).brains.get('near_walk_bot')!;
    nearWalkBrain.path = [{ x: 0, z: 5 }];
    nearWalkBrain.pathIndex = 0;
    nearWalkBrain.repathCooldownMs = 5_000;
    nearWalkBrain.slideDecisionCooldownMs = 0;

    let nearNow = 20_000;
    nearWalkController.notifyDamage('near_walk_bot', 0, -10, nearNow, 0);
    const nearWalkBot: BotPlayerView = { ...walkingBot, id: 'near_walk_bot' };
    for (let i = 0; i < 10; i += 1) {
      nearNow += 17;
      nearWalkBrain.path = [{ x: 0, z: 5 }];
      nearWalkBrain.pathIndex = 0;
      nearWalkBrain.repathCooldownMs = 5_000;
      nearWalkController.update(SERVER_TICK_DT, nearNow, [nearWalkBot], nearWalkBridge);
    }
    expect(nearWalkInputs.some((inp) => inp.slide === true)).toBe(false);

    // 4. Pozitif kontrol: duvar kaldırıldığında sprint-slide tetiklenir
    const openNavGrid = new NavGrid(OPEN_BOT_FLOOR);
    const openController = new BotController({
      difficulty: 'hard',
      colliders: OPEN_BOT_FLOOR,
      navGrid: openNavGrid,
      rng: () => 0.01,
    });
    openController.registerBot('open_bot', Math.PI, 0, 0);
    const openInputs: PlayerInputPacket[] = [];
    const openBridge: BotActionBridge = {
      ...bridge,
      enqueueInput: (_id, input) => openInputs.push(input),
    };
    const openBrain = (
      openController as unknown as {
        brains: Map<
          string,
          {
            path: Array<{ x: number; z: number }>;
            pathIndex: number;
            repathCooldownMs: number;
            slideDecisionCooldownMs: number;
          }
        >;
      }
    ).brains.get('open_bot')!;
    openBrain.path = [{ x: 0, z: 10 }];
    openBrain.pathIndex = 0;
    openBrain.repathCooldownMs = 5_000;
    openBrain.slideDecisionCooldownMs = 0;

    let openNow = 20_000;
    openController.notifyDamage('open_bot', 0, -10, openNow, 0);
    const openBot: BotPlayerView = { ...wallBot, id: 'open_bot' };
    for (let i = 0; i < 10; i += 1) {
      openNow += 17;
      openBrain.path = [{ x: 0, z: 10 }];
      openBrain.pathIndex = 0;
      openBrain.repathCooldownMs = 5_000;
      openController.update(SERVER_TICK_DT, openNow, [openBot], openBridge);
    }

    expect(openInputs.some((inp) => inp.slide === true)).toBe(true);
  });
});
