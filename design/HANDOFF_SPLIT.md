# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.6`)

Bu belge `docs/V0_6_SPEC.md`, `design/DESIGN_SYSTEM.md` ve `design/SCREENS_AND_FLOWS.md` spesifikasyonlarının **`shared/`**, **`backend/`** ve **`frontend/`** katmanlarına net bölünmesini, `v0.6` ortak veri/protokol sözleşmelerini, animasyon/ses gereksinimlerini ve doğrulama ölçütlerini tanımlar. QA/Reviewer bağımsız incelemesi, ardından Release/DevOps doğrulaması zorunludur.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.6`)

| Paket | Sorumlu | `v0.6` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.6'`, `package.json` `0.6.0`; `HitZone = 'head' | 'upper' | 'lower'`, `FirearmHitZoneDamage`, `PLAYER_HIT_ZONES` (ayakta `lowerMaxY: 0.80, upperMaxY: 1.42`; eğilirken `lowerMaxY: 0.45, upperMaxY: 0.90`); `WEAPONS` ve `PISTOL_CONFIG` değerleri (`rifle`: `zoneDamage {18,13,10}`, `damagePerPellet: 13`, `9.5/sn`; `smg`: `zoneDamage {15,10,8}`, `damagePerPellet: 10`, `fireRatePerSec: 11.4`; `pistol`: `zoneDamage {18,12,8}`, `damagePerPellet: 12`, `4.5/sn`; `shotgun`: `10 × 8` sabit, `zoneDamage` tanımsız); `GRENADE_CONFIG` (`maxCarry: 1`, `refillOnRespawn: true`, `poligonRegenSeconds: 0`, `throwSpeed: 21.0`, `throwUpwardBoost: 3.6`); ortak yardımcılar `classifyPlayerHitZone(hitY, playerBaseY, isCrouching)` ve `calculateWeaponDamage(weapon, distanceMeters, hitZone?)`; korunan yavaş yürüme ve ADS sabitleri; geriye uyumlu opsiyonel `hitZone?` / `isHeadshot?` alanları (`FirearmConfig`, `ShotHitInfo`, `MatchHitConfirmEvent`, `MatchDamageTakenEvent`, `MatchKillFeedEvent`, `PlayerDeathInfo`). |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.6.0`; `MatchEngine.ts` `handleShoot` içinde her isabet noktasında `classifyPlayerHitZone(closestPoint.y, pose.y, pose.isCrouching)` ve `firearm.zoneDamage` tanımlı silahlarda (`rifle`, `smg`, `pistol`) `calculateWeaponDamage(firearm, closestDist, hitZone)` hesabı (`shotgun` için bölgesel ayrım yapılmaz, `isHeadshot = false`); `match:shot` (`hits[i].hitZone`), `match:hit_confirm` (`hitZone`, `isHeadshot`), `match:damage_taken` (`hitZone`), `match:kill_feed` (`isHeadshot`) ve `lastDeath` (`isHeadshot`) alanlarının doldurulması; çok oyunculuda başlangıçta ve her yeniden doğuşta `player.grenades = GRENADE_CONFIG.maxCarry` (`1`), aynı yaşam içinde yenilenme yok ve `maxCarry` aşılmaz; korunan canlı güvenlik (`TRUST_PROXY=1`, `CLIENT_IP_HEADER`, sıkı `CORS_ORIGIN`, IP şifre limiti, M1911 `7/14`, silah bazlı ADS & `-%20` hız, `3 sn` doğuş koruması); kapsamlı `v0.6` Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.6.0`, `[v0.6]` rozeti; `WeaponCardGrid` kartlarında ateş hızı `/sn` gizlenir, silah başına gösterilen alt satır yalnızca `Şarjör: 4 / 24`, `Şarjör: 30 / 90` veya `Şarjör: 32 / 96` olur; UZI alt başlığı `Yakın-Orta · Çok Seri`; `WaitingLobbyView` başlangıç silahı açıklaması birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`; `HowToPlayCard`, `DeployOverlay`, `DeathOverlay` ve Poligon tooltip metinleri güncellenir; `equipment.ts` içinde `evaluateWalkCameraBob` (`walk`/`slowWalk`/`crouch`; ADS `%75` sönüm, `reducedMotion: 0`); Poligon bölgesel hasarlar (`MPT-76 18/13/10`, `UZI 15/10/8`, `M1911 18/12/8`), yürüme kamerası, genişletilmiş `DynamicCrosshair`, kafa vuruşu geri bildirimi, kaldırılmış stamina barı ve ses yönlendirmeleri korunur; masaüstü/tablet/telefon doğrulaması. |

---

## 2. `v0.6` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Bölgesel Vuruş Hasarları & Kafa Vuruşu Geri Bildirimi** | `HitZone`, `FirearmHitZoneDamage`, `PLAYER_HIT_ZONES`, `classifyPlayerHitZone`, `calculateWeaponDamage(weapon, dist, hitZone?)`; `MPT-76` (`18/13/10`), `M11 UZI` (`15/10/8`), `M1911` (`18/12/8`, `damagePerPellet: 12`), `Beretta` sabit `8×10` (`zoneDamage` tanımsız). `MatchEngine.handleShoot` bölgesel hasar + `hitZone`/`isHeadshot` olay aktarımı. | Poligon bölgesel hasar (`MPT-76 18/13/10`, `UZI 15/10/8`, `M1911 18/12/8`); `WeaponCardGrid` yalnızca vuruş hasarını ve şarjör değerini gösterir; altın-amber (`#FBBF24`) kafa hitmarker, `★ KAFA`, Kill Feed/`DeathOverlay` rozeti ve kafa vuruşu kask tınısı korunur. |
| **2** | **M11 UZI Atış Hızı Dengesi (`11.4/sn`)** | `WEAPONS.smg.fireRatePerSec = 11.4` (`9.5 × 1.20`, MPT-76'dan tam `+%20` seri), `damagePerPellet = 10`, `zoneDamage = { head: 15, upper: 10, lower: 8 }`. | İstemci atış aralığı `WEAPONS.smg.fireRatePerSec` üzerinden senkronlanır; kartta `/sn` görünmez, başlık `Yakın-Orta · Çok Seri` olur ve `+%10` oynanış hızı korunur. |
| **3** | **`Shift` ile Yavaş Yürüme (`-%30`) & Hızlı Koşmanın Kaldırılması** | `PLAYER_PHYSICS`: `walkSpeed: 5.5`, `slowWalkSpeedMultiplier: 0.7`, `slowWalkSpeed: 3.85`, `crouchSpeed: 3.0`, `adsMoveSpeedMultiplier: 0.8`. `PlayerMoveInput`/`PlayerInputPacket`: `walk?: boolean`. `sanitizePlayerInput`: `walk: input.walk === true`, `sprint: false`. `stepPlayerPhysics`: `isSlowWalking` tüm yönlerde `0.7×` (`3.85 m/s`), `crouch` öncelikli (`3.0 m/s`), `walk + ads = 3.08 m/s`, `sprint: true` hız artışı sağlamaz (`stamina === 100`, `sprintExhausted === false`). | `GameEngine.ts`: `ShiftLeft`/`ShiftRight` -> `walk: true`, `sprint: false` (`isSlowWalking`). `MatchHud.tsx` & `global.css`: `.hud-stamina-wrap`, `PixelBoltGlyph` ve `YORGUN` tamamen kaldırılır. `TabletTouchControls.tsx`: `AUTO_SPRINT_THRESHOLD`, `autoSprinting` ve `▲` sprint oku kaldırılır (`onMoveChange(forward, strafe, false)`). `HowToPlayCard.tsx`: `Shift` = **`Yürü`** (`Normal yürüyüşten -%30 yavaş`). |
| **4** | **Karakter Yürüyüş Hissi, Çok Hafif Kamera Sarsıntısı & Ayak Sesi** | — (Tamamen istemci kamera ve ses katmanı). | `equipment.ts` -> `evaluateWalkCameraBob` (`stance: 'walk' | 'slowWalk' | 'crouch'`, ADS `%75` sönüm, `reducedMotion: 0`); `GameEngine.ts` -> `cameraLandingDip` (`max -0.055 m`), `exp(-12 * dt)` durma sönümü; `AudioEngine.playFootstep` -> sol/sağ `±6%` alternasyon + sıcak AVM alt katman + adım fazı senkronu + `Shift` yavaş yürüyüşte `~%45` kısık ve hıza orantılı seyrek adım + iniş darbesi. |
| **5** | **Tüm Silahlarda Daha Geniş Hedef Artısı (`DynamicCrosshair`)** | — (Tamamen istemci HUD katmanı; hareket hızı `walk` ile doğal dağılım düşüşü sağlar). | `MatchHud.tsx` -> `DynamicCrosshair` (`120×120` SVG): `MPT-76` (`gap 8.5->5.5`, `len 11.0->9.0`, `sw 2.2`, `r 1.4`), `UZI` (`gap 11.0->7.5`, `len 9.0->7.5`, `sw 2.2`, `r 1.4`), `M1911` (`gap 7.0->4.6`, `len 8.0->6.5`, `sw 2.0`, `r 1.4`), `Superpoze` (`r 19.0->16.2`, yarım kiriş `6.5`, `sw 2.4`, `r 1.6`), `Bıçak` (`tickOffset 12->16`, çizgi `5 px`), `Bomba` (`r 14`). |
| **6** | **v0.6 Sürüm & Kalite Cilalaması** | `APP_VERSION = 'v0.6'`, paketler `0.6.0`; `sanitizePlayerInput` içinde strict boolean `ads: input.ads === true` ve `walk: input.walk === true`, `sprint: false`. | `[v0.6]` rozeti; `global.css` içinde `.scoreboard-table td.num.rank-cell` için `font-family: var(--font-pixel)` specificity düzeltmesi. |
| **7** | **Her Yeniden Doğuşta El Bombası & Artırılmış Fırlatma** | `GRENADE_CONFIG`: `maxCarry: 1`, `refillOnRespawn: true`, `poligonRegenSeconds: 0`, `throwSpeed: 21.0 m/s`, `throwUpwardBoost: 3.6 m/s`; oyuncuya başlangıçta ve her yeniden doğuşta tek stok verilir, yaşam içinde zamanlı yenilenme yoktur. Poligon'da patlama tamamlanınca tek stok yeniden hazır olur. | Slotta `×1`/`×0` ve yenilenme çubuğu olmaması; HowToPlayCard `Her doğuşta 1 el bombası`; Deploy/Death metinleri ve Poligon `[6]` tooltip'i şartnamedeki ifadelerle birebir eşlenir. |
| **8** | **Silah Kartı Metinleri ve Başlangıç Silahı Açıklaması** | Oyun tarafındaki diğer silah atış hızları ve M1911 `4.5/sn`, `7/14` değerleri değişmeden kalır; kart sunumu için rate verisi istemciye sunum girdisi yapılmaz. | Dört `WeaponCardGrid` ekranında hiçbir `/sn` satırı görünmez; alt satır sadece silahın `Şarjör: … / …` değeridir. `WaitingLobbyView` metni `Maç içinde yalnızca ölüm ekranında değiştirilebilir` olur. |

---

## 3. Ortak `shared/` Veri ve Protokol Sözleşmesi (`v0.6`)

### 3.1 Sabitler ve Hitbox Sınırları (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.6' as const;

export const PLAYER_HIT_ZONES = {
  standing: {
    lowerMaxY: 0.80, // [0.00, 0.80) m -> alt gövde (bacaklar)
    upperMaxY: 1.42, // [0.80, 1.42) m -> üst gövde (gövde ve kollar)
                     // [1.42, 1.80] m -> kafa ve kask
  },
  crouching: {
    lowerMaxY: 0.45, // [0.00, 0.45) m -> alt gövde
    upperMaxY: 0.90, // [0.45, 0.90) m -> üst gövde
                     // [0.90, 1.25] m -> kafa ve kask
  },
} as const;

export const PLAYER_PHYSICS = {
  // ...korunan fizik sabitleri
  walkSpeed: 5.5,
  slowWalkSpeedMultiplier: 0.7, // normal hareketten -%30 daha yavaş
  slowWalkSpeed: 3.85,          // 5.5 * 0.7
  crouchSpeed: 3.0,
  adsMoveSpeedMultiplier: 0.8,
} as const;

// WEAPONS & PISTOL_CONFIG v0.6 hasar / atış hızı güncellemeleri:
// WEAPONS.shotgun: damagePerPellet: 10, pellets: 8, fireRatePerSec: 1.4, zoneDamage: undefined
// WEAPONS.rifle:   damagePerPellet: 13, pellets: 1, fireRatePerSec: 9.5,  zoneDamage: { head: 18, upper: 13, lower: 10 }
// WEAPONS.smg:     damagePerPellet: 10, pellets: 1, fireRatePerSec: 11.4, zoneDamage: { head: 15, upper: 10, lower: 8 }
// PISTOL_CONFIG:   damagePerPellet: 12, pellets: 1, fireRatePerSec: 4.5,  zoneDamage: { head: 18, upper: 12, lower: 8 }
// GRENADE_CONFIG:  maxCarry: 1, refillOnRespawn: true, poligonRegenSeconds: 0,
//                  throwSpeed: 21.0, throwUpwardBoost: 3.6
```

### 3.2 Yeni ve Genişletilmiş Tipler (`shared/src/types.ts`)

```ts
export type HitZone = 'head' | 'upper' | 'lower';

export interface FirearmHitZoneDamage {
  head: number;
  upper: number;
  lower: number;
}

// Geriye uyumlu opsiyonel alan ekleri:
// PlayerMoveInput & PlayerInputPacket: walk?: boolean; (sprint: boolean korunur ancak hız artışı sağlamaz)
// FirearmConfig:        zoneDamage?: FirearmHitZoneDamage;
// ShotHitInfo:          hitZone?: HitZone;
// MatchHitConfirmEvent: hitZone?: HitZone; isHeadshot?: boolean;
// MatchDamageTakenEvent: hitZone?: HitZone;
// MatchKillFeedEvent:   isHeadshot?: boolean;
// PlayerDeathInfo:      isHeadshot?: boolean;
```

### 3.3 Ortak Fizik, Doğrulama ve İstemci Telemetri Sözleşmesi

- **`shared/src/physics.ts`**:
  - `classifyPlayerHitZone(hitY: number, playerBaseY: number, isCrouching: boolean): HitZone`
  - `calculateWeaponDamage(weapon: FirearmConfig, distanceMeters: number, hitZone?: HitZone): number`:
    - `baseDamage = (weapon.zoneDamage && hitZone) ? weapon.zoneDamage[hitZone] : weapon.damagePerPellet`
    - Mesafe düşümü (`falloffStartMeters`, `falloffEndMeters`, `minDamageRatio`) `baseDamage` üzerinden uygulanır (`Math.max(1, Math.round(baseDamage * ratio))`).
  - `stepPlayerPhysics`:
    - `const isSlowWalking = !isCrouching && input.walk === true && hasMoveInput;`
    - `const baseSpeed = isCrouching ? PLAYER_PHYSICS.crouchSpeed : isSlowWalking ? PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slowWalkSpeedMultiplier : PLAYER_PHYSICS.walkSpeed;`
    - `vx = wishX * baseSpeed * speedMult * adsMult; vz = wishZ * baseSpeed * speedMult * adsMult;`
    - `sprint: true` gönderilse dahi asla `walkSpeed` üstünde hız verilmez; `stamina = PLAYER_PHYSICS.maxStamina` (`100`), `sprintExhausted = false`, `staminaRegenDelayRemaining = 0`.
- **`shared/src/validation.ts`**:
  - `sanitizePlayerInput`: `walk: input.walk === true`, `sprint: false`, `ads: input.ads === true` (strict boolean; string/number gibi truthy değerler reddedilir).
- **`frontend/src/game/GameEngine.ts` (HUD & Kayan Hasar Ekleri)**:
  - `HudTelemetry`:
    - `hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill'`
    - `hitmarkerIsHeadshot: boolean` (öldürücü kafa vuruşunda `#FF5A52` + altın dış parlama kombinasyonu için)
    - `poligonLastDamageIsHeadshot?: boolean` (Poligon `Kafa -18` altın vurgusu için)
  - `FloatingDamageEvent`: `isHeadshot?: boolean`, `hitZone?: HitZone`.
- **`frontend/src/game/equipment.ts`**:
  - `evaluateWalkCameraBob(input)` -> `{ offsetX, offsetY, rollRad, pitchRad }` saf hesaplayıcı (`stance: 'walk' | 'slowWalk' | 'crouch'`, `adsBlend` `%75` sönümleme, `reducedMotion: true` -> sıfır).

---

## 4. `v0.6` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- `APP_VERSION === 'v0.6'` ve tüm paketler (`root`, `shared`, `backend`, `frontend`) `0.6.0`.
- `classifyPlayerHitZone`: ayakta `[0.00, 0.80) / [0.80, 1.42) / [1.42, 1.80]` ve eğilirken `[0.00, 0.45) / [0.45, 0.90) / [0.90, 1.25]` sınır doğrulaması.
- `calculateWeaponDamage`: MPT-76 (`18/13/10`), M11 UZI (`15/10/8`, `fireRatePerSec === 11.4`), Tisaş M1911 (`18/12/8`, `damagePerPellet === 12`), Beretta Superpoze (`10` sabit, bölge farkı yok) ve mesafe falloff uyumu.
- El bombası: başlangıç ve her yeniden doğuşta stok `1`; bomba kullanılmadan ölünse de stok `1` kalır ve birikmez. Aynı yaşamda süreli yenilenme yoktur. Poligon bombası patladıktan sonra stok `1` olur, yenilenme çubuğu gösterilmez. Fırlatma sabitleri `21.0 m/s` ve `3.6 m/s`.
- `MatchEngine`: bölgesel hasar uygulaması, `isHeadshot` / `hitZone` olayları (`match:shot`, `match:hit_confirm`, `match:damage_taken`, `match:kill_feed`, `lastDeath`) ve `shotgun`'da `isHeadshot === false`.
- `stepPlayerPhysics`:
  - Normal WASD hızı `walkSpeed * speedMult` (`5.5 m/s` @ `1.0x`); `sprint: true` gönderilse dahi hız artışı olmaz (`5.5 m/s` tavanı, `stamina === 100`, `sprintExhausted === false`).
  - `walk: true` (`Shift`) tüm yönlerde (`W`, `S`, `A`, `D`, çapraz) normal hızın tam `%70`'i (`0.70x` = `3.85 m/s` @ `1.0x`, yani `-%30`).
  - `walk: true` + `ads: true` birlikte çalışır (`5.5 * 0.7 * 0.8 = 3.08 m/s`).
  - `crouch: true` + `walk: true` durumunda `crouchSpeed` (`3.0 m/s`) uygulanır, ekstra yavaşlatma yapılmaz.
- `sanitizePlayerInput({ ads: 'false', walk: 'true', sprint: true } as unknown as PlayerInputPacket)` -> `ads: false, walk: false, sprint: false`.

### Frontend & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `evaluateWalkCameraBob` birim testleri: dururken `0`, `walk` > `slowWalk` > `crouch` genlik sıralaması ve düşük sınırları, ADS'te `%75` sönümleme, `reducedMotion: true` iken `0`.
- Canlı tarayıcı kontrolü (`1280×800`, `1024×768`, `390×844`): `0` konsol/sayfa hatası, `0 px` yatay taşma, `[v0.6]` rozeti, stamina barının tamamen kaldırılmış olması, `HowToPlayCard` `Shift = Yürü (-%30)` ve `Her doğuşta 1 el bombası` metinleri; `WeaponCardGrid` kartlarında `/sn` olmaması, yalnızca doğru `Şarjör: … / …` alt satırı ve `M11 UZI` başlığı `Yakın-Orta · Çok Seri`; Başlangıç Silahın açıklamasının tam metni; Poligon'da kafa/üst/alt hasarları (`MPT-76 18/13/10`, `UZI 15/10/8`, `M1911 18/12/8`) + altın kafa geri bildirimi; el bombasının her doğuşta ve Poligon patlamasından sonra `×1` olması, `×0` durumunda yenilenme barı olmaması; `Shift` yavaş yürüme, genişletilmiş hedef artısı, yürüyüş kamerası salınımı ve `.scoreboard-table td.num.rank-cell` `--font-pixel` görünümü.
- Canlı yayın sonrası Render Frankfurt (`/health` -> `v0.6`, sıkı CORS, temiz `/api/rooms`) ve Vercel (`https://breakshooter.vercel.app`) doğrulaması (Release/DevOps).
