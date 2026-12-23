# breakshooter v0.4 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından onaylanan 10 maddelik `v0.4` oynanış, tabanca, silah bazlı yakınlaştırma, ADS hareket dengesi, akıcı fare/silah kontrolü, ölüm yere düşme animasyonu ve pixel-art skor tablosu kapsamı için **Tasarımcı -> Backend -> Frontend -> QA/Reviewer -> Release/DevOps** ekiplerinin tek doğruluk kaynağıdır.

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.4'`
- **Paket Sürümleri (`package.json`)**: `0.4.0` (`root`, `shared`, `backend`, `frontend`)
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **Korunan Canlı Güvenlik ve Özellikler**: `TRUST_PROXY=1`, `CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip`, sıkı `CORS_ORIGIN` allowlist, IP bazlı oda şifre limiti (`rateLimiter.ts`), `v0.2` tablet/telefon uyumluluğu ve `v0.3` 3 sn/10 sn alt orta stamina barı, 4 köşe hasar vinyeti, kırmızı 12 cal fişek şarjör animasyonu, belirgin isabet sesi ve maç sonu MVP özellikleri korunur.

---

## 1. El Bombası: Maç Başına Tek Kullanım, Yenilenme Yok (#1)

- **Çok Oyunculu Maç (`MatchEngine.ts`)**:
  - Her oyuncu maç başında (`MatchEngine` kurucusunda) **`1` adet** el bombası ile başlar (`GRENADE_CONFIG.maxCarry = 1`, `GRENADE_CONFIG.refillOnRespawn = false`).
  - Oyuncu bombayı attığında `grenades` **`0`** olur ve **maç boyunca bir daha yenilenmez** (ölüp yeniden doğduğunda `spawnPlayer` içinde `player.grenades` sıfırlanmaz/yenilenmez).
  - Bomba yalnızca **yeni bir maç başlatıldığında** tekrar `1` olur.
  - `grenades === 0` iken `player:switch_slot({ slot: 'grenade' })` ve `player:throw_grenade` istekleri sunucuda reddedilir; istemci Scroll döngüsü `grenade` slotunu otomatik atlar.
- **Poligon Antrenman (`GameEngine.ts`, `MatchHud.tsx`)**:
  - `GRENADE_CONFIG.poligonRegenSeconds = 0` (otomatik yenilenme süresi tamamen kaldırılır).
  - Poligon'a girişte `1` el bombası verilir; atıldıktan sonra yenilenmez ve geri sayım çubuğu gösterilmez.
- **Metin Güncellemeleri**:
  - `DeathOverlay`, `DeployOverlay` ve `HowToPlayCard` metinlerinde "el bombası yenilenir" / "4 sn yenilenme" ifadeleri kaldırılır; "el bombası maç başına 1 adettir" bilgisi gösterilir.

---

## 2. Yeni Tabanca (`Tisaş M1911`) — 7/14 Cephane ve Scroll Geçişi (#2)

### Ekipman ve Tip Sözleşmesi (`shared/src/types.ts`, `shared/src/constants.ts`)
- `WeaponId` ana silah seçimi olarak kalır: `'shotgun' | 'rifle' | 'smg'`.
- `FirearmId = WeaponId | 'pistol'` (ateşli silahlar ortak tipi; `MatchShotEvent.weaponId` artık `FirearmId` tipindedir).
- `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'`
- `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'`
- `EQUIPMENT_SLOTS = ['primary', 'pistol', 'knife', 'grenade'] as const`

### Tabanca Sabitleri (`PISTOL_CONFIG`)
| Özellik | Değer |
| :--- | :--- |
| `id` | `'pistol'` |
| `typeLabel` | `'Tabanca'` |
| `name` | `'Tisaş M1911'` |
| `shortName` | `'M1911'` |
| `damagePerPellet` | `24` (tam vücut, headshot çarpanı yok) |
| `pellets` | `1` |
| `fireRatePerSec` | `4.5` (`~222 ms` atış aralığı, yarı otomatik) |
| `semiAuto` | `true` (istemcide her sol tık basışında 1 net atış; basılı tutunca tarama yapmaz) |
| `magazineSize` | **`7`** |
| `reserveAmmo` | **`14`** (toplam `21` mermi; yeniden doğuşta `7/14` yenilenir) |
| `reloadSeconds` | `1.35` |
| `moveSpeedMultiplier` | `1.08` |
| `adsZoomFactor` | **`1.15`** (`75° / 1.15 ≈ 65.22°`) |
| `baseSpreadRad` | `0.008` |
| `airSpreadMultiplier` | `2.6` |
| `falloffStartMeters` | `18` |
| `falloffEndMeters` | `42` |
| `minDamageRatio` | `0.72` |
| `maxRangeMeters` | `65` |

- `shared/src/constants.ts` içinde ortak yardımcı: `getFirearmConfig(id: FirearmId): FirearmConfig` ve `getFirearmAdsZoomFactor(weaponId: WeaponId, activeSlot: EquipmentSlot): number`.

### Sunucu & Ağ Cephane Durumu (`PlayerNetState`, `MatchEngine.ts`)
- `PlayerNetState` yeni alanları:
  - `pistolAmmo: number` (`0..7`)
  - `pistolReserveAmmo: number` (`0..14`)
  - `isAds: boolean`
- `activeSlot === 'pistol'` iken:
  - `player:shoot` tabanca cephane ve `PISTOL_CONFIG` değerlerini kullanır; `match:shot` olayında `weaponId: 'pistol'`, `match:hit_confirm` olayında `source: 'pistol'`, kill feed / death info'da `weaponId: 'pistol'` gönderir.
  - `player:reload` tabancayı (`7/14`) doldurur; başka slota geçince `isReloading` iptal edilir.
  - `activeSlot === 'primary'` ile `activeSlot === 'pistol'` arasında hızlı makro istismarını önlemek için `nextShotAllowedAtMs` ateşli silahlar arasında korunur.
- Yeniden doğuşta (`spawnPlayer`): ana silah cephanesi + `pistolAmmo = 7`, `pistolReserveAmmo = 14` yenilenir; `grenades` **yenilenmez**.

### Scroll, Klavye ve Tablet Slot Geçişi
- **Fare tekerleği (`Scroll`)**: Çift yönlü döngüsel geçiş: `primary -> pistol -> knife -> grenade -> primary`. Bomba `0` ise `grenade` atlanır (`primary -> pistol -> knife -> primary`).
- **Klavye kısayolları**:
  - Çok oyunculu maçta: `1` Ana Silah, `2` Tabanca (`M1911`), `3` Taktik Bıçak, `4` El Bombası, `Q` son iki slot arası hızlı geçiş.
  - Poligon Antrenman'da: `1 / 2 / 3` ana silah seçimi (`Beretta` / `MPT-76` / `UZI`, `primary` slota geçer ve ana silah + tabanca cephanesini yeniler; bomba yenilenmez), `4` Tabanca (`M1911`), `5` Taktik Bıçak, `6` El Bombası, `Q` son iki slot; **Scroll** her iki modda da `Ana Silah <-> Tabanca <-> Bıçak <-> Bomba` döngüsünde çalışır.
- **Tablet**: Sağ alt dokunmatik slot şeridi 4 slota genişler (`Silah`, `M1911`, `Bıçak`, `Bomba`).
- **1P/3P Görsel & Ses**:
  - 1P ve 3P keskin pixel-art **Tisaş M1911** 3D modeli (koyu çelik sürgü, ahşap/ceviz kabza panelleri, namlu ağzı, nişangah arpacık/gez, hareketli sürgü & şarjör parçası).
  - 1P şarjör animasyonu (`1.35 sn`): tabanca hafif yana yatar, şarjör kabzadan aşağı çıkar, yeni 7'lik şarjör yukarı tok oturur, üst sürgü geriye çekilip bırakılır.
  - `AudioEngine.ts`: keskin orta-yüksek tınılı `.45` tabanca atış sesi + faz-kilitli tabanca şarjör değiştirme sesi (`playReload('pistol')`).
  - `WeaponPixelSprite.tsx`: HUD için keskin `64×24` pixel-art M1911 SVG ikonu.

---

## 3. Silah Bazlı Yakınlaştırma Seviyeleri ve %20 Hız Düşüşü (#3, #4, #5, #6)

### Yakınlaştırma Tablosu (`adsZoomFactor` her silah tanımında)
| Silah | `adsZoomFactor` | Hedef Kamera FOV (`75° / zoom`) | ADS Fare Hassasiyet Çarpanı (`1 / zoom`) |
| :--- | :---: | :---: | :---: |
| **Beretta Superpoze (Pompalı)** | **`1.10`** | **`68.18°`** | `0.909` |
| **Tisaş M1911 (Tabanca)** | **`1.15`** | **`65.22°`** | `0.870` |
| **M11 UZI** | **`1.20`** | **`62.50°`** | `0.833` |
| **Sarsılmaz MPT-76 (Otomatik Tüfek)** | **`1.25`** | **`60.00°`** | `0.800` |

- Sağ tık **bas/bırak (hold-to-ADS)** davranışı korunur (`primary` ve `pistol` slotlarında çalışır; `knife`, `grenade`, şarjör doldurma, ölüm, ESC menüsü veya odak kaybında otomatik kapanır).
- `ADS_ZOOM_FACTOR = 1.25` geriye dönük uyumluluk için tutulur; gerçek hesap her zaman `getFirearmAdsZoomFactor(weaponId, activeSlot)` üzerinden yapılır.

### Yakınlaştırmada %20 Hareket Hızı Düşüşü (#6)
- `PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80` (**-%20 hız**).
- `PlayerMoveInput` ve `PlayerInputPacket` içine `ads?: boolean` alanı eklenir (`sanitizePlayerInput` içinde `ads: Boolean(input.ads)` olarak temizlenir).
- **Sunucu otoritesi (`MatchEngine.ts`)**: `ads` bayrağı yalnızca oyuncunun `activeSlot === 'primary' || activeSlot === 'pistol'` olduğu ve `!player.isReloading` durumunda geçerli kabul edilir; aksi halde sunucu `ads = false` uygular.
- **Ortak deterministik fizik (`shared/src/physics.ts`)**:
  - `effectiveAds = Boolean(input.ads)` iken:
    - Hızlı koşma devre dışı kalır (`canSprint = !isCrouching && !effectiveAds && input.sprint && hasMoveInput && !sprintExhausted && stamina > 0`), dolayısıyla ADS sırasında stamina harcanmaz ve normal hızda dolmaya devam eder.
    - Yatay hız `baseSpeed * speedMult * PLAYER_PHYSICS.adsMoveSpeedMultiplier` (`× 0.80`) ile çarpılır (yürürken ve eğilirken de %20 daha yavaş hareket).
  - İstemci tahmini (`LocalPredictionController`) aynı `ads` bayrağını `PlayerInputPacket` içinde gönderir ve mutabakatta (reconciliation) birebir tekrar oynatır — sıfır kauçuk-bant (rubber-banding) hatası.

---

## 4. Yeniden Doğuş Koruması: 3 Saniye (#7)

- `PLAYER_PHYSICS.spawnProtectionSeconds`: `2.0` -> **`3.0`** (`3000 ms`).
- Sunucu (`MatchEngine.spawnPlayer`), sol üst koruma çubuğu (`MatchHud.tsx`), 3P kalkan süresi ve arayüz açıklamaları (`DeployOverlay`, `DeathOverlay`, `HowToPlayCard`) `PLAYER_PHYSICS.spawnProtectionSeconds` (`3 sn`) değerini kullanır.
- İlk ateş / bıçak / bomba eylemi doğuş korumasını anında sonlandırmaya devam eder.

---

## 5. TurboDuty Benzeri Akıcı Fare ve 1P Silah Kontrol Hissiyatı (#8)

### Ham ve Pürüzsüz Fare Girişi (`GameEngine.ts`)
- **Ham fare hareketi (`unadjustedMovement`)**: `canvas.requestPointerLock({ unadjustedMovement: true })` denenir (işletim sistemi fare ivmelenmesini kapatır); desteklemeyen tarayıcıda hatasız biçimde standart `canvas.requestPointerLock()` yedeğine düşer.
- **Sıçrama (spike) koruması**: Pointer Lock kazanıldıktan sonraki ilk `2` olayda ve tek olayda anormal büyük delta sıçramalarında (`Math.abs(dx) > 320 || Math.abs(dy) > 320`) tarayıcı/macOS pointer-lock zıplama hatası bastırılır.
- **Sıfır yapay gecikmeli doğrudan nişan**: `yaw` ve `pitch` fare hareketiyle anında güncellenir; nişangah ve kamera ham fareye birebir, gecikmesiz yanıt verir.
- **Silah bazlı orantılı ADS hassasiyeti**: Yakınlaştırma sırasında hassasiyet `1 / activeAdsZoomFactor` oranıyla pürüzsüz ölçeklenir.

### Yaylı 1P Silah Ağırlığı, Salınım (Sway) ve Geçiş Hissiyatı (`WeaponModels.ts`, `GameEngine.ts`)
- **Kritik sönümlü fare salınımı (Mouse Sway)**: Fare dönüş hızına tepki veren yumuşak yaylı yatay/dikey kayma (`±0.030 m`) ve hafif bilek yuvarlanması (`±0.055 rad`); ADS açıkken `%70` oranında sönümlenerek nişangahın kaya gibi sabit kalması sağlanır.
- **Yana yürüme eğimi (Strafe Roll) & Hareket Ağırlığı**: `A/D` yan yürüyüşte 1P silaha yumuşak yana eğilme (`±0.036 rad`), yürüme/koşmada sekiz (figure-8) ritimli akıcı bob, zıplamada hafif yükselme ve yere inişte iniş hızına orantılı ağırlık çökmesi (`landingDip`).
- **Akıcı Geri Tepme & Çekiş Animasyonu**:
  - Yaylı üstel geri tepme toparlanması (sarsıntısız, keskin ve tok).
  - Silah/slot değiştirirken **`180 ms`** hızlı aşağıdan yukarı çekiş (draw) animasyonu.
  - Yakınlaştırmaya giriş/çıkış **`~95 ms`** pürüzsüz interpolasyon (`ADS_LERP_RATE = 30`).
- `prefers-reduced-motion: reduce` açıkken salınım/bob genlikleri `%70` azaltılır, kamera mikro-eğimi kapatılır.

---

## 6. Ölümde Yere Düşme Animasyonu (1P & 3P) (#9)

### 1P Yerel Oyuncu Yere Düşme (`GameEngine.ts`, `GameView.tsx`, `AudioEngine.ts`)
- **Süre**: **`0.75 sn`** (`DEATH_FALL_DURATION_SEC = 0.75`).
- **Tetikleme**: Çok oyunculu maçta yerel oyuncu canlıyken öldüğünde (`isAlive: true -> false`, `!awaitingDeploy`) veya ölümcül `match:damage_taken` (`isFatal: true`) geldiğinde başlar.
- **Kamera & Silah Hareketi**:
  - 1P silah/ekipman ilk `0.22 sn` içinde aşağı doğru ekrandan düşer.
  - Kamera göz yüksekliği (`1.62 m` / `1.06 m`) yerçekimi eğrisiyle (`t^2` hızlanarak) **`0.22 m`** zemin seviyesine iner ve ~`0.58 sn` civarında hafif tek bir zemin oturması (mikro-sekme) yapar.
  - Kamera yana doğru **`±62°`** (`±1.08 rad`, saldırgan yönüne göre sağa veya sola) devrilir ve pitch hafifçe yukarı (`+0.18 rad`) bakar; ekrana yumuşak koyu kırmızı ölüm vinyeti (`0 -> 0.55`) yayılır.
  - ~`0.42 sn` anında tok, kısa yere düşme sesi (`AudioEngine.playDeathFall()`) çalar.
- **DeathOverlay Geçişi**:
  - `HudTelemetry` içine `deathFallActive: boolean` ve `deathFallProgress: number` (`0..1`) eklenir.
  - `GameView`, `DeathOverlay` ekranını `0.75 sn` düşme animasyonu tamamlandıktan sonra gösterir (bu sırada sunucunun 5 sn doğuş geri sayımı normal akmaya devam eder).
  - `prefers-reduced-motion: reduce` aktifse süre `0.35 sn`, kamera yatışı en fazla `15°` ve sekme kapalı uygulanır.

### 3P Diğer Oyuncuların Yere Devrilmesi (`CharacterRig.ts`, `GameEngine.ts`)
- Rakip veya takım arkadaşı canlıyken öldüğünde (`isAlive: true -> false`) haritadan anında yok olmaz:
  - **Devrilme fazı (`0.00–0.45 sn`)**: Karakter olduğu yerde geriye/yana (`±88°`, `~1.54 rad`) devrilir, gövde zemine (`y = 0.16 m`) oturur, kollar/bacaklar hafif açılır, eldeki silah görünmez olur, takım isim etiketi anında gizlenir.
  - **Yerde kalma fazı (`0.45–1.85 sn`)**: Yere düşmüş karakter kısa süre yerde görünür kalır.
  - **Kapanış (`1.85–2.20 sn`)**: Temiz biçimde gizlenir (`root.visible = false`) ve tüm eklem dönüşleri bir sonraki doğuş için sıfırlanır.
  - Oyuncu erken doğarsa veya odadan çıkarsa animasyon anında sıfırlanır.

---

## 7. Pixel-Art Temalı Skor Tabelası ve Skor Tabloları (#10)

Paylaşılan görseldeki üst orta canlı skor çubuğu (`image.png`) ve tüm skor yüzeyleri **keskin pixel-art FPS temasına** geçirilir (`#DA463E` / `#484141` marka paleti, `--font-pixel` (`Silkscreen`), `0px` keskin piksel köşeler, çift katmanlı piksel çerçeve, sert `3px` piksel gölge, yuvarlak nokta yerine kare piksel rozetler):

1. **Üst Orta Canlı Skor Tabelası (`MatchHud.tsx` — `.hud-score-capsule` & `.hud-poligon-capsule`)**:
   - Yuvarlatılmış yumuşak cam kapsül kaldırılır; keskin köşeli, 2px koyu dış çerçeveli (`#120E0E`), 2px iç piksel bevel kenarlıklı, sert gölgeli (`0 4px 0 rgba(14,10,10,0.88)`) arcade skor tabelası tasarlanır.
   - Sol **Kırmızı Takım** kanadı (`#DA463E` piksel kenar vurgusu + piksel kare rozet + büyük `--font-pixel` skor), orta **Saat / Hedef / Son Vuruş** piksel koyu yuvası (`#191414`), sağ **Mavi Takım** kanadı (`#3B82F6` piksel kenar vurgusu + piksel kare rozet + büyük `--font-pixel` skor).
   - Poligon üst bilgi çubuğu ve silah/slot butonları da aynı keskin pixel-art çerçeve diline uyarlanır.
2. **Oyun İçi `Tab` Skor Tablosu (`ScoreboardOverlay.tsx`)**:
   - Keskin pixel-art dış/iç çerçeve, `--font-pixel` oda & takım başlıkları, piksel kare canlı/ölü durum göstergeleri (`■` / `✕`), 1px piksel satır çizgileri, belirgin `(Sen)` vurgusu ve yüksek kontrastlı `K`, `D`, `Hasar`, `Ping` sütunları.
3. **Maç Sonu Genel Tablo & MVP Ekranı (`MatchEndOverlay.tsx`)**:
   - Aynı keskin pixel-art tema dili: keskin çerçeveli kazanan başlığı, altın piksel çerçeveli **MAÇIN MVP'Sİ** kartı (pixel taç + keskin gölge) ve 8 sütunlu (`#`, `Takım`, `Oyuncu`, `Öldürme`, `Ölme`, `K/D`, `Hasar`, `Ping`) responsive pixel-art genel tablo (`1280×800`, `1024×768`, `390×844` sıfır yatay taşma).

---

## 8. Kalite ve Kabul Kriterleri
- `npm run typecheck`, `npm test`, `npm run build` sıfır hata ile geçer.
- Yeni birim/entegrasyon testleri:
  - Bomba maç başına 1 adet (yeniden doğuşta yenilenmez, yeni maçta 1 ile başlar; Poligon regen 0).
  - Tabanca (`Tisaş M1911`): `7/14` cephane, `24` hasar, `4.5/sn` ateş hızı, `1.35 sn` kısmi/tam reload, slot geçişinde reload iptali, yeniden doğuşta `7/14` yenilenme, `match:shot` / `kill_feed` `weaponId: 'pistol'`.
  - Silah bazlı ADS yakınlaştırma (`shotgun: 1.10`, `pistol: 1.15`, `smg: 1.20`, `rifle: 1.25`) ve `stepPlayerPhysics` + sunucu `ads: true` ile tam **%20 hareket hızı düşüşü** (`× 0.80`) + sprint kilidi (bıçak/bombada ADS hız düşüşü uygulanmaz).
  - `PLAYER_PHYSICS.spawnProtectionSeconds === 3.0` (`3000 ms` doğuş koruması).
  - `EQUIPMENT_SLOTS` Scroll döngüsü (`primary -> pistol -> knife -> grenade`, `0` bomba atlama), 1P ölüm düşüş eğrisi, 3P devrilme yaşam döngüsü.
- Canlı tarayıcı doğrulaması (`1280×800`, `1024×768` tablet, `390×844` telefon): 0 konsol hatası, 0 yatay taşma, pixel-art skor tabelası (`border-radius: 0`), `Tab` ve Maç Sonu pixel-art tabloları, tabanca `7/14` + Scroll geçişi, silah bazlı FOV (`68.18°` / `65.22°` / `62.5°` / `60°`), 1P/3P ölüm yere düşme animasyonu ve 3 sn doğuş koruması doğrulanır.
