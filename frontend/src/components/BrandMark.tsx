import { APP_VERSION } from '@breakshooter/shared';

interface BrandMarkProps {
  compact?: boolean;
  variant?: 'default' | 'tactical';
  onClick?: () => void;
}

export function BrandMark({
  compact = false,
  variant = 'default',
  onClick,
}: BrandMarkProps) {
  const isTactical = variant === 'tactical';

  const content = (
    <>
      <span
        className={`brand-wordmark${isTactical ? ' brand-wordmark--tactical' : ''}`}
      >
        {isTactical ? (
          <>
            <span className="brand-word-break">break</span>
            <span className="brand-word-shooter">shooter</span>
            <svg
              width={14}
              height={14}
              viewBox="0 0 14 14"
              shapeRendering="crispEdges"
              className="brand-crosshair-plus"
              aria-hidden="true"
            >
              <rect x="6" y="1" width="2" height="12" fill="#E54840" />
              <rect x="1" y="6" width="12" height="2" fill="#E54840" />
              <rect x="6" y="6" width="2" height="2" fill="#FFD4D1" />
              <rect x="5" y="1" width="1" height="2" fill="#FF8A84" />
              <rect x="8" y="11" width="1" height="2" fill="#991B1B" />
            </svg>
          </>
        ) : (
          <>
            breakshooter
            <span className="brand-pixel-dot" aria-hidden="true" />
          </>
        )}
      </span>
      <span className="brand-version">{APP_VERSION}</span>
    </>
  );

  const classes = `brand-mark${compact ? ' compact' : ''}${
    isTactical ? ' brand-mark--tactical' : ''
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        aria-label={`breakshooter ${APP_VERSION}`}
      >
        {content}
      </button>
    );
  }

  return <div className={classes}>{content}</div>;
}
