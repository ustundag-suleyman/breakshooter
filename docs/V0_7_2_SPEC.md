# breakshooter v0.7.2 Teknik Kapsam ve Sözleşme

## 1. Özet ve Sürüm Bilgisi
- **Proje:** `breakshooter` (`/Users/suleymanustundag/OpenBot/Shared/breakshooter`)
- **Önceki Sürüm:** `v0.7.1`
- **Hedef Sürüm:** `v0.7.2` (`package.json`, `shared/package.json`, `backend/package.json`, `frontend/package.json` -> `0.7.2`; `APP_VERSION = 'v0.7.2' as const`)
- **Yayın Akışı (Kullanıcı Onaylı):** Tasarım + Backend (paralel) -> Frontend + canlı tarayıcı doğrulaması -> **QA turu bu sürüm için kullanıcı talimatıyla pas geçilir** -> Release/DevOps canlı yayın (GitHub `main`, `v0.7.2` etiketi, Render Frankfurt + Vercel production).

---

## 2. Onaylanan Değişiklikler

### 2.1. Sarsılmaz MPT-76 (`WEAPONS.rifle`) Denge, Hareket Artısı ve Hareket Dağılımı
- **Şarjör ve Yedek Cephane:** `magazineSize: 25` (önceki `30`), `reserveAmmo: 125` (önceki `120`) -> HUD ve silah kartlarında `25 / 125`.
- **Atış Hızı:** `fireRatePerSec: 9.0` (önceki `9.5`, ~%5 düşüş).
- **Yürürken Hedef Artısı Genişliği (+%50):**
  - Mevcut durumda tam hız yürürken (`walkSpeed = 5.5 m/s`, hipfire `adsBlend = 0`) MPT-76 artı boşluğu `8.5 + (5.5 * 0.7) * 0.85 ≈ 11.77 px`.
  - `v0.7.2`'de yalnız **Sarsılmaz MPT-76** (`activeSlot === 'primary' && weaponId === 'rifle'`) için tam hız yürürken hedef artı boşluğu **+%50** artırılarak **`~17.7 px`** olur (`8.5 + 10.8 * 0.85 = 17.68 px`).
  - Hesap kuralı (yalnız MPT-76 için `moveSpread`):
    - `moveRatio = speed < 0.15 ? 0 : Math.min(1, speed / PLAYER_PHYSICS.walkSpeed)`
    - Ayakta: `moveSpread = 10.8 * moveRatio` (dururken `0` -> `gap = 8.5 px`; Shift yavaş yürümede `ratio = 0.7` -> `moveSpread = 7.56`, `gap ≈ 14.9 px`; tam hız yürürken `ratio = 1.0` -> `moveSpread = 10.8`, `gap ≈ 17.7 px`).
    - Eğilerek: `moveSpread = -2 + 10.8 * moveRatio * 0.75` (eğilip sabit dururken `-2` -> `gap = 6.8 px`; eğilip yürürken `speed = 3.0 m/s`, `ratio = 0.545` -> `moveSpread ≈ 2.42`, `gap ≈ 10.6 px`).
  - Diğer silahlar (`shotgun`, `smg`, `pistol`) mevcut `moveSpread` formülünü (`isCrouching ? -2 : Math.min(6, speed * 0.7)`) korur.
- **Yürürken Mermi Dağılımı (Ortak Tek Kaynak `shared/src/physics.ts`):**
  - `FirearmConfig` arayüzüne opsiyonel `moveSpreadRad?: number` alanı eklenir.
  - Yalnızca `WEAPONS.rifle` için `moveSpreadRad: 0.009` tanımlanır (diğer silahlarda tanımsız / `0`).
  - `generatePelletDirections(baseDir, weapon, isCrouching, isGrounded = true, rng = Math.random, horizontalSpeed = 0)` geriye dönük uyumlu 6. opsiyonel `horizontalSpeed` parametresi alır (ayrıca yardımcı `computeEffectiveSpreadRad(weapon, isCrouching, isGrounded, horizontalSpeed)` dışa aktarılır):
    - Havada (`!isGrounded`): mevcut hava dağılımı aynen korunur (Sarsılmaz için `Math.max(baseSpreadRad * airSpreadMultiplier, 0.032)` = `0.032 rad`).
    - Yerde (`isGrounded`):
      - `base = isCrouching ? weapon.baseSpreadRad * 0.75 : weapon.baseSpreadRad`
      - `speedRatio = horizontalSpeed < 0.15 ? 0 : Math.min(1, horizontalSpeed / PLAYER_PHYSICS.walkSpeed)`
      - `crouchMoveFactor = isCrouching ? 0.75 : 1.0`
      - `effectiveSpread = base + (weapon.moveSpreadRad ?? 0) * speedRatio * crouchMoveFactor`
  - Sarsılmaz efektif dağılım değerleri (`20 m` mesafede sapma yarıçapı):
    - Ayakta sabit: `0.006 rad` (~12 cm)
    - Eğilip sabit: `0.0045 rad` (~9 cm)
    - Eğilip yürürken (`3.0 m/s`): `~0.0082 rad` (~16.4 cm)
    - Shift yavaş yürürken (`3.85 m/s`): `~0.0123 rad` (~24.6 cm)
    - Tam hız yürürken (`5.5 m/s`): `0.015 rad` (~30.0 cm, havadakinin ~yarısı)
    - Havada: `0.032 rad` (~64.0 cm)
  - Hem `backend/src/match/MatchEngine.ts` (sunucu tarafındaki `Math.hypot(shooter.vx, shooter.vz)`) hem `frontend/src/game/GameEngine.ts` (Poligon'daki `Math.hypot(this.poligonState.vx, this.poligonState.vz)`) bu parametreyi geçirir.

### 2.2. El Bombası Fırlatma Mesafesi Artışı (`GRENADE_CONFIG`)
- `throwSpeed`: `21.0` -> **`24.5`**
- `throwUpwardBoost`: `3.6` -> **`4.1`**
- Diğer bomba sabitleri (`gravity: 18.0`, `fuseSeconds: 2.0`, `maxDamage: 30`, `minDamage: 8`, `fullDamageRadiusMeters: 1.5`, `blastRadiusMeters: 5.0`, `maxCarry: 1`, `bounceRestitution: 0.42`, `groundFriction: 0.72`) korunur.
- Fizik sonucu (düz atış `pitch = 0`, `eyeHeight = 1.62 m`): İlk yere temas mesafesi `~13.75 m` -> **`~17.0 m`** (+%24 menzil); düz ve normal +15° atışta `6.0 m` tavana çarpmaz (`y_max ≈ 2.09 m` düz, `4.77 m` +15°).

### 2.3. Tabanca (`PISTOL_CONFIG` — Tisaş M1911) Yedek Cephane Artışı
- `magazineSize: 7` (korunur)
- `reserveAmmo`: `14` -> **`21`** (`7 / 21`, 3 tam yedek şarjör).

### 2.4. Can Yenileme İğnesi (Şırınga) HUD Yenilemesi
- **Konum:** Sol alt HUD (`.hud-vitals-cluster`) içinde **sağlık göstergesinin (`♥ 100 HP`) hemen üstünde** yer alır (`flex-direction: column; align-items: flex-start`).
- **Görünüm:** **Arkaplansız, çerçevesiz, kutusuz** (`background: transparent; border: none; box-shadow: none; padding: 0`); tıpkı altındaki kutusuz `♥ 100 HP` gibi doğrudan oyun sahnesi üstünde keskin pixel-art gölgeyle (`drop-shadow` / `text-shadow`) okunur.
- **İçerik:** **45° çapraz pixel-art şırınga görseli** + hemen sağında sade **`E` harfi** (`[E]` kutusu, `×1` veya `+30` etiket kalabalığı yok; arkaplan yok).
- **Durumlar:**
  - Hak varken (`healCharges > 0`, `hp < maxHp`): canlı zümrüt yeşil serumlu çapraz şırınga + parlak beyaz/yeşil `E` (can `<= 50 HP` iken hafif yeşil `drop-shadow` nefesi).
  - Can tamken (`healCharges > 0`, `hp === maxHp`): net ama sakin yeşil çapraz şırınga + sade `E` (düşük dikkat dağıtıcılık).
  - Uygulanırken (`isHealing === true`, `600 ms`): parlak yeşil parıltılı çapraz şırınga + altında ince (`3 px`) yeşil ilerleme çizgisi; tamamlanınca mevcut `+30 HP` yükselen toast'ı (şırınga üstünden çakışmadan yükselir).
  - Hak bittiğinde (`healCharges === 0 && !isHealing`): soluk gri / düşük opaklık (`~0.35`) çapraz şırınga + soluk gri `E`.
- **Responsive & Tablet:** Tablet dokunmatik sağ alt `İğne` tuşu korunur; masaüstü (`1280×800`), tablet (`1024×768`) ve telefon (`390×844`) görünümlerinde 0 px taşma ve 0 çakışma sağlanır.

---

## 3. Klasör Sahipliği ve Sınırlar
- `design/` (**Tasarımcı**): `DESIGN_SYSTEM.md`, `SCREENS_AND_FLOWS.md`, `HANDOFF_SPLIT.md` — v0.7.2 arkaplansız çapraz şırınga + `E` HUD tasarımı, yeni silah/tabanca değerleri (`25/125`, `7/21`, MPT-76 yürüyüş artısı `~17.7 px`) ve bomba menzili güncellemeleri.
- `shared/` & `backend/` (**Backend**): `package.json`, `shared/package.json`, `backend/package.json` (`0.7.2`), `shared/src/types.ts`, `shared/src/constants.ts`, `shared/src/physics.ts`, `backend/src/match/MatchEngine.ts`, ilgili backend testleri.
- `frontend/` (**Frontend**): `frontend/package.json` (`0.7.2`), `Icons.tsx` (çapraz pixel-art şırınga), `MatchHud.tsx`, `GameEngine.ts` (MPT-76 hareket artısı + Poligon `horizontalSpeed` spread), `global.css`, `WeaponCardGrid.tsx` / metin kontrolleri (gerekiyorsa), `frontend.test.ts` ve canlı tarayıcı doğrulaması.
- Yayın (**Release/DevOps**): Kullanıcı QA muafiyeti doğrultusunda Frontend tamamlanınca commit, `v0.7.2` etiketi, GitHub push ve Render Frankfurt + Vercel production dağıtımı.
