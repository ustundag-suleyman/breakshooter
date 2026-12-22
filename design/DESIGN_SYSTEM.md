# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.2`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.2'` (paket sürümü `0.2.0`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu; oyun içinde kutusuz, arkaplansız, keskin **pixel-art HUD**.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `docs/V0_2_SPEC.md`, `docs/PROJECT_SPEC.md` ve `AGENTS.md`.

---

## 1. Tasarım İlkeleri (`v0.2`)

1. **Siluet ve Takım Okunabilirliği**: AVM sahnesi canlı ve renkli olsa da sıcak pastel/krem/turkuaz/hardal mimari tonlarda tutulur; **Kırmızı (`#DC2626`)** ve **Mavi (`#2563EB`)** takım kıyafetleri koyu taktik yelek/kemer kontrastıyla 30 metre mesafeden bile haritadan anında ayrışır.
2. **Sıfır Gürültülü Kutusuz Pixel-Art HUD**: Can (`100`) ve silah/şarjör (`30 / 90`) göstergelerinde kutu, kenarlık ve cam panel kaldırılır; yüksek kontrastlı pixel-art tipografi + sert koyu drop-shadow ve 3 silaha özel piksel sprite ile 3D görüş alanı maksimumda tutulur.
3. **Anlık ve Gecikmesiz Vuruş Hissiyatı**: Yerel atış, duvar isabeti, kuru tetik ve şarjör sesleri sunucu RTT'si beklenmeden **0 ms yerel gecikmeyle** tetiklenir; merkezde kayan hasar sayısı (`-19`, `-88`), beyaz/kırmızı hitmarker, dairesel şarjör halkası ve havada genişleyen dinamik nişangah anlık geri bildirim verir.
4. **60+ FPS Disiplini**: Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; tüm dokular `16×16` / `32×32` prosedürel `CanvasTexture` + `THREE.NearestFilter` ile üretilir; detaylı 1P/3P silahlar model başına `10–14` basit `BoxGeometry` parçası kullanır (gölge haritası yok, dinamik tahsis yok).
5. **WCAG 2.1 Kontrast ve Netlik**: Ana arka plan `#484141` üzerinde tüm metin ve durum renkleri en az `4.5:1` (AA), kart yüzeyi `#332D2D` üzerinde `5.3:1 – 12.67:1` (AA+/AAA) kontrast sağlar. Tüm sayısal göstergeler `tabular-nums` ile kaymadan okunur.

---

## 2. UI Renk Sistemi ve CSS Tokenları (`tokens.css`)

### 2.1 Yüzey Katmanları (`#484141` Temelli)

| Token | Değer | Kullanım |
| :--- | :--- | :--- |
| `--bg-primary` | `#484141` | **Ana site ve menü arka planı** (şartname sabiti) |
| `--bg-surface` | `#332D2D` | Ana paneller, açık odalar, Nasıl Oynanır kartı, lobi takım sütunları |
| `--bg-elevated` | `#3E3737` | Hızlı Maç kutusu, modallar, 2 katmanlı silah kartları, ESC ayarlar paneli |
| `--bg-inset` | `#262121` | Form input dolguları, segmented control rayı, kod rozeti, sohbet alanı |
| `--bg-weapon-band` | `#171313` | **Silah kartı üst siyah tipi bandı** (`Pompalı Tüfek`, `Tam Otomatik Tüfek`, `Hafif Makineli Tüfek`) |
| `--bg-canvas-void` | `#1C1818` | 3D sahne yüklenme ekranı ve dış boşluk |
| `--bg-interactive` | `#524A4A` | İkincil butonlar, hover edilmiş oda/oyuncu satırları |
| `--bg-interactive-active` | `#5E5555` | Basılı ikincil buton ve aktif araç düğmesi |
| `--bg-glass` | `rgba(34, 29, 29, 0.84)` | Üst skor tabelası, Kill Feed, FPS/Ping, sağ üst aksiyon butonları, tablet kontrol tabanı |
| `--bg-backdrop` | `rgba(24, 20, 20, 0.78)` | Modallar, Maça Hazırlık, 5 sn ölüm ekranı, `ESC` menüsü ve maç sonu katmanı |

### 2.2 Ana Marka / Vurgu (`#DA463E`) ve Kontrast Kuralları

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#DA463E` | `#FFFFFF` (`15–16px 700`) ile `4.26:1` (AA Büyük/UI) | **Ana marka vurgusu**, Hızlı Maç ve birincil CTA butonları, odak halkası, aktif kenarlık, tablet Ateş butonu |
| `--accent-hover` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Birincil CTA hover durumu |
| `--accent-active` | `#B8312A` | `#FFFFFF` ile **`5.98:1` (AA)** | Birincil CTA basılı (active) durumu |
| `--accent-strong` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Küçük (`12–13px`) aktif segmented control seçimi ve kompakt dolu rozetler |
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#332D2D` üzerinde **`6.63:1` (AA+)** | Koyu zemin üzerinde marka metni, `v0.2` sürüm rozeti, Hızlı Maç alt ipucu, seçili silah başlığı |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.2` rozeti dolgusu, seçili silah kartı dolgusu, aktif sekme vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--text-on-accent` | `#FFFFFF` | Hover `#C83B33` üzerinde `5.09:1`, Active `#B8312A` üzerinde `5.98:1` | Dolu marka butonları ve aktif segmented öğeleri |

> **Kontrast Kuralı**: Koyu arka plan (`#484141` veya `#332D2D`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` (`2.34:1` / `3.17:1`) **kullanılmaz**; küçük vurgulu metinlerde her zaman `--accent-text` (`#FF9A94`, `>= 4.89:1`) kullanılır. `#DA463E` dolgulu CTA butonlarında metin en az `15px` ve `font-weight: 700` olarak yazılır; `12–13px` dolu segmented/rozet öğelerinde `--accent-strong` (`#C83B33`, `5.09:1`) kullanılır.

### 2.3 Kenarlıklar, Metin Hiyerarşisi ve Anlamsal Renkler

| Token | Değer | Kontrast (`#484141` / `#332D2D`) | Kullanım |
| :--- | :--- | :--- | :--- |
| `--border-subtle` | `rgba(250, 247, 245, 0.09)` | — | Kart dış sınırı, tablo ayırıcı, Nasıl Oynanır şerit ayırıcısı |
| `--border-default` | `rgba(250, 247, 245, 0.16)` | — | Input kenarlığı, ikincil buton, pasif silah kartı |
| `--border-strong` | `rgba(250, 247, 245, 0.30)` | — | Hover kart/input kenarlığı |
| `--border-accent` | `rgba(218, 70, 62, 0.65)` | — | `v0.2` rozeti, Hızlı Maç kutusu, seçili silah kartı, odak çerçevesi |
| `--text-primary` | `#FAF7F5` | `9.34:1` / `12.67:1` (AAA) | Başlıklar, silah adları, oyuncu adları, canlı skor, kutusuz HUD sayıları |
| `--text-secondary` | `#D8D0CE` | `6.56:1` / `8.90:1` (AA+/AAA) | Alt etiketler, siyah bant silah tipi metni, oda meta verisi |
| `--text-muted` | `#BDB3B1` | `4.86:1` / `6.59:1` (AA) | Placeholder, yedek mermi `/ 90` sönük tonu, yardımcı ipucu |
| `--text-disabled` | `#7F7574` | — | Devre dışı kontrol metni |
| `--status-success` | `#4ADE80` | `5.72:1` / `7.76:1` (AA+) | `>=55 FPS`, `<60 ms` ping, kopyalandı, bağlı |
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.09:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, düşük şarjör (`<= %25`), Host tacı, **SON VURUŞ**, kayan normal hasar |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.18:1` (AA) | `<40 FPS`, `>120 ms` ping, kritik can (`<= 30 HP`), biten dayanıklılık, boş mermi, hata, kick |
| `--status-info` | `#67CEFF` | `5.62:1` / `7.62:1` (AA+) | Doğuş koruması kalkanı, Poligon Antrenman CTA, sistem duyuruları |

### 2.4 Takım UI ve HUD Renk Tokenları (Kırmızı vs Mavi)

| Takım | Bar / İkon (`primary`) | Metin (`text`, AA) | Dolgu (`tint`) | Kenarlık (`border`) |
| :--- | :--- | :--- | :--- | :--- |
| **Kırmızı Takım (`red`)** | `#E5484D` | `#FF9A94` (`4.89:1` / `6.63:1`) | `rgba(229, 72, 77, 0.16)` | `rgba(255, 122, 115, 0.48)` |
| **Mavi Takım (`blue`)** | `#3B82F6` | `#8CC4FF` (`5.43:1` / `7.37:1`) | `rgba(59, 130, 246, 0.18)` | `rgba(140, 196, 255, 0.48)` |
| **İzleyici (`spectator`)** | `#A8A09E` | `#D8D0CE` (`6.56:1` / `8.90:1`) | `rgba(168, 160, 158, 0.14)` | `rgba(216, 208, 206, 0.28)` |

### 2.5 Doğrudan Kullanılabilir `tokens.css` Bloğu (`v0.2`)

```css
:root {
  /* === Ana Arka Plan (#484141) & Yüzeyler === */
  --bg-canvas-void: #1C1818;
  --bg-weapon-band: #171313;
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

  /* === Anlamsal Durumlar & HUD === */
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

  --hud-hp-critical: #FF5A52;
  --hud-stamina-fill: #FAF7F5;
  --hud-stamina-exhausted: #FF9088;
  --hud-damage-float: #FFF3D6;
  --hud-damage-kill: #FF6B63;
  --hud-shadow-pixel:
    2px 2px 0 rgba(16, 12, 12, 0.94),
    -1px -1px 0 rgba(16, 12, 12, 0.78),
    1px -1px 0 rgba(16, 12, 12, 0.78),
    -1px 1px 0 rgba(16, 12, 12, 0.78);

  /* === Tipografi === */
  --font-display: 'Space Grotesk', 'Inter', system-ui, -apple-system, sans-serif;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  --font-pixel: 'Silkscreen', 'Press Start 2P', 'JetBrains Mono', monospace;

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
  --z-touch: 28;
  --z-hud-controls: 30;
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

> **Font Yüklemesi (`frontend/index.html`)**: Mevcut `Inter`, `JetBrains Mono`, `Space Grotesk` Google Fonts bağlantısına **`Silkscreen:wght@400;700`** eklenir. `--font-pixel` yalnızca HUD sayıları (`100`, `30 / 90`, `-19`, `-88`) ve kısa ASCII göstergelerde kullanılır; Türkçe metinler her zaman `--font-sans` veya `--font-display` ile render edilerek Türkçe karakter (`ğ, ü, ş, ı, İ, ö, ç`) kusursuzluğu korunur.

---

## 3. Tipografi, Global Silah Kartları ve Temel UI Bileşenleri

### 3.1 Tipografi Ölçeği

| Stil | Aile | Boyut / Ağırlık | Satır / Harf | Kullanım |
| :--- | :--- | :--- | :--- | :--- |
| **Hero / Countdown** | Display | `48px` / `700` | `1.05` / `-0.03em` | 5 sn yeniden doğuş sayacı, `SON VURUŞ`, maç sonu skoru |
| **Pixel HUD Can (`HP`)** | Pixel | `44px` / `700` | `0.95` / `0.02em` | Sol alt kutusuz can sayısı (`100`), `--hud-shadow-pixel` |
| **Pixel HUD Şarjör** | Pixel | `34px` / `700` (`20px` yedek) | `1.0` / `0.02em` | Sağ alt kutusuz `30 / 90` mermi sayacı, `--hud-shadow-pixel` |
| **Pixel Kayan Hasar** | Pixel | `18px` (`22px` öldürme) / `700` | `1.0` / `0` | Nişangah sağ üstünde süzülen `-19`, `-88` |
| **HUD Üst Skor** | Mono | `28px` / `700` | `1.0` / `-0.02em` | Üst orta Kırmızı/Mavi skorlar (`tabular-nums`) |
| **Wordmark (`breakshooter`)** | Display | `24px` (Lobi `18px`) / `700` | `1.1` / `-0.03em` | Tümü küçük harf `breakshooter` + sağda `6px` `#DA463E` nokta + `[v0.2]` rozeti |
| **Heading 2** | Display | `20px` / `600` | `1.25` / `-0.015em` | Modal başlıkları, oda adı, ESC menü başlığı |
| **Heading 3 / Silah Adı** | Sans | `15–16px` / `700` | `1.25` / `-0.01em` | Panel başlıkları, silah kartı ana model adı (`Beretta Superpoze`) |
| **Silah Tip Bandı** | Sans | `11px` / `700` | `1.1` / `0.06em` | Üst siyah banttaki tüfek tipi (`POMPALI TÜFEK` / `Pompalı Tüfek`) |
| **Body** | Sans | `14px` / `400–500` | `1.45` / `0` | Form etiketleri, oda listesi, Nasıl Oynanır, sohbet, skor tablosu |
| **Caption / Kill Feed** | Sans | `12–13px` / `500–600` | `1.3` / `0.01em` | Kill Feed satırları, rozetler, kontrol ipuçları |
| **Mono Badge / FPS** | Mono | `11–13px` / `600` | `1.0` / `0.03em` | `v0.2`, `#A7K9P2`, `60 FPS`, `24 ms`, `<kbd>` |

### 3.2 Global Silah Adlandırma ve İki Katmanlı Silah Kartı Standardı

Sitedeki **TÜM ekranlarda** (Bekleme Lobisi, Maça Hazırlık `DeployOverlay`, 5 sn Ölüm Ekranı `DeathOverlay`, Poligon Antrenman HUD + ESC, Kill Feed ve ölüm bilgisi) eski `v0.1` adları (`12 Cal. Yarı Otomatik Tüfek`, `12 Cal.`) tamamen kaldırılır; aşağıdaki **iki katmanlı standart** uygulanır:

| `WeaponId` | Üst Siyah Bant (`typeLabel`) | Alt Ana Ad (`name`) | Kill Feed / Kompakt (`shortName`) | Hasar (-%20) | Şarjör (`magazineSize`) | Yedek (`reserveAmmo`) | Toplam | Rol Etiketi |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `shotgun` | **Pompalı Tüfek** | **Beretta Superpoze** | `Beretta Superpoze` | `8×11` (maks. 88) | `6` | `24` | `30` | `Yakın Mesafe · Yıkıcı` |
| `rifle` | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | `19` | `30` | `90` | `120` | `Orta-Uzak · Dengeli` |
| `smg` | **Hafif Makineli Tüfek** | **M11 UZI** | `M11 UZI` | `12` | `32` | `128` | `160` | `Çok Seri · +%10 Hız` |

#### İki Katmanlı Silah Kartı Görsel Anatomisi (`WeaponCardGrid`)

```text
+------------------------------------------+  <- border: 1.5px solid --border-default (seçilince 2px #DA463E)
| ▓▓▓ POMPALI TÜFEK             [1] ✓ SEÇİLİ|  <- Üst Siyah Bant (--bg-weapon-band #171313, padding: 6px 12px)
+------------------------------------------+  <- 1px solid rgba(250,247,245,0.10)
|   [ 64×24 Pixel-Art Silah Silueti ]      |  <- Opsiyonel/önerilen 1x piksel önizleme (64–84px genişlik)
|   Beretta Superpoze                      |  <- 16px 700 --text-primary
|   Yakın Mesafe · Yıkıcı                  |  <- 12px 500 --text-secondary
|   Hasar: 8×11  ·  Şarjör: 6 / 24         |  <- 12px Mono --text-muted (tabular-nums)
+------------------------------------------+
```

- **Üst Siyah Bant (`.weapon-card-band`)**: Tam kenardan kenara (`overflow: hidden` kart köşeleriyle kesilir), arka plan `#171313` (`--bg-weapon-band`), solda tüfek tipi (`typeLabel`, `11px 700`, `--text-secondary`; kart seçiliyse `--accent-text` `#FF9A94` ve sol kenarda `3px solid #DA463E` vurgu), sağda varsa kısayol tuşu `[1]`/`[2]`/`[3]` ve seçiliyse `✓ SEÇİLİ` rozeti.
- **Kart Gövdesi (`.weapon-card-body`)**: Arka plan `--bg-elevated` (`#3E3737`), seçili kartta `--accent-tint` katmanı + `box-shadow: 0 0 0 1px rgba(218, 70, 62, 0.35)`. Alt başlıkta silahın model adı (`name`) kesinlikle siyah bandın **hemen altında** en büyük metin olarak yer alır.
- **Kill Feed & Ölüm Bilgisi Kuralı**:
  - Kill Feed satırında kompakt model adı (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`) gösterilir; tooltip (`title`) iki katmanı birden (`Pompalı Tüfek — Beretta Superpoze`) verir.
  - 5 sn Ölüm Ekranı (`DeathOverlay`) öldüren satırında iki katman birlikte görünür: `Kaptan_99 seni [Tam Otomatik Tüfek] Sarsılmaz MPT-76 ile vurdu.`

### 3.3 Minimal Kutusuz Pixel-Art HUD Bileşen Tasarımı (`v0.2`)

Oyun içinde sol alt ve sağ alt panellerdeki tüm `--bg-glass` kutular, kenarlıklar ve arka plan dolguları **kaldırılır**.

#### A. Sol Alt — Kutusuz Pixel Can + Koşullu Dayanıklılık Çizgisi
- **Yerleşim**: `left: 26px; bottom: 24px;` (`pointer-events: none`).
- **Can Sayısı**:
  - Saf `--font-pixel` (`44px 700`), `tabular-nums`, `text-shadow: var(--hud-shadow-pixel)`.
  - Normal (`31–100 HP`): `#FAF7F5`, yanında küçük pixel kalp/artı glifi (`14×14px` `#DA463E` veya `#FAF7F5`) + `HP` (`14px` `--font-pixel`, `opacity: 0.78`).
  - Kritik Can (`<= 30 HP`): Sayı `--hud-hp-critical` (`#FF5A52`) olur ve `900ms` yumuşak nabız (`opacity: 1 → 0.72 → 1`) uygular (`prefers-reduced-motion` açıksa sabit kırmızı).
- **Koşullu Pixel Dayanıklılık (Stamina) Çizgisi**:
  - Can sayısının `6px` altında, `width: 112px; height: 5px;`, kutu veya kart kapsülü **yoktur** (yalnızca `1px` koyu pixel gölge çerçevesi + keskin `border-radius: 0`).
  - **Görünürlük Kuralı**: `stamina >= 99.5 && !sprintExhausted` iken **tamamen gizlenir (`opacity: 0`)**; yalnızca koşarken (`stamina < 100`) veya yorgunken (`sprintExhausted === true`) `120ms` geçişle belirir.
  - **Renk & Eşik**: Normal kullanımda `#FAF7F5` dolgu; `sprintExhausted === true` iken dolgu `--hud-stamina-exhausted` (`#FF9088`) olur ve `%25` noktasında `1px` dikey kilit işareti görünür (`>= 25%` dolunca normale döner).

#### B. Sağ Alt — Kutusuz Pixel-Art Silah Görseli + Şarjör / Yedek Sayacı
- **Yerleşim**: `right: 26px; bottom: 24px;` sağa hizalı sütun (`align-items: flex-end; gap: 4px; pointer-events: none`).
- **Aktif Silah Pixel-Art Görseli (`.hud-weapon-sprite`)**:
  - Her 3 silah için ayrı, keskin `shape-rendering="crispEdges"` SVG piksel taslağı (`viewBox="0 0 64 24"`, ekranda `128×48px` — 2× tam piksel ölçeği, `filter: drop-shadow(2px 2px 0 rgba(16,12,12,0.92))`).
  - **3 Silah Pixel-Art SVG Taslak Rehberi** (namlu sola veya sağa tutarlı; HUD sağ altta olduğundan **namlu sola `-X` bakan** profil daha doğal akış verir):

| Silah | Piksel Siluet Ayırt Edicileri (`64×24` ızgara, namlu solda) | Ana Piksel Renkleri |
| :--- | :--- | :--- |
| **Beretta Superpoze** | `x:2..34, y:7..8` üst namlu + `x:2..34, y:10..11` alt namlu (arada `1px` koyu boşluk!), `x:4..6, y:6` pirinç arpacık, `x:34..44, y:7..13` parlak gümüş-çelik işlemeli baskül + üst kırma mandalı (`x:42..45, y:6`), `x:16..33, y:11..14` ceviz el kundağı, `x:44..61, y:10..19` eğimli ceviz dipçik, `x:40..45, y:13..16` tetik korkuluğu | Çelik namlu `#2C323B` / `#4A5260`, Baskül `#B6C0CC` / `#8A95A5`, Ceviz ahşap `#9A5A32` / `#6E3D1E`, Pirinç `#FBBF24` |
| **Sarsılmaz MPT-76** | `x:2..6, y:8..11` alev gizleyen, `x:6..14, y:9..10` ince namlu, `x:14..32, y:7..13` soğutma yarıklı (`3` koyu yatay delikli) taktik el kundağı, `x:14..46, y:6` tam boy tırtıklı Picatinny üst ray + `x:15, y:4..5` ön nişangah + `x:43, y:4..5` arka nişangah, `x:32..47, y:7..13` gövde, `x:33..39, y:13..21` dikdörtgen 7.62 şarjör, `x:42..46, y:13..20` eğimli kabza, `x:47..62, y:7..15` ayarlanabilir dipçik | Mat grafit `#353B45`, Ray `#7A8290`, El kundağı `#4B5360`, Şarjör & namlu `#22262E`, Nişangah pikseli `#FAF7F5` |
| **M11 UZI** | `x:10..16, y:9..10` kısa namlu + `x:16..19, y:8..11` tırtıklı namlu somunu, `x:19..46, y:7..13` kompakt kömür kutu gövde, `x:27..31, y:5..6` üst çıkıntılı kurma kolu, `x:20, y:5..6` ve `x:44, y:5..6` yan kulakçıklı nişangahlar, `x:29..36, y:13..20` kabza + içinden aşağı uzanan `x:31..35, y:20..24` uzun dikey şarjör, `x:46..60, y:8..14` ince açık tel dipçik (ortası boş `2px` çerçeve) | Kömür gövde `#282C34`, Üst/yan vurgu `#505866`, Şarjör `#3E4654`, Tel dipçik `#858E9C`, Arpacık `#67CEFF` |

- **Şarjör / Yedek Sayacı**:
  - Format: **`30`** (`34px` `--font-pixel`, `#FAF7F5`) **`/ 90`** (`20px` `--font-pixel`, `#BDB3B1`), `--hud-shadow-pixel`.
  - Durum renkleri: Şarjör `<= %25` iken ana sayı `#FBBF24`; şarjör `0` iken `#FF9088`; hem şarjör hem yedek `0 / 0` iken iki sayı da `#FF9088` olur.
  - **Kaldırılan Öğe**: Eski sağ alt yatay doldurma çubuğu (`Dolduruluyor...`) ve kontrol metni kaldırılır; şarjör dolum ilerlemesi artık **ekran merkezindeki dairesel halkada** gösterilir.

#### C. Merkez — Dinamik Nişangah, Kayan Hasar Sayısı ve Dairesel Şarjör Halkası
1. **Dinamik Nişangah (Havada Belirgin Genişleme)**:
   - Zemin (ayakta durma): `Beretta Superpoze` (`r: 14px` 4 yay parantezi), `Sarsılmaz MPT-76` (`gap: 6px, len: 8px` 4 çizgi artı), `M11 UZI` (`gap: 8px, len: 6px` kompakt 4 çizgi).
   - Eğilirken (`isCrouching`): `-2px` daralır.
   - **Havadayken (`!isGrounded`)**: `crosshairSpreadPx` yumuşakça (`lerp ~12/sn`) **`+20 px`** genişler (`Beretta` yay yarıçapı belirgin büyür, `MPT-76` ve `UZI` kolları dışa açılır); yere inildiğinde `160ms` içinde hızla toparlanır.
2. **Yumuşak Kayan Hasar Sayısı (`FloatingDamageNumber`)**:
   - Çok oyunculuda `match:hit_confirm` ve Poligon'da hedef isabeti geldiğinde nişangahın **sağ üstünde** (`offsetX: +18..+30px`, `offsetY: -14..-22px`) belirir.
   - Metin formatı: `-19`, `-12`, `-88` (pompalı tek atışta isabet eden saçmaların toplamı tek sayı olarak, ör. `-66` veya `-88`).
   - Animasyon (`650ms`, GPU `transform + opacity`): `0→70ms` yumuşak giriş (`scale 0.85 → 1.05`, `opacity 0 → 1`), `70→650ms` yukarı süzülme (`translateY(0 → -26px)` + hafif yatay yayılım `±6px` havuz sırasına göre çakışmayı önlemek için), son `240ms` yumuşak sönme (`opacity 1 → 0`).
   - En fazla `6` aktif kayan sayı (sabit havuz/ring listesi). Normal hasar `--hud-damage-float` (`#FFF3D6`), öldürücü vuruş `--hud-damage-kill` (`#FF6B63`, `22px`).
3. **Merkez Dairesel Şarjör Doldurma Halkası (`CenterReloadRing`)**:
   - `isReloading === true` iken ekran tam ortasında (`48×48px` SVG, nişangah etrafında) görünür.
   - Geometri: `cx=24, cy=24, r=18`, `strokeWidth=3`, arka iz halkası `rgba(18, 14, 14, 0.58)`, dolan yay `#FAF7F5` (son `%20`'de veya vurguda `#DA463E`), `transform="rotate(-90 24 24)"`, `strokeDasharray = 2πr ≈ 113.1`, `strokeDashoffset = 113.1 * (1 - reloadProgress)`.
   - Doldurma bitince `100ms` yumuşakça kaybolur; nişangah çizgileri doldurma boyunca `opacity: 0.35` ile sönükleşir.

### 3.4 Çekirdek Arayüz Bileşenleri (Ana Ekran & Modallar)
- **Marka Wordmark (`BrandMark`)**: `breakshooter` (`--text-primary`) + `6px` `#DA463E` piksel nokta (`border-radius: 2px`) + `v0.2` rozeti (`--accent-tint`, `--accent-text`, `1px solid --border-accent`, `--font-mono`).
- **Hızlı Maç Kutusu (`.quick-match-box`)**: `--bg-elevated` (`#3E3737`), `1px solid var(--border-accent)`, `border-radius: var(--radius-md)`, `padding: 12px`, `box-shadow: inset 0 1px 0 rgba(218, 70, 62, 0.22)`. İçeride `1v1 | 2v2 | 3v3 | 4v4` kompakt segmented control + `#DA463E` tam genişlik `Hızlı Maç` butonu + varsa uyarı satırı (`.quick-match-notice`: `--status-warning-tint`, `--status-warning`, `1px solid --status-warning-border`).
- **Nasıl Oynanır Kartı (`.how-to-play-panel`)**: Breakball düzeninde, `--bg-surface` (`#332D2D`), `2` sütunlu (mobilde `1` sütun) tuş ızgarası + alt kısayol şeridi (`--bg-inset` rozet `<kbd>` tuşları).
- **Tablet Dokunmatik Kontrolleri**: En az `48×48px` dokunma alanı (Ateş `76×76px`, Zıpla/Eğil/Şarjör `56×56px`, Joystick tabanı `132×132px`), `touch-action: none; user-select: none; -webkit-user-select: none;`, yarı saydam koyu cam (`rgba(28, 24, 24, 0.58)`), ince `#FAF7F5` `rgba(..., 0.28)` kenarlık; aktif/basılı durumda `#DA463E` kenarlık ve iç parlaklık.
- **Odak ve Hareket**: `:focus-visible { outline: 2px solid #DA463E; outline-offset: 2px; }`. `prefers-reduced-motion` aktifken kayan hasar hareketi sabit sönmeye, ekran sarsıntısı kapalıya döner.

---

## 4. 3D Pixel-Art AVM Doku ve Işıklandırma Paleti

### 4.1 Three.js Dokulama ve Işık Kuralları (60+ FPS)
- **Prosedürel `CanvasTexture`**: Tüm AVM yüzey dokuları çalışma anında `32×32` piksel (küçük detaylar `16×16`) offscreen `<canvas>` ile üretilir (`THREE.NearestFilter`, `generateMipmaps = false`, `SRGBColorSpace`, `RepeatWrapping`, `1.0` tekrar = `2.0m × 2.0m`).
- **Hızlı Işıklandırma (Dinamik Gölge Haritası YOK)**:
  - `HemisphereLight(0xFFFDF5, 0x5C534E, 1.15)`
  - `DirectionalLight(0xFFF6E8, 0.72)` yön `(0.45, 1.0, 0.35)` (`castShadow = false`)
  - `DirectionalLight(0xCFE8FF, 0.25)` ters dolgu yön `(-0.4, 0.6, -0.5)`

### 4.2 14 Birleştirilebilir AVM Materyal Paleti (`AVM_MAP_SPEC.md` v0.2 ile 1:1 Eşli)

| Materyal ID | Çözünürlük | Ana Hex Paleti (Piksel Deseni) | Kullanım Alanı (`v0.2` Yükseklikleri) |
| :--- | :--- | :--- | :--- |
| `mall_floor_tile` | `32×32` | `#E8DFD1`, `#DDD2C0`, derz `#C4B7A3`, köşe kare `#CFC3B0` | AVM tek katlı parlak karo zemini |
| `mall_ceiling_grid` | `32×32` | `#E4E8EE` panel, `#B7C2D0` ızgara, `#F5FCFF` + `#BDE6FF` LED | Kapalı AVM tavanı (`Y = 6.0m`) |
| `mall_wall_base` | `32×32` | `#DFD6C7` sıva, `#C9BEB0` süpürgelik, `#52A7A1` + `#E09F52` şerit | Dış yan duvarlar, spawn kalkan duvarları, orta paravan |
| `spawn_wall_red` | `32×32` | `#D8CFC2` duvar + üstte `#C94545` / `#8F2D2D` Kırmızı Takım şeridi | Kuzey Kırmızı Spawn arka duvarı (`Z = -26`) |
| `spawn_wall_blue` | `32×32` | `#D8CFC2` duvar + üstte `#3B6FD4` / `#264B96` Mavi Takım şeridi | Güney Mavi Spawn arka duvarı (`Z = +26`) |
| `mall_column` | `32×32` | `#F0E8DC` taş blok, `#D2C5B4` derz, `#B89F7D` başlık | Yemek koridoru ve giriş taşıyıcı kolonları |
| `shop_facade_teal` | `32×32` | `#3A9691` cephe, `#276E6A` çerçeve, `#9CE5E0` vitrin camı + `#F5D76E` | Mağaza koridoru turkuaz vitrinler & teknoloji mağazası |
| `shop_facade_coral` | `32×32` | `#E08B58` kayısı-mercan cephe, `#B3643B` çerçeve, `#FCE3B4` tente | Mağaza koridoru arcade/oyuncak mağazası & sütunlar |
| `food_facade_warm` | `32×32` | `#D9A648` hardal-bal cephe, `#A87B2D` ahşap çıta, `#FFF0C2` menü | Yemek koridoru restoran cepheleri |
| `cover_wood_bench` | `16×16` | `#B87D4B`, `#9E6639`, `#7D4E2A` tahta çıtalar + `#5E5754` ayak | Tüm **`0.78 m`** tırmanılabilir alçak bank ve stantlar |
| `cover_counter_tile` | `16×16` | `#6E7885` üst mermer, `#9AA4B0` parlama, `#545C66` alt mozaik | Tüm **`0.88 m`** tırmanılabilir tezgah, ada ve servis barları |
| `cover_planter_green` | `16×16` | Alt `10px`: `#B8A896` taş saksı; üst `6px`: `#3CA652` / `#6CD47A` yaprak | Orta Meydan **`0.88 m`** tırmanılabilir çiçeklikler |
| `fountain_stone` | `32×32` | `#C8BFB0` / `#AEA494` kesme taş tuğla + üst kenar `#E8E1D5` | Orta Meydan fıskiye taş havuz tabanı (**`0.88 m`**) |
| `fountain_water` | `16×16` | `#38BDF8`, `#0EA5E9`, `#BAE6FD` köpük (`emissive: #0C4A6E`, `0.25`) | Orta Meydan fıskiye kulesi (**`0.88 m – 1.72 m`**) |

---

## 5. Gerçek İnsan Oranlı 3D Pixel-Art Karakter Tasarımı

### 5.1 Fizik ve Çarpışma Ölçüleri (Ortak `shared/` Sabitleri)

| Parametre | Ayakta (`standing`) | Eğilirken (`crouching`) | Açıklama |
| :--- | :--- | :--- | :--- |
| **Toplam Boy (`height`)** | **`1.80 m`** | **`1.25 m`** | Gerçek insan oranları |
| **Göz / Kamera Yüksekliği (`eyeHeight`)** | **`1.62 m`** | **`1.06 m`** | `0.78 m` ve `0.88 m` siperlerin üstünden eğilerek nişan alınabilir; zıplayarak (`1.068 m`) hepsinin üstüne çıkılabilir |
| **Gövde Genişliği / Derinliği** | **`0.70 m × 0.70 m`** | **`0.70 m × 0.70 m`** | Yarı genişlik (`halfWidth`) = **`0.35 m`** |
| **İsabet Kutusu (Hitbox)** | `0.70 × 1.80 × 0.70 m` | `0.70 × 1.25 × 0.70 m` | Headshot çarpanı **yoktur**; tek gövde kutusu |

### 5.2 Eklemli Parça Ölçüleri, Takım Paletleri ve Animasyonlar
- Parça hiyerarşisi (`leftLeg`, `rightLeg`, `torso`, `head`, `leftArm`, `rightArm`, `weaponSocket`), Kırmızı (`#DC2626` / `#7F1D1D` / `#FFE4E2`) ve Mavi (`#2563EB` / `#1E3A8A` / `#E0F2FE`) takım paletleri, `2 sn` yarı saydam kalkan kutusu (`#67CEFF`, `opacity: 0.26`), `90 ms` beyaz hit flash ve yalnızca takım arkadaşı üst isim etiketi `v0.1` ile korunur.
- **Koşu Dayanıklılığı Animasyonu (`v0.2`)**: `sprintExhausted === true` veya `stamina <= 0` olduğunda karakter yürüyüş hızına (`5.5 m/s`) ve yürüyüş salınım frekansına (`9 rad/s`) iner; 1P viewmodel bob salınımı da eş zamanlı yürüyüş temposuna düşer.

---

## 6. Detaylı 1P / 3P Pixel-Art 3D Silah Modelleme Rehberi (`WeaponModels.ts`)

Tüm 3 silah **aynı 3D modeli** hem birinci şahıs viewmodel (`VIEWMODEL_SCALE = 0.26`, `camera` alt grubu) hem üçüncü şahıs el modeli (`weaponSocket`) için paylaşır. Namlu yönü `-Z`, toplam parça sayısı model başına `11–14` basit `BoxGeometry` + `MeshLambertMaterial` ile sınırlı tutularak **60+ FPS** korunur (paylaşımlı materyaller, gölgesiz, sıfır per-frame tahsis).

### 6.1 Pompalı Tüfek — **Beretta Superpoze** (`shotgun`, ~`0.92 m`)

Klasik üst üste çift namlulu kırma av/spor tüfeği; diğer iki silahtan açık ceviz ahşabı, parlak çelik baskülü ve ikiz namlu profiliyle anında ayrışır.

| Parça | Boyut `(W × H × D)` | Konum `(x, y, z)` / Eğim | Renk (`#hex`) | Detay & Rol |
| :--- | :--- | :--- | :--- | :--- |
| `upperBarrel` | `0.036 × 0.036 × 0.52` | `(0, 0.044, -0.34)` | `#262B33` | Üst namlu (koyu menevişli çelik) |
| `lowerBarrel` | `0.036 × 0.036 × 0.50` | `(0, 0.004, -0.33)` | `#2F3540` | Alt namlu (üst namlunun tam altında) |
| `barrelRib` | `0.020 × 0.012 × 0.49` | `(0, 0.066, -0.33)` | `#474F5E` | Üst havalandırmalı nişangah bandı (ara namlu şeridi) |
| `interBarrelSpacer` | `0.028 × 0.010 × 0.44` | `(0, 0.024, -0.31)` | `#1B1F26` | İki namlu arasındaki gölge kanalını belirginleştirir |
| `brassBead` | `0.012 × 0.014 × 0.014` | `(0, 0.077, -0.57)` | `#FBBF24` | Klasik parlak **pirinç arpacık** |
| `receiverSteel` | `0.068 × 0.088 × 0.19` | `(0, 0.014, 0.01)` | `#B6C0CC` | **İşlemeli çelik baskül** (parlak gümüş-çelik) |
| `receiverEngrave` | `0.072 × 0.042 × 0.13` | `(0, 0.018, 0.01)` | `#8893A3` | Baskül yan yüzünde 2 tonlu piksel gravür katmanı |
| `topBreakLever` | `0.022 × 0.016 × 0.075` | `(0, 0.063, 0.07)` | `#525B69` | Baskül üstü **üst kırma mandalı** |
| `forendWalnut` | `0.064 × 0.056 × 0.24` | `(0, -0.016, -0.22)` | `#9A5A32` | Ceviz ahşap el kundağı (alt namluyu sarar) |
| `forendCheckering` | `0.068 × 0.028 × 0.14` | `(0, -0.016, -0.22)` | `#754120` | El kundağı tırtıklı koyu ceviz tutuş bandı |
| `stockWalnut` | `0.060 × 0.108 × 0.30` | `(0, -0.044, 0.27)`, `rotX: +0.16` | `#844A26` | Ceviz ahşap dipçik |
| `buttPad` | `0.062 × 0.112 × 0.028` | `(0, -0.068, 0.42)`, `rotX: +0.16` | `#232020` | Siyah kauçuk dipçik tabanı |
| `wristGrip` | `0.048 × 0.088 × 0.11` | `(0, -0.048, 0.13)`, `rotX: -0.45` | `#754120` | Eğimli ceviz kabza boynu |
| `triggerGuard` | `0.024 × 0.036 × 0.078` | `(0, -0.045, 0.03)` | `#3C434F` | Çelik tetik korkuluğu |

- **1P Dinlenme / Tepme**: Dinlenme `(0.26, -0.24, -0.46) * 0.26`, güçlü tepme `Z +0.11`, `pitch +0.16 rad`, toparlanma `240 ms`.
- **Şarjör Animasyonu (`1.6 sn`)**: Namlu grubu (`barrelPivot`, `z = -0.08`) öne doğru **`0.55 rad` kırılır** (baskül açılır), 2 hızlı fişek yükleme darbesi ardından sertçe kapanır.

### 6.2 Tam Otomatik Tüfek — **Sarsılmaz MPT-76** (`rifle`, ~`0.88 m`)

Modern Türk piyade tüfeği silueti: tam boy üst Picatinny ray, ön/arka nişangah blokları, soğutma yarıklı taktik el kundağı, alev gizleyen ve düz 7.62 şarjör.

| Parça | Boyut `(W × H × D)` | Konum `(x, y, z)` / Eğim | Renk (`#hex`) | Detay & Rol |
| :--- | :--- | :--- | :--- | :--- |
| `upperReceiver` | `0.072 × 0.058 × 0.30` | `(0, 0.028, 0.00)` | `#353B45` | Mat grafit üst gövde |
| `lowerReceiver` | `0.066 × 0.044 × 0.24` | `(0, -0.020, 0.02)` | `#2A2F38` | Alt gövde + şarjör yuvası |
| `picatinnyRail` | `0.044 × 0.018 × 0.52` | `(0, 0.064, -0.11)` | `#7A8290` | **Tam boy üst Picatinny ray** (gövde + el kundağı boyunca) |
| `rearSightBlock` | `0.042 × 0.032 × 0.034` | `(0, 0.086, 0.10)` | `#242830` | Arka taktik gez bloğu (üst kenarda `#FAF7F5` mikro piksel) |
| `frontSightBlock` | `0.026 × 0.036 × 0.028` | `(0, 0.088, -0.35)` | `#242830` | Ön katlanır arpacık bloğu (merkezde `#FBBF24` uç) |
| `handguardBody` | `0.066 × 0.072 × 0.26` | `(0, 0.016, -0.27)` | `#4A525F` | Taktik el kundağı |
| `coolingSlots` | `0.071 × 0.018 × 0.20` | `(0, 0.022, -0.27)` | `#1D2128` | İki yanda yatay **soğutma yarığı** kontrast şeridi (2 şerit üst/alt) |
| `barrel` | `0.028 × 0.028 × 0.17` | `(0, 0.024, -0.48)` | `#20242B` | 7.62 namlu çıkıntısı |
| `flashHider` | `0.038 × 0.038 × 0.062` | `(0, 0.024, -0.58)` | `#171A20` | Yarıklı **alev gizleyen** |
| `mag762` | `0.042 × 0.175 × 0.082` | `(0, -0.112, -0.08)`, `rotX: +0.08` | `#232730` | Düz-hafif açılı **7.62×51 şarjör** (kaburgalı koyu gövde) |
| `pistolGrip` | `0.046 × 0.118 × 0.060` | `(0, -0.088, 0.09)`, `rotX: -0.26` | `#21252C` | Ergonomik kabza |
| `chargingHandle` | `0.056 × 0.018 × 0.036` | `(0, 0.048, 0.15)` | `#626A78` | Arka/yan kurma kolu |
| `adjStock` | `0.058 × 0.106 × 0.23` | `(0, 0.002, 0.27)` | `#2E343D` | Ayarlanabilir MPT-76 dipçik + yanak desteği |

- **1P Dinlenme / Tepme**: Dinlenme `(0.24, -0.22, -0.44) * 0.26`, keskin seri tepme `Z +0.045`, `pitch +0.055 rad`, toparlanma `95 ms`.
- **Şarjör Animasyonu (`1.8 sn`)**: Gövde hafif aşağı iner (`Y -0.10`), `mag762` dikey düşüp yeni şarjör oturur, son `%18`'de `chargingHandle` geriye çekilip bırakılır.

### 6.3 Hafif Makineli Tüfek — **M11 UZI** (`smg`, ~`0.56 m`)

Kısa, kompakt, kutu gövdeli hafif makineli; üst kurma kolu, kabza içi dikey şarjör ve ince tel dipçik ile anında tanınır.

| Parça | Boyut `(W × H × D)` | Konum `(x, y, z)` / Eğim | Renk (`#hex`) | Detay & Rol |
| :--- | :--- | :--- | :--- | :--- |
| `boxReceiver` | `0.066 × 0.084 × 0.26` | `(0, 0.014, -0.02)` | `#272B33` | **Kompakt kutu gövde** (damgalı kömür çelik) |
| `receiverRib` | `0.070 × 0.024 × 0.21` | `(0, 0.014, -0.02)` | `#3F4652` | Yan gövde takviye çizgisi |
| `topChargingKnob` | `0.030 × 0.028 × 0.034` | `(0, 0.068, -0.03)` | `#687180` | **Üst çıkıntılı kurma kolu** (UZI imza detayı) |
| `barrelNut` | `0.044 × 0.044 × 0.036` | `(0, 0.018, -0.165)` | `#4D5563` | Tırtıklı namlu somunu |
| `shortBarrel` | `0.026 × 0.026 × 0.105` | `(0, 0.018, -0.23)` | `#1A1D23` | Kısa namlu |
| `sightEarsFront` | `0.040 × 0.024 × 0.022` | `(0, 0.066, -0.13)` | `#353B45` | Yan korumalı ön nişangah kulakçıkları (ortada `#67CEFF` nokta) |
| `sightEarsRear` | `0.040 × 0.024 × 0.022` | `(0, 0.066, 0.09)` | `#353B45` | Arka nişangah kulakçıkları |
| `gripHousing` | `0.048 × 0.112 × 0.064` | `(0, -0.072, -0.01)`, `rotX: -0.06` | `#1E2128` | Dikey UZI kabzası (merkezde konumlanmış) |
| `inGripMag` | `0.032 × 0.195 × 0.042` | `(0, -0.145, -0.01)`, `rotX: -0.06` | `#464F5E` | **Kabza içi uzun dikey şarjör** (kabza altından net sarkar) |
| `wireStockTop` | `0.014 × 0.014 × 0.17` | `(0.020, 0.036, 0.19)` | `#7E8796` | Üst tel dipçik kolu (çift taraf veya ince çerçeve) |
| `wireStockBot` | `0.014 × 0.014 × 0.17` | `(-0.020, -0.010, 0.19)` | `#7E8796` | Alt tel dipçik kolu |
| `wireStockButt` | `0.052 × 0.078 × 0.018` | `(0, 0.012, 0.275)` | `#565E6B` | Katlanır tel dipçik omuz plakası |

- **1P Dinlenme / Tepme**: Dinlenme `(0.22, -0.21, -0.38) * 0.26`, hızlı titreşimli tepme `Z +0.028`, `pitch +0.035 rad`, toparlanma `65 ms`.
- **Şarjör Animasyonu (`1.4 sn`)**: Gövde hızlıca yan yatar (`roll +0.44 rad`), `inGripMag` kabzanın içinden kayıp çıkar ve yeni şarjör oturur, finalde `topChargingKnob` arkaya çekilir.

### 6.4 Havada Dağılım, Mermi İzi ve Gecikmesiz Çok Katmanlı Ses Profili (`v0.2`)

#### A. Gecikme Giderimi ve Çift Ses Engelleme Mimarisi
- `new AudioContext({ latencyHint: 'interactive' })` ile minimum ses tamponu açılır.
- İlk kullanıcı etkileşiminde (`pointerdown` / `keydown`) `ctx.resume()` + `1` örneklik sessiz tampon oynatılarak tarayıcı ses hattı **anında ısıtılır (warm-up)**; ilk atışta dahi 0 ms gecikme elde edilir.
- **0 ms Yerel Tetikleme**:
  - Yerel oyuncu ateş ettiğinde: yerel silah sesi + yerel öngörülen duvar isabet sesi anında çalar.
  - Yerel oyuncu `ammo === 0 && reserveAmmo === 0` iken tetiğe bastığında: anında **kuru tetik** sesi çalar (atış gönderilmez / reload başlamaz).
  - Yerel oyuncu `R` bastığında (veya boş şarjörde otomatik reload başladığında): çok aşamalı reload sesi zamanlaması anında başlar.
  - Sunucudan geri gelen `match:shot` olayında `event.shooterId === localPlayerId` ise atış ve duvar isabet sesi **tekrar çalınmaz** (diğer oyuncular için mesafeye göre kısılıp çalınır).

#### B. Çok Katmanlı Prosedürel Ses Reçeteleri (`AudioEngine.ts`)

| Ses Olayı | Çok Katmanlı Tasarım & Süre | Karakter & Farklılaşma |
| :--- | :--- | :--- |
| **Beretta Superpoze Atışı** | 1) Derin gövde patlaması (`115→34 Hz` üçgen, `170 ms`) + 2) Keskin ağız çatlağı (`1800→420 Hz` bant/alçak geçiren gürültü, `140 ms`) + 3) AVM salon yansıması (`45 ms` gecikmeli `900 Hz` düşük geçiren kısa yankı kuyruğu, `%24` seviye) | Ağır, doygun çift namlu gümbürtüsü |
| **Sarsılmaz MPT-76 Atışı** | 1) 7.62 supersonic crack (`3200→1100 Hz` keskin transient, `28 ms`) + 2) Mekanik sürgü gövdesi (`210→78 Hz` testere, `80 ms`) + 3) Kısa AVM salon slapback (`38 ms` gecikme, `%18` seviye) | Keskin, otoriter piyade tüfeği çatlağı |
| **M11 UZI Atışı** | 1) Sıkı 9mm patlama (`360→125 Hz` kare/üçgen, `48 ms`) + 2) Hızlı metalik bolt tıklaması (`2600 Hz` `16 ms`) + 3) Çok kısa yüksek geçiren gürültü + hafif mekan yansıması (`30 ms`, `%14`) | Seri, ritmik ve kompakt mekanizma sesi |
| **Kuru Tetik (Boş Mermi `0/0`)** | Çift kısa metalik darbe (`2400 Hz` `14 ms` + `4100 Hz` `10 ms`, `18 ms` aralıklı), sıfır bas | Boş şarjör+yedek bittiğinde net mekanik uyarı |
| **Çok Aşamalı Şarjör Sesi** | **Superpoze (`1.6s`)**: `0.05s` baskül kırma tıkı -> `0.55s` & `0.95s` 2 fişek yerleştirme -> `1.42s` ağır çelik kapama. **MPT-76 (`1.8s`)**: `0.12s` mandal -> `0.35s` çıkarma sürtünmesi -> `1.05s` tok oturtma -> `1.48s` sürgü şaklaması. **UZI (`1.4s`)**: `0.10s` kabza çıkarma -> `0.78s` dikey oturtma -> `1.18s` üst kurma kolu çekme | Her silahın animasyonuyla faz-kilitli metalik mekanik sesler |
| **Oyuncuya İsabet (Hit)** | Organik tok darbe (`145→72 Hz` sinüs/üçgen, `45 ms`) + keskin yüksek onay tiki (`1680 Hz`, `28 ms`); öldürücü vuruşta ek sıcak çift harmonik (`880 Hz + 1320 Hz`, `105 ms`) | Etkin, tatmin edici, duvardan anında ayrışan vuruş hissi |
| **Duvara İsabet (Wall Impact)** | Kuru beton/taş/fayans çatlağı (`2400–4800 Hz` yüksek geçiren `24 ms` gürültü patlaması) + ince taş/sekme tınısı (`1950→950 Hz`, `36 ms`), mesafeye göre logaritmik kısılır (`<= 28 m`) | Kuru ve sert mimari darbe; oyuncu isabetindeki tok bas + onay tiki **yoktur** |
