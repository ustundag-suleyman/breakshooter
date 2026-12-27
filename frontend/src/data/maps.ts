import type { MatchFormat } from '@breakshooter/shared';

export interface MapSpecItem {
  label: string;
  value: string;
}

export interface MapCatalogItem {
  id: string;
  name: string;
  coverImage: string;
  coverAlt: string;
  statusLabel: string;
  formats: readonly MatchFormat[];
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

export const DEFAULT_MAP_ID = 'avm_food_court' as const;

export const MAP_CATALOG: readonly MapCatalogItem[] = [
  {
    id: DEFAULT_MAP_ID,
    name: 'AVM FOOD COURT',
    coverImage: '/avm-hero-bg.webp',
    coverAlt: 'AVM Food Court arenası',
    statusLabel: 'AKTİF HARİTA',
    formats: ['1v1', '2v2'],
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
];

export const MAP_CHOICES: readonly MapChoiceItem[] = [
  ...MAP_CATALOG.map((map) => ({
    id: map.id,
    name: map.name,
    available: true,
    formats: map.formats,
    description: `${map.playerSummary} · ${map.shortTagline}`,
  })),
  {
    id: 'upcoming_map_1',
    name: 'YENİ HARİTA',
    available: false,
    formats: [],
    badge: 'Çok yakında',
    description: '4v4, 6v6 ve 8v8 için yeni harita çok yakında.',
  },
  {
    id: 'upcoming_map_2',
    name: 'YENİ HARİTA',
    available: false,
    formats: [],
    badge: 'Çok yakında',
    description: '4v4, 6v6 ve 8v8 için yeni harita çok yakında.',
  },
];
