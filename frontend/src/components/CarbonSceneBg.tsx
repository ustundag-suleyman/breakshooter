export type CarbonSceneVariant = 'home' | 'lobby' | 'room';

interface CarbonSceneBgProps {
  variant?: CarbonSceneVariant;
}

export function CarbonSceneBg({ variant = 'lobby' }: CarbonSceneBgProps) {
  const src = variant === 'home' ? '/assets/home-hero-bg.jpg' : '/avm-hero-bg.webp';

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
