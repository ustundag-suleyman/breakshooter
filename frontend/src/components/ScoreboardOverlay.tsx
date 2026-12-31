import {
  DEFAULT_MATCH_MODE,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONFIG,
  MATCH_MODE_LABELS,
  computeCtfMvpScore,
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

function sortTeamPlayers(
  players: PlayerNetState[],
  isCtf: boolean
): PlayerNetState[] {
  if (!isCtf) {
    return [...players].sort(
      (a, b) =>
        b.kills - a.kills ||
        (b.damageDealt ?? 0) - (a.damageDealt ?? 0) ||
        a.deaths - b.deaths
    );
  }
  return [...players].sort((a, b) => {
    const aScore = computeCtfMvpScore({
      flagCaptures: a.flagCaptures ?? 0,
      flagReturns: a.flagReturns ?? 0,
      kills: a.kills,
      deaths: a.deaths,
      damageDealt: a.damageDealt ?? 0,
    });
    const bScore = computeCtfMvpScore({
      flagCaptures: b.flagCaptures ?? 0,
      flagReturns: b.flagReturns ?? 0,
      kills: b.kills,
      deaths: b.deaths,
      damageDealt: b.damageDealt ?? 0,
    });
    return (
      bScore - aScore ||
      (b.flagCaptures ?? 0) - (a.flagCaptures ?? 0) ||
      (b.flagReturns ?? 0) - (a.flagReturns ?? 0) ||
      b.kills - a.kills ||
      (b.damageDealt ?? 0) - (a.damageDealt ?? 0) ||
      a.deaths - b.deaths
    );
  });
}

export function ScoreboardOverlay({
  visible,
  room,
  snapshot,
  localPlayerId,
}: ScoreboardOverlayProps) {
  if (!visible || !snapshot) return null;

  const matchMode = snapshot.matchMode ?? room.matchMode ?? DEFAULT_MATCH_MODE;
  const isCtf = matchMode === 'capture_the_flag';
  const effectiveGameMode = snapshot.gameMode ?? room.gameMode;
  const redPlayers = sortTeamPlayers(
    snapshot.players.filter((p) => p.team === 'red'),
    isCtf
  );
  const bluePlayers = sortTeamPlayers(
    snapshot.players.filter((p) => p.team === 'blue'),
    isCtf
  );
  const endCfg = MATCH_END_CONFIG[room.endCondition];

  const renderRows = (list: PlayerNetState[]) =>
    list.map((p) => {
      const isBot = Boolean(p.isBot);
      const isSelf = !isBot && p.id === localPlayerId;
      const captures = p.flagCaptures ?? 0;
      const returns = p.flagReturns ?? 0;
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
              {isCtf && p.carryingFlag && (
                <span
                  className={`scoreboard-carrier-flag is-${p.carryingFlag}`}
                  title="Bayrak taşıyor"
                  aria-label="Bayrak taşıyor"
                >
                  ⚑
                </span>
              )}
              {isBot && <BotBadge variant="compact" />}
              {isSelf && <span className="self-tag">(Sen)</span>}
              {!p.isAlive && !p.awaitingDeploy && (
                <span className="scoreboard-respawn-tag">(Doğuyor)</span>
              )}
            </span>
          </td>
          {isCtf && (
            <>
              <td
                className="num tabular-nums"
                style={captures > 0 ? { color: '#FDE68A', fontWeight: 700 } : undefined}
              >
                {captures}
              </td>
              <td
                className="num tabular-nums"
                style={returns > 0 ? { color: '#86EFAC', fontWeight: 700 } : undefined}
              >
                {returns}
              </td>
            </>
          )}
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
      <div className={`scoreboard-card${isCtf ? ' is-ctf' : ''}`}>
        <div className="scoreboard-head">
          <span className="scoreboard-head-title">
            <span>
              {room.name}
              {isCtf ? ` · ${MATCH_MODE_LABELS.capture_the_flag}` : ''} · {room.format} ·{' '}
              {endCfg.label}
            </span>
            {isCtf && (
              <span
                className="badge-mode-ctf is-compact"
                title={`Bayrak Taşıma · ${room.endCondition === 'flags_5' ? '20' : '15'} dk tavan · Altın Bayrak`}
              >
                ⚑ BAYRAK
              </span>
            )}
            {effectiveGameMode === 'shotgun_only' && (
              <span
                className="badge-variant-shotgun is-compact"
                title={GAME_MODE_DESCRIPTIONS.shotgun_only}
              >
                {GAME_MODE_LABELS.shotgun_only}
              </span>
            )}
            {effectiveGameMode === 'sniper_only' && (
              <span
                className="badge-variant-sniper is-compact"
                title={GAME_MODE_DESCRIPTIONS.sniper_only}
              >
                {GAME_MODE_LABELS.sniper_only}
              </span>
            )}
          </span>
          <span
            className={`scoreboard-head-clock tabular-nums${
              snapshot.isOvertime ? ' overtime' : ''
            }`}
          >
            {snapshot.isOvertime ? (
              isCtf ? (
                'ALTIN BAYRAK'
              ) : (
                'SON VURUŞ'
              )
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
                  {isCtf && (
                    <>
                      <th className="num">Bayrak</th>
                      <th className="num">İade</th>
                    </>
                  )}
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
                  {isCtf && (
                    <>
                      <th className="num">Bayrak</th>
                      <th className="num">İade</th>
                    </>
                  )}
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
      </div>
    </div>
  );
}
