import { useEffect, useRef, useState } from 'react';
import {
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  WEAPONS,
  WEAPON_LIST,
  getCombatSourceMeta,
  getMapDefinition,
  isRestrictedGameMode,
  type CombatSourceId,
  type CtfFlagNetState,
  type EquipmentSlot,
  type HeliIntroPhase,
  type MapId,
  type MatchKillFeedEvent,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import {
  SNIPER_SCOPE_ADS_THRESHOLD,
  computeCrosshairGapPx,
  getWeaponDisplayName,
} from '../game/equipment.ts';
import type { FloatingDamageEvent, HudTelemetry } from '../game/GameEngine.ts';
import {
  formatClock,
  formatSecondsDecimal,
  getPerfClass,
  getPingClass,
} from '../utils/format.ts';
import { BotBadge } from './BotBadge.tsx';
import {
  ExitFullscreenIcon,
  FullscreenIcon,
  MenuIcon,
  PixelPlusGlyph,
  PixelSyringeGlyph,
  ScoreboardIcon,
  ShieldIcon,
} from './Icons.tsx';
import { MinimapRadar } from './MinimapRadar.tsx';
import { WeaponPixelSprite } from './WeaponPixelSprite.tsx';

export interface CtfAnnouncementToast {
  id: string;
  text: string;
  tone: 'friendly' | 'danger' | 'gold' | 'warning' | 'success' | 'neutral';
}

interface MatchHudProps {
  hud: HudTelemetry;
  pingMs: number | null;
  showPerformanceHud: boolean;
  killFeed: readonly MatchKillFeedEvent[];
  floatingDamages: readonly FloatingDamageEvent[];
  healToast: { id: number; amount: number } | null;
  healReadyFlash?: boolean;
  ctfAnnouncement?: CtfAnnouncementToast | null;
  localPlayerId: string;
  overtimeBannerVisible: boolean;
  combatStartBannerVisible?: boolean;
  isFullscreen: boolean;
  isTablet: boolean;
  isPhone: boolean;
  scoreboardOpen: boolean;
  minimapVisible?: boolean;
  mapId?: MapId;
  onMinimapCanvasRef?: (el: HTMLCanvasElement | null) => void;
  onCtfMarkerRef?: (team: TeamId, el: HTMLDivElement | null) => void;
  onToggleFullscreen: () => void;
  onOpenMenu: () => void;
  onToggleScoreboard: () => void;
  onSelectPoligonWeapon?: (weaponId: WeaponId) => void;
  onSelectSlot?: (slot: EquipmentSlot) => void;
}

const RELOAD_RING_RADIUS = 18;
const RELOAD_RING_CIRCUMFERENCE = 2 * Math.PI * RELOAD_RING_RADIUS;

export function getHeliIntroPhaseSubtitle(phase: HeliIntroPhase): string {
  switch (phase) {
    case 'approach':
      return 'Helikopter bölgeye yaklaşıyor...';
    case 'rope_deploy':
      return 'Halatlar açıldı · İnişe hazırlan!';
    case 'step_out':
      return 'Kapıdan dışarı adım atılıyor · Halata tutun!';
    case 'descending':
      return 'İple iniş yapılıyor · Fareyle etrafına bakabilirsin';
    case 'touchdown':
    case 'done':
      return 'Yere inildi · Silah hazırla!';
  }
}

function DynamicCrosshair({
  activeSlot,
  weaponId,
  spreadPx,
  adsBlend,
  meleeSwingActive,
  dimmed,
}: {
  activeSlot: EquipmentSlot;
  weaponId: WeaponId;
  spreadPx: number;
  adsBlend: number;
  meleeSwingActive: boolean;
  dimmed: boolean;
}) {
  const size = 160;
  const c = size / 2;
  const opacity = dimmed ? 0.35 : 1;

  if (activeSlot === 'knife') {
    // v0.5 Taktik Bıçak: 3 px elmas + ±12 px yan tırnak (savurmada ±16 px), 5 px çizgi
    const tickOffset = meleeSwingActive ? 16 : 12;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        data-crosshair-weapon="knife"
        style={{ position: 'absolute', pointerEvents: 'none', opacity }}
        aria-hidden="true"
      >
        <g style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.9))' }}>
          <polygon
            points={`${c},${c - 3} ${c + 3},${c} ${c},${c + 3} ${c - 3},${c}`}
            fill="#FAF7F5"
          />
          <line
            x1={c - tickOffset - 5}
            y1={c}
            x2={c - tickOffset}
            y2={c}
            stroke="#FAF7F5"
            strokeWidth="2"
            strokeLinecap="square"
          />
          <line
            x1={c + tickOffset}
            y1={c}
            x2={c + tickOffset + 5}
            y2={c}
            stroke="#FAF7F5"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </g>
      </svg>
    );
  }

  if (activeSlot === 'grenade') {
    // v0.5 El Bombası: r = 14 px kesikli çember + 1.8 px nokta
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        data-crosshair-weapon="grenade"
        style={{ position: 'absolute', pointerEvents: 'none', opacity }}
        aria-hidden="true"
      >
        <g style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.9))' }}>
          <circle
            cx={c}
            cy={c}
            r="14"
            fill="none"
            stroke="#FAF7F5"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.85"
          />
          <circle cx={c} cy={c} r="1.8" fill="#FAF7F5" />
        </g>
      </svg>
    );
  }

  if (activeSlot === 'pistol') {
    // v0.5 Tisaş M1911 (1.15x ADS): gap 7.0 -> 4.6, len 8.0 -> 6.5, stroke 2.0, nokta r 1.4
    const baseGap = 7.0 - 2.4 * adsBlend;
    const gap = Math.max(3.6, baseGap + spreadPx * (0.85 - 0.27 * adsBlend));
    const len = 8.0 - 1.5 * adsBlend;

    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        data-crosshair-weapon="pistol"
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          opacity,
          transition: 'opacity 100ms linear',
        }}
        aria-hidden="true"
      >
        <g
          stroke="#FAF7F5"
          strokeWidth="2"
          strokeLinecap="square"
          style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.9))' }}
        >
          <line x1={c} y1={c - gap - len} x2={c} y2={c - gap} />
          <line x1={c} y1={c + gap} x2={c} y2={c + gap + len} />
          <line x1={c - gap - len} y1={c} x2={c - gap} y2={c} />
          <line x1={c + gap} y1={c} x2={c + gap + len} y2={c} />
        </g>
        <circle cx={c} cy={c} r="1.4" fill="#FAF7F5" />
      </svg>
    );
  }

  if (weaponId === 'shotgun') {
    // v0.5 Beretta DT11 (1.10x ADS): r 19.0 -> 16.2, yarım kiriş 6.5, stroke 2.4, nokta r 1.6
    const baseR = 19.0 - 2.8 * adsBlend;
    const r = Math.max(13.5, baseR + spreadPx * (0.85 - 0.17 * adsBlend));
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        data-crosshair-weapon="shotgun"
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          opacity,
          transition: 'opacity 100ms linear',
        }}
        aria-hidden="true"
      >
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d={`M ${c - 6.5} ${c - r} A ${r} ${r} 0 0 1 ${c + 6.5} ${c - r}`}
            fill="none"
            stroke="#FAF7F5"
            strokeWidth="2.4"
            strokeLinecap="round"
            transform={`rotate(${deg} ${c} ${c})`}
            style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.85))' }}
          />
        ))}
        <circle cx={c} cy={c} r="1.6" fill="#FAF7F5" />
      </svg>
    );
  }

  if (weaponId === 'sniper') {
    // v1.3.0 Barrett M82 hip-fire nişangâhı: geniş 4 çizgi (baseGap 18.0 -> yürürken ~42 px, dürbün açıkken gizlenir)
    const gap = Math.max(12, Math.min(54, 18.0 + spreadPx * 1.1));
    const len = 10.0;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        data-crosshair-weapon="sniper"
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          opacity,
          transition: 'opacity 100ms linear',
        }}
        aria-hidden="true"
      >
        <g
          stroke="#FAF7F5"
          strokeWidth="2.2"
          strokeLinecap="square"
          style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.9))' }}
        >
          <line x1={c} y1={c - gap - len} x2={c} y2={c - gap} />
          <line x1={c} y1={c + gap} x2={c} y2={c + gap + len} />
          <line x1={c - gap - len} y1={c} x2={c - gap} y2={c} />
          <line x1={c + gap} y1={c} x2={c + gap + len} y2={c} />
        </g>
        <circle cx={c} cy={c} r="1.4" fill="#FAF7F5" />
      </svg>
    );
  }

  const isSmg = weaponId === 'smg';
  // v0.7.4 MPT-76 (1.25x): gap 8.5->5.5 / len 11.0->9.0; Kwc M11 Uzi (1.20x): gap 11.0->7.5 / len 9.0->7.5
  const baseGap = isSmg ? 11.0 - 3.5 * adsBlend : 8.5 - 3.0 * adsBlend;
  const gap = isSmg
    ? Math.max(5.5, baseGap + spreadPx * (0.95 - 0.31 * adsBlend))
    : computeCrosshairGapPx(baseGap, spreadPx, adsBlend);
  const len = isSmg ? 9.0 - 1.5 * adsBlend : 11.0 - 2.0 * adsBlend;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      data-crosshair-weapon={weaponId}
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        opacity,
        transition: 'opacity 100ms linear',
      }}
      aria-hidden="true"
    >
      <g
        stroke="#FAF7F5"
        strokeWidth="2.2"
        strokeLinecap="square"
        style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.9))' }}
      >
        <line x1={c} y1={c - gap - len} x2={c} y2={c - gap} />
        <line x1={c} y1={c + gap} x2={c} y2={c + gap + len} />
        <line x1={c - gap - len} y1={c} x2={c - gap} y2={c} />
        <line x1={c + gap} y1={c} x2={c + gap + len} y2={c} />
      </g>
      <circle cx={c} cy={c} r="1.4" fill="#FAF7F5" />
    </svg>
  );
}

function CenterReloadRing({ progress }: { progress: number }) {
  const clamped = Math.max(0, Math.min(1, progress));
  const dashOffset = RELOAD_RING_CIRCUMFERENCE * (1 - clamped);
  const strokeColor = clamped >= 0.8 ? '#DA463E' : '#FAF7F5';

  return (
    <svg
      className="center-reload-ring"
      width={48}
      height={48}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r={RELOAD_RING_RADIUS}
        fill="none"
        stroke="rgba(18, 14, 14, 0.62)"
        strokeWidth="3.5"
      />
      <circle
        cx="24"
        cy="24"
        r={RELOAD_RING_RADIUS}
        fill="none"
        stroke={strokeColor}
        strokeWidth="3"
        strokeLinecap="square"
        strokeDasharray={RELOAD_RING_CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 24 24)"
        style={{ filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.85))' }}
      />
    </svg>
  );
}

function SniperScopeOverlay() {
  const milOffsets = [18, 36, 54, 72] as const;
  return (
    <div
      className="sniper-scope-overlay"
      data-sniper-scope="active"
      aria-hidden="true"
    >
      <div className="sniper-scope-lens">
        <svg
          className="sniper-scope-reticle"
          viewBox="-200 -200 400 400"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Dış kalın stadia barları (4 yön) */}
          <g stroke="#080A0E" strokeWidth="3.2" vectorEffect="non-scaling-stroke">
            <line x1="-200" y1="0" x2="-88" y2="0" />
            <line x1="88" y1="0" x2="200" y2="0" />
            <line x1="0" y1="-200" x2="0" y2="-88" />
            <line x1="0" y1="88" x2="0" y2="200" />
          </g>

          {/* Düşük ışıklı endüstriyel harita için ince kontrast haleli artı kılı */}
          <g
            stroke="rgba(243, 245, 248, 0.28)"
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
          >
            <line x1="-88" y1="0" x2="88" y2="0" />
            <line x1="0" y1="-88" x2="0" y2="88" />
          </g>
          <g stroke="#0D1117" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
            <line x1="-88" y1="0" x2="88" y2="0" />
            <line x1="0" y1="-88" x2="0" y2="88" />
          </g>

          {/* 4 yön mil-dot kademeleri (18, 36, 54, 72) */}
          <g fill="#0D1117" stroke="rgba(243, 245, 248, 0.35)" strokeWidth="0.6">
            {milOffsets.map((d) => (
              <g key={d}>
                <circle cx={-d} cy={0} r="1.8" />
                <circle cx={d} cy={0} r="1.8" />
                <circle cx={0} cy={-d} r="1.8" />
                <line
                  x1={-4.5}
                  y1={d}
                  x2={4.5}
                  y2={d}
                  stroke="#0D1117"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </g>

          {/* Kırmızı merkez hedef noktası (#FF3B30) */}
          <circle
            cx="0"
            cy="0"
            r="2.2"
            fill="#FF3B30"
            style={{ filter: 'drop-shadow(0 0 4px rgba(255, 59, 48, 0.85))' }}
          />
        </svg>
        <span className="sniper-scope-telemetry">3.2× · .50 BMG</span>
      </div>
    </div>
  );
}

function PixelHeartGlyph({ critical }: { critical: boolean }) {
  const fill = critical ? '#FF5A52' : '#DA463E';
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="hud-pixel-heart"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="3" height="2" fill={fill} />
      <rect x="7" y="2" width="3" height="2" fill={fill} />
      <rect x="1" y="3" width="10" height="3" fill={fill} />
      <rect x="2" y="6" width="8" height="2" fill={fill} />
      <rect x="3" y="8" width="6" height="1" fill={fill} />
      <rect x="4" y="9" width="4" height="1" fill={fill} />
      <rect x="5" y="10" width="2" height="1" fill={fill} />
      <rect x="2" y="3" width="2" height="1" fill="#FFB3AE" />
    </svg>
  );
}

function PixelBoltGlyph({ color }: { color: string }) {
  return (
    <svg
      width={10}
      height={12}
      viewBox="0 0 10 12"
      shapeRendering="crispEdges"
      className="hud-stamina-bolt"
      aria-hidden="true"
    >
      <rect x="5" y="0" width="3" height="2" fill={color} />
      <rect x="4" y="2" width="3" height="2" fill={color} />
      <rect x="2" y="4" width="6" height="2" fill={color} />
      <rect x="4" y="6" width="3" height="2" fill={color} />
      <rect x="3" y="8" width="3" height="2" fill={color} />
      <rect x="2" y="10" width="2" height="2" fill={color} />
    </svg>
  );
}

export function MatchHud({
  hud,
  pingMs,
  showPerformanceHud,
  killFeed,
  floatingDamages,
  healToast,
  healReadyFlash = false,
  ctfAnnouncement = null,
  localPlayerId,
  overtimeBannerVisible,
  combatStartBannerVisible = false,
  isFullscreen,
  isTablet,
  isPhone,
  scoreboardOpen,
  minimapVisible,
  mapId,
  onMinimapCanvasRef,
  onCtfMarkerRef,
  onToggleFullscreen,
  onOpenMenu,
  onToggleScoreboard,
  onSelectPoligonWeapon,
  onSelectSlot,
}: MatchHudProps) {
  const introActive = Boolean(hud.introActive);

  const showCombatPanels =
    !introActive &&
    !hud.deathFallActive &&
    (hud.mode === 'poligon' || (hud.isAlive && !hud.awaitingDeploy));

  const effectiveMinimapVisible =
    !introActive &&
    (minimapVisible ??
      (!scoreboardOpen &&
        !hud.deathFallActive &&
        (hud.mode === 'poligon' || (hud.isAlive && !hud.awaitingDeploy))));

  const showSpawnShield =
    !introActive &&
    hud.mode === 'multiplayer' &&
    hud.spawnProtected &&
    hud.isAlive &&
    !hud.deathFallActive;

  const introCountdownSec = introActive
    ? Math.max(1, Math.ceil(hud.introRemainingMs / 1000))
    : 0;
  const introProgressPct =
    introActive && hud.introTotalMs > 0
      ? Math.max(
          0,
          Math.min(100, ((hud.introTotalMs - hud.introRemainingMs) / hud.introTotalMs) * 100)
        )
      : 0;
  const introLetterboxOpacity = introActive
    ? hud.introRemainingMs <= 1000
      ? Math.max(0, Math.min(1, hud.introRemainingMs / 1000))
      : 1
    : 0;

  const isPistolActive = hud.activeSlot === 'pistol';
  const shownAmmo = isPistolActive ? hud.pistolAmmo : hud.ammo;
  const shownMaxAmmo = isPistolActive ? hud.pistolMaxAmmo : hud.maxAmmo;
  const shownReserveAmmo = isPistolActive ? hud.pistolReserveAmmo : hud.reserveAmmo;
  const ammoRatio = shownMaxAmmo > 0 ? shownAmmo / shownMaxAmmo : 0;
  const bothEmpty = shownAmmo === 0 && shownReserveAmmo === 0;
  const ammoClass =
    shownAmmo === 0
      ? 'empty'
      : isPistolActive
        ? shownAmmo <= 2
          ? 'low'
          : ''
        : hud.weaponId === 'sniper'
          ? shownAmmo <= 1
            ? 'low'
            : ''
          : ammoRatio <= 0.25
            ? 'low'
            : '';

  const shieldPercent = Math.max(
    0,
    Math.min(
      100,
      (hud.spawnProtectionRemainingMs / (PLAYER_PHYSICS.spawnProtectionSeconds * 1000)) *
        100
    )
  );

  const damageDeg =
    hud.damageIndicatorAngleRad !== null
      ? (hud.damageIndicatorAngleRad * 180) / Math.PI
      : 0;

  const activeSpriteId: CombatSourceId =
    hud.activeSlot === 'primary' ? hud.weaponId : hud.activeSlot;

  const activeEquipmentAria =
    hud.activeSlot === 'knife'
      ? 'Taktik Bıçak'
      : hud.activeSlot === 'grenade'
        ? `El Bombası, ${hud.grenades} adet`
        : hud.activeSlot === 'pistol'
          ? `${PISTOL_CONFIG.name}, ${hud.pistolAmmo} / ${hud.pistolReserveAmmo}`
          : `${WEAPONS[hud.weaponId].name}, ${hud.ammo} / ${hud.reserveAmmo}`;

  const showCriticalCornerBreath =
    hud.mode === 'multiplayer' &&
    hud.isAlive &&
    !hud.deathFallActive &&
    hud.hp <= 30;

  const sniperScopeActive =
    showCombatPanels &&
    hud.activeSlot === 'primary' &&
    hud.weaponId === 'sniper' &&
    hud.adsBlend > SNIPER_SCOPE_ADS_THRESHOLD;

  const adsFocusOpacity =
    sniperScopeActive
      ? 0
      : hud.adsBlend *
        Math.max(0.25, Math.min(1, (Math.max(1, hud.activeAdsZoomFactor) - 1) / 0.25));

  const [localHealReadyFlash, setLocalHealReadyFlash] = useState(false);
  const prevHealFlashSeqRef = useRef(hud.healReadyFlashSeq ?? 0);

  useEffect(() => {
    const seq = hud.healReadyFlashSeq ?? 0;
    if (seq > prevHealFlashSeqRef.current) {
      prevHealFlashSeqRef.current = seq;
      setLocalHealReadyFlash(true);
      const timer = window.setTimeout(() => {
        setLocalHealReadyFlash(false);
      }, 650);
      return () => window.clearTimeout(timer);
    }
    prevHealFlashSeqRef.current = seq;
    return undefined;
  }, [hud.healReadyFlashSeq]);

  const healRechargeTotalMs = Math.max(
    1,
    hud.healRechargeTotalMs || HEAL_INJECTOR_CONFIG.rechargeCooldownMs
  );
  const healRechargeRemainingMs = Math.max(0, hud.healRechargeRemainingMs ?? 0);
  const isHealRecharging =
    hud.healCharges === 0 && !hud.isHealing && healRechargeRemainingMs > 0;
  const healRechargeSec = isHealRecharging
    ? Math.max(1, Math.ceil(healRechargeRemainingMs / 1000))
    : 0;
  const healRechargePct = isHealRecharging
    ? Math.max(
        0,
        Math.min(
          100,
          ((healRechargeTotalMs - healRechargeRemainingMs) / healRechargeTotalMs) * 100
        )
      )
    : 0;
  const isHealRechargeSoon = isHealRecharging && healRechargeSec <= 5;
  const isHealReady = hud.healCharges > 0 && !hud.isHealing;
  const showHealReadyFlash = isHealReady && Boolean(healReadyFlash || localHealReadyFlash);

  const healSlotStateClass = hud.isHealing
    ? 'is-healing'
    : isHealReady
      ? `${
          hud.hp < hud.maxHp
            ? hud.hp <= 50
              ? 'is-ready-needed is-urgent'
              : 'is-ready-needed'
            : 'is-ready-full'
        }${showHealReadyFlash ? ' is-ready-flash' : ''}`
      : isHealRecharging
        ? `is-recharging${isHealRechargeSoon ? ' is-soon' : ''}`
        : 'is-depleted';

  const isRestrictedMode = hud.mode === 'multiplayer' && isRestrictedGameMode(hud.gameMode);
  const isCtfMode = hud.mode === 'multiplayer' && hud.matchMode === 'capture_the_flag';

  const formatFlagPillStatus = (flag: CtfFlagNetState): string => {
    if (flag.status === 'at_base') return 'ÜSTE';
    if (flag.status === 'dropped') {
      const sec = Math.max(1, Math.ceil(flag.dropReturnRemainingMs / 1000));
      return `DÜŞTÜ · ${sec}s`;
    }
    if (!isPhone && flag.carrierName) {
      const shortName = flag.carrierName.slice(0, 10);
      return `TAŞINIYOR · ${shortName}`;
    }
    return 'TAŞINIYOR';
  };

  const healSlotAria = hud.isHealing
    ? 'Can İğnesi uygulanıyor'
    : isHealRecharging
      ? `Can İğnesi yenileniyor, ${healRechargeSec} saniye kaldı`
      : hud.healCharges > 0
        ? 'Can İğnesi hazır, Tam Dolum (100 HP), Q tuşu'
        : 'Can İğnesi tükendi';

  const staminaMax = Math.max(1, hud.maxStamina || PLAYER_PHYSICS.maxStamina);
  const staminaValue = Math.max(0, Math.min(staminaMax, hud.stamina ?? staminaMax));
  const staminaPct = (staminaValue / staminaMax) * 100;
  const staminaRounded = Math.round(staminaValue);
  const isStaminaIdleFull =
    staminaPct >= 99.5 && !hud.isSprinting && !hud.isSliding && !hud.sprintExhausted;
  const staminaStateClass = hud.sprintExhausted
    ? 'is-exhausted'
    : hud.isSliding
      ? 'is-sliding'
      : staminaPct <= 20
        ? 'is-low'
        : hud.isSprinting
          ? 'is-sprinting'
          : '';
  const staminaBadge = hud.sprintExhausted
    ? 'YORGUN'
    : hud.isSliding
      ? 'KAYMA'
      : null;
  const staminaBoltColor = hud.sprintExhausted
    ? '#FF5A52'
    : hud.isSliding
      ? '#38BDF8'
      : staminaPct <= 20
        ? '#FBBF24'
        : hud.isSprinting
          ? '#67CEFF'
          : '#E6EDF6';

  return (
    <div
      className={`hud-layer${isTablet ? ' is-tablet' : ''}${isPhone ? ' is-phone' : ''}${
        hud.mode === 'poligon' ? ' is-poligon' : ''
      }${introActive ? ' is-intro' : ''}`}
    >
      {/* Terk Edilmiş Liman 10 sn Helikopterle İple İniş Sinematik Letterbox Şeritleri */}
      {introActive && introLetterboxOpacity > 0.005 && (
        <>
          <div
            className="hud-intro-letterbox is-top"
            style={{ opacity: introLetterboxOpacity }}
            aria-hidden="true"
          />
          <div
            className="hud-intro-letterbox is-bottom"
            style={{ opacity: introLetterboxOpacity }}
            aria-hidden="true"
          />
        </>
      )}

      {/* v0.7: Belirginleştirilmiş 4 Köşe Kırmızı Hasar Vinyeti (merkez nişangah %100 şeffaf) */}
      {hud.damageCornerOpacity > 0.005 && (
        <div
          className="damage-corner-vignette"
          style={{ opacity: hud.damageCornerOpacity }}
          aria-hidden="true"
        />
      )}

      {/* <= 30 HP Kritik Can Düşük Ritimli Köşe Nefesi */}
      {showCriticalCornerBreath && (
        <div className="damage-corner-critical" aria-hidden="true" />
      )}

      {/* v0.7: Can Yenileme İğnesi Yeşil Köşe Parıltısı (0.42 sn, merkez nişangah %100 şeffaf) */}
      {hud.healCornerOpacity > 0.005 && (
        <div
          className="heal-corner-vignette"
          style={{ opacity: hud.healCornerOpacity }}
          aria-hidden="true"
        />
      )}

      {/* v0.4: 1P Ölüm Yere Düşme Koyu Kırmızı Vinyet (0 -> 0.55) */}
      {hud.deathFallActive && hud.deathFallVignetteOpacity > 0.004 && (
        <div
          className="death-fall-vignette"
          style={{ opacity: hud.deathFallVignetteOpacity }}
          aria-hidden="true"
        />
      )}

      {/* v1.3.0 Barrett M82 Tam Ekran Keskin Nişancı Dürbünü (z-index: 3, çekirdek HUD üzerinde kalır) */}
      {sniperScopeActive && <SniperScopeOverlay />}

      {/* v0.4: Silah Bazlı ADS Hafif Odak Çerçevesi */}
      {!sniperScopeActive && hud.adsBlend > 0.01 && (
        <div
          className="ads-focus-vignette"
          style={{ opacity: adsFocusOpacity }}
          aria-hidden="true"
        />
      )}

      {/* v1.8.0 CTF Taşıyıcı Hafif Alt-Yan Parıltı (merkez nişangâh %100 temiz) */}
      {isCtfMode && showCombatPanels && hud.carryingFlag !== null && (
        <div
          className={`hud-ctf-carrier-edge-glow is-${hud.carryingFlag}`}
          aria-hidden="true"
        />
      )}

      {/* v1.8.0 CTF Ekran-İçi 3D Bayrak İşaretçileri (GameEngine tarafından doğrudan DOM'da konumlandırılır) */}
      {isCtfMode && (
        <div className="hud-ctf-world-markers" aria-hidden="true">
          <div
            ref={(el) => onCtfMarkerRef?.('red', el)}
            className="hud-ctf-marker"
            data-ctf-marker="red"
            style={{ display: 'none' }}
          >
            <span className="hud-ctf-marker-arrow">▸</span>
            <span className="hud-ctf-marker-icon">⚑</span>
            <span className="hud-ctf-marker-label" />
          </div>
          <div
            ref={(el) => onCtfMarkerRef?.('blue', el)}
            className="hud-ctf-marker"
            data-ctf-marker="blue"
            style={{ display: 'none' }}
          >
            <span className="hud-ctf-marker-arrow">▸</span>
            <span className="hud-ctf-marker-icon">⚑</span>
            <span className="hud-ctf-marker-label" />
          </div>
        </div>
      )}

      {/* Sol Üst: Kare Taktik Mini Harita (MinimapRadar) + Altında Karbon Doğuş Koruması */}
      {(effectiveMinimapVisible || showSpawnShield) && (
        <div className="hud-top-left">
          <MinimapRadar
            visible={effectiveMinimapVisible}
            isPoligon={hud.mode === 'poligon'}
            mapId={mapId}
            canvasRef={onMinimapCanvasRef}
          />

          {showSpawnShield && (
            <div className="hud-spawn-shield" role="status">
              <div className="hud-spawn-shield-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldIcon size={14} />
                  Doğuş Koruması
                </span>
                <span className="tabular-nums">
                  {formatSecondsDecimal(hud.spawnProtectionRemainingMs)}s
                </span>
              </div>
              <div className="hud-bar-track">
                <div
                  className="hud-bar-fill"
                  style={{
                    width: `${shieldPercent}%`,
                    background: 'var(--status-info)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Üst Orta: Helikopter İniş Operasyon Şeridi veya Keskin Pixel-Art Skor Tabelası / Poligon Barı */}
      <div className="hud-top-center">
        {introActive ? (
          <div
            className="hud-intro-banner"
            role="status"
            aria-live="polite"
            data-intro-phase={hud.introPhase}
          >
            <div className="hud-intro-banner-head">
              <div className="hud-intro-banner-copy">
                <span className="hud-intro-banner-tag">
                  {getMapDefinition(mapId ?? 'abandoned_port').name} · HAVA İNDİRME
                </span>
                <span className="hud-intro-banner-sub">
                  {getHeliIntroPhaseSubtitle(hud.introPhase)}
                </span>
              </div>
              <span
                className="hud-intro-countdown tabular-nums"
                aria-label={`Çatışmaya ${introCountdownSec} saniye`}
              >
                {introCountdownSec}
              </span>
            </div>
            <div className="hud-intro-progress-track" aria-hidden="true">
              <div
                className="hud-intro-progress-fill"
                style={{ width: `${introProgressPct.toFixed(1)}%` }}
              />
            </div>
          </div>
        ) : hud.mode === 'poligon' ? (
          <div className="hud-poligon-capsule">
            <div className="hud-poligon-row">
              <span className="hud-poligon-title">POLİGON ANTRENMAN</span>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                Yıkılan Hedef:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{hud.poligonKills}</strong>
              </span>
              {hud.poligonLastDamageText && (
                <span
                  className={`hud-poligon-dmg tabular-nums${
                    hud.poligonLastDamageIsHeadshot ? ' is-headshot' : ''
                  }`}
                >
                  {hud.poligonLastDamageText}
                </span>
              )}
            </div>
            <div
              className="hud-poligon-weapons"
              role="group"
              aria-label="Poligon silah ve ekipman seçici"
            >
              {WEAPON_LIST.map((w, idx) => (
                <button
                  key={w.id}
                  type="button"
                  className={`hud-poligon-weapon-pill${
                    hud.activeSlot === 'primary' && hud.weaponId === w.id ? ' active' : ''
                  }`}
                  title={`${w.typeLabel} — ${getWeaponDisplayName(w.id)}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPoligonWeapon?.(w.id);
                  }}
                >
                  <span className="hud-poligon-weapon-key">[{idx + 1}]</span> {getWeaponDisplayName(w.id)}
                </button>
              ))}
              <button
                type="button"
                className={`hud-poligon-weapon-pill hud-poligon-equip-pill${
                  hud.activeSlot === 'pistol' ? ' active' : ''
                }`}
                title={`${PISTOL_CONFIG.typeLabel} — ${PISTOL_CONFIG.name} (${PISTOL_CONFIG.magazineSize}/${PISTOL_CONFIG.reserveAmmo})`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSlot?.('pistol');
                }}
              >
                <span className="hud-poligon-weapon-key">[5]</span> {PISTOL_CONFIG.shortName}
              </button>
              <button
                type="button"
                className={`hud-poligon-weapon-pill hud-poligon-equip-pill${
                  hud.activeSlot === 'knife' ? ' active' : ''
                }`}
                title="Yakın Dövüş — Taktik Bıçak (50 Hasar)"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSlot?.('knife');
                }}
              >
                <span className="hud-poligon-weapon-key">[6]</span> Bıçak
              </button>
              <button
                type="button"
                className={`hud-poligon-weapon-pill hud-poligon-equip-pill${
                  hud.activeSlot === 'grenade' ? ' active' : ''
                }${hud.grenades === 0 ? ' depleted' : ''}`}
                title={`${GRENADE_CONFIG.typeLabel} — ${GRENADE_CONFIG.name} (Her doğuşta ${GRENADE_CONFIG.maxCarry} adet, ${GRENADE_CONFIG.maxDamage} Tam Hasar, ${GRENADE_CONFIG.blastRadiusMeters} m Menzil)`}
                disabled={hud.grenades === 0}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSlot?.('grenade');
                }}
              >
                <span className="hud-poligon-weapon-key">[7/G]</span> Bomba ×{hud.grenades}
              </button>
            </div>
          </div>
        ) : (
          <div className="hud-score-row">
            <div
              className={`hud-score-capsule${hud.isOvertime ? ' overtime' : ''}${
                isCtfMode ? ' is-ctf' : ''
              }`}
            >
              <div className="hud-score-capsule-top">
                <div className="hud-team-score red tabular-nums">
                  <span className="pixel-team-badge red" aria-hidden="true" />
                  <span>{hud.scoreRed}</span>
                </div>

                <div className="hud-match-clock">
                  {hud.isOvertime ? (
                    isCtfMode ? (
                      <>
                        <span className="hud-clock-main overtime">ALTIN BAYRAK</span>
                        <span className="hud-clock-sub overtime">İLK TESLİM KAZANIR</span>
                      </>
                    ) : (
                      <>
                        <span className="hud-clock-main overtime">SON VURUŞ</span>
                        <span className="hud-clock-sub overtime">İLK ÖLDÜRME KAZANIR</span>
                      </>
                    )
                  ) : isCtfMode ? (
                    <>
                      <span className="hud-clock-main tabular-nums">
                        {formatClock(hud.remainingSeconds ?? hud.elapsedSeconds)}
                      </span>
                      <span className="hud-clock-sub tabular-nums">
                        HEDEF: {hud.targetFlags ?? hud.ctf?.targetFlags ?? 3} BAYRAK
                      </span>
                    </>
                  ) : hud.remainingSeconds !== null ? (
                    <>
                      <span className="hud-clock-main tabular-nums">
                        {formatClock(hud.remainingSeconds)}
                      </span>
                      <span className="hud-clock-sub">SÜRE BAZLI</span>
                    </>
                  ) : (
                    <>
                      <span className="hud-clock-main tabular-nums">
                        {formatClock(hud.elapsedSeconds)}
                      </span>
                      <span className="hud-clock-sub tabular-nums">
                        Hedef: {hud.targetKills ?? 25}
                      </span>
                    </>
                  )}
                </div>

                <div className="hud-team-score blue tabular-nums">
                  <span>{hud.scoreBlue}</span>
                  <span className="pixel-team-badge blue" aria-hidden="true" />
                </div>
              </div>

              {isCtfMode && hud.ctf && (
                <div className="hud-ctf-flags-bar" aria-label="Bayrak durumları">
                  <div
                    className={`hud-ctf-flag-pill is-red is-${hud.ctf.redFlag.status}`}
                    data-flag-team="red"
                    data-flag-status={hud.ctf.redFlag.status}
                  >
                    <span className="hud-ctf-flag-glyph" aria-hidden="true">
                      ⚑
                    </span>
                    <span className="hud-ctf-flag-text tabular-nums">
                      {formatFlagPillStatus(hud.ctf.redFlag)}
                    </span>
                  </div>
                  <div
                    className={`hud-ctf-flag-pill is-blue is-${hud.ctf.blueFlag.status}`}
                    data-flag-team="blue"
                    data-flag-status={hud.ctf.blueFlag.status}
                  >
                    <span className="hud-ctf-flag-text tabular-nums">
                      {formatFlagPillStatus(hud.ctf.blueFlag)}
                    </span>
                    <span className="hud-ctf-flag-glyph" aria-hidden="true">
                      ⚑
                    </span>
                  </div>
                </div>
              )}
            </div>

            {isTablet && (
              <button
                type="button"
                className={`hud-ctrl-btn hud-tablet-score-btn${scoreboardOpen ? ' active' : ''}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleScoreboard();
                }}
                aria-pressed={scoreboardOpen}
                aria-label="Skor tablosunu aç veya kapat"
              >
                <ScoreboardIcon size={15} />
                <span>Skor</span>
              </button>
            )}
          </div>
        )}

        {isCtfMode && showCombatPanels && hud.carryingFlag !== null && (
          <div
            className={`hud-ctf-carrier-banner ${
              hud.ctfDeliveryBlocked ? 'is-blocked' : 'is-deliverable'
            }`}
            role="status"
            aria-live="polite"
          >
            {hud.ctfDeliveryBlocked ? (
              <>
                <span>
                  ⚠ BAYRAĞI TAŞIYORSUN — TESLİM İÇİN ÖNCE KENDİ BAYRAĞINI İADE ET
                </span>
                {hud.localBaseDistanceMeters !== null &&
                  hud.localBaseDistanceMeters <= 3 && (
                    <span className="hud-ctf-blocked-urgent">
                      KENDİ BAYRAĞINI ÖNCE İADE ET!
                    </span>
                  )}
              </>
            ) : (
              <>
                <span>⚑ BAYRAĞI TAŞIYORSUN — KENDİ ÜSSÜNE GÖTÜR</span>
                <span className="hud-ctf-carrier-meta tabular-nums">
                  {hud.localBaseDistanceMeters !== null
                    ? `${hud.localBaseDistanceMeters}m · `
                    : ''}
                  -%10 HIZ
                </span>
              </>
            )}
          </div>
        )}

        {overtimeBannerVisible && !introActive && (
          <div className="hud-overtime-banner" role="alert">
            {isCtfMode
              ? 'ALTIN BAYRAK — İLK BAYRAK TESLİMİNİ YAPAN TAKIM KAZANIR!'
              : 'SON VURUŞ — İLK ÖLDÜRMEYİ ALAN TAKIM KAZANIR!'}
          </div>
        )}

        {ctfAnnouncement && !introActive && (
          <div
            key={ctfAnnouncement.id}
            className={`hud-ctf-announcement is-${ctfAnnouncement.tone}`}
            role="status"
            aria-live="polite"
          >
            {ctfAnnouncement.text}
          </div>
        )}

        {combatStartBannerVisible && !introActive && (
          <div className="hud-combat-start-banner" role="status" aria-live="assertive">
            ÇATIŞMA BAŞLADI
          </div>
        )}
      </div>

      {/* Sağ Üst: FPS/Ping + Tıklanabilir Tam Ekran & Menü Butonları + Altında Kill Feed */}
      <div className="hud-top-right">
        <div className="hud-top-bar">
          {showPerformanceHud && (
            <div className="hud-perf-pill tabular-nums">
              <span className={getPerfClass(hud.fps)}>● {hud.fps} FPS</span>
              <span style={{ color: 'var(--border-strong)' }}>|</span>
              {hud.mode === 'poligon' ? (
                <span style={{ color: 'var(--status-info)' }}>Yerel</span>
              ) : pingMs !== null ? (
                <span className={getPingClass(pingMs)}>{pingMs} ms</span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>— ms</span>
              )}
            </div>
          )}

          <button
            type="button"
            className={`hud-ctrl-btn${isFullscreen ? ' active' : ''}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFullscreen();
            }}
            title={isFullscreen ? 'Tam ekrandan çık (F)' : 'Tam ekran (F)'}
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            {isFullscreen ? <ExitFullscreenIcon size={15} /> : <FullscreenIcon size={15} />}
            <span>{isFullscreen ? 'Çık' : 'Tam Ekran'}</span>
            {!isTablet && !isPhone && <kbd className="hud-ctrl-kbd">F</kbd>}
          </button>

          <button
            type="button"
            className="hud-ctrl-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onOpenMenu();
            }}
            title="Ayarlar menüsünü aç (ESC)"
            aria-label="Ayarlar menüsünü aç"
          >
            <MenuIcon size={15} />
            <span>Menü</span>
          </button>
        </div>

        {hud.mode === 'multiplayer' && killFeed.length > 0 && (
          <div className="kill-feed" aria-label="Öldürme akışı">
            {killFeed.map((item) => {
              const involvesLocal =
                item.killerId === localPlayerId || item.victimId === localPlayerId;
              const srcMeta = getCombatSourceMeta(item.weaponId);
              return (
                <div
                  key={item.id}
                  className={`kill-feed-row${involvesLocal ? ' is-local' : ''}`}
                >
                  <span className="kill-feed-actor">
                    <span
                      className={`kill-feed-name ${item.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}`}
                    >
                      {item.killerName}
                    </span>
                    {item.killerIsBot && <BotBadge variant="micro" />}
                  </span>
                  <span
                    className="kill-feed-weapon-icon"
                    title={`${srcMeta.typeLabel} — ${srcMeta.name}`}
                    aria-label={srcMeta.name}
                  >
                    <WeaponPixelSprite weaponId={item.weaponId} width={48} height={18} />
                  </span>
                  {item.isHeadshot && (
                    <span className="kill-feed-hs-badge" title="Kafa Vuruşu">
                      KAFA
                    </span>
                  )}
                  <span style={{ color: 'var(--text-muted)' }}>→</span>
                  <span className="kill-feed-actor">
                    <span
                      className={`kill-feed-name ${item.victimTeam === 'red' ? 'kf-red' : 'kf-blue'}`}
                    >
                      {item.victimName}
                    </span>
                    {item.victimIsBot && <BotBadge variant="micro" />}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Merkez: Dinamik Nişangah, Dairesel Reload Halkası, Hitmarker, Kayan Hasar & Hasar Yön Yayı */}
      {showCombatPanels && (
        <div className="hud-center-reticle">
          {!sniperScopeActive && (
            <DynamicCrosshair
              activeSlot={hud.activeSlot}
              weaponId={hud.weaponId}
              spreadPx={hud.crosshairSpreadPx}
              adsBlend={hud.adsBlend}
              meleeSwingActive={hud.meleeSwingActive}
              dimmed={hud.isReloading}
            />
          )}

          {hud.isReloading && <CenterReloadRing progress={hud.reloadProgress} />}

          {hud.hitmarkerKind !== 'none' && (() => {
            const isKill = hud.hitmarkerKind === 'kill';
            const isHeadshotOnly = hud.hitmarkerKind === 'headshot';
            const isHeadshotKill = isKill && hud.hitmarkerIsHeadshot;
            const isHeadshotVisual = isHeadshotOnly || isHeadshotKill;
            const scale = isHeadshotKill
              ? 1.28
              : isKill
                ? 1.22
                : isHeadshotOnly
                  ? 1.14
                  : 1;
            const strokeColor = isKill
              ? '#FF5A52'
              : isHeadshotOnly
                ? '#FBBF24'
                : '#FFFFFF';
            const strokeWidth = isKill ? '2.8' : isHeadshotOnly ? '2.6' : '2.2';
            const strokeLinecap = isHeadshotVisual ? 'square' : 'round';
            const filter = isHeadshotKill
              ? 'drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 5px #FBBF24) drop-shadow(0 0 11px rgba(251,191,36,0.85))'
              : isHeadshotOnly
                ? 'drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 6px rgba(251,191,36,0.72))'
                : 'drop-shadow(0 0 2px rgba(0,0,0,0.9))';
            return (
              <svg
                key={hud.hitmarkerSeq}
                className={`hitmarker-svg${isKill ? ' is-kill' : ''}${
                  isHeadshotVisual ? ' is-headshot' : ''
                }`}
                viewBox="0 0 24 24"
                style={{ transform: `scale(${scale})` }}
                aria-hidden="true"
              >
                <g
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap={strokeLinecap}
                  style={{ filter }}
                >
                  <line x1="4" y1="4" x2="9" y2="9" />
                  <line x1="20" y1="4" x2="15" y2="9" />
                  <line x1="4" y1="20" x2="9" y2="15" />
                  <line x1="20" y1="20" x2="15" y2="15" />
                </g>
              </svg>
            );
          })()}

          {floatingDamages.length > 0 && (
            <div className="floating-damage-layer" aria-hidden="true">
              {floatingDamages.map((dmg) => {
                const offsetX = 20 + (dmg.slot % 3) * 10;
                const offsetY = -16 - Math.floor(dmg.slot / 3) * 16;
                return (
                  <span
                    key={dmg.id}
                    className={`floating-damage-num tabular-nums${dmg.isKill ? ' is-kill' : ''}${
                      dmg.isHeadshot ? ' is-headshot' : ''
                    }`}
                    style={{
                      left: `calc(50% + ${offsetX}px)`,
                      top: `calc(50% + ${offsetY}px)`,
                    }}
                  >
                    {dmg.isHeadshot && <span className="floating-damage-hs">★ KAFA</span>}
                    <span>-{dmg.damage}</span>
                  </span>
                );
              })}
            </div>
          )}

          {hud.damageIndicatorAngleRad !== null && hud.damageIndicatorOpacity > 0.01 && (
            <svg
              className="damage-arc-svg"
              viewBox="0 0 260 260"
              style={{
                opacity: hud.damageIndicatorOpacity * 0.9,
                transform: `rotate(${damageDeg}deg)`,
              }}
              aria-hidden="true"
            >
              <path
                d="M 75 34.7 A 110 110 0 0 1 185 34.7"
                fill="none"
                stroke="#DA463E"
                strokeWidth="7"
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 0 8px rgba(218, 70, 62, 0.7))' }}
              />
            </svg>
          )}
        </div>
      )}

      {/* Sol Alt: Kutusuz Pixel-Art Can + Pixel-Art Can Yenileme İğnesi Slotu ([Q] +50 HP) */}
      {showCombatPanels && (
        <div className="hud-vitals-cluster">
          {healToast && (
            <span key={healToast.id} className="hud-heal-toast tabular-nums" role="status">
              +{healToast.amount} HP
            </span>
          )}

          <div
            className={`hud-heal-slot ${healSlotStateClass}`}
            aria-label={healSlotAria}
            title="Can İğnesi · Q · Tam Dolum (100 HP) · 30 sn yenilenme"
          >
            <span className="hud-heal-syringe-wrap">
              <PixelPlusGlyph
                size={16}
                depleted={hud.healCharges === 0 && !hud.isHealing}
                healing={hud.isHealing}
                className="hud-heal-plus"
              />
              {isHealRecharging ? (
                <span className="hud-heal-syringe-stack">
                  <PixelSyringeGlyph
                    size={56}
                    depleted
                    className="hud-heal-icon hud-heal-icon-base"
                  />
                  <span
                    className="hud-heal-icon-fill-mask"
                    style={{
                      clipPath: `inset(${(100 - healRechargePct).toFixed(1)}% 0 0 0)`,
                    }}
                    aria-hidden="true"
                  >
                    <PixelSyringeGlyph
                      size={56}
                      className="hud-heal-icon hud-heal-icon-fill"
                    />
                  </span>
                </span>
              ) : (
                <PixelSyringeGlyph
                  size={56}
                  depleted={hud.healCharges === 0 && !hud.isHealing}
                  healing={hud.isHealing}
                  className="hud-heal-icon"
                />
              )}
            </span>
            {isHealRecharging ? (
              <span className="hud-heal-meta-col">
                <span className="hud-heal-key">Q</span>
                <span
                  className={`hud-heal-countdown tabular-nums${
                    isHealRechargeSoon ? ' is-soon' : ''
                  }`}
                >
                  {healRechargeSec}s
                </span>
              </span>
            ) : (
              <span className="hud-heal-key">Q</span>
            )}
            {hud.isHealing && (
              <span className="hud-heal-progress-bar" aria-hidden="true">
                <span
                  className="hud-heal-progress-fill"
                  style={{ width: `${Math.round(hud.healProgress * 100)}%` }}
                />
              </span>
            )}
            {isHealRecharging && (
              <span className="hud-heal-recharge-bar" aria-hidden="true">
                <span
                  className={`hud-heal-recharge-fill${
                    isHealRechargeSoon ? ' is-soon' : ''
                  }`}
                  style={{ width: `${healRechargePct.toFixed(1)}%` }}
                />
              </span>
            )}
          </div>

          <div className="hud-pixel-hp" aria-label={`Can ${hud.hp}`}>
            <div className="hud-pixel-hp-row">
              <PixelHeartGlyph critical={hud.hp <= 30} />
              <span
                className={`hud-pixel-hp-num tabular-nums${hud.hp <= 30 ? ' critical' : ''}`}
              >
                {hud.hp}
              </span>
              <span className="hud-pixel-hp-unit">HP</span>
            </div>
          </div>

          <div
            className={`hud-stamina-wrap${staminaStateClass ? ` ${staminaStateClass}` : ''}${
              isStaminaIdleFull ? ' is-idle-full' : ''
            }`}
            role="progressbar"
            aria-label="Dayanıklılık"
            aria-valuemin={0}
            aria-valuemax={Math.round(staminaMax)}
            aria-valuenow={staminaRounded}
            aria-valuetext={
              hud.sprintExhausted ? 'Yorgun, toparlanıyor' : `${staminaRounded}%`
            }
          >
            {staminaBadge && (
              <div className="hud-stamina-meta">
                <span className="hud-stamina-badge">{staminaBadge}</span>
              </div>
            )}
            <div className="hud-stamina-row">
              <PixelBoltGlyph color={staminaBoltColor} />
              <div className="hud-stamina-track">
                <span
                  className="hud-stamina-fill"
                  style={{ width: `${staminaPct.toFixed(1)}%` }}
                />
                <span className="hud-stamina-threshold-tick" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sağ Alt: Kutusuz Pixel-Art Ekipman Görseli + Sayaç + 4 Slotlu Şerit */}
      {showCombatPanels && (
        <div className="hud-pixel-weapon" aria-label={activeEquipmentAria}>
          <WeaponPixelSprite
            weaponId={activeSpriteId}
            width={128}
            height={48}
            className="hud-weapon-sprite"
          />

          {hud.activeSlot === 'primary' || hud.activeSlot === 'pistol' ? (
            <div className={`hud-pixel-ammo tabular-nums${bothEmpty ? ' depleted' : ''}`}>
              <span className={`hud-pixel-ammo-mag ${ammoClass}`}>{shownAmmo}</span>
              <span className="hud-pixel-ammo-sep">/</span>
              <span className={`hud-pixel-ammo-res${bothEmpty ? ' empty' : ''}`}>
                {shownReserveAmmo}
              </span>
            </div>
          ) : hud.activeSlot === 'knife' ? (
            <div className="hud-pixel-equip-counter">
              <span className="hud-pixel-equip-label">BIÇAK</span>
              <span className="hud-pixel-equip-inf">∞</span>
            </div>
          ) : (
            <div className="hud-pixel-equip-counter">
              <span className="hud-pixel-equip-label">BOMBA</span>
              <span
                className={`hud-pixel-equip-qty tabular-nums${
                  hud.grenades === 0 ? ' empty' : ''
                }`}
              >
                ×{hud.grenades}
              </span>
            </div>
          )}

          {/* Kompakt Ekipman Şeridi (Pompalı/Sniper Modunda yalnızca Slot 1 Ana Silah + Slot 3 Bıçak; Tablette yerine .touch-slot-strip gösterilir) */}
          {!isTablet && (
            <>
              <div className="hud-slot-strip" aria-label="Ekipman slotları">
                <div
                  className={`hud-slot-item${hud.activeSlot === 'primary' ? ' active' : ''}`}
                >
                  <span className="hud-slot-key">
                    {hud.mode === 'poligon' ? '[1-4]' : '[1]'}
                  </span>
                  <WeaponPixelSprite weaponId={hud.weaponId} width={26} height={11} />
                </div>

                {!isRestrictedMode && (
                  <div
                    className={`hud-slot-item${hud.activeSlot === 'pistol' ? ' active' : ''}`}
                  >
                    <span className="hud-slot-key">
                      {hud.mode === 'poligon' ? '[5]' : '[2]'}
                    </span>
                    <WeaponPixelSprite weaponId="pistol" width={22} height={11} />
                  </div>
                )}

                <div
                  className={`hud-slot-item${hud.activeSlot === 'knife' ? ' active' : ''}`}
                >
                  <span className="hud-slot-key">
                    {hud.mode === 'poligon' ? '[6]' : '[3]'}
                  </span>
                  <WeaponPixelSprite weaponId="knife" width={20} height={11} />
                </div>

                {!isRestrictedMode && (
                  <div
                    className={`hud-slot-item${hud.activeSlot === 'grenade' ? ' active' : ''}${
                      hud.grenades === 0 ? ' depleted' : ''
                    }`}
                  >
                    <span className="hud-slot-key">
                      {hud.mode === 'poligon' ? '[7/G]' : '[4/G]'}
                    </span>
                    <WeaponPixelSprite weaponId="grenade" width={15} height={11} />
                    <span
                      className={`hud-slot-qty tabular-nums${
                        hud.grenades === 0 ? ' empty' : ''
                      }`}
                    >
                      ×{hud.grenades}
                    </span>
                  </div>
                )}
              </div>

              {!isPhone && <div className="hud-scroll-hint">↕ Scroll</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
