# Breakshooter v1.8.6 — Takım Rengi Çoğaltma, Karlı Üs Doğu Koridor Siperleri, Asılı Lamba Temizliği

Durum: CTO/kullanıcı onaylı iş. Taban: v1.8.5 canlı. Commit/deploy yok (QA → Release/DevOps).
Test politikası (CTO): geliştiriciler test **çalıştırmaz**; yalnızca gerekli assertion'ları bilinçli günceller/ekler, koşuyu QA yapar.

## 0. İş Dağılımı

| Alan | Sahip | Dosyalar |
| :--- | :--- | :--- |
| A. Takım rengi şeritleri (kostüm) | **Frontend** | `frontend/src/game/TextureAtlas.ts`, `frontend/src/game/CharacterRig.ts`, `frontend/src/game/__tests__/frontend.test.ts` |
| B. Doğu koridor siperleri (collider) | **Backend** | `shared/src/maps/snowBaseMap.ts`, `backend/src/__tests__/snow-base-v160.test.ts` (+ nav/bot testleri gerekirse) |
| B'. Siperlerin görseli | **Frontend** | `MapBuilder.ts` (otomatik — collider batch'i çizer; ek iş yalnızca §2.4) |
| C. Asılı lamba temizliği | **Frontend** | `frontend/src/game/MapBuilder.ts`, `frontend.test.ts` |
| D. Sürüm v1.8.6 | Backend (root/shared/backend/AGENTS.md) + Frontend (frontend paketi/testleri) | bkz. §4 |

Frontend ↔ Backend sözleşmesi: yeni collider'ların `id/koordinat/materyal` değerleri bu belgede sabittir (§2.2); Frontend collider'ları `SNOW_BASE_MAP_COLLIDERS` üzerinden zaten çizer, ek sözleşme yok.

---

## 1. Karakter Kostümü — Takım Rengi Çoğaltma (Frontend)

### 1.1 Değişmezler
- v1.8.5 kare karakter silueti, 11 eklem, hitbox/boyutlar, **stylized ≤ 34 body DC / ≤ 9.000 tris**, classic ≤ 22 DC / ≤ 4.800 tris sınırları korunur. Yeni şeritler **mevcut pivot batch'lerine** eklenir (yeni materyal/slot/mesh yok).
- Takım anchor tonları **değişmez**: kamuflaj tabanı `#3C463E`/`#3B433D` (kırmızı), `#2B3E54`/`#324050` (mavi), gear grain `#B8C0C8`. Yalnızca şerit/aksan pikselleri eklenir; anchor testleri kırılmamalı.
- Yeni renk ailesi yok: `pal.accent` (ana), `pal.accentBright` (üst kenar 1–3 px), `pal.accentShadow` (alt kenar 1–3 px). Kırmızı ana `#E03E36` / parlak `#FF5A52`; mavi ana `#3B82F6` / parlak `#5CA4FF`.

### 1.2 Yeni / Genişleyen Şerit Haritası (her iki takım, 4 operatör)

Koordinatlar 128×128 (stylized) referansıdır; classic 64×64'te `rect()` ölçeği (×0.5) otomatik uygulanır, **min 2 px** genişlik.

| # | Bölge | Doku/geometri | Şerit tanımı |
| :-: | :--- | :--- | :--- |
| 1 | **Kask / baş bandı** | Kaplan: kask yan bandı (texture `headSide` + 2 küçük `accent` kutusu, yanlarda 0.02×0.05×0.20 m). Tilki: kulaklık bandı üstüne takım şeridi. Şahin: bere kıvrım bandı takım renginde. Kurt: mevcut bandana (değişmez) | Kaplan/Tilki/Şahin'de baş silueti yandan da takım rengi okur |
| 2 | **Kol / Omuz** | `upperArm`: pazubantı 24 → **32 px** yüksekliğe çıkar + omuz üstü ikinci ince şerit (y 6–14, 8 px). `forearm`: manşet/bileklik bandı 10 → **14 px** + 1 ince ikinci çizgi. Geometri: üst kol üstüne 1 adet `accent` omuz kapağı şeridi (0.235×0.035×0.235 m) | Her kolda 3 ayrı takım şeridi |
| 3 | **Yelek / Gövde** | `vest`: ön — 2 dikey askı şeridi (her biri 10 px, x 26–36 ve 92–102, tüm yelek boyunca), göğüs plakası üstü yatay bar (8 px), bel kuşağı (cummerbund) 6 px; arka — büyük "V" / 2 dikey şerit + sırt üstü yatay bar. Geometri: yelek omuz askısı 2 adet ince `accent` kutu (0.05×0.02×0.24 m) | Ön+arka+yandan takım rengi okunur |
| 4 | **Pantolon / Uyluk** | `thigh`: dış yan yüzde dikey şerit (8 px, tüm boy) + diz üstü kayış bandı (10 px). Geometri: dizlik üst kenarına 1 `accent` ince şerit (0.19×0.02×0.02 m) | Yürürken/çömelirken yan silüette şerit görünür |
| 5 | **Baldır / Bot** | `shin`: dış şerit (6 px) + bilek manşeti bandı (10 px). Bot: üst manşet `accent` bandı (texture `gear` bot paneli + geometri 0.20×0.025×0.26 m) + topuk çizgisi 4 px | Bot bilek bandı uzaktan takım rengini verir |

Geometri eklerinin toplamı **≤ 24 kutu / karakter (≤ +300 tris)**; kutular ilgili pivot batch'ine (`headBatch`, omuz, hip/knee/ankle pivotları) `addBox` ile eklenir → stylized tavan `≤ 9.000 tris / ≤ 34 body DC` korunur (mevcut ~8.124 + ≤ ~300). **Classic modda geometri eklenmez**; yalnızca texture şeritleri (1–5'in texture kısımları) çizilir → classic ≤ 4.800 tris / ≤ 22 DC aynen korunur.

### 1.3 Okunurluk Kuralları
- Takım rengi her segmentin yüzeyinin **≤ %25'ini** kaplar (kamuflaj kimliği kaybolmaz); alt sınırlar aşağıda.
- Her şeridin 1 px koyu alt kenarı (`accentShadow`) ve stylized'da mevcut kömür kontur (`#14181F`) korunur → kar (beyaz), çöl (kum), AVM (gri), liman (koyu beton) zeminlerinde okunur.
- Kırmızı/mavi yalnızca ton farkıyla değil **hue** ile ayrışır (kırmızı ~0–10°, mavi ~215–220°); doygunluk ≥ 0.55.
- Takım rengi şeritleri `isTeammate` / nameplate / bayrak renklerini etkilemez.

### 1.4 Ölçülebilir Kabul Kriterleri (Frontend testi — canvas piksel sayımı)
Her takım × 4 operatör × `stylized`/`classic` için, hue penceresi içindeki (±14°, S ≥ 0.55) piksel oranı:

| Segment | stylized min | classic min |
| :--- | :-: | :-: |
| `upperArm` | %16 | %10 |
| `forearm` | %9 | %6 |
| `vest` | %9 | %5 |
| `thigh` | %7 | %4 |
| `shin` | %6 | %3 |

Her segment için max %25 (kamuflaj korunumu). Ayrıca mevcut anchor ton testleri ve v1.8.5 bütçe testleri (`<=34 dc / <=9k tris`, classic `<=22 dc / <=4.8k tris`, boy 1.79–1.805 m / 1.25 m) aynen geçmeli.
Görsel QA: Three.js gerçek render ekran görüntüsü — 4 operatör × 2 takım × snow/desert/AVM/port, ayakta + koşu + çömelme; `ref-character-square-*.png` siluetiyle eşleşmeli.

---

## 2. KARLI ASKERİ ÜS — Doğu Koridoru Siperleri (Backend, `snowBaseMap.ts`)

### 2.1 Koridorun Doğrulanması (koddan)
Kırmızı (NW) doğuş noktası `yaw = -2.356` → oyuncu **GD (+X, +Z)** yönüne bakar; **sol el = doğu/kuzeydoğu**. Haritanın bu taraftaki en uzun boş koridoru:

- **Doğu dış koridor**: batı sınırı Doğu Sığınak dış duvarı (`bunker_wall_e`, `maxX = 48.0`, Z −30.8…+30.8; kuzey/güney ucu `bunker_wall_n3/s3` Z ±32), doğu sınırı kabuk duvarı (`snow_shell_wall_e`, `minX = 52.5`).
- **Serbest genişlik: X ∈ [48.0, 52.5] = 4.5 m**, uzunluk: Z ∈ [−41, +41] (≈ 82 m; içinde hiçbir collider yok; yalnızca `sb_ne_crate` X ≤ 47.4 dışında kalır, `sb_base_s_w_blue` Z ≥ 41 ile kapanır).
- Spawn (Z ≥ 41 mavi, kırmızı NW'de), helikopter pad/slotları, CTF bayrakları (`±37.5, ∓53`), CTF kaçış şeritleri (X = 0) ve devriye noktaları (en yakın `wp_sb_bunk_se/ne` X = 40) bu şeritle kesişmez.

> [!NOTE]
> Varsayım: "en soldaki" = kırmızı doğuşunun sol eli = **doğu koridoru**. Batı tarafındaki (X −52.5…−48.5) şerit ise kullanıcı kuzey-yukarı bakışta "sol" kastettiyse alternatif olur; gerekirse aynı 4 kutu `mirror180` ile oraya taşınır (bkz. §2.5).

### 2.2 Yeni Collider'lar (4 adet, `zone: 'bunker'`, mevcut materyaller → 0 yeni draw call)

Koridor geçişi her noktada **≥ 3.1 m** kalır; siperler Z'de karşılıklı **kaydırılmıştır** (aynı Z'de iki kenar da dolu değil).

| id | Kenar | category | material | minX | maxX | minY | maxY | minZ | maxZ | Kalan geçiş |
| :--- | :---: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| `sb_east_barrier_w` | bunker duvarı (batı) | `cover_med` | `snow_concrete_wall` | 48.0 | 48.9 | 0.0 | 1.35 | −21.0 | −17.0 | 3.6 m |
| `sb_east_sandbag_e` | kabuk duvarı (doğu) | `cover_low` | `snow_sandbag` | 51.4 | 52.5 | 0.0 | 0.95 | −6.0 | −2.0 | 3.4 m |
| `sb_east_crate_w` | bunker duvarı (batı) | `cover_med` | `snow_wood_crate` | 48.0 | 49.4 | 0.0 | 1.35 | 14.0 | 15.4 | 3.1 m |
| `sb_east_crate_e` | kabuk duvarı (doğu) | `cover_med` | `snow_wood_crate` | 51.1 | 52.5 | 0.0 | 1.35 | 20.0 | 21.4 | 3.1 m |

Kenar başına 2 nesne (toplam 4). Kullanıcı "toplam 2–3" istediyse `sb_east_crate_e` çıkarılabilir — CTO'ya not.

`SNOW_BASE_MAP_COLLIDERS`: bölüm B (`sb_ne_*`) sonuna, `...SNOW_BRIDGE_COLLIDERS`'tan önce eklenir; yorum sayıları `226 → 230`, `(26 + 4 = 30)` → `(26 + 4 + 4 = 34)`.

### 2.3 Backend Test Güncellemeleri (`snow-base-v160.test.ts`)
- `toHaveLength(226)` → `230`; 14 materyal testi aynı (yeni materyal yok); 0 çakışma döngüsü yeni kutuları otomatik kapsar.
- Yeni `it`: 4 id'nin varlığı; her biri `X ∈ [48.0, 52.5]`; her Z için iki kenar birden dolu değil; `min(clearance) ≥ 3.0 m` (48.0…52.5 aralığında collider'lar çıkarıldığında kalan serbest genişlik); `getNavGridForMap('snow_base')` üzerinde koridorun Z −21…+21 boyunca geçilebilir (walkable) ve Z ±41 uçlarına bağlı olduğu; spawn LOS / arena-to-spawn LOS testleri değişmez.
- Bot navigasyonu: mevcut devriye noktalarına dokunulmaz.

### 2.4 Frontend (Siper Görselleri)
Collider'lar `map_batch_snow_*` batch'lerinde otomatik çizilir. **Yeni draw call eklenmez** (snow statik ≤ 26 korunur; §3 ile zaten −2 olur). Opsiyonel (DC eklemeden, `snow_decor_outer_terrain`/roads mesh'ine geometri): koridora 2 düşük kar yığını (maxY ≤ 0.35, collider'sız, geçişi daraltmaz, Z −12…−9 ve +6…+9, kenara yakın). Zorunlu değil.

### 2.5 Alternatif (gerekirse)
Batı koridoru için: `mirror180(box, id.replace('_east_', '_west_'))` ile 4 kutu oluşturulur → X ∈ [−52.5, −48.0], Z aynalanır (aynı geçiş genişlikleri; lab konteynerleri X ≥ −48.5 olduğundan Z −21…−17 barrier'ı `lab_cont_5` (Z −4…3) ile çakışmaz). Bu iş yalnızca CTO onayıyla yapılır.

---

## 3. Asılı Lamba Temizliği (Frontend, `MapBuilder.ts`)

**Kural:** Yüzeye (duvar/tavan/direk/zemin collider'ı veya dekor gövdesi) **temas etmeyen** ya da çubuk/kablo ile **havada sarkan** lamba, fener, armatür ve ışık küresi + haleleri kaldırılır. Gerçek aydınlatma (Ambient/Hemi/Directional, `muzzlePointLight`, gölgeler) ve **tüm çarpışma davranışı (collider'lar)** değişmez; sadece görsel mesh'ler gider.

### 3.1 Koddan Doğrulanmış Liste
| Harita | Mesh / yer | Eylem |
| :--- | :--- | :--- |
| snow_base | `snow_decor_emissive_lights` + `snow_decor_light_halos` (`addLightFixture` ×≈ 25): kapı aralıklarında (−42.9/3.4/−40.85, −22.35/3.4/−53.9, 42.9/3.4/40.85, 22.35/3.4/53.9), helipad kapı lambaları (−25.85/3.1/33.2 ve 39.8), oda içi aplikler (Y 3.0), hendek projektörleri, kule/radar ikaz küreleri (Y 20.6 / 7.6), helipad köşe küreleri (Y 0.28) — tamamı havada octahedron küre + halo | **İki mesh'i ve `addLightFixture` bloğunu tamamen sil** (`pushColoredOctaBeacon` başka yerde kullanılmıyorsa fonksiyonu da sil — ölü kod yasak). Dekor 10 → **8 katman**, statik DC −2 |
| desert | `desert_decor_crates_sandbags_details` içinde "4 odalı Bedesten içi 4 asılı pirinç fener" (`lanterns`, 4 kutu × 4 fener, Y 2.94–4.2) | Fener bloğunu sil; amfora/sandık/çuval detayları kalır |
| port | `port_decor_arch` içinde "12 sarkıt sanayi lambası" (`trussZs`, Y 6.13–6.60; her kirişte 2 × 3 kutu) | Lamba kutularını sil; makas kirişleri/pencereler kalır. (Projektör direkleri ve forklift/kamyon farları zemine/araca bağlı → **kalır**) |
| avm | Tam tarama | Askı çubuklu / tavana değmeyen armatürler silinir; **tavana/duvara bitişik** panel-lambalar kalır |
| HeliIntroScene | helikopter gövdesi strobe/nav ışıkları | Gövdeye bağlı → **kalır** |

Frontend, tüm harita builder'larında (`MapBuilder.ts`) `lamp|lamba|fener|light|beacon|armatür|sarkıt|projektör|halo` taramasını tekrar çalıştırıp kalan asılı lamba bırakmamalıdır; bu belgede listelenmeyen bir tane bulunursa aynı kuralla kaldırılır ve rapora yazılır.

### 3.2 Test Güncellemeleri (`frontend.test.ts`)
- snow dekor listesi 10 → 8 (emissive/halo adları çıkar), `<= 26 statik DC` assertion'ı kalır.
- Yeni test: tüm haritaların sahne mesh adları arasında `*emissive_lights*`/`*light_halos*` yok; desert/port detay mesh'lerinde kaldırılan armatür kutuları yok (mesh vertex sayısı azalır).
- Bütçe/`shadows`/AVM+port+desert statik DC testleri yeni sayılara bilinçli güncellenir.

---

## 4. Sürüm v1.8.6

Backend: `package.json` (root), `shared/package.json`, `backend/package.json`, `package-lock.json` (kök `version`), `shared/src/constants.ts` (`APP_VERSION = 'v1.8.6'`), `AGENTS.md` (Aktif Sürüm Hedefi satırı), backend test assertion'ları: `desert-map-v150.test.ts:77`, `port-map-v140.test.ts:105`, `map-and-physics.test.ts:104`, `integration.test.ts:129` (`healthJson.version`), `ctf-and-variants-v180.test.ts:164`, `snow-base-v160.test.ts:76` (+ `it` başlığındaki "v1.8.5").
Frontend: `frontend/package.json`, `frontend.test.ts` içindeki tüm `'v1.8.5'` assertion/ UI metin beklentileri (satır ≈ 1770, 1771, 2592, 3580, 3647, 3713, 6113, 6595, 7632, 8038). Geçmiş sürüm yorumları (`v1.8.5 §…`) tarihsel kayıt olarak kalır.

## 5. Raporlama
Her ajan CTO'ya değil **bana (Tasarımcı)** değişen dosya listesi + özet + (varsa) spec dışına çıkış notu ile döner; ben birleştirip CTO'ya tek rapor veririm. Commit/deploy yok.
