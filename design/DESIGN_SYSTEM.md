# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.3`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.3'` (paket sürümü `0.3.0`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu, altın `#FBBF24` MVP vurgusu; oyun içinde kutusuz, arkaplansız, keskin **pixel-art HUD**.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `docs/V0_3_SPEC.md`, `docs/V0_2_SPEC.md`, `docs/PROJECT_SPEC.md` ve `AGENTS.md`.

---

## 1. Tasarım İlkeleri (`v0.3`)

1. **Siluet ve Takım Okunabilirliği**: AVM sahnesi sıcak pastel/krem/turkuaz/hardal mimari tonlarda tutulur; **Kırmızı (`#DC2626`)** ve **Mavi (`#2563EB`)** takım kıyafetleri koyu taktik yelek/kemer kontrastıyla 30 metre mesafeden haritadan ayrışır. 3P karakterlerin elindeki aktif ekipman (ana silah, taktik bıçak, el bombası) net biçimde görünür.
2. **Sıfır Gürültülü Kutusuz Pixel-Art HUD**: Sol altta yalnızca can (`100 HP`), alt ortada bağımsız kutusuz hızlı koşma (stamina) barı, sağ altta aktif ekipman piksel sprite'ı + sayaç + kompakt ekipman slot şeridi (`Ana Silah | Bıçak | Bomba ×1`) yer alır. Merkez nişangah alanı hasar köşe vinyetinden ve HUD öğelerinden tamamen temiz tutulur.
3. **Anlık ve Katmanlı Vuruş Hissiyatı**:
   - Hasar alındığında ekranın **4 köşesinde yumuşak kırmızı ışık/vinyet** hasar şiddetine orantılı parlar; `<= 30 HP`'de düşük ritimli köşe nefesi sürer ve merkezdeki `60°` hasar yön yayıyla (`damage-arc-svg`) çakışmadan çalışır.
   - Sağ tık **1.25x yakınlaştırma (ADS)** (`75° → 60°`, `~110 ms`) nişangahı daraltıp 1P silahı hafifçe ortalar.
   - Şarjör değiştirmede her silahın gerçekçi çok aşamalı 1P animasyonu (Beretta Superpoze'de namlu kırılıp eksik fişek kadar **kırmızı 12 cal pixel-art fişek** yüklenmesi dahil) ve faz-kilitli ses katmanları çalışır; rakip isabeti ve kill sesleri silah patlamasının arasından anında seçilir.
4. **60+ FPS Disiplini**: Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; tüm dokular `16×16` / `32×32` `CanvasTexture` + `THREE.NearestFilter` ile üretilir; 1P/3P silahlar `13–14`, bıçak ve el bombası `8`'er kutu + havuzlanmış (`EffectsPool`) patlama/kıvılcım/mermi izi nesneleri kullanır (gölge haritası ve per-frame GC tahsisi yok).
5. **WCAG 2.1 Kontrast ve Türkçe Tipografi Netliği**: Ana arka plan `#484141` üzerinde tüm metin ve durum renkleri en az `4.5:1` (AA), kart yüzeyi `#332D2D` üzerinde `5.3:1 – 12.67:1` (AA+/AAA) kontrast sağlar. Sayısal değerler `tabular-nums` ile kaymadan okunur; Türkçe karakter içeren etiketler (`Ç, Ğ, İ, Ö, Ş, Ü`) kesinlikle `--font-sans` / `--font-display` ile, saf sayı ve ASCII semboller `--font-pixel` (`Silkscreen`) ile çizilir.

---

## 2. UI Renk Sistemi ve CSS Tokenları (`tokens.css`)

### 2.1 Yüzey Katmanları (`#484141` Temelli)

| Token | Değer | Kullanım |
| :--- | :--- | :--- |
| `--bg-primary` | `#484141` | **Ana site ve menü arka planı** (şartname sabiti) |
| `--bg-surface` | `#332D2D` | Ana paneller, açık odalar, Nasıl Oynanır kartı, lobi takım sütunları |
| `--bg-elevated` | `#3E3737` | Hızlı Maç kutusu, modallar, 2 katmanlı silah kartları, ESC ayarlar paneli |
| `--bg-inset` | `#262121` | Form input dolguları, segmented control rayı, kod rozeti, sohbet, maç sonu tablo kutusu |
| `--bg-weapon-band` | `#171313` | **Silah kartı üst siyah tipi bandı** (`Pompalı Tüfek`, `Tam Otomatik Tüfek`, `Hafif Makineli Tüfek`) |
| `--bg-canvas-void` | `#1C1818` | 3D sahne yüklenme ekranı ve dış boşluk |
| `--bg-interactive` | `#524A4A` | İkincil butonlar, hover edilmiş oda/oyuncu satırları |
| `--bg-interactive-active` | `#5E5555` | Basılı ikincil buton ve aktif araç düğmesi |
| `--bg-glass` | `rgba(34, 29, 29, 0.84)` | Üst skor tabelası, Kill Feed, FPS/Ping, sağ üst aksiyon butonları, tablet kontrol tabanı |
| `--bg-backdrop` | `rgba(24, 20, 20, 0.78)` | Modallar, Maça Hazırlık, 5 sn ölüm ekranı, `ESC` menüsü ve maç sonu katmanı |

### 2.2 Ana Marka / Vurgu (`#DA463E`), MVP Altın ve Kontrast Kuralları

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#DA463E` | `#FFFFFF` (`15–16px 700`) ile `4.26:1` (AA Büyük/UI) | **Ana marka vurgusu**, birincil CTA butonları, aktif slot çizgisi, odak halkası, hasar köşe vinyeti, tablet Ateş |
| `--accent-hover` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Birincil CTA hover durumu |
| `--accent-active` | `#B8312A` | `#FFFFFF` ile **`5.98:1` (AA)** | Birincil CTA basılı (active) durumu |
| `--accent-strong` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Küçük (`12–13px`) aktif segmented control ve dolu rozetler |
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#332D2D` üzerinde **`6.63:1` (AA+)** | Koyu zemin üzerinde marka metni, `v0.3` rozeti, seçili silah başlığı, MVP hasar metriği |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.3` rozeti dolgusu, seçili silah kartı ve aktif slot vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--mvp-gold` | `#FBBF24` | `#332D2D` üzerinde **`8.09:1` (AAA)**; `#1B1612` ile `10.8:1` | **MVP kartı sol şeridi**, taç/yıldız ikonu, genel tablo `#1` sıra vurgusu |
| `--mvp-gold-text` | `#FDE68A` | `#332D2D` üzerinde **`11.2:1` (AAA)**; `#423727` üzerinde `9.1:1` | `MAÇIN MVP'Sİ` rozet metni, MVP öldürme metriği, tablo `MVP` mikro rozeti |
| `--mvp-gold-tint` | `rgba(251, 191, 36, 0.16)` | — | MVP kartı ve genel tablo MVP satırı sıcak altın dolgu |
| `--mvp-gold-border` | `rgba(251, 191, 36, 0.56)` | — | MVP kartı çerçevesi ve MVP rozet kenarlığı |
| `--text-on-accent` | `#FFFFFF` | Hover `#C83B33` üzerinde `5.09:1`, Active `#B8312A` üzerinde `5.98:1` | Dolu marka butonları ve aktif segmented öğeleri |

> **Kontrast Kuralı**: Koyu arka plan (`#484141` veya `#332D2D`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` **kullanılmaz**; her zaman `--accent-text` (`#FF9A94`, `>= 4.89:1`) kullanılır. Altın MVP metinlerinde koyu zemin üzerinde `--mvp-gold-text` (`#FDE68A`) kullanılır.

### 2.3 Kenarlıklar, Metin Hiyerarşisi ve Anlamsal Renkler

| Token | Değer | Kontrast (`#484141` / `#332D2D`) | Kullanım |
| :--- | :--- | :--- | :--- |
| `--border-subtle` | `rgba(250, 247, 245, 0.09)` | — | Kart dış sınırı, tablo ayırıcı, Nasıl Oynanır şerit ayırıcısı |
| `--border-default` | `rgba(250, 247, 245, 0.16)` | — | Input kenarlığı, ikincil buton, pasif silah kartı |
| `--border-strong` | `rgba(250, 247, 245, 0.30)` | — | Hover kart/input kenarlığı |
| `--border-accent` | `rgba(218, 70, 62, 0.65)` | — | `v0.3` rozeti, Hızlı Maç kutusu, seçili silah kartı, odak çerçevesi |
| `--text-primary` | `#FAF7F5` | `9.34:1` / `12.67:1` (AAA) | Başlıklar, silah adları, oyuncu adları, canlı skor, kutusuz HUD sayıları |
| `--text-secondary` | `#D8D0CE` | `6.56:1` / `8.90:1` (AA+/AAA) | Alt etiketler, siyah bant silah tipi metni, pasif ekipman slotları |
| `--text-muted` | `#BDB3B1` | `4.86:1` / `6.59:1` (AA) | Placeholder, yedek mermi `/ 90`, yardımcı ipucu, tablo başlıkları |
| `--text-disabled` | `#7F7574` | — | Devre dışı kontrol metni |
| `--status-success` | `#4ADE80` | `5.72:1` / `7.76:1` (AA+) | `>=55 FPS`, `<60 ms` ping, `K/D >= 1.0`, bağlı |
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.09:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, düşük şarjör (`<= %25`), düşük stamina (`<= %25`), Host tacı, **SON VURUŞ** |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.18:1` (AA) | `<40 FPS`, `>120 ms` ping, kritik can (`<= 30 HP`), yorgun stamina (`sprintExhausted`), boş mermi/bomba `×0`, hata |
| `--status-info` | `#67CEFF` | `5.62:1` / `7.62:1` (AA+) | Doğuş koruması kalkanı, Poligon Antrenman CTA, Poligon 4 sn bomba yenilenme çubuğu |

### 2.4 Takım UI Renk Tokenları (Kırmızı vs Mavi)

| Takım | Bar / İkon (`primary`) | Metin (`text`, AA) | Dolgu (`tint`) | Kenarlık (`border`) |
| :--- | :--- | :--- | :--- | :--- |
| **Kırmızı Takım (`red`)** | `#E5484D` | `#FF9A94` (`4.89:1` / `6.63:1`) | `rgba(229, 72, 77, 0.16)` | `rgba(255, 122, 115, 0.48)` |
| **Mavi Takım (`blue`)** | `#3B82F6` | `#8CC4FF` (`5.43:1` / `7.37:1`) | `rgba(59, 130, 246, 0.18)` | `rgba(140, 196, 255, 0.48)` |
| **İzleyici (`spectator`)** | `#A8A09E` | `#D8D0CE` (`6.56:1` / `8.90:1`) | `rgba(168, 160, 158, 0.14)` | `rgba(216, 208, 206, 0.28)` |

### 2.5 Doğrudan Kullanılabilir `tokens.css` Bloğu (`v0.3`)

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

  /* === Ana Marka / Vurgu (#DA463E) & MVP Altın === */
  --accent-primary: #DA463E;
  --accent-hover: #C83B33;
  --accent-active: #B8312A;
  --accent-strong: #C83B33;
  --accent-text: #FF9A94;
  --accent-tint: rgba(218, 70, 62, 0.18);
  --accent-glow: rgba(218, 70, 62, 0.34);
  --text-on-accent: #FFFFFF;

  --mvp-gold: #FBBF24;
  --mvp-gold-text: #FDE68A;
  --mvp-gold-tint: rgba(251, 191, 36, 0.16);
  --mvp-gold-row: rgba(251, 191, 36, 0.10);
  --mvp-gold-border: rgba(251, 191, 36, 0.56);
  --mvp-gold-glow: rgba(251, 191, 36, 0.18);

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
  --hud-stamina-low: #FBBF24;
  --hud-stamina-regen: #B8E6FF;
  --hud-stamina-exhausted: #FF5A52;
  --hud-damage-corner: rgba(218, 70, 62, 0.78);
  --hud-damage-corner-mid: rgba(184, 34, 28, 0.34);
  --hud-damage-float: #FFF3D6;
  --hud-damage-kill: #FF6B63;
  --hud-ads-focus: rgba(18, 14, 14, 0.16);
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
  --z-touch: 22;
  --z-hud: 26;
  --z-killfeed: 26;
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

> **Font Kuralı**: `--font-pixel` (`Silkscreen`) yalnızca HUD sayıları (`100`, `30 / 90`, `×1`, `-17`, `-80`, `∞`) ve saf ASCII kısayollarda kullanılır. Türkçe harf (`ğ, ü, ş, ı, İ, ö, ç`) içeren tüm HUD etiketleri (`KOŞU`, `YORGUN`, `BIÇAK`, `BOMBA`, `YAKINLAŞTIR`) her zaman `--font-display` / `--font-sans` (`font-weight: 700–800`) + `--hud-shadow-pixel` ile render edilir.

---

## 3. Tipografi, Global Silah & Ekipman Kartları ve HUD Bileşenleri (`v0.3`)

### 3.1 Tipografi Ölçeği

| Stil | Aile | Boyut / Ağırlık | Satır / Harf | Kullanım |
| :--- | :--- | :--- | :--- | :--- |
| **Hero / Countdown** | Display | `48px` / `700` | `1.05` / `-0.03em` | 5 sn yeniden doğuş sayacı, `SON VURUŞ`, maç sonu skoru |
| **Pixel HUD Can (`HP`)** | Pixel | `44px` (`34px` tel) / `700` | `0.95` / `0.02em` | Sol alt kutusuz can sayısı (`100`), `--hud-shadow-pixel` |
| **Pixel HUD Şarjör / Adet** | Pixel | `34px` (`20px` yedek) / `700` | `1.0` / `0.02em` | Sağ alt kutusuz `4 / 24`, `30 / 90`, `32 / 96`, `×1`, `∞` |
| **Pixel Kayan Hasar** | Pixel | `18px` (`22px` öldürme) / `700` | `1.0` / `0` | Nişangah sağ üstünde süzülen `-17`, `-50`, `-80`, `-30` |
| **MVP Oyuncu Adı / Metrik** | Display / Mono | `20px` / `700` | `1.15` / `-0.015em` | Maç sonu MVP kartı oyuncu adı ve 4 istatistik değeri |
| **Wordmark (`breakshooter`)** | Display | `24px` (Lobi `18px`) / `700` | `1.1` / `-0.03em` | Küçük harf `breakshooter` + `6px` `#DA463E` piksel nokta + `[v0.3]` rozeti |
| **Heading 3 / Silah Adı** | Sans | `15–16px` / `700` | `1.25` / `-0.01em` | Panel başlıkları, siyah bant altındaki silah model adı |
| **Silah Tip Bandı / MVP Rozet** | Sans | `10.5–11px` / `700–800` | `1.1` / `0.06–0.08em` | Üst siyah bant (`POMPALI TÜFEK`), `MAÇIN MVP'Sİ`, `YORGUN` |
| **Body / Tablo** | Sans | `13–14px` / `400–500` | `1.45` / `0` | Formlar, oda listesi, Nasıl Oynanır, genel skor tablosu |
| **Mono Badge / FPS / Slot** | Mono | `10.5–13px` / `600–700` | `1.0` / `0.03em` | `v0.3`, `#A7K9P2`, `60 FPS`, `[1]`, `[2]`, `[3]`, `K/D` |

### 3.2 Global Silah (`v0.3` Dengesi) ve Ekipman (`CombatSourceId`) Adlandırma Standardı

Tüm lobi, `DeployOverlay`, `DeathOverlay`, Poligon HUD + ESC kartlarında ana silah verileri **`WEAPONS` tek kaynağından dinamik** okunur (`v0.3` `-%10` hasar dengesi, Beretta `4` fişek, UZI `96` yedek):

| `CombatSourceId` | Slot | Üst Siyah Bant (`typeLabel`) | Ana Ad (`name`) | Kill Feed (`shortName`) | `v0.3` Hasar | Şarjör / Adet | Yedek / Yenilenme | Rol Etiketi |
| :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `shotgun` | `primary` | **Pompalı Tüfek** | **Beretta Superpoze** | `Beretta Superpoze` | **`8×10`** (maks. `80`) | **`4`** | **`24`** (Top. `28`) | `Yakın Mesafe · Yıkıcı` |
| `rifle` | `primary` | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | **`17`** | **`30`** | **`90`** (Top. `120`) | `Orta-Uzak · Dengeli` |
| `smg` | `primary` | **Hafif Makineli Tüfek** | **M11 UZI** | `M11 UZI` | **`11`** | **`32`** | **`96`** (Top. `128`) | `Çok Seri · +%10 Hız` |
| `knife` | `knife` | **Yakın Dövüş** | **Taktik Bıçak** | `Bıçak` | **`50`** (2 darbe = kill) | `∞` | `2.3 m · +%12 Hız` | `Sessiz · Hızlı` |
| `grenade` | `grenade` | **Patlayıcı** | **El Bombası** | `El Bombası` | **`30`** (`1.5m` tam; `5m` → `8`) | **`1`** | Doğuşta `1` (Poligon `4 sn`) | `2.0 sn Fünye · Alan` |

- **İki Katmanlı Silah Kartı (`WeaponCardGrid`)**: Üst siyah bant (`#171313`) + gövde (`#3E3737`, seçiliyse `--accent-tint` ve `2px #DA463E`) korunur; istatistik satırı otomatik olarak `Hasar: 8×10 · Şarjör: 4 / 24`, `Hasar: 17 · Şarjör: 30 / 90` ve `Hasar: 11 · Şarjör: 32 / 96` değerlerini basar.
- **Ölüm & Kill Feed Uyumu**: `DeathOverlay` ve `Kill Feed` tüm `CombatSourceId` (`shotgun`, `rifle`, `smg`, `knife`, `grenade`) değerlerini destekler.

### 3.3 Minimal Kutusuz Pixel-Art HUD Tasarımı (`v0.3`)

#### A. Sol Alt — Yalnızca Kutusuz Pixel Can (`HP`)
- **Yerleşim**: Masaüstü & Tablet `left: 26px; bottom: 24px;`, Telefon `left: 14px; bottom: 72px;`.
- **Değişiklik (`v0.3`)**: Eski sol alt dayanıklılık çizgisi buradan **tamamen çıkarılır**; sol altta yalnızca `PixelHeartGlyph` + `44px` (`34px` tel) `--font-pixel` can sayısı + `HP` yer alır (`<= 30 HP`'de `#FF5A52` kritik nabız).

#### B. Alt Orta — Bağımsız Kutusuz Hızlı Koşma (Stamina) Barı (`#1`)
- **Fizik Eşleşmesi**: `maxStamina = 100`, tam koşu **`3.0 sn`** (`33.333.../sn` tüketim), sıfırdan tam dolum **`10.0 sn`** (`10/sn` dolum, `0 sn` gecikme), yorgunluk eşiği **`%20`** (`2.0 sn` toparlanma kilidi).
- **Görsel Yapı (`.hud-stamina-wrap`, arka plan kartı / kutu YOK)**:
  - Üst mikro satır (yalnızca yorgunken veya isteğe bağlı çok kompakt): solda `11×11px` pixel koşu/şimşek glifi + sağda durum metni (`YORGUN` `#FF9088` yalnızca `sprintExhausted === true` iken görünür; normalde yalnızca ince bar + solunda `11×11` pixel şimşek glifi tek yatay satırda sade durur).
  - Bar izi (`.hud-stamina-track`): `border-radius: 0`, arka iz `rgba(16, 12, 12, 0.62)`, sert `1px` çerçeve + `2px 2px 0 rgba(16, 12, 12, 0.88)` pixel gölge.
  - `%20` Eşik Çentiği (`.hud-stamina-threshold`): `left: 20%; width: 2px; height: 100%;` — normalde ince `rgba(250, 247, 245, 0.28)` kılavuz çizgisi, `sprintExhausted === true` iken parlak `#FAF7F5` (`box-shadow: 0 0 4px #FFFFFF`) olarak belirginleşir.
- **Durum Renk ve Opaklık Tablosu**:

| Durum | Koşul | Genel Opaklık | Bar Dolgu Rengi | Ek Görsel İşaret |
| :--- | :--- | :---: | :--- | :--- |
| **Hazır (Dolu)** | `stamina >= 99.5 && !sprintExhausted` | `0.58` | `#FAF7F5` (`--hud-stamina-fill`) | Sakin görünürlük; 3D sahneyi gölgelemez |
| **Koşuyor (Normal)** | `isSprinting && stamina > 25` | `1.00` | `#FAF7F5` (`--hud-stamina-fill`) | Pixel şimşek glifi tam beyaz parlar |
| **Koşuyor (Düşük)** | `isSprinting && stamina <= 25` | `1.00` | `#FBBF24` (`--hud-stamina-low`) | Bitmeden önce yumuşak amber uyarı |
| **Doluyor (Normal)** | `!isSprinting && !sprintExhausted && stamina < 99.5` | `0.90` | `#B8E6FF` (`--hud-stamina-regen`) | Akıcı `10/sn` dolum hissiyatı |
| **Yorgun (Kilitli)** | `sprintExhausted === true` (`0% → 20%`) | `1.00` | `#FF5A52` (`--hud-stamina-exhausted`) | `720 ms` nabız + parlak `%20` çentiği + `YORGUN` (`10px 800`, `#FF9088`) |

- **Responsive Konumlandırma (Çakışmasız)**:

| Ekran | CSS Konumu | Bar Genişliği × Yüksekliği | Çakışma Garantisi |
| :--- | :--- | :---: | :--- |
| **Masaüstü (`1280×800`+)** | `bottom: 24px; left: 50%; transform: translateX(-50%);` | `188px × 6px` | Sol HP (`left: 26px`) ve sağ silah+slot (`right: 26px`) arasında `>800px` açık alan |
| **Tablet (`1024×768`, `.is-tablet`)** | `bottom: 26px; left: 50%; transform: translateX(-50%);` | `176px × 6px` | Sol joystick (`bottom: 112px; x: 28..160`), sol HP (`x: 26..165`), sağ slot/silah (`x: 790..1000`) ile `0 px` çakışma |
| **Telefon Dikey (`390×844`, `.is-phone`)** | `bottom: 164px; left: 50%; transform: translateX(-50%);` | `144px × 5px` | `.phone-info-banner` (`bottom: 10px`), sol HP ve sağ silah+slot şeridi (`bottom: 72px..156px`) üzerinde, merkez nişangahtan `250px+` aşağıda |
| **Telefon Yatay (`max-height: 500px`)** | `bottom: 58px; left: 50%; transform: translateX(-50%);` | `136px × 5px` | Banner üstünde, sol HP ve sağ silah arasında geniş yatay boşlukta |

#### C. Hasar Köşe Vinyeti (`DamageCornerVignette`, `#2`)
- **Görsel Yapı**: Eski dairesel tam-kenar `.damage-vignette` yerine ekranın **yalnızca 4 köşesinden içeri süzülen** yumuşak kırmızı radyal parlama kullanılır (merkez `52%` nişangah bölgesi **%100 şeffaf**):

```css
.damage-corner-vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse 38% 38% at 0% 0%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 48%, transparent 78%),
    radial-gradient(ellipse 38% 38% at 100% 0%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 48%, transparent 78%),
    radial-gradient(ellipse 38% 38% at 0% 100%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 48%, transparent 78%),
    radial-gradient(ellipse 38% 38% at 100% 100%, var(--hud-damage-corner) 0%, var(--hud-damage-corner-mid) 48%, transparent 78%);
  will-change: opacity;
}
```

- **Hasar Şiddetine Göre Parlama Eğrisi (`match:damage_taken`)**:
  - Peak opaklık: `peak = clamp(0.32 + (damage / 55) * 0.63, 0.35, 0.95)`
    - Hafif isabet (`8–17` hasar — UZI, MPT-76, uzak bomba): peak **`0.42–0.52`**, `40 ms` yumuşak çıkış → **`360 ms`** kübik sönme (`ease-out`).
    - Orta/Ağır isabet (`30–50` hasar — El Bombası tam hasar, Taktik Bıçak): peak **`0.66–0.89`**, `40 ms` çıkış → **`460 ms`** sönme.
    - Çok yüksek isabet (`>= 55` / `80` yakın Beretta Superpoze): peak **`0.95`**, `40 ms` çıkış → **`560 ms`** sönme.
  - Art arda isabetlerde yeni darbe mevcut opaklıkla `Math.max(current, newPeak)` birleşir ve sönme sayacını yeniler (sert göz kırpması oluşmaz).
- **Kritik Can (`<= 30 HP`) Düşük Ritimli Köşe Nefesi (`.damage-corner-critical`)**:
  - `hp <= 30 && isAlive` iken ikinci bir yumuşak köşe katmanı (`ellipse 32% 32%` yarıçap, `rgba(218, 70, 62, 0.56)`) `2.0 sn ease-in-out infinite` ritmiyle `opacity: 0.16 ↔ 0.36` arasında nefes alır (`prefers-reduced-motion: reduce` açıksa sabit `0.24`).
- **Hasar Yön Yayı (`damage-arc-svg`) Uyumu**:
  - `.damage-corner-vignette` ve `.damage-corner-critical` `z-index: 1` katmanında kalır; `.hud-center-reticle` içindeki `260×260px` `damage-arc-svg` (`60°` kırmızı yön yayı, `stroke="#DA463E"`, koyu drop-shadow) `z-index: 4` katmanında ve köşe vinyetinin hiç ulaşmadığı temiz merkez çemberinde net okunur.

#### D. Sağ Tık 1.25x Yakınlaştırma (ADS) HUD & Nişangah Geri Bildirimi (`#3`)
- **Kamera & Giriş/Çıkış**: `baseFov = 75° → adsFov = 60°` (`ADS_ZOOM_FACTOR = 1.25`), `~110 ms` üstel yumuşatma (`adsBlend: 0 → 1`, `rate = 26/sn`), fare/dokunmatik hassasiyet çarpanı `1 - 0.20 * adsBlend` (`0.80×`).
- **Dinamik Nişangah Daralması (`DynamicCrosshair`)**:
  - `adsBlend` arttıkça ana silah nişangahı odaklanır:
    - **Sarsılmaz MPT-76 (`rifle`)**: `gap: 6px → 3.5px`, `len: 8px → 6.5px`
    - **M11 UZI (`smg`)**: `gap: 8px → 5.0px`, `len: 6px → 5.0px`
    - **Beretta Superpoze (`shotgun`)**: yay yarıçapı `r: 14px → 11.0px`
  - **Bıçak (`knife`) & El Bombası (`grenade`) Nişangahı** (ADS çalışmaz):
    - `knife`: Merkezde keskin `3px` beyaz piksel elmas/nokta + iki yanında `10px` mesafede küçük yatay tırnak (`4px`), savurma anında `+4px` anlık genişler.
    - `grenade`: Merkezde `2px` nokta + etrafında hafif `r = 12px` kesikli fırlatma yay rehberi (`strokeDasharray="4 4"`, `opacity: 0.85`).
- **Hafif Odak Çerçevesi**: `adsBlend > 0.01` iken `.ads-focus-vignette` (`radial-gradient(circle at 50% 50%, transparent 64%, rgba(18, 14, 14, 0.18) 100%)`, `opacity: adsBlend`) derinlik hissi verir.

#### E. Sağ Alt — Kutusuz Pixel Ekipman Görseli + Sayaç + Scroll Slot Şeridi (`#9, #10, #11`)
- **Yerleşim**: Masaüstü `right: 26px; bottom: 24px;`, Tablet `right: 24px; bottom: 20px;` (pasif slot şeridi tablette gizlenir, yerine interaktif `.touch-slot-strip` `bottom: 102px`'de gösterilir), Telefon `right: 14px; bottom: 72px;`.
- **Aktif Ekipman Büyük Sprite'ı (`64×24` `shape-rendering="crispEdges"`, masaüstünde `128×48px`, telefonda `88×33px`)**:
  - `primary`: `Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI` (mevcut `WeaponPixelSprite.tsx` korunan 64×24 SVG'ler).
  - `knife` — **Taktik Bıçak Pixel-Art SVG (`64×24`, uç sola `-X` bakar)**:

| Bölge | `64×24` Koordinatlar (`x, y, w, h`) | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- |
| Sivri uç & kesici ağız | `(6,10,4,2)`, `(10,9,28,4)` | `#C9D3DF` / alt kenar `#F4F8FC` (`y=12`) | Keskin parlak bıçak profili |
| Koyu sırt & kan oluğu | `(14,8,24,1)`, `(18,10,16,1)` | `#647082` / `#475161` | Taktik bıçak derinliği |
| Balçak (crossguard) | `(38,6,3,11)` | `#2B303A` (vurgu `#4A5260`) | Net el koruma dikey çubuğu |
| Kabza & kırmızı şerit | `(41,9,14,5)` + `(43,9,2,5)` | `#22252C` + **`#DA463E`** | Marka vurgulu kauçuk kabza |
| Çelik topuz | `(55,8,3,7)` | `#525B69` | Arka ağırlık topuzu |

  - `grenade` — **El Bombası Pixel-Art SVG (`64×24`, ortalanmış sağ ağırlıklı `x:22..44`)**:

| Bölge | `64×24` Koordinatlar (`x, y, w, h`) | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- |
| Çekirdek gövde | `(26,7,12,13)`, `(24,9,16,9)` | `#4A6642` | Askeri zeytin yeşil gövde |
| Segment olukları | `(25,10,14,1)`, `(25,15,14,1)`, `(31,8,2,11)` | `#384E32` | Pixel ananas/segment dokusu |
| Sarı patlayıcı bandı | `(24,12,16,2)` | `#FBBF24` | Yüksek okunurluklu patlayıcı şerit |
| Metal fünye boynu | `(29,4,6,3)` | `#7A8290` | Üst başlık |
| Yan kaşık mandalı | `(39,5,3,11)` | `#586170` | Klasik kaşık silueti |
| Pim halkası | `(22,4,4,4)` (ortası boş `2×2`) | `#E2E8F0` | Parlak metal halka |
| Uyarı pikseli | `(31,3,2,1)` | `#DA463E` | Kırmızı üst sinyal pikseli |

- **Bağlama Duyarlı Pixel Sayaç**:
  - `primary`: **`4 / 24`** (Superpoze), **`30 / 90`** (MPT-76), **`32 / 96`** (UZI) — `34px / 20px` `--font-pixel`.
  - `knife`: **`BIÇAK`** (`15px 800 uppercase` `--font-display`, `#FAF7F5`, `--hud-shadow-pixel`) + **`∞`** (`26px` `--font-pixel`, `#D8D0CE`).
  - `grenade`: **`BOMBA`** (`15px 800 uppercase` `--font-display`) + **`×1`** (`32px` `--font-pixel`, `#FAF7F5`; `0` ise `#FF9088`).
- **Kompakt Ekipman Slot Şeridi (`.hud-slot-strip`, Masaüstü & Telefon)**:
  - 3 yan yana kompakt kutusuz slot öğesi (`display: flex; align-items: center; gap: 6px; margin-top: 6px;`):
    - **Slot 1 (`primary`)**: `[1]` + mini silah ikonu (`28×12`)
    - **Slot 2 (`knife`)**: `[2]` (Poligon `[4]`) + mini bıçak ikonu (`22×12`)
    - **Slot 3 (`grenade`)**: `[3]` (Poligon `[5]`) + mini bomba ikonu (`16×14`) + **`×1`** / **`×0`**
  - **Aktif Slot**: `border-bottom: 2px solid #DA463E`, `background: rgba(218, 70, 62, 0.22)`, `color: #FAF7F5`, `opacity: 1`.
  - **Pasif Slot**: `border-bottom: 2px solid rgba(250, 247, 245, 0.16)`, `background: rgba(20, 16, 16, 0.42)`, `opacity: 0.65`.
  - **Tükenmiş Bomba (`grenades === 0`)**: `opacity: 0.38`, sayı `#FF9088` (`×0`).
  - **Poligon 4 sn Bomba Yenilenme Göstergesi**: Poligon Antrenman'da bomba atıldığında `grenades === 0` iken Slot 3 altında `2px` yüksekliğinde `#67CEFF` dolum çizgisi (`0% → 100%` / `4.0 sn`) ve `×0` yerine kalan süre (`3.2s`, `10px` mono `#67CEFF`) görünür; `4.0 sn` sonunda kısa `#67CEFF` parlamasıyla `×1` olur.
  - **Scroll İpucu (Yalnızca Masaüstü)**: Şeridin hemen altında sağa hizalı `10px` mono `↕ Scroll` (`color: rgba(250, 247, 245, 0.62)`, `--hud-shadow-pixel`).

---

## 4. 3D Pixel-Art AVM Doku ve Işıklandırma Paleti

AVM harita geometrisi (`58` AABB, `8` doğuş noktası, `14` piksel materyal grubu ve `AVM_MAP_SPEC.md`) `v0.2` ile birebir korunur; statik harita en fazla `14` draw call ile çizilir ve dinamik gölge haritası kapalı tutulur.

---

## 5. Gerçek İnsan Oranlı 3D Pixel-Art Karakter Tasarımı (`CharacterRig.ts`)

- Fizik boyutları (`1.80 m` ayakta / `1.25 m` eğilirken, göz `1.62 m` / `1.06 m`, genişlik `0.70 m`), takım paletleri, `2 sn` doğuş koruması ve `90 ms` hit flash korunur.
- **`v0.3` 3P Ekipman Görünürlüğü**:
  - `CharacterRig.weaponSocket` artık 3 ana silaha ek olarak 3P **`knife`** ve 3P **`grenade`** meshlerini de barındırır; sunucudan gelen `PlayerNetState.activeSlot` değerine göre elde görünen model anında değişir (`setEquipment(weaponId, activeSlot)`).
  - `match:melee` olayı geldiğinde ilgili oyuncunun `rightArmPivot` eklemi `280 ms` hızlı çapraz savurma animasyonu (`rotX: +1.15 → +2.05 → +0.85 → +1.15`, `rotY: 0 → -0.55 → 0`) oynatır.
  - Koşuda stamina `3.0 sn` dolup `sprintExhausted` olduğunda yürüyüş salınımına (`9 rad/s`) inilir.

---

## 6. 1P / 3P 3D Pixel-Art Silah, Kırmızı 12 Cal Fişek, Bıçak & El Bombası Rehberi (`WeaponModels.ts`)

Tüm 1P viewmodel modelleri `VIEWMODEL_SCALE = 0.26` ile ölçeklenir ve kamera alt düğümünde yer alır (duvar içine girmez, sıfır per-frame tahsis).

### 6.1 Sağ Tık 1.25x ADS 1P Viewmodel Duruş Ofsetleri

`adsBlend ∈ [0, 1]` (`~110 ms` yumuşak geçiş) ile her ana silah dinlenme konumundan hafifçe nişan eksenine yaklaşır; yürüme salınımı `1 - 0.70 * adsBlend` oranında sönümlenir ve görsel geri tepme pitch'i `1 - 0.22 * adsBlend` ile dengelenir:

| Silah | Dinlenme Pozisyonu (`* VIEWMODEL_SCALE`) | ADS 1.25x Hedef Pozisyonu (`* VIEWMODEL_SCALE`) | ADS İnce Açı (`rotX, rotY, rotZ`) |
| :--- | :--- | :--- | :--- |
| **Beretta Superpoze** | `(0.26, -0.24, -0.46)` | `(0.10, -0.200, -0.41)` | `(+0.015, +0.025, 0)` |
| **Sarsılmaz MPT-76** | `(0.24, -0.22, -0.44)` | `(0.09, -0.185, -0.39)` | `(+0.010, +0.020, 0)` |
| **M11 UZI** | `(0.22, -0.21, -0.38)` | `(0.085, -0.175, -0.34)` | `(+0.012, +0.022, 0)` |

### 6.2 Gerçekçi 1P Şarjör Animasyonları + Kırmızı 12 Cal Pixel-Art Fişek (`#4, #7`)

#### A. Kırmızı 12 Cal Pixel-Art Fişek Modeli & Dokusu (`Beretta Superpoze`)
Tek bir `shotgunShellGroup` yapıcıda önceden oluşturulur (sıfır GC), namlu kırıldığında sırayla `reloadShellCount ∈ {1, 2, 3, 4}` adet fişeği hazneye sürer:

| Parça | Boyut `(W × H × D)` (Yerel Silah Ölçeği) | Konum `(x, y, z)` | Renk / Doku | Rol |
| :--- | :--- | :--- | :--- | :--- |
| `shellHull` | `0.024 × 0.024 × 0.056` | `(0, 0, 0)` | `16×16` `NearestFilter` Kovan Dokusu (`#DA463E` / `#B82822` / `#F06058`) | Klasik kırmızı 12 cal plastik kovan |
| `shellBrassHead` | `0.026 × 0.026 × 0.018` | `(0, 0, +0.037)` | `#E4B84D` (gölge `#A67C23`) | Parlak pirinç dip tablası |
| `shellRim` | `0.029 × 0.029 × 0.005` | `(0, 0, +0.047)` | `#F7D774` | Pirinç tırnak çıkıntısı |
| `shellPrimer` | `0.010 × 0.010 × 0.004` | `(0, 0, +0.049)` | `#C29732` | Arka merkez kapsül |
| `shellCrimpTip` | `0.022 × 0.022 × 0.007` | `(0, 0, -0.031)` | `#6E1616` | Koyu kırmızı kapalı ağız ucu |

- **`16×16` Pixel-Art Kovan Dokusu (`TextureAtlas.ts` / `WeaponModels.ts`)**: `THREE.NearestFilter`, `generateMipmaps = false`, `SRGBColorSpace`. Yatay `2px` yiv şeritleri (`#DA463E` ve `#B82822`), üstte `2px` `#F06058` ışık yansıması, ön kenarda `2px` `#6E1616` kapatma bandı, arka kenarda `3px` `#E4B84D` pirinç geçişi.

#### B. 3 Ana Silah İçin Faz-Kilitli 1P Şarjör Zaman Çizelgeleri (`reloadProgress: 0.00 → 1.00`)

| Silah (`Süre`) | Faz 1 (Açılış / Hazırlık) | Faz 2 (Çıkarma / Fişek Yükleme) | Faz 3 (Oturtma / Kapanış & Kurma) |
| :--- | :--- | :--- | :--- |
| **Beretta Superpoze** (`1.6 sn`, `N = 1..4` eksik fişek) | **`0.00–0.20`**: `topBreakLever` `-0.35 rad` döner; `barrelPivot.rotation.x` `0 → -0.62 rad` öne/aşağı kırılır; gövde `roll +0.26`, `pitch +0.10` açılır ve çift hazne ağzı görünür. | **`0.20–0.80`**: `0.60` pencere `N` eşit dilime (`slice = 0.60 / N`) bölünür. Her dilim `u ∈ [0, 1]` içinde:<br>• `0.00–0.55`: Kırmızı 12 cal fişek sağ-alt yandan `(0.11, -0.09, +0.06)` parabolik yayla hazne ağzına `(0, chamberY, -0.04)` gelir (çift/tek `chamberY = +0.034 / -0.006`).<br>• `0.55–0.88`: Fişek `-0.62 rad` namlu ekseninde hazneye (`z: -0.04 → -0.14`) sürülür.<br>• `0.78–1.00`: Fişek oturur, gövde mikro-tepki (`Z +0.024*S`, `pitch -0.025`) verir. | **`0.80–1.00`**: `barrelPivot.rotation.x` `-0.62 → 0` hızla yukarı kapanır; `p ≈ 0.90` tok kilit darbesi (`pitch +0.09`) + `topBreakLever` merkeze döner. |
| **Sarsılmaz MPT-76** (`1.8 sn`) | **`0.00–0.16`**: Gövde hafif sola/yukarı yatar (`roll +0.18`, `pitch +0.14`, `Y -0.04*S`). | **`0.16–0.42`**: `mag762` yuvadan aşağı-öne çıkar (`magOffsetY: 0 → -0.22`, `rotX: +0.08 → +0.26`).<br>**`0.42–0.72`**: Yeni 7.62 şarjör aşağıdan yuvaya oturur (`-0.22 → 0`), `p ≈ 0.68` tok darbe (`Y +0.018*S`). | **`0.72–0.94`**: `chargingHandle` arkaya çekilir (`Z +0.095`, `0.74–0.84`) ve yayla sertçe ileri bırakılır (`0.84–0.90`, `Z +0.016*S`).<br>**`0.94–1.00`**: Nişan eksenine dönüş. |
| **M11 UZI** (`1.4 sn`) | **`0.00–0.14`**: Kompakt gövde yan yatar (`roll +0.46`, `X -0.035*S`, `Y -0.03*S`). | **`0.14–0.40`**: `inGripMag` kabza içinden dikey aşağı kayar (`magOffsetY: 0 → -0.20`).<br>**`0.40–0.70`**: Yeni şarjör hızla kabzaya oturur (`-0.20 → 0`), `p ≈ 0.66` keskin klik (`Y +0.015*S`). | **`0.70–0.92`**: `topChargingKnob` arkaya kayar (`Z +0.090`, `0.72–0.82`) ve sert şakırtıyla yerine oturur (`0.82–0.88`).<br>**`0.92–1.00`**: Nişan eksenine dönüş. |

> Merkezdeki dairesel şarjör halkası (`CenterReloadRing`) aynı `reloadProgress` değeriyle senkron ilerler; slot değişimi veya ölümde animasyon + zamanlanmış sesler anında sıfırlanır.

### 6.3 Taktik Bıçak (`knife`, `8` Kutu) — 1P/3P 3D Pixel-Art Modeli

| Parça | Boyut `(W × H × D)` | Konum `(x, y, z)` | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- | :--- |
| `bladeMain` | `0.010 × 0.036 × 0.190` | `(0, 0.012, -0.140)` | `#C9D3DF` | Ana paslanmaz çelik namlu |
| `bladeEdge` | `0.008 × 0.009 × 0.185` | `(0, -0.008, -0.140)` | `#F4F8FC` | Parlak kesici ağız |
| `bladeSpine` | `0.012 × 0.011 × 0.150` | `(0, 0.032, -0.120)` | `#647082` | Koyu üst sırt |
| `bladeTip` | `0.009 × 0.022 × 0.038` | `(0, 0.016, -0.248)` | `#E2EAF3` | Sivri piksel uç |
| `fullerGroove` | `0.012 × 0.007 × 0.110` | `(0, 0.018, -0.110)` | `#475161` | Kan oluğu koyu şerit |
| `crossGuard` | `0.044 × 0.056 × 0.018` | `(0, 0.006, -0.038)` | `#2B303A` | Taktik el balçağı |
| `handleGrip` | `0.026 × 0.032 × 0.120` | `(0, 0.002, +0.032)` | `#22252C` | Kauçuk kabza (+ `0.028×0.034×0.014` `#DA463E` marka halkası `z=+0.008`) |
| `pommel` | `0.028 × 0.034 × 0.018` | `(0, 0.002, +0.098)` | `#525B69` | Çelik arka topuz |

- **1P Dinlenme**: `(0.24, -0.22, -0.34) * VIEWMODEL_SCALE`, `rot: (+0.28, +0.42, +0.18)`.
- **1P Çapraz Savurma (`340 ms`, saldırı cooldown `625 ms`)**:
  - `0.00–0.18`: Sağ-yukarı geri çekiş (`X +0.06*S, Y +0.05*S, rotY -0.35, rotZ -0.45`).
  - `0.18–0.52`: Sağ-üstten sol-alta sert çapraz kesim (`X +0.06 → -0.20*S`, `Y +0.05 → -0.10*S`, `Z -0.09*S`, `rotY +1.15, rotZ +1.10, rotX -0.55`).
  - `0.52–1.00`: Akıcı dinlenme dönüşü.

### 6.4 El Bombası (`grenade`, `8` Kutu) — 1P/3P/Dünya Modeli & Patlama Paleti

| Parça | Boyut `(W × H × D)` | Konum `(x, y, z)` | Renk (`#hex`) | Detay |
| :--- | :--- | :--- | :--- | :--- |
| `bodyCore` | `0.092 × 0.108 × 0.092` | `(0, 0, 0)` | `#4A6642` | Askeri zeytin yeşil gövde |
| `bodyRibTop` | `0.098 × 0.022 × 0.098` | `(0, +0.022, 0)` | `#384E32` | Üst segment kuşağı |
| `bodyRibBot` | `0.098 × 0.022 × 0.098` | `(0, -0.022, 0)` | `#384E32` | Alt segment kuşağı |
| `hazardBand` | `0.100 × 0.014 × 0.100` | `(0, 0, 0)` | `#FBBF24` | Yüksek görünürlüklü sarı patlayıcı şerit |
| `fuseCollar` | `0.044 × 0.024 × 0.044` | `(0, +0.066, 0)` | `#7A8290` | Metal fünye boynu |
| `spoonLever` | `0.016 × 0.088 × 0.022` | `(+0.052, +0.024, 0)` | `#586170` | Yan güvenlik kaşığı |
| `pullPinRing` | `0.026 × 0.026 × 0.008` | `(-0.032, +0.072, 0)` | `#E2E8F0` | Metal pim halkası |
| `liveLed` *(yalnızca aktif atılan bombada)* | `0.022 × 0.022 × 0.022` | `(0, +0.082, 0)` | `#FF4D45` (`MeshBasicMaterial`) | `2.0 sn` fünye boyunca `4 Hz → 12 Hz` hızlanan kırmızı uyarı pikseli |

- **1P Fırlatma Animasyonu (`250 ms`)**: `0–90 ms` geri çekiş (`Z +0.08*S, Y +0.04*S`), `90–210 ms` öne hızlı fırlatma (`Z -0.16*S, Y +0.08*S, rotX -0.65`), `250 ms` sonunda otomatik `primary` slota dönüş.
- **Patlama Efekti Paleti (`EffectsPool.ts`, Havuzlu, Sıfır GC)**:
  - **Ateş Küpü / Şok Flaşı (`240 ms`)**: Merkezde `0.35 m → 2.6 m` hızlı genişleyen iç içe 2 piksel küp — çekirdek `#FFF7D6` (`opacity: 0.95 → 0`), dış alev/şok `#FB923C` / `#DA463E` (`opacity: 0.72 → 0`).
  - **Piksel Şarapnel Kıvılcımları (`14–16` parça, `380 ms`)**: `#FFF3B0`, `#FB923C`, `#DA463E` (`speed: 5.5–9.5 m/s`).
  - **Piksel Duman Blokları (`6–8` küp `0.24 m`, `520 ms`)**: `#484141`, `#6E6664`, `#2E2929` (yukarı süzülme `+2.2 m/s`, yumuşak sönme).
  - **Yakın Sarsıntı**: Patlamaya `<= 8 m` mesafedeki kamerada hafif sarsıntı (`amp = clamp(1 - dist / 8, 0.15, 1) * 0.035`).

---

## 7. `v0.3` Ses Tasarımı Yönergesi (`AudioEngine.ts`)

`latencyHint: 'interactive'`, ilk jestte warm-up ve **0 ms yerel tetik / sunucu yankısı dedupe** ilkeleri korunur; `v0.3`'te şarjör, rakip isabeti, bıçak ve el bombası katmanları netleştirilir:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef & Ayrışma |
| :--- | :--- | :--- |
| **Beretta Superpoze Şarjör (`1.6 sn`, `N = 1..4` fişek)** | • `0.06s`: Üst mandal klik (`1150→720 Hz` kare) + namlu kırma metalik açılış (`620→280 Hz` üçgen + `1900→1100 Hz` bant sürtünme).<br>• Her fişek `i = 0..N-1` için `t_i = (0.20 + (i + 0.72) * (0.60 / N)) * 1.6`: plastik/pirinç sürtünme (`2600→1650 Hz`, `32 ms`) + hazne oturma tıkı (`1340+45i → 760 Hz` üçgen `24 ms` + `310→180 Hz` tok darbe).<br>• `1.42s`: Ağır çelik namlu kapanış + kilit (`440→140 Hz` `58 ms` + `1620→960 Hz` `28 ms` + `2200→850 Hz` şaklama). | Eksik fişek sayısı (1–4) kulaktan birebir duyulur; 1P kırmızı fişek animasyonuyla faz-kilitlidir |
| **Sarsılmaz MPT-76 Şarjör (`1.8 sn`)** | `0.12s` mandal klik → `0.32s` şarjör çıkarma sürtünmesi (`1900→950 Hz`) → `1.18s` yeni 7.62 şarjör tok oturtma (`380→165 Hz` + `1120→760 Hz`) → `1.38s` kurma kolu çekiş → `1.54s` yaylı bırakma metalik şaklama (`2800→1400 Hz`) | 4 ayrı mekanik aşama net duyulur |
| **M11 UZI Şarjör (`1.4 sn`)** | `0.10s` kabza kilidi tıkı → `0.20s` hızlı uzun şarjör çıkarma → `0.90s` hızlı dikey oturtma (`520→240 Hz` + `1520→1080 Hz`) → `1.04s` üst sürgü çekiş → `1.16s` tok metalik bolt bırakma şakırtısı | Çevik, kısa, metalik SMG ritmi |
| **Rakip İsabeti — Normal (`playHit(false, source)`)** | 1) Silah patlamasını delen yüksek onay tiki (`2450→1780 Hz` üçgen `26 ms`, gain `0.56` + `3900→2600 Hz` parlak tıklama `18 ms`, gain `0.28`)<br>2) Organik gövde tok darbesi (`165→78 Hz` sinüs `48 ms`, gain `0.44`).<br>*(Bıçakta ek `1450→620 Hz` kesme darbesi `55 ms`; bombada ek `2100 Hz` `36 ms` onay)* | Silah sesinin arasından anında seçilir; oyuncu göz ucuyla bile bakmadan isabeti hisseder |
| **Rakip İsabeti — Öldürücü (`playHit(true, source)`)** | Normal isabet katmanları + belirgin **çift tınılı bitiriş onayı**: `now+12 ms` `1046.5 Hz` (`C6`, `95 ms`, gain `0.34`) → `now+52 ms` `1567.98 Hz` (`G6`, `135 ms`, gain `0.36`) | Normal isabetten tek kulakta anında ayrışan tatmin edici kill onayı |
| **Duvar / Zemin İsabeti (`playWallImpact`)** | Yalnızca kuru beton/fayans çatlağı (`2800–4600 Hz` `22 ms` gürültü, maks gain `0.24`) + mat taş sekmesi (`1450→820 Hz` `28 ms`, gain `0.10`), `<= 28 m` logaritmik sönüm | Oyuncu isabetindeki `165 Hz` bas darbe, `2450 Hz` parlak tick ve `C6/G6` harmonikleri **kesinlikle yoktur** |
| **Taktik Bıçak Savurma (`playMeleeSwing`)** | Hızlı hava yarma swoosh (`950→2800→520 Hz` bant gürültü `115 ms`, gain `0.30`) + hafif çelik fısıltısı (`3100 Hz`, `24 ms`) | Keskin ve hafif yakın dövüş hissi |
| **El Bombası (`Throw / Bounce / Explode`)** | • **Atış**: Pim klik (`3200→2400 Hz`, `16 ms`) + savurma hışırtısı (`680→1400 Hz`, `85 ms`).<br>• **Sekme**: Kısa metalik/beton tık (`820→440 Hz`, `28 ms`, hıza/mesafeye bağlı).<br>• **Patlama**: Alt bas şok dalgası (`95→24 Hz` üçgen+sinüs `420 ms`) + enkaz patlaması (`1200→180 Hz` düşük geçiren `460 ms`) + `70 ms` AVM yankısı (`640→210 Hz`, `320 ms`), `<= 36 m` mesafe sönümü | Silah patlamasından çok daha derin, geniş ve tok alan patlaması |

> **İptal Temizliği**: `player:switch_slot` (başka slota geçiş), ölüm veya maç bitişi anında `audio.cancelReload()` çağrılır; zamanlanmış tüm şarjör ses düğümleri anında kesilir.
