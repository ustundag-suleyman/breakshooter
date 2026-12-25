# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.9.0` · Faz 2 + 3D Karakterli Hero + Taktik Mini Harita)

Bu belge, `v0.9.0` kullanıcı onaylı kapsamının (**Faz 2 — Tüm Oyun İçi Katmanların Modern Karbon Temaya Taşınması**, **3D AVM Arka Planına 3 Karakter Eklenmesi**, **Sol Üst Kare Taktik Mini Harita `MinimapRadar`** ve **2 Cilalama: Tek Kaynaklı `Esc` Kapanışı + Seçili Silah Kartı Hover Koruması**) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını ve QA kabul ölçütlerini tanımlar. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.9.0`)

| Paket | Sorumlu | `v0.9.0` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (tanım & test) · **Frontend** (tüketir) | 1) `APP_VERSION = 'v0.9.0'` (paket sürümü `0.9.0`).<br>2) `shared/src/constants.ts` içine **`RADAR_CONFIG`** sabit bloğunu ekle (`rangeMeters: 20`, `enemyRevealDurationMs: 2500`, `grenadePingDurationMs: 1200`) ve `shared/src/index.ts` üzerinden dışa aktar.<br>3) Mevcut `AVM_MAP_COLLIDERS` (58 AABB), `POLIGON_TARGETS` (12 hedef), silah/hasar/fizik sabitleri (`Beretta DT11`, `Sarsılmaz MPT-76`, `Kwc M11 Uzi`, `Tisaş M1911`, `El Bombası`, `Can İğnesi`) **değişmeden korunur**. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | Paket sürümü `0.9.0` uyumu; 60 Hz simülasyon, oda/lobi/şifre/sohbet, `match:shot` (`shooterId`, `origin`) ve `match:grenade:explode` (`position`) yayınları, canlı çevrimiçi sayaç ve güvenlik kuralları **değişmeden korunur** (`RADAR_CONFIG` + `APP_VERSION` birim testleri güncellenir). |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) **Faz 2 Karbon Oyun İçi Katmanlar & 2 Cilalama**:<br>   • `EscSettingsModal` → `<Modal variant="carbon" closeOnEscape={false} ...>`, karbon slider/toggle/segmented/footer butonları (`tokens.css` & `global.css`).<br>   • `Modal.tsx` (`closeOnEscape?: boolean`, varsayılan `true`) + `GameView.tsx` tek kaynaklı `Escape` kapanışı (`!e.repeat`, açıkken `handleResume()`, kapalı & `!pointerLocked` iken `setEscOpen(true)`).<br>   • `DeployOverlay` & `DeathOverlay` → koyu karbon kabuk (`--carbon-surface-solid`, üst `2px #DA463E`, `8px` köşe, derin karbon `.combat-info-bar`), `390×844` telefon dikey sığma/scroll dengesi (`100dvh`, `40px` kompakt silah vitrini).<br>   • `ScoreboardOverlay` → koyu karbon cam yüzey (`rgba(15,18,25,0.94)` + `blur(14px)`), ince `1px` kenarlıklar, `3px` `#DA463E`/`#3B82F6` aksanlar.<br>   • `MatchEndOverlay` → `.carbon-modal-backdrop`, koyu karbon dış modal, parlak altın MVP kartı, yan yana Kırmızı/Mavi karbon 7 sütunlu tablolar ve karbon footer butonları.<br>   • Küçük oyun içi kartlar → `.pointer-lock-card`, `.hud-poligon-capsule` + `[1]-[6]` düğmeleri, `.phone-info-banner` ve `.hud-top-left` altındaki `.hud-spawn-shield` koyu karbon stile taşınır.<br>   • `.weapon-card.selected:hover:not(:disabled)` → kırmızı `#DA463E` çerçeve ve kırmızı üst gövde parıltısı hover'da grileşmez.<br>   • **Çekirdek HUD Korunur**: `♥ 100 HP`, arkaplansız yeşil `+` + 45° şırınga + `E`, `160×160` nişangâh, `40×15`/`32×12` Kill Feed, 4 slot + ekipman sprite/sayaç, üst orta keskin pixel-art `.hud-score-capsule`, 4 köşe hasar vinyeti ve `TabletTouchControls` okunurluğu/ölçüleri bozulmaz.<br>2) **3 Karakterli Statik 3D AVM Hero Görseli (`frontend/public/avm-hero-bg.webp`)**: Mevcut kamera `(-5.8, 3.15, -13.2)` → `(3.4, 1.35, 3.2)`, `fov: 62` ile `buildAvmMapScene` + `TextureAtlas` + 3 gerçek `CharacterRig` (`char_1_red_rifle`, `char_2_red_smg`, `char_3_blue_shotgun`, isim etiketi ve kalkan kapalı, `char_1_red_rifle` namlu parıltısı açık) tek seferlik `1920×1080` WebP (`<= 220 KB`, hedef `<= 180 KB`, canlı WebGL yok) olarak yeniden yakalanır.<br>3) **Sol Üst Kare Taktik Mini Harita (`MinimapRadar`)**: `.hud-top-left` içine (`hud-spawn-shield` hemen altında) saf Canvas 2D oyuncu merkezli dönen kare radar (`168×168` masaüstü, `140×140` tablet, `96×96` telefon `top: 100px` MP / `156px` Poligon, `< 460px` yükseklik `80×80`, `< 360px` gizli) eklenir; `RADAR_CONFIG` tüketilir ve sıfır React re-render baskısıyla çalışır. |

---

## 2. `v0.9.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Faz 2 — Karbon Oyun İçi Katmanlar & 2 Cilalama** | `APP_VERSION = 'v0.9.0'`. | `EscSettingsModal` (`variant="carbon"` + `closeOnEscape={false}` + tek kaynaklı `GameView.tsx` `Esc` kapanışı), karbon `DeployOverlay`/`DeathOverlay` (`390px` `100dvh` denge), karbon cam `ScoreboardOverlay`, karbon + altın MVP `MatchEndOverlay`, karbon küçük kartlar (`pointer-lock-card`, `hud-poligon-capsule` + `[1]-[6]`, `phone-info-banner`, `hud-spawn-shield`) ve `.weapon-card.selected:hover:not(:disabled)` kırmızı kenarlık koruması. Çekirdek HUD ölçü/okunurluğu korunur. |
| **2** | **3 Karakterli Statik 3D AVM Hero Görseli (`avm-hero-bg.webp`)** | `AVM_MAP_COLLIDERS` (58 AABB) değişmez. | Mevcut kamera (`(-5.8, 3.15, -13.2)`, `lookAt (3.4, 1.35, 3.2)`, `fov: 62`) ve 5+2 ışıklı reçete ile 3 adet `CharacterRig` (`isTeammate=false`, `spawnProtected=false`) yerleştir: `char_1_red_rifle` `(2.20, 0, -3.40)` ayakta `yaw +2.000` `pitch -0.035` + namlu parıltısı; `char_2_red_smg` `(-2.80, 0, -5.00)` eğilmiş `yaw +2.747` `pitch +0.056`; `char_3_blue_shotgun` `(-4.80, 0, -0.20)` ayakta `yaw -1.142` `pitch -0.029`. Çıktı `1920×1080` WebP `<= 220 KB` (tercihen `<= 180 KB`), canlı WebGL yok. |
| **3** | **Sol Üst Kare Taktik Mini Harita (`MinimapRadar`)** | `shared/src/constants.ts`'ye `RADAR_CONFIG` (`rangeMeters: 20`, `enemyRevealDurationMs: 2500`, `grenadePingDurationMs: 1200`) ekle ve export et; mevcut `match:shot` & `match:grenade:explode` olaylarını koru. | `.hud-top-left` dikey dizilimi (üstte kare `MinimapRadar`, hemen altında karbon `hud-spawn-shield`). Saf Canvas 2D (`dpr <= 2`, sıfır per-frame React `setState`): `ctx.translate(cx,cy); ctx.rotate(yaw); ctx.scale(scale,scale); ctx.translate(-px,-pz)`. Dönen harita + `K` işareti, merkez oyuncu oku + FOV konisi, canlı takım arkadaşları sürekli, düşmanlar yalnızca `match:shot` ile `2.5 sn` blip + nabız halkası (menzil dışı kenar oku, ölümde temizle), `match:grenade:explode` `1.2 sn` turuncu dalga, Poligon'da canlı 12 hedef mankeni, İzleyici'de izlenen merkez + iki takım canlı oyuncuları. |

---

## 3. Teknik Uygulama Sözleşmeleri (`v0.9.0`)

### 3.1 `shared/` Sürüm ve `RADAR_CONFIG` Sözleşmesi (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.9.0' as const;

export const RADAR_CONFIG: Readonly<RadarConfig> = {
  rangeMeters: 20,
  enemyRevealDurationMs: 2500,
  grenadePingDurationMs: 1200,
} as const;
```

*(Diğer tüm `v0.7.4` oynanış, silah, hasar ve fizik sabitleri değiştirilmeden korunur.)*

### 3.2 3 Karakterli 3D AVM Hero Görseli Üretim Sözleşmesi (`frontend/public/avm-hero-bg.webp`)

- **Sahne & Kamera**: `buildAvmMapScene(atlas, AVM_MAP_COLLIDERS)` + `TextureAtlas`, `PerspectiveCamera(62, 16 / 9, 0.1, 90)`, `position.set(-5.8, 3.15, -13.2)`, `lookAt(3.4, 1.35, 3.2)`, `ACESFilmicToneMapping` (`exposure: 0.92`), `scene.background = 0x0b0e14`, `scene.fog = new THREE.Fog(0x0d1018, 12, 42)`.
- **3 Karakter (`CharacterRig`, isim etiketi ve kalkan KAPALI)**:
  1. `char_1_red_rifle`: `new CharacterRig(atlas, 'red', '', false)` · `setEquipment('rifle', 'primary')` · `update(1.0, { x: 2.20, y: 0, z: -3.40, yaw: 2.000, pitch: -0.035, speedHoriz: 0, isCrouching: false, isGrounded: true, isAlive: true, spawnProtected: false })` → **ardından** `rig.triggerMuzzleFlash()` + `PointLight(0xffb84d, 1.35, 6.0, 2.0)` konumu `(1.15, 1.25, -3.18)`.
  2. `char_2_red_smg`: `new CharacterRig(atlas, 'red', '', false)` · `setEquipment('smg', 'primary')` · `update(1.0, { x: -2.80, y: 0, z: -5.00, yaw: 2.747, pitch: 0.056, speedHoriz: 0, isCrouching: true, isGrounded: true, isAlive: true, spawnProtected: false })`.
  3. `char_3_blue_shotgun`: `new CharacterRig(atlas, 'blue', '', false)` · `setEquipment('shotgun', 'primary')` · `update(1.0, { x: -4.80, y: 0, z: -0.20, yaw: -1.142, pitch: -0.029, speedHoriz: 0, isCrouching: false, isGrounded: true, isAlive: true, spawnProtected: false })` + `PointLight(0x60a5fa, 0.75, 7.0, 1.8)` konumu `(-4.2, 2.3, -1.2)`.
- **Paketleme**: `1920×1080` WebP (`q = 80–85`), dosya boyutu **`<= 220 KB`** (tercihen `<= 180 KB`).

### 3.3 İstemci Dosya ve Mimari Haritası (`frontend/`)

- **`frontend/src/styles/tokens.css`**: `--carbon-surface-hud`, `--carbon-surface-scoreboard`, `--carbon-radar-bg`, `--carbon-radar-border`, `--carbon-radar-shadow` eklenir; çekirdek HUD `:root` değişkenleri (`--pixel-*`, `--hud-*`) korunur.
- **`frontend/src/styles/global.css`**:
  - `.carbon-modal` içine karbon `.range-slider`, `.toggle-switch`, `.settings-val`, `.esc-bg-note`, `.btn-danger`, `.brand-version` kuralları eklenir.
  - `.weapon-card.selected:hover:not(:disabled)` ve `.weapon-card.selected:hover:not(:disabled) .weapon-card-body` kırmızı çerçeve & gövde parıltısını korur.
  - `.combat-overlay`, `.combat-overlay-card` (`.is-death`), `.combat-info-bar`, `.scoreboard-card`, `.modal-card.match-end`, `.match-end-mvp-card`, `.match-end-team-panel`, `.pointer-lock-card`, `.hud-poligon-capsule`, `.hud-poligon-weapon-pill`, `.phone-info-banner` ve `.hud-top-left` + `.hud-minimap-frame` + `.hud-spawn-shield` `DESIGN_SYSTEM.md §2.8, §2.9, §3.2, §3.3` kurallarına taşınır.
  - Responsive güvenlik kuralları: `601–960px` `.hud-poligon-capsule` genişlik emniyeti, `<= 600px` `.hud-top-left` (`top: 100px` MP / `top: 156px` Poligon) + `.kill-feed` `max-width: calc(100vw - 118px)`, `<= 600px` `.combat-overlay-card` `100dvh` + `40px` önizleme vitrini, `max-height: 460px` `80×80` ve `max-height: 359px` mini harita gizleme.
- **`frontend/src/components/Modal.tsx` & `EscSettingsModal.tsx` & `GameView.tsx`**:
  - `Modal.tsx`: `closeOnEscape?: boolean` (varsayılan `true`) eklenir.
  - `EscSettingsModal.tsx`: `<Modal variant="carbon" closeOnEscape={false} ...>`.
  - `GameView.tsx`: `Escape` tuşu tek kaynak olarak yönetilir (`if (e.code === 'Escape' && !e.repeat && !isMatchEnded) { e.preventDefault(); if (escOpen) handleResume(); else if (!pointerLockedRef.current) setEscOpen(true); }`).
- **`frontend/src/components/DeathOverlay.tsx` & `MatchEndOverlay.tsx`**:
  - `DeathOverlay.tsx`: `.combat-overlay-card.is-death` ve alt bilgi için `.combat-info-bar`.
  - `MatchEndOverlay.tsx`: `.modal-backdrop.carbon-modal-backdrop` ve `.modal-card.carbon-modal.match-end`.
- **`frontend/src/game/MinimapRenderer.ts` (veya `GameEngine.ts` içi modül) & `frontend/src/components/MinimapRadar.tsx` & `MatchHud.tsx`**:
  - `MatchHud.tsx` sol üstte `<div className="hud-top-left">` içinde üstte `<MinimapRadar />`, hemen altında `.hud-spawn-shield` barındırır; Poligon modunda `.hud-layer` `is-poligon` sınıfını alır.
  - `GameEngine.ts`, canlı oyuncu/izlenen oyuncu pozunu `(x, z, yaw)`, canlı takım arkadaşlarını (İzleyici'de tüm canlı oyuncuları), Poligon hedef canlılıklarını (`dummies`), `handleShotEvent` ile son düşman ateş pinglerini (`Map<shooterId, { x, z, team, atMs }>`, `isAlive === false` olunca temizlenen) ve `handleGrenadeExplode` (ve Poligon patlama) pinglerini doğrudan bağlı `<canvas>` üzerinde `requestAnimationFrame` içinde çizerek **sıfır React re-render** ile 60 FPS radar üretir.

---

## 4. `v0.9.0` Somut Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v0.9.0'`, paket sürümleri `0.9.0`, `RADAR_CONFIG` (`20`, `2500`, `1200`) `shared/` üzerinden dışa aktarılır ve testle doğrulanır.

### B. Faz 2 Karbon Oyun İçi Katmanlar & 2 Cilalama (`v0.9.0` #1)
- **ESC Ayarlar Menüsü & Tek `Esc` Kapanışı**: `EscSettingsModal` koyu karbon modal, karbon slider/toggle/segmented/footer butonlarıyla açılır (`#3E3737` kahve-gri kalmaz). Canlı maçta ve Poligon'da `Esc` ile açılan menü, `Esc`'ye tek kez basıldığında kapanıp tekrar açılmadan temizce oyuna döner.
- **`DeployOverlay` & `DeathOverlay`**: Karbon dış çerçeve, başlık ve alt bilgi şeridi içlerindeki karbon `WeaponCardGrid` ile tek parça görünür; `390×844` telefonda taşmasız ve temiz dikey kaydırma dengesiyle çalışır.
- **`ScoreboardOverlay` & `MatchEndOverlay`**: Karbon cam `Tab` skor tablosu ve karbon + parlak altın MVP + yan yana Kırmızı/Mavi 7 sütunlu Maç Sonu ekranı tüm kırılımlarda (`1280×800`, `1024×768`, `390×844`) `0 px` yatay taşmayla okunaklıdır.
- **Küçük Oyun İçi Kartlar**: `.pointer-lock-card`, `.hud-poligon-capsule` (`[1]-[6]`), `.phone-info-banner` ve `.hud-spawn-shield` koyu karbon stilindedir.
- **Silah Kartı Hover Cilalaması**: `.weapon-card.selected:hover` üzerine gelindiğinde `#DA463E` kırmızı kenarlık ve kırmızı gövde vurgusu grileşmez.
- **Çekirdek HUD Sıfır Regresyon**: Can göstergesi, arkaplansız yeşil `+` + şırınga + `E`, `160×160` nişangâh, `40×15`/`32×12` Kill Feed, alt 4 slot, üst orta keskin pixel-art skor kapsülü ve `TabletTouchControls` ölçü/okunurluğu bozulmamıştır.

### C. 3 Karakterli 3D AVM Hero Görseli (`v0.9.0` #2)
- `frontend/public/avm-hero-bg.webp` mevcuttur, çözünürlüğü **`1920×1080`**, dosya boyutu **`<= 220 KB`** (tercihen `<= 180 KB`) sınırındadır; Ana Sayfa ve Bekleme Lobisinde canlı `<canvas>`/WebGL açılmaz.
- Görselde AVM atrium fıskiyesi etrafında **3 gerçek 3D pixel-art karakter** (2 Kırmızı + 1 Mavi; `rifle`, `smg`, `shotgun`; ayakta + eğilmiş; isim etiketi ve kalkan yok; `char_1_red_rifle` ince namlu parıltılı) sıfır duvar/nesne kesişmesiyle ve Ana Sayfa / Lobi karbon panelleri arkasında/boşluklarında net hissedilir biçimde görünür.

### D. Sol Üst Kare Taktik Mini Harita (`MinimapRadar`, `v0.9.0` #3)
- **Konum & Çakışmasızlık**: Sol üst `.hud-top-left` içinde üstte kare mini harita (`168×168` masaüstü, `140×140` tablet, `96×96` telefon `top: 100px` MP / `156px` Poligon), hemen altında karbon `hud-spawn-shield` bulunur. Üst orta skor kapsülü, geniş Poligon barı, telefon Kill Feed'i ve `1024×768` tablet sol joystick'iyle **`0 px` çakışma** doğrulanır.
- **Dönme & Yön Doğruluğu**: Oyuncu merkezde daima yukarıya bakar; sağa/sola döndükçe harita geometrisi ve `K` (Kuzey) işareti terslik/aynalama olmadan gerçek zamanlı döner.
- **Taktik Görünürlük**:
  - Canlı takım arkadaşları sürekli takım renginde görünür.
  - Düşmanlar ateş etmeden **görünmez**; ateşli silahla ateş ettiklerinde (`match:shot`) son ateş konumunda blip + nabız halkası belirip `2.5 sn` boyunca sönümlenir (menzil dışında kenar oku, ölümde temizlenir).
  - Bomba patlamasında `1.2 sn` turuncu dalga halkası görünür.
  - Poligon modunda 12 hedeften canlı olanlar görünür, yıkılınca gizlenir, yeniden doğunca geri gelir.
  - İzleyici modunda izlenen oyuncu merkezdedir ve iki takımın tüm canlı oyuncuları takım renkleriyle görünür.
  - Overlay/modal/ölüm düşüşü anlarında temizce gizlenir; saf Canvas 2D ile 60 FPS akıcılığı ve `0` konsol/sayfa hatası doğrulanır.
