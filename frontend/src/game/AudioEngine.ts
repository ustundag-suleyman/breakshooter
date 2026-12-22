import type { WeaponId } from '@breakshooter/shared';

/**
 * v0.2 Düşük Gecikmeli & Çok Katmanlı Prosedürel Web Audio Motoru:
 * - `AudioContext({ latencyHint: 'interactive' })` + ilk jestte 1-örneklik sessiz warm-up
 * - 3 silah için çok katmanlı atış + AVM salon yansıması (slapback)
 * - Silaha özel çok aşamalı metalik şarjör sesleri (iptal destekli)
 * - Kuru tetik (0/0 boş mermi)
 * - Belirgin biçimde ayrışan Oyuncu İsabeti vs Duvar İsabeti sesleri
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

  public setVolume(volumePercent: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.012);
    }
  }

  /**
   * İlk kullanıcı jestinde çağrılır: ses bağlamını 'interactive' gecikmeyle başlatır
   * ve 1 örneklik sessiz tampon oynatarak ses hattını anında ısıtır (0 ms ilk atış).
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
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
  }

  public isWarmedUp(): boolean {
    return this.warmedUp;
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

      // 0.40 sn paylaşımlı beyaz gürültü tamponu (tek seferlik üretim, sıfır GC yükü)
      const length = Math.floor(this.ctx.sampleRate * 0.4);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private canPlay(): boolean {
    return !this.muted && this.volume > 0.001;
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
    osc.frequency.setValueAtTime(Math.max(25, freqStart), startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(25, freqEnd),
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
   * 3 silah için çok katmanlı gerçekçi atış sesi + AVM salon yansıması (DESIGN_SYSTEM.md §6.4 B).
   */
  public playShot(weaponId: WeaponId, distanceAttenuation = 1.0): void {
    if (!this.canPlay() || distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    if (weaponId === 'shotgun') {
      // Beretta Superpoze: derin çift namlu patlaması + ağız çatlağı + 45ms AVM salon yansıması
      this.scheduleTone(ctx, now, 0.17, 'triangle', 115, 34, 0.72 * g);
      this.scheduleTone(ctx, now, 0.08, 'sine', 78, 28, 0.45 * g);
      this.scheduleNoiseBurst(ctx, now, 0.145, 'lowpass', 1800, 420, 0.66 * g, 0.8);
      this.scheduleNoiseBurst(ctx, now, 0.032, 'bandpass', 2400, 1200, 0.34 * g, 1.1);
      // AVM salon yansıması (45ms gecikme, 900Hz alçak geçiren, %24 seviye)
      this.scheduleNoiseBurst(ctx, now + 0.045, 0.19, 'lowpass', 900, 320, 0.24 * g, 0.7);
      return;
    }

    if (weaponId === 'rifle') {
      // Sarsılmaz MPT-76: 7.62 supersonic crack + mekanik sürgü gövdesi + 38ms AVM slapback
      this.scheduleNoiseBurst(ctx, now, 0.028, 'bandpass', 3200, 1100, 0.56 * g, 1.1);
      this.scheduleTone(ctx, now, 0.082, 'sawtooth', 210, 78, 0.34 * g);
      this.scheduleNoiseBurst(ctx, now, 0.085, 'lowpass', 1650, 480, 0.36 * g, 0.8);
      // AVM salon slapback (38ms gecikme, %18 seviye)
      this.scheduleNoiseBurst(ctx, now + 0.038, 0.13, 'lowpass', 980, 380, 0.18 * g, 0.7);
      return;
    }

    // M11 UZI: sıkı 9mm patlama + hızlı metalik bolt tıklaması + yüksek geçiren gürültü + 30ms yansıma
    this.scheduleTone(ctx, now, 0.048, 'square', 360, 125, 0.24 * g);
    this.scheduleTone(ctx, now, 0.016, 'triangle', 2600, 1700, 0.22 * g);
    this.scheduleNoiseBurst(ctx, now, 0.046, 'highpass', 2200, 1600, 0.32 * g, 0.9);
    // Hafif AVM yansıması (30ms gecikme, %14 seviye)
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
   * Devam eden çok aşamalı şarjör seslerini anında iptal eder (ölüm, silah değişimi, çıkış).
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
   * Silaha özel çok aşamalı metalik şarjör doldurma zaman çizelgesi (DESIGN_SYSTEM.md §6.4 B).
   */
  public playReload(weaponId: WeaponId): void {
    this.cancelReload();
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;

    if (weaponId === 'shotgun') {
      // Beretta Superpoze (1.6s): 0.05s baskül kırma -> 0.55s & 0.95s 2 fişek -> 1.42s ağır çelik kapama
      // 0.05s: mandal + kırma
      this.scheduleTone(ctx, now + 0.05, 0.032, 'square', 920, 560, 0.16, true);
      this.scheduleNoiseBurst(ctx, now + 0.06, 0.05, 'bandpass', 1800, 1200, 0.14, 2.0, true);
      // 0.55s: 1. fişek sürtünme + tık
      this.scheduleNoiseBurst(ctx, now + 0.52, 0.045, 'bandpass', 2400, 1600, 0.11, 1.8, true);
      this.scheduleTone(ctx, now + 0.55, 0.025, 'triangle', 1280, 740, 0.17, true);
      // 0.95s: 2. fişek sürtünme + tık
      this.scheduleNoiseBurst(ctx, now + 0.92, 0.045, 'bandpass', 2500, 1700, 0.11, 1.8, true);
      this.scheduleTone(ctx, now + 0.95, 0.025, 'triangle', 1360, 780, 0.17, true);
      // 1.42s: ağır çelik baskül kapama
      this.scheduleTone(ctx, now + 1.42, 0.055, 'triangle', 460, 150, 0.28, true);
      this.scheduleTone(ctx, now + 1.425, 0.03, 'square', 1550, 920, 0.2, true);
      this.scheduleNoiseBurst(ctx, now + 1.42, 0.045, 'bandpass', 2200, 900, 0.2, 1.5, true);
      return;
    }

    if (weaponId === 'rifle') {
      // Sarsılmaz MPT-76 (1.8s): 0.12s mandal -> 0.35s çıkarma sürtünmesi -> 1.05s tok oturtma -> 1.48s sürgü şaklaması
      this.scheduleTone(ctx, now + 0.12, 0.022, 'square', 1420, 980, 0.15, true);
      this.scheduleNoiseBurst(ctx, now + 0.34, 0.09, 'bandpass', 1900, 950, 0.14, 2.2, true);
      this.scheduleTone(ctx, now + 0.35, 0.035, 'triangle', 540, 320, 0.14, true);
      // 1.05s: tok şarjör oturtma
      this.scheduleTone(ctx, now + 1.05, 0.042, 'triangle', 380, 165, 0.26, true);
      this.scheduleTone(ctx, now + 1.06, 0.022, 'square', 1120, 760, 0.17, true);
      this.scheduleNoiseBurst(ctx, now + 1.05, 0.035, 'bandpass', 1600, 900, 0.16, 1.6, true);
      // 1.48s: sürgü / kurma kolu çekip bırakma şaklaması
      this.scheduleNoiseBurst(ctx, now + 1.46, 0.05, 'highpass', 2600, 1900, 0.15, 1.4, true);
      this.scheduleTone(ctx, now + 1.48, 0.026, 'square', 1850, 1280, 0.18, true);
      this.scheduleTone(ctx, now + 1.57, 0.034, 'square', 1320, 820, 0.22, true);
      this.scheduleNoiseBurst(ctx, now + 1.57, 0.035, 'bandpass', 2800, 1400, 0.18, 1.6, true);
      return;
    }

    // M11 UZI (1.4s): 0.10s kabza çıkarma -> 0.78s dikey oturtma -> 1.18s üst kurma kolu çekme
    this.scheduleTone(ctx, now + 0.10, 0.022, 'square', 1650, 1120, 0.15, true);
    this.scheduleNoiseBurst(ctx, now + 0.13, 0.075, 'bandpass', 2400, 1300, 0.13, 2.0, true);
    // 0.78s: dikey şarjör klik & oturtma
    this.scheduleTone(ctx, now + 0.78, 0.034, 'triangle', 520, 240, 0.23, true);
    this.scheduleTone(ctx, now + 0.79, 0.02, 'square', 1520, 1080, 0.18, true);
    // 1.18s: üst kurma kolu çekip bırakma
    this.scheduleNoiseBurst(ctx, now + 1.16, 0.04, 'highpass', 2800, 2200, 0.14, 1.5, true);
    this.scheduleTone(ctx, now + 1.18, 0.024, 'square', 2100, 1480, 0.18, true);
    this.scheduleTone(ctx, now + 1.25, 0.028, 'square', 1480, 960, 0.2, true);
  }

  /** Poligon silah seçme/yenileme kısa mekanik onayı */
  public playEquipClick(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.024, 'triangle', 920, 1380, 0.15);
    this.scheduleTone(ctx, now + 0.032, 0.022, 'square', 1680, 1200, 0.12);
  }

  /**
   * Oyuncuya (veya hedef mankene) isabet sesi:
   * Tok organik gövde darbesi + keskin hitmarker tiki (duvar isabetinden tamamen ayrışır).
   */
  public playHit(isKill: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // 1. Organik tok darbe (145 -> 72 Hz, 45ms)
    this.scheduleTone(ctx, now, 0.045, 'sine', 145, 72, 0.42);
    this.scheduleTone(ctx, now, 0.036, 'triangle', 195, 92, 0.22);

    // 2. Keskin hitmarker onay tiki (1680 -> 1240 Hz, 28ms)
    this.scheduleTone(ctx, now, 0.028, 'triangle', 1680, 1240, 0.40);

    if (isKill) {
      // Öldürücü vuruş: sıcak çift harmonik (880 Hz + 1320 Hz, 105ms)
      this.scheduleTone(ctx, now + 0.014, 0.105, 'sine', 880, 860, 0.30);
      this.scheduleTone(ctx, now + 0.038, 0.11, 'sine', 1320, 1290, 0.28);
    }
  }

  /**
   * Duvara / AVM mimari yüzeyine isabet sesi:
   * Kuru beton/taş/fayans çatlağı + ince sekme tınısı (oyuncu darbesindeki tok bas ve hitmarker tiki YOK).
   */
  public playWallImpact(distanceMeters: number): void {
    if (!this.canPlay() || distanceMeters > 28) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    // Logaritmik mesafe sönümü (<= 28m)
    const clampedDist = Math.max(0.5, Math.min(28, distanceMeters));
    const attenuation = Math.max(
      0.06,
      1 - Math.log(1 + clampedDist * 0.55) / Math.log(1 + 28 * 0.55)
    );
    const g = attenuation * 0.62;
    const now = ctx.currentTime;

    // Kuru beton/taş çatlağı (2400–4800 Hz yüksek geçiren 24ms gürültü)
    this.scheduleNoiseBurst(ctx, now, 0.024, 'highpass', 2900, 4400, 0.38 * g, 0.9);
    // İnce taş/fayans sekme tınısı (1950 -> 950 Hz, 36ms)
    this.scheduleTone(ctx, now + 0.004, 0.036, 'sine', 1950, 950, 0.14 * g);
  }

  /** Hasar yeme darbe sesi */
  public playDamageTaken(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.095, 'sine', 145, 52, 0.42);
  }

  /** AVM zemin adım sesi (eğilirken kısık) */
  public playFootstep(isCrouching: boolean, isSprinting: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const level = isCrouching ? 0.045 : isSprinting ? 0.14 : 0.1;
    this.scheduleNoiseBurst(
      ctx,
      now,
      0.045,
      'bandpass',
      isSprinting ? 640 : 480,
      isSprinting ? 520 : 420,
      level,
      1.4
    );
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
