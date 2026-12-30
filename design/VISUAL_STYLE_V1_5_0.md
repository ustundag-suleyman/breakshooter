# breakshooter — Stilize Görsel Motor Standardı, Anında Geri Dönülebilirlik ve 4 Operatör Görsel Şartnamesi (`v1.5.0`)

Bu belge, `v1.5.0` sürümüyle tanıtılan **Yeni Stilize Görsel Motor Standardını (`visualStyle: 'stylized'`)**, tek tıkla eski `v1.4.0` görünümüne dönen **Klasik Yolu (`visualStyle: 'classic'`)**, üç harita (`desert`, `abandoned_port`, `avm_food_court`) için ortak ışık/gölge/tonlama sınırlarını ve 4 operatörün (**Kaplan, Tilki, Kurt, Şahin**) yeni görsel dile uyarlanmasını tanımlar.

> **Görsel Referans**: `design/ref-desert-ingame.jpg` — temiz bloklu-mimari yüzeyler, sıcak güneş gölgeleri, köşe derinliği (Vertex AO), doygun ama doğal ACES tonlama, mat taktik dokular ve yüksek okunurluk.
> **Sıfır Regresyon & Anında Geri Dönüş Garantisi**: `visualStyle: 'classic'` seçildiği anda sayfa yenilemeye gerek kalmadan `v1.4.0`'ın `NoToneMapping`, gölgesiz aydınlatması, `32×32` piksel dokuları ve eski `v1.4.0` 4 operatör görünümü birebir geri döner.

---

## 1. `visualStyle` Ayarı ve Anında Geri Dönülebilirlik Mimarisi (`settings.ts`)

Mevcut `audioMode: 'realistic' | 'classic'` deseni birebir takip edilir:

```ts
export type VisualStyle = 'stylized' | 'classic';

export interface GameSettings {
  mouseSensitivity: number;
  volume: number;
  muted: boolean;
  audioMode: AudioMode;
  menuMusicEnabled: boolean;
  visualStyle: VisualStyle;      // YENİ — varsayılan: 'stylized'
  graphicsQuality: GraphicsQuality;
  showPerformanceHud: boolean;
}
```

### 1.1. Depolama, Varsayılanlar ve `graphicsQuality` Etkileşim Matrisi

- **Depolama Anahtarı**: Mevcut `SETTINGS_STORAGE_KEY = 'breakshooter_settings_v1'` korunur. Eski `v1.4.0` kullanıcılarının kayıtlı ayarında `visualStyle` alanı yoksa `clampGameSettings()` otomatik **`'stylized'`** atar.
- **UI Etiketi (`EscSettingsModal.tsx`)**:
  - Başlık: **`Görsel Stil`**
  - Seçenekler (`SegmentedControl`): **`Gelişmiş`** (`'stylized'`) | **`Klasik`** (`'classic'`)
  - İpucu: `Gelişmiş: Gerçekçi güneş gölgeleri, derinlik tonlaması ve detaylı dokular · Klasik: Eski v1.4.0 sade piksel görünümü`

| `visualStyle` | `graphicsQuality` | `toneMapping` | Dinamik Güneş Gölgeleri (`PCFSoftShadowMap`) | Gömülü Vertex AO | Harita & Operatör Dokuları | Operatör Görünümü |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`'stylized'`** | **`'standard'`** | `ACESFilmic` | **Açık** (`2048²` masaüstü / `1024²` tablet) | **Açık** (0 FPS maliyeti) | **`64×64` / `128×128`** stilize | **Gelişmiş v1.5.0** (gölge atar/alır) |
| **`'stylized'`** | **`'performance'`** | `ACESFilmic` | **Otomatik Kapalı** (0 gölge GPU maliyeti) | **Açık** (0 FPS maliyeti) | **`64×64` / `128×128`** stilize | **Gelişmiş v1.5.0** (gölgesiz) |
| **`'classic'`** | `'standard'` / `'performance'` | `NoToneMapping` | **Kapalı** | **Kapalı** | **`32×32`** klasik piksel (`NearestFilter`) | **Klasik v1.4.0** (birebir korunur) |

### 1.2. Canlı Geçiş (Hot-Swap) Akışı (`GameEngine.updateSettings`)

Kullanıcı maç veya Poligon sırasında `Esc` → Ayarlar'dan **`Görsel Stil`** veya **`Grafik Ölçeği`** değiştirdiğinde sayfa yenilenmeden şu 5 adım atomik çalışır:

1. **Renderer güncelle**: `toneMapping`, `toneMappingExposure`, `shadowMap.enabled`, `shadowMap.type = THREE.PCFSoftShadowMap`, `shadowMap.needsUpdate = true`.
2. **Işıklandırma & sis güncelle**: Sahnedeki mevcut `hemi`, `dirKey`, `dirFill` ışıklarının renk/şiddet/gölge ayarları ile `scene.background` ve `scene.fog` değerlerini aktif `(mapDef.atmosphere, visualStyle, graphicsQuality)` profiline göre güncelle.
3. **Statik haritayı yenile**: Eski `mapScene` kaldırılıp `dispose()` edilir; `buildMapScene(mapDef.id, this.atlas, visualStyle)` ile yeni stilin dokuları, Vertex AO'su ve `castShadow/receiveShadow` bayraklarıyla yeniden sahneye eklenir (`< 25 ms`, tek karelik temiz geçiş).
4. **3P Operatörleri yenile**: Aktif `remoteRigs` (ve Poligon mankenleri) için `rig.setVisualStyle(visualStyle, this.atlas, shadowsEnabled)` çağrılır → materyaller ve dokular yeni stile anında geçer, animasyon/pozisyon sıfırlanmaz.
5. **1P Viewmodel uyumu**: 1P silah/el mesh'leri `castShadow = false`, `receiveShadow = false` kalır (kamera yakınında kendi kendine gölge kırılması olmaz); `ACESFilmic` altında temiz okunur.

---

## 2. Stilize Görsel Motor Teknik Standardı (`'stylized'`)

### 2.1. Renderer, ACES Tone Mapping ve Gölge Haritası Bütçesi

- **Antialiasing**: `antialias: false` korunur (keskin stilize piksel kenarları + düşük VRAM).
- **Color Space**: `renderer.outputColorSpace = THREE.SRGBColorSpace`.
- **Tone Mapping**:
  - `'stylized'`: `THREE.ACESFilmicToneMapping`, harita bazlı `toneMappingExposure`:
    - `desert`: **`1.04`** (sıcak kumtaşı patlamadan altın ışık verir)
    - `abandoned_port`: **`1.02`** (soğuk ikindi aydınlığı ve yüksek operatör kontrastı korunur)
    - `avm_food_court`: **`0.98`** (parlak iç mekân fayansları ve LED tavan beyaza yanmaz)
  - `'classic'`: `THREE.NoToneMapping`, `toneMappingExposure = 1.00`.
- **Gölge Haritası (`PCFSoftShadowMap`)**:
  - Yalnızca **tek bir** yönlü güneş ışığı (`dirKey`) gölge üretir (`dirFill` ve `hemi` asla gölge atmaz).
  - Masaüstü (`!touchMode` & `standard`): `dirKey.shadow.mapSize.set(2048, 2048)`.
  - Tablet/dokunmatik (`touchMode` & `standard`): `dirKey.shadow.mapSize.set(1024, 1024)`.
  - Performans modu (`graphicsQuality === 'performance'`) veya `'classic'`: `renderer.shadowMap.enabled = false`, `dirKey.castShadow = false`.
  - **Shadow Acne / Peter-Panning Koruması**: `dirKey.shadow.bias = -0.0005`, `dirKey.shadow.normalBias = 0.045` (Liman'da `-0.0006` / `0.05`).

### 2.2. Sıfır-FPS-Maliyetli Gömülü Köşe Kararması (Baked Vertex AO — `MapBuilder.ts`)

`ref-desert-ingame.jpg`'deki duvar-zemin birleşimi, kemer altı ve bina köşesi derinliği runtime'da SSAO gibi ağır post-processing olmadan **harita inşa anında geometriye gömülü Vertex AO** ile elde edilir (`0 ms` per-frame GPU yükü; `performance` modda bile derinlik hissi sürer!):

#### Deterministik Vertex AO Algoritması
1. `MapBuilder.ts` içinde `visualStyle === 'stylized'` iken her birleştirilmiş collider ve dekor `BufferGeometry`'sine `color` (`Float32BufferAttribute`, 3 bileşen RGB) eklenir ve materyalde `vertexColors: true` açılır (`classic` modda `vertexColors: false` bırakılır).
2. Bir kutunun her yüzündeki 4 köşenin (`p0..p3`) dünya koordinatı `(vx, vy, vz)` ve yüz normali `N = (nx, ny, nz)` için:
   - Yüz düzlemindeki iki teğet eksen `T1, T2` boyunca köşeden içe değil **dışa doğru** `offset = 0.42 m` ve normal boyunca `epsN = 0.14 m` uzaklıktaki **3 komşu yoklama noktası** kontrol edilir:
     - `probeA = P + N * 0.14 + sign1 * T1 * 0.42`
     - `probeB = P + N * 0.14 + sign2 * T2 * 0.42`
     - `probeDiag = P + N * 0.14 + sign1 * T1 * 0.42 + sign2 * T2 * 0.42`
   - Her yoklama noktasının haritadaki diğer katı (`category !== 'ceiling'` hariç — tavan altı kararması için `ceiling` de dahil edilir!) AABB'lerden herhangi birinin içinde olup olmadığı sayılır (`occ ∈ {0, 1, 2, 3}`).
   - **Kararma Eğrisi (Harita Bazlı Gölge Tınısı)**:
     - `occ === 0` → `factor = 1.00`
     - `occ === 1` → `factor = 0.80` (AVM: `0.84`)
     - `occ === 2` → `factor = 0.66` (AVM: `0.72`)
     - `occ === 3` → `factor = 0.56` (AVM: `0.64`)
   - **Ek Zemin Temas Topraklaması (Vertical Grounding)**: Dikey yüzlerde (`|ny| < 0.1`) eğer köşe `vy <= 0.05 m` ise faktör `min(factor, 0.88)` ile yumuşakça topraklanır; üst kenar `1.00` kalır.
   - **Renk Harmoni Tınısı**: AO salt gri (`0.6, 0.6, 0.6`) değil, haritanın ortam gölge rengine doğru harmanlanır (`lerp(aoTint, white, factor)`):
     - **`desert`**: Sıcak toprak-okre gölge tınısı **`#4A3825`** (gölgeler kirli gri olmaz, `ref-desert-ingame.jpg` gibi sıcak kum gölgesi verir!).
     - **`abandoned_port`**: Soğuk çelik-deniz gölge tınısı **`#222C38`**.
     - **`avm_food_court`**: Hafif sıcak krem-nötr gölge tınısı **`#473E37`**.
3. **Bölünmüş Zemin Izgarası (Floor Subdivision for Clean AO)**: Büyük zemin levhası (`desert_shell_floor`, `port_shell_floor`, `shell_floor`) tek 4 köşeli quad olarak bırakılırsa köşe AO'su duvar diplerine düşmez. Bu nedenle `stylized` modda zemin üst yüzeyi **`2.0 m × 2.0 m` alt quad'lara** bölünerek (`MapBuilder.ts` içinde tek döngü, hâlâ tek `BufferGeometry` = **1 draw call!**) duvar, sütun ve sandık diplerinde yumuşak temas gölgesi (contact shadow) üretilir!

### 2.3. Üç Harita İçin Işık, Gölge ve Renk Sınırları (Mevcut Haritalarda Sıfır Bozulma)

Mevcut **AVM** ve **Terk Edilmiş Liman** haritalarının hiçbir collider'ı değişmez; `'stylized'` açıkken üç haritanın tamamı dengeli ve yüksek kontrastlı kalır:

| Harita (`MapId`) | `exposure` | `HemisphereLight` (Sky / Ground / Int) | `dirKey` (Renk / Int / Konum / Gölge Frustum) | `dirFill` | Özel Kısıt & Koruma Kuralı |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`desert`** (`desert_sun`) | `1.04` | `0xBFE0FF` / `0xB08B60` / `1.02` | `0xFFE8BE` · `1.65` · `(-38, 62, 30)` · `[-56, 56, 62, -62, 10, 180]` | `0x8FBCE8` · `0.46` | `desert_decor_sky_dome` (`r = 96`, `depthTest: false`, `renderOrder: -1000`, `castShadow = false`) & `outer_dunes` `castShadow = false`. |
| **`abandoned_port`** (`port_afternoon`) | `1.02` | `0xDCEAF8` / `0x55606D` / `0.95` | `0xFFF0D9` · `1.32` · `(-48, 56, 34)` · `[-64, 64, 68, -68, 10, 200]` | `0x9CC2E4` · `0.34` | **Aydınlık sınırı**: Gökyüzü `#9FB4C7` & sis `(0xA6BACB, 58, 215)` korunur; `port_fence_chainlink` `castShadow = false` (tel örgü gölge gürültüsü yapmaz); `port_decor_sky/sea/clouds` `castShadow = false`. |
| **`avm_food_court`** (`indoor_mall`) | `0.98` | `0xFFFDF5` / `0x6E645C` / `1.05` | `0xFFF5E6` · `0.92` · `(12, 22, 10)` · `[-24, 24, 30, -30, 2, 60]` | `0xCFE8FF` · `0.28` | **KRİTİK TAVAN KURALI**: `shell_ceiling` (`mall_ceiling_grid`) **`castShadow = false`** olmak zorundadır! Aksi hâlde kapalı tavan tüm AVM zeminini gölgeye boğar. Tavan hariç tüm duvar/kolon/bank/tezgâhlar yumuşak iç mekân gölgesi atar (`receiveShadow = true`). |

### 2.4. Stilize Prosedürel Doku Standardı (`TextureAtlas.ts`)

`TextureAtlas` API'si geriye dönük uyumlu olarak **`visualStyle: VisualStyle = 'stylized'`** parametresiyle genişletilir (`getMapTexture(materialId, style)`, `getTeamSkin(team, operatorId, style)`):

- **`'stylized'` Doku Filtreleme Kuralı**:
  - Çözünürlük: Hero zemin/duvar materyalleri **`128×128`** (`desert_sand_cobble`, `desert_sandstone_wall`), diğer tüm harita ve operatör dokuları **`64×64`**.
  - `tex.magFilter = THREE.NearestFilter` (yakından bakınca `ref-desert-ingame.jpg` gibi keskin bloklu-mimari dokuyu korur).
  - `tex.minFilter = THREE.LinearMipmapLinearFilter`, `tex.generateMipmaps = true`, `tex.anisotropy = Math.min(4, maxAnisotropy)` (uzak mesafede moiré/titreme tamamen ortadan kalkar!).
- **Mevcut AVM & Liman Dokularının `'stylized'` Modu**:
  - `AVM` ve `Liman` materyalleri için `'stylized'` modda mevcut prosedürel çizim fonksiyonları `64×64` hedefe ölçeklenmiş net derz/pah/pas/mikro-doku katmanlarıyla (ör. 2× detay + ince köşe kenar vurgusu) üretilir; `'classic'` modda ise mevcut `v1.4.0` `32×32` çizim kodu **tek satır değişmeden** çalışır!

---

## 3. 4 Operatörün Yeni Görsel Stile Uyarlanması (`CharacterRig.ts` + `TextureAtlas.ts`)

### 3.1. Değişmez Oynanış & İskelet Garantisi

Tüm 4 operatörün (**Kaplan, Tilki, Kurt, Şahin**) kimliği, rolü, hitbox boyutları (`halfWidth: 0.35 m`, ayakta `1.80 m` / eğik `1.25 m`), `PLAYER_HIT_ZONES` oranları, eklem pivotları (`leftLeg/rightLeg`, `upperRoot`, `headPivot`, `leftArm/rightArm`, `weaponSocket`), silah yuvaları, 3.0 sn spawn kalkanı ve 2.20 sn 3P ölüm animasyonu **%100 korunur**.

### 3.2. Sıcak Çöl Kumtaşı Arka Planında Kontrast ve Siluet Kuralları (`50–65 m` Okunurluk)

`Çöl Karakolu` arka planı yüksek parlaklıkta sıcak kumtaşı-okre bandındadır (`#D8BC92`–`#E6CEA8`, `L* ≈ 72–82`, terakota çatılar `#C26B4A`). Operatörlerin 50–65 m mesafede **saliseler içinde seçilebilmesi** için:

1. **Koyu Mat Taban Silueti (`L* ≈ 18–30`)**: İki takımın ana üniforma ve hücum yeleği kumtaşından en az **`45+` L\* parlaklık farkı** ile ayrılır — hiçbir operatör kum/bej/haki kamuflaj giymez!
2. **Terakotadan Ayrışan Takım Vurguları**:
   - **Kırmızı Takım (`red`)**:
     - Üniforma tabanı (`64×64` mat ripstop taktik kumaş): Koyu Karbon-Grafit **`#22262E`** / **`#2E333E`** / dikiş gölgesi **`#171A20`**.
     - Hücum yeleği: Mat Koyu Füme-Oksit **`#342E2E`** / plaka **`#423B3B`** / cep gölgesi **`#211D1E`**.
     - Takım vurgusu (omuz pazubantları, göğüs/sırt şeridi, miğfer/bere/bandana bandı, bacak şeridi): Soğuk parlak **Al-Kırmızı `#D93832`** + üst parlama **`#FF5E57`** *(turuncuya kaymadığı için `#C26B4A` terakotayla asla karışmaz!)*.
   - **Mavi Takım (`blue`)**:
     - Üniforma tabanı (`64×64` mat ripstop taktik kumaş): Derin Lacivert-Çelik **`#1D2A3A`** / **`#293B50`** / dikiş gölgesi **`#141D29`**.
     - Hücum yeleği: Mat Deniz-Arduvaz **`#243546`** / plaka **`#32475C`** / cep gölgesi **`#192634`**.
     - Takım vurgusu: Yüksek doygunluklu **Kobalt Mavi `#2563EB`** + üst parlama **`#60A5FA`** *(sıcak sarı-kumun tam tamamlayıcı zıddı — 65 m'den anında parlar!)*.

### 3.3. `CharacterRig.ts` Materyal & Gölge Kalibrasyonu (`'stylized'` vs `'classic'`)

| Materyal Yuvası (`BodyMaterialSlot`) | `'stylized'` (`ACESFilmic` + Gölgeler) | `'classic'` (`v1.4.0` Birebir Korunur) |
| :--- | :--- | :--- |
| **`pants`, `torso`, `limb`, `fabric`** *(Mat taktik kumaş)* | `roughness: 0.88`, `metalness: 0.02`, `emissiveIntensity: 0.05` (takım rim tınısı `0x2A1010` / `0x0E1D33`) | `roughness: 0.82`, `metalness: 0.06`, `emissiveIntensity: 0.09` |
| **`headFront`, `headSide`** *(Stilize ten & yüz)* | `roughness: 0.84`, `metalness: 0.01`, `emissiveIntensity: 0.06` (`0x1F1612`) | `roughness: 0.82`, `metalness: 0.06`, `emissiveIntensity: 0.08–0.10` |
| **`gear`** *(Miğfer, dizlik, bot, kemer, kulaklık)* | `roughness: 0.62`, `metalness: 0.14`, `emissiveIntensity: 0.04` | `roughness: 0.58`, `metalness: 0.18`, `emissiveIntensity: 0.08` |
| **`accent`** *(Takım şeritleri, bandana, pazubant)* | `roughness: 0.52`, `metalness: 0.06`, `emissive: accentHex`, `emissiveIntensity: 0.22` | `roughness: 0.48`, `metalness: 0.12`, `emissiveIntensity: 0.24` |
| **`goggleLens` / `watchGlass` / `badge`** | Lens/Cam: `roughness: 0.16, metalness: 0.52` · Şahin Altın Rozet: `0xF5B82E, roughness: 0.26, metalness: 0.78` | v1.4.0 değerleri korunur |
| **Gölge Bayrakları (`castShadow` / `receiveShadow`)** | Tüm vücut pivot mesh'leri & 3P `weaponSocket`: **`castShadow = shadowsEnabled`**, **`receiveShadow = shadowsEnabled`** (`shieldMesh` ve `nameplate` daima **`false / false`**!) | Tümü **`false / false`** |

### 3.4. Operatör Bazlı `64×64` Stilize Doku ve Detay Spesifikasyonu (`'stylized'`)

`'stylized'` modda `TextureAtlas.ts`, eski `32×32` 2px gürültülü dijital kamuflaj blokları yerine `64×64` **mat dokuma taktik kumaş + dikiş/kayış/MOLLE/kask/yüz** detayları çizer (`'classic'` modda ise v1.4.0 `generateTeamSkin` fonksiyonu **birebir** çalışır):

| Operatör | Siluet Kimliği (Korunur) | `'stylized'` (`64×64`) Görsel İyileştirmeleri (`ref-desert-ingame.jpg` Uyumlu) |
| :--- | :--- | :--- |
| **1. Kaplan** (`kaplan`) | `MİĞFERLİ` · Ağır taktik miğfer + alında gözlük + boom mikrofon + ağır yelek | • **Yelek & Kumaş**: Çapraz ripstop kumaş örgüsü, 3'lü şarjör cebi üst kapak dikişleri, omuz Velcro takım yaması, bel kemerinde fırçalanmış çelik toka gölgesi (`#94A3B8` / `#475569`).<br>• **Baş & Miğfer**: Mat koyu arduvaz miğfer yüzeyi (`#2B333C`), çene kayışı temas gölgesi, sıcak stilize yüz konturu (elmacık ve burun köprüsü yumuşak ışık/gölge düzlemleri), füme gözlük camında diyagonal güneş parlaması.<br>• **Kol & Bot**: Güçlendirilmiş siyah eldiven parmak boğumları, bot bilek bağcık detayları ve kalın kauçuk dış taban. |
| **2. Tilki** (`tilki`) | `MİĞFERSİZ` · Kısa dik saç + aktif kulaklık/mikrofon + kıvrık kol + hafif keşif yeleği | • **Yelek & Kumaş**: İnce keşif plaka taşıyıcı, göğüs telsiz cebi ve omuz kablo kılavuzu, kıvrık kol manşet gölgesi, sol bilekte saat kadran parlaması.<br>• **Baş & Saç**: `64×64` çok tonlu stilize saç tutamları (`#261F1B`, `#3C3029`, `#52433A`), kulaklık sünger kenarı + takım rengi dış kulak kapağı, temiz keskin kaş ve çevik ifade.<br>• **Kol & Bot**: Açık ten önkol gölge geçişi, yarım parmak eldiven boğumları ve hafif keşif botu. |
| **3. Kurt** (`kurt`) | `BANDANALI` · Sarkan bağcıklı takım bandanası + açık kaslı kollar + komando bilek sargısı | • **Yelek & Kumaş**: Çapraz göğüs kayışlı komando yeleği, yıpranmış mat kumaş katları, uyluk kılıfında takım vurgulu kilit bandı.<br>• **Baş & Bandana**: `64×64` dokuma kumaş kırışıklıklı alın bandanası (takım rengi + koyu gölge kıvrımı), ensede hareketli 3D bağcık kuyrukları, bronz ten üzerinde hafif kirli sakal/çene gölgesi ve sert odaklanmış kaşlar.<br>• **Kol & Bot**: Açık kaslı kol ton geçişi (omuz/dirsek/önkol hacmi), takım şeritli kumaş bilek sargısı ve parmaksız komando eldiveni. |
| **4. Şahin** (`sahin`) | `SAKALLI & BERELİ` · Yana yatık bere + altın rozet + gür sakal/bıyık + ağır zırhlı omuzluk | • **Yelek & Kumaş**: Çift katmanlı ağır balistik göğüs zırhı, metalik perçin noktaları, kalın omuzluk zırh plakaları ve çift kayışlı ağır uyluk kılıfı.<br>• **Baş & Bere/Sakal**: Mat yün dokulu koyu bere (`#242932`), önde parlak altın komutan arması, `64×64` çok katmanlı gür sakal/bıyık tel gölgeleri (`#36281E` / `#4E3B2D` / `#664F3E` — hafif kır vurgulu deneyimli görünüm).<br>• **Kol & Bot**: Ağır zırhlı bileklik manşeti, güçlendirilmiş taktik eldiven ve kalın tabanlı zırhlı bot. |

---

## 4. Performans ve Kalite Koruma Sınırları (`60+ FPS`)

1. **Draw Call Tavanı**:
   - `desert`: `13` collider batch + `≤ 10` dekor mesh = **`≤ 23` statik draw call**.
   - `abandoned_port`: **`≤ 32` statik draw call** (korunur).
   - `avm_food_court`: **`≤ 14` statik draw call** (korunur).
2. **Gölge Maliyeti Kontrolü**:
   - Yalnızca `1` yönlü ışık (`dirKey`) gölge üretir; `shadow.autoUpdate = true` (hareketli 3P operatörler için) ancak `graphicsQuality === 'performance'` veya `visualStyle === 'classic'` iken gölge haritası tamamen kapatılır (`0` gölge geçişi).
   - Tüm dekoratif zemin çizgileri, gökyüzü kubbeleri, bulutlar, uzak kum tepeleri/deniz, tel örgüler, 1P viewmodel, spawn kalkanları ve nameplate'ler **`castShadow = false`** taşır.
3. **Geometri Önbelleği**:
   - `CharacterRig` içindeki `operatorBodyGeometryCache` yalnızca geometriyi tuttuğundan (`visualStyle` geometriyi değil materyal/doku/gölge bayraklarını değiştirir) stil geçişinde ekstra geometri belleği harcanmaz!
4. **Hızlı Rollback Doğrulaması**:
   - `visualStyle = 'classic'` yapıldığında:
     - `renderer.toneMapping === THREE.NoToneMapping`
     - `renderer.shadowMap.enabled === false`
     - `TextureAtlas` tüm harita ve operatör dokularını `32×32` `NearestFilter` (`generateMipmaps = false`) ile döndürür
     - `MapBuilder` Vertex AO'yu kapatır (`vertexColors: false`)
     - `CharacterRig` `v1.4.0` klasik materyal parametrelerini ve `32×32` dijital kamuflaj dokularını kullanır.
