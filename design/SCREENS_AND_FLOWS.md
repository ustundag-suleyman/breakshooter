# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v1.0.0`)

Bu belge `breakshooter v1.0.0` (**Bot Sistemi: Tek Tıkla Ana Sayfa "Botlarla Oyna", Oda Listesinde Bot/Gerçek Oyuncu Ayrımı & Aktif Katılım, Bekleme Lobisi Host Bot Yönetimi ve Maç İçi / Maç Sonu / İzleyici `BOT` Rozet Standardı**) kapsamındaki tüm ekranların yerleşimini tanımlar. Tüm `v0.9.1` ve `v0.9.0` özellikleri (Faz 2 koyu modern karbon oyun içi katmanlar, tek kaynaklı `Esc` kapanışı, 3 karakterli gerçek 3D AVM statik arka planı `frontend/public/avm-hero-bg.webp`, sol üst oyuncu merkezli dönen kare taktik mini harita `MinimapRadar`, `48×18` / `36×14 px` Kill Feed silah simgeleri, `+%25` normal yürüme ayak sesi, `E` Can İğnesi, 1 El Bombası ve çekirdek HUD bileşenleri) eksiksiz korunur.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v1.0.0`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v1.0.0 + 3 Karakterli 3D AVM Karbon + Canlı Çevrimiçi Sayaç] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    HOME -->|Üst Çubuk: Nasıl Oynanır| HTP[Nasıl Oynanır Karbon Modalı · Tüm Kontroller & Kısayollar]
    HTP -->|Kapat / Esc| HOME

    INV[Davet Linki /room/:code · Karbon Geçiş Kartı] -->|Nick yok| QN[Hızlı Kullanıcı Adı Karbon Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · 3 Karakterli 3D AVM + Karbon Takım/Sohbet + Host Bot Kontrolleri]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Tek Tık: Botlarla Oyna · 2v2 + Orta varsayılan| BOTMATCH[room:create_bot_match · Şifresiz Oda + Bot Dolumu]
    BOTMATCH -->|Doğrudan Maça Giriş| DEPLOY[Karbon Maça Hazırlık · WeaponCardGrid · 3 sn Koruma · 390px Dikey Denge]

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · Karbon Üst Bar + Sol Üst Mini Harita 12 Hedef + Korunan Çekirdek HUD]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Karbon Modalı · 1v1–4v4 / Bitiş / Şifre]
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

    LOBBY -->|Host: + Bot Ekle / Boşları Doldur / Botları Temizle / Zorluk| LOBBY
    LOBBY -->|Host: Maçı Başlat| DEPLOY
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Sol Üst Kare Mini Harita + Kill Feed BOT + Sistem Toast + Çekirdek HUD]
    SPEC -->|Bot/Boş yer varsa: Maça Katıl| DEPLOY

    MATCH -->|E Tuşu · Can < 100 · Hak 1| HEAL[0.60 sn 1P Can İğnesi Animasyonu · +30 HP · Yeşil Parıltı]
    HEAL --> MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet · Mini Harita Gizlenir]
    FALL -->|0.75 sn Tamamlandı| DEATH[Karbon Ölüm Ekranı · Öldüren Bot ise BOT Rozeti · WeaponCardGrid · 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Ana Silah + M1911 7/21 + 3 sn Koruma + 1 Bomba + 1 Can İğnesi]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Karbon Cam Skor Tablosu · BOT Rozeti + Ping: BOT · 4v4]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[Karbon ESC Ayarlar Menüsü · v1.0.0 · Tek Kaynaklı Esc Kapanışı]
    ESCMENU -->|Oyuna Dön / Tek Esc| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Karbon Maç Sonu · Altın MVP + Yan Yana 7 Sütunlu Tablolar · BOT Rozeti & Ping: BOT]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (3 Karakterli 3D AVM + Tek Tıkla "Botlarla Oyna" & Botlu Oda Listesi · `v1.0.0`)

Ana ekran (`.app-shell.carbon-shell.carbon-shell--home`) arka planda oyunun gerçek 3D AVM haritası ve gerçek 3D `CharacterRig` karakterleriyle yakalanmış **3 savaşçılı** statik **`/avm-hero-bg.webp`** görselini (`DESIGN_SYSTEM.md §2.3 B`) ve koyu karbon vinyet katmanını korur. Sol panel (`.identity-card`) yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `HIZLI MAÇ` ve `BOTLARLA OYNA` kutularını içerecek biçimde kompakt tutulur; sağ sütunda (`.home-right-col`) üstte `+ Lobi Oluştur`, `Poligon Antrenman` ve `Oda Kodu ile Katıl` kontrollerini tek ince yatay satırda toplayan koyu karbon aksiyon çubuğu (`.panel.home-utility-bar`), altında ise önceki haline göre ~`100px` uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`; masaüstünde `min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`, mobilde `max-height: none`) yer alır. Böylece hem daha ferah bir oda listesi hem de nefes alan 3 karakterli 3D AVM çatışma vitrini bir arada korunur.

### 2.1 Masaüstü Yerleşim İskeleti (`1280×800`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`, `align-items: start`)

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ breakshooter▪ [v1.0.0]     [● Bağlı · 22 ms] [👥 12 çevrimiçi] [? Nasıl Oynanır] [🔊] ║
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
║  ┃ ▌ [1v1][●2v2][3v3][4v4]         ┃     ┃ │ Kaptan Bot Maçı [2v2][25Ö][Orta]     │ ┃  ║
║  ┃ ▌ [     ⚡ Hızlı Maç          ] ┃     ┃ │ #B4M2Q8 · Host: Kaptan · Bot yerine  │ ┃  ║
║  ┃ ▌  (#DA463E kırmızı CTA)        ┃     ┃ │ katılınabilir  1+3 BOT/4 Oyunda[Katıl]│ ┃  ║
║  ┃                                 ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃ ▌ BOTLARLA OYNA  Tek tıkla maç  ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ [1v1][●2v2][3v3][4v4]         ┃     ┃ │ AVM Kapışma #1  [4v4][25Ö][Zor]      │ ┃  ║
║  ┃ ▌ [Kolay][●Orta][Zor]           ┃     ┃ │ #A7K9P2 · Host: Mert                 │ ┃  ║
║  ┃ ▌ [    🤖 Botlarla Oyna       ] ┃     ┃ │                4+2 BOT/8 Bekl [Katıl]│ ┃  ║
║  ┃ ▌ Şifresiz açılır · Davetli     ┃     ┃ └──────────────────────────────────────┘ ┃  ║
║  ┃ ▌ arkadaşın bir botun yerini    ┃     ┃ ┌──────────────────────────────────────┐ ┃  ║
║  ┃ ▌ alır.                         ┃     ┃ │ Gece Derbisi 🔒 [2v2][5dk] 4/4       │ ┃  ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛     ┃ │ #M4P8Q1 · Host: Ege    Oyunda [İzle] │ ┃  ║
║   ^ Kompakt sol panel (.identity-card)   ┃ └──────────────────────────────────────┘ ┃  ║
║     (Yalnızca Kimlik + Hızlı Maç +       ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ║
║      Botlarla Oyna)                       ^ Altında: Uzatılmış .rooms-panel (~+100px)  ║
║                                            (min 290px, max clamp(310, 100vh-410, 400)) ║
║                                           ░░░  NEFES ALAN 3D AVM ÇATIŞMA VİTRİNİ  ░░░  ║
║                                           ░ [🔴MPT-76🔥]  💧Fıskiye   [🔵DT11]      ░  ║
║                                           ░          [🔴Uzi eğilmiş]                ░  ║
║                                           (Sağdaki 3 savaşçı + fıskiye net görünür;    ║
║                                            botlu oda "Dolu" görünmez, Katıl aktiftir)  ║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

### 2.1.1 Tek Tıkla "Botlarla Oyna", Yatay Aksiyon Çubuğu (`.home-utility-bar`) ve Oda Listesi Etkileşim Kuralları (`v1.0.0`)

- **Kompakt Sol Panel (`.identity-card`)**: Yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `HIZLI MAÇ` ve `BOTLARLA OYNA` kutularını içerir; böylece masaüstünde (`1280×800`) kompakt kalır ve dikey taşma üretmez.
- **"Botlarla Oyna" Kutusu (`.bot-match-box`)**:
  - **Varsayılan Seçimler**: Format **`2v2`** (`DEFAULT_MATCH_FORMAT`), Zorluk **`Orta`** (`DEFAULT_BOT_DIFFICULTY = 'medium'`).
  - **Tek Tıkla Akış**: Kullanıcı `Botlarla Oyna` butonuna bastığında önce `ensureValidNickname()` doğrulanır; geçerliyse `room:create_bot_match` (`{ nickname, format, botDifficulty, weaponId }`) gönderilir. Buton yüklenirken `Bot maçı hazırlanıyor...` spinner durumuna geçer (`isBusyAction` diğer aksiyonları kilitler). Sunucu şifresiz odayı açıp boş slotları botlarla doldurup maçı başlatır; istemci `/room/:code` rotasına geçer ve oyuncu doğrudan karbon `DeployOverlay` üzerinden maça girer.
  - **Davet & Gerçek Oyuncu Değişimi**: Oyuncu maç içindeyken oda kodunu/linkini arkadaşıyla paylaşabilir (veya `ESC` → `Lobiye Dön` yapabilir); gelen gerçek oyuncu otomatik olarak bir botun yerini alır.
- **Sağ Sütun Yerleşimi (`.home-right-col`: Üstte `.panel.home-utility-bar`, Altında `.panel.rooms-panel`)**:
  - **Üstte (`.panel.home-utility-bar`)**: İnce koyu karbon yatay aksiyon çubuğu şu 3 ikincil aksiyonu tek çubukta toplar: **`+ Lobi Oluştur`**, **`Poligon Antrenman`** ve **`Oda Kodu ile Katıl`** (`A7K9P2` girişi + `Katıl` butonu + kısa ipucu/hata satırı).
  - **Altında (`.panel.rooms-panel`)**: `Açık Odalar` paneli aksiyon çubuğunun hemen altında, önceki haline göre ~`100px` uzatılmış yükseklikle yer alır (`min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`; mobilde `max-height: none`).
  - **Masaüstü (`1280×800`)**: Üstteki `.home-utility-bar` tek yatay satırda ve dikeyde ince durur; altındaki `.rooms-panel` daha ferah oda görünümü sunarken 3 karakterli AVM arka planını kapatmaz.
  - **Tablet (`1024×768`) & Telefon (`390×844`)**: `.home-utility-bar` sıfır taşmayla (`0 px`) tablette 2 dengeli satıra (üstte `+ Lobi Oluştur` & `Poligon Antrenman`, altta `Oda Kodu ile Katıl`), telefonda dikey yığına kırılır; mobilde `.rooms-panel` için `max-height: none` uygulanır.
- **Oda Listesi Bot & Katılım Kuralları (`.room-row`)**:
  - **Kapasite Metni**: `room.botCount > 0` ise `{room.humanCount}+{room.botCount} BOT / {room.maxPlayers}` (ör. `1+3 BOT / 4`, `BOT` kısmı `--carbon-bot-text` `#93DBFF` vurgulu); `room.botCount === 0` ise mevcut sade `{room.playerCount}/{room.maxPlayers}`.
  - **Zorluk Etiketi**: `room.botCount > 0` ise `.badge-bot-diff` (`Kolay` / `Orta` / `Zor`) format ve bitiş koşulu rozetlerinin yanında görünür (`title="Bot zorluğu: {label}"`).
  - **Aktif "Katıl" Garantisi**: `canJoinAsPlayer = room.humanCount < room.maxPlayers`. İçi botlarla dolu bir oda (`playerCount === maxPlayers && botCount > 0`) **asla "Dolu" veya pasif görünmez**:
    - `canJoinAsPlayer === true` iken (oda `waiting`, `playing` veya `overtime` olsa da) birincil kırmızı **`Katıl`** (`btn-primary`) aktiftir.
    - Oda `playing`/`overtime` ve `room.botCount > 0 && canJoinAsPlayer` ise alt bilgi satırında kısa yeşil ipucu görünür: **`Bot yerine katılınabilir`**.
    - Yalnızca tüm slotlar gerçek oyuncularla dolduğunda (`room.humanCount >= room.maxPlayers`) ikincil **`İzle`** (`btn-secondary`) gösterilir.

### 2.2 Ana Sayfa Üst Çubuğu (`.top-header-right`, `v0.9.0`)

- **Konum & Sıra (soldan sağa)**:
  1. Bağlantı/ping rozeti (`Bağlı · X ms` / `Bağlanıyor...` / `Çevrimdışı`)
  2. **Canlı çevrimiçi sayaç** (`.badge-online`, yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken: `<UsersIcon size={12} className="badge-online-icon" />` + `{onlineCount} çevrimiçi`, `title` & `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`; bağlantıda yoksa veya `disconnect` anında gizlenir)
  3. **`"Nasıl Oynanır"` modal tetikleyicisi** (`.btn-how-to-play`, `<HelpCircleIcon size={14} />` + `Nasıl Oynanır`, `aria-haspopup="dialog"`, `aria-expanded={howToPlayOpen}`)
  4. **Ses aç/kapa butonu** (`.icon-btn`, `36×36 px`, telefonda `30×30 px`)
- **Responsive Doğrulama**:
  - `1280×800` & `1024×768`: tek satır yapışkan buzlu karbon çubuk (`height: 60px`), 4 öğe sağda tek satırda hizalı.
  - `390×844` (`<= 600px`): `flex-wrap: wrap` + kompakt rozetler (`24px` yüksek, `10.5px`) + `30px` yüksek `"Nasıl Oynanır"` butonu ve `30×30` ses ikonu ile **`0 px` yatay taşma**.

### 2.3 "Nasıl Oynanır" Karbon Modal Penceresi (`HowToPlayModal`, `v0.9.0`)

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

### 2.4 Ana Sayfa Responsive Matrisi (`1280×800`, `1024×768`, `390×844` — `v1.0.0`)

| Ekran | Izgara, Kompakt Sol Panel, Sağ Sütun & `.home-utility-bar` Yerleşimi | 3 Karakterli 3D AVM Görsel Odağı (`object-position`) | `HowToPlayModal` | Yatay Taşma |
| :--- | :--- | :---: | :--- | :---: |
| **Masaüstü (`1280×800`)** | `380px minmax(0, 1fr)`, `gap: 24px`, `padding: 22px 24px 28px`; sol panel (`.identity-card`) yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `Hızlı Maç` ve `Botlarla Oyna` ile kompakt kalır; sağ sütunda (`.home-right-col`) üstte dikeyde ince tek yatay satırlı `.panel.home-utility-bar` (`+ Lobi Oluştur`, `Poligon Antrenman`, `Oda Kodu ile Katıl` `A7K9P2` + `Katıl` + kısa ipucu/hata), altında önceki haline göre ~`100px` uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`: `min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`; `1+3 BOT / 4` + zorluk rozeti + `[Katıl]`) | `56% 48%` — fıskiye ve 3 savaşçı (`x = 516 / 737 / 938 px`) kompakt sol panelin sağında, üstteki ince `.home-utility-bar` ve altındaki yarı saydam `.rooms-panel` çevresinde nefes alır | `max-width: 640px`, 2×4 + 1 tam satır | **`0 px`** |
| **Tablet (`1024×768`)** | `356px minmax(0, 1fr)`, `gap: 20px`, `padding: 18px 20px 28px`; sol panel kompakt (`Oyuncu Kimliği`, `Kullanıcı Adı`, `Hızlı Maç`, `Botlarla Oyna`); sağ sütunda üstte `.panel.home-utility-bar` sıfır taşmayla 2 dengeli satıra kırılır (üstte `+ Lobi Oluştur` + `Poligon Antrenman`, altta `Oda Kodu ile Katıl` `A7K9P2` + `Katıl` + kısa ipucu/hata), altında uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`) yer alır | `55% 46%` — 3 savaşçı (`x = 384 / 597 / 790 px`) sol panel sağında ve katlama üstünde net | `max-width: 640px`, 2×4 + 1 tam satır | **`0 px`** |
| **Telefon (`390×844`)** | Tek sütun `1fr`, `gap: 14px`, `padding: 14px 12px 24px`; üstte kompakt `.identity-card` (`Oyuncu Kimliği`, `Kullanıcı Adı`, `Hızlı Maç`, `Botlarla Oyna`), altında `.home-right-col` içinde üstte dikey yığına kırılan `.panel.home-utility-bar` (`+ Lobi Oluştur` / `Poligon Antrenman` 2 sütun, `<= 360px` tek sütun; altta `Oda Kodu ile Katıl` `A7K9P2` + `Katıl` + kısa ipucu/hata) ve hemen altında `max-height: none` ile serbest açılan `Açık Odalar` paneli (`.panel.rooms-panel`); oda satırında meta rozetleri `flex-wrap: wrap` + tam erişilebilir `[Katıl]` (`min-height: 34px`) | `54% 40%` — ön plan eğilmiş Kırmızı savaşçı (`x = 262 px`) ve fıskiye seçilir | `calc(100vw - 24px)`, tek sütun liste + iç scroll | **`0 px`** |

---

## 3. Ekran 2 & 3 — Karbon Menü Modalları, Oda Geçiş Ekranı, Bekleme Lobisi (`/room/:code`) ve Karbon Silah Seçim Katmanları (`v0.9.0`)

### 3.1 Karbon Menü Modalları & `RoomPage` Geçiş Kartı

- **`CreateLobbyModal`** (`1v1–4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`, opsiyonel şifre), **`PasswordPromptModal`** (IP rate limit + hatalı şifre sarsıntısı), **`QuickNicknameModal`** (davet linki akışı) ve **`HowToPlayModal`** ortak koyu karbon modal stilini kullanır (`.carbon-shell .modal-card` / `variant="carbon"`: `rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `rgba(7, 9, 13, 0.78)` + `blur(8px)` arka plan).
- **`RoomPage` Yükleme / Hata Ekranı** (`.carbon-shell--room`): Sakin 3 karakterli 3D AVM karbon perdesi üstünde yapışkan karbon `.top-header` ve ortalanmış buzlu karbon durum kartı (`max-width: 440px`, üst `2px #DA463E`).

### 3.2 Bekleme Lobisi — Host Bot Yönetimi & Karbon Taktik Stili (`WaitingLobbyView`, `.carbon-shell--lobby`, `v1.0.0`)

Aynı 3 karakterli `/avm-hero-bg.webp` sahnesi üzerinde takım listeleri ve sohbetin net okunması için sakin koyu karbon perde (`0.82 → 0.66 → 0.88`) kullanılır. `v1.0.0` ile takım sütunlarının hemen üstüne tek satır bot değişim bilgisi + host toplu yönetim şeridi, Kırmızı/Mavi takım altlarına `+ Bot Ekle` aksiyonu, bot kartlarına `.bot-badge` + tek tık kaldırma (`×`) ve alt ayar çubuğuna **Bot Zorluğu** (`Kolay / Orta / Zor`) seçicisi eklenir:

```text
╔════════════════════════════════════════════════════════════════════════════════════════╗
║ [← Çık] breakshooter▪ [v1.0.0] | AVM Kapışma #1 [2v2][25 Öld][Bot: Orta] [#A7K9P2][🔗][🔊]║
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
║  ┃ Sarsılmaz MPT-76┃ ┃    yok      ┃ ┃ Kwc M11 Uzi     ┃  ┃                         ┃ ║
║  ┃ [Maviye][İzle]  ┃ ┃             ┃ ┃ [Kırmızıya] [✕] ┃  ┃                         ┃ ║
║  ┃─────────────────┃ ┃             ┃ ┃─────────────────┃  ┃                         ┃ ║
║  ┃▌Ege [BOT]       ┃ ┃             ┃ ┃▌Mert [BOT]      ┃  ┃                         ┃ ║
║  ┃ Beretta DT11    ┃ ┃             ┃ ┃ Sarsılmaz MPT-76┃  ┃                         ┃ ║
║  ┃ [Maviye]    [✕] ┃ ┃             ┃ ┃ [Kırmızıya] [✕] ┃  ┃                         ┃ ║
║  ┃                 ┃ ┃             ┃ ┃                 ┃  ┃─────────────────────────┃ ║
║  ┃ [Bu Takımdasın] ┃ ┃[İzleyici Ol]┃ ┃ [Takım Değiştir]┃  ┃ [ Mesaj yaz...     ][➤] ┃ ║
║  ┃ [+ Bot Ekle]*   ┃ ┃ (Bot yok)   ┃ ┃ [+ Bot Ekle]*   ┃  ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛ ║
║  ┗━━━━━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━━━━━┛                              ║
║   * Takım doluyken disabled · Bot satırında host tacı, ms ve İzle butonu ASLA olmaz   ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓                             ║
║  ┃ BAŞLANGIÇ SİLAHIN     Maç içinde yalnızca ölüm ekranında değiştirilebilir          ║
║  ┃ [ Beretta DT11 ] [ ✓ Sarsılmaz MPT-76 ] [ Kwc M11 Uzi ]                            ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛                             ║
╠════════════════════════════════════════════════════════════════════════════════════════╣
║ Format [1v1][●2v2][3v3][4v4]  Bitiş [10Ö][●25Ö][3dk][5dk]  Bot Zorluğu [K][●O][Z]  [▶ Maçı Başlat]║
╚════════════════════════════════════════════════════════════════════════════════════════╝
```

- **Bekleme Lobisi Bot Kuralları & Responsive Matrisi (`1280×800`, `1024×768`, `390×844`)**:
  - **Bot Satırı (`.player-row.is-bot`)**: İsimde yalnızca temiz Türkçe kısa ad (`Kaya`, `Mert`, `Bora`, `Ege`… — `[BOT]` string tekrarı yok) + yanında `.bot-badge` (`BOT`). Host tacı (`host-badge`) ve `0 ms` ping asla gösterilmez. Host için yalnızca karşı takıma taşıma (`Maviye Al` / `Kırmızıya Al`) ve **tek tık `×`** kaldırma (`lobby:remove_bot`, onay çubuğu olmadan) gösterilir; `İzle` butonu botlarda gizlidir.
  - **Host vs Non-Host Görünümü**: Host olmayan oyuncular bilgilendirme notunu ve salt okunur `Bot Zorluğu` rozetini (`.badge-bot-diff`) görür; `+ Bot Ekle`, `Boşları Doldur`, `Botları Temizle` ve zorluk segmented seçicisi yalnızca Host'a gösterilir.
  - **Responsive**:
    - `1280×800` & `1024×768`: `.lobby-bot-toolbar` tek satır (sol bilgi notu, sağ 2 host butonu); `.lobby-footer` içindeki `Format`, `Bitiş` ve `Bot Zorluğu` `flex-wrap: wrap; gap: 10px 16px;` ile `Maçı Başlat` CTA'sıyla çakışmadan oturur.
    - `390×844`: `.lobby-bot-toolbar` dikey yığın (not üstte, 2 toplu buton altta yan yana `flex: 1`); takım sütunları tek sütun üst üste (`Kırmızı` → `İzleyici` → `Mavi`), `.team-col-foot` butonları tam genişlik (`gap: 6px`), `.lobby-footer` 3 ayar grubu alt alta + tam genişlik `Maçı Başlat` → **`0 px` yatay taşma**.

### 3.3 Cephanelik Silah Kartları (`WeaponCardGrid`) ve Karbon `DeployOverlay` / `DeathOverlay` (`v0.9.0` Faz 2)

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
  - Alt notlar birebir korunur:
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.`
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`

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
  - Poligon'da `Sarsılmaz MPT-76` yürüyüş dağılımı (`moveSpreadRad: 0.01521`, tam hız `~29.9 px` / `160×160` nişangâh), `Beretta DT11` (`8×10`, `1.75/sn`, `6/30`), 6 ekipman düğmesi (`[1]–[6]`) ve Can İğnesi (`E`, `600 ms`, `2.0 sn` reset) birebir korunur.
- **Poligon Pointer-Lock Karbon Kartı (`GameView.tsx`)**: Karbon `.pointer-lock-card` üzerinde ipucu birebir korunur: `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · E can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · 1-3 silah · 4 M1911 · 5 bıçak · 6 bomba · ESC menü`.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Sol Üst Kare Taktik Mini Harita, Bot Rozetleri ve Korunan Çekirdek HUD (`v1.0.0`)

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
║   ↗💉 E   (56×56 çapraz şırınga + 36px sade E)                    ▄▄▄▄▄▄▄▄        ║
║   ♥ 100 HP                                                       █████████▄       ║
║▓           [▌ İzleyici Modu · İzlenen: Kaya [BOT]  [Maça Katıl]]  25 / 125        ▓║
║▓            ^ Yalnızca izleyici modunda altta karbon çubuk  [1🔫][2🔫][3🔪][4💣×1]▓║
║▓▓▓                                                                 ↕ Scroll     ▓▓▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Korunan çekirdek vitals             ^ Alt orta: İzleyici çubuğu ^ Sağ alt: Korunan 4 Slot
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
2. **Sağ Üst Kill Feed Silah Simgeleri + Kompakt `BOT` Rozeti (`v1.0.0`)**: `.kill-feed-weapon-icon` her satırda silah adının yerini alır; tüm 6 kaynak için keskin pixel-art sprite (`WeaponPixelSprite`) kullanılır. **Masaüstü ve tablette `48×18 px`** (`flex: 0 0 48px`, `WeaponPixelSprite width={48} height={18}`), **telefonda (`<= 600px`) `36×14 px`** (`flex-basis: 36px`) korunur. Öldüren veya ölen bot ise (`killerIsBot` / `victimIsBot`) ilgili ismin hemen sağında `.bot-badge.is-micro` (`BOT`) yer alır. `390×844` telefonda sol üst `96×96` mini harita ile **`0 px` çakışmasızlık** için `.kill-feed` `max-width: calc(100vw - 118px)` ve `.kill-feed-name` `max-width: 72px; overflow: hidden; text-overflow: ellipsis;` korunur.
   - **İzleyici Modu & Maç İçi Sistem Bildirimi (`v1.0.0`)**: İzleyici çubuğu (`.hud-spectator-pill`) karbon stilde sunulur; bot izlenirken adın yanında `.bot-badge` (`İzleyici Modu · İzlenen: Kaya [BOT]`) gösterilir. Maç ortasında boş/botlu takıma geçme imkânı varsa (`canJoinMidMatch`), çubukta kompakt **`Maça Katıl`** aksiyonu sunulur. Bir gerçek oyuncu botun yerine maça katıldığında gelen sistem mesajı (`"Kaya (BOT) yerine Ali maça katıldı."`) canlı maçta oynanışı kapatmayan karbon `info` toast'ı (`3.2 sn`, `pointer-events: none`) olarak görünür.
   - **3D Sahne & Mini Harita Bot Uyumu**: Botlar 3D sahnede ve sol üst `MinimapRadar` üzerinde gerçek oyuncularla birebir aynı görsel dilde çalışır (takım rengi, takım arkadaşı botlarda opsiyonel `BOT` etiketi veya temiz ad, ateş edince `2.5 sn` düşman radar sinyali).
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
   - Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` kullanılır (**masaüstü & tablet `48×18 px`**, **telefon `36×14 px`**, `v0.9.1`); tam silah adı (`Kwc M11 Uzi` dahil) `aria-label` olarak korunur ve varsa `KAFA` rozeti ikondan hemen sonra gelir.

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış (`1024×768`) & Telefon (`390×844`) — Mini Harita + Karbon Band + Bot Rozetleri (`v1.0.0`)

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
|   ↗💉 E                                                                           |
|   ♥ 100 HP                                                         ▄▄▄▄▄ 25 / 125 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v1.0.0` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet Sol Üst Mini Harita + Doğuş Koruması (`1024×768`)**:
   - `.hud-top-left` (`top: 14px; left: 16px; gap: 6px;`) içinde **`140×140 px`** kare `MinimapRadar` (`y: 14..154px`) ve hemen altında karbon `.hud-spawn-shield` (`y: 160..202px`, `width: 140px`).
   - Üst orta skor satırı (`top: 62px`, `x: 321..703px`) ile **`165 px`**, Poligon barı (`top: 62px`, `x: 268..756px`) ile **`112 px`** yatay boşluk; sol joystick (`y: 492..624px`) ile **`290 px`** dikey boşluk → **`0 px` çakışma**. Sağ üst Kill Feed silah simgesi **`48×18 px`** + `.bot-badge.is-micro` üst orta skor kapsülüyle çakışmadan konumlanır.
2. **Tablet Sol Alt `+` & Şırınga HUD + Sağ Alt `İğne` Dokunmatik Butonu (`1024×768`, Korunur)**:
   - Sağ alt `.touch-action-cluster` (`right: 24px; bottom: 150px;`) `54×54px` Can İğnesi (`PixelSyringeGlyph size={18}`), sol alt `.hud-vitals-cluster` (`bottom: 20..124px`) ve `.touch-joystick` (`bottom: 144px`, `20 px` temiz açıklık) ölçüleri bozulmadan korunur.
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Ana sayfa üst çubuğu (`Bağlı · X ms` + `{N} çevrimiçi` + `Nasıl Oynanır` + `Ses`) kompakt + `flex-wrap` emniyetiyle `0 px` yatay taşma; `Botlarla Oyna` kutusu ve botlu oda satırları `0 px` yatay taşmayla sığar.
   - Oyun içi HUD: Üst kontrol barı (`y: 8..36px`) ve üst orta skor kapsülü (`y: 44..92px`) altında `.hud-top-left` **`top: 100px; left: 8px;`** (Poligon'da **`top: 156px; left: 8px;`**) konumlanır; **`96×96 px`** kare mini harita (`x: 8..104px`) ve altında karbon `.hud-spawn-shield` (`min-width: 148px`), sağ üst Kill Feed (**`36×14 px`** silah simgesi + `.bot-badge.is-micro` + `.kill-feed-name { max-width: 72px; }` + `max-width: calc(100vw - 118px)`) ve sol alt vitals (`y: 686..772px`) ile **`0 px` çakışma** üretir. Altta karbon `.phone-info-banner` (`bottom: 10..58px`, sol `3px #FBBF24`) korunur.
   - Karbon `DeployOverlay` & `DeathOverlay` (`killerIsBot` için `.bot-badge` destekli): `max-height: calc(100dvh - 20px)`, `overflow-y: auto`, `40px` kompakt silah vitrini ve tam genişlik `Maça Gir` CTA'sı ile **`0 px` yatay taşma** ve rahat dikey sığma.

---

## 7. Ekran 7 — Karbon Cam Oyun İçi `Tab` / Tablet Skor Tablosu (`ScoreboardOverlay` — `v1.0.0`)

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  AVM Kapışma #1 · 4v4 · 25 Öldürme                             Kalan: 02:18      ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃▓▓▓▓▓▓▓▓▓▓▓ 3px #DA463E aksan ▓▓▓▓▓▓▓▓▓▓┃▓▓▓▓▓▓▓▓▓▓▓ 3px #3B82F6 aksan ▓▓▓▓▓▓▓▓▓▓▓┃
┃  ■ KIRMIZI TAKIM                   14  ┃  ■ MAVİ TAKIM                       12  ┃
┃  Oyuncu             K   D  Hasar  Ping ┃  Oyuncu              K   D  Hasar  Ping ┃
┃  ───────────────────────────────────── ┃  ────────────────────────────────────── ┃
┃▌ ■ Kaptan_99 (Sen)  8   3    940  22ms ┃  ■ Mert_07           6   4    720  31ms ┃
┃  ■ Kaya [BOT]       4   4    510   BOT ┃  ✕ Bora [BOT](Doğ.)  4   5    480   BOT ┃
┃  ✕ Ege [BOT](Doğ.)  2   5    290   BOT ┃  ■ Deniz             2   5    310  39ms ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃  İzleyiciler: Selin                                                              ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ^ 8px keskin karbon cam (rgba(15,18,25,0.94) + blur 14px) · BOT rozeti + Ping: BOT (0 ms YOK)
```

- `Tab` basılı tutulduğunda (tablette üstteki `[📊 Skor]` toggle ile) açılır; açıkken sol üst mini harita gizlenir.
- Koyu karbon cam gövde, `1px` keskin kenarlıklar, `3px` Kırmızı `#DA463E` / Mavi `#3B82F6` takım başlık aksanları, `#4ADE80` kare canlı / `#FF9088` `✕` ölü simgesi ve yerel oyuncu satırında sol `3px` `#DA463E` şerit korunur.
- **`v1.0.0` Bot Satırı**: `p.isBot === true` iken oyuncu adının yanında `.bot-badge.is-compact` (`BOT`) görünür; `Ping` sütununda `0 ms` yerine sade **`BOT`** (`.scoreboard-ping-bot`) yazar.

---

## 8. Ekran 8 & 9 — Karbon `ESC` Menüsü ve Karbon Maç Sonu Ekranı (`MatchEndOverlay` — `v1.0.0`)

- **Karbon `ESC` Ayarlar Menüsü (`EscSettingsModal`)**: `<Modal variant="carbon" closeOnEscape={false} ...>` ile koyu modern karbon stili korunur: üst `2px #DA463E` aksan, `[v1.0.0]` karbon sürüm rozeti, karbon hassasiyet/ses slider'ları, karbon `Grafik Ölçeği` segmented kontrolü, karbon `FPS + Ping` toggle anahtarı, Poligon'da kompakt karbon `WeaponCardGrid` (`8×10 · 6/30`, `19/14/11 · 25/125`, `16/12/10 · 32/160` — `/sn` yok) ve karbon footer butonları (`Odadan Çık` / `Lobiye Dön` / `#DA463E` `Oyuna Dön`).
- **Tek Kaynaklı `Escape` Kapanışı**: Canlı maçta veya Poligon'da `EscSettingsModal` açıkken `Esc` tuşuna basıldığında yalnızca `GameView.tsx` tek dinleyicisi çalışır; menü tek seferde temizce kapanır ve tekrar açılma hatası yaşanmaz.

### 8.1 Yan Yana Karbon Takım Tablolu & Parlak Altın MVP Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 960px`, `v1.0.0`)

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 3px #DA463E / #3B82F6 Kazanan Aksanı ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┃
┃                              ★ KIRMIZI TAKIM KAZANDI ★                                   ┃
┃                                [ SON VURUŞ İLE ZAFER ]*                                  ┃
┃                                      25   —   19                                         ┃
┃                               Maç Süresi: 03:42 · 4v4                                    ┃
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
