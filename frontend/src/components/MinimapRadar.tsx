import type { MapId } from '@breakshooter/shared';

interface MinimapRadarProps {
  visible: boolean;
  isPoligon: boolean;
  mapId?: MapId;
  canvasRef?: (el: HTMLCanvasElement | null) => void;
}

/**
 * Sol üst kare taktik mini harita kabuğu (v1.4.0 çoklu harita + dikey katman).
 * Tüm çizim GameEngine -> MinimapRenderer üzerinden saf Canvas 2D ile yürür (sıfır React re-render).
 */
export function MinimapRadar({
  visible,
  isPoligon,
  mapId,
  canvasRef,
}: MinimapRadarProps) {
  if (!visible) return null;

  return (
    <div
      className={`hud-minimap-frame${isPoligon ? ' is-poligon' : ''}`}
      data-minimap-mode={isPoligon ? 'poligon' : 'multiplayer'}
      data-minimap-map={mapId}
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
