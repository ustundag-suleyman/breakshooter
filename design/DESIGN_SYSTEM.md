# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.6`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.6'` (paket sürümü `0.6.0`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Pixel-Art Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu, altın `#FBBF24` MVP & kafa vuruşu vurgusu; oyun içinde kutusuz pixel-art HUD ve **keskin `0px` köşeli arcade pixel-art skor tabelası / `Tab` skor tablosu / Maç Sonu MVP ekranı**.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), 3 bölgeli hitbox'a hizalı eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: Güncel sürüm kararları için `docs/V0_6_SPEC.md`; çalışma sınırları için `AGENTS.md`.

---

## 1. Tasarım İlkeleri (`v0.6`)

1. **Bölgesel Vuruş Geri Bildirimi & Silah Dengesi (`v0.6`)**: `Sarsılmaz MPT-76` (`18/13/10`, `9.5/sn`), `M11 UZI` (`15/10/8`, `11.4/sn` — MPT-76'dan `+%20` seri) ve `Tisaş M1911` (`18/12/8`, `4.5/sn`) karakterin 3D eklem oranlarına hizalı 3 bölgede (Kafa / Üst Gövde / Alt Gövde) hasar verir; `Beretta Superpoze` mevcut `8×10` saçma modelini bölge ayrımı olmadan korur. Kafa vuruşları **altın-amber (`#FBBF24`)** hitmarker (öldürücü kafa vuruşunda `#FF5A52` + altın dış parlama), kayan hasarda altın `★ KAFA` etiketi, Kill Feed'de keskin `0px` `KAFA` rozeti ve metalik kask tınılı sesle anında ayırt edilir.
2. **Shift ile Yavaş Yürüme, Doğal Karakter Yürüyüşü ve Çok Hafif Kamera Sarsıntısı (`v0.6`)**: Hızlı koşma (`7.8 m/s`), `3 sn` stamina sistemi ve alt orta stamina barı tamamen kaldırılır; yerine **`Shift` = Yavaş Yürüme** (`walkSpeed = 5.5 m/s` yerine **`-%30` daha yavaş `3.85 m/s`**, tüm yönlerde sınırsız, ADS ile uyumlu `3.08 m/s`, eğilmede `3.0 m/s` öncelikli) gelir. `evaluateWalkCameraBob` adım fazına senkron yumuşak baş salınımı (`walk` `±0.024 m`, `slowWalk` `±0.014 m`, `crouch` `±0.011 m`) ve iniş oturması (`cameraLandingDip`, max `-0.055 m`) üretir; ADS'te **`%75` sönümlenir**, `prefers-reduced-motion: reduce` iken `0` olur. Sol/sağ alternatifli (`±6%` perde) yumuşak AVM ayak sesleri `Shift` yavaş yürüyüşte **`~%45`** kısık ve hıza orantılı seyrek çalınır.
3. **Keskin Pixel-Art Skor Kimliği (`v0.4` kazanımları korunur)**: Üst orta canlı skor tabelası (`.hud-score-capsule`), Poligon üst barı (`.hud-poligon-capsule`), `Tab` skor tablosu (`ScoreboardOverlay`) ve Maç Sonu genel tablo/MVP ekranı (`MatchEndOverlay`) **keskin `0px` piksel köşeli**, `2px` koyu dış çerçeveli (`#120E0E`), `2px` iç piksel bevel vurgulu, sert alt piksel gölgeli (`0 4px 0 rgba(14,10,10,0.88)`), kare piksel takım rozetli ve `--font-pixel` (`Silkscreen`) rakamlıdır. Maç Sonu sıra numarası (`.scoreboard-table td.num.rank-cell`) `--font-pixel` kullanır.
4. **4 Slotlu Kutusuz Pixel-Art HUD, Genişletilmiş Hedef Artısı, Silah Bazlı ADS ve Ölüm Kinematiği**: Sol altta yalnızca can (`100 HP`), alt orta alan tamamen temiz (stamina barı kaldırıldı), sağ altta aktif ekipman `64×24` piksel sprite'ı + sayaç + 4 slotlu kompakt şerit (`[1] Ana Silah | [2] M1911 | [3] Bıçak | [4] Bomba ×1`) yer alır. Çok oyunculuda tek bomba `maxCarry: 1` olur ve her yeniden doğuşta `×1` verilir; yaşam içinde zamanlı yenilenme ve yenilenme çubuğu yoktur. Poligon'da bomba patladıktan sonra tek stok yeniden hazır olur. Merkezde tüm silahlarda ~%35–40 genişletilmiş, ferah ve okunaklı `DynamicCrosshair`, silah bazlı ADS (`1.10x–1.25x`, `~95 ms`, `-%20` hareket hızı), `3 sn` doğuş koruması, TurboDuty 1P fare/silah hissiyatı ve `0.75 sn` 1P / `2.20 sn` 3P ölüm yere düşüşü korunur.
5. **60+ FPS Disiplini & WCAG 2.1 Kontrastı**: Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; düşük kutu sayılı 1P/3P modeller, `NearestFilter` dokular ve nesne havuzu (`EffectsPool`) korunur. Koyu yüzeylerde en az `4.5:1` (AA) kontrast sağlanır; Türkçe karakterli etiketler (`Ç, Ğ, İ, Ö, Ş, Ü`) `--font-display`/`--font-sans`, saf sayılar ve saatler `--font-pixel` (`Silkscreen`) ile çizilir.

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
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#2B2525` üzerinde **`7.31:1` (AAA)** | Koyu zemin üzerinde marka metni, `v0.6` rozeti, seçili silah başlığı, MVP hasar metriği |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.6` rozeti dolgusu, seçili silah kartı ve aktif slot vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--mvp-gold` / `--hud-headshot-gold` | `#FBBF24` | `#2B2525` üzerinde **`8.94:1` (AAA)**; `#120E0E` ile `11.6:1` | MVP çerçevesi, **kafa vuruşu hitmarker**, kayan hasar altın vurgusu, öldürücü kafa vuruşu dış parlaması, `SON VURUŞ` |
| `--mvp-gold-text` / `--hud-headshot-text` | `#FDE68A` | `#261E11` üzerinde **`12.8:1` (AAA)**; `#191414` üzerinde `14.1:1` | `MAÇIN MVP'Sİ` rozeti, **Kill Feed `KAFA` rozeti**, Poligon kafa hasar etiketi |
| `--hud-headshot-bg` | `#261E11` | `#FDE68A` ile **`12.8:1` (AAA)** | **YENİ (`v0.6`)**: Kill Feed `KAFA` rozeti ve Poligon kafa etiketi koyu sıcak altın tabanı |
| `--hud-headshot-glow` | `rgba(251, 191, 36, 0.72)` | — | **YENİ (`v0.6`)**: Kafa vuruşu hitmarker ve öldürücü kafa vuruşu altın dış parlaması |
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
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.94:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, düşük şarjör, Host tacı, **SON VURUŞ** |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.84:1` (AA) | Ölü (`✕`), `<40 FPS`, `>120 ms` ping, kritik can (`<= 30 HP`), boş mermi/bomba `×0` |
| `--status-info` | `#67CEFF` | `5.62:1` / `8.44:1` (AA+) | `3 sn` doğuş koruması kalkanı, Poligon Antrenman CTA & üst bar şeridi |
| `--team-red` / `--team-red-text` | `#DA463E` / `#FF9A94` | `4.89:1` / `7.31:1` | Kırmızı Takım kanat/kare rozet ve metin |
| `--team-blue` / `--team-blue-text` | `#3B82F6` / `#8CC4FF` | `5.43:1` / `8.16:1` | Mavi Takım kanat/kare rozet ve metin |

### 2.4 Doğrudan Kullanılabilir `tokens.css` Ek ve Güncel Bloğu (`v0.6`)

Mevcut `tokens.css` içindeki tüm `v0.3`/`v0.4` tokenları korunur; aşağıdaki `v0.6` kafa vuruşu tokenları eklenir:

```css
:root {
  /* === v0.4 Pixel-Art Skor Tabelası & Skor Tabloları (korunur) === */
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

  /* === v0.6 Kafa Vuruşu (Headshot) Görsel Vurgu Tokenları === */
  --hud-headshot-gold: #FBBF24;
  --hud-headshot-text: #FDE68A;
  --hud-headshot-bg: #261E11;
  --hud-headshot-glow: rgba(251, 191, 36, 0.72);

  /* === v0.4 Ölüm Düşüşü Koyu Kırmızı Vinyet (korunur) === */
  --hud-death-vignette-core: rgba(72, 10, 10, 0.16);
  --hud-death-vignette-edge: rgba(138, 18, 16, 0.88);

  /* === Takım Renkleri === */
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
  - Poligon üst barında **`6` düğme** yer alır: `[1] Beretta Superpoze`, `[2] Sarsılmaz MPT-76`, `[3] M11 UZI`, `[4] M1911`, `[5] Bıçak`, `[6] Bomba ×1` (tükenince `Bomba ×0` sönük + `disabled`; patlama tamamlanınca ×1 yeniden hazır, geri sayım yok). Tooltip birebir: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`.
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
| **8 Sütunlu Pixel Genel Tablo (`.match-end-table-wrap`)** | `border-radius: 0`, `background: #191414`, `border: 2px solid #120E0E`, `box-shadow: inset 2px 2px 0 rgba(0,0,0,0.48)`. Sütunlar: `#`, `Takım`, `Oyuncu`, `Öldürme`, `Ölme`, `K/D`, `Hasar`, `Ping`. **(`v0.6` CSS Specificity Düzeltmesi)**: `.scoreboard-table td.num.rank-cell` için `font-family: var(--font-pixel); font-size: 12px; font-weight: 700; color: var(--text-muted);` tanımlanır (böylece `.scoreboard-table td.num`'daki `var(--font-mono)` kuralını kesin olarak ezer); `.scoreboard-table td.num.rank-cell.is-first` `#FBBF24` renk alır. Takım sütunu `8×8px` kare piksel rozet (`border-radius: 0`) + `Kırm.` / `Mavi`; `MVP` rozeti `border-radius: 0`, `#FBBF24` zemin, `#120E0E` metin + `1px solid #120E0E`; satır sol şeridi `.is-mvp` `4px #FBBF24`, `.is-self` `4px #DA463E`. |
| **Responsive Taşmasız Garanti** | `1280×800` ve `1024×768`: 8 sütun yatay kaydırmasız tek bakışta sığar. `390×844`: `.match-end-mvp-card` dikey + `.mvp-metrics` `2×2` grid, `.match-end-table-wrap` `overflow-x: auto` + `font-size: 11px` + `padding: 6px 4px` (`white-space: nowrap`) ile modal/sayfa dışına **`0px`** yatay taşma. |

---

## 4. Global Silah & Ekipman Kartları ve HUD Bileşenleri (`v0.6`)

### 4.1 Global Silah & Ekipman (`CombatSourceId`) Tablosu (`v0.6` Oyun Değerleri)

`WeaponId` ana silah seçimi (`shotgun`, `rifle`, `smg`), `FirearmId = WeaponId | 'pistol'`, `EquipmentSlot = 'primary' | 'pistol' | 'knife' | 'grenade'` ve `CombatSourceId = WeaponId | 'pistol' | 'knife' | 'grenade'` olarak tek kaynaktan (`shared/`) tüketilir:

| `CombatSourceId` | Slot | Üst Siyah Bant (`typeLabel`) | Ana Ad (`name`) | Kill Feed (`shortName`) | Hasar (`Kafa / Üst / Alt`) | Oyun Atış Hızı* | Şarjör / Yedek | ADS Yakınlaştırma | Rol / Özellik |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `shotgun` | `primary` | **Pompalı Tüfek** | **Beretta Superpoze** | `Beretta Superpoze` | **`8×10`** (`80`, bölge farkı yok) | `1.4/sn` | `4 / 24` | `1.10x` (`68.18°`) | Yakın Mesafe · Yıkıcı |
| `rifle` | `primary` | **Tam Otomatik Tüfek** | **Sarsılmaz MPT-76** | `Sarsılmaz MPT-76` | **`18 / 13 / 10`** (`damagePerPellet = 13`) | **`9.5/sn`** | `30 / 90` | `1.25x` (`60.00°`) | Orta-Uzak · Dengeli |
| `smg` | `primary` | **Hafif Makineli Tüfek** | **M11 UZI** | `M11 UZI` | **`15 / 10 / 8`** (`damagePerPellet = 10`) | **`11.4/sn`** (`+%20`) | `32 / 96` | `1.20x` (`62.50°`) | Yakın-Orta · Çok Seri |
| `pistol` | `pistol` | **Tabanca** | **Tisaş M1911** | `M1911` | **`18 / 12 / 8`** (`damagePerPellet = 12`) | **`4.5/sn`** (Yarı Oto) | `7 / 14` | `1.15x` (`65.22°`) | Yan Silah · +%8 Hız |
| `knife` | `knife` | **Yakın Dövüş** | **Taktik Bıçak** | `Bıçak` | `50` | `1.6/sn` | `∞` | — | `2.3 m` · +%12 Hız |
| `grenade` | `grenade` | **Patlayıcı** | **El Bombası** | `El Bombası` | `30` (`1.5m`) → `8` (`5m`) | — | `1` (her doğuşta) | — | `2.0 sn` fünye · yaşam içinde yenilenmez |

\* Oyun atış hızı, ateş aralığı ve denge içindir; WeaponCardGrid kartlarında ve Başlangıç Silahın alanında gösterilmez.

- **El Bombası Kaynak ve Fırlatma Kuralı**: `maxCarry: 1`, `refillOnRespawn: true`, `poligonRegenSeconds: 0`; `throwSpeed: 21.0 m/s`, `throwUpwardBoost: 3.6 m/s`. Çok oyunculuda oyuncu başlangıçta ve her yeniden doğuşta `1` bomba alır; aynı yaşam içinde zamanlı yenilenme ve sayaç çubuğu yoktur, stok üst üste birikmez. Poligon'da patlama bitince tek bomba yeniden hazır olur; zamanlı yenilenme çubuğu gösterilmez.

- **`WeaponCardGrid` (`v0.6`) İstatistik Gösterim Kuralı**:
  - **Normal Kartlar (Bekleme Lobisi, `DeployOverlay`, `DeathOverlay`, Poligon ESC)** — taşmasız 2 kompakt satır (`tabular-nums`); kartlarda ateş hızı `/sn` gösterilmez:
    - `Beretta Superpoze`: `Hasar: 8×10 (Saçma)` / `Şarjör: 4 / 24`
    - `Sarsılmaz MPT-76`: `Kafa 18 · Üst 13 · Alt 10` / `Şarjör: 30 / 90`
    - `M11 UZI`: `Kafa 15 · Üst 10 · Alt 8` / `Şarjör: 32 / 96`
    - M11 UZI alt başlığı: `Yakın-Orta · Çok Seri`; oynanıştaki `+%10` hareket hızı kart metninde yazılmaz.
  - **Kompakt Kartlar (`EscSettingsModal` Poligon seçici)**:
    - `8×10 · 4/24` · `18/13/10 · 30/90` · `15/10/8 · 32/96`
  - **Sabit Yan Silah (`Tisaş M1911`)**: `WeaponCardGrid` yalnızca 3 ana silahı (`WEAPON_LIST`) sunar; **Tisaş M1911 (`Kafa 18 · Üst 12 · Alt 8 · 7/14`)** tüm oyuncuların Slot #2 sabit yan silahıdır (her doğuşta `7/14` yenilenir). Ateş hızı `4.5/sn` oyun istatistiği olarak korunur, kart alanında gösterilmez.
  - **Başlangıç Silahın Bilgi Metni (`WaitingLobbyView`)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`; yan silah, hasar veya bomba kuralı bu alana eklenmez.
  - **Bomba Mikro Metinleri**: `HowToPlayCard` notu `Her doğuşta 1 el bombası`; `DeployOverlay` alt notu `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası verilir · Canlıyken ana silah değiştirilmez.`; `DeathOverlay` alt notu `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi ve el bombası (1 adet) yenilenir.`.

### 4.2 Kutusuz Pixel-Art HUD Öğeleri (`v0.6`)

#### A. Sol Üst — `3.0 sn` Doğuş Koruması Çubuğu
- `PLAYER_PHYSICS.spawnProtectionSeconds = 3.0` (`3000 ms`).
- İlerleme çubuğu `spawnProtectionRemainingMs / 3000` oranında akar (`3.0s → 0.0s`). İlk ateş (`primary`/`pistol`), bıçak veya bomba eylemi doğuş korumasını anında sonlandırır.

#### B. Sol Alt Can & `Shift` Yavaş Yürüme — Alt Orta Stamina Barının Kaldırılması (`v0.6`)
- Sol altta yalnızca `PixelHeartGlyph` + `44px` (`34px` tel) `--font-pixel` can + `HP` bulunur.
- **Alt Orta Stamina Barı Kaldırılır (`v0.6`)**: Eski `.hud-stamina-wrap`, şimşek ikonu (`PixelBoltGlyph`) ve `YORGUN` etiketi masaüstü, tablet ve telefon görünümlerinden **tamamen kaldırılır**; alt orta görüş alanı temiz ve engelsiz kalır.
- **`Shift` ile Yavaş Yürüme Kuralları (`v0.6`)**:
  - Hızlı koşma (`7.8 m/s`, `3 sn` dayanıklılık tüketimi ve yorgunluk kilidi) tamamen kaldırılır.
  - Normal hareket hızı `walkSpeed = 5.5 m/s` iken `Shift` basılı tutulduğunda hareket hızı tam **`-%30`** azalır (`slowWalkSpeedMultiplier = 0.7`, **`slowWalkSpeed = 3.85 m/s`**).
  - Tüm yönlerde (ileri, geri, yan, çapraz) sınırsız çalışır; ayrı bir HUD göstergesine ihtiyaç duymaz (daha sakin yürüyüş kamerası, daha düşük hareket dağılımı ve kısık ayak sesiyle hissedilir).
  - Eğilme (`Ctrl` / `C`, `crouchSpeed = 3.0 m/s`) aktifken eğilme hızı önceliklidir (`Shift` üst üste binip ekstra yavaşlatmaz).
  - Sağ tık yakınlaştırma (`ADS`, `0.80x`) ile birlikte uyumlu çalışır (`3.85 × 0.80 = 3.08 m/s`).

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

#### D. Silah Bazlı ADS Yakınlaştırma & Genişletilmiş Hedef Artısı (`DynamicCrosshair`, `v0.6`)

`DynamicCrosshair` (`120×120` SVG çerçevesi içinde) `v0.6`'te tüm silahlarda ~%35–40 daha geniş, okunaklı ve ferah hale getirilir. `adsBlend ∈ [0, 1]` (`ADS_LERP_RATE = 30`, `~95 ms` akıcı geçiş) ile her ateşli silahın FOV'u, fare hassasiyeti ve nişangah geometrisi kendi `adsZoomFactor` değerine göre ölçeklenir:

| Silah (`activeSlot`) | `adsZoomFactor` | Hedef FOV (`75° / zoom`) | ADS Fare Çarpanı (`1 / zoom`) | Dinlenme Nişangahı (`adsBlend = 0`) | ADS Nişangahı (`adsBlend = 1`) | Çizgi & Merkez Nokta | Yayılma Sönümü |
| :--- | :---: | :---: | :---: | :--- | :--- | :---: | :---: |
| **Beretta Superpoze** (`primary`) | **`1.10`** | **`68.18°`** | `0.909` | 4 yay, **`baseR = 19.0 px`**, yarım kiriş `6.5 px` | 4 yay, **`r = 16.2 px`** (`-2.8 * adsBlend`) | `stroke = 2.4`, nokta `r = 1.6` | `0.85 → 0.68` |
| **Tisaş M1911** (`pistol`) | **`1.15`** | **`65.22°`** | `0.870` | 4 çizgi, **`baseGap = 7.0 px`**, **`len = 8.0 px`** | 4 çizgi, **`gap = 4.6 px`** (`-2.4`), **`len = 6.5 px`** (`-1.5`) | `stroke = 2.0`, nokta `r = 1.4` | `0.85 → 0.58` |
| **M11 UZI** (`primary`) | **`1.20`** | **`62.50°`** | `0.833` | 4 çizgi, **`baseGap = 11.0 px`**, **`len = 9.0 px`** | 4 çizgi, **`gap = 7.5 px`** (`-3.5`), **`len = 7.5 px`** (`-1.5`) | `stroke = 2.2`, nokta `r = 1.4` | `0.95 → 0.64` |
| **Sarsılmaz MPT-76** (`primary`) | **`1.25`** | **`60.00°`** | `0.800` | 4 çizgi, **`baseGap = 8.5 px`**, **`len = 11.0 px`** | 4 çizgi, **`gap = 5.5 px`** (`-3.0`), **`len = 9.0 px`** (`-2.0`) | `stroke = 2.2`, nokta `r = 1.4` | `0.85 → 0.55` |
| **Taktik Bıçak** (`knife`) | `1.00` (ADS yok) | `75.00°` | `1.000` | `3 px` elmas + **`±12 px` yan tırnak** (`5 px` uzunluk; savurmada **`±16 px`**) | — | `stroke = 2.0` | — |
| **El Bombası** (`grenade`) | `1.00` (ADS yok) | `75.00°` | `1.000` | **`r = 14 px`** kesikli çember (`4 4`) + `1.8 px` nokta | — | `stroke = 2.0` | — |

- **Dinamik Dağılım & `Shift` Yavaş Yürüme**: Hareket/ateş/hava dağılım tepkisi (`spreadPx`) ve ADS'te toplanma akıcılığı korunur; `Shift` yavaş yürüyüşte hız `-%30` düşük olduğundan hareket kaynaklı nişangah açılması doğal olarak normal yürüyüşten daha dar kalır.
- **ADS Hareket Hızı (`PLAYER_PHYSICS.adsMoveSpeedMultiplier = 0.80`)**: `primary` veya `pistol` slotunda ADS açıkken (`!isReloading`) hareket hızı **%20 düşer** (`× 0.80`); `Shift` yavaş yürüyüş ile birlikte uyumlu çalışır (`5.5 × 0.70 × 0.80 = 3.08 m/s`).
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
  - `grenade`: `BOMBA` + `×1` (harcanınca slot atlanır, geçici gösterimde `×0` `#FF9088`; sonraki doğuşta veya Poligon'da patlama tamamlanınca `×1`).
- **4 Slotlu Kompakt Ekipman Şeridi (`.hud-slot-strip`, Masaüstü & Telefon)**:
  - Yan yana `4` keskin slot öğesi (`gap: 5px`, `border-radius: 0`, `border-bottom: 2px solid`):
    1. **Slot 1 (`primary`)**: `[1]` (Poligon `[1-3]`) + mini ana silah ikonu (`26×11`)
    2. **Slot 2 (`pistol`)**: **`[2]`** (Poligon **`[4]`**) + mini M1911 ikonu (`22×11`)
    3. **Slot 3 (`knife`)**: **`[3]`** (Poligon **`[5]`**) + mini bıçak ikonu (`20×11`)
    4. **Slot 4 (`grenade`)**: **`[4]`** (Poligon **`[6]`**) + mini bomba ikonu (`15×11`) + **`×1`** / **`×0`**
  - **El Bombası Yenilenme Çubuğu Yoktur**: `.hud-slot-regen-bar` ve `.hud-slot-regen-text` gösterilmez. `grenades === 0` olduğunda Slot 4 `×0` (`opacity: 0.38`, `#FF9088`) olur ve `Scroll` döngüsünde atlanır. Çok oyunculuda her yeniden doğuşta stok `×1` olur; Poligon'da patlama tamamlanınca stok `×1` olur.
  - **Scroll İpucu (Yalnızca Masaüstü)**: `↕ Scroll` (`10px` mono).

#### F. Kafa Vuruşu Görsel Geri Bildirim Rehberi (`v0.6`, `MatchHud.tsx` & `global.css`)

1. **Hitmarker Durumları (`hitmarkerKind: 'none' | 'hit' | 'headshot' | 'kill'` + `hitmarkerIsHeadshot: boolean`)**:

| Durum | Çizgi Rengi | Çizgi Kalınlığı | Ölçek | Gölge / Dış Parlama | Not |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`hit`** (üst/alt gövde, saçma, bıçak, bomba) | `#FFFFFF` | `2.2 px` | `1.00` | `drop-shadow(0 0 2px rgba(0,0,0,0.9))` | Temiz beyaz X |
| **`headshot`** (öldürücü olmayan kafa vuruşu) | **`#FBBF24`** | **`2.6 px`** | **`1.14`** | `drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 6px rgba(251,191,36,0.72))` | Keskin `strokeLinecap="square"`, altın-amber X |
| **`kill`** (normal öldürme) | `#FF5A52` | `2.8 px` | `1.22` | `drop-shadow(0 0 2px rgba(0,0,0,0.9))` | Kırmızı bitiriş X |
| **`kill` + `isHeadshot`** (öldürücü kafa vuruşu) | **`#FF5A52`** | **`2.8 px`** | **`1.28`** | `drop-shadow(0 0 2px #120E0E) drop-shadow(0 0 5px #FBBF24) drop-shadow(0 0 11px rgba(251,191,36,0.85))` | Kırmızı iç X + güçlü altın dış parlama |

2. **Kayan Hasar Sayısı (`.floating-damage-num`)**:
   - Normal isabet: `#FAF7F5`, `18px` `--font-pixel` (`-13`, `-10`).
   - Normal öldürme (`.is-kill`): `#FF5A52`, `22px` `--font-pixel`.
   - **Kafa Vuruşu (`.is-headshot`)**: Altın-amber `#FBBF24` sayı (`20px` `--font-pixel`, `text-shadow: 0 0 8px rgba(251,191,36,0.58), var(--hud-shadow-pixel)`), solunda kompakt etiket **`★ KAFA`** (`--font-display 800 10px`, `#FDE68A`, `letter-spacing: 0.05em`).
   - **Öldürücü Kafa Vuruşu (`.is-kill.is-headshot`)**: `#FF5A52` `22px` sayı + `#FBBF24` `★ KAFA` ön etiketi + altın dış metin gölgesi (`0 0 10px rgba(251,191,36,0.78), var(--hud-shadow-pixel)`).
   - Süre ve animasyon (`bs-float-damage 650ms`) korunur; nişangahın sağ üstünde (`+20px, -16px`) süzülür.

3. **Kill Feed & `DeathOverlay` `KAFA` Pixel Rozeti (`.kill-feed-hs-badge`)**:
   - `item.isHeadshot === true` (veya `lastDeath.isHeadshot === true`) ise silah adının hemen sağında keskin `0px` pixel-art rozet gösterilir (`shotgun`, `knife`, `grenade` için gösterilmez):
   ```css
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
     - Kafa (`head`): **`Kafa -18`** / `Kafa -15` / `Kafa -18` (sırasıyla MPT-76 / UZI / M1911; `.hud-poligon-dmg.is-headshot` → `color: #FDE68A`, `background: #261E11`, `border: 1px solid rgba(251,191,36,0.65)`, `padding: 1px 6px`, `border-radius: 0`)
     - Üst Gövde (`upper`): **`Üst Gövde -13`** / `Üst Gövde -10` / `Üst Gövde -12` (`#FAF7F5`)
     - Alt Gövde (`lower`): **`Alt Gövde -10`** / `Alt Gövde -8` / `Alt Gövde -8` (`#D8D0CE`)
   - `Beretta Superpoze`: mevcut toplam saçma metni korunur (örn. `Beretta Superpoze -80`).

---

## 5. 3D Pixel-Art Karakter, 3 Bölgeli Hitbox Oranları & 3P Ölüm Devrilmesi (`CharacterRig.ts`)

### 5.1 Korunan Ölçüler, 3 Bölgeli Hitbox Hizalaması (`v0.6`) & 3P Görsel Kurallar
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

### 6.5 Karakter Yürüyüş Hissi ve Çok Hafif Kamera Sarsıntısı (`evaluateWalkCameraBob`, `v0.6`)

Yerde hareket ederken karakterin her adımını organik ama nişanı bozmayan, son derece düşük genlikli bir baş salınımı ile hissettirmek için `frontend/src/game/equipment.ts` içinde saf ve test edilebilir `evaluateWalkCameraBob` hesaplayıcısı (`stance: 'walk' | 'slowWalk' | 'crouch'`) tanımlanır:

| Hareket Durumu (`stance`) | Dikey Salınım (`sin(2 * phase)`) | Yatay Salınım (`cos(phase)`) | Mikro Roll | Mikro Pitch |
| :--- | :---: | :---: | :---: | :---: |
| **Normal Yürüyüş (`walk`, `5.5 m/s`)** | **`±0.024 m`** | **`±0.012 m`** | **`±0.0060 rad`** (`≈ ±0.34°`) | **`±0.0030 rad`** |
| **`Shift` Yavaş Yürüme (`slowWalk`, `3.85 m/s`, `-%30`)** | **`±0.014 m`** | **`±0.007 m`** | **`±0.0035 rad`** (`≈ ±0.20°`) | **`±0.0018 rad`** |
| **Eğilme (`crouch`, `3.0 m/s`)** | **`±0.011 m`** | **`±0.006 m`** | **`±0.0028 rad`** | **`±0.0014 rad`** |
| **Durma / Havada** | `0` | `0` | `0` | `0` |

- **ADS Sönümlemesi**: Sağ tık yakınlaştırma (`adsBlend: 0..1`) açıkken tüm kamera salınım genlikleri **`%75` azaltılır** (`adsScale = 1 - 0.75 * adsBlend`) — nişangah hedef üzerinde kaya gibi sabit kalır.
- **Yere İniş Oturması (`cameraLandingDip`)**: Havadan yere inişte iniş dikey hızına orantılı yumuşak kamera çökmesi (**`max -0.055 m`**, yaylı toparlanma) uygulanır ve eşzamanlı hafif iniş ayak darbesi sesi çalınır.
- **Yumuşak Başlama & Durma**: Hareket başladığında/durduğunda kamera ofsetleri `exp(-12 * dt)` üstel sönümlemesiyle sarsıntısız sıfırlanır.
- **`Shift` Yavaş Yürüme Uyumu**: `!isCrouching && move.walk && horizSpeed > 0.1` durumunda tüm yönlerde (ileri, geri, yan, çapraz) sakin `slowWalk` baş salınımı uygulanır; hızlı koşma (`sprint`) modu yoktur.
- **`prefers-reduced-motion: reduce`**: Kamera baş salınımı (`offsetX`, `offsetY`), mikro roll, mikro pitch ve `cameraLandingDip` tamamen **`0`** döndürülür.

---

## 7. `v0.6` Ses Tasarımı Ekleri (`AudioEngine.ts`)

`v0.3`/`v0.4`'ün tüm ses katmanları (Beretta kırmızı 12 cal fişekli reload, MPT-76/UZI/M1911 atış ve reload, kuru duvar isabeti, bıçak, el bombası, `playDeathFall`) korunur; `v0.6`'te **kafa vuruşu kask tınısı** ve **sol/sağ alternatifli AVM ayak sesi + iniş darbesi** eklenir:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef |
| :--- | :--- | :--- |
| **Kafa Vuruşu Kask/Kafa Tınısı (`playHit(isKill, source, isHeadshot)`)** *(YENİ `v0.6`)* | `isHeadshot === true` iken standart isabet üzerine eklenir:<br>1) Keskin üst kask kliki (`3100 → 2200 Hz` üçgen/kare `24 ms`, gain `0.58`)<br>2) Metalik kask yankısı (`1850 Hz` sinüs `72 ms`, gain `0.36` + `2780 Hz` üst harmonik `48 ms`, gain `0.18`)<br>3) Kısa kask çatlağı gürültüsü (`3200 → 2100 Hz` bant geçiren `22 ms`, Q `1.8`, gain `0.24`)<br>4) `isKill === true` ise mevcut `C6 → G6` çift tınılı bitiriş onayı korunur | Silah patlamasını ve gövde isabetini net biçimde yaran, tatmin edici parlak kask/kafa vuruşu onayı |
| **Sol/Sağ Alternatifli AVM Ayak Sesi & Yere İniş (`playFootstep`)** *(YENİ `v0.6`)* | • `stepAlternator` (`+1` / `-1` her adımda değişir) ile doğal **`±6%`** perde farkı (`pitchFactor = 0.94` / `1.06`)<br>• **Sıcak tok alt katman**: `150 → 72 Hz` (`slowWalk` `135 → 68 Hz`, `crouch` `125 → 65 Hz`) × `pitchFactor` sinüs/üçgen (`42 ms`, gain: `walk` `0.075`, **`slowWalk` `~0.034` (`~%45` ses düzeyi)**, `crouch` `0.030`)<br>• **AVM zemin sürtünme tıkı**: `480 → 420 Hz` (`slowWalk` `430 → 370 Hz`, `crouch` `390 → 340 Hz`) × `pitchFactor` bant geçiren gürültü (`44 ms`, Q `1.4`, gain: `walk` `0.095`, **`slowWalk` `~0.043` (`~%45` ses düzeyi)**, `crouch` `0.038`)<br>• **Adım aralığı**: `Shift` yavaş yürüyüşte adım aralığı hıza (`0.70×`) orantılı daha seyrek çalınır<br>• **İniş darbesi**: Havadan yere inişte `cameraLandingDip` ile eşzamanlı tok taban darbesi (`130 → 52 Hz` `65 ms` + `420 → 240 Hz` düşük geçiren `55 ms`) | `evaluateWalkCameraBob` adım çukuru ile birebir senkron; normal yürüyüşte tok, `Shift` yavaş yürüyüşte gizlilik hissi veren belirgin kısık (`~%45`) ve seyrek AVM zemin adımları |
| **Tisaş M1911 `.45` Atış & `1.35 sn` Reload (`v0.4` korunur)** | `.45` atış (`260→88 Hz` + `3200→1400 Hz` + `now+28 ms` sürgü tıkı); reload (`0.08s` kilit → `0.24s` çıkarma → `0.92s` oturtma → `1.04s/1.16s` sürgü şaklaması); `cancelReload()` destekli | Keskin yarı otomatik tabanca tınısı ve faz-kilitli şarjör mekaniği |
| **1P Ölüm Yere Düşme (`playDeathFall()`, `v0.4` korunur)** | `t ≈ 0.42 sn`'de `135→42 Hz` sinüs+üçgen (`140 ms`, gain `0.48`) + `420→140 Hz` düşük geçiren (`110 ms`, gain `0.26`) | 1P kameranın zemine oturuşunu fiziksel ağırlıkla tamamlar |
