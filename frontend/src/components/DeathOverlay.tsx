import { getWeaponDisplayName } from '../game/equipment.ts';
import {
  GAME_MODE_LABELS,
  getCombatSourceMeta,
  getLockedWeaponForGameMode,
  type GameMode,
  type PlayerDeathInfo,
  type WeaponId,
} from '@breakshooter/shared';
import { formatSecondsDecimal } from '../utils/format.ts';
import { BotBadge } from './BotBadge.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

interface DeathOverlayProps {
  respawnRemainingMs: number;
  lastDeath: PlayerDeathInfo | null;
  selectedWeaponId: WeaponId;
  gameMode?: GameMode;
  onSelectWeapon: (weaponId: WeaponId) => void;
}

export function DeathOverlay({
  respawnRemainingMs,
  lastDeath,
  selectedWeaponId,
  gameMode = 'standard',
  onSelectWeapon,
}: DeathOverlayProps) {
  const killerSource = lastDeath ? getCombatSourceMeta(lastDeath.weaponId) : null;
  const lockedWeapon = getLockedWeaponForGameMode(gameMode);
  const lockedWeaponName = lockedWeapon ? getWeaponDisplayName(lockedWeapon) : null;

  return (
    <div className="combat-overlay" role="dialog" aria-label="Yeniden doğuş ve silah seçimi">
      <div className="combat-overlay-card is-death">
        <div className="combat-overlay-head">
          <div className="combat-countdown tabular-nums">
            ELENDİN · YENİDEN DOĞUŞ: {formatSecondsDecimal(respawnRemainingMs)} sn
          </div>
          {lastDeath && killerSource && (
            <div className="combat-killer-line">
              <strong className={lastDeath.killerTeam === 'red' ? 'kf-red' : 'kf-blue'}>
                {lastDeath.killerName}
              </strong>
              {lastDeath.killerIsBot && (
                <>
                  {' '}
                  <BotBadge />
                </>
              )}{' '}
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
            {lockedWeaponName
              ? `${GAME_MODE_LABELS[gameMode]} · Yalnızca ${lockedWeaponName} aktif`
              : 'Bir sonraki yaşam için silahını seç ([1] [2] [3] [4] veya tıkla)'}
          </span>
          <WeaponCardGrid
            selectedWeaponId={selectedWeaponId}
            gameMode={gameMode}
            onSelect={onSelectWeapon}
            showHotkeys
          />
        </div>

        <div className="combat-info-bar">
          {lockedWeaponName
            ? `Yeniden doğuşta 3 saniye hasar koruması, ${lockedWeaponName} cephanesi ve 1 can iğnesi ([Q] Tam Dolum) yenilenir.`
            : 'Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] Tam Dolum) yenilenir.'}
        </div>
      </div>
    </div>
  );
}
