import { useEffect } from 'react';
import { DEFAULT_OPERATOR_ID, type OperatorId, type WeaponId } from '@breakshooter/shared';
import { GameView } from '../components/GameView.tsx';

interface PoligonPageProps {
  initialWeaponId: WeaponId;
  initialOperatorId?: OperatorId;
  onExitHome: () => void;
}

export function PoligonPage({
  initialWeaponId,
  initialOperatorId = DEFAULT_OPERATOR_ID,
  onExitHome,
}: PoligonPageProps) {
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
      initialOperatorId={initialOperatorId}
      onExit={onExitHome}
    />
  );
}
