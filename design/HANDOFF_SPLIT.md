# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.7`)

Bu belge `docs/V0_7_SPEC.md`, `design/DESIGN_SYSTEM.md` ve `design/SCREENS_AND_FLOWS.md` spesifikasyonlarının **`shared/`**, **`backend/`** ve **`frontend/`** katmanlarına net bölünmesini, `v0.7` ortak veri/protokol sözleşmelerini, animasyon/ses gereksinimlerini ve kabul ölçütlerini tanımlar. `v0.7`'de tam ekip akışı (**Tasarımcı + Backend → Frontend → bağımsız QA/Reviewer PASS → Release/DevOps**) zorunludur.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.7`)

| Paket | Sorumlu | `v0.7` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.7'`, `package.json` `0.7.0`; `WEAPONS` ve `PISTOL_CONFIG` güncellemeleri (`rifle`: `zoneDamage {19,14,11}`, `damagePerPellet: 14`, `30/120`; `smg`: `zoneDamage {16,12,11}`, `damagePerPellet: 12`, `32/160`, `11.4/sn`; `pistol`: `zoneDamage {16,12,10}`, `damagePerPellet: 12`, `7/14`, `4.5/sn`; `shotgun`: `8×10` bölgesiz, `magazineSize: 6`, `reserveAmmo: 30`, `falloffStartMeters: 10`, `falloffEndMeters: 23`, `minDamageRatio: 0.35`, `baseSpreadRad: 0.058`); yeni `HealInjectorConfig`, `MatchHealEvent`, `HEAL_INJECTOR_CONFIG` (`id: 'heal_injector'`, `maxCarry: 1`, `refillOnRespawn: true`, `healAmount: 30`, `useDurationMs: 600`, `poligonResetDelayMs: 2000`); `PlayerNetState` yeni alanları (`healCharges`, `isHealing`, `healRemainingMs`); `RATE_LIMITS` (`healMaxPerSecond: 4`, `healBurst: 3`); `protocol.ts` yeni olaylar (`ServerToClientEvents`: `'presence:updated'`, `'match:heal'`; `ClientToServerEvents`: `'player:heal'`, `'net:ping'` ack'te `onlineCount?: number`). |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.7.0`; Breakball uyumlu canlı çevrimiçi sayaç (`server.ts`: `getOnlineCount(excludeSocketId?)`, `broadcastPresence(excludeSocketId?)`, bağlantıda `rooms:update` ardından yayın, `net:ping` ack içinde `onlineCount`, `disconnect`'te `broadcastPresence(socket.id)`, `/health` `connectedClients` korunur); sunucu otoriteli Can Yenileme İğnesi (`MatchEngine.ts`: doğuşta `healCharges = 1`, `handleHeal(playerId, nowMs)` doğrulamaları, `600 ms` action lock + reload/ADS iptali + `step(dt)` bitiminde `+30 HP` max `100` tavan + erken ölümde `isHealing` temizleme + `onHeal` `start`/`complete` olayları; `RoomManager.ts` `handlePlayerHeal` / `onMatchHeal`; `server.ts` `player:heal` -> `match:heal` + immediate snapshot; `rateLimiter.ts` `allowHeal`); güncellenmiş silah dengesi ve korunan güvenlik/oynanış kuralları (`TRUST_PROXY=1`, `CLIENT_IP_HEADER`, sıkı `CORS_ORIGIN`, IP oda şifre limiti, her doğuşta `1` el bombası `21.0 m/s`, `Shift` yavaş yürüme, silah bazlı ADS, `3 sn` doğuş koruması); kapsamlı `v0.7` Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.7.0`, `[v0.7]` rozeti; `SocketContext.tsx` `onlineCount: number | null` + `sendHeal()`; `Icons.tsx` `UsersIcon`; `HomePage.tsx` & `global.css` `.badge-online` / `.badge-online-icon` (0 px telefon taşması); `GameEngine.ts` & `equipment.ts` `C` eğilme toggle (`resolveDesktopCrouchInput`, ölüm/doğuş/menü/blur/touch sıfırlama güvenliği); `WeaponModels.ts` & `AudioEngine.ts` Beretta `1..6` fişek doldurma (`WEAPONS.shotgun.magazineSize = 6`) + yeni 1P `buildHealInjectorMesh()` & `0.60 sn` (`reduced-motion: 0.30 sn`) iğne vurma animasyonu + `playHealInjectStart()` / `playHealComplete()`; `tokens.css` & `global.css` & `equipment.ts` belirginleştirilmiş 4 köşe hasar vinyeti (`48% 48%`, `inset 0 0 68px`, güncel `computeDamageCornerPeak` / `computeDamageCornerDecaySec`); `MatchEndOverlay.tsx` & `global.css` `max-width: 960px` yan yana ayrı Kırmızı/Mavi 7 sütunlu pixel-art takım tabloları (`KAZANAN` etiketi, `"Oyuncu yok"` satırı, Silkscreen sıra); `MatchHud.tsx` sol alt `.hud-vitals-cluster` + `.hud-heal-slot` (`[E]` + `PixelSyringeGlyph` + 4 görsel durum + `.heal-corner-vignette` + `+30 HP` toast); `TabletTouchControls.tsx` `E / İğne` dokunmatik butonu; Poligon can iğnesi testi (`2.0 sn` reset); `HowToPlayCard`, `DeployOverlay`, `DeathOverlay`, `GameView` pointer-lock ipucu ve korunan silah kartı kuralları (kartlarda `/sn` yok, UZI `Yakın-Orta · Çok Seri`, `WaitingLobbyView` kısa metin). |

---

## 2. `v0.7` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Ana Sayfa Canlı Çevrimiçi Oyuncu Sayacı (Breakball Tarzı)** | `protocol.ts`: `'presence:updated': (payload: { onlineCount: number }) => void` ve `net:ping` ack'te `onlineCount?: number`. `server.ts`: `getOnlineCount(excludeSocketId?)`, `broadcastPresence(excludeSocketId?)`, `connection` (`rooms:update` sonrası), `net:ping` ack ve `disconnect` yayınları. | `SocketContext.tsx`: `onlineCount: number | null` (`presence:updated` ve `net:ping` ack güncellemesi, `disconnect`/`connect_error` -> `null`). `Icons.tsx`: `UsersIcon`. `HomePage.tsx` & `global.css`: `.top-header-right` içinde `Bağlı · X ms` yanında `.badge.badge-online.tabular-nums` (`{onlineCount} çevrimiçi`, `title`/`aria-label`), `390×844` 0 px yatay taşma. |
| **2** | **Eğilme Tuşu `C` Aç/Kapa (Toggle) & `Ctrl` Yedeği** | Mevcut sunucu-otoriter `shared/src/physics.ts` `canStandUp` kontrolü ve `crouchSpeed = 3.0 m/s` korunur (alçak engel altında ayağa kalkma engeli otomatik çalışır). | `equipment.ts`: `resolveDesktopCrouchInput(crouchToggled, ctrlHeld) => crouchToggled || ctrlHeld`. `GameEngine.ts`: `KeyC` (`!e.repeat`) toggle, `Ctrl` hold yedeği; ölüm, doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı, `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false`. `HowToPlayCard.tsx` (`C aç/kapa · Ctrl basılı tut`) ve `GameView.tsx` pointer-lock ipucu güncellemesi; tablet `Eğil` toggle korunur. |
| **3** | **Silah Dengesi Güncellemeleri** | `shared/src/constants.ts`: MPT-76 `19/14/11`, `damagePerPellet: 14`, `30/120`; UZI `16/12/11`, `damagePerPellet: 12`, `32/160`; M1911 `16/12/10`, `damagePerPellet: 12`, `7/14`; Beretta `8×10`, `6/30`, `falloffStartMeters: 10`, `falloffEndMeters: 23`, `minDamageRatio: 0.35`, `baseSpreadRad: 0.058`. Birim & maç motoru testleri. | `WeaponCardGrid` & Poligon ESC kartları yeni hasar/şarjör değerlerini gösterir (kartlarda `/sn` HİÇ yok, UZI `Yakın-Orta · Çok Seri`, `WaitingLobbyView` `"Maç içinde yalnızca ölüm ekranında değiştirilebilir"` korunur). `WeaponModels.ts` (`reloadShellCount`) ve `AudioEngine.ts` (`playReload` shotgun) sınırı `4` yerine `WEAPONS.shotgun.magazineSize` (`6`) olur (`1–6` fişek). Poligon bölgesel hasar etiketleri otomatik güncellenir. |
| **4** | **Mermi İsabetinde Köşe Kırmızı Efektinin Belirginleştirilmesi** | — (Tamamen istemci görsel katmanı; mevcut `match:damage_taken` korunur). | `tokens.css`: `--hud-damage-corner: rgba(232, 42, 36, 0.94)`, `--hud-damage-corner-mid: rgba(196, 26, 22, 0.56)`, `--hud-damage-edge-glow: rgba(218, 36, 30, 0.44)`. `global.css`: `.damage-corner-vignette` `48% 48%` (`54%`/`82%`) + `box-shadow: inset 0 0 68px var(--hud-damage-edge-glow)`; `.damage-corner-critical` `36% 36%` & `0.20..0.44`. `equipment.ts`: `computeDamageCornerPeak` (`min 0.58`, `0.52 + (damage/45)*0.48`) ve `computeDamageCornerDecaySec` (`0.68 / 0.56 / 0.46 sn`). Merkez nişangah `%100` şeffaf kalır. |
| **5** | **Maç Sonu Ayrı Yan Yana Takım Tabloları (`MatchEndOverlay`)** | Mevcut `MatchEndedEvent` sözleşmesi (`stats` deterministik sırası + `mvp` + `scoreRed`/`scoreBlue`) değişmeden korunur. | `MatchEndOverlay.tsx` & `global.css`: `.modal-card.match-end` `max-width: 960px` (`width: min(960px, calc(100vw - 24px))`); üstte Kazanan Banner + Altın MVP Kartı korunur; altta `.match-end-teams` ile Sol `KIRMIZI TAKIM` / Sağ `MAVİ TAKIM` ayrı 7 sütunlu (`#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`) keskin pixel-art tablolar (`KAZANAN` etiketi, Silkscreen `.rank-cell`, boş takımda `"Oyuncu yok"`; `>= 768px` yan yana, `< 768px` üst üste, `0 px` taşma). |
| **6** | **Her Doğuşta Tek Seferlik Can Yenileme İğnesi (`E`, `+30 HP`, `600 ms`)** | `shared/`: `HealInjectorConfig`, `MatchHealEvent`, `HEAL_INJECTOR_CONFIG`, `PlayerNetState` (`healCharges`, `isHealing`, `healRemainingMs`), `RATE_LIMITS` (`healMaxPerSecond: 4`, `healBurst: 3`), `player:heal` / `match:heal`. `backend/`: `MatchEngine.handleHeal`, `600 ms` kilit + reload/ADS iptali + `+30 HP` (max `100`), ölümde iptal, doğuşta `1` yenileme, `RoomManager` + `server.ts` + `ClientRateLimiter.allowHeal`. | `SocketContext.tsx`: `sendHeal()`, `match:heal` dinleyici. `GameEngine.ts`: `KeyE` (`!e.repeat`) tetikleme, yerel 0 ms 1P animasyon + Poligon `poligonHealCharges = 1` & `2.0 sn` reset. `WeaponModels.ts`: `buildHealInjectorMesh()` + `0.60 sn` (`reduced-motion: 0.30 sn`) 4 fazlı vurma animasyonu. `AudioEngine.ts`: `playHealInjectStart()` & `playHealComplete()`. `MatchHud.tsx` & `global.css`: `.hud-vitals-cluster` + `.hud-heal-slot` (`[E]` + `PixelSyringeGlyph` + 4 durum + dolum çubuğu) + `.heal-corner-vignette` (`0.42 sn`) + `+30 HP` toast. `TabletTouchControls.tsx`: sağ aksiyon alt satıra `54×54` `İğne` tuşu (0 px çakışma). `HowToPlayCard`, `DeployOverlay`, `DeathOverlay` metin güncellemeleri. |

---

## 3. Ortak `shared/` Veri ve Protokol Sözleşmesi (`v0.7`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.7' as const;

export const HEAL_INJECTOR_CONFIG: Readonly<HealInjectorConfig> = {
  id: 'heal_injector',
  name: 'Can İğnesi',
  shortName: 'İğne',
  maxCarry: 1,
  refillOnRespawn: true,
  healAmount: 30,
  useDurationMs: 600,
  poligonResetDelayMs: 2000,
} as const;

// RATE_LIMITS ekleri:
// healMaxPerSecond: 4,
// healBurst: 3,

// WEAPONS & PISTOL_CONFIG v0.7 güncellemeleri:
// WEAPONS.shotgun: damagePerPellet: 10, pellets: 8, magazineSize: 6, reserveAmmo: 30,
//                  falloffStartMeters: 10, falloffEndMeters: 23, minDamageRatio: 0.35,
//                  baseSpreadRad: 0.058, fireRatePerSec: 1.4, zoneDamage: undefined
// WEAPONS.rifle:   damagePerPellet: 14, pellets: 1, magazineSize: 30, reserveAmmo: 120,
//                  fireRatePerSec: 9.5,  zoneDamage: { head: 19, upper: 14, lower: 11 }
// WEAPONS.smg:     damagePerPellet: 12, pellets: 1, magazineSize: 32, reserveAmmo: 160,
//                  fireRatePerSec: 11.4, zoneDamage: { head: 16, upper: 12, lower: 11 }
// PISTOL_CONFIG:   damagePerPellet: 12, pellets: 1, magazineSize: 7,  reserveAmmo: 14,
//                  fireRatePerSec: 4.5,  zoneDamage: { head: 16, upper: 12, lower: 10 }
// Korunan sabitler:
// GRENADE_CONFIG:  maxCarry: 1, refillOnRespawn: true, poligonRegenSeconds: 0,
//                  throwSpeed: 21.0, throwUpwardBoost: 3.6
// PLAYER_PHYSICS:  walkSpeed: 5.5, slowWalkSpeedMultiplier: 0.7, slowWalkSpeed: 3.85,
//                  crouchSpeed: 3.0, adsMoveSpeedMultiplier: 0.8, spawnProtectionSeconds: 3.0
```

### 3.2 Yeni ve Genişletilmiş Tipler (`shared/src/types.ts` & `shared/src/protocol.ts`)

```ts
// shared/src/types.ts
export interface HealInjectorConfig {
  id: 'heal_injector';
  name: string;
  shortName: string;
  maxCarry: number;
  refillOnRespawn: boolean;
  healAmount: number;
  useDurationMs: number;
  poligonResetDelayMs: number;
}

export interface MatchHealEvent {
  playerId: string;
  team: TeamId;
  phase: 'start' | 'complete';
  healAmount?: number;
  newHp?: number;
}

// PlayerNetState içine eklenen zorunlu alanlar:
// healCharges: number;      // 0 veya 1
// isHealing: boolean;
// healRemainingMs: number;

// shared/src/protocol.ts
// ClientToServerEvents:
// 'net:ping': (payload: { sentAt: number }, ack: (res: { sentAt: number; serverTimeMs: number; onlineCount?: number }) => void) => void;
// 'player:heal': (ack?: AckCallback<{ ok: true }>) => void;
//
// ServerToClientEvents:
// 'presence:updated': (payload: { onlineCount: number }) => void;
// 'match:heal': (event: MatchHealEvent) => void;
```

### 3.3 İstemci Yardımcıları ve HUD Telemetri Sözleşmesi (`frontend/`)

- **`frontend/src/game/equipment.ts`**:
  - `resolveDesktopCrouchInput(crouchToggled: boolean, ctrlHeld: boolean): boolean` → `return crouchToggled || ctrlHeld;`
  - `computeDamageCornerPeak(damage: number): number` → `damage <= 0 ? 0.58 : Math.max(0.58, Math.min(1.0, 0.52 + (damage / 45) * 0.48))`
  - `computeDamageCornerDecaySec(damage: number): number` → `damage >= 50 ? 0.68 : damage >= 24 ? 0.56 : 0.46`
  - Korunan `evaluateWalkCameraBob` (`stance: 'walk' | 'slowWalk' | 'crouch'`, ADS `%75` sönüm, `reducedMotion: 0`).
- **`frontend/src/game/GameEngine.ts` (`HudTelemetry` ekleri)**:
  - `healCharges: number` (`0 | 1`)
  - `isHealing: boolean`
  - `healProgress: number` (`0..1`, enjeksiyon ilerleme çubuğu için)
  - `healCornerOpacity: number` (`0..1`, `0.42 sn` yeşil köşe parıltısı için)
  - `healToastSeq: number` & `healToastAmount: number` (sol alt `+30 HP` bildirimi için)

---

## 4. `v0.7` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- `APP_VERSION === 'v0.7'` ve tüm paketler (`root`, `shared`, `backend`, `frontend`) `0.7.0`.
- **Çevrimiçi Sayaç**: İstemci bağlandıkça/ayrıldıkça `presence:updated` ve `net:ping` ack içindeki `onlineCount` tam doğru (`1 → 2 → 3 → 2 → 1`) artıp azalır; `/health` `connectedClients` korunur.
- **Silah Dengesi**: `MPT-76` (`19/14/11`, `30/120`), `M11 UZI` (`16/12/11`, `32/160`, `11.4/sn`), `Tisaş M1911` (`16/12/10`, `7/14`, `4.5/sn`), `Beretta Superpoze` (`8×10`, `6/30`, `falloff 10..23 m`, `minDamageRatio: 0.35`, `baseSpreadRad: 0.058`) birim ve maç motoru testleriyle doğrulanır.
- **Can Yenileme İğnesi (`MatchEngine.handleHeal`)**:
  - Başlangıçta ve her yeniden doğuşta `healCharges === 1` (kullanılmadan ölünürse de birikmez).
  - `100 HP` iken reddedilir (`INVALID_STATE: 'Canın zaten dolu.'`) ve hak harcanmaz.
  - Hasarlıyken (örn. `50 HP`) kabul edilir: `healCharges` `0` olur, `isHealing = true`, `600 ms` boyunca ateş/bıçak/bomba/reload/slot kilitlenir, aktif reload/ADS iptal edilir, `match:heal` `start` yayınlanır.
  - `600 ms` sonunda canlıysa `+30 HP` (`80 HP`, max `100 HP` tavanlı) uygulanır ve `match:heal` `complete` yayınlanır; aynı yaşamda ikinci kullanım reddedilir (`INVALID_STATE: 'Can iğnesi hakkın kalmadı.'`).
  - `600 ms` dolmadan oyuncu ölürse `isHealing` ve `healRemainingMs` temizlenir, ölü oyuncuya can eklenmez; yeniden doğunca `healCharges === 1` olur.
  - `ClientRateLimiter.allowHeal` çalışır (`healMaxPerSecond: 4`, `healBurst: 3`).

### Frontend, QA/Reviewer & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer (`resolveDesktopCrouchInput`, `computeDamageCornerPeak`, `computeDamageCornerDecaySec`, `evaluateWalkCameraBob` birim testleri dahil).
- **Ana Sayfa Canlı Çevrimiçi Sayaç**: Bağlantı kurulunca `Bağlı · X ms` yanında `N çevrimiçi` rozeti görünür; ikinci sekme açılıp kapanınca canlı artar/azalır; `390×844` üst çubukta `0 px` yatay taşma.
- **`C` Eğilme Toggle**: `C` bir kez basılıp bırakılınca eğili kalır, tekrar basılınca kalkar (`Ctrl` basılı tutma korunur); ölüm, doğuş, `awaitingDeploy`, pointer-lock çıkışı, `blur` ve touch modunda sıfırlanır.
- **Silah Kartları & Beretta 6 Fişek**: Kartlarda `/sn` görünmez, yeni hasar ve şarjör değerleri (`6/30`, `30/120`, `32/160`) eksiksiz görünür, UZI alt başlığı `Yakın-Orta · Çok Seri` ve `WaitingLobbyView` metni `"Maç içinde yalnızca ölüm ekranında değiştirilebilir"` korunur; Beretta `1–6` eksik fişek animasyonu ve sesi senkron çalışır.
- **Hasar Köşe Vinyeti**: Mermi isabetinde 4 köşe kırmızı efekt (`48% 48%` + `inset` kenar derinliği + yeni parlama/sönüm eğrisi) belirgin görünür, merkez nişangah `%100` şeffaf kalır.
- **Maç Sonu Ayrı Takım Tabloları**: `MatchEndOverlay` (`960px`) üstte Kazanan Banner + Altın MVP Kartı, altta Sol Kırmızı / Sağ Mavi 7 sütunlu pixel-art tablolar (`KAZANAN` etiketi, Silkscreen sıra fontu, boş takımda `"Oyuncu yok"`); `1280×800` & `1024×768` yan yana, `390×844` üst üste, `0 px` yatay taşma.
- **Can Yenileme İğnesi**: Sol alt `.hud-vitals-cluster` yanında keskin `0px` `[E]` + `PixelSyringeGlyph` + 4 görsel durum; Poligon'da (`2.0 sn` reset) ve canlı 1v1 maçta `E` ile `0.60 sn` 1P şırınga animasyonu + ses + yeşil köşe parıltısı + `+30 HP` bildirimi çalışır; tablet `E / İğne` tuşu 0 px çakışmasız yerleşir.
- **Bağımsız QA/Reviewer PASS & Yayın**: Tüm canlı tarayıcı (`1280×800`, `1024×768`, `390×844`) kontrolleri (`0` konsol/sayfa hatası, `0 px` yatay taşma) ve bağımsız QA/Reviewer PASS onayı ardından Release/DevOps commit/tag (`v0.7`) ve Render Frankfurt + Vercel canlı yayın sağlık doğrulamasını tamamlar.
