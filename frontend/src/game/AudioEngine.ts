import { WEAPONS, type CombatSourceId, type FirearmId } from '@breakshooter/shared';

/** Ana menü melodik retro savaş / taktik aksiyon müziği sabitleri (114 BPM, D minör, 8 ölçü / 64 adım) */
export const MENU_MUSIC_TARGET_GAIN = 0.26;
export const MENU_MUSIC_BPM = 114;
export const MENU_MUSIC_TOTAL_STEPS = 64;
const MENU_MUSIC_FADE_IN_TC = 0.21;
const MENU_MUSIC_FADE_OUT_TC = 0.11;
const MENU_MUSIC_STOP_DELAY_MS = 420;
const MENU_MUSIC_STEP_SEC = 60 / MENU_MUSIC_BPM / 2;
const MENU_MUSIC_STEP_MS = Math.round(MENU_MUSIC_STEP_SEC * 1000);

interface MenuLeadNote {
  readonly freq: number;
  readonly steps: number;
}

// Katman 1: 8 ölçülük (A–B bölümü) D minör retro savaş lead melodisi (D4–D5, 233–588 Hz)
const MENU_LEAD_NOTES: Readonly<Record<number, MenuLeadNote>> = {
  // Ölçü 1 (Dm, adım 0–7)
  0: { freq: 293.66, steps: 2 }, // D4
  2: { freq: 349.23, steps: 1 }, // F4
  3: { freq: 440.0, steps: 2 }, // A4
  5: { freq: 392.0, steps: 1 }, // G4
  6: { freq: 349.23, steps: 1 }, // F4
  7: { freq: 329.63, steps: 1 }, // E4
  // Ölçü 2 (Bb, adım 8–15)
  8: { freq: 349.23, steps: 2 }, // F4
  10: { freq: 293.66, steps: 2 }, // D4
  12: { freq: 233.08, steps: 1 }, // Bb3
  13: { freq: 293.66, steps: 1 }, // D4
  14: { freq: 349.23, steps: 2 }, // F4
  // Ölçü 3 (C, adım 16–23)
  16: { freq: 329.63, steps: 2 }, // E4
  18: { freq: 392.0, steps: 1 }, // G4
  19: { freq: 523.25, steps: 2 }, // C5
  21: { freq: 466.16, steps: 1 }, // Bb4
  22: { freq: 440.0, steps: 1 }, // A4
  23: { freq: 392.0, steps: 1 }, // G4
  // Ölçü 4 (Dm–A, adım 24–31)
  24: { freq: 440.0, steps: 4 }, // A4
  30: { freq: 392.0, steps: 1 }, // G4
  31: { freq: 440.0, steps: 1 }, // A4
  // Ölçü 5 (Dm, adım 32–39)
  32: { freq: 587.33, steps: 2 }, // D5
  34: { freq: 523.25, steps: 1 }, // C5
  35: { freq: 440.0, steps: 2 }, // A4
  37: { freq: 349.23, steps: 1 }, // F4
  38: { freq: 392.0, steps: 1 }, // G4
  39: { freq: 440.0, steps: 1 }, // A4
  // Ölçü 6 (Bb, adım 40–47)
  40: { freq: 466.16, steps: 2 }, // Bb4
  42: { freq: 440.0, steps: 1 }, // A4
  43: { freq: 392.0, steps: 1 }, // G4
  44: { freq: 349.23, steps: 2 }, // F4
  46: { freq: 293.66, steps: 2 }, // D4
  // Ölçü 7 (Gm, adım 48–55)
  48: { freq: 392.0, steps: 2 }, // G4
  50: { freq: 466.16, steps: 1 }, // Bb4
  51: { freq: 440.0, steps: 1 }, // A4
  52: { freq: 392.0, steps: 2 }, // G4
  54: { freq: 349.23, steps: 2 }, // F4
  // Ölçü 8 (A7 dönüş, adım 56–63)
  56: { freq: 329.63, steps: 3 }, // E4
  59: { freq: 277.18, steps: 1 }, // C#4
  60: { freq: 329.63, steps: 2 }, // E4
  62: { freq: 440.0, steps: 2 }, // A4
};

// Katman 2: 64 adımlık oktav zıplamalı ritmik staccato synth bas yürüyüşü
const MENU_BASS_WALK_HZ: readonly number[] = [
  // Ölçü 1: Dm (D2 / D3)
  73.42, 146.83, 73.42, 146.83, 73.42, 146.83, 73.42, 146.83,
  // Ölçü 2: Bb (Bb1 / Bb2)
  58.27, 116.54, 58.27, 116.54, 58.27, 116.54, 58.27, 116.54,
  // Ölçü 3: C (C2 / C3)
  65.41, 130.81, 65.41, 130.81, 65.41, 130.81, 65.41, 130.81,
  // Ölçü 4: Dm -> A (D2/D3 -> A1/A2)
  73.42, 146.83, 73.42, 146.83, 55.0, 110.0, 55.0, 110.0,
  // Ölçü 5: Dm (D2 / D3)
  73.42, 146.83, 73.42, 146.83, 73.42, 146.83, 73.42, 146.83,
  // Ölçü 6: Bb (Bb1 / Bb2)
  58.27, 116.54, 58.27, 116.54, 58.27, 116.54, 58.27, 116.54,
  // Ölçü 7: Gm (G1 / G2)
  49.0, 98.0, 49.0, 98.0, 49.0, 98.0, 49.0, 98.0,
  // Ölçü 8: A (A1 / A2)
  55.0, 110.0, 55.0, 110.0, 55.0, 110.0, 55.0, 110.0,
];

// Katman 3: Ölçü başı ve 5. adım kısa retro akor vuruşları (Dm, Bb, C, Dm/A, Gm, A)
const CHORD_DM: readonly number[] = [146.83, 174.61, 220.0];
const CHORD_BB: readonly number[] = [116.54, 146.83, 174.61];
const CHORD_C: readonly number[] = [130.81, 164.81, 196.0];
const CHORD_GM: readonly number[] = [146.83, 196.0, 233.08];
const CHORD_A: readonly number[] = [110.0, 138.59, 164.81];

const MENU_CHORD_STABS: Readonly<Record<number, readonly number[]>> = {
  0: CHORD_DM,
  4: CHORD_DM,
  8: CHORD_BB,
  12: CHORD_BB,
  16: CHORD_C,
  20: CHORD_C,
  24: CHORD_DM,
  28: CHORD_A,
  32: CHORD_DM,
  36: CHORD_DM,
  40: CHORD_BB,
  44: CHORD_BB,
  48: CHORD_GM,
  52: CHORD_GM,
  56: CHORD_A,
  60: CHORD_A,
};

interface TrackedMusicSource {
  readonly source: AudioScheduledSourceNode;
  readonly stopAt: number;
}

/**
 * v0.7.1 Düşük Gecikmeli & Çok Katmanlı Prosedürel Web Audio Motoru:
 * - `AudioContext({ latencyHint: 'interactive' })` + ilk jestte 1-örneklik sessiz warm-up
 * - 3 ana silah + Tisaş M1911 (.45) için çok katmanlı atış + AVM salon yansıması
 * - Silaha ve eksik fişek sayısına (Beretta 1–6) faz-kilitli metalik şarjör sesleri (iptal destekli)
 * - Belirgin rakip isabet, kafa vuruşu metalik kask tınısı & öldürücü çift tınılı bitiriş onayı
 * - Tamamen ayrışan kuru duvar/beton isabet sesi
 * - Sol/sağ ±%6 alternatifli sıcak AVM normal yürüyüş ayak sesi (Shift yavaş yürüme ve C/Ctrl eğilmede tamamen sessiz) + iniş darbesi
 * - Taktik bıçak, el bombası pim/atış/sekme/patlama, can yenileme iğnesi ve 1P ölüm yere düşme sesi
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private silentBuffer: AudioBuffer | null = null;
  private warmedUp = false;
  private volume = 0.7;
  private muted = false;
  private activeReloadNodes: AudioScheduledSourceNode[] = [];
  private stepAlternator: 1 | -1 = 1;

  // Ana sayfa prosedürel melodik retro savaş müziği durumu (sürekli drone/uğultu yok)
  private menuMusicActive = false;
  private menuMusicEnabled = true;
  private menuMusicPlaying = false;
  private menuMusicFadingOut = false;
  private pageHidden = false;
  private visibilityListenerAttached = false;
  private musicGain: GainNode | null = null;
  private musicActiveSources: TrackedMusicSource[] = [];
  private musicTimerId: ReturnType<typeof setInterval> | null = null;
  private musicStopTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private musicStepIndex = 0;

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.pageHidden = document.visibilityState === 'hidden';
    if (
      !this.pageHidden &&
      this.ctx &&
      this.ctx.state === 'suspended' &&
      this.shouldPlayMenuMusic()
    ) {
      this.resumeContext(this.ctx);
    }
    this.syncMenuMusic();
  };

  public setVolume(volumePercent: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.012);
    }
    this.syncMenuMusic();
  }

  public setMenuMusicActive(active: boolean): void {
    if (this.menuMusicActive === active) {
      if (active) this.syncMenuMusic();
      return;
    }
    this.menuMusicActive = active;
    if (active) {
      this.attachVisibilityListener();
      this.pageHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
    } else {
      this.detachVisibilityListener();
    }
    this.syncMenuMusic();
  }

  public setMenuMusicEnabled(enabled: boolean): void {
    if (this.menuMusicEnabled === enabled) return;
    this.menuMusicEnabled = enabled;
    this.syncMenuMusic();
  }

  public isMenuMusicPlaying(): boolean {
    return this.menuMusicPlaying && !this.menuMusicFadingOut;
  }

  public isMenuMusicActive(): boolean {
    return this.menuMusicActive;
  }

  public isMenuMusicEnabled(): boolean {
    return this.menuMusicEnabled;
  }

  /**
   * İlk kullanıcı jestinde çağrılır: ses bağlamını 'interactive' gecikmeyle başlatır
   * ve 1 örneklik sessiz tampon oynatarak ses hattını anında ısıtır (0 ms ilk atış).
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.warmedUp && this.silentBuffer) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = this.silentBuffer;
        src.connect(ctx.destination);
        src.start(0);
        this.warmedUp = true;
      } catch {
        // Ignore warm-up error
      }
    }
    if (ctx.state === 'running') {
      this.syncMenuMusic();
    }
  }

  public isWarmedUp(): boolean {
    return this.warmedUp;
  }

  private resumeContext(ctx: AudioContext): void {
    if (ctx.state !== 'suspended') return;
    const resumed = ctx.resume();
    if (resumed && typeof resumed.then === 'function') {
      void resumed
        .then(() => {
          this.syncMenuMusic();
        })
        .catch(() => undefined);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      } catch {
        this.ctx = new AudioCtx();
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // 0.60 sn paylaşımlı beyaz gürültü tamponu (patlama ve yankılar dahil, sıfır GC)
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
    }

    this.resumeContext(this.ctx);
    return this.ctx;
  }

  private canPlay(): boolean {
    return !this.muted && this.volume > 0.001;
  }

  private shouldPlayMenuMusic(): boolean {
    return (
      this.menuMusicActive &&
      this.menuMusicEnabled &&
      !this.pageHidden &&
      this.canPlay()
    );
  }

  private attachVisibilityListener(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerAttached = true;
  }

  private detachVisibilityListener(): void {
    if (!this.visibilityListenerAttached || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerAttached = false;
  }

  private syncMenuMusic(): void {
    if (!this.shouldPlayMenuMusic()) {
      if (this.menuMusicPlaying && !this.menuMusicFadingOut) {
        this.fadeOutMenuMusic();
      }
      return;
    }

    // Autoplay politikası: bağlam henüz açılmadıysa veya askıdaysa unlock() sonrası otomatik başlar
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    // Fade-out sırasında tekrar açılırsa mevcut müzik kazancını yumuşakça geri yükselt
    if (this.menuMusicPlaying && this.menuMusicFadingOut && this.musicGain) {
      if (this.musicStopTimeoutId !== null) {
        clearTimeout(this.musicStopTimeoutId);
        this.musicStopTimeoutId = null;
      }
      this.menuMusicFadingOut = false;
      const now = this.ctx.currentTime;
      if (typeof this.musicGain.gain.cancelScheduledValues === 'function') {
        this.musicGain.gain.cancelScheduledValues(now);
      }
      this.musicGain.gain.setTargetAtTime(
        MENU_MUSIC_TARGET_GAIN,
        now,
        MENU_MUSIC_FADE_IN_TC
      );
      if (this.musicTimerId === null) {
        this.musicTimerId = setInterval(() => this.triggerMenuMusicStep(), MENU_MUSIC_STEP_MS);
      }
      return;
    }

    if (!this.menuMusicPlaying) {
      this.startMenuMusic();
    }
  }

  private startMenuMusic(): void {
    if (!this.ctx || !this.masterGain) return;
    this.teardownMenuMusicNodes();

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(0.0001, now);
    musicGain.gain.setTargetAtTime(MENU_MUSIC_TARGET_GAIN, now, MENU_MUSIC_FADE_IN_TC);
    musicGain.connect(this.masterGain);
    this.musicGain = musicGain;

    this.menuMusicPlaying = true;
    this.menuMusicFadingOut = false;
    this.musicStepIndex = 0;

    this.triggerMenuMusicStep();
    this.musicTimerId = setInterval(() => this.triggerMenuMusicStep(), MENU_MUSIC_STEP_MS);
  }

  private fadeOutMenuMusic(): void {
    this.menuMusicFadingOut = true;
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }

    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      if (typeof this.musicGain.gain.cancelScheduledValues === 'function') {
        this.musicGain.gain.cancelScheduledValues(now);
      }
      this.musicGain.gain.setTargetAtTime(0.0001, now, MENU_MUSIC_FADE_OUT_TC);
    }

    if (this.musicStopTimeoutId !== null) {
      clearTimeout(this.musicStopTimeoutId);
    }
    this.musicStopTimeoutId = setTimeout(() => {
      this.teardownMenuMusicNodes();
    }, MENU_MUSIC_STOP_DELAY_MS);
  }

  private trackMenuMusicSource(source: AudioScheduledSourceNode, stopAt: number): void {
    this.musicActiveSources.push({ source, stopAt });
  }

  private pruneFinishedMenuMusicSources(currentTime: number): void {
    if (this.musicActiveSources.length === 0) return;
    let writeIdx = 0;
    for (let i = 0; i < this.musicActiveSources.length; i += 1) {
      const entry = this.musicActiveSources[i];
      if (entry.stopAt > currentTime) {
        this.musicActiveSources[writeIdx] = entry;
        writeIdx += 1;
      }
    }
    this.musicActiveSources.length = writeIdx;
  }

  private teardownMenuMusicNodes(): void {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.musicStopTimeoutId !== null) {
      clearTimeout(this.musicStopTimeoutId);
      this.musicStopTimeoutId = null;
    }

    for (let i = 0; i < this.musicActiveSources.length; i += 1) {
      const { source } = this.musicActiveSources[i];
      try {
        source.stop();
      } catch {
        // Zaten durmuş olabilir
      }
      try {
        if (typeof source.disconnect === 'function') {
          source.disconnect();
        }
      } catch {
        // Bağlantı kesme hatasını yok say
      }
    }
    this.musicActiveSources.length = 0;

    if (this.musicGain) {
      try {
        if (typeof this.musicGain.disconnect === 'function') {
          this.musicGain.disconnect();
        }
      } catch {
        // Bağlantı kesme hatasını yok say
      }
      this.musicGain = null;
    }

    this.menuMusicPlaying = false;
    this.menuMusicFadingOut = false;
  }

  private scheduleMusicFilteredTone(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    freqHz: number,
    cutoffStartHz: number,
    cutoffEndHz: number,
    gainPeak: number,
    attackSec = 0.01,
    q = 1.0,
    sustainRatio?: number
  ): void {
    if (!this.musicGain) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freqHz), startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(40, cutoffStartHz), startTime);
    if (cutoffEndHz !== cutoffStartHz) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, cutoffEndHz),
        startTime + Math.max(0.02, durationSec)
      );
    }
    filter.Q.value = q;

    const gain = ctx.createGain();
    const peak = Math.max(0.002, gainPeak);
    const attackEnd = startTime + Math.max(0.005, Math.min(attackSec, durationSec * 0.4));
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, attackEnd);
    if (sustainRatio !== undefined && durationSec > attackSec + 0.06) {
      const holdEnd = startTime + Math.max(attackSec + 0.02, durationSec * 0.78);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.002, peak * sustainRatio), holdEnd);
    }
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    const stopAt = startTime + durationSec + 0.02;
    osc.start(startTime);
    osc.stop(stopAt);
    this.trackMenuMusicSource(osc, stopAt);
  }

  private scheduleMenuKick(ctx: AudioContext, startTime: number, gainPeak = 0.30): void {
    if (!this.musicGain) return;
    const kickOsc = ctx.createOscillator();
    kickOsc.type = 'sine';
    kickOsc.frequency.setValueAtTime(140, startTime);
    kickOsc.frequency.exponentialRampToValueAtTime(48, startTime + 0.115);

    const kickGain = ctx.createGain();
    kickGain.gain.setValueAtTime(0.001, startTime);
    kickGain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.005);
    kickGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.13);

    kickOsc.connect(kickGain);
    kickGain.connect(this.musicGain);

    const stopAt = startTime + 0.15;
    kickOsc.start(startTime);
    kickOsc.stop(stopAt);
    this.trackMenuMusicSource(kickOsc, stopAt);
  }

  private scheduleMenuSnare(ctx: AudioContext, startTime: number, gainScale = 1.0): void {
    if (!this.musicGain) return;

    // Gürültü katmanı (1600–3600 Hz bandpass askeri trampet tel çıtırtısı)
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800, startTime);
      filter.frequency.exponentialRampToValueAtTime(1650, startTime + 0.1);
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.002, 0.16 * gainScale), startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.105);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      const noiseStopAt = startTime + 0.12;
      src.start(startTime);
      src.stop(noiseStopAt);
      this.trackMenuMusicSource(src, noiseStopAt);
    }

    // Kısa 190 Hz gövde tıkı
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(190, startTime);
    bodyOsc.frequency.exponentialRampToValueAtTime(125, startTime + 0.055);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(Math.max(0.002, 0.14 * gainScale), startTime);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.062);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.musicGain);

    const bodyStopAt = startTime + 0.075;
    bodyOsc.start(startTime);
    bodyOsc.stop(bodyStopAt);
    this.trackMenuMusicSource(bodyOsc, bodyStopAt);
  }

  private scheduleMenuHiHat(ctx: AudioContext, startTime: number): void {
    if (!this.musicGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, startTime);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.025);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    const stopAt = startTime + 0.035;
    src.start(startTime);
    src.stop(stopAt);
    this.trackMenuMusicSource(src, stopAt);
  }

  private triggerMenuMusicStep(): void {
    if (
      !this.ctx ||
      !this.musicGain ||
      !this.menuMusicPlaying ||
      this.menuMusicFadingOut ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    const ctx = this.ctx;
    this.pruneFinishedMenuMusicSources(ctx.currentTime);

    const step = this.musicStepIndex;
    this.musicStepIndex = (step + 1) % MENU_MUSIC_TOTAL_STEPS;
    const barIndex = Math.floor(step / 8);
    const barStep = step % 8;
    const now = ctx.currentTime + 0.01;

    // Katman 1: Belirgin Retro Lead Melodi (square + sıcak lowpass 2400 -> 1300 Hz, Q=1.0)
    const leadNote = MENU_LEAD_NOTES[step];
    if (leadNote !== undefined) {
      const leadDurationSec = Math.max(0.14, leadNote.steps * MENU_MUSIC_STEP_SEC * 0.92);
      this.scheduleMusicFilteredTone(
        ctx,
        now,
        leadDurationSec,
        'square',
        leadNote.freq,
        2400,
        1300,
        0.24,
        0.01,
        1.0,
        0.72
      );
    }

    // Katman 2: Ritmik Staccato Synth Bas (her 8'lik adımda oktav zıplamalı sawtooth)
    const bassFreq = MENU_BASS_WALK_HZ[step];
    if (bassFreq !== undefined) {
      this.scheduleMusicFilteredTone(
        ctx,
        now,
        0.16,
        'sawtooth',
        bassFreq,
        620,
        240,
        0.19,
        0.008,
        1.15
      );
    }

    // Katman 3: Ölçü başı ve 5. adımda kısa 3 sesli retro akor vuruşu
    const chord = MENU_CHORD_STABS[step];
    if (chord !== undefined) {
      const chordPeak = barStep === 0 ? 0.065 : 0.048;
      for (let i = 0; i < chord.length; i += 1) {
        this.scheduleMusicFilteredTone(
          ctx,
          now,
          0.35,
          'triangle',
          chord[i],
          1100,
          720,
          chordPeak,
          0.016,
          0.8,
          0.65
        );
      }
    }

    // Katman 4A: Net Askeri Marş Kick (ölçü içi 0, 4 ve geçiş ölçülerinde 6)
    if (barStep === 0 || barStep === 4 || (barStep === 6 && barIndex % 2 === 1)) {
      const kickPeak = barStep === 6 ? 0.24 : 0.30;
      this.scheduleMenuKick(ctx, now, kickPeak);
    }

    // Katman 4B: Askeri Trampet (2 & 6; 4. ve 8. ölçü sonunda 16'lık marş geçişi / snare roll)
    const isRollStart = step === 30 || step === 62;
    const isRollEnd = step === 31 || step === 63;
    if (isRollStart) {
      this.scheduleMenuSnare(ctx, now, 0.95);
      this.scheduleMenuSnare(ctx, now + MENU_MUSIC_STEP_SEC * 0.5, 0.72);
    } else if (isRollEnd) {
      this.scheduleMenuSnare(ctx, now, 0.85);
      this.scheduleMenuSnare(ctx, now + MENU_MUSIC_STEP_SEC * 0.5, 1.0);
    } else if (barStep === 2 || barStep === 6) {
      this.scheduleMenuSnare(ctx, now, 0.95);
    }

    // Katman 4C: Tek adımlarda hafif Hi-Hat ritim tiki (1, 3, 5, 7)
    if (barStep % 2 === 1) {
      this.scheduleMenuHiHat(ctx, now);
    }
  }

  private scheduleNoiseBurst(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    q = 1.0,
    trackForReload = false
  ): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        startTime + Math.max(0.01, durationSec)
      );
    }
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, gainPeak), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(startTime);
    src.stop(startTime + durationSec + 0.01);
    if (trackForReload) {
      this.activeReloadNodes.push(src);
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    trackForReload = false
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        startTime + Math.max(0.008, durationSec)
      );
    }
    gain.gain.setValueAtTime(Math.max(0.001, gainPeak), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.01);
    if (trackForReload) {
      this.activeReloadNodes.push(osc);
    }
  }

  /**
   * 3 ana silah ve Tisaş M1911 (.45) için çok katmanlı gerçekçi atış sesi + AVM salon yansıması.
   */
  public playShot(weaponId: FirearmId, distanceAttenuation = 1.0): void {
    if (!this.canPlay() || distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    if (weaponId === 'sniper') {
      // v1.3.0 Barrett M82 (.50 BMG, DESIGN_SYSTEM.md §7):
      // 1) Ağır göğüs bası (135 -> 38 Hz, 240 ms)
      this.scheduleTone(ctx, now, 0.24, 'sine', 135, 38, 0.48 * g);
      this.scheduleTone(ctx, now, 0.22, 'triangle', 120, 36, 0.36 * g);
      // 2) Süpersonik patlama çatlağı (highpass 950 Hz + bandpass 2400 -> 750 Hz, 180 ms)
      this.scheduleNoiseBurst(ctx, now, 0.085, 'highpass', 950, 950, 0.44 * g, 0.9);
      this.scheduleNoiseBurst(ctx, now, 0.18, 'bandpass', 2400, 750, 0.44 * g, 1.0);
      // 3) Endüstriyel yankı kuyruğu (t = 0.04s, lowpass 1100 -> 280 Hz, 420 ms)
      this.scheduleNoiseBurst(ctx, now + 0.04, 0.42, 'lowpass', 1100, 280, 0.24 * g, 0.75);
      // 4) t = 0.42s mekanik sürgü döngüsü (2 aşamalı metalik klik + kısa sürtünme)
      if (g >= 0.35) {
        this.scheduleTone(ctx, now + 0.42, 0.028, 'square', 1450, 920, 0.18 * g);
        this.scheduleNoiseBurst(ctx, now + 0.43, 0.065, 'bandpass', 2200, 1400, 0.14 * g, 1.8);
        this.scheduleTone(ctx, now + 0.56, 0.032, 'square', 1120, 1680, 0.18 * g);
        this.scheduleNoiseBurst(ctx, now + 0.56, 0.045, 'bandpass', 1800, 2600, 0.13 * g, 1.6);
      }
      return;
    }

    if (weaponId === 'shotgun') {
      this.scheduleTone(ctx, now, 0.17, 'triangle', 115, 34, 0.72 * g);
      this.scheduleTone(ctx, now, 0.08, 'sine', 78, 28, 0.45 * g);
      this.scheduleNoiseBurst(ctx, now, 0.145, 'lowpass', 1800, 420, 0.66 * g, 0.8);
      this.scheduleNoiseBurst(ctx, now, 0.032, 'bandpass', 2400, 1200, 0.34 * g, 1.1);
      this.scheduleNoiseBurst(ctx, now + 0.045, 0.19, 'lowpass', 900, 320, 0.24 * g, 0.7);
      return;
    }

    if (weaponId === 'pistol') {
      // Tisaş M1911 (.45 ACP, DESIGN_SYSTEM.md §7): tok alt-orta gövde + keskin namlu çatlağı + sürgü tıkı
      this.scheduleTone(ctx, now, 0.052, 'triangle', 260, 88, 0.42 * g);
      this.scheduleNoiseBurst(ctx, now, 0.068, 'bandpass', 3200, 1400, 0.48 * g, 1.0);
      this.scheduleTone(ctx, now + 0.028, 0.018, 'triangle', 3100, 1800, 0.18 * g);
      this.scheduleNoiseBurst(ctx, now + 0.036, 0.105, 'lowpass', 960, 380, 0.14 * g, 0.7);
      return;
    }

    if (weaponId === 'rifle') {
      this.scheduleNoiseBurst(ctx, now, 0.028, 'bandpass', 3200, 1100, 0.56 * g, 1.1);
      this.scheduleTone(ctx, now, 0.082, 'sawtooth', 210, 78, 0.34 * g);
      this.scheduleNoiseBurst(ctx, now, 0.085, 'lowpass', 1650, 480, 0.36 * g, 0.8);
      this.scheduleNoiseBurst(ctx, now + 0.038, 0.13, 'lowpass', 980, 380, 0.18 * g, 0.7);
      return;
    }

    // Kwc M11 Uzi
    this.scheduleTone(ctx, now, 0.048, 'square', 360, 125, 0.24 * g);
    this.scheduleTone(ctx, now, 0.016, 'triangle', 2600, 1700, 0.22 * g);
    this.scheduleNoiseBurst(ctx, now, 0.046, 'highpass', 2200, 1600, 0.32 * g, 0.9);
    this.scheduleNoiseBurst(ctx, now + 0.030, 0.085, 'lowpass', 1100, 440, 0.14 * g, 0.7);
  }

  /**
   * 0/0 boş mermi metalik kuru tetik sesi (çift metalik darbe, sıfır bas).
   */
  public playDryFire(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.014, 'square', 2400, 1850, 0.18);
    this.scheduleTone(ctx, now + 0.018, 0.010, 'triangle', 4100, 3100, 0.16);
    this.scheduleNoiseBurst(ctx, now, 0.012, 'highpass', 3400, 3400, 0.11);
  }

  /**
   * Devam eden çok aşamalı şarjör seslerini anında iptal eder (slot değişimi, ölüm, çıkış).
   */
  public cancelReload(): void {
    for (let i = 0; i < this.activeReloadNodes.length; i += 1) {
      try {
        this.activeReloadNodes[i].stop();
      } catch {
        // Zaten durmuş olabilir
      }
    }
    this.activeReloadNodes.length = 0;
  }

  /**
   * v0.7 Silaha ve eksik fişek sayısına faz-kilitli metalik şarjör doldurma zaman çizelgesi
   * (DESIGN_SYSTEM.md §7 — Beretta DT11 1..6 fişek).
   */
  public playReload(
    weaponId: FirearmId,
    shellCount: number = WEAPONS.shotgun.magazineSize
  ): void {
    this.cancelReload();
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;

    if (weaponId === 'sniper') {
      // v1.3.0 Barrett M82 (2.60s): 0.14s mandal -> 0.40s ağır kutu şarjör çıkarma ->
      // 1.72s ağır kilit darbesi -> 2.00s/2.26s mekanik sürgü çekiş & bırakma
      this.scheduleTone(ctx, now + 0.14, 0.026, 'square', 1240, 760, 0.18, true);
      this.scheduleNoiseBurst(ctx, now + 0.40, 0.14, 'bandpass', 1650, 820, 0.17, 2.0, true);
      this.scheduleTone(ctx, now + 0.42, 0.055, 'triangle', 420, 220, 0.18, true);

      // 1.72s: Yeni 5'lik ağır .50 BMG kutu şarjörü sertçe oturur
      this.scheduleTone(ctx, now + 1.72, 0.068, 'triangle', 290, 115, 0.34, true);
      this.scheduleTone(ctx, now + 1.73, 0.032, 'square', 1020, 640, 0.22, true);
      this.scheduleNoiseBurst(ctx, now + 1.72, 0.055, 'bandpass', 1400, 760, 0.21, 1.6, true);

      // 2.00s ağır sürgü çekiş -> 2.26s yaylı metalik şaklama
      this.scheduleNoiseBurst(ctx, now + 2.00, 0.09, 'bandpass', 2200, 1500, 0.18, 1.5, true);
      this.scheduleTone(ctx, now + 2.01, 0.038, 'square', 1480, 960, 0.2, true);
      this.scheduleTone(ctx, now + 2.26, 0.048, 'square', 1180, 740, 0.26, true);
      this.scheduleTone(ctx, now + 2.265, 0.042, 'triangle', 460, 210, 0.24, true);
      this.scheduleNoiseBurst(ctx, now + 2.26, 0.058, 'bandpass', 2500, 1200, 0.22, 1.6, true);
      return;
    }

    if (weaponId === 'pistol') {
      // Tisaş M1911 (1.35s): 0.08s kilit -> 0.24s çıkarma -> 0.92s oturtma -> 1.04s/1.16s sürgü şaklaması
      this.scheduleTone(ctx, now + 0.08, 0.018, 'square', 1480, 920, 0.17, true);
      this.scheduleNoiseBurst(ctx, now + 0.24, 0.065, 'bandpass', 2100, 1100, 0.16, 2.0, true);
      this.scheduleTone(ctx, now + 0.92, 0.040, 'triangle', 420, 185, 0.26, true);
      this.scheduleTone(ctx, now + 0.924, 0.022, 'square', 1380, 940, 0.20, true);
      this.scheduleNoiseBurst(ctx, now + 1.04, 0.070, 'bandpass', 1850, 2600, 0.16, 1.5, true);
      this.scheduleNoiseBurst(ctx, now + 1.16, 0.048, 'bandpass', 2900, 1350, 0.22, 1.5, true);
      this.scheduleTone(ctx, now + 1.16, 0.042, 'triangle', 480, 220, 0.24, true);
      this.scheduleTone(ctx, now + 1.165, 0.026, 'square', 1560, 980, 0.19, true);
      return;
    }

    if (weaponId === 'shotgun') {
      // Beretta DT11 (1.6s): 0.06s kırma -> N adet (1..6) kırmızı 12 cal fişek -> 1.42s tok kapanış
      const count = Math.max(
        1,
        Math.min(WEAPONS.shotgun.magazineSize, Math.round(shellCount))
      );
      // 0.06s: Üst mandal klik + namlu kırma metalik açılış
      this.scheduleTone(ctx, now + 0.06, 0.026, 'square', 1150, 720, 0.17, true);
      this.scheduleTone(ctx, now + 0.075, 0.065, 'triangle', 620, 280, 0.2, true);
      this.scheduleNoiseBurst(ctx, now + 0.07, 0.06, 'bandpass', 1900, 1100, 0.16, 2.0, true);

      // Eksik fişek sayısı kadar (1..4) tek tek plastik/pirinç sürtünme + hazne oturma tıkı
      for (let i = 0; i < count; i += 1) {
        const t = (0.20 + (i + 0.72) * (0.60 / count)) * 1.6;
        const slideStart = Math.max(0.14, t - 0.045);
        this.scheduleNoiseBurst(
          ctx,
          now + slideStart,
          0.032,
          'bandpass',
          2600,
          1650,
          0.13,
          1.9,
          true
        );
        this.scheduleTone(
          ctx,
          now + t,
          0.024,
          'triangle',
          1340 + 45 * i,
          760,
          0.2,
          true
        );
        this.scheduleTone(ctx, now + t + 0.004, 0.036, 'sine', 310, 180, 0.18, true);
      }

      // 1.42s: Ağır çelik namlu kapanış + kilit
      this.scheduleTone(ctx, now + 1.42, 0.058, 'triangle', 440, 140, 0.3, true);
      this.scheduleTone(ctx, now + 1.425, 0.028, 'square', 1620, 960, 0.21, true);
      this.scheduleNoiseBurst(ctx, now + 1.42, 0.048, 'bandpass', 2200, 850, 0.22, 1.5, true);
      return;
    }

    if (weaponId === 'rifle') {
      // Sarsılmaz MPT-76 (1.8s): 0.12s mandal -> 0.32s çıkarma -> 1.18s tok oturtma -> 1.38s/1.54s kurma kolu
      this.scheduleTone(ctx, now + 0.12, 0.022, 'square', 1420, 980, 0.16, true);
      this.scheduleNoiseBurst(ctx, now + 0.32, 0.095, 'bandpass', 1900, 950, 0.15, 2.2, true);
      this.scheduleTone(ctx, now + 0.33, 0.038, 'triangle', 540, 320, 0.15, true);

      // 1.18s: Yeni 7.62 şarjör tok oturtma
      this.scheduleTone(ctx, now + 1.18, 0.044, 'triangle', 380, 165, 0.28, true);
      this.scheduleTone(ctx, now + 1.19, 0.024, 'square', 1120, 760, 0.19, true);
      this.scheduleNoiseBurst(ctx, now + 1.18, 0.036, 'bandpass', 1600, 900, 0.18, 1.6, true);

      // 1.38s çekiş -> 1.54s yaylı bırakma metalik şaklaması
      this.scheduleNoiseBurst(ctx, now + 1.38, 0.055, 'highpass', 2600, 1900, 0.15, 1.4, true);
      this.scheduleTone(ctx, now + 1.39, 0.028, 'square', 1850, 1280, 0.18, true);
      this.scheduleTone(ctx, now + 1.54, 0.036, 'square', 1320, 820, 0.24, true);
      this.scheduleNoiseBurst(ctx, now + 1.54, 0.042, 'bandpass', 2800, 1400, 0.2, 1.6, true);
      return;
    }

      // Kwc M11 Uzi (1.4s): 0.10s kabza kilidi -> 0.20s hızlı çıkarma -> 0.90s dikey oturtma -> 1.04s/1.16s üst sürgü
    this.scheduleTone(ctx, now + 0.10, 0.020, 'square', 1650, 1120, 0.16, true);
    this.scheduleNoiseBurst(ctx, now + 0.20, 0.075, 'bandpass', 2400, 1300, 0.15, 2.0, true);
    // 0.90s: Hızlı dikey oturtma
    this.scheduleTone(ctx, now + 0.90, 0.036, 'triangle', 520, 240, 0.25, true);
    this.scheduleTone(ctx, now + 0.91, 0.022, 'square', 1520, 1080, 0.2, true);
    // 1.04s üst sürgü çekiş -> 1.16s tok metalik bolt bırakma
    this.scheduleNoiseBurst(ctx, now + 1.04, 0.042, 'highpass', 2800, 2200, 0.15, 1.5, true);
    this.scheduleTone(ctx, now + 1.05, 0.024, 'square', 2100, 1480, 0.18, true);
    this.scheduleTone(ctx, now + 1.16, 0.030, 'square', 1480, 960, 0.23, true);
    this.scheduleNoiseBurst(ctx, now + 1.16, 0.032, 'bandpass', 2600, 1400, 0.17, 1.6, true);
  }

  /** Ekipman/silah geçiş kısa mekanik onayı */
  public playEquipClick(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.024, 'triangle', 920, 1380, 0.15);
    this.scheduleTone(ctx, now + 0.032, 0.022, 'square', 1680, 1200, 0.12);
  }

  /** v1.3.0 Barrett M82 dürbün açılış/kapanış çok hafif 15 ms optik tıkı */
  public playScopeToggle(opening: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(
      ctx,
      now,
      0.015,
      'triangle',
      opening ? 1480 : 1220,
      opening ? 1960 : 920,
      0.11
    );
  }

  /**
   * v0.5 Belirgin Rakip İsabet & Kafa Vuruşu Kask Tınısı (DESIGN_SYSTEM.md §7):
   * Silah patlamasının arasından anında seçilen yüksek tınılı onay tiki +
   * organik gövde tok darbesi + kafa vuruşunda parlak kask/kafa tınısı +
   * öldürmede belirgin C6->G6 çift tınılı bitiriş.
   * Duvar isabetinden frekans ve karakter olarak tamamen ayrışır.
   */
  public playHit(
    isKill: boolean,
    source?: CombatSourceId,
    isHeadshot = false
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // 1. Silah patlamasını delen yüksek onay tiki (2450->1780 Hz + 3900->2600 Hz parlak tıklama)
    this.scheduleTone(ctx, now, 0.026, 'triangle', 2450, 1780, 0.56);
    this.scheduleTone(ctx, now, 0.018, 'triangle', 3900, 2600, 0.28);

    // 2. Organik gövde tok darbesi (165->78 Hz)
    this.scheduleTone(ctx, now, 0.048, 'sine', 165, 78, 0.44);

    // 3. Kaynak bazlı karakteristik doku (bıçak kesmesi / bomba patlama teyidi)
    if (source === 'knife') {
      this.scheduleTone(ctx, now, 0.055, 'sawtooth', 1450, 620, 0.22);
      this.scheduleNoiseBurst(ctx, now, 0.055, 'bandpass', 1450, 620, 0.28, 1.3);
    } else if (source === 'grenade') {
      this.scheduleTone(ctx, now, 0.036, 'triangle', 2100, 1850, 0.28);
    }

    // 4. v0.5 Kafa vuruşu: keskin kask kliki (3100->2200 Hz) + 1850 Hz metalik kask yankısı + kask çatlağı
    if (isHeadshot) {
      this.scheduleTone(ctx, now, 0.024, 'triangle', 3100, 2200, 0.58);
      this.scheduleTone(ctx, now, 0.072, 'sine', 1850, 1820, 0.36);
      this.scheduleTone(ctx, now, 0.048, 'sine', 2780, 2720, 0.18);
      this.scheduleNoiseBurst(ctx, now, 0.022, 'bandpass', 3200, 2100, 0.24, 1.8);
    }

    // 5. Öldürücü vuruş: belirgin çift tınılı bitiriş onayı (C6 -> G6)
    if (isKill) {
      this.scheduleTone(ctx, now + 0.012, 0.095, 'sine', 1046.5, 1040, 0.34);
      this.scheduleTone(ctx, now + 0.052, 0.135, 'sine', 1567.98, 1560, 0.36);
    }
  }

  /**
   * Duvara / AVM mimari yüzeyine isabet sesi:
   * Kuru beton/fayans çatlağı + mat taş sekmesi (oyuncu isabetindeki bas darbe, 2450 Hz tick ve C6/G6 YOK).
   */
  public playWallImpact(distanceMeters: number): void {
    if (!this.canPlay() || distanceMeters > 28) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const clampedDist = Math.max(0.5, Math.min(28, distanceMeters));
    const attenuation = Math.max(
      0.06,
      1 - Math.log(1 + clampedDist * 0.55) / Math.log(1 + 28 * 0.55)
    );
    const now = ctx.currentTime;

    // Kuru beton/fayans çatlağı (2800–4600 Hz, maks gain 0.24)
    this.scheduleNoiseBurst(ctx, now, 0.022, 'highpass', 2800, 4600, 0.24 * attenuation, 0.9);
    // Mat taş sekmesi (1450 -> 820 Hz, maks gain 0.10)
    this.scheduleTone(ctx, now + 0.004, 0.028, 'sine', 1450, 820, 0.10 * attenuation);
  }

  /**
   * Taktik Bıçak savurma sesi (hızlı hava yarma swoosh + hafif çelik fısıltısı).
   */
  public playMeleeSwing(distanceAttenuation = 1.0): void {
    if (!this.canPlay() || distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    this.scheduleNoiseBurst(ctx, now, 0.042, 'bandpass', 950, 2800, 0.28 * g, 1.4);
    this.scheduleNoiseBurst(ctx, now + 0.036, 0.082, 'bandpass', 2800, 520, 0.30 * g, 1.2);
    this.scheduleTone(ctx, now + 0.012, 0.024, 'sine', 3100, 2400, 0.09 * g);
  }

  /**
   * El bombası pim çekme ve fırlatma sesi.
   */
  public playGrenadeThrow(distanceAttenuation = 1.0): void {
    if (!this.canPlay() || distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    this.scheduleTone(ctx, now, 0.016, 'triangle', 3200, 2400, 0.2 * g);
    this.scheduleNoiseBurst(ctx, now + 0.018, 0.085, 'bandpass', 680, 1400, 0.24 * g, 1.1);
  }

  /**
   * El bombası zemin/duvar sekme tıkı (hız ve mesafeye duyarlı).
   */
  public playGrenadeBounce(distanceMeters: number, impactSpeed = 4.0): void {
    if (!this.canPlay() || distanceMeters > 26) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const distAtten = Math.max(0.08, 1 - distanceMeters / 26);
    const speedScale = Math.max(0.25, Math.min(1, impactSpeed / 7.5));
    const g = distAtten * speedScale;
    const now = ctx.currentTime;

    this.scheduleTone(ctx, now, 0.028, 'triangle', 820, 440, 0.26 * g);
    this.scheduleNoiseBurst(ctx, now, 0.018, 'bandpass', 2100, 1200, 0.14 * g, 1.8);
  }

  /**
   * El bombası alan patlaması: derin alt bas şok dalgası + enkaz patlaması + 70 ms AVM yankısı.
   */
  public playGrenadeExplode(distanceMeters: number): void {
    if (!this.canPlay() || distanceMeters > 40) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const clamped = Math.max(0, Math.min(36, distanceMeters));
    const g = Math.max(0.12, 1 - (clamped / 36) * 0.85);
    const now = ctx.currentTime;

    // Alt bas şok dalgası (95->24 Hz, 420 ms)
    this.scheduleTone(ctx, now, 0.42, 'triangle', 95, 24, 0.78 * g);
    this.scheduleTone(ctx, now, 0.36, 'sine', 72, 22, 0.62 * g);
    // Enkaz patlaması (1200->180 Hz, 460 ms)
    this.scheduleNoiseBurst(ctx, now, 0.46, 'lowpass', 1200, 180, 0.74 * g, 0.75);
    this.scheduleNoiseBurst(ctx, now, 0.09, 'bandpass', 2200, 700, 0.34 * g, 0.9);
    // 70 ms AVM salon yankısı (640->210 Hz, 320 ms)
    this.scheduleNoiseBurst(ctx, now + 0.07, 0.32, 'lowpass', 640, 210, 0.32 * g, 0.7);
  }

  /**
   * v0.7 Can Yenileme İğnesi başlangıç sesi (DESIGN_SYSTEM.md §7):
   * Kısa mekanik kapak/kilit tıkı + pnömatik enjeksiyon fısıltısı.
   */
  public playHealInjectStart(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    // t = 0: kısa mekanik kapak/kilit tıkı (1650 -> 920 Hz)
    this.scheduleTone(ctx, now, 0.018, 'triangle', 1650, 920, 0.28);
    this.scheduleTone(ctx, now, 0.012, 'square', 1650, 960, 0.08);
    // t = 0.06 sn: pnömatik enjeksiyon fısıltısı (1800 -> 3600 -> 1400 Hz, 190 ms)
    this.scheduleNoiseBurst(ctx, now + 0.06, 0.075, 'bandpass', 1800, 3600, 0.24, 2.4);
    this.scheduleNoiseBurst(ctx, now + 0.13, 0.12, 'bandpass', 3600, 1400, 0.22, 2.4);
  }

  /**
   * v0.7 Can Yenileme İğnesi tamamlanma sesi (DESIGN_SYSTEM.md §7):
   * Temiz, sıcak çift notalı can yenileme tınısı (C5 523.25 Hz -> G5 783.99 Hz + üst harmonik).
   */
  public playHealComplete(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.09, 'sine', 523.25, 523.25, 0.26);
    this.scheduleTone(ctx, now, 0.075, 'triangle', 523.25, 523.25, 0.08);
    this.scheduleTone(ctx, now + 0.075, 0.17, 'sine', 783.99, 783.99, 0.3);
    this.scheduleTone(ctx, now + 0.075, 0.08, 'sine', 1568, 1568, 0.08);
  }

  /** Hasar yeme darbe sesi */
  public playDamageTaken(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.095, 'sine', 145, 52, 0.42);
  }

  /** v0.4 1P ölümde yere düşme tok gövde ve zemin sürtünme sesi (t ≈ 0.42 sn) */
  public playDeathFall(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.14, 'sine', 135, 42, 0.48);
    this.scheduleTone(ctx, now, 0.125, 'triangle', 120, 44, 0.28);
    this.scheduleNoiseBurst(ctx, now, 0.11, 'lowpass', 420, 140, 0.26, 0.9);
  }

  /**
   * v0.9.1 Sol/sağ ±%6 alternatifli sıcak AVM normal yürüyüş ayak sesi (+%25).
   * Yalnızca 'walk' duruşunda çalınır; Shift yavaş yürüme ('slowWalk') ve
   * C/Ctrl eğilme ('crouch') derinlikli koruma olarak tamamen sessizdir.
   */
  public playFootstep(stance: 'walk' | 'slowWalk' | 'crouch' = 'walk'): void {
    if (stance !== 'walk' || !this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    this.stepAlternator = this.stepAlternator === 1 ? -1 : 1;
    const pitchFactor = this.stepAlternator === 1 ? 1.06 : 0.94;
    const now = ctx.currentTime;

    this.scheduleTone(
      ctx,
      now,
      0.042,
      'triangle',
      150 * pitchFactor,
      72 * pitchFactor,
      0.121875
    );
    this.scheduleNoiseBurst(
      ctx,
      now,
      0.044,
      'bandpass',
      480 * pitchFactor,
      420 * pitchFactor,
      0.154375,
      1.4
    );
  }

  /**
   * v0.5 Havadan yere inişte cameraLandingDip ile eşzamanlı tok taban darbesi.
   */
  public playLandingImpact(impactStrength01 = 0.7): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const s = Math.max(0.3, Math.min(1, impactStrength01));
    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.065, 'sine', 130, 52, 0.14 * s);
    this.scheduleNoiseBurst(ctx, now, 0.055, 'lowpass', 420, 240, 0.12 * s, 0.9);
  }

  /** Doğuş koruması sönme sesi */
  public playShieldDrop(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.11, 'sine', 720, 300, 0.14);
  }

  /** SON VURUŞ uzatma uyarı tonu */
  public playOvertime(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i += 1) {
      this.scheduleTone(ctx, now + i * 0.09, 0.28, 'sawtooth', notes[i], notes[i], 0.22);
    }
  }

  /** Maç sonu bitiş tonu */
  public playMatchEnd(didWin: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = didWin ? [523.25, 659.25, 1046.5] : [440, 392, 311.13];
    for (let i = 0; i < notes.length; i += 1) {
      this.scheduleTone(ctx, now + i * 0.11, 0.30, 'triangle', notes[i], notes[i], 0.24);
    }
  }

  /** Poligon hedef mankeni yıkılma sesi */
  public playTargetBreak(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.14, 'triangle', 420, 110, 0.3);
  }
}
