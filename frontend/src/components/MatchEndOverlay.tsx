import { useEffect, useState } from 'react';
import { AFK_HOST_TIMEOUT_SECONDS, type MatchEndedEvent } from '@breakshooter/shared';
import { formatClock, getPingClass } from '../utils/format.ts';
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

  const mvp = ended.mvp ?? null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Maç sonu özeti">
      <div className={`modal-card match-end winner-${ended.winnerTeam}`}>
        <div className="modal-body match-end-body">
          {/* Kazanan Takım & Keskin Pixel Skor */}
          <div className="match-end-banner">
            <h2 className={`match-end-winner ${ended.winnerTeam}`}>
              ★ {winnerLabel} ★
            </h2>
            {ended.isOvertimeWin && (
              <span className="pixel-ot-badge">SON VURUŞ İLE ZAFER</span>
            )}
            <div className="match-end-scoreline tabular-nums">
              <span className="kf-red">{ended.scoreRed}</span>
              <span className="match-end-score-sep">—</span>
              <span className="kf-blue">{ended.scoreBlue}</span>
            </div>
            <div className="field-hint tabular-nums">
              Maç Süresi: {formatClock(ended.durationSeconds)} · {ended.format}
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
                  <span className={`mvp-team-pill ${mvp.team}`}>
                    <span className={`pixel-team-badge sm ${mvp.team}`} aria-hidden="true" />
                    {mvp.team === 'red' ? 'Kırmızı Takım' : 'Mavi Takım'}
                  </span>
                  {mvp.playerId === localPlayerId && (
                    <span className="self-tag">(Sen)</span>
                  )}
                </div>
              </div>

              <div className="mvp-metrics">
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
              </div>
            </section>
          )}

          {/* 8 Sütunlu Keskin Pixel-Art Genel Sıralama Tablosu */}
          <div className="match-end-table-wrap">
            <table className="scoreboard-table match-end-table">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Takım</th>
                  <th>Oyuncu</th>
                  <th className="num">Öldürme</th>
                  <th className="num">Ölme</th>
                  <th className="num">K/D</th>
                  <th className="num">Hasar</th>
                  <th className="num">Ping</th>
                </tr>
              </thead>
              <tbody>
                {ended.stats.map((row, idx) => {
                  const isSelf = row.id === localPlayerId;
                  const rowIsHost = row.id === hostId;
                  const rowIsMvp = mvp !== null && row.id === mvp.playerId;
                  const rankStr = String(idx + 1).padStart(2, '0');
                  const rowClass = [
                    rowIsMvp ? 'is-mvp' : '',
                    isSelf ? 'is-self' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <tr key={row.id} className={rowClass || undefined}>
                      <td className={`num tabular-nums rank-cell${idx === 0 ? ' is-first' : ''}`}>
                        {rankStr}
                      </td>
                      <td>
                        <span
                          className={`table-team-cell ${row.team}`}
                          aria-label={row.team === 'red' ? 'Kırmızı Takım' : 'Mavi Takım'}
                        >
                          <span className={`pixel-team-badge sm ${row.team}`} aria-hidden="true" />
                          <span>{row.team === 'red' ? 'Kırm.' : 'Mavi'}</span>
                        </span>
                      </td>
                      <td>
                        <span className="table-player-cell">
                          {rowIsMvp && <span className="mvp-mini-badge">MVP</span>}
                          {rowIsHost && (
                            <CrownIcon size={11} style={{ color: 'var(--status-warning)' }} />
                          )}
                          <span className="table-player-nick">{row.nickname}</span>
                          {isSelf && <span className="self-tag">(Sen)</span>}
                        </span>
                      </td>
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
                      <td className={`num tabular-nums ${getPingClass(row.ping)}`}>
                        {row.ping} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="afk-host-notice tabular-nums" role="status">
            {isHost
              ? `${afkRemaining} sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer.`
              : `Host yeni maç için lobiye dönmediğinde yetki ${afkRemaining} sn içinde otomatik devredilir.`}
          </div>
        </div>

        <div className="modal-foot match-end-foot">
          <button type="button" className="btn btn-secondary" onClick={onLeaveRoom}>
            Odadan Çık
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
