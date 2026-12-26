import {
  DEFAULT_OPERATOR_ID,
  DEFAULT_WEAPON_ID,
  isValidOperatorId,
  isValidWeaponId,
  type OperatorId,
  type WeaponId,
} from '@breakshooter/shared';

const NICKNAME_KEY = 'breakshooter_nickname';
const WEAPON_KEY = 'breakshooter_weapon';
const OPERATOR_KEY = 'breakshooter_operator';

export function loadStoredNickname(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(NICKNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveStoredNickname(nickname: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NICKNAME_KEY, nickname);
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredWeapon(): WeaponId {
  if (typeof window === 'undefined') return DEFAULT_WEAPON_ID;
  try {
    const raw = window.localStorage.getItem(WEAPON_KEY);
    return isValidWeaponId(raw) ? raw : DEFAULT_WEAPON_ID;
  } catch {
    return DEFAULT_WEAPON_ID;
  }
}

export function saveStoredWeapon(weaponId: WeaponId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WEAPON_KEY, weaponId);
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredOperator(): OperatorId {
  if (typeof window === 'undefined') return DEFAULT_OPERATOR_ID;
  try {
    const raw = window.localStorage.getItem(OPERATOR_KEY);
    return isValidOperatorId(raw) ? raw : DEFAULT_OPERATOR_ID;
  } catch {
    return DEFAULT_OPERATOR_ID;
  }
}

export function saveStoredOperator(operatorId: OperatorId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OPERATOR_KEY, operatorId);
  } catch {
    // Ignore storage errors
  }
}
