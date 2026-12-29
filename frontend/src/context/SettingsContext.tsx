import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AudioEngine } from '../game/AudioEngine.ts';
import {
  clampGameSettings,
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from '../game/settings.ts';

interface SettingsContextValue {
  settings: GameSettings;
  audioEngine: AudioEngine;
  updateSettings: (partial: Partial<GameSettings>) => void;
  toggleMute: () => void;
  toggleMenuMusic: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const audioRef = useRef<AudioEngine | null>(null);
  if (!audioRef.current) {
    const engine = new AudioEngine();
    engine.setVolume(settings.volume, settings.muted);
    engine.setAudioMode(settings.audioMode);
    engine.setMenuMusicEnabled(settings.menuMusicEnabled);
    audioRef.current = engine;
  }

  useEffect(() => {
    audioRef.current?.setVolume(settings.volume, settings.muted);
    audioRef.current?.setAudioMode(settings.audioMode);
    audioRef.current?.setMenuMusicEnabled(settings.menuMusicEnabled);
    saveGameSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => clampGameSettings({ ...prev, ...partial }));
  }, []);

  const toggleMute = useCallback(() => {
    setSettings((prev) => clampGameSettings({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleMenuMusic = useCallback(() => {
    setSettings((prev) =>
      clampGameSettings({ ...prev, menuMusicEnabled: !prev.menuMusicEnabled })
    );
  }, []);

  // İlk kullanıcı jestinde ses bağlamını ısıt ve autoplay kilidini 0 ms gecikmeyle aç + M kısayoluyla sesi aç/kapa
  useEffect(() => {
    const warmUp = () => {
      audioRef.current?.unlock();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      audioRef.current?.unlock();
      if (
        e.code === 'KeyM' &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isEditableElement(e.target)
      ) {
        toggleMute();
      }
    };

    const gestureEvents: readonly (keyof WindowEventMap)[] = [
      'pointerdown',
      'mousedown',
      'touchstart',
      'touchend',
      'click',
    ];
    for (const eventName of gestureEvents) {
      window.addEventListener(eventName, warmUp, { capture: true, passive: true });
    }
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      for (const eventName of gestureEvents) {
        window.removeEventListener(eventName, warmUp, { capture: true });
      }
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [toggleMute]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      audioEngine: audioRef.current!,
      updateSettings,
      toggleMute,
      toggleMenuMusic,
    }),
    [settings, updateSettings, toggleMute, toggleMenuMusic]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return ctx;
}
