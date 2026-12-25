# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.8.0`)

Bu belge `breakshooter v0.8.0` (**Faz 1: Gerçekçi Modern FPS Menü, Lobi ve Silah Kartları Yenilemesi**) kapsamındaki ekranların yerleşimini, gerçek 3D AVM statik arka planlı (`frontend/public/avm-hero-bg.webp`) koyu modern karbon temayı (`#DA463E` kırmızı vurgu), üst çubuktan açılan `"Nasıl Oynanır"` karbon modalını (`HowToPlayModal`), karbon Bekleme Lobisi ve Cephanelik `WeaponCardGrid` yapısını, ayrıca **Faz 1'de değişmeden korunan oyun içi katmanları** (`MatchHud`, `TabletTouchControls`, `DeployOverlay` / `DeathOverlay` dış kabuğu, `EscSettingsModal`, `ScoreboardOverlay`, `MatchEndOverlay` ve Poligon üst barı) geliştiricilerin uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.8.0`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.8.0 + 3D AVM Karbon + Canlı Çevrimiçi Sayaç] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    HOME -->|Üst Çubuk: Nasıl Oynanır| HTP[Nasıl Oynanır Karbon Modalı · Tüm Kontroller & Kısayollar]
    HTP -->|Kapat / Esc| HOME

    INV[Davet Linki /room/:code · Karbon Geçiş Kartı] -->|Nick yok| QN[Hızlı Kullanıcı Adı Karbon Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · 3D AVM Sakin Perde + Karbon Takım/Sohbet + Cephanelik Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · Faz 1'de Korunan Oyun İçi HUD & Bar]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Karbon Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Karbon Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi / Karbon Hata Kartı]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · Korunan Kabuk + Cephanelik Silah Kartları · 3 sn Koruma]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Korunan v0.7.4 HUD · C Eğil Toggle · Arkaplansız + & Şırınga E · 4 Slot]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|E Tuşu · Can < 100 · Hak 1| HEAL[0.60 sn 1P Can İğnesi Animasyonu · +30 HP · Yeşil Parıltı]
    HEAL --> MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet]
    FALL -->|0.75 sn Tamamlandı| DEATH[Ölüm Ekranı · Korunan Kabuk + Cephanelik Silah Kartları · 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Ana Silah + M1911 7/21 + 3 sn Koruma + 1 Bomba + 1 Can İğnesi]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Korunan Pixel-Art Oyun İçi Skor Tablosu · 4v4]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[Korunan ESC Duraklama / Ayarlar Menüsü · v0.8.0]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Korunan Pixel-Art Maç Sonu · Altın MVP + Yan Yana Kırmızı/Mavi Tablolar]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (3D AVM Sahneli Modern Karbon FPS · `v0.8.0` #1, #2, #3)

Ana ekran (`.app-shell.carbon-shell.carbon-shell--home`) arka planda gerçek 3D AVM haritasından yakalanmış statik **`/avm-hero-bg.webp`** görselini ve koyu karbon vinyet katmanını taşır. Kullanıcı onayıyla sabit `HowToPlayCard` ana sayfa sağ sütunundan kaldırılıp üst çubuktaki **`"Nasıl Oynanır"`** butonundan açılan karbon modal pencereye (`HowToPlayModal`) taşınır; böylece sağ ve alt-orta alanda 3D AVM atrium fıskiyesi ve koridorları nefes alır. Açık Odalar sıfır-Poligon kuralını korur.

### 2.1 Masaüstü Yerleşim İskeleti (`1280×800`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`, `align-items: start`)

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ breakshooter▪ [v0.8.0]     [● Bağlı · 22 ms] [👥 12 çevrimiçi] [? Nasıl Oynanır] [🔊] ║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║  ▒▒▒ Arka Plan: Gerçek 3D AVM Statik Görseli (/avm-hero-bg.webp) + Koyu Karbon Vinyet  ║
║                                                                                        ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓     ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ║
║  ┃▓▓▓▓▓▓▓▓▓ 2px #DA463E ▓▓▓▓▓▓▓▓▓▓▓┃     ┃▓▓▓ 2px taktik üst vurgu ─────────────────┃  ║
║  ┃ OYUNCU KİMLİĞİ                  ┃     ┃ AÇIK ODALAR (3)  [Tümü][Bekliyor][Şifresiz] ┃
║  ┃ 3D Pixel-Art AVM arenasına gir. ┃     ┃──────────────────────────────────────────┃  ║
║  ┃                                 ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ Kullanıcı Adı              9/16 ┃     ┃ │ AVM Kapışma #1 [4v4][25 Öld] 6/8     │ ┃  ║
║  ┃ [ Kaptan_99                   ] ┃     ┃ │ #A7K9P2 · Host: Kaptan  Bekl [Katıl] │ ┃  ║
║  ┃ 2–16 karakter · kaydedildi      ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃                                 ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ HIZLI MAÇ      Uygun açık oda ┃     ┃ │ Gece Derbisi 🔒 [2v2][5 dk] 3/4      │ ┃  ║
║  ┃ ▌ [1v1][●2v2][3v3][4v4]         ┃     ┃ │ #M4P8Q1 · Host: Mert    Bekl [Katıl] │ ┃  ║
║  ┃ ▌ [     ⚡ Hızlı Maç          ] ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃ ▌  (#DA463E güçlü parıltılı CTA)┃     ┃  (Yarı saydam buzlu karbon, blur 12px)   ┃  ║
║  ┃                                 ┃     ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ║
║  ┃ [       + Lobi Oluştur        ] ┃                                                   ║
║  ┃ [     🎯 Poligon Antrenman    ] ┃       ░░░  NEFES ALAN 3D AVM SAHNE VİTRİNİ  ░░░   ║
║  ┃                                 ┃       ░  (Atrium fıskiyesi, mağaza vitrinleri  ░   ║
║  ┃ ----------- veya -------------- ┃       ░   ve LED tavan derinliği belirgin)     ░   ║
║  ┃ Oda Kodu ile Katıl              ┃                                                   ║
║  ┃ [ A7K9P2            ] [ Katıl ] ┃       (Sabit Nasıl Oynanır kartı kaldırıldı →     ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛        üst çubukta "? Nasıl Oynanır" modalı)      ║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

### 2.2 Ana Sayfa Üst Çubuğu (`.top-header-right`, `v0.8.0` #3)

- **Konum & Sıra (soldan sağa)**:
  1. Bağlantı/ping rozeti (`Bağlı · X ms` / `Bağlanıyor...` / `Çevrimdışı`)
  2. **Canlı çevrimiçi sayaç** (`.badge-online`, yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken: `<UsersIcon size={12} className="badge-online-icon" />` + `{onlineCount} çevrimiçi`, `title` & `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`; bağlantıda yoksa veya `disconnect` anında gizlenir)
  3. **`"Nasıl Oynanır"` modal tetikleyicisi** (`.btn-how-to-play`, `<HelpCircleIcon size={14} />` + `Nasıl Oynanır`, `aria-haspopup="dialog"`, `aria-expanded={howToPlayOpen}`)
  4. **Ses aç/kapa butonu** (`.icon-btn`, `36×36 px`, telefonda `30×30 px`)
- **Responsive Doğrulama**:
  - `1280×800` & `1024×768`: tek satır yapışkan buzlu karbon çubuk (`height: 60px`), 4 öğe sağda tek satırda hizalı.
  - `390×844` (`<= 600px`): `flex-wrap: wrap` + kompakt rozetler (`24px` yüksek, `10.5px`) + `30px` yüksek `"Nasıl Oynanır"` butonu ve `30×30` ses ikonu ile **`0 px` yatay taşma**.

### 2.3 "Nasıl Oynanır" Karbon Modal Penceresi (`HowToPlayModal`, `v0.8.0` #3)

Ana sayfadaki sabit kart yerine üst çubuktaki `"Nasıl Oynanır"` butonundan açılan karbon modal pencere (`Modal`, `variant="carbon"`, `size="wide"`, `max-width: 640px`, üst `2px #DA463E` aksan, `Esc` / backdrop / `×` / `Anladım` ile kapanır ve odağı tetikleyici butona döndürür):

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 2px #DA463E aksan ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┃
┃  Nasıl Oynanır                       Kontroller ve kısayollar  [×] ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃  ┌───────────────────────────┐  ┌────────────────────────────────┐ ┃
┃  │ Hareket       [W][A][S][D]│  │ Yürü  (-%30 yavaş)     [Shift] │ ┃
┃  ├───────────────────────────┤  ├────────────────────────────────┤ ┃
┃  │ Zıpla (Havada dağılım)    │  │ Eğil (C aç/kapa ·              │ ┃
┃  │                   [Space] │  │  Ctrl basılı tut)   [C]/[Ctrl] │ ┃
┃  ├───────────────────────────┤  ├────────────────────────────────┤ ┃
┃  │ Ateş / Vur / At           │  │ Yakınlaştır (1.10x–1.25x ·     │ ┃
┃  │ Her doğuşta 1 bomba [Sol] │  │  -%20 hareket hızı)  [Sağ Tık] │ ┃
┃  ├───────────────────────────┤  ├────────────────────────────────┤ ┃
┃  │ Ekipman Değiştir          │  │ Şarjör (Yedek mermi sınırlı)   │ ┃
┃  │ Silah/M1911/Bıçak/Bomba   │  │                            [R] │ ┃
┃  │                  [Scroll] │  │                                │ ┃
┃  └───────────────────────────┘  └────────────────────────────────┘ ┃
┃  ┌───────────────────────────────────────────────────────────────┐ ┃
┃  │▌ Can İğnesi  ·  +30 HP · Her doğuşta 1 kez                [E] │ ┃
┃  └───────────────────────────────────────────────────────────────┘ ┃
┃  ────────────────────────────────────────────────────────────────  ┃
┃  [1][2][3][4] Slot · [Q] Hızlı Geçiş · [Tab] Skor · [F] Tam Ekran  ┃
┃  · [M] Ses · [Esc] Menü                                            ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃                                                        [ Anladım ] ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```

- **Eksiksiz Korunan 9 Kontrol + 6 Kısayol Listesi**:
  1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
  2. **Yürü**: `<kbd>Shift</kbd>` · alt not: `Normal yürüyüşten -%30 yavaş` *(stamina yok; ADS ile uyumlu)*
  3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
  4. **Eğil**: `<kbd>C</kbd> / <kbd>Ctrl</kbd>` · alt not: **`C aç/kapa · Ctrl basılı tut`**
  5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>` · alt not: `Her doğuşta 1 el bombası`
  6. **Yakınlaştır**: `<kbd>Sağ Tık</kbd>` · alt not: `1.10x–1.25x · -%20 hareket hızı`
  7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / M1911 / Bıçak / Bomba`
  8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
  9. **Can İğnesi** (`grid-column: 1 / -1`, sol `3px #4ADE80` zümrüt aksan): `<kbd>E</kbd>` · alt not: **`+30 HP · Her doğuşta 1 kez`**
  - **Alt Kısayol Şeridi**: `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Q</kbd> Hızlı Geçiş` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

### 2.4 Ana Sayfa Responsive Matrisi (`1280×800`, `1024×768`, `390×844`)

| Ekran | Izgara & Boşluk | 3D AVM Görsel Odağı (`object-position`) | `HowToPlayModal` | Yatay Taşma |
| :--- | :--- | :---: | :--- | :---: |
| **Masaüstü (`1280×800`)** | `380px minmax(0, 1fr)`, `gap: 28px`, `padding: 28px 24px 36px`, `align-items: start` | `56% 48%` — sağ alt ve orta alanda nefes alan AVM fıskiyesi | `max-width: 640px`, 2×4 + 1 tam satır | **`0 px`** |
| **Tablet (`1024×768`)** | `356px minmax(0, 1fr)`, `gap: 20px`, `padding: 20px 20px 28px`, `align-items: start` | `55% 46%` — iki sütun yan yana, tüm aksiyonlar katlama üstünde | `max-width: 640px`, 2×4 + 1 tam satır | **`0 px`** |
| **Telefon (`390×844`)** | Tek sütun `1fr`, `gap: 14px`, `padding: 14px 12px 24px` (sol panel üstte, Açık Odalar altta) | `54% 40%` — üst vitrin ve fıskiye görünür | `calc(100vw - 24px)`, tek sütun liste + iç scroll | **`0 px`** |

---

## 3. Ekran 2 & 3 — Karbon Menü Modalları, Oda Geçiş Ekranı, Bekleme Lobisi (`/room/:code`) ve Cephanelik Silah Kartları (`v0.8.0` #3, #4)

### 3.1 Karbon Menü Modalları & `RoomPage` Geçiş Kartı

- **`CreateLobbyModal`** (`1v1–4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`, opsiyonel şifre), **`PasswordPromptModal`** (IP rate limit + hatalı şifre sarsıntısı), **`QuickNicknameModal`** (davet linki akışı) ve **`HowToPlayModal`** ortak koyu karbon modal stilini kullanır (`.carbon-shell .modal-card` / `variant="carbon"`: `rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `rgba(7, 9, 13, 0.78)` + `blur(8px)` arka plan).
- **`RoomPage` Yükleme / Hata Ekranı** (`.carbon-shell--room`): Sakin 3D AVM karbon perdesi üstünde yapışkan karbon `.top-header` ve ortalanmış buzlu karbon durum kartı (`max-width: 440px`, üst `2px #DA463E`).

### 3.2 Bekleme Lobisi (`WaitingLobbyView`, `.carbon-shell--lobby`, `v0.8.0` #4)

Aynı `/avm-hero-bg.webp` sahnesi üzerinde takım listeleri ve sohbetin net okunması için daha sakin koyu karbon perde (`0.82 → 0.66 → 0.88`) kullanılır:

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ [← Çık] breakshooter▪ [v0.8.0] | AVM Kapışma #1 🔒 [4v4][25 Öld]  [#A7K9P2][🔗 Davet][🔊]║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║  ┏━━━━━━━━━━━━━━━━━┓ ┏━━━━━━━━━━━━━┓ ┏━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓ ║
║  ┃▓▓ 3px #DA463E ▓▓┃ ┃▓ 3px gri ▓▓▓┃ ┃▓▓ 3px #3B82F6 ▓▓┃  ┃ SOHBET                  ┃ ║
║  ┃ ■ KIRMIZI   2/4 ┃ ┃ ■ İZLEYİCİ 1┃ ┃ ■ MAVİ      2/4 ┃  ┃─────────────────────────┃ ║
║  ┃─────────────────┃ ┃─────────────┃ ┃─────────────────┃  ┃ (Derin karbon kuyu)     ┃ ║
║  ┃▌Kaptan(Sen)👑22ms┃ ┃ Selin  34ms ┃ ┃ Mert_07    31ms ┃  ┃ Lobiye hoş geldin.      ┃ ║
║  ┃ Sarsılmaz MPT-76┃ ┃ [→Kır][→Mav]┃ ┃ Kwc M11 Uzi     ┃  ┃ Kaptan: Hazır mıyız?    ┃ ║
║  ┃ [Maviye][İzle]  ┃ ┃             ┃ ┃ [Kırmızıya][✕]  ┃  ┃ Mert_07: Başlat!        ┃ ║
║  ┃─────────────────┃ ┃             ┃ ┃─────────────────┃  ┃                         ┃ ║
║  ┃ Zeynep     45ms ┃ ┃             ┃ ┃ Ege        28ms ┃  ┃                         ┃ ║
║  ┃ Beretta DT11    ┃ ┃             ┃ ┃ Sarsılmaz MPT-76┃  ┃                         ┃ ║
║  ┃ [  Boş Slot   ] ┃ ┃             ┃ ┃ [  Boş Slot   ] ┃  ┃─────────────────────────┃ ║
║  ┃ [Bu Takımdasın] ┃ ┃[İzleyici Ol]┃ ┃ [Takım Değiştir]┃  ┃ [ Mesaj yaz...     ][➤] ┃ ║
║  ┗━━━━━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━━━━━┛  ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛ ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓                             ║
║  ┃ BAŞLANGIÇ SİLAHIN     Maç içinde yalnızca ölüm ekranında değiştirilebilir          ║
║  ┃ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐                           ║
║  ┃ │POMPALI TÜFEK   │ │▌TAM OTO [✓SEÇ] │ │HAFİF MAKİNELİ  │  ← #0B0E14 üst bant       ║
║  ┃ │ [  104×39 🔫 ] │ │ [  104×39 🔫 ] │ │ [  104×39 🔫 ] │  ← 54px piksel vitrin     ║
║  ┃ │Beretta DT11    │ │Sarsılmaz MPT-76│ │Kwc M11 Uzi     │  ← #141820 karbon gövde   ║
║  ┃ │Hasar: 8×10     │ │Kafa19·Üst14·A11│ │Kafa16·Üst12·A10│  ← /sn YOK                ║
║  ┃ │Şarjör: 6 / 30  │ │Şarjör: 25 / 125│ │Şarjör: 32 / 160│                           ║
║  ┃ └────────────────┘ └────────────────┘ └────────────────┘                           ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛                             ║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║ Format [1v1][2v2][3v3][●4v4]   Bitiş [10Ö][●25Ö][3dk][5dk]         [ ▶ Maçı Başlat ]  ║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

### 3.3 Modern FPS Cephanelik Silah Kartları (`WeaponCardGrid`) ve Korunan Oyun İçi Overlay'ler (`DeployOverlay` / `DeathOverlay`)

- **`WeaponCardGrid` (`v0.8.0` #4)**: Bekleme Lobisi, `DeployOverlay`, `DeathOverlay` ve Poligon `EscSettingsModal` (`compact`) içinde tek paylaşımlı bileşen olarak yeni modern FPS cephanelik/loadout görünümünü sunar:
  - Koyu karbon gövde (`#141820`), net `#0B0E14` silah tipi üst bandı, `54px` karanlık önizleme vitrininde ortalanmış **`104×39 px` (`8:3`)** `WeaponPixelSprite`, seçili durumda keskin **`#DA463E`** çerçeve + sol `3px` kırmızı üst bant aksanı + kırmızı vitrin arka parıltısı + yüksek kontrastlı **`✓ SEÇİLİ`** rozeti.
  - Kartlarda ateş hızı `/sn` HİÇ gösterilmez; istatistik satırları birebir korunur:
    - **Pompalı Tüfek — Beretta DT11**: `Yakın Mesafe · Yıkıcı` · `Hasar: 8×10 (Saçma)` · **`Şarjör: 6 / 30`** *(kompakt: `8×10 · 6/30`)*
    - **Tam Otomatik Tüfek — Sarsılmaz MPT-76**: `Orta-Uzak · Dengeli` · **`Kafa 19 · Üst 14 · Alt 11`** · **`Şarjör: 25 / 125`** *(kompakt: `19/14/11 · 25/125`)*
    - **Hafif Makineli Tüfek — Kwc M11 Uzi**: alt başlık **`Yakın-Orta · Çok Seri`** · **`Kafa 16 · Üst 12 · Alt 10`** · **`Şarjör: 32 / 160`** *(kompakt: `16/12/10 · 32/160`)*
- **Başlangıç Silahın açıklaması (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
- **Tisaş M1911 sabit yan silahı**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (Kafa 16 · Üst 12 · Alt 10 · 7/21)`** ile başlar (`4.5/sn` mekanik hız korunur, kartta gösterilmez).
- **Oyun İçi `DeployOverlay` & `DeathOverlay` İzolasyonu (`v0.8.0` Faz 1)**: `.combat-overlay` ve `.combat-overlay-card` dış kabuğu (`#332D2D` korunan yüzey) `v0.8.0`'da **değiştirilmez**; içindeki `WeaponCardGrid` (`showHotkeys={true}`) yüksek kontrastla ve taşmasız çalışır. Alt notlar birebir korunur:
  - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.`
  - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`

---

## 4. Ekran 4 — Poligon Antrenman Modu (Oyun İçi Korunan Katman — `v0.8.0` Faz 1'de Değişmez)

### 4.1 Keskin Pixel-Art Poligon Üst Barı (`.hud-poligon-capsule`)

```text
+====================================================================================+
|  POLİGON ANTRENMAN     Yıkılan Hedef: 14     [Kafa -19]                            |
|  [1] Beretta DT11 [2] MPT-76 [3] Kwc M11 Uzi [4] M1911 [5] Bıçak [6] Bomba ×1     |
+====================================================================================+
  ^ border-radius: 0 · 2px #120E0E · üst 3px #67CEFF · Kafa vuruşunda altın etiket
```

- **Bölgesel Vuruş Geri Bildirimi & MPT-76 Yürüyüş Dağılımı (`poligonLastDamageText`, `v0.7.4`)**:
  - `Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve `Tisaş M1911` ile hedef mankenlere yapılan atışlar aynı `classifyPlayerHitZone` + `calculateWeaponDamage` formülüyle hesaplanır ve bölge adını gösterir:
    - Kafa: **`Kafa -19`** / **`Kafa -16`** / **`Kafa -16`** (sırasıyla MPT-76 / UZI / M1911; altın `.hud-poligon-dmg.is-headshot` vurgusu + altın hitmarker + `★ KAFA` kayan hasar + kask tınısı)
    - Üst Gövde: **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -12`**
    - Alt Gövde: **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -10`**
  - Poligon'da `Sarsılmaz MPT-76` ile yürürken `GameEngine.ts` yatay hızı (`Math.hypot(vx, vz)`) `generatePelletDirections`'a aktarır; tek formüllü hedef artısı boşluğu (`gap = Math.max(4, baseGap + spreadPx * 0.85)`, `moveSpread = 25.12 * moveRatio`, `160×160` SVG tuval) eğilip yürümede `~15.5 px`, `Shift` yavaş yürümede `~23.5 px`, tam hızda **`~29.9 px` (`29.85 px`, kabul aralığı `29–31 px`)** olur; ortak fizik `moveSpreadRad: 0.01521` rad (tam hız efektif **`0.02121 rad`**, `20 m`'de **`~42.4 cm`**) uygular.
  - `Beretta DT11`: `8×10` saçma hasarı, **`1.75/sn` atış hızı (`1.4/sn`'den `+%25`)**, `6 / 30` şarjör, `10–23 m` falloff, `1–6` fişek doldurma (örn. `Beretta DT11 -80`).
- **6 Keskin Piksel Seçici Düğme**:
  - **`[1] Beretta DT11`** (`6/30`), **`[2] Sarsılmaz MPT-76`** (`25/125`), **`[3] Kwc M11 Uzi`** (`32/160`): İlgili ana silahı seçip `primary` slota geçer; **ana silah + Tisaş M1911 (`7/21`) cephanesini tam yeniler**, el bombası ve can iğnesi stoğunu değiştirmez.
  - **`[4] M1911`**: `pistol` slotuna geçer (`Tisaş M1911`, **`7/21`**, yarı otomatik `4.5/sn`, **`16 / 12 / 10`** bölgesel hasar, `1.15x` ADS).
  - **`[5] Bıçak`**: `knife` slotuna geçer (`50` hasar).
  - **`[6] Bomba ×1`**: `grenade` slotuna geçer (`30` tam hasar; **`24.5 m/s`** fırlatma, düz atış ilk düşüş **`~17.0 m`**; harcanınca `×0` sönük, patlama bitince `×1` yeniden hazır). Tooltip: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`.
- **Poligon Can Yenileme İğnesi Testi (`v0.7.4`)**:
  - Oyuncu `poligonHealCharges = 1` ile başlar. Poligon'da **`E`** tuşuna (veya tablette `İğne` butonuna) basıldığında can `100` olsa bile `600 ms` 1P şırınga vurma animasyonu, başlangıç/tamamlanma sesleri, sol alt HP üstündeki küçük yeşil `+` + 45° çapraz şırınga + `E` altında minimal `3 px` yeşil ilerleme çizgisi, yeşil köşe parıltısı (`.heal-corner-vignette`) ve yeşil `+` ikonunun `8 px` üstünden yükselen `+30 HP` bildirimi eksiksiz oynar; tamamlandıktan **`2.0 sn`** (`poligonResetDelayMs`) sonra şırınga ve `+` ikonu otomatik tekrar canlı zümrüt hazır duruma döner.
- **Poligon Pointer-Lock İpucu (`GameView.tsx`)**: `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · E can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · 1-3 silah · 4 M1911 · 5 bıçak · 6 bomba · ESC menü`.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Pixel-Art Skor Tabelası, Hasar Vinyeti ve Arkaplansız `+` & Şırınga HUD (Oyun İçi Korunan Katman — `v0.8.0` Faz 1'de Değişmez)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓                                                                              ▓▓▓║ <- Belirgin 4 Köşe Hasar Vinyeti
║▓ [🛡️ Doğuş Koruması 2.4s]    ╔══════╦═══════════╦══════╗    [● 60 FPS | 24 ms]   ▓║    (48% 48% + inset kenar derinliği;
║                              ║▌■ 14 ║   02:18   ║ 12 ■▐║    [⛶ Tam Ekran] [☰ Menü]║     merkez nişangah %100 şeffaf)
║                              ║▌     ║ Hedef: 25 ║     ▐║                          ║
║                              ╚══════╩═══════════╩══════╝  Kaptan [🔫40×15][KAFA]Mert║
║                               ^ 0px keskin pixel-art      Zeynep [💣40×15] → Ege   ║
║                                 skor tabelası (4px gölge)   ^ 40×15 (8:3) silah    ║
║                                         ╭─╮  (damage-arc-svg)  pixel-art ikonu     ║
║                                       ╭──+──╮ ★ KAFA -19  (Altın Kafa Hasarı)      ║
║                                       ╰─────╯ (Altın #FBBF24 · 160×160 tuval)      ║
║   +30 HP  (yeşil + ikonunun 8 px üstünden yükselir)                                ║
║     +     (16×16 yeşil pixel-art +, 2 px boşluk)                   ▄▄▄▄▄▄▄▄        ║
║   ↗💉 E   (56×56 çapraz şırınga + 36px sade E)                    █████████▄       ║
║   ♥ 100 HP                                                         25 / 125        ║
║▓                                                            [1🔫][2🔫][3🔪][4💣×1]▓║
║▓▓▓                                                                 ↕ Scroll     ▓▓▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Üstte yeşil + ve çapraz şırınga + E,    ^ Alt orta: Temiz  ^ Sağ alt: 4 Slot
    altta kutusuz ♥ 100 HP (0 kutu, 0 arkaplan)       (Stamina yok)
```

### 5.2 `v0.7.4` HUD Etkileşim & Durum Kuralları

1. **Sol Alt Dikey Can & Arkaplansız Küçük Yeşil `+` + 45° Çapraz Şırınga HUD'u (`.hud-vitals-cluster`, `.hud-heal-syringe-wrap` & `.hud-heal-slot`, `v0.7.4` #2)**:
   - `.hud-vitals-cluster` dikey düzenlidir (`flex-direction: column; align-items: flex-start; gap: 6px;`): üstte **tamamen arkaplansız, çerçevesiz, kutusuz** `.hud-heal-syringe-wrap` içinde **küçük keskin yeşil pixel-art `+` ikonu** (`PixelPlusGlyph`, `8×8`, `16×16` masaüstü / `14×14` tablet / `12×12` telefon) + **`2 px` boşluk (`0 px` çakışma)** + 45° çapraz `PixelSyringeGlyph` (`56×56` masaüstü / `48×48` tablet / `40×40` telefon) ve hemen sağında şırınganın dikey ortasına hizalı sade **`E`** harfi (`36 / 30 / 26 px`; `[E]` köşeli parantez, kutu, `×1` veya `+30` yok); altında mevcut kutusuz **`♥ 100 HP`**.
   - `4` görsel durum keskin piksel `drop-shadow` / `text-shadow` ile doğrudan sahne üstünde ayrışır:
     - **(a) Hazır + Hasarlı** (`healCharges > 0 && hp < maxHp`): canlı zümrüt yeşil `+` (`#4ADE80`) ve zümrüt serumlu çapraz şırınga + parlak `#FAF7F5` `E` (`hp <= 50` iken ikisinde birden hafif yeşil `drop-shadow` nefesi).
     - **(b) Hazır + 100 HP**: net ama sakin yeşil `+` ve şırınga (`opacity: 0.78`, dış parlama yok).
     - **(c) Uygulanıyor (`600 ms`)**: parlak `#86EFAC` parıltılı `+` ve şırınga + `#86EFAC` `E` + altında arkaplansız/minimal **`3 px`** yeşil ilerleme çizgisi.
     - **(d) Tükendi**: soluk gri `#4A5260` `+` ve çapraz şırınga + soluk gri `E` (`opacity: 0.35`, `grayscale(0.85)`).
   - Çok oyunculuda **`E`** tuşuna basıldığında yalnızca `healCharges > 0 && hp < 100 && !isHealing` (ve canlı, izleyici değil, ölüm/bomba kilidi yok) iken sunucuya `player:heal` gönderilir ve 0 ms gecikmeyle yerel `0.60 sn` 1P şırınga vurma animasyonu + `playHealInjectStart()` başlar. `100 HP` iken iğne boşa harcanmaz.
   - `600 ms` boyunca oyuncu yürüyebilir, eğilebilir ve zıplayabilir; ancak ateş, bıçak, bomba, şarjör doldurma ve slot değişimi kilitlidir (devam eden reload/ADS iptal edilir).
   - `600 ms` tamamlandığında (oyuncu hâlâ canlıysa) `match:heal` (`phase: 'complete'`) gelir: can `+30 HP` (tavan `100 HP`) artar, `playHealComplete()` çalar, **`0.42 sn`** yumuşak yeşil köşe parıltısı (`.heal-corner-vignette`) ve `.hud-vitals-cluster` üst kenarından (`bottom: calc(100% + 8px)` — doğrudan yeşil `+` ikonunun **`8 px` üstünden**, sıfır çakışmayla) yükselen **`+30 HP`** bildirimi görünür. Enjeksiyon bitmeden ölünürse can eklenmez; sonraki doğuşta `healCharges` tekrar **`1`** olur.
   - **Ölçek & Taşmasızlık**: Masaüstü `16×16` `+` + `56×56` şırınga + `36 px E`, tablet `14×14` `+` + `48×48` şırınga + `30 px E`, telefon `12×12` `+` + `40×40` şırınga + `26 px E`. Telefonda toplam slot genişliği `~70 px`, HP bloğu `~112 px`, toplam yükseklik `~86 px` olduğundan sola yaslı blok `390 px` ekranı taşırmaz.
2. **Sağ Üst Kill Feed Büyütülmüş Silah Simgeleri (`v0.7.4` #4)**: `.kill-feed-weapon-icon` her satırda silah adının yerini alır; `Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Tisaş M1911`, bıçak ve bomba için keskin pixel-art sprite kullanılır. **Masaüstü ve tablette `40×15 px`**, **telefonda (`<= 600px`) `32×12 px`** (`64×24` kaynak `8:3` sprite oranı birebir korunur; `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"`, letterbox/gerilme yok). Satır yüksekliği ve hizası korunur; tam silah adı (`Kwc M11 Uzi` dahil) `aria-label` olarak bulunur ve varsa keskin `KAFA` rozeti ikonun hemen sağında kalır.
3. **Belirginleştirilmiş 4 Köşe Hasar Vinyeti (korunur)**:
   - Hasar alındığında ekranın 4 köşesinde **`48% 48%`** elipsler + `inset 0 0 68px` kenar derinliğiyle (`--hud-damage-corner` `0.94`, `--hud-damage-corner-mid` `0.56`) belirgin kırmızı parlama oluşur (`computeDamageCornerPeak`: `11 HP → 0.637`, `14 HP → 0.669`, `19 HP → 0.723`, `30 HP → 0.840`, `45+ HP → 1.000`; sönüm `0.46 / 0.56 / 0.68 sn`); `<= 30 HP` iken `36% 36%` elipslerle `0.20..0.44` nefes ritmi sürer. **Merkez nişangah ve orta ekran `%100` şeffaf kalır**, `damage-arc-svg` (`z-index: 4`) net seçilir.
4. **`C` Eğilme Aç/Kapa (Toggle) & `Ctrl` Basılı Tutma (korunur)**:
   - Masaüstünde `KeyC` (`!e.repeat`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld)`).
   - Ölüm (`startLocalDeathFall` veya canlı->ölü), yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır.
   - Alçak engel altında `C` ile kapatıldığında `canStandUp` kontrolü üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.
   - Çok oyunculu pointer-lock ipucu (`GameView.tsx`): `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · E can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · R şarjör · Tab skor · ESC menü`.
5. **Üst Orta Pixel-Art Skor Tabelası, Silah Dengesi (`v0.7.4`), Kafa Vuruşu, `Shift` Yavaş Yürüme, 4 Slot & Silah Bazlı ADS**:
   - `Beretta DT11` (`1.75/sn`, `+%25`; `6/30`, `1–6` fişek doldurma, `1.10x`), **`Sarsılmaz MPT-76` (`25/125`, `19/14/11`, `9.0/sn`, tam hızda `~29.9 px` [`29.85 px`, `29–31 px`], `moveSpreadRad: 0.01521`, `160×160` nişangah tuvali, `1.25x`)**, `Kwc M11 Uzi` (`32/160`, `16/12/10`, `1.20x`), **`Tisaş M1911` (`7/21`, `16/12/10`, `1.15x`)**, `Bıçak` (`50`), **`El Bombası` (`30`, her doğuşta `1` adet, `24.5 m/s` / `4.1 m/s`, ilk düşüş `~17.0 m`)**, genişletilmiş `DynamicCrosshair`, `Shift` `-%30` yavaş yürüme (stamina barı yok), `evaluateWalkCameraBob`, `3.0s` doğuş koruması ve `0.75 sn` 1P ölüm düşüşü uygulanır.
   - `DeathOverlay` alt notu (`v0.7.4`): `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`
   - Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` kullanılır (**masaüstü & tablet `40×15 px`**, **telefon `32×12 px`**, `8:3` kaynak oranı); tam silah adı (`Kwc M11 Uzi` dahil) `aria-label` olarak korunur ve varsa `KAFA` rozeti ikondan hemen sonra gelir.

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (`1024×768`) & Telefon (`390×844`) (Oyun İçi Korunan Katman — `v0.8.0` Faz 1'de Değişmez)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844`) dokunmatik oyun katmanı kapalı ve `.phone-info-banner` görünürdür.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 2.4s]    ╔═════╦══════════╦═════╗  [📊 Skor]          [60 FPS] [⛶] [☰ Menü]   |
|              ║▌■14 ║  02:18   ║ 12■▐║                  Kaptan [🔫40×15][KAFA] Mert |
|              ╚═════╩══════════╩═════╝                                              |
|                                          +  ★ KAFA -19    (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|     ╭───────╮                                           [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     │  (●)  │  (bottom: 144px · Tam itiş = Normal hız)                             |
|     ╰───────╯   Hafif itiş = Yavaş          [↗💉 İğne ×1] [⬇ Eğil]     (🔥 ATEŞ)   |
|     (20 px dikey boşluk → vitals)              (54×54px)   (54×54px)    (76×76px)  |
|     +                                                  [Silah][M1911][Bıçak][💣×1] |
|   ↗💉 E                                                                            |
|   ♥ 100 HP                                                          ▄▄▄▄▄ 25 / 125 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v0.7.4` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet Sol Alt `+` & Şırınga HUD + Sağ Alt `İğne` Dokunmatik Butonu (`1024×768`)**:
   - Sağ alt `.touch-action-cluster` (`right: 24px; bottom: 150px;`) alt satırındaki **`54×54px`** dokunmatik Can İğnesi butonu (`.touch-btn.touch-btn-sm.touch-btn-heal`) aynen korunur ve aynı 45° çapraz `PixelSyringeGlyph` (`18×18`, `TabletTouchControls.tsx` ile birebir uyumlu) + `×1`/`×0` etiketini gösterir (`aria-label="Can İğnesi (+30 HP)"`).
   - Sol alt `.hud-layer.is-tablet .hud-vitals-cluster` dikey düzenlidir (`left: 24px; bottom: 20px; flex-direction: column; align-items: flex-start; gap: 5px;`): üstte `.hud-heal-syringe-wrap` içinde arkaplansız `14×14` yeşil `+` + `2px` boşluk + `48×48` çapraz şırınga (`48×64px`, `0px` çakışma) + sağında `30px` `E` (`margin-bottom: 9px`), altta `36px` `.hud-pixel-hp-num` (`♥ 100 HP`, `~35px` yüksek).
   - **Çakışmasızlık Hesabı (`1024×768`)**:
     - Alt aksiyon satırı genişliği: `54 + 12 + 54 + 12 + 76 = 208px` (`x = 792..1000`); sol joystick (`x = 28..160`) ile arada **`632 px`** yatay boşluk.
     - Aksiyon kümesi tabanı `bottom: 150px`, 4'lü `.touch-slot-strip` (`bottom: 98px`, `height: 40px` → `98..138`) ile arada **`12 px`** dikey boşluk.
     - Sol alt `.hud-vitals-cluster` toplam yüksekliği **`~104 px`** (`64px` `+`+şırınga + `5px` gap + `35px` HP → `bottom: 20..124px`, `y = 644..748px`). `.touch-joystick` (`left: 28px; bottom: 144px; width: 132px; height: 132px;`, `y = 492..624px`) ile arasında **`20 px` temiz dikey açıklık (`0 px` kapsayıcı veya glif kesişmesi)** bulunur; `.hud-heal-toast` (`bottom: calc(100% + 8px)` = `132px`, `pointer-events: none`) yeşil `+` ikonunun `8 px` üstünden yükselir ve dokunmatik girişi engellemez.
     - **Toplam**: **`0 px` çakışma**.
2. **Tablet `↻ R`, `⊕ Nişan`, `⬇ Eğil` ve Analog Joystick (korunur)**:
   - `↻ R` ve `⊕ Nişan` hem `primary` hem `pistol` slotunda çalışır; `⬇ Eğil` toggle çalışır; sol joystick (`bottom: 144px`, sağ aksiyon kümesiyle ergonomik hizada) otomatik koşu olmadan tam itişte normal hız, hafif itişte analog yavaş hız üretir.
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Ana sayfa üst çubuğu (`Bağlı · X ms` + `{N} çevrimiçi` + `Nasıl Oynanır` + `Ses`) kompakt + `flex-wrap` emniyetiyle `0 px` yatay taşma.
   - Oyun içi HUD: Üst pixel-art skor tabelası `minmax(64px, auto) minmax(90px, auto) minmax(64px, auto)` ortada taşmaz; Kill Feed silah ikonu **`32×12 px`** (`8:3`) net okunur; sol alt `.hud-layer.is-phone .hud-vitals-cluster` (`left: 12px; bottom: 72px; flex-direction: column; gap: 3px;`) üstte `.hud-heal-syringe-wrap` içinde arkaplansız `12×12` yeşil `+` + `2px` boşluk + `40×40` çapraz şırınga (`40×54px`, `0px` çakışma) + `26px` `E`, altta `30px` `♥ 100 HP` (`~112×29px`) — toplam küme **`~112×86px`** (`x = 12..124px`, `bottom: 72..158px`), sağ alt 4'lü `.hud-slot-strip` (`x = 206..378px`) ile **`82 px`** yatay boşluk ve alttaki `.phone-info-banner` (`bottom: 10..58px`) ile **`14 px`** dikey boşluk, `+30 HP` toast `bottom: 166px` (`+` üstü `8px`) — **`0 px` çakışma ve `0 px` yatay taşma**.

---

## 7. Ekran 7 — Oyun İçi Pixel-Art `Tab` Skor Tablosu (`ScoreboardOverlay` — `v0.8.0` Faz 1'de Değişmez)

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

## 8. Ekran 8 & 9 — `ESC` Menüsü ve Yan Yana Takım Tablolu Pixel-Art Maç Sonu (`MatchEndOverlay` — `v0.8.0` Faz 1'de Değişmez)

- **`ESC` Menüsü (`EscSettingsModal`)**: Dış modal kabuğu (`#3E3737`, `.game-stage .modal-card`) ve tüm ayar satırları `v0.8.0` Faz 1'de korunur; sürüm rozeti `APP_VERSION` üzerinden **`[v0.8.0]`** gösterir. Poligon içindeki kompakt 3 ana silah seçici (`WeaponCardGrid compact`, `8×10 · 6/30`, `19/14/11 · 25/125`, `16/12/10 · 32/160` — kartta `/sn` yok) yeni koyu karbon cephanelik kartlarıyla kontrastlı ve taşmasız oturur.

### 8.1 Yan Yana Ayrı Takım Tablolu Pixel-Art Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 960px`, korunur)

```text
╔══════════════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║                              ★ KIRMIZI TAKIM KAZANDI ★                                   ║
║                                [ SON VURUŞ İLE ZAFER ]*                                  ║
║                                      25   —   19                                         ║
║                               Maç Süresi: 03:42 · 4v4                                    ║
║                                                                                          ║
║  ╔════════════════════════════════════════════════════════════════════════════════════╗  ║
║  ║▌ [👑 MAÇIN MVP'Sİ]                             ┌────┐ ┌────┐ ┌────┐ ┌──────┐      ║  ║
║  ║▌ Kaptan_99  [■ Kırmızı Takım] (Sen)            │ 14 │ │  5 │ │2.80│ │ 1640 │      ║  ║
║  ║▌                                               │ÖLD │ │ÖLME│ │ K/D│ │HASAR │      ║  ║
║  ║▌                                               └────┘ └────┘ └────┘ └──────┘      ║  ║
║  ╚════════════════════════════════════════════════════════════════════════════════════╝  ║
║    ^ 0px keskin altın piksel çerçeve (#FBBF24) + 6px sol altın şerit                     ║
║                                                                                          ║
║  ┌──────────────────────────────────────────┐ ┌────────────────────────────────────────┐ ║
║  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ ║
║  │ ■ KIRMIZI TAKIM [KAZANAN]             25 │ │ ■ MAVİ TAKIM                        19 │ ║
║  │──────────────────────────────────────────│ │────────────────────────────────────────│ ║
║  │ #  │ Oyuncu          │Öld.│Ölm.│K/D │Hsr │P│ │ #  │ Oyuncu         │Öld.│Ölm.│K/D │Hsr│P│ ║
║  │────┼─────────────────┼────┼────┼────┼────┼─│ │────┼────────────────┼────┼────┼────┼───┼─│ ║
║  │ 01 │ [MVP]👑Kaptan(S)│ 14 │  5 │2.80│1640│22│ │ 01 │ Mert_07        │ 11 │  7 │1.57│1310│31│ ║
║  │ 02 │ Zeynep          │  7 │  6 │1.17│ 890│45│ │ 02 │ Ege            │  5 │  8 │0.63│ 640│28│ ║
║  │ 03 │ Arda            │  4 │  8 │0.50│ 510│64│ │ 03 │ Deniz          │  3 │ 10 │0.30│ 420│39│ ║
║  └──────────────────────────────────────────┘ └────────────────────────────────────────┘ ║
║   ^ Sol: Kırmızı Takım (7 sütun, Silkscreen #)  ^ Sağ: Mavi Takım (boşsa: "Oyuncu yok")  ║
║                                                                                          ║
║  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]                     ║
║                                                                                          ║
║  [ Odadan Çık ]                                            [ ↻ Tekrar Oyna (Lobiye Dön) ]║
╚══════════════════════════════════════════════════════════════════════════════════════════╝
```

### 8.2 Responsive Taşmasız Doğrulama Matrisi (`MatchEndOverlay`, Faz 1'de Korunur)

| Ekran Boyutu | MVP Kartı | Ayrı Takım Tabloları (`.match-end-teams`, 7 Sütun) | Yatay Taşma |
| :--- | :--- | :--- | :---: |
| **Masaüstü (`1280×800`)** | Yatay (kimlik sol, 4 gömülü piksel metrik kutusu sağ) | `max-width: 960px`; `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı (`~450px`) & Sağ Mavi (`~450px`), 7 sütun (`#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`) kaydırmasız tam sığar | **`0 px`** |
| **Tablet (`1024×768`, `>= 768px`)** | Yatay, `width: min(960px, calc(100vw - 24px))` ortalanır | `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı & Sağ Mavi; 7 kompakt sütun kaydırmasız tam sığar, boş takımda `"Oyuncu yok"` satırı görsel dengeyi korur | **`0 px`** |
| **Telefon (`390×844`, `< 768px`)** | Dikey yığın + `.mvp-metrics` `2×2` keskin piksel ızgara | `grid-template-columns: 1fr` üst üste (önce Kırmızı Takım, altında Mavi Takım); `.match-end-table-wrap` `overflow-x: auto`, `11px`, `padding: 6px 4px`, `white-space: nowrap` — modal ve sayfa dışına taşma yok | **`0 px`** |

- **Sıra Numarası & MVP/Boş Takım Kuralları**:
  - `.scoreboard-table td.num.rank-cell` `font-family: var(--font-pixel)` (`Silkscreen`) ile her takımın kendi içinde `01`, `02`, `03`… sıralamasını çizer (backend'in deterministik sıralaması korunur; `.is-first` `#FBBF24`).
  - Kazanan takım başlığında keskin `0px` **`KAZANAN`** mini piksel etiketi gösterilir.
  - Bir takımda hiç oyuncu kalmadıysa (`teamStats.length === 0`) tablo gövdesinde tek satırlık `<td colSpan={7}>Oyuncu yok</td>` görünür.
