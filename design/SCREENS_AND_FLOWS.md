# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.3`)

Bu belge `breakshooter v0.3` kapsamındaki tüm ekranların yerleşimini, etkileşimlerini, durumlarını (boş, yükleniyor, hata, sınır durumlar), alt orta stamina barını, 4 köşe hasar vinyetini, sağ tık `1.25x` ADS'i, Scroll ekipman slot şeridini, tablet dokunmatik katmanını ve Maç Sonu MVP + Genel Sıralama ekranını geliştiricilerin doğrudan uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.3`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.3] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + v0.3 Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · Yerel AVM + 12 Hedef + Bıçak + 4sn Bomba]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · En fazla 5 sn v0.3 Silah Seçimi]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · 3D AVM · ADS 1.25x · Scroll Slot · Alt Orta Stamina]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|Ölüm 0 HP| DEATH[5 sn Ölüm + Öldüren/Kaynak + v0.3 Silah Seçimi]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Tam Mermi + 1 El Bombası + 2 sn Koruma]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Oyun İçi Skor Tablosu · 4v4 Uyumlu]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[ESC Duraklama / Ayarlar Menüsü]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Maç Sonu · Altın MVP Kartı + Genel Sıralama Tablosu + 15 sn AFK]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (Breakball Düzeni · `#DA463E` / `#484141`)

Breakball iki sütunlu yerleşimi, sol panel Hızlı Maç + Lobi Oluştur + Poligon Antrenman + Oda Kodu ve sağ sütun **sıfır-Poligon** Açık Odalar + altında **Nasıl Oynanır** kartı korunur; `v0.3`'te sürüm rozeti **`v0.3`** ve **Nasıl Oynanır** kontrolleri güncellenir.

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.3]                          [ ● Bağlı · 22 ms ]     [ 🔊 Ses ]  |
+------------------------------------------------------------------------------------+
|                                                                                    |
|  +---------------------------------+   +----------------------------------------+  |
|  | OYUNCU KİMLİĞİ                  |   | AÇIK ODALAR (3)  [Tümü][Bekl][Şifresiz]|  |
|  | 3D Pixel-Art AVM arenasına gir. |   |                                        |  |
|  |                                 |   | +------------------------------------+ |  |
|  | Kullanıcı Adı              9/16 |   | | AVM Kapışma #1 [4v4][25 Öld] 6/8   | |  |
|  | [ Kaptan_99                   ] |   | | #A7K9P2 · Host: Kaptan  Bekl [Katıl]| |  |
|  | 2–16 karakter · kaydedildi      |   | +------------------------------------+ |  |
|  |                                 |   | | Gece Derbisi 🔒 [2v2][5 dk]  3/4   | |  |
|  | +-- HIZLI MAÇ ----------------+ |   | | #M4P8Q1 · Host: Mert    Bekl [Katıl]| |  |
|  | | HIZLI MAÇ   Uygun açık oda  | |   | +------------------------------------+ |  |
|  | | [1v1][●2v2][3v3][4v4]       | |   |                                        |  |
|  | | [      ⚡ Hızlı Maç       ] | |   +----------------------------------------+  |
|  | |   (#DA463E Primary CTA)     | |                                               |
|  | +-----------------------------+ |   +----------------------------------------+  |
|  |                                 |   | NASIL OYNANIR     Kontroller & kısayol |  |
|  | [       + Lobi Oluştur        ] |   |----------------------------------------|  |
|  | [     🎯 Poligon Antrenman    ] |   | Hareket          | Koş (3sn / 10sn)    |  |
|  |                                 |   | [W][A][S][D]     | [Shift]             |  |
|  | ----------- veya -------------- |   |------------------+---------------------|  |
|  |                                 |   | Zıpla (Havada    | Eğil                |  |
|  | Oda Kodu ile Katıl              |   | dağılım artar)   | [Ctrl] / [C]        |  |
|  | [ A7K9P2            ] [ Katıl ] |   | [Space]          |                     |  |
|  +---------------------------------+   |------------------+---------------------|  |
|                                        | Ateş / Vur / At  | Yakınlaştır (1.25x) |  |
|                                        | [Sol Tık]        | [Sağ Tık] (Basılı)  |  |
|                                        |------------------+---------------------|  |
|                                        | Ekipman Değiştir | Şarjör (Sınırlı)    |  |
|                                        | [Scroll]         | [R]                 |  |
|                                        | Silah/Bıçak/Bomba|                     |  |
|                                        |----------------------------------------|  |
|                                        | [1][2][3] Slot · [Q] Hızlı Geçiş ·     |  |
|                                        | [Tab] Skor · [F] Tam Ekran ·           |  |
|                                        | [M] Ses · [Esc] Menü                   |  |
|                                        +----------------------------------------+  |
+------------------------------------------------------------------------------------+
```

### 2.2 Ana Ekran Güncelleme Kuralları (`v0.3`)
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş durum ve çevrimdışı/bağlantı hatası ekranlarında hiçbir Poligon butonu veya metni yer almaz (yalnızca `+ Lobi Oluştur` / `Tekrar Dene`).
- **Nasıl Oynanır Kartı (`HowToPlayCard.tsx`, 8 Kartlı 2×4 Izgara, Mobilde 1 Sütun)**:
  1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
  2. **Koş**: `<kbd>Shift</kbd>` · alt not: `3 sn koşu · 10 sn dolum`
  3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
  4. **Eğil**: `<kbd>Ctrl</kbd> / <kbd>C</kbd>`
  5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>`
  6. **Yakınlaştır (1.25x)**: `<kbd>Sağ Tık</kbd>` · alt not: `Basılı tut (ana silah)`
  7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / Bıçak / Bomba`
  8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
- **Alt Kısayol Şeridi (`.how-to-play-shortcuts`)**:
  - `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Slot` · `<kbd>Q</kbd> Hızlı Geçiş` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`

---

## 3. Ekran 2 & 3 — Lobi Modalları, Bekleme Lobisi (`/room/:code`) ve Silah Kartları

- Lobi Oluştur (`1v1 | 2v2 | 3v3 | 4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`), Hızlı İsim, Şifre (`IP Rate Limit`), 3 Sütunlu Bekleme Lobisi ve `DeployOverlay` akışları korunur.
- **Tüm Silah Kartları (`WeaponCardGrid`, `WEAPONS` Sabitlerinden Dinamik Okuma)**:

```text
+---------------------------+ +---------------------------+ +---------------------------+
| ▓▓▓ POMPALI TÜFEK         | | ▓▓▓ TAM OTOMATİK ✓ SEÇİLİ | | ▓▓▓ HAFİF MAKİNELİ TÜFEK  |
+---------------------------+ +---------------------------+ +---------------------------+
| [64×24 Superpoze Sprite]  | | [64×24 MPT-76 Sprite]     | | [64×24 M11 UZI Sprite]    |
| Beretta Superpoze         | | Sarsılmaz MPT-76          | | M11 UZI                   |
| Yakın Mesafe · Yıkıcı     | | Orta-Uzak · Dengeli       | | Çok Seri · +%10 Hız       |
| Hasar: 8×10 · Şarj: 4/24  | | Hasar: 17 · Şarj: 30/90   | | Hasar: 11 · Şarj: 32/96   |
+---------------------------+ +---------------------------+ +---------------------------+
```

---

## 4. Ekran 4 — Poligon Antrenman Modu (`v0.3`)

- **Üst Orta Kapsül**:
  - Başlık: **`POLİGON ANTRENMAN`**, `Yıkılan Hedef: X`, son vuruş özeti (silah, bıçak `-50` ve el bombası `-30..-8` hasarlarını gösterir).
  - Silah ve ekipman seçici pilleri:
    - Ana silahlar: **`[1] Beretta Superpoze`**, **`[2] Sarsılmaz MPT-76`**, **`[3] M11 UZI`** (`1/2/3` aynı silahı seçse bile `primary` slota döner ve şarjör+yedek mermiyi tam yeniler).
    - Yakın dövüş & Patlayıcı kısayolları: **`[4] Bıçak`**, **`[5] Bomba`** (fare **`Scroll`** da `Ana Silah <-> Bıçak <-> Bomba` arasında döner; tablette sağ alttaki `.touch-slot-strip` ile doğrudan dokunulur).
- **Poligon Bomba Yenilenmesi (`4.0 sn`)**:
  - Doğuşta `1` el bombası hazırdır. Bomba atıldıktan sonra `grenades = 0` olur ve oyuncu `~250 ms` fırlatma animasyonu ardından otomatik `primary` slota döner.
  - Sağ alt slot şeridindeki Bomba slotunda `4.0 sn → 0.0 sn` `#67CEFF` ince dolum çizgisi + `3.4s` sayaç ilerler; süre dolunca `×1` otomatik yenilenir ve kısa `#67CEFF` onay parlaması görünür.
- **Poligon Fizik Eşitliği**: `stepPlayerPhysics` (`3 sn` koşu / `10 sn` dolum / `%20` yorgunluk), `stepGrenadePhysics` (`2.0 sn` fünye, `1.5m` tam `30` / `5.0m` → `8` hasar, duvar görüş hattı), bıçak (`50` hasar, `2.3 m`), `1.25x` sağ tık ADS ve 1P kırmızı 12 cal fişekli şarjör animasyonu birebir çok oyunculuyla aynı çalışır.

---

## 5. Ekran 5 — Canlı Maç Ekranı & Kutusuz Pixel-Art HUD (`v0.3`)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓                                                                                  ▓║  <- 4 Köşe Kırmızı
║  [🛡️ Doğuş Koruması 1.6s]    +---------------------------+  [● 60 FPS | 24 ms]    ║     Hasar Vinyeti
║                              | 🔴 14   02:18   12 🔵     |  [⛶ Tam Ekran] [☰ Menü]║     (hasarda parlar,
║                              |       Hedef: 25           |                        ║      <=30 HP nefes)
║                              +---------------------------+  Kaptan [Bıçak] Mert   ║
║                                                             Zeynep [El Bombası] Ege
║                                                                                   ║
║                                         ╭─╮  (damage-arc-svg: 60° kırmızı yay)    ║
║                                       ╭──+──╮ -17  (Kayan Hasar: sağ üst)         ║
║                                       ╰─────╯      (CenterReloadRing / ADS dar)   ║
║                                                                                   ║
║                                                                                   ║
║                                                                                   ║
║                                                                   ▄▄▄▄▄▄▄▄▄▄▄     ║
║                                                                 ▄████████████▀▀   ║
║                                                                     30 / 90       ║
║   ♥ 100                             ⚡ ▓▓▓▓▓▓▓▓▓░░░░░           [1🔫][2🔪][3💣×1] ║
║                                       ↑ %20 eşik                    ↕ Scroll      ║
║▓                                                                                 ▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Sadece can      ^ Alt orta: Bağımsız Stamina       ^ Sağ alt: Ekipman + Slot
```

### 5.2 `v0.3` HUD Etkileşim & Durum Kuralları

1. **Alt Orta Hızlı Koşma (Stamina) Barı (`.hud-stamina-wrap`)**:
   - Sol alt can göstergesinden tamamen ayrılmış, `bottom: 24px; left: 50%; transform: translateX(-50%)` (tablet `bottom: 26px`, telefon dikey `bottom: 164px`, telefon yatay `bottom: 58px`) konumundadır.
   - `3.0 sn` tam koşu (`-33.33/sn`) ve `10.0 sn` sıfırdan tam dolum (`+10/sn`, `0 sn` bekleme) akıcı olarak yansıtılır.
   - `stamina === 0` olduğunda `sprintExhausted = true` tetiklenir: bar `#FF5A52` ile nabız atar, `%20` noktasındaki beyaz eşik çentiği belirginleşir ve üstünde/yanında `YORGUN` etiketi (`#FF9088`) görünür; `2.0 sn` sonunda `%20`'ye ulaşınca kilit açılır.
   - İzleyici modunda (`isSpectator === true`) `showCombatPanels === false` olduğundan gizlenir; izleyici alt çubuğuyla (`.hud-spectator-pill`) asla çakışmaz.
2. **Hasar Köşe Vinyeti + `damage-arc-svg` Uyumu**:
   - Hasar alındığında (`match:damage_taken`) 4 köşedeki yumuşak kırmızı radyal vinyet alınan hasara orantılı parlar (`0.42..0.95` peak → `360..560 ms` sönme).
   - `hp <= 30 && isAlive` iken köşelerde yumuşak `2.0 sn` ritimli kırmızı uyarı nefesi sürer.
   - Merkezdeki `260×260px` `damage-arc-svg` (saldırgan yönüne dönük `60°` kırmızı yay) köşe vinyetinden tamamen temiz orta alanda üst katmanda çizilir; nişangah asla kapanmaz.
3. **Sağ Tık `1.25x` Yakınlaştırma (Hold-to-ADS)**:
   - Sağ fare tuşu (`button === 2`) basılıyken `75° → 60°` (`~110 ms`) yakınlaşır, fare hassasiyeti `0.80×` olur, 1P ana silah hafifçe ortalanır ve nişangah daralır. Sağ tık bağlam menüsü (`contextmenu`) oyun alanında kapalıdır.
   - **Otomatik Kapanma**: `activeSlot !== 'primary'`, `isReloading`, `!isAlive`, `isSpectator`, `ESC` menüsü, pencere `blur` veya Pointer Lock çıkışında anında `75°`'ye yumuşakça döner.
4. **Fare Scroll & Kısayollarla Ekipman Geçişi (`primary | knife | grenade`)**:
   - **Fare Tekerleği (`wheel`)**: Yukarı/aşağı çift yönlü döngüsel geçiş (`primary → knife → grenade → primary`).
     - `grenades === 0` iken `grenade` slotu otomatik atlanır (`primary ↔ knife`).
     - Trackpad ve yüksek DPI farelerde istenmeyen çift atlamayı önlemek için **`85 ms` debounce + minimum `deltaY` eşiği (`>= 4`)** uygulanır.
   - **Klavye Kısayolları**:
     - Çok oyunculu maçta: `1` Ana Silah, `2` Bıçak, `3` El Bombası (stok `0` ise geçiş yok + kısa pasif tıklama), `Q` son iki geçerli slot arası hızlı geçiş.
     - Poligon Antrenman'da: `1 / 2 / 3` ilgili ana silahı seçip `primary` slota geçer ve mermiyi tam yeniler; `4` Bıçak, `5` El Bombası; `Q` son iki slot arası geçer; `Scroll` tüm modlarda `Ana Silah ↔ Bıçak ↔ Bomba` döngüsü yapar.
   - **Slot Geçiş Yan Etkileri**: Şarjör doldurulurken başka slota geçilirse reload + zamanlanmış sesler anında iptal olur, sağ tık ADS kapanır ve sunucuya `player:switch_slot` gönderilir.
   - **El Bombası Fırlatma Sonrası Otomatik Dönüş**: `Sol Tık` ile bomba atıldıktan sonra `grenades = 0` olur ve `~250 ms` fırlatma animasyonunun ardından otomatik olarak `primary` slota dönülür.
5. **Kill Feed & Ölüm Ekranı (`CombatSourceId`)**:
   - Kill Feed satırı: `[Öldüren] · [Beretta Superpoze | Sarsılmaz MPT-76 | M11 UZI | Bıçak | El Bombası] → [Ölen]`.
   - `DeathOverlay` öldüren satırı: `[Kaptan_99] seni [Yakın Dövüş] Taktik Bıçak ile vurdu.` / `[Patlayıcı] El Bombası ile vurdu.` / `[Pompalı Tüfek] Beretta Superpoze ile vurdu.`
   - `DeathOverlay` alt notu: `"Yeniden doğuşta 2 saniye hasar koruması aktif olur; şarjör, yedek mermi ve 1 el bombası yenilenir."`

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (`v0.3` — Yalnızca Tablet, Telefon Hariç)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844` gibi `< 600px` kısa kenar) dokunmatik oynanış katmanı **kapalı** kalır ve `.phone-info-banner` gösterilir.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 1.6s]        [🔴 14  02:18  12 🔵]  [📊 Skor]        [60 FPS] [⛶] [☰ Menü]    |
|            (Poligon: [1 Beretta][2 MPT-76][3 UZI])        Kaptan [Bıçak] Mert      |
|                                                                                    |
|                                          +  -17           (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|                                                                                    |
|                                                         [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     ╭───────╮                                                                      |
|     │  (●)  │  (Tam ileri ≥ %85 = Koş)                        [⬇ Eğil]  ( 🔥 ATEŞ )|
|     ╰───────╯                                                             (76×76px)|
|                                                              [Silah][Bıçak][💣 ×1] |
|   ♥ 100                        ⚡ ▓▓▓▓▓▓▓▓▓░░░░░                     ▄▄▄▄▄▄▄ 30/90 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v0.3` Tablet Kontrolleri & Çakışmasızlık Ölçüleri (`1024×768`)
1. **Sağ Ergonomik Aksiyon Kümesi (`.touch-action-cluster`, `right: 24px; bottom: 154px;`)**:
   - Üst satır (`gap: 12px`):
     - **`↻ R` (`56×56px`)**: Yalnızca `activeSlot === 'primary'` iken aktif; bıçak/bomba veya tam şarjör/0 yedekte soluklaşır.
     - **`⊕ Nişan` (`56×56px`, YENİ — Hold-to-ADS)**: Basılı tutulduğu sürece `1.25x` yakınlaştırır, bırakılınca kapanır; basılı parmak sürüklenirse aynı anda nişan (`onLookDelta`) çevirmeye devam eder. `activeSlot !== 'primary'` veya `isReloading` iken soluklaşır ve devre dışı kalır.
     - **`⬆ Zıpla` (`56×56px`)**: Dokunuşta `jump = true`.
   - Alt satır (`gap: 12px`):
     - **`⬇ Eğil` (`56×56px`, Toggle)**: Eğilmeyi açar/kapatır.
     - **`ATEŞ / VUR / AT` (`76×76px`, `#DA463E`)**: Aktif slota göre etiketi güncellenir (`primary`: `ATEŞ`, `knife`: `VUR`, `grenade`: `AT`). Fire-and-aim (`onLookDelta`) destekler.
2. **Tablet Dokunmatik Ekipman Slot Şeridi (`.touch-slot-strip`, `right: 24px; bottom: 102px;`)**:
   - `3` dokunulabilir buton (`min-height: 40px`, `padding: 0 10px`, `gap: 6px`, `touch-action: none`):
     - `[Silah]` (`primary`) · `[Bıçak]` (`knife`) · `[💣 ×1]` (`grenade`; `0` ise soluk + Poligon'da `3.4s` geri sayım).
   - Aktif buton `#DA463E` kenarlık + `--accent-tint` dolgu alır; tablette masaüstünün pasif `.hud-slot-strip` elemanı gizlenerek çift gösterim engellenir.
3. **Alt Orta Stamina Barı (`bottom: 26px; width: 176px`)**: Sol HP (`x: 26..165`), sol joystick (`bottom: 112px; x: 28..160`), sağ silah+mermi (`bottom: 20px; x: 800..1000`) ve sağ slot şeridi (`bottom: 102px; x: 785..1000`) ile **sıfır çakışma**.

### 6.3 Telefon Görünümü Kontrol Özeti (`390×844`, Dokunmatik Oynanış Kapalı)
- `.phone-info-banner`: `bottom: 10px; left: 10px; right: 10px;`
- Sol alt Can (`.hud-pixel-hp`): `left: 14px; bottom: 72px;` (`34px` font)
- Sağ alt Ekipman + Kompakt Slot Şeridi (`.hud-pixel-weapon`): `right: 14px; bottom: 72px;` (`88×33px` sprite + `24px` sayaç + `22px` kompakt slot şeridi; `↕ Scroll` yazısı telefonda gizlenir)
- Alt orta Stamina Barı (`.hud-stamina-wrap`): **`bottom: 164px; left: 50%; transform: translateX(-50%); width: 144px; height: 5px;`** — alttaki HP/silah/banner ile `0 px` çakışma, üstteki nişangahtan `250px+` mesafe!

---

## 7. Ekran 6, 7 & 8 — 5 sn Ölüm Ekranı, `Tab` Skor Tablosu ve `ESC` Ayarlar Menüsü

- **5 sn Ölüm Ekranı (`DeathOverlay`)**: Güncel `v0.3` silah değerlerini (`8×10 · 4/24`, `17 · 30/90`, `11 · 32/96`) ve tüm `CombatSourceId` kaynaklarını (`Bıçak`, `El Bombası` dahil) gösterir.
- **`Tab` Skor Tablosu (`ScoreboardOverlay`)**: `4v4` uyumlu iki takım sütunu korunur (isteğe bağlı olarak `Hasar` sütunu eklenmeden hızlı bakış sadeliği korunur; detaylı `K/D` ve `Hasar` maç sonu genel tablosunda öne çıkarılır).
- **`ESC` Menüsü (`EscSettingsModal`)**: Sürüm rozeti `[v0.3]`, Host vs Non-Host/Poligon `Lobiye Dön` davranışı ve Poligon 3 ana silah seçicisi (`WEAPONS` v0.3 değerleriyle) korunur.

---

## 8. Ekran 9 — "Son Vuruş" Uzatması ve Maç Sonu MVP + Genel Tablo Ekranı (`MatchEndOverlay`, `#12`)

### 8.1 Masaüstü & Tablet Yerleşim İskeleti (`max-width: 720px`)

```text
+----------------------------------------------------------------------------------+
|                           ★ KIRMIZI TAKIM KAZANDI ★                              |
|                              [ SON VURUŞ İLE ZAFER ]*                            |
|                                   25   —   19                                    |
|                            Maç Süresi: 03:42 · 4v4                               |
|                                                                                  |
|  +============================================================================+  |
|  |▌ [👑 MAÇIN MVP'Sİ]                           ÖLDÜRME   ÖLME    K/D   HASAR |  |
|  |▌ Kaptan_99  [● Kırmızı Takım] (Sen)            14       5     2.80   1.640 |  |
|  +============================================================================+  |
|    ^ Altın sol şerit (#FBBF24) + sıcak altın ışıltılı MVP Vurgu Kartı            |
|                                                                                  |
|  +----------------------------------------------------------------------------+  |
|  |  # | Takım    | Oyuncu                     | Öldürme | Ölme |  K/D | Hasar | Ping  |
|  |----+----------+----------------------------+---------+------+------+-------+-------|
|  | 01 | ■ Kırm.  | [MVP] 👑 Kaptan_99 (Sen)   |      14 |    5 | 2.80 |  1640 | 22 ms |
|  | 02 | ■ Mavi   | Mert_07                    |      11 |    7 | 1.57 |  1310 | 31 ms |
|  | 03 | ■ Kırm.  | Zeynep                     |       7 |    6 | 1.17 |   890 | 45 ms |
|  | 04 | ■ Mavi   | Ege                        |       5 |    8 | 0.63 |   640 | 28 ms |
|  | 05 | ■ Kırm.  | Arda                       |       4 |    8 | 0.50 |   510 | 64 ms |
|  +----------------------------------------------------------------------------+  |
|                                                                                  |
|  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]             |
|                                                                                  |
|  [ Odadan Çık ]                                    [ ↻ Tekrar Oyna (Lobiye Dön) ]|
+----------------------------------------------------------------------------------+
```

### 8.2 MVP Kartı ve Genel Tablo Kuralları

1. **MVP Vurgu Kartı (`.match-end-mvp-card`, `ended.mvp !== null` ise)**:
   - **Görsel Kimlik**: Sol kenar `4px solid #FBBF24` (`--mvp-gold`), çerçeve `1.5px solid rgba(251, 191, 36, 0.56)`, arka plan `linear-gradient(135deg, rgba(251, 191, 36, 0.16) 0%, rgba(38, 33, 33, 0.92) 58%, rgba(218, 70, 62, 0.10) 100%)`, gölge `0 0 24px rgba(251, 191, 36, 0.14)`.
   - **Sol Blok**: Altın taç/yıldız ikonlu **`MAÇIN MVP'Sİ`** rozeti (`#FDE68A` metin, `rgba(251, 191, 36, 0.20)` dolgu, `11px 800`), oyuncu adı (`20px 700 --text-primary`), takım rozeti (`Kırmızı Takım` / `Mavi Takım`) ve yerel oyuncuysa `(Sen)` etiketi.
   - **Sağ 4 Metrik Kutusu (`.mvp-metrics`)**: `Öldürme` (`#FDE68A`), `Ölme` (`#FAF7F5`), `K/D` (`kdRatio.toFixed(2)`, `>= 1.0` ise `#4ADE80` aksi `#D8D0CE`), `Hasar` (`damageDealt` tam sayı, `#FF9A94`), tümü `--font-mono` `tabular-nums`.
   - `ended.mvp === null` (ör. tüm oyuncular maç bitmeden ayrıldıysa): MVP kartı render edilmez, yalnızca kazanan takım ve boş/mevcut tablo gösterilir.
2. **Genel Sıralama Tablosu (`.match-end-table-wrap`)**:
   - Sunucudan gelen `ended.stats` zaten deterministik genel sıradadır: `1) kills DESC`, `2) damageDealt DESC`, `3) deaths ASC`, `4) winnerTeam`, `5) nickname ASC`.
   - **8 Sütun**: `#` (1-tabanlı sıra; `1` için altın `#FBBF24` bold), `Takım` (`team-dot` + kısa takım adı `Kırm.` / `Mavi` veya renkli nokta + `aria-label`), `Oyuncu` (varsa altın **`MVP`** mikro rozeti `#1B1612` on `#FBBF24`, varsa Host `CrownIcon`, oyuncu adı, yerel oyuncuysa `(Sen)`), `Öldürme`, `Ölme`, `K/D` (`kdRatio.toFixed(2)`), `Hasar` (`damageDealt`), `Ping` (`{ping} ms`, renk kodlu).
   - **Satır Vurgusu**:
     - MVP satırı (`.is-mvp`): `background: var(--mvp-gold-row)`, ilk hücre `box-shadow: inset 3px 0 0 var(--mvp-gold)`.
     - Yerel oyuncu satırı (`.is-self`): `background: rgba(218, 70, 62, 0.14)`, ilk hücre `box-shadow: inset 3px 0 0 var(--accent-primary)` (hem MVP hem `(Sen)` ise altın kenarlık korunur).
3. **Responsive Taşmasız Kurallar (`1280×800`, `1024×768`, `390×844`)**:
   - **Masaüstü (`1280×800`) & Tablet (`1024×768`)**: `.modal-card.match-end` (`max-width: 720px`), `max-height: calc(100vh - 32px)`. Tüm 8 sütun yatay kaydırmasız tek bakışta sığar (`4v4` 8 satır kaydırmasız/temiz sığar).
   - **Telefon (`390×844`, `@media (max-width: 600px)`)**:
     - Modal `max-height: calc(100vh - 20px)`; `.modal-body` `overflow-y: auto; padding: 14px; gap: 12px;`.
     - `.match-end-mvp-card` dikey yığına döner (`flex-direction: column`); `.mvp-metrics` `2×2` ızgara (`grid-template-columns: repeat(2, minmax(0, 1fr))`) olur.
     - `.match-end-table-wrap` yatay kaydırmalı güvenlik kalkanı alır (`overflow-x: auto; -webkit-overflow-scrolling: touch;`), hücre dolguları `6px 5px`, yazı `11.5px` ve `white-space: nowrap` olur → ekrandan taşma veya sütun ezilmesi **sıfır**.
4. **AFK Host & Aksiyonlar**: 15 sn AFK Host geri sayımı, `Odadan Çık` ve Host için `Tekrar Oyna (Lobiye Dön)` butonları korunur.
