import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PLAYER_PHYSICS,
  WEAPONS,
  type MatchEndedEvent,
  type MatchKillFeedEvent,
  type MatchSnapshot,
  type RoomState,
  type WeaponId,
} from '@breakshooter/shared';
import { useSettings } from '../context/SettingsContext.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { GameEngine, type GameMode, type HudTelemetry } from '../game/GameEngine.ts';
import { DeathOverlay } from './DeathOverlay.tsx';
import { DeployOverlay } from './DeployOverlay.tsx';
import { EscSettingsModal } from './EscSettingsModal.tsx';
import { MatchEndOverlay } from './MatchEndOverlay.tsx';
import { MatchHud } from './MatchHud.tsx';
import { ScoreboardOverlay } from './ScoreboardOverlay.tsx';

interface GameViewProps {
  mode: GameMode;
  room?: RoomState;
  localPlayerId: string;
  initialWeaponId: WeaponId;
  onExit: () => void;
}

function createInitialHud(mode: GameMode, weaponId: WeaponId): HudTelemetry {
  const cfg = WEAPONS[weaponId];
  return {
    mode,
    fps: 60,
    hp: PLAYER_PHYSICS.maxHp,
    maxHp: PLAYER_PHYSICS.maxHp,
    isAlive: mode === 'poligon',
    awaitingDeploy: mode === 'multiplayer',
    deployRemainingMs: 5000,
    respawnRemainingMs: 0,
    isCrouching: false,
    isSpectator: false,
    spectatingName: null,
    weaponId,
    pendingWeaponId: weaponId,
    ammo: cfg.magazineSize,
    maxAmmo: cfg.magazineSize,
    isReloading: false,
    reloadProgress: 0,
    spawnProtected: false,
    spawnProtectionRemainingMs: 0,
    crosshairSpreadPx: 0,
    hitmarkerKind: 'none',
    hitmarkerSeq: 0,
    damageIndicatorAngleRad: null,
    damageIndicatorOpacity: 0,
    lastDeath: null,
    poligonKills: 0,
    poligonLastDamageText: null,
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
  onExit,
}: GameViewProps) {
  const { settings, audioEngine, updateSettings } = useSettings();
  const {
    pingMs,
    matchEnded,
    latestSnapshotRef,
    getServerClockOffsetMs,
    subscribeMatchEvents,
    deployPlayer,
    selectMatchWeapon,
    returnToLobby,
    sendInput,
    sendShoot,
    sendReload,
  } = useSocket();
  const { pushToast } = useToast();

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pointerLockedRef = useRef(false);
  const wasLockedBeforeRef = useRef(false);
  const programmaticUnlockRef = useRef(false);

  const [hud, setHud] = useState<HudTelemetry>(() =>
    createInitialHud(mode, initialWeaponId)
  );
  const [pointerLocked, setPointerLocked] = useState(false);
  const [escOpen, setEscOpen] = useState(false);
  const [tabHeld, setTabHeld] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [returningToLobby, setReturningToLobby] = useState(false);
  const [killFeed, setKillFeed] = useState<MatchKillFeedEvent[]>([]);
  const [overtimeBanner, setOvertimeBanner] = useState(false);
  const [scoreboardSnap, setScoreboardSnap] = useState<MatchSnapshot | null>(
    () => latestSnapshotRef.current
  );

  // Maç sonu verisi (socket olayı veya oda status='finished' yedek özeti)
  const effectiveMatchEnded = useMemo<MatchEndedEvent | null>(() => {
    if (mode !== 'multiplayer') return null;
    if (matchEnded) return matchEnded;
    if (room?.status === 'finished') {
      const snap = latestSnapshotRef.current;
      const scoreRed = snap?.scoreRed ?? 0;
      const scoreBlue = snap?.scoreBlue ?? 0;
      return {
        winnerTeam: scoreRed >= scoreBlue ? 'red' : 'blue',
        isOvertimeWin: Boolean(snap?.isOvertime),
        scoreRed,
        scoreBlue,
        durationSeconds: Math.round(snap?.elapsedSeconds ?? 0),
        format: room.format,
        endCondition: room.endCondition,
        stats: (snap?.players ?? [])
          .map((p) => ({
            id: p.id,
            nickname: p.nickname,
            team: p.team,
            kills: p.kills,
            deaths: p.deaths,
            ping: p.ping,
          }))
          .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths),
      };
    }
    return null;
  }, [mode, matchEnded, room, latestSnapshotRef]);

  const isMatchEnded = effectiveMatchEnded !== null;
  const showDeployOverlay =
    mode === 'multiplayer' && !isMatchEnded && !hud.isSpectator && hud.awaitingDeploy;
  const showDeathOverlay =
    mode === 'multiplayer' &&
    !isMatchEnded &&
    !hud.isSpectator &&
    !hud.awaitingDeploy &&
    !hud.isAlive;

  const isOverlayBlockingInput =
    escOpen || isMatchEnded || showDeployOverlay || showDeathOverlay;

  // Saf Three.js motorunu başlat ve temizle
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new GameEngine({
      container: host,
      mode,
      localPlayerId,
      initialWeaponId,
      settings,
      audio: audioEngine,
      initialSnapshot: mode === 'multiplayer' ? latestSnapshotRef.current : null,
      callbacks: {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
        },
        onPointerLockChange: (locked) => {
          const prevLocked = pointerLockedRef.current;
          pointerLockedRef.current = locked;
          setPointerLocked(locked);
          if (locked) {
            wasLockedBeforeRef.current = true;
            setEscOpen(false);
          } else if (prevLocked && !programmaticUnlockRef.current) {
            // Kullanıcı aktif oyundan ESC ile fare kilidini bıraktı -> Ayarlar menüsünü aç
            setEscOpen(true);
          }
          programmaticUnlockRef.current = false;
        },
        onSendInput: mode === 'multiplayer' ? sendInput : undefined,
        onSendShoot: mode === 'multiplayer' ? sendShoot : undefined,
        onSendReload: mode === 'multiplayer' ? sendReload : undefined,
        getServerClockOffsetMs,
      },
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      pointerLockedRef.current = false;
      wasLockedBeforeRef.current = false;
    };
    // Motor yalnızca mode/localPlayerId değiştiğinde yeniden kurulur; settings ayrı effect'te güncellenir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, localPlayerId]);

  // Ayarları motora canlı uygula (hassasiyet, ses, Standart/Performans piksel oranı)
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Overlay açıkken oyun girişini bloke et ve gerekirse fare kilidini programatik bırak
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

  // Çok oyunculu Socket.IO olaylarını doğrudan motora bağla (sıfır gereksiz React render)
  useEffect(() => {
    if (mode !== 'multiplayer') return;

    const unsubscribe = subscribeMatchEvents({
      onSnapshot: (snapshot) => {
        engineRef.current?.handleSnapshot(snapshot);
        if (tabHeld) {
          setScoreboardSnap(snapshot);
        }
      },
      onShot: (event) => {
        engineRef.current?.handleShotEvent(event);
      },
      onHitConfirm: (event) => {
        engineRef.current?.handleHitConfirm(event);
      },
      onDamageTaken: (event) => {
        engineRef.current?.handleDamageTaken(event);
      },
      onKillFeed: (event) => {
        setKillFeed((prev) => [event, ...prev].slice(0, 4));
        window.setTimeout(() => {
          setKillFeed((prev) => prev.filter((item) => item.id !== event.id));
        }, 5000);
      },
      onOvertime: () => {
        engineRef.current?.handleOvertime();
        setOvertimeBanner(true);
        window.setTimeout(() => setOvertimeBanner(false), 1800);
      },
      onEnded: (ended) => {
        const myTeam = room?.players.find((p) => p.id === localPlayerId)?.role;
        audioEngine.playMatchEnd(myTeam === ended.winnerTeam);
        setEscOpen(false);
        setTabHeld(false);
      },
    });

    return unsubscribe;
  }, [mode, subscribeMatchEvents, tabHeld, audioEngine, room, localPlayerId]);

  const handleSelectWeapon = useCallback(
    async (weaponId: WeaponId) => {
      if (mode === 'poligon') {
        engineRef.current?.setPoligonWeapon(weaponId);
        return;
      }
      const res = await selectMatchWeapon(weaponId);
      if (!res.ok) {
        pushToast(res.error.message, 'warning');
      }
    },
    [mode, selectMatchWeapon, pushToast]
  );

  const handleDeploy = useCallback(async () => {
    if (deploying) return;
    setDeploying(true);
    audioEngine.unlock();
    engineRef.current?.requestPointerLock();
    const res = await deployPlayer(hud.pendingWeaponId);
    setDeploying(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  }, [deploying, audioEngine, deployPlayer, hud.pendingWeaponId, pushToast]);

  // Tab skor tablosu, ESC menüsü ve Deploy/Death 1/2/3 silah kısayolları
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab' && mode === 'multiplayer' && !isMatchEnded) {
        e.preventDefault();
        setTabHeld(true);
        setScoreboardSnap(latestSnapshotRef.current);
        return;
      }

      if (e.code === 'Escape' && !isMatchEnded) {
        if (!pointerLockedRef.current) {
          e.preventDefault();
          setEscOpen((prev) => !prev);
        }
        return;
      }

      if ((showDeployOverlay || showDeathOverlay) && !escOpen) {
        if (e.code === 'Digit1' || e.key === '1') {
          void handleSelectWeapon('shotgun');
        } else if (e.code === 'Digit2' || e.key === '2') {
          void handleSelectWeapon('rifle');
        } else if (e.code === 'Digit3' || e.key === '3') {
          void handleSelectWeapon('smg');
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
    handleSelectWeapon,
    handleDeploy,
  ]);

  const handleResume = useCallback(() => {
    setEscOpen(false);
    if (!showDeployOverlay && !showDeathOverlay && !isMatchEnded) {
      engineRef.current?.requestPointerLock();
    }
  }, [showDeployOverlay, showDeathOverlay, isMatchEnded]);

  const handleReturnToLobby = useCallback(async () => {
    if (returningToLobby) return;
    setReturningToLobby(true);
    const res = await returnToLobby();
    setReturningToLobby(false);
    if (!res.ok) {
      pushToast(res.error.message, 'warning');
    }
  }, [returningToLobby, returnToLobby, pushToast]);

  const showPointerLockPrompt =
    !pointerLocked &&
    !escOpen &&
    !isMatchEnded &&
    !showDeployOverlay &&
    !showDeathOverlay;

  return (
    <div className="game-stage">
      {/* Saf Three.js WebGL Kanvas Taşıyıcısı */}
      <div ref={canvasHostRef} className="game-canvas-host" />

      {/* Oyun İçi HUD */}
      <MatchHud
        hud={hud}
        pingMs={pingMs}
        showPerformanceHud={settings.showPerformanceHud}
        killFeed={killFeed}
        localPlayerId={localPlayerId}
        overtimeBannerVisible={overtimeBanner}
      />

      {/* Pointer Lock Alma Katmanı */}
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
                ? 'WASD yürü · Ctrl/C eğil · 1/2/3 silah değiştir · ESC ayarlar'
                : hud.isSpectator
                  ? 'Sol/Sağ tık oyuncu değiştir · Tab skor · ESC ayarlar'
                  : 'WASD yürü · Sol tık ateş · R şarjör · Tab skor · ESC ayarlar'}
            </div>
          </div>
        </div>
      )}

      {/* İlk Giriş Silah Seçimi + Maça Gir (awaitingDeploy === true) */}
      {showDeployOverlay && !escOpen && (
        <DeployOverlay
          selectedWeaponId={hud.pendingWeaponId}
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
          onSelectWeapon={(w) => void handleSelectWeapon(w)}
        />
      )}

      {/* Tab Skor Tablosu */}
      {mode === 'multiplayer' && room && (
        <ScoreboardOverlay
          visible={tabHeld && !isMatchEnded}
          room={room}
          snapshot={scoreboardSnap ?? latestSnapshotRef.current}
          localPlayerId={localPlayerId}
        />
      )}

      {/* ESC Duraklama / Ayarlar Menüsü */}
      <EscSettingsModal
        open={escOpen && !isMatchEnded}
        mode={mode}
        settings={settings}
        poligonWeaponId={mode === 'poligon' ? hud.weaponId : undefined}
        onUpdateSettings={updateSettings}
        onSelectPoligonWeapon={
          mode === 'poligon' ? (w) => void handleSelectWeapon(w) : undefined
        }
        onResume={handleResume}
        onExit={onExit}
      />

      {/* Maç Sonu Ekranı */}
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
