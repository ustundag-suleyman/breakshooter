import { WEAPONS, type WeaponId } from '@breakshooter/shared';
import { getWeaponDisplayName } from '../game/equipment.ts';
import { WeaponPixelSprite } from './WeaponPixelSprite.tsx';

export interface WeaponBarStats {
  damage: number;
  fireRate: number;
  range: number;
}

/**
 * HANDOFF_SPLIT.md §3.2 — Holografik Silah Vitrini normalize stat çubukları.
 * Kartta /sn metni gösterilmez; yalnızca görsel oran çubukları çizilir.
 */
export const HOME_WEAPON_BAR_STATS: Record<WeaponId, WeaponBarStats> = {
  shotgun: { damage: 92, fireRate: 35, range: 42 },
  rifle: { damage: 76, fireRate: 74, range: 92 },
  smg: { damage: 64, fireRate: 94, range: 58 },
  sniper: { damage: 100, fireRate: 22, range: 100 },
};

interface HomeHeroWeaponCardProps {
  weaponId: WeaponId;
  onClick: () => void;
  active?: boolean;
}

export function HomeHeroWeaponCard({
  weaponId,
  onClick,
  active = false,
}: HomeHeroWeaponCardProps) {
  const weapon = WEAPONS[weaponId];
  const displayName = getWeaponDisplayName(weaponId);
  const stats = HOME_WEAPON_BAR_STATS[weaponId];

  const rows: readonly { label: string; value: number }[] = [
    { label: 'Hasar', value: stats.damage },
    { label: 'Atış Hızı', value: stats.fireRate },
    { label: 'Menzil', value: stats.range },
  ];

  return (
    <button
      type="button"
      className={`home-holo-weapon-card${active ? ' is-selected-tab' : ''}`}
      onClick={onClick}
      aria-label={`Seçili varsayılan silah: ${displayName}. Silahları değiştirmek için tıkla.`}
    >
      <span className="tactical-corner tactical-corner--tl" aria-hidden="true" />
      <span className="tactical-corner tactical-corner--tr" aria-hidden="true" />
      <span className="tactical-corner tactical-corner--bl" aria-hidden="true" />
      <span className="tactical-corner tactical-corner--br" aria-hidden="true" />

      <div className="home-holo-top">
        <span className="home-holo-type">{weapon.typeLabel.toLocaleUpperCase('tr-TR')}</span>
        <svg
          width={24}
          height={12}
          viewBox="0 0 24 12"
          shapeRendering="crispEdges"
          className="home-holo-signal"
          aria-hidden="true"
        >
          <rect x="0" y="8" width="3" height="4" fill="#DA463E" opacity="0.55" />
          <rect x="5" y="6" width="3" height="6" fill="#DA463E" opacity="0.72" />
          <rect x="10" y="3" width="3" height="9" fill="#E54840" opacity="0.88" />
          <rect x="15" y="1" width="3" height="11" fill="#FF6B63" />
          <rect x="20" y="2" width="4" height="2" fill="#FF9A94" />
        </svg>
      </div>

      <div className="home-holo-main">
        <div className="home-holo-preview">
          <WeaponPixelSprite
            weaponId={weaponId}
            width={192}
            height={72}
            className="home-holo-weapon-sprite"
          />
        </div>

        <div className="home-holo-info">
          <div className="home-holo-weapon-name">{displayName}</div>
          <div className="home-holo-bars">
            {rows.map((row) => (
              <div key={row.label} className="home-holo-bar-row">
                <span className="home-holo-bar-label">{row.label}</span>
                <span className="home-holo-bar-track" aria-hidden="true">
                  <span
                    className="home-holo-bar-fill"
                    style={{ width: `${row.value}%` }}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="home-holo-foot">
        <span>Silahları Değiştir →</span>
      </div>
    </button>
  );
}
