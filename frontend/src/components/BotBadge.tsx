import { BOT_DIFFICULTY_CONFIG, type BotDifficulty } from '@breakshooter/shared';

export type BotBadgeVariant = 'default' | 'compact' | 'micro';

interface BotBadgeProps {
  variant?: BotBadgeVariant;
  className?: string;
}

export function BotBadge({ variant = 'default', className }: BotBadgeProps) {
  const variantClass =
    variant === 'compact' ? ' is-compact' : variant === 'micro' ? ' is-micro' : '';
  return (
    <span
      className={`bot-badge${variantClass}${className ? ` ${className}` : ''}`}
      aria-label="Bot oyuncu"
      title="Yapay zekâ bot"
    >
      BOT
    </span>
  );
}

interface BotDifficultyBadgeProps {
  difficulty: BotDifficulty;
  prefix?: string;
  className?: string;
}

export function BotDifficultyBadge({
  difficulty,
  prefix,
  className,
}: BotDifficultyBadgeProps) {
  const label = BOT_DIFFICULTY_CONFIG[difficulty].label;
  return (
    <span
      className={`badge-bot-diff is-${difficulty}${className ? ` ${className}` : ''}`}
      title={`Bot zorluğu: ${label}`}
    >
      {prefix ? `${prefix}${label}` : label}
    </span>
  );
}
