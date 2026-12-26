import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PISTOL_CONFIG, type EquipmentSlot, type GameMode } from '@breakshooter/shared';
import type { EngineSessionMode } from '../game/GameEngine.ts';
import { PixelSyringeGlyph } from './Icons.tsx';

interface TabletTouchControlsProps {
  visible: boolean;
  mode: EngineSessionMode;
  gameMode?: GameMode;
  isSpectator: boolean;
  isCrouching: boolean;
  activeSlot: EquipmentSlot;
  grenades: number;
  hp: number;
  maxHp: number;
  healCharges: number;
  isHealing: boolean;
  canReload: boolean;
  isReloading: boolean;
  onMoveChange: (forward: number, strafe: number, sprint: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFireChange: (firing: boolean) => void;
  onAdsChange: (ads: boolean) => void;
  onJumpChange: (jumping: boolean) => void;
  onToggleCrouch: () => void;
  onReload: () => void;
  onHeal: () => void;
  onSelectSlot: (slot: EquipmentSlot) => void;
  onSpectatePrev: () => void;
  onSpectateNext: () => void;
}

const JOYSTICK_MAX_RADIUS = 46;
const JOYSTICK_DEADZONE = 0.12;

function safeSetPointerCapture(el: Element, pointerId: number): void {
  try {
    el.setPointerCapture?.(pointerId);
  } catch {
    // Synthetic veya iptal edilmiş pointer durumunda sessiz geç
  }
}

function safeReleasePointerCapture(el: Element, pointerId: number): void {
  try {
    if (el.hasPointerCapture?.(pointerId)) {
      el.releasePointerCapture(pointerId);
    }
  } catch {
    // Zaten bırakılmış olabilir
  }
}

/**
 * Yalnızca tablet cihazlarda (hasTouch && kısa kenar >= 600px) aktif olan
 * multi-touch (pointerId izolasyonlu) dokunmatik oynanış katmanı.
 * v0.5: Otomatik koşu kaldırıldı (analog joystick hızı); 4 slotlu dokunmatik ekipman şeridi
 * (Silah / M1911 / Bıçak / Bomba ×1), hem ana silahta hem M1911 tabancada çalışan ↻ R ve bas/bırak ⊕ Nişan tuşları.
 */
export function TabletTouchControls({
  visible,
  mode,
  gameMode = 'standard',
  isSpectator,
  isCrouching,
  activeSlot,
  grenades,
  hp,
  maxHp,
  healCharges,
  isHealing,
  canReload,
  isReloading,
  onMoveChange,
  onLookDelta,
  onFireChange,
  onAdsChange,
  onJumpChange,
  onToggleCrouch,
  onReload,
  onHeal,
  onSelectSlot,
  onSpectatePrev,
  onSpectateNext,
}: TabletTouchControlsProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerIdRef = useRef<number | null>(null);
  const fireLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const adsPointerIdRef = useRef<number | null>(null);
  const adsLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpPointerIdRef = useRef<number | null>(null);
  const joyVectorRef = useRef<{ forward: number; strafe: number }>({
    forward: 0,
    strafe: 0,
  });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [fireActive, setFireActive] = useState(false);
  const [adsActive, setAdsActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);

  const isShotgunOnly = mode === 'multiplayer' && gameMode === 'shotgun_only';
  const isFirearmSlot = activeSlot === 'primary' || activeSlot === 'pistol';
  const canAds = isFirearmSlot && !isReloading;

  useEffect(() => {
    if (!visible) {
      joyPointerIdRef.current = null;
      lookPointerIdRef.current = null;
      firePointerIdRef.current = null;
      adsPointerIdRef.current = null;
      jumpPointerIdRef.current = null;
      joyVectorRef.current = { forward: 0, strafe: 0 };
      setKnobOffset({ x: 0, y: 0 });
      setJoyActive(false);
      setFireActive(false);
      setAdsActive(false);
      setJumpActive(false);
      onMoveChange(0, 0, false);
      onFireChange(false);
      onAdsChange(false);
      onJumpChange(false);
    }
  }, [visible, onMoveChange, onFireChange, onAdsChange, onJumpChange]);

  useEffect(() => {
    if (!canAds && adsActive) {
      adsPointerIdRef.current = null;
      setAdsActive(false);
      onAdsChange(false);
    }
  }, [canAds, adsActive, onAdsChange]);

  useEffect(() => {
    return () => {
      onMoveChange(0, 0, false);
      onFireChange(false);
      onAdsChange(false);
      onJumpChange(false);
    };
  }, [onMoveChange, onFireChange, onAdsChange, onJumpChange]);

  useEffect(() => {
    if (joyPointerIdRef.current === null) return;
    const { forward, strafe } = joyVectorRef.current;
    onMoveChange(forward, strafe, false);
  }, [isCrouching, onMoveChange]);

  if (!visible) return null;

  if (isSpectator) {
    return (
      <div className="touch-controls-layer" aria-label="Tablet izleyici kontrolleri">
        <div className="touch-spectate-bar">
          <button
            type="button"
            className="touch-spectate-btn"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSpectatePrev();
            }}
          >
            ← Önceki Oyuncu
          </button>
          <button
            type="button"
            className="touch-spectate-btn"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSpectateNext();
            }}
          >
            Sonraki Oyuncu →
          </button>
        </div>
      </div>
    );
  }

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      const scale = JOYSTICK_MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });

    const normX = dx / JOYSTICK_MAX_RADIUS;
    const normY = -dy / JOYSTICK_MAX_RADIUS;
    const mag = Math.hypot(normX, normY);
    const strafe = mag < JOYSTICK_DEADZONE ? 0 : Math.max(-1, Math.min(1, normX));
    const forward = mag < JOYSTICK_DEADZONE ? 0 : Math.max(-1, Math.min(1, normY));

    joyVectorRef.current = { forward, strafe };
    onMoveChange(forward, strafe, false);
  };

  const handleJoyDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    joyPointerIdRef.current = e.pointerId;
    safeSetPointerCapture(e.currentTarget, e.pointerId);
    setJoyActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    joyPointerIdRef.current = null;
    safeReleasePointerCapture(e.currentTarget, e.pointerId);
    joyVectorRef.current = { forward: 0, strafe: 0 };
    setKnobOffset({ x: 0, y: 0 });
    setJoyActive(false);
    onMoveChange(0, 0, false);
  };

  const handleLookDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null) return;
    e.preventDefault();
    lookPointerIdRef.current = e.pointerId;
    lookLastPosRef.current = { x: e.clientX, y: e.clientY };
    safeSetPointerCapture(e.currentTarget, e.pointerId);
  };

  const handleLookMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - lookLastPosRef.current.x;
    const dy = e.clientY - lookLastPosRef.current.y;
    lookLastPosRef.current = { x: e.clientX, y: e.clientY };
    if (dx !== 0 || dy !== 0) {
      onLookDelta(dx, dy);
    }
  };

  const handleLookEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    lookPointerIdRef.current = null;
    safeReleasePointerCapture(e.currentTarget, e.pointerId);
  };

  const handleFireDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (firePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    firePointerIdRef.current = e.pointerId;
    fireLastPosRef.current = { x: e.clientX, y: e.clientY };
    safeSetPointerCapture(e.currentTarget, e.pointerId);
    setFireActive(true);
    onFireChange(true);
  };

  const handleFireMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (firePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - fireLastPosRef.current.x;
    const dy = e.clientY - fireLastPosRef.current.y;
    fireLastPosRef.current = { x: e.clientX, y: e.clientY };
    if (dx !== 0 || dy !== 0) {
      onLookDelta(dx, dy);
    }
  };

  const handleFireEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (firePointerIdRef.current !== e.pointerId) return;
    firePointerIdRef.current = null;
    safeReleasePointerCapture(e.currentTarget, e.pointerId);
    setFireActive(false);
    onFireChange(false);
  };

  const handleAdsDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canAds || adsPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    adsPointerIdRef.current = e.pointerId;
    adsLastPosRef.current = { x: e.clientX, y: e.clientY };
    safeSetPointerCapture(e.currentTarget, e.pointerId);
    setAdsActive(true);
    onAdsChange(true);
  };

  const handleAdsMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (adsPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - adsLastPosRef.current.x;
    const dy = e.clientY - adsLastPosRef.current.y;
    adsLastPosRef.current = { x: e.clientX, y: e.clientY };
    if (dx !== 0 || dy !== 0) {
      onLookDelta(dx, dy);
    }
  };

  const handleAdsEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (adsPointerIdRef.current !== e.pointerId) return;
    adsPointerIdRef.current = null;
    safeReleasePointerCapture(e.currentTarget, e.pointerId);
    setAdsActive(false);
    onAdsChange(false);
  };

  const handleJumpDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (jumpPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    jumpPointerIdRef.current = e.pointerId;
    safeSetPointerCapture(e.currentTarget, e.pointerId);
    setJumpActive(true);
    onJumpChange(true);
  };

  const handleJumpEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (jumpPointerIdRef.current !== e.pointerId) return;
    jumpPointerIdRef.current = null;
    safeReleasePointerCapture(e.currentTarget, e.pointerId);
    setJumpActive(false);
    onJumpChange(false);
  };

  const fireLabel =
    activeSlot === 'knife' ? 'VUR' : activeSlot === 'grenade' ? 'AT' : 'ATEŞ';
  const reloadEnabled = isFirearmSlot && canReload && !isReloading;
  const canHeal = healCharges > 0 && !isHealing && (mode === 'poligon' || hp < maxHp);
  const healBtnClass = [
    'touch-btn',
    'touch-btn-sm',
    'touch-btn-heal',
    isHealing ? 'active' : canHeal ? 'ready' : 'dimmed',
  ].join(' ');

  return (
    <div className="touch-controls-layer" aria-label="Tablet dokunmatik oyun kontrolleri">
      {/* Sağ yarım: Dokunmatik bakış/nişan yüzeyi */}
      <div
        className="touch-look-zone"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
        aria-label="Bakış ve nişan alanı"
      />

      {/* Sol alt-orta: Sanal Joystick (tam itiş = normal hız, hafif itiş = analog yavaş hız) */}
      <div
        ref={joyBaseRef}
        className={`touch-joystick${joyActive ? ' active' : ''}`}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyEnd}
        onPointerCancel={handleJoyEnd}
        aria-label="Hareket joysticki"
      >
        <div
          className="touch-joystick-knob"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Sağ ergonomik aksiyon kümesi (slot şeridinin ve silah göstergesinin üzerinde, 0px çakışma) */}
      <div className="touch-action-cluster">
        <div className="touch-action-row">
          <button
            type="button"
            className={`touch-btn touch-btn-sm${!reloadEnabled ? ' dimmed' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (reloadEnabled) onReload();
            }}
            aria-label="Şarjör doldur"
          >
            <span className="touch-btn-glyph">↻</span>
            <span className="touch-btn-label">R</span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn-sm${adsActive ? ' active' : ''}${
              !canAds ? ' dimmed' : ''
            }`}
            onPointerDown={handleAdsDown}
            onPointerMove={handleAdsMove}
            onPointerUp={handleAdsEnd}
            onPointerCancel={handleAdsEnd}
            aria-pressed={adsActive}
            aria-label="Yakınlaştır (basılı tut)"
          >
            <span className="touch-btn-glyph">⊕</span>
            <span className="touch-btn-label">Nişan</span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn-sm${jumpActive ? ' active' : ''}`}
            onPointerDown={handleJumpDown}
            onPointerUp={handleJumpEnd}
            onPointerCancel={handleJumpEnd}
            aria-label="Zıpla"
          >
            <span className="touch-btn-glyph">⬆</span>
            <span className="touch-btn-label">Zıpla</span>
          </button>
        </div>

        <div className="touch-action-row">
          <button
            type="button"
            className={healBtnClass}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (canHeal) onHeal();
            }}
            aria-label="Can İğnesi (+50 HP)"
          >
            <PixelSyringeGlyph
              size={18}
              depleted={healCharges === 0 && !isHealing}
              healing={isHealing}
            />
            <span className="touch-btn-label tabular-nums">×{healCharges}</span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn-sm${isCrouching ? ' active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleCrouch();
            }}
            aria-pressed={isCrouching}
            aria-label="Eğil"
          >
            <span className="touch-btn-glyph">⬇</span>
            <span className="touch-btn-label">Eğil</span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn-fire${fireActive ? ' active' : ''}`}
            onPointerDown={handleFireDown}
            onPointerMove={handleFireMove}
            onPointerUp={handleFireEnd}
            onPointerCancel={handleFireEnd}
            aria-label={fireLabel}
          >
            <span className="touch-btn-fire-text">{fireLabel}</span>
          </button>
        </div>
      </div>

      {/* Sağ alt keskin piksel dokunmatik ekipman slot şeridi (Yıkıcı Mod'da yalnızca Silah + Bıçak) */}
      <div className="touch-slot-strip" role="group" aria-label="Dokunmatik ekipman seçici">
        <button
          type="button"
          className={`touch-slot-btn${activeSlot === 'primary' ? ' active' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelectSlot('primary');
          }}
        >
          Silah
        </button>
        {!isShotgunOnly && (
          <button
            type="button"
            className={`touch-slot-btn${activeSlot === 'pistol' ? ' active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelectSlot('pistol');
            }}
          >
            {PISTOL_CONFIG.shortName}
          </button>
        )}
        <button
          type="button"
          className={`touch-slot-btn${activeSlot === 'knife' ? ' active' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelectSlot('knife');
          }}
        >
          Bıçak
        </button>
        {!isShotgunOnly && (
          <button
            type="button"
            className={`touch-slot-btn${activeSlot === 'grenade' ? ' active' : ''}${
              grenades === 0 ? ' dimmed' : ''
            }`}
            disabled={grenades === 0}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (grenades > 0) onSelectSlot('grenade');
            }}
          >
            💣 ×{grenades}
          </button>
        )}
      </div>
    </div>
  );
}
