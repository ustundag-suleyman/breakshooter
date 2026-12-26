# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v1.3.0` · 4 Operatör + Endüstriyel AVM + Barrett M82)

Bu belge, `v1.3.0` kullanıcı onaylı kapsamının (**4 Seçilebilir 3D Piksel-Art Operatör + Canlı `OPERATÖRLER` Sekmesi + Terk Edilmiş Endüstriyel AVM Görsel Yenilemesi + `Barrett M82` Keskin Nişancı Tüfeği ve Tam Ekran Dürbün Arayüzü**) `shared/`, `backend/` ve `frontend/` sorumluluklarına ayrımını, ortak protokol/tip sözleşmelerini ve QA kabul ölçütlerini tanımlar. Tüm `v1.1.0`–`v1.2.0` kuralları (`Q` Can İğnesi / `E` boş, AVM `1v1` & `2v2`, `10/25 Öldürme` & `5/10 Dakika`, `Yıkıcı Mod`, 2 katmanlı üst menü, `1920×1080` tam genişlik yerleşim, `Kwc M11 Uzi` `text-transform: none`, Bot Sistemi, `MinimapRadar`, `48×18`/`36×14 px` Kill Feed ve `+%25` ayak sesi) eksiksiz korunur. Bu teslimat tasarım kapsamındadır; kod, commit ve yayın adımları bu belgenin dışında kalır.

> **Yol Haritası Notu (`v1.4.0` Büyük Harita)**: `4v4, 6v6, 8v8` takım formatları ile `50 / 75 / 100 Öldürme` ve `15 / 20 Dakika` bitiş koşulları gelecek **`v1.4.0`** büyük harita sürümüne taşınmıştır; **`v1.3.0` arayüzünde ve aktif AVM doğrulamalarında yer almaz** (AVM `1v1`/`2v2` ve `10/25 Öldürme` + `5/10 Dakika` aynen korunur).

---

## 1. Paket ve Sorumluluk Matrisi (`v1.3.0`)

| Paket | Sorumlu | `v1.3.0` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | 1) **Sürüm**: `APP_VERSION = 'v1.3.0'` (`shared/src/constants.ts`) ve `shared/package.json = '1.3.0'`.<br>2) **Operatör Sözleşmesi (`types.ts`, `constants.ts`, `validation.ts`, `protocol.ts`)**:<br>   - `export type OperatorId = 'kaplan' \| 'tilki' \| 'kurt' \| 'sahin';`<br>   - `OPERATOR_IDS`, `DEFAULT_OPERATOR_ID = 'kaplan'`, `OPERATORS` / `OPERATOR_LIST` (id, name, badgeLabel, shortDescription).<br>   - `validateOperatorId(value)` (`ErrorCode` içine `'INVALID_OPERATOR'` veya opsiyonel alanlarda geçersiz değer reddi; `undefined` iken `'kaplan'` varsayılanı).<br>   - `CreateRoomPayload`, `CreateBotMatchPayload`, `JoinRoomPayload`, `QuickMatchPayload` içine opsiyonel `operatorId?: OperatorId`; `ClientToServerEvents` içine `'lobby:select_operator'` (`{ operatorId: OperatorId }` → `AckCallback<{ operatorId: OperatorId }>`).<br>   - `RoomPlayer.operatorId: OperatorId` ve `PlayerNetState.operatorId: OperatorId`.<br>3) **Barrett M82 (`sniper`) & `adsSpreadRad` Sözleşmesi (`types.ts`, `constants.ts`, `physics.ts`)**:<br>   - `WeaponId = 'shotgun' \| 'rifle' \| 'smg' \| 'sniper'`, `FirearmId = WeaponId \| 'pistol'`, `CombatSourceId = WeaponId \| 'pistol' \| 'knife' \| 'grenade'`.<br>   - `FirearmConfig.adsSpreadRad?: number`.<br>   - `WEAPONS.sniper`: `id: 'sniper'`, `typeLabel: 'Keskin Nişancı Tüfeği'`, `name: 'Barrett M82'`, `shortName: 'Barrett M82'`, `zoneDamage: { head: 100, upper: 80, lower: 70 }`, `damagePerPellet: 80`, `pellets: 1`, `semiAuto: true`, `fireRatePerSec: 0.75`, `magazineSize: 5`, `reserveAmmo: 25`, `reloadSeconds: 2.6`, `moveSpeedMultiplier: 0.90`, `adsZoomFactor: 3.2`, `adsSpreadRad: 0.0006`, `baseSpreadRad: 0.045`, `moveSpreadRad: 0.075`, `airSpreadMultiplier: 3.0`, `falloffStartMeters: 55`, `falloffEndMeters: 80`, `minDamageRatio: 0.95`, `maxRangeMeters: 85`.<br>   - `computeEffectiveSpreadRad(weapon, isCrouching, isGrounded = true, horizontalSpeed = 0, isAds = false)` & `generatePelletDirections(..., isAds = false)`: Yerde + dürbün açık (`isAds && isGrounded && weapon.adsSpreadRad !== undefined`) iken sabit durumda `0.0006 rad` (dürbünle yürürken düşük ek sapma `adsSpreadRad + (moveSpreadRad ?? 0) * speedRatio * 0.25`); dürbünsüzde yüksek hip-fire sapması (`0.045` taban + `0.075` hareket); havada `baseSpreadRad * airSpreadMultiplier` (`0.135 rad`).<br>4) **Harita Geometrisi Kilidi**: `shared/src/map.ts` içindeki `AVM_MAP_COLLIDERS` (`36×52 m`, 58 kutu) ve `MAP_MATERIAL_IDS` listesi (14 materyal) **hiç değiştirilmez**. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | 1) **Sürüm**: Kök `package.json` ve `backend/package.json = '1.3.0'`.<br>2) **Operatör Sunucu Senkronu & Bot Ataması**:<br>   - `room:create`, `room:create_bot_match`, `room:join`, `room:quick_match` içinde gelen `operatorId` doğrulanıp oyuncuya kaydedilir (yoksa `'kaplan'`).<br>   - `lobby:select_operator` olayı (waiting veya oda içinde) oyuncunun `operatorId` değerini günceller ve `room:state` yayınlar.<br>   - `RoomPlayer.operatorId` ve canlı maç `MatchSnapshot` (`PlayerNetState.operatorId`) tüm istemcilere gönderilir; oyuncu/bot can, hız ve hitbox hesaplarında **hiçbir fark yaratmaz** (tamamen kozmetik).<br>   - Botlar (`create_bot_match`, `lobby:add_bot`, `lobby:fill_bots`) oluşturulurken 4 operatörden (`kaplan`, `tilki`, `kurt`, `sahin`) rastgele atanır.<br>3) **Barrett M82 (`sniper`) Sunucu Doğrulaması, `adsSpreadRad` & Bot AI**:<br>   - `player:shoot` işlenirken sunucu otoriter `player.isAds && !player.isReloading && !player.isHealing && player.activeSlot === 'primary'` bilgisini `generatePelletDirections(..., isAds)` çağrısına geçirir; `semiAuto: true` ve `0.75/sn` (`~1.33 sn`) ateş aralığı, `2.6 sn` şarjör değişimi, `0.90×` hareket hızı ve `100/80/70` bölgesel hasar (kafa tek vuruş `100 HP`) doğrulanır.<br>   - `Yıkıcı Mod` (`gameMode === 'shotgun_only'`): Sunucu `sniper` seçimini de reddedip zorunlu `shotgun` uygular.<br>   - Bot AI: Standart modda bot silah havuzuna `sniper` dahil edilir; `sniper` kullanan botlar nişan alırken `ads: true` (`adsSpreadRad`) ve kontrollü tekil atış aralığı uygular; `Yıkıcı Mod`'da tüm botlar zorunlu `shotgun` kullanır.<br>4) Tüm `shared` ve `backend` birim/entegrasyon testleri (`operatorId`, `sniper`, `adsSpreadRad`, `Yıkıcı Mod`, bot rastgele operatör) eklenip yeşil doğrulanır. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | 1) **Sürüm**: `frontend/package.json = '1.3.0'`, üst bar, Bekleme Lobisi ve `EscSettingsModal` üzerinde `v1.3.0`.<br>2) **Canlı `OPERATÖRLER` Sekmesi & 4 Piksel-Art Portre (`HomePage.tsx`, `PixelOperatorAvatar.tsx`, `OperatorCardGrid.tsx`, `WaitingLobbyView.tsx`, `App.tsx`)**:<br>   - Alt sekme çubuğunda `OPERATÖRLER` üzerinden `Yakında` rozeti kaldırılır (`MAĞAZA` `Yakında` kalır).<br>   - `OPERATÖRLER` sekmesinde **yalnızca 4 detaylı piksel-art portre kartı** (`Kaplan`, `Tilki`, `Kurt`, `Şahin`, `2×2` ızgara, mobilde `1fr`, **3D WebGL önizleme YOK**) bulunur.<br>   - Seçim `localStorage` (`'breakshooter_operator'`, varsayılan `'kaplan'`) ile kaydedilir; `OYUNCU KİMLİĞİ` avatarına, Bekleme Lobisi oyuncu kartlarına, 1P el/kol görünümüne ve sunucuya gönderilen `operatorId` payload'larına (`room:create`, `room:join`, `room:quick_match`, `room:create_bot_match`, `lobby:select_operator`) bağlanır.<br>3) **4 3D Piksel-Art Operatör (`CharacterRig.ts`, `TextureAtlas.ts`, `WeaponModels.ts`)**:<br>   - Katmanlı 3D hücum yeleği, 3'lü şarjör cepleri, omuzluk, dizlik, taktik bot, `32×32` dijital kamuflaj (Kırmızı Takım karbon-füme + `#DA463E` şeritler; Mavi Takım zeytin-çelik + `#3B82F6` şeritler) ve belirgin yüz ifadesi.<br>   - 4 benzersiz 3D görünüm: `Kaplan` (3D taktik miğfer + kayış + ağır yelek), `Tilki` (miğfersiz kısa dik 3D saç + kulaklık/mikrofon + hafif yelek), `Kurt` (takım rengi 3D bandana + arkadan sarkan bağcıklar + açık kaslı kol), `Şahin` (3D taktik bere + gür piksel sakal/bıyık + ağır omuzluk).<br>   - 1P el/kol görünümü seçili operatöre ve takım rengine uyarlanır.<br>4) **AVM Haritası Endüstriyel Arena Görsel Yenilemesi (`TextureAtlas.ts`, `GameEngine.ts`)**:<br>   - `AVM_MAP_COLLIDERS` geometrisine ve siper yerlerine **dokunmadan** 14 `MapMaterialId` dokusunun tamamı (`32×32`) `home-hero-bg.jpg` endüstriyel harabe paletine yenilenir (`DESIGN_SYSTEM.md §5.4`).<br>   - `GameEngine.ts` ışıklandırması (sıcak amber ana ışık + soğuk çelik kenar ışığı + dengeli hemisphere + hafif atmosferik sis) karakter silüet kontrastını koruyacak şekilde güncellenir.<br>5) **Barrett M82 (`sniper`), `.sniper-scope-overlay`, 4'lü Cephanelik & Ses (`WeaponModels.ts`, `WeaponPixelSprite.tsx`, `WeaponCardGrid.tsx`, `HomeHeroWeaponCard.tsx`, `MatchHud.tsx`, `GameEngine.ts`, `AudioEngine.ts`)**:<br>   - 1P/3P 3D piksel-art `Barrett M82` modeli + `2.6 sn` reload animasyonu, `64×24` `WeaponPixelSprite`, `48×18` / `36×14 px` Kill Feed ikonu.<br>   - Sağ tık / tablet ADS ile tam ekran `.sniper-scope-overlay` (siyah vinyet, ince artı kılı + 4 yön mil-dot, `#FF3B30` merkez nokta, `3.2×` FOV zoom `23.44°`, 1P silah modeli gizlenir, fare hassasiyeti `~0.42×`, reload/slot değişimi/`Q` iğne/ölümde otomatik kapanır).<br>   - `WeaponCardGrid` 4 silah responsive düzeni (`2×2` varsayılan, geniş lobide `4 sütun`, mobilde `1fr`; `Yıkıcı Mod`'da `Barrett M82` de kilitli).<br>   - Sağ üst Holografik Silah Vitrini (`Barrett M82`: Hasar `%100`, Atış Hızı `%22`, Menzil `%100`), Poligon üst barı `[1]-[7]` (`[4] Barrett M82`, `[5] M1911`, `[6] Bıçak`, `[7] Bomba`), Poligon `Kafa -100 / Üst Gövde -80 / Alt Gövde -70` etiketi.<br>   - `AudioEngine.ts`: Ağır `.50 BMG` patlama + `t ≈ 0.42 sn` mekanik sürgü döngüsü + `2.6 sn` reload + hafif dürbün tıkı. |

---

## 2. `v1.3.0` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Sürüm (`v1.3.0`) & Yol Haritası (`v1.4.0`)** | `APP_VERSION = 'v1.3.0'`; kök + `shared` + `backend` `package.json = '1.3.0'`; AVM `1v1`/`2v2` & `10/25 Öldürme`, `5/10 dk` korunur. | `frontend/package.json = '1.3.0'`; üst bar, Lobi ve `EscSettingsModal` üzerinde `v1.3.0`. |
| **2** | **4 Seçilebilir 3D Operatör & Canlı `OPERATÖRLER`** | `OperatorId = 'kaplan' \| 'tilki' \| 'kurt' \| 'sahin'`, validation, payload'lar + `lobby:select_operator`, `RoomPlayer.operatorId` & `PlayerNetState.operatorId`; botlara rastgele operatör; kozmetik (can/hız/hitbox eşit). | Canlı `OPERATÖRLER` sekmesi (`Yakında` kalkar; yalnızca 4 piksel-art portre kartı, 3D WebGL yok), `breakshooter_operator`, `OYUNCU KİMLİĞİ` avatarı, Lobi kartları, 1P el/kol ve 3P `CharacterRig` + `32×32` dijital kamuflaj. |
| **3** | **Endüstriyel AVM Görsel Yenilemesi (Seçenek A)** | `shared/src/map.ts` ve `AVM_MAP_COLLIDERS` (`36×52 m`) **hiç değişmez**. | `TextureAtlas.ts` 14 `MapMaterialId` `32×32` endüstriyel harabe dokusu + `GameEngine.ts` sıcak amber/kırmızı vurgulu taktik ışık + hafif sis + yüksek karakter kontrastı. |
| **4** | **`Barrett M82` (`sniper`) & Tam Ekran Dürbün** | `WeaponId/FirearmId/CombatSourceId` içine `'sniper'`, kesin istatistikler (`100/80/70`, `5/25`, `0.75/sn`, `2.6 sn`, `0.90×`, `3.2×`, `adsSpreadRad: 0.0006`, hip-fire `0.045/0.075/3.0×`), `computeEffectiveSpreadRad(..., isAds)`, `Yıkıcı Mod` kilidi ve bot kullanımı. | `.sniper-scope-overlay` (3.2× zoom, `~0.42×` hassasiyet, 1P gizli, otomatik kapanma), 1P/3P 3D model, `64×24` sprite, `48×18`/`36×14` Kill Feed, 4'lü `WeaponCardGrid`, Holografik vitrin (`100/22/100`), Poligon `[1]-[7]` ve ağır `.50 BMG` + sürgü sesi. |

---

## 3. Standart Türkçe Mikro Metinler, Operatör & Vitrin Verileri (`v1.3.0`)

### 3.1 4 Operatör Kimlik & UI Tablosu (`localStorage: 'breakshooter_operator'`)

| `OperatorId` | Ad | Kısa Rol Bandı | Kart Açıklaması |
| :---: | :--- | :--- | :--- |
| **`kaplan`** *(Varsayılan)* | **Kaplan** | `MİĞFERLİ` | `3D taktik miğfer, çene kayışı, ağır hücum yeleği ve siyah eldiven` |
| **`tilki`** | **Tilki** | `MİĞFERSİZ` | `Kısa dik piksel saç, taktik kulaklık/mikrofon ve hafif keşif yeleği` |
| **`kurt`** | **Kurt** | `BANDANALI` | `Takım renginde sarkan bağcıklı bandana, açık kaslı kol ve komando bakışı` |
| **`sahin`** | **Şahin** | `SAKALLI & BERELİ` | `3D taktik bere, gür piksel sakal/bıyık ve ağır zırhlı omuzluk` |

### 3.2 Holografik Silah Vitrini Normalize Stat Çubukları (4 Silah — `/sn` Metni Yok)

| `WeaponId` | Görünen Ad (`text-transform: none`) | Hasar | Atış Hızı | Menzil |
| :--- | :--- | :---: | :---: | :---: |
| `shotgun` | **Beretta DT11** | `92%` | `35%` | `42%` |
| `rifle` | **Sarsılmaz MPT-76** | `76%` | `74%` | `92%` |
| `smg` | **Kwc M11 Uzi** | `64%` | `94%` | `58%` |
| `sniper` | **Barrett M82** | **`100%`** | **`22%`** | **`100%`** |

### 3.3 Güncel Türkçe Arayüz Etiketleri (`v1.3.0`)

| Yüzey | Kesin Metin / Kalıp (`v1.3.0`) |
| :--- | :--- |
| Alt Sekme Çubuğu | `OYNA` · `SİLAHLAR` · **`OPERATÖRLER`** *(rozetsiz, canlı)* · `ANTRENMAN` · `ODALAR` · `MAĞAZA` (`Yakında`) · `AYARLAR` |
| `OPERATÖRLER` Sekmesi Alt Notu | `Tamamen kozmetik · Can, hız ve hitbox tüm operatörlerde eşittir · Seçim maçta tüm oyunculara görünür` |
| `WeaponCardGrid` (`Barrett M82`) | Üst bant: `Keskin Nişancı Tüfeği` · Rol: `Uzak Mesafe · Keskin Dürbün` · Hasar: `Kafa 100 · Üst 80 · Alt 70` · Şarjör: `Şarjör: 5 / 25` · Kompakt: `100/80/70 · 5/25` |
| `Yıkıcı Mod` Uyarı Metni | `Yıkıcı Mod (Sadece Pompalı): Yalnızca Beretta DT11, Taktik Bıçak ve Can İğnesi (Q) aktiftir.` (`MPT-76`, `Kwc M11 Uzi` ve **`Barrett M82`** kilitli) |
| Poligon Üst Bar & İpucu | `[1] Beretta DT11` `[2] Sarsılmaz MPT-76` `[3] Kwc M11 Uzi` **`[4] Barrett M82`** `[5] M1911` `[6] Bıçak` `[7] Bomba ×1` · Hasar: `Kafa -100` / `Üst Gövde -80` / `Alt Gövde -70` |

---

## 4. `v1.3.0` Kabul ve QA Doğrulama Kontrol Listesi

### A. Derleme, Tip, Test & Sürüm Tutarlılığı (`npm run typecheck`, `npm test`, `npm run build`)
- Kökten `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
- `APP_VERSION === 'v1.3.0'`; kök + `shared` + `backend` + `frontend` `package.json` sürümleri `1.3.0` ile uyumludur; üst bar, Bekleme Lobisi ve `EscSettingsModal` üzerinde `v1.3.0` görünür.
- AVM haritasında `1v1` / `2v2` ve `10/25 Öldürme`, `5/10 Dakika` korunur (`3v3`/`4v4` ve `3 dk` yoktur; `v1.4.0` büyük harita seçenekleri UI'da görünmez).

### B. 4 Seçilebilir Operatör & Canlı `OPERATÖRLER` Sekmesi
- Alt sekme çubuğunda `OPERATÖRLER` üzerinden `Yakında` rozeti kaldırılmıştır; `MAĞAZA` `Yakında` olarak kalır.
- `OPERATÖRLER` sekmesinde yalnızca **4 detaylı piksel-art portre kartı** (`Kaplan`, `Tilki`, `Kurt`, `Şahin`) yer alır; **3D WebGL önizleme yoktur**.
- Seçilen operatör `localStorage` (`breakshooter_operator`) ile sayfa yenilense de korunur; `OYUNCU KİMLİĞİ` avatarına, Bekleme Lobisine, 1P el/kol görünümüne ve sunucu/socket üzerinden diğer oyuncuların gördüğü 3D karaktere senkronlanır.
- 3D sahnede 4 operatör birbirinden net biçimde ayırt edilir (miğfer / saç+kulaklık / bandana+sarkan bağcık+açık kol / bere+sakal), Kırmızı (`#DA463E` şerit) ve Mavi (`#3B82F6` şerit) takım ayrımı nettir, can/hız/hitbox tüm operatörlerde eşittir ve botlar 4 operatörden rastgele atanır.

### C. AVM Haritası — Terk Edilmiş Endüstriyel Arena Görsel Yenilemesi
- `AVM_MAP_COLLIDERS` (`36×52 m`, 58 çarpışma kutusu), siper yerleri ve `MinimapRadar` geometrisi **hiç değişmemiştir** (takılma/görünmez duvar regresyonu yok).
- 14 `MapMaterialId` dokusunun tamamı (`32×32`, `NearestFilter`) yeni endüstriyel harabe paletine (koyu yıpranmış beton zemin, çatlak/paslı tuğla-beton duvar, çelik ızgara tavan + amber/kırmızı ışıklar, sarı-siyah tehlike şeritli kolon, askeri ahşap/metal sandıklar, paslı variller, kırmızı/mavi taktik spawn şeritleri) güncellenmiştir.
- Sıcak amber/kırmızı vurgulu ışıklandırma + hafif sis altında Kırmızı ve Mavi operatör silüetleri her koridorda ve köşede yüksek kontrastla okunur.

### D. `Barrett M82` (`sniper`) & Tam Ekran `.sniper-scope-overlay`
- Kesin istatistikler doğrulanır: Kafa `100` (tek vuruş öldürme), Üst Gövde `80`, Alt Gövde `70`, `5 / 25`, `0.75/sn` (`~1.33 sn`, yarı oto), `2.6 sn` reload, `0.90×` hareket hızı, falloff `55–80 m` (`min 0.95`, `max 85 m`).
- Sağ tık (tablette ADS) ile tam ekran `.sniper-scope-overlay` açılır: siyah vinyet, ince artı kılı + 4 yön mil-dot, kırmızı merkez nokta, `3.2×` FOV zoom (`23.44°`), 1P model gizli, fare hassasiyeti `~0.42×`, `adsSpreadRad: 0.0006` yüksek isabet; dürbünsüz yüksek hip-fire sapması (`0.045 / 0.075 / 3.0×`).
- Şarjör değişimi, slot değişimi, `Q` can iğnesi, ölüm veya `Esc` açılışında dürbün otomatik kapanır.
- 1P/3P 3D model, `64×24` `WeaponPixelSprite`, Kill Feed `48×18` / `36×14 px` ikonu, Sağ Üst Holografik Silah Vitrini (`Hasar %100`, `Atış Hızı %22`, `Menzil %100`), 4'lü `WeaponCardGrid`, Poligon `[4] Barrett M82` ve ağır `.50 BMG` + sürgü sesi sorunsuz çalışır.
- `Yıkıcı Mod` (`shotgun_only`) aktifken `Barrett M82` hem UI'da kilitli hem sunucuda yasaklıdır (yalnızca `Beretta DT11` + Bıçak + `Q` İğne).

### E. Responsive Doğrulama & Sıfır Regresyon
- **`1920×1080`**, **`1440×900`**, **`1280×800`**, **`1024×768`** ve **`390×844`** kırılımlarında `OYNA`, `SİLAHLAR` (4 kart), `OPERATÖRLER` (4 kart), `ODALAR`, Bekleme Lobisi, `DeployOverlay` ve `DeathOverlay` için yatay taşma **`0 px`**.
- **`Kwc M11 Uzi`** yazımı tüm ekranlarda (`text-transform: none`) korunur; `Q` Can İğnesi, `E` boş, `MinimapRadar`, `BOT` rozeti ve tek kaynaklı oyun içi `Esc` kapanışı sıfır regresyonla çalışır.
