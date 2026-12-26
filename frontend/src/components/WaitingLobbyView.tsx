import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  DEFAULT_OPERATOR_ID,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  OPERATORS,
  OPERATOR_LIST,
  VALIDATION,
  WEAPONS,
  type BotDifficulty,
  type GameMode,
  type LobbyRole,
  type MatchEndCondition,
  type MatchFormat,
  type OperatorId,
  type RoomPlayer,
  type RoomState,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { buildInviteUrl, copyToClipboard } from '../utils/format.ts';
import { BotBadge, BotDifficultyBadge } from './BotBadge.tsx';
import { BrandMark } from './BrandMark.tsx';
import { CarbonSceneBg } from './CarbonSceneBg.tsx';
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  CrownIcon,
  InfoIcon,
  LinkIcon,
  LockIcon,
  PlayIcon,
  SendIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons.tsx';
import { PixelOperatorAvatar } from './PixelOperatorAvatar.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

interface WaitingLobbyViewProps {
  room: RoomState;
  playerId: string;
  preferredWeapon: WeaponId;
  preferredOperator?: OperatorId;
  onWeaponChange: (weaponId: WeaponId) => void;
  onOperatorChange?: (operatorId: OperatorId) => void;
  onLeave: () => void;
}

const FORMAT_OPTIONS = MATCH_FORMATS.map((f) => ({ value: f, label: f }));
const GAME_MODE_OPTIONS = GAME_MODES.map((m) => ({
  value: m,
  label: GAME_MODE_LABELS[m],
  title: GAME_MODE_DESCRIPTIONS[m],
}));
const END_CONDITION_OPTIONS = MATCH_END_CONDITIONS.map((id) => ({
  value: id,
  label: MATCH_END_CONFIG[id].shortLabel,
  title: MATCH_END_CONFIG[id].label,
}));
const BOT_DIFFICULTY_OPTIONS = BOT_DIFFICULTIES.map((d) => ({
  value: d,
  label: BOT_DIFFICULTY_CONFIG[d].label,
}));

const OPERATOR_OPTIONS = OPERATOR_LIST.map((op) => ({
  value: op.id,
  label: op.name,
  title: `${op.badgeLabel} · ${op.shortDescription}`,
}));

export function WaitingLobbyView({
  room,
  playerId,
  preferredWeapon,
  preferredOperator = DEFAULT_OPERATOR_ID,
  onWeaponChange,
  onOperatorChange,
  onLeave,
}: WaitingLobbyViewProps) {
  const {
    setRole,
    selectLobbyWeapon,
    selectLobbyOperator,
    updateRoomSettings,
    addBot,
    removeBot,
    fillBots,
    clearBots,
    kickPlayer,
    sendChat,
    startMatch,
  } = useSocket();
  const { settings, toggleMute } = useSettings();
  const { pushToast } = useToast();

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [kickConfirmId, setKickConfirmId] = useState<string | null>(null);
  const [botActionBusy, setBotActionBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isHost = room.hostId === playerId;
  const teamCapacity = FORMAT_TEAM_CAPACITY[room.format];

  const myPlayer = useMemo(
    () => room.players.find((p) => p.id === playerId) ?? null,
    [room.players, playerId]
  );

  const redPlayers = useMemo(
    () => room.players.filter((p) => p.role === 'red'),
    [room.players]
  );
  const bluePlayers = useMemo(
    () => room.players.filter((p) => p.role === 'blue'),
    [room.players]
  );
  const spectators = useMemo(
    () => room.players.filter((p) => p.role === 'spectator'),
    [room.players]
  );
  const botCount = useMemo(
    () => room.players.filter((p) => p.isBot).length,
    [room.players]
  );

  const canStart = redPlayers.length >= 1 && bluePlayers.length >= 1;
  const activeWeapon: WeaponId = myPlayer?.weaponId ?? preferredWeapon;
  const activeOperator: OperatorId = myPlayer?.operatorId ?? preferredOperator;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [room.chat.length]);

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(room.code);
    if (ok) {
      setCopiedCode(true);
      pushToast(`Oda kodu (#${room.code}) kopyalandı.`, 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyInvite = async () => {
    const ok = await copyToClipboard(buildInviteUrl(room.code));
    if (ok) {
      setCopiedLink(true);
      pushToast('Davet linki panoya kopyalandı.', 'success');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } else {
      pushToast('Link kopyalanamadı. Adres çubuğundan paylaşabilirsin.', 'warning');
    }
  };

  const handleRoleChange = async (role: LobbyRole, targetPlayerId?: string) => {
    const res = await setRole(role, targetPlayerId);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleSelectWeapon = async (weaponId: WeaponId) => {
    onWeaponChange(weaponId);
    const res = await selectLobbyWeapon(weaponId);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleSelectOperator = async (operatorId: OperatorId) => {
    onOperatorChange?.(operatorId);
    const res = await selectLobbyOperator(operatorId);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleSettingUpdate = async (payload: {
    format?: MatchFormat;
    endCondition?: MatchEndCondition;
    gameMode?: GameMode;
    botDifficulty?: BotDifficulty;
  }) => {
    const res = await updateRoomSettings(payload);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleAddBot = async (team: TeamId) => {
    if (!isHost || botActionBusy) return;
    setBotActionBusy(true);
    const res = await addBot(team);
    setBotActionBusy(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleRemoveBot = async (botId: string) => {
    if (!isHost || botActionBusy) return;
    setBotActionBusy(true);
    const res = await removeBot(botId);
    setBotActionBusy(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleFillBots = async () => {
    if (!isHost || botActionBusy) return;
    setBotActionBusy(true);
    const res = await fillBots();
    setBotActionBusy(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleClearBots = async () => {
    if (!isHost || botActionBusy) return;
    setBotActionBusy(true);
    const res = await clearBots();
    setBotActionBusy(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleConfirmKick = async (targetPlayerId: string) => {
    setKickConfirmId(null);
    const res = await kickPlayer(targetPlayerId);
    if (!res.ok) {
      pushToast(res.error.message, 'danger');
    }
  };

  const handleStartMatch = async () => {
    if (!canStart || starting) return;
    setStarting(true);
    const res = await startMatch();
    setStarting(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    setChatText('');
    const res = await sendChat(trimmed);
    if (!res.ok) {
      setChatError(res.error.message);
      window.setTimeout(() => setChatError(null), 2500);
    } else {
      setChatError(null);
    }
  };

  const renderPlayerCard = (player: RoomPlayer) => {
    const isBot = Boolean(player.isBot);
    const isSelf = !isBot && player.id === playerId;
    const confirmingKick = !isBot && kickConfirmId === player.id;
    const opId: OperatorId = player.operatorId ?? DEFAULT_OPERATOR_ID;
    const opMeta = OPERATORS[opId];

    return (
      <div
        key={player.id}
        className={`player-row${isSelf ? ' is-self' : ''}${isBot ? ' is-bot' : ''}`}
      >
        <div className="player-row-top">
          <div className="player-ident">
            <span className="lobby-player-avatar">
              <PixelOperatorAvatar
                operatorId={opId}
                team={player.role === 'blue' ? 'blue' : 'red'}
                size={24}
              />
            </span>
            <span className="player-nick">{player.nickname}</span>
            {isBot && <BotBadge />}
            {isSelf && <span className="self-tag">(Sen)</span>}
            {player.isHost && !isBot && (
              <span className="host-badge" title="Oda Yöneticisi">
                <CrownIcon size={10} />
                Host
              </span>
            )}
          </div>
          {!isBot && player.ping > 0 && (
            <span className="player-ping-mini tabular-nums">{player.ping} ms</span>
          )}
        </div>

        {player.role !== 'spectator' && (
          <div className="player-weapon-sub">
            {WEAPONS[player.weaponId].name} · {opMeta.name}
          </div>
        )}

        {isHost && (
          <>
            {confirmingKick ? (
              <div className="kick-confirm-bar">
                <span>{player.nickname} çıkarılsın mı?</span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    className="mini-action-btn danger"
                    onClick={() => void handleConfirmKick(player.id)}
                  >
                    Çıkar
                  </button>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => setKickConfirmId(null)}
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            ) : (
              <div className="host-actions">
                {player.role === 'red' && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    disabled={bluePlayers.length >= teamCapacity}
                    onClick={() => void handleRoleChange('blue', player.id)}
                  >
                    Maviye Al
                  </button>
                )}
                {player.role === 'blue' && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    disabled={redPlayers.length >= teamCapacity}
                    onClick={() => void handleRoleChange('red', player.id)}
                  >
                    Kırmızıya Al
                  </button>
                )}
                {!isBot && player.role === 'spectator' && (
                  <>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={redPlayers.length >= teamCapacity}
                      onClick={() => void handleRoleChange('red', player.id)}
                    >
                      → Kırmızı
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={bluePlayers.length >= teamCapacity}
                      onClick={() => void handleRoleChange('blue', player.id)}
                    >
                      → Mavi
                    </button>
                  </>
                )}
                {!isBot && player.role !== 'spectator' && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => void handleRoleChange('spectator', player.id)}
                  >
                    İzle
                  </button>
                )}
                {isBot ? (
                  <button
                    type="button"
                    className="mini-action-btn danger"
                    disabled={botActionBusy}
                    onClick={() => void handleRemoveBot(player.id)}
                    aria-label={`${player.nickname} botunu kaldır`}
                    title="Botu kaldır"
                  >
                    ✕
                  </button>
                ) : (
                  !isSelf && (
                    <button
                      type="button"
                      className="mini-action-btn danger"
                      onClick={() => setKickConfirmId(player.id)}
                      aria-label={`${player.nickname} oyuncusunu odadan çıkar`}
                      title="Odadan çıkar"
                    >
                      ✕
                    </button>
                  )
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const emptyRed = Math.max(0, teamCapacity - redPlayers.length);
  const emptyBlue = Math.max(0, teamCapacity - bluePlayers.length);
  const totalEmptyTeamSlots = emptyRed + emptyBlue;
  const endCfg = MATCH_END_CONFIG[room.endCondition];

  return (
    <div className="app-shell carbon-shell carbon-shell--lobby">
      <CarbonSceneBg />
      <header className="lobby-header">
        <div className="lobby-header-left">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLeave}>
            <ArrowLeftIcon size={15} />
            Çık
          </button>

          <BrandMark compact />

          <span className="header-vdivider" aria-hidden="true" />

          <h1 className="lobby-room-title">
            <span>{room.name}</span>
            {room.hasPassword && (
              <span title="Şifreli oda" style={{ color: 'var(--status-warning)', display: 'inline-flex' }}>
                <LockIcon size={15} />
              </span>
            )}
          </h1>

          <span className="badge badge-format">{room.format}</span>
          <span className="badge badge-muted">{endCfg.label}</span>
          {room.gameMode === 'shotgun_only' && (
            <span
              className="badge-destructive-mode"
              title="Yıkıcı Mod · Sadece Pompalı"
            >
              Yıkıcı Mod
            </span>
          )}
          {botCount > 0 && (
            <BotDifficultyBadge difficulty={room.botDifficulty} prefix="Bot: " />
          )}
        </div>

        <div className="lobby-header-right">
          <button
            type="button"
            className="code-chip"
            onClick={() => void handleCopyCode()}
            title="Oda kodunu kopyala"
          >
            <span>#{room.code}</span>
            {copiedCode ? (
              <CheckIcon size={13} style={{ color: 'var(--status-success)' }} />
            ) : (
              <CopyIcon size={13} style={{ color: 'var(--text-secondary)' }} />
            )}
          </button>

          <button
            type="button"
            className={`btn btn-sm ${copiedLink ? 'btn-success' : 'btn-secondary'}`}
            onClick={() => void handleCopyInvite()}
          >
            {copiedLink ? <CheckIcon size={14} /> : <LinkIcon size={14} />}
            {copiedLink ? 'Kopyalandı ✓' : 'Davet Linkini Kopyala'}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={settings.muted ? 'Sesi aç' : 'Sesi kapat'}
            title={settings.muted ? 'Sesi aç' : 'Sesi kapat'}
          >
            {settings.muted ? <VolumeOffIcon /> : <VolumeOnIcon />}
          </button>
        </div>
      </header>

      <main className="lobby-content">
        <div className="lobby-main-col">
          {/* v1.0.0: Bot Bilgilendirme & Host Toplu Yönetim Şeridi */}
          <div className="lobby-bot-toolbar" role="region" aria-label="Bot yönetimi ve bilgi">
            <div className="lobby-bot-toolbar-info">
              <InfoIcon size={14} className="lobby-bot-toolbar-icon" />
              <span>
                Gerçek bir oyuncu katıldığında bir bot otomatik çıkarılıp yerini bırakır.
              </span>
            </div>
            {isHost && (
              <div className="lobby-bot-toolbar-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={botActionBusy || totalEmptyTeamSlots === 0}
                  onClick={() => void handleFillBots()}
                >
                  Boşları Doldur
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-bot-clear"
                  disabled={botActionBusy || botCount === 0}
                  onClick={() => void handleClearBots()}
                >
                  Botları Temizle
                </button>
              </div>
            )}
          </div>

          <section className="teams-grid" aria-label="Takımlar ve izleyiciler">
            {/* Kırmızı Takım */}
            <div className="team-col team-red">
              <div className="team-col-bar red" />
              <div className="team-col-head">
                <h2 className="team-col-title red">
                  <span className="team-dot red" />
                  KIRMIZI TAKIM
                </h2>
                <span className="badge badge-muted tabular-nums">
                  {redPlayers.length}/{teamCapacity}
                </span>
              </div>

              <div className="team-col-body">
                {redPlayers.map(renderPlayerCard)}
                {Array.from({ length: emptyRed }).map((_, i) => (
                  <div key={`empty-red-${i}`} className="empty-slot">
                    Boş Slot
                  </div>
                ))}
              </div>

              <div className="team-col-foot">
                <button
                  type="button"
                  className="btn btn-team-red btn-sm btn-full"
                  disabled={myPlayer?.role === 'red' || redPlayers.length >= teamCapacity}
                  onClick={() => void handleRoleChange('red')}
                >
                  {myPlayer?.role === 'red'
                    ? 'Bu Takımdasın'
                    : redPlayers.length >= teamCapacity
                      ? 'Takım Dolu'
                      : myPlayer?.role === 'blue'
                        ? 'Takım Değiştir'
                        : 'Kırmızıya Katıl'}
                </button>
                {isHost && (
                  <button
                    type="button"
                    className="btn btn-bot-add btn-sm btn-full"
                    disabled={botActionBusy || redPlayers.length >= teamCapacity}
                    onClick={() => void handleAddBot('red')}
                  >
                    + Bot Ekle
                  </button>
                )}
              </div>
            </div>

            {/* İzleyici */}
            <div className="team-col team-spectator">
              <div className="team-col-bar spectator" />
              <div className="team-col-head">
                <h2 className="team-col-title spectator">
                  <span className="team-dot spectator" />
                  İZLEYİCİ
                </h2>
                <span className="badge badge-muted tabular-nums">{spectators.length}</span>
              </div>

              <div className="team-col-body">
                {spectators.length === 0 ? (
                  <div className="empty-slot">İzleyici yok</div>
                ) : (
                  spectators.map(renderPlayerCard)
                )}
              </div>

              <div className="team-col-foot">
                <button
                  type="button"
                  className="btn btn-spectator btn-sm btn-full"
                  disabled={myPlayer?.role === 'spectator'}
                  onClick={() => void handleRoleChange('spectator')}
                >
                  {myPlayer?.role === 'spectator' ? 'İzleyicisin' : 'İzleyici Ol'}
                </button>
              </div>
            </div>

            {/* Mavi Takım */}
            <div className="team-col team-blue">
              <div className="team-col-bar blue" />
              <div className="team-col-head">
                <h2 className="team-col-title blue">
                  <span className="team-dot blue" />
                  MAVİ TAKIM
                </h2>
                <span className="badge badge-muted tabular-nums">
                  {bluePlayers.length}/{teamCapacity}
                </span>
              </div>

              <div className="team-col-body">
                {bluePlayers.map(renderPlayerCard)}
                {Array.from({ length: emptyBlue }).map((_, i) => (
                  <div key={`empty-blue-${i}`} className="empty-slot">
                    Boş Slot
                  </div>
                ))}
              </div>

              <div className="team-col-foot">
                <button
                  type="button"
                  className="btn btn-team-blue btn-sm btn-full"
                  disabled={myPlayer?.role === 'blue' || bluePlayers.length >= teamCapacity}
                  onClick={() => void handleRoleChange('blue')}
                >
                  {myPlayer?.role === 'blue'
                    ? 'Bu Takımdasın'
                    : bluePlayers.length >= teamCapacity
                      ? 'Takım Dolu'
                      : myPlayer?.role === 'red'
                        ? 'Takım Değiştir'
                        : 'Maviye Katıl'}
                </button>
                {isHost && (
                  <button
                    type="button"
                    className="btn btn-bot-add btn-sm btn-full"
                    disabled={botActionBusy || bluePlayers.length >= teamCapacity}
                    onClick={() => void handleAddBot('blue')}
                  >
                    + Bot Ekle
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Başlangıç Silahı & Operatör Seçimi */}
          <section className="panel weapon-strip-panel" aria-label="Başlangıç silahı ve operatör seçimi">
            <div className="weapon-strip-head">
              <div className="weapon-strip-title-group">
                <span className="section-eyebrow">Başlangıç Silahın</span>
                <span className="field-hint">
                  Maç içinde yalnızca ölüm ekranında değiştirilebilir
                </span>
              </div>
              <div className="lobby-operator-picker">
                <span className="lobby-setting-label">Operatör</span>
                <SegmentedControl
                  ariaLabel="Operatör seçimi"
                  compact
                  options={OPERATOR_OPTIONS}
                  value={activeOperator}
                  onChange={(op) => void handleSelectOperator(op)}
                />
              </div>
            </div>
            <WeaponCardGrid
              selectedWeaponId={activeWeapon}
              gameMode={room.gameMode}
              onSelect={(w) => void handleSelectWeapon(w)}
            />
          </section>
        </div>

        {/* Lobi Sohbeti */}
        <aside className="lobby-chat" aria-label="Lobi sohbeti">
          <div className="panel-header" style={{ padding: '12px 15px' }}>
            <h2 className="panel-title" style={{ fontSize: 14 }}>
              Sohbet
            </h2>
          </div>

          <div className="chat-messages">
            {room.chat.length === 0 ? (
              <div className="chat-msg chat-msg-system">
                Lobiye hoş geldin. Takımını ve silahını seçip maça hazırlan.
              </div>
            ) : (
              room.chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-msg${msg.isSystem ? ' chat-msg-system' : ''}`}
                >
                  {msg.isSystem ? (
                    <span>{msg.message}</span>
                  ) : (
                    <>
                      <span className={`chat-msg-sender role-${msg.senderRole}`}>
                        {msg.senderName}:
                      </span>
                      <span>{msg.message}</span>
                    </>
                  )}
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <form className="chat-input-area" onSubmit={handleSendChat}>
            {chatError && (
              <div className="field-error" role="alert" style={{ fontSize: 12 }}>
                <AlertIcon size={13} />
                <span>{chatError}</span>
              </div>
            )}
            <div className="chat-input-row">
              <input
                type="text"
                className="input"
                placeholder="Mesaj yaz..."
                maxLength={VALIDATION.chatMaxLength}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                aria-label="Lobi sohbet mesajı"
              />
              <button
                type="submit"
                className="icon-btn"
                style={{ width: 38, height: 38 }}
                disabled={!chatText.trim()}
                aria-label="Mesaj gönder"
              >
                <SendIcon />
              </button>
            </div>
          </form>
        </aside>
      </main>

      <footer className="lobby-footer">
        <div className="lobby-settings-group">
          {isHost ? (
            <>
              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Format</span>
                <SegmentedControl
                  ariaLabel="Maç Formatı"
                  compact
                  options={FORMAT_OPTIONS}
                  value={room.format}
                  onChange={(format) => void handleSettingUpdate({ format })}
                />
              </div>

              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Oyun Modu</span>
                <SegmentedControl
                  ariaLabel="Oyun Modu"
                  compact
                  options={GAME_MODE_OPTIONS}
                  value={room.gameMode}
                  onChange={(gameMode) => void handleSettingUpdate({ gameMode })}
                />
              </div>

              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Bitiş</span>
                <SegmentedControl
                  ariaLabel="Maç Bitiş Koşulu"
                  compact
                  options={END_CONDITION_OPTIONS}
                  value={room.endCondition}
                  onChange={(endCondition) => void handleSettingUpdate({ endCondition })}
                />
              </div>

              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Bot Zorluğu</span>
                <SegmentedControl
                  ariaLabel="Bot Zorluğu"
                  compact
                  options={BOT_DIFFICULTY_OPTIONS}
                  value={room.botDifficulty}
                  onChange={(botDifficulty) => void handleSettingUpdate({ botDifficulty })}
                />
              </div>
            </>
          ) : (
            <>
              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Format</span>
                <span className="badge badge-format">{room.format}</span>
              </div>
              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Oyun Modu</span>
                {room.gameMode === 'shotgun_only' ? (
                  <span
                    className="badge-destructive-mode"
                    title="Yıkıcı Mod · Sadece Pompalı"
                  >
                    Yıkıcı Mod
                  </span>
                ) : (
                  <span className="badge badge-muted">Standart</span>
                )}
              </div>
              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Bitiş Koşulu</span>
                <span className="badge badge-muted">{endCfg.label}</span>
              </div>
              <div className="lobby-setting-item">
                <span className="lobby-setting-label">Bot Zorluğu</span>
                <BotDifficultyBadge difficulty={room.botDifficulty} />
              </div>
            </>
          )}
        </div>

        <div className="lobby-start-wrap">
          {!canStart && (
            <span className="lobby-start-hint">
              Başlamak için her iki takımda en az 1 oyuncu gerekir.
            </span>
          )}
          {isHost ? (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={!canStart || starting}
              onClick={() => void handleStartMatch()}
            >
              {starting ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <PlayIcon size={15} />
              )}
              Maçı Başlat
            </button>
          ) : (
            <span className="badge badge-muted" style={{ height: 36, padding: '0 14px' }}>
              Host maçı başlattığında oyun açılacak
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
