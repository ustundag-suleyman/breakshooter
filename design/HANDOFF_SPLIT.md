# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.7.3`)

Bu belge, v0.7.3 tasarım değişikliklerinin `shared/`, `backend/` ve `frontend/` alanlarına ayrımını ve kabul ölçütlerini tanımlar. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.7.3`)

| Paket | Sorumlu | `v0.7.3` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | Tasarım sözleşmesi için MPT-76 `moveSpreadRad: 0.0117` (`0.009 × 1.3`), hesaplanan diğer silah değerleri korunur; Beretta DT11 `fireRatePerSec: 1.75` (`1.4 × 1.25`, 6/30) ve KWC M11 Uzi görünen adı güncellenir. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | Yetkili atış doğrulamasında MPT-76 hareket spread payı ×1.3 (`moveSpreadRad: 0.0117`) ve Beretta DT11 atış hızı `1.75/sn` tutarlılığı; gerekli test kapsamı geliştirici uygulama işidir. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | Aktif kullanıcı görünen etiketlerini `[v0.7.3]`, `Beretta DT11`, `KWC M11 Uzi` yap; WeaponCardGrid'de kart kuralları korunur. `PixelSyringeGlyph` 24×24 viewBox ile korunup HUD'da iki kat ölçeklenir: masaüstü `56×56` + `36px E`, tablet `48×48` + `30px E`, telefon `40×40` + `26px E`; arkaplansız ve HP kümesinin üstünde. Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` pixel-art sprite'ı kullan (`24×9px`, telefonda `21×8px` (8:3 sprite oranı, letterbox yok), tam ad `aria-label`); mevcut `KAFA` rozeti sprite'ın yanında kalır. MPT-76 tam hız hedef artısı `~23.0px` (`8.5 + (10.8 × 1.3) × 1.03 = 22.96px`), 1280×800 / 1024×768 / 390×844 ekranlarda çakışma ve taşma kontrol edilir. |

---

## 2. `v0.7.3` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Şırınga HUD 2× Ölçeği** | Can/iyileşme protokolü değişmez. | `.hud-vitals-cluster` dikey; ikon + sade E arkaplansız, çerçevesiz; masaüstü `56×56` + `36px E`, tablet `48×48` + `30px E`, telefon `40×40` + `26px E`. Sağ alt `54×54` tablet dokunmatik İğne butonu değişmez. Telefon ikonu/E yaklaşık `70px`, HP bloğu `112px` genişlikle 390px görünümde taşmaz. |
| **2** | **Kill Feed Silah İkonu** | — | `.kill-feed-weapon-icon`: kaynak silahın küçük pixel-art glyph'i `24×9px` (telefon `21×8px`; 8:3 sprite oranı korunur), ad metni kaldırılır, tam silah adı `aria-label` olarak korunur. Headshot `KAFA` rozeti ikonun bitişiğinde kalır. |
| **3** | **Sarsılmaz MPT-76 Spread ve Hareket Artısı** | `moveSpreadRad: 0.009 → 0.0117`; UI gap formülü `8.5 + spreadPx × 1.03` (spreadPx `10.8 × 1.3`); Backend atış doğrulaması bu artan spread değerini kullanır. | Sabit hedef artısı `8.5px`, tam hız `~23.0px` (`8.5 + (10.8 × 1.3) × 1.03 = 22.96px`); yalnız MPT-76 etkilenir. |
| **4** | **Beretta DT11 Atış Hızı** | `fireRatePerSec: 1.4 → 1.75` (`+%25`), şarjör `6/30` korunur. | Silah adı `Beretta DT11`; kartlarda `/sn` yazılmaz. |
| **5** | **Tisaş M1911 Yedek Cephane (`7 / 21`)** | Ortak `PISTOL_CONFIG.reserveAmmo = 21` ve bunun mevcut testleri korunur. | HUD, Poligon ve doğuş akışlarında `7/21` gösterilir. |
| **6** | **Korunan `v0.7` Temelleri** | Canlı çevrimiçi sayaç (`presence:updated`, `net:ping` `onlineCount`), C toggle + Ctrl hold, tüm güvenlik kuralları korunur. | Bekleme akışları, ekipman kartı sadeleştirmesi, skor tabelaları, touch katmanı ve mevcut animasyonlar korunur. |

---

## 3. Ortak `shared/` Veri ve Fizik Sözleşmesi (`v0.7.3`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.7.3' as const;

// WEAPONS & PISTOL_CONFIG & GRENADE_CONFIG v0.7.3 güncel değerleri:
// WEAPONS.shotgun: damagePerPellet: 10, pellets: 8, magazineSize: 6,  reserveAmmo: 30,
//                  falloffStartMeters: 10, falloffEndMeters: 23, minDamageRatio: 0.35,
//                  baseSpreadRad: 0.058, fireRatePerSec: 1.75, zoneDamage: undefined
// WEAPONS.rifle:   damagePerPellet: 14, pellets: 1, magazineSize: 25, reserveAmmo: 125,
//                  fireRatePerSec: 9.0,  baseSpreadRad: 0.006, moveSpreadRad: 0.0117,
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
  moveSpreadRad?: number; // v0.7.3: yalnızca WEAPONS.rifle için 0.0117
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
    - `const moveSpread = isCrouching ? -2 + 10.8 * 1.3 * moveRatio * 0.75 : 10.8 * 1.3 * moveRatio;`
  - Diğer tüm silahlar (`shotgun`, `smg`, `pistol`): mevcut `isCrouching ? -2 : Math.min(6, speed * 0.7)` korunur.
  - Poligon ateşinde `generatePelletDirections(..., Math.hypot(this.poligonState.vx, this.poligonState.vz))` çağrılır.
- **`frontend/src/components/Icons.tsx` (`PixelSyringeGlyph`)**:
  - `viewBox="0 0 24 24"`, `shapeRendering="crispEdges"`, doğrudan 45° diyagonal 14 integer `<path>` katmanı (`DESIGN_SYSTEM.md §4.2 B` tablosundaki tam koordinatlarla); CSS `rotate()` kullanılmaz.
- **`frontend/src/components/MatchHud.tsx` & `frontend/src/styles/global.css`**:
  - `.hud-vitals-cluster` dikey düzendedir (`flex-direction: column; align-items: flex-start`): DOM sırası önce `.hud-heal-toast` (varsa, `bottom: calc(100% + 8px)`), sonra `.hud-heal-slot` (arkaplansız `PixelSyringeGlyph` + sade `<span>E</span>` + yalnız `isHealing`'de `.hud-heal-progress-bar`), en altta `.hud-pixel-hp` (`♥ 100 HP`).
  - Eski `.hud-heal-meta`, `.hud-heal-qty` (`×1`), `.hud-heal-amount` (`+30`) ve `[E]` köşeli parantezleri `.hud-heal-slot` içinden kaldırılır.

---

## 4. `v0.7.3` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- Aktif görünür uygulama sürümü v0.7.3 olarak etiketlenir; bu tasarım teslimi paket dosyalarını değiştirmez.
- **Sarsılmaz MPT-76**: `magazineSize === 25`, `reserveAmmo === 125`, `fireRatePerSec === 9.0`, `moveSpreadRad === 0.0117`; hareket spread payı `×1.3`, tam hız hedef boşluğu `~23.0 px`; `gap=8.5 + (10.8 × 1.3) × 1.03=22.96 px`.
- **Beretta DT11**: `fireRatePerSec === 1.75` (`1.4/sn` tabanından `+%25`), `6/30`; kartlarda `/sn` yazılmaz.
- **Tisaş M1911**: `magazineSize === 7`, `reserveAmmo === 21` (doğuşta `7/21`).
- **El Bombası**: `throwSpeed === 24.5`, `throwUpwardBoost === 4.1`; düz atış ilk düşüş `~17.0 m`, düz ve `+15°` atışta `6.0 m` tavan altına sığar.

### Frontend & Canlı Tarayıcı Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- **Arkaplansız Şırınga HUD**: Sol alt şırınga + sade E HP üstünde ve 2× ölçüde görünür; tablet sağ alt `54×54` İğne tuşu kalır; 4 durum ve `+30 HP` toast'ı çakışmaz.
- **Kill Feed silah ikonları**: Silah adı yerine `24×9px` pixel-art icon, telefonda `21×8px` (kaynak 8:3 oranı); tam ad `aria-label`, `KAFA` rozeti sprite yanında.
- **MPT-76 Yürüyüş Artısı & Poligon Dağılımı**: Sabit `8.5px`, tam hız `~23.0px`; spread hareket payı `×1.3`, eğilme ve Shift yavaş yürüme mevcut hız oranına göre kademeli ölçeklenir; diğer silahların hedef artısı değişmez.
- **Kartlar, Cephane & Bomba**: Silah kartlarında `Şarjör: 25 / 125` (kompakt `19/14/11 · 25/125`, kartlarda `/sn` yok), HUD'da MPT-76 `25 / 125` ve M1911 `7 / 21`, Poligon/maçta el bombası belirgin biçimde daha uzağa (`~17.0 m`) ulaşır.
- **Responsive (`1280×800`, `1024×768`, `390×844`)**: Tablette sol alt dikey küme joystick'in `28 px` altında çakışmadan durur ve sağ alt `54×54` dokunmatik `İğne` tuşu korunur; telefonda `flex-direction: column` ile şırınga HP üstünde kalır (`82 px` sağ boşluk, `14 px` alt banner boşluğu, `0 px` taşma, `0` konsol/sayfa hatası).
