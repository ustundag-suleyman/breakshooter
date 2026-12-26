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

const FORMAT_OPTIONS = MATCH_FORMATS.map((f) => ({ value: f, label: f }));
const GAME_MODE_OPTIONS = GAME_MODES.map((m) => ({
  value: m,
  label: GAME_MODE_LABELS[m],
  title: GAME_MODE_DESCRIPTIONS[m],
}));
const END_CONDITION_OPTIONS = MATCH_END_CONDITIONS.map((id) => ({
  value: id,
  label: MATCH_END_CONFIG[id].label,
}));

export function CreateLobbyModal({
  open,
  nickname,
  onClose,
  onSubmit,
}: CreateLobbyModalProps) {
  const [roomName, setRoomName] = useState('');
  const [format, setFormat] = useState<MatchFormat>(DEFAULT_MATCH_FORMAT);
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
      const base = nickname.trim();
      setRoomName(base ? `${base} · AVM Kapışma`.slice(0, VALIDATION.roomNameMaxLength) : 'AVM Kapışma #1');
      setFormat(DEFAULT_MATCH_FORMAT);
      setGameMode(DEFAULT_GAME_MODE);
      setEndCondition(DEFAULT_MATCH_END_CONDITION);
      setPassword('');
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open, nickname]);

  const totalPlayers = FORMAT_TEAM_CAPACITY[format] * 2;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nameCheck = validateRoomName(roomName);
    if (!nameCheck.valid) {
      setError(nameCheck.error ?? 'Geçersiz oda adı.');
      return;
    }

    const passCheck = validateRoomPassword(password);
    if (!passCheck.valid) {
      setError(passCheck.error ?? 'Geçersiz oda şifresi.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await onSubmit({
      roomName: nameCheck.value,
      format,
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
      <form id="create-lobby-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="create-room-name" className="field-label">
              Oda Adı *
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
              setRoomName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="AVM Kapışma #1"
            autoFocus
          />
        </div>

        <div className="field">
          <span className="field-label">Maç Formatı (Takım Ölüm Maçı)</span>
          <SegmentedControl
            ariaLabel="Maç Formatı"
            options={FORMAT_OPTIONS}
            value={format}
            onChange={setFormat}
            disabled={submitting}
          />
          <span className="field-hint">
            {format} · Toplam {totalPlayers} oyuncu (Kırmızı vs Mavi)
          </span>
        </div>

        <div className="field">
          <span className="field-label">Oyun Modu</span>
          <SegmentedControl
            ariaLabel="Oyun Modu"
            options={GAME_MODE_OPTIONS}
            value={gameMode}
            onChange={setGameMode}
            disabled={submitting}
          />
          <span className={`field-hint${gameMode === 'shotgun_only' ? ' mode-desc-hint' : ''}`}>
            {GAME_MODE_DESCRIPTIONS[gameMode]}
          </span>
        </div>

        <div className="field">
          <span className="field-label">Maç Bitiş Koşulu</span>
          <SegmentedControl
            ariaLabel="Maç Bitiş Koşulu"
            options={END_CONDITION_OPTIONS}
            value={endCondition}
            onChange={setEndCondition}
            disabled={submitting}
          />
          <span className="field-hint">
            Süre bazlı maçlarda eşitlik olursa Son Vuruş başlar.
          </span>
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="create-room-password" className="field-label">
              Oda Şifresi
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
              placeholder="Herkese açık oda için boş bırak"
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
            Boş bırakırsan oda herkese açık listelenir.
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
