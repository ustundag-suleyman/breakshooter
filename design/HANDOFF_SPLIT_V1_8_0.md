# Breakshooter v1.8.0 — Geliştirici İş Bölümü & Sözleşme Belgesi (HANDOFF SPLIT)

> **Sürüm:** `v1.8.0`  
> **Referans Tasarım Belgesi:** `design/V1_8_0_CTF_AND_VARIANTS_SPEC.md`  
> **Amaç:** `shared/`, `backend/` ve `frontend/` sahiplik sınırlarını, birebir ortak TypeScript/Socket.IO sözleşmelerini ve QA kabul kriterlerini sıfır belirsizlikle sabitlemek.

---

## 1. Dosya Sahipliği & Çalışma Sırası

| Alan | Sahip Ajan | Dosyalar |
|---|---|---|
| **Ortak Sözleşme (`shared/`)** | **Backend** *(önce yazar & build eder)* | `shared/src/types.ts`, `shared/src/constants.ts`, `shared/src/validation.ts`, `shared/src/protocol.ts`, `shared/src/map.ts`, `shared/src/maps/portMap.ts`, `shared/src/maps/desertMap.ts`, `shared/src/maps/snowBaseMap.ts`, `shared/src/index.ts` |
| **Sunucu & Bot AI (`backend/`)** | **Backend** | `backend/src/rooms/RoomManager.ts`, `backend/src/match/MatchEngine.ts`, `backend/src/bot/BotController.ts`, `backend/src/server.ts`, `backend/src/__tests__/*` |
| **İstemci, 3D & UI (`frontend/`)** | **Frontend** | `frontend/src/data/gameModes.ts`, `frontend/src/context/SocketContext.tsx`, `frontend/src/pages/HomePage.tsx`, `frontend/src/components/CreateLobbyModal.tsx`, `frontend/src/components/CreateBotMatchModal.tsx`, `frontend/src/components/WaitingLobbyView.tsx`, `frontend/src/components/WeaponCardGrid.tsx`, `frontend/src/components/DeathOverlay.tsx`, `frontend/src/components/MatchHud.tsx`, `frontend/src/components/ScoreboardOverlay.tsx`, `frontend/src/components/MatchEndOverlay.tsx`, `frontend/src/pages/RoomPage.tsx`, `frontend/src/game/CtfFlagVisuals.ts` *(yeni)*, `frontend/src/game/CharacterRig.ts`, `frontend/src/game/GameEngine.ts`, `frontend/src/game/PredictionController.ts`, `frontend/src/game/MinimapRenderer.ts`, `frontend/src/game/AudioEngine.ts`, `frontend/src/styles/global.css`, `frontend/src/game/__tests__/frontend.test.ts` |
| **Bağımsız Doğrulama** | **QA/Reviewer** | Tüm `shared/`, `backend/`, `frontend/` entegrasyonu, tip kontrolü, birim/entegrasyon testleri, tarayıcı canlı doğrulaması |

> **Sıralama Kuralı:** Backend `shared/` sözleşmesini bölüm §2'ye birebir uyarak ilk adımda tamamlar ve `shared` paketini derler; Frontend bu sözleşmeye karşı paralel geliştirmeye başlayabilir ve `shared/` hazır olduğunda son tip uyumunu doğrular.

---

## 2. Ortak TypeScript, Sabit & Socket.IO Sözleşmesi (`shared/src/`)

### 2.1 Yeni ve Güncellenen Tipler (`shared/src/types.ts`)

```ts
// 1. Oyun Modu (Ortogonal — hedef kuralı)
export type MatchMode = 'team_deathmatch' | 'capture_the_flag';

// 2. Maç Varyantı (Wire adı korunur; sniper_only eklendi)
export type GameMode = 'standard' | 'shotgun_only' | 'sniper_only';

// 3. Maç Bitiş Koşulları (CTF bayrak hedefleri eklendi)
export type MatchEndCondition =
  | 'kills_10'
  | 'kills_25'
  | 'kills_50'
  | 'kills_75'
  | 'kills_100'
  | 'time_300'
  | 'time_600'
  | 'time_900'
  | 'time_1200'
  | 'time_1800'
  | 'flags_3'
  | 'flags_5';

export interface MatchEndConfig {
  id: MatchEndCondition;
  mode: 'kills' | 'time' | 'flags';
  targetKills: number | null;
  targetFlags: number | null;
  durationSeconds: number | null;
  label: string;
  shortLabel: string;
}

// 4. CTF Ağ Durumu & Olayları
export type CtfFlagStatus = 'at_base' | 'carried' | 'dropped';

export interface CtfFlagNetState {
  team: TeamId;                  // Bu bayrağın sahibi takım ('red' | 'blue')
  status: CtfFlagStatus;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;                     // at_base -> basePos, dropped -> dropPos, carried -> carrierPos (dost taşıyıcı) veya base/ping
  y: number;
  z: number;
  carrierId: string | null;
  carrierName: string | null;
  dropReturnRemainingMs: number; // dropped iken 20_000 -> 0; diğer durumlarda 0
  /**
   * 2 sn'de bir güncellenen düşman taşıyıcı ping konumu (status === 'carried' iken).
   * İstemci minimap ve 3D son-konum pini bu alanı kullanır (anti-wallhack).
   */
  carrierPingX?: number;
  carrierPingY?: number;
  carrierPingZ?: number;
  carrierPingAtMs?: number;      // Son ping sunucu zaman damgası (serverTimeMs ile yaş hesabı)
}

export interface CtfStateNet {
  targetFlags: number;           // 3 veya 5
  redFlag: CtfFlagNetState;
  blueFlag: CtfFlagNetState;
}

export type CtfEventKind = 'pickup' | 'drop' | 'return' | 'capture';

export interface MatchCtfEvent {
  id: string;
  kind: CtfEventKind;
  flagTeam: TeamId;              // Hangi takımın bayrağı etkilendi
  actorId: string | null;        // Oto-iade durumunda null
  actorName: string | null;
  actorTeam: TeamId | null;
  autoReturn?: boolean;          // 20 sn zaman aşımı iadesi ise true
  scoreRed: number;
  scoreBlue: number;
  timestamp: number;
}

export interface CtfConfig {
  pickupRadiusMeters: number;
  maxInteractDeltaY: number;
  dropReturnSeconds: number;
  carrierSpeedMultiplier: number;
  enemyCarrierPingIntervalMs: number;
  enemyCarrierPingVisibleMs: number;
  matchTimeLimitSeconds: number; // CTF fallback: 900; seçili süre MATCH_END_CONFIG[endCondition].durationSeconds
  defaultTargetFlags: number;
}
```

#### Mevcut Arayüzlerdeki Ek Alanlar (`shared/src/types.ts`)
- **`RoomSummary` & `RoomState`:**
  - `matchMode: MatchMode;` eklenir.
- **`PlayerNetState`:**
  - `flagCaptures: number;`
  - `flagReturns: number;`
  - `carryingFlag: TeamId | null;` *(oyuncu hangi takımın bayrağını taşıyor; taşımıyorsa `null`)*
- **`MatchSnapshot`:**
  - `matchMode: MatchMode;`
  - `targetFlags: number | null;` *(CTF'de `3` veya `5`, TDM'de `null`)*
  - `ctf?: CtfStateNet;` *(yalnızca `matchMode === 'capture_the_flag'` iken dolu)*
- **`MatchOvertimeEvent`:**
  - `message: 'SON VURUŞ' | 'ALTIN BAYRAK';`
  - `matchMode?: MatchMode;`
- **`PlayerMatchStat` & `MatchMvpInfo`:**
  - `flagCaptures?: number;`
  - `flagReturns?: number;`
  - `ctfScore?: number;`
- **`MatchEndedEvent`:**
  - `matchMode?: MatchMode;`

### 2.2 Sabitler & Yardımcılar (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v1.8.0' as const;

export const MATCH_MODES: readonly MatchMode[] = [
  'team_deathmatch',
  'capture_the_flag',
] as const;
export const DEFAULT_MATCH_MODE: MatchMode = 'team_deathmatch';

export const MATCH_MODE_LABELS: Readonly<Record<MatchMode, string>> = {
  team_deathmatch: 'Takımlı Ölüm Maçı',
  capture_the_flag: 'Bayrak Taşıma',
} as const;

export const MATCH_MODE_SHORT_LABELS: Readonly<Record<MatchMode, string>> = {
  team_deathmatch: 'TDM',
  capture_the_flag: 'BAYRAK',
} as const;

export const GAME_MODES: readonly GameMode[] = [
  'standard',
  'shotgun_only',
  'sniper_only',
] as const;

export const GAME_MODE_LABELS: Readonly<Record<GameMode, string>> = {
  standard: 'Standart',
  shotgun_only: 'Pompalı Modu',
  sniper_only: 'Sniper Modu',
} as const;

export const GAME_MODE_DESCRIPTIONS: Readonly<Record<GameMode, string>> = {
  standard: 'Tüm silahlar ve ekipmanlar açık',
  shotgun_only: 'Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne',
  sniper_only: 'Sadece Sniper · Barrett M82 + Bıçak + Q İğne',
} as const;

export const CTF_END_CONDITIONS: readonly MatchEndCondition[] = [
  'flags_3',
  'flags_5',
] as const;
export const DEFAULT_CTF_END_CONDITION: MatchEndCondition = 'flags_3';

export const CTF_CONFIG: Readonly<CtfConfig> = {
  pickupRadiusMeters: 2.0,
  maxInteractDeltaY: 1.8,
  dropReturnSeconds: 20.0,
  carrierSpeedMultiplier: 0.9,
  enemyCarrierPingIntervalMs: 2000,
  enemyCarrierPingVisibleMs: 1400,
  matchTimeLimitSeconds: 900,
  defaultTargetFlags: 3,
} as const;

export function getLockedWeaponForGameMode(gameMode: GameMode): WeaponId | null {
  if (gameMode === 'shotgun_only') return 'shotgun';
  if (gameMode === 'sniper_only') return 'sniper';
  return null;
}

export function isRestrictedGameMode(gameMode: GameMode): boolean {
  return gameMode !== 'standard';
}

export function isSlotAllowedInGameMode(
  gameMode: GameMode,
  slot: EquipmentSlot
): boolean {
  if (gameMode === 'standard') return true;
  return slot === 'primary' || slot === 'knife';
}

export function computeCtfMvpScore(stat: {
  flagCaptures: number;
  flagReturns: number;
  kills: number;
  deaths: number;
  damageDealt: number;
}): number {
  return Math.round(
    stat.flagCaptures * 450 +
      stat.flagReturns * 150 +
      stat.kills * 100 +
      stat.damageDealt * 0.25 -
      stat.deaths * 15
  );
}
```

- `MATCH_END_CONDITIONS` dizisine `'flags_3'` ve `'flags_5'` eklenir.
- `MATCH_END_CONFIG`:
  - Mevcut TDM girişlerine `targetFlags: null` eklenir.
  - `flags_3`: `{ id: 'flags_3', mode: 'flags', targetKills: null, targetFlags: 3, durationSeconds: 900, label: '3 Bayrak', shortLabel: '3 Bayrak' }`
  - `flags_5`: `{ id: 'flags_5', mode: 'flags', targetKills: null, targetFlags: 5, durationSeconds: 1200, label: '5 Bayrak', shortLabel: '5 Bayrak' }`

### 2.3 Doğrulama Yardımcıları (`shared/src/validation.ts`)

- `isValidMatchMode(value: unknown): value is MatchMode`
- `getSupportedEndConditionsForMode(matchMode: MatchMode, format: MatchFormat): readonly MatchEndCondition[]`
  - `matchMode === 'capture_the_flag'` → `CTF_END_CONDITIONS`
  - `matchMode === 'team_deathmatch'` → `getSupportedEndConditionsForFormat(format)`
- `getDefaultEndConditionForMode(matchMode: MatchMode, format: MatchFormat): MatchEndCondition`
  - `matchMode === 'capture_the_flag'` → `DEFAULT_CTF_END_CONDITION` (`'flags_3'`)
  - `matchMode === 'team_deathmatch'` → `getDefaultEndConditionForFormat(format)`
- `isModeSupportedEndCondition(matchMode: MatchMode, format: MatchFormat, endCondition: MatchEndCondition): boolean`
- `validateEndConditionForMode(matchMode: MatchMode, format: MatchFormat, endCondition: unknown): ValidationResult<MatchEndCondition>`
- Mevcut `getSupportedEndConditionsForFormat` / `isFormatSupportedEndCondition` TDM uyumluluğu için korunur.

### 2.4 4 Harita `futureObjectives.ctf` Tanımları (`shared/src/map.ts` & `maps/*.ts`)

Tüm 4 haritanın `MAP_REGISTRY[mapId].futureObjectives` alanı dolu olmalıdır (mevcut `desert` korunur, diğer 3 haritaya eklenir):

- `avm_food_court` (`AVM_FUTURE_OBJECTIVES`):
  - `flagRed`: `(0.0, 0.0, -22.75)`, `radiusMeters: 2.0`
  - `flagBlue`: `(0.0, 0.0, 22.75)`, `radiusMeters: 2.0`
  - `escapeNorth`: `(0.0, 0.0, -17.5)`, `widthMeters: 3.6`, `lengthMeters: 3.0`
  - `escapeSouth`: `(0.0, 0.0, 17.5)`, `widthMeters: 3.6`, `lengthMeters: 3.0`
- `abandoned_port` (`PORT_FUTURE_OBJECTIVES`):
  - `flagRed`: `(0.0, 0.0, -54.25)`, `radiusMeters: 2.0`
  - `flagBlue`: `(0.0, 0.0, 54.25)`, `radiusMeters: 2.0`
  - `escapeNorth`: `(0.0, 0.0, -48.5)`, `widthMeters: 3.4`, `lengthMeters: 32.0`
  - `escapeSouth`: `(0.0, 0.0, 48.5)`, `widthMeters: 3.4`, `lengthMeters: 32.0`
- `desert` (`DESERT_FUTURE_OBJECTIVES` — mevcut, doğrulanmış):
  - `flagRed`: `(-37.5, 0.0, -53.0)`, `radiusMeters: 2.0`
  - `flagBlue`: `(37.5, 0.0, 53.0)`, `radiusMeters: 2.0`
  - `escapeNorth`: `(0.0, 0.0, -26.2)`, `widthMeters: 3.9`, `lengthMeters: 33.6`
  - `escapeSouth`: `(0.0, 0.0, 26.2)`, `widthMeters: 3.9`, `lengthMeters: 33.6`
- `snow_base` (`SNOW_BASE_FUTURE_OBJECTIVES`):
  - `flagRed`: `(-37.5, 0.0, -53.0)`, `radiusMeters: 2.0`
  - `flagBlue`: `(37.5, 0.0, 53.0)`, `radiusMeters: 2.0`
  - `escapeNorth`: `(0.0, 0.0, -31.5)`, `widthMeters: 5.0`, `lengthMeters: 28.0`
  - `escapeSouth`: `(0.0, 0.0, 31.5)`, `widthMeters: 5.0`, `lengthMeters: 28.0`

*(Not: `MapFutureObjectives.snd` alanı opsiyonel yapılabilir (`snd?: ...`) veya diğer 3 haritada da uygun placeholder/orta bölge değerleriyle tutulabilir; mevcut `DESERT_FUTURE_OBJECTIVES.snd` bozulmaz.)*

### 2.5 Socket.IO Protokol Güncellemeleri (`shared/src/protocol.ts`)

- `CreateRoomPayload`, `CreateBotMatchPayload`, `UpdateRoomSettingsPayload` içine `matchMode?: MatchMode;` eklenir.
- `ServerToClientEvents` içine yeni olay eklenir:
  ```ts
  /** Bayrak Taşıma (CTF) bayrak alma, düşürme, iade ve teslim olayları */
  'match:ctf_event': (event: MatchCtfEvent) => void;
  ```

---

## 3. Backend Görev Listesi (`shared/` + `backend/`)

1. **`shared/` Sözleşme & Harita Hedefleri:**
   - Bölüm §2'deki tüm tip, sabit, doğrulama, `computeCtfMvpScore`, `getLockedWeaponForGameMode`, `isSlotAllowedInGameMode`, `CTF_CONFIG` ve 4 harita `futureObjectives.ctf` tanımlarını ekle.
   - `APP_VERSION`'ı `'v1.8.0'` yap (`shared/src/constants.ts`).
2. **`backend/src/rooms/RoomManager.ts`:**
   - `InternalRoom` içine `matchMode: MatchMode` ekle (`DEFAULT_MATCH_MODE = 'team_deathmatch'`).
   - `createRoom`, `createBotMatch`, `updateRoomSettings` akışlarında `matchMode` + `endCondition` doğrulamasını `validateEndConditionForMode` ile yap; `matchMode` değişip `endCondition` verilmediğinde otomatik varsayılana (`flags_3` veya format TDM varsayılanı) geçir.
   - `gameMode === 'shotgun_only'` kontrollerini `getLockedWeaponForGameMode(room.gameMode)` ile genelleştir: `sniper_only` odasında tüm insan ve bot oyuncuların `weaponId` değeri `'sniper'` olarak kilitlenir; `updateRoomSettings` ile `gameMode` değiştirildiğinde mevcut oda oyuncularının silahları otomatik güncellenir.
   - `MatchEngine` kurulumunda `matchMode` geçir ve `onCtfEvent` hook'unu `RoomManagerHooks.onMatchCtfEvent` → `server.ts` `'match:ctf_event'` yayınına bağla.
3. **`backend/src/match/MatchEngine.ts`:**
   - `MatchEngineOptions` içine `matchMode?: MatchMode` ve `MatchEngineHooks` içine `onCtfEvent?: (event: MatchCtfEvent) => void` ekle.
   - **Sniper Modu (`sniper_only`) Sunucu Kilidi:**
     - Tüm `this.gameMode === 'shotgun_only'` kontrollerini `getLockedWeaponForGameMode(this.gameMode)` ve `isSlotAllowedInGameMode(this.gameMode, slot)` ile değiştir.
     - `spawnPlayer`, `selectWeapon`, `switchSlot`, `handleShoot`, `handleThrowGrenade` metotlarında `sniper_only` iken yalnızca `'sniper'` + `'knife'` + `'heal_injector'` izin verilir (`pistol` ve `grenade` = 0 ve reddedilir).
   - **CTF Durum Makinesi (`stepCtf`):**
     - `matchMode === 'capture_the_flag'` iken `redFlag` ve `blueFlag` iç durumlarını `this.mapDef.futureObjectives!.ctf` noktalarından başlat.
     - `introRemainingMs > 0` iken CTF etkileşimi çalıştırma.
     - **Taşıyıcı Hız Cezası:** `getMoveSpeedMultiplier(player)` içinde `player.carryingFlag !== null` ise sonucu `× CTF_CONFIG.carrierSpeedMultiplier` (`0.90`) ile çarp.
     - **Bayrak Alma / İade / Teslim:** Her 60 Hz tick'te canlı (`isAlive && !awaitingDeploy`) oyuncuları kontrol et (`<= 2.0 m` yatay+3D mesafe ve `|player.y - flag.y| <= 1.8 m`; aynı tick'te en yakın kazanır):
       - Düşman bayrağını alma: `spawnProtected` düşer, `carryingFlag = flag.team`, `carrierPing` anında ilk pozisyonuyla başlatılır, `onCtfEvent('pickup')`.
       - Kendi düşmüş bayrağını iade: `flagReturns += 1`, `at_base`, `spawnProtected` bozulmaz, `onCtfEvent('return', autoReturn: false)`.
       - Teslim: Rakip bayrağı taşıyan oyuncu kendi üs kaidesine `<= 2.0 m` yaklaştığında ve kendi bayrağı `at_base` ise: `scoreRed/Blue += 1`, `flagCaptures += 1`, her iki bayrak `at_base` olur, `onCtfEvent('capture')`, `status === 'overtime'` veya `score >= targetFlags` ise `finishMatch`.
     - **Düşürme (`dropCarriedFlag`):** `applyKill` ve `removePlayer` içinde oyuncu bayrak taşıyorsa aşağı yönlü `raycastMap` ile zemin `groundY` bul, harita `bounds` içine `0.6 m` marjla kenetle, `dropReturnRemainingMs = 20_000`, `onCtfEvent('drop')`.
     - **20 sn Oto-İade:** `dropped` bayrakta `dropReturnRemainingMs` azalt; `<= 0` olunca `at_base` + `onCtfEvent('return', autoReturn: true)`.
     - **2 sn Düşman Taşıyıcı Ping'i:** `carried` bayrakta her `2000 ms`'de bir `carrierPingX/Y/Z` ve `carrierPingAtMs = nowMs` güncelle.
     - **Skor & Süre / Uzatma:** CTF'de `applyKill` takım skorunu (`scoreRed`/`scoreBlue`) artırmaz ve `overtime`'ı bitirmez! Süre dolduğunda eşitlikte `{ message: 'ALTIN BAYRAK', matchMode: 'capture_the_flag' }` gönderilir; ilk teslim maçı bitirir.
     - **MVP & Maç Sonu:** CTF'de `computeCtfMvpScore` ve 9 kademeli deterministik sıralama uygula; `stats` ve `mvp` içine `flagCaptures`, `flagReturns`, `ctfScore` ekle.
   - **CTF Base-Dışı Rastgele Respawn & Standart Helikopter Başlangıcı:**
     - **Maç başlangıcı:**
       - Helikopterli haritalarda (`abandoned_port`, `desert`, `snow_base`) CTF modunda da oyunun ilk başında herkes **eskisi gibi** standart `HELI_DROP_SLOTS` üzerinde sıralı `0..7` (`introSlotIndex = 0..7`) ile helikopterden dikey iner (`landingSlot` override ve maç başı shuffle yok).
       - Helikoptersiz `avm_food_court` haritasında CTF maç başlangıcında her takımın `ctfSpawnPoints[team]` indeksleri (`0 .. N-1`) Fisher-Yates ile karıştırılarak oyunculara benzersiz dağıtılır ve oyuncunun `lastSpawnId` alanı bu ilk slotla başlatılır.
     - **Ölüm sonrası (`pickSpawnPoint`, CTF) & İntro sonrası geç katılımlar:** Maç içi tüm CTF yeniden doğuşları (respawn, `15_000 ms`) ve intro sonrası geç katılımlar (veya bot ikamesi) yalnızca base dışındaki `ctfSpawnPoints[team]` (64 slot) havuzundan seçer. (1) Herhangi bir canlı oyuncudan (`!awaitingDeploy`) `< 3.0 m` uzaklıktaki noktaları ele, (2) herhangi bir canlı düşmandan `< 12.0 m` (AVM'de `< 8.0 m`) uzaklıktaki noktaları ele, (3) başka uygun aday kalıyorsa oyuncunun bir önceki doğuş noktası `lastSpawnId`'yi ele, (4) kalan uygun adaylar arasından **uniform rastgele** seç ve `lastSpawnId`'yi güncelle. Tüm adaylar elenirse `< 3.0 m` oyuncu çakışması olmayan (tercihen `lastSpawnId` dışındaki) adaylardan düşmana en uzak güvenli alt kümeden (`maxMinEnemyDist - 2.0 m` veya en uzak 2 aday) uniform rastgele fallback seç.
     - **Süre & TDM koruması:** CTF respawn `15_000 ms`, TDM mevcut `5_000 ms`. TDM'de mevcut `mapDef.spawnPoints`, deterministik doğuş seçimi ve `HELI_DROP_SLOTS` hiç değiştirilmez.
   - **CTF Helikopter Başlangıcı (Standart İniş):** Büyük haritalarda (`abandoned_port`, `desert`, `snow_base`) mevcut `12.5 sn` intro, CTF bayrak etkileşim kilidi ve standart `HELI_DROP_SLOTS` dikey inişi hem TDM hem CTF'de aynen korunur; sunucu `evaluateHeliIntroPose` çağrısını 4 parametreli standart haliyle yapar (`landingSlot` override geçirilmez). Helikoptersiz `avm_food_court` introsuz olarak karıştırılmış base-dışı `ctfSpawnPoints[team]` havuzundan doğar.
4. **`backend/src/bot/BotController.ts`:**
   - `BotControllerOptions` içine `matchMode?: MatchMode` ekle; `step()` çağrısında güncel CTF bayrak özeti (`redFlag`, `blueFlag` — düşman taşıyıcı için yalnızca `carrierPingPos`) geçir.
   - §8.1'deki 4 dinamik CTF rolünü (`CARRIER`, `DEFENDER_INTERCEPT`, `ESCORT`, `ATTACKER`) uygula.
   - §8.2'deki `sniper_only` kısıtını (`isSlotAllowedInGameMode`), ADS/duraklama nişan disiplinini ve yakın mesafe bıçak refleksini uygula.
5. **`backend/src/server.ts` & Backend Testleri:**
   - `onMatchCtfEvent` hook'unu `io.to(roomCode).emit('match:ctf_event', event)` olarak yayınla.
   - Mevcut testleri `Pompalı Modu` / `APP_VERSION` / `targetFlags` ile uyumlu tut ve yeni CTF + Sniper Modu test dosyası ekle (bayrak alma, spawn protection düşüşü, kendi bayrağı üste değilken teslim engeli, düşme + anında iade + 20 sn oto-iade, %10 hız cezası, 2 sn ping aralığı, `flags_3` 15 dk / `flags_5` 20 dk tavan + Altın Bayrak uzatması, 4 harita collider/erişim doğrulaması, Sniper Modu slot/silah kilidi, CTF MVP sıralaması, CTF + Sniper bot davranışı).

### 3.1 CTF Base-Dışı Spawn Havuzu Sözleşmesi (`shared/src/map.ts`)

`shared/src/types.ts` içindeki `MapDefinition.ctfSpawnPoints?: Readonly<Record<TeamId, readonly SpawnPoint[]>>` alanı 4 CTF haritasının tamamında takım başına **8** slot (toplam **64 slot**) ile tanımlanır; bu havuz maç içi CTF yeniden doğuşları (respawn, 15 sn), intro sonrası geç katılımlar ve helikoptersiz `avm_food_court` maç başlangıcı için kullanılır (helikopterli haritalarda maç başı inişi standart `HELI_DROP_SLOTS` olarak kalır). Tüm noktalar kesinlikle **base dışında**, base çıkışlarına/paravanlarına yakın, `y = 0`, AABB collider'lardan `>= 0.5 m` (fiilen `>= 1.20 m`) uzak, kendi bayrağına `>= 12.0 m` uzak, `NavGrid` walkable + BFS erişilebilir ve dış mekan haritalarında **%100 açık gökyüzü** altındadır. `makeCtfSpawnPool` haritaya uygun bakış açısı (`yaw`) verir (AVM/Liman: Red `Math.PI`, Blue `0`; Desert/Snow: Red `-2.356`, Blue `0.785`).

| MapId | Kesin Base-Dışı Kuralı | Red CTF Spawn Noktaları `(x, y, z)` (8 Slot) | Blue Dönüşümü | Bayrak Mesafesi / Min Clr |
|---|---|---|---|---:|
| `avm_food_court` | Red: `z >= -18.0 && z <= -10.5`<br>Blue: `z <= 18.0 && z >= 10.5` | `(-16.8,0,-16.8), (-13.6,0,-16.6), (-10.4,0,-16.6), (-10.2,0,-12.0), (10.4,0,-16.6), (13.6,0,-16.6), (16.8,0,-16.8), (10.2,0,-12.0)` | `(x,0,-z)` | `12.082–17.823 m` · clr `1.20 m` |
| `abandoned_port` | Red: `z >= -44.5 && z <= -35.0`<br>Blue: `z <= 44.5 && z >= 35.0` | `(-43.0,0,-43.2), (-28.0,0,-39.5), (-15.0,0,-43.2), (-5.5,0,-39.5), (5.5,0,-39.5), (15.0,0,-43.2), (28.0,0,-39.5), (43.0,0,-43.2)` | `(x,0,-z)` | `15.742–44.397 m` · clr `1.80 m` |
| `desert` | Red: `!(x <= -22.0 && z <= -40.5) && x <= -12.0 && z <= -30.0`<br>Blue: `!(x >= 22.0 && z >= 40.5) && x >= 12.0 && z >= 30.0` | `(-49.5,0,-39.0), (-43.0,0,-39.0), (-35.5,0,-39.0), (-49.5,0,-33.5), (-27.5,0,-37.5), (-20.5,0,-61.0), (-20.5,0,-53.0), (-14.5,0,-49.5)` | `(-x,0,-z)` | `14.142–23.265 m` · clr `1.80 m` |
| `snow_base` | Red: `!(x <= -22.0 && z <= -40.5) && x <= -12.0 && z <= -30.0`<br>Blue: `!(x >= 22.0 && z >= 40.5) && x >= 12.0 && z >= 30.0` | `(-49.5,0,-39.0), (-43.0,0,-39.0), (-35.5,0,-39.0), (-49.5,0,-34.5), (-27.5,0,-37.5), (-20.5,0,-61.0), (-20.5,0,-53.0), (-14.5,0,-49.5)` | `(-x,0,-z)` | `14.142–23.265 m` · clr `1.80 m` |

---

## 4. Frontend Görev Listesi (`frontend/`)

1. **Mod Kataloğu & Socket Bağlantısı:**
   - `frontend/src/data/gameModes.ts`: `capture_the_flag` (`Bayrak Taşıma`) kartını `ACTIVE_GAME_MODES`'a taşı (SVG kapak, `3 Bayrak · 15 dk / 5 Bayrak · 20 dk · Altın Bayrak`, `Standart, Pompalı Modu ve Sniper Modu` metinleriyle); `UPCOMING_GAME_MODES` içinde yalnızca `bomb_defusal` kalsın.
   - `frontend/src/context/SocketContext.tsx`: `createRoom`, `createBotMatch`, `updateRoomSettings` içine `matchMode` ekle; `'match:ctf_event'` dinleyicisini ve callback aboneliğini bağla.
2. **Lobi / Modal / Ana Sayfa UI:**
   - `CreateLobbyModal.tsx` & `CreateBotMatchModal.tsx`:
     - `initialMatchMode?: MatchMode` prop'u ekle.
     - Oyun Modu seçicisinde `Takımlı Ölüm Maçı` ve `Bayrak Taşıma` aktif; `capture_the_flag` seçilince Bitiş Koşulu dinamik olarak `3 Bayrak · 15 dk` / `5 Bayrak · 20 dk` + eşitlikte `Altın Bayrak` açıklamasına geçsin.
     - Maç Varyantı 3'lü `SegmentedControl`: `Standart` / `Pompalı Modu` / `Sniper Modu`.
   - `WaitingLobbyView.tsx`:
     - `selectedPlayableModeId` yerel state'ini kaldırıp doğrudan `room.matchMode` + `updateRoomSettings({ matchMode })` bağla.
     - Maç Varyantını 3'lü ızgara yap (`Standart`, `Pompalı Modu`, `Sniper Modu`).
     - Bitiş seçimini `room.matchMode`'a göre dinamik göster (`3 Bayrak` / `5 Bayrak` veya TDM koşulları).
     - Üst rozetlerde `BAYRAK`, `Pompalı Modu`, `Sniper Modu` rozetlerini göster; oyuncu kartı silah önizlemesinde `getLockedWeaponForGameMode(room.gameMode)` kullan.
   - `HomePage.tsx`:
     - Oyun Modları sekmesinde hem `Takımlı Ölüm Maçı` hem `Bayrak Taşıma` kartlarını (özel `home-mode-cover--ctf` SVG kapak + `Lobi Oluştur` / `Bot Maçı Başlat` CTA butonları `initialMatchMode` geçirerek) render et.
     - Açık odalar listesinde `BAYRAK`, `Pompalı Modu` ve `Sniper Modu` rozetlerini göster.
   - `WeaponCardGrid.tsx` & `DeathOverlay.tsx`:
     - `getLockedWeaponForGameMode(gameMode)` ile hem `shotgun_only` (`Pompalı Modu`) hem `sniper_only` (`Sniper Modu`) kilit kartlarını, üst uyarı şeridini ve yeniden doğuş bilgi metnini güncelle (`Yıkıcı Mod` metni tamamen kalkar).
3. **3D Sahne & İstemci Tahmini:**
   - **`frontend/src/game/CtfFlagVisuals.ts` (Yeni):**
     - `flagRed` / `flagBlue` sabit sekizgen kaideleri, `2.0 m` etkileşim halkaları, dikey beacon sütunları, dalgalanan 3D bayrak direkleri (`CanvasTexture` şevron/yıldız bayrak kumaşı), `dropped` durumu için 20° yatık direk + acil ışık sütunu + 20 sn azalan halka.
   - **`frontend/src/game/CharacterRig.ts`:**
     - `upperRoot` altına `flagSocket` (`pos: (0, 0.42, +0.20)`, `rotX: -0.24`) + sırt bayrağı mesh'i (direk `1.55 m`, dalgalanan `0.74 × 0.46 m` kumaş, `setCarriedFlag(team: TeamId | null)`).
     - Hem `stylized` hem `classic` modda ve canlı stil geçişinde bozulmadan çalışır.
   - **`frontend/src/game/PredictionController.ts`:**
     - Yerel oyuncu bayrak taşıyorsa (`carryingFlag !== null`) hız çarpanına `× CTF_CONFIG.carrierSpeedMultiplier` (`0.90`) uygula (sıfır reconciliation sapması).
     - `isSlotAllowedInGameMode(gameMode, slot)` ile `sniper_only` ve `shotgun_only` istemci tarafı slot kilidini senkron tut.
   - **`frontend/src/game/GameEngine.ts`:**
     - `matchMode === 'capture_the_flag'` iken `CtfFlagVisuals` örneğini sahneye kur, snapshot'taki `ctf` verisiyle bayrak konum/durumlarını ve uzak oyuncuların `rig.setCarriedFlag(...)` durumunu güncelle.
     - **Helikopter İntrosu (Standart 4 Parametre — Override Kaldırılır):** CTF'ye özel `getHeliIntroLandingSlot` yardımcısı ve `evaluateHeliIntroPose` çağrılarındaki 5. parametre (`landingSlot`) kaldırılır; `GameEngine.ts` içindeki tüm `evaluateHeliIntroPose(team, slotIndex, elapsedSec, mapId)` çağrıları (snapshot fazı, yerel intro kamerası, uzak oyuncu rig pozu ve helikopter gövdesi) 4 parametreli standart haline döner. Böylece helikopterli haritalarda CTF maç başı inişi TDM ile birebir aynı standart `HELI_DROP_SLOTS` noktasında kalır.
     - 3D ekran-içi işaretçi projeksiyonunu (`CtfWorldMarkers` DOM ref güncellemesi, nişangâh `< 64 px` solma, ekran dışı kenar oku, düşman taşıyıcı için yalnızca 2 sn `carrierPing` konumu) uygula.
     - `MinimapFrameState` içine `ctf` durumunu aktar.
4. **HUD, Minimap, Skor Tablosu, Maç Sonu & Ses:**
   - **`MatchHud.tsx`:** CTF üst skor kapsülü (bayrak skoru + seçili `flags_3` 15 dk / `flags_5` 20 dk saati / `ALTIN BAYRAK` + Kırmızı/Mavi bayrak durum hapları), taşıyıcı banner'ı (`BAYRAĞI TAŞIYORSUN — KENDİ ÜSSÜNE GÖTÜR` / `KENDİ BAYRAĞINI ÖNCE İADE ET`), CTF olay anonsu şeridi, `isRestrictedGameMode` için 2 slotlu sağ alt şerit (`[1]` + `[3]`).
   - **`MinimapRenderer.ts`:** Üs kaide halkaları, `at_base` / `dropped` (20 sn yaylı) bayrak ikonları, radar kenarı kenetleme, dost taşıyıcı canlı bayrak rozeti ve 2 sn periyotlu genişleyen düşman taşıyıcı nabız halkası.
   - **`ScoreboardOverlay.tsx`:** CTF'de `Bayrak` + `İade` sütunları (7 sütun), taşıyıcı bayrak rozeti, `ctfScore` sıralaması ve güncel varyant rozetleri.
   - **`MatchEndOverlay.tsx`:** `ALTIN BAYRAK İLE ZAFER` rozeti, CTF MVP kartı (`Bayrak`, `İade`, `Öldürme`, `K/D`, `Hasar`) ve 9 sütunlu takım tabloları.
   - **`AudioEngine.ts`:** `playCtfPickup`, `playCtfDrop`, `playCtfReturn`, `playCtfCapture`, `playCtfCarrierPing`, `playCtfOvertime` prosedürel Web Audio cue'ları.
   - **`RoomPage.tsx` & `global.css`:** `'match:ctf_event'` olaylarını anons + ses motoruna bağla; CTF HUD, rozet (`.badge-mode-ctf`, `.badge-variant-shotgun`, `.badge-variant-sniper`), 3D işaretçi ve 3'lü varyant ızgarası stillerini ekle.
   - **Ölüm/yeniden doğuş UI:** CTF `respawnRemainingMs` değerini 15 saniyeden geri say; TDM'nin mevcut 5 saniye metni ve zamanlaması değişmesin.

---

## 5. QA / Reviewer Kabul Kriterleri (v1.8.0)

1. **Ortogonal Mod × Varyant Matrisi:**
   - `Takımlı Ölüm Maçı` ve `Bayrak Taşıma` modlarının her biri `Standart`, `Pompalı Modu` ve `Sniper Modu` ile ayrı ayrı oda/bot maçı olarak kurulup başlatılabilmeli.
   - Tüm arayüzde eski `Yıkıcı Mod` etiketi yerine **`Pompalı Modu`** görünmeli.
2. **Sniper Modu Doğrulaması:**
   - Oyuncular ve botlar yalnızca `Barrett M82`, `Taktik Bıçak` ve `Q Can İğnesi` kullanabilmeli; Tabanca (`2`) ve El Bombası (`4`) hem istemcide hem sunucuda tamamen kilitli olmalı.
3. **4 Haritada CTF Geometri & Erişim:**
   - `avm_food_court`, `abandoned_port`, `desert` ve `snow_base` haritalarının tamamında `flagRed` ve `flagBlue` collider'larla 0 kesişmeli, mevcut TDM spawn noktalarıyla `>= 3.25 m` boşluklu ve düşmanlar tarafından fiziksel olarak ulaşılabilir olmalı. CTF spawn noktaları ayrıca §4'teki `>= 12.0 m` kuralını karşılamalı.
   - 2. kat köprüden (`Y >= 2.75 m`) zemin bayrağı (`Y = 0`) alınamamalı (`|Δy| <= 1.8 m`).
4. **CTF Base-Dışı Rastgele Respawn & Standart Helikopter İnişi:**
   - 4 haritadaki toplam **64 CTF slotunun** (takım başına 8; Spec §2.4.1 & Handoff §3.1) tamamı kendi haritasının matematiksel **Base-Dışı Kuralı**nı sağlamalı (AVM `|z| ∈ [10.5, 18.0]`, Liman `|z| ∈ [35.0, 44.5]`, Desert/Snow `spawnZones` kutusu dışı `>= 0.5 m` ve kendi yarısında), tüm AABB collider'lara `>= 0.5 m` boşluklu olmalı, `NavGrid.isWorldWalkable(x,z,0)` + bayraklara rota erişiminden geçmeli, dış mekan haritalarında üzerinde çatı/tavan olmamalı ve kendi bayrağından `>= 12.0 m` uzakta olmalıdır.
   - Helikopterli haritalarda (`abandoned_port`, `desert`, `snow_base`) CTF maç başlangıcında herkes **eskisi gibi** standart `HELI_DROP_SLOTS` noktasında sıralı `0..7` slotla helikopterden dikey inmeli (`landingSlot` override ve maç başı shuffle olmamalı); helikoptersiz `avm_food_court` CTF maç başlangıcında ise `ctfSpawnPoints[team]` slotları karıştırılarak (shuffle) benzersiz dağıtılmalıdır.
   - Maç içi CTF ölüm sonrası yeniden doğuşlarda (`pickSpawnPoint`) ve intro sonrası geç katılımlarda yalnızca base-dışı `ctfSpawnPoints[team]` havuzundan canlı oyunculardan `< 3.0 m`, canlı düşmanlardan `< 12.0 m` (AVM `< 8.0 m`) ve mümkünse `lastSpawnId` elenerek kalan uygun adaylar arasından **uniform rastgele** seçilmelidir (deterministik argmax / sabit döngü olmamalı).
   - CTF ölüm sonrası süre `15_000 ms` olmalı; TDM `5_000 ms` süresi, `spawnPoints`, deterministik doğuş ve `HELI_DROP_SLOTS` hiç değişmemeli.
   - Büyük haritalardaki `12.5 sn` CTF intro boyunca bayrak etkileşim kilidi sürmeli; hem sunucuda hem `frontend/src/game/GameEngine.ts` içinde CTF'ye özel `getHeliIntroLandingSlot` ve 5. parametre `landingSlot` kaldırılmış olmalı, `evaluateHeliIntroPose` 4 parametreli standart haliyle çalışıp standart `HELI_DROP_SLOTS` noktasına snap/teleport olmadan inmelidir.
5. **CTF Oynanış Döngüsü:**
   - Düşman bayrağı `2.0 m` yarıçapta alınmalı; spawn korumalı oyuncu alırsa koruması anında düşmeli; helikopter inişi sırasında bayrak etkileşimi kilitli kalmalı.
   - Taşıyıcı hızı `0.90×` (istemci tahmin + sunucu birebir eşit, rubber-banding yok).
   - Kendi bayrağı üste değilken teslim gerçekleşmemeli ve `KENDİ BAYRAĞINI ÖNCE İADE ET` uyarısı görünmeli; kendi bayrağı üste döndüğünde teslim tamamlanıp her iki bayrak üsse sıfırlanmalı.
   - Ölüm veya odadan çıkışta bayrak güvenli zemine düşmeli; dost temasıyla anında iade (`flagReturns + 1`), 20 sn hareketsizlikte otomatik iade çalışmalı.
   - `flags_3` için 15 dk, `flags_5` için 20 dk tavan süre dolunca önde olan kazanmalı; eşitlikte `ALTIN BAYRAK` uzatması başlamalı ve ilk bayrak teslimi maçı bitirmeli (öldürme bitirmemeli).
6. **Görsel, Minimap, Ses & Bot AI:**
   - 3D bayrak kaidesi, dalgalanan bayrak, taşıyıcı sırtında rakip renkli 3D bayrak (hem `stylized` hem `classic` modda) ve düşen bayrak ışık sütunu doğru görünmeli.
   - Düşman taşıyıcı minimapta 2 sn aralıkla ping halkasıyla açığa çıkmalı (sürekli wallhack izleme yok); dost taşıyıcı sürekli görünmeli.
   - Skor tablosu ve Maç Sonu özetinde `Bayrak` / `İade` sütunları ve `computeCtfMvpScore` ağırlıklı MVP doğru hesaplanmalı.
   - Botlar CTF'de taşıyıcı/eskort/savunma/hücum rollerini üstlenmeli ve `Sniper Modu`nda yalnızca `Barrett M82` + `Bıçak` + `Q` kullanmalı.
7. **Regresyon:** Tüm mevcut `shared`, `backend` ve `frontend` testleri + TypeScript build'i sıfır hatayla geçmeli; TDM maçları hiç bozulmamalı.
