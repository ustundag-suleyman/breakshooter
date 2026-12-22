import { useEffect, useState } from 'react';

export type DeviceInputMode = 'desktop' | 'tablet' | 'phone';

export const TABLET_MIN_SHORT_SIDE_PX = 600;

/**
 * Kesin tablet tespiti (v0.2 #15):
 * - Dokunmatik yok -> 'desktop'
 * - Dokunmatik var + kısa kenar >= 600px -> 'tablet' (dokunmatik oynanış aktif)
 * - Dokunmatik var + kısa kenar < 600px -> 'phone' (dokunmatik oyun katmanı KESİNLİKLE kapalı)
 */
export function detectDeviceInputMode(
  hasTouch: boolean,
  width: number,
  height: number
): DeviceInputMode {
  if (!hasTouch) return 'desktop';
  const shortSide = Math.min(width, height);
  return shortSide >= TABLET_MIN_SHORT_SIDE_PX ? 'tablet' : 'phone';
}

export function getCurrentDeviceInputMode(): DeviceInputMode {
  if (typeof window === 'undefined') return 'desktop';
  const hasTouch =
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches);
  return detectDeviceInputMode(hasTouch, window.innerWidth, window.innerHeight);
}

export function useDeviceInputMode(): DeviceInputMode {
  const [mode, setMode] = useState<DeviceInputMode>(() => getCurrentDeviceInputMode());

  useEffect(() => {
    const update = () => setMode(getCurrentDeviceInputMode());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
    }
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', update);
      }
    };
  }, []);

  return mode;
}
