import { getWeaponDisplayName } from '../game/equipment.ts';
import {
  WEAPON_LIST,
  type GameMode,
  type WeaponConfig,
  type WeaponId,
} from '@breakshooter/shared';
import { WeaponPixelSprite } from './WeaponPixelSprite.tsx';

interface WeaponCardGridProps {
  selectedWeaponId: WeaponId;
  onSelect: (weaponId: WeaponId) => void;
  gameMode?: GameMode;
  disabled?: boolean;
  showHotkeys?: boolean;
  compact?: boolean;
  layout?: 'grid' | 'vertical';
}

const WEAPON_META: Record<WeaponId, { role: string; keyLabel: string }> = {
  shotgun: {
    role: 'Yakın Mesafe · Yıkıcı',
    keyLabel: '1',
  },
  rifle: {
    role: 'Orta-Uzak · Dengeli',
    keyLabel: '2',
  },
  smg: {
    role: 'Yakın-Orta · Çok Seri',
    keyLabel: '3',
  },
  sniper: {
    role: 'Uzak Mesafe · Keskin Dürbün',
    keyLabel: '4',
  },
};

function formatCompactWeaponStats(weapon: WeaponConfig): string {
  const dmgStr = weapon.zoneDamage
    ? `${weapon.zoneDamage.head}/${weapon.zoneDamage.upper}/${weapon.zoneDamage.lower}`
    : weapon.pellets > 1
      ? `${weapon.pellets}×${weapon.damagePerPellet}`
      : `${weapon.damagePerPellet}`;
  return `${dmgStr} · ${weapon.magazineSize}/${weapon.reserveAmmo}`;
}

function formatDamageLine(weapon: WeaponConfig): string {
  if (weapon.zoneDamage) {
    return `Kafa ${weapon.zoneDamage.head} · Üst ${weapon.zoneDamage.upper} · Alt ${weapon.zoneDamage.lower}`;
  }
  return weapon.pellets > 1
    ? `Hasar: ${weapon.pellets}×${weapon.damagePerPellet} (Saçma)`
    : `Hasar: ${weapon.damagePerPellet}`;
}

function formatRateAmmoLine(weapon: WeaponConfig): string {
  return `Şarjör: ${weapon.magazineSize} / ${weapon.reserveAmmo}`;
}

export function WeaponCardGrid({
  selectedWeaponId,
  onSelect,
  gameMode = 'standard',
  disabled = false,
  showHotkeys = false,
  compact = false,
  layout = 'grid',
}: WeaponCardGridProps) {
  const isShotgunOnly = gameMode === 'shotgun_only';
  const effectiveSelectedId: WeaponId = isShotgunOnly ? 'shotgun' : selectedWeaponId;
  const isVertical = layout === 'vertical';

  return (
    <div className="weapon-card-grid-wrap">
      {isShotgunOnly && (
        <div className="weapon-mode-notice" role="note">
          Yıkıcı Mod (Sadece Pompalı): Yalnızca Beretta DT11, Taktik Bıçak ve Can İğnesi (Q)
          aktiftir.
        </div>
      )}
      <div
        className={`weapon-card-grid${compact ? ' compact' : ''}${
          isVertical ? ' is-vertical' : ''
        }`}
        role="radiogroup"
        aria-label="Silah seçimi"
      >
        {WEAPON_LIST.map((weapon) => {
          const isModeLocked = isShotgunOnly && weapon.id !== 'shotgun';
          const selected = weapon.id === effectiveSelectedId;
          const isDisabled = disabled || isModeLocked;
          const meta = WEAPON_META[weapon.id];
          return (
            <button
              key={weapon.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={isDisabled || undefined}
              className={`weapon-card${selected ? ' selected' : ''}${compact ? ' compact' : ''}${
                isVertical ? ' is-vertical' : ''
              }${isModeLocked ? ' is-mode-locked' : ''}`}
              disabled={isDisabled}
              onClick={() => {
                if (!isDisabled) onSelect(weapon.id);
              }}
            >
              {/* Üst siyah bant: tüfek tipi */}
              <div className="weapon-card-band">
                <span className="weapon-card-type">{weapon.typeLabel}</span>
                <span className="weapon-card-band-right">
                  {showHotkeys && !isModeLocked && (
                    <span className="weapon-card-key">[{meta.keyLabel}]</span>
                  )}
                  {isModeLocked ? (
                    <span className="badge-destructive-mode is-compact">Kilitli</span>
                  ) : (
                    selected && <span className="weapon-card-selected-pill">✓ SEÇİLİ</span>
                  )}
                </span>
              </div>

              {/* Gövde: piksel önizleme + silah modeli + istatistik */}
              {isVertical ? (
                <div className="weapon-card-body weapon-card-body--vertical">
                  <div className="weapon-card-vertical-info">
                    <div className="weapon-card-name">{getWeaponDisplayName(weapon.id)}</div>
                    <div className="weapon-card-role">{meta.role}</div>
                    <div className="weapon-card-stats tabular-nums">
                      {formatCompactWeaponStats(weapon)}
                    </div>
                  </div>
                  <div className="weapon-card-preview weapon-card-preview--vertical">
                    <WeaponPixelSprite weaponId={weapon.id} width={80} height={30} />
                  </div>
                </div>
              ) : (
                <div className="weapon-card-body">
                  {!compact && (
                    <div className="weapon-card-preview">
                      <WeaponPixelSprite weaponId={weapon.id} width={104} height={39} />
                    </div>
                  )}
                  <div className="weapon-card-name">{getWeaponDisplayName(weapon.id)}</div>
                  {!compact && <div className="weapon-card-role">{meta.role}</div>}
                  {compact ? (
                    <div className="weapon-card-stats tabular-nums">
                      {formatCompactWeaponStats(weapon)}
                    </div>
                  ) : (
                    <div className="weapon-card-stats tabular-nums">
                      <span className="weapon-card-stats-line">{formatDamageLine(weapon)}</span>
                      <span className="weapon-card-stats-line">{formatRateAmmoLine(weapon)}</span>
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
