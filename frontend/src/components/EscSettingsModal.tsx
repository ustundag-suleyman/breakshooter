import { APP_VERSION, type WeaponId } from '@breakshooter/shared';
import type { EngineSessionMode } from '../game/GameEngine.ts';
import type {
  AudioMode,
  GameSettings,
  GraphicsQuality,
  VisualStyle,
} from '../game/settings.ts';
import { ArrowLeftIcon, PlayIcon, VolumeOffIcon, VolumeOnIcon } from './Icons.tsx';
import { Modal } from './Modal.tsx';
import { SegmentedControl } from './SegmentedControl.tsx';
import { WeaponCardGrid } from './WeaponCardGrid.tsx';

export type SettingsModalMode = EngineSessionMode | 'home';

interface EscSettingsModalProps {
  open: boolean;
  mode: SettingsModalMode;
  isHost?: boolean;
  returningToLobby?: boolean;
  settings: GameSettings;
  poligonWeaponId?: WeaponId;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onSelectPoligonWeapon?: (weaponId: WeaponId) => void;
  onResume: () => void;
  onReturnToLobby?: () => void;
  onExit?: () => void;
}

const AUDIO_MODE_OPTIONS: readonly { value: AudioMode; label: string }[] = [
  { value: 'realistic', label: 'Gerçekçi' },
  { value: 'classic', label: 'Piksel' },
];

const VISUAL_STYLE_OPTIONS: readonly { value: VisualStyle; label: string }[] = [
  { value: 'stylized', label: 'Gelişmiş' },
  { value: 'classic', label: 'Klasik' },
];

const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string }[] = [
  { value: 'standard', label: 'Standart (Net)' },
  { value: 'performance', label: 'Performans (Maks. FPS)' },
];

const KEYBIND_SUMMARY_ITEMS: readonly { label: string; keys: readonly string[] }[] = [
  { label: 'Hareket', keys: ['WASD'] },
  { label: 'Hızlı Koş', keys: ['Shift'] },
  { label: 'Kayma (Slide)', keys: ['C'] },
  { label: 'Eğil (Sessiz)', keys: ['Ctrl'] },
  { label: 'Zıpla / Slide-Jump', keys: ['Space'] },
  { label: 'Ateş / Nişan', keys: ['Sol', 'Sağ Tık'] },
  { label: 'El Bombası', keys: ['G', '4'] },
  { label: 'Şarjör', keys: ['R'] },
  { label: 'Can İğnesi (Tam Dolum · 30 sn)', keys: ['Q'] },
  { label: 'Ekipman', keys: ['1-4', 'Scroll'] },
  { label: 'Skor / Tam Ekran', keys: ['Tab', 'F'] },
  { label: 'Ses / Menü', keys: ['M', 'Esc'] },
];

export function EscSettingsModal({
  open,
  mode,
  isHost = false,
  returningToLobby = false,
  settings,
  poligonWeaponId,
  onUpdateSettings,
  onSelectPoligonWeapon,
  onResume,
  onReturnToLobby,
  onExit,
}: EscSettingsModalProps) {
  const isHome = mode === 'home';
  const showHostReturnLobby = mode === 'multiplayer' && isHost && Boolean(onReturnToLobby);

  return (
    <Modal
      open={open}
      title="AYARLAR"
      size={mode === 'poligon' ? 'wide' : 'default'}
      variant="carbon"
      closeOnEscape={isHome}
      headerRight={<span className="brand-version">{APP_VERSION}</span>}
      onClose={onResume}
      footer={
        isHome ? (
          <div className="esc-home-footer">
            <span className="esc-home-note">Ayarlar otomatik kaydedilir.</span>
            <button type="button" className="btn btn-primary" onClick={onResume}>
              Kapat
            </button>
          </div>
        ) : (
          <div className="esc-footer-actions">
            {showHostReturnLobby ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={returningToLobby}
                  onClick={onExit}
                >
                  Lobiden Çık
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={returningToLobby}
                  onClick={onReturnToLobby}
                  title="Tüm oyuncuları bekleme lobisine döndürür"
                >
                  {returningToLobby ? (
                    <span className="spinner" aria-hidden="true" />
                  ) : (
                    <ArrowLeftIcon size={14} />
                  )}
                  Lobiye Dön
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-danger" onClick={onExit}>
                <ArrowLeftIcon size={14} />
                Lobiye Dön
              </button>
            )}

            <button type="button" className="btn btn-primary" onClick={onResume}>
              <PlayIcon size={14} />
              Oyuna Dön
            </button>
          </div>
        )
      }
    >
      {/* Fare / Dokunmatik Hassasiyeti */}
      <div className="settings-row">
        <div className="settings-row-inline">
          <label htmlFor="settings-sensitivity" className="field-label">
            Fare / Dokunmatik Hassasiyeti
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
        <div className="settings-row-inline settings-range-hints">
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
              muted: Number(e.target.value) === 0,
            })
          }
        />
      </div>

      {/* Ses Sistemi */}
      <div className="settings-row">
        <span className="field-label">Ses Sistemi</span>
        <SegmentedControl
          ariaLabel="Ses Sistemi"
          options={AUDIO_MODE_OPTIONS}
          value={settings.audioMode}
          onChange={(audioMode) => onUpdateSettings({ audioMode })}
        />
        <span className="field-hint">
          Gerçekçi: CC0 kayıtlar, 3D yön ve zemin akustiği · Piksel: Retro sentez ses motoru
        </span>
      </div>

      {/* Ana Sayfa Müziği */}
      <div className="settings-row-inline">
        <div>
          <div className="field-label">Ana Sayfa Müziği</div>
          <div className="field-hint">Makai Symphony - Dragon Castle (CC BY-NC 3.0)</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.menuMusicEnabled}
          className={`toggle-switch${settings.menuMusicEnabled ? ' on' : ''}`}
          onClick={() =>
            onUpdateSettings({ menuMusicEnabled: !settings.menuMusicEnabled })
          }
        >
          <span className="toggle-switch-dot" />
          {settings.menuMusicEnabled ? 'Açık' : 'Kapalı'}
        </button>
      </div>

      {/* Görsel Stil */}
      <div className="settings-row">
        <span className="field-label">Görsel Stil</span>
        <SegmentedControl
          ariaLabel="Görsel Stil"
          options={VISUAL_STYLE_OPTIONS}
          value={settings.visualStyle}
          onChange={(visualStyle) => onUpdateSettings({ visualStyle })}
        />
        <span className="field-hint">
          Gelişmiş: Gerçekçi güneş gölgeleri, derinlik tonlaması ve detaylı dokular · Klasik: Eski v1.4.0 sade piksel görünümü
        </span>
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
          Standart: 1.5× piksel oranı ve güneş gölgeleri · Performans: 1.0× oran, gölgeler otomatik kapalı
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

      {/* Güncel Tuş Özeti (v1.1.0: Q Can İğnesi, E boş) */}
      <div className="settings-keybinds-summary" aria-label="Güncel tuş özeti">
        <span className="field-label">Tuş Özeti</span>
        <div className="settings-keybinds-grid">
          {KEYBIND_SUMMARY_ITEMS.map((item) => (
            <div key={item.label} className="settings-keybind-item">
              <span className="settings-keybind-label">{item.label}</span>
              <span className="settings-keybind-keys">
                {item.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Poligon Antrenman iki katmanlı hızlı silah seçimi */}
      {mode === 'poligon' && poligonWeaponId && onSelectPoligonWeapon && (
        <div className="settings-row">
          <span className="field-label">
            Poligon Silahı (1-4 ana silah · 5 M1911 · 6 bıçak · 7/G bomba · Q iğne · Scroll)
          </span>
          <WeaponCardGrid
            selectedWeaponId={poligonWeaponId}
            onSelect={onSelectPoligonWeapon}
            showHotkeys
            compact
          />
        </div>
      )}

      {mode === 'multiplayer' && (
        <p className="esc-bg-note">
          {showHostReturnLobby
            ? 'Çok oyunculu maç arka planda devam ediyor. Host olarak Lobiye Dön tüm oyuncuları bekleme lobisine alır.'
            : 'Çok oyunculu maç arka planda devam ediyor.'}
        </p>
      )}
    </Modal>
  );
}
