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
    badgeTitle: 'TARİHİ KASABA · 84×104 m',
    coverImage: '/desert-hero-bg.webp',
    coverAlt: 'Tarihi Kasaba arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.desert.supportedFormats,
    defaultFormat: MAP_REGISTRY.desert.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.desert.defaultEndCondition,
    playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)',
    shortTagline: '84×104 m kale · A 2. kat teras · Mid sütunlar · B kervansaray',
    specs: [
      {
        label: 'YAPI',
        value:
          '84×104 m tarihi kasaba · A pazar & 2. kat kemerli teras, Mid sütun meydanı, B kapalı kervansaray',
      },
      {
        label: 'ROTASYON',
        value: '3 üs çıkışı · A↔B ~9.5 sn merkez kemer & kapalı kaçış geçidi',
      },
      {
        label: 'TEMPO',
        value: 'Açık uzun menzil (A) + keskin yakın çatışma (B)',
      },
    ],
  },
  {
    id: 'snow_base',
    name: 'KARLI ASKERİ ÜS',
    shortBadge: 'KARLI ÜS',
    badgeTitle: 'KARLI ASKERİ ÜS · 95×115 m',
    coverImage: '/snow-base-hero-bg.webp',
    coverAlt: 'Karlı Askeri Üs arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: MAP_REGISTRY.snow_base.supportedFormats,
    defaultFormat: MAP_REGISTRY.snow_base.defaultFormat,
    defaultEndCondition: MAP_REGISTRY.snow_base.defaultEndCondition,
    playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)',
    shortTagline: '95×115 m karlı üs · Çelik köprü · Gözetleme kulesi · Doğu sığınağı',
    specs: [
      {
        label: 'YAPI',
        value:
          '95×115 m arktik üs · Radar kulesi, helipad, orta çelik köprü ve 7 odalı Doğu sığınağı',
      },
      {
        label: 'DİKEYLİK',
        value: 'Y=3.20 m gözetleme kulesi, yüksek köprü, 2. kat karakol ve çift merdiven',
      },
      {
        label: 'TEMPO',
        value: 'Orta-uzun arktik açık hat (Batı/Köprü) + dar sığınak içi CQB (Doğu)',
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
