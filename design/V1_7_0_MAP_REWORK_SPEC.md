# Breakshooter v1.7.0 — `105×130 m` Harita Yeniden Tasarım Şartnamesi (`desert` & `snow_base`)

Bu belge, Breakshooter `v1.7.0` sürümünde **Tarihi Kasaba (`mapId: 'desert'`)** ve **Karlı Askeri Üs (`mapId: 'snow_base'`)** haritalarının **`105.0 m × 130.0 m`** ölçeğine büyütülmesi, **çapraz köşe üsler (Kuzeybatı Kırmızı ↔ Güneydoğu Mavi) + derin L/S-kıvrımlı çıkış koridorları**, anında çatışmayı bitiren **~8–12 sn ilk temas temposu**, **pürüzsüz eğimli rampa sözleşmesi**, engelsiz helikopter iniş bölgeleri ve 2.5D bot navigasyonu için kesin teknik şartnamedir.

> **Kapsam & Regresyon Kuralı**:
> - `avm_food_court` ve `abandoned_port` AABB geometrisi korunur (yalnızca Liman helikopter iniş sekansı `V1_7_0_HELI_AND_CHARACTER_SPEC.md` ile güncellenir).
> - Tüm rampa basamakları `PLAYER_PHYSICS.maxStepHeight = 0.36 m` ve `NavGrid` `1.0 m` 2.5D ızgarasıyla (`maxStepUp: 0.36 m`, `maxStepDown: 0.45 m`, `HEADROOM: 1.78 m`) `%100` uyumludur.
> - Her iki haritada da **spawn-to-spawn LOS = 0** ve **arena-to-spawn LOS = 0** yapısal olarak garanti edilir.

---

## 1. Ortak `105×130 m` Harita Sözleşmesi (`MAP_REGISTRY` & `types.ts`)

### 1.1. Güncel Harita Metrikleri

| Parametre | `desert` (`TARİHİ KASABA`) | `snow_base` (`KARLI ASKERİ ÜS`) |
| :--- | :--- | :--- |
| **`id` / `name`** | `'desert'` / `'TARİHİ KASABA'` | `'snow_base'` / `'KARLI ASKERİ ÜS'` |
| **`atmosphere`** | `'desert_sun'` | `'snow_overcast'` |
| **`bounds`** | `X: [-52.5, +52.5]`, `Y: [0.0, 16.0]`, `Z: [-65.0, +65.0]` | `X: [-52.5, +52.5]`, `Y: [0.0, 22.0]`, `Z: [-65.0, +65.0]` |
| **`supportedFormats`** | `['4v4', '6v6']` (`LARGE_MAP_MATCH_FORMATS`) | `['4v4', '6v6']` (`LARGE_MAP_MATCH_FORMATS`) |
| **`defaultFormat` / `defaultEndCondition`** | `'4v4'` / `'kills_50'` | `'4v4'` / `'kills_50'` |
| **`spawnLines` (geriye dönük)** | `{ redMaxZ: -41.0, blueMinZ: 41.0 }` | `{ redMaxZ: -41.0, blueMinZ: 41.0 }` |
| **`spawnZones` *(Yeni opsiyonel alan)*** | `red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 }`<br>`blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 }` | `red: { minX: -52.5, maxX: -22.5, minZ: -65.0, maxZ: -41.0 }`<br>`blue: { minX: 22.5, maxX: 52.5, minZ: 41.0, maxZ: 65.0 }` |
| **`radarRangeMeters`** | **`36`** *(orta halka `18 m`, ızgara `8 m`)* | **`36`** *(orta halka `18 m`, ızgara `8 m`)* |
| **`cameraFarMeters`** | **`320`** | **`320`** |
| **`botVisionMultiplier`** | **`1.45`** | **`1.45`** |
| **Helipad Merkezleri** | `red: (-37.5, 0.0, -53.0)`<br>`blue: (+37.5, 0.0, +53.0)` | `red: (-37.5, 0.0, -53.0)`<br>`blue: (+37.5, 0.0, +53.0)` |
| **Helipad Engelsiz Hava Sütunu** | `22.0 × 16.4 m` · `Y: [0.05, 28.0]` | `24.0 × 18.0 m` · `Y: [0.05, 28.0]` |
| **İlk Temas Süresi (`5.5 m/sn`)** | `~8.7 – 11.4 sn` (Mid `9.8 sn`, A/B `8.8–10.8 sn`) | `~8.6 – 11.6 sn` (Köprü `9.5 sn`, Batı/Sığınak `8.8–11.2 sn`) |

> **Minimap (`MinimapRenderer.ts`) Notu**: `MapDefinition` içine opsiyonel `spawnZones?: Readonly<{ red: { minX: number; maxX: number; minZ: number; maxZ: number }; blue: { minX: number; maxX: number; minZ: number; maxZ: number } }>` alanı eklenir. `MinimapRenderer` eğer `mapDef.spawnZones` varsa Kırmızı (NW) ve Mavi (SE) köşe dikdörtgenlerini yarı saydam boyayıp kenar şeridi çizer; yoksa (`avm_food_court`, `abandoned_port`) mevcut tam-en `spawnLines` çizimini korur.

### 1.2. Gerçek Eğimli Rampa & Pürüzsüz 3D Yüzey Sözleşmesi (`SmoothRampSpec`)

v1.7.0'da rampa/yokuşlar hem **deterministik AABB fiziği** hem **pürüzsüz görsel eğim** birlikte sunacak şekilde ikili sözleşmeyle tanımlanır:

```ts
// shared/src/types.ts içine eklenecek yeni arayüz
export interface SmoothRampSpec {
  id: string;
  zone: MapZone;
  material: MapMaterialId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startY: number;
  endY: number;
  /** Eğimin yükseldiği eksen ve yön: startY -> endY */
  axis: 'x+' | 'x-' | 'z+' | 'z-';
  /** Bu rampayı fizikte temsil eden ardışık AABB collider id öneki (örn. 'a_ramp_n_') */
  colliderPrefix: string;
  /** Opsiyonel yan bordür/korkuluk yüksekliği (m, 0 ise çizilmez) */
  curbHeight?: number;
  curbMaterial?: MapMaterialId;
}
```

**Uygulama Kuralları (Backend & Frontend):**
1. **Fizik (`shared/` + `backend/`):** Her `SmoothRampSpec`, `colliders` dizisinde **`ΔY ∈ [0.20, 0.25] m`** (`≤ 0.36 m` `maxStepHeight`) ve **`ΔL = 1.0 m`** adım derinliğinde ardışık `category: 'ramp'` AABB kutularıyla temsil edilir.
   - `NavGrid` (`cellSize = 1.0 m`) her basamağı ayrı yürünür düğüm olarak görür; komşu düğüm farkı `≤ 0.25 m ≤ 0.36 m` olduğu için botlar rampalarda sıfır takılmayla iner/çıkar.
   - `GameEngine.updateFirstPersonCamera()` mevcut `smoothBaseY` yumuşatması (`|Δy| ≤ 0.38 m`, `exp(-18 * dt)`) basamak geçişini oyuncuya tamamen pürüzsüz yokuş gibi hissettirir.
2. **Görsel Katman (`frontend/src/game/MapBuilder.ts`):**
   - `mapDef.smoothRamps` tanımlıysa, `collider.id.startsWith(ramp.colliderPrefix)` eşleşen `ramp` AABB'lerinin tırtıklı basamak kutuları **görsel mesh'e eklenmez** (`skipVisualIds` kümesine alınır; fizik & minimap `colliders` dizisinden aynen okumaya devam eder!).
   - Onun yerine her `SmoothRampSpec` için **tek parça pürüzsüz eğimli prizma (wedge / inclined slab)** üretilir:
     - Alt taban `Y = min(startY, endY)` (veya `0.0`), üst yürüme yüzeyi düzlemi `y(t) = startY + (endY - startY) * t` (`t ∈ [0, 1]`, yüksek ucunda `endY`, alçak ucunda `startY + 0.02` ile zemine sıfır dikişsiz birleşir).
     - Üst yüz normali gerçek eğim normalidir (`normalize(0, L, -(endY - startY))` vb.) → Güneş ışığı ve gölgeler rampa üzerinde gerçek eğim açısıyla kırılır!
     - UV koordinatları eğimli yüzey uzunluğu `sqrt(L² + ΔH²)` boyunca `TILE_METERS = 2.0` ölçeğinde akar; hem `stylized` (Vertex AO + gölge) hem `classic` modda pürüzsüz eğimli yüzey çizilir.
     - `curbHeight > 0` ise iki kenara `0.18 m` kalınlığında eğimi takip eden yan bordür şeridi eklenir.

### 1.3. Ortak Helikopter İniş Slotları (`desert` & `snow_base`)

Her iki `105×130 m` haritada da Kırmızı (NW) ve Mavi (SE) üs avluları birebir aynı merkezde ve aynı 8+8 harici halat slotu (`x_local = ±2.35 m`, `z_local ∈ {-3.9, -1.3, +1.3, +3.9}`, `red yaw = -π/2`, `blue yaw = +π/2`) ile konumlanır:

| Slot | Kırmızı (`NW`, `pad: -37.5, -53.0`) `(x, y, z)` | `yaw` | Mavi (`SE`, `pad: +37.5, +53.0`) `(x, y, z)` | `yaw` |
| :---: | :---: | :---: | :---: | :---: |
| `0` (`heli_1`) | `(-33.60, 0.0, -50.65)` | `-2.356` | `(+33.60, 0.0, +50.65)` | `+0.785` |
| `1` (`heli_2`) | `(-36.20, 0.0, -50.65)` | `-2.356` | `(+36.20, 0.0, +50.65)` | `+0.785` |
| `2` (`heli_3`) | `(-38.80, 0.0, -50.65)` | `-2.356` | `(+38.80, 0.0, +50.65)` | `+0.785` |
| `3` (`heli_4`) | `(-41.40, 0.0, -50.65)` | `-2.356` | `(+41.40, 0.0, +50.65)` | `+0.785` |
| `4` (`heli_5`) | `(-33.60, 0.0, -55.35)` | `-2.356` | `(+33.60, 0.0, +55.35)` | `+0.785` |
| `5` (`heli_6`) | `(-36.20, 0.0, -55.35)` | `-2.356` | `(+36.20, 0.0, +55.35)` | `+0.785` |
| `6` (`heli_7`) | `(-38.80, 0.0, -55.35)` | `-2.356` | `(+38.80, 0.0, +55.35)` | `+0.785` |
| `7` (`heli_8`) | `(-41.40, 0.0, -55.35)` | `-2.356` | `(+41.40, 0.0, +55.35)` | `+0.785` |

> **Doğrulama**: Tüm 8+8 slotun duvarlara en yakın mesafesi `>= 6.1 m`, komşu slot mesafesi `>= 2.60 m`, üst hava sütunu `Y ∈ [0.05, 28.0 m]` `%100` engelsizdir.

---

## 2. HARİTA 1 — TARİHİ KASABA (`desert`, `105.0 m × 130.0 m`)

### 2.1. Bölge & Hat Mimarisi (Dust 2 / Mirage İlhamlı + 180° Rekabetçi Adalet)

```text
         X = -52.5                   X = 0                   X = +52.5
Z = -65  +------------------+------------------------+----------------+
         |  KIRMIZI ÜS (NW) |  S-Baffle  | Kuzey Bağlantı Koridoru    |
         |  Helipad(-37,-53)|  [Çıkış 2] | (Evler · Kemer · Siperler) |
Z = -41  +----[Çıkış 1]-----+------------+----------------------------+
         |  L-Baffle |      |   Kuzey Kemerli Alt Geçit (Z:-29..-23)  |
         |  A Uzun   |      +----+-------------------+----+-----------+
         |  Çarşı    |  A   |    |    Mid S-Baffle   |    |  Kuzey B  |
         |  & Rampa  | Pazar|Shrt|  Çift Kapı (Z:0)  |Shrt|  Kıvrımlı |
Z =   0  | [2.Kat A] | Avlu |2.4m|  (Mid Doors 3.2m) |2.4m|  Bedesten |
         |  Y=3.0m   | (A)  |    |    Mid S-Baffle   |    |  4 İç Oda |
         |  & Rampa  |      +----+-------------------+----+  & Tünel  |
         |  A Güney  |      |   Güney Kemerli Alt Geçit (Z:+23..+29)  |
Z = +41  +------------------+------------+-----[Çıkış 1]--------------+
         | Güney Bağlantı Koridoru       | S-Baffle | MAVİ ÜS (SE)    |
         | (Evler · Kemer · Siperler)    | [Çıkış 2]| Helipad(+37,+53)|
Z = +65  +-------------------------------+----------+-----------------+
```

**Simetri & Adalet Modeli:**
- **Üsler, Helipadler, L/S-çıkış koridorları, Kuzey/Güney bağlantı sokakları ve tüm Mid bölgesi (`X ∈ [-20, +20]`):** `%100` **180° dönel simetrik** `(x, z) ↔ (-x, -z)`.
- **Batı Kanat (`site_a`, `X ∈ [-52.5, -20.0], Z ∈ [-34, +34]`):** Uzun Çarşı + 2 pürüzsüz eğimli taş rampa (`ΔY = 0.25 m × 12 = 3.00 m`) → yükseltilmiş `10×24 m` kemerli A Terası + güneşli pazar siperleri (kendi içinde Z-simetrik → iki takım için eşit erişim).
- **Doğu Kanat (`site_b`, `X ∈ [+20.0, +52.5], Z ∈ [-34, +34]`):** Dar kıvrımlı taş tüneller + üstü kapalı 4 iç odalı + ortası açık ışıklıklı Taş Bedesten CQB kompleksi (kendi içinde Z-simetrik).

### 2.2. `DESERT_SMOOTH_RAMPS` (`SmoothRampSpec[]`, 6 Eğimli Rampa)

| ID | Bölge | Materyal | `X` | `Z` | `Y` (`start→end`) | `axis` | Basamaklar (`ΔY × N`) | `curbHeight` |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `desert_ramp_a_n` | `site_a` | `desert_stone_stair` | `[-51.5, -47.5]` | `[-24.0, -12.0]` | `0.0 → 3.00` | `'z+'` | `0.25 m × 12` (`a_ramp_n_`) | `0.35` (`desert_sandstone_trim`) |
| `desert_ramp_a_s` | `site_a` | `desert_stone_stair` | `[-51.5, -47.5]` | `[+12.0, +24.0]` | `0.0 → 3.00` | `'z-'` | `0.25 m × 12` (`a_ramp_s_`) | `0.35` (`desert_sandstone_trim`) |
| `desert_ramp_short_wn` | `mid` | `desert_stone_stair` | `[-16.8, -13.8]` | `[-21.0, -9.0]` | `0.0 → 2.40` | `'z+'` | `0.20 m × 12` (`mid_sw_rn_`) | `0.28` (`desert_sandstone_trim`) |
| `desert_ramp_short_ws` | `mid` | `desert_stone_stair` | `[-16.8, -13.8]` | `[+9.0, +21.0]` | `0.0 → 2.40` | `'z-'` | `0.20 m × 12` (`mid_sw_rs_`) | `0.28` (`desert_sandstone_trim`) |
| `desert_ramp_short_en` | `mid` | `desert_stone_stair` | `[+13.8, +16.8]` | `[-21.0, -9.0]` | `0.0 → 2.40` | `'z+'` | `0.20 m × 12` (`mid_se_rn_`) | `0.28` (`desert_sandstone_trim`) |
| `desert_ramp_short_es` | `mid` | `desert_stone_stair` | `[+13.8, +16.8]` | `[+9.0, +21.0]` | `0.0 → 2.40` | `'z-'` | `0.20 m × 12` (`mid_se_rs_`) | `0.28` (`desert_sandstone_trim`) |

### 2.3. `DESERT_MAP_COLLIDERS` — Kesin Ayrık AABB Mimarisi (`257` Kutu, `0` Çakışma)

> **Not**: Tabloda `⇄ 180°` işaretli her satır için ikinci kutu `(-maxX, -minX, minY, maxY, -maxZ, -minZ)` dönüşümüyle üretilir (`_n`/`_red` → `_s`/`_blue`, `desert_spawn_red` → `desert_spawn_blue`). `⇄ Z` işaretli satırlarda ikinci kutu `(minX, maxX, minY, maxY, -maxZ, -minZ)` ile üretilir.

#### A. Dış Kabuk (`5` Kutu)

| ID | Bölge | Kategori | Materyal | `minX..maxX` | `minY..maxY` | `minZ..maxZ` |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `desert_shell_floor` | `shell` | `floor` | `desert_sand_cobble` | `-53.5..53.5` | `-0.6..0.0` | `-66.0..66.0` |
| `desert_shell_wall_w` | `shell` | `wall` | `desert_fortress_wall` | `-53.5..-52.5` | `0.0..6.2` | `-65.0..65.0` |
| `desert_shell_wall_e` | `shell` | `wall` | `desert_fortress_wall` | `52.5..53.5` | `0.0..6.2` | `-65.0..65.0` |
| `desert_shell_wall_n` | `shell` | `wall` | `desert_fortress_wall` | `-53.5..53.5` | `0.0..6.2` | `-66.0..-65.0` |
| `desert_shell_wall_s` | `shell` | `wall` | `desert_fortress_wall` | `-53.5..53.5` | `0.0..6.2` | `65.0..66.0` |

#### B. Çapraz Köşe Üsler & Derin L/S-Kıvrımlı Çıkışlar (`15 × 2 = 30` Kutu, `⇄ 180°`)

| ID (`_red` / `_blue`) | Kategori | Materyal | `minX..maxX` (`red`) | `minY..maxY` | `minZ..maxZ` (`red`) | Rol |
| :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| `base_banner_n` ⇄ 180° | `wall` | `desert_spawn_red` | `-52.5..-22.5` | `0.0..5.6` | `-65.0..-64.4` | Üs arka takım şeridi |
| `base_banner_w` ⇄ 180° | `wall` | `desert_spawn_red` | `-52.5..-51.9` | `0.0..5.6` | `-64.4..-41.0` | Üs yan takım şeridi |
| `base_s_wall_w` ⇄ 180° | `wall` | `desert_fortress_wall` | `-51.9..-45.2` | `0.0..5.6` | `-42.2..-41.0` | A/B kapısı dış duvarı |
| `base_s_arch` ⇄ 180° | `wall` | `desert_arch_stone` | `-45.2..-40.8` | `3.6..5.6` | `-42.2..-41.0` | 4.4 m çıkış kemeri |
| `base_s_wall_e` ⇄ 180° | `wall` | `desert_fortress_wall` | `-40.8..-22.5` | `0.0..5.6` | `-42.2..-41.0` | Üs güney duvarı |
| `base_e_wall_n` ⇄ 180° | `wall` | `desert_fortress_wall` | `-23.7..-22.5` | `0.0..5.6` | `-64.4..-56.2` | Mid/B kapısı kuzey duvarı |
| `base_e_arch` ⇄ 180° | `wall` | `desert_arch_stone` | `-23.7..-22.5` | `3.6..5.6` | `-56.2..-51.8` | 4.4 m doğu çıkış kemeri |
| `base_e_wall_s` ⇄ 180° | `wall` | `desert_fortress_wall` | `-23.7..-22.5` | `0.0..5.6` | `-51.8..-42.2` | Üs doğu duvarı |
| `base_l_baffle_s` ⇄ 180° | `wall` | `desert_sandstone_wall` | `-47.5..-36.5` | `0.0..5.0` | `-37.2..-36.0` | L-kıvrım ön anti-LOS kalkanı |
| `base_l_wing_s` ⇄ 180° | `wall` | `desert_sandstone_wall` | `-32.5..-31.3` | `0.0..4.8` | `-41.0..-34.2` | Dar 4.0 m doğu kolu kanadı |
| `base_s_baffle_e` ⇄ 180° | `wall` | `desert_sandstone_wall` | `-18.5..-17.3` | `0.0..5.2` | `-60.2..-47.0` | S-kıvrım doğu anti-LOS kalkanı |
| `base_s_wing_e` ⇄ 180° | `wall` | `desert_sandstone_wall` | `-17.3..-10.5` | `0.0..4.8` | `-48.2..-47.0` | S-kıvrım güney yönlendirme |
| `base_corner_tower` ⇄ 180° | `pillar` | `desert_fortress_wall` | `-51.9..-48.5` | `0.0..7.6` | `-64.4..-61.0` | Köşe gözetleme burcu |
| `base_crate_sw` ⇄ 180° | `cover_med` | `desert_wood_crate` | `-50.8..-48.8` | `0.0..1.35` | `-44.6..-43.0` | Avlu içi kapı siperi |
| `base_crate_ne` ⇄ 180° | `cover_med` | `desert_wood_crate` | `-26.4..-24.6` | `0.0..1.35` | `-63.6..-61.6` | Avlu içi doğu siperi |

#### C. Kuzey & Güney Bağlantı Koridorları (`10 × 2 = 20` Kutu, `⇄ 180°`)

| ID (`_n` / `_s`) | Bölge | Kategori | Materyal | `minX..maxX` (`_n`) | `minY..maxY` | `minZ..maxZ` (`_n`) |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `conn_house_w` ⇄ 180° | `mid` | `wall` | `desert_sandstone_wall` | `-12.0..-2.0` | `0.0..5.2` | `-60.5..-53.5` |
| `conn_house_w_roof` ⇄ 180° | `mid` | `ceiling` | `desert_terracotta_roof` | `-12.4..-1.6` | `5.2..5.8` | `-60.9..-53.1` |
| `conn_house_e` ⇄ 180° | `mid` | `wall` | `desert_timber_wall` | `6.0..18.0` | `0.0..5.2` | `-59.0..-50.0` |
| `conn_house_e_roof` ⇄ 180° | `mid` | `ceiling` | `desert_terracotta_roof` | `5.6..18.4` | `5.2..5.8` | `-59.4..-49.6` |
| `conn_baffle_far` ⇄ 180° | `site_b` | `wall` | `desert_sandstone_wall` | `25.0..37.0` | `0.0..5.0` | `-58.2..-57.0` |
| `conn_corner_keep` ⇄ 180° | `site_b` | `wall` | `desert_fortress_wall` | `43.0..52.5` | `0.0..5.6` | `-65.0..-53.0` |
| `conn_mid_div` ⇄ 180° | `mid` | `wall` | `desert_sandstone_wall` | `-10.5..4.5` | `0.0..4.8` | `-43.2..-42.0` |
| `conn_arch_b` ⇄ 180° | `site_b` | `wall` | `desert_arch_stone` | `37.0..43.0` | `3.6..5.0` | `-58.2..-57.0` |
| `conn_crate_mid` ⇄ 180° | `mid` | `cover_med` | `desert_wood_crate` | `-1.5..1.5` | `0.0..1.35` | `-49.5..-47.8` |
| `conn_sandbag_e` ⇄ 180° | `site_b` | `cover_low` | `desert_sandbag` | `21.5..24.5` | `0.0..0.90` | `-45.0..-44.0` |

#### D. Batı A Bölgesi — Uzun Çarşı, Yükseltilmiş A Terası & 2 Eğimli Rampa (`58` Kutu)

- **Yükseltilmiş A Platformu (`18` kutu):**
  - `a_terrace_deck` (`catwalk`, `desert_stone_floor`): `X[-52.5, -42.5]`, `Y[2.75, 3.00]`, `Z[-12.0, 12.0]`
  - `a_terrace_roof` (`ceiling`, `desert_terracotta_roof`): `X[-52.5, -42.3]`, `Y[6.20, 6.70]`, `Z[-12.2, 12.2]`
  - Alt kemer ayakları (`pillar`, `desert_sandstone_trim`, `X[-43.7, -42.5]`, `Y[0.0, 2.75]`): `Z[-12.0,-10.6]`, `[-4.6,-3.2]`, `[3.2,4.6]`, `[10.6,12.0]` (`4` kutu)
  - Üst korkuluklar (`cover_med`, `desert_sandstone_trim`, `X[-43.1, -42.5]`, `Y[3.00, 3.92]`): `Z[-12.0,-7.5]`, `[-3.2,3.2]`, `[7.5,12.0]` (`3` kutu)
  - Kuzey/Güney teras uç duvarları (`cover_med`, `desert_sandstone_trim`, `X[-47.5, -43.1]`, `Y[3.00, 3.92]`): `Z[-12.0,-11.4]`, `[11.4,12.0]` (`2` kutu)
  - Üst kemer sütunları (`pillar`, `desert_arch_stone`, `X[-43.3, -42.5]`, `Y[3.92, 6.20]`): `Z[-11.8,-10.8]`, `[-3.2,-2.2]`, `[2.2,3.2]`, `[10.8,11.8]` (`4` kutu)
  - Teras üzeri ahşap sandık siperi (`cover_low`, `desert_wood_crate`, `X[-49.0, -47.2]`, `Y[3.00, 3.90]`): `Z[-1.0, 1.0]` (`1` kutu)
  - Revak altı destek sandıkları (`cover_med`, `desert_wood_crate`, `X[-49.8, -48.0]`, `Y[0.0, 1.30]`): `Z[-6.5,-5.0]`, `[5.0,6.5]` (`2` kutu)
- **Kuzey & Güney Pürüzsüz A Rampaları (`24` basamak + `2` bordür = `26` kutu):**
  - `a_ramp_n_01..12` (`ramp`, `desert_stone_stair`): `i = 1..12` → `X[-51.5, -47.5]`, `Y[0.0, 0.25*i]`, `Z[-25.0+i, -24.0+i]`
  - `a_ramp_s_01..12` (`ramp`, `desert_stone_stair`): `i = 1..12` → `X[-51.5, -47.5]`, `Y[0.0, 0.25*i]`, `Z[24.0-i, 25.0-i]`
  - `a_ramp_curb_n` / `_s` (`wall`, `desert_sandstone_trim`): `X[-47.5, -46.9]`, `Y[0.0, 1.45]`, `Z[-19.0, -12.0]` ⇄ Z
- **Uzun Çarşı Dükkan Blokları & Pazar Avlusu Siperleri (`14` kutu, Z-simetrik):**
  - `a_shop_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[-40.5, -33.5]`, `Y[0.0, 4.8]`, `Z[-29.5, -24.5]`
  - `a_shop_roof_n` ⇄ Z (`ceiling`, `desert_terracotta_roof`): `X[-40.9, -33.1]`, `Y[4.8, 5.3]`, `Z[-29.9, -24.1]`
  - `a_stall_w_n` ⇄ Z (`cover_med`, `desert_sandstone_trim`): `X[-32.0, -25.2]`, `Y[0.0, 1.35]`, `Z[-16.6, -15.6]`
  - `a_pillar_n` ⇄ Z (`pillar`, `desert_arch_stone`): `X[-36.6, -35.0]`, `Y[0.0, 4.2]`, `Z[-10.8, -9.2]`
  - `a_sandbag_out_n` ⇄ Z (`cover_low`, `desert_sandbag`): `X[-39.8, -36.8]`, `Y[0.0, 0.90]`, `Z[-6.5, -5.5]`
  - `a_sandbag_in_n` ⇄ Z (`cover_low`, `desert_sandbag`): `X[-26.5, -23.5]`, `Y[0.0, 0.90]`, `Z[-8.2, -7.2]`
  - `a_plaza_crate_main` (`cover_med`, `desert_wood_crate`): `X[-32.2, -30.0]`, `Y[0.0, 1.45]`, `Z[-1.2, 1.2]`
  - `a_plaza_crate_step` (`cover_low`, `desert_wood_crate`): `X[-30.0, -28.4]`, `Y[0.0, 0.90]`, `Z[-1.0, 1.0]`

#### E. Orta Hat — Çift Kapı + İki Eğimli Catwalk/Short + Kemerli Alt Geçitler (`90` Kutu, `%100` 180° Simetrik)

- **A↔Mid ve Mid↔B Bölme Binaları & Kemerleri (`14` kutu):**
  - `mid_div_w_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[-20.0, -16.8]`, `Y[0.0, 5.2]`, `Z[-22.0, -9.0]` (ve doğu ikizi `mid_div_e_n/s` `X[16.8, 20.0]`, `desert_timber_wall` → `4` kutu)
  - Çatıları (`ceiling`, `desert_terracotta_roof`, `Y[5.2, 5.8]` → `4` kutu)
  - Merkez kemer ayakları (`pillar`, `desert_arch_stone`, `Y[0.0, 3.6]`): `X[-20.0,-16.8]` & `X[16.8,20.0]`, `Z[-9.0,-4.2]` ve `[4.2,9.0]` (`4` kutu)
  - Merkez kemer lentoları (`wall`, `desert_arch_stone`, `Y[3.6, 5.2]`): `X[-20.0,-16.8]` & `X[16.8,20.0]`, `Z[-4.2, 4.2]` (`2` kutu)
- **Batı & Doğu Eğimli Short / Catwalk (`2` platform + `4` korkuluk + `48` rampa basamağı = `54` kutu):**
  - `mid_short_w_deck` (`catwalk`, `desert_stone_floor`): `X[-16.8, -13.6]`, `Y[2.15, 2.40]`, `Z[-9.0, 9.0]` (ve doğu ikizi `mid_short_e_deck` `X[13.6, 16.8]`)
  - Korkuluklar (`cover_med`, `desert_sandstone_trim`, `Y[2.40, 3.28]`): `X[-14.1, -13.6]` & `X[13.6, 14.1]`, `Z[-9.0,-2.4]` ve `[2.4,9.0]` (`4` kutu)
  - 4 Rampa (her biri `12` adım × `ΔY = 0.20 m`, `ΔL = 1.0 m`):
    - `mid_sw_rn_01..12`: `X[-16.8, -13.8]`, `Y[0.0, 0.20*i]`, `Z[-22.0+i, -21.0+i]`
    - `mid_sw_rs_01..12`: `X[-16.8, -13.8]`, `Y[0.0, 0.20*i]`, `Z[21.0-i, 22.0-i]`
    - `mid_se_rn_01..12` & `mid_se_rs_01..12`: `X[13.8, 16.8]` aynı Z aralıkları!
- **Orta Çift Kapılı Görüş Kırıcı Meydan (`10` kutu):**
  - `mid_door_w` (`wall`, `desert_arch_stone`): `X[-11.2, -1.6]`, `Y[0.0, 4.8]`, `Z[-0.8, 0.8]`
  - `mid_door_e` (`wall`, `desert_arch_stone`): `X[1.6, 11.2]`, `Y[0.0, 4.8]`, `Z[-0.8, 0.8]`
  - `mid_door_lintel` (`wall`, `desert_arch_stone`): `X[-1.6, 1.6]`, `Y[3.2, 4.8]`, `Z[-0.8, 0.8]` *(Merkez `3.2 m` Çift Kapı aralığı!)*
  - `mid_baffle_n` ⇄ 180° (`wall`, `desert_sandstone_wall`): `X[-6.5, 2.5]`, `Y[0.0, 4.4]`, `Z[-12.2, -11.0]`
  - `mid_crate_w_n` ⇄ 180° (`cover_med`, `desert_wood_crate`): `X[-8.2, -6.4]`, `Y[0.0, 1.35]`, `Z[-6.8, -5.4]`
  - `mid_sandbag_e_n` ⇄ 180° (`cover_low`, `desert_sandbag`): `X[5.2, 8.2]`, `Y[0.0, 0.90]`, `Z[-7.0, -6.0]`
  - `mid_pillar_c_n` (`pillar`, `desert_sandstone_trim`): `X[-0.8, 0.8]`, `Y[0.0, 1.10]`, `Z[-18.0, -16.8]` *(kuzey/güney düşük taş çeşme/siper ⇄ 180° → `2` kutu — toplam 11 kutu)*
- **Kuzey & Güney Kemerli Alt Geçitler (`11` kutu yerine `5 × 2 = 10` kutu, `⇄ 180°`):**
  - `underpass_in_w_n` ⇄ 180° (`wall`, `desert_sandstone_wall`): `X[-16.8, -2.5]`, `Y[0.0, 3.2]`, `Z[-24.3, -23.5]`
  - `underpass_in_e_n` ⇄ 180° (`wall`, `desert_sandstone_wall`): `X[2.5, 16.8]`, `Y[0.0, 3.2]`, `Z[-24.3, -23.5]`
  - `underpass_out_w_n` ⇄ 180° (`wall`, `desert_sandstone_wall`): `X[-16.8, -2.5]`, `Y[0.0, 3.2]`, `Z[-29.0, -28.2]`
  - `underpass_out_e_n` ⇄ 180° (`wall`, `desert_sandstone_wall`): `X[2.5, 16.8]`, `Y[0.0, 3.2]`, `Z[-29.0, -28.2]`
  - `underpass_roof_n` ⇄ 180° (`ceiling`, `desert_arch_stone`): `X[-16.8, 16.8]`, `Y[3.2, 3.9]`, `Z[-29.0, -23.5]`

#### F. Doğu B Bölgesi — 4 Odalı Taş Bedesten & Dar Kıvrımlı Tüneller (`53` Kutu, Z-simetrik)

- **4 İç Odalı Kapalı Taş Bedesten (`X[24.0, 44.0], Z[-14.0, +14.0]`, `33` kutu):**
  - Kuzey & Güney dış duvarlar (`Z[-14.0,-13.2]` ⇄ Z): `X[24.0, 32.4]`, `X[35.6, 44.0]` (`Y[0.0, 4.2]`) + kapı lentosu `X[32.4, 35.6]` (`Y[2.8, 4.2]`) (`6` kutu)
  - Batı & Doğu dış duvarlar (`X[24.0, 24.8]` & `X[43.2, 44.0]`): `Z[-13.2,-1.6]` & `[1.6,13.2]` (`Y[0.0, 4.2]`, kapı `3.2 m`) + kapı lentosu `Z[-1.6, 1.6]` (`Y[2.8, 4.2]`) (`6` kutu)
  - 4 Odalı İç Bölme Duvarları (`0.7 m` kalın, `Y[0.0, 4.2]`):
    - Enine bölmeler (`Z[-5.2, -4.5]` ⇄ Z): `X[24.8, 28.4]`, `X[31.4, 36.6]`, `X[39.6, 43.2]` (`6` kutu — her odada `3.0 m` geçit!)
    - Boyuna bölmeler (`X[33.6, 34.4]`): `Z[-13.2, -9.2]` ve `Z[9.2, 13.2]` (`2` kutu — kuzey ve güney 2'şer odayı ayırır, `4.0 m` iç geçit!)
  - Bedesten Çatısı (ortada `X[30.5, 37.5] × Z[-4.5, +4.5]` açık gökyüzü ışıklığı bırakan 4 çevre tavan şeridi, `Y[4.2, 4.8]`, `desert_terracotta_roof`): Kuzey `Z[-14.4,-4.5]`, Güney `Z[4.5,14.4]`, Batı `X[23.6,30.5], Z[-4.5,4.5]`, Doğu `X[37.5,44.4], Z[-4.5,4.5]` (`4` kutu)
  - Bedesten İç Siperleri (`9` kutu): Merkez sandık adası `X[33.0, 35.0], Y[0.0, 1.40], Z[-1.0, 1.0]`, 4 oda köşe sandığı (`X[26.2,27.8]` & `X[40.2,41.8]`, `Z[±9.8..±11.2]`), 2 kum torbası (`X[29.4,32.2], Z[±2.8..±3.6]` ⇄ 180°), 2 doğu yan sokak sandığı (`X[46.5,48.2], Z[±5.0..±6.6]`).
- **Kuzey & Güney Dar Kıvrımlı Taş Tüneller (`Z[-32.0,-16.0]` ⇄ Z, `20` kutu):**
  - `b_tun_house_w_n` ⇄ Z (`wall`, `desert_timber_wall`): `X[22.0, 29.0]`, `Y[0.0, 4.6]`, `Z[-28.0, -18.5]`
  - `b_tun_house_w_rf_n` ⇄ Z (`ceiling`, `desert_terracotta_roof`): `X[21.6, 29.4]`, `Y[4.6, 5.1]`, `Z[-28.4, -18.1]`
  - `b_tun_house_e_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[35.0, 44.0]`, `Y[0.0, 4.8]`, `Z[-29.0, -19.0]`
  - `b_tun_house_e_rf_n` ⇄ Z (`ceiling`, `desert_terracotta_roof`): `X[34.6, 44.4]`, `Y[4.8, 5.3]`, `Z[-29.4, -18.6]`
  - `b_tun_roof_n` ⇄ Z (`ceiling`, `desert_arch_stone`): `X[29.0, 35.0]`, `Y[3.2, 3.9]`, `Z[-27.0, -20.0]` *(Üstü kapalı dar `6.0 m` taş tünel!)*
  - `b_tun_kink_w_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[29.0, 31.8]`, `Y[0.0, 3.2]`, `Z[-25.5, -24.7]` *(Tünel içi Z-kıvrım duvarı — `3.2 m` keskin S-geçit!)*
  - `b_tun_kink_e_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[32.2, 35.0]`, `Y[0.0, 3.2]`, `Z[-21.8, -21.0]` *(Tünel içi ikinci S-kıvrım — tek çizgi LOS = 0!)*
  - `b_alley_alcove_n` ⇄ Z (`wall`, `desert_sandstone_wall`): `X[48.5, 52.5]`, `Y[0.0, 4.4]`, `Z[-24.0, -20.0]` *(Doğu arka sokak girintisi)*
  - `b_alley_crate_n` ⇄ Z (`cover_med`, `desert_wood_crate`): `X[22.2, 23.8]`, `Y[0.0, 1.35]`, `Z[-16.4, -15.0]`
  - `b_alley_sandbag_n` ⇄ Z (`cover_low`, `desert_sandbag`): `X[31.0, 33.8]`, `Y[0.0, 0.90]`, `Z[-31.2, -30.2]`

### 2.4. `DESERT_SPAWN_POINTS` (`16` Doğuş Noktası — Çapraz Köşe, `0` Arena LOS)

| Kırmızı (`NW`, `yaw = -2.356`) | `(x, y, z)` | Mavi (`SE`, `yaw = +0.785`) | `(x, y, z)` |
| :--- | :---: | :--- | :---: |
| `red_1` | `(-46.5, 0.0, -61.8)` | `blue_1` | `(+46.5, 0.0, +61.8)` |
| `red_2` | `(-40.0, 0.0, -61.8)` | `blue_2` | `(+40.0, 0.0, +61.8)` |
| `red_3` | `(-33.5, 0.0, -61.8)` | `blue_3` | `(+33.5, 0.0, +61.8)` |
| `red_4` | `(-27.5, 0.0, -59.0)` | `blue_4` | `(+27.5, 0.0, +59.0)` |
| `red_5` | `(-49.0, 0.0, -55.5)` | `blue_5` | `(+49.0, 0.0, +55.5)` |
| `red_6` | `(-49.0, 0.0, -49.0)` | `blue_6` | `(+49.0, 0.0, +49.0)` |
| `red_7` | `(-36.5, 0.0, -45.5)` | `blue_7` | `(+36.5, 0.0, +45.5)` |
| `red_8` | `(-27.5, 0.0, -46.0)` | `blue_8` | `(+27.5, 0.0, +46.0)` |

### 2.5. `DESERT_PATROL_WAYPOINTS` (`48` 2.5D Nokta) & `DESERT_FUTURE_OBJECTIVES`

- **Üs Çıkışları (`base`, 8):** `(-43.0, 0, -39.2)`, `(-49.5, 0, -35.0)`, `(-20.5, 0, -54.0)`, `(-14.0, 0, -62.2)` ⇄ 180° (`+43.0, +39.2`, `+49.5, +35.0`, `+20.5, +54.0`, `+14.0, +62.2`).
- **Kuzey/Güney Bağlantı (`conn`, 6):** `(2.0, 0, -55.0)`, `(22.0, 0, -52.0)`, `(39.5, 0, -52.0)` ⇄ 180°.
- **Batı A & Teras (`site_a` / `terrace`, 12):** `(-49.5, 0, -26.0)`, `(-49.5, 3.0, -9.0)`, `(-46.5, 3.0, 0.0)`, `(-49.5, 3.0, 9.0)`, `(-49.5, 0, 26.0)`, `(-46.5, 0, 0.0)`, `(-35.5, 0, -18.0)`, `(-35.5, 0, 18.0)`, `(-26.5, 0, -11.5)`, `(-26.5, 0, 11.5)`, `(-25.5, 0, 0.0)`, `(-36.5, 0, 0.0)`.
- **Mid, Short & Alt Geçit (`mid`, 12):** `(-15.2, 2.4, -6.0)`, `(-15.2, 2.4, 6.0)`, `(15.2, 2.4, -6.0)`, `(15.2, 2.4, 6.0)`, `(-10.0, 0, -26.2)`, `(0.0, 0, -26.2)`, `(10.0, 0, -26.2)`, `(-10.0, 0, 26.2)`, `(0.0, 0, 26.2)`, `(10.0, 0, 26.2)`, `(0.0, 0, -5.5)`, `(0.0, 0, 5.5)`.
- **Doğu B Bedesten & Tüneller (`site_b`, 10):** `(32.0, 0, -33.0)`, `(32.0, 0, -23.5)`, `(32.0, 0, -16.5)`, `(29.5, 0, -8.5)`, `(38.5, 0, -8.5)`, `(29.5, 0, 8.5)`, `(38.5, 0, 8.5)`, `(47.5, 0, 0.0)`, `(32.0, 0, 23.5)`, `(32.0, 0, 33.0)`.
- **`DESERT_FUTURE_OBJECTIVES` (Güncel `105×130 m` koordinatları):**
  - `ctf.flagRed`: `(-37.5, 0.0, -53.0, r: 2.0)` · `ctf.flagBlue`: `(+37.5, 0.0, +53.0, r: 2.0)`
  - `ctf.escapeNorth`: `(0.0, 0.0, -26.2, w: 3.9, l: 33.6)` · `ctf.escapeSouth`: `(0.0, 0.0, +26.2, w: 3.9, l: 33.6)`
  - `snd.bombA`: `(-31.0, 0.0, 0.0, r: 4.8)` · `snd.bombB`: `(+34.0, 0.0, 0.0, r: 4.5)` (`attackerTeam: 'red'`, `defenderTeam: 'blue'`).

### 2.6. `desert` Atmosfer, Materyal ve Dekor Güncellemesi (`105×130 m`)
- **Materyaller:** Mevcut `13` `desert_*` materyali aynen korunur (yeni materyal ID gerekmez).
- **Atmosfer (`desert_sun`, `GameEngine.ts`):**
  - `fog`: `stylized: Fog(0xe6d3b3, 68, 245)`, `classic: Fog(0xe2cfaf, 76, 260)`.
  - `dirKeyLight` gölge kamerası `105×130 m` haritayı tam kaplayacak şekilde genişletilir: `left: -66, right: 66, top: 76, bottom: -76, near: 10, far: 225`, `position: (-46, 72, 38)`.
  - Gökyüzü kubbesi (`desert_decor_sky_dome`): yarıçap `r = 118` (`depthTest: false, renderOrder: -1000`).
- **`MapBuilder` Dekor Katmanı (`appendDesertDecorMeshes`, `<= 10` mesh):**
  - Harita dışı kum tepeleri ve sur silueti `X = ±52.5, Z = ±65.0` dışına taşınır.
  - A Terası (`X = -42.5`), Mid Çift Kapı (`Z = 0`), Short köprüleri (`X = ±15.2`) ve Bedesten ışıklığı çevresine kemer kavisleri, ahşap kirişler, terakota kornişler, sarkıtılmış kilimler ve 10 palmiye ağacı yerleştirilir.
  - **Hero Kapak Kamerası (`DESERT_HERO_SHOT_PRESET`):** `position: (-22.0, 5.2, -19.5)`, `lookAt: (-36.0, 2.8, +2.0)`, `far: 320` (A 2. kat kemerli teras, eğimli taş rampa, güneşli pazar ve Mid kemeri tek karede).

---

## 3. HARİTA 2 — KARLI ASKERİ ÜS (`snow_base`, `105.0 m × 130.0 m`)

### 3.1. Bölge & Hat Mimarisi (İkonik Yapılar + Çapraz Köşe Üsler + Geçilebilir Köprü Altı Hendek)

```text
         X = -52.5                   X = 0                   X = +52.5
Z = -65  +------------------+------------------------+----------------+
         |  KIRMIZI ÜS (NW) |  S-Baffle | Kuzeydoğu Cephane & Kar Yolu|
         |  Helipad(-37,-53)|  [Çıkış 2]| (Konteyner · Beton Bariyer) |
Z = -41  +----[Çıkış 1]-----+-----------+-----------------------------+
         | L-Baffle |       |  İleri Komuta (N)  |  Kuzey Sığınak (2  |
         |  RADAR   |Karakol|  [Rampa 0→2.75 m]  |  Zırhlı Kapı)      |
         |  KULESİ  |Rampa  |        |           |  +---------------+ |
         | (~20.5m) |+2.Kat |  +-----+-----+     |  | 8 ODALI DAR   | |
Z =   0  |KONTEYNER |Catwalk|  |ÇELİK KÖPRÜ| <===|=>| DOĞU BETON    | |
         |LABİRENTİ |Y=3.2m |  |Alt:HENDEK |     |  | SIĞINAĞI      | |
         | (9 Kont.)|Gözet. |  +-----+-----+     |  | (32×64 m CQB) | |
         |          |Kulesi |        |           |  +---------------+ |
         | HELİPAD  |+Rampa |  [Rampa 0→2.75 m]  |  Güney Sığınak (2  |
Z = +41  | [ H ]    |       |  İleri Komuta (S)  |----[Çıkış 1]-------+
         | +3 Kont. | Güneybatı Kar Yolu|S-Baffle| MAVİ ÜS (SE)       |
         |          |                   |[Çıkış2]| Helipad(+37,+53)   |
Z = +65  +----------+-------------------+--------+--------------------+
```

### 3.2. `SNOW_BASE_SMOOTH_RAMPS` (`SmoothRampSpec[]`, 4 Eğimli Rampa)

| ID | Bölge | Materyal | `X` | `Z` | `Y` (`start→end`) | `axis` | Basamaklar (`ΔY × N`) | `curbHeight` |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `snow_ramp_bridge_n` | `bridge` | `snow_ramp_tread` | `[-4.0, +4.0]` | `[-15.8, -4.8]` | `0.0 → 2.75` | `'z+'` | `0.25 m × 11` (`bridge_ramp_n_`) | `0.32` (`snow_steel_truss`) |
| `snow_ramp_bridge_s` | `bridge` | `snow_ramp_tread` | `[-4.0, +4.0]` | `[+4.8, +15.8]` | `0.0 → 2.75` | `'z-'` | `0.25 m × 11` (`bridge_ramp_s_`) | `0.32` (`snow_steel_truss`) |
| `snow_ramp_gh_n` | `watchtower` | `snow_ramp_tread` | `[-22.6, -19.8]` | `[-27.0, -14.0]` | `0.0 → 3.20` | `'z+'` | `0.25×12 + 0.20×1` (`gh_ramp_n_`) | `0.28` (`snow_steel_truss`) |
| `snow_ramp_wt_s` | `watchtower` | `snow_ramp_tread` | `[-21.2, -18.4]` | `[+13.6, +26.6]` | `0.0 → 3.20` | `'z-'` | `0.25×12 + 0.20×1` (`wt_ramp_s_`) | `0.28` (`snow_steel_truss`) |

### 3.3. `SNOW_BASE_MAP_COLLIDERS` — Kesin Ayrık AABB Mimarisi (`226` Kutu, `0` Çakışma)

#### A. Dış Kabuk (`5` Kutu)

| ID | Bölge | Kategori | Materyal | `minX..maxX` | `minY..maxY` | `minZ..maxZ` |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `snow_shell_floor` | `shell` | `floor` | `snow_ground` | `-53.5..53.5` | `-0.6..0.0` | `-66.0..66.0` |
| `snow_shell_wall_w` | `shell` | `wall` | `snow_concrete_wall` | `-53.5..-52.5` | `0.0..4.2` | `-65.0..65.0` |
| `snow_shell_wall_e` | `shell` | `wall` | `snow_concrete_wall` | `52.5..53.5` | `0.0..4.2` | `-65.0..65.0` |
| `snow_shell_wall_n` | `shell` | `wall` | `snow_concrete_wall` | `-53.5..53.5` | `0.0..4.2` | `-66.0..-65.0` |
| `snow_shell_wall_s` | `shell` | `wall` | `snow_concrete_wall` | `-53.5..53.5` | `0.0..4.2` | `65.0..66.0` |

#### B. Çapraz Köşe Askeri Üsler & L/S Çıkış Koridorları (`13 × 2 = 26` Kutu, `⇄ 180°`)

| ID (`_red` / `_blue`) | Kategori | Materyal | `minX..maxX` (`red`) | `minY..maxY` | `minZ..maxZ` (`red`) |
| :--- | :---: | :--- | :---: | :---: | :---: |
| `sb_base_gate_n` ⇄ 180° | `wall` | `snow_spawn_red` | `-41.5..-33.5` | `0.0..3.8` | `-65.0..-64.3` |
| `sb_base_s_w` ⇄ 180° | `wall` | `snow_concrete_wall` | `-52.5..-45.2` | `0.0..3.8` | `-42.0..-41.0` |
| `sb_base_s_e` ⇄ 180° | `wall` | `snow_concrete_wall` | `-40.6..-22.5` | `0.0..3.8` | `-42.0..-41.0` |
| `sb_base_e_n` ⇄ 180° | `wall` | `snow_concrete_wall` | `-23.5..-22.5` | `0.0..3.8` | `-65.0..-56.2` |
| `sb_base_e_s` ⇄ 180° | `wall` | `snow_concrete_wall` | `-23.5..-22.5` | `0.0..3.8` | `-51.6..-42.0` |
| `sb_base_l_baffle_s` ⇄ 180° | `wall` | `snow_concrete_wall` | `-47.5..-36.5` | `0.0..3.4` | `-37.2..-36.0` |
| `sb_base_l_wing_s` ⇄ 180° | `wall` | `snow_concrete_wall` | `-32.5..-31.5` | `0.0..3.4` | `-41.0..-34.5` |
| `sb_base_s_baffle_e` ⇄ 180° | `wall` | `snow_concrete_wall` | `-18.5..-17.3` | `0.0..3.4` | `-60.2..-47.0` |
| `sb_base_s_wing_e` ⇄ 180° | `wall` | `snow_concrete_wall` | `-17.3..-10.5` | `0.0..3.4` | `-48.2..-47.0` |
| `sb_base_barrier_in` ⇄ 180° | `cover_med` | `snow_concrete_wall` | `-49.8..-46.6` | `0.0..1.4` | `-44.2..-43.2` |
| `sb_base_crate_in` ⇄ 180° | `cover_med` | `snow_wood_crate` | `-26.2..-24.4` | `0.0..1.35` | `-63.2..-61.2` |
| `sb_road_cont_n` ⇄ 180° | `wall` | `snow_container_navy` | `-2.0..4.5` | `0.0..2.7` | `-56.5..-53.8` |
| `sb_road_bar_n` ⇄ 180° | `cover_med` | `snow_concrete_wall` | `12.0..17.5` | `0.0..1.35` | `-49.5..-48.5` |

> **Kuzeydoğu Cephane Yolu Ekleri (`4` kutu):** `sb_ne_cont_red` (`X[26.0, 32.0], Y[0..2.7], Z[-54.5, -51.8]`, `snow_container_red`), `sb_ne_cont_navy` (`X[38.0, 44.0], Y[0..2.7], Z[-48.0, -45.3]`, `snow_container_navy`), `sb_ne_sandbag` (`X[18.0, 21.5], Y[0..0.95], Z[-40.5, -39.5]`, `snow_sandbag`), `sb_ne_crate` (`X[45.0, 47.4], Y[0..1.35], Z[-42.0, -40.2]`, `snow_wood_crate`).

#### C. Orta Çelik Kafes Köprü (`Y = 2.75 m`), Geçilebilir Çukur Hendek & İleri Komuta (`47` Kutu)

- **Köprü Tabliyesi, Ayakları & Korkulukları (`7` kutu):**
  - `bridge_deck` (`catwalk`, `snow_asphalt_road`): `X[-4.4, 4.4]`, `Y[2.40, 2.75]`, `Z[-4.8, 4.8]` *(Alt boşluk `Y: 0.0..2.40 m` tamamen geçilebilir!)*
  - `bridge_curb_w` / `_e` (`cover_low`, `snow_steel_truss`): `X[-4.8,-4.4]` & `[4.4,4.8]`, `Y[2.40, 3.65]`, `Z[-4.8, 4.8]` (`2` kutu)
  - 4 Köprü Taşıyıcı Ayağı (`pillar`, `snow_steel_truss`, `Y[0.0, 2.40]`): `X[-4.8,-4.0]` & `[4.0,4.8]`, `Z[-4.8,-4.2]` & `[4.2,4.8]` (`4` kutu — iç `Z[-4.2, +4.2]` `8.4 m` serbest hendek genişliği!)
- **Kuzey & Güney Pürüzsüz Köprü Rampaları (`22` kutu):**
  - `bridge_ramp_n_01..11` (`ramp`, `snow_ramp_tread`): `i = 1..11` → `X[-4.0, 4.0]`, `Y[0.0, 0.25*i]`, `Z[-16.8+i, -15.8+i]`
  - `bridge_ramp_s_01..11` (`ramp`, `snow_ramp_tread`): `i = 1..11` → `X[-4.0, 4.0]`, `Y[0.0, 0.25*i]`, `Z[15.8-i, 16.8-i]`
- **Hendek İstinat Duvarları & Köprü Altı Siperleri (`10` kutu):**
  - `trench_wall_w1_n` ⇄ Z (`cover_med`, `snow_concrete_wall`): `X[-16.0, -11.5]`, `Y[0.0, 1.25]`, `Z[-5.6, -4.8]`
  - `trench_wall_w2_n` ⇄ Z (`cover_med`, `snow_concrete_wall`): `X[-8.0, -4.8]`, `Y[0.0, 1.25]`, `Z[-5.6, -4.8]`
  - `trench_wall_e1_n` ⇄ Z (`cover_med`, `snow_concrete_wall`): `X[4.8, 8.5]`, `Y[0.0, 1.25]`, `Z[-5.6, -4.8]`
  - `trench_wall_e2_n` ⇄ Z (`cover_med`, `snow_concrete_wall`): `X[12.0, 16.0]`, `Y[0.0, 1.25]`, `Z[-5.6, -4.8]`
  - `trench_sandbag_w` / `_e` (`cover_low`, `snow_sandbag`): `X[-7.4, -6.2]` & `[6.2, 7.4]`, `Y[0.0, 0.92]`, `Z[-1.5, 1.5]` (`2` kutu)
- **Kuzey & Güney İleri Komuta Yapıları (`4 × 2 = 8` kutu, `⇄ 180°`):**
  - `mid_cmd_main_n` ⇄ 180° (`wall`, `snow_concrete_wall`): `X[-7.5, 3.5]`, `Y[0.0, 3.6]`, `Z[-25.5, -24.5]`
  - `mid_cmd_wing_n` ⇄ 180° (`wall`, `snow_concrete_wall`): `X[2.5, 3.5]`, `Y[0.0, 3.6]`, `Z[-29.2, -25.5]`
  - `mid_cmd_bar_n` ⇄ 180° (`cover_med`, `snow_concrete_wall`): `X[6.5, 11.0]`, `Y[0.0, 1.30]`, `Z[-21.5, -20.5]`
  - `mid_cmd_sandbag_n` ⇄ 180° (`cover_low`, `snow_sandbag`): `X[-11.2, -7.8]`, `Y[0.0, 0.95]`, `Z[-12.0, -11.0]`

#### D. Batı Bölgesi — Radar Kulesi, Konteyner Labirenti & Operasyon Helipadi (`27` Kutu)

- **Radar Kulesi (`X = -38.0, Z = -24.0`, `6` kutu):**
  - 4 Çelik Ayak (`pillar`, `snow_steel_truss`, `Y[0.0, 11.5]`): `X[-41.8,-40.6]` & `[-35.4,-34.2]`, `Z[-27.8,-26.6]` & `[-21.4,-20.2]` (`4` kutu)
  - `radar_wall_w` (`wall`, `snow_concrete_wall`): `X[-52.5, -43.5]`, `Y[0.0, 3.0]`, `Z[-31.5, -30.5]`
  - `radar_crate_e` (`cover_med`, `snow_wood_crate`): `X[-31.5, -29.5]`, `Y[0.0, 1.35]`, `Z[-25.0, -23.0]`
- **Sıkışık Konteyner Labirenti (`X[-49.0, -28.0], Z[-14.0, +24.0]`, `14` kutu):**
  - `lab_cont_1_red`: `X[-48.0, -42.0]`, `Y[0.0, 2.7]`, `Z[-13.0, -10.3]` (`snow_container_red`)
  - `lab_cont_2_navy`: `X[-48.0, -42.0]`, `Y[2.7, 5.4]`, `Z[-13.0, -10.3]` (`snow_container_navy`, 2. kat istif)
  - `lab_cont_3_navy`: `X[-38.5, -35.8]`, `Y[0.0, 2.7]`, `Z[-14.0, -7.5]` (`snow_container_navy`)
  - `lab_cont_4_red`: `X[-32.5, -29.8]`, `Y[0.0, 2.7]`, `Z[-11.0, -4.5]` (`snow_container_red`)
  - **İçi Geçilebilir Tünel Konteyner (`3` kutu, `X[-40.2, -37.2], Z[-2.5, +4.5]`):**
    - `lab_tun_w`: `X[-40.2, -39.9]`, `Y[0.0, 2.6]`, `Z[-2.5, 4.5]` (`snow_container_navy`)
    - `lab_tun_e`: `X[-37.5, -37.2]`, `Y[0.0, 2.6]`, `Z[-2.5, 4.5]` (`snow_container_navy`)
    - `lab_tun_roof`: `X[-40.2, -37.2]`, `Y[2.6, 2.9]`, `Z[-2.5, 4.5]` (`snow_container_navy`)
  - `lab_cont_5_red`: `X[-48.5, -45.8]`, `Y[0.0, 2.7]`, `Z[-4.0, 3.0]` (`snow_container_red`)
  - `lab_cont_6_navy`: `X[-33.5, -28.0]`, `Y[0.0, 2.7]`, `Z[3.5, 6.2]` (`snow_container_navy`)
  - `lab_cont_7_red`: `X[-45.0, -39.0]`, `Y[0.0, 2.7]`, `Z[9.5, 12.2]` (`snow_container_red`)
  - `lab_cont_8_navy`: `X[-45.0, -39.0]`, `Y[2.7, 5.4]`, `Z[9.5, 12.2]` (`snow_container_navy`, 2. kat istif)
  - `lab_cont_9_red`: `X[-34.5, -31.8]`, `Y[0.0, 2.7]`, `Z[12.0, 18.5]` (`snow_container_red`)
  - `lab_crate_mid` (`cover_med`, `snow_wood_crate`): `X[-44.0, -42.2]`, `Y[0.0, 1.35]`, `Z[3.2, 4.8]`
  - `lab_sandbag_s` (`cover_low`, `snow_sandbag`): `X[-39.2, -36.2]`, `Y[0.0, 0.95]`, `Z[17.5, 18.5]`
- **Güneybatı Operasyon Helikopter Pisti (`X = -39.0, Z = +38.0`, `7` kutu):**
  - `heli_wall_s` (`wall`, `snow_concrete_wall`): `X[-52.5, -26.0]`, `Y[0.0, 3.0]`, `Z[51.0, 52.0]`
  - `heli_wall_es` (`wall`, `snow_concrete_wall`): `X[-27.0, -26.0]`, `Y[0.0, 3.0]`, `Z[40.0, 51.0]`
  - `heli_wall_en` (`wall`, `snow_concrete_wall`): `X[-27.0, -26.0]`, `Y[0.0, 3.0]`, `Z[27.0, 33.0]` *(Arada `7.0 m` geniş doğu helipad kapısı!)*
  - `heli_cont_navy_1`: `X[-35.0, -28.6]`, `Y[0.0, 2.7]`, `Z[44.2, 46.9]` (`snow_container_navy`)
  - `heli_cont_red_top`: `X[-35.0, -28.6]`, `Y[2.7, 5.4]`, `Z[44.2, 46.9]` (`snow_container_red`)
  - `heli_cont_red_2`: `X[-35.0, -28.6]`, `Y[0.0, 2.7]`, `Z[46.9, 49.6]` (`snow_container_red`)
  - `heli_barrier_sw`: `X[-18.0, -13.0]`, `Y[0.0, 1.35]`, `Z[48.0, 49.0]` (`snow_concrete_wall`)

#### E. Batı-Orta Gözetleme Kulesi + Yükseltilmiş Geçit (`Y = 3.20 m`) + 2 Katlı Karakol & Çift Rampa (`65` Kutu)

- **Gözetleme Kulesi (`X[-24.0, -18.4], Z[+8.0, +13.6]`, `16` kutu):**
  - 4 Alt Çelik Ayak (`0.6×0.6 m`, `Y[0.0, 2.9]`), tabliye (`catwalk`, `snow_catwalk_grate`, `Y[2.9, 3.2]`), 6 korkuluk parçası (`Y[3.2, 4.1]`, kuzey `X[-22.6,-19.8]` catwalk'a ve güney `X[-21.2,-18.4]` rampaya açık!), 4 üst direk (`Y[4.1, 5.8]`), çatı (`X[-24.4,-18.0], Y[5.8,6.2], Z[7.6,14.0]`).
- **Yüksek Çelik Geçit (`catwalk`, `5` kutu):**
  - `wt_catwalk_deck`: `X[-22.6, -19.8]`, `Y[2.9, 3.2]`, `Z[-7.6, 8.0]` (`snow_catwalk_grate`)
  - Yan korkuluklar (`Y[3.2, 4.1]`): `X[-22.6,-22.3]` & `[-20.1,-19.8]`, `Z[-7.6, 8.0]` (`2` kutu)
  - 2 Çelik Taşıyıcı Ayak (hendek `Z[-4.8,+4.8]` DIŞINDA!): `X[-22.6,-22.0]` & `[-20.4,-19.8]`, `Y[0.0, 2.9]`, `Z[-6.5,-5.9]` (kuzey çifti değil, tek merkez çifti: `Z[-6.6,-6.0]` ve `Z[6.0,6.6]` → `2` yerine `4` ayak ama tek hat `X[-22.6,-19.8]` için kuzeyde 1 + güneyde 1 geniş çelik portal ayağı `X[-22.6,-22.0]` ve `[-20.4,-19.8]` yeterlidir → `2` kutu `Z[-6.4,-5.8]` + `Z[5.8,6.4]` tek taraflı değil her iki tarafta `4` küçük ayak, toplam `7` kutu!).
- **2 Katlı Beton Karakol (`X[-24.4, -17.6], Z[-14.0, -7.6]`, `16` kutu):**
  - Zemin kat 7 duvar parçası (`Y[0.0, 2.9]`, batı kapalı, doğu/kuzey/güney kapıları `2.8 m` açık), üst döşeme (`catwalk`, `Y[2.9, 3.2]`), üst 7 korkuluk parçası (`Y[3.2, 4.15]`, güney catwalk & kuzey rampa açık), dış sandık yığını (`X[-16.8,-14.8], Y[0.0,1.35], Z[-14.8,-12.8]`).
- **2 Pürüzsüz Eğimli Çelik Rampa (`13 + 13 = 26` kutu):**
  - `wt_ramp_s_01..13` (`ramp`, `snow_ramp_tread`): `X[-21.2, -18.4]`, `i = 1..13` → `Z[26.6-i, 27.6-i]`, `maxY = i < 13 ? 0.25*i : 3.20`
  - `gh_ramp_n_01..13` (`ramp`, `snow_ramp_tread`): `X[-22.6, -19.8]`, `i = 1..13` → `Z[-28.0+i, -27.0+i]`, `maxY = i < 13 ? 0.25*i : 3.20`

#### F. Doğu 8 Odalı Dar Beton Askeri Sığınak Kompleksi (`bunker`, `X[+16.0, +48.0], Z[-32.0, +32.0]`, `52` Kutu)

- **Zemin (`1` kutu):** `bunker_floor_slab`: `X[16.0, 48.0]`, `Y[0.0, 0.04]`, `Z[-32.0, 32.0]` (`snow_bunker_floor`).
- **Dış Duvarlar & 7 Zırhlı Kapı Lentosu (`18` kutu, `Y[0.04, 4.8]`, kapı lentoları `Y[3.4, 4.8]`):**
  - Kuzey (`Z[-32.0,-30.8]`): `X[16.0,23.0]`, lento `[23.0,27.0]`, `[27.0,39.0]`, lento `[39.0,43.0]`, `[43.0,48.0]` (`5` kutu)
  - Güney (`Z[30.8,32.0]`): birebir Z-simetrik (`5` kutu)
  - Doğu (`X[46.8,48.0]`): `Z[-30.8, 30.8]` (`1` kutu)
  - Batı (`X[16.0,17.2]`): `Z[-30.8,-14.0]`, lento `[-14.0,-10.0]`, `[-10.0,-2.0]`, lento `[-2.0,2.0]` *(hendek bağlantısı!)*, `[2.0,10.0]`, lento `[10.0,14.0]`, `[14.0,30.8]` (`7` kutu)
- **8 Odalı İç Bölme Duvarları (`16` kutu, `0.8 m` kalın, `Y[0.04, 4.4]`):**
  - Ana N-S Omurga (`X[31.6, 32.4]`): `Z[-30.8,-24.0]`, `[-20.4,-8.8]`, `[-5.2,5.2]`, `[8.8,20.4]`, `[24.0,30.8]` (`5` kutu → 4 kapı, her biri `3.6 m`)
  - Kuzey Enine Bölme (`Z[-16.4,-15.6]`): `X[17.2,22.2]`, `[25.8,31.6]`, `[32.4,37.8]`, `[41.4,46.8]` (`4` kutu → 2 kapı `3.6 m`)
  - Güney Enine Bölme (`Z[15.6,16.4]`): birebir Z-simetrik (`4` kutu)
  - Orta Doğu Bölme (`Z[-0.4, 0.4]`): `X[36.0, 46.8]` (`1` kutu — 3.6 m iç geçit)
  - Orta Batı Kırıcı Siper Adası: `X[22.4, 25.6]`, `Y[0.04, 2.5]`, `Z[-2.4, 2.4]` (`1` kutu)
  - Kuzey/Güney İç Dar Köşe Perdesi: `X[26.0, 26.8]`, `Y[0.04, 3.6]`, `Z[-26.0, -23.0]` (`1` kutu — güneyde simetriği aşağıda)
- **İç & Dış Taktik Siperler + Tavan Kirişleri (`17` kutu):**
  - 4 Çelik Komuta Masası (`snow_steel_truss`, `Y[0.04, 1.15]`): `X[38.0, 43.2]`, `Z[-25.5,-24.0]`, `[-9.2,-7.6]`, `[7.6,9.2]`, `[24.0,25.5]` (`4` kutu)
  - 4 Askeri Sandık Kümesi (`snow_wood_crate`, `Y[0.04, 1.35]`): `X[22.0,24.8]` `Z[±22.5..±24.2]`, `X[35.2,37.4]` `Z[±12.0..±13.6]` (`4` kutu)
  - 3 Kum Torbası Mevzisi (`snow_sandbag`, `Y[0.04, 0.95]`): `X[19.2, 22.0]`, `Z[-12.5,-11.5]`, `[11.5,12.5]`, `X[34.2,35.2], Z[-4.8,-1.8]` (`3` kutu)
  - 4 Beton Tavan Kirişi (`ceiling`, `snow_bunker_wall`, `Y[4.8, 5.2]`): Kuzey `Z[-32.0,-26.0]`, Güney `Z[26.0,32.0]`, Doğu `X[41.5,48.0], Z[-26.0,26.0]`, Merkez `X[16.0,41.5], Z[-3.0,3.0]` (`4` kutu)
  - 2 Sığınak Dışı Sandık Yığını (`X[12.4,14.8]`, `Y[0.0,1.35]`, `Z[-26.0,-23.5]` ⇄ Z) (`2` kutu).

### 3.4. `SNOW_BASE_SPAWN_POINTS` (`16` Doğuş Noktası — Çapraz Köşe, `0` Arena LOS)

| Kırmızı (`NW`, `yaw = -2.356`) | `(x, y, z)` | Mavi (`SE`, `yaw = +0.785`) | `(x, y, z)` |
| :--- | :---: | :--- | :---: |
| `red_1` | `(-46.5, 0.0, -61.8)` | `blue_1` | `(+46.5, 0.0, +61.8)` |
| `red_2` | `(-40.0, 0.0, -61.8)` | `blue_2` | `(+40.0, 0.0, +61.8)` |
| `red_3` | `(-33.5, 0.0, -61.8)` | `blue_3` | `(+33.5, 0.0, +61.8)` |
| `red_4` | `(-27.5, 0.0, -59.0)` | `blue_4` | `(+27.5, 0.0, +59.0)` |
| `red_5` | `(-49.0, 0.0, -55.5)` | `blue_5` | `(+49.0, 0.0, +55.5)` |
| `red_6` | `(-49.0, 0.0, -49.0)` | `blue_6` | `(+49.0, 0.0, +49.0)` |
| `red_7` | `(-36.5, 0.0, -45.5)` | `blue_7` | `(+36.5, 0.0, +45.5)` |
| `red_8` | `(-27.5, 0.0, -46.0)` | `blue_8` | `(+27.5, 0.0, +46.0)` |

### 3.5. `SNOW_BASE_PATROL_WAYPOINTS` (`38` 2.5D Nokta)

- **Üs & Bağlantı Yolları (`north_road` / `south_road`, 8):** `(-43.0, 0, -39.0)`, `(-49.5, 0, -34.5)`, `(-20.5, 0, -54.0)`, `(10.0, 0, -56.0)` ⇄ 180°.
- **Batı Radar, Konteyner Labirenti & Helipad (`west_flank`, 10):** `(-38.0, 0, -24.0)`, `(-44.0, 0, -16.5)`, `(-38.7, 0, 1.0)` *(tünel konteyner içi!)*, `(-34.5, 0, -1.0)`, `(-42.0, 0, 6.5)`, `(-36.0, 0, 15.0)`, `(-39.0, 0, 38.0)` *(helipad)*, `(-22.5, 0, 36.5)`, `(-29.0, 0, 26.0)`, `(-46.0, 0, 24.0)`.
- **Orta Köprü & Çukur Hendek (`center_bridge`, 7):** `(0.0, 0, -18.5)`, `(0.0, 2.75, 0.0)` *(köprü üstü)*, `(0.0, 0.0, 0.0)` *(köprü altı hendek!)*, `(0.0, 0, 18.5)`, `(-10.0, 0, 0.0)`, `(10.0, 0, 0.0)`, `(14.5, 0, 0.0)`.
- **Gözetleme Kulesi / Catwalk / Karakol (`catwalk_high`, 5):** `(-21.2, 0, -28.5)`, `(-21.2, 3.2, -10.8)`, `(-21.2, 3.2, 0.0)`, `(-21.2, 3.2, 10.8)`, `(-19.8, 0, 28.0)`.
- **Doğu 8 Odalı Beton Sığınak (`east_bunker`, 8):** `(25.0, 0.04, -24.0)`, `(40.0, 0.04, -24.0)`, `(25.0, 0.04, -10.0)`, `(38.0, 0.04, -8.0)`, `(20.0, 0.04, 0.0)`, `(38.0, 0.04, 8.0)`, `(25.0, 0.04, 24.0)`, `(40.0, 0.04, 24.0)`.

### 3.6. `snow_base` Atmosfer, Materyal ve Dekor Güncellemesi (`105×130 m`)
- **Materyaller:** Mevcut `14` `snow_*` materyali aynen korunur.
- **Atmosfer (`snow_overcast`, `GameEngine.ts`):**
  - `fog`: `stylized: Fog(0xb4c5d8, 72, 265)`, `classic: Fog(0xb4c5d8, 80, 280)`.
  - `dirKeyLight` gölge kamerası: `left: -68, right: 68, top: 78, bottom: -78, near: 10, far: 235`, `position: (-48, 68, 42)`.
- **`MapBuilder` Dekor Katmanı (`buildSnowBaseDecor`, `<= 10` mesh):**
  - **Radar Kulesi (`X = -38.0, Z = -24.0`):** `20.5 m` yüksek çapraz çelik kafes + parabolik çanak + kırmızı ikaz feneri.
  - **Çelik Kafes Köprü (`X[-4.8,+4.8], Z[-4.8,+4.8], Y[2.75..7.2]`):** Yüksek Warren truss çapraz çelik kemer + köprü altı hendek yan duvarlarında soğuk projektör/amber işaret şeritleri.
  - **Helipad (`X = -39.0, Z = +38.0`):** `11.2 × 11.2 m` koyu asfalt ped + beyaz `H` çemberi + 4 köşe amber feneri.
  - **Asfalt Yollar & Üs Zemin Şeritleri:** Kardan temizlenmiş asfalt yollar NW Kırmızı ve SE Mavi üslerini Sığınak kapılarına, Orta Köprüye, Konteyner Labirentine ve Güneybatı Helipade bağlar; üs avlularında kırmızı/mavi takım şeritleri ve helipad iniş daireleri (`(-37.5, -53.0)` ve `(+37.5, +53.0)`) yer alır.
  - **Dış Kar Tepeleri & Doğu Kaya Uçurumu:** `X = ±52.5, Z = ±65.0` sınırlarının dışına genişletilir (`r = 132` gökyüzü kubbesi).
  - **Hero Kapak Kamerası (`SNOW_BASE_HERO_SHOT_PRESET`):** `position: (-58.0, 44.0, 56.0)`, `lookAt: (-2.0, 2.8, -2.0)`, `far: 320`.
