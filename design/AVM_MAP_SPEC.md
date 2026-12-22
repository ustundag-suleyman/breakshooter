# breakshooter — Tek Katlı Kapalı AVM Haritası 3D Ölçü ve AABB Krokisi (`v0.1`)

Bu belge hem `shared/` çarpışma kutularına (`AVM_MAP_COLLIDERS`) hem Three.js 3D sahnesine doğrudan kaynak olacak **metre cinsinden eksiksiz, çakışmasız, Z-simetrik 3D koordinat spesifikasyonunu** içerir.

---

## 1. Koordinat Sistemi, Ölçüler ve Tasarım Garantileri

- **Koordinat Sistemi (Three.js Sağ El Kuralı)**:
  - `X` ekseni: **Batı (`-X`) ↔ Doğu (`+X`)** — İç alan `[-18.0, +18.0]` (**`36.0 m`** genişlik).
  - `Y` ekseni: **Zemin (`0.0`) ↔ Tavan (`+6.0`)** — Tek katlı, 4 duvar + tavanla tamamen kapalı (**`6.0 m`** tavan yüksekliği).
  - `Z` ekseni: **Kuzey / Kırmızı Spawn (`-Z`) ↔ Güney / Mavi Spawn (`+Z`)** — İç alan `[-26.0, +26.0]` (**`52.0 m`** uzunluk).
- **Bakış Açısı (`yaw`) Sözleşmesi**: Three.js kamera standardına göre birim ileri vektör `forward = (-Math.sin(yaw), 0, -Math.cos(yaw))`:
  - `yaw = Math.PI` (`3.14159 rad`): Güney (`+Z`) yönüne bakar (**Kırmızı Takım** ve **Poligon** başlangıcı).
  - `yaw = 0`: Kuzey (`-Z`) yönüne bakar (**Mavi Takım** başlangıcı).
- **Matematiksel Garanti Özeti**:
  - **Toplam AABB Sayısı**: `58` (tümü kesinlikle örtüşmesiz — `0` Z-fighting, `0` çarpışma çakışması).
  - **Materyal Grubu Sayısı**: `14` (`DESIGN_SYSTEM.md §4.2` ile 1:1 eşli → statik harita en fazla **`14` draw call** ile çizilir).
  - **Simetri**: `Z ↔ -Z` ekseninde `%100` ayna simetrisi (Kırmızı ve Mavi takımların tüm koridorlara koşu mesafeleri birebir eşittir).
  - **Minimum Geçit Genişliği**: Tüm yürünebilir geçit ve kapı açıklıkları **`>= 2.00 m`** (oyuncu genişliği `0.70 m` → takılma sıfır).
  - **Spawn Güvenliği**: Her iki spawn odasında **3 ayrı çıkış** (`3.6 m` genişliğinde) bulunur; rakip yarı alandan ve orta koridorlardan (`Z ∈ [-12, +12]`) herhangi bir doğuş noktasına doğrudan görüş hattı (**LOS**) **`0`**'dır.

---

## 2. Siper Yükseklik Katmanları (Eğilme ve Zıplama Uyumu)

| Katman (`category`) | Yükseklik (`maxY`) | Oynanış Rolü (`Ayakta 1.80m / Göz 1.62m` · `Eğilirken 1.25m / Göz 1.06m` · `Zıplama ~1.07m`) |
| :--- | :--- | :--- |
| **`cover_low`** | **`1.00 m`** | Alçak bank/stant. Eğilirken (`göz 1.06m`) üstünden dar nişan alınabilir; zıplayarak (`1.07m`) üstüne çıkılabilir. |
| **`cover_med`** | **`1.15 m`** | Bel hizası tezgah/çiçeklik/fıskiye. Ayakta (`göz 1.62m`) üstünden ateş edilir; eğilirken (`göz 1.06m < 1.15m`) şarjör doldurmak için **tam gizlenme** sağlar; üstüne zıplanamaz. |
| **`wall` / `pillar`** | **`3.20 m – 6.00 m`** | Tam boy duvar, vitrin ve AVM taşıyıcı kolonları. Zıplamayla bile üstünden aşılamaz; uzun görüş hatlarını ve spawn çıkışlarını keser. |

---

## 3. Üstten Görünüm Krokisi (Ölçekli, `1 karakter X = 1m`, `1 satır Z = 2m`)

`#` = Tam boy duvar/kolon (`3.2–6.0m`) · `=` = Bel hizası siper (`1.15m`) · `~` = Alçak siper (`1.00m`) · `.` = Açık zemin · `R` = Kırmızı Doğuş · `B` = Mavi Doğuş · `P` = Poligon Başlangıcı

```text
         Batı: Mağaza [-18..-8.5]   Orta Meydan [-7.5..+7.5]   Doğu: Yemek/Kolon [+8.5..+18]
         -18       -8   0   +8       +18
         +------------------------------------+
Z=-26..-24|....................................|  <- Kırmızı Spawn Odası (Kuzey, Z=-26..-19.5)
Z=-24..-22|..................R.................|     red_2 (0, -23.5)
Z=-22..-20|...........R.............R..........|     red_1 (-7, -21.2) | red_3 (+7, -21.2)
Z=-20..-18|###...##########....##########...###|  <- 3 Çıkış: Batı[-15.6..-12] Orta[-1.8..+1.8] Doğu[+12..+15.6]
Z=-18..-16|..............########..............|  <- Orta Anti-LOS Paravanı (Z=-16.4..-15.6)
Z=-16..-14|...###........########........###...|  <- Batı/Doğu Giriş Sütunları (Z=-14.8..-13.8)
Z=-14..-12|.........##.......P......##.........|  <- Kuzey Bağlantı Geçidi · Poligon Başlangıcı P(0,-13.5)
Z=-12..-10|##.......##..............##.......==|
Z=-10.. -8|##..~~~..##..~~......~~..##.......==|  <- Atrium Bankları (1.0m) & Mağaza Stantları
Z= -8.. -6|....~~~..==.....====.....==..~##..==|  <- Koridor Arası 1.15m Vitrin/Servis Pencereleri
Z= -6.. -4|..##.....##..............##.........|
Z= -4.. -2|.........##..............##.===.....|  <- Orta Bağlantı Geçidi (Z=-3.5..+3.5)
Z= -2.. +0|###..==.........=##=..........##..##|  <- Merkezi Fıskiye (1.15m havuz + 3.4m su sütunu)
Z= +0.. +2|###..==.........=##=..........##..##|
Z= +2.. +4|.........##..............##.===.....|
Z= +4.. +6|..##.....##..............##.........|
Z= +6.. +8|....~~~..==.....====.....==..~##..==|
Z= +8..+10|##..~~~..##..~~......~~..##.......==|
Z=+10..+12|##.......##..............##.......==|
Z=+12..+14|.........##..............##.........|  <- Güney Bağlantı Geçidi
Z=+14..+16|...###........########........###...|
Z=+16..+18|..............########..............|
Z=+18..+20|###...##########....##########...###|  <- Mavi Spawn 3 Çıkış
Z=+20..+22|...........B.............B..........|     blue_1 (-7, +21.2) | blue_3 (+7, +21.2)
Z=+22..+24|..................B.................|     blue_2 (0, +23.5)
Z=+24..+26|....................................|  <- Mavi Spawn Odası (Güney, Z=+19.5..+26)
         +------------------------------------+
```

---

## 4. Bölge Özellikleri ve Çatışma Hatları

1. **Kırmızı Spawn (Kuzey, `Z: -26.0..-19.5`) & Mavi Spawn (Güney, `Z: +19.5..+26.0`)**:
   - `36m × 6.5m` geniş iç hacim, 3 bağımsız `3.6m` çıkış: **Batı Mağaza (`X: -15.6..-12.0`)**, **Orta Meydan (`X: -1.8..+1.8`)**, **Doğu Yemek (`X: +12.0..+15.6`)**.
   - Her çıkışın `2.1–3.7m` önünde anti-LOS paravan/sütun bulunur (`spawn_baffle_mid`, `west_entry_kiosk`, `east_entry_pillar`); spawn-kill engellenir.
2. **Orta Meydan / Atrium (`X: -7.5..+7.5`, `Z: -15.6..+15.6`)**:
   - Merkezde `(0, 0)` fıskiye (`4.4m × 4.4m × 1.15m` havuz + `1.8m × 1.8m × 3.4m` su sütunu).
   - Kuzey/Güney `1.15m` çiçeklikler (`atrium_planter_c`) ve 4 simetrik `1.00m` ahşap bank (`atrium_bench_w/e`).
   - Her iki yan koridora 3 açık geçit + 2 adet `1.15m` boylu vitrin/bar tezgahı penceresi ile dinamik çapraz ateş.
3. **Mağaza Koridoru — Batı (`X: -18.0..-8.5`)**:
   - `5–14m` yakın-orta mesafe köşeleri, vitrin çıkıntıları, orta ürün adası (`1.15m`) ve alçak stantlar (`1.00m`). **`12 Cal. Yarı Otomatik Tüfek`** ve **`Hafif Makineli Tüfek`** için ideal.
4. **Yemek / Kolon Koridoru — Doğu (`X: +8.5..+18.0`)**:
   - `18–32m` uzun ve temiz dikey nişan hatları, `6.0m` taşıyıcı kolon ritmi (`food_col_mid`, `food_col_center`), kolon bitişik `1.00m` banklar ve `1.15m` yemek tezgahları. **`Tam Otomatik Tüfek`** için ideal.

---

## 5. Eksiksiz 58 AABB Çarpışma ve Sahne Kutusu Tablosu (`AVM_MAP_COLLIDERS`)

Her satır `shared/` fizik çarpışması, ray-AABB görüş engeli (hitscan) ve Three.js statik geometri birleştirmesi için tek kaynaktır (`minX < maxX`, `minY < maxY`, `minZ < maxZ`).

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
| `div_w_counter_n` | `shops` | `cover_med` | `cover_counter_tile` | `-8.5` | `-7.5` | `0.00` | `1.15` | `-9.0` | `-6.0` | Batı-Orta kuzey vitrin tezgahı (`1.15m`) |
| `div_w_counter_s` | `shops` | `cover_med` | `cover_counter_tile` | `-8.5` | `-7.5` | `0.00` | `1.15` | `6.0` | `9.0` | Batı-Orta güney vitrin tezgahı (`1.15m`) |
| `div_w_inner_n` | `shops` | `wall` | `shop_facade_coral` | `-8.5` | `-7.5` | `0.00` | `6.00` | `-6.0` | `-3.5` | Batı-Orta kuzey iç bölme duvarı |
| `div_w_inner_s` | `shops` | `wall` | `shop_facade_coral` | `-8.5` | `-7.5` | `0.00` | `6.00` | `3.5` | `6.0` | Batı-Orta güney iç bölme duvarı |
| `div_e_outer_n` | `food` | `wall` | `food_facade_warm` | `7.5` | `8.5` | `0.00` | `6.00` | `-12.5` | `-9.5` | Doğu-Orta kuzey dış bölme duvarı |
| `div_e_outer_s` | `food` | `wall` | `food_facade_warm` | `7.5` | `8.5` | `0.00` | `6.00` | `9.5` | `12.5` | Doğu-Orta güney dış bölme duvarı |
| `div_e_counter_n` | `food` | `cover_med` | `cover_counter_tile` | `7.5` | `8.5` | `0.00` | `1.15` | `-9.5` | `-5.5` | Doğu-Orta kuzey servis barı (`1.15m`) |
| `div_e_counter_s` | `food` | `cover_med` | `cover_counter_tile` | `7.5` | `8.5` | `0.00` | `1.15` | `5.5` | `9.5` | Doğu-Orta güney servis barı (`1.15m`) |
| `div_e_inner_n` | `food` | `pillar` | `mall_column` | `7.5` | `8.5` | `0.00` | `6.00` | `-5.5` | `-3.5` | Doğu-Orta kuzey kolon duvarı |
| `div_e_inner_s` | `food` | `pillar` | `mall_column` | `7.5` | `8.5` | `0.00` | `6.00` | `3.5` | `5.5` | Doğu-Orta güney kolon duvarı |
| `atrium_fountain_base` | `atrium` | `cover_med` | `fountain_stone` | `-2.2` | `2.2` | `0.00` | `1.15` | `-2.2` | `2.2` | Merkezi fıskiye taş havuz siperi (`1.15m`) |
| `atrium_fountain_spire` | `atrium` | `pillar` | `fountain_water` | `-0.9` | `0.9` | `1.15` | `3.40` | `-0.9` | `0.9` | Merkezi fıskiye su sütunu (`Y=1.15..3.40m`) |
| `atrium_bench_w_n` | `atrium` | `cover_low` | `cover_wood_bench` | `-5.2` | `-3.2` | `0.00` | `1.00` | `-9.5` | `-8.5` | Atrium kuzey-batı bank (`1.00m`) |
| `atrium_bench_w_s` | `atrium` | `cover_low` | `cover_wood_bench` | `-5.2` | `-3.2` | `0.00` | `1.00` | `8.5` | `9.5` | Atrium güney-batı bank (`1.00m`) |
| `atrium_bench_e_n` | `atrium` | `cover_low` | `cover_wood_bench` | `3.2` | `5.2` | `0.00` | `1.00` | `-9.5` | `-8.5` | Atrium kuzey-doğu bank (`1.00m`) |
| `atrium_bench_e_s` | `atrium` | `cover_low` | `cover_wood_bench` | `3.2` | `5.2` | `0.00` | `1.00` | `8.5` | `9.5` | Atrium güney-doğu bank (`1.00m`) |
| `atrium_planter_c_n` | `atrium` | `cover_med` | `cover_planter_green` | `-1.6` | `1.6` | `0.00` | `1.15` | `-6.8` | `-5.8` | Atrium kuzey orta çiçeklik (`1.15m`) |
| `atrium_planter_c_s` | `atrium` | `cover_med` | `cover_planter_green` | `-1.6` | `1.6` | `0.00` | `1.15` | `5.8` | `6.8` | Atrium güney orta çiçeklik (`1.15m`) |
| `shop_vitrine_wall_n` | `shops` | `wall` | `shop_facade_teal` | `-18.0` | `-16.2` | `0.00` | `3.20` | `-11.0` | `-8.0` | Batı kuzey mağaza vitrini |
| `shop_vitrine_wall_s` | `shops` | `wall` | `shop_facade_teal` | `-18.0` | `-16.2` | `0.00` | `3.20` | `8.0` | `11.0` | Batı güney mağaza vitrini |
| `shop_center_booth` | `shops` | `wall` | `shop_facade_coral` | `-18.0` | `-15.6` | `0.00` | `3.20` | `-2.0` | `2.0` | Batı orta arcade mağaza çıkıntısı |
| `shop_mid_island` | `shops` | `cover_med` | `cover_counter_tile` | `-13.2` | `-11.2` | `0.00` | `1.15` | `-1.5` | `1.5` | Mağaza orta ürün teşhir adası (`1.15m`) |
| `shop_table_low_n` | `shops` | `cover_low` | `cover_wood_bench` | `-13.6` | `-11.2` | `0.00` | `1.00` | `-8.4` | `-7.4` | Mağaza kuzey alçak stant (`1.00m`) |
| `shop_table_low_s` | `shops` | `cover_low` | `cover_wood_bench` | `-13.6` | `-11.2` | `0.00` | `1.00` | `7.4` | `8.4` | Mağaza güney alçak stant (`1.00m`) |
| `shop_pillar_mid_n` | `shops` | `pillar` | `shop_facade_coral` | `-15.8` | `-14.4` | `0.00` | `3.20` | `-5.2` | `-4.0` | Mağaza kuzey iç sütunu |
| `shop_pillar_mid_s` | `shops` | `pillar` | `shop_facade_coral` | `-15.8` | `-14.4` | `0.00` | `3.20` | `4.0` | `5.2` | Mağaza güney iç sütunu |
| `food_center_stall` | `food` | `wall` | `food_facade_warm` | `16.4` | `18.0` | `0.00` | `3.20` | `-2.2` | `2.2` | Yemek katı orta mutfak tezgahı (`3.2m`) |
| `food_side_stall_n` | `food` | `cover_med` | `cover_counter_tile` | `16.4` | `18.0` | `0.00` | `1.15` | `-11.0` | `-7.0` | Yemek katı kuzey sipariş bankosu (`1.15m`) |
| `food_side_stall_s` | `food` | `cover_med` | `cover_counter_tile` | `16.4` | `18.0` | `0.00` | `1.15` | `7.0` | `11.0` | Yemek katı güney sipariş bankosu (`1.15m`) |
| `food_col_mid_n` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `-8.0` | `-6.8` | Yemek koridoru kuzey kolonu |
| `food_col_mid_s` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `6.8` | `8.0` | Yemek koridoru güney kolonu |
| `food_col_center` | `food` | `pillar` | `mall_column` | `12.6` | `13.8` | `0.00` | `6.00` | `-0.6` | `0.6` | Yemek koridoru merkez kolonu |
| `food_col_bench_n` | `food` | `cover_low` | `cover_wood_bench` | `11.0` | `12.6` | `0.00` | `1.00` | `-7.9` | `-6.9` | Kuzey kolon bitişik bank (`1.00m`) |
| `food_col_bench_s` | `food` | `cover_low` | `cover_wood_bench` | `11.0` | `12.6` | `0.00` | `1.00` | `6.9` | `7.9` | Güney kolon bitişik bank (`1.00m`) |
| `food_divider_mid_n` | `food` | `cover_med` | `cover_counter_tile` | `10.6` | `12.4` | `0.00` | `1.15` | `-4.2` | `-3.2` | Yemek katı kuzey masa paravanı (`1.15m`) |
| `food_divider_mid_s` | `food` | `cover_med` | `cover_counter_tile` | `10.6` | `12.4` | `0.00` | `1.15` | `3.2` | `4.2` | Yemek katı güney masa paravanı (`1.15m`) |

---

## 6. Takım Doğuş Noktaları (`SPAWN_POINTS`)

Her takım için `3v3` kapasitesini çakışmasız karşılayan `3` doğuş noktası (duvarlara en az `1.70 m`, takım arkadaşlarına en az `7.3 m` mesafe, doğrudan düşman görüşü `0`):

| ID | Takım | `x` | `y` | `z` | `yaw (rad)` | Bakış Yönü |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| `red_1` | `red` | `-7.0` | `0.0` | `-21.2` | `3.14159` (`Math.PI`) | Güney (`+Z`) |
| `red_2` | `red` | `0.0` | `0.0` | `-23.5` | `3.14159` (`Math.PI`) | Güney (`+Z`) |
| `red_3` | `red` | `7.0` | `0.0` | `-21.2` | `3.14159` (`Math.PI`) | Güney (`+Z`) |
| `blue_1` | `blue` | `-7.0` | `0.0` | `21.2` | `0.0` | Kuzey (`-Z`) |
| `blue_2` | `blue` | `0.0` | `0.0` | `23.5` | `0.0` | Kuzey (`-Z`) |
| `blue_3` | `blue` | `7.0` | `0.0` | `21.2` | `0.0` | Kuzey (`-Z`) |

*(Yeniden doğuşta sunucu, o an canlı takım arkadaşlarına en uzak veya en boş slotu yuvarlayarak seçer.)*

---

## 7. Poligon Başlangıç ve 12 Hedef Manken Koordinatları (`POLIGON_TARGETS`)

- **Poligon Oyuncu Başlangıcı (`POLIGON_SPAWN`)**: `x = 0.0`, `y = 0.0`, `z = -13.5`, `yaw = Math.PI` (Orta Meydan kuzey girişi, güneye bakarak başlar; önünde `6.7m – 21.3m` menzilde 7 hedef doğrudan görünür).
- **Manken Özellikleri**: Her manken `100 HP`, `0.70 × height × 0.70 m` çarpışma/isabet kutulu, kontrastlı sarı-kırmızı piksel poligon kuklasıdır (`0 HP`'de parçacık patlamasıyla yıkılır, `3.0 sn` sonra dikilir). Tüm mankenlerin duvarlara mesafesi `>= 1.00 m`'dir.

| ID | Bölge | `x` | `y` | `z` | Duruş | Yükseklik | Başlangıçtan Mesafe & Test Amacı |
| :--- | :--- | ---: | ---: | ---: | :--- | ---: | :--- |
| `pt_atrium_close_l` | `atrium` | `-3.0` | `0.0` | `-7.5` | `standing` | `1.80 m` | `6.7 m` — 12 Cal. yakın mesafe saçma testi |
| `pt_atrium_close_r` | `atrium` | `3.0` | `0.0` | `-7.5` | `standing` | `1.80 m` | `6.7 m` — 12 Cal. yakın mesafe saçma testi |
| `pt_atrium_cover_c` | `atrium` | `0.0` | `0.0` | `-4.8` | `standing` | `1.80 m` | `8.7 m` — `1.15m` çiçeklik arkası üst gövde testi |
| `pt_atrium_mid_l` | `atrium` | `-4.5` | `0.0` | `-1.5` | `standing` | `1.80 m` | `12.8 m` — SMG / Tam Otomatik orta menzil |
| `pt_atrium_mid_r` | `atrium` | `4.5` | `0.0` | `-1.5` | `standing` | `1.80 m` | `12.8 m` — SMG / Tam Otomatik orta menzil |
| `pt_atrium_far_l` | `atrium` | `-3.8` | `0.0` | `7.5` | `standing` | `1.80 m` | `21.3 m` — Tam Otomatik uzak mesafe tutarlılık |
| `pt_atrium_far_r` | `atrium` | `3.8` | `0.0` | `7.5` | `standing` | `1.80 m` | `21.3 m` — Tam Otomatik uzak mesafe tutarlılık |
| `pt_west_close` | `shops` | `-11.0` | `0.0` | `-10.5` | `standing` | `1.80 m` | Mağaza koridoru yakın köşe çatışma testi |
| `pt_west_cover` | `shops` | `-12.4` | `0.0` | `-6.2` | `crouching` | `1.25 m` | `1.00m` alçak tezgah arkası eğilmiş hedef testi |
| `pt_west_mid` | `shops` | `-10.0` | `0.0` | `3.5` | `standing` | `1.80 m` | Mağaza koridoru orta ada yanı hedef |
| `pt_east_mid` | `food` | `10.0` | `0.0` | `-9.5` | `standing` | `1.80 m` | Yemek koridoru kolon önü orta menzil |
| `pt_east_long` | `food` | `9.8` | `0.0` | `11.5` | `standing` | `1.80 m` | Yemek koridoru uzun nişan hattı (`~26 m`) |
