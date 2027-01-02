import {
  AVM_MATCH_FORMATS,
  BOT_DIFFICULTIES,
  COMBAT_SOURCE_IDS,
  CTF_END_CONDITIONS,
  DEFAULT_CTF_END_CONDITION,
  DEFAULT_MAP_ID,
  DEFAULT_OPERATOR_ID,
  EQUIPMENT_SLOTS,
  FIREARM_IDS,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  LARGE_FORMAT_END_CONDITIONS,
  LOBBY_ROLES,
  MATCH_END_CONDITIONS,
  MATCH_FORMATS,
  MATCH_MODES,
  OPERATOR_IDS,
  PLAYER_PHYSICS,
  SMALL_FORMAT_END_CONDITIONS,
  TEAM_IDS,
  VALIDATION,
  WEAPON_IDS,
} from './constants.js';
import {
  getMapDefinition,
  isMapSupportedMatchFormat,
  isValidMapId,
} from './map.js';
import { clampPitch, normalizeYaw } from './physics.js';
import type {
  BotDifficulty,
  CombatSourceId,
  EquipmentSlot,
  FirearmId,
  GameMode,
  LobbyRole,
  MapId,
  MatchEndCondition,
  MatchFormat,
  MatchMode,
  OperatorId,
  PlayerInputPacket,
  PlayerShootPacket,
  TeamId,
  WeaponId,
} from './types.js';

const UNSAFE_CONTROL_CHARS_RE =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
const SCRIPT_STYLE_BLOCK_RE = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi;
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/g;
const NICKNAME_ALLOWED_RE = /^[\p{L}\p{N}_\- ]+$/u;
const ROOM_LINK_CODE_RE = /\/room\/([a-zA-Z0-9]{4,12})/;
const ROOM_CODE_STRICT_RE = /^[A-Z0-9]{6}$/;

export interface ValidationResult<T = string> {
  valid: boolean;
  value: T;
  error?: string;
}

export function sanitizePlainText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(UNSAFE_CONTROL_CHARS_RE, '')
    .replace(SCRIPT_STYLE_BLOCK_RE, '')
    .replace(HTML_TAG_RE, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateNickname(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Kullanıcı adı 2–16 karakter arasında olmalıdır.' };
  }

  const cleaned = raw.replace(UNSAFE_CONTROL_CHARS_RE, '').replace(/\s+/g, ' ').trim();

  if (
    cleaned.length < VALIDATION.nicknameMinLength ||
    cleaned.length > VALIDATION.nicknameMaxLength
  ) {
    return {
      valid: false,
      value: cleaned,
      error: `Kullanıcı adı ${VALIDATION.nicknameMinLength}–${VALIDATION.nicknameMaxLength} karakter arasında olmalıdır.`,
    };
  }

  if (!NICKNAME_ALLOWED_RE.test(cleaned)) {
    return {
      valid: false,
      value: cleaned,
      error: 'Kullanıcı adı yalnızca harf, rakam, boşluk, "_" ve "-" içerebilir.',
    };
  }

  return { valid: true, value: cleaned };
}

export function validateRoomName(raw: unknown): ValidationResult<string> {
  const cleaned = sanitizePlainText(raw);

  if (
    cleaned.length < VALIDATION.roomNameMinLength ||
    cleaned.length > VALIDATION.roomNameMaxLength
  ) {
    return {
      valid: false,
      value: cleaned,
      error: `Lobi adı ${VALIDATION.roomNameMinLength}–${VALIDATION.roomNameMaxLength} karakter arasında olmalıdır.`,
    };
  }

  return { valid: true, value: cleaned };
}

export function validateRoomPassword(raw: unknown): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: null, error: 'Geçersiz lobi şifresi.' };
  }

  const trimmed = raw.replace(UNSAFE_CONTROL_CHARS_RE, '').trim();
  if (trimmed.length === 0) {
    return { valid: true, value: null };
  }
  if (trimmed.length > VALIDATION.roomPasswordMaxLength) {
    return {
      valid: false,
      value: null,
      error: `Lobi şifresi en fazla ${VALIDATION.roomPasswordMaxLength} karakter olabilir.`,
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Oda kodunu normalize eder; yapıştırılan `/room/A7K9P2` veya tam davet linklerinden 6 karakteri ayıklar.
 */
export function normalizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const linkMatch = trimmed.match(ROOM_LINK_CODE_RE);
  const candidate = linkMatch ? linkMatch[1] : trimmed;
  return candidate.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, VALIDATION.roomCodeLength);
}

export function isValidRoomCode(code: unknown): code is string {
  return typeof code === 'string' && ROOM_CODE_STRICT_RE.test(code);
}

export function validateChatMessage(raw: unknown): ValidationResult<string> {
  const cleaned = sanitizePlainText(raw);

  if (cleaned.length === 0) {
    return { valid: false, value: '', error: 'Mesaj boş olamaz.' };
  }

  if (cleaned.length > VALIDATION.chatMaxLength) {
    return {
      valid: false,
      value: cleaned.slice(0, VALIDATION.chatMaxLength),
      error: `Mesaj en fazla ${VALIDATION.chatMaxLength} karakter olabilir.`,
    };
  }

  return { valid: true, value: cleaned };
}

export function isValidTeamId(value: unknown): value is TeamId {
  return typeof value === 'string' && (TEAM_IDS as readonly string[]).includes(value);
}

export function isValidLobbyRole(value: unknown): value is LobbyRole {
  return typeof value === 'string' && (LOBBY_ROLES as readonly string[]).includes(value);
}

export function validateLobbyRole(raw: unknown): ValidationResult<LobbyRole> {
  if (isValidLobbyRole(raw)) {
    return { valid: true, value: raw };
  }
  return {
    valid: false,
    value: 'red',
    error: 'Geçersiz rol seçimi.',
  };
}

export function isValidMatchFormat(value: unknown): value is MatchFormat {
  return typeof value === 'string' && (MATCH_FORMATS as readonly string[]).includes(value);
}

export function isAvmSupportedMatchFormat(value: unknown): value is MatchFormat {
  return typeof value === 'string' && (AVM_MATCH_FORMATS as readonly string[]).includes(value);
}

export function validateMapId(raw: unknown): ValidationResult<MapId> {
  if (raw === undefined) {
    return { valid: true, value: DEFAULT_MAP_ID };
  }
  if (isValidMapId(raw)) {
    return { valid: true, value: raw };
  }
  return {
    valid: false,
    value: DEFAULT_MAP_ID,
    error: 'Geçersiz harita seçimi.',
  };
}

export function validateFormatForMap(
  mapId: MapId,
  format: unknown
): ValidationResult<MatchFormat> {
  const defaultFormat = getMapDefinition(mapId).defaultFormat;
  if (!isValidMatchFormat(format)) {
    return {
      valid: false,
      value: defaultFormat,
      error: 'Geçersiz maç formatı.',
    };
  }
  if (!isMapSupportedMatchFormat(mapId, format)) {
    return {
      valid: false,
      value: defaultFormat,
      error: 'Seçili maç formatı bu haritada desteklenmiyor.',
    };
  }
  return { valid: true, value: format };
}

export function isValidMatchMode(value: unknown): value is MatchMode {
  return (
    typeof value === 'string' && (MATCH_MODES as readonly string[]).includes(value)
  );
}

export function isValidMatchEndCondition(value: unknown): value is MatchEndCondition {
  return (
    typeof value === 'string' && (MATCH_END_CONDITIONS as readonly string[]).includes(value)
  );
}

export function getSupportedEndConditionsForFormat(
  format: MatchFormat
): readonly MatchEndCondition[] {
  return FORMAT_TEAM_CAPACITY[format] >= 4
    ? LARGE_FORMAT_END_CONDITIONS
    : SMALL_FORMAT_END_CONDITIONS;
}

export function getDefaultEndConditionForFormat(
  format: MatchFormat
): MatchEndCondition {
  return FORMAT_TEAM_CAPACITY[format] >= 4 ? 'kills_50' : 'kills_25';
}

export function isFormatSupportedEndCondition(
  format: MatchFormat,
  endCondition: MatchEndCondition
): boolean {
  return getSupportedEndConditionsForFormat(format).includes(endCondition);
}

export function validateEndConditionForFormat(
  format: MatchFormat,
  endCondition: unknown
): ValidationResult<MatchEndCondition> {
  const defaultEndCondition = getDefaultEndConditionForFormat(format);
  if (!isValidMatchEndCondition(endCondition)) {
    return {
      valid: false,
      value: defaultEndCondition,
      error: 'Geçersiz maç bitiş koşulu.',
    };
  }
  if (!isFormatSupportedEndCondition(format, endCondition)) {
    return {
      valid: false,
      value: defaultEndCondition,
      error: 'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.',
    };
  }
  return { valid: true, value: endCondition };
}

export function getSupportedEndConditionsForMode(
  matchMode: MatchMode,
  format: MatchFormat
): readonly MatchEndCondition[] {
  if (matchMode === 'capture_the_flag') {
    return CTF_END_CONDITIONS;
  }
  return getSupportedEndConditionsForFormat(format);
}

export function getDefaultEndConditionForMode(
  matchMode: MatchMode,
  format: MatchFormat
): MatchEndCondition {
  if (matchMode === 'capture_the_flag') {
    return DEFAULT_CTF_END_CONDITION;
  }
  return getDefaultEndConditionForFormat(format);
}

export function isModeSupportedEndCondition(
  matchMode: MatchMode,
  format: MatchFormat,
  endCondition: MatchEndCondition
): boolean {
  return getSupportedEndConditionsForMode(matchMode, format).includes(endCondition);
}

export function validateEndConditionForMode(
  matchMode: MatchMode,
  format: MatchFormat,
  endCondition: unknown
): ValidationResult<MatchEndCondition> {
  const defaultEndCondition = getDefaultEndConditionForMode(matchMode, format);
  if (!isValidMatchEndCondition(endCondition)) {
    return {
      valid: false,
      value: defaultEndCondition,
      error: 'Geçersiz maç bitiş koşulu.',
    };
  }
  if (!isModeSupportedEndCondition(matchMode, format, endCondition)) {
    return {
      valid: false,
      value: defaultEndCondition,
      error:
        matchMode === 'capture_the_flag'
          ? 'Bayrak Taşıma modunda yalnızca 3 Bayrak veya 5 Bayrak seçilebilir.'
          : 'Seçili maç bitiş koşulu bu maç formatında desteklenmiyor.',
    };
  }
  return { valid: true, value: endCondition };
}

export const isMatchModeSupportedEndCondition = isModeSupportedEndCondition;
export const getDefaultEndConditionForMatchMode = getDefaultEndConditionForMode;

export function isValidGameMode(value: unknown): value is GameMode {
  return typeof value === 'string' && (GAME_MODES as readonly string[]).includes(value);
}

export function isValidWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && (WEAPON_IDS as readonly string[]).includes(value);
}

export function isValidOperatorId(value: unknown): value is OperatorId {
  return (
    typeof value === 'string' && (OPERATOR_IDS as readonly string[]).includes(value)
  );
}

export function validateOperatorId(raw: unknown): ValidationResult<OperatorId> {
  if (raw === undefined) {
    return { valid: true, value: DEFAULT_OPERATOR_ID };
  }
  if (isValidOperatorId(raw)) {
    return { valid: true, value: raw };
  }
  return {
    valid: false,
    value: DEFAULT_OPERATOR_ID,
    error: 'Geçersiz operatör seçimi.',
  };
}

export function isValidFirearmId(value: unknown): value is FirearmId {
  return typeof value === 'string' && (FIREARM_IDS as readonly string[]).includes(value);
}

export function isValidEquipmentSlot(value: unknown): value is EquipmentSlot {
  return typeof value === 'string' && (EQUIPMENT_SLOTS as readonly string[]).includes(value);
}

export function isValidCombatSourceId(value: unknown): value is CombatSourceId {
  return (
    typeof value === 'string' && (COMBAT_SOURCE_IDS as readonly string[]).includes(value)
  );
}

export function isValidBotDifficulty(value: unknown): value is BotDifficulty {
  return (
    typeof value === 'string' && (BOT_DIFFICULTIES as readonly string[]).includes(value)
  );
}

export function sanitizePlayerInput(raw: unknown): PlayerInputPacket | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;

  if (typeof input.seq !== 'number' || !Number.isInteger(input.seq) || input.seq < 0) {
    return null;
  }
  if (typeof input.dt !== 'number' || !Number.isFinite(input.dt) || input.dt <= 0) {
    return null;
  }
  if (typeof input.yaw !== 'number' || !Number.isFinite(input.yaw)) {
    return null;
  }
  if (typeof input.pitch !== 'number' || !Number.isFinite(input.pitch)) {
    return null;
  }

  const forward =
    typeof input.forward === 'number' && Number.isFinite(input.forward)
      ? Math.max(-1, Math.min(1, input.forward))
      : 0;
  const strafe =
    typeof input.strafe === 'number' && Number.isFinite(input.strafe)
      ? Math.max(-1, Math.min(1, input.strafe))
      : 0;

  return {
    seq: input.seq,
    dt: Math.max(VALIDATION.minInputDt, Math.min(VALIDATION.maxInputDt, input.dt)),
    forward,
    strafe,
    sprint: input.sprint === true,
    walk: false,
    crouch: Boolean(input.crouch),
    jump: Boolean(input.jump),
    slide: input.slide === true,
    ads: input.ads === true,
    firing: input.firing === true,
    yaw: normalizeYaw(input.yaw),
    pitch: clampPitch(input.pitch),
  };
}

export function sanitizeShootPacket(raw: unknown): PlayerShootPacket | null {
  if (!raw || typeof raw !== 'object') return null;
  const packet = raw as Record<string, unknown>;

  if (typeof packet.seq !== 'number' || !Number.isInteger(packet.seq) || packet.seq < 0) {
    return null;
  }
  if (typeof packet.yaw !== 'number' || !Number.isFinite(packet.yaw)) {
    return null;
  }
  if (typeof packet.pitch !== 'number' || !Number.isFinite(packet.pitch)) {
    return null;
  }
  if (
    typeof packet.clientTimeMs !== 'number' ||
    !Number.isFinite(packet.clientTimeMs) ||
    Math.abs(packet.pitch) > Math.PI
  ) {
    return null;
  }

  return {
    seq: packet.seq,
    clientTimeMs: packet.clientTimeMs,
    yaw: normalizeYaw(packet.yaw),
    pitch: Math.max(
      -PLAYER_PHYSICS.maxPitchRad,
      Math.min(PLAYER_PHYSICS.maxPitchRad, packet.pitch)
    ),
  };
}
