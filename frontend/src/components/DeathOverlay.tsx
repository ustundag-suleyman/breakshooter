import { WEAPONS, type PlayerDeathInfo, type WeaponId } from '@breakshooter/shared';
import { formatSecondsDecimal } from '../utils/format.ts';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

interface DeathOverlayProps {
  respawnRemainingMs: number;
  lastDeath: PlayerDeathInfo | null;
  selectedWeaponId: WeaponId;
  onSelectWeapon: (weaponId: WeaponId) => void;
}

export function DeathOverlay({
  respawnRemainingMs,
  lastDeath,
  selectedWeaponId,
  onSelectWeapon,
}: DeathOverlayProps) {
  return (
    <div className="combat-overlay" role="dialog" aria-label="Yeniden doğuş ve silah seçimi">
      <div className="combat-overlay-card">
        <div className="combat-overlay-head">
          <div className="combat-countdown tabular-nums">
            ELENDİN · YENİDEN DOĞUŞ: {formatSecondsDecimal(respawnRemainingMs)} sn
          </div>
          {lastDeath && (
            <div className="combat-killer-line">
              <strong className={lastDeath.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                {lastDeath.killerName}
              </strong>{' '}
              seni <strong>{WEAPONS[lastDeath.weaponId].name}</strong> ile vurdu.
            </div>
          )}
        </div>

        <div className="field">
          <span className="section-eyebrow">
            Bir sonraki yaşam için silahını seç ([1] [2] [3] veya tıkla)
          </span>
          <WeaponCardGrid
            selectedWeaponId={selectedWeaponId}
            onSelect={onSelectWeapon}
            showHotkeys
          />
        </div>

        <div style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--status-info)' }}>
          Doğuşta 2 saniye boyunca hasar koruması aktif olur.
        </div>
      </div>
    </div>
  );
}
