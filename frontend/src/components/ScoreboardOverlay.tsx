import {
  MATCH_END_CONFIG,
  type MatchSnapshot,
  type PlayerNetState,
  type RoomState,
} from '@breakshooter/shared';
import { formatClock, getPingClass } from '../utils/format.ts';
import { BotBadge } from './BotBadge.tsx';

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
  const isShotgunOnly =
    room.gameMode === 'shotgun_only' || snapshot.gameMode === 'shotgun_only';

  const renderRows = (list: PlayerNetState[]) =>
    list.map((p) => {
      const isBot = Boolean(p.isBot);
      const isSelf = !isBot && p.id === localPlayerId;
      return (
        <tr key={p.id} className={isSelf ? 'is-self' : undefined}>
          <td>
            <span className="scoreboard-player-cell">
              {p.isAlive ? (
                <span className="pixel-status-alive" aria-label="Canlı" />
              ) : (
                <span className="pixel-status-dead" aria-label="Ölü">
                  ✕
                </span>
              )}
              <span className="scoreboard-player-nick">{p.nickname}</span>
              {isBot && <BotBadge variant="compact" />}
              {isSelf && <span className="self-tag">(Sen)</span>}
              {!p.isAlive && !p.awaitingDeploy && (
                <span className="scoreboard-respawn-tag">(Doğuyor)</span>
              )}
            </span>
          </td>
          <td className="num tabular-nums">{p.kills}</td>
          <td className="num tabular-nums">{p.deaths}</td>
          <td className="num tabular-nums" style={{ color: 'var(--accent-text)' }}>
            {Math.round(p.damageDealt ?? 0)}
          </td>
          {isBot ? (
            <td className="num">
              <span className="scoreboard-ping-bot">BOT</span>
            </td>
          ) : (
            <td className={`num tabular-nums ${getPingClass(p.ping)}`}>{p.ping} ms</td>
          )}
        </tr>
      );
    });

  return (
    <div className="scoreboard-overlay" aria-label="Oyun içi skor tablosu">
      <div className="scoreboard-card">
        <div className="scoreboard-head">
          <span className="scoreboard-head-title">
            <span>
              {room.name} · {room.format} · {endCfg.label}
            </span>
            {isShotgunOnly && (
              <span
                className="badge-destructive-mode is-compact"
                title="Yıkıcı Mod · Sadece Pompalı"
              >
                Yıkıcı Mod
              </span>
            )}
          </span>
          <span
            className={`scoreboard-head-clock tabular-nums${
              snapshot.isOvertime ? ' overtime' : ''
            }`}
          >
            {snapshot.isOvertime ? (
              'SON VURUŞ'
            ) : snapshot.remainingSeconds !== null ? (
              <>
                <span className="scoreboard-head-clock-label">Kalan:</span>{' '}
                <span className="scoreboard-head-clock-num">
                  {formatClock(snapshot.remainingSeconds)}
                </span>
              </>
            ) : (
              <>
                <span className="scoreboard-head-clock-label">Süre:</span>{' '}
                <span className="scoreboard-head-clock-num">
                  {formatClock(snapshot.elapsedSeconds)}
                </span>
              </>
            )}
          </span>
        </div>

        <div className="scoreboard-teams">
          <div className="scoreboard-team team-red">
            <div className="scoreboard-team-head">
              <span className="scoreboard-team-label kf-red">
                <span className="pixel-team-badge red" aria-hidden="true" />
                KIRMIZI TAKIM
              </span>
              <span className="scoreboard-team-score kf-red tabular-nums">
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

          <div className="scoreboard-team team-blue">
            <div className="scoreboard-team-head">
              <span className="scoreboard-team-label kf-blue">
                <span className="pixel-team-badge blue" aria-hidden="true" />
                MAVİ TAKIM
              </span>
              <span className="scoreboard-team-score kf-blue tabular-nums">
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
