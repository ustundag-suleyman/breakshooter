import { useEffect, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  DEFAULT_BOT_DIFFICULTY,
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
  type BotDifficulty,
  type GameMode,
  type MatchEndCondition,
  type MatchFormat,
} from '@breakshooter/shared';
import {
  DEFAULT_PLAYABLE_MODE_ID,
  GAME_MODE_CHOICES,
} from '../data/gameModes.ts';
import { DEFAULT_MAP_ID, MAP_CATALOG, MAP_CHOICES } from '../data/maps.ts';
import { AlertIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';

interface CreateBotMatchModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    format: MatchFormat;
    endCondition: MatchEndCondition;
    gameMode: GameMode;
    botDifficulty: BotDifficulty;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const GAME_MODE_OPTIONS = GAME_MODES.map((m) => ({
  value: m,
  label: GAME_MODE_LABELS[m],
  title: GAME_MODE_DESCRIPTIONS[m],
}));

const BOT_DIFFICULTY_OPTIONS = BOT_DIFFICULTIES.map((diff) => ({
  value: diff,
  label: BOT_DIFFICULTY_CONFIG[diff].label,
}));

const BOT_DIFFICULTY_HINTS: Readonly<Record<BotDifficulty, string>> = {
  easy: 'Daha yavaş tepki ve geniş isabet dağılımı — ısınmak için ideal.',
  medium: 'Dengeli tepki ve nişan hassasiyeti — standart bot maçı.',
  hard: 'Hızlı tepki, keskin nişan ve agresif taktik hamleler.',
};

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

export function CreateBotMatchModal({
  open,
  onClose,
  onSubmit,
}: CreateBotMatchModalProps) {
  const [selectedMapId, setSelectedMapId] = useState<string>(DEFAULT_MAP.id);
  const [selectedPlayableModeId, setSelectedPlayableModeId] = useState<string>(
    DEFAULT_PLAYABLE_MODE.id
  );
  const [format, setFormat] = useState<MatchFormat>(() =>
    getFallbackFormatForMap(DEFAULT_MAP.formats)
  );
  const [gameMode, setGameMode] = useState<GameMode>(DEFAULT_GAME_MODE);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>(DEFAULT_BOT_DIFFICULTY);
  const [endCondition, setEndCondition] = useState<MatchEndCondition>(
    DEFAULT_MATCH_END_CONDITION
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedMapId(DEFAULT_MAP.id);
      setSelectedPlayableModeId(DEFAULT_PLAYABLE_MODE.id);
      setFormat(getFallbackFormatForMap(DEFAULT_MAP.formats));
      setGameMode(DEFAULT_GAME_MODE);
      setBotDifficulty(DEFAULT_BOT_DIFFICULTY);
      setEndCondition(DEFAULT_MATCH_END_CONDITION);
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const selectedMap = MAP_CATALOG.find((item) => item.id === selectedMapId) ?? DEFAULT_MAP;
  const activePlayableMode =
    GAME_MODE_CHOICES.find(
      (item) => item.id === selectedPlayableModeId && item.available
    ) ?? DEFAULT_PLAYABLE_MODE;
  const activeFormat = selectedMap.formats.includes(format)
    ? format
    : getFallbackFormatForMap(selectedMap.formats);
  const totalPlayers = FORMAT_TEAM_CAPACITY[activeFormat] * 2;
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
    const nextMap = MAP_CATALOG.find((item) => item.id === nextMapId) ?? DEFAULT_MAP;
    setSelectedMapId(nextMap.id);

    if (!nextMap.formats.includes(format)) {
      setFormat(getFallbackFormatForMap(nextMap.formats));
    }
    if (error) setError(null);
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

    if (!selectedMap.formats.includes(activeFormat)) {
      setError(
        '4v4, 6v6 ve 8v8 formatları AVM haritasında geçerli değil; yeni haritalar için ayrılmıştır.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await onSubmit({
      format: activeFormat,
      endCondition,
      gameMode,
      botDifficulty,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Bot maçı başlatılamadı.');
    }
  };

  return (
    <Modal
      open={open}
      title="Bot Maçı Oluştur"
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
            form="create-bot-match-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            Bot Maçı Başlat
          </button>
        </>
      }
    >
      <form id="create-bot-match-form" className="create-lobby-form" onSubmit={handleSubmit}>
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
              {activeFormat} · Toplam {totalPlayers} oyuncu (Sen + {totalPlayers - 1} bot)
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
          <span className="field-label">Bot Zorluğu</span>
          <SegmentedControl
            ariaLabel="Bot Zorluğu"
            options={BOT_DIFFICULTY_OPTIONS}
            value={botDifficulty}
            onChange={setBotDifficulty}
            disabled={submitting}
          />
          <span className="field-hint">
            {BOT_DIFFICULTY_HINTS[botDifficulty]}
          </span>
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
