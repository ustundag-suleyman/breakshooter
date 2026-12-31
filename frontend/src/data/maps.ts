import {
  DEFAULT_MAP_ID,
  MAP_REGISTRY,
  type MapId,
  type MatchEndCondition,
  type MatchFormat,
} from '@breakshooter/shared';

export { DEFAULT_MAP_ID, type MapId };

export interface MapSpecItem {
  label: string;
  value: string;
}

export interface MapCatalogItem {
  id: MapId;
  name: string;
  shortBadge: string;
  badgeTitle: string;
  coverImage: string;
  coverAlt: string;
  statusLabel: string;
  formats: readonly MatchFormat[];
  defaultFormat: MatchFormat;
  defaultEndCondition: MatchEndCondition;
  playerSummary: string;
  shortTagline: string;
  specs: readonly MapSpecItem[];
}

export interface MapChoiceItem {
  id: string;
  name: string;
  available: boolean;
  formats: readonly MatchFormat[];
  badge?: string;
  description: string;
}

export const MAP_CATALOG: readonly MapCatalogItem[] = [
  {
    id: 'avm_food_court',
    name: 'AVM FOOD COURT',
    shortBadge: 'AVM',
    badgeTitle: 'AVM FOOD COURT · 36×52 m',
    coverImage: '/avm-hero-bg.webp',
    coverAlt: 'AVM Food Court arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.avm_food_court.supportedFormats,
    defaultFormat: MAP_REGISTRY.avm_food_court.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.avm_food_court.defaultEndCondition,
    playerSummary: '1v1 ve 2v2 için uygun (2–4 oyuncu)',
    shortTagline: 'Tek katlı AVM · 3 koridor · Hızlı çatışma',
    specs: [
      {
        label: 'YAPI',
        value: 'Tek katlı kapalı AVM arenası',
      },
      {
        label: 'KORİDORLAR',
        value: '3 simetrik koridor (Mağazalar · Orta Atrium · Food Court)',
      },
      {
        label: 'TEMPO',
        value: 'Yakın ve orta mesafe hızlı çatışma',
      },
    ],
  },
  {
    id: 'abandoned_port',
    name: 'TERK EDİLMİŞ LİMAN',
    shortBadge: 'LİMAN',
    badgeTitle: 'TERK EDİLMİŞ LİMAN · 96×115 m',
    coverImage: '/port-hero-bg.webp',
    coverAlt: 'Terk Edilmiş Liman arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.abandoned_port.supportedFormats,
    defaultFormat: MAP_REGISTRY.abandoned_port.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.abandoned_port.defaultEndCondition,
    playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)',
    shortTagline: '96×115 m liman · 4 koridor · Yüksek köprüler & kapalı binalar',
    specs: [
      {
        label: 'YAPI',
        value:
          'Açık ikindi limanı · 2 katlı yönetim, kargo hangarı, atölye ve 4 nöbet kulübesi',
      },
      {
        label: 'DİKEYLİK',
        value: 'Y=3.30 m gökyüzü köprüleri & 6 pürüzsüz rampa',
      },
      {
        label: 'TEMPO',
        value: 'Orta-uzun menzil + konteyner ve bina içi CQB',
      },
    ],
  },
  {
    id: 'desert',
    name: 'TARİHİ KASABA',
    shortBadge: 'KASABA',
    badgeTitle: 'TARİHİ KASABA · 105×130 m',
    coverImage: '/desert-hero-bg.webp',
    coverAlt: 'Tarihi Kasaba arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.desert.supportedFormats,
    defaultFormat: MAP_REGISTRY.desert.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.desert.defaultEndCondition,
    playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)',
    shortTagline: '105×130 m kasaba · 6 pürüzsüz rampa · Mid çift kapı · 4 odalı Bedesten',
    specs: [
      {
        label: 'YAPI',
        value:
          '105×130 m tarihi kasaba · Çapraz köşe üsler, A 2. kat kemerli teras, Mid çift kapı & 4 odalı Bedesten',
      },
      {
        label: 'ROTASYON',
        value: 'Derin L/S üs çıkışları · 6 pürüzsüz eğimli taş rampa & kemerli alt geçitler',
      },
      {
        label: 'TEMPO',
        value: 'Açık uzun menzil (A/Short) + dar kıvrımlı tünel & bedesten CQB (B)',
      },
    ],
  },
  {
    id: 'snow_base',
    name: 'KARLI ASKERİ ÜS',
    shortBadge: 'KARLI ÜS',
    badgeTitle: 'KARLI ASKERİ ÜS · 105×130 m',
    coverImage: '/snow-base-hero-bg.webp',
    coverAlt: 'Karlı Askeri Üs arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.snow_base.supportedFormats,
    defaultFormat: MAP_REGISTRY.snow_base.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.snow_base.defaultEndCondition,
    playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)',
    shortTagline: '105×130 m karlı üs · Çelik köprü & alt hendek · Radar · 8 odalı Sığınak',
    specs: [
      {
        label: 'YAPI',
        value:
          '105×130 m arktik üs · Çapraz köşe üsler, Radar kulesi, 9 konteyner labirenti ve 8 odalı Doğu sığınağı',
      },
      {
        label: 'DİKEYLİK',
        value: 'Y=2.75 m çelik köprü + geçilebilir alt hendek, Y=3.20 m kule/karakol & 4 pürüzsüz rampa',
      },
      {
        label: 'TEMPO',
        value: 'Orta-uzun arktik açık hat (Batı/Köprü) + dar 8 odalı sığınak CQB (Doğu)',
      },
    ],
  },
];

export const MAP_CHOICES: readonly MapChoiceItem[] = MAP_CATALOG.map((map) => ({
  id: map.id,
  name: map.name,
  available: true,
  formats: map.formats,
  description: `${map.playerSummary} · ${map.shortTagline}`,
}));

export function getMapCatalogItem(mapId?: MapId | string | null): MapCatalogItem {
  return (
    MAP_CATALOG.find((item) => item.id === mapId) ??
    MAP_CATALOG.find((item) => item.id === DEFAULT_MAP_ID) ??
    MAP_CATALOG[0]
  );
}

export function getMapFormatHint(mapId: MapId): string {
  return mapId === 'avm_food_court'
    ? '4v4 ve 6v6 Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerlidir.'
    : '1v1 ve 2v2 AVM Food Court haritasında geçerlidir.';
}

export function getMapLobbyFormatHint(mapId: MapId): string {
  return mapId === 'avm_food_court'
    ? '4v4 ve 6v6 yalnızca Liman, Tarihi Kasaba ve Karlı Askeri Üs için'
    : '1v1, 2v2 yalnızca AVM Food Court için';
}

export function getUnsupportedFormatTitle(mapId: MapId): string {
  return mapId === 'avm_food_court'
    ? 'Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs haritalarında geçerli'
    : 'AVM Food Court haritasında geçerli';
}
