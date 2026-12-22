# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.2`)

Bu belge `docs/V0_2_SPEC.md` ve `design/` spesifikasyonlarının `shared/`, `backend/` ve `frontend/` katmanlarına nasıl bölündüğünü, `v0.2` yeni olay/alan sözleşmelerini, gecikmesiz ses motoru kurallarını ve doğrulama ölçütlerini tanımlar.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.2`)

| Paket | Sorumlu | `v0.2` Kapsamı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (günceller ve korur) · **Frontend** (tüketir) | `APP_VERSION = 'v0.2'`, `MATCH_FORMATS = ['1v1', '2v2', '3v3', '4v4']`, `FORMAT_TEAM_CAPACITY['4v4'] = 4`, güncellenmiş 3 silah tanımı (`typeLabel`, yeni `name`, `-20%` hasar, `reserveAmmo`, `airSpreadMultiplier`), `PLAYER_PHYSICS` stamina sabitleri + deterministik `stepPlayerPhysics` dayanıklılık mantığı, `generatePelletDirections` havada dağılım (`isGrounded`), güncellenmiş `AVM_MAP_COLLIDERS` (`58` AABB) ve `SPAWN_POINTS` (`8` nokta), yeni `ErrorCode` (`NO_AVAILABLE_ROOM`), yeni `Socket.IO` olay ve alan tipleri (`room:quick_match`, `reserveAmmo`, `stamina`, `sprintExhausted`). |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.2.0`, `room:quick_match` eşleştirici (şifresiz + `waiting` + en dolu & en eski oda; yoksa yeni oda kurmadan `NO_AVAILABLE_ROOM`), `4v4` (8 oyuncu) ve 8 spawn noktası yönetimi, sonlu `reserveAmmo` + kısmi şarjör doldurma + `0/0` reload engeli + doğuşta tam mermi yenileme, 60 Hz otoriteli stamina & havada dağılım (`!isGrounded`), Host için `playing | overtime | finished` durumlarında `match:return_lobby` izni, **IP tabanlı şifre rate-limit (`${clientIp}:${roomCode}`)**, **maç sonu 15 sn AFK Host otomatik devir / boş odada lobiye dönüş**, **sıkı prod CORS varsayılanı (`origin: false`)** ve güncel Vitest test paketi. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.2.0`, Breakball tarzı Ana Ekran (`Hızlı Maç` 1v1–4v4 + `Lobi Oluştur` + `Poligon Antrenman` + `Oda Kodu`; sağda sıfır-Poligon `Açık Odalar` altında `Nasıl Oynanır` kartı; eski `controls-footer` kalkar), tüm ekranlarda iki katmanlı siyah bantlı silah kartları (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`), minimal kutusuz pixel-art HUD (`--font-pixel`, koşullu stamina çizgisi, 3 piksel silah SVG sprite, `şarjör/yedek`, merkez kayan hasar sayısı, merkez dairesel reload halkası, havada genişleyen nişangah, sağ üst tıklanabilir `Tam Ekran (F)` + `Menü`), `ESC` `Lobiye Dön` (Host vs Non-Host/Poligon), **yalnızca tablet dokunmatik oynanış katmanı** (telefonlarda kapalı), detaylı 1P/3P 3D pixel-art silah modelleri (`WeaponModels.ts`, 60+ FPS), **0 ms gecikmesiz çok katmanlı ses motoru (`AudioEngine.ts`)** ve `GameView.tsx` unmount zamanlayıcı temizliği. |

---

## 2. `v0.2` Özellik Bazlı Net İş Ayrımı Tablosu

| Özellik / Değişiklik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :--- | :--- | :--- |
| **Sürüm & Paketler** | `APP_VERSION = 'v0.2'`, `shared` & `backend` `package.json` → `0.2.0`. | `frontend` `package.json` → `0.2.0`, header & ESC `[v0.2]` rozeti. |
| **Hızlı Maç (`room:quick_match`)** | `QuickMatchPayload { nickname, format, weaponId? }`, `room:quick_match` olayı; şifresiz + `waiting` + formatta boş yeri olan **en dolu & en eski** odayı seçer; yoksa yeni oda kurmaz, `NO_AVAILABLE_ROOM` döner. | Sol panelde Breakball tarzı `.quick-match-box` (`1v1\|2v2\|3v3\|4v4` + `#DA463E` `Hızlı Maç`), `NO_AVAILABLE_ROOM` durumunda kutu içi `.quick-match-notice` uyarısı. |
| **Ana Ekran, Poligon Adı & Nasıl Oynanır** | — | Eski `"Poligon (Tek Kişilik Test)"` → **`Poligon Antrenman`**; Açık Odalar boş & çevrimdışı durumlarda **sıfır Poligon butonu/metni**; sağda Açık Odalar altında Breakball tarzı `Nasıl Oynanır` kartı; eski `controls-footer` silinir. |
| **4v4 & 8 Spawn Noktası** | `MATCH_FORMATS` + `'4v4'`, `FORMAT_TEAM_CAPACITY['4v4'] = 4`, `SPAWN_POINTS` 8 nokta (`AVM_MAP_SPEC.md §6`), 4v4 testleri. | Lobi Oluştur, Hızlı Maç, Bekleme Lobisi (`4`'er slot), `Tab` Skor ve Maç Sonu tablolarının 8 oyunculu uyumu. |
| **Global Silah Adı, -%20 Hasar & Yedek Mermi** | `WeaponConfig` içine `typeLabel`, `reserveAmmo`, `airSpreadMultiplier`; yeni adlar & `-20%` hasar (`8×11`, `19`, `12`); `PlayerNetState.reserveAmmo`; kısmi şarjör tamamlama `Math.min(mag - ammo, reserve)`; `0/0` reload engeli; doğuşta tam mermi. | Tüm ekranlarda (Lobi, `DeployOverlay`, `DeathOverlay`, Poligon HUD + ESC, Kill Feed) iki katmanlı siyah bantlı (`typeLabel` + `name`) gösterim; Poligon'da da aynı mermi sınırı ve `1/2/3` (aynı silah dahil) tam yenileme. |
| **Harita Zıplama Yükseklikleri** | `AVM_MAP_COLLIDERS` (`AVM_MAP_SPEC.md §5`): `cover_low` `maxY=0.78`, `cover_med` `maxY=0.88`, `atrium_fountain_spire` `minY=0.88, maxY=1.72`; 58 AABB çakışmasızlık + zıplama testleri. | `MapBuilder.ts` zaten `AVM_MAP_COLLIDERS` tüketir; UV ve 2 kademeli fıskiye görünümü otomatik/doğrulamalı güncellenir. |
| **Koşu Dayanıklılığı (Stamina)** | `PLAYER_PHYSICS` stamina sabitleri + `PlayerPhysicsState` (`stamina`, `sprintExhausted`, `staminaRegenDelayRemaining`) + `stepPlayerPhysics` deterministik stamina hesabı + `PlayerNetState` (`stamina`, `sprintExhausted`). | Client-side prediction & Poligon'da aynı `stepPlayerPhysics`; sol alt can altında yalnızca koşarken/yorgunken beliren arkaplansız ince pixel dayanıklılık çizgisi. |
| **Havada Atış Dağılımı & Nişangah** | `WeaponConfig.airSpreadMultiplier` (`shotgun: 1.45`, `rifle: 4.5` [etkin min `0.032 rad`], `smg: 2.8`), `generatePelletDirections(..., isGrounded)` sunucu otoriteli sapma. | Poligon yerel atışta aynı `isGrounded` sapması + HUD dinamik nişangahın havadayken **`+20 px`** yumuşakça genişleyip inince toparlanması. |
| **Kutusuz Pixel-Art HUD, Hasar Sayısı, Dairesel Reload** | Mevcut `match:hit_confirm` (`{ targetId, damage, isKill }`) ve `reloadRemainingMs` alanları yeterlidir. | `--font-pixel` (`Silkscreen`), sol alt kutusuz pixel can + stamina, sağ alt 3 özel piksel SVG silah sprite + `şarjör/yedek`, merkez kayan hasar sayısı (`-19`, `-88`), merkez dairesel SVG reload halkası (eski sağ alt bar kalkar), sağ üst `Tam Ekran (F)` + `Menü`. |
| **ESC `Lobiye Dön`** | `match:return_lobby` olayı Host için **`playing`, `overtime` ve `finished`** durumlarının tamamında geçerli olur (aktif maçı güvenle kapatıp tüm odayı `waiting` lobisine döndürür). | ESC'de Host için `Lobiye Dön` (`match:return_lobby`) + `Odadan Çık` (`room:leave`); non-host ve Poligon için `Lobiye Dön` (ana sayfaya dönüş). |
| **Tablet Oynanışı (Telefon Hariç)** | Ek protokol gerekmez (aynı `player:input` / `player:shoot` / `player:reload` akışı). | `hasTouch && Math.min(w, h) >= 600` tespiti (telefonlarda kapalı), Pointer Lock bypass, sol joystick (tam ileri `>= 0.85` = otomatik koşu), sağ bakış alanı, Ateş (fire-and-aim) / Zıpla / Eğil (toggle) / Şarjör, üst Skor/Tam Ekran/Menü, Poligon dokunulabilir `1/2/3`. |
| **Detaylı 1P/3P Pixel Silahlar** | — | `WeaponModels.ts`: `Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI` (`DESIGN_SYSTEM.md §6`) 11–14 kutulu detaylı modeller + özel reload animasyonları (60+ FPS). |
| **Gecikmesiz & Gerçekçi Ses Motoru** | — | `AudioEngine.ts` + `GameEngine.ts`: `latencyHint: 'interactive'`, ilk jestte warm-up, **0 ms yerel tetik** (sunucu yankısı dedupe), çok katmanlı silah/AVM yansıması, çok aşamalı reload, kuru tetik, ayrışan oyuncu vs duvar isabet sesleri. |
| **v0.1 QA Teknik İyileştirmeleri** | 1) `rateLimiter.ts`: IP tabanlı `${clientIp}:${roomCode}` şifre limiti.<br>2) `finished` durumunda **15 sn AFK Host** otomatik devri (tek oyuncu varsa otomatik `waiting` lobisine dönüş + sistem mesajı).<br>3) Prod `CORS_ORIGIN` tanımsızsa `origin: false`. | 1) Maç sonu ekranında 15 sn AFK Host devir bilgisi.<br>2) `GameView.tsx`: kill feed & overtime `setTimeout` zamanlayıcılarının unmount temizliği. |

---

## 3. Ortak `shared/` Veri Sözleşmesi Güncellemeleri (`v0.2`)

### 3.1 Sabitler, Silahlar ve Fizik (`shared/src/constants.ts`, `types.ts`)

```ts
export const APP_VERSION = 'v0.2' as const;

export type MatchFormat = '1v1' | '2v2' | '3v3' | '4v4';
export const MATCH_FORMATS: readonly MatchFormat[] = ['1v1', '2v2', '3v3', '4v4'] as const;
export const FORMAT_TEAM_CAPACITY: Readonly<Record<MatchFormat, number>> = {
  '1v1': 1,
  '2v2': 2,
  '3v3': 3,
  '4v4': 4,
} as const;

export const AFK_HOST_TIMEOUT_SECONDS = 15;

export interface WeaponConfig {
  id: WeaponId;
  typeLabel: string;          // Üst siyah bant: 'Pompalı Tüfek' | 'Tam Otomatik Tüfek' | 'Hafif Makineli Tüfek'
  name: string;               // Model adı: 'Beretta Superpoze' | 'Sarsılmaz MPT-76' | 'M11 UZI'
  shortName: string;          // Kill Feed / kompakt: 'Beretta Superpoze' | 'Sarsılmaz MPT-76' | 'M11 UZI'
  damagePerPellet: number;    // shotgun: 11 (8x11=88), rifle: 19, smg: 12  (-%20 dengeleme)
  pellets: number;            // shotgun: 8, rifle: 1, smg: 1
  fireRatePerSec: number;     // shotgun: 1.4, rifle: 9.5, smg: 15.0
  magazineSize: number;       // shotgun: 6, rifle: 30, smg: 32
  reserveAmmo: number;        // shotgun: 24, rifle: 90, smg: 128  (sonlu yedek mermi)
  reloadSeconds: number;      // shotgun: 1.6, rifle: 1.8, smg: 1.4
  moveSpeedMultiplier: number;// shotgun: 1.0, rifle: 1.0, smg: 1.10
  baseSpreadRad: number;      // shotgun: 0.065, rifle: 0.006, smg: 0.014
  airSpreadMultiplier: number;// shotgun: 1.45, rifle: 4.5 (etkin min 0.032 rad), smg: 2.8 (~0.039 rad)
  falloffStartMeters: number; // shotgun: 7, rifle: 30, smg: 16
  falloffEndMeters: number;   // shotgun: 18, rifle: 55, smg: 34
  minDamageRatio: number;     // shotgun: 0.30, rifle: 0.85, smg: 0.75
  maxRangeMeters: number;     // 65
}

export const PLAYER_PHYSICS = {
  maxHp: 100,
  halfWidth: 0.35,
  standingHeight: 1.80,
  standingEyeHeight: 1.62,
  crouchingHeight: 1.25,
  crouchingEyeHeight: 1.06,
  walkSpeed: 5.5,
  sprintSpeed: 7.8,
  crouchSpeed: 3.0,
  jumpVelocity: 6.2,                    // Tepe yüksekliği: 1.068 m
  gravity: 18.0,
  maxStamina: 100,
  staminaDrainPerSec: 25,               // ~4.0 sn tam koşu
  staminaRegenPerSec: 18,               // ~5.5 sn tam dolum
  staminaRegenDelaySec: 0.45,           // Koşmayı bıraktıktan nefes aralığı
  staminaExhaustedRecoveryThreshold: 25,// Biterse %25 dolana kadar tekrar koşulamaz
  respawnSeconds: 5.0,
  spawnProtectionSeconds: 2.0,
  poligonTargetRespawnSeconds: 3.0,
  maxPitchRad: Math.PI / 2 - 0.02,
} as const;
```

### 3.2 `PlayerPhysicsState`, `PlayerNetState` ve `Socket.IO` Delta Sözleşmesi (`v0.2`)

- **`PlayerPhysicsState` Ek Alanları**:
  - `stamina: number` (`0..100`)
  - `sprintExhausted: boolean`
  - `staminaRegenDelayRemaining: number` (`0..0.45`)
  - Koşu kuralı: `canSprint = !isCrouching && input.sprint && hasMoveInput && !sprintExhausted && stamina > 0`. Yalnızca aktif hareket (`wishLen > 0.01`) + ayakta + `sprint` basılıyken harcanır; `0`'a inince `sprintExhausted = true` olur ve `stamina >= 25` olana kadar koşulamaz.
- **`generatePelletDirections` Güncellemesi**:
  - Parametreye `isGrounded: boolean` eklenir.
  - Havadayken (`!isGrounded`): `effectiveSpread = Math.max(weapon.baseSpreadRad * weapon.airSpreadMultiplier, weapon.id === 'rifle' ? 0.032 : 0)` (havada eğilme indirimi uygulanmaz).
- **`PlayerNetState` Ek Alanları**:
  - `reserveAmmo: number`
  - `stamina: number`
  - `sprintExhausted: boolean`
- **`ErrorCode` Ek Değeri**: `'NO_AVAILABLE_ROOM'`
- **Yeni / Güncellenen `ClientToServerEvents`**:
  - `room:quick_match`: `(payload: { nickname: string; format: MatchFormat; weaponId?: WeaponId }, ack: AckCallback<{ room: RoomState; playerId: string }>) => void`
  - `match:return_lobby`: Yalnızca Host; `status` **`'playing' | 'overtime' | 'finished'`** iken geçerlidir (eski v0.1'de yalnızca `'finished'` idi).
- **Güncellenen `MatchEndedEvent` (Önerilen Ek Alan)**:
  - `afkHostTimeoutSeconds?: number` (`15`) — Maç sonu ekranında net geri sayım / bilgi metni için.

---

## 4. `v0.2` Gecikmesiz Ses Motoru Kuralları (Frontend `AudioEngine.ts` + `GameEngine.ts`)

1. **Düşük Gecikmeli Bağlam & Warm-Up**:
   - `new AudioContext({ latencyHint: 'interactive' })` kullanılır.
   - İlk kullanıcı jestinde (`pointerdown` / `keydown`) `ctx.resume()` çağrılır ve 1 örneklik sessiz `AudioBufferSourceNode` anında oynatılarak ses motoru ısıtılır.
2. **0 ms Yerel Tetik & Sunucu Yankısı Engelleme**:
   - **Yerel Ateş**: Oyuncu tetiğe bastığı anda (yerel ateş hızı, canlılık, reload ve `ammo > 0` ön kontrolü geçerse) `audio.playShot(weaponId, 1.0)` **anında** çalar; `ammo === 0 && reserveAmmo === 0` iken `audio.playDryFire()` anında çalar.
   - **Yerel Duvar İsabeti**: Yerel hitscan ön ışını (veya Poligon atışı) bir oyuncuya değil harita AABB'sine çarparsa `audio.playWallImpact(distance)` **anında** çalar.
   - **Yerel Şarjör**: `R` ile (veya boş şarjör otomatik dolumunda, `reserveAmmo > 0` iken) çok aşamalı `audio.playReload(weaponId)` zaman çizelgesi **anında** başlar (iptal/ölüm durumunda planlanan düğümler durdurulur).
   - **Sunucu Olayı Tekilleştirme (`match:shot`)**: `event.shooterId === localPlayerId` olduğunda `playShot` ve `playWallImpact` **tekrar çağrılmaz**; diğer oyuncular için mesafe sönümlemesiyle çalınır.
3. **Belirgin Ses Ayrımı**:
   - **Oyuncu İsabeti** (`match:hit_confirm` / Poligon manken): Tok organik gövde darbesi + keskin hitmarker onayı (öldürmede sıcak çift harmonik bitiş).
   - **Duvar İsabeti**: Kuru beton/taş/fayans çatlağı + ince sekme tınısı; oyuncu isabetindeki tok darbe ve onay tiki kesinlikle bulunmaz.

---

## 5. `v0.2` Doğrulama Kontrol Listesi (QA / Geliştirici Ön Kontrol)

- **Backend & Shared (`vitest` + `typecheck`)**:
  - `AVM_MAP_COLLIDERS` (`58` AABB) `0` örtüşme, `%100` Z-simetri, `cover_low = 0.78`, `cover_med = 0.88`, `atrium_fountain_spire = 0.88..1.72` ve oyuncunun fıskiye tabanı → fıskiye kulesi tepesine 2 zıplamayla çıkabildiği fizik testi.
  - `SPAWN_POINTS` (`8` nokta) `0` duvar çakışması, `0` LOS ve `4v4` 8 oyunculu maç akışı.
  - `room:quick_match` en dolu + en eski şifresiz `waiting` odayı seçme ve uygun oda yoksa oda kurmadan `NO_AVAILABLE_ROOM` dönme testi.
  - `-20%` silah hasarları (`8×11`, `19`, `12`), sonlu `reserveAmmo` kısmi doldurma, `0/0` reload engeli, doğuşta tam mermi.
  - Stamina tüketim/dolum/`sprintExhausted` `%25` kilit testi ve havada `airSpreadMultiplier` yayılım testi.
  - `match:return_lobby` aktif maçta (`playing`/`overtime`) Host için çalışır, non-host için `NOT_HOST` döner.
  - IP tabanlı `${clientIp}:${roomCode}` şifre rate-limit testi (yeni soket bağlantısıyla sıfırlanmaz), `finished` `15 sn` AFK host devri / tek oyuncuda otomatik lobiye dönüş testi ve prod `CORS_ORIGIN` tanımsızken `origin: false` doğrulaması.
- **Frontend (`typecheck` + `build` + görsel/etkileşim testi)**:
  - Ana Ekranda Breakball düzeni (`Hızlı Maç` 1v1–4v4 + `Lobi Oluştur` + `Poligon Antrenman` + `Oda Kodu`; sağda sıfır Poligon'lu `Açık Odalar` + altında `Nasıl Oynanır`; eski `controls-footer` yok).
  - Tüm ekranlarda iki katmanlı siyah bantlı silah adları (`Beretta Superpoze`, `Sarsılmaz MPT-76`, `M11 UZI`); eski `v0.1` adlarının hiç kalmaması.
  - Kutusuz pixel-art HUD, koşullu dayanıklılık çizgisi, 3 piksel silah SVG, merkez kayan hasar sayısı, merkez dairesel reload halkası, havada genişleyen nişangah, sağ üst çakışmasız `Tam Ekran (F)` + `Menü`.
  - Tablet viewport (`>= 600px` dokunmatik) katmanı aktif + Pointer Lock kapalı; telefon viewport (`< 600px`) dokunmatik katman tamamen kapalı.
  - 60+ FPS korunumu ve `GameView.tsx` unmount zamanlayıcı temizliği.
