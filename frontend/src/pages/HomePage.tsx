import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BOT_DIFFICULTIES,
  BOT_DIFFICULTY_CONFIG,
  DEFAULT_BOT_DIFFICULTY,
  DEFAULT_GAME_MODE,
  DEFAULT_MATCH_FORMAT,
  GAME_MODES,
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  MATCH_END_CONFIG,
  MATCH_FORMATS,
  VALIDATION,
  validateNickname,
  type BotDifficulty,
  type ErrorCode,
  type GameMode,
  type MatchEndCondition,
  type MatchFormat,
  type RoomSummary,
  type WeaponId,
} from '@breakshooter/shared';
import { BotDifficultyBadge } from '../components/BotBadge.tsx';
import { BrandMark } from '../components/BrandMark.tsx';
import { CarbonSceneBg } from '../components/CarbonSceneBg.tsx';
import { CreateLobbyModal } from '../components/CreateLobbyModal.tsx';
import { EscSettingsModal } from '../components/EscSettingsModal.tsx';
import { HowToPlayModal } from '../components/HowToPlayModal.tsx';
import {
  AlertIcon,
  BotIcon,
  HelpCircleIcon,
  LockIcon,
  PlusIcon,
  RefreshIcon,
  SettingsIcon,
  TargetIcon,
  UsersIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  ZapIcon,
} from '../components/Icons.tsx';
import { PasswordPromptModal } from '../components/PasswordPromptModal.tsx';
import { SegmentedControl } from '../components/SegmentedControl.tsx';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { extractRoomCodeInput } from '../utils/format.ts';

type RoomFilter = 'all' | 'waiting' | 'open';

const QUICK_MATCH_FORMAT_OPTIONS = MATCH_FORMATS.map((f) => ({ value: f, label: f }));
const GAME_MODE_OPTIONS = GAME_MODES.map((m) => ({
  value: m,
  label: GAME_MODE_LABELS[m],
  title: GAME_MODE_DESCRIPTIONS[m],
}));
const BOT_DIFFICULTY_OPTIONS = BOT_DIFFICULTIES.map((d) => ({
  value: d,
  label: BOT_DIFFICULTY_CONFIG[d].label,
}));

export function getRoomJoinActionState(room: RoomSummary): {
  hasBots: boolean;
  humanCount: number;
  botCount: number;
  canJoinAsPlayer: boolean;
  isSpectate: boolean;
  showBotJoinableHint: boolean;
} {
  const botCount = room.botCount ?? 0;
  const humanCount = room.humanCount ?? Math.max(0, room.playerCount - botCount);
  const hasBots = botCount > 0;
  const canJoinAsPlayer = humanCount < room.maxPlayers;
  const isSpectate = !canJoinAsPlayer;
  const showBotJoinableHint = room.status !== 'waiting' && hasBots && canJoinAsPlayer;
  return {
    hasBots,
    humanCount,
    botCount,
    canJoinAsPlayer,
    isSpectate,
    showBotJoinableHint,
  };
}

interface HomePageProps {
  nickname: string;
  preferredWeapon: WeaponId;
  onNicknameChange: (next: string) => void;
  onNavigateRoom: (code: string) => void;
  onNavigatePoligon: () => void;
}

export function HomePage({
  nickname,
  preferredWeapon,
  onNicknameChange,
  onNavigateRoom,
  onNavigatePoligon,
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

  const [nickError, setNickError] = useState<string | null>(null);
  const [quickMatchFormat, setQuickMatchFormat] = useState<MatchFormat>(DEFAULT_MATCH_FORMAT);
  const [quickMatching, setQuickMatching] = useState(false);
  const [quickMatchNotice, setQuickMatchNotice] = useState<string | null>(null);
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

  const handleCloseHowToPlay = () => {
    setHowToPlayOpen(false);
  };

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

  const ensureValidNickname = (): string | null => {
    const check = validateNickname(nickname);
    if (!check.valid) {
      setNickError(check.error ?? 'Kullanıcı adı 2–16 karakter arasında olmalıdır.');
      nickInputRef.current?.focus();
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
      format: quickMatchFormat,
      weaponId: preferredWeapon,
    });
    setQuickMatching(false);

    if (res.ok) {
      pushToast('Uygun açık odaya katıldın!', 'success');
      onNavigateRoom(res.data.room.code);
      return;
    }

    if (res.error.code === 'NO_AVAILABLE_ROOM') {
      const msg =
        res.error.message ||
        `${quickMatchFormat} için şu an uygun açık oda bulunamadı. Yeni bir lobi oluşturabilirsin.`;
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

    setQuickMatchNotice(null);
    setCreatingBotMatch(true);
    const res = await createBotMatch({
      nickname: validNick,
      format: botFormat,
      gameMode: botGameMode,
      botDifficulty,
      weaponId: botGameMode === 'shotgun_only' ? 'shotgun' : preferredWeapon,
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
          setCodeError('Bu oda bulunamadı veya kapatıldı.');
          pushToast('Bu oda bulunamadı veya kapatıldı.', 'danger');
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
    });
    setJoiningCode(null);

    if (res.ok) {
      onNavigateRoom(res.data.room.code);
      return;
    }

    if (res.error.code === 'INVALID_PASSWORD') {
      setPasswordTarget({ code: summary.code, room: summary });
    } else if (res.error.code === 'ROOM_NOT_FOUND') {
      pushToast('Bu oda bulunamadı veya kapatıldı.', 'danger');
      void refreshRooms();
    } else if (res.error.code === 'ROOM_FULL' || res.error.code === 'TEAM_FULL') {
      pushToast(
        'Bu takım dolu. Diğer takıma geçebilir veya izleyici olarak katılabilirsin.',
        'warning'
      );
    } else {
      pushToast(res.error.message, 'danger');
    }
  };

  const handleJoinByCode = async (e: FormEvent) => {
    e.preventDefault();
    const extracted = extractRoomCodeInput(codeInput);
    if (extracted.length !== VALIDATION.roomCodeLength) {
      setCodeError(`Oda kodu ${VALIDATION.roomCodeLength} karakter olmalıdır.`);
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
    });

    if (res.ok) {
      const targetCode = res.data.room.code;
      setPasswordTarget(null);
      onNavigateRoom(targetCode);
      return { ok: true };
    }

    if (res.error.code === 'ROOM_NOT_FOUND') {
      setPasswordTarget(null);
      pushToast('Bu oda bulunamadı veya kapatıldı.', 'danger');
      void refreshRooms();
    }

    return { ok: false, errorCode: res.error.code, message: res.error.message };
  };

  return (
    <div className="app-shell carbon-shell carbon-shell--home">
      <CarbonSceneBg />
      <header className="top-header">
        <BrandMark />

        <div className="top-header-right">
          {connectionStatus === 'connected' ? (
            <span className="badge badge-success tabular-nums" title="Sunucu bağlantısı aktif">
              <span className="status-dot" />
              Bağlı{pingMs !== null ? ` · ${pingMs} ms` : ''}
            </span>
          ) : connectionStatus === 'connecting' ? (
            <span className="badge badge-warning">
              <span className="status-dot" />
              Bağlanıyor...
            </span>
          ) : (
            <span className="badge badge-danger">
              <span className="status-dot" />
              Çevrimdışı
            </span>
          )}

          {connectionStatus === 'connected' && onlineCount !== null && (
            <span
              className="badge badge-online tabular-nums"
              title={`Şu an ${onlineCount} çevrimiçi oyuncu`}
              aria-label={`Şu an ${onlineCount} çevrimiçi oyuncu`}
            >
              <UsersIcon size={12} className="badge-online-icon" />
              {onlineCount} çevrimiçi
            </span>
          )}

          <button
            ref={howToPlayBtnRef}
            type="button"
            className="btn-how-to-play"
            aria-haspopup="dialog"
            aria-expanded={howToPlayOpen}
            onClick={() => setHowToPlayOpen(true)}
          >
            <HelpCircleIcon size={14} />
            <span>Nasıl Oynanır</span>
          </button>

          <button
            ref={settingsBtnRef}
            type="button"
            className="btn-settings"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon size={14} />
            <span>Ayarlar</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={settings.muted ? 'Sesi aç' : 'Sesi kapat'}
            title={settings.muted ? 'Sesi aç (M)' : 'Sesi kapat (M)'}
          >
            {settings.muted ? <VolumeOffIcon /> : <VolumeOnIcon />}
          </button>
        </div>
      </header>

      <main className="home-main">
        {/* Sol Panel: Oyuncu Kimliği, Hızlı Maç ve Botlarla Oyna */}
        <section className="panel identity-card" aria-label="Oyuncu kimliği ve hızlı maç">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <p className="section-eyebrow">Oyuncu Kimliği</p>
            <div className="identity-subtitle">
              3D Pixel-Art AVM arenasına hesap açmadan saniyeler içinde gir.
            </div>
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="nickname-input" className="field-label">
                Kullanıcı Adı
              </label>
              <span className="field-optional tabular-nums">
                {nickname.trim().length}/{VALIDATION.nicknameMaxLength}
              </span>
            </div>
            <input
              ref={nickInputRef}
              id="nickname-input"
              type="text"
              className={`input${nickError ? ' input-error' : ''}`}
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
                  setNickError(check.error ?? 'Kullanıcı adı 2–16 karakter arasında olmalıdır.');
                } else {
                  setNickError(null);
                  if (check.value !== nickname) onNicknameChange(check.value);
                }
              }}
            />
            {nickError ? (
              <div className="field-error" role="alert">
                <AlertIcon />
                <span>{nickError}</span>
              </div>
            ) : nickValidation.valid ? (
              <span className="field-hint field-hint-success">
                2–16 karakter · kaydedildi
              </span>
            ) : (
              <span className="field-hint">
                2–16 karakter; harf, rakam, boşluk, &quot;_&quot; ve &quot;-&quot;
              </span>
            )}
          </div>

          {/* Breakball tarzı Hızlı Maç Kutusu */}
          <div className="quick-match-box">
            <div className="quick-match-head">
              <span className="section-eyebrow">Hızlı Maç</span>
              <span className="quick-match-hint">Uygun açık odaya gir</span>
            </div>
            <SegmentedControl
              ariaLabel="Hızlı Maç Formatı"
              compact
              options={QUICK_MATCH_FORMAT_OPTIONS}
              value={quickMatchFormat}
              onChange={(nextFormat) => {
                setQuickMatchFormat(nextFormat);
                if (quickMatchNotice) setQuickMatchNotice(null);
              }}
              disabled={isBusyAction}
            />
            <button
              type="button"
              className="btn btn-primary btn-lg btn-full"
              disabled={isBusyAction}
              onClick={() => void handleQuickMatch()}
            >
              {quickMatching ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Eşleşiyor...
                </>
              ) : (
                <>
                  <ZapIcon size={16} />
                  Hızlı Maç
                </>
              )}
            </button>
            {quickMatchNotice && (
              <div className="quick-match-notice" role="status" aria-live="polite">
                <AlertIcon size={14} />
                <span>{quickMatchNotice}</span>
              </div>
            )}
          </div>

          {/* v1.0.0: Tek Tıkla Botlarla Oyna */}
          <div className="bot-match-box">
            <div className="bot-match-head">
              <span className="section-eyebrow">Botlarla Oyna</span>
              <span className="bot-match-hint">Tek tıkla hemen maça gir</span>
            </div>
            <div className="bot-match-controls">
              <SegmentedControl
                ariaLabel="Bot Maçı Formatı"
                compact
                options={QUICK_MATCH_FORMAT_OPTIONS}
                value={botFormat}
                onChange={setBotFormat}
                disabled={isBusyAction}
              />
              <SegmentedControl
                ariaLabel="Bot Maçı Oyun Modu"
                compact
                options={GAME_MODE_OPTIONS}
                value={botGameMode}
                onChange={setBotGameMode}
                disabled={isBusyAction}
              />
              {botGameMode === 'shotgun_only' && (
                <span className="bot-mode-note">{GAME_MODE_DESCRIPTIONS.shotgun_only}</span>
              )}
              <SegmentedControl
                ariaLabel="Bot Zorluğu"
                compact
                options={BOT_DIFFICULTY_OPTIONS}
                value={botDifficulty}
                onChange={setBotDifficulty}
                disabled={isBusyAction}
              />
            </div>
            <button
              type="button"
              className="btn btn-bot-play btn-full"
              disabled={isBusyAction}
              onClick={() => void handlePlayWithBots()}
            >
              {creatingBotMatch ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Bot maçı hazırlanıyor...
                </>
              ) : (
                <>
                  <BotIcon size={16} />
                  Botlarla Oyna
                </>
              )}
            </button>
            <span className="bot-match-note">
              Şifresiz açılır · Davet linkiyle gelen arkadaşın bir botun yerini alır.
            </span>
          </div>
        </section>

        {/* Sağ Sütun: Üstte İnce Aksiyon Çubuğu, hemen altında Açık Odalar (3D AVM sahnesi altta nefes alır) */}
        <div className="home-right-col">
          <section
            className="panel home-utility-bar"
            aria-label="Lobi oluşturma, poligon ve oda kodu ile katılım"
          >
            <div className="home-utility-main">
              <div className="home-utility-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isBusyAction}
                  onClick={handleOpenCreateModal}
                >
                  <PlusIcon size={15} />
                  Lobi Oluştur
                </button>

                <button
                  type="button"
                  className="btn btn-info"
                  onClick={onNavigatePoligon}
                >
                  <TargetIcon size={15} />
                  Poligon Antrenman
                </button>
              </div>

              <div className="home-utility-vdivider" aria-hidden="true" />

              <form onSubmit={handleJoinByCode} className="home-utility-join">
                <label htmlFor="join-code-input" className="home-utility-join-label">
                  Oda Kodu ile Katıl
                </label>
                <div className="join-code-row home-utility-join-row">
                  <input
                    id="join-code-input"
                    type="text"
                    className={`input input-code${codeError ? ' input-error' : ''}`}
                    placeholder="A7K9P2"
                    aria-describedby="join-code-feedback"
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
                    className="btn btn-secondary"
                    disabled={isBusyAction}
                  >
                    {joiningCode && joiningCode === codeInput ? (
                      <span className="spinner" aria-hidden="true" />
                    ) : (
                      'Katıl'
                    )}
                  </button>
                </div>
              </form>
            </div>

            <div id="join-code-feedback" className="home-utility-feedback">
              {codeError ? (
                <div className="field-error" role="alert">
                  <AlertIcon size={14} />
                  <span>{codeError}</span>
                </div>
              ) : (
                <span className="field-hint">
                  6 haneli kodu yaz veya /room/KOD davet linkini yapıştır.
                </span>
              )}
            </div>
          </section>

          <section className="panel rooms-panel" aria-label="Açık odalar listesi">
            <div className="panel-header" style={{ flexWrap: 'wrap' }}>
              <h2 className="panel-title">
                <span>Açık Odalar</span>
                <span className="badge badge-muted tabular-nums">{rooms.length}</span>
              </h2>

              <div className="filter-pills" role="tablist" aria-label="Oda filtresi">
                {(
                  [
                    { id: 'all', label: 'Tümü' },
                    { id: 'waiting', label: 'Bekliyor' },
                    { id: 'open', label: 'Şifresiz' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === item.id}
                    className={`filter-pill${filter === item.id ? ' active' : ''}`}
                    onClick={() => setFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rooms-list-body">
              {connectionStatus === 'disconnected' && !roomsLoaded ? (
                <div className="empty-state">
                  <div className="empty-state-icon" style={{ color: 'var(--status-danger)' }}>
                    <AlertIcon size={24} />
                  </div>
                  <h3>Sunucuya bağlanılamadı</h3>
                  <p>
                    Bağlantı otomatik olarak yeniden deneniyor. İstersen hemen tekrar
                    deneyebilirsin.
                  </p>
                  <div className="empty-state-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={reconnectNow}
                    >
                      <RefreshIcon />
                      Tekrar Dene
                    </button>
                  </div>
                </div>
              ) : !roomsLoaded ? (
                <>
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                </>
              ) : filteredRooms.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <TargetIcon size={24} />
                  </div>
                  <h3>
                    {rooms.length === 0 ? 'Şu an açık oda yok' : 'Bu filtreye uygun oda yok'}
                  </h3>
                  <p>
                    {rooms.length === 0
                      ? 'İlk lobiyi oluştur ve davet linkini arkadaşlarınla paylaş.'
                      : 'Diğer filtreleri kontrol edebilir veya yeni bir lobi oluşturabilirsin.'}
                  </p>
                  <div className="empty-state-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleOpenCreateModal}
                    >
                      <PlusIcon size={14} />
                      Lobi Oluştur
                    </button>
                  </div>
                </div>
              ) : (
                filteredRooms.map((room) => {
                  const {
                    hasBots,
                    humanCount,
                    botCount,
                    isSpectate,
                    showBotJoinableHint,
                  } = getRoomJoinActionState(room);
                  const isBusy = joiningCode === room.code;
                  const endCfg = MATCH_END_CONFIG[room.endCondition];

                  return (
                    <div key={room.code} className="room-row">
                      <div className="room-row-info">
                        <div className="room-row-title">
                          <span className="room-row-name">{room.name}</span>
                          {room.hasPassword && (
                            <span
                              title="Şifreli oda"
                              style={{ color: 'var(--status-warning)', display: 'inline-flex' }}
                            >
                              <LockIcon size={14} />
                            </span>
                          )}
                        </div>
                        <div className="room-row-sub">
                          <span className="room-code-mini">#{room.code}</span>
                          <span>·</span>
                          <span>Host: {room.hostName || '—'}</span>
                          {showBotJoinableHint && (
                            <>
                              <span>·</span>
                              <span className="room-bot-joinable">Bot yerine katılınabilir</span>
                            </>
                          )}
                          {room.spectatorCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">{room.spectatorCount} izleyici</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="room-row-meta">
                        <span className="badge badge-format">{room.format}</span>
                        <span className="badge badge-muted" title={endCfg.label}>
                          {endCfg.shortLabel}
                        </span>
                        {room.gameMode === 'shotgun_only' && (
                          <span
                            className="badge-destructive-mode"
                            title="Yıkıcı Mod · Sadece Pompalı"
                          >
                            Yıkıcı Mod
                          </span>
                        )}
                        {hasBots && <BotDifficultyBadge difficulty={room.botDifficulty} />}
                        <span className="room-capacity tabular-nums">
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
                        {room.status === 'waiting' ? (
                          <span className="badge badge-success">
                            <span className="status-dot" />
                            Bekliyor
                          </span>
                        ) : (
                          <span className="badge badge-warning">
                            <span className="status-dot" />
                            Oyunda
                          </span>
                        )}
                      </div>

                      <div>
                        <button
                          type="button"
                          className={`btn btn-sm ${isSpectate ? 'btn-secondary' : 'btn-primary'}`}
                          title={
                            showBotJoinableHint
                              ? 'Bir botun yerine doğrudan maça katıl'
                              : undefined
                          }
                          disabled={isBusyAction}
                          onClick={() => void attemptJoinRoom(room.code, room)}
                        >
                          {isBusy && <span className="spinner" aria-hidden="true" />}
                          {isSpectate ? 'İzle' : 'Katıl'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>

      <HowToPlayModal open={howToPlayOpen} onClose={handleCloseHowToPlay} />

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
