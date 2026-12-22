import {
  PLAYER_PHYSICS,
  WEAPONS,
  WEAPON_LIST,
  type MatchKillFeedEvent,
  type WeaponId,
} from '@breakshooter/shared';
import type { HudTelemetry } from '../game/GameEngine.ts';
import {
  formatClock,
  formatSecondsDecimal,
  getPerfClass,
  getPingClass,
} from '../utils/format.ts';
import { ShieldIcon } from './Icons.tsx';

interface MatchHudProps {
  hud: HudTelemetry;
  pingMs: number | null;
  showPerformanceHud: boolean;
  killFeed: readonly MatchKillFeedEvent[];
  localPlayerId: string;
  overtimeBannerVisible: boolean;
}

function DynamicCrosshair({
  weaponId,
  spreadPx,
}: {
  weaponId: WeaponId;
  spreadPx: number;
}) {
  if (weaponId === 'shotgun') {
    const r = 14 + spreadPx * 0.65;
    const size = 80;
    const c = size / 2;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', pointerEvents: 'none' }}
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
  const gap = baseGap + spreadPx * (isSmg ? 0.75 : 0.45);
  const len = isSmg ? 6 : 8;
  const size = 80;
  const c = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', pointerEvents: 'none' }}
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

export function MatchHud({
  hud,
  pingMs,
  showPerformanceHud,
  killFeed,
  localPlayerId,
  overtimeBannerVisible,
}: MatchHudProps) {
  const weaponCfg = WEAPONS[hud.weaponId];
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpColor =
    hud.hp > 60
      ? 'var(--status-success)'
      : hud.hp > 30
        ? 'var(--status-warning)'
        : 'var(--status-danger)';
  const ammoRatio = hud.maxAmmo > 0 ? hud.ammo / hud.maxAmmo : 0;
  const ammoClass = hud.ammo === 0 ? 'empty' : ammoRatio <= 0.25 ? 'low' : '';

  const showCombatPanels =
    hud.mode === 'poligon' || (!hud.isSpectator && hud.isAlive && !hud.awaitingDeploy);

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
    <div className="hud-layer">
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

      {/* Üst Orta: Skor Tabelası veya Poligon Bilgi Kapsülü */}
      <div className="hud-top-center">
        {hud.mode === 'poligon' ? (
          <div className="hud-poligon-capsule">
            <div className="hud-poligon-row">
              <span className="hud-poligon-title">POLİGON · TEK KİŞİLİK TEST</span>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                Yıkılan Hedef: <strong style={{ color: 'var(--text-primary)' }}>{hud.poligonKills}</strong>
              </span>
              {hud.poligonLastDamageText && (
                <span className="hud-poligon-dmg tabular-nums">
                  {hud.poligonLastDamageText}
                </span>
              )}
            </div>
            <div className="hud-poligon-weapons">
              {WEAPON_LIST.map((w, idx) => (
                <span
                  key={w.id}
                  className={`hud-poligon-weapon-pill${hud.weaponId === w.id ? ' active' : ''}`}
                >
                  [{idx + 1}] {w.shortName}
                </span>
              ))}
            </div>
          </div>
        ) : (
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
        )}

        {overtimeBannerVisible && (
          <div className="hud-overtime-banner" role="alert">
            SON VURUŞ — İLK ÖLDÜRMEYİ ALAN TAKIM KAZANIR!
          </div>
        )}
      </div>

      {/* Sağ Üst: FPS + Ping & Canlı Kill Feed */}
      <div className="hud-top-right">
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

        {hud.mode === 'multiplayer' && killFeed.length > 0 && (
          <div className="kill-feed" aria-label="Öldürme akışı">
            {killFeed.map((item) => {
              const involvesLocal =
                item.killerId === localPlayerId || item.victimId === localPlayerId;
              return (
                <div
                  key={item.id}
                  className={`kill-feed-row${involvesLocal ? ' is-local' : ''}`}
                >
                  <span className={item.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                    {item.killerName}
                  </span>
                  <span className="kill-feed-weapon">
                    {WEAPONS[item.weaponId].shortName}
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

      {/* Merkez: Nişangah, Hitmarker ve Hasar Yön Yayı */}
      {showCombatPanels && (
        <div className="hud-center-reticle">
          <DynamicCrosshair
            weaponId={hud.weaponId}
            spreadPx={hud.crosshairSpreadPx}
          />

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

      {/* Sol Alt: Can (100 HP) ve Duruş */}
      {showCombatPanels && (
        <div className="hud-bottom-left">
          <div className="hud-hp-row">
            <span className={`hud-hp-num tabular-nums${hud.hp <= 30 ? ' critical' : ''}`}>
              {hud.hp} <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>HP</span>
            </span>
            <span className={`hud-stance-pill${hud.isCrouching ? ' crouching' : ''}`}>
              {hud.isCrouching ? 'Eğiliyor (Ctrl/C)' : 'Ayakta'}
            </span>
          </div>
          <div className="hud-bar-track" style={{ height: 8 }}>
            <div
              className="hud-bar-fill"
              style={{ width: `${hpPercent}%`, background: hpColor }}
            />
          </div>
        </div>
      )}

      {/* Sağ Alt: Aktif Silah ve Şarjör (R, yedek ∞) */}
      {showCombatPanels && (
        <div className="hud-bottom-right">
          <div className="hud-weapon-name">{weaponCfg.name}</div>
          <div className="hud-ammo-row tabular-nums">
            <span className={`hud-ammo-num ${ammoClass}`}>{hud.ammo}</span>
            <span className="hud-ammo-inf">/ ∞</span>
          </div>
          {hud.isReloading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="hud-reload-hint">Dolduruluyor...</span>
              <div className="hud-bar-track">
                <div
                  className="hud-bar-fill"
                  style={{
                    width: `${Math.round(hud.reloadProgress * 100)}%`,
                    background: 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>
          ) : hud.ammo <= Math.ceil(hud.maxAmmo * 0.25) ? (
            <span className="hud-reload-hint">[R] Şarjör Doldur</span>
          ) : (
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              [R] Şarjör · [Tab] Skor · [ESC] Ayarlar
            </span>
          )}
        </div>
      )}

      {/* İzleyici Modu Alt Çubuğu */}
      {hud.mode === 'multiplayer' && hud.isSpectator && (
        <div className="hud-spectator-pill">
          <span>
            İzleyici Modu
            {hud.spectatingName ? ` · İzlenen: ${hud.spectatingName}` : ''}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            [Sol/Sağ Tık] Oyuncu Değiştir · [Tab] Skor · [ESC] Menü
          </span>
        </div>
      )}
    </div>
  );
}
