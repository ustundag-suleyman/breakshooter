import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AFK_HOST_TIMEOUT_SECONDS,
  DEFAULT_GAME_MODE,
  DEFAULT_MAP_ID,
  DEFAULT_MATCH_MODE,
  DEFAULT_OPERATOR_ID,
  GRENADE_CONFIG,
  HEAL_INJECTOR_CONFIG,
  PISTOL_CONFIG,
  PLAYER_PHYSICS,
  PORT_HELI_INTRO_CONFIG,
  WEAPONS,
  getFirearmAdsZoomFactor,
  getLockedWeaponForGameMode,
  hasHeliIntro,
  isRestrictedGameMode,
  type EquipmentSlot,
  type GameMode,
  type MapId,
  type MatchCtfEvent,
  type MatchEndedEvent,
  type MatchKillFeedEvent,
  type MatchMode,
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
import { EscSettingsModal } from './EscSettingsModal.tsx';
import { MatchEndOverlay } from './MatchEndOverlay.tsx';
import { MatchHud, type CtfAnnouncementToast } from './MatchHud.tsx';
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
const COMBAT_START_BANNER_TTL_MS = 1100;
const CTF_ANNOUNCEMENT_TTL_MS = 2400;

export function formatCtfAnnouncement(
  event: MatchCtfEvent,
  localTeam: TeamId | null
): CtfAnnouncementToast {
  const flagLabel = event.flagTeam === 'red' ? 'KIRMIZI BAYRAĞI' : 'MAVİ BAYRAĞI';
  const flagSubject = event.flagTeam === 'red' ? 'KIRMIZI BAYRAK' : 'MAVİ BAYRAK';
  const flagOwn = event.flagTeam === 'red' ? 'KIRMIZI BAYRAĞINI' : 'MAVİ BAYRAĞINI';
  const actorName = event.actorName ?? 'Oyuncu';
  const isFriendly = localTeam !== null && event.actorTeam === localTeam;

  if (event.kind === 'pickup') {
    if (isFriendly) {
      return {
        id: event.id,
        text: `${actorName} ${flagLabel} ALDI!`,
        tone: 'friendly',
      };
    }
    return {
      id: event.id,
      text: `DİKKAT: ${actorName} ${flagOwn} ÇALDI!`,
      tone: 'danger',
    };
  }

  if (event.kind === 'capture') {
    const teamName = event.actorTeam === 'red' ? 'KIRMIZI TAKIM' : 'MAVİ TAKIM';
    const scorePair = `(${event.scoreRed} – ${event.scoreBlue})`;
    if (isFriendly) {
      return {
        id: event.id,
        text: `★ ${teamName} BAYRAK TESLİM ETTİ! ${scorePair}`,
        tone: 'gold',
      };
    }
    return {
      id: event.id,
      text: `${teamName} BAYRAK TESLİM ETTİ! ${scorePair}`,
      tone: 'danger',
    };
  }

  if (event.kind === 'drop') {
    return {
      id: event.id,
      text: `${actorName} ${flagLabel} DÜŞÜRDÜ! (20s)`,
      tone: 'warning',
    };
  }

  // kind === 'return'
  if (event.autoReturn || !event.actorId) {
    return {
      id: event.id,
      text: `${flagSubject} OTOMATİK OLARAK ÜSSE DÖNDÜ`,
      tone: 'neutral',
    };
  }
  return {
    id: event.id,
    text: `${actorName} ${flagLabel} ÜSSE İADE ETTİ!`,
    tone: 'success',
  };
}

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

function createInitialHud(
  mode: EngineSessionMode,
  weaponId: WeaponId,
  gameMode: GameMode = DEFAULT_GAME_MODE,
  matchMode: MatchMode = DEFAULT_MATCH_MODE,
  initialSnapshot: MatchSnapshot | null = null
): HudTelemetry {
  const lockedWeapon = mode === 'multiplayer' ? getLockedWeaponForGameMode(gameMode) : null;
  const effectiveWeaponId: WeaponId = lockedWeapon ?? weaponId;
  const restricted = mode === 'multiplayer' && isRestrictedGameMode(gameMode);
  const cfg = WEAPONS[effectiveWeaponId];
  const initialIntroRemainingMs =
    mode === 'multiplayer' &&
    initialSnapshot?.mapId &&
    hasHeliIntro(initialSnapshot.mapId) &&
    typeof initialSnapshot.introRemainingMs === 'number' &&
    initialSnapshot.introRemainingMs > 0
      ? initialSnapshot.introRemainingMs
      : 0;
  const initialIntroActive = initialIntroRemainingMs > 0;
  const initialIntroTotalMs = initialIntroActive
    ? (initialSnapshot?.introTotalMs ?? PORT_HELI_INTRO_CONFIG.durationMs)
    : 0;
  return {
    mode,
    matchMode: mode === 'multiplayer' ? (initialSnapshot?.matchMode ?? matchMode) : 'team_deathmatch',
    gameMode: mode === 'multiplayer' ? gameMode : 'standard',
    fps: 60,
    hp: PLAYER_PHYSICS.maxHp,
    maxHp: PLAYER_PHYSICS.maxHp,
    isAlive: true,
    awaitingDeploy: false,
    deployRemainingMs: 0,
    respawnRemainingMs: 0,
    isCrouching: false,
    isGrounded: true,
    isSprinting: false,
    isSliding: false,
    slideKind: 'none',
    stamina: PLAYER_PHYSICS.maxStamina,
    maxStamina: PLAYER_PHYSICS.maxStamina,
    sprintExhausted: false,
    slideCooldownRemaining: 0,
    weaponId: effectiveWeaponId,
    pendingWeaponId: effectiveWeaponId,
    activeSlot: 'primary',
    grenades: restricted ? 0 : GRENADE_CONFIG.maxCarry,
    healCharges: HEAL_INJECTOR_CONFIG.maxCarry,
    isHealing: false,
    healProgress: 0,
    healRechargeRemainingMs: 0,
    healRechargeTotalMs: HEAL_INJECTOR_CONFIG.rechargeCooldownMs,
    healReadyFlashSeq: 0,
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
    targetFlags: initialSnapshot?.targetFlags ?? initialSnapshot?.ctf?.targetFlags ?? null,
    localTeam: null,
    carryingFlag: null,
    ctf: initialSnapshot?.ctf ?? null,
    localBaseDistanceMeters: null,
    ctfDeliveryBlocked: false,
    introActive: initialIntroActive,
    introRemainingMs: initialIntroRemainingMs,
    introTotalMs: initialIntroTotalMs,
    introPhase: initialIntroActive ? 'approach' : 'done',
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
  const ctfMarkerRedRef = useRef<HTMLDivElement | null>(null);
  const ctfMarkerBlueRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pointerLockedRef = useRef(false);
  const programmaticUnlockRef = useRef(false);

  const handleMinimapCanvasRef = useCallback((el: HTMLCanvasElement | null) => {
    minimapCanvasRef.current = el;
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  const handleCtfMarkerRef = useCallback((team: TeamId, el: HTMLDivElement | null) => {
    if (team === 'red') {
      ctfMarkerRedRef.current = el;
    } else {
      ctfMarkerBlueRef.current = el;
    }
    engineRef.current?.setCtfMarkerRefs(ctfMarkerRedRef.current, ctfMarkerBlueRef.current);
  }, []);

  const activeTimersRef = useRef<Set<number>>(new Set());
  const lastHealToastSeqRef = useRef(0);
  const prevIntroActiveRef = useRef(false);
  const prevHudCrouchingRef = useRef(false);

  const initialGameMode: GameMode =
    mode === 'multiplayer' ? (room?.gameMode ?? DEFAULT_GAME_MODE) : 'standard';
  const initialMatchMode: MatchMode =
    mode === 'multiplayer' ? (room?.matchMode ?? DEFAULT_MATCH_MODE) : 'team_deathmatch';

  const [hud, setHud] = useState<HudTelemetry>(() =>
    createInitialHud(
      mode,
      initialWeaponId,
      initialGameMode,
      initialMatchMode,
      mode === 'multiplayer' ? latestSnapshotRef.current : null
    )
  );
  const [combatStartBanner, setCombatStartBanner] = useState(false);
  const [healToast, setHealToast] = useState<{ id: number; amount: number } | null>(null);
  const [ctfAnnouncement, setCtfAnnouncement] = useState<CtfAnnouncementToast | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [escOpen, setEscOpen] = useState(false);
  const [tabHeld, setTabHeld] = useState(false);
  const [tabletScoreboardOpen, setTabletScoreboardOpen] = useState(false);
  const [tabletCrouching, setTabletCrouching] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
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
      const resolvedMatchMode: MatchMode =
        room.matchMode ?? snap?.matchMode ?? DEFAULT_MATCH_MODE;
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
        flagCaptures: p.flagCaptures ?? 0,
        flagReturns: p.flagReturns ?? 0,
      }));
      const { sorted, mvp } = sortMatchStatsAndPickMvp(
        rawStats,
        winnerTeam,
        resolvedMatchMode
      );
      return {
        mapId: room.mapId ?? DEFAULT_MAP_ID,
        matchMode: resolvedMatchMode,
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
  // v0.4 (#9): DeathOverlay 0.75 sn 1P yere düşme animasyonu tamamlandıktan sonra açılır
  const showDeathOverlay =
    mode === 'multiplayer' &&
    !isMatchEnded &&
    !hud.isAlive &&
    !hud.deathFallActive;

  const isOverlayBlockingInput = escOpen || isMatchEnded || showDeathOverlay;

  const scoreboardVisible =
    mode === 'multiplayer' && !isMatchEnded && (tabHeld || (isTablet && tabletScoreboardOpen));

  const showMinimap =
    !hud.introActive &&
    !escOpen &&
    !isMatchEnded &&
    !scoreboardVisible &&
    !showDeathOverlay &&
    !hud.deathFallActive &&
    (mode === 'poligon' || hud.isAlive);

  const resolvedMapId: MapId =
    mode === 'poligon'
      ? DEFAULT_MAP_ID
      : (room?.mapId ?? latestSnapshotRef.current?.mapId ?? DEFAULT_MAP_ID);

  // Saf Three.js motorunu başlat ve temizle
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new GameEngine({
      container: host,
      mode,
      mapId: resolvedMapId,
      matchMode: initialMatchMode,
      gameMode: initialGameMode,
      localPlayerId,
      initialWeaponId:
        (mode === 'multiplayer' ? getLockedWeaponForGameMode(initialGameMode) : null) ??
        initialWeaponId,
      initialOperatorId,
      settings,
      audio: audioEngine,
      initialSnapshot: mode === 'multiplayer' ? latestSnapshotRef.current : null,
      callbacks: {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          if (prevIntroActiveRef.current && !nextHud.introActive) {
            setCombatStartBanner(true);
            scheduleTimeout(() => {
              setCombatStartBanner(false);
            }, COMBAT_START_BANNER_TTL_MS);
          }
          prevIntroActiveRef.current = nextHud.introActive;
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
    engine.setCtfMarkerRefs(ctfMarkerRedRef.current, ctfMarkerBlueRef.current);

    return () => {
      engine.dispose();
      engineRef.current = null;
      pointerLockedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, localPlayerId, resolvedMapId]);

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

  // v1.9.0: Tablet otomatik kalkma senkronu (joystick %85+ sprint, Zıpla veya Slide sonrası)
  useEffect(() => {
    if (isTablet && tabletCrouching) {
      const stoodUpFromCrouch = prevHudCrouchingRef.current && !hud.isCrouching;
      if (stoodUpFromCrouch || hud.isSprinting || hud.isSliding) {
        setTabletCrouching(false);
        engineRef.current?.setTouchCrouch(false);
      }
    }
    prevHudCrouchingRef.current = hud.isCrouching;
  }, [isTablet, tabletCrouching, hud.isCrouching, hud.isSprinting, hud.isSliding]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setInputBlocked(isOverlayBlockingInput);

    if ((showDeathOverlay || isMatchEnded) && pointerLockedRef.current) {
      programmaticUnlockRef.current = true;
      engine.exitPointerLock();
    }
  }, [isOverlayBlockingInput, showDeathOverlay, isMatchEnded]);

  useEffect(() => {
    if (isMatchEnded) {
      audioEngine.setMapAmbience(null);
    }
  }, [audioEngine, isMatchEnded]);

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
      onCtfEvent: (event) => {
        engineRef.current?.handleCtfEvent(event);
        const myRole = room?.players.find((p) => p.id === localPlayerId)?.role;
        const localTeam: TeamId | null =
          myRole === 'red' || myRole === 'blue' ? myRole : null;
        const toast = formatCtfAnnouncement(event, localTeam);
        setCtfAnnouncement(toast);
        scheduleTimeout(() => {
          setCtfAnnouncement((cur) => (cur?.id === toast.id ? null : cur));
        }, CTF_ANNOUNCEMENT_TTL_MS);
      },
      onOvertime: (event) => {
        const otMatchMode = event.matchMode ?? room?.matchMode ?? DEFAULT_MATCH_MODE;
        engineRef.current?.handleOvertime(otMatchMode);
        setOvertimeBanner(true);
        scheduleTimeout(() => setOvertimeBanner(false), 1800);
        if (otMatchMode === 'capture_the_flag') {
          const otId = `ctf-ot-${Date.now()}`;
          setCtfAnnouncement({
            id: otId,
            text: '★ ALTIN BAYRAK — İLK TESLİM KAZANIR! ★',
            tone: 'gold',
          });
          scheduleTimeout(() => {
            setCtfAnnouncement((cur) => (cur?.id === otId ? null : cur));
          }, CTF_ANNOUNCEMENT_TTL_MS);
        }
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
      const lockedWeapon = getLockedWeaponForGameMode(effectiveGameMode);
      if (lockedWeapon !== null && weaponId !== lockedWeapon) {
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

  const handleResume = useCallback(() => {
    setEscOpen(false);
    if (!isTablet && !isPhone && !showDeathOverlay && !isMatchEnded) {
      engineRef.current?.requestPointerLock();
    }
  }, [isTablet, isPhone, showDeathOverlay, isMatchEnded]);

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

      if (showDeathOverlay && !escOpen) {
        const lockedWeapon = getLockedWeaponForGameMode(effectiveGameMode);
        if ((e.code === 'Digit1' || e.key === '1') && (!lockedWeapon || lockedWeapon === 'shotgun')) {
          void handleSelectWeapon('shotgun');
        } else if ((e.code === 'Digit2' || e.key === '2') && (!lockedWeapon || lockedWeapon === 'rifle')) {
          void handleSelectWeapon('rifle');
        } else if ((e.code === 'Digit3' || e.key === '3') && (!lockedWeapon || lockedWeapon === 'smg')) {
          void handleSelectWeapon('smg');
        } else if ((e.code === 'Digit4' || e.key === '4') && (!lockedWeapon || lockedWeapon === 'sniper')) {
          void handleSelectWeapon('sniper');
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
    showDeathOverlay,
    escOpen,
    effectiveGameMode,
    handleResume,
    handleSelectWeapon,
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

  const handleTouchTriggerSlide = useCallback(() => {
    engineRef.current?.triggerTouchSlide();
  }, []);

  const handleTouchReload = useCallback(() => {
    engineRef.current?.triggerReload();
  }, []);

  const handleTouchHeal = useCallback(() => {
    engineRef.current?.triggerHeal();
  }, []);

  const showPointerLockPrompt =
    !isTablet &&
    !isPhone &&
    !pointerLocked &&
    !escOpen &&
    !isMatchEnded &&
    !showDeathOverlay &&
    !hud.deathFallActive;

  const showTabletTouchControls = isTablet && !isOverlayBlockingInput && !hud.deathFallActive;
  const tabletCanReload =
    hud.activeSlot === 'pistol'
      ? hud.pistolAmmo < hud.pistolMaxAmmo && hud.pistolReserveAmmo > 0
      : hud.ammo < hud.maxAmmo && hud.reserveAmmo > 0;
  const tabletCanSprintSlide =
    hud.isGrounded &&
    !hud.isSliding &&
    !hud.isCrouching &&
    !hud.sprintExhausted &&
    hud.stamina >= PLAYER_PHYSICS.slideStaminaCost &&
    hud.slideCooldownRemaining <= 0;
  const tabletCanWalkSlide =
    hud.isGrounded &&
    !hud.isSliding &&
    !hud.isCrouching &&
    !hud.sprintExhausted &&
    hud.stamina >= PLAYER_PHYSICS.walkSlideStaminaCost &&
    hud.slideCooldownRemaining <= 0;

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
        ctfAnnouncement={ctfAnnouncement}
        localPlayerId={localPlayerId}
        overtimeBannerVisible={overtimeBanner}
        combatStartBannerVisible={combatStartBanner && !isMatchEnded}
        isFullscreen={isFullscreen}
        isTablet={isTablet}
        isPhone={isPhone}
        scoreboardOpen={scoreboardVisible}
        minimapVisible={showMinimap}
        mapId={resolvedMapId}
        onMinimapCanvasRef={handleMinimapCanvasRef}
        onCtfMarkerRef={handleCtfMarkerRef}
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
          introLookOnly={hud.introActive}
          mode={mode}
          gameMode={effectiveGameMode}
          isCrouching={tabletCrouching}
          isSprinting={hud.isSprinting}
          isSliding={hud.isSliding}
          canSlide={tabletCanSprintSlide}
          canSprintSlide={tabletCanSprintSlide}
          canWalkSlide={tabletCanWalkSlide}
          sprintExhausted={hud.sprintExhausted}
          activeSlot={hud.activeSlot}
          grenades={hud.grenades}
          hp={hud.hp}
          maxHp={hud.maxHp}
          healCharges={hud.healCharges}
          isHealing={hud.isHealing}
          healRechargeRemainingMs={hud.healRechargeRemainingMs}
          healRechargeTotalMs={hud.healRechargeTotalMs}
          healReadyFlashSeq={hud.healReadyFlashSeq}
          canReload={tabletCanReload}
          isReloading={hud.isReloading}
          onMoveChange={handleTouchMove}
          onLookDelta={handleTouchLook}
          onFireChange={handleTouchFire}
          onAdsChange={handleTouchAds}
          onJumpChange={handleTouchJump}
          onToggleCrouch={handleTouchToggleCrouch}
          onTriggerSlide={handleTouchTriggerSlide}
          onReload={handleTouchReload}
          onHeal={handleTouchHeal}
          onSelectSlot={handleSelectSlot}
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
            <div className="pointer-lock-title">
              {hud.introActive
                ? 'Etrafına bakmak için ekrana tıkla'
                : 'Nişan almak için ekrana tıkla'}
            </div>
            <div className="pointer-lock-sub">
              {hud.introActive
                ? 'Helikopterle iple iniş sırasında fareyle etrafına bakabilirsin · Çatışma iniş bitiminde başlayacak'
                : mode === 'poligon'
                  ? 'WASD yürü · Shift koş · C yürürken/koşarken kay (Slide) · Ctrl eğil · G bomba · Q can iğnesi (Tam Dolum · 30 sn) · Sağ tık nişan/dürbün · 1-4 silah · 5 M1911 · 6 bıçak · 7/G bomba · ESC menü'
                  : 'WASD yürü · Shift koş · C yürürken/koşarken kay (Slide) · Ctrl eğil · G bomba · Q can iğnesi (Tam Dolum · 30 sn) · Sağ tık nişan/dürbün · Scroll ekipman · R şarjör · Tab skor · ESC menü'}
            </div>
          </div>
        </div>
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
