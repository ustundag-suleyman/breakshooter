interface MinimapRadarProps {
  visible: boolean;
  isPoligon: boolean;
  canvasRef?: (el: HTMLCanvasElement | null) => void;
}

/**
 * Sol üst kare taktik mini harita kabuğu (v0.9.1).
 * Tüm çizim GameEngine -> MinimapRenderer üzerinden saf Canvas 2D ile yürür (sıfır React re-render).
 */
export function MinimapRadar({
  visible,
  isPoligon,
  canvasRef,
}: MinimapRadarProps) {
  if (!visible) return null;

  return (
    <div
      className={`hud-minimap-frame${isPoligon ? ' is-poligon' : ''}`}
      data-minimap-mode={isPoligon ? 'poligon' : 'multiplayer'}
    >
      <canvas
        ref={canvasRef}
        className="hud-minimap-canvas"
        role="img"
        aria-label="Taktik mini harita"
      />
    </div>
  );
}
