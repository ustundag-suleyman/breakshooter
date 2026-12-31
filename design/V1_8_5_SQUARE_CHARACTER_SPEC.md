# Breakshooter v1.8.5 — Seçenek 1: Hafif Pahlı Taktik Kare Karakter & Yüksek Detaylı Doku Şartnamesi

- **Sürüm:** `v1.8.5`
- **Durum:** Kullanıcı Onaylı Konsept → Geliştirici Teslimat Şartnamesi (CTO İncelemesine Hazır)
- **Onaylı Görsel Referanslar:**
  - Ana Karşılaştırma (Sol Panel — *SEÇENEK 1: HAFİF PAHLI TAKTİK KARE*): `design/ref-character-square-compare.png`
  - 4 Operatör Şeridi (Üst Sıra — *SEÇENEK 1: HAFİF PAHLI TAKTİK KARE*): `design/ref-character-square-operators.png`
- **Önceki Referanslar (İskelet & Animasyon Temeli Korunur):** `design/V1_7_0_HELI_AND_CHARACTER_SPEC.md` (§B.2 & §B.4), `frontend/src/components/PixelOperatorAvatar.tsx`
- **Kapsam:** **Yalnızca Frontend** (`frontend/src/game/CharacterRig.ts`, `frontend/src/game/TextureAtlas.ts`, `frontend/src/game/__tests__/frontend.test.ts`). **Backend, sunucu hitbox'ı, ağ protokolü ve `PixelOperatorAvatar.tsx` değişmez.**

---

## 0. Yönetici Özeti: Oyun İçi Karakter Neden Referansa Benzemiyordu?

Kullanıcı **Seçenek 1: Hafif Pahlı Taktik Kare** tasarımını onayladı ve kritik bir hedef koydu: *oyun içi Three.js karakterleri, onaylanan referans görsellerle birebir aynı görsel keskinliğe ve kaliteye ulaşmalı.*

Mevcut kodun (`CharacterRig.ts` ve `TextureAtlas.ts`) analizi sonucu ortaya çıkan **5 teknik boşluk** ve bu şartnamedeki kesin çözümleri:

| # | Mevcut Kök Neden (`v1.7.0`) | v1.8.5 Kesin Çözümü |
| :---: | :--- | :--- |
| **1** | `stylized` mod tamamen oval/kapsül (`SphereGeometry`, `CapsuleGeometry`, `CylinderGeometry`, `TorusGeometry`); `classic` mod ise aşırı yuvarlak yastık pah (`r = 0.058`) ve küre miğfer/bere/dirsek kullanıyordu. | **Sıfır Oval / İnce Pahlı Taktik Blok:** Gövde, kafa, uzuv, mafsal ve tüm operatör aksesuarlarında oval/küre/kapsül/silindir yasaklanır. Yalnızca ince kenar pahlı (`r = 0.010–0.022 m`, `segments = 2`) `RoundedBoxGeometry` ve düz `BoxGeometry` kullanılır. 11 eklemli iskelet ve hitbox %100 korunur. |
| **2** | Tek 64×64 `limb` dokusu (pazubantı+eldiven) hem üst kola hem önkola; tek 64×64 `pants` dokusu (dizlik+bot) hem uyluğa hem baldıra giydiriliyordu (çift baskı hatası). Yelek (`fabric`) ve miğfer/zırh/bot (`gear`) tamamen dokusuz düz `vertexColors` plastiğiydi. | **10 Slotlu Segment Bazlı 128×128 Doku Mimarisi:** `headFront`, `headSide`, `torso`, `vest`, `upperArm`, `forearm`, `thigh`, `shin`, `gear`, `boot` ayrılır. Çift baskı tamamen biter; yelek, miğfer, dizlik ve botlar panel gölgeleri, MOLLE dikişleri ve bağcık/taban dokusuyla çizilir. |
| **3** | Karakter parçalarının etrafında grafik siluet ayrımı yoktu; aşırı takım-renkli `emissiveIntensity (0.22)` kumaşı plastik ve soluk gösteriyordu. | **İnce Koyu Kömür Siluet Konturu (Inverted-Hull) + Panel AO:** `stylized` modda her pivot için birleştirilmiş tek `THREE.BackSide` koyu kömür (`#161B22`) kontur mesh'i (`0.008–0.010 m` ortalama normal şişirme) + doku kenarlarında 2–3 px iç panel çerçevesi uygulanır; `emissive` dengelenir. |
| **4** | Operatör aksesuarları (miğfer, saç, bere, sakal, gözlük) yumuşak küre/kapsüllerle yaklaşık çiziliyordu. | **4 Operatörün Seçenek 1 Birebir Blok Dökümü:** Kaplan, Tilki, Kurt ve Şahin'in tüm kafa/gövde/kol/bacak parçaları ve hem Kırmızı hem Mavi takım renk paletleri milimetrik koordinatlarla tanımlanır. |
| **5** | Görsel kabul yalnızca birim testleri ve üçgen sayısıyla ölçülüyordu. | **Zorunlu Görsel QA Kapısı:** Gerçek Three.js WebGL render ekran görüntüleri alınır; `ref-character-square-compare.png` (Sol) ve `ref-character-square-operators.png` (Üst) ile yan yana kıyaslanmadan onay verilmez. |

---

## 1. Sıfır Oval / İnce Pahlı Taktik Blok Geometrisi & 11 Eklemli İskelet (`CharacterRig.ts`)

### 1.1. Yasaklı Primitif & İnce Kenar Pahı Kuralı

1. **Kesin Yasak (Gövde, Kafa, Uzuv, Mafsal & Operatör Aksesuarları):**
   - `getOrCreateOperatorBodyGeometries` (hem `stylized` hem `classic`) ve kafa üreticisi içinde **`SphereGeometry`, `CapsuleGeometry`, `CylinderGeometry` ve `TorusGeometry` KESİNLİKLE KULLANILMAZ.**
   - *Tek istisna:* `flagSocket` içindeki CTF sırt bayrağı direği (`backPole` + `backFinial`) karakter anatomisinin parçası değildir, mevcut hâliyle korunur.
   - Boom mikrofon çubuğu ve başlığı dahi ince kare/dikdörtgen `BoxGeometry` (`0.011 × 0.14 × 0.011 m` + `0.024 × 0.020 × 0.022 m`) ile üretilir.
2. **İnce Kenar Pahı Kalibrasyonu (`RoundedBoxGeometry`):**
   - Eski `classic` moddaki yumuşak yastık pah (`radius = 0.048–0.058 m`) **yasaktır**.
   - Seçenek 1 referansındaki ışığı yakalayan net, taktik kenar kırılımı için **3 kademeli ince pah standardı** uygulanır:

| Parça Sınıfı | `stylized` Pah (`radius`) | `stylized` `segments` | `classic` Pah (`radius`) | `classic` `segments` | Örnek Parçalar |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Büyük Hero Bloklar** | `0.018 – 0.022 m` | `2` | `0.010 m` | `1` | Kafa, ana gövde, hücum yeleği, ağır göğüs plakası |
| **Orta Uzuv & Zırh Blokları** | `0.014 – 0.018 m` | `2` | `0.008 m` | `1` | Uyluk, baldır, üst kol, önkol, omuzluk, miğfer kabuğu, bot gövdesi |
| **Küçük Detay Blokları** | `0.010 – 0.013 m` | `2` | `0` (`BoxGeometry`) | `—` | Şarjör cepleri, kare dizlik/dirseklik, gözlük çerçevesi, kulaklık, saç/sakal blokları, kılıf, bere katmanları |
| **İnce Şerit & Plakalar** | `0` (`BoxGeometry`) | `—` | `0` (`BoxGeometry`) | `—` | Takım şeritleri, kemer tokası, gözlük camı, saat camı, altın rozet, boom mikrofon |

### 1.2. 11 Eklemli İskelet Hiyerarşisi & Hitbox Değişmezliği

`V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.2` ve `§B.4` eklem hiyerarşisi, pivot adları, yerel ofsetler ve tüm kinematik açılar (koşu, strafe yatışı, gerçek çömelme, zıplama, 180 ms iniş süspansiyonu, geri tepme, bıçak savurma, helikopter halat tutuşu, ölüm devrilmesi) **%100 korunur**:

```text
root (x, y, z, yaw)
 ├── pelvis-pivot               [baz Y = 0.80 m; eğilme Y = 0.44 m]
 │    ├── left-hip-pivot        [pos: (-0.125, 0, 0)]
 │    │    └── left-knee-pivot  [pos: (0, -0.39, 0)]
 │    ├── right-hip-pivot       [pos: (+0.125, 0, 0)]
 │    │    └── right-knee-pivot [pos: (0, -0.39, 0)]
 │    └── upper-root            [pos: (0, 0, 0)]
 │         ├── head-pivot            [pos: (0, +0.62, 0)]
 │         ├── left-shoulder-pivot   [pos: (-0.31, +0.55, 0)]
 │         │    └── left-elbow-pivot [pos: (0, -0.27, 0)]
 │         ├── right-shoulder-pivot  [pos: (+0.31, +0.55, 0)]
 │         │    └── right-elbow-pivot[pos: (0, -0.27, 0)]
 │         ├── weapon-socket         [pos: (+0.20, +0.37, -0.34)]
 │         └── flag-socket           [pos: (0, +0.42, +0.20)]
 ├── shieldMesh                 [3.0 sn doğuş koruması]
 └── nameplate                  [takım arkadaşı etiketi]
```

**Milimetrik Hitbox Kalibrasyon Kuralları (Tüm 4 Operatör × İki Mod):**
- **Bot Tabanı (Ayakta):** `pelvis (0.80) + knee (-0.39) + botAlt (-0.41) = 0.000 m` (zemine tam basar, batmaz/uçmaz).
- **Ayakta Tepe Yüksekliği:** `pelvis (0.80) + headPivot (0.62) + kafaVeAksesuarTepe (0.372–0.382) = 1.792 – 1.802 m` (test aralığı: `[1.790, 1.805] m`).
- **Eğilme (Çömelme) Tepe Yüksekliği:** `pelvis (0.44) + upperOffset (-0.106) + upperTilt (-0.52 rad)` ile **`1.240 – 1.255 m`** (mevcut `PELVIS_CROUCH_Y = 0.44`, `UPPER_CROUCH_OFFSET_Y = -0.106`, `UPPER_CROUCH_TILT_X = -0.52` sabitleri korunur; `scale.y` ezmesi kesinlikle YOKTUR).
- **Genişlik Sınırı:** Omuz + zırh dâhil `|x| ≤ 0.45 m`, çekirdek gövde `halfWidth ≤ 0.35 m` (hitbox ile uyumlu).

### 1.3. Boşluksuz İçe Gömülü Kare Blok Mafsal Mekanizması (Diz, Dirsek, Kalça)

Küre mafsal kaldırıldığında eklemler bükülürken (`knee.rotX = -1.15 rad`, `elbow.rotX = +1.15 rad`) yarık veya boşluk oluşmaması için **içe gömülü pahlı blok bindirme (recessed interlocking block hinge)** uygulanır:

1. **Diz Mafsalı (`left-knee-pivot` / `right-knee-pivot` @ `y = 0`):**
   - **Uyluk Bindirmesi (`hipPivot`):** Uyluk bloğu `0.210 × 0.415 × 0.220 m` (`r = 0.016`), merkez `y = -0.195 m` → üst ucu `+0.0125 m` (pelvise gömülür), alt ucu `-0.4025 m` (`kneePivot`'u `1.25 cm` aşağıdan örter).
   - **Baldır Üst Bindirmesi (`kneePivot`):** Baldır bloğu `0.192 × 0.295 × 0.202 m` (`r = 0.015`), merkez `y = -0.125 m` → üst ucu `+0.0225 m` yukarı çıkarak uyluğun içine gömülür.
   - **Gömülü Blok Mafsal Çekirdeği (`kneePivot`):** Tam pivot merkezinde (`y = 0, z = +0.004`), `0.172 × 0.112 × 0.184 m` (`r = 0.014`, `gear` koyu kömür-arduvaz tonu) — diz `75°` büküldüğünde arka/yan yüzü tamamen dolu tutar.
   - **Ön Kare Pahlı Dizlik (`kneePivot`):**
     - Alt dizlik tabanı: `0.160 × 0.138 × 0.044 m` (`r = 0.012`), merkez `(0, +0.006, -0.106)`, `gear` koyu çerçeve.
     - Üst kabartma koruma plakası: `0.124 × 0.102 × 0.024 m` (`r = 0.010`), merkez `(0, +0.006, -0.122)`, `gear` orta arduvaz.
     - Arka bağlantı kayışı: `0.204 × 0.032 × 0.212 m` (`BoxGeometry`), merkez `(0, +0.004, 0)`, `gear` koyu kayış.

2. **Dirsek Mafsalı (`left-elbow-pivot` / `right-elbow-pivot` @ `y = 0`):**
   - **Üst Kol Bindirmesi (`shoulderPivot`):** `0.166 × 0.285 × 0.168 m` (`r = 0.015`), merkez `y = -0.135 m` → alt ucu `-0.2775 m` (`elbowPivot`'u `0.75 cm` örter).
   - **Önkol Üst Bindirmesi (`elbowPivot`):** `0.150 × 0.218 × 0.152 m` (`r = 0.014`), merkez `y = -0.088 m` → üst ucu `+0.021 m` yukarı uzanarak üst kola gömülür.
   - **Gömülü Blok Dirsek Çekirdeği (`elbowPivot`):** Merkez `(0, 0, 0)`, `0.136 × 0.092 × 0.140 m` (`r = 0.013`). Kaplan & Şahin'de `gear` koyu kumaş/zırh + arka yüzde kare pahlı dirseklik (`0.118 × 0.096 × 0.038 m`, `r = 0.010`, `z = +0.072`); Tilki & Kurt'ta ten tonunda gömülü kare blok (yuvarlak top YOK).

3. **Kalça & Bel Geçişi (`pelvis-pivot` / `upper-root`):**
   - `upper-root` alt tabanında pelvis kapatma bloğu: `0.470 × 0.130 × 0.268 m` (`r = 0.016`), merkez `(0, +0.025, 0)`, `thigh` kamuflaj dokusu ile. Uyluklar öne/arkaya `±36°` açıldığında veya çömelmede bel ile uyluk arasında boşluk kalmaz.

### 1.4. Ortak Temel Gövde & Uzuv Parça Ölçü Tablosu (Metre)

| Pivot | Parça | Ölçü `W × H × D` (m) | `r` (stylized) | Merkez `(x, y, z)` | Doku / Slot |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `left/right-hip` | Uyluk ana bloğu | `0.210 × 0.415 × 0.220` | `0.016` | `(0, -0.195, 0)` | `thigh` |
| `right-hip` | Tabanca kılıfı + üst kayış | `0.060 × 0.170 × 0.112` / `0.224 × 0.034 × 0.232` | `0.012` / `0` | `(+0.118, -0.195, -0.008)` / `(0, -0.175, 0)` | `gear` |
| `left-hip` | Yan taktik cep | `0.048 × 0.135 × 0.110` | `0.012` | `(-0.114, -0.210, +0.008)` | `gear` |
| `left/right-knee` | Gömülü diz mafsalı + baldır | `0.172 × 0.112 × 0.184` + `0.192 × 0.295 × 0.202` | `0.014` / `0.015` | `(0, 0, +0.004)` / `(0, -0.125, 0)` | `gear` / `shin` |
| `left/right-knee` | Kare dizlik (taban + kapak + kayış) | `0.160 × 0.138 × 0.044` + `0.124 × 0.102 × 0.024` | `0.012` / `0.010` | `(0, +0.006, -0.106)` / `(0, +0.006, -0.122)` | `gear` |
| `left/right-knee` | Bot gövdesi + burun + dişli taban | `0.204 × 0.135 × 0.244` + `0.218 × 0.046 × 0.284` | `0.015` / `0.008` | `(0, -0.320, -0.014)` / `(0, -0.387, -0.022)` | `boot` |
| `upper-root` | Pelvis kapatma + ana gövde | `0.470 × 0.130 × 0.268` + `0.486 × 0.610 × 0.276` | `0.016` / `0.020` | `(0, +0.025, 0)` / `(0, +0.310, 0)` | `thigh` / `torso` |
| `upper-root` | Hücum yeleği (operatöre göre en/derinlik) | `0.520 × 0.450 × 0.334` *(Şahin: `0.556/0.354`, Tilki: `0.488/0.314`)* | `0.020` | `(0, +0.340, 0)` | `vest` |
| `upper-root` | Ön/Arka balistik plaka + omuz askıları | `0.348 × 0.240 × 0.040` / `0.348 × 0.280 × 0.040` | `0.012` | `(0, +0.405, ±(vestD/2 + 0.006))` | `vest` |
| `upper-root` | Göğüs & sırt takım barı | `0.296 × 0.056 × 0.024` | `0` | `(0, +0.468, ±(vestD/2 + 0.024))` | `accent` |
| `upper-root` | 3'lü kare pahlı şarjör cebi | `3 × (0.098 × 0.146 × 0.058)` | `0.012` | `(i*0.122, +0.232, -(vestD/2 + 0.022))` | `vest` |
| `upper-root` | Bel kemeri + metal toka + yan cepler | `vestW+0.018 × 0.070 × vestD-0.014` + `0.104 × 0.076 × 0.032` | `0.010` / `0` | `(0, +0.058, 0)` / `(0, +0.058, -(vestD/2))` | `gear` |
| `upper-root` | Kare yaka + kare boyun bloğu | `0.220 × 0.058 × 0.220` + `0.168 × 0.096 × 0.168` | `0.012` | `(0, +0.606, 0)` / `(0, +0.642, 0)` | `gear` / `fabric(skin)` |
| `head-pivot` | Kare pahlı kafa (`headSide` + `headFront`) | `0.340 × 0.336 × 0.340` | `0.018` | `(0, +0.168, 0)` | `headSide` / `headFront` |
| `left/right-shoulder` | Omuzluk (Kurt hariç) + üst kol | `0.212 × 0.156 × 0.212` *(Şahin: `0.252`)* + `0.166 × 0.285 × 0.168` | `0.015` | `(side*0.012, -0.026, 0)` / `(0, -0.135, 0)` | `gear` / `upperArm` |
| `left/right-elbow` | Gömülü dirsek + önkol + kare eldiven | `0.136 × 0.092 × 0.140` + `0.150 × 0.218 × 0.152` + `0.140 × 0.104 × 0.142` | `0.013` / `0.014` | `(0, 0, 0)` / `(0, -0.088, 0)` / `(0, -0.236, -0.004)` | `gear`/`forearm`/`gear` |

> **Kafa Geometrisi Bölme (`createSplitBeveledHeadGeometries`):**
> `RoundedBoxGeometry(0.340, 0.336, 0.340, segments, radius)` oluşturulur; 6 yüzlü yerleşimde yalnızca `-Z` yüzü (son `1/6` vertex dilimi) `headFront`, ilk `5/6` dilim `headSide` olarak ayrılır. `headFront` UV'lerinin yatayda ters (aynalı) olmaması ve yüzün tam `-Z` baktığında sağ-sol simetrik (kaş/göz/ağız dik, y=0 üstte) oturması birim test ile doğrulanır.

---

## 2. Segment Bazlı Yüksek Çözünürlüklü Doku Mimarisi (`TextureAtlas.ts`)

### 2.1. Yeni `CharacterSkinTextures` Arayüzü & Çift Baskı Hatasının Kökten Çözümü

Eski 5-slotlu yapı (`torso, headFront, headSide, limb, pants`) **10 ayrı segment slotuna** genişletilir (geriye dönük test uyumluluğu gerekiyorsa `limb` → `upperArm` ve `pants` → `thigh` alias olarak tutulabilir, ancak `CharacterRig.ts` **yalnızca yeni segment slotlarını** kullanır):

```ts
export interface CharacterSkinTextures {
  headFront: THREE.CanvasTexture;
  headSide: THREE.CanvasTexture;
  torso: THREE.CanvasTexture;
  vest: THREE.CanvasTexture;
  upperArm: THREE.CanvasTexture;
  forearm: THREE.CanvasTexture;
  thigh: THREE.CanvasTexture;
  shin: THREE.CanvasTexture;
  gear: THREE.CanvasTexture;
  boot: THREE.CanvasTexture;
}
```

### 2.2. Çözünürlük, Filtreleme & Panel Çerçevesi Kuralları

| Özellik | `stylized` (Gelişmiş — Seçenek 1) | `classic` (Klasik) |
| :--- | :--- | :--- |
| **Tuval Çözünürlüğü** | **`128 × 128 px`** (her 10 slot) | **`64 × 64 px`** (her 10 slot; sadeleştirilmiş) |
| **Doku Filtreleme** | `magFilter = THREE.NearestFilter`, `minFilter = THREE.LinearMipmapLinearFilter`, `generateMipmaps = true`, `anisotropy = maxAnisotropy` | `magFilter = THREE.NearestFilter`, `minFilter = THREE.NearestFilter`, `generateMipmaps = false` |
| **Renk Uzayı** | `THREE.SRGBColorSpace` | `THREE.SRGBColorSpace` |
| **Dijital Kamuflaj Izgarası** | `128×128` üzerinde keskin **`8×8 px` dijital piksel blokları** (4 tonlu, bulanık olmayan) | `64×64` üzerinde `4×4 px` dijital piksel blokları |
| **İç Panel Kenar Çerçevesi (AO)** | Her dokunun dış kenarlarında **`3 px` koyu iç kenar gölgesi (`rgba(16, 20, 26, 0.45)`)** + üstte `2 px` hafif kenar parlaması (`rgba(255, 255, 255, 0.08)`) | `1 px` sade kenar gölgesi |

> **Neden `magFilter = NearestFilter` + `minFilter = LinearMipmapLinearFilter`?**
> Yakın mesafede (lobide, yakın çatışmada, ekran görüntüsünde) dijital kamuflaj pikselleri, yüz çizgileri, gözler ve MOLLE dikişleri **cam gibi keskin** görünür (bulanıklaşmaz); uzak mesafede (25–50 m) mipmap + anizotropik filtreleme piksellerin titreşmesini (shimmer/aliasing) engeller.

### 2.3. Her 10 Doku Slotunun Kesin Çizim Şartnamesi (`128×128` Referans Izgara)

1. **`headFront` (`128×128`):** *Referans `ref-character-square-compare.png` ve `ref-character-square-operators.png` yüz stilinin birebir karşılığı:*
   - **Ten Tabanı:** Sıcak pürüzsüz taktik ten (`#ECA979` Kaplan, `#F0B082` Tilki, `#E49E6E` Kurt, `#E8A577` Şahin).
   - **Kare Yüz Çerçeve Gölgeleri:** Üst alın kenarında şapka/miğfer/saç altı `10 px` net gölge (`#C88356`), sol ve sağ dış kenarlarda `10 px` dikey yanak gölgesi (`#D18D60`), alt çenede `14 px` köşeli çene gölgesi (`#C58054`) ve en altta `4 px` koyu kenar hattı (`#1E222A` veya `#9B5E3A`).
   - **Kaşlar (`y: 40..50`):** Keskin, kararlı, hafif içe çatık kalın dikdörtgen kaşlar (`#211713`), altında `3 px` hafif gölge.
   - **Gözler (`y: 52..66`):** Yüksek kontrastlı temiz dikdörtgen gözler — dışta beyaz sklera (`#F8F6F2`, `22×14 px`), iç merkeze bakan keskin koyu göz bebeği (`#141110`, `12×14 px`) + üst köşede `3×3 px` hafif ışık noktası (`#475569`).
   - **Burun (`x: 58..70, y: 66..78`):** Sade, temiz küçük burun gölgesi (dikey `8×10 px` orta-ten + alt `12×4 px` gölge `#C88255` — karmaşık gürültü yok).
   - **Ağız (`x: 46..82, y: 88..94`):** Sade, kararlı düz çizgi (`#8E4F32`, uçlarda `4 px` koyu `#6F3A22`); Tilki'de sağ köşede hafif özgüvenli yükseliş; Şahin'de gür 3D sakal ile bütünleşik koyu bıyık+sakal tabanı.
   - **Operatör Çerçevesi:** Kaplan'da dış sol/sağ/alt kenarda koyu çene kayışı temas gölgesi; Kurt'ta üstte kırmızı/mavi bandana kenarı; Tilki'de üstte koyu saç kâkül pikselleri; Şahin'de alt `46 px` çok tonlu kare piksel sakal (`#3D2E23` / `#523F31` / `#2A1F17`).

2. **`headSide` (`128×128`):**
   - Ten + kulak/şakak gölgesi + operatör üst kafa bandı (Kaplan miğfer yan zırhı + dikey çene kayışı; Tilki koyu yan saç + kulaklık temas gölgesi; Kurt dağınık saç + takım bandanası yan şeridi; Şahin bere yan bandı + takım şeridi + yan favori & sakal).

3. **`torso` (`128×128`):**
   - 4-tonlu keskin dijital kamuflaj + yaka çevresi gölgesi + yan dikiş çizgileri + alt kemer temas gölgesi. (Üstüne 3D yelek oturduğu için göğüs/sırt açık kalan omuz ve yan kısımlarda temiz dijital kamuflaj görünür.)

4. **`vest` (`128×128` — YENİ!):**
   - Düz `vertexColors` **YOK**! Koyu mat taktik Cordura kumaş dokusu (`vestBase`, `vestMid`, `vestDark`) + her blok kenarında `3 px` koyu dikiş çerçevesi (`#181D24`) + yatay **MOLLE kayış hatları** (`y: 24, 42, 60, 78, 96` — `4 px` koyu şerit + `2 px` üst ışık + dikey `16 px` aralıklı dikiş bağlantıları) + üstte Velcro yama çerçevesi + şarjör cebi kapak dikişi & küçük plastik toka pikselleri + Şahin için köşe metal perçin noktaları (`#94A3B8`).

5. **`upperArm` (`128×128` — AYRILDI!):**
   - **Kaplan, Tilki, Şahin:** 4-tonlu dijital kamuflaj + tam orta-alt bölgede (`y: 66..90`, `24 px` yükseklik) **yüksek görünürlüklü takım pazubantı** (`accent` + üst `3 px` `accentBright` + alt `3 px` `accentShadow` + üst/alt `2 px` koyu dikiş `#181D24`) + omuz üstü dikiş gölgesi. **Eldiven çizimi YOK!**
   - **Kurt:** Kaslı açık ten dokusu (`#E6A274`, ön/arka hafif pazı hacim gölgesi `#D08C5E` / `#F3BC93`) + tam orta bölgede (`y: 54..78`, `24 px`) belirgin takım pazubantı (`accent` + üst/alt koyu çerçeve).

6. **`forearm` (`128×128` — AYRILDI!):**
   - **Kaplan:** 4-tonlu dijital kamuflaj + dirsek/bilek kıvrım gölgesi + alt `18 px` koyu bilek manşeti & cırt kayışı (`#272D36`). **İkinci pazubantı YOK!**
   - **Tilki:** Üst `18 px` kıvrılmış koyu kol manşeti (`uniformDark`) + `y: 18..112` açık önkol teni (`#F0B082` + hafif bilek gölgesi) + alt `16 px` parmaksız eldiven bilek kenarı.
   - **Kurt:** Açık kaslı önkol teni (`#E6A274`) + alt bölgede (`y: 82..112`, `30 px`) kumaş takım bilekliği (`accent` + üst/alt koyu `#1A1F27` sargı çerçevesi).
   - **Şahin:** Koyu dijital kamuflaj + alt yarıda (`y: 62..128`) ağır zırhlı önkol manşeti (`#3E4856`, yatay zırh plakası dikişleri + `2 px` parlak metal kenar `#7A8B9E` + takım ince şeridi `6 px`).

7. **`thigh` (`128×128` — AYRILDI!):**
   - 4-tonlu dijital kamuflaj + dış kenarda büyük kargo cebi dikiş dikdörtgeni (`#1C222A` ince hat + kapak gölgesi) + yatay bacak kılıfı kayış izi (`y: 52..64`, `#222831`) + üst/alt kenar panel AO'su. **Dizlik ve bot çizimi YOK!**

8. **`shin` (`128×128` — AYRILDI!):**
   - 4-tonlu dijital kamuflaj + üstte (`y: 8..24`) dizlik arka bağlama kayışı + pantolon yan dikişi + altta (`y: 100..128`) bot üstü paça kıvrımı & lastik büzgü gölgesi. **Dizlik ön plakası ve bot tabanı çizimi YOK!**

9. **`gear` (`128×128` — YENİ!):**
   - Miğfer, omuzluk, dizlik, dirseklik, kılıf, kemer ve eldiven bloklarının düz plastik yerine taktik kompozit malzeme görünmesini sağlar:
   - Nötr açık-orta taktik arduvaz tabanı (`#B8C0C8` — `vertexColors` ile çarpıldığında her parçanın kendi koyu/orta tonunu tam korur!), ince mat yüzey dokusu, dış kenarlarda **`4 px` koyu pah/panel gölgesi** (`#6C7480`), köşelerde ince cıvata/perçin detayları, yatay hafif taktik oluk/kaburga çizgileri.
   - *Önemli:* `gear` materyali `map: skin.gear` + `vertexColors: true` kullanır; böylece miğfer (`#4A535C`), dizlik (`#38404A`), omuzluk (`#455160`), eldiven (`#2E353F`) ve kemer (`#2A3038`) tek draw-call batch içinde kendi tonlarını korurken hepsi dokulu ve çerçeveli görünür!

10. **`boot` (`128×128` — YENİ!):**
    - Üst `26 px`: Bot boğazı + koyu yumuşak yaka (`#3B434E`).
    - Orta `64 px`: Koyu mat deri/Cordura taktik bot gövdesi (`#2C323B` / `#383F4B`), ortada **4 sıralı net bağcık + metal kancalar** (`#6A7482`), yan dikiş panelleri.
    - Alt `38 px`: Kalın kauçuk orta taban (`#20252C`) + altta **dişli tırtıklı dış taban** (`#14181E` + `8 px` aralıklı taban dişleri `#2E3540`).

### 2.4. PBR Malzeme & Aydınlatma Kalibrasyonu (`CharacterRig.ts`)

| Slot | `roughness` (`stylized` / `classic`) | `metalness` | `emissiveHex` | `emissiveIntensity` (`stylized` / `classic`) | Not |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `torso`, `upperArm`, `forearm`, `thigh`, `shin` | `0.86` / `0.88` | `0.03` | Nötr koyu (`0x181c22`) | `0.07` / `0.05` | Doğal mat kumaş — renk yıkaması/pembeleşme YOK |
| `vest` | `0.82` / `0.86` | `0.05` | `0x161a20` | `0.06` / `0.05` | Kalın Cordura / plaka taşıyıcı |
| `gear` (`map + vertexColors`) | `0.62` / `0.68` | `0.15` | `0x141820` | `0.06` / `0.04` | Miğfer, dizlik, omuzluk, eldiven, kemer |
| `boot` | `0.74` / `0.80` | `0.08` | `0x12151a` | `0.05` / `0.04` | Deri + kauçuk taban |
| `headFront`, `headSide` | `0.80` / `0.84` | `0.02` | `0x241914` | `0.09` / `0.06` | Temiz, canlı ten tonu |
| `fabric` (`vertexColors` — boyun/saç/sakal/bere) | `0.84` / `0.86` | `0.03` | `0x181412` | `0.06` / `0.05` | Mat kumaş/kıl |
| `accent` (takım şeritleri/bandana) | `0.46` / `0.50` | `0.06` | `accentHex` | `0.22` / `0.18` | Her haritada (çöl, kar, liman, AVM) anında okunur |
| `goggleLens`, `watchGlass` | `0.14` / `0.18` | `0.55` | `0x0f1824` | `0.08` / `0.08` | Parlak koyu vizör & saat camı |
| `badge` (Şahin rozeti) | `0.24` / `0.26` | `0.80` | `0xf5b82e` | `0.18` / `0.14` | Metalik altın kalkan |

---

## 3. "Keskin Konturlu Taktik Blok" Görünümü: İnce Koyu Siluet Konturu (Inverted-Hull)

`ref-character-square-compare.png` Sol Panel ve `ref-character-square-operators.png` Üst Sıra'daki keskin, grafiksel ve profesyonel duruşun anahtarı, ince pahlı blokların etrafındaki **ince koyu kömür konturu**dur.

### 3.1. Inverted-Hull Kontur Kuralları (`stylized`: AÇIK · `classic`: KAPALI)

1. **Paylaşımlı Kontur Malzemesi (`outlineMaterial`):**
   - `new THREE.MeshBasicMaterial({ color: 0x151921, side: THREE.BackSide, depthWrite: true, fog: true })`
   - Modül düzeyinde tek paylaşımlı materyal örneği (`sharedOutlineMaterial`, `userData.sharedRigMaterial = true` — karakter `dispose()` sırasında silinmez!).
2. **Ortalama Normal Boyunca Şişirme (`createInvertedHullOutlineGeometry`):**
   - Düz box/pah köşelerinde ayrık yüz normalleri boyunca itme yapılırsa köşelerde çizgi kırılır (gap oluşur).
   - **Zorunlu Algoritma:**
     1. Bir pivotun kontur alacak tüm hero geometrileri tek bir geçici `BufferGeometry` olarak birleştirilir (`mergeGeometries`).
     2. Konum bazlı (`x, y, z` `1e-4` yuvarlamalı anahtar) tüm eş-konumlu vertex'lerin normalleri toplanıp normalize edilerek **pürüzsüz ortalama normal (`smoothNormal`)** hesaplanır.
     3. Her vertex `pos += smoothNormal * thickness` kadar dışarı itilir.
     4. Gereksiz `uv` ve `color` öznitelikleri silinir (yalnızca `position` ve `index` kalır → minimum VRAM!).
     5. `mergeVertices(geo, 1e-4)` ve `markSharedRigGeometry(geo)` ile önbelleğe (`operatorBodyGeometryCache`) kaydedilir.
3. **Kalınlık Kalibrasyonu (`thickness`):**
   - **Gövde, kafa, uyluk, baldır, bot, üst kol, önkol, omuzluk, miğfer/bere:** **`0.0085 m`** (ekran üzerinde orta mesafede ~1.5–2 px net koyu kömür çerçeve; yakın planda kalınlaşmaz, uzak planda karakteri karartmaz).
   - **İnce/Küçük Detay Hariç Tutma Listesi (kontura dâhil EDİLMEZ):**
     - `goggleLens`, `watchGlass`, `badge`, ince göğüs/sırt `accent` şeritleri, boom mikrofon çubuğu, `kurt-bandana-tail-left/right`, `weaponSocket` içindeki `muzzleFlash`, `shieldMesh`, `nameplate`, `flagSocket`.
     - *Neden?* İnce şerit ve yüz önündeki küçük parçalar kontur alırsa yüzü/takım rengini karartır; ana hacim blokları kontur aldığında dış siluet ve eklem ayrımı kusursuz görünür.
4. **Pivot Başına Tek Birleştirilmiş Kontur Mesh'i:**
   - 10 hareketli pivot (`leftHip, leftKnee, rightHip, rightKnee, upperRoot, head, leftShoulder, leftElbow, rightShoulder, rightElbow`) için en fazla **1'er adet** kontur mesh'i eklenir (`mesh.userData.isRigOutline = true`).
   - `castShadow = false`, `receiveShadow = false`.
   - `triggerHitFlash()` kontur mesh'ini **atlar** (beyaz darbe parlaması içinde koyu kontur korunur).
   - `setVisualStyle('classic', ...)` çağrıldığında kontur mesh'leri hiç oluşturulmaz / eklenmez (`outlineCount === 0`); `'stylized'` yapıldığında önbellekten anında eklenir (`outlineCount === 10`).

---

## 4. 4 Operatörün Seçenek 1 Birebir 3D Parça & İki Takım Renk Paleti Dökümü

### 4.1. İki Takım Renk & Aksan Haritası (Tüm 4 Operatör İki Takımda Oynanır)

Her 4 operatör hem **Kırmızı Takım** hem **Mavi Takım** için seçilebilir. Takım kimliği uzak mesafede bile 100% okunur kalmalı, aynı zamanda referanstaki taktik renk uyumu korunmalıdır:

| Token | Kırmızı Takım (`team = 'red'`) | Mavi Takım (`team = 'blue'`) | Kullanım Alanı |
| :--- | :--- | :--- | :--- |
| **`accent`** | `#E03E36` (`0xe03e36`) | `#3B82F6` (`0x3b82f6`) | Miğfer tepe şeridi, göğüs/sırt takım barı, üst kol pazubantı, kulaklık kapağı, Kurt bandanası & bilekliği, Şahin bere bandı & omuzluk şeritleri |
| **`accentBright`** | `#FF756E` | `#7CC4FF` | Tüm takım şeritlerinin üst `2–3 px` ışık kenarı |
| **`accentShadow`** | `#9C211C` | `#1D4ED8` | Tüm takım şeritlerinin alt `2–3 px` gölge kenarı |
| **Kamuflaj (Kaplan & Kurt — Kırmızı)** | `['#3C463E', '#505C51', '#29302A', '#637063']` | `['#2E4156', '#3E5773', '#1F2D3D', '#527092']` | Referanstaki koyu haki-gri (Kırmızı) / lacivert-çelik (Mavi) dijital kamuflaj |
| **Kamuflaj (Tilki & Şahin — Mavi/Kırmızı)** | `['#353B42', '#474F59', '#24282E', '#5B6572']` | `['#2B3E54', '#3B5470', '#1E2C3C', '#4E6D90']` | Tilki/Şahin referans lacivert-arduvaz (Mavi) / füme-kömür (Kırmızı) dijital kamuflaj |
| **Hücum Yeleği (`vestBase / Mid / Dark`)** | `#3B433D / #4E5850 / #272D29` *(Tilki/Şahin: `#383E46 / #4B535E / #252A30`)* | `#324050 / #44566B / #222C38` | Plaka taşıyıcı, 3 şarjör cebi, omuz askıları |
| **Ekipman Zırh (`gearMid / gearDark`)** | `#4A535C / #2C323B` | `#465466 / #28313D` | Miğfer, omuzluk, dizlik, dirseklik, kılıf, kemer |
| **Bot (`bootBase / bootSole`)** | `#2E333B / #161A20` | `#29303A / #141820` | Bağcıklı taktik bot ve dişli taban |

### 4.2. Operatör 1 — KAPLAN (Miğferli Ağır Piyade · Ref: `compare` Sol & `operators` Üst-1)

- **Baş & Miğfer (`head-pivot`, tepe ≤ `0.376 m` → ayakta `1.796 m`):**
  - Ana kare-pahlı balistik miğfer kabuğu: `0.392 × 0.145 × 0.402 m` (`r = 0.018`), merkez `(0, +0.285, +0.010)`, `gear` (`#47524C` Kırmızı / `#3F4D5D` Mavi).
  - Üst miğfer tepe tablası (hafif daraltılmış ikinci kademe): `0.312 × 0.044 × 0.330 m` (`r = 0.014`), merkez `(0, +0.354, +0.010)`, `gear`.
  - **Merkez Tepe Takım Şeridi (`accent` — referanstaki en ayırt edici detay!):** `0.064 × 0.022 × 0.365 m` (`BoxGeometry`), merkez `(0, +0.368, +0.008)` + ön/arka alın düşüş şeridi `0.064 × 0.072 × 0.020 m` @ `z = -0.194` & `+0.210`.
  - Yan kulak koruma zırh blokları (`±X`): `0.056 × 0.155 × 0.242 m` (`r = 0.013`), merkez `(±0.194, +0.205, +0.036)`, `gear` + alt kulaklık çıkıntısı `0.046 × 0.095 × 0.110 m` (`r = 0.011`) @ `(±0.212, +0.160, +0.024)`.
  - **Ön Çıkıntılı Kare Taktik Gözlük:**
    - Dış çerçeve bloğu: `0.328 × 0.106 × 0.076 m` (`r = 0.013`), merkez `(0, +0.296, -0.184)`, `rotX = -0.06`, `gear` (`#323942`).
    - Koyu parlak cam (`goggleLens`): `0.278 × 0.068 × 0.036 m` (`BoxGeometry`), merkez `(0, +0.296, -0.208)`, `rotX = -0.06`.
    - Gözlük yan kayışları: `0.408 × 0.038 × 0.388 m` (`BoxGeometry`), merkez `(0, +0.288, +0.010)`, `gear` koyu kayış.
  - **Kare Çene Kayışı & Boom Mikrofon:** Sol/sağ dikey kayış `0.022 × 0.150 × 0.032 m` @ `(±0.172, +0.088, -0.045)` + alt çene kayışı `0.352 × 0.024 × 0.040 m` @ `(0, +0.008, -0.065)` + sol yan boom mikrofon (`BoxGeometry` çubuk + uç kapsülü).
- **Gövde, Kollar & Bacaklar:**
  - Standart ağır hücum yeleği (`0.520 × 0.450 × 0.334 m`), göğüste geniş takım barı, 3 kare şarjör cebi, kare pahlı omuzluk (`0.212 m`), kamuflajlı `upperArm` (geniş takım pazubantı), kamuflajlı `forearm` + kare dirseklik + koyu tam parmak eldiven, sağ uylukta tabanca kılıfı, kare dizlik + bağcıklı bot.

### 4.3. Operatör 2 — TİLKİ (Kulaklıklı Keşif Uzmanı · Ref: `operators` Üst-2)

- **Baş, Saç & Kulaklık (`head-pivot`, tepe ≤ `0.378 m` → ayakta `1.798 m`):**
  - Saç tabanı: `0.354 × 0.072 × 0.356 m` (`r = 0.013`), merkez `(0, +0.324, +0.008)`, `fabric` (`#332822`).
  - Arka ense saç bloğu: `0.340 × 0.155 × 0.062 m` (`r = 0.012`), merkez `(0, +0.236, +0.160)`, `fabric` (`#2B211C`).
  - **5 Açılı Pahlı Dik Saç Tutamı (Kapsül YOK!):**
    - Orta-sol tutam: `0.088 × 0.062 × 0.170 m` (`r = 0.011`), `(-0.082, +0.350, -0.018)`, `rot: (+0.16, +0.08, +0.08)`, `#4A3A31`.
    - Merkez dik tutam: `0.100 × 0.070 × 0.185 m` (`r = 0.012`), `(0.005, +0.354, -0.014)`, `rot: (+0.18, 0, -0.04)`, `#332822`.
    - Orta-sağ tutam: `0.090 × 0.064 × 0.172 m` (`r = 0.011`), `(+0.088, +0.348, -0.016)`, `rot: (+0.15, -0.08, -0.08)`, `#4A3A31`.
    - Ön kâkül tutamları (2 küçük açılı blok): `0.085 × 0.042 × 0.075 m` @ `(-0.055 / +0.065, +0.322, -0.145)`.
  - **Kare-Pahlı Aktif Kulaklık & Köprü Kafa Bandı (Torus YOK!):**
    - Üst düz köprü bandı: `0.398 × 0.028 × 0.056 m` (`r = 0.008`), merkez `(0, +0.362, +0.020)`, `gear` (`#323B46`).
    - Sol/sağ dikey köprü kolları: `0.028 × 0.182 × 0.050 m` (`r = 0.008`), merkez `(±0.194, +0.268, +0.020)`, `gear`.
    - Sol/sağ kare-pahlı kulaklık kapakları: `0.068 × 0.144 × 0.122 m` (`r = 0.013`), merkez `(±0.198, +0.168, +0.020)`, `gear` (`#252C36`).
    - Kulaklık dış takım rengi kare vurguları: `0.022 × 0.086 × 0.074 m` (`BoxGeometry`), merkez `(±0.228, +0.168, +0.020)`, `accent`.
    - Ağız önü boom mikrofon: sol kulaklıktan çeneye uzanan 2 parçalı kare `BoxGeometry` çubuk + mikrofon ucu.
- **Gövde & Uzuvlar:**
  - Çevik, daha dar hafif keşif yeleği (`0.488 × 0.435 × 0.314 m`), göğüste geniş takım barı, ön 2+1 kompakt şarjör cebi, hafif omuzluk (`0.186 m`).
  - Kısa kollu / sıvanmış üst kol (`upperArm`, takım şeritli), **çıplak kare-pahlı önkollar (`forearm`)**, **sol bilekte 3D kare taktik saat** (`gear` kayış `0.160 × 0.036 × 0.160 m` + dış yüzde parlak cam `watchGlass` `0.044 × 0.034 × 0.016 m`), parmaksız eldiven (alt ucunda parmak teni bloğu).

### 4.4. Operatör 3 — KURT (Bandanalı Komando · Ref: `operators` Üst-3)

- **Baş, Saç & Bandana (`head-pivot`, tepe ≤ `0.376 m` → ayakta `1.796 m`):**
  - Dağınık açılı blok saç tabanı + 4 dağınık üst tutam (`fabric` `#261E1A` / `#3B302A`, `r = 0.011`, maksimum tepe `0.374 m`).
  - **Alnı Saran Kare-Pahlı Takım Bandanası (`accent`):** `0.378 × 0.076 × 0.378 m` (`r = 0.014`), merkez `(0, +0.268, 0)` (Torus YOK!).
  - **Arka Bandana Kare Düğümü (`accent`):** `0.092 × 0.078 × 0.068 m` (`r = 0.012`), merkez `(0, +0.262, +0.198)` (Sphere YOK!).
  - **2 Adet Animasyonlu Açılı Blok Bandana Bağcığı (Kapsül YOK!):**
    - `kurt-bandana-tail-left`: `RoundedBoxGeometry(0.050, 0.235, 0.028, 1, 0.008)` @ `(-0.054, +0.160, +0.208)`, baz `rot: (+0.28, 0, -0.14)`.
    - `kurt-bandana-tail-right`: `RoundedBoxGeometry(0.052, 0.275, 0.028, 1, 0.008)` @ `(+0.054, +0.140, +0.208)`, baz `rot: (+0.34, 0, +0.16)`.
    - *Mevcut `CharacterRig.update()` içindeki koşu/rüzgâr dalgalanma animasyonu aynen korunur!*
- **Gövde & Uzuvlar:**
  - Kolsuz zeytin-gri/arduvaz taktik yelek (`0.506 × 0.450 × 0.326 m`) + çapraz göğüs kayışı + 3 şarjör cebi; **omuzluk YOK**.
  - **Açık Kaslı Kare-Pahlı Kollar:** Üst kol (`upperArm` kaslı ten + kalın 3D takım pazubantı bloğu `0.184 × 0.056 × 0.184 m` @ `y = -0.120`), önkol (`forearm` kaslı ten + 3D takım bileklik bloğu `0.166 × 0.048 × 0.166 m` @ `y = -0.168`), parmaksız komando eldiveni.
  - Kamuflaj pantolon + sağ uyluk kılıfı + kare dizlik + taktik bot.

### 4.5. Operatör 4 — ŞAHİN (Bereli Ağır Zırhlı Komutan · Ref: `operators` Üst-4)

- **Baş, Bere & Sakal (`head-pivot`, tepe ≤ `0.378 m` → ayakta `1.798 m`):**
  - **Yana Yatık Çok-Bloklu Açılı Pahlı Taktik Bere (Küre YOK!):**
    - Alt koyu bere kenar şeridi: `0.366 × 0.022 × 0.366 m` (`BoxGeometry`), `(0, +0.282, 0)`, `gear` (`#1F252E`).
    - Takım rengi bere bandı: `0.372 × 0.040 × 0.372 m` (`BoxGeometry`), `(0, +0.302, 0)`, `accent`.
    - Ana yana yatık bere gövdesi (blok): `0.395 × 0.078 × 0.384 m` (`r = 0.018`), merkez `(+0.024, +0.336, +0.008)`, `rot: (+0.03, 0, -0.11)`, `fabric` (`#2B333F`).
    - Üst bere tacı (hafif daraltılmış ikinci katman): `0.320 × 0.032 × 0.315 m` (`r = 0.014`), merkez `(+0.016, +0.364, +0.008)`, `rot: (+0.03, 0, -0.11)`, `fabric` (`#374150`).
    - Sağ yana sarkan bere kıvrım bloğu: `0.112 × 0.095 × 0.275 m` (`r = 0.016`), merkez `(+0.184, +0.302, +0.014)`, `rot: (0, 0, -0.26)`, `fabric` (`#252C36`).
    - **Ön Altın Kalkan Rozet:** Koyu taban `0.064 × 0.068 × 0.022 m` + altın kalkan `0.048 × 0.052 × 0.022 m` (`badge`) @ `(-0.064, +0.332, -0.184)`.
  - **Kare Çeneyi Saran 3D Pahlı Blok Gür Sakal + Bıyık:**
    - Ön ana sakal bloğu: `0.354 × 0.126 × 0.088 m` (`r = 0.014`), `(0, +0.056, -0.154)`, `fabric` (`#3D2E23`).
    - Sol/sağ yan favori & yanak sakalı blokları: `0.056 × 0.122 × 0.156 m` (`r = 0.012`), `(±0.162, +0.072, -0.074)`, `fabric` (`#3D2E23`).
    - Alt çene çıkıntı sakal bloğu: `0.244 × 0.068 × 0.076 m` (`r = 0.013`), `(0, -0.004, -0.150)`, `fabric` (`#30231A`).
    - Üst bıyık bloğu: `0.232 × 0.046 × 0.044 m` (`r = 0.010`), `(0, +0.114, -0.182)`, `fabric` (`#523F31`).
- **Gövde & Ağır Zırhlı Uzuvlar:**
  - Ekstra geniş zırhlı yelek (`0.556 × 0.460 × 0.354 m`) + **yüksek zırhlı boyun yakası** (`0.268 × 0.078 × 0.258 m`, `r = 0.014`, `@ y = +0.612`) + kalın ön göğüs plakası.
  - **Ekstra İri Pahlı Zırhlı Omuzluklar (`left/right-shoulder-pivot`):**
    - Ana zırh bloğu: `0.254 × 0.188 × 0.254 m` (`r = 0.016`), `(±0.018, -0.022, 0)`, `gear` (`#445264`).
    - Üst zırh katmanı: `0.220 × 0.044 × 0.220 m` (`r = 0.012`), `(±0.018, +0.066, 0)`, `gear` (`#56677D`).
    - Omuzluk dış takım şeridi: `0.266 × 0.044 × 0.266 m` (`BoxGeometry`), `(±0.018, -0.068, 0)`, `accent`.
  - Ağır zırhlı önkol manşet bloğu (`0.178 × 0.088 × 0.178 m`, `r = 0.012`) + güçlendirilmiş ağır eldiven + ekstra kalın kare dizlik (`0.174 × 0.148 × 0.056 m`).

---

## 5. Mod Ayrımı, Performans Bütçesi, Test Güncellemeleri & Görsel QA Kapısı

### 5.1. `stylized` (Gelişmiş) vs `classic` (Klasik) Karşılaştırması

| Özellik | `stylized` (Gelişmiş — Varsayılan) | `classic` (Klasik — Performans) |
| :--- | :--- | :--- |
| **Siluet** | **Seçenek 1: Hafif Pahlı Taktik Kare** (sıfır oval) | **Aynı Kare Blok Siluet** (sıfır oval; iki modda da oval karakter kalmaz!) |
| **Pah (`RoundedBoxGeometry`)** | `segments = 2`, ince pah `0.010–0.022 m` | `segments = 1`, minimal pah `0.008–0.010 m` (küçükler düz `BoxGeometry`) |
| **İnce Koyu Kontur (`BackSide`)** | **AÇIK** (`#151921`, `0.0085 m`, pivot başı 1 birleştirilmiş mesh) | **KAPALI** (`outlineCount === 0`) |
| **Doku Çözünürlüğü & Tipi** | 10 slot × `128×128`, `Nearest` mag + `LinearMipmapLinear` min + panel AO | 10 slot × `64×64`, `Nearest` mag/min, mipmapsiz |
| **Gölgeler** | `castShadow = shadowsEnabled`, `receiveShadow = false` (kontur `false`) | `castShadow = false`, `receiveShadow = false` |
| **11 Eklemli Animasyon** | Tam esnek 11 eklem | Tam esnek 11 eklem |
| **Canlı Geçiş (`setVisualStyle`)** | Poz/animasyon sıfırlamadan `operatorBodyGeometryCache` üzerinden anlık takas | Aynı |

### 5.2. Performans & Draw-Call Bütçesi

`PivotMeshBatcher` tüm parçaları `pivot × materialSlot` bazında birleştirir ve `operatorBodyGeometryCache` anahtarı `${visualStyle}:${operatorId}:${team}` altında paylaşır:

| Metrik | `stylized` (Kontur Dâhil) | `classic` (Kontursuz) | 16 Karakter (8v8) Toplam Sınırı |
| :--- | :---: | :---: | :---: |
| **Görünür Gövde Draw Call / Karakter** | `≤ 34` *(hedef `26–32`: ~18–22 gövde + 10 kontur)* | `≤ 22` | `≤ 544` *(stylized)* / `≤ 352` *(classic)* |
| **Görünür Toplam Draw Call (Silah Dâhil)** | `≤ 35` | `≤ 23` | `≤ 560` |
| **Üçgen Sayısı / Karakter** | `≤ 9.000` *(kontur dâhil)* | `≤ 4.800` | `≤ 144.000` *(stylized)* |
| **Paylaşımlı Geometri Buffer Belleği (16 Karakter)** | `< 6 MB` | `< 3 MB` | Tüm örnekler aynı `sharedRigGeometry`'yi paylaşır |
| **Doku VRAM (Tüm 8 Takım×Operatör Skini)** | `8 × 10 × 128² × 4B ≈ 5.2 MB` (+mipmap ~6.9 MB) | `~1.3 MB` | `TextureAtlas.dispose()` ile tüm 10 slot temizlenir |
| **Indexed Mesh & NaN Kontrolü** | `%100 indexed`, `0 NaN vertex` | `%100 indexed`, `0 NaN vertex` | Zorunlu |

### 5.3. `frontend.test.ts` Test Güncelleme Sözleşmesi

Mevcut testler korunur; yalnızca v1.7.0 oval/kontursuz beklentileri v1.8.5 Seçenek 1 kurallarıyla güncellenir:

1. **Sıfır Oval Kaynak & Geometri Doğrulaması:**
   - `getOrCreateOperatorBodyGeometries` ve kafa üreticisi içinde `SphereGeometry`, `CapsuleGeometry`, `CylinderGeometry`, `TorusGeometry` geçmediği doğrulanır *(sadece `flagSocket` direği hariç)*.
   - `RoundedBoxGeometry`, `mergeGeometries`, `mergeVertices`, `operatorBodyGeometryCache`, `sharedRigGeometry` varlığı korunur.
2. **Kontur Doğrulaması:**
   - `stylized` modda: `outlineCount >= 8 && outlineCount <= 10`, tüm kontur mesh'leri `THREE.BackSide`, `castShadow === false`, `receiveShadow === false`.
   - `classic` modda: `outlineCount === 0`.
3. **10 Segment Doku Doğrulaması:**
   - `atlas.getTeamSkin(team, opId, 'stylized')` tüm 10 slotu (`headFront, headSide, torso, vest, upperArm, forearm, thigh, shin, gear, boot`) `128×128` olarak döndürür; `upperArm !== forearm` ve `thigh !== shin` olduğu doğrulanır.
4. **Boyut, Hitbox & 11 Eklem Regresyonları (DEĞİŞMEZ):**
   - Ayakta `1.790 – 1.805 m`, çömelmede `1.240 – 1.255 m`, bot tabanı `~0.000 m`.
   - 11 pivot adı, `scale.y === 1` gerçek çömelme, `knee.rotation.x < -0.9`, strafe yatışı, geri tepme, helikopter halat tutuşu, ölüm devrilmesi ve CTF sırt bayrağı %100 geçmeye devam eder.
   - `setVisualStyle('stylized' <-> 'classic')` canlı geçişinde paylaşımlı önbellek geometri takası ve sıfır sızıntı (`dispose`) doğrulanır.

### 5.4. Zorunlu Görsel QA Doğrulama Kapısı (Referans Kıyaslaması)

Bu görevde yalnızca birim testlerinin geçmesi **YETERLİ DEĞİLDİR**. Uygulama sonrası **gerçek tarayıcı (WebGL / Three.js) ekran görüntüleri** alınarak aşağıdaki 6 kapı, `design/ref-character-square-compare.png` (Sol Panel) ve `design/ref-character-square-operators.png` (Üst Sıra) ile **yan yana görsel olarak** doğrulanacaktır:

| Kapı | Kontrol Edilecek Sahne / Poz | Kabul Kriteri |
| :---: | :--- | :--- |
| **QA-G1** | Kaplan (Kırmızı) — Ayakta Hazır & Koşu/Çömelme (`stylized`) | `ref-character-square-compare.png` Sol Panel ile yan yana: kafa/gövde/uzuv/miğfer tamamen kare-pahlı, sıfır oval/küre, göğüs/kol/miğfer kırmızı şeritleri canlı, ince koyu kömür dış kontur net. |
| **QA-G2** | Diz & Dirsek Yakın Çekim (Koşu & Çömelme) | Diz `-65°` ve dirsek `+65°` bükülüyken mafsallarda sıfır boşluk/yarık; kare pahlı dizlik/dirseklik hizalı; çift baskı (üst kolda eldiven / uylukta dizlik vb.) kesinlikle yok. |
| **QA-G3** | 4 Operatör Yan Yana (Kaplan Kırmızı, Tilki Mavi, Kurt Kırmızı, Şahin Mavi — `stylized`) | `ref-character-square-operators.png` Üst Sıra ile yan yana: 4 siluet (miğfer+gözlük / saç+kulaklık+saat / bandana+2 bağcık+açık kol / bere+rozet+sakal+ağır omuzluk) ve yüz ifadeleri cam gibi net. |
| **QA-G4** | Ters Takım Okunabilirliği (Kaplan Mavi, Tilki Kırmızı, Kurt Mavi, Şahin Kırmızı) | Her 4 operatör karşı takımda da 25–40 m mesafede takım renginden anında ayırt edilir. |
| **QA-G5** | `stylized` ↔ `classic` Canlı Geçiş | İki modda da oval/küre karakter yok; `classic`'e geçince kontur ve gölge anında kapanır, `stylized`'a dönünce anında geri gelir, animasyon bozulmaz. |
| **QA-G6** | Harita & Işık Ortamı Kontrolü (Çöl, Kar Üssü, Liman, Poligon) | Kumaş/yelek doğal mat taktik tonda (pembeleşme/plastik parlama yok); aydınlık kar ve sıcak kum önünde koyu kontur karakteri zeminden keskin biçimde ayırır. |
