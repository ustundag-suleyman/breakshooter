# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.8.0` · Faz 1)

Bu belge, `v0.8.0` (**Faz 1: Gerçekçi Modern FPS Menü, Lobi ve Silah Kartları Yenilemesi**) tasarım değişikliklerinin `shared/`, `backend/` ve `frontend/` alanlarına ayrımını, oyun içi izolasyon kurallarını ve QA kabul ölçütlerini tanımlar. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.8.0` — Faz 1)

| Paket | Sorumlu | `v0.8.0` (Faz 1) Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (sürüm & test) · **Frontend** (tüketir) | `APP_VERSION = 'v0.8.0'`. Tüm `v0.7.4` silah, hasar ve fizik sabitleri (`Beretta DT11` `8×10` / `1.75/sn` / `6/30`; `Sarsılmaz MPT-76` `19/14/11` / `25/125` / `9.0/sn` / `moveSpreadRad: 0.01521`; `Kwc M11 Uzi` `16/12/10` / `32/160`; `Tisaş M1911` `16/12/10` / `7/21`; `El Bombası` `24.5 m/s` / `~17.0 m`; `Can İğnesi` `+30 HP` / `600 ms`) **değişmeden korunur**. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | Paket sürümü `0.8.0` uyumu; 60 Hz simülasyon, oda/lobi/şifre/sohbet, canlı çevrimiçi sayaç ve güvenlik kuralları **değişmeden korunur** (Faz 1 tamamen istemci menü/lobi yenilemesidir). |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) Kendi Three.js AVM sahnesinden (`buildAvmMapScene` + `TextureAtlas`) `1920×1080` **`frontend/public/avm-hero-bg.webp`** (`<= 180 KB`, canlı WebGL yok) yakala.<br>2) `index.html` `<meta name="theme-color" content="#0D0F13" />`; `tokens.css` içine yeni `--carbon-*` bloğunu ekle (**mevcut `:root` `--bg-*`, `--pixel-*`, `--hud-*` değerlerine dokunma**).<br>3) `HomePage`, `WaitingLobbyView` ve `RoomPage` (maç dışı durum) köklerine `.carbon-shell` (`--home` / `--lobby` / `--room`) ve `.carbon-scene-bg` katmanını uygula.<br>4) Sabit `HowToPlayCard`'ı Ana Sayfa sağ sütunundan kaldırıp üst çubuktaki `"Nasıl Oynanır"` (`.btn-how-to-play`) butonundan açılan **`HowToPlayModal`** karbon penceresine taşı; tüm 9 kontrol + 6 kısayolu koru.<br>5) `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal` ve `RoomPage` yükleme/hata kartını aynı karbon stile taşı (`EscSettingsModal` oyun içi olduğu için **değişmez**).<br>6) `WaitingLobbyView` karbon takım sütunları, oyuncu kartları, sohbet ve alt komut çubuğunu uygula.<br>7) `WeaponCardGrid`'i koyu karbon cephanelik tasarımına (`#0B0E14` üst bant, `#141820` gövde, `54px` vitrin + **`104×39 px`** `8:3` sprite, `#DA463E` seçili aksan + `✓ SEÇİLİ`, `/sn` yok) geçir; `DeployOverlay`, `DeathOverlay` ve Poligon `EscSettingsModal` (`compact`) içinde kontrastlı ve taşmasız çalıştığını doğrula.<br>8) **KRİTİK İZOLASYON**: `.game-stage` altındaki oyun içi HUD, `TabletTouchControls`, `DeployOverlay`/`DeathOverlay` dış kabuğu, `EscSettingsModal`, `ScoreboardOverlay`, `MatchEndOverlay` ve Poligon üst barına **dokunma**. |

---

## 2. `v0.8.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Gerçek 3D AVM Statik Arka Plan (`avm-hero-bg.webp`)** | `AVM_MAP_COLLIDERS` değişmez. | `buildAvmMapScene` + `TextureAtlas` ile tek seferlik `1920×1080` WebP (`<= 180 KB`) yakala: `position (-5.8, 3.15, -13.2)`, `lookAt (3.4, 1.35, 3.2)`, `fov: 62`, `Fog(0x0d1018, 12, 42)`, 3-nokta + 2 vurgu ışığı, `ACESFilmicToneMapping (0.92)`. Menü/lobide canlı WebGL yok; `.carbon-scene-bg` + HomePage/Lobi karbon vinyet perdeleri + responsive `object-position` (`56% 48%` / `55% 46%` / `54% 40%`). |
| **2** | **Koyu Modern Karbon Tema & Faz 1 İzolasyonu** | `APP_VERSION = 'v0.8.0'`. | `<meta name="theme-color" content="#0D0F13" />`. `tokens.css`'e `--carbon-*` ekle; mevcut `:root` oyun içi tokenlarını (`--bg-*`, `--pixel-*`, `--hud-*`) **değiştirme**. Tüm yeni menü/lobi kurallarını `.carbon-shell` altında izole et; `.game-stage` sıfır etki. |
| **3** | **Ana Sayfa, `"Nasıl Oynanır"` Karbon Modalı & Menü Modalları / `RoomPage`** | Oda/Hızlı Maç/canlı çevrimiçi sayaç olayları değişmez. | Nefes alan 2 sütunlu karbon Ana Sayfa (`align-items: start`); üst çubukta `breakshooter v0.8.0`, `Bağlı · X ms`, `{onlineCount} çevrimiçi`, **`"Nasıl Oynanır"`** butonu (`.btn-how-to-play`), ses ikonu. Sabit `HowToPlayCard` yerine karbon `HowToPlayModal` (9 kontrol + 6 kısayol tam). `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal` ve `RoomPage` yükleme/hata kartı karbon stilde birleşir. |
| **4** | **Bekleme Lobisi (`WaitingLobbyView`)** | Lobi rol/kick/sohbet/başlatma olayları değişmez. | `.carbon-shell--lobby` sakin koyu 3D AVM perdesi, `3px` kırmızı/gri/mavi üst aksanlı buzlu takım sütunları, keskin karbon oyuncu kartları, sağda derin karbon Lobi Sohbeti, altta Format/Bitiş + güçlü `#DA463E` `Maçı Başlat` komut çubuğu. |
| **5** | **Cephanelik Silah Kartları (`WeaponCardGrid`)** | `WEAPON_LIST` verileri (`Beretta DT11 6/30`, `Sarsılmaz MPT-76 25/125`, `Kwc M11 Uzi 16/12/10 · 32/160`) korunur. | Koyu karbon `#141820` gövde, `#0B0E14` üst bant, `54px` karanlık önizleme vitrini + **`104×39 px` (`8:3`)** `WeaponPixelSprite`, seçili `#DA463E` çerçeve + sol `3px` bant aksanı + `✓ SEÇİLİ` rozeti; `/sn` yok; `Maç içinde yalnızca ölüm ekranında değiştirilebilir` korunur; `DeployOverlay`, `DeathOverlay` (`showHotkeys`) ve Poligon `EscSettingsModal` (`compact`) içinde yüksek kontrastlı ve bozulmasız. |
| **6** | **Korunan `v0.7.4` Oyun İçi Temelleri (Faz 2'ye Bırakıldı)** | Silah dengesi, MPT-76 `moveSpreadRad: 0.01521`, bölgesel hasar, `C` toggle, El Bombası `~17.0 m`, Can İğnesi `+30 HP` aynen korunur. | Oyun içi `MatchHud` (yeşil `+` + çapraz şırınga + `E`, `160×160` nişangah, `40×15`/`32×12` Kill Feed, 4 slot, 4 köşe hasar vinyeti, pixel-art skor tabelası), `TabletTouchControls` (`18×18` şırınga tuşu, `20 px` joystick açıklığı), `DeployOverlay`/`DeathOverlay` dış kabuğu, `EscSettingsModal`, `ScoreboardOverlay`, `MatchEndOverlay` ve Poligon üst barı **değiştirilmez**. |

---

## 3. Teknik Uygulama ve İzolasyon Sözleşmesi (`v0.8.0`)

### 3.1 `shared/` Sürüm ve Korunan Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.8.0' as const;

// Aşağıdaki tüm v0.7.4 oynanış ve silah sabitleri v0.8.0'da DEĞİŞTİRİLMEDEN korunur:
// - WEAPONS.shotgun: 'Beretta DT11', 8×10, 6/30, 1.75/sn, falloff 10–23m (min 0.35), baseSpreadRad 0.058
// - WEAPONS.rifle:   'Sarsılmaz MPT-76', 19/14/11, 25/125, 9.0/sn, baseSpreadRad 0.006, moveSpreadRad 0.01521
// - WEAPONS.smg:     'Kwc M11 Uzi', 16/12/10, 32/160, 11.4/sn
// - PISTOL_CONFIG:   'Tisaş M1911' (shortName 'M1911'), 16/12/10, 7/21, 4.5/sn
// - GRENADE_CONFIG:  maxCarry 1, throwSpeed 24.5, throwUpwardBoost 4.1 (~17.0m), maxDamage 30
// - HEAL_INJECTOR_CONFIG: maxCarry 1, healAmount 30, useDurationMs 600, poligonResetDelayMs 2000
```

### 3.2 Statik 3D AVM Hero Görseli Üretim Sözleşmesi (`frontend/public/avm-hero-bg.webp`)

- **Kaynak**: Doğrudan projenin kendi `buildAvmMapScene(atlas, AVM_MAP_COLLIDERS)` + `TextureAtlas` çıktısı kullanılır (`THREE.NearestFilter`, mipmap kapalı).
- **Kamera & Atmosfer**: `PerspectiveCamera(62, 16 / 9, 0.1, 90)`, `position.set(-5.8, 3.15, -13.2)`, `lookAt(3.4, 1.35, 3.2)`, `scene.background = 0x0b0e14`, `scene.fog = new THREE.Fog(0x0d1018, 12, 42)`, `ACESFilmicToneMapping` (`exposure: 0.92`) ve `DESIGN_SYSTEM.md §2.3 A` içindeki 5 ışıklı taktik aydınlatma.
- **Paketleme**: `1920×1080` WebP (`q = 82–86`, `<= 180 KB`), `frontend/public/avm-hero-bg.webp` olarak statik servis edilir; ana sayfa/lobi açılışında Three.js/WebGL başlatılmaz.

### 3.3 İstemci Dosya ve CSS İzolasyon Haritası (`frontend/`)

- **`frontend/index.html`**: `<meta name="theme-color" content="#0D0F13" />`.
- **`frontend/src/styles/tokens.css`**: Mevcut `:root` blokları aynen kalır; sonuna `DESIGN_SYSTEM.md §2.4` `--carbon-*` bloğu eklenir.
- **`frontend/src/styles/global.css`**:
  - `html, body, #root` temel arka planı `var(--carbon-bg-base)` (`#0D0F13`) yapılır (`.game-stage` kendi `var(--bg-canvas-void)` tam ekran sabit kabuğuna sahiptir).
  - Tüm yeni karbon tema kuralları `.carbon-shell` (`.carbon-shell--home`, `.carbon-shell--lobby`, `.carbon-shell--room`) ve `.carbon-scene-bg` / `.carbon-scene-img` / `.carbon-scene-scrim` altında kapsamlanır.
  - `.carbon-shell .modal-backdrop` & `.carbon-shell .modal-card` (veya `Modal` `variant="carbon"`) karbon modal stilini uygular; `.game-stage .modal-card` (`EscSettingsModal`) ve `.combat-overlay-card` (`DeployOverlay` / `DeathOverlay`) eski `:root` stilleriyle **değişmeden** kalır.
  - `.weapon-card` ailesi `DESIGN_SYSTEM.md §4.1` cephanelik CSS'ine geçer; normal kartlarda `WeaponPixelSprite width={104} height={39}` (`54px` vitrin), `compact` kartlarda vitrin gizli ve tek satır istatistik korunur.
- **`frontend/src/components/Icons.tsx`**: `HelpCircleIcon` (`14×14`, `?` çemberi) eklenir.
- **`frontend/src/components/HowToPlayCard.tsx` / `HowToPlayModal.tsx`**: Sabit kart ana sayfadan kaldırılır; `<Modal variant="carbon" size="wide" title="Nasıl Oynanır" ...>` içinde 9 kontrol + 6 kısayol eksiksiz sunulur (`Esc`, backdrop, `×`, `Anladım` ile kapanır; odak tetikleyiciye döner).
- **`frontend/src/pages/HomePage.tsx`**, **`WaitingLobbyView.tsx`**, **`RoomPage.tsx`**: Kök kapsayıcılar `.app-shell carbon-shell carbon-shell--home | --lobby | --room` olur; içlerine ortak `<div className="carbon-scene-bg" aria-hidden="true">` (`/avm-hero-bg.webp` + `.carbon-scene-scrim`) eklenir.

---

## 4. `v0.8.0` (Faz 1) Somut Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v0.8.0'`; paket sürümleri `0.8.0`; `index.html` içinde `<meta name="theme-color" content="#0D0F13" />` bulunur.
- Tüm aktif arayüzde ve dosyalarda **`Kwc M11 Uzi`** yazımı tutarlıdır; eski büyük harfli kısaltma kalmaz.

### B. Gerçek 3D AVM Statik Arka Plan & Performans (`v0.8.0` #1)
- `frontend/public/avm-hero-bg.webp` mevcuttur, çözünürlüğü **`1920×1080`**, dosya boyutu **`<= 180 KB`** sınırındadır ve gerçek AVM haritasının atrium fıskiyesi, mağaza cepheleri ve taktik koridor derinliğini duvar/kolon kırpılması olmadan gösterir.
- Ana Sayfa (`/`), Bekleme Lobisi (`/room/:code` waiting) ve Oda Geçiş ekranında **hiçbir `<canvas>` / canlı WebGL bağlamı oluşturulmaz**; arka plan statik görsel + CSS vinyet katmanı ile anında boyanır.

### C. Koyu Modern Karbon Tema, Kontrast & Akışlar (`v0.8.0` #2, #3, #4)
- **Ana Sayfa (`/`)**: Sıcak kahve-gri `#484141` zemin yerine derin karbon `#0D0F13` + 3D AVM arka plan görünür; sağ alt alanda sahnenin nefes aldığı doğrulanır; sabit `HowToPlayCard` sayfada inline **bulunmaz**.
- **Üst Çubuk & `HowToPlayModal`**: `.top-header-right` içinde `Bağlı · X ms`, `{onlineCount} çevrimiçi`, **`"Nasıl Oynanır"`** butonu ve ses ikonu bulunur. `"Nasıl Oynanır"` tıklandığında karbon `HowToPlayModal` açılır; 9 kontrol (`W/A/S/D`, `Shift -%30`, `Space`, `C aç/kapa · Ctrl basılı tut`, `Sol Tık · Her doğuşta 1 el bombası`, `Sağ Tık 1.10x–1.25x · -%20`, `Scroll`, `R`, `Can İğnesi [E] +30 HP · Her doğuşta 1 kez`) ve 6 kısayol (`1–4`, `Q`, `Tab`, `F`, `M`, `Esc`) eksiksiz görünür; `×`, `Anladım`, backdrop veya `Esc` ile temiz kapanır.
- **Menü Modalları & `RoomPage`**: `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal` ve `RoomPage` yükleme/hata kartı aynı koyu karbon stilde (`#141820` + `2px #DA463E` üst çizgi, keskin köşeler) açılır.
- **Bekleme Lobisi (`WaitingLobbyView`)**: 3D AVM sakin koyu perde arkasında Kırmızı (`#DA463E`) / İzleyici / Mavi (`#3B82F6`) takım sütunları, oyuncu kartları, sağdaki karbon sohbet ve alt komut çubuğu (`Format`, `Bitiş`, `#DA463E` `Maçı Başlat`) net okunurlukla (WCAG AA/AAA) çalışır.
- **Cephanelik Silah Kartları (`WeaponCardGrid`)**: Koyu karbon gövde, `#0B0E14` üst bant, `54px` vitrinde **`104×39 px` (`8:3`)** keskin piksel sprite, seçili `#DA463E` çerçeve + `✓ SEÇİLİ` rozeti; `Beretta DT11 (8×10 · 6/30)`, `Sarsılmaz MPT-76 (19/14/11 · 25/125)`, `Kwc M11 Uzi (Yakın-Orta · Çok Seri · 16/12/10 · 32/160)`; kartlarda `/sn` metni **yoktur**; `Maç içinde yalnızca ölüm ekranında değiştirilebilir` korunur.

### D. Kritik Oyun İçi İzolasyon & Sıfır Regresyon Kapısı (QA PASS Zorunluluğu)
- Canlı maç ve Poligon içinde (`.game-stage`):
  - `MatchHud` (sol alt arkaplansız yeşil `+` + `56/48/40` çapraz şırınga + `E`, `160×160` nişangah, MPT-76 tam hız `~29.9 px` [`29–31 px`], Kill Feed `40×15`/`32×12` silah ikonları, 4 slot, 4 köşe hasar vinyeti, keskin pixel-art üst skor tabelası) **değişmemiştir**.
  - `TabletTouchControls` (`18×18` şırınga tuşu, `20 px` joystick açıklığı), `ScoreboardOverlay`, `MatchEndOverlay` (yan yana Kırmızı/Mavi tablolar) ve Poligon üst barı **değişmemiştir**.
  - `DeployOverlay` & `DeathOverlay` dış `.combat-overlay-card` kabuğu (`#332D2D`) ile `EscSettingsModal` dış `.modal-card` kabuğu (`#3E3737`) **değişmemiştir**; içlerindeki `WeaponCardGrid` (`showHotkeys` ve Poligon `compact`) taşma veya kontrast kaybı olmadan çalışır.

### E. Canlı Tarayıcı Responsive Doğrulaması (`1280×800`, `1024×768`, `390×844`)
- Ana Sayfa, `HowToPlayModal`, `CreateLobbyModal`, Bekleme Lobisi, `RoomPage` ve oyun içi overlay'lerin tamamında `1280×800`, `1024×768` ve `390×844` görünümlerinde **`0 px` yatay taşma** ve **`0` konsol/sayfa hatası** doğrulanır.
