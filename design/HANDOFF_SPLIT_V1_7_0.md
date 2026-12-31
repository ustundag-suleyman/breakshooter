# Breakshooter v1.7.0 — Geliştirici Görev Dağılımı, Ortak Sözleşmeler ve QA Kabul Şartnamesi

Bu belge, Breakshooter **`v1.7.0`** sürümünde **Backend (`shared/` + `backend/`)** ve **Frontend (`frontend/`)** ajanlarının çakışmasız paralel çalışması için kesin dosya sahipliğini, ortak TypeScript sözleşmelerini, UI metin güncellemelerini ve **QA/Reviewer** doğrulama kriterlerini tanımlar.

> **Referans Tasarım Belgeleri**:
> - Harita Yeniden Tasarımı (`105×130 m` `desert` & `snow_base`, çapraz köşe üsler, L/S koridorlar, `SmoothRampSpec`): `design/V1_7_0_MAP_REWORK_SPEC.md`
> - Sinematik Helikopter İnişi (`12.5 + 6.0 sn`) & Oval Stilize / Çok Eklemli Karakterler: `design/V1_7_0_HELI_AND_CHARACTER_SPEC.md`
> **Hedef Sürüm**: `APP_VERSION = 'v1.7.0' as const`, tüm 4 `package.json` (`kök`, `shared`, `backend`, `frontend`) → `'1.7.0'`.

---

## 1. Ortak TypeScript & Veri Sözleşmeleri (`shared/src/` — Backend Sahipliğinde, Frontend Tüketir)

Backend aşağıdaki tip ve sabitleri **`shared/src/`** içinde eksiksiz dışa aktarır; Frontend yalnızca `@breakshooter/shared` üzerinden tüketir (paralel çalışmada imzalar birebir sabittir):

1. **`shared/src/types.ts`:**
   - `SmoothRampSpec`:
     ```ts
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
       axis: 'x+' | 'x-' | 'z+' | 'z-';
       colliderPrefix: string;
       curbHeight?: number;
       curbMaterial?: MapMaterialId;
     }
     ```
   - `MapSpawnZoneBox`: `{ minX: number; maxX: number; minZ: number; maxZ: number }`
   - `MapDefinition` içine 2 opsiyonel alan eklenir:
     - `spawnZones?: Readonly<{ red: MapSpawnZoneBox; blue: MapSpawnZoneBox }>;`
     - `smoothRamps?: readonly SmoothRampSpec[];`
   - `HeliIntroPhase`: `'approach' | 'rope_deploy' | 'step_out' | 'descending' | 'touchdown' | 'done'`
   - `HeliIntroHelicopterPose`: mevcut alanlara ek olarak `doorOpen01: number;` ve `jumpLightState: 'amber' | 'green';`
   - `HeliIntroPlayerPose`: mevcut alanlara ek olarak `stepOutProgress01: number;`, `ropeGripActive: boolean;` ve `landingImpact01: number;`
2. **`shared/src/constants.ts`:**
   - `APP_VERSION = 'v1.7.0' as const`
   - `PORT_HELI_INTRO_CONFIG` (ve `export const HELI_INTRO_CONFIG = PORT_HELI_INTRO_CONFIG;` alias'ı) `V1_7_0_HELI_AND_CHARACTER_SPEC.md §A.2.1` değerleriyle güncellenir (`durationMs: 12_500`, `durationSec: 12.5`, `exfilEndSec: 18.5`, `hoverAltitudeY: 14.5`, `playerCabinOffsetX: 1.05`, `playerRopeOffsetX: 2.35`).
   - `MAP_HELI_INTRO_PADS`:
     - `abandoned_port`: `red: (0, 0, -54.25)`, `blue: (0, 0, +54.25)`
     - `desert`: `red: (-37.5, 0, -53.0)`, `blue: (+37.5, 0, +53.0)`
     - `snow_base`: `red: (-37.5, 0, -53.0)`, `blue: (+37.5, 0, +53.0)`
3. **`shared/src/maps/portMap.ts` (veya ortak `heliIntro` export'u):**
   - `PORT_HELI_DROP_SLOTS`, `DESERT_HELI_DROP_SLOTS`, `SNOW_BASE_HELI_DROP_SLOTS` harici bom (`±2.35 m`, `z_local ∈ {-3.9, -1.3, +1.3, +3.9}`) slotlarına güncellenir.
   - `evaluateHeliIntroPose(team, slotIndex, elapsedSec, mapId)` fonksiyonu `YXZ` rijit gövde dönüşümü + 4 fazlı yeni kinematik (`V1_7_0_HELI_AND_CHARACTER_SPEC.md §A.3`) ile güncellenir.
   - `getHeliIntroLocalSlotOffset(slotIndex)` yardımcı fonksiyonu (`{ side: 1 | -1; zLocal: number; rowIdx: number }`) `HeliIntroScene` tarafından halat ankrajı için ortak kullanılmak üzere dışa aktarılır.

---

## 2. Dosya Sahipliği ve Paralel Görev Ayrımı

### 2.1. Backend Sorumluluğu (`shared/` + `backend/` + kök `package.json`)

| Dosya | Kesin Görevler |
| :--- | :--- |
| **`package.json` (kök), `shared/package.json`, `backend/package.json`** | Sürümü `'1.7.0'` yap. |
| **`shared/src/types.ts`** | `SmoothRampSpec`, `MapSpawnZoneBox`, `MapDefinition.spawnZones/smoothRamps`, güncellenmiş `HeliIntroPhase`, `HeliIntroHelicopterPose` (`doorOpen01`, `jumpLightState`) ve `HeliIntroPlayerPose` (`stepOutProgress01`, `ropeGripActive`, `landingImpact01`) ekle. |
| **`shared/src/constants.ts`** | `APP_VERSION = 'v1.7.0'`, yeni `PORT_HELI_INTRO_CONFIG` (`12.5 sn` + `6.0 sn` exfil) & `HELI_INTRO_CONFIG` alias'ı, güncellenmiş `MAP_HELI_INTRO_PADS` (`desert` & `snow_base` çapraz köşe `(-37.5, -53.0)` / `(+37.5, +53.0)`). |
| **`shared/src/maps/desertMap.ts`** | `105×130 m` (`X: -52.5..52.5`, `Z: -65..65`, `Y: 0..16`) `DESERT_MAP_BOUNDS`, `DESERT_MAP_COLLIDERS` (`V1_7_0_MAP_REWORK_SPEC.md §2.3`), `DESERT_SMOOTH_RAMPS` (6 rampa), `DESERT_SPAWN_POINTS` (16 çapraz köşe spawn), `DESERT_PATROL_WAYPOINTS` (48 2.5D nokta), güncellenmiş `DESERT_FUTURE_OBJECTIVES`. |
| **`shared/src/maps/snowBaseMap.ts`** | `105×130 m` (`X: -52.5..52.5`, `Z: -65..65`, `Y: 0..22`) `SNOW_BASE_MAP_BOUNDS`, `SNOW_BASE_MAP_COLLIDERS` (`V1_7_0_MAP_REWORK_SPEC.md §3.3`, köprü altı `Y: 0..2.40 m` geçilebilir hendek + 8 odalı doğu sığınak + 9 konteyner labirenti), `SNOW_BASE_SMOOTH_RAMPS` (4 rampa), `SNOW_BASE_SPAWN_POINTS` (16 çapraz köşe spawn), `SNOW_BASE_PATROL_WAYPOINTS` (38 2.5D nokta). |
| **`shared/src/maps/portMap.ts`** | `PORT_HELI_DROP_SLOTS`, `DESERT_HELI_DROP_SLOTS`, `SNOW_BASE_HELI_DROP_SLOTS` harici bom (`±2.35 m`) koordinatları; `transformHeliLocalToWorld` (`YXZ`) + 4 fazlı deterministik `evaluateHeliIntroPose` (`§A.3`). |
| **`shared/src/map.ts` & `shared/src/index.ts`** | `MAP_REGISTRY.desert` & `MAP_REGISTRY.snow_base` güncelle (`radarRangeMeters: 36`, `cameraFarMeters: 320`, `botVisionMultiplier: 1.45`, `spawnZones`, `smoothRamps`, `spawnLines: { redMaxZ: -41.0, blueMinZ: 41.0 }`). Yeni sabit ve yardımcıları `index.ts` üzerinden dışa aktar. |
| **`backend/src/bot/NavGrid.ts` & `backend/src/match/MatchEngine.ts`** | • `NavGrid`: `desert` ve `snow_base` (`105×130 m`) için `1.0 m` 2.5D ızgaranın rampa basamaklarını (`ΔY ≤ 0.25 m`), köprü altı hendek koridorunu (`headroom 2.40 m > 1.78 m`) ve tüm 48/38 devriye noktasını %100 bağladığını doğrula (`NavLane` içine gerekirse `'conn'` ekle).<br>• `MatchEngine`: `introTotalMs = PORT_HELI_INTRO_CONFIG.durationMs` (`12_500 ms`), intro bitiminde oyuncuları kendi harici slotlarında tam yere oturmuş başlat. |
| **`shared/src/__tests__/*` & `backend/src/__tests__/*`** | AABB çakışma (`0`), spawn-to-spawn & arena-to-spawn LOS (`0`), helipad `Y: 0.05..28.0 m` boşluk, `evaluateHeliIntroPose` 4 faz + `YXZ` gövde kilidi + kızak/taban 0 kesişme, `NavGrid` 2.5D bağlantı ve rampa tırmanma testlerini güncelle/ekle. |

### 2.2. Frontend Sorumluluğu (`frontend/`)

| Dosya | Kesin Görevler |
| :--- | :--- |
| **`frontend/package.json`** | Sürümü `'1.7.0'` yap. |
| **`frontend/src/game/MapBuilder.ts`** | • `mapDef.smoothRamps` desteğini ekle: eşleşen `ramp` AABB görsellerini atla (`skipVisualIds`), yerine gerçek eğim normaline + UV akışına + Vertex AO'ya + opsiyonel yan bordüre sahip tek parça **pürüzsüz eğimli prizma** çiz.<br>• `appendDesertDecorMeshes` ve `buildSnowBaseDecor` fonksiyonlarını `105×130 m` koordinatlarına (`X: ±52.5, Z: ±65.0`, NW/SE helipad işaretleri, yeni Radar `(-38,-24)`, yeni Helipad `(-39,+38)`, yeni Köprü `Y = 2.75 m` kafesi + hendek duvarları, yeni 8 odalı Sığınak lambaları, gökyüzü kubbesi `r = 118/132`) uyarla.<br>• `DESERT_HERO_SHOT_PRESET` & `SNOW_BASE_HERO_SHOT_PRESET` kameralarını güncelle. |
| **`frontend/src/game/HeliIntroScene.ts`** | • Gövdeye harici fast-rope çelik bomları (`±2.35 m`, `y = +1.12 m`) ekle.<br>• `leftDoor` & `rightDoor` animasyonlu sürgülü yan kapılar (`doorOpen01 * 4.95 m`) + `jumpLightMesh` (`amber` → `green`) ekle.<br>• Halat üst ankrajını `transformHeliLocalToWorld` (`±2.35, +1.12, zLocal`) ile helikoptere bağla.<br>• Harita-duyarlı downwash parçacık sayısını `16`'ya çıkar (iç + dış halka) ve `exfilEndSec: 18.5` uzaklaşma döngüsünü uygula. |
| **`frontend/src/game/CharacterRig.ts`** | • **11 eklemli iskelet hiyerarşisini** (`pelvisPivot`, `leftHipPivot`/`leftKneePivot`, `rightHipPivot`/`rightKneePivot`, `upperRoot`, `headPivot`, `leftShoulderPivot`/`leftElbowPivot`, `rightShoulderPivot`/`rightElbowPivot`, `weaponSocket`) kur (`V1_7_0_HELI_AND_CHARACTER_SPEC.md §B.2`).<br>• **`stylized`** modda oval/organik (`CapsuleGeometry`, konik `CylinderGeometry`, elipsoid `SphereGeometry`) gövde & 4 operatör aksesuarı üret; **`classic`** modda küp/blok silueti koru; `operatorBodyGeometryCache` anahtarını `${visualStyle}:${operatorId}:${team}` yap ve `setVisualStyle()` içinde canlı geometri takası uygula.<br>• Her iki modda da `§B.4.2`'deki diz, dirsek, bel (nefes/torsiyon/strafe yatışı), gerçek çömelme (bacak ezmeden!), zıplama, 180 ms iniş süspansiyonu, geri tepme, bıçak savurma ve `heliIntro` fast-rope/touchdown animasyonlarını uygula. |
| **`frontend/src/game/GameEngine.ts`** | • `applyVisualConfig`: `desert_sun` ve `snow_overcast` gölge kamerası (`±68 / ±78`) ve sis mesafelerini `105×130 m`'ye genişlet.<br>• Helikopter intro 1P kamera (`0..12.5 sn`), faz geçiş sesleri (kapı açılımı, halat açılımı, slot bazlı iniş `cameraLandingDip = -0.095 m`, silah çekişi `11.8..12.5 sn`) ve uzak 3P rig'lere `vx, vz` + `heliIntro` durumunu aktar.<br>• Uzak oyuncular ateş ettiğinde `rig.triggerMuzzleFlash()` ile dirsek/omuz geri tepmesini tetikle.<br>• `camera` spectate varsayılan açılarını `105×130 m` için güncelle. |
| **`frontend/src/game/MinimapRenderer.ts`** | • `mapDef.spawnZones` varsa NW Kırmızı / SE Mavi köşe üs dikdörtgenlerini çiz (yoksa mevcut `spawnLines` korunsun).<br>• `36 m` radar menzili (`18 m` orta halka, `8 m` ızgara) ile `desert` ve `snow_base`'i temiz çiz. |
| **`frontend/src/data/maps.ts` & UI Bileşenleri** | • `desert` (`TARİHİ KASABA`) ve `snow_base` (`KARLI ASKERİ ÜS`) kart metinlerindeki ölçüleri **`105×130 m`** olarak güncelle (kısa rozetler `KASABA` / `KARLI ÜS` ve buton düzeni `Lobi Oluştur` + `Bot Maçı Başlat` aynen korunur).<br>• Helikopter intro HUD faz etiketini (`HeliIntroOverlay` / `MatchPage`) yeni `step_out` fazını destekleyecek şekilde güncelle. |
| **`frontend/public/desert-hero-bg.webp` & `snow-base-hero-bg.webp`** | Yeni `105×130 m` sahnelerden (`stylized`, pürüzsüz rampalar + yeni oval stilize operatörler) güncel kapak görsellerini üret (isteğe bağlı olarak mevcut otomasyon betiğiyle). |
| **`frontend/src/__tests__/*`** | `CharacterRig` (stilize oval vs klasik blok canlı geçiş + diz/dirsek/bel açıları + hitbox yüksekliği), `HeliIntroScene` (`doorOpen01`, `±2.35 m` bom/halat), `MapBuilder` (`smoothRamps` pürüzsüz yüzey) ve `MinimapRenderer` (`spawnZones`) testlerini ekle/güncelle. |

---

## 3. QA / Reviewer Kabul Kriterleri (`v1.7.0`)

1. **`105×130 m` Harita Geometrisi, Rampa & Navigasyon (`desert` & `snow_base`):**
   - Her iki haritanın sınırları tam `X ∈ [-52.5, +52.5]`, `Z ∈ [-65.0, +65.0]`; `radarRangeMeters === 36`, `cameraFarMeters === 320`.
   - `DESERT_MAP_COLLIDERS` ve `SNOW_BASE_MAP_COLLIDERS` içinde **`0` hacim çakışması (`aabbIntersects`)**.
   - **Spawn güvenliği:** Her iki haritada da 16 spawn noktasında **`0` çarpışma**, **`0` spawn-to-spawn LOS**, **`0` arena-to-spawn LOS**; ilk temas yürüyüş süresi tüm ana hatlarda **`~8–12 sn`**.
   - **Rampalar:** Tüm rampa basamakları `ΔY ≤ 0.25 m` (`< 0.36 m` `maxStepHeight`); oyuncu zıplamadan pürüzsüz yürüyerek çıkıp iner, 3D sahnede tek parça pürüzsüz eğimli yüzey görünür (tırtıklı merdiven basamağı yok).
   - **Köprü Altı Hendek (`snow_base`):** Oyuncu ve botlar `bridge_deck` altından (`Y: 0.0..2.40 m`) takılmadan batı↔doğu geçer.
   - **Botlar (`NavGrid`):** Tüm `48` (`desert`) ve `38` (`snow_base`) devriye noktasına A* yolu bulunur; botlar rampalardan 2. katlara (A Terası, Short, Köprü, Gözetleme Kulesi/Karakol) ve çok odalı iç mekanlara (Bedesten, 8 Odalı Sığınak, Tünel Konteyner) akıcı girip çıkar.
2. **Sinematik Helikopter İniş Sekansı (`abandoned_port`, `desert`, `snow_base`):**
   - Toplam iniş süresi `12.5 sn` (`durationMs: 12_500`), uzaklaşma `18.5 sn`'ye kadar sürer; `12.5 sn`'de kontrol açılır.
   - **Sıfır kesişme:** Faz 1 (`0–3.8 sn`) boyunca tüm 8 oyuncu helikopterin `YXZ` `pitch/roll/yaw` dönüşüne kilitlidir (kabin tabanı/tavanından taşma = `0`); `2.9–3.8 sn` yan sürgülü kapılar geriye kayar, `3.5 sn`'de atlama ışığı yeşile döner; Faz 2 (`3.8–5.6 sn`) oyuncular yan kapıdan `±1.05 → ±2.35 m` dışarı adım atar (gövde `±1.72` ve kızak `±1.78` ile kesişme = `0`); Faz 3 (`5.6–11.8 sn`) harici bom halatından salınarak iner, 3P diz bükük/halat tutuşu + iniş esnemesi + 1P `cameraLandingDip` + güçlendirilmiş harita bazlı toz/kar downwash çalışır; Faz 4 (`12.0–18.5 sn`) halat toplanır ve helikopter banked climb ile harita dışına yükselerek çıkar.
   - `desert` ve `snow_base` NW/SE helipad alanlarında `Y ∈ [0.05, 28.0 m]` engel = `0`; Liman'da `±2.35 m` slotlar duvarlardan `>= 0.55 m` açıktır.
3. **Oval Stilize Karakterler & Çok Eklemli Esnek Animasyon (`CharacterRig.ts`):**
   - **`stylized`** modda 4 operatör (`Kaplan`, `Tilki`, `Kurt`, `Şahin`) oval/organik kapsül+konik silindir+elipsoid forma sahiptir ve imza aksesuarları + v1.6.0 parlaklık kalibrasyonu korunur.
   - **`classic`** modda küp/blok siluet korunur; `Esc` → Ayarlar → `Görsel Stil` geçişi maç/Poligon içinde canlı geometri takasıyla anında çalışır.
   - **Her iki modda da** diz (`leftKneePivot`/`rightKneePivot`), dirsek (`leftElbowPivot`/`rightElbowPivot`) ve bel (`upperRoot`) eklemleri koşuda, strafe'te, gerçek çömelmede (bacak `scale.y` ezmesi olmadan `1.25 m` boy!), zıplamada, iniş süspansiyonunda, silah geri tepmesinde, bıçak savurmada ve helikopter inişinde doğal çalışır; sunucu hitbox (`1.80 m / 1.25 m`, `halfWidth: 0.35 m`) `%100` korunur.
4. **Sürüm, Performans & Regresyon:**
   - `APP_VERSION === 'v1.7.0'` ve 4 `package.json` `'1.7.0'`.
   - `avm_food_court`, `abandoned_port` (yeni helikopter sekansı hariç geometri), Poligon, silah/ekipman dengesi ve 60+ FPS hedefinde sıfır regresyon.
   - Tüm `shared`, `backend` ve `frontend` birim testleri + `npm run build` hatasız geçer.
