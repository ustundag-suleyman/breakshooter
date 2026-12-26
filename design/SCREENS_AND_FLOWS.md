# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v1.1.0`)

Bu belge `breakshooter v1.1.0` (**Tuş Düzeni `Q` Can İğnesi / `E` Boş**, **AVM `1v1` & `2v2` Formatları**, **`10/25 Öldürme` & `5/10 Dakika` Bitiş Koşulları**, **`Yıkıcı Mod` — Sadece Pompalı** ve **Ana Sayfa Ayarlar Menüsü**) kapsamındaki tüm ekranların yerleşimini tanımlar. Tüm `v1.0.0` (Bot Sistemi) ve `v0.9.0`–`v0.9.1` özellikleri (Faz 2 koyu modern karbon oyun içi katmanlar, tek kaynaklı `Esc` kapanışı, 3 karakterli gerçek 3D AVM statik arka planı `frontend/public/avm-hero-bg.webp`, sol üst oyuncu merkezli dönen kare taktik mini harita `MinimapRadar`, `48×18` / `36×14 px` Kill Feed silah simgeleri, `+%25` normal yürüme ayak sesi, 1 El Bombası ve çekirdek HUD bileşenleri) eksiksiz korunur.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v1.1.0`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v1.1.0 + 3 Karakterli 3D AVM Karbon + Canlı Çevrimiçi Sayaç] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    HOME -->|Üst Çubuk: Nasıl Oynanır| HTP[Nasıl Oynanır Karbon Modalı · Q Can İğnesi & Güncel Kontroller]
    HTP -->|Kapat / Esc| HOME

    HOME -->|Üst Çubuk: Ayarlar| HOMESET[Karbon Ayarlar Modalı · EscSettingsModal mode=home · Hassasiyet/Ses/Grafik/FPS/Tuş Özeti]
    HOMESET -->|Kapat / Esc| HOME

    INV[Davet Linki /room/:code · Karbon Geçiş Kartı] -->|Nick yok| QN[Hızlı Kullanıcı Adı Karbon Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–2v2| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · 3 Karakterli 3D AVM + Karbon Takım/Sohbet + Host Bot & Mod Kontrolleri]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Tek Tık: Botlarla Oyna · 2v2 + Standart/Yıkıcı Mod + Orta| BOTMATCH[room:create_bot_match · Şifresiz Oda + Bot Dolumu]
    BOTMATCH -->|Doğrudan Maça Giriş| DEPLOY[Karbon Maça Hazırlık · WeaponCardGrid · Yıkıcı Modda Yalnızca DT11 · 3 sn Koruma]

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · Karbon Üst Bar + Sol Üst Mini Harita 12 Hedef + Korunan Çekirdek HUD]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Karbon Modalı · 1v1/2v2 · Standart/Yıkıcı Mod · 10Ö/25Ö/5dk/10dk · Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Karbon Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| JOINCHK{Oda Bekliyor mu / Oyunda mı?}
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| JOINCHK
    JOINCHK -->|Bekliyor · Bot varsa 1 bot çıkar| LOBBY
    JOINCHK -->|Oyunda + Bot/Boş yer var| DEPLOY
    JOINCHK -->|Oyunda + Tümü Gerçek Oyuncuyla Dolu| SPEC[Canlı Maç · İzleyici Modu · Bot İzlemede BOT Rozeti]
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi / Karbon Hata Kartı]

    LOBBY -->|Host: + Bot Ekle / Boşları Doldur / Botları Temizle / Mod / Zorluk| LOBBY
    LOBBY -->|Host: Maçı Başlat| DEPLOY
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Sol Üst Kare Mini Harita + Kill Feed BOT + Yıkıcı Modda Slot 1&3 + Q İğne]
    SPEC -->|Bot/Boş yer varsa: Maça Katıl| DEPLOY

    MATCH -->|Q Tuşu · Can < 100 · Hak 1| HEAL[0.60 sn 1P Can İğnesi Animasyonu · +30 HP · Yeşil Parıltı]
    HEAL --> MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet · Mini Harita Gizlenir]
    FALL -->|0.75 sn Tamamlandı| DEATH[Karbon Ölüm Ekranı · Öldüren Bot ise BOT Rozeti · WeaponCardGrid · 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · 3 sn Koruma + 1 Can İğnesi Q + Mod Ekipmanları]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Karbon Cam Skor Tablosu · BOT Rozeti + Ping: BOT · Yıkıcı Mod Rozeti · 1v1/2v2]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[Karbon ESC Ayarlar Menüsü · v1.1.0 · Tek Kaynaklı Esc Kapanışı]
    ESCMENU -->|Oyuna Dön / Tek Esc| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Karbon Maç Sonu · Altın MVP + Yan Yana 7 Sütunlu Tablolar · BOT & Yıkıcı Mod Rozeti]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (3 Karakterli 3D AVM + Ayarlar + Botlarla Oyna & Yıkıcı Mod · `v1.1.0`)

Ana ekran (`.app-shell.carbon-shell.carbon-shell--home`) arka planda oyunun gerçek 3D AVM haritası ve gerçek 3D `CharacterRig` karakterleriyle yakalanmış **3 savaşçılı** statik **`/avm-hero-bg.webp`** görselini (`DESIGN_SYSTEM.md §2.3 B`) ve koyu karbon vinyet katmanını korur. Mevcut yerleşim (kompakt sol `.identity-card`, sağ sütun üstünde ince koyu karbon `.panel.home-utility-bar`, altında uzatılmış `.panel.rooms-panel` ve nefes alan 3 AVM karakteri) hiç bozulmadan üst çubuğa kompakt karbon **`Ayarlar`** butonu (`.btn-settings`) eklenir; AVM formatları **`1v1` / `2v2`** olarak sadeleştirilir ve **`Botlarla Oyna`** kutusuna **`Standart` / `Yıkıcı Mod`** seçicisi eklenir.

### 2.1 Masaüstü Yerleşim İskeleti (`1280×800`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`, `align-items: start`)

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ breakshooter▪ [v1.1.0] [● Bağlı · 22 ms][👥 12 çevrimiçi][? Nasıl Oynanır][⚙ Ayarlar][🔊]║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║  ▒▒▒ Arka Plan: 3 Karakterli 3D AVM Çatışma Görseli (/avm-hero-bg.webp) + Karbon Vinyet║
║                                                                                        ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓     ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ║
║  ┃▓▓▓▓▓▓▓▓▓ 2px #DA463E ▓▓▓▓▓▓▓▓▓▓▓┃     ┃ [+ Lobi Oluştur][🎯 Poligon] │ Oda Kodu  ┃  ║
║  ┃ OYUNCU KİMLİĞİ                  ┃     ┃               [ A7K9P2 ] [Katıl] · ipucu ┃  ║
║  ┃ 3D Pixel-Art AVM arenasına gir. ┃     ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ║
║  ┃                                 ┃      ^ Üstte: İnce koyu karbon .home-utility-bar  ║
║  ┃ Kullanıcı Adı              9/16 ┃     ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ║
║  ┃ [ Kaptan_99                   ] ┃     ┃▓▓▓ 2px taktik üst vurgu ─────────────────┃  ║
║  ┃ 2–16 karakter · kaydedildi      ┃     ┃ AÇIK ODALAR (3)  [Tümü][Bekliyor][Şifresiz] ┃
║  ┃                                 ┃     ┃──────────────────────────────────────────┃  ║
║  ┃ ▌ HIZLI MAÇ      Uygun açık oda ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ [  1v1  ][ ● 2v2  ]           ┃     ┃ │ Kaptan Bot Maçı [2v2][25Ö][Yıkıcı Mod]│ ┃  ║
║  ┃ ▌ [     ⚡ Hızlı Maç          ] ┃     ┃ │ [Orta] #B4M2Q8 · Bot yerine katıl    │ ┃  ║
║  ┃ ▌  (#DA463E kırmızı CTA)        ┃     ┃ │                1+3 BOT/4 Oyunda[Katıl]│ ┃  ║
║  ┃                                 ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃ ▌ BOTLARLA OYNA  Tek tıkla maç  ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ [  1v1  ][ ● 2v2  ]           ┃     ┃ │ AVM Kapışma #1  [2v2][10dk][Zor]     │ ┃  ║
║  ┃ ▌ [●Standart][ Yıkıcı Mod ]     ┃     ┃ │ #A7K9P2 · Host: Mert                 │ ┃  ║
║  ┃ ▌ [Kolay][●Orta][Zor]           ┃     ┃ │                2+2 BOT/4 Bekl [Katıl]│ ┃  ║
║  ┃ ▌ [    🤖 Botlarla Oyna       ] ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃ ▌ Şifresiz açılır · Davetli     ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ arkadaşın bir botun yerini    ┃     ┃ │ Gece Derbisi 🔒 [2v2][5dk] 4/4       │ ┃  ║
║  ┃ ▌ alır.                         ┃     ┃ │ #M4P8Q1 · Host: Ege    Oyunda [İzle] │ ┃  ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛     ┃ └──────────────────────────────────────┘ ┃  ║
║   ^ Kompakt sol panel (.identity-card)   ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ║
║     (Kimlik + Hızlı Maç + Botlarla Oyna   ^ Altında: Uzatılmış .rooms-panel (~+100px)  ║
║      · Yalnızca 1v1/2v2 + Mod seçimi)      (min 290px, max clamp(310, 100vh-410, 400)) ║
║                                           ░░░  NEFES ALAN 3D AVM ÇATIŞMA VİTRİNİ  ░░░  ║
║                                           ░ [🔴MPT-76🔥]  💧Fıskiye   [🔵DT11]      ░  ║
║                                           ░          [🔴Uzi eğilmiş]                ░  ║
║                                           (Sağdaki 3 savaşçı + fıskiye net görünür;    ║
║                                            Yıkıcı Mod rozeti taşma yapmadan oturur)    ║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

### 2.1.1 Tek Tıkla "Botlarla Oyna", `Yıkıcı Mod`, `.home-utility-bar` ve Oda Listesi Etkileşim Kuralları (`v1.1.0`)

- **Kompakt Sol Panel (`.identity-card`)**: Yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `HIZLI MAÇ` (`1v1` / `2v2`, varsayılan `2v2`) ve `BOTLARLA OYNA` kutularını içerir; masaüstünde (`1280×800`) kompakt kalır ve dikey taşma üretmez.
- **"Botlarla Oyna" Kutusu (`.bot-match-box`)**:
  - **Varsayılan Seçimler**: Format **`2v2`** (`1v1` / `2v2`), Oyun Modu **`Standart`** (`Standart` / `Yıkıcı Mod`), Zorluk **`Orta`** (`Kolay` / `Orta` / `Zor`).
  - `Yıkıcı Mod` seçildiğinde seçicinin hemen altında 1 satır kısa alt etiket görünür: `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne`.
  - **Tek Tıkla Akış**: Kullanıcı `Botlarla Oyna` butonuna bastığında `ensureValidNickname()` doğrulanır; `room:create_bot_match` (`{ nickname, format, gameMode, botDifficulty, weaponId }`) gönderilir (`gameMode === 'shotgun_only'` ise sunucu tüm oyuncuları ve botları zorunlu `shotgun` ile başlatır).
  - **Davet & Gerçek Oyuncu Değişimi**: Oyuncu maç içindeyken oda kodunu/linkini arkadaşıyla paylaşabilir (veya `ESC` → `Lobiye Dön` yapabilir); gelen gerçek oyuncu otomatik olarak bir botun yerini alır.
- **Sağ Sütun Yerleşimi (`.home-right-col`: Üstte `.panel.home-utility-bar`, Altında `.panel.rooms-panel`)**:
  - **Üstte (`.panel.home-utility-bar`)**: İnce koyu karbon yatay aksiyon çubuğu **`+ Lobi Oluştur`**, **`Poligon Antrenman`** ve **`Oda Kodu ile Katıl`** (`A7K9P2` + `Katıl` + kısa ipucu/hata) kontrollerini tek çubukta korur.
  - **Altında (`.panel.rooms-panel`)**: `Açık Odalar` paneli önceki haline göre ~`100px` uzatılmış yükseklikle korunur (`min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`; mobilde `max-height: none`).
  - **Masaüstü (`1280×800`)**: Üstteki `.home-utility-bar` tek yatay satırda ve dikeyde ince durur; altındaki `.rooms-panel` daha ferah oda görünümü sunarken 3 karakterli AVM arka planını kapatmaz.
  - **Tablet (`1024×768`) & Telefon (`390×844`)**: `.home-utility-bar` sıfır taşmayla (`0 px`) tablette 2 dengeli satıra, telefonda dikey yığına kırılır; mobilde `.rooms-panel` için `max-height: none` uygulanır.
- **Oda Listesi Bot, `Yıkıcı Mod` & Katılım Kuralları (`.room-row`)**:
  - **`Yıkıcı Mod` Rozeti**: `room.gameMode === 'shotgun_only'` ise `.room-row-meta` içinde format ve bitiş koşulu rozetlerinin hemen yanında kompakt kırmızı-karbon **`.badge-destructive-mode`** (`Yıkıcı Mod`, `title="Yıkıcı Mod · Sadece Pompalı"`) görünür; `Standart` modda rozet gösterilmez.
  - **Kapasite Metni**: `room.botCount > 0` ise `{room.humanCount}+{room.botCount} BOT / {room.maxPlayers}` (ör. `1+3 BOT / 4`, `BOT` kısmı `--carbon-bot-text` `#93DBFF` vurgulu); `room.botCount === 0` ise mevcut sade `{room.playerCount}/{room.maxPlayers}`.
  - **Zorluk Etiketi**: `room.botCount > 0` ise `.badge-bot-diff` (`Kolay` / `Orta` / `Zor`) görünür.
  - **Aktif "Katıl" Garantisi**: `canJoinAsPlayer = room.humanCount < room.maxPlayers`. İçi botlarla dolu bir oda (`playerCount === maxPlayers && botCount > 0`) asla "Dolu" veya pasif görünmez: `canJoinAsPlayer === true` iken birincil kırmızı **`Katıl`** aktiftir; maçtaki botlu odada `Bot yerine katılınabilir` ipucu görünür; yalnızca `room.humanCount >= room.maxPlayers` iken **`İzle`** gösterilir.

### 2.2 Ana Sayfa Üst Çubuğu (`.top-header-right`, `v1.1.0`)

- **Konum & Sıra (soldan sağa)**:
  1. Bağlantı/ping rozeti (`Bağlı · X ms` / `Bağlanıyor...` / `Çevrimdışı`)
  2. **Canlı çevrimiçi sayaç** (`.badge-online`, yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken: `<UsersIcon size={12} />` + `{onlineCount} çevrimiçi`)
  3. **`"Nasıl Oynanır"` modal tetikleyicisi** (`.btn-how-to-play`, `<HelpCircleIcon size={14} />` + `Nasıl Oynanır`)
  4. **`"Ayarlar"` modal tetikleyicisi** (`.btn-settings`, `<SettingsIcon size={14} />` + `Ayarlar`, `aria-haspopup="dialog"`, `aria-expanded={settingsOpen}` — oyun içi ESC menüsüyle birebir aynı `EscSettingsModal` penceresini `mode="home"` ile açar)
  5. **Ses aç/kapa butonu** (`.icon-btn`, `36×36 px`, telefonda `30×30 px`)
- **Responsive Doğrulama**:
  - `1280×800` & `1024×768`: tek satır yapışkan buzlu karbon çubuk (`height: 60px`), 5 öğe sağda tek satırda hizalı (`gap: 8px`); mevcut ana sayfa panel ve 3 karakterli AVM görünümünü hiç bozmaz.
  - `390×844` (`<= 600px`): `flex-wrap: wrap` + kompakt rozetler (`24px` yüksek, `10.5px`) + `30px` yüksek `"Nasıl Oynanır"` ve `"Ayarlar"` butonları + `30×30` ses ikonu ile **`0 px` yatay taşma**.

### 2.3 "Nasıl Oynanır" Karbon Modal Penceresi (`HowToPlayModal`, `v1.1.0`)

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
┃  │▌ Can İğnesi  ·  +30 HP · Her doğuşta 1 kez                [Q] │ ┃
┃  └───────────────────────────────────────────────────────────────┘ ┃
┃  ────────────────────────────────────────────────────────────────  ┃
┃  [1][2][3][4] Slot · [Tab] Skor · [F] Tam Ekran · [M] Ses ·        ┃
┃  [Esc] Menü                                                        ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃                                                        [ Anladım ] ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```

- **Güncel 9 Kontrol + 5 Kısayol Listesi (`v1.1.0`)**:
  1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
  2. **Yürü**: `<kbd>Shift</kbd>` · alt not: `Normal yürüyüşten -%30 yavaş` *(stamina yok; ADS ile uyumlu)*
  3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
  4. **Eğil**: `<kbd>C</kbd> / <kbd>Ctrl</kbd>` · alt not: **`C aç/kapa · Ctrl basılı tut`**
  5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>` · alt not: `Her doğuşta 1 el bombası`
  6. **Yakınlaştır**: `<kbd>Sağ Tık</kbd>` · alt not: `1.10x–1.25x · -%20 hareket hızı`
  7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / M1911 / Bıçak / Bomba`
  8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
  9. **Can İğnesi** (`grid-column: 1 / -1`, sol `3px #4ADE80` zümrüt aksan): **`<kbd>Q</kbd>`** · alt not: **`+30 HP · Her doğuşta 1 kez`** *(eski `E` tuşu boştur)*
  - **Alt Kısayol Şeridi**: `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü` *(eski `[Q] Hızlı Geçiş` tamamen kaldırılmıştır)*
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

### 2.4 Ana Sayfa Responsive Matrisi (`1280×800`, `1024×768`, `390×844` — `v1.1.0`)

| Ekran | Izgara, Üst Çubuk (`Ayarlar`), Kompakt Sol Panel, Sağ Sütun & `.home-utility-bar` | 3 Karakterli 3D AVM Görsel Odağı (`object-position`) | `HowToPlayModal` & `EscSettingsModal (home)` | Yatay Taşma |
| :--- | :--- | :---: | :--- | :---: |
| **Masaüstü (`1280×800`)** | Üst çubukta 5 öğe (`Bağlı`, `çevrimiçi`, `Nasıl Oynanır`, `Ayarlar`, `Ses`) tek satır; `380px minmax(0, 1fr)`, sol panel kompakt (`Kimlik`, `Hızlı Maç 1v1/2v2`, `Botlarla Oyna 1v1/2v2 + Mod + Zorluk`); sağda ince tek satır `.home-utility-bar` + uzatılmış `.rooms-panel` (`[Yıkıcı Mod]` + `1+3 BOT / 4` + `[Katıl]`) | `56% 48%` — fıskiye ve 3 savaşçı (`x = 516 / 737 / 938 px`) kompakt sol panelin sağında, `.home-utility-bar` ve `.rooms-panel` çevresinde nefes alır | `HowToPlay`: `640px`, `Ayarlar`: `default` karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Tablet (`1024×768`)** | Üst çubuk 5 öğe tek satır (`gap: 8px`); `356px minmax(0, 1fr)`; sol panel kompakt; sağda `.home-utility-bar` 2 dengeli satıra kırılır, altında uzatılmış `.rooms-panel` | `55% 46%` — 3 savaşçı (`x = 384 / 597 / 790 px`) sol panel sağında ve katlama üstünde net | `HowToPlay`: `640px`, `Ayarlar`: `default` karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Telefon (`390×844`)** | Üst çubuk `flex-wrap: wrap` (`Nasıl Oynanır` ve `Ayarlar` `30px` yüksek, kırpılmaz); tek sütun `1fr`; üstte kompakt `.identity-card`, altta dikey `.home-utility-bar` + `max-height: none` `.rooms-panel`; oda satırında `[Yıkıcı Mod]` ve meta rozetleri `flex-wrap: wrap` + `[Katıl]` (`min-height: 34px`) | `54% 40%` — ön plan eğilmiş Kırmızı savaşçı (`x = 262 px`) ve fıskiye seçilir | `calc(100vw - 24px)`, tek sütun tuş özeti + iç scroll | **`0 px`** |

---

## 3. Ekran 2 & 3 — Karbon Menü Modalları, Oda Geçiş Ekranı, Bekleme Lobisi (`/room/:code`) ve Karbon Silah Seçim Katmanları (`v1.1.0`)

### 3.1 Karbon Menü Modalları & `RoomPage` Geçiş Kartı

- **`CreateLobbyModal` (`v1.1.0`)**:
  - **Takım Formatı**: yalnızca **`1v1`** ve **`2v2`** (varsayılan `2v2`; `3v3` ve `4v4` AVM'den çıkarılmıştır).
  - **Oyun Modu**: **`Standart`** (varsayılan) ve **`Yıkıcı Mod`** (alt etiket: `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne`).
  - **Maç Bitiş Koşulu**: **`10 Öldürme`**, **`25 Öldürme`** (varsayılan), **`5 Dakika`**, **`10 Dakika`** (`3 Dakika` kaldırılmıştır).
  - **Opsiyonel Şifre**: Mevcut şifre alanı korunur.
  - *(Yol Haritası Notu — `v1.2.0` Büyük Harita: `4v4, 6v6, 8v8` ve `50/75/100 Öldürme, 15/20 Dakika` gelecek büyük haritaya ayrılmıştır; `v1.1.0` UI'da gösterilmez.)*
- **`PasswordPromptModal`**, **`QuickNicknameModal`**, **`HowToPlayModal`** ve Ana Sayfa **`EscSettingsModal` (`mode="home"`)** ortak koyu karbon modal stilini kullanır (`rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `rgba(7, 9, 13, 0.78)` + `blur(8px)` arka plan).
- **`RoomPage` Yükleme / Hata Ekranı** (`.carbon-shell--room`): Sakin 3 karakterli 3D AVM karbon perdesi üstünde yapışkan karbon `.top-header` ve ortalanmış buzlu karbon durum kartı (`max-width: 440px`, üst `2px #DA463E`).

### 3.2 Bekleme Lobisi — Host Bot & `Yıkıcı Mod` Yönetimi (`WaitingLobbyView`, `.carbon-shell--lobby`, `v1.1.0`)

Aynı 3 karakterli `/avm-hero-bg.webp` sahnesi üzerinde takım listeleri ve sohbetin net okunması için sakin koyu karbon perde (`0.82 → 0.66 → 0.88`) kullanılır. `v1.1.0` ile lobi üst başlığında `Yıkıcı Mod` seçiliyse `.badge-destructive-mode` görünür; alt ayar çubuğunda yalnızca **`1v1` / `2v2`**, **`Standart` / `Yıkıcı Mod`**, **`10 Öld` / `25 Öld` / `5 dk` / `10 dk`** ve **`Bot Zorluğu`** yer alır:

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ [← Çık] breakshooter▪ [v1.1.0] | AVM Kapışma #1 [2v2][25 Öld][Yıkıcı Mod][Bot: Orta][#A7K9P2][🔗][🔊]║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓ ║
║  ┃▌ ℹ Gerçek bir oyuncu katıldığında bir bot otomatik   ┃  ┃ SOHBET                  ┃ ║
║  ┃    çıkarılıp yerini bırakır.  [Boşları Doldur][Temizle]┃  ┃─────────────────────────┃ ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┃ (Derin karbon kuyu)     ┃ ║
║  ┏━━━━━━━━━━━━━━━━━┓ ┏━━━━━━━━━━━━━┓ ┏━━━━━━━━━━━━━━━━━┓  ┃ Lobiye hoş geldin.      ┃ ║
║  ┃▓▓ 3px #DA463E ▓▓┃ ┃▓ 3px gri ▓▓▓┃ ┃▓▓ 3px #3B82F6 ▓▓┃  ┃ Kaya (BOT) yerine Ali   ┃ ║
║  ┃ ■ KIRMIZI   2/2 ┃ ┃ ■ İZLEYİCİ 0┃ ┃ ■ MAVİ      2/2 ┃  ┃ odaya katıldı.          ┃ ║
║  ┃─────────────────┃ ┃─────────────┃ ┃─────────────────┃  ┃ Kaptan: Hazır mıyız?    ┃ ║
║  ┃▌Kaptan(Sen)👑22ms┃ ┃ İzleyici   ┃ ┃▌Bora [BOT]      ┃  ┃ Ali: Başlat!            ┃ ║
║  ┃ Beretta DT11    ┃ ┃    yok      ┃ ┃ Beretta DT11    ┃  ┃                         ┃ ║
║  ┃ [Maviye][İzle]  ┃ ┃             ┃ ┃ [Kırmızıya] [✕] ┃  ┃                         ┃ ║
║  ┃─────────────────┃ ┃             ┃ ┃─────────────────┃  ┃                         ┃ ║
║  ┃▌Ege [BOT]       ┃ ┃             ┃ ┃▌Mert [BOT]      ┃  ┃                         ┃ ║
║  ┃ Beretta DT11    ┃ ┃             ┃ ┃ Beretta DT11    ┃  ┃                         ┃ ║
║  ┃ [Maviye]    [✕] ┃ ┃             ┃ ┃ [Kırmızıya] [✕] ┃  ┃                         ┃ ║
║  ┃                 ┃ ┃             ┃ ┃                 ┃  ┃─────────────────────────┃ ║
║  ┃ [Bu Takımdasın] ┃ ┃[İzleyici Ol]┃ ┃ [Takım Değiştir]┃  ┃ [ Mesaj yaz...     ][➤] ┃ ║
║  ┃ [+ Bot Ekle]*   ┃ ┃ (Bot yok)   ┃ ┃ [+ Bot Ekle]*   ┃  ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛ ║
║  ┗━━━━━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━━━━━┛                              ║
║   * Takım doluyken disabled · Bot satırında host tacı, ms ve İzle butonu ASLA olmaz   ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓                             ║
║  ┃ BAŞLANGIÇ SİLAHIN   Yıkıcı Mod: Yalnızca Beretta DT11, Bıçak ve Can İğnesi (Q)     ║
║  ┃ [ ✓ Beretta DT11 ] [ 🔒 Sarsılmaz MPT-76 ] [ 🔒 Kwc M11 Uzi ]                      ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛                             ║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║ Format [1v1][●2v2] Mod [Standart][●Yıkıcı] Bitiş [10Ö][●25Ö][5dk][10dk] Bot [K][●O][Z] [▶ Maçı Başlat]║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

- **Bekleme Lobisi Bot & Mod Kuralları & Responsive Matrisi (`1280×800`, `1024×768`, `390×844`)**:
  - **Bot Satırı (`.player-row.is-bot`)**: İsimde yalnızca temiz Türkçe kısa ad (`Kaya`, `Mert`, `Bora`, `Ege`… — `[BOT]` string tekrarı yok) + yanında `.bot-badge` (`BOT`). Host tacı (`host-badge`) ve `0 ms` ping asla gösterilmez. Host için yalnızca karşı takıma taşıma (`Maviye Al` / `Kırmızıya Al`) ve **tek tık `×`** kaldırma (`lobby:remove_bot`, onay çubuğu olmadan) gösterilir; `İzle` butonu botlarda gizlidir.
  - **Host vs Non-Host Görünümü**: Host olmayan oyuncular bilgilendirme notunu ve salt okunur `Oyun Modu` (`.badge-destructive-mode` / `Standart`) + `Bot Zorluğu` (`.badge-bot-diff`) rozetlerini görür; `+ Bot Ekle`, `Boşları Doldur`, `Botları Temizle` ve alt çubuk ayar seçicileri yalnızca Host'a aktiftir.
  - **Responsive**:
    - `1280×800` & `1024×768`: `.lobby-bot-toolbar` tek satır (sol bilgi notu, sağ 2 host butonu); `.lobby-footer` içindeki `Format`, `Mod`, `Bitiş` ve `Bot Zorluğu` `flex-wrap: wrap; gap: 10px 14px;` ile `Maçı Başlat` CTA'sıyla çakışmadan oturur.
    - `390×844`: `.lobby-bot-toolbar` dikey yığın; takım sütunları tek sütun üst üste (`Kırmızı` → `İzleyici` → `Mavi`), `.team-col-foot` butonları tam genişlik (`gap: 6px`), `.lobby-footer` 4 ayar grubu alt alta + tam genişlik `Maçı Başlat` → **`0 px` yatay taşma**.

### 3.3 Cephanelik Silah Kartları (`WeaponCardGrid`) ve Karbon `DeployOverlay` / `DeathOverlay` (`v1.1.0`)

- **`WeaponCardGrid` (`v0.9.0` Hover Cilalamalı)**: Bekleme Lobisi, `DeployOverlay`, `DeathOverlay` ve Poligon `EscSettingsModal` (`compact`) içinde tek paylaşımlı bileşen olarak koyu karbon cephanelik görünümünü sunar:
  - Koyu karbon gövde (`#141820`), net `#0B0E14` silah tipi üst bandı, `54px` (`390px` telefonda overlay içi `40px`) karanlık önizleme vitrininde ortalanmış **`104×39 px` (`8:3`)** `WeaponPixelSprite`, seçili durumda keskin **`#DA463E`** çerçeve + sol `3px` kırmızı üst bant aksanı + kırmızı vitrin arka parıltısı + **`✓ SEÇİLİ`** rozeti.
  - **Hover Cilalaması**: Seçili kart üzerine gelindiğinde (`.weapon-card.selected:hover:not(:disabled)`) kenarlık geçici griye dönmez, `#DA463E` kırmızı çerçeve ve kırmızı üst gövde parıltısı korunur.
  - Kartlarda ateş hızı `/sn` HİÇ gösterilmez; istatistik satırları birebir korunur (`Beretta DT11 8×10 · 6/30`, `Sarsılmaz MPT-76 Kafa 19 · Üst 14 · Alt 11 · 25/125`, `Kwc M11 Uzi Yakın-Orta · Çok Seri · Kafa 16 · Üst 12 · Alt 10 · 32/160`).
- **Başlangıç Silahın açıklaması (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
- **Tisaş M1911 sabit yan silahı**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (Kafa 16 · Üst 12 · Alt 10 · 7/21)`** ile başlar.
- **Karbon `DeployOverlay` & `DeathOverlay` (`v0.9.0` Faz 2)**:
  - Eski `#332D2D` / `18px` yuvarlak kabuk yerine koyu karbon dış çerçeve (`rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `--carbon-backdrop` + `blur(8px)`) gelir; `DeathOverlay`'de ince üst kırmızı ambiyans yıkanması ve derin karbon bilgi şeridi (`.combat-info-bar`) bulunur.
  - İçlerindeki karbon `WeaponCardGrid` (`showHotkeys={true}`) ile tek parça cephanelik paneli oluştururlar; `390×844` telefonda `max-height: calc(100dvh - 20px)`, `overflow-y: auto`, kompakt `40px` silah vitrini ve tam genişlik `Maça Gir` CTA'sı ile **`0 px` yatay taşma** sağlanır.
  - **`DeathOverlay` Öldüren Bot Satırı (`v1.0.0`)**: `lastDeath.killerIsBot === true` iken `.combat-killer-line` içinde öldüren adının hemen yanında `.bot-badge` (`BOT`) gösterilir: **`Kaya`** `[BOT]` **`seni [Tam Otomatik Tüfek] Sarsılmaz MPT-76 ile vurdu.`** `[KAFA]`.
  - **`Yıkıcı Mod` (`gameMode === 'shotgun_only'`, `v1.1.0`)**: `Beretta DT11` otomatik seçili ve aktif olur; `Sarsılmaz MPT-76` ve `Kwc M11 Uzi` kartları kilitli/devre dışı görünür (`disabled`, `aria-disabled="true"`, `opacity: 0.36`, `grayscale(0.75)`, `Kilitli` rozeti); tüm oyuncular ve botlar zorunlu `Beretta DT11` ile oynar.
  - Alt notlar (`v1.1.0`):
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([Q] +30 HP) verilir · Canlıyken ana silah değiştirilmez.` *(Yıkıcı Mod'da: `Yıkıcı Mod · Yalnızca Beretta DT11, Taktik Bıçak ve 1 can iğnesi ([Q] +30 HP) aktiftir.`)*
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] +30 HP) yenilenir.` *(Yıkıcı Mod'da: `Yeniden doğuşta 3 saniye hasar koruması, Beretta DT11 cephanesi ve 1 can iğnesi ([Q] +30 HP) yenilenir.`)*

---

## 4. Ekran 4 — Poligon Antrenman Modu (Karbon Üst Bar & Mini Harita Hedefleri · `v0.9.0`)

### 4.1 Karbon Poligon Üst Barı (`.hud-poligon-capsule`) ve Sol Üst Mini Harita (`12` Hedef)

```text
┌─────────┐             ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
│ ┏━━K━━┓ │             ┃▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 2px #67CEFF taktik şerit ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┃
│ ┃ •  •┃ │             ┃  POLİGON ANTRENMAN     Yıkılan Hedef: 14     [Kafa -19]            ┃
│ ┃  ▲  ┃ │             ┃  [1] Beretta DT11 [2] MPT-76 [3] Kwc M11 Uzi [4] M1911 [5] Bıçak   ┃
│ ┃•   •┃ │             ┃                                                        [6] Bomba ×1┃
│ ┗━━━━━┛ │             ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
└─────────┘               ^ 6px karbon cam (rgba(14,17,24,0.90)) · 4px karbon [1]-[6] düğmeler
 ^ 168×168 kare mini harita (ayakta olan 12 Poligon hedefi altın #FBBF24 nokta olarak görünür;
   yıkılınca gizlenir, 3.0 sn sonra dikilince geri gelir; 1280px'de 212 px yatay boşluk)
```

- **Poligon Mini Harita Davranışı (`v0.9.0` #3)**:
  - Oyuncu `POLIGON_SPAWN` `(0, 0, -13.5, yaw = Math.PI)` noktasında başlar; sol üst `.hud-top-left` içindeki kare `MinimapRadar` (`168×168` masaüstü, `140×140` tablet, `96×96` telefon `top: 156px`) oyuncuyu merkezde yukarıya bakar hâlde tutar ve `12` `POLIGON_TARGETS` hedef mankeninden **ayakta/canlı olanları** altın `#FBBF24` hedef noktası olarak gösterir. Manken yıkıldığında radardan gizlenir, `3.0 sn` sonra yeniden dikilince geri gelir. Poligon'da fırlatılan el bombası patladığında `1.2 sn` turuncu dalga halkası görünür.
- **Karbon Poligon Üst Barı & `[1]-[6]` Düğmeleri (`v0.9.0` #1)**:
  - `rgba(14, 17, 24, 0.90)` koyu karbon cam, `1px` keskin kenarlık, üst `2px #67CEFF`, `6px` köşe; `[1]-[6]` düğmeleri `#1B202B` karbon zemin, `4px` köşe, aktif düğme `#DA463E` kırmızı aksanlı.
- **Bölgesel Vuruş Geri Bildirimi & MPT-76 Yürüyüş Dağılımı (`poligonLastDamageText`, korunur)**:
  - `Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve `Tisaş M1911` ile hedef mankenlere yapılan atışlar aynı `classifyPlayerHitZone` + `calculateWeaponDamage` formülüyle hesaplanır ve bölge adını gösterir:
    - Kafa: **`Kafa -19`** / **`Kafa -16`** / **`Kafa -16`** (altın `.hud-poligon-dmg.is-headshot` vurgusu + altın hitmarker + `★ KAFA` kayan hasar + kask tınısı)
    - Üst Gövde: **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -12`**
    - Alt Gövde: **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -10`**
  - Poligon'da `Sarsılmaz MPT-76` yürüyüş dağılımı (`moveSpreadRad: 0.01521`, tam hız `~29.9 px` / `160×160` nişangâh), `Beretta DT11` (`8×10`, `1.75/sn`, `6/30`), 6 ekipman düğmesi (`[1]–[6]`) ve Can İğnesi (**`Q`**, `600 ms`, `2.0 sn` reset) çalışır (`E` tuşu boştur).
- **Poligon Pointer-Lock Karbon Kartı (`GameView.tsx`)**: Karbon `.pointer-lock-card` üzerinde ipucu (`v1.1.0`): `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · 1-3 silah · 4 M1911 · 5 bıçak · 6 bomba · ESC menü`.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Sol Üst Kare Taktik Mini Harita, Bot Rozetleri ve Korunan Çekirdek HUD (`v1.1.0`)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓                                                                              ▓▓▓║ <- 4 Köşe Hasar Vinyeti (Korunur)
║▓ ┌──────────────┐            ╔══════╦═══════════╦══════╗    [● 60 FPS | 24 ms]   ▓║
║  │ ┏━━━━K━━━━━┓ │            ║▌■ 14 ║   02:18   ║ 12 ■▐║    [⛶ Tam Ekran] [☰ Menü]║
║  │ ┃  •   (🔴)┃ │            ║▌     ║ Hedef: 25 ║     ▐║                          ║
║  │ ┃    ╲▲╱   ┃ │            ╚══════╩═══════════╩══════╝Kaptan[🔫48×18][KAFA]Kaya[BOT]
║  │ ┃  ▪       ┃ │             ^ 0px keskin pixel-art    Bora[BOT][💣48×18] → Ege  ║
║  │ ┗━━━━━━━━━━┛ │               skor kapsülü (Korunur)   ^ 48×18 ikon + mikro BOT ║
║  │ ▌🛡️ Koruma2.4s│                      ╭─╮  (damage-arc)  (390px: 0 px çakışma)  ║
║  └──────────────┘                     ╭──+──╮ ★ KAFA -19                          ║
║  ^ .hud-top-left:                     ╰─────╯ (160×160 nişangâh — Korunur)        ║
║    168×168 kare mini harita                                                       ║
║    (botlar aynı radar kuralında)                                                  ║
║   +30 HP  (yeşil + ikonunun 8 px üstünden yükselir)    [▌ Kaya (BOT) yerine Ali  ]║
║     +     (16×16 yeşil pixel-art +, 2 px boşluk)       [▌ maça katıldı. (Toast)  ]║
║   ↗💉 Q   (56×56 çapraz şırınga + 36px sade Q)                    ▄▄▄▄▄▄▄▄        ║
║   ♥ 100 HP                                                       █████████▄       ║
║▓           [▌ İzleyici Modu · İzlenen: Kaya [BOT]  [Maça Katıl]]  25 / 125        ▓║
║▓            ^ Yalnızca izleyici modunda altta karbon çubuk  [1🔫][2🔫][3🔪][4💣×1]▓║
║▓▓▓                                                 (Yıkıcı Mod: [1🔫][3🔪]) ↕Scr ▓▓▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Q Can İğnesi + HP                   ^ Alt orta: İzleyici çubuğu ^ Sağ alt: Slot Şeridi
```

### 5.2 Sol Üst Kare Taktik Mini Harita (`MinimapRadar`) Akış & Taktik Kuralları (`v0.9.0` #3)

1. **Oyuncu Merkezli Dönen Radar**:
   - Yerel oyuncu (İzleyici modunda izlenen oyuncu) karenin tam merkezindedir ve daima **yukarıya** (`-Y`) bakar; `AVM_MAP_COLLIDERS` (dış duvarlar, bölme duvarları, sütunlar, orta/alçak siperler, merkez fıskiye, Kırmızı/Mavi spawn bölge tonları) oyuncunun `(x, z, yaw)` değerine göre gerçek zamanlı döner.
   - Karenin iç kenarında dönen küçük **`K`** (Kuzey / `-Z`) işareti bulunur; merkezden kenara sabit **`20 m`** (`RADAR_CONFIG.rangeMeters = 20`) kapsanır.
2. **Ateş Edince Göster Taktik Görünürlüğü**:
   - **Merkez (Oyuncu)**: Yüksek kontrastlı beyaz yön oku/üçgeni + hafif yarı saydam `90°` bakış konisi (FOV konisi).
   - **Takım Arkadaşları (Canlı)**: Her zaman takım renginde (`#FF5A52` / `#60A5FA`) nokta olarak görünür.
   - **Düşmanlar**: Varsayılan olarak **GİZLİDİR**. Ateşli silah (`primary` / `pistol`) ile ateş ettiklerinde (`match:shot`) son ateş konumunda parlak düşman sinyali (blip + ilk `650 ms` genişleyen nabız halkası) belirir ve **`2.5 sn`** (`RADAR_CONFIG.enemyRevealDurationMs = 2500`) boyunca kademeli sönümlenerek kaybolur (düşman ölürse aktif pini temizlenir). Ateş konumu `20 m` menzil dışındaysa karenin kenarına kenetlenen küçük yön üçgeni gösterilir.
   - **Bomba Patlaması (`1.2 sn`)**: `match:grenade:explode` anında patlama noktasında `1.2 sn` (`RADAR_CONFIG.grenadePingDurationMs = 1200`) genişleyen turuncu dalga halkası (`#FB923C`) oynar.
   - **İzleyici Modu**: İzlenen oyuncu merkezdedir ve her iki takımın tüm canlı oyuncuları takım renkleriyle sürekli görünür.
   - **Gizlenme**: `DeployOverlay`, `DeathOverlay`, `0.75 sn` 1P ölüm düşüşü (`deathFallActive`), `ScoreboardOverlay`, `EscSettingsModal`, `MatchEndOverlay` açıkken veya `< 360 px` çok kısa pencerede gizlenir.
3. **Sol Üst Çakışmasızlık (`.hud-top-left` + `.hud-spawn-shield`)**:
   - Mevcut `3.0 sn` Doğuş Koruması (`.hud-spawn-shield`) artık bağımsız köşe öğesi yerine `.hud-top-left` içinde mini haritanın hemen altında (`8 px` masaüstü, `6 px` tablet/telefon boşlukla) koyu karbon stilde konumlanır.
4. **Çekirdek HUD Etkileşim & Durum Kuralları (`v1.0.0` — Korunan `v0.9.1` Temeli + Bot Rozetleri)**:
   - Sağ üst Kill Feed silah simgesi `48×18` / `36×14 px` ölçüsü ve `v1.0.0` kompakt `BOT` rozetiyle birlikte çalışır; diğer tüm çekirdek HUD davranışları ve ölçüleri bozulmadan korunur:

1. **Sol Alt Dikey Can & Arkaplansız Küçük Yeşil `+` + 45° Çapraz Şırınga HUD'u (`.hud-vitals-cluster`, `.hud-heal-syringe-wrap` & `.hud-heal-slot`, `v1.1.0` `Q` Tuşu)**:
   - `.hud-vitals-cluster` dikey düzenlidir (`flex-direction: column; align-items: flex-start; gap: 6px;`): üstte **tamamen arkaplansız, çerçevesiz, kutusuz** `.hud-heal-syringe-wrap` içinde **küçük keskin yeşil pixel-art `+` ikonu** (`PixelPlusGlyph`, `8×8`, `16×16` masaüstü / `14×14` tablet / `12×12` telefon) + **`2 px` boşluk (`0 px` çakışma)** + 45° çapraz `PixelSyringeGlyph` (`56×56` masaüstü / `48×48` tablet / `40×40` telefon) ve hemen sağında şırınganın dikey ortasına hizalı sade **`Q`** harfi (`36 / 30 / 26 px`; `[Q]` köşeli parantez, kutu, `×1` veya `+30` yok; `E` tuşu boştur); altında mevcut kutusuz **`♥ 100 HP`**.
   - `4` görsel durum keskin piksel `drop-shadow` / `text-shadow` ile doğrudan sahne üstünde ayrışır:
     - **(a) Hazır + Hasarlı** (`healCharges > 0 && hp < maxHp`): canlı zümrüt yeşil `+` (`#4ADE80`) ve zümrüt serumlu çapraz şırınga + parlak `#FAF7F5` `Q` (`hp <= 50` iken ikisinde birden hafif yeşil `drop-shadow` nefesi).
     - **(b) Hazır + 100 HP**: net ama sakin yeşil `+` ve şırınga (`opacity: 0.78`, dış parlama yok).
     - **(c) Uygulanıyor (`600 ms`)**: parlak `#86EFAC` parıltılı `+` ve şırınga + `#86EFAC` `Q` + altında arkaplansız/minimal **`3 px`** yeşil ilerleme çizgisi.
     - **(d) Tükendi**: soluk gri `#4A5260` `+` ve çapraz şırınga + soluk gri `Q` (`opacity: 0.35`, `grayscale(0.85)`).
   - Çok oyunculuda **`Q`** tuşuna basıldığında yalnızca `healCharges > 0 && hp < 100 && !isHealing` (ve canlı, izleyici değil, ölüm/bomba kilidi yok) iken sunucuya `player:heal` gönderilir ve 0 ms gecikmeyle yerel `0.60 sn` 1P şırınga vurma animasyonu + `playHealInjectStart()` başlar. `100 HP` iken iğne boşa harcanmaz.
   - `600 ms` boyunca oyuncu yürüyebilir, eğilebilir ve zıplayabilir; ancak ateş, bıçak, bomba, şarjör doldurma ve slot değişimi kilitlidir (devam eden reload/ADS iptal edilir).
   - `600 ms` tamamlandığında (oyuncu hâlâ canlıysa) `match:heal` (`phase: 'complete'`) gelir: can `+30 HP` (tavan `100 HP`) artar, `playHealComplete()` çalar, **`0.42 sn`** yumuşak yeşil köşe parıltısı (`.heal-corner-vignette`) ve `.hud-vitals-cluster` üst kenarından (`bottom: calc(100% + 8px)` — doğrudan yeşil `+` ikonunun **`8 px` üstünden**, sıfır çakışmayla) yükselen **`+30 HP`** bildirimi görünür. Enjeksiyon bitmeden ölünürse can eklenmez; sonraki doğuşta `healCharges` tekrar **`1`** olur.
   - **Ölçek & Taşmasızlık**: Masaüstü `16×16` `+` + `56×56` şırınga + `36 px Q`, tablet `14×14` `+` + `48×48` şırınga + `30 px Q`, telefon `12×12` `+` + `40×40` şırınga + `26 px Q`. Telefonda toplam slot genişliği `~70 px`, HP bloğu `~112 px`, toplam yükseklik `~86 px` olduğundan sola yaslı blok `390 px` ekranı taşırmaz.
2. **Sağ Üst Kill Feed Silah Simgeleri + Kompakt `BOT` Rozeti (`v1.0.0`)**: `.kill-feed-weapon-icon` her satırda silah adının yerini alır; tüm 6 kaynak için keskin pixel-art sprite (`WeaponPixelSprite`) kullanılır. **Masaüstü ve tablette `48×18 px`** (`flex: 0 0 48px`, `WeaponPixelSprite width={48} height={18}`), **telefonda (`<= 600px`) `36×14 px`** (`flex-basis: 36px`) korunur. Öldüren veya ölen bot ise (`killerIsBot` / `victimIsBot`) ilgili ismin hemen sağında `.bot-badge.is-micro` (`BOT`) yer alır. `390×844` telefonda sol üst `96×96` mini harita ile **`0 px` çakışmasızlık** için `.kill-feed` `max-width: calc(100vw - 118px)` ve `.kill-feed-name` `max-width: 72px; overflow: hidden; text-overflow: ellipsis;` korunur.
   - **İzleyici Modu & Maç İçi Sistem Bildirimi (`v1.0.0`)**: İzleyici çubuğu (`.hud-spectator-pill`) karbon stilde sunulur; bot izlenirken adın yanında `.bot-badge` (`İzleyici Modu · İzlenen: Kaya [BOT]`) gösterilir. Maç ortasında boş/botlu takıma geçme imkânı varsa (`canJoinMidMatch`), çubukta kompakt **`Maça Katıl`** aksiyonu sunulur. Bir gerçek oyuncu botun yerine maça katıldığında gelen sistem mesajı (`"Kaya (BOT) yerine Ali maça katıldı."`) canlı maçta oynanışı kapatmayan karbon `info` toast'ı (`3.2 sn`, `pointer-events: none`) olarak görünür.
   - **3D Sahne & Mini Harita Bot Uyumu**: Botlar 3D sahnede ve sol üst `MinimapRadar` üzerinde gerçek oyuncularla birebir aynı görsel dilde çalışır (takım rengi, takım arkadaşı botlarda opsiyonel `BOT` etiketi veya temiz ad, ateş edince `2.5 sn` düşman radar sinyali).
3. **Belirginleştirilmiş 4 Köşe Hasar Vinyeti (korunur)**:
   - Hasar alındığında ekranın 4 köşesinde **`48% 48%`** elipsler + `inset 0 0 68px` kenar derinliğiyle (`--hud-damage-corner` `0.94`, `--hud-damage-corner-mid` `0.56`) belirgin kırmızı parlama oluşur (`computeDamageCornerPeak`: `11 HP → 0.637`, `14 HP → 0.669`, `19 HP → 0.723`, `30 HP → 0.840`, `45+ HP → 1.000`; sönüm `0.46 / 0.56 / 0.68 sn`); `<= 30 HP` iken `36% 36%` elipslerle `0.20..0.44` nefes ritmi sürer. **Merkez nişangah ve orta ekran `%100` şeffaf kalır**, `damage-arc-svg` (`z-index: 4`) net seçilir.
4. **`C` Eğilme Aç/Kapa (Toggle) & `Ctrl` Basılı Tutma (korunur)**:
   - Masaüstünde `KeyC` (`!e.repeat`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld)`).
   - Ölüm (`startLocalDeathFall` veya canlı->ölü), yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır.
   - Alçak engel altında `C` ile kapatıldığında `canStandUp` kontrolü üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.
   - Çok oyunculu pointer-lock ipucu (`GameView.tsx`, `v1.1.0`): `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · R şarjör · Tab skor · ESC menü`.
5. **Üst Orta Pixel-Art Skor Tabelası, Silah Dengesi, `Yıkıcı Mod` Slot Kısıtlaması & Silah Bazlı ADS**:
   - `Yıkıcı Mod` (`gameMode === 'shotgun_only'`) aktifken sağ alt `.hud-slot-strip` içinde **Slot `2` (Tisaş M1911) ve Slot `4` (El Bombası) gizlenir/kapalı tutulur**; yalnızca Slot `1` (`Beretta DT11`), Slot `3` (`Taktik Bıçak`) ve sol alt Can İğnesi (`Q`) aktiftir.
   - `Beretta DT11` (`1.75/sn`, `+%25`; `6/30`, `1–6` fişek doldurma, `1.10x`), **`Sarsılmaz MPT-76` (`25/125`, `19/14/11`, `9.0/sn`, tam hızda `~29.9 px` [`29.85 px`, `29–31 px`], `moveSpreadRad: 0.01521`, `160×160` nişangah tuvali, `1.25x`)**, `Kwc M11 Uzi` (`32/160`, `16/12/10`, `1.20x`), **`Tisaş M1911` (`7/21`, `16/12/10`, `1.15x`)**, `Bıçak` (`50`), **`El Bombası` (`30`, her doğuşta `1` adet, `24.5 m/s` / `4.1 m/s`, ilk düşüş `~17.0 m`)**, genişletilmiş `DynamicCrosshair`, `Shift` `-%30` yavaş yürüme (stamina barı yok), `evaluateWalkCameraBob`, `3.0s` doğuş koruması ve `0.75 sn` 1P ölüm düşüşü uygulanır.
   - `DeathOverlay` alt notu (`v1.1.0`): `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] +30 HP) yenilenir.` *(Yıkıcı Mod'da: `Yeniden doğuşta 3 saniye hasar koruması, Beretta DT11 cephanesi ve 1 can iğnesi ([Q] +30 HP) yenilenir.`)*
   - Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` kullanılır (**masaüstü & tablet `48×18 px`**, **telefon `36×14 px`**, `v0.9.1`); tam silah adı (`Kwc M11 Uzi` dahil) `aria-label` olarak korunur ve varsa `KAFA` rozeti ikondan hemen sonra gelir.

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış (`1024×768`) & Telefon (`390×844`) — Mini Harita + Karbon Band + `Q` İğne & `Yıkıcı Mod` (`v1.1.0`)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844`) dokunmatik oyun katmanı kapalı ve karbon `.phone-info-banner` görünürdür.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| ┌──────────┐                                              [60 FPS] [⛶] [☰ Menü]   |
| │ ┏━━K━━━┓ │   ╔═════╦══════════╦═════╗  [📊 Skor]                                |
| │ ┃ •  ▲ ┃ │   ║▌■14 ║  02:18   ║ 12■▐║                Kaptan [🔫48×18][KAFA] Mert |
| │ ┗━━━━━━┛ │   ╚═════╩══════════╩═════╝                                           |
| │▌🛡️ 2.4s  │                                                                      |
| └──────────┘                            +  ★ KAFA -19   (Sağ Boş Alan:            |
|  (290 px dikey boşluk → joystick)                        Dokunmatik Bakış/Nişan)  |
|     ╭───────╮                                          [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     │  (●)  │  (bottom: 144px · Tam itiş = Normal hız)                            |
|     ╰───────╯   Hafif itiş = Yavaş         [↗💉 İğne ×1] [⬇ Eğil]     (🔥 ATEŞ)   |
|     (20 px dikey boşluk → vitals)             (54×54px)   (54×54px)    (76×76px)  |
|     +                                                 [Silah][M1911][Bıçak][💣×1] |
|   ↗💉 Q                                         (Yıkıcı Mod: [Silah][Bıçak])      |
|   ♥ 100 HP                                                         ▄▄▄▄▄ 25 / 125 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v1.1.0` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet Sol Üst Mini Harita + Doğuş Koruması (`1024×768`)**:
   - `.hud-top-left` (`top: 14px; left: 16px; gap: 6px;`) içinde **`140×140 px`** kare `MinimapRadar` (`y: 14..154px`) ve hemen altında karbon `.hud-spawn-shield` (`y: 160..202px`, `width: 140px`).
   - Üst orta skor satırı (`top: 62px`, `x: 321..703px`) ile **`165 px`**, Poligon barı (`top: 62px`, `x: 268..756px`) ile **`112 px`** yatay boşluk; sol joystick (`y: 492..624px`) ile **`290 px`** dikey boşluk → **`0 px` çakışma**. Sağ üst Kill Feed silah simgesi **`48×18 px`** + `.bot-badge.is-micro` üst orta skor kapsülüyle çakışmadan konumlanır.
2. **Tablet Sol Alt `+` & Şırınga (`Q`) HUD + Sağ Alt `İğne` & `Yıkıcı Mod` Şeridi (`1024×768`)**:
   - Sağ alt `.touch-action-cluster` (`right: 24px; bottom: 150px;`) `54×54px` Can İğnesi (`PixelSyringeGlyph size={18}`), sol alt `.hud-vitals-cluster` (`bottom: 20..124px`, `Q` harfi) ve `.touch-joystick` (`bottom: 144px`, `20 px` temiz açıklık) ölçüleri bozulmadan korunur. `Yıkıcı Mod` aktifken tablet ekipman şeridinde yalnızca `[Silah]` ve `[Bıçak]` görünür (`[M1911]` ve `[💣]` gizlenir).
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Ana sayfa üst çubuğu (`Bağlı · X ms` + `{N} çevrimiçi` + `Nasıl Oynanır` + `Ayarlar` + `Ses`) kompakt + `flex-wrap` emniyetiyle `0 px` yatay taşma; `Botlarla Oyna` kutusu ve `[Yıkıcı Mod]` / botlu oda satırları `0 px` yatay taşmayla sığar.
   - Oyun içi HUD: Üst kontrol barı (`y: 8..36px`) ve üst orta skor kapsülü (`y: 44..92px`) altında `.hud-top-left` **`top: 100px; left: 8px;`** (Poligon'da **`top: 156px; left: 8px;`**) konumlanır; **`96×96 px`** kare mini harita (`x: 8..104px`) ve altında karbon `.hud-spawn-shield` (`min-width: 148px`), sağ üst Kill Feed (**`36×14 px`** silah simgesi + `.bot-badge.is-micro` + `.kill-feed-name { max-width: 72px; }` + `max-width: calc(100vw - 118px)`) ve sol alt vitals (`y: 686..772px`) ile **`0 px` çakışma** üretir. Altta karbon `.phone-info-banner` (`bottom: 10..58px`, sol `3px #FBBF24`) korunur.
   - Karbon `DeployOverlay` & `DeathOverlay` (`killerIsBot` için `.bot-badge` destekli): `max-height: calc(100dvh - 20px)`, `overflow-y: auto`, `40px` kompakt silah vitrini ve tam genişlik `Maça Gir` CTA'sı ile **`0 px` yatay taşma** ve rahat dikey sığma.

---

## 7. Ekran 7 — Karbon Cam Oyun İçi `Tab` / Tablet Skor Tablosu (`ScoreboardOverlay` — `v1.1.0`)

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  AVM Kapışma #1 · 2v2 · 25 Öldürme · [Yıkıcı Mod]              Kalan: 02:18      ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃▓▓▓▓▓▓▓▓▓▓▓ 3px #DA463E aksan ▓▓▓▓▓▓▓▓▓▓┃▓▓▓▓▓▓▓▓▓▓▓ 3px #3B82F6 aksan ▓▓▓▓▓▓▓▓▓▓▓┃
┃  ■ KIRMIZI TAKIM                   14  ┃  ■ MAVİ TAKIM                       12  ┃
┃  Oyuncu             K   D  Hasar  Ping ┃  Oyuncu              K   D  Hasar  Ping ┃
┃  ───────────────────────────────────── ┃  ────────────────────────────────────── ┃
┃▌ ■ Kaptan_99 (Sen)  8   3    940  22ms ┃  ■ Mert_07           6   4    720  31ms ┃
┃  ■ Kaya [BOT]       6   4    620   BOT ┃  ✕ Bora [BOT](Doğ.)  6   5    590   BOT ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃  İzleyiciler: Selin                                                              ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ^ 8px keskin karbon cam (rgba(15,18,25,0.94) + blur 14px) · Yıkıcı Mod & BOT rozeti + Ping: BOT
```

- `Tab` basılı tutulduğunda (tablette üstteki `[📊 Skor]` toggle ile) açılır; açıkken sol üst mini harita gizlenir.
- Başlık satırında `gameMode === 'shotgun_only'` ise kompakt **`.badge-destructive-mode`** (`Yıkıcı Mod`) gösterilir.
- Koyu karbon cam gövde, `1px` keskin kenarlıklar, `3px` Kırmızı `#DA463E` / Mavi `#3B82F6` takım başlık aksanları, `#4ADE80` kare canlı / `#FF9088` `✕` ölü simgesi ve yerel oyuncu satırında sol `3px` `#DA463E` şerit korunur.
- **Bot Satırı**: `p.isBot === true` iken oyuncu adının yanında `.bot-badge.is-compact` (`BOT`) görünür; `Ping` sütununda `0 ms` yerine sade **`BOT`** (`.scoreboard-ping-bot`) yazar.

---

## 8. Ekran 8 & 9 — Ortak Karbon Ayarlar Menüsü (`EscSettingsModal`) ve Karbon Maç Sonu Ekranı (`MatchEndOverlay` — `v1.1.0`)

- **Ortak Karbon Ayarlar Menüsü (`EscSettingsModal` — Ana Sayfa `mode="home"` & Oyun İçi `ESC`)**:
  - Hem Ana Sayfa üst çubuğundaki **`Ayarlar`** butonundan (`mode="home"`, `closeOnEscape={true}`, alt çubukta `Ayarlar otomatik kaydedilir.` + `Kapat`) hem de canlı maç/Poligon içinden `Esc` ile (`mode="multiplayer" | "poligon"`, `closeOnEscape={false}`, alt çubukta `Odadan Çık` / `Lobiye Dön` / `Oyuna Dön`) **birebir aynı** karbon modal açılır: üst `2px #DA463E` aksan, `[v1.1.0]` karbon sürüm rozeti, fare hassasiyeti (`0.20–3.00`), ana ses (`0–100` + sessiz), grafik kalitesi (`Standart` / `Performans`), `FPS + Ping` toggle anahtarı ve güncel kompakt **Tuş Özeti** (`Q` Can İğnesi `+30 HP`, `1–4` Slot, `E` boş, `Q` hızlı geçiş yok; Poligon'da `1-3 ana silah · 4 M1911 · 5 bıçak · 6 bomba · Q iğne · Scroll`).
- **Tek Kaynaklı `Escape` Kapanışı (Oyun İçi)**: Canlı maçta veya Poligon'da `EscSettingsModal` açıkken `Esc` tuşuna basıldığında yalnızca `GameView.tsx` tek dinleyicisi çalışır; Ana Sayfa modunda (`mode="home"`) `Modal` kendi `closeOnEscape={true}` ile kapanır ve odağı `.btn-settings` butonuna döndürür.

### 8.1 Yan Yana Karbon Takım Tablolu & Parlak Altın MVP Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 960px`, `v1.1.0`)

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 3px #DA463E / #3B82F6 Kazanan Aksanı ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┃
┃                              ★ KIRMIZI TAKIM KAZANDI ★                                   ┃
┃                                [ SON VURUŞ İLE ZAFER ]*                                  ┃
┃                                      25   —   19                                         ┃
┃                       Maç Süresi: 03:42 · 2v2 · [Yıkıcı Mod]                             ┃
┃                                                                                          ┃
┃  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┃
┃  ┃▌ [👑 MAÇIN MVP'Sİ]                             ┌────┐ ┌────┐ ┌────┐ ┌──────┐       ┃  ┃
┃  ┃▌ Kaptan_99  [■ Kırmızı Takım] (Sen)            │ 14 │ │  5 │ │2.80│ │ 1640 │       ┃  ┃
┃  ┃▌ (MVP bot ise ad yanında [BOT] rozeti)         │ÖLD │ │ÖLME│ │ K/D│ │HASAR │       ┃  ┃
┃  ┃▌  (Parlak altın #FBBF24 vurgu + koyu karbon)   └────┘ └────┘ └────┘ └──────┘       ┃  ┃
┃  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┃
┃                                                                                          ┃
┃  ┌──────────────────────────────────────────┐ ┌────────────────────────────────────────┐ ┃
┃  │▓▓▓▓▓▓▓▓▓▓▓ 3px #DA463E aksan ▓▓▓▓▓▓▓▓▓▓▓▓│ │▓▓▓▓▓▓▓▓▓▓▓ 3px #3B82F6 aksan ▓▓▓▓▓▓▓▓▓▓│ ┃
┃  │ ■ KIRMIZI TAKIM [KAZANAN]             25 │ │ ■ MAVİ TAKIM                        19 │ ┃
┃  │──────────────────────────────────────────│ │────────────────────────────────────────│ ┃
┃  │ #  │ Oyuncu          │Öld.│Ölm.│K/D │Hsr │P│ │ #  │ Oyuncu         │Öld.│Ölm.│K/D │Hsr│P│ ┃
┃  │────┼─────────────────┼────┼────┼────┼────┼─│ │────┼────────────────┼────┼────┼────┼───┼─│ ┃
┃  │ 01 │ [MVP]👑Kaptan(S)│ 14 │  5 │2.80│1640│22│ │ 01 │ Mert_07        │ 11 │  7 │1.57│1310│31│ ┃
┃  │ 02 │ Kaya [BOT]      │  7 │  6 │1.17│ 890│BT│ │ 02 │ Bora [BOT]     │  5 │  8 │0.63│ 640│BT│ ┃
┃  │ 03 │ Ege [BOT]       │  4 │  8 │0.50│ 510│BT│ │ 03 │ Deniz          │  3 │ 10 │0.30│ 420│39│ ┃
┃  └──────────────────────────────────────────┘ └────────────────────────────────────────┘ ┃
┃   ^ Bot satırlarında [BOT] rozeti + Ping: BOT (0 ms ve host tacı ASLA yok)               ┃
┃                                                                                          ┃
┃  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]                     ┃
┃                                                                                          ┃
┃  [ Odadan Çık ]                                            [ ↻ Tekrar Oyna (Lobiye Dön) ]┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```

### 8.2 Responsive Taşmasız Doğrulama Matrisi (`MatchEndOverlay`, `v1.0.0` Karbon + Bot Rozetleri)

| Ekran Boyutu | MVP Kartı | Ayrı Karbon Takım Tabloları (`.match-end-teams`, 7 Sütun) | Yatay Taşma |
| :--- | :--- | :--- | :---: |
| **Masaüstü (`1280×800`)** | Yatay (kimlik + varsa `.bot-badge` sol, 4 derin karbon metrik kutusu sağ) | `max-width: 960px`; `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı (`~450px`) & Sağ Mavi (`~450px`), 7 sütun (`#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`), bot satırında `.bot-badge.is-compact` + `Ping: BOT` kaydırmasız tam sığar | **`0 px`** |
| **Tablet (`1024×768`, `>= 768px`)** | Yatay, `width: min(960px, calc(100vw - 24px))` ortalanır | `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı & Sağ Mavi; 7 kompakt sütun (`.table-player-nick` `text-overflow: ellipsis` + `.bot-badge` `flex-shrink: 0`) kaydırmasız tam sığar, boş takımda `"Oyuncu yok"` satırı görsel dengeyi korur | **`0 px`** |
| **Telefon (`390×844`, `< 768px`)** | Dikey yığın + `.mvp-metrics` `2×2` keskin karbon ızgara | `grid-template-columns: 1fr` üst üste (önce Kırmızı Takım, altında Mavi Takım); `.match-end-table-wrap` `overflow-x: auto`, `11px`, `padding: 6px 4px`, `white-space: nowrap` — bot rozetleri ve `Ping: BOT` ile modal ve sayfa dışına taşma yok | **`0 px`** |

- **Sıra Numarası & MVP/Boş Takım Kuralları**:
  - `.scoreboard-table td.num.rank-cell` `font-family: var(--font-pixel)` (`Silkscreen`) ile her takımın kendi içinde `01`, `02`, `03`… sıralamasını çizer (backend'in deterministik sıralaması korunur; `.is-first` `#FBBF24`).
  - Kazanan takım başlığında keskin `0px` **`KAZANAN`** mini piksel etiketi gösterilir.
  - Bir takımda hiç oyuncu kalmadıysa (`teamStats.length === 0`) tablo gövdesinde tek satırlık `<td colSpan={7}>Oyuncu yok</td>` görünür.
