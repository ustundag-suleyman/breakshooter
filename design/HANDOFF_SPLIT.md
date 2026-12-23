# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.4`)

Bu belge `docs/V0_4_SPEC.md`, `design/DESIGN_SYSTEM.md` ve `design/SCREENS_AND_FLOWS.md` spesifikasyonlarının **`shared/`**, **`backend/`** ve **`frontend/`** katmanlarına net bölünmesini, `v0.4` ortak veri/protokol sözleşmelerini, animasyon/ses gereksinimlerini ve doğrulama ölçütlerini tanımlar.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.4`)

| Paket | Sorumlu | `v0.4` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.4'`, `package.json` `0.4.0`; `FirearmId = WeaponId | 'pistol'`, `FirearmConfig`, `PISTOL_CONFIG` (`Tisaş M1911`, `7/14`, `24` hasar, `4.5/sn`, `semiAuto: true`, `1.35 sn` reload, `1.08×` hız, `adsZoomFactor: 1.15`); `WEAPONS` içine `adsZoomFactor` (`shotgun: 1.10`, `rifle: 1.25`, `smg: 1.20`); ortak yardımcılar `getFirearmConfig(id)` ve `getFirearmAdsZoomFactor(weaponId, activeSlot)`; `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'`, `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'`, `EQUIPMENT_SLOTS`, `COMBAT_SOURCES` (`pistol` eklentisi); `GRENADE_CONFIG.refillOnRespawn = false`, `GRENADE_CONFIG.poligonRegenSeconds = 0`; `PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80`, `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0`; `PlayerMoveInput.ads?: boolean`, `PlayerInputPacket.ads?: boolean`, `sanitizePlayerInput` (`ads: Boolean(input.ads)`); deterministik `stepPlayerPhysics` ADS `× 0.80` hız & sprint kilidi; `PlayerNetState` yeni alanları (`pistolAmmo`, `pistolReserveAmmo`, `isAds`); `MatchShotEvent.weaponId: FirearmId`. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.4.0`; `MatchEngine.ts`: maç başında `grenades = 1`, `spawnPlayer`'da bomba **yenilenmez**, ana silah + `pistolAmmo = 7` / `pistolReserveAmmo = 14` yenilenir; `grenades === 0` iken `player:switch_slot({ slot: 'grenade' })` ve `player:throw_grenade` reddi; `activeSlot === 'pistol'` ateş (`PISTOL_CONFIG`, `match:shot.weaponId = 'pistol'`, `match:hit_confirm.source = 'pistol'`, kill feed & death info `weaponId = 'pistol'`) ve `player:reload` (`7/14`) desteği; `primary`/`pistol` arası ortak `nextShotAllowedAtMs` makro koruması; `ads` sunucu otoritesi (yalnızca `(activeSlot === 'primary' || activeSlot === 'pistol') && !player.isReloading` iken geçerli, aksi halde `ads = false`); `3000 ms` (`3.0 sn`) doğuş koruması; korunan canlı güvenlik (`TRUST_PROXY=1`, `CLIENT_IP_HEADER`, sıkı `CORS_ORIGIN`, IP rate limiter); kapsamlı `v0.4` Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.4.0`, `[v0.4]` rozeti; **keskin `0px` pixel-art skor tabelası** (`.hud-score-capsule`, `SON VURUŞ`, `.hud-poligon-capsule`), **pixel-art `Tab` skor tablosu** (`ScoreboardOverlay`) ve **pixel-art Maç Sonu MVP + 8 sütunlu genel tablo** (`MatchEndOverlay`); **Tisaş M1911** 1P/3P 11 kutulu 3D model, yarı otomatik sol tık (basılı tutunca tarama yok), `1.35 sn` 1P reload animasyonu + `playReload('pistol')` + `.45` `playShot('pistol')`, `64×24` HUD SVG (`WeaponPixelSprite.tsx`), 4 slotlu masaüstü/telefon HUD şeridi & tablet 4'lü `.touch-slot-strip` (`↻ R` ve `⊕ Nişan` tabanca destekli); Poligon `4 sn` bomba yenilenme çubuğunun tamamen kaldırılması + `0` bomba sönük görünüm & Scroll atlama; silah bazlı ADS (`68.18° / 65.22° / 62.50° / 60.00°`, `~95 ms`), `pistol` kompakt artı nişangah, `PlayerInputPacket.ads` gönderimi & `LocalPredictionController` mutabakatı; `3.0 sn` doğuş koruması çubuğu + 3P kalkan; TurboDuty akıcı fare (`unadjustedMovement` + spike koruması), yaylı mouse sway, strafe roll, figure-8 bob, `landingDip`, `180 ms` draw + `prefers-reduced-motion`; **1P (`0.75 sn`)** + **3P (`2.20 sn`)** ölüm yere düşme animasyonu & `playDeathFall()`; `HowToPlayCard`, `DeployOverlay` ve `DeathOverlay` metin güncellemeleri. |

---

## 2. `v0.4` Özellik Bazlı Net İş Ayrımı Tablosu (10 Madde)

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **El Bombası Maç Başına 1 Hak (Yenilenme Yok)** | `GRENADE_CONFIG.maxCarry = 1`, `refillOnRespawn = false`, `poligonRegenSeconds = 0`. `MatchEngine` maç başında `1` verir, `spawnPlayer`'da yenilemez; `grenades === 0` iken `switch_slot('grenade')` ve `throw_grenade` reddeder. | Poligon `4 sn` geri sayım ve `.hud-slot-regen-bar` tamamen kalkar; harcanınca `×0` sönük, Scroll otomatik atlar; `DeathOverlay`, `DeployOverlay`, `HowToPlayCard` metinleri güncellenir. |
| **2** | **Yeni Tabanca (`Tisaş M1911`, `7/14`, Slot #2)** | `FirearmId`, `PISTOL_CONFIG`, `EquipmentSlot`/`CombatSourceId`/`EQUIPMENT_SLOTS`, `PlayerNetState.pistolAmmo/pistolReserveAmmo`, `MatchShotEvent.weaponId: FirearmId`; `MatchEngine` tabanca atış/reload/respawn (`7/14` yenileme) + `nextShotAllowedAtMs` makro koruması. | 1P/3P 11 kutulu model (`WeaponModels.ts`, `CharacterRig.ts`), yarı otomatik sol tık, `1.35 sn` 1P reload + `.45` ses, `64×24` SVG, 4 slotlu HUD şeridi (`1/2/3/4`, Poligon `1-3/4/5/6`) + tablet 4'lü `.touch-slot-strip`. |
| **3–5** | **Silah Bazlı ADS (`1.10x / 1.15x / 1.20x / 1.25x`)** | `WEAPONS` ve `PISTOL_CONFIG` içinde `adsZoomFactor`; ortak `getFirearmAdsZoomFactor(weaponId, activeSlot)` yardımcısı (`ADS_ZOOM_FACTOR = 1.25` uyumluluk sabiti). | `75° / activeZoom` FOV (`68.18° / 65.22° / 62.50° / 60.00°`), `1 / activeZoom` fare hassasiyeti, silah bazlı 1P ADS hizalama ofsetleri ve nişangah daralması (`pistol` kompakt artı), `~95 ms` (`ADS_LERP_RATE = 30`). |
| **6** | **ADS'te %20 Hareket Hızı Düşüşü** | `PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80`; `PlayerMoveInput.ads`, `PlayerInputPacket.ads`, `sanitizePlayerInput`, `PlayerNetState.isAds`; `stepPlayerPhysics` sprint kapatma + `× 0.80` yatay hız (stamina dolumu sürer); sunucu `ads` yetki doğrulaması. | `LocalPredictionController` ve `GameEngine` `ads` bayrağını `PlayerInputPacket` içinde gönderir ve mutabakatta birebir uygular (sıfır rubber-banding); tablet `⊕ Nişan` tuşu hem `primary` hem `pistol` için çalışır. |
| **7** | **3 Saniye Yeniden Doğuş Koruması** | `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0` (`3000 ms`); `MatchEngine.spawnPlayer` korumayı `3000 ms` verir; ilk saldırı/bomba eyleminde biter. | Sol üst `.hud-spawn-shield` (`3.0s`), 3P kalkan süresi ve `DeployOverlay`/`DeathOverlay` metinleri `PLAYER_PHYSICS.spawnProtectionSeconds` (`3 sn`) kullanır. |
| **8** | **TurboDuty Benzeri Akıcı Fare & 1P Silah Kontrolü** | — (İstemci kamera ve 1P viewmodel katmanı). | `requestPointerLock({ unadjustedMovement: true })` + yedek fallback, ilk `2` olay & `>320` spike koruması, yaylı mouse sway (`±0.030 m`, ADS `%70` sönüm), strafe roll (`±0.036 rad`), figure-8 bob, `landingDip`, `180 ms` draw, `prefers-reduced-motion`. |
| **9** | **Ölümde Yere Düşme Animasyonu (1P & 3P)** | Mevcut `isAlive: true -> false` ve `match:damage_taken.isFatal` yeterlidir (ek ağ olayı yok; `5 sn` respawn geri sayımı sunucuda aynı akar). | **1P (`0.75 sn`)**: silah düşüşü (`0–0.22 sn`), kamera `0.22 m` iniş + `±62°` roll + `0.58 sn` zemin oturması + `0.42 sn` `playDeathFall()` + `.death-fall-vignette` (`0→0.55`); `0.75 sn` sonunda `DeathOverlay` açılır (`reduced-motion`: `0.35 sn`, `±15°`). **3P (`2.20 sn`)**: `0–0.45 sn` `±88°` / `y=0.16 m` devrilme, `0.45–1.85 sn` yerde kalma, `1.85–2.20 sn` kaybolma, isim/silah anında gizli. |
| **10** | **Pixel-Art Skor Tabelası & Skor Tabloları** | — (Sunucu skor/snapshot/MVP veri yapısı korunur). | `.hud-score-capsule` + `SON VURUŞ` + `.hud-poligon-capsule`, `ScoreboardOverlay` (`Tab`) ve `MatchEndOverlay` (altın piksel MVP + 8 sütunlu tablo) keskin `0px` piksel çerçeve (`#120E0E`), `2px` bevel, sert piksel gölge, kare rozetler ve `--font-pixel` rakamlarıyla yenilenir. |

---

## 3. Ortak `shared/` Veri ve Protokol Sözleşmesi (`v0.4`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.4' as const;
export const ADS_ZOOM_FACTOR = 1.25; // Geriye dönük uyumluluk sabiti

export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'primary',
  'pistol',
  'knife',
  'grenade',
] as const;

export const COMBAT_SOURCE_IDS: readonly CombatSourceId[] = [
  'shotgun',
  'rifle',
  'smg',
  'pistol',
  'knife',
  'grenade',
] as const;

// WEAPONS içindeki v0.4 adsZoomFactor ekleri:
// WEAPONS.shotgun.adsZoomFactor = 1.10  (68.18°)
// WEAPONS.rifle.adsZoomFactor   = 1.25  (60.00°)
// WEAPONS.smg.adsZoomFactor     = 1.20  (62.50°)

export const PISTOL_CONFIG: Readonly<PistolConfig> = {
  id: 'pistol',
  typeLabel: 'Tabanca',
  name: 'Tisaş M1911',
  shortName: 'M1911',
  damagePerPellet: 24,
  pellets: 1,
  fireRatePerSec: 4.5,       // ~222 ms yarı otomatik
  semiAuto: true,
  magazineSize: 7,
  reserveAmmo: 14,           // Toplam 21; yeniden doğuşta 7/14 yenilenir
  reloadSeconds: 1.35,
  moveSpeedMultiplier: 1.08,
  adsZoomFactor: 1.15,       // 65.22°
  baseSpreadRad: 0.008,
  airSpreadMultiplier: 2.6,
  falloffStartMeters: 18,
  falloffEndMeters: 42,
  minDamageRatio: 0.72,
  maxRangeMeters: 65,
} as const;

export const GRENADE_CONFIG = {
  // ... mevcut fizik/hasar sabitleri korunur
  maxCarry: 1,
  refillOnRespawn: false,    // v0.4: Maç başına 1 hak, doğuşta yenilenmez
  poligonRegenSeconds: 0,    // v0.4: Poligon otomatik yenilenme yok
} as const;

export const PLAYER_PHYSICS = {
  // ... önceki sabitler korunur
  adsMoveSpeedMultiplier: 0.80,  // v0.4: Yakınlaştırmada -%20 hareket hızı
  spawnProtectionSeconds: 3.0,   // v0.4: 3.0 sn (3000 ms) doğuş koruması
} as const;

export function getFirearmConfig(id: FirearmId): FirearmConfig {
  return id === 'pistol' ? PISTOL_CONFIG : WEAPONS[id];
}

export function getFirearmAdsZoomFactor(
  weaponId: WeaponId,
  activeSlot: EquipmentSlot
): number {
  if (activeSlot === 'pistol') return PISTOL_CONFIG.adsZoomFactor;
  if (activeSlot === 'primary') return WEAPONS[weaponId].adsZoomFactor;
  return 1.0;
}
```

### 3.2 Yeni ve Genişletilmiş Tipler (`shared/src/types.ts`)

```ts
export type WeaponId = 'shotgun' | 'rifle' | 'smg';
export type FirearmId = WeaponId | 'pistol';
export type EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade';
export type CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade';

export interface FirearmConfig {
  id: FirearmId;
  typeLabel: string;
  name: string;
  shortName: string;
  damagePerPellet: number;
  pellets: number;
  fireRatePerSec: number;
  semiAuto?: boolean;
  magazineSize: number;
  reserveAmmo: number;
  reloadSeconds: number;
  moveSpeedMultiplier: number;
  adsZoomFactor: number;
  baseSpreadRad: number;
  airSpreadMultiplier: number;
  falloffStartMeters: number;
  falloffEndMeters: number;
  minDamageRatio: number;
  maxRangeMeters: number;
}

export interface WeaponConfig extends FirearmConfig {
  id: WeaponId;
}

export interface PistolConfig extends FirearmConfig {
  id: 'pistol';
  semiAuto: true;
}

// GrenadeConfig ek alanı:
// refillOnRespawn: boolean;

// PlayerMoveInput & PlayerInputPacket ek alanı:
// ads?: boolean;

// PlayerNetState yeni alanları:
// pistolAmmo: number;        // 0..7
// pistolReserveAmmo: number; // 0..14
// isAds: boolean;

export interface MatchShotEvent {
  shooterId: string;
  weaponId: FirearmId;        // v0.4: 'pistol' destekler
  origin: Vec3;
  hits: ShotHitInfo[];
}
```

### 3.3 Deterministik Fizik ve Ağ Protokolü Farkları (`shared/src/physics.ts`, `shared/src/protocol.ts`)

- **Ortak Fizik (`stepPlayerPhysics`)**:
  - `const effectiveAds = Boolean(input.ads);`
  - `canSprint = !isCrouching && !effectiveAds && input.sprint && hasMoveInput && !sprintExhausted && stamina > 0;`
  - Yatay hız çarpanı: `effectiveAds` ise `baseSpeed * speedMult * PLAYER_PHYSICS.adsMoveSpeedMultiplier` (`× 0.80`) — yürüyüş ve eğilmede de uygulanır; ADS açıkken stamina harcanmaz ve `staminaRegenPerSec` (`10/sn`) ile dolmaya devam eder.
- **Doğrulama (`shared/src/validation.ts`)**:
  - `sanitizePlayerInput`: `ads: Boolean(input.ads)` eklenir.
  - `isValidEquipmentSlot`: `'primary' | 'pistol' | 'knife' | 'grenade'` kabul eder.
- **Protokol (`shared/src/protocol.ts`)**:
  - Yeni Socket.IO olay adı eklemeye gerek yoktur; mevcut `player:input` (`ads?: boolean`), `player:switch_slot` (`EquipmentSlot`), `player:shoot`, `player:reload`, `match:snapshot` (`pistolAmmo`, `pistolReserveAmmo`, `isAds`), `match:shot` (`FirearmId`), `match:hit_confirm` (`CombatSourceId`), `match:damage_taken` (`CombatSourceId`) ve `match:kill_feed` (`CombatSourceId`) sözleşmeleri `v0.4` genişletmeleriyle uyumlu çalışır.
- **İstemci HUD Telemetrisi (`HudTelemetry`, `GameEngine.ts`)**:
  - Yeni alanlar: `pistolAmmo: number`, `pistolMaxAmmo: number`, `pistolReserveAmmo: number`, `activeAdsZoomFactor: number`, `deathFallActive: boolean`, `deathFallProgress: number` (`0..1`).
  - Kaldırılan/sıfırlanan kullanım: Poligon bomba geri sayım göstergesi (`grenadeRegenRemainingSec` / `.hud-slot-regen-bar`) artık render edilmez.

---

## 4. `v0.4` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- `APP_VERSION === 'v0.4'` ve tüm paketler `0.4.0`.
- **El Bombası 1 Hak**: Maç başında `1` adet, atılınca `0`, ölüp yeniden doğunca `0` kalır (`refillOnRespawn === false`), yeni maçta `1` ile başlar, `0` iken `switch_slot('grenade')` ve `throw_grenade` reddedilir, `poligonRegenSeconds === 0`.
- **Tisaş M1911 (`pistol`)**: `7/14` cephane, `24` hasar, `4.5/sn` ateş hızı, `1.35 sn` kısmi/tam reload, slot değişiminde reload iptali, yeniden doğuşta `7/14` yenilenme, `primary <-> pistol` arası `nextShotAllowedAtMs` makro koruması, `match:shot`/`match:hit_confirm`/`match:kill_feed` `weaponId: 'pistol'`.
- **Silah Bazlı ADS & %20 Hız Düşüşü**: `getFirearmAdsZoomFactor` (`shotgun: 1.10`, `pistol: 1.15`, `smg: 1.20`, `rifle: 1.25`), `stepPlayerPhysics` + sunucu `ads: true` ile tam **`× 0.80`** yatay hız ve sprint kilidi (stamina dolmaya devam eder); bıçak/bomba veya reload sırasında sunucu `ads = false` zorlar.
- **3 Saniye Doğuş Koruması**: `PLAYER_PHYSICS.spawnProtectionSeconds === 3.0` (`3000 ms`).
- **Scroll & Yaşam Döngüsü**: `EQUIPMENT_SLOTS` 4'lü döngüsü (`primary -> pistol -> knife -> grenade`, `0` bomba atlama), 1P ölüm düşüş eğrisi, 3P devrilme (`0–0.45–1.85–2.20 sn`) yaşam döngüsü testleri.

### Frontend & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- `0` konsol hatası, `0` sayfa hatası, `0 px` yatay taşma; `npm run typecheck`, `npm test`, `npm run build` yeşil.
- **Pixel-Art Skor Yüzeyleri**: `.hud-score-capsule`, `.hud-poligon-capsule`, `.scoreboard-card` (`Tab`) ve `.modal-card.match-end` (`MatchEndOverlay`) keskin `border-radius: 0`, `2px #120E0E` çerçeve, kare piksel takım rozeti, `--font-pixel` skor/saat ve sert piksel gölge ile doğrulanır; `MatchEndOverlay` altın piksel MVP kartı ve 8 sütunlu tablo `1280×800`, `1024×768` ve `390×844`'te sıfır yatay taşmayla görünür.
- **Tisaş M1911 & 4 Slot**: Scroll (`primary ↔ pistol ↔ knife ↔ grenade`, bomba `0` atlanır), klavye (`1/2/3/4`, Poligon `1-3/4/5/6`), yarı otomatik sol tık, `7/14` sayaç, `1.35 sn` 1P reload animasyonu + `.45` ses, `64×24` SVG ve tablet 4'lü `.touch-slot-strip` (`0 px` çakışma).
- **Silah Bazlı ADS & Hissiyat**: Hedef FOV değerleri (`68.18° / 65.22° / 62.50° / 60.00°`), `pistol` kompakt artı nişangah, `-%20` ADS hızı, `unadjustedMovement` + 1P sway/strafe roll/figure-8 bob/`180 ms` draw ve `prefers-reduced-motion`.
- **Ölüm Düşüşü & 3 sn Koruma**: 1P `0.75 sn` yere düşme + koyu kırmızı vinyet + `0.42 sn` ses → ardından `DeathOverlay`; 3P karakter `±88°` devrilme ve yerde kalma; doğuş sonrası sol üst `3.0s` kalkan çubuğu; `HowToPlayCard`/`DeployOverlay`/`DeathOverlay` metinleri `v0.4` ile birebir uyumlu.
