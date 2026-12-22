# breakshooter v0.2 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından onaylanan 24 maddelik `v0.2` revize listesi ve `v0.1` QA teknik iyileştirmeleri için **Tasarımcı -> Backend -> Frontend -> QA -> Release** ekiplerinin tek doğruluk kaynağıdır.

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.2'`
- **Paket Sürümleri (`package.json`)**: `0.2.0`
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`

---

## 1. Silah Adlandırma, Hasar Dengelemesi (-%20) ve Mermi Sınırı (#11, #12, #22, #23)

Sitedeki **tüm alanlarda** (Bekleme Lobisi silah kartları, Maça Hazırlık `DeployOverlay`, 5 sn Ölüm Ekranı `DeathOverlay`, Poligon Antrenman HUD + ESC silah seçici, Kill Feed, ölüm bilgisi) silahlar iki katmanlı gösterilir:
- **Üst siyah bant (`typeLabel`)**: Tüfek tipi
- **Alt ana başlık (`name`)**: Silah modeli

| WeaponId | Siyah Bant (`typeLabel`) | Silah Adı (`name`) | Hasar (-%20) | Şarjör (`magazineSize`) | Yedek (`reserveAmmo`) | Toplam Mermi |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| `shotgun` | **Pompalı Tüfek** | **Beretta Superpoze** | `8 × 11` (maks. 88) | `6` | `24` | `30` |
| `rifle` | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `19` | `30` | `90` | `120` |
| `smg` | **Hafif Makineli Tüfek** | **M11 UZI** | `12` | `32` | `128` | `160` |

### Mermi Sınırı Kuralları
- Şarjör doldurmada sadece eksik mermi kadar (`loaded = Math.min(magazineSize - ammo, reserveAmmo)`) yedekten aktarılır.
- `ammo === 0 && reserveAmmo === 0` iken şarjör doldurma başlatılmaz; ateş tuşuna basınca metalik kuru tetik sesi çalar.
- Her yeniden doğuşta (`deploy` / `respawn`) şarjör ve yedek mermi tam yenilenir.
- Poligon Antrenman'da da aynı şarjör/yedek mermi sınırı işler; `1 / 2 / 3` ile silah seçildiğinde veya aynı silah yeniden seçildiğinde mermi tam yenilenir.

---

## 2. Ana Ekran, Hızlı Maç, Nasıl Oynanır, 4v4 ve Menü Akışı (#1, #2, #3, #4, #9, #10, #13)

### Ana Ekran (`HomePage`)
- **Sol Panel (Oyuncu Kimliği & Hızlı Aksiyonlar)**:
  1. Kullanıcı Adı girişi
  2. **Hızlı Maç** kutusu (Breakball tarzı): `1v1 | 2v2 | 3v3 | 4v4` format seçicisi + ana `#DA463E` **Hızlı Maç** butonu. Sunucuda `room:quick_match` olayını çağırır; şifresiz, `waiting` durumunda, seçilen formatta boş yeri olan **en dolu ve en eski** odaya katılır. Uygun oda yoksa yeni oda kurmaz, `NO_AVAILABLE_ROOM` döner ve kutu altında bilgilendirici uyarı gösterir.
  3. İkincil butonlar: **Lobi Oluştur** ve **Poligon Antrenman** (`Poligon (Tek Kişilik Test)` metni tamamen kaldırılır).
  4. **Oda Kodu ile Katıl** formu.
- **Sağ Sütun (`home-right-col`)**:
  1. **Açık Odalar** paneli: Boş durum ve bağlantı hatası durumlarında **hiçbir Poligon butonu veya Poligon metni görünmez** (#9).
  2. **Nasıl Oynanır** kartı (Breakball tarzı): Açık Odalar panelinin hemen altında yer alır (#2). `WASD` Hareket, `Shift` Koş (Dayanıklılık), `Space` Zıpla, `Ctrl`/`C` Eğil, `Sol Tık` Ateş, `R` Şarjör, alt şeritte `Tab` Skor · `F` Tam Ekran · `M` Ses · `Esc` Menü kısayollarını gösterir. Eski sayfa altı `controls-footer` kaldırılır.

### 4v4 Modu (#3)
- `MATCH_FORMATS = ['1v1', '2v2', '3v3', '4v4']`
- `FORMAT_TEAM_CAPACITY = { '1v1': 1, '2v2': 2, '3v3': 3, '4v4': 4 }` (maks. 8 aktif oyuncu)
- Kırmızı ve Mavi doğuş odalarına 4. güvenli doğuş noktaları eklenir (`red_1..red_4`, `blue_1..blue_4`), çakışmasız ve spawn duvarları arkasında.

### Oyun İçi Sağ Üst Kontroller, Tam Ekran ve ESC Menüsü (#4, #13)
- Oyun içi sağ üst köşede tıklanabilir kompakt **Tam Ekran** (`F` kısayolu destekli) ve **Menü** (ESC menüsünü açar) butonları görünür; FPS/Ping göstergesi ve Kill Feed ile çakışmaz.
- `ESC` menüsünde (`EscSettingsModal`):
  - **Lobiye Dön** butonu bulunur (#13):
    - Çok oyunculu maçta **Host** için `match:return_lobby` ile odayı bekleme lobisine döndürür (sunucu `playing`, `overtime` ve `finished` durumlarında host'un lobiye dönüşüne izin verir); yanında ikincil **Odadan Çık** butonu da sunulabilir.
    - Çok oyunculu maçta **Host olmayan** oyuncu için `Lobiye Dön` oyuncuyu ana lobiye (ana sayfaya) döndürür.
    - **Poligon Antrenman** modunda `Lobiye Dön` ana sayfaya döndürür.

---

## 3. Oynanış, Harita Zıplama Yükseklikleri, Dayanıklılık, Havada Dağılım ve 3D Silahlar (#14, #18, #19, #21)

### Harita Orta Nesne Yükseklikleri (#14)
Oyuncu zıplama tepe yüksekliği `1.068m` olduğundan ortadaki ve koridorlardaki tüm tırmanılabilir nesneler rahatça zıplanabilecek yüksekliğe indirilir:
- Banklar / alçak masalar (`atrium_bench_*`, `shop_table_low_*`, `food_col_bench_*`): `maxY: 0.78`
- Orta meydan saksıları (`atrium_planter_c_*`), fıskiye tabanı (`atrium_fountain_base`), orta tezgah/servis barları/ada (`div_w_counter_*`, `div_e_counter_*`, `shop_mid_island`, `food_side_stall_*`, `food_divider_mid_*`): `maxY: 0.88`
- Fıskiye orta kulesi (`atrium_fountain_spire`): `minY: 0.88, maxY: 1.72` (tabandan ikinci zıplamayla en tepesine çıkılabilir).

### Koşu Dayanıklılığı / Stamina (#18)
- `shared/src/constants.ts` ve `shared/src/physics.ts` içinde sunucu + istemci deterministik ortak fizik:
  - `maxStamina: 100`
  - `staminaDrainPerSec: 25` (~4.0 sn tam koşu)
  - `staminaRegenPerSec: 18` (~5.5 sn tam dolum)
  - `staminaRegenDelaySec: 0.45` (koşmayı bıraktıktan kısa nefes aralığı)
  - `staminaExhaustedRecoveryThreshold: 25` (tamamen bitince `sprintExhausted = true` olur, en az %25 dolana kadar tekrar koşulamaz).
  - Yalnızca aktif hareket + ayakta + `sprint` basılıyken harcanır; `PlayerNetState` içine `stamina` ve `sprintExhausted` eklenir.

### Zıplayarak Atış Dağılımı ve Dinamik Nişangah (#21)
- Havadayken (`!isGrounded`) mermi dağılımı belirgin biçimde artar:
  - `shotgun`: `airSpreadMultiplier: 1.45`
  - `rifle`: `airSpreadMultiplier: 4.5` (veya etkin min havada yayılım `~0.032 rad`)
  - `smg`: `airSpreadMultiplier: 2.8` (`~0.039 rad`)
- Frontend nişangah (`crosshairSpreadPx`) havadayken belirgin şekilde genişler (`+20 px` civarı yumuşak geçiş) ve yere inince toparlanır.

### Detaylı 1P / 3P Pixel-Art Silah Modelleri (#19)
60+ FPS korunarak (`WeaponModels.ts`):
- **Beretta Superpoze**: Üst üste çift namlu, ara namlu bandı, pirinç arpacık, işlemeli çelik baskül + üst kırma mandalı, ceviz ahşap dipçik/kabza ve el kundağı, tetik korkuluğu.
- **Sarsılmaz MPT-76**: Tam boy üst Picatinny ray, ön/arka nişangah blokları, soğutma yarıklı taktik el kundağı, namlu + alev gizleyen, dikdörtgen 7.62 şarjör, ayarlanabilir dipçik ve kurma kolu.
- **M11 UZI**: Kompakt kömür kutu gövde, üst çıkıntılı kurma kolu, namlu somunu + kısa namlu, kabza içi uzun dikey şarjör, tel katlanır dipçik, yan nişangah kulakçıkları.

---

## 4. Minimal Pixel-Art HUD, Hasar Sayısı, Dairesel Reload ve Tablet Kontrolleri (#8, #15, #16, #17)

### Kutusuz Pixel-Art HUD (#16)
- **Sol Alt (Can)**: Kutu, arkaplan veya kenarlık yok. Yalnızca pixel-art fontu ile yüksek okunurluklu can sayısı (koyu drop-shadow ile her zeminde net okunur; kritik canda `<= 30` kırmızı vurgu). Altında yalnızca koşarken / yorgunken beliren arkaplansız ince pixel dayanıklılık çizgisi.
- **Sağ Alt (Silah & Şarjör)**: Kutu veya arkaplan yok. Aktif silahın keskin **pixel-art görseli** (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI` için özel piksel SVG/sprite) + pixel-art fontu ile `şarjör / yedek` sayacı (`30 / 90`).

### Merkez Hasar Sayısı ve Dairesel Şarjör Halkası (#8, #17)
- **Yumuşak Hasar Sayısı (#8)**: İsabet ettikçe (çok oyunculuda `match:hit_confirm` ve Poligon'da hedef isabeti) giden can değeri (`-19`, `-88`) hedef artısının sağ üstünde yumuşakça belirip yukarı doğru hafifçe süzülerek söner (çoklu atışta çakışmayan kayan liste/havuz).
- **Merkez Dairesel Şarjör Göstergesi (#17)**: Şarjör doldurulurken ekran ortasında nişangah çevresinde `0% -> 100%` dolan dairesel SVG halka (`stroke-dashoffset`) görünür; eski sağ alt yatay reload barı kaldırılır.

### Tablet Oynanışı (#15)
- Yalnızca dokunmatik **tablet** ekranlarında aktif (`pointer: coarse` / `maxTouchPoints > 0` ve kısa kenar `>= 600px` veya tablet viewport; telefonlarda aktif olmaz).
- Pointer Lock zorunluluğu tablette devre dışı bırakılır; dokunmatik katman açılır:
  - Sol alt-orta sanal joystick (ileri tam itişte otomatik koşu).
  - Sağ alan dokunmatik bakış/nişan sürükleme.
  - Sağ ergonomik aksiyon butonları: **Ateş** (basılı tut + sürükleyerek nişan koruma), **Zıpla**, **Eğil** (aç/kapa), **Şarjör (R)**, üstte **Skor (Tab)**, **Tam Ekran**, **Menü**; Poligon'da dokunulabilir `1/2/3` silah tuşları.

---

## 5. Gerçekçi ve Gecikmesiz Ses Motoru (#5, #6, #7, #20, #24)

- **Gecikme Giderimi (#20)**:
  - `AudioContext({ latencyHint: 'interactive' })` + ilk kullanıcı jestinde sessiz tamponla anlık warm-up.
  - Yerel atış sesi, yerel öngörülen duvar isabet sesi ve yerel şarjör başlangıç/bitiş sesleri sunucu RTT'sini beklemeden **0 ms yerel gecikmeyle** tetiklenir; sunucudan geri dönen kendi olayında çift ses engellenir.
- **Gerçekçi Silah Sesleri (#7)**: Çok katmanlı patlama + transient crack + kısa AVM mekan yansıması (Beretta Superpoze derin çift namlu patlaması, Sarsılmaz MPT-76 keskin 7.62 çatlağı, M11 UZI sıkı 9mm seri mekanizma) + boş şarjörde metalik kuru tetik sesi.
- **Gerçekçi Şarjör Sesi (#5)**: Çok aşamalı metalik çıkarma, sürtünme, oturtma ve sürgü kapatma (pompalıda kırma/fişek tıkı/kapama).
- **Ayrışan Oyuncu vs Duvar İsabet Sesleri (#6, #24)**:
  - Oyuncuya isabet: tok organik darbe + net keskin hitmarker onayı (öldürmede belirgin ama doğal son vuruş tınısı).
  - Duvara isabet: kuru beton/taş/fayans çatlağı + hafif sekme tınısı (mesafeye göre kısılır), oyuncu isabetinden belirgin biçimde farklı.

---

## 6. v0.1 QA Teknik İyileştirmeleri
1. **IP tabanlı şifre deneme limiti**: `rateLimiter.ts` şifre denemelerini `${clientIp}:${roomCode}` anahtarıyla sınırlar (reconnect ile sıfırlanmaz).
2. **Maç sonu AFK host zaman aşımı**: `finished` durumunda 15 sn işlem yapılmazsa host yetkisi otomatik sıradaki oyuncuya devredilir (başka oyuncu yoksa oda otomatik bekleme lobisine döner); maç sonu ekranında net bilgi gösterilir.
3. **Zamanlayıcı temizliği**: `GameView.tsx` içindeki kill feed ve overtime `setTimeout` zamanlayıcıları unmount'ta temizlenir.
4. **Sıkı prod CORS varsayılanı**: `NODE_ENV === 'production'` iken `CORS_ORIGIN` tanımlı değilse `origin: false` uygulanır.
