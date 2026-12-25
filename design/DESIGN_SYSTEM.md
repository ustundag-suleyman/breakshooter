# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.8.0`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.8.0'` (hedef paket sürümü `0.8.0`, `<title>breakshooter</title>`, `<meta name="theme-color" content="#0D0F13" />`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi — Faz 1 (`v0.8.0`)**: **Gerçek 3D AVM Sahneli Koyu Modern Karbon FPS Menü, Lobi & Cephanelik Silah Kartları** — Kendi Three.js AVM haritamızdan yakalanmış statik dramatik arka plan (`frontend/public/avm-hero-bg.webp`, `1920×1080`) üzerinde derin karbon (`#0D0F13`) zemin, yarı saydam buzlu karbon paneller (`rgba(17, 20, 27, 0.84–0.88)`), keskin ince kenarlıklar, taktik üst aksan çizgileri, daha keskin köşe yarıçapları (`2–8 px`), parlak `#DA463E` ana vurgu ve net Kırmızı `#DA463E` / Mavi `#3B82F6` takım renkleri.
> **Kritik İzolasyon (`v0.8.0` — "Oyun İçi Katmanlar Sonra")**: Oyun içi HUD (can, arkaplansız küçük yeşil `+` + çapraz şırınga + `E`, `160×160` nişangah, `40×15` / `32×12` Kill Feed, 4 slot, tablet dokunmatik tuşlar), `DeathOverlay` dış kabuğu, `DeployOverlay` dış kabuğu, `EscSettingsModal`, `ScoreboardOverlay`, `MatchEndOverlay` ve Poligon üst barı `v0.8.0`'da **DEĞİŞMEZ** (Faz 2'ye bırakılmıştır). Yalnızca `WeaponCardGrid` yeni modern FPS cephanelik tasarımına geçer ve oyun içi `DeployOverlay` / `DeathOverlay` / Poligon `EscSettingsModal` içinde kontrastlı ve bozulmasız çalışması garanti edilir.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), 3 bölgeli hitbox'a hizalı eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `v0.8.0` Faz 1 onaylanmış kapsamı, bu `design/` belgeleri ve `AGENTS.md` (`v0.8.0`); korunan oyun içi mekanikler için `docs/V0_7_2_SPEC.md` ve `v0.7.4` temelleri.

---

## 1. Tasarım İlkeleri (`v0.8.0` — Faz 1)

1. **Gerçek 3D AVM Haritasından Dramatik Statik Arka Plan (`avm-hero-bg.webp`, `v0.8.0` #1)**: Ana sayfa, Bekleme Lobisi ve Oda Geçiş Ekranı; oyunun kendi Three.js AVM sahnesinden (`buildAvmMapScene` + `TextureAtlas`) yakalanıp `frontend/public/avm-hero-bg.webp` (`1920×1080`, sıkıştırılmış statik görsel) olarak paketlenen yüksek açılı taktik sahneyi kullanır. Canlı WebGL/dönen 3D menü arka planı **kullanılmaz**; anında boyanır, sıfır GPU yükü üretir ve üstündeki çok katmanlı koyu karbon vinyet/perde ile hem sahneyi hissettirir hem WCAG 2.1 AA/AAA okunurluğunu garanti eder.
2. **Koyu Modern Karbon Tema & Kritik Faz 1 İzolasyonu (`v0.8.0` #2)**: Menü ve lobi katmanı sıcak kahve-gri (`#484141`) zeminden modern koyu karbon/kömür tonlarına (`#0D0F13` / `#141820` / `#1B202B`, keskin `2–8 px` köşeler, taktik üst vurgu şeritleri) geçerken `#DA463E` kırmızı marka vurgusu ve `#DA463E` / `#3B82F6` takım renkleri netleştirilir. Yeni `--carbon-*` tokenları yalnızca `.carbon-shell` kapsamındaki menü/lobi/menü-modal ekranlarına uygulanır; `.game-stage` içindeki mevcut `:root` oyun içi tokenları (`--bg-primary`, `--bg-surface`, `--bg-elevated`, `--pixel-*`, `--hud-*`) **değiştirilmez**.
3. **Nefes Alan Ana Ekran & Üst Çubuktan Açılan "Nasıl Oynanır" Karbon Modalı (`v0.8.0` #3)**: `HowToPlayCard` ana sayfa sağ sütunundan kaldırılarak üst çubuktaki `"Nasıl Oynanır"` butonundan açılan karbon modal pencereye (`HowToPlayModal`) taşınır. Böylece `1280×800` ve `1024×768` ekranlarda arka plandaki 3D AVM sahnesi genişçe nefes alır; tüm kontrol ve kısayol bilgileri (`W/A/S/D`, `Shift`, `Space`, `C/Ctrl`, `Sol/Sağ Tık`, `Scroll`, `R`, `E Can İğnesi +30 HP`, `1–4`, `Q`, `Tab`, `F`, `M`, `Esc`) eksiksiz korunur. `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal` ve `RoomPage` yükleme/hata kartı aynı karbon taktik dile uyum sağlar.
4. **Bekleme Lobisi & Modern FPS Cephanelik Silah Kartları (`WeaponCardGrid`, `v0.8.0` #4)**: Bekleme Lobisi aynı 3D AVM sahnesi üzerinde daha sakin bir koyu karbon perdeyle takım sütunlarını, keskin oyuncu kartlarını, sohbeti ve alt komut çubuğunu sunar. `WeaponCardGrid` koyu karbon gövde, net `#0B0E14` silah tipi üst bandı, büyütülmüş **`104×39 px` (`8:3`)** piksel silah önizleme vitrini, seçili durumda keskin `#DA463E` çerçeve/aksan ve `✓ SEÇİLİ` rozetiyle cephanelik/loadout hissi verir; kartlarda `/sn` metni yoktur, `Maç içinde yalnızca ölüm ekranında değiştirilebilir` korunur ve `DeployOverlay` / `DeathOverlay` / Poligon `EscSettingsModal` içinde kontrastlı çalışır.
5. **Korunan `v0.7.4` Oyun İçi Temelleri (Faz 2'ye Kadar Değişmez)**: `Sarsılmaz MPT-76` (`19/14/11`, `25/125`, `9.0/sn`, `moveSpreadRad: 0.01521`, tam hız `~29.9 px` / `160×160` SVG tuval), `Beretta DT11` (`8×10`, `1.75/sn`, `6/30`, `10–23 m`), `Kwc M11 Uzi` (`16/12/10`, `32/160`, `Yakın-Orta · Çok Seri`), `Tisaş M1911` (`16/12/10`, `7/21`), El Bombası (`~17.0 m` ilk düşüş, her doğuşta `1`), arkaplansız küçük yeşil `+` + 45° çapraz şırınga + `E` (`+30 HP`, `600 ms`), büyütülmüş Kill Feed silah ikonları (`40×15` / `32×12`), `C` toggle + `Shift` `-%30`, 4 köşe hasar vinyeti, keskin `0px` pixel-art skor tabelaları ve yan yana takım tablolu Maç Sonu aynen korunur.

---

## 2. Faz 1 Koyu Modern Karbon Tema, 3D AVM Hero Arka Plan ve İzolasyon Sistemi (`v0.8.0`)

### 2.1 Koyu Modern Karbon Menü/Lobi Tokenları (`--carbon-*` — `tokens.css` & `index.html`)

`<meta name="theme-color" content="#0D0F13" />` olarak güncellenir. Aşağıdaki tüm renk kontrast oranları WCAG 2.1 formülüyle doğrulanmıştır:

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım (`.carbon-shell` Kapsamı) |
| :--- | :--- | :--- | :--- |
| `--carbon-bg-base` | `#0D0F13` | — | `html, body, #root` temel koyu karbon zemin, `<meta name="theme-color">`, görsel yüklenmeden önceki fallback zemin |
| `--carbon-bg-deep` | `#090B0F` | `#F3F5F8` ile **`17.69:1` (AAA)** | Form input dolguları, segmented rayı, oda kodu kutusu, sohbet mesaj kuyusu, silah kartı üst bandı (`#0B0E14`) |
| `--carbon-surface` | `rgba(17, 20, 27, 0.84)` | Efektif `#141820` üstünde metin **`16.28:1`** | Ana sayfa buzlu karbon panelleri (`.identity-card`, `.rooms-panel`) + `backdrop-filter: blur(12px)` |
| `--carbon-surface-lobby` | `rgba(17, 20, 27, 0.88)` | Efektif `#141820` üstünde metin **`16.28:1`** | Bekleme lobisi takım sütunları, silah seçim şeridi, sohbet paneli + `backdrop-filter: blur(12px)` |
| `--carbon-surface-solid` | `rgba(18, 22, 30, 0.96)` (`#141820`) | `#F3F5F8` **`16.28:1`**, `#C1C8D4` **`10.56:1`**, `#919BAA` **`6.33:1`** | Menü modalları (`HowToPlayModal`, `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal`) ve `RoomPage` durum/hata kartı |
| `--carbon-elevated` | `#1B202B` | `#F3F5F8` **`14.93:1`**, `#C1C8D4` **`9.69:1`**, `#919BAA` **`5.80:1`** | Hızlı Maç taktik kutusu, oda satırları, lobi oyuncu kartları, `HowToPlayModal` kontrol kartları |
| `--carbon-elevated-hover` | `#232937` | — | Hover edilmiş oda satırı ve ikincil kartlar |
| `--carbon-interactive` | `#222834` | `#F3F5F8` **`13.53:1` (AAA)**; `#FF9A94` **`7.25:1` (AAA)** | İkincil butonlar, `.badge-online`, `.btn-how-to-play`, `.icon-btn`, `<kbd>` tuş kapları |
| `--carbon-interactive-active` | `#2B3242` | — | Basılı/aktif ikincil düğmeler |
| `--carbon-header-bg` | `rgba(11, 13, 18, 0.86)` | — | Yapışkan üst çubuk (`.top-header`, `.lobby-header`) ve alt komut çubuğu (`.lobby-footer`, `0.92`) + `blur(14px)` |
| `--carbon-backdrop` | `rgba(7, 9, 13, 0.78)` | — | Menü/lobi modalları arka plan karartması + `blur(8px)` |
| `--carbon-border-subtle` | `rgba(226, 232, 240, 0.08)` | — | İç panel ayırıcıları, satır bölme çizgileri |
| `--carbon-border-default` | `rgba(226, 232, 240, 0.14)` | — | Keskin dış panel, modal, buton ve input kenarlığı (`1px solid`) |
| `--carbon-border-strong` | `rgba(226, 232, 240, 0.28)` | — | Hover ve odak kenarlığı |
| `--carbon-border-accent` | `rgba(218, 70, 62, 0.64)` | — | Taktik kırmızı vurgu çerçevesi (Hızlı Maç, seçili kart, kendi satırın) |
| `--carbon-text-primary` | `#F3F5F8` | `#0D0F13` **`17.56:1`**, `#141820` **`16.28:1`** (AAA) | Başlıklar, oda/oyuncu/silah adları, birincil etiketler |
| `--carbon-text-secondary` | `#C1C8D4` | `#141820` **`10.56:1`**, `#1B202B` **`9.69:1`** (AAA) | Alt başlıklar, açıklamalar, silah rolü ve bant tipi |
| `--carbon-text-muted` | `#919BAA` | `#141820` **`6.33:1`**, `#1B202B` **`5.80:1`** (AA+) | Placeholder, ipuçları, üst eyebrow etiketleri, ping/kod ikincil metinleri |
| `--carbon-accent` / `hover` / `active` | `#DA463E` / `#C83B33` / `#B52F28` | `#FFFFFF` ile `4.26:1` (AA Büyük) / **`5.09:1`** / **`6.17:1`** | Birincil CTA butonları (`Hızlı Maç`, `Maçı Başlat`, `Katıl`, `Lobi Oluştur`), üst taktik aksan çizgileri |
| `--carbon-accent-text` | `#FF9A94` | `#0D0F13` **`9.41:1`**, `#141820` **`8.72:1`**, `#222834` **`7.25:1`** (AAA) | `v0.8.0` sürüm rozeti, `.badge-online-icon`, `(Sen)` etiketi, seçili silah başlığı |
| `--carbon-team-red` / `text` | `#DA463E` / `#FF9A94` | `#141820` **`8.72:1`** (AAA) | Lobi Kırmızı Takım üst şeridi (`3px`), kare rozet, başlık ve sohbet adı |
| `--carbon-team-blue` / `text` | `#3B82F6` / `#93C5FD` | `#141820` **`9.86:1`**, `#1B202B` **`9.04:1`** (AAA) | Lobi Mavi Takım üst şeridi (`3px`), kare rozet, başlık ve sohbet adı |
| `--carbon-radius-xs / sm / md / lg` | **`2px / 4px / 6px / 8px`** | — | Daha keskin modern FPS taktik köşe geometrisi (eski yuvarlak `14px/18px` yerine) |
| `--carbon-shadow-panel` | `0 12px 32px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.05)` | — | Buzlu karbon panellerin keskin üst kenar parlaması ve derinlik gölgesi |
| `--carbon-shadow-modal` | `0 24px 64px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)` | — | Karbon menü modalları derinlik gölgesi |

### 2.2 Kritik İzolasyon Sözleşmesi (`.carbon-shell` vs `.game-stage` — `v0.8.0` Faz 1)

`v0.8.0`'da oyun içi katmanların tek piksel dahi değişmemesi için **sıkı CSS kapsam izolasyonu** zorunludur:

| Alan / Bileşen | `v0.8.0` Kapsam Durumu | Uygulama / İzolasyon Kuralı |
| :--- | :---: | :--- |
| **`HomePage`**, **`WaitingLobbyView`**, **`RoomPage` (yükleme/hata)** | **GÜNCELLENİR (Karbon)** | Kök kapsayıcı `<div className="app-shell carbon-shell carbon-shell--home \| --lobby \| --room">` alır; tüm menü/lobi stilleri `.carbon-shell` altında `--carbon-*` tokenlarını kullanır. |
| **`HowToPlayModal`**, **`CreateLobbyModal`**, **`PasswordPromptModal`**, **`QuickNicknameModal`** | **GÜNCELLENİR (Karbon)** | `HomePage` ve `RoomPage` içinde `.carbon-shell` altında render edilirler (ek güvence olarak `Modal` `variant="carbon"` prop'u veya `.carbon-shell .modal-backdrop / .modal-card` seçicisiyle izole edilir). |
| **`WeaponCardGrid`** (Silah Kartları) | **GÜNCELLENİR (Cephanelik)** | Modern FPS koyu karbon cephanelik kartlarına geçer (§4.1.1); hem `WaitingLobbyView` hem de korunan `DeployOverlay` / `DeathOverlay` / Poligon `EscSettingsModal` içinde kontrastlı ve taşmasız çalışır. |
| **`MatchHud`** (can, yeşil `+` + çapraz şırınga + `E`, `160×160` nişangah, `40×15`/`32×12` Kill Feed, 4 slot, 4 köşe hasar vinyeti, üst skor tabelası) | **DEĞİŞMEZ (Faz 2)** | `.game-stage` altında kalır; mevcut `:root` `--pixel-*`, `--hud-*`, `--bg-glass` değerleri aynen korunur. |
| **`TabletTouchControls`** (joystick, sağ alt `İğne` tuşu, 4 slot, ATEŞ) | **DEĞİŞMEZ (Faz 2)** | `.game-stage` altında mevcut konumu ve ölçüleriyle aynen korunur (`PixelSyringeGlyph size={18}`). |
| **`DeployOverlay`**, **`DeathOverlay`** dış kabuğu (`.combat-overlay`, `.combat-overlay-card`) | **DEĞİŞMEZ (Faz 2)** | `:root` `--bg-surface: #332D2D` ve `--bg-backdrop: rgba(24, 20, 20, 0.78)` değiştirilmediği için kabuk olduğu gibi kalır; yalnızca içindeki `WeaponCardGrid` yeni cephanelik stilini taşır. |
| **`EscSettingsModal`** (`.game-stage .modal-card`), **`ScoreboardOverlay`**, **`MatchEndOverlay`**, **Poligon üst barı** | **DEĞİŞMEZ (Faz 2)** | `:root` `--bg-elevated: #3E3737`, `--bg-inset: #262121`, `--pixel-*` ve `.modal-card` temel kuralları değiştirilmediğinden tek piksel etkilenmez. |

> **Geliştirici Kuralı**: `:root` içindeki eski `--bg-primary`, `--bg-surface`, `--bg-elevated`, `--bg-inset`, `--bg-interactive`, `--bg-glass`, `--bg-backdrop`, `--pixel-*` ve `--hud-*` değişkenlerinin değerleri **değiştirilmez**. Karbon renkler yalnızca yeni `--carbon-*` tokenlarıyla ve `.carbon-shell` (artı `WeaponCardGrid`) seçicileriyle uygulanır. `html, body, #root` zemini `--carbon-bg-base` (`#0D0F13`) olur; `.game-stage` zaten `position: fixed; inset: 0; background: var(--bg-canvas-void)` kullandığı için oyun sahnesine sızmaz.

### 2.3 Gerçek 3D AVM Haritasından Dramatik Arka Plan Görseli (`frontend/public/avm-hero-bg.webp`, `v0.8.0` #1)

Menü ve lobi ekranlarında canlı WebGL veya dönen 3D arka plan **çalıştırılmaz**. Bunun yerine oyunun gerçek 3D AVM sahnesi (`buildAvmMapScene(atlas, AVM_MAP_COLLIDERS)` + `TextureAtlas`) tek seferlik yakalanıp **`frontend/public/avm-hero-bg.webp`** statik görseli olarak paketlenir:

#### A. Three.js Sahne Yakalama Parametreleri (`AVM_MAP_SPEC.md` Koordinatlarına %100 Uyumlu)

| Parametre | Kesin Değer | Kompozisyon ve Çakışmasızlık Gerekçesi |
| :--- | :--- | :--- |
| **Çıktı Dosyası & Boyut** | `frontend/public/avm-hero-bg.webp` · **`1920×1080` (`16:9`)** | `devicePixelRatio = 1`, WebP kalite `82–86`, hedef boyut **`<= 180 KB`** (keskin pixel-art dokuları bozmadan anlık açılış). |
| **Kamera Konumu (`position`)** | **`(-5.8, 3.15, -13.2)`** | `AVM_MAP_SPEC.md §5` 58 AABB kutusunun tamamından en az **`1.8 m`** açıkta (kuzey-batı atrium üst çaprazı; sıfır duvar/kolon kesişmesi). |
| **Bakış Hedefi (`lookAt`)** | **`(3.4, 1.35, 3.2)`** | Pitch `≈ -5.5°` (dramatik hafif yüksek taktik açı); hem AVM karo zemini hem tavan LED ızgarası perspektif derinliği birlikte görünür. |
| **Kamera Optiği** | **`PerspectiveCamera(62, 16 / 9, 0.1, 90)`** | `62°` dikey FOV (yatay `~93.8°`): bozucu balık gözü olmadan geniş mimari sinematik FPS derinliği. |
| **Kare Kompozisyonu** | • **Sağ-Orta Odak (`~55% X, ~56% Y`)**: Merkezi AVM Fıskiyesi (`atrium_fountain_base` + parlayan mavi `atrium_fountain_spire`) — Ana Sayfa sol panelinin sağındaki nefes alan boşlukta doğrudan parlar.<br>• **Ön Plan**: Kuzey orta yeşil çiçeklik (`atrium_planter_c_n`) ve ahşap bank (`atrium_bench_w_n`).<br>• **Sol / Orta-Derinlik**: Doğu Yemek Katı sıcak altın cepheleri, servis barı açıklığı ve `6.0 m` taşıyıcı kolonlar (`div_e_*`, `food_col_*`).<br>• **Sağ Çerçeve**: Batı Mağaza Koridoru turkuaz & mercan vitrin cepheleri (`div_w_counter_n`, `div_w_inner_n`, `div_w_outer_s`) ve taktik geçit derinliği.<br>• **Üst / Arka Plan**: Perspektifle birleşen parlak camgöbeği-beyaz tavan LED panelleri (`mall_ceiling_grid`) ve uzak güney geçit silueti. | Gerçek oyun haritası ilk bakışta tanınır; karakter/silah eklenmeden mimari odak temiz kalır. |
| **Renderer & Doku Ayarı** | `antialias: false`, `THREE.NearestFilter` (`TextureAtlas` varsayılanı), `outputColorSpace = THREE.SRGBColorSpace`, **`toneMapping = THREE.ACESFilmicToneMapping`**, **`toneMappingExposure = 0.92`** | Pixel-art dokular bulanıklaşmadan sinematik yüksek kontrastlı karanlık tona oturur. |
| **Atmosferik Sis & Arka Plan** | `scene.background = new THREE.Color(0x0b0e14)` · **`scene.fog = new THREE.Fog(0x0d1018, 12, 42)`** | Ön/orta plandaki fıskiye ve vitrinler keskin kalırken, uzak güney koridoru koyu karbon atmosferik sise gömülür. |
| **Dramatik Taktik Işık Reçetesi** | 1) `HemisphereLight(0xcbd8ec, 0x1e1b22, 0.72)` — soğuk çelik tavan + koyu kömür zemin yansıması<br>2) `DirectionalLight(0xffead2, 0.92)` konumu `(6, 12, -8)` — atrium fıskiyesi ve mağaza cephelerini yalayan sıcak ana ışık<br>3) `DirectionalLight(0x4b79b8, 0.42)` konumu `(-10, 7, 10)` — uzak koridordan gelen soğuk taktik mavi kontur ışığı<br>4) `PointLight(0xda463e, 1.35, 16, 1.6)` konumu `(-4.5, 4.2, -11.0)` — yakın kuzey geçitte ince `#DA463E` kırmızı marka sıcaklığı<br>5) `PointLight(0x38bdf8, 1.15, 14, 1.6)` konumu `(0.0, 2.6, 0.0)` — merkez fıskiye su kulesinde soğuk camgöbeği parıltı | Çıplak oyun içi gündüz ışığından daha dramatik, modern FPS ana menü atmosferi üretir; koyu karbon panellerle doğal kaynaşır. |

#### B. Koyu Karbon Vinyet/Gradyan Katmanı & Responsive Odak Noktası (`object-position`)

`.carbon-shell` içinde `position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;` taşıyıcısı (`.carbon-scene-bg`) yer alır; üstteki `.top-header`, `.home-main`, `.lobby-header`, `.lobby-content`, `.lobby-footer` katmanları `position: relative; z-index: 1;` ile oturur. Görsel yüklenmeden önce `#0D0F13` temel karbon zemin görünür (sıfır kahverengi/beyaz parlama).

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

/* Ana Sayfa Perdesi: 3D AVM sahnesini orta-sağda nefes aldırırken tam AA/AAA kontrast sağlar */
.carbon-shell--home .carbon-scene-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 46% 38% at 14% 8%, rgba(218, 70, 62, 0.14) 0%, transparent 70%),
    linear-gradient(
      90deg,
      rgba(11, 13, 18, 0.84) 0%,
      rgba(11, 13, 18, 0.56) 38%,
      rgba(11, 13, 18, 0.40) 68%,
      rgba(11, 13, 18, 0.68) 100%
    ),
    linear-gradient(
      180deg,
      rgba(11, 13, 18, 0.72) 0%,
      rgba(11, 13, 18, 0.26) 28%,
      rgba(11, 13, 18, 0.42) 72%,
      rgba(11, 13, 18, 0.86) 100%
    );
}

/* Lobi & Oda Geçiş Perdesi: takım listeleri ve sohbet için daha sakin koyu perde */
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
  .carbon-scene-img {
    object-position: 55% 46%;
  }
}

@media (max-width: 600px) {
  .carbon-scene-img {
    object-position: 54% 40%;
  }
}
```

| Ekran Boyutu | `object-position` | Görsel Odak & Okunurluk Garantisi |
| :--- | :---: | :--- |
| **Masaüstü (`1280×800`)** | **`56% 48%`** | Fıskiye ve AVM atrium derinliği sol panelin sağındaki açık alanda ve yarı saydam `Açık Odalar` camının arkasında net seçilir. |
| **Tablet (`1024×768`)** | **`55% 46%`** | İki sütunlu kompakt ana ekranda merkez koridor ve LED tavan perspektifi dengeli görünür. |
| **Telefon (`390×844`)** | **`54% 40%`** | Dikey yığılmış kartların üst/arkasında fıskiye ve üst vitrin cepheleri kesilmeden seçilir; `0 px` taşma. |

### 2.4 Korunan Oyun İçi Yüzey, Marka, Takım ve Pixel-Art Tokenları (`tokens.css` — Faz 2'ye Kadar Değişmez)

Aşağıdaki oyun içi `:root` yüzey/HUD/pixel tokenları **`.game-stage` için aynen korunur** (değerleri değiştirilmez):

| Token | Değer | Kullanım (Yalnızca Oyun İçi Korunan Katmanlar) |
| :--- | :--- | :--- |
| `--bg-primary` / `--bg-surface` / `--bg-elevated` / `--bg-inset` | `#484141` / `#332D2D` / `#3E3737` / `#262121` | `DeployOverlay` & `DeathOverlay` dış kartı (`.combat-overlay-card`), `EscSettingsModal` (`.game-stage .modal-card`), korunan iç oyun kontrolleri |
| `--bg-weapon-band` / `--bg-canvas-void` | `#171313` / `#1C1818` | `.weapon-type-pill` ve 3D WebGL sahne yükleme boşluğu |
| `--bg-interactive` / `--bg-interactive-active` | `#524A4A` / `#5E5555` | Oyun içi ikincil kontroller (`EscSettingsModal`) |
| `--bg-glass` / `--bg-backdrop` | `rgba(34, 29, 29, 0.84)` / `rgba(24, 20, 20, 0.78)` | Kill Feed, FPS/Ping, sağ üst oyun içi aksiyonlar, tablet kontrol tabanı, oyun içi overlay backdrop |
| `--pixel-border-dark` / `--pixel-panel-bg` / `--pixel-well-bg` | `#120E0E` / `#2B2525` / `#191414` | Oyun içi pixel-art skor tabelası, Poligon barı, `Tab` skor tablosu ve Maç Sonu MVP ekranı |
| `--pixel-bevel-light` / `--pixel-bevel-shadow` | `rgba(250, 247, 245, 0.14)` / `rgba(12, 9, 9, 0.74)` | Pixel-art iç üst-sol / alt-sağ `2px` bevel kenarları |
| `--pixel-shadow-hard` / `--pixel-shadow-modal` | `0 4px 0 rgba(14,10,10,0.88)` / `0 6px 0 ...` | Üst skor tabelası, Poligon barı, `Tab` ve Maç Sonu sert piksel gölgeleri |
| `--accent-primary` / `--accent-hover` / `--accent-active` / `--accent-text` | `#DA463E` / `#C83B33` / `#B8312A` / `#FF9A94` | Ana marka vurgusu (`4.26:1` / `5.09:1` / `5.98:1` / `>= 4.89:1` AA+) |
| `--mvp-gold` / `--hud-headshot-gold` / `--hud-headshot-text` / `--hud-headshot-bg` | `#FBBF24` / `#FBBF24` / `#FDE68A` / `#261E11` | MVP çerçevesi, kafa vuruşu hitmarker, Kill Feed `KAFA` rozeti (`12.8:1` AAA) |
| `--hud-heal-emerald` / `--hud-heal-bright` / `--hud-heal-dark` | `#4ADE80` / `#86EFAC` / `#162E20` | Sol alt arkaplansız yeşil `+` + şırınga serumu, `+30 HP` toast, `HowToPlayModal` Can İğnesi satırı, tablet `.touch-btn-heal.ready` |
| `--hud-damage-corner` / `--hud-damage-corner-mid` / `--hud-damage-edge-glow` | `rgba(232,42,36,0.94)` / `rgba(196,26,22,0.56)` / `rgba(218,36,30,0.44)` | 4 köşe hasar vinyeti (`48% 48%` + `inset 0 0 68px`, merkez `%100` şeffaf) |
| `--team-red` / `--team-red-text` / `--team-blue` / `--team-blue-text` | `#DA463E` / `#FF9A94` / `#3B82F6` / `#8CC4FF` | Oyun içi takım renkleri (skor tabelası, Kill Feed, `Tab`, Maç Sonu) |

> **Kontrast Kuralı**: Koyu arka plan (`#0D0F13`, `#141820`, `#1B202B`, `#332D2D`, `#2B2525`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` **kullanılmaz**; her zaman `--carbon-accent-text` / `--accent-text` (`#FF9A94`, karbon zeminde `>= 7.25:1` AAA) kullanılır.

#### Doğrudan Kullanılabilir `tokens.css` Faz 1 (`v0.8.0`) Ek Bloğu

Mevcut `:root` blokları (tüm `--bg-*`, `--pixel-*`, `--hud-*`, `--team-*`, `--status-*`, `--radius-*` değerleri) korunur ve içine yalnızca yeni **`--carbon-*`** bloğu eklenir:

```css
:root {
  /* === v0.8.0 Faz 1: Koyu Modern Karbon Menü & Lobi Tokenları (.carbon-shell) === */
  --carbon-bg-base: #0D0F13;
  --carbon-bg-deep: #090B0F;
  --carbon-weapon-band: #0B0E14;
  --carbon-weapon-body: #141820;
  --carbon-weapon-hover: #1A202B;
  --carbon-surface: rgba(17, 20, 27, 0.84);
  --carbon-surface-lobby: rgba(17, 20, 27, 0.88);
  --carbon-surface-solid: rgba(18, 22, 30, 0.96);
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

  /* Mevcut :root oyun içi tokenları (--bg-*, --pixel-*, --hud-*, --radius-*) DEĞİŞTİRİLMEDEN korunur. */
}
```

### 2.5 Ana Sayfa Üst Çubuk: Canlı Çevrimiçi Sayaç (`.badge-online`) & "Nasıl Oynanır" Butonu (`.btn-how-to-play`, `v0.8.0` #3)

`.carbon-shell .top-header` yapışkan buzlu karbon çubuktur (`height: 60px; padding: 0 24px; background: var(--carbon-header-bg); border-bottom: 1px solid var(--carbon-border-subtle); backdrop-filter: var(--carbon-blur-header);`). Sağ kümede (`.top-header-right`, `gap: 10px`) soldan sağa şu 4 öğe yer alır:
1. Bağlantı/ping rozeti (`Bağlı · X ms` / `Bağlanıyor...` / `Çevrimdışı`)
2. Canlı çevrimiçi sayaç (`.badge-online`, yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken)
3. **`"Nasıl Oynanır"` modal tetikleyici butonu** (`.btn-how-to-play`, `HelpCircleIcon` `14×14` + `"Nasıl Oynanır"`, `aria-haspopup="dialog"`, `aria-expanded={howToPlayOpen}`)
4. Ses aç/kapa ikonu (`.icon-btn`, `36×36 px`)

```css
.carbon-shell .badge-online {
  background: var(--carbon-interactive);
  color: var(--carbon-text-primary);
  border: 1px solid var(--carbon-border-default);
  border-radius: var(--carbon-radius-sm);
}

.carbon-shell .badge-online-icon {
  color: var(--carbon-accent-text);
  flex-shrink: 0;
}

.carbon-shell .btn-how-to-play {
  height: 32px;
  padding: 0 12px;
  border-radius: var(--carbon-radius-sm);
  background: var(--carbon-interactive);
  color: var(--carbon-text-primary);
  border: 1px solid var(--carbon-border-default);
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: background-color var(--duration-fast), border-color var(--duration-fast);
}

.carbon-shell .btn-how-to-play:hover:not(:disabled) {
  background: var(--carbon-interactive-active);
  border-color: var(--carbon-border-strong);
}

.carbon-shell .btn-how-to-play svg {
  color: var(--carbon-accent-text);
  flex-shrink: 0;
}
```

| Öğe / Ekran | Ölçü & Tasarım Kuralı (`v0.8.0`) |
| :--- | :--- |
| **`UsersIcon` (`.badge-online`)** | `12×12` (`#FF9A94` on `#222834` = `7.25:1` AAA); metin `{onlineCount} çevrimiçi` (`#F3F5F8` on `#222834` = **`13.53:1` AAA**); `title` ve `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`. |
| **`HelpCircleIcon` (`.btn-how-to-play`)** | `14×14` (`viewBox="0 0 24 24"`, `strokeWidth="2"`, `?` dairesi, `#FF9A94`) + tam metin **`Nasıl Oynanır`** (`#F3F5F8` on `#222834` = `13.53:1` AAA). |
| **Masaüstü (`1280×800`) & Tablet (`1024×768`)** | `.top-header` tek satır (`height: 60px`, `padding: 0 24px`, `1024px`'de `0 20px`), `.top-header-right` `gap: 10px` — 4 öğe tek satırda sağa hizalı oturur. |
| **Telefon (`390×844`, `<= 600px`)** | `.top-header`: `height: auto; min-height: 52px; padding: 8px 10px; gap: 6px 8px; flex-wrap: wrap;`. `.brand-wordmark`: `16px`; `.brand-version`: `9.5px`. `.top-header-right`: `gap: 5px; flex-wrap: wrap; justify-content: flex-end; max-width: 100%;`. `.top-header-right .badge`: `height: 24px; padding: 0 7px; font-size: 10.5px;`. `.btn-how-to-play`: `height: 30px; padding: 0 9px; font-size: 11.5px;` (`Nasıl Oynanır` metni kırpılmaz). `.top-header-right .icon-btn`: `30×30px`. `flex-wrap` ile **`0 px` yatay taşma** garanti edilir. |

### 2.6 Karbon Paneller, Menü Modalları (`HowToPlayModal`, `CreateLobbyModal`, `PasswordPromptModal`, `QuickNicknameModal`) ve `RoomPage` Geçiş Kartı (`v0.8.0` #3)

- **Buzlu Karbon Paneller (`.carbon-shell .panel`)**:
  - `background: var(--carbon-surface); border: 1px solid var(--carbon-border-default); border-radius: var(--carbon-radius-lg); box-shadow: var(--carbon-shadow-panel); backdrop-filter: var(--carbon-blur-panel); position: relative; overflow: hidden;`
  - **Taktik Üst Aksan Çizgisi**: `.identity-card` üstünde keskin `2px solid #DA463E` aksan şeridi; `.rooms-panel` üstünde `2px` ince taktik gradyan (`linear-gradient(90deg, #DA463E 0%, rgba(226, 232, 240, 0.22) 26%, transparent 100%)`); `.quick-match-box` içinde `#1B202B` gövde + `border: 1px solid var(--carbon-border-accent)` + `border-left: 3px solid #DA463E` + güçlü `Hızlı Maç` kırmızı CTA (`--carbon-shadow-cta`).
- **Karbon Menü Modalları (`.carbon-shell .modal-backdrop` & `.carbon-shell .modal-card` / `.modal-card.carbon-modal`)**:
  - `backdrop`: `background: var(--carbon-backdrop); backdrop-filter: blur(8px);`
  - `card`: `background: var(--carbon-surface-solid); border: 1px solid var(--carbon-border-default); border-top: 2px solid var(--carbon-accent); border-radius: var(--carbon-radius-lg); box-shadow: var(--carbon-shadow-modal); max-height: calc(100vh - 32px);`
  - `modal-head`: `border-bottom: 1px solid var(--carbon-border-subtle); background: rgba(11, 13, 18, 0.48);`
  - `modal-body`: `overflow-y: auto;` (küçük ekranlarda kırpılma olmadan iç kaydırma).
  - `modal-foot`: `background: rgba(11, 13, 18, 0.72); border-top: 1px solid var(--carbon-border-subtle);`
- **`HowToPlayModal` (`size="wide"`, `max-width: 640px`)**:
  - Başlık: `Nasıl Oynanır`, sağ üst alt etiket (`headerRight`): `Kontroller ve kısayollar` (`12px`, `--carbon-text-muted`) + `×` kapatma butonu.
  - İçerik: Mevcut `HowToPlayCard` kontrol düzeni (2×4 kontrol ızgarası + tam genişlikli zümrüt `#4ADE80` sol şeritli `Can İğnesi [E]` satırı + alt kısayol şeridi `[1][2][3][4] Slot · [Q] Hızlı Geçiş · [Tab] Skor · [F] Tam Ekran · [M] Ses · [Esc] Menü`) karbon `#1B202B` kutular ve `#222834` keskin `2px` `<kbd>` tuş kaplarıyla sunulur.
  - Alt çubuk: Sağda `Anladım` (`btn btn-primary btn-sm`) kapatma butonu; `Esc` ve backdrop tıklamasıyla kapanır ve odağı `.btn-how-to-play` butonuna geri verir.
- **`RoomPage` Yükleme / Hata Kartı (`.carbon-shell--room`)**:
  - Aynı 3D AVM sakin karbon perdesi üzerinde ortalanmış `max-width: 440px` buzlu karbon panel (`background: var(--carbon-surface-solid); border-top: 2px solid var(--carbon-accent); border-radius: var(--carbon-radius-lg);`), hata durumunda kırmızı uyarı ikonu (`#FF9088`) + `Ana Ekrana Dön` birincil kırmızı CTA; yüklemede `#DA463E` dönen gösterge.

### 2.7 Bekleme Lobisi Karbon Taktik Stili (`WaitingLobbyView`, `v0.8.0` #4)

- **Üst & Alt Komut Çubukları**: `.carbon-shell--lobby .lobby-header` (`background: var(--carbon-header-bg)`, `backdrop-filter: var(--carbon-blur-header)`) ve `.lobby-footer` (`background: var(--carbon-footer-bg)`, `border-top: 1px solid var(--carbon-border-default)`) keskin `4px` `.code-chip`, `6px` butonlar ve güçlü `#DA463E` **`Maçı Başlat`** CTA'sıyla bütünleşir.
- **3 Takım Sütunu (`.carbon-shell--lobby .team-col`)**:
  - Yüzey: `background: var(--carbon-surface-lobby); border: 1px solid var(--carbon-border-default); border-radius: var(--carbon-radius-lg); backdrop-filter: var(--carbon-blur-panel); box-shadow: var(--carbon-shadow-panel);`
  - Üst takım aksan şeridi (`.team-col-bar`): `height: 3px` — Kırmızı `#DA463E`, İzleyici `#7C8698`, Mavi `#3B82F6`; başlık arkasında ince dikey takım renk yıkanması (`rgba(218,70,62,0.12)` / `rgba(59,130,246,0.12)` → `transparent`).
  - Oyuncu kartları (`.player-row`): `background: var(--carbon-elevated); border: 1px solid var(--carbon-border-subtle); border-radius: var(--carbon-radius-md);`; yerel oyuncu (`.is-self`) `border-color: var(--carbon-border-accent); border-left: 3px solid var(--carbon-accent); background: linear-gradient(90deg, rgba(218,70,62,0.16), var(--carbon-elevated) 55%);`.
  - Boş slotlar (`.empty-slot`): `border-radius: var(--carbon-radius-md); background: rgba(9, 11, 15, 0.36); border: 1px dashed var(--carbon-border-default); color: var(--carbon-text-muted);`.
- **Lobi Sohbeti (`.carbon-shell--lobby .lobby-chat`)**:
  - Dış kart `var(--carbon-surface-lobby)` + `blur(12px)`, mesaj kuyusu (`.chat-messages`) `rgba(9, 11, 15, 0.72)` derin karbon; gönderen renkleri Kırmızı `#FF9A94`, Mavi `#93C5FD`, İzleyici `#C1C8D4`, sistem `#67CEFF`.

---

## 3. Oyun İçi Pixel-Art Skor Tabelası & Skor Tabloları (`v0.4–v0.7.4` — `v0.8.0` Faz 1'de Korunur / Değişmez)

### 3.1 Üst Orta Canlı Skor Tabelası (`.hud-score-capsule`)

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

- **`.hud-overtime-banner`**: `border-radius: 0`, arka plan `#221B16`, `border: 2px solid #FBBF24`, `box-shadow: 0 0 0 2px #120E0E, 0 4px 0 rgba(14,10,10,0.90), 0 0 24px rgba(251,191,36,0.34)`.
- **Poligon Üst Barı (`.hud-poligon-capsule`)**:
  - `border-radius: 0`, arka plan `#2B2525`, `border: 2px solid #120E0E`, `border-top: 3px solid #67CEFF`, `box-shadow: inset 2px 2px 0 rgba(103,206,255,0.16), inset -2px -2px 0 var(--pixel-bevel-shadow), var(--pixel-shadow-hard)`.
  - İçindeki silah/ekipman düğmeleri (`.hud-poligon-weapon-pill`): `border-radius: 0`, `border: 2px solid #120E0E`, `background: #191414`, `box-shadow: inset 1px 1px 0 rgba(250,247,245,0.10), var(--pixel-shadow-btn)`; aktif düğme `background: rgba(218,70,62,0.26)`, `border-color: #DA463E`, `color: #FAF7F5`.
  - Poligon üst barında **`6` düğme** yer alır: `[1] Beretta DT11`, `[2] Sarsılmaz MPT-76`, `[3] Kwc M11 Uzi`, `[4] M1911`, `[5] Bıçak`, `[6] Bomba ×1` (tükenince `Bomba ×0` sönük + `disabled`; patlama tamamlanınca ×1 yeniden hazır, geri sayım yok). Tooltip birebir: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`.
- **Tablet Skor Tuşu (`.hud-tablet-score-btn`)**: Üst orta tabelanın sağında durduğu için aynı keskin `border-radius: 0`, `border: 2px solid #120E0E`, `background: #2B2525`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), var(--pixel-shadow-hard)` dilinde hizalanır.

### 3.2 Oyun İçi `Tab` Skor Tablosu (`ScoreboardOverlay` — `.scoreboard-card`)

| Öğe | CSS / Tasarım Kuralı |
| :--- | :--- |
| **Dış Kart (`.scoreboard-card`)** | `max-width: 820px`, `border-radius: 0`, `background: rgba(43, 37, 37, 0.96)`, `border: 2px solid #120E0E`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), inset -2px -2px 0 var(--pixel-bevel-shadow), var(--pixel-shadow-modal)`. |
| **Üst Şerit (`.scoreboard-head`)** | `background: #191414`, `border-bottom: 2px solid #120E0E`, `padding: 11px 16px`. Sol oda adı/format/koşul (`--font-display 700 13.5px` `#FAF7F5`); sağ süre/hedef rakamı `--font-pixel 14px` `#FAF7F5` (`SON VURUŞ` için `--font-display 800` `#FBBF24`). |
| **Takım Sütunu (`.scoreboard-team`)** | İki sütun arasında `2px solid #120E0E` dikey piksel duvar. Her takım başlığının üstünde `3px` renk şeridi (`#DA463E` / `#3B82F6`). Başlık: `10×10px` kare piksel rozet + `KIRMIZI TAKIM` / `MAVİ TAKIM` (`--font-display 800 13.5px`) + sağda **`--font-pixel 22px 700`** skor (`--hud-shadow-pixel`). |
| **Canlı / Ölü Piksel Simgesi** | Eski yuvarlak `●` kaldırılır → Canlı: `8×8px` keskin kare piksel kutu (`■`, `border-radius: 0`, `#4ADE80`, `border: 1px solid #120E0E`); Ölü: keskin piksel `✕` (`#FF9088`, `--font-pixel 11px`). |
| **Satırlar & Sütunlar** | 5 sütun: `Oyuncu`, `K`, `D`, `Hasar`, `Ping`. Başlık alt çizgisi `2px solid #120E0E`, satır ayırıcısı `1px solid rgba(250,247,245,0.08)`, çift satırlarda `--pixel-row-alt`. `(Sen)` satırı: `rgba(218,70,62,0.18)` dolgu + `inset 4px 0 0 #DA463E`. |

### 3.3 Maç Sonu Ayrı Yan Yana Takım Tabloları & MVP Ekranı (`MatchEndOverlay` — `.modal-card.match-end`, `v0.7` #5)

Tek birleşik 8 sütunlu genel tablo `v0.7`'de kaldırılır; üstteki Kazanan Takım Banner + Altın Piksel MVP Kartı korunurken, altta **Kırmızı Takım** (sol) ve **Mavi Takım** (sağ) için ayrı iki keskin pixel-art 7 sütunlu tablo yan yana yerleştirilir:

| Öğe | CSS / Tasarım Kuralı |
| :--- | :--- |
| **Dış Modal (`.modal-card.match-end`)** | **`max-width: 960px`**, **`width: min(960px, calc(100vw - 24px))`**, `border-radius: 0`, `background: var(--pixel-panel-bg)`, `border: 2px solid #120E0E`, `border-top: 4px solid var(--team-red / --team-blue)`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), inset -2px -2px 0 var(--pixel-bevel-shadow), var(--pixel-shadow-modal)`. |
| **Kazanan Bandı & Skor** | Kazanan başlığı (`--font-display 800 24px`, `20px` tel), varsa `SON VURUŞ İLE ZAFER` keskin `0px` piksel rozeti (`#FBBF24`), skor çizgisi (`25 — 19`) **`--font-pixel 36px 700`** (`26px` tel) + `--hud-shadow-pixel`. |
| **Altın Piksel MVP Kartı (`.match-end-mvp-card`)** | `border-radius: 0`, `border: 2px solid #FBBF24`, `border-left: 6px solid #FBBF24`, `background: linear-gradient(135deg, rgba(251,191,36,0.18) 0%, #241F1F 58%, rgba(218,70,62,0.10) 100%)`, `box-shadow: 0 0 0 2px #120E0E, 0 4px 0 rgba(14,10,10,0.90)`. |
| **Pixel Taç SVG (`14×12`, `crispEdges`)** | 3 uç `(1,2,2,2)`, `(6,1,2,3)`, `(11,2,2,2)` `#FDE68A`; gövde `(1,4,12,5)` `#FBBF24`; taban `(2,9,10,2)` `#D97706`; merkez yakut piksel `(6,6,2,2)` `#DA463E`. |
| **MVP Metrik Kutuları (`.mvp-metric`)** | 4 keskin kutu (`border-radius: 0`, `#191414`, `border: 2px solid #120E0E`, `inset 1px 1px 0 rgba(250,247,245,0.08)`): `ÖLDÜRME` (`#FDE68A`), `ÖLME` (`#FAF7F5`), `K/D` (`#4ADE80`/`#D8D0CE`), `HASAR` (`#FF9A94`) — değerler `--font-pixel 16px 700`. |
| **İki Sütunlu Takım Izgarası (`.match-end-teams`)** | `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;`. `< 768px` telefon görünümünde `grid-template-columns: 1fr; gap: 10px;` olarak üst üste istiflenir. |
| **Takım Paneli (`.match-end-team-panel.red` / `.blue`)** | `border-radius: 0`, `background: #191414` (`--pixel-well-bg`), `border: 2px solid #120E0E`, `border-top: 3px solid var(--team-red / --team-blue)`, `box-shadow: inset 2px 2px 0 rgba(0,0,0,0.48)`, `min-width: 0`. Üst başlık (`.match-end-team-head`, `padding: 8px 10px`, `background: #241F1F`, `border-bottom: 2px solid #120E0E`): sol tarafta `10×10px` kare takım piksel rozeti + `KIRMIZI TAKIM` / `MAVİ TAKIM` (`--font-display 800 13px`) + kazanan takımda **`KAZANAN`** mini piksel etiketi (`.match-end-winner-tag`: `border-radius: 0`, `background: #261E11`, `border: 1.5px solid #FBBF24`, `color: #FDE68A`, `font-size: 9.5px`, `padding: 1px 5px`); sağ tarafta takım skoru (`--font-pixel 20px 700`, `--hud-shadow-pixel`). |
| **7 Sütunlu Takım Tablosu (`.match-end-team-table`)** | Takım adı panel başlığında yer aldığı için tekrarlanan `Takım` sütunu kaldırılır. 7 sütun: `#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`. **Sıra Numarası Fontu**: `.scoreboard-table td.num.rank-cell` için `font-family: var(--font-pixel); font-size: 12px; font-weight: 700; color: var(--text-muted);` (`.is-first` `#FBBF24`); her takım kendi içinde backend'in deterministik sıralamasını koruyarak `01`, `02`… numaralanır. `Oyuncu` hücresi (`MVP` keskin `0px` rozet + Host tacı + kullanıcı adı + `(Sen)`), `max-width` + `text-overflow: ellipsis` ile taşmaz. Satır sol şeridi `.is-mvp` `4px #FBBF24`, `.is-self` `4px #DA463E`. |
| **Boş Takım Satırı (`.match-end-empty-row`)** | Bir takımda oyuncu kalmadıysa `<td colSpan={7}>Oyuncu yok</td>` (`text-align: center`, `padding: 18px 8px`, `color: var(--text-muted)`, `font-size: 12.5px`); iki panelin yan yana görsel dengesi bozulmaz. |
| **Responsive Taşmasız Garanti** | `1280×800` ve `1024×768` (`>= 768px`): `960px` modal içinde 2 panel yan yana (`~450px` / panel), 7 kompakt sütun yatay kaydırmasız tek bakışta tam sığar (`0 px` taşma). `390×844` (`< 768px`): `.match-end-mvp-card` dikey + `.mvp-metrics` `2×2` grid, `.match-end-teams` tek sütun (`1fr`) üst üste, `.match-end-table-wrap` `overflow-x: auto` + `font-size: 11px` + `padding: 6px 4px` (`white-space: nowrap`) ile modal ve sayfa dışına **`0 px`** yatay taşma. |

---

## 4. Global Silah & Ekipman Kartları (`v0.8.0`) ve Korunan Oyun İçi HUD Bileşenleri

### 4.1 Global Silah & Ekipman (`CombatSourceId` + `HealInjectorConfig`) Tablosu (`v0.8.0` Oyun Değerleri — `v0.7.4` Dengesi Korunur)

`WeaponId` ana silah seçimi (`shotgun`, `rifle`, `smg`), `FirearmId = WeaponId | 'pistol'`, `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'`, `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'` ve tek seferlik iyileşme ekipmanı `HEAL_INJECTOR_CONFIG` (`id: 'heal_injector'`) tek kaynaktan (`shared/`) tüketilir:

| Kimlik | Slot / Tuş | Üst Siyah Bant (`typeLabel`) | Ana Ad (`name`) | Kill Feed (`shortName`) | Hasar (`Kafa / Üst / Alt`) / Etki | Oyun Atış Hızı* | Şarjör / Yedek | ADS Yakınlaştırma | Rol / Menzil & Özellik |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `shotgun` | `primary` (`1`) | **Pompalı Tüfek** | **Beretta DT11** | `Beretta DT11` | **`8×10`** (`80`, bölge farkı yok) | **`1.75/sn`** (`+%25`; önceki `1.4/sn`) | **`6 / 30`** | `1.10x` (`68.18°`) | Yakın-Orta · Falloff **`10–23 m`** (`min 0.35`), **`baseSpreadRad: 0.058`** |
| `rifle` | `primary` (`1`) | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | **`19 / 14 / 11`** (`damagePerPellet = 14`) | **`9.0/sn`** | **`25 / 125`** | `1.25x` (`60.00°`) | Orta-Uzak · Dengeli (`30–55 m`, `min 0.85`) · **`moveSpreadRad: 0.01521`** |
| `smg` | `primary` (`1`) | **Hafif Makineli Tüfek** | **Kwc M11 Uzi** | `Kwc M11 Uzi` | **`16 / 12 / 10`** (`damagePerPellet = 12`) | `11.4/sn` | **`32 / 160`** | `1.20x` (`62.50°`) | Yakın-Orta · Çok Seri (`16–34 m`, `min 0.75`) |
| `pistol` | `pistol` (`2`) | **Tabanca** | **Tisaş M1911** | `M1911` | **`16 / 12 / 10`** (`damagePerPellet = 12`) | `4.5/sn` (Yarı Oto) | **`7 / 21`** | `1.15x` (`65.22°`) | Yan Silah · +%8 Hız (`18–42 m`, `min 0.72`, 3 tam yedek şarjör) |
| `knife` | `knife` (`3`) | **Yakın Dövüş** | **Taktik Bıçak** | `Bıçak` | `50` | `1.6/sn` | `∞` | — | `2.3 m` · +%12 Hız |
| `grenade` | `grenade` (`4`) | **Patlayıcı** | **El Bombası** | `El Bombası` | `30` (`1.5m`) → `8` (`5m`) | — | `1` (her doğuşta) | — | `2.0 sn` fünye · **`24.5 m/s`** (`~17.0 m` ilk düşüş) · yaşam içinde yenilenmez |
| `heal_injector` | Yardımcı (`E`) | **Tıbbi Ekipman** | **Can İğnesi** | `İğne` | **`+30 HP`** (max `100 HP`) | `600 ms` kullanım | **`1`** (her doğuşta) | — | Her doğuşta 1 kez · `100 HP` iken harcanmaz · Poligon `2.0 sn` sıfırlama |

\* Oyun atış hızı, ateş aralığı ve denge içindir; `WeaponCardGrid` kartlarında ve Başlangıç Silahın alanında HİÇ gösterilmez.

- **Beretta DT11 Etkili Menzil Eğrisi (korunur)**: `0–10 m`: tam `10` hasar/saçma · `14 m`: `8` hasar/saçma · `18 m`: `6` hasar/saçma · `23 m+`: `4` hasar/saçma (`minDamageRatio: 0.35`); `baseSpreadRad: 0.058`.
- **El Bombası Kaynak ve Artırılmış Fırlatma Menzili (`v0.7.4`)**: `maxCarry: 1`, `refillOnRespawn: true`, `poligonRegenSeconds: 0`; **`throwSpeed: 24.5 m/s`** (önceki `21.0 m/s`), **`throwUpwardBoost: 4.1 m/s`** (önceki `3.6 m/s`), `gravity: 18.0 m/s²`, `fuseSeconds: 2.0 sn`, `bounceRestitution: 0.42`, `groundFriction: 0.72`. Düz atışta (`pitch = 0`, `eyeHeight = 1.62 m`) ilk yere temas mesafesi `~13.75 m`'den **`~17.0 m`**'ye (`+%24`) çıkar; düz ve `+15°` atışta `6.0 m` AVM tavanına çarpmaz (`y_max ≈ 2.09 m` düz, `4.77 m` `+15°`). Çok oyunculuda başlangıçta ve her yeniden doğuşta `1` bomba verilir; aynı yaşam içinde zamanlı yenilenme ve sayaç çubuğu yoktur. Poligon'da patlama bitince tek bomba yeniden hazır olur.
- **`WeaponCardGrid` (`v0.8.0` #4) — Modern FPS Cephanelik / Loadout Tasarımı & İstatistik Kuralı**:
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
  - **Normal Kartlar (Bekleme Lobisi, `DeployOverlay`, `DeathOverlay`)** — taşmasız 2 kompakt satır (`tabular-nums`), `WeaponPixelSprite width={104} height={39}`; kartlarda ateş hızı `/sn` HİÇ gösterilmez:
    - `Beretta DT11`: `Hasar: 8×10 (Saçma)` / **`Şarjör: 6 / 30`**
    - `Sarsılmaz MPT-76`: **`Kafa 19 · Üst 14 · Alt 11`** / **`Şarjör: 25 / 125`**
    - `Kwc M11 Uzi`: alt başlık **`Yakın-Orta · Çok Seri`** (oynanıştaki `+%10` hareket hızı korunur, kartta yazılmaz) · **`Kafa 16 · Üst 12 · Alt 10`** / **`Şarjör: 32 / 160`**
  - **Kompakt Kartlar (`EscSettingsModal` Poligon seçici, `compact={true}`)**: `.weapon-card-preview` gizlenir, üst bant + ad + tek satır istatistik gösterilir:
    - **`8×10 · 6/30`** · **`19/14/11 · 25/125`** · **`16/12/10 · 32/160`**
  - **Oyun İçi Çapraz Kontrast & Bozulmasızlık Garantisi**:
    - `WaitingLobbyView` (`rgba(17,20,27,0.88)`): `#141820` kartlar `1.5px rgba(226,232,240,0.14)` çerçeveyle belirgin ayrışır; `showHotkeys={false}`.
    - `DeployOverlay` & `DeathOverlay` (`.combat-overlay-card`, `#332D2D` korunan kabuk, `max-width: 780px`, `showHotkeys={true}`): Koyu karbon `#141820` kartlar sıcak koyu `#332D2D` zeminde keskin biçimde öne çıkar; `[1][2][3]` kısayolu + `✓ SEÇİLİ` rozeti + `104×39` sprite tek satırda taşmadan oturur (`#F3F5F8` `16.28:1`, `#919BAA` `6.33:1`).
    - `EscSettingsModal` (Poligon `compact={true}`, `showHotkeys={true}`, `#3E3737` korunan kabuk): 3 kompakt kart tek satırda (`>= 960px`) taşmasız ve yüksek kontrastla oturur; dış modal kabuğu değişmez.
  - **Sabit Yan Silah (`Tisaş M1911`)**: `WeaponCardGrid` yalnızca 3 ana silahı (`WEAPON_LIST`) sunar; **Tisaş M1911 (`Kafa 16 · Üst 12 · Alt 10 · 7/21`)** tüm oyuncuların Slot #2 sabit yan silahıdır (her doğuşta **`7/21`** yenilenir; `4.5/sn` mekanik hız korunur, kartta yazılmaz).
  - **Başlangıç Silahın Bilgi Metni (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
  - **Alt Bilgi Mikro Metinleri (`v0.8.0`)**:
    - `HowToPlayModal`: Eğilme **`C aç/kapa · Ctrl basılı tut`**; Ateş/At **`Her doğuşta 1 el bombası`**; Can İğnesi **`Can İğnesi · +30 HP · Her doğuşta 1 kez · [E]`**.
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.`
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`

### 4.2 Kutusuz Pixel-Art HUD Öğeleri (Oyun İçi Korunan Katman — `v0.8.0` Faz 1'de Değişmez)

#### A. Sol Üst — `3.0 sn` Doğuş Koruması Çubuğu
- `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0` (`3000 ms`).
- İlerleme çubuğu `spawnProtectionRemainingMs / 3000` oranında akar (`3.0s → 0.0s`). İlk ateş (`primary`/`pistol`), bıçak veya bomba eylemi doğuş korumasını anında sonlandırır.

#### B. Sol Alt Dikey Can & Arkaplansız Küçük Yeşil `+` + 45° Çapraz Şırınga HUD'u (`.hud-vitals-cluster` & `.hud-heal-slot`, `v0.7.4` #2) & `Shift`/`C` Hareket Kuralları

Sol alt can kümesi (`MatchHud.tsx` & `global.css`) **dikey düzende** çalışır; **`♥ 100 HP`'nin hemen üstünde** arkaplansız, çerçevesiz, kutusuz 45° çapraz şırınga + sade `E` harfi korunur ve `v0.7.4`'te **çapraz şırınganın hemen üstüne küçük, keskin pixel-art yeşil `+` ikonu** (`PixelPlusGlyph`) eklenir:

- **Yerleşim & DOM Sırası (`.hud-vitals-cluster`)**:
  - `position: absolute; left: 26px; bottom: 24px; z-index: 3; display: inline-flex; flex-direction: column; align-items: flex-start; gap: 6px; pointer-events: none;`
  - **Üst öğe (`.hud-heal-slot`)**: `display: inline-flex; align-items: flex-end; gap: 6px;` — tamamen arkaplansız, çerçevesiz, kutusuz (`background: transparent; border: 0; box-shadow: none; padding: 0`). İçinde solda **`.hud-heal-syringe-wrap`** dikey sarmalayıcısı (`display: inline-flex; flex-direction: column; align-items: center; gap: 2px;`):
    1. Üstte: küçük yeşil pixel-art **`+`** ikonu (`PixelPlusGlyph`, `className="hud-heal-plus"`, masaüstü **`16×16 px`**, tablet **`14×14 px`**, telefon **`12×12 px`**).
    2. Arada **`2 px`** pozitif dikey boşluk (`gap: 2px`) — şırınga ile **`0 px` çakışma** matematiksel olarak garanti edilir.
    3. Altta: 45° çapraz pixel-art şırınga (`PixelSyringeGlyph`, `className="hud-heal-icon"`, masaüstü **`56×56 px`**, tablet **`48×48 px`**, telefon **`40×40 px`**).
    - `.hud-heal-syringe-wrap`'ın hemen sağında sade **`E`** harfi (`.hud-heal-key`, masaüstü **`36 px`**, tablet **`30 px`**, telefon **`26 px`**; `margin-bottom: 10px / 9px / 7px` ile çapraz şırınganın tam dikey orta eksenine hizalanır). Köşeli parantez (`[E]`), kutu çerçevesi, `×1` veya `+30` metin kalabalığı **yoktur**.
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

- **4 Net Görsel Durum (`.hud-heal-slot` — Küçük Yeşil `+` + Çapraz Şırınga + `E`, Arkaplansız)**:

| Durum | Koşul | Görsel Stil (Kutusuz / Arkaplansız) | Ek Davranış |
| :--- | :--- | :--- | :--- |
| **(a) Hazır + Hasarlı** (`.is-ready-needed`) | `healCharges > 0 && hp < maxHp && !isHealing` | Canlı zümrüt `+` (`#4ADE80` / `#86EFAC` / `#22C55E`) + canlı zümrüt serumlu çapraz şırınga + parlak `#FAF7F5` **`E`** + koyu keskin `drop-shadow` ve hafif yeşil dış ışıltı; `opacity: 1` | `hp <= 50` iken `.is-urgent`: `+` ve şırıngada senkron hafif yeşil `drop-shadow` nefesi (`1.4s ease-in-out infinite`; `reduced-motion`: sabit) |
| **(b) Hazır + 100 HP** (`.is-ready-full`) | `healCharges > 0 && hp === maxHp && !isHealing` | Net ama sakin zümrüt `+` ve çapraz şırınga + sade `#D8D0CE` **`E`**, dış parlama yok, yalnızca keskin koyu `drop-shadow`, `opacity: 0.78` | Dikkat dağıtmadan hakkın hazır olduğunu gösterir (Poligon'da `100 HP` iken de test edilebilir) |
| **(c) Uygulanıyor (`600 ms`)** (`.is-healing`) | `isHealing === true` | Parlak yeşil parıltılı `+` ve çapraz şırınga (`healing={true}` → `#86EFAC` / `#DCFCE7`) + `#86EFAC` **`E`** + güçlü zümrüt `drop-shadow(0 0 8–10px)` | Hemen altında minimal **`3 px`** yeşil ilerleme çizgisi (`.hud-heal-progress-bar`, `width: ${healProgress * 100}%`); bitince `+30 HP` toast'ı yeşil `+` ikonunun `8 px` üstünden yükselir |
| **(d) Tükendi** (`.is-depleted`) | `healCharges === 0 && !isHealing` | Soluk gri `+` ve çapraz şırınga (`depleted={true}` → `#4A5260`, `grayscale(0.85)`) + soluk gri **`E`**, `opacity: 0.35` | Sonraki yeniden doğuşa (veya Poligon `2.0 sn` resetine) kadar sönük kalır |

- **Yeşil İyileşme Köşe Parıltısı (`.heal-corner-vignette`, korunur) & `+30 HP` Toast (`.hud-heal-toast`)**:
  - Enjeksiyon tamamlandığında (`match:heal` `phase: 'complete'` veya Poligon enjeksiyon bitimi):
    - `.heal-corner-vignette` (`0.42 sn`, 4 köşe `38% 38%` zümrüt radyal parıltı, merkez nişangah **`%100` şeffaf**).
    - `.hud-heal-toast`: `.hud-vitals-cluster` üst kenarından `8 px` yukarıda (`bottom: calc(100% + 8px)`) **`+30 HP`** (uygulanan gerçek artış `+${applied} HP`), `700 ms` yukarı süzülme — doğrudan yeşil `+` ikonunun `8 px` üstünden çakışmadan yükselir.

- **Responsive Ölçü ve Çakışmasızlık Matrisi (`.hud-vitals-cluster`, `.hud-heal-syringe-wrap` & `.hud-heal-slot`, `v0.7.4`)**:

| Ekran | `.hud-vitals-cluster` Konumu & Düzeni | Küçük Yeşil `+` + Şırınga + `E` Ölçüsü | HP Ölçüsü | Çakışmasızlık Hesabı |
| :--- | :--- | :--- | :--- | :--- |
| **Masaüstü (`1280×800`)** | `left: 26px; bottom: 24px; flex-direction: column; align-items: flex-start; gap: 6px;` | `+` **`16×16px`** + `2px` gap + şırınga **`56×56px`** (wrap `56×74px`, `0px` çakışma) + `E` **`36px`** (`margin-bottom: 10px`), `gap: 6px` (slot `~98×74px`) | `♥` `16px` + **`44px`** sayı + `14px` `HP` (toplam `~148×42px`) | Toplam küme `~148×122px` (`bottom: 24..146px`); `+30 HP` toast `bottom: 154px` (`+` ikonunun `8px` üstü); sağ alt silah kümesiyle `0 px` çakışma |
| **Tablet (`1024×768`)** | `.hud-layer.is-tablet .hud-vitals-cluster`: `left: 24px; bottom: 20px; flex-direction: column; align-items: flex-start; gap: 5px;` | `+` **`14×14px`** + `2px` gap + şırınga **`48×48px`** (wrap `48×64px`, `0px` çakışma) + `E` **`30px`** (`margin-bottom: 9px`), `gap: 5px` (slot `~83×64px`) — sağ alt `54×54` dokunmatik `İğne` tuşu korunur | `.hud-layer.is-tablet .hud-pixel-hp-num`: **`36px`** (`~126×35px`) | Toplam küme `~126×104px` (`bottom: 20..124px`, `y = 644..748px`); `.touch-joystick` (`left: 28px; bottom: 144px; 132×132`, `y = 492..624px`) ile **`20 px` temiz dikey açıklık (`0 px` kapsayıcı veya glif kesişmesi)**; `+30 HP` toast `bottom: 132px` (`+` üstü `8px`, `pointer-events: none`); sağ alt dokunmatik butonla `> 630px` yatay ayrım |
| **Telefon (`390×844`, `<= 600px`)** | `.hud-layer.is-phone .hud-vitals-cluster`: `left: 12px; bottom: 72px; flex-direction: column; align-items: flex-start; gap: 3px;` | `+` **`12×12px`** + `2px` gap + şırınga **`40×40px`** (wrap `40×54px`, `0px` çakışma) + `E` **`26px`** (`margin-bottom: 7px`), `gap: 4px` (slot `~70×54px`) | `♥` `14px` + **`30px`** sayı + `11px` `HP` (toplam `~112×29px`) | Toplam küme `~112×86px` (`x = 12..124px`, `bottom: 72..158px`); sağ alt 4'lü silah kümesi (`x = 206..378px`) ile **`82 px` yatay boşluk**, `.phone-info-banner` (`bottom: 10..58px`) ile **`14 px` dikey boşluk**, `+30 HP` toast `bottom: 166px` (`+` üstü `8px`); **`0 px` çakışma ve `0 px` yatay taşma** |

- **Alt Orta Stamina Barı Yoktur (korunur)**: Eski `.hud-stamina-wrap`, şimşek ikonu ve `YORGUN` durumu tamamen kaldırılmıştır.
- **`Shift` Yavaş Yürüme & `C` Aç/Kapa Eğilme Kuralları (korunur)**:
  - `Shift` basılı tutulduğunda hareket hızı normal hızdan (`5.5 m/s`) tam **`-%30` daha yavaş** (`3.85 m/s`, tüm yönlerde sınırsız, ADS ile `3.08 m/s`, eğilme `3.0 m/s` öncelikli).
  - **`C` Eğilme Aç/Kapa (Toggle)**: `KeyC` (`!e.repeat`, kontrol aktif, `!inputBlocked`, `!isSpectator`, `!deathFallActive`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld) = crouchToggled || ctrlHeld`). Ölüm, yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır. Alçak engel altında `C` kapatıldığında `shared/src/physics.ts` `canStandUp` üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.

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
| **Taktik Bıçak** (`knife`) | `1.00` (ADS yok) | `75.00°` | `1.000` | `3 px` elmas + **`±12 px` yan tırnak** (`5 px` uzunluk; savurmada **`±16 px`**) | — | `stroke = 2.0` | — |
| **El Bombası** (`grenade`) | `1.00` (ADS yok) | `75.00°` | `1.000` | **`r = 14 px`** kesikli çember (`4 4`) + `1.8 px` nokta | — | `stroke = 2.0` | — |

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
  - `primary`: `Beretta DT11` / `Sarsılmaz MPT-76` / `Kwc M11 Uzi` (`v0.3` SVG'ler korunur).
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
  - `primary`: **`6 / 30`**, **`25 / 125`**, **`32 / 160`** (`34px / 20px` `--font-pixel`).
  - **`pistol`**: **`7 / 21`** (`34px / 20px` `--font-pixel`; `ammo <= 2` iken `#FBBF24` düşük uyarı, `ammo === 0` iken `#FF9088`, `0 / 0` nabız).
  - `knife`: `BIÇAK` + `∞`.
  - `grenade`: `BOMBA` + `×1` (harcanınca slot atlanır, geçici gösterimde `×0` `#FF9088`; sonraki doğuşta veya Poligon'da patlama tamamlanınca `×1`).
- **4 Slotlu Kompakt Ekipman Şeridi (`.hud-slot-strip`, Masaüstü & Telefon)**:
  - Yan yana `4` keskin slot öğesi (`gap: 5px`, `border-radius: 0`, `border-bottom: 2px solid`):
    1. **Slot 1 (`primary`)**: `[1]` (Poligon `[1-3]`) + mini ana silah ikonu (`26×11`)
    2. **Slot 2 (`pistol`)**: **`[2]`** (Poligon **`[4]`**) + mini M1911 ikonu (`22×11`)
    3. **Slot 3 (`knife`)**: **`[3]`** (Poligon **`[5]`**) + mini bıçak ikonu (`20×11`)
    4. **Slot 4 (`grenade`)**: **`[4]`** (Poligon **`[6]`**) + mini bomba ikonu (`15×11`) + **`×1`** / **`×0`**
  - **El Bombası Yenilenme Çubuğu Yoktur**: `.hud-slot-regen-bar` ve `.hud-slot-regen-text` gösterilmez. `grenades === 0` olduğunda Slot 4 `×0` (`opacity: 0.38`, `#FF9088`) olur ve `Scroll` döngüsünde atlanır. Çok oyunculuda her yeniden doğuşta stok `×1` olur; Poligon'da patlama tamamlanınca stok `×1` olur.
  - **Scroll İpucu (Yalnızca Masaüstü)**: `↕ Scroll` (`10px` mono).

#### F. Kafa Vuruşu Görsel Geri Bildirim & Kill Feed Silah İkonu Rehberi (`v0.7.4`, `MatchHud.tsx` & `global.css`)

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

3. **Sağ Üst Kill Feed Büyütülmüş Silah Pixel-Art İkonu + `KAFA` Rozeti (`.kill-feed-weapon-icon`, `.kill-feed-hs-badge`, `v0.7.4` #4)**:
   - Kill Feed satırında metin olarak silah adı gösterilmez. İsim alanının yerine kaynak silaha göre keskin pixel-art sprite gelir: Beretta DT11 pompalı siluet, Sarsılmaz MPT-76 tüfek, Kwc M11 Uzi kompakt makineli, Tisaş M1911 tabanca; bıçak ve el bombası mevcut ekipman glyph'lerini kullanır.
   - İkon ölçüsü tam `8:3` kaynak sprite oranını (`64×24`) koruyarak büyütülür: **masaüstü & tablet `40×15 px`** (`flex: 0 0 40px`), **telefon (`<= 600px`) `32×12 px`** (`flex: 0 0 32px`). `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"` uygulanır; letterbox veya gerilme yoktur, `.kill-feed-row` satır yüksekliği ve dikey ortalanması korunur. İkonun erişilebilir adı `aria-label="Kwc M11 Uzi"` (ve diğer silahların tam adları) olarak tanımlanır; ekran okuyucu etiketi dışında görsel silah adı yazdırılmaz.
   - `item.isHeadshot === true` (veya `lastDeath.isHeadshot === true`) ise ikonun hemen sağında keskin `0px` pixel-art `KAFA` rozeti gösterilir (`shotgun`, `knife`, `grenade` için gösterilmez):
   ```css
   .kill-feed-weapon-icon {
     display: inline-flex;
     flex: 0 0 40px;
     align-items: center;
     justify-content: center;
     width: 40px;
     height: 15px;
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
     .kill-feed-weapon-icon {
       flex-basis: 32px;
       width: 32px;
       height: 12px;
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
   - Bölgesel silahlarda (`rifle`, `smg`, `pistol`) vuruş bölgesini açıkça yazar:
     - Kafa (`head`): **`Kafa -19`** / **`Kafa -16`** / **`Kafa -16`** (sırasıyla MPT-76 / UZI / M1911; `.hud-poligon-dmg.is-headshot` → `color: #FDE68A`, `background: #261E11`, `border: 1px solid rgba(251,191,36,0.65)`, `padding: 1px 6px`, `border-radius: 0`)
     - Üst Gövde (`upper`): **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -12`** (`#FAF7F5`)
     - Alt Gövde (`lower`): **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -10`** (`#D8D0CE`)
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

- **3P `3.0 sn` Doğuş Koruması**: `shieldMesh` (`0.86 × 1.90 × 0.86 m`, `#67CEFF`, `opacity: 0.24`) sunucudan gelen `spawnProtected` (`3.0 sn`) boyunca görünür.
- **3P Tisaş M1911 (`weaponSocket`)**: `CharacterRig.weaponSocket` içinde `shotgun`, `rifle`, `smg`, `pistol` (`scale: 1.15`, `pos: (0.04, 0.01, -0.02)`), `knife` ve `grenade` yer alır. `activeSlot === 'pistol'` iken `pistolMesh` görünür; `triggerMuzzleFlash()` hem `primary` hem `pistol` slotlarında namlu parlamasını tetikler.

### 5.2 3P Ölümde Yere Devrilme Yaşam Döngüsü (`2.20 sn`)

Bir rakip veya takım arkadaşı canlıyken öldüğünde (`isAlive: true -> false`, `!awaitingDeploy`) haritadan anında yok olmaz:

| Faz | Zaman Penceresi | Pozisyon & Eklem Dönüşleri | Görünürlük & Sıfırlama |
| :--- | :---: | :--- | :--- |
| **Faz 1 — Devrilme** | **`0.00–0.45 sn`** (`u = t / 0.45`, ease-in `u^2`) | • `root.position.y`: `baseY → baseY + 0.16 m` (zemin oturma yüksekliği)<br>• `root.rotation.x` veya `z`: **`0 → ±88°` (`±1.54 rad`)** (saldırı/bakış yönüne göre geriye veya yana deterministik düşüş; örnek `fallDir = ±1`)<br>• `leftArmPivot.rotation.z`: `-0.25 → -0.82 rad`, `rightArmPivot.rotation.z`: `+0.05 → +0.76 rad` (kollar yana açılır)<br>• `leftLegPivot.rotation.z`: `0 → -0.18 rad`, `rightLegPivot.rotation.z`: `0 → +0.22 rad`, `headPivot.rotation.x`: `0 → +0.28 rad` | `nameplate.visible = false`, `weaponSocket.visible = false`, `shieldMesh.visible = false` **anında (`t = 0`)** gizlenir; `root.visible = true` kalır. |
| **Faz 2 — Yerde Kalma** | **`0.45–1.85 sn`** (`1.40 sn`) | Karakter `y = baseY + 0.16 m` ve `±88°` devrik pozda yerde hareketsiz kalır; çarpışma veya hedef kutusu üretmez (sunucu `isAlive: false`). | Yalnızca gövde mesh'i görünürdür. |
| **Faz 3 — Kaybolma** | **`1.85–2.20 sn`** (`0.35 sn`, `v = (t - 1.85) / 0.35`) | Temiz zemin batışı (`y: baseY + 0.16 → baseY - 0.18 m`) + hafif yatay sönüm (`scaleY: 1 → 0.25`). | `t >= 2.20 sn`: `root.visible = false`, tüm eklem dönüşleri/ölçekleri sıfırlanır (`resetDeathFall()`). |
| **Erken Kesinti** | Oyuncu erken doğarsa / odadan çıkarsa | `resetDeathFall()` anında çağrılır; `weaponSocket.visible = true`, `nameplate` (takım arkadaşıysa) geri açılır. | Sıfır artık dönüş veya havada asılı karakter hatası. |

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

### 6.2 Silah Bazlı 1P Viewmodel Duruş, ADS Hizalama ve Geri Tepme Tablosu (`VIEWMODEL_SCALE = 0.26`)

| Silah (`FirearmId`) | Dinlenme (`* S`) | ADS Hedefi (`* S`) | ADS İnce Açı (`rotX, rotY, rotZ`) | Geri Tepme (`recoilZ`, `recoilPitch`) | Toparlanma (`recoverRate`) | Flaş (`ms`) |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| **Beretta DT11** (`1.10x`) | `(0.26, -0.24, -0.46)` | `(0.135, -0.208, -0.42)` | `(+0.012, +0.020, 0)` | `0.105*S`, `0.155 rad` | `9.5 /sn` | `55` |
| **Tisaş M1911** (`1.15x`) *(YENİ)* | **`(0.21, -0.21, -0.37)`** | **`(0.082, -0.168, -0.33)`** | **`(+0.010, +0.024, 0)`** | **`0.048*S`, `0.088 rad`** (+ sürgü kick `Z +0.042`) | **`17.5 /sn`** | **`35`** |
| **Kwc M11 Uzi** (`1.20x`) | `(0.22, -0.21, -0.38)` | `(0.090, -0.178, -0.345)` | `(+0.012, +0.022, 0)` | `0.026*S`, `0.034 rad` | `22.0 /sn` | `30` |
| **Sarsılmaz MPT-76** (`1.25x`) | `(0.24, -0.22, -0.44)` | `(0.086, -0.184, -0.39)` | `(+0.010, +0.020, 0)` | `0.042*S`, `0.052 rad` | `16.5 /sn` | `40` |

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

Yalnızca `E` (veya tablet `İğne`) basıldığında kısa süreliğine sahneye giren, `10` keskin piksel kutusundan oluşan 1P şırınga/otomatik enjektör modeli (`WeaponModels.ts`, eksen `+Y` piston → `-Y` iğne ucu):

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

## 7. Ses Tasarımı Ekleri (`AudioEngine.ts`, `v0.8.0` — `v0.7.4` Korunur)

Mevcut tüm ses katmanları (MPT-76/UZI/M1911 atış ve reload, Beretta 6 fişek reload, Can İğnesi başlangıç/tamamlanma, kuru duvar isabeti, bıçak, el bombası, `playDeathFall`, kafa vuruşu kask tınısı ve sol/sağ alternatifli AVM ayak sesleri) `v0.8.0`'da birebir korunur:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef |
| :--- | :--- | :--- |
| **Can İğnesi Başlangıç (`playHealInjectStart()`, `v0.7` #6)** *(YENİ)* | 1) `t = 0`: kısa mekanik koruyucu kapak/kilit tıkı (`1650 → 920 Hz` üçgen/kare `18 ms`, gain `0.28`)<br>2) `t = 0.06 sn`: pnömatik enjeksiyon fısıltısı (`bandpass` beyaz gürültü taraması `1800 → 3600 → 1400 Hz`, Q `2.4`, `190 ms`, gain `0.24`) | Kısa, temiz ve taktiksel otomatik enjektör hissi |
| **Can İğnesi Tamamlanma (`playHealComplete()`, `v0.7` #6)** *(YENİ)* | 1) `t = 0`: sıcak birinci nota `C5 (523.25 Hz)` sinüs + yumuşak üçgen (`90 ms`, gain `0.26`)<br>2) `t = 0.075 sn`: ferah ikinci nota `G5 (783.99 Hz)` sinüs (`170 ms`, gain `0.30`, üstel sönüm) + hafif ışıltı üst harmoniği `1568 Hz` (`80 ms`, gain `0.08`) | `+30 HP` yenilenmesini kafa vuruşu veya kill sesiyle karıştırmadan anında onaylayan pozitif tıbbi tını |
| **Beretta DT11 `1–6` Fişek Reload (`playReload('shotgun', ...)` `v0.7` #3)** | `reloadShellCount` sınırı `4` yerine `WEAPONS.shotgun.magazineSize` (**`6`**) olarak kullanılır; namlu kırma tıkı → eksik fişek sayısı kadar (`1..6`) ritmik kırmızı 12 cal fişek yerleştirme sesi → namlu kapanış kilidi | 6'lı şarjör animasyonunun her bir fişeğiyle birebir faz senkronu |
| **Kafa Vuruşu Kask/Kafa Tınısı (`playHit(isKill, source, isHeadshot)`, korunur)** | `isHeadshot === true` iken standart isabet üzerine eklenir: keskin üst kask kliki (`3100 → 2200 Hz` `24 ms`), metalik kask yankısı (`1850 Hz` `72 ms` + `2780 Hz` `48 ms`), kask çatlağı gürültüsü (`3200 → 2100 Hz` `22 ms`); `isKill === true` ise `C6 → G6` bitiriş onayı korunur | Silah patlamasını ve gövde isabetini net biçimde yaran, tatmin edici parlak kask/kafa vuruşu onayı |
| **Sol/Sağ Alternatifli AVM Ayak Sesi & Yere İniş (`playFootstep`, korunur)** | `stepAlternator` (`±6%` perde), sıcak tok alt katman + AVM zemin sürtünme tıkı; `Shift` yavaş yürüyüşte **`~%45`** kısık ve hıza (`0.70×`) orantılı seyrek; havadan yere inişte `cameraLandingDip` ile eşzamanlı iniş darbesi | Normal yürüyüşte tok, `Shift` yavaş yürüyüşte gizlilik hissi veren AVM zemin adımları |
| **Tisaş M1911 `.45` Atış & `1.35 sn` Reload & `playDeathFall()` (korunur)** | `.45` atış (`260→88 Hz` + `3200→1400 Hz` + sürgü tıkı); `1.35 sn` faz-kilitli reload (`cancelReload()` destekli); `t ≈ 0.42 sn` `playDeathFall()` tok düşme darbesi | Keskin yarı otomatik tabanca tınısı ve 1P ölüm düşüş ağırlığı |
