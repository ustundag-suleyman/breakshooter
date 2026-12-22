import {
  PLAYER_PHYSICS,
  WEAPONS,
  WEAPON_LIST,
  type MatchKillFeedEvent,
  type WeaponId,
} from '@breakshooter/shared';
import type { FloatingDamageEvent, HudTelemetry } from '../game/GameEngine.ts';
import {
  formatClock,
  formatSecondsDecimal,
  getPerfClass,
  getPingClass,
} from '../utils/format.ts';
import {
  ExitFullscreenIcon,
  FullscreenIcon,
  MenuIcon,
  ScoreboardIcon,
  ShieldIcon,
} from './Icons.tsx';
import { WeaponPixelSprite } from './WeaponPixelSprite.tsx';

interface MatchHudProps {
  hud: HudTelemetry;
  pingMs: number | null;
  showPerformanceHud: boolean;
  killFeed: readonly MatchKillFeedEvent[];
  floatingDamages: readonly FloatingDamageEvent[];
  localPlayerId: string;
  overtimeBannerVisible: boolean;
  isFullscreen: boolean;
  isTablet: boolean;
  isPhone: boolean;
  scoreboardOpen: boolean;
  onToggleFullscreen: () => void;
  onOpenMenu: () => void;
  onToggleScoreboard: () => void;
  onSelectPoligonWeapon?: (weaponId: WeaponId) => void;
}

const RELOAD_RING_RADIUS = 18;
const RELOAD_RING_CIRCUMFERENCE = 2 * Math.PI * RELOAD_RING_RADIUS;

function DynamicCrosshair({
  weaponId,
  spreadPx,
  dimmed,
}: {
  weaponId: WeaponId;
  spreadPx: number;
  dimmed: boolean;
}) {
  const size = 120;
  const c = size / 2;
  const opacity = dimmed ? 0.35 : 1;

  if (weaponId === 'shotgun') {
    const r = Math.max(11, 14 + spreadPx * 0.85);
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', pointerEvents: 'none', opacity, transition: 'opacity 100ms linear' }}
        aria-hidden="true"
      >
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d={`M ${c - 5} ${c - r} A ${r} ${r} 0 0 1 ${c + 5} ${c - r}`}
            fill="none"
            stroke="#FAF7F5"
            strokeWidth="2.2"
            strokeLinecap="round"
            transform={`rotate(${deg} ${c} ${c})`}
            style={{ filter: 'drop-shadow(0 0 1.5px rgba(0,0,0,0.85))' }}
          />
        ))}
        <circle cx={c} cy={c} r="1.5" fill="#FAF7F5" />
      </svg>
    );
  }

  const isSmg = weaponId === 'smg';
  const baseGap = isSmg ? 8 : 6;
  const gap = Math.max(4, baseGap + spreadPx * (isSmg ? 0.95 : 0.85));
  const len = isSmg ? 6 : 8;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', pointerEvents: 'none', opacity, transition: 'opacity 100ms linear' }}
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
      <circle cx={c} cy={c} r="1.2" fill="#FAF7F5" />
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

export function MatchHud({
  hud,
  pingMs,
  showPerformanceHud,
  killFeed,
  floatingDamages,
  localPlayerId,
  overtimeBannerVisible,
  isFullscreen,
  isTablet,
  isPhone,
  scoreboardOpen,
  onToggleFullscreen,
  onOpenMenu,
  onToggleScoreboard,
  onSelectPoligonWeapon,
}: MatchHudProps) {
  const showCombatPanels =
    hud.mode === 'poligon' || (!hud.isSpectator && hud.isAlive && !hud.awaitingDeploy);

  const ammoRatio = hud.maxAmmo > 0 ? hud.ammo / hud.maxAmmo : 0;
  const bothEmpty = hud.ammo === 0 && hud.reserveAmmo === 0;
  const ammoClass =
    hud.ammo === 0 ? 'empty' : ammoRatio <= 0.25 ? 'low' : '';

  const staminaPercent = Math.max(
    0,
    Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100)
  );
  const showStaminaBar = hud.stamina < 99.5 || hud.sprintExhausted;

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

  return (
    <div
      className={`hud-layer${isTablet ? ' is-tablet' : ''}${isPhone ? ' is-phone' : ''}`}
    >
      {/* Hasar kenar vinyeti */}
      {hud.damageIndicatorOpacity > 0.01 && (
        <div
          className="damage-vignette"
          style={{ opacity: hud.damageIndicatorOpacity * 0.7 }}
        />
      )}

      {/* Sol Üst: 2 sn Doğuş Koruması */}
      {hud.mode === 'multiplayer' && hud.spawnProtected && hud.isAlive && (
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

      {/* Üst Orta: Skor Tabelası veya Poligon Antrenman Kapsülü */}
      <div className="hud-top-center">
        {hud.mode === 'poligon' ? (
          <div className="hud-poligon-capsule">
            <div className="hud-poligon-row">
              <span className="hud-poligon-title">POLİGON ANTRENMAN</span>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                Yıkılan Hedef:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{hud.poligonKills}</strong>
              </span>
              {hud.poligonLastDamageText && (
                <span className="hud-poligon-dmg tabular-nums">
                  {hud.poligonLastDamageText}
                </span>
              )}
            </div>
            <div className="hud-poligon-weapons" role="group" aria-label="Poligon silah seçici">
              {WEAPON_LIST.map((w, idx) => (
                <button
                  key={w.id}
                  type="button"
                  className={`hud-poligon-weapon-pill${hud.weaponId === w.id ? ' active' : ''}`}
                  title={`${w.typeLabel} — ${w.name}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPoligonWeapon?.(w.id);
                  }}
                >
                  <span className="hud-poligon-weapon-key">[{idx + 1}]</span> {w.name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="hud-score-row">
            <div className={`hud-score-capsule${hud.isOvertime ? ' overtime' : ''}`}>
              <div className="hud-team-score red tabular-nums">
                <span className="team-dot red" />
                <span>{hud.scoreRed}</span>
              </div>

              <div className="hud-match-clock">
                {hud.isOvertime ? (
                  <>
                    <span className="hud-clock-main overtime">SON VURUŞ</span>
                    <span className="hud-clock-sub">İLK ÖLDÜRME KAZANIR</span>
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
                <span className="team-dot blue" />
              </div>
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

        {overtimeBannerVisible && (
          <div className="hud-overtime-banner" role="alert">
            SON VURUŞ — İLK ÖLDÜRMEYİ ALAN TAKIM KAZANIR!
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
              const wCfg = WEAPONS[item.weaponId];
              return (
                <div
                  key={item.id}
                  className={`kill-feed-row${involvesLocal ? ' is-local' : ''}`}
                >
                  <span className={item.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                    {item.killerName}
                  </span>
                  <span
                    className="kill-feed-weapon"
                    title={`${wCfg.typeLabel} — ${wCfg.name}`}
                  >
                    {wCfg.shortName}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>→</span>
                  <span className={item.victimTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                    {item.victimName}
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
          <DynamicCrosshair
            weaponId={hud.weaponId}
            spreadPx={hud.crosshairSpreadPx}
            dimmed={hud.isReloading}
          />

          {/* Merkez Dairesel Şarjör Doldurma Halkası */}
          {hud.isReloading && <CenterReloadRing progress={hud.reloadProgress} />}

          {/* Beyaz/Kırmızı Hitmarker × */}
          {hud.hitmarkerKind !== 'none' && (
            <svg
              key={hud.hitmarkerSeq}
              className="hitmarker-svg"
              viewBox="0 0 24 24"
              style={{
                transform: hud.hitmarkerKind === 'kill' ? 'scale(1.22)' : 'scale(1)',
              }}
              aria-hidden="true"
            >
              <g
                stroke={hud.hitmarkerKind === 'kill' ? '#FF5A52' : '#FFFFFF'}
                strokeWidth={hud.hitmarkerKind === 'kill' ? '2.8' : '2.2'}
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.9))' }}
              >
                <line x1="4" y1="4" x2="9" y2="9" />
                <line x1="20" y1="4" x2="15" y2="9" />
                <line x1="4" y1="20" x2="9" y2="15" />
                <line x1="20" y1="20" x2="15" y2="15" />
              </g>
            </svg>
          )}

          {/* Kayan Hasar Sayıları (nişangah sağ üstü, havuzlu & çakışmasız) */}
          {floatingDamages.length > 0 && (
            <div className="floating-damage-layer" aria-hidden="true">
              {floatingDamages.map((dmg) => {
                const offsetX = 20 + (dmg.slot % 3) * 10;
                const offsetY = -16 - Math.floor(dmg.slot / 3) * 16;
                return (
                  <span
                    key={dmg.id}
                    className={`floating-damage-num tabular-nums${dmg.isKill ? ' is-kill' : ''}`}
                    style={{
                      left: `calc(50% + ${offsetX}px)`,
                      top: `calc(50% + ${offsetY}px)`,
                    }}
                  >
                    -{dmg.damage}
                  </span>
                );
              })}
            </div>
          )}

          {/* Hasar Yön Göstergesi (Saldırgan açısına dönük 60° kırmızı yay) */}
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

      {/* Sol Alt: Kutusuz Pixel-Art Can + Koşullu Dayanıklılık Çizgisi */}
      {showCombatPanels && (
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

          <div
            className={`hud-stamina-track${showStaminaBar ? ' visible' : ''}${hud.sprintExhausted ? ' exhausted' : ''}`}
            aria-hidden={!showStaminaBar}
          >
            <div
              className="hud-stamina-fill"
              style={{ width: `${staminaPercent}%` }}
            />
            {hud.sprintExhausted && (
              <span className="hud-stamina-threshold" aria-hidden="true" />
            )}
          </div>
        </div>
      )}

      {/* Sağ Alt: Kutusuz Pixel-Art Silah Görseli + Şarjör / Yedek Sayacı */}
      {showCombatPanels && (
        <div
          className="hud-pixel-weapon"
          aria-label={`${WEAPONS[hud.weaponId].name}, ${hud.ammo} / ${hud.reserveAmmo}`}
        >
          <WeaponPixelSprite
            weaponId={hud.weaponId}
            width={128}
            height={48}
            className="hud-weapon-sprite"
          />
          <div className={`hud-pixel-ammo tabular-nums${bothEmpty ? ' depleted' : ''}`}>
            <span className={`hud-pixel-ammo-mag ${ammoClass}`}>{hud.ammo}</span>
            <span className="hud-pixel-ammo-sep">/</span>
            <span className={`hud-pixel-ammo-res${bothEmpty ? ' empty' : ''}`}>
              {hud.reserveAmmo}
            </span>
          </div>
        </div>
      )}

      {/* İzleyici Modu Alt Çubuğu */}
      {hud.mode === 'multiplayer' && hud.isSpectator && (
        <div className="hud-spectator-pill">
          <span>
            İzleyici Modu
            {hud.spectatingName ? ` · İzlenen: ${hud.spectatingName}` : ''}
          </span>
          {!isTablet && (
            <span style={{ color: 'var(--text-muted)' }}>
              [Sol/Sağ Tık] Oyuncu Değiştir · [Tab] Skor · [ESC] Menü
            </span>
          )}
        </div>
      )}
    </div>
  );
}
