# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v1.3.2`)

Bu belge `breakshooter v1.3.2` (**Tam Ekran 4 Sütunlu Bekleme Lobisi Yenilemesi + Oyuncu Kartı Sağında Silah Görseli + Butonla Açılır-Kapanır Sohbet Çekmecesi + İzleyici Özelliğinin Tamamen Kaldırılması**) kapsamındaki tüm ekranların yerleşimini ve kullanıcı akışlarını tanımlar. `v1.3.0` (4 seçilebilir 3D operatör + canlı `OPERATÖRLER` sekmesi + endüstriyel AVM 14 doku + `Barrett M82` ve tam ekran dürbün), `v1.2.0` (`design/ref-home-menu.jpg` & `home-hero-bg.jpg` tabanlı 2 katmanlı üst navigasyon, `1920×1080` tam genişlik yerleşim, 3 bölgeli `OYNA` düzeni, holografik Silah Vitrini Kartı), `v1.1.0` (`Q` Can İğnesi / `E` boş, AVM `1v1` & `2v2`, `10/25 Öldürme` & `5/10 Dakika`, `Yıkıcı Mod`, `EscSettingsModal`), `v1.0.0` (Bot Sistemi) ve `v0.9.0`–`v0.9.1` özellikleri (Faz 2 koyu karbon oyun içi katmanlar, tek kaynaklı `Esc` kapanışı, `MinimapRadar`, `48×18`/`36×14 px` Kill Feed, `+%25` ayak sesi ve çekirdek HUD) eksiksiz korunur.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v1.3.2`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v1.3.2 · 2 Katmanlı Üst Bar + 3 Bölgeli Taktik Menü + Hero Asker] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    HOME -->|Üst Bar: ? NASIL OYNANIR| HTP[Nasıl Oynanır Karbon Modalı · Q Can İğnesi & Barrett M82 Dürbün]
    HTP -->|Kapat / Esc| HOME

    HOME -->|Alt Sekme: AYARLAR| HOMESET[Karbon Ayarlar Modalı · EscSettingsModal mode=home · v1.3.2 · Hassasiyet/Ses/Grafik/FPS/Tuş Özeti]
    HOMESET -->|Kapat / Esc| HOME

    HOME -->|Alt Sekme: SİLAHLAR veya Sağ Üst Holografik Silah Kartı| WEAPONS[Canlı SİLAHLAR Sekmesi · 4 Birincil Silah incl. Barrett M82 + 4 Yan Ekipman · localStorage & Vitrin Senkronu]
    WEAPONS -->|OYNA Sekmesi| HOME

    HOME -->|Alt Sekme: OPERATÖRLER veya Kimlik Avatarı| OPERATORS[Canlı OPERATÖRLER Sekmesi · 4 Piksel-Art Portre Kartı Kaplan/Tilki/Kurt/Şahin · 3D WebGL YOK · localStorage & 1P/3P/Lobi Senkronu]
    OPERATORS -->|OYNA Sekmesi| HOME

    HOME -->|Alt Sekme: ODALAR| ROOMSTAB[Canlı ODALAR Sekmesi · Genişletilmiş Oda Tarayıcısı + Kodla Katıl + Lobi Oluştur · Dolu Odalar Pasif DOLU]
    ROOMSTAB -->|OYNA Sekmesi| HOME

    HOME -->|Alt Sekme: MAĞAZA| SOON[Şık Yakında Önizleme Kartı · Asker Görünür Kalır]
    SOON -->|OYNA Sekmesine Dön| HOME

    INV[Davet Linki /room/:code · Karbon Geçiş Kartı] -->|Nick yok| QN[Hızlı Kullanıcı Adı Karbon Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|OYNA: HIZLI MAÇ 1v1–2v2| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Tam Ekran 4 Sütunlu Bekleme Lobisi · 1.Silah/Op 2.Kırmızı 3.Mavi 4.Ayarlar/Başlat + Çekmece Sohbet]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|OYNA: BOT MAÇI BAŞLAT · 1v1/2v2 + Standart/Yıkıcı + Kolay/Orta/Zor| BOTMATCH[room:create_bot_match · Şifresiz Oda + Rastgele Operatörlü Bot Dolumu]
    BOTMATCH -->|Doğrudan Maça Giriş| DEPLOY[Karbon Maça Hazırlık · 4 Silahlı WeaponCardGrid · Yıkıcı Modda Yalnızca DT11 · 3 sn Koruma]

    HOME -->|Alt Sekme: ANTRENMAN veya Orta Kart: POLİGON ANTRENMAN| RANGE[Poligon Antrenman · Endüstriyel AVM + Karbon Üst Bar 1-7 + Sol Üst Mini Harita 12 Hedef]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Orta Kart / ODALAR: + LOBİ OLUŞTUR| CREATE[Lobi Oluştur Karbon Modalı · 1v1/2v2 · Standart/Yıkıcı Mod · 10Ö/25Ö/5dk/10dk · Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Karbon Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| JOINCHK{Oda Durumu & Kapasite?}
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| JOINCHK
    JOINCHK -->|Bekliyor + Boş/Bot Var · Bot varsa 1 bot çıkar| LOBBY
    JOINCHK -->|Oyunda + Boş/Bot Var| DEPLOY
    JOINCHK -->|Tümü Gerçek Oyuncuyla Dolu veya Maç Bitti| FULLERR[ROOM_FULL: Bu oda dolu. · İzleyici Yok]
    FULLERR --> HOME
    PWCHK -->|Oda Yok| ERR[Hata Bildirimi / Karbon Hata Kartı]

    LOBBY -->|Üst Bar: SOHBET Butonu| CHAT[Sağdan Açılan Taktik Sohbet Çekmecesi · Esc / Kapat]
    CHAT --> LOBBY
    LOBBY -->|Host: + Bot Ekle / Boşları Doldur / Botları Temizle / Format / Mod / Zorluk| LOBBY
    LOBBY -->|Host: MAÇI BAŞLAT| DEPLOY
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Endüstriyel AVM + 4 3D Operatör + Barrett M82 Dürbün + Mini Harita + Kill Feed 48×18]

    MATCH -->|Barrett M82 + Sağ Tık / Tablet ADS| SCOPE[Tam Ekran .sniper-scope-overlay · 3.2× Zoom · Mil-Dot + Kırmızı Nokta · 1P Silah Gizli · ~0.42× Hassasiyet]
    SCOPE -->|RMB Bırak / Reload / Slot Değiş / Q İğne / Ölüm| MATCH

    MATCH -->|Q Tuşu · Can < 100 · Hak 1| HEAL[0.60 sn 1P Can İğnesi Animasyonu · +30 HP · Yeşil Parıltı]
    HEAL --> MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Dürbün Kapanır · Koyu Kırmızı Vinyet]
    FALL -->|0.75 sn Tamamlandı| DEATH[Karbon Ölüm Ekranı · 5 sn Yeniden Doğuş Bekleme Kamerası Korunur · 4 Silahlı WeaponCardGrid]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · 3 sn Koruma + 1 Can İğnesi Q + Mod Ekipmanları]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Karbon Cam Skor Tablosu · BOT Rozeti + Ping: BOT · Yıkıcı Mod Rozeti · İzleyici Satırı Yok]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[Karbon ESC Ayarlar Menüsü · v1.3.2 · Tek Kaynaklı Esc Kapanışı]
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

## 2. Ekran 1 — Ana Ekran (`/`) (`v1.3.2` Taktik Menü + Canlı `OPERATÖRLER` + 4 Silahlı Cephanelik)

Ana ekran (`.app-shell.carbon-shell.carbon-shell--home`), arka planda `design/ref-home-menu.jpg` ve `frontend/public/assets/home-hero-bg.jpg` estetiğindeki endüstriyel pixel-art harabe + sağda tam boy büyük piksel asker içeren statik hero görselini (Seçenek A — canlı WebGL yok) ve `1920×1080` tam genişlik yerleşimi korur. `v1.3.2`'de sürüm rozeti **`v1.3.2`** olarak güncellenir ve Açık Odalar listesinde tüm slotları gerçek oyuncularla dolu odalar **`İZLE`** yerine pasif **`DOLU`** butonu gösterir.

### 2.1 Masaüstü `OYNA` Sekmesi Yerleşim İskeleti (`1920×1080` / `1440×900` / `1280×800`, 3 Bölgeli Taktik Düzen)

```text
╔════════════════════════════════════════════════════════════════════════════════════════════════════╗
║ breakshooter+ [v1.3.2]                    [● BAĞLI · 22ms] [👥 12 ÇEVRİMİÇİ] [? NASIL OYNANIR] [🔊] ║
╠════════════════════════════════════════════════════════════════════════════════════════════════════╣
║ [ OYNA ]  SİLAHLAR  OPERATÖRLER  ANTRENMAN  ODALAR  MAĞAZA[Yakında]  AYARLAR                       ║
║  ▀▀▀▀▀▀ (3px #DA463E aktif alt şerit)   ^ CANLI (Yakında etiketi kaldırıldı)                       ║
╠════════════════════════════════════════════════════════════════════════════════════════════════════╣
║  ▒▒▒ Arka Plan: Endüstriyel Pixel-Art Harabe + Sağda Büyük Piksel Asker (/assets/home-hero-bg.jpg) ║
║                                                                                                    ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓                                       ║
║  ┃ OYUNCU KİMLİĞİ   KAPLAN ┃  ┃▓▓ ÖZEL LOBİLER / ODA KODU ▓┃                  ┏━━━━━━━━━━━━━━━━━━┓ ║
║  ┃ [🧑‍✈️] Kaptan_99      ⫸  ┃  ┃ ODA KODU GİR:              ┃                  ┃ KESKİN NİŞ. ▁▃▅█┃ ║
║  ┃ 44×44  2–16 KRK·KAYDED. ┃  ┃ [ A7K9P2          ] [KATIL]┃     (BÜYÜK       ┃  ▄▄▄═══════════  ┃ ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┃ [    + LOBİ OLUŞTUR       ]┃     PİKSEL       ┃  ████████████▄   ┃ ║
║   ^ Seçili operatör avatarı   ┃ [ 🎯 POLİGON ANTRENMAN    ]┃     ASKER        ┃ Barrett M82      ┃ ║
║  ┏▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┓  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛     TAMAMEN      ┃ Hasar   ████████ ┃ ║
║  ┃ [  1v1  ]   [ ● 2v2  ]  ┃   ^ Kırmızı taktik çerçeve          AÇIK         ┃ Atış H. ██░░░░░░ ┃ ║
║  ┃  (3v3/4v4 KESİNLİKLE YOK)                                     VE           ┃ Menzil  ████████ ┃ ║
║  ┃ ┏━━━━━━━━━━━━━━━━━━━━━┓ ┃  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓     ENGELSİZ     ┃ Silahları Değ. → ┃ ║
║  ┃ ┃»     HIZLI MAÇ     «┃ ┃  ┃ AÇIK ODALAR (2)       [↻]  ┃     GÖRÜNÜR)     ┗━━━━━━━━━━━━━━━━━━┛ ║
║  ┃ ┃      HEMEN OYNA     ┃ ┃  ┃ [●TÜMÜ][BEKLEYEN][ŞİFRESİZ]┃                   ^ Tıkla -> SİLAHLAR ║
║  ┃ ┗━━━━━━━━━━━━━━━━━━━━━┛ ┃  ┃────────────────────────────┃                     4 Silah Destekli  ║
║  ┃  Uygun açık odaya gir   ┃  ┃ ┌────────────────────────┐ ┃                     Holografik Vitrin ║
║  ┗▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┛  ┃ │ AVM #1 [2v2][YıkıcıMod]│ ┃                                       ║
║   ^ Neon kırmızı çerçeve      ┃ │ 1+3 BOT/4  [KATIL]     │ ┃                                       ║
║                               ┃ └────────────────────────┘ ┃                                       ║
║  ┏━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┃ ┌────────────────────────┐ ┃                                       ║
║  ┃ BOTLARLA OYNA           ┃  ┃ │ AÇIK ODA BULUNAMADI    │ ┃                                       ║
║  ┃ [  1v1  ]   [ ● 2v2  ]  ┃  ┃ │ BAŞLAMAK İÇİN LOBİ     │ ┃                                       ║
║  ┃ [●STANDART][YIKICI MOD] ┃  ┃ │ OLUŞTUR                │ ┃                                       ║
║  ┃ [KOLAY · ●ORTA · ZOR ]  ┃  ┃ │ [  + LOBİ OLUŞTUR  ]   │ ┃                                       ║
║  ┃ [   BOT MAÇI BAŞLAT   ] ┃  ┃ └────────────────────────┘ ┃                                       ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛                                       ║
║   ^ Sol Sütun (3 kart)         ^ Orta Sütun (2 kart)          ^ Sağ Bölge (Asker + Holo Vitrin)    ║
╚════════════════════════════════════════════════════════════════════════════════════════════════════╝
```

### 2.1.1 Sekmeler, Kartlar ve Canlı Etkileşim Kuralları (`v1.3.0`)

- **Sol Sütun — 3 Ayrı Taktik Kart (`.home-col-left`)**:
  1. **`OYUNCU KİMLİĞİ`**: Seçili operatöre senkron **`44×44 px`** piksel avatar (`PixelOperatorAvatar operatorId={preferredOperator}` — tıklanınca `OPERATÖRLER` sekmesine gider), sağ üstte operatör adı (`KAPLAN` / `TİLKİ` / `KURT` / `ŞAHİN`), doğrudan düzenlenebilir büyük kullanıcı adı girişi (`2–16 karakter`, `breakshooter_nickname`), altında `2–16 KARAKTER · KAYDEDİLDİ` ve sağda dekoratif 3 kademeli çelik rütbe/şerit simgesi (`RankChevronGlyph`).
  2. **`HIZLI MAÇ`** (neon kırmızı çerçeveli + L-köşe vurgulu): Üstte AVM kurallarına göre **yalnızca `1v1` ve `2v2`** (varsayılan `2v2`; `3v3` ve `4v4` kesinlikle yok!), altında parıltılı kırmızı **`HIZLI MAÇ`** / `HEMEN OYNA` ana aksiyon butonu.
  3. **`BOTLARLA OYNA`**: Format (**`1v1`**, **`2v2`**; varsayılan `2v2`), Oyun Modu (**`STANDART`** / **`YIKICI MOD`** — `Sadece Pompalı`), Zorluk (**`KOLAY · ORTA · ZOR`**; varsayılan `ORTA`) ve koyu çelik-mavi **`BOT MAÇI BAŞLAT`** butonu (botlara maç başında 4 operatörden biri rastgele atanır).
- **Orta Sütun — 2 Taktik Kart (`.home-col-mid`)**:
  1. **`ÖZEL LOBİLER / ODA KODU`** (kırmızı taktik çerçeveli): `ODA KODU GİR:` + `A7K9P2` input + **`KATIL`**, altında **`+ LOBİ OLUŞTUR`** ve çelik-mavi **`POLİGON ANTRENMAN`** (`/poligon`).
  2. **`AÇIK ODALAR`**: Filtre sekmeleri (**`TÜMÜ`**, **`BEKLEYEN`**, **`ŞİFRESİZ`**) + kaydırılabilir oda listesi (`1v1`/`2v2`, `Yıkıcı Mod` rozeti, `{humanCount}+{botCount} BOT / {maxPlayers}`, `humanCount < maxPlayers` iken aktif **`KATIL`**, tüm slotlar gerçek oyuncularla doluysa `İZLE` yerine pasif **`DOLU`** butonu — `disabled`) + boş durumda **`AÇIK ODA BULUNAMADI / BAŞLAMAK İÇİN LOBİ OLUŞTUR`** + **`+ LOBİ OLUŞTUR`**.
- **Sağ Bölge — Hero Asker + Canlı Holografik Silah Vitrini (`.home-col-hero` & `.home-holo-weapon-card`)**:
  - Sağdaki büyük piksel asker tamamen açık görünür.
  - Sağ üstteki kırmızı holografik Silah Vitrini Kartı, `preferredWeapon` (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, **`Barrett M82`** — `text-transform: none` zorunlu) için `WeaponPixelSprite` siluetini, adını ve 3 stat çubuğunu (**Hasar / Atış Hızı / Menzil** — Barrett M82 için `%100 / %22 / %100`) gösterir; tıklandığında **`SİLAHLAR`** sekmesine geçer.
- **Canlı `SİLAHLAR` Sekmesi**:
  - Sol+orta alanda (`.home-stage--subview`, asker ve canlı holografik vitrin görünür) mevcut `WeaponCardGrid` ile **4 birincil silah** (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, **`Barrett M82`**) **`2×2`** ızgarada (`<= 600px` `1fr`) seçilir; seçim `localStorage` (`breakshooter_weapon`) ile kaydedilir ve holografik vitrin + deploy varsayılanıyla anında senkronlanır.
  - Altında 4 sabit yan ekipman kartı yer alır: **`Tisaş M1911`** (`[2]`), **`Taktik Bıçak`** (`[3]`), **`El Bombası`** (`[4]`) ve **`Can İğnesi`** (**`[Q]`**).
- **Canlı `OPERATÖRLER` Sekmesi (`v1.3.0` — Yalnızca Piksel-Art Portre Kartları, 3D WebGL YOK)**:
  - Üst menüde `OPERATÖRLER` sekmesinden `Yakında` etiketi kaldırılmıştır.
  - Sol+orta alanda (`.home-stage--subview`, sağdaki hero asker görünür kalır) **4 detaylı piksel-art portre kartı** **`2×2`** ızgarada (`<= 600px` `1fr`) sunulur:

```text
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ OPERATÖRLER        Tamamen kozmetik · Can, hız ve hitbox eşittir   ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ ┏▓▓ MİĞFERLİ         ✓ SEÇİLİ ▓▓┃ ┏━━ MİĞFERSİZ ━━━━━━━━━━━━━━━━━┓ ┃
┃ ┃      [ 96×96 Piksel Portre ]  ┃ ┃    [ 96×96 Piksel Portre ]   ┃ ┃
┃ ┃      Kaplan                   ┃ ┃    Tilki                     ┃ ┃
┃ ┃      3D taktik miğfer, ağır   ┃ ┃    Kısa dik saç, kulaklık    ┃ ┃
┃ ┃      hücum yeleği & eldiven   ┃ ┃    mikrofon & hafif yelek    ┃ ┃
┃ ┃      ■ Kırmızı / ■ Mavi uyumlu┃ ┃    ■ Kırmızı / ■ Mavi uyumlu ┃ ┃
┃ ┗▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┛ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ ┃
┃ ┏━━ BANDANALI ━━━━━━━━━━━━━━━━━┓ ┏━━ SAKALLI & BERELİ ━━━━━━━━━━┓ ┃
┃ ┃      [ 96×96 Piksel Portre ]  ┃ ┃    [ 96×96 Piksel Portre ]   ┃ ┃
┃ ┃      Kurt                     ┃ ┃    Şahin                     ┃ ┃
┃ ┃      Takım bandanası, sarkan  ┃ ┃    3D taktik bere, gür sakal ┃ ┃
┃ ┃      bağcık & açık kaslı kol  ┃ ┃    & ağır zırhlı omuzluk     ┃ ┃
┃ ┃      ■ Kırmızı / ■ Mavi uyumlu┃ ┃    ■ Kırmızı / ■ Mavi uyumlu ┃ ┃
┃ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ^ 3D WebGL önizleme YOKTUR · Seçim 'breakshooter_operator' kaydedilir
```

  - Seçilen operatör (`kaplan` | `tilki` | `kurt` | `sahin`, varsayılan `kaplan`) `localStorage: 'breakshooter_operator'` üzerine kaydedilir; `OYUNCU KİMLİĞİ` avatarı, Bekleme Lobisi oyuncu kartı, 1. şahıs el/kol görünümü ve sunucu/socket üzerinden tüm oyuncuların gördüğü 3D karaktere anında senkronlanır.
- **Canlı `ODALAR` Sekmesi**: Sol+orta alanda (`.home-stage--rooms`, asker görünür) genişletilmiş oda tarayıcısı (`ODA KODU GİR:` + `KATIL` + `+ LOBİ OLUŞTUR` + `TÜMÜ / BEKLEYEN / ŞİFRESİZ` filtreleri).
- **`MAĞAZA` Sekmesi (`Yakında`)**: `v1.3.0`'da yalnızca `MAĞAZA` `Yakında` rozeti taşır; tıklandığında kırmadan şık kırmızı-karbon `YAKINDA` kartı + `OYNA Sekmesine Dön` butonu açar.

### 2.2 Ana Sayfa 2 Katmanlı Üst Navigasyon (`.home-topbar` + `.home-subnav`, `v1.3.2`)

- **Üst Satır (`.home-topbar`, soldan sağa)**:
  - Sol: `breakshooter+` + kırmızı çerçeveli **`v1.3.2`** rozeti.
  - Sağ: (1) Yeşil noktalı **`BAĞLI · {ping}ms`**, (2) **`{n} ÇEVRİMİÇİ`**, (3) **`? NASIL OYNANIR`** (`HowToPlayModal`), (4) Hızlı **ses aç/kapa** (`settings.ts` senkron).
- **Alt Sekme Çubuğu (`.home-subnav`, soldan sağa)**:
  - **`OYNA`** (varsayılan aktif) · **`SİLAHLAR`** · **`OPERATÖRLER`** *(CANLI — `Yakında` rozeti yok)* · **`ANTRENMAN`** (`/poligon`) · **`ODALAR`** · **`MAĞAZA`** (`Yakında`) · **`AYARLAR`** (`EscSettingsModal mode="home"`).
- **Responsive Doğrulama**: `1920×1080`, `1440×900` ve `1280×800`'de her iki satır tek satırda taşmasız (`98 px` toplam); `1024×768` ve `390×844`'de `.home-topbar` zarifçe sarar ve `.home-subnav` yatay kaydırılabilir (`overflow-x: auto`) olarak **`0 px` sayfa yatay taşması** sağlar.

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
  6. **Yakınlaştır / Dürbün**: `<kbd>Sağ Tık</kbd>` · alt not: `1.10x–3.20x (Barrett M82 Tam Ekran Dürbün) · -%20 hareket hızı`
  7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / M1911 / Bıçak / Bomba`
  8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
  9. **Can İğnesi** (`grid-column: 1 / -1`, sol `3px #4ADE80` zümrüt aksan): **`<kbd>Q</kbd>`** · alt not: **`+30 HP · Her doğuşta 1 kez`** *(eski `E` tuşu boştur)*
  - **Alt Kısayol Şeridi**: `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü` *(eski `[Q] Hızlı Geçiş` tamamen kaldırılmıştır)*
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

### 2.4 Ana Sayfa Responsive Matrisi (`1920×1080`, `1440×900`, `1280×800`, `1024×768`, `390×844` — `v1.3.0`)

| Ekran | 2 Katmanlı Üst Bar & `OYNA` / `SİLAHLAR` / `OPERATÖRLER` / `ODALAR` Yerleşimi | Hero Asker & Holografik Silah Vitrini (`object-position`) | `HowToPlayModal` & `EscSettingsModal (home)` | Yatay Taşma |
| :--- | :--- | :---: | :--- | :---: |
| **Tam Genişlik Masaüstü (`1920×1080`)** | Üst satır `54px` + sekme barı `44px` tek satır; `width: 100%; max-width: none;`, `clamp(340px,19.5vw,410px)` + `clamp(348px,20vw,420px)` + hero; `SİLAHLAR` ve `OPERATÖRLER` `2×2` kart ızgarası | `52% 48%` — asker tam açık, sağ üstte `clamp(256px,15vw,300px)` holografik kart (`0 px` çakışma) | `HowToPlay`: `640px`, `Ayarlar`: karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Geniş Masaüstü (`1440×900`)** | Üst satır `54px` + sekme barı `44px` tek satır; `324px 332px minmax(260px, 1fr)` (`gap: 18px`); `SİLAHLAR` & `OPERATÖRLER` `2×2` kartlar | `52% 48%` — asker tam açık, sağ üstte `256px` holografik kart (`0 px` çakışma) | `HowToPlay`: `640px`, `Ayarlar`: karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Masaüstü (`1280×800`)** | Üst satır `54px` + sekme barı `44px` tek satır; `298px 306px minmax(240px, 1fr)` (`gap: 14px`); `SİLAHLAR` & `OPERATÖRLER` `2×2` kartlar | `52% 48%` — orta sütun ile asker ve `232px` holografik kart arasında `0 px` çakışma | `HowToPlay`: `640px`, `Ayarlar`: karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Tablet (`1024×768`)** | Üst satır `52px`, sekme barı `42px` (yatay kaydırılabilir); `repeat(2, minmax(0, 1fr))` Sol + Orta sütun, altında tam genişlik kompakt holografik vitrin; `OPERATÖRLER` `2×2` | `62% 42%` — koyu okunabilirlik perdesi + kompakt yatay holografik vitrin | `HowToPlay`: `640px`, `Ayarlar`: karbon modal + 2 sütun tuş özeti | **`0 px`** |
| **Telefon (`390×844`)** | Üst satır `flex-wrap: wrap` (kompakt `26px` kapsüller); sekme barı `40px` (`overflow-x: auto`); tek sütun `1fr` temiz dikey yığılma (`SİLAHLAR` & `OPERATÖRLER` `1fr`) | `68% 30%` — holografik vitrin tek sütun tam genişlik kart olarak yığılır | `calc(100vw - 24px)`, tek sütun tuş özeti + iç scroll | **`0 px`** |

---

## 3. Ekran 2 & 3 — Karbon Menü Modalları, Oda Geçiş Ekranı, Tam Ekran 4 Sütunlu Bekleme Lobisi (`/room/:code`) ve Karbon Silah Seçim Katmanları (`v1.3.2`)

### 3.1 Karbon Menü Modalları & `RoomPage` Geçiş Kartı

- **`CreateLobbyModal` (`v1.1.0` Korunur)**:
  - **Takım Formatı**: yalnızca **`1v1`** ve **`2v2`** (varsayılan `2v2`; `3v3` ve `4v4` AVM'den çıkarılmıştır).
  - **Oyun Modu**: **`Standart`** (varsayılan) ve **`Yıkıcı Mod`** (alt etiket: `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne`).
  - **Maç Bitiş Koşulu**: **`10 Öldürme`**, **`25 Öldürme`** (varsayılan), **`5 Dakika`**, **`10 Dakika`** (`3 Dakika` kaldırılmıştır).
  - **Opsiyonel Şifre**: Mevcut şifre alanı korunur.
  - *(Yol Haritası Notu — `v1.4.0` Büyük Harita: `4v4, 6v6, 8v8` ve `50/75/100 Öldürme, 15/20 Dakika` gelecek büyük haritaya ayrılmıştır; `v1.3.2` UI'da gösterilmez.)*
- **`PasswordPromptModal`**, **`QuickNicknameModal`**, **`HowToPlayModal`** ve Ana Sayfa **`EscSettingsModal` (`mode="home"`)** ortak koyu karbon modal stilini kullanır (`rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `rgba(7, 9, 13, 0.78)` + `blur(8px)` arka plan).
- **`RoomPage` Yükleme / Hata Ekranı** (`.carbon-shell--room`): Sakin 3D AVM (`/avm-hero-bg.webp`) karbon perdesi üstünde yapışkan karbon `.top-header` ve ortalanmış buzlu karbon durum kartı (`max-width: 440px`, üst `2px #DA463E`). Dolu veya bitmiş odaya davet linkiyle girildiğinde sunucudan `ROOM_FULL` (`"Bu oda dolu."`) döner ve karbon hata kartında gösterilir.

### 3.2 Tam Ekran 4 Sütunlu Bekleme Lobisi & Açılır-Kapanır Sohbet Çekmecesi (`WaitingLobbyView`, `.carbon-shell--lobby`, `v1.3.2`)

Bekleme Lobisi, Ana Sayfa ile birebir tam ekran genişlik/yükseklikte (`width: 100%; max-width: none; min-height: 100dvh;`) ve birebir `.tactical-card` / `.tactical-corner` / `.tactical-choice-btn` / `.btn-quick-match-hero` taktik karbon dilinde çalışır. Eski dar `1360px` konteyner, orta `İZLEYİCİ` sütunu, sabit sağ sohbet sütunu ve alt `.lobby-footer` şeridi **tamamen kaldırılmıştır**:

```text
╔══════════════════════════════════════════════════════════════════════════════════════════════════════════════╗
║ [← ÇIK] breakshooter+ [v1.3.2] | ZeyS · AVM Kapışma [2v2][25 Öld][Yıkıcı Mod]  [#2F2SLV][🔗 Davet][💬 SOHBET 2][🔊]║
╠══════════════════════════════════════════════════════════════════════════════════════════════════════════════╣
║  ┏━━━━━━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  ┏━━━━━━━━━━━━━━━━━━┓ ║
║  ┃ BAŞLANGIÇ SİLAHIN    ┃  ┃▓▓▓▓ 3px #DA463E aksan ▓▓▓▓┃  ┃▓▓▓▓ 3px #3B82F6 aksan ▓▓▓▓┃  ┃ MAÇ AYARLARI     ┃ ║
║  ┃ Ölüm ekranında değ.  ┃  ┃ ■ KIRMIZI TAKIM      2/2  ┃  ┃ ■ MAVİ TAKIM         1/2  ┃  ┃                  ┃ ║
║  ┃ ┌──────────────────┐ ┃  ┃───────────────────────────┃  ┃───────────────────────────┃  ┃ FORMAT           ┃ ║
║  ┃ │POMPALI  ✓ SEÇİLİ │ ┃  ┃ ┏━━━━━━━━━━━━━━━━━━━━━━━┓ ┃  ┃ ┏━━━━━━━━━━━━━━━━━━━━━━━┓ ┃  ┃ [ 1v1 ] [● 2v2 ] ┃ ║
║  ┃ │Beretta DT11 [🔫] │ ┃  ┃ ┃▌[👤]ZeyS (Sen) 👑22ms ┃ ┃  ┃ ┃▌[👤]Bora [BOT]        ┃ ┃  ┃                  ┃ ║
║  ┃ │8×10 · 6/30       │ ┃  ┃ ┃ Beretta DT11 · Kaplan ┃ ┃  ┃ ┃ Barrett M82 · Kurt    ┃ ┃  ┃ OYUN MODU        ┃ ║
║  ┃ └──────────────────┘ ┃  ┃ ┃ [Maviye Al]    ┌─────┐┃ ┃  ┃ ┃ [Kırmızıya] [✕]┌─────┐┃ ┃  ┃ [●STANDART]      ┃ ║
║  ┃ ┌──────────────────┐ ┃  ┃ ┃                │ 🔫  │┃ ┃  ┃ ┃                │ 🔫  │┃ ┃  ┃ [YIKICI MOD]     ┃ ║
║  ┃ │TAM OTO.          │ ┃  ┃ ┃                │88×33│┃ ┃  ┃ ┃                │88×33│┃ ┃  ┃                  ┃ ║
║  ┃ │Sarsılmaz MPT-76  │ ┃  ┃ ┗━━━━━━━━━━━━━━━━━━━━━━━┛ ┃  ┃ ┗━━━━━━━━━━━━━━━━━━━━━━━┛ ┃  ┃ BİTİŞ (2×2)      ┃ ║
║  ┃ │19/14/11 · 25/125 │ ┃  ┃ ┏━━━━━━━━━━━━━━━━━━━━━━━┓ ┃  ┃ ┌───────────────────────┐ ┃  ┃ [10 Öld][●25 Öld]┃ ║
║  ┃ └──────────────────┘ ┃  ┃ ┃▌[👤]Ege [BOT]  ┌─────┐┃ ┃  ┃ │       Boş Slot        │ ┃  ┃ [ 5 dk ][ 10 dk ]┃ ║
║  ┃ ┌──────────────────┐ ┃  ┃ ┃ Kwc M11 Uzi·Tilki│🔫 │┃ ┃  ┃ └───────────────────────┘ ┃  ┃                  ┃ ║
║  ┃ │HAFİF MAKİNELİ    │ ┃  ┃ ┃ [Maviye Al] [✕]└─────┘┃ ┃  ┃                           ┃  ┃ BOT ZORLUĞU      ┃ ║
║  ┃ │Kwc M11 Uzi  [🔫] │ ┃  ┃ ┗━━━━━━━━━━━━━━━━━━━━━━━┛ ┃  ┃                           ┃  ┃ [KOL][●ORT][ZOR] ┃ ║
║  ┃ │16/12/10 · 32/160 │ ┃  ┃                           ┃  ┃                           ┃  ┃                  ┃ ║
║  ┃ └──────────────────┘ ┃  ┃                           ┃  ┃                           ┃  ┃ ℹ Gerçek oyuncu  ┃ ║
║  ┃ ┌──────────────────┐ ┃  ┃                           ┃  ┃                           ┃  ┃ katılınca bot    ┃ ║
║  ┃ │KESKİN NİŞANCI    │ ┃  ┃                           ┃  ┃                           ┃  ┃ yerini bırakır.  ┃ ║
║  ┃ │Barrett M82  [🔫] │ ┃  ┃                           ┃  ┃                           ┃  ┃ [Doldur][Temizle]┃ ║
║  ┃ │100/80/70 · 5/25  │ ┃  ┃                           ┃  ┃                           ┃  ┃                  ┃ ║
║  ┃ └──────────────────┘ ┃  ┃                           ┃  ┃                           ┃  ┃ ┏━━━━━━━━━━━━━━┓ ┃ ║
║  ┃ ──────────────────── ┃  ┃                           ┃  ┃                           ┃  ┃ ┃»MAÇI BAŞLAT «┃ ┃ ║
║  ┃ OPERATÖR (2×2)       ┃  ┃ [    Bu Takımdasın      ] ┃  ┃ [    Takım Değiştir   ] ┃  ┃ ┃   MAÇA GEÇ   ┃ ┃ ║
║  ┃ [●👤Kaplan][👤Tilki] ┃  ┃ [      + BOT EKLE       ] ┃  ┃ [      + BOT EKLE     ] ┃  ┃ ┗━━━━━━━━━━━━━━┛ ┃ ║
║  ┃ [ 👤Kurt  ][👤Şahin] ┃  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  ┗━━━━━━━━━━━━━━━━━━┛ ║
║  ┗━━━━━━━━━━━━━━━━━━━━━━┛                                                                                    ║
║   1. Sütun: Silah + Op       2. Sütun: Kırmızı Takım       3. Sütun: Mavi Takım         4. Sütun: Ayarlar    ║
╚══════════════════════════════════════════════════════════════════════════════════════════════════════════════╝
                                                                               ▲ Üst [💬 SOHBET 2] → Sağdan
                                                                                 380px Sohbet Çekmecesi Açılır
```

- **Bekleme Lobisi `v1.3.2` Davranış & Kural Özeti**:
  - **İzleyici Yok**: Orta `İZLEYİCİ` sütunu, `İzleyici Ol` ve host `İzle` butonları tamamen kaldırılmıştır. Oyuncular yalnızca `KIRMIZI TAKIM` veya `MAVİ TAKIM` arasında geçiş yapar.
  - **Oyuncu Kartı Sağında Silah Görseli**: Hem gerçek oyuncuların hem botların kartının sağ tarafında seçili silahın **`88×33 px`** (mobil `72×27 px`) **`WeaponPixelSprite`** vitrini bulunur (`.lobby-player-weapon-preview`); sol tarafta `24×24` operatör avatarı, ad, varsa `.bot-badge` (`BOT`) / `(Sen)` / `Host` tacı / ping, `{Silah Adı} · {Operatör Adı}` (`text-transform: none`) ve host aksiyonları (`Maviye Al`/`Kırmızıya Al` + `✕`) düzenli hizalanır.
  - **Açılır-Kapanır Sohbet Çekmecesi (`.lobby-chat-drawer`)**: Varsayılan kapalıdır. Üst çubuktaki **`SOHBET`** butonu (kapalıyken yeni mesajlarda kırmızı okunmamış sayaç rozetiyle) tıklandığında sağdan `380 px` (mobil `100vw`) kayan karbon sohbet çekmecesi açılır; **`Esc`**, `×` butonu veya karartma backdrop'a tıklanınca kapanır.
  - **4. Sütun Maç Ayarları & Akıllı Format Küçültme**: Host `1v1` / `2v2`, `STANDART` / `YIKICI MOD`, `10 Öld` / `25 Öld` / `5 dk` / `10 dk`, `KOLAY` / `ORTA` / `ZOR`, `Boşları Doldur`, `Botları Temizle` ve neon-kırmızı **`.btn-quick-match-hero` (`MAÇI BAŞLAT`)** aksiyonlarını yönetir (Host değilse salt-okunur taktik rozetler + bekleme etiketi görünür). Host `2v2 → 1v1` küçültürken: (1) önce fazla botlar çıkarılır, (2) taşan gerçek oyuncu varsa karşı takımda boş yer veya bot yerine taşınır, (3) toplam gerçek oyuncu yeni kapasiteyi (`cap * 2`) aşıyorsa sunucu net Türkçe hata mesajıyla reddeder ve toast gösterilir.
  - **Responsive Kırılımlar (`0 px` Yatay Taşma)**:
    - **Masaüstü (`>= 1280px`: `1920×1080`, `1440×900`, `1280×800`)**: 4 sütun yan yana (`"loadout red blue controls"`), tam ekran yükseklik.
    - **Tablet (`721–1279px`: `1024×768`)**: `2×2` ızgara — üst sırada `Kırmızı Takım` + `Mavi Takım` yan yana, alt sırada `Silah & Operatör` + `Maç Ayarları & Maçı Başlat` yan yana (`"red blue" "loadout controls"`).
    - **Mobil (`<= 720px`: `390×844`)**: Tek sütun (`1fr`) dikey akış (`"red" "blue" "loadout" "controls"`), `.lobby-topbar` esnek sarım, `100vw` sohbet çekmecesi → **`0 px` yatay taşma**.

### 3.3 Cephanelik Silah Kartları (`WeaponCardGrid`) ve Karbon `DeployOverlay` / `DeathOverlay` (`v1.3.2`)

- **`WeaponCardGrid` (`v1.3.2` — 4 Silahlı Cephanelik + Dikey Lobi Modu)**: Ana Sayfa `SİLAHLAR`, Bekleme Lobisi 1. sütun, `DeployOverlay`, `DeathOverlay` ve Poligon `EscSettingsModal` (`compact`) içinde tek paylaşımlı bileşen olarak koyu karbon cephanelik görünümünü sunar:
  - **Responsive 4 Silah Düzeni**: Ana Sayfa `SİLAHLAR`, `DeployOverlay`, `DeathOverlay` ve `EscSettingsModal` içinde **`2×2`** (`repeat(2, minmax(0, 1fr))`); **Bekleme Lobisi 1. sütununda (`layout="vertical"`) dikey tek sütun (`1fr`) kompakt taktik kart listesi**; telefonda (`<= 600px`) tüm yüzeylerde **`1fr`**.
  - Koyu karbon gövde (`#141820`), net `#0B0E14` silah tipi üst bandı, `54px` (`390px` telefonda overlay içi `40px`) karanlık önizleme vitrininde ortalanmış **`104×39 px` (`8:3`)** `WeaponPixelSprite`, seçili durumda keskin **`#DA463E`** çerçeve + sol `3px` kırmızı üst bant aksanı + kırmızı vitrin arka parıltısı + **`✓ SEÇİLİ`** rozeti.
  - **Hover Cilalaması**: Seçili kart üzerine gelindiğinde (`.weapon-card.selected:hover:not(:disabled)`) `#DA463E` kırmızı çerçeve ve kırmızı üst gövde parıltısı korunur.
  - Kartlarda ateş hızı `/sn` HİÇ gösterilmez; silah adlarında **`text-transform: none`** zorunludur:
    - `[1]` `Beretta DT11`: `8×10 · 6/30`
    - `[2]` `Sarsılmaz MPT-76`: `Kafa 19 · Üst 14 · Alt 11 · 25/125`
    - `[3]` `Kwc M11 Uzi`: `Yakın-Orta · Çok Seri · Kafa 16 · Üst 12 · Alt 10 · 32/160`
    - `[4]` **`Barrett M82`**: `Uzak Mesafe · Keskin Dürbün · Kafa 100 · Üst 80 · Alt 70 · 5/25`
- **Başlangıç Silahın açıklaması (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
- **Tisaş M1911 sabit yan silahı**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (Kafa 16 · Üst 12 · Alt 10 · 7/21)`** ile başlar.
- **Karbon `DeployOverlay` & `DeathOverlay` (`v1.3.0`)**:
  - Koyu karbon dış çerçeve (`rgba(18, 22, 30, 0.96)`, üst `2px #DA463E`, `8px` keskin köşe, `--carbon-backdrop` + `blur(8px)`); içindeki 4 silahlı `WeaponCardGrid` (`2×2` masaüstü/tablet, `1fr` telefon, `showHotkeys={true}` `[1]–[4]`) ile `390×844` telefonda dahi `max-height: calc(100dvh - 20px)`, `overflow-y: auto` ve **`0 px` yatay taşma** sağlanır.
  - **`DeathOverlay` Öldüren Bot Satırı**: `lastDeath.killerIsBot === true` iken öldüren adının hemen yanında `.bot-badge` (`BOT`) gösterilir: **`Kaya`** `[BOT]` **`seni [Keskin Nişancı Tüfeği] Barrett M82 ile vurdu.`** `[KAFA]`.
  - **`Yıkıcı Mod` (`gameMode === 'shotgun_only'`, `v1.3.0`)**: `Beretta DT11` otomatik seçili ve aktif olur; `Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve **`Barrett M82`** kartlarının tamamı kilitli/devre dışı görünür (`disabled`, `aria-disabled="true"`, `opacity: 0.36`, `grayscale(0.75)`, `Kilitli` rozeti); tüm oyuncular ve botlar zorunlu `Beretta DT11` ile oynar.
  - Alt notlar:
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([Q] +30 HP) verilir · Canlıyken ana silah değiştirilmez.` *(Yıkıcı Mod'da: `Yıkıcı Mod · Yalnızca Beretta DT11, Taktik Bıçak ve 1 can iğnesi ([Q] +30 HP) aktiftir.`)*
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] +30 HP) yenilenir.` *(Yıkıcı Mod'da: `Yeniden doğuşta 3 saniye hasar koruması, Beretta DT11 cephanesi ve 1 can iğnesi ([Q] +30 HP) yenilenir.`)*

---

## 4. Ekran 4 — Poligon Antrenman Modu (Endüstriyel AVM + 7 Ekipmanlı Karbon Üst Bar & Mini Harita · `v1.3.0`)

### 4.1 Karbon Poligon Üst Barı (`.hud-poligon-capsule`, `[1]-[7]`) ve Sol Üst Mini Harita (`12` Hedef)

```text
┌─────────┐             ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
│ ┏━━K━━┓ │             ┃▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 2px #67CEFF taktik şerit ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓┃
│ ┃ •  •┃ │             ┃  POLİGON ANTRENMAN     Yıkılan Hedef: 14     [Kafa -100]           ┃
│ ┃  ▲  ┃ │             ┃  [1] Beretta DT11 [2] MPT-76 [3] Kwc M11 Uzi [4] Barrett M82       ┃
│ ┃•   •┃ │             ┃  [5] M1911        [6] Bıçak  [7] Bomba ×1                          ┃
│ ┗━━━━━┛ │             ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
└─────────┘               ^ 6px karbon cam · Endüstriyel AVM dokuları + 7 düğmeli bar
 ^ 168×168 kare mini harita (ayakta olan 12 Poligon hedefi altın #FBBF24 nokta olarak görünür)
```

- **Endüstriyel AVM & 4 Operatör Uyumu**: Poligon sahnesi yeni 14 endüstriyel `MapMaterialId` dokusunu, sıcak amber/soğuk çelik ışığı, hafif atmosferik sisi ve oyuncunun seçtiği operatörün 1P el/kol görünümünü kullanır.
- **Bölgesel Vuruş Geri Bildirimi & Barrett M82 Testi (`poligonLastDamageText`, `v1.3.0`)**:
  - `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, **`Barrett M82`** ve `Tisaş M1911` ile hedef mankenlere yapılan atışlar bölge adını gösterir:
    - Kafa: **`Kafa -19`** / **`Kafa -16`** / **`Kafa -100`** (Barrett M82 tek vuruşta mankeni indirir) / **`Kafa -16`**
    - Üst Gövde: **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -80`** / **`Üst Gövde -12`**
    - Alt Gövde: **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -70`** / **`Alt Gövde -10`**
  - Poligon'da **`[4]` Barrett M82** ile sağ tık `.sniper-scope-overlay` (`3.2×` zoom), `adsSpreadRad: 0.0006` dürbün isabeti, yüksek hip-fire sapması ve `2.6 sn` şarjör değişimi anında test edilebilir.
- **Poligon Pointer-Lock Karbon Kartı (`GameView.tsx`)**: `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır / dürbün · Scroll ekipman · 1-4 silah · 5 M1911 · 6 bıçak · 7 bomba · ESC menü`.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Endüstriyel AVM, 4 3D Operatör, Barrett M82 Dürbün & Korunan Çekirdek HUD (`v1.3.0`)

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
║▓                                                                  25 / 125        ▓║
║▓                                                            [1🔫][2🔫][3🔪][4💣×1]▓║
║▓▓▓                                                 (Yıkıcı Mod: [1🔫][3🔪]) ↕Scr ▓▓▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Q Can İğnesi + HP            (İzleyici çubuğu kaldırıldı) ^ Sağ alt: Slot Şeridi
```

### 5.2 Sol Üst Kare Taktik Mini Harita (`MinimapRadar`) Akış & Taktik Kuralları (`v0.9.0` #3)

1. **Oyuncu Merkezli Dönen Radar**:
   - Yerel oyuncu karenin tam merkezindedir ve daima **yukarıya** (`-Y`) bakar; `AVM_MAP_COLLIDERS` (dış duvarlar, bölme duvarları, sütunlar, orta/alçak siperler, merkez fıskiye, Kırmızı/Mavi spawn bölge tonları) oyuncunun `(x, z, yaw)` değerine göre gerçek zamanlı döner.
   - Karenin iç kenarında dönen küçük **`K`** (Kuzey / `-Z`) işareti bulunur; merkezden kenara sabit **`20 m`** (`RADAR_CONFIG.rangeMeters = 20`) kapsanır.
2. **Ateş Edince Göster Taktik Görünürlüğü**:
   - **Merkez (Oyuncu)**: Yüksek kontrastlı beyaz yön oku/üçgeni + hafif yarı saydam `90°` bakış konisi (FOV konisi).
   - **Takım Arkadaşları (Canlı)**: Her zaman takım renginde (`#FF5A52` / `#60A5FA`) nokta olarak görünür.
   - **Düşmanlar**: Varsayılan olarak **GİZLİDİR**. Ateşli silah (`primary` / `pistol`) ile ateş ettiklerinde (`match:shot`) son ateş konumunda parlak düşman sinyali (blip + ilk `650 ms` genişleyen nabız halkası) belirir ve **`2.5 sn`** (`RADAR_CONFIG.enemyRevealDurationMs = 2500`) boyunca kademeli sönümlenerek kaybolur (düşman ölürse aktif pini temizlenir). Ateş konumu `20 m` menzil dışındaysa karenin kenarına kenetlenen küçük yön üçgeni gösterilir.
   - **Bomba Patlaması (`1.2 sn`)**: `match:grenade:explode` anında patlama noktasında `1.2 sn` (`RADAR_CONFIG.grenadePingDurationMs = 1200`) genişleyen turuncu dalga halkası (`#FB923C`) oynar.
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
   - Çok oyunculuda **`Q`** tuşuna basıldığında yalnızca `healCharges > 0 && hp < 100 && !isHealing` (ve canlı, ölüm/bomba kilidi yok) iken sunucuya `player:heal` gönderilir ve 0 ms gecikmeyle yerel `0.60 sn` 1P şırınga vurma animasyonu + `playHealInjectStart()` başlar. `100 HP` iken iğne boşa harcanmaz.
   - `600 ms` boyunca oyuncu yürüyebilir, eğilebilir ve zıplayabilir; ancak ateş, bıçak, bomba, şarjör doldurma ve slot değişimi kilitlidir (devam eden reload/ADS iptal edilir).
   - `600 ms` tamamlandığında (oyuncu hâlâ canlıysa) `match:heal` (`phase: 'complete'`) gelir: can `+30 HP` (tavan `100 HP`) artar, `playHealComplete()` çalar, **`0.42 sn`** yumuşak yeşil köşe parıltısı (`.heal-corner-vignette`) ve `.hud-vitals-cluster` üst kenarından (`bottom: calc(100% + 8px)` — doğrudan yeşil `+` ikonunun **`8 px` üstünden**, sıfır çakışmayla) yükselen **`+30 HP`** bildirimi görünür. Enjeksiyon bitmeden ölünürse can eklenmez; sonraki doğuşta `healCharges` tekrar **`1`** olur.
   - **Ölçek & Taşmasızlık**: Masaüstü `16×16` `+` + `56×56` şırınga + `36 px Q`, tablet `14×14` `+` + `48×48` şırınga + `30 px Q`, telefon `12×12` `+` + `40×40` şırınga + `26 px Q`. Telefonda toplam slot genişliği `~70 px`, HP bloğu `~112 px`, toplam yükseklik `~86 px` olduğundan sola yaslı blok `390 px` ekranı taşırmaz.
2. **Sağ Üst Kill Feed Silah Simgeleri + Kompakt `BOT` Rozeti (`v1.3.0`)**: `.kill-feed-weapon-icon` her satırda silah adının yerini alır; tüm **7** kaynak için keskin pixel-art sprite (`WeaponPixelSprite` — **`Barrett M82`** dahil) kullanılır. **Masaüstü ve tablette `48×18 px`** (`flex: 0 0 48px`, `WeaponPixelSprite width={48} height={18}`), **telefonda (`<= 600px`) `36×14 px`** (`flex-basis: 36px`) korunur. Öldüren veya ölen bot ise (`killerIsBot` / `victimIsBot`) ilgili ismin hemen sağında `.bot-badge.is-micro` (`BOT`) yer alır. `390×844` telefonda sol üst `96×96` mini harita ile **`0 px` çakışmasızlık** için `.kill-feed` `max-width: calc(100vw - 118px)` ve `.kill-feed-name` `max-width: 72px; overflow: hidden; text-overflow: ellipsis;` korunur.
   - **Maç İçi Sistem Bildirimi (`v1.3.2`)**: İzleyici çubuğu (`.hud-spectator-pill`) kaldırılmıştır; ölüm sonrası 5 sn yeniden doğuş bekleme kamerası (`DeathOverlay` + `0.75 sn` düşüş) korunur. Gerçek oyuncu bir botun yerine maça katıldığında gelen sistem mesajı koyu karbon `info` toast'ı olarak görünür.
   - **3D Sahne, 4 Operatör & Endüstriyel AVM Uyumu**: Gerçek oyuncular seçtikleri operatörle (`Kaplan`, `Tilki`, `Kurt`, `Şahin`), botlar rastgele atanan operatörle endüstriyel AVM haritasında yüksek takım-şerit kontrastıyla görünür.
2b. **Barrett M82 Tam Ekran Keskin Nişancı Dürbün Akışı (`.sniper-scope-overlay`, `v1.3.0`)**:
```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║████████████████████████████   ╭───────────────────╮   █████████████████████████████║
║████████████████████████     ╭─╯         ┃         ╰─╮     █████████████████████████║
║█████████████████████       ╱            ·            ╲       ██████████████████████║
║███████████████████        │             ·             │        ████████████████████║
║██████████████████         │ ━━━━ · · · [●] · · · ━━━━ │         ███████████████████║
║███████████████████        │             ·             │        ████████████████████║
║█████████████████████       ╲            ·            ╱       ██████████████████████║
║████████████████████████     ╰─╮     3.2× · .50    ╭─╯     █████████████████████████║
║████████████████████████████   ╰───────────────────╯   █████████████████████████████║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Siyah vinyet maskesi + ince artı kılı + 4 yön mil-dot + kırmızı #FF3B30 merkez nokta
  ^ 3.2× FOV zoom (23.44°) · 1P Barrett M82 gizli · ~0.42× fare hassasiyeti · HUD üstte kalır
```
   - Yalnızca `Barrett M82` aktifken sağ tık (`RMB`, tablette `[⊕ Nişan]` ADS düğmesi) ile açılır; şarjör değişimi, silah/slot değişimi, `Q` can iğnesi, ölüm, `Esc` menüsü veya pointer-lock çıkışı anında otomatik kapanır.
   - Dürbün açıkken `adsSpreadRad: 0.0006` (nokta isabeti), dürbünsüz yüksek hip-fire dağılması (`base 0.045 / move 0.075 / air 3.0×`) geçerlidir.
3. **Belirginleştirilmiş 4 Köşe Hasar Vinyeti (korunur)**:
   - Hasar alındığında ekranın 4 köşesinde **`48% 48%`** elipsler + `inset 0 0 68px` kenar derinliğiyle (`--hud-damage-corner` `0.94`, `--hud-damage-corner-mid` `0.56`) belirgin kırmızı parlama oluşur (`computeDamageCornerPeak`: `11 HP → 0.637`, `14 HP → 0.669`, `19 HP → 0.723`, `30 HP → 0.840`, `45+ HP → 1.000`; sönüm `0.46 / 0.56 / 0.68 sn`); `<= 30 HP` iken `36% 36%` elipslerle `0.20..0.44` nefes ritmi sürer. **Merkez nişangah ve orta ekran `%100` şeffaf kalır**, `damage-arc-svg` (`z-index: 4`) net seçilir.
4. **`C` Eğilme Aç/Kapa (Toggle) & `Ctrl` Basılı Tutma (korunur)**:
   - Masaüstünde `KeyC` (`!e.repeat`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld)`).
   - Ölüm (`startLocalDeathFall` veya canlı->ölü), yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır.
   - Alçak engel altında `C` ile kapatıldığında `canStandUp` kontrolü üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.
   - Çok oyunculu pointer-lock ipucu (`GameView.tsx`, `v1.1.0`): `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · Q can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · R şarjör · Tab skor · ESC menü`.
5. **Üst Orta Pixel-Art Skor Tabelası, Silah Dengesi, `Yıkıcı Mod` Slot Kısıtlaması & Silah Bazlı ADS**:
   - `Yıkıcı Mod` (`gameMode === 'shotgun_only'`) aktifken sağ alt `.hud-slot-strip` içinde **Slot `2` (Tisaş M1911) ve Slot `4` (El Bombası) gizlenir/kapalı tutulur**; yalnızca Slot `1` (`Beretta DT11`), Slot `3` (`Taktik Bıçak`) ve sol alt Can İğnesi (`Q`) aktiftir.
   - `Beretta DT11` (`1.75/sn`, `6/30`, `1.10x`), **`Sarsılmaz MPT-76`** (`25/125`, `19/14/11`, `9.0/sn`, `moveSpreadRad: 0.01521`, `1.25x`), `Kwc M11 Uzi` (`32/160`, `16/12/10`, `1.20x`), **`Barrett M82`** (`5/25`, **`100/80/70`**, `0.75/sn`, `reload: 2.6 sn`, `moveSpeed: 0.90×`, **`3.20x` tam ekran dürbün**, `adsSpreadRad: 0.0006`), **`Tisaş M1911`** (`7/21`, `16/12/10`, `1.15x`), `Bıçak` (`50`), **`El Bombası`** (`30`, her doğuşta `1` adet) uygulanır.
   - `DeathOverlay` alt notu: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] +30 HP) yenilenir.` *(Yıkıcı Mod'da: `Yeniden doğuşta 3 saniye hasar koruması, Beretta DT11 cephanesi ve 1 can iğnesi ([Q] +30 HP) yenilenir.`)*
   - Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` kullanılır (**masaüstü & tablet `48×18 px`**, **telefon `36×14 px`**, **`Barrett M82` dahil**); tam silah adı (`Kwc M11 Uzi`, `Barrett M82` dahil) `aria-label` olarak korunur ve varsa `KAFA` rozeti ikondan hemen sonra gelir.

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
2. **Tablet Sol Alt `+` & Şırınga (`Q`) HUD + Sağ Alt `İğne`, `[⊕ Nişan]` Barrett Dürbün & `Yıkıcı Mod` Şeridi (`1024×768`)**:
   - Sağ alt `.touch-action-cluster` (`right: 24px; bottom: 150px;`) `54×54px` Can İğnesi (`PixelSyringeGlyph size={18}`), sol alt `.hud-vitals-cluster` (`bottom: 20..124px`, `Q` harfi) ve `.touch-joystick` (`bottom: 144px`, `20 px` temiz açıklık) ölçüleri bozulmadan korunur. `Barrett M82` eldeyken `[⊕ Nişan]` düğmesi tam ekran `.sniper-scope-overlay` dürbününü açar/kapatır ve dokunmatik bakış hassasiyetini `~0.42×` yumuşatır. `Yıkıcı Mod` aktifken tablet ekipman şeridinde yalnızca `[Silah]` ve `[Bıçak]` görünür (`[M1911]` ve `[💣]` gizlenir).
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Ana sayfa 2 katmanlı üst navigasyonu (`.home-topbar` `flex-wrap` + `.home-subnav` yatay kaydırılabilir) ve tek sütunlu dikey yığılmış taktik kartlar (`OYUNCU KİMLİĞİ` → `HIZLI MAÇ` → `BOTLARLA OYNA` → `Holografik Silah Vitrini` → `ÖZEL LOBİLER / ODA KODU` → `AÇIK ODALAR`) ile **`0 px` sayfa yatay taşması** sağlanır.
   - Oyun içi HUD: Üst kontrol barı (`y: 8..36px`) ve üst orta skor kapsülü (`y: 44..92px`) altında `.hud-top-left` **`top: 100px; left: 8px;`** (Poligon'da **`top: 156px; left: 8px;`**) konumlanır; **`96×96 px`** kare mini harita (`x: 8..104px`) ve altında karbon `.hud-spawn-shield` (`min-width: 148px`), sağ üst Kill Feed (**`36×14 px`** silah simgesi + `.bot-badge.is-micro` + `.kill-feed-name { max-width: 72px; }` + `max-width: calc(100vw - 118px)`) ve sol alt vitals (`y: 686..772px`) ile **`0 px` çakışma** üretir. Altta karbon `.phone-info-banner` (`bottom: 10..58px`, sol `3px #FBBF24`) korunur.
   - Karbon `DeployOverlay` & `DeathOverlay` (`killerIsBot` için `.bot-badge` destekli): `max-height: calc(100dvh - 20px)`, `overflow-y: auto`, `40px` kompakt silah vitrini ve tam genişlik `Maça Gir` CTA'sı ile **`0 px` yatay taşma** ve rahat dikey sığma.

---

## 7. Ekran 7 — Karbon Cam Oyun İçi `Tab` / Tablet Skor Tablosu (`ScoreboardOverlay` — `v1.3.2`)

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
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ^ 8px keskin karbon cam (rgba(15,18,25,0.94) + blur 14px) · İzleyici satırı kaldırıldı
```

- `Tab` basılı tutulduğunda (tablette üstteki `[📊 Skor]` toggle ile) açılır; açıkken sol üst mini harita gizlenir.
- Başlık satırında `gameMode === 'shotgun_only'` ise kompakt **`.badge-destructive-mode`** (`Yıkıcı Mod`) gösterilir.
- Koyu karbon cam gövde, `1px` keskin kenarlıklar, `3px` Kırmızı `#DA463E` / Mavi `#3B82F6` takım başlık aksanları, `#4ADE80` kare canlı / `#FF9088` `✕` ölü simgesi ve yerel oyuncu satırında sol `3px` `#DA463E` şerit korunur.
- **Bot Satırı**: `p.isBot === true` iken oyuncu adının yanında `.bot-badge.is-compact` (`BOT`) görünür; `Ping` sütununda `0 ms` yerine sade **`BOT`** (`.scoreboard-ping-bot`) yazar.

---

## 8. Ekran 8 & 9 — Ortak Karbon Ayarlar Menüsü (`EscSettingsModal`) ve Karbon Maç Sonu Ekranı (`MatchEndOverlay` — `v1.3.2`)

- **Ortak Karbon Ayarlar Menüsü (`EscSettingsModal` — Ana Sayfa `mode="home"` & Oyun İçi `ESC`)**:
  - Hem Ana Sayfa alt sekme çubuğundaki **`AYARLAR`** öğesinden (`mode="home"`, `closeOnEscape={true}`, alt çubukta `Ayarlar otomatik kaydedilir.` + `Kapat`) hem de canlı maç/Poligon içinden `Esc` ile (`mode="multiplayer" | "poligon"`, `closeOnEscape={false}`, alt çubukta `Odadan Çık` / `Lobiye Dön` / `Oyuna Dön`) **birebir aynı** karbon modal açılır: üst `2px #DA463E` aksan, **`[v1.3.2]`** karbon sürüm rozeti, fare hassasiyeti (`0.20–3.00`), ana ses (`0–100` + sessiz), grafik kalitesi (`Standart` / `Performans`), `FPS + Ping` toggle anahtarı ve güncel kompakt **Tuş Özeti** (`Q` Can İğnesi `+30 HP`, `Sağ Tık` Nişan / Barrett Dürbün, `1–4` Slot, `E` boş; Poligon'da `1-4 ana silah · 5 M1911 · 6 bıçak · 7 bomba · Q iğne · Scroll`).
- **Tek Kaynaklı `Escape` Kapanışı (Oyun İçi)**: Canlı maçta veya Poligon'da `EscSettingsModal` açıkken `Esc` tuşuna basıldığında yalnızca `GameView.tsx` tek dinleyicisi çalışır; Ana Sayfa modunda (`mode="home"`) `Modal` kendi `closeOnEscape={true}` ile kapanır ve odağı `AYARLAR` sekme öğesine döndürür.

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
