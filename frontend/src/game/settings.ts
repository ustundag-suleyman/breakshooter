export type GraphicsQuality = 'standard' | 'performance';
export type AudioMode = 'realistic' | 'classic';
export type VisualStyle = 'stylized' | 'classic';

export interface GameSettings {
  mouseSensitivity: number;
  volume: number;
  muted: boolean;
  audioMode: AudioMode;
  menuMusicEnabled: boolean;
  visualStyle: VisualStyle;
  graphicsQuality: GraphicsQuality;
  showPerformanceHud: boolean;
}

export const SETTINGS_STORAGE_KEY = 'breakshooter_settings_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  volume: 70,
  muted: false,
  audioMode: 'realistic',
  menuMusicEnabled: true,
  visualStyle: 'stylized',
  graphicsQuality: 'standard',
  showPerformanceHud: true,
};

export function clampGameSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GAME_SETTINGS };
  }

  const sens =
    typeof raw.mouseSensitivity === 'number' && Number.isFinite(raw.mouseSensitivity)
      ? Math.round(Math.max(0.2, Math.min(3.0, raw.mouseSensitivity)) * 100) / 100
      : DEFAULT_GAME_SETTINGS.mouseSensitivity;

  const volume =
    typeof raw.volume === 'number' && Number.isFinite(raw.volume)
      ? Math.round(Math.max(0, Math.min(100, raw.volume)))
      : DEFAULT_GAME_SETTINGS.volume;

  const muted =
    typeof raw.muted === 'boolean' ? raw.muted : DEFAULT_GAME_SETTINGS.muted;

  const audioMode: AudioMode =
    raw.audioMode === 'classic' || raw.audioMode === 'realistic'
      ? raw.audioMode
      : DEFAULT_GAME_SETTINGS.audioMode;

  const menuMusicEnabled =
    typeof raw.menuMusicEnabled === 'boolean'
      ? raw.menuMusicEnabled
      : DEFAULT_GAME_SETTINGS.menuMusicEnabled;

  const visualStyle: VisualStyle =
    raw.visualStyle === 'classic' || raw.visualStyle === 'stylized'
      ? raw.visualStyle
      : DEFAULT_GAME_SETTINGS.visualStyle;

  const graphicsQuality: GraphicsQuality =
    raw.graphicsQuality === 'performance' || raw.graphicsQuality === 'standard'
      ? raw.graphicsQuality
      : DEFAULT_GAME_SETTINGS.graphicsQuality;

  const showPerformanceHud =
    typeof raw.showPerformanceHud === 'boolean'
      ? raw.showPerformanceHud
      : DEFAULT_GAME_SETTINGS.showPerformanceHud;

  return {
    mouseSensitivity: sens,
    volume,
    muted,
    audioMode,
    menuMusicEnabled,
    visualStyle,
    graphicsQuality,
    showPerformanceHud,
  };
}

export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_GAME_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return clampGameSettings(parsed);
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(clampGameSettings(settings))
    );
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function getTargetPixelRatio(quality: GraphicsQuality, devicePixelRatio = 1): number {
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return quality === 'performance' ? 1.0 : Math.min(safeDpr, 1.5);
}
