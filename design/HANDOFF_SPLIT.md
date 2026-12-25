# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.7.4`)

Bu belge, `v0.7.4` tasarım değişikliklerinin `shared/`, `backend/` ve `frontend/` alanlarına ayrımını ve kabul ölçütlerini tanımlar. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.7.4`)

| Paket | Sorumlu | `v0.7.4` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.7.4'`; `WEAPONS.rifle.moveSpreadRad: 0.01521` rad (efektif dağılım: eğilip yürüme `~0.0107 rad` / `~21.4 cm`, `Shift` yavaş yürüme `~0.0166 rad` / `~33.3 cm`, tam hız `0.02121 rad` / `~42.4 cm`; sabit ayakta `0.006`, sabit eğilme `0.0045`, havada `0.032` ve diğer silahlar değişmez); `WEAPONS.smg` görünen adı **`Kwc M11 Uzi`** (`zoneDamage: { head: 16, upper: 12, lower: 10 }`); Beretta DT11 `1.75/sn`, `6/30` ve M1911 `7/21` korunur. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | Yetkili atış doğrulamasında `WEAPONS.rifle.moveSpreadRad: 0.01521` (`computeEffectiveSpreadRad`) ve `Kwc M11 Uzi` ad tutarlılığı; ilgili birim/entegrasyon testlerinin güncellenmesi geliştirici sorumluluğundadır. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | Aktif tüm kullanıcı görünen metinlerini `[v0.7.4]` ve **`Kwc M11 Uzi`** olarak güncelle (eski büyük harfli kısaltma kullanılmaz). `DynamicCrosshair` SVG tuvalini **`160×160` (`c = 80`)** yap; MPT-76 için tek formül (`baseGap = 8.5 px`, ADS `5.5 px`, `moveSpread = 25.12 * moveRatio`, eğilerek `-2 + 25.12 * moveRatio * 0.75`, `gap = Math.max(4, baseGap + spreadPx * 0.85)`) ile tam hızda **`~29.9 px` (`29.85 px`, kabul aralığı `29–31 px`)** uygula. Sol alt `.hud-heal-slot` içinde `.hud-heal-syringe-wrap` dikey sarmalayıcısı ile `56×56 / 48×48 / 40×40` çapraz şırınganın **`2 px` üstüne** arkaplansız küçük yeşil pixel-art **`+` (`PixelPlusGlyph`, `8×8`, `16×16 / 14×14 / 12×12`, `crispEdges`)** ekle; `E` (`36 / 30 / 26 px`) şırıngaya dikey ortalanır, `+30 HP` toast `bottom: calc(100% + 8px)` ile `+` ikonunun `8 px` üstünden yükselir; tablette `.hud-pixel-hp-num` `36px` ve `.touch-joystick` `bottom: 144px` ile **`20 px` temiz dikey açıklık (`0 px` kesişme)** sağla. Kill Feed `.kill-feed-weapon-icon` ölçüsünü tam `8:3` oranıyla **masaüstü & tablet `40×15 px`**, **telefon `32×12 px`** yap (`preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"`, `aria-label` tam silah adı, `KAFA` rozeti hemen sağında). |

---

## 2. `v0.7.4` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Sarsılmaz MPT-76 Hareket Artısı (+%30) & Mermi Dağılımı (+%30)** | `WEAPONS.rifle.moveSpreadRad: 0.01521` rad (eğilip yürüme `~0.0107`, `Shift` `~0.0166`, tam hız `0.02121 rad`); sabit ayakta `0.006`, sabit eğilme `0.0045`, havada `0.032` ve diğer silahlar değişmez. Backend atış doğrulaması yeni değeri kullanır. | `DynamicCrosshair` SVG **`160×160` (`c = 80`)**; tek formül `moveSpread = 25.12 * moveRatio` (eğilerek `-2 + 25.12 * moveRatio * 0.75`), `gap = Math.max(4, baseGap + spreadPx * 0.85)` → sabit eğilme `6.8 px`, sabit ayakta `8.5 px`, eğilip yürüme `~15.5 px`, `Shift` `~23.5 px`, tam hız **`~29.9 px` (`29.85 px`, kabul `29–31 px`)**; yalnız MPT-76 etkilenir. |
| **2** | **Çapraz Şırınga Üstüne Küçük Yeşil `+` İkonu** | Can/iyileşme protokolü değişmez. | `.hud-heal-syringe-wrap` (`flex-direction: column; align-items: center; gap: 2px;`) içinde üstte `PixelPlusGlyph` (`8×8`, `crispEdges`, `#4ADE80 / #86EFAC / #22C55E`, `depleted: #4A5260`; `16×16 / 14×14 / 12×12`), `0 px` çakışmayla altta `PixelSyringeGlyph` (`56×56 / 48×48 / 40×40`), sağda `E` (`36 / 30 / 26 px`, `margin-bottom: 10 / 9 / 7 px`). `+30 HP` toast `bottom: calc(100% + 8px)` (`+` üstü `8 px`). Tablette `.hud-pixel-hp-num: 36px` + `.touch-joystick: bottom: 144px` (`20 px` açıklık, `0 px` çakışma); telefonda `~112×86 px`, `82 px` sağ / `14 px` alt boşluk (`0 px` taşma). |
| **3** | **`Kwc M11 Uzi` Yazım Güncellemesi** | `WEAPONS.smg.name` ve `shortName` → **`Kwc M11 Uzi`** (`zoneDamage: { head: 16, upper: 12, lower: 10 }`). | Tüm UI kartları, Poligon barı, Kill Feed `aria-label` ve yardım metinlerinde **`Kwc M11 Uzi`** (eski büyük harfli kısaltma kullanılmaz). |
| **4** | **Kill Feed Silah İkonunu Büyütme** | — | `.kill-feed-weapon-icon`: **masaüstü & tablet `40×15 px`**, **telefon (`<= 600px`) `32×12 px`** (`64×24` kaynak `8:3` oran, `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"`, letterbox/gerilme yok); satır yüksekliği ve hizası korunur, tam silah adı `aria-label`, `KAFA` rozeti hemen sağında kalır. |
| **5** | **Korunan `v0.7.x` Temelleri** | Beretta DT11 `1.75/sn` & `6/30`, Tisaş M1911 `7/21`, El Bombası `24.5 m/s` / `4.1 m/s` (`~17.0 m`), canlı çevrimiçi sayaç, `C` toggle + `Ctrl` hold ve güvenlik kuralları korunur. | Silah kartlarında `/sn` olmaması, `Maç içinde yalnızca ölüm ekranında değiştirilebilir`, keskin pixel-art skor tabelaları, yan yana takım tablolu Maç Sonu, belirgin 4 köşe hasar vinyeti ve sağ alt `54×54` tablet `İğne` tuşu korunur. |

---

## 3. Ortak `shared/` Veri ve Fizik Sözleşmesi (`v0.7.4`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.7.4' as const;

// WEAPONS & PISTOL_CONFIG & GRENADE_CONFIG v0.7.4 güncel değerleri:
// WEAPONS.shotgun: name: 'Beretta DT11', shortName: 'Beretta DT11',
//                  damagePerPellet: 10, pellets: 8, magazineSize: 6,  reserveAmmo: 30,
//                  falloffStartMeters: 10, falloffEndMeters: 23, minDamageRatio: 0.35,
//                  baseSpreadRad: 0.058, fireRatePerSec: 1.75, zoneDamage: undefined
// WEAPONS.rifle:   name: 'Sarsılmaz MPT-76', shortName: 'Sarsılmaz MPT-76',
//                  damagePerPellet: 14, pellets: 1, magazineSize: 25, reserveAmmo: 125,
//                  fireRatePerSec: 9.0,  baseSpreadRad: 0.006, moveSpreadRad: 0.01521,
//                  zoneDamage: { head: 19, upper: 14, lower: 11 }
// WEAPONS.smg:     name: 'Kwc M11 Uzi', shortName: 'Kwc M11 Uzi',
//                  damagePerPellet: 12, pellets: 1, magazineSize: 32, reserveAmmo: 160,
//                  fireRatePerSec: 11.4, zoneDamage: { head: 16, upper: 12, lower: 10 }
// PISTOL_CONFIG:   name: 'Tisaş M1911', shortName: 'M1911',
//                  damagePerPellet: 12, pellets: 1, magazineSize: 7,  reserveAmmo: 21,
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
  moveSpreadRad?: number; // v0.7.4: yalnızca WEAPONS.rifle için 0.01521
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

### 3.3 İstemci MPT-76 Hedef Artısı, Yeşil `+` & Şırınga HUD ve Kill Feed Sözleşmesi (`frontend/`)

- **`frontend/src/game/equipment.ts` & `GameEngine.ts` (MPT-76 Tek Formül)**:
  - `activeSlot === 'primary' && weaponId === 'rifle'`:
    - `const moveRatio = speed < 0.15 ? 0 : Math.min(1, speed / PLAYER_PHYSICS.walkSpeed);`
    - `const moveSpread = isCrouching ? -2 + 25.12 * moveRatio * 0.75 : 25.12 * moveRatio;`
  - Görünür boşluk (ek özel katsayı olmadan tek formül):
    - `computeCrosshairGapPx(baseGap, spreadPx, adsBlend = 0)` → `Math.max(4, baseGap + spreadPx * (0.85 - 0.30 * adsBlend))` (hipfire `adsBlend = 0` iken birebir `Math.max(4, baseGap + spreadPx * 0.85)`).
  - Diğer tüm silahlar (`shotgun`, `smg`, `pistol`): mevcut `isCrouching ? -2 : Math.min(6, speed * 0.7)` korunur.
  - Poligon ateşinde `generatePelletDirections(..., Math.hypot(this.poligonState.vx, this.poligonState.vz))` çağrılır.
- **`frontend/src/components/MatchHud.tsx` (`DynamicCrosshair`)**:
  - SVG tuval boyutu `size = 160` (`viewBox="0 0 160 160"`, merkez `c = 80`) — tam hız hareket + zıplama + geri tepmede kırpılma olmaz.
- **`frontend/src/components/Icons.tsx` (`PixelPlusGlyph` & `PixelSyringeGlyph`)**:
  - **`PixelPlusGlyph` (YENİ `v0.7.4`)**: `viewBox="0 0 8 8"`, `shapeRendering="crispEdges"`, `DESIGN_SYSTEM.md §4.2 B` tablosundaki 4 katmanlı integer `<path>` koordinatları (`#4ADE80` ana, `#86EFAC` parlama/healing, `#22C55E` gölge, `#120E0E` kontur, `depleted: #4A5260`).
  - `PixelSyringeGlyph`: `viewBox="0 0 24 24"`, `shapeRendering="crispEdges"`, doğrudan 45° diyagonal 14 integer `<path>` katmanı korunur; CSS `rotate()` kullanılmaz.
- **`frontend/src/components/MatchHud.tsx` & `frontend/src/styles/global.css`**:
  - `.hud-vitals-cluster` dikey düzendedir (`flex-direction: column; align-items: flex-start`): DOM sırası önce `.hud-heal-toast` (varsa, `bottom: calc(100% + 8px)`), sonra `.hud-heal-slot` (`.hud-heal-syringe-wrap` içinde üstte `PixelPlusGlyph` + `2px` gap + altta `PixelSyringeGlyph`; sağda şırıngaya dikey ortalı sade `<span>E</span>`; yalnız `isHealing`'de `.hud-heal-progress-bar`), en altta `.hud-pixel-hp` (`♥ 100 HP`).
  - Tablet çakışmasızlığı için `.hud-layer.is-tablet .hud-pixel-hp-num { font-size: 36px; }` ve `.touch-joystick { bottom: 144px; }` uygulanır (`20 px` temiz dikey açıklık).
  - Kill Feed satırlarında `<WeaponPixelSprite weaponId={item.weaponId} width={40} height={15} />` ve `.kill-feed-weapon-icon` (`40×15 px`, `@media (max-width: 600px)` `32×12 px`, `svg { width: 100%; height: 100%; }`) uygulanır.

---

## 4. `v0.7.4` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- Aktif uygulama sürümü `APP_VERSION === 'v0.7.4'` olarak etiketlenir; bu tasarım teslimi paket/kod dosyalarını değiştirmez.
- **Sarsılmaz MPT-76**: `magazineSize === 25`, `reserveAmmo === 125`, `fireRatePerSec === 9.0`, **`moveSpreadRad === 0.01521`**; `computeEffectiveSpreadRad` sabit eğilme `0.0045`, sabit ayakta `0.006`, eğilip yürüme `~0.0107` (`~21.4 cm`), `Shift` yavaş yürüme `~0.0166` (`~33.3 cm`), tam hız `0.02121 rad` (`~42.4 cm`), havada `0.032`; diğer silahlar değişmez.
- **Kwc M11 Uzi**: `WEAPONS.smg.name === 'Kwc M11 Uzi'`, `shortName === 'Kwc M11 Uzi'`, `zoneDamage: { head: 16, upper: 12, lower: 10 }`, `32 / 160`.
- **Beretta DT11 / M1911 / El Bombası**: `Beretta DT11` `1.75/sn` & `6/30`; `Tisaş M1911` `7/21`; `El Bombası` `24.5 m/s` / `4.1 m/s` (`~17.0 m` ilk düşüş).

### Frontend & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- **MPT-76 Yürüyüş Artısı & `160×160` Nişangah Tuvali**: Sabit eğilme `6.8 px`, sabit ayakta `8.5 px`, eğilip yürüme `~15.5 px`, `Shift` yavaş yürüme `~23.5 px`, tam hız **`~29.9 px` (`29.85 px`, kabul aralığı `29–31 px`)**; tam hız + zıplama + ateş geri tepmesinde `160×160` SVG tuvalinde kırpılma olmaz; diğer silahların hedef artısı değişmez.
- **Arkaplansız Yeşil `+` + Çapraz Şırınga HUD**: Sol alt `.hud-heal-syringe-wrap` içinde küçük yeşil `+` (`16×16 / 14×14 / 12×12`) şırınganın (`56×56 / 48×48 / 40×40`) `2 px` üstünde (`0 px` çakışma), arkaplansız/kutusuz görünür; 4 durum (hasarlı, 100 HP, healing, depleted `#4A5260`) doğru renklenir; `+30 HP` toast'ı `+` ikonunun `8 px` üstünden yükselir.
- **`Kwc M11 Uzi` Yazımı**: Ana ekran, lobi, `DeployOverlay`, `DeathOverlay`, Poligon üst barı, ESC menüsü ve Kill Feed `aria-label` metinlerinin tamamında **`Kwc M11 Uzi`** görünür; eski büyük harfli kısaltma kalmaz.
- **Kill Feed Büyütülmüş Silah İkonları**: Silah adı yerine masaüstü & tablette **`40×15 px`**, telefonda **`32×12 px`** (`8:3` oran, `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"`, letterbox/gerilme yok) görünür; satır yüksekliği ve hizası bozulmaz; tam silah adı `aria-label`, `KAFA` rozeti hemen sağında kalır.
- **Responsive (`1280×800`, `1024×768`, `390×844`)**: Tablette `.hud-vitals-cluster` (`bottom: 20..124px`) ile `.touch-joystick` (`bottom: 144..276px`) arasında **`20 px` temiz dikey açıklık (`0 px` çakışma)** ve sağ alt `54×54` dokunmatik `İğne` tuşu korunur; telefonda `.hud-vitals-cluster` (`~112×86px`, `bottom: 72..158px`) sağ alt şeritten `82 px`, alt banner'dan `14 px` ayrı durur (`0 px` taşma, `0` konsol/sayfa hatası).
