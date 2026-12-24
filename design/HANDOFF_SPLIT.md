# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.7.2`)

Bu belge `docs/V0_7_2_SPEC.md`, `design/DESIGN_SYSTEM.md` ve `design/SCREENS_AND_FLOWS.md` spesifikasyonlarının **`shared/`**, **`backend/`** ve **`frontend/`** katmanlarına net bölünmesini, `v0.7.2` ortak veri/fizik sözleşmelerini, arkaplansız çapraz şırınga HUD gereksinimlerini ve kabul ölçütlerini tanımlar. `v0.7.2` yayın akışı kullanıcı onayı doğrultusunda **Tasarımcı + Backend (paralel) → Frontend + canlı tarayıcı doğrulaması → QA turu bu sürüm için kullanıcı talimatıyla pas geçilir → Release/DevOps canlı yayın (`main`, `v0.7.2`, Render Frankfurt + Vercel)** olarak yürütülür.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.7.2`)

| Paket | Sorumlu | `v0.7.2` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.7.2'`, `package.json` `0.7.2`; `FirearmConfig` içine opsiyonel `moveSpreadRad?: number`; `WEAPONS.rifle` güncellemesi (`magazineSize: 25`, `reserveAmmo: 125`, `fireRatePerSec: 9.0`, `moveSpreadRad: 0.009`; `zoneDamage {19,14,11}` ve `damagePerPellet: 14` korunur); `PISTOL_CONFIG` güncellemesi (`magazineSize: 7`, **`reserveAmmo: 21`**); `GRENADE_CONFIG` güncellemesi (**`throwSpeed: 24.5`**, **`throwUpwardBoost: 4.1`**; diğer bomba sabitleri korunur); `shared/src/physics.ts` içine yeni dışa aktarılan **`computeEffectiveSpreadRad(weapon, isCrouching, isGrounded, horizontalSpeed)`** ve **`generatePelletDirections(..., horizontalSpeed = 0)`** 6. opsiyonel parametresi. Tüm `v0.7` sabit ve protokolleri (`HEAL_INJECTOR_CONFIG`, `presence:updated`, `player:heal`, `match:heal`, Beretta `6/30` & `10–23 m`, M11 UZI `32/160` & `16/12/11`, `Shift` yavaş yürüme, `3 sn` koruma) korunur. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.7.2` (kök `package.json` dahil); `MatchEngine.ts` atış doğrulamasında sunucu tarafındaki yatay hızı (`Math.hypot(shooter.vx, shooter.vz)`) `generatePelletDirections` 6. parametresi olarak geçirir (yalnız `WEAPONS.rifle` `moveSpreadRad: 0.009` kullanır; havada mevcut `0.032 rad` korunur); yeni MPT-76 (`25/125`, `9.0/sn`, yürüyüş dağılımı), M1911 (`7/21`) ve el bombası (`24.5 / 4.1`, `~17.0 m`) sabitlerini kapsayan Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.7.2`, `[v0.7.2]` rozeti; **`Icons.tsx`** içinde `24×24` doğrudan 45° diyagonal `shapeRendering="crispEdges"` **`PixelSyringeGlyph`** (CSS `rotate()` yok; hem sol alt HUD hem tablet sağ alt `İğne` tuşu kullanır); **`MatchHud.tsx` & `global.css`** içinde dikey `.hud-vitals-cluster` (`flex-direction: column; align-items: flex-start`), üstte arkaplansız/çerçevesiz/kutusuz çapraz şırınga + sade `E` harfi (`[E]` parantezi, kutu, `×1`/`+30` yok), `4` görsel durum, `isHealing` minimal `3 px` yeşil ilerleme çizgisi, şırınga üstünden (`bottom: calc(100% + 8px)`) çakışmasız yükselen `+30 HP` toast'ı, tablette `.hud-pixel-hp-num: 36px` (`28 px` joystick boşluğu) ve telefonda `flex-direction: column` (eski `column-reverse` kaldırılır); **`GameEngine.ts`** içinde yalnız MPT-76 için yürürken `+%50` hedef artısı genişliği (`moveSpread = 10.8 * moveRatio` / eğilmede `-2 + 10.8 * moveRatio * 0.75`, tam yürüyüş `~17.7 px`) ve Poligon atışında `Math.hypot(this.poligonState.vx, this.poligonState.vz)` aktarımı; `WeaponCardGrid` & Poligon ESC kartlarında güncel `25 / 125` (`19/14/11 · 25/125`) ve `7 / 21` tutarlılığı (kartlarda `/sn` HİÇ yok, UZI `Yakın-Orta · Çok Seri`, `WaitingLobbyView` kısa metin korunur); `frontend.test.ts` ve canlı tarayıcı doğrulaması (`1280×800`, `1024×768`, `390×844`). |

---

## 2. `v0.7.2` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Şırınga HUD Tam Yenilemesi (Arkaplansız 45° Çapraz + Sade `E`, HP Üstünde)** | — (Mevcut `HEAL_INJECTOR_CONFIG`, `player:heal`, `match:heal` ve `PlayerNetState.healCharges/isHealing/healRemainingMs` değişmeden korunur). | `Icons.tsx`: `24×24` doğrudan 45° diyagonal `shapeRendering="crispEdges"` `PixelSyringeGlyph` (iğne ucu sağ üste bakar; 14 integer `<path>`, 1 px `#120E0E` kontur, `depleted`/`healing` renkleri). `MatchHud.tsx` & `global.css`: `.hud-vitals-cluster` dikey (`flex-direction: column; align-items: flex-start`), üstte arkaplansız/çerçevesiz/kutusuz `.hud-heal-slot` (yalnızca şırınga + sade `E`; `[E]`, `×1`, `+30` yok), altında `♥ 100 HP`. 4 durum (`is-ready-needed` + `<=50 HP` `drop-shadow` nefesi, `is-ready-full` `opacity: 0.78`, `is-healing` parlak yeşil + altında minimal `3 px` ilerleme çizgisi, `is-depleted` soluk gri `opacity: 0.35`). `.hud-heal-toast` `bottom: calc(100% + 8px)` (şırınganın üstünden çakışmasız yükselir). Tablet (`1024×768`: `24×24` + `15px E` + `36px HP` → `28 px` joystick boşluğu; sağ alt `54×54` dokunmatik `İğne` korunur) ve Telefon (`390×844`: `flex-direction: column`, `20×20` + `13px E` + `30px HP` → `82 px` yatay, `14 px` banner boşluğu, `0 px` taşma). |
| **2** | **Sarsılmaz MPT-76 Denge (`25/125`, `9.0/sn`), Yürüyüş Artısı (`+%50`) & Paralel Mermi Dağılımı** | `shared/src/types.ts`: `FirearmConfig.moveSpreadRad?: number`. `shared/src/constants.ts`: `WEAPONS.rifle` → `magazineSize: 25`, `reserveAmmo: 125`, `fireRatePerSec: 9.0`, `moveSpreadRad: 0.009`. `shared/src/physics.ts`: `computeEffectiveSpreadRad` + `generatePelletDirections(..., horizontalSpeed = 0)`. `backend/src/match/MatchEngine.ts`: `Math.hypot(shooter.vx, shooter.vz)` aktarımı + Vitest testleri. | `GameEngine.ts`: yalnız `activeSlot === 'primary' && weaponId === 'rifle'` için `moveRatio = speed < 0.15 ? 0 : Math.min(1, speed / PLAYER_PHYSICS.walkSpeed)`, ayakta `moveSpread = 10.8 * moveRatio` (`gap`: sabit `8.5 px`, Shift `~14.9 px`, tam hız `~17.7 px`), eğilerek `moveSpread = -2 + 10.8 * moveRatio * 0.75` (`6.8 px` / `~10.6 px`); diğer silahlar mevcut formülü korur. Poligon atışında `Math.hypot(this.poligonState.vx, this.poligonState.vz)` `generatePelletDirections`'a geçer. `WeaponCardGrid` & Poligon ESC: `Şarjör: 25 / 125` (`19/14/11 · 25/125`, kartlarda `/sn` yok). |
| **3** | **Tisaş M1911 Yedek Cephane Artışı (`7 / 21`)** | `shared/src/constants.ts`: `PISTOL_CONFIG.reserveAmmo = 21` (`magazineSize: 7`, 3 tam yedek şarjör). Birim & doğuş testleri güncellenir. | HUD sayaç (`7 / 21`), Poligon silah sıfırlama ve doğuş cephanesi otomatik `PISTOL_CONFIG`'den beslenir; `frontend.test.ts` ve varsa metin kontrolleri güncellenir. |
| **4** | **El Bombası Fırlatma Menzil Artışı (`~17.0 m`)** | `shared/src/constants.ts`: `GRENADE_CONFIG.throwSpeed = 24.5`, `throwUpwardBoost = 4.1` (düz atış ilk temas `~13.75 m → ~17.0 m`, `6.0 m` tavan altına tam sığar). Fizik/yörünge testleri güncellenir. | İstemci bomba fırlatma önizleme/Poligon simülasyonu ortak `GRENADE_CONFIG`'i tüketir; yaşam içi yenilenme çubuğu yoktur ve her doğuşta `1` bomba korunur. |
| **5** | **Korunan `v0.7` Temelleri** | Canlı çevrimiçi sayaç (`presence:updated`, `net:ping` `onlineCount`), `C` eğilme sunucu `canStandUp`, Beretta `8×10 · 6/30 · 10–23 m`, M11 UZI `16/12/11 · 32/160`, `Shift` yavaş yürüme (`3.85 m/s`), `3 sn` doğuş koruması ve tüm güvenlik kuralları korunur. | Ana sayfa `.badge-online`, `C` toggle + `Ctrl` hold, belirgin 4 köşe hasar vinyeti (`48% 48%`), yan yana ayrı Kırmızı/Mavi 7 sütunlu `MatchEndOverlay` (`960px`), Beretta `1–6` fişek reload, 1P `buildHealInjectorMesh()` (`0.60 sn`) & sesler, keskin pixel-art skor tabelası ve kart sadeleştirmesi (`/sn` yok) korunur. |

---

## 3. Ortak `shared/` Veri ve Fizik Sözleşmesi (`v0.7.2`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.7.2' as const;

// WEAPONS & PISTOL_CONFIG & GRENADE_CONFIG v0.7.2 güncel değerleri:
// WEAPONS.shotgun: damagePerPellet: 10, pellets: 8, magazineSize: 6,  reserveAmmo: 30,
//                  falloffStartMeters: 10, falloffEndMeters: 23, minDamageRatio: 0.35,
//                  baseSpreadRad: 0.058, fireRatePerSec: 1.4, zoneDamage: undefined
// WEAPONS.rifle:   damagePerPellet: 14, pellets: 1, magazineSize: 25, reserveAmmo: 125,
//                  fireRatePerSec: 9.0,  baseSpreadRad: 0.006, moveSpreadRad: 0.009,
//                  zoneDamage: { head: 19, upper: 14, lower: 11 }
// WEAPONS.smg:     damagePerPellet: 12, pellets: 1, magazineSize: 32, reserveAmmo: 160,
//                  fireRatePerSec: 11.4, zoneDamage: { head: 16, upper: 12, lower: 11 }
// PISTOL_CONFIG:   damagePerPellet: 12, pellets: 1, magazineSize: 7,  reserveAmmo: 21,
//                  fireRatePerSec: 4.5,  zoneDamage: { head: 16, upper: 12, lower: 10 }
// GRENADE_CONFIG:  maxCarry: 1, refillOnRespawn: true, poligonRegenSeconds: 0,
//                  throwSpeed: 24.5, throwUpwardBoost: 4.1, gravity: 18.0, fuseSeconds: 2.0,
//                  maxDamage: 30, minDamage: 8, fullDamageRadiusMeters: 1.5, blastRadiusMeters: 5.0
// HEAL_INJECTOR_CONFIG: id: 'heal_injector', maxCarry: 1, refillOnRespawn: true,
//                       healAmount: 30, useDurationMs: 600, poligonResetDelayMs: 2000
// PLAYER_PHYSICS:  walkSpeed: 5.5, slowWalkSpeedMultiplier: 0.7, slowWalkSpeed: 3.85,
//                  crouchSpeed: 3.0, adsMoveSpeedMultiplier: 0.8, spawnProtectionSeconds: 3.0
```

### 3.2 Hareket Mermi Dağılımı Sözleşmesi (`shared/src/types.ts` & `shared/src/physics.ts`)

```ts
// shared/src/types.ts — FirearmConfig ek alanı:
export interface FirearmConfig {
  // ...mevcut alanlar
  moveSpreadRad?: number; // v0.7.2: yalnızca WEAPONS.rifle için 0.009
}

// shared/src/physics.ts
export function computeEffectiveSpreadRad(
  weapon: FirearmConfig,
  isCrouching: boolean,
  isGrounded = true,
  horizontalSpeed = 0
): number {
  if (!isGrounded) {
    return Math.max(weapon.baseSpreadRad * weapon.airSpreadMultiplier, 0.032);
  }
  const base = isCrouching ? weapon.baseSpreadRad * 0.75 : weapon.baseSpreadRad;
  const speedRatio =
    horizontalSpeed < 0.15 ? 0 : Math.min(1, horizontalSpeed / PLAYER_PHYSICS.walkSpeed);
  const crouchMoveFactor = isCrouching ? 0.75 : 1.0;
  return base + (weapon.moveSpreadRad ?? 0) * speedRatio * crouchMoveFactor;
}

export function generatePelletDirections(
  baseDir: Vec3,
  weapon: FirearmConfig,
  isCrouching: boolean,
  isGrounded = true,
  rng: () => number = Math.random,
  horizontalSpeed = 0
): Vec3[]
```

### 3.3 İstemci MPT-76 Hedef Artısı & Şırınga HUD Sözleşmesi (`frontend/`)

- **`frontend/src/game/GameEngine.ts` (MPT-76 `moveSpread` hesabı)**:
  - `activeSlot === 'primary' && weaponId === 'rifle'`:
    - `const moveRatio = speed < 0.15 ? 0 : Math.min(1, speed / PLAYER_PHYSICS.walkSpeed);`
    - `const moveSpread = isCrouching ? -2 + 10.8 * moveRatio * 0.75 : 10.8 * moveRatio;`
  - Diğer tüm silahlar (`shotgun`, `smg`, `pistol`): mevcut `isCrouching ? -2 : Math.min(6, speed * 0.7)` korunur.
  - Poligon ateşinde `generatePelletDirections(..., Math.hypot(this.poligonState.vx, this.poligonState.vz))` çağrılır.
- **`frontend/src/components/Icons.tsx` (`PixelSyringeGlyph`)**:
  - `viewBox="0 0 24 24"`, `shapeRendering="crispEdges"`, doğrudan 45° diyagonal 14 integer `<path>` katmanı (`DESIGN_SYSTEM.md §4.2 B` tablosundaki tam koordinatlarla); CSS `rotate()` kullanılmaz.
- **`frontend/src/components/MatchHud.tsx` & `frontend/src/styles/global.css`**:
  - `.hud-vitals-cluster` dikey düzendedir (`flex-direction: column; align-items: flex-start`): DOM sırası önce `.hud-heal-toast` (varsa, `bottom: calc(100% + 8px)`), sonra `.hud-heal-slot` (arkaplansız `PixelSyringeGlyph` + sade `<span>E</span>` + yalnız `isHealing`'de `.hud-heal-progress-bar`), en altta `.hud-pixel-hp` (`♥ 100 HP`).
  - Eski `.hud-heal-meta`, `.hud-heal-qty` (`×1`), `.hud-heal-amount` (`+30`) ve `[E]` köşeli parantezleri `.hud-heal-slot` içinden kaldırılır.

---

## 4. `v0.7.2` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- `APP_VERSION === 'v0.7.2'` ve tüm paketler (`root`, `shared`, `backend`, `frontend`) `0.7.2`.
- **Sarsılmaz MPT-76**: `magazineSize === 25`, `reserveAmmo === 125`, `fireRatePerSec === 9.0`, `moveSpreadRad === 0.009`; `computeEffectiveSpreadRad` ayakta sabit `0.006`, eğilip sabit `0.0045`, eğilip yürürken `~0.0082`, Shift yavaş yürürken `~0.0123`, tam hız yürürken `0.015`, havada `0.032` döndürür; diğer silahlarda yatay hız dağılımı değiştirmez. `MatchEngine.ts` atışta `Math.hypot(shooter.vx, shooter.vz)` geçirir.
- **Tisaş M1911**: `magazineSize === 7`, `reserveAmmo === 21` (doğuşta `7/21`).
- **El Bombası**: `throwSpeed === 24.5`, `throwUpwardBoost === 4.1`; düz atış ilk düşüş `~17.0 m`, düz ve `+15°` atışta `6.0 m` tavan altına sığar.

### Frontend & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- **Arkaplansız 45° Çapraz Şırınga HUD**: Sol alt `.hud-vitals-cluster` dikey düzende üstte arkaplansız/çerçevesiz/kutusuz 45° çapraz pixel-art şırınga + hemen sağında sade `E` harfi (`[E]`, `×1`, `+30` ve kutu yok), altta `♥ 100 HP` görünür. 4 görsel durum (hazır + hasarlı / `<= 50 HP` yeşil `drop-shadow` nefesi, hazır + 100 HP sakin, uygulanıyor `600 ms` + altında minimal `3 px` yeşil çizgi, tükendi soluk gri `~0.35`) ve şırınganın üstünden çakışmasız yükselen `+30 HP` toast'ı doğrulanır.
- **MPT-76 Yürüyüş Artısı & Poligon Dağılımı**: Poligon ve canlı maçta MPT-76 ile sabit dururken artı boşluğu `8.5 px`, Shift yürüyüşte `~14.9 px`, tam hız yürüyüşte `~17.7 px` (`+%50`), eğilip yürürken `~10.6 px` olur; diğer silahların hedef artısı değişmez. Poligon atışında MPT-76 yürürken dağılım artışı gözlenir.
- **Kartlar, Cephane & Bomba**: Silah kartlarında `Şarjör: 25 / 125` (kompakt `19/14/11 · 25/125`, kartlarda `/sn` yok), HUD'da MPT-76 `25 / 125` ve M1911 `7 / 21`, Poligon/maçta el bombası belirgin biçimde daha uzağa (`~17.0 m`) ulaşır.
- **Responsive (`1280×800`, `1024×768`, `390×844`)**: Tablette sol alt dikey küme joystick'in `28 px` altında çakışmadan durur ve sağ alt `54×54` dokunmatik `İğne` tuşu korunur; telefonda `flex-direction: column` ile şırınga HP üstünde kalır (`82 px` sağ boşluk, `14 px` alt banner boşluğu, `0 px` taşma, `0` konsol/sayfa hatası).
- **Release/DevOps (Kullanıcı Onaylı QA Muafiyeti)**: Frontend + canlı tarayıcı doğrulaması bitince QA turu pas geçilerek doğrudan commit, `v0.7.2` etiketi, GitHub `main` push ve Render Frankfurt + Vercel production dağıtım & sağlık kontrolü yapılır.
