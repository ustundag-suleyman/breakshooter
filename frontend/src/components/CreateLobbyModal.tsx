import { useEffect, useState, type FormEvent } from 'react';
import {
  DEFAULT_GAME_MODE,
  DEFAULT_MATCH_END_CONDITION,
  DEFAULT_MATCH_FORMAT,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  VALIDATION,
  validateRoomName,
  validateRoomPassword,
  type GameMode,
  type MatchEndCondition,
  type MatchFormat,
} from '@breakshooter/shared';
import {
  DEFAULT_PLAYABLE_MODE_ID,
  GAME_MODE_CHOICES,
} from '../data/gameModes.ts';
import { DEFAULT_MAP_ID, MAP_CATALOG, MAP_CHOICES } from '../data/maps.ts';
import { AlertIcon, EyeIcon, EyeOffIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';

interface CreateLobbyModalProps {
  open: boolean;
  nickname: string;
  onClose: () => void;
  onSubmit: (payload: {
    roomName: string;
    format: MatchFormat;
    endCondition: MatchEndCondition;
    gameMode: GameMode;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const GAME_MODE_OPTIONS = GAME_MODES.map((m) => ({
  value: m,
  label: GAME_MODE_LABELS[m],
  title: GAME_MODE_DESCRIPTIONS[m],
}));
const END_CONDITION_OPTIONS = MATCH_END_CONDITIONS.map((id) => ({
  value: id,
  label: MATCH_END_CONFIG[id].label,
}));

const DEFAULT_MAP =
  MAP_CATALOG.find((item) => item.id === DEFAULT_MAP_ID) ?? MAP_CATALOG[0];

const UPCOMING_MAP_CHOICES = MAP_CHOICES.filter((item) => !item.available);

const DEFAULT_PLAYABLE_MODE =
  GAME_MODE_CHOICES.find((item) => item.id === DEFAULT_PLAYABLE_MODE_ID && item.available) ??
  GAME_MODE_CHOICES[0];

function getFallbackFormatForMap(supportedFormats: readonly MatchFormat[]): MatchFormat {
  if (supportedFormats.includes(DEFAULT_MATCH_FORMAT)) {
    return DEFAULT_MATCH_FORMAT;
  }
  return supportedFormats[0] ?? DEFAULT_MATCH_FORMAT;
}

function getDefaultRoomName(nickname: string, mapName: string): string {
  const maxLen = VALIDATION.roomNameMaxLength;
  const trimmedNick = nickname.trim();
  if (!trimmedNick) {
    return mapName.slice(0, maxLen);
  }

  const separator = ' - ';
  const candidate = `${trimmedNick}${separator}${mapName}`;
  if (candidate.length <= maxLen) {
    return candidate;
  }

  const maxNickLen = maxLen - separator.length - mapName.length;
  if (maxNickLen <= 0) {
    return mapName.slice(0, maxLen);
  }

  const shortNick = trimmedNick.slice(0, maxNickLen).trimEnd();
  if (!shortNick) {
    return mapName.slice(0, maxLen);
  }

  return `${shortNick}${separator}${mapName}`.slice(0, maxLen);
}

export function CreateLobbyModal({
  open,
  nickname,
  onClose,
  onSubmit,
}: CreateLobbyModalProps) {
  const [selectedMapId, setSelectedMapId] = useState<string>(DEFAULT_MAP.id);
  const [selectedPlayableModeId, setSelectedPlayableModeId] = useState<string>(
    DEFAULT_PLAYABLE_MODE.id
  );
  const [roomName, setRoomName] = useState(() =>
    getDefaultRoomName(nickname, DEFAULT_MAP.name)
  );
  const [roomNameCustomized, setRoomNameCustomized] = useState(false);
  const [format, setFormat] = useState<MatchFormat>(() =>
    getFallbackFormatForMap(DEFAULT_MAP.formats)
  );
  const [gameMode, setGameMode] = useState<GameMode>(DEFAULT_GAME_MODE);
  const [endCondition, setEndCondition] = useState<MatchEndCondition>(
    DEFAULT_MATCH_END_CONDITION
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedMapId(DEFAULT_MAP.id);
      setSelectedPlayableModeId(DEFAULT_PLAYABLE_MODE.id);
      setRoomName(getDefaultRoomName(nickname, DEFAULT_MAP.name));
      setRoomNameCustomized(false);
      setFormat(getFallbackFormatForMap(DEFAULT_MAP.formats));
      setGameMode(DEFAULT_GAME_MODE);
      setEndCondition(DEFAULT_MATCH_END_CONDITION);
      setPassword('');
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open, nickname]);

  const selectedMap = MAP_CATALOG.find((item) => item.id === selectedMapId) ?? DEFAULT_MAP;
  const activePlayableMode =
    GAME_MODE_CHOICES.find(
      (item) => item.id === selectedPlayableModeId && item.available
    ) ?? DEFAULT_PLAYABLE_MODE;
  const activeFormat = selectedMap.formats.includes(format)
    ? format
    : getFallbackFormatForMap(selectedMap.formats);
  const totalPlayers = FORMAT_TEAM_CAPACITY[activeFormat] * 2;
  const defaultRoomName = getDefaultRoomName(nickname, selectedMap.name);
  const unsupportedFormats = MATCH_FORMATS.filter(
    (fmt) => !selectedMap.formats.includes(fmt)
  );
  const formatOptions = MATCH_FORMATS.map((fmt) => {
    const supported = selectedMap.formats.includes(fmt);
    return {
      value: fmt,
      label: fmt,
      disabled: !supported,
      title: supported
        ? `${fmt} · Toplam ${FORMAT_TEAM_CAPACITY[fmt] * 2} oyuncu`
        : 'AVM haritasında geçerli değil · Yeni haritalar için',
    };
  });

  const handleSelectMap = (nextMapId: string) => {
    const prevDefaultName = getDefaultRoomName(nickname, selectedMap.name);
    const nextMap = MAP_CATALOG.find((item) => item.id === nextMapId) ?? DEFAULT_MAP;
    const nextDefaultName = getDefaultRoomName(nickname, nextMap.name);
    setSelectedMapId(nextMap.id);

    if (!nextMap.formats.includes(format)) {
      setFormat(getFallbackFormatForMap(nextMap.formats));
    }

    const trimmedCurrent = roomName.trim();
    if (
      !roomNameCustomized ||
      trimmedCurrent.length === 0 ||
      trimmedCurrent === prevDefaultName
    ) {
      setRoomName(nextDefaultName);
      setRoomNameCustomized(false);
    }
  };

  const handleFormatChange = (nextFormat: MatchFormat) => {
    if (!selectedMap.formats.includes(nextFormat)) return;
    setFormat(nextFormat);
    if (error) setError(null);
  };

  const handleSelectPlayableMode = (modeId: string) => {
    const candidate = GAME_MODE_CHOICES.find(
      (item) => item.id === modeId && item.available
    );
    if (!candidate) return;
    setSelectedPlayableModeId(candidate.id);
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nameCheck = validateRoomName(roomName);
    if (!nameCheck.valid) {
      setError(nameCheck.error ?? 'Geçersiz lobi adı.');
      return;
    }

    const passCheck = validateRoomPassword(password);
    if (!passCheck.valid) {
      setError(passCheck.error ?? 'Geçersiz lobi şifresi.');
      return;
    }

    if (!selectedMap.formats.includes(activeFormat)) {
      setError(
        '4v4, 6v6 ve 8v8 formatları AVM haritasında geçerli değil; yeni haritalar için ayrılmıştır.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await onSubmit({
      roomName: nameCheck.value,
      format: activeFormat,
      endCondition,
      gameMode,
      password: passCheck.value ?? undefined,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Lobi oluşturulamadı.');
    }
  };

  return (
    <Modal
      open={open}
      title="Lobi Oluştur"
      size="xl"
      variant="carbon"
      onClose={submitting ? undefined : onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={submitting}
            onClick={onClose}
          >
            İptal
          </button>
          <button
            type="submit"
            form="create-lobby-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            Lobi Oluştur
          </button>
        </>
      }
    >
      <form id="create-lobby-form" className="create-lobby-form" onSubmit={handleSubmit}>
        <div className="create-lobby-row-2">
          <div className="field">
            <div className="field-label-row">
              <label htmlFor="create-room-name" className="field-label">
                Lobi Adı *
              </label>
              <span className="field-optional tabular-nums">
                {roomName.trim().length}/{VALIDATION.roomNameMaxLength}
              </span>
            </div>
            <input
              id="create-room-name"
              type="text"
              className="input"
              maxLength={VALIDATION.roomNameMaxLength}
              value={roomName}
              onChange={(e) => {
                const nextValue = e.target.value;
                setRoomName(nextValue);
                const trimmed = nextValue.trim();
                setRoomNameCustomized(
                  trimmed.length > 0 && trimmed !== defaultRoomName
                );
                if (error) setError(null);
              }}
              placeholder={defaultRoomName}
              autoFocus
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="create-room-password" className="field-label">
                Lobi Şifresi
              </label>
              <span className="field-optional">(İsteğe bağlı)</span>
            </div>
            <div className="input-with-addon">
              <input
                id="create-room-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                maxLength={VALIDATION.roomPasswordMaxLength}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Herkese açık lobi için boş bırak"
                autoComplete="new-password"
              />
              <button
                type="button"
                className="input-addon-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            <span className="field-hint">
              Boş bırakırsan lobi herkese açık listelenir.
            </span>
          </div>
        </div>

        <div className="field">
          <span className="field-label">Harita Seçimi</span>
          <div
            className="create-lobby-map-grid"
            role="radiogroup"
            aria-label="Harita Seçimi"
          >
            {MAP_CATALOG.map((map) => {
              const selected = map.id === selectedMapId;
              return (
                <button
                  key={map.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={submitting}
                  className={`create-lobby-map-card${selected ? ' is-selected' : ''}`}
                  onClick={() => handleSelectMap(map.id)}
                >
                  <div className="create-lobby-map-thumb">
                    <img
                      src={map.coverImage}
                      alt={map.coverAlt}
                      className="create-lobby-map-img"
                    />
                    <div className="create-lobby-map-scrim" aria-hidden="true" />
                    {selected && (
                      <span className="create-lobby-map-selected-badge">SEÇİLİ</span>
                    )}
                  </div>
                  <div className="create-lobby-map-content">
                    <div className="create-lobby-map-top">
                      <span className="create-lobby-map-name">{map.name}</span>
                      <span className="create-lobby-map-formats">
                        {map.formats.map((fmt) => (
                          <span key={fmt} className="create-lobby-map-format-chip">
                            {fmt}
                          </span>
                        ))}
                      </span>
                    </div>
                    <span className="create-lobby-map-meta">{map.shortTagline}</span>
                  </div>
                </button>
              );
            })}

            {UPCOMING_MAP_CHOICES.map((map) => (
              <button
                key={map.id}
                type="button"
                role="radio"
                aria-checked={false}
                aria-disabled={true}
                disabled
                title={`${map.name} · ${map.badge ?? 'Çok yakında'} — ${map.description}`}
                className="create-lobby-map-card is-map-locked"
              >
                <div className="create-lobby-map-content">
                  <div className="create-lobby-map-top">
                    <span className="create-lobby-map-name">{map.name}</span>
                    {map.badge && (
                      <span className="create-lobby-mode-soon-badge">{map.badge}</span>
                    )}
                  </div>
                  <span className="create-lobby-map-meta">{map.description}</span>
                </div>
              </button>
            ))}
          </div>
          <span className="field-hint">
            {selectedMap.name} · {selectedMap.playerSummary}
          </span>
        </div>

        <div className="field">
          <span className="field-label">Oyun Modu</span>
          <div
            className="create-lobby-mode-grid"
            role="radiogroup"
            aria-label="Oyun Modu"
          >
            {GAME_MODE_CHOICES.map((mode) => {
              const selected = mode.available && mode.id === activePlayableMode.id;
              const isDisabled = submitting || !mode.available;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-disabled={isDisabled || undefined}
                  disabled={isDisabled}
                  title={
                    mode.available
                      ? mode.description
                      : `${mode.name} · ${mode.badge ?? 'Çok yakında'} — ${mode.description}`
                  }
                  className={`create-lobby-mode-btn${selected ? ' is-selected' : ''}${
                    !mode.available ? ' is-mode-locked' : ''
                  }`}
                  onClick={() => handleSelectPlayableMode(mode.id)}
                >
                  <span className="create-lobby-mode-name">{mode.name}</span>
                  {!mode.available && mode.badge && (
                    <span className="create-lobby-mode-soon-badge">{mode.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="field-hint">
            {activePlayableMode.name} · {activePlayableMode.description}
          </span>
        </div>

        <div className="create-lobby-row-2">
          <div className="field">
            <span className="field-label">Maç Formatı</span>
            <SegmentedControl
              ariaLabel="Maç Formatı"
              className="create-lobby-format-segmented"
              options={formatOptions}
              value={activeFormat}
              onChange={handleFormatChange}
              disabled={submitting}
            />
            <span className="field-hint">
              {activeFormat} · Toplam {totalPlayers} oyuncu (Kırmızı vs Mavi)
            </span>
            {unsupportedFormats.length > 0 && (
              <span className="field-hint create-lobby-format-note">
                {selectedMap.id === DEFAULT_MAP_ID
                  ? '4v4, 6v6 ve 8v8 AVM haritasında geçerli değil; yeni haritalar için ayrılmıştır.'
                  : `${unsupportedFormats.join(', ')} bu haritada geçerli değil.`}
              </span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Maç Varyantı</span>
            <SegmentedControl
              ariaLabel="Maç Varyantı"
              options={GAME_MODE_OPTIONS}
              value={gameMode}
              onChange={setGameMode}
              disabled={submitting}
            />
            <span className={`field-hint${gameMode === 'shotgun_only' ? ' mode-desc-hint' : ''}`}>
              {GAME_MODE_DESCRIPTIONS[gameMode]}
            </span>
          </div>
        </div>

        <div className="field">
          <span className="field-label">Maç Bitiş Koşulu</span>
          <SegmentedControl
            ariaLabel="Maç Bitiş Koşulu"
            className="create-lobby-end-segmented"
            options={END_CONDITION_OPTIONS}
            value={endCondition}
            onChange={setEndCondition}
            disabled={submitting}
          />
          <span className="field-hint">
            Süre bazlı maçlarda eşitlik olursa Son Vuruş başlar.
          </span>
        </div>

        {error && (
          <div className="field-error" role="alert">
            <AlertIcon />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}
