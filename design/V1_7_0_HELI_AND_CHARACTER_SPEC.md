# Breakshooter v1.7.0 — Sinematik Helikopter İnişi & Oval / Çok Eklemli Karakter Şartnamesi

Bu belge, `v1.7.0` sürümündeki iki temel görsel-mekanik yükseltmenin uygulanabilir teknik şartnamesidir:
- **Bölüm A**: `abandoned_port`, `desert` ve `snow_base` haritaları için sıfır-kesişmeli, `12.5 sn` (+ `6.0 sn` uzaklaşma) sinematik helikopter iniş sekansı (`shared/` + `HeliIntroScene.ts` + `GameEngine.ts`).
- **Bölüm B**: `CharacterRig.ts` içinde **Stilize (`stylized`)** mod için oval/organik (kapsül, konik silindir, elipsoid) geometri, **Klasik (`classic`)** mod için korunan küp/blok siluet ve **her iki modda da** diz, dirsek ve bel esnekliği sağlayan çok eklemli animasyon sistemi.

---

# BÖLÜM A — Sinematik ve Hatasız Helikopter İniş Sekansı (`v1.7.0`)

## A.1. Kök Neden Analizi & Sıfır-Kesişme Geometrik Kanıtı

Mevcut v1.6.x uygulamasında iki fiziksel-görsel hata vardı:
1. **Taban/Kızak İçinden Geçme:** Helikopter kabin tabanı `x_local ∈ [-1.72, +1.72]`, iniş kızakları `x_local ∈ [-1.78, -1.52]` & `[+1.52, +1.78]` iken oyuncular `x_local = ±1.25 m`'den dikey aşağı indiriliyordu (`1.25 < 1.72`).
2. **Eğim (Pitch/Roll) Uygulanmaması:** `evaluateHeliIntroPose` yaklaşma fazında `player = { x: hx + ox, y: hy + attachOffsetY, z: hz + oz }` yazıyordu; helikopterin `pitch/roll` rotasyonu lokal ofsete uygulanmadığı için flare anında (`pitch = +0.18 rad`) uç slotlar tabandan/tavandan `~0.97 m` dışarı taşıyordu.

### v1.7.0 Sıfır-Kesişme Kanıtı (Lokal Gövde Koordinatları: Burun `-Z`, Kuyruk `+Z`, Sağ `+X`, Yukarı `+Y`)

| Bileşen | Lokal `X` (m) | Lokal `Y` (m) | Lokal `Z` (m) | Açıklık / Doğrulama |
| :--- | :---: | :---: | :---: | :--- |
| Kabin Tabanı & Tavanı | `[-1.72, +1.72]` | Taban `[-1.96, -1.66]` · Tavan `[+1.18, +1.58]` | `[-6.65, +6.65]` | Kabin içi baş yüksekliği `2.72 m` (`-1.66..+1.06`) |
| İniş Kızakları | `[-1.78, -1.52]` · `[+1.52, +1.78]` | `[-2.62, -2.40]` | `[-5.60, +4.90]` | En dış gövde/kızak kenarı: **`±1.78 m`** |
| Sürgülü Yan Kapılar | `±1.76 .. ±1.84` | `[-1.52, +1.08]` | Kapalı `[-4.85, +4.85]` → Açık `[+4.95, +9.85]` | Kuyruk bomu `x ∈ [-1.16, +1.16]` → **`+0.60 m`** dıştan kayar |
| **Harici Fast-Rope Bomları** | `±1.68 → ±2.44` *(ankraj `±2.35`)* | `[+1.08, +1.24]` *(makara `+1.12`)* | `{-3.9, -1.3, +1.3, +3.9}` | Oyuncu yarıçapı `0.35 m` → iç kenar `2.35 - 0.35 = 2.00 m > 1.78 m` (**`+0.22 m` kızak, `+0.28 m` gövde boşluğu = 0 kesişme!**) |
| **Oyuncu Kabin Pozu (Faz 1)** | `±1.05` | Ayak `-1.60` · Baş `+0.20` | `{-3.9, -1.3, +1.3, +3.9}` | Dış kenar `1.05 + 0.35 = 1.40 < 1.56` iç eşik (**0 kesişme**) |
| **Oyuncu İniş Ekseni (Faz 3)** | `±2.35` | `12.65 → 0.00` (dünya) | `{-3.9, -1.3, +1.3, +3.9}` | Liman duvarları `±3.25 m` → `3.25 - (2.35 + 0.35) = +0.55 m` temiz! `desert` & `snow_base` duvarları `≥ 6.1 m` temiz! |

---

## A.2. Zaman Çizelgesi ve Ortak TypeScript Sözleşmeleri (`shared/`)

### A.2.1. `PORT_HELI_INTRO_CONFIG` (`shared/src/constants.ts`)

Geriye dönük uyumluluk için `PORT_HELI_INTRO_CONFIG` adı korunur (ve `export const HELI_INTRO_CONFIG = PORT_HELI_INTRO_CONFIG;` alias'ı eklenir):

```ts
export const PORT_HELI_INTRO_CONFIG = {
  durationMs: 12_500,
  durationSec: 12.5,
  doorOpenStartSec: 2.9,
  jumpLightGreenSec: 3.5,
  approachEndSec: 3.8,       // Faz 1 sonu: yaklaşma + kapı açılımı tamam
  ropeDeployEndSec: 4.55,    // Halatlar harici bomlardan zemine tam açılır
  stepOutEndSec: 5.6,        // Faz 2 sonu: oyuncular ±1.05 -> ±2.35 dışarı adım atmış
  descentEndSec: 11.8,       // Faz 3 sonu: tüm 8 slot yerde
  ropeRetractEndSec: 12.4,   // Halatlar yukarı toplanmış
  exfilStartSec: 12.0,       // Faz 4 başlangıcı: banked climb uzaklaşma
  exfilEndSec: 18.5,         // 12.5 sn iniş + 6.0 sn uzaklaşma
  hoverAltitudeY: 14.5,
  playerCabinOffsetX: 1.05,
  playerRopeOffsetX: 2.35,
  playerAttachOffsetY: -1.60,
  playerStepOutOffsetY: -1.85,
  ropeBoomAnchorY: 1.12,
  slotLocalZ: [-3.9, -1.3, 1.3, 3.9] as const,
  redHelipadCenter: { x: 0.0, y: 0.0, z: -54.25 },
  blueHelipadCenter: { x: 0.0, y: 0.0, z: 54.25 },
} as const;
```

### A.2.2. Güncel Arayüzler (`shared/src/types.ts`)

```ts
export type HeliIntroPhase =
  | 'approach'
  | 'rope_deploy'
  | 'step_out'
  | 'descending'
  | 'touchdown'
  | 'done';

export interface HeliIntroHelicopterPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  visible: boolean;
  doorOpen01: number;                   // 0 = kapalı, 1 = tamamen geriye kaymış
  jumpLightState: 'amber' | 'green';    // < 3.5 sn amber, >= 3.5 sn green
  ropeProgress01: number;               // 0..1 halat açılımı
  ropeLengthMeters: number;
  rotorSpeed: number;
  downwashIntensity: number;            // 0..1 (iniş & hover'da 1.0)
}

export interface HeliIntroPlayerPose {
  x: number;
  y: number;
  z: number;
  phase: HeliIntroPhase;
  stepOutProgress01: number;            // 0 = kabin içi (±1.05), 1 = dışarı bomda (±2.35)
  descentProgress01: number;            // 0..1 iple iniş ilerlemesi
  ropeGripActive: boolean;              // true -> 3P halat tutuş & bükük diz pozu
  landingImpact01: number;              // 0..1 yere basış anında 0.45 sn esneme zarfı
}
```

### A.2.3. 3 Harita Pad, Yönelim ve Hava Koridoru Tablosu

| Harita (`mapId`) | Takım | `padCenter` `(x, y, z)` | `heliYaw` | Yaklaşma Başlangıcı (`Δx, Δy, Δz`) | Uzaklaşma Banked Climb (`Δx, Δy, Δz`, `yawDrift`) | İniş Sonrası `playerYaw` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `abandoned_port` | `red` | `(0.0, 0.0, -54.25)` | `-π/2` | `(-66, +9.5, -10)` | `(+92, +27.5, -18)`, `+0.28 rad` | `Math.PI` (Güney) |
| `abandoned_port` | `blue` | `(0.0, 0.0, +54.25)` | `+π/2` | `(+66, +9.5, +10)` | `(-92, +27.5, +18)`, `+0.28 rad` | `0.0` (Kuzey) |
| `desert` | `red` | `(-37.5, 0.0, -53.0)` | `-π/2` | `(-66, +9.5, -10)` | `(+92, +27.5, -20)`, `+0.30 rad` | `-2.356` (Güneydoğu) |
| `desert` | `blue` | `(+37.5, 0.0, +53.0)` | `+π/2` | `(+66, +9.5, +10)` | `(-92, +27.5, +20)`, `+0.30 rad` | `+0.785` (Kuzeybatı) |
| `snow_base` | `red` | `(-37.5, 0.0, -53.0)` | `-π/2` | `(-66, +9.5, -10)` | `(+92, +27.5, -20)`, `+0.30 rad` | `-2.356` (Güneydoğu) |
| `snow_base` | `blue` | `(+37.5, 0.0, +53.0)` | `+π/2` | `(+66, +9.5, +10)` | `(-92, +27.5, +20)`, `+0.30 rad` | `+0.785` (Kuzeybatı) |

> **Önemli**: `desert` ve `snow_base` üsleri NW/SE köşede olduğu için helikopter batı/doğu harita dışından gelir, üs üzerinde hovering yapar ve harita dışı kuzey/güney yönüne banked climb ile tırmanır — `radar` kulesi (`20.5 m`) ve hiçbir yapıyla kesişmez.

---

## A.3. Deterministik Kinematik Denklemler (`evaluateHeliIntroPose`)

### A.3.1. `YXZ` Rijit Lokal → Dünya Dönüşümü (Three.js `Euler('YXZ')` ile Birebir Özdeş)

`shared/` Three.js'e bağımlı olmadığı için saf trigonometrik dönüşüm fonksiyonu tanımlanır (`root.rotation.order = 'YXZ'` → `R = R_y(yaw) · R_x(pitch) · R_z(roll)`):

```ts
function transformHeliLocalToWorld(
  hx: number, hy: number, hz: number,
  yaw: number, pitch: number, roll: number,
  lx: number, ly: number, lz: number
): Vec3 {
  // 1. Z (roll)
  const cz = Math.cos(roll), sz = Math.sin(roll);
  const x1 = lx * cz - ly * sz;
  const y1 = lx * sz + ly * cz;
  const z1 = lz;
  // 2. X (pitch)
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const x2 = x1;
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;
  // 3. Y (yaw)
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  return {
    x: hx + (x2 * cy + z2 * sy),
    y: hy + y2,
    z: hz + (-x2 * sy + z2 * cy),
  };
}
```

Slot indeks eşlemesi (`slotIndex ∈ 0..7`):
- `side: 1 | -1 = slotIndex < 4 ? 1 : -1` (0..3 sağ kapı `+X_local`, 4..7 sol kapı `-X_local`)
- `rowIdx = slotIndex % 4` → `zLocal = slotLocalZ[rowIdx]` (`-3.9, -1.3, +1.3, +3.9`)
- **Dünya zemin hedefi (`slot`):** `transformHeliLocalToWorld(pad.x, 0, pad.z, baseYaw, 0, 0, side * 2.35, 0, zLocal)` → Tam olarak `V1_7_0_MAP_REWORK_SPEC.md §1.3` tablosundaki koordinatları verir!

### A.3.2. 4 Fazın Kesin Formülleri

1. **Faz 1 — `approach` (`t ∈ [0.0, 3.80)` sn):**
   - `u = clamp01(t / 3.80)`, `ease = 1 - (1 - u)^3`
   - Helikopter: `hx = pad.x + dir * (-66 * (1 - ease))`, `hy = 14.5 + 9.5 * (1 - u)^2`, `hz = pad.z + (team === 'red' ? -1 : 1) * (10 * (1 - u)^2)`
   - Flare & yatış: `pitch = -0.15 * (1 - u) + 0.17 * sin(clamp01((u - 0.52) / 0.48) * π)`, `roll = dir * -0.09 * sin(u * π)`
   - Sürgülü kapı: `doorOpen01 = smoothstep(clamp01((t - 2.90) / 0.90))`
   - Atlama ışığı: `jumpLightState = t >= 3.50 ? 'green' : 'amber'`
   - Downwash: `clamp01((u - 0.45) / 0.55)`
   - Oyuncu: `transformHeliLocalToWorld(hx, hy, hz, baseYaw, pitch, roll, side * 1.05, -1.60, zLocal)` · `stepOutProgress01 = 0` · `ropeGripActive = false`.

2. **Faz 2 — `rope_deploy` (`[3.80, 4.55)`) & `step_out` (`[4.55, 5.60)` sn):**
   - Helikopter hover dengesi: `hx = pad.x`, `hy = 14.5 + sin(t * 2.1) * 0.11`, `hz = pad.z`, `pitch = cos(t * 1.4) * 0.018`, `roll = sin(t * 1.6) * 0.022`, `doorOpen01 = 1`, `jumpLightState = 'green'`, `downwashIntensity = 1.0`.
   - Halat açılımı: `ropeProgress01 = smoothstep(clamp01((t - 3.80) / 0.75))`, `ropeLengthMeters = (hy + 1.12) * ropeProgress01`.
   - Oyuncu dışarı adım (`t_step` slot bazlı kademeli `0.0..0.18 sn` gecikmeyle `rowIdx * 0.06`):
     - `pStep = smoothstep(clamp01((t - (4.35 + rowIdx * 0.06)) / 1.05))`
     - `lx = side * (1.05 + (2.35 - 1.05) * pStep)`
     - `ly = -1.60 + Math.sin(pStep * Math.PI) * 0.10 - 0.25 * pStep` *(eşikten hafif adım yayı + halata tutunuşta `-1.85 m`)*
     - Dünya pozisyonu `transformHeliLocalToWorld(hx, hy, hz, baseYaw, pitch, roll, lx, ly, zLocal)`
     - `ropeGripActive = pStep >= 0.72`.

3. **Faz 3 — `descending` (`t ∈ [5.60, 11.80)` sn):**
   - Helikopter aynı hover pozunda (`ropeProgress01 = 1`, `downwashIntensity = 1.0`).
   - Slot bazlı kademeli ayrılma (`slotDelay = rowIdx * 0.15` sn → `0.00, 0.15, 0.30, 0.45 sn`; iniş süresi `slotDur = 5.45 sn` → son slot `5.60 + 0.45 + 5.45 = 11.50 sn < 11.80 sn` kesin yere basar!):
     - `u = clamp01((t - (5.60 + slotDelay)) / 5.45)`
     - **Doğal hızlanma + frenleme eğrisi:** `s = 0.22 * u^2 + 0.56 * u + 0.22 * (3*u^2 - 2*u^3)` *(başta yumuşak hızlanma, ortada `~2.4 m/sn` kontrollü kayış, sonda eldiven freniyle yumuşak temas; `s(0)=0, s(1)=1`)*.
     - Başlangıç noktası (`yStart = hy - 1.85 ≈ 12.65 m`), zemin `y = 0`: `py = Math.max(0, yStart * (1 - s))`.
     - Sönümlü halat salınımı (`env = Math.sin(u * Math.PI)`):
       - `swayX = Math.sin(t * 2.9 + slotIndex * 1.25) * 0.065 * env`
       - `swayZ = Math.cos(t * 2.5 + slotIndex * 0.95) * 0.055 * env`
       - `px = slot.x + swayX`, `pz = slot.z + swayZ`.
     - Yere basış esnemesi (`tLand = 5.60 + slotDelay + 5.45`):
       - `tSinceLand = t - tLand`
       - `tSinceLand >= 0 && tSinceLand < 0.45` ise `landingImpact01 = Math.sin((tSinceLand / 0.45) * Math.PI)` (aksi `0`).
     - `ropeGripActive = u < 0.98`, `descentProgress01 = s`.

4. **Faz 4 — `touchdown` (`[11.80, 12.50)`) & `exfil` (`[12.00, 18.50)` sn; kontrol açılışı `12.50 sn`):**
   - `phase = t < 12.50 ? 'touchdown' : 'done'`.
   - Oyuncu: sabit zemin slotunda `(slot.x, 0, slot.z)`, `descentProgress01 = 1`, `ropeGripActive = false`.
   - Halat toplama: `ropeProgress01 = 1 - clamp01((t - 11.80) / 0.60)`.
   - Helikopter **banked climb** uzaklaşması (`t >= 12.00`):
     - `v = clamp01((t - 12.00) / 6.50)`, `vEase = v * v`
     - `hx = pad.x + dir * (92.0 * vEase)`
     - `hy = 14.5 + 27.5 * Math.pow(v, 1.45)` *(hızla `42.0 m`'ye tırmanır)*
     - `hz = pad.z + (team === 'red' ? -1 : 1) * (20.0 * vEase)` *(harita dışına kaçar)*
     - `yaw = baseYaw + dir * 0.30 * smoothstep(v)` *(kavisli dönüş)*
     - `pitch = -0.26 * Math.sin(Math.min(1, v * 2.4) * Math.PI * 0.5)` *(burun indirip ivmelenme)*
     - `roll = dir * 0.28 * Math.sin(Math.min(1, v * 1.4) * Math.PI)` *(belirgin banked climb yatışı)*
     - `downwashIntensity = Math.max(0, 1 - v * 2.8)`, `rotorSpeed = 1.24`, `visible = t < 18.50`.

---

## A.4. `HeliIntroScene.ts`, 1P Kamera ve Efekt Sözleşmesi

1. **3D Helikopter Model Güncellemeleri (`HeliIntroScene.ts`):**
   - **Harici Çelik Fast-Rope Bomları:** Gövde tavanından (`±1.68 m, y = +1.12 m`) dışarı uzanan `±2.44 m` yatay çelik kol + çapraz destek payandası + `z ∈ {-3.9, -1.3, +1.3, +3.9}` 8 ankraj makarası (hull mesh'ine birleştirilir → 0 ekstra draw call).
   - **2 Adet Animasyonlu Yan Sürgülü Kapı (`leftDoor`, `rightDoor`):** Üst yarısı koyu camlı zırhlı panel; `updateUnit` içinde `door.position.z = heli.doorOpen01 * 4.95` ile geriye kayar.
   - **Kabin Atlama Işığı (`jumpLightMat`):** `heli.jumpLightState === 'green'` olunca `0x22c55e`, öncesinde `0xf59e0b` (3.5 sn'de net renk geçişi + kapı üstü 2 küçük LED bar).
   - **Halatlar:** Üst ankrajı `transformHeliLocalToWorld(..., side * 2.35, 1.12, zLocal)` noktasından yere doğru sarkar (`sway` oyuncunun iniş salınımıyla aynı fazda).
   - **Güçlendirilmiş Harita Bazlı Downwash (`16` parçacık = 8 iç hızlı + 8 dış geniş halka):**
     - `desert`: sıcak kum tozu `0xdfb67e`, `opacity <= 0.38`, yarıçap `1.8..9.6 m`.
     - `snow_base`: kar fırtınası bulutu `0xe4effa`, `opacity <= 0.42`, yarıçap `1.8..10.2 m`.
     - `abandoned_port`: gri liman tozu `0xc8beac`, `opacity <= 0.32`, yarıçap `1.8..8.8 m`.
2. **1P Kamera & Viewmodel (`GameEngine.ts`):**
   - Faz 1 (`0..3.8 sn`): Hafif rotor kabin titreşimi (`vibY = ±0.011 m`, `roll = ±0.004 rad`), helikopter yatışının `%25`'i kadar yumuşak ufuk hissi (`heli.roll * 0.25`, `reducedMotion` iken `0`).
   - Faz 2 (`3.8..5.6 sn`): Kapıdan dışarı adım atarken kamera `stepOutProgress01` ile yana kayar; silah gizli (`setIntroRaiseProgress(0)`).
   - Faz 3 (`5.6..11.8 sn`): Halat inişi boyunca hafif salınım; oyuncunun kendi slotu yere bastığı anda (`landingImpact01` yükselirken) **`cameraLandingDip = -0.095 m`** + kısa `0.014 rad` kamera roll + `audio.playLandingImpact(0.95, { surface })` tetiklenir!
   - Faz 4 (`11.8..12.5 sn`): `viewmodel.setIntroRaiseProgress((t - 11.8) / 0.70)` ile silah hızla hazır pozisyona çekilir, `12.0 sn`'de `audio.playEquipClick()` çalar, `12.5 sn`'de tam kontrol açılır.
3. **HUD Faz Mesajları (`HeliIntroOverlay.tsx` / `MatchPage.tsx`):**
   - `approach`: `"HELİKOPTER YAKLAŞIYOR"` (kapılar açılırken `"KAPILAR AÇILIYOR"`)
   - `rope_deploy` / `step_out`: `"HALATLAR AÇILDI · İNİŞE HAZIRLAN"`
   - `descending`: `"İPLE İNİŞ YAPILIYOR"`
   - `touchdown`: `"SİLAH HAZIRLA"`

---

# BÖLÜM B — Oval Stilize Karakterler & Her İki Modda Çok Eklemli Esnek Animasyon (`CharacterRig.ts`)

## B.1. Görsel Mod Ayrımı & Hitbox Garantisi

| Özellik | **`stylized` (Gelişmiş)** | **`classic` (Klasik)** |
| :--- | :--- | :--- |
| **Gövde & Uzuv Geometrisi** | **Oval / organik form**: `CapsuleGeometry`, konik `CylinderGeometry` (farklı üst/alt yarıçap), ölçeklenmiş elipsoid `SphereGeometry` | **Küp / blok siluet**: Mevcut keskin/hafif pahlı `BoxGeometry` / blok piksel estetiği korunur |
| **Dokular & Parlaklık** | v1.6.0 kalibreli aydınlık `64×64` stilize dokular + takım-tonlu emissive + `castShadow = effectiveShadows`, `receiveShadow = false` | v1.4.0 klasik `32×32` dijital kamuflaj + gölgesiz |
| **İskelet Hiyerarşisi & Esnek Animasyon** | **11 eklemli tam esnek iskelet** (kalça + **diz** + bel + omuz + **dirsek** + kafa) | **AYNI 11 eklemli tam esnek iskelet** (diz, dirsek ve bel aynı kinematikle çalışır!) |
| **Canlı Mod Geçişi (`setVisualStyle`)** | `operatorBodyGeometryCache` anahtarı `${visualStyle}:${operatorId}:${team}` → canlı geçişte pivot mesh'leri anında cache'ten takas edilir (pozisyon/animasyon bozulmaz) | Aynı şekilde tek tıkla anında Klasik blok geometriye döner |
| **Sunucu Hitbox & `PLAYER_HIT_ZONES`** | Ayakta **`1.79–1.80 m`**, eğilince **`1.24–1.25 m`**, `halfWidth ≤ 0.35 m`, `lowerMaxY = 0.80`, `upperMaxY = 1.42` (**%100 DEĞİŞMEZ**) | Aynı (**%100 DEĞİŞMEZ**) |

---

## B.2. 11 Eklemli İskelet Hiyerarşisi (`CharacterRig.ts`)

```text
root (x, y, z, yaw)
 ├── pelvisPivot             [baz pos: (0, 0.80, 0) — çömelme & iniş süspansiyonu burada iner!]
 │    ├── leftHipPivot       [pos: (-0.125, 0, 0)]  ──> uyluk mesh'i (Y: 0 .. -0.39)
 │    │    └── leftKneePivot [pos: (0, -0.39, 0)]   ──> dizlik + baldır + bot (Y: 0 .. -0.41)
 │    ├── rightHipPivot      [pos: (+0.125, 0, 0)]  ──> uyluk mesh'i (Y: 0 .. -0.39)
 │    │    └── rightKneePivot[pos: (0, -0.39, 0)]   ──> dizlik + baldır + bot (Y: 0 .. -0.41)
 │    └── upperRoot          [pos: (0, 0, 0)]       ──> bel/gövde/yelek (Y: 0 .. +0.62) [nefes, torsiyon, strafe yatışı]
 │         ├── headPivot          [pos: (0, +0.62, 0)]   ──> oval kafa / blok kafa + operatör aksesuarları (Y: 0 .. +0.37)
 │         ├── leftShoulderPivot  [pos: (-0.31, +0.55, 0)] ──> omuz deltoid + üst kol (Y: 0 .. -0.27)
 │         │    └── leftElbowPivot[pos: (0, -0.27, 0)]     ──> dirsek + önkol + eldiven (Y: 0 .. -0.28)
 │         ├── rightShoulderPivot [pos: (+0.31, +0.55, 0)] ──> omuz deltoid + üst kol (Y: 0 .. -0.27)
 │         │    └── rightElbowPivot[pos: (0, -0.27, 0)]    ──> dirsek + önkol + eldiven (Y: 0 .. -0.28)
 │         └── weaponSocket       [pos: (+0.20, +0.37, -0.34)] ──> 5 silah + bıçak + bomba
 ├── shieldMesh              [3.0 sn doğuş koruması]
 └── nameplate               [takım arkadaşı etiketi, Y = 2.10 - crouchDrop]
```

> **Kritik Geometrik Ölçü Doğrulaması:**
> - Ayakta: `pelvisY (0.80) - thigh (0.39) - shin+boot (0.41) = 0.00 m` (bot tabanı milimetrik zeminde!).
> - Ayakta tepe: `pelvisY (0.80) + upper (0.62) + head+aksesuar (0.375) = 1.795 m` (`≤ 1.80 m`!).
> - Eğilince: `pelvisY = 0.44 m` (`-0.36 m`), `upperRoot` öne `-0.22 rad` eğimli → baş tepesi `0.44 + 0.62*cos(0.22) + 0.21 ≈ 1.25 m` (hitbox `1.25 m` ile birebir, artık `scale.y` ile bacak ezmesi YOK!).

---

## B.3. Stilize (`stylized`) Oval/Organik Parça Reçetesi (Düşük Poligon, Yüksek Siluet Kalitesi)

Her parça `PivotMeshBatcher` ile eklem + materyal slotu bazında birleştirilir (toplam karakter başına `<= 16` draw call, `mergeVertices` + paylaşımlı cache):

| Eklem / Parça | Three.js Primitifi & Segmentleri | Ölçü / Ölçek (m) | Anatomik Rol |
| :--- | :--- | :--- | :--- |
| **Pelvis / Kalça** | `SphereGeometry(0.22, 10, 8)` | Ölçek `(1.06, 0.52, 0.72)` @ `(0, +0.02, 0)` | Gövde-uyluk geçişini yumuşatır, bacak bükülünce boşluk bırakmaz |
| **Gövde (V-Taper)** | `CylinderGeometry(0.235, 0.185, 0.56, 12)` | Ölçek `(1.0, 1.0, 0.64)` @ `(0, +0.32, 0)` | Geniş omuzlu, ince belli atletik operatör silueti (`torso` dokusu) |
| **Hücum Yeleği** | `CylinderGeometry(0.255, 0.215, 0.42, 12)` + 3 kapsül şarjör cebi + `TorusGeometry(0.21, 0.032, 6, 14)` bel kemeri | Ölçek `(1.0, 1.0, 0.72)` @ `(0, +0.34, 0)` | Göğüs/sırt takım şeritli oval taktik yelek (`fabric` + `accent`) |
| **Boyun & Yaka** | `CylinderGeometry(0.088, 0.105, 0.10, 10)` | `@ (0, +0.62, 0)` | Kafa-gövde yumuşak geçişi |
| **Oval Kafa** | `SphereGeometry(0.178, 14, 10)` + çene hafif ovali | Ölçek `(0.90, 1.04, 0.94)` @ `(0, +0.185, 0)` | Organik oval kafa; ön yarımküre UV'si (`-Z` yüz) `headFront` dokusunu, yan/arka `headSide` dokusunu alır |
| **Omuz Deltoidi** | `SphereGeometry(0.098, 10, 8)` | Ölçek `(1.02, 1.08, 0.96)` @ `(0, -0.02, 0)` | Yuvarlak atletik omuz + operatör omuz zırhı/bandı |
| **Konik Üst Kol** | `CylinderGeometry(0.078, 0.062, 0.26, 10)` | `@ (0, -0.145, 0)` | Omuzdan dirseğe daralan doğal kol (`limb` / Kurt için `skinHex`) |
| **Dirsek Mafsalı** | `SphereGeometry(0.063, 8, 6)` | `@ (0, 0, 0)` *(dirsek pivotunda)* | Kol `110°` büküldüğünde kırık/boşluk bırakmaz |
| **Konik Önkol & El** | `CylinderGeometry(0.062, 0.048, 0.21, 10)` + `CapsuleGeometry(0.052, 0.06, 4, 8)` | Önkol `(0, -0.11, 0)` · Eldiven `(0, -0.24, -0.006)` | İnce bilek + yuvarlak eldiven |
| **Konik Uyluk** | `SphereGeometry(0.104, 8, 6)` (kalça başı) + `CylinderGeometry(0.104, 0.082, 0.38, 10)` | `@ (0, -0.195, 0)` | Kaslı üst bacak (`pants` dokusu + yan kılıf/cep) |
| **Diz Mafsalı & Dizlik** | `SphereGeometry(0.080, 8, 6)` + ön kavisli kapsül ped | `@ (0, 0, 0)` *(diz pivotunda)* | Çömelme ve koşuda kesintisiz eklem kaplaması |
| **Konik Baldır & Bot** | `CylinderGeometry(0.080, 0.060, 0.29, 10)` + `CapsuleGeometry(0.072, 0.13, 4, 8)` (yatay burunlu bot) | Baldır `(0, -0.155, 0)` · Bot `(0, -0.345, -0.03)` | Taban tam `-0.41 m` (`Y_world = 0.00 m`) |

**4 Operatör Aksesuar Uyumlaması (Her İki Modda Kimlik Korunur):**
- **Kaplan:** Kavisli balistik miğfer (`SphereGeometry` üst kubbe + yan kulak zırhı + takım aksan bandı) + oval taktik gözlük (`goggleLens`) + boom mikrofon + ağır yelek.
- **Tilki:** Şekilli kavisli saç tutamları + `TorusGeometry` kafa bandı + aktif kulaklıklar (`accent` kapak) + sol önkolda taktik saat (`watchGlass`) + hafif yelek.
- **Kurt:** Oval kafayı saran takım rengi bandana + ense düğümü + hareketle savrulan 2 bağcık (`bandanaTailLeft/Right`) + açık kaslı eliptik kollar + takım pazu/bilek bandı.
- **Şahin:** Yana yatık oval bere (`SphereGeometry`) + metalik altın rozet (`badge`) + oval yüze oturan kavisli gür 3D sakal/bıyık + zırhlı omuzluk & ağır göğüs plakası.

---

## B.4. Çok Eklemli Esnek Animasyon Açı & Kinematik Tablosu (Stilize + Klasik Ortak)

> **Koordinat/İşaret Sözleşmesi (Three.js sağ el kuralı, karakter `-Z`'ye bakar):**
> - **Kalça (`hip.rotation.x`):** `+` değeri uyluğu **öne (`-Z`)** kaldırır, `-` değeri geriye (`+Z`) iter.
> - **Diz (`knee.rotation.x`):** **`-`** değeri baldırı **geriye (`+Z`)** anatomik olarak büker (diz asla öne `+` bükülmez, `clamp(rotX, -1.35, 0)`!).
> - **Omuz (`shoulder.rotation.x`):** `+` değeri kolu **öne (`-Z`)** kaldırır.
> - **Dirsek (`elbow.rotation.x`):** **`+`** değeri önkolu **öne/yukarı (`-Z/+Y`)** büker (`clamp(rotX, 0.05, 1.85)`!).
> - **Bel (`upperRoot.rotation`):** `x < 0` öne eğilme, `y` omuz torsiyonu, `z` yana yatış (strafe lean).

### B.4.1. Genişletilmiş `CharacterRig.update()` Pose Sözleşmesi

```ts
export interface CharacterRigPoseInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speedHoriz: number;
  /** Opsiyonel dünya hız vektörü (verilirse lokal forwardSpeed & strafeSpeed hesaplanır) */
  vx?: number;
  vz?: number;
  isCrouching: boolean;
  isGrounded: boolean;
  isAlive: boolean;
  awaitingDeploy?: boolean;
  spawnProtected: boolean;
  /** Helikopter inişi aktifken 3P halat tutuş & iniş esneme durumu */
  heliIntro?: {
    active: boolean;
    phase: HeliIntroPhase;
    ropeGripActive: boolean;
    landingImpact01: number;
  };
}
```

### B.4.2. Kesin Eklem Açı & Davranış Tablosu (Radyan / Metre)

| Durum | `pelvisPivot.y` | `upperRoot` (`rotX / rotY / rotZ`) | Kalça (`L / R rotX`) | Diz (`L / R rotX`) | Omuz (`L / R rotX`) | Dirsek (`L / R rotX`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Boşta (`idle`)** | `0.80` + `sin(2.1t)*0.006` | `sin(2.1t)*0.015` / `0` / `0` | `+0.04` / `-0.03` | `-0.08` / `-0.06` | `+0.62` / `+0.68` | `+0.72` / `+0.66` *(iki elle silah tutuşu)* |
| **2. Koşu / Yürüyüş** (`s = speed/5.5`, `φ = walkPhase`) | `0.80 + abs(sin φ)*0.032*s` | `-0.09*s` / `-sin(φ)*0.10*s` *(ters torsiyon!)* / `-strafe*0.075` | `+sin(φ)*0.62*s` / `-sin(φ)*0.62*s` | `-(0.10 + max(0,-sin(φ-0.45))*0.82*s)` / karşı faz | `+0.60 + p*0.4` / `+0.66 + p*0.4` *(hafif koşu salınımı)* | `+0.74` / `+0.68` |
| **3. Yana Yürüyüş (`strafe`)** | *(yürüyüşle harmanlı)* | `rotZ = clamp(-strafeSpeed/5.5, -1, 1) * 0.085` | `rotZ` hafif bacak açılımı `±0.08` | Doğal yürüyüş kırılımı | Silah hedefe kilitli | Silah hedefe kilitli |
| **4. Eğilme (`crouch`, `120 ms` blend)** | `0.80 → 0.44` (`-0.36 m`) | `-0.22` / `0` / `0` | `+0.92` / `+0.56` | **`-1.15` / `-1.08`** *(gerçek çömelme!)* | `+0.74 + p*0.45` / `+0.78 + p*0.45` | `+0.82` / `+0.78` |
| **5. Zıplama (`!isGrounded`)** | `0.80 + 0.04` | `-0.08` / `0` / `0` | `+0.54` / `+0.22` | **`-0.88` / `-0.56`** *(diz çekme)* | `+0.55` / `+0.62` | `+0.68` / `+0.64` |
| **6. İniş Süspansiyonu (`180 ms` darbe)** | `-0.14 * env` | `-0.11 * env` / `0` / `0` | `+0.24 * env` | **`-0.44 * env`** *(ekstra yaylanma)* | `-0.06 * env` | `+0.10 * env` |
| **7. Silah Geri Tepmesi (`90–140 ms`)** | `0` | `+0.045 * kick` / `0` / `0` | `0` | `0` | `+0.12 * kick` | **`+0.20 * kick`** (`L: +0.14`) |
| **8. Bıçak Savurma (`280 ms`)** | `0` | `-0.05` / **`+0.24 → -0.30`** / `0` | `0` | `0` | `R: +1.85 → +0.45` · `L: +0.42` | `R: +0.95 → +0.18 → +0.55` *(doğal savurma açılımı)* |
| **9. Helikopter İnişi (`ropeGripActive`)** | `0.74 - 0.16*land` | `-0.12` / `0` / `0` | `+0.46` / `+0.38` | **`-0.78` / `-0.72`** *(bükük fast-rope duruşu)* | **`+1.65` / `+1.65`** *(eller yukarıda halatta)* | **`+1.15` / `+1.15`** *(halatı kavrama, `weaponSocket` gizli)* |

> **Silah Sınıfı Tutuş Düzeltmeleri:**
> - `rifle` / `smg` / `shotgun` / `sniper`: Sol omuz içe dönük (`rotY = +0.28`, `rotZ = -0.22`), sol dirsek `+0.82` ile namlu kundağını kavrar; sağ omuz `rotZ = +0.06`, sağ dirsek `+0.68` ile kabzayı kavrar.
> - `pistol`: Her iki omuz daha öne (`+0.88`), dirsekler hafif bükük (`+0.42`), iki el önde birleşik tabanca tutuşu.
> - `knife`: Sağ omuz/dirsek öne hazır (`+0.72 / +0.58`), sol kol yanda denge (`+0.28 / +0.35`).
> - `grenade`: Sağ kol geriye/yukarıya atış hazırlığı (`+1.05 / +0.85`).
> - **Geçiş Yumuşatması:** Tüm eklem açıları kareler arası `1 - Math.exp(-16 * dt)` ile yumuşatılır (ani poz atlaması olmaz); `deathFallActive` başlarken diz ve dirsekler gevşek (`-0.28 rad` / `+0.25 rad`) salınır.
