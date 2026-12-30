# breakshooter — ÇÖL KARAKOLU (`desert`) 3D Ölçü, AABB, Mimari Dekor ve Atmosfer Şartnamesi (`v1.5.0`)

Bu belge, `v1.5.0` ile oyuna eklenen orta-büyük taktik harita **`ÇÖL KARAKOLU`** (`mapId: 'desert'`) için `shared/` çarpışma kutularına (`DESERT_MAP_COLLIDERS`), 16 takım doğuş noktasına (`DESERT_SPAWN_POINTS`), 57 noktalı 2.5D bot devriye grafına (`DESERT_PATROL_WAYPOINTS`), gelecek **Bayrak Taşıma (CTF)** ve **Bomba Kurma (S&D)** nokta rezervasyonlarına, `frontend/` `desert_*` materyal paletine, fizikten bağımsız zengin mimari dekor katmanına (`DesertDecorSpec`), ses yüzeyi eşlemelerine ve `desert_sun` atmosferine **tek doğruluk kaynağı** olarak hizmet eder.

> **Referans Görseller**: `design/ref-desert-topdown.jpg` (kuşbakışı yerleşim, 3 koridor, kale surları, A pazarı & 2. kat teras, Mid sütunlu meydan, B dar sokaklar) ve `design/ref-desert-ingame.jpg` (kemerler, çıkıntılı köşe taşları, terakota kornişler, balkon korkulukları, ahşap kirişler, sarkıtılmış kilimler, sandık/kum torbaları, sıcak altın güneş gölgeleri).

---

## 1. Koordinat Sistemi, Ölçüler, Formatlar ve Matematiksel Garantiler

- **Harita Kimliği & Görünen Ad**:
  - `MapId`: **`'desert'`**
  - `MAP_REGISTRY.desert.name`: **`'ÇÖL KARAKOLU'`** *(metin/ipucu/tooltip'lerde `'Çöl Karakolu'`, açık oda rozetinde **`'ÇÖL'`**)*
  - `MapAtmosphere`: **`'desert_sun'`**
- **Oyun Modu & Format Uyumluluğu (Mevcut `MatchFormat` & `GameMode` Tipleriyle %100 Uyumlu)**:
  - **Desteklenen Oyun Modları (`v1.5.0`)**: Mevcut TDM — **`Standart` (`standard`)** ve **`Yıkıcı Mod` (`shotgun_only`)**. *(CTF ve S&D mod mantığı sonraki fazdadır; tüm mimari ve koordinatlar bu belgede rezerve edilmiştir.)*
  - **Desteklenen Formatlar**: Mevcut `LARGE_MAP_MATCH_FORMATS` = **`['4v4', '6v6', '8v8']`** (`8–16` oyuncu; `MatchFormat` tipine yeni kırıcı değer eklenmez).
  - **Varsayılan Format & Bitiş Koşulu**: **`defaultFormat: '4v4'`**, **`defaultEndCondition: 'kills_50'`** *(Terk Edilmiş Liman varsayılanı `6v6` olarak kalır; Çöl Karakolu 3 koridorlu orta-büyük taktik ölçeğiyle `4v4` varsayılanıyla mükemmel tempo verir, `6v6` ve `8v8` yoğun takım savaşlarını tam destekler)*.
  - **Radar & Kamera**: `radarRangeMeters: 28` *(AVM `20 m`, Liman `32 m`, Çöl Karakolu `28 m`)*, `cameraFarMeters: 240`, `botVisionMultiplier: 1.30`.
- **Koordinat Sistemi (Three.js Sağ El Kuralı)**:
  - `X` ekseni: **Batı A Bölgesi (`-X`) ↔ Doğu B Bölgesi (`+X`)** — Oynanabilir iç alan **`[-42.0, +42.0]` (`84.0 m`)**.
  - `Y` ekseni: **Zemin (`0.00 m`) ↔ Açık Çöl Gökyüzü (`bounds.maxY = 14.00 m`)** — Zemin kat (`Y = 0.00 m`) ve A Bölgesi 2. kat kemerli sniper/tüfek terası (`Y = 3.30 m`). En yüksek çarpışma kutusu köşe gözetleme kuleleridir (`Y = 7.20 m`).
  - `Z` ekseni: **Kuzey / Kırmızı Karakol Üssü (`-Z`) ↔ Güney / Mavi Karakol Üssü (`+Z`)** — Oynanabilir iç alan **`[-52.0, +52.0]` (`104.0 m`)**.
  - **Toplam Oynanabilir Alan**: **`84.0 m × 104.0 m = 8.736 m²`**.
- **Bakış Açısı (`yaw`) Sözleşmesi**: `forward = (-Math.sin(yaw), 0, -Math.cos(yaw))`:
  - `yaw = Math.PI` (`3.14159 rad`): Güney (`+Z`) yönüne bakar (**Kırmızı Takım**, `red_1..red_8`).
  - `yaw = 0.0`: Kuzey (`-Z`) yönüne bakar (**Mavi Takım**, `blue_1..blue_8`).
- **Matematiksel Doğrulama Özeti (Tamamı Otomatik Doğrulanmış)**:
  - **Toplam AABB Çarpışma Kutusu (`DESERT_MAP_COLLIDERS`)**: **`198`** kutu (temiz, sade çarpışma geometrisi; zengin mimari detaylar fizikten bağımsız `DesertDecorSpec`'te).
  - **Hacim Çakışması (`aabbIntersects`)**: **`0`** (`19.503` çiftte sıfır kesişim; yalnızca bitişik yüzler `max === min` temas eder).
  - **Z-Simetrisi (`Z ↔ -Z`)**: **`%100`** (`198` AABB, `16` doğuş noktası ve `57` bot devriye noktası birebir ayna simetriktir; `desert_spawn_red ↔ desert_spawn_blue` eşleşir).
  - **Çarpışma Materyal Sayısı & Draw Call Bütçesi**: **`13`** yeni `desert_*` çarpışma materyali + **`≤ 10`** birleştirilmiş `DesertDecorSpec` dekor mesh'i = toplam **`≤ 23` statik draw call** (`PCFSoftShadowMap` gölgeleri açıkken dahi `60+ FPS` hedefini rahatça korur).
  - **Dikeylik & Merdiven Fiziği**: A Bölgesinde `2` adet `10` basamaklı taş merdiven (`ΔY = 0.30 m <= 0.32 m`, `PLAYER_PHYSICS.maxStepHeight = 0.36 m` ile %100 uyumlu; basamak derinliği `1.00 m`, genişliği `3.20 m`). `1.0 m` 2.5D `NavGrid` üzerinde **`6.546 / 6.546` (`%100`)** yürünebilir hücre ve **`172`** 2. kat teras hücresi eksiksiz bağlantılıdır.
  - **Rotasyon Süreleri (`5.5 m/s` yürüyüş hızında)**:
    - **A ↔ B Merkez Rotasyon**: **`52 m` → `~9.45 sn`** *(hedef `9–11 sn` aralığının tam ortasında!)*
    - **A ↔ B Kapalı Geçit Rotasyonu**: **`~58 m` → `~10.55 sn`**.
    - **Kırmızı → A / Mavi → A**: **`87 m` (`15.82 sn`) vs `87 m` (`15.82 sn`)** — `%100` eşit.
  - **Spawn Güvenliği (`8v8` — 16 Doğuş Noktası)**:
    - Takım içi minimum mesafe: **`8.63 m`** (`>= 5.50 m`).
    - Duvar açıklığı: **`>= 2.50 m`**.
    - **Arena → Spawn Doğrudan Görüş Hattı (LOS)**: Oyun alanının tamamından (`X ∈ [-40, +40]`, `Z ∈ [-32, +32]`, hem zemin `Y = 1.62 m` hem A 2. kat teras `Y = 4.92 m` göz yüksekliklerinden 16 doğuş kutusunun merkezi + 4 köşesine) **`0` LOS sızıntısı**.

---

## 2. Bölge Mimarisi, Taktik Hatlar ve Üstten Görünüm Planı

Harita `Z ↔ -Z` ekseninde `%100` adil simetriyi korurken `X` ekseninde **3 belirgin taktik karaktere (A Açık Pazar & 2. Kat Teras · Mid Sütunlu Meydan & Kapalı Geçit · B Dar Sokaklar & Kervansaray)** ayrılır:

### 2.1. Beş Ana Bölge Özeti

| Bölge (`MapZone`) | Koordinat Aralığı | Mimari Kimlik & Taktik Özellikler | İdeal Silahlar & Rol |
| :--- | :---: | :--- | :--- |
| **Kuzey Üs (`spawn` — Kırmızı)** | `X: [-42, +42]`<br>`Z: [-52, -38]` | Surlarla çevrili karakol avlusu, 2 köşe kulesi, Kırmızı sancaklar, **3 kemerli çıkış** (`A`: `4.4 m`, `Mid`: `4.8 m`, `B`: `4.4 m`), iç/dış çift kademeli anti-LOS kalkanları (`0` spawn-kill), gelecek **Kırmızı Bayrak kaidesi** `(0, 0, -46.5)` & S&D Saldıran başlangıcı. | Güvenli konuşlanma, 3 koridora anlık dağılım |
| **Güney Üs (`spawn` — Mavi)** | `X: [-42, +42]`<br>`Z: [+38, +52]` | Kuzey üssün `%100` Z-aynası; Mavi sancaklar, 3 kemerli çıkış, çift kademeli anti-LOS koruması, gelecek **Mavi Bayrak kaidesi** `(0, 0, +46.5)` & S&D Savunan başlangıcı. | Güvenli konuşlanma, A/Mid/B savunma dağılımı |
| **A Bölgesi (`site_a` — Batı)** | `X: [-42, -13]`<br>`Z: [-33, +33]` | **Geniş güneşli pazar avlusu** (`25–52 m` görüş hatları), çizgili pazar tenteleri (dekor), sandık & kum torbası siperleri; batı sur boyunca **`Y = 3.30 m` 2. kat kemerli sniper/tüfek terası** (altından yürünülebilen gölgeli revak + Kuzey ve Güney'den `10` basamaklı 2 geniş taş merdiven + `3` ateş/atlama boşluklu parapet); gelecek **Bomba A** merkezi `(-24.5, 0, 0)`. | **`Barrett M82`**, **`Sarsılmaz MPT-76`** — uzun menzil & dikey alan kontrolü |
| **Mid (`mid` — Orta Hat)** | `X: [-12, +12]`<br>`Z: [-33, +33]` | `4` oyma kumtaşı sütunlu açık **merkez meydan**, doğu/batı terakota çatılı kemerli revaklar, A ve B'ye açılan `5.60 m` geniş **merkez büyük kemerler** (`A↔B ~9.45 sn`); ayrıca Kuzey (`Z: -22.6..-19.0`) ve Güney (`Z: +19.0..+22.6`) kanatlarında **üstü kapalı tonozlu kaçış geçidi** (`3.6 m` geniş, `3.1 m` tavan — bayrak taşıyıcıları ve gizli rotasyon için sniper hattından tam korumalı!). | **`Sarsılmaz MPT-76`**, **`Kwc M11 Uzi`** — harita kontrolü & hızlı A↔B rotasyonu |
| **B Bölgesi (`site_b` — Doğu)** | `X: [+13, +42]`<br>`Z: [-33, +33]` | **Dar kıvrımlı kasaba sokakları**, ahşap kirişli taş evler, üst ahşap/taş sokak kemerleri ve merkezde **`14 × 21.6 m` üstü kapalı Kervansaray / Mahzen** (`4` geniş kapı, `4` nişan penceresi, `4` iç tonoz sütunu, keskin `6–14 m` köşeler); gelecek **Bomba B** merkezi `(+27.0, 0, 0)`. | **`Beretta DT11`**, **`Kwc M11 Uzi`** — yakın mesafe CQB & dar köşe hakimiyeti |

### 2.2. Koridor, Teras ve Kapalı Kaçış Geçidi Bağlantı Diyagramı

```mermaid
flowchart LR
    RN["Kuzey Üs (Kırmızı)<br/>3 Kemerli Çıkış"] --> A_N["A Kuzey Yaklaşım"]
    RN --> M_N["Mid Kuzey Avlu"]
    RN --> B_N["B Kuzey Sokakları"]

    A_N --> ST_N["Kuzey Taş Merdiven<br/>10 basamak · Y: 0->3.3m"] --> TER["A 2. Kat Kemerli Teras<br/>Y=3.30m · Sniper/Tüfek"]
    A_N --> A_C["A Pazar Avlusu<br/>(Gelecek Bomba A)"]
    TER <--> A_C

    M_N --> PASS_N["Kuzey Kapalı Kaçış Geçidi<br/>(Tonozlu A<->Mid<->B)"]
    A_N <--> PASS_N <--> B_N
    M_N --> MID["Mid Sütunlu Meydan"]
    A_C <-->|"5.6m Merkez Kemer<br/>A<->B ~9.45 sn"| MID <-->|"5.6m Merkez Kemer"| B_C["B Kapalı Kervansaray<br/>(Gelecek Bomba B)"]

    B_N --> B_C
    B_N --> B_OUT["B Doğu Arka Sokak"] --> B_C

    TER --> ST_S["Güney Taş Merdiven<br/>10 basamak · Y: 3.3->0m"] --> A_S["A Güney Yaklaşım"]
    A_C --> A_S
    MID --> PASS_S["Güney Kapalı Kaçış Geçidi<br/>(Tonozlu A<->Mid<->B)"]
    A_S <--> PASS_S <--> B_S["B Güney Sokakları"]
    B_C --> B_S

    A_S --> RS["Güney Üs (Mavi)<br/>3 Kemerli Çıkış"]
    PASS_S --> RS
    B_S --> RS
```

### 2.3. Ölçekli Üstten Görünüm Krokisi (Doğrulanmış 198 AABB'den Üretilmiş — `1 karakter X = 2.0 m`, `1 satır Z = 2.5 m`)

`#` = Kale Suru / Bina Duvarı / Sütun · `=` = A 2. Kat Kemerli Teras (`Y=3.30m`) · `^` = 10 Basamaklı Taş Merdiven (`Y=0→3.30m`) · `:` = Üstü Kapalı İç Alan (Kapalı Geçit / Kervansaray) · `+` = Alçak/Orta Siper (Sandık / Kum Torbası) · `R` / `B` = Kırmızı / Mavi Doğuş (`8 + 8`) · `F` = Rezerve Bayrak Kaidesi · `A` / `X` = Rezerve Bomba A / Bomba B Merkezleri

```text
         A Bölgesi [-42..-13]    Mid [-12..+12]    B Bölgesi [+13..+42]
         -42       -26       -12  0  +12       +26       +42
         +------------------------------------------+
Z=-51.2 |##......................................##|
Z=-48.8 |##.R...RR....R...R......R...R....RR...R.##|  <- Kırmızı Üs (8 Doğuş + F: Kırmızı Bayrak)
Z=-46.2 |....................FF....................|
Z=-43.8 |############..##############..############|
Z=-41.2 |..............+............+..............|
Z=-38.8 |######..############..############..######|  <- 3 Üs Çıkışı (A, Mid, B) + Anti-LOS Kalkanları
Z=-36.2 |..........................................|
Z=-33.8 |....######........######........######....|
Z=-31.2 |..........................................|
Z=-28.8 |................+........+................|
Z=-26.2 |.........+................................|
Z=-23.8 |^^..#.........................::::.:####..|
Z=-21.2 |^^...........::::::::::::::::.:###.:####..|  <- A Merdiven (^) · Kapalı Bayrak Geçidi (:) · B Dar Sokaklar
Z=-18.8 |^^...........#######::#######.:###.:####..|
Z=-16.2 |^^...........##:..........:##.:###.:####..|
Z=-13.8 |===..........##:..........:##.............|
Z=-11.2 |===..........##:..........:##...........##|
Z= -8.8 |===.......++.###..........###..:::::::..##|
Z= -6.2 |===..++......##:..........:##..:::::::....|
Z= -3.8 |===..........##............##..:::::::.+..|
Z= -1.2 |===.....A......................:::X:::....|  <- A Teras (=) & Pazar (A) · Mid Sütun Meydanı · Kervansaray (X)
Z= +1.2 |===.....A......................:::X:::....|
Z= +3.8 |===..........##............##..:::::::.+..|
Z= +6.2 |===..++......##:..........:##..:::::::....|
Z= +8.8 |===.......++.###..........###..:::::::..##|
Z=+11.2 |===..........##:..........:##...........##|
Z=+13.8 |===..........##:..........:##.............|
Z=+16.2 |^^...........##:..........:##.:###.:####..|
Z=+18.8 |^^...........#######::#######.:###.:####..|
Z=+21.2 |^^...........::::::::::::::::.:###.:####..|  <- Güney Simetrik Merdiven (^) · Kapalı Geçit (:) · B Sokaklar
Z=+23.8 |^^..#.........................::::.:####..|
Z=+26.2 |.........+................................|
Z=+28.8 |................+........+................|
Z=+31.2 |..........................................|
Z=+33.8 |....######........######........######....|
Z=+36.2 |..........................................|
Z=+38.8 |######..############..############..######|  <- Mavi Üs 3 Çıkış + Anti-LOS Kalkanları
Z=+41.2 |..............+............+..............|
Z=+43.8 |############..##############..############|
Z=+46.2 |....................FF....................|
Z=+48.8 |##.B...BB....B...B......B...B....BB...B.##|  <- Mavi Üs (8 Doğuş + F: Mavi Bayrak)
Z=+51.2 |##......................................##|
         +------------------------------------------+
```

---

## 3. Dikeylik, Fizik Kuralları ve `shared/src/types.ts` Uzantıları

### 3.1. Yükseklik Katmanları ve `physics.ts` Step-Up Uyumu

| Yapı Katmanı | Y Aralığı (`minY → maxY`) | Teknik Kural ve Oynanış İşlevi |
| :--- | :---: | :--- |
| **Zemin Döşemesi (`floor`)** | `-0.60 → 0.00 m` | Tüm `84 × 104 m` çöl karakolu tabanı. |
| **A Terası Taş Merdivenleri (`ramp`)** | `0.00 → 0.30, 0.60, ..., 3.00 m` | `2` merdiven × `10` saf AABB basamak = **`20` kutu**. Her basamak **`ΔY = 0.30 m`** (`<= 0.32 m`, `PLAYER_PHYSICS.maxStepHeight = 0.36 m` içinde), derinlik **`1.00 m`** (`1.0 m` 2.5D `NavGrid` hücresine tam kilitli), genişlik **`3.20 m`**. Oyuncu ve botlar zıplamadan akıcı çıkar/iner. |
| **A 2. Kat Kemerli Teras (`catwalk`)** | **`3.00 → 3.30 m`** (`0.30 m` taban) | Altındaki gölgeli revakta **`3.00 m`** tam net geçiş yüksekliği sağlar (ayakta `1.80 m` + tam zıplama `1.068 m` = `2.868 m < 3.00 m`). |
| **2. Kat Teras Korkulukları (`cover_med`)** | **`3.30 → 4.18 m`** (`0.88 m` boy) | Eğilince tam koruma, ayakta (`4.92 m` göz) temiz nişan; `3` adet `3.6–4.0 m` genişliğinde açık kemer aralığı (`Z: -10.0..-6.4`, `-2.0..+2.0`, `+6.4..+10.0`) ile hızlı atış ve aşağı atlama imkânı. |
| **Kum Torbaları & Alçak Siper (`cover_low`)** | `0.00 → 0.88 m` | Tek zıplamayla (`1.068 m`) aşılabilir, eğilince tam koruma verir. |
| **Ahşap Sandıklar (`cover_med`)** | `0.00 → 1.30–1.50 m` | Gövde siperi + ayakta kafa/omuz peek pozisyonu. |
| **Kervansaray Pencereleri (1. Kat)** | `0.90 → 2.30 m` | `1.40 m` açık ateş aralığı (batı ve doğu cephelerde 2'şer pencere). |
| **Kemerli Geçişler & Çatılar (`ceiling`)** | Kemer altı `3.10–3.60 m` · Çatılar `3.90–6.70 m` | Tüm bina çatıları, kapalı geçit tonozları ve teras çatısı **`category: 'ceiling'`** taşır → `MinimapRenderer` iç mekânları kapatmadan çizer. |

### 3.2. `shared/src/types.ts` İçin Gerekli Tip Uzantıları (Sıfır Kırılma)

- `MapId`: `'avm_food_court' | 'abandoned_port' | 'desert'`
- `MapAtmosphere`: `'indoor_mall' | 'port_afternoon' | 'desert_sun'`
- `MapZone`: Mevcut bölgelere ek olarak **`'site_a' | 'mid' | 'site_b'`** eklenir.
- `MapMaterialId`: Mevcut `36` materyale (14 AVM + 22 Liman) ek olarak **`13`** yeni `desert_*` materyali eklenir (toplam `49`).

---

## 4. Eksiksiz 198 AABB Çarpışma ve Sahne Kutusu Tablosu (`DESERT_MAP_COLLIDERS`)

Her satır `shared/src/maps/desertMap.ts` için **birebir tek kaynaktır**.
**Bölüm Dağılımı**: Dış Kabuk (`5`) · Kuzey/Güney Üs, 3 Çıkış, Anti-LOS & Köşe Kuleleri (`38`) · A Bölgesi 2. Kat Teras, Kemerler, 2 × 10 Basamak Merdiven & Pazar Siperleri (`55`) · Mid Sütunlu Meydan, Revaklı Binalar & Kapalı Bayrak Kaçış Geçitleri (`46`) · B Bölgesi Kapalı Kervansaray & Dar Kasaba Sokakları (`54`) = **Toplam `198` AABB**.

| # | ID | Bölge (`zone`) | Kategori (`category`) | Materyal (`material`) | `minX` | `maxX` | `minY` | `maxY` | `minZ` | `maxZ` | Açıklama |
| ---: | :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| 1 | `desert_shell_floor` | `shell` | `floor` | `desert_sand_cobble` | `-43.00` | `43.00` | `-0.60` | `0.00` | `-53.00` | `53.00` | Çöl Karakolu ana taş-kum zemin döşemesi |
| 2 | `desert_shell_wall_w` | `shell` | `wall` | `desert_fortress_wall` | `-43.00` | `-42.00` | `0.00` | `5.80` | `-52.00` | `52.00` | Batı çevre kale sur duvarı |
| 3 | `desert_shell_wall_e` | `shell` | `wall` | `desert_fortress_wall` | `42.00` | `43.00` | `0.00` | `5.80` | `-52.00` | `52.00` | Doğu çevre kale sur duvarı |
| 4 | `desert_shell_wall_n` | `shell` | `wall` | `desert_spawn_red` | `-43.00` | `43.00` | `0.00` | `5.80` | `-53.00` | `-52.00` | Kuzey kale dış duvarı (Kırmızı Üs) |
| 5 | `desert_shell_wall_s` | `shell` | `wall` | `desert_spawn_blue` | `-43.00` | `43.00` | `0.00` | `5.80` | `52.00` | `53.00` | Güney kale dış duvarı (Mavi Üs) |
| 6 | `base_wall_w1_n` | `spawn` | `wall` | `desert_fortress_wall` | `-42.00` | `-31.00` | `0.00` | `5.20` | `-39.20` | `-38.00` | Kuzey üs batı sur duvarı |
| 7 | `base_wall_w1_s` | `spawn` | `wall` | `desert_fortress_wall` | `-42.00` | `-31.00` | `0.00` | `5.20` | `38.00` | `39.20` | Güney üs batı sur duvarı |
| 8 | `base_wall_w2_n` | `spawn` | `wall` | `desert_fortress_wall` | `-26.60` | `-2.40` | `0.00` | `5.20` | `-39.20` | `-38.00` | Kuzey üs batı-orta sur duvarı |
| 9 | `base_wall_w2_s` | `spawn` | `wall` | `desert_fortress_wall` | `-26.60` | `-2.40` | `0.00` | `5.20` | `38.00` | `39.20` | Güney üs batı-orta sur duvarı |
| 10 | `base_wall_e2_n` | `spawn` | `wall` | `desert_fortress_wall` | `2.40` | `26.60` | `0.00` | `5.20` | `-39.20` | `-38.00` | Kuzey üs doğu-orta sur duvarı |
| 11 | `base_wall_e2_s` | `spawn` | `wall` | `desert_fortress_wall` | `2.40` | `26.60` | `0.00` | `5.20` | `38.00` | `39.20` | Güney üs doğu-orta sur duvarı |
| 12 | `base_wall_e1_n` | `spawn` | `wall` | `desert_fortress_wall` | `31.00` | `42.00` | `0.00` | `5.20` | `-39.20` | `-38.00` | Kuzey üs doğu sur duvarı |
| 13 | `base_wall_e1_s` | `spawn` | `wall` | `desert_fortress_wall` | `31.00` | `42.00` | `0.00` | `5.20` | `38.00` | `39.20` | Güney üs doğu sur duvarı |
| 14 | `base_arch_a_n` | `spawn` | `wall` | `desert_arch_stone` | `-31.00` | `-26.60` | `3.60` | `5.20` | `-39.20` | `-38.00` | Kuzey üs A çıkışı kemer üstü lentosu |
| 15 | `base_arch_a_s` | `spawn` | `wall` | `desert_arch_stone` | `-31.00` | `-26.60` | `3.60` | `5.20` | `38.00` | `39.20` | Güney üs A çıkışı kemer üstü lentosu |
| 16 | `base_arch_mid_n` | `spawn` | `wall` | `desert_arch_stone` | `-2.40` | `2.40` | `3.60` | `5.20` | `-39.20` | `-38.00` | Kuzey üs Mid çıkışı ana kemer üstü lentosu |
| 17 | `base_arch_mid_s` | `spawn` | `wall` | `desert_arch_stone` | `-2.40` | `2.40` | `3.60` | `5.20` | `38.00` | `39.20` | Güney üs Mid çıkışı ana kemer üstü lentosu |
| 18 | `base_arch_b_n` | `spawn` | `wall` | `desert_arch_stone` | `26.60` | `31.00` | `3.60` | `5.20` | `-39.20` | `-38.00` | Kuzey üs B çıkışı kemer üstü lentosu |
| 19 | `base_arch_b_s` | `spawn` | `wall` | `desert_arch_stone` | `26.60` | `31.00` | `3.60` | `5.20` | `38.00` | `39.20` | Güney üs B çıkışı kemer üstü lentosu |
| 20 | `base_baffle_a_n` | `spawn` | `wall` | `desert_sandstone_wall` | `-34.60` | `-23.00` | `0.00` | `4.80` | `-34.40` | `-33.20` | Kuzey A çıkışı dış anti-LOS avlu kalkan duvarı |
| 21 | `base_baffle_a_s` | `spawn` | `wall` | `desert_sandstone_wall` | `-34.60` | `-23.00` | `0.00` | `4.80` | `33.20` | `34.40` | Güney A çıkışı dış anti-LOS avlu kalkan duvarı |
| 22 | `base_baffle_mid_n` | `spawn` | `wall` | `desert_sandstone_wall` | `-6.20` | `6.20` | `0.00` | `4.80` | `-34.40` | `-33.20` | Kuzey Mid çıkışı dış anti-LOS karakol kalkanı |
| 23 | `base_baffle_mid_s` | `spawn` | `wall` | `desert_sandstone_wall` | `-6.20` | `6.20` | `0.00` | `4.80` | `33.20` | `34.40` | Güney Mid çıkışı dış anti-LOS karakol kalkanı |
| 24 | `base_baffle_b_n` | `spawn` | `wall` | `desert_sandstone_wall` | `23.00` | `34.60` | `0.00` | `4.80` | `-34.40` | `-33.20` | Kuzey B çıkışı dış anti-LOS sokak kalkan duvarı |
| 25 | `base_baffle_b_s` | `spawn` | `wall` | `desert_sandstone_wall` | `23.00` | `34.60` | `0.00` | `4.80` | `33.20` | `34.40` | Güney B çıkışı dış anti-LOS sokak kalkan duvarı |
| 26 | `base_inner_w_n` | `spawn` | `wall` | `desert_sandstone_wall` | `-42.00` | `-18.60` | `0.00` | `5.20` | `-44.20` | `-43.20` | Kuzey üs iç batı avlu koruma duvarı |
| 27 | `base_inner_w_s` | `spawn` | `wall` | `desert_sandstone_wall` | `-42.00` | `-18.60` | `0.00` | `5.20` | `43.20` | `44.20` | Güney üs iç batı avlu koruma duvarı |
| 28 | `base_inner_c_n` | `spawn` | `wall` | `desert_sandstone_wall` | `-13.80` | `13.80` | `0.00` | `5.20` | `-44.20` | `-43.20` | Kuzey üs iç merkez bayrak koruma duvarı |
| 29 | `base_inner_c_s` | `spawn` | `wall` | `desert_sandstone_wall` | `-13.80` | `13.80` | `0.00` | `5.20` | `43.20` | `44.20` | Güney üs iç merkez bayrak koruma duvarı |
| 30 | `base_inner_e_n` | `spawn` | `wall` | `desert_sandstone_wall` | `18.60` | `42.00` | `0.00` | `5.20` | `-44.20` | `-43.20` | Kuzey üs iç doğu avlu koruma duvarı |
| 31 | `base_inner_e_s` | `spawn` | `wall` | `desert_sandstone_wall` | `18.60` | `42.00` | `0.00` | `5.20` | `43.20` | `44.20` | Güney üs iç doğu avlu koruma duvarı |
| 32 | `base_inner_arch_w_n` | `spawn` | `wall` | `desert_arch_stone` | `-18.60` | `-13.80` | `3.60` | `5.20` | `-44.20` | `-43.20` | Kuzey üs iç batı geçiş kemeri lentosu |
| 33 | `base_inner_arch_w_s` | `spawn` | `wall` | `desert_arch_stone` | `-18.60` | `-13.80` | `3.60` | `5.20` | `43.20` | `44.20` | Güney üs iç batı geçiş kemeri lentosu |
| 34 | `base_inner_arch_e_n` | `spawn` | `wall` | `desert_arch_stone` | `13.80` | `18.60` | `3.60` | `5.20` | `-44.20` | `-43.20` | Kuzey üs iç doğu geçiş kemeri lentosu |
| 35 | `base_inner_arch_e_s` | `spawn` | `wall` | `desert_arch_stone` | `13.80` | `18.60` | `3.60` | `5.20` | `43.20` | `44.20` | Güney üs iç doğu geçiş kemeri lentosu |
| 36 | `base_crate_w_n` | `spawn` | `cover_med` | `desert_wood_crate` | `-14.00` | `-12.00` | `0.00` | `1.30` | `-41.80` | `-40.40` | Kuzey üs batı sandık siperi |
| 37 | `base_crate_w_s` | `spawn` | `cover_med` | `desert_wood_crate` | `-14.00` | `-12.00` | `0.00` | `1.30` | `40.40` | `41.80` | Güney üs batı sandık siperi |
| 38 | `base_crate_e_n` | `spawn` | `cover_med` | `desert_wood_crate` | `12.00` | `14.00` | `0.00` | `1.30` | `-41.80` | `-40.40` | Kuzey üs doğu sandık siperi |
| 39 | `base_crate_e_s` | `spawn` | `cover_med` | `desert_wood_crate` | `12.00` | `14.00` | `0.00` | `1.30` | `40.40` | `41.80` | Güney üs doğu sandık siperi |
| 40 | `tower_nw_base_n` | `spawn` | `pillar` | `desert_fortress_wall` | `-42.00` | `-38.40` | `0.00` | `7.20` | `-52.00` | `-48.40` | Kuzey-batı köşe gözetleme kulesi |
| 41 | `tower_nw_base_s` | `spawn` | `pillar` | `desert_fortress_wall` | `-42.00` | `-38.40` | `0.00` | `7.20` | `48.40` | `52.00` | Güney-batı köşe gözetleme kulesi |
| 42 | `tower_ne_base_n` | `spawn` | `pillar` | `desert_fortress_wall` | `38.40` | `42.00` | `0.00` | `7.20` | `-52.00` | `-48.40` | Kuzey-doğu köşe gözetleme kulesi |
| 43 | `tower_ne_base_s` | `spawn` | `pillar` | `desert_fortress_wall` | `38.40` | `42.00` | `0.00` | `7.20` | `48.40` | `52.00` | Güney-doğu köşe gözetleme kulesi |
| 44 | `a_terrace_deck` | `site_a` | `catwalk` | `desert_stone_floor` | `-42.00` | `-35.60` | `3.00` | `3.30` | `-16.00` | `16.00` | A Bölgesi 2. kat kemerli sniper/tüfek terası tabanı (Y=3.30m) |
| 45 | `a_arcade_pier_out_n` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `-16.00` | `-14.60` | A terası alt kemer dış kolonu (Kuzey) |
| 46 | `a_arcade_pier_out_s` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `14.60` | `16.00` | A terası alt kemer dış kolonu (Güney) |
| 47 | `a_arcade_pier_mid_n` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `-8.80` | `-7.40` | A terası alt kemer orta kolonu (Kuzey) |
| 48 | `a_arcade_pier_mid_s` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `7.40` | `8.80` | A terası alt kemer orta kolonu (Güney) |
| 49 | `a_arcade_pier_in_n` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `-2.60` | `-1.40` | A terası alt kemer iç kolonu (Kuzey) |
| 50 | `a_arcade_pier_in_s` | `site_a` | `pillar` | `desert_sandstone_trim` | `-36.80` | `-35.60` | `0.00` | `3.00` | `1.40` | `2.60` | A terası alt kemer iç kolonu (Güney) |
| 51 | `a_terrace_para_out_n` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-36.20` | `-35.60` | `3.30` | `4.18` | `-16.00` | `-10.00` | A terası 2. kat kuzey dış korkuluk parapeti |
| 52 | `a_terrace_para_out_s` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-36.20` | `-35.60` | `3.30` | `4.18` | `10.00` | `16.00` | A terası 2. kat güney dış korkuluk parapeti |
| 53 | `a_terrace_para_mid_n` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-36.20` | `-35.60` | `3.30` | `4.18` | `-6.40` | `-2.00` | A terası 2. kat kuzey iç korkuluk parapeti |
| 54 | `a_terrace_para_mid_s` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-36.20` | `-35.60` | `3.30` | `4.18` | `2.00` | `6.40` | A terası 2. kat güney iç korkuluk parapeti |
| 55 | `a_terrace_end_e_n` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-38.40` | `-36.20` | `3.30` | `4.18` | `-16.00` | `-15.40` | A terası kuzey merdiven başı korkuluğu |
| 56 | `a_terrace_end_e_s` | `site_a` | `cover_med` | `desert_sandstone_trim` | `-38.40` | `-36.20` | `3.30` | `4.18` | `15.40` | `16.00` | A terası güney merdiven başı korkuluğu |
| 57 | `a_terrace_col_out_n` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `-15.40` | `-14.40` | A terası 2. kat kemer dış sütunu (Kuzey) |
| 58 | `a_terrace_col_out_s` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `14.40` | `15.40` | A terası 2. kat kemer dış sütunu (Güney) |
| 59 | `a_terrace_col_mid_n` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `-6.40` | `-5.40` | A terası 2. kat kemer orta sütunu (Kuzey) |
| 60 | `a_terrace_col_mid_s` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `5.40` | `6.40` | A terası 2. kat kemer orta sütunu (Güney) |
| 61 | `a_terrace_col_in_n` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `-2.80` | `-2.00` | A terası 2. kat kemer iç sütunu (Kuzey) |
| 62 | `a_terrace_col_in_s` | `site_a` | `pillar` | `desert_arch_stone` | `-36.40` | `-35.60` | `4.18` | `6.20` | `2.00` | `2.80` | A terası 2. kat kemer iç sütunu (Güney) |
| 63 | `a_terrace_roof` | `site_a` | `ceiling` | `desert_terracotta_roof` | `-42.00` | `-35.40` | `6.20` | `6.70` | `-16.20` | `16.20` | A terası 2. kat kemerli terakota sundurma çatısı |
| 64 | `a_stair_s01_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.30` | `-26.00` | `-25.00` | A terası kuzey taş merdiveni basamak 1/10 (Y=0.30m) |
| 65 | `a_stair_s01_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.30` | `25.00` | `26.00` | A terası güney taş merdiveni basamak 1/10 (Y=0.30m) |
| 66 | `a_stair_s02_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.60` | `-25.00` | `-24.00` | A terası kuzey taş merdiveni basamak 2/10 (Y=0.60m) |
| 67 | `a_stair_s02_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.60` | `24.00` | `25.00` | A terası güney taş merdiveni basamak 2/10 (Y=0.60m) |
| 68 | `a_stair_s03_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.90` | `-24.00` | `-23.00` | A terası kuzey taş merdiveni basamak 3/10 (Y=0.90m) |
| 69 | `a_stair_s03_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `0.90` | `23.00` | `24.00` | A terası güney taş merdiveni basamak 3/10 (Y=0.90m) |
| 70 | `a_stair_s04_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.20` | `-23.00` | `-22.00` | A terası kuzey taş merdiveni basamak 4/10 (Y=1.20m) |
| 71 | `a_stair_s04_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.20` | `22.00` | `23.00` | A terası güney taş merdiveni basamak 4/10 (Y=1.20m) |
| 72 | `a_stair_s05_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.50` | `-22.00` | `-21.00` | A terası kuzey taş merdiveni basamak 5/10 (Y=1.50m) |
| 73 | `a_stair_s05_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.50` | `21.00` | `22.00` | A terası güney taş merdiveni basamak 5/10 (Y=1.50m) |
| 74 | `a_stair_s06_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.80` | `-21.00` | `-20.00` | A terası kuzey taş merdiveni basamak 6/10 (Y=1.80m) |
| 75 | `a_stair_s06_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `1.80` | `20.00` | `21.00` | A terası güney taş merdiveni basamak 6/10 (Y=1.80m) |
| 76 | `a_stair_s07_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.10` | `-20.00` | `-19.00` | A terası kuzey taş merdiveni basamak 7/10 (Y=2.10m) |
| 77 | `a_stair_s07_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.10` | `19.00` | `20.00` | A terası güney taş merdiveni basamak 7/10 (Y=2.10m) |
| 78 | `a_stair_s08_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.40` | `-19.00` | `-18.00` | A terası kuzey taş merdiveni basamak 8/10 (Y=2.40m) |
| 79 | `a_stair_s08_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.40` | `18.00` | `19.00` | A terası güney taş merdiveni basamak 8/10 (Y=2.40m) |
| 80 | `a_stair_s09_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.70` | `-18.00` | `-17.00` | A terası kuzey taş merdiveni basamak 9/10 (Y=2.70m) |
| 81 | `a_stair_s09_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `2.70` | `17.00` | `18.00` | A terası güney taş merdiveni basamak 9/10 (Y=2.70m) |
| 82 | `a_stair_s10_n` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `3.00` | `-17.00` | `-16.00` | A terası kuzey taş merdiveni basamak 10/10 (Y=3.00m) |
| 83 | `a_stair_s10_s` | `site_a` | `ramp` | `desert_stone_stair` | `-41.60` | `-38.40` | `0.00` | `3.00` | `16.00` | `17.00` | A terası güney taş merdiveni basamak 10/10 (Y=3.00m) |
| 84 | `a_stair_rail_n` | `site_a` | `wall` | `desert_sandstone_trim` | `-38.40` | `-37.80` | `0.00` | `1.50` | `-22.00` | `-16.00` | A terası kuzey merdiven yan korkuluk duvarı |
| 85 | `a_stair_rail_s` | `site_a` | `wall` | `desert_sandstone_trim` | `-38.40` | `-37.80` | `0.00` | `1.50` | `16.00` | `22.00` | A terası güney merdiven yan korkuluk duvarı |
| 86 | `a_plaza_center_crate` | `site_a` | `cover_med` | `desert_wood_crate` | `-25.40` | `-23.60` | `0.00` | `1.35` | `-0.90` | `0.90` | A meydanı merkez kargo sandığı (gelecek Bomba A siperi) |
| 87 | `a_plaza_sandbag_w_n` | `site_a` | `cover_low` | `desert_sandbag` | `-31.00` | `-28.00` | `0.00` | `0.88` | `-6.50` | `-5.50` | A meydanı batı kum torbası siperi (Kuzey) |
| 88 | `a_plaza_sandbag_w_s` | `site_a` | `cover_low` | `desert_sandbag` | `-31.00` | `-28.00` | `0.00` | `0.88` | `5.50` | `6.50` | A meydanı batı kum torbası siperi (Güney) |
| 89 | `a_plaza_sandbag_e_n` | `site_a` | `cover_low` | `desert_sandbag` | `-21.00` | `-18.20` | `0.00` | `0.88` | `-9.00` | `-8.00` | A meydanı doğu kum torbası siperi (Kuzey) |
| 90 | `a_plaza_sandbag_e_s` | `site_a` | `cover_low` | `desert_sandbag` | `-21.00` | `-18.20` | `0.00` | `0.88` | `8.00` | `9.00` | A meydanı doğu kum torbası siperi (Güney) |
| 91 | `a_stall_crate_n_n` | `site_a` | `cover_med` | `desert_wood_crate` | `-30.40` | `-27.60` | `0.00` | `1.50` | `-16.20` | `-14.00` | A pazarı kuzey tezgah ve kasa yığını |
| 92 | `a_stall_crate_n_s` | `site_a` | `cover_med` | `desert_wood_crate` | `-30.40` | `-27.60` | `0.00` | `1.50` | `14.00` | `16.20` | A pazarı güney tezgah ve kasa yığını |
| 93 | `a_stall_low_n_n` | `site_a` | `cover_low` | `desert_sandbag` | `-27.60` | `-25.60` | `0.00` | `0.88` | `-15.80` | `-14.20` | A pazarı kuzey alçak kum torbası uzantısı |
| 94 | `a_stall_low_n_s` | `site_a` | `cover_low` | `desert_sandbag` | `-27.60` | `-25.60` | `0.00` | `0.88` | `14.20` | `15.80` | A pazarı güney alçak kum torbası uzantısı |
| 95 | `a_north_cover_n` | `site_a` | `cover_med` | `desert_wood_crate` | `-24.80` | `-22.20` | `0.00` | `1.40` | `-26.40` | `-24.60` | A kuzey yaklaşım sandık siperi |
| 96 | `a_north_cover_s` | `site_a` | `cover_med` | `desert_wood_crate` | `-24.80` | `-22.20` | `0.00` | `1.40` | `24.60` | `26.40` | A güney yaklaşım sandık siperi |
| 97 | `a_west_pillar_n` | `site_a` | `pillar` | `desert_sandstone_wall` | `-33.20` | `-31.40` | `0.00` | `3.60` | `-25.20` | `-23.40` | A kuzey-batı pazar kemer ayağı |
| 98 | `a_west_pillar_s` | `site_a` | `pillar` | `desert_sandstone_wall` | `-33.20` | `-31.40` | `0.00` | `3.60` | `23.40` | `25.20` | A güney-batı pazar kemer ayağı |
| 99 | `mid_w_house_body_n` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-11.40` | `0.00` | `4.80` | `-17.60` | `-5.60` | Mid batı kemerli revaklı yapı kütlesi (Kuzey) |
| 100 | `mid_w_house_body_s` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-11.40` | `0.00` | `4.80` | `5.60` | `17.60` | Mid batı kemerli revaklı yapı kütlesi (Güney) |
| 101 | `mid_w_house_roof_n` | `mid` | `ceiling` | `desert_terracotta_roof` | `-15.60` | `-11.00` | `4.80` | `5.40` | `-18.00` | `-5.20` | Mid batı yapı terakota kiremit çatısı (Kuzey) |
| 102 | `mid_w_house_roof_s` | `mid` | `ceiling` | `desert_terracotta_roof` | `-15.60` | `-11.00` | `4.80` | `5.40` | `5.20` | `18.00` | Mid batı yapı terakota kiremit çatısı (Güney) |
| 103 | `mid_w_arch_pier_n` | `mid` | `pillar` | `desert_arch_stone` | `-15.20` | `-11.40` | `0.00` | `3.60` | `-5.60` | `-2.80` | A-Mid merkez kemer ayağı (Kuzey) |
| 104 | `mid_w_arch_pier_s` | `mid` | `pillar` | `desert_arch_stone` | `-15.20` | `-11.40` | `0.00` | `3.60` | `2.80` | `5.60` | A-Mid merkez kemer ayağı (Güney) |
| 105 | `mid_w_arch_lintel` | `mid` | `wall` | `desert_arch_stone` | `-15.20` | `-11.40` | `3.60` | `4.80` | `-2.80` | `2.80` | A-Mid merkez büyük kemer lentosu |
| 106 | `mid_pillar_w_n` | `mid` | `pillar` | `desert_arch_stone` | `-5.40` | `-3.80` | `0.00` | `4.60` | `-6.20` | `-4.60` | Mid meydanı kuzey-batı taş sütunu |
| 107 | `mid_pillar_w_s` | `mid` | `pillar` | `desert_arch_stone` | `-5.40` | `-3.80` | `0.00` | `4.60` | `4.60` | `6.20` | Mid meydanı güney-batı taş sütunu |
| 108 | `mid_pillar_e_n` | `mid` | `pillar` | `desert_arch_stone` | `3.80` | `5.40` | `0.00` | `4.60` | `-6.20` | `-4.60` | Mid meydanı kuzey-doğu taş sütunu |
| 109 | `mid_pillar_e_s` | `mid` | `pillar` | `desert_arch_stone` | `3.80` | `5.40` | `0.00` | `4.60` | `4.60` | `6.20` | Mid meydanı güney-doğu taş sütunu |
| 110 | `mid_portico_w_out_n` | `mid` | `pillar` | `desert_sandstone_trim` | `-11.40` | `-10.20` | `0.00` | `3.40` | `-15.20` | `-14.00` | Mid batı revak dış sütunu (Kuzey) |
| 111 | `mid_portico_w_out_s` | `mid` | `pillar` | `desert_sandstone_trim` | `-11.40` | `-10.20` | `0.00` | `3.40` | `14.00` | `15.20` | Mid batı revak dış sütunu (Güney) |
| 112 | `mid_portico_w_in_n` | `mid` | `pillar` | `desert_sandstone_trim` | `-11.40` | `-10.20` | `0.00` | `3.40` | `-9.20` | `-8.00` | Mid batı revak iç sütunu (Kuzey) |
| 113 | `mid_portico_w_in_s` | `mid` | `pillar` | `desert_sandstone_trim` | `-11.40` | `-10.20` | `0.00` | `3.40` | `8.00` | `9.20` | Mid batı revak iç sütunu (Güney) |
| 114 | `mid_portico_e_out_n` | `mid` | `pillar` | `desert_sandstone_trim` | `10.20` | `11.40` | `0.00` | `3.40` | `-15.20` | `-14.00` | Mid doğu revak dış sütunu (Kuzey) |
| 115 | `mid_portico_e_out_s` | `mid` | `pillar` | `desert_sandstone_trim` | `10.20` | `11.40` | `0.00` | `3.40` | `14.00` | `15.20` | Mid doğu revak dış sütunu (Güney) |
| 116 | `mid_portico_e_in_n` | `mid` | `pillar` | `desert_sandstone_trim` | `10.20` | `11.40` | `0.00` | `3.40` | `-9.20` | `-8.00` | Mid doğu revak iç sütunu (Kuzey) |
| 117 | `mid_portico_e_in_s` | `mid` | `pillar` | `desert_sandstone_trim` | `10.20` | `11.40` | `0.00` | `3.40` | `8.00` | `9.20` | Mid doğu revak iç sütunu (Güney) |
| 118 | `mid_cover_center_n` | `mid` | `cover_low` | `desert_sandbag` | `-2.20` | `2.20` | `0.00` | `0.88` | `-12.60` | `-11.60` | Mid kuzey yaklaşım kum torbası siperi |
| 119 | `mid_cover_center_s` | `mid` | `cover_low` | `desert_sandbag` | `-2.20` | `2.20` | `0.00` | `0.88` | `11.60` | `12.60` | Mid güney yaklaşım kum torbası siperi |
| 120 | `mid_crate_w_n` | `mid` | `cover_med` | `desert_wood_crate` | `-8.40` | `-6.80` | `0.00` | `1.35` | `-13.60` | `-12.20` | Mid kuzey-batı kasa siperi |
| 121 | `mid_crate_w_s` | `mid` | `cover_med` | `desert_wood_crate` | `-8.40` | `-6.80` | `0.00` | `1.35` | `12.20` | `13.60` | Mid güney-batı kasa siperi |
| 122 | `mid_crate_e_n` | `mid` | `cover_med` | `desert_wood_crate` | `6.80` | `8.40` | `0.00` | `1.35` | `-13.60` | `-12.20` | Mid kuzey-doğu kasa siperi |
| 123 | `mid_crate_e_s` | `mid` | `cover_med` | `desert_wood_crate` | `6.80` | `8.40` | `0.00` | `1.35` | `12.20` | `13.60` | Mid güney-doğu kasa siperi |
| 124 | `passage_wall_in_w_n` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-2.00` | `0.00` | `3.10` | `-19.00` | `-18.20` | Kuzey kapalı kaçış geçidi iç batı duvarı |
| 125 | `passage_wall_in_w_s` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-2.00` | `0.00` | `3.10` | `18.20` | `19.00` | Güney kapalı kaçış geçidi iç batı duvarı |
| 126 | `passage_wall_in_e_n` | `mid` | `wall` | `desert_sandstone_wall` | `2.00` | `15.20` | `0.00` | `3.10` | `-19.00` | `-18.20` | Kuzey kapalı kaçış geçidi iç doğu duvarı |
| 127 | `passage_wall_in_e_s` | `mid` | `wall` | `desert_sandstone_wall` | `2.00` | `15.20` | `0.00` | `3.10` | `18.20` | `19.00` | Güney kapalı kaçış geçidi iç doğu duvarı |
| 128 | `passage_wall_out_w_n` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-2.00` | `0.00` | `3.10` | `-23.40` | `-22.60` | Kuzey kapalı kaçış geçidi dış batı duvarı |
| 129 | `passage_wall_out_w_s` | `mid` | `wall` | `desert_sandstone_wall` | `-15.20` | `-2.00` | `0.00` | `3.10` | `22.60` | `23.40` | Güney kapalı kaçış geçidi dış batı duvarı |
| 130 | `passage_wall_out_e_n` | `mid` | `wall` | `desert_sandstone_wall` | `2.00` | `15.20` | `0.00` | `3.10` | `-23.40` | `-22.60` | Kuzey kapalı kaçış geçidi dış doğu duvarı |
| 131 | `passage_wall_out_e_s` | `mid` | `wall` | `desert_sandstone_wall` | `2.00` | `15.20` | `0.00` | `3.10` | `22.60` | `23.40` | Güney kapalı kaçış geçidi dış doğu duvarı |
| 132 | `passage_roof_n` | `mid` | `ceiling` | `desert_arch_stone` | `-15.20` | `15.20` | `3.10` | `3.90` | `-23.40` | `-18.20` | Kuzey kapalı bayrak kaçış geçidi tonoz çatısı |
| 133 | `passage_roof_s` | `mid` | `ceiling` | `desert_arch_stone` | `-15.20` | `15.20` | `3.10` | `3.90` | `18.20` | `23.40` | Güney kapalı bayrak kaçış geçidi tonoz çatısı |
| 134 | `mid_outer_crate_w_n` | `mid` | `cover_med` | `desert_wood_crate` | `-10.80` | `-8.80` | `0.00` | `1.40` | `-28.80` | `-27.20` | Mid kuzey dış avlu batı sandık yığını |
| 135 | `mid_outer_crate_w_s` | `mid` | `cover_med` | `desert_wood_crate` | `-10.80` | `-8.80` | `0.00` | `1.40` | `27.20` | `28.80` | Mid güney dış avlu batı sandık yığını |
| 136 | `mid_outer_crate_e_n` | `mid` | `cover_med` | `desert_wood_crate` | `8.80` | `10.80` | `0.00` | `1.40` | `-28.80` | `-27.20` | Mid kuzey dış avlu doğu sandık yığını |
| 137 | `mid_outer_crate_e_s` | `mid` | `cover_med` | `desert_wood_crate` | `8.80` | `10.80` | `0.00` | `1.40` | `27.20` | `28.80` | Mid güney dış avlu doğu sandık yığını |
| 138 | `mid_e_house_body_n` | `mid` | `wall` | `desert_timber_wall` | `11.40` | `15.20` | `0.00` | `4.80` | `-17.60` | `-5.60` | Mid doğu ahşap kirişli taş yapı kütlesi (Kuzey) |
| 139 | `mid_e_house_body_s` | `mid` | `wall` | `desert_timber_wall` | `11.40` | `15.20` | `0.00` | `4.80` | `5.60` | `17.60` | Mid doğu ahşap kirişli taş yapı kütlesi (Güney) |
| 140 | `mid_e_house_roof_n` | `mid` | `ceiling` | `desert_terracotta_roof` | `11.00` | `15.60` | `4.80` | `5.40` | `-18.00` | `-5.20` | Mid doğu yapı terakota kiremit çatısı (Kuzey) |
| 141 | `mid_e_house_roof_s` | `mid` | `ceiling` | `desert_terracotta_roof` | `11.00` | `15.60` | `4.80` | `5.40` | `5.20` | `18.00` | Mid doğu yapı terakota kiremit çatısı (Güney) |
| 142 | `mid_e_arch_pier_n` | `mid` | `pillar` | `desert_arch_stone` | `11.40` | `15.20` | `0.00` | `3.60` | `-5.60` | `-2.80` | Mid-B merkez kemer ayağı (Kuzey) |
| 143 | `mid_e_arch_pier_s` | `mid` | `pillar` | `desert_arch_stone` | `11.40` | `15.20` | `0.00` | `3.60` | `2.80` | `5.60` | Mid-B merkez kemer ayağı (Güney) |
| 144 | `mid_e_arch_lintel` | `mid` | `wall` | `desert_arch_stone` | `11.40` | `15.20` | `3.60` | `4.80` | `-2.80` | `2.80` | Mid-B merkez büyük kemer lentosu |
| 145 | `b_vault_ns_w_n` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `25.40` | `0.00` | `4.20` | `-10.80` | `-10.00` | Kervansaray kuzey-batı duvarı |
| 146 | `b_vault_ns_w_s` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `25.40` | `0.00` | `4.20` | `10.00` | `10.80` | Kervansaray güney-batı duvarı |
| 147 | `b_vault_ns_e_n` | `site_b` | `wall` | `desert_sandstone_wall` | `28.60` | `34.00` | `0.00` | `4.20` | `-10.80` | `-10.00` | Kervansaray kuzey-doğu duvarı |
| 148 | `b_vault_ns_e_s` | `site_b` | `wall` | `desert_sandstone_wall` | `28.60` | `34.00` | `0.00` | `4.20` | `10.00` | `10.80` | Kervansaray güney-doğu duvarı |
| 149 | `b_vault_ns_dl_n` | `site_b` | `wall` | `desert_arch_stone` | `25.40` | `28.60` | `2.70` | `4.20` | `-10.80` | `-10.00` | Kervansaray kuzey kapı lentosu |
| 150 | `b_vault_ns_dl_s` | `site_b` | `wall` | `desert_arch_stone` | `25.40` | `28.60` | `2.70` | `4.20` | `10.00` | `10.80` | Kervansaray güney kapı lentosu |
| 151 | `b_vault_w_hdr` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `20.80` | `2.70` | `4.20` | `-10.00` | `10.00` | Kervansaray batı üst duvar lentosu |
| 152 | `b_vault_w_cp_n` | `site_b` | `pillar` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `2.70` | `-10.00` | `-7.20` | Kervansaray batı kuzey köşe duvarı |
| 153 | `b_vault_w_cp_s` | `site_b` | `pillar` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `2.70` | `7.20` | `10.00` | Kervansaray batı güney köşe duvarı |
| 154 | `b_vault_w_ws_n` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `0.90` | `-7.20` | `-4.40` | Kervansaray batı kuzey pencere eşiği |
| 155 | `b_vault_w_ws_s` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `0.90` | `4.40` | `7.20` | Kervansaray batı güney pencere eşiği |
| 156 | `b_vault_w_wh_n` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `20.80` | `2.30` | `2.70` | `-7.20` | `-4.40` | Kervansaray batı kuzey pencere üst lentosu |
| 157 | `b_vault_w_wh_s` | `site_b` | `wall` | `desert_sandstone_wall` | `20.00` | `20.80` | `2.30` | `2.70` | `4.40` | `7.20` | Kervansaray batı güney pencere üst lentosu |
| 158 | `b_vault_w_mp_n` | `site_b` | `pillar` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `2.70` | `-4.40` | `-1.80` | Kervansaray batı kuzey kapı yanı duvarı |
| 159 | `b_vault_w_mp_s` | `site_b` | `pillar` | `desert_sandstone_wall` | `20.00` | `20.80` | `0.00` | `2.70` | `1.80` | `4.40` | Kervansaray batı güney kapı yanı duvarı |
| 160 | `b_vault_e_hdr` | `site_b` | `wall` | `desert_sandstone_wall` | `33.20` | `34.00` | `2.70` | `4.20` | `-10.00` | `10.00` | Kervansaray doğu üst duvar lentosu |
| 161 | `b_vault_e_cp_n` | `site_b` | `pillar` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `2.70` | `-10.00` | `-7.20` | Kervansaray doğu kuzey köşe duvarı |
| 162 | `b_vault_e_cp_s` | `site_b` | `pillar` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `2.70` | `7.20` | `10.00` | Kervansaray doğu güney köşe duvarı |
| 163 | `b_vault_e_ws_n` | `site_b` | `wall` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `0.90` | `-7.20` | `-4.40` | Kervansaray doğu kuzey pencere eşiği |
| 164 | `b_vault_e_ws_s` | `site_b` | `wall` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `0.90` | `4.40` | `7.20` | Kervansaray doğu güney pencere eşiği |
| 165 | `b_vault_e_wh_n` | `site_b` | `wall` | `desert_sandstone_wall` | `33.20` | `34.00` | `2.30` | `2.70` | `-7.20` | `-4.40` | Kervansaray doğu kuzey pencere üst lentosu |
| 166 | `b_vault_e_wh_s` | `site_b` | `wall` | `desert_sandstone_wall` | `33.20` | `34.00` | `2.30` | `2.70` | `4.40` | `7.20` | Kervansaray doğu güney pencere üst lentosu |
| 167 | `b_vault_e_mp_n` | `site_b` | `pillar` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `2.70` | `-4.40` | `-1.80` | Kervansaray doğu kuzey kapı yanı duvarı |
| 168 | `b_vault_e_mp_s` | `site_b` | `pillar` | `desert_sandstone_wall` | `33.20` | `34.00` | `0.00` | `2.70` | `1.80` | `4.40` | Kervansaray doğu güney kapı yanı duvarı |
| 169 | `b_vault_roof` | `site_b` | `ceiling` | `desert_terracotta_roof` | `19.60` | `34.40` | `4.20` | `4.80` | `-11.20` | `11.20` | Kervansaray kapalı mahzen çatısı |
| 170 | `b_vault_col_w_n` | `site_b` | `pillar` | `desert_arch_stone` | `23.60` | `24.80` | `0.00` | `4.20` | `-5.60` | `-4.40` | Kervansaray iç kuzey-batı kemer sütunu |
| 171 | `b_vault_col_w_s` | `site_b` | `pillar` | `desert_arch_stone` | `23.60` | `24.80` | `0.00` | `4.20` | `4.40` | `5.60` | Kervansaray iç güney-batı kemer sütunu |
| 172 | `b_vault_col_e_n` | `site_b` | `pillar` | `desert_arch_stone` | `29.20` | `30.40` | `0.00` | `4.20` | `-5.60` | `-4.40` | Kervansaray iç kuzey-doğu kemer sütunu |
| 173 | `b_vault_col_e_s` | `site_b` | `pillar` | `desert_arch_stone` | `29.20` | `30.40` | `0.00` | `4.20` | `4.40` | `5.60` | Kervansaray iç güney-doğu kemer sütunu |
| 174 | `b_vault_center_crate` | `site_b` | `cover_med` | `desert_wood_crate` | `26.20` | `27.80` | `0.00` | `1.35` | `-0.80` | `0.80` | Kervansaray merkez kargo sandığı (gelecek Bomba B siperi) |
| 175 | `b_vault_sandbag_n` | `site_b` | `cover_low` | `desert_sandbag` | `25.80` | `28.20` | `0.00` | `0.88` | `-6.20` | `-5.40` | Kervansaray iç kuzey kum torbası siperi |
| 176 | `b_vault_sandbag_s` | `site_b` | `cover_low` | `desert_sandbag` | `25.80` | `28.20` | `0.00` | `0.88` | `5.40` | `6.20` | Kervansaray iç güney kum torbası siperi |
| 177 | `b_house_in_n` | `site_b` | `wall` | `desert_timber_wall` | `19.20` | `25.00` | `0.00` | `4.60` | `-23.60` | `-15.20` | B bölgesi iç kasaba evi (Kuzey) |
| 178 | `b_house_in_s` | `site_b` | `wall` | `desert_timber_wall` | `19.20` | `25.00` | `0.00` | `4.60` | `15.20` | `23.60` | B bölgesi iç kasaba evi (Güney) |
| 179 | `b_house_in_roof_n` | `site_b` | `ceiling` | `desert_terracotta_roof` | `18.80` | `25.40` | `4.60` | `5.10` | `-24.00` | `-14.80` | B iç kasaba evi çatısı (Kuzey) |
| 180 | `b_house_in_roof_s` | `site_b` | `ceiling` | `desert_terracotta_roof` | `18.80` | `25.40` | `4.60` | `5.10` | `14.80` | `24.00` | B iç kasaba evi çatısı (Güney) |
| 181 | `b_house_out_n` | `site_b` | `wall` | `desert_sandstone_wall` | `29.20` | `37.60` | `0.00` | `5.00` | `-24.80` | `-15.60` | B bölgesi dış kasaba evi (Kuzey) |
| 182 | `b_house_out_s` | `site_b` | `wall` | `desert_sandstone_wall` | `29.20` | `37.60` | `0.00` | `5.00` | `15.60` | `24.80` | B bölgesi dış kasaba evi (Güney) |
| 183 | `b_house_out_roof_n` | `site_b` | `ceiling` | `desert_terracotta_roof` | `28.80` | `38.00` | `5.00` | `5.50` | `-25.20` | `-15.20` | B dış kasaba evi çatısı (Kuzey) |
| 184 | `b_house_out_roof_s` | `site_b` | `ceiling` | `desert_terracotta_roof` | `28.80` | `38.00` | `5.00` | `5.50` | `15.20` | `25.20` | B dış kasaba evi çatısı (Güney) |
| 185 | `b_east_alcove_n` | `site_b` | `wall` | `desert_sandstone_wall` | `38.20` | `42.00` | `0.00` | `4.40` | `-11.40` | `-7.80` | B doğu arka sokak duvar çıkıntısı (Kuzey) |
| 186 | `b_east_alcove_s` | `site_b` | `wall` | `desert_sandstone_wall` | `38.20` | `42.00` | `0.00` | `4.40` | `7.80` | `11.40` | B doğu arka sokak duvar çıkıntısı (Güney) |
| 187 | `b_alley_arch_c_n` | `site_b` | `wall` | `desert_timber_wall` | `25.00` | `29.20` | `3.10` | `4.10` | `-20.00` | `-18.60` | B ana dar sokak ahşap üst köprü lentosu (Kuzey) |
| 188 | `b_alley_arch_c_s` | `site_b` | `wall` | `desert_timber_wall` | `25.00` | `29.20` | `3.10` | `4.10` | `18.60` | `20.00` | B ana dar sokak ahşap üst köprü lentosu (Güney) |
| 189 | `b_alley_arch_e_n` | `site_b` | `wall` | `desert_arch_stone` | `34.00` | `38.20` | `3.10` | `4.20` | `-10.40` | `-9.00` | B doğu arka sokak taş kemer lentosu (Kuzey) |
| 190 | `b_alley_arch_e_s` | `site_b` | `wall` | `desert_arch_stone` | `34.00` | `38.20` | `3.10` | `4.20` | `9.00` | `10.40` | B doğu arka sokak taş kemer lentosu (Güney) |
| 191 | `b_alley_crate_n_n` | `site_b` | `cover_med` | `desert_wood_crate` | `16.40` | `18.00` | `0.00` | `1.35` | `-13.40` | `-12.00` | B iç sokak köşe sandık siperi (Kuzey) |
| 192 | `b_alley_crate_n_s` | `site_b` | `cover_med` | `desert_wood_crate` | `16.40` | `18.00` | `0.00` | `1.35` | `12.00` | `13.40` | B iç sokak köşe sandık siperi (Güney) |
| 193 | `b_alley_crate_e_n` | `site_b` | `cover_med` | `desert_wood_crate` | `35.40` | `37.00` | `0.00` | `1.35` | `-4.60` | `-3.20` | B doğu arka sokak sandık siperi (Kuzey) |
| 194 | `b_alley_crate_e_s` | `site_b` | `cover_med` | `desert_wood_crate` | `35.40` | `37.00` | `0.00` | `1.35` | `3.20` | `4.60` | B doğu arka sokak sandık siperi (Güney) |
| 195 | `b_alley_sandbag_out_n` | `site_b` | `cover_low` | `desert_sandbag` | `26.00` | `28.40` | `0.00` | `0.88` | `-28.60` | `-27.60` | B kuzey yaklaşım kum torbası barikatı |
| 196 | `b_alley_sandbag_out_s` | `site_b` | `cover_low` | `desert_sandbag` | `26.00` | `28.40` | `0.00` | `0.88` | `27.60` | `28.60` | B güney yaklaşım kum torbası barikatı |
| 197 | `b_east_corner_crate_n` | `site_b` | `cover_med` | `desert_wood_crate` | `38.80` | `40.60` | `0.00` | `1.40` | `-28.20` | `-26.60` | B doğu köşe sandık siperi (Kuzey) |
| 198 | `b_east_corner_crate_s` | `site_b` | `cover_med` | `desert_wood_crate` | `38.80` | `40.60` | `0.00` | `1.40` | `26.60` | `28.20` | B doğu köşe sandık siperi (Güney) |

---

## 5. 16 Takım Doğuş Noktası Tablosu (`DESERT_SPAWN_POINTS`)

Tüm 16 nokta (`4v4`, `6v6`, `8v8`) `%100` Z-simetriktir; takım içi en küçük mesafe **`8.63 m`**, en yakın duvara açıklık **`2.50 m`**, çarpışma sayısı **`0`**, arena (`Z ∈ [-32, +32]`, zemin + A 2. kat teras) → spawn doğrudan LOS sayısı **`0`** olarak doğrulanmıştır. *(Not: Terk Edilmiş Liman'daki helikopter iniş introsu yalnızca `abandoned_port`'a özeldir; `desert` doğrudan standart hızlı başlangıçla başlar.)*

| ID | Takım | `x` | `y` | `z` | `yaw` (rad) | Bakış Yönü |
| :--- | :---: | ---: | ---: | ---: | :---: | :--- |
| `red_1` | `red` | `-35.00` | `0.00` | `-48.00` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_2` | `red` | `-26.00` | `0.00` | `-49.50` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_3` | `red` | `-15.00` | `0.00` | `-48.00` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_4` | `red` | `-6.50` | `0.00` | `-49.50` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_5` | `red` | `6.50` | `0.00` | `-49.50` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_6` | `red` | `15.00` | `0.00` | `-48.00` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_7` | `red` | `26.00` | `0.00` | `-49.50` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `red_8` | `red` | `35.00` | `0.00` | `-48.00` | `Math.PI` (`3.14159`) | Güney (`+Z`) |
| `blue_1` | `blue` | `-35.00` | `0.00` | `48.00` | `0.00000` | Kuzey (`-Z`) |
| `blue_2` | `blue` | `-26.00` | `0.00` | `49.50` | `0.00000` | Kuzey (`-Z`) |
| `blue_3` | `blue` | `-15.00` | `0.00` | `48.00` | `0.00000` | Kuzey (`-Z`) |
| `blue_4` | `blue` | `-6.50` | `0.00` | `49.50` | `0.00000` | Kuzey (`-Z`) |
| `blue_5` | `blue` | `6.50` | `0.00` | `49.50` | `0.00000` | Kuzey (`-Z`) |
| `blue_6` | `blue` | `15.00` | `0.00` | `48.00` | `0.00000` | Kuzey (`-Z`) |
| `blue_7` | `blue` | `26.00` | `0.00` | `49.50` | `0.00000` | Kuzey (`-Z`) |
| `blue_8` | `blue` | `35.00` | `0.00` | `48.00` | `0.00000` | Kuzey (`-Z`) |

---

## 6. 57 Z-Simetrik Bot Devriye Noktası (`DESERT_PATROL_WAYPOINTS`)

Tüm 57 nokta `0.45 m` yarıçaplı ajan kutusuyla `0` çakışma verecek şekilde doğrulanmıştır. `NavGrid.ts`, `abandoned_port` için kurulu olan `1.0 m` **2.5D çok katlı** yüzey oluşturucusunu `desert` için de otomatik kullanır (`6.546 / 6.546` erişilebilir hücre, `172` 2. kat teras hücresi).

| ID | Hat (`lane`) | `x` | `y` | `z` | Seviye |
| :--- | :---: | ---: | ---: | ---: | :--- |
| `base_exit_a_n` | `base` | `-28.80` | `0.00` | `-36.50` | Zemin (`Y=0.00m`) |
| `base_exit_a_s` | `base` | `-28.80` | `0.00` | `36.50` | Zemin (`Y=0.00m`) |
| `base_exit_mid_n` | `base` | `0.00` | `0.00` | `-36.50` | Zemin (`Y=0.00m`) |
| `base_exit_mid_s` | `base` | `0.00` | `0.00` | `36.50` | Zemin (`Y=0.00m`) |
| `base_exit_b_n` | `base` | `28.80` | `0.00` | `-36.50` | Zemin (`Y=0.00m`) |
| `base_exit_b_s` | `base` | `28.80` | `0.00` | `36.50` | Zemin (`Y=0.00m`) |
| `a_entry_out_n` | `site_a` | `-36.50` | `0.00` | `-29.00` | Zemin (`Y=0.00m`) |
| `a_entry_out_s` | `site_a` | `-36.50` | `0.00` | `29.00` | Zemin (`Y=0.00m`) |
| `a_entry_in_n` | `site_a` | `-19.50` | `0.00` | `-29.00` | Zemin (`Y=0.00m`) |
| `a_entry_in_s` | `site_a` | `-19.50` | `0.00` | `29.00` | Zemin (`Y=0.00m`) |
| `a_plaza_flank_n` | `site_a` | `-24.00` | `0.00` | `-18.50` | Zemin (`Y=0.00m`) |
| `a_plaza_flank_s` | `site_a` | `-24.00` | `0.00` | `18.50` | Zemin (`Y=0.00m`) |
| `a_arcade_under_n` | `site_a` | `-39.00` | `0.00` | `-10.50` | Zemin (`Y=0.00m`) |
| `a_arcade_under_s` | `site_a` | `-39.00` | `0.00` | `10.50` | Zemin (`Y=0.00m`) |
| `a_plaza_mid_n` | `site_a` | `-26.50` | `0.00` | `-7.00` | Zemin (`Y=0.00m`) |
| `a_plaza_mid_s` | `site_a` | `-26.50` | `0.00` | `7.00` | Zemin (`Y=0.00m`) |
| `a_plaza_center_w` | `site_a` | `-29.00` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `a_plaza_center_e` | `site_a` | `-19.50` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `a_stair_bottom_n` | `terrace` | `-40.00` | `0.00` | `-27.50` | Zemin (`Y=0.00m`) |
| `a_stair_bottom_s` | `terrace` | `-40.00` | `0.00` | `27.50` | Zemin (`Y=0.00m`) |
| `a_terrace_end_n` | `terrace` | `-39.00` | `3.30` | `-13.50` | 2. Kat Teras (`Y=3.30m`) |
| `a_terrace_end_s` | `terrace` | `-39.00` | `3.30` | `13.50` | 2. Kat Teras (`Y=3.30m`) |
| `a_terrace_center` | `terrace` | `-38.80` | `3.30` | `0.00` | 2. Kat Teras (`Y=3.30m`) |
| `mid_approach_w_n` | `mid` | `-7.00` | `0.00` | `-29.50` | Zemin (`Y=0.00m`) |
| `mid_approach_w_s` | `mid` | `-7.00` | `0.00` | `29.50` | Zemin (`Y=0.00m`) |
| `mid_approach_e_n` | `mid` | `7.00` | `0.00` | `-29.50` | Zemin (`Y=0.00m`) |
| `mid_approach_e_s` | `mid` | `7.00` | `0.00` | `29.50` | Zemin (`Y=0.00m`) |
| `mid_passage_w_n` | `mid` | `-12.00` | `0.00` | `-20.80` | Zemin (`Y=0.00m`) |
| `mid_passage_w_s` | `mid` | `-12.00` | `0.00` | `20.80` | Zemin (`Y=0.00m`) |
| `mid_passage_c_n` | `mid` | `0.00` | `0.00` | `-20.80` | Zemin (`Y=0.00m`) |
| `mid_passage_c_s` | `mid` | `0.00` | `0.00` | `20.80` | Zemin (`Y=0.00m`) |
| `mid_passage_e_n` | `mid` | `12.00` | `0.00` | `-20.80` | Zemin (`Y=0.00m`) |
| `mid_passage_e_s` | `mid` | `12.00` | `0.00` | `20.80` | Zemin (`Y=0.00m`) |
| `mid_square_w_n` | `mid` | `-7.50` | `0.00` | `-8.50` | Zemin (`Y=0.00m`) |
| `mid_square_w_s` | `mid` | `-7.50` | `0.00` | `8.50` | Zemin (`Y=0.00m`) |
| `mid_square_e_n` | `mid` | `7.50` | `0.00` | `-8.50` | Zemin (`Y=0.00m`) |
| `mid_square_e_s` | `mid` | `7.50` | `0.00` | `8.50` | Zemin (`Y=0.00m`) |
| `mid_center` | `mid` | `0.00` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `mid_arch_a` | `mid` | `-13.30` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `mid_arch_b` | `mid` | `13.30` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `b_entry_w_n` | `site_b` | `19.50` | `0.00` | `-29.50` | Zemin (`Y=0.00m`) |
| `b_entry_w_s` | `site_b` | `19.50` | `0.00` | `29.50` | Zemin (`Y=0.00m`) |
| `b_entry_e_n` | `site_b` | `35.50` | `0.00` | `-29.50` | Zemin (`Y=0.00m`) |
| `b_entry_e_s` | `site_b` | `35.50` | `0.00` | `29.50` | Zemin (`Y=0.00m`) |
| `b_alley_inner_n` | `site_b` | `17.20` | `0.00` | `-18.50` | Zemin (`Y=0.00m`) |
| `b_alley_inner_s` | `site_b` | `17.20` | `0.00` | `18.50` | Zemin (`Y=0.00m`) |
| `b_alley_center_n` | `site_b` | `27.00` | `0.00` | `-19.50` | Zemin (`Y=0.00m`) |
| `b_alley_center_s` | `site_b` | `27.00` | `0.00` | `19.50` | Zemin (`Y=0.00m`) |
| `b_alley_cross_n` | `site_b` | `27.00` | `0.00` | `-12.80` | Zemin (`Y=0.00m`) |
| `b_alley_cross_s` | `site_b` | `27.00` | `0.00` | `12.80` | Zemin (`Y=0.00m`) |
| `b_alley_outer_n` | `site_b` | `39.80` | `0.00` | `-19.50` | Zemin (`Y=0.00m`) |
| `b_alley_outer_s` | `site_b` | `39.80` | `0.00` | `19.50` | Zemin (`Y=0.00m`) |
| `b_vault_in_n` | `site_b` | `27.00` | `0.00` | `-8.00` | Zemin (`Y=0.00m`) |
| `b_vault_in_s` | `site_b` | `27.00` | `0.00` | `8.00` | Zemin (`Y=0.00m`) |
| `b_vault_w` | `site_b` | `23.00` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `b_vault_e` | `site_b` | `31.00` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |
| `b_east_back` | `site_b` | `38.00` | `0.00` | `0.00` | Zemin (`Y=0.00m`) |

---

## 7. Gelecek Fazlar İçin CTF & S&D Koordinat Rezervasyonları (`DESERT_FUTURE_OBJECTIVES`)

`v1.5.0` sürümünde oyun modu mantığı eklenmez; yalnızca `shared/src/maps/desertMap.ts` içinde sabit metadata (`DESERT_FUTURE_OBJECTIVES`) ve görsel zemin/kaide işaretlemesi olarak hazır tutulur:

| Mod | Nokta ID | Koordinat `(x, y, z)` | Yarıçap / Alan | Taktik & Mimari Hazırlık |
| :--- | :--- | :---: | :---: | :--- |
| **Bayrak Taşıma (CTF)** | `ctf_flag_red` | **`(0.00, 0.00, -46.50)`** | `r = 2.0 m` | Kuzey karakol iç avlusunun tören merkezi; 2 yan kemerden erişimli, arena sniper ateşinden tam korumalı. |
| **Bayrak Taşıma (CTF)** | `ctf_flag_blue` | **`(0.00, 0.00, +46.50)`** | `r = 2.0 m` | Güney karakol iç avlusunun `%100` simetrik merkezi. |
| **Bayrak Taşıma (CTF)** | `ctf_escape_north` / `south` | `(0.00, 0.00, ±20.80)` | `3.6 × 30.4 m` | Üstü kapalı tonozlu kaçış geçidi — bayrak taşıyıcı için A↔Mid↔B arası gizli rotasyon koridoru. |
| **Bomba Kurma (S&D)** | `snd_bomb_a` | **`(-24.50, 0.00, 0.00)`** | `r = 4.5 m` | A Bölgesi geniş güneşli pazar avlusu; merkezde `a_plaza_center_crate` etrafında 360° kurulum alanı + 2. kat teras savunması. |
| **Bomba Kurma (S&D)** | `snd_bomb_b` | **`(+27.00, 0.00, 0.00)`** | `r = 4.0 m` | B Bölgesi kapalı Kervansaray iç mekânı; merkezde `b_vault_center_crate` etrafında 4 kapılı yakın çatışma kurulum alanı. |
| **Bomba Kurma (S&D)** | `snd_roles` | Kuzey: Saldıran (`red`)<br>Güney: Savunan (`blue`) | — | A↔B arası `9.45 sn` merkez rotasyon ve `10.55 sn` kapalı geçit rotasyonu. |

---

## 8. Fizikten Bağımsız Zengin Mimari Dekor Katmanı (`DesertDecorSpec` — ≤ 10 Birleştirilmiş Mesh)

`DESERT_MAP_COLLIDERS` (`198` kutu) çarpışmayı temiz ve takılmasız tutarken, `MapBuilder.ts` içinde **`DesertDecorSpec`** mimari dili `ref-desert-ingame.jpg` ve `ref-desert-topdown.jpg` referanslarına birebir taşır. Tüm dekor parçaları **`matrixAutoUpdate = false`** ile **en fazla `10` birleştirilmiş vertex-renkli (veya dokulu) statik `Mesh`** hâlinde çizilir (`0` ek fizik maliyeti; toplam statik sahne **`≤ 23` draw call**).

| # | Birleştirilmiş Mesh Adı | Gölge (`cast` / `receive`) | Mimari İçerik, Koordinatlar & Kesin Hex Paleti |
| ---: | :--- | :---: | :--- |
| 1 | `desert_decor_sky_dome` | `false / false` | `190 m` yarıçaplı stilize çöl gökyüzü kubbesi: tepe derin sıcak çöl mavisi **`#4FA3E3`**, orta gök **`#7CC2F2`**, ufuk sıcak altın-kum pus geçişi **`#EBD7B4`** (`fog: false`), güney-batıda stilize bloklu altın güneş diski **`#FFF4CC`** + 6 hafif krem-beyaz çöl bulut şeridi **`#F5EFE2`**. |
| 2 | `desert_decor_outer_dunes` | `false / false` | Oynanabilir kale dışına (`±43..±165 m`) uzanan dalgalı çöl kum tepeleri (**`#DFC18E`**, gölge yamaç **`#C7A572`**), 4 yönde harita dışı sur burçları ve uzak çöl kasabası kubbe/minare/ev siluetleri (**`#C9AE84`**, **`#B6966C`**). |
| 3 | `desert_decor_crenellations_quoins` | `true / true` | Tüm kale surları (`Y = 5.80 → 6.45 m`) ve 4 köşe kulesi (`Y = 7.20 → 7.95 m`) tepesinde bloklu mazgal dişleri (`1.0 × 0.65 m` ritimli **`#D8BF98`** / **`#C2A57C`**); ayrıca `ref-desert-ingame.jpg` dilindeki **çıkıntılı köşe taşları (quoins)** — yönetim/ev/kervansaray/kemer köşelerinde `0.08 m` dışa taşan şaşırtmalı kumtaşı bloklar (**`#DFC7A0`**, **`#BFA179`**). |
| 4 | `desert_decor_arches_balusters` | `true / true` | Tüm 12 ana geçitte (`base_arch_*`, `mid_w_arch_lintel`, `mid_e_arch_lintel`, `a_arcade_pier_*`, `a_terrace_col_*`, `b_vault_ns_dl_*`, `b_alley_arch_e_*`) üst köşeleri kademeli **yuvarlatılmış taş kemer kavisleri (voussoirs + kilit taşı `#E2CBA3` / `#B5976E`)**; ayrıca A 2. kat teras korkulukları üzerinde `ref-desert-ingame.jpg`'deki gibi ritimli **oyma taş balkon korkuluk sütuncukları (balusters)** ve pencere oyuklarında koyu iç çerçeve derinliği (**`#3B2D22`**). |
| 5 | `desert_decor_terracotta_cornices` | `true / true` | Tüm binaların (`mid_w/e_house`, `a_terrace_roof`, `b_vault_roof`, `b_house_*`) saçak kenarlarında `0.24 m` çıkıntılı **terakota korniş şeritleri (`#BE6847` / `#9E5034`)**, korniş altlarında ritimli **ahşap/taş konsol dişleri (corbels `#6E4E37`)** ve eğimli kiremit oluk basamakları. |
| 6 | `desert_decor_timber_pergolas` | `true / true` | B Bölgesi dar sokakları (`X: +15..+38`) ve Mid doğu ahşap cephelerinde `ref-desert-ingame.jpg` sağ tarafındaki **koyu ahşap kirişler, çapraz destek payandaları (`#5E422E` / `#4A3323`)**, sokak üstü gölgelik ahşap pergolalar (`Y = 3.90..4.30 m`) ve duvardan dışarı çıkan tavan mertek uçları. |
| 7 | `desert_decor_kilims_banners` | `true / true` | Duvar ve kemer üstlerinden sarkıtılmış **10 adet desenli kilim/halı** (koyu bordo `#8F352E`, çivit `#2E4A68`, altın hardal `#C9973E`, krem saçak `#E5D7BD` — Mid kemerleri, A terası, B kervansaray cephesi); Kuzey kule/kapılarda **6 Kırmızı sancak (`#C93832` / `#8C221E`)** ve Güneyde **6 Mavi sancak (`#2B62C4` / `#1B3F85`)**; A pazarında 4 adet çizgili bez pazar tentesi (**`#EFE5D1`** / **`#9E4A36`**). |
| 8 | `desert_decor_crates_sandbags_details` | `true / true` | Mevcut `desert_wood_crate` ve `desert_sandbag` collider'larının kenar/üst detay katmanı: köşe çapraz ahşap çıtaları, yatay çuval boğum katmanları, köşelere yaslı küçük kırık testi/sepet/halat aksesuarları (`<= 0.45 m`, oynanış yolunu daraltmaz) ve Kervansaray içi asılı pirinç fener çerçeveleri (`#B88B44`, hafif sıcak glow `#F6C86E`). |
| 9 | `desert_decor_palms` | `true / true` | `ref-desert-topdown.jpg` köşe kompozisyonunu yaşatan **8 adet bloklu-stilize çöl hurma palmiyesi**: gövde segmentleri **`#7D5C3E` / `#64472E`**, kademeli yelpaze yapraklar **`#5E8040` / `#4A6932` / `#769A50`** — 4'ü dış köşe kulelerinin hemen dış avlularında (`(±35.5, ±36.5)` dışında, `±44.5, ±36.0` ve `±36.0, ±54.5`), 4'ü üs avlu köşelerinde (`(±37.2, 0, ±45.5)` — `0` collider/spawn çakışması!). |
| 10 | `desert_decor_ground_paths` | `false / true` | `Y = 0.014 m` (`polygonOffset: -1`) üzerinde zemin görsel yönlendirmesi: A pazarında, Mid meydanında ve üs avlularında taş döşeme yol kenar şeritleri (`#BFA988`), A ve B gelecek bomba bölgesi daire taş mozaikleri (`(-24.5, 0)` & `(+27.0, 0)`), Kuzey/Güney gelecek bayrak kaidesi taş madalyonları (`(0, ±46.5)`, Kırmızı `#B83832` / Mavi `#2B62C4` halka) ve 3 üs çıkış eşiği takım taş şeritleri. |

---

## 9. `desert_*` Materyal Paleti (`13` Yeni `MapMaterialId`), Işık/Atmosfer, Ses ve Minimap

### 9.1. 13 Yeni `desert_*` Materyali (`stylized` `64×64`/`128×128` + `classic` `32×32`)

> **Detaylı Doku Üretim Pipeline'ı**: `VISUAL_STYLE_V1_5_0.md §2.3` kurallarına göre `stylized` modda hero taş/zemin dokuları **`128×128`**, yapısal dokular **`64×64`** (`magFilter = NearestFilter`, `minFilter = LinearMipmapLinearFilter`, `anisotropy = 4`); `classic` modda tümü **`32×32`** (`NearestFilter`, mipmap kapalı) üretilir.

| # | `MapMaterialId` | Çözünürlük (`stylized` / `classic`) | `FULL_HEIGHT_V` | Kesin Hex Paleti & Prosedürel Doku Reçetesi | Ses Yüzeyi (`audioSurface.ts`) |
| ---: | :--- | :---: | :---: | :--- | :---: |
| 1 | `desert_sand_cobble` | `128×128` / `32×32` | Hayır | Sıcak altın çöl kumu (`#DFC394`, `#D2B27F`, gölge rüzgar izi `#C19E6B`) üzerine yer yer kısmen kumla örtülü düzensiz taş parke blokları (`#CBB99C`, `#B8A487`, derz `#9B866B`). | `asphalt` |
| 2 | `desert_sandstone_wall` | `128×128` / `32×32` | Hayır | `ref-desert-ingame.jpg` ana duvarı: alt `%30` kesme kaba kumtaşı blokları (`#CBB088`, `#B99B72`, harç `#947A58`), üst `%70` sıcak çöl sıvası (`#DEC49C`, `#D3B68B`, rüzgar aşınması lekeleri `#C7A97D`). | `asphalt` |
| 3 | `desert_fortress_wall` | `64×64` / `32×32` | Hayır | Ağır kale sur duvarı: iri yatay kademeli kesme taş sıraları (`#D4B990`, `#C4A57B`, `#B29166`), derin taş derzleri (`#8E7250`) ve alt kısımda sıcak kum birikinti gradyanı. | `asphalt` |
| 4 | `desert_sandstone_trim` | `64×64` / `32×32` | Hayır | Oyma sütun, parapet ve köşe çerçeve taşı: temiz kesimli açık krem-kumtaşı (`#E4CEA7`, `#D5BC93`, pah gölgesi `#AE926B`), ince kabartma yatay silme şeritleri. | `tile` |
| 5 | `desert_arch_stone` | `64×64` / `32×32` | Hayır | Kemer lentosu & tonoz kesme taşı: simetrik taş blokları (`#DEC59D`, `#C8AC83`, kilit taşı vurgusu `#EAD5B2`, derz `#967B59`). | `tile` |
| 6 | `desert_stone_floor` | `64×64` / `32×32` | Hayır | A 2. kat terası ve iç mekân büyük kesme taş döşemesi: düzenli dikdörtgen levhalar (`#D7C2A0`, `#C9B28E`, kenar aşınması `#B39A74`, ince kumlu derzler `#9A815F`). | `tile` |
| 7 | `desert_stone_stair` | `64×64` / `32×32` | **Evet** | Taş merdiven basamağı: üst yatay yüzeyde aşınmış açık taş kenar bandı (`#E3CFA9`), dikey alın yüzeyinde sıcak gölgeli taş sırası (`#BFA279`, alt gölge `#947855`). | `tile` |
| 8 | `desert_terracotta_roof` | `64×64` / `32×32` | Hayır | Pişmiş toprak kiremit çatılar: dikey yarım-silindir oluklu kiremit sıraları (`#C26B4A`, ışık sırtı `#D6805D`, oluk gölgesi `#964B31`, tozlu kenarlar `#B8785A`). | `tile` |
| 9 | `desert_timber_wall` | `64×64` / `32×32` | Hayır | `ref-desert-ingame.jpg` sağ bina stili: koyu eskitilmiş sedir/çöl ahşap yatay kalaslar (`#7A583E`, `#674831`, damar `#523724`) + koyu çerçeve/çapraz kirişler (`#4A3120`) + alt kumtaşı kaide. | `asphalt` |
| 10 | `desert_wood_crate` | `64×64` / `32×32` | **Evet** | Güçlendirilmiş ahşap erzak sandığı: kalın dış çerçeve & diyagonal takviye çıtası (`#8C623D`, `#6E4B2D`), iç yatay tahtalar (`#A2764C`, derz `#543720`) ve köşe koyu demir çiviler (`#3A332D`). | `asphalt` |
| 11 | `desert_sandbag` | `64×64` / `32×32` | **Evet** | İstifli çuval kum torbası barikatı: şaşırtmalı şişkin jüt çuval sıraları (`#CBB58D`, üst ışık `#DCC8A2`, alt kıvrım gölgesi `#9E8762`, dikey bağ dikişleri `#846E4D`). | `asphalt` |
| 12 | `desert_spawn_red` | `64×64` / `32×32` | **Evet** | Kırmızı Karakol dış sur duvarı: kesme kumtaşı taban (`#D2B68C`) üzerine üst bantta koyu yıpranmış kırmızı taş/sancak şeridi (`#B8342E`, kenar `#7E1E1A`, altın-krem şerit `#E8C996`). | `asphalt` |
| 13 | `desert_spawn_blue` | `64×64` / `32×32` | **Evet** | Mavi Karakol dış sur duvarı: kesme kumtaşı taban (`#D2B68C`) üzerine üst bantta kobalt mavi taş/sancak şeridi (`#285BB8`, kenar `#1A3B7A`, altın-krem şerit `#E8C996`). | `asphalt` |

> **Ses Ortamı (`AudioEngine.ts`)**: `desert` haritasında düşük hacimli (`gain: 0.055`) sıcak çöl rüzgârı ortam sesi çalınır. Harici ses dosyası (`ambience-desert`) yoksa `AudioEngine.ts` içinde Web Audio pembe gürültü + yavaş bant-geçiren filtre (`240–520 Hz` LFO) ile prosedürel çöl esintisi üretilir (`0` eksik dosya hatası).

### 9.2. `desert_sun` Atmosfer, Işıklandırma, Gölge ve Sis Değerleri

| Parametre | `'stylized'` (Gelişmiş — Varsayılan) | `'classic'` (Klasik — Anında Eskiye Dönüş) |
| :--- | :--- | :--- |
| **`scene.background`** | `0x7CC2F2` *(gökyüzü kubbesi ile tam örtüşür)* | `0x90C8EE` |
| **`scene.fog`** | `new THREE.Fog(0xE6D3B3, 56, 185)` *(ufukta sıcak çöl tozu pusu; `0–56 m` cam gibi net)* | `new THREE.Fog(0xE2CFAF, 64, 195)` |
| **`renderer.toneMapping`** | `THREE.ACESFilmicToneMapping` · `toneMappingExposure = 1.04` | `THREE.NoToneMapping` · `1.00` |
| **`HemisphereLight`** | Sky `0xBFE0FF`, Ground `0x9C7A54` *(sıcak kum sekme ışığı)*, intensity **`0.88`** | Sky `0xD8ECFF`, Ground `0x8A7154`, intensity **`1.08`** |
| **Güneş Ana Işığı (`dirKey`)** | Renk `0xFFE8BE` *(altın ikindi güneşi)*, intensity **`1.65`**, konum **`(-38, 62, 30)`**, **`castShadow = true`** *(`performance` kalitede kapalı)*, `shadow.mapSize = 2048` (`1024` dokunmatik), `shadow.camera = [-56, 56, 62, -62, 10, 180]`, `bias = -0.0005`, `normalBias = 0.045` | Renk `0xFFF2D6`, intensity **`0.96`**, konum `(-0.62, 0.85, 0.48)`, `castShadow = false` |
| **Dolgu Işığı (`dirFill`)** | Renk `0x8FBCE8` *(serin gökyüzü gölge dolgusu — gölgeleri karartmadan derinlik verir)*, intensity **`0.34`**, konum `(0.55, 0.45, -0.50)`, `castShadow = false` | Renk `0xB0D2F2`, intensity **`0.32`**, konum `(0.55, 0.45, -0.50)`, `castShadow = false` |
| **Vertex AO (Sıfır FPS Maliyeti)** | Açık — gölge rengi **`#4A3825`**, 1/2/3 occluder faktörleri `0.80 / 0.66 / 0.56` + duvar tabanı `0.88` topraklama | Kapalı (`vertexColors` devre dışı) |

### 9.3. Minimap Yerleşimi (`MinimapRenderer.ts`)

- **Menzil & Izgara**: `radarRangeMeters = 28 m`, orta kesikli halka `14 m`, taktik ızgara adımı `8 m` (`rangeMeters >= 28`).
- **Harita Sınırları**: `X: [-42, +42]`, `Z: [-52, +52]`, `spawnLines: { redMaxZ: -38.0, blueMinZ: +38.0 }`.
- **Katman Okunurluğu**:
  - Tüm çatılar (`a_terrace_roof`, `mid_w/e_house_roof_*`, `passage_roof_*`, `b_vault_roof`, `b_house_*_roof_*`) `category: 'ceiling'` olduğundan otomatik gizlenir → **Kervansaray içi ve Kapalı Bayrak Kaçış Geçidi radarda cam gibi okunur!**
  - A Bölgesi `2` taş merdiveni (`category: 'ramp'`) mevcut amber basamak taramasıyla (`rgba(212, 164, 56, 0.22)`), 2. kat kemerli teras (`category: 'catwalk'`) mevcut yarı-şeffaf camgöbeği katmanla (`centerY >= 2.6 m` odak vurgulu) çizilir.
  - **Çöl Haritası Özel Dış Kenar İpucu**: `mapDef.id === 'desert'` iken harita dışı alanın kenarındaki `10 m` şeritte çok hafif sıcak kum tonu (`rgba(196, 164, 112, 0.10)`) çizilerek kale sınırları anında okunur.
