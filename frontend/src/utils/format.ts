import { normalizeRoomCode } from '@breakshooter/shared';

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSecondsDecimal(ms: number): string {
  const sec = Math.max(0, ms / 1000);
  return sec.toFixed(1);
}

export function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `/room/${code}`;
  return `${window.location.origin}/room/${code}`;
}

export function extractRoomCodeInput(raw: string): string {
  return normalizeRoomCode(raw);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function getPerfClass(fps: number): 'perf-good' | 'perf-warn' | 'perf-bad' {
  if (fps >= 55) return 'perf-good';
  if (fps >= 40) return 'perf-warn';
  return 'perf-bad';
}

export function getPingClass(ping: number): 'perf-good' | 'perf-warn' | 'perf-bad' {
  if (ping < 60) return 'perf-good';
  if (ping <= 120) return 'perf-warn';
  return 'perf-bad';
}
