# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.4`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.4'` (paket sürümü `0.4.0`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Pixel-Art Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu, altın `#FBBF24` MVP vurgusu; oyun içinde kutusuz pixel-art HUD ve **keskin `0px` köşeli arcade pixel-art skor tabelası / `Tab` skor tablosu / Maç Sonu MVP ekranı**.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: `docs/V0_4_SPEC.md`, `docs/V0_3_SPEC.md`, `docs/V0_2_SPEC.md`, `docs/PROJECT_SPEC.md` ve `AGENTS.md`.

---

## 1. Tasarım İlkeleri (`v0.4`)

1. **Keskin Pixel-Art Skor Kimliği**: Üst orta canlı skor tabelası (`.hud-score-capsule`), Poligon üst barı (`.hud-poligon-capsule`), `Tab` skor tablosu (`ScoreboardOverlay`) ve Maç Sonu genel tablo/MVP ekranı (`MatchEndOverlay`) yumuşak yuvarlatılmış cam kapsül dilinden çıkarılarak **keskin `0px` piksel köşeli**, `2px` koyu dış çerçeveli (`#120E0E`), `2px` iç piksel bevel vurgulu, sert alt piksel gölgeli (`0 4px 0 rgba(14,10,10,0.88)`), kare piksel takım rozetli ve `--font-pixel` (`Silkscreen`) rakamlı arcade tasarıma geçer.
2. **4 Slotlu Kutusuz Pixel-Art HUD & Dengeli Ekipman Okunabilirliği**: Sol altta yalnızca can (`100 HP`), alt ortada bağımsız kutusuz stamina barı (`3 sn` koşu / `10 sn` dolum / `%20` yorgunluk), sağ altta aktif ekipman `64×24` piksel sprite'ı + sayaç + 4 slotlu kompakt şerit (`[1] Ana Silah | [2] M1911 | [3] Bıçak | [4] Bomba ×1`) yer alır. El bombası maç başına yalnızca **1 haktır** (`0` olunca yenilenmez, Poligon 4 sn geri sayım çubuğu kaldırılmıştır).
3. **TurboDuty Benzeri Akıcı Fare, Silah Bazlı ADS ve Ölüm Kinematiği**:
   - Ham fare (`unadjustedMovement`) ve sıfır gecikmeli nişan üzerine yaylı 1P mouse sway (`±0.030 m`), strafe roll (`±0.036 rad`), figure-8 yürüme/koşma bob, iniş ağırlık çökmesi ve `180 ms` hızlı silah çekişi eklenir.
   - Sağ tık **silah bazlı ADS** (`Beretta 1.10x`, `Tisaş M1911 1.15x`, `UZI 1.20x`, `MPT-76 1.25x`, `~95 ms` geçiş) nişangahı orantılı daraltır ve yatay hareket hızını **%20 düşürür** (`0.80×`, sprint kapalı, stamina dolmaya devam eder).
   - Ölüm anında yerel oyuncu **`0.75 sn`** 1P yere düşme animasyonu yaşar (ardından `DeathOverlay` açılır); 3P rakipler/takım arkadaşları `0.45 sn` devrilip `1.40 sn` yerde kalır ve `2.20 sn` sonunda kaybolur.
4. **60+ FPS Disiplini & Korunan Kazanımlar**: Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; 1P/3P modeller düşük kutu sayılıdır (`Beretta/MPT-76/UZI` `13–14`, **Tisaş M1911 `11`**, `Bıçak` `8`, `El Bombası` `7–8`, `12 cal Fişek` `5`); tüm dokular `16×16`/`32×32` `NearestFilter` ve efektler nesne havuzludur (`EffectsPool`).
5. **WCAG 2.1 Kontrast ve Türkçe Tipografi Netliği**: Koyu arka plan (`#484141`, `#332D2D`, `#2B2525`) üzerinde metinler en az `4.5:1` (AA) kontrast sağlar. Sayılar `tabular-nums` ile sabit genişlikte çizilir. Türkçe karakter içeren etiketler (`Ç, Ğ, İ, Ö, Ş, Ü`) kesinlikle `--font-display` / `--font-sans` ile; saf sayılar, saat rakamları (`02:18`) ve ASCII simgeler (`×1`, `∞`, `/`) `--font-pixel` (`Silkscreen`) ile çizilir.

---

## 2. UI Renk Sistemi ve CSS Tokenları (`tokens.css`)

### 2.1 Yüzey Katmanları (`#484141` Temelli) ve Pixel-Art Skor Tokenları

| Token | Değer | Kullanım |
| :--- | :--- | :--- |
| `--bg-primary` | `#484141` | **Ana site ve menü arka planı** (şartname sabiti) |
| `--bg-surface` | `#332D2D` | Ana paneller, açık odalar, Nasıl Oynanır kartı, lobi takım sütunları |
| `--bg-elevated` | `#3E3737` | Hızlı Maç kutusu, modallar, 2 katmanlı silah kartları, ESC ayarlar paneli |
| `--bg-inset` | `#262121` | Form input dolguları, segmented control rayı, kod rozeti, sohbet |
| `--bg-weapon-band` | `#171313` | Silah kartı üst siyah tipi bandı (`Pompalı Tüfek`, `Tam Otomatik Tüfek`, `Hafif Makineli Tüfek`, `Tabanca`) |
| `--bg-canvas-void` | `#1C1818` | 3D sahne yüklenme ekranı ve dış boşluk |
| `--bg-interactive` | `#524A4A` | İkincil butonlar, hover edilmiş oda/oyuncu satırları |
| `--bg-interactive-active` | `#5E5555` | Basılı ikincil buton ve aktif araç düğmesi |
| `--bg-glass` | `rgba(34, 29, 29, 0.84)` | Kill Feed, FPS/Ping, sağ üst aksiyon butonları, tablet kontrol tabanı |
| `--bg-backdrop` | `rgba(24, 20, 20, 0.78)` | Modallar, Maça Hazırlık, 5 sn ölüm ekranı, `ESC` menüsü ve maç sonu katmanı |
| `--pixel-border-dark` | `#120E0E` | **YENİ (`v0.4`)**: Pixel-art skor tabelası, `Tab` ve Maç Sonu dış piksel çerçevesi (`2px`) |
| `--pixel-bevel-light` | `rgba(250, 247, 245, 0.14)` | **YENİ (`v0.4`)**: İç üst/sol `2px` piksel aydınlık bevel kenarı |
| `--pixel-bevel-shadow` | `rgba(12, 9, 9, 0.74)` | **YENİ (`v0.4`)**: İç alt/sağ `2px` piksel derinlik bevel kenarı |
| `--pixel-panel-bg` | `#2B2525` | **YENİ (`v0.4`)**: Pixel-art skor tabelası, `Tab` ve Maç Sonu ana gövde yüzeyi |
| `--pixel-well-bg` | `#191414` | **YENİ (`v0.4`)**: Skor tabelası orta saat yuvası, MVP metrik kutuları, tablo gömülü zemini |
| `--pixel-shadow-hard` | `0 4px 0 rgba(14, 10, 10, 0.88)` | **YENİ (`v0.4`)**: Üst orta skor tabelası ve Poligon barı sert alt piksel gölgesi |
| `--pixel-shadow-modal` | `0 6px 0 rgba(14, 10, 10, 0.92), 0 18px 44px rgba(0, 0, 0, 0.56)` | **YENİ (`v0.4`)**: `Tab` skor tablosu ve Maç Sonu modalı sert piksel taban + derinlik gölgesi |

### 2.2 Ana Marka / Vurgu (`#DA463E`), MVP Altın ve Kontrast Kuralları

| Token | Değer | WCAG 2.1 Doğrulaması | Kullanım |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#DA463E` | `#FFFFFF` (`15–16px 700`) ile `4.26:1` (AA Büyük/UI) | **Ana marka vurgusu**, birincil CTA butonları, Kırmızı skor tabelası sol kanadı, aktif slot çizgisi, hasar köşe vinyeti, tablet Ateş |
| `--accent-hover` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Birincil CTA hover durumu |
| `--accent-active` | `#B8312A` | `#FFFFFF` ile **`5.98:1` (AA)** | Birincil CTA basılı (active) durumu |
| `--accent-strong` | `#C83B33` | `#FFFFFF` ile **`5.09:1` (AA)** | Küçük (`12–13px`) aktif segmented control ve dolu rozetler |
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#2B2525` üzerinde **`7.31:1` (AAA)** | Koyu zemin üzerinde marka metni, `v0.4` rozeti, seçili silah başlığı, MVP hasar metriği |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.4` rozeti dolgusu, seçili silah kartı ve aktif slot vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--mvp-gold` | `#FBBF24` | `#2B2525` üzerinde **`8.94:1` (AAA)**; `#120E0E` ile `11.6:1` | **MVP kartı sol `6px` şeridi ve `2px` çerçevesi**, pixel taç, `#01` sıra vurgusu, `SON VURUŞ` |
| `--mvp-gold-text` | `#FDE68A` | `#2B2525` üzerinde **`12.4:1` (AAA)**; `#191414` üzerinde `14.1:1` | `MAÇIN MVP'Sİ` rozet metni, MVP öldürme metriği |
| `--mvp-gold-tint` | `rgba(251, 191, 36, 0.16)` | — | MVP kartı ve genel tablo MVP satırı sıcak altın dolgu |
| `--mvp-gold-border` | `rgba(251, 191, 36, 0.72)` | — | MVP piksel çerçeve vurgusu |
| `--text-on-accent` | `#FFFFFF` | Hover `#C83B33` üzerinde `5.09:1` | Dolu marka butonları |

> **Kontrast Kuralı**: Koyu arka plan (`#484141`, `#332D2D`, `#2B2525`, `#191414`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` **kullanılmaz**; her zaman `--accent-text` (`#FF9A94`, `>= 4.89:1`) kullanılır.

### 2.3 Kenarlıklar, Metin Hiyerarşisi, Takımlar ve Anlamsal Renkler

| Token | Değer | Kontrast (`#484141` / `#2B2525`) | Kullanım |
| :--- | :--- | :--- | :--- |
| `--text-primary` | `#FAF7F5` | `9.34:1` / `14.02:1` (AAA) | Başlıklar, silah adları, oyuncu adları, canlı skor/saat, kutusuz HUD sayıları |
| `--text-secondary` | `#D8D0CE` | `6.56:1` / `9.85:1` (AA+/AAA) | Alt etiketler, siyah bant silah tipi metni, pasif slotlar |
| `--text-muted` | `#BDB3B1` | `4.86:1` / `7.29:1` (AA/AAA) | Placeholder, yedek mermi `/ 90`, `/ 14`, yardımcı ipucu, tablo başlıkları |
| `--status-success` | `#4ADE80` | `5.72:1` / `8.58:1` (AA+) | Canlı kare (`■`), `>=55 FPS`, `<60 ms` ping, `K/D >= 1.0`, bağlı |
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.94:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, düşük şarjör, düşük stamina, Host tacı, **SON VURUŞ** |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.84:1` (AA) | Ölü (`✕`), `<40 FPS`, `>120 ms` ping, kritik can (`<= 30 HP`), yorgun stamina, boş mermi/bomba `×0` |
| `--status-info` | `#67CEFF` | `5.62:1` / `8.44:1` (AA+) | `3 sn` doğuş koruması kalkanı, Poligon Antrenman CTA & üst bar şeridi |
| `--team-red` / `--team-red-text` | `#DA463E` / `#FF9A94` | `4.89:1` / `7.31:1` | Kırmızı Takım kanat/kare rozet ve metin |
| `--team-blue` / `--team-blue-text` | `#3B82F6` / `#8CC4FF` | `5.43:1` / `8.16:1` | Mavi Takım kanat/kare rozet ve metin |

### 2.4 Doğrudan Kullanılabilir `tokens.css` Ek ve Güncel Bloğu (`v0.4`)

Mevcut `tokens.css` içindeki tüm `v0.3` tokenları korunur; aşağıdaki `v0.4` tokenları eklenir/güncellenir:

```css
:root {
  /* === v0.4 Pixel-Art Skor Tabelası & Skor Tabloları === */
  --pixel-border-dark: #120E0E;
  --pixel-bevel-light: rgba(250, 247, 245, 0.14);
  --pixel-bevel-shadow: rgba(12, 9, 9, 0.74);
  --pixel-panel-bg: #2B2525;
  --pixel-well-bg: #191414;
  --pixel-row-alt: rgba(18, 14, 14, 0.24);
  --pixel-shadow-hard: 0 4px 0 rgba(14, 10, 10, 0.88);
  --pixel-shadow-btn: 0 2px 0 rgba(14, 10, 10, 0.86);
  --pixel-shadow-modal:
    0 6px 0 rgba(14, 10, 10, 0.92),
    0 18px 44px rgba(0, 0, 0, 0.56);

  /* === v0.4 Ölüm Düşüşü Koyu Kırmızı Vinyet === */
  --hud-death-vignette-core: rgba(72, 10, 10, 0.16);
  --hud-death-vignette-edge: rgba(138, 18, 16, 0.88);

  /* === Takım Kırmızı (Marka #DA463E ile birleşik piksel vurgu) === */
  --team-red: #DA463E;
  --team-red-text: #FF9A94;
  --team-red-tint: rgba(218, 70, 62, 0.18);
  --team-red-border: rgba(255, 122, 115, 0.52);

  --team-blue: #3B82F6;
  --team-blue-text: #8CC4FF;
  --team-blue-tint: rgba(59, 130, 246, 0.18);
  --team-blue-border: rgba(140, 196, 255, 0.52);
}
```

---

## 3. Pixel-Art Skor Tabelası & Skor Tabloları Tasarım Sistemi (`v0.4` #10)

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
  - Poligon üst barında **`6` düğme** yer alır: `[1] Beretta Superpoze`, `[2] Sarsılmaz MPT-76`, `[3] M11 UZI`, `[4] M1911`, `[5] Bıçak`, `[6] Bomba ×1` (tükenince `Bomba ×0` sönük + `disabled`, geri sayım yok).
- **Tablet Skor Tuşu (`.hud-tablet-score-btn`)**: Üst orta tabelanın sağında durduğu için aynı keskin `border-radius: 0`, `border: 2px solid #120E0E`, `background: #2B2525`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), var(--pixel-shadow-hard)` dilinde hizalanır.

### 3.2 Oyun İçi `Tab` Skor Tablosu (`ScoreboardOverlay` — `.scoreboard-card`)

| Öğe | CSS / Tasarım Kuralı |
| :--- | :--- |
| **Dış Kart (`.scoreboard-card`)** | `max-width: 820px`, `border-radius: 0`, `background: rgba(43, 37, 37, 0.96)`, `border: 2px solid #120E0E`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), inset -2px -2px 0 var(--pixel-bevel-shadow), var(--pixel-shadow-modal)`. |
| **Üst Şerit (`.scoreboard-head`)** | `background: #191414`, `border-bottom: 2px solid #120E0E`, `padding: 11px 16px`. Sol oda adı/format/koşul (`--font-display 700 13.5px` `#FAF7F5`); sağ süre/hedef rakamı `--font-pixel 14px` `#FAF7F5` (`SON VURUŞ` için `--font-display 800` `#FBBF24`). |
| **Takım Sütunu (`.scoreboard-team`)** | İki sütun arasında `2px solid #120E0E` dikey piksel duvar. Her takım başlığının üstünde `3px` renk şeridi (`#DA463E` / `#3B82F6`). Başlık: `10×10px` kare piksel rozet + `KIRMIZI TAKIM` / `MAVİ TAKIM` (`--font-display 800 13.5px`) + sağda **`--font-pixel 22px 700`** skor (`--hud-shadow-pixel`). |
| **Canlı / Ölü Piksel Simgesi** | Eski yuvarlak `●` kaldırılır → Canlı: `8×8px` keskin kare piksel kutu (`■`, `border-radius: 0`, `#4ADE80`, `border: 1px solid #120E0E`); Ölü: keskin piksel `✕` (`#FF9088`, `--font-pixel 11px`). |
| **Satırlar & Sütunlar** | 5 sütun: `Oyuncu`, `K`, `D`, `Hasar`, `Ping`. Başlık alt çizgisi `2px solid #120E0E`, satır ayırıcısı `1px solid rgba(250,247,245,0.08)`, çift satırlarda `--pixel-row-alt`. `(Sen)` satırı: `rgba(218,70,62,0.18)` dolgu + `inset 4px 0 0 #DA463E`. |

### 3.3 Maç Sonu Genel Tablo & MVP Ekranı (`MatchEndOverlay` — `.modal-card.match-end`)

| Öğe | CSS / Tasarım Kuralı |
| :--- | :--- |
| **Dış Modal (`.modal-card.match-end`)** | `max-width: 740px`, `border-radius: 0`, `background: var(--pixel-panel-bg)`, `border: 2px solid #120E0E`, `border-top: 4px solid var(--team-red / --team-blue)`, `box-shadow: inset 2px 2px 0 var(--pixel-bevel-light), inset -2px -2px 0 var(--pixel-bevel-shadow), var(--pixel-shadow-modal)`. |
| **Kazanan Bandı & Skor** | Kazanan başlığı (`--font-display 800 24px`, `20px` tel), varsa `SON VURUŞ İLE ZAFER` keskin `0px` piksel rozeti (`#FBBF24`), skor çizgisi (`25 — 19`) **`--font-pixel 36px 700`** (`26px` tel) + `--hud-shadow-pixel`. |
| **Altın Piksel MVP Kartı (`.match-end-mvp-card`)** | `border-radius: 0`, `border: 2px solid #FBBF24`, `border-left: 6px solid #FBBF24`, `background: linear-gradient(135deg, rgba(251,191,36,0.18) 0%, #241F1F 58%, rgba(218,70,62,0.10) 100%)`, `box-shadow: 0 0 0 2px #120E0E, 0 4px 0 rgba(14,10,10,0.90)`. |
| **Pixel Taç SVG (`14×12`, `crispEdges`)** | 3 uç `(1,2,2,2)`, `(6,1,2,3)`, `(11,2,2,2)` `#FDE68A`; gövde `(1,4,12,5)` `#FBBF24`; taban `(2,9,10,2)` `#D97706`; merkez yakut piksel `(6,6,2,2)` `#DA463E`. |
| **MVP Metrik Kutuları (`.mvp-metric`)** | 4 keskin kutu (`border-radius: 0`, `#191414`, `border: 2px solid #120E0E`, `inset 1px 1px 0 rgba(250,247,245,0.08)`): `ÖLDÜRME` (`#FDE68A`), `ÖLME` (`#FAF7F5`), `K/D` (`#4ADE80`/`#D8D0CE`), `HASAR` (`#FF9A94`) — değerler `--font-pixel 16px 700`. |
| **8 Sütunlu Pixel Genel Tablo (`.match-end-table-wrap`)** | `border-radius: 0`, `background: #191414`, `border: 2px solid #120E0E`, `box-shadow: inset 2px 2px 0 rgba(0,0,0,0.48)`. Sütunlar: `#`, `Takım`, `Oyuncu`, `Öldürme`, `Ölme`, `K/D`, `Hasar`, `Ping`. `#01` `--font-pixel` `#FBBF24`; takım sütunu `8×8px` kare piksel rozet (`border-radius: 0`) + `Kırm.` / `Mavi`; `MVP` rozeti `border-radius: 0`, `#FBBF24` zemin, `#120E0E` metin + `1px solid #120E0E`; satır sol şeridi `.is-mvp` `4px #FBBF24`, `.is-self` `4px #DA463E`. |
| **Responsive Taşmasız Garanti** | `1280×800` ve `1024×768`: 8 sütun yatay kaydırmasız tek bakışta sığar. `390×844`: `.match-end-mvp-card` dikey + `.mvp-metrics` `2×2` grid, `.match-end-table-wrap` `overflow-x: auto` + `font-size: 11px` + `padding: 6px 4px` (`white-space: nowrap`) ile modal/sayfa dışına **`0px`** yatay taşma. |

---

## 4. Global Silah & Ekipman Kartları ve HUD Bileşenleri (`v0.4`)

### 4.1 Global Silah & Ekipman (`CombatSourceId`) Tablosu

`WeaponId` ana silah seçimi (`shotgun`, `rifle`, `smg`), `FirearmId = WeaponId | 'pistol'`, `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'` ve `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'` olarak tek kaynaktan (`shared/`) tüketilir:

| `CombatSourceId` | Slot | Üst Siyah Bant (`typeLabel`) | Ana Ad (`name`) | Kill Feed (`shortName`) | Hasar | Şarjör / Yedek | ADS Yakınlaştırma | Rol / Özellik |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `shotgun` | `primary` | **Pompalı Tüfek** | **Beretta Superpoze** | `Beretta Superpoze` | `8×10` (`80`) | `4 / 24` | **`1.10x`** (`68.18°`) | Yakın Mesafe · Yıkıcı |
| `rifle` | `primary` | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | `17` | `30 / 90` | **`1.25x`** (`60.00°`) | Orta-Uzak · Dengeli |
| `smg` | `primary` | **Hafif Makineli Tüfek** | **M11 UZI** | `M11 UZI` | `11` | `32 / 96` | **`1.20x`** (`62.50°`) | Çok Seri · +%10 Hız |
| **`pistol`** *(YENİ)* | **`pistol`** | **Tabanca** | **Tisaş M1911** | **`M1911`** | **`24`** | **`7 / 14`** | **`1.15x`** (`65.22°`) | Yarı Oto (`4.5/sn`) · +%8 Hız |
| `knife` | `knife` | **Yakın Dövüş** | **Taktik Bıçak** | `Bıçak` | `50` | `∞` | — | `2.3 m` · +%12 Hız |
| `grenade` | `grenade` | **Patlayıcı** | **El Bombası** | `El Bombası` | `30` (`1.5m`) → `8` (`5m`) | **`1` (Maçta 1)** | — | `2.0 sn` Fünye · Yenilenmez |

> **Önemli**: Lobi, `DeployOverlay` ve `DeathOverlay` içindeki 3'lü ana silah kart ızgarası (`WeaponCardGrid`) yalnızca `WEAPON_LIST` (`shotgun`, `rifle`, `smg`) seçimini sunar; **Tisaş M1911 (`7/14`)** tüm oyuncuların **Slot #2** sabit yan silahıdır (her doğuşta `7/14` yenilenir).

### 4.2 Kutusuz Pixel-Art HUD Öğeleri (`v0.4`)

#### A. Sol Üst — `3.0 sn` Doğuş Koruması Çubuğu (`#7`)
- `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0` (`3000 ms`).
- İlerleme çubuğu `spawnProtectionRemainingMs / 3000` oranında akar (`3.0s → 0.0s`). İlk ateş (`primary`/`pistol`), bıçak veya bomba eylemi doğuş korumasını anında sonlandırır.

#### B. Sol Alt Can & Alt Orta Stamina Barı (`v0.3` Korunur)
- Sol altta yalnızca `PixelHeartGlyph` + `44px` (`34px` tel) `--font-pixel` can + `HP`.
- Alt ortada bağımsız kutusuz stamina barı (`bottom: 24px` masaüstü `188×6px`, `bottom: 26px` tablet `176×6px`, `bottom: 168px` dikey telefon `144×5px`, `bottom: 58px` yatay telefon `136×5px`): `3 sn` koşu, `10 sn` dolum, `%20` (`2 sn`) `YORGUN` eşiği.
- **ADS Etkileşimi (`v0.4`)**: Sağ tık yakınlaştırma aktifken hızlı koşma kapanır; stamina tüketilmez ve normal hızında (`10/sn`, `#B8E6FF`) dolmaya devam eder.

#### C. Hasar Köşe Vinyeti + Ölüm Yere Düşme Vinyeti
- Canlı hasar: `v0.3` 4 köşe yumuşak kırmızı radyal parlama (`.damage-corner-vignette`) ve `<= 30 HP` düşük ritimli köşe nefesi (`.damage-corner-critical`) korunur; merkez `damage-arc-svg` (`z-index: 4`) temiz kalır.
- **Ölüm Düşüşü Vinyeti (`.death-fall-vignette`, YENİ `v0.4`)**:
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

#### D. Silah Bazlı ADS Yakınlaştırma & Nişangah Daralma Katsayıları (`#3–#6`)

`adsBlend ∈ [0, 1]` (`ADS_LERP_RATE = 30`, `~95 ms` akıcı geçiş) ile her ateşli silahın FOV'u, fare hassasiyeti ve nişangah geometrisi kendi `adsZoomFactor` değerine göre ölçeklenir:

| Silah (`activeSlot`) | `adsZoomFactor` | Hedef FOV (`75° / zoom`) | ADS Fare Çarpanı (`1 / zoom`) | Dinlenme Nişangahı | ADS Nişangahı (`adsBlend = 1`) | Yayılma Sönümü |
| :--- | :---: | :---: | :---: | :--- | :--- | :---: |
| **Beretta Superpoze** (`primary`) | **`1.10`** | **`68.18°`** | `0.909` | 4 yay, `r = 14.0 px` | 4 yay, **`r = 12.0 px`** (`-2.0 * adsBlend`) | `0.85 → 0.68` |
| **Tisaş M1911** (`pistol`) *(YENİ)* | **`1.15`** | **`65.22°`** | `0.870` | **Kompakt artı**: `gap = 5.0 px`, `len = 5.5 px`, `stroke = 1.8`, nokta `1.3 px` | **Dar kompakt artı**: **`gap = 3.0 px`**, **`len = 4.5 px`** | `0.85 → 0.58` |
| **M11 UZI** (`primary`) | **`1.20`** | **`62.50°`** | `0.833` | 4 çizgi, `gap = 8.0 px`, `len = 6.0 px` | 4 çizgi, **`gap = 5.2 px`**, **`len = 5.0 px`** | `0.95 → 0.64` |
| **Sarsılmaz MPT-76** (`primary`) | **`1.25`** | **`60.00°`** | `0.800` | 4 çizgi, `gap = 6.0 px`, `len = 8.0 px` | 4 çizgi, **`gap = 3.5 px`**, **`len = 6.5 px`** | `0.85 → 0.55` |
| **Taktik Bıçak** (`knife`) | `1.00` (ADS yok) | `75.00°` | `1.000` | `3 px` elmas + `±10 px` yan tırnak (`±14 px` savurma) | — | — |
| **El Bombası** (`grenade`) | `1.00` (ADS yok) | `75.00°` | `1.000` | `r = 12 px` kesikli çember (`4 4`) + `1.8 px` nokta | — | — |

- **ADS Hareket Hızı (`PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80`)**: `primary` veya `pistol` slotunda ADS açıkken (`!isReloading`) yürüyüş ve eğilme hızı **%20 düşer** (`× 0.80`), hızlı koşma kapanır.
- **Odak Çerçevesi (`.ads-focus-vignette`)**: Opaklık `adsBlend * ((activeZoom - 1) / 0.25)` ile silahın yakınlaştırma derecesine orantılı (Beretta'da çok hafif, MPT-76'da tam) uygulanır.

#### E. Sağ Alt — `64×24` Tisaş M1911 SVG & 4 Slotlu Ekipman Şeridi (`#1, #2`)

- **Aktif Ekipman Büyük Sprite'ı (`128×48px` masaüstü, `104×39px` tablet, `88×33px` telefon)**:
  - `primary`: `Beretta Superpoze` / `Sarsılmaz MPT-76` / `M11 UZI` (`v0.3` SVG'ler korunur).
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
  - `primary`: `4 / 24`, `30 / 90`, `32 / 96` (`34px / 20px` `--font-pixel`).
  - **`pistol`**: **`7 / 14`** (`34px / 20px` `--font-pixel`; `ammo <= 2` iken `#FBBF24` düşük uyarı, `ammo === 0` iken `#FF9088`, `0 / 0` nabız).
  - `knife`: `BIÇAK` + `∞`.
  - `grenade`: `BOMBA` + `×1` (harcanınca slot atlanır, geçici gösterimde `×0` `#FF9088`).
- **4 Slotlu Kompakt Ekipman Şeridi (`.hud-slot-strip`, Masaüstü & Telefon)**:
  - Yan yana `4` keskin slot öğesi (`gap: 5px`, `border-radius: 0`, `border-bottom: 2px solid`):
    1. **Slot 1 (`primary`)**: `[1]` (Poligon `[1-3]`) + mini ana silah ikonu (`26×11`)
    2. **Slot 2 (`pistol`)**: **`[2]`** (Poligon **`[4]`**) + mini M1911 ikonu (`22×11`)
    3. **Slot 3 (`knife`)**: **`[3]`** (Poligon **`[5]`**) + mini bıçak ikonu (`20×11`)
    4. **Slot 4 (`grenade`)**: **`[4]`** (Poligon **`[6]`**) + mini bomba ikonu (`15×11`) + **`×1`** / **`×0`**
  - **El Bombası Yenilenme Çubuğu Kaldırılır (`v0.4`)**: `.hud-slot-regen-bar` ve `.hud-slot-regen-text` tamamen kaldırılır. `grenades === 0` olduğunda Slot 4 hem çok oyunculuda hem Poligon'da `×0` (`opacity: 0.38`, `#FF9088`) olarak sönük kalır ve `Scroll` döngüsünde otomatik atlanır.
  - **Scroll İpucu (Yalnızca Masaüstü)**: `↕ Scroll` (`10px` mono).

---

## 5. 3D Pixel-Art Karakter & 3P Ölüm Yere Devrilme Tasarımı (`CharacterRig.ts`, `#7, #9`)

### 5.1 Korunan Ölçüler & `v0.4` 3P Güncellemeleri
- Gerçek insan oranları (`1.80 m` ayakta / `1.25 m` eğilirken, göz `1.62 m` / `1.06 m`, genişlik `0.70 m`) ve `90 ms` hit flash korunur.
- **3P `3.0 sn` Doğuş Koruması**: `shieldMesh` (`0.86 × 1.90 × 0.86 m`, `#67CEFF`, `opacity: 0.24`) sunucudan gelen `spawnProtected` (`3.0 sn`) boyunca görünür.
- **3P Tisaş M1911 (`weaponSocket`)**: `CharacterRig.weaponSocket` içinde `shotgun`, `rifle`, `smg`, **`pistol`** (`scale: 1.15`, `pos: (0.04, 0.01, -0.02)`), `knife` ve `grenade` yer alır. `activeSlot === 'pistol'` iken `pistolMesh` görünür; `triggerMuzzleFlash()` hem `primary` hem `pistol` slotlarında namlu parlamasını tetikler.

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
- *(Korunan `v0.3` şarjör animasyonları: Beretta Superpoze `1.6 sn` namlu kırma + eksik fişek kadar `1..4` kırmızı 12 cal pixel-art fişek, Sarsılmaz MPT-76 `1.8 sn`, M11 UZI `1.4 sn` birebir korunur.)*

### 6.2 Silah Bazlı 1P Viewmodel Duruş, ADS Hizalama ve Geri Tepme Tablosu (`VIEWMODEL_SCALE = 0.26`)

| Silah (`FirearmId`) | Dinlenme (`* S`) | ADS Hedefi (`* S`) | ADS İnce Açı (`rotX, rotY, rotZ`) | Geri Tepme (`recoilZ`, `recoilPitch`) | Toparlanma (`recoverRate`) | Flaş (`ms`) |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| **Beretta Superpoze** (`1.10x`) | `(0.26, -0.24, -0.46)` | `(0.135, -0.208, -0.42)` | `(+0.012, +0.020, 0)` | `0.105*S`, `0.155 rad` | `9.5 /sn` | `55` |
| **Tisaş M1911** (`1.15x`) *(YENİ)* | **`(0.21, -0.21, -0.37)`** | **`(0.082, -0.168, -0.33)`** | **`(+0.010, +0.024, 0)`** | **`0.048*S`, `0.088 rad`** (+ sürgü kick `Z +0.042`) | **`17.5 /sn`** | **`35`** |
| **M11 UZI** (`1.20x`) | `(0.22, -0.21, -0.38)` | `(0.090, -0.178, -0.345)` | `(+0.012, +0.022, 0)` | `0.026*S`, `0.034 rad` | `22.0 /sn` | `30` |
| **Sarsılmaz MPT-76** (`1.25x`) | `(0.24, -0.22, -0.44)` | `(0.086, -0.184, -0.39)` | `(+0.010, +0.020, 0)` | `0.042*S`, `0.052 rad` | `16.5 /sn` | `40` |

### 6.3 TurboDuty Benzeri Akıcı Fare & 1P Silah Kontrol Hissiyatı Sabitleri (`#8`)

| Kinematik Bileşen | Tasarım Parametreleri | ADS Modülatörü | `prefers-reduced-motion: reduce` |
| :--- | :--- | :---: | :---: |
| **Ham Fare (`PointerLock`)** | `requestPointerLock({ unadjustedMovement: true })` (desteksiz tarayıcıda standart yedek). İlk `2` olay & `|dx| > 320 || |dy| > 320` spike bastırma. Sıfır yapay gecikmeli doğrudan `yaw`/`pitch`. | Hassasiyet `× (1 / activeAdsZoomFactor)` | Değişmez (doğrudan nişan korunur) |
| **Yaylı Mouse Sway** | Kritik sönümlü üstel yay (`swayRate = 14 /sn`): yatay/dikey kayma **`±0.030 m * S`** (`clamp`), bilek yuvarlanması **`±0.055 rad`**. | **`× 0.30`** (`%70` sönüm — nişan kaya gibi sabit) | Genlik **`× 0.30`** (`%70` azaltılır) |
| **Yana Yürüme Eğimi (Strafe Roll)** | `A/D` yan hareketinde 1P silah Z-ekseninde yumuşak yana eğilme **`±0.036 rad`** (`rollRate = 12 /sn`). | **`× 0.30`** (`%70` sönüm) | Genlik **`× 0.30`** (kamera mikro-eğimi **`0`**) |
| **Figure-8 Yürüme / Koşma Bob** | `bobX = sin(phase) * ampX`, `bobY = -abs(cos(phase)) * ampY` (yürüme `freq 9.0`, `amp 0.012*S`; koşu `freq 13.5`, `amp 0.022*S`, hafif yatay koşu roll'u). | **`× 0.28`** (`%72` sönüm) | Genlik **`× 0.30`** |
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

---

## 7. `v0.4` Ses Tasarımı Ekleri (`AudioEngine.ts`)

`v0.3`'ün tüm ses katmanları (Beretta kırmızı 12 cal fişekli reload, MPT-76/UZI reload, belirgin rakip isabeti & `C6/G6` kill onayı, kuru duvar isabeti, bıçak, el bombası) korunur; `v0.4`'te 3 yeni ses katmanı eklenir:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef |
| :--- | :--- | :--- |
| **Tisaş M1911 `.45` Atış (`playShot('pistol')`)** | 1) Tok alt-orta gövde darbesi (`260→88 Hz` üçgen `52 ms`, gain `0.42`)<br>2) Keskin `.45` namlu çatlağı (`1400–3200 Hz` bant gürültü `68 ms`, gain `0.48`)<br>3) `now+28 ms` metal sürgü geri dönüş tıkı (`3100→1800 Hz` `18 ms`, gain `0.18`) | Yarı otomatik, keskin, staccato ve tok `.45` tabanca karakteri |
| **Tisaş M1911 Şarjör (`playReload('pistol')`, `1.35 sn`)** | • `0.08s`: Şarjör kilidi tıkı (`1480→920 Hz` kare `18 ms`)<br>• `0.24s`: İnce çelik şarjör çıkarma sürtünmesi (`2100→1100 Hz` bant gürültü `65 ms`)<br>• `0.92s`: Yeni 7'lik şarjör tok oturtma (`420→185 Hz` üçgen `40 ms` + `1380→940 Hz` klik `22 ms`)<br>• `1.04s` → `1.16s`: Üst sürgü geriye çekiş (`1850→2600 Hz`, `70 ms`) + sert yaylı çelik bırakma şaklaması (`2900→1350 Hz` + `480→220 Hz`, `48 ms`) | 1P şarjör animasyonunun 4 mekanik aşamasıyla birebir faz-kilitli; `cancelReload()` ile anında kesilir |
| **1P Ölüm Yere Düşme (`playDeathFall()`)** | `t ≈ 0.42 sn`'de tek seferlik tok yere düşme darbesi: düşük frekanslı gövde çarpması (`135→42 Hz` sinüs+üçgen `140 ms`, gain `0.48`) + boğuk zemin/ekipman sürtünmesi (`420→140 Hz` düşük geçiren gürültü `110 ms`, gain `0.26`) | 1P kameranın zemine oturuşunu fiziksel ağırlıkla tamamlar |
