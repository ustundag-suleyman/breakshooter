import { WEAPON_LIST, type WeaponId } from '@breakshooter/shared';

interface WeaponCardGridProps {
  selectedWeaponId: WeaponId;
  onSelect: (weaponId: WeaponId) => void;
  disabled?: boolean;
  showHotkeys?: boolean;
}

const WEAPON_META: Record<WeaponId, { role: string; stats: string; keyLabel: string }> = {
  shotgun: {
    role: 'Yakın Mesafe · Yıkıcı',
    stats: 'Hasar: 8×14 · Şarjör: 6',
    keyLabel: '1',
  },
  rifle: {
    role: 'Orta-Uzak · Dengeli',
    stats: 'Hasar: 24 · Şarjör: 30',
    keyLabel: '2',
  },
  smg: {
    role: 'Çok Seri · +%10 Hız',
    stats: 'Hasar: 15 · Şarjör: 32',
    keyLabel: '3',
  },
};

export function WeaponCardGrid({
  selectedWeaponId,
  onSelect,
  disabled = false,
  showHotkeys = false,
}: WeaponCardGridProps) {
  return (
    <div className="weapon-card-grid" role="radiogroup" aria-label="Silah seçimi">
      {WEAPON_LIST.map((weapon) => {
        const selected = weapon.id === selectedWeaponId;
        const meta = WEAPON_META[weapon.id];
        return (
          <button
            key={weapon.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`weapon-card${selected ? ' selected' : ''}`}
            disabled={disabled}
            onClick={() => onSelect(weapon.id)}
          >
            <div className="weapon-card-top">
              {showHotkeys ? (
                <span className="weapon-card-key">[{meta.keyLabel}]</span>
              ) : (
                <span className="weapon-card-key">{weapon.shortName}</span>
              )}
              {selected && <span className="weapon-card-selected-pill">✓ SEÇİLİ</span>}
            </div>
            <div className="weapon-card-name">{weapon.name}</div>
            <div className="weapon-card-role">{meta.role}</div>
            <div className="weapon-card-stats tabular-nums">{meta.stats}</div>
          </button>
        );
      })}
    </div>
  );
}
