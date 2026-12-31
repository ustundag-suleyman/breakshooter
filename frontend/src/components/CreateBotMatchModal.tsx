import { useEffect, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  CTF_END_CONDITIONS,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  getDefaultEndConditionForMode,
  isModeSupportedEndCondition,
  isRestrictedGameMode,
  type BotDifficulty,
  type GameMode,
  type MapId,
  type MatchEndCondition,
  type MatchFormat,
  type MatchMode,
} from '@breakshooter/shared';
import { GAME_MODE_CHOICES } from '../data/gameModes.ts';
import {
  MAP_CATALOG,
  MAP_CHOICES,
  getMapCatalogItem,
  getMapFormatHint,
  getUnsupportedFormatTitle,
} from '../data/maps.ts';
import { AlertIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';

interface CreateBotMatchModalProps {
  open: boolean;
  initialMapId?: MapId;
  initialMatchMode?: MatchMode;
  onClose: () => void;
  onSubmit: (payload: {
    mapId: MapId;
    matchMode: MatchMode;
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

const TDM_END_CONDITIONS = MATCH_END_CONDITIONS.filter(
  (id) => MATCH_END_CONFIG[id].mode !== 'flags'
);

const BOT_DIFFICULTY_OPTIONS = BOT_DIFFICULTIES.map((diff) => ({
  value: diff,
  label: BOT_DIFFICULTY_CONFIG[diff].label,
}));

const BOT_DIFFICULTY_HINTS: Readonly<Record<BotDifficulty, string>> = {
  easy: 'Daha yavaş tepki ve geniş isabet dağılımı — ısınmak için ideal.',
  medium: 'Dengeli tepki ve nişan hassasiyeti — standart bot maçı.',
  hard: 'Hızlı tepki, keskin nişan ve agresif taktik hamleler.',
};

const UPCOMING_MAP_CHOICES = MAP_CHOICES.filter((item) => !item.available);

export function CreateBotMatchModal({
  open,
  initialMapId = DEFAULT_MAP_ID,
  initialMatchMode = DEFAULT_MATCH_MODE,
  onClose,
  onSubmit,
}: CreateBotMatchModalProps) {
  const initialMap = getMapCatalogItem(initialMapId);
  const [selectedMapId, setSelectedMapId] = useState<MapId>(initialMap.id);
  const [matchMode, setMatchMode] = useState<MatchMode>(initialMatchMode);
  const [format, setFormat] = useState<MatchFormat>(initialMap.defaultFormat);
  const [gameMode, setGameMode] = useState<GameMode>(DEFAULT_GAME_MODE);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>(DEFAULT_BOT_DIFFICULTY);
  const [endCondition, setEndCondition] = useState<MatchEndCondition>(() =>
    getDefaultEndConditionForMode(initialMatchMode, initialMap.defaultFormat)
  );
  const [endConditionCustomized, setEndConditionCustomized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const startMap = getMapCatalogItem(initialMapId);
      setSelectedMapId(startMap.id);
      setMatchMode(initialMatchMode);
      setFormat(startMap.defaultFormat);
      setGameMode(DEFAULT_GAME_MODE);
      setBotDifficulty(DEFAULT_BOT_DIFFICULTY);
      setEndCondition(getDefaultEndConditionForMode(initialMatchMode, startMap.defaultFormat));
      setEndConditionCustomized(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialMapId, initialMatchMode]);

  const selectedMap = getMapCatalogItem(selectedMapId);
  const isCtfMode = matchMode === 'capture_the_flag';
  const activePlayableMode =
    GAME_MODE_CHOICES.find((item) => item.id === matchMode && item.available) ??
    GAME_MODE_CHOICES[0];
  const activeFormat = selectedMap.formats.includes(format)
    ? format
    : selectedMap.defaultFormat;
  const activeEndCondition = isModeSupportedEndCondition(
    matchMode,
    activeFormat,
    endCondition
  )
    ? endCondition
    : getDefaultEndConditionForMode(matchMode, activeFormat);
  const isLargeFormat = FORMAT_TEAM_CAPACITY[activeFormat] >= 4;
  const totalPlayers = FORMAT_TEAM_CAPACITY[activeFormat] * 2;
  const unsupportedFormats = MATCH_FORMATS.filter(
    (fmt) => !selectedMap.formats.includes(fmt)
  );
  const unsupportedFormatTitle = getUnsupportedFormatTitle(selectedMap.id);
  const unsupportedEndTitle = isLargeFormat
    ? '1v1 ve 2v2 maçlarda geçerli'
    : '4v4 ve 6v6 maçlarda geçerli';
  const endConditionFormatHint = isCtfMode
    ? `${activeEndCondition === 'flags_5' ? '20' : '15'} dakika tavan süre · Süre dolduğunda skor eşitse Altın Bayrak uzatması başlar (ilk bayrak teslimi kazanır).`
    : isLargeFormat
      ? '4v4 ve 6v6 maçlarda 50–100 öldürme veya 10–30 dakika seçilebilir.'
      : '1v1 ve 2v2 maçlarda 10–25 öldürme veya 5–10 dakika seçilebilir.';
  const formatOptions = MATCH_FORMATS.map((fmt) => {
    const supported = selectedMap.formats.includes(fmt);
    return {
      value: fmt,
      label: fmt,
      disabled: !supported,
      title: supported
        ? `${fmt} · Toplam ${FORMAT_TEAM_CAPACITY[fmt] * 2} oyuncu`
        : unsupportedFormatTitle,
    };
  });
  const endConditionOptions = (isCtfMode ? CTF_END_CONDITIONS : TDM_END_CONDITIONS).map(
    (id) => {
      const supported = isModeSupportedEndCondition(matchMode, activeFormat, id);
      const cfg = MATCH_END_CONFIG[id];
      return {
        value: id,
        label: cfg.label,
        disabled: !supported,
        title: supported ? cfg.label : unsupportedEndTitle,
      };
    }
  );

  const handleSelectMap = (nextMapId: MapId) => {
    const nextMap = getMapCatalogItem(nextMapId);
    setSelectedMapId(nextMap.id);

    const nextFormat = nextMap.formats.includes(format)
      ? format
      : nextMap.defaultFormat;
    if (nextFormat !== format) {
      setFormat(nextFormat);
    }
    if (!isModeSupportedEndCondition(matchMode, nextFormat, endCondition)) {
      setEndCondition(getDefaultEndConditionForMode(matchMode, nextFormat));
    } else if (!endConditionCustomized && !isCtfMode) {
      setEndCondition(nextMap.defaultEndCondition);
    }
    if (error) setError(null);
  };

  const handleFormatChange = (nextFormat: MatchFormat) => {
    if (!selectedMap.formats.includes(nextFormat)) return;
    setFormat(nextFormat);
    if (!isModeSupportedEndCondition(matchMode, nextFormat, endCondition)) {
      setEndCondition(getDefaultEndConditionForMode(matchMode, nextFormat));
    }
    if (error) setError(null);
  };

  const handleEndConditionChange = (nextEnd: MatchEndCondition) => {
    if (!isModeSupportedEndCondition(matchMode, activeFormat, nextEnd)) return;
    setEndCondition(nextEnd);
    setEndConditionCustomized(true);
    if (error) setError(null);
  };

  const handleSelectPlayableMode = (modeId: string) => {
    if (modeId !== 'team_deathmatch' && modeId !== 'capture_the_flag') return;
    if (modeId === matchMode) return;
    setMatchMode(modeId);
    if (!isModeSupportedEndCondition(modeId, activeFormat, endCondition)) {
      setEndCondition(getDefaultEndConditionForMode(modeId, activeFormat));
      setEndConditionCustomized(false);
    }
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!selectedMap.formats.includes(activeFormat)) {
      setError('Seçili maç formatı bu haritada desteklenmiyor.');
      return;
    }

    if (!isModeSupportedEndCondition(matchMode, activeFormat, activeEndCondition)) {
      setError('Seçili maç bitiş koşulu bu oyun modunda desteklenmiyor.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await onSubmit({
      mapId: selectedMap.id,
      matchMode,
      format: activeFormat,
      endCondition: activeEndCondition,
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
              const selected = map.id === selectedMap.id;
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
              const selected = mode.available && mode.id === matchMode;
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
                {getMapFormatHint(selectedMap.id)}
              </span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Maç Varyantı</span>
            <SegmentedControl
              ariaLabel="Maç Varyantı"
              className="create-lobby-variant-segmented"
              options={GAME_MODE_OPTIONS}
              value={gameMode}
              onChange={setGameMode}
              disabled={submitting}
            />
            <span
              className={`field-hint${isRestrictedGameMode(gameMode) ? ' mode-desc-hint' : ''}`}
            >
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
            className={
              isCtfMode ? 'create-lobby-ctf-end-segmented' : 'create-lobby-end-segmented'
            }
            options={endConditionOptions}
            value={activeEndCondition}
            onChange={handleEndConditionChange}
            disabled={submitting}
          />
          <span className="field-hint create-lobby-format-note">
            {endConditionFormatHint}
          </span>
          {!isCtfMode && (
            <span className="field-hint">
              Süre bazlı maçlarda eşitlik olursa Son Vuruş başlar.
            </span>
          )}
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
