import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  HEAL_INJECTOR_CONFIG,
  PISTOL_CONFIG,
  isRestrictedGameMode,
  type EquipmentSlot,
  type GameMode,
} from '@breakshooter/shared';
import type { EngineSessionMode } from '../game/GameEngine.ts';
import { PixelSyringeGlyph } from './Icons.tsx';

interface TabletTouchControlsProps {
  visible: boolean;
  introLookOnly?: boolean;
  mode: EngineSessionMode;
  gameMode?: GameMode;
  isCrouching: boolean;
  isSprinting?: boolean;
  isSliding?: boolean;
  /** Geriye dönük sprint-slide uygunluğu (canSprintSlide verilmezse kullanılır) */
  canSlide?: boolean;
  canSprintSlide?: boolean;
  canWalkSlide?: boolean;
  isMoving?: boolean;
  sprintExhausted?: boolean;
  activeSlot: EquipmentSlot;
  grenades: number;
  hp: number;
  maxHp: number;
  healCharges: number;
  isHealing: boolean;
  healRechargeRemainingMs?: number;
  healRechargeTotalMs?: number;
  healReadyFlashSeq?: number;
  healReadyFlash?: boolean;
  canReload: boolean;
  isReloading: boolean;
  onMoveChange: (forward: number, strafe: number, sprint: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFireChange: (firing: boolean) => void;
  onAdsChange: (ads: boolean) => void;
  onJumpChange: (jumping: boolean) => void;
  onToggleCrouch: () => void;
  onTriggerSlide?: () => void;
  onReload: () => void;
  onHeal: () => void;
  onSelectSlot: (slot: EquipmentSlot) => void;
}

const JOYSTICK_MAX_RADIUS = 46;
const JOYSTICK_DEADZONE = 0.12;
export const JOYSTICK_SPRINT_THRESHOLD = 0.85;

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
 * v1.9.0: Joystick %85+ itişte 360° Sprint (KOŞ/YORGUN geri bildirimi) +
 * bağlamsal Eğil <-> KAY <-> KALK butonu + 4 slotlu dokunmatik ekipman şeridi.
 */
export function TabletTouchControls({
  visible,
  introLookOnly = false,
  mode,
  gameMode = 'standard',
  isCrouching,
  isSprinting = false,
  isSliding = false,
  canSlide = false,
  canSprintSlide,
  canWalkSlide = false,
  isMoving = false,
  sprintExhausted = false,
  activeSlot,
  grenades,
  hp,
  maxHp,
  healCharges,
  isHealing,
  healRechargeRemainingMs = 0,
  healRechargeTotalMs = HEAL_INJECTOR_CONFIG.rechargeCooldownMs,
  healReadyFlashSeq = 0,
  healReadyFlash = false,
  canReload,
  isReloading,
  onMoveChange,
  onLookDelta,
  onFireChange,
  onAdsChange,
  onJumpChange,
  onToggleCrouch,
  onTriggerSlide,
  onReload,
  onHeal,
  onSelectSlot,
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
  const joyVectorRef = useRef<{ forward: number; strafe: number; sprint: boolean }>({
    forward: 0,
    strafe: 0,
    sprint: false,
  });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [joyMoving, setJoyMoving] = useState(false);
  const [joySprintActive, setJoySprintActive] = useState(false);
  const [fireActive, setFireActive] = useState(false);
  const [adsActive, setAdsActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);
  const [localHealReadyFlash, setLocalHealReadyFlash] = useState(false);
  const prevHealFlashSeqRef = useRef(healReadyFlashSeq);

  useEffect(() => {
    if (healReadyFlashSeq > prevHealFlashSeqRef.current) {
      prevHealFlashSeqRef.current = healReadyFlashSeq;
      setLocalHealReadyFlash(true);
      const timer = window.setTimeout(() => {
        setLocalHealReadyFlash(false);
      }, 650);
      return () => window.clearTimeout(timer);
    }
    prevHealFlashSeqRef.current = healReadyFlashSeq;
    return undefined;
  }, [healReadyFlashSeq]);

  const isRestrictedMode = mode === 'multiplayer' && isRestrictedGameMode(gameMode);
  const isFirearmSlot = activeSlot === 'primary' || activeSlot === 'pistol';
  const canAds = isFirearmSlot && !isReloading;

  useEffect(() => {
    if (!visible || introLookOnly) {
      joyPointerIdRef.current = null;
      if (!visible) {
        lookPointerIdRef.current = null;
      }
      firePointerIdRef.current = null;
      adsPointerIdRef.current = null;
      jumpPointerIdRef.current = null;
      joyVectorRef.current = { forward: 0, strafe: 0, sprint: false };
      setKnobOffset({ x: 0, y: 0 });
      setJoyActive(false);
      setJoyMoving(false);
      setJoySprintActive(false);
      setFireActive(false);
      setAdsActive(false);
      setJumpActive(false);
      onMoveChange(0, 0, false);
      onFireChange(false);
      onAdsChange(false);
      onJumpChange(false);
    }
  }, [visible, introLookOnly, onMoveChange, onFireChange, onAdsChange, onJumpChange]);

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
    const { forward, strafe, sprint } = joyVectorRef.current;
    onMoveChange(forward, strafe, sprint);
  }, [isCrouching, onMoveChange]);

  if (!visible) return null;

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
    let strafe = 0;
    let forward = 0;
    let wantsSprint = false;
    let moving = false;

    if (mag >= JOYSTICK_SPRINT_THRESHOLD) {
      wantsSprint = true;
      moving = true;
      strafe = normX / mag;
      forward = normY / mag;
    } else if (mag >= JOYSTICK_DEADZONE) {
      moving = true;
      strafe = Math.max(-1, Math.min(1, normX));
      forward = Math.max(-1, Math.min(1, normY));
    }

    setJoyMoving(moving);
    setJoySprintActive(wantsSprint);
    joyVectorRef.current = { forward, strafe, sprint: wantsSprint };
    onMoveChange(forward, strafe, wantsSprint);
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
    joyVectorRef.current = { forward: 0, strafe: 0, sprint: false };
    setKnobOffset({ x: 0, y: 0 });
    setJoyActive(false);
    setJoyMoving(false);
    setJoySprintActive(false);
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

  const safeRechargeTotalMs = Math.max(
    1,
    healRechargeTotalMs || HEAL_INJECTOR_CONFIG.rechargeCooldownMs
  );
  const safeRechargeRemMs = Math.max(0, healRechargeRemainingMs);
  const isHealRecharging = healCharges === 0 && !isHealing && safeRechargeRemMs > 0;
  const healRechargeSec = isHealRecharging
    ? Math.max(1, Math.ceil(safeRechargeRemMs / 1000))
    : 0;
  const healRechargePct = isHealRecharging
    ? Math.max(
        0,
        Math.min(
          100,
          ((safeRechargeTotalMs - safeRechargeRemMs) / safeRechargeTotalMs) * 100
        )
      )
    : 0;
  const isHealRechargeSoon = isHealRecharging && healRechargeSec <= 5;
  const canHeal = healCharges > 0 && !isHealing && (mode === 'poligon' || hp < maxHp);
  const showHealReadyFlash =
    healCharges > 0 && !isHealing && Boolean(healReadyFlash || localHealReadyFlash);
  const healBtnClass = [
    'touch-btn',
    'touch-btn-sm',
    'touch-btn-heal',
    isHealing
      ? 'active'
      : isHealRecharging
        ? `recharging${isHealRechargeSoon ? ' is-soon' : ''}`
        : canHeal
          ? 'ready'
          : 'dimmed',
    showHealReadyFlash ? 'is-ready-flash' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const healBtnAria = isHealing
    ? 'Can İğnesi uygulanıyor'
    : isHealRecharging
      ? `Can İğnesi yenileniyor, ${healRechargeSec} saniye kaldı`
      : 'Can İğnesi hazır, Tam Dolum (100 HP)';

  const joySprintEngaged = joySprintActive || isSprinting;
  const showJoyExhausted = sprintExhausted && (joySprintActive || isSprinting);
  const showJoySprinting = joySprintEngaged && !sprintExhausted;
  const joyBadge = showJoyExhausted ? 'YORGUN' : showJoySprinting ? 'KOŞ' : null;

  const effectiveCanSprintSlide = canSprintSlide ?? canSlide;
  const effectiveMoving = joyMoving || isMoving;
  const stanceBtnMode: 'sliding' | 'sprint_slide' | 'walk_slide' | 'crouch' = isSliding
    ? 'sliding'
    : !isCrouching && !adsActive && !fireActive && isSprinting && effectiveCanSprintSlide
      ? 'sprint_slide'
      : !isCrouching && !adsActive && !fireActive && effectiveMoving && !isSprinting && canWalkSlide
        ? 'walk_slide'
        : 'crouch';
  const stanceBtnClass =
    stanceBtnMode === 'sliding'
      ? 'touch-btn touch-btn-sm is-sliding'
      : stanceBtnMode === 'sprint_slide'
        ? 'touch-btn touch-btn-sm is-slide-ready'
        : stanceBtnMode === 'walk_slide'
          ? 'touch-btn touch-btn-sm is-walk-slide-ready'
          : `touch-btn touch-btn-sm${isCrouching ? ' active' : ''}`;
  const stanceBtnGlyph =
    stanceBtnMode === 'sliding'
      ? '✕'
      : stanceBtnMode === 'sprint_slide' || stanceBtnMode === 'walk_slide'
        ? '⤨'
        : '⬇';
  const stanceBtnLabel =
    stanceBtnMode === 'sliding'
      ? 'KALK'
      : stanceBtnMode === 'sprint_slide' || stanceBtnMode === 'walk_slide'
        ? 'KAY'
        : 'Eğil';
  const stanceBtnAria =
    stanceBtnMode === 'sliding'
      ? 'Kaymayı kes (Kalk)'
      : stanceBtnMode === 'sprint_slide'
        ? 'Hızlı kay (Sprint-Slide)'
        : stanceBtnMode === 'walk_slide'
          ? 'Kısa kay (Walk-Slide)'
          : 'Eğil';

  return (
    <div className="touch-controls-layer" aria-label="Tablet dokunmatik oyun kontrolleri">
      {/* Sağ yarım (inişte tam ekran): Dokunmatik bakış/nişan yüzeyi */}
      <div
        className={`touch-look-zone${introLookOnly ? ' is-intro-full' : ''}`}
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
        aria-label="Bakış ve nişan alanı"
      />

      {!introLookOnly && (
        <>
      {/* Sol alt-orta: Sanal Joystick (%85+ itiş = 360° Sprint + KOŞ/YORGUN göstergesi) */}
      <div
        ref={joyBaseRef}
        className={`touch-joystick${joyActive ? ' active' : ''}${
          showJoySprinting ? ' is-sprinting' : ''
        }${showJoyExhausted ? ' is-exhausted' : ''}`}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyEnd}
        onPointerCancel={handleJoyEnd}
        aria-label="Hareket joysticki"
      >
        <div className="touch-joystick-sprint-ring" aria-hidden="true" />
        {joyBadge && <span className="touch-joystick-badge">{joyBadge}</span>}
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
            aria-label={healBtnAria}
          >
            {isHealRecharging && (
              <span
                className="touch-btn-heal-fill"
                style={{ height: `${healRechargePct.toFixed(1)}%` }}
                aria-hidden="true"
              />
            )}
            <span className="touch-btn-heal-content">
              <PixelSyringeGlyph
                size={isHealRecharging ? 16 : 18}
                depleted={healCharges === 0 && !isHealing}
                healing={isHealing}
              />
              {isHealRecharging ? (
                <span
                  className={`touch-btn-heal-countdown tabular-nums${
                    isHealRechargeSoon ? ' is-soon' : ''
                  }`}
                >
                  {healRechargeSec}s
                </span>
              ) : (
                <span className="touch-btn-label tabular-nums">×{healCharges}</span>
              )}
            </span>
          </button>

          <button
            type="button"
            className={stanceBtnClass}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (
                stanceBtnMode === 'sliding' ||
                stanceBtnMode === 'sprint_slide' ||
                stanceBtnMode === 'walk_slide'
              ) {
                onTriggerSlide?.();
              } else {
                onToggleCrouch();
              }
            }}
            aria-pressed={stanceBtnMode === 'crouch' ? isCrouching : stanceBtnMode === 'sliding'}
            aria-label={stanceBtnAria}
          >
            <span className="touch-btn-glyph">{stanceBtnGlyph}</span>
            <span className="touch-btn-label">{stanceBtnLabel}</span>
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

      {/* Sağ alt keskin piksel dokunmatik ekipman slot şeridi (Pompalı/Sniper Modunda yalnızca Silah + Bıçak) */}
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
        {!isRestrictedMode && (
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
        {!isRestrictedMode && (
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
        </>
      )}
    </div>
  );
}
