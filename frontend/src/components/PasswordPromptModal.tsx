import { useEffect, useState, type FormEvent } from 'react';
import {
  MATCH_END_CONFIG,
  VALIDATION,
  type ErrorCode,
  type RoomSummary,
} from '@breakshooter/shared';
import { AlertIcon, EyeIcon, EyeOffIcon, LockIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';

interface PasswordPromptModalProps {
  open: boolean;
  room: RoomSummary | null;
  code: string;
  onClose: () => void;
  onSubmit: (
    password: string
  ) => Promise<{ ok: boolean; errorCode?: ErrorCode; message?: string }>;
}

export function PasswordPromptModal({
  open,
  room,
  code,
  onClose,
  onSubmit,
}: PasswordPromptModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword('');
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
      setShake(false);
    }
  }, [open, code]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!password.trim()) {
      setError('Lütfen oda şifresini gir.');
      return;
    }

    setSubmitting(true);
    setError(null);
    const res = await onSubmit(password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.message ?? 'Oda şifresi hatalı, lütfen tekrar dene.');
      if (res.errorCode === 'INVALID_PASSWORD') {
        setShake(false);
        window.requestAnimationFrame(() => setShake(true));
      }
    }
  };

  return (
    <Modal
      open={open}
      title="Şifreli Odaya Giriş"
      size="compact"
      shake={shake}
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
            form="password-join-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            Odaya Gir
          </button>
        </>
      }
    >
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-inset)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <LockIcon size={15} style={{ color: 'var(--status-warning)', flexShrink: 0 }} />
          <span
            style={{
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {room?.name ?? `Oda #${code}`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {room && <span className="badge badge-format">{room.format}</span>}
          {room && (
            <span className="badge badge-muted">
              {MATCH_END_CONFIG[room.endCondition].shortLabel}
            </span>
          )}
          <span className="room-code-mini">#{code}</span>
        </div>
      </div>

      <form id="password-join-form" onSubmit={handleSubmit} className="field">
        <label htmlFor="room-password-input" className="field-label">
          Oda Şifresi
        </label>
        <div className="input-with-addon">
          <input
            id="room-password-input"
            type={showPassword ? 'text' : 'password'}
            className={`input${error ? ' input-error' : ''}`}
            maxLength={VALIDATION.roomPasswordMaxLength}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Şifreyi gir..."
            autoFocus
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
