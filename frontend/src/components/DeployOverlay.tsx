import type { GameMode, WeaponId } from '@breakshooter/shared';
import { formatSecondsDecimal } from '../utils/format.ts';
import { PlayIcon } from './Icons.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

interface DeployOverlayProps {
  selectedWeaponId: WeaponId;
  gameMode?: GameMode;
  deployRemainingMs: number;
  deploying: boolean;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onDeploy: () => void;
}

export function DeployOverlay({
  selectedWeaponId,
  gameMode = 'standard',
  deployRemainingMs,
  deploying,
  onSelectWeapon,
  onDeploy,
}: DeployOverlayProps) {
  const isShotgunOnly = gameMode === 'shotgun_only';

  return (
    <div className="combat-overlay" role="dialog" aria-label="Maça giriş silah seçimi">
      <div className="combat-overlay-card">
        <div className="combat-overlay-head">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-accent">MAÇA HAZIRLIK</span>
            {isShotgunOnly && (
              <span
                className="badge-destructive-mode"
                title="Yıkıcı Mod · Sadece Pompalı"
              >
                Yıkıcı Mod
              </span>
            )}
          </div>
          <div className="combat-countdown tabular-nums">
            SİLAHINI SEÇ · {formatSecondsDecimal(deployRemainingMs)} sn
          </div>
          <div className="combat-killer-line">
            {isShotgunOnly ? (
              <>
                Yıkıcı Mod (Sadece Pompalı): Beretta DT11 hazır. <kbd>Enter</kbd> veya butona
                basıp hemen maça gir.
              </>
            ) : (
              <>
                Lobide seçtiğin silah hazır. İstersen <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>{' '}
                <kbd>4</kbd> ile değiştirip hemen maça gir.
              </>
            )}
          </div>
        </div>

        <WeaponCardGrid
          selectedWeaponId={selectedWeaponId}
          gameMode={gameMode}
          onSelect={onSelectWeapon}
          showHotkeys
        />

        <div className="combat-overlay-foot">
          <span className="field-hint">
            {isShotgunOnly
              ? 'Yıkıcı Mod · Yalnızca Beretta DT11, Taktik Bıçak ve 1 can iğnesi ([Q] +30 HP) aktiftir.'
              : 'Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([Q] +30 HP) verilir · Canlıyken ana silah değiştirilmez.'}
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
