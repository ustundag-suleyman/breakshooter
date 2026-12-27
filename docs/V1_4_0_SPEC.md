# breakshooter v1.4.0 Teknik Kapsam ve Mimari Şartname — TERK EDİLMİŞ LİMAN

## 1. Özet ve Sürüm Hedefi
- **Proje:** `breakshooter` (`/Users/suleymanustundag/OpenBot/Shared/breakshooter`)
- **Önceki Sürüm:** `v1.3.3`
- **Hedef Sürüm:** `v1.4.0` (`package.json`, `shared/package.json`, `backend/package.json`, `frontend/package.json` → `1.4.0`; `APP_VERSION = 'v1.4.0' as const`)
- **Yeni Büyük Harita:** **`TERK EDİLMİŞ LİMAN`** (`mapId: 'abandoned_port'`)
- **Oynanabilir Ölçüler:** **`96.0 m × 115.0 m`** (`X: [-48.0, +48.0]`, `Z: [-57.5, +57.5]`, `11.040 m²` — mevcut `AVM FOOD COURT`'un ~5,9 katı)
- **Desteklenen Maç Formatları:** **`4v4`, `6v6`, `8v8`** (8–16 oyuncu; varsayılan `6v6`, varsayılan bitiş koşulu `kills_75` veya `kills_50`)
- **Mevcut Harita Koruması:** `AVM FOOD COURT` (`mapId: 'avm_food_court'`) `1v1` ve `2v2` formatlarıyla, fiziğiyle, dokularıyla ve Poligon moduyla **%100 sıfır regresyonla** korunur.
- **Yayın Akışı:** Tasarımcı (`design/`) → Backend (`shared/` + `backend/`, test çalıştırmaz) → Frontend (`frontend/`, test çalıştırmaz) → QA/Reviewer (bağımsız inceleme + tüm otomatik testler + canlı tarayıcı doğrulaması) → Release/DevOps (`v1.4.0` commit/push + Vercel & Render Frankfurt canlı yayın ve doğrulama).

---

## 2. Kullanıcı Onaylı Gereksinimler
1. **Atmosfer & Gökyüzü:** **Puslu soğuk ikindi gökyüzü, ancak çok karanlık olmayacak** (`port_afternoon`). Açık gökyüzü, bloklu piksel bulutlar, hafif uzak deniz sisi; Kırmızı ve Mavi operatörler 50–65 m mesafede bile yüksek kontrastla seçilebilir olmalı.
2. **Dikeylik & Yüksek Yürüme Köprüleri:** Rampalar ve merdivenlerle çıkılan **yüksek yürüme köprüleri (catwalks)** ve 2. kat gözetleme/ofis geçişleri bulunmalı.
3. **Dolu ve Yaşayan Endüstriyel Liman:** Harita kesinlikle boş hissetmemeli:
   - Renk kodlu paslı nakliye **konteynerleri** (tek katlı, çift katlı ve içinden geçilebilir açık kapılı konteynerler),
   - **Araçlar:** Tanınabilir piksel-voksel **vinçler** (oynanabilir alanda avlu köprü vinçleri + doğu rıhtım dışında dev gemi vinçleri), **forkliftler**, terk edilmiş kargo kamyonu/dorse,
   - **Bolca kapalı alan:** 2 katlı **Liman Yönetim Binası / Kontrol Ofisi**, kapalı **Terk Edilmiş Kargo Hangarı** (içi asma kat köprülü), **Kuzey & Güney Gümrük Güvenlik Kulübeleri** (kapılı & nişan pencereli), **Doğu Rıhtım Bakım/Sevkiyat Odası** ve kapalı sundurmalı **Kuzey/Güney Gümrük Üs Terminalleri**,
   - **Harita dışı atmosfer:** Doğu kenarı boyunca piksel deniz, rıhtım babaları, terk edilmiş kargo gemisi silueti, dev liman vinçleri ve alt beton + üst yarı-şeffaf piksel tel örgü çevre çiti.
4. **Oynanabilirlik:** **`4v4`, `6v6`, `8v8`** (insan + bot maçları dahil) sorunsuz, takılmasız, 60+ FPS ve spawn tuzağı olmadan çalışmalı.

---

## 3. Çoklu Harita Mimarisi (`shared/` Sözleşmesi)

### 3.1. Harita Kayıt Sistemi (`MapRegistry`)
- `MapId = 'avm_food_court' | 'abandoned_port'`
- `MAP_IDS = ['avm_food_court', 'abandoned_port'] as const`
- `DEFAULT_MAP_ID: MapId = 'avm_food_court'`
- `MapAtmosphere = 'indoor_mall' | 'port_afternoon'`
- `MapBounds = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }`
- `MapPatrolWaypoint = { id: string; lane: string; x: number; y: number; z: number }`
- `MapDefinition`:
  - `id: MapId`
  - `name: string` (`'AVM FOOD COURT'` / `'TERK EDİLMİŞ LİMAN'`)
  - `atmosphere: MapAtmosphere`
  - `supportedFormats: readonly MatchFormat[]` (`['1v1', '2v2']` vs `['4v4', '6v6', '8v8']`)
  - `defaultFormat: MatchFormat` (`'2v2'` vs `'6v6'`)
  - `defaultEndCondition: MatchEndCondition` (`'kills_25'` vs `'kills_50'`)
  - `bounds: MapBounds`
  - `spawnLines: { redMaxZ: number; blueMinZ: number }`
  - `radarRangeMeters: number` (`20` vs `32`)
  - `cameraFarMeters: number` (`120` vs `280`)
  - `botVisionMultiplier: number` (`1.0` vs `1.45`)
  - `colliders: readonly MapCollider[]`
  - `spawnPoints: readonly SpawnPoint[]`
  - `patrolWaypoints: readonly MapPatrolWaypoint[]`
- Yardımcılar (`shared/`):
  - `getMapDefinition(mapId: MapId): MapDefinition`
  - `isValidMapId(value: unknown): value is MapId`
  - `isMapSupportedMatchFormat(mapId: MapId, format: MatchFormat): boolean`
  - `getSupportedFormatsForMap(mapId: MapId): readonly MatchFormat[]`
  - Mevcut `AVM_MAP_COLLIDERS`, `SPAWN_POINTS`, `MAP_BOUNDS`, `POLIGON_SPAWN`, `POLIGON_TARGETS`, `isAvmSupportedMatchFormat` geriye dönük uyumluluk için korunur.

### 3.2. Protokol ve Oda Durumu (`shared/src/protocol.ts`, `types.ts`, `validation.ts`)
- `RoomState`, `RoomSummary`, `MatchSnapshot`, `MatchEndedEvent` içine **`mapId: MapId`** eklenir.
- `CreateRoomPayload`, `CreateBotMatchPayload`, `QuickMatchPayload`, `UpdateRoomSettingsPayload` içine opsiyonel **`mapId?: MapId`** eklenir.
- **Geriye dönük uyumluluk kuralı:** `mapId` gönderilmezse varsayılan `'avm_food_court'` kabul edilir (böylece `mapId` vermeden `format: '4v4'` gönderen eski AVM testleri beklenen reddi almaya devam eder).
- **Format-Harita Doğrulaması:**
  - `'avm_food_court'` → yalnızca `'1v1' | '2v2'`
  - `'abandoned_port'` → yalnızca `'4v4' | '6v6' | '8v8'`
  - `lobby:update_settings` sırasında host haritayı değiştirirse ve yeni format belirtmezse, mevcut format yeni haritada geçersizse sunucu yeni haritanın `defaultFormat`'ına geçişi (kapasite kontrolünü koruyarak) destekler; host ikisini birlikte `{ mapId, format }` gönderdiğinde atomik olarak doğrular.
- `ErrorCode` içine gerekirse `'INVALID_MAP'` eklenir (veya `'INVALID_SETTINGS'` ile tutarlı kalır).

---

## 4. Ortak Fizik Motoru — Merdiven / Rampa Çıkma & İnme (`shared/src/physics.ts`)

- **Sabit:** `PLAYER_PHYSICS.maxStepHeight = 0.36` (metre).
- **AVM Sıfır Regresyon Garantisi:** AVM'deki en alçak siper `cover_low` (`0.78 m`) ve `cover_med` (`0.88 m`) olduğundan `0.36 m` otomatik basamak çıkma AVM'de hiçbir bank veya tezgaha kendiliğinden tırmanmaz; zıplama davranışı %100 aynı kalır.
- **Basamak/Rampa Çıkma (Step-Up):**
  - Oyuncu yerdeyken (`state.isGrounded`) yatay hareket (X/Z) sırasında `0 < box.maxY - y <= maxStepHeight` yüksekliğinde bir kutuya takıldığında, `y_step = box.maxY` seviyesinde üst boşluk (`y_step .. y_step + height`) ve yatay AABB temizse oyuncu pürüzsüz şekilde `y_step`'e çıkar.
  - Tüm rampa ve merdiven kutuları **`ΔY ∈ [0.25, 0.32] m`** (asla `> 0.34 m` değil!) basamak yüksekliği ve en az **`0.55 m`** basamak derinliğiyle tasarlanır.
- **Basamak/Rampa İnme (Step-Down Snap):**
  - Oyuncu önceki tick'te yerdeyse (`wasGrounded`), zıplamaya basmadıysa (`!input.jump`) ve dikey hız `<= 0` ise, yeni `(x, z)` altında `<= maxStepHeight` mesafede sağlam bir yüzey varsa oyuncu o yüzeye kenetlenir (`isGrounded = true`, `vy = 0`). Böylece merdiven/rampa inerken anlık havalanma ve `airSpreadMultiplier` dağılım sıçraması yaşanmaz.
- **Kamera Yumuşatma (Frontend `GameEngine.ts`):**
  - Oyuncu yerdeyken `|Δy| <= 0.38 m` olan basamak geçişlerinde 1P göz yüksekliği ~55–65 ms hızlı üstel yumuşatmayla takip eder; merdiven/rampa tırmanışı sarsıntısız hissedilir.

---

## 5. 2.5D Çok Katlı Bot Navigasyonu (`backend/src/bot/NavGrid.ts` & `BotController.ts`)

- **Harita Bazlı Önbellek:** `getNavGridForMap(mapId: MapId): NavGrid`
- **Hücre Boyutu:** AVM için `0.5 m` (korunur), `abandoned_port` için `1.0 m` (`96 × 115 = 11.040` taban hücre).
- **2.5D Çoklu Yüzey Desteği:**
  - Her `(col, row)` hücresi, üzerinde en az `1.80 m` kafa boşluğu bulunan yürünebilir yüzey yüksekliklerini (`surfaceY`) tutar (örn. zemin `Y = 0.0`, rampa/merdiven basamakları `Y = 0.3..3.0`, yüksek yürüme köprüsü / 2. kat yönetim odası `Y = 3.30`).
  - Böylece botlar **köprülerin altından yürüyebilir VE merdiven/rampadan çıkıp köprülerin üstünde devriye gezip çatışabilir**.
  - Komşu yüzey geçiş kuralı: Yukarı geçiş `ΔY <= 0.36 m`, aşağı geçiş `ΔY <= 0.45 m` (merdiven/rampa takibi) — isteğe bağlı kontrollü iniş veya temiz merdiven rotası.
- **Bot Çatışma Ölçeği:** `abandoned_port` üzerinde `botVisionMultiplier` (`1.45x`) ile botlar büyük liman hatlarında (`45–65 m`) özellikle `Barrett M82` ve `Sarsılmaz MPT-76` ile aktif angajmana girer; 16 oyunculu (`8v8`) bot maçında takılma olmadan tüm koridorlara, kapalı binalara ve yüksek köprülere dağılır.
- **Bot İsim Havuzu:** `BOT_NAME_POOL` en az 20 benzersiz Türkçe isim içerir (`8v8` tam bot senaryoları için fazlasıyla yeterli).

---

## 6. Harita Geometrisi, Görsel Kalite ve 60+ FPS Performans İlkeleri

### 6.1. Çarpışma vs. Görsel Dekor Ayrımı
- **Çarpışma Kutuları (`PORT_MAP_COLLIDERS`, `shared/`):**
  - Hedef: **~200–320** adet, **0 örtüşme (`aabbIntersects === false`)**, **%100 Z-simetrik** AABB.
  - Tüm zemin, bina duvar/çatı/pencere eşiği/lento, konteyner, merdiven/rampa basamağı, yüksek köprü tabanı, korkuluk, forklift gövdesi, avlu vinci ayakları, kamyon kasası, siper kasa/varil/bariyer ve dış çevre sınırı buradadır (fizik + hitscan + el bombası + 3D render tek kaynak).
- **Görsel-Only Piksel Dekor Katmanı (`frontend/src/game/MapBuilder.ts`):**
  - Fizik döngüsüne yük bindirmeden sahneyi büyüleyici kılan birleştirilmiş statik piksel-art detaylar:
    1. **Açık Puslu Soğuk İkindi Gökyüzü:** Dikey geçişli gökyüzü kubbesi + bloklu piksel bulut katmanları.
    2. **Doğu Liman Denizi & Terk Edilmiş Kargo Gemisi (`X > +48`):** Rıhtım iskelesi, demir babaları, koyu çelik-mavi piksel deniz yüzeyi, açıkta demirli paslı kargo gemisi (gövde, köprü üstü, güverte konteynerleri).
    3. **Harita Dışı Dev Rıhtım Vinçleri & Endüstriyel Siluet:** Doğu ve batı ufukta dev liman vinçleri, paslı projektör direkleri, uzak depo/silo siluetleri.
    4. **Harita İçi Araç & Mimari İnce Detaylar:** Forklift tekerlekleri/direkleri/çatalları/palet yükleri, avlu vinci üst makara/halat/kanca ve sarı-siyah ikaz şeritleri, hangar içi tavan çelik kirişleri ve sönük/loş sanayi lambaları, yönetim binası & güvenlik kulübelerinde kırık cam çerçeve kayıtları, zeminde sarı-siyah yükleme alanı boyaları ve şerit numaraları.
- **Draw Call Bütçesi:** Tüm çarpışma ve dekor geometrileri materyal bazında `BufferGeometry` olarak birleştirilir; `TERK EDİLMİŞ LİMAN` statik sahnesi toplam **≤ 36 draw call** ile `8v8` (16 karakter) altında akıcı **60+ FPS** korur.

### 6.2. Keskin Piksel Dokular (`TextureAtlas.ts`)
- Tüm yeni `abandoned_port` dokuları `THREE.NearestFilter`, mipmap kapalı, deterministik prosedürel piksel sanat (`32×32` veya `64×64`).
- Çevre tel örgüsü (`port_fence_chainlink`) ve gerekirse köprü ızgarası için `alphaTest: 0.5`, `side: THREE.DoubleSide` ile dış liman, deniz ve dev vinçler sınırı bozmadan görünür kalır.

### 6.3. Kapak Görseli (`/port-hero-bg.webp`)
- `TERK EDİLMİŞ LİMAN` harita kartlarında (`HARİTALAR`, `CreateLobbyModal`, `CreateBotMatchModal`, `WaitingLobbyView`) ve lobi arka planında haritaya özel keskin 3D piksel-art **`/port-hero-bg.webp`** görseli kullanılır.

---

## 7. Doğrulama Kriterleri (QA PASS Şartları)
1. `npm run typecheck`, `npm test`, `npm run build` %100 yeşil.
2. `PORT_MAP_COLLIDERS` için otomatik doğrulama testleri:
   - `0` AABB örtüşmesi, `%100` Z-simetrisi, tüm kutular sınır içinde.
   - `16` doğuş noktası (8 Kırmızı + 8 Mavi) çarpışmasız, `>= 5.5 m` takım içi aralıklı, oyun alanından (`Z ∈ [-40, +40]`) **`0` doğrudan görüş hattı (LOS)**.
   - Merdiven/rampa basamaklarının tamamı `ΔY <= 0.34 m`, oyuncu durmaksızın ve zıplamadan `Y = 0.0` → `Y = 3.30 m` yüksek yürüme köprüsüne yürüyerek çıkıp inebiliyor (`isGrounded === true` korunarak).
   - `AVM FOOD COURT` mevcut tüm testleri sıfır regresyonla geçiyor.
3. `2.5D NavGrid` testi: botlar hem zemin koridorlarında, hem kapalı binalar içinde, hem yüksek yürüme köprülerinin altında ve üstünde geçerli A* rotaları buluyor; `8v8` bot maçı akıcı çalışıyor.
4. Canlı tarayıcı doğrulaması: `TERK EDİLMİŞ LİMAN` 4v4/6v6/8v8 açılıyor, puslu aydınlık ikindi gökyüzü, köprüler, rampalar, kapalı yönetim binası/hangar/güvenlik kulübeleri, konteynerler, vinçler, forkliftler, mini harita ve 0 konsol hatası doğrulanıyor.
