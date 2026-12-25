# breakshooter — Tasarım Sistemi ve 3D Pixel-Art Rehberi (`v0.7.4`)

> **Marka / Sürüm**: `breakshooter` · `APP_VERSION = 'v0.7.4'` (hedef paket sürümü `0.7.4`, `<title>breakshooter</title>`, tüm arayüz Türkçe).
> **UI Estetik Yönelimi**: **Modern-Arcade Pixel-Art Taktik Nişancı** — `#484141` sıcak koyu antrasit arka plan üzerinde `#332D2D` derin kart katmanları, `#DA463E` canlı kırmızı-mercan marka vurgusu, altın `#FBBF24` MVP & kafa vuruşu vurgusu, zümrüt `#4ADE80` arkaplansız küçük yeşil `+` ve çapraz can iğnesi vurgusu; oyun içinde kutusuz pixel-art HUD ve **keskin `0px` köşeli arcade pixel-art skor tabelası / `Tab` skor tablosu / yan yana takım tablolu Maç Sonu MVP ekranı**.
> **3D Sanat Dili**: Terraria esintili renkli, canlı ve keskin **3D Pixel-Art** (`THREE.NearestFilter`, mipmap kapalı). Karakterler ortalama **gerçek insan oranlarında** (`1.80 m` ayakta, `1.25 m` eğilirken), 3 bölgeli hitbox'a hizalı eklemli blok modellerdir.
> **Tek Doğruluk Kaynağı**: v0.7.4 için onaylanmış kapsam ve bu teslimat belgeleri; aktif sürüm ve çalışma sınırları için `AGENTS.md` (`v0.7.4`); önceki sürümlerin temel kararları için `docs/V0_7_2_SPEC.md`.

---

## 1. Tasarım İlkeleri (`v0.7.4`)

1. **Silah Dengesi, MPT-76 Yürüyüş Dağılımı (+%30) & Bölgesel Vuruş Geri Bildirimi (`v0.7.4`)**: `Sarsılmaz MPT-76` (`19/14/11`, **`25/125`**, **`9.0/sn`** — tam hız hedef artısı `8.5 → ~29.9 px` [`29.85 px`, kabul aralığı `29–31 px`], tek formül `gap = Math.max(4, baseGap + spreadPx * 0.85)`, `moveSpread = 25.12 * moveRatio`, `160×160` SVG nişangah tuvali, ortak fizikte **`moveSpreadRad: 0.01521` rad**), `Kwc M11 Uzi` (`16/12/10`, `32/160`, `11.4/sn`) ve `Tisaş M1911` (`16/12/10`, **`7/21`**, `4.5/sn`) hasar değerlerini korur; `Beretta DT11` `8×10` saçma hasarını **`1.75/sn`** atış hızı (`1.4/sn`'den `+%25`), **`6 / 30`** şarjör, **`10–23 m`** etkili menzil (`minDamageRatio: 0.35`), **`baseSpreadRad: 0.058`** ve **`1–6` fişek** doldurma animasyonuyla sunar. Kafa vuruşları **altın-amber (`#FBBF24`)** hitmarker (öldürücü kafa vuruşunda `#FF5A52` + altın dış parlama), kayan hasarda altın `★ KAFA` etiketi, Kill Feed'de `40×15 px` (telefon `32×12 px`) büyütülmüş `8:3` silah ikonu + keskin `0px` `KAFA` rozeti ve metalik kask tınılı sesle ayırt edilir. Silah kartlarında `/sn` ateş hızı gösterilmez ve `Kwc M11 Uzi` alt başlığı `Yakın-Orta · Çok Seri` olarak korunur.
2. **Arkaplansız Küçük Yeşil `+` + 45° Çapraz Pixel-Art Şırınga HUD (`E`, `+30 HP`, `600 ms`, `v0.7.4`)**: Sol alt `.hud-vitals-cluster` dikey düzene alınır (`flex-direction: column; align-items: flex-start`); **sağlık göstergesinin (`♥ 100 HP`) hemen üstünde** arkaplansız, çerçevesiz, kutusuz (`background: transparent; border: none; box-shadow: none; padding: 0`) `.hud-heal-syringe-wrap` dikey sarmalayıcısı içinde **küçük keskin pixel-art yeşil `+` ikonu (`PixelPlusGlyph`, `8×8`, `16×16 / 14×14 / 12×12`, `crispEdges`)** + **`2 px` boşluk (`0 px` çakışma)** + **45° çapraz pixel-art şırınga (`PixelSyringeGlyph`, `24×24`, `56×56 / 48×48 / 40×40`)** ve sağında şırıngaya dikey ortalanmış sade **`E`** harfi (`36 / 30 / 26 px`) yer alır (`[E]` köşeli parantez, kutu, `×1` veya `+30` etiket kalabalığı yoktur). `4` görsel durum (hazır + hasarlı, hazır + 100 HP, uygulanıyor `600 ms` + altında minimal `3 px` yeşil ilerleme çizgisi, tükendi soluk gri `~0.35`) keskin piksel `drop-shadow` / `text-shadow` ile doğrudan sahne üstünde okunur; `+30 HP` toast'ı (`bottom: calc(100% + 8px)`) yeşil `+` ikonunun `8 px` üstünden çakışmadan yükselir. Tablette `.touch-joystick` (`bottom: 144px`) ile temiz `20 px` dikey açıklık sağlanır; sağ alt `54×54` dokunmatik `İğne` tuşu korunur.
3. **Belirginleştirilmiş Hasar Köşe Vinyeti & Yan Yana Takım Tablolu Maç Sonu (korunur)**: Mermi isabetinde 4 köşedeki kırmızı hasar vinyeti (`48% 48%` elipsler + `inset 0 0 68px` kenar derinliği + `computeDamageCornerPeak` / `computeDamageCornerDecaySec` eğrisi) merkez nişangahı **`%100` şeffaf** bırakarak düşük hasarlı tek mermilerde bile net algılanır. `MatchEndOverlay` (`max-width: 960px`) üstte Kazanan Banner + Altın Piksel MVP kartını korur; altta **Kırmızı Takım** ve **Mavi Takım** için ayrı, yan yana 7 sütunlu (`#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`) keskin pixel-art tablolar sunar (`1280×800` & `1024×768` yan yana, `390×844` üst üste, 0 px taşma).
4. **Canlı Çevrimiçi Oyuncu Sayacı, `C` Aç/Kapa Eğilme ve `Shift` Yavaş Yürüme (korunur)**: Ana sayfa üst çubuğunda (`.top-header-right`) `Bağlı · X ms` rozetinin hemen yanında Breakball tarzı `UsersIcon` + `{onlineCount} çevrimiçi` rozeti (`.badge-online`) canlı güncellenir. Eğilme tuşu **`C` aç/kapa (toggle)** çalışır (`Ctrl` basılı tutma yedeği ve ölüm/doğuş/menü sıfırlama güvenliğiyle). `Shift` = `-%30` yavaş yürüme (`3.85 m/s`, stamina çubuğu yok), `evaluateWalkCameraBob` yürüyüş kamerası salınımı ve sol/sağ alternatifli AVM ayak sesleri korunur.
5. **Korunan Kazanımlar, Bomba Menzil Artışı (`~17.0 m`), Büyütülmüş Kill Feed İkonları (`40×15` / `32×12`), 60+ FPS Disiplini & WCAG 2.1 Kontrastı (`v0.7.4`)**: Keskin `0px` pixel-art üst skor tabelası / Poligon barı / `Tab` skor tablosu, 4 slotlu kutusuz sağ alt HUD (`[1] Ana Silah | [2] M1911 | [3] Bıçak | [4] Bomba ×1`), her doğuşta `1` el bombası (**`24.5 m/s` / `4.1 m/s`**, düz atış ilk düşüş **`~17.0 m`**, yaşam içi yenilenme çubuğu yok), `160×160` genişletilmiş `DynamicCrosshair`, silah bazlı ADS (`1.10x–1.25x`, `-%20` hız), `3 sn` doğuş koruması, TurboDuty 1P fare/silah hissiyatı ve `0.75 sn` 1P / `2.20 sn` 3P ölüm düşüşü korunur. Statik AVM geometrisi en fazla `14` piksel materyal grubunda birleştirilir; koyu yüzeylerde en az `4.5:1` (AA) kontrast sağlanır.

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
| `--accent-text` | `#FF9A94` | `#484141` üzerinde **`4.89:1` (AA)**; `#2B2525` üzerinde **`7.31:1` (AAA)**; `#524A4A` ikon grafiğinde `4.36:1` (UI AA) | Koyu zemin üzerinde marka metni, `v0.7.4` rozeti, `.badge-online-icon`, seçili silah başlığı, MVP hasar metriği |
| `--accent-tint` | `rgba(218, 70, 62, 0.18)` | — | `v0.7.4` rozeti dolgusu, seçili silah kartı ve aktif slot vurgusu |
| `--accent-glow` | `rgba(218, 70, 62, 0.34)` | — | Birincil CTA dış ışıltısı, odak gölgesi |
| `--mvp-gold` / `--hud-headshot-gold` | `#FBBF24` | `#2B2525` üzerinde **`8.94:1` (AAA)**; `#120E0E` ile `11.6:1` | MVP çerçevesi, **kafa vuruşu hitmarker**, kayan hasar altın vurgusu, öldürücü kafa vuruşu dış parlaması, `SON VURUŞ` |
| `--mvp-gold-text` / `--hud-headshot-text` | `#FDE68A` | `#261E11` üzerinde **`12.8:1` (AAA)**; `#191414` üzerinde `14.1:1` | `MAÇIN MVP'Sİ` rozeti, `KAZANAN` takım etiketi, **Kill Feed `KAFA` rozeti**, Poligon kafa hasar etiketi |
| `--hud-headshot-bg` | `#261E11` | `#FDE68A` ile **`12.8:1` (AAA)** | Kill Feed `KAFA` rozeti, `KAZANAN` mini etiketi ve Poligon kafa etiketi koyu sıcak altın tabanı |
| `--hud-headshot-glow` | `rgba(251, 191, 36, 0.72)` | — | Kafa vuruşu hitmarker ve öldürücü kafa vuruşu altın dış parlaması |
| `--hud-heal-emerald` | `#4ADE80` | `#162E20` üzerinde **`8.72:1` (AAA)**; `#2B2525` üzerinde **`8.58:1` (AAA)** | Can İğnesi zümrüt serum + üst yeşil `+` ana dolgusu, minimal `3 px` enjeksiyon çizgisi, `HowToPlayCard` sol vurgu şeridi ve tablet `İğne` hazır kenarlığı |
| `--hud-heal-bright` | `#86EFAC` | `#191414` üzerinde **`12.6:1` (AAA)** | Aktif enjeksiyon `E` vurgusu, yeşil `+` / serum parlaması ve `+30 HP` yüzen bildirim |
| `--hud-heal-dark` | `#162E20` | `#86EFAC` ile **`10.4:1` (AAA)** | Yalnızca tablet dokunmatik `.touch-btn-heal.ready` zümrüt tabanı (sol alt `+` + şırınga HUD'u `v0.7.4`'te tamamen arkaplansız / `transparent`tır) |
| `--mvp-gold-tint` | `rgba(251, 191, 36, 0.16)` | — | MVP kartı ve takım tablosu MVP satırı sıcak altın dolgu |
| `--mvp-gold-border` | `rgba(251, 191, 36, 0.72)` | — | MVP piksel çerçeve vurgusu |
| `--text-on-accent` | `#FFFFFF` | Hover `#C83B33` üzerinde `5.09:1` | Dolu marka butonları |

> **Kontrast Kuralı**: Koyu arka plan (`#484141`, `#332D2D`, `#2B2525`, `#191414`) üzerinde küçük (`< 18px`) metin olarak ham `#DA463E` **kullanılmaz**; her zaman `--accent-text` (`#FF9A94`, `>= 4.89:1`) kullanılır.

### 2.3 Kenarlıklar, Metin Hiyerarşisi, Takımlar ve Anlamsal Renkler

| Token | Değer | Kontrast (`#484141` / `#2B2525`) | Kullanım |
| :--- | :--- | :--- | :--- |
| `--text-primary` | `#FAF7F5` | `9.34:1` / `14.02:1` (AAA) | Başlıklar, silah adları, oyuncu adları, canlı skor/saat, kutusuz HUD sayıları |
| `--text-secondary` | `#D8D0CE` | `6.56:1` / `9.85:1` (AA+/AAA) | Alt etiketler, siyah bant silah tipi metni, pasif slotlar |
| `--text-muted` | `#BDB3B1` | `4.86:1` / `7.29:1` (AA/AAA) | Placeholder, yedek mermi `/ 125`, `/ 160`, `/ 30`, `/ 21`, yardımcı ipucu, tablo başlıkları |
| `--status-success` | `#4ADE80` | `5.72:1` / `8.58:1` (AA+) | Canlı kare (`■`), `>=55 FPS`, `<60 ms` ping, `K/D >= 1.0`, bağlı |
| `--status-warning` | `#FBBF24` | `5.97:1` / `8.94:1` (AA+) | `40–54 FPS`, `60–120 ms` ping, düşük şarjör, Host tacı, **SON VURUŞ** |
| `--status-danger` | `#FF9088` | `4.55:1` / `6.84:1` (AA) | Ölü (`✕`), `<40 FPS`, `>120 ms` ping, kritik can (`<= 30 HP`), boş mermi/bomba `×0` |
| `--status-info` | `#67CEFF` | `5.62:1` / `8.44:1` (AA+) | `3 sn` doğuş koruması kalkanı, Poligon Antrenman CTA & üst bar şeridi |
| `--team-red` / `--team-red-text` | `#DA463E` / `#FF9A94` | `4.89:1` / `7.31:1` | Kırmızı Takım kanat/kare rozet ve metin |
| `--team-blue` / `--team-blue-text` | `#3B82F6` / `#8CC4FF` | `5.43:1` / `8.16:1` | Mavi Takım kanat/kare rozet ve metin |

### 2.4 Doğrudan Kullanılabilir `tokens.css` Ek ve Güncel Bloğu (`v0.7.4`)

Mevcut `tokens.css` içindeki tüm `v0.3`–`v0.7` tokenları korunur (`v0.7.4`'te sol alt `+` + şırınga HUD'u tamamen `transparent` arkaplansız çalışır; `--hud-heal-dark` yalnızca tablet dokunmatik `.touch-btn-heal` içindir):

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

  /* === Kafa Vuruşu (Headshot) Görsel Vurgu Tokenları (korunur) === */
  --hud-headshot-gold: #FBBF24;
  --hud-headshot-text: #FDE68A;
  --hud-headshot-bg: #261E11;
  --hud-headshot-glow: rgba(251, 191, 36, 0.72);

  /* === v0.7 Belirginleştirilmiş 4 Köşe Hasar Vinyeti Tokenları === */
  --hud-damage-corner: rgba(232, 42, 36, 0.94);
  --hud-damage-corner-mid: rgba(196, 26, 22, 0.56);
  --hud-damage-edge-glow: rgba(218, 36, 30, 0.44);

  /* === Can Yenileme İğnesi (E, +30 HP) Zümrüt HUD & Tablet Tokenları (korunur) === */
  --hud-heal-emerald: #4ADE80;
  --hud-heal-bright: #86EFAC;
  --hud-heal-dark: #162E20;
  --hud-heal-glow: rgba(74, 222, 128, 0.42);
  --hud-heal-corner: rgba(74, 222, 128, 0.54);
  --hud-heal-corner-mid: rgba(34, 197, 94, 0.24);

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

### 2.5 Ana Sayfa Canlı Çevrimiçi Oyuncu Sayacı (`.badge-online`, `v0.7` #1)

Breakball ana sayfa üst çubuğuyla birebir görsel dilde, `.top-header-right` içinde `Bağlı · X ms` rozetinin hemen sağına ve ses kapatma butonunun soluna yalnızca **`connectionStatus === 'connected' && onlineCount !== null`** iken eklenir:

```css
.badge-online {
  background: var(--bg-interactive);
  color: var(--text-primary);
  border: 1px solid var(--border-default);
}

.badge-online-icon {
  color: var(--accent-text);
  flex-shrink: 0;
}
```

| Öğe / Ekran | Ölçü & Tasarım Kuralı |
| :--- | :--- |
| **`UsersIcon` (`Icons.tsx`)** | `12×12` (`viewBox="0 0 24 24"`, `strokeWidth={1.8}`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `fill="none"`): ön kişi baş/omuz silueti + sağ arka ikinci kişi baş/omuz silueti (`className="badge-online-icon"`, `aria-hidden="true"`). |
| **Metin & Erişilebilirlik** | Sınıf: `badge badge-online tabular-nums`; içerik: `<UsersIcon size={12} className="badge-online-icon" />` + `{onlineCount} çevrimiçi`; `title="Şu an {onlineCount} çevrimiçi oyuncu"` ve `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`. Kontrast: `#FAF7F5` on `#524A4A` = **`8.32:1` (AAA)**. |
| **Masaüstü (`1280×800`) & Tablet (`1024×768`)** | `.top-header` tek satır (`height: 60px`, `padding: 0 24px`), `.top-header-right` `gap: 12px`; üç öğe (`Bağlı · X ms` · `{N} çevrimiçi` · `Ses`) tek satırda sağa hizalanır. |
| **Telefon (`390×844`, `<= 600px`)** | `.top-header`: `height: auto; min-height: 52px; padding: 7px 10px; gap: 6px; flex-wrap: wrap;`. `.brand-wordmark`: `16px`; `.brand-version`: `9.5px`. `.top-header-right`: `gap: 4px; flex-wrap: wrap; justify-content: flex-end;`. `.top-header-right .badge`: `height: 24px; padding: 0 6px; font-size: 10.5px; gap: 4px; white-space: nowrap;`. `.top-header-right .icon-btn`: `width: 30px; height: 30px;`. `390px` genişlikte tek satırda (`~348px <= 370px`) rahatça oturur; `1000+ çevrimiçi` veya daha dar genişlikte `flex-wrap` emniyetiyle **`0 px` yatay taşma** garanti edilir. |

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

## 4. Global Silah & Ekipman Kartları ve HUD Bileşenleri (`v0.7.4`)

### 4.1 Global Silah & Ekipman (`CombatSourceId` + `HealInjectorConfig`) Tablosu (`v0.7.4` Oyun Değerleri)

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
- **`WeaponCardGrid` (`v0.7.4`) İstatistik Gösterim Kuralı**:
  - **Normal Kartlar (Bekleme Lobisi, `DeployOverlay`, `DeathOverlay`, Poligon ESC)** — taşmasız 2 kompakt satır (`tabular-nums`); kartlarda ateş hızı `/sn` HİÇ gösterilmez:
    - `Beretta DT11`: `Hasar: 8×10 (Saçma)` / **`Şarjör: 6 / 30`**
    - `Sarsılmaz MPT-76`: **`Kafa 19 · Üst 14 · Alt 11`** / **`Şarjör: 25 / 125`**
    - `Kwc M11 Uzi`: alt başlık **`Yakın-Orta · Çok Seri`** (oynanıştaki `+%10` hareket hızı korunur, kartta yazılmaz) · **`Kafa 16 · Üst 12 · Alt 10`** / **`Şarjör: 32 / 160`**
  - **Kompakt Kartlar (`EscSettingsModal` Poligon seçici)**:
    - **`8×10 · 6/30`** · **`19/14/11 · 25/125`** · **`16/12/10 · 32/160`**
  - **Sabit Yan Silah (`Tisaş M1911`)**: `WeaponCardGrid` yalnızca 3 ana silahı (`WEAPON_LIST`) sunar; **Tisaş M1911 (`Kafa 16 · Üst 12 · Alt 10 · 7/21`)** tüm oyuncuların Slot #2 sabit yan silahıdır (her doğuşta **`7/21`** yenilenir; `4.5/sn` mekanik hız korunur, kartta yazılmaz).
  - **Başlangıç Silahın Bilgi Metni (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`.
  - **Alt Bilgi Mikro Metinleri (`v0.7.4`)**:
    - `HowToPlayCard`: Eğilme **`C aç/kapa · Ctrl basılı tut`**; Ateş/At **`Her doğuşta 1 el bombası`**; Can İğnesi **`Can İğnesi · +30 HP · Her doğuşta 1 kez · [E]`**.
    - `DeployOverlay`: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.`
    - `DeathOverlay`: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`

### 4.2 Kutusuz Pixel-Art HUD Öğeleri (`v0.7.4`)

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
  - Aynı `PixelSyringeGlyph` bileşeni hem sol alt HUD'da (`56×56` masaüstü, `48×48` tablet, `40×40` telefon) hem de tablet sağ alt `.touch-btn-heal` butonunda (`20×20`) kullanılır.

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

## 7. Ses Tasarımı Ekleri (`AudioEngine.ts`, `v0.7.4` Güncel)

Mevcut tüm ses katmanları (MPT-76/UZI/M1911 atış ve reload, Beretta 6 fişek reload, Can İğnesi başlangıç/tamamlanma, kuru duvar isabeti, bıçak, el bombası, `playDeathFall`, kafa vuruşu kask tınısı ve sol/sağ alternatifli AVM ayak sesleri) `v0.7.4`'te birebir korunur:

| Ses Olayı | Çok Katmanlı Reçete & Zamanlama | İşitsel Hedef |
| :--- | :--- | :--- |
| **Can İğnesi Başlangıç (`playHealInjectStart()`, `v0.7` #6)** *(YENİ)* | 1) `t = 0`: kısa mekanik koruyucu kapak/kilit tıkı (`1650 → 920 Hz` üçgen/kare `18 ms`, gain `0.28`)<br>2) `t = 0.06 sn`: pnömatik enjeksiyon fısıltısı (`bandpass` beyaz gürültü taraması `1800 → 3600 → 1400 Hz`, Q `2.4`, `190 ms`, gain `0.24`) | Kısa, temiz ve taktiksel otomatik enjektör hissi |
| **Can İğnesi Tamamlanma (`playHealComplete()`, `v0.7` #6)** *(YENİ)* | 1) `t = 0`: sıcak birinci nota `C5 (523.25 Hz)` sinüs + yumuşak üçgen (`90 ms`, gain `0.26`)<br>2) `t = 0.075 sn`: ferah ikinci nota `G5 (783.99 Hz)` sinüs (`170 ms`, gain `0.30`, üstel sönüm) + hafif ışıltı üst harmoniği `1568 Hz` (`80 ms`, gain `0.08`) | `+30 HP` yenilenmesini kafa vuruşu veya kill sesiyle karıştırmadan anında onaylayan pozitif tıbbi tını |
| **Beretta DT11 `1–6` Fişek Reload (`playReload('shotgun', ...)` `v0.7` #3)** | `reloadShellCount` sınırı `4` yerine `WEAPONS.shotgun.magazineSize` (**`6`**) olarak kullanılır; namlu kırma tıkı → eksik fişek sayısı kadar (`1..6`) ritmik kırmızı 12 cal fişek yerleştirme sesi → namlu kapanış kilidi | 6'lı şarjör animasyonunun her bir fişeğiyle birebir faz senkronu |
| **Kafa Vuruşu Kask/Kafa Tınısı (`playHit(isKill, source, isHeadshot)`, korunur)** | `isHeadshot === true` iken standart isabet üzerine eklenir: keskin üst kask kliki (`3100 → 2200 Hz` `24 ms`), metalik kask yankısı (`1850 Hz` `72 ms` + `2780 Hz` `48 ms`), kask çatlağı gürültüsü (`3200 → 2100 Hz` `22 ms`); `isKill === true` ise `C6 → G6` bitiriş onayı korunur | Silah patlamasını ve gövde isabetini net biçimde yaran, tatmin edici parlak kask/kafa vuruşu onayı |
| **Sol/Sağ Alternatifli AVM Ayak Sesi & Yere İniş (`playFootstep`, korunur)** | `stepAlternator` (`±6%` perde), sıcak tok alt katman + AVM zemin sürtünme tıkı; `Shift` yavaş yürüyüşte **`~%45`** kısık ve hıza (`0.70×`) orantılı seyrek; havadan yere inişte `cameraLandingDip` ile eşzamanlı iniş darbesi | Normal yürüyüşte tok, `Shift` yavaş yürüyüşte gizlilik hissi veren AVM zemin adımları |
| **Tisaş M1911 `.45` Atış & `1.35 sn` Reload & `playDeathFall()` (korunur)** | `.45` atış (`260→88 Hz` + `3200→1400 Hz` + sürgü tıkı); `1.35 sn` faz-kilitli reload (`cancelReload()` destekli); `t ≈ 0.42 sn` `playDeathFall()` tok düşme darbesi | Keskin yarı otomatik tabanca tınısı ve 1P ölüm düşüş ağırlığı |
