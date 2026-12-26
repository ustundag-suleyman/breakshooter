import { OPERATOR_LIST, type OperatorId } from '@breakshooter/shared';
import { PixelOperatorPortrait } from './PixelOperatorPortrait.tsx';

interface OperatorCardGridProps {
  selectedOperatorId: OperatorId;
  onSelect: (operatorId: OperatorId) => void;
  disabled?: boolean;
}

/**
 * HANDOFF_SPLIT.md §3.1 & DESIGN_SYSTEM.md §2.10 C — Canlı OPERATÖRLER sekmesi:
 * Masaüstünde yan yana 3 sütunlu (dar tablette 2, mobilde 1 sütun) büyük DİKEY (portrait)
 * piksel-art karakter kartları. 3D WebGL önizleme yoktur.
 */
export function OperatorCardGrid({
  selectedOperatorId,
  onSelect,
  disabled = false,
}: OperatorCardGridProps) {
  return (
    <div
      className="operator-card-grid"
      role="radiogroup"
      aria-label="Operatör seçimi"
    >
      {OPERATOR_LIST.map((op) => {
        const selected = op.id === selectedOperatorId;
        return (
          <button
            key={op.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            className={`operator-card${selected ? ' selected' : ''}`}
            onClick={() => {
              if (!disabled) onSelect(op.id);
            }}
          >
            <div className="operator-card-band">
              <span className="operator-card-role-badge">{op.badgeLabel}</span>
              {selected && <span className="operator-card-selected-pill">✓ SEÇİLİ</span>}
            </div>

            <div className="operator-card-portrait">
              <PixelOperatorPortrait operatorId={op.id} team="red" />
            </div>

            <div className="operator-card-body">
              <div className="operator-card-name">{op.name}</div>
              <p className="operator-card-desc">{op.shortDescription}</p>
              <div className="operator-card-team-row">
                <span className="operator-team-swatch is-red" aria-hidden="true" />
                <span className="operator-team-swatch is-blue" aria-hidden="true" />
                <span>Kırmızı / Mavi takım uyumlu</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
