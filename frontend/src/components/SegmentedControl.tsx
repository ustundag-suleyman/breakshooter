export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  title?: string;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string> {
  ariaLabel: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  compact = false,
  disabled = false,
  className,
}: SegmentedControlProps<T>) {
  const rootClassName = [
    'segmented',
    compact ? 'compact' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rootClassName}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const isOptionDisabled = disabled || Boolean(opt.disabled);
        const active = opt.value === value && !opt.disabled;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-disabled={isOptionDisabled || undefined}
            className={`segmented-option${active ? ' active' : ''}${
              opt.disabled ? ' is-option-locked' : ''
            }`}
            disabled={isOptionDisabled}
            title={opt.title}
            onClick={() => {
              if (isOptionDisabled) return;
              onChange(opt.value);
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
