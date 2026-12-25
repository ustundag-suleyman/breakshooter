# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.9.1` · Küçük Cilalama Sürümü)

Bu belge, `v0.9.1` kullanıcı onaylı küçük cilalama kapsamının (**Sağ Üst Kill Feed Silah Simgesi Büyütme `48×18` / `36×14 px`** ve **Normal Yürüme Ayak Sesi `+%25` Artışı**) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını ve QA kabul ölçütlerini tanımlar. Tüm mevcut `v0.9.0` özellikleri (Faz 2 koyu modern karbon oyun içi katmanlar, tek kaynaklı `Esc` kapanışı, seçili silah kartı hover koruması, 3 karakterli statik 3D AVM hero görseli `avm-hero-bg.webp`, sol üst dönen kare taktik mini harita `MinimapRadar` ve çekirdek HUD/oynanış temelleri) değişmeden korunur. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.9.1`)

| Paket | Sorumlu | `v0.9.1` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (tanım & test) · **Frontend** (tüketir) | 1) `APP_VERSION = 'v0.9.1'` ve paket sürümü `0.9.1`.<br>2) `RADAR_CONFIG` (`20`, `2500`, `1200`), `AVM_MAP_COLLIDERS` (58 AABB), `POLIGON_TARGETS` (12 hedef) ve tüm silah/hasar/fizik sabitleri (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Tisaş M1911`, `El Bombası`, `Can İğnesi`) **değişmeden korunur**. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | 1) Kök ve paket sürümleri `0.9.1` uyumu; `APP_VERSION === 'v0.9.1'` birim testi güncellemesi.<br>2) 60 Hz simülasyon, oda/lobi/şifre/sohbet, `match:shot`, `match:grenade:explode`, canlı çevrimiçi sayaç ve güvenlik kuralları **değişmeden korunur** (yeni sunucu olayı veya şema değişikliği yoktur). |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) **Kill Feed Silah Simgesi Büyütme (`.kill-feed-weapon-icon`)**: `MatchHud.tsx` içinde `<WeaponPixelSprite weaponId={item.weaponId} width={48} height={18} />`; `global.css` içinde masaüstü/tablet `flex: 0 0 48px; width: 48px; height: 18px;` (tam `8:3` oran) ve `@media (max-width: 600px)` içinde `flex-basis: 36px; width: 36px; height: 14px;`. `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"`, tüm 6 kaynak, `KAFA` rozeti, `.kill-feed-row` dikey ortalanması ve `390×844` telefonda `max-width: calc(100vw - 118px)` mini harita çakışmasızlığı korunur.<br>2) **Normal Yürüme Ayak Sesi `+%25` Artışı (`AudioEngine.ts`)**: `playFootstep('walk')` içinde `triangle` (`150→72 Hz` `±%6`, `42 ms`) `gainPeak: 0.075 → 0.09375` (`×1.25`) ve `bandpass` gürültü (`480→420 Hz` `±%6`, `44 ms`, `Q = 1.4`) `gainPeak: 0.095 → 0.11875` (`×1.25`). `'slowWalk'` (`Shift`) ve `'crouch'` (`C/Ctrl`) tamamen sessiz (`0` ses düğümü) kalır; `playLandingImpact` ve silah/isabet/iğne/bomba sesleri değişmez.<br>3) İlgili frontend birim testlerini (`frontend.test.ts`: Kill Feed `48×18` ve `playFootstep` `0.09375` / `0.11875` beklentileri) ve `frontend/package.json` (`0.9.1`) sürümünü güncelle; tüm `v0.9.0` özelliklerini regresyonsuz koru. |

---

## 2. `v0.9.1` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Kill Feed Silah Simgesi Büyütme (`.kill-feed-weapon-icon`)** | Değişiklik yok (tüm 6 `CombatSourceId` sabitleri korunur). | `MatchHud.tsx` (`WeaponPixelSprite width={48} height={18}`), `global.css` (masaüstü/tablet `48×18 px`, `<= 600px` `36×14 px`) ve ilgili SVG/HUD birim testleri. |
| **2** | **Normal Yürüme Ayak Sesi `+%25` (`AudioEngine.playFootstep`)** | Değişiklik yok. | `AudioEngine.ts` içinde `playFootstep('walk')` kazançları: `triangle` `0.09375` (`0.075 × 1.25`), `bandpass` `0.11875` (`0.095 × 1.25`). `slowWalk`/`crouch` `0` ses düğümü ve `playLandingImpact` + diğer sesler değişmez; birim test güncellenir. |
| **3** | **Sürüm Uyumu (`v0.9.1`) & `v0.9.0` Koruma** | `APP_VERSION = 'v0.9.1'`, kök/shared/backend `package.json` `0.9.1` ve sürüm/sabit testleri. | `frontend/package.json` `0.9.1`; Faz 2 karbon arayüz, 3 karakterli `avm-hero-bg.webp`, sol üst `MinimapRadar` ve çekirdek HUD sıfır regresyon. |

---

## 3. Teknik Uygulama Sözleşmeleri (`v0.9.1`)

### 3.1 `shared/` Sürüm Sözleşmesi (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.9.1' as const;
```

*(Mevcut `RADAR_CONFIG`, `AVM_MAP_COLLIDERS`, `POLIGON_TARGETS` ve tüm silah/hasar/fizik sabitleri değiştirilmez.)*

### 3.2 Kill Feed Silah Simgesi Sözleşmesi (`MatchHud.tsx` & `global.css`)

- **`frontend/src/components/MatchHud.tsx`**:
  - `.kill-feed-weapon-icon` içinde `<WeaponPixelSprite weaponId={item.weaponId} width={48} height={18} />`.
  - Tüm 6 kaynak (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Tisaş M1911`, `Taktik Bıçak`, `El Bombası`), `title`, `aria-label` ve `item.isHeadshot` için `KAFA` rozeti değişmez.
- **`frontend/src/styles/global.css`**:
  ```css
  .kill-feed-weapon-icon {
    display: inline-flex;
    flex: 0 0 48px;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 18px;
    overflow: hidden;
  }

  .kill-feed-weapon-icon svg {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    shape-rendering: crispEdges;
  }

  @media (max-width: 600px) {
    .kill-feed-weapon-icon {
      flex-basis: 36px;
      width: 36px;
      height: 14px;
    }
  }
  ```
- Telefon çakışmasızlık kuralı (`.kill-feed { max-width: calc(100vw - 118px); }`, `.kill-feed-row { max-width: 100%; overflow: hidden; }`) aynen korunur.

### 3.3 Normal Yürüme Ayak Sesi Sözleşmesi (`frontend/src/game/AudioEngine.ts`)

- `playFootstep(stance: 'walk' | 'slowWalk' | 'crouch' = 'walk')`:
  - `stance !== 'walk'` iken erken çıkış (`0` ses düğümü — `Shift` yavaş yürüme ve `C/Ctrl` eğilme tamamen sessiz).
  - `stepAlternator` `±%6` (`pitchFactor = 1.06 | 0.94`) korunur.
  - `triangle` tonu (`0.042 sn`, `150 * pitchFactor → 72 * pitchFactor` Hz): **`gainPeak = 0.09375`** (`0.075 × 1.25`).
  - `bandpass` gürültü (`0.044 sn`, `480 * pitchFactor → 420 * pitchFactor` Hz, `Q = 1.4`): **`gainPeak = 0.11875`** (`0.095 × 1.25`).
  - `playLandingImpact` ve tüm silah/isabet/kafa vuruşu/iğne/bıçak/bomba/ölüm/kalkan sesleri dokunulmadan korunur.

---

## 4. `v0.9.1` Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v0.9.1'`, kök ve tüm çalışma alanı paket sürümleri (`shared`, `backend`, `frontend`) `0.9.1` ile uyumludur; üst çubuk ve karbon `EscSettingsModal` üzerinde `[v0.9.1]` görünür.

### B. Backend Kabul Ölçütleri
- `shared/` ve `backend/` testleri `v0.9.1` sürüm uyumuyla geçer; `RADAR_CONFIG` (`20`, `2500`, `1200`), 60 Hz simülasyon, `match:shot`, `match:grenade:explode`, oda/lobi/sohbet ve güvenlik kurallarında sıfır regresyon doğrulanır.

### C. Frontend & QA Kabul Ölçütleri — Kill Feed Silah Simgesi (`v0.9.1` #1)
- Masaüstü (`1280×800`) ve tablette (`1024×768`) `.kill-feed-weapon-icon` **`48×18 px`** (`flex: 0 0 48px`, tam `8:3` oran; `WeaponPixelSprite width={48} height={18}`), telefonda (`390×844`, `<= 600px`) **`36×14 px`** (`flex-basis: 36px`) olarak ölçülür.
- Tüm 6 kaynak (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Tisaş M1911`, `Taktik Bıçak`, `El Bombası`) `preserveAspectRatio="none"`, `image-rendering: pixelated`, `shape-rendering="crispEdges"` ile keskin çizilir; `KAFA` rozeti ve `.kill-feed-row` dikey ortalanması bozulmaz.
- `390×844` telefonda sağ üst Kill Feed (`max-width: calc(100vw - 118px)`) sol üst `96×96 px` `MinimapRadar` ile **`0 px` çakışmasız** kalır ve yatay taşma `0 px` olur.

### D. Frontend & QA Kabul Ölçütleri — Normal Yürüme Ayak Sesi `+%25` (`v0.9.1` #2)
- `AudioEngine.playFootstep('walk')` birim testte ve canlı oynanışta `triangle` (`150→72 Hz` `±%6`, `42 ms`) için **`0.09375`** ve `bandpass` (`480→420 Hz` `±%6`, `44 ms`, `Q = 1.4`) için **`0.11875`** tepe kazancı üretir.
- `playFootstep('slowWalk')` ve `playFootstep('crouch')` **`0` ses düğümü** üretir (tamamen sessizdir).
- `playLandingImpact` ve silah/isabet/kafa vuruşu/can iğnesi/bomba seslerinde hiçbir değişiklik yoktur.

### E. `v0.9.0` Sıfır Regresyon Kontrolü
- Faz 2 karbon arayüz (`EscSettingsModal` + tek kaynaklı `Esc` kapanışı, `DeployOverlay`, `DeathOverlay`, `ScoreboardOverlay`, `MatchEndOverlay`, küçük oyun içi kartlar, seçili silah kartı hover koruması), 3 karakterli `avm-hero-bg.webp`, sol üst dönen kare `MinimapRadar` ve çekirdek HUD/tablet kontrolleri sıfır regresyon ve `0` konsol/sayfa hatasıyla çalışır.
