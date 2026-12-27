# breakshooter — Geliştirici Teslimat ve Çoklu Harita UI/UX Şartnamesi (`v1.4.0` · TERK EDİLMİŞ LİMAN)

Bu belge, `v1.4.0` sürümüyle oyuna eklenen **`TERK EDİLMİŞ LİMAN`** (`mapId: 'abandoned_port'`) büyük haritasının, çoklu harita seçiminin, `32 m` çok katlı taktik mini haritanın, `/port-hero-bg.webp` kapak görselinin ve **Backend (`shared/` + `backend/`)** ↔ **Frontend (`frontend/`)** sorumluluk ayrımının uygulanabilir tasarım ve teknik el teslimi rehberidir.

> **Sıfır Regresyon Kuralı**: Mevcut `AVM FOOD COURT` (`mapId: 'avm_food_court'`) haritası (`58` AABB, `14` materyal, `1v1`/`2v2`, Poligon modu), tüm silah istatistikleri, çekirdek HUD bileşenleri, koyu karbon tasarım dili (`DESIGN_SYSTEM.md`) ve 4 sütunlu tam ekran Bekleme Lobisi `%100` korunur.
> **Hedef Sürüm**: `APP_VERSION = 'v1.4.0' as const`, tüm 4 `package.json` (`kök`, `shared`, `backend`, `frontend`) → `'1.4.0'`.

---

## 1. Çoklu Harita UI/UX Güncellemesi (`DESIGN_SYSTEM.md` Koyu Karbon Dili)

Tüm yeni çoklu harita bileşenleri mevcut `--carbon-*` tokenları, `.tactical-card`, `.tactical-choice-btn`, `.home-map-card`, `.create-lobby-map-card` ve `.lobby-map-card` stillerini birebir sürdürür; tasarım dilinde kırılma yapılmaz.

### 1.1. Harita Kataloğu (`frontend/src/data/maps.ts`)

`MAP_CATALOG` artık **2 aktif harita** içerir; `MAP_CHOICES` altında ise yalnızca **1 adet** kilitli `YENİ HARİTA` (`Çok yakında`) yuvası bırakılarak mevcut 3 sütunlu `.home-maps-grid` ve `.create-lobby-map-grid` düzeni tek satırda mükemmel dengelenir:

| Harita (`id`) | Başlık (`name`) | Kapak Görseli | Desteklenen Formatlar | Varsayılan Format & Bitiş | Kart Özet Metinleri (`playerSummary` / `shortTagline` / `specs`) |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`avm_food_court`** | **`AVM FOOD COURT`** | `/avm-hero-bg.webp` | `1v1`, `2v2` | `2v2` · `25 Öldürme` | • `1v1 ve 2v2 için uygun (2–4 oyuncu)`<br>• `Tek katlı AVM · 3 koridor · Hızlı çatışma`<br>• Specs: `YAPI` (Tek katlı kapalı AVM arenası), `KORİDORLAR` (3 simetrik koridor), `TEMPO` (Yakın ve orta mesafe hızlı çatışma) |
| **`abandoned_port`** | **`TERK EDİLMİŞ LİMAN`** | **`/port-hero-bg.webp`** | **`4v4`, `6v6`, `8v8`** | **`6v6` · `50 Öldürme`** | • `4v4, 6v6 ve 8v8 için uygun (8–16 oyuncu)`<br>• `96×115 m liman · 4 koridor · Yüksek köprüler & kapalı binalar`<br>• Specs: `YAPI` (Açık ikindi limanı · 2 katlı yönetim, kargo hangarı, atölye ve 4 nöbet kulübesi), `DİKEYLİK` (`Y=3.30 m` gökyüzü köprüleri & 6 pürüzsüz rampa), `TEMPO` (Orta-uzun menzil + konteyner ve bina içi CQB) |
| `upcoming_map_1` *(kilitli)* | `YENİ HARİTA` | — (`is-map-locked`) | — | — | `Çok yakında` · `Yeni taktik arena sonraki güncellemelerde eklenecek.` |

### 1.2. `HomePage` Güncellemeleri (`HARİTALAR`, `OYUN MODLARI`, `ODALAR`)

1. **`HARİTALAR` Sekmesi (`activeTab === 'maps'`)**:
   - Üst açıklama: `"Aktif oynanabilir arenalar, uygun maç formatları ve taktik hat yapıları."`
   - `.home-maps-grid` (3 sütun):
     - Kart 1: **`AVM FOOD COURT`** — mevcut `Hemen Oyna` + `Poligonda Dene` butonları korunur.
     - Kart 2: **`TERK EDİLMİŞ LİMAN`** — `/port-hero-bg.webp` kapağı, yeşil `AKTİF HARİTA` rozeti, `4v4`, `6v6`, `8v8` format rozetleri, 3 teknik özellik satırı (`YAPI`, `DİKEYLİK`, `TEMPO`) ve 2 aksiyon butonu:
       - Birincil (`btn-primary`): **`Lobi Oluştur`** (doğrudan `CreateLobbyModal`'ı `initialMapId="abandoned_port"` ön seçili açar — veya `Hemen Oyna` sekmesine yönlendirir; ön seçili modal açmak 1 tık kazandırır!).
       - İkincil (`btn-secondary home-map-poligon-btn` mavi çelik vurgu): **`Bot Maçı Kur`** (`CreateBotMatchModal`'ı `initialMapId="abandoned_port"` ön seçili açar; Poligon AVM'ye özel olduğu için Liman kartında `Poligonda Dene` gösterilmez!).
     - Kart 3: Tek adet `home-map-card--soon` (`YENİ HARİTA · Çok yakında`).
   - Alt not: `"Yeni arenalar sonraki güncellemelerde eklenecek."`
2. **`OYUN MODLARI` Sekmesi (`activeTab === 'modes'`)**:
   - `Takımlı Ölüm Maçı` kartındaki tüm 5 format rozeti (`1v1`, `2v2`, `4v4`, `6v6`, `8v8`) artık **aktif kırmızı-karbon rozet** olarak görünür (`.is-format-upcoming` kesikli pasif stil kaldırılır).
   - `formatNote` güncellenir: **`"AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman: 4v4, 6v6 ve 8v8"`**.
3. **`ODALAR` Açık Oda Listesi (`renderRoomsContent` — hem `OYNA` sağ sütun hem `ODALAR` tam sekme)**:
   - Her açık oda kartının `.open-room-meta` satırının **en başına** harita rozeti (`.open-room-map-badge`) eklenir:
     - `room.mapId === 'abandoned_port'` → **`LİMAN`** (`title="TERK EDİLMİŞ LİMAN · 96×115 m"`, soğuk deniz-çelik vurgusu: `background: rgba(56, 189, 248, 0.14)`, `border: 1px solid rgba(103, 206, 255, 0.42)`, `color: #BAE6FD` — WCAG AAA `10.4:1`).
     - `room.mapId === 'avm_food_court'` → **`AVM`** (`title="AVM FOOD COURT · 36×52 m"`, nötr karbon-amber rozeti: `background: rgba(226, 232, 240, 0.08)`, `border: 1px solid rgba(226, 232, 240, 0.22)`, `color: #DCE3EE`).
   - `.open-room-map-badge` boyutları: `height: 18px; padding: 0 6px; font-family: var(--font-mono); font-size: 9.5px; font-weight: 800; letter-spacing: 0.06em; border-radius: var(--carbon-radius-xs);` — mevcut `.open-room-chip` yüksekliğiyle birebir hizalı, `0 px` taşma.

### 1.3. `CreateLobbyModal` & `CreateBotMatchModal` Akıllı Harita-Format Etkileşimi

- **Prop Eklentisi**: Her iki modal opsiyonel `initialMapId?: MapId` alır (varsayılan `DEFAULT_MAP_ID = 'avm_food_court'`); `onSubmit` payload'ına **`mapId: MapId`** eklenir.
- **Harita Seçim Kartları (`.create-lobby-map-grid`, 3 sütun)**:
  - `AVM FOOD COURT` (`1v1`, `2v2`) + `TERK EDİLMİŞ LİMAN` (`4v4`, `6v6`, `8v8`) aktif tıklanabilir radyo kartları + 1 kilitli `YENİ HARİTA` kartı.
- **Harita Değişince Otomatik Uyum Kuralları**:
  1. **Maç Formatı**: Seçilen haritanın desteklemediği format düğmeleri `disabled` olur. Aktif format yeni haritada geçersizse otomatik olarak yeni haritanın `defaultFormat`'ına geçer (`avm_food_court → '2v2'`, `abandoned_port → '6v6'`).
  2. **Maç Bitiş Koşulu**: Kullanıcı bu modal oturumunda bitiş koşulunu elle değiştirmediyse (`!endConditionCustomized`), harita değiştiğinde otomatik olarak haritanın `defaultEndCondition`'ına geçer (`avm_food_court → 'kills_25'`, `abandoned_port → 'kills_50'`). *(Tüm 9 bitiş koşulu iki haritada da seçilebilir kalır; sadece akıllı başlangıç önerisi güncellenir.)*
  3. **Varsayılan Oda Adı (`CreateLobbyModal`)**: Kullanıcı oda adını elle özelleştirmediyse otomatik güncellenir: `{Nick} - AVM FOOD COURT` ↔ `{Nick} - TERK EDİLMİŞ LİMAN` (`32` karakter kırpma kuralı korunur).
- **Dinamik Türkçe Format İpucu (`.create-lobby-format-note`)**:
  - `AVM FOOD COURT` seçiliyken: `"4v4, 6v6 ve 8v8 Terk Edilmiş Liman haritasında geçerlidir."`
  - `TERK EDİLMİŞ LİMAN` seçiliyken: `"1v1 ve 2v2 AVM Food Court haritasında geçerlidir."`
  - Devre dışı format buton `title` ipucu:
    - `AVM` üzerinde `4v4/6v6/8v8` için: `"Terk Edilmiş Liman haritasında geçerli"`
    - `TERK EDİLMİŞ LİMAN` üzerinde `1v1/2v2` için: `"AVM Food Court haritasında geçerli"`

### 1.4. `WaitingLobbyView` ve Dinamik Lobi Arka Planı (`CarbonSceneBg`)

1. **Haritaya Duyarlı Arka Plan (`CarbonSceneBg`)**:
   - `CarbonSceneBgProps` içine opsiyonel `mapId?: MapId` eklenir.
   - `variant === 'lobby' || variant === 'room'` iken: `mapId === 'abandoned_port'` → **`/port-hero-bg.webp`**, aksi hâlde **`/avm-hero-bg.webp`**.
   - Mevcut koyu karbon scrim (`.carbon-shell--lobby .carbon-scene-scrim`) iki görselde de üstteki 4 sütunun okunurluğunu korur.
2. **Lobi Üst Çubuğu (`.lobby-topbar`)**:
   - Oda adının yanındaki bilgi rozetlerinin en başına aktif harita rozeti (`.open-room-map-badge`: `TERK EDİLMİŞ LİMAN` veya `AVM FOOD COURT`) eklenir.
3. **4. Sütun (`MAÇ AYARLARI`) — Canlı Harita Değiştirme**:
   - Host için `OYUN HARİTALARI` listesinde her iki aktif harita kartı (`AVM FOOD COURT` ve `TERK EDİLMİŞ LİMAN`) tıklanabilir; 1 kilitli `YENİ HARİTA` kartı altta tek satırda yer alır.
   - Host başka bir haritaya tıkladığında istemci `updateRoomSettings({ mapId: nextMap.id, format: nextDefaultFormat, endCondition: nextDefaultEndIfAuto })` gönderir (yalnızca `mapId` gönderilse de sunucu yeni haritanın `defaultFormat`'ına atomik geçer).
   - `FORMAT` 5'li seçim ızgarası (`1v1`, `2v2`, `4v4`, `6v6`, `8v8`) artık sabit `isAvmSupportedMatchFormat` yerine **`isMapSupportedMatchFormat(room.mapId, fmt)`** kullanır; altındaki `.tactical-format-hint` haritaya göre dinamik güncellenir.
   - Host olmayan oyuncular salt-okunur görünümde aktif haritanın adını ve kapak küçük resmini görür.
4. **`6v6` & `8v8` Yüksek Kapasiteli Takım Sütunları (`.lobby-col-team`)**:
   - `teamCapacity >= 4` iken (özellikle `8v8` = sütun başına 8 oyuncu kartı) `.team-col-body` içine `overflow-y: auto; max-height: calc(100dvh - 220px); scrollbar-width: thin;` eklenir ve `.lobby-col-team.is-dense` sınıfıyla kartlar kompaktlaşır (`padding: 5px 8px`, `gap: 5px`, silah vitrini `76×28 px`). Böylece `8v8` tam dolu lobide alt `Takım Değiştir / + Bot Ekle` butonları asla ekran dışına itilmez ve `0 px` yatay taşma korunur.

---

## 2. Taktik Mini Harita (`MinimapRadar` & `MinimapRenderer.ts`) — Çoklu Harita & Dikey Katmanlar

`MinimapRenderer`, sabit `AVM_MAP_COLLIDERS` ve `MAP_BOUNDS` yerine `mapId: MapId` (veya `MapDefinition`) ile başlatılır (`new MinimapRenderer(mapDef)`). `AVM FOOD COURT` için tüm sayılar (`20 m` menzil, `10 m` kesikli halka, `4 m` ızgara, `±19.5 m` spawn çizgileri) **birebir korunur**.

### 2.1. Harita Bazlı Radar Parametreleri

| Parametre | `AVM FOOD COURT` (`avm_food_court`) | `TERK EDİLMİŞ LİMAN` (`abandoned_port`) |
| :--- | :---: | :---: |
| **Radar Menzili (`rangeMeters`)** | `20 m` (korunur) | **`32 m`** (`mapDef.radarRangeMeters`) |
| **Kesikli Orta Menzil Halkası** | `10 m` (`rangeMeters / 2`) | **`16 m`** (`rangeMeters / 2`) |
| **Taktik Izgara Aralığı** | `4 m` | **`8 m`** (`rangeMeters >= 28 ? 8 : 4`) |
| **Harita Sınırları (`bounds`)** | `X: [-18, +18]`, `Z: [-26, +26]` | **`X: [-48, +48]`, `Z: [-57.5, +57.5]`** |
| **Spawn Çizgileri (`spawnLines`)** | `redMaxZ: -19.5`, `blueMinZ: +19.5` | **`redMaxZ: -45.0`, `blueMinZ: +45.0`** |
| **Çatı Gizleme (`category === 'ceiling'`)** | Tavan atlanır | Hangar, Yönetim 2F, Atölye/Kulübe çatıları ve Açık Konteyner tavanları atlanır → **bina içi duvarlar ve oyuncular net görünür!** |

### 2.2. Yüksek Köprü (`catwalk`) ve Rampa (`ramp`) Ayırt Edici Çizim Stili

`MinimapFrameState` içine yerel oyuncunun yüksekliği **`centerY: number`** (varsayılan `0`) eklenir. Dünya geometrisi şu kesin katman sırasıyla çizilir:

1. **Zemin & Üs Tonları**: Yürünebilir zemin `#151B24`, Kırmızı üs `rgba(218, 70, 62, 0.16)`, Mavi üs `rgba(59, 130, 246, 0.16)`, `8 m` ince ızgara `rgba(226, 232, 240, 0.045)`.
2. **Zemin Katı Engelleri** *(yerel oyuncu `centerY >= 2.6 m` yüksek köprüdeyken zemin duvarlarının opaklığı `0.62`'ye indirilerek üst kat odağı güçlendirilir)*:
   - `cover_low` (`minY < 2.6`): dolgu `#273244`, kenar `rgba(148, 163, 184, 0.30)`.
   - `cover_med` (`minY < 2.6`): dolgu `#334155`, kenar `rgba(203, 213, 225, 0.36)`.
   - `wall` / `pillar` (`minY < 2.6`): dolgu `#556275`, kenar `#8B9BB2` (dış `shell` duvarları `#64748B`).
   - *(Not: `minY >= 2.6` olan 2. kat duvarları/parapetleri yalnızca `catwalk` üstünde ince vurgulu çizilir, zemin koridorunu karartmaz.)*
3. **Rampalar / Merdivenler (`category === 'ramp'`) — Amber Basamak Şeridi**:
   - Her rampa basamağı dikdörtgeni dolgu **`rgba(212, 164, 56, 0.22)`**, kenar çizgisi **`rgba(234, 179, 8, 0.62)`** (`lineWidth = invScale`) ile çizilir. `10` basamak bitişik olduğundan radar üzerinde kendiliğinden **tanınabilir merdiven/rampa tarama deseni** oluşturur!
4. **Yüksek Yürüme Köprüleri & 2. Kat (`category === 'catwalk'`) — Yarı-Şeffaf Çelik-Camgöbeği Katman**:
   - Zemin engellerinin **üstüne** çizilir:
     - Oyuncu zemindeyken (`centerY < 2.6 m`): dolgu **`rgba(56, 189, 248, 0.16)`**, kesikli kenar **`rgba(125, 211, 252, 0.72)`** (`setLineDash([2.5 * invScale, 2.0 * invScale])`, `lineWidth = 1.25 * invScale`). Altındaki koridorlar ve kapılar alttan seçilmeye devam eder!
     - Oyuncu köprü/2. kattayken (`centerY >= 2.6 m`): dolgu **`rgba(56, 189, 248, 0.30)`**, düz parlak kenar **`#7DD3FC`** (`lineWidth = 1.4 * invScale`) ve `minY >= 2.6` olan 2. kat duvarları/korkulukları (`#94A3B8` / `#CBD5E1`) net çizilir.
5. **Doğu Deniz İpucu (`abandoned_port` özel)**: `X > +48.0` doğu harita dışı kenarı boyunca `12 m` genişlikte derin okyanus şeridi **`rgba(30, 64, 94, 0.38)`** boyanır → oyuncu radara bakar bakmaz doğunun deniz cephesi olduğunu anlar!

---

## 3. `/port-hero-bg.webp` Harita Kapak Görseli Kompozisyon Rehberi

`frontend/public/port-hero-bg.webp`, tıpkı `/avm-hero-bg.webp` gibi oyunun **gerçek Three.js `abandoned_port` sahnesinden** (`buildMapScene('abandoned_port')` + `PortDecorSpec` + `TextureAtlas` + `CharacterRig` + `buildWeaponMesh`) yakalanarak üretilir:

| Parametre | Kesin Değer | Kompozisyon Gerekçesi |
| :--- | :--- | :--- |
| **Çıktı Dosyası & Boyut** | `frontend/public/port-hero-bg.webp` · **`1920×1080` (`16:9`)** | WebP kalite `82–85`, hedef **`<= 240 KB`**. Hem kart kapaklarında (`object-position: center 44%`) hem Liman lobi arka planında (`CarbonSceneBg`) kullanılır. |
| **Kamera Konumu (`position`)** | **`(-18.5, 5.20, -31.5)`** | Tüm `299` AABB'den **`2.30 m`** açıkta, sıfır çarpışma. |
| **Bakış Hedefi (`lookAt`)** | **`(+6.0, 2.40, +1.5)`** | Sol-üstte dev sarı **RTG Avlu Köprü Vinci**, orta-solda paslı/mavi/yeşil/hardal **konteynerler** ve **Batı Gökyüzü Köprüsü**, merkezde **2 Katlı Liman Yönetim Binası**, arka sağda **Doğu Atölye Terası**, **piksel deniz**, **terk edilmiş kargo gemisi** ve puslu aydınlık ikindi gökyüzü + bloklu piksel bulutlar tek karede birleşir. |
| **Kamera Optiği** | **`PerspectiveCamera(60, 16 / 9, 0.1, 280)`** | Geniş liman derinliğini bozmadan çerçeveler. |
| **Atmosfer & Işık** | `PORT_MAP_SPEC.md §8.3` `port_afternoon` reçetesi (`scene.background = 0x9FB4C7`, `Fog(0xA6BACB, 58, 215)`, `HemisphereLight 1.08`, `DirectionalLight Key 0.92` & `Fill 0.36`) + `port_char_2_red_rifle` namlu ağzında sıcak `PointLight(0xffb84d, 1.4, 7.0, 2.0)`. | Oyun içi görünümle `%100` tutarlı, aydınlık ve yüksek kontrastlı soğuk ikindi atmosferi. |

### Doğrulanmış 4 Hero Operatör Yerleşimi (`0` AABB Çarpışması, `%100` Kamera LOS Açık)

| Karakter ID | Takım | Operatör | Silah (`primary`) | Duruş | Kesin Konum `(x, y, z)` | Yönelim (`yaw / pitch`) | Sahnedeki Rolü |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: | :--- |
| **`port_char_1_red_sniper`** | `red` | `sahin` | `sniper` (`Barrett M82`) | Ayakta | **`(-14.0, 3.30, 0.0)`** | `yaw: +2.65` · `pitch: -0.08` | **Batı Gökyüzü Köprüsü (`Y=3.30m`)** üstünde dikey nişan tutan keskin nişancı (dikeyliği anında satar). |
| **`port_char_2_red_rifle`** | `red` | `kaplan` | `rifle` (`Sarsılmaz MPT-76`) | Ayakta | **`(-17.5, 0.00, -19.0)`** | `yaw: +2.45` · `pitch: -0.02` | Kuzey **RTG Avlu Vinci altında** ilerleyen hücum operatörü (`triggerMuzzleFlash()` aktif!). |
| **`port_char_3_blue_smg`** | `blue` | `tilki` | `smg` (`Kwc M11 Uzi`) | Eğilmiş | **`(-15.5, 0.00, -16.2)`** | `yaw: -0.78` · `pitch: +0.02` | Çift katlı konteyner köşesinden eğilerek karşılık veren Mavi operatör. |
| **`port_char_4_blue_shotgun`** | `blue` | `kurt` | `shotgun` (`Beretta DT11`) | Ayakta | **`(-0.4, 3.30, -14.5)`** | `yaw: -1.15` · `pitch: -0.05` | **Kuzey Omurga Köprüsü (`Y=3.30m`)** üstünde Yönetim Binası girişini savunan Mavi operatör. |

---

## 4. Backend (`shared/` + `backend/`) ve Frontend (`frontend/`) Kesin Sorumluluk Ayrımı

### 4.1. Backend Sorumluluğu (`shared/` + `backend/` — Test Çalıştırmaz)

| Paket / Dosya | Kesin Görevler |
| :--- | :--- |
| **Paket Sürümleri** | Kök `package.json`, `shared/package.json`, `backend/package.json` → `'1.4.0'`; `shared/src/constants.ts` → `APP_VERSION = 'v1.4.0' as const`. |
| **`shared/src/types.ts`** | • `MapId = 'avm_food_court' | 'abandoned_port'`, `MapAtmosphere = 'indoor_mall' | 'port_afternoon'`, `MapBounds`, `MapPatrolWaypoint`, `MapDefinition` eklenir.<br>• `MapZone` içine `'hangar' | 'west_yard' | 'control' | 'catwalk' | 'east_yard' | 'quay'` eklenir.<br>• `ColliderCategory` içine `'catwalk' | 'ramp'` eklenir.<br>• `MapMaterialId` içine `PORT_MAP_SPEC.md §8.2`'deki **`22`** yeni liman materyali eklenir.<br>• `RoomState`, `RoomSummary`, `MatchSnapshot`, `MatchEndedEvent` içine **`mapId: MapId`** eklenir.<br>• Gerekirse `ErrorCode` içine `'INVALID_MAP'` eklenir. |
| **`shared/src/constants.ts`** | • `MAP_IDS`, `DEFAULT_MAP_ID = 'avm_food_court'`, `PLAYER_PHYSICS.maxStepHeight = 0.36` eklenir.<br>• `MAP_MATERIAL_IDS` listesi 14 AVM + 22 Liman = 36 materyalle güncellenir.<br>• `BOT_NAME_POOL` en az **20 benzersiz Türkçe isim** içerecek şekilde genişletilir (mevcut 16 + 4 yeni: ör. `'Doruk'`, `'Kuzey'`, `'Yiğit'`, `'Çınar'`). |
| **`shared/src/maps/portMap.ts` & `shared/src/map.ts`** | • `PORT_MAP_SPEC.md §4–§6`'daki **299 AABB (`PORT_MAP_COLLIDERS`)**, **16 doğuş noktası (`PORT_SPAWN_POINTS`)** ve **55 bot devriye noktası (`PORT_PATROL_WAYPOINTS`)** birebir aktarılır.<br>• `MAP_REGISTRY` ve yardımcılar (`getMapDefinition`, `isValidMapId`, `isMapSupportedMatchFormat`, `getSupportedFormatsForMap`) dışa aktarılır.<br>• Mevcut `AVM_MAP_COLLIDERS`, `SPAWN_POINTS`, `MAP_BOUNDS`, `POLIGON_SPAWN`, `POLIGON_TARGETS`, `isAvmSupportedMatchFormat` sıfır kırılmayla korunur. |
| **`shared/src/physics.ts`** | • **Step-Up (`maxStepHeight = 0.36 m`)**: Oyuncu yerdeyken yatay X/Z çarpışmasında `0 < box.maxY - y <= 0.36` olan kutuya (rampa basamağı veya köprü girişi) üst boşluk ve yatay AABB temizse pürüzsüz çıkar.<br>• **Step-Down Snap**: `wasGrounded && !input.jump && vy <= 0` iken yeni `(x, z)` altında `<= 0.36 m` mesafede sağlam yüzey varsa doğrudan kenetlenir (`isGrounded = true, vy = 0`) → rampa inerken `airSpreadMultiplier` tetiklenmez.<br>• **AVM Sıfır Regresyon**: AVM'deki en alçak siper `0.78 m > 0.36 m` olduğundan AVM hareket/zıplama davranışı `%100` aynı kalır. |
| **`shared/src/protocol.ts` & `validation.ts`** | • `CreateRoomPayload`, `CreateBotMatchPayload`, `QuickMatchPayload`, `UpdateRoomSettingsPayload` içine opsiyonel `mapId?: MapId` eklenir.<br>• `mapId` gönderilmezse varsayılan `'avm_food_court'` kabul edilir (mevcut AVM testleri %100 korunur).<br>• `validateMapId` ve harita-format çapraz doğrulaması (`avm_food_court → 1v1|2v2`, `abandoned_port → 4v4|6v6|8v8`) eklenir. |
| **`backend/src/bot/NavGrid.ts`** | • `getNavGridForMap(mapId: MapId): NavGrid` önbelleği eklenir (AVM `0.5 m` 2D korunur; `abandoned_port` `1.0 m` **2.5D çok katlı** yüzey listesi).<br>• Her `(col, row)` hücresi `floor`, `catwalk`, `ramp` üst yüzeylerinden `>= 1.80 m` kafa boşluğu açık tüm `surfaceY` seviyelerini tutar (`agentRadius = 0.47 m` ile `1.0 m` rampa basamakları yan basamağa çarpmadan `ΔY = 0.30 m` geçer!).<br>• Komşu geçiş kuralı: `-0.45 m <= ny - cy <= +0.36 m`. `findPath` `(x, y, z) → (gx, gy, gz)` 3D rotaları çözer ve `mapDef.patrolWaypoints` kullanır. |
| **`backend/src/bot/BotController.ts`** | • Haritanın `NavGrid`'i ve `mapDef.botVisionMultiplier` (`1.45x` Liman için) kullanılır; botlar `45–65 m` liman hatlarında, kapalı binalarda ve `Y = 3.30 m` yüksek köprülerde dikey `pitch` hesaplayarak çatışır; `8v8` (16 oyuncu) altında akıcı kalır. |
| **`backend/src/rooms/RoomManager.ts` & `match/MatchEngine.ts` & `server.ts`** | • Oda oluşturma, bot maçı, hızlı maç ve lobi ayar güncellemesinde `mapId` tam desteklenir.<br>• `lobby:update_settings` sırasında host yalnızca `{ mapId }` değiştirirse ve mevcut format yeni haritada geçersizse sunucu kapasite kontrolünü koruyarak yeni haritanın `defaultFormat`'ına atomik geçer (`totalHumans > cap * 2` ise net Türkçe hatayla reddeder).<br>• `MatchEngine` tüm fizik, spawn seçimi, raycast, el bombası ve bot navigasyonunu `getMapDefinition(room.mapId)` üzerinden yürütür; `MatchSnapshot` ve `MatchEndedEvent` içine `mapId` yazar. |

### 4.2. Frontend Sorumluluğu (`frontend/` — Test Çalıştırmaz)

| Dosya | Kesin Görevler |
| :--- | :--- |
| **`frontend/package.json`** | Sürüm `'1.4.0'`. |
| **`frontend/src/game/TextureAtlas.ts`** | `PORT_MAP_SPEC.md §8.2`'deki **`22`** yeni `MapMaterialId` prosedürel piksel dokusu (`NearestFilter`, mipmap kapalı, `port_fence_chainlink` şeffaf alfa ile) eklenir. |
| **`frontend/src/game/MapBuilder.ts`** | • `buildMapScene(mapId: MapId, atlas: TextureAtlas)` genel fonksiyonuna geçirilir (`buildAvmMapScene` uyumluluğu korunur).<br>• `FULL_HEIGHT_V_MATERIALS` içine `port_railing_steel`, `port_forklift_body`, `port_truck_cab`, `port_concrete_barrier`, `port_barrel_cluster`, `port_spawn_red`, `port_spawn_blue` eklenir.<br>• `port_fence_chainlink` için `alphaTest: 0.5, side: THREE.DoubleSide` uygulanır.<br>• `abandoned_port` için `PORT_MAP_SPEC.md §7` `PortDecorSpec` (gökyüzü kubbesi, bloklu bulutlar, doğu deniz/babalar, terk edilmiş kargo gemisi, dev dış vinçler, 6 forklift detayı, 2 kamyon detayı, 2 RTG vinç kablo/kanca, kırık cam/hangar makas kirişleri, zemin yükleme boyaları) **≤ 10 birleştirilmiş statik mesh** ile eklenir (toplam statik sahne **≤ 32 draw call**!). |
| **`frontend/src/game/GameEngine.ts`** | • `GameEngineOptions` içine `mapId?: MapId` eklenir (Poligon her zaman `'avm_food_court'`, çok oyunculu `initialSnapshot.mapId ?? room.mapId`).<br>• `mapDef.atmosphere === 'port_afternoon'` olduğunda `PORT_MAP_SPEC.md §8.3` ışıklandırma, `scene.background`, `THREE.Fog(0xA6BACB, 58, 215)` ve `camera.far = 280` uygulanır.<br>• Tüm istemci tahmini (`LocalPredictionController`), raycast ve el bombası fiziği `mapDef.colliders` ile çalışır.<br>• **1P Basamak Kamera Yumuşatması**: Oyuncu yerdeyken `|Δy| <= 0.38 m` basamak geçişlerinde göz `y` yüksekliği `~60 ms` hızlı üstel yumuşatmayla (`1 - Math.exp(-dt * 18)`) takip edilir → 10 basamaklı rampalar sarsıntısız kayar! |
| **`frontend/src/game/MinimapRenderer.ts` & `MinimapRadar.tsx`** | • `MinimapRenderer(mapDef)` dinamik `bounds`, `spawnLines` ve `radarRangeMeters` (`20 m` vs `32 m`) ile çalışır.<br>• `§2.2`'deki `ramp` (amber basamak şeridi), `catwalk` (yarı-şeffaf çelik-camgöbeği + `centerY` kat vurgusu) ve doğu deniz kenarı şeridi uygulanır. |
| **`frontend/public/port-hero-bg.webp`** | `§3`'teki kesin kamera `(-18.5, 5.20, -31.5)` → `(+6.0, 2.40, +1.5)` ve 4 operatör reçetesiyle `1920×1080` WebP kapak görseli üretilir (`<= 240 KB`). |
| **`frontend/src/data/maps.ts` & `gameModes.ts`** | `§1.1` ve `§1.2`'deki 2 aktif harita + 1 kilitli harita kataloğu ve güncel `formatNote` eklenir. |
| **`frontend/src/pages/HomePage.tsx`, `RoomPage.tsx`, `components/CreateLobbyModal.tsx`, `CreateBotMatchModal.tsx`, `WaitingLobbyView.tsx`, `CarbonSceneBg.tsx`, `GameView.tsx`, `context/SocketContext.tsx`, `styles/global.css`** | • `§1.2–§1.4` çoklu harita UI akışı, açık odalarda `AVM` / `LİMAN` rozeti, modallarda harita-format otomatik uyumu, lobide canlı harita değiştirme, `8v8` takım sütunu kaydırma/kompaktlaştırma ve `CarbonSceneBg` harita bazlı arka plan geçişi uygulanır.<br>• Tüm `SocketContext` çağrıları (`createRoom`, `createBotMatch`, `quickMatch`, `updateRoomSettings`) `mapId` alanını iletir. |

---

## 5. Standart Türkçe Mikro Metinler & Hata Mesajları (`v1.4.0`)

| Yüzey / Durum | Kesin Türkçe Metin |
| :--- | :--- |
| Açık Odalar harita rozeti (`avm_food_court` / `abandoned_port`) | **`AVM`** / **`LİMAN`** (`title`: `AVM FOOD COURT` / `TERK EDİLMİŞ LİMAN`) |
| `CreateLobbyModal` / `CreateBotMatchModal` format notu (`AVM` seçili) | `4v4, 6v6 ve 8v8 Terk Edilmiş Liman haritasında geçerlidir.` |
| `CreateLobbyModal` / `CreateBotMatchModal` format notu (`LİMAN` seçili) | `1v1 ve 2v2 AVM Food Court haritasında geçerlidir.` |
| `WaitingLobbyView` format altı ipucu (`AVM` / `LİMAN`) | `4v4, 6v6, 8v8 yalnızca Terk Edilmiş Liman için` / `1v1, 2v2 yalnızca AVM Food Court için` |
| Geçersiz harita hatası (`INVALID_MAP` / `INVALID_SETTINGS`) | `Geçersiz harita seçimi.` |
| Harita-format uyumsuzluk hatası (`INVALID_SETTINGS`) | `Seçili maç formatı bu haritada desteklenmiyor.` |
| `TERK EDİLMİŞ LİMAN` `HARİTALAR` kart aksiyonları | Birincil: **`Lobi Oluştur`** · İkincil: **`Bot Maçı Kur`** |

---

## 6. Tasarım Onayı ve QA İçin Kritik Kontrol Noktaları

1. **Tek Kaynak & Sıfır Yazım Sapması**: `shared/src/maps/portMap.ts` içindeki `299` AABB, `16` spawn ve `55` devriye noktası `design/PORT_MAP_SPEC.md §4–§6` ile **birebir** olmalıdır (0 örtüşme, %100 Z-simetrisi, 0 arena-spawn LOS).
2. **2.5D NavGrid & 1.0 m Rampa Kilitlenmesi**: Her rampa basamağı `1.00 m` derinlik × `0.30 m` yükselişle `1.0 m` NavGrid hücre merkezlerine kilitlenmiştir (`agentRadius = 0.47 m < 0.50 m`). Backend `NavGrid.ts` kafa boşluğu kontrolünde basamak taban payını `sy + 0.05 .. sy + 1.78` tuttuğu sürece tüm 6 rampa ve `Y = 3.30 m` köprüler `%100` kesintisiz yürünür.
3. **Draw Call & FPS Disiplini**: `22` liman çarpışma materyali + `≤ 10` birleştirilmiş `PortDecorSpec` mesh'i = **`≤ 32` statik draw call** (`≤ 36` limiti). Tüm dekor mesh'lerinde `matrixAutoUpdate = false` ve `castShadow = false` zorunludur.
4. **Puslu Soğuk İkindi Aydınlığı**: `port_afternoon` asla karanlık gece/akşamüstü tonuna kaymaz (`HemisphereLight 1.08`, `Fog(0xA6BACB, 58, 215)`); Kırmızı ve Mavi operatörler `50–65 m` mesafede anında seçilir.
5. **AVM Sıfır Regresyon**: `mapId` verilmeden gelen eski istekler `'avm_food_court'` kabul edilir; `AVM` üzerinde `0.36 m` otomatik step-up hiçbir `0.78 m` / `0.88 m` sipere kendiliğinden tırmanmaz; Poligon modu her zaman `avm_food_court` yükler.
