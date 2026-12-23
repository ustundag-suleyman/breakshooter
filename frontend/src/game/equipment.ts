import {
  ADS_ZOOM_FACTOR,
  EQUIPMENT_SLOTS,
  KNIFE_CONFIG,
  WEAPONS,
  type EquipmentSlot,
  type MatchMvpInfo,
  type PlayerMatchStat,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';

export const BASE_CAMERA_FOV_DEG = 75;
export const ADS_CAMERA_FOV_DEG = BASE_CAMERA_FOV_DEG / ADS_ZOOM_FACTOR; // 60°
export const ADS_SENSITIVITY_MULTIPLIER = 1 / ADS_ZOOM_FACTOR; // 0.80
export const WHEEL_SWITCH_DEBOUNCE_MS = 85;
export const WHEEL_MIN_DELTA_Y = 4;

/**
 * Aktif ekipman slotu ve ana silaha göre deterministik hareket hızı çarpanı.
 * Backend MatchEngine.getMoveSpeedMultiplier ile birebir aynıdır.
 */
export function getSlotMoveSpeedMultiplier(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot
): number {
  if (activeSlot === 'knife') {
    return KNIFE_CONFIG.moveSpeedMultiplier;
  }
  if (activeSlot === 'grenade') {
    return 1.0;
  }
  return WEAPONS[weaponId].moveSpeedMultiplier;
}

/**
 * Mevcut bomba stoğuna göre geçerli ekipman slotlarını sırayla döndürür.
 * Bomba stoğu 0 ise `grenade` atlanır (`primary <-> knife`).
 */
export function getAvailableEquipmentSlots(grenades: number): EquipmentSlot[] {
  if (grenades > 0) {
    return [...EQUIPMENT_SLOTS];
  }
  return ['primary', 'knife'];
}

/**
 * Fare tekerleği (scroll) ile çift yönlü döngüsel ekipman geçişi.
 */
export function cycleEquipmentSlot(
  current: EquipmentSlot,
  direction: 1 | -1,
  grenades: number
): EquipmentSlot {
  const available = getAvailableEquipmentSlots(grenades);
  const idx = available.indexOf(current);
  if (idx === -1) {
    return available[0];
  }
  const nextIdx = (idx + direction + available.length) % available.length;
  return available[nextIdx];
}

/**
 * Q tuşu ile önceki geçerli slota hızlı geçiş.
 */
export function resolveQuickToggleSlot(
  current: EquipmentSlot,
  previous: EquipmentSlot,
  grenades: number
): EquipmentSlot {
  if (previous !== current && (previous !== 'grenade' || grenades > 0)) {
    return previous;
  }
  return current === 'primary' ? 'knife' : 'primary';
}

export interface AdsEligibilityInput {
  held: boolean;
  controlActive: boolean;
  inputBlocked: boolean;
  isSpectator: boolean;
  isAlive: boolean;
  activeSlot: EquipmentSlot;
  isReloading: boolean;
  isThrowingGrenade: boolean;
}

/**
 * Sağ tık / tablet Nişan 1.25x yakınlaştırma koşul doğrulaması.
 */
export function canUseAds(state: AdsEligibilityInput): boolean {
  return (
    state.held &&
    state.controlActive &&
    !state.inputBlocked &&
    !state.isSpectator &&
    state.isAlive &&
    state.activeSlot === 'primary' &&
    !state.isReloading &&
    !state.isThrowingGrenade
  );
}

/**
 * Şarjör başlangıcında yüklenecek eksik fişek/mermi sayısını hesaplar (Beretta Superpoze 1..4).
 */
export function computeReloadShellCount(
  weaponId: WeaponId,
  currentAmmo: number,
  reserveAmmo: number
): number {
  const maxMag = WEAPONS[weaponId].magazineSize;
  const missing = Math.max(0, maxMag - currentAmmo);
  const available = Math.max(0, reserveAmmo);
  return Math.max(1, Math.min(maxMag, Math.min(missing, available)));
}

/**
 * Hasar miktarına orantılı 4 köşe kırmızı vinyet tepe opaklığı (DESIGN_SYSTEM.md §3.3 C).
 */
export function computeDamageCornerPeak(damage: number): number {
  if (!Number.isFinite(damage) || damage <= 0) return 0.35;
  return Math.max(0.35, Math.min(0.95, 0.32 + (damage / 55) * 0.63));
}

/**
 * Hasar miktarına göre 4 köşe vinyeti sönüm süresi (saniye).
 */
export function computeDamageCornerDecaySec(damage: number): number {
  if (damage >= 55) return 0.56;
  if (damage >= 28) return 0.46;
  return 0.36;
}

/**
 * Backend ile tutarlı K/D oranı hesabı.
 */
export function computeKdRatio(kills: number, deaths: number): number {
  if (deaths <= 0) return Number(kills.toFixed(2));
  return Number((kills / deaths).toFixed(2));
}

/**
 * 5 kademeli deterministik genel sıralama ve MVP hesabı (yedek istemci özeti ve testler için).
 */
export function sortMatchStatsAndPickMvp(
  stats: readonly PlayerMatchStat[],
  winnerTeam: TeamId
): { sorted: PlayerMatchStat[]; mvp: MatchMvpInfo | null } {
  const sorted = [...stats].sort((a, b) => {
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (b.damageDealt !== a.damageDealt) return b.damageDealt - a.damageDealt;
    if (a.deaths !== b.deaths) return a.deaths - b.deaths;
    const aWon = a.team === winnerTeam ? 1 : 0;
    const bWon = b.team === winnerTeam ? 1 : 0;
    if (bWon !== aWon) return bWon - aWon;
    return a.nickname.localeCompare(b.nickname, 'tr');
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
      kills: top.kills,
      deaths: top.deaths,
      damageDealt: top.damageDealt,
      kdRatio: top.kdRatio,
    },
  };
}
