# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v1.3.2`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v1.3.2'` (hedef paket sürümü `1.3.2` — 4 `package.json`, `<title>breakshooter</title>`, `<meta name="theme-color" content="#0D0F13" />`, tüm arayüz Türkçe).
> **UI & 3D Estetik Yönelimi — `v1.3.2` (Tam Ekran 4 Sütunlu Bekleme Lobisi Yenilemesi + İzleyici Özelliğinin Tamamen Kaldırılması)**: Ana sayfa (`/`), `design/ref-home-menu.jpg` ve `frontend/public/assets/home-hero-bg.jpg` estetiği üzerine kurulu 2 katmanlı üst navigasyonu, 3 bölgeli kırmızı-karbon `OYNA` düzenini, canlı `SİLAHLAR`, canlı `OPERATÖRLER`, canlı `ODALAR` ve `Yakında` etiketli `MAĞAZA` sekmelerini korur. `v1.3.2`'de **Bekleme Lobisi (`WaitingLobbyView`)** dar ortalı kutudan (`max-width: 1360px`) ve alt `lobby-footer` şeridinden tamamen çıkarılarak Ana Sayfa ile birebir görsel dilde (`.tactical-card`, `.tactical-corner`, `.tactical-choice-btn`, `.btn-quick-match-hero`) **tam ekran genişlikte (`width: 100%; max-width: none; min-height: 100dvh`) 4 sütunlu** taktik karbon düzene geçirilir (`1. Silah & Operatör` | `2. Kırmızı Takım` | `3. Mavi Takım` | `4. Oyun Formatları & Maçı Başlat`); takım oyuncu kartlarının sağ tarafında seçili silahın piksel-art görseli (`WeaponPixelSprite`) yer alır ve sabit sohbet sütunu üst çubuktaki okunmamış sayaçlı **`SOHBET`** butonuyla açılıp kapanan sağ çekmeceye (`.lobby-chat-drawer`) taşınır. **İzleyici ("İzleyici Ol" / `spectator`) özelliği** `shared/`, `backend/` ve `frontend/` genelinden (lobi sütunu, host `İzle` butonu, açık odalar `İZLE` → pasif `DOLU`, maç içi `.hud-spectator-pill` ve `ScoreboardOverlay` izleyici satırı) tamamen kaldırılır. Tüm `v1.1.0`–`v1.3.0` kuralları (4 seçilebilir 3D operatör, endüstriyel AVM 14 doku, `Barrett M82` + `.sniper-scope-overlay`, `Q` Can İğnesi / `E` boş, AVM `1v1` & `2v2`, `10/25 Öldürme` & `5/10 Dakika`, `Yıkıcı Mod`, `EscSettingsModal`, Bot Sistemi, `MinimapRadar`, `48×18`/`36×14` Kill Feed ve `Kwc M11 Uzi` `text-transform: none`) eksiksiz korunur.
> **Korunacak Çekirdek HUD Sözleşmesi (`v1.3.2`)**: Mevcut can göstergesi (`♥ 100 HP`), arkaplansız küçük yeşil `+` + 45° çapraz şırınga + **`Q`**, `160×160` dinamik nişangâh + hitmarker + hasar yön yayı + 4 köşe hasar vinyeti, Barrett M82 dürbün açıkken devreye giren tam ekran `.sniper-scope-overlay`, sağ üst öldürme akışı (`48×18` / `36×14` silah ikonları — Barrett M82 dahil + `KAFA` + kompakt `BOT` rozeti), sağ alt ekipman sprite/sayaç/slot şeridi (`Standart` modda 4 slot, `Yıkıcı Mod`'da yalnızca Slot 1 Pompalı + Slot 3 Bıçak), üst orta keskin pixel-art skor kapsülü (`.hud-score-capsule`), sol üst kare taktik mini harita (`MinimapRadar`), ölüm sonrası 5 sn yeniden doğuş bekleme kamerası ve tablet dokunmatik oynanış kontrollerinin (`TabletTouchControls`) okunurluğu, ölçüleri ve yerleşimi **bozulmadan korunur** (izleyici alt çubuğu `.hud-spectator-pill` ve `ScoreboardOverlay` izleyici satırı kaldırılır).
> **3D Sanat Dili**: `home-hero-bg.jpg` endüstriyel pixel-art estetiğine hizalı, yüksek kontrastlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). 4 seçilebilir operatör (`Kaplan`, `Tilki`, `Kurt`, `Şahin`) ve botlar aynı ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), 3 bölgeli hitbox'a hizalı katmanlı zırh/kamuflajlı eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `v1.3.2` kullanıcı onaylı kapsamı, `design/ref-home-menu.jpg` + `frontend/public/assets/home-hero-bg.jpg` görsel referansları, bu `design/` belgeleri ve proje kuralları (`AGENTS.md`); korunan `v1.1.0`–`v1.3.0` ve `v0.7.4`–`v1.0.0` temelleri.

---

## 1. Tasarım İlkeleri (`v1.3.2`)

1. **Faz 2 — Tüm Oyun İçi Katmanların Modern Karbon Temaya Taşınması (`v0.9.0`, Korunur)**: `v0.8.0` Faz 1'de menü, lobi ve `WeaponCardGrid` için kurulan koyu modern karbon tasarım sistemi (`#0D0F13` / `#141820` / `#1B202B`, keskin `2–8 px` köşeler, ince `1 px` kenarlıklar, `#DA463E` / `#3B82F6` net takım vurguları) tüm oyun içi katmanlarda korunur: `EscSettingsModal` (`variant="carbon"` + tek kaynaklı `Esc` kapanışı + Ana Sayfa `mode="home"` desteği), `DeployOverlay`, `DeathOverlay` (390 px telefon dikey sığma/scroll dengesiyle), `ScoreboardOverlay` (izleyici satırı kaldırılmış), `MatchEndOverlay` ve küçük oyun içi kartlar (`pointer-lock-card`, `hud-poligon-capsule` + `[1]-[7]`, `phone-info-banner`, `hud-spawn-shield`). Seçili silah kartı hover cilalaması (`.weapon-card.selected:hover`) kırmızı `#DA463E` çerçeveyi korur.
2. **İki Katmanlı Statik Hero Arka Plan Stratejisi (`v1.2.0` Seçenek A + Korunan Lobi 3D AVM Sahnesi)**:
   - **Ana Sayfa (`/` — `.carbon-shell--home`)**: `design/ref-home-menu.jpg` atmosferindeki endüstriyel pixel-art harabe + sağda tam boy büyük piksel asker korunup tüm örnek İngilizce menüler ve statik hologram temizlenerek hazırlanan statik **`frontend/public/assets/home-hero-bg.jpg`** (veya optimize `.webp`/`.png`) arka planı kullanılır (canlı WebGL yok). Üzerindeki 2 katmanlı üst bar, sol/orta taktik kartlar ve sağ üst holografik silah vitrini tamamen gerçek canlı HTML/CSS/SVG bileşenlerdir.
   - **Bekleme Lobisi & Oda Geçiş Ekranı (`.carbon-shell--lobby` / `.carbon-shell--room`)**: Oyunun kendi Three.js AVM sahnesinden (`buildAvmMapScene` + `TextureAtlas`) ve gerçek 3D `CharacterRig` + `buildWeaponMesh` modellerinden yakalanan **3 karakterli** statik `1920×1080` WebP (**`/avm-hero-bg.webp`**) tam ekran karbon perdesiyle aynen korunur.
3. **Sol Üst Köşede Oyuncu Merkezli Dönen Kare Taktik Mini Harita (`MinimapRadar`, `v0.9.0`, Korunur)**: Sol üst `.hud-top-left` dikey diziliminde (mevcut `hud-spawn-shield` hemen altında) koyu karbon çerçeveli kare taktik radar yer alır. Yerel oyuncu daima merkezdedir ve yukarıya bakar; harita geometrisi `(x, z, yaw)` ile gerçek zamanlı döner (`RADAR_CONFIG`: `20 m` menzil, `2.5 sn` düşman ateş sinyali, `1.2 sn` bomba patlama halkası). Botlar mini haritada gerçek oyuncularla **birebir aynı** kurallarla çalışır: takım arkadaşı botlar sürekli, düşman botlar yalnızca ateşli silahla ateş ettiklerinde (`match:shot`) `2.5 sn` görünür. Poligon'da canlı 12 hedef mankeni görünür. Saf Canvas 2D ile sıfır React re-render baskısı korunur.
4. **Korunacak Çekirdek HUD, Ses & Oynanış Dengesi (`v0.9.1`, Korunur)**: Sol alt kutusuz can göstergesi + arkaplansız yeşil `+` & 45° çapraz şırınga + **`Q`** (`+30 HP`, `600 ms`), `160×160` dinamik nişangâh (MPT-76 `moveSpreadRad: 0.01521`, tam hız `~29.9 px`), sağ üst `48×18` / `36×14` Kill Feed, normal yürüme ayak sesi `+%25` (`triangle 0.09375` / `bandpass 0.11875`, `Shift` ve `C/Ctrl` sessiz), sağ alt ekipman sprite/sayaç/slot şeridi, üst orta keskin `0px` pixel-art skor kapsülü, 4 köşe hasar vinyeti, `TabletTouchControls` (`18×18` şırınga, `20 px` joystick açıklığı) ve tüm silah istatistikleri (`Beretta DT11 8×10 · 1.75/sn · 6/30`, `Sarsılmaz MPT-76 19/14/11 · 25/125 · 9.0/sn`, `Kwc M11 Uzi 16/12/10 · 32/160`, `Barrett M82 100/80/70 · 5/25`, `Tisaş M1911 16/12/10 · 7/21`, `El Bombası ~17.0 m · 1 adet`) bozulmadan korunur.
5. **`v1.0.0` Bot Sistemi & `v1.1.0` Oynanış/Mod Temeli (Korunur)**:
   - **Bot Sistemi**: Tek tıkla **"Botlarla Oyna"**, oda listesinde `{humanCount}+{botCount} BOT / {maxPlayers}` + aktif **`KATIL`** (tümü gerçek oyuncuyla dolu odalarda pasif **`DOLU`**), bekleme lobisinde host bot yönetimi (`+ Bot Ekle`, `Boşları Doldur`, `Botları Temizle`, `Bot Zorluğu`) ve tüm yüzeylerde tek paylaşımlı `.bot-badge` (`BOT`) + `Ping: BOT` standardı eksiksiz korunur.
   - **Tuş Düzeni (`Q` Can İğnesi, `E` Boş)**: Can İğnesi **`Q`** tuşundadır; eski `Q` hızlı silah geçişi kaldırılmıştır ve **`E` tuşu boştur**.
   - **AVM Haritası Format & Bitiş Koşulları**: Yalnızca **`1v1`** ve **`2v2`** (varsayılan `2v2`; **`3v3` ve `4v4` kesinlikle yoktur**); bitiş koşulları **`10 Öldürme`**, **`25 Öldürme`** (varsayılan), **`5 Dakika`** ve **`10 Dakika`** (`3 Dakika` kaldırılmıştır). *(Yol Haritası Notu — `v1.4.0` Büyük Harita: `4v4, 6v6, 8v8` takım formatları ile `50 / 75 / 100 Öldürme` ve `15 / 20 Dakika` bitiş koşulları gelecek büyük haritaya ayrılmıştır; `v1.3.2` UI'da gösterilmez.)*
   - **`Yıkıcı Mod` (`gameMode: 'shotgun_only'` — Sadece Pompalı)**: `Botlarla Oyna`, `CreateLobbyModal` ve `WaitingLobbyView` içinde `Standart` / `Yıkıcı Mod` seçimi; zorunlu `Beretta DT11` + `Taktik Bıçak` + `Can İğnesi (Q)` (`Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve **`Barrett M82`** kilitli) ve Açık Odalar / Lobi / `ScoreboardOverlay` / `MatchEndOverlay` yüzeylerinde kompakt `.badge-destructive-mode` rozeti korunur.
6. **`v1.2.0`–`v1.3.2` Taktik Menü, 4 Sütunlu Tam Ekran Bekleme Lobisi & İzleyici Kaldırma İlkeleri**:
   - **2 Katmanlı Üst Navigasyon (`1920×1080` Tam Genişlik Korunur)**: Üst satırda `breakshooter+` logosu + **`v1.3.2`** rozeti, sağda yeşil noktalı `BAĞLI · {ping}ms`, `{n} ÇEVRİMİÇİ`, `? NASIL OYNANIR` ve hızlı ses aç/kapa (`muted`, `settings.ts` ile senkron); alt sekme çubuğunda `OYNA`, `SİLAHLAR`, `OPERATÖRLER`, `ANTRENMAN` (`/poligon`), `ODALAR`, `MAĞAZA` (`Yakında`), `AYARLAR` (`EscSettingsModal mode="home"`).
   - **Tam Ekran 4 Sütunlu Bekleme Lobisi & Açılır-Kapanır Sohbet (`v1.3.2`)**: Lobi, Ana Sayfa ile birebir `.tactical-card` / `.tactical-corner` / `.tactical-choice-btn` / `.btn-quick-match-hero` görsel dilinde tam genişlik (`width: 100%; max-width: none; min-height: 100dvh`) 4 sütunlu yerleşime geçer; `.lobby-footer` ve sabit sohbet sütunu kaldırılır; her oyuncu kartının sağ tarafında seçili silahın `WeaponPixelSprite` görseli yer alır; sohbet üst çubuktaki okunmamış sayaçlı `SOHBET` butonuyla sağdan açılan taktik çekmecede (`.lobby-chat-drawer`) sunulur.
   - **İzleyici Özelliğinin Tamamen Kaldırılması (`v1.3.2`)**: `LobbyRole = TeamId = 'red' | 'blue'`; dolu veya bitmiş odaya girişte `ROOM_FULL` (`"Bu oda dolu."`) döner; Açık Odalarda dolu odalar pasif `DOLU` gösterir; format küçültmede önce botlar çıkarılır, sonra taşan gerçek oyuncular karşı takımda boş yer/bot yerine taşınır, toplam gerçek oyuncu yeni kapasiteyi aşıyorsa format küçültme net Türkçe hata mesajıyla reddedilir.
   - **4 Seçilebilir 3D Piksel-Art Operatör, Endüstriyel AVM & `Barrett M82` (Korunur)**: `Kaplan`, `Tilki`, `Kurt`, `Şahin` kozmetik 3D operatörleri, 14 endüstriyel `MapMaterialId` dokusu ve `Barrett M82` (`sniper` + `.sniper-scope-overlay`) tüm kurallarıyla korunur; tüm silah adlarında CSS `text-transform: none` zorunludur.

---

## 2. Koyu Modern Karbon Tema, 3 Karakterli 3D AVM Arka Plan, Faz 2 Oyun İçi Katmanlar & Taktik Mini Harita (`v0.9.0`)

### 2.1 Koyu Modern Karbon Tokenları (`--carbon-*` — `tokens.css` & `index.html`)

`<meta name="theme-color" content="#0D0F13" />` korunur. Aşağıdaki tüm renk kontrast oranları WCAG 2.1 formülüyle doğrulanmıştır (`v0.9.0`'da hem `.carbon-shell` hem oyun içi Faz 2 katmanları ve mini harita bu tokenları tüketir):

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım (`.carbon-shell`, Faz 2 Oyun İçi Katmanlar & Mini Harita) |
| :--- | :--- | :--- | :--- |
| `--carbon-bg-base` | `#0D0F13` | — | `html, body, #root` temel koyu karbon zemin, `<meta name="theme-color">`, görsel yüklenmeden önceki fallback zemin |
| `--carbon-bg-deep` | `#090B0F` | `#F3F5F8` ile **`17.69:1` (AAA)** | Form input dolguları, segmented/slider rayı, oda kodu kutusu, sohbet kuyusu, silah kartı üst bandı (`#0B0E14`), Maç Sonu karbon takım kutuları, mini harita dış zemini |
| `--carbon-surface` | `rgba(17, 20, 27, 0.84)` | Efektif `#141820` üstünde metin **`16.28:1`** | Ana sayfa buzlu karbon taktik kartları (`.tactical-card`, `.home-weapons-panel`, `.home-rooms-browser`, `.home-soon-panel`) + `backdrop-filter: blur(10px)` |
| `--carbon-surface-lobby` | `rgba(17, 20, 27, 0.88)` | Efektif `#141820` üstünde metin **`16.28:1`** | Bekleme lobisi takım sütunları, silah seçim şeridi, sohbet paneli + `backdrop-filter: blur(12px)` |
| `--carbon-surface-solid` | `rgba(18, 22, 30, 0.96)` (`#141820`) | `#F3F5F8` **`16.28:1`**, `#C1C8D4` **`10.56:1`**, `#919BAA` **`6.33:1`** | Tüm modallar (`HowToPlayModal`, `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal`, **`EscSettingsModal`**), **`DeployOverlay`**, **`DeathOverlay`**, **`MatchEndOverlay`** ve `RoomPage` kartı |
| `--carbon-surface-hud` | `rgba(14, 17, 24, 0.90)` | `#F3F5F8` **`16.65:1`**, `#C1C8D4` **`10.80:1`** | **`ScoreboardOverlay`** (`0.94`), **`pointer-lock-card`**, **`hud-poligon-capsule`**, **`phone-info-banner`**, **`hud-spawn-shield`**, **`MinimapRadar`** dış çerçevesi |
| `--carbon-elevated` | `#1B202B` | `#F3F5F8` **`14.93:1`**, `#C1C8D4` **`9.69:1`**, `#919BAA` **`5.80:1`** | Hızlı Maç taktik kutusu, oda satırları, lobi oyuncu kartları, `HowToPlayModal` kartları, Poligon `[1]-[6]` düğmeleri |
| `--carbon-elevated-hover` | `#232937` | — | Hover edilmiş oda satırı, Poligon düğmeleri ve ikincil kartlar |
| `--carbon-interactive` | `#222834` | `#F3F5F8` **`13.53:1` (AAA)**; `#FF9A94` **`7.25:1` (AAA)** | İkincil butonlar, `.badge-online`, `.btn-how-to-play`, `.icon-btn`, `<kbd>` tuş kapları |
| `--carbon-interactive-active` | `#2B3242` | — | Basılı/aktif ikincil düğmeler |
| `--carbon-header-bg` | `rgba(11, 13, 18, 0.90)` | — | Yapışkan üst çubuk (`.home-topbar`, `.lobby-topbar`) ve çekmece başlığı (`.lobby-chat-drawer-head`) + `blur(14px)` |
| `--carbon-backdrop` | `rgba(7, 9, 13, 0.78)` | — | Menü/lobi ve oyun içi overlay/modal arka plan karartması (`EscSettingsModal`, `DeployOverlay`, `DeathOverlay`, `MatchEndOverlay`) + `blur(8px)` |
| `--carbon-border-subtle` | `rgba(226, 232, 240, 0.08)` | — | İç panel ayırıcıları, tablo satır bölme çizgileri |
| `--carbon-border-default` | `rgba(226, 232, 240, 0.14)` | — | Keskin dış panel, modal, skor tablosu, mini harita, buton ve input kenarlığı (`1px solid`) |
| `--carbon-border-strong` | `rgba(226, 232, 240, 0.28)` | — | Hover ve odak kenarlığı |
| `--carbon-border-accent` | `rgba(218, 70, 62, 0.64)` | — | Taktik kırmızı vurgu çerçevesi (Hızlı Maç, seçili kart, kendi satırın) |
| `--carbon-text-primary` | `#F3F5F8` | `#0D0F13` **`17.56:1`**, `#141820` **`16.28:1`** (AAA) | Başlıklar, oda/oyuncu/silah adları, birincil etiketler |
| `--carbon-text-secondary` | `#C1C8D4` | `#141820` **`10.56:1`**, `#1B202B` **`9.69:1`** (AAA) | Alt başlıklar, açıklamalar, silah rolü ve bant tipi |
| `--carbon-text-muted` | `#919BAA` | `#141820` **`6.33:1`**, `#1B202B` **`5.80:1`** (AA+) | Placeholder, ipuçları, üst eyebrow etiketleri, tablo başlıkları, ping/kod ikincil metinleri |
| `--carbon-accent` / `hover` / `active` | `#DA463E` / `#C83B33` / `#B52F28` | `#FFFFFF` ile `4.26:1` (AA Büyük) / **`5.09:1`** / **`6.17:1`** | Birincil CTA butonları (`Hızlı Maç`, `Maçı Başlat`, `Maça Gir`, `Oyuna Dön`, `Tekrar Oyna`), üst taktik aksan çizgileri |
| `--carbon-accent-text` | `#FF9A94` | `#0D0F13` **`9.41:1`**, `#141820` **`8.72:1`**, `#222834` **`7.25:1`** (AAA) | `v1.3.2` sürüm rozeti, `.badge-online-icon`, `(Sen)` etiketi, seçili silah/operatör başlığı, holografik alt ipucu |
| `--carbon-neon-red-border` / `glow` | `rgba(218, 70, 62, 0.85)` / `0 0 26px rgba(218, 70, 62, 0.28)` | — | `HIZLI MAÇ` kart çerçevesi, `ÖZEL LOBİLER / ODA KODU` kırmızı taktik çerçeve ve sağ üst holografik silah vitrini |
| `--carbon-steel-bg` / `border` / `text` | `linear-gradient(180deg, #1E3A5F 0%, #13253D 100%)` / `rgba(56, 189, 248, 0.52)` / `#E6F3FF` | `#13253D` üstünde **`13.2:1` (AAA)** | `BOT MAÇI BAŞLAT` ve `POLİGON ANTRENMAN` koyu çelik-mavi taktik butonları |
| `--carbon-holo-bg` / `scanline` | `rgba(14, 11, 16, 0.72)` / `rgba(218, 70, 62, 0.07)` | `#F3F5F8` üstünde **`16.8:1` (AAA)** | Sağ üst canlı holografik Silah Vitrini Kartı (`.home-holo-weapon-card`) |
| `--carbon-subnav-bg` / `active-glow` | `rgba(15, 19, 27, 0.86)` / `rgba(218, 70, 62, 0.22)` | `#F3F5F8` üstünde **`15.4:1` (AAA)** | Alt sekme çubuğu (`.home-subnav`) ve aktif `OYNA`/`SİLAHLAR`/`OPERATÖRLER`/`ODALAR` sekme kırmızı alt parlama şeridi |
| `--carbon-soon-bg` / `border` / `text` | `rgba(226, 232, 240, 0.08)` / `rgba(226, 232, 240, 0.22)` / `#C1C8D4` | `#171C26` üstünde **`9.4:1` (AAA)** | `v1.3.0` yalnızca `MAĞAZA` `Yakında` rozeti (`.nav-soon-badge`; `OPERATÖRLER` artık canlıdır) |
| `--carbon-status-ok-bg` / `border` / `text` | `rgba(34, 197, 94, 0.12)` / `rgba(74, 222, 128, 0.36)` / `#86EFAC` | Efektif `#11221C` üstünde **`10.8:1` (AAA)** | `v1.2.0` üst bar yeşil noktalı `BAĞLI · {ping}ms` kapsülü (`.home-status-pill.is-connected`) |
| `--carbon-destructive-bg` / `border` / `text` | `rgba(218, 70, 62, 0.16)` / `rgba(218, 70, 62, 0.52)` / `#FF9A94` | Efektif `#28191D` üstünde **`7.42:1` (AAA)** | `v1.1.0`+ **`Yıkıcı Mod`** rozeti (`.badge-destructive-mode` — Açık Odalar, Bekleme Lobisi başlığı, `ScoreboardOverlay`, `MatchEndOverlay`, kilitli silah kartı etiketi) |
| `--carbon-bot-accent` / `text` | `#38BDF8` / `#93DBFF` | Efektif `#122334` üstünde **`9.42:1` (AAA)**, `#090B0F` **`12.14:1` (AAA)** | `v1.0.0` teknik `BOT` rozeti, Botlarla Oyna kutusu sol taktik aksanı, bot satırı kenar vurgusu ve sistem sohbet/toast şeridi |
| `--carbon-diff-easy` / `medium` / `hard` | `#86EFAC` / `#93DBFF` / `#FDE68A` | Koyu karbon zeminlerde sırasıyla **`10.9:1` / `9.8:1` / `12.6:1` (AAA)** | `v1.0.0` Bot Zorluğu rozetleri (`Kolay` / `Orta` / `Zor`) — Oda Listesi, Bekleme Lobisi ve salt okunur ayar görünümü |
| `--carbon-team-red` / `text` | `#DA463E` / `#FF9A94` | `#141820` **`8.72:1`** (AAA) | Kırmızı Takım üst şeridi (`3px`), kare rozet, başlık, skor ve sohbet adı |
| `--carbon-team-blue` / `text` | `#3B82F6` / `#93C5FD` | `#141820` **`9.86:1`**, `#1B202B` **`9.04:1`** (AAA) | Mavi Takım üst şeridi (`3px`), kare rozet, başlık, skor ve sohbet adı |
| `--carbon-radius-xs / sm / md / lg` | **`2px / 4px / 6px / 8px`** | — | Modern FPS taktik köşe geometrisi (mini harita & küçük etiketler `4px`, paneller/modallar `6–8px`) |
| `--carbon-shadow-panel` | `0 12px 32px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.05)` | — | Buzlu karbon paneller ve küçük oyun içi kartların keskin derinlik gölgesi |
| `--carbon-shadow-modal` | `0 24px 64px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)` | — | Karbon modallar ve tam ekran oyun içi katmanların derinlik gölgesi |

### 2.2 Kapsam & Çekirdek HUD Koruma Sözleşmesi (`v1.3.2`)

`v1.3.2`, **Bekleme Lobisi'nin (`WaitingLobbyView`) Ana Sayfa ile birebir taktik karbon dilinde tam ekran 4 sütunlu yapıya yenilenmesini**, takım oyuncu kartlarının sağ tarafına seçili silahın piksel-art görselinin (`WeaponPixelSprite`) eklenmesini, sohbetin üst çubuktaki okunmamış sayaçlı **`SOHBET`** butonuyla açılıp kapanan çekmeceye (`.lobby-chat-drawer`) taşınmasını ve **İzleyici ("İzleyici Ol" / `spectator`) özelliğinin tüm sistemden (`shared/`, `backend/`, `frontend/`) tamamen kaldırılmasını** kapsar; paket/uygulama sürümü **`v1.3.2`** (`1.3.2`) olarak güncellenir. Tüm `v1.1.0`–`v1.3.0` temelleri sıfır regresyonla korunur:

| Alan / Bileşen | `v1.3.2` Durumu | Uygulama / Koruma Kuralı |
| :--- | :---: | :--- |
| **`WaitingLobbyView` (Tam Ekran 4 Sütunlu Lobi + Sağ Çekmece Sohbet + Oyuncu Kartında Silah Görseli)** | **YENİLENİR (`v1.3.2`)** | Dar ortalı `1360px` konteyner, alt `.lobby-footer`, orta `İZLEYİCİ` sütunu, host `İzle` butonu ve sabit sağ sohbet sütunu tamamen kaldırılır. Tam ekran genişlik ve yükseklikte (`min-height: 100dvh; width: 100%; max-width: none;`) `.home-topbar` eşleniği `.lobby-topbar` (sağda okunmamış sayaçlı `SOHBET` butonu) + 4 sütunlu `.lobby-stage` (`1. Silah & Operatör` \| `2. Kırmızı Takım` \| `3. Mavi Takım` \| `4. Oyun Formatları & Maçı Başlat`) kurulur. Her oyuncu kartının (insan + bot) sağında seçili silahın `WeaponPixelSprite` vitrini gösterilir. Ana sayfa `.tactical-card`, `.tactical-corner`, `.tactical-choice-btn`, `.btn-quick-match-hero` (MAÇI BAŞLAT), `.btn-bot-match-steel` / `.btn-tactical-*` stiliyle birebir tutarlıdır. |
| **`shared/` + `backend/` (`spectator` Kaldırma, `ROOM_FULL`, Akıllı Format Küçültme)** | **GÜNCELLENİR (`v1.3.2`)** | `APP_VERSION = 'v1.3.2'` (4 `package.json = '1.3.2'`). `LobbyRole = TeamId = 'red' \| 'blue'`, `LOBBY_ROLES = ['red', 'blue']`; `maxSpectatorsPerRoom` ve `RoomSummary.spectatorCount` kaldırılır. Dolu veya bitmiş odaya girişte izleyiciye atmak yerine `ROOM_FULL` (`"Bu oda dolu."`) döner. Format küçültüldüğünde (`2v2 → 1v1`): önce fazla botlar çıkarılır, hâlâ taşan gerçek oyuncu varsa karşı takımda boş yer veya bot yerine taşınır; toplam gerçek oyuncu yeni toplam kapasiteyi (`cap * 2`) aşıyorsa format değişikliği net Türkçe hata mesajıyla reddedilir. |
| **`HomePage` Açık Odalar, `MatchHud`, `ScoreboardOverlay` & `MinimapRadar`** | **GÜNCELLENİR (`v1.3.2`)** | Açık Odalar listesinde gerçek oyuncularla dolu odalarda **`İZLE`** yerine pasif (**`disabled`**) **`DOLU`** butonu görünür. Maç içi `MatchHud` `.hud-spectator-pill` alt çubuğu ve `ScoreboardOverlay` `.scoreboard-spectators` satırı tamamen kaldırılır; ölüm sonrası 5 sn yeniden doğuş bekleme kamerası (`DeathOverlay` + `0.75 sn` düşüş) korunur. |
| **4 Seçilebilir 3D Operatör, Endüstriyel AVM (14 Doku), `Barrett M82` + Dürbün, Çekirdek HUD & `Yıkıcı Mod`** | **KORUNUR (Sıfır Regresyon)** | `Kaplan/Tilki/Kurt/Şahin` operatörleri, 14 endüstriyel `MapMaterialId` dokusu, `Barrett M82` + `.sniper-scope-overlay`, sol alt yeşil `+` + 45° şırınga + `Q` (`E` boş), `MinimapRadar`, `BOT` rozeti + `Ping: BOT`, `+%25` ayak sesi, `160×160` nişangâh, `48×18`/`36×14` Kill Feed, `Kwc M11 Uzi` `text-transform: none` ve AVM `1v1`/`2v2` + `10/25 Öldürme`, `5/10 Dakika` kuralları bozulmadan korunur. |

### 2.3 Arka Plan Görsel Stratejisi: Ana Sayfa Yeni Hero (`home-hero-bg`) & Lobi 3D AVM Sahnesi (`avm-hero-bg.webp`) (`v1.2.0`)

Menü ve lobi ekranlarında canlı WebGL veya dönen 3D arka plan **çalıştırılmaz**. İki bağlam kendi amacına uygun yüksek kaliteli statik görselleri kullanır:

#### A0. Ana Sayfa Statik Hero Arka Planı (`frontend/public/assets/home-hero-bg.jpg` / `.webp` — `v1.2.0`, Seçenek A)

| Parametre | Kesin Kural (`v1.2.0`) |
| :--- | :--- |
| **Kaynak & Dosya Yolu** | `design/ref-home-menu.jpg` sahnesinden örnek İngilizce menüler ve statik hologram temizlenerek üretilen **`frontend/public/assets/home-hero-bg.jpg`** (sıkıştırılmış `.webp` üretilirse `/assets/home-hero-bg.webp`; `1920×1080` `16:9`, `decoding="async"`, `fetchPriority="high"`). |
| **Kompozisyon** | Sol/orta bölgede karanlık endüstriyel pixel-art harabe, sol üst pencerelerden soğuk mavi derinlik ışığı, sağ altta sıcak turuncu-kırmızı kor kıvılcımları ve sağ tarafta (`x ≈ 55%–79%`, `y ≈ 20%–96%`) tam boy büyük piksel asker figürü. |
| **Asimetrik Scrim (Okunurluk + Asker Açıklığı)** | Sol ve orta sütun kartlarının arkasında metin/kart kontrastını güvenceye alırken sağdaki piksel askeri **karartmadan açıkta bırakan** asimetrik koyu karbon perde (`.carbon-shell--home .carbon-scene-scrim`). |
| **Responsive Odak (`object-position`)** | • Masaüstü (`1440×900` & `1280×800`): **`52% 48%`** (asker tam sağ bölgede `x ≈ 56%–79%`, orta sütunla sıfır çakışma, sağ üst köşe holografik vitrin için temiz)<br>• Tablet (`1024×768`): **`62% 42%`**<br>• Telefon (`390×844`): **`68% 30%`** (dikey yığılmış kartların arkasında askerin üst gövdesi ve atmosferik harabe görünür) |

```css
/* v1.2.0 Ana Sayfa Hero Arka Planı (CarbonSceneBg variant="home") */
.carbon-shell--home .carbon-scene-img {
  object-fit: cover;
  object-position: 52% 48%;
  filter: saturate(1.02) contrast(1.04);
  transform: none;
}

.carbon-shell--home .carbon-scene-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 42% 36% at 14% 12%, rgba(218, 70, 62, 0.14) 0%, transparent 70%),
    linear-gradient(
      90deg,
      rgba(9, 11, 16, 0.72) 0%,
      rgba(9, 11, 16, 0.44) 44%,
      rgba(9, 11, 16, 0.08) 64%,
      rgba(9, 11, 16, 0.24) 100%
    ),
    linear-gradient(
      180deg,
      rgba(9, 11, 16, 0.56) 0%,
      rgba(9, 11, 16, 0.12) 22%,
      rgba(9, 11, 16, 0.14) 76%,
      rgba(9, 11, 16, 0.74) 100%
    );
}

@media (max-width: 1080px) {
  .carbon-shell--home .carbon-scene-img {
    object-position: 62% 42%;
  }

  .carbon-shell--home .carbon-scene-scrim {
    background:
      linear-gradient(180deg, rgba(9, 11, 16, 0.68) 0%, rgba(9, 11, 16, 0.52) 55%, rgba(9, 11, 16, 0.84) 100%);
  }
}

@media (max-width: 600px) {
  .carbon-shell--home .carbon-scene-img {
    object-position: 68% 30%;
  }
}
```

#### A. Bekleme Lobisi & Oda Geçiş Ekranı — 3 Karakterli Gerçek 3D AVM Arka Planı (`frontend/public/avm-hero-bg.webp`, Korunur)

Bekleme Lobisi (`.carbon-shell--lobby`) ve Oda Geçiş Ekranı (`.carbon-shell--room`), oyunun gerçek 3D AVM sahnesi (`buildAvmMapScene(atlas, AVM_MAP_COLLIDERS)` + `TextureAtlas`) ve gerçek 3D karakter (`CharacterRig`) + silah (`buildWeaponMesh`) modelleriyle yakalanan statik **`frontend/public/avm-hero-bg.webp`** görselini korumaya devam eder:

| Parametre | Kesin Değer | Kompozisyon ve Çakışmasızlık Gerekçesi |
| :--- | :--- | :--- |
| **Çıktı Dosyası & Boyut** | `frontend/public/avm-hero-bg.webp` · **`1920×1080` (`16:9`)** | `devicePixelRatio = 1`, WebP kalite `80–85`, üst sınır **`<= 220 KB`** (**tercihen `<= 180 KB`**); canlı WebGL olmadan anında açılış. |
| **Kamera Konumu (`position`)** | **`(-5.8, 3.15, -13.2)`** | `AVM_MAP_SPEC.md §5` 58 AABB kutusunun tamamından en az `1.8 m` açıkta (mevcut kamera birebir korunur). |
| **Bakış Hedefi (`lookAt`)** | **`(3.4, 1.35, 3.2)`** | Pitch `≈ -5.5°` (mevcut yüksek taktik açı korunur); merkez mavi fıskiye `(u = 54.5%, v = 50.3%)` etrafındaki 3 savaşçıyı tam derinlikli çerçeveler. |
| **Kamera Optiği** | **`PerspectiveCamera(62, 16 / 9, 0.1, 90)`** | `62°` dikey FOV (yatay `~93.8°`), mevcut optik korunur. |
| **Renderer & Atmosfer** | `antialias: false`, `THREE.NearestFilter`, `outputColorSpace = THREE.SRGBColorSpace`, **`toneMapping = THREE.ACESFilmicToneMapping`**, **`toneMappingExposure = 0.92`**, `scene.background = 0x0b0e14`, **`scene.fog = new THREE.Fog(0x0d1018, 12, 42)`** | Pixel-art dokular ve karakter blok hatları keskin kalırken uzak güney koridoru koyu karbon atmosferik sise gömülür. |
| **Sahne + Karakter Işık & Namlu Parıltısı Reçetesi** | **Temel 5 Sahne Işığı (korunur)**:<br>1) `HemisphereLight(0xcbd8ec, 0x1e1b22, 0.72)`<br>2) `DirectionalLight(0xffead2, 0.92)` konumu `(6, 12, -8)`<br>3) `DirectionalLight(0x4b79b8, 0.42)` konumu `(-10, 7, 10)`<br>4) `PointLight(0xda463e, 1.35, 16, 1.6)` konumu `(-4.5, 4.2, -11.0)`<br>5) `PointLight(0x38bdf8, 1.15, 14, 1.6)` konumu `(0.0, 2.6, 0.0)`<br>**`v0.9.0` 2 Lokal Karakter / Namlu Vurgu Işığı**:<br>6) **Namlu Parıltısı Işığı**: `PointLight(0xffb84d, 1.35, 6.0, 2.0)` konumu **`(1.15, 1.25, -3.18)`** — `char_1_red_rifle` namlu ağzından yüzüne, MPT-76 gövdesine ve AVM zeminine ince sıcak ateş parıltısı düşürür.<br>7) **Mavi Kontur Dolgusu**: `PointLight(0x60a5fa, 0.75, 7.0, 1.8)` konumu **`(-4.2, 2.3, -1.2)`** — `char_3_blue_shotgun` mavi taktik zırhı ve ceviz kundaklı Beretta DT11 siluetini koyu karbon koridordan tertemiz ayırır. | Karakterler koyu karbon perde altında boğulmadan net ayrışır; tek namlu parıltısı çatışma anına odak hiyerarşisi kazandırır. |

#### B. 3 Karakterin Kesin Dünya Koordinatları, Silah, Duruş, Yönelim & 58 AABB Çarpışmasızlık Tablosu (`v0.9.0`)

Tüm 3 karakter gerçek `CharacterRig` (`new CharacterRig(atlas, team, '', false)` → **isim etiketi `null`**, `spawnProtected: false` → **kalkan kutusu kapalı**) ve `rig.setEquipment(weapon, 'primary')` + `buildWeaponMesh` ile yerleştirilir. Harita yönüyle `%100` uyumludur: Kırmızı Takım kuzey (`-Z`) yönünden baskı kurarken, Mavi Takım batı-merkezden (`-X, 0`) fıskiye hattını tutar.

| Karakter ID | Takım | Silah (`primary`) | Duruş (`isCrouching`) | Kesin Dünya Konumu `(x, y, z)` | Yönelim `yaw` / `pitch` (`rad`) | Namlu Parıltısı | 58 AABB Açıklığı (`hw = 0.35 m`) | Ham `1920×1080` Kadrajı (`u, v, boy`) | Ana Sayfa / Lobi Görünürlüğü |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`char_1_red_rifle`** | **`red`** (Kırmızı) | **`rifle`** (`Sarsılmaz MPT-76`) | **Ayakta** (`false`, `1.80 m`) | **`(2.20, 0.00, -3.40)`** | **`yaw: +2.000`** (`+114.6°`)<br>**`pitch: -0.035`** (`-2.0°`) | **Açık** (ince ateş anı; namlu ucu `(1.21, 1.20, -3.21)`) | **`0` çarpışma**<br>En yakın: `atrium_fountain_base` **`0.85 m`** (namlu **`2.22 m`**) | `u = 41.8%`<br>`v = 51.0%–62.8%`<br>`~127 px` boy (`12.5 m`) | 3/4 ön-sağ profil (sağ el & tam MPT-76 kameraya dönük). `1280×800`'de `x = 516 px, y = 408–502 px` (`.identity-card` sağında açıkta), `1024×768`'de `x = 384 px`, `390×844`'de kadraj içi (`x = 28 px`). |
| **`char_2_red_smg`** | **`red`** (Kırmızı) | **`smg`** (`Kwc M11 Uzi`) | **Eğilmiş** (`true`, `1.25 m`) | **`(-2.80, 0.00, -5.00)`** | **`yaw: +2.747`** (`+157.4°`)<br>**`pitch: +0.056`** (`+3.2°`) | Kapalı | **`0` çarpışma**<br>En yakın: `atrium_planter_c_n` **`0.96 m`** (namlu **`1.99 m`**) | `u = 57.5%`<br>`v = 60.2%–71.7%`<br>`~124 px` boy (`8.8 m`) | Fıskiyenin (`v = 50.3%`) tam altında, fıskiyeyi kapatmayan ön plan eğilmiş destek pozisyonu; Bekleme Lobisi ve Oda Geçiş ekranında takım sütunları ile sohbetin arkasında merkez derinliği dengeler. |
| **`char_3_blue_shotgun`** | **`blue`** (Mavi) | **`shotgun`** (`Beretta DT11`) | **Ayakta** (`false`, `1.80 m`) | **`(-4.80, 0.00, -0.20)`** | **`yaw: -1.142`** (`-65.4°`)<br>**`pitch: -0.029`** (`-1.7°`) | Kapalı | **`0` çarpışma**<br>En yakın: `atrium_fountain_base` **`2.25 m`** (namlu **`2.82 m`**) | `u = 71.6%`<br>`v = 51.5%–63.8%`<br>`~133 px` boy (`11.9 m`) | 3/4 ön cephe (mavi kask vizörü, mavi yelek ve çift namlulu Beretta DT11 öne uzanır). `1280×800`'de `x = 938 px, y = 412–511 px`, `1024×768`'de `x = 790 px` — sağ altın üçte bir vitrin odağı. |

> **Doğrulama & Render Uygulama Notu (Frontend)**:
> - **Sıfır Engel & Sıfır Örtüşme**: Her 3 karakterin baş, gövde ve ayak noktalarından kameraya (`(-5.8, 3.15, -13.2)`) ve karşı hedeflerine görüş hattı (LOS) `%100` açıktır. Karakterler arası mesafeler `5.20 m`, `5.25 m` ve `7.70 m` olup merkezi mavi fıskiyeyi (`u = 54.5%, v = 50.3%`) kapatmadan üçgen kompozisyon kurarlar.
> - **Eğilme & Namlu Parıltısı Sırası**: Her karakterde önce `rig.setEquipment(weapon, 'primary')`, ardından `rig.update(1.0, { x, y, z, yaw, pitch, speedHoriz: 0, isCrouching, isGrounded: true, isAlive: true, spawnProtected: false })` çağrılır (`dt = 1.0` eğilme karışımını anında `1.0`'a oturtur). **`char_1_red_rifle` için `rig.triggerMuzzleFlash()` mutlaka `rig.update(1.0, ...)` çağrısından SONRA** çağrılır (aksi hâlde `dt = 1.0 > 0.05 sn` parıltıyı gizler).
> - **İsim Etiketi & Kalkan Yok**: `new CharacterRig(atlas, team, '', false)` (`isTeammate = false`) isim etiketini oluşturmaz; `spawnProtected: false` kalkanı gizli tutar.

#### C. Koyu Karbon Vinyet/Gradyan Katmanı & Responsive Odak Noktası (`object-position`)

`.carbon-shell` içinde `position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;` taşıyıcısı (`.carbon-scene-bg`) yer alır; üstteki `.home-nav-shell`, `.home-stage`, `.lobby-topbar`, `.lobby-stage` ve `.lobby-chat-drawer` katmanları `position: relative; z-index: 1;` (üst bar `z-index: 20`, sohbet çekmecesi `z-index: 40`) ile oturur. Görsel yüklenmeden önce `#0D0F13` temel karbon zemin görünür (sıfır kahverengi/beyaz parlama).

```css
.carbon-shell {
  position: relative;
  min-height: 100vh;
  background-color: var(--carbon-bg-base);
  color: var(--carbon-text-primary);
  isolation: isolate;
}

.carbon-scene-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background:
    radial-gradient(ellipse 55% 45% at 62% 42%, rgba(56, 189, 248, 0.08), transparent 70%),
    radial-gradient(ellipse 46% 38% at 14% 10%, rgba(218, 70, 62, 0.12), transparent 68%),
    var(--carbon-bg-base);
}

.carbon-scene-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: 56% 48%;
  filter: saturate(0.92) contrast(1.06);
  transform: scale(1.01);
}

/* Lobi & Oda Geçiş Perdesi (/avm-hero-bg.webp): takım listeleri ve sohbet için sakin koyu perde */
.carbon-shell--lobby .carbon-scene-scrim,
.carbon-shell--room .carbon-scene-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 45% 45% at 12% 30%, rgba(218, 70, 62, 0.07) 0%, transparent 65%),
    radial-gradient(ellipse 45% 45% at 88% 30%, rgba(59, 130, 246, 0.07) 0%, transparent 65%),
    radial-gradient(ellipse 60% 45% at 50% 35%, rgba(11, 13, 18, 0.14) 0%, rgba(11, 13, 18, 0.50) 100%),
    linear-gradient(
      180deg,
      rgba(11, 13, 18, 0.82) 0%,
      rgba(11, 13, 18, 0.66) 45%,
      rgba(11, 13, 18, 0.88) 100%
    );
}

@media (max-width: 1024px) {
  .carbon-shell--lobby .carbon-scene-img,
  .carbon-shell--room .carbon-scene-img {
    object-position: 55% 46%;
  }
}

@media (max-width: 600px) {
  .carbon-shell--lobby .carbon-scene-img,
  .carbon-shell--room .carbon-scene-img {
    object-position: 54% 40%;
  }
}
```

| Ekran Boyutu (Lobi & Oda Geçiş — `/avm-hero-bg.webp`) | `object-position` | Görsel Odak & Okunurluk Garantisi |
| :--- | :---: | :--- |
| **Masaüstü (`1280×800` / `1440×900`)** | **`56% 48%`** | Fıskiye ve 3 AVM savaşçısı sakin koyu perde arkasında takım sütunlarına ve sohbete derinlik verir. |
| **Tablet (`1024×768`)** | **`55% 46%`** | Takım sütunları ve sohbetin arkasında merkez fıskiye dengeli görünür. |
| **Telefon (`390×844`)** | **`54% 40%`** | Dikey yığılmış lobi sütunları arkasında fıskiye ve ön plan savaşçı kesilmeden seçilir; `0 px` taşma. |

### 2.4 Korunan Çekirdek HUD Tokenları & `v0.9.0` Faz 2 + Mini Harita `tokens.css` Ek Bloğu

Aşağıdaki çekirdek HUD `:root` tokenları **`.game-stage` çekirdek HUD bileşenleri için aynen korunur**:

| Token | Değer | Kullanım (Korunan Çekirdek Oyun İçi HUD) |
| :--- | :--- | :--- |
| `--bg-canvas-void` / `--bg-glass` | `#1C1818` / `rgba(34, 29, 29, 0.84)` | 3D WebGL sahne yükleme boşluğu, Kill Feed, FPS/Ping, sağ üst aksiyonlar, tablet kontrol tabanı |
| `--pixel-border-dark` / `--pixel-panel-bg` / `--pixel-well-bg` | `#120E0E` / `#2B2525` / `#191414` | Üst orta keskin pixel-art skor kapsülü (`.hud-score-capsule`), `.hud-overtime-banner`, `.hud-tablet-score-btn` |
| `--pixel-bevel-light` / `--pixel-bevel-shadow` / `--pixel-shadow-hard` | `rgba(250,247,245,0.14)` / `rgba(12,9,9,0.74)` / `0 4px 0 rgba(14,10,10,0.88)` | Üst orta skor kapsülü sert piksel derinliği |
| `--accent-primary` / `--accent-hover` / `--accent-active` / `--accent-text` | `#DA463E` / `#C83B33` / `#B8312A` / `#FF9A94` | Ana marka vurgusu (`4.26:1` / `5.09:1` / `5.98:1` / `>= 4.89:1` AA+) |
| `--mvp-gold` / `--hud-headshot-gold` / `--hud-headshot-text` / `--hud-headshot-bg` | `#FBBF24` / `#FBBF24` / `#FDE68A` / `#261E11` | MVP çerçevesi, kafa vuruşu hitmarker, Kill Feed `KAFA` rozeti (`12.8:1` AAA) |
| `--hud-heal-emerald` / `--hud-heal-bright` / `--hud-heal-dark` | `#4ADE80` / `#86EFAC` / `#162E20` | Sol alt arkaplansız yeşil `+` + şırınga serumu, `+30 HP` toast, `HowToPlayModal` Can İğnesi satırı, tablet `.touch-btn-heal.ready` |
| `--hud-damage-corner` / `--hud-damage-corner-mid` / `--hud-damage-edge-glow` | `rgba(232,42,36,0.94)` / `rgba(196,26,22,0.56)` / `rgba(218,36,30,0.44)` | 4 köşe hasar vinyeti (`48% 48%` + `inset 0 0 68px`, merkez `%100` şeffaf) |
| `--team-red` / `--team-red-text` / `--team-blue` / `--team-blue-text` | `#DA463E` / `#FF9A94` / `#3B82F6` / `#8CC4FF` | Çekirdek HUD takım renkleri (üst skor kapsülü, Kill Feed) |

> **Kontrast Kuralı**: Koyu arka plan (`#0D0F13`, `#141820`, `#1B202B`, `#2B2525`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` **kullanılmaz**; her zaman `--carbon-accent-text` / `--accent-text` (`#FF9A94`, karbon zeminde `>= 7.25:1` AAA) kullanılır.

#### Doğrudan Kullanılabilir `tokens.css` Karbon + Faz 2 + Mini Harita Bloğu (`v0.9.0`)

Mevcut `:root` çekirdek HUD blokları korunur ve `--carbon-*` bloğu aşağıdaki `v0.9.0` ek tokenlarıyla tamamlanır:

```css
:root {
  /* === v0.8.0–v0.9.0: Koyu Modern Karbon Tema (Menü, Lobi, Faz 2 Oyun İçi Katmanlar & Mini Harita) === */
  --carbon-bg-base: #0D0F13;
  --carbon-bg-deep: #090B0F;
  --carbon-weapon-band: #0B0E14;
  --carbon-weapon-body: #141820;
  --carbon-weapon-hover: #1A202B;
  --carbon-surface: rgba(17, 20, 27, 0.84);
  --carbon-surface-lobby: rgba(17, 20, 27, 0.88);
  --carbon-surface-solid: rgba(18, 22, 30, 0.96);
  --carbon-surface-hud: rgba(14, 17, 24, 0.90);
  --carbon-surface-scoreboard: rgba(15, 18, 25, 0.94);
  --carbon-elevated: #1B202B;
  --carbon-elevated-hover: #232937;
  --carbon-interactive: #222834;
  --carbon-interactive-active: #2B3242;
  --carbon-header-bg: rgba(11, 13, 18, 0.86);
  --carbon-footer-bg: rgba(11, 13, 18, 0.92);
  --carbon-backdrop: rgba(7, 9, 13, 0.78);

  --carbon-border-subtle: rgba(226, 232, 240, 0.08);
  --carbon-border-default: rgba(226, 232, 240, 0.14);
  --carbon-border-strong: rgba(226, 232, 240, 0.28);
  --carbon-border-accent: rgba(218, 70, 62, 0.64);

  --carbon-text-primary: #F3F5F8;
  --carbon-text-secondary: #C1C8D4;
  --carbon-text-muted: #919BAA;

  --carbon-accent: #DA463E;
  --carbon-accent-hover: #C83B33;
  --carbon-accent-active: #B52F28;
  --carbon-accent-text: #FF9A94;
  --carbon-accent-tint: rgba(218, 70, 62, 0.18);
  --carbon-accent-glow: rgba(218, 70, 62, 0.36);

  --carbon-team-red: #DA463E;
  --carbon-team-red-text: #FF9A94;
  --carbon-team-red-tint: rgba(218, 70, 62, 0.16);
  --carbon-team-red-border: rgba(218, 70, 62, 0.50);

  --carbon-team-blue: #3B82F6;
  --carbon-team-blue-text: #93C5FD;
  --carbon-team-blue-tint: rgba(59, 130, 246, 0.16);
  --carbon-team-blue-border: rgba(59, 130, 246, 0.50);

  --carbon-radius-xs: 2px;
  --carbon-radius-sm: 4px;
  --carbon-radius-md: 6px;
  --carbon-radius-lg: 8px;

  --carbon-blur-panel: blur(12px);
  --carbon-blur-header: blur(14px);
  --carbon-shadow-panel:
    0 12px 32px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --carbon-shadow-modal:
    0 24px 64px rgba(0, 0, 0, 0.72),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --carbon-shadow-cta:
    0 0 22px rgba(218, 70, 62, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);

  /* === v0.9.0 Taktik Mini Harita (MinimapRadar) === */
  --carbon-radar-bg: #090B0F;
  --carbon-radar-border: rgba(226, 232, 240, 0.18);
  --carbon-radar-shadow:
    0 8px 24px rgba(0, 0, 0, 0.54),
    inset 0 0 0 1px rgba(9, 11, 15, 0.85);

  /* === v1.0.0 Bot Sistemi (BOT Rozeti, Botlarla Oyna & Zorluk Etiketleri) === */
  --carbon-bot-accent: #38BDF8;
  --carbon-bot-accent-hover: #0EA5E9;
  --carbon-bot-bg: rgba(56, 189, 248, 0.14);
  --carbon-bot-border: rgba(103, 206, 255, 0.44);
  --carbon-bot-text: #93DBFF;
  --carbon-bot-row-tint: rgba(56, 189, 248, 0.08);
  --carbon-bot-glow: 0 0 18px rgba(56, 189, 248, 0.24);

  --carbon-diff-easy-bg: rgba(74, 222, 128, 0.12);
  --carbon-diff-easy-border: rgba(74, 222, 128, 0.38);
  --carbon-diff-easy-text: #86EFAC;

  --carbon-diff-medium-bg: rgba(56, 189, 248, 0.13);
  --carbon-diff-medium-border: rgba(56, 189, 248, 0.40);
  --carbon-diff-medium-text: #93DBFF;

  --carbon-diff-hard-bg: rgba(251, 191, 36, 0.14);
  --carbon-diff-hard-border: rgba(251, 191, 36, 0.45);
  --carbon-diff-hard-text: #FDE68A;

  /* === v1.1.0 Yıkıcı Mod === */
  --carbon-destructive-bg: rgba(218, 70, 62, 0.16);
  --carbon-destructive-border: rgba(218, 70, 62, 0.52);
  --carbon-destructive-text: #FF9A94;

  /* === v1.2.0 Yeni Ana Sayfa Menü (ref-home-menu.jpg Taktik Kırmızı/Karbon/Holografik) === */
  --carbon-subnav-bg: rgba(15, 19, 27, 0.86);
  --carbon-subnav-active-glow: rgba(218, 70, 62, 0.22);
  --carbon-neon-red-border: rgba(218, 70, 62, 0.85);
  --carbon-neon-red-glow: 0 0 26px rgba(218, 70, 62, 0.28);
  --carbon-neon-red-cta-glow:
    0 0 22px rgba(218, 70, 62, 0.54),
    0 0 42px rgba(218, 70, 62, 0.22),
    inset 0 1px 0 rgba(255, 212, 209, 0.34);
  --carbon-steel-bg: linear-gradient(180deg, #1E3A5F 0%, #13253D 100%);
  --carbon-steel-hover: linear-gradient(180deg, #254875 0%, #172E4C 100%);
  --carbon-steel-border: rgba(56, 189, 248, 0.52);
  --carbon-steel-text: #E6F3FF;
  --carbon-holo-bg: rgba(14, 11, 16, 0.72);
  --carbon-holo-scanline: rgba(218, 70, 62, 0.07);
  --carbon-soon-bg: rgba(226, 232, 240, 0.08);
  --carbon-soon-border: rgba(226, 232, 240, 0.22);
  --carbon-soon-text: #C1C8D4;
  --carbon-status-ok-bg: rgba(34, 197, 94, 0.12);
  --carbon-status-ok-border: rgba(74, 222, 128, 0.36);
  --carbon-status-ok-text: #86EFAC;
}
```

### 2.5 Ana Sayfa 2 Katmanlı Üst Navigasyon (`.home-topbar` + `.home-subnav` — `v1.3.2`)

`design/ref-home-menu.jpg` referansıyla birebir hizalı olarak Ana Sayfa (`/`) üst bölgesi **2 katmanlı yapışkan buzlu karbon navigasyon** (`.home-nav-shell`, `position: sticky; top: 0; z-index: 20;`) olarak yapılandırılır:

1. **Katman 1 — Üst Satır (`.home-topbar`, `height: 54px`, `padding: 0 24px`, `background: rgba(11, 13, 18, 0.90)`, `backdrop-filter: blur(14px)`, `border-bottom: 1px solid var(--carbon-border-subtle)`)**:
   - **Sol (`.brand-mark`)**: Kırmızı **`break`** (`#E54840`) + beyaz **`shooter`** (`#F3F5F8`) + sağda keskin kırmızı 4-yönlü pixel artı/nişangâh aksanı (`.brand-crosshair-plus`, `14×14 px` SVG) + kırmızı çerçeveli **`v1.3.2`** sürüm kapsülü (`rgba(218, 70, 62, 0.16)`, `border: 1px solid rgba(218, 70, 62, 0.48)`, `#FF9A94`).
   - **Sağ (`.home-topbar-right`, `gap: 8px`)** — soldan sağa **4 öğe**:
     1. **Bağlantı & Ping Kapsülü (`.home-status-pill`)**: Bağlı iken koyu yeşil zemin (`--carbon-status-ok-bg`), yeşil kenarlık (`--carbon-status-ok-border`), `6×6 px` parlak `#4ADE80` nokta + **`BAĞLI · {ping}ms`** (`--carbon-status-ok-text`, AAA kontrast). Bağlanıyor: amber `BAĞLANIYOR...`; Çevrimdışı: kırmızı `ÇEVRİMDIŞI` (tıklayınca `reconnectNow()`).
     2. **Çevrimiçi Sayaç (`.home-stat-pill`)**: Yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken `<UsersIcon size={13} />` + **`{onlineCount} ÇEVRİMİÇİ`** (`aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`).
     3. **Nasıl Oynanır Butonu (`.home-nav-pill`)**: `<HelpCircleIcon size={14} />` + **`NASIL OYNANIR`** (`aria-haspopup="dialog"`, `aria-expanded={howToPlayOpen}`, mevcut `HowToPlayModal` açar).
     4. **Hızlı Ses Aç/Kapa İkon Butonu (`.home-mute-btn`)**: `34×34 px` kare karbon buton (`VolumeOnIcon` / `VolumeOffIcon`), `useSettings().toggleMute()` (`frontend/src/game/settings.ts` ile tam senkron), `aria-pressed={settings.muted}`.
2. **Katman 2 — Alt Sekme Çubuğu (`.home-subnav`, `height: 44px`, `padding: 0 24px`, `background: var(--carbon-subnav-bg)`, `backdrop-filter: blur(12px)`, `border-bottom: 1px solid var(--carbon-border-default)`)**:
   - `<nav className="home-subnav" aria-label="Ana menü sekmeleri">` içinde soldan sağa **7 Türkçe öğe** (`v1.3.0`'da **`OPERATÖRLER` canlıdır ve `Yakında` rozeti kaldırılmıştır**; yalnızca `MAĞAZA` `Yakında` kalır):

| Sıra | Etiket | Tür & Eylem | Rozet / Aktif Durum |
| :---: | :--- | :--- | :--- |
| **1** | **`OYNA`** | İç sekme (`activeTab = 'play'`, varsayılan aktif) | Alt kenarda `3px solid #DA463E` çizgi + `linear-gradient(180deg, transparent 0%, rgba(218, 70, 62, 0.22) 100%)` parlama, `#FFFFFF` metin |
| **2** | **`SİLAHLAR`** | İç sekme (`activeTab = 'weapons'`) — canlı 4 silahlı cephanelik & varsayılan silah seçimi | Aktifken kırmızı alt şerit + parlama |
| **3** | **`OPERATÖRLER`** | İç sekme (`activeTab = 'operators'`) — **CANLI** 4 piksel-art operatör portre kartı (`Kaplan`, `Tilki`, `Kurt`, `Şahin`; 3D WebGL yok) | **`Yakında` rozeti KALDIRILDI**; aktifken kırmızı alt şerit + parlama |
| **4** | **`ANTRENMAN`** | Rota eylemi (`onNavigatePoligon()` → `/poligon`) | Hover'da parlak `#F3F5F8` |
| **5** | **`ODALAR`** | İç sekme (`activeTab = 'rooms'`) — genişletilmiş canlı oda tarayıcısı | Aktifken kırmızı alt şerit + parlama |
| **6** | **`MAĞAZA`** | İç sekme (`activeTab = 'store'`) — şık `Yakında` önizleme kartı | Yanında kompakt `.nav-soon-badge` (`Yakında`) |
| **7** | **`AYARLAR`** | Modal tetikleyicisi (`setSettingsOpen(true)` → `EscSettingsModal mode="home"`, `aria-haspopup="dialog"`) | Aktif sekmeyi bozmaz; modal açıkken `.is-open` kırmızı ince vurgu |

```css
.home-nav-shell {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
}

.home-topbar {
  height: 54px;
  padding: 0 24px;
  background: rgba(11, 13, 18, 0.90);
  backdrop-filter: var(--carbon-blur-header);
  border-bottom: 1px solid var(--carbon-border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.home-topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.home-status-pill,
.home-stat-pill,
.home-nav-pill {
  height: 32px;
  padding: 0 11px;
  border-radius: var(--carbon-radius-sm);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}

.home-status-pill.is-connected {
  background: var(--carbon-status-ok-bg);
  border: 1px solid var(--carbon-status-ok-border);
  color: var(--carbon-status-ok-text);
}

.home-stat-pill,
.home-nav-pill {
  background: rgba(20, 25, 35, 0.92);
  border: 1px solid var(--carbon-border-default);
  color: var(--carbon-text-primary);
}

.home-nav-pill:hover {
  background: var(--carbon-interactive-active);
  border-color: var(--carbon-border-strong);
}

.home-mute-btn {
  width: 34px;
  height: 32px;
  border-radius: var(--carbon-radius-sm);
  background: rgba(20, 25, 35, 0.92);
  border: 1px solid var(--carbon-border-default);
  color: var(--carbon-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.home-subnav {
  height: 44px;
  padding: 0 24px;
  background: var(--carbon-subnav-bg);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--carbon-border-default);
  display: flex;
  align-items: stretch;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.home-subnav::-webkit-scrollbar {
  display: none;
}

.home-subnav-item {
  position: relative;
  padding: 0 15px;
  background: transparent;
  border: 0;
  border-bottom: 3px solid transparent;
  color: var(--carbon-text-secondary);
  font-family: var(--font-display);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: color var(--duration-fast), background-color var(--duration-fast), border-color var(--duration-fast);
}

.home-subnav-item:hover {
  color: #FFFFFF;
  background: rgba(226, 232, 240, 0.05);
}

.home-subnav-item.is-active {
  color: #FFFFFF;
  border-bottom-color: var(--carbon-accent);
  background: linear-gradient(180deg, transparent 0%, var(--carbon-subnav-active-glow) 100%);
}

.nav-soon-badge {
  height: 15px;
  padding: 0 5px;
  border-radius: var(--carbon-radius-xs);
  background: var(--carbon-soon-bg);
  border: 1px solid var(--carbon-soon-border);
  color: var(--carbon-soon-text);
  font-family: var(--font-sans);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: none;
  display: inline-flex;
  align-items: center;
}
```

| Ekran Boyutu | Üst Satır (`.home-topbar`) & Alt Sekme Çubuğu (`.home-subnav`) Kuralı (`v1.3.2`) |
| :--- | :--- |
| **Geniş Masaüstü (`1920×1080` & `1440×900` & `1280×800`)** | Üst satır `54px` tek satır (logo + `v1.3.2` solda, 4 kapsül sağda); alt sekme çubuğu `44px` tek satır (7 öğe — yalnızca `MAĞAZA` `Yakında` rozetiyle, taşmasız). Toplam navigasyon yüksekliği **`98 px`**. |
| **Tablet (`1024×768`)** | Üst satır `52px` (`padding: 0 16px`), alt sekme çubuğu `42px` (`padding: 0 16px`, gerekirse yatay kaydırılabilir, `0 px` sayfa taşması). |
| **Telefon (`390×844`, `<= 600px`)** | `.home-topbar`: `height: auto; min-height: 50px; padding: 8px 12px; flex-wrap: wrap; gap: 6px 8px;` (`.home-status-pill`, `.home-stat-pill`, `.home-nav-pill`: `height: 26px; padding: 0 8px; font-size: 10px;`; `.home-mute-btn`: `28×26 px`). `.home-subnav`: `height: 40px; padding: 0 10px; overflow-x: auto;` ile 7 sekme parmakla kaydırılır; **`0 px` sayfa yatay taşması**. |

### 2.6 Karbon Paneller, Menü Modalları (`HowToPlayModal`, `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal`) ve `RoomPage` Geçiş Kartı (`v1.3.0`)

- **Buzlu Karbon Paneller (`.carbon-shell .panel` & `.tactical-card`)**:
  - `background: var(--carbon-surface); border: 1px solid var(--carbon-border-default); border-radius: var(--carbon-radius-md); box-shadow: var(--carbon-shadow-panel); backdrop-filter: var(--carbon-blur-panel); position: relative;`
  - Ana sayfada (`v1.2.0`) her kart bağımsız taktik çerçeveye (`.tactical-card`) sahiptir (§2.10 C); `HIZLI MAÇ` ve `ÖZEL LOBİLER / ODA KODU` kırmızı neon çerçeve + keskin L-köşe vurguları taşır.
- **Karbon Menü Modalları (`.carbon-shell .modal-backdrop` & `.carbon-shell .modal-card` / `.modal-card.carbon-modal`)**:
  - `backdrop`: `background: var(--carbon-backdrop); backdrop-filter: blur(8px);`
  - `card`: `background: var(--carbon-surface-solid); border: 1px solid var(--carbon-border-default); border-top: 2px solid var(--carbon-accent); border-radius: var(--carbon-radius-lg); box-shadow: var(--carbon-shadow-modal); max-height: calc(100vh - 32px);`
  - `modal-head`: `border-bottom: 1px solid var(--carbon-border-subtle); background: rgba(11, 13, 18, 0.48);`
  - `modal-body`: `overflow-y: auto;` (küçük ekranlarda kırpılma olmadan iç kaydırma).
  - `modal-foot`: `background: rgba(11, 13, 18, 0.72); border-top: 1px solid var(--carbon-border-subtle);`
- **`HowToPlayModal` (`size="wide"`, `max-width: 640px`)**:
  - Başlık: `Nasıl Oynanır`, sağ üst alt etiket (`headerRight`): `Kontroller ve kısayollar` (`12px`, `--carbon-text-muted`) + `×` kapatma butonu.
  - İçerik: Mevcut `HowToPlayCard` kontrol düzeni (2×4 kontrol ızgarası + tam genişlikli zümrüt `#4ADE80` sol şeritli `Can İğnesi [Q]` satırı + alt kısayol şeridi `[1][2][3][4] Slot · [Tab] Skor · [F] Tam Ekran · [M] Ses · [Esc] Menü` — `[Q] Hızlı Geçiş` kaldırıldı, `E` tuşu boş) karbon `#1B202B` kutular ve `#222834` keskin `2px` `<kbd>` tuş kaplarıyla sunulur.
  - Alt çubuk: Sağda `Anladım` (`btn btn-primary btn-sm`) kapatma butonu; `Esc` ve backdrop tıklamasıyla kapanır ve odağı `.home-nav-pill` butonuna geri verir.
- **`RoomPage` Yükleme / Hata Kartı (`.carbon-shell--room`)**:
  - Mevcut 3D AVM (`/avm-hero-bg.webp`) sakin karbon perdesi üzerinde ortalanmış `max-width: 440px` buzlu karbon panel (`background: var(--carbon-surface-solid); border-top: 2px solid var(--carbon-accent); border-radius: var(--carbon-radius-lg);`), hata durumunda kırmızı uyarı ikonu (`#FF9088`) + `Ana Ekrana Dön` birincil kırmızı CTA; yüklemede `#DA463E` dönen gösterge.

### 2.7 Tam Ekran 4 Sütunlu Bekleme Lobisi Taktik Karbon Sistemi (`WaitingLobbyView`, `v1.3.2`)

Bekleme Lobisi (`.app-shell.carbon-shell.carbon-shell--lobby`), eski `max-width: 1360px` dar kutusundan, orta `İZLEYİCİ` sütunundan, sabit sağ sohbet sütunundan ve alt `.lobby-footer` şeridinden tamamen çıkarılır. Ana sayfanın (`.carbon-shell--home`, `.home-topbar`, `.home-stage`, `.tactical-card`, `.tactical-corner`, `.tactical-card-eyebrow`, `.tactical-choice-grid` / `.tactical-choice-btn`, `.btn-quick-match-hero`, `.btn-bot-match-steel`, `.btn-tactical-*`) birebir görsel dili ve tam ekran genişlik/yükseklik düzeniyle (`width: 100%; max-width: none; min-height: 100dvh; display: flex; flex-direction: column;`) yeniden kurulur:

#### A. Yapışkan Tam Genişlik Üst Çubuk (`.lobby-topbar` — `.home-topbar` ile Birebir Eş)

- **Geometri & Yüzey**: `position: sticky; top: 0; z-index: 20; height: 54px; padding: 0 24px; background: rgba(11, 13, 18, 0.90); backdrop-filter: var(--carbon-blur-header); border-bottom: 1px solid var(--carbon-border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 12px;`.
- **Sol Grup (`.lobby-topbar-left`)**:
  1. **`← ÇIK`** butonu (`.home-nav-pill` stili, `onLeave`).
  2. **`BrandMark variant="tactical"`** (`breakshooter+` + **`v1.3.2`** kapsülü — Ana Sayfa ile birebir).
  3. İnce dikey ayırıcı (`.header-vdivider`) + Oda Adı (`room.name`, varsa şifre ikonu) + kompakt durum kapsülleri: `room.format` (`1v1` / `2v2`), `MATCH_END_CONFIG[room.endCondition].label`, `room.gameMode === 'shotgun_only'` ise `.badge-destructive-mode` (`Yıkıcı Mod`), `botCount > 0` ise `BotDifficultyBadge`.
- **Sağ Grup (`.lobby-topbar-right`, `gap: 8px`)**:
  1. **Oda Kodu Kopyala** (`.home-nav-pill.lobby-code-pill`, mono `#A7K9P2` + kopyala/onay ikonu).
  2. **Davet Linki Kopyala** (`.home-nav-pill`, kopyalandığında yeşil onay rengi).
  3. **`SOHBET` Aç/Kapa Butonu** (`.home-nav-pill.lobby-chat-toggle-btn`, `aria-expanded={chatOpen}`, `aria-controls="lobby-chat-drawer"`):
     - Mesaj ikonu + **`SOHBET`** etiketi; çekmece açıkken `.is-active` (`border-color: var(--carbon-accent); background: rgba(218, 70, 62, 0.16); color: #FFFFFF;`).
     - Çekmece kapalıyken yeni sohbet mesajı gelirse sağında okunmamış kırmızı sayaç rozeti **`.lobby-chat-unread-badge`** (`min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #DA463E; color: #FFFFFF; font-size: 10px; font-weight: 800;`, `9+` tavanı) belirir; çekmece açıldığında okunmamış sayaç sıfırlanır.
  4. **Hızlı Ses Aç/Kapa** (`.home-mute-btn`, `34×32 px`, Ana Sayfa ile birebir).

#### B. Soldan Sağa 4 Sütunlu Tam Ekran Sahne (`.lobby-stage`)

Alt `.lobby-footer` **tamamen kaldırılmıştır**. `.lobby-stage`, `flex: 1; width: 100%; max-width: none; padding: 18px 24px 20px; display: grid; gap: 16px; align-items: stretch;` ile tam ekranı doldurur:

| Sütun | Grid Alanı (`grid-area`) | Kart Sınıfı & Anasayfa Görsel Eşlemesi | İçerik & Davranış (`v1.3.2`) |
| :---: | :--- | :--- | :--- |
| **1. Sütun (Sol)** | `loadout` | `.tactical-card.lobby-col-loadout` (4 kırmızı `.tactical-corner`) | **Yukarıdan aşağı Silah Seçimi + Kompakt Operatör Seçimi**:<br>• Üstte `.tactical-card-eyebrow`: **`BAŞLANGIÇ SİLAHIN`** + alt not `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.<br>• 4 birincil silah (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Barrett M82`) **dikey tek sütun** (`WeaponCardGrid layout="vertical"`, kompakt yatay kart satırı: üstte tip + `✓ SEÇİLİ` / `Kilitli`, ortada ad + kısa hasar/şarjör + sağda `80×30` `WeaponPixelSprite`; `Yıkıcı Mod` uyarısı ve 3 silah kilidi aynen korunur).<br>• Altta kompakt **Operatör Seçimi** (`.lobby-operator-section`): eyebrow **`OPERATÖR`** + `2×2` (`.tactical-choice-grid--2`) taktik butonlar (`Kaplan`, `Tilki`, `Kurt`, `Şahin`) — her butonda **`24×24` `PixelOperatorAvatar`** + operatör adı (`text-transform: none`); seçili buton `.is-active` (`#DA463E` çerçeve + `rgba(218,70,62,0.24)` dolgu). |
| **2. Sütun** | `red` | `.tactical-card.lobby-col-team.team-red` (üst `3px #DA463E` aksan + kırmızı `.tactical-corner`) | **`KIRMIZI TAKIM`** (`{redPlayers.length}/{teamCapacity}`):<br>• Başlık: `■ KIRMIZI TAKIM` + sayı kapsülü (`.open-rooms-count`).<br>• Gövde: Oyuncu kartları (**sağda seçili silah `WeaponPixelSprite` vitriniyle**) + boş slotlar (`Boş Slot`).<br>• Alt aksiyonlar (`margin-top: auto`): Kırmızı takım katılım/değiştirme butonu (`Bu Takımdasın` / `Takım Değiştir` / `Takım Dolu`) + host ise `+ BOT EKLE` (`.btn-bot-add`, takım doluyken `disabled`). |
| **3. Sütun** | `blue` | `.tactical-card.lobby-col-team.team-blue` (üst `3px #3B82F6` aksan + mavi `.tactical-corner--blue`) | **`MAVİ TAKIM`** (`{bluePlayers.length}/{teamCapacity}`):<br>• Başlık: `■ MAVİ TAKIM` + sayı kapsülü.<br>• Gövde: Oyuncu kartları (**sağda seçili silah `WeaponPixelSprite` vitriniyle**) + boş slotlar (`Boş Slot`).<br>• Alt aksiyonlar (`margin-top: auto`): Mavi takım katılım/değiştirme butonu (`Bu Takımdasın` / `Takım Değiştir` / `Takım Dolu`) + host ise `+ BOT EKLE` (`.btn-bot-add`, takım doluyken `disabled`). |
| **4. Sütun (Sağ)** | `controls` | `.tactical-card.lobby-col-controls` (kırmızı neon çerçeve + 4 `.tactical-corner`, Ana Sayfa `.quick-match-tile` / `.custom-lobby-tile` diliyle) | **Yukarıdan aşağı Oyun Formatları, Host Bot Yönetimi & Neon-Kırmızı `MAÇI BAŞLAT`**:<br>• Eyebrow: **`MAÇ AYARLARI`**.<br>• **`FORMAT`**: `.tactical-choice-grid--2` → `1v1`, `2v2`.<br>• **`OYUN MODU`**: `.tactical-choice-grid--2` → `STANDART`, `YIKICI MOD` (`.is-mode-btn`).<br>• **`BİTİŞ`**: `2×2` `.tactical-choice-grid--2` → `10 Öld`, `25 Öld`, `5 dk`, `10 dk`.<br>• **`BOT ZORLUĞU`**: `.tactical-choice-grid--3` → `KOLAY`, `ORTA`, `ZOR` (`.is-diff-btn`, aktifken çelik-mavi).<br>• **Bot Bilgisi & Host Toplu Aksiyonları**: Kompakt bilgi kutusu (`ℹ Gerçek bir oyuncu katıldığında bir bot otomatik çıkarılıp yerini bırakır.`) + host ise yan yana **`BOŞLARI DOLDUR`** (`.btn-bot-match-steel` kompakt) ve **`BOTLARI TEMİZLE`** (`.btn-tactical-join.is-danger-hover`). Host değilse 4 ayar salt-okunur taktik rozet kutularında gösterilir.<br>• **En Altta (`margin-top: auto`) Neon-Kırmızı `MAÇI BAŞLAT` Hero CTA**: Host için Ana Sayfadaki **`.btn-quick-match-hero`** (`» MAÇI BAŞLAT «`, alt satır `MAÇA GEÇ`; `!canStart` iken `disabled` + üstünde kısa uyarı: `Başlamak için her iki takımda en az 1 oyuncu gerekir.`). Host değilse pasif taktik bekleme kutusu (`Oda yöneticisinin maçı başlatması bekleniyor...`). |

#### C. Oyuncu Kartı Sağ Tarafında Seçili Silah Görseli (`.lobby-player-row` & `.lobby-player-weapon-preview`)

Takım kartlarındaki her oyuncu satırı (hem gerçek oyuncular hem botlar) iki kolonlu yatay düzene sahiptir:

- **Sol Sütun (`.lobby-player-info`, `min-width: 0; flex: 1;`)**:
  - Üst satır: `24×24` `PixelOperatorAvatar` + oyuncu adı (`overflow: hidden; text-overflow: ellipsis;`) + bot ise `.bot-badge` (`BOT`) + kendisi ise `(Sen)` + host ise `Host` tacı + insan ve `ping > 0` ise `ms` ping.
  - Orta satır (`.player-weapon-sub`): `{WEAPONS[player.weaponId].name} · {OPERATORS[opId].name}` (`text-transform: none` — **`Kwc M11 Uzi`** korunur).
  - Alt satır (yalnızca Host, `.host-actions`): Karşı takıma taşıma (**`Maviye Al`** / **`Kırmızıya Al`**, karşı takım doluyken `disabled`) ve kaldırma (**`✕`** — botlarda tek tık `lobby:remove_bot`, insanlarda `kickConfirmId` onay çubuğu). **`İzle` butonu tamamen kaldırılmıştır.**
- **Sağ Sütun (`.lobby-player-weapon-preview`, `flex-shrink: 0; align-self: center;`)**:
  - Seçili silahın piksel-art vitrini: `<WeaponPixelSprite weaponId={player.weaponId} width={88} height={33} />` (`<= 720px` telefonda `width={72} height={27}`, tam `8:3` oran, `image-rendering: pixelated`, `shapeRendering="crispEdges"`).
  - Kutu stili: `padding: 6px 8px; border-radius: var(--carbon-radius-sm); background: rgba(9, 11, 15, 0.72); border: 1px solid var(--carbon-border-subtle); display: flex; align-items: center; justify-content: center;`; yerel oyuncunun kartında (`.is-self`) ince `border-color: rgba(218, 70, 62, 0.45); box-shadow: 0 0 12px rgba(218, 70, 62, 0.14);`.

#### D. Butonla Açılır-Kapanır Taktik Sohbet Çekmecesi (`.lobby-chat-drawer`)

- **Varsayılan Durum**: Kapalı (`chatOpen = false`). Üst çubuktaki `SOHBET` butonuna tıklandığında sağdan kayarak açılır (`transform: translateX(0)`, `transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Konum & Katman**:
  - Karartma arka planı (`.lobby-chat-backdrop`): `position: fixed; inset: 54px 0 0 0; z-index: 39; background: rgba(7, 9, 13, 0.46); backdrop-filter: blur(3px);` (tıklayınca çekmeceyi kapatır).
  - Çekmece (`.lobby-chat-drawer`): `position: fixed; top: 54px; right: 0; bottom: 0; width: min(380px, 100vw); z-index: 40; background: rgba(15, 19, 27, 0.96); border-left: 1px solid var(--carbon-border-default); box-shadow: -16px 0 44px rgba(0, 0, 0, 0.65); backdrop-filter: blur(14px); display: flex; flex-direction: column;`.
- **Kapanış & Erişilebilirlik**: `role="dialog"`, `aria-label="Lobi sohbeti"`. Üstte `SOHBET` başlığı + `×` kapatma butonu; **`Esc`** tuşu veya backdrop tıklamasıyla kapanır. Mesaj gönderen renkleri: Kırmızı `#FF9A94`, Mavi `#93C5FD`, Sistem `#67CEFF` (`spectator` rolü yoktur).

#### E. Bekleme Lobisi Responsive Kırılım Matrisi & Referans CSS (`v1.3.2`)

| Ekran Kırılımı | `.lobby-stage` Düzeni (`grid-template-areas`) | Oyuncu Kartı Silah Vitrini | `.lobby-chat-drawer` | Yatay Taşma |
| :--- | :--- | :---: | :---: | :---: |
| **Masaüstü (`>= 1280px`: `1920×1080`, `1440×900`, `1280×800`)** | **4 Sütun**: `"loadout red blue controls"` (`minmax(276px, 0.95fr) minmax(300px, 1.05fr) minmax(300px, 1.05fr) minmax(292px, 0.95fr)`, `gap: 16px`, tam ekran yükseklik) | `88×33 px` sağ blok | Sağdan `380 px` çekmece | **`0 px`** |
| **Tablet (`721px – 1279px`: `1024×768`)** | **`2×2` Izgara**: `"red blue"` üst sırada (takımlar yan yana), `"loadout controls"` alt sırada (`repeat(2, minmax(0, 1fr))`, `gap: 14px`) | `80×30 px` sağ blok | Sağdan `360 px` çekmece | **`0 px`** |
| **Mobil (`<= 720px`: `390×844`)** | **Tek Sütun (`1fr`)**: `"red" "blue" "loadout" "controls"` dikey yığılma (`padding: 12px; gap: 12px;`), `.lobby-topbar` `flex-wrap: wrap` kompakt kapsüller | `72×27 px` sağ blok | Tam genişlik `100vw` çekmece | **`0 px`** |

```css
/* v1.3.2 Tam Ekran 4 Sütunlu Bekleme Lobisi */
.carbon-shell--lobby {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.lobby-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  min-height: 54px;
  padding: 6px 24px;
  background: rgba(11, 13, 18, 0.90);
  backdrop-filter: var(--carbon-blur-header);
  border-bottom: 1px solid var(--carbon-border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lobby-stage {
  position: relative;
  z-index: 1;
  flex: 1;
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 18px 24px 20px;
  display: grid;
  grid-template-columns:
    minmax(276px, 0.95fr)
    minmax(300px, 1.05fr)
    minmax(300px, 1.05fr)
    minmax(292px, 0.95fr);
  grid-template-areas: "loadout red blue controls";
  gap: 16px;
  align-items: stretch;
}

.lobby-col-loadout { grid-area: loadout; }
.lobby-col-team.team-red { grid-area: red; }
.lobby-col-team.team-blue { grid-area: blue; }
.lobby-col-controls { grid-area: controls; }

.tactical-corner--blue {
  border-color: #60A5FA;
}

.lobby-player-card-grid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.lobby-player-weapon-preview {
  flex-shrink: 0;
  padding: 6px 8px;
  border-radius: var(--carbon-radius-sm);
  background: rgba(9, 11, 15, 0.72);
  border: 1px solid var(--carbon-border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}

.lobby-chat-unread-badge {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--carbon-accent);
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 1279px) {
  .lobby-stage {
    padding: 14px 16px 20px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas:
      "red blue"
      "loadout controls";
    gap: 14px;
  }
}

@media (max-width: 720px) {
  .lobby-topbar {
    padding: 8px 12px;
    flex-wrap: wrap;
    gap: 8px;
  }

  .lobby-stage {
    padding: 12px;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "red"
      "blue"
      "loadout"
      "controls";
    gap: 12px;
  }
}
```

### 2.8 Faz 2 — Oyun İçi Karbon Katmanlar & Küçük Oyun İçi Kartlar (`v0.9.0` #1)

#### A. Ortak Karbon Ayarlar Menüsü (`EscSettingsModal` — Oyun İçi `ESC` & Ana Sayfa `mode="home"`, `v1.3.2`)

- **Tek Bileşen, İki Bağlam**: `EscSettingsModal` hem oyun içi (`mode="multiplayer" | "poligon"`, `<Modal variant="carbon" closeOnEscape={false} ...>`) hem de Ana Sayfa alt sekme çubuğundaki **`AYARLAR`** öğesinden (`mode="home"`, `<Modal variant="carbon" closeOnEscape={true} ...>`) açılan **birebir aynı** koyu karbon ayarlar penceresidir; başlıkta **`[v1.3.2]`** rozeti görünür.
- **Ortak İçerik (Her İki Bağlamda Birebir Aynı)**:
  1. **Fare / Dokunmatik Hassasiyeti**: `0.20–3.00`, `step: 0.05`, canlı sayısal değer.
  2. **Ana Ses Düzeyi**: `0–100` slider + `Açık` / `Kapalı` sessiz butonu.
  3. **Grafik Kalitesi**: `Standart (Net)` (`1.5×` tavan) / `Performans (Maks. FPS)` (`1.0×` sabit).
  4. **Performans Göstergesi (`FPS + Ping`)**: `Açık` / `Kapalı` karbon toggle anahtarı.
  5. **Güncel Tuş Özeti (`.settings-keybinds-summary`, `v1.3.0`)**: İki sütunlu kompakt karbon kılavuz (`.settings-keybinds-grid`): `WASD` Hareket · `Shift` Yavaş Yürü · `Space` Zıpla · `C / Ctrl` Eğil · `Sol / Sağ Tık` Ateş / Nişan & Dürbün · `R` Şarjör · **`Q` Can İğnesi (+30 HP)** · `1–4 / Scroll` Ekipman · `Tab` Skor · `F` Tam Ekran · `M` Ses · `Esc` Menü (`Q` hızlı geçiş kaldırılmıştır, `E` tuşu boştur).
  - Poligon modunda (`mode === 'poligon'`) ek olarak 4 silahlı Poligon silah seçici (`WeaponCardGrid compact`, `2×2` ızgara) yer alır; etiket günceldir: **`Poligon Silahı (1-4 ana silah · 5 M1911 · 6 bıçak · 7 bomba · Q iğne · Scroll)`**.
- **Alt Çubuk (Footer) Ayrımı**:
  - `mode === 'home'`: Solda sakin not (`"Ayarlar otomatik kaydedilir."`, `12px`, `--carbon-text-muted`), sağda tek birincil **`Kapat`** (`btn btn-primary`) butonu; `Esc`, backdrop veya `×` ile kapanır ve odağı `AYARLAR` sekme öğesine döndürür.
  - `mode === 'multiplayer' | 'poligon'`: Mevcut `Odadan Çık` / `Lobiye Dön` / `Oyuna Dön` butonları korunur.
- **Karbon İç Kontroller (`global.css` — `.carbon-modal` & `.settings-keybinds-summary`)**:
  ```css
  .carbon-modal .settings-keybinds-summary {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    background: var(--carbon-bg-deep);
    border: 1px solid var(--carbon-border-subtle);
    border-radius: var(--carbon-radius-md);
  }

  .carbon-modal .settings-keybinds-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    font-size: 12px;
    color: var(--carbon-text-secondary);
  }

  .carbon-modal .settings-keybind-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }

  .carbon-modal .settings-keybind-item.is-heal {
    color: var(--hud-heal-bright);
  }

  @media (max-width: 600px) {
    .carbon-modal .settings-keybinds-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  ```
  ```css
  .carbon-modal .brand-version {
    border-radius: var(--carbon-radius-xs);
    background: var(--carbon-accent-tint);
    color: var(--carbon-accent-text);
    border: 1px solid var(--carbon-border-accent);
  }

  .carbon-modal .settings-val {
    color: var(--carbon-text-primary);
  }

  .carbon-modal .esc-bg-note {
    color: var(--carbon-text-muted);
  }

  .carbon-modal .range-slider {
    height: 6px;
    border-radius: var(--carbon-radius-xs);
    background: var(--carbon-bg-deep);
    border: 1px solid var(--carbon-border-subtle);
  }

  .carbon-modal .range-slider::-webkit-slider-thumb {
    width: 16px;
    height: 16px;
    border-radius: 3px;
    background: var(--carbon-text-primary);
    border: 2px solid var(--carbon-accent);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
  }

  .carbon-modal .range-slider::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border-radius: 3px;
    background: var(--carbon-text-primary);
    border: 2px solid var(--carbon-accent);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
  }

  .carbon-modal .toggle-switch {
    border-radius: var(--carbon-radius-sm);
    background: var(--carbon-bg-deep);
    border: 1px solid var(--carbon-border-default);
    color: var(--carbon-text-secondary);
  }

  .carbon-modal .toggle-switch.on {
    background: var(--carbon-accent-tint);
    border-color: var(--carbon-border-accent);
    color: var(--carbon-accent-text);
  }

  .carbon-modal .toggle-switch-dot {
    background: var(--carbon-text-muted);
  }

  .carbon-modal .toggle-switch.on .toggle-switch-dot {
    background: var(--carbon-accent);
  }

  .carbon-modal .btn-danger {
    background: rgba(218, 70, 62, 0.16);
    color: var(--status-danger);
    border-color: rgba(255, 144, 136, 0.45);
  }

  .carbon-modal .btn-danger:hover:not(:disabled) {
    background: rgba(218, 70, 62, 0.28);
    border-color: rgba(255, 144, 136, 0.72);
  }
  ```
- **Tek Kaynaklı `Escape` Kapanış Sözleşmesi (`Modal.tsx` + `GameView.tsx`)**:
  - **Giderilen Hata**: Önceki sürümde `Modal.tsx` ve `GameView.tsx` aynı anda `window` üzerinde `keydown` (`Escape`) dinliyordu; canlı maçta `Esc` menüsü açıkken `Esc`'ye basıldığında menü kapanıp aynı olay içinde yeniden açılıyordu.
  - **Kesin Çözüm**: `Modal.tsx` `closeOnEscape?: boolean` (varsayılan `true`) prop'unu destekler; `EscSettingsModal`, `<Modal variant="carbon" closeOnEscape={false} ...>` geçirir. Oyun içi `Escape` tuşunun tek otoritesi `GameView.tsx` olur (`!e.repeat` korumalı): `escOpen === true` ise `handleResume()` (menüyü kapatır ve masaüstünde pointer-lock ister), `escOpen === false && !pointerLockedRef.current` ise `setEscOpen(true)` çağırır. Menü modalları (`HowToPlayModal`, `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal`) `closeOnEscape = true` varsayılanını korur.

#### B. Maça Hazırlık (`DeployOverlay`) & 5 sn Ölüm Ekranı (`DeathOverlay`) — Koyu Karbon Kabuk & 390 px Denge

- **Karbon Dış Kabuk (`global.css`)**:
  ```css
  .combat-overlay {
    position: absolute;
    inset: 0;
    z-index: var(--z-death);
    background: var(--carbon-backdrop);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-5);
  }

  .combat-overlay-card {
    width: 100%;
    max-width: 780px;
    max-height: calc(100dvh - 32px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 24px 26px;
    border-radius: var(--carbon-radius-lg);
    background: var(--carbon-surface-solid);
    border: 1px solid var(--carbon-border-default);
    border-top: 2px solid var(--carbon-accent);
    box-shadow: var(--carbon-shadow-modal);
    color: var(--carbon-text-primary);
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .combat-overlay-card.is-death {
    background-image: linear-gradient(
      180deg,
      rgba(218, 70, 62, 0.10) 0%,
      transparent 112px
    );
  }

  .combat-overlay-card .badge-accent {
    border-radius: var(--carbon-radius-sm);
    background: var(--carbon-accent-tint);
    color: var(--carbon-accent-text);
    border-color: var(--carbon-border-accent);
  }

  .combat-countdown {
    color: var(--carbon-text-primary);
  }

  .combat-killer-line {
    color: var(--carbon-text-secondary);
  }

  .combat-overlay-card kbd {
    border-radius: var(--carbon-radius-xs);
    background: var(--carbon-interactive);
    border-color: var(--carbon-border-default);
    color: var(--carbon-text-primary);
  }

  .combat-overlay-card .weapon-type-pill {
    border-radius: var(--carbon-radius-xs);
    background: var(--carbon-weapon-band);
    border-color: var(--carbon-border-default);
    color: var(--carbon-text-secondary);
  }

  .combat-overlay-card .section-eyebrow,
  .combat-overlay-card .field-hint {
    color: var(--carbon-text-muted);
  }

  .combat-overlay-foot {
    padding-top: 14px;
    border-top: 1px solid var(--carbon-border-subtle);
  }

  .combat-overlay-foot .btn-primary {
    border-radius: var(--carbon-radius-md);
    background: var(--carbon-accent);
    box-shadow: var(--carbon-shadow-cta);
  }

  .combat-info-bar {
    padding: 9px 12px;
    border-radius: var(--carbon-radius-sm);
    background: var(--carbon-bg-deep);
    border: 1px solid rgba(103, 206, 255, 0.24);
    color: var(--status-info);
    font-size: 12.5px;
    line-height: 1.38;
    text-align: center;
  }
  ```
- **390 px Telefon Dikey Sığma & Scroll Dengesi (`@media (max-width: 600px)`)**:
  - `.combat-overlay`: `padding: 10px; align-items: center;`
  - `.combat-overlay-card`: `padding: 14px 12px; gap: 10px; max-height: calc(100dvh - 20px); overflow-y: auto;`
  - `.combat-countdown`: `font-size: 20px; line-height: 1.15;` · `.combat-killer-line`: `font-size: 12.5px;`
  - `.combat-overlay-card .weapon-card-preview`: `height: 40px; padding: 4px 8px;` (`svg { max-height: 30px; width: auto; }`) · `.weapon-card-body`: `padding: 8px 10px; gap: 3px;` · `.weapon-card-name`: `font-size: 13.5px;`
  - `.combat-overlay-foot`: `flex-direction: column; align-items: stretch; gap: 10px; padding-top: 10px;` ve `.btn-primary` tam genişlik (`width: 100%`) → `390×844` ekranda `0 px` yatay taşma ve pürüzsüz dikey denge.

#### C. Küçük Oyun İçi Karbon Kartlar (`pointer-lock-card`, `hud-poligon-capsule`, `phone-info-banner`, `hud-spawn-shield`)

| Bileşen | CSS / Karbon Tasarım Kuralı (`v0.9.0`) |
| :--- | :--- |
| **Masaüstü Nişan Kartı (`.pointer-lock-overlay` & `.pointer-lock-card`)** | Overlay `background: rgba(7, 9, 13, 0.48); backdrop-filter: blur(2px);`. Kart `padding: 18px 28px; border-radius: var(--carbon-radius-lg); background: var(--carbon-surface-hud); border: 1px solid var(--carbon-border-default); border-top: 2px solid var(--carbon-accent); box-shadow: var(--carbon-shadow-modal); backdrop-filter: var(--carbon-blur-panel);`. Başlık `--carbon-text-primary`, alt ipucu `--carbon-text-secondary`. |
| **Poligon Üst Barı (`.hud-poligon-capsule` & `[1]-[6]` `.hud-poligon-weapon-pill`)** | Kapsül `border-radius: var(--carbon-radius-md); background: var(--carbon-surface-hud); border: 1px solid var(--carbon-border-default); border-top: 2px solid var(--status-info); box-shadow: var(--carbon-shadow-panel); backdrop-filter: blur(10px);`. `[1]-[6]` düğmeleri: `border-radius: var(--carbon-radius-sm); background: var(--carbon-elevated); border: 1px solid var(--carbon-border-default); color: var(--carbon-text-secondary); box-shadow: none;`; hover `#2B3242` / `--carbon-border-strong` / `#F3F5F8`; aktif `background: rgba(218, 70, 62, 0.24); border-color: var(--carbon-accent); color: #FFFFFF; box-shadow: 0 0 12px rgba(218, 70, 62, 0.24);`; tükenmiş `Bomba ×0` `opacity: 0.42; color: var(--status-danger);`. Kafa hasar etiketi (`.hud-poligon-dmg.is-headshot`): `border-radius: 3px; background: rgba(251, 191, 36, 0.16); border: 1px solid rgba(251, 191, 36, 0.62); color: #FDE68A;`. |
| **Telefon Bilgi Bandı (`.phone-info-banner`)** | `border-radius: var(--carbon-radius-md); background: rgba(14, 17, 24, 0.92); border: 1px solid var(--status-warning-border); border-left: 3px solid var(--status-warning); color: var(--status-warning); box-shadow: var(--carbon-shadow-panel); backdrop-filter: blur(10px);`. |
| **Sol Üst Doğuş Koruması (`.hud-spawn-shield` — `.hud-top-left` içinde)** | Artık bağımsız `position: absolute` **değildir**; `.hud-top-left` dikey akışında `MinimapRadar`'ın hemen altında (`gap: 8px` masaüstü, `6px` tablet/telefon) oturur. `border-radius: var(--carbon-radius-sm); background: rgba(14, 17, 24, 0.88); border: 1px solid rgba(103, 206, 255, 0.40); border-left: 3px solid var(--status-info); box-shadow: var(--carbon-shadow-panel); backdrop-filter: blur(8px);`. Genişlik: masaüstü **`168 px`** (mini haritayla birebir), tablet **`140 px`** (`padding: 5px 8px; font-size: 11px;`), telefon **`min-width: 148 px`** (`padding: 5px 8px; font-size: 10.5px;`). |

---

### 2.9 Sol Üst Köşe Kare Taktik Mini Harita (`MinimapRadar` — `v0.9.0` #3)

#### A. Ortak Radar Sabitleri (`RADAR_CONFIG` — `shared/src/constants.ts`)

| Sabit | Değer | Açıklama |
| :--- | :---: | :--- |
| `RADAR_CONFIG.rangeMeters` | **`20`** | Merkezden karenin kenarına kapsanan gerçek dünya yarıçapı (`40 m × 40 m` görünür pencere — `36 × 52 m` AVM haritasında komşu koridorları ve atriumu ideal ölçekle gösterir). |
| `RADAR_CONFIG.enemyRevealDurationMs` | **`2500`** | Düşman ateşli silahla ateş ettiğinde (`match:shot`) son ateş konumunda beliren radar sinyalinin görünme ve kademeli sönüm süresi (`2.5 sn`). |
| `RADAR_CONFIG.grenadePingDurationMs` | **`1200`** | El bombası patlamasında (`match:grenade:explode`) patlama noktasından yayılan turuncu dalga halkası süresi (`1.2 sn`). |

#### B. Konum, Kare Ölçüler, Çakışmasızlık & Gizlenme Kuralları (`.hud-top-left`)

Sol üst köşedeki mini harita ve doğuş koruması tek bir dikey kapsayıcıda (`.hud-top-left`) birleştirilir:

```css
.hud-top-left {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  pointer-events: none;
}

.hud-minimap-frame {
  position: relative;
  width: 168px;
  height: 168px;
  border-radius: var(--carbon-radius-sm);
  background: var(--carbon-radar-bg);
  border: 1px solid var(--carbon-radar-border);
  box-shadow: var(--carbon-radar-shadow);
  overflow: hidden;
  flex-shrink: 0;
}

.hud-minimap-frame::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--carbon-accent) 0%, rgba(226, 232, 240, 0.24) 45%, transparent 100%);
  z-index: 2;
  pointer-events: none;
}

.hud-minimap-frame.is-poligon::before {
  background: linear-gradient(90deg, var(--status-info) 0%, rgba(226, 232, 240, 0.24) 45%, transparent 100%);
}

.hud-minimap-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
```

| Ekran Boyutu | `.hud-top-left` Konumu | Kare Mini Harita Ölçüsü | Ölçek (`px / m`) | `hud-spawn-shield` Konumu & Ölçüsü | Çakışmasızlık Doğrulaması |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Masaüstü (`1280×800`+)** | `top: 16px; left: 16px; gap: 8px;` | **`168 × 168 px`** (`x: 16..184`, `y: 16..184`) | `4.20 px/m` | Altında (`y: 192..236`), `width: 168px` | Üst orta skor kapsülü (`x: 492..788`) ile **`308 px`**, Poligon barı (`x: 396..884`) ile **`212 px`**, sol alt can/şırınga (`y: 654..776`) ile **`418 px`** temiz boşluk. |
| **Tablet (`1024×768`, `.is-tablet` / `601–1180px`)** | `top: 14px; left: 16px; gap: 6px;` | **`140 × 140 px`** (`x: 16..156`, `y: 14..154`) | `3.50 px/m` | Altında (`y: 160..202`), `width: 140px` | Skor kapsülü + `[Skor]` (`x: 321..703`, `top: 62px`) ile **`165 px`**, Poligon barı (`x: 268..756`, `top: 62px`) ile **`112 px`**, sol joystick (`bottom: 144px`, `y: 492..624`) ile **`290 px`** dikey boşluk (`601–960px` dar pencerede `.hud-poligon-capsule` `max-width: min(460px, calc(100vw - 320px))`). |
| **Telefon — Multiplayer (`390×844`, `<= 600px`)** | `top: 100px; left: 8px; gap: 6px;` | **`96 × 96 px`** (`x: 8..104`, `y: 100..196`) | `2.40 px/m` | Altında (`y: 202..242`), `min-width: 148px` | Üst kontrol çubuğu (`y: 8..36`) + skor kapsülü (`y: 44..92`) altında **`8 px`** net boşluk; sağ üst Kill Feed (`max-width: calc(100vw - 118px)`) ile **`>= 14 px`** yatay, sol alt can/şırınga (`y: 686..772`) ile **`444 px`** dikey boşluk. |
| **Telefon — Poligon (`390×844`, `.is-poligon` & `<= 600px`)** | `top: 156px; left: 8px; gap: 6px;` | **`96 × 96 px`** (`x: 8..104`, `y: 156..252`) | `2.40 px/m` | Poligon'da shield yok | 2 satırlı Poligon üst barı (`y: 44..148`) altında **`8 px`** temiz boşluk. |
| **Çok Kısa Yatay Ekran (`max-height: 460px` / `< 360px`)** | `top: 52px; left: 8px;` | **`80 × 80 px`** (`< 360px` yükseklikte **gizli**) | `2.00 px/m` | Gizli / sığan ölçek | Merkez nişangâh (`y = 50%`) asla kapanmaz. |

- **Görünürlük / Gizlenme Kuralları**:
  - **Gösterilir**: Canlı Çok Oyunculu maçta yerel oyuncu canlıyken (`isAlive && !awaitingDeploy && !deathFallActive`), ayrıca Poligon modunda (`mode === 'poligon'`) tam ekran örtücü katmanlar kapalıyken.
  - **Gizlenir**: `DeployOverlay`, `DeathOverlay`, `deathFallActive` (`0.75 sn` ölüm düşüşü), `ScoreboardOverlay` (`Tab`), `EscSettingsModal`, `MatchEndOverlay` açıkken veya viewport yüksekliği `< 360 px` olduğunda.

#### C. Oyuncu Merkezli Dönen Radar Matematiği & Canvas 2D Çizim Mimarisi

- **Sıfır React Re-Render İlkesi**: `MinimapRadar` yalnızca statik `<canvas>` kabuğunu mount eder (`role="img"`, `aria-label="Taktik mini harita"`). Çizim, `GameEngine` ana animasyon döngüsünde (veya `GameEngine`'den okunan ref tabanlı `MinimapRenderer` sınıfında) doğrudan Canvas 2D API ile çalışır; her karede `setState` tetiklenmez. Canvas iç çözünürlüğü `Math.round(cssSize * Math.min(window.devicePixelRatio || 1, 2))` ile keskin tutulur.
- **Kesin Dönen Dünya → Radar Dönüşümü (`shared/src/physics.ts` `yaw` Sözleşmesiyle %100 Doğrulanmış)**:
  - `forward = (-sin(yaw), -cos(yaw))`, `right = (cos(yaw), -sin(yaw))` olduğu için dünya noktası `(wx, wz)` yerel oyuncu `(px, pz, yaw)` merkezli karenin `(cx, cy)` piksellerine şu tek Canvas 2D matrisiyle birebir dönüşür (`scale = (size / 2) / RADAR_CONFIG.rangeMeters`):
    ```ts
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(yaw);           // Pozitif +yaw: oyuncunun bakışı daima -Y (YUKARI) olur!
    ctx.scale(scale, scale);
    ctx.translate(-playerX, -playerZ);
    // Harita zemini, spawn bölgeleri ve AVM_MAP_COLLIDERS (floor/ceiling hariç 56 kutu) burada çizilir
    ctx.restore();
    ```
  - Tek nokta hesabı (dinamik işaretçiler, kenar kenetleme ve Kuzey `K` için):
    - `dx = wx - playerX`, `dz = wz - playerZ`
    - `rx = dx * Math.cos(yaw) - dz * Math.sin(yaw)` (sağ `+`, sol `-` metre)
    - `ry = dx * Math.sin(yaw) + dz * Math.cos(yaw)` (aşağı `+`, ileri/yukarı `-` metre)
    - `screenX = cx + rx * scale`, `screenY = cy + ry * scale`
  - **Dönen Kuzey (`K`, `-Z`) İşareti**: Birim kuzey vektörü `(nx, ny) = (Math.sin(yaw), -Math.cos(yaw))` karenin iç kenarına (`halfInner = size / 2 - 9`) `t = halfInner / Math.max(Math.abs(nx), Math.abs(ny))` ile kenetlenir; `14×14 px` (telefonda `12×12 px`) `#090B0F` kutu içinde `#FF9A94` kalın **`K`** etiketi çizilir.

#### D. Yüksek Kontrastlı Katman Renkleri & Taktik Görünürlük Kuralları

| Çizim Sırası | Katman / Öğe | Kesin Renk & Görsel Tarif | Taktik Davranış Kuralı |
| :---: | :--- | :--- | :--- |
| **1** | **Harita Dışı Boşluk** | `#090B0F` | Karenin tüm arka planı. |
| **2** | **Yürünebilir AVM Zemini & Spawn Tonları** | Zemin (`X:-18..18, Z:-26..26`): `#151B24`<br>Kırmızı Spawn (`Z:-26..-19.5`): `rgba(218, 70, 62, 0.16)` + sınır `rgba(218, 70, 62, 0.40)`<br>Mavi Spawn (`Z:+19.5..26`): `rgba(59, 130, 246, 0.16)` + sınır `rgba(59, 130, 246, 0.40)` | Oyuncu haritada kuzey/güney yönünü anında kavrar. |
| **3** | **Taktik Izgara & Menzil Halkası** | `4 m` aralıklı ince ızgara `rgba(226, 232, 240, 0.045)` + `10 m` kesikli merkez halkası `rgba(226, 232, 240, 0.08)` | Mesafe kestirimi (`10 m` = yarı mesafe, kenar = `20 m`). |
| **4** | **Harita Geometrisi (`AVM_MAP_COLLIDERS`, `56` Kutu)** | • `cover_low` (`0.78 m`): `#273244` dolgu, `rgba(148, 163, 184, 0.30)` kenar<br>• `cover_med` (`0.88 m`): `#334155` dolgu, `rgba(203, 213, 225, 0.36)` kenar<br>• `atrium_fountain_spire` (`fountain_water`): `#1D6FA5` dolgu, `#38BDF8` kenar<br>• `wall` & `pillar` (`3.2–6.0 m`): `#556275` dolgu, `#8B9BB2` keskin kenar (dış duvarlar `#64748B`, kuzey/güney spawn duvarlarında `1.5 px` takım şeridi) | `floor` ve `ceiling` çizilmez; duvar vs tırmanılabilir siper vs merkez fıskiye tek bakışta ayrışır. |
| **5** | **Bomba Patlama Dalgası (`1.2 sn`)** | Turuncu genişleyen halka `#FB923C`, yarıçap `1.2 m → 5.0 m`, opaklık `0.85 → 0.00` (`strokeWidth: 1.8 px`) | `match:grenade:explode` (ve Poligon patlaması) ile `RADAR_CONFIG.grenadePingDurationMs` (`1200 ms`) boyunca oynar. |
| **6** | **Poligon Hedef Mankenleri (`mode === 'poligon'`)** | Altın-turuncu hedef noktası `#FBBF24`, `r = 3.2 / 2.8 / 2.4 px`, `1 px #090B0F` kontur + merkez `#FFFBEB` piksel | `POLIGON_TARGETS` (12 manken) içinden yalnızca **ayakta/canlı** olanlar görünür; yıkılınca gizlenir, `3.0 sn` sonra dikilince geri gelir. |
| **7** | **Takım Arkadaşları (Canlı)** | Kırmızı `#FF5A52` (kenar `#090B0F`), Mavi `#60A5FA` (kenar `#090B0F`); `r = 3.8 / 3.4 / 2.8 px` + isteğe bağlı kısa `2 px` bakış tırnağı | **Çok Oyunculu**: Canlı takım arkadaşları **her zaman** görünür. |
| **8** | **Düşman Ateş Sinyali (`2.5 sn` — Ateş Edince Göster)** | Parlak düşman rengi (Kırmızı `#FF4D45` / Mavi `#38BDF8`), `r = 4.2 / 3.6 / 3.0 px` çekirdek + `1 px #090B0F` kontur + ilk `650 ms` genişleyen nabız halkası (`r: 4.5 → 13 px`, `reduced-motion`: sabit ince halka). Çekirdek `0–1500 ms` tam parlak, `1500–2500 ms` kademeli `1 → 0` sönüm. | Düşmanlar varsayılan olarak **GİZLİDİR**. Yalnızca ateşli silahla ateş ettiklerinde (`match:shot`) son ateş konumunda (`origin.x, origin.z`) belirir; düşman ölürse aktif pini temizlenir. Menzil (`20 m`) dışındaysa karenin iç kenarına (`6 px` pay) kenetlenen küçük `5 px` yön üçgeni/oku olarak aynı `2.5 sn` sönümle gösterilir. |
| **9** | **Merkez Oyuncu & Bakış Konisi (FOV)** | **FOV Konisi**: Merkezden yukarıya `±45°` (`90°`), yarıçap `38%` kare boyu, radyal gradyan `rgba(243, 245, 248, 0.16) → 0`.<br>**Yön Oku**: Tam merkezde daima yukarı bakan keskin beyaz taktik chevron (`#F3F5F8`, `1.5 px #090B0F` kontur). | Oyuncunun konumu ve ileri görüş açısı her karede net okunur. |
| **10** | **Dönen Kuzey (`K`) İşareti** | `14×14 px` (tel `12×12 px`) `#090B0F` kutu, `1 px rgba(226, 232, 240, 0.22)` kenarlık, `#FF9A94` kalın **`K`** (`8.5 px` / `7.5 px` `--font-mono`). | Karenin iç kenarında `-Z` yönünü gerçek zamanlı takip eder. |

---

### 2.10 `v1.0.0` Bot Sistemi Tasarım Bileşenleri & `BOT` Rozet Standardı

#### A. Tek Paylaşımlı `BOT` Rozeti (`BotBadge` — `.bot-badge`)

Botlar oyunun hiçbir yerinde isim stringi içine `[BOT]` eklenerek yazılmaz (`nickname` daima temiz Türkçe kısa isimdir: `Kaya`, `Mert`, `Bora`, `Ege`, `Emre`, `Deniz`, `Arda`, `Kerem`…). Bot kimliği her ekranda tek paylaşımlı karbon/teknik **`.bot-badge`** bileşeniyle gösterilir:

| Varyant | CSS Sınıfı | Boyut & Tipografi | Kullanıldığı Yüzeyler |
| :--- | :--- | :--- | :--- |
| **Varsayılan** | `.bot-badge` | `height: 16px; padding: 0 5px; font-size: 9.5px; border-radius: 2px;` | Bekleme Lobisi oyuncu kartı (`.player-row.is-bot`), `DeathOverlay` (`.combat-killer-line`), `MatchEndOverlay` MVP kartı |
| **Kompakt Tablo** | `.bot-badge.is-compact` | `height: 14px; padding: 0 4px; font-size: 8.5px; border-radius: 2px;` | `ScoreboardOverlay` (5 sütun), `MatchEndOverlay` yan yana 7 sütunlu takım tabloları, Oda Listesi kapasite eki |
| **Mikro Kill Feed** | `.bot-badge.is-micro` | `height: 13px; padding: 0 3.5px; font-size: 8px; border-radius: 0;` (`<= 600px`: `height: 12px; padding: 0 3px; font-size: 7.5px;`) | Sağ üst Kill Feed (`.kill-feed-row` — keskin `0px` `KAFA` rozeti ve `48×18`/`36×14` silah ikonuyla görsel uyum) |

```css
.bot-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 16px;
  padding: 0 5px;
  border-radius: var(--carbon-radius-xs);
  background: var(--carbon-bot-bg);
  border: 1px solid var(--carbon-bot-border);
  color: var(--carbon-bot-text);
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
  vertical-align: middle;
}

.bot-badge.is-compact {
  height: 14px;
  padding: 0 4px;
  font-size: 8.5px;
  letter-spacing: 0.05em;
}

.bot-badge.is-micro {
  height: 13px;
  padding: 0 3.5px;
  border-radius: 0;
  font-size: 8px;
  letter-spacing: 0.04em;
  box-shadow: 0 0 0 1px var(--pixel-border-dark);
}

@media (max-width: 600px) {
  .bot-badge.is-micro {
    height: 12px;
    padding: 0 3px;
    font-size: 7.5px;
  }
}

.scoreboard-ping-bot {
  color: var(--carbon-text-muted);
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
}
```

- **Evrensel Bot Gösterim Kuralları**:
  1. **İsim Tekrarı Yok**: `nickname` yalnızca temiz addır (`Kaya`); rozet her zaman ayrı `<span>` öğesi olarak adın hemen sağında yer alır (`aria-label="Bot oyuncu"` veya `title="Yapay zekâ bot"`).
  2. **`0 ms` Ping Yazılmaz**: Botlarda gerçek ağ gecikmesi olmadığından Lobi kartında ms gösterilmez, `ScoreboardOverlay` ve `MatchEndOverlay` `Ping` sütununda `0 ms` yerine sade **`BOT`** (`.scoreboard-ping-bot`) gösterilir.
  3. **Host Tacı Asla Bota Gelmez**: `isBot === true` iken `CrownIcon` / `.host-badge` hiçbir koşulda render edilmez.

#### B. Bot Zorluğu Rozeti (`BotDifficultyBadge` — `.badge-bot-diff`)

`BotDifficulty = 'easy' | 'medium' | 'hard'` için Türkçe etiketler sabit ve tek kaynaktan gelir: **`Kolay`** (`easy`), **`Orta`** (`medium`, varsayılan), **`Zor`** (`hard`).

```css
.badge-bot-diff {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 7px;
  border-radius: var(--carbon-radius-sm);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
  flex-shrink: 0;
}

.badge-bot-diff.is-easy {
  background: var(--carbon-diff-easy-bg);
  border: 1px solid var(--carbon-diff-easy-border);
  color: var(--carbon-diff-easy-text);
}

.badge-bot-diff.is-medium {
  background: var(--carbon-diff-medium-bg);
  border: 1px solid var(--carbon-diff-medium-border);
  color: var(--carbon-diff-medium-text);
}

.badge-bot-diff.is-hard {
  background: var(--carbon-diff-hard-bg);
  border: 1px solid var(--carbon-diff-hard-border);
  color: var(--carbon-diff-hard-text);
}
```

#### C. `v1.3.0` Ana Sayfa Menü Sistemi (`OYNA` 3 Bölgeli Yerleşim, 4 Silahlı Holografik Vitrin, Canlı `SİLAHLAR`/`OPERATÖRLER`/`ODALAR` Sekmeleri & `MAĞAZA` `Yakında` Paneli)

`design/ref-home-menu.jpg` referansıyla birebir uyumlu 2 katmanlı üst navigasyon, `1920×1080` tam genişlikli sahne (`width: 100%; max-width: none;`) ve 3 bölgeli taktik `OYNA` düzeni korunur; `v1.3.0`'da **`OPERATÖRLER`** sekmesi canlıya alınır ve **`Barrett M82`** cephanelik + holografik vitrine eklenir:

- **1. `OYNA` Sekmesi — 3 Bölgeli Tam Genişlik Masaüstü & Responsive Izgara (`.home-stage`)**:
  - **`1920×1080` (`>= 1600px`, Tam Genişlik Korunur)**: `width: 100%; max-width: none; margin: 0; padding: 24px clamp(36px, 2.5vw, 64px) 28px; grid-template-columns: clamp(340px, 19.5vw, 410px) clamp(348px, 20vw, 420px) minmax(300px, 1fr); gap: 22px;` — `home-holo-weapon-card` `width: clamp(256px, 15vw, 300px); margin-top: clamp(24px, 4vh, 52px);`.
  - **`1440×900` (`1360–1599px`)**: `width: 100%; max-width: none; padding: 20px 28px 24px; grid-template-columns: 324px 332px minmax(260px, 1fr); gap: 18px; align-items: start;`.
  - **`1280×800` (`1081–1359px`)**: `padding: 14px 20px 18px; grid-template-columns: 298px 306px minmax(240px, 1fr); gap: 14px;` — `0 px` yatay taşma ve `0 px` asker/kart çakışması.
  - **`1024×768` (`<= 1080px`)**: `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding: 14px 16px 24px;` — Sol sütun + Orta sütun yan yana, sağ bölgedeki holografik silah vitrini tam genişlik (`grid-column: 1 / -1`) kompakt yatay vitrin şeridi; `0 px` yatay taşma.
  - **`390×844` (`<= 720px`)**: `grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px 12px 24px;` — Temiz dikey yığılma (`OYUNCU KİMLİĞİ` → `HIZLI MAÇ` → `BOTLARLA OYNA` → `Holografik Silah Vitrini` → `ÖZEL LOBİLER / ODA KODU` → `AÇIK ODALAR`); `0 px` yatay taşma.

- **2. Sol Sütun — 3 Ayrı Taktik Kart (`.home-col-left`, `display: flex; flex-direction: column; gap: 14px;`)**:
  1. **`OYUNCU KİMLİĞİ` (`.tactical-card.identity-tile`)**:
     - Koyu karbon cam (`rgba(15, 19, 27, 0.86)`), `border: 1px solid rgba(226, 232, 240, 0.16)`, `border-radius: 6px`, `padding: 13px 14px`.
     - Üstte eyebrow başlık: `OYUNCU KİMLİĞİ` (`10.5px 700 uppercase`, `letter-spacing: 0.10em`, `#919BAA`) + sağda seçili operatör kısa etiketi (ör. `KAPLAN` / `TİLKİ` / `KURT` / `ŞAHİN`, tıklandığında `OPERATÖRLER` sekmesine gider).
     - İç satır: Solda **`44×44 px` seçili operatör piksel avatarı** (`PixelOperatorAvatar operatorId={preferredOperator}`, `24×24` / `16×16` integer grid inline SVG, `shapeRendering="crispEdges"` — `Kaplan`, `Tilki`, `Kurt` veya `Şahin` seçimiyle anında değişir; avatar tıklanabilir buton olarak `OPERATÖRLER` sekmesini açabilir), ortada anında düzenlenebilir büyük kullanıcı adı girişi (`.identity-nick-input`, `18px 700 #F3F5F8`, altında `2–16 KARAKTER · KAYDEDİLDİ` veya geçersizse `#FF9088` hata satırı), sağda **`28×32 px` 3 kademeli çelik rütbe/şerit simgesi** (`RankChevronGlyph` inline SVG, dekoratif `aria-hidden="true"`).
  2. **`HIZLI MAÇ` (`.tactical-card.quick-match-tile`) — Kırmızı Neon Çerçeveli**:
     - `border: 1.5px solid var(--carbon-neon-red-border); background: linear-gradient(180deg, rgba(36, 15, 19, 0.88) 0%, rgba(14, 17, 24, 0.92) 100%); box-shadow: var(--carbon-neon-red-glow), inset 0 0 22px rgba(218, 70, 62, 0.10); border-radius: 6px; padding: 14px;` + 4 köşede `10×10 px` parlak `#FF6B63` L-köşe taktik aksanları.
     - Üstte AVM kurallarına uygun format seçicisi (**YALNIZCA `1v1` ve `2v2`** — `grid-template-columns: repeat(2, 1fr); gap: 8px;`, varsayılan `2v2`, **`3v3` ve `4v4` KESİNLİKLE YOKTUR**). Aktif format kırmızı çerçeve (`#DA463E`) + koyu kırmızı dolgu (`rgba(218, 70, 62, 0.24)`).
     - Ortada parıltılı kırmızı ana CTA (`.btn-quick-match-hero`): Tam genişlik, `height: 64px` (`1280px`'de `58px`), `background: linear-gradient(180deg, #E54B43 0%, #B92B24 56%, #8F1D18 100%)`, `border: 1.5px solid #FF8A84`, `box-shadow: var(--carbon-neon-red-cta-glow)`, iki yanında içe bakan keskin çift chevron (`»` / `«` SVG), ana satır **`HIZLI MAÇ`** (`--font-display 800 20px #FFFFFF`, `letter-spacing: 0.06em`), alt satır **`HEMEN OYNA`** (`11px 700 #FFD4D1`, `letter-spacing: 0.14em`). Hover'da parıltı artar; `prefers-reduced-motion: reduce` altında sabit kalır.
     - Altında kısa durum/hata satırı (normalde sakin `Uygun açık odaya anında gir`, `NO_AVAILABLE_ROOM` hatasında yüksek kontrastlı kırmızı uyarı).
  3. **`BOTLARLA OYNA` (`.tactical-card.bot-match-tile`)**:
     - `background: rgba(15, 19, 27, 0.88); border: 1px solid rgba(103, 206, 255, 0.26); border-radius: 6px; padding: 13px 14px; display: flex; flex-direction: column; gap: 9px;`.
     - Başlık: `BOTLARLA OYNA` (`11px 700 uppercase`, `letter-spacing: 0.10em`, `#C1C8D4`).
     - Satır 1 — Format seçicisi: **`1v1`** · **`2v2`** (2 eşit buton, varsayılan `2v2`; `3v3`/`4v4` yok).
     - Satır 2 — Oyun Modu seçicisi (kompakt 2'li çubuk): **`STANDART`** (varsayılan) · **`YIKICI MOD`** (`shotgun_only` seçiliyse kırmızı çerçeve + 1 satır alt not: `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne`).
     - Satır 3 — Zorluk seçicisi: **`KOLAY`** · **`ORTA`** (varsayılan) · **`ZOR`** (`grid-template-columns: repeat(3, 1fr)`).
     - Alt CTA (`.btn-bot-match-steel`): Tam genişlik, `height: 42px`, `background: var(--carbon-steel-bg)`, `border: 1px solid var(--carbon-steel-border)`, `color: var(--carbon-steel-text)` (`13.2:1` AAA), `font-family: var(--font-display); font-weight: 800; letter-spacing: 0.06em;`, metin **`BOT MAÇI BAŞLAT`**.

- **3. Orta Sütun — 2 Taktik Kart (`.home-col-mid`, `display: flex; flex-direction: column; gap: 14px;`)**:
  1. **`ÖZEL LOBİLER / ODA KODU` (`.tactical-card.custom-lobby-tile`) — Kırmızı Taktik Çerçeveli**:
     - `border: 1.5px solid rgba(218, 70, 62, 0.72); background: rgba(15, 19, 27, 0.88); box-shadow: 0 0 20px rgba(218, 70, 62, 0.16); border-radius: 6px; padding: 14px;` + sol üst ve sağ alt kalın `#DA463E` L-köşe vurguları.
     - Başlık: `ÖZEL LOBİLER / ODA KODU` (`12px 800 uppercase`, `#F3F5F8`).
     - Etiket: `ODA KODU GİR:` (`10px 700 uppercase`, `#919BAA`).
     - Tek satır form: Koyu derin input (`#090B0F`, `border: 1px solid rgba(226,232,240,0.18)`, `font-family: var(--font-mono)`, `font-size: 14px`, `letter-spacing: 0.14em`, `placeholder="A7K9P2"`) + **`KATIL`** butonu (`height: 36px`, `padding: 0 15px`, `#1F2633`, `border: 1px solid rgba(226,232,240,0.24)`). Hemen altında kısa validasyon/hata satırı.
     - Altında tam genişlik **`+ LOBİ OLUŞTUR`** butonu (`height: 38px`, `#1B2230`, `border: 1px solid rgba(226,232,240,0.20)`, `CreateLobbyModal` açar).
     - Altında tam genişlik çelik-mavi **`POLİGON ANTRENMAN`** butonu (`height: 38px`, `<TargetIcon size={15} />` + `POLİGON ANTRENMAN`, `background: var(--carbon-steel-bg)`, `border: 1px solid var(--carbon-steel-border)`, `color: var(--carbon-steel-text)`, `/poligon`'a gider).
  2. **`AÇIK ODALAR` (`.tactical-card.open-rooms-tile`)**:
     - `background: rgba(15, 19, 27, 0.88); border: 1px solid var(--carbon-border-default); border-radius: 6px; padding: 14px; display: flex; flex-direction: column; gap: 10px;`.
     - Başlık satırı: `AÇIK ODALAR` (+ sayı rozeti) + sağda küçük yenile ikonu.
     - Filtre sekmeleri (3 kompakt buton): **`TÜMÜ`** (aktif kırmızı çerçeve `#DA463E` + `rgba(218,70,62,0.18)`), **`BEKLEYEN`**, **`ŞİFRESİZ`**.
     - Kaydırılabilir oda listesi (`.open-rooms-scroll`, `1440×900`: `max-height: 340px`, `1280×800`: `max-height: 270px`, `<= 1080px`: `max-height: none`, `overflow-y: auto`):
       - Her satır (`.open-room-item`): Oda adı, varsa şifre ikonu, format (`1v1`/`2v2`), varsa kompakt kırmızı **`.badge-destructive-mode`** (`Yıkıcı Mod`), botlu odada `.badge-bot-diff` + **`{humanCount}+{botCount} BOT / {maxPlayers}`** (`humanCount < maxPlayers` iken aktif kırmızı **`KATIL`**; tüm slotlar gerçek oyuncularla doluysa `İZLE` yerine pasif **`DOLU`** butonu — `.open-room-action-btn.is-full`, `disabled`, `aria-disabled="true"`).
     - Boş durumda (veya filtre boşken): Ortalanmış karanlık taktik boş kutu — **`AÇIK ODA BULUNAMADI`**, alt satır **`BAŞLAMAK İÇİN LOBİ OLUŞTUR`** ve **`+ LOBİ OLUŞTUR`** butonu *(Sıfır Poligon kuralı korunur: Açık Odalar boş durumunda Poligon butonu gösterilmez)*.

- **4. Sağ Bölge — Hero Asker + Canlı Holografik Silah Vitrini (`.home-col-hero` & `.home-holo-weapon-card`)**:
  - `.home-col-hero` şeffaf sahne katmanıdır (`pointer-events: none; min-height: 520px; display: flex; flex-direction: column; align-items: flex-end;`); arka plandaki büyük piksel askeri asla kapatmaz.
  - Sağ üstteki **`.home-holo-weapon-card`** (`<button type="button">`, `pointer-events: auto`):
    - **Ölçü & Konum**: `1440×900` → `width: 256px; margin-top: 24px;`; `1280×800` → `width: 232px; margin-top: 12px;` (askerin kask/omuz siluetiyle `0 px` çakışma). `<= 1080px` → `width: 100%; margin-top: 0;` yatay kompakt vitrin şeridi.
    - **Görsel Stil**: `background: var(--carbon-holo-bg); background-image: repeating-linear-gradient(180deg, var(--carbon-holo-scanline) 0 1px, transparent 1px 4px); border: 1.5px solid var(--carbon-neon-red-border); border-radius: 4px; box-shadow: var(--carbon-neon-red-glow), inset 0 0 18px rgba(218, 70, 62, 0.14); backdrop-filter: blur(6px); padding: 12px 14px;` + 4 köşede keskin kırmızı L-köşe aksanı. Hover'da `border-color: #FF7870; transform: translateY(-1px);`.
    - **İçerik**:
      1. Üst satır: Solda silah tipi etiketi (`POMPALI TÜFEK` / `TAM OTOMATİK TÜFEK` / `HAFİF MAKİNELİ` / `KESKİN NİŞANCI TÜFEĞİ`, `9.5px 700 #FF9A94`), sağda mini 4-bar kırmızı taktik telemetri sinyali SVG.
      2. Orta vitrin: Seçili varsayılan birincil silah (`preferredWeapon`) için `WeaponPixelSprite` (`width={192} height={72}` masaüstü `1440px`, `width={176} height={66}` `1280px` — tam `8:3` oran, `image-rendering: pixelated`, `shapeRendering="crispEdges"`, `filter: drop-shadow(0 0 8px rgba(218, 70, 62, 0.42))`).
      3. Silah Adı: **`Beretta DT11`** / **`Sarsılmaz MPT-76`** / **`Kwc M11 Uzi`** / **`Barrett M82`** (`14px 800 #F3F5F8`, **`text-transform: none` zorunlu** — `Kwc` marka yazımı asla `KWC`'ye dönüşmez!).
      4. **3 Kısa Normalize Stat Çubuğu** (`Hasar`, `Atış Hızı`, `Menzil` — görsel bar, `/sn` metni yazılmaz):

| Silah (`WeaponId`) | Görünen Ad (`text-transform: none`) | Hasar Barı | Atış Hızı Barı | Menzil Barı |
| :--- | :--- | :---: | :---: | :---: |
| `shotgun` | **Beretta DT11** | **`92%`** | **`35%`** | **`42%`** |
| `rifle` | **Sarsılmaz MPT-76** | **`76%`** | **`74%`** | **`92%`** |
| `smg` | **Kwc M11 Uzi** | **`64%`** | **`94%`** | **`58%`** |
| `sniper` | **Barrett M82** | **`100%`** | **`22%`** | **`100%`** |

      5. Alt ipucu: `Silahları Değiştir →` (`10.5px 700 #FF9A94`). Tıklandığında `setActiveTab('weapons')` ile canlı `SİLAHLAR` sekmesine geçer.

- **5. Canlı `SİLAHLAR`, Canlı `OPERATÖRLER`, Canlı `ODALAR` ve `MAĞAZA` `Yakında` Paneli (`v1.3.0`)**:
  - Tüm alt sekmeler masaüstünde sol+orta alanda (`.home-stage--subview`, `1920px`'de `clamp(720px, 44vw, 900px)`, `1440px`'de `700px`, `1280px`'de `620px`) açılır; böylece sağdaki büyük piksel asker ve holografik vitrin nefes almaya devam eder:
  - **`SİLAHLAR` Sekmesi (`.home-weapons-panel`)**:
    - Üstte mevcut `WeaponCardGrid` (`selectedWeaponId={preferredWeapon}`, `onSelect={onWeaponChange}`, `showHotkeys={false}`) — **4 birincil silah** (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, **`Barrett M82`**) temiz **`2×2` ızgara** (`repeat(2, minmax(0, 1fr))`, `<= 600px` telefonda `1fr`) düzeninde sunulur. Seçim `saveStoredWeapon(next)` (`localStorage: breakshooter_weapon`) ile kalıcı olur; sağ üstteki holografik vitrin kartı ve sonraki maç/deploy varsayılanı anında güncellenir.
    - Altta **Sabit Yan Ekipman Özeti (`.home-sidearm-grid`, 4 kompakt karbon kutu, `grid-template-columns: repeat(2, minmax(0, 1fr))`, mobilde `1fr`)**:
      - **`Tisaş M1911`** (`[2]` · `Kafa 16 · Üst 12 · Alt 10 · 7/21` · `WeaponPixelSprite('pistol', 64, 24)`)
      - **`Taktik Bıçak`** (`[3]` · `50 Hasar · Yakın Dövüş · +%12 Hız` · `WeaponPixelSprite('knife', 64, 24)`)
      - **`El Bombası`** (`[4]` · `30 Tam Hasar · Her doğuşta 1 adet` · `WeaponPixelSprite('grenade', 64, 24)`)
      - **`Can İğnesi`** (**`[Q]`** · `+30 HP · Her doğuşta 1 kez` · `PixelSyringeGlyph size={24}` + yeşil `#4ADE80` aksan)
  - **`OPERATÖRLER` Sekmesi (`.home-operators-panel`, `v1.3.0` — CANLI, 3D WebGL YOK)**:
    - Üst başlık satırı: `OPERATÖRLER` + alt bilgi `Tamamen kozmetik · Can, hız ve hitbox tüm operatörlerde eşittir · Seçim maçta tüm oyunculara görünür`.
    - **İçerik Kuralı (Kullanıcı Tercihi)**: Yalnızca **4 detaylı piksel-art portre kartı** (`OperatorCardGrid`, `role="radiogroup"`, `aria-label="Operatör seçimi"`) bulunur; **3D WebGL önizleme penceresi kesinlikle yoktur**.
    - **Izgara Düzeni**: Masaüstü & tablet (`> 600px`) **`2×2` ızgara** (`grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;`), telefon (`<= 600px`) **`1fr`** (tek sütun, `0 px` taşma).
    - **Her Operatör Kartı (`.operator-card`)**:
      - Karbon zemin (`#141820`), `1.5px solid var(--carbon-border-default)`, `border-radius: 6px`; seçili durumda (`.operator-card.selected`) `#DA463E` neon kırmızı çerçeve + üst bantta `✓ SEÇİLİ` rozeti + kırmızı portre arka parıltısı.
      - Üst bant (`.operator-card-band`): Solda kısa taktik rol etiketi (`MİĞFERLİ` / `MİĞFERSİZ` / `BANDANALI` / `SAKALLI & BERELİ`), sağda seçiliyse `✓ SEÇİLİ`.
      - Orta portre vitrini (`.operator-card-portrait`): `height: 112px` (`<= 600px` `92px`), karanlık endüstriyel karbon çerçeve içinde ortalanmış **`96×96 px` (`24×24` integer pixel grid, `shapeRendering="crispEdges"`) detaylı piksel-art üst-gövde portre SVG** (`PixelOperatorPortrait`).
      - Alt metin: Operatör adı (**`Kaplan`**, **`Tilki`**, **`Kurt`**, **`Şahin`** — `--font-display 800 16px #F3F5F8`), 1 satır ayırt edici görünüm özeti (aşağıdaki tablo) ve takım rengi önizleme şeridi (Kırmızı `#DA463E` / Mavi `#3B82F6` küçük çift nokta: `Takım rengine uyarlanır`).
      - **Kalıcılık & Anlık Senkron**: Tıklandığında `saveStoredOperator(next)` (`localStorage: 'breakshooter_operator'`, varsayılan `'kaplan'`) kaydedilir; `OYUNCU KİMLİĞİ` `44×44` avatarı, Bekleme Lobisi oyuncu kartı, 1. şahıs el/kol görünümü ve sunucuya gönderilen `operatorId` (3P 3D karakter) anında güncellenir.
  - **`ODALAR` Sekmesi (`.home-rooms-browser`)**:
    - Sol+orta alanda (`.home-stage--rooms`, arka plandaki asker görünür) genişletilmiş oda tarayıcısı: üstte `ODA KODU GİR:` + `KATIL` + `+ LOBİ OLUŞTUR` + yenile; altında `TÜMÜ` / `BEKLEYEN` / `ŞİFRESİZ` filtreleri; geniş oda tablosu/listesi (`1v1`/`2v2`, bitiş koşulu, `Yıkıcı Mod` rozeti, bot kapasitesi, `KATIL` / pasif `DOLU`); boş durumda `AÇIK ODA BULUNAMADI / BAŞLAMAK İÇİN LOBİ OLUŞTUR` + `+ LOBİ OLUŞTUR`.
  - **`MAĞAZA` `Yakında` Paneli (`.home-soon-panel`)**:
    - `v1.3.0`'da yalnızca `MAĞAZA` `Yakında` olarak kalır; kırmadan sol+orta alanda (`.home-stage--soon`) kırmızı taktik aksanlı koyu karbon bilgi kartı açar: üstte `YAKINDA` rozeti, başlık `KOZMETİK MAĞAZA`, kısa Türkçe açıklama ve `OYNA Sekmesine Dön` butonu.

```css
.home-stage {
  position: relative;
  z-index: 1;
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 28px 24px;
  display: grid;
  grid-template-columns: 324px 332px minmax(420px, 1fr);
  gap: 18px;
  align-items: start;
}

.home-col-left,
.home-col-mid {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.home-col-hero {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
  pointer-events: none;
}

.tactical-card {
  position: relative;
  background: rgba(15, 19, 27, 0.88);
  border: 1px solid var(--carbon-border-default);
  border-radius: var(--carbon-radius-md);
  box-shadow: var(--carbon-shadow-panel);
  backdrop-filter: blur(10px);
  padding: 14px;
  min-width: 0;
}

.tactical-card.quick-match-tile {
  border: 1.5px solid var(--carbon-neon-red-border);
  background: linear-gradient(180deg, rgba(36, 15, 19, 0.88) 0%, rgba(14, 17, 24, 0.92) 100%);
  box-shadow: var(--carbon-neon-red-glow), inset 0 0 22px rgba(218, 70, 62, 0.10);
}

.tactical-card.custom-lobby-tile {
  border: 1.5px solid rgba(218, 70, 62, 0.72);
  box-shadow: 0 0 20px rgba(218, 70, 62, 0.16);
}

.btn-quick-match-hero {
  width: 100%;
  height: 64px;
  padding: 0 14px;
  border-radius: var(--carbon-radius-sm);
  border: 1.5px solid #FF8A84;
  background: linear-gradient(180deg, #E54B43 0%, #B92B24 56%, #8F1D18 100%);
  box-shadow: var(--carbon-neon-red-cta-glow);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
}

.btn-bot-match-steel {
  width: 100%;
  height: 42px;
  border-radius: var(--carbon-radius-sm);
  border: 1px solid var(--carbon-steel-border);
  background: var(--carbon-steel-bg);
  color: var(--carbon-steel-text);
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.btn-bot-match-steel:hover:not(:disabled) {
  background: var(--carbon-steel-hover);
  border-color: #67CEFF;
}

.home-holo-weapon-card {
  pointer-events: auto;
  width: 256px;
  margin-top: 24px;
  padding: 12px 14px;
  border-radius: var(--carbon-radius-sm);
  border: 1.5px solid var(--carbon-neon-red-border);
  background: var(--carbon-holo-bg);
  background-image: repeating-linear-gradient(
    180deg,
    var(--carbon-holo-scanline) 0 1px,
    transparent 1px 4px
  );
  box-shadow: var(--carbon-neon-red-glow), inset 0 0 18px rgba(218, 70, 62, 0.14);
  backdrop-filter: blur(6px);
  text-align: left;
  cursor: pointer;
}

.home-holo-weapon-name {
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 800;
  color: var(--carbon-text-primary);
  text-transform: none; /* Kwc M11 Uzi marka yazımını korur */
}

@media (max-width: 1359px) {
  .home-stage {
    padding: 14px 20px 18px;
    grid-template-columns: 298px 306px minmax(420px, 1fr);
    gap: 14px;
  }

  .btn-quick-match-hero { height: 58px; }
  .home-holo-weapon-card { width: 232px; margin-top: 12px; }
}

@media (max-width: 1080px) {
  .home-stage {
    padding: 14px 16px 24px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .home-col-hero {
    grid-column: 1 / -1;
    align-items: stretch;
  }

  .home-holo-weapon-card {
    width: 100%;
    margin-top: 0;
  }
}

@media (max-width: 720px) {
  .home-stage {
    padding: 12px 12px 24px;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
}
```

#### D. Bekleme Lobisi Bot Yönetimi (4. Sütun Kontrolleri, `.player-row.is-bot`, `.btn-bot-add` — `v1.3.2`)

- **4. Sütun İçi Bot Bilgi Notu & Toplu Yönetim (`.lobby-col-controls`)**:
  - `v1.3.2`'de ayrı üst şerit (`.lobby-bot-toolbar`) ve alt çubuk (`.lobby-footer`) kaldırılarak tüm maç ayarları ile bot toplu yönetimi 4. sütun taktik komuta kartına (`.tactical-card.lobby-col-controls`) entegre edilir:
  - Bilgi notu (herkese açık): `ℹ Gerçek bir oyuncu katıldığında bir bot otomatik çıkarılıp yerini bırakır.` (`font-size: 11.5px; color: var(--carbon-text-secondary); background: rgba(9, 11, 15, 0.56); border-left: 3px solid var(--carbon-bot-accent); padding: 8px 10px; border-radius: 4px;`).
  - Host toplu aksiyonları (yan yana `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;`): **`BOŞLARI DOLDUR`** (`.btn-bot-match-steel` kompakt `height: 36px`, tüm boş takım slotları doluyken `disabled`) ve **`BOTLARI TEMİZLE`** (`.btn-tactical-join`, tehlike tonlu hover, `botCount === 0` iken `disabled`).
- **Takım Sütunu İçi `+ Bot Ekle` (2. & 3. Sütun `.team-col-foot`)**:
  - Kırmızı ve Mavi takım sütunlarının alt aksiyon alanında Host için takım katılım/değiştirme butonunun hemen altında **`+ BOT EKLE`** (`.btn-bot-add`: `height: 34px; border-radius: var(--carbon-radius-sm); background: var(--carbon-bot-bg); border: 1px solid var(--carbon-bot-border); color: var(--carbon-bot-text); font-family: var(--font-display); font-size: 12px; font-weight: 800; letter-spacing: 0.05em;`) yer alır; takım doluyken (`teamPlayers.length >= teamCapacity`) `disabled`. *(İzleyici sütunu tamamen kaldırılmıştır.)*
- **Bot Oyuncu Kartı (`.player-row.is-bot`)**:
  - `background: linear-gradient(90deg, var(--carbon-bot-row-tint) 0%, var(--carbon-elevated) 52%); border: 1px solid rgba(103, 206, 255, 0.22); border-left: 2px solid var(--carbon-bot-accent);`
  - Sol blok: `24×24` `PixelOperatorAvatar` + temiz Türkçe kısa ad (`Kaya`, `Mert`, `Bora`, `Ege`…) + `.bot-badge` (`BOT`), altında `{Silah Adı} · {Operatör Adı}` (`text-transform: none`). Host tacı yok, `ping` ms yok.
  - Sağ blok: Seçili silahın **`88×33 px`** `WeaponPixelSprite` vitrini (`.lobby-player-weapon-preview`).
  - Host aksiyonları (`.host-actions`): yalnızca karşı takıma taşıma (`Maviye Al` / `Kırmızıya Al`, karşı takım doluyken `disabled`) ve **tek tık kaldırma** (`✕`, `.mini-action-btn.danger`, onay çubuğu açmadan doğrudan `lobby:remove_bot` çağırır). `İzle` butonu tüm oyuncu ve bot kartlarından tamamen kaldırılmıştır.
- **4. Sütun Maç Ayarları (`.lobby-col-controls`)**:
  - `FORMAT` (`1v1` / `2v2`), `OYUN MODU` (`STANDART` / `YIKICI MOD`), `BİTİŞ` (`10 Öld` / `25 Öld` / `5 dk` / `10 dk`, `2×2` grid) ve `BOT ZORLUĞU` (`KOLAY` / `ORTA` / `ZOR`) Ana Sayfanın `.tactical-choice-grid` & `.tactical-choice-btn` bileşenleriyle sunulur (Host `lobby:update_settings` gönderir; Host olmayanlar salt okunur taktik rozet/kutu görür). Lobi üst çubuğunda (`.lobby-topbar`) oda adı ve format/bitiş rozetlerinin yanında `gameMode === 'shotgun_only'` iken `.badge-destructive-mode` (`Yıkıcı Mod`) yer alır.

### 2.11 `v1.1.0` `Yıkıcı Mod` (`shotgun_only`) Rozet & Silah/HUD Kısıtlama Standardı

- **Kompakt `Yıkıcı Mod` Rozeti (`.badge-destructive-mode`)**:
  - Koyu karbon + `#DA463E` temayla uyumlu, taşma yapmayan keskin rozet:
  ```css
  .badge-destructive-mode {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 20px;
    padding: 0 7px;
    border-radius: var(--carbon-radius-sm);
    background: var(--carbon-destructive-bg);
    border: 1px solid var(--carbon-destructive-border);
    color: var(--carbon-destructive-text);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
    line-height: 1;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .badge-destructive-mode.is-compact {
    height: 18px;
    padding: 0 6px;
    font-size: 10px;
  }
  ```
  - **Göründüğü Yüzeyler**: (1) `HomePage` Açık Odalar satırı (`.room-row-meta`), (2) `WaitingLobbyView` üst başlığı (`.lobby-header`) ve non-host alt bilgi çubuğu, (3) `ScoreboardOverlay` üst başlığı, (4) `MatchEndOverlay` alt meta satırı (`Maç Süresi: ... · 2v2 · [Yıkıcı Mod]`).
- **`Yıkıcı Mod` Silah Seçim Kısıtlaması (`WeaponCardGrid`, `WaitingLobbyView`, `DeployOverlay`, `DeathOverlay`)**:
  - Tüm oyuncular ve botlar zorunlu **`Beretta DT11`** (`shotgun`) ile başlar ve oynar.
  - `WeaponCardGrid` `gameMode === 'shotgun_only'` iken: `Beretta DT11` seçili ve aktiftir; `Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve **`Barrett M82`** kartlarının tamamı kilitli/devre dışı görünür (`.weapon-card.is-mode-locked`: `opacity: 0.36; filter: grayscale(0.75); pointer-events: none;`, `disabled` + `aria-disabled="true"`, üst sağda `.badge-destructive-mode.is-compact` `Kilitli` etiketi). Bölüm başlığı altında kısa kırmızı-karbon açıklama gösterilir: **`Yıkıcı Mod (Sadece Pompalı): Yalnızca Beretta DT11, Taktik Bıçak ve Can İğnesi (Q) aktiftir.`**
- **`Yıkıcı Mod` Maç İçi HUD & Tablet Dokunmatik Kısıtlaması (`MatchHud`, `TabletTouchControls`)**:
  - **Slot `2` (Tisaş M1911) ve Slot `4` (El Bombası) tamamen kapalı/gizlidir** (DOM'da gösterilmez; tuşlar ve scroll yalnızca Slot `1` ve Slot `3` arasında döner).
  - Yalnızca **Slot `1` (`Beretta DT11`)**, **Slot `3` (`Taktik Bıçak`)** ve sol alt **Can İğnesi (`Q`)** görünür ve aktiftir.
  - `TabletTouchControls` ekipman şeridinde de yalnızca `[Silah]` ve `[Bıçak]` + sağ alt `[İğne]` görünür (`[M1911]` ve `[💣]` gizlenir).
- **Gelecek Yol Haritası Notu (`v1.4.0` Büyük Harita)**: `4v4, 6v6, 8v8` takım formatları ile `50 / 75 / 100 Öldürme` ve `15 / 20 Dakika` bitiş koşulları gelecek `v1.4.0` büyük harita sürümüne ayrılmıştır; `v1.3.2` arayüzünde hiçbir yerde gösterilmez.

#### E. Maç İçi Sistem Bildirimi (Bot Yerine Katılım Toast'ı — İzleyici Çubuğu `v1.3.2`'de Kaldırılmıştır)

- **İzleyici Çubuğu (`.hud-spectator-pill`) Kaldırılmıştır (`v1.3.2`)**: İzleyici rolü sistemden tamamen çıkarıldığı için maç içi alt izleyici çubuğu gösterilmez; ölüm sonrası 5 sn yeniden doğuş bekleme kamerası (`DeathOverlay` + `0.75 sn` düşüş) korunur.
- **Maç İçi Sistem Bildirimi (Bot Yerine Katılım Toast'ı)**:
  - Gerçek oyuncu bir botun yerine katıldığında gelen sistem sohbet mesajı (ör. `"Kaya (BOT) yerine Ali maça katıldı."`):
    - Bekleme lobisinde `.lobby-chat-drawer` içindeki `.chat-msg-system` satırı olarak sohbet kuyusuna düşer (çekmece kapalıysa `SOHBET` butonunda okunmamış sayaç artar).
    - Canlı maçta mevcut `ToastContext` üzerinden koyu karbon `info` toast'ı (`background: rgba(14, 17, 24, 0.94); border: 1px solid var(--carbon-bot-border); border-left: 3px solid var(--carbon-bot-accent); color: var(--carbon-text-primary); pointer-events: none;`, `3.2 sn`) olarak görünür; nişangâh, mini harita ve Kill Feed alanını kapatmaz.

---

## 3. Üst Orta Skor Kapsülü (Korunur) & Karbon Skor Tabloları (`v0.9.0` Faz 2)

### 3.1 Üst Orta Canlı Skor Tabelası (`.hud-score-capsule` — Çekirdek HUD Olarak Korunur)

Eski yuvarlatılmış cam kapsül (`border-radius: 14px`, `backdrop-filter: blur(10px)`) ve yuvarlak takım noktaları **tamamen kaldırılır**. Yerine 3 bölmeli, keskin **`0px`** köşeli arcade pixel-art skor tahtası gelir:

```css
.hud-score-capsule {
  padding: 0;
  border-radius: 0;
  background: var(--pixel-panel-bg);
  border: 2px solid var(--pixel-border-dark);
  box-shadow:
    inset 2px 2px 0 var(--pixel-bevel-light),
    inset -2px -2px 0 var(--pixel-bevel-shadow),
    var(--pixel-shadow-hard);
  backdrop-filter: none;
  display: grid;
  grid-template-columns: minmax(86px, auto) minmax(112px, auto) minmax(86px, auto);
  align-items: stretch;
  gap: 0;
}

.hud-score-capsule.overtime {
  border-color: var(--mvp-gold);
  box-shadow:
    0 0 0 2px var(--pixel-border-dark),
    inset 2px 2px 0 rgba(253, 230, 138, 0.24),
    inset -2px -2px 0 var(--pixel-bevel-shadow),
    var(--pixel-shadow-hard),
    0 0 20px rgba(251, 191, 36, 0.34);
}
```

| Bölme | Seçici | Görsel Kural & Ölçüler |
| :--- | :--- | :--- |
| **Sol Kırmızı Kanat** | `.hud-team-score.red` | `padding: 7px 14px 7px 12px`, `border-left: 4px solid #DA463E`, arka plan `linear-gradient(90deg, rgba(218,70,62,0.26) 0%, rgba(43,37,37,0.96) 100%)`. Solda **`10×10px` kare piksel rozet** (`border-radius: 0`, `#DA463E`, `border: 2px solid #120E0E`, üst-sol `inset 2px 2px 0 rgba(255,196,192,0.55)`), yanında `--font-pixel 26px 700` `#FF9A94` skor (`text-shadow: var(--hud-shadow-pixel)`). |
| **Orta Saat / Hedef Yuvası** | `.hud-match-clock` | `padding: 6px 14px`, arka plan `#191414` (`--pixel-well-bg`), `border-left: 2px solid #120E0E`, `border-right: 2px solid #120E0E`, `box-shadow: inset 0 2px 0 rgba(0,0,0,0.55)`. Üst saat (`02:18`): `--font-pixel 17px 700` `#FAF7F5`, `--hud-shadow-pixel`. Alt satır (`Hedef: 25` / `SÜRE BAZLI`): `--font-sans 10px 700` uppercase `#BDB3B1`, `letter-spacing: 0.06em`. |
| **Orta Yuva — `SON VURUŞ`** | `.hud-score-capsule.overtime .hud-match-clock` | Arka plan `#241D14`. Üst metin `SON VURUŞ` (`--font-display 800 13.5px` `#FBBF24`, `letter-spacing: 0.05em`, `--hud-shadow-pixel` — Türkçe `Ş` için Display font zorunlu), alt metin `İLK ÖLDÜRME KAZANIR` (`--font-sans 700 9.5px` `#FDE68A`). |
| **Sağ Mavi Kanat** | `.hud-team-score.blue` | `padding: 7px 12px 7px 14px`, `border-right: 4px solid #3B82F6`, arka plan `linear-gradient(270deg, rgba(59,130,246,0.26) 0%, rgba(43,37,37,0.96) 100%)`. Solda `--font-pixel 26px 700` `#8CC4FF` skor (`--hud-shadow-pixel`), sağda **`10×10px` kare piksel rozet** (`#3B82F6`, `border: 2px solid #120E0E`, `inset 2px 2px 0 rgba(191,219,254,0.55)`). |
| **Telefon Ölçeği (`<= 600px`)** | `.hud-score-capsule` | `grid-template-columns: minmax(64px, auto) minmax(90px, auto) minmax(64px, auto)`, kanat padding `5px 9px`, skor `20px`, saat `14px`, kare rozet `8×8px` — 390px genişlikte ortalanır ve taşmaz. |

- **`.hud-overtime-banner`**: `border-radius: 0`, arka plan `#221B16`, `border: 2px solid #FBBF24`, `box-shadow: 0 0 0 2px #120E0E, 0 4px 0 rgba(14,10,10,0.90), 0 0 24px rgba(251,191,36,0.34)` (korunur).
- **Poligon Üst Barı (`.hud-poligon-capsule` & `[1]-[7]`, `v1.3.0`)**: Modern karbon stilinde 7 düğme yer alır: **`[1] Beretta DT11`**, **`[2] Sarsılmaz MPT-76`**, **`[3] Kwc M11 Uzi`**, **`[4] Barrett M82`**, **`[5] M1911`**, **`[6] Bıçak`**, **`[7] Bomba ×1`**; tooltip (`Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`) korunur.
- **Tablet Skor Tuşu (`.hud-tablet-score-btn`)**: Üst orta skor kapsülünün sağında keskin `border-radius: 0`, `border: 2px solid #120E0E`, `background: #2B2525` hizalamasıyla korunur.

### 3.2 Oyun İçi `Tab` / Tablet Skor Tablosu (`ScoreboardOverlay` — Karbon Cam, `v0.9.0` Faz 2)

| Öğe | CSS / Tasarım Kuralı (`v0.9.0`) |
| :--- | :--- |
| **Dış Kart (`.scoreboard-card`)** | `max-width: 820px`, `border-radius: var(--carbon-radius-lg)` (`8px`), `background: var(--carbon-surface-scoreboard)` (`rgba(15, 18, 25, 0.94)`), `border: 1px solid var(--carbon-border-default)`, `box-shadow: var(--carbon-shadow-modal)`, `backdrop-filter: blur(14px)`. |
| **Üst Şerit (`.scoreboard-head`)** | `background: rgba(9, 11, 15, 0.86)`, `border-bottom: 1px solid var(--carbon-border-subtle)`, `padding: 12px 16px`. Sol oda adı/format/koşul (`--font-display 700 13.5px` `#F3F5F8`); sağ süre/hedef etiketi `--carbon-text-muted`, rakamı `--font-pixel 14px` `#F3F5F8` (`SON VURUŞ` için `--font-display 800` `#FBBF24`). |
| **Takım Sütunu (`.scoreboard-team`)** | İki sütun arasında `1px solid var(--carbon-border-subtle)` ince karbon ayırıcı (`<= 960px` tek sütunda `border-top: 1px solid var(--carbon-border-default)`). Her takım başlığının üstünde `3px` keskin aksan (`#DA463E` / `#3B82F6`) ve başlık arkasında ince renk yıkanması (`rgba(218,70,62,0.12)` / `rgba(59,130,246,0.12)` → `transparent`). Başlık: `10×10px` kare rozet (`border-radius: 2px`, `#DA463E` / `#3B82F6`) + `KIRMIZI TAKIM` (`#FF9A94`) / `MAVİ TAKIM` (`#93C5FD`) + sağda **`--font-pixel 22px 700`** skor. |
| **Canlı / Ölü Simgesi** | Canlı: `8×8px` keskin kare (`border-radius: 2px`, `#4ADE80`, `border: 1px solid #090B0F`); Ölü: keskin `✕` (`#FF9088`, `--font-pixel 11px`). |
| **Satırlar & Sütunlar** | 5 sütun: `Oyuncu`, `K`, `D`, `Hasar`, `Ping`. `th` `--carbon-text-muted` + `1px solid var(--carbon-border-default)` alt çizgi; `td` `--carbon-text-primary` + `1px solid var(--carbon-border-subtle)`; çift satırlar `rgba(9, 11, 15, 0.34)`. `(Sen)` satırı: `rgba(218,70,62,0.16)` dolgu + `inset 3px 0 0 #DA463E`. **Bot satırları (`p.isBot`, `v1.0.0`)**: isim yanında `.bot-badge.is-compact` (`BOT`), `Ping` sütununda `0 ms` yerine `.scoreboard-ping-bot` (`BOT`). *(Alt `.scoreboard-spectators` izleyici satırı `v1.3.2`'de tamamen kaldırılmıştır.)* |

### 3.3 Maç Sonu Ekranı — Karbon Paneller, Parlak Altın MVP & Yan Yana Takım Tabloları (`MatchEndOverlay`, `v0.9.0` Faz 2)

Üstte Kazanan Takım Banner + Parlak Altın MVP Kartı, altta yan yana **Kırmızı Takım** (sol) ve **Mavi Takım** (sağ) 7 sütunlu karbon takım tabloları ve karbon aksiyon butonları yer alır:

| Öğe | CSS / Tasarım Kuralı (`v0.9.0`) |
| :--- | :--- |
| **Backdrop & Dış Modal (`.modal-card.match-end`)** | Backdrop `.modal-backdrop.carbon-modal-backdrop` (`var(--carbon-backdrop)` + `blur(8px)`). Modal: **`max-width: 960px`**, **`width: min(960px, calc(100vw - 24px))`**, `max-height: calc(100dvh - 32px)`, `border-radius: var(--carbon-radius-lg)` (`8px`), `background: var(--carbon-surface-solid)`, `border: 1px solid var(--carbon-border-default)`, `border-top: 3px solid var(--carbon-team-red)` (`.winner-blue`: `var(--carbon-team-blue)`), `box-shadow: var(--carbon-shadow-modal)`. |
| **Kazanan Bandı & Skor** | Kazanan başlığı (`--font-display 800 24px`, `20px` tel; `#FF9A94` / `#93C5FD`), varsa `SON VURUŞ İLE ZAFER` keskin `4px` altın rozet (`rgba(251,191,36,0.14)`, `border: 1px solid rgba(251,191,36,0.72)`, `#FDE68A`), skor çizgisi (`25 — 19`) **`--font-pixel 36px 700`** (`26px` tel). |
| **Parlak Altın MVP Kartı (`.match-end-mvp-card`)** | `border-radius: var(--carbon-radius-md)` (`6px`), `border: 1px solid rgba(251, 191, 36, 0.72)`, `border-left: 4px solid #FBBF24`, `background: linear-gradient(135deg, rgba(251,191,36,0.16) 0%, #161B24 56%, rgba(218,70,62,0.08) 100%)`, `box-shadow: 0 8px 28px rgba(251, 191, 36, 0.12), inset 0 1px 0 rgba(253, 230, 138, 0.18)`. `PixelCrownGlyph` (`14×12`, `crispEdges`) korunur; `.mvp-crown-badge` `border-radius: 4px`, `background: var(--carbon-bg-deep)`, `border: 1px solid rgba(251,191,36,0.65)`. |
| **MVP Metrik Kutuları (`.mvp-metric`)** | 4 keskin karbon kutu (`border-radius: 4px`, `background: var(--carbon-bg-deep)`, `border: 1px solid var(--carbon-border-default)`): `ÖLDÜRME` (`#FDE68A`), `ÖLME` (`#F3F5F8`), `K/D` (`#4ADE80`/`#C1C8D4`), `HASAR` (`#FF9A94`) — değerler `--font-pixel 16px 700`, etiketler `--carbon-text-muted`. |
| **Yan Yana Karbon Takım Panelleri (`.match-end-teams` & `.match-end-team-panel`)** | `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;` (`< 768px` `1fr`). Panel: `border-radius: var(--carbon-radius-md)` (`6px`), `background: var(--carbon-bg-deep)` (`#090B0F`), `border: 1px solid var(--carbon-border-default)`, `border-top: 3px solid #DA463E / #3B82F6`. Başlık (`.match-end-team-head`): `background: #141820` + ince takım renk yıkanması, `border-bottom: 1px solid var(--carbon-border-subtle)`, `10×10px` kare rozet + `KIRMIZI TAKIM` / `MAVİ TAKIM` + kazanan takımda `KAZANAN` altın etiket (`border-radius: 3px`) + sağda `--font-pixel 20px 700` skor. |
| **7 Sütunlu Takım Tablosu (`.match-end-team-table`)** | 7 sütun korunur: `#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`. `rank-cell` `--font-pixel 12px` (`01`, `02`…; `.is-first` `#FBBF24`); `.is-mvp` sol `3px #FBBF24`, `.is-self` sol `3px #DA463E`; **bot satırlarında (`row.isBot`, `v1.0.0`)** isim yanında `.bot-badge.is-compact` (`BOT`), `Ping` sütununda `0 ms` yerine `.scoreboard-ping-bot` (`BOT`), host tacı asla gösterilmez; MVP kartında `mvp.isBot` ise ad yanında `.bot-badge` görünür; uzun isim `.table-player-nick` `min-width: 0; overflow: hidden; text-overflow: ellipsis;` ile kesilerek `0 px` taşma korunur. Boş takımda `<td colSpan={7}>Oyuncu yok</td>`. |
| **AFK Host Bildirimi & Karbon Footer** | `.afk-host-notice`: `border-radius: 4px; background: rgba(103, 206, 255, 0.08); border: 1px solid rgba(103, 206, 255, 0.32); color: var(--status-info);`. `.match-end-foot`: `background: rgba(11, 13, 18, 0.78); border-top: 1px solid var(--carbon-border-subtle);` — `Odadan Çık` karbon `.btn-secondary` (`#222834`, `6px`), `Tekrar Oyna (Lobiye Dön)` karbon `.btn-primary` (`#DA463E`, `--carbon-shadow-cta`, `6px`). |
| **Responsive Taşmasız Garanti** | `1280×800` ve `1024×768` (`>= 768px`): `960px` modal içinde 2 panel yan yana kaydırmasız tam sığar (`0 px` taşma). `390×844` (`< 768px`): MVP dikey + `2×2` metrik, takımlar tek sütun (`1fr`) üst üste, `.match-end-table-wrap` `overflow-x: auto`, `0 px` yatay taşma. |

---

## 4. Global Silah & Ekipman Kartları (`v0.9.0`) ve Korunan Çekirdek Oyun İçi HUD Bileşenleri

### 4.1 Global Silah & Ekipman (`CombatSourceId` + `HealInjectorConfig`) Tablosu (`v1.3.0` — 4 Ana Silah + `Barrett M82`)

`WeaponId` ana silah seçimi (**`shotgun`**, **`rifle`**, **`smg`**, **`sniper`**), `FirearmId = WeaponId | 'pistol'`, `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'`, `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'` (toplam **7** muharebe kaynağı) ve tek seferlik iyileşme ekipmanı `HEAL_INJECTOR_CONFIG` (`id: 'heal_injector'`) tek kaynaktan (`shared/`) tüketilir:

| Kimlik | Slot / Tuş | Üst Siyah Bant (`typeLabel`) | Ana Ad (`name`) | Kill Feed (`shortName`) | Hasar (`Kafa / Üst / Alt`) / Etki | Oyun Atış Hızı* | Şarjör / Yedek | ADS Yakınlaştırma | Rol / Menzil & Özellik |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `shotgun` | `primary` (`1`) | **Pompalı Tüfek** | **Beretta DT11** | `Beretta DT11` | **`8×10`** (`80`, bölge farkı yok) | **`1.75/sn`** (`+%25`) | **`6 / 30`** | `1.10x` (`68.18°`) | Yakın-Orta · Falloff **`10–23 m`** (`min 0.35`), **`baseSpreadRad: 0.058`** |
| `rifle` | `primary` (`1`) | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | **`19 / 14 / 11`** (`damagePerPellet = 14`) | **`9.0/sn`** | **`25 / 125`** | `1.25x` (`60.00°`) | Orta-Uzak · Dengeli (`30–55 m`, `min 0.85`) · **`moveSpreadRad: 0.01521`** |
| `smg` | `primary` (`1`) | **Hafif Makineli Tüfek** | **Kwc M11 Uzi** | `Kwc M11 Uzi` | **`16 / 12 / 10`** (`damagePerPellet = 12`) | `11.4/sn` | **`32 / 160`** | `1.20x` (`62.50°`) | Yakın-Orta · Çok Seri (`16–34 m`, `min 0.75`) |
| `sniper` | `primary` (`1`) | **Keskin Nişancı Tüfeği** | **Barrett M82** | `Barrett M82` | **`100 / 80 / 70`** (`damagePerPellet = 80`) | **`0.75/sn`** (`~1.33 sn`, Yarı Oto) | **`5 / 25`** | **`3.20x`** (`23.44°`, Tam Ekran Dürbün) | Uzak Mesafe · Tek Kafa Vuruşu · `reload: 2.6 sn` · `moveSpeed: 0.90×` · **`adsSpreadRad: 0.0006`** · hip-fire `base 0.045 / move 0.075 / air 3.0×` · falloff `55–80 m` (`min 0.95`, `max 85 m`) |
| `pistol` | `pistol` (`2`) | **Tabanca** | **Tisaş M1911** | `M1911` | **`16 / 12 / 10`** (`damagePerPellet = 12`) | `4.5/sn` (Yarı Oto) | **`7 / 21`** | `1.15x` (`65.22°`) | Yan Silah · +%8 Hız (`18–42 m`, `min 0.72`, 3 tam yedek şarjör) |
| `knife` | `knife` (`3`) | **Yakın Dövüş** | **Taktik Bıçak** | `Bıçak` | `50` | `1.6/sn` | `∞` | — | `2.3 m` · +%12 Hız |
| `grenade` | `grenade` (`4`) | **Patlayıcı** | **El Bombası** | `El Bombası` | `30` (`1.5m`) → `8` (`5m`) | — | `1` (her doğuşta) | — | `2.0 sn` fünye · **`24.5 m/s`** (`~17.0 m` ilk düşüş) · yaşam içinde yenilenmez |
| `heal_injector` | Yardımcı (`Q`) | **Tıbbi Ekipman** | **Can İğnesi** | `İğne` | **`+30 HP`** (max `100 HP`) | `600 ms` kullanım | **`1`** (her doğuşta) | — | Her doğuşta 1 kez · `100 HP` iken harcanmaz · Poligon `2.0 sn` sıfırlama |

\* Oyun atış hızı, ateş aralığı ve denge içindir; `WeaponCardGrid` kartlarında ve Başlangıç Silahın alanında HİÇ gösterilmez.

- **Beretta DT11 Etkili Menzil Eğrisi (korunur)**: `0–10 m`: tam `10` hasar/saçma · `14 m`: `8` hasar/saçma · `18 m`: `6` hasar/saçma · `23 m+`: `4` hasar/saçma (`minDamageRatio: 0.35`); `baseSpreadRad: 0.058`.
- **El Bombası Kaynak ve Artırılmış Fırlatma Menzili (`v0.7.4`)**: `maxCarry: 1`, `refillOnRespawn: true`, `poligonRegenSeconds: 0`; **`throwSpeed: 24.5 m/s`** (önceki `21.0 m/s`), **`throwUpwardBoost: 4.1 m/s`** (önceki `3.6 m/s`), `gravity: 18.0 m/s²`, `fuseSeconds: 2.0 sn`, `bounceRestitution: 0.42`, `groundFriction: 0.72`. Düz atışta (`pitch = 0`, `eyeHeight = 1.62 m`) ilk yere temas mesafesi `~13.75 m`'den **`~17.0 m`**'ye (`+%24`) çıkar; düz ve `+15°` atışta `6.0 m` AVM tavanına çarpmaz (`y_max ≈ 2.09 m` düz, `4.77 m` `+15°`). Çok oyunculuda başlangıçta ve her yeniden doğuşta `1` bomba verilir; aynı yaşam içinde zamanlı yenilenme ve sayaç çubuğu yoktur. Poligon'da patlama bitince tek bomba yeniden hazır olur.
- **`WeaponCardGrid` (`v0.9.0` Hover Cilalamalı) — Modern FPS Cephanelik / Loadout Tasarımı & İstatistik Kuralı**:
  - **Estetik & Yapı**: Koyu karbon gövde (`#141820`), keskin `6px` (`--carbon-radius-md`) köşe, üstte net siyah-karbon tip bandı (`#0B0E14`), gövde içinde özel koyu **piksel silah önizleme vitrini** (`.weapon-card-preview`, `height: 54px`, ortalanmış **`104×39 px` (`8:3`)** `WeaponPixelSprite` — `64×24` kaynak oranıyla birebir uyumlu, `image-rendering: pixelated`), seçili durumda keskin **`#DA463E`** çerçeve + sol `3px` kırmızı üst bant aksanı + ince kırmızı vitrin arka parıltısı + yüksek kontrastlı **`✓ SEÇİLİ`** rozeti (`#FFD4D1` / `#2F181C`, `12.29:1` AAA).
  - **Doğrudan Kullanılabilir CSS (`global.css` — `.weapon-card` Faz 1)**:
    ```css
    .weapon-card {
      position: relative;
      text-align: left;
      padding: 0;
      border-radius: var(--carbon-radius-md);
      background: var(--carbon-weapon-body);
      border: 1.5px solid var(--carbon-border-default);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition:
        border-color var(--duration-fast),
        background-color var(--duration-fast),
        transform var(--duration-fast),
        box-shadow var(--duration-fast);
    }

    .weapon-card:hover:not(:disabled) {
      border-color: var(--carbon-border-strong);
      transform: translateY(-1px);
    }

    .weapon-card:hover:not(:disabled) .weapon-card-body {
      background: var(--carbon-weapon-hover);
    }

    .weapon-card.selected {
      border-color: var(--carbon-accent);
      box-shadow:
        0 0 0 1px rgba(218, 70, 62, 0.45),
        0 8px 22px rgba(218, 70, 62, 0.18);
    }

    /* v0.9.0 Hover Cilalaması: seçili kart hover'da #DA463E kenarlığını ve kırmızı gövde parıltısını korur */
    .weapon-card.selected:hover:not(:disabled) {
      border-color: var(--carbon-accent);
      box-shadow:
        0 0 0 1px rgba(218, 70, 62, 0.58),
        0 10px 26px rgba(218, 70, 62, 0.24);
    }

    .weapon-card.selected:hover:not(:disabled) .weapon-card-body {
      background-color: var(--carbon-weapon-body);
      background-image: linear-gradient(
        180deg,
        rgba(218, 70, 62, 0.18) 0%,
        var(--carbon-weapon-body) 58%
      );
    }

    .weapon-card-band {
      width: 100%;
      padding: 7px 11px;
      background: var(--carbon-weapon-band);
      border-bottom: 1px solid rgba(226, 232, 240, 0.10);
      border-left: 3px solid transparent;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .weapon-card.selected .weapon-card-band {
      border-left-color: var(--carbon-accent);
      background: linear-gradient(90deg, rgba(218, 70, 62, 0.22) 0%, var(--carbon-weapon-band) 68%);
    }

    .weapon-card-selected-pill {
      padding: 1px 6px;
      border-radius: var(--carbon-radius-xs);
      background: rgba(218, 70, 62, 0.24);
      border: 1px solid rgba(255, 154, 148, 0.55);
      color: #FFD4D1;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
    }

    .weapon-card-body {
      padding: 10px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
      background: var(--carbon-weapon-body);
    }

    .weapon-card.selected .weapon-card-body {
      background: linear-gradient(180deg, rgba(218, 70, 62, 0.14) 0%, var(--carbon-weapon-body) 58%);
    }

    .weapon-card-preview {
      width: 100%;
      height: 54px;
      padding: 6px 10px;
      border-radius: var(--carbon-radius-sm);
      background: radial-gradient(ellipse 75% 70% at 50% 50%, rgba(226, 232, 240, 0.08) 0%, rgba(9, 11, 15, 0.88) 100%);
      border: 1px solid var(--carbon-border-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 2px;
      filter: drop-shadow(0 2px 0 rgba(0, 0, 0, 0.85));
    }

    .weapon-card.selected .weapon-card-preview {
      background: radial-gradient(ellipse 75% 75% at 50% 50%, rgba(218, 70, 62, 0.24) 0%, rgba(9, 11, 15, 0.90) 100%);
      border-color: rgba(218, 70, 62, 0.36);
    }

    .weapon-card-name { color: var(--carbon-text-primary); }
    .weapon-card-role { color: var(--carbon-text-secondary); }
    .weapon-card-stats { color: var(--carbon-text-muted); }
    ```
  - **4 Silahlı Responsive Izgara Kuralı (`v1.3.0`, `.weapon-card-grid`)**:
    - Varsayılan (`HomePage` `SİLAHLAR` sekmesi, `DeployOverlay`, `DeathOverlay`, `EscSettingsModal` Poligon compact): **`grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;`** (4 kart dengeli **`2×2`** düzeninde, sıkışmadan ve taşmadan oturur).
    - Geniş Bekleme Lobisi (`.waiting-lobby .weapon-card-grid` veya `.weapon-card-grid.is-wide`): **`>= 1280px` → `repeat(4, minmax(0, 1fr))`**, **`601–1279px` → `repeat(2, minmax(0, 1fr))`**.
    - Telefon (`<= 600px`): **`grid-template-columns: minmax(0, 1fr)`** (`0 px` yatay taşma).
  - **Normal Kartlar (Ana Sayfa `SİLAHLAR`, Bekleme Lobisi, `DeployOverlay`, `DeathOverlay`)** — taşmasız 2 kompakt satır (`tabular-nums`), `WeaponPixelSprite width={104} height={39}`; kartlarda ateş hızı `/sn` HİÇ gösterilmez; silah adlarında **`text-transform: none`** zorunludur:
    - `[1]` `Beretta DT11`: `Yakın Mesafe · Yıkıcı` · `Hasar: 8×10 (Saçma)` / **`Şarjör: 6 / 30`**
    - `[2]` `Sarsılmaz MPT-76`: `Orta-Uzak · Dengeli` · **`Kafa 19 · Üst 14 · Alt 11`** / **`Şarjör: 25 / 125`**
    - `[3]` `Kwc M11 Uzi`: **`Yakın-Orta · Çok Seri`** (oynanıştaki `+%10` hareket hızı korunur, kartta yazılmaz) · **`Kafa 16 · Üst 12 · Alt 10`** / **`Şarjör: 32 / 160`**
    - `[4]` **`Barrett M82`**: **`Uzak Mesafe · Keskin Dürbün`** · **`Kafa 100 · Üst 80 · Alt 70`** / **`Şarjör: 5 / 25`**
  - **Kompakt Kartlar (`EscSettingsModal` Poligon seçici, `compact={true}`, `2×2` ızgara)**: `.weapon-card-preview` gizlenir, üst bant + ad + tek satır istatistik gösterilir:
    - **`8×10 · 6/30`** · **`19/14/11 · 25/125`** · **`16/12/10 · 32/160`** · **`100/80/70 · 5/25`**
  - **Oyun İçi Karbon Bütünlük Garantisi (`v1.3.0`)**:
    - `WaitingLobbyView` (`rgba(17,20,27,0.88)`): `#141820` 4 kart `1.5px rgba(226,232,240,0.14)` çerçeveyle belirgin ayrışır (`>= 1280px` 4 sütun, `601–1279px` `2×2`); `showHotkeys={false}`.
    - `DeployOverlay` & `DeathOverlay` (`.combat-overlay-card`, `--carbon-surface-solid` karbon kabuk, `max-width: 780px`, `showHotkeys={true}`): 4 kart `2×2` ızgarada (`[1][2][3][4]` kısayolu + `✓ SEÇİLİ` rozeti + `104×39` sprite; `<= 600px` telefonda tek sütun `1fr` + kompakt `40px` vitrin) taşmadan oturur (`#F3F5F8` `16.28:1`, `#919BAA` `6.33:1`).
    - `EscSettingsModal` (Poligon `compact={true}`, `showHotkeys={true}`, `variant="carbon"`): 4 kompakt kart `2×2` ızgarada yüksek kontrastla ve bütünlükle oturur.
  - **Sabit Yan Silah (`Tisaş M1911`)**: `WeaponCardGrid` yalnızca 4 ana silahı (`WEAPON_LIST`) sunar; **Tisaş M1911 (`Kafa 16 · Üst 12 · Alt 10 · 7/21`)** tüm oyuncuların Slot #2 sabit yan silahıdır (her doğuşta **`7/21`** yenilenir; `4.5/sn` mekanik hız korunur, kartta yazılmaz).
  - **Başlangıç Silahın Bilgi Metni (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
  - **Alt Bilgi Mikro Metinleri (`v1.1.0`)**:
    - `HowToPlayModal`: Eğilme **`C aç/kapa · Ctrl basılı tut`**; Ateş/At **`Her doğuşta 1 el bombası`**; Can İğnesi **`Can İğnesi · +30 HP · Her doğuşta 1 kez · [Q]`** (`Q` hızlı geçiş kaldırılır, `E` tuşu boş kalır).
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([Q] +30 HP) verilir · Canlıyken ana silah değiştirilmez.` *(Yıkıcı Mod'da: `Yıkıcı Mod · Yalnızca Beretta DT11, Taktik Bıçak ve 1 can iğnesi ([Q] +30 HP) aktiftir.`)*
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([Q] +30 HP) yenilenir.` *(Yıkıcı Mod'da: `Yeniden doğuşta 3 saniye hasar koruması, Beretta DT11 cephanesi ve 1 can iğnesi ([Q] +30 HP) yenilenir.`)*

### 4.2 Kutusuz Pixel-Art Çekirdek HUD Öğeleri (`v0.9.0` — Okunurluk & Ölçüler Korunur)

#### A. Sol Üst — `MinimapRadar` Altında `3.0 sn` Karbon Doğuş Koruması Çubuğu (`.hud-top-left` > `.hud-spawn-shield`)
- `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0` (`3000 ms`).
- `.hud-top-left` dikey akışında kare mini haritanın (`MinimapRadar`) hemen altında koyu karbon stilinde (§2.8 C & §2.9 B) yer alır. İlerleme çubuğu `spawnProtectionRemainingMs / 3000` oranında akar (`3.0s → 0.0s`); ilk ateş (`primary`/`pistol`), bıçak veya bomba eylemi doğuş korumasını anında sonlandırır.

#### B. Sol Alt Dikey Can & Arkaplansız Küçük Yeşil `+` + 45° Çapraz Şırınga HUD'u (`.hud-vitals-cluster` & `.hud-heal-slot`, `v1.1.0` `Q` Tuşu) & `Shift`/`C` Hareket Kuralları

Sol alt can kümesi (`MatchHud.tsx` & `global.css`) **dikey düzende** çalışır; **`♥ 100 HP`'nin hemen üstünde** arkaplansız, çerçevesiz, kutusuz küçük yeşil pixel-art `+` ikonu (`PixelPlusGlyph`), 45° çapraz şırınga (`PixelSyringeGlyph`) ve **`v1.1.0` ile sade `Q` harfi** (eski `E` yerine; `E` tuşu boş kalır) yer alır:

- **Yerleşim & DOM Sırası (`.hud-vitals-cluster`)**:
  - `position: absolute; left: 26px; bottom: 24px; z-index: 3; display: inline-flex; flex-direction: column; align-items: flex-start; gap: 6px; pointer-events: none;`
  - **Üst öğe (`.hud-heal-slot`)**: `display: inline-flex; align-items: flex-end; gap: 6px;` — tamamen arkaplansız, çerçevesiz, kutusuz (`background: transparent; border: 0; box-shadow: none; padding: 0`). İçinde solda **`.hud-heal-syringe-wrap`** dikey sarmalayıcısı (`display: inline-flex; flex-direction: column; align-items: center; gap: 2px;`):
    1. Üstte: küçük yeşil pixel-art **`+`** ikonu (`PixelPlusGlyph`, `className="hud-heal-plus"`, masaüstü **`16×16 px`**, tablet **`14×14 px`**, telefon **`12×12 px`**).
    2. Arada **`2 px`** pozitif dikey boşluk (`gap: 2px`) — şırınga ile **`0 px` çakışma** matematiksel olarak garanti edilir.
    3. Altta: 45° çapraz pixel-art şırınga (`PixelSyringeGlyph`, `className="hud-heal-icon"`, masaüstü **`56×56 px`**, tablet **`48×48 px`**, telefon **`40×40 px`**).
    - `.hud-heal-syringe-wrap`'ın hemen sağında sade **`Q`** harfi (`.hud-heal-key`, masaüstü **`36 px`**, tablet **`30 px`**, telefon **`26 px`**; `margin-bottom: 10px / 9px / 7px` ile çapraz şırınganın tam dikey orta eksenine hizalanır). Köşeli parantez (`[Q]`), kutu çerçevesi, `×1` veya `+30` metin kalabalığı **yoktur**.
    - Yalnızca `isHealing === true` iken slot altında minimal `3 px` yeşil ilerleme çizgisi (`.hud-heal-progress-bar`) görünür.
  - **Alt öğe (`.hud-pixel-hp`)**: Mevcut kutusuz pixel-art `PixelHeartGlyph` + `44px` (`36px` tablet, `30px` telefon) `--font-pixel` can + `HP`.
  - **Yükselen Onay Bildirimi (`.hud-heal-toast`)**: `.hud-vitals-cluster` içinde `position: absolute; left: 0; bottom: calc(100% + 8px);` — normal akıştaki `.hud-heal-syringe-wrap` yüksekliği `+` ikonunu da kapsadığı için toast doğrudan **yeşil `+` ikonunun `8 px` üstünden** yükselir (`0 → -22px`, `700 ms ease-out`; `reduced-motion`: hareket `0`, `400 ms` fade); ne `+`, ne şırınga ne de `♥ 100 HP` ile çakışır.

- **Doğrudan Kullanılabilir CSS (`global.css` — `.hud-vitals-cluster`, `.hud-heal-slot`, `.hud-heal-syringe-wrap` & `.hud-heal-plus`)**:

```css
.hud-vitals-cluster {
  position: absolute;
  left: 26px;
  bottom: 24px;
  z-index: 3;
  pointer-events: none;
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.hud-heal-toast {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  font-family: var(--font-pixel);
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  color: var(--hud-heal-bright);
  text-shadow:
    0 0 8px rgba(74, 222, 128, 0.55),
    var(--hud-shadow-pixel);
  animation: bs-heal-toast-rise 700ms ease-out forwards;
}

.hud-heal-slot {
  position: relative;
  display: inline-flex;
  align-items: flex-end;
  gap: 6px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 0;
  box-shadow: none;
  overflow: visible;
}

.hud-heal-syringe-wrap {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  padding: 0;
  background: transparent;
  border: none;
}

.hud-heal-plus {
  display: block;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  image-rendering: pixelated;
  filter: drop-shadow(1px 1px 0 rgba(14, 10, 10, 0.95));
}

.hud-heal-icon {
  display: block;
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  filter: drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94));
}

.hud-heal-key {
  padding: 0;
  margin-bottom: 10px;
  background: transparent;
  border: none;
  border-radius: 0;
  font-family: var(--font-pixel);
  font-size: 36px;
  font-weight: 700;
  line-height: 1;
  color: var(--text-primary);
  text-shadow: var(--hud-shadow-pixel);
}

/* (a) Hazır + Hasarlı */
.hud-heal-slot.is-ready-needed {
  opacity: 1;
}
.hud-heal-slot.is-ready-needed .hud-heal-plus {
  filter:
    drop-shadow(1px 1px 0 rgba(14, 10, 10, 0.95))
    drop-shadow(0 0 4px rgba(74, 222, 128, 0.48));
}
.hud-heal-slot.is-ready-needed .hud-heal-icon {
  filter:
    drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94))
    drop-shadow(0 0 5px rgba(74, 222, 128, 0.48));
}
.hud-heal-slot.is-ready-needed .hud-heal-key {
  color: #FAF7F5;
  text-shadow:
    0 0 6px rgba(74, 222, 128, 0.45),
    var(--hud-shadow-pixel);
}
.hud-heal-slot.is-ready-needed.is-urgent .hud-heal-plus,
.hud-heal-slot.is-ready-needed.is-urgent .hud-heal-icon {
  animation: bs-heal-urgent-glow 1.4s ease-in-out infinite;
}

@keyframes bs-heal-urgent-glow {
  0%, 100% {
    filter:
      drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94))
      drop-shadow(0 0 4px rgba(74, 222, 128, 0.42));
  }
  50% {
    filter:
      drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94))
      drop-shadow(0 0 11px rgba(74, 222, 128, 0.88));
  }
}

/* (b) Hazır + 100 HP */
.hud-heal-slot.is-ready-full {
  opacity: 0.78;
}
.hud-heal-slot.is-ready-full .hud-heal-key {
  color: var(--text-secondary);
}

/* (c) Uygulanıyor (600 ms) */
.hud-heal-slot.is-healing {
  opacity: 1;
}
.hud-heal-slot.is-healing .hud-heal-plus {
  filter:
    drop-shadow(1px 1px 0 rgba(14, 10, 10, 0.95))
    drop-shadow(0 0 8px rgba(74, 222, 128, 0.86));
}
.hud-heal-slot.is-healing .hud-heal-icon {
  filter:
    drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94))
    drop-shadow(0 0 10px rgba(74, 222, 128, 0.86));
}
.hud-heal-slot.is-healing .hud-heal-key {
  color: var(--hud-heal-bright);
  text-shadow:
    0 0 8px rgba(74, 222, 128, 0.72),
    var(--hud-shadow-pixel);
}

/* (d) Tükendi */
.hud-heal-slot.is-depleted {
  opacity: 0.35;
}
.hud-heal-slot.is-depleted .hud-heal-plus,
.hud-heal-slot.is-depleted .hud-heal-icon {
  filter:
    grayscale(0.85)
    drop-shadow(1px 1px 0 rgba(14, 10, 10, 0.85));
}
.hud-heal-slot.is-depleted .hud-heal-key {
  color: var(--text-muted);
}

/* Yalnızca isHealing === true iken görünen arkaplansız minimal 3px ilerleme çizgisi */
.hud-heal-progress-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  height: 3px;
  background: rgba(14, 10, 10, 0.72);
  box-shadow: 0 1px 0 rgba(14, 10, 10, 0.85);
}

.hud-heal-progress-fill {
  display: block;
  height: 100%;
  background: var(--hud-heal-emerald);
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.75);
}

/* Tablet (1024×768): 20 px temiz joystick dikey açıklığı (0 px kesişme) */
.hud-layer.is-tablet .hud-vitals-cluster {
  left: 24px;
  bottom: 20px;
  gap: 5px;
}
.hud-layer.is-tablet .hud-pixel-hp-num { font-size: 36px; }
.hud-layer.is-tablet .hud-heal-plus { width: 14px; height: 14px; }
.hud-layer.is-tablet .hud-heal-icon { width: 48px; height: 48px; }
.hud-layer.is-tablet .hud-heal-key { font-size: 30px; margin-bottom: 9px; }
.hud-layer.is-tablet .hud-heal-slot { gap: 5px; }
.touch-joystick { left: 28px; bottom: 144px; width: 132px; height: 132px; }

/* Telefon (<= 600px, 390×844) */
@media (max-width: 600px) {
  .hud-heal-plus { width: 12px; height: 12px; }
  .hud-heal-icon { width: 40px; height: 40px; }
  .hud-heal-key { font-size: 26px; margin-bottom: 7px; }
  .hud-heal-slot { gap: 4px; }
}

@media (prefers-reduced-motion: reduce) {
  .hud-heal-slot.is-ready-needed.is-urgent .hud-heal-plus,
  .hud-heal-slot.is-ready-needed.is-urgent .hud-heal-icon {
    animation: none;
    filter:
      drop-shadow(2px 2px 0 rgba(14, 10, 10, 0.94))
      drop-shadow(0 0 6px rgba(74, 222, 128, 0.55));
  }
}
```

- **Küçük Yeşil Pixel-Art `+` İkonu SVG Tarifi (`PixelPlusGlyph`, `8×8` viewBox, `shapeRendering="crispEdges"`, `v0.7.4` #2)**:
  - Tam simetrik `8×8` integer piksel ızgarasında `2×6` kol kalınlığı + `1 px` `#120E0E` koyu dış kontur ile çizilir; masaüstünde `16×16 px` (birebir `2×` tam sayı ölçek), tablette `14×14 px`, telefonda `12×12 px` (`1.5×`) olarak arkaplansız/kutusuz render edilir. `.hud-heal-syringe-wrap` içinde şırınganın tam yatay ortasına ve `2 px` üstüne yerleşir (`0 px` çakışma):

| Katman | Renk (`hazır` / `healing` / `depleted`) | `8×8` Integer Piksel `<path d="...">` Tarifi (`shapeRendering="crispEdges"`) |
| :--- | :---: | :--- |
| **Dış kontur (`outline`)** | `#120E0E` | `M3 0h2v1h-2zM2 1h1v2h-1zM5 1h1v2h-1zM1 2h1v1h-1zM6 2h1v1h-1zM0 3h1v2h-1zM7 3h1v2h-1zM1 5h1v1h-1zM6 5h1v1h-1zM2 5h1v2h-1zM5 5h1v2h-1zM3 7h2v1h-2z` |
| **Üst-sol parlama (`plusHi`)** | `#86EFAC` / `#DCFCE7` / `#5E6878` | `M3 1h1v2h-1zM1 3h2v1h-2zM5 3h1v1h-1z` |
| **Zümrüt ana dolgu (`plusMain`)** | `#4ADE80` / `#86EFAC` / `#4A5260` | `M4 1h1v1h-1zM3 3h2v2h-2zM6 3h1v1h-1zM1 4h1v1h-1zM3 5h1v2h-1z` |
| **Alt-sağ gölge (`plusShade`)** | `#22C55E` / `#4ADE80` / `#39404B` | `M4 2h1v1h-1zM2 4h1v1h-1zM5 4h2v1h-2zM4 5h1v2h-1z` |

- **45° Çapraz Pixel-Art Şırınga SVG Tarifi (`PixelSyringeGlyph`, `24×24`, `shapeRendering="crispEdges"`, CSS `rotate()` KULLANILMAZ)**:
  - İkon doğrudan `24×24` piksel ızgarasında `x + y = 23` eksenine %100 simetrik 45° diyagonal olarak çizilir (iğne ucu sağ üst `(22, 1)`, kırmızı piston başlığı sol alt `(2..5, 18..21)`). CSS `transform: rotate(45deg)` bulanıklığı sıfırlanır; tüm dış hat 1 px koyu `#120E0E` piksel konturla sarıldığı için arkaplansız hâlde hem parlak AVM zemininde hem koyu köşelerde keskin okunur.
  - Aynı `PixelSyringeGlyph` bileşeni hem sol alt HUD'da (`56×56` masaüstü, `48×48` tablet, `40×40` telefon) hem de tablet sağ alt `.touch-btn-heal` butonunda (`18×18`) kullanılır.

| Katman | Renk (`hazır` / `healing` / `depleted`) | `24×24` Integer Piksel `<path d="...">` Tarifi (`shapeRendering="crispEdges"`) |
| :--- | :---: | :--- |
| **Dış kontur & çentikler** | `#120E0E` | `M21 1h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM19 3h1v1h-1zM21 3h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM15 5h3v1h-3zM19 5h1v1h-1zM14 6h1v1h-1zM18 6h1v1h-1zM13 7h1v1h-1zM18 7h1v1h-1zM12 8h1v1h-1zM18 8h1v1h-1zM11 9h2v1h-2zM17 9h1v1h-1zM10 10h1v1h-1zM16 10h1v1h-1zM9 11h2v1h-2zM15 11h1v1h-1zM6 12h3v1h-3zM14 12h1v1h-1zM5 13h1v1h-1zM13 13h1v1h-1zM6 14h1v1h-1zM12 14h1v1h-1zM6 15h1v1h-1zM11 15h1v1h-1zM5 16h1v1h-1zM11 16h1v1h-1zM3 17h2v1h-2zM8 17h2v1h-2zM11 17h1v1h-1zM2 18h1v1h-1zM7 18h1v1h-1zM10 18h1v1h-1zM1 19h1v1h-1zM6 19h1v1h-1zM2 20h1v1h-1zM6 20h1v1h-1zM3 21h1v1h-1zM5 21h1v1h-1zM4 22h1v1h-1z` |
| **İğne ucu parıltısı** | `#FFFFFF` | `M22 1h1v1h-1z` |
| **Gümüş iğne gövdesi** | `#E2E8F0` | `M21 2h1v1h-1zM20 3h1v1h-1zM19 4h1v1h-1zM18 5h1v1h-1z` |
| **Parlak çelik yaka / kanat / piston** | `#CBD5E1` | `M16 6h2v1h-2zM7 13h1v1h-1zM8 14h1v1h-1zM7 15h1v1h-1zM6 16h2v1h-2zM5 17h2v1h-2zM5 18h1v1h-1z` |
| **Orta çelik yaka / kanat** | `#64748B` | `M15 6h1v1h-1zM16 7h2v1h-2zM6 13h1v1h-1zM7 14h1v1h-1zM8 15h1v1h-1zM10 16h1v1h-1z` |
| **Piston çubuğu gölgesi** | `#94A3B8` | `M8 16h1v1h-1zM7 17h1v1h-1zM6 18h1v1h-1z` |
| **Gövde duvarları & kanat gölgesi** | `#2B303A` | `M14 7h1v1h-1zM13 8h1v1h-1zM17 8h1v1h-1zM16 9h1v1h-1zM11 10h1v1h-1zM15 10h1v1h-1zM14 11h1v1h-1zM9 12h1v1h-1zM13 12h1v1h-1zM8 13h1v1h-1zM12 13h1v1h-1zM11 14h1v1h-1zM9 15h2v1h-2zM9 16h1v1h-1zM10 17h1v1h-1z` |
| **Üst boş cam bölmesi** | `#1B2420` | `M15 7h1v1h-1zM15 8h2v1h-2z` |
| **Zümrüt serum parlama (`serumHi`)** | `#86EFAC` / `#DCFCE7` / `#5E6878` | `M14 8h1v1h-1zM13 9h1v1h-1zM12 10h1v1h-1zM11 11h1v1h-1zM10 12h1v1h-1z` |
| **Zümrüt serum ana (`serumMain`)** | `#4ADE80` / `#86EFAC` / `#4A5260` | `M14 9h1v1h-1zM13 10h1v1h-1zM12 11h1v1h-1zM11 12h1v1h-1zM10 13h1v1h-1z` |
| **Zümrüt serum gölge (`serumShade`)** | `#22C55E` / `#4ADE80` / `#39404B` | `M15 9h1v1h-1zM14 10h1v1h-1zM13 11h1v1h-1zM12 12h1v1h-1zM11 13h1v1h-1z` |
| **Tıbbi beyaz şerit** | `#FAF7F5` | `M9 13h1v1h-1zM10 14h1v1h-1z` |
| **Kırmızı piston & tıbbi vurgu (`redMain`)** | `#DA463E` / `#EF4444` / `#5C4C4C` | `M9 14h1v1h-1zM2 19h4v1h-4zM3 20h3v1h-3zM4 21h1v1h-1z` |
| **Piston üst parlaması (`redHi`)** | `#FF9A94` / `#FCA5A5` / `#786868` | `M3 18h2v1h-2z` |

- **4 Net Görsel Durum (`.hud-heal-slot` — Küçük Yeşil `+` + Çapraz Şırınga + `Q`, Arkaplansız)**:

| Durum | Koşul | Görsel Stil (Kutusuz / Arkaplansız) | Ek Davranış |
| :--- | :--- | :--- | :--- |
| **(a) Hazır + Hasarlı** (`.is-ready-needed`) | `healCharges > 0 && hp < maxHp && !isHealing` | Canlı zümrüt `+` (`#4ADE80` / `#86EFAC` / `#22C55E`) + canlı zümrüt serumlu çapraz şırınga + parlak `#FAF7F5` **`Q`** + koyu keskin `drop-shadow` ve hafif yeşil dış ışıltı; `opacity: 1` | `hp <= 50` iken `.is-urgent`: `+` ve şırıngada senkron hafif yeşil `drop-shadow` nefesi (`1.4s ease-in-out infinite`; `reduced-motion`: sabit) |
| **(b) Hazır + 100 HP** (`.is-ready-full`) | `healCharges > 0 && hp === maxHp && !isHealing` | Net ama sakin zümrüt `+` ve çapraz şırınga + sade `#D8D0CE` **`Q`**, dış parlama yok, yalnızca keskin koyu `drop-shadow`, `opacity: 0.78` | Dikkat dağıtmadan hakkın hazır olduğunu gösterir (Poligon'da `100 HP` iken de test edilebilir) |
| **(c) Uygulanıyor (`600 ms`)** (`.is-healing`) | `isHealing === true` | Parlak yeşil parıltılı `+` ve çapraz şırınga (`healing={true}` → `#86EFAC` / `#DCFCE7`) + `#86EFAC` **`Q`** + güçlü zümrüt `drop-shadow(0 0 8–10px)` | Hemen altında minimal **`3 px`** yeşil ilerleme çizgisi (`.hud-heal-progress-bar`, `width: ${healProgress * 100}%`); bitince `+30 HP` toast'ı yeşil `+` ikonunun `8 px` üstünden yükselir |
| **(d) Tükendi** (`.is-depleted`) | `healCharges === 0 && !isHealing` | Soluk gri `+` ve çapraz şırınga (`depleted={true}` → `#4A5260`, `grayscale(0.85)`) + soluk gri **`Q`**, `opacity: 0.35` | Sonraki yeniden doğuşa (veya Poligon `2.0 sn` resetine) kadar sönük kalır |

- **Yeşil İyileşme Köşe Parıltısı (`.heal-corner-vignette`, korunur) & `+30 HP` Toast (`.hud-heal-toast`)**:
  - Enjeksiyon tamamlandığında (`match:heal` `phase: 'complete'` veya Poligon enjeksiyon bitimi):
    - `.heal-corner-vignette` (`0.42 sn`, 4 köşe `38% 38%` zümrüt radyal parıltı, merkez nişangah **`%100` şeffaf**).
    - `.hud-heal-toast`: `.hud-vitals-cluster` üst kenarından `8 px` yukarıda (`bottom: calc(100% + 8px)`) **`+30 HP`** (uygulanan gerçek artış `+${applied} HP`), `700 ms` yukarı süzülme — doğrudan yeşil `+` ikonunun `8 px` üstünden çakışmadan yükselir.

- **Responsive Ölçü ve Çakışmasızlık Matrisi (`.hud-vitals-cluster`, `.hud-heal-syringe-wrap` & `.hud-heal-slot`, `v1.1.0`)**:

| Ekran | `.hud-vitals-cluster` Konumu & Düzeni | Küçük Yeşil `+` + Şırınga + `Q` Ölçüsü | HP Ölçüsü | Çakışmasızlık Hesabı |
| :--- | :--- | :--- | :--- | :--- |
| **Masaüstü (`1280×800`)** | `left: 26px; bottom: 24px; flex-direction: column; align-items: flex-start; gap: 6px;` | `+` **`16×16px`** + `2px` gap + şırınga **`56×56px`** (wrap `56×74px`, `0px` çakışma) + `Q` **`36px`** (`margin-bottom: 10px`), `gap: 6px` (slot `~98×74px`) | `♥` `16px` + **`44px`** sayı + `14px` `HP` (toplam `~148×42px`) | Toplam küme `~148×122px` (`bottom: 24..146px`); `+30 HP` toast `bottom: 154px` (`+` ikonunun `8px` üstü); sağ alt silah kümesiyle `0 px` çakışma |
| **Tablet (`1024×768`)** | `.hud-layer.is-tablet .hud-vitals-cluster`: `left: 24px; bottom: 20px; flex-direction: column; align-items: flex-start; gap: 5px;` | `+` **`14×14px`** + `2px` gap + şırınga **`48×48px`** (wrap `48×64px`, `0px` çakışma) + `Q` **`30px`** (`margin-bottom: 9px`), `gap: 5px` (slot `~83×64px`) — sağ alt `54×54` dokunmatik `İğne` tuşu korunur | `.hud-layer.is-tablet .hud-pixel-hp-num`: **`36px`** (`~126×35px`) | Toplam küme `~126×104px` (`bottom: 20..124px`, `y = 644..748px`); `.touch-joystick` (`left: 28px; bottom: 144px; 132×132`, `y = 492..624px`) ile **`20 px` temiz dikey açıklık (`0 px` kapsayıcı veya glif kesişmesi)**; `+30 HP` toast `bottom: 132px` (`+` üstü `8px`, `pointer-events: none`); sağ alt dokunmatik butonla `> 630px` yatay ayrım |
| **Telefon (`390×844`, `<= 600px`)** | `.hud-layer.is-phone .hud-vitals-cluster`: `left: 12px; bottom: 72px; flex-direction: column; align-items: flex-start; gap: 3px;` | `+` **`12×12px`** + `2px` gap + şırınga **`40×40px`** (wrap `40×54px`, `0px` çakışma) + `Q` **`26px`** (`margin-bottom: 7px`), `gap: 4px` (slot `~70×54px`) | `♥` `14px` + **`30px`** sayı + `11px` `HP` (toplam `~112×29px`) | Toplam küme `~112×86px` (`x = 12..124px`, `bottom: 72..158px`); sağ alt silah kümesi (`x = 206..378px`) ile **`82 px` yatay boşluk**, `.phone-info-banner` (`bottom: 10..58px`) ile **`14 px` dikey boşluk**, `+30 HP` toast `bottom: 166px` (`+` üstü `8px`); **`0 px` çakışma ve `0 px` yatay taşma** |

- **Alt Orta Stamina Barı Yoktur (korunur)**: Eski `.hud-stamina-wrap`, şimşek ikonu ve `YORGUN` durumu tamamen kaldırılmıştır.
- **`Shift` Yavaş Yürüme & `C` Aç/Kapa Eğilme Kuralları (korunur)**:
  - `Shift` basılı tutulduğunda hareket hızı normal hızdan (`5.5 m/s`) tam **`-%30` daha yavaş** (`3.85 m/s`, tüm yönlerde sınırsız, ADS ile `3.08 m/s`, eğilme `3.0 m/s` öncelikli).
  - **`C` Eğilme Aç/Kapa (Toggle)**: `KeyC` (`!e.repeat`, kontrol aktif, `!inputBlocked`, `!deathFallActive`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld) = crouchToggled || ctrlHeld`). Ölüm, yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır. Alçak engel altında `C` kapatıldığında `shared/src/physics.ts` `canStandUp` üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.

#### C. Mermi İsabetinde Belirginleştirilmiş 4 Köşe Hasar Vinyeti (`v0.7` #4) + Ölüm Yere Düşme Vinyeti
- **Canlı Hasar Köşe Vinyeti (`.damage-corner-vignette`, `v0.7` #4)**:
  - Mermi isabetinde ekranın 4 köşesindeki kırmızı efekt daha geniş ve doygun hale getirilir; **merkez nişangah ve orta görüş alanı `%100` şeffaf kalır** ve `damage-arc-svg` (`z-index: 4`) üzerinde tam okunurlukla çalışır:
  ```css
  .damage-corner-vignette {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background:
      radial-gradient(ellipse 48% 48% at 0% 0%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 54%, transparent 82%),
      radial-gradient(ellipse 48% 48% at 100% 0%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 54%, transparent 82%),
      radial-gradient(ellipse 48% 48% at 0% 100%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 54%, transparent 82%),
      radial-gradient(ellipse 48% 48% at 100% 100%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 54%, transparent 82%);
    box-shadow: inset 0 0 68px var(--hud-damage-edge-glow);
    will-change: opacity;
  }

  .damage-corner-critical {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background:
      radial-gradient(ellipse 36% 36% at 0% 0%, rgba(232, 42, 36, 0.62) 0%, rgba(196, 26, 22, 0.24) 50%, transparent 78%),
      radial-gradient(ellipse 36% 36% at 100% 0%, rgba(232, 42, 36, 0.62) 0%, rgba(196, 26, 22, 0.24) 50%, transparent 78%),
      radial-gradient(ellipse 36% 36% at 0% 100%, rgba(232, 42, 36, 0.62) 0%, rgba(196, 26, 22, 0.24) 50%, transparent 78%),
      radial-gradient(ellipse 36% 36% at 100% 100%, rgba(232, 42, 36, 0.62) 0%, rgba(196, 26, 22, 0.24) 50%, transparent 78%);
    animation: bs-critical-corner-breath 2s ease-in-out infinite;
  }

  @keyframes bs-critical-corner-breath {
    0%, 100% { opacity: 0.20; }
    50% { opacity: 0.44; }
  }
  ```
  - **Parlama & Sönüm Eğrisi (`frontend/src/game/equipment.ts`)**:
    - `computeDamageCornerPeak(damage)`: `damage <= 0` → **`0.58`**; aksi hâlde **`Math.max(0.58, Math.min(1.0, 0.52 + (damage / 45) * 0.48))`**.
    - `computeDamageCornerDecaySec(damage)`: `damage >= 50` → **`0.68 sn`** · `damage >= 24` → **`0.56 sn`** · `< 24` → **`0.46 sn`**.

| Alınan Hasar (`damage`) | Zirve Opaklığı (`computeDamageCornerPeak`) | Sönüm Süresi (`computeDamageCornerDecaySec`) | Örnek Kaynak |
| :---: | :---: | :---: | :--- |
| `<= 0` (taban) | `0.580` | `0.46 sn` | Güvenli alt sınır |
| `11 HP` | **`0.637`** | **`0.46 sn`** | MPT-76 alt gövde tek mermi |
| `14 HP` | **`0.669`** | **`0.46 sn`** | MPT-76 üst gövde tek mermi |
| `19 HP` | **`0.723`** | **`0.46 sn`** | MPT-76 kafa vuruşu |
| `30 HP` | **`0.840`** | **`0.56 sn`** | El Bombası tam hasar |
| `45+ HP` / `50 HP` | **`1.000`** | **`0.56 sn` / `0.68 sn`** | Bıçak (`50 HP`) / yakın Beretta saçması |

- **Ölüm Düşüşü Vinyeti (`.death-fall-vignette`, korunur)**:
  - `deathFallActive === true` iken (`0.00 → 0.75 sn`) tam ekran koyu kırmızı kararma katmanı `opacity: 0 → 0.55` yükselir:
  ```css
  .death-fall-vignette {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    background: radial-gradient(
      circle at 50% 50%,
      var(--hud-death-vignette-core) 24%,
      var(--hud-death-vignette-edge) 100%
    );
    will-change: opacity;
  }
  ```

#### D. Silah Bazlı ADS Yakınlaştırma, Genişletilmiş Hedef Artısı (`160×160`) & MPT-76 Yürüyüş Dağılımı (`DynamicCrosshair`, `v0.7.4`)

`DynamicCrosshair` (`160×160` SVG tuvali, merkez `c = 80` — tam hız hareket + zıplama + ateş geri tepmesinde kırpılma olmadan `.hud-center-reticle` `260×260` içinde ortalanır) tüm silahlarda okunaklı geometrisini korurken, `v0.7.4`'te yalnız **Sarsılmaz MPT-76** için yürürken hedef artısı boşluğu ve ortak fizikteki yürüyüş mermi dağılımı **`+%30`** (`moveSpreadRad: 0.01521` rad) genişletilir. `adsBlend ∈ [0, 1]` (`ADS_LERP_RATE = 30`, `~95 ms` akıcı geçiş) ile her ateşli silahın FOV'u, fare hassasiyeti ve nişangah geometrisi kendi `adsZoomFactor` değerine göre ölçeklenir:

| Silah (`activeSlot`) | `adsZoomFactor` | Hedef FOV (`75° / zoom`) | ADS Fare Çarpanı (`1 / zoom`) | Dinlenme Nişangahı (`adsBlend = 0`) | ADS Nişangahı (`adsBlend = 1`) | Çizgi & Merkez Nokta | Yayılma Sönümü |
| :--- | :---: | :---: | :---: | :--- | :--- | :---: | :---: |
| **Beretta DT11** (`primary`) | **`1.10`** | **`68.18°`** | `0.909` | 4 yay, **`baseR = 19.0 px`**, yarım kiriş `6.5 px` | 4 yay, **`r = 16.2 px`** (`-2.8 * adsBlend`) | `stroke = 2.4`, nokta `r = 1.6` | `0.85 → 0.68` |
| **Tisaş M1911** (`pistol`) | **`1.15`** | **`65.22°`** | `0.870` | 4 çizgi, **`baseGap = 7.0 px`**, **`len = 8.0 px`** | 4 çizgi, **`gap = 4.6 px`** (`-2.4`), **`len = 6.5 px`** (`-1.5`) | `stroke = 2.0`, nokta `r = 1.4` | `0.85 → 0.58` |
| **Kwc M11 Uzi** (`primary`) | **`1.20`** | **`62.50°`** | `0.833` | 4 çizgi, **`baseGap = 11.0 px`**, **`len = 9.0 px`** | 4 çizgi, **`gap = 7.5 px`** (`-3.5`), **`len = 7.5 px`** (`-1.5`) | `stroke = 2.2`, nokta `r = 1.4` | `0.95 → 0.64` |
| **Sarsılmaz MPT-76** (`primary`) | **`1.25`** | **`60.00°`** | `0.800` | 4 çizgi, **`baseGap = 8.5 px`** (`~29.9 px` tam hızda; `29.85 px`, kabul `29–31 px`), **`len = 11.0 px`** | 4 çizgi, **`gap = 5.5 px`** (`-3.0`), **`len = 9.0 px`** (`-2.0`) | `stroke = 2.2`, nokta `r = 1.4` | `0.85 → 0.55` |
| **Barrett M82** (`primary`, `v1.3.0`) | **`3.20`** | **`23.44°`** | **`0.420`** (yumuşatılmış dürbün hassasiyeti) | Geniş hip-fire 4 çizgi, **`baseGap = 18.0 px`** (yürürken `~42 px` geniş açılım, `160×160` tuvalde kırpılmasız), **`len = 10.0 px`** | **Tam ekran `.sniper-scope-overlay` devreye girer** (`DynamicCrosshair` gizlenir, 1P silah modeli gizlenir, `adsSpreadRad: 0.0006`) | İnce `1.2 px` artı kılı + mil-dot kademeleri + **`r = 2.0 px` kırmızı `#FF3B30` merkez nokta** | Hip-fire `1.10` → Dürbün **`0.0006 rad`** |
| **Taktik Bıçak** (`knife`) | `1.00` (ADS yok) | `75.00°` | `1.000` | `3 px` elmas + **`±12 px` yan tırnak** (`5 px` uzunluk; savurmada **`±16 px`**) | — | `stroke = 2.0` | — |
| **El Bombası** (`grenade`) | `1.00` (ADS yok) | `75.00°` | `1.000` | **`r = 14 px`** kesikli çember (`4 4`) + `1.8 px` nokta | — | `stroke = 2.0` | — |

- **Barrett M82 Tam Ekran Keskin Nişancı Dürbün Arayüzü (`.sniper-scope-overlay`, `v1.3.0`)**:
  - **Tetikleme & Görünürlük**: Yalnızca `activeSlot === 'primary' && weaponId === 'sniper' && adsBlend > 0.55` iken (sağ tık RMB veya tablette `[⊕ Nişan]` ADS düğmesi) aktif olur. Aktifken normal `DynamicCrosshair` ve 1P `Barrett M82` 3D viewmodel gizlenir; kamera FOV'u `75° → 23.44°` (`3.2×` zoom) daralır ve fare/dokunmatik hassasiyeti **`~0.42×`** ile yumuşatılır.
  - **Otomatik Kapanma Kuralları**: Şarjör değişimi (`R` / otomatik reload), silah/slot değişimi (`1–4` / `Scroll`), Can İğnesi (`Q`), ölüm (`0 HP`), `Esc` menüsü veya pointer-lock kaybında dürbün ve ADS anında otomatik kapanır.
  - **Görsel Katman Anatomisi (`z-index: 3`, `pointer-events: none`, `inset: 0`)**:
    1. **Dış Siyah Vinyet Maskesi**: Ekran merkezinde `min(78vh, 78vw)` çapında tam dairesel açık lens penceresi; dışı tam mat siyah (`#050608`), lens kenarında `6 px` koyu optik halka (`#11151D`) + hafif iç optik gölge (`inset 0 0 42px rgba(0, 0, 0, 0.72)`).
    2. **İnce Nişangâh Artı Kılı & Mil-Dot Kademeleri (SVG, `vectorEffect="non-scaling-stroke"`)**:
       - Yatay ve dikey tam eksen çizgileri: dış uçlarda kalın siyah stadia barları (`strokeWidth = 3.0`, merkeze `22%` uzaklıktan lens kenarına), merkez bölgede ince `1.2 px` `#0D1117` (düşük ışıklı endüstriyel haritada görünürlük için `0.5 px` ince açık kontrast haleli `rgba(243, 245, 248, 0.28)`) artı kılı.
       - Her 4 eksende merkezden dışa **`4`'er adet mil-dot kademesi** (`18 px`, `36 px`, `54 px`, `72 px` aralıklı küçük tik/nokta işaretleri; alt eksende düşme mesafesi stadia tikleri).
       - **Kırmızı Merkez Nokta**: Tam merkezde (`cx, cy`) **`r = 2.0 px` `#FF3B30`** parlak kırmızı hedef noktası (`drop-shadow(0 0 4px rgba(255, 59, 48, 0.85))`).
    3. **Minimal Telemetri Köşe İşareti (Lens Alt İçi, Opsiyonel İnce Metin)**: Lens alt iç kenarında çok düşük profilli `3.2× · .50 BMG` mono etiketi (`10px`, `rgba(243, 245, 248, 0.42)`).
    4. **Çekirdek HUD Z-Index Uyumu**: Hitmarker, kayan hasar, `damage-arc-svg` ve çekirdek HUD (`MinimapRadar`, skor kapsülü, can, cephane, Kill Feed) dürbün maskesinin **üzerinde** (`z-index >= 5`) kalır; oyuncu dürbün açıkken de canını, mermisini (`5 / 25`) ve isabet onayını net görür.
  ```css
  .sniper-scope-overlay {
    position: fixed;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(
      circle min(38vh, 38vw) at 50% 50%,
      transparent 0%,
      transparent 91%,
      rgba(5, 6, 8, 0.52) 96%,
      #050608 100%
    );
  }
  ```

- **Sarsılmaz MPT-76 Yürürken +%30 Hedef Artısı & Paralel Mermi Dağılımı (`v0.7.4`, Çelişkisiz Tek Formül)**:
  - Yalnızca `activeSlot === 'primary' && weaponId === 'rifle'` için `moveRatio = speed < 0.15 ? 0 : Math.min(1, speed / PLAYER_PHYSICS.walkSpeed)`:
    - Ayakta **`moveSpread = 25.12 * moveRatio`**; eğilerek **`moveSpread = -2 + 25.12 * moveRatio * 0.75`**.
    - Görünür hipfire boşluk formülü (çelişkisiz tek formül, ek katsayı yok): **`gap = Math.max(4, baseGap + spreadPx * 0.85)`** (`baseGap = 8.5 px`; ADS açıkken `baseGap = 8.5 - 3.0 * adsBlend` → `5.5 px`, yayılma sönümü `0.85 - 0.30 * adsBlend`).
    - Diğer silahlar (`shotgun`, `smg`, `pistol`) mevcut `moveSpread = isCrouching ? -2 : Math.min(6, speed * 0.7)` formülünü korur.
  - Ortak fizik (`shared/src/physics.ts` `computeEffectiveSpreadRad` + **`WEAPONS.rifle.moveSpreadRad = 0.01521`** rad) ile nişangah açıklığı ve gerçek mermi sapması birebir senkron çalışır (sabit ayakta `0.006 rad`, sabit eğilirken `0.0045 rad`, havada `0.032 rad` ve diğer silahlar değişmez):

| MPT-76 Hareket Durumu | Yatay Hız | `moveSpread` | Hipfire Hedef Artısı Boşluğu (`gap`) | Efektif Mermi Dağılımı (`rad`) | `20 m` Sapma Yarıçapı |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Eğilip Sabit** | `0 m/s` | `-2.00` | **`6.8 px`** | `0.0045 rad` | `~9.0 cm` |
| **Ayakta Sabit** | `0 m/s` | `0.00` | **`8.5 px`** | `0.0060 rad` | `~12.0 cm` |
| **Eğilip Yürüme** | `3.0 m/s` | `+8.28` | **`~15.5 px`** (`15.53 px`) | **`~0.0107 rad`** | **`~21.4 cm`** |
| **`Shift` Yavaş Yürüme** | `3.85 m/s` | `+17.58` | **`~23.5 px`** (`23.45 px`) | **`~0.0166 rad`** | **`~33.3 cm`** |
| **Tam Hız Yürüme** | `5.5 m/s` | **`+25.12`** | **`~29.9 px`** (`29.85 px`; kabul `29–31 px`) | **`0.02121 rad`** (`moveSpreadRad: 0.01521`) | **`~42.4 cm`** |
| **Havada (Zıplama)** | — | — | Geniş hava açılımı (`160×160` tuvalde kırpılmasız) | `0.0320 rad` | `~64.0 cm` |

- **ADS Hareket Hızı (`PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80`)**: `primary` veya `pistol` slotunda ADS açıkken (`!isReloading`) hareket hızı **%20 düşer** (`× 0.80`); `Shift` yavaş yürüyüş ile birlikte uyumlu çalışır (`5.5 × 0.70 × 0.80 = 3.08 m/s`).
- **Odak Çerçevesi (`.ads-focus-vignette`)**: Opaklık `adsBlend * ((activeZoom - 1) / 0.25)` ile silahın yakınlaştırma derecesine orantılı (Beretta'da çok hafif, MPT-76'da tam) uygulanır.

#### E. Sağ Alt — `64×24` Tisaş M1911 SVG & 4 Slotlu Ekipman Şeridi (`#1, #2`)

- **Aktif Ekipman Büyük Sprite'ı (`128×48px` masaüstü, `104×39px` tablet, `88×33px` telefon)**:
  - `primary`: `Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi` ve **`Barrett M82`** (`64×24`, `shape-rendering="crispEdges"`, namlu sola `-X` bakar).
  - **`sniper` — Barrett M82 Pixel-Art SVG (`64×24`, `v1.3.0`)**:

| Bölge | `64×24` Koordinatlar (`x, y, w, h`) | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- |
| Büyük kare namlu ağzı freni | `(1,8,7,5)` `#2B313C`, iç yarıklar `(2,9,2,3)` & `(5,9,1,3)` `#0D1016`, üst kenar `(1,8,7,1)` `#586375` | `#2B313C` / `#586375` | İkonik Barrett M82 çift odalı kare freni |
| Uzun ağır oluklu namlu | `(8,9,19,3)` `#252A33`, üst parlama `(8,9,19,1)` `#4E5869` | `#252A33` / `#4E5869` | Ekstra uzun `.50 BMG` ağır namlu |
| Katlı ön çatal ayak (bipod) | `(19,12,8,2)` `#1B2028`, bağlantı `(25,11,2,2)` `#3C4452` | `#1B2028` / `#3C4452` | Namlu altı katlı taktik bipod |
| Üst optik dürbün & ayaklar | Ayaklar `(31,7,2,2)` & `(41,7,2,2)` `#1C2028`; Tüp `(27,4,19,3)` `#1F242D`; Ön geniş objektif `(24,3,4,5)` `#2D3542` + lens `(24,4,1,3)` `#38BDF8`; Arka oküler `(45,3,3,4)` `#2D3542` | `#1F242D` / `#38BDF8` | Belirgin uzun teleskopik keskin nişancı dürbünü |
| Ağır üst/alt çelik gövde | `(27,8,24,6)` `#2C323D`, üst ray `(27,8,22,1)` `#525C6E`, sürgü kolu `(44,10,3,2)` `#8C96A6` | `#2C323D` / `#8C96A6` | Kalın dikdörtgen anti-materyal alıcı |
| 5'lik ağır kutu şarjör | `(33,14,8,7)` `#1D222B`, kaburga `(35,15,1,5)` & `(38,15,1,5)` `#3A4250`, taban `(33,20,8,1)` `#4E5869` | `#1D222B` / `#4E5869` | Geniş `.50 BMG` kutu şarjörü |
| Kabza, tetik & ağır dipçik | Kabza `(44,14,4,6)` `#1A1E26`; Tetik `(41,14,3,3)` `#2F3642`; Ağır dipçik `(51,8,12,7)` `#252A33` + omuz pedi `(61,8,2,8)` `#14171D` + yanak desteği `(53,7,6,1)` `#4A5363` | `#252A33` / `#14171D` | Uzun ağır keskin nişancı dipçiği |

  - **`pistol` — Tisaş M1911 Pixel-Art SVG (`64×24`, `shape-rendering="crispEdges"`, namlu sola `-X` bakar)**:

| Bölge | `64×24` Koordinatlar (`x, y, w, h`) | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- |
| Arpacık & Gez | `(16,4,2,1)` `#FBBF24`, `(16,5,2,1)` `#1F242C`; `(40,4,3,2)` `#1F242C`, `(41,4,1,1)` `#FAF7F5` | `#FBBF24` / `#1F242C` / `#FAF7F5` | Keskin nişangah noktaları |
| Namlu ağzı (barrel bushing) | `(13,7,2,3)` | `#8C96A6` | Parlak paslanmaz çelik uç |
| Koyu çelik sürgü (slide) | `(15,6,29,5)` + üst parlama `(16,6,26,1)` | `#252A33` / `#4A5363` | Düz klasik 1911 sürgü profili |
| Boşaltma penceresi | `(26,6,6,2)` + iç `(27,7,4,1)` | `#6E7785` / `#8C96A6` | Çelik namlu kilit penceresi |
| Arka çekme yivleri | `(36,7,1,3)`, `(38,7,1,3)`, `(40,7,1,3)` | `#171A21` | 3 dikey sürgü yivi |
| Horoz & Beavertail | `(44,6,3,2)` `#757F8F`, `(45,8,2,1)` `#525B69`; `(44,10,4,2)` `#353C48` | `#757F8F` / `#353C48` | 1911 karakteristik arka silueti |
| Alt şasi & toz kapağı | `(16,11,28,2)` + alt gölge `(18,12,16,1)` | `#353C48` / `#22262E` | Alt çelik gövde |
| Tetik korkuluğu & tetik | `(27,13,1,4)`, `(27,16,9,1)` `#2B303A`; tetik `(32,13,2,3)` `#B6C0CC` | `#2B303A` / `#B6C0CC` | Düz metal 1911 tetiği |
| Eğimli kabza & ceviz ahşap panel | Çerçeve: `(36,13,8,3)`, `(37,16,8,3)`, `(38,19,8,3)` `#242830`; Ahşap: `(38,13,5,3)`, `(39,16,5,3)`, `(40,19,5,2)` **`#8C4E28`**; doku: `(39,14,3,1)` `#A66238`, `(40,17,3,1)` & `(41,19,3,1)` `#5E3218` | `#242830` / `#8C4E28` | İkonik ceviz ahşap kabza |
| 7'lik şarjör tabanı | `(39,22,8,1)` `#4B5463`, `(40,23,6,1)` `#1B1F26` | `#4B5463` / `#1B1F26` | Çıkarılabilir tek-sıra şarjör dibi |

- **Bağlama Duyarlı Pixel Sayaç**:
  - `primary`: **`6 / 30`**, **`25 / 125`**, **`32 / 160`**, **`5 / 25`** (`Barrett M82`, `ammo <= 1` iken `#FBBF24` düşük uyarı) (`34px / 20px` `--font-pixel`).
  - **`pistol`**: **`7 / 21`** (`34px / 20px` `--font-pixel`; `ammo <= 2` iken `#FBBF24` düşük uyarı, `ammo === 0` iken `#FF9088`, `0 / 0` nabız).
  - `knife`: `BIÇAK` + `∞`.
  - `grenade`: `BOMBA` + `×1` (harcanınca slot atlanır, geçici gösterimde `×0` `#FF9088`; sonraki doğuşta veya Poligon'da patlama tamamlanınca `×1`).
- **4 Slotlu Kompakt Ekipman Şeridi (`.hud-slot-strip`, Masaüstü & Telefon)**:
  - `Standart` modda yan yana `4` keskin slot öğesi (`gap: 5px`, `border-radius: 0`, `border-bottom: 2px solid`):
    1. **Slot 1 (`primary`)**: `[1]` (Poligon `[1-4]`) + mini ana silah ikonu (`26×11`)
    2. **Slot 2 (`pistol`)**: **`[2]`** (Poligon **`[5]`**) + mini M1911 ikonu (`22×11`)
    3. **Slot 3 (`knife`)**: **`[3]`** (Poligon **`[6]`**) + mini bıçak ikonu (`20×11`)
    4. **Slot 4 (`grenade`)**: **`[4]`** (Poligon **`[7]`**) + mini bomba ikonu (`15×11`) + **`×1`** / **`×0`**
  - **`Yıkıcı Mod` (`gameMode === 'shotgun_only'`, `v1.1.0`)**: **Slot 2 (`pistol`) ve Slot 4 (`grenade`) tamamen gizlenir/kapalı tutulur**; şeritte yalnızca **Slot 1 (`Beretta DT11`)** ve **Slot 3 (`Taktik Bıçak`)** görünür (`Scroll`, `1` ve `3` yalnızca bu iki slot arasında döner; Can İğnesi `Q` sol altta aktiftir).
  - **El Bombası Yenilenme Çubuğu Yoktur**: `.hud-slot-regen-bar` ve `.hud-slot-regen-text` gösterilmez. `grenades === 0` olduğunda Slot 4 `×0` (`opacity: 0.38`, `#FF9088`) olur ve `Scroll` döngüsünde atlanır. Çok oyunculuda her yeniden doğuşta stok `×1` olur; Poligon'da patlama tamamlanınca stok `×1` olur.
  - **Scroll İpucu (Yalnızca Masaüstü)**: `↕ Scroll` (`10px` mono).

#### F. Kafa Vuruşu Görsel Geri Bildirim & Kill Feed Silah İkonu Rehberi (`v0.9.1`, `MatchHud.tsx` & `global.css`)

1. **Hitmarker Durumları (`hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill'` + `hitmarkerIsHeadshot: boolean`)**:

| Durum | Çizgi Rengi | Çizgi Kalınlığı | Ölçek | Gölge / Dış Parlama | Not |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`hit`** (üst/alt gövde, saçma, bıçak, bomba) | `#FFFFFF` | `2.2 px` | `1.00` | `drop-shadow(0 0 2px rgba(0,0,0,0.9))` | Temiz beyaz X |
| **`headshot`** (öldürücü olmayan kafa vuruşu) | **`#FBBF24`** | **`2.6 px`** | **`1.14`** | `drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 6px rgba(251,191,36,0.72))` | Keskin `strokeLinecap="square"`, altın-amber X |
| **`kill`** (normal öldürme) | `#FF5A52` | `2.8 px` | `1.22` | `drop-shadow(0 0 2px rgba(0,0,0,0.9))` | Kırmızı bitiriş X |
| **`kill` + `isHeadshot`** (öldürücü kafa vuruşu) | **`#FF5A52`** | **`2.8 px`** | **`1.28`** | `drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 5px #FBBF24) drop-shadow(0 0 11px rgba(251,191,36,0.85))` | Kırmızı iç X + güçlü altın dış parlama |

2. **Kayan Hasar Sayısı (`.floating-damage-num`)**:
   - Normal isabet: `#FAF7F5`, `18px` `--font-pixel` (`-14`, `-12`, `-11`, `-10`).
   - Normal öldürme (`.is-kill`): `#FF5A52`, `22px` `--font-pixel`.
   - **Kafa Vuruşu (`.is-headshot`)**: Altın-amber `#FBBF24` sayı (`20px` `--font-pixel`, `text-shadow: 0 0 8px rgba(251,191,36,0.58), var(--hud-shadow-pixel)`), solunda kompakt etiket **`★ KAFA`** (`--font-display 800 10px`, `#FDE68A`, `letter-spacing: 0.05em`).
   - **Öldürücü Kafa Vuruşu (`.is-kill.is-headshot`)**: `#FF5A52` `22px` sayı + `#FBBF24` `★ KAFA` ön etiketi + altın dış metin gölgesi (`0 0 10px rgba(251,191,36,0.78), var(--hud-shadow-pixel)`).
   - Süre ve animasyon (`bs-float-damage 650ms`) korunur; nişangahın sağ üstünde (`+20px, -16px`) süzülür.

3. **Sağ Üst Kill Feed Silah Pixel-Art İkonu + `KAFA` + Kompakt `BOT` Rozeti (`.kill-feed-weapon-icon`, `.kill-feed-hs-badge`, `.bot-badge.is-micro`, `v1.3.0`)**:
   - Kill Feed satırında metin olarak silah adı gösterilmez. İsim alanının yerine tüm **7** muharebe kaynağı için keskin pixel-art sprite gelir: `Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, **`Barrett M82`**, `Tisaş M1911`, `Taktik Bıçak` ve `El Bombası` (`WeaponPixelSprite`).
   - İkon ölçüsü tüm silahlarda (`Barrett M82` dahil) **`48×18 px`** (masaüstü & tablet; `flex: 0 0 48px`, `width: 48px`, `height: 18px`, tam `8:3` kaynak sprite oranı; JSX `WeaponPixelSprite width={48} height={18}`), **telefon (`<= 600px`) `36×14 px`** (`flex-basis: 36px`, `width: 36px`, `height: 14px`) olarak uygulanır. `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"` korunur.
   - **`v1.0.0` Bot Rozeti & `390×844` Sıfır Çakışma Kuralı**: Öldüren bot ise (`item.killerIsBot`) `killerName` hemen sağında `.bot-badge.is-micro` (`BOT`), ölen bot ise (`item.victimIsBot`) `victimName` hemen sağında `.bot-badge.is-micro` (`BOT`) gösterilir. `.kill-feed-row` dikey ortalanması (`align-items: center`), erişilebilir tam silah adı (`aria-label`) ve `390×844` telefonda sol üst `96×96` mini harita ile **`0 px` çakışmasızlık** (`max-width: calc(100vw - 118px)`) korunur; telefonda bot rozeti + `KAFA` birlikte göründüğünde dahi satır taşmaması için `.kill-feed-name` (`kf-red` / `kf-blue`) `max-width: 72px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` kuralıyla sınırlandırılır.
   - `item.isHeadshot === true` (veya `lastDeath.isHeadshot === true`) ise ikonun hemen sağında keskin `0px` pixel-art `KAFA` rozeti gösterilir (`shotgun`, `knife`, `grenade` için gösterilmez):
   ```css
   .kill-feed-name {
     display: inline-block;
     max-width: 112px;
     overflow: hidden;
     text-overflow: ellipsis;
     white-space: nowrap;
     vertical-align: middle;
   }

   .kill-feed-weapon-icon {
     display: inline-flex;
     flex: 0 0 48px;
     align-items: center;
     justify-content: center;
     width: 48px;
     height: 18px;
     overflow: hidden;
   }

   .kill-feed-weapon-icon svg {
     display: block;
     width: 100%;
     height: 100%;
     image-rendering: pixelated;
     shape-rendering: crispEdges;
   }

   @media (max-width: 600px) {
     .kill-feed-name {
       max-width: 72px;
     }

     .kill-feed-weapon-icon {
       flex-basis: 36px;
       width: 36px;
       height: 14px;
     }
   }

   .kill-feed-hs-badge {
     display: inline-flex;
     align-items: center;
     gap: 3px;
     padding: 1px 5px;
     border-radius: 0;
     background: var(--hud-headshot-bg);
     border: 1.5px solid var(--hud-headshot-gold);
     box-shadow: 0 0 0 1px var(--pixel-border-dark), var(--pixel-shadow-btn);
     color: var(--hud-headshot-text);
     font-family: var(--font-display);
     font-size: 9.5px;
     font-weight: 800;
     letter-spacing: 0.06em;
     line-height: 1.2;
   }
   ```

4. **Poligon Son Hasar Etiketi (`.hud-poligon-dmg`)**:
   - Bölgesel silahlarda (`rifle`, `smg`, `sniper`, `pistol`) vuruş bölgesini açıkça yazar:
     - Kafa (`head`): **`Kafa -19`** / **`Kafa -16`** / **`Kafa -100`** / **`Kafa -16`** (sırasıyla MPT-76 / UZI / **Barrett M82** / M1911; `.hud-poligon-dmg.is-headshot` → `color: #FDE68A`, `background: #261E11`, `border: 1px solid rgba(251,191,36,0.65)`, `padding: 1px 6px`, `border-radius: 0`)
     - Üst Gövde (`upper`): **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -80`** / **`Üst Gövde -12`** (`#FAF7F5`)
     - Alt Gövde (`lower`): **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -70`** / **`Alt Gövde -10`** (`#D8D0CE`)
   - `Beretta DT11`: mevcut toplam saçma metni korunur (örn. `Beretta DT11 -80`).

---

## 5. 3D Pixel-Art Karakter, 3 Bölgeli Hitbox Oranları & 3P Ölüm Devrilmesi (`CharacterRig.ts`)

### 5.1 Korunan Ölçüler, 3 Bölgeli Hitbox Hizalaması & 3P Görsel Kurallar
- Gerçek insan oranları (`1.80 m` ayakta / `1.25 m` eğilirken, göz `1.62 m` / `1.06 m`, genişlik `0.70 m`) ve `90 ms` hit flash korunur.
- **3 Bölgeli Hitbox Sınırları (`PLAYER_HIT_ZONES`, `CharacterRig.ts` ile birebir hizalı)**:

| Duruş | Alt Gövde (`lower` — Bacaklar) | Üst Gövde (`upper` — Gövde & Kollar) | Kafa (`head` — Kafa & Kask) |
| :--- | :---: | :---: | :---: |
| **Ayakta (`1.80 m`)** | `[0.00, 0.80) m` | `[0.80, 1.42) m` | **`[1.42, 1.80] m`** |
| **Eğilirken (`1.25 m`)** | `[0.00, 0.45) m` | `[0.45, 0.90) m` | **`[0.90, 1.25] m`** |

- **3P `3.0 sn` Doğuş Koruması & Botlar (`v1.0.0`)**: `shieldMesh` (`0.86 × 1.90 × 0.86 m`, `#67CEFF`, `opacity: 0.24`) sunucudan gelen `spawnProtected` (`3.0 sn`) boyunca hem gerçek oyuncularda hem botlarda görünür. Botlar 3D sahnede gerçek oyuncularla **aynı** `CharacterRig`, takım rengi, silah modeli ve `2.20 sn` ölüm devrilmesini kullanır; yalnızca takım arkadaşı botların baş üstü isim etiketinde temiz isim veya yanında kompakt `BOT` etiketi (`Kaya · BOT`) gösterilebilir (düşmanlarda isim etiketi hiç gösterilmez).
- **3P Silahlar (`weaponSocket`)**: `CharacterRig.weaponSocket` içinde `shotgun`, `rifle`, `smg`, **`sniper` (`Barrett M82`)**, `pistol` (`scale: 1.15`, `pos: (0.04, 0.01, -0.02)`), `knife` ve `grenade` yer alır. `activeSlot === 'pistol'` iken `pistolMesh`, `weaponId === 'sniper'` iken uzun namlulu `sniperMesh` görünür; `triggerMuzzleFlash()` tüm ateşli silahlarda (`Barrett M82`'de daha büyük namlu flaşı) namlu parlamasını tetikler.

### 5.2 3P Ölümde Yere Devrilme Yaşam Döngüsü (`2.20 sn`)

Bir rakip veya takım arkadaşı canlıyken öldüğünde (`isAlive: true -> false`, `!awaitingDeploy`) haritadan anında yok olmaz:

| Faz | Zaman Penceresi | Pozisyon & Eklem Dönüşleri | Görünürlük & Sıfırlama |
| :--- | :---: | :--- | :--- |
| **Faz 1 — Devrilme** | **`0.00–0.45 sn`** (`u = t / 0.45`, ease-in `u^2`) | • `root.position.y`: `baseY → baseY + 0.16 m` (zemin oturma yüksekliği)<br>• `root.rotation.x` veya `z`: **`0 → ±88°` (`±1.54 rad`)** (saldırı/bakış yönüne göre geriye veya yana deterministik düşüş; örnek `fallDir = ±1`)<br>• `leftArmPivot.rotation.z`: `-0.25 → -0.82 rad`, `rightArmPivot.rotation.z`: `+0.05 → +0.76 rad` (kollar yana açılır)<br>• `leftLegPivot.rotation.z`: `0 → -0.18 rad`, `rightLegPivot.rotation.z`: `0 → +0.22 rad`, `headPivot.rotation.x`: `0 → +0.28 rad` | `nameplate.visible = false`, `weaponSocket.visible = false`, `shieldMesh.visible = false` **anında (`t = 0`)** gizlenir; `root.visible = true` kalır. |
| **Faz 2 — Yerde Kalma** | **`0.45–1.85 sn`** (`1.40 sn`) | Karakter `y = baseY + 0.16 m` ve `±88°` devrik pozda yerde hareketsiz kalır; çarpışma veya hedef kutusu üretmez (sunucu `isAlive: false`). | Yalnızca gövde mesh'i görünürdür. |
| **Faz 3 — Kaybolma** | **`1.85–2.20 sn`** (`0.35 sn`, `v = (t - 1.85) / 0.35`) | Temiz zemin batışı (`y: baseY + 0.16 → baseY - 0.18 m`) + hafif yatay sönüm (`scaleY: 1 → 0.25`). | `t >= 2.20 sn`: `root.visible = false`, tüm eklem dönüşleri/ölçekleri sıfırlanır (`resetDeathFall()`). |
| **Erken Kesinti** | Oyuncu erken doğarsa / odadan çıkarsa | `resetDeathFall()` anında çağrılır; `weaponSocket.visible = true`, `nameplate` (takım arkadaşıysa) geri açılır. | Sıfır artık dönüş veya havada asılı karakter hatası. |

### 5.3 4 Seçilebilir 3D Piksel-Art Operatör (`OperatorId` — `CharacterRig.ts`, `TextureAtlas.ts` & 2D Portreler, `v1.3.0`)

`OperatorId = 'kaplan' | 'tilki' | 'kurt' | 'sahin'` (varsayılan **`'kaplan'`**; `localStorage: 'breakshooter_operator'`). Tüm 4 operatör **tamamen kozmetiktir** (can `100 HP`, yürüyüş hızı ve `PLAYER_HIT_ZONES` `1.80 m / 1.25 m` hitbox oranları birebir aynıdır). Botlar maç başında 4 operatörden rastgele atanır.

#### A. Ortak 3D Zırh/Ekipman Tabanı & Takım Renk Ayrımı (`32×32` Dijital Kamuflaj)
- **Katmanlı 3D Donanım (Tüm Operatörlerde)**: Ana gövde üzerine çıkıntılı 3D katmanlı hücum yeleği (`chestRig`), ön göğüste 3'lü çıkıntılı şarjör cepleri (`magPouches`), iki omuzda taktik omuzluklar (`shoulderPads`), dizlerde koruyucu dizlikler (`kneePads`), ağır tabanlı taktik botlar (`tacticalBoots`) ve yüksek okunaklı belirgin yüz ifadesi (kaş, göz, burun gölgesi, çene hattı).
- **Takım Kamuﬂaj & Şerit Paleti (Karanlık Endüstriyel AVM'de Yüksek Kontrastlı Ayrım)**:

| Takım | Dijital Kamuflaj Tabanı (`32×32` Pixel Grid) | Yelek / Ekipman Tonu | Yüksek Görünürlüklü Takım Şeritleri |
| :--- | :--- | :--- | :--- |
| **Kırmızı Takım (`red`)** | Karbon-füme dijital kamuflaj (`#242933`, `#333A47`, `#1A1E26`, `#454E5E`) | Koyu füme-zeytin hücum yeleği (`#363B38` / `#252A28`) | Parlak **`#DA463E`** & `#FF6B63` kol pazubantı, omuz şeridi, göğüs/kask/bandana takım şeridi (hafif emissive rim desteğiyle karanlık koridorlarda anında seçilir) |
| **Mavi Takım (`blue`)** | Zeytin-çelik dijital kamuflaj (`#2B383B`, `#3A4C52`, `#1F2A2E`, `#4E626A`) | Koyu çelik-zeytin hücum yeleği (`#2E3B3E` / `#212B2E`) | Parlak **`#3B82F6`** & `#60A5FA` kol pazubantı, omuz şeridi, göğüs/kask/bandana takım şeridi |

#### B. 4 Operatörün Kesin 3D Model & 2D Portre Spesifikasyonu

| `OperatorId` | Ad & Kısa Etiket | 3D Baş / Üst Gövde & Ayırt Edici Geometri (`CharacterRig.ts`) | 1. Şahıs (1P) El / Kol Görünümü | `OPERATÖRLER` Sekmesi 2D Portre (`24×24` SVG) & `OYUNCU KİMLİĞİ` Avatarı |
| :---: | :--- | :--- | :--- | :--- |
| **`kaplan`** *(Varsayılan)* | **Kaplan** (`Miğferli`) | Ana sayfadaki (`home-hero-bg.jpg`) piksel askerin birebir 3D karşılığı: çıkıntılı 3D taktik miğfer (üst kubbe + ön vizör siperliği + yan raylar), çene altı siyah kask kayışı, ağır katmanlı hücum yeleği, 3'lü ön şarjör cebi, kalın omuzluk ve siyah taktik eldiven. | Dijital kamuflaj uzun kol + koyu çelik taktik bileklik + siyah tam parmak taktik eldiven. | Çıkıntılı koyu gri-zeytin miğfer + vizör kenarı + çene kayışı + kararlı sert kaşlı yüz + omuzda kırmızı/takım şeridi. |
| **`tilki`** | **Tilki** (`Miğfersiz`) | Miğfersiz tasarım: 3D çok katmanlı kısa dik piksel saç (`#2A221E` / `#42352E`), iki kulakta 3D taktik aktif kulaklık kapsülleri + kafa bandı + sol yanaktan ağza uzanan ince telsiz boom mikrofonu, daha çevik görünümlü hafif keşif yeleği ve hafif omuzluk. | Dirseğe kadar kıvrık kamuflaj kol + koyu taktik saat + yarım parmak hafif keşif eldiveni. | Miğfersiz kısa dik koyu saç + belirgin yan kulaklık ve ağız önü mikrofon çubuğu + dinamik keskin bakış. |
| **`kurt`** | **Kurt** (`Bandanalı`) | Rambo tarzı komando silueti: alnı saran 3D takım renginde (`#DA463E` / `#3B82F6`) çıkıntılı bandana şeridi + ense arkasından serbest sarkan 2 adet 3D bandana bağcığı (hareketle hafif salınır), açık kaslı kol/önkol ve bilek bandı detayı, sert çatık kaşlı komando yüzü. | Açık tenli kaslı önkol + siyah/takım renginde kumaş bilek sargısı + parmaksız komando eldiveni. | Alında parlak kırmızı/takım bandanası + arkadan taşan bağcık uçları + açık kol/omuz + keskin komando bakışı. |
| **`sahin`** | **Şahin** (`Sakallı & Bereli`) | Tecrübeli ağır zırhlı asker: başın üstünde hafif yana yatık 3D taktik bere (`#262B34` / takım rengi şerit + metalik küçük rozet), çene ve yanakları saran çıkıntılı 3D gür piksel sakal & bıyık (`#3A2C22` / `#524034`), ekstra kalın katmanlı omuzluklar ve ağır zırhlı göğüs plakası. | Kalın zırhlı kol manşeti + güçlendirilmiş ağır taktik eldiven. | Yana yatık koyu bere + ön metalik rozet + gür koyu kahve piksel sakal/bıyık + geniş ağır omuzluklar. |

- **5 Yüzeyde Tam Operatör Senkronizasyonu**:
  1. `HomePage` `OPERATÖRLER` sekmesi (`localStorage: 'breakshooter_operator'`)
  2. `HomePage` `OYUNCU KİMLİĞİ` `44×44` avatarı (`PixelOperatorAvatar operatorId={preferredOperator}`)
  3. `WaitingLobbyView` oyuncu kartları (`24×24` mini operatör avatarı + alt satırda silah yanında operatör adı, ör. `Barrett M82 · Kurt`)
  4. 1. Şahıs (`WeaponModels.ts` / `GameEngine.ts`) el ve önkol/kol görünümü (`operatorId` + `team`)
  5. 3. Şahıs (`CharacterRig.ts` — `RoomPlayer.operatorId` & `PlayerNetState.operatorId` ile sunucu/socket üzerinden tüm oyunculara senkron).

### 5.4 AVM Haritası — Terk Edilmiş Endüstriyel Arena Görsel Yenilemesi (`TextureAtlas.ts` 14 Doku & `GameEngine.ts` Işık/Sis, `v1.3.0`)

- **Geometri & Çarpışma Kilidi (Seçenek A)**: `shared/src/map.ts` içindeki `AVM_MAP_COLLIDERS` (`36×52 m`, 58 çarpışma kutusu), tüm siper yerleri, yükseklikler, doğuş noktaları ve `MinimapRadar` geometrisi **HİÇ DEĞİŞMEZ**.
- **14 `MapMaterialId` (`32×32` Piksel-Art) Endüstriyel Harabe Yenileme Tablosu (`frontend/src/game/TextureAtlas.ts`)**:
  `frontend/public/assets/home-hero-bg.jpg` görselindeki yıpranmış endüstriyel harabe paletine hizalanır (tüm dokular `32×32`, `THREE.NearestFilter`, mipmap kapalı, deterministik `hash2` piksel gürültüsü):

| # | `MapMaterialId` | Yeni Endüstriyel Tema | Ana Palet (`#hex`) & 32×32 Piksel Detay Tarifi |
| :---: | :--- | :--- | :--- |
| **1** | `mall_floor_tile` | Koyu yıpranmış beton zemin karoları | Taban `#363A42` / `#2E323A`, koyu derz `#1E2128`, piksel beton çatlakları `#22252C`, hafif toz/moloz benekleri `#4A4F59` ve seyrek pas lekesi `#5C3A2E` |
| **2** | `mall_ceiling_grid` | Koyu çelik ızgara tavan + sıcak amber/kırmızı tavan ışıkları | Koyu çelik ızgara `#1D2128` / `#2B303A`, aralık derinliği `#12151B`, gömülü sıcak amber (`#E8A95A` / `#FCD9A4`) ve kırmızı taktik uyarı (`#DA463E` / `#FF8A7A`) tavan ışık panelleri |
| **3** | `mall_wall_base` | Çatlak ve paslı endüstriyel tuğla-beton duvar | Alt/orta kırık sıvalı beton `#3E4148` / `#33363D`, dökülmüş sıva altından görünen koyu paslı endüstriyel tuğla blokları `#5C342B` / `#472720`, alt koyu beton süpürgelik `#24272E` ve ince çatlak çizgileri |
| **4** | `spawn_wall_red` | Kırmızı Takım başlangıç odası endüstriyel taktik duvarı | Koyu beton gövde `#2B2E36`, üst-orta yüksek görünürlüklü parlak kırmızı taktik şerit (`#DA463E` / `#FF6B63` yön okları + koyu çerçeve `#6E1F1B`) ve alt koyu çelik süpürgelik `#1C1F26` |
| **5** | `spawn_wall_blue` | Mavi Takım başlangıç odası endüstriyel taktik duvarı | Koyu beton gövde `#2B2E36`, üst-orta yüksek görünürlüklü parlak mavi taktik şerit (`#3B82F6` / `#93C5FD` yön okları + koyu çerçeve `#1D3A73`) ve alt koyu çelik süpürgelik `#1C1F26` |
| **6** | `mall_column` | Sarı-siyah tehlike şeritli endüstriyel çelik kolon | Koyu perçinli çelik/beton gövde `#373C45` / `#464C57`, üst ve alt başlıkta keskin 45° **sarı-siyah tehlike şeritleri** (`#D4A024` + `#181A20`) ve dikey pas akıntıları `#693728` |
| **7** | `shop_facade_teal` | Terk edilmiş çelik kepenkli & kırık camlı endüstriyel cephe (soğuk çelik) | Koyu paslı çelik çerçeve `#262D36`, kırık/tozlu koyu petrol camları `#2C4752` / `#3D6270` (hafif çapraz yansıma `#5D8696`), kısmen inmiş metal kepenk olukları `#303742` |
| **8** | `shop_facade_coral` | Paslı oluklu sac & eski endüstriyel tabela cephesi (sıcak pas) | Paslı tuğla/oluklu metal `#5E342A` / `#4A2820`, soluk pas-turuncu metal kirişler `#8F4A32`, koyu pencere boşlukları `#1B1E26` ve akmış pas şeritleri |
| **9** | `food_facade_warm` | Yıpranmış elektrik/kontrol panolu endüstriyel bölme cephesi | Koyu oksitli metal paneller `#3B3835` / `#2E2B28`, eski sıcak kehribar uyarı şeridi `#B57A34`, koyu elektrik kabini/ızgara kapakları `#1E2229` ve küçük kırmızı durum LED pikseli `#DA463E` |
| **10** | `cover_wood_bench` | Koyu askeri ahşap mühimmat sandığı | Koyu askeri zeytin/ahşap çıtalar `#464E35` / `#363D29`, koyu ahşap derz `#22261A`, köşelerde koyu metal destek kuşakları `#2B3038` ve soluk sarı mühimmat şablon işareti `#B89C4E` |
| **11** | `cover_counter_tile` | Koyu zırhlı endüstriyel metal sandık / ağır çelik barikat | Ağır koyu çelik levha `#3A414D` / `#2A303A`, üst parlama kenarı `#596373`, perçin noktaları `#6F7A8C`, ortada paslı çizikler `#6B3B2B` ve ince sarı-siyah köşe uyarı bandı |
| **12** | `cover_planter_green` | Paslı endüstriyel metal variller & koyu askeri kasa yığını | Paslı koyu yeşil/çelik/kırmızı metal varil kaburgaları (`#364935`, `#2E434A`, `#6B3126`) + pas lekeleri `#8A452C` + alt koyu beton taban `#2B2E35` (eski parlak yeşil saksı tamamen kalkar) |
| **13** | `fountain_stone` | Yıpranmış beton merkez platform / kuru endüstriyel havuz duvarı | Çatlak koyu beton bloklar `#43474F` / `#353840`, derin derzler `#22252B`, kenar yosun/pas izleri `#4B4837` / `#66392A` ve hafif üst parlama `#585D68` |
| **14** | `fountain_water` | Endüstriyel soğutma/yağmur suyu birikintisi (koyu çelik-petrol) | Koyu yansıtıcı su yüzeyi `#1F3946` / `#284B5C`, ince soğuk petrol dalga çizgileri `#3D6D82` ve hafif amber/kırmızı ortam yansıma pikselleri `#7A4A3E` |

- **Sahne Işıklandırması, Atmosferik Sis & Karakter Kontrast Garantisi (`frontend/src/game/GameEngine.ts`)**:
  - `scene.background`: `new THREE.Color(0x13161d)` (koyu endüstriyel gece-çelik gökyüzü).
  - **Atmosferik Sis**: `scene.fog = new THREE.FogExp2(0x181c24, 0.0115)` (veya `new THREE.Fog(0x181c24, 22, 68)`) — koridor derinliğini belirginleştirir ama `35–50 m` keskin nişancı görüş hattını kapatmaz.
  - **3 Noktalı Taktik Işık Dengesi (Karanlıkta Kaybolmayan Silüetler)**:
    - `HemisphereLight(0xdce6f5, 0x3b3330, 0.95)`: Üstten soğuk çatı/pencere ışığı + alttan sıcak pas-beton dolgu — operatörlerin tüm yüzeylerini okunaklı tutar.
    - `DirectionalLight` (Ana Sıcak Amber/Turuncu Taktik Işık): renk `0xffcfa3`, yoğunluk `0.85`, konum `(14, 24, 12)`.
    - `DirectionalLight` (Karşı Soğuk Çelik-Mavi Kenar Işığı): renk `0x8bb8e8`, yoğunluk `0.42`, konum `(-16, 16, -18)` — karakter silüetlerini koyu beton duvarlardan keskin biçimde ayırır.
    - Opsiyonel 2 düşük maliyetli sıcak turuncu/kırmızı `PointLight` (merkez atrium / koridor atmosfer vurgusu: `0xff6b3d`, yoğunluk `0.65`, `distance: 18`, `Performans` modunda kapatılabilir).
  - **Karakter Okunabilirlik Garantisi**: Karakter malzemelerinin temel parlaklık aralığı duvar/zemin değerlerinin (`#2E323A`–`#464C57`) üzerinde kontrast verecek şekilde parlak takım şeritleri (`#DA463E` / `#3B82F6`), belirgin yüz teni (`#E3A373`) ve düşük bir `emissiveIntensity` (`0.08`–`0.12`) kenar desteğiyle korunur; oyuncular karanlık köşelerde asla kaybolmaz.

---

## 6. 1P / 3P Pixel-Art Tisaş M1911, Silah Bazlı ADS Ofsetleri & TurboDuty 1P Kinematiği (`WeaponModels.ts`)

### 6.1 Tisaş M1911 — 1P/3P 3D Pixel-Art Model Krokisi (`11` Yapısal Kutu, Namlu `-Z`)

| Parça | Grup / Ad | Boyut `(W × H × D)` | Konum `(x, y, z)` | Renk (`#hex`) | Detay |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Üst sürgü ana blok | `slideGroup / slideMain` | `0.036 × 0.044 × 0.255` | `(0, 0.036, -0.015)` | `#252A33` | Ateş & şarjör faz 4'te geri kayar |
| Sürgü üst parlama | `slideGroup / slideTop` | `0.030 × 0.008 × 0.245` | `(0, 0.060, -0.015)` | `#3E4654` | Üst metal kenar vurgusu |
| Boşaltma penceresi | `slideGroup / ejectPort` | `0.038 × 0.018 × 0.056` | `(0, 0.042, -0.020)` | `#6E7785` | Çelik kovan çıkış penceresi |
| Arpacık & Gez | `slideGroup / sights` | Ön `0.008×0.012×0.012`, Arka `0.026×0.011×0.012` | Ön `(0, 0.066, -0.132)`, Arka `(0, 0.065, +0.102)` | `#FBBF24` / `#1F242C` | Parlak arpacık + koyu gez |
| Namlu ağzı | `barrelTip` | `0.022 × 0.022 × 0.036` | `(0, 0.038, -0.152)` | `#8C96A6` | Parlak çelik namlu ucu (`muzzleZ = -0.175`) |
| Alt çelik şasi | `frameLower` | `0.034 × 0.028 × 0.220` | `(0, 0.004, -0.008)` | `#353C48` | Alt gövde + toz kapağı + beavertail |
| Horoz | `hammer` | `0.014 × 0.024 × 0.024` | `(0, 0.032, +0.122)` | `#757F8F` | Klasik dış 1911 horozu |
| Tetik korkuluğu & tetik | `triggerGuard` | `0.020 × 0.032 × 0.058` + tetik `0.010×0.020×0.014` | `(0, -0.024, +0.004)` | `#2B303A` / `#B6C0CC` | Düz çelik 1911 tetiği |
| Kabza gövdesi | `gripFrame` | `0.032 × 0.118 × 0.056` (`rotX: -0.22`) | `(0, -0.058, +0.072)` | `#242830` | Eğimli metal kabza iskeleti |
| Ceviz ahşap kabza panelleri | `walnutPanels` | `0.038 × 0.094 × 0.046` (`rotX: -0.22`) | `(0, -0.056, +0.072)` | `#8C4E28` (+ `#5E3218` doku şeridi) | İki yanda sıcak ceviz paneller |
| 7'lik çıkarılabilir şarjör | `magazinePart` | `0.024 × 0.106 × 0.044` (`rotX: -0.22`) | `(0, -0.068, +0.074)` | `#4B5463` (taban `#1B1F26`) | Şarjör faz 2–3'te aşağı/yukarı hareket eder |

- **1P Tisaş M1911 Şarjör Animasyonu (`1.35 sn`, `reloadProgress: 0 → 1`)**:
  - `0.00–0.16`: Bilek sola-yukarı yatar (`roll +0.42 rad`, `pitch +0.16 rad`, `X -0.025*S`, `Y -0.020*S`).
  - `0.16–0.42`: `magazinePart` kabza ekseninde aşağı kayar (`magOffsetY: 0 → -0.19`, `magOffsetZ: 0 → +0.042`).
  - `0.42–0.74`: Yeni 7'lik şarjör aşağıdan yuvaya sertçe oturur (`-0.19 → 0`); `p ≈ 0.68` tok kilit darbesi (`Y +0.016*S`, `pitch -0.03`).
  - `0.74–0.94`: `slideGroup` arkaya çekilir (`Z +0.052`, `0.75–0.84`) ve yayla sertçe ileri bırakılır (`0.84–0.90`, `Z → 0`, `pitch +0.035`).
  - `0.94–1.00`: Dinlenme/nişan konumuna yumuşak dönüş.
- *(Güncellenen `v0.7` & korunan şarjör animasyonları: **Beretta DT11** `1.6 sn` namlu kırma + eksik fişek kadar **`1..6`** (`WEAPONS.shotgun.magazineSize = 6`) kırmızı 12 cal pixel-art fişek tek tek hazneye yerleşir; Sarsılmaz MPT-76 `1.8 sn` ve Kwc M11 Uzi `1.4 sn` birebir korunur.)*

### 6.1.1 Barrett M82 — 1P/3P 3D Pixel-Art Model Krokisi (`12` Yapısal Kutu, Namlu `-Z`, `v1.3.0`)

| Parça | Grup / Ad | Boyut `(W × H × D)` | Konum `(x, y, z)` | Renk (`#hex`) | Detay |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Büyük kare namlu ağzı freni | `muzzleBrake` | `0.072 × 0.056 × 0.115` | `(0, 0.044, -0.785)` | `#2B313C` (+ yan yarık `#12151B`) | Karakteristik büyük kare Barrett freni (`muzzleZ = -0.855`) |
| Uzun ağır namlu | `barrelMain` | `0.032 × 0.032 × 0.440` | `(0, 0.044, -0.510)` | `#252A33` | Uzun oluklu `.50 BMG` ağır namlu |
| Ön el kundağı & katlı bipod | `handguard / bipod` | Kundak `0.054×0.052×0.210`, Bipod `0.058×0.024×0.195` | `(0, 0.038, -0.265)` / `(0, 0.002, -0.340)` | `#333A47` / `#1B2028` | Havalandırma yuvalı kundak + katlı çatal ayak |
| Ağır üst/alt gövde (receiver) | `receiverMain` | `0.064 × 0.088 × 0.410` | `(0, 0.034, +0.025)` | `#2C323D` | Kalın dikdörtgen anti-materyal çelik gövde |
| Üst Picatinny ray | `topRail` | `0.030 × 0.012 × 0.380` | `(0, 0.082, -0.010)` | `#4E5869` | Optik bağlantı rayı |
| Optik dürbün (tüp + objektif + ayaklar) | `scopeGroup` | Tüp `0.036×0.036×0.320`, Ön objektif `0.052×0.052×0.068`, Arka oküler `0.044×0.044×0.052`, 2 ayak | `(0, 0.124, -0.020)` | `#1F242D` (ön/arka lens `#38BDF8`) | 1P & 3P'de hemen tanınan uzun keskin nişancı dürbünü |
| Mekanik sürgü kolu | `boltHandle` | `0.046 × 0.018 × 0.034` | `(+0.042, 0.048, +0.085)` | `#8C96A6` | Atış sonrası ve reload son fazında geri/ileri kayar |
| 5'lik ağır kutu şarjör | `magazinePart` | `0.046 × 0.145 × 0.128` | `(0, -0.072, -0.055)` | `#1D222B` (taban `#4E5869`) | `2.6 sn` reload sırasında aşağı çıkarılıp yenisi takılır |
| Kabza & tetik korkuluğu | `grip / guard` | Kabza `0.036×0.118×0.052` (`rotX: -0.20`), Korkuluk `0.026×0.036×0.074` | `(0, -0.056, +0.125)` / `(0, -0.026, +0.068)` | `#1A1E26` / `#2F3642` | Taktik ergonomik kabza |
| Ağır dipçik & yanak desteği | `stockMain` | Dipçik `0.056×0.098×0.245`, Ped `0.060×0.110×0.024`, Yanak `0.048×0.018×0.115` | `(0, 0.026, +0.340)` | `#252A33` / `#14171D` | Ağır geri tepme emici arka dipçik |

- **1P Barrett M82 Şarjör Animasyonu (`2.60 sn`, `reloadProgress: 0 → 1`)**:
  - `0.00–0.14`: Dürbün açıksa anında kapanır; ağır tüfek sola-yukarı hafif yatar (`roll +0.28 rad`, `pitch +0.14 rad`).
  - `0.14–0.44`: 5'lik büyük kutu şarjör (`magazinePart`) aşağı çıkar (`magOffsetY: 0 → -0.24`).
  - `0.44–0.74`: Yeni 5'lik şarjör sertçe yuvaya oturur (`-0.24 → 0`, `p ≈ 0.68` ağır metalik kilit darbesi).
  - `0.74–0.92`: `boltHandle` arkaya çekilip bırakılır (`Z +0.075 → 0`).
  - `0.92–1.00`: Dinlenme konumuna ağır ama kararlı dönüş.

### 6.2 Silah Bazlı 1P Viewmodel Duruş, ADS Hizalama ve Geri Tepme Tablosu (`VIEWMODEL_SCALE = 0.26`)

| Silah (`FirearmId`) | Dinlenme (`* S`) | ADS Hedefi (`* S`) | ADS İnce Açı (`rotX, rotY, rotZ`) | Geri Tepme (`recoilZ`, `recoilPitch`) | Toparlanma (`recoverRate`) | Flaş (`ms`) |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| **Beretta DT11** (`1.10x`) | `(0.26, -0.24, -0.46)` | `(0.135, -0.208, -0.42)` | `(+0.012, +0.020, 0)` | `0.105*S`, `0.155 rad` | `9.5 /sn` | `55` |
| **Tisaş M1911** (`1.15x`) | `(0.21, -0.21, -0.37)` | `(0.082, -0.168, -0.33)` | `(+0.010, +0.024, 0)` | `0.048*S`, `0.088 rad` (+ sürgü kick `Z +0.042`) | `17.5 /sn` | `35` |
| **Kwc M11 Uzi** (`1.20x`) | `(0.22, -0.21, -0.38)` | `(0.090, -0.178, -0.345)` | `(+0.012, +0.022, 0)` | `0.026*S`, `0.034 rad` | `22.0 /sn` | `30` |
| **Sarsılmaz MPT-76** (`1.25x`) | `(0.24, -0.22, -0.44)` | `(0.086, -0.184, -0.39)` | `(+0.010, +0.020, 0)` | `0.042*S`, `0.052 rad` | `16.5 /sn` | `40` |
| **Barrett M82** (`3.20x`, `v1.3.0`) | **`(0.27, -0.25, -0.50)`** | **`(0.00, -0.14, -0.36)`** (`adsBlend > 0.55` iken 1P model gizlenir, `.sniper-scope-overlay` açılır) | `(+0.008, +0.015, 0)` | **`0.145*S`, `0.210 rad`** (ağır `.50 BMG` geri tepme + dürbün anlık sarsıntısı) | **`6.5 /sn`** | **`75`** |

### 6.3 TurboDuty Benzeri Akıcı Fare & 1P Silah Kontrol Hissiyatı Sabitleri (`#8`)

| Kinematik Bileşen | Tasarım Parametreleri | ADS Modülatörü | `prefers-reduced-motion: reduce` |
| :--- | :--- | :---: | :---: |
| **Ham Fare (`PointerLock`)** | `requestPointerLock({ unadjustedMovement: true })` (desteksiz tarayıcıda standart yedek). İlk `2` olay & `|dx| > 320 || |dy| > 320` spike bastırma. Sıfır yapay gecikmeli doğrudan `yaw`/`pitch`. | Hassasiyet `× (1 / activeAdsZoomFactor)` | Değişmez (doğrudan nişan korunur) |
| **Yaylı Mouse Sway** | Kritik sönümlü üstel yay (`swayRate = 14 /sn`): yatay/dikey kayma **`±0.030 m * S`** (`clamp`), bilek yuvarlanması **`±0.055 rad`**. | **`× 0.30`** (`%70` sönüm — nişan kaya gibi sabit) | Genlik **`× 0.30`** (`%70` azaltılır) |
| **Yana Yürüme Eğimi (Strafe Roll)** | `A/D` yan hareketinde 1P silah Z-ekseninde yumuşak yana eğilme **`±0.036 rad`** (`rollRate = 12 /sn`). | **`× 0.30`** (`%70` sönüm) | Genlik **`× 0.30`** (kamera mikro-eğimi **`0`**) |
| **Figure-8 Yürüme / Yavaş Yürüme Bob** | `bobX = sin(phase) * ampX`, `bobY = -abs(cos(phase)) * ampY` (normal yürüyüş `freq 9.0`, `amp 0.012*S`; `Shift` yavaş yürüme `freq 6.3`, `amp 0.007*S`; eğilme `freq 5.2`, `amp 0.006*S`). | **`× 0.28`** (`%72` sönüm) | Genlik **`× 0.30`** |
| **Zıplama / İniş Ağırlık Çökmesi (`landingDip`)** | Havaya kalkışta `+0.012*S` hafif yükselme; yere inişte iniş hızına orantılı aşağı çökme (`dip = clamp(|vy| / 12, 0.25, 1) * -0.045*S`, yaylı toparlanma `~180 ms`). | **`× 0.45`** | Genlik **`× 0.30`** |
| **Silah Çekişi (`draw`)** | Slot/silah değişiminde **`180 ms`** (`DRAW_DURATION_SEC = 0.18`) aşağıdan yukarı hızlı çekiş (`Y: -0.14*S → 0`, `pitch: -0.45 → 0`, cubic ease-out `1 - (1 - t)^3`). | — | Süre `80 ms`, genlik `%50` |
| **ADS Geçiş Hızı** | **`~95 ms`** akıcı interpolasyon (`ADS_LERP_RATE = 30`). | — | Anlık/hızlı (`60 /sn`) |

### 6.4 1P Ölümde Yere Düşme Animasyonu Kinematiği (`GameEngine.ts`, `#9`)

- **Toplam Süre**: **`DEATH_FALL_DURATION_SEC = 0.75 sn`** (`prefers-reduced-motion: reduce`: **`0.35 sn`**).
- **Zaman Çizelgesi**:
  1. **`0.00–0.22 sn` (1P Silah Düşüşü)**: Aktif 1P ekipman hızla ekrandan aşağı kayar (`Y: 0 → -0.36*S`, `pitch: 0 → -0.95 rad`, `t = 0.22 sn`'de viewmodel gizlenir).
  2. **`0.00–0.58 sn` (Yerçekimli Kamera İnişi & Yana Devrilme)**:
     - Göz yüksekliği `startEyeY` (`1.62 m` ayakta / `1.06 m` eğilirken) yerçekimi eğrisiyle (`u = min(1, t / 0.58)`, `ease = u * u`) **`0.22 m`** zemin yüksekliğine iner.
     - Kamera roll `0 → fallSide * 62°` (`±1.08 rad`, saldırgan yönüne göre sağa/sola), pitch `startPitch → clamp(startPitch + 0.18, -0.35, +0.45)` hafifçe yukarı bakar.
  3. **`0.42 sn` (Tok Düşme Sesi)**: `AudioEngine.playDeathFall()` tetiklenir.
  4. **`0.58–0.75 sn` (Hafif Zemin Oturması)**: Tek bir sönümlü mikro-sekme (`+0.035 m * sin(pi * (t - 0.58) / 0.17)`) ve `±3°` hafif roll oturması.
  5. **`0.00–0.75 sn` (Koyu Kırmızı Ölüm Vinyeti)**: `.death-fall-vignette` opaklığı `0.00 → 0.55` yükselir.
  6. **`0.75 sn` (Overlay Geçişi)**: `deathFallActive` kapanır, `GameView` hemen `DeathOverlay`'i gösterir.
- **`prefers-reduced-motion: reduce`**: Süre `0.35 sn`, maksimum kamera yatışı **`±15°`** (`±0.26 rad`), zemin sekmesi **`0`** (kapalı), vinyet `0 → 0.45`.

### 6.5 Karakter Yürüyüş Hissi ve Çok Hafif Kamera Sarsıntısı (`evaluateWalkCameraBob`, korunur)

Yerde hareket ederken karakterin her adımını organik ama nişanı bozmayan, son derece düşük genlikli bir baş salınımı ile hissettirmek için `frontend/src/game/equipment.ts` içinde saf ve test edilebilir `evaluateWalkCameraBob` hesaplayıcısı (`stance: 'walk' | 'slowWalk' | 'crouch'`) tanımlanır:

| Hareket Durumu (`stance`) | Dikey Salınım (`sin(2 * phase)`) | Yatay Salınım (`cos(phase)`) | Mikro Roll | Mikro Pitch |
| :--- | :---: | :---: | :---: | :---: |
| **Normal Yürüyüş (`walk`, `5.5 m/s`)** | **`±0.024 m`** | **`±0.012 m`** | **`±0.0060 rad`** (`≈ ±0.34°`) | **`±0.0030 rad`** |
| **`Shift` Yavaş Yürüme (`slowWalk`, `3.85 m/s`, `-%30`)** | **`±0.014 m`** | **`±0.007 m`** | **`±0.0035 rad`** (`≈ ±0.20°`) | **`±0.0018 rad`** |
| **Eğilme (`crouch`, `3.0 m/s`, `C` toggle / `Ctrl` hold)** | **`±0.011 m`** | **`±0.006 m`** | **`±0.0028 rad`** | **`±0.0014 rad`** |
| **Durma / Havada** | `0` | `0` | `0` | `0` |

- **ADS Sönümlemesi**: Sağ tık yakınlaştırma (`adsBlend: 0..1`) açıkken tüm kamera salınım genlikleri **`%75` azaltılır** (`adsScale = 1 - 0.75 * adsBlend`) — nişangah hedef üzerinde kaya gibi sabit kalır.
- **Yere İniş Oturması (`cameraLandingDip`)**: Havadan yere inişte iniş dikey hızına orantılı yumuşak kamera çökmesi (**`max -0.055 m`**, yaylı toparlanma) uygulanır ve eşzamanlı hafif iniş ayak darbesi sesi çalınır.
- **Yumuşak Başlama & Durma**: Hareket başladığında/durduğunda kamera ofsetleri `exp(-12 * dt)` üstel sönümlemesiyle sarsıntısız sıfırlanır.
- **`Shift` Yavaş Yürüme Uyumu**: `!isCrouching && move.walk && horizSpeed > 0.1` durumunda tüm yönlerde (ileri, geri, yan, çapraz) sakin `slowWalk` baş salınımı uygulanır; hızlı koşma (`sprint`) modu yoktur.
- **`prefers-reduced-motion: reduce`**: Kamera baş salınımı (`offsetX`, `offsetY`), mikro roll, mikro pitch ve `cameraLandingDip` tamamen **`0`** döndürülür.

### 6.6 1P Pixel-Art Can Yenileme İğnesi 3D Modeli (`buildHealInjectorMesh`) ve `0.60 sn` Animasyon (`v0.7` #6)

Yalnızca `Q` (veya tablet `İğne`) basıldığında kısa süreliğine sahneye giren, `10` keskin piksel kutusundan oluşan 1P şırınga/otomatik enjektör modeli (`WeaponModels.ts`, eksen `+Y` piston → `-Y` iğne ucu):

| Parça | Grup / Ad | Boyut `(W × H × D)` | Konum `(x, y, z)` | Renk (`#hex`) | Detay |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Gümüş iğne ucu | `needleTip` | `0.007 × 0.044 × 0.007` | `(0, -0.098, 0)` | `#E2E8F0` | Parlak ince iğne ucu |
| İğne yakası | `needleCollar` | `0.022 × 0.018 × 0.022` | `(0, -0.068, 0)` | `#4A5260` | Metal konik bağlantı |
| Alt tıbbi başlık | `lowerCap` | `0.036 × 0.016 × 0.036` | `(0, -0.052, 0)` | `#2B303A` | Koyu çelik alt gövde halkası |
| Kırmızı / beyaz tıbbi şerit | `medStripeWhite` / `medStripeRed` | Beyaz `0.038×0.014×0.038`, Kırmızı `0.040×0.008×0.014` | `(0, -0.038, 0)` / `(0, -0.038, +0.014)` | `#FAF7F5` / `#DA463E` | Hemen tanınan tıbbi simge şeridi |
| Gövde dış şasisi (2 dikey yan kaburga) | `chassisBars` | `0.040 × 0.092 × 0.012` (×2 yan) | `(0, +0.012, ±0.014)` | `#2B303A` | Cam hazneyi koruyan koyu çelik çerçeve |
| Parlak zümrüt serum haznesi | `serumPart` | `0.028 × 0.084 × 0.028` | `(0, +0.012, 0)` | `#4ADE80` (emissive `#22C55E`) | Faz 3'te boşalır (`scale.y: 1 → 0.15`) ve `#86EFAC` parlar |
| Üst çelik yaka & parmak kanadı | `fingerFlange` | `0.064 × 0.012 × 0.034` | `(0, +0.062, 0)` | `#4A5260` | Geniş keskin piksel kanat |
| Hareketli piston çubuğu | `plungerPart / rod` | `0.014 × 0.072 × 0.014` | `(0, +0.096, 0)` | `#94A3B8` | Faz 3'te hazne içine iner (`offsetY: 0 → -0.068`) |
| Piston basma kapağı | `plungerPart / cap` | `0.042 × 0.014 × 0.042` | `(0, +0.132, 0)` | `#DA463E` | Kırmızı başparmak kapağı |

- **1P İğne Vurma Animasyon Zaman Çizelgesi (`HEAL_ANIM_DURATION_SEC = 0.60 sn`, `prefers-reduced-motion: 0.30 sn`)**:

| Faz | İlerleme (`p ∈ [0, 1]`) | Süre (`600 ms` toplam) | Aktif Silah & 1P İğne Kinematiği | Görsel / Ses Senkronu |
| :--- | :---: | :---: | :--- | :--- |
| **Faz 1 — Çekiş** | `0.00–0.22` | `0–132 ms` | Aktif silah aşağı iner (`Y: 0 → -0.28*S`, `pitch: 0 → -0.55 rad`); iğne sağ-alttan ön görüşe yükselir (`(0.20, -0.34, -0.34)*S → (0.11, -0.15, -0.31)*S`). | `p = 0.00`: `AudioEngine.playHealInjectStart()` kapak tıkı |
| **Faz 2 — Batırma** | `0.22–0.44` | `132–264 ms` | İğne içeri/sola açılanıp kısa batırma hamlesi yapar (`X: 0.11 → 0.03`, `Y: -0.15 → -0.19`, `Z: -0.31 → -0.27`, `roll: +0.20 → +0.58 rad`, `pitch: -0.15 → -0.36 rad`). | `p = 0.10`: pnömatik enjeksiyon fısıltısı başlar |
| **Faz 3 — Piston Basma** | `0.44–0.78` | `264–468 ms` | `plungerPart` hazne içine itilir (`offsetY: 0 → -0.068`), `serumPart` boşalır (`scale.y: 1 → 0.15`) ve `#86EFAC` anlık parlar; hafif mekanik klik titreşimi (`Y -0.006*S`). | HUD `.hud-heal-progress-fill` `%44 → %78` akışı |
| **Faz 4 — Geri Dönüş** | `0.78–1.00` | `468–600 ms` | İğne aşağı-sağa çekilip gizlenir; aktif silah pürüzsüzce elde hazır duruşa döner (`Y: -0.28*S → 0`, `pitch: -0.55 → 0`). | `p = 1.00` (`match:heal` `complete`): `playHealComplete()` + `.heal-corner-vignette` (`0.42 sn`) + `+30 HP` bildirim |

- **`prefers-reduced-motion: reduce`**: Toplam süre **`0.30 sn`**, batırma hamlesi ve roll genliği `%50` yumuşatılır, mikro-titreşim `0` olur; yeşil köşe parıltısı hafifçe (`opacity max 0.45`) sönümlenir.

---

## 7. Ses Tasarımı Ekleri (`AudioEngine.ts`, `v1.3.0` Barrett M82 + Korunan `v0.9.1`–`v1.2.0` Temeli)

`v0.9.1`'de `+%25` (`×1.25`) güçlendirilen normal ayakta yürüyüş ayak sesi (`AudioEngine.playFootstep('walk')`: `triangle 0.09375`, `bandpass 0.11875`) ve `Shift` / `C/Ctrl` sessizlik kuralı `v1.3.0`'da **aynen korunur**. Mevcut diğer tüm ses katmanlarına ek olarak **`Barrett M82`** için ağır `.50 BMG` patlama + mekanik sürgü sesi ve `2.6 sn` reload sesi eklenir:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef |
| :--- | :--- | :--- |
| **Barrett M82 Atış + Mekanik Sürgü (`playShot('sniper')`, `v1.3.0`)** *(YENİ)* | 1) **`t = 0.00 sn` Ağır `.50 BMG` göğüs bası**: `sine` + `triangle` sub-punch (`135 → 38 Hz`, `240 ms`, gain `0.48`)<br>2) **`t = 0.00 sn` Süpersonik patlama çatlağı**: `highpass` (`950 Hz`) + `bandpass` (`2400 → 750 Hz`) beyaz gürültü patlaması (`180 ms`, gain `0.44`)<br>3) **`t = 0.04 sn` Endüstriyel yankı kuyruğu**: `lowpass` (`1100 → 280 Hz`, `420 ms`, gain `0.24`)<br>4) **`t = 0.42 sn` Mekanik sürgü döngüsü (bolt/action cycle)**: 2 aşamalı metalik klik (`1450 → 920 Hz` `28 ms` + `t = 0.56 sn` `1120 → 1680 Hz` `32 ms` + kısa sürtünme gürültüsü, gain `0.18`).<br>*(Ayrıca `playReload('sniper')` `2.60 sn` boyunca ağır kutu şarjör çıkarma → kilit darbesi → ağır sürgü çekişi; dürbün açılış/kapanışta çok hafif `15 ms` optik tıkı.)* | Haritanın öbür ucundan dahi hemen tanınan, diğer tüfeklerden net biçimde ayrışan ağır keskin nişancı patlaması ve mekanik ağırlık |
| **Normal Yürüme Ayak Sesi `+%25` (`playFootstep('walk')`, `v0.9.1` #2)** *(GÜNCELLENDİ)* | `stepAlternator` (`±%6` perde: `1.06× / 0.94×`), yalnızca normal ayakta yürürken (`stance === 'walk'`) çalınır:<br>1) **`triangle` alt ton** (`150 → 72 Hz` `±%6`, `42 ms`): **`gainPeak = 0.09375`** (`0.075 × 1.25`, `+%25`)<br>2) **`bandpass` AVM zemin gürültüsü** (`480 → 420 Hz` `±%6`, `44 ms`, `Q = 1.4`): **`gainPeak = 0.11875`** (`0.095 × 1.25`, `+%25`)<br>**Sessizlik Kuralı Korunur**: `Shift` yavaş yürüme (`slowWalk`) ve `C/Ctrl` eğilme (`crouch`) tamamen sessizdir (**`0` ses düğümü**). `playLandingImpact` değişmez (`sine 130→52 Hz`, `lowpass 420→240 Hz`). | Normal yürüyüşte çatışma içinde daha net duyulan tok AVM adımları; yavaş yürüme ve eğilmede tam sessiz taktik avantaj |
| **Can İğnesi Başlangıç (`playHealInjectStart()`, korunur)** | 1) `t = 0`: kısa mekanik koruyucu kapak/kilit tıkı (`1650 → 920 Hz` üçgen/kare `18 ms`, gain `0.28`)<br>2) `t = 0.06 sn`: pnömatik enjeksiyon fısıltısı (`bandpass` beyaz gürültü taraması `1800 → 3600 → 1400 Hz`, Q `2.4`, `190 ms`, gain `0.24`) | Kısa, temiz ve taktiksel otomatik enjektör hissi |
| **Can İğnesi Tamamlanma (`playHealComplete()`, korunur)** | 1) `t = 0`: sıcak birinci nota `C5 (523.25 Hz)` sinüs + yumuşak üçgen (`90 ms`, gain `0.26`)<br>2) `t = 0.075 sn`: ferah ikinci nota `G5 (783.99 Hz)` sinüs (`170 ms`, gain `0.30`, üstel sönüm) + hafif ışıltı üst harmoniği `1568 Hz` (`80 ms`, gain `0.08`) | `+30 HP` yenilenmesini kafa vuruşu veya kill sesiyle karıştırmadan anında onaylayan pozitif tıbbi tını |
| **Beretta DT11 `1–6` Fişek Reload (`playReload('shotgun', ...)`, korunur)** | `reloadShellCount` sınırı `WEAPONS.shotgun.magazineSize` (**`6`**) olarak kullanılır; namlu kırma tıkı → eksik fişek sayısı kadar (`1..6`) ritmik kırmızı 12 cal fişek yerleştirme sesi → namlu kapanış kilidi | 6'lı şarjör animasyonunun her bir fişeğiyle birebir faz senkronu |
| **Kafa Vuruşu Kask/Kafa Tınısı (`playHit(isKill, source, isHeadshot)`, korunur)** | `isHeadshot === true` iken standart isabet üzerine eklenir: keskin üst kask kliki (`3100 → 2200 Hz` `24 ms`), metalik kask yankısı (`1850 Hz` `72 ms` + `2780 Hz` `48 ms`), kask çatlağı gürültüsü (`3200 → 2100 Hz` `22 ms`); `isKill === true` ise `C6 → G6` bitiriş onayı korunur | Silah patlamasını ve gövde isabetini net biçimde yaran, tatmin edici parlak kask/kafa vuruşu onayı |
| **Tisaş M1911 `.45` Atış & `1.35 sn` Reload & `playDeathFall()` (korunur)** | `.45` atış (`260→88 Hz` + `3200→1400 Hz` + sürgü tıkı); `1.35 sn` faz-kilitli reload (`cancelReload()` destekli); `t ≈ 0.42 sn` `playDeathFall()` tok düşme darbesi | Keskin yarı otomatik tabanca tınısı ve 1P ölüm düşüş ağırlığı |
