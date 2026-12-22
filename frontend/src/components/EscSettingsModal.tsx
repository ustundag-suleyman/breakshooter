import { APP_VERSION, WEAPON_LIST, type WeaponId } from '@breakshooter/shared';
import type { GameMode } from '../game/GameEngine.ts';
import type { GameSettings, GraphicsQuality } from '../game/settings.ts';
import { PlayIcon, VolumeOffIcon, VolumeOnIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';

interface EscSettingsModalProps {
  open: boolean;
  mode: GameMode;
  settings: GameSettings;
  poligonWeaponId?: WeaponId;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onSelectPoligonWeapon?: (weaponId: WeaponId) => void;
  onResume: () => void;
  onExit: () => void;
}

const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string }[] = [
  { value: 'standard', label: 'Standart (Net)' },
  { value: 'performance', label: 'Performans (Maks. FPS)' },
];

export function EscSettingsModal({
  open,
  mode,
  settings,
  poligonWeaponId,
  onUpdateSettings,
  onSelectPoligonWeapon,
  onResume,
  onExit,
}: EscSettingsModalProps) {
  return (
    <Modal
      open={open}
      title="AYARLAR"
      headerRight={<span className="brand-version">{APP_VERSION}</span>}
      onClose={onResume}
      footer={
        <>
          <button type="button" className="btn btn-danger" onClick={onExit}>
            {mode === 'poligon' ? 'Ana Sayfaya Dön' : 'Odadan Çık'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onResume}>
            <PlayIcon size={14} />
            Oyuna Dön
          </button>
        </>
      }
    >
      {/* Fare Hassasiyeti */}
      <div className="settings-row">
        <div className="settings-row-inline">
          <label htmlFor="settings-sensitivity" className="field-label">
            Fare Hassasiyeti
          </label>
          <span className="settings-val tabular-nums">
            {settings.mouseSensitivity.toFixed(2)}
          </span>
        </div>
        <input
          id="settings-sensitivity"
          type="range"
          className="range-slider"
          min={0.2}
          max={3.0}
          step={0.05}
          value={settings.mouseSensitivity}
          onChange={(e) =>
            onUpdateSettings({ mouseSensitivity: Number(e.target.value) })
          }
        />
        <div className="settings-row-inline" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          <span>0.20 (Yavaş)</span>
          <span>3.00 (Hızlı)</span>
        </div>
      </div>

      {/* Ses Düzeyi */}
      <div className="settings-row">
        <div className="settings-row-inline">
          <label htmlFor="settings-volume" className="field-label">
            Ses Düzeyi
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
            >
              {settings.muted ? <VolumeOffIcon size={14} /> : <VolumeOnIcon size={14} />}
              {settings.muted ? 'Kapalı' : 'Açık'}
            </button>
            <span className="settings-val tabular-nums">%{settings.volume}</span>
          </div>
        </div>
        <input
          id="settings-volume"
          type="range"
          className="range-slider"
          min={0}
          max={100}
          step={1}
          value={settings.volume}
          onChange={(e) =>
            onUpdateSettings({
              volume: Number(e.target.value),
              muted: Number(e.target.value) === 0 ? true : false,
            })
          }
        />
      </div>

      {/* Grafik Ölçeği */}
      <div className="settings-row">
        <span className="field-label">Grafik Ölçeği</span>
        <SegmentedControl
          ariaLabel="Grafik Ölçeği"
          options={QUALITY_OPTIONS}
          value={settings.graphicsQuality}
          onChange={(graphicsQuality) => onUpdateSettings({ graphicsQuality })}
        />
        <span className="field-hint">
          Standart: 1.5× tavan piksel oranı · Performans: 1.0× sabit oran
        </span>
      </div>

      {/* FPS + Ping Göstergesi */}
      <div className="settings-row-inline">
        <div>
          <div className="field-label">FPS + Ping Göstergesi</div>
          <div className="field-hint">Sağ üst köşede canlı kare hızı ve gecikme</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.showPerformanceHud}
          className={`toggle-switch${settings.showPerformanceHud ? ' on' : ''}`}
          onClick={() =>
            onUpdateSettings({ showPerformanceHud: !settings.showPerformanceHud })
          }
        >
          <span className="toggle-switch-dot" />
          {settings.showPerformanceHud ? 'Açık' : 'Kapalı'}
        </button>
      </div>

      {/* Poligon hızlı silah seçimi */}
      {mode === 'poligon' && poligonWeaponId && onSelectPoligonWeapon && (
        <div className="settings-row">
          <span className="field-label">Poligon Silahı (veya oyun içi 1 / 2 / 3)</span>
          <SegmentedControl
            ariaLabel="Poligon Silahı"
            options={WEAPON_LIST.map((w) => ({ value: w.id, label: w.shortName }))}
            value={poligonWeaponId}
            onChange={onSelectPoligonWeapon}
          />
        </div>
      )}

      {mode === 'multiplayer' && (
        <p className="esc-bg-note">
          Çok oyunculu maç arka planda devam ediyor.
        </p>
      )}
    </Modal>
  );
}
