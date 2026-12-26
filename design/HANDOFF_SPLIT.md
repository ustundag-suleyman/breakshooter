# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v1.1.0` · Tuş Düzeni, AVM Format/Bitiş, `Yıkıcı Mod` & Ana Sayfa Ayarlar)

Bu belge, `v1.1.0` kullanıcı onaylı kapsamının (**Tuş Düzeni `Q` Can İğnesi / `E` Boş**, **AVM Haritası `1v1` & `2v2` Formatları**, **`10/25 Öldürme` & `5/10 Dakika` Bitiş Koşulları**, **`Yıkıcı Mod` — Sadece Pompalı** ve **Ana Sayfa Ayarlar Menüsü**) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını, ortak protokol/tip sözleşmesini ve QA kabul ölçütlerini tanımlar. Tüm mevcut `v1.0.0` (Bot Sistemi) ve `v0.9.0`–`v0.9.1` özellikleri (koyu modern karbon tema, 3 karakterli statik 3D AVM arka planı `avm-hero-bg.webp`, sol üst kare taktik mini harita `MinimapRadar`, `48×18` / `36×14 px` Kill Feed silah simgeleri, `+%25` normal yürüme ayak sesi, 1 El Bombası ve çekirdek HUD/oynanış temelleri) eksiksiz korunur. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

> **Yol Haritası Notu (`v1.2.0` Büyük Harita)**: `4v4, 6v6, 8v8` takım formatları ile `50 / 75 / 100 Öldürme` ve `15 / 20 Dakika` bitiş koşulları gelecek `v1.2.0` büyük harita sürümüne ayrılmıştır; **`v1.1.0` arayüzünde ve aktif AVM doğrulamalarında yer almaz**.

---

## 1. Paket ve Sorumluluk Matrisi (`v1.1.0`)

| Paket | Sorumlu | `v1.1.0` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (tanım & test) · **Frontend** (tüketir) | 1) `APP_VERSION = 'v1.1.0'` ve paket sürümü `1.1.0`.<br>2) **Format sadeleştirmesi**: `MatchFormat = '1v1' | '2v2'`, `MATCH_FORMATS = ['1v1', '2v2']`, `FORMAT_TEAM_CAPACITY = { '1v1': 1, '2v2': 2 }`, `DEFAULT_MATCH_FORMAT = '2v2'` (`3v3` ve `4v4` çıkarılır).<br>3) **Bitiş koşulları**: `MatchEndCondition = 'kills_10' | 'kills_25' | 'time_300' | 'time_600'`, `MATCH_END_CONDITIONS = ['kills_10', 'kills_25', 'time_300', 'time_600']`, `DEFAULT_MATCH_END_CONDITION = 'kills_25'`; `time_180` (`3 Dakika`) tamamen kaldırılır, `time_600` (`10 Dakika`, `shortLabel: '10 dk'`, `durationSeconds: 600`) eklenir.<br>4) **Yeni Oyun Modu sözleşmesi**: `GameMode = 'standard' | 'shotgun_only'`, `GAME_MODES = ['standard', 'shotgun_only']`, `DEFAULT_GAME_MODE = 'standard'`, `GAME_MODE_LABELS` (`Standart` / `Yıkıcı Mod`) ve kısa alt etiket (`Sadece Pompalı`).<br>5) **Model & protokol ekleri**: `RoomState.gameMode: GameMode`, `RoomSummary.gameMode: GameMode`, `MatchSnapshot.gameMode: GameMode` (veya `RoomState` üzerinden senkron), `CreateRoomPayload.gameMode?: GameMode`, `CreateBotMatchPayload.gameMode?: GameMode`, `UpdateRoomSettingsPayload.gameMode?: GameMode`.<br>6) Doğrulama (`shared/src/validation.ts`): `isValidMatchFormat`, `isValidMatchEndCondition`, `isValidGameMode` güncellenir (`3v3`, `4v4`, `time_180` reddedilir). Silah hasar/fizik/harita sabitleri değişmeden korunur. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | 1) Kök ve paket sürümleri `1.1.0` uyumu; `APP_VERSION === 'v1.1.0'`.<br>2) `room:create`, `room:create_bot_match`, `room:quick_match` ve `lobby:update_settings` yalnızca `1v1`/`2v2` ve `kills_10`/`kills_25`/`time_300`/`time_600` kabul eder; `gameMode` varsayılan `'standard'`, geçersiz format/bitiş/mod istekleri reddedilir.<br>3) **Sunucu otoriteli `Yıkıcı Mod` (`shotgun_only`) zorunlulukları**:<br>   - Oda `shotgun_only` iken (veya host lobide modu `shotgun_only`'ye çevirdiğinde) tüm mevcut oyuncular, yeni katılanlar ve tüm botlar zorunlu `weaponId = 'shotgun'` (`Beretta DT11`) alır.<br>   - `lobby:select_weapon`, `player:select_weapon` ve `player:deploy` içinde `shotgun` dışı silah istekleri reddedilir veya `shotgun`'a zorlanır.<br>   - Maç sırasında `player:switch_slot` ile `'pistol'` veya `'grenade'` slotuna geçiş **sunucu tarafından reddedilir**; `player:throw_grenade` engellenir; başlangıç/yeniden doğuşta `grenades = 0` (veya kilitli), yalnızca `primary` (`Beretta DT11`) + `knife` (`Taktik Bıçak`) + `player:heal` (`Q`, 1 adet `+30 HP`) aktiftir.<br>   - Bot AI `shotgun_only` modda yalnızca `shotgun` ve yakın menzil `knife` + `heal` kullanır; bomba atmaz ve tabancaya geçmez.<br>4) Tüm birim ve entegrasyon testlerinin güncellenmesi (`3v3`/`4v4`/`time_180` testleri `1v1`/`2v2`/`time_600` ve `shotgun_only` senaryolarına güncellenir). |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) **Tuş Düzeni (`GameEngine.ts`, `MatchHud.tsx`, `GameView.tsx`, `HowToPlayModal.tsx`, `DeployOverlay.tsx`, `DeathOverlay.tsx`, `EscSettingsModal.tsx`)**:<br>   - Can İğnesi `KeyE` → **`KeyQ`** (`Q`).<br>   - Eski `Q` hızlı silah geçişi (toggle) **tamamen kaldırılır**; **`E` tuşu boş kalır** (hiçbir aksiyon tetiklemez).<br>   - Sol alt `.hud-heal-key` sade **`Q`** harfi gösterir (aynı `36/30/26 px` ölçü); tüm HUD, Poligon, `HowToPlayModal`, `DeployOverlay`, `DeathOverlay`, pointer-lock ve `EscSettingsModal` ipuçları `Q` olarak güncellenir.<br>2) **AVM Format & Bitiş Seçicileri (`HomePage.tsx`, `CreateLobbyModal.tsx`, `WaitingLobbyView.tsx`)**:<br>   - `Hızlı Maç`, `Botlarla Oyna`, `CreateLobbyModal` ve `WaitingLobbyView` yalnızca **`1v1` / `2v2`** (varsayılan `2v2`) gösterir.<br>   - `CreateLobbyModal` ve `WaitingLobbyView` bitiş koşulları yalnızca **`10 Öldürme` / `25 Öldürme` (varsayılan) / `5 Dakika` / `10 Dakika`** gösterir (`3 Dakika` kaldırılır).<br>3) **`Yıkıcı Mod` UI & HUD (`tokens.css`, `global.css`, `HomePage.tsx`, `CreateLobbyModal.tsx`, `WaitingLobbyView.tsx`, `WeaponCardGrid.tsx`, `MatchHud.tsx`, `TabletTouchControls.tsx`, `ScoreboardOverlay.tsx`, `MatchEndOverlay.tsx`)**:<br>   - `--carbon-destructive-*` tokenları ve `.badge-destructive-mode` (`Yıkıcı Mod`) rozeti (`DESIGN_SYSTEM.md §2.1 & §2.11`).<br>   - `Botlarla Oyna`, `CreateLobbyModal` ve `WaitingLobbyView` (host düzenler, diğerleri salt okunur rozet) içinde **`Standart` / `Yıkıcı Mod`** (`Sadece Pompalı`) seçimi.<br>   - Açık Odalar satırında, Lobi başlığında, `ScoreboardOverlay` başlığında ve `MatchEndOverlay` meta satırında kompakt **`Yıkıcı Mod`** rozeti.<br>   - `WeaponCardGrid`: `gameMode === 'shotgun_only'` iken `Beretta DT11` seçili/aktif, `MPT-76` ve `Kwc M11 Uzi` kilitli/devre dışı (`.is-mode-locked`).<br>   - `MatchHud` & `TabletTouchControls`: `gameMode === 'shotgun_only'` iken **Slot `2` (Tabanca) ve Slot `4` (El Bombası) DOM'dan gizlenir**, scroll ve tuşlar yalnızca `1` (Pompalı) ve `3` (Bıçak) arasında döner; Can İğnesi (`Q`) aktiftir.<br>   - **Tip Adı Çakışma Notu**: `frontend/src/game/GameEngine.ts` içindeki mevcut yerel `type GameMode = 'multiplayer' | 'poligon'` tipi `@breakshooter/shared`'dan gelecek `GameMode` (`'standard' | 'shotgun_only'`) ile ad çakışmasına düşmemesi için `EngineSessionMode` (veya benzeri) olarak ayrıştırılır.<br>4) **Ana Sayfa Ayarlar Menüsü (`HomePage.tsx`, `EscSettingsModal.tsx`, `Icons.tsx`)**:<br>   - Ana sayfa üst çubuğuna (`.top-header-right`, `"Nasıl Oynanır"` yanına) kompakt karbon **`Ayarlar`** butonu (`.btn-settings`, `<SettingsIcon size={14} />` + `Ayarlar`) eklenir; sol panel, `.home-utility-bar`, `Açık Odalar` ve 3 AVM karakteri yerleşimi hiç değişmez.<br>   - `EscSettingsModal` `mode: 'home' | 'multiplayer' | 'poligon'` destekler; `mode="home"` iken `closeOnEscape={true}`, aynı 4 ayar (`0.2–3.0` hassasiyet, `0–100` ses + sessiz, `Standart`/`Performans` grafik, `FPS + Ping` toggle) + yeni kompakt **Güncel Tuş Özeti** (`.settings-keybinds-summary`) ve `Ayarlar otomatik kaydedilir.` + `Kapat` alt çubuğuyla açılır. |

---

## 2. `v1.1.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Tuş Düzeni (`Q` Can İğnesi, `E` Boş, `Q` Hızlı Geçiş Kaldırıldı)** | `player:heal` sunucu sözleşmesi değişmeden korunur (`protocol.ts` yorumu `Q` olarak güncellenir). | `GameEngine.ts`: `KeyQ` → `onHealTrigger`, eski `KeyQ` quick-switch kaldırılır, `KeyE` boş bırakılır. `.hud-heal-key` → `Q`; tüm HUD/Poligon/modal/pointer-lock ipuçları güncellenir. |
| **2** | **AVM Formatları (`1v1` & `2v2`)** | `MatchFormat = '1v1' | '2v2'`, `FORMAT_TEAM_CAPACITY`, `validation.ts` (`3v3`/`4v4` reddedilir). | `HomePage` (`Hızlı Maç` & `Botlarla Oyna`), `CreateLobbyModal`, `WaitingLobbyView` yalnızca `1v1` ve `2v2` (varsayılan `2v2`) gösterir. |
| **3** | **AVM Bitiş Koşulları (`10/25 Öld`, `5/10 dk`)** | `MatchEndCondition = 'kills_10' | 'kills_25' | 'time_300' | 'time_600'`, `MATCH_END_CONFIG` (`time_180` kaldırılır, `time_600` eklenir). | `CreateLobbyModal` ve `WaitingLobbyView` bitiş seçicileri yalnızca 4 seçeneği (`10 Öldürme`, `25 Öldürme`, `5 Dakika`, `10 Dakika`) gösterir. |
| **4** | **`Yıkıcı Mod` (`shotgun_only` — Sadece Pompalı)** | `GameMode`, `RoomState`/`RoomSummary` `gameMode` alanı; sunucuda zorunlu `shotgun`, `pistol`/`grenade` slot ve bomba kilidi, botların yalnızca `shotgun`+`knife`+`heal` kullanması. | `Botlarla Oyna`, `CreateLobbyModal`, `WaitingLobbyView` mod seçici; Açık Odalar/Lobi/`ScoreboardOverlay`/`MatchEndOverlay` `.badge-destructive-mode` rozeti; `WeaponCardGrid` kilitli `MPT-76`/`Uzi`; `MatchHud` & `TabletTouchControls` Slot `2` & `4` gizleme. |
| **5** | **Ana Sayfa Ayarlar Menüsü** | Değişiklik gerektirmez (ayarlar istemci tarafında `localStorage` üzerinden anında saklanır). | `.top-header-right` içine `.btn-settings` (`Ayarlar`); `EscSettingsModal` `mode="home"` desteği + ortak kompakt **Tuş Özeti** (`.settings-keybinds-summary`); `1280×800`, `1024×768`, `390×844` `0 px` taşmasızlık. |

---

## 3. Ortak Sözleşme & Türkçe Mikro Metin Özeti (`v1.1.0`)

### 3.1 `shared/` Sözleşmesi (`shared/src/types.ts`, `constants.ts` & `protocol.ts`)

```ts
export const APP_VERSION = 'v1.1.0' as const;

export type MatchFormat = '1v1' | '2v2';
export type MatchEndCondition = 'kills_10' | 'kills_25' | 'time_300' | 'time_600';
export type GameMode = 'standard' | 'shotgun_only';

export const MATCH_FORMATS: readonly MatchFormat[] = ['1v1', '2v2'] as const;
export const MATCH_END_CONDITIONS: readonly MatchEndCondition[] = [
  'kills_10',
  'kills_25',
  'time_300',
  'time_600',
] as const;
export const GAME_MODES: readonly GameMode[] = ['standard', 'shotgun_only'] as const;

export const DEFAULT_MATCH_FORMAT: MatchFormat = '2v2';
export const DEFAULT_MATCH_END_CONDITION: MatchEndCondition = 'kills_25';
export const DEFAULT_GAME_MODE: GameMode = 'standard';

export const GAME_MODE_LABELS: Readonly<Record<GameMode, string>> = {
  standard: 'Standart',
  shotgun_only: 'Yıkıcı Mod',
} as const;

export const GAME_MODE_DESCRIPTIONS: Readonly<Record<GameMode, string>> = {
  standard: 'Tüm silahlar ve ekipmanlar açık',
  shotgun_only: 'Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne',
} as const;
```

- **Genişletilen Model Alanları**:
  - `RoomState.gameMode: GameMode`
  - `RoomSummary.gameMode: GameMode`
  - `MatchSnapshot.gameMode: GameMode`
- **Genişletilen İstemci Olay Yükleri (`shared/src/protocol.ts`)**:
  - `CreateRoomPayload`: `gameMode?: GameMode` (varsayılan `'standard'`)
  - `CreateBotMatchPayload`: `gameMode?: GameMode` (varsayılan `'standard'`)
  - `UpdateRoomSettingsPayload`: `gameMode?: GameMode`

### 3.2 Standart Türkçe Mikro Metinler (`frontend/`)

| Yüzey | Kesin Metin / Kalıp (`v1.1.0`) |
| :--- | :--- |
| Üst çubuk Ayarlar butonu | `Ayarlar` (`aria-haspopup="dialog"`, `aria-expanded={settingsOpen}`) |
| Oyun Modu seçenekleri & alt etiket | `Standart` · `Yıkıcı Mod` (kısa alt etiket: `Sadece Pompalı` / detaylı not: `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne`) |
| Kompakt mod rozeti (`.badge-destructive-mode`) | `Yıkıcı Mod` (`title="Yıkıcı Mod · Sadece Pompalı"`) — `Standart` modda gösterilmez |
| Bitiş koşulları | `10 Öldürme` (`10 Öld`) · `25 Öldürme` (`25 Öld`) · `5 Dakika` (`5 dk`) · `10 Dakika` (`10 dk`) |
| Can İğnesi tuş ipucu (HUD & Modallar) | Sol alt HUD: sade **`Q`** · `HowToPlayModal`: `Can İğnesi · +30 HP · Her doğuşta 1 kez · [Q]` · `DeployOverlay`/`DeathOverlay`: `([Q] +30 HP)` |
| `WeaponCardGrid` Yıkıcı Mod başlık notu | `Yıkıcı Mod (Sadece Pompalı): Yalnızca Beretta DT11, Taktik Bıçak ve Can İğnesi (Q) aktiftir.` |
| `EscSettingsModal` Ana Sayfa alt notu & CTA | Sol: `Ayarlar otomatik kaydedilir.` · Sağ: `Kapat` |

---

## 4. `v1.1.0` Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v1.1.0'`, kök ve tüm çalışma alanı paket sürümleri (`shared`, `backend`, `frontend`) `1.1.0` ile uyumludur; üst çubuk ve karbon `EscSettingsModal` üzerinde `[v1.1.0]` görünür.

### B. Tuş Düzeni (`Q` Can İğnesi, `E` Boş, `Q` Hızlı Geçiş Kaldırıldı)
- Canlı maçta ve Poligon'da **`Q`** tuşu Can İğnesini (`+30 HP`, `600 ms`) tetikler; **`E`** tuşu hiçbir aksiyon tetiklemez; eski `Q` hızlı silah geçişi tamamen kapalıdır.
- Sol alt arkaplansız şırınga HUD'unda sade **`Q`** harfi (`36/30/26 px`) görünür; `HowToPlayModal`, `DeployOverlay`, `DeathOverlay`, `EscSettingsModal` (Ana Sayfa + Oyun İçi) ve pointer-lock ipuçlarının tamamında `Q` yazar, `[Q] Hızlı Geçiş` veya `[E]` kalıntısı yoktur.

### C. AVM Formatları (`1v1`/`2v2`) & Bitiş Koşulları (`10/25 Öld`, `5/10 dk`)
- Ana sayfa `Hızlı Maç` & `Botlarla Oyna`, `CreateLobbyModal` ve `WaitingLobbyView` yalnızca **`1v1`** ve **`2v2`** (varsayılan `2v2`) gösterir; `3v3` ve `4v4` UI'da yoktur ve sunucu tarafından reddedilir.
- `CreateLobbyModal` ve `WaitingLobbyView` bitiş koşulları yalnızca **`10 Öldürme`**, **`25 Öldürme`** (varsayılan), **`5 Dakika`**, **`10 Dakika`** gösterir; `3 Dakika` (`time_180`) UI'da yoktur ve sunucu tarafından reddedilir.

### D. `Yıkıcı Mod` (`shotgun_only` — Sadece Pompalı)
- `Botlarla Oyna`, `CreateLobbyModal` ve `WaitingLobbyView` (host) üzerinden `Standart` / `Yıkıcı Mod` seçilebilir.
- `Yıkıcı Mod` odalarında Açık Odalar satırında, Lobi başlığında, `ScoreboardOverlay` başlığında ve `MatchEndOverlay` meta satırında kompakt `.badge-destructive-mode` (`Yıkıcı Mod`) taşma yapmadan görünür.
- Tüm oyuncular ve botlar zorunlu `Beretta DT11` ile oynar; `WeaponCardGrid`'de `MPT-76` ve `Kwc M11 Uzi` kilitli/devre dışı görünür.
- Maç içi HUD (`.hud-slot-strip`) ve `TabletTouchControls` içinde **Slot `2` (Tisaş M1911) ve Slot `4` (El Bombası) gizlidir/kapalıdır**; yalnızca Slot `1` (`Beretta DT11`), Slot `3` (`Taktik Bıçak`) ve Can İğnesi (`Q`) aktiftir; sunucu `pistol`/`grenade` slot geçişini ve bomba atımını reddeder.

### E. Ana Sayfa Ayarlar Menüsü & Responsive Sıfır Taşma (`1280×800`, `1024×768`, `390×844`)
- Ana sayfa üst çubuğundaki **`Ayarlar`** butonuna tıklandığında oyun içi ESC menüsüyle birebir aynı karbon `EscSettingsModal` (`mode="home"`) açılır (hassasiyet `0.20–3.00`, ana ses `0–100` + sessiz, grafik kalitesi `Standart`/`Performans`, `FPS + Ping` toggle ve güncel tuş özeti); yapılan değişiklikler `localStorage`'a anında kaydedilir ve Poligon/maç açıldığında geçerlidir.
- Masaüstü (`1280×800`), tablet (`1024×768`) ve telefon (`390×844`) ekranlarının tamamında mevcut ana sayfa yerleşimi (kompakt sol kart, sağ üst `.home-utility-bar`, uzatılmış `Açık Odalar`, 3 AVM karakteri) bozulmaz ve yatay taşma **`0 px`** olur.
- Tüm `v1.0.0` (Bot Sistemi, `BOT` rozeti, `Ping: BOT`) ve `v0.9.0`–`v0.9.1` (3 karakterli AVM arka plan, sol üst kare `MinimapRadar`, `48×18`/`36×14` Kill Feed, `+%25` normal yürüme ayak sesi, tek kaynaklı oyun içi `Esc` kapanışı) özellikleri sıfır regresyonla korunur.
