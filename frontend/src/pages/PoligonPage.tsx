import { useEffect } from 'react';
import type { WeaponId } from '@breakshooter/shared';
import { GameView } from '../components/GameView.tsx';

interface PoligonPageProps {
  initialWeaponId: WeaponId;
  onExitHome: () => void;
}

export function PoligonPage({ initialWeaponId, onExitHome }: PoligonPageProps) {
  useEffect(() => {
    document.title = 'Poligon Antrenman · breakshooter';
    return () => {
      document.title = 'breakshooter';
    };
  }, []);

  return (
    <GameView
      mode="poligon"
      localPlayerId="poligon_local"
      initialWeaponId={initialWeaponId}
      onExit={onExitHome}
    />
  );
}
