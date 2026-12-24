import type { WeaponId } from '@breakshooter/shared';
import { formatSecondsDecimal } from '../utils/format.ts';
import { PlayIcon } from './Icons.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

interface DeployOverlayProps {
  selectedWeaponId: WeaponId;
  deployRemainingMs: number;
  deploying: boolean;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onDeploy: () => void;
}

export function DeployOverlay({
  selectedWeaponId,
  deployRemainingMs,
  deploying,
  onSelectWeapon,
  onDeploy,
}: DeployOverlayProps) {
  return (
    <div className="combat-overlay" role="dialog" aria-label="Maça giriş silah seçimi">
      <div className="combat-overlay-card">
        <div className="combat-overlay-head">
          <span className="badge badge-accent">MAÇA HAZIRLIK</span>
          <div className="combat-countdown tabular-nums">
            SİLAHINI SEÇ · {formatSecondsDecimal(deployRemainingMs)} sn
          </div>
          <div className="combat-killer-line">
            Lobide seçtiğin silah hazır. İstersen <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> ile
            değiştirip hemen maça gir.
          </div>
        </div>

        <WeaponCardGrid
          selectedWeaponId={selectedWeaponId}
          onSelect={onSelectWeapon}
          showHotkeys
        />

        <div className="combat-overlay-foot">
          <span className="field-hint">
            Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi
            ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.
          </span>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={deploying}
            onClick={onDeploy}
          >
            {deploying ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <PlayIcon size={15} />
            )}
            Maça Gir
          </button>
        </div>
      </div>
    </div>
  );
}
