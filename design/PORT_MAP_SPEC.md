# breakshooter — TERK EDİLMİŞ LİMAN (`abandoned_port`) 3D Ölçü, AABB ve Piksel Dekor Şartnamesi (`v1.4.0`)

Bu belge, `v1.4.0` ile eklenen büyük harita **`TERK EDİLMİŞ LİMAN`** (`mapId: 'abandoned_port'`) için `shared/` çarpışma kutularına (`PORT_MAP_COLLIDERS`), 16 takım doğuş noktasına (`PORT_SPAWN_POINTS`), 2.5D çok katlı bot devriye ağına (`PORT_PATROL_WAYPOINTS`), `frontend/` piksel doku atlasına (`TextureAtlas.ts`), görsel-only dekor katmanına (`PortDecorSpec` / `MapBuilder.ts`) ve `port_afternoon` atmosferine **tek doğruluk kaynağı** olarak hizmet eder.

---

## 1. Koordinat Sistemi, Ölçüler ve Matematiksel Tasarım Garantileri

- **Koordinat Sistemi (Three.js Sağ El Kuralı)**:
  - `X` ekseni: **Batı Kargo Hangarı (`-X`) ↔ Doğu Deniz Rıhtımı (`+X`)** — Oynanabilir iç alan **`[-48.0, +48.0]` (`96.0 m`)**.
  - `Y` ekseni: **Zemin (`0.00 m`) ↔ Açık Gökyüzü (`bounds.maxY = 16.00 m`)** — Zemin kat (`Y = 0.00 m`) ve bağlantılı yüksek yürüme köprüsü / 2. kat ağı (`Y = 3.30 m`). En yüksek çarpışma kutusu Avlu Köprü Vinci üst kirişidir (`Y = 7.80 m`).
  - `Z` ekseni: **Kuzey / Kırmızı Gümrük Üssü (`-Z`) ↔ Güney / Mavi Gümrük Üssü (`+Z`)** — Oynanabilir iç alan **`[-57.5, +57.5]` (`115.0 m`)**.
  - **Toplam Oynanabilir Alan**: `96.0 m × 115.0 m = 11.040 m²` (mevcut `AVM FOOD COURT`'un ~5,9 katı; `4v4`, `6v6` ve `8v8` için ferah ama dolu endüstriyel tempo).
- **Bakış Açısı (`yaw`) Sözleşmesi**: `forward = (-Math.sin(yaw), 0, -Math.cos(yaw))`:
  - `yaw = Math.PI` (`3.14159 rad`): Güney (`+Z`) yönüne bakar (**Kırmızı Takım**, `red_1..red_8`).
  - `yaw = 0.0`: Kuzey (`-Z`) yönüne bakar (**Mavi Takım**, `blue_1..blue_8`).
- **Matematiksel Doğrulama Özeti (Tamamı Otomatik Doğrulanmış)**:
  - **Toplam AABB Çarpışma Kutusu (`PORT_MAP_COLLIDERS`)**: **`299`** kutu (`200–300` hedef aralığında).
  - **Hacim Çakışması (`aabbIntersects`)**: **`0`** (tüm `44,551` çiftte sıfır kesişim; yalnızca bitişik yüzler `max === min` temas eder).
  - **Z-Simetrisi (`Z ↔ -Z`)**: **`%100`** (`299` AABB kutusu, `16` doğuş noktası ve `55` bot devriye noktası eksiksiz ayna simetriktir).
  - **Yeni Liman Materyal Grubu**: **`22`** yeni `MapMaterialId` + **`≤ 10`** birleştirilmiş `PortDecorSpec` dekor mesh'i = toplam **`≤ 32` statik draw call** (`≤ 36` 60+ FPS bütçesi içinde).
  - **Dikeylik & Merdiven/Rampa Fiziği**: `6` adet bağımsız `10` basamaklı saf AABB rampa (`ΔY = 0.30 m <= 0.32 m`, basamak derinliği `1.00 m >= 0.55 m`, genişlik `3.00–3.60 m >= 2.40 m`). Oyuncu zıplamadan yürüyerek `Y = 0.00 m → Y = 3.30 m` köprü ağına kesintisiz çıkar ve iner; `1.0 m` 2.5D `NavGrid` üzerinde **`9.472`** düğüm ve **`738`** yüksek köprü hücresi `%100` bağlantılıdır.
  - **Minimum Kapı / Geçit / Pencere Açıklıkları**:
    - Üs çıkışları: **`4.40 m`** (her üste `4` çıkış, çıkış holü `>= 3.40 m`).
    - Ana bina kapıları ve koridorlar: **`3.00–6.40 m`** (kulübe kapıları **`2.40 m >= 2.20 m`**; açık konteyner tünelleri **`2.60 m`** iç genişlik × **`2.60 m`** yükseklik).
    - Tüm nişan pencereleri: zemine göre **`0.90 → 2.30 m`** (`1.40 m` açık ateş aralığı; 2. katta **`4.20 → 5.60 m`**).
  - **Spawn Güvenliği (`8v8` — 16 Doğuş Noktası)**:
    - Takım içi minimum mesafe: **`7.00 m`** (`>= 5.50 m`).
    - Duvar açıklığı: tüm noktalarda **`>= 2.50 m`**.
    - **Arena → Spawn Doğrudan Görüş Hattı (LOS)**: Oyun alanının tamamından (`X ∈ [-47.5, +47.5]`, `Z ∈ [-40.0, +40.0]`, hem zemin `Y = 1.62 m` hem yüksek köprü `Y = 4.92 m` göz yüksekliklerinden, 16 doğuş kutusunun merkezi + 4 köşesine) **`0` LOS sızıntısı**.

---

## 2. Üstten Görünüm Bölge Planı ve 4 Taktik Koridor Mimarisi

Harita, `Z ↔ -Z` ekseninde `%100` simetrik ancak `X` ekseninde **4 farklı görsel ve taktik kimliğe sahip koridor** etrafında kurgulanmıştır; böylece her oyuncu haritanın neresinde olduğunu 1 saniyede anlar ve her silah sınıfı (`Beretta DT11`, `Kwc M11 Uzi`, `Sarsılmaz MPT-76`, `Barrett M82`) kendi doğal oyun alanını bulur:

### 2.1. Dört Ana Taktik Koridor & Kapalı Alanlar

| Koridor | X Aralığı | Başlıca Yapılar, Kapalı Alanlar & Araçlar | Çatışma Mesafesi & İdeal Silahlar |
| :--- | :---: | :--- | :--- |
| **1. Batı — Terk Edilmiş Kargo Hangarı & Yükleme Avlusu (`hangar`)** | `-48.0 .. -27.5` | `20.5 × 50.0 m` çatılı devasa kapalı **Kargo Hangarı** (`Y = 7.20 m` tavan, `6.4 m` kamyon yükleme kapıları, `3` doğu avlu kapısı, `2` nişan penceresi), içeride **2 forklift**, **2 yeşil konteyner**, palet siperleri ve doğu duvarı boyunca **`Y = 3.30 m` çelik asma kat yürüyüş köprüsü + 2 iç rampa**; kuzey/güney avluda **2 terk edilmiş kargo kamyonu & dorse**. | `6–22 m` yakın-orta CQB ve asma kat dikey baskınları · **`Beretta DT11`**, **`Kwc M11 Uzi`** |
| **2. Batı-Orta — Konteyner Labirenti & RTG Avlu Vinçleri (`west_yard`)** | `-27.5 .. -8.0` | 4 paslı renkte tek/çift katlı konteynerler, **2 adet içinden geçilebilir açık kapılı paslı konteyner tüneli**, altından geçilebilen **2 dev sarı Avlu Köprü Vinci (RTG Gantry Crane)** (`12.8 m` açıklık, `6.4 m` yükseklik), kuzey & güney **2 kapalı Batı Gümrük Güvenlik Kulübesi** (`4.8 m` panoramik nişan penceresi + `2.4 m` kapı) ve tepeden geçen **Batı Gökyüzü Köprüsü (`Y = 3.30 m`)**. | `12–38 m` çok açılı konteyner manevraları & köprü altı pusu · **`Kwc M11 Uzi`**, **`Sarsılmaz MPT-76`** |
| **3. Merkez — 2 Katlı Liman Yönetim Binası & Omurga Köprüleri (`control` + `catwalk`)** | `-8.0 .. +8.0` | Haritanın kalbinde `16 × 20 m` **2 Katlı Liman Yönetim Binası / Kontrol Ofisi**: Zemin katta (`Y = 0..3.0 m`) 4 geniş kapı, 4 panoramik nişan penceresi ve resepsiyon siperi; 2. katta (`Y = 3.30..6.30 m`) 4 tarafı panoramik kontrol odası, merkez kontrol konsolu ve 4 yöne doğrudan açılan **Yüksek Yürüme Köprüleri (Batı/Doğu Gökyüzü Köprüleri + Kuzey/Güney Omurga Köprüleri & Ana Rampalar)**; kuzey/güney meydanlarda **2 forklift** ve Jersey bariyerler. | `10–55 m` hakim orta kontrol & 2. kat çapraz ateş · **`Sarsılmaz MPT-76`**, **`Barrett M82`** |
| **4. Doğu — Konteyner Sokağı, Rıhtım Bakım Atölyesi & Deniz Kenarı (`east_yard` + `quay`)** | `+8.0 .. +48.0` | Doğu-orta uzun menzilli çift katlı konteyner sokağı + **2 adet içinden geçilebilir mavi açık konteyner tüneli** + **2 sevkiyat forklifti**; merkez-doğuda 4 kapılı, 4 pencereli kapalı **Rıhtım Bakım Atölyesi / Sevkiyat Odası** (`12 × 21 m`) ve üstünde **Doğu Gökyüzü Köprüsü + 2 rampayla bağlı yürünebilir `Y = 3.30 m` çatı terası**; kuzey & güney **2 kapalı Doğu Rıhtım Güvenlik Kulübesi** ve doğu tel örgü boyunca (`X: +44..+48`) deniz & terk edilmiş gemi manzaralı **Rıhtım Gezinti Yolu**. | `25–68 m` uzun keskin nişancı koridorları & deniz kanadı sızması · **`Barrett M82`**, **`Sarsılmaz MPT-76`** |

### 2.2. Dikey Köprü Ağı ve Rampa Bağlantı Diyagramı (`Y = 3.30 m`)

```mermaid
flowchart LR
    RN["Kuzey Omurga Rampası
Z: -31 -> -21 (10 basamak)"] --> CSN["Kuzey Omurga Köprüsü
Y=3.30m"]
    RS["Güney Omurga Rampası
Z: +31 -> +21 (10 basamak)"] --> CSS["Güney Omurga Köprüsü
Y=3.30m"]
    CSN --> CTRL2["Yönetim Binası 2. Kat
Kontrol Odası (Y=3.30m)"]
    CSS --> CTRL2

    RHN["Hangar Kuzey Rampası
Z: -22 -> -12"] --> MEZZ["Hangar Çelik Asma Kat
Y=3.30m"]
    RHS["Hangar Güney Rampası
Z: +22 -> +12"] --> MEZZ
    MEZZ <--> BW["Batı Gökyüzü Köprüsü
X: -28..-8 · Y=3.30m"] <--> CTRL2

    CTRL2 <--> BE["Doğu Gökyüzü Köprüsü
X: +8..+32 · Y=3.30m"] <--> WSR["Bakım Atölyesi Çatı Terası
X: +32..+44 · Y=3.30m"]
    REN["Doğu Kuzey Rampası
Z: -20.5 -> -10.5"] --> WSR
    RES["Doğu Güney Rampası
Z: +20.5 -> +10.5"] --> WSR
```

### 2.3. Ölçekli Üstten Görünüm Krokisi (Doğrulanmış 299 AABB'den Üretilmiş — `1 karakter X = 2.0 m`, `1 satır Z = 2.5 m`)

`#` = Bina Duvarı / Kulübe / Üs Kalkanı · `C` = Konteyner (Tek/Çift Kat) · `T` = İçinden Geçilebilir Açık Konteyner Tüneli · `=` = Yüksek Yürüme Köprüsü / 2. Kat (`Y=3.30m`) · `^` = 10 Basamaklı Çelik Rampa (`Y=0→3.30m`) · `G` = RTG Avlu Vinci · `V` = Araç (Kargo Kamyonu / Forklift) · `+` = Alçak/Orta Siper · `R` / `B` = Kırmızı / Mavi Doğuş Noktası (`8 + 8`)

```text
         Batı Hangar [-48..-27.5]  Batı Avlu [-27..-9]  Merkez [-8..+8]  Doğu Avlu [+9..+31]  Rıhtım [+32..+48]
         -48       -28       -8   0   +8       +28       +48
         +------------------------------------------------+
Z=-56.2 |................................................|
Z=-53.8 |..R...R.......R...R..........R...R.......R...R..|  <- Kırmızı Gümrük Üs Terminali (8 Doğuş, Z=-54.5)
Z=-51.2 |................................................|
Z=-48.8 |................................................|
Z=-46.2 |###..###########..############..###########..###|  <- 4 Geniş Üs Çıkışı (4.4m) + Çift Katlı Anti-LOS Kalkanı
Z=-43.8 |................................................|
Z=-41.2 |.CCCCC........CCCCCC........CCCCCC........CCCCC.|  <- Dış Anti-LOS Çift Katlı Konteyner Siperleri
Z=-38.8 |................................................|
Z=-36.2 |...........#....C......++..........C......#.....|
Z=-33.8 |...VVVVV...#....C..................C......#.....|  <- Kargo Kamyonu (Batı) · Batı & Doğu Güvenlik Kulübeleri
Z=-31.2 |................C..................C............|
Z=-28.8 |.......................^^.......................|
Z=-26.2 |................CCC....^^....CCC............C...|  <- Kuzey Merkez Rampa (Y=0->3.3m) & Yatay Konteynerler
Z=-23.8 |....................V..^^...................C...|
Z=-21.2 |........^^.............^^.......................|
Z=-18.8 |........^^.............==.............V.^^......|  <- Kuzey RTG Avlu Vinci · Hangar & Atölye Rampaları
Z=-16.2 |........^^.............==...............^^......|
Z=-13.8 |........^^.......C.....==.....C.........^^......|
Z=-11.2 |........==.CC.T..C.....==.....C..T..CC..^^......|
Z= -8.8 |...CC...==.CC.T..C..========..C..T..CC..======..|  <- Kargo Hangarı · Açık Tünel (T) · 2 Katlı Yönetim · Atölye
Z= -6.2 |...CC...==.CC.T.....========.....T..CC..======.+|
Z= -3.8 |........==..++......========...+........======..|
Z= -1.2 |...++...======================================..|  <- Y=3.30m Gökyüzü Köprüsü (Hangar <-> Yönetim 2F <-> Atölye)
Z= +1.2 |...++...======================================..|
Z= +3.8 |........==..++......========...+........======..|
Z= +6.2 |...CC...==.CC.T.....========.....T..CC..======.+|
Z= +8.8 |...CC...==.CC.T..C..========..C..T..CC..======..|  <- Güney Simetrik Konteyner & Açık Tünel (T) Koridorları
Z=+11.2 |........==.CC.T..C.....==.....C..T..CC..^^......|
Z=+13.8 |........^^.......C.....==.....C.........^^......|
Z=+16.2 |........^^.............==...............^^......|
Z=+18.8 |........^^.............==.............V.^^......|  <- Güney RTG Avlu Vinci · Hangar & Atölye Rampaları
Z=+21.2 |........^^.............^^.......................|
Z=+23.8 |....................V..^^...................C...|
Z=+26.2 |................CCC....^^....CCC............C...|
Z=+28.8 |.......................^^.......................|
Z=+31.2 |................C..................C............|
Z=+33.8 |...VVVVV...#....C..................C......#.....|  <- Güney Kargo Kamyonu · Batı & Doğu Güvenlik Kulübeleri
Z=+36.2 |...........#....C......++..........C......#.....|
Z=+38.8 |................................................|
Z=+41.2 |.CCCCC........CCCCCC........CCCCCC........CCCCC.|
Z=+43.8 |................................................|
Z=+46.2 |###..###########..############..###########..###|  <- Mavi Üs 4 Geniş Çıkış (4.4m)
Z=+48.8 |................................................|
Z=+51.2 |................................................|
Z=+53.8 |..B...B.......B...B..........B...B.......B...B..|  <- Mavi Gümrük Üs Terminali (8 Doğuş, Z=+54.5)
Z=+56.2 |................................................|
         +------------------------------------------------+
```

---

## 3. Dikeylik, Rampa/Merdiven Basamak Kuralları ve Yükseklik Katmanları

Ortak fizik motoruna eklenen `PLAYER_PHYSICS.maxStepHeight = 0.36 m` ve `1.0 m` çözünürlüklü 2.5D `NavGrid` (`ΔY_up <= 0.36 m`, `ΔY_down <= 0.45 m`) ile **hem insan oyuncular hem botlar** tüm rampalarda zıplamadan ve takılmadan yürür:

| Yapı Katmanı | Y Aralığı (`minY → maxY`) | Teknik Şart ve Oynanış Rolü |
| :--- | :---: | :--- |
| **Zemin Döşemesi (`floor`)** | `-0.60 → 0.00 m` | Tüm `96 × 115 m` liman sahası tabanı. |
| **Saf AABB Rampa Basamakları (`ramp`)** | `0.00 → 0.30, 0.60, ..., 3.00 m` | 6 rampa × 10 basamak = **`60` kutu**. Her basamak **`ΔY = 0.30 m`** (`<= 0.32 m`), derinlik **`1.00 m`** (`1.0 m` NavGrid hücresiyle birebir kilitli → asla basamak atlamaz!), genişlik **`3.00–3.60 m`** (`>= 2.40 m`). 10. basamaktan (`3.00 m`) köprü tabanına (`3.30 m`) son geçiş de `ΔY = 0.30 m`'dir. |
| **Yüksek Köprü / 2. Kat Tabanı (`catwalk`)** | **`3.00 → 3.30 m`** (`0.30 m` kalınlık) | Altından **`3.00 m`** tam net geçiş yüksekliği sağlar (ayakta `1.80 m` + tam zıplama `1.068 m` = `2.868 m < 3.00 m` → kafayı çarpmadan zıplanır!). `6` ana döşeme: `ctrl_floor_2f`, `catwalk_spine_n/s`, `catwalk_bridge_w/e`, `hangar_mezzanine`, `workshop_roof_deck`. |
| **Köprü Taktik Korkuluk / Parapet (`cover_med`)** | **`3.30 → 4.18 m`** (`0.88 m` boy) | Eğilince tam gövde koruması, ayakta (`1.62 m` göz → `4.92 m`) temiz nişan alma imkânı; uçlarda ve atölye/hangar kenarlarında stratejik ateş & atlama boşlukları bırakılmıştır. |
| **Zıplanabilir Zemin Siperleri (`cover_low`/`cover_med`)** | `0.00 → 0.88 m` / `1.10–1.50 m` | `0.88 m` beton Jersey bariyerler, palet yığınları ve çalışma tezgahları tek zıplamayla (`1.068 m`) aşılabilir; `1.15–1.50 m` yağ varilleri ve ahşap sandıklar ayakta peek/siper sağlar. |
| **Nişan Pencereleri (1. Kat & 2. Kat)** | `0.90 → 2.30 m` (1F) · `4.20 → 5.60 m` (2F) | Yönetim binası (1F + 2F), Bakım Atölyesi, Kargo Hangarı doğu cephesi ve 4 Gümrük Kulübesinde standart `1.40 m` açık pencere açıklığı. |
| **Konteynerler & Çatılar** | `2.60 m` (tek kat) · `5.20 m` (çift kat) · `6.70–7.60 m` (çatılar) | Tüm bina çatıları (`hangar_roof`, `ctrl_roof`, `spawn_canopy_*`, `guard_*_roof`, açık konteyner tavanları `wt_*_rf_*` ve vinç üst kirişi `crane_bridge_*`) **`category: 'ceiling'`** taşır; böylece `MinimapRenderer` bina iç planını kapatmadan çizer. |

### 3.1. `shared/src/types.ts` İçin Gerekli Tip Uzantıları (AVM %100 Geriye Dönük Uyumlu)

- `MapZone`: Mevcut AVM bölgelerine (`'shell' | 'spawn' | 'atrium' | 'shops' | 'food'`) ek olarak **`'hangar' | 'west_yard' | 'control' | 'catwalk' | 'east_yard' | 'quay'`** eklenir.
- `ColliderCategory`: Mevcut 6 kategoriye (`'floor' | 'ceiling' | 'wall' | 'pillar' | 'cover_med' | 'cover_low'`) ek olarak **`'catwalk' | 'ramp'`** eklenir.

---

## 4. Eksiksiz 299 AABB Çarpışma ve Sahne Kutusu Tablosu (`PORT_MAP_COLLIDERS`)

Her satır `shared/src/maps/portMap.ts` (veya `shared/src/map.ts`), sunucu/istemci fiziği, hitscan/el bombası ışın dökümü, 2.5D `NavGrid`, `MinimapRenderer` ve Three.js statik sahne birleştiricisi için **tek kaynaktır**.
**Bölüm Dağılımı**: Dış Kabuk (`7`) · Üs Terminalleri & Çift Katmanlı Anti-LOS (`28`) · 2 Katlı Yönetim Binası (`36`) · Yüksek Köprüler, Korkuluklar & Ayaklar (`24`) · 6 × 10 Basamaklı Rampalar (`60`) · Batı Kargo Hangarı (`27`) · Doğu Bakım Atölyesi (`17`) · 4 Gümrük Güvenlik Kulübesi (`28`) · Konteynerler — 4 Açık Tünel + 24 Tek/Çift Kat (`36`) · 2 RTG Avlu Vinci (`12`) · Dış Araçlar — 4 Forklift + 2 Kamyon (`12`) · Zemin Taktik Siperler (`12`) = **Toplam `299` AABB**.

| # | ID | Bölge (`zone`) | Kategori (`category`) | Materyal (`material`) | `minX` | `maxX` | `minY` | `maxY` | `minZ` | `maxZ` | Açıklama |
| ---: | :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| 1 | `port_shell_floor` | `shell` | `floor` | `port_asphalt_yard` | `-48.60` | `48.60` | `-0.60` | `0.00` | `-58.10` | `58.10` | Liman ana beton-asfalt zemin döşemesi |
| 2 | `port_shell_wall_n` | `shell` | `wall` | `port_spawn_red` | `-48.60` | `48.60` | `0.00` | `5.20` | `-58.10` | `-57.50` | Kuzey dış liman duvarı (Kırmızı Üs) |
| 3 | `port_shell_wall_s` | `shell` | `wall` | `port_spawn_blue` | `-48.60` | `48.60` | `0.00` | `5.20` | `57.50` | `58.10` | Güney dış liman duvarı (Mavi Üs) |
| 4 | `port_shell_base_w` | `shell` | `wall` | `port_concrete_wall` | `-48.60` | `-48.00` | `0.00` | `1.20` | `-57.50` | `57.50` | Batı çevre alt beton kaidesi |
| 5 | `port_shell_fence_w` | `shell` | `wall` | `port_fence_chainlink` | `-48.60` | `-48.00` | `1.20` | `4.80` | `-57.50` | `57.50` | Batı çevre yarı-şeffaf tel örgü sınırı |
| 6 | `port_shell_base_e` | `shell` | `wall` | `port_concrete_wall` | `48.00` | `48.60` | `0.00` | `1.20` | `-57.50` | `57.50` | Doğu rıhtım alt beton korkuluk kaidesi |
| 7 | `port_shell_fence_e` | `shell` | `wall` | `port_fence_chainlink` | `48.00` | `48.60` | `1.20` | `4.80` | `-57.50` | `57.50` | Doğu rıhtım yarı-şeffaf tel örgü (deniz & gemi manzaralı) |
| 8 | `spawn_wall_w1_n` | `spawn` | `wall` | `port_concrete_wall` | `-48.00` | `-43.00` | `0.00` | `5.20` | `-46.80` | `-45.00` | Kuzey üs uzak batı kalkan duvarı |
| 9 | `spawn_wall_w1_s` | `spawn` | `wall` | `port_concrete_wall` | `-48.00` | `-43.00` | `0.00` | `5.20` | `45.00` | `46.80` | Güney üs uzak batı kalkan duvarı |
| 10 | `spawn_wall_w2_n` | `spawn` | `wall` | `port_concrete_wall` | `-38.60` | `-16.40` | `0.00` | `5.20` | `-46.80` | `-45.00` | Kuzey üs batı-orta ana kalkan duvarı |
| 11 | `spawn_wall_w2_s` | `spawn` | `wall` | `port_concrete_wall` | `-38.60` | `-16.40` | `0.00` | `5.20` | `45.00` | `46.80` | Güney üs batı-orta ana kalkan duvarı |
| 12 | `spawn_wall_mid_n` | `spawn` | `wall` | `port_concrete_wall` | `-12.00` | `12.00` | `0.00` | `5.20` | `-46.80` | `-45.00` | Kuzey üs merkez ana kalkan duvarı |
| 13 | `spawn_wall_mid_s` | `spawn` | `wall` | `port_concrete_wall` | `-12.00` | `12.00` | `0.00` | `5.20` | `45.00` | `46.80` | Güney üs merkez ana kalkan duvarı |
| 14 | `spawn_wall_e2_n` | `spawn` | `wall` | `port_concrete_wall` | `16.40` | `38.60` | `0.00` | `5.20` | `-46.80` | `-45.00` | Kuzey üs doğu-orta ana kalkan duvarı |
| 15 | `spawn_wall_e2_s` | `spawn` | `wall` | `port_concrete_wall` | `16.40` | `38.60` | `0.00` | `5.20` | `45.00` | `46.80` | Güney üs doğu-orta ana kalkan duvarı |
| 16 | `spawn_wall_e1_n` | `spawn` | `wall` | `port_concrete_wall` | `43.00` | `48.00` | `0.00` | `5.20` | `-46.80` | `-45.00` | Kuzey üs uzak doğu kalkan duvarı |
| 17 | `spawn_wall_e1_s` | `spawn` | `wall` | `port_concrete_wall` | `43.00` | `48.00` | `0.00` | `5.20` | `45.00` | `46.80` | Güney üs uzak doğu kalkan duvarı |
| 18 | `spawn_canopy_n` | `spawn` | `ceiling` | `port_roof_tar` | `-46.00` | `46.00` | `5.20` | `5.60` | `-57.50` | `-46.80` | Kuzey gümrük üssü terminal sundurma çatısı |
| 19 | `spawn_canopy_s` | `spawn` | `ceiling` | `port_roof_tar` | `-46.00` | `46.00` | `5.20` | `5.60` | `46.80` | `57.50` | Güney gümrük üssü terminal sundurma çatısı |
| 20 | `spawn_inner_w1_n` | `spawn` | `wall` | `port_spawn_red` | `-48.00` | `-29.70` | `0.00` | `5.20` | `-51.00` | `-50.20` | Kuzey üs iç batı gümrük güvenlik kalkanı |
| 21 | `spawn_inner_w1_s` | `spawn` | `wall` | `port_spawn_blue` | `-48.00` | `-29.70` | `0.00` | `5.20` | `50.20` | `51.00` | Güney üs iç batı gümrük güvenlik kalkanı |
| 22 | `spawn_inner_w2_n` | `spawn` | `wall` | `port_spawn_red` | `-25.30` | `-2.20` | `0.00` | `5.20` | `-51.00` | `-50.20` | Kuzey üs iç batı-orta gümrük güvenlik kalkanı |
| 23 | `spawn_inner_w2_s` | `spawn` | `wall` | `port_spawn_blue` | `-25.30` | `-2.20` | `0.00` | `5.20` | `50.20` | `51.00` | Güney üs iç batı-orta gümrük güvenlik kalkanı |
| 24 | `spawn_inner_e2_n` | `spawn` | `wall` | `port_spawn_red` | `2.20` | `25.30` | `0.00` | `5.20` | `-51.00` | `-50.20` | Kuzey üs iç doğu-orta gümrük güvenlik kalkanı |
| 25 | `spawn_inner_e2_s` | `spawn` | `wall` | `port_spawn_blue` | `2.20` | `25.30` | `0.00` | `5.20` | `50.20` | `51.00` | Güney üs iç doğu-orta gümrük güvenlik kalkanı |
| 26 | `spawn_inner_e1_n` | `spawn` | `wall` | `port_spawn_red` | `29.70` | `48.00` | `0.00` | `5.20` | `-51.00` | `-50.20` | Kuzey üs iç doğu gümrük güvenlik kalkanı |
| 27 | `spawn_inner_e1_s` | `spawn` | `wall` | `port_spawn_blue` | `29.70` | `48.00` | `0.00` | `5.20` | `50.20` | `51.00` | Güney üs iç doğu gümrük güvenlik kalkanı |
| 28 | `spawn_baffle_w1_n` | `spawn` | `wall` | `port_container_rust` | `-46.20` | `-35.40` | `0.00` | `5.20` | `-41.40` | `-40.00` | Kuzey batı çıkış anti-LOS çift katlı konteyner siperi |
| 29 | `spawn_baffle_w1_s` | `spawn` | `wall` | `port_container_rust` | `-46.20` | `-35.40` | `0.00` | `5.20` | `40.00` | `41.40` | Güney batı çıkış anti-LOS çift katlı konteyner siperi |
| 30 | `spawn_baffle_w2_n` | `spawn` | `wall` | `port_container_blue` | `-19.60` | `-8.80` | `0.00` | `5.20` | `-41.40` | `-40.00` | Kuzey batı-orta çıkış anti-LOS çift katlı konteyner siperi |
| 31 | `spawn_baffle_w2_s` | `spawn` | `wall` | `port_container_blue` | `-19.60` | `-8.80` | `0.00` | `5.20` | `40.00` | `41.40` | Güney batı-orta çıkış anti-LOS çift katlı konteyner siperi |
| 32 | `spawn_baffle_e2_n` | `spawn` | `wall` | `port_container_olive` | `8.80` | `19.60` | `0.00` | `5.20` | `-41.40` | `-40.00` | Kuzey doğu-orta çıkış anti-LOS çift katlı konteyner siperi |
| 33 | `spawn_baffle_e2_s` | `spawn` | `wall` | `port_container_olive` | `8.80` | `19.60` | `0.00` | `5.20` | `40.00` | `41.40` | Güney doğu-orta çıkış anti-LOS çift katlı konteyner siperi |
| 34 | `spawn_baffle_e1_n` | `spawn` | `wall` | `port_container_mustard` | `35.40` | `46.20` | `0.00` | `5.20` | `-41.40` | `-40.00` | Kuzey doğu çıkış anti-LOS çift katlı konteyner siperi |
| 35 | `spawn_baffle_e1_s` | `spawn` | `wall` | `port_container_mustard` | `35.40` | `46.20` | `0.00` | `5.20` | `40.00` | `41.40` | Güney doğu çıkış anti-LOS çift katlı konteyner siperi |
| 36 | `ctrl_1f_ns_wl_n` | `control` | `wall` | `port_concrete_wall` | `-7.50` | `-1.80` | `0.00` | `3.00` | `-10.00` | `-9.50` | Yönetim binası 1. kat kuzey sol duvarı |
| 37 | `ctrl_1f_ns_wl_s` | `control` | `wall` | `port_concrete_wall` | `-7.50` | `-1.80` | `0.00` | `3.00` | `9.50` | `10.00` | Yönetim binası 1. kat kuzey sol duvarı |
| 38 | `ctrl_1f_ns_wr_n` | `control` | `wall` | `port_concrete_wall` | `1.80` | `7.50` | `0.00` | `3.00` | `-10.00` | `-9.50` | Yönetim binası 1. kat kuzey sağ duvarı |
| 39 | `ctrl_1f_ns_wr_s` | `control` | `wall` | `port_concrete_wall` | `1.80` | `7.50` | `0.00` | `3.00` | `9.50` | `10.00` | Yönetim binası 1. kat kuzey sağ duvarı |
| 40 | `ctrl_1f_ns_dl_n` | `control` | `wall` | `port_concrete_wall` | `-1.80` | `1.80` | `2.30` | `3.00` | `-10.00` | `-9.50` | Yönetim binası 1. kat kuzey kapı lentosu |
| 41 | `ctrl_1f_ns_dl_s` | `control` | `wall` | `port_concrete_wall` | `-1.80` | `1.80` | `2.30` | `3.00` | `9.50` | `10.00` | Yönetim binası 1. kat kuzey kapı lentosu |
| 42 | `ctrl_1f_w_hdr` | `control` | `wall` | `port_concrete_wall` | `-8.00` | `-7.50` | `2.30` | `3.00` | `-10.00` | `10.00` | Yönetim binası 1. kat batı üst lento kirişi |
| 43 | `ctrl_1f_w_cp_n` | `control` | `pillar` | `port_concrete_wall` | `-8.00` | `-7.50` | `0.00` | `2.30` | `-10.00` | `-8.00` | Yönetim binası 1. kat kuzey-batı köşe duvarı |
| 44 | `ctrl_1f_w_cp_s` | `control` | `pillar` | `port_concrete_wall` | `-8.00` | `-7.50` | `0.00` | `2.30` | `8.00` | `10.00` | Yönetim binası 1. kat kuzey-batı köşe duvarı |
| 45 | `ctrl_1f_w_ws_n` | `control` | `wall` | `port_concrete_wall` | `-8.00` | `-7.50` | `0.00` | `0.90` | `-8.00` | `-1.80` | Yönetim binası 1. kat kuzey-batı pencere eşiği |
| 46 | `ctrl_1f_w_ws_s` | `control` | `wall` | `port_concrete_wall` | `-8.00` | `-7.50` | `0.00` | `0.90` | `1.80` | `8.00` | Yönetim binası 1. kat kuzey-batı pencere eşiği |
| 47 | `ctrl_1f_e_hdr` | `control` | `wall` | `port_concrete_wall` | `7.50` | `8.00` | `2.30` | `3.00` | `-10.00` | `10.00` | Yönetim binası 1. kat doğu üst lento kirişi |
| 48 | `ctrl_1f_e_cp_n` | `control` | `pillar` | `port_concrete_wall` | `7.50` | `8.00` | `0.00` | `2.30` | `-10.00` | `-8.00` | Yönetim binası 1. kat kuzey-doğu köşe duvarı |
| 49 | `ctrl_1f_e_cp_s` | `control` | `pillar` | `port_concrete_wall` | `7.50` | `8.00` | `0.00` | `2.30` | `8.00` | `10.00` | Yönetim binası 1. kat kuzey-doğu köşe duvarı |
| 50 | `ctrl_1f_e_ws_n` | `control` | `wall` | `port_concrete_wall` | `7.50` | `8.00` | `0.00` | `0.90` | `-8.00` | `-1.80` | Yönetim binası 1. kat kuzey-doğu pencere eşiği |
| 51 | `ctrl_1f_e_ws_s` | `control` | `wall` | `port_concrete_wall` | `7.50` | `8.00` | `0.00` | `0.90` | `1.80` | `8.00` | Yönetim binası 1. kat kuzey-doğu pencere eşiği |
| 52 | `ctrl_1f_desk` | `control` | `cover_med` | `port_concrete_barrier` | `-2.60` | `2.60` | `0.00` | `0.88` | `-1.00` | `1.00` | Yönetim binası zemin kat merkez resepsiyon siperi |
| 53 | `ctrl_floor_2f` | `control` | `catwalk` | `port_concrete_wall` | `-8.00` | `8.00` | `3.00` | `3.30` | `-10.00` | `10.00` | Yönetim binası 2. kat kontrol odası tabanı (Y=3.30m) |
| 54 | `ctrl_2f_w_hdr` | `control` | `wall` | `port_office_plaster` | `-8.00` | `-7.50` | `5.60` | `6.30` | `-10.00` | `10.00` | Yönetim binası 2. kat batı üst lento kirişi |
| 55 | `ctrl_2f_w_cp_n` | `control` | `pillar` | `port_office_plaster` | `-8.00` | `-7.50` | `3.30` | `5.60` | `-10.00` | `-9.00` | Yönetim binası 2. kat kuzey-batı köşe kolonu |
| 56 | `ctrl_2f_w_cp_s` | `control` | `pillar` | `port_office_plaster` | `-8.00` | `-7.50` | `3.30` | `5.60` | `9.00` | `10.00` | Yönetim binası 2. kat kuzey-batı köşe kolonu |
| 57 | `ctrl_2f_w_ws_n` | `control` | `wall` | `port_office_plaster` | `-8.00` | `-7.50` | `3.30` | `4.20` | `-9.00` | `-1.80` | Yönetim binası 2. kat kuzey-batı panoramik pencere eşiği |
| 58 | `ctrl_2f_w_ws_s` | `control` | `wall` | `port_office_plaster` | `-8.00` | `-7.50` | `3.30` | `4.20` | `1.80` | `9.00` | Yönetim binası 2. kat kuzey-batı panoramik pencere eşiği |
| 59 | `ctrl_2f_e_hdr` | `control` | `wall` | `port_office_plaster` | `7.50` | `8.00` | `5.60` | `6.30` | `-10.00` | `10.00` | Yönetim binası 2. kat doğu üst lento kirişi |
| 60 | `ctrl_2f_e_cp_n` | `control` | `pillar` | `port_office_plaster` | `7.50` | `8.00` | `3.30` | `5.60` | `-10.00` | `-9.00` | Yönetim binası 2. kat kuzey-doğu köşe kolonu |
| 61 | `ctrl_2f_e_cp_s` | `control` | `pillar` | `port_office_plaster` | `7.50` | `8.00` | `3.30` | `5.60` | `9.00` | `10.00` | Yönetim binası 2. kat kuzey-doğu köşe kolonu |
| 62 | `ctrl_2f_e_ws_n` | `control` | `wall` | `port_office_plaster` | `7.50` | `8.00` | `3.30` | `4.20` | `-9.00` | `-1.80` | Yönetim binası 2. kat kuzey-doğu panoramik pencere eşiği |
| 63 | `ctrl_2f_e_ws_s` | `control` | `wall` | `port_office_plaster` | `7.50` | `8.00` | `3.30` | `4.20` | `1.80` | `9.00` | Yönetim binası 2. kat kuzey-doğu panoramik pencere eşiği |
| 64 | `ctrl_2f_ns_hdr_n` | `control` | `wall` | `port_office_plaster` | `-7.50` | `7.50` | `5.60` | `6.30` | `-10.00` | `-9.50` | Yönetim binası 2. kat kuzey üst lento kirişi |
| 65 | `ctrl_2f_ns_hdr_s` | `control` | `wall` | `port_office_plaster` | `-7.50` | `7.50` | `5.60` | `6.30` | `9.50` | `10.00` | Yönetim binası 2. kat kuzey üst lento kirişi |
| 66 | `ctrl_2f_ns_wsl_n` | `control` | `wall` | `port_office_plaster` | `-7.50` | `-1.80` | `3.30` | `4.20` | `-10.00` | `-9.50` | Yönetim binası 2. kat kuzey-sol panoramik pencere eşiği |
| 67 | `ctrl_2f_ns_wsl_s` | `control` | `wall` | `port_office_plaster` | `-7.50` | `-1.80` | `3.30` | `4.20` | `9.50` | `10.00` | Yönetim binası 2. kat kuzey-sol panoramik pencere eşiği |
| 68 | `ctrl_2f_ns_wsr_n` | `control` | `wall` | `port_office_plaster` | `1.80` | `7.50` | `3.30` | `4.20` | `-10.00` | `-9.50` | Yönetim binası 2. kat kuzey-sağ panoramik pencere eşiği |
| 69 | `ctrl_2f_ns_wsr_s` | `control` | `wall` | `port_office_plaster` | `1.80` | `7.50` | `3.30` | `4.20` | `9.50` | `10.00` | Yönetim binası 2. kat kuzey-sağ panoramik pencere eşiği |
| 70 | `ctrl_2f_console` | `control` | `cover_med` | `port_railing_steel` | `-1.80` | `1.80` | `3.30` | `4.18` | `-1.20` | `1.20` | Yönetim binası 2. kat kontrol konsolu siperi |
| 71 | `ctrl_roof` | `control` | `ceiling` | `port_roof_tar` | `-8.40` | `8.40` | `6.30` | `6.70` | `-10.40` | `10.40` | Yönetim binası ana çatısı |
| 72 | `catwalk_spine_n` | `catwalk` | `catwalk` | `port_catwalk_grate` | `-1.80` | `1.80` | `3.00` | `3.30` | `-21.00` | `-10.00` | Kuzey merkez yüksek yürüme köprüsü (Y=3.30m) |
| 73 | `catwalk_spine_s` | `catwalk` | `catwalk` | `port_catwalk_grate` | `-1.80` | `1.80` | `3.00` | `3.30` | `10.00` | `21.00` | Güney merkez yüksek yürüme köprüsü (Y=3.30m) |
| 74 | `catwalk_bridge_w` | `catwalk` | `catwalk` | `port_catwalk_grate` | `-28.00` | `-8.00` | `3.00` | `3.30` | `-1.80` | `1.80` | Batı gökyüzü köprüsü — Hangar ↔ Yönetim (Y=3.30m) |
| 75 | `catwalk_bridge_e` | `catwalk` | `catwalk` | `port_catwalk_grate` | `8.00` | `32.00` | `3.00` | `3.30` | `-1.80` | `1.80` | Doğu gökyüzü köprüsü — Yönetim ↔ Atölye (Y=3.30m) |
| 76 | `hangar_mezzanine` | `hangar` | `catwalk` | `port_catwalk_grate` | `-32.00` | `-28.00` | `3.00` | `3.30` | `-12.00` | `12.00` | Kargo Hangarı doğu duvarı çelik asma kat yürüyüş köprüsü (Y=3.30m) |
| 77 | `workshop_roof_deck` | `quay` | `catwalk` | `port_catwalk_grate` | `32.00` | `44.00` | `3.00` | `3.30` | `-10.50` | `10.50` | Rıhtım Bakım Atölyesi yürünebilir çatı terası (Y=3.30m) |
| 78 | `ramp_mid_s01_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.30` | `-31.00` | `-30.00` | Kuzey merkez omurga rampası basamak 1/10 (Y=0.30m) |
| 79 | `ramp_mid_s01_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.30` | `30.00` | `31.00` | Güney merkez omurga rampası basamak 1/10 (Y=0.30m) |
| 80 | `ramp_mid_s02_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.60` | `-30.00` | `-29.00` | Kuzey merkez omurga rampası basamak 2/10 (Y=0.60m) |
| 81 | `ramp_mid_s02_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.60` | `29.00` | `30.00` | Güney merkez omurga rampası basamak 2/10 (Y=0.60m) |
| 82 | `ramp_mid_s03_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.90` | `-29.00` | `-28.00` | Kuzey merkez omurga rampası basamak 3/10 (Y=0.90m) |
| 83 | `ramp_mid_s03_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `0.90` | `28.00` | `29.00` | Güney merkez omurga rampası basamak 3/10 (Y=0.90m) |
| 84 | `ramp_mid_s04_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.20` | `-28.00` | `-27.00` | Kuzey merkez omurga rampası basamak 4/10 (Y=1.20m) |
| 85 | `ramp_mid_s04_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.20` | `27.00` | `28.00` | Güney merkez omurga rampası basamak 4/10 (Y=1.20m) |
| 86 | `ramp_mid_s05_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.50` | `-27.00` | `-26.00` | Kuzey merkez omurga rampası basamak 5/10 (Y=1.50m) |
| 87 | `ramp_mid_s05_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.50` | `26.00` | `27.00` | Güney merkez omurga rampası basamak 5/10 (Y=1.50m) |
| 88 | `ramp_mid_s06_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.80` | `-26.00` | `-25.00` | Kuzey merkez omurga rampası basamak 6/10 (Y=1.80m) |
| 89 | `ramp_mid_s06_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `1.80` | `25.00` | `26.00` | Güney merkez omurga rampası basamak 6/10 (Y=1.80m) |
| 90 | `ramp_mid_s07_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.10` | `-25.00` | `-24.00` | Kuzey merkez omurga rampası basamak 7/10 (Y=2.10m) |
| 91 | `ramp_mid_s07_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.10` | `24.00` | `25.00` | Güney merkez omurga rampası basamak 7/10 (Y=2.10m) |
| 92 | `ramp_mid_s08_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.40` | `-24.00` | `-23.00` | Kuzey merkez omurga rampası basamak 8/10 (Y=2.40m) |
| 93 | `ramp_mid_s08_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.40` | `23.00` | `24.00` | Güney merkez omurga rampası basamak 8/10 (Y=2.40m) |
| 94 | `ramp_mid_s09_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.70` | `-23.00` | `-22.00` | Kuzey merkez omurga rampası basamak 9/10 (Y=2.70m) |
| 95 | `ramp_mid_s09_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `2.70` | `22.00` | `23.00` | Güney merkez omurga rampası basamak 9/10 (Y=2.70m) |
| 96 | `ramp_mid_s10_n` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `3.00` | `-22.00` | `-21.00` | Kuzey merkez omurga rampası basamak 10/10 (Y=3.00m) |
| 97 | `ramp_mid_s10_s` | `catwalk` | `ramp` | `port_ramp_tread` | `-1.80` | `1.80` | `0.00` | `3.00` | `21.00` | `22.00` | Güney merkez omurga rampası basamak 10/10 (Y=3.00m) |
| 98 | `ramp_hangar_s01_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.30` | `-22.00` | `-21.00` | Kuzey hangar asma kat merdiven-rampası basamak 1/10 (Y=0.30m) |
| 99 | `ramp_hangar_s01_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.30` | `21.00` | `22.00` | Güney hangar asma kat merdiven-rampası basamak 1/10 (Y=0.30m) |
| 100 | `ramp_hangar_s02_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.60` | `-21.00` | `-20.00` | Kuzey hangar asma kat merdiven-rampası basamak 2/10 (Y=0.60m) |
| 101 | `ramp_hangar_s02_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.60` | `20.00` | `21.00` | Güney hangar asma kat merdiven-rampası basamak 2/10 (Y=0.60m) |
| 102 | `ramp_hangar_s03_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.90` | `-20.00` | `-19.00` | Kuzey hangar asma kat merdiven-rampası basamak 3/10 (Y=0.90m) |
| 103 | `ramp_hangar_s03_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `0.90` | `19.00` | `20.00` | Güney hangar asma kat merdiven-rampası basamak 3/10 (Y=0.90m) |
| 104 | `ramp_hangar_s04_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.20` | `-19.00` | `-18.00` | Kuzey hangar asma kat merdiven-rampası basamak 4/10 (Y=1.20m) |
| 105 | `ramp_hangar_s04_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.20` | `18.00` | `19.00` | Güney hangar asma kat merdiven-rampası basamak 4/10 (Y=1.20m) |
| 106 | `ramp_hangar_s05_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.50` | `-18.00` | `-17.00` | Kuzey hangar asma kat merdiven-rampası basamak 5/10 (Y=1.50m) |
| 107 | `ramp_hangar_s05_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.50` | `17.00` | `18.00` | Güney hangar asma kat merdiven-rampası basamak 5/10 (Y=1.50m) |
| 108 | `ramp_hangar_s06_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.80` | `-17.00` | `-16.00` | Kuzey hangar asma kat merdiven-rampası basamak 6/10 (Y=1.80m) |
| 109 | `ramp_hangar_s06_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `1.80` | `16.00` | `17.00` | Güney hangar asma kat merdiven-rampası basamak 6/10 (Y=1.80m) |
| 110 | `ramp_hangar_s07_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.10` | `-16.00` | `-15.00` | Kuzey hangar asma kat merdiven-rampası basamak 7/10 (Y=2.10m) |
| 111 | `ramp_hangar_s07_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.10` | `15.00` | `16.00` | Güney hangar asma kat merdiven-rampası basamak 7/10 (Y=2.10m) |
| 112 | `ramp_hangar_s08_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.40` | `-15.00` | `-14.00` | Kuzey hangar asma kat merdiven-rampası basamak 8/10 (Y=2.40m) |
| 113 | `ramp_hangar_s08_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.40` | `14.00` | `15.00` | Güney hangar asma kat merdiven-rampası basamak 8/10 (Y=2.40m) |
| 114 | `ramp_hangar_s09_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.70` | `-14.00` | `-13.00` | Kuzey hangar asma kat merdiven-rampası basamak 9/10 (Y=2.70m) |
| 115 | `ramp_hangar_s09_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `2.70` | `13.00` | `14.00` | Güney hangar asma kat merdiven-rampası basamak 9/10 (Y=2.70m) |
| 116 | `ramp_hangar_s10_n` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `3.00` | `-13.00` | `-12.00` | Kuzey hangar asma kat merdiven-rampası basamak 10/10 (Y=3.00m) |
| 117 | `ramp_hangar_s10_s` | `hangar` | `ramp` | `port_ramp_tread` | `-32.00` | `-29.00` | `0.00` | `3.00` | `12.00` | `13.00` | Güney hangar asma kat merdiven-rampası basamak 10/10 (Y=3.00m) |
| 118 | `ramp_east_s01_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.30` | `-20.50` | `-19.50` | Kuzey doğu atölye teras rampası basamak 1/10 (Y=0.30m) |
| 119 | `ramp_east_s01_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.30` | `19.50` | `20.50` | Güney doğu atölye teras rampası basamak 1/10 (Y=0.30m) |
| 120 | `ramp_east_s02_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.60` | `-19.50` | `-18.50` | Kuzey doğu atölye teras rampası basamak 2/10 (Y=0.60m) |
| 121 | `ramp_east_s02_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.60` | `18.50` | `19.50` | Güney doğu atölye teras rampası basamak 2/10 (Y=0.60m) |
| 122 | `ramp_east_s03_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.90` | `-18.50` | `-17.50` | Kuzey doğu atölye teras rampası basamak 3/10 (Y=0.90m) |
| 123 | `ramp_east_s03_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `0.90` | `17.50` | `18.50` | Güney doğu atölye teras rampası basamak 3/10 (Y=0.90m) |
| 124 | `ramp_east_s04_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.20` | `-17.50` | `-16.50` | Kuzey doğu atölye teras rampası basamak 4/10 (Y=1.20m) |
| 125 | `ramp_east_s04_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.20` | `16.50` | `17.50` | Güney doğu atölye teras rampası basamak 4/10 (Y=1.20m) |
| 126 | `ramp_east_s05_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.50` | `-16.50` | `-15.50` | Kuzey doğu atölye teras rampası basamak 5/10 (Y=1.50m) |
| 127 | `ramp_east_s05_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.50` | `15.50` | `16.50` | Güney doğu atölye teras rampası basamak 5/10 (Y=1.50m) |
| 128 | `ramp_east_s06_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.80` | `-15.50` | `-14.50` | Kuzey doğu atölye teras rampası basamak 6/10 (Y=1.80m) |
| 129 | `ramp_east_s06_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `1.80` | `14.50` | `15.50` | Güney doğu atölye teras rampası basamak 6/10 (Y=1.80m) |
| 130 | `ramp_east_s07_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.10` | `-14.50` | `-13.50` | Kuzey doğu atölye teras rampası basamak 7/10 (Y=2.10m) |
| 131 | `ramp_east_s07_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.10` | `13.50` | `14.50` | Güney doğu atölye teras rampası basamak 7/10 (Y=2.10m) |
| 132 | `ramp_east_s08_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.40` | `-13.50` | `-12.50` | Kuzey doğu atölye teras rampası basamak 8/10 (Y=2.40m) |
| 133 | `ramp_east_s08_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.40` | `12.50` | `13.50` | Güney doğu atölye teras rampası basamak 8/10 (Y=2.40m) |
| 134 | `ramp_east_s09_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.70` | `-12.50` | `-11.50` | Kuzey doğu atölye teras rampası basamak 9/10 (Y=2.70m) |
| 135 | `ramp_east_s09_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `2.70` | `11.50` | `12.50` | Güney doğu atölye teras rampası basamak 9/10 (Y=2.70m) |
| 136 | `ramp_east_s10_n` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `3.00` | `-11.50` | `-10.50` | Kuzey doğu atölye teras rampası basamak 10/10 (Y=3.00m) |
| 137 | `ramp_east_s10_s` | `quay` | `ramp` | `port_ramp_tread` | `33.00` | `36.00` | `0.00` | `3.00` | `10.50` | `11.50` | Güney doğu atölye teras rampası basamak 10/10 (Y=3.00m) |
| 138 | `catwalk_col_mid_n` | `catwalk` | `pillar` | `port_hangar_metal` | `-0.40` | `0.40` | `0.00` | `3.00` | `-16.00` | `-15.20` | Kuzey merkez köprü çelik taşıyıcı ayağı |
| 139 | `catwalk_col_mid_s` | `catwalk` | `pillar` | `port_hangar_metal` | `-0.40` | `0.40` | `0.00` | `3.00` | `15.20` | `16.00` | Güney merkez köprü çelik taşıyıcı ayağı |
| 140 | `catwalk_col_w` | `catwalk` | `pillar` | `port_hangar_metal` | `-18.40` | `-17.60` | `0.00` | `3.00` | `-0.40` | `0.40` | Batı gökyüzü köprüsü orta çelik ayağı |
| 141 | `catwalk_col_e` | `catwalk` | `pillar` | `port_hangar_metal` | `19.60` | `20.40` | `0.00` | `3.00` | `-0.40` | `0.40` | Doğu gökyüzü köprüsü orta çelik ayağı |
| 142 | `rail_spine_w_n` | `catwalk` | `cover_med` | `port_railing_steel` | `-1.80` | `-1.55` | `3.30` | `4.18` | `-20.60` | `-12.20` | Kuzey omurga köprü batı taktik korkuluğu |
| 143 | `rail_spine_w_s` | `catwalk` | `cover_med` | `port_railing_steel` | `-1.80` | `-1.55` | `3.30` | `4.18` | `12.20` | `20.60` | Güney omurga köprü batı taktik korkuluğu |
| 144 | `rail_spine_e_n` | `catwalk` | `cover_med` | `port_railing_steel` | `1.55` | `1.80` | `3.30` | `4.18` | `-20.60` | `-12.20` | Kuzey omurga köprü doğu taktik korkuluğu |
| 145 | `rail_spine_e_s` | `catwalk` | `cover_med` | `port_railing_steel` | `1.55` | `1.80` | `3.30` | `4.18` | `12.20` | `20.60` | Güney omurga köprü doğu taktik korkuluğu |
| 146 | `rail_bw_n` | `catwalk` | `cover_med` | `port_railing_steel` | `-25.80` | `-10.20` | `3.30` | `4.18` | `-1.80` | `-1.55` | Batı gökyüzü köprüsü kuzey taktik korkuluğu (uç boşluklu) |
| 147 | `rail_bw_s` | `catwalk` | `cover_med` | `port_railing_steel` | `-25.80` | `-10.20` | `3.30` | `4.18` | `1.55` | `1.80` | Batı gökyüzü köprüsü kuzey taktik korkuluğu (uç boşluklu) |
| 148 | `rail_be_n` | `catwalk` | `cover_med` | `port_railing_steel` | `10.20` | `29.80` | `3.30` | `4.18` | `-1.80` | `-1.55` | Doğu gökyüzü köprüsü kuzey taktik korkuluğu (uç boşluklu) |
| 149 | `rail_be_s` | `catwalk` | `cover_med` | `port_railing_steel` | `10.20` | `29.80` | `3.30` | `4.18` | `1.55` | `1.80` | Doğu gökyüzü köprüsü kuzey taktik korkuluğu (uç boşluklu) |
| 150 | `rail_mezz_n` | `hangar` | `cover_med` | `port_railing_steel` | `-32.00` | `-31.75` | `3.30` | `4.18` | `-11.60` | `-2.00` | Hangar asma kat kuzey korkuluğu |
| 151 | `rail_mezz_s` | `hangar` | `cover_med` | `port_railing_steel` | `-32.00` | `-31.75` | `3.30` | `4.18` | `2.00` | `11.60` | Hangar asma kat kuzey korkuluğu |
| 152 | `rail_ws_w_n` | `quay` | `cover_med` | `port_railing_steel` | `32.00` | `32.30` | `3.30` | `4.18` | `-10.50` | `-2.20` | Atölye terası batı-kuzey korkuluğu |
| 153 | `rail_ws_w_s` | `quay` | `cover_med` | `port_railing_steel` | `32.00` | `32.30` | `3.30` | `4.18` | `2.20` | `10.50` | Atölye terası batı-kuzey korkuluğu |
| 154 | `rail_ws_e_n` | `quay` | `cover_med` | `port_railing_steel` | `43.70` | `44.00` | `3.30` | `4.18` | `-10.50` | `-2.00` | Atölye terası deniz cephesi kuzey korkuluğu |
| 155 | `rail_ws_e_s` | `quay` | `cover_med` | `port_railing_steel` | `43.70` | `44.00` | `3.30` | `4.18` | `2.00` | `10.50` | Atölye terası deniz cephesi kuzey korkuluğu |
| 156 | `hangar_wall_w` | `hangar` | `wall` | `port_hangar_metal` | `-48.00` | `-47.40` | `0.00` | `7.20` | `-25.00` | `25.00` | Kargo Hangarı batı ana oluklu çelik duvarı |
| 157 | `hangar_roof` | `hangar` | `ceiling` | `port_roof_tar` | `-48.00` | `-27.50` | `7.20` | `7.60` | `-25.00` | `25.00` | Kargo Hangarı ana çatısı (Y=7.20m) |
| 158 | `hangar_ns_hdr_n` | `hangar` | `wall` | `port_hangar_metal` | `-47.40` | `-28.00` | `4.20` | `7.20` | `-25.00` | `-24.40` | Hangar kuzey cephe üst duvarı |
| 159 | `hangar_ns_hdr_s` | `hangar` | `wall` | `port_hangar_metal` | `-47.40` | `-28.00` | `4.20` | `7.20` | `24.40` | `25.00` | Hangar kuzey cephe üst duvarı |
| 160 | `hangar_ns_p1_n` | `hangar` | `wall` | `port_hangar_metal` | `-47.40` | `-42.20` | `0.00` | `4.20` | `-25.00` | `-24.40` | Hangar kuzey cephe batı kapı yanı duvarı |
| 161 | `hangar_ns_p1_s` | `hangar` | `wall` | `port_hangar_metal` | `-47.40` | `-42.20` | `0.00` | `4.20` | `24.40` | `25.00` | Hangar kuzey cephe batı kapı yanı duvarı |
| 162 | `hangar_ns_p2_n` | `hangar` | `wall` | `port_hangar_metal` | `-35.80` | `-32.00` | `0.00` | `4.20` | `-25.00` | `-24.40` | Hangar kuzey cephe orta taşıyıcı duvarı |
| 163 | `hangar_ns_p2_s` | `hangar` | `wall` | `port_hangar_metal` | `-35.80` | `-32.00` | `0.00` | `4.20` | `24.40` | `25.00` | Hangar kuzey cephe orta taşıyıcı duvarı |
| 164 | `hangar_e_top` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `5.60` | `7.20` | `-25.00` | `25.00` | Hangar doğu duvarı üst bandı |
| 165 | `hangar_e_mid_n` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `3.00` | `5.60` | `-25.00` | `-1.80` | Hangar doğu duvarı orta kat kuzey paneli |
| 166 | `hangar_e_mid_s` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `3.00` | `5.60` | `1.80` | `25.00` | Hangar doğu duvarı orta kat kuzey paneli |
| 167 | `hangar_e_1f_hdr` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `2.30` | `3.00` | `-25.00` | `25.00` | Hangar doğu duvarı zemin kapı/pencere lentosu |
| 168 | `hangar_e_p1_n` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `-25.00` | `-18.50` | Hangar doğu duvarı kuzey köşe duvarı |
| 169 | `hangar_e_p1_s` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `18.50` | `25.00` | Hangar doğu duvarı kuzey köşe duvarı |
| 170 | `hangar_e_p2_n` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `-14.50` | `-10.50` | Hangar doğu duvarı kuzey pencere yanı kolonu |
| 171 | `hangar_e_p2_s` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `10.50` | `14.50` | Hangar doğu duvarı kuzey pencere yanı kolonu |
| 172 | `hangar_e_ws_n` | `hangar` | `wall` | `port_concrete_wall` | `-28.00` | `-27.50` | `0.00` | `0.90` | `-10.50` | `-6.00` | Hangar doğu duvarı kuzey nişan penceresi eşiği |
| 173 | `hangar_e_ws_s` | `hangar` | `wall` | `port_concrete_wall` | `-28.00` | `-27.50` | `0.00` | `0.90` | `6.00` | `10.50` | Hangar doğu duvarı kuzey nişan penceresi eşiği |
| 174 | `hangar_e_p3_n` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `-6.00` | `-2.00` | Hangar doğu duvarı merkez kapı kuzey kolonu |
| 175 | `hangar_e_p3_s` | `hangar` | `wall` | `port_hangar_metal` | `-28.00` | `-27.50` | `0.00` | `2.30` | `2.00` | `6.00` | Hangar doğu duvarı merkez kapı kuzey kolonu |
| 176 | `hangar_forklift_base_n` | `hangar` | `cover_med` | `port_forklift_body` | `-44.20` | `-41.60` | `0.00` | `1.10` | `-16.20` | `-14.20` | Hangar içi kuzey forklift gövdesi |
| 177 | `hangar_forklift_base_s` | `hangar` | `cover_med` | `port_forklift_body` | `-44.20` | `-41.60` | `0.00` | `1.10` | `14.20` | `16.20` | Hangar içi kuzey forklift gövdesi |
| 178 | `hangar_forklift_cab_n` | `hangar` | `pillar` | `port_forklift_body` | `-43.80` | `-42.20` | `1.10` | `2.25` | `-15.80` | `-14.60` | Hangar içi kuzey forklift güvenlik kafesi |
| 179 | `hangar_forklift_cab_s` | `hangar` | `pillar` | `port_forklift_body` | `-43.80` | `-42.20` | `1.10` | `2.25` | `14.60` | `15.80` | Hangar içi kuzey forklift güvenlik kafesi |
| 180 | `hangar_cont_n` | `hangar` | `wall` | `port_container_olive` | `-41.40` | `-38.60` | `0.00` | `2.60` | `-10.20` | `-4.00` | Hangar içi kuzey yeşil nakliye konteyneri |
| 181 | `hangar_cont_s` | `hangar` | `wall` | `port_container_olive` | `-41.40` | `-38.60` | `0.00` | `2.60` | `4.00` | `10.20` | Hangar içi kuzey yeşil nakliye konteyneri |
| 182 | `hangar_mid_pallet` | `hangar` | `cover_med` | `port_crate_wood` | `-42.40` | `-38.80` | `0.00` | `0.88` | `-1.40` | `1.40` | Hangar merkez zıplanabilir palet kargo yığını |
| 183 | `ws_w_hdr` | `quay` | `wall` | `port_office_plaster` | `32.00` | `32.50` | `2.30` | `3.00` | `-10.50` | `10.50` | Atölye batı duvarı üst lentosu |
| 184 | `ws_e_hdr` | `quay` | `wall` | `port_office_plaster` | `43.50` | `44.00` | `2.30` | `3.00` | `-10.50` | `10.50` | Atölye doğu (deniz) duvarı üst lentosu |
| 185 | `ws_ns_hdr_n` | `quay` | `wall` | `port_office_plaster` | `32.50` | `43.50` | `2.30` | `3.00` | `-10.50` | `-10.00` | Atölye kuzey duvarı üst lentosu |
| 186 | `ws_ns_hdr_s` | `quay` | `wall` | `port_office_plaster` | `32.50` | `43.50` | `2.30` | `3.00` | `10.00` | `10.50` | Atölye kuzey duvarı üst lentosu |
| 187 | `ws_w_cp_n` | `quay` | `pillar` | `port_concrete_wall` | `32.00` | `32.50` | `0.00` | `2.30` | `-10.50` | `-8.20` | Atölye kuzey-batı köşe duvarı |
| 188 | `ws_w_cp_s` | `quay` | `pillar` | `port_concrete_wall` | `32.00` | `32.50` | `0.00` | `2.30` | `8.20` | `10.50` | Atölye kuzey-batı köşe duvarı |
| 189 | `ws_w_ws_n` | `quay` | `wall` | `port_concrete_wall` | `32.00` | `32.50` | `0.00` | `0.90` | `-8.20` | `-1.80` | Atölye kuzey-batı 6.4m panoramik pencere eşiği |
| 190 | `ws_w_ws_s` | `quay` | `wall` | `port_concrete_wall` | `32.00` | `32.50` | `0.00` | `0.90` | `1.80` | `8.20` | Atölye kuzey-batı 6.4m panoramik pencere eşiği |
| 191 | `ws_e_cp_n` | `quay` | `pillar` | `port_concrete_wall` | `43.50` | `44.00` | `0.00` | `2.30` | `-10.50` | `-8.20` | Atölye kuzey-doğu köşe duvarı |
| 192 | `ws_e_cp_s` | `quay` | `pillar` | `port_concrete_wall` | `43.50` | `44.00` | `0.00` | `2.30` | `8.20` | `10.50` | Atölye kuzey-doğu köşe duvarı |
| 193 | `ws_e_ws_n` | `quay` | `wall` | `port_concrete_wall` | `43.50` | `44.00` | `0.00` | `0.90` | `-8.20` | `-1.80` | Atölye kuzey-doğu 6.4m panoramik pencere eşiği |
| 194 | `ws_e_ws_s` | `quay` | `wall` | `port_concrete_wall` | `43.50` | `44.00` | `0.00` | `0.90` | `1.80` | `8.20` | Atölye kuzey-doğu 6.4m panoramik pencere eşiği |
| 195 | `ws_ns_wl_n` | `quay` | `wall` | `port_concrete_wall` | `32.50` | `40.30` | `0.00` | `2.30` | `-10.50` | `-10.00` | Atölye kuzey duvarı ana paneli (3.2m doğu kapı bırakır) |
| 196 | `ws_ns_wl_s` | `quay` | `wall` | `port_concrete_wall` | `32.50` | `40.30` | `0.00` | `2.30` | `10.00` | `10.50` | Atölye kuzey duvarı ana paneli (3.2m doğu kapı bırakır) |
| 197 | `ws_workbench` | `quay` | `cover_med` | `port_crate_wood` | `36.40` | `39.60` | `0.00` | `0.88` | `-1.40` | `1.40` | Atölye içi merkez bakım tezgahı |
| 198 | `ws_barrels_n` | `quay` | `cover_med` | `port_barrel_cluster` | `33.40` | `35.00` | `0.00` | `1.15` | `-7.20` | `-5.60` | Atölye içi kuzey yağ varili kümesi |
| 199 | `ws_barrels_s` | `quay` | `cover_med` | `port_barrel_cluster` | `33.40` | `35.00` | `0.00` | `1.15` | `5.60` | `7.20` | Atölye içi kuzey yağ varili kümesi |
| 200 | `guard_w_roof_n` | `west_yard` | `ceiling` | `port_roof_tar` | `-25.40` | `-19.80` | `3.00` | `3.30` | `-37.20` | `-31.60` | Kuzey batı gümrük güvenlik kulübesi çatısı |
| 201 | `guard_w_roof_s` | `west_yard` | `ceiling` | `port_roof_tar` | `-25.40` | `-19.80` | `3.00` | `3.30` | `31.60` | `37.20` | Güney batı gümrük güvenlik kulübesi çatısı |
| 202 | `guard_w_back_n` | `west_yard` | `wall` | `port_concrete_wall` | `-25.40` | `-19.80` | `0.00` | `3.00` | `-37.20` | `-36.80` | Kuzey batı gümrük kulübe arka duvarı |
| 203 | `guard_w_back_s` | `west_yard` | `wall` | `port_concrete_wall` | `-25.40` | `-19.80` | `0.00` | `3.00` | `36.80` | `37.20` | Güney batı gümrük kulübe arka duvarı |
| 204 | `guard_w_fsill_n` | `west_yard` | `wall` | `port_concrete_wall` | `-25.00` | `-20.20` | `0.00` | `0.90` | `-32.00` | `-31.60` | Kuzey batı gümrük kulübe ön pencere eşiği |
| 205 | `guard_w_fsill_s` | `west_yard` | `wall` | `port_concrete_wall` | `-25.00` | `-20.20` | `0.00` | `0.90` | `31.60` | `32.00` | Güney batı gümrük kulübe ön pencere eşiği |
| 206 | `guard_w_flint_n` | `west_yard` | `wall` | `port_office_plaster` | `-25.00` | `-20.20` | `2.30` | `3.00` | `-32.00` | `-31.60` | Kuzey batı gümrük kulübe ön pencere lentosu |
| 207 | `guard_w_flint_s` | `west_yard` | `wall` | `port_office_plaster` | `-25.00` | `-20.20` | `2.30` | `3.00` | `31.60` | `32.00` | Güney batı gümrük kulübe ön pencere lentosu |
| 208 | `guard_w_side_n` | `west_yard` | `wall` | `port_concrete_wall` | `-25.40` | `-25.00` | `0.00` | `3.00` | `-36.80` | `-31.60` | Kuzey batı gümrük kulübe batı yan duvarı |
| 209 | `guard_w_side_s` | `west_yard` | `wall` | `port_concrete_wall` | `-25.40` | `-25.00` | `0.00` | `3.00` | `31.60` | `36.80` | Güney batı gümrük kulübe batı yan duvarı |
| 210 | `guard_w_dlint_n` | `west_yard` | `wall` | `port_office_plaster` | `-20.20` | `-19.80` | `2.30` | `3.00` | `-36.80` | `-34.40` | Kuzey batı gümrük kulübe kapı üst lentosu |
| 211 | `guard_w_dlint_s` | `west_yard` | `wall` | `port_office_plaster` | `-20.20` | `-19.80` | `2.30` | `3.00` | `34.40` | `36.80` | Güney batı gümrük kulübe kapı üst lentosu |
| 212 | `guard_w_dwall_n` | `west_yard` | `wall` | `port_concrete_wall` | `-20.20` | `-19.80` | `0.00` | `3.00` | `-34.40` | `-31.60` | Kuzey batı gümrük kulübe kapı yanı duvarı |
| 213 | `guard_w_dwall_s` | `west_yard` | `wall` | `port_concrete_wall` | `-20.20` | `-19.80` | `0.00` | `3.00` | `31.60` | `34.40` | Güney batı gümrük kulübe kapı yanı duvarı |
| 214 | `guard_e_roof_n` | `quay` | `ceiling` | `port_roof_tar` | `31.40` | `37.00` | `3.00` | `3.30` | `-37.20` | `-31.60` | Kuzey doğu rıhtım gümrük güvenlik kulübesi çatısı |
| 215 | `guard_e_roof_s` | `quay` | `ceiling` | `port_roof_tar` | `31.40` | `37.00` | `3.00` | `3.30` | `31.60` | `37.20` | Güney doğu rıhtım gümrük güvenlik kulübesi çatısı |
| 216 | `guard_e_back_n` | `quay` | `wall` | `port_concrete_wall` | `31.40` | `37.00` | `0.00` | `3.00` | `-37.20` | `-36.80` | Kuzey doğu rıhtım gümrük kulübe arka duvarı |
| 217 | `guard_e_back_s` | `quay` | `wall` | `port_concrete_wall` | `31.40` | `37.00` | `0.00` | `3.00` | `36.80` | `37.20` | Güney doğu rıhtım gümrük kulübe arka duvarı |
| 218 | `guard_e_fsill_n` | `quay` | `wall` | `port_concrete_wall` | `31.80` | `36.60` | `0.00` | `0.90` | `-32.00` | `-31.60` | Kuzey doğu rıhtım gümrük kulübe ön pencere eşiği |
| 219 | `guard_e_fsill_s` | `quay` | `wall` | `port_concrete_wall` | `31.80` | `36.60` | `0.00` | `0.90` | `31.60` | `32.00` | Güney doğu rıhtım gümrük kulübe ön pencere eşiği |
| 220 | `guard_e_flint_n` | `quay` | `wall` | `port_office_plaster` | `31.80` | `36.60` | `2.30` | `3.00` | `-32.00` | `-31.60` | Kuzey doğu rıhtım gümrük kulübe ön pencere lentosu |
| 221 | `guard_e_flint_s` | `quay` | `wall` | `port_office_plaster` | `31.80` | `36.60` | `2.30` | `3.00` | `31.60` | `32.00` | Güney doğu rıhtım gümrük kulübe ön pencere lentosu |
| 222 | `guard_e_side_n` | `quay` | `wall` | `port_concrete_wall` | `36.60` | `37.00` | `0.00` | `3.00` | `-36.80` | `-31.60` | Kuzey doğu rıhtım gümrük kulübe doğu yan duvarı |
| 223 | `guard_e_side_s` | `quay` | `wall` | `port_concrete_wall` | `36.60` | `37.00` | `0.00` | `3.00` | `31.60` | `36.80` | Güney doğu rıhtım gümrük kulübe doğu yan duvarı |
| 224 | `guard_e_dlint_n` | `quay` | `wall` | `port_office_plaster` | `31.40` | `31.80` | `2.30` | `3.00` | `-36.80` | `-34.40` | Kuzey doğu rıhtım gümrük kulübe kapı üst lentosu |
| 225 | `guard_e_dlint_s` | `quay` | `wall` | `port_office_plaster` | `31.40` | `31.80` | `2.30` | `3.00` | `34.40` | `36.80` | Güney doğu rıhtım gümrük kulübe kapı üst lentosu |
| 226 | `guard_e_dwall_n` | `quay` | `wall` | `port_concrete_wall` | `31.40` | `31.80` | `0.00` | `3.00` | `-34.40` | `-31.60` | Kuzey doğu rıhtım gümrük kulübe kapı yanı duvarı |
| 227 | `guard_e_dwall_s` | `quay` | `wall` | `port_concrete_wall` | `31.40` | `31.80` | `0.00` | `3.00` | `31.60` | `34.40` | Güney doğu rıhtım gümrük kulübe kapı yanı duvarı |
| 228 | `wt_west_wl_n` | `west_yard` | `wall` | `port_container_rust` | `-20.60` | `-20.30` | `0.00` | `2.60` | `-13.60` | `-6.00` | Kuzey batı-orta paslı açık konteyner sol duvarı |
| 229 | `wt_west_wl_s` | `west_yard` | `wall` | `port_container_rust` | `-20.60` | `-20.30` | `0.00` | `2.60` | `6.00` | `13.60` | Güney batı-orta paslı açık konteyner sol duvarı |
| 230 | `wt_west_wr_n` | `west_yard` | `wall` | `port_container_rust` | `-17.70` | `-17.40` | `0.00` | `2.60` | `-13.60` | `-6.00` | Kuzey batı-orta paslı açık konteyner sağ duvarı |
| 231 | `wt_west_wr_s` | `west_yard` | `wall` | `port_container_rust` | `-17.70` | `-17.40` | `0.00` | `2.60` | `6.00` | `13.60` | Güney batı-orta paslı açık konteyner sağ duvarı |
| 232 | `wt_west_rf_n` | `west_yard` | `ceiling` | `port_container_rust` | `-20.60` | `-17.40` | `2.60` | `2.90` | `-13.60` | `-6.00` | Kuzey batı-orta paslı açık konteyner tavanı |
| 233 | `wt_west_rf_s` | `west_yard` | `ceiling` | `port_container_rust` | `-20.60` | `-17.40` | `2.60` | `2.90` | `6.00` | `13.60` | Güney batı-orta paslı açık konteyner tavanı |
| 234 | `wt_east_wl_n` | `east_yard` | `wall` | `port_container_blue` | `17.40` | `17.70` | `0.00` | `2.60` | `-13.60` | `-6.00` | Kuzey doğu-orta okyanus mavisi açık konteyner sol duvarı |
| 235 | `wt_east_wl_s` | `east_yard` | `wall` | `port_container_blue` | `17.40` | `17.70` | `0.00` | `2.60` | `6.00` | `13.60` | Güney doğu-orta okyanus mavisi açık konteyner sol duvarı |
| 236 | `wt_east_wr_n` | `east_yard` | `wall` | `port_container_blue` | `20.30` | `20.60` | `0.00` | `2.60` | `-13.60` | `-6.00` | Kuzey doğu-orta okyanus mavisi açık konteyner sağ duvarı |
| 237 | `wt_east_wr_s` | `east_yard` | `wall` | `port_container_blue` | `20.30` | `20.60` | `0.00` | `2.60` | `6.00` | `13.60` | Güney doğu-orta okyanus mavisi açık konteyner sağ duvarı |
| 238 | `wt_east_rf_n` | `east_yard` | `ceiling` | `port_container_blue` | `17.40` | `20.60` | `2.60` | `2.90` | `-13.60` | `-6.00` | Kuzey doğu-orta okyanus mavisi açık konteyner tavanı |
| 239 | `wt_east_rf_s` | `east_yard` | `ceiling` | `port_container_blue` | `17.40` | `20.60` | `2.60` | `2.90` | `6.00` | `13.60` | Güney doğu-orta okyanus mavisi açık konteyner tavanı |
| 240 | `cont_wm_a_bot_n` | `west_yard` | `wall` | `port_container_olive` | `-14.20` | `-11.60` | `0.00` | `2.60` | `-14.20` | `-6.80` | Kuzey batı-orta çift katlı alt yeşil konteyner |
| 241 | `cont_wm_a_bot_s` | `west_yard` | `wall` | `port_container_olive` | `-14.20` | `-11.60` | `0.00` | `2.60` | `6.80` | `14.20` | Güney batı-orta çift katlı alt yeşil konteyner |
| 242 | `cont_wm_a_top_n` | `west_yard` | `wall` | `port_container_mustard` | `-14.20` | `-11.60` | `2.60` | `5.20` | `-14.20` | `-6.80` | Kuzey batı-orta çift katlı üst hardal konteyner |
| 243 | `cont_wm_a_top_s` | `west_yard` | `wall` | `port_container_mustard` | `-14.20` | `-11.60` | `2.60` | `5.20` | `6.80` | `14.20` | Güney batı-orta çift katlı üst hardal konteyner |
| 244 | `cont_wm_b_n` | `west_yard` | `wall` | `port_container_blue` | `-25.20` | `-22.60` | `0.00` | `2.60` | `-13.00` | `-6.20` | Kuzey batı-orta mavi tek katlı konteyner |
| 245 | `cont_wm_b_s` | `west_yard` | `wall` | `port_container_blue` | `-25.20` | `-22.60` | `0.00` | `2.60` | `6.20` | `13.00` | Güney batı-orta mavi tek katlı konteyner |
| 246 | `cont_wm_c_n` | `west_yard` | `wall` | `port_container_mustard` | `-16.80` | `-10.40` | `0.00` | `2.60` | `-26.80` | `-24.20` | Kuzey batı-orta yatay hardal konteyner |
| 247 | `cont_wm_c_s` | `west_yard` | `wall` | `port_container_mustard` | `-16.80` | `-10.40` | `0.00` | `2.60` | `24.20` | `26.80` | Güney batı-orta yatay hardal konteyner |
| 248 | `cont_wm_d_n` | `west_yard` | `wall` | `port_container_rust` | `-16.00` | `-13.40` | `0.00` | `2.60` | `-37.20` | `-30.20` | Kuzey batı-orta paslı kuzey koridor konteyneri |
| 249 | `cont_wm_d_s` | `west_yard` | `wall` | `port_container_rust` | `-16.00` | `-13.40` | `0.00` | `2.60` | `30.20` | `37.20` | Güney batı-orta paslı kuzey koridor konteyneri |
| 250 | `cont_em_a_bot_n` | `east_yard` | `wall` | `port_container_mustard` | `11.60` | `14.20` | `0.00` | `2.60` | `-14.20` | `-6.80` | Kuzey doğu-orta çift katlı alt hardal konteyner |
| 251 | `cont_em_a_bot_s` | `east_yard` | `wall` | `port_container_mustard` | `11.60` | `14.20` | `0.00` | `2.60` | `6.80` | `14.20` | Güney doğu-orta çift katlı alt hardal konteyner |
| 252 | `cont_em_a_top_n` | `east_yard` | `wall` | `port_container_olive` | `11.60` | `14.20` | `2.60` | `5.20` | `-14.20` | `-6.80` | Kuzey doğu-orta çift katlı üst yeşil konteyner |
| 253 | `cont_em_a_top_s` | `east_yard` | `wall` | `port_container_olive` | `11.60` | `14.20` | `2.60` | `5.20` | `6.80` | `14.20` | Güney doğu-orta çift katlı üst yeşil konteyner |
| 254 | `cont_em_b_bot_n` | `east_yard` | `wall` | `port_container_rust` | `24.40` | `27.00` | `0.00` | `2.60` | `-13.20` | `-5.80` | Kuzey doğu çift katlı alt paslı konteyner |
| 255 | `cont_em_b_bot_s` | `east_yard` | `wall` | `port_container_rust` | `24.40` | `27.00` | `0.00` | `2.60` | `5.80` | `13.20` | Güney doğu çift katlı alt paslı konteyner |
| 256 | `cont_em_b_top_n` | `east_yard` | `wall` | `port_container_blue` | `24.40` | `27.00` | `2.60` | `5.20` | `-13.20` | `-5.80` | Kuzey doğu çift katlı üst mavi konteyner |
| 257 | `cont_em_b_top_s` | `east_yard` | `wall` | `port_container_blue` | `24.40` | `27.00` | `2.60` | `5.20` | `5.80` | `13.20` | Güney doğu çift katlı üst mavi konteyner |
| 258 | `cont_em_c_n` | `east_yard` | `wall` | `port_container_olive` | `10.40` | `16.80` | `0.00` | `2.60` | `-26.80` | `-24.20` | Kuzey doğu-orta yatay yeşil konteyner |
| 259 | `cont_em_c_s` | `east_yard` | `wall` | `port_container_olive` | `10.40` | `16.80` | `0.00` | `2.60` | `24.20` | `26.80` | Güney doğu-orta yatay yeşil konteyner |
| 260 | `cont_em_d_n` | `east_yard` | `wall` | `port_container_blue` | `22.00` | `24.60` | `0.00` | `2.60` | `-36.80` | `-29.20` | Kuzey doğu rıhtım yaklaşım mavi konteyneri |
| 261 | `cont_em_d_s` | `east_yard` | `wall` | `port_container_blue` | `22.00` | `24.60` | `0.00` | `2.60` | `29.20` | `36.80` | Güney doğu rıhtım yaklaşım mavi konteyneri |
| 262 | `cont_quay_n` | `quay` | `wall` | `port_container_mustard` | `40.00` | `42.60` | `0.00` | `2.60` | `-28.00` | `-22.00` | Kuzey doğu rıhtım sahil cephesi hardal konteyneri |
| 263 | `cont_quay_s` | `quay` | `wall` | `port_container_mustard` | `40.00` | `42.60` | `0.00` | `2.60` | `22.00` | `28.00` | Güney doğu rıhtım sahil cephesi hardal konteyneri |
| 264 | `crane_leg_wn_n` | `west_yard` | `pillar` | `port_crane_yellow` | `-25.60` | `-24.40` | `0.00` | `6.40` | `-21.00` | `-19.80` | Kuzey avlu köprü vinci kuzey-batı ayağı |
| 265 | `crane_leg_wn_s` | `west_yard` | `pillar` | `port_crane_yellow` | `-25.60` | `-24.40` | `0.00` | `6.40` | `19.80` | `21.00` | Güney avlu köprü vinci kuzey-batı ayağı |
| 266 | `crane_leg_ws_n` | `west_yard` | `pillar` | `port_crane_yellow` | `-25.60` | `-24.40` | `0.00` | `6.40` | `-18.40` | `-17.20` | Kuzey avlu köprü vinci güney-batı ayağı |
| 267 | `crane_leg_ws_s` | `west_yard` | `pillar` | `port_crane_yellow` | `-25.60` | `-24.40` | `0.00` | `6.40` | `17.20` | `18.40` | Güney avlu köprü vinci güney-batı ayağı |
| 268 | `crane_leg_en_n` | `west_yard` | `pillar` | `port_crane_yellow` | `-11.60` | `-10.40` | `0.00` | `6.40` | `-21.00` | `-19.80` | Kuzey avlu köprü vinci kuzey-doğu ayağı |
| 269 | `crane_leg_en_s` | `west_yard` | `pillar` | `port_crane_yellow` | `-11.60` | `-10.40` | `0.00` | `6.40` | `19.80` | `21.00` | Güney avlu köprü vinci kuzey-doğu ayağı |
| 270 | `crane_leg_es_n` | `west_yard` | `pillar` | `port_crane_yellow` | `-11.60` | `-10.40` | `0.00` | `6.40` | `-18.40` | `-17.20` | Kuzey avlu köprü vinci güney-doğu ayağı |
| 271 | `crane_leg_es_s` | `west_yard` | `pillar` | `port_crane_yellow` | `-11.60` | `-10.40` | `0.00` | `6.40` | `17.20` | `18.40` | Güney avlu köprü vinci güney-doğu ayağı |
| 272 | `crane_bridge_n` | `west_yard` | `ceiling` | `port_crane_yellow` | `-26.00` | `-10.00` | `6.40` | `7.80` | `-21.00` | `-17.20` | Kuzey avlu köprü vinci üst ana kirişi |
| 273 | `crane_bridge_s` | `west_yard` | `ceiling` | `port_crane_yellow` | `-26.00` | `-10.00` | `6.40` | `7.80` | `17.20` | `21.00` | Güney avlu köprü vinci üst ana kirişi |
| 274 | `crane_cab_n` | `west_yard` | `ceiling` | `port_crane_yellow` | `-24.00` | `-21.60` | `4.80` | `6.40` | `-20.20` | `-18.00` | Kuzey avlu köprü vinci asılı operatör kabini |
| 275 | `crane_cab_s` | `west_yard` | `ceiling` | `port_crane_yellow` | `-24.00` | `-21.60` | `4.80` | `6.40` | `18.00` | `20.20` | Güney avlu köprü vinci asılı operatör kabini |
| 276 | `truck_trailer_n` | `hangar` | `wall` | `port_truck_trailer` | `-42.00` | `-35.00` | `0.00` | `3.20` | `-35.60` | `-32.80` | Kuzey yükleme avlusu terk edilmiş kamyon dorsesi |
| 277 | `truck_trailer_s` | `hangar` | `wall` | `port_truck_trailer` | `-42.00` | `-35.00` | `0.00` | `3.20` | `32.80` | `35.60` | Güney yükleme avlusu terk edilmiş kamyon dorsesi |
| 278 | `truck_cab_n` | `hangar` | `wall` | `port_truck_cab` | `-35.00` | `-32.20` | `0.00` | `2.70` | `-35.40` | `-33.00` | Kuzey yükleme avlusu terk edilmiş kamyon kupası |
| 279 | `truck_cab_s` | `hangar` | `wall` | `port_truck_cab` | `-35.00` | `-32.20` | `0.00` | `2.70` | `33.00` | `35.40` | Güney yükleme avlusu terk edilmiş kamyon kupası |
| 280 | `forklift_mid_base_n` | `control` | `cover_med` | `port_forklift_body` | `-7.80` | `-5.40` | `0.00` | `1.10` | `-25.60` | `-23.60` | Kuzey merkez meydan forklift gövdesi |
| 281 | `forklift_mid_base_s` | `control` | `cover_med` | `port_forklift_body` | `-7.80` | `-5.40` | `0.00` | `1.10` | `23.60` | `25.60` | Güney merkez meydan forklift gövdesi |
| 282 | `forklift_mid_cab_n` | `control` | `pillar` | `port_forklift_body` | `-7.40` | `-5.80` | `1.10` | `2.25` | `-25.20` | `-24.00` | Kuzey merkez meydan forklift kafesi |
| 283 | `forklift_mid_cab_s` | `control` | `pillar` | `port_forklift_body` | `-7.40` | `-5.80` | `1.10` | `2.25` | `24.00` | `25.20` | Güney merkez meydan forklift kafesi |
| 284 | `forklift_east_base_n` | `quay` | `cover_med` | `port_forklift_body` | `27.80` | `30.20` | `0.00` | `1.10` | `-19.20` | `-17.20` | Kuzey doğu sevkiyat alanı forklift gövdesi |
| 285 | `forklift_east_base_s` | `quay` | `cover_med` | `port_forklift_body` | `27.80` | `30.20` | `0.00` | `1.10` | `17.20` | `19.20` | Güney doğu sevkiyat alanı forklift gövdesi |
| 286 | `forklift_east_cab_n` | `quay` | `pillar` | `port_forklift_body` | `28.20` | `29.80` | `1.10` | `2.25` | `-18.80` | `-17.60` | Kuzey doğu sevkiyat alanı forklift kafesi |
| 287 | `forklift_east_cab_s` | `quay` | `pillar` | `port_forklift_body` | `28.20` | `29.80` | `1.10` | `2.25` | `17.60` | `18.80` | Güney doğu sevkiyat alanı forklift kafesi |
| 288 | `cover_mid_bar_w_n` | `control` | `cover_med` | `port_concrete_barrier` | `-7.80` | `-4.60` | `0.00` | `0.88` | `-16.20` | `-15.20` | Kuzey merkez batı beton bariyer siperi |
| 289 | `cover_mid_bar_w_s` | `control` | `cover_med` | `port_concrete_barrier` | `-7.80` | `-4.60` | `0.00` | `0.88` | `15.20` | `16.20` | Güney merkez batı beton bariyer siperi |
| 290 | `cover_mid_bar_e_n` | `control` | `cover_med` | `port_concrete_barrier` | `4.60` | `7.80` | `0.00` | `0.88` | `-16.20` | `-15.20` | Kuzey merkez doğu beton bariyer siperi |
| 291 | `cover_mid_bar_e_s` | `control` | `cover_med` | `port_concrete_barrier` | `4.60` | `7.80` | `0.00` | `0.88` | `15.20` | `16.20` | Güney merkez doğu beton bariyer siperi |
| 292 | `cover_mid_n_bar_n` | `control` | `cover_med` | `port_concrete_barrier` | `-2.40` | `2.40` | `0.00` | `0.88` | `-36.40` | `-35.40` | Kuzey orta geçit beton Jersey bariyeri |
| 293 | `cover_mid_n_bar_s` | `control` | `cover_med` | `port_concrete_barrier` | `-2.40` | `2.40` | `0.00` | `0.88` | `35.40` | `36.40` | Güney orta geçit beton Jersey bariyeri |
| 294 | `cover_blvd_w_n` | `west_yard` | `cover_med` | `port_concrete_barrier` | `-23.60` | `-20.40` | `0.00` | `0.88` | `-4.20` | `-3.20` | Batı gökyüzü köprüsü altı kuzey beton bariyeri |
| 295 | `cover_blvd_w_s` | `west_yard` | `cover_med` | `port_concrete_barrier` | `-23.60` | `-20.40` | `0.00` | `0.88` | `3.20` | `4.20` | Batı gökyüzü köprüsü altı kuzey beton bariyeri |
| 296 | `cover_blvd_e_n` | `east_yard` | `cover_med` | `port_barrel_cluster` | `14.20` | `16.40` | `0.00` | `1.15` | `-4.20` | `-2.60` | Doğu gökyüzü köprüsü altı kuzey varil siperi |
| 297 | `cover_blvd_e_s` | `east_yard` | `cover_med` | `port_barrel_cluster` | `14.20` | `16.40` | `0.00` | `1.15` | `2.60` | `4.20` | Doğu gökyüzü köprüsü altı kuzey varil siperi |
| 298 | `cover_quay_crates_m_n` | `quay` | `cover_low` | `port_crate_wood` | `46.50` | `48.00` | `0.00` | `0.88` | `-7.20` | `-4.80` | Doğu rıhtım gezinti yolu orta-kuzey palet siperi |
| 299 | `cover_quay_crates_m_s` | `quay` | `cover_low` | `port_crate_wood` | `46.50` | `48.00` | `0.00` | `0.88` | `4.80` | `7.20` | Doğu rıhtım gezinti yolu orta-kuzey palet siperi |

---

## 5. 16 Takım Doğuş Noktası Tablosu (`PORT_SPAWN_POINTS` — `4v4` / `6v6` / `8v8`)

- **Simetri**: `red_i ↔ blue_i` tam `X` ve `Z` simetriktir (`red.x === blue.x`, `red.z === -blue.z`).
- **Takım İçi Minimum Mesafe**: **`7.00 m`** (`red_1 ↔ red_2 = 7.00 m`, `red_3 ↔ red_4 = 7.50 m`, `red_2 ↔ red_3 = 16.50 m`, `red_4 ↔ red_5 = 23.00 m` — `>= 5.50 m` kuralını fazlasıyla karşılar).
- **4 Geniş Üs Çıkışı (Her Üste `4.40 m`)**:
  1. **Batı / Hangar Çıkışı**: `X ∈ [-43.0, -38.6]`
  2. **Batı-Orta / Konteyner Çıkışı**: `X ∈ [-16.4, -12.0]`
  3. **Doğu-Orta / Merkez Çıkışı**: `X ∈ [+12.0, +16.4]`
  4. **Doğu / Rıhtım Çıkışı**: `X ∈ [+38.6, +43.0]`
- **Matematiksel `0` LOS Garantisi**: `1.80 m` kalınlığındaki dış kalkan duvarları (`Z = ±45.0..±46.8`), `3.40 m` iç gümrük holü arkasındaki şaşırtmalı iç güvenlik duvarları (`Z = ±50.2..±51.0`, aralarında `4.40 m` geçiş holleri) ve dışarıdaki `5.20 m` yüksekliğindeki çift katlı anti-LOS konteyner siperleri (`Z = ±40.0..±41.4`) sayesinde oyun alanının (`Z ∈ [-40.0, +40.0]`) herhangi bir noktasından (hem zemin `Y = 1.62 m` hem `Y = 4.92 m` yüksek köprülerden) 16 doğuş noktasının tamamına **doğrudan görüş hattı `0`**'dır.

| ID | Takım | `x` | `y` | `z` | `yaw (rad)` | Bakış Yönü | Önündeki Anti-LOS Kalkanları | En Yakın Üs Çıkışı |
| :--- | :---: | ---: | ---: | ---: | :--- | :--- | :--- | :--- |
| `red_1` | `red` | `-42.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_w1` + `spawn_wall_w1/w2` | Çıkış 1 (`[-43.0..-38.6]`, `8.5 m`) |
| `red_2` | `red` | `-35.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_w1` + `spawn_wall_w2` | Çıkış 1 (`[-43.0..-38.6]`, `9.2 m`) |
| `red_3` | `red` | `-19.0` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_w2` + `spawn_wall_w2` | Çıkış 2 (`[-16.4..-12.0]`, `9.4 m`) |
| `red_4` | `red` | `-11.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_w2` + `spawn_wall_mid` | Çıkış 2 (`[-16.4..-12.0]`, `8.9 m`) |
| `red_5` | `red` | `11.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_e2` + `spawn_wall_mid` | Çıkış 3 (`[+12.0..+16.4]`, `8.9 m`) |
| `red_6` | `red` | `19.0` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_e2` + `spawn_wall_e2` | Çıkış 3 (`[+12.0..+16.4]`, `9.4 m`) |
| `red_7` | `red` | `35.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_e1` + `spawn_wall_e2` | Çıkış 4 (`[+38.6..+43.0]`, `9.2 m`) |
| `red_8` | `red` | `42.5` | `0.0` | `-54.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_inner_e1` + `spawn_wall_e1/e2` | Çıkış 4 (`[+38.6..+43.0]`, `8.5 m`) |
| `blue_1` | `blue` | `-42.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_w1` + `spawn_wall_w1/w2` | Çıkış 1 (`[-43.0..-38.6]`, `8.5 m`) |
| `blue_2` | `blue` | `-35.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_w1` + `spawn_wall_w2` | Çıkış 1 (`[-43.0..-38.6]`, `9.2 m`) |
| `blue_3` | `blue` | `-19.0` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_w2` + `spawn_wall_w2` | Çıkış 2 (`[-16.4..-12.0]`, `9.4 m`) |
| `blue_4` | `blue` | `-11.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_w2` + `spawn_wall_mid` | Çıkış 2 (`[-16.4..-12.0]`, `8.9 m`) |
| `blue_5` | `blue` | `11.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_e2` + `spawn_wall_mid` | Çıkış 3 (`[+12.0..+16.4]`, `8.9 m`) |
| `blue_6` | `blue` | `19.0` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_e2` + `spawn_wall_e2` | Çıkış 3 (`[+12.0..+16.4]`, `9.4 m`) |
| `blue_7` | `blue` | `35.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_e1` + `spawn_wall_e2` | Çıkış 4 (`[+38.6..+43.0]`, `9.2 m`) |
| `blue_8` | `blue` | `42.5` | `0.0` | `54.5` | `0.0` | Kuzey (`-Z`) | `spawn_inner_e1` + `spawn_wall_e1/e2` | Çıkış 4 (`[+38.6..+43.0]`, `8.5 m`) |

---

## 6. 55 Bot Devriye Noktası Tablosu (`PORT_PATROL_WAYPOINTS`)

Tüm `55` devriye noktası **`%100` Z-simetrik**, sıfır AABB çakışmalı ve `1.0 m` 2.5D `NavGrid` üzerinde tüm doğuş noktalarından `%100` erişilebilir olarak doğrulanmıştır. `8v8` bot maçlarında botlar zemin koridorlarına, kapalı bina içlerine (Hangar, Yönetim 1F, Atölye 1F, 4 Güvenlik Kulübesi, 4 Açık Konteyner Tüneli) ve **`Y = 3.30 m` yüksek yürüme köprüleri ile 2. kat kontrol odasına** dengeli biçimde dağılır:

| # | ID | Şerit (`lane`) | `x` | `y` | `z` | Kat | Taktik Rol |
| ---: | :--- | :--- | ---: | ---: | ---: | :--- | :--- |
| 1 | `wp_hangar_apron_n` | `hangar` | `-39.0` | `0.00` | `-29.0` | Zemin (`1. Kat`) | Kuzey — Hangar dış yükleme avlusu (kamyon ↔ kapı hattı) |
| 2 | `wp_hangar_apron_s` | `hangar` | `-39.0` | `0.00` | `29.0` | Zemin (`1. Kat`) | Güney — Hangar dış yükleme avlusu (kamyon ↔ kapı hattı) |
| 3 | `wp_hangar_outer_n` | `hangar` | `-44.0` | `0.00` | `-8.0` | Zemin (`1. Kat`) | Kuzey — Kargo Hangarı batı iç koridoru |
| 4 | `wp_hangar_outer_s` | `hangar` | `-44.0` | `0.00` | `8.0` | Zemin (`1. Kat`) | Güney — Kargo Hangarı batı iç koridoru |
| 5 | `wp_hangar_mid_w` | `hangar` | `-44.0` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Kargo Hangarı merkez-batı geçişi |
| 6 | `wp_hangar_inner_n` | `hangar` | `-35.0` | `0.00` | `-10.0` | Zemin (`1. Kat`) | Kuzey — Kargo Hangarı doğu iç koridoru (konteyner yanı) |
| 7 | `wp_hangar_inner_s` | `hangar` | `-35.0` | `0.00` | `10.0` | Zemin (`1. Kat`) | Güney — Kargo Hangarı doğu iç koridoru (konteyner yanı) |
| 8 | `wp_hangar_mid_e` | `hangar` | `-35.0` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Kargo Hangarı merkez-doğu kapı çıkışı |
| 9 | `wp_hangar_ramp_base_n` | `hangar` | `-30.5` | `0.00` | `-23.5` | Zemin (`1. Kat`) | Kuzey — Hangar asma kat rampası taban girişi |
| 10 | `wp_hangar_ramp_base_s` | `hangar` | `-30.5` | `0.00` | `23.5` | Zemin (`1. Kat`) | Güney — Hangar asma kat rampası taban girişi |
| 11 | `wp_wy_exit_n` | `west_yard` | `-28.0` | `0.00` | `-40.0` | Zemin (`1. Kat`) | Kuzey — Batı-Orta üs çıkışı ön meydanı |
| 12 | `wp_wy_exit_s` | `west_yard` | `-28.0` | `0.00` | `40.0` | Zemin (`1. Kat`) | Güney — Batı-Orta üs çıkışı ön meydanı |
| 13 | `wp_wy_guard_n` | `west_yard` | `-22.6` | `0.00` | `-34.4` | Zemin (`1. Kat`) | Kuzey — Batı Gümrük Güvenlik Kulübesi içi (nişan penceresi) |
| 14 | `wp_wy_guard_s` | `west_yard` | `-22.6` | `0.00` | `34.4` | Zemin (`1. Kat`) | Güney — Batı Gümrük Güvenlik Kulübesi içi (nişan penceresi) |
| 15 | `wp_wy_crane_n` | `west_yard` | `-18.0` | `0.00` | `-19.0` | Zemin (`1. Kat`) | Kuzey — RTG Avlu Köprü Vinci altı konteyner hattı |
| 16 | `wp_wy_crane_s` | `west_yard` | `-18.0` | `0.00` | `19.0` | Zemin (`1. Kat`) | Güney — RTG Avlu Köprü Vinci altı konteyner hattı |
| 17 | `wp_wy_tunnel_n` | `west_yard` | `-19.0` | `0.00` | `-9.8` | Zemin (`1. Kat`) | Kuzey — Batı-Orta açık kapılı konteyner tüneli içi |
| 18 | `wp_wy_tunnel_s` | `west_yard` | `-19.0` | `0.00` | `9.8` | Zemin (`1. Kat`) | Güney — Batı-Orta açık kapılı konteyner tüneli içi |
| 19 | `wp_wy_blvd` | `west_yard` | `-15.0` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Batı gökyüzü köprüsü altı merkez bulvarı |
| 20 | `wp_mid_plaza_n` | `control` | `-4.0` | `0.00` | `-33.0` | Zemin (`1. Kat`) | Kuzey — Merkez kuzey/güney meydanı (rampa yanı) |
| 21 | `wp_mid_plaza_s` | `control` | `-4.0` | `0.00` | `33.0` | Zemin (`1. Kat`) | Güney — Merkez kuzey/güney meydanı (rampa yanı) |
| 22 | `wp_mid_ramp_base_n` | `control` | `0.0` | `0.00` | `-32.5` | Zemin (`1. Kat`) | Kuzey — Merkez omurga rampası taban girişi |
| 23 | `wp_mid_ramp_base_s` | `control` | `0.0` | `0.00` | `32.5` | Zemin (`1. Kat`) | Güney — Merkez omurga rampası taban girişi |
| 24 | `wp_mid_court_n` | `control` | `3.5` | `0.00` | `-13.0` | Zemin (`1. Kat`) | Kuzey — Yönetim binası giriş önü avlusu |
| 25 | `wp_mid_court_s` | `control` | `3.5` | `0.00` | `13.0` | Zemin (`1. Kat`) | Güney — Yönetim binası giriş önü avlusu |
| 26 | `wp_ctrl_1f_n` | `control` | `0.0` | `0.00` | `-5.5` | Zemin (`1. Kat`) | Kuzey — Yönetim Binası 1. kat içi (zemin koridor) |
| 27 | `wp_ctrl_1f_s` | `control` | `0.0` | `0.00` | `5.5` | Zemin (`1. Kat`) | Güney — Yönetim Binası 1. kat içi (zemin koridor) |
| 28 | `wp_ctrl_1f_w` | `control` | `-4.5` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Yönetim Binası 1. kat batı kapı/pencere hattı |
| 29 | `wp_ctrl_1f_e` | `control` | `4.5` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Yönetim Binası 1. kat doğu kapı/pencere hattı |
| 30 | `wp_ey_exit_n` | `east_yard` | `27.0` | `0.00` | `-40.0` | Zemin (`1. Kat`) | Kuzey — Doğu-Orta üs çıkışı ön meydanı |
| 31 | `wp_ey_exit_s` | `east_yard` | `27.0` | `0.00` | `40.0` | Zemin (`1. Kat`) | Güney — Doğu-Orta üs çıkışı ön meydanı |
| 32 | `wp_ey_lane_n` | `east_yard` | `19.0` | `0.00` | `-22.0` | Zemin (`1. Kat`) | Kuzey — Doğu konteyner sokağı orta hattı |
| 33 | `wp_ey_lane_s` | `east_yard` | `19.0` | `0.00` | `22.0` | Zemin (`1. Kat`) | Güney — Doğu konteyner sokağı orta hattı |
| 34 | `wp_ey_tunnel_n` | `east_yard` | `19.0` | `0.00` | `-9.8` | Zemin (`1. Kat`) | Kuzey — Doğu-Orta açık kapılı konteyner tüneli içi |
| 35 | `wp_ey_tunnel_s` | `east_yard` | `19.0` | `0.00` | `9.8` | Zemin (`1. Kat`) | Güney — Doğu-Orta açık kapılı konteyner tüneli içi |
| 36 | `wp_ey_blvd` | `east_yard` | `15.0` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Doğu gökyüzü köprüsü altı merkez bulvarı |
| 37 | `wp_quay_guard_n` | `quay` | `34.2` | `0.00` | `-34.4` | Zemin (`1. Kat`) | Kuzey — Doğu Rıhtım Güvenlik Kulübesi içi (nişan penceresi) |
| 38 | `wp_quay_guard_s` | `quay` | `34.2` | `0.00` | `34.4` | Zemin (`1. Kat`) | Güney — Doğu Rıhtım Güvenlik Kulübesi içi (nişan penceresi) |
| 39 | `wp_quay_apron_n` | `quay` | `34.5` | `0.00` | `-22.5` | Zemin (`1. Kat`) | Kuzey — Doğu Bakım Atölyesi rampası taban girişi |
| 40 | `wp_quay_apron_s` | `quay` | `34.5` | `0.00` | `22.5` | Zemin (`1. Kat`) | Güney — Doğu Bakım Atölyesi rampası taban girişi |
| 41 | `wp_ws_1f_n` | `quay` | `38.0` | `0.00` | `-5.5` | Zemin (`1. Kat`) | Kuzey — Rıhtım Bakım Atölyesi zemin kat içi |
| 42 | `wp_ws_1f_s` | `quay` | `38.0` | `0.00` | `5.5` | Zemin (`1. Kat`) | Güney — Rıhtım Bakım Atölyesi zemin kat içi |
| 43 | `wp_quay_sea_mid` | `quay` | `45.8` | `0.00` | `0.0` | Zemin (`1. Kat`) | Merkez — Doğu rıhtım deniz kenarı gezinti yolu merkezi |
| 44 | `wp_quay_sea_n` | `quay` | `45.8` | `0.00` | `-16.0` | Zemin (`1. Kat`) | Kuzey — Doğu rıhtım deniz kenarı kanat koridoru |
| 45 | `wp_quay_sea_s` | `quay` | `45.8` | `0.00` | `16.0` | Zemin (`1. Kat`) | Güney — Doğu rıhtım deniz kenarı kanat koridoru |
| 46 | `wp_cw_mezz_n` | `catwalk` | `-30.0` | `3.30` | `-8.0` | Yüksek Köprü (`2. Kat`) | Kuzey — Hangar çelik asma kat yürüyüş köprüsü (`Y=3.30m`) |
| 47 | `wp_cw_mezz_s` | `catwalk` | `-30.0` | `3.30` | `8.0` | Yüksek Köprü (`2. Kat`) | Güney — Hangar çelik asma kat yürüyüş köprüsü (`Y=3.30m`) |
| 48 | `wp_cw_bridge_w` | `catwalk` | `-18.0` | `3.30` | `0.0` | Yüksek Köprü (`2. Kat`) | Merkez — Batı gökyüzü köprüsü orta noktası (`Y=3.30m`) |
| 49 | `wp_cw_spine_n` | `catwalk` | `0.0` | `3.30` | `-16.0` | Yüksek Köprü (`2. Kat`) | Kuzey — Merkez omurga yüksek yürüme köprüsü (`Y=3.30m`) |
| 50 | `wp_cw_spine_s` | `catwalk` | `0.0` | `3.30` | `16.0` | Yüksek Köprü (`2. Kat`) | Güney — Merkez omurga yüksek yürüme köprüsü (`Y=3.30m`) |
| 51 | `wp_ctrl_2f_n` | `catwalk` | `0.0` | `3.30` | `-5.5` | Yüksek Köprü (`2. Kat`) | Kuzey — Yönetim Binası 2. kat kontrol odası içi (`Y=3.30m`) |
| 52 | `wp_ctrl_2f_s` | `catwalk` | `0.0` | `3.30` | `5.5` | Yüksek Köprü (`2. Kat`) | Güney — Yönetim Binası 2. kat kontrol odası içi (`Y=3.30m`) |
| 53 | `wp_cw_bridge_e` | `catwalk` | `20.0` | `3.30` | `0.0` | Yüksek Köprü (`2. Kat`) | Merkez — Doğu gökyüzü köprüsü orta noktası (`Y=3.30m`) |
| 54 | `wp_ws_roof_n` | `catwalk` | `38.0` | `3.30` | `-5.5` | Yüksek Köprü (`2. Kat`) | Kuzey — Rıhtım Bakım Atölyesi çatı terası (`Y=3.30m`) |
| 55 | `wp_ws_roof_s` | `catwalk` | `38.0` | `3.30` | `5.5` | Yüksek Köprü (`2. Kat`) | Güney — Rıhtım Bakım Atölyesi çatı terası (`Y=3.30m`) |

---

## 7. Görsel-Only Piksel Dekor Şartnamesi (`PortDecorSpec` — `frontend/src/game/MapBuilder.ts`)

Bu katmandaki öğeler **fizik, çarpışma, hitscan ve `NavGrid` hesaplarına girmez** (`raycast` dışı); sahnenin yaşayan, dolu ve unutulmaz bir endüstriyel liman atmosferi sunması için materyal/renk bazında birleştirilmiş statik `BufferGeometry` mesh'leri olarak çizilir (**en fazla `10` ek draw call** → 22 çarpışma materyaliyle birlikte **toplam `≤ 32` statik draw call**, `≤ 36` hedefine tam uyumlu!).

### 7.1. Gökyüzü Kubbesi & Bloklu Piksel Bulutlar (2 Draw Call)

| Öğe | Geometri / Yerleşim | Kesin Hex Renk & Piksel Stili |
| :--- | :--- | :--- |
| **1. Puslu Soğuk İkindi Gökyüzü Kubbesi (`port_decor_sky`)** | `BoxGeometry(420, 220, 420)` (`THREE.BackSide`, `depthWrite: false`, `fog: false`) veya dikey gradyanlı `64×64` `NearestFilter` gökyüzü tuvali. Kamera etrafında merkezlenir (`0, 45, 0`). | **Tepe (`zenith`)**: `#6B8AA8` (soğuk ikindi çeliği)<br>**Orta Gökyüzü**: `#8FAAC2` (ferah, aydınlık mavi-gri)<br>**Ufuk Pus Bandı**: `#B8C8D4` (açık soğuk sis — haritayı boğmadan aydınlık tutar!)<br>**Alçak Güneş Halesi (Batı-Güneybatı yönünde `(-0.65, 0.34, 0.55)`)**: bloklu piksel güneş diski `#FFF2D6` + 2 basamaklı piksel hale `#E3E1D4` / `#CAD4DC`. |
| **2. Bloklu Piksel Bulut Katmanları (`port_decor_clouds`)** | Harita üstünde `Y = 34..46 m` bandında, `X ∈ [-140, +140]`, `Z ∈ [-150, +150]` aralığına dağıtılmış **14 adet çok katmanlı voksel/bloklu piksel bulut kümesi** (her küme 2–3 basamaklı dikdörtgen prizma, tek birleştirilmiş `MeshBasicMaterial` + vertex/yüz gölgesi, `fog: true`). | **Üst Yüzey (güneş alan)**: `#E6EDF2`<br>**Yan Yüzey**: `#CED9E3`<br>**Alt Gölge**: `#A6B7C7` (yumuşak soğuk gri-mavi, karanlık değil!). |

### 7.2. Doğu Piksel Deniz, Rıhtım İskelesi & Terk Edilmiş Kargo Gemisi (`X > +48.6` — 3 Draw Call)

| Öğe | Kesin 3D Koordinat / Boyut | Detay & Renk Reçetesi |
| :--- | :--- | :--- |
| **3. Doğu Piksel Deniz Yüzeyi & Rıhtım Kenarı (`port_decor_sea`)** | • Rıhtım beton kenar uzantısı: `X: [+48.6, +53.5], Y: [-1.4, -0.05], Z: [-110, +110]` (`#747E88`).<br>• **12 adet demir rıhtım babası (`mooring bollards`)**: `X = +50.4`, `Z = -50, -40, ..., +50` (`0.55 × 0.85 × 0.55 m` koyu dökme demir `#323A44` + üst sarı boya başlık `#C99A32`).<br>• **Piksel Deniz Düzlemi**: `X: [+53.5, +240.0], Y: [-1.60], Z: [-180, +180]` (`64×64` `NearestFilter` tekrarlı dalga dokusu). | Deniz yüzeyi paleti: taban `#36556B`, piksel dalga şeritleri `#466B85` ve `#2B4659`, rıhtım & gemi kenarında ince piksel köpük çizgisi `#9EBAC9`. |
| **4. Terk Edilmiş Kargo Gemisi Silueti (`port_decor_ship`)** | Doğu rıhtım açıklarında paralel demirli devasa piksel yük gemisi (`X: [+68.0, +88.0]`, `Z: [-42.0, +42.0]` — **84 m uzunluk, 20 m genişlik!**):<br>• **Alt Paslı Su Hattı**: `X: [68, 88], Y: [-1.6, 1.8], Z: [-42, +42]` (`#7A3A2E` oksit kırmızı)<br>• **Ana Gövde (Borda)**: `X: [68, 88], Y: [1.8, 7.6], Z: [-42, +42]` (`#333E4A` koyu donanma füme + pas akıntıları `#8C4B32`)<br>• **Baş Kasara (Pruva, Kuzey)**: `X: [70, 86], Y: [7.6, 10.2], Z: [-42, -31]`<br>• **Kıç Köprü Üstü Kulesi (Güney-Orta)**: `X: [70, 86], Y: [7.6, 18.5], Z: [+18, +34]` (`#C8CFD6` yıpranmış beyaz-gri + koyu köprü cam bandı `#1D2A38` + paslı baca `Y: 18.5..23.5`, `#B55C3C` & `#2A3038`)<br>• **Güverte Konteyner Yığınları**: `Z: [-28, +14]` arası `Y: 7.6..15.4` yüksekliğinde 3 sıra renkli paslı piksel konteyner bloğu (`#B55C3C`, `#3E6B7E`, `#5A6D52`, `#B59449`) + 2 güverte vinci direği. | Oynanabilir alandan doğu tel örgüden (`port_fence_chainlink`) ve 2. kat Yönetim Odası / Atölye Terasından bakıldığında anında büyüleyici bir terk edilmiş liman manzarası yaratır. |
| **5. Harita Dışı Dev Gemi-Rıhtım Vinçleri, Projektör Direkleri & Uzak Siluetler (`port_decor_skyline`)** | • **3 Dev Gemi-Rıhtım Vinci (STS Cranes)** (`X: [+52.0, +66.0]`, `Z = -34, 0, +34`): `28 m` yüksekliğinde çift çelik bacaklı A-iskele (`#C4962E` / `#B85A3A`), deniz üstüne uzanan `32 m` yatay bom kolu (`Y = 22.0 m`, `X: [+49, +82]`) ve asılı kanca kablosu.<br>• **4 Köşe Paslı Projektör Direği** (`X = ±50.5, Z = ±54.0`, `Y = 0..19.0 m`): Kafes çelik direk `#454F5B` + tepede 4'lü soğuk projektör kasası `#DCE7F2`.<br>• **Batı Ufuk Endüstriyel Silueti (`X: [-92, -62]`)**: Uzak paslı tahıl siloları, eski tersane hangar blokları ve su kulesi (`#5B6673`, sisle yumuşak bütünleşir). | Gökyüzüne karşı net okunan, FPS dostu tek birleştirilmiş mesh. |

### 7.3. Harita İçi Araç, Vinç, Mimari ve Zemin İnce Detayları (5 Draw Call)

| Öğe | Kesin Yerleşim (Doğrulanmış 299 AABB ile Birebir Hizalı) | Görsel Detay & Renkler |
| :--- | :--- | :--- |
| **6. 6 Forklift İnce Detayları (`port_decor_forklifts`)** | 6 forkliftin tamamına (`hangar_forklift_*_n/s`, `forklift_mid_*_n/s`, `forklift_east_*_n/s`) görsel ek parçalar:<br>• 4 bloklu siyah kauçuk tekerlek (`#1C2128` jant `#8A94A0`)<br>• Ön dikey çift çelik asansör direği (`mast`, `Y: 0.25..2.55 m`, `#2C343E`)<br>• Öne uzanan `1.10 m` çift çelik çatal (`forks`, `Y: 0.14..0.22 m`, `#6E7885`) + üstünde küçük ahşap palet kutusu (`#9C7850`)<br>• Tepe yanıp sönmeyen mat amber ikaz lambası (`#E5A93B`). | 2 kutuluk çarpışma AABB'sini uzaktan bile anında tanınan piksel-voksel forklifte dönüştürür. |
| **7. 2 Kargo Kamyonu İnce Detayları (`port_decor_trucks`)** | `truck_trailer_n/s` & `truck_cab_n/s` (`X: -42.0..-32.2, Z: ±32.8..±35.6`):<br>• 6 adet büyük çiftli kamyon tekerleği (dorse arkası 4 + kupa 2, `#1A1F26` / `#7C8694`)<br>• Kupa ön tamponu, yan aynalar, dikey paslı egzoz bacası (`Y: 1.2..3.3 m`, `#59463D`) ve sönük ön far camları (`#DCE5EE`). | Batı yükleme avlusundaki kamyonları tam sinematik siluete kavuşturur. |
| **8. 2 RTG Avlu Vinci Halat & Kanca Detayı (`port_decor_cranes`)** | `crane_bridge_n/s` (`X: -26.0..-10.0, Y: 6.4..7.8, Z: ±17.2..±21.0`):<br>• Üst kiriş üzerinde hareketli piksel vinç arabası (`trolley`, `X: -19.5..-16.5, Y: 7.8..8.5, #38414C`)<br>• Aşağı sarkan 4 ince çelik halat (`Y: 4.9..6.4 m`) ve `Y = 4.6..4.9 m` seviyesinde sarı-siyah konteyner yakalama kıskacı (`spreader`, `3.2 × 0.3 × 2.4 m`, `#D4A438` / `#222830`) — `4.6 m` yükseklikte olduğu için altından zıplayan oyunculara asla değmez! | Avlu vinçlerine eşsiz dikey derinlik ve siluet katar. |
| **9. Mimari Detaylar — Kırık Cam Çerçeveleri & Hangar Tavan Kiriş/Lambaları (`port_decor_arch`)** | • **Kırık Cam Çerçeve Kayıtları**: Yönetim binası (1F/2F), Atölye ve 4 Güvenlik Kulübesi pencerelerinin köşelerinde kırık üçgen/piksel cam parçaları (`#9CB8C9`, `opacity: 0.42`, `transparent: true`) ve paslı metal pencere kayıtları (`#3A434E`) — nişan ortasını **asla kapatmaz**, yalnızca kenarlara çerçeve verir!<br>• **Hangar İçi Tavan Çelik Kafes Kirişleri & Sanayi Lambaları**: `X: -47.4..-28.0`, `Y = 6.60..7.20 m`, `Z = -20, -12, -4, +4, +12, +20` boyunca `6` yatay çelik makas kirişi (`#3E4752`) ve her kirişte `2` adet sönük/loş sarkıt sanayi lambası (hafif sıcak-soğuk `emissive` `#C8D8E6`). | Kapalı hangar ve binaların içini gerçekçi, derinlikli ve aydınlık kılar. |
| **10. Zemin Yükleme Boyaları & Koridor İşaretleri (`port_decor_markings`)** | Zemin yüzeyinin `Y = 0.015 m` üstünde (`polygonOffset` ile sıfır Z-fighting):<br>• Hangar yükleme kapıları, rampa tabanları ve atölye önlerinde yıpranmış sarı-siyah çapraz yükleme şeritleri (`#C99D36` / `#2B313A`)<br>• 4 ana koridor boyunca kesikli beyaz-gri yol şeritleri (`#9AA6B2`) ve konteyner park kılavuz köşeleri (`#B59449`)<br>• Üs çıkış eşiklerinde hafif yıpranmış kırmızı (`#B83B3B`) / mavi (`#3562B8`) sektör çizgisi. | Geniş haritada yön duygusunu ve zemin zenginliğini çarpıcı biçimde yükseltir. |

---

## 8. Yeni Liman Piksel-Art Materyal Paleti (`22` Yeni `MapMaterialId`) ve `port_afternoon` Işıklandırma

### 8.1. Operatör Kontrast Prensibi (`50–65 m` Okunurluk Garantisi)
- Kırmızı Operatör (`#DA463E` / `#FF6B63`) ve Mavi Operatör (`#3B82F6` / `#60A5FA`) formalarının `50–65 m` mesafede anında seçilebilmesi için tüm liman mimari yüzeyleri **düşük-orta doygunluklu soğuk beton, mat asfalt ve yıpranmış pas tonlarında** dengelenmiştir; konteyner renkleri asla parlak takım kırmızısı veya elektrik mavisi tonuna girmez (`#B55C3C` pas turuncusu ve `#3E6B7E` deniz petrol-teal kullanılır).

### 8.2. 22 Yeni `MapMaterialId` Prosedürel Piksel Doku Reçetesi (`TextureAtlas.ts`)

Tüm dokular **`THREE.NearestFilter`**, `generateMipmaps = false`, `SRGBColorSpace`, deterministik `hash2(x, y, seed)` gürültüsü ile üretilir:

| # | `MapMaterialId` | Boyut | Özel Bayraklar (`MapBuilder.ts`) | Kesin Hex Paleti & Prosedürel Piksel Desen Reçetesi |
| ---: | :--- | :---: | :--- | :--- |
| 1 | `port_asphalt_yard` | `64×64` | Repeat (`TILE = 2.0m`) | Taban `#58606B`; `32×32` beton-asfalt derz çizgileri `#454C56`, açık agrega pikselleri `#68717D`, koyu yağ/nem lekeleri `#4A525C` + ince çatlak çizgileri `#3B424B`. |
| 2 | `port_concrete_wall` | `32×32` | Repeat | Taban `#8B949E`; yatay kalıp derzleri `#727B85`, kalıp tie-rod delikleri (`2×2 px` `#58606B`), üst ışık kenarı `#9FA8B2`, alt 5px nem/yosun geçişi `#6B7478`. |
| 3 | `port_office_plaster` | `32×32` | Repeat | Aydınlık yıpranmış liman sıvası taban `#A4ABB0`; dökülen sıva altında beton yamaları `#828B94`, ince dikey yağmur izleri `#8F98A0`, üst saçak çizgisi `#737C86`. |
| 4 | `port_hangar_metal` | `32×32` | Repeat | Dikey `4 px` oluklu galvaniz sac: gölge oluk `#555F6B`, ana yüz `#697480`, parlama kenarı `#7E8A96`, yatay perçin sırası `#49525C`, alt pas sızıntısı `#8A523B`. |
| 5 | `port_roof_tar` | `32×32` | Repeat | Katranlı endüstriyel çatı membranı `#47505B`; `8 px` yatay ek şeritleri `#3A424C`, çakıl pikselleri `#56606D` & `#3E4650`. |
| 6 | `port_fence_chainlink` | `32×32` | **`alphaTest: 0.5`, `DoubleSide`** | **Şeffaf arka plan (`clearRect`)**! Çapraz `1 px` piksel baklava tel ağı `#8C97A4` & `#A3AEB9`, sol kenarda `2 px` dikey çelik direk `#4E5864`, üstte `2 px` yatay boru `#636E7B`. |
| 7 | `port_catwalk_grate` | `32×32` | Repeat | Çelik yürüyüş ızgarası: çerçeve `#5C6775`, `2×2 px` koyu delikli ızgara dokusu `#323A44` / `#47515E`, iki kenarda `2 px` yıpranmış sarı güvenlik şeridi `#C89E38`. |
| 8 | `port_ramp_tread` | `32×32` | Repeat | Kaymaz baklava saç `#5A6572` + çapraz parlama noktaları `#74808E` + üst basamak eşiğinde yüksek görünürlüklü `3 px` amber ikaz şeridi `#D4A438` & `#2A3038`. |
| 9 | `port_railing_steel` | `32×32` | **`FULL_HEIGHT_V`** | Üst `4 px` çelik korkuluk borusu `#828E9C`, `6 px` koyu gölge boşluk bandı `#363E48`, `8 px` sarı-siyah çapraz ikaz bandı (`#C99A32` / `#2A3038`), alt `14 px` oluklu çelik tekmelik `#4A5460`. |
| 10 | `port_container_rust` | `32×32` | Repeat | **Pas Turuncusu** oluklu konteyner: ana `#B55C3C`, oluk gölgesi `#874028`, parlama `#CC7452`, pas lekeleri `#663120`, üst-alt çerçeve `#783823`, küçük soluk beyaz şablon kodu `#D9D4CC`. |
| 11 | `port_container_blue` | `32×32` | Repeat | **Okyanus Mavisi** (desatüre teal-slate) konteyner: ana `#3E6B7E`, oluk gölgesi `#2B4D5C`, parlama `#56889C`, paslı alt köşe `#854830`, beyaz şablon `#CFD8DE`. |
| 12 | `port_container_olive` | `32×32` | Repeat | **Asker Yeşili** konteyner: ana `#5A6D52`, oluk gölgesi `#40503A`, parlama `#728769`, pas benekleri `#7E4C34`, şablon `#D2D6C8`. |
| 13 | `port_container_mustard` | `32×32` | Repeat | **Soluk Hardal Sarısı** konteyner: ana `#B59449`, oluk gölgesi `#8A6F32`, parlama `#CBAE66`, pas lekeleri `#7A4A2D`, koyu çerçeve `#6E5728`. |
| 14 | `port_crane_yellow` | `32×32` | Repeat | Dev RTG Vinç çeliği: endüstriyel sarı-amber `#C4962E`, perçinli levha kenarı `#9A7320`, parlama `#DCBA56`, alt/köşe siyah ikaz çaprazları `#282E36`, pas çizikleri `#7D4D2B`. |
| 15 | `port_forklift_body` | `32×32` | **`FULL_HEIGHT_V`** | Üst `10 px` koyu motor ızgarası & kafes çerçevesi `#2B323B` / `#47515E`, orta `14 px` turuncu-hardal gövde `#C9782C` (`#E09142` parlama), alt `8 px` koyu şasi `#252B33` + sarı-siyah arka tampon şeridi `#D4A438`. |
| 16 | `port_truck_trailer` | `32×32` | Repeat | Terk edilmiş dorse: soluk yıpranmış alüminyum `#B6BDC4`, dikey perçin hatları `#969FA8`, orta yatay denizcilik şeridi `#4C6B82`, alt 6px çamur/pas sıçraması `#6E584A`. |
| 17 | `port_truck_cab` | `32×32` | **`FULL_HEIGHT_V`** | Üst `10 px` koyu piksel ön cam `#243240` + çapraz parlama `#4D667A`, orta `12 px` arduvaz-teal kupa `#4A5D6E`, alt `10 px` krom panjur `#9CA8B5` + 2 amber far `#E5A93B` + koyu tampon `#262C34`. |
| 18 | `port_crate_wood` | `32×32` | Repeat | Ağır ahşap ihracat kasası: çıta gövde `#9C7850`, çıta arası gölge `#6E5235`, çerçeve ve çapraz destek tahtası `#B08B60`, köşe metal çivi `#434A54`, koyu damga `#4B3826`. |
| 19 | `port_concrete_barrier` | `32×32` | **`FULL_HEIGHT_V`** | Üst `8 px` sarı-siyah çapraz Jersey ikaz şeridi (`#C99D36` / `#2A3038`), alt `24 px` pürüzlü beton `#8D96A0` (gölge `#727B85`, parlama `#A3ACB6`, alt kir `#5E6670`). |
| 20 | `port_barrel_cluster` | `32×32` | **`FULL_HEIGHT_V`** | Yan yana 2 piksel varil ritmi: sol varil paslı deniz-yeşili `#3D5E63` + orta beyaz şerit `#B8C2C8`, sağ varil koyu paslı antrasit `#454D57` + orta sarı şerit `#C99A32`, yatay metal nervür halkaları `#293038`. |
| 21 | `port_spawn_red` | `32×32` | **`FULL_HEIGHT_V`** | Endüstriyel beton taban `#7E8791`; üst bantta yıpranmış **Kırmızı Sektör** şeridi (`#B83B3B`, koyu kenar `#7A2424`, soluk kırmızı yön okları `#F2A4A0`), alt beton kaide `#5F6872`. |
| 22 | `port_spawn_blue` | `32×32` | **`FULL_HEIGHT_V`** | Endüstriyel beton taban `#7E8791`; üst bantta yıpranmış **Mavi Sektör** şeridi (`#3562B8`, koyu kenar `#204182`, açık mavi yön okları `#A8CEFF`), alt beton kaide `#5F6872`. |

### 8.3. `port_afternoon` Işıklandırma, Gökyüzü ve Sis Reçetesi (`GameEngine.ts`)

"Puslu soğuk ikindi gökyüzü, ancak çok karanlık olmayacak" kuralına göre `GameEngine.ts`, `mapDef.atmosphere === 'port_afternoon'` olduğunda aşağıdaki parlak-soğuk dış mekân ayarlarını uygular (`indoor_mall` AVM ışıkları `%100` dokunulmadan korunur):

| Bileşen | Kesin Değerler (`port_afternoon`) | Görsel Etki & Okunurluk Amacı |
| :--- | :--- | :--- |
| **`scene.background`** | `new THREE.Color(0x9FB4C7)` | Açık soğuk ikindi ufuk tonu (gökyüzü kubbesi ile kesintisiz geçiş; asla karanlık değil). |
| **`scene.fog`** | `new THREE.Fog(0xA6BACB, 58, 215)` | **`0–58 m` %100 berrak görüş!** `58 m` sonrasında yumuşak serin deniz pusu başlar; `65 m` mesafede bile Kırmızı/Mavi operatörler yüksek kontrastla seçilir, uzak gemi ve ufuk vinçleri atmosferik derinlik kazanır. |
| **`camera.far`** | **`280 m`** (`mapDef.cameraFarMeters`) | Doğu denizindeki kargo gemisi (`X = +88 m`), dev vinçler ve gökyüzü kubbesi kırpılmadan görünür. |
| **`HemisphereLight`** | `skyColor: 0xDCEAF8`, `groundColor: 0x5B636E`, **`intensity: 1.08`** | Yüksek ortam aydınlığı — Hangar, Yönetim Binası ve Atölye içlerinin karanlık çukura dönmesini önler! |
| **Ana Güneş (`DirectionalLight` Key)** | `color: 0xFFF0D9`, **`intensity: 0.92`**, `position.set(-0.62, 0.72, 0.44)` | Alçak soğuk ikindi güneşi; hafif ılık yüzey vurgusuyla konteyner oluklarını ve bina cephelerini 3 boyutlu heykelleştirir (`castShadow = false` → 60+ FPS). |
| **Deniz Yansıması Dolgu (`DirectionalLight` Fill)** | `color: 0xA8CBE8`, **`intensity: 0.36`**, `position.set(0.55, 0.42, -0.48)` | Doğu denizinden gelen serin mavi gölge dolgusu; gölge taraftaki operatörleri seçilebilir kılar. |
