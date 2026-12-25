import { useEffect, type ReactNode } from 'react';
import { CloseIcon } from './Icons.tsx';

interface ModalProps {
  open: boolean;
  title: string;
  onClose?: () => void;
  size?: 'default' | 'compact' | 'wide';
  variant?: 'default' | 'carbon';
  shake?: boolean;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  title,
  onClose,
  size = 'default',
  variant = 'default',
  shake = false,
  headerRight,
  footer,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isCarbon = variant === 'carbon';

  return (
    <div
      className={`modal-backdrop${isCarbon ? ' carbon-modal-backdrop' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div
        className={`modal-card${isCarbon ? ' carbon-modal' : ''}${size !== 'default' ? ` ${size}` : ''}${shake ? ' shake' : ''}`}
      >
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {headerRight}
            {onClose && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={onClose}
                aria-label="Kapat"
              >
                <CloseIcon size={15} />
              </button>
            )}
          </div>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
