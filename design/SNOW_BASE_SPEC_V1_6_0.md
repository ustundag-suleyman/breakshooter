# breakshooter v1.6.0 — Karlı Askeri Üs (`snow_base`), Stilize Karakter Kalibrasyonu ve UI Güncelleme Şartnamesi

Bu belge **v1.6.0** sürümünün tek kaynak tasarım ve uygulama şartnamesidir. Referans konsept görseli: `design/ref-snow-base.png`.

- **Hedef Sürüm**: `APP_VERSION = 'v1.6.0'`
- **Kapsam**:
  1. Yeni harita: **KARLI ASKERİ ÜS** (`mapId: 'snow_base'`, `95 × 115 m`, `4v4` & `6v6`)
  2. Tüm haritalarda **Stilize Karakter Parlaklık & Seçilebilirlik Kalibrasyonu** (`TextureAtlas.ts` + `CharacterRig.ts`, Klasik mod değişmez)
  3. `desert` haritasının görünen adının **TARİHİ KASABA** / **Tarihi Kasaba** (`shortBadge: 'KASABA'`) olarak güncellenmesi
  4. **Oyun Modları** ve **Haritalar** sayfalarındaki tüm aktif kartların alt butonlarının **Lobi Oluştur** + **Bot Maçı Başlat** olarak birleştirilmesi

---

## 1. `snow_base` Harita Metaverisi & Tip Sözleşmesi (`shared/`)

| Alan | Değer |
| :--- | :--- |
| `id` (`MapId`) | `'snow_base'` |
| `name` | `'KARLI ASKERİ ÜS'` |
| `shortBadge` (Frontend) | `'KARLI ÜS'` |
| `atmosphere` (`MapAtmosphere`) | `'snow_overcast'` |
| `supportedFormats` | `['4v4', '6v6']` (`LARGE_MAP_MATCH_FORMATS`) |
| `defaultFormat` | `'4v4'` |
| `defaultEndCondition` | `'kills_50'` |
| `bounds` | `minX: -47.5, maxX: 47.5, minY: 0.0, maxY: 22.0, minZ: -57.5, maxZ: 57.5` (`95.0 × 115.0 m`) |
| `spawnLines` | `{ redMaxZ: -36.0, blueMinZ: 36.0 }` |
| `radarRangeMeters` | `32` |
| `cameraFarMeters` | `280` |
| `botVisionMultiplier` | `1.4` |
| Yeni `MapZone` değerleri | `'radar'`, `'helipad'`, `'watchtower'`, `'bunker'`, `'bridge'` (`types.ts` `MapZone` birleşimine eklenir; `'shell'` ve `'spawn'` mevcuttur) |

---

## 2. Kesin 14 `snow_*` Materyal Listesi ve Prosedürel Doku Tarifleri (`TextureAtlas.ts`)

`shared/src/types.ts` (`MapMaterialId`) ve `shared/src/constants.ts` (`SNOW_BASE_MAP_MATERIAL_IDS` → `MAP_MATERIAL_IDS`) içine eklenecek **14 materyal**:

- **Çözünürlük kuralı**:
  - `stylized`: Hero zemin/duvar materyalleri (`snow_ground`, `snow_asphalt_road`, `snow_concrete_wall`, `snow_bunker_wall`) **`128×128`**, diğer 10 materyal **`64×64`** (`magFilter: NearestFilter`, `minFilter: LinearMipmapLinearFilter`, `generateMipmaps: true`, `anisotropy: Math.min(4, maxAnisotropy)`).
  - `classic`: Tamamı **`32×32`** (`NearestFilter`, `generateMipmaps: false`).
- **`MapBuilder.ts` özel kümeleri**:
  - `FULL_HEIGHT_V_MATERIALS` eklemeleri: `'snow_ramp_tread'`, `'snow_wood_crate'`, `'snow_sandbag'`, `'snow_spawn_red'`, `'snow_spawn_blue'`, `'snow_container_navy'`, `'snow_container_red'`.
  - `NO_CAST_SHADOW_MATERIALS` eklemeleri: `'snow_ground'`, `'snow_asphalt_road'`, `'snow_bunker_floor'`.
- **Ayak sesi yüzeyi (`AudioEngine` / yüzey eşleme)**:
  - Kar/yumuşak (`soft`/snow-gravel): `snow_ground`, `snow_sandbag`
  - Beton/taş (`stone`/`concrete`): `snow_asphalt_road`, `snow_concrete_wall`, `snow_bunker_floor`, `snow_bunker_wall`, `snow_spawn_red`, `snow_spawn_blue`
  - Metal (`metal`): `snow_steel_truss`, `snow_catwalk_grate`, `snow_ramp_tread`, `snow_container_navy`, `snow_container_red`
  - Ahşap (`wood`): `snow_wood_crate`

| # | `MapMaterialId` | Ana Taban Hex | İkincil / Vurgu Hex | Prosedürel Doku Tarifi & `roughness` / `metalness` |
| :-: | :--- | :---: | :---: | :--- |
| 1 | `snow_ground` | `#DCE5F0` | `#EDF3FA`, `#C4D2E2`, `#B2C2D4` | Rüzgârla sürüklenmiş arktik kar örtüsü; diyagonal yumuşak buz-mavi kar dalgaları, hafif bot/teker izi gölgeleri. `roughness: 0.92, metalness: 0.0` |
| 2 | `snow_asphalt_road` | `#39414C` | `#4A5462`, `#2A313A`, `#C8D4E2` | Kardan temizlenmiş soğuk koyu asfalt; granül taş dokusu, ince çatlak çizgileri ve kenarlarda hafif buzlu kar serpintisi. `roughness: 0.88, metalness: 0.04` |
| 3 | `snow_concrete_wall` | `#747E8A` | `#8B95A1`, `#5B6470`, `#CAD6E4` | Prefabrik askeri üs çevre betonu; dikey panel derzleri, alt şerit ıslak koyulaşma, üst kenarda ince don/kar birikimi (`2–3px`). `roughness: 0.86, metalness: 0.04` |
| 4 | `snow_bunker_floor` | `#525B66` | `#626C78`, `#404852`, `#7B8591` | Sığınak içi ağır dökme beton döşeme; `2×2` genleşme derz ızgarası, mat yağ/ayak aşınması ve hafif köşe kiri. `roughness: 0.84, metalness: 0.06` |
| 5 | `snow_bunker_wall` | `#646E7A` | `#798490`, `#4D5661`, `#3B434D` | Ağır brutalist askeri sığınak betonu; yatay kalıp izleri, düzenli gergi deliği noktaları (tie-holes), kalın alt su basman şeridi. `roughness: 0.85, metalness: 0.05` |
| 6 | `snow_steel_truss` | `#37424F` | `#4B5868`, `#262F3A`, `#6A7888` | Koyu antrasit-çelik köprü/kule kirişi; perçinli flanş şeritleri, köşe kaynak vurgusu ve hafif kırağı parlaması. `roughness: 0.56, metalness: 0.42` |
| 7 | `snow_catwalk_grate` | `#485360` | `#627080`, `#252C34`, `#8A99AA` | Çelik ızgara yürüme tabliyesi (gözetleme kulesi, catwalk, sahanlık); düzenli elmas/kare kabartma ızgara ve yan güvenlik şeridi. `roughness: 0.58, metalness: 0.38` |
| 8 | `snow_ramp_tread` | `#505A66` | `#6B7684`, `#303842`, `#D69E2E` | Kaymaz tırtıklı metal/beton rampa basamağı; üst uçta ince sarı-gri uyarı/aşınma kenar bandı, alın yüzeyinde koyu gölge. `roughness: 0.72, metalness: 0.24` |
| 9 | `snow_container_navy` | `#2B415A` | `#3A5574`, `#1E2F42`, `#BAC9D9` | Koyu arktik lacivert oluklu kargo konteyneri; dikey trapez oluk gölgeleri, üst köşe kar birikintisi ve hafif pas noktaları. `roughness: 0.68, metalness: 0.26` |
| 10 | `snow_container_red` | `#8F3D39` | `#A94E49`, `#6B2A27`, `#C4D0DC` | Paslı askeri kiremit-kırmızısı oluklu konteyner; dikey oluk vurguları, kenar boya dökülmesi ve üst kırağı izi. `roughness: 0.70, metalness: 0.24` |
| 11 | `snow_wood_crate` | `#8A6A46` | `#A28058`, `#664D32`, `#4B3926` | Askeri mühimmat ahşap sandığı; çapraz çıta çerçevesi, yatay tahta damarları, koyu metal köşe kelepçeleri ve hafif stencil izi. `roughness: 0.86, metalness: 0.05` |
| 12 | `snow_sandbag` | `#A89B82` | `#BDB198`, `#847862`, `#D4DFEA` | Üst üste dizili çuval kum torbaları; şaşırtmalı yuvarlak çuval dikişleri, derin ara gölgeleri ve üst sırada ince kar tozu. `roughness: 0.94, metalness: 0.0` |
| 13 | `snow_spawn_red` | `#5B383B` | `#DC3C36`, `#FF6B63`, `#352325` | Kırmızı Üs arka zırhlı kapısı & üs nişanı; koyu metalik zırh plakası üzerinde yatay parlak kırmızı güvenlik şeridi ve uyarı diyagonalleri. `roughness: 0.64, metalness: 0.22` |
| 14 | `snow_spawn_blue` | `#2D4058` | `#2F7CF6`, `#6FB1FF`, `#1D2A3B` | Mavi Üs arka zırhlı kapısı & üs nişanı; koyu metalik zırh plakası üzerinde yatay parlak mavi güvenlik şeridi ve uyarı diyagonalleri. `roughness: 0.64, metalness: 0.22` |

---

## 3. `snow_base` (95 × 115 m) Mimari Plan ve Çakışmasız AABB Tablosu (`shared/src/maps/snowBaseMap.ts`)

### 3.1. Üstten Görünüm Bölge Planı (`ref-snow-base.png` ile 1'e 1 Uyumlu)

```text
Z = -57.5 (KUZEY — KIRMIZI ÜS)
┌───────────────────────────────────────────────────────────────────────────────┐
│  [Kar Tepeleri]     ┌────[Arka Kırmızı Kapı]────┐      [Kaya Uçurumu / Kar]   │
│                     │  KIRMIZI ÜS (X:-14..+14)  │  Z:-55..-36                 │
│  [NW Duvar]         │  [Baffle] [Bar W] [Bar E] │                             │
│  ───┘               └──[Çıkış W]─────[Çıkış E]──┘                             │
│                                                                               │
│   ┌─RADAR KULESİ─┐      (Asfalt Yol)    (Asfalt Yol)   ┌───[Kuzey Kapı]────┐  │
│   │  (-29, -22)  │     [Karakol Merdiv.]               │  1:Kuzey  │ 2:Kom.│  │
│   │  ~18m Kafes  │     ┌─KARAKOL 2K─┐  [Bar NW][Bar NE]│   Holü    │  Odası│  │
│   └──────────────┘     │(-19, -9.4) │  [Kum]    [Kum]  │───────────┼───────┤  │
│   [Kont.K][Kont.L]     └──[Catwalk]─┘                  │ [Batı K1] │ 4:Ceph│  │
│                        │   Y=3.20   │ ═══KÖPRÜ═══      │           │  (K)  │  │
│        (Açık           │  (Z:-6..+6)│  Y=1.20 / Hendek │  3:Ana    │───────┤  │
│        Kar Avlu)       ┌─GÖZETLEME──┐ ═══════════      │  Koridor  │ 5:Ceph│  │
│                        │ (-19, +8.6)│  [Kum]    [Kum]  │ [Batı K2] │  (G)  │  │
│   ┌──HELİPAD (H)──┐    └─[Merdiven]─┘  [Bar SW][Bar SE]│───────────┼───────┤  │
│   │  (-36, +21.5) │                                    │  7:Güney  │ 6:İlt.│  │
│   │ [3'lü Kont.]  │     (Asfalt Yol)    (Asfalt Yol)   └───[Güney Kapı]────┘  │
│   └───────────────┘                                                           │
│                     ┌──[Çıkış W]─────[Çıkış E]──┐                             │
│                     │  [Bar W] [Bar E] [Baffle] │  Z:+36..+55                 │
│                     │   MAVİ ÜS (X:-14..+14)    │                             │
│                     └────[Arka Mavi Kapı]───────┘                             │
└───────────────────────────────────────────────────────────────────────────────┘
Z = +57.5 (GÜNEY — MAVİ ÜS)       X = -47.5 (BATI) ───────────── X = +47.5 (DOĞU)
```

### 3.2. Matematiksel Çakışmasızlık & Oynanış Kuralları
- **Sıfır Hacim Çakışması**: Her kutuda `min < max`; bitişik yüzler (`max === min`) serbest, hacim kesişimi (`aabbIntersects`) **KESİNLİKLE 0**.
- **Otomatik Basamak Uyumu (`PLAYER_PHYSICS.maxStepHeight = 0.36 m`)**:
  - Orta Köprü rampaları: 4 basamak × `ΔY = 0.30 m`, derinlik `0.90 m`, genişlik `7.20 m` (`0.0 → 1.20 m`).
  - Gözetleme Kulesi Güney merdiveni & Karakol Kuzey merdiveni: 9 basamak + üst tabliye (`ΔY = 0.32 m`), derinlik `0.80 m`, genişlik `2.60 m` (`0.0 → 3.20 m`).
- **Tavan ve Geçit Açıklıkları**: Tüm kapılar `≥ 2.80 m` (ana üs çıkışları `4.40 m`, sığınak kapıları `4.00–5.00 m`, sığınak iç geçişleri `3.60–4.00 m`); tüm 2. kat alt açıklıkları `2.90 m` (`1.80 m` oyuncu + zıplama rahat geçer).
- **Sığınak Zemini**: `bunker_floor_slab` (`Y: 0.00..0.04`) sürekli zemin (`snow_shell_floor`, `Y: -0.60..0.00`) üstünde oturur (`0.04 m` geçiş anında step-up ile hissedilmez); tüm sığınak duvar/siperleri `minY = 0.04` ile başlar.

### 3.3. Eksiksiz `SNOW_BASE_MAP_COLLIDERS` Tablosu (171 AABB Kutusu)

#### A. Dış Kabuk (5)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `snow_shell_floor` | `shell` | `floor` | `snow_ground` | -48.5 | 48.5 | -0.6 | 0.0 | -58.5 | 58.5 |
| `snow_shell_wall_w` | `shell` | `wall` | `snow_concrete_wall` | -48.5 | -47.5 | 0.0 | 3.8 | -57.5 | 57.5 |
| `snow_shell_wall_e` | `shell` | `wall` | `snow_concrete_wall` | 47.5 | 48.5 | 0.0 | 3.8 | -57.5 | 57.5 |
| `snow_shell_wall_n` | `shell` | `wall` | `snow_concrete_wall` | -48.5 | 48.5 | 0.0 | 3.8 | -58.5 | -57.5 |
| `snow_shell_wall_s` | `shell` | `wall` | `snow_concrete_wall` | -48.5 | 48.5 | 0.0 | 3.8 | 57.5 | 58.5 |

#### B. Kuzey Kırmızı Üs & Güney Mavi Üs (24 — 12 Kuzey + 12 Güney Z-Simetrik)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `base_rear_w_n` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -3.0 | 0.0 | 3.6 | -55.0 | -54.0 |
| `base_rear_gate_n` | `spawn` | `wall` | `snow_spawn_red` | -3.0 | 3.0 | 0.0 | 3.6 | -55.0 | -54.0 |
| `base_rear_e_n` | `spawn` | `wall` | `snow_concrete_wall` | 3.0 | 14.0 | 0.0 | 3.6 | -55.0 | -54.0 |
| `base_side_w_n` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -13.0 | 0.0 | 3.6 | -54.0 | -37.0 |
| `base_side_e_n` | `spawn` | `wall` | `snow_concrete_wall` | 13.0 | 14.0 | 0.0 | 3.6 | -54.0 | -37.0 |
| `base_front_w_n` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -9.6 | 0.0 | 3.6 | -37.0 | -36.0 |
| `base_front_c_n` | `spawn` | `wall` | `snow_concrete_wall` | -5.2 | 5.2 | 0.0 | 3.6 | -37.0 | -36.0 |
| `base_front_e_n` | `spawn` | `wall` | `snow_concrete_wall` | 9.6 | 14.0 | 0.0 | 3.6 | -37.0 | -36.0 |
| `base_barrier_w_n` | `spawn` | `wall` | `snow_concrete_wall` | -10.4 | -2.8 | 0.0 | 2.2 | -41.4 | -40.2 |
| `base_barrier_e_n` | `spawn` | `wall` | `snow_concrete_wall` | 2.8 | 10.4 | 0.0 | 2.2 | -41.4 | -40.2 |
| `base_baffle_c_n` | `spawn` | `wall` | `snow_concrete_wall` | -4.0 | 4.0 | 0.0 | 2.2 | -45.6 | -44.6 |
| `base_crate_n` | `spawn` | `cover_med` | `snow_wood_crate` | -12.6 | -10.8 | 0.0 | 1.35 | -53.6 | -51.6 |
| `base_rear_w_s` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -3.0 | 0.0 | 3.6 | 54.0 | 55.0 |
| `base_rear_gate_s` | `spawn` | `wall` | `snow_spawn_blue` | -3.0 | 3.0 | 0.0 | 3.6 | 54.0 | 55.0 |
| `base_rear_e_s` | `spawn` | `wall` | `snow_concrete_wall` | 3.0 | 14.0 | 0.0 | 3.6 | 54.0 | 55.0 |
| `base_side_w_s` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -13.0 | 0.0 | 3.6 | 37.0 | 54.0 |
| `base_side_e_s` | `spawn` | `wall` | `snow_concrete_wall` | 13.0 | 14.0 | 0.0 | 3.6 | 37.0 | 54.0 |
| `base_front_w_s` | `spawn` | `wall` | `snow_concrete_wall` | -14.0 | -9.6 | 0.0 | 3.6 | 36.0 | 37.0 |
| `base_front_c_s` | `spawn` | `wall` | `snow_concrete_wall` | -5.2 | 5.2 | 0.0 | 3.6 | 36.0 | 37.0 |
| `base_front_e_s` | `spawn` | `wall` | `snow_concrete_wall` | 9.6 | 14.0 | 0.0 | 3.6 | 36.0 | 37.0 |
| `base_barrier_w_s` | `spawn` | `wall` | `snow_concrete_wall` | -10.4 | -2.8 | 0.0 | 2.2 | 40.2 | 41.4 |
| `base_barrier_e_s` | `spawn` | `wall` | `snow_concrete_wall` | 2.8 | 10.4 | 0.0 | 2.2 | 40.2 | 41.4 |
| `base_baffle_c_s` | `spawn` | `wall` | `snow_concrete_wall` | -4.0 | 4.0 | 0.0 | 2.2 | 44.6 | 45.6 |
| `base_crate_s` | `spawn` | `cover_med` | `snow_wood_crate` | 10.8 | 12.6 | 0.0 | 1.35 | 51.6 | 53.6 |

#### C. Orta Çelik Kafes Köprü, Hendek Duvarları & Yaklaşım Siperleri (25)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `bridge_deck` | `bridge` | `catwalk` | `snow_asphalt_road` | -3.6 | 3.6 | 0.0 | 1.2 | -3.6 | 3.6 |
| `bridge_curb_w` | `bridge` | `cover_low` | `snow_steel_truss` | -4.0 | -3.6 | 0.0 | 2.0 | -3.6 | 3.6 |
| `bridge_curb_e` | `bridge` | `cover_low` | `snow_steel_truss` | 3.6 | 4.0 | 0.0 | 2.0 | -3.6 | 3.6 |
| `bridge_ramp_n1` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.3 | -7.2 | -6.3 |
| `bridge_ramp_n2` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.6 | -6.3 | -5.4 |
| `bridge_ramp_n3` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.9 | -5.4 | -4.5 |
| `bridge_ramp_n4` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 1.2 | -4.5 | -3.6 |
| `bridge_ramp_s4` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 1.2 | 3.6 | 4.5 |
| `bridge_ramp_s3` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.9 | 4.5 | 5.4 |
| `bridge_ramp_s2` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.6 | 5.4 | 6.3 |
| `bridge_ramp_s1` | `bridge` | `ramp` | `snow_ramp_tread` | -3.6 | 3.6 | 0.0 | 0.3 | 6.3 | 7.2 |
| `trench_wall_wn` | `bridge` | `cover_low` | `snow_concrete_wall` | -11.0 | -4.0 | 0.0 | 1.1 | -4.2 | -3.4 |
| `trench_wall_ws` | `bridge` | `cover_low` | `snow_concrete_wall` | -11.0 | -4.0 | 0.0 | 1.1 | 3.4 | 4.2 |
| `trench_wall_en` | `bridge` | `cover_low` | `snow_concrete_wall` | 4.0 | 10.8 | 0.0 | 1.1 | -4.2 | -3.4 |
| `trench_wall_es` | `bridge` | `cover_low` | `snow_concrete_wall` | 4.0 | 10.8 | 0.0 | 1.1 | 3.4 | 4.2 |
| `mid_sandbag_nw` | `bridge` | `cover_low` | `snow_sandbag` | -9.8 | -6.6 | 0.0 | 0.95 | -10.8 | -9.8 |
| `mid_sandbag_sw` | `bridge` | `cover_low` | `snow_sandbag` | -9.8 | -6.6 | 0.0 | 0.95 | 9.8 | 10.8 |
| `mid_sandbag_ne` | `bridge` | `cover_low` | `snow_sandbag` | 6.2 | 9.4 | 0.0 | 0.95 | -10.2 | -9.2 |
| `mid_sandbag_se` | `bridge` | `cover_low` | `snow_sandbag` | 6.2 | 9.4 | 0.0 | 0.95 | 9.2 | 10.2 |
| `mid_barrier_nw` | `bridge` | `cover_med` | `snow_concrete_wall` | -9.2 | -5.2 | 0.0 | 1.25 | -18.5 | -17.5 |
| `mid_barrier_sw` | `bridge` | `cover_med` | `snow_concrete_wall` | -9.2 | -5.2 | 0.0 | 1.25 | 17.5 | 18.5 |
| `mid_barrier_ne` | `bridge` | `cover_med` | `snow_concrete_wall` | 5.2 | 9.2 | 0.0 | 1.25 | -18.5 | -17.5 |
| `mid_barrier_se` | `bridge` | `cover_med` | `snow_concrete_wall` | 5.2 | 9.2 | 0.0 | 1.25 | 17.5 | 18.5 |
| `mid_crate_ne` | `bridge` | `cover_med` | `snow_wood_crate` | 6.5 | 8.1 | 0.0 | 1.25 | -6.2 | -4.8 |
| `mid_crate_se` | `bridge` | `cover_med` | `snow_wood_crate` | 6.5 | 8.1 | 0.0 | 1.25 | 4.8 | 6.2 |

#### D. Batı Bölgesi — Kuzeybatı Radar Kulesi (7) & Güneybatı Helikopter Pisti (6)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `radar_leg_nw` | `radar` | `pillar` | `snow_steel_truss` | -33.0 | -31.8 | 0.0 | 10.5 | -26.0 | -24.8 |
| `radar_leg_ne` | `radar` | `pillar` | `snow_steel_truss` | -26.2 | -25.0 | 0.0 | 10.5 | -26.0 | -24.8 |
| `radar_leg_sw` | `radar` | `pillar` | `snow_steel_truss` | -33.0 | -31.8 | 0.0 | 10.5 | -19.2 | -18.0 |
| `radar_leg_se` | `radar` | `pillar` | `snow_steel_truss` | -26.2 | -25.0 | 0.0 | 10.5 | -19.2 | -18.0 |
| `radar_wall_nw` | `radar` | `wall` | `snow_concrete_wall` | -47.5 | -35.0 | 0.0 | 3.0 | -31.0 | -30.0 |
| `west_cont_nw_red` | `radar` | `wall` | `snow_container_red` | -41.5 | -35.5 | 0.0 | 2.7 | -18.4 | -15.7 |
| `west_cont_nw_navy` | `radar` | `wall` | `snow_container_navy` | -41.5 | -35.5 | 0.0 | 2.7 | -15.7 | -13.0 |
| `heli_wall_s` | `helipad` | `wall` | `snow_concrete_wall` | -47.5 | -25.0 | 0.0 | 3.0 | 35.0 | 36.0 |
| `heli_wall_es` | `helipad` | `wall` | `snow_concrete_wall` | -25.0 | -24.0 | 0.0 | 3.0 | 24.0 | 36.0 |
| `heli_wall_en` | `helipad` | `wall` | `snow_concrete_wall` | -25.0 | -24.0 | 0.0 | 3.0 | 13.0 | 18.0 |
| `heli_cont_navy_1` | `helipad` | `wall` | `snow_container_navy` | -34.0 | -27.6 | 0.0 | 2.7 | 27.9 | 30.6 |
| `heli_cont_red_top` | `helipad` | `wall` | `snow_container_red` | -34.0 | -27.6 | 2.7 | 5.4 | 27.9 | 30.6 |
| `heli_cont_red_1` | `helipad` | `wall` | `snow_container_red` | -34.0 | -27.6 | 0.0 | 2.7 | 30.6 | 33.3 |

#### E. Batı-Orta Gözetleme Kulesi + Yükseltilmiş Köprü (`Y=3.20`) + 2 Katlı Karakol & Çift Merdiven (59)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `wt_leg_nw` | `watchtower` | `pillar` | `snow_steel_truss` | -21.6 | -21.0 | 0.0 | 2.9 | 6.0 | 6.6 |
| `wt_leg_ne` | `watchtower` | `pillar` | `snow_steel_truss` | -17.0 | -16.4 | 0.0 | 2.9 | 6.0 | 6.6 |
| `wt_leg_sw` | `watchtower` | `pillar` | `snow_steel_truss` | -21.6 | -21.0 | 0.0 | 2.9 | 10.6 | 11.2 |
| `wt_leg_se` | `watchtower` | `pillar` | `snow_steel_truss` | -17.0 | -16.4 | 0.0 | 2.9 | 10.6 | 11.2 |
| `wt_deck` | `watchtower` | `catwalk` | `snow_catwalk_grate` | -21.6 | -16.4 | 2.9 | 3.2 | 6.0 | 11.2 |
| `wt_rail_w` | `watchtower` | `cover_low` | `snow_steel_truss` | -21.6 | -21.2 | 3.2 | 4.1 | 6.0 | 11.2 |
| `wt_rail_s` | `watchtower` | `cover_low` | `snow_steel_truss` | -21.2 | -16.4 | 3.2 | 4.1 | 10.8 | 11.2 |
| `wt_rail_nw` | `watchtower` | `cover_low` | `snow_steel_truss` | -21.2 | -20.4 | 3.2 | 4.1 | 6.0 | 6.4 |
| `wt_rail_ne` | `watchtower` | `cover_low` | `snow_steel_truss` | -17.6 | -16.4 | 3.2 | 4.1 | 6.0 | 6.4 |
| `wt_rail_en` | `watchtower` | `cover_low` | `snow_steel_truss` | -16.8 | -16.4 | 3.2 | 4.1 | 6.4 | 7.4 |
| `wt_rail_es` | `watchtower` | `cover_low` | `snow_steel_truss` | -16.8 | -16.4 | 3.2 | 4.1 | 10.0 | 10.8 |
| `wt_post_nw` | `watchtower` | `pillar` | `snow_steel_truss` | -21.6 | -21.3 | 4.1 | 5.8 | 6.0 | 6.3 |
| `wt_post_ne` | `watchtower` | `pillar` | `snow_steel_truss` | -16.7 | -16.4 | 4.1 | 5.8 | 6.0 | 6.3 |
| `wt_post_sw` | `watchtower` | `pillar` | `snow_steel_truss` | -21.6 | -21.3 | 4.1 | 5.8 | 10.9 | 11.2 |
| `wt_post_se` | `watchtower` | `pillar` | `snow_steel_truss` | -16.7 | -16.4 | 4.1 | 5.8 | 10.9 | 11.2 |
| `wt_roof` | `watchtower` | `ceiling` | `snow_steel_truss` | -22.0 | -16.0 | 5.8 | 6.2 | 5.6 | 11.6 |
| `wt_stair_landing` | `watchtower` | `catwalk` | `snow_catwalk_grate` | -16.4 | -13.8 | 2.9 | 3.2 | 7.4 | 10.0 |
| `wt_stair_leg_n` | `watchtower` | `pillar` | `snow_steel_truss` | -14.2 | -13.8 | 0.0 | 2.9 | 7.4 | 7.8 |
| `wt_stair_leg_s` | `watchtower` | `pillar` | `snow_steel_truss` | -14.2 | -13.8 | 0.0 | 2.9 | 9.6 | 10.0 |
| `wt_stair_s9` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 2.88 | 10.0 | 10.8 |
| `wt_stair_s8` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 2.56 | 10.8 | 11.6 |
| `wt_stair_s7` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 2.24 | 11.6 | 12.4 |
| `wt_stair_s6` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 1.92 | 12.4 | 13.2 |
| `wt_stair_s5` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 1.60 | 13.2 | 14.0 |
| `wt_stair_s4` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 1.28 | 14.0 | 14.8 |
| `wt_stair_s3` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 0.96 | 14.8 | 15.6 |
| `wt_stair_s2` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 0.64 | 15.6 | 16.4 |
| `wt_stair_s1` | `watchtower` | `ramp` | `snow_ramp_tread` | -16.4 | -13.8 | 0.0 | 0.32 | 16.4 | 17.2 |
| `wt_catwalk_deck` | `watchtower` | `catwalk` | `snow_catwalk_grate` | -20.4 | -17.6 | 2.9 | 3.2 | -6.0 | 6.0 |
| `wt_catwalk_rail_w` | `watchtower` | `cover_low` | `snow_steel_truss` | -20.4 | -20.1 | 3.2 | 4.08 | -6.0 | 6.0 |
| `wt_catwalk_rail_e` | `watchtower` | `cover_low` | `snow_steel_truss` | -17.9 | -17.6 | 3.2 | 4.08 | -6.0 | 6.0 |
| `wt_catwalk_pier_w` | `watchtower` | `pillar` | `snow_steel_truss` | -20.4 | -19.9 | 0.0 | 2.9 | -0.3 | 0.3 |
| `wt_catwalk_pier_e` | `watchtower` | `pillar` | `snow_steel_truss` | -18.1 | -17.6 | 0.0 | 2.9 | -0.3 | 0.3 |
| `gh_wall_w` | `watchtower` | `wall` | `snow_bunker_wall` | -22.4 | -21.8 | 0.0 | 2.9 | -12.8 | -6.0 |
| `gh_wall_en` | `watchtower` | `wall` | `snow_bunker_wall` | -16.2 | -15.6 | 0.0 | 2.9 | -12.8 | -10.8 |
| `gh_wall_es` | `watchtower` | `wall` | `snow_bunker_wall` | -16.2 | -15.6 | 0.0 | 2.9 | -8.0 | -6.0 |
| `gh_wall_sw` | `watchtower` | `wall` | `snow_bunker_wall` | -21.8 | -20.4 | 0.0 | 2.9 | -6.6 | -6.0 |
| `gh_wall_se` | `watchtower` | `wall` | `snow_bunker_wall` | -17.6 | -16.2 | 0.0 | 2.9 | -6.6 | -6.0 |
| `gh_wall_nw` | `watchtower` | `wall` | `snow_bunker_wall` | -21.8 | -20.4 | 0.0 | 2.9 | -12.8 | -12.2 |
| `gh_wall_ne` | `watchtower` | `wall` | `snow_bunker_wall` | -17.6 | -16.2 | 0.0 | 2.9 | -12.8 | -12.2 |
| `gh_deck` | `watchtower` | `catwalk` | `snow_concrete_wall` | -22.4 | -15.6 | 2.9 | 3.2 | -12.8 | -6.0 |
| `gh_para_w` | `watchtower` | `cover_low` | `snow_concrete_wall` | -22.4 | -21.8 | 3.2 | 4.15 | -12.8 | -6.0 |
| `gh_para_en` | `watchtower` | `cover_low` | `snow_concrete_wall` | -16.2 | -15.6 | 3.2 | 4.15 | -12.8 | -10.6 |
| `gh_para_es` | `watchtower` | `cover_low` | `snow_concrete_wall` | -16.2 | -15.6 | 3.2 | 4.15 | -8.2 | -6.0 |
| `gh_para_sw` | `watchtower` | `cover_low` | `snow_concrete_wall` | -21.8 | -20.4 | 3.2 | 4.15 | -6.6 | -6.0 |
| `gh_para_se` | `watchtower` | `cover_low` | `snow_concrete_wall` | -17.6 | -16.2 | 3.2 | 4.15 | -6.6 | -6.0 |
| `gh_para_nw` | `watchtower` | `cover_low` | `snow_concrete_wall` | -21.8 | -20.4 | 3.2 | 4.15 | -12.8 | -12.2 |
| `gh_para_ne` | `watchtower` | `cover_low` | `snow_concrete_wall` | -17.8 | -16.2 | 3.2 | 4.15 | -12.8 | -12.2 |
| `gh_crate_base` | `watchtower` | `cover_med` | `snow_wood_crate` | -15.0 | -12.6 | 0.0 | 1.3 | -14.2 | -11.8 |
| `gh_crate_top` | `watchtower` | `wall` | `snow_wood_crate` | -14.6 | -13.2 | 1.3 | 2.4 | -13.8 | -12.4 |

*(Kuzey Karakol iniş merdiveni — 9 basamak, `X: -20.4..-17.8`, `Y: 0.0 → 2.88`)*:
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `gh_stair_n9` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 2.88 | -13.6 | -12.8 |
| `gh_stair_n8` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 2.56 | -14.4 | -13.6 |
| `gh_stair_n7` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 2.24 | -15.2 | -14.4 |
| `gh_stair_n6` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 1.92 | -16.0 | -15.2 |
| `gh_stair_n5` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 1.60 | -16.8 | -16.0 |
| `gh_stair_n4` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 1.28 | -17.6 | -16.8 |
| `gh_stair_n3` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 0.96 | -18.4 | -17.6 |
| `gh_stair_n2` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 0.64 | -19.2 | -18.4 |
| `gh_stair_n1` | `watchtower` | `ramp` | `snow_ramp_tread` | -20.4 | -17.8 | 0.0 | 0.32 | -20.0 | -19.2 |

#### F. Doğu Beton Askeri Sığınak Kompleksi (45 — 7 Bağlantılı CQB Oda, 4 Kapı, Dış Sandıklar & Tavan Kirişleri)
| id | zone | category | material | minX | maxX | minY | maxY | minZ | maxZ |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `bunker_floor_slab` | `bunker` | `floor` | `snow_bunker_floor` | 14.0 | 43.0 | 0.0 | 0.04 | -28.0 | 28.0 |
| `bunker_ext_nw` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 20.0 | 0.04 | 4.6 | -28.0 | -26.8 |
| `bunker_ext_n_lintel` | `bunker` | `wall` | `snow_bunker_wall` | 20.0 | 25.0 | 3.4 | 4.6 | -28.0 | -26.8 |
| `bunker_ext_ne` | `bunker` | `wall` | `snow_bunker_wall` | 25.0 | 43.0 | 0.04 | 4.6 | -28.0 | -26.8 |
| `bunker_ext_sw` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 20.0 | 0.04 | 4.6 | 26.8 | 28.0 |
| `bunker_ext_s_lintel` | `bunker` | `wall` | `snow_bunker_wall` | 20.0 | 25.0 | 3.4 | 4.6 | 26.8 | 28.0 |
| `bunker_ext_se` | `bunker` | `wall` | `snow_bunker_wall` | 25.0 | 43.0 | 0.04 | 4.6 | 26.8 | 28.0 |
| `bunker_ext_e` | `bunker` | `wall` | `snow_bunker_wall` | 41.8 | 43.0 | 0.04 | 4.6 | -26.8 | 26.8 |
| `bunker_ext_w1` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 15.2 | 0.04 | 4.6 | -26.8 | -11.4 |
| `bunker_ext_wn_lintel` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 15.2 | 3.4 | 4.6 | -11.4 | -7.4 |
| `bunker_ext_w2` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 15.2 | 0.04 | 4.6 | -7.4 | 7.4 |
| `bunker_ext_ws_lintel` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 15.2 | 3.4 | 4.6 | 7.4 | 11.4 |
| `bunker_ext_w3` | `bunker` | `wall` | `snow_bunker_wall` | 14.0 | 15.2 | 0.04 | 4.6 | 11.4 | 26.8 |
| `bunker_spine_1` | `bunker` | `wall` | `snow_bunker_wall` | 27.6 | 28.4 | 0.04 | 4.4 | -26.8 | -19.6 |
| `bunker_spine_2` | `bunker` | `wall` | `snow_bunker_wall` | 27.6 | 28.4 | 0.04 | 4.4 | -16.0 | -2.0 |
| `bunker_spine_3` | `bunker` | `wall` | `snow_bunker_wall` | 27.6 | 28.4 | 0.04 | 4.4 | 2.0 | 16.0 |
| `bunker_spine_4` | `bunker` | `wall` | `snow_bunker_wall` | 27.6 | 28.4 | 0.04 | 4.4 | 19.6 | 26.8 |
| `bunker_cross_nw1` | `bunker` | `wall` | `snow_bunker_wall` | 15.2 | 20.2 | 0.04 | 4.4 | -13.6 | -12.8 |
| `bunker_cross_nw2` | `bunker` | `wall` | `snow_bunker_wall` | 24.0 | 27.6 | 0.04 | 4.4 | -13.6 | -12.8 |
| `bunker_cross_ne1` | `bunker` | `wall` | `snow_bunker_wall` | 28.4 | 33.4 | 0.04 | 4.4 | -13.6 | -12.8 |
| `bunker_cross_ne2` | `bunker` | `wall` | `snow_bunker_wall` | 37.0 | 41.8 | 0.04 | 4.4 | -13.6 | -12.8 |
| `bunker_cross_sw1` | `bunker` | `wall` | `snow_bunker_wall` | 15.2 | 20.2 | 0.04 | 4.4 | 12.8 | 13.6 |
| `bunker_cross_sw2` | `bunker` | `wall` | `snow_bunker_wall` | 24.0 | 27.6 | 0.04 | 4.4 | 12.8 | 13.6 |
| `bunker_cross_se1` | `bunker` | `wall` | `snow_bunker_wall` | 28.4 | 33.4 | 0.04 | 4.4 | 12.8 | 13.6 |
| `bunker_cross_se2` | `bunker` | `wall` | `snow_bunker_wall` | 37.0 | 41.8 | 0.04 | 4.4 | 12.8 | 13.6 |
| `bunker_mid_div_e` | `bunker` | `wall` | `snow_bunker_wall` | 32.0 | 41.8 | 0.04 | 4.4 | -0.4 | 0.4 |
| `bunker_center_island` | `bunker` | `pillar` | `snow_bunker_wall` | 19.8 | 23.0 | 0.04 | 2.4 | -2.4 | 2.4 |
| `bunker_crate_nhall` | `bunker` | `cover_med` | `snow_wood_crate` | 20.6 | 23.6 | 0.04 | 1.35 | -21.0 | -19.4 |
| `bunker_crate_shall` | `bunker` | `cover_med` | `snow_wood_crate` | 20.6 | 23.6 | 0.04 | 1.35 | 19.4 | 21.0 |
| `bunker_desk_ne` | `bunker` | `cover_low` | `snow_steel_truss` | 34.4 | 39.2 | 0.04 | 1.15 | -22.2 | -20.6 |
| `bunker_desk_se` | `bunker` | `cover_low` | `snow_steel_truss` | 34.4 | 39.2 | 0.04 | 1.15 | 20.6 | 22.2 |
| `bunker_crate_arm_n` | `bunker` | `cover_med` | `snow_wood_crate` | 34.0 | 36.2 | 0.04 | 1.35 | -7.6 | -5.8 |
| `bunker_crate_arm_s` | `bunker` | `cover_med` | `snow_wood_crate` | 34.0 | 36.2 | 0.04 | 1.35 | 5.8 | 7.6 |
| `bunker_sandbag_wn` | `bunker` | `cover_low` | `snow_sandbag` | 17.6 | 20.4 | 0.04 | 0.95 | -9.8 | -8.8 |
| `bunker_sandbag_ws` | `bunker` | `cover_low` | `snow_sandbag` | 17.6 | 20.4 | 0.04 | 0.95 | 8.8 | 9.8 |
| `bunker_roof_beam_n` | `bunker` | `ceiling` | `snow_bunker_wall` | 14.0 | 43.0 | 4.6 | 5.0 | -28.0 | -23.0 |
| `bunker_roof_beam_s` | `bunker` | `ceiling` | `snow_bunker_wall` | 14.0 | 43.0 | 4.6 | 5.0 | 23.0 | 28.0 |
| `bunker_roof_beam_e` | `bunker` | `ceiling` | `snow_bunker_wall` | 37.6 | 43.0 | 4.6 | 5.0 | -23.0 | 23.0 |
| `bunker_roof_beam_c` | `bunker` | `ceiling` | `snow_bunker_wall` | 14.0 | 37.6 | 4.6 | 5.0 | -2.4 | 2.4 |
| `bunker_ext_crate_nw1` | `bunker` | `cover_med` | `snow_wood_crate` | 10.4 | 12.8 | 0.0 | 1.35 | -23.4 | -21.0 |
| `bunker_ext_crate_nw2` | `bunker` | `cover_low` | `snow_wood_crate` | 11.2 | 13.0 | 0.0 | 1.05 | -25.0 | -23.4 |
| `bunker_ext_crate_nw3` | `bunker` | `wall` | `snow_wood_crate` | 10.8 | 12.4 | 1.35 | 2.35 | -23.0 | -21.4 |
| `bunker_ext_crate_sw1` | `bunker` | `cover_med` | `snow_wood_crate` | 10.4 | 12.8 | 0.0 | 1.35 | 21.0 | 23.4 |
| `bunker_ext_crate_sw2` | `bunker` | `cover_low` | `snow_wood_crate` | 11.2 | 13.0 | 0.0 | 1.05 | 23.4 | 25.0 |
| `bunker_ext_crate_sw3` | `bunker` | `wall` | `snow_wood_crate` | 10.8 | 12.4 | 1.35 | 2.35 | 21.4 | 23.0 |

*(Toplam: `5 + 24 + 25 + 13 + 50 + 9 + 45 = 171` çakışmasız AABB kutusu — tüm yüzler bitişik veya ayrık, `aabbIntersects === false`)*

---

### 3.4. 16 Takım Doğuş Noktası (`SNOW_BASE_SPAWN_POINTS`) — 0 Arena LOS Garantili

- Kırmızı Üs (`yaw = Math.PI`, Güneye `+Z` bakar) ve Mavi Üs (`yaw = 0`, Kuzeye `-Z` bakar).
- Her takım için 8 nokta; tüm noktalar `base_barrier_w/e` (`Y = 2.2 m`) ve `base_baffle_c` (`Y = 2.2 m`) arkasında yer alır → `Z ∈ [-35, +35]` savaş alanından **0 doğrudan görüş hattı (LOS)**.

| ID | Takım | `x` | `y` | `z` | `yaw` |
| :--- | :---: | ---: | ---: | ---: | :---: |
| `red_1` | `red` | -9.0 | 0.0 | -52.4 | `Math.PI` |
| `red_2` | `red` | -3.0 | 0.0 | -52.4 | `Math.PI` |
| `red_3` | `red` | 3.0 | 0.0 | -52.4 | `Math.PI` |
| `red_4` | `red` | 9.0 | 0.0 | -52.4 | `Math.PI` |
| `red_5` | `red` | -6.0 | 0.0 | -47.6 | `Math.PI` |
| `red_6` | `red` | -2.0 | 0.0 | -47.6 | `Math.PI` |
| `red_7` | `red` | 2.0 | 0.0 | -47.6 | `Math.PI` |
| `red_8` | `red` | 6.0 | 0.0 | -47.6 | `Math.PI` |
| `blue_1` | `blue` | -9.0 | 0.0 | 52.4 | `0` |
| `blue_2` | `blue` | -3.0 | 0.0 | 52.4 | `0` |
| `blue_3` | `blue` | 3.0 | 0.0 | 52.4 | `0` |
| `blue_4` | `blue` | 9.0 | 0.0 | 52.4 | `0` |
| `blue_5` | `blue` | -6.0 | 0.0 | 47.6 | `0` |
| `blue_6` | `blue` | -2.0 | 0.0 | 47.6 | `0` |
| `blue_7` | `blue` | 2.0 | 0.0 | 47.6 | `0` |
| `blue_8` | `blue` | 6.0 | 0.0 | 47.6 | `0` |

### 3.5. 2.5D Bot Devriye Noktaları (`SNOW_BASE_PATROL_WAYPOINTS` — 25 Nokta)

| ID | `lane` | `x` | `y` | `z` | Not |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `sb_wp_base_nw` | `north_road` | -7.4 | 0.0 | -33.0 | Kırmızı Batı çıkışı |
| `sb_wp_base_ne` | `north_road` | 7.4 | 0.0 | -33.0 | Kırmızı Doğu çıkışı |
| `sb_wp_base_sw` | `south_road` | -7.4 | 0.0 | 33.0 | Mavi Batı çıkışı |
| `sb_wp_base_se` | `south_road` | 7.4 | 0.0 | 33.0 | Mavi Doğu çıkışı |
| `sb_wp_radar_n` | `west_flank` | -29.0 | 0.0 | -29.0 | Radar Kuzey yolu |
| `sb_wp_radar_c` | `west_flank` | -29.0 | 0.0 | -22.0 | Radar Kulesi altı |
| `sb_wp_west_mid` | `west_flank` | -31.0 | 0.0 | 0.0 | Batı açık kar avlu |
| `sb_wp_heli_c` | `west_flank` | -36.0 | 0.0 | 21.5 | Helipad `H` merkezi |
| `sb_wp_heli_gate` | `west_flank` | -21.0 | 0.0 | 21.0 | Helipad Doğu kapısı |
| `sb_wp_bridge_n` | `center_bridge` | 0.0 | 0.0 | -11.5 | Köprü Kuzey girişi |
| `sb_wp_bridge_c` | `center_bridge` | 0.0 | 1.2 | 0.0 | Çelik Köprü üstü |
| `sb_wp_bridge_s` | `center_bridge` | 0.0 | 0.0 | 11.5 | Köprü Güney girişi |
| `sb_wp_trench_w` | `center_bridge` | -7.5 | 0.0 | 0.0 | Batı hendek geçidi |
| `sb_wp_trench_e` | `center_bridge` | 12.2 | 0.0 | 0.0 | Sığınak Batı ön hattı |
| `sb_wp_gh_stair` | `catwalk_high` | -19.1 | 0.0 | -21.5 | Karakol merdiven altı |
| `sb_wp_gh_top` | `catwalk_high` | -19.0 | 3.2 | -9.4 | Karakol 2. kat |
| `sb_wp_catwalk_mid` | `catwalk_high` | -19.0 | 3.2 | 0.0 | Yüksek köprü ortası |
| `sb_wp_wt_top` | `catwalk_high` | -19.0 | 3.2 | 8.6 | Gözetleme Kulesi üstü |
| `sb_wp_wt_stair` | `catwalk_high` | -15.1 | 0.0 | 18.6 | Gözetleme merdiven altı |
| `sb_wp_bnk_n` | `east_bunker` | 22.5 | 0.04 | -23.5 | Sığınak Kuzey Holü |
| `sb_wp_bnk_ne` | `east_bunker` | 35.0 | 0.04 | -17.5 | Sığınak KD Komuta |
| `sb_wp_bnk_wn` | `east_bunker` | 17.5 | 0.04 | -9.4 | Sığınak Batı-Kuzey Kapı |
| `sb_wp_bnk_ws` | `east_bunker` | 17.5 | 0.04 | 9.4 | Sığınak Batı-Güney Kapı |
| `sb_wp_bnk_e` | `east_bunker` | 30.2 | 0.04 | 0.0 | Sığınak Doğu Cephanelik |
| `sb_wp_bnk_s` | `east_bunker` | 22.5 | 0.04 | 23.5 | Sığınak Güney Holü |

---

## 4. `MapBuilder` 3D Dekor Katmanları, `snow_overcast` Atmosferi ve Kapak Görseli

Tüm görsel dekorlar birleştirilmiş vertex-color / materyal batch'leri (`≤ 12` dekor mesh → toplam `≤ 26` statik draw call) olarak inşa edilir, fizik çarpışması üretmez.

### 4.1. Dekoratif 3D Mimari Katmanlar (`ref-snow-base.png` ile Birebir)
1. **Kuzeybatı Radar Kulesi (`X = -29.0, Z = -22.0`)**:
   - 4 çelik ayak arasında 3 katmanlı diyagonal X-çapraz kafes kirişleri (`Y: 0.5 → 10.5 m`, renk `#343F4D`, `castShadow = true`).
   - `Y = 10.5 m` ızgara gözlem balkonu + korkuluk (`8.4 × 8.4 m`, `#435060`).
   - `Y = 11.2 → 18.8 m` döner kaide + **dev kavisli parabolik radar çanağı** (`~9.5 m` genişlik, `~5.2 m` yükseklik, hafif Güneydoğuya bakan çok-segmentli yay mesh'i, ön yüzey `#667382`, arka destek kafesi `#303A46`).
   - Çanak üstünde anten direği (`Y: 18.8..20.4 m`) ve parlayan kırmızı ikaz ışığı (`#FF3B30`, `emissiveIntensity: 1.8`, `castShadow = false`).
2. **Orta Çelik Kafes Köprü (Warren Truss) & Hendek Görseli**:
   - Köprü iki yanında (`X = ±3.8 m`, `Z: -3.6..+3.6`, `Y: 2.0..3.8 m`) ikonik **üçgen diyagonal Warren truss kafesleri** + üst yan kirişler (`#2E3743`, `castShadow = true`) ve köprü giriş kemer çaprazı (`Y = 3.8 m`, `Z = ±3.6 m`).
   - Hendek tabanı (`X: -11.0..-4.0` ve `X: +4.0..+10.8`, `Z: -3.4..+3.4`, `Y = 0.015 m`): koyu ıslak drenaj/beton kanal şeridi (`#2A313B`, `castShadow = false`) + kenarlarda kar birikintisi (`#DDE6F0`).
3. **Helikopter Pisti (`X = -36.0, Z = +21.5`)**:
   - Koyu asfalt sekizgen/kare ped (`11.2 × 11.2 m`, `Y = 0.018 m`, `#353D47`, `castShadow = false`).
   - Üzerinde keskin beyaz-gri dış çember (`r = 4.6 m`, kalınlık `0.38 m`), iç **`H`** harfi (`3.6 × 4.4 m`, `#E4ECF5`) ve 4 köşede sıcak amber pist feneri (`#FFB24A`, `emissiveIntensity: 1.6`).
4. **Kardan Temizlenmiş Asfalt Yol Ağı & Üs Zemin İşaretleri (`Y = 0.015 m`, `castShadow = false`)**:
   - Kırmızı Üs avlusu (`X: -13..+13, Z: -54..-37`) ve Mavi Üs avlusu (`X: -13..+13, Z: +37..+54`): koyu asfalt (`#38404B`) üzerine Kırmızı (`#D9443C`) / Mavi (`#3678E6`) taktik kare hatlar, helipad/park çizgileri ve taralı yasak alan şeritleri.
   - Ana asfalt yol şeritleri (`genişlik 4.8–5.6 m`, `#39414C`, kenarları hafif girintili kar bordürlü `#D3DFEC`):
     - Kırmızı Batı çıkışı (`-7.4, -36`) → Köprü Kuzey (`0, -7.2`) ve Batı Kulesi/Radar yol ayrımı (`-24, -29` → `-29, -15`).
     - Kırmızı Doğu çıkışı (`+7.4, -36`) → Sığınak Kuzey Kapısı (`+22.5, -28`) & Köprü Doğu bağlantısı.
     - Mavi Batı çıkışı (`-7.4, +36`) → Köprü Güney (`0, +7.2`) & Helipad Doğu kapısı (`-24, +21`).
     - Mavi Doğu çıkışı (`+7.4, +36`) → Sığınak Güney Kapısı (`+22.5, +28`) & Köprü Doğu bağlantısı.
5. **Üs Dikenli Tel Çerçeveleri, Gözetleme Çatısı & Sıcak Amber Duvar Lambaları**:
   - Üs ve helipad beton duvarlarının üstünde (`Y: 3.6..4.4 m` / `3.0..3.8 m`) ince eğimli çelik direkler + 3 yatay tel çizgisi (`#4B5563`, `castShadow = false`).
   - Gözetleme kulesi üstünde 4 yüzlü piramidal metal çatı (`Y: 6.2..7.0 m`, `#3A4552`) + kırmızı tepe ışığı (`Y = 7.4 m`).
   - **Sıcak Amber Güvenlik Lambaları** (`#FFB44C`, `emissiveIntensity: 1.75`, hafif yarı-şeffaf `AdditiveBlending` hale, gerçek `PointLight` **YOK** — 0 FPS maliyeti!):
     - Kırmızı/Mavi Üs ön çıkış direkleri (`X = ±9.6, ±5.2`, `Z = ±36.0`, `Y = 3.2 m`), arka kapılar (`X = 0, Z = ±54.0` → Kırmızı `#FF4B42` / Mavi `#4D9BFF`),
     - Sığınak 4 zırhlı kapı üstü (`Y = 3.6 m`) ve sığınak içi 6 oda duvarında sıcak amber aplikler (`Y = 2.9 m`),
     - Helipad ve Radar avlu köşe direkleri (`Y = 3.1 m`).
   - Sığınak dış duvar diplerinde eğimli beton payandalar (buttresses, `0.6 m` taşma, `Y: 0.0..3.8 m`, `#5B6470`).
6. **Harita Dışı Arktik Çevre (`castShadow = false`)**:
   - **Dış Kar Tepeleri**: Harita çevresi (`|X| > 48.5` veya `|Z| > 58.5`, `120 m` yarıçapa kadar) keskin yüzeyli düşük-poligon arktik kar sırtları (`#CFDCEB`, `#B9C9DC`, `#E2EBF5`, yükseklik `Y: 0..14 m`).
   - **Doğu / Kuzeydoğu Koyu Kaya Uçurumu**: `X: +50..+88`, `Z: -64..+58` boyunca dik fasetli karanlık bazalt kaya yüzleri (`#2D3642`, `#3D4856`, kar kaplı üst çıkıntılar `#DCE6F2`, `Y: 0..19 m`) — `ref-snow-base.png` sağ üstteki kaya şeridini birebir verir.
   - **Gökyüzü Kubbesi (`snow_decor_sky_dome`)**: `SphereGeometry(r = 115, 24, 14)`, `side: BackSide`, `depthWrite: false`, `depthTest: false`, `renderOrder: -1000`, `castShadow = false`. Dikey renk geçişi: zenit `#6E85A1` → orta `#94A9C2` → ufuk `#BCCBDE`.

### 4.2. `snow_overcast` Işık, Sis, Tonlama & Vertex AO Profili (`GameEngine.ts` + `MapBuilder.ts`)

| Parametre | `'stylized'` (`ACESFilmic`) | `'classic'` (`NoToneMapping`) |
| :--- | :--- | :--- |
| `toneMappingExposure` | **`1.04`** | `1.00` |
| `scene.background` | `0x9AB0C8` | `0xA3B7CC` |
| `scene.fog` | `Fog(0xB4C5D8, 62, 235)` | `Fog(0xB4C5D8, 70, 245)` |
| `hemiLight` (`sky / ground / int`) | `0xCFE0F2` / `0x6E7D90` / **`1.06`** | `0xD5E4F2` / `0x6C7A8C` / `1.05` |
| `dirKeyLight` (`color / int / pos`) | `0xF2F6FF` · **`1.28`** · `(-42, 58, 36)` | `0xF2F6FF` · `1.05` · `(-42, 58, 36)` |
| `dirKeyLight.shadow` | `[-62, 62, 68, -68, 10, 200]`, `bias: -0.00055`, `normalBias: 0.048` | Kapalı |
| `dirFillLight` (`color / int / pos`) | `0x9EC2E8` · **`0.46`** · `(38, 28, -32)` | `0x9EC2E8` · `0.34` · `(38, 28, -32)` |
| `MapBuilder` Vertex AO (`getVertexAoProfile`) | Tint: **`0x3A4A5E`** (soğuk arktik mavi-gri gölge) · `factors: [1.0, 0.82, 0.68, 0.58]` | Kapalı |

### 4.3. `/snow-base-hero-bg.webp` Kapak Görseli Kamera & Kompozisyon Rehberi
- **Ölçü & Format**: `1280 × 720` (`16:9`), WebP (`~120–180 KB`), `frontend/public/snow-base-hero-bg.webp`.
- **Kamera Açısı**: `ref-snow-base.png` dilini yakalayan yükseltilmiş 3/4 taktik açı:
  - Kamera konumu `(-54, 42, 52)` → hedef `(-2, 2.5, -2)`, `FOV = 40°`.
  - Kadrajda ön-sol Helipad (`H`) & 3'lü konteyner, orta-sol Gözetleme Kulesi + Catwalk + Radar Kulesi, merkez Çelik Kafes Köprü + hendek, sağda Sığınak kompleksi ve arkada Kırmızı Üs + kar tepeleri/kaya uçurumu eksiksiz görünür.
  - Köprü ve batı kar avlusunda **2–3 parlak stilize Kırmızı ve Mavi operatör** (yeni kalibre edilmiş yüksek görünürlüklü paletle) yerleştirilerek canlı aksiyon hissi verilir; sol-alt kart metni için koyu okunurluk boşluğu korunur.

---

## 5. Stilize Karakter Parlaklık & Seçilebilirlik Kalibrasyonu (Tüm Haritalar)

**Problem**: Mevcut `v1.5.x` `'stylized'` paletinde koyu üniforma (`#22262E` / `#1D2A3A`), düşük emissive (`0.04–0.06`) ve `receiveShadow = true` birleşimi `ACESFilmicToneMapping` altında operatörleri karartarak özellikle karanlık iç mekânlarda ve gölge düşen alanlarda silueti kaybettiriyordu.

**Kural**: Aşağıdaki değişiklikler **yalnızca `'stylized'` mod** içindir; **`'classic'` mod tek piksel değişmez**.

### 5.1. `TextureAtlas.ts` (`generateStylizedTeamSkin`) Kesin Yeni Palet & Şerit Genişletmeleri

| Değişken / Bölge | Kırmızı Takım (`red`) — Eski → **Yeni v1.6.0** | Mavi Takım (`blue`) — Eski → **Yeni v1.6.0** | Amaç |
| :--- | :--- | :--- | :--- |
| `uniformBase` | `#22262E` → **`#58464B`** | `#1D2A3A` → **`#435F7D`** | ACES altında siyahlaşmayan aydınlık orta-ton taktik kumaş |
| `uniformLight` | `#2E333E` → **`#6E585E`** | `#293B50` → **`#57789C`** | Ripstop dokuma vurgusu |
| `uniformShadow` | `#171A20` → **`#403236`** | `#141D29` → **`#314760`** | Dikiş/kat gölgesi (asla siyaha gömülmez) |
| `vestBase` | `#342E2E` → **`#6E484B`** | `#243546` → **`#486A90`** | Takım rengini taşıyan taktik plaka taşıyıcı |
| `vestPlate` | `#423B3B` → **`#85575B`** | `#32475C` → **`#5D84B0`** | Göğüs/sırt plaka ayrımı |
| `vestPouchShadow` | `#211D1E` → **`#4F3437`** | `#192634` → **`#354F6E`** | Cep derinliği |
| `accent` | `#D93832` → **`#F04438`** | `#2563EB` → **`#3B82F6`** | Yüksek doygunluklu net takım rengi |
| `accentBright` | `#FF5E57` → **`#FF7A70`** | `#60A5FA` → **`#7CC4FF`** | Üst kenar parlaması |
| `accentShadow` | `#96221D` → **`#B52620`** | `#1842A8` → **`#1D4ED8`** | Şerit alt konturu |
| Ekipman (miğfer/dizlik/bot/kemer/eldiven) | `#151820`–`#2B333C` → **`#3E4652` / `#525D6D` / `#677488`** | `#151820`–`#2B333C` → **`#3E4652` / `#525D6D` / `#677488`** | Miğfer, dizlik, eldiven ve botların gölgede blok siyaha düşmesini engeller |
| Ten tabanları (`kaplan/tilki/kurt/sahin`) | `#DF9D6D`–`#EAAE80` → **`#EBB082`–`#F4BD92`** | `#DF9D6D`–`#EAAE80` → **`#EBB082`–`#F4BD92`** | Yüz okunurluğunu korur |

- **Belirgin Takım Şerit Genişletmeleri (`64×64` doku içi)**:
  - `torso`: Omuz Velcro takım bandı `6px → 8px` (`y: 0..8`), göğüs orta takım yaması `22×6 → 28×8` (`x: 18..46, y: 14..22`).
  - `limb`: Kol pazubantı `10px → 13px` (`y: 9..22`, üst `3px` `accentBright`).
  - `pants`: Yan bacak takım şeridi `6px → 10px` (`x: 0..10, y: 4..42` + karşı kenar `x: 54..64, y: 4..42` → her açıdan net takım okunurluğu).

### 5.2. `CharacterRig.ts` (`setVisualStyle`) Kesin Materyal & Gölge Kalibrasyon Tablosu

| Parametre / Slot | `'stylized'` Eski (`v1.5.x`) | **`'stylized'` Yeni (`v1.6.0`)** | `'classic'` (DEĞİŞMEZ) |
| :--- | :--- | :--- | :--- |
| `accentHex` | Red `0xD93832` · Blue `0x2563EB` | Red **`0xF04438`** · Blue **`0x3B82F6`** | Red `0xDA463E` · Blue `0x3B82F6` |
| `rimEmissiveHex` | Red `0x2A1010` · Blue `0x0E1D33` | Red **`0x662220`** · Blue **`0x1D4378`** | Red `0x351414` · Blue `0x12223C` |
| `pants`, `torso`, `limb` | `rough: 0.88, metal: 0.02, emissiveInt: 0.05` | `rough: 0.82, metal: 0.02`, **`emissiveInt: 0.22`** | `rough: 0.82, metal: 0.06, emissiveInt: 0.09` |
| `fabric` | `rough: 0.88, metal: 0.02, emissiveInt: 0.05` | `rough: 0.82, metal: 0.02`, **`emissiveInt: 0.20`** | `rough: 0.82, metal: 0.06, emissiveInt: 0.08` |
| `headFront`, `headSide` | `emissiveHex: 0x1F1612, emissiveInt: 0.06` | `rough: 0.80, metal: 0.01`, **`emissiveHex: 0x3D2A20, emissiveInt: 0.16`** | `0x1F1713` / `0x1A1412`, `0.10` / `0.08` |
| `gear` | `rough: 0.62, metal: 0.14, emissiveInt: 0.04` | `rough: 0.58, metal: 0.12`, **`emissiveInt: 0.16`** | `rough: 0.58, metal: 0.18, emissiveInt: 0.08` |
| `accent` | `rough: 0.52, metal: 0.06, emissiveInt: 0.22` | `rough: 0.44, metal: 0.04`, **`emissiveInt: 0.34`** | `rough: 0.48, metal: 0.12, emissiveInt: 0.24` |
| `badge` (Şahin) | `0xF5B82E, emissiveInt: 0.16` | `0xF8C33A`, **`emissiveInt: 0.24`** | `0xFBBF24, emissiveInt: 0.18` |
| **Gölge Bayrakları (`bodyGroups`)** | `castShadow = allowShadow`, `receiveShadow = allowShadow` | **`castShadow = allowShadow`**, **`receiveShadow = false`** *(kritik: karakter kendi kendine ve harita gölgeleriyle kararmaz, zemine net gölge atmaya devam eder!)* | `false / false` |

*(Not: `shieldMesh` ve `nameplate` daima `castShadow = false, receiveShadow = false` kalır.)*

---

## 6. Tarihi Kasaba Yeniden Adlandırma & Aktif Kart CTA Birleştirme Özeti

### 6.1. `desert` → **TARİHİ KASABA** / **Tarihi Kasaba**
- **`mapId: 'desert'` KESİNLİKLE DEĞİŞMEZ** (sunucu, oda protokolü, kayıtlı ayarlar ve `desert_sun` / `desert_*` materyalleri %100 geriye uyumlu kalır).
- Görünen metin güncellemeleri:
  - `shared/src/maps/index.ts` (`MAP_REGISTRY.desert.name`): `'TARİHİ KASABA'`
  - `frontend/src/data/maps.ts`:
    - `name`: `'TARİHİ KASABA'`
    - `shortBadge`: `'KASABA'`
    - `badgeTitle`: `'TARİHİ KASABA · 84×104 m'`
    - `coverAlt`: `'Tarihi Kasaba arenası'`
    - `specs[0].value`: `'84×104 m tarihi kasaba · A pazar & 2. kat kemerli teras, Mid sütun meydanı, B kapalı kervansaray'`
    - Format ipucu yardımcı fonksiyonları (`getMapFormatHint`, `getMapLobbyFormatHint`, `getUnsupportedFormatTitle`): `'Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs'` ifadelerini kullanacak şekilde güncellenir.
  - `frontend/src/data/gameModes.ts`:
    - `formatNote`: `'AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs: 4v4 ve 6v6'`
  - `frontend/src/data/maps.ts` içinde 4. aktif harita kartı olarak **`KARLI ASKERİ ÜS`** (`id: 'snow_base'`, `shortBadge: 'KARLI ÜS'`, `badgeTitle: 'KARLI ASKERİ ÜS · 95×115 m'`, `coverImage: '/snow-base-hero-bg.webp'`, `playerSummary: '4v4 ve 6v6 için uygun (8–12 oyuncu)'`, `shortTagline: '95×115 m karlı üs · Çelik köprü · Gözetleme kulesi · Doğu sığınağı'`) eklenir.

### 6.2. Oyun Modları & Haritalar Aktif Kart Alt Buton Standardı (`HomePage.tsx`)
**Oyun Modları (`activeTab === 'modes'`)** ve **Haritalar (`activeTab === 'maps'`)** sekmelerindeki **TÜM aktif kartlar** (AVM Food Court ve Takımlı Ölüm Maçı dahil!) birebir aynı iki alt butona sahip olur:

| Sıra | Buton Etiketi | Stil & İkon | Davranış |
| :---: | :--- | :--- | :--- |
| 1 (Birincil) | **`Lobi Oluştur`** | `btn btn-primary home-map-play-btn` · `<PlusIcon size={14} />` | Harita kartında `handleOpenCreateModal(map.id)`; Mod kartında `handleOpenCreateModal()` |
| 2 (İkincil) | **`Bot Maçı Başlat`** | `btn btn-secondary home-map-poligon-btn` · `<UsersIcon size={14} />` | Harita kartında `handleOpenBotMatchModal(map.id)`; Mod kartında `handleOpenBotMatchModal()` |

- `AVM Food Court` kartındaki özel `Hemen Oyna` / `Poligonda Dene` dalı ve `Takımlı Ölüm Maçı` kartındaki `Hemen Oyna` / `Lobi Oluştur` düzeni kaldırılır; tüm aktif kartlar tek tip `Lobi Oluştur` + `Bot Maçı Başlat` kullanır. *(Not: Poligon erişimi üst menü / Oyna sekmesinden korunur.)*

---

## 7. Geliştirici Sorumluluk Ayrımı & QA Kabul Kriterleri

### Backend (`shared/` + `backend/`)
- `shared/src/types.ts`: `MapId` (`'snow_base'`), `MapAtmosphere` (`'snow_overcast'`), `MapZone` (`'radar' | 'helipad' | 'watchtower' | 'bunker' | 'bridge'`), 14 `snow_*` `MapMaterialId`.
- `shared/src/constants.ts`: `APP_VERSION = 'v1.6.0'`, `MAP_IDS` (`'snow_base'`), `SNOW_BASE_MAP_MATERIAL_IDS` → `MAP_MATERIAL_IDS`.
- `shared/src/maps/snowBaseMap.ts` (YENİ): 171 AABB (`SNOW_BASE_MAP_COLLIDERS`), 16 spawn (`SNOW_BASE_SPAWN_POINTS`), 25 devriye noktası (`SNOW_BASE_PATROL_WAYPOINTS`), `SNOW_BASE_MAP_BOUNDS`.
- `shared/src/maps/index.ts`: `MAP_REGISTRY.snow_base` kaydı + `MAP_REGISTRY.desert.name = 'TARİHİ KASABA'`.
- `backend/`: Harita doğrulama / bot navigasyonu yeni `snow_base` tanımıyla otomatik uyumlu (2.5D waypoint yüksekliği `0.0 / 0.04 / 1.2 / 3.2 m` doğrulaması).

### Frontend (`frontend/`)
- `frontend/src/game/TextureAtlas.ts`: 14 `snow_*` doku üretimi (`stylized` `128×128`/`64×64` + `classic` `32×32`) + §5.1 `generateStylizedTeamSkin` parlak orta-ton & geniş şerit güncellemesi.
- `frontend/src/game/CharacterRig.ts`: §5.2 `setVisualStyle` yükseltilmiş `rimEmissiveHex` / `emissiveIntensity` + `receiveShadow = false` (`castShadow = allowShadow` korunur, `classic` dokunulmaz).
- `frontend/src/game/MapBuilder.ts`: `FULL_HEIGHT_V_MATERIALS` & `NO_CAST_SHADOW_MATERIALS` eklemeleri, `getVertexAoProfile('snow_base')` (`0x3A4A5E`), §4.1 `buildSnowBaseDecor()` katmanı.
- `frontend/src/game/GameEngine.ts`: `snow_overcast` ışık/sis/tonlama profili (§4.2) + ayak sesi yüzey eşlemesi (§2).
- `frontend/src/data/maps.ts`, `frontend/src/data/gameModes.ts`, `frontend/src/pages/HomePage.tsx`: `TARİHİ KASABA` (`KASABA`), `KARLI ASKERİ ÜS` (`KARLI ÜS`), tüm aktif mod/harita kartlarında birleştirilmiş `Lobi Oluştur` + `Bot Maçı Başlat` CTA'ları.
- `frontend/public/snow-base-hero-bg.webp`: §4.3 kamera açısıyla kapak görseli.

### QA Kabul Kriterleri
1. `SNOW_BASE_MAP_COLLIDERS` üzerinde tüm ikili çiftlerde `aabbIntersects === false` (`0` çakışma), her kutuda `min < max`, tüm rampalarda `ΔY <= 0.32 m <= 0.36 m`.
2. 16 spawn noktasında `0` collider çakışması ve `Z ∈ [-35, +35]` savaş alanından `0` doğrudan LOS.
3. `snow_base` statik sahne `≤ 26` draw call, `60+ FPS`, `ref-snow-base.png` ile tüm ana yapılar (Kırmızı/Mavi üsler, orta Warren truss köprü + hendek, KB Radar kulesi + 2 konteyner, GB Helipad `H` + 3 yığılı konteyner, Batı Gözetleme kulesi + Catwalk + Karakol + çift merdiven, Doğu 7 odalı sığınak + dış sandıklar) eksiksiz eşleşir.
4. Tüm haritalarda `'stylized'` operatörler karanlık sığınak, sıcak kumtaşı ve parlak kar önünde yüksek kontrastla net seçilir (`receiveShadow === false`, `castShadow === effectiveShadows`); `'classic'` mod v1.4.0 ile %100 aynıdır.
5. `desert` haritası UI'da her yerde `TARİHİ KASABA` / `Tarihi Kasaba` (`KASABA`) görünür; Oyun Modları ve Haritalar sayfalarındaki tüm aktif kartların alt butonları birebir **Lobi Oluştur** + **Bot Maçı Başlat** olarak çalışır.
