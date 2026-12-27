import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_OPERATOR_ID,
  validateNickname,
  type ErrorCode,
  type OperatorId,
  type RoomSummary,
  type WeaponId,
} from '@breakshooter/shared';
import { BrandMark } from '../components/BrandMark.tsx';
import { CarbonSceneBg } from '../components/CarbonSceneBg.tsx';
import { GameView } from '../components/GameView.tsx';
import { AlertIcon, ArrowLeftIcon } from '../components/Icons.tsx';
import { PasswordPromptModal } from '../components/PasswordPromptModal.tsx';
import { QuickNicknameModal } from '../components/QuickNicknameModal.tsx';
import { WaitingLobbyView } from '../components/WaitingLobbyView.tsx';
import { useSocket } from '../context/SocketContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface RoomPageProps {
  code: string;
  nickname: string;
  preferredWeapon: WeaponId;
  preferredOperator?: OperatorId;
  onNicknameChange: (next: string) => void;
  onWeaponChange: (next: WeaponId) => void;
  onOperatorChange?: (next: OperatorId) => void;
  onNavigateHome: () => void;
}

type InviteFlowState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'need_nickname'; room: RoomSummary | null }
  | { kind: 'need_password'; room: RoomSummary | null }
  | { kind: 'joining' }
  | { kind: 'error'; message: string };

export function RoomPage({
  code,
  nickname,
  preferredWeapon,
  preferredOperator = DEFAULT_OPERATOR_ID,
  onNicknameChange,
  onWeaponChange,
  onOperatorChange,
  onNavigateHome,
}: RoomPageProps) {
  const {
    connectionStatus,
    playerId,
    currentRoom,
    kickedReason,
    clearKickedReason,
    checkRoom,
    joinRoom,
    leaveRoom,
  } = useSocket();
  const { pushToast } = useToast();

  const [flow, setFlow] = useState<InviteFlowState>({ kind: 'idle' });
  const isInThisRoom = currentRoom !== null && currentRoom.code === code;

  useEffect(() => {
    if (isInThisRoom && currentRoom) {
      document.title = `${currentRoom.name} · breakshooter`;
    } else {
      document.title = `Lobi #${code} · breakshooter`;
    }
    return () => {
      document.title = 'breakshooter';
    };
  }, [isInThisRoom, currentRoom, code]);

  useEffect(() => {
    if (kickedReason) {
      clearKickedReason();
      onNavigateHome();
    }
  }, [kickedReason, clearKickedReason, onNavigateHome]);

  const performJoin = useCallback(
    async (validNick: string, roomSummary: RoomSummary | null, password?: string) => {
      setFlow({ kind: 'joining' });
      const res = await joinRoom({
        nickname: validNick,
        code,
        password,
        weaponId: preferredWeapon,
        operatorId: preferredOperator,
      });

      if (res.ok) {
        setFlow({ kind: 'idle' });
        return { ok: true as const };
      }

      if (res.error.code === 'INVALID_PASSWORD') {
        setFlow({ kind: 'need_password', room: roomSummary });
        return {
          ok: false as const,
          errorCode: res.error.code,
          message: res.error.message,
        };
      }

      if (res.error.code === 'ROOM_NOT_FOUND') {
        setFlow({ kind: 'error', message: 'Bu lobi bulunamadı veya kapatıldı.' });
        return { ok: false as const, errorCode: res.error.code, message: res.error.message };
      }

      setFlow({ kind: 'error', message: res.error.message });
      return { ok: false as const, errorCode: res.error.code, message: res.error.message };
    },
    [code, joinRoom, preferredWeapon, preferredOperator]
  );

  useEffect(() => {
    if (isInThisRoom) {
      setFlow({ kind: 'idle' });
      return;
    }
    if (connectionStatus !== 'connected') {
      return;
    }

    let cancelled = false;
    const run = async () => {
      setFlow({ kind: 'checking' });
      const checkRes = await checkRoom(code);
      if (cancelled) return;

      if (!checkRes.ok) {
        setFlow({
          kind: 'error',
          message:
            checkRes.error.code === 'ROOM_NOT_FOUND'
              ? 'Bu lobi bulunamadı veya kapatıldı.'
              : checkRes.error.message,
        });
        return;
      }

      const summary = checkRes.data.room;
      const nickCheck = validateNickname(nickname);
      if (!nickCheck.valid) {
        setFlow({ kind: 'need_nickname', room: summary });
        return;
      }

      if (summary.hasPassword) {
        setFlow({ kind: 'need_password', room: summary });
        return;
      }

      await performJoin(nickCheck.value, summary);
    };

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, isInThisRoom, connectionStatus]);

  const handleLeave = useCallback(async () => {
    await leaveRoom();
    onNavigateHome();
  }, [leaveRoom, onNavigateHome]);

  const handleNicknameConfirmed = async (validNick: string) => {
    onNicknameChange(validNick);
    const summary = flow.kind === 'need_nickname' ? flow.room : null;
    if (summary?.hasPassword) {
      setFlow({ kind: 'need_password', room: summary });
      return;
    }
    await performJoin(validNick, summary);
  };

  const handlePasswordSubmit = async (
    password: string
  ): Promise<{ ok: boolean; errorCode?: ErrorCode; message?: string }> => {
    const nickCheck = validateNickname(nickname);
    if (!nickCheck.valid) {
      return { ok: false, message: 'Geçersiz kullanıcı adı.' };
    }
    const res = await joinRoom({
      nickname: nickCheck.value,
      code,
      password,
      weaponId: preferredWeapon,
      operatorId: preferredOperator,
    });

    if (res.ok) {
      setFlow({ kind: 'idle' });
      return { ok: true };
    }

    if (res.error.code === 'ROOM_NOT_FOUND') {
      setFlow({ kind: 'error', message: 'Bu lobi bulunamadı veya kapatıldı.' });
      pushToast('Bu lobi bulunamadı veya kapatıldı.', 'danger');
    }

    return { ok: false, errorCode: res.error.code, message: res.error.message };
  };

  if (isInThisRoom && currentRoom && playerId) {
    if (currentRoom.status !== 'waiting') {
      const myLobbyPlayer = currentRoom.players.find((p) => p.id === playerId);
      return (
        <GameView
          mode="multiplayer"
          room={currentRoom}
          localPlayerId={playerId}
          initialWeaponId={myLobbyPlayer?.weaponId ?? preferredWeapon}
          initialOperatorId={myLobbyPlayer?.operatorId ?? preferredOperator}
          onExit={() => void handleLeave()}
        />
      );
    }

    return (
      <WaitingLobbyView
        room={currentRoom}
        playerId={playerId}
        preferredWeapon={preferredWeapon}
        preferredOperator={preferredOperator}
        onWeaponChange={onWeaponChange}
        onOperatorChange={onOperatorChange}
        onLeave={() => void handleLeave()}
      />
    );
  }

  const pendingRoomMapId =
    flow.kind === 'need_nickname' || flow.kind === 'need_password'
      ? flow.room?.mapId
      : undefined;

  return (
    <div className="app-shell carbon-shell carbon-shell--room">
      <CarbonSceneBg variant="room" mapId={currentRoom?.mapId ?? pendingRoomMapId} />
      <header className="top-header">
        <BrandMark onClick={onNavigateHome} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onNavigateHome}>
          <ArrowLeftIcon size={15} />
          Ana Ekran
        </button>
      </header>

      <main className="room-status-main">
        <div className="room-status-card">
          {flow.kind === 'error' ? (
            <>
              <div className="empty-state-icon" style={{ color: 'var(--status-danger)' }}>
                <AlertIcon size={24} />
              </div>
              <h2 className="room-status-title">Lobiye Katılınamadı</h2>
              <p className="room-status-desc">{flow.message}</p>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 6 }}
                onClick={onNavigateHome}
              >
                Ana Ekrana Dön
              </button>
            </>
          ) : (
            <>
              <span
                className="spinner"
                style={{ width: 28, height: 28, color: 'var(--carbon-accent)' }}
              />
              <h2 className="room-status-title">
                {connectionStatus !== 'connected'
                  ? 'Sunucuya bağlanılıyor...'
                  : flow.kind === 'joining'
                    ? `Lobiye katılınıyor (#${code})...`
                    : `Lobi kontrol ediliyor (#${code})...`}
              </h2>
              <p className="room-status-desc">
                Bağlantı kurulduğunda doğrudan bekleme lobisine yönlendirileceksin.
              </p>
            </>
          )}
        </div>
      </main>

      <QuickNicknameModal
        open={flow.kind === 'need_nickname'}
        roomCode={code}
        roomName={flow.kind === 'need_nickname' ? flow.room?.name : undefined}
        initialValue={nickname}
        onCancel={onNavigateHome}
        onConfirm={(validNick) => void handleNicknameConfirmed(validNick)}
      />

      <PasswordPromptModal
        open={flow.kind === 'need_password'}
        room={flow.kind === 'need_password' ? flow.room : null}
        code={code}
        onClose={onNavigateHome}
        onSubmit={handlePasswordSubmit}
      />
    </div>
  );
}
