import type { MapId } from '@breakshooter/shared';

export type CarbonSceneVariant = 'home' | 'lobby' | 'room';

interface CarbonSceneBgProps {
  variant?: CarbonSceneVariant;
  mapId?: MapId;
}

export function CarbonSceneBg({ variant = 'lobby', mapId }: CarbonSceneBgProps) {
  const src =
    variant === 'home'
      ? '/assets/home-hero-bg.jpg'
      : mapId === 'snow_base'
        ? '/snow-base-hero-bg.webp'
        : mapId === 'desert'
          ? '/desert-hero-bg.webp'
          : mapId === 'abandoned_port'
            ? '/port-hero-bg.webp'
            : '/avm-hero-bg.webp';

  return (
    <div className="carbon-scene-bg" aria-hidden="true">
      <img
        src={src}
        alt=""
        className="carbon-scene-img"
        decoding="async"
        fetchPriority="high"
      />
      <div className="carbon-scene-scrim" />
    </div>
  );
}
