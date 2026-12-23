# breakshooter v0.5 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından onaylanan `v0.5` bölgesel vuruş hasarları (kafa / üst gövde / alt gövde), UZI atış hızı dengesi, `Shift` ile yavaş yürüme (`-%30`, hızlı koşmanın kaldırılması), geliştirilmiş yürüyüş/kamera hissiyatı ve tüm silahlarda daha geniş hedef artısı kapsamı için **Tasarımcı -> Backend -> Frontend -> Release/DevOps** ekiplerinin tek doğruluk kaynağıdır. *(Not: Kullanıcı bu sürüm için ayrı QA/Reviewer turunu açıkça atlamıştır; bu nedenle Backend, Frontend ve Release/DevOps tüm otomatik testleri ve canlı doğrulamaları eksiksiz yürütür.)*

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.5'`
- **Paket Sürümleri (`package.json`)**: `0.5.0` (`root`, `shared`, `backend`, `frontend`)
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **Korunan Canlı Güvenlik ve Özellikler**: `TRUST_PROXY=1`, `CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip`, sıkı `CORS_ORIGIN` allowlist, IP bazlı oda şifre limiti, `v0.4` maç başı tek bomba, `Tisaş M1911` (`7/14`), silah bazlı ADS (`1.10x/1.15x/1.20x/1.25x`) & `-%20` hareket hızı, `3 sn` doğuş koruması, 1P/3P ölüm düşüşü, pixel-art skor tabelaları ve MVP özellikleri korunur.

---

## 1. Bölgesel Vuruş Hasarları (Kafa / Üst Gövde / Alt Gövde) ve UZI Atış Hızı (#1)

### Silah Hasar ve Atış Hızı Tablosu (`shared/src/constants.ts`)
| Silah | ID | Kafa (`head`) | Üst Gövde (`upper`) | Alt Gövde (`lower`) | Atış Hızı (`fireRatePerSec`) | Not |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Sarsılmaz MPT-76** | `rifle` | **`18`** | **`13`** | **`10`** | `9.5` | `damagePerPellet = 13` (üst gövde tabanı) |
| **M11 UZI** | `smg` | **`15`** | **`10`** | **`8`** | **`11.4`** | MPT-76 (`9.5`) × `1.20` = tam **+%20** daha hızlı; `damagePerPellet = 10` |
| **Tisaş M1911 (Tabanca)** | `pistol` | **`22`** | **`16`** | **`12`** | `4.5` | `damagePerPellet = 16`, yarı otomatik `7/14` |
| **Beretta Superpoze** | `shotgun` | — | — | — | `1.4` | **Aynı kalır**: `10 × 8` saçma (`zoneDamage` tanımsız; tüm gövdede mevcut saçma hasarı) |

### 3 Bölgeli Hitbox Sınırları (`shared/src/constants.ts`, `shared/src/physics.ts`)
Karakterin gerçek 3D eklem oranlarına (`CharacterRig.ts`: ayakta `1.80 m`, eğilirken `1.25 m`) birebir hizalanır:

```ts
export type HitZone = 'head' | 'upper' | 'lower';

export interface FirearmHitZoneDamage {
  head: number;
  upper: number;
  lower: number;
}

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
```

- **Ortak Yardımcılar (`shared/src/physics.ts`)**:
  - `classifyPlayerHitZone(hitY: number, playerBaseY: number, isCrouching: boolean): HitZone`:
    - `relY = hitY - playerBaseY`
    - `relY >= bounds.upperMaxY` -> `'head'`
    - `relY >= bounds.lowerMaxY` -> `'upper'`
    - Aksi halde -> `'lower'`
  - `calculateWeaponDamage(weapon: FirearmConfig, distanceMeters: number, hitZone?: HitZone): number`:
    - `baseDamage = (weapon.zoneDamage && hitZone) ? weapon.zoneDamage[hitZone] : weapon.damagePerPellet`
    - Mevcut mesafe hasar düşümü (`falloffStartMeters`, `falloffEndMeters`, `minDamageRatio`) `baseDamage` üzerinden aynı formülle uygulanır (`Math.max(1, Math.round(baseDamage * ratio))`).

### Ağ Protokolü ve Sunucu/Poligon Entegrasyonu
- `shared/src/types.ts` ek alanları (geriye uyumlu opsiyonel alanlar):
  - `FirearmConfig`: `zoneDamage?: FirearmHitZoneDamage`
  - `ShotHitInfo`: `hitZone?: HitZone`
  - `MatchHitConfirmEvent`: `hitZone?: HitZone`, `isHeadshot?: boolean`
  - `MatchDamageTakenEvent`: `hitZone?: HitZone`
  - `MatchKillFeedEvent`: `isHeadshot?: boolean`
  - `PlayerDeathInfo`: `isHeadshot?: boolean`
- **Sunucu (`MatchEngine.ts`)**:
  - `handleShoot` içinde her isabet noktasında `hitZone = classifyPlayerHitZone(closestPoint.y, pose.y, pose.isCrouching)` hesaplanır.
  - `firearm.zoneDamage` tanımlı silahlarda (`rifle`, `smg`, `pistol`) hasar `calculateWeaponDamage(firearm, closestDist, hitZone)` ile hesaplanır; `shotgun` için bölgesel ayrım yapılmaz (`hitZone` hasarı değiştirmez, `isHeadshot = false`).
  - `match:shot` (`hits[i].hitZone`), `match:hit_confirm` (`hitZone`, `isHeadshot`), `match:damage_taken` (`hitZone`), `match:kill_feed` (`isHeadshot`) ve `lastDeath` (`isHeadshot`) güncellenir.
- **Poligon (`GameEngine.ts`)**:
  - Poligon mankenlerine yapılan atışlarda da aynı `classifyPlayerHitZone` + `calculateWeaponDamage(weapon, bestDist, hitZone)` çalışır.
  - `poligonLastDamageText` bölgesel silahlarda bölge bilgisini gösterir (örn. `Kafa -18`, `Üst Gövde -13`, `Alt Gövde -10`); pompalıda mevcut toplam hasar metni korunur.
- **Kafa Vuruşu Görsel & Ses Geri Bildirimi (`MatchHud.tsx`, `AudioEngine.ts`)**:
  - `AudioEngine.playHit(isKill, source, isHeadshot)`: `isHeadshot === true` iken yüksek ve belirgin kask/kafa tınısı (`3100 -> 2200 Hz` keskin klik + `1850 Hz` metalik kask yankısı) çalınır.
  - `MatchHud.tsx`:
    - `hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill'` — kafa vuruşunda altın-amber (`#FBBF24`) keskin hitmarker (öldürücü kafa vuruşunda `#FF5A52` + altın dış parlama).
    - Kayan hasar sayısında (`FloatingDamageEvent.isHeadshot`) kafa vuruşları altın renk ve `★ KAFA` ön etiketi / yıldız vurgusu ile gösterilir.
    - Kill Feed ve `DeathOverlay` satırlarında `isHeadshot === true` ise kompakt keskin `0px` pixel-art `KAFA` rozeti gösterilir.

---

## 2. Shift ile Yavaş Yürüme ve Hızlı Koşmanın Kaldırılması (#2)

- **Temel Kural**:
  - `Shift` ile hızlı koşma (sprint, `7.8 m/s` hız, `3 sn` dayanıklılık/stamina tüketimi ve `YORGUN` durumu) **tamamen kaldırılır**.
  - Yerine **`Shift` = Yavaş Yürüme** eklenir: normal hareket hızından (`walkSpeed = 5.5 m/s`) tam **`%30` daha yavaş** (`slowWalkSpeedMultiplier = 0.7`, `slowWalkSpeed = 3.85 m/s`).
  - Eğilme (`Ctrl` / `C`, `crouchSpeed = 3.0 m/s`) aktifken eğilme hızı uygulanır (`Shift` ile üst üste binip ekstra yavaşlatmaz).
  - `Shift` yavaş yürüme tüm yönlerde (ileri, geri, yan, çapraz) sınırsız çalışır (stamina harcamaz) ve sağ tık yakınlaştırma (`ADS`, `0.80x`) ile birlikte sorunsuz çalışır (`3.85 × 0.80 = 3.08 m/s`, yani `walkSpeed * 0.7 * 0.8 * speedMult`).
- **Ortak Sabitler, Tipler, Doğrulama ve Fizik (`shared/`)**:
  - `shared/src/constants.ts` -> `PLAYER_PHYSICS`:
    - `walkSpeed: 5.5` (varsayılan WASD hareket hızı)
    - `slowWalkSpeedMultiplier: 0.7` (normal hareketten `-%30` daha yavaş)
    - `slowWalkSpeed: 3.85` (`5.5 * 0.7`)
    - `crouchSpeed: 3.0`
    - `adsMoveSpeedMultiplier: 0.8`
  - `shared/src/types.ts`:
    - `PlayerMoveInput` ve `PlayerInputPacket`: `walk?: boolean` eklenir (`sprint: boolean` geriye uyumluluk için korunur, ancak artık hız artışı sağlamaz).
  - `shared/src/validation.ts`:
    - `sanitizePlayerInput`: `walk: input.walk === true`, `sprint: false`, `ads: input.ads === true`.
  - `shared/src/physics.ts` -> `stepPlayerPhysics`:
    - `const isSlowWalking = !isCrouching && input.walk === true && hasMoveInput;`
    - `baseSpeed = isCrouching ? PLAYER_PHYSICS.crouchSpeed : isSlowWalking ? PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slowWalkSpeedMultiplier : PLAYER_PHYSICS.walkSpeed;`
    - `vx = wishX * baseSpeed * speedMult * adsMult; vz = wishZ * baseSpeed * speedMult * adsMult;`
    - `sprint: true` gönderilse dahi asla `walkSpeed` üstünde hız verilmez; `stamina` her zaman `PLAYER_PHYSICS.maxStamina` (`100`), `sprintExhausted = false`, `staminaRegenDelayRemaining = 0` döner.
- **İstemci ve Arayüz (`frontend/`)**:
  - `GameEngine.ts`: `ShiftLeft` / `ShiftRight` artık `walk: true` (ve `sprint: false`) olarak işlenir ve gönderilir. Hızlı koşma bayrağı (`isSprinting`) yerine `isSlowWalking` durumu yürütülür (`!isCrouching && move.walk && horizSpeed > 0.1`).
  - `MatchHud.tsx` & `global.css`: Alt orta hızlı koşma dayanıklılık çubuğu (`.hud-stamina-wrap`, `PixelBoltGlyph`, `YORGUN` etiketi) **kaldırılır**.
  - `TabletTouchControls.tsx`: Joystick üst eşik otomatik koşu (`AUTO_SPRINT_THRESHOLD`, `autoSprinting`, `▲` sprint oku) **kaldırılır**; joystick tam itişte normal hızda, hafif itişte analog orantılı yavaş hızda hareket eder (`onMoveChange(forward, strafe, false)`).
  - `HowToPlayCard.tsx`: `Shift` satırı **`Yürü`** — `"Normal yürüyüşten -%30 yavaş"` olarak güncellenir.

---

## 3. Karakter Yürüyüş Hissi, Çok Hafif Kamera Sarsıntısı ve Ayak Sesi (#3)

- **Saf, Test Edilebilir Yürüyüş Kamerası Hesaplayıcısı (`frontend/src/game/equipment.ts` -> `evaluateWalkCameraBob`)**:
  - Yerde yürürken/yavaş yürürken/eğilirken adım fazına (`walkBobPhase`) bağlı, yumuşak ve doğal kamera baş salınımı hesaplar (`stance: 'walk' | 'slowWalk' | 'crouch'`):
    - **Normal Yürüyüş (`walk`, `5.5 m/s`)**: dikey `±0.024 m` (`sin(2 * phase)` — her adımda bir iniş/çıkış), yatay `±0.012 m` (`cos(phase)` — sol/sağ ağırlık aktarımı), mikro roll `±0.0060 rad` (`≈ ±0.34°`), mikro pitch `±0.0030 rad`.
    - **Shift Yavaş Yürüme (`slowWalk`, `3.85 m/s`, `-%30`)**: daha sakin — dikey `±0.014 m`, yatay `±0.007 m`, mikro roll `±0.0035 rad` (`≈ ±0.20°`), mikro pitch `±0.0018 rad`.
    - **Eğilme (`crouch`, `3.0 m/s`)**: dikey `±0.011 m`, yatay `±0.006 m`, mikro roll `±0.0028 rad`, mikro pitch `±0.0014 rad`.
  - **ADS Sönümlemesi**: Sağ tık yakınlaştırma açıkken (`adsBlend: 0..1`) kamera salınım genliği **`%75` azaltılır** (`adsScale = 1 - 0.75 * adsBlend`), böylece nişangah hedef üzerinde kaya gibi sabit kalır.
  - **Yere İniş Oturması (`cameraLandingDip`)**: Havadan yere inişte iniş hızına orantılı yumuşak kamera çökmesi (`max -0.055 m`, yaylı toparlanma) ve hafif iniş ayak darbesi sesi.
  - **Yumuşak Geçiş & Durma**: Hareket başladığında ve durduğunda kamera ofsetleri sarsıntısız biçimde `exp(-12 * dt)` ile sıfırlanır.
  - **`prefers-reduced-motion: reduce`**: Kamera baş salınımı, roll ve iniş sarsıntısı kapatılır (`0`).
- **Ayak Sesi İyileştirmesi (`AudioEngine.ts`)**:
  - `playFootstep` içinde sol/sağ adım alternasyonu (`stepAlternator`) ile hafif perde farkı (`±6%`) ve AVM zeminine uygun sıcak, tok alt katman eklenir; yürüyüş adım fazı ile kamera iniş anı birebir senkronlanır.
  - `Shift` ile yavaş yürürken ayak sesi belirgin biçimde daha yumuşak (`~%45` ses düzeyi) ve adım aralığı hıza orantılı daha seyrek çalınır.

---

## 4. Tüm Silahlarda Daha Geniş Hedef Artısı (Crosshair) (#4)

- `frontend/src/components/MatchHud.tsx` -> `DynamicCrosshair` (`120×120` SVG çerçevesi içinde) genel olarak ~%35–40 daha geniş, okunaklı ve ferah hale getirilir:
  - **Sarsılmaz MPT-76 (`rifle`)**: `baseGap = 8.5 - 3.0 * adsBlend` (`8.5 -> 5.5`), `len = 11.0 - 2.0 * adsBlend` (`11.0 -> 9.0`), `strokeWidth = 2.2`, merkez nokta `r = 1.4` (eski `gap 6->3.5 / len 8->6.5`).
  - **M11 UZI (`smg`)**: `baseGap = 11.0 - 3.5 * adsBlend` (`11.0 -> 7.5`), `len = 9.0 - 1.5 * adsBlend` (`9.0 -> 7.5`), `strokeWidth = 2.2`, merkez nokta `r = 1.4` (eski `gap 8->5.2 / len 6->5.0`).
  - **Tisaş M1911 (`pistol`)**: `baseGap = 7.0 - 2.4 * adsBlend` (`7.0 -> 4.6`), `len = 8.0 - 1.5 * adsBlend` (`8.0 -> 6.5`), `strokeWidth = 2.0`, merkez nokta `r = 1.4` (eski `gap 5->3 / len 5.5->4.5`).
  - **Beretta Superpoze (`shotgun`)**: `baseR = 19.0 - 2.8 * adsBlend` (`19.0 -> 16.2`), yay yarım kirişi `6.5`, `strokeWidth = 2.4`, merkez nokta `r = 1.6` (eski `r 14->12`).
  - **Taktik Bıçak & El Bombası (orantılı uyum)**: Bıçak `tickOffset = meleeSwingActive ? 16 : 12`, çizgi uzunluğu `5 px`; El Bombası daire yarıçapı `r = 14`.
  - Dinamik hareket/ateş/hava dağılım tepkisi (`spreadPx`) ve ADS'te toplanma akıcılığı korunur; `Shift` yavaş yürüyüşte hareket dağılımı doğal olarak normal yürüyüşten daha düşük kalır.

---

## 5. Küçük v0.4 Kalite İyileştirmeleri (Dahil)
- **Strict Boolean Girdi Doğrulaması (`shared/src/validation.ts`)**: `sanitizePlayerInput` içinde `ads: input.ads === true` ve `walk: input.walk === true` (yalnızca gerçek `boolean` `true` kabul edilir, `sprint: false`).
- **Maç Sonu Sıra Sütunu Pixel Fontu (`frontend/src/styles/global.css`)**: `.scoreboard-table td.num.rank-cell` için `font-family: var(--font-pixel)` specificity düzeltmesi yapılır.

---

## 6. Kabul ve Doğrulama Kriterleri
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- Yeni birim/entegrasyon testleri:
  - `classifyPlayerHitZone` (ayakta `0.00–0.80 / 0.80–1.42 / 1.42–1.80`, eğilirken `0.00–0.45 / 0.45–0.90 / 0.90–1.25`).
  - `calculateWeaponDamage`: MPT-76 (`18/13/10`), UZI (`15/10/8` ve `fireRatePerSec === 11.4`), M1911 (`22/16/12`), Superpoze (`10` sabit, bölge farkı yok) ve mesafe falloff uyumu.
  - `MatchEngine` bölgesel hasar, `isHeadshot` olayları (`match:hit_confirm`, `match:kill_feed`, `lastDeath`) ve `sanitizePlayerInput({ ads: 'false', walk: 'true', sprint: true })` -> `ads: false, walk: false, sprint: false`.
  - `stepPlayerPhysics`:
    - Normal WASD hızı `walkSpeed * speedMult` (`5.5 m/s` @ `1.0x`), `sprint: true` gönderilse dahi asla hız artışı olmaz (`5.5 m/s` tavanı, `stamina === 100`, `sprintExhausted === false`).
    - `walk: true` (Shift) tüm yönlerde (`W`, `S`, `A`, `D`, çapraz) normal hızın tam `%70`'i (`0.70x` = `3.85 m/s` @ `1.0x`, yani `-%30`).
    - `walk: true` + `ads: true` birlikte çalışır (`5.5 * 0.7 * 0.8 = 3.08 m/s`).
    - `crouch: true` + `walk: true` durumunda `crouchSpeed` (`3.0 m/s`) uygulanır, ekstra yavaşlatma yapılmaz.
  - `evaluateWalkCameraBob`: dururken `0`, `walk` > `slowWalk` > `crouch` genlik sıralaması ve düşük sınırları, ADS'te `%75` sönümleme, `reducedMotion: true` iken `0`.
- Frontend canlı tarayıcı kontrolü (`1280×800`, `1024×768`, `390×844`): 0 konsol/sayfa hatası, 0 yatay taşma, stamina barının kaldırılmış olması, `HowToPlayCard` `Shift = Yürü (-%30)` metni, Poligon'da kafa/üst/alt vuruş hasarları (`18/13/10`, `15/10/8`, `22/16/12`), `Shift` ile `-%30` yavaş yürüme hızı, genişletilmiş hedef artısı ölçüleri ve yürüyüş kamerası salınımı.
- Canlı yayın sonrası Render Frankfurt (`/health` -> `v0.5`, sıkı CORS, temiz `/api/rooms`) ve Vercel (`https://breakshooter.vercel.app`) tarayıcı doğrulaması.
