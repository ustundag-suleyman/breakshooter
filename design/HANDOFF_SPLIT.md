# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v1.0.0` · Bot Sistemi)

Bu belge, `v1.0.0` kullanıcı onaylı **Bot Sistemi** kapsamının (**Ana Sayfa tek tıkla "Botlarla Oyna"**, **Oda Listesi bot/gerçek oyuncu ayrımı ve aktif "Katıl"**, **Bekleme Lobisi Host bot yönetimi** ve **Maç İçi / Maç Sonu / İzleyici `BOT` rozet standardı**) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını, ortak sözleşmeyi ve QA kabul ölçütlerini tanımlar. Tüm mevcut `v0.9.1` ve `v0.9.0` özellikleri (koyu modern karbon tema, 3 karakterli statik 3D AVM arka planı `avm-hero-bg.webp`, sol üst kare taktik mini harita `MinimapRadar`, `48×18` / `36×14 px` Kill Feed silah simgeleri, `+%25` normal yürüme ayak sesi, `E` Can İğnesi, 1 El Bombası ve çekirdek HUD/oynanış temelleri) eksiksiz korunur. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

---

## 1. Paket ve Sorumluluk Matrisi (`v1.0.0`)

| Paket | Sorumlu | `v1.0.0` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (tanım & test) · **Frontend** (tüketir) | 1) `APP_VERSION = 'v1.0.0'` ve paket sürümü `1.0.0`.<br>2) `BotDifficulty = 'easy' | 'medium' | 'hard'`, `DEFAULT_BOT_DIFFICULTY = 'medium'`, Türkçe etiket eşlemesi (`Kolay` / `Orta` / `Zor`).<br>3) Ortak tip ekleri: `RoomPlayer.isBot`, `PlayerNetState.isBot`, `RoomState.botDifficulty`, `RoomSummary.{botCount, humanCount, botDifficulty}`, `MatchKillFeedEvent.{killerIsBot, victimIsBot}`, `PlayerDeathInfo.killerIsBot`, `PlayerMatchStat.isBot`, `MatchMvpInfo.isBot`.<br>4) Yeni istemci olay sözleşmeleri: `room:create_bot_match`, `lobby:add_bot`, `lobby:remove_bot`, `lobby:fill_bots`, `lobby:clear_bots` ve `lobby:update_settings` içinde `botDifficulty`.<br>5) `RADAR_CONFIG`, `AVM_MAP_COLLIDERS` (58 AABB), `POLIGON_TARGETS` (12 hedef) ve tüm silah/hasar/fizik sabitleri **değişmeden korunur**. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | 1) Kök ve paket sürümleri `1.0.0` uyumu; `APP_VERSION === 'v1.0.0'`.<br>2) `room:create_bot_match` (şifresiz oda + boş slotları seçili zorlukta botlarla doldurup doğrudan maça alma), `lobby:add_bot`, `lobby:remove_bot`, `lobby:fill_bots`, `lobby:clear_bots` ve `lobby:update_settings({ botDifficulty })` host yetki/doğrulama kuralları.<br>3) Bot isim havuzu temiz Türkçe kısa adlardan (`Kaya`, `Mert`, `Bora`, `Ege`… — isim stringinde `[BOT]` tekrarı **yok**), host yetkisi asla bota geçmez, bot izleyici olmaz.<br>4) Gerçek oyuncu katılımında (`room:join` veya maç ortası takıma geçiş) otomatik bir botun çıkarılıp yerini bırakması ve sistem sohbet mesajı üretimi (ör. `"Kaya (BOT) yerine Ali maça katıldı."`).<br>5) Bot AI hareket/nişan/ateş simülasyonu (`easy`/`medium`/`hard`), 60 Hz simülasyon, güvenlik kuralları ve otomatik birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) **Tasarım Tokenları & Paylaşımlı Rozetler (`tokens.css`, `global.css`, `BotBadge`)**: `--carbon-bot-*`, `--carbon-diff-*` tokenları; `.bot-badge` (varsayılan / `.is-compact` / `.is-micro`), `.badge-bot-diff` (`Kolay` / `Orta` / `Zor`), `.scoreboard-ping-bot` (`BOT`) bileşenleri (`DESIGN_SYSTEM.md §2.10`).<br>2) **Ana Sayfa (`HomePage.tsx`)**: Sol panel (`.identity-card`) yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `HIZLI MAÇ` ve tek tıkla **"Botlarla Oyna"** (`.bot-match-box`: `1v1–4v4`, `Kolay/Orta/Zor`, varsayılan `2v2`+`Orta`, `room:create_bot_match` akışı, 1 satır davet/değişim notu) kutularını içerecek biçimde kompakt tutulur. Sağ sütunda (`.home-right-col`) üstte ince koyu karbon yatay aksiyon çubuğu (`.panel.home-utility-bar`: `+ Lobi Oluştur`, `Poligon Antrenman` ve `Oda Kodu ile Katıl` — `A7K9P2` + `Katıl` + kısa ipucu/hata), altında ise önceki haline göre ~`100px` uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`: masaüstünde `min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`, mobilde `max-height: none`) yer alır; aksiyon çubuğu masaüstünde (`1280×800`) tek ince yatay satırda kalır, tablet (`1024×768`) ve telefonda (`390×844`) sıfır taşmayla 2 satıra/dikey yığına kırılır. Oda listesinde `botCount > 0` iken `{humanCount}+{botCount} BOT / {maxPlayers}`, `.badge-bot-diff` zorluk etiketi, `humanCount < maxPlayers` olduğu sürece aktif kırmızı **`Katıl`** butonu ve maçtaki botlu odada `Bot yerine katılınabilir` vurgusu.<br>3) **Bekleme Lobisi (`WaitingLobbyView.tsx`)**: Takım ızgarası üstünde `.lobby-bot-toolbar` (herkese 1 satır sakin bot değişim notu + Host için `Boşları Doldur` / `Botları Temizle`), Kırmızı/Mavi `.team-col-foot` içinde Host için `+ Bot Ekle`, bot satırlarında (`.player-row.is-bot`) `.bot-badge` + silah adı + karşı takıma alma + tek tık kaldırma (`×`, onay çubuğu yok; host tacı, ping ms ve `İzle` yok), alt `.lobby-footer` içinde `Bot Zorluğu` (`Kolay/Orta/Zor`, host düzenler, diğerleri salt okunur).<br>4) **Maç İçi & Maç Sonu (`ScoreboardOverlay.tsx`, `MatchEndOverlay.tsx`, `MatchHud.tsx`, `DeathOverlay.tsx`, `GameView.tsx`, `CharacterRig.ts`)**: `ScoreboardOverlay` ve `MatchEndOverlay` içinde isim yanında `.bot-badge.is-compact` (+ MVP kartında `mvp.isBot` için `.bot-badge`), `Ping` sütununda `0 ms` yerine `BOT`; Kill Feed'de `killerIsBot`/`victimIsBot` için `.bot-badge.is-micro` + mevcut `48×18`/`36×14` silah ikonu + `KAFA` + `390×844` `.kill-feed-name { max-width: 72px; }` ile `0 px` mini harita çakışmasızlığı; `DeathOverlay` içinde `killerIsBot` için `.bot-badge`; İzleyici çubuğunda (`.hud-spectator-pill`) karbon stil + bot izlerken `.bot-badge` + varsa maç ortası **`Maça Katıl`** aksiyonu; maç içi bot yerine katılım sistem sohbet mesajı için karbon `info` toast; 3D `CharacterRig` ve `MinimapRadar`'da gerçek oyuncularla aynı görsel dil.<br>5) `SocketContext.tsx` yeni olay aksiyonları, `frontend/package.json` (`1.0.0`) ve ilgili frontend birim testleri. |

---

## 2. `v1.0.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Ana Sayfa "Botlarla Oyna" & Kompakt Yerleşim** | `BotDifficulty`, `room:create_bot_match` olayı; şifresiz oda + boş slotlara bot dolumu + maç başlatma. | `HomePage.tsx`: Kompakt `.identity-card` (yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `Hızlı Maç`, `.bot-match-box`: `1v1–4v4`, `Kolay/Orta/Zor`, varsayılan `2v2`+`Orta`, tek tık gönderim ve `/room/:code` yönlendirmesi); sağ sütunda (`.home-right-col`) üstte ince koyu karbon yatay aksiyon çubuğu (`.panel.home-utility-bar`: `+ Lobi Oluştur`, `Poligon Antrenman`, `Oda Kodu ile Katıl` `A7K9P2` + `Katıl` + kısa ipucu/hata; masaüstünde tek ince yatay satır, tablet/telefonda 2 satır/dikey yığın), altında önceki haline göre ~`100px` uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`: `min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`, mobilde `max-height: none`). |
| **2** | **Oda Listesi Bot & Katılım Gösterimi** | `RoomSummary.{botCount, humanCount, botDifficulty}` alanlarının her oda güncellemesinde doğru yayınlanması. | `HomePage.tsx`: `botCount > 0` iken `{humanCount}+{botCount} BOT / {maxPlayers}` + `.badge-bot-diff`; `humanCount < maxPlayers` iken kırmızı `Katıl` aktif kalır (`Bot yerine katılınabilir`); yalnızca `humanCount >= maxPlayers` iken `İzle`. |
| **3** | **Bekleme Lobisi Host Bot Yönetimi** | `lobby:add_bot`, `lobby:remove_bot`, `lobby:fill_bots`, `lobby:clear_bots`, `lobby:update_settings({ botDifficulty })`; host yetkisi doğrulaması, temiz Türkçe kısa bot adları, botun host/izleyici olmaması. | `WaitingLobbyView.tsx`: `.lobby-bot-toolbar` (1 satır bilgi + `Boşları Doldur` / `Botları Temizle`), Kırmızı/Mavi `.btn-bot-add` (`+ Bot Ekle`), `.player-row.is-bot` (`.bot-badge`, tek tık `×`, host tacı/ping/`İzle` yok), `.lobby-footer` `Bot Zorluğu` segmented / salt okunur rozet. |
| **4** | **Maç İçi & Maç Sonu `BOT` Rozet Standardı** | `PlayerNetState.isBot`, `MatchKillFeedEvent.{killerIsBot, victimIsBot}`, `PlayerDeathInfo.killerIsBot`, `PlayerMatchStat.isBot`, `MatchMvpInfo.isBot` alanlarının eksiksiz doldurulması. | Tek paylaşımlı `BotBadge`: `ScoreboardOverlay` & `MatchEndOverlay` (`.bot-badge.is-compact`, `Ping: BOT`, MVP `.bot-badge`), Kill Feed (`.bot-badge.is-micro`, `48×18`/`36×14` ikon, `390×844` `0 px` çakışma), `DeathOverlay` (`.bot-badge`), İzleyici çubuğu (karbon + `.bot-badge` + varsa `Maça Katıl`), maç içi sistem toast'ı. |
| **5** | **3D Sahne, Mini Harita & `v0.9.1` Koruma** | `APP_VERSION = 'v1.0.0'`, paketler `1.0.0`; botların `match:shot`, 3 bölgeli hitbox, 3 sn koruma ve fizik kurallarına tam uyumu. | `CharacterRig` (takım arkadaşı botlarda opsiyonel `BOT` etiketi / temiz ad, düşmanda etiket yok), `MinimapRadar` (botlar gerçek oyuncularla aynı radar kuralları); tüm `v0.9.1`/`v0.9.0` özelliklerinde sıfır regresyon. |

---

## 3. Ortak Sözleşme & Türkçe Mikro Metin Özeti (`v1.0.0`)

### 3.1 `shared/` Sözleşmesi (`shared/src/types.ts` & `shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v1.0.0' as const;

export type BotDifficulty = 'easy' | 'medium' | 'hard';
export const DEFAULT_BOT_DIFFICULTY: BotDifficulty = 'medium';

export const BOT_DIFFICULTY_LABELS: Record<BotDifficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};
```

- **Genişletilen Model Alanları**:
  - `RoomPlayer.isBot: boolean`
  - `PlayerNetState.isBot: boolean`
  - `RoomState.botDifficulty: BotDifficulty`
  - `RoomSummary`: `botCount: number`, `humanCount: number`, `botDifficulty: BotDifficulty`
  - `MatchKillFeedEvent`: `killerIsBot?: boolean`, `victimIsBot?: boolean`
  - `PlayerDeathInfo`: `killerIsBot?: boolean`
  - `PlayerMatchStat.isBot: boolean`
  - `MatchMvpInfo.isBot: boolean`
- **Yeni / Genişletilen İstemci Olayları**:
  - `room:create_bot_match`: `{ nickname: string; format: MatchFormat; botDifficulty: BotDifficulty; weaponId: WeaponId }`
  - `lobby:add_bot`: `{ team: TeamId }`
  - `lobby:remove_bot`: `{ botId: string }`
  - `lobby:fill_bots`: `{}`
  - `lobby:clear_bots`: `{}`
  - `lobby:update_settings`: `{ format?: MatchFormat; endCondition?: MatchEndCondition; botDifficulty?: BotDifficulty }`

### 3.2 Standart Türkçe Mikro Metinler (`frontend/`)

| Yüzey | Kesin Metin / Kalıp |
| :--- | :--- |
| Ana Sayfa kutu başlığı & CTA | `Botlarla Oyna` · alt ipucu `Tek tıkla hemen maça gir` · yüklenirken `Bot maçı hazırlanıyor...` |
| Ana Sayfa bot kutusu sakin notu | `Şifresiz açılır · Davet linkiyle gelen arkadaşın bir botun yerini alır.` |
| Oda Listesi kapasite & katılım | `{humanCount}+{botCount} BOT / {maxPlayers}` · maçtaki botlu odada `Bot yerine katılınabilir` · buton `Katıl` (gerçek oyuncuyla tam doluysa `İzle`) |
| Lobi bilgilendirme notu (1 satır) | `Gerçek bir oyuncu katıldığında bir bot otomatik çıkarılıp yerini bırakır.` |
| Lobi toplu & takım aksiyonları | `+ Bot Ekle` · `Boşları Doldur` · `Botları Temizle` · ayar etiketi `Bot Zorluğu` (`Kolay` / `Orta` / `Zor`) |
| Bot rozeti & Ping hücresi | Rozet: `BOT` (`aria-label="Bot oyuncu"`) · Ping hücresi: `BOT` (`0 ms` asla yazılmaz) |
| İzleyici çubuğu & maç ortası giriş | `İzleyici Modu · İzlenen: {ad}` + `[BOT]` (bot ise) · varsa aksiyon `Maça Katıl` |
| Sistem sohbet / maç içi toast | Backend mesajı birebir gösterilir (ör. `"Kaya (BOT) yerine Ali maça katıldı."`) |

---

## 4. `v1.0.0` Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v1.0.0'`, kök ve tüm çalışma alanı paket sürümleri (`shared`, `backend`, `frontend`) `1.0.0` ile uyumludur; üst çubuk ve karbon `EscSettingsModal` üzerinde `[v1.0.0]` görünür.

### B. Ana Sayfa "Botlarla Oyna", Kompakt Sol Panel, `.home-utility-bar` & Oda Listesi Kabul Ölçütleri
- Sol panel (`.identity-card`) yalnızca `Oyuncu Kimliği`, `Kullanıcı Adı`, `HIZLI MAÇ` ve `BOTLARLA OYNA` kutularını içerir ve masaüstünde (`1280×800`) kompakt kalır; **Botlarla Oyna** kutusu varsayılan **`2v2`** + **`Orta`** ile açılır, format (`1v1–4v4`) ve zorluk (`Kolay / Orta / Zor`) seçilebilir.
- Sağ sütunda (`.home-right-col`) üstte ince koyu karbon yatay aksiyon çubuğu (`.panel.home-utility-bar`: `+ Lobi Oluştur`, `Poligon Antrenman`, `Oda Kodu ile Katıl` `A7K9P2` + `Katıl` + kısa ipucu/hata), altında ise önceki haline göre ~`100px` uzatılmış `Açık Odalar` paneli (`.panel.rooms-panel`: `min-height: 290px`, `max-height: clamp(310px, calc(100vh - 410px), 400px)`, mobilde `max-height: none`) bulunur; masaüstünde (`1280×800`) aksiyon çubuğu tek yatay satırda ve dikeyde ince durur, 3 karakterli 3D AVM arka planı korunur.
- Tek tıkla `Botlarla Oyna` basıldığında şifresiz oda açılır, boş slotlar botlarla dolar ve kullanıcı doğrudan `DeployOverlay` → canlı maça geçer.
- Açık Odalar listesinde bot içeren odalarda `{humanCount}+{botCount} BOT / {maxPlayers}` ve zorluk rozeti (`Kolay`/`Orta`/`Zor`) görünür; içi botla dolu (`playerCount === maxPlayers && botCount > 0`) bir oda gerçek oyunculara "Dolu" görünmez, **`Katıl`** butonu aktiftir.
- Tablet (`1024×768`) ve telefonda (`390×844`) `.home-utility-bar` sıfır taşmayla 2 satıra/dikey yığına kırılır, mobilde `.rooms-panel` `max-height: none` ile serbest açılır; `1280×800`, `1024×768` ve `390×844` ekranlarının tamamında 3 karakterli 3D AVM arka planı korunur ve yatay taşma **`0 px`** olur.

### C. Bekleme Lobisi Host Bot Yönetimi Kabul Ölçütleri
- Host için alt çubukta `Bot Zorluğu` (`Kolay` / `Orta` / `Zor`) seçicisi çalışır; host olmayan oyuncular yalnızca salt okunur rozeti görür.
- Host için Kırmızı ve Mavi takım sütunlarında `+ Bot Ekle` (takım doluyken `disabled`; İzleyici sütununda yok), üst şeritte `Boşları Doldur` (boş yer yokken `disabled`) ve `Botları Temizle` (`botCount === 0` iken `disabled`) çalışır.
- Bot satırlarında temiz Türkçe kısa isim (stringde `[BOT]` tekrarı yok) + `.bot-badge` + silah adı + karşı takıma alma + tek tık kaldırma (`×`, onay çubuğu açmadan) bulunur; host tacı, `0 ms` ping ve `İzle` butonu asla bota gelmez.
- Gerçek oyuncu katılımında botun otomatik yerini bırakacağını açıklayan 1 satırlık sakin bilgi notu lobide görünür.

### D. Maç İçi, Maç Sonu, İzleyici & Responsive Kabul Ölçütleri
- **`ScoreboardOverlay` (`Tab`) ve `MatchEndOverlay`**: Botlarda isim yanında `.bot-badge.is-compact` (`BOT`), `Ping` sütununda `0 ms` yerine sade `BOT`, MVP bot ise MVP kartında `.bot-badge` görünür; `1280×800`, `1024×768` (yan yana 2 panel, 7 sütun) ve `390×844` (dikey) ekranlarında **`0 px`** yatay taşma doğrulanır.
- **Kill Feed & `DeathOverlay`**: Bot öldüren/ölen durumunda `.bot-badge.is-micro` (Kill Feed) ve `.bot-badge` (`DeathOverlay`) görünür; mevcut `48×18 px` (masaüstü/tablet) / `36×14 px` (telefon) silah simgesi, `KAFA` rozeti ve `390×844` telefonda sol üst `96×96 px` `MinimapRadar` ile **`0 px` çakışmasızlık** korunur.
- **İzleyici Modu & Sistem Bildirimi**: Bot izlenirken karbon `.hud-spectator-pill` üzerinde `BOT` rozeti görünür; maç ortasında gerçek oyuncu bot yerine katıldığında sistem sohbet mesajı (`"Kaya (BOT) yerine Ali maça katıldı."`) lobide sohbet satırı, canlı maçta karbon `info` toast olarak oynanışı kapatmadan görünür.
- **3D Sahne & Mini Harita**: Botlar 3D sahnede ve sol üst `MinimapRadar` üzerinde gerçek oyuncularla aynı görsel dilde (takım rengi, ateş edince `2.5 sn` düşman radar sinyali) çalışır.

### E. `v0.9.1` & `v0.9.0` Sıfır Regresyon Kontrolü
- Koyu modern karbon tema (`EscSettingsModal` tek kaynaklı `Esc` kapanışı, `DeployOverlay`, `DeathOverlay`, `ScoreboardOverlay`, `MatchEndOverlay`, `WeaponCardGrid` seçili hover koruması), 3 karakterli `avm-hero-bg.webp`, sol üst kare `MinimapRadar`, `48×18`/`36×14` Kill Feed silah simgesi, `+%25` normal yürüme ayak sesi (`0.09375` / `0.11875`, `Shift` ve `C/Ctrl` sessiz), `E` Can İğnesi (`+30 HP`, `600 ms`), 1 El Bombası (`~17.0 m`) ve `TabletTouchControls` sıfır regresyonla çalışır.
