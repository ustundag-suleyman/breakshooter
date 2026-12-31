import { useEffect, useState } from 'react';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_MODE_LABELS,
  type MatchEndedEvent,
  type MatchMvpInfo,
  type PlayerMatchStat,
  type TeamId,
} from '@breakshooter/shared';
import { formatClock, getPingClass } from '../utils/format.ts';
import { BotBadge } from './BotBadge.tsx';
import { CrownIcon, RefreshIcon } from './Icons.tsx';

interface MatchEndOverlayProps {
  ended: MatchEndedEvent;
  localPlayerId: string;
  hostId: string;
  returning: boolean;
  onReturnToLobby: () => void;
  onLeaveRoom: () => void;
}

/**
 * DESIGN_SYSTEM.md §3.3 14×12 keskin pixel-art MVP tacı SVG'si.
 */
function PixelCrownGlyph({ width = 14, height = 12 }: { width?: number; height?: number }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 14 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="1" y="2" width="2" height="2" fill="#FDE68A" />
      <rect x="6" y="1" width="2" height="3" fill="#FDE68A" />
      <rect x="11" y="2" width="2" height="2" fill="#FDE68A" />
      <rect x="1" y="4" width="12" height="5" fill="#FBBF24" />
      <rect x="2" y="9" width="10" height="2" fill="#D97706" />
      <rect x="6" y="6" width="2" height="2" fill="#DA463E" />
    </svg>
  );
}

function TeamMatchEndPanel({
  team,
  title,
  score,
  isWinner,
  isCtf,
  rows,
  mvp,
  localPlayerId,
  hostId,
}: {
  team: TeamId;
  title: string;
  score: number;
  isWinner: boolean;
  isCtf: boolean;
  rows: readonly PlayerMatchStat[];
  mvp: MatchMvpInfo | null;
  localPlayerId: string;
  hostId: string;
}) {
  const colSpan = isCtf ? 9 : 7;
  return (
    <section
      className={`match-end-team-panel ${team}`}
      aria-label={`${title} maç sonu istatistikleri`}
    >
      <div className="match-end-team-head">
        <div className="match-end-team-title">
          <span className={`pixel-team-badge ${team}`} aria-hidden="true" />
          <span className={`match-end-team-name ${team}`}>{title}</span>
          {isWinner && <span className="match-end-winner-tag">KAZANAN</span>}
        </div>
        <span className={`match-end-team-score ${team} tabular-nums`}>{score}</span>
      </div>

      <div className="match-end-table-wrap">
        <table className="scoreboard-table match-end-table match-end-team-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Oyuncu</th>
              {isCtf && (
                <>
                  <th className="num">Bayrak</th>
                  <th className="num">İade</th>
                </>
              )}
              <th className="num">Öld.</th>
              <th className="num">Ölm.</th>
              <th className="num">K/D</th>
              <th className="num">Hasar</th>
              <th className="num">Ping</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr className="match-end-empty-row">
                <td colSpan={colSpan}>Oyuncu yok</td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const isBot = Boolean(row.isBot);
                const isSelf = !isBot && row.id === localPlayerId;
                const rowIsHost = !isBot && row.id === hostId;
                const rowIsMvp = mvp !== null && row.id === mvp.playerId;
                const rankStr = String(idx + 1).padStart(2, '0');
                const rowClass = [
                  rowIsMvp ? 'is-mvp' : '',
                  isSelf ? 'is-self' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const captures = row.flagCaptures ?? 0;
                const returns = row.flagReturns ?? 0;

                return (
                  <tr key={row.id} className={rowClass || undefined}>
                    <td className={`num tabular-nums rank-cell${idx === 0 ? ' is-first' : ''}`}>
                      {rankStr}
                    </td>
                    <td>
                      <span className="table-player-cell">
                        {rowIsMvp && <span className="mvp-mini-badge">MVP</span>}
                        {rowIsHost && (
                          <CrownIcon size={11} style={{ color: 'var(--status-warning)' }} />
                        )}
                        <span className="table-player-nick" title={row.nickname}>
                          {row.nickname}
                        </span>
                        {isBot && <BotBadge variant="compact" />}
                        {isSelf && <span className="self-tag">(Sen)</span>}
                      </span>
                    </td>
                    {isCtf && (
                      <>
                        <td
                          className="num tabular-nums"
                          style={
                            captures > 0
                              ? { color: '#FDE68A', fontWeight: 700 }
                              : undefined
                          }
                        >
                          {captures}
                        </td>
                        <td
                          className="num tabular-nums"
                          style={
                            returns > 0
                              ? { color: '#86EFAC', fontWeight: 700 }
                              : undefined
                          }
                        >
                          {returns}
                        </td>
                      </>
                    )}
                    <td className="num tabular-nums">{row.kills}</td>
                    <td className="num tabular-nums">{row.deaths}</td>
                    <td
                      className={`num tabular-nums${row.kdRatio >= 1 ? ' perf-good' : ''}`}
                    >
                      {row.kdRatio.toFixed(2)}
                    </td>
                    <td className="num tabular-nums" style={{ color: 'var(--accent-text)' }}>
                      {Math.round(row.damageDealt)}
                    </td>
                    {isBot ? (
                      <td className="num">
                        <span className="scoreboard-ping-bot">BOT</span>
                      </td>
                    ) : (
                      <td className={`num tabular-nums ${getPingClass(row.ping)}`}>
                        {row.ping} ms
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function MatchEndOverlay({
  ended,
  localPlayerId,
  hostId,
  returning,
  onReturnToLobby,
  onLeaveRoom,
}: MatchEndOverlayProps) {
  const isHost = hostId === localPlayerId;
  const winnerLabel =
    ended.winnerTeam === 'red' ? 'KIRMIZI TAKIM KAZANDI' : 'MAVİ TAKIM KAZANDI';
  const totalAfkSeconds =
    typeof ended.afkHostTimeoutSeconds === 'number' && ended.afkHostTimeoutSeconds > 0
      ? ended.afkHostTimeoutSeconds
      : AFK_HOST_TIMEOUT_SECONDS;

  const [afkRemaining, setAfkRemaining] = useState(totalAfkSeconds);

  useEffect(() => {
    setAfkRemaining(totalAfkSeconds);
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setAfkRemaining(Math.max(0, totalAfkSeconds - elapsed));
    }, 500);
    return () => {
      window.clearInterval(timer);
    };
  }, [hostId, totalAfkSeconds]);

  const isCtf = ended.matchMode === 'capture_the_flag';
  const mvp = ended.mvp ?? null;
  const redStats = ended.stats.filter((row) => row.team === 'red');
  const blueStats = ended.stats.filter((row) => row.team === 'blue');

  return (
    <div
      className="modal-backdrop carbon-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Maç sonu özeti"
    >
      <div className={`modal-card carbon-modal match-end winner-${ended.winnerTeam}`}>
        <div className="modal-body match-end-body">
          {/* Kazanan Takım & Keskin Pixel Skor */}
          <div className="match-end-banner">
            <h2 className={`match-end-winner ${ended.winnerTeam}`}>
              ★ {winnerLabel} ★
            </h2>
            {ended.isOvertimeWin && (
              <span className="pixel-ot-badge">
                {isCtf ? 'ALTIN BAYRAK İLE ZAFER' : 'SON VURUŞ İLE ZAFER'}
              </span>
            )}
            <div className="match-end-scoreline tabular-nums">
              <span className="kf-red">{ended.scoreRed}</span>
              <span className="match-end-score-sep">—</span>
              <span className="kf-blue">{ended.scoreBlue}</span>
            </div>
            <div className="field-hint tabular-nums match-end-meta-line">
              <span>
                Maç Süresi: {formatClock(ended.durationSeconds)} · {ended.format}
                {isCtf ? ` · ${MATCH_MODE_LABELS.capture_the_flag}` : ''}
              </span>
              {isCtf && (
                <span
                  className="badge-mode-ctf is-compact"
                  title="Bayrak Taşıma"
                >
                  ⚑ BAYRAK
                </span>
              )}
              {ended.gameMode === 'shotgun_only' && (
                <span
                  className="badge-variant-shotgun is-compact"
                  title={GAME_MODE_DESCRIPTIONS.shotgun_only}
                >
                  {GAME_MODE_LABELS.shotgun_only}
                </span>
              )}
              {ended.gameMode === 'sniper_only' && (
                <span
                  className="badge-variant-sniper is-compact"
                  title={GAME_MODE_DESCRIPTIONS.sniper_only}
                >
                  {GAME_MODE_LABELS.sniper_only}
                </span>
              )}
            </div>
          </div>

          {/* Altın Piksel MAÇIN MVP'Sİ Kartı */}
          {mvp && (
            <section className="match-end-mvp-card" aria-label="Maçın MVP oyuncusu">
              <div className="mvp-identity">
                <span className="mvp-crown-badge">
                  <PixelCrownGlyph />
                  <span>MAÇIN MVP&apos;Sİ</span>
                </span>
                <div className="mvp-player-row">
                  <span className="mvp-player-name">{mvp.nickname}</span>
                  {mvp.isBot && <BotBadge />}
                  <span className={`mvp-team-pill ${mvp.team}`}>
                    <span className={`pixel-team-badge sm ${mvp.team}`} aria-hidden="true" />
                    {mvp.team === 'red' ? 'Kırmızı Takım' : 'Mavi Takım'}
                  </span>
                  {!mvp.isBot && mvp.playerId === localPlayerId && (
                    <span className="self-tag">(Sen)</span>
                  )}
                </div>
              </div>

              <div className="mvp-metrics">
                {isCtf ? (
                  <>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">BAYRAK</span>
                      <span className="mvp-metric-val gold tabular-nums">
                        {mvp.flagCaptures ?? 0}
                      </span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">İADE</span>
                      <span className="mvp-metric-val positive tabular-nums">
                        {mvp.flagReturns ?? 0}
                      </span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">ÖLDÜRME</span>
                      <span className="mvp-metric-val tabular-nums">{mvp.kills}</span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">K/D</span>
                      <span
                        className={`mvp-metric-val tabular-nums${mvp.kdRatio >= 1 ? ' positive' : ''}`}
                      >
                        {mvp.kdRatio.toFixed(2)}
                      </span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">HASAR</span>
                      <span className="mvp-metric-val damage tabular-nums">
                        {Math.round(mvp.damageDealt)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">ÖLDÜRME</span>
                      <span className="mvp-metric-val gold tabular-nums">{mvp.kills}</span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">ÖLME</span>
                      <span className="mvp-metric-val tabular-nums">{mvp.deaths}</span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">K/D</span>
                      <span
                        className={`mvp-metric-val tabular-nums${mvp.kdRatio >= 1 ? ' positive' : ''}`}
                      >
                        {mvp.kdRatio.toFixed(2)}
                      </span>
                    </div>
                    <div className="mvp-metric">
                      <span className="mvp-metric-label">HASAR</span>
                      <span className="mvp-metric-val damage tabular-nums">
                        {Math.round(mvp.damageDealt)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* Yan Yana Ayrı Kırmızı & Mavi Takım Pixel-Art Tabloları (TDM 7 / CTF 9 Sütun) */}
          <div className="match-end-teams">
            <TeamMatchEndPanel
              team="red"
              title="KIRMIZI TAKIM"
              score={ended.scoreRed}
              isWinner={ended.winnerTeam === 'red'}
              isCtf={isCtf}
              rows={redStats}
              mvp={mvp}
              localPlayerId={localPlayerId}
              hostId={hostId}
            />
            <TeamMatchEndPanel
              team="blue"
              title="MAVİ TAKIM"
              score={ended.scoreBlue}
              isWinner={ended.winnerTeam === 'blue'}
              isCtf={isCtf}
              rows={blueStats}
              mvp={mvp}
              localPlayerId={localPlayerId}
              hostId={hostId}
            />
          </div>

          <div className="afk-host-notice tabular-nums" role="status">
            {isHost
              ? `${afkRemaining} sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer.`
              : `Host yeni maç için lobiye dönmediğinde yetki ${afkRemaining} sn içinde otomatik devredilir.`}
          </div>
        </div>

        <div className="modal-foot match-end-foot">
          <button type="button" className="btn btn-secondary" onClick={onLeaveRoom}>
            Lobiden Çık
          </button>

          {isHost ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={returning}
              onClick={onReturnToLobby}
            >
              {returning ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <RefreshIcon size={15} />
              )}
              Tekrar Oyna (Lobiye Dön)
            </button>
          ) : (
            <span className="field-hint">
              Host lobiye döndüğünde yeni maç hazırlığı başlar.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
