# Breakshooter v1.9.0 — Geliştirici İş Bölümü & Sözleşme Belgesi (HANDOFF SPLIT)

> **Sürüm:** `v1.9.0` (Baz: `v1.8.7` / `1f45164`)  
> **Referans Tasarım Belgesi:** [`design/V1_9_0_MOVEMENT_SLIDE_SPEC.md`](./V1_9_0_MOVEMENT_SLIDE_SPEC.md)  
> **Amaç:** `shared/`, `backend/` ve `frontend/` sahiplik sınırlarını, ortak deterministik fizik/ağ sözleşmelerini, dosya bazlı görev listesini ve QA kabul kriterlerini sıfır belirsizlikle sabitlemek.

---

## 1. Dosya Sahipliği & Çalışma Sırası

| Alan | Sahip Ajan | Dosyalar |
|---|---|---|
| **Ortak Sözleşme (`shared/`)** | **Backend** *(önce yazar & build eder)* | `shared/src/constants.ts`, `shared/src/types.ts`, `shared/src/physics.ts`, `shared/src/validation.ts`, `shared/src/index.ts`, `shared/package.json` |
| **Sunucu & Bot AI (`backend/`)** | **Backend** | `backend/src/match/MatchEngine.ts`, `backend/src/bot/BotController.ts`, `backend/src/__tests__/map-and-physics.test.ts`, `backend/src/__tests__/match-engine.test.ts`, `backend/src/__tests__/bot-system.test.ts`, `backend/src/__tests__/integration.test.ts` *(+ yeni `v190` test bloğu)*, `backend/package.json` |
| **İstemci, 3D, Ses & UI (`frontend/`)** | **Frontend** | `frontend/src/game/equipment.ts`, `frontend/src/game/PredictionController.ts`, `frontend/src/game/GameEngine.ts`, `frontend/src/game/WeaponModels.ts`, `frontend/src/game/CharacterRig.ts`, `frontend/src/game/AudioEngine.ts`, `frontend/src/components/MatchHud.tsx`, `frontend/src/components/HowToPlayModal.tsx`, `frontend/src/components/TabletTouchControls.tsx`, `frontend/src/components/GameView.tsx`, `frontend/src/styles/tokens.css`, `frontend/src/styles/global.css`, `frontend/src/game/__tests__/frontend.test.ts`, `frontend/package.json` |
| **Kök Sürüm Meta** | **Backend / Release** | `package.json` (`1.9.0`), `AGENTS.md` (Release aşamasında) |
| **Bağımsız Doğrulama** | **QA/Reviewer** | `npm run typecheck`, `npm test`, `npm run build` + canlı çok oyunculu / Poligon / tablet 1024×768 doğrulama |

> **Paralel Çalışma Kuralı:** Backend bölüm §2'deki `shared/` sözleşmesini ilk adımda uygulayıp `shared` paketini derler (`npm run build --workspace=@breakshooter/shared`). Frontend aynı sözleşmeye göre paralel geliştirme yapar ve `shared/` hazır olduğunda son tip/test uyumunu doğrular.

---

## 2. Ortak TypeScript, Sabit & Deterministik Fizik Sözleşmesi (`shared/src/`)

### 2.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v1.9.0' as const;

// Silah & Ekipman Hız Çarpanları (güncellenen 3 değer bold yorumlu)
// WEAPONS.shotgun.moveSpeedMultiplier = 1.0   (aynı)
// WEAPONS.rifle.moveSpeedMultiplier   = 1.0   (aynı)
// WEAPONS.smg.moveSpeedMultiplier     = 1.1   (aynı)
// WEAPONS.sniper.moveSpeedMultiplier  = 0.75  (eski 0.72)
// PISTOL_CONFIG.moveSpeedMultiplier   = 1.15  (eski 1.08)
// KNIFE_CONFIG.moveSpeedMultiplier    = 1.20  (eski 1.12)
// Grenade = 1.0, CTF_CONFIG.carrierSpeedMultiplier = 0.90 (aynı)

export const PLAYER_PHYSICS = {
  maxHp: 100,
  halfWidth: 0.35,
  standingHeight: 1.8,
  standingEyeHeight: 1.62,
  crouchingHeight: 1.25,
  crouchingEyeHeight: 1.06,
  slidingHeight: 1.25,
  slidingEyeHeight: 0.95,
  walkSpeed: 4.95,
  sprintSpeedMultiplier: 1.25,
  sprintSpeed: 6.1875, // 4.95 * 1.25
  crouchSpeed: 2.8,
  adsMoveSpeedMultiplier: 0.8,
  jumpVelocity: 6.2,
  gravity: 18.0,
  maxStepHeight: 0.36,
  maxStamina: 100,
  staminaDrainPerSec: 25,
  staminaRegenPerSec: 25,
  staminaRegenDelaySec: 0.8,
  staminaExhaustedRecoveryThreshold: 20,
  slideDurationSec: 0.65,
  slideStartSpeed: 8.0,
  slideEndSpeed: 2.5,
  slideStaminaCost: 20,
  slideCooldownSec: 0.8,
  slideCancelGraceSec: 0.12,
  slideWallAbortMinSpeed: 1.0,
  slideJumpMaxSpeedMultiplier: 1.15,
  fireSprintSuppressSec: 0.22,
  respawnSeconds: 5.0,
  spawnProtectionSeconds: 3.0,
  poligonTargetRespawnSeconds: 3.0,
  maxPitchRad: Math.PI / 2 - 0.02,
} as const;
```

> **Not:** `slowWalkSpeedMultiplier` ve `slowWalkSpeed` kaldırılır (eski test ve kullanımlar temizlenir).

#### Bot Zorluk Sabitleri (`BOT_DIFFICULTY_CONFIG` — `shared/src/constants.ts`)

`BotDifficultyConfig` (`shared/src/types.ts`) içine 4 yeni zorunlu alan eklenir ve `BOT_DIFFICULTY_CONFIG` aşağıdaki kesin değerlerle güncellenir:

```ts
// BotDifficultyConfig ek alanları:
//   sprintTendency: number;
//   sprintStaminaReserve: number;
//   slideChance: number;
//   slideDecisionCooldownMs: number;

// easy:   sprintTendency: 0.35, sprintStaminaReserve: 40, slideChance: 0.10, slideDecisionCooldownMs: 4800
// medium: sprintTendency: 0.70, sprintStaminaReserve: 25, slideChance: 0.35, slideDecisionCooldownMs: 2600
// hard:   sprintTendency: 0.95, sprintStaminaReserve: 10, slideChance: 0.65, slideDecisionCooldownMs: 1500
```

### 2.2 Ortak Tipler (`shared/src/types.ts`)

```ts
export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isGrounded: boolean;
  moveSpeedMultiplier: number;
  stamina: number;
  sprintExhausted: boolean;
  staminaRegenDelayRemaining: number;
  // v1.9.0 Sprint & BO7 Omnimovement Slide alanları
  isSprinting: boolean;
  isSliding: boolean;
  slideRemainingSec: number;
  slideCooldownRemaining: number;
  slideDirX: number;
  slideDirZ: number;
  sprintSuppressRemaining: number;
}

export interface PlayerMoveInput {
  forward: number;
  strafe: number;
  sprint: boolean;
  /** @deprecated v1.9.0'da yavaş yürüme kaldırıldı; geriye dönük yoksayılır */
  walk?: boolean;
  crouch: boolean;
  jump: boolean;
  /** Edge-triggered: C tuşuna (veya tablet KAY/KALK butonuna) basılan tick'te true */
  slide?: boolean;
  ads?: boolean;
  /** Ateş/bıçak/bomba eylemi aktifken true — sprint'i anında keser, slide'ı kesmez */
  firing?: boolean;
  yaw: number;
  pitch: number;
}

export interface PlayerInputPacket {
  seq: number;
  dt: number;
  forward: number;
  strafe: number;
  sprint: boolean;
  walk?: boolean;
  crouch: boolean;
  jump: boolean;
  slide?: boolean;
  ads?: boolean;
  firing?: boolean;
  yaw: number;
  pitch: number;
}
```

#### `PlayerNetState` Ek Alanları (`shared/src/types.ts`)
Mevcut `stamina: number` ve `sprintExhausted: boolean` alanlarına ek olarak, kayma animasyonu + sıfır sapmalı sunucu mutabakatı (`LocalPredictionController.reconcile`) için şu alanlar eklenir:

```ts
  stamina: number;
  sprintExhausted: boolean;
  staminaRegenDelayRemaining: number;
  isSprinting: boolean;
  isSliding: boolean;
  slideDirX: number;
  slideDirZ: number;
  slideRemainingSec: number;
  slideCooldownRemaining: number;
  sprintSuppressRemaining: number;
```

### 2.3 Ortak Fizik Yardımcıları & `stepPlayerPhysics` (`shared/src/physics.ts`)

1. **Duruş / Hitbox / Göz Yardımcıları (Geriye Dönük Varsayılan Parametreli):**
   - `getPlayerHeight(isCrouching: boolean, isSliding = false): number` → `(isCrouching || isSliding) ? PLAYER_PHYSICS.crouchingHeight : PLAYER_PHYSICS.standingHeight` (`1.25` vs `1.80`).
   - `getPlayerEyeHeight(isCrouching: boolean, isSliding = false): number` → `isSliding ? PLAYER_PHYSICS.slidingEyeHeight : isCrouching ? PLAYER_PHYSICS.crouchingEyeHeight : PLAYER_PHYSICS.standingEyeHeight` (`0.95` / `1.06` / `1.62`).
   - `getPlayerAABB(x, y, z, isCrouching, isSliding = false): AABB` → `getPlayerHeight(isCrouching, isSliding)` kullanır.
   - `raycastPlayerBox(origin, dir, maxDist, playerPos, isCrouching, isSliding = false)` → alçak hitbox ile kesişir.
   - `classifyPlayerHitZone(hitY, playerBaseY, isCrouching, isSliding = false)` → `(isCrouching || isSliding) ? PLAYER_HIT_ZONES.crouching : PLAYER_HIT_ZONES.standing`.
   - `computeEffectiveSpreadRad(weapon, isCrouching, isGrounded = true, horizontalSpeed = 0, isAds = false, isSliding = false)` → `speedRatio = Math.min(1.15, safeSpeed / PLAYER_PHYSICS.walkSpeed)`; `isCrouching && !isSliding` iken `-25%` taban & hareket bonusu uygulanır, `isSliding` iken uygulanmaz. `generatePelletDirections` aynı `isSliding = false` parametresini iletir.
   - `evaluateSlideSpeed(slideRemainingSec: number, moveSpeedMultiplier = 1.0): number`:
     ```ts
     const r = Math.max(0, Math.min(1, slideRemainingSec / PLAYER_PHYSICS.slideDurationSec));
     const curve =
       PLAYER_PHYSICS.slideEndSpeed +
       (PLAYER_PHYSICS.slideStartSpeed - PLAYER_PHYSICS.slideEndSpeed) *
         r * (0.35 + 0.65 * r);
     const mult = Math.min(1.0, Number.isFinite(moveSpeedMultiplier) && moveSpeedMultiplier > 0 ? moveSpeedMultiplier : 1.0);
     return curve * mult;
     ```
2. **`stepSinglePhysicsTick` Deterministik Sırası:**
   - **Adım 0 — Sayaçlar & Bastırma:**
     - `slideCooldownRemaining = Math.max(0, state.slideCooldownRemaining - dt)`
     - `sprintSuppressRemaining = input.firing ? PLAYER_PHYSICS.fireSprintSuppressSec : Math.max(0, state.sprintSuppressRemaining - dt)`
   - **Adım 1 — İstek Vektörü (`wishX, wishZ`, `wishLen`):**
     - Mevcut `yaw`, `forward`, `strafe` ile hesaplanır (`wishLen > 1` ise normalize).
   - **Adım 2 — Aktif Kayma (`isSliding === true`) Kontrolü & İptaller:**
     - `slideElapsed = PLAYER_PHYSICS.slideDurationSec - slideRemainingSec`
     - **Slide-Jump (`input.jump && state.isGrounded`):** `canStandUp` ise kaymayı bitir (`isSliding = false`, `isCrouching = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`), zıpla (`vy = jumpVelocity`), yatay hızı `min(currentSlideSpeed, walkSpeed * 1.15 * speedMult)` yönünde bırak. `!canStandUp` ise zıplama engellenir, kayma sürer.
     - **C ile İptal (`input.slide && slideElapsed >= slideCancelGraceSec`):** kaymayı bitir (`isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`), `isCrouching = !canStandUp(...)`.
     - **Ctrl ile Çömelerek İptal (`input.crouch`):** kaymayı bitir (`isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`), `isCrouching = true`.
     - **Süre İlerlemesi (iptal edilmediyse):** `slideRemainingSec -= dt`. Eğer `slideRemainingSec <= 0` ise kayma normal biter (`isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`, `isCrouching = !canStandUp(...)`).
   - **Adım 3 — Çömelme & Otomatik Kalkma (Kayma aktif değilken):**
     - `wantsAutoStand = (input.sprint || (input.jump && state.isGrounded))`
     - Eğer `isCrouching` ve (`!input.crouch || wantsAutoStand`): `canStandUp(...)` ise `isCrouching = false`; değilse `isCrouching = true` kalır (alçak tavan zıplamayı da engeller!).
     - Değilse ve `input.crouch`: `isCrouching = true`.
   - **Adım 4 — Sprint & Slide Başlatma (Kayma aktif değilken):**
     - `effectiveAds = Boolean(input.ads)`
     - `sprintBlockedByCombat = effectiveAds || Boolean(input.firing) || sprintSuppressRemaining > 0`
     - `canSprint = state.isGrounded && !isCrouching && input.sprint && hasMoveInput && !sprintBlockedByCombat && !sprintExhausted && stamina > 0`
     - **Slide Başlatma (`input.slide === true`):**
       - Yalnızca `state.isGrounded && (state.isSprinting || canSprint) && !isCrouching && !sprintBlockedByCombat && slideCooldownRemaining <= 0 && stamina >= PLAYER_PHYSICS.slideStaminaCost && hasMoveInput` ise:
         - `isSliding = true`, `isSprinting = false`, `isCrouching = false`
         - `slideRemainingSec = PLAYER_PHYSICS.slideDurationSec` (`0.65`)
         - `slideDirX = wishX / wishLen`, `slideDirZ = wishZ / wishLen`
         - `stamina = Math.max(0, stamina - PLAYER_PHYSICS.slideStaminaCost)`
         - `staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec` (`0.8`)
         - Eğer `stamina <= 0` → `sprintExhausted = true`
     - Slide başlamadıysa: `isSprinting = canSprint`.
   - **Adım 5 — Stamina Güncelleme:**
     - Eğer `isSliding`: `staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec` (kayma süresince stamina dolmaz).
     - Else if `isSprinting`:
       - `stamina = Math.max(0, stamina - PLAYER_PHYSICS.staminaDrainPerSec * dt)`
       - `staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec`
       - Eğer `stamina <= 0` → `sprintExhausted = true`, `isSprinting = false`.
     - Else (yürüyüş / durma / çömelme / hava):
       - Eğer `staminaRegenDelayRemaining > 0`: `staminaRegenDelayRemaining = Math.max(0, staminaRegenDelayRemaining - dt)`
       - Else if `stamina < PLAYER_PHYSICS.maxStamina`:
         - `stamina = Math.min(PLAYER_PHYSICS.maxStamina, stamina + PLAYER_PHYSICS.staminaRegenPerSec * dt)`
         - Eğer `sprintExhausted && stamina >= PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold` → `sprintExhausted = false`.
   - **Adım 6 — Yatay Hız Hesabı:**
     - `isSliding`: `s = evaluateSlideSpeed(slideRemainingSec, speedMult)`, `vx = slideDirX * s`, `vz = slideDirZ * s` (ADS freni uygulanmaz).
     - `slideJumped`: `s = Math.min(prevSlideSpeed, PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slideJumpMaxSpeedMultiplier * speedMult)`, `vx = slideDirX * s`, `vz = slideDirZ * s`.
     - Normal: `baseSpeed = isCrouching ? crouchSpeed : isSprinting ? sprintSpeed : walkSpeed`; `adsMult = effectiveAds ? adsMoveSpeedMultiplier : 1.0`; `vx = wishX * baseSpeed * speedMult * adsMult`, `vz = wishZ * baseSpeed * speedMult * adsMult`.
   - **Adım 7 — AABB Çarpışma, Step-Up/Step-Down & Duvar/Boşluk Kesmesi:**
     - `height = getPlayerHeight(isCrouching, isSliding)`.
     - Alçak tavan altında zıplama engeli: `canJump = Boolean(input.jump && wasGrounded && !isCrouching)` (eğer çömelme sırasında `!canStandUp` yüzünden `isCrouching` kaldıysa zıplamaz).
     - Yatay çözüm sonrasında, eğer `isSliding` iken duvar çarpmasıyla gerçek hız `Math.hypot(x - prevX, z - prevZ) / dt < PLAYER_PHYSICS.slideWallAbortMinSpeed` düşerse → kayma erken biter (`isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`, `isCrouching = !canStandUp(x, y, z, colliders)`).
     - Dikey çözüm + step-down snap sonrasında, eğer `isSliding && !isGrounded` (yüksek kenardan boşluğa düştüyse) → kayma iptal (`isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0.8`).

### 2.4 Girdi Doğrulama (`shared/src/validation.ts`)

`sanitizePlayerInput(raw)` güncellenir:
- `sprint: input.sprint === true` *(artık `false`'a sabitlenmez!)*
- `walk: false` *(yavaş yürüme kaldırıldı)*
- `slide: input.slide === true`
- `firing: input.firing === true`
- `crouch: Boolean(input.crouch)`, `jump: Boolean(input.jump)`, `ads: input.ads === true` korunur.

---

## 3. Backend Görev Listesi (`backend/src/`)

### 3.1 `backend/src/match/MatchEngine.ts`
1. `InternalPlayer` içine yeni fizik durum alanlarını ekle: `isSprinting`, `isSliding`, `slideRemainingSec`, `slideCooldownRemaining`, `slideDirX`, `slideDirZ`, `sprintSuppressRemaining`.
2. **Spawn / Respawn / Deploy / Intro sıfırlaması:** Tüm yeni alanları temiz başlangıç değerlerine çek (`stamina = 100`, `sprintExhausted = false`, `staminaRegenDelayRemaining = 0`, `isSprinting = false`, `isSliding = false`, `slideRemainingSec = 0`, `slideCooldownRemaining = 0`, `slideDirX = 0`, `slideDirZ = 0`, `sprintSuppressRemaining = 0`).
3. **60 Hz Tick Döngüsü (`stepPlayerPhysics` çağrısı):**
   - `inputQueue` tüketiminde ve `idleState` dalında gerçek `player.stamina`, `player.sprintExhausted`, `player.staminaRegenDelayRemaining`, `player.isSprinting`, `player.isSliding`, `player.slideRemainingSec`, `player.slideCooldownRemaining`, `player.slideDirX`, `player.slideDirZ`, `player.sprintSuppressRemaining` değerlerini içeri ver ve dönen değerleri `player`'a geri yaz! (Artık `maxStamina`'ya sabitleme!)
   - `nextInput.sprint`, `nextInput.slide`, `nextInput.firing`, `effectiveAds` değerlerini aynen `stepPlayerPhysics`'e geçir.
   - `idleState` (kuyruk boşken) `slide: false`, `firing: false`, `sprint: false` geçirir; bu sayede paket gelmese bile stamina yenilenmesi, cooldown düşümü ve devam eden slide doğal biçimde sunucuda ilerler.
4. **Ateş / Bıçak / Bomba Sprint Kesme & Göz Yüksekliği:**
   - `handleShoot`, `handleMelee`, `handleThrowGrenade`:
     - Eylem onaylandığında `player.isSprinting = false;` ve `player.sprintSuppressRemaining = PLAYER_PHYSICS.fireSprintSuppressSec;` uygula. (**Dikkat:** `player.isSliding` değerine dokunma — kayarken ateş/bıçak/bomba serbesttir!)
     - Çıkış noktası: `y: shooter.y + getPlayerEyeHeight(shooter.isCrouching, shooter.isSliding)`.
     - `handleShoot` içinde `generatePelletDirections(..., shooter.isSliding)` geçir.
5. **Lag Compensation & Hitbox (`PlayerPoseRecord`):**
   - `PlayerPoseRecord` içine `isSliding: boolean` ekle (`recordHistoryFrame` ve `getRewoundPoses` interpolasyonunda taşı).
   - `raycastPlayerBox(..., pose.isCrouching, pose.isSliding)`, `classifyPlayerHitZone(..., pose.isCrouching, pose.isSliding)`, `handleMelee` hedef yüksekliği `getPlayerHeight(pose.isCrouching, pose.isSliding)` ve bomba çarpışma/hasar yüksekliği `getPlayerHeight(candidate.isCrouching, candidate.isSliding)` olarak güncelle.
6. **Snapshot Serileştirme:**
   - `PlayerNetState` içine `stamina: round3(p.stamina)`, `sprintExhausted: p.sprintExhausted`, `staminaRegenDelayRemaining: round3(p.staminaRegenDelayRemaining)`, `isSprinting: p.isSprinting`, `isSliding: p.isSliding`, `slideDirX: round3(p.slideDirX)`, `slideDirZ: round3(p.slideDirZ)`, `slideRemainingSec: round3(p.slideRemainingSec)`, `slideCooldownRemaining: round3(p.slideCooldownRemaining)`, `sprintSuppressRemaining: round3(p.sprintSuppressRemaining)` ekle.

### 3.2 `backend/src/bot/BotController.ts` (v1.9.0 Bot Sprint & Bot Slide AI)
1. **`BotPlayerView` Genişletmesi (Geriye Dönük Uyumlu — Opsiyonel Alanlar):**
   - `stamina?: number`, `sprintExhausted?: boolean`, `isSprinting?: boolean`, `isSliding?: boolean`, `slideCooldownRemaining?: number`, `sprintSuppressRemaining?: number` alanlarını ekle.
   - `MatchEngine` içindeki `InternalPlayer` bu alanların tamamını gerçek değerleriyle taşır; bağımsız birim test mock'ları eksik bıraksa bile `?? PLAYER_PHYSICS.maxStamina` / `?? false` / `?? 0` varsayılanlarıyla sorunsuz çalışır.
2. **`BotBrain` Yeni Durum Alanları:**
   - `wantsSprint: boolean`, `sprintDecisionHoldMs: number` (1.0–2.2 sn histerezis, 80 ms titremesini önler), `slideDecisionCooldownMs: number`, `lastDamagedAtMs: number`, `lastFireActionMs: number`.
   - `registerBot` ve `onBotRespawn` içinde tüm yeni alanları temiz sıfırla (`wantsSprint = false`, `sprintDecisionHoldMs = 0`, `slideDecisionCooldownMs = 600`, `lastDamagedAtMs = -Infinity`, `lastFireActionMs = -Infinity`).
   - `notifyDamage` içinde `brain.lastDamagedAtMs = nowMs` kaydet (`EVASIVE_DAMAGE` kayması ve ateş altı kaçış sprint'i için).
   - `tryCombatFire` ve bomba fırlatma başarılı olduğunda `brain.lastFireActionMs = nowMs` kaydet.
3. **Zorluk Bazlı Sprint Kararı (`evaluateBotSprint`):**
   - **Sprint Açma:**
     - `ctfRole === 'CARRIER'` (üsse kaçış yolu aktifken, rezerv yok, olasılık `Math.min(1, config.sprintTendency * 1.4)`).
     - `state === 'HEAL_RETREAT'` veya (`nowMs - brain.lastDamagedAtMs <= 1200 && bot.hp <= 60`) (rezerv yok, yüksek öncelikli kaçış).
     - CTF görev intikali (`DEFENDER_INTERCEPT` / `ESCORT` / `ATTACKER`, hedef `> 7.0 m`), yakın menzil kovalama (`shotgun`/`smg`/`knife` `dist > range.maxDist`) veya uzun mesafe `PATROL`/`INVESTIGATE` (kalan rota `>= 7.5 m`): `stamina > config.sprintStaminaReserve` iken `config.sprintTendency` olasılığıyla.
   - **Anlık Kesme (60 Hz):**
     - Ateş etmeye hazır (görüşte düşman + tepki süresi dolmuş + nişan hizalı + ateşlenebilir silah) veya `nowMs - brain.lastFireActionMs < PLAYER_PHYSICS.fireSprintSuppressSec * 1000` veya `(bot.sprintSuppressRemaining ?? 0) > 0` ise → **`sprint = false`**, `firing = willFireOrSuppressed`.
     - `move.ads === true`, `!bot.isGrounded`, `bot.sprintExhausted`, `bot.isSliding`, `brain.stuckRecoveryTimerMs > 0` veya hareket vektörü `0` ise → **`sprint = false`**.
4. **Zorluk Bazlı Taktik Slide Kararı (`evaluateBotSlide`):**
   - Ön koşullar: `bot.isGrounded && !bot.isSliding && !bot.sprintExhausted && (bot.isSprinting || move.sprint) && (bot.stamina ?? 100) >= PLAYER_PHYSICS.slideStaminaCost && (bot.slideCooldownRemaining ?? 0) <= 0 && brain.slideDecisionCooldownMs <= 0 && moveLen > 0.1`.
   - 3 tetikleyiciden biri aktif olmalı:
     1. **`CONTACT_PEEK`:** `visibleEnemy !== null`, `nowMs - brain.targetFirstSeenMs <= 260`, mesafe `4.5–18.0 m`, `!(bot.activeSlot === 'primary' && bot.weaponId === 'sniper')`.
     2. **`EVASIVE_DAMAGE`:** `nowMs - brain.lastDamagedAtMs <= 450` (hasar altında kaçış / CTF taşıyıcı kaçışı / yan strafe).
     3. **`GAP_CLOSE`:** `visibleEnemy !== null`, `bot.weaponId === 'shotgun' || bot.weaponId === 'smg' || bot.activeSlot === 'knife'`, mesafe `5.0–9.5 m`.
   - **Anti-Duvar Doğrulaması:** Kayma doğrultusunda `3.2 m` mesafede `this.navGrid.hasWalkableLineOfSight(bot.x, bot.z, bot.x + nx * 3.2, bot.z + nz * 3.2, bot.y, bot.y) === true` şartı aranır.
   - Zar (`this.rng() <= this.config.slideChance`):
     - Başarılıysa: 1 tick `slide: true` gönder, `brain.slideDecisionCooldownMs = this.config.slideDecisionCooldownMs`.
     - Başarısızsa: `brain.slideDecisionCooldownMs = 900` (her 80 ms'de tekrar zar atarak olasılığı şişirmeyi engeller).
   - Kayma aktifken (`bot.isSliding === true`): `sprint: false, slide: false` gönder; 360° dönerek `tryCombatFire` ile ateş etmeye devam edebilir.
5. **Alçak Duruş / Göz Yüksekliği Uyumu:**
   - `canSeeEnemy`, `computeAimAngles`, `isSafeGrenadeThrow` içinde kendi göz yüksekliği `getPlayerEyeHeight(bot.isCrouching, Boolean(bot.isSliding))` olarak güncellenir.
   - Hedef gövde/kafa yüksekliği `const enemyLow = enemy.isCrouching || Boolean(enemy.isSliding)` ile hesaplanır (`chestY = enemyLow ? 0.65 : 1.05`, `headY = enemyLow ? 1.02 : 1.52`).
6. **`enqueueInput` Çağrısı:**
   - `sprint: move.sprint`, `walk: false`, `slide: move.slide`, `firing: move.firing`, `ads: move.ads`, `crouch: false`, `jump: false` şeklinde gerçek karar çıktılarını sunucu fiziğine iletir (tüm hız/stamina/cooldown sınırları `stepPlayerPhysics` tarafından otoriter biçimde uygulanır).

### 3.3 Backend Testleri (`backend/src/__tests__/`)
- Eski sabitleri (`5.5`, `3.85`, `3.0`, `0.72`, `1.08`, `1.12`) kontrol eden mevcut testleri yeni değerlerle güncelle.
- Yeni v1.9.0 test senaryoları ekle:
  - Normal yürüme `4.95 m/s`, çömelme `2.80 m/s`, silah çarpanları (`SMG 1.10`, `Sniper 0.75`, `Pistol 1.15`, `Knife 1.20`, `CTF 0.90`).
  - Omnimovement Sprint (`6.1875 m/s` ileri/geri/yan/çapraz), 4.0 sn tükenme (`100 -> 0`), `exhausted` kilidi, `0.8 sn` gecikme + `%20` toparlanma eşiği, 4.0 sn tam dolum.
  - Ateş & ADS sprint'i anında keser; kaymayı kesmez.
  - Çömelme sırasında `Shift` ve `Space` (`canStandUp` true/false durumları).
  - Omnimovement Slide: yalnızca yerde+sprintte tetiklenir; 20 stamina tüketir; 0.65 sn `8.0 -> 2.5 m/s` eğrisi; yön kilidi + 360° yaw; bitişte `canStandUp` kontrolü; `Space` Slide-Jump; `C` Slide-Cancel; `0.8 sn` anti-spam cooldown; duvar/boşluk erken kesimi; alçak `1.25 m` hitbox + `0.95 m` göz yüksekliği.
  - **Bot Sprint & Bot Slide (`bot-system.test.ts`):**
    - `BOT_DIFFICULTY_CONFIG` sıralaması (`hard.sprintTendency > medium > easy`, `hard.slideChance > medium > easy`, `easy.slideDecisionCooldownMs > medium > hard`, `easy.sprintStaminaReserve > medium > hard`).
    - Uzun mesafe intikal / CTF bayrak taşımada bot sprint açar, stamina `stepPlayerPhysics` kurallarıyla düşer ve `sprintExhausted` olduğunda bot da `%20` dolana kadar tekrar koşamaz (sıfır avantaj doğrulaması).
    - Bot ateş etmeye geçtiğinde veya ADS açtığında sprint anında kesilir.
    - Temas anında / hasar altında `hard` bot engelsiz hatta taktik slide tetikler, `20` stamina düşer, `0.8 sn` cooldown + `slideDecisionCooldownMs` boyunca tekrar kaymaz ve kayma sırasında `1.25 m` alçak hitbox + `isSliding: true` snapshot'a yansır.
    - Önünde yakın duvar bulunan bot (`< 3.2 m` engel) duvara karşı slide tetiklemez.

---

## 4. Frontend Görev Listesi (`frontend/src/`)

### 4.1 `frontend/src/game/equipment.ts`
- Yeni sabitler: `SPRINT_FOV_BONUS_DEG = 3`, `SLIDE_FOV_BONUS_DEG = 5`, `SLIDE_CAMERA_ROLL_RAD = (7 * Math.PI) / 180`.
- `WalkCameraBobStance = 'walk' | 'sprint' | 'crouch' | 'slide'` (`slowWalk` kaldırılır).
- `WALK_CAMERA_BOB_AMPLITUDES` içine `sprint` (`0.032 / 0.017 / 0.0085 / 0.0042`) ve `slide` (`0 / 0 / 0 / 0`) ekle; `evaluateWalkCameraBob` referans hızlarını (`4.95`, `6.1875`, `2.80`) güncelle.
- `shouldPlayFootstep(stance, isGrounded, horizSpeed)`: `'walk' || 'sprint'` iken `true`; `'crouch'` ve `'slide'` iken daima `false`.
- `resolveDesktopCrouchInput(crouchToggled: boolean)`: artık yalnızca toggle (`Ctrl`).
- Saf yardımcılar ekle (birim test için):
  - `computeSlideCameraRollRad(yaw, slideDirX, slideDirZ, adsBlend, reducedMotion): number`
  - `resolveGrenadeToggleSlot(activeSlot, previousNonGrenadeSlot, grenades, gameMode): { nextSlot: EquipmentSlot | null; nextPreviousSlot: EquipmentSlot }`
  - `computeDynamicTargetFovDeg(adsEligible, activeZoomFactor, isSprinting, isSliding, reducedMotion): number`
- `computeCrosshairMoveSpreadPx`: `isSliding` parametresiyle uyumlu (yeni `walkSpeed = 4.95`).

### 4.2 `frontend/src/game/PredictionController.ts`
- `reconcile(serverPlayer)` içinde tüm stamina/slide/suppress alanlarını sunucudan okuyarak sıfır kaymalı replay yap.
- `RemotePoseSample` & `InterpolatedRemotePose` içine `isSprinting: boolean`, `isSliding: boolean`, `slideDirX: number`, `slideDirZ: number` ekle.

### 4.3 `frontend/src/game/GameEngine.ts`
- **`HudTelemetry` güncellemesi:** `isSlowWalking` yerine:
  - `isSprinting: boolean`
  - `isSliding: boolean`
  - `stamina: number`
  - `maxStamina: number`
  - `sprintExhausted: boolean`
  - `slideCooldownRemaining: number`
- **Klavye Kontrolleri (`onKeyDown` / `readMoveInput`):**
  - `ControlLeft` / `ControlRight` (`!e.repeat`): `this.crouchToggled = !this.crouchToggled` (tek çömelme tuşu — toggle).
  - `KeyC` (`!e.repeat`): `this.slidePressQueued = true` (bir sonraki 60 Hz fizik adımında tüketilir ve `false` olur; yüksek FPS ekranlarda tuş kaybı/çift tetikleme olmaz).
  - `KeyG` (`!e.repeat`): Hem Poligon hem Çok Oyunculu Standart modda `resolveGrenadeToggleSlot` ile bomba ele al / önceki slota dön (`this.previousNonGrenadeSlot`). Mevcut `1-4`, Poligon `1-7`, `Scroll` korunur (ve bombaya geçerken `previousNonGrenadeSlot` güncellenir).
  - `ShiftLeft` / `ShiftRight`: `sprint: true`.
  - **Crouch Toggle Otomatik Senkronu:** Fizik adımından sonra `st.isCrouching === false && (move.sprint || move.jump)` durumunda `this.crouchToggled = false` (ve tablette `onAutoStandUp` callback veya HUD üzerinden `tabletCrouching = false`) senkronlanır.
  - **Ateş/Bıçak/Bomba Sprint Bastırma:** `tryPrimaryAction` başarılı olduğunda (ateş/melee/grenade) `this.localFireSprintSuppressSec = PLAYER_PHYSICS.fireSprintSuppressSec` set et ve `firing: wantFire || this.localFireSprintSuppressSec > 0` ilet.
- **1P Kamera, FOV, Roll & Ses:**
  - Göz yüksekliği: `getPlayerEyeHeight(st.isCrouching, st.isSliding)` (`0.95 m` kaymada hızlı geçiş `18 rad/s`).
  - Dinamik FOV: `computeDynamicTargetFovDeg(...)` (`75°` normal, `78°` sprint, `80°` slide, ADS override, `reducedMotion` 0°).
  - Kayma kamera roll'u: `smoothSlideRoll` hedefi `computeSlideCameraRollRad(...)`, `camera.rotation.z = this.camBobRoll + this.smoothSlideRoll + shakeRoll`.
  - Ayak sesleri: `walk` (`2.00 m` stride), `sprint` (`1.82 m` stride, `playFootstep('sprint', ...)`), `crouch` sessiz; uzak oyuncular da `tmpPose.isSprinting` iken `28 m` menzilde sprint adım sesi ve `tmpPose.isSliding` başlangıcında `24 m` menzilde kayma sürtünme sesi çalar!
  - Yerel kayma sesi: `!prevLocalSliding && st.isSliding` anında `audio.playSlideStart(surface)`, `prevLocalSliding && !st.isSliding` anında (iptal veya bitiş) `audio.stopSlide()`.
- **Tablet Köprü Metotları:**
  - `setTouchMove(forward, strafe, sprint)`: `this.touchSprint = sprint` aktif et!
  - `triggerTouchSlide()`: `this.slidePressQueued = true` (koşarken slide başlatır, kayarken slide-cancel yapar).

### 4.4 `frontend/src/game/WeaponModels.ts`
- `ViewmodelController.update(...)` imzasında `isSlowWalking` yerine `isSprinting: boolean, isSliding: boolean` al.
- Sprint taşıma eğimi (`sprintBlend`, ateş/ADS'de `26 rad/s` hızlı çıkış) ve Slide taktik yatık tutuşu (`slideBlend * (1 - adsBlend)`) uygula; `bobPhase` frekanslarını güncelle (`crouch 5.2 / walk 8.6 / sprint 11.8 / slide 0`).

### 4.5 `frontend/src/game/AudioEngine.ts`
- `playFootstep(stance: 'walk' | 'sprint' | 'crouch', spatial?)`:
  - `crouch` → `0` ses (AudioContext bile oluşturmaz).
  - `sprint` → `walk`'a göre `1.32×` kazanç, `1.08×` playbackRate / perde, `defaultMaxDistance: 28` (`walk`: `22`).
- `playSlideStart(surface: SurfaceMaterial, spatial?)` & `stopSlide()`:
  - Yerel ve uzak oyuncular için zemin duyarlı (`tile` / `asphalt` / `metal`) çok katmanlı Web Audio sürtünme sentezi + yerel hafif rüzgâr katmanı.
  - `stopSlide()` aktif yerel sürtünme kaynağını `60 ms` içinde yumuşak fade-out ile keser (`dispose()` içinde de temizlenir).

### 4.6 `frontend/src/game/CharacterRig.ts`
- `CharacterRigPoseInput` içine `isSprinting?: boolean`, `isSliding?: boolean`, `slideDirX?: number`, `slideDirZ?: number` ekle.
- `slideBlend` (`90 ms` giriş / `120 ms` çıkış) ile BO7 3P Slide pozu uygula (`pelvisY = 0.34`, `upperRotX = +0.48`, sağ bacak uzatılmış / sol diz bükülü, omnimovement alt gövde yaw telafisi, nameplate `1.45 m`, boy `<= 1.25 m`).
- `isSprinting` iken hız referansı `4.95 m/s` üzerinden canlı sprint koşu döngüsü (`-0.16 rad` öne eğim, daha enerjik adım/bandana/bayrak).

### 4.7 HUD, Modal, Tablet & Stiller
- `frontend/src/styles/tokens.css`: `--hud-stamina-*` tokenlarını ekle (`SPEC §5.1`).
- `frontend/src/styles/global.css`: `.hud-stamina-*` stilleri (`%20` eşik çentiği, durum renkleri, exhausted nabız + `prefers-reduced-motion: reduce`), tablet yerleşimi (`.hud-layer.is-tablet .hud-vitals-cluster` `bottom: 16px`, `.touch-joystick` `bottom: 158px`), `.touch-joystick.is-sprinting` / `.is-exhausted`, `.touch-btn.is-slide-ready` / `.is-sliding`.
- `frontend/src/components/MatchHud.tsx`:
  - `.hud-vitals-cluster` altına erişilebilir (`role="progressbar"`) piksel Stamina barını ekle (`KAYMA` / `YORGUN` etiketleri + `%20` tick + 100% idle auto-dim).
  - Bomba slot etiketlerini `[4/G]` (MP) ve `[7/G]` (Poligon üst bar + sağ alt şerit) olarak güncelle.
- `frontend/src/components/HowToPlayModal.tsx`: `SPEC §5.3` tablosuna birebir uyarak kontrol listesini ve alt kısayol şeridini güncelle.
- `frontend/src/components/TabletTouchControls.tsx`:
  - `JOYSTICK_SPRINT_THRESHOLD = 0.85` (360° tam dışa itişte `sprint: true` + `KOŞ`/`YORGUN` halka geri bildirimi).
  - Yeni props: `isSprinting`, `isSliding`, `canSlide`, `sprintExhausted`, `onTriggerSlide`.
  - Bağlamsal `Eğil` ↔ `KAY` ↔ `KALK` butonu (`SPEC §8.2`).
- `frontend/src/components/GameView.tsx`:
  - `createInitialHud` yeni stamina/sprint/slide alanlarını başlatır.
  - Pointer-Lock alt ipucu metinlerini `SPEC §5.3`'e göre günceller.
  - `TabletTouchControls`'a yeni prop'ları bağlar; `hud.isCrouching` `false`'a düştüğünde (Sprint/Space ile otomatik kalkma) `tabletCrouching` durumunu senkronlar.

### 4.8 Frontend Testleri (`frontend/src/game/__tests__/frontend.test.ts`)
- Eski `5.5` / `slowWalk` / `0.72` / `C` eğilme testlerini v1.9.0 kurallarına göre güncelle.
- Yeni birim testler ekle:
  - `LocalPredictionController` Sprint + Stamina + Slide + Slide-Cancel sunucu mutabakatı.
  - `evaluateWalkCameraBob` (`sprint > walk > crouch`, `slide = 0`), `computeSlideCameraRollRad` (`±7°` & `reducedMotion = 0`), `computeDynamicTargetFovDeg` (`75 / 78 / 80` & ADS önceliği & `reducedMotion`).
  - `shouldPlayFootstep` (`walk`/`sprint` = `true`, `crouch`/`slide` = `false`) ve `AudioEngine.playFootstep` / `playSlideStart` / `stopSlide`.
  - `resolveGrenadeToggleSlot` (`G` ile al / önceki slota dön / stok 0 no-op / kısıtlı mod no-op).
  - `CharacterRig` 3P slide pozu (pelvis `0.34 m`, arkaya yatık gövde `+0.48`, boy `<= 1.25 m`).

---

## 5. QA Kabul Kriterleri (v1.9.0)

| # | Alan | Doğrulama Kriteri |
|---|---|---|
| AC-01 | **Temel Hızlar & Çarpanlar** | Yürüme `4.95 m/s`, çömelme `2.80 m/s`, sprint `6.1875 m/s`; SMG `1.10x`, Sniper `0.75x`, Bıçak `1.20x`, Tabanca `1.15x`, Rifle/Shotgun/Grenade `1.00x`, CTF bayrak `×0.90` hem sunucu hem istemcide birebir eşleşir. |
| AC-02 | **Omnimovement Sprint & Stamina** | `Shift` ile ileri/geri/yan/çapraz koşulur; 4.0 sn'de stamina `100 → 0` biter ve `YORGUN` olur; bırakınca `0.8 sn` gecikme sonrası `25/sn` dolar; `%20` eşiğine kadar tekrar koşulamaz. |
| AC-03 | **Ateş & ADS Sprint Kesmesi** | Koşarken Sol Tık (ateş/bıçak/bomba) veya Sağ Tık (ADS) basıldığında koşma anında kesilir ve atış/ADS gecikmesiz çalışır. |
| AC-04 | **Ctrl Toggle Çömelme & Otomatik Kalkma** | `C` çömelme yapmaz; `Ctrl` tek başına toggle çömelme yapar. Çömelmişken `Shift` veya `Space` basıldığında üst açıksa otomatik ayağa kalkar; tavan alçaksa çömelmiş kalır. |
| AC-05 | **BO7 Omnimovement Slide** | Yalnızca yerdeyken ve hızlı koşarken `C` ile tetiklenir (normal yürürken/dururken/havada no-op). Her yöne ~`0.65 sn`, `8.0 → 2.5 m/s` kayar; kamera 360° serbest, hip-fire ve ADS serbesttir. |
| AC-06 | **Slide-Cancel & Anti-Spam** | Kayarken `Space` ile Slide-Jump, `C` ile ayağa kalkarak iptal, bitişte `canStandUp` ile otomatik kalkma (alçak tavanda çömelme). Başlangıçta `20` stamina düşer, bitiş/iptal sonrası `0.8 sn` cooldown boyunca tekrar kayılamaz. |
| AC-07 | **1P His, 3P Poz & Hitbox** | 1P kaymada göz `0.95 m`, `~7°` yönlü kamera roll, `+5°` FOV (`reducedMotion`'da 0), zemin uyumlu sürtünme sesi (cancel'da kesilir). 3P'de arkaya yatık/diz bükülü poz görünür ve alçak `1.25 m` hitbox ile vuruş tespiti birebir örtüşür. |
| AC-08 | **Ayak Sesleri** | Çömelme tek sessiz harekettir (`0` ses); sprint ayak sesleri normal yürümeye göre daha sık, daha belirgin ve daha uzun menzillidir (`28 m`). |
| AC-09 | **G ile Bomba Ele Alma** | Standart modda ve Poligon'da stok `> 0` iken `G` bombayı ele alır, tekrar `G` önceki slota döner; `4`/`7` ve `Scroll` korunur; kısıtlı modda ve stok `0`'da no-op; HUD `[4/G]` / `[7/G]` ve Nasıl Oynanır günceldir. |
| AC-10 | **HUD Stamina & Tablet 1024×768** | Stamina barı tüm durumlarda (Normal / Sprint / Kayma / Düşük / Yorgun + `%20` çentik) doğru çalışır; tablette joystick `%85+` sprint ve bağlamsal `Eğil ↔ KAY ↔ KALK` butonu 0 px çakışmayla çalışır. |
| AC-11 | **Bot Sprint & Bot Slide** | Botlar oyuncularla birebir aynı paylaşımlı fizik, stamina (`4 sn` / `4 sn` / `%20`), `20` slide maliyeti ve `0.8 sn` cooldown'a tabidir (ekstra hız/stamina avantajı yok); `easy / medium / hard` zorluğa göre artan sprint ve taktik slide davranışı gösterir, ateş/ADS'de sprint'i keser, duvara karşı kaymaz ve 3P slide pozu + sürtünme sesiyle görünür. |
| AC-12 | **Poligon & Derleme** | Poligon'da tüm mekanikler birebir çalışır; `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer. |
