import {
  ADS_ZOOM_FACTOR,
  CTF_CONFIG,
  EQUIPMENT_SLOTS,
  KNIFE_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  WEAPONS,
  computeCtfMvpScore,
  getCombatSourceMeta,
  getFirearmAdsZoomFactor,
  getFirearmConfig,
  isRestrictedGameMode,
  isSlotAllowedInGameMode,
  type EquipmentSlot,
  type FirearmId,
  type GameMode,
  type HitZone,
  type MatchMode,
  type MatchMvpInfo,
  type PlayerMatchStat,
  type SlideKind,
  type TeamId,
  type WeaponId,
  type CombatSourceId,
} from '@breakshooter/shared';

export const BASE_CAMERA_FOV_DEG = 75;
export const SPRINT_FOV_BONUS_DEG = 3;
export const SLIDE_FOV_BONUS_DEG = 5;
export const WALK_SLIDE_FOV_BONUS_DEG = 2.5;
export const SLIDE_CAMERA_ROLL_RAD = (7 * Math.PI) / 180;
export const WALK_SLIDE_CAMERA_ROLL_RAD = (4 * Math.PI) / 180;
export const ADS_CAMERA_FOV_DEG = BASE_CAMERA_FOV_DEG / ADS_ZOOM_FACTOR; // 60° (uyumluluk sabiti)
export const ADS_SENSITIVITY_MULTIPLIER = 1 / ADS_ZOOM_FACTOR; // 0.80 (uyumluluk sabiti)
export const SNIPER_SCOPE_ADS_THRESHOLD = 0.55;
export const SNIPER_ADS_SENSITIVITY_MULTIPLIER = 0.42;
export const WHEEL_SWITCH_DEBOUNCE_MS = 85;
export const WHEEL_MIN_DELTA_Y = 4;

export const DEATH_FALL_DURATION_SEC = 0.75;
export const DEATH_FALL_REDUCED_DURATION_SEC = 0.35;
export const DEATH_FALL_SOUND_AT_SEC = 0.04;
export const DEATH_FALL_REDUCED_SOUND_AT_SEC = 0.0;
export const DEATH_FALL_WEAPON_DROP_SEC = 0.22;
export const DEATH_FALL_SETTLE_START_SEC = 0.58;
export const DEATH_FALL_GROUND_EYE_Y = 0.22;
export const DEATH_FALL_MAX_ROLL_RAD = (62 * Math.PI) / 180;
export const DEATH_FALL_REDUCED_MAX_ROLL_RAD = (15 * Math.PI) / 180;
export const DEATH_FALL_PITCH_DELTA = 0.18;

export const DEATH_FALL_3P_TUMBLE_SEC = 0.45;
export const DEATH_FALL_3P_STAY_END_SEC = 1.85;
export const DEATH_FALL_3P_TOTAL_SEC = 2.2;
export const DEATH_FALL_3P_ANGLE_RAD = (88 * Math.PI) / 180;

export const CAMERA_LANDING_DIP_MAX = 0.055;
export const CAMERA_BOB_DAMP_RATE = 12;
export const WALK_BOB_MIN_SPEED = 0.15;
export const FOOTSTEP_MIN_SPEED = 0.8;

export type WalkCameraBobStance = 'walk' | 'sprint' | 'crouch' | 'slide';

/** v0.7.4 + v1.3.0 + v1.4.0 + v1.9.0: Hareket hızına bağlı dinamik nişangâh açılımı (walkSpeed = 4.95 m/s, kaymada çömelme bonusu uygulanmaz). */
export function computeCrosshairMoveSpreadPx(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot,
  isCrouching: boolean,
  speed: number,
  isSliding = false
): number {
  const crouchBonus = isCrouching && !isSliding;
  if (activeSlot === 'primary' && weaponId === 'rifle') {
    const moveRatio = !Number.isFinite(speed) || speed < 0.15
      ? 0
      : Math.min(1.15, speed / PLAYER_PHYSICS.walkSpeed);
    return crouchBonus ? -2 + 25.12 * moveRatio * 0.75 : 25.12 * moveRatio;
  }
  if (activeSlot === 'primary' && weaponId === 'smg') {
    const moveRatio = !Number.isFinite(speed) || speed < 0.15
      ? 0
      : Math.min(1.15, speed / PLAYER_PHYSICS.walkSpeed);
    return crouchBonus ? -2 + 8.98 * moveRatio * 0.75 : 8.98 * moveRatio;
  }
  if (activeSlot === 'primary' && weaponId === 'sniper') {
    const moveRatio = !Number.isFinite(speed) || speed < 0.15
      ? 0
      : Math.min(1.15, speed / PLAYER_PHYSICS.walkSpeed);
    return crouchBonus ? -3 + 18 * moveRatio : 22 * moveRatio;
  }
  return crouchBonus ? -2 : Math.min(6, speed * 0.7);
}

/** v0.7.4: Tek formül görünür nişangah boşluğu (hipfire: baseGap + spreadPx * 0.85, ADS uyumlu). */
export function computeCrosshairGapPx(
  baseGap: number,
  spreadPx: number,
  adsBlend = 0
): number {
  return Math.max(4, baseGap + spreadPx * (0.85 - 0.30 * adsBlend));
}

/** Paylaşımlı kaynaktan kullanıcıya görünen tam silah/ekipman adını döndürür. */
export function getWeaponDisplayName(weaponId: CombatSourceId): string {
  return getCombatSourceMeta(weaponId).name;
}

export interface WalkCameraBobAmplitude {
  readonly vertical: number;
  readonly horizontal: number;
  readonly roll: number;
  readonly pitch: number;
}

export const WALK_CAMERA_BOB_AMPLITUDES: Readonly<
  Record<WalkCameraBobStance, WalkCameraBobAmplitude>
> = {
  sprint: {
    vertical: 0.032,
    horizontal: 0.017,
    roll: 0.0085,
    pitch: 0.0042,
  },
  walk: {
    vertical: 0.024,
    horizontal: 0.012,
    roll: 0.006,
    pitch: 0.003,
  },
  crouch: {
    vertical: 0.011,
    horizontal: 0.006,
    roll: 0.0028,
    pitch: 0.0014,
  },
  slide: {
    vertical: 0,
    horizontal: 0,
    roll: 0,
    pitch: 0,
  },
} as const;

export interface WalkCameraBobInput {
  phase: number;
  speedHoriz: number;
  isGrounded: boolean;
  stance: WalkCameraBobStance;
  adsBlend: number;
  reducedMotion: boolean;
}

export interface WalkCameraBobPose {
  offsetX: number;
  offsetY: number;
  rollRad: number;
  pitchRad: number;
}

/**
 * v1.9.0 Saf, test edilebilir yürüyüş/koşu kamerası baş salınımı hesaplayıcısı:
 * - sprint: ±0.032 / ±0.017 / ±0.0085 / ±0.0042 (ref 6.1875 m/s)
 * - walk: ±0.024 / ±0.012 / ±0.0060 / ±0.0030 (ref 4.95 m/s)
 * - crouch: ±0.011 / ±0.006 / ±0.0028 / ±0.0014 (ref 2.80 m/s)
 * - slide: 0 (ayrı 7° yönlü slideRoll uygulanır)
 * - ADS açıkken %75 sönümleme (1 - 0.75 * adsBlend)
 * - Dururken, havada veya prefers-reduced-motion: reduce iken tam 0.
 */
export function evaluateWalkCameraBob(input: WalkCameraBobInput): WalkCameraBobPose {
  if (
    input.reducedMotion ||
    !input.isGrounded ||
    input.stance === 'slide' ||
    !Number.isFinite(input.speedHoriz) ||
    input.speedHoriz <= WALK_BOB_MIN_SPEED
  ) {
    return { offsetX: 0, offsetY: 0, rollRad: 0, pitchRad: 0 };
  }

  const refSpeed =
    input.stance === 'crouch'
      ? PLAYER_PHYSICS.crouchSpeed
      : input.stance === 'sprint'
        ? PLAYER_PHYSICS.sprintSpeed
        : PLAYER_PHYSICS.walkSpeed;

  const speedScale = clamp01(input.speedHoriz / Math.max(0.1, refSpeed));
  const adsScale = 1 - 0.75 * clamp01(input.adsBlend);
  const scale = speedScale * adsScale;
  const amp = WALK_CAMERA_BOB_AMPLITUDES[input.stance];
  const safePhase = Number.isFinite(input.phase) ? input.phase : 0;

  const verticalWave = Math.sin(2 * safePhase);
  const horizontalWave = Math.cos(safePhase);

  return {
    offsetX: horizontalWave * amp.horizontal * scale,
    offsetY: verticalWave * amp.vertical * scale,
    rollRad: horizontalWave * amp.roll * scale,
    pitchRad: verticalWave * amp.pitch * scale,
  };
}

/**
 * v1.9.0 Yalnızca normal ayakta yürürken ('walk') ve hızlı koşarken ('sprint') yerde
 * en az FOOTSTEP_MIN_SPEED hızıyla hareket edilirken ayak sesi çalınır;
 * çömelme ('crouch') tek sessiz harekettir ve kayma ('slide') sürtünme sesi kullanır.
 */
export function shouldPlayFootstep(
  stance: WalkCameraBobStance,
  isGrounded: boolean,
  horizSpeed: number
): boolean {
  return (
    (stance === 'walk' || stance === 'sprint') &&
    isGrounded &&
    Number.isFinite(horizSpeed) &&
    horizSpeed >= FOOTSTEP_MIN_SPEED
  );
}

/**
 * v1.9.1 Kayma yönüne uyumlu 1P kamera yatış açısı (radyan):
 * - sprint-slide: ±7° (ADS'de ±3.5°)
 * - walk-slide: ±4° (ADS'de ±2.0°)
 * - reducedMotion: 0°
 */
export function computeSlideCameraRollRad(
  yaw: number,
  slideDirX: number,
  slideDirZ: number,
  adsBlend: number,
  reducedMotion: boolean,
  slideKind: SlideKind = 'sprint'
): number {
  if (reducedMotion) return 0;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const slideRightDot = slideDirX * rightX + slideDirZ * rightZ;
  const rollSign = Math.abs(slideRightDot) > 0.25 ? -Math.sign(slideRightDot) : -1;
  const baseRollRad =
    slideKind === 'walk' ? WALK_SLIDE_CAMERA_ROLL_RAD : SLIDE_CAMERA_ROLL_RAD;
  return rollSign * baseRollRad * (1 - 0.5 * clamp01(adsBlend));
}

/**
 * v1.9.1 Dinamik hedef kamera FOV değeri (ADS önceliklidir; reducedMotion'da bonus 0°):
 * - sprint-slide: +5.0° (80°), walk-slide: +2.5° (77.5°), sprint: +3.0° (78°)
 */
export function computeDynamicTargetFovDeg(
  adsEligible: boolean,
  activeZoomFactor: number,
  isSprinting: boolean,
  isSliding: boolean,
  reducedMotion: boolean,
  slideKind: SlideKind = 'sprint'
): number {
  if (adsEligible) {
    return BASE_CAMERA_FOV_DEG / Math.max(1, activeZoomFactor);
  }
  if (reducedMotion) {
    return BASE_CAMERA_FOV_DEG;
  }
  if (isSliding) {
    return (
      BASE_CAMERA_FOV_DEG +
      (slideKind === 'walk' ? WALK_SLIDE_FOV_BONUS_DEG : SLIDE_FOV_BONUS_DEG)
    );
  }
  if (isSprinting) {
    return BASE_CAMERA_FOV_DEG + SPRINT_FOV_BONUS_DEG;
  }
  return BASE_CAMERA_FOV_DEG;
}

/**
 * v1.9.0 G tuşu ile el bombası hızlı ele alma / tekrar basınca önceki slota dönme çözücüsü.
 */
export function resolveGrenadeToggleSlot(
  activeSlot: EquipmentSlot,
  previousNonGrenadeSlot: EquipmentSlot,
  grenades: number,
  gameMode: GameMode = 'standard'
): { nextSlot: EquipmentSlot | null; nextPreviousSlot: EquipmentSlot } {
  if (!isSlotAllowedInGameMode(gameMode, 'grenade')) {
    return { nextSlot: null, nextPreviousSlot: previousNonGrenadeSlot };
  }
  if (activeSlot === 'grenade') {
    const fallbackSlot: EquipmentSlot =
      previousNonGrenadeSlot !== 'grenade' &&
      isSlotAllowedInGameMode(gameMode, previousNonGrenadeSlot)
        ? previousNonGrenadeSlot
        : 'primary';
    return { nextSlot: fallbackSlot, nextPreviousSlot: fallbackSlot };
  }
  if (grenades > 0) {
    return { nextSlot: 'grenade', nextPreviousSlot: activeSlot };
  }
  return { nextSlot: null, nextPreviousSlot: previousNonGrenadeSlot };
}

/**
 * Vuruş bölgesini Türkçe Poligon/HUD etiketine çevirir.
 */
export function formatHitZoneLabel(zone: HitZone): string {
  if (zone === 'head') return 'Kafa';
  if (zone === 'upper') return 'Üst Gövde';
  return 'Alt Gövde';
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Aktif ekipman slotu, ana silah ve CTF bayrak taşıma durumuna göre deterministik hareket hızı çarpanı.
 * Backend MatchEngine.getMoveSpeedMultiplier ile birebir aynıdır (bayrak taşırken ×0.90).
 */
export function getSlotMoveSpeedMultiplier(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot,
  carryingFlag = false
): number {
  let mult: number;
  if (activeSlot === 'pistol') {
    mult = PISTOL_CONFIG.moveSpeedMultiplier;
  } else if (activeSlot === 'knife') {
    mult = KNIFE_CONFIG.moveSpeedMultiplier;
  } else if (activeSlot === 'grenade') {
    mult = 1.0;
  } else {
    mult = WEAPONS[weaponId].moveSpeedMultiplier;
  }
  return carryingFlag ? mult * CTF_CONFIG.carrierSpeedMultiplier : mult;
}

/**
 * Silah bazlı ADS hedef kamera FOV değeri (75° / adsZoomFactor):
 * Beretta 68.18° (1.10x), M1911 65.22° (1.15x), UZI 62.50° (1.20x), MPT-76 60.00° (1.25x).
 */
export function getAdsCameraFovDeg(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot
): number {
  const zoom = getFirearmAdsZoomFactor(weaponId, activeSlot);
  return BASE_CAMERA_FOV_DEG / Math.max(1, zoom);
}

/**
 * Silah bazlı ADS fare hassasiyet çarpanı:
 * Barrett M82 (sniper) dürbünde yumuşatılmış 0.42×; diğer ateşli silahlarda 1 / adsZoomFactor.
 */
export function getAdsSensitivityMultiplier(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot
): number {
  if (activeSlot === 'primary' && weaponId === 'sniper') {
    return SNIPER_ADS_SENSITIVITY_MULTIPLIER;
  }
  const zoom = getFirearmAdsZoomFactor(weaponId, activeSlot);
  return 1 / Math.max(1, zoom);
}

/**
 * Mevcut maç varyantı ve bomba stoğuna göre geçerli ekipman slotlarını sırayla döndürür.
 * Pompalı Modu (`shotgun_only`) ve Sniper Modu (`sniper_only`) için yalnızca `primary` ve `knife` aktiftir.
 * Standart modda bomba stoğu 0 ise `grenade` atlanır (`primary -> pistol -> knife`).
 */
export function getAvailableEquipmentSlots(
  grenades: number,
  gameMode: GameMode = 'standard'
): EquipmentSlot[] {
  if (isRestrictedGameMode(gameMode)) {
    return ['primary', 'knife'];
  }
  if (grenades > 0) {
    return [...EQUIPMENT_SLOTS];
  }
  return ['primary', 'pistol', 'knife'];
}

/**
 * Fare tekerleği (scroll) ile çift yönlü döngüsel ekipman geçişi.
 */
export function cycleEquipmentSlot(
  current: EquipmentSlot,
  direction: 1 | -1,
  grenades: number,
  gameMode: GameMode = 'standard'
): EquipmentSlot {
  const available = getAvailableEquipmentSlots(grenades, gameMode);
  const idx = available.indexOf(current);
  if (idx === -1) {
    return available[0];
  }
  const nextIdx = (idx + direction + available.length) % available.length;
  return available[nextIdx];
}

/**
 * v1.9.0 Masaüstü eğilme girdisini çözümler: yalnızca Ctrl aç/kapa (toggle).
 */
export function resolveDesktopCrouchInput(crouchToggled: boolean): boolean {
  return Boolean(crouchToggled);
}

export interface AdsEligibilityInput {
  held: boolean;
  controlActive: boolean;
  inputBlocked: boolean;
  isAlive: boolean;
  activeSlot: EquipmentSlot;
  isReloading: boolean;
  isThrowingGrenade: boolean;
  isHealing?: boolean;
}

/**
 * Sağ tık / tablet Nişan silah bazlı yakınlaştırma koşul doğrulaması.
 * Hem ana silah (`primary`) hem tabanca (`pistol`) slotunda çalışır; reload/bomba/can iğnesi sırasında kapalıdır.
 */
export function canUseAds(state: AdsEligibilityInput): boolean {
  return (
    state.held &&
    state.controlActive &&
    !state.inputBlocked &&
    state.isAlive &&
    (state.activeSlot === 'primary' || state.activeSlot === 'pistol') &&
    !state.isReloading &&
    !state.isThrowingGrenade &&
    !state.isHealing
  );
}

/**
 * Şarjör başlangıcında yüklenecek eksik fişek/mermi sayısını hesaplar (Beretta DT11 1..6).
 */
export function computeReloadShellCount(
  firearmId: FirearmId,
  currentAmmo: number,
  reserveAmmo: number
): number {
  const maxMag = getFirearmConfig(firearmId).magazineSize;
  const missing = Math.max(0, maxMag - currentAmmo);
  const available = Math.max(0, reserveAmmo);
  return Math.max(1, Math.min(maxMag, Math.min(missing, available)));
}

/**
 * v0.7 Hasar miktarına orantılı belirginleştirilmiş 4 köşe kırmızı vinyet tepe opaklığı (DESIGN_SYSTEM.md §4.2 C).
 */
export function computeDamageCornerPeak(damage: number): number {
  if (!Number.isFinite(damage) || damage <= 0) return 0.58;
  return Math.max(0.58, Math.min(1.0, 0.52 + (damage / 45) * 0.48));
}

/**
 * v0.7 Hasar miktarına göre 4 köşe vinyeti sönüm süresi (saniye).
 */
export function computeDamageCornerDecaySec(damage: number): number {
  if (damage >= 50) return 0.68;
  if (damage >= 24) return 0.56;
  return 0.46;
}

export interface DeathFall1PPose {
  eyeHeight: number;
  rollRad: number;
  pitchRad: number;
  weaponDropY: number;
  weaponDropPitch: number;
  weaponVisible: boolean;
  vignetteOpacity: number;
  progress01: number;
}

/**
 * 1P yerel oyuncu ölümde yere düşme kinematiği (DESIGN_SYSTEM.md §6.4):
 * - Normal: 0.75 sn, 0–0.22 sn silah düşüşü, 0–0.58 sn t^2 zemin inişi (0.22 m) + ±62° roll,
 *   0.58–0.75 sn hafif zemin oturması, 0 -> 0.55 koyu kırmızı vinyet.
 * - Reduced motion: 0.35 sn, maks ±15° roll, sekme kapalı, 0 -> 0.45 vinyet.
 */
export function evaluateDeathFall1P(
  elapsedSec: number,
  startEyeY: number,
  startPitch: number,
  fallSide: 1 | -1,
  reducedMotion: boolean
): DeathFall1PPose {
  const safeElapsed = Math.max(0, elapsedSec);

  if (reducedMotion) {
    const p = clamp01(safeElapsed / DEATH_FALL_REDUCED_DURATION_SEC);
    const ease = p * p;
    const weaponDur = 0.16;
    const wt = clamp01(safeElapsed / weaponDur);
    const targetPitch = Math.max(-0.35, Math.min(0.45, startPitch + 0.12));

    return {
      eyeHeight: startEyeY + (DEATH_FALL_GROUND_EYE_Y - startEyeY) * ease,
      rollRad: fallSide * DEATH_FALL_REDUCED_MAX_ROLL_RAD * ease,
      pitchRad: startPitch + (targetPitch - startPitch) * ease,
      weaponDropY: -0.36 * wt,
      weaponDropPitch: -0.95 * wt,
      weaponVisible: safeElapsed < weaponDur,
      vignetteOpacity: 0.45 * p,
      progress01: p,
    };
  }

  const p = clamp01(safeElapsed / DEATH_FALL_DURATION_SEC);
  const wt = clamp01(safeElapsed / DEATH_FALL_WEAPON_DROP_SEC);
  const weaponVisible = safeElapsed < DEATH_FALL_WEAPON_DROP_SEC;
  const weaponDropY = -0.36 * wt * wt;
  const weaponDropPitch = -0.95 * wt;

  const fallU = clamp01(safeElapsed / DEATH_FALL_SETTLE_START_SEC);
  const fallEase = fallU * fallU;

  const settleSpan = DEATH_FALL_DURATION_SEC - DEATH_FALL_SETTLE_START_SEC;
  const settleU =
    safeElapsed > DEATH_FALL_SETTLE_START_SEC
      ? clamp01((safeElapsed - DEATH_FALL_SETTLE_START_SEC) / settleSpan)
      : 0;
  const bounceY = settleU > 0 ? Math.sin(Math.PI * settleU) * 0.035 : 0;
  const rollBounce =
    settleU > 0 ? Math.sin(Math.PI * settleU) * ((3 * Math.PI) / 180) * fallSide : 0;

  const targetPitch = Math.max(-0.35, Math.min(0.45, startPitch + DEATH_FALL_PITCH_DELTA));

  return {
    eyeHeight: startEyeY + (DEATH_FALL_GROUND_EYE_Y - startEyeY) * fallEase + bounceY,
    rollRad: fallSide * DEATH_FALL_MAX_ROLL_RAD * fallEase - rollBounce,
    pitchRad: startPitch + (targetPitch - startPitch) * fallEase,
    weaponDropY,
    weaponDropPitch,
    weaponVisible,
    vignetteOpacity: 0.55 * p,
    progress01: p,
  };
}

export interface DeathFall3PPose {
  visible: boolean;
  yOffset: number;
  tiltRad: number;
  scaleY: number;
  leftArmRoll: number;
  rightArmRoll: number;
  leftLegRoll: number;
  rightLegRoll: number;
  headPitch: number;
  finished: boolean;
}

/**
 * 3P karakter ölüm devrilme yaşam döngüsü (DESIGN_SYSTEM.md §5.2):
 * - 0.00–0.45 sn: ±88° devrilme, y = +0.16 m zemin oturması, kol/bacak açılması
 * - 0.45–1.85 sn: yerde hareketsiz kalma
 * - 1.85–2.20 sn: temiz zemin batışı ve kaybolma
 */
export function evaluateDeathFall3P(
  elapsedSec: number,
  fallSide: 1 | -1
): DeathFall3PPose {
  const t = Math.max(0, elapsedSec);

  if (t >= DEATH_FALL_3P_TOTAL_SEC) {
    return {
      visible: false,
      yOffset: -0.18,
      tiltRad: fallSide * DEATH_FALL_3P_ANGLE_RAD,
      scaleY: 0.25,
      leftArmRoll: -0.82,
      rightArmRoll: 0.76,
      leftLegRoll: -0.18,
      rightLegRoll: 0.22,
      headPitch: 0.28,
      finished: true,
    };
  }

  const tumbleU = clamp01(t / DEATH_FALL_3P_TUMBLE_SEC);
  const ease = tumbleU * tumbleU;

  let yOffset = 0.16 * ease;
  let scaleY = 1;

  if (t > DEATH_FALL_3P_STAY_END_SEC) {
    const sinkV = clamp01(
      (t - DEATH_FALL_3P_STAY_END_SEC) /
        (DEATH_FALL_3P_TOTAL_SEC - DEATH_FALL_3P_STAY_END_SEC)
    );
    yOffset = 0.16 - 0.34 * sinkV;
    scaleY = 1 - 0.75 * sinkV;
  }

  return {
    visible: true,
    yOffset,
    tiltRad: fallSide * DEATH_FALL_3P_ANGLE_RAD * ease,
    scaleY,
    leftArmRoll: -0.25 + (-0.82 - -0.25) * ease,
    rightArmRoll: 0.05 + (0.76 - 0.05) * ease,
    leftLegRoll: -0.18 * ease,
    rightLegRoll: 0.22 * ease,
    headPitch: 0.28 * ease,
    finished: false,
  };
}

/**
 * Backend ile tutarlı K/D oranı hesabı.
 */
export function computeKdRatio(kills: number, deaths: number): number {
  if (deaths <= 0) return Number(kills.toFixed(2));
  return Number((kills / deaths).toFixed(2));
}

/**
 * Deterministik genel sıralama ve MVP hesabı (TDM 5 kademe, CTF 9 kademe).
 */
export function sortMatchStatsAndPickMvp(
  stats: readonly PlayerMatchStat[],
  winnerTeam: TeamId,
  matchMode: MatchMode = 'team_deathmatch'
): { sorted: PlayerMatchStat[]; mvp: MatchMvpInfo | null } {
  const isCtf = matchMode === 'capture_the_flag';
  const enriched = isCtf
    ? stats.map((row) => {
        const flagCaptures = row.flagCaptures ?? 0;
        const flagReturns = row.flagReturns ?? 0;
        const ctfScore =
          row.ctfScore ??
          computeCtfMvpScore({
            flagCaptures,
            flagReturns,
            kills: row.kills,
            deaths: row.deaths,
            damageDealt: row.damageDealt,
          });
        return { ...row, flagCaptures, flagReturns, ctfScore };
      })
    : [...stats];

  const sorted = [...enriched].sort((a, b) => {
    if (isCtf) {
      const aCtf = a.ctfScore ?? 0;
      const bCtf = b.ctfScore ?? 0;
      if (bCtf !== aCtf) return bCtf - aCtf;
      const aCap = a.flagCaptures ?? 0;
      const bCap = b.flagCaptures ?? 0;
      if (bCap !== aCap) return bCap - aCap;
      const aRet = a.flagReturns ?? 0;
      const bRet = b.flagReturns ?? 0;
      if (bRet !== aRet) return bRet - aRet;
    }
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (b.damageDealt !== a.damageDealt) return b.damageDealt - a.damageDealt;
    if (a.deaths !== b.deaths) return a.deaths - b.deaths;
    const aWon = a.team === winnerTeam ? 1 : 0;
    const bWon = b.team === winnerTeam ? 1 : 0;
    if (bWon !== aWon) return bWon - aWon;
    const nickCmp = a.nickname.localeCompare(b.nickname, 'tr');
    if (nickCmp !== 0) return nickCmp;
    return a.id.localeCompare(b.id);
  });

  const top = sorted[0];
  if (!top) {
    return { sorted, mvp: null };
  }

  return {
    sorted,
    mvp: {
      playerId: top.id,
      nickname: top.nickname,
      team: top.team,
      isBot: Boolean(top.isBot),
      kills: top.kills,
      deaths: top.deaths,
      damageDealt: top.damageDealt,
      kdRatio: top.kdRatio,
      ...(isCtf
        ? {
            flagCaptures: top.flagCaptures ?? 0,
            flagReturns: top.flagReturns ?? 0,
            ctfScore: top.ctfScore ?? 0,
          }
        : {}),
    },
  };
}
