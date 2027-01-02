import { describe, expect, it } from 'vitest';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
  SPAWN_POINTS,
  WEAPONS,
  calculateWeaponDamage,
  computeEffectiveSpreadRad,
  getAimDirection,
  type MapCollider,
  type MatchDamageTakenEvent,
  type MatchEndedEvent,
  type MatchGrenadeExplodeEvent,
  type MatchHealEvent,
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

describe('Silah Dengesi (Bölgesel Hasar, 6/36 Beretta DT11, 25/150 MPT-76 @ 9.0/sn, 32/192 Kwc M11 Uzi, 5/30 Barrett M82, M1911 7/28), Sonlu Yedek Mermi ve Hız', () => {
  it('ateşli silahların adları, bölgesel hasarları, şarjör/yedek mermileri, hareket dağılımı ve menzil düşümü şartnameyle birebirdir', () => {
    // Pompalı Tüfek — Beretta DT11 (v1.9.1): 8x11 (maks 88), 1.15x hız, 6/36, 1.75/sn, 1.6sn reload, baseSpreadRad 0.052, falloff 20m..42m -> min 0.42 (5), zoneDamage yok
    expect(WEAPONS.shotgun.typeLabel).toBe('Pompalı Tüfek');
    expect(WEAPONS.shotgun.name).toBe('Beretta DT11');
    expect(WEAPONS.shotgun.shortName).toBe('Beretta DT11');
    expect(WEAPONS.shotgun.damagePerPellet).toBe(11);
    expect(WEAPONS.shotgun.moveSpeedMultiplier).toBe(1.15);
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.fireRatePerSec).toBe(1.75);
    expect(WEAPONS.shotgun.reloadSeconds).toBe(1.6);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(36);
    expect(WEAPONS.shotgun.baseSpreadRad).toBe(0.052);
    expect(WEAPONS.shotgun.moveSpreadRad).toBeUndefined();
    expect(WEAPONS.shotgun.falloffStartMeters).toBe(20);
    expect(WEAPONS.shotgun.falloffEndMeters).toBe(42);
    expect(WEAPONS.shotgun.minDamageRatio).toBe(0.42);
    expect(WEAPONS.shotgun.airSpreadMultiplier).toBe(1.45);
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();
    expect(calculateWeaponDamage(WEAPONS.shotgun, 5)).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'head')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 25.5, 'head')).toBe(9);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 31, 'head')).toBe(8);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 42, 'head')).toBe(5);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 50)).toBe(5);

    // Tam Otomatik Tüfek — Sarsılmaz MPT-76: kafa 19 / üst 14 / alt 11, 9.0/sn, 25/150, moveSpreadRad 0.01521, falloff 30m..55m -> min 0.85
    expect(WEAPONS.rifle.typeLabel).toBe('Tam Otomatik Tüfek');
    expect(WEAPONS.rifle.name).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.shortName).toBe('Sarsılmaz MPT-76');
    expect(WEAPONS.rifle.damagePerPellet).toBe(14);
    expect(WEAPONS.rifle.fireRatePerSec).toBe(9.0);
    expect(WEAPONS.rifle.zoneDamage).toEqual({ head: 19, upper: 14, lower: 11 });
    expect(WEAPONS.rifle.magazineSize).toBe(25);
    expect(WEAPONS.rifle.reserveAmmo).toBe(150);
    expect(WEAPONS.rifle.moveSpreadRad).toBe(0.01521);
    expect(WEAPONS.rifle.airSpreadMultiplier).toBe(4.5);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'head')).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'upper')).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'lower')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.rifle, 30)).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55, 'upper')).toBe(12);

    // Hafif Makineli Tüfek — Kwc M11 Uzi: kafa 16 / üst 12 / alt 10, 11.4/sn, 32/192, +%10 hız, moveSpreadRad 0.01085, falloff 16m..34m -> min 0.75
    expect(WEAPONS.smg.typeLabel).toBe('Hafif Makineli Tüfek');
    expect(WEAPONS.smg.name).toBe('Kwc M11 Uzi');
    expect(WEAPONS.smg.shortName).toBe('Kwc M11 Uzi');
    expect(WEAPONS.smg.damagePerPellet).toBe(12);
    expect(WEAPONS.smg.fireRatePerSec).toBe(11.4);
    expect(WEAPONS.smg.zoneDamage).toEqual({ head: 16, upper: 12, lower: 10 });
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(192);
    expect(WEAPONS.smg.moveSpeedMultiplier).toBe(1.1);
    expect(WEAPONS.smg.moveSpreadRad).toBe(0.01085);
    expect(WEAPONS.smg.airSpreadMultiplier).toBe(2.8);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'head')).toBe(16);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'upper')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'lower')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.smg, 34, 'upper')).toBe(9);

    // Keskin Nişancı Tüfeği — Barrett M82: kafa 100 / üst 70 / alt 60, 5/30, 0.75x hız
    expect(WEAPONS.sniper.damagePerPellet).toBe(70);
    expect(WEAPONS.sniper.zoneDamage).toEqual({ head: 100, upper: 70, lower: 60 });
    expect(WEAPONS.sniper.magazineSize).toBe(5);
    expect(WEAPONS.sniper.reserveAmmo).toBe(30);
    expect(WEAPONS.sniper.moveSpeedMultiplier).toBe(0.75);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'head')).toBe(100);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'upper')).toBe(70);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'lower')).toBe(60);
    expect(calculateWeaponDamage(WEAPONS.sniper, 80, 'head')).toBe(95);

    // Tabanca — Tisaş M1911: kafa 16 / üst 12 / alt 10, 7/28
    expect(PISTOL_CONFIG.damagePerPellet).toBe(12);
    expect(PISTOL_CONFIG.zoneDamage).toEqual({ head: 16, upper: 12, lower: 10 });
    expect(PISTOL_CONFIG.magazineSize).toBe(7);
    expect(PISTOL_CONFIG.reserveAmmo).toBe(28);
    expect(PISTOL_CONFIG.moveSpreadRad).toBeUndefined();
  });

  it('Beretta DT11 yakın mesafede 8x10=80 hasar vurur (2 atışta öldürür), 22m mesafede hasarı düşer', () => {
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

  it('sonlu yedek mermi (Beretta 6/36): kısmi doldurma, reserve=0 iken reload engeli, 0/0 ateş reddi ve doğuşta tam yenileme', () => {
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

    // Başlangıç: Beretta DT11 6/36
    expect(engine.getPlayerState('r1')!.ammo).toBe(6);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(36);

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

    // 1 atış daha (ammo 5 -> 4), ardından manuel reload -> yalnızca eksik 2 mermi aktarılır (6/34)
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
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(34);

    // 5 tam şarjör (30 mermi) harca -> reserve: 34 -> 28 -> 22 -> 16 -> 10 -> 4
    let seq = 10;
    for (let mag = 0; mag < 5; mag += 1) {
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

    // b1 (kafa 19 hasar x 6 = 114) r1'i öldürsün -> 5 sn sonra yeniden doğuşta 6/30 tam yenilenir!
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

  it('Kwc M11 Uzi +%10 hareket hızı bonusu uygular', () => {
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

  it('MatchEngine içinde 60 Hz havada atış dağılımı ve v1.9.0 sprint stamina tüketimi uygulanır', () => {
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

    // 3. Yere in, sprint: true ile 60 tick (1.0 sn) koş -> 6.1875 m/s hız, stamina ~75 ve isSprinting true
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
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(true);
    expect(engine.getPlayerState('r1')!.stamina).toBeCloseTo(100 - 100 / 6, 1);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 2);

    // 4. Normal yürüyüş (sprint: false, legacy walk: true yoksayılır) -> 4.95 m/s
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
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(false);
  });

  it('2v2 maçta 4 oyuncu 4 benzersiz doğuş noktasına çakışmasız yerleşir', () => {
    const players = [
      { id: 'r1', nickname: 'Red1', team: 'red' as const, weaponId: 'rifle' as const },
      { id: 'r2', nickname: 'Red2', team: 'red' as const, weaponId: 'shotgun' as const },
      { id: 'b1', nickname: 'Blue1', team: 'blue' as const, weaponId: 'smg' as const },
      { id: 'b2', nickname: 'Blue2', team: 'blue' as const, weaponId: 'rifle' as const },
    ];
    const engine = new MatchEngine({
      format: '2v2',
      endCondition: 'kills_25',
      players,
      spawnPoints: SPAWN_POINTS,
      nowMs: 1_000,
    });

    for (const p of players) {
      expect(engine.deploy(p.id).ok).toBe(true);
    }

    const snap = engine.getSnapshot();
    expect(snap.players).toHaveLength(4);
    const coords = new Set(snap.players.map((p) => `${p.x},${p.z}`));
    expect(coords.size).toBe(4);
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

    // Kafa hizasına (pitch ~ +0.01 -> y ~ 1.72m) ateş et -> MPT-76 kafa hasarı 19, dost r2 etkilenmez
    engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0.01 }, now);

    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('b1')!.hp).toBe(81);
    expect(hitConfirms[0]).toMatchObject({
      damage: 19,
      source: 'rifle',
      hitZone: 'head',
      isHeadshot: true,
    });

    // Üst gövde hizasına (pitch ~ -0.05 -> y ~ 1.14m) ateş et -> MPT-76 üst gövde hasarı 14
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(67);
    expect(hitConfirms[1]).toMatchObject({
      damage: 14,
      source: 'rifle',
      hitZone: 'upper',
      isHeadshot: false,
    });

    // Alt gövde hizasına (pitch ~ -0.13 -> y ~ 0.36m) ateş et -> MPT-76 alt gövde hasarı 11
    now += 200;
    engine.step(SERVER_TICK_DT, now);
    engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(56);
    expect(hitConfirms[2]).toMatchObject({
      damage: 11,
      source: 'rifle',
      hitZone: 'lower',
      isHeadshot: false,
    });

    // 10 saniye bekle -> pasif can yenileme YOK, HP 56 kalır
    now = stepSeconds(engine, 10, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(56);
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
    expect(engine.getPlayerState('b1')!.hp).toBe(81);

    // b1 karşı ateş edince r1 de hasar alır
    engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now);
    expect(engine.getPlayerState('r1')!.hp).toBe(81);
  });

  it('ölüm süresinde silah değiştirilebilir; canlıyken kesinlikle reddedilir', () => {
    let now = 1_000;
    const damages: MatchDamageTakenEvent[] = [];
    const killFeed: MatchKillFeedEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'smg' },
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

    expect(engine.getPlayerState('b1')!.awaitingDeploy).toBe(false);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('b1')!.weaponId).toBe('smg');
    expect(engine.getPlayerState('b1')!.reserveAmmo).toBe(WEAPONS.smg.reserveAmmo);

    expect(engine.deploy('r1').ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isAlive).toBe(true);

    const aliveSwitch = engine.selectWeapon('r1', 'rifle');
    expect(aliveSwitch.ok).toBe(false);
    if (!aliveSwitch.ok) {
      expect(aliveSwitch.error.code).toBe('CANNOT_CHANGE_WEAPON_ALIVE');
    }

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

    expect(engine.getPlayerState('b1')!.x).toBeGreaterThan(0.8);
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

    expect(engine.getPlayerState('b1')!.x - b1StartX).toBeGreaterThan(0.8);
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

  it('time_300 (5 dk) eşitlikte Son Vuruş uzatmasına geçer ve ilk öldürmede maçı bitirir; time_600 600 sn ile başlar', () => {
    let now = 1_000;
    let overtimeEvent: MatchOvertimeEvent | null = null;
    let ended: MatchEndedEvent | null = null;

    const tenMinEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'time_600',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'shotgun' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'shotgun' },
      ],
      nowMs: now,
    });
    expect(tenMinEngine.getSnapshot(now).remainingSeconds).toBe(600);

    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'time_300',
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

    for (let sec = 0; sec < 300; sec += 1) {
      now += 1000;
      engine.step(1.0, now);
    }

    expect(engine.getStatus()).toBe('overtime');
    expect(overtimeEvent).toEqual({
      message: 'SON VURUŞ',
      matchMode: 'team_deathmatch',
    });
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

  it('kills_50/kills_75/kills_100 hedefleri ile time_900 (15 dk), time_1200 (20 dk) ve time_1800 (30 dk) süre bitiş koşulları doğru başlatılır ve sonuçlanır', () => {
    const baseNow = 1_000;
    const basePlayers = [
      { id: 'r1', nickname: 'Kirmizi', team: 'red' as const, weaponId: 'shotgun' as const },
      { id: 'b1', nickname: 'Mavi', team: 'blue' as const, weaponId: 'shotgun' as const },
    ];

    for (const [endCondition, expectedKills] of [
      ['kills_50', 50],
      ['kills_75', 75],
      ['kills_100', 100],
    ] as const) {
      const killEngine = new MatchEngine({
        format: '4v4',
        endCondition,
        players: basePlayers,
        nowMs: baseNow,
      });
      const snap = killEngine.getSnapshot(baseNow);
      expect(snap.endCondition).toBe(endCondition);
      expect(snap.targetKills).toBe(expectedKills);
      expect(snap.remainingSeconds).toBeNull();
    }

    const engine1800 = new MatchEngine({
      format: '6v6',
      endCondition: 'time_1800',
      players: basePlayers,
      nowMs: baseNow,
    });
    const snap1800 = engine1800.getSnapshot(baseNow);
    expect(snap1800.endCondition).toBe('time_1800');
    expect(snap1800.remainingSeconds).toBe(1800);
    expect(snap1800.targetKills).toBeNull();

    // time_900: 900 sn ile başlar, eşitlikte Son Vuruş uzatmasına geçer ve ilk öldürmede biter
    let now900 = baseNow;
    let overtime900: MatchOvertimeEvent | null = null;
    let ended900: MatchEndedEvent | null = null;
    const engine900 = new MatchEngine({
      format: '1v1',
      endCondition: 'time_900',
      players: basePlayers,
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now900,
      rng: () => 0.5,
      hooks: {
        onOvertime: (ev) => {
          overtime900 = ev;
        },
        onMatchEnded: (ev) => {
          ended900 = ev;
        },
      },
    });
    expect(engine900.getSnapshot(now900).remainingSeconds).toBe(900);
    expect(engine900.getSnapshot(now900).targetKills).toBeNull();

    engine900.deploy('r1');
    engine900.deploy('b1');

    for (let sec = 0; sec < 900; sec += 1) {
      now900 += 1000;
      engine900.step(1.0, now900);
    }

    expect(engine900.getStatus()).toBe('overtime');
    expect(overtime900).toEqual({
      message: 'SON VURUŞ',
      matchMode: 'team_deathmatch',
    });
    expect(ended900).toBeNull();

    engine900.handleShoot('b1', { seq: 1, clientTimeMs: now900, yaw: 0, pitch: -0.12 }, now900);
    now900 += 750;
    engine900.step(SERVER_TICK_DT, now900);
    engine900.handleShoot('b1', { seq: 2, clientTimeMs: now900, yaw: 0, pitch: -0.12 }, now900);

    expect(engine900.isFinished()).toBe(true);
    expect(ended900).not.toBeNull();
    expect(ended900!.winnerTeam).toBe('blue');
    expect(ended900!.isOvertimeWin).toBe(true);
    expect(ended900!.endCondition).toBe('time_900');

    // time_1200: 1200 sn ile başlar ve önde olan takım varsa uzatmasız biter
    let now1200 = baseNow;
    let ended1200: MatchEndedEvent | null = null;
    const engine1200 = new MatchEngine({
      format: '1v1',
      endCondition: 'time_1200',
      players: basePlayers,
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now1200,
      rng: () => 0.5,
      hooks: {
        onMatchEnded: (ev) => {
          ended1200 = ev;
        },
      },
    });
    expect(engine1200.getSnapshot(now1200).remainingSeconds).toBe(1200);
    expect(engine1200.getSnapshot(now1200).targetKills).toBeNull();

    engine1200.deploy('r1');
    engine1200.deploy('b1');
    now1200 = stepSeconds(engine1200, 3.2, now1200);

    engine1200.handleShoot('r1', { seq: 1, clientTimeMs: now1200, yaw: Math.PI, pitch: -0.12 }, now1200);
    now1200 += 750;
    engine1200.step(SERVER_TICK_DT, now1200);
    engine1200.handleShoot('r1', { seq: 2, clientTimeMs: now1200, yaw: Math.PI, pitch: -0.12 }, now1200);
    expect(engine1200.getScores().red).toBe(1);

    for (let sec = 0; sec < 1200; sec += 1) {
      if (engine1200.isFinished()) break;
      now1200 += 1000;
      engine1200.step(1.0, now1200);
    }

    expect(engine1200.isFinished()).toBe(true);
    expect(ended1200).not.toBeNull();
    expect(ended1200!.winnerTeam).toBe('red');
    expect(ended1200!.isOvertimeWin).toBe(false);
    expect(ended1200!.endCondition).toBe('time_1200');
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
    expect(lagEngine.getPlayerState('b1')!.x).toBeGreaterThan(0.8);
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

  it('El Bombası: yaşam başına 1 adet (yeniden doğuşta 1’e tamamlanır), 50 tam hasar, 8.0 m falloff, duvar LOS engeli, kendi/dost hasarsızlık ve maç bitiş temizliği', () => {
    // 1. Doğrudan düşmana atış: 50 tam hasar; kendi bombası ve dostu hasar almaz; 0 stokta sessiz ret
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

    // Kendi ayak ucuna bakıp atmadan önce doğrudan b1'e at: b1 gövdesinden sekip ayağına düşer -> <=2.0m -> 50 hasar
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
    expect(engine.getPlayerState('b1')!.hp).toBe(50);
    expect(engine.getPlayerState('r1')!.hp).toBe(100);
    expect(engine.getPlayerState('r2')!.hp).toBe(100);
    expect(engine.getPlayerState('r1')!.damageDealt).toBe(50);
    expect(hitConfirms[0]).toMatchObject({ targetId: 'b1', damage: 50, isKill: false, source: 'grenade' });

    // Kendi ayak ucuna atılan bomba r2'nin kendisine hasar vermez; yakındaki 50 HP'li b1 ise ikinci 50 hasarla ölür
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
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);

    // 2. Duvar arkası engel ve mesafe falloff (2.0–8.0m) testi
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
        { id: 'b_far', nickname: 'UzakMesafe', team: 'blue', weaponId: 'rifle' },
        { id: 'b_out', nickname: 'MenzilDisi', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: wallColliders,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: Math.PI },
        // Duvarın arkasında, patlamaya ~2.5m mesafede
        { id: 'b_wall', team: 'blue', x: 0, y: 0, z: 3.3, yaw: 0 },
        // Açık alanda, patlamaya ~3.3m mesafede (2.0m < d < 8.0m -> falloff)
        { id: 'b_mid', team: 'blue', x: 3.3, y: 0, z: 0.5, yaw: 0 },
        // Açık alanda, patlamaya ~6.5m mesafede (yeni 8.0m yarıçap içinde -> daha düşük falloff)
        { id: 'b_far', team: 'blue', x: 6.5, y: 0, z: 0.5, yaw: 0 },
        // Açık alanda, patlamaya ~9.0m mesafede (> 8.0m -> 0 hasar)
        { id: 'b_out', team: 'blue', x: 9.0, y: 0, z: 0.5, yaw: 0 },
      ],
      nowMs: wallNow,
    });
    wallEngine.deploy('r1');
    wallEngine.deploy('b_wall');
    wallEngine.deploy('b_mid');
    wallEngine.deploy('b_far');
    wallEngine.deploy('b_out');
    wallNow = stepSeconds(wallEngine, 3.2, wallNow);

    // r1 bombayı tam altına/önüne atar (~z=0.5 civarına düşer, duvara değmeden önünde kalır)
    wallEngine.switchSlot('r1', 'grenade');
    wallEngine.handleThrowGrenade(
      'r1',
      { seq: 1, clientTimeMs: wallNow, yaw: Math.PI, pitch: -PLAYER_PHYSICS.maxPitchRad },
      wallNow
    );
    wallNow = stepSeconds(wallEngine, 2.05, wallNow);

    // Duvar arkasındaki b_wall ve > 8.0m b_out 0 hasar alır; b_mid ve b_far (6.5m) falloff hasarı alır!
    expect(wallEngine.getPlayerState('b_wall')!.hp).toBe(100);
    expect(wallEngine.getPlayerState('b_out')!.hp).toBe(100);
    const midHp = wallEngine.getPlayerState('b_mid')!.hp;
    const farHp = wallEngine.getPlayerState('b_far')!.hp;
    expect(midHp).toBeLessThan(100);
    expect(midHp).toBeGreaterThan(100 - GRENADE_CONFIG.maxDamage); // 50 tam hasardan az, >= 8 hasar
    expect(100 - midHp).toBeGreaterThanOrEqual(GRENADE_CONFIG.minDamage);
    expect(farHp).toBeLessThan(100);
    expect(farHp).toBeGreaterThan(midHp);
    expect(100 - farHp).toBeGreaterThanOrEqual(GRENADE_CONFIG.minDamage);

    // v0.6: Atılan bomba aynı yaşamda geri gelmez; yeniden doğuşta tek bomba yenilenir.
    // b1 ikinci 50 hasarlı bombadan öldüğü için önce yeniden doğmasını bekle (r1 hâlâ 0 bombada)
    now = stepSeconds(engine, 5.1, now);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(engine.getPlayerState('r1')!.grenades).toBe(0);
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
      endCondition: 'time_300',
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

    // Her iki mavi oyuncuyu 12 HP'ye düşür (1 pompalı atışı = 88 hasar)
    otNow = stepSeconds(otEngine, 3.2, otNow);
    otEngine.handleShoot('r1', { seq: 1, clientTimeMs: otNow, yaw: Math.PI, pitch: -0.12 }, otNow);
    otNow += 750;
    otEngine.step(SERVER_TICK_DT, otNow);
    const yawToB2 = Math.atan2(-0.9, -1.0);
    otEngine.handleShoot('r1', { seq: 2, clientTimeMs: otNow, yaw: yawToB2, pitch: -0.12 }, otNow);
    expect(otEngine.getPlayerState('b1')!.hp).toBe(12);
    expect(otEngine.getPlayerState('b2')!.hp).toBe(12);

    // 300 sn tamamlayıp 0-0 Son Vuruş uzatmasına gir
    for (let s = 0; s < 297; s += 1) {
      otNow += 1000;
      otEngine.step(1.0, otNow);
    }
    expect(otEngine.getStatus()).toBe('overtime');

    // Bombayı tam yere (ikisinin de <= 2.0m yakınına) at -> patlama ilk hedefte maçı bitirir, 2. hedefe fazladan ölüm işlemez!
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
    // 88 + 88 + 12 = 188 gerçek can hasarı (2. hedefe fazladan ölüm/hasar işlenmedi!)
    expect(otEnded!.mvp?.damageDealt).toBe(188);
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
      format: '2v2',
      endCondition: 'time_300',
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

    // Maçı 300 sn süreyle bitir (Kırmızı 1 - 0 Mavi kazanır)
    for (let sec = 0; sec < 298; sec += 1) {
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
      isBot: false,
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
      endCondition: 'time_300',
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
    for (let sec = 0; sec < 298; sec += 1) {
      if (tieEngine.isFinished()) break;
      tieNow += 1000;
      tieEngine.step(1.0, tieNow);
    }
    // b_zero ('Zeki', 0 kill, 0 dmg, 0 death) alfabetik olarak önde olan b_dead ('Ada', 0 kill, 0 dmg, 1 death) önünde yer alır!
    expect(tieEnded!.stats.map((s) => s.id)).toEqual(['r1', 'b_zero', 'b_dead']);
  });
});

describe('v0.4/v0.9.1 Tisaş M1911 Tabanca (7/21), Makro Koruması ve Sunucu Otoriteli ADS (-%20 Hız)', () => {
  it('Tisaş M1911: 7/21 cephane, kafa 16 hasar, 4.5/sn ateş hızı, 1.35 sn kısmi/tam reload, slot değişiminde iptal, kill/olaylar ve yeniden doğuşta 7/21 yenilenme', () => {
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
    expect(initR1.pistolReserveAmmo).toBe(28);
    expect(initR1.isAds).toBe(false);

    // Tabanca slotuna geç
    const toPistol = engine.switchSlot('r1', 'pistol');
    expect(toPistol.ok).toBe(true);
    expect(engine.getPlayerState('r1')!.activeSlot).toBe('pistol');

    // 1. atış (10m <= 18m, pitch=0 -> y=1.62 kafa -> 16 hasar), fire rate 4.5/sn (~222ms) koruması
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(6);
    expect(engine.getPlayerState('r1')!.ammo).toBe(WEAPONS.rifle.magazineSize); // ana silah cephanesi etkilenmez
    expect(engine.getPlayerState('b1')!.hp).toBe(84);
    expect(shots[0].weaponId).toBe('pistol');
    expect(shots[0].hits[0].hitZone).toBe('head');
    expect(hitConfirms[0]).toMatchObject({
      targetId: 'b1',
      damage: 16,
      isKill: false,
      source: 'pistol',
      hitZone: 'head',
      isHeadshot: true,
    });
    expect(damages[0]).toMatchObject({
      weaponId: 'pistol',
      damage: 16,
      newHp: 84,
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
    expect(engine.getPlayerState('r1')!.pistolReserveAmmo).toBe(28);

    // Tekrar tabancaya geç, 1 atış daha yap (5/28) ve 1.35 sn kısmi reload tamamla -> 7/26
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    now += 250;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(5);
    expect(engine.getPlayerState('b1')!.hp).toBe(68);

    expect(engine.handleReload('r1', now).ok).toBe(true);
    now = stepSeconds(engine, 1.0, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);
    now = stepSeconds(engine, 0.4, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.pistolAmmo).toBe(7);
    expect(engine.getPlayerState('r1')!.pistolReserveAmmo).toBe(26);

    // 5 atış daha (16 x 5 = 80 -> 68 HP'yi öldürür; 7. isabette toplam gerçek hasar 100 olur)
    let seq = 10;
    for (let i = 0; i < 5; i += 1) {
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

    // Kalan tüm tabanca mermilerini (2 + 26 = 28 mermi) boşa harca -> 0/0 olunca reload & ateş reddedilir
    for (let s = 0; s < 28; s += 1) {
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
    // r1 yeniden doğuşta tabanca 7/21 ve bomba 1 adet yenilenir.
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

    // 2. Bıçağa geç -> isAds anında false olur; ads: true reddedilir (walkSpeed * 1.20, stamina 100).
    //    Bıçakta ADS geçersiz (effectiveAds = false) olduğundan sprint: true + ads: true gönderildiğinde sprint çalışır (7.425 m/s) ve stamina harcanır.
    expect(engine.switchSlot('r1', 'knife').ok).toBe(true);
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
    expect(engine.getPlayerState('r1')!.isAds).toBe(false);
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * KNIFE_CONFIG.moveSpeedMultiplier,
      2
    );
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);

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
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(true);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(
      PLAYER_PHYSICS.sprintSpeed * KNIFE_CONFIG.moveSpeedMultiplier,
      2
    );
    expect(engine.getPlayerState('r1')!.stamina).toBeLessThan(PLAYER_PHYSICS.maxStamina);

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

  it('v1.9.0 Barrett M82 (sniper) yürüme hızı 3.7125 m/s (0.75x) ve ADS hızı 2.97 m/s olarak uygulanır', () => {
    expect(WEAPONS.sniper.moveSpeedMultiplier).toBe(0.75);

    let now = 35_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'SniperWalk', team: 'red', weaponId: 'sniper' },
        { id: 'b1', nickname: 'RifleRef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(25),
      nowMs: now,
      rng: () => 0,
    });

    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 0.1, now);

    // 1. Normal yürüyüş (ads: false) -> walkSpeed * 0.75 = 3.7125 m/s
    engine.enqueueInput('r1', {
      seq: 1,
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
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);

    const walkState = engine.getPlayerState('r1')!;
    expect(walkState.isAds).toBe(false);
    expect(Math.abs(walkState.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed * 0.75, 2);
    expect(Math.abs(walkState.vz)).toBeCloseTo(3.7125, 2);

    // 2. ADS yürüyüşü (ads: true) -> walkSpeed * 0.75 * 0.80 = 2.97 m/s
    engine.enqueueInput('r1', {
      seq: 2,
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

    const adsState = engine.getPlayerState('r1')!;
    expect(adsState.isAds).toBe(true);
    expect(Math.abs(adsState.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        WEAPONS.sniper.moveSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
    expect(Math.abs(adsState.vz)).toBeCloseTo(2.97, 4);
  });
});

describe('v0.7 Bölgesel Vuruş Hasarları (Kafa / Üst / Alt), UZI 11.4/sn, Pompalı Sabit Hasar ve v1.9.0 Hareket/Sprint Otoritesi', () => {
  it('v0.7 M1911 ayakta hedefte kafa 16 / üst 12 / alt 10 hasarını sunucu olaylarına işler', () => {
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
      { pitch: 0, zone: 'head', damage: 16, hp: 84 },
      { pitch: -0.05, zone: 'upper', damage: 12, hp: 72 },
      { pitch: -0.13, zone: 'lower', damage: 10, hp: 62 },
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

  it('MPT-76, Kwc M11 Uzi (11.4/sn) ve Tisaş M1911 ayakta ve eğilirken kafa/üst/alt hasarlarını ve tüm olay alanlarını doğru üretir', () => {
    // 1. Kwc M11 Uzi: head 16, upper 12, lower 10 + 11.4/sn (~87.7 ms) ateş hızı kontrolü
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

    // Kafa (pitch 0 -> y = 1.62 >= 1.42) -> 16 hasar
    expect(
      smgEngine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(84);
    expect(smgShots[0].hits[0].hitZone).toBe('head');
    expect(smgHits[0]).toMatchObject({
      damage: 16,
      source: 'smg',
      hitZone: 'head',
      isHeadshot: true,
    });
    expect(smgDamages[0]).toMatchObject({
      weaponId: 'smg',
      damage: 16,
      hitZone: 'head',
    });

    // UZI 11.4/sn hız limiti: 70 ms sonra reddedilir (eski 15/sn'de 67ms'de geçerdi!), 88 ms sonra kabul edilir
    expect(
      smgEngine.handleShoot('r1', { seq: 2, clientTimeMs: now + 70, yaw: Math.PI, pitch: -0.05 }, now + 70)
    ).toBe(false);
    now += 88;
    smgEngine.step(SERVER_TICK_DT, now);

    // Üst gövde (pitch -0.05 -> y ~ 1.14) -> 12 hasar
    expect(
      smgEngine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(72);
    expect(smgShots[1].hits[0].hitZone).toBe('upper');
    expect(smgHits[1]).toMatchObject({
      damage: 12,
      source: 'smg',
      hitZone: 'upper',
      isHeadshot: false,
    });
    expect(smgDamages[1].hitZone).toBe('upper');

    // Alt gövde (pitch -0.13 -> y ~ 0.36) -> 10 hasar
    now += 90;
    smgEngine.step(SERVER_TICK_DT, now);
    expect(
      smgEngine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: Math.PI, pitch: -0.13 }, now)
    ).toBe(true);
    expect(smgEngine.getPlayerState('b1')!.hp).toBe(62);
    expect(smgShots[2].hits[0].hitZone).toBe('lower');
    expect(smgHits[2]).toMatchObject({
      damage: 10,
      source: 'smg',
      hitZone: 'lower',
      isHeadshot: false,
    });
    expect(smgDamages[2].hitZone).toBe('lower');

    // Gövde vuruşuyla öldür -> isHeadshot === false! (62 HP -> 6 x 12 = 72)
    let seq = 10;
    for (let i = 0; i < 6; i += 1) {
      now += 90;
      smgEngine.step(SERVER_TICK_DT, now);
      smgEngine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now);
    }
    expect(smgEngine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(smgEngine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(false);
    expect(smgKills[0]?.isHeadshot).toBe(false);

    // 2. Eğilen hedefe Tisaş M1911 ile kafa (16) / üst (12) / alt (10) vuruşları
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
    expect(crouchEngine.getPlayerState('b1')!.hp).toBe(84);
    expect(crouchHits[0]).toMatchObject({
      damage: 16,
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
    expect(crouchEngine.getPlayerState('b1')!.hp).toBe(72);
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
      damage: 10,
      source: 'pistol',
      hitZone: 'lower',
      isHeadshot: false,
    });

    // 4 kafa vuruşuyla (16 x 4 = 64 >= 62) eğilen hedefi öldür -> killFeed ve lastDeath isHeadshot === true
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

  it('Beretta DT11 zoneDamage tanımsız ve hasar sabit 11x8 (88) kalırken kafa/gövde hitZone ve isHeadshot ayrımını iletir', () => {
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();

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

    // 1. Gövde hizasına (pitch: -0.15 -> tüm 8 saçma üst gövde [0.80, 1.42)) pompalı atışı: sabit 88 hasar, isHeadshot === false
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: -0.15 }, now)
    ).toBe(true);
    const bodyPelletHits = shots[0].hits.filter((h) => h.hitPlayerId === 'b1');
    expect(bodyPelletHits).toHaveLength(WEAPONS.shotgun.pellets);
    for (const h of bodyPelletHits) {
      expect(h.hitZone).toBe('upper');
    }
    expect(engine.getPlayerState('b1')!.hp).toBe(12);
    expect(hitConfirms[0]).toMatchObject({
      damage: 88,
      source: 'shotgun',
      hitZone: 'upper',
      isHeadshot: false,
      isKill: false,
    });
    expect(damages[0]).toMatchObject({
      damage: 88,
      weaponId: 'shotgun',
      hitZone: 'upper',
    });

    // 2. Kafa hizasına (pitch: -0.05 -> kafa + üst gövde karma saçma) atış: hasar yine sabit 11x8 = 88, öncelik kuralıyla hitZone: 'head' ve isHeadshot: true
    now += 750;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: -0.05 }, now)
    ).toBe(true);
    const headPelletHits = shots[1].hits.filter((h) => h.hitPlayerId === 'b1');
    expect(headPelletHits).toHaveLength(WEAPONS.shotgun.pellets);
    expect(headPelletHits.some((h) => h.hitZone === 'head')).toBe(true);
    expect(headPelletHits.some((h) => h.hitZone === 'upper')).toBe(true);
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);
    expect(hitConfirms[1]).toMatchObject({
      damage: 88,
      source: 'shotgun',
      hitZone: 'head',
      isHeadshot: true,
      isKill: true,
    });
    expect(damages[1]).toMatchObject({
      damage: 88,
      weaponId: 'shotgun',
      hitZone: 'head',
    });
    expect(engine.getPlayerState('b1')!.lastDeath?.isHeadshot).toBe(true);
    expect(killFeed[0]?.isHeadshot).toBe(true);
  });

  it('v1.9.0 MatchEngine Omnimovement sprint (6.1875 m/s), ADS + sprint kesimi (3.96 m/s), crouch önceliği (2.8 m/s) ve strict boolean doğrulamasını sunucuda uygular', () => {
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

    // 1. Sahte string ads: 'false', sprint: 'true', slide: 'true' -> reddedilir, normal yürüyüş hızı (4.95 m/s) ve stamina 100
    for (let i = 0; i < 10; i += 1) {
      engine.enqueueInput('r1', {
        seq: ++seq,
        dt: SERVER_TICK_DT,
        forward: 1,
        strafe: 0,
        sprint: 'true',
        walk: true,
        slide: 'true',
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
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(false);
    expect(engine.getPlayerState('r1')!.isSliding).toBe(false);
    expect(engine.getPlayerState('r1')!.stamina).toBe(PLAYER_PHYSICS.maxStamina);
    expect(engine.getPlayerState('r1')!.sprintExhausted).toBe(false);
    expect(Math.abs(engine.getPlayerState('r1')!.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);

    // 2. Gerçek sprint: true (Omnimovement) -> tüm yönlerde 6.1875 m/s
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: -1,
      strafe: 1,
      sprint: true,
      walk: false,
      crouch: false,
      jump: false,
      ads: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const sprintState = engine.getPlayerState('r1')!;
    expect(sprintState.isSprinting).toBe(true);
    expect(Math.hypot(sprintState.vx, sprintState.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 2);
    expect(sprintState.stamina).toBeLessThan(PLAYER_PHYSICS.maxStamina);

    // 3. sprint: true + ads: true -> ADS sprinti keser, hız 4.95 * 0.8 = 3.96 m/s
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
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
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const adsState = engine.getPlayerState('r1')!;
    expect(adsState.isAds).toBe(true);
    expect(adsState.isSprinting).toBe(false);
    expect(Math.abs(adsState.vz)).toBeCloseTo(3.96, 2);

    // 4. crouch: true -> crouchSpeed (2.8 m/s)
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      walk: false,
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

describe('v0.7 Can Yenileme İğnesi (Her Doğuşta Tek Seferlik, +50 HP, 600 ms Aksiyon Kilidi)', () => {
  it('100 HP iken hak harcamadan reddedilir; hasarlıyken 600 ms boyunca ateş/melee/bomba/reload/slot engellenir ama hareket serbesttir, +50 HP eklenir ve ikinci kullanım reddedilir', () => {
    let now = 10_000;
    const healEvents: MatchHealEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Igneci', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Bicakci', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(1.8),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onHeal: (ev) => healEvents.push(ev),
      },
    });

    // awaitingDeploy iken kullanılamaz
    const preDeployHeal = engine.handleHeal('r1', now);
    expect(preDeployHeal.ok).toBe(false);
    if (!preDeployHeal.ok) expect(preDeployHeal.error.code).toBe('INVALID_STATE');

    engine.deploy('r1');
    engine.deploy('b1');

    expect(engine.getPlayerState('r1')!.healCharges).toBe(HEAL_INJECTOR_CONFIG.maxCarry);
    expect(engine.getPlayerState('r1')!.isHealing).toBe(false);
    expect(engine.getPlayerState('r1')!.healRemainingMs).toBe(0);

    now = stepSeconds(engine, 3.2, now);

    // 100 HP iken reddedilir ve hak harcanmaz
    const fullHpHeal = engine.handleHeal('r1', now);
    expect(fullHpHeal.ok).toBe(false);
    if (!fullHpHeal.ok) expect(fullHpHeal.error.code).toBe('INVALID_STATE');
    expect(engine.getPlayerState('r1')!.healCharges).toBe(1);
    expect(engine.getPlayerState('r1')!.isHealing).toBe(false);
    expect(healEvents).toHaveLength(0);

    // b1 önce 1 MPT-76 üst gövde atışı (14 hasar) ve ardından bıçakla (50 hasar) r1'i 36 HP'ye indirsin (hp: 100 -> 36)
    expect(
      engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: -0.25 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.hp).toBe(86);
    expect(engine.switchSlot('b1', 'knife', now).ok).toBe(true);
    expect(engine.handleMelee('b1', { seq: 2, clientTimeMs: now, yaw: 0, pitch: 0 }, now)).toBe(true);
    expect(engine.getPlayerState('r1')!.hp).toBe(36);

    // r1 1 mermi ateşleyip reload + ADS aktif etsin -> handleHeal ikisini de iptal eder
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    engine.enqueueInput('r1', {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 0,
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

    expect(engine.handleReload('r1', now).ok).toBe(true);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(true);

    // Can iğnesini başlat -> hak 1 -> 0, isHealing true, 600 ms, reload iptal, isAds false, onHeal(start)
    const startHeal = engine.handleHeal('r1', now);
    expect(startHeal.ok).toBe(true);
    const healingState = engine.getPlayerState('r1')!;
    expect(healingState.healCharges).toBe(0);
    expect(healingState.isHealing).toBe(true);
    expect(healingState.healRemainingMs).toBe(HEAL_INJECTOR_CONFIG.useDurationMs);
    expect(healingState.isReloading).toBe(false);
    expect(healingState.reloadRemainingMs).toBe(0);
    expect(healingState.isAds).toBe(false);
    expect(healingState.hp).toBe(36);
    expect(healEvents).toEqual([{ playerId: 'r1', team: 'red', phase: 'start' }]);

    // 600 ms boyunca ateş, melee, bomba, reload, slot değiştirme ve ikinci heal reddedilir
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);
    expect(
      engine.handleMelee('r1', { seq: 3, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 }, now + 100)
    ).toBe(false);
    expect(
      engine.handleThrowGrenade(
        'r1',
        { seq: 4, clientTimeMs: now + 100, yaw: Math.PI, pitch: 0 },
        now + 100
      )
    ).toBe(false);
    const blockedReload = engine.handleReload('r1', now + 100);
    expect(blockedReload.ok).toBe(false);
    const blockedSwitch = engine.switchSlot('r1', 'knife', now + 100);
    expect(blockedSwitch.ok).toBe(false);
    const blockedHealAgain = engine.handleHeal('r1', now + 100);
    expect(blockedHealAgain.ok).toBe(false);

    // 600 ms boyunca oyuncu yürüyebilir/eğilebilir/zıplayabilir (ADS yine false zorlanır)
    const startX = engine.getPlayerState('r1')!.x;
    for (let i = 0; i < 18; i += 1) {
      engine.enqueueInput('r1', {
        seq: 10 + i,
        dt: SERVER_TICK_DT,
        forward: 0,
        strafe: 1,
        sprint: false,
        crouch: i >= 6 && i < 12,
        jump: i === 12,
        ads: true,
        yaw: Math.PI,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    }
    const midHeal = engine.getPlayerState('r1')!;
    expect(Math.abs(midHeal.x - startX)).toBeGreaterThan(0.5);
    expect(midHeal.isHealing).toBe(true);
    expect(midHeal.isAds).toBe(false);
    expect(midHeal.healRemainingMs).toBeGreaterThan(250);
    expect(midHeal.healRemainingMs).toBeLessThan(350);
    expect(midHeal.hp).toBe(36);

    // Kalan 300 ms tamamlanınca isHealing false, hp 36 -> 100 (Tam Dolum +64 HP), 30 sn yenilenme sayacı başlar
    now = stepSeconds(engine, 0.3, now);
    const afterHeal = engine.getPlayerState('r1')!;
    expect(afterHeal.isHealing).toBe(false);
    expect(afterHeal.healRemainingMs).toBe(0);
    expect(afterHeal.healCharges).toBe(0);
    expect(afterHeal.healRechargeRemainingMs).toBeGreaterThan(29_800);
    expect(afterHeal.healRechargeRemainingMs).toBeLessThanOrEqual(
      HEAL_INJECTOR_CONFIG.rechargeCooldownMs
    );
    expect(afterHeal.hp).toBe(100);
    expect(healEvents).toEqual([
      { playerId: 'r1', team: 'red', phase: 'start' },
      { playerId: 'r1', team: 'red', phase: 'complete', healAmount: 64, newHp: 100 },
    ]);

    // Kilit açıldı: slot değişimi ve reload tekrar serbest
    expect(engine.switchSlot('r1', 'knife', now).ok).toBe(true);
    expect(engine.switchSlot('r1', 'primary', now).ok).toBe(true);

    // 30 sn yenilenme dolmadan tekrar hasar alsa bile ikinci can iğnesi reddedilir (healCharges === 0)
    const secondHeal = engine.handleHeal('r1', now);
    expect(secondHeal.ok).toBe(false);
    if (!secondHeal.ok) expect(secondHeal.error.code).toBe('INVALID_STATE');
    expect(engine.getPlayerState('r1')!.hp).toBe(100);
  });

  it('can yenileme 100 HP tavanını aşmaz, enjeksiyon sırasında ölümde iptal olur ve yeniden doğuşta 1 hak yenilenir (birikmez)', () => {
    // 1. 100 HP tavanı: 86 HP -> +50 yerine +14 eklenir (newHp: 100, healAmount: 14)
    let now = 20_000;
    const capEvents: MatchHealEvent[] = [];
    const capEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Tavan', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Atici', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onHeal: (ev) => capEvents.push(ev),
      },
    });
    capEngine.deploy('r1');
    capEngine.deploy('b1');
    now = stepSeconds(capEngine, 3.2, now);

    // b1 MPT-76 üst gövde (14 hasar) -> r1 hp = 86
    expect(
      capEngine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: -0.05 }, now)
    ).toBe(true);
    expect(capEngine.getPlayerState('r1')!.hp).toBe(86);

    expect(capEngine.handleHeal('r1', now).ok).toBe(true);
    now = stepSeconds(capEngine, 0.62, now);
    expect(capEngine.getPlayerState('r1')!.hp).toBe(100);
    expect(capEvents[1]).toEqual({
      playerId: 'r1',
      team: 'red',
      phase: 'complete',
      healAmount: 14,
      newHp: 100,
    });

    // 2. Enjeksiyon sırasında ölürse isHealing/healRemainingMs sıfırlanır, can eklenmez, yeniden doğuşta 1 hak geri gelir
    let dieNow = 30_000;
    const dieEvents: MatchHealEvent[] = [];
    const dieEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Yarali', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Bitirici', team: 'blue', weaponId: 'shotgun' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: dieNow,
      rng: () => 0.5,
      hooks: {
        onHeal: (ev) => dieEvents.push(ev),
      },
    });
    dieEngine.deploy('r1');
    dieEngine.deploy('b1');
    dieNow = stepSeconds(dieEngine, 3.2, dieNow);

    // 1 pompalı atışı (88 hasar) -> r1 12 HP
    expect(
      dieEngine.handleShoot('b1', { seq: 1, clientTimeMs: dieNow, yaw: 0, pitch: -0.12 }, dieNow)
    ).toBe(true);
    expect(dieEngine.getPlayerState('r1')!.hp).toBe(12);

    // r1 iğneyi başlatır, 200 ms sonra (600 ms dolmadan) b1 öldürür
    expect(dieEngine.handleHeal('r1', dieNow).ok).toBe(true);
    expect(dieEngine.getPlayerState('r1')!.isHealing).toBe(true);

    // Bomba atma / enjeksiyon beklemesi: 200 ms adım + 750 ms pompalı beklemesi olmadan önce 2. pompalı atabilmek için 500ms değil, ilk atıştan 750 ms sonra öldürelim:
    // Önce 550 ms bekle, sonra iğneyi başlat, 200 ms sonra (toplam 750 ms) b1 2. pompalıyı ateşlesin!
    let interruptNow = 40_000;
    const interruptEvents: MatchHealEvent[] = [];
    const interruptEngine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Yarali', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Bitirici', team: 'blue', weaponId: 'shotgun' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: interruptNow,
      rng: () => 0.5,
      hooks: {
        onHeal: (ev) => interruptEvents.push(ev),
      },
    });
    interruptEngine.deploy('r1');
    interruptEngine.deploy('b1');
    interruptNow = stepSeconds(interruptEngine, 3.2, interruptNow);

    expect(
      interruptEngine.handleShoot(
        'b1',
        { seq: 1, clientTimeMs: interruptNow, yaw: 0, pitch: -0.12 },
        interruptNow
      )
    ).toBe(true);
    expect(interruptEngine.getPlayerState('r1')!.hp).toBe(12);

    interruptNow = stepSeconds(interruptEngine, 0.55, interruptNow);
    expect(interruptEngine.handleHeal('r1', interruptNow).ok).toBe(true);
    expect(interruptEngine.getPlayerState('r1')!.isHealing).toBe(true);
    expect(interruptEngine.getPlayerState('r1')!.healCharges).toBe(0);

    // 250 ms sonra (enjeksiyon bitmesine 350 ms kala) b1 2. pompalı atışıyla r1'i öldürür
    interruptNow = stepSeconds(interruptEngine, 0.25, interruptNow);
    expect(
      interruptEngine.handleShoot(
        'b1',
        { seq: 2, clientTimeMs: interruptNow, yaw: 0, pitch: -0.12 },
        interruptNow
      )
    ).toBe(true);

    const deadR1 = interruptEngine.getPlayerState('r1')!;
    expect(deadR1.isAlive).toBe(false);
    expect(deadR1.hp).toBe(0);
    expect(deadR1.isHealing).toBe(false);
    expect(deadR1.healRemainingMs).toBe(0);

    // 600 ms geçse bile ölü oyuncuya can eklenmez ve 'complete' olayı yayınlanmaz
    interruptNow = stepSeconds(interruptEngine, 1.0, interruptNow);
    expect(interruptEngine.getPlayerState('r1')!.hp).toBe(0);
    expect(interruptEvents).toEqual([{ playerId: 'r1', team: 'red', phase: 'start' }]);

    // Kalan respawn süresi (4.1 sn) dolunca yeniden doğuşta healCharges tekrar 1 olur
    interruptNow = stepSeconds(interruptEngine, 4.2, interruptNow);
    const respawnedR1 = interruptEngine.getPlayerState('r1')!;
    expect(respawnedR1.isAlive).toBe(true);
    expect(respawnedR1.hp).toBe(100);
    expect(respawnedR1.healCharges).toBe(1);
    expect(respawnedR1.isHealing).toBe(false);
    expect(respawnedR1.healRemainingMs).toBe(0);

    // 3. Kullanılmadan ölününce de birikmez, yeniden doğuşta 1 kalır (dieEngine b1'i öldürelim)
    dieNow = stepSeconds(dieEngine, 1.0, dieNow);
    expect(dieEngine.getPlayerState('b1')!.healCharges).toBe(1);
    for (let i = 1; i <= 6; i += 1) {
      dieNow += 150;
      dieEngine.step(SERVER_TICK_DT, dieNow);
      dieEngine.handleShoot('r1', { seq: i, clientTimeMs: dieNow, yaw: Math.PI, pitch: 0 }, dieNow);
    }
    expect(dieEngine.getPlayerState('b1')!.isAlive).toBe(false);
    dieNow = stepSeconds(dieEngine, 5.1, dieNow);
    expect(dieEngine.getPlayerState('b1')!.isAlive).toBe(true);
    expect(dieEngine.getPlayerState('b1')!.healCharges).toBe(1);
  });
});

describe('v0.9.1 MPT-76 Denge (25/125, 9.0/sn) ve Sunucu Tarafı Hareketli Ateş Dağılımı', () => {
  it('Sarsılmaz MPT-76 25/125 cephane ile başlar, 9.0/sn atış hızı sınırını (~111 ms) uygular ve kısmi/tam reload ile 125 yedekten çeker', () => {
    let now = 50_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Tufekci', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Hedef', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(15),
      nowMs: now,
      rng: () => 0,
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    const initState = engine.getPlayerState('r1')!;
    expect(initState.ammo).toBe(25);
    expect(initState.reserveAmmo).toBe(150);
    expect(initState.pistolAmmo).toBe(7);
    expect(initState.pistolReserveAmmo).toBe(28);

    // 1. atış (25 -> 24)
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(24);

    // 9.0/sn (eski 9.5/sn'de ~105ms'de geçerdi!): 106 ms sonra reddedilir, 112 ms sonra kabul edilir
    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now + 106, yaw: 0, pitch: 0 }, now + 106)
    ).toBe(false);
    now += 112;
    engine.step(SERVER_TICK_DT, now);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.ammo).toBe(23);

    // Kısmi reload -> 25/148
    expect(engine.handleReload('r1', now).ok).toBe(true);
    now = stepSeconds(engine, WEAPONS.rifle.reloadSeconds + 0.05, now);
    expect(engine.getPlayerState('r1')!.isReloading).toBe(false);
    expect(engine.getPlayerState('r1')!.ammo).toBe(25);
    expect(engine.getPlayerState('r1')!.reserveAmmo).toBe(148);
  });

  it('MatchEngine handleShoot shooter yatay hızını (Math.hypot(vx, vz)) MPT-76 yayılımına uygular; diğer silahlar etkilenmez', () => {
    const shotAngleRad = (shot: MatchShotEvent, yaw: number, pitch: number): number => {
      const baseDir = getAimDirection(yaw, pitch);
      const end = shot.hits[0].endPoint;
      const dx = end.x - shot.origin.x;
      const dy = end.y - shot.origin.y;
      const dz = end.z - shot.origin.z;
      const len = Math.hypot(dx, dy, dz);
      const dot = (dx * baseDir.x + dy * baseDir.y + dz * baseDir.z) / len;
      return Math.acos(Math.max(-1, Math.min(1, dot)));
    };

    let now = 60_000;
    const shots: MatchShotEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'HareketliMpt', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'HareketliUzi', team: 'blue', weaponId: 'smg' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: [
        { id: 'r1', team: 'red', x: 0, y: 0, z: 0, yaw: 0 },
        { id: 'b1', team: 'blue', x: 0, y: 0, z: 20, yaw: Math.PI },
      ],
      nowMs: now,
      rng: () => 1,
      hooks: {
        onShot: (ev) => shots.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    let seq = 0;
    const stepInput = (
      playerId: string,
      input: {
        forward: number;
        strafe: number;
        walk?: boolean;
        crouch: boolean;
        jump: boolean;
        yaw: number;
      }
    ) => {
      engine.enqueueInput(playerId, {
        seq: ++seq,
        dt: SERVER_TICK_DT,
        forward: input.forward,
        strafe: input.strafe,
        sprint: false,
        walk: input.walk ?? false,
        crouch: input.crouch,
        jump: input.jump,
        ads: false,
        yaw: input.yaw,
        pitch: 0,
      });
      now += Math.round(SERVER_TICK_DT * 1000);
      engine.step(SERVER_TICK_DT, now);
    };

    // 1. MPT-76 ayakta sabit -> 0.006 rad (yaw = 0, -Z yönü: boş alana ateş)
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const standStillAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(standStillAngle).toBeCloseTo(0.006, 3);

    // 2. MPT-76 eğilip sabit -> 0.0045 rad
    now += 150;
    stepInput('r1', { forward: 0, strafe: 0, crouch: true, jump: false, yaw: 0 });
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const crouchStillAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(crouchStillAngle).toBeCloseTo(0.0045, 3);

    // 3. MPT-76 eğilip yürürken (2.8 m/s)
    now += 150;
    stepInput('r1', { forward: 0, strafe: 1, crouch: true, jump: false, yaw: 0 });
    expect(
      Math.hypot(engine.getPlayerState('r1')!.vx, engine.getPlayerState('r1')!.vz)
    ).toBeCloseTo(PLAYER_PHYSICS.crouchSpeed, 2);
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const crouchMoveAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(crouchMoveAngle).toBeCloseTo(
      computeEffectiveSpreadRad(WEAPONS.rifle, true, true, PLAYER_PHYSICS.crouchSpeed),
      3
    );

    // 4. MPT-76 tam hız yürürken (4.95 m/s) -> 0.02121 rad
    now += 150;
    stepInput('r1', { forward: 0, strafe: 1, walk: false, crouch: false, jump: false, yaw: 0 });
    expect(
      Math.hypot(engine.getPlayerState('r1')!.vx, engine.getPlayerState('r1')!.vz)
    ).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 2);
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const fullWalkAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(fullWalkAngle).toBeCloseTo(0.02121, 3);

    // 5. MPT-76 havada -> 0.032 rad
    now += 150;
    stepInput('r1', { forward: 0, strafe: 1, walk: false, crouch: false, jump: true, yaw: 0 });
    expect(engine.getPlayerState('r1')!.isGrounded).toBe(false);
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const airborneAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(airborneAngle).toBeCloseTo(0.032, 3);

    expect(crouchStillAngle).toBeLessThan(standStillAngle);
    expect(standStillAngle).toBeLessThan(crouchMoveAngle);
    expect(crouchMoveAngle).toBeLessThan(fullWalkAngle);
    expect(fullWalkAngle).toBeLessThan(airborneAngle);

    // 7. Tisaş M1911 tam hız yürürken hareketten etkilenmez; Kwc M11 Uzi (1.10x hız) yürürken 0.025935 rad (0.014 + 0.01085 * 1.10) dağılıma çıkar
    now = stepSeconds(engine, 1.0, now); // r1 yere insin
    expect(engine.getPlayerState('r1')!.isGrounded).toBe(true);
    expect(engine.switchSlot('r1', 'pistol').ok).toBe(true);
    stepInput('r1', { forward: 0, strafe: 1, crouch: false, jump: false, yaw: 0 });
    expect(
      engine.handleShoot('r1', { seq: ++seq, clientTimeMs: now, yaw: 0, pitch: 0 }, now)
    ).toBe(true);
    const pistolMovingAngle = shotAngleRad(shots[shots.length - 1], 0, 0);
    expect(pistolMovingAngle).toBeCloseTo(PISTOL_CONFIG.baseSpreadRad, 3);

    stepInput('b1', { forward: 0, strafe: 1, crouch: false, jump: false, yaw: Math.PI });
    expect(
      engine.handleShoot('b1', { seq: ++seq, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    const smgMovingAngle = shotAngleRad(shots[shots.length - 1], Math.PI, 0);
    const expectedSmgMovingSpread = computeEffectiveSpreadRad(
      WEAPONS.smg,
      false,
      true,
      PLAYER_PHYSICS.walkSpeed * WEAPONS.smg.moveSpeedMultiplier,
      false,
      false
    );
    expect(smgMovingAngle).toBeCloseTo(expectedSmgMovingSpread, 3);
  });

  it('v1.1.0 Yıkıcı Mod (shotgun_only) sunucu otoritesi: shotgun zorunlu, tabanca/bomba kilitli, bıçak ve can iğnesi aktif', () => {
    let now = 10_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      gameMode: 'shotgun_only',
      players: [
        { id: 'r1', nickname: 'Kirmizi', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Mavi', team: 'blue', weaponId: 'smg' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(2.0),
      nowMs: now,
      rng: () => 0.5,
    });

    // Başlangıçta rifle/smg verilse bile zorunlu shotgun, bomba 0, tabanca mermi 0
    const initialSnap = engine.getSnapshot(now);
    expect(initialSnap.gameMode).toBe('shotgun_only');
    for (const p of initialSnap.players) {
      expect(p.weaponId).toBe('shotgun');
      expect(p.grenades).toBe(0);
      expect(p.pistolAmmo).toBe(0);
      expect(p.pistolReserveAmmo).toBe(0);
    }

    // awaitingDeploy iken rifle/smg seçimi ve deploy reddedilir; shotgun kabul edilir
    const badSelect = engine.selectWeapon('r1', 'rifle');
    expect(badSelect.ok).toBe(false);
    if (!badSelect.ok) expect(badSelect.error.code).toBe('INVALID_WEAPON');

    const badDeploy = engine.deploy('r1', 'smg');
    expect(badDeploy.ok).toBe(false);
    if (!badDeploy.ok) expect(badDeploy.error.code).toBe('INVALID_WEAPON');

    expect(engine.deploy('r1', 'shotgun').ok).toBe(true);
    expect(engine.deploy('b1').ok).toBe(true);

    // Tabanca ve el bombası slot geçişi reddedilir
    const toPistol = engine.switchSlot('r1', 'pistol', now);
    expect(toPistol.ok).toBe(false);
    if (!toPistol.ok) expect(toPistol.error.code).toBe('INVALID_SLOT');

    const toGrenade = engine.switchSlot('r1', 'grenade', now);
    expect(toGrenade.ok).toBe(false);
    if (!toGrenade.ok) expect(toGrenade.error.code).toBe('INVALID_SLOT');

    // Bomba fırlatma doğrudan reddedilir
    expect(
      engine.handleThrowGrenade('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(false);

    // Doğuş koruması bitsin -> Bıçak (slot 3) ve Can İğnesi (Q) çalışır
    now = stepSeconds(engine, 3.2, now);
    expect(engine.switchSlot('r1', 'knife', now).ok).toBe(true);
    expect(
      engine.handleMelee('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('b1')!.hp).toBe(50);

    // Mavi oyuncu Can İğnesi (Q) ile +50 HP yeniler (50 -> 100 HP)
    expect(engine.handleHeal('b1', now).ok).toBe(true);
    now = stepSeconds(engine, 0.7, now);
    expect(engine.getPlayerState('b1')!.hp).toBe(100);

    // Kırmızı tekrar primary (shotgun) slotuna geçip Mavi'yi öldürür; Mavi yeniden doğduğunda yine shotgun + 0 bomba + 0 tabanca
    expect(engine.switchSlot('r1', 'primary', now).ok).toBe(true);
    expect(
      engine.handleShoot('r1', { seq: 3, clientTimeMs: now, yaw: Math.PI, pitch: -0.1 }, now)
    ).toBe(true);
    if (engine.getPlayerState('b1')!.isAlive) {
      now = stepSeconds(engine, 0.65, now);
      expect(
        engine.handleShoot('r1', { seq: 4, clientTimeMs: now, yaw: Math.PI, pitch: -0.1 }, now)
      ).toBe(true);
    }
    expect(engine.getPlayerState('b1')!.isAlive).toBe(false);

    // Ölüyken de rifle seçilemez
    expect(engine.selectWeapon('b1', 'rifle').ok).toBe(false);

    now = stepSeconds(engine, 5.2, now);
    const respawned = engine.getPlayerState('b1')!;
    expect(respawned.isAlive).toBe(true);
    expect(respawned.weaponId).toBe('shotgun');
    expect(respawned.grenades).toBe(0);
    expect(respawned.pistolAmmo).toBe(0);
    expect(respawned.pistolReserveAmmo).toBe(0);
    expect(respawned.healCharges).toBe(1);
  });
});

describe('v1.9.0 MatchEngine Otoriter Sprint/Stamina, Slide, Ateş/Melee/Bomba Kesmesi & Lag-Comp Hitbox', () => {
  it('handleShoot/handleMelee/handleThrowGrenade sprinti anında keser ama aktif slideı kesmez ve kaymada 0.95 m göz yüksekliği kullanır', () => {
    let now = 20_000;
    const shots: MatchShotEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Slider', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Target', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(12),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onShot: (ev) => shots.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    let seq = 0;
    // 1. Koşarken ateş -> sprint anında kesilir ve sprintSuppressRemaining = 0.22 sn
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
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(true);

    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.isSprinting).toBe(false);
    expect(engine.getPlayerState('r1')!.sprintSuppressRemaining).toBeCloseTo(
      PLAYER_PHYSICS.fireSprintSuppressSec,
      2
    );

    // Bastırma süresi bitsin (0.3 sn idle -> stamina/suppress yenilenmesi paket gelmeden ilerler)
    now = stepSeconds(engine, 0.3, now);
    expect(engine.getPlayerState('r1')!.sprintSuppressRemaining).toBe(0);

    // 2. Slide başlat -> kayarken ateş & bomba fırlatma kaymayı kesmez ve çıkış göz yüksekliği 0.95 m olur
    engine.enqueueInput('r1', {
      seq: ++seq,
      dt: SERVER_TICK_DT,
      forward: 0,
      strafe: 1,
      sprint: true,
      slide: true,
      crouch: false,
      jump: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const slidingState = engine.getPlayerState('r1')!;
    expect(slidingState.isSliding).toBe(true);
    expect(slidingState.slideKind).toBe('sprint');
    expect(slidingState.stamina).toBeLessThanOrEqual(80);
    expect(slidingState.slideRemainingSec).toBeGreaterThan(0.8);

    expect(
      engine.handleShoot('r1', { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.isSliding).toBe(true);
    expect(shots[shots.length - 1].origin.y).toBeCloseTo(
      PLAYER_PHYSICS.slidingEyeHeight,
      2
    );

    // Paket gelmeden (idleState) slide ilerleyip biter ve stamina delay sonrası yenilenir
    now = stepSeconds(engine, 2.8, now);
    const afterIdle = engine.getPlayerState('r1')!;
    expect(afterIdle.isSliding).toBe(false);
    expect(afterIdle.slideKind).toBe('none');
    expect(afterIdle.stamina).toBeGreaterThan(95);
    expect(afterIdle.slideCooldownRemaining).toBe(0);
  });

  it('v1.9.1 Q Can İğnesi 12 HP -> 100 HP Tam Dolum, 30 sn otomatik yenilenme ve ölüm/doğuşta sayaç sıfırlaması', () => {
    let now = 50_000;
    const healEvents: MatchHealEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Doktor', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Pompali', team: 'blue', weaponId: 'shotgun' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(4),
      nowMs: now,
      rng: () => 0.5,
      hooks: {
        onHeal: (ev) => healEvents.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // Doğuşta hazır: healCharges = 1, healRechargeRemainingMs = 0
    expect(engine.getPlayerState('r1')!.healCharges).toBe(1);
    expect(engine.getPlayerState('r1')!.healRechargeRemainingMs).toBe(0);

    // b1 pompalı (8x11 = 88 hasar) -> r1 12 HP
    expect(
      engine.handleShoot('b1', { seq: 1, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.hp).toBe(12);

    // Q iğne: 600 ms sonunda 12 HP -> 100 HP (+88 HP), 30 sn yenilenme başlar
    expect(engine.handleHeal('r1', now).ok).toBe(true);
    now = stepSeconds(engine, 0.6, now);
    const afterFullHeal = engine.getPlayerState('r1')!;
    expect(afterFullHeal.hp).toBe(100);
    expect(afterFullHeal.isHealing).toBe(false);
    expect(afterFullHeal.healCharges).toBe(0);
    expect(afterFullHeal.healRechargeRemainingMs).toBe(
      HEAL_INJECTOR_CONFIG.rechargeCooldownMs
    );
    expect(healEvents[1]).toEqual({
      playerId: 'r1',
      team: 'red',
      phase: 'complete',
      healAmount: 88,
      newHp: 100,
    });

    // 15 sn sonra yarı yenilenmiş, hâlâ healCharges === 0
    now = stepSeconds(engine, 15.0, now);
    const midRecharge = engine.getPlayerState('r1')!;
    expect(midRecharge.healCharges).toBe(0);
    expect(midRecharge.healRechargeRemainingMs).toBeGreaterThan(14_800);
    expect(midRecharge.healRechargeRemainingMs).toBeLessThan(15_200);

    // 15 sn daha (toplam 30 sn) -> healCharges otomatik 0 -> 1, healRechargeRemainingMs === 0
    now = stepSeconds(engine, 15.0, now);
    const recharged = engine.getPlayerState('r1')!;
    expect(recharged.healCharges).toBe(1);
    expect(recharged.healRechargeRemainingMs).toBe(0);

    // Tekrar hasar alıp ikinci kez Q kullanabilmeli -> yeni 30 sn sayaç başlar
    expect(
      engine.handleShoot('b1', { seq: 2, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now)
    ).toBe(true);
    expect(engine.getPlayerState('r1')!.hp).toBe(12);
    expect(engine.handleHeal('r1', now).ok).toBe(true);
    now = stepSeconds(engine, 0.65, now);
    expect(engine.getPlayerState('r1')!.hp).toBe(100);
    expect(engine.getPlayerState('r1')!.healCharges).toBe(0);
    expect(engine.getPlayerState('r1')!.healRechargeRemainingMs).toBeGreaterThan(29_000);

    // Yenilenme sürerken ölüm + yeniden doğuş -> anında healCharges = 1, healRechargeRemainingMs = 0
    expect(
      engine.handleShoot('b1', { seq: 3, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now)
    ).toBe(true);
    now = stepSeconds(engine, 0.75, now);
    expect(
      engine.handleShoot('b1', { seq: 4, clientTimeMs: now, yaw: 0, pitch: -0.12 }, now)
    ).toBe(true);
    const deadState = engine.getPlayerState('r1')!;
    expect(deadState.isAlive).toBe(false);
    expect(deadState.healRechargeRemainingMs).toBe(0);

    now = stepSeconds(engine, 5.1, now);
    const respawnedState = engine.getPlayerState('r1')!;
    expect(respawnedState.isAlive).toBe(true);
    expect(respawnedState.healCharges).toBe(1);
    expect(respawnedState.healRechargeRemainingMs).toBe(0);
  });

  it('v1.9.1 MatchEngine Walk-Slide (sprint: false + C -> slideKind: walk, 0.55 sn, 15 stamina) ve dururken no-op aktarımı', () => {
    let now = 60_000;
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Walker', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'Target', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(20),
      nowMs: now,
      rng: () => 0,
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // 1. Dururken slide: true -> no-op
    engine.enqueueInput('r1', {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 0,
      strafe: 0,
      sprint: false,
      slide: true,
      crouch: false,
      jump: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('r1')!.isSliding).toBe(false);
    expect(engine.getPlayerState('r1')!.slideKind).toBe('none');
    expect(engine.getPlayerState('r1')!.stamina).toBe(100);

    // 2. Yürürken (sprint: false) slide: true -> Walk-Slide (slideKind: 'walk', 15 stamina, ~0.55 sn)
    engine.enqueueInput('r1', {
      seq: 2,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      slide: true,
      crouch: false,
      jump: false,
      yaw: Math.PI,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    const walkSlideNet = engine.getPlayerState('r1')!;
    expect(walkSlideNet.isSliding).toBe(true);
    expect(walkSlideNet.slideKind).toBe('walk');
    expect(walkSlideNet.stamina).toBeCloseTo(85, 1);
    expect(walkSlideNet.slideRemainingSec).toBeLessThanOrEqual(
      PLAYER_PHYSICS.walkSlideDurationSec
    );

    const snap = engine.getSnapshot(now);
    const snapR1 = snap.players.find((p) => p.id === 'r1')!;
    expect(snapR1.slideKind).toBe('walk');

    // 0.65 sn sonra walk-slide tamamlanıp slideKind: 'none' olur
    now = stepSeconds(engine, 0.65, now);
    expect(engine.getPlayerState('r1')!.isSliding).toBe(false);
    expect(engine.getPlayerState('r1')!.slideKind).toBe('none');
  });

  it('kayan oyuncunun 1.25 m alçak hitboxı ve lag-comp kaydı ayakta kafa hizasından (1.62 m) gelen mermiyi ıskalar, 1.05 m hizasında kafa vurur', () => {
    let now = 30_000;
    const hitConfirms: MatchHitConfirmEvent[] = [];
    const engine = new MatchEngine({
      format: '1v1',
      endCondition: 'kills_10',
      players: [
        { id: 'r1', nickname: 'Shooter', team: 'red', weaponId: 'rifle' },
        { id: 'b1', nickname: 'SliderTarget', team: 'blue', weaponId: 'rifle' },
      ],
      colliders: OPEN_ARENA_COLLIDERS,
      spawnPoints: makeFaceToFaceSpawns(10),
      nowMs: now,
      rng: () => 0,
      hooks: {
        onHitConfirm: (_id, ev) => hitConfirms.push(ev),
      },
    });
    engine.deploy('r1');
    engine.deploy('b1');
    now = stepSeconds(engine, 3.2, now);

    // b1 kaymaya başlar (hitbox 1.25 m)
    engine.enqueueInput('b1', {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: true,
      slide: true,
      crouch: false,
      jump: false,
      yaw: 0,
      pitch: 0,
    });
    now += Math.round(SERVER_TICK_DT * 1000);
    engine.step(SERVER_TICK_DT, now);
    expect(engine.getPlayerState('b1')!.isSliding).toBe(true);

    // r1 yatay (pitch = 0, y = 1.62 m) ateş ederse kayan 1.25 m hitbox üstünden geçer (ıska!)
    expect(
      engine.handleShoot('r1', { seq: 1, clientTimeMs: now, yaw: Math.PI, pitch: 0 }, now)
    ).toBe(true);
    expect(hitConfirms).toHaveLength(0);

    // r1 kayan hedefin kafa yüksekliğine (y = 1.05 m) nişan alıp ateş edince kafa vuruşu (head) işlenir
    now += 150;
    const r1 = engine.getPlayerState('r1')!;
    const b1 = engine.getPlayerState('b1')!;
    const dist = Math.hypot(b1.x - r1.x, b1.z - r1.z);
    const pitchToSlideHead = Math.atan2(1.05 - PLAYER_PHYSICS.standingEyeHeight, dist);
    expect(
      engine.handleShoot(
        'r1',
        { seq: 2, clientTimeMs: now, yaw: Math.PI, pitch: pitchToSlideHead },
        now
      )
    ).toBe(true);
    expect(hitConfirms).toHaveLength(1);
    expect(hitConfirms[0].hitZone).toBe('head');
    expect(hitConfirms[0].isHeadshot).toBe(true);
  });
});
