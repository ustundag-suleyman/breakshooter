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
