# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.2`)

Bu belge `breakshooter v0.2` kapsamındaki tüm ekranların yerleşimini, etkileşimlerini, durumlarını (boş, yükleniyor, hata, sınır durumlar), minimal kutusuz pixel-art HUD'u ve yalnızca tablet dokunmatik oynanış katmanını geliştiricilerin doğrudan uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.2`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.2] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + 2 Katmanlı Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · Yerel AVM + 12 Hedef Manken]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · En fazla 5 sn Silah Seçimi]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · 3D AVM + Kutusuz Pixel HUD / Tablet Katmanı]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|Ölüm 0 HP| DEATH[5 sn Ölüm + Öldüren + 3 Silah Seçimi]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Tam Şarjör/Yedek + 2 sn Koruma]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Oyun İçi Skor Tablosu · 4v4 Uyumlu]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[ESC Duraklama / Ayarlar Menüsü]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Maç Sonu Ekranı · 15 sn AFK Host Devri]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (Breakball Düzeni · `#DA463E` / `#484141`)

Breakball `HomePage` + `HowToPlayCard` iki sütunlu mimarisiyle birebir hizalanmıştır; `#484141` ana arka plan, `#332D2D` kart yüzeyi ve `#DA463E` ana marka vurgusu korunur. **Sayfa altındaki eski `controls-footer` tamamen kaldırılmıştır.**

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.2]                          [ ● Bağlı · 22 ms ]     [ 🔊 Ses ]  |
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
|  | | [1v1][●2v2][3v3][4v4]       | |   | | 1v1 Düello     [1v1][10 Öld] 2/2   | |  |
|  | | [      ⚡ Hızlı Maç       ] | |   | | #K2T9L5 · Host: Ege   Oyunda [İzle]| |  |
|  | |   (#DA463E Primary CTA)     | |   | +------------------------------------+ |  |
|  | | (Uygun oda yoksa uyarı satırı)|   +----------------------------------------+  |
|  | +-----------------------------+ |                                               |
|  |                                 |   +----------------------------------------+  |
|  | [       + Lobi Oluştur        ] |   | NASIL OYNANIR     Kontroller & kısayol |  |
|  |   (Secondary CTA)               |   |----------------------------------------|  |
|  | [     🎯 Poligon Antrenman    ] |   | Hareket          | Koş (Dayanıklılık)  |  |
|  |   (Info/Training CTA)           |   | [W][A][S][D]     | [Shift]             |  |
|  |                                 |   |------------------+---------------------|  |
|  | ----------- veya -------------- |   | Zıpla (Havada    | Eğil                |  |
|  |                                 |   | nişan genişler)  | [Ctrl] / [C]        |  |
|  | Oda Kodu ile Katıl              |   | [Space]          |                     |  |
|  | [ A7K9P2            ] [ Katıl ] |   |------------------+---------------------|  |
|  |                                 |   | Ateş             | Şarjör              |  |
|  +---------------------------------+   | [Sol Tık]        | [R]                 |  |
|                                        |----------------------------------------|  |
|                                        | [Tab] Skor · [F] Tam Ekran ·           |  |
|                                        | [M] Ses · [Esc] Menü                   |  |
|                                        +----------------------------------------+  |
+------------------------------------------------------------------------------------+
```

### 2.2 Sol Panel (`.identity-card`, `380px`) Bileşen ve Durum Kuralları
1. **Kullanıcı Adı**: `2–16` karakter (`localStorage: breakshooter_nickname`). Geçersizse `Hızlı Maç`, `Lobi Oluştur` ve `Katıl` engellenir, inline `role="alert"` hatası gösterilir ve odak inputa alınır. *(Poligon Antrenman sunucu bağlantısı veya kullanıcı adı beklemeden her zaman açılır.)*
2. **Hızlı Maç Kutusu (`.quick-match-box`, Breakball tarzı, `#DA463E` vurgulu)**:
   - Üst satır: `HIZLI MAÇ` eyebrow + sağda `Uygun açık odaya gir` (`--accent-text`).
   - Kompakt format seçici (`SegmentedControl`): **`1v1 | 2v2 | 3v3 | 4v4`** (varsayılan `2v2`). Format değiştirildiğinde varsa önceki `quickMatchNotice` uyarısı temizlenir.
   - Birincil CTA (`btn-primary btn-lg btn-full`, `#DA463E`): **`⚡ Hızlı Maç`** (istek sırasında spinner + `Eşleşiyor...`).
   - Davranış: Sunucuya `room:quick_match` (`{ nickname, format, weaponId }`) gönderir. Sunucu şifresiz (`!hasPassword`), `waiting` durumunda, seçilen `format`'ta boş yeri olan **en dolu ve en eski** odaya katılır.
   - **Uygun Oda Yoksa (`NO_AVAILABLE_ROOM`)**: Sunucu yeni oda **kurmaz**; kutu içinde hemen buton altında `.quick-match-notice` (`role="status"`, `aria-live="polite"`) uyarısı görünür: **`"{format} için şu an uygun açık oda bulunamadı. Yeni bir lobi oluşturabilirsin."`** (ve isteğe bağlı kısa uyarı tostu).
3. **İkincil Aksiyonlar (`.home-secondary-actions`, dikey `gap: 10px`)**:
   - **`+ Lobi Oluştur`** (`btn-secondary btn-full`): `CreateLobbyModal` açar.
   - **`🎯 Poligon Antrenman`** (`btn-info btn-full`): Sunucusuz yerel 3D AVM poligon ekranını açar. **Eski `"Poligon (Tek Kişilik Test)"` metni siteden tamamen kaldırılmıştır.**
4. **`veya` + Oda Kodu ile Katıl**: 6 karakter monospace input + `Katıl`. Yapıştırılan `/room/A7K9P2` linkinden kodu otomatik ayıklar.

### 2.3 Sağ Sütun (`.home-right-col`) — Açık Odalar + Nasıl Oynanır
1. **Açık Odalar Paneli (`.rooms-panel`)**:
   - Filtreler: `Tümü`, `Bekliyor`, `Şifresiz`.
   - Satır bilgileri: Oda adı, şifreliyse `🔒`, format rozeti (`1v1`/`2v2`/`3v3`/`4v4`), maç bitiş koşulu rozeti (`10 Öld`/`25 Öld`/`3 dk`/`5 dk`), `#KOD`, host adı, kapasite (`6/8`, `tabular-nums`), durum (`Bekliyor` / `Oyunda`) ve `Katıl` / `İzle` butonu.
   - **SIFIR POLİGON KURALI (#9 — Kritik)**:
     - **Boş Durum** (`rooms.length === 0` veya filtre boş): Başlık `"Şu an açık oda yok"` / `"Bu filtreye uygun oda yok"`, açıklama `"İlk lobiyi oluştur ve davet linkini arkadaşlarınla paylaş."` ve **yalnızca `+ Lobi Oluştur` butonu** gösterilir. **Hiçbir Poligon butonu veya Poligon metni yer almaz.**
     - **Bağlantı Hatası / Çevrimdışı Durum**: Başlık `"Sunucuya bağlanılamadı"`, açıklama `"Bağlantı otomatik olarak yeniden deneniyor. İstersen hemen tekrar deneyebilirsin."` ve **yalnızca `Tekrar Dene` butonu** gösterilir. **Hiçbir Poligon butonu veya Poligon metni yer almaz.**
   - **Yükleniyor**: 4 iskelet (shimmer) satır.
2. **Nasıl Oynanır Kartı (`.how-to-play-panel`, Breakball `HowToPlayCard` tarzı, #2)**:
   - Açık Odalar panelinin **hemen altında** yer alır.
   - Başlık: `Nasıl Oynanır` + sağda `Kontroller ve kısayollar`.
   - 2 sütunlu kontrol ızgarası (`.how-to-play-grid`, 6 kart):
     1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
     2. **Koş**: `<kbd>Shift</kbd>` · alt not: `Dayanıklılık harcar`
     3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
     4. **Eğil**: `<kbd>Ctrl</kbd> / <kbd>C</kbd>`
     5. **Ateş**: `<kbd>Sol Tık</kbd>`
     6. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
   - Alt kısayol şeridi (`.how-to-play-shortcuts`):
     - `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`
   - *(Sağ tık yakınlaştırma olmadığı için gösterilmez. Eski `controls-footer` DOM'dan tamamen çıkarılır.)*

---

## 3. Ekran 2 — Lobi Oluştur, Hızlı İsim ve Şifre Modalları

### 3.1 Lobi Oluştur Modalı (`480px`)
- **Maç Formatı (Takım Ölüm Maçı)**: **`[ 1v1 ] [ ● 2v2 ] [ 3v3 ] [ 4v4 ]`** (`4v4 · Toplam 8 oyuncu (Kırmızı vs Mavi)`).
- **Maç Bitiş Koşulu**: `[ 10 Öldürme ] [ ● 25 Öldürme ] [ 3 Dakika ] [ 5 Dakika ]` (varsayılan `25 Öldürme`).
- **Oda Adı** (`2–32` karakter) ve **Oda Şifresi** (isteğe bağlı, yalnızca sunucuya gider).

### 3.2 Katılım ve Oda Hata Matrisi (`v0.2`)

| Hata Kodu | Görünüm | Türkçe Kullanıcı Mesajı |
| :--- | :--- | :--- |
| `NO_AVAILABLE_ROOM` | Hızlı Maç kutusu içinde `.quick-match-notice` + uyarı tostu | `"{format} için uygun açık oda bulunamadı. Yeni lobi oluşturabilirsin."` |
| `INVALID_PASSWORD` | Şifre modalı açık kalır, kırmızı kenarlık + `220ms` sallanma | `"Oda şifresi hatalı, lütfen tekrar dene."` |
| `RATE_LIMITED` | Modal/uyarı bandı (IP tabanlı; yeniden bağlanmayla sıfırlanmaz) | `"Çok fazla hatalı deneme yaptın. Kısa bir süre sonra tekrar dene."` |
| `ROOM_NOT_FOUND` | Modal kapanır, tost + ana ekrana dön | `"Bu oda bulunamadı veya kapatıldı."` |
| `ROOM_FULL` / `TEAM_FULL` | Uyarı tostu / izleyici teklifi | `"Bu takım dolu. Diğer takıma geçebilir veya izleyici olarak katılabilirsin."` |
| `INVALID_NICKNAME` | Input altı inline `role="alert"` | `"Kullanıcı adı 2–16 karakter arasında olmalıdır."` |
| `KICKED` | Ana ekrana yönlendirme + tost | `"Oda yöneticisi tarafından odadan çıkarıldın."` |

---

## 4. Ekran 3 — Bekleme Lobisi (`/room/:code`)

- **Üst Bar**: `[← Çık] breakshooter▪ [v0.2] | Oda Adı 🔒 [4v4] [25 Öld] [#A7K9P2] [🔗 Davet] [🔊]`
- **3 Sütun (Kırmızı `0–4` / İzleyici / Mavi `0–4`)**:
  - `4v4` seçildiğinde her iki takım sütununda 4'er slot taşmasız görüntülenir.
  - Her oyuncu satırında seçili silahın güncel model adı (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`) alt satırda görünür.
  - Host takım/izleyici/kick aksiyonları ve sohbet kuralları korunur.
- **Başlangıç Silahı Seçim Şeridi (İki Katmanlı Siyah Bantlı Kartlar — `WeaponCardGrid`)**:

```text
+---------------------------+ +---------------------------+ +---------------------------+
| ▓▓▓ POMPALI TÜFEK         | | ▓▓▓ TAM OTOMATİK ✓ SEÇİLİ | | ▓▓▓ HAFİF MAKİNELİ TÜFEK  |
+---------------------------+ +---------------------------+ +---------------------------+
| Beretta Superpoze         | | Sarsılmaz MPT-76          | | M11 UZI                   |
| Yakın Mesafe · Yıkıcı     | | Orta-Uzak · Dengeli       | | Çok Seri · +%10 Hız       |
| Hasar: 8×11 · Şarj: 6/24  | | Hasar: 19 · Şarj: 30/90   | | Hasar: 12 · Şarj: 32/128  |
+---------------------------+ +---------------------------+ +---------------------------+
```

- **Host Alt Barı**: `Format [1v1 | 2v2 | 3v3 | 4v4]`, `Bitiş [10 | 25 | 3dk | 5dk]` ve `[ ▶ Maçı Başlat ]` (her iki takımda en az 1 oyuncu şartı).

---

## 5. Ekran 4 — Poligon Antrenman Modu

- **Giriş**: Ana ekrandaki **`Poligon Antrenman`** butonundan sunucusuz anında açılır; oyuncu `POLIGON_SPAWN (0, 0, -13.5)` noktasında doğar.
- **Üst Orta Kapsül**:
  - Başlık: **`POLİGON ANTRENMAN`** (eski `"TEK KİŞİLİK TEST"` metni kaldırılmıştır).
  - Sayaçlar: `Yıkılan Hedef: X` + son vuruş özeti.
  - Silah değiştirme pilleri:
    - **`[1] Beretta Superpoze`** (tooltip: `Pompalı Tüfek`)
    - **`[2] Sarsılmaz MPT-76`** (tooltip: `Tam Otomatik Tüfek`)
    - **`[3] M11 UZI`** (tooltip: `Hafif Makineli Tüfek`)
  - **Tablette**: Bu 3 buton doğrudan **dokunulabilir** (`pointer-events: auto`, `min-height: 40px`) olur.
- **Mermi ve Hasar Kuralları**:
  - Çok oyunculuyla birebir aynı sonlu şarjör + yedek mermi (`6/24`, `30/90`, `32/128`), `0/0` kuru tetik, merkez dairesel reload halkası, havada genişleyen nişangah, koşu dayanıklılığı ve nişangah sağ üstünde kayan hasar sayıları (`-19`, `-88`) çalışır.
  - `1 / 2 / 3` tuşuna basıldığında (veya tablette dokunulduğunda / ESC'de seçildiğinde) — **aynı silah yeniden seçilse bile** — şarjör ve yedek mermi tam yenilenir.
- **Sağ Üst**: Tıklanabilir **Tam Ekran (`F`)** + **Menü** butonları ve açıksa `● 60 FPS | Yerel`.
- **ESC Menüsü**: Poligon silah seçici 3 yeni adla görünür; çıkış butonu **`Lobiye Dön`** (ana sayfaya döner).

---

## 6. Ekran 5 — Maça Hazırlık (`DeployOverlay`) & Canlı Maç Ekranı + Kutusuz Pixel-Art HUD

### 6.1 Maça Hazırlık (`DeployOverlay`, en fazla 5 sn)
- Maç başladığında (veya maça aktif oyuncu olarak girildiğinde) açılır; iki katmanlı siyah bantlı `WeaponCardGrid` (`Pompalı Tüfek -> Beretta Superpoze`, `Tam Otomatik Tüfek -> Sarsılmaz MPT-76`, `Hafif Makineli Tüfek -> M11 UZI`) ve `[1] [2] [3]` kısayollarıyla son kontrol yapılıp **`Maça Gir`** denir.

### 6.2 Tam Ekran Kutusuz Pixel-Art HUD Yerleşim İskeleti (`100vw × 100vh`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ Doğuş Koruması 1.6s]     +---------------------------+  [● 60 FPS | 24 ms]     |
|                              | 🔴 14   02:18   12 🔵     |  [⛶ Tam Ekran] [☰ Menü] |
|                              |       Hedef: 25           |                         |
|                              +---------------------------+  Kaptan [Sarsılmaz MPT-76] Mert
|                                                             Zeynep [Beretta Superpoze] Ege
|                                                                                    |
|                                         ╭─╮  (Hasar Yön Yayı - hasarda)            |
|                                       ╭──+──╮ -19  (Kayan Hasar: sağ üst)          |
|                                       ╰─────╯      (Dairesel Reload Halkası)       |
|                                                                                    |
|                                                                                    |
|                                                                                    |
|                                                                  ▄▄▄▄▄▄▄▄▄▄▄       |
|   ♥ 100                                                        ▄████████████▀▀     |
|   ▓▓▓▓▓▓▓░░░░░  (Yalnızca koşarken/yorgunken)                      30 / 90         |
+------------------------------------------------------------------------------------+
   ^ Arka plansız, kutusuz pixel can + stamina        ^ Arka plansız pixel silah + mermi
```

### 6.3 HUD Öğeleri ve Çakışmasız Yerleşim Kuralları (`v0.2`)

1. **Sağ Üst Kontrol & Telemetri Stack (`.hud-top-right`, `top: 14px; right: 16px;`)**:
   - **Üst Aksiyon Satırı (`.hud-top-bar`, `display: flex; align-items: center; gap: 8px; justify-content: flex-end;`)**:
     - Sol öğe (ayarlardan açıksa): **`● 60 FPS | 24 ms`** kapsülü (`pointer-events: none`, `height: 32px`).
     - Sağ öğeler (`pointer-events: auto`, `--z-hud-controls: 30`):
       - **`⛶`** Kompakt **Tam Ekran** butonu (`height: 32px`, `padding: 0 10px`, masaüstünde `Tam Ekran` + `<kbd>F</kbd>` veya kompakt ikon+etiket; tam ekrandayken aktif vurgu + `Çık`). Tıklandığında veya `F` tuşuna basıldığında Fullscreen API aç/kapa yapar (Pointer Lock bozulmaz veya kullanıcı tıklayınca devam eder).
       - **`☰ Menü`** butonu (`height: 32px`, `padding: 0 10px`, tıklandığında `ESC` Ayarlar Menüsünü açar ve Pointer Lock'u bırakır).
   - **Alt Satır (`margin-top: 8px`) — Canlı Kill Feed**: En fazla **4 satır** (`pointer-events: none`), sağa yaslı; üst satırın **kesinlikle altında** yer aldığı için FPS/Ping ve Tam Ekran/Menü butonlarıyla **asla çakışmaz**.
     - Satır formatı: `[Öldüren] · [Beretta Superpoze | Sarsılmaz MPT-76 | M11 UZI] → [Ölen]`.
2. **Sol Alt — Minimal Kutusuz Pixel Can + Koşullu Dayanıklılık Çizgisi**:
   - **Kutu, arka plan ve çerçeve YOKTUR.**
   - Pixel-art fontlu can sayısı (`100`, `--font-pixel`, `44px`, `--hud-shadow-pixel`). `<= 30 HP` olunca kritik kırmızı (`#FF5A52`) vurgu ve hafif nabız.
   - Hemen altında `5px` ince pixel dayanıklılık (stamina) çizgisi (`width: 112px`):
     - `stamina >= 99.5 && !sprintExhausted` iken **tamamen görünmez** (`opacity: 0`).
     - Koşarken (`Shift`) veya yorgunken (`sprintExhausted === true`) belirir; tamamen bitince `%25` toparlanma eşiğine kadar kırmızı-mercan (`#FF9088`) renkte yanıp söner.
3. **Sağ Alt — Minimal Kutusuz Pixel Silah Görseli + Şarjör / Yedek Sayacı**:
   - **Kutu, arka plan ve çerçeve YOKTUR.**
   - Aktif silaha özel `64×24` (`128×48px`) keskin pixel-art SVG silah görseli (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`) + altında `--font-pixel` **`30 / 90`** sayacı.
   - `ammo === 0 && reserveAmmo === 0` durumunda kırmızı `0 / 0` yanıp söner; tetikte kuru tetik sesi duyulur.
   - Eski sağ alt yatay doldurma çubuğu ve kısayol yazısı **kaldırılmıştır**.
4. **Merkez — Dinamik Nişangah, Kayan Hasar Sayısı, Hitmarker, Dairesel Reload Halkası**:
   - **Dinamik Nişangah**: Zıplayıp havadayken (`!isGrounded`) **`+20 px`** belirgin biçimde genişler (`airSpreadMultiplier` geri bildirimi); inince hızla toparlanır. Sağ tık yakınlaştırma yoktur.
   - **Yumuşak Kayan Hasar Sayısı**: Nişangah merkezinin sağ üstünde (`+18px, -16px`) `-19`, `-12`, `-88` şeklinde belirip `650ms` içinde hafifçe yukarı süzülerek söner (çoklu atışlarda havuz ofsetiyle üst üste binmez).
   - **Merkez Dairesel Şarjör Halkası**: Şarjör doldurma boyunca (`isReloading`) nişangahı saran `48×48px` dairesel SVG halka `0% → 100%` dolar; nişangah bu sırada `%35` opaklığa iner.
   - **Hitmarker & Hasar Yön Yayı**: Beyaz/kırmızı `×` ve `60°` kırmızı saldırı yön yayı korunur.
5. **Üst Orta Skor Tabelası & Sol Üst 2 sn Doğuş Koruması**: Korunur (`4v4` destekli).

---

## 7. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (Yalnızca Tablet, Telefon Hariç)

### 7.1 Kesin Tablet Tespit Kuralı (`isTabletPlayable`)
Dokunmatik oynanış katmanı **yalnızca tablet** cihazlarda açılır; masaüstü PC ve akıllı telefonlarda **kapalıdır**:

```ts
const hasTouch =
  (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
  (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
const shortSide = Math.min(window.innerWidth, window.innerHeight);
const isTabletPlayable = hasTouch && shortSide >= 600;
```

- **Masaüstü (`!hasTouch`)**: Klavye + Fare + Pointer Lock aktif; dokunmatik katman DOM'a render edilmez.
- **Telefon (`hasTouch && shortSide < 600`)**: Dokunmatik oyun katmanı **KESİNLİKLE kapalıdır**; oyun görünümü açılırsa ekran üzerinde sade bir bilgilendirme bandı gösterilebilir (`"breakshooter masaüstü bilgisayar ve tablet ekranları için tasarlanmıştır."`).
- **Tablet (`isTabletPlayable === true`)**:
  - Pointer Lock isteği ve `"Nişan almak için ekrana tıkla"` overlay'i **devre dışı bırakılır**.
  - `touch-action: none` uygulanır (pinch-zoom, sayfa kaydırma, iOS metin seçimi engellenir).

### 7.2 Tablet Yerleşim Krokisi (Yatay Tablet — `1024×768` / `1180×820`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 1.6s]        [🔴 14  02:18  12 🔵]  [📊 Skor]        [60 FPS] [⛶] [☰ Menü]    |
|            (Poligon: [1 Beretta][2 MPT-76][3 UZI])        Kaptan [MPT-76] Mert     |
|                                                                                    |
|                                          +  -19           (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|                                                                                    |
|                                                                  [↻ R]   [⬆ Zıpla] |
|     ╭───────╮                                                                      |
|     │  (●)  │  (Tam ileri ≥ %85 = Otomatik Koş)              [⬇ Eğil]  ( 🔥 ATEŞ ) |
|     ╰───────╯                                                           (76×76px)  |
|   ♥ 100                                                                 ▄▄▄▄▄▄▄    |
|   ▓▓▓▓▓░░                                                               30 / 90    |
+------------------------------------------------------------------------------------+
```

### 7.3 Tablet Kontrol Davranışları (Multi-Touch `pointerId` İzolasyonu)
1. **Sol Sanal Joystick (`left: 28px; bottom: 96px; 132×132px`)**:
   - Sol alt pixel can sayısının (`bottom: 20px`) net biçimde üzerinde yer alır; **sıfır çakışma**.
   - Kendi `pointerId`'sini yakalar (`setPointerCapture`), parmak hareketiyle sürekli `forward ∈ [-1, 1]` ve `strafe ∈ [-1, 1]` üretir.
   - **Otomatik Koşu**: İleri eksen `forward >= 0.85` (ve eğilme kapalıyken) otomatik `sprint = true` gönderilir; joystick üst halkasında ince beyaz/kırmızı koşu oku parlar. Dayanıklılık bitince (`sprintExhausted`) otomatik yürüyüş hızına düşer.
2. **Sağ Dokunmatik Bakış / Nişan Alanı**:
   - Ekranın sağ yarısındaki boş yüzey (butonların altı) ayrı bir `pointerId` ile `dx / dy` → `yaw / pitch` dönüşü üretir (`mouseSensitivity` ayarı ile ölçeklenir).
3. **Sağ Ergonomik Aksiyon Kümesi (`right: 24px; bottom: 96px`)**:
   - Sağ alt pixel silah+mermi göstergesinin (`bottom: 20px`) üstünde yer alır; **sıfır çakışma**.
   - **`Ateş` (`76×76px`, `#DA463E` halka + yarı saydam kırmızı dolgu)**: Basılı tutulduğu sürece sürekli ateş eder (`isFiring = true`) **VE** basılı parmak sürüklendikçe aynı anda `yaw / pitch` nişan çevirmeye devam eder (fire-and-aim).
   - **`Zıpla` (`56×56px`)**: Ateş butonunun üst-sağında (`gap: 14px`); dokunuş anında `jump = true`.
   - **`Eğil` (`56×56px`, Toggle)**: Ateş butonunun sol-altında; dokununca eğilmeyi açar/kapatır, aktifken `#DA463E` kenarlık + `--accent-tint` dolgu gösterir.
   - **`Şarjör (R)` (`56×56px`)**: Ateş butonunun sol-üstünde; dokununca `reload` tetikler, şarjör tam veya `reserveAmmo === 0` ise sönükleşir.
4. **Üst Tablet Aksiyonları (`min-height: 40px`)**:
   - **Skor (`Tab` Toggle)**: Üst skor tabelasının hemen yanında kompakt `📊 Skor` butonu; dokununca skor tablosunu açar, tekrar dokununca kapatır.
   - **Tam Ekran & Menü**: Sağ üstteki butonlar tablette `40×40px+` dokunma hedefine genişler.
   - **Poligon Antrenman Silah Tuşları**: Üst ortadaki `[1] Beretta Superpoze`, `[2] Sarsılmaz MPT-76`, `[3] M11 UZI` kapsülleri tablette doğrudan dokunulabilir buton olarak çalışır.

---

## 8. Ekran 6 — 5 Saniyelik Ölüm ve Silah Seçim Ekranı (`DeathOverlay`)

- Fare kilidi otomatik serbest bırakılır (tablette dokunmatik katman gizlenir, kartlar doğrudan dokunulabilir olur).
- **Öldüren Satırı**: `[Kaptan_99] seni [Tam Otomatik Tüfek · Sarsılmaz MPT-76] ile vurdu.`
- **3 Silah Kartı**: İki katmanlı siyah bantlı `WeaponCardGrid`:
  - `[1] Pompalı Tüfek` -> **`Beretta Superpoze`** · `Hasar: 8×11 · Şarjör: 6 / 24`
  - `[2] Tam Otomatik Tüfek` -> **`Sarsılmaz MPT-76`** · `Hasar: 19 · Şarjör: 30 / 90`
  - `[3] Hafif Makineli Tüfek` -> **`M11 UZI`** · `Hasar: 12 · Şarjör: 32 / 128`
- Alt bilgi: `"Yeniden doğuşta 2 saniye hasar koruması aktif olur; şarjör ve yedek mermi tam yenilenir."`

---

## 9. Ekran 7 — `Tab` Oyun İçi Skor Tablosu

- Masaüstünde `Tab` basılı tutulduğunda, tablette üstteki `Skor` butonuna dokunulduğunda (toggle) açılır.
- `4v4` modunda her iki takımda `4`'er satır (toplam `8` oyuncu) kaydırma gerektirmeden tek bakışta okunur (`max-width: 780px`).
- Sütunlar: `Oyuncu` (canlı `●` / ölü `✕` / yerel satır vurgusu), `K`, `D`, `Ping`.

---

## 10. Ekran 8 — `ESC` Duraklama ve Ayarlar Menüsü (`EscSettingsModal`)

```text
+------------------------------------------------------+
| AYARLAR                                     [v0.2]   |
+------------------------------------------------------+
| Fare / Dokunmatik Hassasiyeti                 1.00   |
| [========●=============================]  0.2 - 3.0  |
|                                                      |
| Ses Düzeyi                          [ 🔊 Açık ] %70  |
| [======================●===============]  0% - 100%  |
|                                                      |
| Grafik Ölçeği                                        |
| [ ● Standart (Net) ]   [ Performans (Maks. FPS) ]    |
|                                                      |
| FPS + Ping Göstergesi                      [ ● Açık ]|
|                                                      |
| (Poligon'daysa: 3 Yeni Silah Hızlı Seçici)           |
+------------------------------------------------------+
| [ Odadan Çık ]*  [ Lobiye Dön ]   [ ▶ Oyuna Dön ]   |
+------------------------------------------------------+
  * "Odadan Çık" yalnızca çok oyunculu maçta Host için ek ikincil butondur.
```

### 10.1 `Lobiye Dön` Rol Bazlı Davranış Matrisi (#13)

| Mod / Oyuncu Rolü | Alt Aksiyon Butonları | `Lobiye Dön` Davranışı |
| :--- | :--- | :--- |
| **Çok Oyunculu — Host** (`playing` / `overtime` / `finished`) | **`Odadan Çık`** (`Danger`) · **`Lobiye Dön`** (`Secondary`) · **`Oyuna Dön`** (`Primary`, `#DA463E`) | Sunucuya `match:return_lobby` gönderir; maç sonlandırılıp **odadaki tüm oyuncular** mevcut takım ve ayarlarla Bekleme Lobisine döner. `Odadan Çık` ise yalnızca host'un odadan ayrılıp Ana Sayfaya dönmesini sağlar (host devri çalışır). |
| **Çok Oyunculu — Host Olmayan Oyuncu** | **`Lobiye Dön`** (`Danger/Secondary`) · **`Oyuna Dön`** (`Primary`, `#DA463E`) | `room:leave` çağırır ve oyuncuyu **Ana Lobiye (Ana Sayfaya `/`)** döndürür. |
| **Poligon Antrenman** | **`Lobiye Dön`** (`Secondary/Danger`) · **`Oyuna Dön`** (`Primary`, `#DA463E`) | Yerel poligonu kapatır ve **Ana Sayfaya (`/`)** döndürür. |

- Poligon'da ESC içindeki silah seçici yeni model adlarını gösterir (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`, üstte tip etiketi veya net iki katmanlı mini kartlarla).

---

## 11. Ekran 9 — "Son Vuruş" Uzatması ve Maç Sonu Ekranı (`MatchEndOverlay`)

- **Son Vuruş**: Süre bazlı maçta `00:00` anında skor eşitse üst orta kronometre **`SON VURUŞ`** rozetine döner, `1.8 sn` sarı-kırmızı duyuru belirir ve ilk öldürmeyi alan takım anında kazanır.
- **Maç Sonu Ekranı (`600px` modal, `4v4` 8 oyunculu tablo uyumlu)**:
  - Kazanan takım başlığı (`★ KIRMIZI TAKIM KAZANDI ★` / `★ MAVİ TAKIM KAZANDI ★`), varsa `SON VURUŞ İLE ZAFER` rozeti, skor, süre ve format (`4v4`).
  - Tüm oyuncuların `Takım | Oyuncu | K | D | Ping` tablosu (yüksek `K`, eşitlikte düşük `D` sıralı).
  - **15 sn AFK Host Otomatik Devir Bilgisi (QA #2)**:
    - Maç bittiğinde sunucu `15 sn` AFK zamanlayıcısı başlatır (`afkHostTimeoutSeconds = 15`).
    - Host için: **`Tekrar Oyna (Lobiye Dön)`** (`Primary`, `#DA463E`) butonu aktiftir; altında/yanında küçük not: `"15 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer."`
    - Host olmayanlar için: `"Host yeni maç için lobiye dönmediğinde yetki 15 sn içinde otomatik devredilir."` (canlı kalan saniye gösterimi opsiyonel/önerilir). Odada başka oyuncu yoksa 15 sn sonunda oda otomatik `waiting` Bekleme Lobisine döner.
  - **Odadan Çık (`Secondary`)**: Her oyuncu anında odadan ayrılıp Ana Sayfaya dönebilir.
