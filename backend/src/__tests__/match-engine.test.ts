import { describe, expect, it } from 'vitest';
import {
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
  WEAPONS,
  calculateWeaponDamage,
  type MapCollider,
  type MatchDamageTakenEvent,
  type MatchEndedEvent,
  type MatchHitConfirmEvent,
  type MatchKillFeedEvent,
  type MatchOvertimeEvent,
  type SpawnPoint,
} from '@breakshooter/shared';
import { MatchEngine } from '../match/MatchEngine.js';

const OPEN_ARENA_COLLIDERS: readonly MapCollider[] = [
  {
    id: 'floor',
    zone: 'shell',
    category: 'floor',
    material: 'mall_floor_tile',
    minX: -50,
    maxX: 50,
    minY: -0.5,
    maxY: 0,
    minZ: -50,
    maxZ: 50,
  },
];

function makeFaceToFaceSpawns(distanceMeters: number): readonly SpawnPoint[] {
  return [
    { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI }, // +Z'ye bakar
    { id: 'b1', team: 'blue', x: 0, y: 0, z: distanceMeters, yaw: 0 }, // -Z'ye bakar
  ];
}

function stepSeconds(engine: MatchEngine, seconds: number, startMs: number): number {
  const ticks = Math.round(seconds / SERVER_TICK_DT);
  let now = startMs;
  for (let i = 0; i < ticks; i += 1) {
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
  }
  return now;
}

describe('Silah Hasar Dengesi, Mesafe Düşüşü, Şarjör, Reload ve Hız', () => {
  it('3 silahın mesafe hasar düşüşü ve istatistikleri şartnameyle birebir uyumludur', () => {
    // 12 Cal. Yarı Otomatik Tüfek: 8x14, falloff 7m..18m -> min 0.30
    expect(WEAPONS.shotgun.name).toBe('12 Cal. Yarı Otomatik Tüfek');
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 5)).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 7)).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 18)).toBe(4);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 30)).toBe(4);

    // Tam Otomatik Tüfek: 24, falloff 30m..55m -> min 0.85
    expect(WEAPONS.rifle.name).toBe('Tam Otomatik Tüfek');
    expect(calculateWeaponDamage(WEAPONS.rifle, 10)).toBe(24);
    expect(calculateWeaponDamage(WEAPONS.rifle, 30)).toBe(24);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55)).toBe(20);

    // Hafif Makineli Tüfek: 15, +%10 hareket hızı, falloff 16m..34m -> min 0.75
    expect(WEAPONS.smg.name).toBe('Hafif Makineli Tüfek');
    expect(WEAPONS.smg.moveSpeedMultiplier).toBe(1.1);
    expect(calculateWeaponDamage(WEAPONS.smg, 10)).toBe(15);
    expect(calculateWeaponDamage(WEAPONS.smg, 34)).toBe(11);
  });

  it('12 Cal. yakın mesafede 8 saçmayla tek atışta öldürür, 18m+ mesafede hasarı düşer', () => {
    let now = 10_000;
    const closeEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
    });

    closeEngine.deploy('r1');
    closeEngine.deploy('b1');
    // 2 sn doğuş korumasını bitir
    now = stepSeconds(closeEngine, 2.2, now);

    const fired = closeEngine.handleShoot(
      'r1',
      { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 },
      now
    );
    expect(fired).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(closeEngine.getScores().red).toBe(1);

    // 22m uzak mesafede tek atış öldürmez (hem saçma dağılımı hem falloff)
    let farNow = 20_000;
    const farEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(22),
      nowMs: farNow,
      rng: () => 0.5,
    });
    farEngine.deploy('r1');
    farEngine.deploy('b1');
    farNow = stepSeconds(farEngine, 2.2, farNow);

    farEngine.handleShoot(
      'r1',
      { seq: 1, clientTimeMs: farNow, yaw: Math.PI, pitch: 0 },
      farNow
    );
    const farVictim = farEngine.getPlayerState('b1')!;
    expect(farVictim.isAlive).toBe(true);
    expect(farVictim.hp).toBeGreaterThan(60);
  });

  it('ateş hızı sunucuda doğrulanır, şarjör bitince otomatik dolar ve R ile manuel doldurulur', () => {
    let now = 5_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(12),
      nowMs: now,
      rng: () => 0.5,
    });
    engine.deploy('r1');
    engine.deploy('b1');

    // 1. atış onaylanır (ammo 6 -> 5)
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(5);

    // 100 ms sonra tekrar ateş reddedilir (12 Cal. ~714 ms aralık)
    expect(
      engine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 },
        now + 100
      )
    ).toBe(false);

    // Manuel reload (R)
    const reloadAck = engine.handleReload('r1');
    expect(reloadAck.ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);

    // Reload bitmeden ateş edilemez
    now = stepSeconds(engine, 1.0, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(false);

    // 1.6 sn tamamlanınca şarjör 6'ya dolar
    now = stepSeconds(engine, 0.7, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);

    // 6 merminin tamamını harcayınca otomatik reload başlar (sınırsız yedek)
    for (let i = 0; i < 6; i += 1) {
      now += 750;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: 10 + i, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    const afterEmpty = engine.getPlayerState('r1')!;
    expect(afterEmpty.ammo).toBe(0);
    expect(afterEmpty.isReloading).toBe(true);

    now = stepSeconds(engine, 1.7, now);
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
  });

  it('Hafif Makineli Tüfek +%10 hareket hızı bonusu uygular', () => {
    let now = 1_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'SMGPlayer', team: 'red', weaponId: 'smg' },
        { id: 'b1', nickname: 'RiflePlayer', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(20),
      nowMs: now,
    });
    engine.deploy('r1');
    engine.deploy('b1');

    for (let i = 1; i <= 30; i += 1) {
      engine.enqueueInput('r1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        yaw: Math.PI,
        pitch: 0,
      });
      engine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        yaw: 0,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    const smgDist = Math.abs(engine.getPlayerState('r1')!.z - 0);
    const rifleDist = Math.abs(engine.getPlayerState('b1')!.z - 20);
    expect(smgDist / rifleDist).toBeCloseTo(1.1, 2);
  });
});

describe('Kurallar: Dost Ateşi, Doğuş Koruması, Silah Kısıtı, Headshot Yok, Can Yenileme Yok', () => {
  it('dost ateşi kapalıdır, headshot ekstra hasar vermez ve can yenilenmez', () => {
    let now = 1_000;
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'RedOne', team: 'red', weaponId: 'rifle' },
        { id: 'r2', nickname: 'RedMate', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'BlueEnemy', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'r2', team: 'red', x: 0, y: 0, z: 4, yaw: Math.PI }, // Ateş hattında takım arkadaşı
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 10, yaw: 0 }, // Arkadaki düşman
      ],
      nowMs: now,
      rng: () => 0, // sıfır sapma
      hooks: {
        onHitConfirm: (_shooter, ev) => hitConfirms.push(ev),
      },
    });

    engine.deploy('r1');
    engine.deploy('r2');
    engine.deploy('b1');
    now = stepSeconds(engine, 2.2, now);

    // Kafa hizasına (pitch ~ +0.01) ateş et
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0.01 }, now);

    // Takım arkadaşı 0 hasar alır (dost ateşi kapalı)
    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    // Düşman tam olarak standart 24 hasar alır (headshot bonusu yok)
    expect(engine.getPlayerState('b1')!.hp).toBe(76);
    expect(hitConfirms[0]?.damage).toBe(24);

    // Ayak hizasına (pitch ~ -0.14) ateş et -> yine tam 24 hasar
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(52);

    // 10 saniye bekle -> can yenileme YOK, HP 52 kalır
    now = stepSeconds(engine, 10, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(52);
  });

  it('2 sn doğuş koruması hasarı engeller ve ilk ateş anında hemen iptal olur', () => {
    let now = 1_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(8),
      nowMs: now,
      rng: () => 0,
    });

    engine.deploy('r1');
    engine.deploy('b1');

    expect(engine.getPlayerState('r1')!.spawnProtected).toBe(true);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);

    // r1 ateş ettiği anda KENDİ koruması hemen biter, ama b1 korumada olduğu için 0 hasar alır
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('r1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);

    // b1 ateş ederse b1'in koruması da hemen düşer ve r1 hasar alır
    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('r1')!.hp).toBe(76);

    // Artık b1 de korumasız olduğu için hasar alır
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(76);
  });

  it('awaitingDeploy ve ölüm süresinde silah değiştirilebilir; canlıyken kesinlikle reddedilir', () => {
    let now = 1_000;
    const damages: MatchDamageTakenEvent[] = [];
    const killFeed: MatchKillFeedEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onDamageTaken: (_id, ev) => damages.push(ev),
        onKillFeed: (ev) => killFeed.push(ev),
      },
    });

    // Maç başlangıcı: awaitingDeploy === true, isAlive === false
    expect(engine.getPlayerState('b1')!.awaitingDeploy).toBe(true);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);

    // Doğmadan önce silah seçimi serbest
    const beforeDeploy = engine.selectWeapon('b1', 'smg');
    expect(beforeDeploy.ok).toBe(true);
    expect(engine.getPlayerState('b1')!.weaponId).toBe('smg');

    // r1 anında deploy olur; b1 5 sn bekleyince otomatik doğar
    expect(engine.deploy('r1').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isAlive).toBe(true);

    // Canlıyken silah değiştirme KESİNLİKLE reddedilir
    const aliveSwitch = engine.selectWeapon('r1', 'rifle');
    expect(aliveSwitch.ok).toBe(false);
    if (!aliveSwitch.ok) {
      expect(aliveSwitch.error.code).toBe('CANNOT_CHANGE_WEAPON_ALIVE');
    }

    // 5 sn dolunca b1 otomatik doğar (SMG ile)
    now = stepSeconds(engine, 5.1, now);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('b1')!.awaitingDeploy).toBe(false);
    expect(engine.getPlayerState('b1')!.weaponId).toBe('smg');

    // 2 sn spawn korumasını geç ve r1 ile b1'i öldür
    now = stepSeconds(engine, 2.2, now);
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);

    const deadB1 = engine.getPlayerState('b1')!;
    expect(deadB1.isAlive).toBe(false);
    expect(deadB1.respawnRemainingMs).toBe(PLAYER_PHYSICS.respawnSeconds * 1000);
    expect(deadB1.lastDeath?.killerName).toBe('Kirmizi');
    expect(deadB1.lastDeath?.weaponId).toBe('shotgun');
    expect(killFeed).toHaveLength(1);
    expect(damages[damages.length - 1]?.isFatal).toBe(true);

    // Ölüm geri sayımı sırasında player:deploy ile 5 sn cezası atlanamaz
    expect(engine.deploy('b1').ok).toBe(false);

    // Ölüyken silah değiştirebilir
    const deadSwitch = engine.selectWeapon('b1', 'rifle');
    expect(deadSwitch.ok).toBe(true);

    // 5 sn dolunca seçtiği yeni silah (rifle) ve 2 sn doğuş korumasıyla doğar
    now = stepSeconds(engine, 5.1, now);
    const respawnedB1 = engine.getPlayerState('b1')!;
    expect(respawnedB1.isAlive).toBe(true);
    expect(respawnedB1.hp).toBe(100);
    expect(respawnedB1.weaponId).toBe('rifle');
    expect(respawnedB1.ammo).toBe(WEAPONS.rifle.magazineSize);
    expect(respawnedB1.spawnProtected).toBe(true);
  });

  it('200 ms pozisyon geçmişi tamponu ile gecikme telafili (lag-compensated) hitscan isabet kaydeder', () => {
    let now = 10_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Atici', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Kosan', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 2.2, now);

    // b1 şu an x = 0'da. Bu anı kaydet (clientTimeMs)
    const pastTimeMs = now;

    // 150 ms boyunca b1 hızla +X yönüne koşsun (sprint 7.8 m/s -> ~1.17m kayar, artık x=0 nişangahında değil!)
    for (let i = 1; i <= 9; i += 1) {
      engine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1, // yaw=0 iken +X
        sprint: true,
        crouch: false,
        jump: false,
        yaw: 0,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    expect(engine.getPlayerState('b1')!.x).toBeGreaterThan(0.9);

    // Gecikme telafisi olmadan (clientTimeMs = now) x=0'a atış ıskalar
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);

    // 150 ms geri sararak (clientTimeMs = pastTimeMs) x=0'a atış isabet eder!
    now += 150;
    engine.step(SERVER_TICK_DT, now);
    // pastTimeMs artık ~300 ms eskide olduğundan max 200 ms sınırını da doğrulayalım:
    // Yeni bir 120 ms hareket penceresiyle tam 120 ms rewind testi yapalım
    const b1StartX = engine.getPlayerState('b1')!.x;
    const rewindTargetMs = now;
    const aimYawAtB1 = Math.atan2(-b1StartX, -10);

    for (let i = 10; i <= 17; i += 1) {
      engine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1,
        sprint: true,
        crouch: false,
        jump: false,
        yaw: 0,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }

    // b1 artık b1StartX'ten >0.9m uzakta, ama 120ms önceki konumuna (rewindTargetMs) ateş edince vurulur
    expect(engine.getPlayerState('b1')!.x - b1StartX).toBeGreaterThan(0.9);
    engine.handleShoot(
      'r1',
      { seq: 2, clientTimeMs: rewindTargetMs, yaw: aimYawAtB1, pitch: 0 },
      now
    );
    expect(engine.getPlayerState('b1')!.hp).toBe(76);
  });
});

describe('Maç Bitiş Koşulları (10/25 Öldürme, 3/5 Dakika ve Son Vuruş Uzatması)', () => {
  function runKillLimitMatch(endCondition: 'kills_10' | 'kills_25', expectedKills: number): void {
    let now = 1_000;
    let ended: MatchEndedEvent | null = null;

    const engine = new MatchEngine({
      format: '1v1',
      endCondition,
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onMatchEnded: (ev) => {
          ended = ev;
        },
      },
    });

    engine.deploy('r1');
    engine.deploy('b1');

    for (let k = 1; k <= expectedKills; k += 1) {
      // Doğuş korumasının (2 sn) bitmesini bekle
      now = stepSeconds(engine, 2.2, now);
      // Şarjör doluyorsa bitmesini bekle
      if (engine.getPlayerState('r1')!.isReloading) {
        now = stepSeconds(engine, 1.7, now);
      }
      const shotOk = engine.handleShoot(
        'r1',
        { seq: k, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 },
        now
      );
      expect(shotOk).toBe(true);

      if (k < expectedKills) {
        expect(engine.isFinished()).toBe(false);
        // 5 sn respawn süresi
        now = stepSeconds(engine, 5.1, now);
      }
    }

    expect(engine.isFinished()).toBe(true);
    expect(ended).not.toBeNull();
    expect(ended!.winnerTeam).toBe('red');
    expect(ended!.isOvertimeWin).toBe(false);
    expect(ended!.scoreRed).toBe(expectedKills);
  }

  it('kills_10 hedefinde 10. öldürmede maç biter', () => {
    runKillLimitMatch('kills_10', 10);
  });

  it('kills_25 hedefinde 25. öldürmede maç biter', () => {
    runKillLimitMatch('kills_25', 25);
  });

  it('time_180 (3 dk) eşitlikte Son Vuruş uzatmasına geçer ve ilk öldürmede maçı bitirir', () => {
    let now = 1_000;
    let overtimeEvent: MatchOvertimeEvent | null = null;
    let ended: MatchEndedEvent | null = null;

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'time_180',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'shotgun' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onOvertime: (ev) => {
          overtimeEvent = ev;
        },
        onMatchEnded: (ev) => {
          ended = ev;
        },
      },
    });

    engine.deploy('r1');
    engine.deploy('b1');

    // 180 saniye boyunca 0-0 eşitlik
    for (let sec = 0; sec < 180; sec += 1) {
      now += 1000;
      engine.step(1.0, now);
    }

    expect(engine.getStatus()).toBe('overtime');
    expect(overtimeEvent).toEqual({ message: 'SON VURUŞ' });
    expect(ended).toBeNull();

    // Uzatmada Mavi ilk öldürmeyi alır -> maç anında biter!
    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now);
    expect(engine.getStatus()).toBe('finished');
    expect(ended).not.toBeNull();
    expect(ended!.winnerTeam).toBe('blue');
    expect(ended!.isOvertimeWin).toBe(true);
    expect(ended!.scoreBlue).toBe(1);
    expect(ended!.scoreRed).toBe(0);
  });

  it('time_300 (5 dk) önde olan takım varsa uzatmasız biter', () => {
    let now = 1_000;
    let ended: MatchEndedEvent | null = null;

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'time_300',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onMatchEnded: (ev) => {
          ended = ev;
        },
      },
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 2.2, now);

    // Kırmızı 1-0 öne geçer
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);
    expect(engine.getScores().red).toBe(1);

    // Kalan süreyi tüket (300 sn)
    for (let sec = 0; sec < 300; sec += 1) {
      if (engine.isFinished()) break;
      now += 1000;
      engine.step(1.0, now);
    }

    expect(engine.isFinished()).toBe(true);
    expect(ended!.winnerTeam).toBe('red');
    expect(ended!.isOvertimeWin).toBe(false);
    expect(ended!.scoreRed).toBe(1);
  });
});
