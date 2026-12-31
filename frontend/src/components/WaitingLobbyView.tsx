import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  CTF_END_CONDITIONS,
  DEFAULT_MATCH_MODE,
  DEFAULT_OPERATOR_ID,
  FORMAT_TEAM_CAPACITY,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONDITIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  MATCH_MODE_LABELS,
  MATCH_MODE_SHORT_LABELS,
  OPERATORS,
  OPERATOR_LIST,
  VALIDATION,
  WEAPONS,
  getDefaultEndConditionForMode,
  getLockedWeaponForGameMode,
  isMapSupportedMatchFormat,
  isModeSupportedEndCondition,
  isRestrictedGameMode,
  type BotDifficulty,
  type GameMode,
  type LobbyRole,
  type MapId,
  type MatchEndCondition,
  type MatchFormat,
  type MatchMode,
  type OperatorId,
  type RoomPlayer,
  type RoomState,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { GAME_MODE_CHOICES } from '../data/gameModes.ts';
import {
  MAP_CATALOG,
  MAP_CHOICES,
  getMapCatalogItem,
  getMapLobbyFormatHint,
  getUnsupportedFormatTitle,
} from '../data/maps.ts';
import { buildInviteUrl, copyToClipboard } from '../utils/format.ts';
import { BotBadge, BotDifficultyBadge } from './BotBadge.tsx';
import { BrandMark } from './BrandMark.tsx';
import { CarbonSceneBg } from './CarbonSceneBg.tsx';
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  CrownIcon,
  InfoIcon,
  LinkIcon,
  LockIcon,
  MessageSquareIcon,
  MusicIcon,
  MusicOffIcon,
  SendIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons.tsx';
import { PixelOperatorAvatar } from './PixelOperatorAvatar.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';
import { WeaponPixelSprite } from './WeaponPixelSprite.tsx';

interface WaitingLobbyViewProps {
  room: RoomState;
  playerId: string;
  preferredWeapon: WeaponId;
  preferredOperator?: OperatorId;
  onWeaponChange: (weaponId: WeaponId) => void;
  onOperatorChange?: (operatorId: OperatorId) => void;
  onLeave: () => void;
}

const UPCOMING_MAP_CHOICES = MAP_CHOICES.filter((item) => !item.available);

const TDM_END_CONDITIONS = MATCH_END_CONDITIONS.filter(
  (id) => MATCH_END_CONFIG[id].mode !== 'flags'
);

const LOBBY_VARIANT_SHORT_LABELS: Readonly<Record<GameMode, string>> = {
  standard: 'STANDART',
  shotgun_only: 'POMPALI',
  sniper_only: 'SNİPER',
};

function HeroChevrons({ flipped = false }: { flipped?: boolean }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 18 18"
      fill="none"
      className="btn-quick-match-chevrons"
      style={flipped ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <path
        d="M4 4.5L8.5 9L4 13.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <path
        d="M9.5 4.5L14 9L9.5 13.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
    </svg>
  );
}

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
    connectionStatus,
    pingMs,
    reconnectNow,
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
  const { settings, toggleMute, toggleMenuMusic } = useSettings();
  const { pushToast } = useToast();

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [kickConfirmId, setKickConfirmId] = useState<string | null>(null);
  const [botActionBusy, setBotActionBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatText, setChatText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatToggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const seenChatIdsRef = useRef<Set<string>>(new Set(room.chat.map((m) => m.id)));
  const wasChatOpenRef = useRef(false);

  const isHost = room.hostId === playerId;
  const teamCapacity = FORMAT_TEAM_CAPACITY[room.format];
  const isDenseTeamLayout = teamCapacity >= 4;
  const activeMap = getMapCatalogItem(room.mapId);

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
  const botCount = useMemo(
    () => room.players.filter((p) => p.isBot).length,
    [room.players]
  );

  const canStart = redPlayers.length >= 1 && bluePlayers.length >= 1;
  const activeWeapon: WeaponId = myPlayer?.weaponId ?? preferredWeapon;
  const activeOperator: OperatorId = myPlayer?.operatorId ?? preferredOperator;
  const myTeam: TeamId = myPlayer?.role === 'blue' ? 'blue' : 'red';

  // Yeni gelen sohbet mesajlarını çekmece kapalıyken okunmamış sayaç olarak say
  useEffect(() => {
    let newlyArrived = 0;
    for (const msg of room.chat) {
      if (!seenChatIdsRef.current.has(msg.id)) {
        seenChatIdsRef.current.add(msg.id);
        if (!chatOpen && msg.senderId !== playerId) {
          newlyArrived += 1;
        }
      }
    }
    if (newlyArrived > 0) {
      setUnreadCount((prev) => prev + newlyArrived);
    }
  }, [room.chat, chatOpen, playerId]);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      requestAnimationFrame(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
        chatInputRef.current?.focus();
      });
    } else if (wasChatOpenRef.current) {
      chatToggleBtnRef.current?.focus();
    }
    wasChatOpenRef.current = chatOpen;
  }, [chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [room.chat.length, chatOpen]);

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setChatOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen]);

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(room.code);
    if (ok) {
      setCopiedCode(true);
      pushToast(`Lobi kodu (#${room.code}) kopyalandı.`, 'success');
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

  const activeMatchMode: MatchMode = room.matchMode ?? DEFAULT_MATCH_MODE;
  const isCtfMode = activeMatchMode === 'capture_the_flag';

  const handleSettingUpdate = async (payload: {
    mapId?: MapId;
    matchMode?: MatchMode;
    format?: MatchFormat;
    endCondition?: MatchEndCondition;
    gameMode?: GameMode;
    botDifficulty?: BotDifficulty;
  }) => {
    const targetMapId = payload.mapId ?? activeMap.id;
    const targetMatchMode = payload.matchMode ?? activeMatchMode;
    const targetFormat = payload.format ?? room.format;
    if (
      payload.format !== undefined &&
      !isMapSupportedMatchFormat(targetMapId, payload.format)
    ) {
      return;
    }
    if (
      payload.endCondition !== undefined &&
      !isModeSupportedEndCondition(targetMatchMode, targetFormat, payload.endCondition)
    ) {
      return;
    }

    const nextPayload = { ...payload };
    if (
      (payload.format !== undefined || payload.matchMode !== undefined) &&
      nextPayload.endCondition === undefined &&
      !isModeSupportedEndCondition(targetMatchMode, targetFormat, room.endCondition)
    ) {
      nextPayload.endCondition = getDefaultEndConditionForMode(
        targetMatchMode,
        targetFormat
      );
    }

    const res = await updateRoomSettings(nextPayload);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  };

  const handleSelectMap = async (nextMapId: MapId) => {
    if (!isHost || nextMapId === activeMap.id) return;
    const nextMap = getMapCatalogItem(nextMapId);
    const payload: {
      mapId: MapId;
      format?: MatchFormat;
      endCondition?: MatchEndCondition;
    } = { mapId: nextMap.id };

    const nextFormat = isMapSupportedMatchFormat(nextMap.id, room.format)
      ? room.format
      : nextMap.defaultFormat;
    if (nextFormat !== room.format) {
      payload.format = nextFormat;
    }

    if (!isModeSupportedEndCondition(activeMatchMode, nextFormat, room.endCondition)) {
      payload.endCondition = getDefaultEndConditionForMode(activeMatchMode, nextFormat);
    } else if (!isCtfMode && room.endCondition === activeMap.defaultEndCondition) {
      payload.endCondition = nextMap.defaultEndCondition;
    }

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
    const lockedWeapon = getLockedWeaponForGameMode(room.gameMode);
    const effectiveWeaponId: WeaponId = lockedWeapon ?? player.weaponId;
    const weaponMeta = WEAPONS[effectiveWeaponId];

    return (
      <div
        key={player.id}
        className={`player-row lobby-player-row${isSelf ? ' is-self' : ''}${
          isBot ? ' is-bot' : ''
        }`}
      >
        <div className="lobby-player-card-grid">
          <div className="lobby-player-info">
            <div className="player-row-top">
              <div className="player-ident">
                <span className="lobby-player-avatar">
                  <PixelOperatorAvatar
                    operatorId={opId}
                    team={player.role}
                    size={24}
                  />
                </span>
                <span className="player-nick">{player.nickname}</span>
                {isBot && <BotBadge variant="compact" />}
                {isSelf && <span className="self-tag">(Sen)</span>}
                {player.isHost && !isBot && (
                  <span className="host-badge" title="Lobi Yöneticisi">
                    <CrownIcon size={10} />
                    Host
                  </span>
                )}
              </div>
              {!isBot && player.ping > 0 && (
                <span className="player-ping-mini tabular-nums">{player.ping} ms</span>
              )}
            </div>

            <div className="player-weapon-sub">
              <span className="lobby-player-weapon-name">{weaponMeta.name}</span>
              {' · '}
              <span>{opMeta.name}</span>
            </div>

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
                    {player.role === 'red' ? (
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={bluePlayers.length >= teamCapacity}
                        onClick={() => void handleRoleChange('blue', player.id)}
                      >
                        Maviye Al
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="mini-action-btn"
                        disabled={redPlayers.length >= teamCapacity}
                        onClick={() => void handleRoleChange('red', player.id)}
                      >
                        Kırmızıya Al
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
                          aria-label={`${player.nickname} oyuncusunu lobiden çıkar`}
                          title="Lobiden çıkar"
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

          <div
            className="lobby-player-weapon-preview"
            title={`${weaponMeta.typeLabel} — ${weaponMeta.name}`}
            aria-label={`Seçili silah: ${weaponMeta.name}`}
          >
            <WeaponPixelSprite
              weaponId={effectiveWeaponId}
              width={isDenseTeamLayout ? 76 : 88}
              height={isDenseTeamLayout ? 28 : 33}
              className="lobby-player-weapon-svg"
            />
          </div>
        </div>
      </div>
    );
  };

  const emptyRed = Math.max(0, teamCapacity - redPlayers.length);
  const emptyBlue = Math.max(0, teamCapacity - bluePlayers.length);
  const totalEmptyTeamSlots = emptyRed + emptyBlue;
  const endCfg = MATCH_END_CONFIG[room.endCondition];
  const unsupportedFormatTitle = getUnsupportedFormatTitle(activeMap.id);

  return (
    <div className="app-shell carbon-shell carbon-shell--lobby">
      <CarbonSceneBg variant="lobby" mapId={activeMap.id} />

      {/* Tam Genişlik Üst Çubuk (Anasayfa .home-topbar ile birebir görsel dil) */}
      <header className="lobby-topbar">
        <div className="lobby-topbar-left">
          <button type="button" className="home-nav-pill" onClick={onLeave}>
            <ArrowLeftIcon size={14} />
            <span>ÇIK</span>
          </button>

          <BrandMark variant="tactical" />

          <span className="header-vdivider" aria-hidden="true" />

          <h1 className="lobby-room-title">
            <span>{room.name}</span>
            {room.hasPassword && (
              <span
                title="Şifreli lobi"
                style={{ color: 'var(--status-warning)', display: 'inline-flex' }}
              >
                <LockIcon size={14} />
              </span>
            )}
          </h1>

          <div className="lobby-room-badges">
            <span
              className={`open-room-map-badge${
                activeMap.id === 'snow_base'
                  ? ' is-snow'
                  : activeMap.id === 'desert'
                    ? ' is-desert'
                    : activeMap.id === 'abandoned_port'
                      ? ' is-port'
                      : ' is-avm'
              }`}
              title={activeMap.badgeTitle}
            >
              {activeMap.name}
            </span>
            {isCtfMode && (
              <span
                className="badge-mode-ctf is-compact"
                title={`Bayrak Taşıma · ${room.endCondition === 'flags_5' ? '20' : '15'} dk tavan · Eşitlikte Altın Bayrak`}
              >
                ⚑ {MATCH_MODE_SHORT_LABELS.capture_the_flag}
              </span>
            )}
            <span className="open-room-chip">{room.format}</span>
            <span className="open-room-chip">{endCfg.label}</span>
            {room.gameMode === 'shotgun_only' && (
              <span
                className="badge-variant-shotgun is-compact"
                title={GAME_MODE_DESCRIPTIONS.shotgun_only}
              >
                {GAME_MODE_LABELS.shotgun_only}
              </span>
            )}
            {room.gameMode === 'sniper_only' && (
              <span
                className="badge-variant-sniper is-compact"
                title={GAME_MODE_DESCRIPTIONS.sniper_only}
              >
                {GAME_MODE_LABELS.sniper_only}
              </span>
            )}
            {botCount > 0 && (
              <BotDifficultyBadge difficulty={room.botDifficulty} prefix="Bot: " />
            )}
          </div>
        </div>

        <div className="lobby-topbar-right">
          {connectionStatus === 'connected' ? (
            <span
              className="home-status-pill is-connected tabular-nums"
              title="Sunucu bağlantısı aktif"
            >
              <span className="status-dot" aria-hidden="true" />
              <span>BAĞLI{pingMs !== null ? ` · ${pingMs}ms` : ''}</span>
            </span>
          ) : connectionStatus === 'connecting' ? (
            <span className="home-status-pill is-connecting">
              <span className="status-dot" aria-hidden="true" />
              <span>BAĞLANIYOR...</span>
            </span>
          ) : (
            <button
              type="button"
              className="home-status-pill is-disconnected"
              onClick={reconnectNow}
              title="Sunucuya yeniden bağlan"
            >
              <span className="status-dot" aria-hidden="true" />
              <span>ÇEVRİMDIŞI</span>
            </button>
          )}

          <button
            type="button"
            className="home-nav-pill lobby-code-pill tabular-nums"
            onClick={() => void handleCopyCode()}
            title="Lobi kodunu kopyala"
          >
            <span>#{room.code}</span>
            {copiedCode ? (
              <CheckIcon size={13} style={{ color: 'var(--status-success)' }} />
            ) : (
              <CopyIcon size={13} />
            )}
          </button>

          <button
            type="button"
            className={`home-nav-pill${copiedLink ? ' is-copied' : ''}`}
            onClick={() => void handleCopyInvite()}
          >
            {copiedLink ? <CheckIcon size={13} /> : <LinkIcon size={13} />}
            <span>{copiedLink ? 'KOPYALANDI' : 'DAVET LİNKİ'}</span>
          </button>

          <button
            ref={chatToggleBtnRef}
            type="button"
            className={`home-nav-pill lobby-chat-toggle-btn${chatOpen ? ' is-active' : ''}`}
            aria-expanded={chatOpen}
            aria-controls="lobby-chat-drawer"
            onClick={() => setChatOpen((prev) => !prev)}
          >
            <MessageSquareIcon size={14} />
            <span>SOHBET</span>
            {!chatOpen && unreadCount > 0 && (
              <span
                className="lobby-chat-unread-badge tabular-nums"
                aria-label={`${unreadCount} okunmamış mesaj`}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`home-music-btn${
              !settings.menuMusicEnabled
                ? ' is-off'
                : settings.muted || settings.volume === 0
                  ? ' is-muted'
                  : ''
            }`}
            onClick={toggleMenuMusic}
            aria-pressed={settings.menuMusicEnabled}
            aria-label={
              settings.menuMusicEnabled
                ? 'Ana sayfa müziğini kapat'
                : 'Ana sayfa müziğini aç'
            }
            title={
              !settings.menuMusicEnabled
                ? 'Ana sayfa müziğini aç'
                : settings.muted || settings.volume === 0
                  ? 'Ana sayfa müziği açık (genel ses kapalı) — Makai Symphony - Dragon Castle'
                  : 'Ana sayfa müziğini kapat — Makai Symphony - Dragon Castle'
            }
          >
            {settings.menuMusicEnabled ? (
              <MusicIcon size={16} />
            ) : (
              <MusicOffIcon size={16} />
            )}
          </button>

          <button
            type="button"
            className={`home-mute-btn${settings.muted ? ' is-muted' : ''}`}
            onClick={toggleMute}
            aria-pressed={settings.muted}
            aria-label={settings.muted ? 'Sesi aç' : 'Sesi kapat'}
            title={settings.muted ? 'Sesi aç (M)' : 'Sesi kapat (M)'}
          >
            {settings.muted ? <VolumeOffIcon size={16} /> : <VolumeOnIcon size={16} />}
          </button>
        </div>
      </header>

      {/* Soldan Sağa 4 Sütunlu Tam Ekran Taktik Lobi Sahnesi */}
      <main className="lobby-stage">
        {/* 1. Sütun (Sol): Dikey Silah Seçimi + Kompakt Operatör Seçimi */}
        <section
          className="tactical-card lobby-col-loadout"
          aria-label="Başlangıç silahı ve operatör seçimi"
        >
          <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--tr" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--bl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

          <div className="lobby-col-head">
            <h2 className="tactical-card-eyebrow">BAŞLANGIÇ SİLAHIN</h2>
            <span className="lobby-col-sub">
              Maç içinde yalnızca ölüm ekranında değiştirilebilir
            </span>
          </div>

          <div className="lobby-weapons-scroll">
            <WeaponCardGrid
              layout="vertical"
              selectedWeaponId={activeWeapon}
              gameMode={room.gameMode}
              onSelect={(w) => void handleSelectWeapon(w)}
            />
          </div>

          <div className="lobby-operator-section">
            <div className="tactical-card-head">
              <span className="tactical-card-eyebrow">OPERATÖR</span>
              <span className="lobby-operator-selected-name">
                {OPERATORS[activeOperator].name}
              </span>
            </div>
            <div
              className="tactical-choice-grid tactical-choice-grid--2 lobby-operator-grid"
              role="radiogroup"
              aria-label="Operatör seçimi"
            >
              {OPERATOR_LIST.map((op) => {
                const selected = activeOperator === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={`${op.badgeLabel} · ${op.shortDescription}`}
                    className={`tactical-choice-btn lobby-operator-btn${
                      selected ? ' is-active' : ''
                    }`}
                    onClick={() => void handleSelectOperator(op.id)}
                  >
                    <span className="lobby-operator-btn-avatar">
                      <PixelOperatorAvatar operatorId={op.id} team={myTeam} size={24} />
                    </span>
                    <span className="lobby-operator-btn-name">{op.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Sütun: KIRMIZI TAKIM */}
        <section
          className={`tactical-card lobby-col-team team-red${isDenseTeamLayout ? ' is-dense' : ''}`}
          aria-label="Kırmızı takım"
        >
          <div className="team-col-bar red" />
          <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--tr" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--bl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

          <div className="team-col-head">
            <h2 className="team-col-title red">
              <span className="team-dot red" />
              KIRMIZI TAKIM
            </h2>
            <span className="open-rooms-count tabular-nums">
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
        </section>

        {/* 3. Sütun: MAVİ TAKIM */}
        <section
          className={`tactical-card lobby-col-team team-blue${isDenseTeamLayout ? ' is-dense' : ''}`}
          aria-label="Mavi takım"
        >
          <div className="team-col-bar blue" />
          <span
            className="tactical-corner tactical-corner--tl tactical-corner--blue"
            aria-hidden="true"
          />
          <span
            className="tactical-corner tactical-corner--tr tactical-corner--blue"
            aria-hidden="true"
          />
          <span
            className="tactical-corner tactical-corner--bl tactical-corner--blue"
            aria-hidden="true"
          />
          <span
            className="tactical-corner tactical-corner--br tactical-corner--blue"
            aria-hidden="true"
          />

          <div className="team-col-head">
            <h2 className="team-col-title blue">
              <span className="team-dot blue" />
              MAVİ TAKIM
            </h2>
            <span className="open-rooms-count tabular-nums">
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
        </section>

        {/* 4. Sütun (Sağ): Oyun Formatları, Bot Yönetimi ve Neon MAÇI BAŞLAT */}
        <section
          className="tactical-card lobby-col-controls"
          aria-label="Maç ayarları ve başlatma"
        >
          <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--tr" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--bl" aria-hidden="true" />
          <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

          <div className="tactical-card-head">
            <h2 className="tactical-card-eyebrow">MAÇ AYARLARI</h2>
            {!isHost && <span className="open-room-chip">SALT OKUNUR</span>}
          </div>

          {isHost ? (
            <div className="lobby-controls-stack">
              <div className="lobby-control-group">
                <span className="tactical-field-label">OYUN HARİTALARI</span>
                <div
                  className="lobby-map-list"
                  role="radiogroup"
                  aria-label="Oyun Haritaları"
                >
                  {MAP_CATALOG.map((map) => {
                    const selected = map.id === activeMap.id;
                    return (
                      <button
                        key={map.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        title={`${map.name} · ${map.playerSummary}`}
                        className={`lobby-map-card${selected ? ' is-selected' : ''}`}
                        onClick={() => void handleSelectMap(map.id)}
                      >
                        <div className="lobby-map-thumb">
                          <img
                            src={map.coverImage}
                            alt={map.coverAlt}
                            className="lobby-map-img"
                          />
                          <div className="lobby-map-scrim" aria-hidden="true" />
                        </div>
                        <div className="lobby-map-info">
                          <div className="lobby-map-top">
                            <span className="lobby-map-name">{map.name}</span>
                            {selected && (
                              <span className="lobby-map-selected-badge">SEÇİLİ</span>
                            )}
                          </div>
                          <div className="lobby-map-formats">
                            {map.formats.map((fmt) => (
                              <span key={fmt} className="lobby-map-format-chip">
                                {fmt}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {UPCOMING_MAP_CHOICES.length > 0 && (
                    <div
                      className={`lobby-map-upcoming-grid${
                        UPCOMING_MAP_CHOICES.length === 1 ? ' is-single' : ''
                      }`}
                    >
                      {UPCOMING_MAP_CHOICES.map((map) => (
                        <button
                          key={map.id}
                          type="button"
                          role="radio"
                          aria-checked={false}
                          aria-disabled={true}
                          disabled
                          title={`${map.name} · ${map.badge ?? 'Çok yakında'} — ${map.description}`}
                          className="lobby-map-card is-map-locked"
                        >
                          <span className="lobby-map-locked-name">{map.name}</span>
                          {map.badge && (
                            <span className="lobby-soon-badge">{map.badge}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="lobby-control-group">
                <span className="tactical-field-label">OYUN MODLARI</span>
                <div
                  className="lobby-playable-mode-list"
                  role="radiogroup"
                  aria-label="Oyun Modları"
                >
                  {GAME_MODE_CHOICES.map((mode) => {
                    const selected =
                      mode.available && mode.id === activeMatchMode;
                    const isDisabled = !mode.available;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-disabled={isDisabled || undefined}
                        disabled={isDisabled}
                        title={
                          mode.available
                            ? mode.description
                            : `${mode.name} · ${mode.badge ?? 'Çok yakında'} — ${mode.description}`
                        }
                        className={`lobby-playable-mode-btn${
                          selected ? ' is-selected' : ''
                        }${isDisabled ? ' is-mode-locked' : ''}`}
                        onClick={() => {
                          if (
                            !mode.available ||
                            (mode.id !== 'team_deathmatch' &&
                              mode.id !== 'capture_the_flag')
                          ) {
                            return;
                          }
                          if (mode.id === activeMatchMode) return;
                          void handleSettingUpdate({ matchMode: mode.id });
                        }}
                      >
                        <span className="lobby-playable-mode-name">{mode.name}</span>
                        {!mode.available && mode.badge && (
                          <span className="lobby-soon-badge">{mode.badge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lobby-control-group">
                <span className="tactical-field-label">FORMAT</span>
                <div
                  className="tactical-choice-grid tactical-choice-grid--4"
                  role="radiogroup"
                  aria-label="Maç Formatı"
                >
                  {MATCH_FORMATS.map((fmt) => {
                    const supported = isMapSupportedMatchFormat(activeMap.id, fmt);
                    const active = room.format === fmt && supported;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={!supported || undefined}
                        disabled={!supported}
                        title={!supported ? unsupportedFormatTitle : undefined}
                        className={`tactical-choice-btn${active ? ' is-active' : ''}${
                          !supported ? ' is-format-locked' : ''
                        }`}
                        onClick={() => {
                          if (!supported) return;
                          void handleSettingUpdate({ format: fmt });
                        }}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
                <span className="tactical-format-hint">
                  {getMapLobbyFormatHint(activeMap.id)}
                </span>
              </div>

              <div className="lobby-control-group">
                <span className="tactical-field-label">MAÇ VARYANTI</span>
                <div
                  className="tactical-choice-grid tactical-choice-grid--3"
                  role="radiogroup"
                  aria-label="Maç Varyantı"
                >
                  {GAME_MODES.map((m) => {
                    const active = room.gameMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        title={`${GAME_MODE_LABELS[m]} · ${GAME_MODE_DESCRIPTIONS[m]}`}
                        className={`tactical-choice-btn is-mode-btn${active ? ' is-active' : ''}`}
                        onClick={() => void handleSettingUpdate({ gameMode: m })}
                      >
                        {LOBBY_VARIANT_SHORT_LABELS[m]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lobby-control-group">
                <span className="tactical-field-label">BİTİŞ</span>
                {isCtfMode ? (
                  <>
                    <div
                      className="tactical-choice-grid tactical-choice-grid--2"
                      role="radiogroup"
                      aria-label="Maç Bitiş Koşulu"
                    >
                      {CTF_END_CONDITIONS.map((condId) => {
                        const active = room.endCondition === condId;
                        const cfg = MATCH_END_CONFIG[condId];
                        return (
                          <button
                            key={condId}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            title={`${cfg.label} · ${condId === 'flags_5' ? '20' : '15'} dk tavan süre · Eşitlikte Altın Bayrak`}
                            className={`tactical-choice-btn is-mode-btn${
                              active ? ' is-active' : ''
                            }`}
                            onClick={() =>
                              void handleSettingUpdate({ endCondition: condId })
                            }
                          >
                            {cfg.label.toLocaleUpperCase('tr-TR')}
                          </button>
                        );
                      })}
                    </div>
                    <span className="tactical-format-hint">
                      {room.endCondition === 'flags_5' ? '20' : '15'} dk tavan · Eşitlikte Altın Bayrak
                    </span>
                  </>
                ) : (
                  <>
                    <div
                      className="tactical-choice-grid tactical-choice-grid--5 lobby-end-choice-grid"
                      role="radiogroup"
                      aria-label="Maç Bitiş Koşulu"
                    >
                      {TDM_END_CONDITIONS.map((condId) => {
                        const supported = isModeSupportedEndCondition(
                          activeMatchMode,
                          room.format,
                          condId
                        );
                        const active = room.endCondition === condId && supported;
                        const cfg = MATCH_END_CONFIG[condId];
                        const unsupportedEndTitle =
                          FORMAT_TEAM_CAPACITY[room.format] >= 4
                            ? `${cfg.label} — 1v1 ve 2v2 maçlarda geçerli`
                            : `${cfg.label} — 4v4 ve 6v6 maçlarda geçerli`;
                        return (
                          <button
                            key={condId}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            aria-disabled={!supported || undefined}
                            disabled={!supported}
                            title={supported ? cfg.label : unsupportedEndTitle}
                            className={`tactical-choice-btn is-mode-btn${
                              active ? ' is-active' : ''
                            }${!supported ? ' is-format-locked' : ''}`}
                            onClick={() => {
                              if (!supported) return;
                              void handleSettingUpdate({ endCondition: condId });
                            }}
                          >
                            {cfg.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <span className="tactical-format-hint">
                      {FORMAT_TEAM_CAPACITY[room.format] >= 4
                        ? '10/25 Öld ve 5 dk yalnızca 1v1/2v2 için'
                        : '50–100 Öld ve 15–30 dk yalnızca 4v4/6v6 için'}
                    </span>
                  </>
                )}
              </div>

              <div className="lobby-control-group">
                <span className="tactical-field-label">BOT ZORLUĞU</span>
                <div
                  className="tactical-choice-grid tactical-choice-grid--3"
                  role="radiogroup"
                  aria-label="Bot Zorluğu"
                >
                  {BOT_DIFFICULTIES.map((diff) => {
                    const active = room.botDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`tactical-choice-btn is-diff-btn${active ? ' is-active' : ''}`}
                        onClick={() => void handleSettingUpdate({ botDifficulty: diff })}
                      >
                        {BOT_DIFFICULTY_CONFIG[diff].label.toLocaleUpperCase('tr-TR')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="lobby-readonly-grid" aria-label="Lobi ayarları özeti">
              <div className="lobby-readonly-item lobby-readonly-item--map">
                <span className="tactical-field-label">HARİTA</span>
                <div className="lobby-readonly-map-row">
                  <img
                    src={activeMap.coverImage}
                    alt={activeMap.coverAlt}
                    className="lobby-readonly-map-thumb"
                  />
                  <span className="lobby-readonly-value">{activeMap.name}</span>
                </div>
              </div>
              <div className="lobby-readonly-item">
                <span className="tactical-field-label">OYUN MODU</span>
                <span className="lobby-readonly-value">
                  {MATCH_MODE_LABELS[activeMatchMode]}
                </span>
              </div>
              <div className="lobby-readonly-item">
                <span className="tactical-field-label">FORMAT</span>
                <span className="lobby-readonly-value">{room.format}</span>
              </div>
              <div className="lobby-readonly-item">
                <span className="tactical-field-label">MAÇ VARYANTI</span>
                <span
                  className={`lobby-readonly-value${
                    isRestrictedGameMode(room.gameMode) ? ' is-accent' : ''
                  }`}
                >
                  {GAME_MODE_LABELS[room.gameMode]}
                </span>
              </div>
              <div className="lobby-readonly-item">
                <span className="tactical-field-label">BİTİŞ</span>
                <span className="lobby-readonly-value">{endCfg.label}</span>
              </div>
              <div className="lobby-readonly-item">
                <span className="tactical-field-label">BOT ZORLUĞU</span>
                <BotDifficultyBadge difficulty={room.botDifficulty} />
              </div>
            </div>
          )}

          {/* Bot Otomatik Yer Bırakma Notu & Host Toplu Aksiyonları */}
          <div className="lobby-bot-box" role="region" aria-label="Bot yönetimi ve bilgi">
            <div className="lobby-bot-box-note">
              <InfoIcon size={13} className="lobby-bot-toolbar-icon" />
              <span>
                Gerçek bir oyuncu katıldığında bir bot otomatik çıkarılıp yerini bırakır.
              </span>
            </div>
            {isHost && (
              <div className="lobby-bot-box-actions">
                <button
                  type="button"
                  className="btn-bot-match-steel lobby-bot-action-btn"
                  disabled={botActionBusy || totalEmptyTeamSlots === 0}
                  onClick={() => void handleFillBots()}
                >
                  BOŞLARI DOLDUR
                </button>
                <button
                  type="button"
                  className="btn-tactical-join lobby-bot-action-btn is-danger-hover"
                  disabled={botActionBusy || botCount === 0}
                  onClick={() => void handleClearBots()}
                >
                  BOTLARI TEMİZLE
                </button>
              </div>
            )}
          </div>

          {/* En Altta Neon-Kırmızı MAÇI BAŞLAT Hero Butonu */}
          <div className="lobby-start-section">
            {isHost ? (
              <>
                {!canStart && (
                  <span className="lobby-start-hint">
                    Başlamak için her iki takımda en az 1 oyuncu gerekir.
                  </span>
                )}
                <button
                  type="button"
                  className="btn-quick-match-hero lobby-start-hero"
                  disabled={!canStart || starting}
                  onClick={() => void handleStartMatch()}
                >
                  <HeroChevrons />
                  <span className="btn-quick-match-center">
                    <span className="btn-quick-match-main">
                      {starting && <span className="spinner" aria-hidden="true" />}
                      {starting ? 'BAŞLATILIYOR...' : 'MAÇI BAŞLAT'}
                    </span>
                    <span className="btn-quick-match-sub">MAÇA GEÇ</span>
                  </span>
                  <HeroChevrons flipped />
                </button>
              </>
            ) : (
              <div className="lobby-wait-box" role="status">
                Lobi yöneticisinin maçı başlatması bekleniyor...
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Butonla Açılır-Kapanır Taktik Sohbet Çekmecesi */}
      {chatOpen && (
        <div
          className="lobby-chat-backdrop"
          aria-hidden="true"
          onClick={() => setChatOpen(false)}
        />
      )}

      <aside
        id="lobby-chat-drawer"
        className={`lobby-chat-drawer${chatOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-label="Lobi sohbeti"
        aria-hidden={!chatOpen}
      >
        <div className="lobby-chat-drawer-head">
          <div className="lobby-chat-drawer-title">
            <MessageSquareIcon size={15} />
            <h2>SOHBET</h2>
          </div>
          <button
            type="button"
            className="lobby-chat-close-btn"
            onClick={() => setChatOpen(false)}
            aria-label="Sohbeti kapat"
            title="Kapat (Esc)"
          >
            <CloseIcon size={16} />
          </button>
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
              ref={chatInputRef}
              type="text"
              className="input"
              placeholder="Mesaj yaz..."
              maxLength={VALIDATION.chatMaxLength}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              aria-label="Lobi sohbet mesajı"
              tabIndex={chatOpen ? 0 : -1}
            />
            <button
              type="submit"
              className="icon-btn"
              style={{ width: 38, height: 38 }}
              disabled={!chatText.trim()}
              aria-label="Mesaj gönder"
              tabIndex={chatOpen ? 0 : -1}
            >
              <SendIcon />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
