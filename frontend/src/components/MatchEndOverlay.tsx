import type { MatchEndedEvent } from '@breakshooter/shared';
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

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Maç sonu özeti">
      <div className="modal-card wide">
        <div className="modal-body" style={{ gap: 18 }}>
          <div className="match-end-banner">
            <h2 className={`match-end-winner ${ended.winnerTeam}`}>
              ★ {winnerLabel} ★
            </h2>
            {ended.isOvertimeWin && (
              <span className="badge badge-warning">SON VURUŞ İLE ZAFER</span>
            )}
            <div className="match-end-scoreline tabular-nums">
              <span className="kf-red">{ended.scoreRed}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 22 }}>—</span>
              <span className="kf-blue">{ended.scoreBlue}</span>
            </div>
            <div className="field-hint tabular-nums">
              Maç Süresi: {formatClock(ended.durationSeconds)} · {ended.format}
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-inset)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              padding: '8px 12px',
            }}
          >
            <table className="scoreboard-table">
              <thead>
                <tr>
                  <th>Takım</th>
                  <th>Oyuncu</th>
                  <th className="num">Öldürme (K)</th>
                  <th className="num">Ölme (D)</th>
                  <th className="num">Ping</th>
                </tr>
              </thead>
              <tbody>
                {ended.stats.map((row) => {
                  const isSelf = row.id === localPlayerId;
                  const rowIsHost = row.id === hostId;
                  return (
                    <tr key={row.id} className={isSelf ? 'is-self' : undefined}>
                      <td>
                        <span className={`team-dot ${row.team}`} />
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          {rowIsHost && (
                            <CrownIcon size={11} style={{ color: 'var(--status-warning)' }} />
                          )}
                          <span>{row.nickname}</span>
                          {isSelf && <span className="self-tag">(Sen)</span>}
                        </span>
                      </td>
                      <td className="num tabular-nums">{row.kills}</td>
                      <td className="num tabular-nums">{row.deaths}</td>
                      <td className={`num tabular-nums ${getPingClass(row.ping)}`}>
                        {row.ping} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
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
              Host yeni maçı başlattığında lobiye dönülür.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
