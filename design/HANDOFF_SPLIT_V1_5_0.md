# breakshooter — Geliştirici Teslimat, UI/Lobi Akışı ve QA Kabul Şartnamesi (`v1.5.0` · ÇÖL KARAKOLU & STİLİZE GÖRSEL MOTOR)

Bu belge, `v1.5.0` sürümüyle oyuna eklenen **`ÇÖL KARAKOLU`** (`mapId: 'desert'`) haritasının, **Yeni Stilize Görsel Motor Standardının (`visualStyle: 'stylized' | 'classic'`)**, **4 Operatörün yeni görsele uyarlanmasının**, lobi/ayarlar UI güncellemelerinin ve **Backend (`shared/` + `backend/`)** ↔ **Frontend (`frontend/`)** dosya sahipliği ile **QA kabul kriterlerinin** uygulanabilir teknik el teslimi rehberidir.

> **Referans Tasarım Belgeleri**:
> - Harita, AABB, Spawn, Waypoint, Dekor & Atmosfer: `design/DESERT_MAP_SPEC.md`
> - Stilize Görsel Motor, Vertex AO, Anında Klasik Dönüş & 4 Operatör: `design/VISUAL_STYLE_V1_5_0.md`
> **Hedef Sürüm**: `APP_VERSION = 'v1.5.0' as const`, tüm 4 `package.json` (`kök`, `shared`, `backend`, `frontend`) → `'1.5.0'`.
> **Sıfır Regresyon Kuralı**: `AVM FOOD COURT` (`avm_food_court`), `TERK EDİLMİŞ LİMAN` (`abandoned_port` + helikopter iniş introsu), Poligon modu, tüm silah/ekipman dengesi ve `visualStyle: 'classic'` seçildiğinde `v1.4.0` görsel görünümü `%100` korunur.

---

## 1. UI & Lobi Akışı Güncellemeleri (`DESIGN_SYSTEM.md` Koyu Karbon Dili)

### 1.1. 3 Aktif Haritalı Katalog (`frontend/src/data/maps.ts`)

`MAP_CATALOG` artık **3 tam oynanabilir aktif harita** içerir. Mevcut 3 sütunlu `.home-maps-grid` ve `.create-lobby-map-grid` tek satırda tam dolduğundan, kilitli `upcoming_map_1` (`Çok yakında`) yer tutucu kartı `MAP_CHOICES`'tan kaldırılır:

| Harita (`id`) | Başlık (`name`) | Rozet (`shortBadge`) | Kapak Görseli | Desteklenen Formatlar | Varsayılan Format & Bitiş | Kart Özet Metinleri |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **`avm_food_court`** | **`AVM FOOD COURT`** | `AVM` | `/avm-hero-bg.webp` | `1v1`, `2v2` | `2v2` · `25 Öldürme` | *(v1.4.0 ile birebir korunur)* |
| **`abandoned_port`** | **`TERK EDİLMİŞ LİMAN`** | `LİMAN` | `/port-hero-bg.webp` | `4v4`, `6v6`, `8v8` | `6v6` · `50 Öldürme` | *(v1.4.0 ile birebir korunur)* |
| **`desert`** | **`ÇÖL KARAKOLU`** | **`ÇÖL`** | **`/desert-hero-bg.webp`** | **`4v4`, `6v6`, `8v8`** | **`4v4` · `50 Öldürme`** | • `playerSummary`: `4v4, 6v6 ve 8v8 için uygun (8–16 oyuncu)`<br>• `shortTagline`: `84×104 m kale · A 2. kat teras · Mid sütunlar · B kervansaray`<br>• `badgeTitle`: `ÇÖL KARAKOLU · 84×104 m`<br>• `specs`:<br>  1. `YAPI`: `84×104 m çöl karakolu · A pazar & 2. kat kemerli teras, Mid sütun meydanı, B kapalı kervansaray`<br>  2. `ROTASYON`: `3 üs çıkışı · A↔B ~9.5 sn merkez kemer & kapalı kaçış geçidi`<br>  3. `TEMPO`: `Açık uzun menzil (A) + keskin yakın çatışma (B)` |

### 1.2. `HomePage` (`HARİTALAR`, `OYUN MODLARI`, `ODALAR`)

1. **`HARİTALAR` Sekmesi (`.home-maps-grid`, 3 sütun)**:
   - Kart 1 (`AVM FOOD COURT`): `Hemen Oyna` + `Poligonda Dene`.
   - Kart 2 (`TERK EDİLMİŞ LİMAN`): `Lobi Oluştur` + `Bot Maçı Kur`.
   - Kart 3 (**`ÇÖL KARAKOLU`**): `/desert-hero-bg.webp` kapağı, yeşil `AKTİF HARİTA` rozeti, `4v4`, `6v6`, `8v8` rozetleri, 3 teknik özellik satırı (`YAPI`, `ROTASYON`, `TEMPO`) ve 2 aksiyon butonu:
     - Birincil (`btn-primary`): **`Lobi Oluştur`** (`CreateLobbyModal` → `initialMapId="desert"`).
     - İkincil (`btn-secondary home-map-poligon-btn`): **`Bot Maçı Kur`** (`CreateBotMatchModal` → `initialMapId="desert"`).
2. **`OYUN MODLARI` Sekmesi (`frontend/src/data/gameModes.ts`)**:
   - `formatNote` güncellenir: **`"AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman ve Çöl Karakolu: 4v4, 6v6 ve 8v8"`**.
3. **`ODALAR` Açık Oda Listesi (`.open-room-map-badge`)**:
   - `room.mapId === 'desert'` → **`ÇÖL`** (`title="ÇÖL KARAKOLU · 84×104 m"`), sıcak çöl-amber rozeti:
     - `background: rgba(234, 179, 8, 0.14)`, `border: 1px solid rgba(245, 194, 73, 0.45)`, `color: #FDE68A` *(koyu karbon `#141820` üstünde WCAG AAA `12.1:1` kontrast!)*.
   - `abandoned_port` (`LİMAN` mavi-çelik) ve `avm_food_court` (`AVM` nötr karbon) aynen korunur.

### 1.3. `CreateLobbyModal`, `CreateBotMatchModal` ve `WaitingLobbyView`

- **Harita Seçim Kartları**: Her iki modal ve `WaitingLobbyView` 4. sütununda **3 aktif harita** (`AVM FOOD COURT`, `TERK EDİLMİŞ LİMAN`, `ÇÖL KARAKOLU`) tıklanabilir radyo kartları olarak gösterilir.
- **Akıllı Harita-Format Otomatik Uyumu (`frontend/src/data/maps.ts`)**:
  - `getMapFormatHint(mapId)`:
    - `avm_food_court`: `"4v4, 6v6 ve 8v8 Terk Edilmiş Liman ve Çöl Karakolu haritalarında geçerlidir."`
    - `abandoned_port` / `desert`: `"1v1 ve 2v2 AVM Food Court haritasında geçerlidir."`
  - `getMapLobbyFormatHint(mapId)`:
    - `avm_food_court`: `"4v4, 6v6, 8v8 yalnızca Liman ve Çöl Karakolu için"`
    - `abandoned_port` / `desert`: `"1v1, 2v2 yalnızca AVM Food Court için"`
  - `getUnsupportedFormatTitle(mapId)`:
    - `avm_food_court`: `"Terk Edilmiş Liman ve Çöl Karakolu haritalarında geçerli"`
    - `abandoned_port` / `desert`: `"AVM Food Court haritasında geçerli"`
  - Harita değiştiğinde seçili format yeni haritada geçersizse yeni haritanın `defaultFormat`'ına (`desert → '4v4'`, `abandoned_port → '6v6'`, `avm_food_court → '2v2'`) otomatik geçer; oda adı özelleştirilmediyse `{Nick} - ÇÖL KARAKOLU` olarak güncellenir.
- **Dinamik Lobi Arka Planı (`CarbonSceneBg.tsx`)**:
  - `variant === 'lobby' || variant === 'room'` iken:
    - `mapId === 'desert'` → **`/desert-hero-bg.webp`**
    - `mapId === 'abandoned_port'` → `/port-hero-bg.webp`
    - diğer → `/avm-hero-bg.webp`

### 1.4. Ayarlar Paneli (`EscSettingsModal.tsx`) — `Görsel Stil` Geçişi

Mevcut **`Grafik Ölçeği`** satırının hemen üstüne (ses ayarlarından sonra) **`Görsel Stil`** bölümü eklenir:

- **Alan Etiketi**: `Görsel Stil`
- **Bileşen**: Mevcut `<SegmentedControl ariaLabel="Görsel Stil" />`
- **Seçenekler**:
  1. `{ value: 'stylized', label: 'Gelişmiş' }` *(varsayılan)*
  2. `{ value: 'classic', label: 'Klasik' }`
- **Alt İpucu (`.field-hint`)**:
  - `Gelişmiş: Gerçekçi güneş gölgeleri, derinlik tonlaması ve detaylı dokular · Klasik: Eski v1.4.0 sade piksel görünümü`
- **Güncel `Grafik Ölçeği` İpucu**:
  - `Standart: 1.5× piksel oranı ve güneş gölgeleri · Performans: 1.0× oran, gölgeler otomatik kapalı`
- **Anlık Etki**: `home`, `poligon` ve `multiplayer` modlarının üçünde de aktiftir; değiştiği anda `GameEngine.updateSettings()` sahneyi yeniden yüklemeden canlı günceller ve `localStorage`'a kaydeder.

---

## 2. `/desert-hero-bg.webp` Harita Kapak Görseli Kompozisyon Rehberi

`frontend/public/desert-hero-bg.webp`, oyunun **gerçek Three.js `desert` sahnesinden** (`visualStyle: 'stylized'`, `ACESFilmicToneMapping`, `PCFSoftShadowMap`, Vertex AO, `DesertDecorSpec`, stilize 4 `CharacterRig` + `buildWeaponMesh`) yakalanarak üretilir:

| Parametre | Kesin Değer | Kompozisyon Gerekçesi |
| :--- | :--- | :--- |
| **Çıktı Dosyası & Boyut** | `frontend/public/desert-hero-bg.webp` · **`1920×1080` (`16:9`)** | WebP kalite `82–85`, hedef **`<= 240 KB`**. Kart kapakları (`object-position: center 46%`) ve Çöl Karakolu lobi arka planı (`CarbonSceneBg`) için. |
| **Kamera Konumu (`position`)** | **`(-18.50, 4.40, -21.50)`** | Tüm `198` AABB'den **`3.34 m`** açıkta, sıfır çarpışma. |
| **Bakış Hedefi (`lookAt`)** | **`(-29.50, 2.50, +2.50)`** | Sağ-önde güneşli A Pazar avlusu, sandıklar, kum torbaları ve çizgili tenteler; sol-merkezde `Y = 3.30 m` **2. kat kemerli teras**, balkon korkulukları, sarkıtılmış kilimler, terakota kornişler ve altın ikindi güneşinin düşürdüğü keskin-yumuşak çapraz gölgeler tek karede buluşur. |
| **Kamera Optiği** | **`PerspectiveCamera(58, 16 / 9, 0.1, 240)`** | Mimari dikey çizgileri bükmeden geniş sahne derinliği verir. |
| **Atmosfer & Işık** | `DESERT_MAP_SPEC.md §9.2` `desert_sun` (`stylized` + `standard` gölgeler) + `desert_char_2_red_rifle` namlu ağzında sıcak `PointLight(0xffb84d, 1.3, 6.5, 2.0)`. | `ref-desert-ingame.jpg` görsel kalitesini birebir oyunun kendi motorunda sergiler. |

### Doğrulanmış 4 Stilize Hero Operatör Yerleşimi (`0` AABB Çarpışması, `%100` Kamera LOS Açık)

| Karakter ID | Takım | Operatör | Silah (`primary`) | Duruş | Kesin Konum `(x, y, z)` | Yönelim (`yaw / pitch`) | Sahnedeki Rolü |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: | :--- |
| **`desert_char_1_red_sniper`** | `red` | `sahin` | `sniper` (`Barrett M82`) | Ayakta | **`(-36.90, 3.30, +0.30)`** | `yaw: +1.65` · `pitch: -0.10` | **A 2. kat kemerli teras** orta kemer açıklığında nişan tutan Şahin (dikeylik + siluet kontrastı). |
| **`desert_char_2_red_rifle`** | `red` | `kaplan` | `rifle` (`Sarsılmaz MPT-76`) | Ayakta | **`(-24.50, 0.00, -10.50)`** | `yaw: +2.55` · `pitch: -0.02` | Pazar avlusunda sandıklar arasından ilerleyen Kaplan (`triggerMuzzleFlash()` aktif). |
| **`desert_char_3_blue_smg`** | `blue` | `tilki` | `smg` (`Kwc M11 Uzi`) | Eğilmiş | **`(-29.50, 0.00, -4.40)`** | `yaw: -0.72` · `pitch: +0.03` | Kum torbası siperi arkasından karşılık veren Mavi Tilki (kobalt-kumtaşı kontrastı). |
| **`desert_char_4_blue_shotgun`** | `blue` | `kurt` | `shotgun` (`Beretta DT11`) | Ayakta | **`(-16.20, 0.00, -1.20)`** | `yaw: +1.15` · `pitch: -0.02` | A↔Mid büyük kemer ağzından baskına çıkan Mavi Kurt. |

---

## 3. Backend (`shared/` + `backend/`) ve Frontend (`frontend/`) Dosya Sahipliği

### 3.1. Backend Sorumluluğu (`shared/` + `backend/`)

| Paket / Dosya | Kesin Görevler |
| :--- | :--- |
| **Paket Sürümleri** | Kök `package.json`, `shared/package.json`, `backend/package.json` → `'1.5.0'`; `shared/src/constants.ts` → `APP_VERSION = 'v1.5.0' as const`. |
| **`shared/src/types.ts`** | • `MapId` içine **`'desert'`** eklenir (`'avm_food_court' | 'abandoned_port' | 'desert'`).<br>• `MapAtmosphere` içine **`'desert_sun'`** eklenir.<br>• `MapZone` içine **`'site_a' | 'mid' | 'site_b'`** eklenir.<br>• `MapMaterialId` içine `DESERT_MAP_SPEC.md §9.1`'deki **`13`** yeni `desert_*` materyali eklenir.<br>• Opsiyonel salt-metadata tipi `MapFutureObjectives` (veya `desertMap.ts` içi sabit `DESERT_FUTURE_OBJECTIVES`) tanımlanır. |
| **`shared/src/constants.ts`** | • `MAP_IDS` → `['avm_food_court', 'abandoned_port', 'desert'] as const`.<br>• `DESERT_MAP_MATERIAL_IDS` (`13` materyal) eklenir ve `MAP_MATERIAL_IDS` toplam **`49`** materyalle güncellenir. |
| **`shared/src/maps/desertMap.ts`** *(Yeni)* | • `DESERT_MAP_BOUNDS` (`minX: -42, maxX: 42, minY: 0, maxY: 14, minZ: -52, maxZ: 52`).<br>• `DESERT_MAP_COLLIDERS` (**198 AABB** — `DESERT_MAP_SPEC.md §4` ile birebir).<br>• `DESERT_SPAWN_POINTS` (**16 doğuş noktası** — `§5` ile birebir).<br>• `DESERT_PATROL_WAYPOINTS` (**57 devriye noktası** — `§6` ile birebir).<br>• `DESERT_FUTURE_OBJECTIVES` (CTF bayrak kaideleri & S&D Bomba A/B koordinat rezervasyonları + yorumlar — `§7`). |
| **`shared/src/map.ts` & `shared/src/index.ts`** | • `MAP_REGISTRY.desert` kaydı eklenir (`name: 'ÇÖL KARAKOLU'`, `atmosphere: 'desert_sun'`, `supportedFormats: LARGE_MAP_MATCH_FORMATS`, `defaultFormat: '4v4'`, `defaultEndCondition: 'kills_50'`, `spawnLines: { redMaxZ: -38.0, blueMinZ: 38.0 }`, `radarRangeMeters: 28`, `cameraFarMeters: 240`, `botVisionMultiplier: 1.30`).<br>• Yeni `desertMap` dışa aktarımları `shared/src/index.ts` üzerinden sunulur. |
| **`shared/src/validation.ts`** | • `isValidMapId` ve harita-format doğrulamaları `MAP_REGISTRY` üzerinden `'desert'` (`4v4/6v6/8v8`) desteğini otomatik sağlar; birim test kapsamı güncellenir. |
| **`backend/src/bot/NavGrid.ts`** | • `getNavGridForMap('desert')` için `abandoned_port` ile aynı **`1.0 m` 2.5D çok katlı** yüzey oluşturucusunun çalıştığından emin olunur (yalnızca `'avm_food_court'` 2D `0.5 m` kullanır; diğer tüm çok katlı haritalar `1.0 m` 2.5D kullanır!). |
| **`backend/src/match/MatchEngine.ts` & `RoomManager.ts`** | • `desert` haritasında **helikopter iniş introsu çalışmaz** (`introEnabled = room.mapId === 'abandoned_port'` şartı korunur → Çöl Karakolu anında başlar).<br>• `RoomManager` `mapId: 'desert'` ile oda oluşturma, bot maçı, hızlı maç ve lobi harita değiştirme akışlarını tam destekler (AVM↔Çöl geçişinde `defaultFormat: '4v4'` atomik uygulanır). |

### 3.2. Frontend Sorumluluğu (`frontend/`)

| Dosya | Kesin Görevler |
| :--- | :--- |
| **`frontend/package.json`** | Sürüm `'1.5.0'`. |
| **`frontend/src/game/settings.ts`** | • `VisualStyle = 'stylized' | 'classic'` tipi eklenir.<br>• `GameSettings.visualStyle` (varsayılan `'stylized'`) ve `clampGameSettings` doğrulaması eklenir. |
| **`frontend/src/game/TextureAtlas.ts`** | • Tüm `getMapTexture(materialId, style)` ve `getTeamSkin(team, operatorId, style)` çağrıları `VisualStyle` destekler (varsayılan `'stylized'`).<br>• `13` yeni `desert_*` materyali hem `'stylized'` (`64×64`/`128×128`, `magFilter: NearestFilter`, `minFilter: LinearMipmapLinearFilter`, `anisotropy: 4`) hem `'classic'` (`32×32`, `NearestFilter`, mipmap kapalı) olarak üretilir.<br>• Mevcut AVM & Liman dokuları `'stylized'` modda `64×64` detaylı, `'classic'` modda birebir `v1.4.0` `32×32` kalır.<br>• **4 Operatör** (`kaplan`, `tilki`, `kurt`, `sahin`): `'stylized'` için `VISUAL_STYLE_V1_5_0.md §3.2 & §3.4`'teki `64×64` mat ripstop kumaş & stilize yüz dokuları; `'classic'` için birebir `v1.4.0` `32×32` dijital kamuflaj korunur. |
| **`frontend/src/game/MapBuilder.ts`** | • `buildMapScene(mapId, atlas, visualStyle = 'stylized')` imzası eklenir.<br>• `'stylized'` modda `VISUAL_STYLE_V1_5_0.md §2.2`'deki **Sıfır-FPS-Maliyetli Gömülü Vertex AO** (`2×2 m` zemin bölünmesi + komşu AABB köşe yoklaması + harita bazlı gölge tınısı) ve `castShadow` / `receiveShadow` bayrakları (`avm_food_court` `mall_ceiling_grid` ve `port_fence_chainlink` için **`castShadow = false`**!) uygulanır.<br>• `desert` için `DESERT_MAP_SPEC.md §8` **`DesertDecorSpec`** (≤ 10 birleştirilmiş statik mesh: gökyüzü kubbesi, kum tepeleri, mazgal & çıkıntılı köşe taşları, kemer kavisleri & balkon korkulukları, terakota korniş & konsollar, ahşap pergolalar, kilim & sancaklar & tenteler, kasa/kum torbası detayları, 8 palmiye, zemin mozaik/yolları) eklenir.<br>• `FULL_HEIGHT_V_MATERIALS` içine `desert_stone_stair`, `desert_wood_crate`, `desert_sandbag`, `desert_spawn_red`, `desert_spawn_blue` eklenir. |
| **`frontend/src/game/CharacterRig.ts`** | • Constructor ve canlı geçiş metodu `setVisualStyle(style: VisualStyle, atlas: TextureAtlas, shadowsEnabled: boolean)` eklenir.<br>• `VISUAL_STYLE_V1_5_0.md §3.3`'teki `'stylized'` vs `'classic'` `roughness/metalness/emissive` ve `castShadow/receiveShadow` kuralları uygulanır (`shieldMesh` ve `nameplate` daima `false/false`).<br>• Mevcut `operatorBodyGeometryCache`, hitbox, pivotlar ve animasyonlar %100 korunur. |
| **`frontend/src/game/GameEngine.ts`** | • `VISUAL_STYLE_V1_5_0.md §1.2 & §2.3`'teki renderer (`ACESFilmicToneMapping` + `exposure`, `PCFSoftShadowMap`, `graphicsQuality === 'performance'` iken gölge kapatma), üç harita ışıklandırma/gölge profilleri (`desert_sun`, `port_afternoon`, `indoor_mall`) ve **canlı `updateSettings` hot-swap** uygulanır.<br>• `1P` viewmodel mesh'leri `castShadow = false, receiveShadow = false` kalır. |
| **`frontend/src/game/audioSurface.ts` & `AudioEngine.ts`** | • `DESERT_MAP_SPEC.md §9.1`'deki `desert_*` akustik yüzey eşlemeleri (`tile` / `asphalt`) eklenir (`getDefaultMapSurface`: `'desert' → 'asphalt'`).<br>• `AudioEngine.ts` içinde `desert` için hafif sıcak çöl rüzgârı ortam sesi (harici dosya yoksa Web Audio prosedürel esinti) eklenir. |
| **`frontend/src/game/MinimapRenderer.ts`** | • `DESERT_MAP_SPEC.md §9.3`: `desert` için `28 m` menzil, `14 m` orta halka, `8 m` ızgara, `±38.0 m` spawn çizgileri ve harita dışı `10 m` hafif sıcak kum çerçeve tonu (`rgba(196, 164, 112, 0.10)`) uygulanır. |
| **`frontend/public/desert-hero-bg.webp`** | • `§2`'deki kesin kamera, `stylized` ışık/gölge ve 4 stilize operatör reçetesiyle `1920×1080` WebP kapak görseli (`<= 240 KB`) üretilir. |
| **`frontend/src/data/maps.ts`, `gameModes.ts`, `components/EscSettingsModal.tsx`, `CarbonSceneBg.tsx`, `pages/HomePage.tsx`, `components/WaitingLobbyView.tsx`, `styles/global.css`** | • `§1.1–§1.4` 3 haritalı UI kataloğu, `ÇÖL` açık oda rozeti, `CarbonSceneBg` `/desert-hero-bg.webp` geçişi ve `EscSettingsModal` içine **`Görsel Stil` (`Gelişmiş` / `Klasik`)** kontrolü eklenir. |

---

## 4. Standart Türkçe Mikro Metinler (`v1.5.0`)

| Yüzey / Durum | Kesin Türkçe Metin |
| :--- | :--- |
| Harita adı (kart / başlık) · metin içi | **`ÇÖL KARAKOLU`** · `Çöl Karakolu` |
| Açık Odalar harita rozeti (`desert`) | **`ÇÖL`** (`title`: `ÇÖL KARAKOLU · 84×104 m`) |
| Ayarlar alanı başlığı & seçenekleri | **`Görsel Stil`**: **`Gelişmiş`** / **`Klasik`** |
| `Görsel Stil` alt ipucu | `Gelişmiş: Gerçekçi güneş gölgeleri, derinlik tonlaması ve detaylı dokular · Klasik: Eski v1.4.0 sade piksel görünümü` |
| `Grafik Ölçeği` alt ipucu | `Standart: 1.5× piksel oranı ve güneş gölgeleri · Performans: 1.0× oran, gölgeler otomatik kapalı` |
| `OYUN MODLARI` format notu | `AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman ve Çöl Karakolu: 4v4, 6v6 ve 8v8` |
| `CreateLobbyModal` / `CreateBotMatchModal` notu (`AVM` seçili) | `4v4, 6v6 ve 8v8 Terk Edilmiş Liman ve Çöl Karakolu haritalarında geçerlidir.` |
| `CreateLobbyModal` / `CreateBotMatchModal` notu (`LİMAN` veya `ÇÖL` seçili) | `1v1 ve 2v2 AVM Food Court haritasında geçerlidir.` |

---

## 5. QA Kabul Kriterleri (`v1.5.0`)

1. **Çöl Karakolu Geometri, Fizik & Bot Doğrulaması**:
   - `DESERT_MAP_COLLIDERS` tam **`198`** AABB, **`0`** hacim çakışması (`aabbIntersects`), **`%100`** Z-simetrisi.
   - `16` doğuş noktasında **`0`** çarpışma, takım içi mesafe **`>= 8.63 m`**, duvar açıklığı **`>= 2.50 m`**, arena (`Z ∈ [-32, +32]`, zemin + A 2. kat teras) → spawn **`0` doğrudan LOS**.
   - A Bölgesindeki 2 taş merdiven (`ΔY = 0.30 m`) zıplamadan yürüyerek çıkılıp inilir; `1.0 m` 2.5D `NavGrid` tüm haritayı (`6.546/6.546`) ve 2. kat terası (`172` düğüm) `%100` bağlar; botlar hem A terasına çıkar hem B kervansaray ve kapalı kaçış geçidinden rotasyon yapar.
   - A↔B yürüyüş rotasyonu `~9.5–10.5 sn` aralığındadır; `DESERT_FUTURE_OBJECTIVES` sabitleri (CTF bayrakları + S&D Bomba A/B) kodda temiz kayıtlıdır.
2. **Stilize Görsel Motor & Anında Geri Dönüş (`visualStyle`)**:
   - Varsayılan ayar **`visualStyle: 'stylized'`**, eski kullanıcı ayarları kırılmadan `'stylized'` alır.
   - `Esc` → Ayarlar → **`Görsel Stil: Gelişmiş ↔ Klasik`** değişimi maç/Poligon içinde sayfa yenilenmeden anında uygulanır ve `localStorage`'a kaydedilir.
   - **`'stylized'` + `'standard'`**: `ACESFilmicToneMapping`, `PCFSoftShadowMap` güneş gölgeleri, gömülü Vertex AO, `64×64`/`128×128` stilize dokular ve yenilenmiş 4 operatör aktif; `AVM` tavanı (`shell_ceiling`) zemini karartmaz (`castShadow = false`); `Terk Edilmiş Liman` aydınlık ikindi netliğini korur.
   - **`'stylized'` + `'performance'`**: Güneş gölgeleri otomatik kapanır (`shadowMap.enabled === false`), Vertex AO ve stilize dokular çalışmaya devam eder.
   - **`'classic'`**: `NoToneMapping`, gölgesiz, Vertex AO kapalı, `32×32` klasik dokular ve eski `v1.4.0` 4 operatör görünümü birebir geri döner (Çöl Karakolu dahil tüm 3 harita hatasız çizilir).
3. **4 Operatör Görsel & Oynanış Doğrulaması**:
   - `Kaplan`, `Tilki`, `Kurt`, `Şahin` hitbox (`1.80 m` / `1.25 m`), `PLAYER_HIT_ZONES` ve 3P animasyonlarda sıfır regresyon.
   - Çöl Karakolu sıcak kumtaşı önünde Kırmızı (`#D93832` / koyu karbon) ve Mavi (`#2563EB` / koyu lacivert) operatörler `50–65 m` mesafede anında ayırt edilir.
4. **Performans & UI Doğrulaması**:
   - Statik sahne draw call'ları: `desert ≤ 23`, `abandoned_port ≤ 32`, `avm_food_court ≤ 14`; `60+ FPS` hedefi korunur.
   - `HomePage`, `CreateLobbyModal`, `CreateBotMatchModal`, `WaitingLobbyView` ve `ODALAR` açık oda listesinde `ÇÖL KARAKOLU` (`4v4/6v6/8v8`, `ÇÖL` rozeti, `/desert-hero-bg.webp`) akışı tam çalışır; `APP_VERSION === 'v1.5.0'` ve tüm `package.json` sürümleri `'1.5.0'` olur.
   - Tüm `shared`, `backend` ve `frontend` birim/entegrasyon testleri geçer ve üretim derlemesi (`build`) hatasız tamamlanır.
