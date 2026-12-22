import { describe, expect, it } from 'vitest';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  WEAPONS,
  calculateWeaponDamage,
  type MapCollider,
  type MatchDamageTakenEvent,
  type MatchEndedEvent,
  type MatchHitConfirmEvent,
  type MatchKillFeedEvent,
  type MatchOvertimeEvent,
  type MatchShotEvent,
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
    { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
    { id: 'b1', team: 'blue', x: 0, y: 0, z: distanceMeters, yaw: 0 },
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

describe('v0.2 Global Silah Adlandırması, -%20 Hasar Dengelemesi, Sonlu Yedek Mermi ve Hız', () => {
  it('3 silahın yeni adları, -%20 hasarları, yedek mermileri ve havada dağılım çarpanları şartnameyle birebirdir', () => {
    // Pompalı Tüfek — Beretta Superpoze: 8x11 (maks 88), 6/24, airSpread 1.45, falloff 7m..18m -> min 0.30 (3)
    expect(WEAPONS.shotgun.typeLabel).toBe('Pompalı Tüfek');
    expect(WEAPONS.shotgun.name).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.shortName).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(24);
    expect(WEAPONS.shotgun.airSpreadMultiplier).toBe(1.45);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 5)).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 7)).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 18)).toBe(3);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 30)).toBe(3);

    // Tam Otomatik Tüfek — Sarsılmaz MPT-76: 19, 30/90, airSpread 4.5, falloff 30m..55m -> min 0.85 (16)
    expect(WEAPONS.rifle.typeLabel).toBe('Tam Otomatik Tüfek');
    expect(WEAPONS.rifle.name).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.shortName).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.magazineSize).toBe(30);
    expect(WEAPONS.rifle.reserveAmmo).toBe(90);
    expect(WEAPONS.rifle.airSpreadMultiplier).toBe(4.5);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10)).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 30)).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55)).toBe(16);

    // Hafif Makineli Tüfek — M11 UZI: 12, 32/128, +%10 hız, airSpread 2.8, falloff 16m..34m -> min 0.75 (9)
    expect(WEAPONS.smg.typeLabel).toBe('Hafif Makineli Tüfek');
    expect(WEAPONS.smg.name).toBe('M11 UZI');
    expect(WEAPONS.smg.shortName).toBe('M11 UZI');
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(128);
    expect(WEAPONS.smg.moveSpeedMultiplier).toBe(1.1);
    expect(WEAPONS.smg.airSpreadMultiplier).toBe(2.8);
    expect(calculateWeaponDamage(WEAPONS.smg, 10)).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 34)).toBe(9);
  });

  it('Beretta Superpoze yakın mesafede 8x11=88 hasar vurur (2 atışta öldürür), 22m mesafede hasarı düşer', () => {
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
    now = stepSeconds(closeEngine, 2.2, now);

    // 1. atış: 8 x 11 = 88 hasar -> 12 HP kalır
    expect(
      closeEngine.handleShoot(
        'r1',
        { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 },
        now
      )
    ).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.hp).toBe(12);

    // 2. atış (~750ms sonra) -> öldürür
    now += 750;
    closeEngine.step(SERVER_TICK_DT, now);
    expect(
      closeEngine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 },
        now
      )
    ).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(closeEngine.getScores().red).toBe(1);

    // 22m uzak mesafede tek atış düşük hasar verir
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
    expect(farVictim.hp).toBeGreaterThan(75);
  });

  it('sonlu yedek mermi: kısmi doldurma, reserve=0 iken reload engeli, 0/0 ateş reddi ve doğuşta tam yenileme', () => {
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
    now = stepSeconds(engine, 2.2, now);

    // Başlangıç: Beretta Superpoze 6/24
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(24);

    // 1. atış (ammo 6 -> 5), 100ms sonra hız limiti reddi
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(5);
    expect(
      engine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: now + 100, yaw: 0, pitch: 0 },
        now + 100
      )
    ).toBe(false);

    // 1 atış daha (ammo 5 -> 4), ardından manuel reload -> yalnızca eksik 2 mermi aktarılır (6/22)
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(4);

    expect(engine.handleReload('r1').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 1.0, now);
    expect(
      engine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(false);

    now = stepSeconds(engine, 0.7, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(22);

    // 3 tam şarjör (18 mermi) harca -> reserve: 22 -> 16 -> 10 -> 4
    let seq = 10;
    for (let mag = 0; mag < 3; mag += 1) {
      for (let s = 0; s < 6; s += 1) {
        now += 750;
        engine.step(SERVER_TICK_DT, now);
        expect(
          engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
        ).toBe(true);
      }
      expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
      now = stepSeconds(engine, 1.7, now);
    }
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(4);

    // 6 mermiyi daha harca -> reserve sadece 4 olduğu için kısmi dolar: ammo 4, reserve 0!
    for (let s = 0; s < 6; s += 1) {
      now += 750;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 1.7, now);
    expect(engine.getPlayerState('r1')!.ammo).toBe(4);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(0);

    // reserveAmmo === 0 iken manuel reload başlatılmaz
    const blockedReload = engine.handleReload('r1');
    expect(blockedReload.ok).toBe(false);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);

    // Kalan 4 mermi ateşlenebilir; son mermiden sonra 0/0 olur ve otomatik reload başlamaz!
    for (let s = 0; s < 4; s += 1) {
      now += 750;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    const emptyState = engine.getPlayerState('r1')!;
    expect(emptyState.ammo).toBe(0);
    expect(emptyState.reserveAmmo).toBe(0);
    expect(emptyState.isReloading).toBe(false);

    // 0/0 iken ateş ve reload reddedilir
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(false);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.handleReload('r1').ok).toBe(false);

    // b1, r1'i öldürsün -> 5 sn sonra yeniden doğuşta 6/24 tam yenilenir!
    for (let i = 1; i <= 6; i += 1) {
      now += 150;
      engine.step(SERVER_TICK_DT, now);
      engine.handleShoot('b1', { seq: i, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    }
    expect(engine.getPlayerState('r1')!.isAlive).toBe(false);
    now = stepSeconds(engine, 5.1, now);
    const respawned = engine.getPlayerState('r1')!;
    expect(respawned.isAlive).toBe(true);
    expect(respawned.ammo).toBe(WEAPONS.shotgun.magazineSize);
    expect(respawned.reserveAmmo).toBe(WEAPONS.shotgun.reserveAmmo);
  });

  it('M11 UZI +%10 hareket hızı bonusu uygular', () => {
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

  it('MatchEngine içinde 60 Hz sunucu otoriteli stamina ve havada atış dağılımı uygulanır', () => {
    let now = 1_000;
    const shots: MatchShotEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Runner', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Target', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(30),
      nowMs: now,
      rng: () => 1, // maksimum yayılım kenarı
      hooks: {
        onShot: (ev) => shots.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');

    // 1. Yerde ateş: sapma 0.006 rad
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    const groundHit = shots[shots.length - 1];
    const groundDeflection = Math.abs(groundHit.hits[0].endPoint.x - groundHit.origin.x);

    // 2. Zıpla -> havadayken (isGrounded === false) ateş: sapma >= 0.032 rad (5x+ daha geniş!)
    engine.enqueueInput('r1', {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 0,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isGrounded).toBe(false);

    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    const airHit = shots[shots.length - 1];
    const airDeflection = Math.abs(airHit.hits[0].endPoint.x - airHit.origin.x);
    expect(airDeflection).toBeGreaterThan(groundDeflection * 4.5);

    // 3. Yere in, 4.1 sn koş -> stamina 0 ve sprintExhausted = true olur; ardından boşta durunca yenilenir
    now = stepSeconds(engine, 1.0, now);
    let seq = 10;
    for (let i = 0; i < 250; i += 1) {
      engine.enqueueInput('r1', {
        seq: ++seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        crouch: false,
        jump: false,
        yaw: Math.PI,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    expect(engine.getPlayerState('r1')!.sprintExhausted).toBe(true);
    expect(engine.getPlayerState('r1')!.stamina).toBeLessThan(25);

    // Boşta 3 sn bekle (idle stepPlayerPhysics) -> stamina yenilenir ve yorgunluk biter
    now = stepSeconds(engine, 3.0, now);
    expect(engine.getPlayerState('r1')!.sprintExhausted).toBe(false);
    expect(engine.getPlayerState('r1')!.stamina).toBeGreaterThan(40);
  });

  it('4v4 maçta 8 oyuncu 8 benzersiz doğuş noktasına çakışmasız yerleşir', () => {
    const players = [
      { id: 'r1', nickname: 'Red1', team: 'red' as const, weaponId: 'rifle' as const },
      { id: 'r2', nickname: 'Red2', team: 'red' as const, weaponId: 'shotgun' as const },
      { id: 'r3', nickname: 'Red3', team: 'red' as const, weaponId: 'smg' as const },
      { id: 'r4', nickname: 'Red4', team: 'red' as const, weaponId: 'rifle' as const },
      { id: 'b1', nickname: 'Blue1', team: 'blue' as const, weaponId: 'rifle' as const },
      { id: 'b2', nickname: 'Blue2', team: 'blue' as const, weaponId: 'shotgun' as const },
      { id: 'b3', nickname: 'Blue3', team: 'blue' as const, weaponId: 'smg' as const },
      { id: 'b4', nickname: 'Blue4', team: 'blue' as const, weaponId: 'rifle' as const },
    ];
    const engine = new MatchEngine({
      format: '4v4',
      endCondition: 'kills_25',
      players,
      spawnPoints: SPAWN_POINTS,
      nowMs: 1_000,
    });

    for (const p of players) {
      expect(engine.deploy(p.id).ok).toBe(true);
    }

    const snap = engine.getSnapshot();
    expect(snap.players).toHaveLength(8);
    const coords = new Set(snap.players.map((p) => `${p.x},${p.z}`));
    expect(coords.size).toBe(8);
    for (const net of snap.players) {
      expect(net.isAlive).toBe(true);
      expect(net.stamina).toBe(PLAYER_PHYSICS.maxStamina);
      expect(net.sprintExhausted).toBe(false);
      expect(net.reserveAmmo).toBe(WEAPONS[net.weaponId].reserveAmmo);
    }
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
        { id: 'r2', team: 'red', x: 0, y: 0, z: 4, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 10, yaw: 0 },
      ],
      nowMs: now,
      rng: () => 0,
      hooks: {
        onHitConfirm: (_shooter, ev) => hitConfirms.push(ev),
      },
    });

    engine.deploy('r1');
    engine.deploy('r2');
    engine.deploy('b1');
    now = stepSeconds(engine, 2.2, now);

    // Kafa hizasına (pitch ~ +0.01) ateş et -> standart 19 hasar (headshot bonusu yok)
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0.01 }, now);

    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.hp).toBe(81);
    expect(hitConfirms[0]?.damage).toBe(19);

    // Ayak hizasına (pitch ~ -0.13) ateş et -> yine tam 19 hasar
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(62);

    // 10 saniye bekle -> can yenileme YOK, HP 62 kalır
    now = stepSeconds(engine, 10, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(62);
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

    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('r1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);

    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('r1')!.hp).toBe(81);

    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(81);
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

    expect(engine.getPlayerState('b1')!.awaitingDeploy).toBe(true);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);

    const beforeDeploy = engine.selectWeapon('b1', 'smg');
    expect(beforeDeploy.ok).toBe(true);
    expect(engine.getPlayerState('b1')!.weaponId).toBe('smg');
    expect(engine.getPlayerState('b1')!.reserveAmmo).toBe(WEAPONS.smg.reserveAmmo);

    expect(engine.deploy('r1').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isAlive).toBe(true);

    const aliveSwitch = engine.selectWeapon('r1', 'rifle');
    expect(aliveSwitch.ok).toBe(false);
    if (!aliveSwitch.ok) {
      expect(aliveSwitch.error.code).toBe('CANNOT_CHANGE_WEAPON_ALIVE');
    }

    now = stepSeconds(engine, 5.1, now);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('b1')!.weaponId).toBe('smg');

    now = stepSeconds(engine, 2.2, now);
    // 2 pompalı atışı (88 + 88) b1'i öldürür
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);

    const deadB1 = engine.getPlayerState('b1')!;
    expect(deadB1.isAlive).toBe(false);
    expect(deadB1.respawnRemainingMs).toBe(PLAYER_PHYSICS.respawnSeconds * 1000);
    expect(deadB1.lastDeath?.killerName).toBe('Kirmizi');
    expect(deadB1.lastDeath?.weaponId).toBe('shotgun');
    expect(killFeed).toHaveLength(1);
    expect(damages[damages.length - 1]?.isFatal).toBe(true);

    expect(engine.deploy('b1').ok).toBe(false);
    expect(engine.selectWeapon('b1', 'rifle').ok).toBe(true);

    now = stepSeconds(engine, 5.1, now);
    const respawnedB1 = engine.getPlayerState('b1')!;
    expect(respawnedB1.isAlive).toBe(true);
    expect(respawnedB1.hp).toBe(100);
    expect(respawnedB1.weaponId).toBe('rifle');
    expect(respawnedB1.ammo).toBe(WEAPONS.rifle.magazineSize);
    expect(respawnedB1.reserveAmmo).toBe(WEAPONS.rifle.reserveAmmo);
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

    for (let i = 1; i <= 9; i += 1) {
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

    expect(engine.getPlayerState('b1')!.x).toBeGreaterThan(0.9);
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);

    now += 150;
    engine.step(SERVER_TICK_DT, now);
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

    expect(engine.getPlayerState('b1')!.x - b1StartX).toBeGreaterThan(0.9);
    engine.handleShoot(
      'r1',
      { seq: 2, clientTimeMs: rewindTargetMs, yaw: aimYawAtB1, pitch: 0 },
      now
    );
    expect(engine.getPlayerState('b1')!.hp).toBe(81);
  });
});

describe('Maç Bitiş Koşulları (10/25 Öldürme, 3/5 Dakika ve Son Vuruş Uzatması)', () => {
  function runKillLimitMatch(
    endCondition: 'kills_10' | 'kills_25',
    expectedKills: number
  ): void {
    let now = 1_000;
    let ended: MatchEndedEvent | null = null;

    // 2v2: 2 Kırmızı oyuncunun toplam 60 pompalı fişeği (2 x 30) 25 öldürmeyi rahatça karşılar
    const engine = new MatchEngine({
      format: '2v2',
      endCondition,
      players: [
        { id: 'r1', nickname: 'Kirmizi1', team: 'red', weaponId: 'shotgun' },
        { id: 'r2', nickname: 'Kirmizi2', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi1', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'r2', team: 'red', x: 0.2, y: 0, z: 0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 4, yaw: 0 },
      ],
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onMatchEnded: (ev) => {
          ended = ev;
        },
      },
    });

    engine.deploy('r1');
    engine.deploy('r2');
    engine.deploy('b1');

    let seq = 0;
    for (let k = 1; k <= expectedKills; k += 1) {
      now = stepSeconds(engine, 2.2, now);
      const shooterId = k <= 14 ? 'r1' : 'r2';
      const shooterYaw = Math.PI;

      // 2 atışta öldür (88 + 88)
      for (let shot = 0; shot < 2; shot += 1) {
        if (engine.getPlayerState(shooterId)!.isReloading) {
          now = stepSeconds(engine, 1.7, now);
        }
        now += 750;
        engine.step(SERVER_TICK_DT, now);
        const shotOk = engine.handleShoot(
          shooterId,
          { seq: ++seq, clientTimeMs: now, yaw: shooterYaw, pitch: -0.12 },
          now
        );
        expect(shotOk).toBe(true);
      }

      if (k < expectedKills) {
        expect(engine.isFinished()).toBe(false);
        now = stepSeconds(engine, 5.1, now);
      }
    }

    expect(engine.isFinished()).toBe(true);
    expect(ended).not.toBeNull();
    expect(ended!.winnerTeam).toBe('red');
    expect(ended!.isOvertimeWin).toBe(false);
    expect(ended!.scoreRed).toBe(expectedKills);
    expect(ended!.afkHostTimeoutSeconds).toBe(AFK_HOST_TIMEOUT_SECONDS);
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

    for (let sec = 0; sec < 180; sec += 1) {
      now += 1000;
      engine.step(1.0, now);
    }

    expect(engine.getStatus()).toBe('overtime');
    expect(overtimeEvent).toEqual({ message: 'SON VURUŞ' });
    expect(ended).toBeNull();

    // Uzatmada Mavi 2 atışla ilk öldürmeyi alır -> maç anında biter!
    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now);
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('b1', { seq: 2, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now);

    expect(engine.getStatus()).toBe('finished');
    expect(ended).not.toBeNull();
    expect(ended!.winnerTeam).toBe('blue');
    expect(ended!.isOvertimeWin).toBe(true);
    expect(ended!.scoreBlue).toBe(1);
    expect(ended!.scoreRed).toBe(0);
    expect(ended!.afkHostTimeoutSeconds).toBe(AFK_HOST_TIMEOUT_SECONDS);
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

    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 }, now);
    expect(engine.getScores().red).toBe(1);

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
