import type { WeaponId } from '@breakshooter/shared';

/**
 * Harici MP3/WAV indirmeden Web Audio API ile prosedürel ses motoru.
 * Tek paylaşımlı beyaz gürültü tamponu ile sıfır GC yükü üretir.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.7;
  private muted = false;

  public setVolume(volumePercent: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // 0.35 sn paylaşımlı beyaz gürültü tamponu (tek seferlik üretim)
      const length = Math.floor(this.ctx.sampleRate * 0.35);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private canPlay(): boolean {
    return !this.muted && this.volume > 0.001;
  }

  /**
   * 3 silah için ayrışan prosedürel atış sesi.
   * distanceAttenuation: 1.0 (yerel oyuncu) -> 0.12 (uzak 3P)
   */
  public playShot(weaponId: WeaponId, distanceAttenuation = 1.0): void {
    if (!this.canPlay() || distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const gainScale = Math.max(0.05, Math.min(1, distanceAttenuation));

    if (weaponId === 'shotgun') {
      // 12 Cal. Yarı Otomatik Tüfek: tok düşük frekans patlama + 180ms filtrelenmiş gürültü
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(105, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
      oscGain.gain.setValueAtTime(0.68 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(oscGain);
      oscGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.2);

      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.18);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.62 * gainScale, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.2);
      return;
    }

    if (weaponId === 'rifle') {
      // Tam Otomatik Tüfek: orta-sert keskin mekanik atış + 75ms bant geçiren çatlama
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(225, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.075);
      oscGain.gain.setValueAtTime(0.32 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(oscGain);
      oscGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.09);

      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850, now);
      filter.Q.value = 0.9;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.45 * gainScale, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.09);
      return;
    }

    // Hafif Makineli Tüfek: hızlı yüksek tempolu tıkırtı + 45ms yüksek geçiren gürültü
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.045);
    oscGain.gain.setValueAtTime(0.22 * gainScale, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2200, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.30 * gainScale, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.055);
  }

  /** Keskin hitmarker isabet sesi ve öldürmede çift harmonik onay */
  public playHit(isKill: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Keskin isabet "tik" (1650 Hz, 35ms)
    const tick = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(1680, now);
    tick.frequency.exponentialRampToValueAtTime(1180, now + 0.036);
    tickGain.gain.setValueAtTime(0.42, now);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    tick.connect(tickGain);
    tickGain.connect(this.masterGain);
    tick.start(now);
    tick.stop(now + 0.045);

    if (isKill) {
      // Öldürme çift harmonik tok onay (880 Hz + 1320 Hz, 110ms)
      const freqs = [880, 1320];
      for (let i = 0; i < freqs.length; i += 1) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t0 = now + i * 0.028;
        osc.frequency.setValueAtTime(freqs[i], t0);
        g.gain.setValueAtTime(0.32, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.13);
      }
    }
  }

  /** Hasar yeme darbe sesi */
  public playDamageTaken(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Şarjör çıkarma / takma metalik klik */
  public playReload(stage: 'start' | 'finish'): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freqs = stage === 'start' ? [680, 480] : [540, 960];

    for (let i = 0; i < freqs.length; i += 1) {
      const t0 = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[i], t0);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, t0 + 0.04);
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    }
  }

  /** AVM zemin adım sesi (eğilirken %35 kısık) */
  public playFootstep(isCrouching: boolean, isSprinting: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const level = isCrouching ? 0.045 : isSprinting ? 0.14 : 0.1;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isSprinting ? 640 : 480, now);
    filter.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  /** Doğuş koruması sönme sesi */
  public playShieldDrop(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.11);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** SON VURUŞ uzatma uyarı tonu */
  public playOvertime(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i += 1) {
      const t0 = now + i * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i], t0);
      g.gain.setValueAtTime(0.22, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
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
      const t0 = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t0);
      g.gain.setValueAtTime(0.24, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    }
  }

  /** Poligon hedef mankeni yıkılma sesi */
  public playTargetBreak(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}
