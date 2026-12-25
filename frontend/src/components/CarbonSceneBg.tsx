export function CarbonSceneBg() {
  return (
    <div className="carbon-scene-bg" aria-hidden="true">
      <img
        src="/avm-hero-bg.webp"
        alt=""
        className="carbon-scene-img"
        decoding="async"
        fetchPriority="high"
      />
      <div className="carbon-scene-scrim" />
    </div>
  );
}
