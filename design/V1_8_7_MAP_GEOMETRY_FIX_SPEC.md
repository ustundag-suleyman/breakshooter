# Breakshooter v1.8.7 — Harita Mimari & Geometri Mantık Hataları Düzeltme Şartnamesi

- **Sürüm:** `v1.8.7` (`1.8.7`, `APP_VERSION = 'v1.8.7'`)
- **Kapsam:** `desert` (Tarihi Kasaba) ve `snow_base` (Karlı Askeri Üs) haritalarındaki duvar-merdiven boşlukları, kesişmesi gereken duvarlar arası boşluklar, kapalı alanda kapı ortasındaki duvar, havada asılı yapılar/dekorlar ve rampa arkasındaki kör kapı açıklığının giderilmesi.
- **Kapsam Dışı:** `avm_food_court`, `abandoned_port`, karakter rig/dokuları, silah/oyun mantığı ve ağ protokolü değişmez.
- **Kısıtlar ve Bütçeler:**
  - `0` AABB hacim çakışması (her iki haritada)
  - Draw call bütçeleri korunur: `desert <= 23` (tam `23`), `snow_base <= 26` (tam `22`); yeni materyal ve yeni dekor mesh eklenmez.
  - Tüm `16` spawn noktası (`0` spawn-to-spawn LOS, `0` arena-to-spawn LOS), `16` helikopter iniş şaftı (`Y: 0.05..28.0 m`), tüm devriye waypoint'leri (`desert: 48`, `snow_base: 38`) ve 2.5D çok katlı `NavGrid` erişilebilirliği `%100` korunur.

---

## 1. TARİHİ KASABA (`desert`) Düzeltmeleri

### 1.1 Backend (`shared/src/maps/desertMap.ts`)

Toplam collider sayısı **`255 → 259`** (+4 taşıyıcı sütun). Yeni materyal yok (13 `desert_*` materyali korunur).

#### A1. Bedesten Kuzey & Güney Kapı Ortasındaki Duvar (KRİTİK)
- **Sorun:** `b_bed_lintel_n/s` kapı açıklığı `X: 32.4..35.6, Z: ±14.0..±13.2` iken iç bölme duvarları `b_bed_spine_n` (`Z: -13.2..-9.2`) ve `b_bed_spine_s` (`Z: 9.2..13.2`) tam kapının ortasından (`X: 33.6..34.4`) başlıyor ve iç bölme `b_bed_part_c_n/s` (`Z = ±5.2`) ile birleşmiyordu.
- **Değişiklik (`DESERT_SITE_B_Z_NORTH`):**
  - `b_bed_spine_n`: `minZ: -9.2, maxZ: -5.2` (X `33.6..34.4`, Y `0.0..4.2` korunur).
  - `b_bed_spine_s` (`mirrorZ` ile otomatik): `minZ: 5.2, maxZ: 9.2`.
- **Sonuç:** Kuzey ve güney dış kapıları (`Z: ±13.2..±9.2`) `4.0 m` derinliğinde tamamen açık kalır; `b_bed_spine_n/s`, `b_bed_part_c_n/s` ile `Z = ±5.2` düzleminde `0.00 m` temiz T-birleşim yapar.

#### A2. A Terası & Mid Short Rampa Hizalamaları (KRİTİK)
- **Sorun 1:** `desert_ramp_a_n` ve `desert_ramp_a_s` (`a_ramp_n_*`, `a_ramp_s_*`) `minX: -51.5, maxX: -47.5` iken batı dış sur duvarı `desert_shell_wall_w` `maxX: -52.5` ve `a_terrace_deck` `minX: -52.5`. Rampa ile sur duvarı arasında `1.00 m` boşluk vardı.
- **Sorun 2:** `desert_ramp_short_wn/ws` (`X: -16.8..-13.8`) ve `desert_ramp_short_en/es` (`X: 13.8..16.8`) ile `mid_short_w/e_deck` (`X: ±13.6..±16.8`) arasında `0.20 m` genişlik farkı vardı.
- **Değişiklikler (`DESERT_SMOOTH_RAMPS` + `buildRampSteps`):**
  | Rampa / Basamak Grubu | Eski X | Yeni X | Genişlik |
  | --- | --- | --- | --- |
  | `desert_ramp_a_n` & `a_ramp_n_01..12` | `-51.5 .. -47.5` | **`-52.5 .. -47.5`** | `5.0 m` |
  | `desert_ramp_a_s` & `a_ramp_s_01..12` | `-51.5 .. -47.5` | **`-52.5 .. -47.5`** | `5.0 m` |
  | `desert_ramp_short_wn` & `mid_sw_rn_01..12` | `-16.8 .. -13.8` | **`-16.8 .. -13.6`** | `3.2 m` |
  | `desert_ramp_short_ws` & `mid_sw_rs_01..12` | `-16.8 .. -13.8` | **`-16.8 .. -13.6`** | `3.2 m` |
  | `desert_ramp_short_en` & `mid_se_rn_01..12` | `13.8 .. 16.8` | **`13.6 .. 16.8`** | `3.2 m` |
  | `desert_ramp_short_es` & `mid_se_rs_01..12` | `13.8 .. 16.8` | **`13.6 .. 16.8`** | `3.2 m` |
- **Sonuç:** A rampaları batı dış sura (`X = -52.5`) ve `a_ramp_curb_n/s` (`X = -47.5`) ile `0.00 m` oturur; Mid Short rampaları `mid_short_w/e_deck` ve korkuluklarla birebir hizalanır.

#### A3. Kesişmesi Gereken Duvar Boşlukları & Havada Kalan Yapılar
1. **`base_s_wing_e_red/blue` ↔ `conn_mid_div_n/s` (`1.30 m` Z boşluğu):**
   - `conn_mid_div_n` (`DESERT_CONN_N_COLLIDERS`): `minZ: -43.2, maxZ: -42.0` → **`minZ: -45.7, maxZ: -44.5`** (X `-10.5..4.5`, Y `0.0..4.8` korunur).
   - `conn_mid_div_s` (`mirror180` ile otomatik): `minZ: 44.5, maxZ: 45.7` (X `-4.5..10.5`, Y `0.0..4.8`).
   - **Sonuç:** `base_s_wing_e_red` (`X: -17.3..-10.5, Z: -45.7..-44.5`) ve `base_s_wing_e_blue` (`X: 10.5..17.3, Z: 44.5..45.7`) ile `0.00 m` kesintisiz düz duvar hattı oluşur; spawn LOS (`0`) ve bağlantı koridoru (`Z: -47.8..-45.7`, `2.1 m`) korunur.
2. **`mid_div_w/e_n/s` & çatıları ↔ `underpass_in_*` (`1.50 m` Z boşluğu):**
   - `mid_div_w_n`, `mid_div_e_n`, `mid_div_w_roof_n`, `mid_div_e_roof_n`: `minZ: -22.0` → **`minZ: -24.3`** (`Z: -24.3..-9.0`).
   - `mid_div_w_s`, `mid_div_e_s`, `mid_div_w_roof_s`, `mid_div_e_roof_s`: `maxZ: 22.0` → **`maxZ: 24.3`** (`Z: 9.0..24.3`).
   - **Sonuç:** `underpass_in_w/e_n/s` (`Z: ±24.3..±23.5`) ile tam `0.80 m` duvar kalınlığında L-birleşim yapar (0-kalınlık köşe yarığı kalmaz); alt geçit geçişi (`Z: ±28.2..±24.3`, `3.90 m`) tamamen açık kalır.
3. **`mid_arch_pier_w/e_n/s` üstündeki `1.60 m` dikey boşluk & boşta duran lento:**
   - `mid_arch_pier_w_n`, `mid_arch_pier_w_s`, `mid_arch_pier_e_n`, `mid_arch_pier_e_s`: `maxY: 3.6` → **`maxY: 5.2`**.
   - **Sonuç:** `mid_div_*` (`maxY: 5.2`) ve `mid_arch_lintel_w/e` (`Y: 3.6..5.2`) ile kesintisiz birleşir; lentolar iki yandan tam desteklenir.
4. **`mid_short_w/e_deck` alt desteği (4 yeni taşıyıcı sütun):**
   - `DESERT_MID_COLLIDERS` içine (`mid_short_*_rail_*` sonrası, 0 çakışma) aşağıdaki 4 sütun eklenir (`Z: -4.2..4.2` büyük kemer açıklığı `%100` korunur):
     - `mid_short_w_pier_n`: `{ id: 'mid_short_w_pier_n', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: -14.3, maxX: -13.6, minY: 0.0, maxY: 2.15, minZ: -5.0, maxZ: -4.2 }`
     - `mid_short_w_pier_s`: `{ id: 'mid_short_w_pier_s', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: -14.3, maxX: -13.6, minY: 0.0, maxY: 2.15, minZ: 4.2, maxZ: 5.0 }`
     - `mid_short_e_pier_n`: `{ id: 'mid_short_e_pier_n', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.3, minY: 0.0, maxY: 2.15, minZ: -5.0, maxZ: -4.2 }`
     - `mid_short_e_pier_s`: `{ id: 'mid_short_e_pier_s', zone: 'mid', category: 'pillar', material: 'desert_sandstone_trim', minX: 13.6, maxX: 14.3, minY: 0.0, maxY: 2.15, minZ: 4.2, maxZ: 5.0 }`
5. **`a_terrace_col_out/in_n/s` korkuluk üstü `0.20 m` taşma:**
   - `a_terrace_col_out_n`, `a_terrace_col_in_n`, `a_terrace_col_in_s`, `a_terrace_col_out_s`: `minX: -43.3` → **`minX: -43.1`** (`X: -43.1..-42.5`, korkuluklarla `%100` tam oturum).
6. **JSDoc yorumu:** `DESERT_MAP_COLLIDERS` yorumu `255 → 259`, `DESERT_MID_COLLIDERS` yorumu `89 → 93` (54 → 58) olarak güncellenir.

### 1.2 Frontend (`frontend/src/game/MapBuilder.ts` — `appendDesertDecorMeshes`)

1. **`desert_decor_crenellations_quoins` (`quoinCorners`):**
   - Mid bölme binalarının kuzey/güney uç quoin koordinatları `±22.0` → **`±24.3`**:
     - `[-20.0, -24.3, 5.1]`, `[-16.8, -24.3, 5.1]`, `[-20.0, 24.3, 5.1]`, `[-16.8, 24.3, 5.1]`
     - `[16.8, -24.3, 5.1]`, `[20.0, -24.3, 5.1]`, `[16.8, 24.3, 5.1]`, `[20.0, 24.3, 5.1]`
2. **`desert_decor_arches_balusters` (A Terası üst kemerleri):**
   - `for (const [z0, z1] of [[-10.8, -3.2], [-2.2, 2.2], [3.2, 10.8]] as const)` içinde:
     - `addArchAlongZ(-43.3, -42.5, 6.2, z0, z1)` → **`addArchAlongZ(-43.1, -42.5, 6.2, z0, z1)`** (yeni kolon kalınlığıyla birebir hizalı).
3. **`desert_decor_terracotta_cornices`:**
   - Mid bölme binaları korniş Z aralığı: `z0 = s === -1 ? -24.3 : 9.0`, `z1 = s === -1 ? -9.0 : 24.3`.
4. **`desert_decor_timber_pergolas`:**
   - Havada ucu boşta kalan 4 pergola **kaldırılır**: `[29.0, 35.0, 3.95, -18.2, -14.2]`, `[29.0, 35.0, 3.95, 14.2, 18.2]`, `[-33.5, -26.0, 3.95, -28.0, -24.8]`, `[-33.5, -26.0, 3.95, 24.8, 28.0]`.
   - Doğu sokak pergolaları iki gerçek duvar (`b_bed_wall_en/es` `X = 44.0` ↔ `desert_shell_wall_e` `X = 52.5`) arasına tam oturtulur:
     ```ts
     const pergolas: readonly [number, number, number, number, number][] = [
       [20.0, 24.0, 3.95, -10.5, -5.0],
       [20.0, 24.0, 3.95, 5.0, 10.5],
       [44.0, 52.5, 3.95, -10.5, -5.0],
       [44.0, 52.5, 3.95, 5.0, 10.5],
     ];
     ```
   - Kiriş üst çıtaları duvar içine/dışına taşmaması için `x0 - 0.1, x1 + 0.1` yerine `x0, x1` aralığında çizilir; her pergolanın 4 duvar temas köşesine (`x0..x0+0.48` ve `x1-0.48..x1`, hem `z0` hem `z1` kenarında) payanda yerleştirilir.
   - Mid doğu ahşap cephe mertekleri Z aralığı: `z0 = s === -1 ? -23.5 : 9.8`, `z1 = s === -1 ? -9.8 : 23.5`.

---

## 2. KARLI ASKERİ ÜS (`snow_base`) Düzeltmeleri

### 2.1 Backend (`shared/src/maps/snowBaseMap.ts`)

Toplam collider sayısı **`230`** olarak korunur. Yeni materyal yok (14 `snow_*` materyali korunur).

#### B1. Köprü Rampası ↔ Köprü Korkuluğu & Hendek Duvarı Boşluğu (KRİTİK)
- **Sorun:** `bridge_deck` `X: -4.4..4.4`, `bridge_curb_w/e` `X: ±4.4..±4.8`, `trench_wall_w2/e1` `X: ±4.8` iken köprü rampaları `X: -4.0..4.0` genişliğindeydi (`0.40 m` korkuluk boşluğu, `0.80 m` hendek duvarı boşluğu, `bridge_pier` ↔ `trench_wall` 0-kalınlık köşe).
- **Değişiklikler:**
  - `SNOW_BASE_SMOOTH_RAMPS` (`snow_ramp_bridge_n`, `snow_ramp_bridge_s`) ve `buildSnowRampSteps('bridge_ramp_n_' / 'bridge_ramp_s_')`: **`minX: -4.4, maxX: 4.4`** (`8.8 m` genişlik, `bridge_deck` ile `0.00 m` birebir hizalı).
  - `SNOW_TRENCH_NORTH` (`trench_wall_w2_n`, `trench_wall_e1_n` ve `mirrorZ` ile güney simetrikleri `trench_wall_w2_s`, `trench_wall_e1_s`):
    - `trench_wall_w2_n` / `trench_wall_w2_s`: `maxX: -4.8` → **`maxX: -4.4`** (`X: -8.0..-4.4`, `Z: ±4.8..±5.6`).
    - `trench_wall_e1_n` / `trench_wall_e1_s`: `minX: 4.8` → **`minX: 4.4`** (`X: 4.4..8.5`, `Z: ±4.8..±5.6`).
- **Sonuç:** Rampa, köprü tabliyesi, köprü korkuluğu, köprü ayakları ve hendek duvarları arasında `0.00 m` boşluk, `0` çakışma ve `0` 0-kalınlık köşe yarığı kalır.

#### B2. Gözetleme Kulesi Güney Rampası, Havada Asılı Köşe Direği & Catwalk Köşe Yarıkları (KRİTİK)
- **Sorun:** `wt_rail_e` (`Z: 8.0..13.2`) ile `wt_ramp_s_` (`Z: 13.6..26.6`) arasında `0.40 m` boşluk vardı; **`wt_post_se` (`Y: 4.1..5.8, Z: 13.3..13.6`) tamamen havada asılıydı** (altında `Y: 3.2..4.1` boştu). Ayrıca `wt_catwalk_rail_w/e` (`Z: -7.6..8.0`) kuzeyde `gh_para_sw/se` (`Z: -8.2..-7.6`), güneyde `wt_rail_nw/ne` (`Z: 8.0..8.4`) ile 0-kalınlık köşe yarığı oluşturuyordu.
- **Değişiklikler (`SNOW_WATCHTOWER_COLLIDERS` + `SNOW_BASE_SMOOTH_RAMPS`):**
  - `wt_rail_e`: `maxZ: 13.2` → **`maxZ: 13.6`** (`X: -18.8..-18.4, Y: 3.2..4.1, Z: 8.0..13.6` — `wt_post_se`'yi `%100` destekler).
  - `wt_rail_sw`: `maxX: -21.2` → **`maxX: -21.6`** (`X: -23.6..-21.6, Y: 3.2..4.1, Z: 13.2..13.6` — güney rampa ağzını `X: -21.6..-18.8` = `2.80 m` tam genişlikte açar).
  - `snow_ramp_wt_s` (`SNOW_BASE_SMOOTH_RAMPS`) ve `buildSnowRampSteps('wt_ramp_s_')`: `minX: -21.2, maxX: -18.4` → **`minX: -21.6, maxX: -18.8`** (`2.80 m` genişlik korunur; rampa `wt_rail_sw` ve `wt_rail_e` iç yüzleriyle `0.00 m` hizalanır, `wp_sb_wt_ramp_base` `x = -19.8` ve test yürüyüşü tam geçer).
  - `wt_catwalk_rail_w` & `wt_catwalk_rail_e`: `minZ: -7.6, maxZ: 8.0` → **`minZ: -8.2, maxZ: 8.4`** (her 4 köşede tam kalınlıklı L-birleşim, `0` çakışma, `2.20 m` catwalk geçiş genişliği korunur).

#### B3. Sığınak İç Duvarları ↔ Tavan Dikey Boşluğu (`0.40 m`)
- **Sorun:** 14 iç bölme duvarı `maxY: 4.4`, tavan kirişleri `bunker_roof_n/s/e/c` `minY: 4.8` olduğu için arada `0.40 m` dikey boşluk vardı.
- **Değişiklik (`SNOW_BUNKER_COLLIDERS`):**
  - Aşağıdaki **14 collider** için `maxY: 4.4` → **`maxY: 4.8`**:
    - `bunker_spine_1`, `bunker_spine_2`, `bunker_spine_3`, `bunker_spine_4`, `bunker_spine_5`
    - `bunker_div_n1`, `bunker_div_n2`, `bunker_div_n3`, `bunker_div_n4`
    - `bunker_div_s1`, `bunker_div_s2`, `bunker_div_s3`, `bunker_div_s4`
    - `bunker_div_ce`
  - (`bunker_center_island` `maxY: 2.5` ve `bunker_screen_n/s` `maxY: 3.6` kasıtlı yarım boy taktik paravanlardır, korunur.)

#### B4. Ek Tarama Bulgusu — 2 Katlı Beton Karakol Alt Kat Kör Kuzey Kapı Boşluğu
- **Sorun:** Karakol alt katında (`Y: 0.0..2.9`) `gh_wall_nw` (`X: -23.8..-22.6`) ile `gh_wall_ne` (`X: -19.8..-18.2`) arasında `Z: -14.0..-13.4` boyunca `2.8 m` kapı oyuğu vardı; ancak tam arkasında (`Z: -15.0..-14.0`, `Y: 0.0..3.2`) `gh_ramp_n_13` rampa bloğu bu açıklığı fiziksel olarak tamamen kapatıyordu (içeriden bakıldığında rampa arkasına bakan kör kapı deliği).
- **Değişiklik (`SNOW_WATCHTOWER_COLLIDERS`):**
  - `gh_wall_nw`: `maxX: -22.6` → **`maxX: -19.8`** (`X: -23.8..-19.8, Y: 0.0..2.9, Z: -14.0..-13.4`). `gh_wall_ne` (`X: -19.8..-18.2`) ile `0.00 m` birleşerek alt kat kuzey duvarını temiz kapatır.
  - Üst kat korkulukları `gh_para_nw` ve `gh_para_ne` (`Y: 3.2..4.15`) **değiştirilmez** (kuzey rampasının 2. kat girişi açık kalır); alt katın güney ve doğu kapıları (`2.8 m` ×2) aynen korunur.

### 2.2 Frontend (`frontend/src/game/MapBuilder.ts` — `buildSnowBaseDecor`)

1. **`snow_decor_bridge_truss` — Köprü Rampa Yan Payandaları:**
   - Köprü tabliyesi üzerindeki Warren truss kemerleri `bx = ±4.55` üzerinde kalır (`bridge_curb_w/e` `±4.4..±4.8` üstünde).
   - Rampa yan eğimli payandaları rampa bordürü orta eksenine (`rx = bx < 0 ? -4.31 : 4.31`) oturtulur:
     ```ts
     const rx = bx < 0 ? -4.31 : 4.31;
     pushColoredBeam(acc, [bx, 6.85, -4.8], [rx, 2.2, -8.2], 0.12, trussMid);
     pushColoredBeam(acc, [bx, 6.85, 4.8], [rx, 2.2, 8.2], 0.12, trussMid);
     pushColoredBeam(acc, [rx, 2.2, -8.2], [rx, 0.56, -14.8], 0.09, trussDark);
     pushColoredBeam(acc, [rx, 2.2, 8.2], [rx, 0.56, 14.8], 0.09, trussDark);
     ```
2. **`snow_decor_bridge_truss` — `wt_ramp_s` & `gh_ramp_n` Rampa Korkulukları ve Dikey Dikmeleri:**
   - `wt_ramp_s` yeni `X: [-21.6, -18.8]` bordür orta eksenleri: **`sx ∈ [-21.51, -18.89]`**.
   - `gh_ramp_n` `X: [-22.6, -19.8]` bordür orta eksenleri: **`sx ∈ [-22.51, -19.89]`**.
   - Her iki rampanın iki yanında da havada süzülmemesi için üst korkuluk rayı + orta koruma rayı + **`5` dikey destek dikmesi** (`t ∈ [0, 0.25, 0.5, 0.75, 1]`) eklenir:
     - `wt_ramp_s`:
       - Üst ray: `[sx, 0.95, 26.6]` → `[sx, 4.05, 13.6]` (`halfThickness: 0.055, trussHi`)
       - Orta ray: `[sx, 0.58, 26.6]` → `[sx, 3.65, 13.6]` (`halfThickness: 0.032, trussMid`)
       - 5 dikme (`t = 0, 0.25, 0.5, 0.75, 1`): `z = 26.6 - 13.0 * t`, `y0 = 0.02 + 3.2 * t`, `y1 = 0.95 + 3.1 * t` → `pushColoredBeam(acc, [sx, y0, z], [sx, y1, z], 0.045, trussDark)`
     - `gh_ramp_n`:
       - Üst ray: `[sx, 0.95, -27.0]` → `[sx, 4.05, -14.0]` (`halfThickness: 0.055, trussHi`)
       - Orta ray: `[sx, 0.58, -27.0]` → `[sx, 3.65, -14.0]` (`halfThickness: 0.032, trussMid`)
       - 5 dikme (`t = 0, 0.25, 0.5, 0.75, 1`): `z = -27.0 + 13.0 * t`, `y0 = 0.02 + 3.2 * t`, `y1 = 0.95 + 3.1 * t` → `pushColoredBeam(acc, [sx, y0, z], [sx, y1, z], 0.045, trussDark)`

---

## 3. Sürüm Yükseltme (`v1.8.7`) & Sorumluluk Dağılımı

### 3.1 Backend Sorumluluğu
1. `shared/src/maps/desertMap.ts` — §1.1 tüm değişiklikleri (`259` collider, `DESERT_SMOOTH_RAMPS`, `buildRampSteps`).
2. `shared/src/maps/snowBaseMap.ts` — §2.1 tüm değişiklikleri (`230` collider, `SNOW_BASE_SMOOTH_RAMPS`, `buildSnowRampSteps`).
3. Sürüm güncellemeleri (`1.8.7` / `v1.8.7`):
   - `package.json`, `shared/package.json`, `backend/package.json` → `"1.8.7"`
   - `package-lock.json` kök `version` (satır 3 ve `packages[""]`) → `"1.8.7"`
   - `shared/src/constants.ts` → `APP_VERSION = 'v1.8.7'`
   - `AGENTS.md` → `Aktif Sürüm Hedefi: v1.8.7`
4. Backend test güncellemeleri (test **çalıştırmadan**, yalnızca `tsc --noEmit` / typecheck ile doğrulanacak):
   - Sürüm assertion'ları (`v1.8.6` → `v1.8.7`): `desert-map-v150.test.ts`, `snow-base-v160.test.ts`, `port-map-v140.test.ts`, `map-and-physics.test.ts`, `integration.test.ts`, `ctf-and-variants-v180.test.ts`.
   - `desert-map-v150.test.ts` yeni `v1.8.7` geometri doğrulama testleri:
     - Bedesten kuzey/güney kapıları (`X: 32.4..35.6`, `Z: ±13.2..±9.2`) boyunca `b_bed_spine_n/s` engeli olmadığı ve `b_bed_spine_n/s`'nin `b_bed_part_c_n/s` (`Z = ±5.2`) ile `0.00 m` birleştiği; oyuncunun `X=34.0` hattından kapıdan engelsiz yürüdüğü.
     - `desert_ramp_a_n/s` `X: -52.5..-47.5` (batı sur ile `0.00 m` boşluk), `desert_ramp_short_*` `X: ±13.6..±16.8` (`mid_short_w/e_deck` ile birebir hizalı).
     - `conn_mid_div_n/s` ↔ `base_s_wing_e_red/blue` `Z = ±45.7..±44.5` (`0.00 m` boşluk); `mid_div_*` `Z = ±24.3` (`underpass_in_*` ile `0.00 m` birleşim); `mid_arch_pier_*` `maxY = 5.2`; 4 `mid_short_*_pier_*` desteği; `a_terrace_col_*` `minX = -43.1`.
   - `snow-base-v160.test.ts` yeni `v1.8.7` geometri doğrulama testleri:
     - `snow_ramp_bridge_n/s` `X: -4.4..4.4`, `trench_wall_w2_n/s` `maxX = -4.4`, `trench_wall_e1_n/s` `minX = 4.4`.
     - `wt_rail_e` `maxZ = 13.6` (`wt_post_se` tam destekli), `wt_rail_sw` `maxX = -21.6`, `snow_ramp_wt_s` `X: -21.6..-18.8`, `wt_catwalk_rail_w/e` `Z: -8.2..8.4`.
     - 14 sığınak iç duvarının `maxY = 4.8` (`bunker_roof_*` `minY = 4.8` ile `0.00 m` boşluk).
     - `gh_wall_nw` `maxX = -19.8` (`gh_wall_ne` ile birleşik, alt kat kuzey kör kapı kapalı).

### 3.2 Frontend Sorumluluğu
1. `frontend/src/game/MapBuilder.ts` — §1.2 (`appendDesertDecorMeshes`) ve §2.2 (`buildSnowBaseDecor`) tüm dekor düzeltmeleri; JSDoc draw call / collider yorumları güncel.
2. Sürüm güncellemeleri (`1.8.7` / `v1.8.7`):
   - `frontend/package.json` → `"1.8.7"` (ve `package-lock.json` içindeki `packages["frontend"].version` eğer varsa veya Backend ile çakışmadan temiz tutulur).
3. Frontend test güncellemeleri (`frontend/src/game/__tests__/frontend.test.ts`, test **çalıştırmadan**, yalnızca `npm run typecheck` ve `git diff --check`):
   - Tüm `v1.8.6` / `1.8.6` assertion'ları `v1.8.7` / `1.8.7`.
   - `desert` draw call `23 <= 23`, `snow_base` draw call `22 <= 26` korunur.
   - `desert_decor_timber_pergolas` bounding box'ının havada kalan batı pergolalarına taşmadığı (`min.x >= 16.0`, eski `-33.5` kaldırıldı) ve doğu sokak pergolalarının doğu suruna ulaştığı (`max.x >= 52.4`); `desert_decor_terracotta_cornices` / `quoinCorners`'in `±24.3` ile hizalandığı; `snow_decor_bridge_truss` içinde rampa korkuluk dikmelerinin (`wt_ramp_s` ve `gh_ramp_n`) eklendiği doğrulama assertion'ları eklenir.

---

## 4. Doğrulama ve QA Kriterleri

- **Backend & Frontend:** Kendi alanlarında `npm run typecheck` (ve `git diff --check`) temiz olacak; **vitest suite çalıştırılmayacak**, commit/deploy yapılmayacak.
- **QA/Reviewer (sonraki aşama):**
  - `npm test` (tüm backend + frontend testleri, 0 AABB overlap, 0 spawn LOS, 0 arena-to-spawn LOS, NavGrid erişilebilirliği, rampa yürüyüş testleri).
  - Gerçek WebGL ekran görüntüleriyle görsel kontrol:
    1. Tarihi Kasaba: Bedesten kuzey/güney kapısı içi, A Terası rampası↔batı sur birleşimi, Mid Short rampa/deck/sütun birleşimi, Mid bölme↔alt geçit köşesi, doğu sokak pergolaları.
    2. Karlı Askeri Üs: Orta köprü rampası↔korkuluk/hendek duvarı & payanda birleşimi, Gözetleme Kulesi güney rampası + `wt_post_se` + catwalk köşeleri + rampa korkuluk dikmeleri, Sığınak iç duvar↔tavan birleşimi, Karakol alt kat kuzey duvarı.
