# breakshooter v0.7 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından istenen `v0.7` ana sayfa çevrimiçi oyuncu sayacı (Breakball ile uyumlu), `C` eğilme tuşunun aç/kapa (`toggle`) olması, silah hasar/şarjör/menzil dengesi iyileştirmeleri, mermi isabetinde köşe kırmızı efektinin belirginleştirilmesi, maç sonu takım tablolarının yan yana ayrılması ve her doğuşta tek seferlik pixel-art can yenileme iğnesi (`E`, `+30 HP`, kısa animasyon + HUD) özellikleri için **Tasarımcı -> Backend -> Frontend -> QA/Reviewer -> Release/DevOps** ekiplerinin tek doğruluk kaynağıdır.

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.7'`
- **Paket Sürümleri (`package.json`)**: `0.7.0` (`root`, `shared`, `backend`, `frontend`)
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **İş Akışı**: Tam ekip akışı geçerlidir (**Tasarımcı + Backend -> Frontend -> QA/Reviewer PASS -> Release/DevOps**). *(v0.6'daki QA muafiyeti yalnızca o sürüm içindi; v0.7'de bağımsız QA incelemesi zorunludur.)*
- **Korunan Canlı Güvenlik ve Özellikler**: `TRUST_PROXY=1`, `CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip`, sıkı `CORS_ORIGIN` allowlist, IP bazlı oda şifre limiti, `v0.6` el bombası her doğuşta `1` adet yenilenme ve artırılmış menzil (`21.0 m/s`, `3.6 m/s` dikey destek), silah kartlarında `/sn` olmaması ve `"Yakın-Orta · Çok Seri"` / `"Maç içinde yalnızca ölüm ekranında değiştirilebilir"` metinleri, `Shift` ile `-%30` yavaş yürüme (stamina çubuğu yok), yürüyüş kamera salınımı, genişletilmiş hedef artıları, silah bazlı ADS (`1.10x/1.15x/1.20x/1.25x`) & `-%20` hareket hızı, `3 sn` doğuş koruması, 1P/3P ölüm düşüşü, keskin pixel-art skor tabelaları ve MVP kartı korunur.

---

## 1. Ana Sayfada Canlı Çevrimiçi Oyuncu Sayacı (Breakball Tarzı) (#1)

### 1.1 Protokol Sözleşmesi (`shared/src/protocol.ts`)
- `ServerToClientEvents` içine yeni olay eklenir:
  - `'presence:updated': (payload: { onlineCount: number }) => void;`
- `ClientToServerEvents['net:ping']` ack yanıtına geriye dönük uyumlu isteğe bağlı alan eklenir:
  - `ack: (res: { sentAt: number; serverTimeMs: number; onlineCount?: number }) => void;`

### 1.2 Sunucu Uygulaması (`backend/src/server.ts`)
- Breakball sunucusuyla birebir aynı güvenli sayaç mantığı uygulanır:
  - `getOnlineCount(excludeSocketId?: string): number`: `io.sockets.sockets.size` değerini döndürür; `disconnect` sırasında ayrılan soket hâlâ haritada yer alıyorsa `Math.max(0, sockets.size - 1)` ile doğru düşüşü hesaplar.
  - `broadcastPresence(excludeSocketId?: string): void`: `io.emit('presence:updated', { onlineCount: getOnlineCount(excludeSocketId) })`.
- `io.on('connection', socket => ...)`: ilk `rooms:update` sonrasında hemen `broadcastPresence()` yayınlanır (yeni bağlanan dahil tüm bağlı istemciler güncel sayıyı alır).
- `socket.on('net:ping', ...)`: ack içinde `onlineCount: getOnlineCount()` döndürülür (ek senkronizasyon güvencesi).
- `socket.on('disconnect', ...)`: `broadcastPresence(socket.id)` çağrılır.
- `/health` uç noktasındaki `connectedClients` alanı korunur.

### 1.3 İstemci & Ana Sayfa Üst Çubuğu (`frontend/src/context/SocketContext.tsx`, `HomePage.tsx`, `Icons.tsx`, `global.css`)
- `SocketContext` yeni `onlineCount: number | null` değerini dışa aktarır:
  - `'presence:updated'` olayında `typeof payload?.onlineCount === 'number'` kontrolüyle günceller.
  - `'net:ping'` ack yanıtında `typeof res?.onlineCount === 'number'` ise günceller.
  - `'disconnect'` ve `'connect_error'` olaylarında `null` olarak sıfırlar.
- `Icons.tsx` içine iki kişilik `UsersIcon` eklenir.
- `HomePage.tsx` üst çubuk (`.top-header-right`) içinde `Bağlı · X ms` rozetinin hemen sağına (ses kapatma butonunun soluna) yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken rozet eklenir:
  - Sınıf: `badge badge-online tabular-nums`
  - İçerik: `<UsersIcon size={12} className="badge-online-icon" />` + `{onlineCount} çevrimiçi`
  - Erişilebilirlik: `title="Şu an {onlineCount} çevrimiçi oyuncu"` ve `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`.
- `global.css`: `.badge-online` (`background: var(--bg-interactive); color: var(--text-primary); border: 1px solid var(--border-default);`) ve `.badge-online-icon` (`color: var(--accent-text); flex-shrink: 0;`). `390×844` telefon genişliğinde üst çubukta 0 px yatay taşma sağlanır.

---

## 2. Eğilme Tuşu `C` — Basılı Tutma (Hold) Yerine Aç/Kapa (Toggle) (#2)

### 2.1 Masaüstü Giriş Davranışı (`frontend/src/game/GameEngine.ts`, `frontend/src/game/equipment.ts`)
- `KeyC` tuşu basıldığında (`!e.repeat`, kontrol aktif, `inputBlocked === false`, izleyici değil ve `deathFallActive === false`):
  - `this.crouchToggled = !this.crouchToggled` olarak durumu tersine çevirir.
  - `KeyC` bırakıldığında (`keyup`) eğilme kapanmaz; oyuncu tekrar `C` tuşuna basana kadar eğilmiş kalır.
- `ControlLeft` / `ControlRight` (`Ctrl`) tuşları basılı tutarak eğilme (`hold`) yedeği olarak korunur.
- Saf yardımcı fonksiyon (`equipment.ts`):
  - `resolveDesktopCrouchInput(crouchToggled: boolean, ctrlHeld: boolean): boolean` -> `return crouchToggled || ctrlHeld;`
- **Durum Sıfırlama Güvenliği** (`crouchToggled = false`):
  - Ölüm (`startLocalDeathFall` veya canlıdan ölüye geçiş), yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer lock çıkışı (`!locked`), pencere odak kaybı (`blur`) ve `setTouchMode(true)` anlarında `crouchToggled = false` yapılır; böylece karakterin gerçek duruşu ile toggle durumu asla senkrondan çıkmaz.
- Alçak engel altında `C` ile kapatıldığında `shared/src/physics.ts` içindeki `canStandUp` kontrolü üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır (mevcut sunucu-otoriter fizik korunur).
- Tablet dokunmatik katmandaki `Eğil` butonu zaten toggle çalışır; regresyonsuz korunur.

### 2.2 Kontrol Metinleri
- `HowToPlayCard.tsx`: `Eğil` öğesi `<kbd>C</kbd>` / `<kbd>Ctrl</kbd>` ve alt notu `C aç/kapa · Ctrl basılı tut` olarak güncellenir.
- `GameView.tsx` pointer-lock ipucu metnine `C eğil (aç/kapa)` ve `E can iğnesi (+30 HP)` eklenir.

---

## 3. Silah Dengesi İyileştirmeleri (#3)

Ortak kaynak `shared/src/constants.ts` içindeki değerler aşağıdaki tabloya göre güncellenir (hem sunucu hem Poligon hem de `WeaponCardGrid` kartları bu sabitlerden beslenir):

| Silah | ID | Kafa (`head`) | Üst Gövde (`upper`) | Alt Gövde (`lower`) | `damagePerPellet` | Ana Şarjör | Yedek Şarjör | Etkili Menzil / Dağılım Değişikliği |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Sarsılmaz MPT-76** | `rifle` | **`19`** *(eski: 18)* | **`14`** *(eski: 13)* | **`11`** *(eski: 10)* | **`14`** *(eski: 13)* | `30` | **`120`** *(eski: 90)* | Korunur (`30–55 m`, `min 0.85`, `9.5/sn`) |
| **M11 UZI** | `smg` | **`16`** *(eski: 15)* | **`12`** *(eski: 10)* | **`11`** *(eski: 8)* | **`12`** *(eski: 10)* | `32` | **`160`** *(eski: 96)* | Korunur (`16–34 m`, `min 0.75`, `11.4/sn`) |
| **Tisaş M1911** | `pistol` | **`16`** *(eski: 18)* | **`12`** *(eski: 12)* | **`10`** *(eski: 8)* | **`12`** *(eski: 12)* | `7` | `14` | Korunur (`18–42 m`, `min 0.72`, `4.5/sn`) |
| **Beretta Superpoze** | `shotgun` | *(bölgesiz)* | *(bölgesiz)* | *(bölgesiz)* | `10` (`8×10`) | **`6`** *(eski: 4)* | **`30`** *(eski: 24)* | `falloffStartMeters: 7 -> 10`, `falloffEndMeters: 18 -> 23`, `minDamageRatio: 0.30 -> 0.35`, `baseSpreadRad: 0.065 -> 0.058` |

### 3.1 Beretta Superpoze 6'lı Şarjör & Menzil Uyum Notları
- **Etkili menzil hesabı (`Beretta Superpoze`)**:
  - `0–10 m`: tam `10` hasar/saçma (eski: `0–7 m`).
  - `14 m`: `8` hasar/saçma (eski: `6`).
  - `18 m`: `6` hasar/saçma (eski: `3`).
  - `23 m+`: `4` hasar/saçma (`minDamageRatio: 0.35`; uzak mesafede hâlâ düşük hasar, keskin nişancıya dönüşmez).
  - `baseSpreadRad: 0.058` (`-%10.8` hafifçe toparlanmış saçma konisi; yakın-orta geçişte menzil hissi somutlaşır).
- **Şarjör doldurma ses ve fişek animasyonu uyumu**:
  - `WeaponModels.ts` (`reloadShellCount`) ve `AudioEngine.ts` (`playReload` shotgun) içindeki `Math.min(4, ...)` sınırı `WEAPONS.shotgun.magazineSize` (`6`) değerine güncellenir; böylece 1–6 eksik fişeğin tamamı animasyon ve ses zaman çizelgesinde tutarlı oynatılır.

---

## 4. Mermi İsabetinde Köşe Kırmızı Efektinin Belirginleştirilmesi (#4)

Oyuncu hasar aldığında ekranın 4 köşesinde beliren kırmızı vinyet (`.damage-corner-vignette`), orta nişangah bölgesi `%100` şeffaf kalacak biçimde belirginleştirilir:

- **`frontend/src/styles/tokens.css`**:
  - `--hud-damage-corner: rgba(232, 42, 36, 0.94);` *(eski: `rgba(218, 70, 62, 0.78)`)*
  - `--hud-damage-corner-mid: rgba(196, 26, 22, 0.56);` *(eski: `rgba(184, 34, 28, 0.34)`)*
  - `--hud-damage-edge-glow: rgba(218, 36, 30, 0.44);` *(yeni kenar derinliği tokenı)*
- **`frontend/src/styles/global.css`**:
  - `.damage-corner-vignette`: 4 köşe elipsleri `38% 38%` -> **`48% 48%`** olarak genişletilir (`0%`, `var(--hud-damage-corner-mid) 54%`, `transparent 82%`) ve kenar derinliği için `box-shadow: inset 0 0 68px var(--hud-damage-edge-glow);` eklenir (merkez alan tamamen şeffaf kalır).
  - `.damage-corner-critical` (`<= 30 HP`): nefes opaklığı `0.16..0.36` -> `0.20..0.44` ve köşe elipsleri `36% 36%` olarak dengelenir.
- **`frontend/src/game/equipment.ts`**:
  - `computeDamageCornerPeak(damage)`:
    - `damage <= 0` -> `0.58`
    - `Math.max(0.58, Math.min(1.0, 0.52 + (damage / 45) * 0.48))`
    - *(Örnek: `11 HP` vuruş `0.637`, `14 HP` `0.669`, `19 HP` `0.723`, `30 HP` `0.840`, `45+ HP` `1.000` — düşük tek mermi isabetlerinde dahi köşeler net seçilir.)*
  - `computeDamageCornerDecaySec(damage)`:
    - `damage >= 50` -> `0.68` sn *(eski: `0.56`)*
    - `damage >= 24` -> `0.56` sn *(eski: `0.46`)*
    - `< 24` -> `0.46` sn *(eski: `0.36`)*

---

## 5. Maç Sonu Ekranında Takım Tablolarının Yan Yana Ayrılması (#5)

- **Bileşen (`frontend/src/components/MatchEndOverlay.tsx`) ve Stiller (`frontend/src/styles/global.css`)**:
  - Üstteki **Kazanan Takım + Piksel Skor Şeridi** ve **Altın Piksel MAÇIN MVP'Sİ Kartı** korunur.
  - Altındaki tek birleşik genel sıralama tablosu kaldırılarak yerine **iki takım için ayrı, yan yana keskin pixel-art takım panelleri** (`.match-end-teams`) konur:
    - **Sol Panel (`KIRMIZI TAKIM`)**: Kırmızı üst piksel şerit (`--team-red`), kırmızı takım piksel rozeti, toplam kırmızı skor (`ended.scoreRed`), kazanan Kırmızı ise `KAZANAN` mini piksel etiketi; yalnızca `team === 'red'` oyuncuları (backend'in deterministik sıralamasını koruyarak `01`, `02`, ... takım içi sıra numarasıyla).
    - **Sağ Panel (`MAVİ TAKIM`)**: Mavi üst piksel şerit (`--team-blue`), mavi takım piksel rozeti, toplam mavi skor (`ended.scoreBlue`), kazanan Mavi ise `KAZANAN` mini piksel etiketi; yalnızca `team === 'blue'` oyuncuları.
  - Her iki takım tablosundaki 7 sütun (takım zaten panel başlığında yer aldığı için tekrarlanan `Takım` sütunu yoktur):
    - `#` (`--font-pixel` Silkscreen sıra numarası, `01`, `02`...)
    - `Oyuncu` (MVP mini rozeti + Host tacı + kullanıcı adı + `(Sen)`)
    - `Öld.` (Kills)
    - `Ölm.` (Deaths)
    - `K/D`
    - `Hasar`
    - `Ping`
  - Bir takımda oyuncu kalmadıysa (ör. rakip tamamen çıktıysa) tablo gövdesinde tek satırlık `"Oyuncu yok"` metni gösterilir; iki panelin görsel dengesi bozulmaz.
  - `.modal-card.match-end` masaüstü maksimum genişliği `740px` -> **`960px`** (`width: min(960px, calc(100vw - 24px))`) yapılır.
  - **Responsive yerleşim**:
    - Masaüstü (`1280×800`) ve tablet (`1024×768`, `>= 768px`): `grid-template-columns: repeat(2, minmax(0, 1fr))` ile yan yana iki takım tablosu, 0 px yatay taşma.
    - Telefon (`390×844`, `< 768px`): `grid-template-columns: 1fr` ile üst üste düzenli istiflenir, 0 px yatay taşma.
  - Backend `MatchEndedEvent` sözleşmesi bozulmadan korunur; tüm oyuncuların `stats` listesi ve `mvp` bilgisi aynen gelir.

---

## 6. Her Doğuşta Tek Seferlik Can Yenileme İğnesi (`E`, `+30 HP`) (#6)

### 6.1 Ortak Sabitler, Tipler ve Protokol (`shared/`)
- **`shared/src/types.ts`**:
  - Yeni arayüzler:
    ```ts
    export interface HealInjectorConfig {
      id: 'heal_injector';
      name: string;
      shortName: string;
      maxCarry: number;
      refillOnRespawn: boolean;
      healAmount: number;
      useDurationMs: number;
      poligonResetDelayMs: number;
    }

    export interface MatchHealEvent {
      playerId: string;
      team: TeamId;
      phase: 'start' | 'complete';
      healAmount?: number;
      newHp?: number;
    }
    ```
  - `PlayerNetState` içine eklenen alanlar:
    - `healCharges: number;` (`0` veya `1`)
    - `isHealing: boolean;`
    - `healRemainingMs: number;`
- **`shared/src/constants.ts`**:
  - Yeni sabit:
    ```ts
    export const HEAL_INJECTOR_CONFIG: Readonly<HealInjectorConfig> = {
      id: 'heal_injector',
      name: 'Can İğnesi',
      shortName: 'İğne',
      maxCarry: 1,
      refillOnRespawn: true,
      healAmount: 30,
      useDurationMs: 600,
      poligonResetDelayMs: 2000,
    } as const;
    ```
  - `RATE_LIMITS` içine: `healMaxPerSecond: 4`, `healBurst: 3`.
- **`shared/src/protocol.ts`**:
  - `ClientToServerEvents`: `'player:heal': (ack?: AckCallback<{ ok: true }>) => void;`
  - `ServerToClientEvents`: `'match:heal': (event: MatchHealEvent) => void;`

### 6.2 Sunucu Otoriteli İğne Mantığı (`backend/src/match/MatchEngine.ts`, `RoomManager.ts`, `server.ts`, `rateLimiter.ts`)
- **Doğuş ve Yenileme**:
  - Maç başlangıcında ve her `spawnPlayer` çağrısında `player.healCharges = HEAL_INJECTOR_CONFIG.maxCarry` (`1`), `player.isHealing = false`, `player.healRemainingMs = 0` atanır.
  - Kullanılmadan ölünürse de birikmez; her doğuşta tam `1` adettir.
- **`handleHeal(playerId, nowMs)` Doğrulama Kuralları**:
  - Maç `'playing'` veya `'overtime'` durumunda olmalıdır.
  - Oyuncu canlı (`isAlive === true`), `!awaitingDeploy`, `!isHealing`, `nowMs >= player.actionLockUntilMs` olmalıdır.
  - `player.healCharges > 0` olmalıdır (yoksa `INVALID_STATE`: `'Can iğnesi hakkın kalmadı.'`).
  - `player.hp < PLAYER_PHYSICS.maxHp` olmalıdır (can zaten `100` ise iğne boşa harcanmaz; `INVALID_STATE`: `'Canın zaten dolu.'`).
- **Uygulama & Zaman Çizelgesi**:
  - Onaylandığında:
    - `player.healCharges -= 1` (`0` olur),
    - `player.isHealing = true`,
    - `player.healRemainingMs = HEAL_INJECTOR_CONFIG.useDurationMs` (`600 ms`),
    - `player.actionLockUntilMs = nowMs + HEAL_INJECTOR_CONFIG.useDurationMs`,
    - Devam eden şarjör iptal edilir (`isReloading = false`, `reloadRemainingMs = 0`) ve `isAds = false` yapılır,
    - `onHeal` kancasıyla `{ playerId, team, phase: 'start' }` yayınlanır.
  - Oyuncu `600 ms` boyunca yürümeye, eğilmeye ve zıplamaya devam edebilir; ancak bu süre boyunca ateş edemez, bıçak savuramaz, bomba atamaz, şarjör dolduramaz ve slot değiştiremez (`isHealing` veya `nowMs < actionLockUntilMs` kontrolü).
  - `step(dt)` içinde `player.healRemainingMs` azaltılır. Süre `0` olduğunda ve oyuncu hâlâ canlıysa:
    - `player.isHealing = false`, `player.healRemainingMs = 0`,
    - `const prevHp = player.hp;`
    - `player.hp = Math.min(PLAYER_PHYSICS.maxHp, player.hp + HEAL_INJECTOR_CONFIG.healAmount);`
    - `const applied = player.hp - prevHp;`
    - `onHeal` kancasıyla `{ playerId, team, phase: 'complete', healAmount: applied, newHp: player.hp }` yayınlanır.
  - Oyuncu `600 ms` dolmadan öldürülürse `applyKill` içinde `isHealing = false`, `healRemainingMs = 0` temizlenir (ölü oyuncuya can eklenmez).
- `RoomManager` üzerinden `handlePlayerHeal(playerId)` ve `onMatchHeal` kancası `server.ts` Socket.IO olaylarına (`player:heal` -> `match:heal` + immediate snapshot) bağlanır; `ClientRateLimiter.allowHeal` uygulanır.

### 6.3 1P Kısa İğne Vurma Animasyonu, Ses, Poligon ve Pixel-Art HUD (`frontend/`)
- **Tuş & Tetikleme (`GameEngine.ts`, `SocketContext.tsx`)**:
  - Masaüstünde `KeyE` (`!e.repeat`, kontrol aktif, canlı, izleyici değil, ölüm düşüşü yok, bomba fırlatma / iğne kilidi yok) can yenileme iğnesini tetikler.
  - Çok oyunculuda yalnızca `healCharges > 0` ve `hp < 100` ve `!isHealing` iken `sendHeal()` çağrılır; 0 ms tepki için yerel 1P iğne animasyonu ve başlangıç sesi hemen oynatılır, sunucudan gelen `match:heal` (`phase: 'complete'`) ile `+30 HP` görsel/ses onayı tamamlanır.
  - **Poligon Antrenman**: Oyuncu `poligonHealCharges = 1` ile başlar. Poligon'da `E` tuşuna basıldığında can `100` olsa bile `600 ms` iğne vurma animasyonu, ses, HUD `×0` ilerleme durumu ve yeşil iyileşme parıltısı eksiksiz oynar; tamamlandıktan `2.0 sn` (`poligonResetDelayMs`) sonra stok yeniden `1` olur (rahatça test edilebilir).
- **3D Pixel-Art İğne Modeli ve Kısa Vurma Animasyonu (`WeaponModels.ts`)**:
  - `buildHealInjectorMesh()`: keskin kutu parçalarından (~9–10 kutu) oluşan 1P pixel-art can iğnesi modeli (koyu metal gövde `#2B303A` / `#4A5260`, parlak zümrüt serum haznesi `#4ADE80`, gümüş iğne ucu `#E2E8F0`, kırmızı/beyaz sağlık şeridi `#DA463E`/`#FAF7F5` ve hareketli piston çubuğu `plungerPart`).
  - **Animasyon (`0.60 sn`, `prefers-reduced-motion` için `0.30 sn`)**:
    1. `0.00–0.22`: Aktif silah yumuşakça aşağı iner (`-0.28`), iğne sağ-alt/ön görüş alanına hızlıca yükselir.
    2. `0.22–0.44`: İğne içeri/sola doğru açılanıp kısa bir batırma hamlesi yapar.
    3. `0.44–0.78`: Piston çubuğu hazne içine sonuna kadar itilir, serum haznesi boşalır/parlar (`#86EFAC`).
    4. `0.78–1.00`: İğne görüşten çekilir, aktif silah pürüzsüzce elde hazır duruşa döner.
- **Ses Tasarımı (`AudioEngine.ts`)**:
  - `playHealInjectStart()`: kısa mekanik kapak tıkı + pnömatik enjeksiyon fısıltısı (`bandpass` gürültü taraması).
  - `playHealComplete()`: temiz, sıcak çift notalı can yenileme tınısı (`523.25 Hz -> 783.99 Hz`).
- **Pixel-Art HUD (`MatchHud.tsx`, `global.css`, `TabletTouchControls.tsx`)**:
  - **Sol Alt Can Kümesi (`.hud-vitals-cluster`)**: Mevcut kutusuz pixel-art `♥ 100 HP` göstergesinin hemen yanında/hizasında keskin `0px` köşeli **pixel-art Can İğnesi göstergesi (`.hud-heal-slot`)** yer alır:
    - `[E]` keskin piksel tuş etiketi (`--font-pixel`),
    - Keskin `shapeRendering="crispEdges"` **pixel-art şırınga/iğne SVG ikonu (`PixelSyringeGlyph`)** (zümrüt yeşil serum `#4ADE80`, gümüş iğne ucu, koyu çelik gövde, küçük kırmızı/beyaz tıbbi vurgu),
    - Stok ve miktar bilgisi (`×1` hazır / `×0` tükendi; `+30` kısa etiketi).
    - **Görsel Durumlar**:
      - *Hazır & Can Eksik (`healCharges > 0 && hp < 100`)*: Canlı zümrüt kenarlık (`#4ADE80`), tam parlaklık; `hp <= 50` iken hafif ritmik hazır vurgu.
      - *Hazır & Can Dolu (`healCharges > 0 && hp === 100`)*: Temiz, okunaklı sakin durum (oyuncu her doğuşta `E` iğnesinin hazır olduğunu anında görür).
      - *Enjeksiyon Sürüyor (`isHealing === true`)*: Aktif zümrüt parlama + alt ince piksel dolum çubuğu (`healProgress`).
      - *Tükendi (`healCharges === 0 && !isHealing`)*: Soluk/gri (`opacity: 0.36`, `×0`) — sonraki doğuşa kadar.
  - **İyileşme Onayı**: İğne tamamlandığında kısa yumuşak yeşil köşe parıltısı (`.heal-corner-vignette`, `0.42 sn`) ve sol alt HP yanında kısa yüzen `+30 HP` yeşil piksel bildirimi görünür.
  - **Tablet Dokunmatik (`TabletTouchControls.tsx`)**: Sağ aksiyon kümesine `E / İğne` (pixel şırınga + `×1`) dokunmatik butonu eklenir; HUD ve diğer dokunmatik butonlarla 0 px çakışma korunur.
  - **Diğer Ekran Metinleri**: `HowToPlayCard.tsx` (`Can İğnesi · +30 HP · Her doğuşta 1 kez · [E]`), `DeployOverlay.tsx` ve `DeathOverlay.tsx` alt bilgi satırlarında `1 can iğnesi ([E] +30 HP)` belirtilir.

---

## 7. Doğrulama ve Kabul Kriterleri
- **Ortak Paket & Sunucu (`shared/` + `backend/`)**:
  - `APP_VERSION === 'v0.7'`, tüm `package.json` sürümleri `0.7.0`.
  - Çevrimiçi sayaç: istemci bağlandıkça/ayrıldıkça `presence:updated` ve `net:ping` ack içindeki `onlineCount` tam doğru (`1 -> 2 -> 3 -> 2 -> 1`) artıp azalır.
  - Silah dengesi: MPT-76 `19/14/11` & `30/120`, UZI `16/12/11` & `32/160`, M1911 `16/12/10` & `7/14`, Beretta `6/30` & `falloff 10..23 m` (`min 0.35`, `baseSpreadRad 0.058`) birim ve maç motoru testleriyle doğrulanır.
  - Can yenileme iğnesi: doğuşta `healCharges === 1`; `100 HP` iken reddedilir ve hak harcanmaz; hasarlıyken (`ör. 50 HP`) `player:heal` kabul edilir, `600 ms` boyunca ateş/slot/reload kilitlenir, `600 ms` sonunda `+30 HP` (`80 HP`, max `100 HP` tavanlı) uygulanır, `match:heal` `start` + `complete` yayınlanır; aynı yaşamda ikinci kez kullanılamaz; ölünce ve yeniden doğunca tekrar `1` olur; enjeksiyon sırasında ölünürse can eklenmez.
- **İstemci (`frontend/`)**:
  - Ana sayfada bağlantı kurulunca `Bağlı · X ms` yanında `N çevrimiçi` rozeti Breakball tarzında görünür; ikinci sekme açılıp kapanınca canlı artar/azalır.
  - `C` tuşuna bir kez basıp bırakınca karakter eğili kalır, tekrar basınca kalkar (`Ctrl` basılı tutma korunur); ölüm/doğuş/menüde toggle temiz sıfırlanır.
  - Silah kartları ve HUD yeni hasar ve şarjör değerlerini (`30/120`, `32/160`, `6/30`, `7/14`) eksiksiz gösterir; Beretta 6 fişek doldurma animasyonu ve sesi 6 fişeğe kadar çalışır.
  - Mermi isabetinde 4 köşe kırmızı efekt belirginleşir (`computeDamageCornerPeak` yeni eşikleri + wider vignette), merkez nişangah temiz kalır.
  - Maç sonu ekranında Kırmızı Takım ve Mavi Takım tabloları ayrı ayrı ve yan yana görünür (`1280×800` & `1024×768` yan yana, `390×844` üst üste, 0 px yatay taşma, MVP kartı ve Silkscreen sıra fontları korunur).
  - Sol alt HUD'da pixel-art `[E]` ve iğne ikonu görünür; Poligon'da ve canlı 1v1 maçta `E` ile kısa 1P iğne animasyonu oynar ve hasarlı oyuncuya `+30 HP` eklenir, doğuşta yenilenir.
  - Kökten `npm run typecheck`, `npm test`, `npm run build` sıfır hatayla geçer; `1280×800`, `1024×768`, `390×844` görünümlerinde 0 konsol/sayfa hatası ve 0 yatay taşma doğrulanır.
