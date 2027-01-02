import { describe, expect, it } from 'vitest';
import {
  ADS_ZOOM_FACTOR,
  APP_VERSION,
  AVM_MAP_COLLIDERS,
  AVM_MAP_MATERIAL_IDS,
  AVM_MATCH_FORMATS,
  COMBAT_SOURCES,
  DEFAULT_MATCH_END_CONDITION,
  DESERT_MAP_MATERIAL_IDS,
  EQUIPMENT_SLOTS,
  FIREARM_IDS,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  KNIFE_CONFIG,
  LARGE_FORMAT_END_CONDITIONS,
  MAP_MATERIAL_IDS,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  PISTOL_CONFIG,
  PLAYER_HIT_ZONES,
  PLAYER_PHYSICS,
  POLIGON_SPAWN,
  POLIGON_TARGETS,
  PORT_MAP_MATERIAL_IDS,
  RADAR_CONFIG,
  RATE_LIMITS,
  SERVER_TICK_DT,
  SMALL_FORMAT_END_CONDITIONS,
  SNOW_BASE_MAP_MATERIAL_IDS,
  SPAWN_POINTS,
  WEAPONS,
  aabbIntersects,
  calculateGrenadeDamage,
  calculateWeaponDamage,
  canStandUp,
  classifyPlayerHitZone,
  computeEffectiveSpreadRad,
  createThrownGrenadeState,
  evaluateSlideSpeed,
  generatePelletDirections,
  getAimDirection,
  getCombatSourceMeta,
  getDefaultEndConditionForFormat,
  getFirearmAdsZoomFactor,
  getFirearmConfig,
  getPlayerAABB,
  getPlayerEyeHeight,
  getPlayerHeight,
  getSupportedEndConditionsForFormat,
  isAvmSupportedMatchFormat,
  isFormatSupportedEndCondition,
  isMapSupportedMatchFormat,
  isValidCombatSourceId,
  isValidEquipmentSlot,
  isValidFirearmId,
  isValidGameMode,
  isValidMatchEndCondition,
  isValidMatchFormat,
  raycastAABB,
  raycastMap,
  raycastPlayerBox,
  sanitizePlayerInput,
  stepGrenadePhysics,
  stepPlayerPhysics,
  validateEndConditionForFormat,
  type AABB,
  type PlayerPhysicsState,
  type RadarConfig,
} from '@breakshooter/shared';

function makeStandingState(
  x: number,
  y: number,
  z: number,
  yaw = 0,
  overrides: Partial<PlayerPhysicsState> = {}
): PlayerPhysicsState {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    pitch: 0,
    isCrouching: false,
    isGrounded: true,
    moveSpeedMultiplier: 1.0,
    stamina: PLAYER_PHYSICS.maxStamina,
    sprintExhausted: false,
    staminaRegenDelayRemaining: 0,
    isSprinting: false,
    isSliding: false,
    slideKind: 'none',
    slideRemainingSec: 0,
    slideCooldownRemaining: 0,
    slideDirX: 0,
    slideDirZ: 0,
    sprintSuppressRemaining: 0,
    ...overrides,
  };
}

describe('AVM Harita Geometrisi, v1.9.1 Sabitleri ve Bütünlüğü', () => {
  it('tam olarak 58 benzersiz, çakışmasız, Z-simetrik AABB kutusu, 14 materyal grubu ve v1.9.1 sabitleri içerir', () => {
    expect(APP_VERSION).toBe('v1.9.1');
    expect(MATCH_FORMATS).toEqual(['1v1', '2v2', '4v4', '6v6']);
    expect(AVM_MATCH_FORMATS).toEqual(['1v1', '2v2']);
    expect(FORMAT_TEAM_CAPACITY).toEqual({
      '1v1': 1,
      '2v2': 2,
      '4v4': 4,
      '6v6': 6,
    });
    expect(MATCH_END_CONDITIONS).toEqual([
      'kills_10',
      'kills_25',
      'kills_50',
      'kills_75',
      'kills_100',
      'time_300',
      'time_600',
      'time_900',
      'time_1200',
      'time_1800',
      'flags_3',
      'flags_5',
    ]);
    expect(SMALL_FORMAT_END_CONDITIONS).toEqual([
      'kills_10',
      'kills_25',
      'time_300',
      'time_600',
    ]);
    expect(LARGE_FORMAT_END_CONDITIONS).toEqual([
      'kills_50',
      'kills_75',
      'kills_100',
      'time_600',
      'time_900',
      'time_1200',
      'time_1800',
    ]);
    expect(DEFAULT_MATCH_END_CONDITION).toBe('kills_25');
    expect(MATCH_END_CONFIG.kills_50).toEqual({
      id: 'kills_50',
      mode: 'kills',
      targetKills: 50,
      targetFlags: null,
      durationSeconds: null,
      label: '50 Öldürme',
      shortLabel: '50 Öld',
    });
    expect(MATCH_END_CONFIG.kills_75).toEqual({
      id: 'kills_75',
      mode: 'kills',
      targetKills: 75,
      targetFlags: null,
      durationSeconds: null,
      label: '75 Öldürme',
      shortLabel: '75 Öld',
    });
    expect(MATCH_END_CONFIG.kills_100).toEqual({
      id: 'kills_100',
      mode: 'kills',
      targetKills: 100,
      targetFlags: null,
      durationSeconds: null,
      label: '100 Öldürme',
      shortLabel: '100 Öld',
    });
    expect(MATCH_END_CONFIG.time_600.durationSeconds).toBe(600);
    expect(MATCH_END_CONFIG.time_600.label).toBe('10 Dakika');
    expect(MATCH_END_CONFIG.time_900).toEqual({
      id: 'time_900',
      mode: 'time',
      targetKills: null,
      targetFlags: null,
      durationSeconds: 900,
      label: '15 Dakika',
      shortLabel: '15 dk',
    });
    expect(MATCH_END_CONFIG.time_1200).toEqual({
      id: 'time_1200',
      mode: 'time',
      targetKills: null,
      targetFlags: null,
      durationSeconds: 1200,
      label: '20 Dakika',
      shortLabel: '20 dk',
    });
    expect(MATCH_END_CONFIG.time_1800).toEqual({
      id: 'time_1800',
      mode: 'time',
      targetKills: null,
      targetFlags: null,
      durationSeconds: 1800,
      label: '30 Dakika',
      shortLabel: '30 dk',
    });
    expect(MATCH_END_CONFIG.flags_3).toEqual({
      id: 'flags_3',
      mode: 'flags',
      targetKills: null,
      targetFlags: 3,
      durationSeconds: 900,
      label: '3 Bayrak',
      shortLabel: '3 Bayrak',
    });
    expect(MATCH_END_CONFIG.flags_5).toEqual({
      id: 'flags_5',
      mode: 'flags',
      targetKills: null,
      targetFlags: 5,
      durationSeconds: 1200,
      label: '5 Bayrak',
      shortLabel: '5 Bayrak',
    });
    expect(GAME_MODES).toEqual(['standard', 'shotgun_only', 'sniper_only']);
    expect(GAME_MODE_LABELS.shotgun_only).toBe('Pompalı Modu');
    expect(GAME_MODE_LABELS.sniper_only).toBe('Sniper Modu');
    expect(GAME_MODE_DESCRIPTIONS.shotgun_only).toContain('Beretta DT11');
    expect(GAME_MODE_DESCRIPTIONS.sniper_only).toContain('Barrett M82');
    expect(isValidMatchFormat('1v1')).toBe(true);
    expect(isValidMatchFormat('2v2')).toBe(true);
    expect(isValidMatchFormat('3v3')).toBe(false);
    expect(isValidMatchFormat('4v4')).toBe(true);
    expect(isValidMatchFormat('6v6')).toBe(true);
    expect(isValidMatchFormat('8v8')).toBe(false);
    expect(isAvmSupportedMatchFormat('1v1')).toBe(true);
    expect(isAvmSupportedMatchFormat('2v2')).toBe(true);
    expect(isAvmSupportedMatchFormat('4v4')).toBe(false);
    expect(isMapSupportedMatchFormat('avm_food_court', '2v2')).toBe(true);
    expect(isMapSupportedMatchFormat('avm_food_court', '4v4')).toBe(false);
    expect(isMapSupportedMatchFormat('abandoned_port', '6v6')).toBe(true);
    expect(isMapSupportedMatchFormat('abandoned_port', '2v2')).toBe(false);
    expect(isValidMatchEndCondition('kills_50')).toBe(true);
    expect(isValidMatchEndCondition('kills_75')).toBe(true);
    expect(isValidMatchEndCondition('kills_100')).toBe(true);
    expect(isValidMatchEndCondition('time_600')).toBe(true);
    expect(isValidMatchEndCondition('time_900')).toBe(true);
    expect(isValidMatchEndCondition('time_1200')).toBe(true);
    expect(isValidMatchEndCondition('time_1800')).toBe(true);
    expect(isValidMatchEndCondition('time_180')).toBe(false);
    expect(getSupportedEndConditionsForFormat('1v1')).toEqual(SMALL_FORMAT_END_CONDITIONS);
    expect(getSupportedEndConditionsForFormat('2v2')).toEqual(SMALL_FORMAT_END_CONDITIONS);
    expect(getSupportedEndConditionsForFormat('4v4')).toEqual(LARGE_FORMAT_END_CONDITIONS);
    expect(getSupportedEndConditionsForFormat('6v6')).toEqual(LARGE_FORMAT_END_CONDITIONS);
    expect(getDefaultEndConditionForFormat('1v1')).toBe('kills_25');
    expect(getDefaultEndConditionForFormat('2v2')).toBe('kills_25');
    expect(getDefaultEndConditionForFormat('4v4')).toBe('kills_50');
    expect(getDefaultEndConditionForFormat('6v6')).toBe('kills_50');
    expect(isFormatSupportedEndCondition('2v2', 'time_600')).toBe(true);
    expect(isFormatSupportedEndCondition('2v2', 'kills_50')).toBe(false);
    expect(isFormatSupportedEndCondition('2v2', 'time_1800')).toBe(false);
    expect(isFormatSupportedEndCondition('6v6', 'time_600')).toBe(true);
    expect(isFormatSupportedEndCondition('6v6', 'time_1800')).toBe(true);
    expect(isFormatSupportedEndCondition('6v6', 'kills_25')).toBe(false);
    expect(isFormatSupportedEndCondition('6v6', 'time_300')).toBe(false);
    expect(validateEndConditionForFormat('2v2', 'kills_25')).toEqual({
      valid: true,
      value: 'kills_25',
    });
    expect(validateEndConditionForFormat('2v2', 'kills_50')).toEqual({
      valid: false,
      value: 'kills_25',
      error: 'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.',
    });
    expect(validateEndConditionForFormat('6v6', 'time_1800')).toEqual({
      valid: true,
      value: 'time_1800',
    });
    expect(validateEndConditionForFormat('6v6', 'kills_10')).toEqual({
      valid: false,
      value: 'kills_50',
      error: 'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.',
    });
    expect(isValidGameMode('standard')).toBe(true);
    expect(isValidGameMode('shotgun_only')).toBe(true);
    expect(isValidGameMode('sniper_only')).toBe(true);
    expect(isValidGameMode('pistol_only')).toBe(false);
    expect(ADS_ZOOM_FACTOR).toBe(1.25);
    expect(EQUIPMENT_SLOTS).toEqual(['primary', 'pistol', 'knife', 'grenade']);
    expect(FIREARM_IDS).toEqual(['shotgun', 'rifle', 'smg', 'sniper', 'pistol']);
    expect(isValidEquipmentSlot('pistol')).toBe(true);
    expect(isValidCombatSourceId('pistol')).toBe(true);
    expect(isValidFirearmId('pistol')).toBe(true);
    expect(isValidFirearmId('knife')).toBe(false);

    expect(PLAYER_HIT_ZONES).toEqual({
      standing: {
        lowerMaxY: 0.8,
        upperMaxY: 1.42,
      },
      crouching: {
        lowerMaxY: 0.45,
        upperMaxY: 0.9,
      },
    });

    expect(KNIFE_CONFIG.damage).toBe(50);
    expect(KNIFE_CONFIG.rangeMeters).toBe(2.3);
    expect(KNIFE_CONFIG.cooldownMs).toBe(625);
    expect(KNIFE_CONFIG.moveSpeedMultiplier).toBe(1.2);

    expect(GRENADE_CONFIG.maxCarry).toBe(1);
    expect(GRENADE_CONFIG.refillOnRespawn).toBe(true);
    expect(GRENADE_CONFIG.poligonRegenSeconds).toBe(0);
    expect(GRENADE_CONFIG.throwSpeed).toBe(24.5);
    expect(GRENADE_CONFIG.throwUpwardBoost).toBe(4.1);
    expect(GRENADE_CONFIG.maxDamage).toBe(50);
    expect(GRENADE_CONFIG.minDamage).toBe(8);
    expect(GRENADE_CONFIG.fullDamageRadiusMeters).toBe(2.0);
    expect(GRENADE_CONFIG.blastRadiusMeters).toBe(8.0);
    expect(GRENADE_CONFIG.fuseSeconds).toBe(2.0);

    expect(HEAL_INJECTOR_CONFIG).toEqual({
      id: 'heal_injector',
      name: 'Can İğnesi',
      shortName: 'İğne',
      maxCarry: 1,
      refillOnRespawn: true,
      healAmount: 100,
      useDurationMs: 600,
      rechargeCooldownMs: 30000,
      poligonResetDelayMs: 30000,
    });
    expect(RATE_LIMITS.healMaxPerSecond).toBe(4);
    expect(RATE_LIMITS.healBurst).toBe(3);

    expect(PLAYER_PHYSICS.walkSpeed).toBe(4.95);
    expect(PLAYER_PHYSICS.sprintSpeedMultiplier).toBe(1.25);
    expect(PLAYER_PHYSICS.sprintSpeed).toBe(6.1875);
    expect(PLAYER_PHYSICS.crouchSpeed).toBe(2.8);
    expect(PLAYER_PHYSICS.slidingHeight).toBe(1.25);
    expect(PLAYER_PHYSICS.slidingEyeHeight).toBe(0.95);
    expect(PLAYER_PHYSICS.staminaDrainPerSec).toBeCloseTo(100 / 6, 8);
    expect(PLAYER_PHYSICS.staminaRegenPerSec).toBe(25);
    expect(PLAYER_PHYSICS.staminaRegenDelaySec).toBe(0.8);
    expect(PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold).toBe(20);
    expect(PLAYER_PHYSICS.slideDurationSec).toBe(0.9);
    expect(PLAYER_PHYSICS.slideStartSpeed).toBe(8.0);
    expect(PLAYER_PHYSICS.slideEndSpeed).toBe(2.4);
    expect(PLAYER_PHYSICS.slideStaminaCost).toBe(20);
    expect(PLAYER_PHYSICS.walkSlideDurationSec).toBe(0.55);
    expect(PLAYER_PHYSICS.walkSlideStartSpeed).toBe(6.2);
    expect(PLAYER_PHYSICS.walkSlideEndSpeed).toBe(2.2);
    expect(PLAYER_PHYSICS.walkSlideStaminaCost).toBe(15);
    expect(PLAYER_PHYSICS.slideCooldownSec).toBe(0.8);
    expect(PLAYER_PHYSICS.slideCancelGraceSec).toBe(0.12);
    expect(PLAYER_PHYSICS.fireSprintSuppressSec).toBe(0.22);
    expect(PLAYER_PHYSICS.adsMoveSpeedMultiplier).toBe(0.8);
    expect(PLAYER_PHYSICS.maxStepHeight).toBe(0.36);
    expect(PLAYER_PHYSICS.spawnProtectionSeconds).toBe(3.0);

    expect(WEAPONS.shotgun.adsZoomFactor).toBe(1.1);
    expect(WEAPONS.shotgun.moveSpeedMultiplier).toBe(1.15);
    expect(WEAPONS.shotgun.damagePerPellet).toBe(11);
    expect(WEAPONS.shotgun.pellets).toBe(8);
    expect(WEAPONS.shotgun.fireRatePerSec).toBe(1.75);
    expect(WEAPONS.shotgun.magazineSize).toBe(6);
    expect(WEAPONS.shotgun.reserveAmmo).toBe(36);
    expect(WEAPONS.shotgun.reloadSeconds).toBe(1.6);
    expect(WEAPONS.shotgun.baseSpreadRad).toBe(0.052);
    expect(WEAPONS.shotgun.falloffStartMeters).toBe(20);
    expect(WEAPONS.shotgun.falloffEndMeters).toBe(42);
    expect(WEAPONS.shotgun.minDamageRatio).toBe(0.42);
    expect(WEAPONS.shotgun.zoneDamage).toBeUndefined();
    expect(WEAPONS.shotgun.moveSpreadRad).toBeUndefined();

    expect(WEAPONS.rifle.adsZoomFactor).toBe(1.25);
    expect(WEAPONS.rifle.damagePerPellet).toBe(14);
    expect(WEAPONS.rifle.fireRatePerSec).toBe(9.0);
    expect(WEAPONS.rifle.magazineSize).toBe(25);
    expect(WEAPONS.rifle.reserveAmmo).toBe(150);
    expect(WEAPONS.rifle.moveSpreadRad).toBe(0.01521);
    expect(WEAPONS.rifle.zoneDamage).toEqual({ head: 19, upper: 14, lower: 11 });

    expect(WEAPONS.smg.adsZoomFactor).toBe(1.2);
    expect(WEAPONS.smg.damagePerPellet).toBe(12);
    expect(WEAPONS.smg.fireRatePerSec).toBe(11.4);
    expect(WEAPONS.smg.magazineSize).toBe(32);
    expect(WEAPONS.smg.reserveAmmo).toBe(192);
    expect(WEAPONS.smg.moveSpreadRad).toBe(0.01085);
    expect(WEAPONS.smg.zoneDamage).toEqual({ head: 16, upper: 12, lower: 10 });

    expect(WEAPONS.sniper.damagePerPellet).toBe(70);
    expect(WEAPONS.sniper.zoneDamage).toEqual({ head: 100, upper: 70, lower: 60 });
    expect(WEAPONS.sniper.magazineSize).toBe(5);
    expect(WEAPONS.sniper.reserveAmmo).toBe(30);
    expect(WEAPONS.sniper.moveSpeedMultiplier).toBe(0.75);

    expect(PISTOL_CONFIG).toEqual({
      id: 'pistol',
      typeLabel: 'Tabanca',
      name: 'Tisaş M1911',
      shortName: 'M1911',
      damagePerPellet: 12,
      zoneDamage: { head: 16, upper: 12, lower: 10 },
      pellets: 1,
      fireRatePerSec: 4.5,
      semiAuto: true,
      magazineSize: 7,
      reserveAmmo: 28,
      reloadSeconds: 1.35,
      moveSpeedMultiplier: 1.15,
      adsZoomFactor: 1.15,
      baseSpreadRad: 0.008,
      airSpreadMultiplier: 2.6,
      falloffStartMeters: 18,
      falloffEndMeters: 42,
      minDamageRatio: 0.72,
      maxRangeMeters: 65,
    });
    expect(PISTOL_CONFIG.moveSpreadRad).toBeUndefined();

    expect(getFirearmConfig('pistol')).toBe(PISTOL_CONFIG);
    expect(getFirearmConfig('rifle')).toBe(WEAPONS.rifle);
    expect(getFirearmAdsZoomFactor('shotgun', 'primary')).toBe(1.1);
    expect(getFirearmAdsZoomFactor('rifle', 'primary')).toBe(1.25);
    expect(getFirearmAdsZoomFactor('smg', 'primary')).toBe(1.2);
    expect(getFirearmAdsZoomFactor('rifle', 'pistol')).toBe(1.15);
    expect(getFirearmAdsZoomFactor('rifle', 'knife')).toBe(1.0);
    expect(getFirearmAdsZoomFactor('rifle', 'grenade')).toBe(1.0);

    expect(COMBAT_SOURCES.pistol.name).toBe('Tisaş M1911');
    expect(getCombatSourceMeta('pistol').shortName).toBe('M1911');
    expect(COMBAT_SOURCES.knife.name).toBe('Taktik Bıçak');
    expect(getCombatSourceMeta('grenade').name).toBe('El Bombası');
    expect(getCombatSourceMeta('shotgun').name).toBe('Beretta DT11');
    expect(COMBAT_SOURCES.smg.name).toBe('Kwc M11 Uzi');
    expect(getCombatSourceMeta('smg').shortName).toBe('Kwc M11 Uzi');
    expect(AVM_MAP_COLLIDERS).toHaveLength(58);

    const ids = new Set<string>();
    const materials = new Set<string>();
    const coverLowBoxes = AVM_MAP_COLLIDERS.filter((b) => b.category === 'cover_low');
    const coverMedBoxes = AVM_MAP_COLLIDERS.filter((b) => b.category === 'cover_med');

    expect(coverLowBoxes).toHaveLength(8);
    expect(coverMedBoxes).toHaveLength(12);

    for (const box of coverLowBoxes) {
      expect(box.minY).toBe(0);
      expect(box.maxY).toBe(0.78);
    }

    for (const box of coverMedBoxes) {
      expect(box.minY).toBe(0);
      expect(box.maxY).toBe(0.88);
    }

    const fountainBase = AVM_MAP_COLLIDERS.find((b) => b.id === 'atrium_fountain_base')!;
    const fountainSpire = AVM_MAP_COLLIDERS.find((b) => b.id === 'atrium_fountain_spire')!;
    expect(fountainBase.maxY).toBe(0.88);
    expect(fountainSpire.minY).toBe(0.88);
    expect(fountainSpire.maxY).toBe(1.72);

    for (const box of AVM_MAP_COLLIDERS) {
      expect(ids.has(box.id)).toBe(false);
      ids.add(box.id);
      materials.add(box.material);
      expect(box.minX).toBeLessThan(box.maxX);
      expect(box.minY).toBeLessThan(box.maxY);
      expect(box.minZ).toBeLessThan(box.maxZ);
    }

    expect(materials.size).toBe(14);
    expect(AVM_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(PORT_MAP_MATERIAL_IDS).toHaveLength(22);
    expect(DESERT_MAP_MATERIAL_IDS).toHaveLength(13);
    expect(SNOW_BASE_MAP_MATERIAL_IDS).toHaveLength(14);
    expect(MAP_MATERIAL_IDS).toHaveLength(63);
    for (const mat of AVM_MAP_MATERIAL_IDS) {
      expect(materials.has(mat)).toBe(true);
      expect(MAP_MATERIAL_IDS).toContain(mat);
    }

    // 58 kutu arasında sıfır iç hacim çakışması (Z-fighting / çarpışma çakışması yok)
    for (let i = 0; i < AVM_MAP_COLLIDERS.length; i += 1) {
      for (let j = i + 1; j < AVM_MAP_COLLIDERS.length; j += 1) {
        expect(
          aabbIntersects(AVM_MAP_COLLIDERS[i], AVM_MAP_COLLIDERS[j]),
          `Overlap detected: ${AVM_MAP_COLLIDERS[i].id} <-> ${AVM_MAP_COLLIDERS[j].id}`
        ).toBe(false);
      }
    }

    // %100 Z <-> -Z ayna simetrisi
    for (const box of AVM_MAP_COLLIDERS) {
      const mirrorExists = AVM_MAP_COLLIDERS.some(
        (other) =>
          Math.abs(other.minX - box.minX) < 1e-6 &&
          Math.abs(other.maxX - box.maxX) < 1e-6 &&
          Math.abs(other.minY - box.minY) < 1e-6 &&
          Math.abs(other.maxY - box.maxY) < 1e-6 &&
          Math.abs(other.minZ - -box.maxZ) < 1e-6 &&
          Math.abs(other.maxZ - -box.minZ) < 1e-6
      );
      expect(mirrorExists, `Missing Z-mirror for ${box.id}`).toBe(true);
    }
  });

  it('v0.9.1 RADAR_CONFIG taktik mini harita sabitleri pozitif ve beklenen değerlerdedir', () => {
    const config: Readonly<RadarConfig> = RADAR_CONFIG;
    expect(config.rangeMeters).toBeGreaterThan(0);
    expect(config.enemyRevealDurationMs).toBeGreaterThan(0);
    expect(config.grenadePingDurationMs).toBeGreaterThan(0);
    expect(config).toEqual({
      rangeMeters: 20,
      enemyRevealDurationMs: 2500,
      grenadePingDurationMs: 1200,
    });
  });

  it('8 takım doğuş noktası (4v4) ve 12 Poligon hedefi çakışmasız, simetrik ve >= 6.0m aralıklıdır', () => {
    expect(SPAWN_POINTS).toHaveLength(8);
    const redSpawns = SPAWN_POINTS.filter((s) => s.team === 'red');
    const blueSpawns = SPAWN_POINTS.filter((s) => s.team === 'blue');
    expect(redSpawns).toHaveLength(4);
    expect(blueSpawns).toHaveLength(4);

    // Takım içi minimum 6.00m aralık
    for (const group of [redSpawns, blueSpawns]) {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const dist = Math.hypot(group[i].x - group[j].x, group[i].z - group[j].z);
          expect(dist).toBeGreaterThanOrEqual(6.0 - 1e-6);
        }
      }
    }

    // Z <-> -Z simetrisi (red_i <-> blue_i)
    for (let i = 0; i < 4; i += 1) {
      expect(redSpawns[i].x).toBe(blueSpawns[i].x);
      expect(redSpawns[i].z).toBe(-blueSpawns[i].z);
    }

    for (const sp of SPAWN_POINTS) {
      const box = getPlayerAABB(sp.x, sp.y + 0.001, sp.z, false);
      for (const collider of AVM_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Spawn ${sp.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }

    const poligonStartBox = getPlayerAABB(
      POLIGON_SPAWN.x,
      POLIGON_SPAWN.y + 0.001,
      POLIGON_SPAWN.z,
      false
    );
    for (const collider of AVM_MAP_COLLIDERS) {
      expect(aabbIntersects(poligonStartBox, collider)).toBe(false);
    }

    expect(POLIGON_TARGETS).toHaveLength(12);
    for (const target of POLIGON_TARGETS) {
      expect(target.maxHp).toBe(100);
      const box = getPlayerAABB(
        target.x,
        target.y + 0.001,
        target.z,
        target.stance === 'crouching'
      );
      for (const collider of AVM_MAP_COLLIDERS) {
        expect(
          aabbIntersects(box, collider),
          `Poligon target ${target.id} intersects ${collider.id}`
        ).toBe(false);
      }
    }
  });

  it('arenadan (Z ∈ [-12,+12], X ∈ [-17.5,+17.5]) 8 doğuş noktasına doğrudan görüş hattı (LOS) sıfırdır', () => {
    const eyeY = getPlayerEyeHeight(false);
    const hw = PLAYER_PHYSICS.halfWidth;
    const cornerOffsets = [
      { dx: 0, dz: 0 },
      { dx: -hw, dz: -hw },
      { dx: hw, dz: -hw },
      { dx: -hw, dz: hw },
      { dx: hw, dz: hw },
    ];

    for (let ax = -17.5; ax <= 17.5; ax += 1.0) {
      for (let az = -12.0; az <= 12.0; az += 1.0) {
        const standBox = getPlayerAABB(ax, 0.01, az, false);
        const insideCollider = AVM_MAP_COLLIDERS.some((c) => aabbIntersects(standBox, c));
        if (insideCollider) continue;

        const origin = { x: ax, y: eyeY, z: az };
        for (const sp of SPAWN_POINTS) {
          for (const off of cornerOffsets) {
            const tx = sp.x + off.dx;
            const tz = sp.z + off.dz;
            const vx = tx - origin.x;
            const vz = tz - origin.z;
            const dist = Math.hypot(vx, vz);
            const dir = { x: vx / dist, y: 0, z: vz / dist };

            const wallHit = raycastMap(origin, dir, dist - 0.05, AVM_MAP_COLLIDERS);
            expect(
              wallHit,
              `LOS leak from (${ax},${az}) to ${sp.id} offset (${off.dx},${off.dz})`
            ).not.toBeNull();
          }
        }
      }
    }
  });
});

describe('3D Oyuncu Fiziği (Eğilme, Tavan Altı, Zıplama, Fıskiye 2. Zıplama, v1.9.0 Sprint/Slide, AABB Kayma)', () => {
  it('eğilme boy ve göz yüksekliğini düşürür; sprint hız artışı vermez ve stamina harcanmaz', () => {
    expect(getPlayerHeight(false)).toBe(1.8);
    expect(getPlayerEyeHeight(false)).toBe(1.62);
    expect(getPlayerHeight(true)).toBe(1.25);
    expect(getPlayerEyeHeight(true)).toBe(1.06);

    const start = makeStandingState(0, 0, -10, Math.PI); // +Z yönüne bakar
    const crouchedSprint = stepPlayerPhysics(
      start,
      { forward: 1, strafe: 0, sprint: true, crouch: true, jump: false, yaw: Math.PI, pitch: 0 },
      SERVER_TICK_DT,
      AVM_MAP_COLLIDERS
    );

    expect(crouchedSprint.isCrouching).toBe(true);
    expect(Math.abs(crouchedSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.crouchSpeed, 3);
    expect(crouchedSprint.stamina).toBe(PLAYER_PHYSICS.maxStamina);
    expect(crouchedSprint.sprintExhausted).toBe(false);

    // v1.9.0: ayakta sprint: true -> 6.1875 m/s hızlı koşma ve stamina düşüşü
    const standingSprint = stepPlayerPhysics(
      start,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, yaw: Math.PI, pitch: 0 },
      SERVER_TICK_DT,
      AVM_MAP_COLLIDERS
    );
    expect(standingSprint.isCrouching).toBe(false);
    expect(standingSprint.isSprinting).toBe(true);
    expect(Math.abs(standingSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 3);
    expect(standingSprint.stamina).toBeCloseTo(
      PLAYER_PHYSICS.maxStamina - PLAYER_PHYSICS.staminaDrainPerSec * SERVER_TICK_DT,
      4
    );
    expect(standingSprint.sprintExhausted).toBe(false);
  });

  it('alçak tavan altında eğilen oyuncu tavan altından çıkmadan ayağa kalkamaz', () => {
    const lowCeilingColliders: AABB[] = [
      { minX: -10, maxX: 10, minY: -0.5, maxY: 0, minZ: -10, maxZ: 10 },
      { minX: -2, maxX: 2, minY: 1.5, maxY: 2.2, minZ: -2, maxZ: 2 },
    ];

    let state = makeStandingState(0, 0, 0, 0, { isCrouching: true });
    expect(canStandUp(0, 0, 0, lowCeilingColliders)).toBe(false);

    state = stepPlayerPhysics(
      state,
      { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowCeilingColliders
    );
    expect(state.isCrouching).toBe(true);

    for (let i = 0; i < 60; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        lowCeilingColliders
      );
    }
    expect(state.z).toBeLessThan(-2.35);
    expect(state.isCrouching).toBe(false);
  });

  it('v0.2 harita yüksekliklerinde hem 0.78m bank hem 0.88m çiçeklik üstüne tek zıplamayla çıkılabilir', () => {
    // 0.78m bank: atrium_bench_w_n -> X:[-5.2..-3.2], Y:[0..0.78], Z:[-9.5..-8.5]
    let benchState = makeStandingState(-4.2, 0, -10.2, Math.PI);
    let landedOnBench = false;

    for (let tick = 0; tick < 60; tick += 1) {
      benchState = stepPlayerPhysics(
        benchState,
        {
          forward: benchState.z < -9.0 ? 1 : 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (benchState.isGrounded && Math.abs(benchState.y - 0.78) < 0.01) {
        landedOnBench = true;
        break;
      }
    }
    expect(landedOnBench).toBe(true);
    expect(benchState.z).toBeGreaterThan(-9.5);
    expect(benchState.z).toBeLessThan(-8.5);

    // Tam ileri basılı tutulursa 0.78m bank tek zıplamayla üstünden atlanarak karşıya geçilebilir
    let vaultState = makeStandingState(-4.2, 0, -10.2, Math.PI);
    for (let tick = 0; tick < 60; tick += 1) {
      vaultState = stepPlayerPhysics(
        vaultState,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
    }
    expect(vaultState.isGrounded).toBe(true);
    expect(vaultState.z).toBeGreaterThan(-8.5);

    // 0.88m çiçeklik: atrium_planter_c_n -> X:[-1.6..1.6], Y:[0..0.88], Z:[-6.8..-5.8]
    let planterState = makeStandingState(0, 0, -7.5, Math.PI);
    let landedOnPlanter = false;

    for (let tick = 0; tick < 60; tick += 1) {
      planterState = stepPlayerPhysics(
        planterState,
        {
          forward: planterState.z < -6.3 ? 1 : 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (planterState.isGrounded && Math.abs(planterState.y - 0.88) < 0.01) {
        landedOnPlanter = true;
        break;
      }
    }
    expect(landedOnPlanter).toBe(true);
    expect(planterState.z).toBeGreaterThan(-6.8);
    expect(planterState.z).toBeLessThan(-5.8);
  });

  it('merkezi fıskiyede 1. zıplamayla tabana (0.88m), 2. zıplamayla kule tepesine (1.72m) çıkılabilir', () => {
    // atrium_fountain_base: X:[-2.2..2.2], Y:[0..0.88], Z:[-2.2..2.2]
    // atrium_fountain_spire: X:[-0.9..0.9], Y:[0.88..1.72], Z:[-0.9..0.9]
    let state = makeStandingState(0, 0, -2.9, Math.PI); // +Z yönüne bakar
    let landedOnBase = false;

    for (let tick = 0; tick < 60; tick += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (state.isGrounded && Math.abs(state.y - 0.88) < 0.01) {
        landedOnBase = true;
        break;
      }
    }
    expect(landedOnBase).toBe(true);
    expect(state.z).toBeGreaterThan(-2.2);
    expect(state.z).toBeLessThan(-0.9);

    // 2. zıplama: fıskiye tabanından (0.88m) fıskiye kulesi tepesine (1.72m)
    let landedOnSpire = false;
    for (let tick = 0; tick < 60; tick += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: tick === 0,
          yaw: Math.PI,
          pitch: 0,
        },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
      if (state.isGrounded && Math.abs(state.y - 1.72) < 0.01) {
        landedOnSpire = true;
        break;
      }
    }
    expect(landedOnSpire).toBe(true);
    expect(state.z).toBeGreaterThan(-0.9);
    expect(state.z).toBeLessThan(0.9);
  });

  it('v1.9.1 Omnimovement Sprint & Stamina: 6.0 sn (360 tick) kesintisiz sprint 100 -> 0 tüketir, exhausted kilitler, 0.8 sn gecikme sonrası %20 eşiğinde açılır ve 4.0 sn tam dolar', () => {
    const openFloor: AABB[] = [
      { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
    ];

    let state = makeStandingState(0, 0, 0, 0);

    // 3.0 sn (180 tick) sprint -> stamina 50, hız 6.1875 m/s
    for (let i = 0; i < 180; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.isSprinting).toBe(true);
    expect(Math.hypot(state.vx, state.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 4);
    expect(state.stamina).toBeCloseTo(50, 1);
    expect(state.sprintExhausted).toBe(false);

    // 3.0 sn daha (toplam 6.0 sn = 360 tick) sprint -> stamina 0, sprintExhausted true, walkSpeed'e düşer
    for (let i = 0; i < 180; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(0, 3);
    expect(state.sprintExhausted).toBe(true);
    expect(state.isSprinting).toBe(false);
    expect(state.staminaRegenDelayRemaining).toBeCloseTo(
      PLAYER_PHYSICS.staminaRegenDelaySec,
      2
    );

    // İlk 0.75 sn (45 tick): regen delay henüz bitmedi -> stamina 0, sprint açılmaz
    for (let i = 0; i < 45; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(0, 3);
    expect(state.sprintExhausted).toBe(true);
    expect(state.isSprinting).toBe(false);
    expect(Math.hypot(state.vx, state.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 4);

    // Toplam 1.40 sn (39 tick daha) -> delay bitti, ~15 stamina doldu ama %20 altında olduğu için hâlâ exhausted!
    for (let i = 0; i < 39; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeGreaterThan(10);
    expect(state.stamina).toBeLessThan(20);
    expect(state.sprintExhausted).toBe(true);

    // 0.30 sn daha (18 tick) -> stamina >= 20 -> sprintExhausted false!
    for (let i = 0; i < 18; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 1,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeGreaterThanOrEqual(
      PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold
    );
    expect(state.sprintExhausted).toBe(false);

    // 4.0 sn dinlenme -> stamina 100
    for (let i = 0; i < 240; i += 1) {
      state = stepPlayerPhysics(
        state,
        {
          forward: 0,
          strafe: 0,
          sprint: false,
          crouch: false,
          jump: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(state.stamina).toBeCloseTo(PLAYER_PHYSICS.maxStamina, 3);
  });

  it('duvara çapraz yürürken AABB eksen kayması çalışır ve duvardan geçilmez', () => {
    let state = makeStandingState(17.4, 0, -13.0, 0);

    for (let i = 0; i < 30; i += 1) {
      state = stepPlayerPhysics(
        state,
        { forward: 1, strafe: 1, sprint: false, crouch: false, jump: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        AVM_MAP_COLLIDERS
      );
    }

    expect(state.x).toBeCloseTo(18.0 - PLAYER_PHYSICS.halfWidth, 3);
    expect(state.z).toBeLessThan(-14.5);
  });

  it('v0.4 ADS (ads: true) yürüyüş/eğilmede -%20 hız düşüşü uygular, sprinti kilitler ve stamina dolumunu sürdürür', () => {
    const openFloor: AABB[] = [
      { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
    ];

    // sanitizePlayerInput ads bayrağını güvenli biçimde boolean'a çevirir
    const sanitizedAds = sanitizePlayerInput({
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      ads: true,
      yaw: 0,
      pitch: 0,
    });
    expect(sanitizedAds?.ads).toBe(true);

    const sanitizedNoAds = sanitizePlayerInput({
      seq: 2,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: false,
      crouch: false,
      jump: false,
      yaw: 0,
      pitch: 0,
    });
    expect(sanitizedNoAds?.ads).toBe(false);

    // 1. Ayakta yürürken ADS -> walkSpeed * 0.80 (4.4 m/s)
    const walkAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(walkAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // 2. Eğilirken ADS -> crouchSpeed * 0.80 (2.4 m/s)
    const crouchAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: true,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(crouchAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.crouchSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // 3. Sprint basılıyken ADS -> walkSpeed * 0.80 (4.4 m/s), stamina her zaman 100 ve sprintExhausted false
    let sprintAdsState = makeStandingState(0, 0, 0, 0);
    for (let i = 0; i < 60; i += 1) {
      sprintAdsState = stepPlayerPhysics(
        sprintAdsState,
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          ads: true,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(Math.abs(sprintAdsState.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
    expect(sprintAdsState.stamina).toBe(PLAYER_PHYSICS.maxStamina);
    expect(sprintAdsState.sprintExhausted).toBe(false);

    // 4. Tabanca hız çarpanı (1.15) + ADS (0.80) birlikte çarpılır
    const pistolAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, {
        moveSpeedMultiplier: PISTOL_CONFIG.moveSpeedMultiplier,
      }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(pistolAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        PISTOL_CONFIG.moveSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );

    // 5. v1.9.0 Barrett M82 (sniper) hız çarpanı (0.75) -> normal yürüyüş 3.7125 m/s, ADS 2.97 m/s
    const sniperWalk = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, {
        moveSpeedMultiplier: WEAPONS.sniper.moveSpeedMultiplier,
      }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: false,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(sniperWalk.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed * 0.75, 4);
    expect(Math.abs(sniperWalk.vz)).toBeCloseTo(3.7125, 4);

    const sniperAds = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, {
        moveSpeedMultiplier: WEAPONS.sniper.moveSpeedMultiplier,
      }),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        crouch: false,
        jump: false,
        ads: true,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.abs(sniperAds.vz)).toBeCloseTo(
      PLAYER_PHYSICS.walkSpeed *
        WEAPONS.sniper.moveSpeedMultiplier *
        PLAYER_PHYSICS.adsMoveSpeedMultiplier,
      4
    );
    expect(Math.abs(sniperAds.vz)).toBeCloseTo(2.97, 4);
  });

  it('v1.9.0 Omnimovement Sprint: tüm 8 yönde 6.1875 m/s, eski walk: true yoksayılır ve ateş/ADS sprinti anında keser', () => {
    const openFloor: AABB[] = [
      { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
    ];

    // 1. Tüm 8 yönde (W, S, A, D, W+A, W+D, S+A, S+D) sprint: true -> 6.1875 m/s
    const directions: Array<{ forward: number; strafe: number }> = [
      { forward: 1, strafe: 0 },
      { forward: -1, strafe: 0 },
      { forward: 0, strafe: -1 },
      { forward: 0, strafe: 1 },
      { forward: 1, strafe: -1 },
      { forward: 1, strafe: 1 },
      { forward: -1, strafe: -1 },
      { forward: -1, strafe: 1 },
    ];
    for (const move of directions) {
      const sp = stepPlayerPhysics(
        makeStandingState(0, 0, 0, 0),
        {
          forward: move.forward,
          strafe: move.strafe,
          sprint: true,
          walk: true,
          crouch: false,
          jump: false,
          ads: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
      expect(sp.isSprinting).toBe(true);
      expect(Math.hypot(sp.vx, sp.vz)).toBeCloseTo(PLAYER_PHYSICS.sprintSpeed, 4);
      expect(sp.stamina).toBeLessThan(PLAYER_PHYSICS.maxStamina);
    }

    // 2. Eski walk: true gönderilse bile yavaş yürüme yok -> normal walkSpeed (4.95 m/s)
    const legacyWalk = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        walk: true,
        crouch: false,
        jump: false,
        ads: false,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(Math.hypot(legacyWalk.vx, legacyWalk.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 4);

    // 3. firing: true sprint'i anında keser ve 0.22 sn bastırma uygular
    const firingSprint = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isSprinting: true }),
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        crouch: false,
        jump: false,
        firing: true,
        ads: false,
        yaw: 0,
        pitch: 0,
      },
      SERVER_TICK_DT,
      openFloor
    );
    expect(firingSprint.isSprinting).toBe(false);
    expect(firingSprint.sprintSuppressRemaining).toBeCloseTo(
      PLAYER_PHYSICS.fireSprintSuppressSec,
      4
    );
    expect(Math.hypot(firingSprint.vx, firingSprint.vz)).toBeCloseTo(PLAYER_PHYSICS.walkSpeed, 4);

    // 4. Silah çarpanları sprint hızıyla çarpılır (Tabanca 1.15, Bıçak 1.20, SMG 1.10, Sniper 0.75)
    for (const mult of [
      WEAPONS.smg.moveSpeedMultiplier,
      PISTOL_CONFIG.moveSpeedMultiplier,
      KNIFE_CONFIG.moveSpeedMultiplier,
      WEAPONS.sniper.moveSpeedMultiplier,
    ]) {
      const spWeapon = stepPlayerPhysics(
        makeStandingState(0, 0, 0, 0, { moveSpeedMultiplier: mult }),
        {
          forward: 1,
          strafe: 0,
          sprint: true,
          crouch: false,
          jump: false,
          ads: false,
          yaw: 0,
          pitch: 0,
        },
        SERVER_TICK_DT,
        openFloor
      );
      expect(Math.hypot(spWeapon.vx, spWeapon.vz)).toBeCloseTo(
        PLAYER_PHYSICS.sprintSpeed * mult,
        4
      );
    }
  });

  it('v1.9.0 sanitizePlayerInput strict boolean doğrulaması (sprint, slide, ads, firing yalnızca true kabul edilir; walk her zaman false)', () => {
    const base = {
      seq: 1,
      dt: SERVER_TICK_DT,
      forward: 1,
      strafe: 0,
      sprint: true,
      crouch: false,
      jump: false,
      yaw: 0,
      pitch: 0,
    };

    const strictRejected = sanitizePlayerInput({
      ...base,
      ads: 'false' as unknown as boolean,
      walk: true,
      sprint: 'true' as unknown as boolean,
      slide: 'true' as unknown as boolean,
      firing: 1 as unknown as boolean,
    });
    expect(strictRejected?.ads).toBe(false);
    expect(strictRejected?.walk).toBe(false);
    expect(strictRejected?.sprint).toBe(false);
    expect(strictRejected?.slide).toBe(false);
    expect(strictRejected?.firing).toBe(false);

    const strictValid = sanitizePlayerInput({
      ...base,
      ads: true,
      walk: true,
      sprint: true,
      slide: true,
      firing: true,
    });
    expect(strictValid?.ads).toBe(true);
    expect(strictValid?.walk).toBe(false);
    expect(strictValid?.sprint).toBe(true);
    expect(strictValid?.slide).toBe(true);
    expect(strictValid?.firing).toBe(true);

    expect(sanitizePlayerInput({ ...base, ads: undefined, slide: undefined })?.ads).toBe(false);
    expect(sanitizePlayerInput({ ...base, ads: undefined, slide: undefined })?.slide).toBe(false);
    expect(sanitizePlayerInput({ ...base, ads: 'true' as unknown as boolean })?.ads).toBe(false);
    expect(sanitizePlayerInput({ ...base, ads: 1 as unknown as boolean })?.ads).toBe(false);
    expect(sanitizePlayerInput({ ...base, slide: {} as unknown as boolean })?.slide).toBe(false);
    expect(sanitizePlayerInput({ ...base, ads: [] as unknown as boolean })?.ads).toBe(false);
  });
});

describe('Havada Atış Dağılımı (airSpreadMultiplier) ve Raycast', () => {
  it('havadayken (isGrounded === false) tüm silahların dağılımı artar ve eğilme indirimi uygulanmaz', () => {
    const baseDir = getAimDirection(0, 0);
    // rng = 1 -> açı 2π (cos=1, sin=0), radialFraction = sqrt(1) = 1 -> maksimum yayılım açısı
    const maxRng = () => 1;

    const angleOf = (dir: { x: number; y: number; z: number }) =>
      Math.acos(Math.max(-1, Math.min(1, dir.x * baseDir.x + dir.y * baseDir.y + dir.z * baseDir.z)));

    // Sarsılmaz MPT-76: yerde 0.006 rad, havada min 0.032 rad (eğilse bile!)
    const [rifleGround] = generatePelletDirections(baseDir, WEAPONS.rifle, false, true, maxRng);
    const [rifleAir] = generatePelletDirections(baseDir, WEAPONS.rifle, false, false, maxRng);
    const [rifleAirCrouch] = generatePelletDirections(baseDir, WEAPONS.rifle, true, false, maxRng);
    expect(angleOf(rifleGround)).toBeCloseTo(WEAPONS.rifle.baseSpreadRad, 4);
    expect(angleOf(rifleAir)).toBeCloseTo(0.032, 4);
    expect(angleOf(rifleAirCrouch)).toBeCloseTo(0.032, 4);

    // Kwc M11 Uzi: yerde 0.014 rad, havada 0.014 * 2.8 = 0.0392 rad
    const [smgGround] = generatePelletDirections(baseDir, WEAPONS.smg, false, true, maxRng);
    const [smgAir] = generatePelletDirections(baseDir, WEAPONS.smg, true, false, maxRng);
    expect(angleOf(smgGround)).toBeCloseTo(WEAPONS.smg.baseSpreadRad, 4);
    expect(angleOf(smgAir)).toBeCloseTo(
      WEAPONS.smg.baseSpreadRad * WEAPONS.smg.airSpreadMultiplier,
      4
    );

    // Beretta DT11: 8 saçma, havada 1.45x daha geniş halka
    const shotgunGround = generatePelletDirections(baseDir, WEAPONS.shotgun, false, true, maxRng);
    const shotgunAir = generatePelletDirections(baseDir, WEAPONS.shotgun, true, false, maxRng);
    expect(shotgunGround).toHaveLength(8);
    expect(shotgunAir).toHaveLength(8);
    expect(angleOf(shotgunAir[1])).toBeCloseTo(
      WEAPONS.shotgun.baseSpreadRad * WEAPONS.shotgun.airSpreadMultiplier,
      3
    );
    expect(angleOf(shotgunAir[1])).toBeGreaterThan(angleOf(shotgunGround[1]) * 1.4);

    // Tisaş M1911: yerde 0.008 rad, eğilmede 0.006 rad, havada 0.008 * 2.6 = 0.0208 rad (eğilme indirimi yok)
    const [pistolGround] = generatePelletDirections(baseDir, PISTOL_CONFIG, false, true, maxRng);
    const [pistolCrouch] = generatePelletDirections(baseDir, PISTOL_CONFIG, true, true, maxRng);
    const [pistolAir] = generatePelletDirections(baseDir, PISTOL_CONFIG, true, false, maxRng);
    expect(angleOf(pistolGround)).toBeCloseTo(PISTOL_CONFIG.baseSpreadRad, 4);
    expect(angleOf(pistolCrouch)).toBeCloseTo(PISTOL_CONFIG.baseSpreadRad * 0.75, 4);
    expect(angleOf(pistolAir)).toBeCloseTo(
      PISTOL_CONFIG.baseSpreadRad * PISTOL_CONFIG.airSpreadMultiplier,
      4
    );

    // v0.7 bölgesel hasar ve mesafe düşüşü:
    // Tisaş M1911: kafa 16, üst 12, alt 10; falloff 18m..42m (min 0.72)
    expect(calculateWeaponDamage(PISTOL_CONFIG, 5)).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 18, 'head')).toBe(16);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 18, 'upper')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 18, 'lower')).toBe(10);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 30, 'head')).toBe(14);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 30, 'upper')).toBe(10);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 30, 'lower')).toBe(9);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'head')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'upper')).toBe(9);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'lower')).toBe(7);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 65, 'upper')).toBe(9);
  });

  it('v0.9.1 computeEffectiveSpreadRad ve generatePelletDirections MPT-76 yürüyüş dağılımı sıralamasını ve diğer silahların etkilenmemesini doğrular', () => {
    const baseDir = getAimDirection(0, 0);
    const maxRng = () => 1;
    const angleOf = (dir: { x: number; y: number; z: number }) =>
      Math.acos(Math.max(-1, Math.min(1, dir.x * baseDir.x + dir.y * baseDir.y + dir.z * baseDir.z)));

    // Sarsılmaz MPT-76 efektif dağılım değerleri (v1.9.0 walkSpeed = 4.95, crouchSpeed = 2.8, speedRatio tavanı 1.15)
    const rifleCrouchStill = computeEffectiveSpreadRad(WEAPONS.rifle, true, true, 0);
    const rifleStandStill = computeEffectiveSpreadRad(WEAPONS.rifle, false, true, 0);
    const rifleDeadzone = computeEffectiveSpreadRad(WEAPONS.rifle, false, true, 0.14);
    const rifleCrouchMove = computeEffectiveSpreadRad(
      WEAPONS.rifle,
      true,
      true,
      PLAYER_PHYSICS.crouchSpeed
    );
    const rifleFullWalk = computeEffectiveSpreadRad(
      WEAPONS.rifle,
      false,
      true,
      PLAYER_PHYSICS.walkSpeed
    );
    const rifleOverCap = computeEffectiveSpreadRad(WEAPONS.rifle, false, true, 8.5);
    const rifleSlide = computeEffectiveSpreadRad(
      WEAPONS.rifle,
      true,
      true,
      PLAYER_PHYSICS.walkSpeed,
      false,
      true
    );
    const rifleAirborne = computeEffectiveSpreadRad(
      WEAPONS.rifle,
      false,
      false,
      PLAYER_PHYSICS.walkSpeed
    );
    const rifleAirCrouch = computeEffectiveSpreadRad(
      WEAPONS.rifle,
      true,
      false,
      PLAYER_PHYSICS.walkSpeed
    );

    expect(rifleCrouchStill).toBeCloseTo(0.0045, 6);
    expect(rifleStandStill).toBeCloseTo(0.006, 6);
    expect(rifleDeadzone).toBeCloseTo(0.006, 6);
    expect(rifleCrouchMove).toBeCloseTo(0.0045 + 0.01521 * (2.8 / 4.95) * 0.75, 6);
    expect(rifleFullWalk).toBeCloseTo(0.02121, 6);
    expect(rifleOverCap).toBeCloseTo(0.006 + 0.01521 * 1.15, 6);
    // Kayarken (isSliding = true) çömelme %25 isabet bonusu uygulanmaz
    expect(rifleSlide).toBeCloseTo(rifleFullWalk, 6);
    expect(rifleAirborne).toBeCloseTo(0.032, 6);
    expect(rifleAirCrouch).toBeCloseTo(0.032, 6);

    // Negatif veya NaN hız güvenli şekilde 0 sayılır
    expect(computeEffectiveSpreadRad(WEAPONS.rifle, false, true, -3)).toBeCloseTo(0.006, 6);
    expect(computeEffectiveSpreadRad(WEAPONS.rifle, false, true, Number.NaN)).toBeCloseTo(0.006, 6);

    // Sıkı sıralama: eğilip sabit < ayakta sabit < eğilip yürüyüş < tam hız yürüyüş < üst hız tavanı < hava
    expect(rifleCrouchStill).toBeLessThan(rifleStandStill);
    expect(rifleStandStill).toBeLessThan(rifleCrouchMove);
    expect(rifleCrouchMove).toBeLessThan(rifleFullWalk);
    expect(rifleFullWalk).toBeLessThan(rifleOverCap);
    expect(rifleOverCap).toBeLessThan(rifleAirborne);

    // generatePelletDirections geriye dönük uyumluluk ve yatay hız yayılımı
    const [pDefault] = generatePelletDirections(baseDir, WEAPONS.rifle, false, true, maxRng);
    const [pCrouchMove] = generatePelletDirections(
      baseDir,
      WEAPONS.rifle,
      true,
      true,
      maxRng,
      PLAYER_PHYSICS.crouchSpeed
    );
    const [pFullWalk] = generatePelletDirections(
      baseDir,
      WEAPONS.rifle,
      false,
      true,
      maxRng,
      PLAYER_PHYSICS.walkSpeed
    );
    const [pAir] = generatePelletDirections(
      baseDir,
      WEAPONS.rifle,
      false,
      false,
      maxRng,
      PLAYER_PHYSICS.walkSpeed
    );
    expect(angleOf(pDefault)).toBeCloseTo(0.006, 4);
    expect(angleOf(pCrouchMove)).toBeCloseTo(rifleCrouchMove, 4);
    expect(angleOf(pFullWalk)).toBeCloseTo(0.02121, 4);
    expect(angleOf(pAir)).toBeCloseTo(0.032, 4);

    // Kwc M11 Uzi yürürken moveSpreadRad (0.01085) uygular: tam hızda 0.014 + 0.01085 = 0.02485 rad (1.775x)
    const smgStandStill = computeEffectiveSpreadRad(WEAPONS.smg, false, true, 0);
    const smgFullWalk = computeEffectiveSpreadRad(
      WEAPONS.smg,
      false,
      true,
      PLAYER_PHYSICS.walkSpeed
    );
    const smgCrouchMove = computeEffectiveSpreadRad(
      WEAPONS.smg,
      true,
      true,
      PLAYER_PHYSICS.crouchSpeed
    );
    expect(smgStandStill).toBeCloseTo(0.014, 6);
    expect(smgFullWalk).toBeCloseTo(0.02485, 6);
    expect(smgFullWalk / smgStandStill).toBeCloseTo(1.775, 4);
    expect(smgCrouchMove).toBeCloseTo(0.014 * 0.75 + 0.01085 * (2.8 / 4.95) * 0.75, 6);

    const [smgMovingPellet] = generatePelletDirections(
      baseDir,
      WEAPONS.smg,
      false,
      true,
      maxRng,
      PLAYER_PHYSICS.walkSpeed
    );
    expect(angleOf(smgMovingPellet)).toBeCloseTo(0.02485, 4);

    // Diğer silahlar (shotgun, pistol) yatay hızdan etkilenmez
    for (const otherWeapon of [WEAPONS.shotgun, PISTOL_CONFIG]) {
      expect(computeEffectiveSpreadRad(otherWeapon, false, true, 0)).toBeCloseTo(
        otherWeapon.baseSpreadRad,
        6
      );
      expect(
        computeEffectiveSpreadRad(otherWeapon, false, true, PLAYER_PHYSICS.sprintSpeed)
      ).toBeCloseTo(otherWeapon.baseSpreadRad, 6);
      expect(
        computeEffectiveSpreadRad(otherWeapon, false, true, PLAYER_PHYSICS.walkSpeed)
      ).toBeCloseTo(otherWeapon.baseSpreadRad, 6);
      expect(
        computeEffectiveSpreadRad(otherWeapon, true, true, PLAYER_PHYSICS.crouchSpeed)
      ).toBeCloseTo(otherWeapon.baseSpreadRad * 0.75, 6);

      const stationaryPellets = generatePelletDirections(baseDir, otherWeapon, false, true, maxRng, 0);
      const movingPellets = generatePelletDirections(
        baseDir,
        otherWeapon,
        false,
        true,
        maxRng,
        PLAYER_PHYSICS.walkSpeed
      );
      expect(angleOf(movingPellets[movingPellets.length - 1])).toBeCloseTo(
        angleOf(stationaryPellets[stationaryPellets.length - 1]),
        6
      );
    }
  });

  it('v0.6 classifyPlayerHitZone ayakta ve eğilirken tüm sınır değerlerini doğru sınıflar', () => {
    // Ayakta (playerBaseY = 0): [0.00, 0.80) lower, [0.80, 1.42) upper, [1.42, 1.80] head
    expect(classifyPlayerHitZone(0.0, 0, false)).toBe('lower');
    expect(classifyPlayerHitZone(0.4, 0, false)).toBe('lower');
    expect(classifyPlayerHitZone(0.799, 0, false)).toBe('lower');
    expect(classifyPlayerHitZone(0.8, 0, false)).toBe('upper');
    expect(classifyPlayerHitZone(1.1, 0, false)).toBe('upper');
    expect(classifyPlayerHitZone(1.419, 0, false)).toBe('upper');
    expect(classifyPlayerHitZone(1.42, 0, false)).toBe('head');
    expect(classifyPlayerHitZone(1.62, 0, false)).toBe('head');
    expect(classifyPlayerHitZone(1.8, 0, false)).toBe('head');

    // Eğilirken (playerBaseY = 0): [0.00, 0.45) lower, [0.45, 0.90) upper, [0.90, 1.25] head
    expect(classifyPlayerHitZone(0.0, 0, true)).toBe('lower');
    expect(classifyPlayerHitZone(0.449, 0, true)).toBe('lower');
    expect(classifyPlayerHitZone(0.45, 0, true)).toBe('upper');
    expect(classifyPlayerHitZone(0.899, 0, true)).toBe('upper');
    expect(classifyPlayerHitZone(0.9, 0, true)).toBe('head');
    expect(classifyPlayerHitZone(1.06, 0, true)).toBe('head');
    expect(classifyPlayerHitZone(1.25, 0, true)).toBe('head');

    // Yüksek platformda (ör. fıskiye tepesi y = 1.72) göreli yükseklik kayması
    expect(classifyPlayerHitZone(1.72 + 0.799, 1.72, false)).toBe('lower');
    expect(classifyPlayerHitZone(1.72 + 0.8, 1.72, false)).toBe('upper');
    expect(classifyPlayerHitZone(1.72 + 1.42, 1.72, false)).toBe('head');
    expect(classifyPlayerHitZone(1.72 + 0.449, 1.72, true)).toBe('lower');
    expect(classifyPlayerHitZone(1.72 + 0.45, 1.72, true)).toBe('upper');
    expect(classifyPlayerHitZone(1.72 + 0.9, 1.72, true)).toBe('head');
  });

  it('v0.7 calculateWeaponDamage 4 silah için bölgesel taban hasarlarını ve mesafe falloff formülünü doğrular', () => {
    // Sarsılmaz MPT-76: head 19, upper 14, lower 11; falloff 30m..55m (min 0.85)
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'head')).toBe(19);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'upper')).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10, 'lower')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.rifle, 10)).toBe(14);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55, 'head')).toBe(16);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55, 'upper')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.rifle, 55, 'lower')).toBe(9);

    // Kwc M11 Uzi: head 16, upper 12, lower 10; falloff 16m..34m (min 0.75)
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'head')).toBe(16);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'upper')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 10, 'lower')).toBe(10);
    expect(calculateWeaponDamage(WEAPONS.smg, 10)).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 34, 'head')).toBe(12);
    expect(calculateWeaponDamage(WEAPONS.smg, 34, 'upper')).toBe(9);
    expect(calculateWeaponDamage(WEAPONS.smg, 34, 'lower')).toBe(8);

    // Tisaş M1911: head 16, upper 12, lower 10; falloff 18m..42m (min 0.72)
    expect(calculateWeaponDamage(PISTOL_CONFIG, 10, 'head')).toBe(16);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 10, 'upper')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 10, 'lower')).toBe(10);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'head')).toBe(12);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'upper')).toBe(9);
    expect(calculateWeaponDamage(PISTOL_CONFIG, 42, 'lower')).toBe(7);

    // Beretta DT11 (v1.9.1): zoneDamage tanımsız -> 0-20m: 11, 25.5m: 9, 31m: 8, 36.5m: 6, 42m+: 5
    expect(calculateWeaponDamage(WEAPONS.shotgun, 5, 'head')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'upper')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20, 'lower')).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 20)).toBe(11);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 25.5)).toBe(9);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 31, 'head')).toBe(8);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 36.5, 'head')).toBe(6);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 42, 'head')).toBe(5);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 42, 'upper')).toBe(5);
    expect(calculateWeaponDamage(WEAPONS.shotgun, 42, 'lower')).toBe(5);

    // Barrett M82: head 100, upper 70, lower 60; falloff 55m..80m (min 0.95)
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'head')).toBe(100);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'upper')).toBe(70);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20, 'lower')).toBe(60);
    expect(calculateWeaponDamage(WEAPONS.sniper, 20)).toBe(70);
    expect(calculateWeaponDamage(WEAPONS.sniper, 80, 'head')).toBe(95);
    expect(calculateWeaponDamage(WEAPONS.sniper, 80, 'upper')).toBe(67);
    expect(calculateWeaponDamage(WEAPONS.sniper, 80, 'lower')).toBe(57);
  });

  it('duvar arkasına saklanan oyuncuyu harita raycast engeller', () => {
    const shooterEye = { x: 0, y: getPlayerEyeHeight(false), z: -18.0 };
    const targetPos = { x: 0, y: 0, z: -14.0 };
    const dir = getAimDirection(Math.PI, 0);

    const wallHit = raycastMap(shooterEye, dir, 65, AVM_MAP_COLLIDERS);
    const targetHit = raycastPlayerBox(shooterEye, dir, 65, targetPos, false);

    expect(wallHit).not.toBeNull();
    expect(targetHit).not.toBeNull();
    expect(wallHit!.distance).toBeLessThan(targetHit!.distance);

    const occludedTargetHit = raycastPlayerBox(
      shooterEye,
      dir,
      wallHit!.distance,
      targetPos,
      false
    );
    expect(occludedTargetHit).toBeNull();
  });

  it('0.88m orta siper alt gövde atışlarını engellerken eğilen/ayakta göz hizasından nişana izin verir', () => {
    // atrium_planter_c_n: X:[-1.6..1.6], Y:[0..0.88], Z:[-6.8..-5.8]
    const lowBodyRay = { x: 0, y: 0.7, z: -9.0 };
    const dir = getAimDirection(Math.PI, 0);
    const wallHit = raycastMap(lowBodyRay, dir, 10, AVM_MAP_COLLIDERS);
    expect(wallHit).not.toBeNull();
    expect(wallHit!.colliderId).toBe('atrium_planter_c_n');

    // Eğilmiş göz (1.06m > 0.88m) ve ayakta göz (1.62m > 0.88m) siper üstünden geçer
    const crouchEyeClear = raycastMap(
      { x: 0, y: getPlayerEyeHeight(true), z: -9.0 },
      dir,
      4.0,
      AVM_MAP_COLLIDERS
    );
    expect(crouchEyeClear).toBeNull();
  });

  it('raycastAABB yüzey normalini doğru döndürür', () => {
    const box: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 4, maxZ: 6 };
    const hit = raycastAABB({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.distance).toBeCloseTo(4, 5);
    expect(hit!.normal).toEqual({ x: 0, y: 0, z: -1 });
  });
});

describe('El Bombası Fiziği (stepGrenadePhysics) ve Hasar Düşüşü (calculateGrenadeDamage)', () => {
  it('calculateGrenadeDamage <= 2.0m tam 50, 2.0–8.0m doğrusal düşüş (min 8) ve > 8.0m 0 döndürür', () => {
    expect(calculateGrenadeDamage(0)).toBe(50);
    expect(calculateGrenadeDamage(1.5)).toBe(50);
    expect(calculateGrenadeDamage(2.0)).toBe(50);
    expect(calculateGrenadeDamage(5.0)).toBe(29);
    expect(calculateGrenadeDamage(8.0)).toBe(8);
    expect(calculateGrenadeDamage(8.001)).toBe(0);
    expect(calculateGrenadeDamage(12)).toBe(0);
  });

  it('v0.9.1 düz atış 24.5 m/s ve 4.1 m/s yükselişle ilk düşüşte ~17.0 m (+%24) gider ve düz/+15° atışta 6.0 m tavana çarpmaz', () => {
    const floorAndCeiling: AABB[] = [
      {
        minX: -100,
        maxX: 100,
        minY: -0.5,
        maxY: 0,
        minZ: -100,
        maxZ: 100,
      },
      {
        minX: -100,
        maxX: 100,
        minY: 6.0,
        maxY: 6.5,
        minZ: -100,
        maxZ: 100,
      },
    ];

    // 1. Düz atış (pitch = 0, eyeHeight = 1.62 m)
    const flatInit = createThrownGrenadeState({ x: 0, y: 1.62, z: 0 }, 0, 0, floorAndCeiling);
    expect(Math.hypot(flatInit.vx, flatInit.vz)).toBeCloseTo(24.5, 5);
    expect(flatInit.vy).toBeCloseTo(4.1, 5);

    let flatGrenade = flatInit;
    let firstBounceDistance: number | null = null;
    let flatMaxY = flatInit.y;
    let flatHitCeiling = false;

    for (let i = 0; i < 120; i += 1) {
      const prevVy = flatGrenade.vy;
      flatGrenade = stepGrenadePhysics(flatGrenade, SERVER_TICK_DT, floorAndCeiling);
      flatMaxY = Math.max(flatMaxY, flatGrenade.y);
      if (prevVy > 0 && flatGrenade.vy < 0 && flatGrenade.y > 5.0) {
        flatHitCeiling = true;
      }
      if (firstBounceDistance === null && prevVy < 0 && flatGrenade.vy >= 0) {
        firstBounceDistance = Math.abs(flatGrenade.z - flatInit.z);
      }
    }

    expect(firstBounceDistance).not.toBeNull();
    // İlk düşüş mesafesi ~17.0 m (eski ~13.75 m -> +%24)
    expect(firstBounceDistance!).toBeGreaterThan(16.4);
    expect(firstBounceDistance!).toBeLessThan(17.7);
    expect(flatMaxY).toBeCloseTo(2.09, 1);
    expect(flatHitCeiling).toBe(false);
    // 2 saniye sonunda toplam menzil v0.6'daki 23 m'yi belirgin aşar
    expect(Math.abs(flatGrenade.z - flatInit.z)).toBeGreaterThan(26.5);

    // 2. Normal +15° yukarı atışta da 6.0 m tavana çarpmaz (y_max ~ 4.77 m)
    const pitch15 = (15 * Math.PI) / 180;
    const highInit = createThrownGrenadeState(
      { x: 0, y: 1.62, z: 0 },
      0,
      pitch15,
      floorAndCeiling
    );
    let highGrenade = highInit;
    let highMaxY = highInit.y;
    let highHitCeiling = false;

    for (let i = 0; i < 120; i += 1) {
      const prevVy = highGrenade.vy;
      highGrenade = stepGrenadePhysics(highGrenade, SERVER_TICK_DT, floorAndCeiling);
      highMaxY = Math.max(highMaxY, highGrenade.y);
      if (prevVy > 0 && highGrenade.vy < 0 && highGrenade.y > 5.2) {
        highHitCeiling = true;
      }
    }

    expect(highHitCeiling).toBe(false);
    expect(highMaxY).toBeGreaterThan(4.4);
    expect(highMaxY).toBeLessThan(5.2);
  });

  it('stepGrenadePhysics duvar, tavan ve zemin sekmesini restitution=0.42 ve sürtünmeyle uygular, duvardan geçmez', () => {
    // 1. Duvar sekmesi: doğu duvarına (minX = 18.0, açık koridor z = -5.0) doğru fırlat
    let wallGrenade = createThrownGrenadeState(
      { x: 16.5, y: 1.62, z: -5.0 },
      -Math.PI / 2, // +X yönü
      0,
      AVM_MAP_COLLIDERS
    );
    expect(wallGrenade.vx).toBeCloseTo(GRENADE_CONFIG.throwSpeed, 5);

    let bouncedBack = false;
    for (let i = 0; i < 120; i += 1) {
      wallGrenade = stepGrenadePhysics(wallGrenade, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
      expect(wallGrenade.x).toBeLessThanOrEqual(18.0 - GRENADE_CONFIG.radiusMeters + 1e-4);
      if (wallGrenade.vx < 0) {
        bouncedBack = true;
      }
    }
    expect(bouncedBack).toBe(true);
    expect(wallGrenade.y).toBeCloseTo(GRENADE_CONFIG.radiusMeters, 2);

    // 2. Duvara yapışık oyuncunun gözünden (shell_wall_e önünde z = -5.0) fırlatıldığında duvar içine gömülmez
    const tightSpawn = createThrownGrenadeState(
      { x: 17.64, y: 1.62, z: -5.0 },
      -Math.PI / 2,
      0,
      AVM_MAP_COLLIDERS
    );
    const r = GRENADE_CONFIG.radiusMeters;
    const spawnBox: AABB = {
      minX: tightSpawn.x - r,
      maxX: tightSpawn.x + r,
      minY: tightSpawn.y - r,
      maxY: tightSpawn.y + r,
      minZ: tightSpawn.z - r,
      maxZ: tightSpawn.z + r,
    };
    for (const box of AVM_MAP_COLLIDERS) {
      expect(aabbIntersects(spawnBox, box)).toBe(false);
    }

    // 3. Tavan sekmesi: yukarı fırlatıldığında 6.0m tavandan seker
    let ceilingGrenade = createThrownGrenadeState(
      { x: 0, y: 1.62, z: -10 },
      0,
      PLAYER_PHYSICS.maxPitchRad,
      AVM_MAP_COLLIDERS
    );
    let hitCeiling = false;
    for (let i = 0; i < 60; i += 1) {
      const prevVy = ceilingGrenade.vy;
      ceilingGrenade = stepGrenadePhysics(ceilingGrenade, SERVER_TICK_DT, AVM_MAP_COLLIDERS);
      expect(ceilingGrenade.y).toBeLessThanOrEqual(6.0 - r + 1e-4);
      if (prevVy > 0 && ceilingGrenade.vy < 0 && ceilingGrenade.y > 5.0) {
        hitCeiling = true;
      }
    }
    expect(hitCeiling).toBe(true);
  });
});

describe('v1.9.0 BO7 Omnimovement Slide, Otomatik Kalkma & Hitbox/Göz Sözleşmesi', () => {
  const openFloor: AABB[] = [
    { minX: -200, maxX: 200, minY: -0.5, maxY: 0, minZ: -200, maxZ: 200 },
  ];

  it('v1.9.1 evaluateSlideSpeed sprint (8.0 -> 2.4 m/s) ve walk (6.2 -> 2.2 m/s) polinom eğrileri ile silah ölçeği şartnameyle birebirdir', () => {
    // Sprint-Slide (0.90 sn, 8.0 -> 2.4 m/s)
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec, 1.0, 'sprint')).toBeCloseTo(8.0, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec * 0.5, 1.0, 'sprint')).toBeCloseTo(4.29, 4);
    expect(evaluateSlideSpeed(0, 1.0, 'sprint')).toBeCloseTo(2.4, 5);
    // Varsayılan slideKind === 'sprint'
    expect(evaluateSlideSpeed(0, 1.0)).toBeCloseTo(2.4, 5);
    // Ağır silah (Sniper 0.75) ve CTF taşıyıcı (0.90) ölçeklenir; hafif ekipmanlar (1.15/1.20) 8.0 tavanında kalır
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec, 0.75, 'sprint')).toBeCloseTo(6.0, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec, 0.9, 'sprint')).toBeCloseTo(7.2, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec, 1.2, 'sprint')).toBeCloseTo(8.0, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.slideDurationSec, 1.15, 'sprint')).toBeCloseTo(8.0, 5);

    // Walk-Slide (0.55 sn, 6.2 -> 2.2 m/s)
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.walkSlideDurationSec, 1.0, 'walk')).toBeCloseTo(6.2, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.walkSlideDurationSec * 0.5, 1.0, 'walk')).toBeCloseTo(3.55, 4);
    expect(evaluateSlideSpeed(0, 1.0, 'walk')).toBeCloseTo(2.2, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.walkSlideDurationSec, 0.75, 'walk')).toBeCloseTo(4.65, 5);
    expect(evaluateSlideSpeed(PLAYER_PHYSICS.walkSlideDurationSec, 1.15, 'walk')).toBeCloseTo(6.2, 5);
  });

  it('çömelirken Shift ve Space üst boşluk varsa otomatik ayağa kaldırır, alçak tavanda çömelmiş bırakır', () => {
    const lowCeiling: AABB[] = [
      ...openFloor,
      { minX: -3, maxX: 3, minY: 1.5, maxY: 2.2, minZ: -3, maxZ: 3 },
    ];

    // Açık alanda çömelirken Shift -> ayağa kalkıp sprint açar
    const standSprint = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      { forward: 1, strafe: 0, sprint: true, crouch: true, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(standSprint.isCrouching).toBe(false);
    expect(standSprint.isSprinting).toBe(true);

    // Açık alanda çömelirken Space -> ayağa kalkıp zıplar
    const standJump = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      { forward: 0, strafe: 0, sprint: false, crouch: true, jump: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(standJump.isCrouching).toBe(false);
    expect(standJump.isGrounded).toBe(false);
    expect(standJump.vy).toBeGreaterThan(5.0);

    // Alçak tavanda çömelirken Shift veya Space -> çömelmiş kalır, sprint veya zıplama engellenir
    const blockedSprint = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      { forward: 1, strafe: 0, sprint: true, crouch: true, jump: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowCeiling
    );
    expect(blockedSprint.isCrouching).toBe(true);
    expect(blockedSprint.isSprinting).toBe(false);

    const blockedJump = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { isCrouching: true }),
      { forward: 0, strafe: 0, sprint: false, crouch: true, jump: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowCeiling
    );
    expect(blockedJump.isCrouching).toBe(true);
    expect(blockedJump.isGrounded).toBe(true);
  });

  it('v1.9.1 Sprint-Slide (0.90 sn, ~4.13 m, 20 stamina) ve Walk-Slide (0.55 sn, ~2.07 m, 15 stamina) kuralları, fallback ve guardlar çalışır', () => {
    // 1. Dururken, havada, yorgunken (sprintExhausted) veya stamina < 15 iken C -> no-op
    const idleSlide = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 0, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(idleSlide.isSliding).toBe(false);
    expect(idleSlide.slideKind).toBe('none');
    expect(idleSlide.isCrouching).toBe(false);
    expect(idleSlide.stamina).toBe(100);

    const exhaustedSlide = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { stamina: 19, sprintExhausted: true }),
      { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(exhaustedSlide.isSliding).toBe(false);
    expect(exhaustedSlide.slideKind).toBe('none');

    const airSlide = stepPlayerPhysics(
      makeStandingState(0, 1.0, 0, 0, { isGrounded: false, isSprinting: true }),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(airSlide.isSliding).toBe(false);
    expect(airSlide.slideKind).toBe('none');

    const lowStaminaSlide = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { stamina: 14, isSprinting: true }),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(lowStaminaSlide.isSliding).toBe(false);
    expect(lowStaminaSlide.slideKind).toBe('none');

    // 2. Koşarken 15 <= stamina < 20 iken C -> otomatik Walk-Slide fallback (15 stamina tüketir)
    const fallbackWalkSlide = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { stamina: 18, isSprinting: true }),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(fallbackWalkSlide.isSliding).toBe(true);
    expect(fallbackWalkSlide.slideKind).toBe('walk');
    expect(fallbackWalkSlide.stamina).toBeCloseTo(3, 3);
    expect(fallbackWalkSlide.sprintExhausted).toBe(false);

    // Stamina tam 15 iken Walk-Slide -> stamina 0 ve sprintExhausted = true
    const zeroStaminaWalkSlide = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0, { stamina: 15 }),
      { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(zeroStaminaWalkSlide.isSliding).toBe(true);
    expect(zeroStaminaWalkSlide.slideKind).toBe('walk');
    expect(zeroStaminaWalkSlide.stamina).toBe(0);
    expect(zeroStaminaWalkSlide.sprintExhausted).toBe(true);

    // 3. Normal yürürken (sprint: false) C -> Walk-Slide (0.55 sn, 6.2 -> 2.2 m/s, ~2.07 m, 15 stamina)
    let walkState = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(walkState.isSliding).toBe(true);
    expect(walkState.slideKind).toBe('walk');
    expect(walkState.stamina).toBeCloseTo(85, 3);
    expect(Math.hypot(walkState.vx, walkState.vz)).toBeCloseTo(6.2, 3);

    let walkTicks = 1;
    while (walkState.isSliding && walkTicks < 60) {
      walkState = stepPlayerPhysics(
        walkState,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
      walkTicks += 1;
    }
    expect(walkState.isSliding).toBe(false);
    expect(walkState.slideKind).toBe('none');
    expect(Math.abs(walkState.z)).toBeGreaterThan(1.9);
    expect(Math.abs(walkState.z)).toBeLessThan(2.3);
    expect(walkState.slideCooldownRemaining).toBeCloseTo(PLAYER_PHYSICS.slideCooldownSec, 2);

    // 4. Yan (strafe = +1, +X yönü) omnimovement Sprint-Slide: 20 stamina, 0.90 sn ~4.13 m, 360° yaw + ADS + firing kaymayı kesmez
    let state = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 0, strafe: 1, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(state.isSliding).toBe(true);
    expect(state.slideKind).toBe('sprint');
    expect(state.isSprinting).toBe(false);
    expect(state.stamina).toBeCloseTo(80, 3);
    expect(state.slideDirX).toBeCloseTo(1, 5);
    expect(state.slideDirZ).toBeCloseTo(0, 5);
    expect(Math.hypot(state.vx, state.vz)).toBeCloseTo(8.0, 3);

    // Kayma boyunca kamera 180° dönsün, WASD ters verilsin, ADS + firing aktif olsun -> yön +X kilitli, stamina donuk kalır
    let ticks = 1;
    while (state.isSliding && ticks < 100) {
      state = stepPlayerPhysics(
        state,
        {
          forward: -1,
          strafe: -1,
          sprint: false,
          crouch: false,
          jump: false,
          slide: false,
          ads: true,
          firing: true,
          yaw: Math.PI * 0.75,
          pitch: 0.1,
        },
        SERVER_TICK_DT,
        openFloor
      );
      ticks += 1;
      if (state.isSliding) {
        expect(state.slideKind).toBe('sprint');
        expect(state.stamina).toBeCloseTo(80, 3);
        expect(state.vx).toBeGreaterThan(2.0);
        expect(Math.abs(state.vz)).toBeLessThan(1e-4);
      }
    }
    expect(state.isSliding).toBe(false);
    expect(state.slideKind).toBe('none');
    expect(state.isCrouching).toBe(false);
    expect(state.x).toBeGreaterThan(3.9);
    expect(state.x).toBeLessThan(4.4);
    expect(state.slideCooldownRemaining).toBeCloseTo(PLAYER_PHYSICS.slideCooldownSec, 2);

    // 5. 0.8 sn anti-spam cooldown boyunca tekrar kayma tetiklenmez
    const spamSlide = stepPlayerPhysics(
      state,
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(spamSlide.isSliding).toBe(false);
    expect(spamSlide.slideKind).toBe('none');
  });

  it('Slide-Jump (Space), C ile iptal (0.12 sn grace sonrası), Ctrl çömelerek iptal, duvar/boşluk erken kesimi ve alçak tavan bitişi', () => {
    // 1. C ile iptal: 0.12 sn grace içinde iptal etmez; >= 0.12 sn sonra iptal edip ayağa kalkar
    let sCancel = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    // 0.05 sn (3 tick) içinde C basımı yoksayılır
    for (let i = 0; i < 3; i += 1) {
      sCancel = stepPlayerPhysics(
        sCancel,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    expect(sCancel.isSliding).toBe(true);

    // 0.15 sn'ye ulaşınca C ile iptal
    for (let i = 0; i < 6; i += 1) {
      sCancel = stepPlayerPhysics(
        sCancel,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        openFloor
      );
    }
    sCancel = stepPlayerPhysics(
      sCancel,
      { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(sCancel.isSliding).toBe(false);
    expect(sCancel.isCrouching).toBe(false);
    expect(sCancel.slideCooldownRemaining).toBeCloseTo(PLAYER_PHYSICS.slideCooldownSec, 2);

    // 2. Slide-Jump (Space): kaymayı keser, zıplar, yatay momentum walkSpeed * 1.15 tavanlı
    let sJump = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    sJump = stepPlayerPhysics(
      sJump,
      { forward: 1, strafe: 0, sprint: false, crouch: false, jump: true, slide: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(sJump.isSliding).toBe(false);
    expect(sJump.isCrouching).toBe(false);
    expect(sJump.isGrounded).toBe(false);
    expect(Math.hypot(sJump.vx, sJump.vz)).toBeLessThanOrEqual(
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slideJumpMaxSpeedMultiplier + 1e-3
    );
    expect(sJump.slideCooldownRemaining).toBeCloseTo(PLAYER_PHYSICS.slideCooldownSec, 2);

    // 3. Ctrl ile çömelerek iptal
    let sCrouch = stepPlayerPhysics(
      makeStandingState(0, 0, 0, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    sCrouch = stepPlayerPhysics(
      sCrouch,
      { forward: 1, strafe: 0, sprint: false, crouch: true, jump: false, slide: false, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      openFloor
    );
    expect(sCrouch.isSliding).toBe(false);
    expect(sCrouch.isCrouching).toBe(true);
    expect(sCrouch.slideCooldownRemaining).toBeCloseTo(PLAYER_PHYSICS.slideCooldownSec, 2);

    // 4. Duvara tam çarpınca kayma erken kesilir
    const wallArena: AABB[] = [
      ...openFloor,
      { minX: -5, maxX: 5, minY: 0, maxY: 3, minZ: -1.2, maxZ: -0.8 },
    ];
    let sWall = stepPlayerPhysics(
      makeStandingState(0, 0, -0.45, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      wallArena
    );
    // İlk tick duvara dayanır (veya ikinci tick 0 hızla iptal olur)
    if (sWall.isSliding) {
      sWall = stepPlayerPhysics(
        sWall,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        wallArena
      );
    }
    expect(sWall.isSliding).toBe(false);
    expect(sWall.slideCooldownRemaining).toBeGreaterThan(0.7);

    // 5. Yüksek platform kenarından boşluğa düşüşte kayma iptal olur
    const highLedge: AABB[] = [
      { minX: -5, maxX: 5, minY: 0, maxY: 2.0, minZ: -0.5, maxZ: 5 },
    ];
    let sLedge = stepPlayerPhysics(
      makeStandingState(0, 2.0, 0.0, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      highLedge
    );
    for (let i = 0; i < 12 && sLedge.isSliding; i += 1) {
      sLedge = stepPlayerPhysics(
        sLedge,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        highLedge
      );
    }
    expect(sLedge.isGrounded).toBe(false);
    expect(sLedge.isSliding).toBe(false);

    // 6. Alçak tavan altında kayma bitince canStandUp === false -> çömelmiş kalır
    const lowTunnel: AABB[] = [
      ...openFloor,
      { minX: -5, maxX: 5, minY: 1.5, maxY: 2.2, minZ: -10, maxZ: 2 },
    ];
    let sTunnel = stepPlayerPhysics(
      makeStandingState(0, 0, 2.4, 0),
      { forward: 1, strafe: 0, sprint: true, crouch: false, jump: false, slide: true, yaw: 0, pitch: 0 },
      SERVER_TICK_DT,
      lowTunnel
    );
    for (let i = 0; i < 70; i += 1) {
      sTunnel = stepPlayerPhysics(
        sTunnel,
        { forward: 1, strafe: 0, sprint: false, crouch: false, jump: false, slide: false, yaw: 0, pitch: 0 },
        SERVER_TICK_DT,
        lowTunnel
      );
    }
    expect(sTunnel.isSliding).toBe(false);
    expect(sTunnel.slideKind).toBe('none');
    expect(sTunnel.isCrouching).toBe(true);
  });

  it('kayma hitbox (1.25 m), göz yüksekliği (0.95 m), raycastPlayerBox ve classifyPlayerHitZone sözleşmesi', () => {
    expect(getPlayerHeight(false, true)).toBe(1.25);
    expect(getPlayerEyeHeight(false, true)).toBe(0.95);
    expect(getPlayerEyeHeight(true, false)).toBe(1.06);
    expect(getPlayerEyeHeight(false, false)).toBe(1.62);

    const slideBox = getPlayerAABB(0, 0, 0, false, true);
    expect(slideBox.maxY).toBe(1.25);

    // y = 1.50 yüksekliğinden yatay ışın ayaktakini vurur ama kayanı ıskalar
    const dir = { x: 0, y: 0, z: 1 };
    expect(raycastPlayerBox({ x: 0, y: 1.5, z: -5 }, dir, 10, { x: 0, y: 0, z: 0 }, false, false)).not.toBeNull();
    expect(raycastPlayerBox({ x: 0, y: 1.5, z: -5 }, dir, 10, { x: 0, y: 0, z: 0 }, false, true)).toBeNull();

    // y = 1.05 kayan oyuncuda kafa bölgesidir (>= 0.90)
    expect(classifyPlayerHitZone(1.05, 0, false, true)).toBe('head');
    expect(classifyPlayerHitZone(0.65, 0, false, true)).toBe('upper');
    expect(classifyPlayerHitZone(0.3, 0, false, true)).toBe('lower');
  });
});
