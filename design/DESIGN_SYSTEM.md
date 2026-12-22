# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.1`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.1'` (paket sürümü `0.1.0`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu ve oyun içinde sıfır görsel gürültü.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80m` ayakta, `1.25m` eğilirken), eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `docs/PROJECT_SPEC.md` ve `AGENTS.md`.

---

## 1. Tasarım İlkeleri

1. **Siluet ve Takım Okunabilirliği**: AVM sahnesi canlı ve renkli olsa da pastel/sıcak mimari tonlarda tutulur; **Kırmızı (`#DC2626`)** ve **Mavi (`#2563EB`)** takım kıyafetleri koyu taktik yelek/kemer kontrastıyla 30 metre mesafeden bile haritadan anında ayrışır.
2. **Anlık Vuruş Hissiyatı**: Nişangah içi hitmarker (beyaz isabet / kırmızı öldürme), hasar yön yayı, hedefte `90 ms` hit flash, piksel kıvılcım saçılımı, geri tepme ve prosedürel Web Audio sesleri her atışta anlık geri bildirim verir.
3. **60+ FPS Disiplini**: Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; tüm dokular `16×16` veya `32×32` prosedürel `CanvasTexture` + `THREE.NearestFilter` ile üretilir; mermi izi ve kıvılcım parçacıkları nesne havuzu (object pooling) kullanır.
4. **WCAG 2.1 Kontrast ve Netlik**: Ana arka plan `#484141` üzerinde tüm metin ve durum renkleri en az `4.5:1` (AA), kart yüzeyi `#332D2D` üzerinde `5.3:1 – 12.67:1` (AA+/AAA) kontrast sağlar. Skor, can, şarjör, geri sayım, `FPS` ve `ms` değerleri `tabular-nums` ile kaymadan okunur.

---

## 2. UI Renk Sistemi ve CSS Tokenları (`tokens.css`)

### 2.1 Yüzey Katmanları (`#484141` Temelli)

| Token | Değer | Kullanım |
| :--- | :--- | :--- |
| `--bg-primary` | `#484141` | **Ana site ve menü arka planı** (şartname sabiti) |
| `--bg-surface` | `#332D2D` | Ana paneller, açık oda listesi, lobi takım sütunları |
| `--bg-elevated` | `#3E3737` | Modallar, 3 silah seçim kartları, ESC ayarlar paneli, aktif liste kartı |
| `--bg-inset` | `#262121` | Form input dolguları, segmented control rayı, kod rozeti, sohbet alanı |
| `--bg-canvas-void` | `#1C1818` | 3D sahne yüklenme ekranı ve dış boşluk |
| `--bg-interactive` | `#524A4A` | İkincil butonlar, hover edilmiş oda/oyuncu satırları |
| `--bg-interactive-active` | `#5E5555` | Basılı ikincil buton ve aktif araç düğmesi |
| `--bg-glass` | `rgba(34, 29, 29, 0.84)` | Oyun içi HUD kapsülleri (skor, Kill Feed, can/cephane, FPS/Ping) |
| `--bg-backdrop` | `rgba(24, 20, 20, 0.78)` | Modallar, 5 sn ölüm ekranı, `ESC` menüsü ve maç sonu katmanı |

### 2.2 Ana Marka / Vurgu (`#DA463E`) ve Kontrast Kuralları

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#DA463E` | `#FFFFFF` (`15–16px 700`) ile `4.26:1` (AA Büyük/UI) | **Ana marka vurgusu**, birincil CTA butonları, odak halkası, aktif kenarlık, kritik/aksiyon vurguları |
| `--accent-hover` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Birincil CTA hover durumu |
| `--accent-active` | `#B8312A` | `#FFFFFF` ile **`5.98:1` (AA)** | Birincil CTA basılı (active) durumu |
| `--accent-strong` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Küçük (`12–13px`) aktif segmented control seçimi ve kompakt dolu rozetler |
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#332D2D` üzerinde **`6.63:1` (AA+)** | Koyu zemin üzerinde marka metni, `v0.1` sürüm rozeti, bağlantılar, seçili silah başlığı |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.1` rozeti dolgusu, seçili silah kartı dolgusu, aktif sekme vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--text-on-accent` | `#FFFFFF` | Hover `#C83B33` üzerinde `5.09:1`, Active `#B8312A` üzerinde `5.98:1` | Dolu marka butonları ve aktif segmented öğeleri |

> **Kontrast Kuralı**: Koyu arka plan (`#484141` veya `#332D2D`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` (`2.34:1` / `3.17:1`) **kullanılmaz**; küçük vurgulu metinlerde her zaman `--accent-text` (`#FF9A94`, `>= 4.89:1`) kullanılır. `#DA463E` dolgulu CTA butonlarında metin en az `15px` ve `font-weight: 700` olarak yazılır; `12–13px` dolu segmented/rozet öğelerinde `--accent-strong` (`#C83B33`, `5.09:1`) kullanılır.

### 2.3 Kenarlıklar, Metin Hiyerarşisi ve Anlamsal Renkler

| Token | Değer | Kontrast (`#484141` / `#332D2D`) | Kullanım |
| :--- | :--- | :--- | :--- |
| `--border-subtle` | `rgba(250, 247, 245, 0.09)` | — | Kart dış sınırı, tablo ayırıcı, HUD bölme çizgisi |
| `--border-default` | `rgba(250, 247, 245, 0.16)` | — | Input kenarlığı, ikincil buton, pasif silah kartı |
| `--border-strong` | `rgba(250, 247, 245, 0.30)` | — | Hover kart/input kenarlığı |
| `--border-accent` | `rgba(218, 70, 62, 0.65)` | — | `v0.1` rozeti, seçili silah kartı, odak çerçevesi |
| `--text-primary` | `#FAF7F5` | `9.34:1` / `12.67:1` (AAA) | Başlıklar, oyuncu adları, canlı skor, şarjör |
| `--text-secondary` | `#D8D0CE` | `6.56:1` / `8.90:1` (AA+/AAA) | Alt etiketler, oda meta verisi, tablo başlıkları |
| `--text-muted` | `#BDB3B1` | `4.86:1` / `6.59:1` (AA) | Placeholder, zaman damgası, yardımcı ipucu |
| `--text-disabled` | `#7F7574` | — | Devre dışı kontrol metni |
| `--status-success` | `#4ADE80` | `5.72:1` / `7.76:1` (AA+) | `>=55 FPS`, `<60 ms` ping, tam can (`>60 HP`), kopyalandı, bağlı |
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.09:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, orta can (`30–60 HP`), Host tacı, **SON VURUŞ** |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.18:1` (AA) | `<40 FPS`, `>120 ms` ping, kritik can (`<30 HP`), hata, kick |
| `--status-info` | `#67CEFF` | `5.62:1` / `7.62:1` (AA+) | Doğuş koruması kalkanı, Poligon rozeti, sistem duyuruları |

### 2.4 Takım UI ve HUD Renk Tokenları (Kırmızı vs Mavi)

| Takım | Bar / İkon (`primary`) | Metin (`text`, AA) | Dolgu (`tint`) | Kenarlık (`border`) |
| :--- | :--- | :--- | :--- | :--- |
| **Kırmızı Takım (`red`)** | `#E5484D` | `#FF9A94` (`4.89:1` / `6.63:1`) | `rgba(229, 72, 77, 0.16)` | `rgba(255, 122, 115, 0.48)` |
| **Mavi Takım (`blue`)** | `#3B82F6` | `#8CC4FF` (`5.43:1` / `7.37:1`) | `rgba(59, 130, 246, 0.18)` | `rgba(140, 196, 255, 0.48)` |
| **İzleyici (`spectator`)** | `#A8A09E` | `#D8D0CE` (`6.56:1` / `8.90:1`) | `rgba(168, 160, 158, 0.14)` | `rgba(216, 208, 206, 0.28)` |

### 2.5 Doğrudan Kullanılabilir `tokens.css` Bloğu

```css
:root {
  /* === Ana Arka Plan (#484141) & Yüzeyler === */
  --bg-canvas-void: #1C1818;
  --bg-inset: #262121;
  --bg-surface: #332D2D;
  --bg-elevated: #3E3737;
  --bg-primary: #484141;
  --bg-interactive: #524A4A;
  --bg-interactive-active: #5E5555;
  --bg-glass: rgba(34, 29, 29, 0.84);
  --bg-backdrop: rgba(24, 20, 20, 0.78);

  /* === Kenarlıklar === */
  --border-subtle: rgba(250, 247, 245, 0.09);
  --border-default: rgba(250, 247, 245, 0.16);
  --border-strong: rgba(250, 247, 245, 0.30);
  --border-accent: rgba(218, 70, 62, 0.65);

  /* === Ana Marka / Vurgu (#DA463E) === */
  --accent-primary: #DA463E;
  --accent-hover: #C83B33;
  --accent-active: #B8312A;
  --accent-strong: #C83B33;
  --accent-text: #FF9A94;
  --accent-tint: rgba(218, 70, 62, 0.18);
  --accent-glow: rgba(218, 70, 62, 0.34);
  --text-on-accent: #FFFFFF;

  /* === Takımlar (Kırmızı / Mavi / İzleyici) === */
  --team-red: #E5484D;
  --team-red-text: #FF9A94;
  --team-red-tint: rgba(229, 72, 77, 0.16);
  --team-red-border: rgba(255, 122, 115, 0.48);

  --team-blue: #3B82F6;
  --team-blue-text: #8CC4FF;
  --team-blue-tint: rgba(59, 130, 246, 0.18);
  --team-blue-border: rgba(140, 196, 255, 0.48);

  --spectator: #A8A09E;
  --spectator-tint: rgba(168, 160, 158, 0.14);
  --spectator-border: rgba(216, 208, 206, 0.28);

  /* === Metin === */
  --text-primary: #FAF7F5;
  --text-secondary: #D8D0CE;
  --text-muted: #BDB3B1;
  --text-disabled: #7F7574;

  /* === Anlamsal Durumlar === */
  --status-success: #4ADE80;
  --status-success-tint: rgba(74, 222, 128, 0.14);
  --status-success-border: rgba(74, 222, 128, 0.38);

  --status-warning: #FBBF24;
  --status-warning-tint: rgba(251, 191, 36, 0.16);
  --status-warning-border: rgba(251, 191, 36, 0.48);

  --status-danger: #FF9088;
  --status-danger-tint: rgba(218, 70, 62, 0.20);
  --status-danger-border: rgba(255, 144, 136, 0.50);

  --status-info: #67CEFF;
  --status-info-tint: rgba(103, 206, 255, 0.15);
  --status-info-border: rgba(103, 206, 255, 0.42);

  /* === Tipografi === */
  --font-display: 'Space Grotesk', 'Inter', system-ui, -apple-system, sans-serif;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;

  /* === Boşluk (4px ölçeği) === */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;

  /* === Köşe Yarıçapları === */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 18px;
  --radius-full: 9999px;

  /* === Gölge & Katman === */
  --shadow-card: 0 8px 24px rgba(0, 0, 0, 0.32);
  --shadow-modal: 0 24px 64px rgba(0, 0, 0, 0.62);
  --shadow-hud: 0 6px 20px rgba(0, 0, 0, 0.44);
  --shadow-accent: 0 0 20px rgba(218, 70, 62, 0.34);
  --blur-glass: blur(10px);

  --z-canvas: 0;
  --z-hud: 20;
  --z-killfeed: 25;
  --z-scoreboard: 35;
  --z-death: 40;
  --z-modal: 50;
  --z-toast: 70;

  /* === Hareket === */
  --duration-fast: 110ms;
  --duration-normal: 180ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
}
```

---

## 3. Tipografi, Boşluk ve Temel UI Bileşenleri

### 3.1 Tipografi Ölçeği

| Stil | Aile | Boyut / Ağırlık | Satır / Harf | Kullanım |
| :--- | :--- | :--- | :--- | :--- |
| **Hero / Countdown** | Display | `48px` / `700` | `1.05` / `-0.03em` | 5 sn yeniden doğuş sayacı, `SON VURUŞ`, maç sonu skoru |
| **HUD Stat** | Mono | `28px` / `700` | `1.0` / `-0.02em` | Can (`100`), şarjör (`30`), üst orta takım skorları (`tabular-nums`) |
| **Wordmark (`breakshooter`)** | Display | `24px` (Lobi `18px`) / `700` | `1.1` / `-0.03em` | Tümü küçük harf `breakshooter` + sağda `6px` `#DA463E` nokta + `[v0.1]` rozeti |
| **Heading 2** | Display | `20px` / `600` | `1.25` / `-0.015em` | Modal başlıkları, oda adı, ESC menü başlığı |
| **Heading 3** | Sans | `15–16px` / `600` | `1.3` / `-0.01em` | Panel başlıkları, silah kart başlıkları, takım sütunu |
| **Body** | Sans | `14px` / `400–500` | `1.45` / `0` | Form etiketleri, oda listesi, sohbet, skor tablosu |
| **Caption / Kill Feed** | Sans | `12–13px` / `500–600` | `1.3` / `0.01em` | Kill Feed satırları, rozetler, kontrol ipuçları |
| **Mono Badge / FPS** | Mono | `11–13px` / `600` | `1.0` / `0.03em` | `v0.1`, `#A7K9P2`, `60 FPS`, `24 ms`, `<kbd>` |

### 3.2 Çekirdek Bileşen Kuralları
- **Marka Wordmark (`BrandMark`)**: Yalın tipografik `breakshooter` (`--text-primary`) + `6px` `#DA463E` kare/piksel vurgu noktası (`border-radius: 2px`) + hemen yanında `20px` yükseklikli `v0.1` rozeti (`--accent-tint`, `--accent-text`, `1px solid --border-accent`, `--font-mono`).
- **Buton Varyantları**:
  - `Primary`: `#DA463E` arka plan, `#FFFFFF` (`15px 700`), hover `#C83B33` + `--shadow-accent`, active `#B8312A` + `translateY(1px)`.
  - `Secondary`: `--bg-interactive` (`#524A4A`), `--text-primary`, `1px solid --border-default`, hover `--bg-interactive-active` + `--border-strong`.
  - `Poligon / Info CTA`: `--status-info-tint`, `--status-info` (`#67CEFF`), `1px solid --status-info-border`, hover `rgba(103, 206, 255, 0.24)`.
  - `Team Red / Team Blue`: İlgili `--team-*-tint`, `--team-*-text`, `1px solid --team-*-border`.
  - `Danger`: `--status-danger-tint`, `--status-danger`, `1px solid --status-danger-border`.
  - `Ghost`: Şeffaf zemin, `--text-secondary`, hover `--bg-elevated`.
- **Segmented Control** (`1v1 | 2v2 | 3v3`, `10 | 25 | 3dk | 5dk`, `Standart | Performans`):
  - Ray: `--bg-inset` (`#262121`), `padding: 4px`, `radius-md`, `1px solid --border-default`.
  - Seçili sekme: `--accent-strong` (`#C83B33`), `#FFFFFF` (`5.09:1` AA), üst `1px` `#E8645D` iç parlaklık.
- **Input ve Slider**:
  - Input: `44px` yükseklik, `--bg-inset`, `1px solid --border-default`, focus `border-color: #DA463E` + `0 0 0 3px rgba(218, 70, 62, 0.24)`.
  - ESC Ayar Slider'ı (Fare Hassasiyeti, Ses): `6px` ray (`--bg-inset`), dolu kısım `#DA463E`, `16×16px` yuvarlak/kare piksel tutamaç (`#FAF7F5`, `2px solid #DA463E`), sağda `tabular-nums` canlı değer.
- **Odak ve Klavye İzolasyonu**: Tüm etkileşimli öğelerde `:focus-visible { outline: 2px solid #DA463E; outline-offset: 2px; }`. Lobi sohbeti veya input odaktayken oyun tuşları tetiklenmez.
- **`prefers-reduced-motion`**: Ekran sarsıntısı ve parlama geçişleri kapatılır; yalnızca anlık opaklık (`<= 60ms`) korunur.

---

## 4. 3D Pixel-Art AVM Doku ve Işıklandırma Paleti

### 4.1 Three.js Dokulama ve Işık Kuralları (60+ FPS)
- **Prosedürel `CanvasTexture`**: Tüm AVM yüzey dokuları çalışma anında `32×32` piksel (küçük detaylar `16×16`) offscreen `<canvas>` ile üretilir.
- **Zorunlu Filtre Ayarları**:
  ```ts
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  ```
- **UV Ölçeği**: `1.0` doku tekrarı = `2.0m × 2.0m` dünya alanı (`16` piksel/metre keskin Terraria-arcade blok hissi). Birleştirilmiş statik geometride her kutu yüzünün UV'si kenar uzunluğu `/ 2.0` ile ölçeklenir, böylece pikseller hiçbir duvarda esnemez.
- **Hızlı Işıklandırma (Dinamik Gölge Haritası YOK)**:
  - `HemisphereLight(0xFFFDF5, 0x5C534E, 1.15)` (aydınlık AVM tavanı + sıcak zemin yansıması).
  - `DirectionalLight(0xFFF6E8, 0.72)` yön `(0.45, 1.0, 0.35)` — `castShadow = false` (düşey/yatay yüzlerde keskin ton ayrımı verir, GPU maliyeti sıfıra yakındır).
  - `DirectionalLight(0xCFE8FF, 0.25)` ters dolgu yön `(-0.4, 0.6, -0.5)` — koyu gölge tarafını çamur yapmadan okunabilir tutar.
  - Tüm mimari materyaller `MeshLambertMaterial` (veya hafif parlaklık için `fountain_water` hafif `emissive`), sıfır ağır PBR ortam haritası.

### 4.2 14 Birleştirilebilir AVM Materyal Paleti (`AVM_MAP_SPEC.md` ile 1:1 Eşli)

Harita mimarisi **sıcak açık-orta pastel/krem/ahşap/turkuaz** tonlarda tutulur; saf doygun Kırmızı (`#DC2626`) ve saf doygun Mavi (`#2563EB`) yalnızca spawn arka duvar işaretlerine sınırlanarak oyun alanında karakterlerle renk çakışması önlenir.

| Materyal ID | Çözünürlük | Ana Hex Paleti (Piksel Deseni) | Kullanım Alanı |
| :--- | :--- | :--- | :--- |
| `mall_floor_tile` | `32×32` | `#E8DFD1`, `#DDD2C0`, derz `#C4B7A3`, köşe kare `#CFC3B0` | AVM tek katlı parlak karo zemini |
| `mall_ceiling_grid` | `32×32` | `#E4E8EE` panel, `#B7C2D0` ızgara, `#F5FCFF` + `#BDE6FF` LED tavan ışığı | Kapalı AVM tavanı (aydınlık hissiyat) |
| `mall_wall_base` | `32×32` | `#DFD6C7` sıva, `#C9BEB0` alt süpürgelik, `#52A7A1` + `#E09F52` yatay AVM şeridi | Dış yan duvarlar, spawn ön bölücü duvarları, orta paravan |
| `spawn_wall_red` | `32×32` | `#D8CFC2` duvar + üstte `#C94545` / `#8F2D2D` piksel Kırmızı Takım şeridi | Kuzey Kırmızı Spawn arka duvarı (`Z = -26`) |
| `spawn_wall_blue` | `32×32` | `#D8CFC2` duvar + üstte `#3B6FD4` / `#264B96` piksel Mavi Takım şeridi | Güney Mavi Spawn arka duvarı (`Z = +26`) |
| `mall_column` | `32×32` | `#F0E8DC` taş blok, `#D2C5B4` dikey derz, `#B89F7D` alt/üst başlık | Yemek koridoru ve giriş taşıyıcı kolonları |
| `shop_facade_teal` | `32×32` | `#3A9691` cephe, `#276E6A` çerçeve, `#9CE5E0` piksel vitrin camı + `#F5D76E` raf detayı | Mağaza koridoru turkuaz vitrinler & teknoloji mağazası |
| `shop_facade_coral` | `32×32` | `#E08B58` sıcak kayısı-mercan cephe, `#B3643B` çerçeve, `#FCE3B4` piksel tente çizgileri | Mağaza koridoru arcade/oyuncak mağazası & kolon |
| `food_facade_warm` | `32×32` | `#D9A648` hardal-bal cephe, `#A87B2D` ahşap çıta, `#FFF0C2` menü panosu pikselleri | Yemek koridoru restoran cepheleri |
| `cover_wood_bench` | `16×16` | `#B87D4B`, `#9E6639`, `#7D4E2A` yatay piksel tahta çıtalar + `#5E5754` ayak şeridi | Tüm **`1.00m`** alçak bank ve masa siperleri |
| `cover_counter_tile` | `16×16` | `#6E7885` üst mermer/tezgah, `#9AA4B0` parlama, `#545C66` alt mozaik karo | Tüm **`1.15m`** mağaza/yemek tezgahı ve kasa siperleri |
| `cover_planter_green` | `16×16` | Alt `10px`: `#B8A896` taş saksı; üst `6px`: `#3CA652` / `#2D8540` / `#6CD47A` Terraria yaprak | Orta Meydan **`1.15m`** yeşil çiçeklik siperleri |
| `fountain_stone` | `32×32` | `#C8BFB0` / `#AEA494` kesme taş tuğla + üst kenar `#E8E1D5` | Orta Meydan fıskiye dış havuzu (`1.15m`) |
| `fountain_water` | `16×16` | `#38BDF8`, `#0EA5E9`, `#BAE6FD` köpük pikselleri (`emissive: #0C4A6E`, `0.25`) | Orta Meydan fıskiye su sütunu (`1.15m–3.40m`) |

---

## 5. Gerçek İnsan Oranlı 3D Pixel-Art Karakter Tasarımı

### 5.1 Fizik ve Çarpışma Ölçüleri (Ortak `shared/` Sabitleri)

| Parametre | Ayakta (`standing`) | Eğilirken (`crouching`) | Açıklama |
| :--- | :--- | :--- | :--- |
| **Toplam Boy (`height`)** | **`1.80 m`** | **`1.25 m`** | Gerçek insan oranları (şartname sabiti) |
| **Göz / Kamera Yüksekliği (`eyeHeight`)** | **`1.62 m`** | **`1.06 m`** | `1.00m` bank üstünden eğilerek nişan alınabilir; `1.15m` tezgah arkasına tam gizlenilir |
| **Gövde Genişliği / Derinliği** | **`0.70 m × 0.70 m`** | **`0.70 m × 0.70 m`** | Yarı genişlik (`playerHalfWidth`) = **`0.35 m`** |
| **İsabet Kutusu (Hitbox)** | `0.70 × 1.80 × 0.70 m` | `0.70 × 1.25 × 0.70 m` | Headshot çarpanı **yoktur**; tek gövde kutusuna isabet standart hasar verir |

### 5.2 Eklemli Parça Ölçüleri ve Hiyerarşi (Toplam Ayakta = `1.80m`)

Tüm ölçüler metre cinsindendir; karakter kökü ayak tabanı `Y = 0.0` üzerindedir ve ileri yönü `-Z` eksenidir.

| Parça (`Mesh` / `Group`) | Boyut `(W × H × D)` | Ayakta Konum / Pivot (`Y`) | Eğilirken Dönüşüm (`isCrouching`) |
| :--- | :--- | :--- | :--- |
| **Sol Bacak (`leftLeg`)** | `0.22 × 0.80 × 0.24 m` | Pivot `( -0.13, 0.80, 0 )`, mesh merkezi `Y = -0.40` | Yükseklik ölçeği `scaleY = 0.56` (`0.45m`), öne hafif bükülme (`rotX = +0.28 rad`) |
| **Sağ Bacak (`rightLeg`)** | `0.22 × 0.80 × 0.24 m` | Pivot `( +0.13, 0.80, 0 )`, mesh merkezi `Y = -0.40` | Yükseklik ölçeği `scaleY = 0.56` (`0.45m`), hafif geri denge (`rotX = -0.18 rad`) |
| **Gövde (`torso`)** | `0.50 × 0.62 × 0.28 m` | `Y = 0.80..1.42 m` (merkez `1.11 m`) | `rootUpper.position.y = -0.55 m` (`0.45..1.07 m` bölgesine iner), hafif öne eğim `rotX = -0.14 rad` |
| **Kafa + Taktik Kask (`head`)** | `0.36 × 0.38 × 0.36 m` | Pivot `( 0, 1.42, 0 )`, mesh `Y = +0.19` (`1.42..1.80 m`) | `Y = 0.87..1.25 m` (`pitch` ile yukarı/aşağı `±0.55 rad` eğilir) |
| **Sol Kol (`leftArm`)** | `0.18 × 0.60 × 0.18 m` | Omuz pivotu `( -0.34, 1.36, 0 )` | Gövdeyle birlikte iner; silah namlu altını destekler (`rotX = +1.05 rad, rotZ = -0.25 rad`) |
| **Sağ Kol (`rightArm`)** | `0.18 × 0.60 × 0.18 m` | Omuz pivotu `( +0.34, 1.36, 0 )` | Gövdeyle birlikte iner; kabzayı tutar (`rotX = +1.15 rad`), ucunda `weaponSocket` |
| **Silah Yuvası (`weaponSocket`)** | — | Sağ el ucu `( +0.26, 1.18, -0.38 )` | Üçüncü şahıs aktif silah modeli (12 Cal. / Tam Otomatik / Hafif Makineli) burada görünür |

### 5.3 Kırmızı ve Mavi Takım Kıyafet Paletleri (Haritadan Maksimum Kontrast)

Her karakter `16×16` keskin piksel kıyafet dokusuyla (taktik ceket, kemer, dizlik, parlak kask şeridi ve koyu vizörlü yüz) boyanır:

| Bölge | Kırmızı Takım (`red`) | Mavi Takım (`blue`) | Kontrast Amacı |
| :--- | :--- | :--- | :--- |
| **Ceket / Kask Ana Rengi** | `#DC2626` (parlak pikseller `#F87171`) | `#2563EB` (parlak pikseller `#60A5FA`) | Sıcak krem/turkuaz/hardal AVM duvarlarından anında ayrışır |
| **Taktik Yelek / Kemer / Bot** | `#241D20` + `#3B2E33` | `#1C2333` + `#2E3A54` | Karakter gövde konturunu netleştirir |
| **Omuz / Kask Vurgu Şeridi** | `#FFE4E2` (parlak beyaz-kırmızı şerit) | `#E0F2FE` (parlak buz-mavi şerit) | Uzak mesafede omuz/kafa hizasını belirginleştirir |
| **Kask Vizörü / Gözlük** | `#18181B` + `#FCA5A5` piksel yansıma | `#18181B` + `#7DD3FC` piksel yansıma | Bakış yönü ve yüz ifadesini tek bakışta belli eder |
| **Pantolon** | `#7F1D1D` (koyu bordo-kırmızı) | `#1E3A8A` (koyu lacivert-mavi) | Açık krem `#E8DFD1` AVM zemininde bacakları keskinleştirir |

### 5.4 Hareket Animasyonları ve Görsel Durum Efektleri
- **Yürüme (`5.5 m/s`) / Koşma (`7.8 m/s`)**: Bacaklar ve omuzlar sinüs fazıyla (`walkFreq = 9 rad/s`, `sprintFreq = 13 rad/s`) karşıt salınır (`±0.55 rad` yürüyüş, `±0.85 rad` koşu); gövdede `±0.03m` ritmik adım zıplaması.
- **Zıplama (`!grounded`)**: Ön bacak hafif kıvrık (`+0.35 rad`), arka bacak geride (`-0.25 rad`), kollar denge pozisyonunda sabitlenir.
- **Eğilme (`isCrouching`)**: `120 ms` yumuşak interpolasyonla boy `1.80m → 1.25m` iner; bacak salınım genliği `%45`'e düşer.
- **2 Saniye Doğuş Koruması (Spawn Shield)**: Koruma aktifken karakter etrafında `0.86 × 1.90 × 0.86 m` (eğilirken `1.35m`) yarı saydam tel/parlak kalkan kutusu (`#67CEFF`, `opacity: 0.26`, `depthWrite: false`) ve üst kenarda hafif nabız parlaması görünür. İlk ateşle anında söner.
- **İsabet Parlaması (Hit Flash)**: Vurulan rakip `90 ms` boyunca tüm parçalarında `emissive = 0xFFFFFF` (`emissiveIntensity = 0.65`) ile parlar.
- **Takım Arkadaşı İsim Etiketi**: Yalnızca takım arkadaşlarının kafasının `0.30m` üstünde küçük (`11px`) takım renginde ok + isim görünür; rakiplerde duvar arkası isim etiketi yoktur (sadece doğrudan görüşte hedef nişangah altındaysa kısa isim/can barı gösterilmez veya opsiyonel minimal isim — `v0.1`'de adil rekabet için **yalnızca takım arkadaşlarında** üst etiket vardır).

---

## 6. 3 Silahın Görsel Tasarımı, Viewmodel Duruşu ve Ses Profili

Tüm silah adları şartnameye birebir uyumlu Türkçe adlarla kullanılır; birinci şahıs viewmodel ayrı bir kamera alt grubu (`camera.add(viewmodelRoot)`) içinde bloklu 3D pixel-art parçalarla kurulur (sağ tık yakınlaştırma **yoktur**).

| Özellik | `shotgun` — **12 Cal. Yarı Otomatik Tüfek** | `rifle` — **Tam Otomatik Tüfek** | `smg` — **Hafif Makineli Tüfek** |
| :--- | :--- | :--- | :--- |
| **Siluet & Gövde Boyu (3P / 1P)** | Uzun, kalın gövdeli, geniş çift namlu + alt boru şarjörlü (`0.88m`) | Dengeli taktik karabina, uzun namlu, kavisli alt şarjör ve dipçik (`0.82m`) | Kompakt, kısa gövdeli, düz dikey şarjörlü ve katlanır arka destekli (`0.56m`) |
| **Piksel Renk Paleti** | Koyu çelik `#2C3038`, ahşap kundak/el kundağı `#9C5E35` / `#7A4624`, `#DA463E` kırmızı fişek penceresi | Mat grafit `#353A42`, taktik kum/gri ray `#6C737E`, `#FBBF24` gez/arpacık pikseli | Koyu kömür `#25282E`, yan şerit `#4E5663`, `#38BDF8` neon nişangah noktası |
| **1P Viewmodel Dinlenme Konumu** | `( +0.26, -0.24, -0.46 )` | `( +0.24, -0.22, -0.44 )` | `( +0.22, -0.21, -0.38 )` |
| **Atış Geri Tepmesi (1P Kick)** | Güçlü: `Z +0.11m`, yukarı eğim `pitch +0.16 rad`, toparlanma `240 ms` | Keskin seri: `Z +0.045m`, `pitch +0.05 rad`, toparlanma `95 ms` | Hafif titreşimli: `Z +0.025m`, `pitch +0.03 rad`, toparlanma `65 ms` |
| **Şarjör Doldurma Animasyonu** | `1.6 sn`: Silah sola `0.35 rad` yatar, 2 ritmik fişek yükleme dürtmesi, geri doğrulma | `1.8 sn`: Silah hafif aşağı iner (`Y -0.10`), alt şarjör düşer/takılır, sürgü çekme darbesi | `1.4 sn`: Hızlı yan çevirme (`roll +0.42 rad`), şarjör değişimi ve hızlı kalkış |
| **Namlu Parlaması (Muzzle Flash)** | Geniş 3 bloklu sarı-turuncu yıldız (`#FFF3B0` / `#FB923C`), `55 ms` | Keskin 2 bloklu sarı parlama (`#FEF08A` / `#F59E0B`), `40 ms` | Küçük hızlı açık sarı kıvılcım (`#FEF9C3`), `30 ms` |
| **Mermi İzi (Tracer — Pooled)** | 8 kısa saçma çizgisi (`0.014m` kalınlık, `#FDE68A`, `75 ms` ömür) | 1 belirgin ince iz (`0.018m` kalınlık, `#FEF3C7`, `85 ms` ömür) | 1 hızlı ince iz (`0.012m` kalınlık, `#E0F2FE`, `65 ms` ömür) |
| **Nişangah (Crosshair) Biçimi** | Geniş dairesel/köşeli 4 yay parantezi (`gap: 14px`, kalınlık `2px`) | Klasik keskin 4 çizgi artı (`gap: 6px`, uzunluk `8px`, kalınlık `2px`) | Kompakt dinamik 4 kısa çizgi (`gap: 8px`, uzunluk `6px`, ateşle `+6px` açılır) |
| **Web Audio API Ses Profili** | Düşük frekanslı tok patlama (`95→38 Hz` üçgen dalga + `180 ms` filtrelenmiş gürültü) | Orta-sert keskin mekanik seri atış (`220→85 Hz` testere + `75 ms` bant geçiren gürültü) | Hızlı tıkırtılı yüksek tempolu atış (`340→130 Hz` kare/üçgen + `45 ms` yüksek geçiren gürültü) |

### 6.1 Ortak Vuruş Hissiyatı ve Ses Olayları
- **Hitmarker**: Nişangah merkezinde `16×16px` çapraz `×` (dış `1px` koyu kontur). Normal isabet: `#FFFFFF` (`120 ms`), öldürücü vuruş: `#DA463E` / `#FF5A52` (`220 ms`, ölçek `1.25 → 1.0`).
- **İsabet & Öldürme Sesi**: İsabet anında yüksek keskin "tik" (`1650 Hz` kısa darbe `35 ms`); öldürmede çift harmonik tok onay (`880 Hz + 1320 Hz`, `110 ms`).
- **Hasar Yön Göstergesi**: Saldırganın oyuncunun bakış açısına göre bağıl açısı (`atan2`) hesaplanır; ekran merkezinden `110px` yarıçapta `60°` kırmızı yay (`#DA463E`, `opacity: 0.85 → 0`, `550 ms`) + kenarda hafif kırmızı vinyet (`rgba(218, 70, 62, 0.22)`) ve `80 ms` mikro kamera sarsıntısı (`±0.012 rad`).
- **Piksel Kıvılcım Parçacıkları (Pooled)**: Duvara isabette `4` açık gri-sarı piksel küpü (`0.06m`), rakibe/mankene isabette `6` parlak kırmızı-sarı kıvılcım (`0.07m`), `260 ms` yerçekimli dağılım.
- **Diğer Web Audio Sesleri**: Şarjör çıkarma/takma (2 kısa metalik klik), yürüyüş/koşu adım sesi (düşük hacimli kısa zemin vuruşu, eğilirken `%35` kısık), doğuş kalkanı sönme sesi, maç başı/sonu düdük/gong ve `SON VURUŞ` uyarı tonu.
