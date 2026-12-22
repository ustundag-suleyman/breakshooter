import { APP_VERSION } from '@breakshooter/shared';

interface BrandMarkProps {
  compact?: boolean;
  onClick?: () => void;
}

export function BrandMark({ compact = false, onClick }: BrandMarkProps) {
  const content = (
    <>
      <span className="brand-wordmark">
        breakshooter
        <span className="brand-pixel-dot" aria-hidden="true" />
      </span>
      <span className="brand-version">{APP_VERSION}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={`brand-mark${compact ? ' compact' : ''}`}
        onClick={onClick}
        aria-label={`breakshooter ${APP_VERSION}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`brand-mark${compact ? ' compact' : ''}`}>
      {content}
    </div>
  );
}
