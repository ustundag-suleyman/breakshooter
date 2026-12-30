import { MATCH_FORMATS, type MatchFormat } from '@breakshooter/shared';

export interface GameModeSpecItem {
  label: string;
  value: string;
}

export interface ActiveGameModeCatalogItem {
  id: string;
  name: string;
  statusLabel: string;
  formats: readonly MatchFormat[];
  formatNote?: string;
  summary: string;
  specs: readonly GameModeSpecItem[];
}

export interface UpcomingGameModeCatalogItem {
  id: string;
  badge: string;
  name: string;
  description: string;
}

export interface GameModeChoiceItem {
  id: string;
  name: string;
  available: boolean;
  badge?: string;
  description: string;
}

export const ACTIVE_GAME_MODES: readonly ActiveGameModeCatalogItem[] = [
  {
    id: 'team_deathmatch',
    name: 'Takımlı Ölüm Maçı',
    statusLabel: 'AKTİF MOD',
    formats: MATCH_FORMATS,
    formatNote:
      'AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs: 4v4 ve 6v6',
    summary: 'Kırmızı vs Mavi · Hedefe ilk ulaşan takım kazanır',
    specs: [
      {
        label: 'HEDEF',
        value: 'Öldürme hedefine ulaşan veya süre sonunda önde olan takım kazanır',
      },
      {
        label: 'MAÇ BİTİŞİ',
        value: '1v1/2v2: 10/25 Öldürme, 5/10 dk · 4v4/6v6: 50/75/100 Öldürme, 10/15/20/30 dk',
      },
      {
        label: 'VARYANTLAR',
        value: 'Standart Mod ve Yıkıcı Mod (Sadece Pompalı)',
      },
    ],
  },
];

export const UPCOMING_GAME_MODES: readonly UpcomingGameModeCatalogItem[] = [
  {
    id: 'capture_the_flag',
    badge: 'Çok yakında',
    name: 'Bayrak Taşıma',
    description: 'Rakip bayrağını ele geçirip kendi üssüne taşı.',
  },
  {
    id: 'bomb_defusal',
    badge: 'Çok yakında',
    name: 'Bomba Kurma',
    description: 'Bomba noktasını kur veya süre dolmadan imha et.',
  },
];

export const DEFAULT_PLAYABLE_MODE_ID = ACTIVE_GAME_MODES[0].id;

export const GAME_MODE_CHOICES: readonly GameModeChoiceItem[] = [
  ...ACTIVE_GAME_MODES.map((mode) => ({
    id: mode.id,
    name: mode.name,
    available: true,
    description: mode.summary,
  })),
  ...UPCOMING_GAME_MODES.map((mode) => ({
    id: mode.id,
    name: mode.name,
    available: false,
    badge: mode.badge,
    description: mode.description,
  })),
];
