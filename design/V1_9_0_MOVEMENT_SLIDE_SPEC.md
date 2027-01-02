# Breakshooter v1.9.0 — Hareket, Sprint/Stamina, BO7 Omnimovement Slide & G Bomba Tasarım Şartnamesi

> **Sürüm:** `v1.9.0` (Baz: `v1.8.7` / `1f45164`)  
> **Durum:** Onaylı Kapsam — Geliştirmeye Hazır Nihai Tasarım Spesifikasyonu  
> **Kapsam:** Yeniden dengelenmiş yürüme/çömelme/silah hızları, `Shift` ile her yöne hızlı koşma (BO7 Omnimovement Sprint) ve Stamina/Yorulma sistemi, `Ctrl` (Toggle) çömelme ve otomatik ayağa kalkma, `C` ile her yöne Kayma (Slide) + Slide-Cancel, `G` ile hızlı el bombası ele alma, HUD Stamina barı, Nasıl Oynanır modalı, 1P/3P animasyon & ses kuralları, Tablet dokunmatik sprint+slide etkileşimi, Poligon uyumu ve **zorluk bazlı Bot Sprint + Bot Slide yapay zekâsı**.  
> **İlgili İş Bölümü Belgesi:** [`design/HANDOFF_SPLIT_V1_9_0.md`](./HANDOFF_SPLIT_V1_9_0.md)

---

## 1. Hareket Hızları & Silah/Ekipman Çarpan Matrisi

v1.9.0 ile yavaş yürüme (`Shift` -%30) tamamen kaldırılır. Temel hareket hızı hafifçe düşürülerek (`-%10`) nişan kararlılığı artırılır; buna karşılık `Shift` ile dinamik her yöne koşma (Sprint) ve `C` ile patlayıcı kayma (Slide) eklenir.

### 1.1 Temel Fizik Sabitleri (`PLAYER_PHYSICS`)

| Parametre | v1.8.7 (Eski) | v1.9.0 (Yeni) | Not |
|---|---|---|---|
| `walkSpeed` | `5.50 m/s` | **`4.95 m/s`** | `-%10` temel yürüme hızı |
| `crouchSpeed` | `3.00 m/s` | **`2.80 m/s`** | Tek sessiz hareket duruşu |
| `sprintSpeedMultiplier` | *(kaldırılmıştı)* | **`1.25`** | Yeni yürümenin `+%25`'i |
| `sprintSpeed` | *(kaldırılmıştı)* | **`6.1875 m/s`** | `4.95 × 1.25` (her yöne) |
| `slowWalkSpeedMultiplier` / `slowWalkSpeed` | `0.70` / `3.85` | **Kaldırıldı** | `Shift` artık yalnızca Sprint |
| `adsMoveSpeedMultiplier` | `0.80` | **`0.80`** | Aynı kalır (`3.96 m/s` temel ADS) |
| `standingHeight` / `standingEyeHeight` | `1.80` / `1.62 m` | **`1.80` / `1.62 m`** | Aynı kalır |
| `crouchingHeight` / `crouchingEyeHeight` | `1.25` / `1.06 m` | **`1.25` / `1.06 m`** | Aynı kalır |
| `slidingHeight` / `slidingEyeHeight` | *(yok)* | **`1.25` / `0.95 m`** | Çömelme hitbox'ı + daha alçak 1P göz seviyesi |
| `maxStamina` | `100` | **`100`** | Tam dayanıklılık |
| `staminaDrainPerSec` | *(yok)* | **`25`** | `4.0 sn` kesintisiz sprint |
| `staminaRegenPerSec` | *(yok)* | **`25`** | `4.0 sn` tam dolum |
| `staminaRegenDelaySec` | *(yok)* | **`0.8`** | Sprint/Slide sonrası toparlanma gecikmesi |
| `staminaExhaustedRecoveryThreshold` | *(yok)* | **`20`** | `%20` dolana kadar tekrar sprint açılamaz |
| `slideDurationSec` | *(yok)* | **`0.65`** | Tam kayma süresi |
| `slideStartSpeed` | *(yok)* | **`8.0`** | Anlık başlangıç itişi (`m/s`) |
| `slideEndSpeed` | *(yok)* | **`2.5`** | Sürtünmeyle bitiş hızı (`m/s`) |
| `slideStaminaCost` | *(yok)* | **`20`** | Başlangıç anında tek seferlik kesinti |
| `slideCooldownSec` | *(yok)* | **`0.8`** | Bitiş veya iptal sonrası anti-spam bekleme |
| `slideCancelGraceSec` | *(yok)* | **`0.12`** | Aynı `C` basışıyla yanlışlıkla anında iptali önler |
| `fireSprintSuppressSec` | *(yok)* | **`0.22`** | Ateş/bıçak/bomba sonrası kısa sprint bastırma penceresi |

### 1.2 Silah, Ekipman & CTF Bayrak Hız Tablosu

| Ekipman / Durum | Eski Çarpan | Yeni Çarpan | Yürüme (`m/s`) | Sprint (`m/s`) | Çömelme (`m/s`) | ADS Yürüme (`m/s`) | Slide Başlangıç (`m/s`)* |
|---|---|---|---|---|---|---|---|
| **Rifle (Sarsılmaz MPT-76)** | `1.00x` | **`1.00x`** | `4.950` | `6.188` | `2.800` | `3.960` | `8.000` |
| **Shotgun (Beretta DT11)** | `1.00x` | **`1.00x`** | `4.950` | `6.188` | `2.800` | `3.960` | `8.000` |
| **Grenade (El Bombası)** | `1.00x` | **`1.00x`** | `4.950` | `6.188` | `2.800` | — | `8.000` |
| **SMG (Kwc M11 Uzi)** | `1.10x` | **`1.10x`** | `5.445` | `6.806` | `3.080` | `4.356` | `8.000` |
| **Tabanca (Tisaş M1911)** | `1.08x` | **`1.15x`** | `5.693` | `7.116` | `3.220` | `4.554` | `8.000` |
| **Bıçak (Taktik Bıçak)** | `1.12x` | **`1.20x`** | `5.940` | `7.425` | `3.360` | — | `8.000` |
| **Sniper (Barrett M82)** | `0.72x` | **`0.75x`** | `3.713` | `4.641` | `2.100` | `2.970` | `6.000` |
| **CTF Bayrak Taşıyıcı** | `×0.90` | **`×0.90`** | `×0.90` | `×0.90` | `×0.90` | `×0.90` | `×0.90` |

*\*Slide hız ölçeği `Math.min(1.0, moveSpeedMultiplier)` ile hesaplanır: ağır silah (`Barrett M82`, `0.75x`) ve CTF bayrak taşıyıcı (`×0.90`) hız dengesini korur; hafif ekipmanlar (`SMG/M1911/Bıçak`) `8.0 m/s` üst sınırında kalarak harita koridorlarında teleport hissi veya geometri aşımı yaratmaz.*

---

## 2. Deterministik Fizik & Hareket Durum Makinesi

Sunucu (`60 Hz` otorite), İstemci Tahmini (`LocalPredictionController`) ve Poligon modu tek ortak fonksiyon olan `stepPlayerPhysics` üzerinden **birebir deterministik** olarak çalışır.

### 2.1 Hareket Durum Diyagramı

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Walk : "WASD hareketi"
    Walk --> Idle : "Hareket durur"

    Idle --> Crouch : "Ctrl (Toggle)"
    Walk --> Crouch : "Ctrl (Toggle)"
    Crouch --> Idle : "Ctrl (canStandUp) / durgun"
    Crouch --> Walk : "Ctrl (canStandUp) + hareket"
    Crouch --> Sprint : "Shift + hareket (canStandUp & !exhausted)"
    Crouch --> Airborne : "Space (canStandUp -> kalk + zıpla)"

    Walk --> Sprint : "Shift + hareket (!ads & !firing & !exhausted & grounded)"
    Sprint --> Walk : "Shift bırak / Ateş / ADS / Stamina=0 (exhausted)"
    Sprint --> Crouch : "Ctrl (Toggle)"
    Sprint --> Airborne : "Space (zıpla)"

    Sprint --> Slide : "C bas (grounded & stamina>=20 & slideCooldown<=0)"
    Slide --> Walk : "Süre biter (0.65s) veya duvar çarpması (canStandUp)"
    Slide --> Crouch : "Süre biter & !canStandUp / veya Ctrl bas"
    Slide --> Walk : "C tekrar bas (>0.12s, canStandUp)"
    Slide --> Airborne : "Space (Slide-Jump, canStandUp) / Kenardan düşüş"

    Idle --> Airborne : "Space / düşüş"
    Walk --> Airborne : "Space / düşüş"
    Airborne --> Idle : "Yere iniş (durgun)"
    Airborne --> Walk : "Yere iniş (hareket)"
    Airborne --> Sprint : "Yere iniş (Shift + hareket & !exhausted)"
    Airborne --> Crouch : "Yere iniş (crouch açık)"
```

### 2.2 Kesin Geçiş & Öncelik Kuralları

1. **Çömelme (`Ctrl` Toggle — `C` artık çömelmez):**
   - `ControlLeft` veya `ControlRight` (`!e.repeat`) masaüstünde `crouchToggled` bayrağını tersine çevirir (`true ↔ false`).
   - Çömelme kapalıyken `crouch` girdisi `false` gider; tavan alçaksa (`!canStandUp`) fizik motoru oyuncuyu `isCrouching = true` tutar ve üst açıldığı ilk tick'te ayağa kaldırır.
   - **Otomatik Kalkma (`Shift` veya `Space`):** Oyuncu `isCrouching === true` iken:
     - `input.sprint === true` (Shift basılı) gelirse ve `canStandUp(x, y, z, colliders) === true` ise `isCrouching = false` olur. İstemci de yerel `crouchToggled` bayrağını `false` senkronlar. Eğer hareket + stamina uygunsa aynı tick'te **Sprint** başlar; stamina `exhausted` ise en azından ayağa kalkıp **Walk** durumuna geçer.
     - `input.jump === true` ve `isGrounded === true` iken `canStandUp === true` ise aynı tick'te `isCrouching = false` olur ve zıplama (`vy = 6.2 m/s`) gerçekleşir; istemci `crouchToggled = false` senkronlar.
     - `canStandUp === false` (alçak tavan) ise oyuncu çömelmiş kalır; ne sprint açılır ne zıplama tetiklenir.
2. **Sprint (Her Yöne — BO7 Omnimovement):**
   - Koşul: `isGrounded === true` (havada sprint hızı veya stamina tüketimi olmaz), `!isSliding`, `!isCrouching`, `input.sprint === true`, `wishLen > 0.01` (ileri, geri, yan veya çapraz herhangi bir yön), `!effectiveAds`, `!effectiveFiring`, `!sprintExhausted`, `stamina > 0`.
   - **Anında Kesilme (Ateş & ADS):**
     - `input.ads === true` (Sağ Tık / Tablet Nişan) geldiği tick'te sprint anında kesilir ve ADS devreye girer (`0 ms` bekleme).
     - Ateş (`Sol Tık` basılı tutma veya tek atış), bıçak savurma veya bomba fırlatma gerçekleştiğinde: istemci o karede `firing: true` gönderir ve `sprintSuppressRemaining = 0.22 sn` başlatır; sunucu da `handleShoot`, `handleMelee` ve `handleThrowGrenade` içinde aynı `0.22 sn` bastırma penceresini uygular. Böylece tek atışlık silahlarda (M1911, Barrett M82, Pompalı, Bıçak) bile koşma anında ve mutabakat hatasız (rubber-band olmadan) kesilir.
   - Reload (`R`) ve Can İğnesi (`Q`) sprint'i iptal etmez; sprint de bunları iptal etmez.
   - Havaya zıplandığında sprint hızı korunmaz (normal havada yön kontrolüne geçer), stamina tüketimi durur; yere inildiğinde Shift hâlâ basılıysa ve stamina uygunsa sprint kesintisiz devam eder.
3. **Slide / Kayma (`C` — BO7 Omnimovement):**
   - **Tetikleme Koşulu (Edge-Trigger `input.slide === true`):**
     - Yalnızca şu 6 koşulun tamamı sağlandığında tetiklenir:
       1. `!state.isSliding`
       2. `state.isGrounded === true`
       3. Oyuncu o tick'te **hızlı koşuyor** (`wasSprinting || canSprintThisTick`, yani `Shift` + `wishLen > 0.01` + `!ads` + `!firing` + `!sprintExhausted`)
       4. `state.slideCooldownRemaining <= 0`
       5. `state.stamina >= PLAYER_PHYSICS.slideStaminaCost` (`20`)
       6. `wishLen > 0.01`
     - Normal yürürken, dururken, çömelmişken, havadayken, stamina `< 20` veya cooldown dolmadan `C` basılması **hiçbir şey yapmaz** (no-op).
   - **Yön Kilidi (360° Omnimovement):**
     - Tetikleme anındaki normalize hareket vektörü (`wishX / wishLen`, `wishZ / wishLen`) `slideDirX`, `slideDirZ` olarak kilitlenir.
     - İleri, çapraz, sağ/sol yan ve geri her yönde kayılabilir.
     - Kayma süresince WASD yönü değiştirilse bile hız vektörü kilitli yönde kalır; kamera `yaw` ve `pitch` açıları 360° serbestçe döner.
   - **Süre & Hız Eğrisi (Deterministik Polinom — ~3.02 m kayma mesafesi):**
     - `slideRemainingSec`: `0.65` → `0.00`
     - İlerleme: `u = clamp01(1 - slideRemainingSec / 0.65)`, kalan oran: `r = 1 - u`
     - Taban kayma hızı:
       ```ts
       const curveSpeed =
         PLAYER_PHYSICS.slideEndSpeed +
         (PLAYER_PHYSICS.slideStartSpeed - PLAYER_PHYSICS.slideEndSpeed) *
           r * (0.35 + 0.65 * r);
       // u=0.00 -> 8.00 m/s | u=0.25 -> 5.95 m/s | u=0.50 -> 4.36 m/s | u=0.75 -> 3.20 m/s | u=1.00 -> 2.50 m/s
       // Toplam ortalama hız: ~4.65 m/s -> 0.65 sn'de ~3.02 m mesafe
       ```
     - Efektif hız: `slideSpeed = curveSpeed * Math.min(1.0, speedMult)`
     - `vx = slideDirX * slideSpeed`, `vz = slideDirZ * slideSpeed`
   - **Kayma Sırasında Serbest Aksiyonlar:**
     - 360° kamera dönüşü, **Hip-fire (ateş/bıçak/bomba)**, **ADS (Sağ Tık & Barrett M82 dürbün)**, **Reload (`R`)**, **Heal (`Q`)** ve **Slot değiştirme (`1-4/G/Scroll`)** tamamen serbesttir ve kaymayı **kesmez**.
     - Kayma sırasında ADS açıldığında hız profili kilitli kayma eğrisinde kalır (ADS hız çarpanı slide'ı frenlemez).
   - **Slide-Cancel & Erken Bitiş Kuralları:**
     - **Slide-Jump (`Space`):** Kayma sırasında `input.jump === true` ve `isGrounded === true` iken `canStandUp === true` ise:
       - `isSliding = false`, `isCrouching = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`
       - `vy = PLAYER_PHYSICS.jumpVelocity` (`6.2 m/s`), `isGrounded = false`
       - Yatay momentum bunny-hop istismarını önlemek için en fazla `PLAYER_PHYSICS.walkSpeed * 1.15 * speedMult` (`~5.69 m/s` rifle) ile sınırlanır.
       - `canStandUp === false` ise zıplama engellenir ve kayma devam eder.
     - **C ile İptal (`input.slide === true` tekrar basımı):** Kayma başlangıcından en az `0.12 sn` (`slideCancelGraceSec`) geçtikten sonra `C` tekrar basılırsa:
       - `isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`
       - `canStandUp === true` ise otomatik ayağa kalkar (`isCrouching = false`); `false` ise `isCrouching = true` kalır.
     - **Ctrl ile Çömelerek İptal:** Kayma sırasında `Ctrl` (`crouch` toggle) aktif edilirse kayma biter, `slideCooldownRemaining = 0.8` başlar ve karakter çömelmiş (`isCrouching = true`) devam eder.
     - **Duvar Çarpması:** Kayma tick'inde yatay hareket duvarla tam engellenirse (gerçek yer değiştirme hızı `< 1.0 m/s`), kayma duvara takılı kalmadan erken biter (`slideCooldownRemaining = 0.8`, `canStandUp` kontrolüyle ayağa kalkar). Eğik açıyla duvara temas edildiğinde mevcut `resolveHorizontalSlide` duvar boyunca pürüzsüz kaymaya devam eder.
     - **Kenardan Düşüş:** Rampa/basamaktan aşağı `<= 0.36 m` (`maxStepHeight`) inerken step-down snap ile kayma kesilmez; daha yüksek bir platformdan boşluğa düşüp `!isGrounded` olursa kayma iptal olur (`isSliding = false`, `slideCooldownRemaining = 0.8`).
   - **Normal Bitiş (`slideRemainingSec <= 0`):**
     - `isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`
     - `canStandUp(x, y, z, colliders) === true` → otomatik ayağa kalkar (`isCrouching = false`).
     - `canStandUp === false` → alçak tavan altında güvende kalmak için `isCrouching = true` kalır.
4. **Hitbox, Göz Yüksekliği & Mermi Dağılımı:**
   - **Alçak Duruş (`isLowStance = isCrouching || isSliding`):**
     - Çarpışma AABB ve vuruş kutusu (`getPlayerAABB`, `getPlayerHeight`, `classifyPlayerHitZone`): `1.25 m` (`PLAYER_HIT_ZONES.crouching`: alt `< 0.45 m`, üst `0.45–0.90 m`, kafa `>= 0.90 m`).
     - Lag compensation tarihçesi (`PlayerPoseRecord`) `isSliding` (veya birleşik `isLowStance`) bilgisini saklar; kayan oyuncuya ateş edildiğinde sunucu tam olarak alçak `1.25 m` hitbox'ı kullanır.
   - **Göz Yüksekliği (`getPlayerEyeHeight(isCrouching, isSliding)`):**
     - Ayakta: `1.62 m`
     - Çömelme: `1.06 m`
     - Kayma: **`0.95 m`** (hem 1P kamera hem sunucu mermi/bıçak/bomba çıkış noktası birebir aynı!)
   - **Mermi Dağılımı (`computeEffectiveSpreadRad`):**
     - `speedRatio = Math.min(1.15, safeSpeed / PLAYER_PHYSICS.walkSpeed)` (yürüyüşte `1.0`, yüksek hızda hafif artış).
     - `isCrouching && !isSliding` iken `-25%` çömelme isabet bonusu korunur; `isSliding` iken hızlı kayma dengesi gereği çömelme bonusu uygulanmaz, ADS isabeti (örn. Barrett dürbün) hareket katsayısıyla çalışır.

---

## 3. Stamina & Yorulma (Exhausted) Kuralları

| Olay | Stamina Etkisi | `staminaRegenDelayRemaining` | `sprintExhausted` |
|---|---|---|---|
| **Sprint (yerde)** | `-25 / sn` (`100 → 0` tam `4.0 sn`) | `0.8 sn` olarak sabitlenir | `stamina <= 0` olunca `true` |
| **Slide Başlangıcı** | Anında `-20` (koşul: `stamina >= 20`) | `0.8 sn` olarak sabitlenir | `stamina <= 0` olursa `true` |
| **Slide Devam Ederken** | `0` tüketim, **`0` dolum** (donuk) | `0.8 sn` olarak tutulur | Değişmez |
| **Sprint / Slide Bırakıldı** | İlk `0.8 sn` boyunca `0` dolum | `dt` kadar azalır (`0.8 → 0`) | Değişmez |
| **Toparlanma (`delay === 0`)** | `+25 / sn` (`0 → 100` tam `4.0 sn`) | `0` | `stamina >= 20` olunca **`false`** |
| **Yeniden Doğuş / Maç Başlangıcı** | `100` (tam sıfırlanır) | `0` | `false` (`slideCooldown = 0`) |

- **Tasarım Notu:** Stamina `0`'a vurduğunda oyuncu `0.8 sn` gecikme + `0.8 sn` (`20 / 25`) = toplam **`1.6 sn`** sonra tekrar sprint yapabilir; tam dolum `0.8 + 4.0 = 4.8 sn` sürer.

---

## 4. `G` Tuşu ile El Bombası Hızlı Ele Alma Akışı

1. **Standart Mod & Poligon:**
   - Oyuncu canlı, kontrol aktif ve iyileşme/fırlatma animasyonunda değilken `KeyG` (`!e.repeat`) basıldığında:
     - **Aktif slot `grenade` değilse:**
       - `isSlotAllowedInGameMode(gameMode, 'grenade') === true` VE `grenades > 0` ise:
         - Mevcut slot (`'primary' | 'pistol' | 'knife'`) `previousNonGrenadeSlot` olarak kaydedilir.
         - `switchSlot('grenade')` çağrılır (şarjör doldurma iptal olur, ADS kapanır, `180 ms` çekiş animasyonu ve `equip-click` çalar).
         - Atış mevcut kuraldaki gibi **Sol Tık** ile yapılır.
       - Bomba stoğu `0` ise: sessiz no-op (slot değişmez).
     - **Aktif slot zaten `grenade` ise:**
       - `previousNonGrenadeSlot` slotuna geri döner (`isSlotAllowedInGameMode` ile doğrulanır; geçersizse `'primary'`).
2. **Kısıtlı Modlar (`shotgun_only`, `sniper_only`):**
   - `KeyG` tamamen devre dışıdır (sessiz no-op).
3. **Mevcut Kısayolların Korunması:**
   - Çok oyunculuda **`4`** tuşu, Poligon'da **`7`** tuşu ve her iki modda **Fare Tekerleği (`Scroll`)** ile bomba slotuna geçiş birebir korunur.
   - Bu yollarla (4/7/Scroll) bombaya geçildiğinde de `previousNonGrenadeSlot` güncellenir; böylece oyuncu `4` ile bombayı alıp `G` ile bir önceki silahına dönebilir.
4. **Doğuş / Ölüm Sıfırlaması:**
   - Her doğuşta `previousNonGrenadeSlot = 'primary'` olarak sıfırlanır.

---

## 5. HUD, Ekipman Şeridi & Nasıl Oynanır Tasarımı

### 5.1 HUD Stamina Barı (`MatchHud.tsx` & `tokens.css`)

Breakshooter'ın kutusuz pixel-art HUD dilini (`--hud-shadow-pixel`, `0px` keskin köşe, `--font-pixel`, koyu `#120E0E` 1 px piksel kenarlık) birebir sürdürür.

#### Konum & Yerleşim (Sıfır Çakışma Garantisi)
- **Konum:** Sol alt köşedeki `.hud-vitals-cluster` kapsayıcısı içinde, **HP satırının (`.hud-pixel-hp`) hemen altında** (`gap: 6px`).
- **Görsel Hiyerarşi (Yukarıdan Aşağıya):**
  1. `[Q]` Can İğnesi (`PixelSyringeGlyph`)
  2. `♥ 100 HP` (`hud-pixel-hp-row`)
  3. **`⚡` Piksel Stamina Barı (`.hud-stamina-wrap`)**
- **Boyutlar:**
  - **Masaüstü:** Toplam genişlik `148px` (sol `10×12 px` piksel şimşek glifi + `5px` boşluk + `132px` × `7px` keskin bar izi).
  - **Tablet (`is-tablet`, `1024×768`):** Toplam genişlik `126px` (`112px` × `6px` bar izi). `.hud-layer.is-tablet .hud-vitals-cluster` `bottom: 16px` yapılır ve `.touch-joystick` `bottom: 158px` konumuna taşınır → Joystick alt kenarı (`158px`) ile Vitals üst kenarı (`~134px`) arasında **`24px` temiz boşluk** (0 px çakışma).
  - **Telefon (`is-phone`):** `104px` × `5px`.

#### CSS Tasarım Tokenları (`frontend/src/styles/tokens.css`)

```css
/* === v1.9.0 Sprint & Slide Stamina Bar Tokenları === */
--hud-stamina-track: rgba(14, 11, 11, 0.76);
--hud-stamina-border: #120E0E;
--hud-stamina-fill: #E6EDF6;
--hud-stamina-sprint: #67CEFF;
--hud-stamina-slide: #38BDF8;
--hud-stamina-low: #FBBF24;
--hud-stamina-exhausted: #FF5A52;
--hud-stamina-threshold: rgba(250, 247, 245, 0.52);
```

#### Stamina Durum Tablosu

| Durum | Koşul | Bar Dolgu Rengi | Parıltı / Animasyon | Mikro Etiket (Sağ Üst) | Kapsayıcı Opaklık |
|---|---|---|---|---|---|
| **Tam & Beklemede (Idle)** | `stamina >= 99.5 && !isSprinting && !isSliding && !sprintExhausted` | `--hud-stamina-fill` (`#E6EDF6`) | Yok | *(gizli)* | `0.28` (`380ms` yumuşak sönüm) |
| **Normal / Toparlanıyor** | `20 < stamina < 99.5 && !isSprinting && !isSliding && !sprintExhausted` | `--hud-stamina-fill` (`#E6EDF6`) | Yok | *(gizli)* | `1.0` (`120ms`) |
| **Koşuyor (Sprint)** | `isSprinting && stamina > 20` | `--hud-stamina-sprint` (`#67CEFF`) | `0 0 6px rgba(103,206,255,0.50)` | *(gizli)* | `1.0` |
| **Kayıyor (Slide)** | `isSliding` | `--hud-stamina-slide` (`#38BDF8`) | `0 0 8px rgba(56,189,248,0.68)` | `KAYMA` (`#93DBFF`) | `1.0` |
| **Düşük Eşik (<=20%)** | `!sprintExhausted && stamina <= 20` | `--hud-stamina-low` (`#FBBF24`) | `0 0 5px rgba(251,191,36,0.45)` | *(gizli)* | `1.0` |
| **Yorgun (Exhausted)** | `sprintExhausted === true` | `--hud-stamina-exhausted` (`#FF5A52`) | `bs-stamina-exhausted-pulse 750ms infinite` *(reducedMotion: sabit)* | **`YORGUN`** (`#FF9088`) | `1.0` |

- **%20 Eşik Çentiği (`.hud-stamina-threshold-tick`):** Bar izinin solundan tam `left: 20%` noktasında `1px` genişliğinde dikey işaret çizgisi bulunur. Hem yorulma sonrası yeniden sprint eşiğini (`20`) hem de bir kayma başlatmak için gereken minimum maliyeti (`20`) tek bir sezgisel çizgide gösterir.
- **Erişilebilirlik:** `role="progressbar"`, `aria-label="Dayanıklılık"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={Math.round(hud.stamina)}`, `aria-valuetext={hud.sprintExhausted ? 'Yorgun, toparlanıyor' : `${Math.round(hud.stamina)}%`}`.
- **Görünürlük Kuralı:** `showCombatPanels` ile bağlıdır (helikopter inişi, ölüm düşüşü ve ölüm ekranında gizlenir; Poligon ve canlı maçta görünür).

### 5.2 HUD Ekipman Şeridi (`G` & `4`/`7` Etiketleri)

- **Çok Oyunculu (Standart Mod) — `.hud-slot-strip`:**
  - Slot 1: `[1]` + Ana Silah
  - Slot 2: `[2]` + M1911
  - Slot 3: `[3]` + Bıçak
  - Slot 4: **`[4/G]`** + Bomba + `×{hud.grenades}` (eski: `[4]`)
- **Poligon — Üst Bar (`.hud-poligon-weapons`) & Sağ Alt Şerit (`.hud-slot-strip`):**
  - Üst Poligon Barı: `[7/G] Bomba ×{hud.grenades}` (eski: `[7] Bomba ×...`)
  - Sağ Alt Slot Şeridi: **`[7/G]`** + Bomba + `×{hud.grenades}` (eski: `[7]`)
- **Kısıtlı Modlar (`shotgun_only` / `sniper_only`):** Bomba slotu gizli kalır (değişiklik yok).
- **Tablet (`.touch-slot-strip`):** `💣 ×{grenades}` etiketi korunur (klavye tuşu gösterilmez).

### 5.3 Nasıl Oynanır Modalı (`HowToPlayModal.tsx`) Güncel Tuş & Metin Tablosu

`HowToPlayModal` içindeki `.how-to-play-grid` ızgarası 2 sütunlu simetrik düzeni koruyacak şekilde aşağıdaki kesin metinlerle güncellenir:

| Satır / Kart | Başlık (`.how-to-play-label`) | Alt Not (`.how-to-play-note`) | Tuşlar (`<kbd>`) |
|---|---|---|---|
| 1 | `Hareket` | `4 yön + çapraz hareket` | `W` `A` `S` `D` |
| 2 | **`Hızlı Koş`** | **`Her yöne +%25 hız · Stamina tüketir · Ateş/ADS keser`** | **`Shift`** |
| 3 | **`Kayma (Slide)`** | **`Koşarken her yöne kay · Space / C ile kes · Ateş & ADS serbest`** | **`C`** |
| 4 | **`Eğil (Sessiz)`** | **`Aç/kapa · Tek sessiz hareket · Shift/Space ile kalk`** | **`Ctrl`** |
| 5 | `Zıpla` | `Havada dağılım artar · Kayarken Slide-Jump` | `Space` |
| 6 | `Ateş / Vur / At` | `Her doğuşta 1 el bombası` | `Sol Tık` |
| 7 | `Yakınlaştır / Dürbün` | `1.10x–3.20x (Barrett M82 Tam Ekran Dürbün) · -%20 hız` | `Sağ Tık` |
| 8 | **`El Bombası`** | **`Hızlı ele al / tekrar basınca önceki silaha dön`** | **`G`** `/` **`4`** |
| 9 | `Ekipman Değiştir` | `Silah / M1911 / Bıçak / Bomba` | `Scroll` |
| 10 | `Şarjör` | `Yedek mermi sınırlı` | `R` |
| 11 *(tam genişlik, yeşil)* | `Can İğnesi` | `+50 HP · Her doğuşta 1 kez` | `Q` |

- **Alt Kısayol Şeridi (`.how-to-play-shortcuts`):** `1 2 3 4 Slot · G Bomba · Tab Skor · F Tam Ekran · M Ses · Esc Menü`.
- **Pointer-Lock Kartı Alt İpucu (`GameView.tsx`):**
  - **Çok Oyunculu:** `WASD yürü · Shift koş · C koşarken kay (Slide) · Ctrl eğil · G bomba · Q can iğnesi (+50 HP) · Sağ tık nişan/dürbün · Scroll ekipman · R şarjör · Tab skor · ESC menü`
  - **Poligon:** `WASD yürü · Shift koş · C koşarken kay (Slide) · Ctrl eğil · G bomba · Q can iğnesi (+50 HP) · Sağ tık nişan/dürbün · 1-4 silah · 5 M1911 · 6 bıçak · 7/G bomba · ESC menü`

---

## 6. 1P Kamera, FOV, Baş Salınımı, Viewmodel & Ses Kuralları

### 6.1 1P Kamera & Dinamik FOV

| Duruş / Aksiyon | Göz Yüksekliği | Hedef FOV (Normal) | Hedef FOV (`reducedMotion`) | Kamera Yatışı (Roll) | Geçiş Hızı |
|---|---|---|---|---|---|
| **Durma / Normal Yürüme** | `1.62 m` | `75.0°` (`BASE_CAMERA_FOV_DEG`) | `75.0°` | `0°` (+ yürüme bob) | `12 rad/s` |
| **Çömelme (`Ctrl`)** | `1.06 m` | `75.0°` | `75.0°` | `0°` (+ hafif bob) | `16 rad/s` (göz) |
| **Hızlı Koşma (`Shift`)** | `1.62 m` | **`78.0°` (`+3.0°`)** | `75.0°` | `0°` (+ sprint bob) | `10 rad/s` (`~140 ms`) |
| **Kayma (`C` — Hip-fire)** | **`0.95 m`** | **`80.0°` (`+5.0°`)** | `75.0°` | **`±7.0°` (`±0.122 rad`)** | `18 rad/s` (`~100 ms`) |
| **Kayma + ADS** | **`0.95 m`** | **Silah ADS FOV'u** (`75 / zoom`) | Silah ADS FOV'u | `±3.5°` (`reducedMotion`: `0°`) | `30 rad/s` (`ADS_LERP_RATE`) |

- **Kayma Yönüne Uyumlu Kamera Roll Formülü:**
  - Kamera sağ vektörü: `right = (cos(yaw), 0, -sin(yaw))`
  - Kayma sağ izdüşümü: `slideRightDot = slideDirX * right.x + slideDirZ * right.z`
  - Hedef roll (radyan):
    ```ts
    const SLIDE_CAMERA_ROLL_RAD = (7 * Math.PI) / 180; // ~0.1222 rad
    const rollSign = Math.abs(slideRightDot) > 0.25 ? -Math.sign(slideRightDot) : -1;
    const targetSlideRoll = reducedMotion
      ? 0
      : rollSign * SLIDE_CAMERA_ROLL_RAD * (1 - 0.5 * adsBlend);
    ```
  - Sağa kayarken ekran dinamik olarak sağa/dışa yatar, sola kayarken zıt yöne yatar; tam ileri veya geri kayarken tutarlı `-7°` aksiyon yatışı uygular. Kayma bitince `14 rad/s` ile `0°`'ye pürüzsüzce döner.
  - `prefers-reduced-motion: reduce` aktifken: `slideRoll = 0`, `sprint/slide FOV bonus = 0°`, baş salınımı `0`; yalnızca alçak göz seviyesi (`0.95 m`) yumuşak geçişle uygulanır.

### 6.2 Kamera Baş Salınımı (`WALK_CAMERA_BOB_AMPLITUDES`)

`WalkCameraBobStance` tipi `'walk' | 'sprint' | 'crouch' | 'slide'` olarak güncellenir (`'slowWalk'` kaldırılır):

| Stance | `vertical` (m) | `horizontal` (m) | `roll` (rad) | `pitch` (rad) | Referans Hız (`m/s`) |
|---|---|---|---|---|---|
| **`sprint`** | `0.032` | `0.017` | `0.0085` | `0.0042` | `6.1875` |
| **`walk`** | `0.024` | `0.012` | `0.0060` | `0.0030` | `4.95` |
| **`crouch`** | `0.011` | `0.006` | `0.0028` | `0.0014` | `2.80` |
| **`slide`** | **`0`** | **`0`** | **`0`** *(ayrı 7° slideRoll)* | **`0`** | — |

### 6.3 1P Viewmodel (`WeaponModels.ts` — `ViewmodelController`)

- **Sprint Pozu (`sprintBlend: 0 → 1`, `14 rad/s`):**
  - Ateşli silahlarda (`primary` & `pistol`) sprint sırasında namlu hafifçe sola-aşağı taktik taşıma açısına döner: `posOffset = (-0.022, -0.028, 0.018)`, `rotOffset = (pitch: -0.18, yaw: +0.24, roll: +0.16)` (`reducedMotion` iken `%40` genlik).
  - Figure-8 bob frekansı: `crouch = 5.2`, `walk = 8.6`, **`sprint = 11.8`**, `slide = 0`.
  - Ateş veya ADS tetiklendiğinde sprint anında kesildiği için `sprintBlend` hızlı çıkış oranıyla (`26 rad/s`, `~60 ms`) nişan eksenine geri oturur.
- **Slide Pozu (`slideBlend: 0 → 1`, `16 rad/s`):**
  - Hip-fire kaymada silah hafifçe içe-yana taktik canted (eğik) açıya geçer: `posOffset = (-0.018, -0.028, 0.01)`, `rotOffset = (pitch: +0.03, yaw: +0.06, roll: -0.28)` (`~16°` taktik yatış).
  - **ADS açıldığında:** `slideBlend` etkisi `(1 - adsBlend)` ile çarpılarak sıfırlanır; böylece kayarken nişangâh ve Barrett M82 dürbünü tam eksende hizalanır.

### 6.4 Ses Tasarımı (`AudioEngine.ts`)

| Hareket Durumu | Ses Var mı? | Adım Mesafesi (`stride`) | Yerel / Uzak Kazanç Çarpanı | 3D Duyulma Menzili | Not |
|---|---|---|---|---|---|
| **Çömelme (`crouch`)** | **HAYIR (Tam Sessiz)** | — | `0` | `0 m` | Oyundaki tek sessiz hareket duruşu |
| **Normal Yürüme (`walk`)** | **EVET** | `2.00 m` (~2.48 adım/sn) | `1.00×` (mevcut seviye) | `22 m` | Zemin bazlı (`tile` / `asphalt` / `metal`) |
| **Hızlı Koşma (`sprint`)** | **EVET (Daha Hızlı & Belirgin)** | **`1.82 m`** (~3.40 adım/sn) | **`1.32×`** (+`1.08×` perde) | **`28 m`** | Hem yerel hem uzak düşmanlar için taktik bilgi |
| **Kayma (`slide`)** | **EVET (Sürtünme Sesi)** | Tek seferlik zarf (`0.60 sn`) | Yerel `0.30` / Uzak `0.36` | **`24 m`** | Ayak sesi çalmaz; yüzey bazlı sürtünme + rüzgâr |

- **Kayma Sürtünme Sesi Mimarisi (`playSlideStart` / `stopSlide`):**
  - Harici yeni `.m4a` dosyası gerektirmez; hem `realistic` hem `classic` ses modunda sıfır gecikmeli çok katmanlı Web Audio sentez + yüzey filtresi üretir:
    1. **İlk Zemin Temas Darbesi (0–65 ms):** Kısa düşük-orta darbe (diz/bot zemine oturuşu).
    2. **Zemin Sürtünme Katmanı (0–600 ms):** Bandpass filtreli gürültü zarfı — yüzeye göre tonlanır:
       - `tile` (AVM/Taş): `1150 → 620 Hz` (Q `1.6`, parlak kaygan sürtünme)
       - `asphalt` (Liman/Çöl/Kar): `780 → 360 Hz` (Q `1.1`, pütürlü/granüllü sürtünme)
       - `metal` (İskele/Konteyner/Rampa): `1650 → 920 Hz` (Q `2.4`, hafif metalik tınılı sürtünme)
    3. **Hava Akışı (Whoosh, 0–380 ms):** Yalnızca yerel oyuncu için çok hafif `420 → 180 Hz` düşük geçiren rüzgâr vurgusu (`gain: 0.08`).
  - **Slide-Cancel Kesintisi (`stopSlide`):** Yerel oyuncu kaymayı `Space` veya `C` ile erken kestiğinde aktif sürtünme sesi `60 ms` yumuşak fade-out ile anında kesilir; uzaktaki oyuncuların kayma sesleri `isSliding: false` olduğunda yine temizce sönümlenir.

---

## 7. 3P Karakter Animasyonu (`CharacterRig.ts`)

### 7.1 3P Slide Pozu (Diz Bükülü / Gövde Arkaya Yatık — BO7 Stili)

`CharacterRigPoseInput` ve `InterpolatedRemotePose` alanlarına `isSliding?: boolean`, `isSprinting?: boolean`, `slideDirX?: number`, `slideDirZ?: number` eklenir.

- **Yumuşak Geçiş:** `slideBlend` (`0 → 1` `90 ms`, `1 → 0` `120 ms`).
- **Eklem Hedef Değerleri (`slideBlend = 1`):**
  - `pelvisPivot.position.y`: **`0.34 m`** (ayakta `0.80 m`, çömelmede `0.44 m`)
  - `upperRoot.position.y`: **`-0.06 m`**
  - `upperRoot.rotation.x`: **`+0.48 rad` (~`+27.5°` arkaya yatık gövde!)** *(Çömelmedeki `-0.52 rad` öne eğilmenin tam tersi, uzak mesafeden bile anında ayırt edilir!)*
  - `headPivot.rotation.x`: `-curUpperRotX + clampedHeadPitch` (kafa her zaman nişan çizgisine düz bakar)
  - **Ön Bacak (Uzatılmış Kayma Bacağı — Sağ):** `rightHipX = +1.28 rad`, `rightHipZ = +0.08 rad`, `rightKneeX = -0.18 rad`
  - **Arka Bacak (Bükülü Destek Dizi — Sol):** `leftHipX = +0.52 rad`, `leftHipZ = -0.12 rad`, `leftKneeX = -1.32 rad`
  - **Kollar & Silah:** Mevcut silah tutuşu (iki elli tüfek/M1911/bıçak/bomba) aktif kalır; `tLShX -= 0.18`, `tRShX -= 0.18` ile silah arkaya yatık gövdeden öne doğru hedefe doğrultulur.
  - **Omnimovement Alt Gövde Yönü:** Kayma vektörü ile oyuncunun `yaw` açısı arasındaki yatay fark `relSlideYaw` hesaplanır. Alt gövde/kalça kayma doğrultusuna doğru `clamp(relSlideYaw, -0.65, +0.65)` radyan hafifçe açılanır (pelvis/bacaklar kayma yönünü gösterir), üst gövde `upperRoot.rotation.y = -hipYawOffset` ile telafi ederek namlunun daima oyuncunun gerçek nişan açısında kalmasını sağlar.
  - **Nameplate & Kalkan:** `nameplate.position.y = 2.1 - 0.65 * slideBlend` (`1.45 m`); doğuş kalkanı yüksekliği çömelme ile aynı (`0.71×`) ölçeklenir.
  - **Toplam Tepe Yüksekliği:** `~1.18–1.24 m` → Sunucunun `1.25 m` alçak hitbox'ı ile birebir uyumlu!

### 7.2 3P Sprint Pozu (`isSprinting === true`)

- Yürüme döngüsü referans hızı `4.95 m/s`, sprint hızında `speedRatio` `1.25`'e kadar ölçeklenir (`clamp(speedHoriz / 4.95, 0, 1.30)`).
- Sprint sırasında gövde öne eğimi `-0.16 rad` (yürüyüş `-0.09 rad`), adım genliği `+18%`, adım frekansı `11.2`, Kurt bandana kurdeleleri ve CTF sırt bayrağı yüksek hızla daha belirgin dalgalanır.

---

## 8. Tablet Dokunmatik Kontroller (`TabletTouchControls.tsx`)

Yalnızca tablet cihazlarda (`hasTouch && kısa kenar >= 600px`) çalışır; `1024×768` çözünürlükte 0 px çakışma kuralını korur.

### 8.1 360° Joystick Sprint Etkileşimi
- `JOYSTICK_DEADZONE = 0.12` (aynı).
- `JOYSTICK_SPRINT_THRESHOLD = 0.85` (mevcut `JOYSTICK_MAX_RADIUS = 46px` için `>= 39.1px` itiş).
- **Davranış:**
  - `0.12 <= mag < 0.85`: Normal yürüyüş (`sprint: false`), analog ölçekli `forward / strafe`.
  - **`mag >= 0.85` (herhangi bir 360° yönde):** `sprint: true` ve birim yön vektörü (`forward / strafe`) iletilir!
  - Oyuncu çömelmiş (`tabletCrouching === true`) durumdayken joystick `%85+` dışa itilirse (ve üstte engel yoksa) karakter otomatik ayağa kalkar ve `tabletCrouching` `false` senkronlanır.
- **Görsel Geri Bildirim:**
  - Dış halka içinde ince kesikli `%85` sprint eşiği halkası (`rgba(250, 247, 245, 0.14)`).
  - Sprint eşiği aşıldığında `.touch-joystick.is-sprinting`: halka camgöbeği (`rgba(103, 206, 255, 0.72)`), topuz hafif parıltılı ve üst kenarda küçük `KOŞ` rozeti görünür.
  - `sprintExhausted === true` iken eşik aşılırsa `.touch-joystick.is-exhausted`: halka soluk kırmızı-amber (`rgba(255, 90, 82, 0.55)`) ve üst rozet `YORGUN` gösterir.

### 8.2 Bağlamsal `Eğil / Kay / Kalk` Butonu (Ekstra Kalabalık Yok)

Mevcut alt aksiyon satırındaki `⬇ Eğil` butonu (`56×56 px`), oyuncunun anlık hareket durumuna göre 3 temiz bağlamsal moda geçer:

| Anlık Durum | Buton İkonu & Etiketi | Stil Sınıfı | Dokunma Aksiyonu |
|---|---|---|---|
| **Durgun / Normal Yürüme** | `⬇` `Eğil` *(aktifse parlak kırmızı)* | `.touch-btn-sm` (+ `.active` çömelmede) | **Toggle Crouch** (`onToggleCrouch`) |
| **Yerde Koşuyor + Kaymaya Hazır** (`isSprinting && isGrounded && canSlide`) | **`⤨` `KAY`** | `.touch-btn-sm.is-slide-ready` (parlak cyan kenarlık `#38BDF8`, `rgba(56,189,248,0.28)` dolgu) | **Slide Tetikle** (`onTriggerSlide`, crouch'a geçmez) |
| **Kayma Devam Ediyor** (`isSliding`) | **`✕` `KALK`** | `.touch-btn-sm.is-sliding` (parlak beyaz/cyan aktif çerçeve) | **Slide-Cancel** (`onTriggerSlide` → ayağa kalkar) |

- Ayrıca kayma sırasında sağ üst satırdaki **`⬆ Zıpla`** butonuna basmak masaüstündeki `Space` ile birebir **Slide-Jump** yapar.
- Çömelmişken **`⬆ Zıpla`** basılırsa (üst boşluk varsa) ayağa kalkıp zıplar ve `tabletCrouching` otomatik `false` olur.

### 8.3 Tablet `1024×768` Konum & Çakışma Doğrulaması
- Sol alt `.hud-vitals-cluster`: `left: 24px; bottom: 16px` (toplam yükseklik `~118px` → üst kenar `bottom: 134px`).
- Sol joystick `.touch-joystick`: `left: 28px; bottom: 158px; width: 132px; height: 132px` → Alt kenar `158px`, Vitals üst kenarı `134px` → **`24px` temiz boşluk**.
- Sağ alt ekipman, slot şeridi ve aksiyon kümesi mevcut konumlarını (`18px` / `98px` / `150px`) korur; ekstra buton eklenmediği için **0 px çakışma**.

---

## 9. Poligon & Bot Sprint / Slide Tasarımı

### 9.1 Poligon Antrenman (`mode === 'poligon'`)
- Tüm v1.9.0 hareket mekanikleri (yeni hızlar, silah çarpanları, `Shift` 360° Sprint + Stamina/Yorulma, `Ctrl` Toggle Crouch + Shift/Space otomatik kalkma, `C` 360° Slide + Slide-Jump + C-Cancel + 1P kamera/FOV/roll/ses + HUD Stamina bar + `G` bomba ele alma/geri dönme) Poligon'da `stepPlayerPhysics` üzerinden **birebir** çalışır.
- Poligon'da bomba stoğu `0` olduğunda (atıldıktan sonra yeniden dolana kadar) `G` sessiz no-op döner; stok `>= 1` olduğunda `G` anında bombayı ele alır.

### 9.2 Bot Sprint & Bot Slide (v1.9.0 Kapsamında — Adil Paylaşımlı Fizik)

Botlar v1.9.0 ile birlikte hem **hızlı koşma (Sprint)** hem de **taktik kayma (Slide)** yapar.

#### A. Sıfır Avantaj / Paylaşımlı Fizik Kuralı
- Botlar oyuncularla **birebir aynı** `stepPlayerPhysics` fonksiyonuna tabidir:
  - Aynı hızlar (`walkSpeed = 4.95 m/s`, `sprintSpeed = 6.1875 m/s`, `crouchSpeed = 2.80 m/s`, silah çarpanları ve CTF bayrak taşıyıcı `×0.90`).
  - Aynı Stamina kuralları (`100` stamina, `25/sn` = `4.0 sn` kesintisiz koşma, `0.8 sn` toparlanma gecikmesi, `25/sn` = `4.0 sn` tam dolum, `0`'da `sprintExhausted` kilidi ve `%20` toparlanma eşiği).
  - Aynı Slide kuralları (yalnızca yerdeyken ve koşarken tetikleme, `20` stamina başlangıç maliyeti, `0.65 sn` / `8.0 → 2.5 m/s` eğrisi, `0.8 sn` anti-spam cooldown, alçak `1.25 m` hitbox ve `0.95 m` göz yüksekliği).
  - Ekstra hız, sınırsız stamina, daha kısa cooldown veya duvar arkası avantajı **kesinlikle yoktur**.
- **Görsel & İşitsel Adalet:** Kayan botlar tüm oyunculara 3P arkaya yatık/diz bükülü kayma pozu ve `24 m` kayma sürtünme sesiyle; koşan botlar 3P sprint koşu pozu ve `28 m` belirgin sprint ayak sesiyle görünür ve duyulur.
- **Alçak Duruş Nişan Uyumu:** Botların görüş hattı (`canSeeEnemy`), nişan açısı (`computeAimAngles`) ve bomba engel kontrolü (`isSafeGrenadeThrow`) hem kendi kayma göz yüksekliğini (`0.95 m`) hem de kayan düşmanın alçak gövde/kafa yüksekliğini (`chestY = 0.65 m`, `headY = 1.02 m`) kullanır.

#### B. Zorluk Bazlı Bot Hareket Parametreleri (`BOT_DIFFICULTY_CONFIG`)

| Parametre | `easy` (Kolay) | `medium` (Orta) | `hard` (Zor) | Tasarım Amacı |
|---|---|---|---|---|
| `sprintTendency` | **`0.35`** | **`0.70`** | **`0.95`** | Uzun mesafe intikal, CTF ve kovalamada sprint açma eğilimi |
| `sprintStaminaReserve` | **`40`** | **`25`** | **`10`** | Rutin devriyede bu seviyenin altına inince stamina saklama eşiği *(acil kaçış / CTF taşıyıcıda yoksayılır)* |
| `slideChance` | **`0.10`** | **`0.35`** | **`0.65`** | Taktik fırsat doğduğunda (köşe çıkışı / temas / ateş altı kaçış / yakın kapanma) kayma olasılığı |
| `slideDecisionCooldownMs` | **`4800 ms`** | **`2600 ms`** | **`1500 ms`** | Fizik `800 ms` cooldown'una ek AI karar aralığı (robotik spam'ı önler) |

#### C. Bot Sprint Karar Kuralları
- **Sprint Açma Bağlamları:**
  1. **CTF Bayrak Taşıyıcı (`CARRIER`):** Üsse kaçış rotası aktifken ve ateş/ADS yapmıyorken yüksek öncelikle sprint açar (rezerv sınırı aranmaz; `Math.min(1, sprintTendency * 1.4)`).
  2. **İyileşme / Ateş Altında Kaçış (`HEAL_RETREAT` veya son `1.2 sn` içinde hasar & `hp <= 60`):** Kaçış yönüne doğru sprint açar (rezerv sınırı aranmaz).
  3. **CTF Rol Görevi (`DEFENDER_INTERCEPT` / `ESCORT` / `ATTACKER`, hedefe mesafe `> 7.0 m`):** Hedefe yetişmek için `sprintTendency` ile sprint açar.
  4. **Yakın Menzil Kovalama (`ENGAGE`, `shotgun` / `smg` / `knife`, hedef `> range.maxDist` ve ateş etmiyorken):** Mesafeyi kapatmak için sprint açar.
  5. **Uzun Mesafe Devriye / Alarm Araştırma (`PATROL` / `INVESTIGATE`, hedefe kalan mesafe `>= 7.5 m`):** `stamina > sprintStaminaReserve` iken `sprintTendency` olasılığıyla sprint açar (titremeyi önlemek için en az `1.0–2.2 sn` karar histerezisi uygulanır).
- **Sprint Kesme & Yasaklama Kuralları (Anlık — 60 Hz):**
  - Ateş etmeye hazır olunduğunda (görüşte düşman + tepki süresi dolmuş + nişan tolerans içinde + mermi hazır) veya son `220 ms` içinde ateş/bıçak/bomba eylemi gerçekleştiğinde (`sprintSuppressRemaining > 0`) → **`sprint = false`** (ateş ederken sprint anında kesilir).
  - `ads === true` iken (sniper/uzun mesafe rifle nişanı) → **`sprint = false`**.
  - `!isGrounded`, `sprintExhausted`, `isSliding`, `stuckRecoveryTimerMs > 0` veya hareket vektörü `0` iken → **`sprint = false`**.

#### D. Bot Slide Karar Kuralları
Yalnızca fiziksel ön koşullar (`isGrounded && isSprinting && !isSliding && !sprintExhausted && stamina >= 20 && slideCooldownRemaining <= 0`) ve AI `slideDecisionCooldownMs <= 0` sağlandığında şu **3 taktik tetikleyiciden** biri oluşursa `slideChance` olasılığıyla tek tick `slide: true` gönderilir:

1. **Köşe Çıkışı / Temas Anı (`CONTACT_PEEK`):** Bot koşarken yeni bir düşmanla ilk temasa geçtiğinde (`nowMs - targetFirstSeenMs <= 260 ms`, mesafe `4.5–18.0 m`, `sniper` birincil hariç) mevcut sprint vektöründe kayarak agresif peek yapar ve kayma sırasında 360° dönüp ateş edebilir.
2. **Ateş Altında Kaçış (`EVASIVE_DAMAGE`):** Bot son `450 ms` içinde hasar aldığında (`lastDamagedAtMs`) ve koşarak kaçış/strafe/CTF taşıma hattındayken alçak hitbox ve patlayıcı hızla ateş hattından sıyrılır.
3. **Yakın Menzil Kapanma (`GAP_CLOSE`):** `shotgun`, `smg` veya `knife` taşıyan bot `5.0–9.5 m` mesafede koşarak hedefe kapanırken taktik kayma yapar.

- **Anti-Duvar Güvenlik Kontrolü:** Kayma tetiklenmeden önce hedef kayma yönünde en az **`3.2 m` engelsiz yürünebilir hat** (`navGrid.hasWalkableLineOfSight`) şartı aranır; böylece botlar duvara/sütuna çarpıp boşa `20` stamina yakmaz.
- **Anti-Şişme Kuralı:** Başarılı kaymada `slideDecisionCooldownMs = config.slideDecisionCooldownMs`, tutmayan zar denemesinde `900 ms` kısa bekleme uygulanır (80 ms karar döngüsünde olasılığın yapay olarak %100'e tırmanması önlenir).
- **Kayma Sırasında Bot:** Kayma aktifken `sprint: false, slide: false` gönderir (istem dışı erken iptal yapmaz); hedefe dönmeye ve hip-fire ateş etmeye devam eder.
