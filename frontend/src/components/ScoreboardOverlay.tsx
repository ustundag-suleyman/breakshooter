import {
  MATCH_END_CONFIG,
  type MatchSnapshot,
  type PlayerNetState,
  type RoomState,
} from '@breakshooter/shared';
import { formatClock, getPingClass } from '../utils/format.ts';

interface ScoreboardOverlayProps {
  visible: boolean;
  room: RoomState;
  snapshot: MatchSnapshot | null;
  localPlayerId: string;
}

function sortTeamPlayers(players: PlayerNetState[]): PlayerNetState[] {
  return [...players].sort(
    (a, b) =>
      b.kills - a.kills ||
      (b.damageDealt ?? 0) - (a.damageDealt ?? 0) ||
      a.deaths - b.deaths
  );
}

export function ScoreboardOverlay({
  visible,
  room,
  snapshot,
  localPlayerId,
}: ScoreboardOverlayProps) {
  if (!visible || !snapshot) return null;

  const redPlayers = sortTeamPlayers(snapshot.players.filter((p) => p.team === 'red'));
  const bluePlayers = sortTeamPlayers(snapshot.players.filter((p) => p.team === 'blue'));
  const spectators = room.players.filter((p) => p.role === 'spectator');
  const endCfg = MATCH_END_CONFIG[room.endCondition];

  const renderRows = (list: PlayerNetState[]) =>
    list.map((p) => {
      const isSelf = p.id === localPlayerId;
      return (
        <tr key={p.id} className={isSelf ? 'is-self' : undefined}>
          <td>
            <span
              style={{
                display: 'inline-block',
                width: 14,
                color: p.isAlive ? 'var(--status-success)' : 'var(--status-danger)',
              }}
            >
              {p.isAlive ? '●' : '✕'}
            </span>
            <span>{p.nickname}</span>
            {isSelf && <span className="self-tag"> (Sen)</span>}
            {!p.isAlive && !p.awaitingDeploy && (
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 5 }}>
                (Doğuyor)
              </span>
            )}
          </td>
          <td className="num tabular-nums">{p.kills}</td>
          <td className="num tabular-nums">{p.deaths}</td>
          <td className="num tabular-nums" style={{ color: 'var(--accent-text)' }}>
            {Math.round(p.damageDealt ?? 0)}
          </td>
          <td className={`num tabular-nums ${getPingClass(p.ping)}`}>{p.ping} ms</td>
        </tr>
      );
    });

  return (
    <div className="scoreboard-overlay" aria-label="Oyun içi skor tablosu">
      <div className="scoreboard-card">
        <div className="scoreboard-head">
          <span>
            {room.name} · {room.format} · {endCfg.label}
          </span>
          <span className="tabular-nums">
            {snapshot.isOvertime
              ? 'SON VURUŞ'
              : snapshot.remainingSeconds !== null
                ? `Kalan: ${formatClock(snapshot.remainingSeconds)}`
                : `Süre: ${formatClock(snapshot.elapsedSeconds)}`}
          </span>
        </div>

        <div className="scoreboard-teams">
          <div className="scoreboard-team">
            <div className="scoreboard-team-head">
              <span className="kf-red">KIRMIZI TAKIM</span>
              <span
                className="kf-red tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 19 }}
              >
                {snapshot.scoreRed}
              </span>
            </div>
            <table className="scoreboard-table">
              <thead>
                <tr>
                  <th>Oyuncu</th>
                  <th className="num">K</th>
                  <th className="num">D</th>
                  <th className="num">Hasar</th>
                  <th className="num">Ping</th>
                </tr>
              </thead>
              <tbody>{renderRows(redPlayers)}</tbody>
            </table>
          </div>

          <div className="scoreboard-team">
            <div className="scoreboard-team-head">
              <span className="kf-blue">MAVİ TAKIM</span>
              <span
                className="kf-blue tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 19 }}
              >
                {snapshot.scoreBlue}
              </span>
            </div>
            <table className="scoreboard-table">
              <thead>
                <tr>
                  <th>Oyuncu</th>
                  <th className="num">K</th>
                  <th className="num">D</th>
                  <th className="num">Hasar</th>
                  <th className="num">Ping</th>
                </tr>
              </thead>
              <tbody>{renderRows(bluePlayers)}</tbody>
            </table>
          </div>
        </div>

        {spectators.length > 0 && (
          <div className="scoreboard-spectators">
            İzleyiciler: {spectators.map((s) => s.nickname).join(', ')}
          </div>
        )}
      </div>
    </div>
  );
}
