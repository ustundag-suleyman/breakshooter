import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  DEFAULT_GAME_MODE,
  DEFAULT_OPERATOR_ID,
  FORMAT_TEAM_CAPACITY,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  WEAPONS,
  getFirearmAdsZoomFactor,
  type EquipmentSlot,
  type GameMode,
  type MatchEndedEvent,
  type MatchKillFeedEvent,
  type MatchSnapshot,
  type OperatorId,
  type PlayerMatchStat,
  type RoomState,
  type TeamId,
  type WeaponId,
} from '@breakshooter/shared';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  GameEngine,
  type EngineSessionMode,
  type FloatingDamageEvent,
  type HudTelemetry,
} from '../game/GameEngine.ts';
import { computeKdRatio, sortMatchStatsAndPickMvp } from '../game/equipment.ts';
import { useDeviceInputMode } from '../utils/device.ts';
import { DeathOverlay } from './DeathOverlay.tsx';
import { DeployOverlay } from './DeployOverlay.tsx';
import { EscSettingsModal } from './EscSettingsModal.tsx';
import { MatchEndOverlay } from './MatchEndOverlay.tsx';
import { MatchHud } from './MatchHud.tsx';
import { ScoreboardOverlay } from './ScoreboardOverlay.tsx';
import { TabletTouchControls } from './TabletTouchControls.tsx';

interface GameViewProps {
  mode: EngineSessionMode;
  room?: RoomState;
  localPlayerId: string;
  initialWeaponId: WeaponId;
  initialOperatorId?: OperatorId;
  onExit: () => void;
}

const MAX_FLOATING_DAMAGES = 6;
const FLOATING_DAMAGE_TTL_MS = 680;
const HEAL_TOAST_TTL_MS = 760;

export function resolveGameEscapeAction(state: {
  isMatchEnded: boolean;
  escOpen: boolean;
  pointerLocked: boolean;
  repeat: boolean;
}): 'none' | 'open' | 'resume' {
  if (state.repeat || state.isMatchEnded) return 'none';
  if (state.escOpen) return 'resume';
  if (!state.pointerLocked) return 'open';
  return 'none';
}

export function pickMidMatchJoinTeam(room: RoomState | undefined): TeamId | null {
  if (!room || (room.status !== 'playing' && room.status !== 'overtime')) {
    return null;
  }
  const maxPerTeam = FORMAT_TEAM_CAPACITY[room.format];
  const redPlayers = room.players.filter((p) => p.role === 'red');
  const bluePlayers = room.players.filter((p) => p.role === 'blue');
  const redHasEmpty = redPlayers.length < maxPerTeam;
  const blueHasEmpty = bluePlayers.length < maxPerTeam;
  const redHasBot = redPlayers.some((p) => p.isBot);
  const blueHasBot = bluePlayers.some((p) => p.isBot);
  const redJoinable = redHasEmpty || redHasBot;
  const blueJoinable = blueHasEmpty || blueHasBot;

  if (!redJoinable && !blueJoinable) return null;
  if (redJoinable && !blueJoinable) return 'red';
  if (blueJoinable && !redJoinable) return 'blue';
  if (redHasEmpty !== blueHasEmpty) return redHasEmpty ? 'red' : 'blue';

  const redHumans = redPlayers.filter((p) => !p.isBot).length;
  const blueHumans = bluePlayers.filter((p) => !p.isBot).length;
  return redHumans <= blueHumans ? 'red' : 'blue';
}

function createInitialHud(
  mode: EngineSessionMode,
  weaponId: WeaponId,
  gameMode: GameMode = DEFAULT_GAME_MODE
): HudTelemetry {
  const effectiveWeaponId: WeaponId =
    mode === 'multiplayer' && gameMode === 'shotgun_only' ? 'shotgun' : weaponId;
  const cfg = WEAPONS[effectiveWeaponId];
  return {
    mode,
    gameMode: mode === 'multiplayer' ? gameMode : 'standard',
    fps: 60,
    hp: PLAYER_PHYSICS.maxHp,
    maxHp: PLAYER_PHYSICS.maxHp,
    isAlive: mode === 'poligon',
    awaitingDeploy: mode === 'multiplayer',
    deployRemainingMs: 5000,
    respawnRemainingMs: 0,
    isCrouching: false,
    isGrounded: true,
    isSlowWalking: false,
    isSpectator: false,
    spectatingName: null,
    spectatingIsBot: false,
    weaponId: effectiveWeaponId,
    pendingWeaponId: effectiveWeaponId,
    activeSlot: 'primary',
    grenades: mode === 'multiplayer' && gameMode === 'shotgun_only' ? 0 : GRENADE_CONFIG.maxCarry,
    healCharges: HEAL_INJECTOR_CONFIG.maxCarry,
    isHealing: false,
    healProgress: 0,
    healCornerOpacity: 0,
    healToastSeq: 0,
    healToastAmount: 0,
    adsBlend: 0,
    activeAdsZoomFactor: getFirearmAdsZoomFactor(effectiveWeaponId, 'primary'),
    meleeSwingActive: false,
    ammo: cfg.magazineSize,
    maxAmmo: cfg.magazineSize,
    reserveAmmo: cfg.reserveAmmo,
    pistolAmmo: PISTOL_CONFIG.magazineSize,
    pistolMaxAmmo: PISTOL_CONFIG.magazineSize,
    pistolReserveAmmo: PISTOL_CONFIG.reserveAmmo,
    isReloading: false,
    reloadProgress: 0,
    spawnProtected: false,
    spawnProtectionRemainingMs: 0,
    crosshairSpreadPx: 0,
    hitmarkerKind: 'none',
    hitmarkerIsHeadshot: false,
    hitmarkerSeq: 0,
    damageIndicatorAngleRad: null,
    damageIndicatorOpacity: 0,
    damageCornerOpacity: 0,
    deathFallActive: false,
    deathFallProgress: 0,
    deathFallVignetteOpacity: 0,
    lastDeath: null,
    poligonKills: 0,
    poligonLastDamageText: null,
    poligonLastDamageIsHeadshot: false,
    scoreRed: 0,
    scoreBlue: 0,
    remainingSeconds: null,
    elapsedSeconds: 0,
    isOvertime: false,
    targetKills: null,
  };
}

export function GameView({
  mode,
  room,
  localPlayerId,
  initialWeaponId,
  initialOperatorId = DEFAULT_OPERATOR_ID,
  onExit,
}: GameViewProps) {
  const { settings, audioEngine, updateSettings } = useSettings();
  const {
    pingMs,
    matchEnded,
    latestSnapshotRef,
    getServerClockOffsetMs,
    subscribeMatchEvents,
    setRole,
    deployPlayer,
    selectMatchWeapon,
    returnToLobby,
    sendInput,
    sendShoot,
    sendReload,
    sendSwitchSlot,
    sendMelee,
    sendThrowGrenade,
    sendHeal,
  } = useSocket();
  const { pushToast } = useToast();
  const deviceMode = useDeviceInputMode();
  const isTablet = deviceMode === 'tablet';
  const isPhone = deviceMode === 'phone';

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pointerLockedRef = useRef(false);
  const programmaticUnlockRef = useRef(false);

  const handleMinimapCanvasRef = useCallback((el: HTMLCanvasElement | null) => {
    minimapCanvasRef.current = el;
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  const activeTimersRef = useRef<Set<number>>(new Set());
  const lastHealToastSeqRef = useRef(0);

  const initialGameMode: GameMode =
    mode === 'multiplayer' ? (room?.gameMode ?? DEFAULT_GAME_MODE) : 'standard';

  const [hud, setHud] = useState<HudTelemetry>(() =>
    createInitialHud(mode, initialWeaponId, initialGameMode)
  );
  const [healToast, setHealToast] = useState<{ id: number; amount: number } | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [escOpen, setEscOpen] = useState(false);
  const [tabHeld, setTabHeld] = useState(false);
  const [tabletScoreboardOpen, setTabletScoreboardOpen] = useState(false);
  const [tabletCrouching, setTabletCrouching] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [deploying, setDeploying] = useState(false);
  const [joiningMidMatch, setJoiningMidMatch] = useState(false);
  const [returningToLobby, setReturningToLobby] = useState(false);
  const [killFeed, setKillFeed] = useState<MatchKillFeedEvent[]>([]);
  const [floatingDamages, setFloatingDamages] = useState<FloatingDamageEvent[]>([]);
  const [overtimeBanner, setOvertimeBanner] = useState(false);
  const [scoreboardSnap, setScoreboardSnap] = useState<MatchSnapshot | null>(
    () => latestSnapshotRef.current
  );

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      activeTimersRef.current.delete(id);
      fn();
    }, ms);
    activeTimersRef.current.add(id);
    return id;
  }, []);

  useEffect(() => {
    const timers = activeTimersRef.current;
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen?.();
        if (req && typeof req.catch === 'function') {
          req.catch(() => {});
        }
      } else {
        const exit = document.exitFullscreen?.();
        if (exit && typeof exit.catch === 'function') {
          exit.catch(() => {});
        }
      }
    } catch {
      // Ignore fullscreen rejection
    }
  }, []);

  const handleOpenMenu = useCallback(() => {
    if (pointerLockedRef.current) {
      programmaticUnlockRef.current = true;
      engineRef.current?.exitPointerLock();
    }
    setTabletScoreboardOpen(false);
    setEscOpen(true);
  }, []);

  // Maç sonu verisi (socket olayı veya oda status='finished' yedek özeti — MVP + hasar + K/D dahil)
  const effectiveMatchEnded = useMemo<MatchEndedEvent | null>(() => {
    if (mode !== 'multiplayer') return null;
    if (matchEnded) return matchEnded;
    if (room?.status === 'finished') {
      const snap = latestSnapshotRef.current;
      const scoreRed = snap?.scoreRed ?? 0;
      const scoreBlue = snap?.scoreBlue ?? 0;
      const winnerTeam = scoreRed >= scoreBlue ? 'red' : 'blue';
      const rawStats: PlayerMatchStat[] = (snap?.players ?? []).map((p) => ({
        id: p.id,
        nickname: p.nickname,
        team: p.team,
        isBot: Boolean(p.isBot),
        kills: p.kills,
        deaths: p.deaths,
        damageDealt: Math.round(p.damageDealt ?? 0),
        kdRatio: computeKdRatio(p.kills, p.deaths),
        ping: p.ping,
      }));
      const { sorted, mvp } = sortMatchStatsAndPickMvp(rawStats, winnerTeam);
      return {
        winnerTeam,
        isOvertimeWin: Boolean(snap?.isOvertime),
        scoreRed,
        scoreBlue,
        durationSeconds: Math.round(snap?.elapsedSeconds ?? 0),
        format: room.format,
        endCondition: room.endCondition,
        gameMode: room.gameMode,
        mvp,
        afkHostTimeoutSeconds: AFK_HOST_TIMEOUT_SECONDS,
        stats: sorted,
      };
    }
    return null;
  }, [mode, matchEnded, room, latestSnapshotRef]);

  const isHost = mode === 'multiplayer' && Boolean(room && room.hostId === localPlayerId);
  const isMatchEnded = effectiveMatchEnded !== null;
  const midMatchJoinTeam = useMemo(
    () =>
      mode === 'multiplayer' && hud.isSpectator && !isMatchEnded
        ? pickMidMatchJoinTeam(room)
        : null,
    [mode, hud.isSpectator, isMatchEnded, room]
  );
  const showDeployOverlay =
    mode === 'multiplayer' && !isMatchEnded && !hud.isSpectator && hud.awaitingDeploy;
  // v0.4 (#9): DeathOverlay 0.75 sn 1P yere düşme animasyonu tamamlandıktan sonra açılır
  const showDeathOverlay =
    mode === 'multiplayer' &&
    !isMatchEnded &&
    !hud.isSpectator &&
    !hud.awaitingDeploy &&
    !hud.isAlive &&
    !hud.deathFallActive;

  const isOverlayBlockingInput =
    escOpen || isMatchEnded || showDeployOverlay || showDeathOverlay;

  const scoreboardVisible =
    mode === 'multiplayer' && !isMatchEnded && (tabHeld || (isTablet && tabletScoreboardOpen));

  const showMinimap =
    !escOpen &&
    !isMatchEnded &&
    !scoreboardVisible &&
    !showDeployOverlay &&
    !showDeathOverlay &&
    !hud.deathFallActive &&
    (mode === 'poligon' || hud.isSpectator || (hud.isAlive && !hud.awaitingDeploy));

  // Saf Three.js motorunu başlat ve temizle
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new GameEngine({
      container: host,
      mode,
      gameMode: initialGameMode,
      localPlayerId,
      initialWeaponId:
        initialGameMode === 'shotgun_only' && mode === 'multiplayer'
          ? 'shotgun'
          : initialWeaponId,
      initialOperatorId,
      settings,
      audio: audioEngine,
      initialSnapshot: mode === 'multiplayer' ? latestSnapshotRef.current : null,
      callbacks: {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          if (
            nextHud.healToastSeq > lastHealToastSeqRef.current &&
            nextHud.healToastAmount > 0
          ) {
            const seq = nextHud.healToastSeq;
            lastHealToastSeqRef.current = seq;
            setHealToast({ id: seq, amount: nextHud.healToastAmount });
            scheduleTimeout(() => {
              setHealToast((cur) => (cur?.id === seq ? null : cur));
            }, HEAL_TOAST_TTL_MS);
          }
        },
        onFloatingDamage: (dmgEvent) => {
          setFloatingDamages((prev) => [...prev, dmgEvent].slice(-MAX_FLOATING_DAMAGES));
          scheduleTimeout(() => {
            setFloatingDamages((prev) => prev.filter((item) => item.id !== dmgEvent.id));
          }, FLOATING_DAMAGE_TTL_MS);
        },
        onPointerLockChange: (locked) => {
          const prevLocked = pointerLockedRef.current;
          pointerLockedRef.current = locked;
          setPointerLocked(locked);
          if (locked) {
            setEscOpen(false);
          } else if (prevLocked && !programmaticUnlockRef.current) {
            setEscOpen(true);
          }
          programmaticUnlockRef.current = false;
        },
        onSendInput: mode === 'multiplayer' ? sendInput : undefined,
        onSendShoot: mode === 'multiplayer' ? sendShoot : undefined,
        onSendReload: mode === 'multiplayer' ? sendReload : undefined,
        onSendSwitchSlot: mode === 'multiplayer' ? sendSwitchSlot : undefined,
        onSendMelee: mode === 'multiplayer' ? sendMelee : undefined,
        onSendThrowGrenade: mode === 'multiplayer' ? sendThrowGrenade : undefined,
        onSendHeal:
          mode === 'multiplayer'
            ? (onResult) => {
                sendHeal((res) => {
                  onResult?.(res.ok);
                });
              }
            : undefined,
        getServerClockOffsetMs,
      },
    });

    engineRef.current = engine;
    engine.setMinimapCanvas(minimapCanvasRef.current);

    return () => {
      engine.dispose();
      engineRef.current = null;
      pointerLockedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, localPlayerId]);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setTouchMode(isTablet);
    if (!isTablet) {
      setTabletScoreboardOpen(false);
      setTabletCrouching(false);
      engineRef.current?.setTouchCrouch(false);
      engineRef.current?.setTouchAds(false);
    }
  }, [isTablet]);

  useEffect(() => {
    if (!hud.isAlive || isMatchEnded) {
      setTabletCrouching(false);
      engineRef.current?.setTouchCrouch(false);
      engineRef.current?.setTouchAds(false);
    }
  }, [hud.isAlive, isMatchEnded]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setInputBlocked(isOverlayBlockingInput);

    if (
      (showDeployOverlay || showDeathOverlay || isMatchEnded) &&
      pointerLockedRef.current
    ) {
      programmaticUnlockRef.current = true;
      engine.exitPointerLock();
    }
  }, [isOverlayBlockingInput, showDeployOverlay, showDeathOverlay, isMatchEnded]);

  useEffect(() => {
    if (mode !== 'multiplayer') return;

    const unsubscribe = subscribeMatchEvents({
      onSnapshot: (snapshot) => {
        engineRef.current?.handleSnapshot(snapshot);
        if (tabHeld || tabletScoreboardOpen) {
          setScoreboardSnap(snapshot);
        }
      },
      onShot: (event) => {
        engineRef.current?.handleShotEvent(event);
      },
      onMelee: (event) => {
        engineRef.current?.handleMeleeEvent(event);
      },
      onGrenadeExplode: (event) => {
        engineRef.current?.handleGrenadeExplode(event);
      },
      onHeal: (event) => {
        engineRef.current?.handleHealEvent(event);
      },
      onHitConfirm: (event) => {
        engineRef.current?.handleHitConfirm(event);
      },
      onDamageTaken: (event) => {
        engineRef.current?.handleDamageTaken(event);
      },
      onKillFeed: (event) => {
        setKillFeed((prev) => [event, ...prev].slice(0, 4));
        scheduleTimeout(() => {
          setKillFeed((prev) => prev.filter((item) => item.id !== event.id));
        }, 5000);
      },
      onOvertime: () => {
        engineRef.current?.handleOvertime();
        setOvertimeBanner(true);
        scheduleTimeout(() => setOvertimeBanner(false), 1800);
      },
      onEnded: (ended) => {
        const myTeam = room?.players.find((p) => p.id === localPlayerId)?.role;
        audioEngine.playMatchEnd(myTeam === ended.winnerTeam);
        setEscOpen(false);
        setTabHeld(false);
        setTabletScoreboardOpen(false);
      },
    });

    return unsubscribe;
  }, [
    mode,
    subscribeMatchEvents,
    tabHeld,
    tabletScoreboardOpen,
    audioEngine,
    room,
    localPlayerId,
    scheduleTimeout,
  ]);

  const effectiveGameMode: GameMode =
    mode === 'multiplayer' ? (room?.gameMode ?? hud.gameMode ?? DEFAULT_GAME_MODE) : 'standard';

  const handleSelectWeapon = useCallback(
    async (weaponId: WeaponId) => {
      if (mode === 'poligon') {
        engineRef.current?.setPoligonWeapon(weaponId);
        return;
      }
      if (effectiveGameMode === 'shotgun_only' && weaponId !== 'shotgun') {
        return;
      }
      const res = await selectMatchWeapon(weaponId);
      if (!res.ok) {
        pushToast(res.error.message, 'warning');
      }
    },
    [mode, effectiveGameMode, selectMatchWeapon, pushToast]
  );

  const handleSelectSlot = useCallback((slot: EquipmentSlot) => {
    engineRef.current?.switchSlot(slot);
  }, []);

  const handleDeploy = useCallback(async () => {
    if (deploying) return;
    setDeploying(true);
    audioEngine.unlock();
    if (!isTablet && !isPhone) {
      engineRef.current?.requestPointerLock();
    }
    const res = await deployPlayer(hud.pendingWeaponId);
    setDeploying(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  }, [deploying, audioEngine, isTablet, isPhone, deployPlayer, hud.pendingWeaponId, pushToast]);

  const handleResume = useCallback(() => {
    setEscOpen(false);
    if (!isTablet && !isPhone && !showDeployOverlay && !showDeathOverlay && !isMatchEnded) {
      engineRef.current?.requestPointerLock();
    }
  }, [isTablet, isPhone, showDeployOverlay, showDeathOverlay, isMatchEnded]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab' && mode === 'multiplayer' && !isMatchEnded) {
        e.preventDefault();
        setTabHeld(true);
        setScoreboardSnap(latestSnapshotRef.current);
        return;
      }

      if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      // v0.9.1 Tek Kaynaklı Escape Kapanışı: EscSettingsModal closeOnEscape={false} ile çakışma olmaz
      if (e.code === 'Escape' && !isMatchEnded) {
        const action = resolveGameEscapeAction({
          isMatchEnded,
          escOpen,
          pointerLocked: pointerLockedRef.current,
          repeat: e.repeat,
        });
        if (action === 'resume') {
          e.preventDefault();
          handleResume();
        } else if (action === 'open') {
          e.preventDefault();
          setEscOpen(true);
        }
        return;
      }

      if ((showDeployOverlay || showDeathOverlay) && !escOpen) {
        if (e.code === 'Digit1' || e.key === '1') {
          void handleSelectWeapon('shotgun');
        } else if ((e.code === 'Digit2' || e.key === '2') && effectiveGameMode !== 'shotgun_only') {
          void handleSelectWeapon('rifle');
        } else if ((e.code === 'Digit3' || e.key === '3') && effectiveGameMode !== 'shotgun_only') {
          void handleSelectWeapon('smg');
        } else if ((e.code === 'Digit4' || e.key === '4') && effectiveGameMode !== 'shotgun_only') {
          void handleSelectWeapon('sniper');
        } else if ((e.code === 'Enter' || e.key === 'Enter') && showDeployOverlay) {
          void handleDeploy();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        setTabHeld(false);
      }
    };

    const onBlur = () => {
      setTabHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    mode,
    isMatchEnded,
    latestSnapshotRef,
    showDeployOverlay,
    showDeathOverlay,
    escOpen,
    effectiveGameMode,
    handleResume,
    handleSelectWeapon,
    handleDeploy,
    toggleFullscreen,
  ]);

  const handleReturnToLobby = useCallback(async () => {
    if (returningToLobby) return;
    setReturningToLobby(true);
    const res = await returnToLobby();
    setReturningToLobby(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    } else {
      setEscOpen(false);
    }
  }, [returningToLobby, returnToLobby, pushToast]);

  const handleJoinMidMatch = useCallback(async () => {
    if (!midMatchJoinTeam || joiningMidMatch) return;
    setJoiningMidMatch(true);
    const res = await setRole(midMatchJoinTeam);
    setJoiningMidMatch(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  }, [midMatchJoinTeam, joiningMidMatch, setRole, pushToast]);

  const handleToggleScoreboard = useCallback(() => {
    setTabletScoreboardOpen((prev) => {
      const next = !prev;
      if (next) {
        setScoreboardSnap(latestSnapshotRef.current);
      }
      return next;
    });
  }, [latestSnapshotRef]);

  const handleTouchMove = useCallback((forward: number, strafe: number, sprint: boolean) => {
    engineRef.current?.setTouchMove(forward, strafe, sprint);
  }, []);

  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyTouchLookDelta(dx, dy);
  }, []);

  const handleTouchFire = useCallback((firing: boolean) => {
    engineRef.current?.setTouchFiring(firing);
  }, []);

  const handleTouchAds = useCallback((ads: boolean) => {
    engineRef.current?.setTouchAds(ads);
  }, []);

  const handleTouchJump = useCallback((jumping: boolean) => {
    engineRef.current?.setTouchJump(jumping);
  }, []);

  const handleTouchToggleCrouch = useCallback(() => {
    setTabletCrouching((prev) => {
      const next = !prev;
      engineRef.current?.setTouchCrouch(next);
      return next;
    });
  }, []);

  const handleTouchReload = useCallback(() => {
    engineRef.current?.triggerReload();
  }, []);

  const handleTouchHeal = useCallback(() => {
    engineRef.current?.triggerHeal();
  }, []);

  const handleSpectatePrev = useCallback(() => {
    engineRef.current?.cycleSpectate(-1);
  }, []);

  const handleSpectateNext = useCallback(() => {
    engineRef.current?.cycleSpectate(1);
  }, []);

  const showPointerLockPrompt =
    !isTablet &&
    !isPhone &&
    !pointerLocked &&
    !escOpen &&
    !isMatchEnded &&
    !showDeployOverlay &&
    !showDeathOverlay &&
    !hud.deathFallActive;

  const showTabletTouchControls = isTablet && !isOverlayBlockingInput && !hud.deathFallActive;
  const tabletCanReload =
    hud.activeSlot === 'pistol'
      ? hud.pistolAmmo < hud.pistolMaxAmmo && hud.pistolReserveAmmo > 0
      : hud.ammo < hud.maxAmmo && hud.reserveAmmo > 0;

  return (
    <div className={`game-stage${isTablet ? ' touch-enabled' : ''}`}>
      {/* Saf Three.js WebGL Kanvas Taşıyıcısı */}
      <div ref={canvasHostRef} className="game-canvas-host" />

      {/* Oyun İçi Kutusuz Pixel-Art HUD */}
      <MatchHud
        hud={hud}
        pingMs={pingMs}
        showPerformanceHud={settings.showPerformanceHud}
        killFeed={killFeed}
        floatingDamages={floatingDamages}
        healToast={healToast}
        localPlayerId={localPlayerId}
        overtimeBannerVisible={overtimeBanner}
        isFullscreen={isFullscreen}
        isTablet={isTablet}
        isPhone={isPhone}
        scoreboardOpen={scoreboardVisible}
        minimapVisible={showMinimap}
        canJoinMidMatch={midMatchJoinTeam !== null}
        joiningMidMatch={joiningMidMatch}
        onMinimapCanvasRef={handleMinimapCanvasRef}
        onJoinMidMatch={() => void handleJoinMidMatch()}
        onToggleFullscreen={toggleFullscreen}
        onOpenMenu={handleOpenMenu}
        onToggleScoreboard={handleToggleScoreboard}
        onSelectPoligonWeapon={
          mode === 'poligon' ? (w) => void handleSelectWeapon(w) : undefined
        }
        onSelectSlot={handleSelectSlot}
      />

      {/* Yalnızca Tablet Dokunmatik Oynanış Katmanı (telefon ve masaüstünde render edilmez) */}
      {isTablet && (
        <TabletTouchControls
          visible={showTabletTouchControls}
          mode={mode}
          gameMode={effectiveGameMode}
          isSpectator={hud.mode === 'multiplayer' && hud.isSpectator}
          isCrouching={tabletCrouching}
          activeSlot={hud.activeSlot}
          grenades={hud.grenades}
          hp={hud.hp}
          maxHp={hud.maxHp}
          healCharges={hud.healCharges}
          isHealing={hud.isHealing}
          canReload={tabletCanReload}
          isReloading={hud.isReloading}
          onMoveChange={handleTouchMove}
          onLookDelta={handleTouchLook}
          onFireChange={handleTouchFire}
          onAdsChange={handleTouchAds}
          onJumpChange={handleTouchJump}
          onToggleCrouch={handleTouchToggleCrouch}
          onReload={handleTouchReload}
          onHeal={handleTouchHeal}
          onSelectSlot={handleSelectSlot}
          onSpectatePrev={handleSpectatePrev}
          onSpectateNext={handleSpectateNext}
        />
      )}

      {/* Akıllı Telefon Bilgilendirme Bandı (dokunmatik oyun katmanı kapalı) */}
      {isPhone && !escOpen && !isMatchEnded && (
        <div className="phone-info-banner" role="status">
          breakshooter masaüstü bilgisayar ve tablet ekranları için tasarlanmıştır.
        </div>
      )}

      {/* Pointer Lock Alma Katmanı (yalnızca masaüstü) */}
      {showPointerLockPrompt && (
        <div
          className="pointer-lock-overlay"
          onClick={() => engineRef.current?.requestPointerLock()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              engineRef.current?.requestPointerLock();
            }
          }}
        >
          <div className="pointer-lock-card">
            <div className="pointer-lock-title">Nişan almak için ekrana tıkla</div>
            <div className="pointer-lock-sub">
              {mode === 'poligon'
                ? 'WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır / dürbün · Scroll ekipman · 1-4 silah · 5 M1911 · 6 bıçak · 7 bomba · ESC menü'
                : hud.isSpectator
                  ? 'Sol/Sağ tık oyuncu değiştir · Tab skor · F tam ekran · ESC menü'
                  : 'WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır / dürbün · Scroll ekipman · R şarjör · Tab skor · ESC menü'}
            </div>
          </div>
        </div>
      )}

      {/* İlk Giriş Silah Seçimi + Maça Gir (awaitingDeploy === true) */}
      {showDeployOverlay && !escOpen && (
        <DeployOverlay
          selectedWeaponId={hud.pendingWeaponId}
          gameMode={effectiveGameMode}
          deployRemainingMs={hud.deployRemainingMs}
          deploying={deploying}
          onSelectWeapon={(w) => void handleSelectWeapon(w)}
          onDeploy={() => void handleDeploy()}
        />
      )}

      {/* 5 sn Ölüm + Silah Seçimi Ekranı */}
      {showDeathOverlay && !escOpen && (
        <DeathOverlay
          respawnRemainingMs={hud.respawnRemainingMs}
          lastDeath={hud.lastDeath}
          selectedWeaponId={hud.pendingWeaponId}
          gameMode={effectiveGameMode}
          onSelectWeapon={(w) => void handleSelectWeapon(w)}
        />
      )}

      {/* Tab / Tablet Skor Tablosu */}
      {mode === 'multiplayer' && room && (
        <ScoreboardOverlay
          visible={scoreboardVisible}
          room={room}
          snapshot={scoreboardSnap ?? latestSnapshotRef.current}
          localPlayerId={localPlayerId}
        />
      )}

      {/* ESC Duraklama / Ayarlar Menüsü */}
      <EscSettingsModal
        open={escOpen && !isMatchEnded}
        mode={mode}
        isHost={isHost}
        returningToLobby={returningToLobby}
        settings={settings}
        poligonWeaponId={mode === 'poligon' ? hud.weaponId : undefined}
        onUpdateSettings={updateSettings}
        onSelectPoligonWeapon={
          mode === 'poligon' ? (w) => void handleSelectWeapon(w) : undefined
        }
        onResume={handleResume}
        onReturnToLobby={isHost ? () => void handleReturnToLobby() : undefined}
        onExit={onExit}
      />

      {/* Maç Sonu Ekranı (Altın MVP + Genel Tablo) */}
      {effectiveMatchEnded && room && (
        <MatchEndOverlay
          ended={effectiveMatchEnded}
          localPlayerId={localPlayerId}
          hostId={room.hostId}
          returning={returningToLobby}
          onReturnToLobby={() => void handleReturnToLobby()}
          onLeaveRoom={onExit}
        />
      )}
    </div>
  );
}
