# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.4`)

Bu belge `breakshooter v0.4` kapsamındaki tüm ekranların yerleşimini, keskin **pixel-art skor tabelası / `Tab` skor tablosu / Maç Sonu MVP ekranını**, 4 slotlu ekipman (`Ana Silah | Tisaş M1911 | Bıçak | El Bombası`) akışını, maç başına tek kullanımlık el bombası kurallarını, silah bazlı ADS & `-%20` hız davranışını, `3 sn` doğuş korumasını, `0.75 sn` 1P ölüm yere düşme geçişini ve tablet/telefon responsive düzenlerini geliştiricilerin doğrudan uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.4`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.4] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + Ana Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · 12 Hedef + M1911 + Bıçak + 1 Bomba Yenilenmez]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · En fazla 5 sn Ana Silah Seçimi · 3 sn Koruma Bilgisi]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Pixel-Art Skor Tabelası · Silah Bazlı ADS · 4 Slot Scroll]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet]
    FALL -->|0.75 sn Tamamlandı| DEATH[Ölüm + Öldüren/Kaynak + Ana Silah Seçimi · Kalan 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Ana Silah + M1911 7/14 + 3 sn Koruma · Bomba Yenilenmez]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Pixel-Art Oyun İçi Skor Tablosu · 4v4 Uyumlu]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[ESC Duraklama / Ayarlar Menüsü · v0.4]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Pixel-Art Maç Sonu · Altın MVP Kartı + 8 Sütunlu Genel Tablo + 15 sn AFK]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (Breakball Düzeni · `#DA463E` / `#484141`)

Breakball iki sütunlu yerleşimi, sol panel Hızlı Maç (`1v1–4v4`) + Lobi Oluştur + Poligon Antrenman + Oda Kodu ve sağ sütun **sıfır-Poligon** Açık Odalar + altında **Nasıl Oynanır** kartı korunur; `v0.4`'te sürüm rozeti **`v0.4`** ve **Nasıl Oynanır** metinleri güncellenir.

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.4]                          [ ● Bağlı · 22 ms ]     [ 🔊 Ses ]  |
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
|  | [     🎯 Poligon Antrenman    ] |   | Hareket          | Koş                 |  |
|  |                                 |   | [W][A][S][D]     | 3 sn koşu · 10 sn   |  |
|  | ----------- veya -------------- |   |                  | [Shift]             |  |
|  |                                 |   |------------------+---------------------|  |
|  | Oda Kodu ile Katıl              |   | Zıpla            | Eğil                |  |
|  | [ A7K9P2            ] [ Katıl ] |   | Havada dağılım   | [Ctrl] / [C]        |  |
|  +---------------------------------+   | [Space]          |                     |  |
|                                        |------------------+---------------------|  |
|                                        | Ateş / Vur / At  | Yakınlaştır         |  |
|                                        | Bomba maçta 1    | 1.10x–1.25x · -%20  |  |
|                                        | [Sol Tık]        | [Sağ Tık]           |  |
|                                        |------------------+---------------------|  |
|                                        | Ekipman Değiştir | Şarjör              |  |
|                                        | Silah/M1911/Bıç/ | Yedek mermi sınırlı |  |
|                                        | Bomba   [Scroll] | [R]                 |  |
|                                        |----------------------------------------|  |
|                                        | [1][2][3][4] Slot · [Q] Hızlı Geçiş ·  |  |
|                                        | [Tab] Skor · [F] Tam Ekran · [M] Ses · |  |
|                                        | [Esc] Menü                             |  |
|                                        +----------------------------------------+  |
+------------------------------------------------------------------------------------+
```

### 2.2 `HowToPlayCard.tsx` Güncelleme Kuralları (`v0.4`, 2×4 Izgara)

1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
2. **Koş**: `<kbd>Shift</kbd>` · alt not: `3 sn koşu · 10 sn dolum`
3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
4. **Eğil**: `<kbd>Ctrl</kbd> / <kbd>C</kbd>`
5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>` · alt not: **`El bombası maç başına 1 adettir`**
6. **Yakınlaştır**: `<kbd>Sağ Tık</kbd>` · alt not: **`1.10x–1.25x · -%20 hareket hızı`**
7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: **`Silah / M1911 / Bıçak / Bomba`**
8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
- **Alt Kısayol Şeridi (`.how-to-play-shortcuts`)**:
  - `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Q</kbd> Hızlı Geçiş` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

---

## 3. Ekran 2 & 3 — Lobi Modalları, Bekleme Lobisi (`/room/:code`) ve `DeployOverlay`

- Lobi Oluştur (`1v1–4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`, opsiyonel şifre + IP rate limit), 3 sütunlu Bekleme Lobisi ve 2 katmanlı `WeaponCardGrid` (`Beretta 8×10 · 4/24`, `MPT-76 17 · 30/90`, `UZI 11 · 32/96`) korunur.
- **Tisaş M1911 Sabit Yan Silah Bilgisi**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (7/14)`** ile başlar.
- **`DeployOverlay` Alt Notu (`v0.4`)**:
  - `"Doğuşta 3 saniye hasar koruması aktif olur · El bombası maç başına 1 adettir · Canlıyken ana silah değiştirilmez."`

---

## 4. Ekran 4 — Poligon Antrenman Modu (`v0.4`)

### 4.1 Keskin Pixel-Art Poligon Üst Barı (`.hud-poligon-capsule`)

```text
+================================================================================+
|  POLİGON ANTRENMAN     Yıkılan Hedef: 14     Son Vuruş: M1911 -24              |
|  [1] Beretta  [2] MPT-76  [3] M11 UZI  [4] M1911  [5] Bıçak  [6] Bomba ×1      |
+================================================================================+
  ^ border-radius: 0 · 2px #120E0E · üst 3px #67CEFF · 0 4px 0 sert piksel gölge
```

- **6 Keskin Piksel Seçici Düğme**:
  - **`[1] Beretta Superpoze`**, **`[2] Sarsılmaz MPT-76`**, **`[3] M11 UZI`**: İlgili ana silahı seçip `primary` slota geçer; **ana silah + Tisaş M1911 (`7/14`) cephanesini tam yeniler**, ancak el bombasını **yenilemez**.
  - **`[4] M1911`**: `pistol` slotuna geçer (`Tisaş M1911`, `7/14`, yarı otomatik, `24` hasar, `1.15x` ADS).
  - **`[5] Bıçak`**: `knife` slotuna geçer (`50` hasar).
  - **`[6] Bomba ×1`**: `grenade` slotuna geçer (`30` tam hasar).
- **Poligon El Bombası Yenilenmeme Kuralı (`v0.4` #1)**:
  - `GRENADE_CONFIG.poligonRegenSeconds = 0`: Eski `4 sn` geri sayım ve `.hud-slot-regen-bar` / `.hud-slot-regen-text` **tamamen kaldırılır**.
  - Poligon'a girişte `1` el bombası verilir; atılınca `grenades = 0` olur, `[6] Bomba ×0` ve sağ alt Slot 4 (`×0`) sönük/pasif görünür, `Scroll` otomatik atlar.
- **Poligon Fizik Eşitliği**: `stepPlayerPhysics` (silah bazlı ADS `1.10x–1.25x` + `-%20` hız düşüşü + sprint kilidi), TurboDuty 1P fare/sway/bob/draw hissiyatı, Tisaş M1911 `1.35 sn` reload animasyonu/sesi ve `.45` atış sesi birebir çok oyunculu ile aynı çalışır.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Pixel-Art Skor Tabelası ve 4 Slotlu HUD (`v0.4`)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓                                                                                  ▓║ <- 4 Köşe Hasar Vinyeti
║  [🛡️ Doğuş Koruması 2.4s]    ╔══════╦═══════════╦══════╗    [● 60 FPS | 24 ms]    ║    (Ölümde 0.75 sn
║                              ║▌■ 14 ║   02:18   ║ 12 ■▐║    [⛶ Tam Ekran] [☰ Menü]║     koyu kırmızı düşüş)
║                              ║▌     ║ Hedef: 25 ║     ▐║                          ║
║                              ╚══════╩═══════════╩══════╝    Kaptan [M1911] Mert    ║
║                               ^ 0px keskin pixel-art        Zeynep [El Bombası] Ege║
║                                 skor tabelası (4px gölge)                          ║
║                                         ╭─╮  (damage-arc-svg: 60° kırmızı yay)     ║
║                                       ╭──+──╮ -24  (Kayan Hasar: sağ üst)          ║
║                                       ╰─────╯      (CenterReloadRing / ADS dar)    ║
║                                                                                    ║
║                                                                                    ║
║                                                                    ▄▄▄▄▄▄▄▄        ║
║                                                                   █████████▄       ║
║                                                                      7 / 14        ║
║   ♥ 100                             ⚡ ▓▓▓▓▓▓▓▓▓░░░░░        [1🔫][2🔫][3🔪][4💣×1]║
║                                       ↑ %20 eşik                    ↕ Scroll       ║
║▓                                                                                  ▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Sadece can      ^ Alt orta: Stamina Barı         ^ Sağ alt: 4 Slot + M1911
```

### 5.2 `v0.4` HUD Etkileşim & Durum Kuralları

1. **Üst Orta Pixel-Art Skor Tabelası (`.hud-score-capsule`)**:
   - `border-radius: 0`, `2px solid #120E0E`, `2px` iç bevel, `0 4px 0` sert piksel gölge; sol `4px` Kırmızı `#DA463E` kanat + kare piksel rozet + `--font-pixel` skor, orta `#191414` gömülü saat/hedef yuvası, sağ `4px` Mavi `#3B82F6` kanat + kare piksel rozet + `--font-pixel` skor.
   - **`SON VURUŞ` (Overtime)**: Altın piksel çerçeve (`#FBBF24`), orta `#241D14` yuvada `SON VURUŞ` / `İLK ÖLDÜRME KAZANIR` ve altında keskin `0px` piksel `.hud-overtime-banner`.
2. **4 Slotlu Ekipman Döngüsü (`Scroll`, Klavye ve Slot Şeridi)**:
   - **Fare Tekerleği (`wheel`, `85 ms` debounce, `|deltaY| >= 4`)**:
     - Çift yönlü döngü: `primary → pistol → knife → grenade → primary`.
     - `grenades === 0` iken `grenade` slotu otomatik atlanır (`primary → pistol → knife → primary`).
   - **Klavye Kısayolları**:
     - Çok oyunculu maçta: `1` Ana Silah, `2` Tabanca (`Tisaş M1911`), `3` Taktik Bıçak, `4` El Bombası (`grenades === 0` ise geçiş yok), `Q` son iki geçerli slot arası hızlı geçiş.
     - Poligon Antrenman'da: `1 / 2 / 3` ana silah seçimi (`primary` + ana silah ve tabanca cephane yenileme, bomba yenilenmez), `4` Tabanca (`M1911`), `5` Taktik Bıçak, `6` El Bombası, `Q` son iki slot.
   - **Slot Değişimi Yan Etkileri**: `180 ms` hızlı aşağıdan yukarı çekiş (`draw`) animasyonu oynar; aktif şarjör doldurma + `audio.cancelReload()` anında iptal olur; ADS geçişi yeni slota uyarlanır (`knife`/`grenade` ise kapanır).
   - **Tisaş M1911 Yarı Otomatik Kuralı**: `activeSlot === 'pistol'` iken her sol tık basışında **1 net atış** yapar (`4.5/sn`, `~222 ms` aralık); sol tık basılı tutulduğunda otomatik tarama yapmaz. `7/14` şarjör/yedek sayacı sağ altta görünür, `R` ile `1.35 sn` dairesel merkez halka + 1P şarjör animasyonu oynar.
3. **Silah Bazlı Sağ Tık Hold-to-ADS & %20 Hız Düşüşü**:
   - `primary` ve `pistol` slotlarında sağ tık basılıyken (`!isReloading`, `isAlive`):
     - Kamera `~95 ms` içinde hedef FOV'a geçer: `Beretta 68.18° (1.10x)` · `Tisaş M1911 65.22° (1.15x)` · `M11 UZI 62.50° (1.20x)` · `MPT-76 60.00° (1.25x)`.
     - Fare hassasiyeti `1 / activeAdsZoomFactor` oranında yumuşar; nişangah daralır (`pistol` kompakt artı); 1P mouse sway/strafe roll `%70` sönümlenir.
     - Yatay hareket hızı **%20 düşer (`× 0.80`)** ve hızlı koşma devre dışı kalır; stamina dolmaya devam eder (`10/sn`).
4. **3 Saniye Doğuş Koruması**:
   - Sol üst `.hud-spawn-shield` `3.0s → 0.0s` geri sayar; ilk ateş (`primary`/`pistol`), bıçak veya bomba eyleminde anında kapanır.
5. **Ölümde `0.75 sn` 1P Yere Düşme → `DeathOverlay` Geçişi**:
   - Canlı oyuncu öldüğünde (`isAlive: true -> false`, `!awaitingDeploy`) veya `isFatal: true` hasar alındığında:
     - `0.00–0.75 sn` (`prefers-reduced-motion`: `0.35 sn`): Savaş HUD'ı (nişangah, HP, stamina, silah/slot) gizlenir; 1P silah düşer (`0–0.22 sn`), kamera `0.22 m` zemine inip `±62°` (`reduced-motion`: `±15°`) yana devrilir, `0.42 sn` tok düşme sesi çalar, koyu kırmızı `.death-fall-vignette` `0 → 0.55` yükselir.
     - `0.75 sn` sonunda `DeathOverlay` açılır (sunucunun `5.0 sn` yeniden doğuş geri sayımı bu sırada durmadan akmaya devam eder).
   - **Kill Feed & `DeathOverlay` Metinleri**:
     - Kill Feed `M1911` gösterir (`Kaptan [M1911] → Mert`).
     - `DeathOverlay` öldüren satırı: `"[Kaptan_99] seni [Tabanca] Tisaş M1911 ile vurdu."`
     - `DeathOverlay` alt notu: **`"Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah ve Tisaş M1911 cephanesi yenilenir (el bombası maç başına 1 adettir)."`**

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (`1024×768`) & Telefon (`390×844`)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844`) dokunmatik oyun katmanı kapalı ve `.phone-info-banner` görünürdür.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 2.4s]    ╔═════╦══════════╦═════╗  [📊 Skor]          [60 FPS] [⛶] [☰ Menü]   |
|              ║▌■14 ║  02:18   ║ 12■▐║                     Kaptan [M1911] Mert      |
|              ╚═════╩══════════╩═════╝                                              |
|                                          +  -24           (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|                                                                                    |
|                                                         [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     ╭───────╮                                                                      |
|     │  (●)  │  (Tam ileri ≥ %85 = Koş)                        [⬇ Eğil]  ( 🔥 ATEŞ )|
|     ╰───────╯                                                             (76×76px)|
|                                                        [Silah][M1911][Bıçak][💣×1] |
|   ♥ 100                        ⚡ ▓▓▓▓▓▓▓▓▓░░░░░                     ▄▄▄▄▄  7 / 14 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v0.4` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet 4'lü Dokunmatik Slot Şeridi (`.touch-slot-strip`, `right: 24px; bottom: 98px;`)**:
   - `4` buton: `[Silah]`, `[M1911]`, `[Bıçak]`, `[💣 ×1]` (bomba harcanınca `💣 ×0` sönük + `disabled`, geri sayım metni YOK).
   - `min-height: 40px`, `padding: 0 9px`, `gap: 5px`, `font-size: 11.5px`, `border-radius: 0`, `border: 2px solid #120E0E` — toplam genişlik `~265 px` (`x: 735..1000`).
   - Alt orta stamina barı (`x: 424..600`, `bottom: 26px`), sol joystick (`x: 28..160`, `bottom: 112px`), sağ alt silah+sayaç (`bottom: 18px`, `y: 678..750`) ve sağ aksiyon kümesi (`bottom: 150px`) ile **`0 px` çakışma**.
2. **Tablet `↻ R` ve `⊕ Nişan` Güncellemesi**:
   - `canReload` ve `canAds` artık **`activeSlot === 'primary' || activeSlot === 'pistol'`** koşuluyla çalışır (`Tisaş M1911` elindeyken de `↻ R` şarjör doldurur ve `⊕ Nişan` basılı tutularak `1.15x` yakınlaştırır + `-%20` hız uygular).
   - `ATEŞ` tuşu `pistol` slotunda her dokunuşta 1 yarı otomatik atış yapar (fire-and-aim korunur).
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Üst pixel-art skor tabelası `grid-template-columns: minmax(64px, auto) minmax(90px, auto) minmax(64px, auto)` ile ortada taşmadan oturur.
   - Sağ alt `.hud-slot-strip` 4 kompakt öğe (`height: 21px`, `padding: 0 4px`, `gap: 3px`, toplam genişlik `~172px`) ile sol alt HP (`~105px`) arasında `>85px` boşluk bırakır.
   - Alt orta stamina barı (`bottom: 168px`, `width: 144px`) banner + HP + 4'lü slot şeridinin üzerinde `0 px` çakışma ile durur.

---

## 7. Ekran 7 — Oyun İçi Pixel-Art `Tab` Skor Tablosu (`ScoreboardOverlay`)

```text
╔══════════════════════════════════════════════════════════════════════════════════╗
║  AVM Kapışma #1 · 4v4 · 25 Öldürme                             Kalan: 02:18      ║
╠════════════════════════════════════════╦═════════════════════════════════════════╣
║▌▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║▌▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║  ■ KIRMIZI TAKIM                   14  ║  ■ MAVİ TAKIM                       12  ║
║  Oyuncu             K   D  Hasar  Ping ║  Oyuncu              K   D  Hasar  Ping ║
║  ───────────────────────────────────── ║  ────────────────────────────────────── ║
║▌ ■ Kaptan_99 (Sen)  8   3    940  22ms ║  ■ Mert_07           6   4    720  31ms ║
║  ■ Zeynep           4   4    510  45ms ║  ✕ Ege (Doğuyor)     4   5    480  28ms ║
║  ✕ Arda (Doğuyor)   2   5    290  64ms ║  ■ Deniz             2   5    310  39ms ║
╠════════════════════════════════════════╩═════════════════════════════════════════╣
║  İzleyiciler: Selin                                                              ║
╚══════════════════════════════════════════════════════════════════════════════════╝
  ^ 0px keskin piksel çerçeve (#120E0E) · ■ canlı / ✕ ölü piksel simge · Silkscreen skor
```

- `Tab` basılı tutulduğunda (tablette üstteki `[📊 Skor]` toggle ile) açılır; `border-radius: 0`, `2px solid #120E0E`, iç bevel ve `0 6px 0` sert gölge kullanır.
- Canlı oyuncular `#4ADE80` `8×8px` kare piksel (`■`), ölü oyuncular `#FF9088` keskin `✕` ile ayrışır; yerel oyuncu satırında sol `4px` `#DA463E` şerit bulunur.

---

## 8. Ekran 8 & 9 — `ESC` Menüsü ve Pixel-Art Maç Sonu MVP + Genel Tablo (`MatchEndOverlay`)

- **`ESC` Menüsü (`EscSettingsModal`)**: Sürüm rozeti `[v0.4]`, Fare Hassasiyeti, Ses Düzeyi, Grafik Ölçeği, FPS/Ping toggle, Host/Non-Host `Lobiye Dön` akışı ve Poligon 3 ana silah seçici korunur.

### 8.1 Pixel-Art Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 740px`)

```text
╔══════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║                           ★ KIRMIZI TAKIM KAZANDI ★                              ║
║                             [ SON VURUŞ İLE ZAFER ]*                             ║
║                                   25   —   19                                    ║
║                            Maç Süresi: 03:42 · 4v4                               ║
║                                                                                  ║
║  ╔════════════════════════════════════════════════════════════════════════════╗  ║
║  ║▌ [👑 MAÇIN MVP'Sİ]                         ┌────┐ ┌────┐ ┌────┐ ┌──────┐  ║  ║
║  ║▌ Kaptan_99  [■ Kırmızı Takım] (Sen)        │ 14 │ │  5 │ │2.80│ │ 1640 │  ║  ║
║  ║▌                                           │ÖLD │ │ÖLME│ │ K/D│ │HASAR │  ║  ║
║  ║▌                                           └────┘ └────┘ └────┘ └──────┘  ║  ║
║  ╚════════════════════════════════════════════════════════════════════════════╝  ║
║    ^ 0px keskin altın piksel çerçeve (#FBBF24) + 6px sol altın şerit             ║
║                                                                                  ║
║  ┌────────────────────────────────────────────────────────────────────────────┐  ║
║  │  # │ Takım   │ Oyuncu                   │ Öldürme │ Ölme │  K/D │ Hasar │ Ping │
║  │────┼─────────┼──────────────────────────┼─────────┼──────┼──────┼───────┼──────│
║  │ 01 │ ■ Kırm. │ [MVP] 👑 Kaptan_99 (Sen) │      14 │    5 │ 2.80 │  1640 │ 22ms │
║  │ 02 │ ■ Mavi  │ Mert_07                  │      11 │    7 │ 1.57 │  1310 │ 31ms │
║  │ 03 │ ■ Kırm. │ Zeynep                   │       7 │    6 │ 1.17 │   890 │ 45ms │
║  │ 04 │ ■ Mavi  │ Ege                      │       5 │    8 │ 0.63 │   640 │ 28ms │
║  └────────────────────────────────────────────────────────────────────────────┘  ║
║                                                                                  ║
║  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]             ║
║                                                                                  ║
║  [ Odadan Çık ]                                    [ ↻ Tekrar Oyna (Lobiye Dön) ]║
╚══════════════════════════════════════════════════════════════════════════════════╝
```

### 8.2 Responsive Taşmasız Doğrulama Matrisi (`MatchEndOverlay`)

| Ekran Boyutu | MVP Kartı | 8 Sütunlu Genel Tablo | Yatay Taşma |
| :--- | :--- | :--- | :---: |
| **Masaüstü (`1280×800`)** | Yatay (kimlik sol, 4 gömülü piksel metrik kutusu sağ) | 8 sütun yatay kaydırmasız tek bakışta tam sığar (`max-width: 740px`) | **`0 px`** |
| **Tablet (`1024×768`)** | Yatay, `max-width: 740px` ortalanır | 8 sütun yatay kaydırmasız tam sığar (`4v4` 8 oyuncu temiz kaydırma) | **`0 px`** |
| **Telefon (`390×844`)** | Dikey yığın + `.mvp-metrics` `2×2` keskin piksel ızgara | `.match-end-table-wrap` iç yatay kaydırma (`overflow-x: auto`, `11px`, `padding: 6px 4px`, `white-space: nowrap`) — modal ve sayfa dışına taşma yok | **`0 px`** |
