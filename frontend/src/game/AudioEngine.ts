import { WEAPONS, type CombatSourceId, type FirearmId } from '@breakshooter/shared';

/** Ana menü retro savaş ambiyansı sabitleri (~94 BPM, D Phrygian / D minör) */
export const MENU_MUSIC_TARGET_GAIN = 0.24;
const MENU_MUSIC_FADE_IN_TC = 0.21;
const MENU_MUSIC_FADE_OUT_TC = 0.11;
const MENU_MUSIC_STOP_DELAY_MS = 420;
const MENU_MUSIC_BPM = 94;
const MENU_MUSIC_STEP_MS = Math.round((60 / MENU_MUSIC_BPM / 2) * 1000);

// 32 adımlı (4 ölçü) seyrek karanlık taktik arpej motifi (D minör / Phrygian)
const MENU_ARPEGGIO_STEPS: readonly (number | null)[] = [
  146.83, null, 220.0, null, 174.61, null, 155.56, null,
  146.83, null, null, 220.0, 130.81, null, null, null,
  116.54, null, 174.61, null, 146.83, null, 155.56, null,
  110.0, null, null, 164.81, null, 174.61, null, 130.81,
];

// Ölçü başlarında sıcak alt-bas darbesi (D2 -> C2 -> Bb1 -> A1 -> C2)
const MENU_BASS_STEPS: Readonly<Record<number, number>> = {
  0: 73.42,
  8: 65.41,
  16: 58.27,
  24: 55.0,
  30: 65.41,
};

// Uzaktan gelen çok hafif, tok taktik perküsyon darbeleri
const MENU_KICK_STEPS = new Set<number>([0, 6, 8, 16, 22, 24]);
const MENU_RIM_STEPS = new Set<number>([4, 12, 20, 28]);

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

  // Ana sayfa prosedürel retro savaş ambiyans müziği durumu
  private menuMusicActive = false;
  private menuMusicEnabled = true;
  private menuMusicPlaying = false;
  private menuMusicFadingOut = false;
  private pageHidden = false;
  private visibilityListenerAttached = false;
  private musicGain: GainNode | null = null;
  private musicDroneNodes: AudioScheduledSourceNode[] = [];
  private musicCleanupNodes: AudioNode[] = [];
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

    // Fade-out sırasında tekrar açılırsa mevcut drone katmanını temizce geri yükselt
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

    // Katman 1A: D2 (73.42 Hz) düşük geçişli alt-bas drone
    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(73.42, now);

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(210, now);
    subFilter.Q.value = 0.9;

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.26, now);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(musicGain);

    // Katman 1B: Hafif detune edilmiş A2 karanlık pad drone + yavaş nefes alan LFO
    const padOsc = ctx.createOscillator();
    padOsc.type = 'sawtooth';
    padOsc.frequency.setValueAtTime(109.6, now);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(280, now);
    padFilter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.11, now);

    const lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.setValueAtTime(0.11, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(55, now);

    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);

    padOsc.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(musicGain);

    subOsc.start(now);
    padOsc.start(now);
    lfoOsc.start(now);

    this.musicDroneNodes.push(subOsc, padOsc, lfoOsc);
    this.musicCleanupNodes.push(
      subOsc,
      subFilter,
      subGain,
      padOsc,
      padFilter,
      padGain,
      lfoOsc,
      lfoGain
    );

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

  private teardownMenuMusicNodes(): void {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.musicStopTimeoutId !== null) {
      clearTimeout(this.musicStopTimeoutId);
      this.musicStopTimeoutId = null;
    }
    for (let i = 0; i < this.musicDroneNodes.length; i += 1) {
      try {
        this.musicDroneNodes[i].stop();
      } catch {
        // Zaten durmuş olabilir
      }
    }
    this.musicDroneNodes.length = 0;

    for (let i = 0; i < this.musicCleanupNodes.length; i += 1) {
      try {
        const node = this.musicCleanupNodes[i];
        if (typeof node.disconnect === 'function') {
          node.disconnect();
        }
      } catch {
        // Bağlantı kesme hatasını yok say
      }
    }
    this.musicCleanupNodes.length = 0;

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
    attackSec = 0.014,
    q = 1.1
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
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.002, gainPeak),
      startTime + Math.max(0.005, attackSec)
    );
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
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
    const step = this.musicStepIndex;
    this.musicStepIndex = (step + 1) % MENU_ARPEGGIO_STEPS.length;
    const now = ctx.currentTime + 0.01;

    // Katman 2A: Seyrek, yumuşak düşük geçişli retro synth arpej / taktik nabız
    const arpFreq = MENU_ARPEGGIO_STEPS[step];
    if (arpFreq !== null) {
      this.scheduleMusicFilteredTone(
        ctx,
        now,
        0.26,
        'triangle',
        arpFreq,
        720,
        260,
        0.16,
        0.014,
        1.1
      );
    }

    // Katman 2B: Ölçü başı sıcak alt-bas nabzı
    const bassFreq = MENU_BASS_STEPS[step];
    if (bassFreq !== undefined) {
      this.scheduleMusicFilteredTone(
        ctx,
        now,
        0.48,
        'triangle',
        bassFreq,
        185,
        115,
        0.24,
        0.018,
        0.8
      );
    }

    // Katman 3A: Uzaktan gelen çok hafif, tok perküsyon darbesi
    if (MENU_KICK_STEPS.has(step)) {
      const kickOsc = ctx.createOscillator();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(74, now);
      kickOsc.frequency.exponentialRampToValueAtTime(34, now + 0.14);

      const kickGain = ctx.createGain();
      kickGain.gain.setValueAtTime(0.001, now);
      kickGain.gain.exponentialRampToValueAtTime(0.24, now + 0.006);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      kickOsc.connect(kickGain);
      kickGain.connect(this.musicGain);

      kickOsc.start(now);
      kickOsc.stop(now + 0.17);
    }

    // Katman 3B: Çok hafif uzak taktik ritim fısıltısı
    if (MENU_RIM_STEPS.has(step) && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.026);
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      src.start(now);
      src.stop(now + 0.036);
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
