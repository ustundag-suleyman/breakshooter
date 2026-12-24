import { getWeaponDisplayName } from '../game/equipment.ts';
import {
  getCombatSourceMeta,
  type PlayerDeathInfo,
  type WeaponId,
} from '@breakshooter/shared';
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
  const killerSource = lastDeath ? getCombatSourceMeta(lastDeath.weaponId) : null;

  return (
    <div className="combat-overlay" role="dialog" aria-label="Yeniden doğuş ve silah seçimi">
      <div className="combat-overlay-card">
        <div className="combat-overlay-head">
          <div className="combat-countdown tabular-nums">
            ELENDİN · YENİDEN DOĞUŞ: {formatSecondsDecimal(respawnRemainingMs)} sn
          </div>
          {lastDeath && killerSource && (
            <div className="combat-killer-line">
              <strong className={lastDeath.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                {lastDeath.killerName}
              </strong>{' '}
              seni{' '}
              <span className="weapon-type-pill">{killerSource.typeLabel}</span>{' '}
              <strong>{getWeaponDisplayName(lastDeath.weaponId)}</strong> ile vurdu.
              {lastDeath.isHeadshot && (
                <>
                  {' '}
                  <span className="kill-feed-hs-badge" title="Kafa Vuruşu">
                    KAFA
                  </span>
                </>
              )}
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
          Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el
          bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.
        </div>
      </div>
    </div>
  );
}
