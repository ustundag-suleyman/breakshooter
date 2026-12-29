import { useCallback, useEffect, useState } from 'react';
import {
  isValidOperatorId,
  isValidWeaponId,
  validateNickname,
  type OperatorId,
  type RoomState,
  type WeaponId,
} from '@breakshooter/shared';
import { SettingsProvider, useSettings } from './context/SettingsContext.tsx';
import { SocketProvider, useSocket } from './context/SocketContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PoligonPage } from './pages/PoligonPage.tsx';
import { RoomPage } from './pages/RoomPage.tsx';
import { useAppRouter, type AppRoute } from './utils/router.ts';
import {
  loadStoredNickname,
  loadStoredOperator,
  loadStoredWeapon,
  saveStoredNickname,
  saveStoredOperator,
  saveStoredWeapon,
} from './utils/storage.ts';

export function shouldPlayMenuMusicForRoute(
  route: AppRoute,
  currentRoom: Pick<RoomState, 'code' | 'status'> | null,
  matchEnded = false
): boolean {
  if (route.page === 'home') {
    return true;
  }
  if (route.page === 'room') {
    if (matchEnded) {
      return true;
    }
    const isInActiveMatch =
      currentRoom !== null &&
      currentRoom.code === route.code &&
      (currentRoom.status === 'playing' || currentRoom.status === 'overtime');
    return !isInActiveMatch;
  }
  return false;
}

function BreakshooterAppContent() {
  const { route, navigate } = useAppRouter();
  const { audioEngine } = useSettings();
  const { currentRoom, matchEnded, leaveRoom } = useSocket();
  const [nickname, setNicknameState] = useState<string>(() => loadStoredNickname());
  const [preferredWeapon, setPreferredWeaponState] = useState<WeaponId>(() =>
    loadStoredWeapon()
  );
  const [preferredOperator, setPreferredOperatorState] = useState<OperatorId>(() =>
    loadStoredOperator()
  );

  const handleNicknameChange = useCallback((next: string) => {
    setNicknameState(next);
    const check = validateNickname(next);
    if (check.valid) {
      saveStoredNickname(check.value);
    }
  }, []);

  const handleWeaponChange = useCallback((next: WeaponId) => {
    if (!isValidWeaponId(next)) return;
    setPreferredWeaponState(next);
    saveStoredWeapon(next);
  }, []);

  const handleOperatorChange = useCallback((next: OperatorId) => {
    if (!isValidOperatorId(next)) return;
    setPreferredOperatorState(next);
    saveStoredOperator(next);
  }, []);

  const menuMusicActive = shouldPlayMenuMusicForRoute(
    route,
    currentRoom,
    matchEnded !== null
  );

  useEffect(() => {
    audioEngine.setMenuMusicActive(menuMusicActive);
  }, [audioEngine, menuMusicActive]);

  useEffect(() => {
    return () => {
      audioEngine.setMenuMusicActive(false);
    };
  }, [audioEngine]);

  // Tarayıcı geri tuşuyla odadan çıkıldığında sunucudan da temiz çık
  useEffect(() => {
    if (route.page !== 'room' && currentRoom !== null) {
      void leaveRoom();
    }
  }, [route.page, currentRoom, leaveRoom]);

  if (route.page === 'poligon') {
    return (
      <PoligonPage
        initialWeaponId={preferredWeapon}
        initialOperatorId={preferredOperator}
        onExitHome={() => navigate('/', false)}
      />
    );
  }

  if (route.page === 'room') {
    return (
      <RoomPage
        code={route.code}
        nickname={nickname}
        preferredWeapon={preferredWeapon}
        preferredOperator={preferredOperator}
        onNicknameChange={handleNicknameChange}
        onWeaponChange={handleWeaponChange}
        onOperatorChange={handleOperatorChange}
        onNavigateHome={() => navigate('/', false)}
      />
    );
  }

  return (
    <HomePage
      nickname={nickname}
      preferredWeapon={preferredWeapon}
      preferredOperator={preferredOperator}
      onNicknameChange={handleNicknameChange}
      onWeaponChange={handleWeaponChange}
      onOperatorChange={handleOperatorChange}
      onNavigateRoom={(code) => navigate(`/room/${code}`, false)}
      onNavigatePoligon={() => navigate('/poligon', false)}
    />
  );
}

export function App() {
  return (
    <ToastProvider>
      <SettingsProvider>
        <SocketProvider>
          <BreakshooterAppContent />
        </SocketProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
