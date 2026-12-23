# breakshooter v0.3 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından onaylanan 12 maddelik `v0.3` oynanış, silah dengesi, bıçak/bomba, görsel/ses ve maç sonu MVP kapsamı için **Tasarımcı -> Backend -> Frontend -> QA/Reviewer -> Release/DevOps** ekiplerinin tek doğruluk kaynağıdır.

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.3'`
- **Paket Sürümleri (`package.json`)**: `0.3.0` (`root`, `shared`, `backend`, `frontend`)
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **Korunan Canlı Güvenlik Ayarları**: `TRUST_PROXY=1`, `CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip`, sıkı `CORS_ORIGIN` allowlist, IP bazlı oda şifre limiti (`rateLimiter.ts`) ve `v0.2` tablet/telefon uyumluluğu korunur.

---

## 1. Hızlı Koşma (Stamina) Dengesi ve Alt Orta Bar (#1)

### Fizik Sabitleri (`shared/src/constants.ts`, `shared/src/physics.ts`)
- `maxStamina: 100`
- **Tam koşu süresi = 3.0 saniye**: `staminaDrainPerSec = 100 / 3` (`33.3333...` / sn)
- **Sıfırdan tam dolum süresi = 10.0 saniye**: `staminaRegenPerSec = 10` (10 / sn), `staminaRegenDelaySec = 0` (koşmayı bıraktığı anda düzenli 10/sn dolum başlar; 0 -> 100 tam **10.0 saniye** sürer).
- **Yorgunluk eşiği (`staminaExhaustedRecoveryThreshold`)**: `20` (stamina 0'a indiğinde `sprintExhausted = true` olur; tekrar koşabilmek için en az %20 yani 2.0 sn dolması gerekir).
- Sadece ayakta (`!isCrouching`) + hareket girdisi varken + `sprint` basılıyken harcanır; deterministik sunucu + istemci fiziği aynı sabitleri kullanır.

### HUD Yerleşimi (`frontend/src/components/MatchHud.tsx`, `global.css`)
- Hızlı koşma barı sol alttaki can göstergesinden **çıkarılır** ve ekranın **alt orta kısmına** taşınır (`bottom: 24px; left: 50%; transform: translateX(-50%)`).
- Oyuncu canlıyken/Poligon'da alt orta kısımda temiz, kutusuz pixel-art çerçevesiz ince bar + opsiyonel minimal koşu ikonu/etiketi ile görünür; koşarken ve dolarken doluluk akıcı güncellenir, yorgunluk durumunda (`sprintExhausted`) kırmızı/uyarı rengi ve %20 eşik çentiği belirginleşir.
- Tablet ve telefon düzenlerinde dokunmatik butonlar, izleyici alt çubuğu veya nişangah ile çakışmayacak şekilde konumlanır.

---

## 2. Hasar Alınca Köşelerde Yumuşak Kırmızı Yanıp Sönme (#2)

- Karakter hasar aldığında (`match:damage_taken`) ekranın **4 köşesinde yumuşak kırmızı ışık/vinyet** (radial corner glow) yanıp söner.
- Etki şiddeti alınan hasara orantılıdır (hafif vuruşta yumuşak parlama, yüksek hasar / pompalı / bıçak darbesinde daha belirgin yumuşak nabız).
- `<= 30 HP` kritik can durumunda köşelerde çok hafif, oyuncuyu rahatsız etmeyen düşük ritimli kırmızı uyarı nefesi sürer.
- Mevcut hasar yön yayı (`damage-arc-svg`) ve hafif ekran sarsıntısıyla birlikte çakışmadan çalışır; orta nişangah alanını asla kapatmaz.

---

## 3. Sağ Tık 1.25x Yakınlaştırma — Bas/Bırak (#3)

- **Kontrol**: Sağ fare tuşu (`button === 2`) **basılı tutulduğu sürece** aktif, bırakıldığında kapanır (hold-to-ADS). Oyun alanında sağ tık bağlam menüsü (`contextmenu`) engellenir.
- **Yakınlaştırma oranı**: **1.25x** (`ADS_ZOOM_FACTOR = 1.25`).
  - Kamera taban görüş açısı `75°`, yakınlaştırma hedef görüş açısı **`60°`** (`75 / 1.25 = 60°`); giriş ve çıkış ~`110ms` yumuşak interpolasyonla geçer.
  - Yakınlaştırmadayken fare hassasiyeti `1 / 1.25 = 0.80` katsayısıyla dengelenir.
  - 1P silah modeli nişan alma eksenine hafifçe yaklaşır/ortalanır; nişangah açıklığı hafifçe daralır.
- **Kısıtlar / Otomatik Kapanma**:
  - Yalnızca ana silahlarda (`primary` slot: `shotgun`, `rifle`, `smg`) çalışır.
  - `knife` veya `grenade` seçiliyken, şarjör değiştirirken (`isReloading`), ölüyken, izleyiciyken, ESC menüsü açıkken veya odak kaybedildiğinde (`blur` / pointer lock çıkışı) otomatik kapanır.
  - Tablet düzeninde sağ kontrol kümesine ergonomik dokunmatik **Yakınlaştır** (basılı tut / bırak) tuşu eklenir.

---

## 4. Silah Dengesi (-%10), Pompalı 4 Fişek ve UZI 96 Yedek (#6, #7, #8)

| WeaponId | Tüfek Tipi (`typeLabel`) | Silah Adı (`name`) | v0.2 Hasar | **v0.3 Hasar** | **Şarjör (`magazineSize`)** | **Yedek (`reserveAmmo`)** | Toplam |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `shotgun` | Pompalı Tüfek | Beretta Superpoze | `8 × 11` (88) | **`8 × 10` (80)** | **`4`** | **`24`** | `28` |
| `rifle` | Tam Otomatik Tüfek | Sarsılmaz MPT-76 | `19` | **`17`** | **`30`** | **`90`** | `120` |
| `smg` | Hafif Makineli Tüfek | M11 UZI | `12` | **`11`** | **`32`** | **`96`** | `128` |

- Diğer ateş hızı, menzil, düşüş ve havada dağılım parametreleri korunur; tüm lobide/deploy/ölüm/HUD kartlarında güncel `v0.3` değerleri dinamik olarak `WEAPONS` sabitlerinden okunur.

---

## 5. Gerçekçi Şarjör Değiştirme Sesi & 1P Animasyonları + Kırmızı 12 Cal Pixel-Art Fişek (#4, #7)

### Ses (`frontend/src/game/AudioEngine.ts`)
- Her ana silahın şarjör değiştirme sesi aşamalı ve mekanik olarak gerçekçi tasarlanır:
  - **Sarsılmaz MPT-76**: Mandal klik + metalik şarjör çıkarma sürtünmesi + yeni şarjör tok oturtma + kurma kolu çekme/bırakma yay sesi.
  - **M11 UZI**: Kabza kilidi tıkı + hızlı uzun şarjör çıkarma/takma + üst sürgü tok metalik şakırtısı.
  - **Beretta Superpoze**: Üst mandal/namlu kırma metalik açılış + **eksik fişek sayısı kadar (1–4 adet)** her bir 12 cal fişeğin hazneye oturma tıkı + namlunun tok kapanma/kilitlenme sesi.
- Slot değiştirme veya ölümle şarjör iptal edildiğinde zamanlanmış ara sesler temizlenir.

### 1P Şarjör Animasyonları (`frontend/src/game/WeaponModels.ts`, `GameEngine.ts`)
- `reloadProgress` (`0 -> 1`) ve şarjör başlangıcında kaydedilen `reloadShellCount` (`1..4`) ile sürülür:
  - **Sarsılmaz MPT-76**: Silah hafifçe sola/yukarı yatar; 3D şarjör aşağı çıkıp yeni şarjör yukarı oturur; son aşamada kurma kolu geriye çekilip bırakılır ve silah nişan pozisyonuna döner.
  - **M11 UZI**: Kompakt gövde yan yatar; kabza içi şarjör aşağı çıkarılıp hızlıca geri takılır; üst kurma topuzu geriye kayıp yerine oturur.
  - **Beretta Superpoze (Kırmızı 12 Cal Pixel-Art Fişek Animasyonu)**:
    - Açılış aşaması (`0.00–0.20`): Namlu grubu menteşeden öne/aşağı kırılır, hazne görünür hale gelir.
    - Dolum aşaması (`0.20–0.80`): Eksik fişek sayısı kadar (`1..4`) **kırmızı gövdeli, pirinç dipli 12 kalibre pixel-art fişek** (`#DA463E` / `#B82822` kırmızı kovan, `#E4B84D` pirinç dip tablası, `#6E1616` koyu uç, keskin `NearestFilter` pixel-art doku + düşük poli blok geometri) sırayla aşağıdan/yandan hazneye sürülerek yerleştirilir; her fişek girişinde silah hafif mikro-tepki verir.
    - Kapanış aşaması (`0.80–1.00`): Kırılan namlu tok biçimde yukarı kapanır ve nişan konumuna kilitlenir.
- Merkezdeki dairesel şarjör halkası (`CenterReloadRing`) aynı `reloadProgress` ile senkron çalışır.

---

## 6. Belirgin Rakip İsabet Sesi (#5)

- Rakibe mermi, bıçak veya bomba hasarı verildiğinde (`match:hit_confirm` ve Poligon hedef vuruşu) silah patlamasının arasından hemen seçilen **keskin, belirgin, tatmin edici isabet onay sesi** çalar.
- Normal isabet ile **öldürücü vuruş (`isKill: true`)** sesi net biçimde ayrılır (öldürmede belirgin çift tınılı bitiriş onayı).
- Duvar/zemin isabet sesi (mat beton/fayans çarpması) ile frekans ve tını olarak tamamen ayrıdır; oyuncu rakibi vurduğunu göz ucuyla bile görmeden kulakla anında hisseder.

---

## 7. Bıçak ve El Bombası + Scroll ile Ekipman Geçişi (#9, #10, #11)

### Ekipman Slot Sistemi (`shared/src/types.ts`, `shared/src/constants.ts`)
- `EquipmentSlot = 'primary' | 'knife' | 'grenade'`
- `CombatSourceId = WeaponId | 'knife' | 'grenade'` (Kill Feed, `PlayerDeathInfo`, `MatchDamageTakenEvent` alanlarında kullanılır; lobi/deploy ana silah seçimi `WeaponId` olarak kalır).

### Bıçak (`KNIFE_CONFIG`)
- **Hasar**: **`50`** (2 darbede 100 can öldürür).
- **Menzil**: `2.3` metre (`rangeMeters: 2.3`).
- **Saldırı sıklığı**: `1.6` darbe/sn (`cooldownMs: 625`).
- **Hareket hızı çarpanı**: `1.12` (bıçak eldeyken +%12 hız).
- **Doğrulama (Sunucu Otoritesi)**:
  - Ateş/saldırı cooldown, oyuncu canlılığı ve duvar arkası engel (`raycastMap`) sunucuda kontrol edilir.
  - Yakın menzilde adil hissiyat için nişan ekseni + hafif açısal tarama konisi (`~22°`) içinde duvarla engellenmeyen en yakın düşmana 50 hasar uygulanır (dost ateşi yok, spawn protection engeller).
- **Görsel & Ses**: 1P pixel-art taktik bıçak + çapraz savurma animasyonu, 3P elde görünen bıçak, savurma sesi (`swoosh`) + isabet anında belirgin bıçak darbe + hit confirm sesi.

### El Bombası (`GRENADE_CONFIG`)
- **Adet**: Her doğuşta (`deploy` / `respawn`) **`1` adet** (`maxCarry: 1`). Poligon Antrenman'da atıldıktan **`4.0` saniye** sonra otomatik 1'e yenilenir.
- **Tam isabet hasarı**: **`30`** can (`maxDamage: 30`).
- **Etki alanı ve düşüş**:
  - Tam hasar yarıçapı: `1.5` metre (`fullDamageRadiusMeters: 1.5`) -> **`30` can**.
  - Dış patlama yarıçapı: `5.0` metre (`blastRadiusMeters: 5.0`) -> `1.5m..5.0m` arası doğrusal düşüşle minimum **`8`** can (`minDamage: 8`).
  - Oyuncuya fiziksel doğrudan çarpma veya `<= 1.5m` patlama tam **30 can** götürür.
- **Fünye & Fizik**:
  - Fünye süresi: `2.0` saniye (`fuseSeconds: 2.0`).
  - Fırlatma hızı: `15.5` m/s (`throwSpeed: 15.5`), dikey ek itiş `+2.8` m/s (`throwUpwardBoost: 2.8`), yerçekimi `18.0` m/s², sekme katsayısı `0.42`, zemin sürtünmesi `0.72`, yarıçap `0.12` m.
  - Paylaşımlı deterministik `stepGrenadePhysics` fonksiyonu (`shared/src/physics.ts`) ile 60 Hz sunucu simülasyonu ve Poligon birebir aynı fiziği çalıştırır.
- **Güvenlik & Adalet**:
  - Patlama anında merkezden (`y + 0.15m`) düşman gövdesine (`raycastMap`) görüş hattı kontrolü yapılır; kalın duvar/siper arkasındaki oyuncular hasar almaz.
  - Dost ateşi yok; varsayılan olarak oyuncunun kendi bombası kendisine hasar vermez; spawn protection hasarı engeller.
  - Sunucu her oyuncu için bomba stoğunu (`grenades: 0 | 1`) tutar; 0 iken gelen `player:throw_grenade` isteklerini sessizce reddeder (rate-limited).
  - Fırlatma sonrası `grenades` 0 olur ve oyuncu kısa fırlatma animasyonunun (~`250ms`) ardından otomatik olarak **`primary`** slota döner.
- **Ağ Replikasyonu**:
  - `MatchSnapshot` içinde aktif havadaki/yerdeki bombalar (`grenades: GrenadeNetState[]`) yer alır.
  - Patlama anında odaya `match:grenade_explode` olayı yayınlanır (`id, ownerId, team, position, radius`); istemcide nesne havuzlu pixel-art patlama flaşı/parçacıkları ve tok patlama sesi tetiklenir.

### Fare Scroll ve Kısayollarla Geçiş (#11)
- **Fare tekerleği (`wheel`)**: Oyun içinde döngüsel olarak `primary -> knife -> grenade -> primary` (yukarı/aşağı çift yönlü) geçiş yapar.
  - Bomba stoğu `0` ise `grenade` slotu atlanır (`primary <-> knife`).
  - Trackpad / yüksek hassasiyetli farelerde istenmeyen çift atlamayı önlemek için yumuşak scroll eşiği/debounce (~`85ms`) uygulanır.
- **Klavye kısayolları**:
  - Çok oyunculu maçta: `1` Ana Silah, `2` Bıçak, `3` El Bombası, `Q` son iki slot arası hızlı geçiş.
  - Poligon Antrenman'da: `1 / 2 / 3` ana silahı seçer ve `primary` slota geçer; `4` Bıçak, `5` El Bombası; **Fare Scroll** her iki modda da `Ana Silah <-> Bıçak <-> Bomba` arasında döner.
- **Tablet**: Sağ alt/yan ergonomik dokunmatik slot şeridi (`Silah`, `Bıçak`, `Bomba (1/0)`).
- **Slot değişim kuralı**: Şarjör doldurulurken başka slota geçilirse şarjör doldurma iptal edilir, sağ tık yakınlaştırma kapanır; `player:switch_slot` sunucuya gönderilir ve 3P karakter modeli diğer oyunculara elindeki bıçak veya bombayı gösterir.

---

## 8. Maç Sonu Genel Tablo ve MVP Gösterimi (#12)

### Sunucu Hasar Takibi ve MVP Hesabı (`shared/src/types.ts`, `backend/src/match/MatchEngine.ts`)
- Sunucu her oyuncu için maç boyunca rakiplere uygulanan gerçek can hasarını (`damageDealt`, kurbanın o anki kalan canını aşmayacak şekilde) toplar.
- `PlayerNetState` içine `damageDealt`, `activeSlot`, `grenades` alanları eklenir.
- `PlayerMatchStat` alanları:
  - `id`, `nickname`, `team`, `kills`, `deaths`, `damageDealt`, `kdRatio`, `ping`
- **Genel sıralama ve MVP kuralı** (deterministik):
  1. En yüksek `kills`
  2. Eşitlikte en yüksek `damageDealt`
  3. Eşitlikte en düşük `deaths`
  4. Eşitlikte kazanan takım oyuncusu (`team === winnerTeam`)
  5. Eşitlikte alfabetik `nickname`
- `MatchEndedEvent` içine:
  - `mvp: MatchMvpInfo | null` (`playerId, nickname, team, kills, deaths, damageDealt, kdRatio`)
  - `stats: PlayerMatchStat[]` (tüm aktif oyuncular yukarıdaki genel sıralamaya göre dizilmiş).

### Maç Sonu Arayüzü (`frontend/src/components/MatchEndOverlay.tsx`)
- Kazanan takım ve skor bandının hemen altında öne çıkan **MVP Vurgu Kartı**:
  - Altın taç/yıldız rozeti + **"MAÇIN MVP'Sİ"** etiketi
  - MVP oyuncunun adı, takım rengi, **Öldürme**, **Ölme**, **K/D** ve **Toplam Hasar** değerleri
- Altında **Genel Sıralama Tablosu** (tüm oyuncular tek sıralı tabloda):
  - Sütunlar: **# (Sıra)**, **Takım**, **Oyuncu** (MVP rozeti, Host tacı, `(Sen)` etiketi), **Öldürme**, **Ölme**, **K/D**, **Hasar**, **Ping**.
- Mevcut 15 sn AFK host geri sayımı, `Odadan Çık` ve `Tekrar Oyna (Lobiye Dön)` butonları korunur.
- Ana Sayfadaki **Nasıl Oynanır** kartı yeni kontrolleri (`Sağ Tık` 1.25x Yakınlaştır, `Scroll` Silah/Bıçak/Bomba) içerecek şekilde güncellenir.

---

## 9. Ağ Protokolü Ekleri (`shared/src/protocol.ts`)

### Client -> Server
- `'player:switch_slot'`: `(payload: { slot: EquipmentSlot }, ack?: AckCallback<{ slot: EquipmentSlot }>) => void`
- `'player:melee'`: `(payload: PlayerShootPacket) => void` (aynı `seq, clientTimeMs, yaw, pitch` biçimiyle veya `PlayerActionPacket`)
- `'player:throw_grenade'`: `(payload: PlayerShootPacket) => void`

### Server -> Client
- `'match:melee'`: `(event: MatchMeleeEvent) => void` (3P bıçak savurma animasyonu ve yakın ses için)
- `'match:grenade_explode'`: `(event: MatchGrenadeExplodeEvent) => void` (patlama efekti ve sesi için)
- `MatchSnapshot` içine `grenades: GrenadeNetState[]` eklenir.
- `MatchHitConfirmEvent` içine opsiyonel `source?: CombatSourceId` eklenir (bıçak/bomba/silah vuruş ses ayrımı için).

---

## 10. Kalite ve Kabul Kriterleri
- `npm run typecheck`, `npm test`, `npm run build` sıfır hata ile geçer.
- Yeni birim/entegrasyon testleri: 3 sn / 10 sn stamina, %10 silah nerf + pompalı 4 mermi + UZI 96 yedek, bıçak 50 hasar + duvar engeli + cooldown, bomba 1 adet + 30 tam hasar + duvar engeli + 0 stoğa düşme/yeniden doğuşta yenilenme, slot geçişi + reload iptali, maç sonu genel tablo + MVP sıralaması.
- Headless tarayıcı/E2E doğrulamasında masaüstü (`1280×800`), tablet (`1024×768`) ve telefon (`390×844`) görünümlerinde 0 konsol hatası, alt orta stamina barı, köşe hasar vinyeti, sağ tık 1.25x zoom, 12 cal fişek reload, scroll slot değişimi ve maç sonu MVP tablosu doğrulanır.
