# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v1.2.0` · Yeni Ana Sayfa Menü Tasarımı)

Bu belge, `v1.2.0` kullanıcı onaylı kapsamının (**`design/ref-home-menu.jpg` referansıyla birebir Türkçe Yeni Ana Sayfa Menü Tasarımı**: 2 katmanlı üst navigasyon, 3 bölgeli taktik `OYNA` düzeni, neon kırmızı `HIZLI MAÇ`, çelik-mavi `BOTLARLA OYNA`, kırmızı çerçeveli `ÖZEL LOBİLER / ODA KODU`, `AÇIK ODALAR`, sağ üst canlı holografik Silah Vitrini Kartı, canlı `SİLAHLAR` & `ODALAR` sekmeleri, `OPERATÖRLER`/`MAĞAZA` `Yakında` panelleri ve Seçenek A statik hero arka planı `/assets/home-hero-bg.jpg` veya optimize `.webp`/`.png`) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını ve QA kabul ölçütlerini tanımlar. Tüm mevcut `v1.1.0` (`Q` Can İğnesi / `E` boş, AVM `1v1` & `2v2`, `10/25 Öldürme` & `5/10 Dakika`, `Yıkıcı Mod`, `EscSettingsModal`), `v1.0.0` (Bot Sistemi) ve `v0.9.0`–`v0.9.1` özellikleri (Bekleme Lobisi `/avm-hero-bg.webp` arka planı, Faz 2 oyun içi karbon katmanlar, `MinimapRadar`, `48×18`/`36×14 px` Kill Feed, `+%25` normal yürüme ayak sesi ve çekirdek HUD) eksiksiz korunur. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

> **Yol Haritası Notu (`v1.3.0` Büyük Harita)**: `4v4, 6v6, 8v8` takım formatları ile `50 / 75 / 100 Öldürme` ve `15 / 20 Dakika` bitiş koşulları gelecek `v1.3.0` büyük harita sürümüne ayrılmıştır; **`v1.2.0` arayüzünde ve aktif AVM doğrulamalarında yer almaz**.

---

## 1. Paket ve Sorumluluk Matrisi (`v1.2.0`)

> **Backend & Protokol Notu**: `v1.2.0` sürümünde **yeni backend API, yeni Socket olayı veya veri modeli değişikliği gerekmez**. Yalnızca sürüm numaraları (`APP_VERSION = 'v1.2.0'` ve kök/paket `package.json` sürümleri `1.2.0`) güncellenir; tüm ana sayfa yeniden tasarımı `frontend/` içinde uygulanır.

| Paket | Sorumlu | `v1.2.0` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (sürüm güncellemesi & test) · **Frontend** (tüketir) | 1) `APP_VERSION = 'v1.2.0'` (`shared/src/constants.ts`) ve `shared/package.json` sürümü `1.2.0`.<br>2) Yeni tip/protokol eklenmez; `v1.1.0` sözleşmeleri (`MatchFormat = '1v1' \| '2v2'`, `MatchEndCondition = 'kills_10' \| 'kills_25' \| 'time_300' \| 'time_600'`, `GameMode = 'standard' \| 'shotgun_only'`, silah istatistikleri ve bot sabitleri) aynen korunur. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | 1) Kök `package.json` ve `backend/package.json` sürümleri `1.2.0` uyumu; `APP_VERSION === 'v1.2.0'` doğrulaması.<br>2) **Yeni API/Socket değişikliği yok**; mevcut `room:create`, `room:create_bot_match`, `room:quick_match`, `lobby:*`, `Yıkıcı Mod` zorunlulukları ve bot AI sıfır değişiklikle korunur.<br>3) Mevcut tüm backend ve shared birim/entegrasyon testlerinin yeşil kaldığı doğrulanır. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) `frontend/package.json` sürümü `1.2.0`.<br>2) **Arka Plan Stratejisi (Seçenek A — `CarbonSceneBg.tsx`)**:<br>   - Paralel hazırlanan temizlenmiş statik hero görseli **`frontend/public/assets/home-hero-bg.jpg`** (veya optimize `.webp`/`.png`) yalnızca Ana Sayfa (`variant="home"`) arka planında kullanılır; canlı WebGL/dönen 3D arka plan yoktur.<br>   - Bekleme Lobisi (`variant="lobby"`) ve Oda Geçiş Ekranı (`variant="room"`) mevcut 3 karakterli `/avm-hero-bg.webp` arka planını korur.<br>   - Asimetrik karbon scrim + responsive `object-position` (`52% 48%` masaüstü, `62% 42%` tablet, `68% 30%` telefon) ile sağdaki piksel asker engelsiz görünür.<br>3) **2 Katmanlı Üst Navigasyon (`HomePage.tsx`, `BrandMark.tsx`, `tokens.css`, `global.css`)**:<br>   - **Üst satır (`.home-topbar`)**: Solda `breakshooter+` (kırmızı `break`, beyaz `shooter`, kırmızı pixel nişangâh/artı) + kırmızı çerçeveli `v1.2.0` rozeti; sağda yeşil noktalı `BAĞLI · {ping}ms`, `{n} ÇEVRİMİÇİ`, `? NASIL OYNANIR` (`HowToPlayModal`) ve hızlı ses aç/kapa (`useSettings().toggleMute()`, `settings.ts` ile tam senkron).<br>   - **Alt sekme çubuğu (`.home-subnav`)**: `OYNA` (varsayılan aktif, kırmızı alt çizgi + parlama), `SİLAHLAR`, `OPERATÖRLER` (`Yakında` rozeti), `ANTRENMAN` (`/poligon`), `ODALAR`, `MAĞAZA` (`Yakında` rozeti), `AYARLAR` (mevcut ortak `EscSettingsModal mode="home"` açar).<br>4) **`OYNA` Sekmesi — 3 Bölgeli Taktik Düzen (`HomePage.tsx`, `PixelOperatorAvatar.tsx`, `HomeHeroWeaponCard.tsx`)**:<br>   - **Sol Sütun (3 kart)**: (1) `OYUNCU KİMLİĞİ` (`44×44` piksel asker avatarı + kullanıcı adı girişi + `2–16 KARAKTER · KAYDEDİLDİ` + sağda 3 kademeli çelik rütbe şeridi), (2) neon kırmızı çerçeveli `HIZLI MAÇ` (**yalnızca `1v1` ve `2v2`** — `3v3`/`4v4` kesinlikle yok + parıltılı kırmızı `HIZLI MAÇ` / `HEMEN OYNA` CTA), (3) `BOTLARLA OYNA` (`1v1`/`2v2` + `Standart`/`Yıkıcı Mod` + `KOLAY · ORTA · ZOR` + koyu çelik-mavi `BOT MAÇI BAŞLAT`).<br>   - **Orta Sütun (2 kart)**: (1) kırmızı taktik çerçeveli `ÖZEL LOBİLER / ODA KODU` (`ODA KODU GİR:` + `KATIL`, `+ LOBİ OLUŞTUR`, çelik-mavi `POLİGON ANTRENMAN`), (2) `AÇIK ODALAR` (`TÜMÜ`/`BEKLEYEN`/`ŞİFRESİZ` filtreleri, kaydırılabilir oda listesi, `Yıkıcı Mod` rozeti, `{human}+{bot} BOT / {max}`, tek tık `KATIL`/`İZLE`, boş durumda `AÇIK ODA BULUNAMADI / BAŞLAMAK İÇİN LOBİ OLUŞTUR` + `+ LOBİ OLUŞTUR`).<br>   - **Sağ Bölge**: Büyük piksel asker tamamen açık görünür; sağ üstte kırmızı çerçeveli yarı saydam holografik **Silah Vitrini Kartı** (seçili `preferredWeapon` için `WeaponPixelSprite`, silah adı — **`text-transform: none`** ile `Kwc M11 Uzi` korunur — ve 3 normalize stat çubuğu `Hasar`/`Atış Hızı`/`Menzil`; tıklayınca `SİLAHLAR` sekmesine geçer).<br>5) **Canlı `SİLAHLAR`, Canlı `ODALAR` & `Yakında` Panelleri (`App.tsx`, `HomePage.tsx`)**:<br>   - `App.tsx`, `onWeaponChange` callback'ini `HomePage`'e geçirir; `SİLAHLAR` sekmesi mevcut `WeaponCardGrid` ile varsayılan birincil silahı `localStorage` (`breakshooter_weapon`) üzerine kaydeder, sağ üst holografik vitrin ve deploy varsayılanıyla anında senkronlar; altta 4 sabit yan ekipman özeti (`Tisaş M1911`, `Taktik Bıçak`, `El Bombası`, `Can İğnesi [Q]`) yer alır.<br>   - `ODALAR` sekmesi sol+orta alanda (asker görünür) genişletilmiş oda tarayıcısını sunar.<br>   - `OPERATÖRLER` ve `MAĞAZA` tıklanınca kırmadan şık "Yakında" önizleme kartı + `OYNA Sekmesine Dön` butonu açar.<br>6) **Responsive & Sıfır Regresyon**: `1440×900`, `1280×800`, `1024×768` ve `390×844` kırılımlarında `0 px` yatay taşma; Lobi, Poligon, canlı maç HUD'u ve tüm `v1.1.0` mekanikleri sıfır regresyonla korunur. |

---

## 2. `v1.2.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Sürüm Yükseltme (`v1.2.0`)** | `APP_VERSION = 'v1.2.0'` ve kök + `shared` + `backend` `package.json` `1.2.0`. | `frontend/package.json` `1.2.0`; üst bar ve `EscSettingsModal` üzerinde `v1.2.0` rozeti. |
| **2** | **Hero Arka Plan (Seçenek A)** | Değişiklik gerektirmez. | `frontend/public/assets/home-hero-bg.jpg` (veya optimize `.webp`/`.png`); `CarbonSceneBg` `variant="home"` vs `lobby`/`room` (`/avm-hero-bg.webp`) ayrımı; asimetrik scrim ve responsive `object-position`. |
| **3** | **2 Katmanlı Üst Navigasyon** | Değişiklik gerektirmez. | `.home-topbar` (`breakshooter+`, `v1.2.0`, `BAĞLI · {ping}ms`, `{n} ÇEVRİMİÇİ`, `? NASIL OYNANIR`, ses toggle `settings.ts` senkron) + `.home-subnav` (`OYNA`, `SİLAHLAR`, `OPERATÖRLER [Yakında]`, `ANTRENMAN`, `ODALAR`, `MAĞAZA [Yakında]`, `AYARLAR`). |
| **4** | **`OYNA` 3 Bölgeli Taktik Düzen** | Değişiklik gerektirmez (`1v1`/`2v2`, `Standart`/`Yıkıcı Mod`, `create_bot_match`, `quick_match` aynen kullanılır). | Sol 3 kart (`OYUNCU KİMLİĞİ`, neon kırmızı `HIZLI MAÇ` `1v1`/`2v2`, çelik-mavi `BOTLARLA OYNA`), orta 2 kart (kırmızı çerçeveli `ÖZEL LOBİLER / ODA KODU` + `AÇIK ODALAR`), sağda açık asker + canlı holografik Silah Vitrini Kartı. |
| **5** | **Canlı `SİLAHLAR` / `ODALAR` & `Yakında` Panelleri** | Değişiklik gerektirmez (`breakshooter_weapon` istemci `localStorage` üzerinden mevcut). | `App.tsx` → `HomePage` `onWeaponChange` bağlantısı; `SİLAHLAR` sekmesi (`WeaponCardGrid` + 4 yan ekipman + holografik vitrin canlı senkronu), genişletilmiş `ODALAR` sekmesi, `OPERATÖRLER`/`MAĞAZA` `Yakında` önizleme kartları. |

---

## 3. Standart Türkçe Mikro Metinler & Vitrin Verileri (`v1.2.0`)

### 3.1 Türkçe Arayüz Etiketleri (`frontend/`)

| Yüzey | Kesin Metin / Kalıp (`v1.2.0`) |
| :--- | :--- |
| Üst Satır durum / butonlar | `BAĞLI · {ping}ms` (`BAĞLANIYOR...` / `ÇEVRİMDIŞI`) · `{n} ÇEVRİMİÇİ` · `NASIL OYNANIR` · Ses ikonu (`aria-pressed={settings.muted}`) |
| Alt Sekme Çubuğu | `OYNA` · `SİLAHLAR` · `OPERATÖRLER` (`Yakında`) · `ANTRENMAN` · `ODALAR` · `MAĞAZA` (`Yakında`) · `AYARLAR` |
| Sol Sütun Kart 1 (`OYUNCU KİMLİĞİ`) | Başlık: `OYUNCU KİMLİĞİ` · Alt durum: `2–16 KARAKTER · KAYDEDİLDİ` |
| Sol Sütun Kart 2 (`HIZLI MAÇ`) | Formatlar: **`1v1`**, **`2v2`** (`3v3`/`4v4` YOK) · Ana CTA: **`HIZLI MAÇ`** / **`HEMEN OYNA`** |
| Sol Sütun Kart 3 (`BOTLARLA OYNA`) | Başlık: `BOTLARLA OYNA` · Format: `1v1` / `2v2` · Mod: `STANDART` / `YIKICI MOD` (`Sadece Pompalı`) · Zorluk: `KOLAY` · `ORTA` · `ZOR` · CTA: **`BOT MAÇI BAŞLAT`** |
| Orta Sütun Kart 1 (`ÖZEL LOBİLER / ODA KODU`) | Başlık: `ÖZEL LOBİLER / ODA KODU` · Etiket: `ODA KODU GİR:` · Input placeholder: `A7K9P2` · Butonlar: **`KATIL`**, **`+ LOBİ OLUŞTUR`**, **`POLİGON ANTRENMAN`** |
| Orta Sütun Kart 2 (`AÇIK ODALAR`) | Başlık: `AÇIK ODALAR` · Filtreler: **`TÜMÜ`**, **`BEKLEYEN`**, **`ŞİFRESİZ`** · Aksiyonlar: `KATIL` / `İZLE` · Boş durum: **`AÇIK ODA BULUNAMADI`** / **`BAŞLAMAK İÇİN LOBİ OLUŞTUR`** + **`+ LOBİ OLUŞTUR`** |
| Sağ Üst Holografik Silah Vitrini | Silah adı: **`Beretta DT11`** / **`Sarsılmaz MPT-76`** / **`Kwc M11 Uzi`** (`text-transform: none` zorunlu) · Stat etiketleri: `Hasar` / `Atış Hızı` / `Menzil` · Alt ipucu: `Silahları Değiştir →` |
| `SİLAHLAR` Sekmesi Yan Ekipmanları | `Tisaş M1911` (`[2]`) · `Taktik Bıçak` (`[3]`) · `El Bombası` (`[4]`) · `Can İğnesi` (`[Q]`) |
| `OPERATÖRLER` / `MAĞAZA` `Yakında` Kartı | Rozet: `YAKINDA` · Başlık: `OPERATÖR SEÇİMİ VE GÖRÜNÜMLER` / `KOZMETİK MAĞAZA` · Dönüş CTA: `OYNA Sekmesine Dön` |

### 3.2 Holografik Silah Vitrini Normalize Stat Çubukları (Görsel Bar — `/sn` Metni Yok)

| `WeaponId` | Görünen Ad (`text-transform: none`) | Hasar | Atış Hızı | Menzil |
| :--- | :--- | :---: | :---: | :---: |
| `shotgun` | **Beretta DT11** | `92%` | `35%` | `42%` |
| `rifle` | **Sarsılmaz MPT-76** | `76%` | `74%` | `92%` |
| `smg` | **Kwc M11 Uzi** | `64%` | `94%` | `58%` |

---

## 4. `v1.2.0` Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v1.2.0'`, kök ve tüm çalışma alanı paket sürümleri (`shared`, `backend`, `frontend`) `1.2.0` ile uyumludur; üst bar, Bekleme Lobisi ve karbon `EscSettingsModal` üzerinde `v1.2.0` görünür.
- Backend API ve Socket sözleşmesinde kırıcı değişiklik veya gereksiz yeni olay yoktur.

### B. 2 Katmanlı Üst Navigasyon & Türkçe Dil Bütünlüğü
- Referans görseldeki İngilizce örnek metinlerin (`PLAY`, `WEAPONS`, `QUICK MATCH`, `OPEN ROOMS` vb.) **hiçbiri** canlı arayüzde görünmez; tüm metinler Türkçe'dir ve `Kwc M11 Uzi` yazımı (`text-transform: none` ile) hiçbir yüzeyde `KWC` olarak bozulmaz.
- Üst satırda `breakshooter+`, `v1.2.0`, yeşil noktalı `BAĞLI · {ping}ms`, `{n} ÇEVRİMİÇİ`, `? NASIL OYNANIR` (`HowToPlayModal` açar) ve ses aç/kapa ikonu (`settings.ts` ile tam senkron; `EscSettingsModal` açıldığında aynı sessiz durumunu gösterir) çalışır.
- Alt sekme çubuğunda `OYNA`, `SİLAHLAR`, `OPERATÖRLER` (`Yakında`), `ANTRENMAN` (`/poligon`'a gider), `ODALAR`, `MAĞAZA` (`Yakında`), `AYARLAR` (`EscSettingsModal mode="home"` açar) doğru çalışır; `OPERATÖRLER` ve `MAĞAZA` tıklandığında kırmadan şık "Yakında" kartı açılır.

### C. `OYNA` 3 Bölgeli Taktik Yerleşim, AVM Format Kuralı & Hero Arka Plan
- Arka planda temizlenmiş statik hero görseli (`/assets/home-hero-bg.jpg` veya optimize `.webp`/`.png`, canlı WebGL yok) yüklenir; sağdaki büyük piksel asker engelsiz görünür.
- `HIZLI MAÇ` ve `BOTLARLA OYNA` kartlarında **yalnızca `1v1` ve `2v2`** seçenekleri bulunur (**`3v3` ve `4v4` kesinlikle yoktur**); varsayılan format `2v2`'dir.
- `BOTLARLA OYNA` içinde `Standart` / `Yıkıcı Mod` ve `KOLAY · ORTA · ZOR` çalışır; `ÖZEL LOBİLER / ODA KODU` içinden kodla katılma, `+ LOBİ OLUŞTUR` ve `POLİGON ANTRENMAN` çalışır; `AÇIK ODALAR` filtreleri (`TÜMÜ`, `BEKLEYEN`, `ŞİFRESİZ`), `Yıkıcı Mod` rozeti, `{human}+{bot} BOT / {max}` ve boş durum `+ LOBİ OLUŞTUR` (Poligon butonu olmadan) çalışır.

### D. Canlı Holografik Silah Vitrini & `SİLAHLAR` / `ODALAR` Sekmeleri
- Sağ üst holografik Silah Vitrini Kartı seçili varsayılan silahı (`WeaponPixelSprite` + ad + `Hasar`/`Atış Hızı`/`Menzil` barları) gösterir; tıklandığında `SİLAHLAR` sekmesine geçer.
- `SİLAHLAR` sekmesinde seçilen birincil silah `localStorage` (`breakshooter_weapon`) üzerine kaydedilir, sayfa yenilense bile korunur, sağ üst holografik vitrini anında günceller ve yeni maç/Poligon açıldığında varsayılan silah olarak gelir; 4 sabit yan ekipman (`Tisaş M1911`, `Taktik Bıçak`, `El Bombası`, `Can İğnesi [Q]`) görünür.
- `ODALAR` sekmesi genişletilmiş oda tarayıcısını arka plandaki asker görünür kalacak şekilde temiz açar.

### E. 4 Kırılım Responsive Doğrulama & `v1.1.0` Sıfır Regresyon
- **`1440×900`** ve **`1280×800`**: 3 bölge tam sığar; yatay taşma **`0 px`**; orta sütun, hero asker ve sağ üst holografik kart arasında **`0 px` çakışma**.
- **`1024×768`** ve **`390×844`**: Alt sekme çubuğu yatay kaydırılabilir, kartlar temiz kırılır/dikey yığılır; sayfa geneli yatay taşma **`0 px`**.
- **Sıfır Regresyon**: Bekleme Lobisi (`/avm-hero-bg.webp` + host bot & mod kontrolleri), Poligon, canlı maç HUD'u (`Q` Can İğnesi, `E` boş, `Yıkıcı Mod` Slot 2 & 4 gizleme, `MinimapRadar`, `48×18`/`36×14` Kill Feed, `BOT` rozetleri + `Ping: BOT`) ve tek kaynaklı oyun içi `Esc` kapanışı bozulmadan çalışır.
