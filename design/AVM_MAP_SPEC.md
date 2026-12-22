# breakshooter — Tek Katlı Kapalı AVM Haritası 3D Ölçü ve AABB Krokisi (`v0.2`)

Bu belge hem `shared/` çarpışma kutularına (`AVM_MAP_COLLIDERS`) hem Three.js 3D sahnesine doğrudan kaynak olacak **metre cinsinden eksiksiz, çakışmasız, Z-simetrik 3D koordinat spesifikasyonunu** içerir.

> **`v0.2` Değişiklik Özeti**:
> 1. **`4v4` için 8 güvenli doğuş noktası (`red_1..red_4`, `blue_1..blue_4`)**: Tam X ve Z simetrik, 6 m'lik spawn kalkan duvarları arkasında, `>= 6.00 m` takım içi aralıklı ve `0` görüş hattı (LOS) garantili.
> 2. **Tırmanılabilir orta ve koridor nesneleri (`1.068 m` zıplama tepe uyumu)**: Tüm `cover_low` (`8` kutu) **`maxY = 0.78 m`**, tüm `cover_med` (`12` kutu, `atrium_fountain_base` dahil) **`maxY = 0.88 m`**, orta fıskiye kulesi (`atrium_fountain_spire`) **`minY = 0.88 m, maxY = 1.72 m`** olarak güncellendi.

---

## 1. Koordinat Sistemi, Ölçüler ve Tasarım Garantileri

- **Koordinat Sistemi (Three.js Sağ El Kuralı)**:
  - `X` ekseni: **Batı (`-X`) ↔ Doğu (`+X`)** — İç alan `[-18.0, +18.0]` (**`36.0 m`** genişlik).
  - `Y` ekseni: **Zemin (`0.0`) ↔ Tavan (`+6.0`)** — Tek katlı, 4 duvar + tavanla tamamen kapalı (**`6.0 m`** tavan yüksekliği).
  - `Z` ekseni: **Kuzey / Kırmızı Spawn (`-Z`) ↔ Güney / Mavi Spawn (`+Z`)** — İç alan `[-26.0, +26.0]` (**`52.0 m`** uzunluk).
- **Bakış Açısı (`yaw`) Sözleşmesi**: Birim ileri vektör `forward = (-Math.sin(yaw), 0, -Math.cos(yaw))`:
  - `yaw = Math.PI` (`3.14159 rad`): Güney (`+Z`) yönüne bakar (**Kırmızı Takım** ve **Poligon** başlangıcı).
  - `yaw = 0`: Kuzey (`-Z`) yönüne bakar (**Mavi Takım** başlangıcı).
- **Matematiksel Garanti Özeti (`v0.2`)**:
  - **Toplam AABB Sayısı**: `58` (tümü kesinlikle örtüşmesiz — `0` Z-fighting, `0` çarpışma çakışması).
  - **Materyal Grubu Sayısı**: `14` (`DESIGN_SYSTEM.md §4.2` ile 1:1 eşli → statik harita en fazla **`14` draw call** ile çizilir).
  - **Simetri**: `Z ↔ -Z` ekseninde `%100` ayna simetrisi (`58` AABB + `8` doğuş noktası).
  - **Minimum Geçit Genişliği**: Tüm yürünebilir geçit ve kapı açıklıkları **`>= 2.00 m`** (oyuncu genişliği `0.70 m` → takılma sıfır).
  - **Spawn Güvenliği (`4v4`)**: Her iki spawn odasında **3 ayrı çıkış** (`3.6 m` genişliğinde) ve **`4`'er doğuş noktası** bulunur; arenadan (`Z ∈ [-12, +12]`, `X ∈ [-17.5, +17.5]`) 8 doğuş noktasının tamamına (merkez ve oyuncu kutusu köşeleri dahil) doğrudan görüş hattı (**LOS**) **`0`**'dır.

---

## 2. Siper ve Tırmanma Yükseklik Katmanları (`v0.2` — Zıplama Tepe `1.068 m` Uyumu)

Oyuncu zıplama kinematiği (`jumpVelocity = 6.2 m/s`, `gravity = 18.0 m/s²`) ile tepe yüksekliği **`H_jump = v₀² / (2g) = 38.44 / 36.0 ≈ 1.068 m`**'dir. `v0.2`'de orta meydan ve yan koridorlardaki tüm siperler akıcı dikey oynanış için rahatça zıplanabilecek yüksekliğe çekilmiştir:

| Katman (`category`) | Yükseklik (`minY → maxY`) | Kutu Sayısı | Zıplama & Siper Rolü (`Ayakta 1.80 m / Göz 1.62 m` · `Eğilirken 1.25 m / Göz 1.06 m`) |
| :--- | :--- | :---: | :--- |
| **`cover_low`** | **`0.00 → 0.78 m`** | `8` | Banklar ve alçak masalar (`atrium_bench_*`, `shop_table_low_*`, `food_col_bench_*`). Zıplama payı **`+0.288 m`** → tek zıplamayla çok rahat çıkılır; eğilirken bacakları/alt gövdeyi korur. |
| **`cover_med`** | **`0.00 → 0.88 m`** | `12` | Çiçeklikler (`atrium_planter_c_*`), fıskiye tabanı (`atrium_fountain_base`), koridor tezgahları/servis barları/ada/sipariş bankosu/masa paravanları (`div_w_counter_*`, `div_e_counter_*`, `shop_mid_island`, `food_side_stall_*`, `food_divider_mid_*`). Zıplama payı **`+0.188 m`** → tek zıplamayla rahatça üstüne çıkılır veya üstünden atlanır; eğilirken gövdenin ~%70'ini koruyarak nişan imkânı verir. |
| **Fıskiye Kulesi (`atrium_fountain_spire`)** | **`0.88 → 1.72 m`** (`ΔY = 0.84 m`) | `1` | Fıskiye tabanından (`Y = 0.88 m`) ikinci bir zıplamayla (`0.84 m <= 1.068 m`, **`+0.228 m`** pay) **en tepesine çıkılabilir**! Tepede ayakta kafa `3.52 m < 6.00 m` (tavana `2.48 m` boşluk). |
| **`wall` / `pillar`** | **`0.00 → 3.20 / 6.00 m`** | `35` | Tam boy duvarlar, mağaza vitrinleri, spawn kalkanları ve AVM taşıyıcı kolonları. Zıplamayla aşılamaz; görüş hatlarını ve spawn güvenliğini korur. |
| **`floor` / `ceiling`** | `-0.50 → 0.00` / `6.00 → 6.50` | `2` | Kapalı AVM tek katlı zemini ve tavanı. |

---

## 3. Üstten Görünüm Krokisi (`v0.2`, Ölçekli: `1 karakter X = 1 m`, `1 satır Z = 2 m`)

`#` = Tam boy duvar/kolon (`3.2–6.0 m`) · `=` = Orta tırmanılabilir siper (`0.88 m`) · `~` = Alçak tırmanılabilir siper (`0.78 m`) · `^` = Fıskiye kulesi (`0.88→1.72 m`) · `.` = Açık zemin · `R` = Kırmızı Doğuş (`4`) · `B` = Mavi Doğuş (`4`) · `P` = Poligon Başlangıcı

```text
         Batı: Mağaza [-18..-8.5]   Orta Meydan [-7.5..+7.5]   Doğu: Yemek/Kolon [+8.5..+18]
         -18       -8   0   +8       +18
         +------------------------------------+
Z=-26..-24|....................................|  <- Kırmızı Spawn Odası (Kuzey, Z=-26..-19.5)
Z=-24..-22|...............R.....R..............|     red_2 (-3.0, -24.0) | red_3 (+3.0, -24.0)
Z=-22..-20|.........R.................R........|     red_1 (-9.2, -21.2) | red_4 (+9.2, -21.2)
Z=-20..-18|###...##########....##########...###|  <- 3 Çıkış: Batı[-15.6..-12] Orta[-1.8..+1.8] Doğu[+12..+15.6]
Z=-18..-16|..............########..............|  <- Orta Anti-LOS Paravanı (Z=-16.4..-15.6)
Z=-16..-14|...###........########........###...|  <- Batı/Doğu Giriş Sütunları (Z=-14.8..-13.8)
Z=-14..-12|.........##.......P......##.........|  <- Kuzey Bağlantı Geçidi · Poligon P(0,-13.5)
Z=-12..-10|##.......##..............##.......==|
Z=-10.. -8|##..~~~..##..~~......~~..##.......==|  <- Atrium Bankları (0.78m) & Mağaza Stantları
Z= -8.. -6|....~~~..==.....====.....==..~##..==|  <- Koridor Arası 0.88m Tırmanılabilir Tezgah/Barlar
Z= -6.. -4|..##.....##..............##.........|
Z= -4.. -2|.........##..............##.===.....|  <- Orta Bağlantı Geçidi (Z=-3.5..+3.5)
Z= -2.. +0|###..==.........=^^=..........##..##|  <- Merkezi Fıskiye (0.88m havuz + 0.88→1.72m kule)
Z= +0.. +2|###..==.........=^^=..........##..##|
Z= +2.. +4|.........##..............##.===.....|
Z= +4.. +6|..##.....##..............##.........|
Z= +6.. +8|....~~~..==.....====.....==..~##..==|
Z= +8..+10|##..~~~..##..~~......~~..##.......==|
Z=+10..+12|##.......##..............##.......==|
Z=+12..+14|.........##..............##.........|  <- Güney Bağlantı Geçidi
Z=+14..+16|...###........########........###...|
Z=+16..+18|..............########..............|
Z=+18..+20|###...##########....##########...###|  <- Mavi Spawn 3 Çıkış
Z=+20..+22|.........B.................B........|     blue_1 (-9.2, +21.2) | blue_4 (+9.2, +21.2)
Z=+22..+24|...............B.....B..............|     blue_2 (-3.0, +24.0) | blue_3 (+3.0, +24.0)
Z=+24..+26|....................................|  <- Mavi Spawn Odası (Güney, Z=+19.5..+26)
         +------------------------------------+
```

---

## 4. Bölge Özellikleri ve `v0.2` Dikey Çatışma Hatları

1. **Kırmızı Spawn (Kuzey, `Z: -26.0..-19.5`) & Mavi Spawn (Güney, `Z: +19.5..+26.0`)**:
   - `4v4` maç akışında `red_1`/`blue_1` Batı Mağaza çıkışına (`~4.4 m`), `red_2` & `red_3` / `blue_2` & `blue_3` Orta Meydan çıkışına (`~4.8 m`), `red_4`/`blue_4` Doğu Yemek çıkışına (`~4.4 m`) doğal olarak dağılır.
   - 8 noktanın tamamı `6.0 m`'lik `spawn_wall_mw_*` ve `spawn_wall_me_*` kalkan duvarlarının doğrudan arkasındadır.
2. **Orta Meydan / Atrium (`X: -7.5..+7.5`, `Z: -15.6..+15.6`)**:
   - Merkezdeki iki kademeli fıskiye (`0.88 m` taş havuz + `1.72 m` su kulesi) artık tırmanılabilir yüksek görüş noktası oluşturur; ancak havadayken artan atış dağılımı (`airSpreadMultiplier`) zıplayarak spam ateşini dengeler.
   - Yan koridorlara bakan vitrin tezgahları (`div_w_counter_*`) ve servis barları (`div_e_counter_*`) `0.88 m` yüksekliğiyle hem siper hem hızlı atlama geçişi olarak çalışır.
3. **Mağaza Koridoru — Batı (`X: -18.0..-8.5`)**:
   - `5–14 m` yakın-orta mesafe köşeleri, `0.88 m` orta ürün adası ve `0.78 m` alçak stantlar. **`Beretta Superpoze`** ve **`M11 UZI`** için ideal.
4. **Yemek / Kolon Koridoru — Doğu (`X: +8.5..+18.0`)**:
   - `18–32 m` temiz dikey nişan hatları, `6.0 m` kolonlar, `0.78 m` kolon bankları ve `0.88 m` sipariş/masa tezgahları. **`Sarsılmaz MPT-76`** için ideal.

---

## 5. Eksiksiz 58 AABB Çarpışma ve Sahne Kutusu Tablosu (`AVM_MAP_COLLIDERS` — `v0.2`)

Her satır `shared/src/map.ts`, fizik çarpışması, ray-AABB görüş engeli (hitscan) ve Three.js statik geometri birleştirmesi için tek kaynaktır. **58 kutunun tamamı çakışmasızdır (`0` overlap) ve `%100` Z-simetriktir.** `v0.2`'de güncellenen `21` kutu satır sonunda `*(v0.2)*` ile işaretlenmiştir.

| ID | Bölge | Kategori | Materyal ID | `minX` | `maxX` | `minY` | `maxY` | `minZ` | `maxZ` | Açıklama |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `shell_floor` | `shell` | `floor` | `mall_floor_tile` | `-18.5` | `18.5` | `-0.50` | `0.00` | `-26.5` | `26.5` | Kapalı AVM tek katlı zemin |
| `shell_ceiling` | `shell` | `ceiling` | `mall_ceiling_grid` | `-18.5` | `18.5` | `6.00` | `6.50` | `-26.5` | `26.5` | Kapalı AVM tavanı (`Y=6.0m`) |
| `shell_wall_w` | `shell` | `wall` | `mall_wall_base` | `-18.5` | `-18.0` | `0.00` | `6.00` | `-26.0` | `26.0` | Batı dış duvarı |
| `shell_wall_e` | `shell` | `wall` | `mall_wall_base` | `18.0` | `18.5` | `0.00` | `6.00` | `-26.0` | `26.0` | Doğu dış duvarı |
| `shell_wall_n` | `shell` | `wall` | `spawn_wall_red` | `-18.5` | `18.5` | `0.00` | `6.00` | `-26.5` | `-26.0` | Kuzey dış duvarı (Kırmızı Spawn) |
| `shell_wall_s` | `shell` | `wall` | `spawn_wall_blue` | `-18.5` | `18.5` | `0.00` | `6.00` | `26.0` | `26.5` | Güney dış duvarı (Mavi Spawn) |
| `spawn_wall_fw_n` | `spawn` | `wall` | `mall_wall_base` | `-18.0` | `-15.6` | `0.00` | `6.00` | `-19.5` | `-18.5` | Kırmızı spawn batı köşe duvarı |
| `spawn_wall_fw_s` | `spawn` | `wall` | `mall_wall_base` | `-18.0` | `-15.6` | `0.00` | `6.00` | `18.5` | `19.5` | Mavi spawn batı köşe duvarı |
| `spawn_wall_mw_n` | `spawn` | `wall` | `mall_wall_base` | `-12.0` | `-1.8` | `0.00` | `6.00` | `-19.5` | `-18.5` | Kırmızı spawn sol ana kalkan duvar |
| `spawn_wall_mw_s` | `spawn` | `wall` | `mall_wall_base` | `-12.0` | `-1.8` | `0.00` | `6.00` | `18.5` | `19.5` | Mavi spawn sol ana kalkan duvar |
| `spawn_wall_me_n` | `spawn` | `wall` | `mall_wall_base` | `1.8` | `12.0` | `0.00` | `6.00` | `-19.5` | `-18.5` | Kırmızı spawn sağ ana kalkan duvar |
| `spawn_wall_me_s` | `spawn` | `wall` | `mall_wall_base` | `1.8` | `12.0` | `0.00` | `6.00` | `18.5` | `19.5` | Mavi spawn sağ ana kalkan duvar |
| `spawn_wall_fe_n` | `spawn` | `wall` | `mall_wall_base` | `15.6` | `18.0` | `0.00` | `6.00` | `-19.5` | `-18.5` | Kırmızı spawn doğu köşe duvarı |
| `spawn_wall_fe_s` | `spawn` | `wall` | `mall_wall_base` | `15.6` | `18.0` | `0.00` | `6.00` | `18.5` | `19.5` | Mavi spawn doğu köşe duvarı |
| `spawn_baffle_mid_n` | `atrium` | `wall` | `mall_wall_base` | `-3.6` | `3.6` | `0.00` | `3.40` | `-16.4` | `-15.6` | Kuzey orta çıkış anti-LOS paravanı |
| `spawn_baffle_mid_s` | `atrium` | `wall` | `mall_wall_base` | `-3.6` | `3.6` | `0.00` | `3.40` | `15.6` | `16.4` | Güney orta çıkış anti-LOS paravanı |
| `west_entry_kiosk_n` | `shops` | `pillar` | `shop_facade_teal` | `-15.0` | `-12.6` | `0.00` | `3.20` | `-14.8` | `-13.8` | Kuzey mağaza giriş vitrin sütunu |
| `west_entry_kiosk_s` | `shops` | `pillar` | `shop_facade_teal` | `-15.0` | `-12.6` | `0.00` | `3.20` | `13.8` | `14.8` | Güney mağaza giriş vitrin sütunu |
| `east_entry_pillar_n` | `food` | `pillar` | `mall_column` | `12.6` | `15.0` | `0.00` | `6.00` | `-14.8` | `-13.8` | Kuzey yemek giriş taşıyıcı kolonu |
| `east_entry_pillar_s` | `food` | `pillar` | `mall_column` | `12.6` | `15.0` | `0.00` | `6.00` | `13.8` | `14.8` | Güney yemek giriş taşıyıcı kolonu |
| `div_w_outer_n` | `shops` | `wall` | `shop_facade_teal` | `-8.5` | `-7.5` | `0.00` | `6.00` | `-12.5` | `-9.0` | Batı-Orta kuzey dış bölme duvarı |
| `div_w_outer_s` | `shops` | `wall` | `shop_facade_teal` | `-8.5` | `-7.5` | `0.00` | `6.00` | `9.0` | `12.5` | Batı-Orta güney dış bölme duvarı |
| `div_w_counter_n` | `shops` | `cover_med` | `cover_counter_tile` | `-8.5` | `-7.5` | `0.00` | **`0.88`** | `-9.0` | `-6.0` | Batı-Orta kuzey vitrin tezgahı `*(v0.2)*` |
| `div_w_counter_s` | `shops` | `cover_med` | `cover_counter_tile` | `-8.5` | `-7.5` | `0.00` | **`0.88`** | `6.0` | `9.0` | Batı-Orta güney vitrin tezgahı `*(v0.2)*` |
| `div_w_inner_n` | `shops` | `wall` | `shop_facade_coral` | `-8.5` | `-7.5` | `0.00` | `6.00` | `-6.0` | `-3.5` | Batı-Orta kuzey iç bölme duvarı |
| `div_w_inner_s` | `shops` | `wall` | `shop_facade_coral` | `-8.5` | `-7.5` | `0.00` | `6.00` | `3.5` | `6.0` | Batı-Orta güney iç bölme duvarı |
| `div_e_outer_n` | `food` | `wall` | `food_facade_warm` | `7.5` | `8.5` | `0.00` | `6.00` | `-12.5` | `-9.5` | Doğu-Orta kuzey dış bölme duvarı |
| `div_e_outer_s` | `food` | `wall` | `food_facade_warm` | `7.5` | `8.5` | `0.00` | `6.00` | `9.5` | `12.5` | Doğu-Orta güney dış bölme duvarı |
| `div_e_counter_n` | `food` | `cover_med` | `cover_counter_tile` | `7.5` | `8.5` | `0.00` | **`0.88`** | `-9.5` | `-5.5` | Doğu-Orta kuzey servis barı `*(v0.2)*` |
| `div_e_counter_s` | `food` | `cover_med` | `cover_counter_tile` | `7.5` | `8.5` | `0.00` | **`0.88`** | `5.5` | `9.5` | Doğu-Orta güney servis barı `*(v0.2)*` |
| `div_e_inner_n` | `food` | `pillar` | `mall_column` | `7.5` | `8.5` | `0.00` | `6.00` | `-5.5` | `-3.5` | Doğu-Orta kuzey kolon duvarı |
| `div_e_inner_s` | `food` | `pillar` | `mall_column` | `7.5` | `8.5` | `0.00` | `6.00` | `3.5` | `5.5` | Doğu-Orta güney kolon duvarı |
| `atrium_fountain_base` | `atrium` | `cover_med` | `fountain_stone` | `-2.2` | `2.2` | `0.00` | **`0.88`** | `-2.2` | `2.2` | Merkezi fıskiye taş havuz tabanı `*(v0.2)*` |
| `atrium_fountain_spire` | `atrium` | `pillar` | `fountain_water` | `-0.9` | `0.9` | **`0.88`** | **`1.72`** | `-0.9` | `0.9` | Merkezi fıskiye kulesi (`2.` zıplamayla çıkılır) `*(v0.2)*` |
| `atrium_bench_w_n` | `atrium` | `cover_low` | `cover_wood_bench` | `-5.2` | `-3.2` | `0.00` | **`0.78`** | `-9.5` | `-8.5` | Atrium kuzey-batı bank `*(v0.2)*` |
| `atrium_bench_w_s` | `atrium` | `cover_low` | `cover_wood_bench` | `-5.2` | `-3.2` | `0.00` | **`0.78`** | `8.5` | `9.5` | Atrium güney-batı bank `*(v0.2)*` |
| `atrium_bench_e_n` | `atrium` | `cover_low` | `cover_wood_bench` | `3.2` | `5.2` | `0.00` | **`0.78`** | `-9.5` | `-8.5` | Atrium kuzey-doğu bank `*(v0.2)*` |
| `atrium_bench_e_s` | `atrium` | `cover_low` | `cover_wood_bench` | `3.2` | `5.2` | `0.00` | **`0.78`** | `8.5` | `9.5` | Atrium güney-doğu bank `*(v0.2)*` |
| `atrium_planter_c_n` | `atrium` | `cover_med` | `cover_planter_green` | `-1.6` | `1.6` | `0.00` | **`0.88`** | `-6.8` | `-5.8` | Atrium kuzey orta çiçeklik `*(v0.2)*` |
| `atrium_planter_c_s` | `atrium` | `cover_med` | `cover_planter_green` | `-1.6` | `1.6` | `0.00` | **`0.88`** | `5.8` | `6.8` | Atrium güney orta çiçeklik `*(v0.2)*` |
| `shop_vitrine_wall_n` | `shops` | `wall` | `shop_facade_teal` | `-18.0` | `-16.2` | `0.00` | `3.20` | `-11.0` | `-8.0` | Batı kuzey mağaza vitrini |
| `shop_vitrine_wall_s` | `shops` | `wall` | `shop_facade_teal` | `-18.0` | `-16.2` | `0.00` | `3.20` | `8.0` | `11.0` | Batı güney mağaza vitrini |
| `shop_center_booth` | `shops` | `wall` | `shop_facade_coral` | `-18.0` | `-15.6` | `0.00` | `3.20` | `-2.0` | `2.0` | Batı orta arcade mağaza çıkıntısı |
| `shop_mid_island` | `shops` | `cover_med` | `cover_counter_tile` | `-13.2` | `-11.2` | `0.00` | **`0.88`** | `-1.5` | `1.5` | Mağaza orta ürün teşhir adası `*(v0.2)*` |
| `shop_table_low_n` | `shops` | `cover_low` | `cover_wood_bench` | `-13.6` | `-11.2` | `0.00` | **`0.78`** | `-8.4` | `-7.4` | Mağaza kuzey alçak stant `*(v0.2)*` |
| `shop_table_low_s` | `shops` | `cover_low` | `cover_wood_bench` | `-13.6` | `-11.2` | `0.00` | **`0.78`** | `7.4` | `8.4` | Mağaza güney alçak stant `*(v0.2)*` |
| `shop_pillar_mid_n` | `shops` | `pillar` | `shop_facade_coral` | `-15.8` | `-14.4` | `0.00` | `3.20` | `-5.2` | `-4.0` | Mağaza kuzey iç sütunu |
| `shop_pillar_mid_s` | `shops` | `pillar` | `shop_facade_coral` | `-15.8` | `-14.4` | `0.00` | `3.20` | `4.0` | `5.2` | Mağaza güney iç sütunu |
| `food_center_stall` | `food` | `wall` | `food_facade_warm` | `16.4` | `18.0` | `0.00` | `3.20` | `-2.2` | `2.2` | Yemek katı orta mutfak tezgahı (`3.2m`) |
| `food_side_stall_n` | `food` | `cover_med` | `cover_counter_tile` | `16.4` | `18.0` | `0.00` | **`0.88`** | `-11.0` | `-7.0` | Yemek katı kuzey sipariş bankosu `*(v0.2)*` |
| `food_side_stall_s` | `food` | `cover_med` | `cover_counter_tile` | `16.4` | `18.0` | `0.00` | **`0.88`** | `7.0` | `11.0` | Yemek katı güney sipariş bankosu `*(v0.2)*` |
| `food_col_mid_n` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `-8.0` | `-6.8` | Yemek koridoru kuzey kolonu |
| `food_col_mid_s` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `6.8` | `8.0` | Yemek koridoru güney kolonu |
| `food_col_center` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `-0.6` | `0.6` | Yemek koridoru merkez kolonu |
| `food_col_bench_n` | `food` | `cover_low` | `cover_wood_bench` | `11.0` | `12.6` | `0.00` | **`0.78`** | `-7.9` | `-6.9` | Kuzey kolon bitişik bank `*(v0.2)*` |
| `food_col_bench_s` | `food` | `cover_low` | `cover_wood_bench` | `11.0` | `12.6` | `0.00` | **`0.78`** | `6.9` | `7.9` | Güney kolon bitişik bank `*(v0.2)*` |
| `food_divider_mid_n` | `food` | `cover_med` | `cover_counter_tile` | `10.6` | `12.4` | `0.00` | **`0.88`** | `-4.2` | `-3.2` | Yemek katı kuzey masa paravanı `*(v0.2)*` |
| `food_divider_mid_s` | `food` | `cover_med` | `cover_counter_tile` | `10.6` | `12.4` | `0.00` | **`0.88`** | `3.2` | `4.2` | Yemek katı güney masa paravanı `*(v0.2)*` |

---

## 6. 4v4 Takım Doğuş Noktaları (`SPAWN_POINTS` — `v0.2`, Toplam 8 Nokta)

Her takım için `4v4` kapasitesini çakışmasız karşılayan, hem `X ↔ -X` hem `Z ↔ -Z` simetrik **`4`'er doğuş noktası**:
- **Minimum duvar açıklığı**: `1.70 m` (merkezden duvara; oyuncu kutusu kenarından `>= 1.35 m`).
- **Minimum takım içi mesafe**: **`6.00 m`** (`red_2 ↔ red_3 = 6.00 m`, `red_1 ↔ red_2 = 6.80 m`, `red_3 ↔ red_4 = 6.80 m`, `red_1 ↔ red_4 = 18.40 m`).
- **Doğrudan görüş hattı (LOS) garantisi**: Arenanın tamamından (`Z ∈ [-12.0, +12.0]`, `X ∈ [-17.5, +17.5]`, `0.5 m` ızgara, oyuncu kutusunun merkezi + 4 köşesi dahil) 8 doğuş noktasına **`0` açık görüş hattı**. Her noktanın tam önünde `6.0 m` yüksekliğinde spawn kalkan duvarı bulunur.

| ID | Takım | `x` | `y` | `z` | `yaw (rad)` | Bakış Yönü | Önündeki Kalkan Duvarı | En Yakın Duvar Açıklığı |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- | :--- | ---: |
| `red_1` | `red` | `-9.2` | `0.0` | `-21.2` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_wall_mw_n` (`1.70 m`) | `1.70 m` |
| `red_2` | `red` | `-3.0` | `0.0` | `-24.0` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_wall_mw_n` (`4.50 m`) | `2.00 m` |
| `red_3` | `red` | `3.0` | `0.0` | `-24.0` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_wall_me_n` (`4.50 m`) | `2.00 m` |
| `red_4` | `red` | `9.2` | `0.0` | `-21.2` | `3.14159` (`Math.PI`) | Güney (`+Z`) | `spawn_wall_me_n` (`1.70 m`) | `1.70 m` |
| `blue_1` | `blue` | `-9.2` | `0.0` | `21.2` | `0.0` | Kuzey (`-Z`) | `spawn_wall_mw_s` (`1.70 m`) | `1.70 m` |
| `blue_2` | `blue` | `-3.0` | `0.0` | `24.0` | `0.0` | Kuzey (`-Z`) | `spawn_wall_mw_s` (`4.50 m`) | `2.00 m` |
| `blue_3` | `blue` | `3.0` | `0.0` | `24.0` | `0.0` | Kuzey (`-Z`) | `spawn_wall_me_s` (`4.50 m`) | `2.00 m` |
| `blue_4` | `blue` | `9.2` | `0.0` | `21.2` | `0.0` | Kuzey (`-Z`) | `spawn_wall_me_s` (`1.70 m`) | `1.70 m` |

*(Yeniden doğuşta sunucu, o an canlı takım arkadaşlarına en uzak veya en boş doğuş noktasını seçer.)*

---

## 7. Poligon Antrenman Başlangıç ve 12 Hedef Manken Koordinatları (`POLIGON_TARGETS`)

- **Poligon Başlangıcı (`POLIGON_SPAWN`)**: `x = 0.0`, `y = 0.0`, `z = -13.5`, `yaw = Math.PI` (Orta Meydan kuzey girişi, güneye bakar; `0` çakışma).
- **12 Hedef Manken (`100 HP`, yıkılınca `3.0 sn` sonra dikilir)**: Tüm koordinatlar güncellenmiş `58` AABB ile çakışmasızdır (`>= 1.00 m` duvar açıklığı).

| ID | Bölge | `x` | `y` | `z` | Duruş | Yükseklik | Başlangıçtan Mesafe & Test Amacı (`v0.2`) |
| :--- | :--- | ---: | ---: | ---: | :--- | ---: | :--- |
| `pt_atrium_close_l` | `atrium` | `-3.0` | `0.0` | `-7.5` | `standing` | `1.80 m` | `6.7 m` — **Beretta Superpoze** yakın mesafe saçma (`8×11`) testi |
| `pt_atrium_close_r` | `atrium` | `3.0` | `0.0` | `-7.5` | `standing` | `1.80 m` | `6.7 m` — **Beretta Superpoze** yakın mesafe saçma testi |
| `pt_atrium_cover_c` | `atrium` | `0.0` | `0.0` | `-4.8` | `standing` | `1.80 m` | `8.7 m` — `0.88 m` çiçeklik arkası üst gövde testi |
| `pt_atrium_mid_l` | `atrium` | `-4.5` | `0.0` | `-1.5` | `standing` | `1.80 m` | `12.8 m` — **M11 UZI** / **Sarsılmaz MPT-76** orta menzil |
| `pt_atrium_mid_r` | `atrium` | `4.5` | `0.0` | `-1.5` | `standing` | `1.80 m` | `12.8 m` — **M11 UZI** / **Sarsılmaz MPT-76** orta menzil |
| `pt_atrium_far_l` | `atrium` | `-3.8` | `0.0` | `7.5` | `standing` | `1.80 m` | `21.3 m` — **Sarsılmaz MPT-76** uzak mesafe ve havada atış dağılımı testi |
| `pt_atrium_far_r` | `atrium` | `3.8` | `0.0` | `7.5` | `standing` | `1.80 m` | `21.3 m` — **Sarsılmaz MPT-76** uzak mesafe testi |
| `pt_west_close` | `shops` | `-11.0` | `0.0` | `-10.5` | `standing` | `1.80 m` | Mağaza koridoru yakın köşe çatışma testi |
| `pt_west_cover` | `shops` | `-12.4` | `0.0` | `-6.2` | `crouching` | `1.25 m` | `0.78 m` alçak stant arkası eğilmiş hedef testi |
| `pt_west_mid` | `shops` | `-10.0` | `0.0` | `3.5` | `standing` | `1.80 m` | Mağaza koridoru `0.88 m` orta ada yanı hedef |
| `pt_east_mid` | `food` | `10.0` | `0.0` | `-9.5` | `standing` | `1.80 m` | Yemek koridoru kolon önü orta menzil |
| `pt_east_long` | `food` | `9.8` | `0.0` | `11.5` | `standing` | `1.80 m` | Yemek koridoru uzun nişan hattı (`~26 m`) |
