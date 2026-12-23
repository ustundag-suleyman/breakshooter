import { describe, expect, it } from 'vitest';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  GRENADE_CONFIG,
  KNIFE_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  WEAPONS,
  calculateWeaponDamage,
  type MapCollider,
  type MatchDamageTakenEvent,
  type MatchEndedEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHitConfirmEvent,
  type MatchKillFeedEvent,
  type MatchMeleeEvent,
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

describe('v0.6 Silah Dengesi (Bölgesel Hasar, UZI 11.4/sn), 4 Fişek Superpoze, 96 Yedek UZI, Sonlu Yedek Mermi ve Hız', () => {
  it('3 ana silahın v0.6 adları, bölgesel hasarları, UZI 11.4/sn atış hızı, şarjör ve yedek mermileri şartnameyle birebirdir', () => {
    // Pompalı Tüfek — Beretta Superpoze: 8x10 (maks 80), 4/24, airSpread 1.45, falloff 7m..18m -> min 0.30 (3), zoneDamage yok
    expect(WEAPONS.shotgun.typeLabel).toBe('Pompalı Tüfek');
    expect(WEAPONS.shotgun.name).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.shortName).toBe('Beretta Superpoze');
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.fireRatePerSec).toBe(1.4);
    expect(WEAPONS.shotgun.magazineSize).toBe(4);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(24);
    expect(WEAPONS.shotgun.airSpreadMultiplier).toBe(1.45);
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();
    expect(calculateWeaponDamage(WEAPONS.shotgun, 5)).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 7, 'head')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 18, 'head')).toBe(3);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 30)).toBe(3);

    // Tam Otomatik Tüfek — Sarsılmaz MPT-76: kafa 18 / üst 13 / alt 10, 9.5/sn, 30/90, falloff 30m..55m -> min 0.85
    expect(WEAPONS.rifle.typeLabel).toBe('Tam Otomatik Tüfek');
    expect(WEAPONS.rifle.name).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.shortName).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.damagePerPellet).toBe(13);
    expect(WEAPONS.rifle.fireRatePerSec).toBe(9.5);
    expect(WEAPONS.rifle.zoneDamage).toEqual({ head: 18, upper: 13, lower: 10 });
    expect(WEAPONS.rifle.magazineSize).toBe(30);
    expect(WEAPONS.rifle.reserveAmmo).toBe(90);
    expect(WEAPONS.rifle.airSpreadMultiplier).toBe(4.5);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'head')).toBe(18);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'upper')).toBe(13);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'lower')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.rifle, 30)).toBe(13);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55, 'upper')).toBe(11);

    // Hafif Makineli Tüfek — M11 UZI: kafa 15 / üst 10 / alt 8, 11.4/sn (+%20), 32/96, +%10 hız, falloff 16m..34m -> min 0.75
    expect(WEAPONS.smg.typeLabel).toBe('Hafif Makineli Tüfek');
    expect(WEAPONS.smg.name).toBe('M11 UZI');
    expect(WEAPONS.smg.shortName).toBe('M11 UZI');
    expect(WEAPONS.smg.damagePerPellet).toBe(10);
    expect(WEAPONS.smg.fireRatePerSec).toBe(11.4);
    expect(WEAPONS.smg.zoneDamage).toEqual({ head: 15, upper: 10, lower: 8 });
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(96);
    expect(WEAPONS.smg.moveSpeedMultiplier).toBe(1.1);
    expect(WEAPONS.smg.airSpreadMultiplier).toBe(2.8);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'head')).toBe(15);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'upper')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'lower')).toBe(8);
    expect(calculateWeaponDamage(WEAPONS.smg, 34, 'upper')).toBe(8);
  });

  it('Beretta Superpoze yakın mesafede 8x10=80 hasar vurur (2 atışta öldürür), 22m mesafede hasarı düşer', () => {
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
    now = stepSeconds(closeEngine, 3.2, now);

    // 1. atış: 8 x 10 = 80 hasar -> 20 HP kalır
    expect(
      closeEngine.handleShoot(
        'r1',
        { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.12 },
        now
      )
    ).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(closeEngine.getPlayerState('b1')!.hp).toBe(20);

    // 2. atış (~750ms sonra) -> öldürür ve damageDealt yalnızca gerçek can hasarı 100 olur (160 değil!)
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
    expect(closeEngine.getPlayerState('r1')!.damageDealt).toBe(100);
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
    farNow = stepSeconds(farEngine, 3.2, farNow);

    farEngine.handleShoot(
      'r1',
      { seq: 1, clientTimeMs: farNow, yaw: Math.PI, pitch: 0 },
      farNow
    );
    const farVictim = farEngine.getPlayerState('b1')!;
    expect(farVictim.isAlive).toBe(true);
    expect(farVictim.hp).toBeGreaterThan(75);
  });

  it('sonlu yedek mermi (Beretta 4/24): kısmi doldurma, reserve=0 iken reload engeli, 0/0 ateş reddi ve doğuşta tam yenileme', () => {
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
    now = stepSeconds(engine, 3.2, now);

    // Başlangıç: Beretta Superpoze 4/24
    expect(engine.getPlayerState('r1')!.ammo).toBe(4);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(24);

    // 1. atış (ammo 4 -> 3), 100ms sonra hız limiti reddi
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(3);
    expect(
      engine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: now + 100, yaw: 0, pitch: 0 },
        now + 100
      )
    ).toBe(false);

    // 1 atış daha (ammo 3 -> 2), ardından manuel reload -> yalnızca eksik 2 mermi aktarılır (4/22)
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(2);

    expect(engine.handleReload('r1').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 1.0, now);
    expect(
      engine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(false);

    now = stepSeconds(engine, 0.7, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.ammo).toBe(4);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(22);

    // 5 tam şarjör (20 mermi) harca -> reserve: 22 -> 18 -> 14 -> 10 -> 6 -> 2
    let seq = 10;
    for (let mag = 0; mag < 5; mag += 1) {
      for (let s = 0; s < 4; s += 1) {
        now += 750;
        engine.step(SERVER_TICK_DT, now);
        expect(
          engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
        ).toBe(true);
      }
      expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
      now = stepSeconds(engine, 1.7, now);
    }
    expect(engine.getPlayerState('r1')!.ammo).toBe(4);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(2);

    // 4 mermiyi daha harca -> reserve sadece 2 olduğu için kısmi dolar: ammo 2, reserve 0!
    for (let s = 0; s < 4; s += 1) {
      now += 750;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 1.7, now);
    expect(engine.getPlayerState('r1')!.ammo).toBe(2);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(0);

    // reserveAmmo === 0 iken manuel reload başlatılmaz
    const blockedReload = engine.handleReload('r1');
    expect(blockedReload.ok).toBe(false);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);

    // Kalan 2 mermi ateşlenebilir; son mermiden sonra 0/0 olur ve otomatik reload başlamaz!
    for (let s = 0; s < 2; s += 1) {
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

    // b1 (kafa 18 hasar x 6 = 108) r1'i öldürsün -> 5 sn sonra yeniden doğuşta 4/24 tam yenilenir!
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

  it('MatchEngine içinde 60 Hz havada atış dağılımı ve sabit stamina (sprint kapalı, Shift yavaş yürüme %70) uygulanır', () => {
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

    // 3. Yere in, sprint: true ile 60 tick yürü -> hız 5.5 m/s tavanında, stamina 100 ve sprintExhausted false kalır
    now = stepSeconds(engine, 1.0, now);
    let seq = 10;
    for (let i = 0; i < 60; i += 1) {
      engine.enqueueInput('r1', {
        seq: ++seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        walk: false,
        crouch: false,
        jump: false,
        yaw: Math.PI,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    expect(engine.getPlayerState('r1')!.sprintExhausted).toBe(false);
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);

    // 4. walk: true (Shift yavaş yürüme) -> 3.85 m/s, stamina yine 100
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      walk: true,
      crouch: false,
      jump: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.slowWalkSpeed, 2);
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);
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

describe('Kurallar: Dost Ateşi, Doğuş Koruması, Silah Kısıtı, Bölgesel Hasar, Can Yenileme Yok', () => {
  it('dost ateşi kapalıdır, v0.6 bölgesel hasar (kafa/üst/alt) uygulanır ve can yenilenmez', () => {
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
    now = stepSeconds(engine, 3.2, now);

    // Kafa hizasına (pitch ~ +0.01 -> y ~ 1.72m) ateş et -> MPT-76 kafa hasarı 18, dost r2 etkilenmez
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0.01 }, now);

    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.hp).toBe(82);
    expect(hitConfirms[0]).toMatchObject({
      damage: 18,
      source: 'rifle',
      hitZone: 'head',
      isHeadshot: true,
    });

    // Üst gövde hizasına (pitch ~ -0.05 -> y ~ 1.14m) ateş et -> MPT-76 üst gövde hasarı 13
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(69);
    expect(hitConfirms[1]).toMatchObject({
      damage: 13,
      source: 'rifle',
      hitZone: 'upper',
      isHeadshot: false,
    });

    // Alt gövde hizasına (pitch ~ -0.13 -> y ~ 0.36m) ateş et -> MPT-76 alt gövde hasarı 10
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(59);
    expect(hitConfirms[2]).toMatchObject({
      damage: 10,
      source: 'rifle',
      hitZone: 'lower',
      isHeadshot: false,
    });

    // 10 saniye bekle -> can yenileme YOK, HP 59 kalır
    now = stepSeconds(engine, 10, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(59);
  });

  it('3.0 sn (3000 ms) doğuş koruması 2.5 sn anında hala hasarı engeller, 3.0 sn sonunda biter ve ilk ateş anında hemen iptal olur', () => {
    expect(PLAYER_PHYSICS.spawnProtectionSeconds).toBe(3.0);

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
    expect(engine.getPlayerState('r1')!.spawnProtectionRemainingMs).toBe(3000);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);
    expect(engine.getPlayerState('b1')!.spawnProtectionRemainingMs).toBe(3000);

    // r1 ateş edince kendi koruması anında biter, b1 korumalı olduğu için 0 hasar alır
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('r1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);

    // 2.5 sn sonra b1'in 3.0 sn koruması HALA aktif (500 ms kaldı), hasar almaz!
    now = stepSeconds(engine, 2.5, now);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(true);
    expect(engine.getPlayerState('b1')!.spawnProtectionRemainingMs).toBeGreaterThan(400);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);

    // 0.55 sn daha (toplam 3.05 sn) -> b1'in koruması doğal olarak biter ve artık hasar alır!
    now = stepSeconds(engine, 0.55, now);
    expect(engine.getPlayerState('b1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('b1')!.spawnProtectionRemainingMs).toBe(0);
    engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(82);

    // b1 karşı ateş edince r1 de hasar alır
    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    expect(engine.getPlayerState('r1')!.hp).toBe(82);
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

    now = stepSeconds(engine, 3.2, now);
    // 2 pompalı atışı (80 + 80) b1'i öldürür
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
    now = stepSeconds(engine, 3.2, now);

    for (let i = 1; i <= 10; i += 1) {
      engine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1,
        sprint: false,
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

    for (let i = 11; i <= 20; i += 1) {
      engine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1,
        sprint: false,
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
    expect(engine.getPlayerState('b1')!.hp).toBe(82);
  });
});

describe('Maç Bitiş Koşulları (10/25 Öldürme, 3/5 Dakika ve Son Vuruş Uzatması)', () => {
  function runKillLimitMatch(
    endCondition: 'kills_10' | 'kills_25',
    expectedKills: number
  ): void {
    let now = 1_000;
    let ended: MatchEndedEvent | null = null;

    // 2v2: 2 Kırmızı oyuncunun toplam 56 pompalı fişeği (2 x 28) 25 öldürmeyi rahatça karşılar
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
      now = stepSeconds(engine, 3.2, now);
      const shooterId = k <= 13 ? 'r1' : 'r2';
      const shooterYaw = Math.PI;

      // 2 atışta öldür (80 + 80)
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
    now = stepSeconds(engine, 3.2, now);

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
    expect(ended!.mvp?.playerId).toBe('r1');
    expect(ended!.mvp?.damageDealt).toBe(100);
  });
});

describe('v0.3 Ekipman Slotları, Taktik Bıçak, El Bombası ve Genel Sıralama / MVP', () => {
  it('slot değişimi aktif reloadı iptal eder, primary dışında ateş/reload engellenir ve 0 bombada grenade slotu reddedilir', () => {
    let now = 5_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'SlotPlayer', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Enemy', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    expect(engine.getPlayerState('r1')!.activeSlot).toBe('primary');
    expect(engine.getPlayerState('r1')!.grenades).toBe(1);

    // 1 el ateş et ve reload başlat
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.handleReload('r1', now).ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);

    // Bıçağa geç -> devam eden reload anında iptal olur, primary ateş & reload reddedilir
    const toKnife = engine.switchSlot('r1', 'knife');
    expect(toKnife.ok).toBe(true);
    expect(engine.getPlayerState('r1')!.activeSlot).toBe('knife');
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.reloadRemainingMs).toBe(0);

    now += 800;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(false);
    expect(engine.handleReload('r1', now).ok).toBe(false);

    // Geçersiz slot adı reddedilir
    const invalidSlot = engine.switchSlot('r1', 'rocket' as never);
    expect(invalidSlot.ok).toBe(false);
    if (!invalidSlot.ok) expect(invalidSlot.error.code).toBe('INVALID_SLOT');

    // Bombaya geçip fırlat -> stok 0, primary'ye döner; tekrar grenade slotuna geçiş reddedilir
    expect(engine.switchSlot('r1', 'grenade').ok).toBe(true);
    expect(
      engine.handleThrowGrenade(
        'r1',
        { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: 0 },
        now
      )
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(0);
    expect(engine.getPlayerState('r1')!.activeSlot).toBe('primary');

    // 250 ms fırlatma kilidi boyunca ateş & reload reddedilir
    expect(
      engine.handleShoot('r1', { seq: 4, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);
    expect(engine.handleReload('r1', now + 100).ok).toBe(false);

    // 0 bombayla grenade slotuna geçilemez
    const emptyGrenadeSwitch = engine.switchSlot('r1', 'grenade');
    expect(emptyGrenadeSwitch.ok).toBe(false);
    if (!emptyGrenadeSwitch.ok) expect(emptyGrenadeSwitch.error.code).toBe('INVALID_STATE');

    // 250 ms sonra primary ateş ve reload tekrar kabul edilir
    now += GRENADE_CONFIG.throwAnimMs;
    engine.step(SERVER_TICK_DT, now);
    expect(engine.handleReload('r1', now).ok).toBe(true);
  });

  it('Taktik Bıçak: 50 hasar (2 darbe kill), 625 ms cooldown, 2.3 m menzil, 22° koni, duvar/dost/koruma engeli ve +%12 hız', () => {
    let now = 10_000;
    const melees: MatchMeleeEvent[] = [];
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const damages: MatchDamageTakenEvent[] = [];
    const killFeed: MatchKillFeedEvent[] = [];

    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Bicakci', team: 'red', weaponId: 'rifle' },
        { id: 'r2', nickname: 'Dost', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Rakip', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'r2', team: 'red', x: 0, y: 0, z: 1.0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 2.0, yaw: 0 },
      ],
      nowMs: now,
      hooks: {
        onMelee: (ev) => melees.push(ev),
        onHitConfirm: (_id, ev) => hitConfirms.push(ev),
        onDamageTaken: (_id, ev) => damages.push(ev),
        onKillFeed: (ev) => killFeed.push(ev),
      },
    });

    engine.deploy('r1');
    engine.deploy('r2');
    engine.deploy('b1');

    // Primary slotta melee reddedilir
    expect(
      engine.handleMelee('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(false);

    expect(engine.switchSlot('r1', 'knife').ok).toBe(true);

    // b1 spawnProtected iken bıçak vuramaz; saldıran r1'in kendi spawn koruması biter
    expect(
      engine.handleMelee('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.spawnProtected).toBe(false);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);
    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(melees[0].hitPlayerId).toBeUndefined();

    // 625 ms cooldown testi: 624 ms sonra reddedilir
    expect(
      engine.handleMelee(
        'r1',
        { seq: 3, clientTimeMs: now + 624, yaw: Math.PI, pitch: 0 },
        now + 624
      )
    ).toBe(false);

    // Spawn koruması bitsin (> 3.0 sn)
    now = stepSeconds(engine, 3.2, now);

    // 30° yan tarafa savur -> 22° koni dışında kalır, ıskalar
    expect(
      engine.handleMelee(
        'r1',
        { seq: 4, clientTimeMs: now, yaw: Math.PI + (30 * Math.PI) / 180, pitch: 0 },
        now
      )
    ).toBe(true);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);

    // 625 ms sonra 18° sapmayla (22° koni içinde) savur -> 50 hasar! Dost r2 hasar almaz!
    now += KNIFE_CONFIG.cooldownMs;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleMelee(
        'r1',
        { seq: 5, clientTimeMs: now, yaw: Math.PI + (18 * Math.PI) / 180, pitch: 0 },
        now
      )
    ).toBe(true);
    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.hp).toBe(50);
    expect(engine.getPlayerState('r1')!.damageDealt).toBe(50);
    expect(hitConfirms[0]).toMatchObject({ targetId: 'b1', damage: 50, isKill: false, source: 'knife' });
    expect(damages[0]).toMatchObject({ weaponId: 'knife', damage: 50, newHp: 50, isFatal: false });

    // 625 ms sonra 2. darbe -> öldürür (50 + 50 = 100)
    now += KNIFE_CONFIG.cooldownMs;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleMelee('r1', { seq: 6, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(engine.getPlayerState('b1')!.lastDeath?.weaponId).toBe('knife');
    expect(killFeed[0]?.weaponId).toBe('knife');
    expect(hitConfirms[1]).toMatchObject({ targetId: 'b1', damage: 50, isKill: true, source: 'knife' });

    // Duvar arkası engel ve 2.3 m menzil dışı testi
    let wallNow = 30_000;
    const wallColliders: readonly MapCollider[] = [
      ...OPEN_ARENA_COLLIDERS,
      {
        id: 'mid_wall',
        zone: 'atrium',
        category: 'wall',
        material: 'mall_wall_base',
        minX: -5,
        maxX: 5,
        minY: 0,
        maxY: 4,
        minZ: 0.7,
        maxZ: 1.2,
      },
    ];
    const wallEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'K', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'M', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: wallColliders,
      spawnPoints: makeFaceToFaceSpawns(1.8),
      nowMs: wallNow,
    });
    wallEngine.deploy('r1');
    wallEngine.deploy('b1');
    wallNow = stepSeconds(wallEngine, 3.2, wallNow);
    wallEngine.switchSlot('r1', 'knife');
    expect(
      wallEngine.handleMelee('r1', { seq: 1, clientTimeMs: wallNow, yaw: Math.PI, pitch: 0 }, wallNow)
    ).toBe(true);
    expect(wallEngine.getPlayerState('b1')!.hp).toBe(100);

    // Menzil dışı (2.6m > 2.3m) ıskalar
    let rangeNow = 40_000;
    const farEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'K', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'M', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(2.6),
      nowMs: rangeNow,
    });
    farEngine.deploy('r1');
    farEngine.deploy('b1');
    rangeNow = stepSeconds(farEngine, 3.2, rangeNow);
    farEngine.switchSlot('r1', 'knife');
    farEngine.handleMelee('r1', { seq: 1, clientTimeMs: rangeNow, yaw: Math.PI, pitch: 0 }, rangeNow);
    expect(farEngine.getPlayerState('b1')!.hp).toBe(100);

    // Bıçak eldeyken +%12 hız bonusu (1.12x vs rifle 1.0x)
    let speedNow = 50_000;
    const speedEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'KnifeFast', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'RifleNorm', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(20),
      nowMs: speedNow,
    });
    speedEngine.deploy('r1');
    speedEngine.deploy('b1');
    speedEngine.switchSlot('r1', 'knife');
    for (let i = 1; i <= 30; i += 1) {
      speedEngine.enqueueInput('r1', {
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
      speedEngine.enqueueInput('b1', {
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
      speedNow += Math.round(SERVER_TICK_DT * 1000);
      speedEngine.step(SERVER_TICK_DT, speedNow);
    }
    const knifeDist = Math.abs(speedEngine.getPlayerState('r1')!.z - 0);
    const rifleDist = Math.abs(speedEngine.getPlayerState('b1')!.z - 20);
    expect(knifeDist / rifleDist).toBeCloseTo(KNIFE_CONFIG.moveSpeedMultiplier, 2);

    // Lag-compensated bıçak: 130 ms önceki konumuna göre hareketli düşmanı vurur
    let lagNow = 60_000;
    const lagEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'K', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'M', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(1.8),
      nowMs: lagNow,
    });
    lagEngine.deploy('r1');
    lagEngine.deploy('b1');
    lagNow = stepSeconds(lagEngine, 3.2, lagNow);
    lagEngine.switchSlot('r1', 'knife');

    const rewindMs = lagNow;
    // b1 yana yürüyerek (167 ms <= 200 ms) 22° konisi dışına çıkar
    for (let i = 1; i <= 10; i += 1) {
      lagEngine.enqueueInput('b1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1,
        sprint: false,
        crouch: false,
        jump: false,
        yaw: 0,
        pitch: 0,
      });
      lagNow += Math.round(SERVER_TICK_DT * 1000);
      lagEngine.step(SERVER_TICK_DT, lagNow);
    }
    expect(lagEngine.getPlayerState('b1')!.x).toBeGreaterThan(0.9);
    lagEngine.handleMelee('r1', { seq: 1, clientTimeMs: rewindMs, yaw: Math.PI, pitch: 0 }, lagNow);
    expect(lagEngine.getPlayerState('b1')!.hp).toBe(50);
  });

  it('v0.6 21 m/s el bombası 60 Hz sunucuda düşmana çarpar ve gövdenin arkasına tünellemez', () => {
    let now = 7_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Atici', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 2.0, yaw: 0 },
      ],
      nowMs: now,
      rng: () => 0,
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);
    expect(engine.switchSlot('r1', 'grenade').ok).toBe(true);
    expect(
      engine.handleThrowGrenade('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);

    for (let i = 0; i < 5; i += 1) {
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const grenade = engine.getSnapshot(now).grenades[0];
    expect(grenade).toBeDefined();
    expect(grenade.z).toBeGreaterThan(1.2);
    expect(grenade.z).toBeLessThan(2.0 - PLAYER_PHYSICS.halfWidth);
  });

  it('El Bombası: yaşam başına 1 adet (yeniden doğuşta 1’e tamamlanır), 30 tam hasar, falloff, duvar LOS engeli, kendi/dost hasarsızlık ve maç bitiş temizliği', () => {
    // 1. Doğrudan düşmana atış: 30 tam hasar; kendi bombası ve dostu hasar almaz; 0 stokta sessiz ret
    let now = 10_000;
    const explosions: MatchGrenadeExplodeEvent[] = [];
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Bombaci', team: 'red', weaponId: 'rifle' },
        { id: 'r2', nickname: 'YakinDost', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'r2', team: 'red', x: 0.5, y: 0, z: 3.5, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 4.0, yaw: 0 },
      ],
      nowMs: now,
      hooks: {
        onGrenadeExplode: (ev) => explosions.push(ev),
        onHitConfirm: (_id, ev) => hitConfirms.push(ev),
      },
    });

    engine.deploy('r1');
    engine.deploy('r2');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // Kendi ayak ucuna bakıp atmadan önce doğrudan b1'e at: b1 gövdesinden sekip ayağına düşer -> <=1.5m -> 30 hasar
    expect(engine.switchSlot('r1', 'grenade').ok).toBe(true);
    expect(
      engine.handleThrowGrenade(
        'r1',
        { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 },
        now
      )
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(0);
    expect(engine.getSnapshot(now).grenades).toHaveLength(1);

    // 0 stokla tekrar fırlatma sessizce reddedilir
    expect(
      engine.handleThrowGrenade(
        'r1',
        { seq: 2, clientTimeMs: now + 300, yaw: Math.PI, pitch: 0 },
        now + 300
      )
    ).toBe(false);

    // 2.05 sn ilerle -> bomba patlar
    now = stepSeconds(engine, 2.05, now);
    expect(explosions).toHaveLength(1);
    expect(explosions[0].radius).toBe(GRENADE_CONFIG.blastRadiusMeters);
    expect(engine.getSnapshot(now).grenades).toHaveLength(0);
    expect(engine.getPlayerState('b1')!.hp).toBe(70);
    expect(engine.getPlayerState('r1')!.hp).toBe(100);
    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('r1')!.damageDealt).toBe(30);
    expect(hitConfirms[0]).toMatchObject({ targetId: 'b1', damage: 30, isKill: false, source: 'grenade' });

    // Kendi ayak ucuna atılan bomba r1'in kendisine hasar vermez; r2 bombası test:
    expect(engine.switchSlot('r2', 'grenade').ok).toBe(true);
    expect(
      engine.handleThrowGrenade(
        'r2',
        { seq: 1, clientTimeMs: now, yaw: 0, pitch: -PLAYER_PHYSICS.maxPitchRad },
        now
      )
    ).toBe(true);
    now = stepSeconds(engine, 2.05, now);
    expect(engine.getPlayerState('r2')!.hp).toBe(100);

    // 2. Duvar arkası engel ve mesafe falloff (1.5–5.0m) testi
    let wallNow = 20_000;
    const wallColliders: readonly MapCollider[] = [
      ...OPEN_ARENA_COLLIDERS,
      {
        id: 'blast_wall',
        zone: 'atrium',
        category: 'wall',
        material: 'mall_wall_base',
        minX: -6,
        maxX: 6,
        minY: 0,
        maxY: 4,
        minZ: 2.0,
        maxZ: 2.6,
      },
    ];
    const wallEngine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'K1', team: 'red', weaponId: 'rifle' },
        { id: 'b_wall', nickname: 'DuvarArkasi', team: 'blue', weaponId: 'rifle' },
        { id: 'b_mid', nickname: 'OrtaMesafe', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: wallColliders,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        // Duvarın arkasında, patlamaya ~2.5m mesafede
        { id: 'b_wall', team: 'blue', x: 0, y: 0, z: 3.3, yaw: 0 },
        // Açık alanda, patlamaya ~3.3m mesafede (1.5m < d < 5.0m -> falloff)
        { id: 'b_mid', team: 'blue', x: 3.3, y: 0, z: 0.5, yaw: 0 },
      ],
      nowMs: wallNow,
    });
    wallEngine.deploy('r1');
    wallEngine.deploy('b_wall');
    wallEngine.deploy('b_mid');
    wallNow = stepSeconds(wallEngine, 3.2, wallNow);

    // r1 bombayı tam altına/önüne atar (~z=0.5 civarına düşer, duvara değmeden önünde kalır)
    wallEngine.switchSlot('r1', 'grenade');
    wallEngine.handleThrowGrenade(
      'r1',
      { seq: 1, clientTimeMs: wallNow, yaw: Math.PI, pitch: -PLAYER_PHYSICS.maxPitchRad },
      wallNow
    );
    wallNow = stepSeconds(wallEngine, 2.05, wallNow);

    // Duvar arkasındaki b_wall 0 hasar alır; açık alandaki b_mid falloff hasarı (8..29) alır!
    expect(wallEngine.getPlayerState('b_wall')!.hp).toBe(100);
    const midHp = wallEngine.getPlayerState('b_mid')!.hp;
    expect(midHp).toBeLessThan(100);
    expect(midHp).toBeGreaterThan(70); // 30 tam hasardan az, >= 8 hasar
    expect(100 - midHp).toBeGreaterThanOrEqual(GRENADE_CONFIG.minDamage);

    // v0.6: Atılan bomba aynı yaşamda geri gelmez; yeniden doğuşta tek bomba yenilenir.
    for (let i = 1; i <= 6; i += 1) {
      now += 150;
      engine.step(SERVER_TICK_DT, now);
      engine.handleShoot('b1', { seq: i, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    }
    expect(engine.getPlayerState('r1')!.isAlive).toBe(false);
    now = stepSeconds(engine, 5.1, now);
    expect(engine.getPlayerState('r1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(1);
    expect(engine.getPlayerState('r1')!.activeSlot).toBe('primary');

    // Yeni bir maç başlatıldığında bomba tekrar 1 ile başlar
    const nextMatch = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Bombaci', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(6),
      nowMs: 50_000,
    });
    nextMatch.deploy('r1');
    expect(nextMatch.getPlayerState('r1')!.grenades).toBe(1);

    // spawnProtected düşman bomba patlamasından 0 hasar alır; fırlatanın spawnProtected durumu hemen biter
    let spNow = 25_000;
    const spEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Thrower', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Protected', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(1.2),
      nowMs: spNow,
    });
    spEngine.deploy('r1');
    spEngine.switchSlot('r1', 'grenade');
    spEngine.handleThrowGrenade(
      'r1',
      { seq: 1, clientTimeMs: spNow, yaw: Math.PI, pitch: -PLAYER_PHYSICS.maxPitchRad },
      spNow
    );
    expect(spEngine.getPlayerState('r1')!.spawnProtected).toBe(false);
    // 1.0 sn sonra b1 doğsun -> patlama anında (t=2.0s) b1'in 2.0 sn doğuş koruması hala aktif!
    spNow = stepSeconds(spEngine, 1.0, spNow);
    spEngine.deploy('b1');
    expect(spEngine.getPlayerState('b1')!.spawnProtected).toBe(true);
    spNow = stepSeconds(spEngine, 1.05, spNow);
    expect(spEngine.getPlayerState('b1')!.hp).toBe(100);

    // 4. Aynı patlamada maç biterse kalan hedeflere fazladan ölüm işlemez ve aktif bombalar temizlenir
    let otNow = 30_000;
    let otEnded: MatchEndedEvent | null = null;
    const otEngine = new MatchEngine({
      format: '2v2',
      endCondition: 'time_180',
      players: [
        { id: 'r1', nickname: 'K1', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'M1', team: 'blue', weaponId: 'rifle' },
        { id: 'b2', nickname: 'M2', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 1.0, yaw: 0 },
        { id: 'b2', team: 'blue', x: 0.9, y: 0, z: 1.0, yaw: 0 },
      ],
      nowMs: otNow,
      rng: () => 0.5,
      hooks: {
        onMatchEnded: (ev) => {
          otEnded = ev;
        },
      },
    });
    otEngine.deploy('r1');
    otEngine.deploy('b1');
    otEngine.deploy('b2');

    // Her iki mavi oyuncuyu 20 HP'ye düşür (1 pompalı atışı = 80 hasar)
    otNow = stepSeconds(otEngine, 3.2, otNow);
    otEngine.handleShoot('r1', { seq: 1, clientTimeMs: otNow, yaw: Math.PI, pitch: -0.12 }, otNow);
    otNow += 750;
    otEngine.step(SERVER_TICK_DT, otNow);
    const yawToB2 = Math.atan2(-0.9, -1.0);
    otEngine.handleShoot('r1', { seq: 2, clientTimeMs: otNow, yaw: yawToB2, pitch: -0.12 }, otNow);
    expect(otEngine.getPlayerState('b1')!.hp).toBe(20);
    expect(otEngine.getPlayerState('b2')!.hp).toBe(20);

    // 180 sn tamamlayıp 0-0 Son Vuruş uzatmasına gir
    for (let s = 0; s < 177; s += 1) {
      otNow += 1000;
      otEngine.step(1.0, otNow);
    }
    expect(otEngine.getStatus()).toBe('overtime');

    // Bombayı tam yere (ikisinin de <= 1.5m yakınına) at -> patlama ilk hedefte maçı bitirir, 2. hedefe fazladan ölüm işlemez!
    otEngine.switchSlot('r1', 'grenade');
    otEngine.handleThrowGrenade(
      'r1',
      { seq: 3, clientTimeMs: otNow, yaw: Math.PI, pitch: -PLAYER_PHYSICS.maxPitchRad },
      otNow
    );
    otNow = stepSeconds(otEngine, 2.05, otNow);
    expect(otEngine.isFinished()).toBe(true);
    expect(otEngine.getSnapshot(otNow).grenades).toHaveLength(0);
    expect(otEnded).not.toBeNull();
    expect(otEnded!.scoreRed).toBe(1);
    expect(otEnded!.mvp?.kills).toBe(1);
    // 80 + 80 + 20 = 180 gerçek can hasarı (2. hedefe fazladan ölüm/hasar işlenmedi!)
    expect(otEnded!.mvp?.damageDealt).toBe(180);
    const deadBlues = otEnded!.stats.filter((s) => s.team === 'blue' && s.deaths > 0);
    expect(deadBlues).toHaveLength(1);
  });

  it('v0.6 kullanılmamış bomba ölümde harcanmaz ve yeniden doğuşta stok birikmeden 1 kalır', () => {
    let now = 6_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'BombaTasiyor', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Atici', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
    });
    engine.deploy('r1');
    engine.deploy('b1');
    expect(engine.getPlayerState('r1')!.grenades).toBe(1);
    now = stepSeconds(engine, 3.2, now);

    for (let i = 1; i <= 6; i += 1) {
      now += 150;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('b1', { seq: i, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('r1')!.isAlive).toBe(false);
    expect(engine.getPlayerState('r1')!.grenades).toBe(1);
    now = stepSeconds(engine, 5.1, now);
    expect(engine.getPlayerState('r1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(GRENADE_CONFIG.maxCarry);
  });

  it('Maç sonu genel sıralama ve MVP 5 kademeli deterministik kuralı ve kdRatio hesabını doğrular', () => {
    let now = 10_000;
    let ended: MatchEndedEvent | null = null;

    // 3v3: tie-break kademelerini uçtan uca test et:
    // r_top: 1 kill, 100 damage, 0 deaths (winner red) -> #1 & MVP
    // b_dmg: 0 kill, 50 damage, 0 deaths (blue) -> #2 (kills=0, damageDealt=50 > 0)
    // r_z:   0 kill, 0 damage, 0 deaths (winner red, 'Zeynep') -> #4 (winner team > loser, 'Ali' < 'Zeynep')
    // r_a:   0 kill, 0 damage, 0 deaths (winner red, 'Ali') -> #3
    // b_alive: 0 kill, 0 damage, 0 deaths (loser blue, 'Bora') -> #5 (deaths=0 < deaths=1)
    // b_dead:  0 kill, 0 damage, 1 death (loser blue, 'Can') -> #6
    const engine = new MatchEngine({
      format: '3v3',
      endCondition: 'time_180',
      players: [
        { id: 'r_top', nickname: 'Kaptan', team: 'red', weaponId: 'rifle' },
        { id: 'r_z', nickname: 'Zeynep', team: 'red', weaponId: 'rifle' },
        { id: 'r_a', nickname: 'Ali', team: 'red', weaponId: 'rifle' },
        { id: 'b_dmg', nickname: 'Hasarci', team: 'blue', weaponId: 'rifle' },
        { id: 'b_dead', nickname: 'Can', team: 'blue', weaponId: 'rifle' },
        { id: 'b_alive', nickname: 'Bora', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'r2', team: 'red', x: -10, y: 0, z: 0, yaw: Math.PI },
        { id: 'r3', team: 'red', x: -15, y: 0, z: 0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 1.5, yaw: 0 },
        { id: 'b2', team: 'blue', x: 10, y: 0, z: 1.5, yaw: 0 },
        { id: 'b3', team: 'blue', x: 15, y: 0, z: 1.5, yaw: 0 },
      ],
      nowMs: now,
      rng: () => 0,
      hooks: {
        onMatchEnded: (ev) => {
          ended = ev;
        },
      },
    });

    for (const id of ['r_top', 'r_z', 'r_a', 'b_dmg', 'b_dead', 'b_alive']) {
      engine.deploy(id);
    }
    now = stepSeconds(engine, 3.2, now);

    // b_dmg, r_top'a 1 bıçak darbesi (50 hasar) vurur -> 0 kill, 50 damageDealt
    engine.switchSlot('b_dmg', 'knife');
    engine.handleMelee('b_dmg', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    expect(engine.getPlayerState('r_top')!.hp).toBe(50);

    // r_top, b_dmg'ye değil b_dead'e değil — b_dmg şu an z=1.5'te (r_top ile yüz yüze).
    // b_dmg'ye 2 bıçak vurursa b_dmg ölür (deaths=1). Testimizi b_dead yerine b_dmg/b_dead rollerini koruyarak yapalım:
    // r_top b_dmg'ye 1 bıçak (50) + 1 bıçak (50) -> r_top 1 kill, 100 damage, 0 deaths; b_dmg 0 kill, 50 damage, 1 death!
    // b_dmg hala damageDealt=50 ile 0-damage oyunculardan yukarıda (#2) olmalı (2. kademe damageDealt > 3. kademe deaths)!
    engine.switchSlot('r_top', 'knife');
    engine.handleMelee('r_top', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);
    now += KNIFE_CONFIG.cooldownMs;
    engine.step(SERVER_TICK_DT, now);
    engine.handleMelee('r_top', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now);

    // Maçı 180 sn süreyle bitir (Kırmızı 1 - 0 Mavi kazanır)
    for (let sec = 0; sec < 178; sec += 1) {
      if (engine.isFinished()) break;
      now += 1000;
      engine.step(1.0, now);
    }

    expect(ended).not.toBeNull();
    expect(ended!.winnerTeam).toBe('red');
    expect(ended!.mvp).toEqual({
      playerId: 'r_top',
      nickname: 'Kaptan',
      team: 'red',
      kills: 1,
      deaths: 0,
      damageDealt: 100,
      kdRatio: 1,
    });

    // Sıralama kontrolü:
    // 0: r_top (1 kill, 100 dmg, 0 death, red)
    // 1: b_dmg (0 kill, 50 dmg, 1 death, blue) — damageDealt (50) > deaths tie-breaker!
    // 2: r_a   (0 kill, 0 dmg, 0 death, red, 'Ali') — winner team + alfabetik 'Ali' < 'Zeynep'
    // 3: r_z   (0 kill, 0 dmg, 0 death, red, 'Zeynep') — winner team > loser team
    // 4: b_alive (0 kill, 0 dmg, 0 death, blue, 'Bora') — alfabetik 'Bora' < 'Can'
    // 5: b_dead  (0 kill, 0 dmg, 0 death, blue, 'Can')
    expect(ended!.stats.map((s) => s.id)).toEqual([
      'r_top',
      'b_dmg',
      'r_a',
      'r_z',
      'b_alive',
      'b_dead',
    ]);
    expect(ended!.stats[0].kdRatio).toBe(1);
    expect(ended!.stats[1].damageDealt).toBe(50);
    expect(ended!.stats[1].kdRatio).toBe(0);

    // Ek 3. kademe (deaths artan) tie-breaker testi: aynı kills=0 ve damageDealt=0 iken deaths=0 > deaths=1
    let tieNow = 40_000;
    let tieEnded: MatchEndedEvent | null = null;
    const tieEngine = new MatchEngine({
      format: '2v2',
      endCondition: 'time_180',
      players: [
        { id: 'r1', nickname: 'Killer', team: 'red', weaponId: 'rifle' },
        { id: 'b_dead', nickname: 'Ada', team: 'blue', weaponId: 'rifle' },
        { id: 'b_zero', nickname: 'Zeki', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 1.5, yaw: 0 },
        { id: 'b2', team: 'blue', x: 10, y: 0, z: 1.5, yaw: 0 },
      ],
      nowMs: tieNow,
      hooks: {
        onMatchEnded: (ev) => {
          tieEnded = ev;
        },
      },
    });
    tieEngine.deploy('r1');
    tieEngine.deploy('b_dead');
    tieEngine.deploy('b_zero');
    tieNow = stepSeconds(tieEngine, 3.2, tieNow);
    tieEngine.switchSlot('r1', 'knife');
    tieEngine.handleMelee('r1', { seq: 1, clientTimeMs: tieNow, yaw: Math.PI, pitch: 0 }, tieNow);
    tieNow += KNIFE_CONFIG.cooldownMs;
    tieEngine.step(SERVER_TICK_DT, tieNow);
    tieEngine.handleMelee('r1', { seq: 2, clientTimeMs: tieNow, yaw: Math.PI, pitch: 0 }, tieNow);
    for (let sec = 0; sec < 178; sec += 1) {
      if (tieEngine.isFinished()) break;
      tieNow += 1000;
      tieEngine.step(1.0, tieNow);
    }
    // b_zero ('Zeki', 0 kill, 0 dmg, 0 death) alfabetik olarak önde olan b_dead ('Ada', 0 kill, 0 dmg, 1 death) önünde yer alır!
    expect(tieEnded!.stats.map((s) => s.id)).toEqual(['r1', 'b_zero', 'b_dead']);
  });
});

describe('v0.4/v0.6 Tisaş M1911 Tabanca (7/14), Makro Koruması ve Sunucu Otoriteli ADS (-%20 Hız)', () => {
  it('Tisaş M1911: 7/14 cephane, kafa 18 hasar, 4.5/sn ateş hızı, 1.35 sn kısmi/tam reload, slot değişiminde iptal, kill/olaylar ve yeniden doğuşta 7/14 yenilenme', () => {
    let now = 10_000;
    const shots: MatchShotEvent[] = [];
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const damages: MatchDamageTakenEvent[] = [];
    const killFeed: MatchKillFeedEvent[] = [];

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Tabancaci', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onShot: (ev) => shots.push(ev),
        onHitConfirm: (_id, ev) => hitConfirms.push(ev),
        onDamageTaken: (_id, ev) => damages.push(ev),
        onKillFeed: (ev) => killFeed.push(ev),
      },
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    const initR1 = engine.getPlayerState('r1')!;
    expect(initR1.pistolAmmo).toBe(7);
    expect(initR1.pistolReserveAmmo).toBe(14);
    expect(initR1.isAds).toBe(false);

    // Tabanca slotuna geç
    const toPistol = engine.switchSlot('r1', 'pistol');
    expect(toPistol.ok).toBe(true);
    expect(engine.getPlayerState('r1')!.activeSlot).toBe('pistol');

    // 1. atış (10m <= 18m, pitch=0 -> y=1.62 kafa -> 18 hasar), fire rate 4.5/sn (~222ms) koruması
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(6);
    expect(engine.getPlayerState('r1')!.ammo).toBe(WEAPONS.rifle.magazineSize); // ana silah cephanesi etkilenmez
    expect(engine.getPlayerState('b1')!.hp).toBe(82);
    expect(shots[0].weaponId).toBe('pistol');
    expect(shots[0].hits[0].hitZone).toBe('head');
    expect(hitConfirms[0]).toMatchObject({
      targetId: 'b1',
      damage: 18,
      isKill: false,
      source: 'pistol',
      hitZone: 'head',
      isHeadshot: true,
    });
    expect(damages[0]).toMatchObject({
      weaponId: 'pistol',
      damage: 18,
      newHp: 82,
      isFatal: false,
      hitZone: 'head',
    });

    // 100 ms sonra erken atış reddedilir
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);

    // Kısmi reload başlat, sonra primary'ye geçerek iptal edildiğini doğrula
    expect(engine.handleReload('r1', now).ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    expect(engine.switchSlot('r1', 'primary').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(6);
    expect(engine.getPlayerState('r1')!.pistolReserveAmmo).toBe(14);

    // Tekrar tabancaya geç, 1 atış daha yap (5/14) ve 1.35 sn kısmi reload tamamla -> 7/12
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    now += 250;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(5);
    expect(engine.getPlayerState('b1')!.hp).toBe(64);

    expect(engine.handleReload('r1', now).ok).toBe(true);
    now = stepSeconds(engine, 1.0, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 0.4, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(7);
    expect(engine.getPlayerState('r1')!.pistolReserveAmmo).toBe(12);

    // 4 atış daha (18 x 4 = 72 -> 64 HP'yi öldürür; 6. isabette toplam gerçek hasar 100 olur)
    let seq = 10;
    for (let i = 0; i < 4; i += 1) {
      now += 250;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(engine.getPlayerState('b1')!.lastDeath?.weaponId).toBe('pistol');
    expect(engine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(true);
    expect(killFeed[0]?.weaponId).toBe('pistol');
    expect(killFeed[0]?.isHeadshot).toBe(true);
    expect(engine.getPlayerState('r1')!.damageDealt).toBe(100);

    // Kalan tüm tabanca mermilerini (3 + 12 = 15 mermi) boşa harca -> 0/0 olunca reload & ateş reddedilir
    for (let s = 0; s < 15; s += 1) {
      if (engine.getPlayerState('r1')!.isReloading) {
        now = stepSeconds(engine, PISTOL_CONFIG.reloadSeconds + 0.05, now);
      }
      now += 250;
      engine.step(SERVER_TICK_DT, now);
      expect(
        engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(0);
    expect(engine.getPlayerState('r1')!.pistolReserveAmmo).toBe(0);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.handleReload('r1', now).ok).toBe(false);
    now += 250;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(false);

    // r1 el bombasını da harcasın, ardından b1 yeniden doğup r1'i öldürsün ->
    // r1 yeniden doğuşta tabanca 7/14 ve bomba 1 adet yenilenir.
    expect(engine.switchSlot('r1', 'grenade').ok).toBe(true);
    expect(
      engine.handleThrowGrenade('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(0);

    now = stepSeconds(engine, 6.0, now); // b1 doğar + koruması biter
    for (let i = 1; i <= 6; i += 1) {
      now += 150;
      engine.step(SERVER_TICK_DT, now);
      engine.handleShoot('b1', { seq: i, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    }
    expect(engine.getPlayerState('r1')!.isAlive).toBe(false);

    now = stepSeconds(engine, 5.1, now);
    const respawnedR1 = engine.getPlayerState('r1')!;
    expect(respawnedR1.isAlive).toBe(true);
    expect(respawnedR1.pistolAmmo).toBe(PISTOL_CONFIG.magazineSize);
    expect(respawnedR1.pistolReserveAmmo).toBe(PISTOL_CONFIG.reserveAmmo);
    expect(respawnedR1.grenades).toBe(1);
  });

  it('primary <-> pistol arası ortak nextShotAllowedAtMs makro korumasını ve tabanca +%8 hareket hızını uygular', () => {
    let now = 20_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'MacroTest', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'RifleRef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(20),
      nowMs: now,
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // 1. Pompalı ateşle (~714 ms bekleme), anında tabancaya geç -> erken atış reddedilir!
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now + 500, yaw: Math.PI, pitch: 0 }, now + 500)
    ).toBe(false);

    // 720 ms sonra tabanca atışı kabul edilir (~222 ms bekleme)
    now += 720;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);

    // Anında ana silaha geri dön -> 100 ms sonra erken atış reddedilir, 230 ms sonra kabul edilir!
    expect(engine.switchSlot('r1', 'primary').ok).toBe(true);
    expect(
      engine.handleShoot('r1', { seq: 5, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);
    now += 230;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 6, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);

    // 2. Tabanca +%8 hareket hızı (1.08x vs rifle 1.0x)
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    const startZRed = engine.getPlayerState('r1')!.z;
    const startZBlue = engine.getPlayerState('b1')!.z;
    for (let i = 1; i <= 30; i += 1) {
      engine.enqueueInput('r1', {
        seq: i,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: false,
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
        ads: false,
        yaw: 0,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const pistolDist = Math.abs(engine.getPlayerState('r1')!.z - startZRed);
    const rifleDist = Math.abs(engine.getPlayerState('b1')!.z - startZBlue);
    expect(pistolDist / rifleDist).toBeCloseTo(PISTOL_CONFIG.moveSpeedMultiplier, 2);
  });

  it('sunucu otoritesi: primary/pistol ADS -%20 yavaşlatır ve sprinti kilitler; bıçak, bomba, reload ve ölümde ADS reddedilir', () => {
    let now = 30_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'AdsPlayer', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'WalkRef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(25),
      nowMs: now,
      rng: () => 0,
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // 1. primary slotta ADS + sprint: sprint kilitlenir, hız walkSpeed * 0.80 olur, stamina düşmez
    let seq = 0;
    const zRed0 = engine.getPlayerState('r1')!.z;
    const zBlue0 = engine.getPlayerState('b1')!.z;
    for (let i = 0; i < 30; i += 1) {
      seq += 1;
      engine.enqueueInput('r1', {
        seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        crouch: false,
        jump: false,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      });
      engine.enqueueInput('b1', {
        seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: false,
        yaw: 0,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const adsDist = Math.abs(engine.getPlayerState('r1')!.z - zRed0);
    const walkDist = Math.abs(engine.getPlayerState('b1')!.z - zBlue0);
    expect(adsDist / walkDist).toBeCloseTo(PLAYER_PHYSICS.adsMoveSpeedMultiplier, 2);
    expect(engine.getPlayerState('r1')!.isAds).toBe(true);
    expect(engine.getPlayerState('r1')!.stamina).toBe(100);

    // 2. Bıçağa geç -> isAds anında false olur; ads: true + sprint: true gönderilse bile ADS reddedilir, bıçak yürüyüş hızı uygulanır ve stamina 100 kalır
    expect(engine.switchSlot('r1', 'knife').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);

    seq += 1;
    engine.enqueueInput('r1', {
      seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * KNIFE_CONFIG.moveSpeedMultiplier,
      2
    );
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);

    // 3. Bombada da ads: true sunucu tarafından reddedilir (isAds = false)
    expect(engine.switchSlot('r1', 'grenade').ok).toBe(true);
    seq += 1;
    engine.enqueueInput('r1', {
      seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);

    // 4. Tabancada ADS geçerlidir; reload başlayınca isAds anında false olur ve reload bitene kadar reddedilir
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    seq += 1;
    engine.enqueueInput('r1', {
      seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isAds).toBe(true);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        PISTOL_CONFIG.moveSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      2
    );

    expect(engine.handleReload('r1', now).ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);

    seq += 1;
    engine.enqueueInput('r1', {
      seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PISTOL_CONFIG.moveSpeedMultiplier,
      2
    );
  });
});

describe('v0.6 Bölgesel Vuruş Hasarları (Kafa / Üst / Alt), UZI 11.4/sn, Pompalı Sabit Hasar ve Shift Yavaş Yürüme (-%30)', () => {
  it('v0.6 M1911 ayakta hedefte kafa 18 / üst 12 / alt 8 hasarını sunucu olaylarına işler', () => {
    let now = 8_000;
    const hits: MatchHitConfirmEvent[] = [];
    const damages: MatchDamageTakenEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'M1911', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Ayakta', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onHitConfirm: (_id, ev) => hits.push(ev),
        onDamageTaken: (_id, ev) => damages.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);

    const shots = [
      { pitch: 0, zone: 'head', damage: 18, hp: 82 },
      { pitch: -0.05, zone: 'upper', damage: 12, hp: 70 },
      { pitch: -0.13, zone: 'lower', damage: 8, hp: 62 },
    ] as const;
    for (let i = 0; i < shots.length; i += 1) {
      if (i > 0) {
        now += 250;
        engine.step(SERVER_TICK_DT, now);
      }
      const shot = shots[i];
      expect(
        engine.handleShoot('r1', { seq: i + 1, clientTimeMs: now, yaw: Math.PI, pitch: shot.pitch }, now)
      ).toBe(true);
      expect(engine.getPlayerState('b1')!.hp).toBe(shot.hp);
      expect(hits[i]).toMatchObject({
        damage: shot.damage,
        source: 'pistol',
        hitZone: shot.zone,
        isHeadshot: shot.zone === 'head',
      });
      expect(damages[i]).toMatchObject({
        weaponId: 'pistol',
        damage: shot.damage,
        hitZone: shot.zone,
      });
    }
  });

  it('MPT-76, M11 UZI (11.4/sn) ve Tisaş M1911 ayakta ve eğilirken kafa/üst/alt hasarlarını ve tüm olay alanlarını doğru üretir', () => {
    // 1. M11 UZI: head 15, upper 10, lower 8 + 11.4/sn (~87.7 ms) ateş hızı kontrolü
    let now = 10_000;
    const smgShots: MatchShotEvent[] = [];
    const smgHits: MatchHitConfirmEvent[] = [];
    const smgDamages: MatchDamageTakenEvent[] = [];
    const smgKills: MatchKillFeedEvent[] = [];

    const smgEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'UziAtici', team: 'red', weaponId: 'smg' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onShot: (ev) => smgShots.push(ev),
        onHitConfirm: (_id, ev) => smgHits.push(ev),
        onDamageTaken: (_id, ev) => smgDamages.push(ev),
        onKillFeed: (ev) => smgKills.push(ev),
      },
    });
    smgEngine.deploy('r1');
    smgEngine.deploy('b1');
    now = stepSeconds(smgEngine, 3.2, now);

    // Kafa (pitch 0 -> y = 1.62 >= 1.42) -> 15 hasar
    expect(
      smgEngine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(85);
    expect(smgShots[0].hits[0].hitZone).toBe('head');
    expect(smgHits[0]).toMatchObject({
      damage: 15,
      source: 'smg',
      hitZone: 'head',
      isHeadshot: true,
    });
    expect(smgDamages[0]).toMatchObject({
      weaponId: 'smg',
      damage: 15,
      hitZone: 'head',
    });

    // UZI 11.4/sn hız limiti: 70 ms sonra reddedilir (eski 15/sn'de 67ms'de geçerdi!), 88 ms sonra kabul edilir
    expect(
      smgEngine.handleShoot('r1', { seq: 2, clientTimeMs: now + 70, yaw: Math.PI, pitch: -0.05 }, now + 70)
    ).toBe(false);
    now += 88;
    smgEngine.step(SERVER_TICK_DT, now);

    // Üst gövde (pitch -0.05 -> y ~ 1.14) -> 10 hasar
    expect(
      smgEngine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(75);
    expect(smgShots[1].hits[0].hitZone).toBe('upper');
    expect(smgHits[1]).toMatchObject({
      damage: 10,
      source: 'smg',
      hitZone: 'upper',
      isHeadshot: false,
    });
    expect(smgDamages[1].hitZone).toBe('upper');

    // Alt gövde (pitch -0.13 -> y ~ 0.36) -> 8 hasar
    now += 90;
    smgEngine.step(SERVER_TICK_DT, now);
    expect(
      smgEngine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(67);
    expect(smgShots[2].hits[0].hitZone).toBe('lower');
    expect(smgHits[2]).toMatchObject({
      damage: 8,
      source: 'smg',
      hitZone: 'lower',
      isHeadshot: false,
    });
    expect(smgDamages[2].hitZone).toBe('lower');

    // Gövde vuruşuyla öldür -> isHeadshot === false! (67 HP -> 7 x 10 = 70)
    let seq = 10;
    for (let i = 0; i < 7; i += 1) {
      now += 90;
      smgEngine.step(SERVER_TICK_DT, now);
      smgEngine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now);
    }
    expect(smgEngine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(smgEngine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(false);
    expect(smgKills[0]?.isHeadshot).toBe(false);

    // 2. Eğilen hedefe Tisaş M1911 ile kafa (18) / üst (12) / alt (8) vuruşları
    let crouchNow = 20_000;
    const crouchHits: MatchHitConfirmEvent[] = [];
    const crouchKills: MatchKillFeedEvent[] = [];
    const crouchEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Pistolero', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Egilen', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: crouchNow,
      rng: () => 0,
      hooks: {
        onHitConfirm: (_id, ev) => crouchHits.push(ev),
        onKillFeed: (ev) => crouchKills.push(ev),
      },
    });
    crouchEngine.deploy('r1');
    crouchEngine.deploy('b1');
    crouchNow = stepSeconds(crouchEngine, 3.2, crouchNow);

    // b1 eğilsin (height 1.25m: lower < 0.45, upper 0.45..0.90, head >= 0.90)
    crouchEngine.enqueueInput('b1', {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 0,
      strafe: 0,
      sprint: false,
      crouch: true,
      jump: false,
      yaw: 0,
      pitch: 0,
    });
    crouchNow += Math.round(SERVER_TICK_DT * 1000);
    crouchEngine.step(SERVER_TICK_DT, crouchNow);
    expect(crouchEngine.getPlayerState('b1')!.isCrouching).toBe(true);

    expect(crouchEngine.switchSlot('r1', 'pistol').ok).toBe(true);
    // Eğilen b1 (z=10, ön yüz z=9.65), r1 göz y=1.62:
    // hedef y=1.08 (eğilen kafa >= 0.90) -> pitch = atan((1.08 - 1.62) / 9.65)
    const pitchCrouchHead = Math.atan((1.08 - 1.62) / 9.65);
    const pitchCrouchUpper = Math.atan((0.68 - 1.62) / 9.65);
    const pitchCrouchLower = Math.atan((0.25 - 1.62) / 9.65);

    expect(
      crouchEngine.handleShoot(
        'r1',
        { seq: 1, clientTimeMs: crouchNow, yaw: Math.PI, pitch: pitchCrouchHead },
        crouchNow
      )
    ).toBe(true);
    expect(crouchEngine.getPlayerState('b1')!.hp).toBe(82);
    expect(crouchHits[0]).toMatchObject({
      damage: 18,
      source: 'pistol',
      hitZone: 'head',
      isHeadshot: true,
    });

    crouchNow += 250;
    crouchEngine.step(SERVER_TICK_DT, crouchNow);
    expect(
      crouchEngine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: crouchNow, yaw: Math.PI, pitch: pitchCrouchUpper },
        crouchNow
      )
    ).toBe(true);
    expect(crouchEngine.getPlayerState('b1')!.hp).toBe(70);
    expect(crouchHits[1]).toMatchObject({
      damage: 12,
      source: 'pistol',
      hitZone: 'upper',
      isHeadshot: false,
    });

    crouchNow += 250;
    crouchEngine.step(SERVER_TICK_DT, crouchNow);
    expect(
      crouchEngine.handleShoot(
        'r1',
        { seq: 3, clientTimeMs: crouchNow, yaw: Math.PI, pitch: pitchCrouchLower },
        crouchNow
      )
    ).toBe(true);
    expect(crouchEngine.getPlayerState('b1')!.hp).toBe(62);
    expect(crouchHits[2]).toMatchObject({
      damage: 8,
      source: 'pistol',
      hitZone: 'lower',
      isHeadshot: false,
    });

    // 4 kafa vuruşuyla (18 x 4 = 72 >= 62) eğilen hedefi öldür -> killFeed ve lastDeath isHeadshot === true
    for (let i = 0; i < 4; i += 1) {
      crouchNow += 250;
      crouchEngine.step(SERVER_TICK_DT, crouchNow);
      crouchEngine.handleShoot(
        'r1',
        { seq: 10 + i, clientTimeMs: crouchNow, yaw: Math.PI, pitch: pitchCrouchHead },
        crouchNow
      );
    }
    expect(crouchEngine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(crouchEngine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(true);
    expect(crouchKills[0]?.isHeadshot).toBe(true);
  });

  it('Beretta Superpoze kafa hizasına ateş edilse bile bölgesel ayrım yapmaz (hitZone tanımsız, isHeadshot === false, 10x8 sabit)', () => {
    let now = 30_000;
    const shots: MatchShotEvent[] = [];
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const damages: MatchDamageTakenEvent[] = [];
    const killFeed: MatchKillFeedEvent[] = [];

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Pompali', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onShot: (ev) => shots.push(ev),
        onHitConfirm: (_id, ev) => hitConfirms.push(ev),
        onDamageTaken: (_id, ev) => damages.push(ev),
        onKillFeed: (ev) => killFeed.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // Kafa hizasına doğrudan (pitch: 0 -> y = 1.62) 2 pompalı atışı
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(shots[0].hits.some((h) => h.hitPlayerId === 'b1')).toBe(true);
    for (const h of shots[0].hits) {
      expect(h.hitZone).toBeUndefined();
    }
    expect(hitConfirms[0].hitZone).toBeUndefined();
    expect(hitConfirms[0].isHeadshot).toBe(false);
    expect(damages[0].hitZone).toBeUndefined();

    now += 750;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(engine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(false);
    expect(killFeed[0]?.isHeadshot).toBe(false);
    expect(hitConfirms[1].isHeadshot).toBe(false);
  });

  it('MatchEngine Shift yavaş yürüme (-%30), ADS + walk (3.08 m/s), crouch önceliği (3.0 m/s), sprint engeli ve strict boolean doğrulamasını sunucuda uygular', () => {
    let now = 40_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'YavasYuruyen', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Sabit', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(20),
      nowMs: now,
    });
    engine.deploy('r1');
    engine.deploy('b1');

    let seq = 0;

    // 1. Sahte string ads: 'false', walk: 'true' + sprint: true -> hepsi reddedilir, normal yürüyüş hızı (5.5 m/s) ve stamina 100
    for (let i = 0; i < 10; i += 1) {
      engine.enqueueInput('r1', {
        seq: ++seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: true,
        walk: 'true',
        crouch: false,
        jump: false,
        ads: 'false',
        yaw: Math.PI,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);
    expect(engine.getPlayerState('r1')!.sprintExhausted).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);

    // 2. Gerçek walk: true (Shift yavaş yürüme) -> tüm yönlerde 3.85 m/s (0.70x)
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: -1,
      strafe: 1,
      sprint: true,
      walk: true,
      crouch: false,
      jump: false,
      ads: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const slowState = engine.getPlayerState('r1')!;
    expect(Math.hypot(slowState.vx, slowState.vz)).toBeCloseTo(PLAYER_PHYSICS.slowWalkSpeed, 2);
    expect(slowState.stamina).toBe(PLAYER_PHYSICS.maxStamina);

    // 3. walk: true + ads: true -> 5.5 * 0.7 * 0.8 = 3.08 m/s
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      walk: true,
      crouch: false,
      jump: false,
      ads: true,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const slowAdsState = engine.getPlayerState('r1')!;
    expect(slowAdsState.isAds).toBe(true);
    expect(Math.abs(slowAdsState.vz)).toBeCloseTo(3.08, 2);

    // 4. crouch: true + walk: true -> crouchSpeed (3.0 m/s) öncelikli
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      walk: true,
      crouch: true,
      jump: false,
      ads: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.crouchSpeed, 2);
  });
});
