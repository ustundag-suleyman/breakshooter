import {
  GAME_MODE_DESCRIPTIONS,
  GAME_MODE_LABELS,
  getLockedWeaponForGameMode,
  type GameMode,
  type WeaponId,
} from '@breakshooter/shared';
import { getWeaponDisplayName } from '../game/equipment.ts';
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
  const lockedWeapon = getLockedWeaponForGameMode(gameMode);
  const lockedWeaponName = lockedWeapon ? getWeaponDisplayName(lockedWeapon) : null;
  const variantBadgeClass =
    gameMode === 'sniper_only' ? 'badge-variant-sniper' : 'badge-variant-shotgun';

  return (
    <div className="combat-overlay" role="dialog" aria-label="Maça giriş silah seçimi">
      <div className="combat-overlay-card">
        <div className="combat-overlay-head">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-accent">MAÇA HAZIRLIK</span>
            {lockedWeapon && (
              <span
                className={variantBadgeClass}
                title={`${GAME_MODE_LABELS[gameMode]} · ${GAME_MODE_DESCRIPTIONS[gameMode]}`}
              >
                {GAME_MODE_LABELS[gameMode]}
              </span>
            )}
          </div>
          <div className="combat-countdown tabular-nums">
            SİLAHINI SEÇ · {formatSecondsDecimal(deployRemainingMs)} sn
          </div>
          <div className="combat-killer-line">
            {lockedWeaponName ? (
              <>
                {GAME_MODE_LABELS[gameMode]}: {lockedWeaponName} hazır. <kbd>Enter</kbd> veya
                butona basıp hemen maça gir.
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
            {lockedWeaponName
              ? `${GAME_MODE_LABELS[gameMode]} · Yalnızca ${lockedWeaponName}, Taktik Bıçak ve 1 can iğnesi ([Q] Tam Dolum · 30 sn) aktiftir.`
              : 'Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([Q] Tam Dolum · 30 sn) verilir · Canlıyken ana silah değiştirilmez.'}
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
