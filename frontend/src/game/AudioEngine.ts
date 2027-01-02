import {
  WEAPONS,
  type CombatSourceId,
  type FirearmId,
  type MapId,
  type SlideKind,
} from '@breakshooter/shared';
import type { SurfaceMaterial } from './audioSurface.ts';
import type { AudioMode } from './settings.ts';

export type { AudioMode, SurfaceMaterial };

/** Ana sayfa MP3 tema müziği sabitleri (Makai Symphony - Dragon Castle, CC BY-NC 3.0) */
export const MENU_MUSIC_SRC = '/audio/menu-theme.mp3';
export const MENU_MUSIC_TARGET_GAIN = 0.05;
export const MENU_MUSIC_INTRO_GAIN = 0.12;
const MENU_MUSIC_FADE_IN_MS = 600;
const MENU_MUSIC_FADE_OUT_MS = 320;
const MENU_MUSIC_INTRO_FADE_OUT_MS = 1300;
const MENU_MUSIC_FADE_STEP_MS = 20;

const HELI_ROTOR_BASE_GAIN = 0.56;
const HELI_ROTOR_CLASSIC_GAIN = 0.24;
const HELI_ROTOR_REF_DIST = 14;
const HELI_ROTOR_MAX_DIST = 120;
const HELI_ROTOR_ROLLOFF = 0.9;
const HELI_ROPE_SLIDE_GAIN = 0.38;
const HELI_ROPE_SLIDE_CLASSIC_GAIN = 0.16;

/** CC0 1.0 gerçekçi efekt ve ortam ses paketi sabitleri */
export const SFX_BASE_PATH = '/audio/sfx/';
export const MAX_WORLD_VOICES = 18;
const AMBIENCE_GAIN_AVM = 0.065;
const AMBIENCE_GAIN_PORT = 0.08;
const AMBIENCE_GAIN_DESERT = 0.055;
const AMBIENCE_GAIN_SNOW_BASE = 0.06;
const PRELOAD_BATCH_SIZE = 6;

/** Gerçekçi mod Ton A ateşli silah isabet kazançları (silahın kendi atış tamponu) */
const FIREARM_HIT_TONE_A_GAIN: Record<FirearmId, number> = {
  rifle: 0.58,
  shotgun: 0.62,
  smg: 0.76,
  sniper: 0.54,
  pistol: 0.56,
};

function isFirearmSource(source?: CombatSourceId): source is FirearmId {
  return (
    source === 'rifle' ||
    source === 'shotgun' ||
    source === 'smg' ||
    source === 'sniper' ||
    source === 'pistol'
  );
}

export interface SpatialAudioOptions {
  position?: { x: number; y: number; z: number };
  surface?: SurfaceMaterial;
  maxDistance?: number;
  refDistance?: number;
}

export type SfxKey =
  | 'shot-shotgun'
  | 'shot-rifle'
  | 'shot-smg'
  | 'shot-sniper'
  | 'shot-pistol'
  | 'dry-fire'
  | 'reload-rifle'
  | 'reload-pistol'
  | 'reload-smg'
  | 'reload-shotgun-rack'
  | 'reload-shotgun-shell'
  | 'equip-click'
  | 'grenade-explode'
  | 'grenade-bounce'
  | 'grenade-throw'
  | 'melee-swing'
  | 'wall-impact-concrete'
  | 'wall-impact-metal'
  | 'hit-body'
  | 'hit-headshot'
  | 'heal-start'
  | 'death-fall'
  | 'target-break'
  | 'step-tile-1'
  | 'step-tile-2'
  | 'step-tile-3'
  | 'step-tile-4'
  | 'step-asphalt-1'
  | 'step-asphalt-2'
  | 'step-asphalt-3'
  | 'step-asphalt-4'
  | 'step-metal-1'
  | 'step-metal-2'
  | 'step-metal-3'
  | 'step-metal-4'
  | 'land-hard'
  | 'land-metal'
  | 'ambience-avm'
  | 'ambience-port'
  | 'heli-rotor'
  | 'heli-rope-deploy'
  | 'heli-rope-slide';

/** Önce yüklenen kritik çatışma, hareket, ölüm ve helikopter iniş efektleri (30 dosya) */
export const PRIORITY_SFX_KEYS: readonly SfxKey[] = [
  'shot-shotgun',
  'shot-rifle',
  'shot-smg',
  'shot-sniper',
  'shot-pistol',
  'hit-body',
  'hit-headshot',
  'death-fall',
  'grenade-explode',
  'grenade-bounce',
  'grenade-throw',
  'wall-impact-concrete',
  'wall-impact-metal',
  'step-tile-1',
  'step-tile-2',
  'step-tile-3',
  'step-tile-4',
  'step-asphalt-1',
  'step-asphalt-2',
  'step-asphalt-3',
  'step-asphalt-4',
  'step-metal-1',
  'step-metal-2',
  'step-metal-3',
  'step-metal-4',
  'land-hard',
  'land-metal',
  'heli-rotor',
  'heli-rope-deploy',
  'heli-rope-slide',
] as const;

/** İkincil mekanik, şarjör ve ortam döngüleri (12 dosya) */
export const SECONDARY_SFX_KEYS: readonly SfxKey[] = [
  'dry-fire',
  'equip-click',
  'melee-swing',
  'heal-start',
  'target-break',
  'reload-rifle',
  'reload-pistol',
  'reload-smg',
  'reload-shotgun-rack',
  'reload-shotgun-shell',
  'ambience-avm',
  'ambience-port',
] as const;

export const ALL_SFX_KEYS: readonly SfxKey[] = [
  ...PRIORITY_SFX_KEYS,
  ...SECONDARY_SFX_KEYS,
] as const;

type VoicePriority = 'local' | 'world_high' | 'world_low';

interface ActiveWorldVoice {
  src: AudioBufferSourceNode;
  priority: 'world_high' | 'world_low';
  endsAt: number;
}

interface PlayBufferSampleOptions {
  key: SfxKey;
  gain: number;
  startOffsetSec?: number;
  playbackRate?: number;
  pitchJitter?: number;
  gainJitter?: number;
  spatial?: SpatialAudioOptions;
  defaultRefDistance?: number;
  defaultMaxDistance?: number;
  defaultRolloff?: number;
  priority?: VoicePriority;
  trackForReload?: boolean;
}

/**
 * Mesafeye bağlı düşük geçiren filtre kesim frekansını hesaplar:
 * yakında (~refDistance) 19.5 kHz parlak, uzakta (~maxDistance) 1.9 kHz boğuk.
 */
export function computeDistanceLowpassHz(
  distanceMeters: number,
  refDistance: number,
  maxDistance: number
): number {
  const safeRef = Math.max(0.5, refDistance);
  const safeMax = Math.max(safeRef + 1, maxDistance);
  const t = Math.max(0, Math.min(1, (distanceMeters - safeRef) / (safeMax - safeRef)));
  const nearHz = 19500;
  const farHz = 1900;
  const hz = nearHz * Math.pow(farHz / nearHz, t);
  return Math.max(1600, Math.min(20000, hz));
}

/**
 * v1.4.0 Çift Modlu (Gerçekçi CC0 + Klasik Sentez) 3D Web Audio Motoru:
 * - `audioMode === 'realistic'`: 39 adet CC0 1.0 `.m4a` örneği, mikro perde/kazanç varyasyonu,
 *   HRTF 3D `PannerNode`, mesafe lowpass filtresi, zemin bazlı adımlar, harita ortam döngüleri
 *   ve 18 seslik dünya ses havuzu + master `DynamicsCompressorNode` koruması.
 * - `audioMode === 'classic'` (veya tampon henüz yüklenmemişse/hata durumunda):
 *   mevcut düşük gecikmeli çok katmanlı prosedürel sentez motoruna eksiksiz ve kesintisiz dönüş.
 * - Ana sayfa müziği: HTMLAudioElement üzerinden streaming MP3 akışı (fade-in/out + autoplay güvenli).
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private silentBuffer: AudioBuffer | null = null;
  private warmedUp = false;
  private volume = 0.7;
  private muted = false;
  private audioMode: AudioMode = 'realistic';
  private activeReloadNodes: AudioScheduledSourceNode[] = [];
  private stepAlternator: 1 | -1 = 1;
  private stepVariantCounter = 0;
  private lastLocalShotAt = -Infinity;

  // CC0 tampon önbelleği, 3D dinleyici, dünya ses havuzu ve harita ortam döngüsü
  private readonly sfxBuffers = new Map<SfxKey, AudioBuffer>();
  private readonly sfxLoadingKeys = new Set<SfxKey>();
  private preloadRunning = false;
  private readonly activeWorldVoices: ActiveWorldVoice[] = [];
  private readonly listenerPos = { x: 0, y: 1.62, z: 0 };
  private mapAmbienceId: MapId | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceMapLoaded: MapId | null = null;
  private ambienceExtraNodes: AudioScheduledSourceNode[] = [];
  private desertNoiseBuffer: AudioBuffer | null = null;

  // Ana sayfa ve sinematik helikopter iniş streaming MP3 müziği durumu
  private menuAudio: HTMLAudioElement | null = null;
  private menuMusicActive = false;
  private introMusicActive = false;
  private menuMusicEnabled = true;
  private menuMusicPlaying = false;
  private menuMusicFadingOut = false;
  private menuMusicPlayPending = false;
  private menuMusicBlockedByAutoplay = false;
  private menuMusicPlayAttemptId = 0;
  private menuFadeTimerId: ReturnType<typeof setInterval> | null = null;
  private menuFadeTargetVolume = 0;
  private pageHidden = false;
  private visibilityListenerAttached = false;

  // Helikopter 3D pervane ve halat süzülme döngüleri
  private heliRotorActive = false;
  private heliRotorUsingBuffer = false;
  private heliRotorNodes: AudioScheduledSourceNode[] = [];
  private heliRotorGain: GainNode | null = null;
  private heliRotorFilter: BiquadFilterNode | null = null;
  private heliRotorPanner: PannerNode | null = null;
  private readonly heliRotorPos = { x: 0, y: 15, z: 0 };
  private heliRotorGainScale = 1.0;

  private heliRopeSlideActive = false;
  private heliRopeSlideUsingBuffer = false;
  private heliRopeSlideNodes: AudioScheduledSourceNode[] = [];
  private heliRopeSlideGain: GainNode | null = null;

  // v1.9.0 BO7 Kayma (Slide) sürtünme sesi kaynakları (sourceId: 'local' veya uzak oyuncu ID)
  private readonly activeSlides = new Map<
    string,
    { nodes: AudioScheduledSourceNode[]; gain: GainNode }
  >();

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.pageHidden = document.visibilityState === 'hidden';
    this.syncMenuMusic(!this.pageHidden);
    this.syncMapAmbience();
    if (this.pageHidden) {
      this.tearDownHeliRotorNodes(true);
      this.tearDownHeliRopeSlideNodes(true);
    } else {
      if (this.heliRotorActive) this.rebuildHeliRotorGraph();
      if (this.heliRopeSlideActive) this.rebuildHeliRopeSlideGraph();
    }
  };

  public setAudioMode(mode: AudioMode): void {
    const normalized: AudioMode = mode === 'classic' ? 'classic' : 'realistic';
    if (this.audioMode === normalized) return;
    this.audioMode = normalized;

    if (normalized === 'classic') {
      this.stopMapAmbience(true);
      if (this.heliRotorActive) {
        this.rebuildHeliRotorGraph();
      }
      if (this.heliRopeSlideActive) {
        this.rebuildHeliRopeSlideGraph();
      }
      return;
    }

    if (this.ctx) {
      this.preloadBuffers(this.ctx);
      this.syncMapAmbience();
      if (this.heliRotorActive) {
        this.rebuildHeliRotorGraph();
      }
      if (this.heliRopeSlideActive) {
        this.rebuildHeliRopeSlideGraph();
      }
    }
  }

  public getAudioMode(): AudioMode {
    return this.audioMode;
  }

  public hasBuffer(key: SfxKey): boolean {
    return this.sfxBuffers.has(key);
  }

  public getActiveWorldVoiceCount(): number {
    return this.activeWorldVoices.length;
  }

  public isMapAmbiencePlaying(): boolean {
    return this.ambienceSource !== null;
  }

  public getMapAmbienceId(): MapId | null {
    return this.mapAmbienceId;
  }

  public setVolume(volumePercent: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.012);
    }
    this.syncMenuMusic(false);
    this.syncMapAmbience();
  }

  public setMenuMusicActive(active: boolean): void {
    if (this.menuMusicActive === active) {
      if (active) this.syncMenuMusic(true);
      return;
    }
    this.menuMusicActive = active;
    if (active) {
      this.pageHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
    }
    this.syncVisibilityListener();
    this.syncMenuMusic(active);
  }

  /**
   * Terk Edilmiş Liman helikopter iniş sekansı boyunca tema müziğini kesintisiz
   * ve daha dolgun (MENU_MUSIC_INTRO_GAIN = 0.12) sürdürür; false olunca ~1.3 sn
   * yumuşak fade-out ile sönerek liman ortam rüzgarına yerini bırakır.
   */
  public setIntroMusicActive(active: boolean): void {
    if (this.introMusicActive === active) {
      if (active) this.syncMenuMusic(true);
      return;
    }
    this.introMusicActive = active;
    if (active) {
      this.pageHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
    }
    this.syncVisibilityListener();

    if (!active && !this.menuMusicActive) {
      if (this.menuMusicPlaying && !this.menuMusicFadingOut) {
        this.fadeOutMenuMusic(MENU_MUSIC_INTRO_FADE_OUT_MS);
      } else {
        this.syncMenuMusic(false);
      }
      return;
    }

    if (this.menuMusicPlaying && !this.menuMusicFadingOut && this.menuAudio && this.shouldPlayMenuMusic()) {
      this.fadeMenuMusicTo(this.getMenuMusicTargetVolume(), MENU_MUSIC_FADE_IN_MS, false);
      return;
    }

    this.syncMenuMusic(active);
  }

  public isIntroMusicActive(): boolean {
    return this.introMusicActive;
  }

  public isHeliRotorPlaying(): boolean {
    return this.heliRotorActive && this.heliRotorNodes.length > 0;
  }

  public isHeliRopeSlidePlaying(): boolean {
    return this.heliRopeSlideActive && this.heliRopeSlideNodes.length > 0;
  }

  public setMenuMusicEnabled(enabled: boolean): void {
    if (this.menuMusicEnabled === enabled) {
      if (enabled) this.syncMenuMusic(true);
      return;
    }
    this.menuMusicEnabled = enabled;
    this.syncMenuMusic(enabled);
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
   * Aktif harita ortam döngüsünü (`avm_food_court` | `abandoned_port` | `null`) ayarlar.
   * Yalnızca `realistic` modda yumuşak fade ile çalar; `classic`, `null`, `pageHidden`,
   * `muted` veya `dispose()` durumlarında temizce durur.
   */
  public setMapAmbience(mapId: MapId | null): void {
    if (this.mapAmbienceId === mapId) {
      if (mapId !== null) {
        this.syncMapAmbience();
      }
      return;
    }

    this.mapAmbienceId = mapId;
    if (mapId !== null) {
      this.pageHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
    }
    this.syncVisibilityListener();

    if (mapId === null) {
      this.stopMapAmbience(true);
      return;
    }

    if (this.audioMode === 'realistic' && this.ctx) {
      const key = this.getAmbienceKeyForMap(mapId);
      if (key && !this.sfxBuffers.has(key)) {
        void this.loadSingleBuffer(this.ctx, key);
      }
      this.syncMapAmbience();
    }
  }

  /**
   * 3D dinleyici (kamera) konum ve yönünü sıfır tahsisle günceller.
   * Modern AudioParam (`positionX/forwardX/upX`) ve eski Safari (`setPosition/setOrientation`) uyumludur.
   */
  public updateListener(
    pos: { x: number; y: number; z: number },
    forward: { x: number; y: number; z: number },
    up: { x: number; y: number; z: number } = { x: 0, y: 1, z: 0 }
  ): void {
    this.listenerPos.x = pos.x;
    this.listenerPos.y = pos.y;
    this.listenerPos.z = pos.z;

    if (!this.ctx || !this.ctx.listener) return;
    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;

    if (listener.positionX && listener.positionY && listener.positionZ) {
      this.setAudioParamValue(listener.positionX, pos.x, now);
      this.setAudioParamValue(listener.positionY, pos.y, now);
      this.setAudioParamValue(listener.positionZ, pos.z, now);
    } else if (typeof listener.setPosition === 'function') {
      listener.setPosition(pos.x, pos.y, pos.z);
    }

    if (
      listener.forwardX &&
      listener.forwardY &&
      listener.forwardZ &&
      listener.upX &&
      listener.upY &&
      listener.upZ
    ) {
      this.setAudioParamValue(listener.forwardX, forward.x, now);
      this.setAudioParamValue(listener.forwardY, forward.y, now);
      this.setAudioParamValue(listener.forwardZ, forward.z, now);
      this.setAudioParamValue(listener.upX, up.x, now);
      this.setAudioParamValue(listener.upY, up.y, now);
      this.setAudioParamValue(listener.upZ, up.z, now);
    } else if (typeof listener.setOrientation === 'function') {
      listener.setOrientation(
        forward.x,
        forward.y,
        forward.z,
        up.x,
        up.y,
        up.z
      );
    }
  }

  /**
   * İlk kullanıcı jestinde çağrılır: ses bağlamını 'interactive' gecikmeyle başlatır,
   * 1 örneklik sessiz tampon oynatarak ses hattını anında ısıtır (0 ms ilk atış),
   * realistic modda CC0 örneklerini arka planda non-blocking önbellekler ve
   * autoplay engeli bekleyen ana sayfa müziğini / harita ortam sesini başlatır.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && !this.warmedUp && this.silentBuffer) {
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
    if (ctx && this.audioMode === 'realistic') {
      this.preloadBuffers(ctx);
      this.syncMapAmbience();
    }
    if (ctx && this.heliRotorActive && this.heliRotorNodes.length === 0) {
      this.rebuildHeliRotorGraph();
    }
    if (ctx && this.heliRopeSlideActive && this.heliRopeSlideNodes.length === 0) {
      this.rebuildHeliRopeSlideGraph();
    }
    this.syncMenuMusic(true);
  }

  public isWarmedUp(): boolean {
    return this.warmedUp;
  }

  public dispose(): void {
    this.clearMenuFadeTimer();
    this.menuMusicPlayAttemptId += 1;
    this.menuMusicActive = false;
    this.introMusicActive = false;
    this.menuMusicPlaying = false;
    this.menuMusicFadingOut = false;
    this.menuMusicPlayPending = false;
    this.menuMusicBlockedByAutoplay = false;

    this.stopHeliRotorLoop(false);
    this.stopHeliRopeSlide(false);
    this.stopAllSlides(false);

    this.mapAmbienceId = null;
    this.stopMapAmbience(false);
    this.detachVisibilityListener();

    if (this.menuAudio) {
      try {
        this.menuAudio.pause();
      } catch {
        // Yoksay
      }
      this.menuAudio.volume = 0;
      this.menuAudio = null;
    }

    this.cancelReload();

    for (let i = 0; i < this.activeWorldVoices.length; i += 1) {
      try {
        this.activeWorldVoices[i].src.stop();
      } catch {
        // Zaten durmuş olabilir
      }
    }
    this.activeWorldVoices.length = 0;

    this.sfxBuffers.clear();
    this.sfxLoadingKeys.clear();
    this.preloadRunning = false;
    this.lastLocalShotAt = -Infinity;

    if (this.compressor) {
      try {
        this.compressor.disconnect();
      } catch {
        // Yoksay
      }
      this.compressor = null;
    }

    if (this.ctx) {
      try {
        if (typeof this.ctx.close === 'function') {
          void this.ctx.close();
        }
      } catch {
        // Yoksay
      }
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      this.desertNoiseBuffer = null;
      this.silentBuffer = null;
      this.warmedUp = false;
    }
  }

  private setAudioParamValue(param: AudioParam, value: number, time: number): void {
    if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(value, time);
    } else {
      param.value = value;
    }
  }

  private getAmbienceKeyForMap(mapId: MapId): SfxKey | null {
    if (mapId === 'desert' || mapId === 'snow_base') return null;
    return mapId === 'abandoned_port' ? 'ambience-port' : 'ambience-avm';
  }

  private getAmbienceTargetGainForMap(mapId: MapId): number {
    if (mapId === 'snow_base') return AMBIENCE_GAIN_SNOW_BASE;
    if (mapId === 'desert') return AMBIENCE_GAIN_DESERT;
    return mapId === 'abandoned_port' ? AMBIENCE_GAIN_PORT : AMBIENCE_GAIN_AVM;
  }

  private getOrCreateDesertWindBuffer(ctx: AudioContext): AudioBuffer {
    if (this.desertNoiseBuffer) return this.desertNoiseBuffer;
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1024, Math.floor(sampleRate * 2.0));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Paul Kellet pembe gürültü filtresi — sıcak, yumuşak çöl esintisi
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, pink));
    }
    this.desertNoiseBuffer = buffer;
    return buffer;
  }

  private shouldPlayMapAmbience(): boolean {
    return (
      this.mapAmbienceId !== null &&
      this.audioMode === 'realistic' &&
      !this.pageHidden &&
      this.canPlay()
    );
  }

  private syncMapAmbience(): void {
    if (!this.shouldPlayMapAmbience()) {
      this.stopMapAmbience(true);
      return;
    }

    const mapId = this.mapAmbienceId;
    if (!mapId || !this.ctx || !this.masterGain) return;

    const targetGain = this.getAmbienceTargetGainForMap(mapId);
    const now = this.ctx.currentTime;

    if (this.ambienceSource && this.ambienceMapLoaded === mapId && this.ambienceGain) {
      if (typeof this.ambienceGain.gain.setTargetAtTime === 'function') {
        this.ambienceGain.gain.setTargetAtTime(targetGain, now, 0.12);
      } else {
        this.ambienceGain.gain.value = targetGain;
      }
      return;
    }

    // TARİHİ KASABA (çöl rüzgârı) ve KARLI ASKERİ ÜS (soğuk arktik rüzgâr) prosedürel ortam sesi
    if (mapId === 'desert' || mapId === 'snow_base') {
      this.stopMapAmbience(false);
      const isSnow = mapId === 'snow_base';
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.getOrCreateDesertWindBuffer(this.ctx);
        src.loop = true;

        const gain = this.ctx.createGain();
        if (typeof gain.gain.setValueAtTime === 'function') {
          gain.gain.setValueAtTime(0.0001, now);
        } else {
          gain.gain.value = 0.0001;
        }
        if (typeof gain.gain.setTargetAtTime === 'function') {
          gain.gain.setTargetAtTime(targetGain, now, 0.25);
        } else {
          gain.gain.value = targetGain;
        }

        const extraNodes: AudioScheduledSourceNode[] = [];
        if (typeof this.ctx.createBiquadFilter === 'function') {
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          this.setAudioParamValue(bp.frequency, isSnow ? 520 : 380, now);
          if (bp.Q) {
            bp.Q.value = isSnow ? 2.0 : 1.4;
          }

          if (typeof this.ctx.createOscillator === 'function') {
            const lfo = this.ctx.createOscillator();
            const lfoDepth = this.ctx.createGain();
            lfo.type = 'sine';
            this.setAudioParamValue(lfo.frequency, isSnow ? 0.13 : 0.18, now);
            this.setAudioParamValue(lfoDepth.gain, isSnow ? 210 : 140, now);
            lfo.connect(lfoDepth);
            lfoDepth.connect(bp.frequency);
            lfo.start(now);
            extraNodes.push(lfo);
          }

          src.connect(bp);
          bp.connect(gain);
        } else {
          src.connect(gain);
        }

        gain.connect(this.masterGain);
        src.start(now);

        this.ambienceSource = src;
        this.ambienceGain = gain;
        this.ambienceMapLoaded = mapId;
        this.ambienceExtraNodes = extraNodes;
      } catch {
        this.ambienceSource = null;
        this.ambienceGain = null;
        this.ambienceMapLoaded = null;
        this.ambienceExtraNodes = [];
      }
      return;
    }

    const key = this.getAmbienceKeyForMap(mapId);
    if (!key) return;
    const buffer = this.sfxBuffers.get(key);
    if (!buffer) {
      void this.loadSingleBuffer(this.ctx, key);
      return;
    }

    this.stopMapAmbience(false);

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const gain = this.ctx.createGain();
      if (typeof gain.gain.setValueAtTime === 'function') {
        gain.gain.setValueAtTime(0.0001, now);
      } else {
        gain.gain.value = 0.0001;
      }
      if (typeof gain.gain.setTargetAtTime === 'function') {
        gain.gain.setTargetAtTime(targetGain, now, 0.18);
      } else {
        gain.gain.value = targetGain;
      }

      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);

      this.ambienceSource = src;
      this.ambienceGain = gain;
      this.ambienceMapLoaded = mapId;
    } catch {
      this.ambienceSource = null;
      this.ambienceGain = null;
      this.ambienceMapLoaded = null;
    }
  }

  private stopMapAmbience(smooth = true): void {
    const src = this.ambienceSource;
    const gain = this.ambienceGain;
    const extraNodes = this.ambienceExtraNodes;
    this.ambienceSource = null;
    this.ambienceGain = null;
    this.ambienceMapLoaded = null;
    this.ambienceExtraNodes = [];

    const stopAt = smooth && this.ctx ? this.ctx.currentTime + 0.22 : undefined;
    for (let i = 0; i < extraNodes.length; i += 1) {
      try {
        if (stopAt !== undefined) {
          extraNodes[i].stop(stopAt);
        } else {
          extraNodes[i].stop();
        }
      } catch {
        // Zaten durmuş olabilir
      }
    }

    if (!src) return;

    try {
      if (smooth && this.ctx && gain) {
        const now = this.ctx.currentTime;
        if (typeof gain.gain.setTargetAtTime === 'function') {
          gain.gain.setTargetAtTime(0.0001, now, 0.06);
        } else {
          gain.gain.value = 0;
        }
        src.stop(now + 0.22);
      } else {
        src.stop();
      }
    } catch {
      // Zaten durmuş olabilir
    }
  }

  private decodeAudioBuffer(
    ctx: AudioContext,
    arrayBuffer: ArrayBuffer
  ): Promise<AudioBuffer | null> {
    return new Promise<AudioBuffer | null>((resolve) => {
      try {
        const maybePromise = ctx.decodeAudioData(
          arrayBuffer,
          (decoded) => resolve(decoded),
          () => resolve(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => resolve(decoded),
            () => resolve(null)
          );
        }
      } catch {
        resolve(null);
      }
    });
  }

  private async loadSingleBuffer(ctx: AudioContext, key: SfxKey): Promise<void> {
    if (this.audioMode !== 'realistic' || this.ctx !== ctx) return;
    if (this.sfxBuffers.has(key) || this.sfxLoadingKeys.has(key)) return;
    if (typeof fetch !== 'function' || typeof ctx.decodeAudioData !== 'function') return;

    this.sfxLoadingKeys.add(key);
    try {
      const response = await fetch(`${SFX_BASE_PATH}${key}.m4a`);
      if (!response || !response.ok) return;
      const arrayBuffer = await response.arrayBuffer();
      if (this.ctx !== ctx) return;
      const decoded = await this.decodeAudioBuffer(ctx, arrayBuffer);
      if (this.ctx !== ctx || !decoded) return;

      this.sfxBuffers.set(key, decoded);
      if (
        (key === 'ambience-avm' || key === 'ambience-port') &&
        this.mapAmbienceId !== null
      ) {
        this.syncMapAmbience();
      } else if (
        key === 'heli-rotor' &&
        this.heliRotorActive &&
        !this.heliRotorUsingBuffer &&
        this.audioMode === 'realistic'
      ) {
        this.rebuildHeliRotorGraph();
      } else if (
        key === 'heli-rope-slide' &&
        this.heliRopeSlideActive &&
        !this.heliRopeSlideUsingBuffer &&
        this.audioMode === 'realistic'
      ) {
        this.rebuildHeliRopeSlideGraph();
      }
    } catch {
      // Tek dosya hatası diğer dosyaları veya oynatımı bloklamaz
    } finally {
      this.sfxLoadingKeys.delete(key);
    }
  }

  private preloadBuffers(ctx: AudioContext): void {
    if (this.preloadRunning || this.audioMode !== 'realistic' || this.ctx !== ctx) {
      return;
    }
    if (typeof fetch !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return;
    }

    this.preloadRunning = true;

    const orderedKeys: SfxKey[] = [];
    if (this.mapAmbienceId) {
      const ambKey = this.getAmbienceKeyForMap(this.mapAmbienceId);
      if (ambKey) orderedKeys.push(ambKey);
    }
    for (let i = 0; i < PRIORITY_SFX_KEYS.length; i += 1) {
      const k = PRIORITY_SFX_KEYS[i];
      if (!orderedKeys.includes(k)) orderedKeys.push(k);
    }
    for (let i = 0; i < SECONDARY_SFX_KEYS.length; i += 1) {
      const k = SECONDARY_SFX_KEYS[i];
      if (!orderedKeys.includes(k)) orderedKeys.push(k);
    }

    void (async () => {
      try {
        for (let i = 0; i < orderedKeys.length; i += PRELOAD_BATCH_SIZE) {
          if (this.ctx !== ctx || this.audioMode !== 'realistic') break;
          const batch = orderedKeys.slice(i, i + PRELOAD_BATCH_SIZE);
          await Promise.allSettled(
            batch.map((key) => this.loadSingleBuffer(ctx, key))
          );
        }
      } finally {
        this.preloadRunning = false;
      }
    })();
  }

  private getRealisticBuffer(key: SfxKey): AudioBuffer | null {
    if (this.audioMode !== 'realistic') return null;
    return this.sfxBuffers.get(key) ?? null;
  }

  private pruneAndEnforceVoicePool(now: number): void {
    for (let i = this.activeWorldVoices.length - 1; i >= 0; i -= 1) {
      if (this.activeWorldVoices[i].endsAt <= now) {
        this.activeWorldVoices.splice(i, 1);
      }
    }

    while (this.activeWorldVoices.length >= MAX_WORLD_VOICES) {
      let evictIndex = -1;
      for (let i = 0; i < this.activeWorldVoices.length; i += 1) {
        if (this.activeWorldVoices[i].priority === 'world_low') {
          evictIndex = i;
          break;
        }
      }
      if (evictIndex === -1) {
        evictIndex = 0;
      }
      const [evicted] = this.activeWorldVoices.splice(evictIndex, 1);
      try {
        evicted.src.stop();
      } catch {
        // Zaten durmuş olabilir
      }
    }
  }

  private playBufferSample(
    ctx: AudioContext,
    opts: PlayBufferSampleOptions
  ): boolean {
    if (!this.masterGain) return false;
    const buffer = this.getRealisticBuffer(opts.key);
    if (!buffer) return false;

    const now = ctx.currentTime;
    const startTime = now + (opts.startOffsetSec ?? 0);
    const priority: VoicePriority =
      opts.priority ?? (opts.spatial?.position ? 'world_low' : 'local');

    const pitchJitter = opts.pitchJitter ?? 0;
    const gainJitter = opts.gainJitter ?? 0.04;
    const baseRate = opts.playbackRate ?? 1.0;
    const rate = Math.max(
      0.5,
      Math.min(2.0, baseRate * (1 + (Math.random() * 2 - 1) * pitchJitter))
    );
    let finalGain = Math.max(
      0.001,
      opts.gain * (1 + (Math.random() * 2 - 1) * gainJitter)
    );

    const pos = opts.spatial?.position;
    let dist = 0;
    const refDistance = opts.spatial?.refDistance ?? opts.defaultRefDistance ?? 3.5;
    const maxDistance = opts.spatial?.maxDistance ?? opts.defaultMaxDistance ?? 48;
    const rolloff = opts.defaultRolloff ?? 1.25;

    if (pos) {
      dist = Math.hypot(
        pos.x - this.listenerPos.x,
        pos.y - this.listenerPos.y,
        pos.z - this.listenerPos.z
      );
      if (dist > maxDistance * 1.15) {
        return true;
      }
      if (dist > maxDistance * 0.75) {
        const edgeFade = Math.max(
          0,
          1 - (dist - maxDistance * 0.75) / Math.max(1, maxDistance * 0.4)
        );
        finalGain *= edgeFade;
      }
      if (finalGain <= 0.002) {
        return true;
      }
    }

    if (priority !== 'local') {
      this.pruneAndEnforceVoicePool(now);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (src.playbackRate) {
      src.playbackRate.value = rate;
    }

    const gainNode = ctx.createGain();

    if (pos) {
      // Mesafe tabanlı düşük geçiren filtre (yakında ~19.5 kHz, uzakta ~1.9 kHz)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const cutoffHz = computeDistanceLowpassHz(dist, refDistance, maxDistance);
      this.setAudioParamValue(filter.frequency, cutoffHz, startTime);
      filter.Q.value = 0.7;

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = refDistance;
        panner.maxDistance = maxDistance;
        panner.rolloffFactor = rolloff;

        if (panner.positionX && panner.positionY && panner.positionZ) {
          this.setAudioParamValue(panner.positionX, pos.x, startTime);
          this.setAudioParamValue(panner.positionY, pos.y, startTime);
          this.setAudioParamValue(panner.positionZ, pos.z, startTime);
        } else if (typeof panner.setPosition === 'function') {
          panner.setPosition(pos.x, pos.y, pos.z);
        }

        this.setAudioParamValue(gainNode.gain, finalGain, startTime);
        src.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(panner);
        panner.connect(this.masterGain);
      } else {
        // createPanner desteği yoksa temiz ters mesafe kazanç yedeği
        const fallbackAtten =
          refDistance / (refDistance + rolloff * Math.max(0, dist - refDistance));
        this.setAudioParamValue(
          gainNode.gain,
          Math.max(0.001, finalGain * fallbackAtten),
          startTime
        );
        src.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);
      }
    } else {
      this.setAudioParamValue(gainNode.gain, finalGain, startTime);
      src.connect(gainNode);
      gainNode.connect(this.masterGain);
    }

    if (priority !== 'local') {
      const durationSec =
        typeof buffer.duration === 'number' && Number.isFinite(buffer.duration) && buffer.duration > 0
          ? buffer.duration
          : 0.45;
      const voice: ActiveWorldVoice = {
        src,
        priority,
        endsAt: startTime + durationSec / rate + 0.05,
      };
      this.activeWorldVoices.push(voice);
      src.onended = () => {
        const idx = this.activeWorldVoices.indexOf(voice);
        if (idx !== -1) {
          this.activeWorldVoices.splice(idx, 1);
        }
      };
    }

    if (opts.trackForReload) {
      this.activeReloadNodes.push(src);
    }

    src.start(startTime);
    return true;
  }

  /**
   * Gerçekçi mod Ton A ateşli silah isabet yankısı:
   * Silahın kendi `shot-${weaponId}` tamponunu 1.55x hız, 750 Hz highpass (Q=0.75) ve
   * 0.26–0.32 sn yumuşak kuyruk sönümlemesiyle çalar (0.33 sn'de keser).
   */
  private playFirearmHitToneA(
    ctx: AudioContext,
    weaponId: FirearmId,
    startOffsetSec = 0
  ): boolean {
    if (!this.masterGain) return false;
    const shotKey: SfxKey = `shot-${weaponId}`;
    const buffer = this.getRealisticBuffer(shotKey);
    if (!buffer) return false;

    const startTime = ctx.currentTime + Math.max(0, startOffsetSec);
    const rate = Math.max(
      0.5,
      Math.min(2.0, 1.55 * (1 + (Math.random() * 2 - 1) * 0.025))
    );
    const finalGain = Math.max(
      0.001,
      FIREARM_HIT_TONE_A_GAIN[weaponId] * (1 + (Math.random() * 2 - 1) * 0.03)
    );

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (src.playbackRate) {
      src.playbackRate.value = rate;
    }

    const gainNode = ctx.createGain();
    this.setAudioParamValue(gainNode.gain, finalGain, startTime);
    this.setAudioParamValue(gainNode.gain, finalGain, startTime + 0.26);
    if (typeof gainNode.gain.linearRampToValueAtTime === 'function') {
      gainNode.gain.linearRampToValueAtTime(0.001, startTime + 0.32);
    } else if (typeof gainNode.gain.exponentialRampToValueAtTime === 'function') {
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.32);
    } else {
      this.setAudioParamValue(gainNode.gain, 0.001, startTime + 0.32);
    }

    if (typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      this.setAudioParamValue(filter.frequency, 750, startTime);
      if (filter.Q) {
        filter.Q.value = 0.75;
      }
      src.connect(filter);
      filter.connect(gainNode);
    } else {
      src.connect(gainNode);
    }
    gainNode.connect(this.masterGain);

    src.start(startTime);
    if (typeof src.stop === 'function') {
      src.stop(startTime + 0.33);
    }
    return true;
  }

  private resumeContext(ctx: AudioContext): void {
    if (ctx.state !== 'suspended') return;
    const resumed = ctx.resume();
    if (resumed && typeof resumed.then === 'function') {
      void resumed.catch(() => undefined);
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

      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -6;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);
        this.compressor = comp;
      } else {
        this.masterGain.connect(this.ctx.destination);
        this.compressor = null;
      }

      // 0.60 sn paylaşımlı beyaz gürültü tamponu (patlama ve yankılar dahil, sıfır GC)
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);

      if (this.audioMode === 'realistic') {
        this.preloadBuffers(this.ctx);
        this.syncMapAmbience();
      }
    }

    this.resumeContext(this.ctx);
    return this.ctx;
  }

  private ensureMenuAudio(): HTMLAudioElement | null {
    if (this.menuAudio) return this.menuAudio;
    if (typeof Audio === 'undefined') return null;
    try {
      const audio = new Audio(MENU_MUSIC_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.menuAudio = audio;
      return audio;
    } catch {
      return null;
    }
  }

  private canPlay(): boolean {
    return !this.muted && this.volume > 0.001;
  }

  private getMenuMusicTargetVolume(): number {
    if (!this.canPlay()) return 0;
    const gain = this.introMusicActive ? MENU_MUSIC_INTRO_GAIN : MENU_MUSIC_TARGET_GAIN;
    return Math.max(0, Math.min(1, this.volume * gain));
  }

  private shouldPlayMenuMusic(): boolean {
    return (
      (this.menuMusicActive || this.introMusicActive) &&
      this.menuMusicEnabled &&
      !this.pageHidden &&
      this.canPlay()
    );
  }

  private syncVisibilityListener(): void {
    if (this.menuMusicActive || this.introMusicActive || this.mapAmbienceId !== null) {
      this.attachVisibilityListener();
    } else {
      this.detachVisibilityListener();
    }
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

  private clearMenuFadeTimer(): void {
    if (this.menuFadeTimerId !== null) {
      clearInterval(this.menuFadeTimerId);
      this.menuFadeTimerId = null;
    }
  }

  private fadeMenuMusicTo(
    targetVolume: number,
    durationMs: number,
    pauseOnComplete = false
  ): void {
    const audio = this.menuAudio;
    if (!audio) return;

    this.clearMenuFadeTimer();
    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    this.menuFadeTargetVolume = clampedTarget;

    const startVolume = Number.isFinite(audio.volume)
      ? Math.max(0, Math.min(1, audio.volume))
      : 0;

    if (durationMs <= 0) {
      audio.volume = clampedTarget;
      if (pauseOnComplete) {
        try {
          audio.pause();
        } catch {
          // Yoksay
        }
        this.menuMusicPlaying = false;
        this.menuMusicFadingOut = false;
      }
      return;
    }

    const startTime = Date.now();
    this.menuFadeTimerId = setInterval(() => {
      if (this.menuAudio !== audio) {
        this.clearMenuFadeTimer();
        return;
      }
      const elapsed = Date.now() - startTime;
      const progress = Math.max(0, Math.min(1, elapsed / durationMs));
      const currentTarget = this.menuFadeTargetVolume;
      const nextVolume = startVolume + (currentTarget - startVolume) * progress;
      audio.volume = Math.max(0, Math.min(1, nextVolume));

      if (progress >= 1) {
        this.clearMenuFadeTimer();
        audio.volume = currentTarget;
        if (pauseOnComplete) {
          try {
            audio.pause();
          } catch {
            // Yoksay
          }
          this.menuMusicPlaying = false;
          this.menuMusicFadingOut = false;
        }
      }
    }, MENU_MUSIC_FADE_STEP_MS);
  }

  private syncMenuMusic(retryPlayback = false): void {
    if (!this.shouldPlayMenuMusic()) {
      if (this.menuMusicPlaying && !this.menuMusicFadingOut) {
        this.fadeOutMenuMusic();
      } else if (!this.menuMusicPlaying) {
        this.menuMusicPlayAttemptId += 1;
        this.menuMusicPlayPending = false;
        this.menuMusicBlockedByAutoplay = false;
      }
      return;
    }

    const targetVolume = this.getMenuMusicTargetVolume();

    // Fade-out sırasında tekrar aktif olursa mevcut zamanlayıcıyı iptal edip yumuşakça geri yükselt
    if (this.menuMusicPlaying && this.menuMusicFadingOut && this.menuAudio) {
      this.clearMenuFadeTimer();
      this.menuMusicFadingOut = false;
      if (this.menuAudio.paused) {
        this.startMenuMusic();
      } else {
        this.fadeMenuMusicTo(targetVolume, MENU_MUSIC_FADE_IN_MS, false);
      }
      return;
    }

    // Zaten çalıyorsa güncel ses düzeyini anında veya aktif fade hedefine yansıt
    if (this.menuMusicPlaying && this.menuAudio) {
      if (this.menuFadeTimerId !== null) {
        this.menuFadeTargetVolume = targetVolume;
      } else {
        this.menuAudio.volume = targetVolume;
      }
      return;
    }

    if ((this.menuMusicPlayPending || this.menuMusicBlockedByAutoplay) && !retryPlayback) {
      return;
    }

    this.startMenuMusic();
  }

  private startMenuMusic(): void {
    const audio = this.ensureMenuAudio();
    if (!audio) return;

    this.clearMenuFadeTimer();
    const attemptId = ++this.menuMusicPlayAttemptId;
    this.menuMusicPlayPending = true;

    const onPlaybackStarted = (): void => {
      if (this.menuAudio !== audio) {
        try {
          audio.pause();
        } catch {
          // Yoksay
        }
        return;
      }
      if (attemptId !== this.menuMusicPlayAttemptId) {
        if (!this.shouldPlayMenuMusic()) {
          try {
            audio.pause();
          } catch {
            // Yoksay
          }
        }
        return;
      }
      this.menuMusicPlayPending = false;
      if (!this.shouldPlayMenuMusic()) {
        try {
          audio.pause();
        } catch {
          // Yoksay
        }
        audio.volume = 0;
        this.menuMusicPlaying = false;
        this.menuMusicFadingOut = false;
        return;
      }
      this.menuMusicBlockedByAutoplay = false;
      this.menuMusicPlaying = true;
      this.menuMusicFadingOut = false;
      this.fadeMenuMusicTo(this.getMenuMusicTargetVolume(), MENU_MUSIC_FADE_IN_MS, false);
    };

    const onPlaybackRejected = (): void => {
      if (attemptId !== this.menuMusicPlayAttemptId) return;
      this.menuMusicPlayPending = false;
      this.menuMusicBlockedByAutoplay = true;
      this.menuMusicPlaying = false;
      this.menuMusicFadingOut = false;
      if (this.menuAudio === audio) {
        audio.volume = 0;
      }
    };

    try {
      const playResult = audio.play();
      if (playResult && typeof playResult.then === 'function') {
        void playResult.then(onPlaybackStarted, onPlaybackRejected);
      } else {
        onPlaybackStarted();
      }
    } catch {
      onPlaybackRejected();
    }
  }

  private fadeOutMenuMusic(durationMs = MENU_MUSIC_FADE_OUT_MS): void {
    this.menuMusicPlayAttemptId += 1;
    this.menuMusicPlayPending = false;
    this.menuMusicBlockedByAutoplay = false;

    const audio = this.menuAudio;
    if (!audio) {
      this.clearMenuFadeTimer();
      this.menuMusicPlaying = false;
      this.menuMusicFadingOut = false;
      return;
    }

    if (!this.menuMusicPlaying || audio.paused) {
      this.clearMenuFadeTimer();
      audio.volume = 0;
      try {
        audio.pause();
      } catch {
        // Yoksay
      }
      this.menuMusicPlaying = false;
      this.menuMusicFadingOut = false;
      return;
    }

    this.menuMusicFadingOut = true;
    this.fadeMenuMusicTo(0, durationMs, true);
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
   * 4 ana silah ve Tisaş M1911 (.45) için atış sesi.
   * Gerçekçi modda CC0 örnek + 3D Panner + mesafe filtresi; klasik modda/yedekte prosedürel sentez.
   */
  public playShot(
    weaponId: FirearmId,
    distanceAttenuation = 1.0,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const isRemote = Boolean(spatial?.position);
    if (!isRemote) {
      this.lastLocalShotAt = ctx.currentTime;
    }

    const shotKey: SfxKey = `shot-${weaponId}`;
    if (this.getRealisticBuffer(shotKey)) {
      const baseGain =
        weaponId === 'sniper'
          ? 0.86
          : weaponId === 'shotgun'
            ? 0.84
            : weaponId === 'rifle'
              ? 0.68
              : weaponId === 'pistol'
                ? 0.64
                : 0.58;
      const g = isRemote
        ? baseGain * 0.92
        : baseGain * Math.max(0.05, Math.min(1, distanceAttenuation));

      this.playBufferSample(ctx, {
        key: shotKey,
        gain: g,
        pitchJitter: 0.03,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 4.5,
        defaultMaxDistance: 58,
        defaultRolloff: 1.15,
        priority: isRemote ? 'world_high' : 'local',
      });

      if (weaponId === 'sniper' && this.getRealisticBuffer('reload-shotgun-rack')) {
        const boltEligible =
          !isRemote ||
          Math.hypot(
            spatial!.position!.x - this.listenerPos.x,
            spatial!.position!.y - this.listenerPos.y,
            spatial!.position!.z - this.listenerPos.z
          ) <= 20;
        if (boltEligible) {
          this.playBufferSample(ctx, {
            key: 'reload-shotgun-rack',
            gain: isRemote ? 0.16 : 0.24,
            startOffsetSec: 0.42,
            playbackRate: 1.15,
            pitchJitter: 0.02,
            gainJitter: 0.04,
            spatial,
            defaultRefDistance: 3.0,
            defaultMaxDistance: 20,
            priority: isRemote ? 'world_low' : 'local',
          });
        }
      }
      return;
    }

    // Klasik Sentez (veya tampon hazır değilken otomatik yedek)
    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    if (weaponId === 'sniper') {
      // v1.3.0 Barrett M82 (.50 BMG, DESIGN_SYSTEM.md §7):
      this.scheduleTone(ctx, now, 0.24, 'sine', 135, 38, 0.48 * g);
      this.scheduleTone(ctx, now, 0.22, 'triangle', 120, 36, 0.36 * g);
      this.scheduleNoiseBurst(ctx, now, 0.085, 'highpass', 950, 950, 0.44 * g, 0.9);
      this.scheduleNoiseBurst(ctx, now, 0.18, 'bandpass', 2400, 750, 0.44 * g, 1.0);
      this.scheduleNoiseBurst(ctx, now + 0.04, 0.42, 'lowpass', 1100, 280, 0.24 * g, 0.75);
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

    if (
      this.playBufferSample(ctx, {
        key: 'dry-fire',
        gain: 0.42,
        pitchJitter: 0.03,
        gainJitter: 0.04,
        priority: 'local',
      })
    ) {
      return;
    }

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
   * Silaha ve eksik fişek sayısına faz-kilitli şarjör doldurma zaman çizelgesi.
   * Tüm zamanlanmış düğümler `activeReloadNodes`'a kaydedilir ve `cancelReload()` ile kesilir.
   */
  public playReload(
    weaponId: FirearmId,
    shellCount: number = WEAPONS.shotgun.magazineSize
  ): void {
    this.cancelReload();
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (this.audioMode === 'realistic') {
      if (weaponId === 'rifle' && this.getRealisticBuffer('reload-rifle')) {
        this.playBufferSample(ctx, {
          key: 'reload-rifle',
          gain: 0.56,
          pitchJitter: 0.02,
          gainJitter: 0.04,
          priority: 'local',
          trackForReload: true,
        });
        return;
      }

      if (weaponId === 'pistol' && this.getRealisticBuffer('reload-pistol')) {
        this.playBufferSample(ctx, {
          key: 'reload-pistol',
          gain: 0.52,
          pitchJitter: 0.02,
          gainJitter: 0.04,
          priority: 'local',
          trackForReload: true,
        });
        return;
      }

      if (weaponId === 'smg' && this.getRealisticBuffer('reload-smg')) {
        this.playBufferSample(ctx, {
          key: 'reload-smg',
          gain: 0.52,
          pitchJitter: 0.02,
          gainJitter: 0.04,
          priority: 'local',
          trackForReload: true,
        });
        return;
      }

      if (weaponId === 'sniper' && this.getRealisticBuffer('reload-rifle')) {
        this.playBufferSample(ctx, {
          key: 'reload-rifle',
          gain: 0.60,
          playbackRate: 0.78,
          pitchJitter: 0.02,
          gainJitter: 0.04,
          priority: 'local',
          trackForReload: true,
        });
        if (this.getRealisticBuffer('reload-shotgun-rack')) {
          this.playBufferSample(ctx, {
            key: 'reload-shotgun-rack',
            gain: 0.48,
            startOffsetSec: 1.95,
            playbackRate: 0.92,
            pitchJitter: 0.02,
            gainJitter: 0.04,
            priority: 'local',
            trackForReload: true,
          });
        }
        return;
      }

      if (weaponId === 'shotgun' && this.getRealisticBuffer('reload-shotgun-shell')) {
        const count = Math.max(
          1,
          Math.min(WEAPONS.shotgun.magazineSize, Math.round(shellCount))
        );
        for (let i = 0; i < count; i += 1) {
          const t = (0.20 + (i + 0.72) * (0.60 / count)) * 1.6;
          this.playBufferSample(ctx, {
            key: 'reload-shotgun-shell',
            gain: 0.48,
            startOffsetSec: t,
            playbackRate: 0.96 + i * 0.018,
            pitchJitter: 0.02,
            gainJitter: 0.04,
            priority: 'local',
            trackForReload: true,
          });
        }
        if (this.getRealisticBuffer('reload-shotgun-rack')) {
          this.playBufferSample(ctx, {
            key: 'reload-shotgun-rack',
            gain: 0.54,
            startOffsetSec: 1.40,
            pitchJitter: 0.02,
            gainJitter: 0.04,
            priority: 'local',
            trackForReload: true,
          });
        }
        return;
      }
    }

    // Klasik Sentez
    const now = ctx.currentTime;

    if (weaponId === 'sniper') {
      this.scheduleTone(ctx, now + 0.14, 0.026, 'square', 1240, 760, 0.18, true);
      this.scheduleNoiseBurst(ctx, now + 0.40, 0.14, 'bandpass', 1650, 820, 0.17, 2.0, true);
      this.scheduleTone(ctx, now + 0.42, 0.055, 'triangle', 420, 220, 0.18, true);

      this.scheduleTone(ctx, now + 1.72, 0.068, 'triangle', 290, 115, 0.34, true);
      this.scheduleTone(ctx, now + 1.73, 0.032, 'square', 1020, 640, 0.22, true);
      this.scheduleNoiseBurst(ctx, now + 1.72, 0.055, 'bandpass', 1400, 760, 0.21, 1.6, true);

      this.scheduleNoiseBurst(ctx, now + 2.00, 0.09, 'bandpass', 2200, 1500, 0.18, 1.5, true);
      this.scheduleTone(ctx, now + 2.01, 0.038, 'square', 1480, 960, 0.2, true);
      this.scheduleTone(ctx, now + 2.26, 0.048, 'square', 1180, 740, 0.26, true);
      this.scheduleTone(ctx, now + 2.265, 0.042, 'triangle', 460, 210, 0.24, true);
      this.scheduleNoiseBurst(ctx, now + 2.26, 0.058, 'bandpass', 2500, 1200, 0.22, 1.6, true);
      return;
    }

    if (weaponId === 'pistol') {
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
      const count = Math.max(
        1,
        Math.min(WEAPONS.shotgun.magazineSize, Math.round(shellCount))
      );
      this.scheduleTone(ctx, now + 0.06, 0.026, 'square', 1150, 720, 0.17, true);
      this.scheduleTone(ctx, now + 0.075, 0.065, 'triangle', 620, 280, 0.2, true);
      this.scheduleNoiseBurst(ctx, now + 0.07, 0.06, 'bandpass', 1900, 1100, 0.16, 2.0, true);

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

      this.scheduleTone(ctx, now + 1.42, 0.058, 'triangle', 440, 140, 0.3, true);
      this.scheduleTone(ctx, now + 1.425, 0.028, 'square', 1620, 960, 0.21, true);
      this.scheduleNoiseBurst(ctx, now + 1.42, 0.048, 'bandpass', 2200, 850, 0.22, 1.5, true);
      return;
    }

    if (weaponId === 'rifle') {
      this.scheduleTone(ctx, now + 0.12, 0.022, 'square', 1420, 980, 0.16, true);
      this.scheduleNoiseBurst(ctx, now + 0.32, 0.095, 'bandpass', 1900, 950, 0.15, 2.2, true);
      this.scheduleTone(ctx, now + 0.33, 0.038, 'triangle', 540, 320, 0.15, true);

      this.scheduleTone(ctx, now + 1.18, 0.044, 'triangle', 380, 165, 0.28, true);
      this.scheduleTone(ctx, now + 1.19, 0.024, 'square', 1120, 760, 0.19, true);
      this.scheduleNoiseBurst(ctx, now + 1.18, 0.036, 'bandpass', 1600, 900, 0.18, 1.6, true);

      this.scheduleNoiseBurst(ctx, now + 1.38, 0.055, 'highpass', 2600, 1900, 0.15, 1.4, true);
      this.scheduleTone(ctx, now + 1.39, 0.028, 'square', 1850, 1280, 0.18, true);
      this.scheduleTone(ctx, now + 1.54, 0.036, 'square', 1320, 820, 0.24, true);
      this.scheduleNoiseBurst(ctx, now + 1.54, 0.042, 'bandpass', 2800, 1400, 0.2, 1.6, true);
      return;
    }

    // Kwc M11 Uzi (1.4s)
    this.scheduleTone(ctx, now + 0.10, 0.020, 'square', 1650, 1120, 0.16, true);
    this.scheduleNoiseBurst(ctx, now + 0.20, 0.075, 'bandpass', 2400, 1300, 0.15, 2.0, true);
    this.scheduleTone(ctx, now + 0.90, 0.036, 'triangle', 520, 240, 0.25, true);
    this.scheduleTone(ctx, now + 0.91, 0.022, 'square', 1520, 1080, 0.2, true);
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

    if (
      this.playBufferSample(ctx, {
        key: 'equip-click',
        gain: 0.36,
        pitchJitter: 0.04,
        gainJitter: 0.04,
        priority: 'local',
      })
    ) {
      return;
    }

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
   * Rakip isabet ve öldürme onayı.
   * Gerçekçi modda ateşli silahlar kendi `shot-*` tamponunun incelmiş Ton A yankısını
   * (kafa ayrımı ve metalik/sentetik tık olmadan) çalar; bıçak/el bombası veya yedekte
   * tek tip `hit-body` kullanılır; klasik modda eski prosedürel sentez korunur.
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

    if (this.audioMode === 'realistic') {
      if (isFirearmSource(source)) {
        const sinceShot = now - this.lastLocalShotAt;
        const startOffsetSec =
          sinceShot >= 0 && sinceShot < 0.035 ? 0.035 - sinceShot : 0;

        if (this.playFirearmHitToneA(ctx, source, startOffsetSec)) {
          if (isKill) {
            const killBase = now + startOffsetSec;
            this.scheduleTone(ctx, killBase + 0.012, 0.095, 'sine', 1046.5, 1040, 0.26);
            this.scheduleTone(ctx, killBase + 0.052, 0.135, 'sine', 1567.98, 1560, 0.28);
          }
          return;
        }
      }

      if (this.getRealisticBuffer('hit-body')) {
        this.playBufferSample(ctx, {
          key: 'hit-body',
          gain: 0.74,
          playbackRate: 1.05,
          pitchJitter: 0.045,
          gainJitter: 0.04,
          priority: 'local',
        });

        if (source === 'knife') {
          this.scheduleTone(ctx, now, 0.048, 'sawtooth', 1450, 620, 0.14);
        } else if (source === 'grenade') {
          this.scheduleTone(ctx, now, 0.03, 'triangle', 2100, 1850, 0.16);
        }

        if (isKill) {
          this.scheduleTone(ctx, now + 0.012, 0.095, 'sine', 1046.5, 1040, 0.26);
          this.scheduleTone(ctx, now + 0.052, 0.135, 'sine', 1567.98, 1560, 0.28);
        }
        return;
      }
    }

    // Klasik Sentez
    this.scheduleTone(ctx, now, 0.026, 'triangle', 2450, 1780, 0.56);
    this.scheduleTone(ctx, now, 0.018, 'triangle', 3900, 2600, 0.28);
    this.scheduleTone(ctx, now, 0.048, 'sine', 165, 78, 0.44);

    if (source === 'knife') {
      this.scheduleTone(ctx, now, 0.055, 'sawtooth', 1450, 620, 0.22);
      this.scheduleNoiseBurst(ctx, now, 0.055, 'bandpass', 1450, 620, 0.28, 1.3);
    } else if (source === 'grenade') {
      this.scheduleTone(ctx, now, 0.036, 'triangle', 2100, 1850, 0.28);
    }

    if (isHeadshot) {
      this.scheduleTone(ctx, now, 0.024, 'triangle', 3100, 2200, 0.58);
      this.scheduleTone(ctx, now, 0.072, 'sine', 1850, 1820, 0.36);
      this.scheduleTone(ctx, now, 0.048, 'sine', 2780, 2720, 0.18);
      this.scheduleNoiseBurst(ctx, now, 0.022, 'bandpass', 3200, 2100, 0.24, 1.8);
    }

    if (isKill) {
      this.scheduleTone(ctx, now + 0.012, 0.095, 'sine', 1046.5, 1040, 0.34);
      this.scheduleTone(ctx, now + 0.052, 0.135, 'sine', 1567.98, 1560, 0.36);
    }
  }

  /**
   * Duvar / metal / mimari yüzey mermi isabeti.
   * Metal yüzeyde `wall-impact-metal.m4a`, diğerlerinde `wall-impact-concrete.m4a`.
   */
  public playWallImpact(distanceMeters: number, spatial?: SpatialAudioOptions): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceMeters > 28) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const preferredKey: SfxKey =
      spatial?.surface === 'metal' ? 'wall-impact-metal' : 'wall-impact-concrete';
    const resolvedKey: SfxKey | null = this.getRealisticBuffer(preferredKey)
      ? preferredKey
      : this.getRealisticBuffer('wall-impact-concrete')
        ? 'wall-impact-concrete'
        : null;

    if (resolvedKey) {
      const isSpatial = Boolean(spatial?.position);
      const clampedDist = Math.max(0.5, Math.min(28, distanceMeters));
      const attenuation = Math.max(
        0.06,
        1 - Math.log(1 + clampedDist * 0.55) / Math.log(1 + 28 * 0.55)
      );

      this.playBufferSample(ctx, {
        key: resolvedKey,
        gain: isSpatial ? 0.42 : 0.38 * attenuation,
        pitchJitter: 0.06,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 2.5,
        defaultMaxDistance: 30,
        defaultRolloff: 1.35,
        priority: 'world_low',
      });
      return;
    }

    const clampedDist = Math.max(0.5, Math.min(28, distanceMeters));
    const attenuation = Math.max(
      0.06,
      1 - Math.log(1 + clampedDist * 0.55) / Math.log(1 + 28 * 0.55)
    );
    const now = ctx.currentTime;

    this.scheduleNoiseBurst(ctx, now, 0.022, 'highpass', 2800, 4600, 0.24 * attenuation, 0.9);
    this.scheduleTone(ctx, now + 0.004, 0.028, 'sine', 1450, 820, 0.10 * attenuation);
  }

  /**
   * Taktik Bıçak savurma sesi (yerel veya 3D konumlu).
   */
  public playMeleeSwing(
    distanceAttenuation = 1.0,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (this.getRealisticBuffer('melee-swing')) {
      const isRemote = Boolean(spatial?.position);
      this.playBufferSample(ctx, {
        key: 'melee-swing',
        gain: isRemote
          ? 0.48
          : 0.46 * Math.max(0.05, Math.min(1, distanceAttenuation)),
        pitchJitter: 0.05,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 2.0,
        defaultMaxDistance: 18,
        defaultRolloff: 1.3,
        priority: isRemote ? 'world_low' : 'local',
      });
      return;
    }

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    this.scheduleNoiseBurst(ctx, now, 0.042, 'bandpass', 950, 2800, 0.28 * g, 1.4);
    this.scheduleNoiseBurst(ctx, now + 0.036, 0.082, 'bandpass', 2800, 520, 0.30 * g, 1.2);
    this.scheduleTone(ctx, now + 0.012, 0.024, 'sine', 3100, 2400, 0.09 * g);
  }

  /**
   * El bombası pim çekme ve fırlatma sesi.
   */
  public playGrenadeThrow(
    distanceAttenuation = 1.0,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceAttenuation <= 0.04) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (this.getRealisticBuffer('grenade-throw')) {
      const isRemote = Boolean(spatial?.position);
      this.playBufferSample(ctx, {
        key: 'grenade-throw',
        gain: isRemote
          ? 0.48
          : 0.44 * Math.max(0.05, Math.min(1, distanceAttenuation)),
        pitchJitter: 0.04,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 2.5,
        defaultMaxDistance: 28,
        defaultRolloff: 1.3,
        priority: isRemote ? 'world_low' : 'local',
      });
      return;
    }

    const now = ctx.currentTime;
    const g = Math.max(0.05, Math.min(1, distanceAttenuation));

    this.scheduleTone(ctx, now, 0.016, 'triangle', 3200, 2400, 0.2 * g);
    this.scheduleNoiseBurst(ctx, now + 0.018, 0.085, 'bandpass', 680, 1400, 0.24 * g, 1.1);
  }

  /**
   * El bombası zemin/duvar sekme tıkı (hız, yüzey ve 3D mesafeye duyarlı).
   */
  public playGrenadeBounce(
    distanceMeters: number,
    impactSpeed = 4.0,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceMeters > 26) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const speedScale = Math.max(0.25, Math.min(1, impactSpeed / 7.5));

    if (this.getRealisticBuffer('grenade-bounce')) {
      const isSpatial = Boolean(spatial?.position);
      const distAtten = Math.max(0.08, 1 - distanceMeters / 26);
      this.playBufferSample(ctx, {
        key: 'grenade-bounce',
        gain: isSpatial ? 0.46 * speedScale : 0.42 * distAtten * speedScale,
        playbackRate: spatial?.surface === 'metal' ? 1.12 : 1.0,
        pitchJitter: 0.06,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 2.2,
        defaultMaxDistance: 26,
        defaultRolloff: 1.35,
        priority: 'world_low',
      });
      return;
    }

    const distAtten = Math.max(0.08, 1 - distanceMeters / 26);
    const g = distAtten * speedScale;
    const now = ctx.currentTime;

    this.scheduleTone(ctx, now, 0.028, 'triangle', 820, 440, 0.26 * g);
    this.scheduleNoiseBurst(ctx, now, 0.018, 'bandpass', 2100, 1200, 0.14 * g, 1.8);
  }

  /**
   * El bombası alan patlaması (3D konumlandırma + mesafe boğuklaşma).
   */
  public playGrenadeExplode(
    distanceMeters: number,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    if (!spatial?.position && distanceMeters > 40) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (this.getRealisticBuffer('grenade-explode')) {
      const isSpatial = Boolean(spatial?.position);
      const clamped = Math.max(0, Math.min(36, distanceMeters));
      const g = Math.max(0.12, 1 - (clamped / 36) * 0.85);
      this.playBufferSample(ctx, {
        key: 'grenade-explode',
        gain: isSpatial ? 0.98 : 0.94 * g,
        pitchJitter: 0.04,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 6.5,
        defaultMaxDistance: 60,
        defaultRolloff: 1.0,
        priority: 'world_high',
      });
      return;
    }

    const clamped = Math.max(0, Math.min(36, distanceMeters));
    const g = Math.max(0.12, 1 - (clamped / 36) * 0.85);
    const now = ctx.currentTime;

    this.scheduleTone(ctx, now, 0.42, 'triangle', 95, 24, 0.78 * g);
    this.scheduleTone(ctx, now, 0.36, 'sine', 72, 22, 0.62 * g);
    this.scheduleNoiseBurst(ctx, now, 0.46, 'lowpass', 1200, 180, 0.74 * g, 0.75);
    this.scheduleNoiseBurst(ctx, now, 0.09, 'bandpass', 2200, 700, 0.34 * g, 0.9);
    this.scheduleNoiseBurst(ctx, now + 0.07, 0.32, 'lowpass', 640, 210, 0.32 * g, 0.7);
  }

  /**
   * Can Yenileme İğnesi başlangıç sesi.
   */
  public playHealInjectStart(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (
      this.playBufferSample(ctx, {
        key: 'heal-start',
        gain: 0.46,
        pitchJitter: 0.03,
        gainJitter: 0.04,
        priority: 'local',
      })
    ) {
      return;
    }

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.018, 'triangle', 1650, 920, 0.28);
    this.scheduleTone(ctx, now, 0.012, 'square', 1650, 960, 0.08);
    this.scheduleNoiseBurst(ctx, now + 0.06, 0.075, 'bandpass', 1800, 3600, 0.24, 2.4);
    this.scheduleNoiseBurst(ctx, now + 0.13, 0.12, 'bandpass', 3600, 1400, 0.22, 2.4);
  }

  /**
   * Can Yenileme İğnesi tamamlanma sesi (temiz çift notalı onay tınısı).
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

  /** 1P ölümde yere düşme tok gövde ve zemin sürtünme sesi */
  public playDeathFall(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    if (
      this.playBufferSample(ctx, {
        key: 'death-fall',
        gain: 0.66,
        pitchJitter: 0.025,
        gainJitter: 0.03,
        priority: 'local',
      })
    ) {
      return;
    }

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.14, 'sine', 135, 42, 0.48);
    this.scheduleTone(ctx, now, 0.125, 'triangle', 120, 44, 0.28);
    this.scheduleNoiseBurst(ctx, now, 0.11, 'lowpass', 420, 140, 0.26, 0.9);
  }

  /**
   * v1.9.0 Yürüyüş ve hızlı koşu ayak sesi (zemin yüzeyi ve 3D konum destekli).
   * - 'crouch' oyundaki tek sessiz harekettir (0 düğüm, AudioContext bile oluşturmaz).
   * - 'sprint' yürümeye göre 1.32× daha belirgin, 1.08× daha canlı perdede ve 28 m duyulma menzilindedir.
   */
  public playFootstep(
    stance: 'walk' | 'sprint' | 'crouch' = 'walk',
    spatial?: SpatialAudioOptions
  ): void {
    if (stance === 'crouch' || !this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const isSprint = stance === 'sprint';
    const gainMult = isSprint ? 1.32 : 1.0;
    const surface: SurfaceMaterial = spatial?.surface ?? 'tile';
    if (this.audioMode === 'realistic') {
      this.stepVariantCounter = (this.stepVariantCounter % 4) + 1;
      const stepKey = `step-${surface}-${this.stepVariantCounter}` as SfxKey;
      const fallbackKey: SfxKey = `step-tile-${this.stepVariantCounter}` as SfxKey;
      const resolvedKey: SfxKey | null = this.getRealisticBuffer(stepKey)
        ? stepKey
        : this.getRealisticBuffer(fallbackKey)
          ? fallbackKey
          : null;

      if (resolvedKey) {
        const isRemote = Boolean(spatial?.position);
        const baseGain =
          (isRemote
            ? surface === 'metal'
              ? 0.32
              : 0.272
            : surface === 'metal'
              ? 0.24
              : 0.208) * gainMult;
        this.playBufferSample(ctx, {
          key: resolvedKey,
          gain: baseGain,
          playbackRate: isSprint ? 1.08 : 1.0,
          pitchJitter: 0.06,
          gainJitter: 0.04,
          spatial,
          defaultRefDistance: isSprint ? 2.8 : 2.4,
          defaultMaxDistance: isSprint ? 28 : 22,
          defaultRolloff: 1.35,
          priority: isRemote ? 'world_low' : 'local',
        });
        return;
      }
    }

    // Klasik Sentez (sol/sağ ±%6 alternatifli; sprintte 1.32× kazanç & 1.08× perde)
    this.stepAlternator = this.stepAlternator === 1 ? -1 : 1;
    const pitchFactor = (this.stepAlternator === 1 ? 1.06 : 0.94) * (isSprint ? 1.08 : 1.0);
    const now = ctx.currentTime;

    this.scheduleTone(
      ctx,
      now,
      0.042,
      'triangle',
      150 * pitchFactor,
      72 * pitchFactor,
      0.14625 * gainMult
    );
    this.scheduleNoiseBurst(
      ctx,
      now,
      0.044,
      'bandpass',
      480 * pitchFactor,
      420 * pitchFactor,
      0.18525 * gainMult,
      1.4
    );
  }

  /**
   * v1.9.1 BO7 Kayma (Slide) başlangıç & zemin sürtünme sesi (realistic + classic ortak Web Audio sentez):
   * - Sprint-Slide ('sprint'): 840 ms sürtünme, 480 ms yerel whoosh, 0.55 darbe, 24 m 3D menzil
   * - Walk-Slide ('walk'): 480 ms sürtünme (0.85× frekans, 0.78× kazanç), 240 ms kısa whoosh (0.55× kazanç), 0.38 darbe, 18 m 3D menzil
   * Slide-cancel anında `stopSlide()` 60 ms yumuşak fade-out ile keser.
   */
  public playSlideStart(
    surface: SurfaceMaterial = 'asphalt',
    spatial?: SpatialAudioOptions,
    sourceId = 'local',
    slideKind: SlideKind = 'sprint'
  ): void {
    this.stopSlide(sourceId, false);
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const isWalkSlide = slideKind === 'walk';
    const isRemote = Boolean(spatial?.position);
    const pos = spatial?.position;
    const refDistance = spatial?.refDistance ?? 2.8;
    const maxDistance = spatial?.maxDistance ?? (isWalkSlide ? 18 : 24);
    const rolloff = 1.3;
    let dist = 0;
    let baseGain = isRemote ? 0.36 : 0.3;

    if (pos) {
      dist = Math.hypot(
        pos.x - this.listenerPos.x,
        pos.y - this.listenerPos.y,
        pos.z - this.listenerPos.z
      );
      if (dist > maxDistance * 1.15) return;
      if (dist > maxDistance * 0.75) {
        const edgeFade = Math.max(
          0,
          1 - (dist - maxDistance * 0.75) / Math.max(1, maxDistance * 0.4)
        );
        baseGain *= edgeFade;
      }
      if (baseGain <= 0.002) return;
    }

    const now = ctx.currentTime;
    const slideGain = ctx.createGain();
    let effectiveMasterGain = baseGain;

    if (pos && typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner();
      try {
        panner.panningModel = 'HRTF';
      } catch {
        panner.panningModel = 'equalpower';
      }
      panner.distanceModel = 'inverse';
      panner.refDistance = refDistance;
      panner.maxDistance = maxDistance;
      panner.rolloffFactor = rolloff;
      if (panner.positionX && panner.positionY && panner.positionZ) {
        this.setAudioParamValue(panner.positionX, pos.x, now);
        this.setAudioParamValue(panner.positionY, pos.y, now);
        this.setAudioParamValue(panner.positionZ, pos.z, now);
      } else if (typeof panner.setPosition === 'function') {
        panner.setPosition(pos.x, pos.y, pos.z);
      }
      this.setAudioParamValue(slideGain.gain, effectiveMasterGain, now);
      slideGain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      if (pos) {
        const fallbackAtten =
          refDistance / (refDistance + rolloff * Math.max(0, dist - refDistance));
        effectiveMasterGain = Math.max(0.001, baseGain * fallbackAtten);
      }
      this.setAudioParamValue(slideGain.gain, effectiveMasterGain, now);
      slideGain.connect(this.masterGain);
    }

    const createdNodes: AudioScheduledSourceNode[] = [];

    // Katman 1: İlk zemin temas darbesi (0–65 ms)
    const impactOsc = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impactOsc.type = 'triangle';
    impactOsc.frequency.setValueAtTime(isWalkSlide ? 135 : 165, now);
    impactOsc.frequency.exponentialRampToValueAtTime(isWalkSlide ? 58 : 62, now + 0.065);
    impactGain.gain.setValueAtTime(isWalkSlide ? 0.38 : 0.55, now);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    impactOsc.connect(impactGain);
    impactGain.connect(slideGain);
    impactOsc.start(now);
    impactOsc.stop(now + 0.075);
    createdNodes.push(impactOsc);

    // Katman 2: Yüzey bazlı zemin sürtünmesi (Sprint: 840 ms, Walk: 480 ms)
    const frictionDurSec = isWalkSlide ? 0.48 : 0.84;
    const freqScale = isWalkSlide ? 0.85 : 1.0;
    const frictionPeakGain = isWalkSlide ? 0.78 : 1.0;
    const frictionFreqStart =
      (surface === 'metal' ? 1650 : surface === 'tile' ? 1150 : 780) * freqScale;
    const frictionFreqEnd =
      (surface === 'metal' ? 920 : surface === 'tile' ? 620 : 360) * freqScale;
    const frictionQ = surface === 'metal' ? 2.4 : surface === 'tile' ? 1.6 : 1.1;

    const frictionSrc = ctx.createBufferSource();
    frictionSrc.buffer = this.noiseBuffer;
    frictionSrc.loop = true;

    const frictionFilter = ctx.createBiquadFilter();
    frictionFilter.type = 'bandpass';
    frictionFilter.frequency.setValueAtTime(frictionFreqStart, now);
    frictionFilter.frequency.exponentialRampToValueAtTime(
      frictionFreqEnd,
      now + frictionDurSec
    );
    frictionFilter.Q.value = frictionQ;

    const frictionGain = ctx.createGain();
    frictionGain.gain.setValueAtTime(0.001, now);
    if (typeof frictionGain.gain.linearRampToValueAtTime === 'function') {
      frictionGain.gain.linearRampToValueAtTime(frictionPeakGain, now + 0.025);
    } else {
      frictionGain.gain.exponentialRampToValueAtTime(frictionPeakGain, now + 0.025);
    }
    frictionGain.gain.exponentialRampToValueAtTime(0.001, now + frictionDurSec);

    frictionSrc.connect(frictionFilter);
    frictionFilter.connect(frictionGain);
    frictionGain.connect(slideGain);
    frictionSrc.start(now);
    frictionSrc.stop(now + frictionDurSec + 0.02);
    createdNodes.push(frictionSrc);

    // Katman 3: Hava akışı (Whoosh — Sprint: 480 ms 420→180 Hz, Walk: 240 ms 340→165 Hz 0.55×, yalnızca yerel)
    if (!isRemote) {
      const whooshDurSec = isWalkSlide ? 0.24 : 0.48;
      const whooshSrc = ctx.createBufferSource();
      whooshSrc.buffer = this.noiseBuffer;
      whooshSrc.loop = true;

      const whooshFilter = ctx.createBiquadFilter();
      whooshFilter.type = 'lowpass';
      whooshFilter.frequency.setValueAtTime(isWalkSlide ? 340 : 420, now);
      whooshFilter.frequency.exponentialRampToValueAtTime(
        isWalkSlide ? 165 : 180,
        now + whooshDurSec
      );
      whooshFilter.Q.value = 0.8;

      const whooshGain = ctx.createGain();
      const whooshGainScale = isWalkSlide ? 0.55 : 1.0;
      const whooshRel = (0.08 * whooshGainScale) / Math.max(0.05, effectiveMasterGain);
      whooshGain.gain.setValueAtTime(Math.max(0.001, whooshRel), now);
      whooshGain.gain.exponentialRampToValueAtTime(0.001, now + whooshDurSec);

      whooshSrc.connect(whooshFilter);
      whooshFilter.connect(whooshGain);
      whooshGain.connect(slideGain);
      whooshSrc.start(now);
      whooshSrc.stop(now + whooshDurSec + 0.02);
      createdNodes.push(whooshSrc);
    }

    const entry = { nodes: createdNodes, gain: slideGain };
    this.activeSlides.set(sourceId, entry);
    frictionSrc.onended = () => {
      if (this.activeSlides.get(sourceId) === entry) {
        this.activeSlides.delete(sourceId);
      }
    };
  }

  /**
   * Aktif kayma sürtünme sesini 60 ms yumuşak fade-out (veya dispose'da anında) ile keser.
   */
  public stopSlide(sourceId = 'local', smooth = true): void {
    const entry = this.activeSlides.get(sourceId);
    if (!entry) return;
    this.activeSlides.delete(sourceId);

    const stopAt = smooth && this.ctx ? this.ctx.currentTime + 0.065 : null;
    if (smooth && this.ctx) {
      const now = this.ctx.currentTime;
      const g = entry.gain.gain;
      if (typeof g.cancelScheduledValues === 'function') {
        g.cancelScheduledValues(now);
      }
      if (typeof g.setTargetAtTime === 'function') {
        g.setTargetAtTime(0.0001, now, 0.018);
      } else if (typeof g.exponentialRampToValueAtTime === 'function') {
        g.exponentialRampToValueAtTime(0.0001, now + 0.06);
      } else {
        g.value = 0;
      }
    }

    for (let i = 0; i < entry.nodes.length; i += 1) {
      try {
        if (stopAt !== null) {
          entry.nodes[i].stop(stopAt);
        } else {
          entry.nodes[i].stop();
        }
      } catch {
        // Zaten durmuş olabilir
      }
    }
  }

  private stopAllSlides(smooth = false): void {
    for (const key of Array.from(this.activeSlides.keys())) {
      this.stopSlide(key, smooth);
    }
  }

  /**
   * Havadan yere inişte zemin türüne uyumlu taban darbesi.
   */
  public playLandingImpact(
    impactStrength01 = 0.7,
    spatial?: SpatialAudioOptions
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const s = Math.max(0.3, Math.min(1, impactStrength01));
    const preferredKey: SfxKey =
      spatial?.surface === 'metal' ? 'land-metal' : 'land-hard';
    const resolvedKey: SfxKey | null = this.getRealisticBuffer(preferredKey)
      ? preferredKey
      : this.getRealisticBuffer('land-hard')
        ? 'land-hard'
        : null;

    if (resolvedKey) {
      const isRemote = Boolean(spatial?.position);
      this.playBufferSample(ctx, {
        key: resolvedKey,
        gain: (isRemote ? 0.44 : 0.38) * s,
        pitchJitter: 0.06,
        gainJitter: 0.04,
        spatial,
        defaultRefDistance: 2.6,
        defaultMaxDistance: 24,
        defaultRolloff: 1.3,
        priority: isRemote ? 'world_low' : 'local',
      });
      return;
    }

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.065, 'sine', 130, 52, 0.14 * s);
    this.scheduleNoiseBurst(ctx, now, 0.055, 'lowpass', 420, 240, 0.12 * s, 0.9);
  }

  /** Zemin bazlı yere iniş sesi için hız ölçekli kolaylık metodu */
  public playLand(surface: SurfaceMaterial = 'asphalt', impactSpeed = 7.0): void {
    const strength = Math.max(0.3, Math.min(1, impactSpeed / 10.0));
    this.playLandingImpact(strength, { surface });
  }

  private tearDownHeliRotorNodes(smooth: boolean): void {
    const nodes = this.heliRotorNodes;
    const gain = this.heliRotorGain;
    this.heliRotorNodes = [];
    this.heliRotorGain = null;
    this.heliRotorFilter = null;
    this.heliRotorPanner = null;
    this.heliRotorUsingBuffer = false;

    if (nodes.length === 0) return;

    const stopAt = smooth && this.ctx ? this.ctx.currentTime + 0.28 : null;
    if (smooth && this.ctx && gain) {
      const now = this.ctx.currentTime;
      if (typeof gain.gain.setTargetAtTime === 'function') {
        gain.gain.setTargetAtTime(0.0001, now, 0.07);
      } else {
        gain.gain.value = 0;
      }
    }

    for (let i = 0; i < nodes.length; i += 1) {
      try {
        if (stopAt !== null) {
          nodes[i].stop(stopAt);
        } else {
          nodes[i].stop();
        }
      } catch {
        // Zaten durmuş olabilir
      }
    }
  }

  private computeHeliRotorTargetGain(dist: number, usingBuffer: boolean): number {
    const base = usingBuffer ? HELI_ROTOR_BASE_GAIN : HELI_ROTOR_CLASSIC_GAIN;
    let target = base * this.heliRotorGainScale;
    if (!this.heliRotorPanner) {
      const atten =
        HELI_ROTOR_REF_DIST /
        (HELI_ROTOR_REF_DIST +
          HELI_ROTOR_ROLLOFF * Math.max(0, dist - HELI_ROTOR_REF_DIST));
      target *= atten;
    }
    if (dist > HELI_ROTOR_MAX_DIST * 0.8) {
      const edgeFade = Math.max(
        0,
        1 - (dist - HELI_ROTOR_MAX_DIST * 0.8) / Math.max(1, HELI_ROTOR_MAX_DIST * 0.25)
      );
      target *= edgeFade;
    }
    return Math.max(0.0001, target);
  }

  private rebuildHeliRotorGraph(): void {
    this.tearDownHeliRotorNodes(false);
    if (!this.heliRotorActive || !this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const buffer = this.getRealisticBuffer('heli-rotor');
    const usingBuffer = buffer !== null;

    if (!usingBuffer && this.audioMode === 'realistic') {
      void this.loadSingleBuffer(ctx, 'heli-rotor');
    }

    const pos = this.heliRotorPos;
    const dist = Math.hypot(
      pos.x - this.listenerPos.x,
      pos.y - this.listenerPos.y,
      pos.z - this.listenerPos.z
    );

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoffHz = usingBuffer
      ? computeDistanceLowpassHz(dist, HELI_ROTOR_REF_DIST, HELI_ROTOR_MAX_DIST)
      : Math.min(340, computeDistanceLowpassHz(dist, HELI_ROTOR_REF_DIST, HELI_ROTOR_MAX_DIST));
    this.setAudioParamValue(filter.frequency, cutoffHz, now);
    if (filter.Q) {
      filter.Q.value = usingBuffer ? 0.7 : 1.1;
    }

    const gain = ctx.createGain();
    let panner: PannerNode | null = null;

    if (typeof ctx.createPanner === 'function') {
      panner = ctx.createPanner();
      try {
        panner.panningModel = 'HRTF';
      } catch {
        panner.panningModel = 'equalpower';
      }
      panner.distanceModel = 'inverse';
      panner.refDistance = HELI_ROTOR_REF_DIST;
      panner.maxDistance = HELI_ROTOR_MAX_DIST;
      panner.rolloffFactor = HELI_ROTOR_ROLLOFF;
      if (panner.positionX && panner.positionY && panner.positionZ) {
        this.setAudioParamValue(panner.positionX, pos.x, now);
        this.setAudioParamValue(panner.positionY, pos.y, now);
        this.setAudioParamValue(panner.positionZ, pos.z, now);
      } else if (typeof panner.setPosition === 'function') {
        panner.setPosition(pos.x, pos.y, pos.z);
      }
    }

    this.heliRotorPanner = panner;
    this.heliRotorFilter = filter;
    this.heliRotorGain = gain;
    this.heliRotorUsingBuffer = usingBuffer;

    const targetGain = this.computeHeliRotorTargetGain(dist, usingBuffer);
    this.setAudioParamValue(gain.gain, 0.0001, now);
    if (typeof gain.gain.setTargetAtTime === 'function') {
      gain.gain.setTargetAtTime(targetGain, now, 0.14);
    } else {
      gain.gain.value = targetGain;
    }

    filter.connect(gain);
    if (panner) {
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      gain.connect(this.masterGain);
    }

    const createdNodes: AudioScheduledSourceNode[] = [];
    if (usingBuffer && buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(filter);
      src.start(now);
      createdNodes.push(src);
    } else if (this.noiseBuffer) {
      // Klasik Sentez pervane darbesi yedeği: düşük geçiren gürültü + 13.5 Hz pervane darbe LFO + türbin tonu
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.noiseBuffer;
      noiseSrc.loop = true;

      const pulseGain = ctx.createGain();
      this.setAudioParamValue(pulseGain.gain, 0.65, now);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      this.setAudioParamValue(lfo.frequency, 13.5, now);
      const lfoDepth = ctx.createGain();
      this.setAudioParamValue(lfoDepth.gain, 0.35, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(pulseGain.gain);

      const turbineOsc = ctx.createOscillator();
      turbineOsc.type = 'triangle';
      this.setAudioParamValue(turbineOsc.frequency, 88, now);
      const turbineGain = ctx.createGain();
      this.setAudioParamValue(turbineGain.gain, 0.28, now);

      noiseSrc.connect(pulseGain);
      pulseGain.connect(filter);
      turbineOsc.connect(turbineGain);
      turbineGain.connect(filter);

      noiseSrc.start(now);
      lfo.start(now);
      turbineOsc.start(now);
      createdNodes.push(noiseSrc, lfo, turbineOsc);
    }

    this.heliRotorNodes = createdNodes;
  }

  /**
   * 3D konumsal UH-60 helikopter pervane + türbin döngüsünü başlatır
   * (realistic: `heli-rotor.m4a`, classic/yedek: prosedürel pervane darbesi).
   */
  public startHeliRotorLoop(pos: { x: number; y: number; z: number }): void {
    this.heliRotorPos.x = pos.x;
    this.heliRotorPos.y = pos.y;
    this.heliRotorPos.z = pos.z;
    this.heliRotorGainScale = 1.0;
    this.heliRotorActive = true;

    if (!this.canPlay()) return;
    this.rebuildHeliRotorGraph();
  }

  /**
   * Aktif helikopter pervane döngüsünün 3D konumunu, mesafe lowpass kesimini ve
   * kazanç ölçeğini her karede sıfır-tahsis ile günceller.
   */
  public updateHeliRotorLoop(
    pos: { x: number; y: number; z: number },
    gainScale = 1.0
  ): void {
    this.heliRotorPos.x = pos.x;
    this.heliRotorPos.y = pos.y;
    this.heliRotorPos.z = pos.z;
    this.heliRotorGainScale = Math.max(0, Math.min(1.5, gainScale));

    if (!this.heliRotorActive) return;
    if (!this.canPlay()) {
      this.tearDownHeliRotorNodes(false);
      return;
    }

    if (this.heliRotorNodes.length === 0) {
      this.rebuildHeliRotorGraph();
      return;
    }

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dist = Math.hypot(
      pos.x - this.listenerPos.x,
      pos.y - this.listenerPos.y,
      pos.z - this.listenerPos.z
    );

    if (this.heliRotorPanner) {
      if (
        this.heliRotorPanner.positionX &&
        this.heliRotorPanner.positionY &&
        this.heliRotorPanner.positionZ
      ) {
        this.setAudioParamValue(this.heliRotorPanner.positionX, pos.x, now);
        this.setAudioParamValue(this.heliRotorPanner.positionY, pos.y, now);
        this.setAudioParamValue(this.heliRotorPanner.positionZ, pos.z, now);
      } else if (typeof this.heliRotorPanner.setPosition === 'function') {
        this.heliRotorPanner.setPosition(pos.x, pos.y, pos.z);
      }
    }

    if (this.heliRotorFilter) {
      const cutoffHz = this.heliRotorUsingBuffer
        ? computeDistanceLowpassHz(dist, HELI_ROTOR_REF_DIST, HELI_ROTOR_MAX_DIST)
        : Math.min(
            340,
            computeDistanceLowpassHz(dist, HELI_ROTOR_REF_DIST, HELI_ROTOR_MAX_DIST)
          );
      this.setAudioParamValue(this.heliRotorFilter.frequency, cutoffHz, now);
    }

    if (this.heliRotorGain) {
      const targetGain = this.computeHeliRotorTargetGain(dist, this.heliRotorUsingBuffer);
      if (typeof this.heliRotorGain.gain.setTargetAtTime === 'function') {
        this.heliRotorGain.gain.setTargetAtTime(targetGain, now, 0.06);
      } else {
        this.heliRotorGain.gain.value = targetGain;
      }
    }
  }

  /** Helikopter pervane döngüsünü yumuşakça veya anında durdurur */
  public stopHeliRotorLoop(smooth = true): void {
    this.heliRotorActive = false;
    this.tearDownHeliRotorNodes(smooth);
  }

  /** Halat bırakma / mekanik kilit açılış sesi (`heli-rope-deploy.m4a` + classic sentez) */
  public playHeliRopeDeploy(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (
      this.playBufferSample(ctx, {
        key: 'heli-rope-deploy',
        gain: 0.56,
        pitchJitter: 0.03,
        gainJitter: 0.04,
        priority: 'local',
      })
    ) {
      return;
    }

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.025, 'square', 1420, 860, 0.16);
    this.scheduleNoiseBurst(ctx, now + 0.02, 0.34, 'bandpass', 2400, 880, 0.24, 1.5);
    this.scheduleTone(ctx, now + 0.24, 0.055, 'triangle', 320, 140, 0.14);
  }

  private tearDownHeliRopeSlideNodes(smooth: boolean): void {
    const nodes = this.heliRopeSlideNodes;
    const gain = this.heliRopeSlideGain;
    this.heliRopeSlideNodes = [];
    this.heliRopeSlideGain = null;
    this.heliRopeSlideUsingBuffer = false;

    if (nodes.length === 0) return;

    const stopAt = smooth && this.ctx ? this.ctx.currentTime + 0.2 : null;
    if (smooth && this.ctx && gain) {
      const now = this.ctx.currentTime;
      if (typeof gain.gain.setTargetAtTime === 'function') {
        gain.gain.setTargetAtTime(0.0001, now, 0.045);
      } else {
        gain.gain.value = 0;
      }
    }

    for (let i = 0; i < nodes.length; i += 1) {
      try {
        if (stopAt !== null) {
          nodes[i].stop(stopAt);
        } else {
          nodes[i].stop();
        }
      } catch {
        // Zaten durmuş olabilir
      }
    }
  }

  private rebuildHeliRopeSlideGraph(): void {
    this.tearDownHeliRopeSlideNodes(false);
    if (!this.heliRopeSlideActive || !this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const buffer = this.getRealisticBuffer('heli-rope-slide');
    const usingBuffer = buffer !== null;

    if (!usingBuffer && this.audioMode === 'realistic') {
      void this.loadSingleBuffer(ctx, 'heli-rope-slide');
    }

    const gain = ctx.createGain();
    const targetGain = usingBuffer
      ? HELI_ROPE_SLIDE_GAIN
      : HELI_ROPE_SLIDE_CLASSIC_GAIN;
    this.setAudioParamValue(gain.gain, 0.0001, now);
    if (typeof gain.gain.setTargetAtTime === 'function') {
      gain.gain.setTargetAtTime(targetGain, now, 0.08);
    } else {
      gain.gain.value = targetGain;
    }

    const createdNodes: AudioScheduledSourceNode[] = [];
    if (usingBuffer && buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      createdNodes.push(src);
    } else if (this.noiseBuffer) {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.noiseBuffer;
      noiseSrc.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      this.setAudioParamValue(filter.frequency, 960, now);
      if (filter.Q) {
        filter.Q.value = 1.8;
      }
      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noiseSrc.start(now);
      createdNodes.push(noiseSrc);
    }

    this.heliRopeSlideNodes = createdNodes;
    this.heliRopeSlideGain = gain;
    this.heliRopeSlideUsingBuffer = usingBuffer;
  }

  /** Eldivenle halattan süzülme sürtünme döngüsünü yumuşak fade-in ile başlatır */
  public startHeliRopeSlide(): void {
    this.heliRopeSlideActive = true;
    if (!this.canPlay()) return;
    this.rebuildHeliRopeSlideGraph();
  }

  /** Halattan süzülme sürtünme döngüsünü yumuşak fade-out ile durdurur */
  public stopHeliRopeSlide(smooth = true): void {
    this.heliRopeSlideActive = false;
    this.tearDownHeliRopeSlideNodes(smooth);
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

  /** v1.8.0 CTF Bayrak alındı (dost: yükselen taktik bip; düşman çaldı: alçalan alarm çift tonu) */
  public playCtfPickup(isFriendly: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (isFriendly) {
      this.scheduleTone(ctx, now, 0.12, 'triangle', 523.25, 587.33, 0.22);
      this.scheduleTone(ctx, now + 0.1, 0.16, 'triangle', 783.99, 880, 0.24);
      this.scheduleTone(ctx, now, 0.2, 'sine', 261.63, 392, 0.11);
    } else {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.setValueAtTime(440, now + 0.12);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.27);
    }
  }

  /** v1.8.0 CTF Bayrak düştü (metalik direk düşüş + tok zemin tınısı, 220 ms) */
  public playCtfDrop(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.18, 'triangle', 220, 110, 0.24);
    this.scheduleTone(ctx, now + 0.02, 0.12, 'sine', 960, 480, 0.09);
    if (this.noiseBuffer) {
      this.scheduleNoiseBurst(ctx, now, 0.14, 'bandpass', 1200, 420, 0.18, 1.4);
    }
  }

  /** v1.8.0 CTF Bayrak üsse iade edildi (temiz teyit akoru 587 -> 880 Hz, 280 ms) */
  public playCtfReturn(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.15, 'sine', 587.33, 587.33, 0.18);
    this.scheduleTone(ctx, now + 0.09, 0.19, 'triangle', 880, 880, 0.2);
  }

  /** v1.8.0 CTF Bayrak teslim edildi (dost: 3 notalı zafer fanfarı; düşman: düşük pirinç düşüşü, 520 ms) */
  public playCtfCapture(isFriendly: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (isFriendly) {
      const notes = [523.25, 659.25, 1046.5];
      for (let i = 0; i < notes.length; i += 1) {
        this.scheduleTone(ctx, now + i * 0.11, 0.28, 'triangle', notes[i], notes[i], 0.25);
        this.scheduleTone(ctx, now + i * 0.11, 0.28, 'sine', notes[i] * 0.5, notes[i] * 0.5, 0.12);
      }
    } else {
      const notes = [329.63, 261.63, 196.0];
      for (let i = 0; i < notes.length; i += 1) {
        this.scheduleTone(ctx, now + i * 0.13, 0.26, 'sawtooth', notes[i], notes[i] * 0.96, 0.16);
      }
    }
  }

  /** v1.8.0 CTF Düşman taşıyıcı 2 sn sonar ping tıkı (1180 Hz, gain 0.08, 60 ms) */
  public playCtfCarrierPing(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.06, 'sine', 1180, 1180, 0.08);
  }

  /** v1.8.0 CTF ALTIN BAYRAK uzatma başlangıç tonu (650 ms) */
  public playCtfOvertime(): void {
    if (!this.canPlay()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.35, 'sawtooth', 220, 220, 0.18);
    this.scheduleTone(ctx, now + 0.1, 0.42, 'triangle', 440, 440, 0.22);
    this.scheduleTone(ctx, now + 0.22, 0.43, 'triangle', 659.25, 880, 0.24);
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

    if (
      this.playBufferSample(ctx, {
        key: 'target-break',
        gain: 0.46,
        pitchJitter: 0.05,
        gainJitter: 0.04,
        priority: 'local',
      })
    ) {
      return;
    }

    const now = ctx.currentTime;
    this.scheduleTone(ctx, now, 0.14, 'triangle', 420, 110, 0.3);
  }
}
