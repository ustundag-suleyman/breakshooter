import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MATCH_FORMAT,
  DEFAULT_OPERATOR_ID,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  OPERATORS,
  VALIDATION,
  isAvmSupportedMatchFormat,
  validateNickname,
  type BotDifficulty,
  type ErrorCode,
  type GameMode,
  type MatchEndCondition,
  type MatchFormat,
  type OperatorId,
  type RoomSummary,
  type WeaponId,
} from '@breakshooter/shared';
import { BotDifficultyBadge } from '../components/BotBadge.tsx';
import { BrandMark } from '../components/BrandMark.tsx';
import { CarbonSceneBg } from '../components/CarbonSceneBg.tsx';
import { CreateLobbyModal } from '../components/CreateLobbyModal.tsx';
import { EscSettingsModal } from '../components/EscSettingsModal.tsx';
import { HomeHeroWeaponCard } from '../components/HomeHeroWeaponCard.tsx';
import { HowToPlayModal } from '../components/HowToPlayModal.tsx';
import {
  AlertIcon,
  ArrowLeftIcon,
  HelpCircleIcon,
  LockIcon,
  PixelSyringeGlyph,
  PlayIcon,
  PlusIcon,
  RefreshIcon,
  TargetIcon,
  UsersIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from '../components/Icons.tsx';
import { OperatorCardGrid } from '../components/OperatorCardGrid.tsx';
import { PasswordPromptModal } from '../components/PasswordPromptModal.tsx';
import {
  PixelOperatorAvatar,
  RankChevronGlyph,
} from '../components/PixelOperatorAvatar.tsx';
import { WeaponCardGrid } from '../components/WeaponCardGrid.tsx';
import { WeaponPixelSprite } from '../components/WeaponPixelSprite.tsx';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  ACTIVE_GAME_MODES,
  DEFAULT_PLAYABLE_MODE_ID,
  GAME_MODE_CHOICES,
  UPCOMING_GAME_MODES,
} from '../data/gameModes.ts';
import { DEFAULT_MAP_ID, MAP_CATALOG, MAP_CHOICES } from '../data/maps.ts';
import { extractRoomCodeInput } from '../utils/format.ts';

type RoomFilter = 'all' | 'waiting' | 'open';
export type HomeTab =
  | 'play'
  | 'rooms'
  | 'weapons'
  | 'operators'
  | 'modes'
  | 'maps'
  | 'leaderboard';

const FILTER_OPTIONS: readonly { id: RoomFilter; label: string }[] = [
  { id: 'all', label: 'TÜMÜ' },
  { id: 'waiting', label: 'BEKLEYEN' },
  { id: 'open', label: 'ŞİFRESİZ' },
];

export function getRoomJoinActionState(room: RoomSummary): {
  hasBots: boolean;
  humanCount: number;
  botCount: number;
  canJoinAsPlayer: boolean;
  isFull: boolean;
  showBotJoinableHint: boolean;
} {
  const botCount = room.botCount ?? 0;
  const humanCount = room.humanCount ?? Math.max(0, room.playerCount - botCount);
  const hasBots = botCount > 0;
  const canJoinAsPlayer = room.status !== 'finished' && humanCount < room.maxPlayers;
  const isFull = !canJoinAsPlayer;
  const showBotJoinableHint = room.status !== 'waiting' && hasBots && canJoinAsPlayer;
  return {
    hasBots,
    humanCount,
    botCount,
    canJoinAsPlayer,
    isFull,
    showBotJoinableHint,
  };
}

interface HomePageProps {
  nickname: string;
  preferredWeapon: WeaponId;
  preferredOperator?: OperatorId;
  onNicknameChange: (next: string) => void;
  onWeaponChange: (next: WeaponId) => void;
  onOperatorChange?: (next: OperatorId) => void;
  onNavigateRoom: (code: string) => void;
  onNavigatePoligon: () => void;
  initialTab?: HomeTab;
}

export function HomePage({
  nickname,
  preferredWeapon,
  preferredOperator = DEFAULT_OPERATOR_ID,
  onNicknameChange,
  onWeaponChange,
  onOperatorChange,
  onNavigateRoom,
  onNavigatePoligon,
  initialTab = 'play',
}: HomePageProps) {
  const {
    connectionStatus,
    pingMs,
    onlineCount,
    rooms,
    roomsLoaded,
    reconnectNow,
    refreshRooms,
    checkRoom,
    createRoom,
    createBotMatch,
    joinRoom,
    quickMatch,
  } = useSocket();
  const { settings, updateSettings, toggleMute } = useSettings();
  const { pushToast } = useToast();

  const [activeTab, setActiveTab] = useState<HomeTab>(initialTab);
  const [nickError, setNickError] = useState<string | null>(null);
  const [quickMatching, setQuickMatching] = useState(false);
  const [quickMatchNotice, setQuickMatchNotice] = useState<string | null>(null);
  const [botPlayableModeId, setBotPlayableModeId] = useState<string>(DEFAULT_PLAYABLE_MODE_ID);
  const [botMapId, setBotMapId] = useState<string>(DEFAULT_MAP_ID);
  const [botFormat, setBotFormat] = useState<MatchFormat>(DEFAULT_MATCH_FORMAT);
  const [botGameMode, setBotGameMode] = useState<GameMode>(DEFAULT_GAME_MODE);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>(DEFAULT_BOT_DIFFICULTY);
  const [creatingBotMatch, setCreatingBotMatch] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [joiningCode, setJoiningCode] = useState<string | null>(null);
  const [filter, setFilter] = useState<RoomFilter>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<{
    code: string;
    room: RoomSummary | null;
  } | null>(null);

  const nickInputRef = useRef<HTMLInputElement | null>(null);
  const howToPlayBtnRef = useRef<HTMLButtonElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasHowToPlayOpenRef = useRef(false);
  const wasSettingsOpenRef = useRef(false);

  useEffect(() => {
    if (wasHowToPlayOpenRef.current && !howToPlayOpen) {
      howToPlayBtnRef.current?.focus();
    }
    wasHowToPlayOpenRef.current = howToPlayOpen;
  }, [howToPlayOpen]);

  useEffect(() => {
    if (wasSettingsOpenRef.current && !settingsOpen) {
      settingsBtnRef.current?.focus();
    }
    wasSettingsOpenRef.current = settingsOpen;
  }, [settingsOpen]);

  useEffect(() => {
    document.title = 'breakshooter';
  }, []);

  const nickValidation = useMemo(() => validateNickname(nickname), [nickname]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (filter === 'waiting' && r.status !== 'waiting') return false;
      if (filter === 'open' && r.hasPassword) return false;
      return true;
    });
  }, [rooms, filter]);

  const isBusyAction = quickMatching || creatingBotMatch || joiningCode !== null;

  const defaultBotMap =
    MAP_CATALOG.find((item) => item.id === DEFAULT_MAP_ID) ?? MAP_CATALOG[0];
  const selectedBotMap =
    MAP_CATALOG.find((item) => item.id === botMapId) ?? defaultBotMap;
  const getFallbackFormatForMap = (
    supportedFormats: readonly MatchFormat[]
  ): MatchFormat =>
    supportedFormats.includes(DEFAULT_MATCH_FORMAT)
      ? DEFAULT_MATCH_FORMAT
      : (supportedFormats[0] ?? DEFAULT_MATCH_FORMAT);
  const activeBotFormat = selectedBotMap.formats.includes(botFormat)
    ? botFormat
    : getFallbackFormatForMap(selectedBotMap.formats);
  const unsupportedBotFormats = MATCH_FORMATS.filter(
    (fmt) => !selectedBotMap.formats.includes(fmt)
  );

  const handleSelectBotMap = (nextMapId: string) => {
    const candidate = MAP_CHOICES.find((item) => item.id === nextMapId && item.available);
    if (!candidate) return;
    const nextMap = MAP_CATALOG.find((item) => item.id === candidate.id);
    if (!nextMap) return;
    setBotMapId(nextMap.id);
    if (!nextMap.formats.includes(botFormat)) {
      setBotFormat(getFallbackFormatForMap(nextMap.formats));
    }
  };

  const ensureValidNickname = (): string | null => {
    const check = validateNickname(nickname);
    if (!check.valid) {
      setNickError(check.error ?? 'Kullanıcı adı 2–16 karakter arasında olmalıdır.');
      if (activeTab !== 'play') {
        setActiveTab('play');
      }
      requestAnimationFrame(() => nickInputRef.current?.focus());
      return null;
    }
    setNickError(null);
    if (check.value !== nickname) {
      onNicknameChange(check.value);
    }
    return check.value;
  };

  const handleQuickMatch = async () => {
    if (isBusyAction) return;
    const validNick = ensureValidNickname();
    if (!validNick) return;
    if (connectionStatus !== 'connected') {
      pushToast('Sunucuya bağlanılamadı. Bağlantı kurulduğunda tekrar dene.', 'danger');
      return;
    }

    setQuickMatchNotice(null);
    setQuickMatching(true);
    const res = await quickMatch({
      nickname: validNick,
      weaponId: preferredWeapon,
      operatorId: preferredOperator,
    });
    setQuickMatching(false);

    if (res.ok) {
      pushToast('Uygun açık lobiye katıldın!', 'success');
      onNavigateRoom(res.data.room.code);
      return;
    }

    if (res.error.code === 'NO_AVAILABLE_ROOM') {
      const msg =
        res.error.message ||
        'Şu an uygun açık lobi bulunamadı. Yeni bir lobi oluşturabilirsin.';
      setQuickMatchNotice(msg);
      pushToast(msg, 'warning');
      return;
    }

    pushToast(res.error.message, 'danger');
  };

  const handlePlayWithBots = async () => {
    if (isBusyAction) return;
    const validNick = ensureValidNickname();
    if (!validNick) return;
    if (connectionStatus !== 'connected') {
      pushToast('Sunucuya bağlanılamadı. Bağlantı kurulduğunda tekrar dene.', 'danger');
      return;
    }

    const safeFormat = selectedBotMap.formats.includes(activeBotFormat)
      ? activeBotFormat
      : getFallbackFormatForMap(selectedBotMap.formats);

    setQuickMatchNotice(null);
    setCreatingBotMatch(true);
    const res = await createBotMatch({
      nickname: validNick,
      format: safeFormat,
      gameMode: botGameMode,
      botDifficulty,
      weaponId: botGameMode === 'shotgun_only' ? 'shotgun' : preferredWeapon,
      operatorId: preferredOperator,
    });
    setCreatingBotMatch(false);

    if (res.ok) {
      onNavigateRoom(res.data.room.code);
      return;
    }

    pushToast(res.error.message, 'danger');
  };

  const handleOpenCreateModal = () => {
    if (isBusyAction) return;
    setQuickMatchNotice(null);
    if (!ensureValidNickname()) return;
    if (connectionStatus !== 'connected') {
      pushToast('Sunucuya bağlanılamadı. Bağlantı kurulduğunda tekrar dene.', 'danger');
      return;
    }
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (payload: {
    roomName: string;
    format: MatchFormat;
    endCondition: MatchEndCondition;
    gameMode: GameMode;
    password?: string;
  }) => {
    const validNick = ensureValidNickname();
    if (!validNick) {
      return { ok: false, error: 'Geçerli bir kullanıcı adı gir.' };
    }

    const res = await createRoom({
      nickname: validNick,
      roomName: payload.roomName,
      format: payload.format,
      endCondition: payload.endCondition,
      gameMode: payload.gameMode,
      password: payload.password,
      weaponId: payload.gameMode === 'shotgun_only' ? 'shotgun' : preferredWeapon,
      operatorId: preferredOperator,
    });

    if (res.ok) {
      setCreateOpen(false);
      onNavigateRoom(res.data.room.code);
      return { ok: true };
    }
    return { ok: false, error: res.error.message };
  };

  const attemptJoinRoom = async (code: string, knownSummary?: RoomSummary | null) => {
    if (isBusyAction) return;
    setQuickMatchNotice(null);
    const validNick = ensureValidNickname();
    if (!validNick) return;

    if (connectionStatus !== 'connected') {
      pushToast('Sunucuya bağlanılamadı. Yeniden deneniyor...', 'danger');
      return;
    }

    setJoiningCode(code);

    let summary = knownSummary ?? rooms.find((r) => r.code === code) ?? null;
    if (!summary) {
      const checkRes = await checkRoom(code);
      if (!checkRes.ok) {
        setJoiningCode(null);
        if (checkRes.error.code === 'ROOM_NOT_FOUND') {
          setCodeError('Bu lobi bulunamadı veya kapatıldı.');
          pushToast('Bu lobi bulunamadı veya kapatıldı.', 'danger');
        } else {
          pushToast(checkRes.error.message, 'danger');
        }
        return;
      }
      summary = checkRes.data.room;
    }

    if (summary.hasPassword) {
      setJoiningCode(null);
      setPasswordTarget({ code: summary.code, room: summary });
      return;
    }

    const res = await joinRoom({
      nickname: validNick,
      code: summary.code,
      weaponId: preferredWeapon,
      operatorId: preferredOperator,
    });
    setJoiningCode(null);

    if (res.ok) {
      onNavigateRoom(res.data.room.code);
      return;
    }

    if (res.error.code === 'INVALID_PASSWORD') {
      setPasswordTarget({ code: summary.code, room: summary });
    } else if (res.error.code === 'ROOM_NOT_FOUND') {
      pushToast('Bu lobi bulunamadı veya kapatıldı.', 'danger');
      void refreshRooms();
    } else if (res.error.code === 'ROOM_FULL') {
      pushToast(res.error.message || 'Bu lobi dolu.', 'warning');
      void refreshRooms();
    } else if (res.error.code === 'TEAM_FULL') {
      pushToast(res.error.message || 'Bu takım dolu.', 'warning');
    } else {
      pushToast(res.error.message, 'danger');
    }
  };

  const handleJoinByCode = async (e: FormEvent) => {
    e.preventDefault();
    const extracted = extractRoomCodeInput(codeInput);
    if (extracted.length !== VALIDATION.roomCodeLength) {
      setCodeError(`Lobi kodu ${VALIDATION.roomCodeLength} karakter olmalıdır.`);
      return;
    }
    setCodeError(null);
    await attemptJoinRoom(extracted);
  };

  const handlePasswordSubmit = async (
    password: string
  ): Promise<{ ok: boolean; errorCode?: ErrorCode; message?: string }> => {
    if (!passwordTarget) return { ok: false };
    const validNick = ensureValidNickname();
    if (!validNick) return { ok: false, message: 'Geçersiz kullanıcı adı.' };

    const res = await joinRoom({
      nickname: validNick,
      code: passwordTarget.code,
      password,
      weaponId: preferredWeapon,
      operatorId: preferredOperator,
    });

    if (res.ok) {
      const targetCode = res.data.room.code;
      setPasswordTarget(null);
      onNavigateRoom(targetCode);
      return { ok: true };
    }

    if (res.error.code === 'ROOM_NOT_FOUND') {
      setPasswordTarget(null);
      pushToast('Bu lobi bulunamadı veya kapatıldı.', 'danger');
      void refreshRooms();
    }

    return { ok: false, errorCode: res.error.code, message: res.error.message };
  };

  const renderRoomsContent = (expanded = false) => (
    <div className={`open-rooms-scroll${expanded ? ' open-rooms-scroll--expanded' : ''}`}>
      {connectionStatus === 'disconnected' && !roomsLoaded ? (
        <div className="open-rooms-empty">
          <AlertIcon size={20} style={{ color: 'var(--status-danger)' }} />
          <h3 className="open-rooms-empty-title">SUNUCUYA BAĞLANILAMADI</h3>
          <p className="open-rooms-empty-sub">
            BAĞLANTI YENİDEN DENENİYOR · İSTERSEN HEMEN TEKRAR DENE
          </p>
          <button
            type="button"
            className="btn-tactical-create btn-tactical-create--sm"
            onClick={reconnectNow}
          >
            <RefreshIcon size={13} />
            <span>TEKRAR DENE</span>
          </button>
        </div>
      ) : !roomsLoaded ? (
        <>
          <div className="skeleton-row" />
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </>
      ) : filteredRooms.length === 0 ? (
        <div className="open-rooms-empty">
          <h3 className="open-rooms-empty-title">
            {rooms.length === 0 ? 'AÇIK LOBİ BULUNAMADI' : 'BU FİLTREYE UYGUN LOBİ YOK'}
          </h3>
          <p className="open-rooms-empty-sub">BAŞLAMAK İÇİN LOBİ OLUŞTUR</p>
          <button
            type="button"
            className="btn-tactical-create btn-tactical-create--sm"
            disabled={isBusyAction}
            onClick={handleOpenCreateModal}
          >
            <PlusIcon size={13} />
            <span>LOBİ OLUŞTUR</span>
          </button>
        </div>
      ) : (
        filteredRooms.map((room) => {
          const {
            hasBots,
            humanCount,
            botCount,
            isFull,
            showBotJoinableHint,
          } = getRoomJoinActionState(room);
          const isBusy = joiningCode === room.code;
          const endCfg = MATCH_END_CONFIG[room.endCondition];

          return (
            <div key={room.code} className="open-room-item">
              <div className="open-room-item-main">
                <div className="open-room-item-top">
                  <span className="open-room-name">{room.name}</span>
                  {room.hasPassword && (
                    <span
                      title="Şifreli lobi"
                      style={{ color: 'var(--status-warning)', display: 'inline-flex' }}
                    >
                      <LockIcon size={13} />
                    </span>
                  )}
                </div>
                <div className="open-room-meta">
                  <span className="open-room-chip">{room.format}</span>
                  <span className="open-room-chip" title={endCfg.label}>
                    {endCfg.shortLabel}
                  </span>
                  {room.gameMode === 'shotgun_only' && (
                    <span
                      className="badge-destructive-mode is-compact"
                      title="Yıkıcı Mod · Sadece Pompalı"
                    >
                      Yıkıcı Mod
                    </span>
                  )}
                  {hasBots && <BotDifficultyBadge difficulty={room.botDifficulty} />}
                  <span className="open-room-capacity tabular-nums">
                    {hasBots ? (
                      <>
                        {humanCount}
                        <span className="room-capacity-bot">+{botCount} BOT</span>
                        {' / '}
                        {room.maxPlayers}
                      </>
                    ) : (
                      `${room.playerCount}/${room.maxPlayers}`
                    )}
                  </span>
                  <span className="open-room-chip">
                    {room.status === 'waiting' ? 'Bekliyor' : 'Oyunda'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className={`open-room-action-btn ${isFull ? 'is-full' : 'is-join'}`}
                title={
                  isFull
                    ? 'Bu lobi dolu.'
                    : showBotJoinableHint
                      ? 'Bir botun yerine doğrudan maça katıl'
                      : undefined
                }
                disabled={isBusyAction || isFull}
                onClick={() => {
                  if (!isFull) void attemptJoinRoom(room.code, room);
                }}
              >
                {isBusy && <span className="spinner" aria-hidden="true" />}
                <span>{isFull ? 'DOLU' : 'KATIL'}</span>
              </button>
            </div>
          );
        })
      )}
    </div>
  );

  const stageModifier =
    activeTab === 'play'
      ? ''
      : activeTab === 'rooms'
        ? ' home-stage--subview home-stage--rooms'
        : activeTab === 'operators'
          ? ' home-stage--subview home-stage--operators'
          : activeTab === 'modes'
            ? ' home-stage--subview home-stage--modes'
            : activeTab === 'maps'
              ? ' home-stage--subview home-stage--maps'
              : activeTab === 'leaderboard'
                ? ' home-stage--subview home-stage--soon'
                : ' home-stage--subview';

  return (
    <div className="app-shell carbon-shell carbon-shell--home">
      <CarbonSceneBg variant="home" />

      {/* 2 Katmanlı Üst Navigasyon (.home-topbar + .home-subnav) */}
      <div className="home-nav-shell">
        <header className="home-topbar">
          <div className="home-topbar-left">
            <BrandMark variant="tactical" onClick={() => setActiveTab('play')} />
            <span className="home-brand-tagline">
              <span className="home-brand-tagline-sep">|</span>
              {' '}
              <span>Piksel-Art Temalı Online FPS Oyunu</span>
              {' '}
              <span className="home-brand-tagline-sep">|</span>
              {' '}
              <span>Tarayıcı Tabanlı, İndirme Yok</span>
              {' '}
              <span className="home-brand-tagline-sep">|</span>
            </span>
          </div>

          <div className="home-topbar-right">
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

            {connectionStatus === 'connected' && onlineCount !== null && (
              <span
                className="home-stat-pill tabular-nums"
                title={`Şu an ${onlineCount} çevrimiçi oyuncu`}
                aria-label={`Şu an ${onlineCount} çevrimiçi oyuncu`}
              >
                <UsersIcon size={13} className="home-stat-pill-icon" />
                <span>{onlineCount} ÇEVRİMİÇİ</span>
              </span>
            )}

            <button
              ref={howToPlayBtnRef}
              type="button"
              className="home-nav-pill"
              aria-haspopup="dialog"
              aria-expanded={howToPlayOpen}
              onClick={() => setHowToPlayOpen(true)}
            >
              <HelpCircleIcon size={14} />
              <span>NASIL OYNANIR</span>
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

        <nav className="home-subnav" aria-label="Ana menü sekmeleri">
          <button
            type="button"
            className={`home-subnav-item${activeTab === 'play' ? ' is-active' : ''}`}
            aria-current={activeTab === 'play' ? 'page' : undefined}
            onClick={() => setActiveTab('play')}
          >
            OYNA
          </button>

          <button
            type="button"
            className={`home-subnav-item${activeTab === 'rooms' ? ' is-active' : ''}`}
            aria-current={activeTab === 'rooms' ? 'page' : undefined}
            onClick={() => setActiveTab('rooms')}
          >
            LOBİLER
          </button>

          <button
            type="button"
            className={`home-subnav-item${activeTab === 'weapons' ? ' is-active' : ''}`}
            aria-current={activeTab === 'weapons' ? 'page' : undefined}
            onClick={() => setActiveTab('weapons')}
          >
            SİLAHLAR
          </button>

          <button
            type="button"
            className={`home-subnav-item${activeTab === 'operators' ? ' is-active' : ''}`}
            aria-current={activeTab === 'operators' ? 'page' : undefined}
            onClick={() => setActiveTab('operators')}
          >
            OPERATÖRLER
          </button>

          <button
            type="button"
            className={`home-subnav-item${activeTab === 'modes' ? ' is-active' : ''}`}
            aria-current={activeTab === 'modes' ? 'page' : undefined}
            onClick={() => setActiveTab('modes')}
          >
            OYUN MODLARI
          </button>

          <button
            type="button"
            className={`home-subnav-item${activeTab === 'maps' ? ' is-active' : ''}`}
            aria-current={activeTab === 'maps' ? 'page' : undefined}
            onClick={() => setActiveTab('maps')}
          >
            HARİTALAR
          </button>

          <button
            type="button"
            className="home-subnav-item home-subnav-item--blue"
            onClick={onNavigatePoligon}
          >
            POLİGON
          </button>

          <button
            type="button"
            className={`home-subnav-item home-subnav-item--yellow${activeTab === 'leaderboard' ? ' is-active' : ''}`}
            aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
            onClick={() => setActiveTab('leaderboard')}
          >
            <span>SIRALAMA</span>
            <span className="nav-soon-badge">Yakında</span>
          </button>

          <button
            ref={settingsBtnRef}
            type="button"
            className={`home-subnav-item${settingsOpen ? ' is-open' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(true)}
          >
            AYARLAR
          </button>
        </nav>
      </div>

      {/* Ana Sahne */}
      <main className={`home-stage${stageModifier}`}>
        {activeTab === 'play' && (
          <>
            {/* Sol Sütun Üst (Satır 1, Sütun 1): Kimlik → Hızlı Maç → Özel Lobiler / Oda Kodu */}
            <div className="home-col-left">
              {/* 1. OYUNCU KİMLİĞİ */}
              <section className="tactical-card identity-tile" aria-label="Oyuncu kimliği">
                <div className="tactical-card-head">
                  <p className="tactical-card-eyebrow">OYUNCU KİMLİĞİ</p>
                  <button
                    type="button"
                    className="identity-operator-tag"
                    title="Operatörü değiştir"
                    onClick={() => setActiveTab('operators')}
                  >
                    {OPERATORS[preferredOperator].name.toLocaleUpperCase('tr-TR')}
                  </button>
                </div>

                <div className="identity-tile-row">
                  <button
                    type="button"
                    className="identity-avatar-frame identity-avatar-btn"
                    onClick={() => setActiveTab('operators')}
                    aria-label={`Seçili operatör: ${OPERATORS[preferredOperator].name}. Değiştirmek için tıkla.`}
                    title={`Operatör: ${OPERATORS[preferredOperator].name} (Değiştir)`}
                  >
                    <PixelOperatorAvatar operatorId={preferredOperator} size={44} />
                  </button>

                  <div className="identity-tile-fields">
                    <label htmlFor="nickname-input" className="sr-only">
                      Kullanıcı Adı
                    </label>
                    <input
                      ref={nickInputRef}
                      id="nickname-input"
                      type="text"
                      className={`identity-nick-input${nickError ? ' is-error' : ''}`}
                      placeholder="Kaptan_99"
                      maxLength={VALIDATION.nicknameMaxLength}
                      value={nickname}
                      onChange={(e) => {
                        onNicknameChange(e.target.value);
                        if (nickError) setNickError(null);
                      }}
                      onBlur={() => {
                        if (!nickname.trim()) {
                          setNickError(null);
                          return;
                        }
                        const check = validateNickname(nickname);
                        if (!check.valid) {
                          setNickError(
                            check.error ?? 'Kullanıcı adı 2–16 karakter arasında olmalıdır.'
                          );
                        } else {
                          setNickError(null);
                          if (check.value !== nickname) onNicknameChange(check.value);
                        }
                      }}
                    />
                    {nickError ? (
                      <div className="identity-status-line is-error" role="alert">
                        <AlertIcon size={12} />
                        <span>{nickError}</span>
                      </div>
                    ) : nickValidation.valid ? (
                      <span className="identity-status-line is-saved">
                        2–16 KARAKTER · KAYDEDİLDİ
                      </span>
                    ) : (
                      <span className="identity-status-line">
                        2–16 KARAKTER GİR
                      </span>
                    )}
                  </div>

                  <RankChevronGlyph />
                </div>
              </section>

              {/* 2. Neon Kırmızı HIZLI MAÇ (Formatsız doğrudan müsait lobiye katılım) */}
              <section className="tactical-card quick-match-tile" aria-label="Hızlı maç">
                <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
                <span className="tactical-corner tactical-corner--tr" aria-hidden="true" />
                <span className="tactical-corner tactical-corner--bl" aria-hidden="true" />
                <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

                <button
                  type="button"
                  className="btn-quick-match-hero"
                  disabled={isBusyAction}
                  onClick={() => void handleQuickMatch()}
                >
                  <svg
                    width={18}
                    height={22}
                    viewBox="0 0 18 22"
                    fill="none"
                    className="btn-quick-match-chevrons"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 3l6 8-6 8M9 3l6 8-6 8"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="square"
                    />
                  </svg>

                  <span className="btn-quick-match-center">
                    <span className="btn-quick-match-main">
                      {quickMatching && <span className="spinner" aria-hidden="true" />}
                      <span>{quickMatching ? 'EŞLEŞİYOR...' : 'HIZLI MAÇ'}</span>
                    </span>
                    <span className="btn-quick-match-sub">HEMEN OYNA</span>
                  </span>

                  <svg
                    width={18}
                    height={22}
                    viewBox="0 0 18 22"
                    fill="none"
                    className="btn-quick-match-chevrons"
                    aria-hidden="true"
                  >
                    <path
                      d="M16 3l-6 8 6 8M9 3l-6 8 6 8"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="square"
                    />
                  </svg>
                </button>

                {quickMatchNotice ? (
                  <div className="quick-match-notice" role="status" aria-live="polite">
                    <AlertIcon size={14} />
                    <span>{quickMatchNotice}</span>
                  </div>
                ) : (
                  <div className="quick-match-subhint">
                    Müsait herhangi bir açık lobiye anında gir
                  </div>
                )}
              </section>

              {/* 3. Kırmızı Taktik Çerçeveli ÖZEL LOBİLER / LOBİ KODU */}
              <section
                className="tactical-card custom-lobby-tile"
                aria-label="Özel lobiler ve lobi kodu"
              >
                <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
                <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

                <h2 className="tactical-card-title">ÖZEL LOBİLER / LOBİ KODU</h2>

                <form onSubmit={handleJoinByCode} className="tactical-code-form">
                  <label htmlFor="join-code-input" className="tactical-field-label">
                    LOBİ KODU GİR:
                  </label>
                  <div className="tactical-code-row">
                    <input
                      id="join-code-input"
                      type="text"
                      className={`tactical-code-input${codeError ? ' is-error' : ''}`}
                      placeholder="A7K9P2"
                      aria-describedby={codeError ? 'join-code-feedback' : undefined}
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(extractRoomCodeInput(e.target.value));
                        if (codeError) setCodeError(null);
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text');
                        if (pasted.includes('/room/')) {
                          e.preventDefault();
                          setCodeInput(extractRoomCodeInput(pasted));
                          setCodeError(null);
                        }
                      }}
                      maxLength={64}
                    />
                    <button
                      type="submit"
                      className="btn-tactical-join"
                      disabled={isBusyAction}
                    >
                      {joiningCode && joiningCode === codeInput ? (
                        <span className="spinner" aria-hidden="true" />
                      ) : (
                        'KATIL'
                      )}
                    </button>
                  </div>
                  {codeError && (
                    <div id="join-code-feedback" className="field-error" role="alert">
                      <AlertIcon size={13} />
                      <span>{codeError}</span>
                    </div>
                  )}
                </form>

                <button
                  type="button"
                  className="btn-tactical-create"
                  disabled={isBusyAction}
                  onClick={handleOpenCreateModal}
                >
                  <PlusIcon size={14} />
                  <span>LOBİ OLUŞTUR</span>
                </button>
              </section>
            </div>

            {/* 2. Sütun (Satır 1, Sütun 2): AÇIK LOBİLER (Üstü Kimlik, Altı Özel Lobiler ile tam eşit) */}
            <div className="home-col-mid">
              <section className="tactical-card open-rooms-tile" aria-label="Açık lobiler">
                <div className="tactical-card-head">
                  <h2 className="tactical-card-title">
                    <span>AÇIK LOBİLER</span>
                    <span className="open-rooms-count tabular-nums">{rooms.length}</span>
                  </h2>
                  <button
                    type="button"
                    className="open-rooms-refresh-btn"
                    onClick={() => void refreshRooms()}
                    aria-label="Açık lobileri yenile"
                    title="Lobileri yenile"
                  >
                    <RefreshIcon size={13} />
                  </button>
                </div>

                <div className="open-rooms-filters" role="tablist" aria-label="Lobi filtresi">
                  {FILTER_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={filter === item.id}
                      className={`open-rooms-filter-btn${filter === item.id ? ' is-active' : ''}`}
                      onClick={() => setFilter(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {renderRoomsContent(false)}
              </section>
            </div>

            {/* Sol Sütun Alt (Satır 2, Sütun 1): Çelik-Mavi BOTLARLA OYNA */}
            <div className="home-col-bot">
              <section className="tactical-card bot-match-tile" aria-label="Botlarla oyna">
                <div className="tactical-card-head">
                  <p className="tactical-card-eyebrow">BOTLARLA OYNA</p>
                </div>

                <div
                  className="tactical-mode-grid"
                  role="radiogroup"
                  aria-label="Bot Maçı Oyun Modu"
                >
                  {GAME_MODE_CHOICES.map((mode) => {
                    const active = mode.available && botPlayableModeId === mode.id;
                    const isDisabled = isBusyAction || !mode.available;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={isDisabled || undefined}
                        disabled={isDisabled}
                        title={
                          mode.available
                            ? mode.description
                            : `${mode.name} · ${mode.badge ?? 'Çok yakında'} — ${mode.description}`
                        }
                        className={`tactical-choice-btn tactical-mode-btn${
                          mode.available ? ' is-primary-mode' : ' is-mode-locked'
                        }${active ? ' is-active' : ''}`}
                        onClick={() => {
                          if (!mode.available) return;
                          setBotPlayableModeId(mode.id);
                        }}
                      >
                        <span className="tactical-mode-btn-name">{mode.name}</span>
                        {!mode.available && mode.badge && (
                          <span className="tactical-mode-soon-badge">{mode.badge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="tactical-map-grid"
                  role="radiogroup"
                  aria-label="Bot Maçı Haritası"
                >
                  {MAP_CHOICES.map((map) => {
                    const active = map.available && selectedBotMap.id === map.id;
                    const isDisabled = isBusyAction || !map.available;
                    return (
                      <button
                        key={map.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={isDisabled || undefined}
                        disabled={isDisabled}
                        title={
                          map.available
                            ? map.description
                            : `${map.name} · ${map.badge ?? 'Çok yakında'} — ${map.description}`
                        }
                        className={`tactical-choice-btn tactical-map-btn${
                          !map.available ? ' is-map-locked' : ''
                        }${active ? ' is-active' : ''}`}
                        onClick={() => {
                          if (!map.available) return;
                          handleSelectBotMap(map.id);
                        }}
                      >
                        <span className="tactical-map-btn-name">{map.name}</span>
                        {!map.available && map.badge && (
                          <span className="tactical-mode-soon-badge">{map.badge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="tactical-choice-grid tactical-choice-grid--5"
                  role="radiogroup"
                  aria-label="Bot Maçı Formatı"
                >
                  {MATCH_FORMATS.map((fmt) => {
                    const supported = selectedBotMap.formats.includes(fmt);
                    const active = activeBotFormat === fmt && supported;
                    const unsupportedTitle =
                      selectedBotMap.id === DEFAULT_MAP_ID
                        ? 'AVM haritasında geçerli değil · Yeni haritalar için'
                        : `${fmt} ${selectedBotMap.name} haritasında geçerli değil`;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={!supported || undefined}
                        className={`tactical-choice-btn${active ? ' is-active' : ''}${
                          !supported ? ' is-format-locked' : ''
                        }`}
                        disabled={isBusyAction || !supported}
                        title={!supported ? unsupportedTitle : undefined}
                        onClick={() => {
                          if (!supported) return;
                          setBotFormat(fmt);
                        }}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
                {unsupportedBotFormats.length > 0 && (
                  <span className="tactical-format-hint">
                    {selectedBotMap.id === DEFAULT_MAP_ID
                      ? `${unsupportedBotFormats.join(', ')}: AVM haritasında geçerli değil · Yeni haritalar için`
                      : `${unsupportedBotFormats.join(', ')}: ${selectedBotMap.name} haritasında geçerli değil`}
                  </span>
                )}

                <div
                  className="tactical-choice-grid tactical-choice-grid--2"
                  role="radiogroup"
                  aria-label="Bot Maçı Varyantı"
                >
                  {GAME_MODES.map((mode) => {
                    const active = botGameMode === mode;
                    const label = mode === 'shotgun_only' ? 'YIKICI MOD' : 'STANDART';
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        title={GAME_MODE_DESCRIPTIONS[mode]}
                        className={`tactical-choice-btn is-mode-btn${active ? ' is-active' : ''}`}
                        disabled={isBusyAction}
                        onClick={() => setBotGameMode(mode)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {botGameMode === 'shotgun_only' && (
                  <span className="bot-mode-note">
                    Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne
                  </span>
                )}

                <div
                  className="tactical-choice-grid tactical-choice-grid--3"
                  role="radiogroup"
                  aria-label="Bot Zorluğu"
                >
                  {BOT_DIFFICULTIES.map((diff) => {
                    const active = botDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`tactical-choice-btn is-diff-btn${active ? ' is-active' : ''}`}
                        disabled={isBusyAction}
                        onClick={() => setBotDifficulty(diff)}
                      >
                        {BOT_DIFFICULTY_CONFIG[diff].label.toLocaleUpperCase('tr-TR')}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn-bot-match-steel"
                  disabled={isBusyAction}
                  onClick={() => void handlePlayWithBots()}
                >
                  {creatingBotMatch && <span className="spinner" aria-hidden="true" />}
                  <span>
                    {creatingBotMatch ? 'BOT MAÇI HAZIRLANIYOR...' : 'BOT MAÇI BAŞLAT'}
                  </span>
                </button>
              </section>
            </div>

            {/* Sağ Bölge: Açık Piksel Asker + Sağ Üst Canlı Holografik Silah Vitrini */}
            <aside className="home-col-hero" aria-label="Seçili silah vitrini">
              <HomeHeroWeaponCard
                weaponId={preferredWeapon}
                onClick={() => setActiveTab('weapons')}
              />
            </aside>
          </>
        )}

        {activeTab === 'weapons' && (
          <>
            <section
              className="tactical-card home-subview-main home-weapons-panel"
              aria-label="Cephanelik ve silah seçimi"
            >
              <div className="home-subview-head">
                <div className="home-subview-heading">
                  <p className="tactical-card-eyebrow">CEPHANELİK</p>
                  <h1 className="home-subview-title">BİRİNCİL SİLAH SEÇİMİ</h1>
                  <p className="home-subview-desc">
                    Seçtiğin varsayılan silah otomatik kaydedilir; holografik vitrin ve yeni maç
                    başlangıcıyla anında senkronlanır.
                  </p>
                </div>
                <button
                  type="button"
                  className="home-subview-back"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={13} />
                  <span>OYNA</span>
                </button>
              </div>

              <WeaponCardGrid
                selectedWeaponId={preferredWeapon}
                onSelect={onWeaponChange}
                showHotkeys={false}
              />

              <div className="home-sidearms-section">
                <p className="tactical-card-eyebrow">SABİT YAN EKİPMANLAR</p>
                <div className="home-sidearm-grid">
                  <div className="home-sidearm-card">
                    <div className="home-sidearm-icon">
                      <WeaponPixelSprite weaponId="pistol" width={64} height={24} />
                    </div>
                    <div className="home-sidearm-body">
                      <div className="home-sidearm-top">
                        <span className="home-sidearm-name">Tisaş M1911</span>
                        <kbd>2</kbd>
                      </div>
                      <span className="home-sidearm-stats tabular-nums">
                        Kafa 16 · Üst 12 · Alt 10 · 7/21
                      </span>
                    </div>
                  </div>

                  <div className="home-sidearm-card">
                    <div className="home-sidearm-icon">
                      <WeaponPixelSprite weaponId="knife" width={64} height={24} />
                    </div>
                    <div className="home-sidearm-body">
                      <div className="home-sidearm-top">
                        <span className="home-sidearm-name">Taktik Bıçak</span>
                        <kbd>3</kbd>
                      </div>
                      <span className="home-sidearm-stats">
                        50 Hasar · Yakın Dövüş · +%12 Hız
                      </span>
                    </div>
                  </div>

                  <div className="home-sidearm-card">
                    <div className="home-sidearm-icon">
                      <WeaponPixelSprite weaponId="grenade" width={64} height={24} />
                    </div>
                    <div className="home-sidearm-body">
                      <div className="home-sidearm-top">
                        <span className="home-sidearm-name">El Bombası</span>
                        <kbd>4</kbd>
                      </div>
                      <span className="home-sidearm-stats">
                        30 Tam Hasar · Her doğuşta 1 adet
                      </span>
                    </div>
                  </div>

                  <div className="home-sidearm-card is-heal">
                    <div className="home-sidearm-icon">
                      <PixelSyringeGlyph size={24} />
                    </div>
                    <div className="home-sidearm-body">
                      <div className="home-sidearm-top">
                        <span className="home-sidearm-name">Can İğnesi</span>
                        <kbd>Q</kbd>
                      </div>
                      <span className="home-sidearm-stats">
                        +50 HP · Her doğuşta 1 kez
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <aside className="home-col-hero" aria-label="Canlı silah önizlemesi">
              <HomeHeroWeaponCard
                weaponId={preferredWeapon}
                active
                onClick={() => setActiveTab('weapons')}
              />
            </aside>
          </>
        )}

        {activeTab === 'rooms' && (
          <>
            <section
              className="tactical-card home-subview-main home-rooms-browser"
              aria-label="Genişletilmiş açık lobiler tarayıcısı"
            >
              <div className="home-subview-head">
                <div className="home-subview-heading">
                  <p className="tactical-card-eyebrow">LOBİ TARAYICISI</p>
                  <h1 className="home-subview-title">
                    AÇIK LOBİLER{' '}
                    <span className="open-rooms-count tabular-nums">{rooms.length}</span>
                  </h1>
                  <p className="home-subview-desc">
                    Kodla doğrudan katıl, açık lobileri filtrele veya kendi AVM lobini kur.
                  </p>
                </div>
                <button
                  type="button"
                  className="home-subview-back"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={13} />
                  <span>OYNA</span>
                </button>
              </div>

              <div className="home-rooms-toolbar">
                <form
                  onSubmit={handleJoinByCode}
                  className="tactical-code-form home-rooms-toolbar-code"
                >
                  <label htmlFor="rooms-tab-code-input" className="tactical-field-label">
                    LOBİ KODU GİR:
                  </label>
                  <div className="tactical-code-row">
                    <input
                      id="rooms-tab-code-input"
                      type="text"
                      className={`tactical-code-input${codeError ? ' is-error' : ''}`}
                      placeholder="A7K9P2"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(extractRoomCodeInput(e.target.value));
                        if (codeError) setCodeError(null);
                      }}
                      maxLength={64}
                    />
                    <button
                      type="submit"
                      className="btn-tactical-join"
                      disabled={isBusyAction}
                    >
                      KATIL
                    </button>
                  </div>
                </form>

                <div className="home-rooms-toolbar-actions">
                  <button
                    type="button"
                    className="btn-tactical-create"
                    disabled={isBusyAction}
                    onClick={handleOpenCreateModal}
                  >
                    <PlusIcon size={14} />
                    <span>LOBİ OLUŞTUR</span>
                  </button>
                  <button
                    type="button"
                    className="open-rooms-refresh-btn"
                    style={{ width: 36, height: 36 }}
                    onClick={() => void refreshRooms()}
                    aria-label="Lobileri yenile"
                    title="Lobileri yenile"
                  >
                    <RefreshIcon size={14} />
                  </button>
                </div>
              </div>

              {codeError && (
                <div className="field-error" role="alert">
                  <AlertIcon size={13} />
                  <span>{codeError}</span>
                </div>
              )}

              <div className="open-rooms-filters" role="tablist" aria-label="Lobi filtresi">
                {FILTER_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === item.id}
                    className={`open-rooms-filter-btn${filter === item.id ? ' is-active' : ''}`}
                    onClick={() => setFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {renderRoomsContent(true)}
            </section>

            <aside className="home-col-hero" aria-hidden="true" />
          </>
        )}

        {activeTab === 'operators' && (
          <>
            <section
              className="tactical-card home-subview-main home-operators-panel"
              aria-label="Operatör seçimi"
            >
              <div className="home-subview-head">
                <div className="home-subview-heading">
                  <p className="tactical-card-eyebrow">KARAKTER KADROSU</p>
                  <h1 className="home-subview-title">OPERATÖRLER</h1>
                  <p className="home-subview-desc">
                    Tamamen kozmetik · Can, hız ve hitbox tüm operatörlerde eşittir · Seçim
                    maçta tüm oyunculara görünür
                  </p>
                </div>
                <button
                  type="button"
                  className="home-subview-back"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={13} />
                  <span>OYNA</span>
                </button>
              </div>

              <OperatorCardGrid
                selectedOperatorId={preferredOperator}
                onSelect={(next) => onOperatorChange?.(next)}
              />
            </section>

            <aside className="home-col-hero" aria-hidden="true" />
          </>
        )}

        {activeTab === 'modes' && (
          <>
            <section
              className="tactical-card home-subview-main home-maps-panel home-modes-panel"
              aria-label="Oyun modları"
            >
              <div className="home-subview-head">
                <div className="home-subview-heading">
                  <p className="tactical-card-eyebrow">MOD REHBERİ</p>
                  <h1 className="home-subview-title">OYUN MODLARI</h1>
                  <p className="home-subview-desc">
                    Aktif oynanabilir oyun modu, maç hedefleri ve yakında eklenecek yeni modlar.
                  </p>
                </div>
                <button
                  type="button"
                  className="home-subview-back"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={13} />
                  <span>OYNA</span>
                </button>
              </div>

              <div className="home-maps-grid">
                {ACTIVE_GAME_MODES.map((mode) => (
                  <article
                    key={mode.id}
                    className="home-map-card"
                    aria-label={`${mode.name} oyun modu`}
                  >
                    <div className="home-map-cover home-mode-cover home-mode-cover--tdm">
                      <svg
                        viewBox="0 0 320 140"
                        preserveAspectRatio="xMidYMid slice"
                        className="home-mode-cover-svg"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="tdm-split-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#3B1116" />
                            <stop offset="48%" stopColor="#121620" />
                            <stop offset="52%" stopColor="#121620" />
                            <stop offset="100%" stopColor="#0E2442" />
                          </linearGradient>
                          <radialGradient id="tdm-red-glow" cx="22%" cy="52%" r="48%">
                            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.46" />
                            <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                          </radialGradient>
                          <radialGradient id="tdm-blue-glow" cx="78%" cy="52%" r="48%">
                            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.44" />
                            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                          </radialGradient>
                        </defs>
                        <rect width="320" height="140" fill="url(#tdm-split-bg)" />
                        <rect width="320" height="140" fill="url(#tdm-red-glow)" />
                        <rect width="320" height="140" fill="url(#tdm-blue-glow)" />
                        <g stroke="rgba(226, 232, 240, 0.08)" strokeWidth="1">
                          <path d="M0 35H320M0 70H320M0 105H320M64 0V140M128 0V140M192 0V140M256 0V140" />
                        </g>
                        <path
                          d="M178 0L142 140"
                          stroke="rgba(226, 232, 240, 0.22)"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                        />
                        <g transform="translate(66 74)">
                          <polygon
                            points="0,-24 22,-14 22,8 0,24 -22,8 -22,-14"
                            fill="rgba(218, 70, 62, 0.22)"
                            stroke="#F87171"
                            strokeWidth="1.6"
                          />
                          <path
                            d="M-8 6L0 -10L8 6M-5 1H5"
                            fill="none"
                            stroke="#FEE2E2"
                            strokeWidth="2"
                            strokeLinecap="square"
                          />
                        </g>
                        <g transform="translate(254 74)">
                          <polygon
                            points="0,-24 22,-14 22,8 0,24 -22,8 -22,-14"
                            fill="rgba(59, 130, 246, 0.22)"
                            stroke="#60A5FA"
                            strokeWidth="1.6"
                          />
                          <path
                            d="M-7 -8H7M0 -8V10M-6 10H6"
                            fill="none"
                            stroke="#DBEAFE"
                            strokeWidth="2"
                            strokeLinecap="square"
                          />
                        </g>
                        <g transform="translate(160 74)">
                          <circle
                            r="20"
                            fill="rgba(11, 14, 20, 0.86)"
                            stroke="rgba(226, 232, 240, 0.28)"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M0 -27V-18M0 18V27M-27 0H-18M18 0H27"
                            stroke="rgba(226, 232, 240, 0.35)"
                            strokeWidth="1.5"
                            strokeLinecap="square"
                          />
                          <text
                            x="0"
                            y="5"
                            textAnchor="middle"
                            fill="#F8FAFC"
                            fontSize="13"
                            fontWeight="800"
                            fontFamily="monospace"
                            letterSpacing="1.5"
                          >
                            VS
                          </text>
                        </g>
                      </svg>
                      <div className="home-map-cover-scrim" aria-hidden="true" />
                      <span className="home-map-status-badge">
                        <span className="status-dot" aria-hidden="true" />
                        <span>{mode.statusLabel}</span>
                      </span>
                    </div>

                    <div className="home-map-body">
                      <div className="home-map-header">
                        <h2 className="home-map-title">{mode.name}</h2>
                        <div className="home-map-formats" aria-label="Uygun maç formatları">
                          {mode.formats.map((fmt) => {
                            const supportedOnAvm = isAvmSupportedMatchFormat(fmt);
                            return (
                              <span
                                key={fmt}
                                className={`home-map-format-badge${
                                  !supportedOnAvm ? ' is-format-upcoming' : ''
                                }`}
                                title={
                                  !supportedOnAvm
                                    ? 'AVM haritasında geçerli değil · Yeni haritalar için'
                                    : undefined
                                }
                              >
                                {fmt}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <p className="home-map-format-summary">
                        <UsersIcon size={14} className="home-map-summary-icon" />
                        <span>{mode.summary}</span>
                      </p>
                      {mode.formatNote && (
                        <p className="home-mode-format-note">{mode.formatNote}</p>
                      )}

                      <div className="home-map-specs">
                        {mode.specs.map((spec) => (
                          <div key={spec.label} className="home-map-spec">
                            <span className="home-map-spec-label">{spec.label}</span>
                            <span className="home-map-spec-value">{spec.value}</span>
                          </div>
                        ))}
                      </div>

                      <div className="home-map-actions">
                        <button
                          type="button"
                          className="btn btn-primary home-map-play-btn"
                          onClick={() => setActiveTab('play')}
                        >
                          <PlayIcon size={14} />
                          <span>Hemen Oyna</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary home-mode-create-btn"
                          disabled={isBusyAction}
                          onClick={handleOpenCreateModal}
                        >
                          <PlusIcon size={14} />
                          <span>Lobi Oluştur</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

                {UPCOMING_GAME_MODES.map((mode) => (
                  <article
                    key={mode.id}
                    className="home-map-card home-map-card--soon home-mode-card--soon"
                    aria-label={`${mode.name} — ${mode.badge}`}
                  >
                    <div className="home-map-soon-inner">
                      <span className="home-map-soon-eyebrow home-mode-soon-badge">
                        {mode.badge}
                      </span>
                      <h2 className="home-map-soon-title home-mode-soon-title">{mode.name}</h2>
                      <p className="home-mode-soon-desc">{mode.description}</p>
                    </div>
                  </article>
                ))}
              </div>

              <p className="home-maps-upcoming-note">
                Bayrak Taşıma ve Bomba Kurma modları sonraki güncellemelerde oynanabilir olacak.
              </p>
            </section>

            <aside className="home-col-hero" aria-hidden="true" />
          </>
        )}

        {activeTab === 'maps' && (
          <>
            <section
              className="tactical-card home-subview-main home-maps-panel"
              aria-label="Haritalar"
            >
              <div className="home-subview-head">
                <div className="home-subview-heading">
                  <p className="tactical-card-eyebrow">ARENA REHBERİ</p>
                  <h1 className="home-subview-title">HARİTALAR</h1>
                  <p className="home-subview-desc">
                    Aktif oynanabilir arena, uygun maç formatları ve taktik hat yapısı.
                  </p>
                </div>
                <button
                  type="button"
                  className="home-subview-back"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={13} />
                  <span>OYNA</span>
                </button>
              </div>

              <div className="home-maps-grid">
                {MAP_CATALOG.map((map) => (
                  <article
                    key={map.id}
                    className="home-map-card"
                    aria-label={`${map.name} haritası`}
                  >
                    <div className="home-map-cover">
                      <img
                        src={map.coverImage}
                        alt={map.coverAlt}
                        className="home-map-cover-img"
                      />
                      <div className="home-map-cover-scrim" aria-hidden="true" />
                      <span className="home-map-status-badge">
                        <span className="status-dot" aria-hidden="true" />
                        <span>{map.statusLabel}</span>
                      </span>
                    </div>

                    <div className="home-map-body">
                      <div className="home-map-header">
                        <h2 className="home-map-title">{map.name}</h2>
                        <div className="home-map-formats" aria-label="Uygun maç formatları">
                          {map.formats.map((fmt) => (
                            <span key={fmt} className="home-map-format-badge">
                              {fmt}
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="home-map-format-summary">
                        <UsersIcon size={14} className="home-map-summary-icon" />
                        <span>{map.playerSummary}</span>
                      </p>

                      <div className="home-map-specs">
                        {map.specs.map((spec) => (
                          <div key={spec.label} className="home-map-spec">
                            <span className="home-map-spec-label">{spec.label}</span>
                            <span className="home-map-spec-value">{spec.value}</span>
                          </div>
                        ))}
                      </div>

                      <div className="home-map-actions">
                        <button
                          type="button"
                          className="btn btn-primary home-map-play-btn"
                          onClick={() => setActiveTab('play')}
                        >
                          <PlayIcon size={14} />
                          <span>Hemen Oyna</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary home-map-poligon-btn"
                          onClick={onNavigatePoligon}
                        >
                          <TargetIcon size={15} />
                          <span>Poligonda Dene</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

                {(['upcoming-1', 'upcoming-2'] as const).map((slotId) => (
                  <article
                    key={slotId}
                    className="home-map-card home-map-card--soon"
                    aria-label="Yeni harita — Çok yakında"
                  >
                    <div className="home-map-soon-inner">
                      <span className="home-map-soon-eyebrow">YENİ HARİTA</span>
                      <span className="home-map-soon-title">Çok yakında</span>
                    </div>
                  </article>
                ))}
              </div>

              <p className="home-maps-upcoming-note">
                Yeni haritalar ve daha geniş maç formatları sonraki güncellemelerde eklenecek.
              </p>
            </section>

            <aside className="home-col-hero" aria-hidden="true" />
          </>
        )}

        {activeTab === 'leaderboard' && (
          <>
            <section
              className="tactical-card home-subview-main home-soon-panel"
              aria-label="Sıralama yakında"
            >
              <span className="home-soon-pill">YAKINDA</span>
              <h1 className="home-subview-title">SIRALAMA</h1>
              <p className="home-subview-desc">
                Küresel liderlik tablosu, sezon sıralaması ve oyuncu istatistikleri sonraki
                güncellemelerde eklenecek.
              </p>
              <div className="home-soon-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveTab('play')}
                >
                  <ArrowLeftIcon size={14} />
                  <span>OYNA Sekmesine Dön</span>
                </button>
              </div>
            </section>

            <aside className="home-col-hero" aria-hidden="true" />
          </>
        )}
      </main>

      <HowToPlayModal open={howToPlayOpen} onClose={() => setHowToPlayOpen(false)} />

      <EscSettingsModal
        open={settingsOpen}
        mode="home"
        settings={settings}
        onUpdateSettings={updateSettings}
        onResume={() => setSettingsOpen(false)}
      />

      <CreateLobbyModal
        open={createOpen}
        nickname={nickname}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateSubmit}
      />

      <PasswordPromptModal
        open={passwordTarget !== null}
        room={passwordTarget?.room ?? null}
        code={passwordTarget?.code ?? ''}
        onClose={() => setPasswordTarget(null)}
        onSubmit={handlePasswordSubmit}
      />
    </div>
  );
}
