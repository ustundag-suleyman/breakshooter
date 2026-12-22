import { useEffect, useState, type FormEvent } from 'react';
import { VALIDATION, validateNickname } from '@breakshooter/shared';
import { AlertIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';

interface QuickNicknameModalProps {
  open: boolean;
  roomCode: string;
  roomName?: string;
  initialValue: string;
  onCancel: () => void;
  onConfirm: (validNickname: string) => void;
}

export function QuickNicknameModal({
  open,
  roomCode,
  roomName,
  initialValue,
  onCancel,
  onConfirm,
}: QuickNicknameModalProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setError(null);
    }
  }, [open, initialValue]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateNickname(value);
    if (!check.valid) {
      setError(check.error ?? 'Kullanıcı adı 2–16 karakter arasında olmalıdır.');
      return;
    }
    setError(null);
    onConfirm(check.value);
  };

  return (
    <Modal
      open={open}
      title={`Odaya Katıl (#${roomCode})`}
      size="compact"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            İptal
          </button>
          <button type="submit" form="quick-nick-form" className="btn btn-primary">
            Devam Et
          </button>
        </>
      }
    >
      {roomName && (
        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
          <strong>{roomName}</strong> odasına katılmak için bir kullanıcı adı belirle.
        </div>
      )}

      <form id="quick-nick-form" onSubmit={handleSubmit} className="field">
        <div className="field-label-row">
          <label htmlFor="quick-nick-input" className="field-label">
            Kullanıcı Adı
          </label>
          <span className="field-optional tabular-nums">
            {value.trim().length}/{VALIDATION.nicknameMaxLength}
          </span>
        </div>
        <input
          id="quick-nick-input"
          type="text"
          className={`input${error ? ' input-error' : ''}`}
          maxLength={VALIDATION.nicknameMaxLength}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Kaptan_99"
          autoFocus
        />
        {error ? (
          <div className="field-error" role="alert">
            <AlertIcon />
            <span>{error}</span>
          </div>
        ) : (
          <span className="field-hint">
            2–16 karakter; harf, rakam, boşluk, &quot;_&quot; ve &quot;-&quot;
          </span>
        )}
      </form>
    </Modal>
  );
}
