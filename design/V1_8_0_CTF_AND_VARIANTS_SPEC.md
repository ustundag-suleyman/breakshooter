# Breakshooter v1.8.0 — Bayrak Taşıma (CTF), Maç Varyantları & Sniper Modu Tasarım Şartnamesi

> **Sürüm:** `v1.8.0`  
> **Durum:** Onaylı Kapsam — Geliştirmeye Hazır Nihai Tasarım Spesifikasyonu  
> **Kapsam:** Ortogonal Oyun Modu (`Takımlı Ölüm Maçı` / `Bayrak Taşıma`) × Maç Varyantı (`Standart` / `Pompalı Modu` / `Sniper Modu`) mimarisi, 4 haritada tam Bayrak Taşıma (CTF) kuralları ve doğrulanmış koordinatları, 3D bayrak/kaide/sırt bayrağı tasarımı, HUD, minimap, ses/anons olayları, skor/MVP ve CTF + Sniper bot yapay zekâsı.  
> **İlgili İş Bölümü Belgesi:** `design/HANDOFF_SPLIT_V1_8_0.md`

---

## 1. Ortogonal Mod & Varyant Mimarisi

v1.8.0 ile birlikte **Oyun Modu** (maçın kazanma hedefi) ve **Maç Varyantı** (silah/ekipman kısıt kuralı) birbirinden tamamen bağımsız iki eksen haline getirilir.

### 1.1 Oyun Modu (`MatchMode` / `matchMode`)

| ID (`MatchMode`) | Görünen Ad | Kısa Rozet | Durum | Özet |
|---|---|---|---|---|
| `team_deathmatch` | **Takımlı Ölüm Maçı** | `TDM` | **Aktif** (Varsayılan) | Kırmızı vs Mavi · Öldürme hedefine ulaşan veya süre sonunda önde olan takım kazanır |
| `capture_the_flag` | **Bayrak Taşıma** | `BAYRAK` | **Aktif (Yeni)** | Rakip bayrağını üssünden kap, kendi bayrağın üssündeyken teslim et |
| `bomb_defusal` | **Bomba Kurma** | — | Pasif (`Çok yakında`) | Bomba noktasını kur veya süre dolmadan imha et |

- **Geriye Dönük Uyumluluk:** `matchMode` alanı ağ paketlerinde/payload'larda gelmezse sunucu varsayılan olarak `'team_deathmatch'` kabul eder.
- **Harita Uyumluluğu:** `capture_the_flag` mevcut 4 aktif haritanın tamamında (`avm_food_court`, `abandoned_port`, `desert`, `snow_base`) ve o haritanın desteklediği tüm maç formatlarında (`1v1`, `2v2`, `4v4`, `6v6`) oynanabilir.

### 1.2 Maç Varyantı (`GameMode` / `gameMode`)

Mevcut wire alanı adı (`gameMode`) korunur; eski `Yıkıcı Mod` etiketi tüm arayüzde **Pompalı Modu** olarak güncellenir ve üçüncü varyant olarak **Sniper Modu** eklenir:

| ID (`GameMode`) | Görünen Ad | Kısa Rozet | Açıklama (`GAME_MODE_DESCRIPTIONS`) | Aktif Slotlar | Kilitli Ana Silah |
|---|---|---|---|---|---|
| `standard` | **Standart** | *(rozetsiz)* | `Tüm silahlar ve ekipmanlar açık` | `primary`, `pistol`, `knife`, `grenade` + `Q İğne` | Yok (`null`) |
| `shotgun_only` | **Pompalı Modu** | `Pompalı Modu` | `Sadece Pompalı · Beretta DT11 + Bıçak + Q İğne` | `primary`, `knife` + `Q İğne` | `'shotgun'` (`Beretta DT11`) |
| `sniper_only` | **Sniper Modu** | `Sniper Modu` | `Sadece Sniper · Barrett M82 + Bıçak + Q İğne` | `primary`, `knife` + `Q İğne` | `'sniper'` (`Barrett M82`) |

#### Sniper Modu (`sniper_only`) Kesin Oynanış Kuralları
1. **Sunucu Otoriter Silah Kilidi:** Oda `sniper_only` iken tüm insan oyuncular ve botlar lobiye katıldığında, maç başladığında ve yeniden doğduğunda sunucu tarafından zorunlu olarak `weaponId: 'sniper'` (`Barrett M82`) silahına kilitlenir.
2. **Ekipman Kısıtı:** `pistol` (Slot 2 — Tisaş M1911) ve `grenade` (Slot 4 — El Bombası) tamamen kapalıdır (`pistolAmmo = 0`, `pistolReserveAmmo = 0`, `grenades = 0`). `player:switch_slot` ile `pistol` veya `grenade` seçilmeye çalışılırsa sunucu `INVALID_SLOT` hatası döner; `player:throw_grenade` reddedilir.
3. **Aktif Ekipmanlar:** Slot 1 (`Barrett M82`), Slot 3 (`Taktik Bıçak`) ve `Q` (`Can İğnesi`, her doğuşta 1 adet `+50 HP`).
4. **Silah Seçim Arayüzü (`WeaponCardGrid` & `DeathOverlay`):**
   - `shotgun_only` iken yalnızca `Beretta DT11` seçili/aktif, diğer 3 kart kilitli; üst not: `Pompalı Modu (Sadece Pompalı): Yalnızca Beretta DT11, Taktik Bıçak ve Can İğnesi (Q) aktiftir.`
   - `sniper_only` iken yalnızca `Barrett M82` seçili/aktif, diğer 3 kart kilitli; üst not: `Sniper Modu (Sadece Sniper): Yalnızca Barrett M82, Taktik Bıçak ve Can İğnesi (Q) aktiftir.`
5. **HUD Slot Şeridi (`MatchHud`):** Hem `shotgun_only` hem `sniper_only` (`isRestrictedMode`) modlarında sağ alt ekipman şeridinde yalnızca `[1]` (ana silah) ve `[3]` (Bıçak) slotları gösterilir; `[2]` Tabanca ve `[4]` Bomba gizlenir.
6. **Rozet Stilleri:**
   - `Pompalı Modu`: Mevcut amber-turuncu taktik rozet (`.badge-variant-shotgun`, `#F59E0B` vurgu, `#FDE68A` metin — mevcut `.badge-destructive-mode` ile uyumlu).
   - `Sniper Modu`: Keskin camgöbeği-çelik taktik rozet (`.badge-variant-sniper`, `rgba(56, 189, 248, 0.16)` dolgu, `rgba(56, 189, 248, 0.55)` kenarlık, `#7DD3FC` metin).
   - `Bayrak Taşıma` oyun modu rozeti: Altın-zümrüt/taktik bayrak rozeti (`.badge-mode-ctf`, `rgba(251, 191, 36, 0.16)` dolgu, `rgba(251, 191, 36, 0.55)` kenarlık, `#FDE68A` metin + mini pixel bayrak glifi).

### 1.3 Kombinasyon Matrisi & Maç Bitiş Koşulları

| `MatchMode` | `GameMode` (Varyant) | Desteklenen `MatchEndCondition` | Varsayılan Bitiş | Uzatma Kuralı |
|---|---|---|---|---|
| `team_deathmatch` | `standard` / `shotgun_only` / `sniper_only` | `1v1/2v2`: `kills_10`, `kills_25`, `time_300`, `time_600` · `4v4/6v6`: `kills_50`, `kills_75`, `kills_100`, `time_600`, `time_900`, `time_1200`, `time_1800` | `kills_25` (`1v1/2v2`) / `kills_50` (`4v4/6v6`) | Süre dolunca eşitlikte **SON VURUŞ** (ilk öldürme kazanır) |
| `capture_the_flag` | `standard` / `shotgun_only` / `sniper_only` | Tüm formatlarda: **`flags_3`** (`3 Bayrak`, `900 sn` / 15 dk) ve **`flags_5`** (`5 Bayrak`, `1200 sn` / 20 dk) | **`flags_3`** | Seçilen süre dolunca skor önde olan kazanır; eşitse **ALTIN BAYRAK** (ilk bayrak teslimi kazanır) |

- **Otomatik Geçiş Kuralı (UI & Backend):**
  - Kullanıcı/Host `Oyun Modu`'nu `team_deathmatch` → `capture_the_flag` yaptığında `endCondition` otomatik olarak `'flags_3'` değerine geçer (mevcut değer `flags_3`/`flags_5` değilse).
  - Kullanıcı/Host `capture_the_flag` → `team_deathmatch` yaptığında `endCondition` o harita/formatın varsayılan TDM koşuluna (`getDefaultEndConditionForFormat(format)`) döner.

---

## 2. Bayrak Taşıma (CTF) Oynanış Kuralları & Durum Makinesi

### 2.1 Temel Sabitler (`CTF_CONFIG`)

| Parametre | Değer | Açıklama |
|---|---|---|
| `pickupRadiusMeters` | `2.0` | Düşman bayrağını alma, kendi düşen bayrağını iade etme ve kendi kaidesine teslim etme yatay/3D yarıçapı |
| `maxInteractDeltaY` | `1.8` | 2.5D kat güvenliği: oyuncunun `y` konumu ile bayrağın `y` konumu arasındaki maksimum dikey fark (2. kat köprüden zemin bayrağı alınamaz) |
| `dropReturnSeconds` | `20.0` | Yerde düşmüş bayrağa kimse dokunmazsa otomatik üsse dönme süresi |
| `carrierSpeedMultiplier` | `0.90` | Bayrak taşıyıcısına uygulanan ek hareket hızı çarpanı (%10 hız cezası) |
| `enemyCarrierPingIntervalMs` | `2000` | Düşman bayrak taşıyıcısının konumunun minimapta (ve son-konum 3D pininde) güncellenme periyodu |
| `enemyCarrierPingVisibleMs` | `1400` | Her 2 sn'lik düşman taşıyıcı ping nabzının görünür kalma süresi |
| `matchTimeLimitSeconds` | `900` *(CTF fallback; seçili bitiş koşulunun gerçek maç süresi `MATCH_END_CONFIG[endCondition].durationSeconds` alanından gelir)* | `flags_3`: 15 dk; `flags_5`: 20 dk maç tavanı |
| `captureResetDelayMs` | `0` *(anında üste)* | Teslim anında her iki bayrak anında `at_base` durumuna döner (1.8 sn kutlama anonsu eşliğinde) |
| `defaultTargetFlags` | `3` | Varsayılan hedef bayrak skoru (`flags_3`) |

### 2.2 Bayrak Durum Makinesi (Her Takımın Bayrağı İçin Bağımsız)

Her iki takımın kendi bayrağı vardır: **Kırmızı Bayrak** (Kırmızı üs kaidesine ait, Mavi takım tarafından çalınır) ve **Mavi Bayrak** (Mavi üs kaidesine ait, Kırmızı takım tarafından çalınır).

```mermaid
stateDiagram-v2
    [*] --> at_base: Maç Başlangıcı / Skor Sonrası
    at_base --> carried: Rakip canlı oyuncu (<= 2.0 m, intro bitmiş)
    carried --> at_base: Taşıyıcı kendi kaidesine teslim eder (kendi bayrağı at_base ise)
    carried --> dropped: Taşıyıcı ölür veya odadan ayrılır
    dropped --> carried: Rakip canlı oyuncu (<= 2.0 m)
    dropped --> at_base: Sahibi takımdan canlı oyuncu (<= 2.0 m) [Anında İade]
    dropped --> at_base: 20.0 sn hareketsizlik [Otomatik İade]
```

### 2.3 Kritik Kural Detayları & Uç Durumlar (Edge Cases)

1. **Helikopter İniş Kilidi (`introActive`):** `introRemainingMs > 0` iken hiçbir bayrak alma, iade veya teslim işlemi tetiklenmez. Bayraklar üs kaidelerinde görsel olarak hazırdır; etkileşim iniş tamamlandığında başlar.
2. **Spawn Protection Etkileşimi:**
   - Canlı bir oyuncu **düşman bayrağını aldığında** (`at_base → carried` veya `dropped → carried`), üzerinde doğuş koruması varsa `spawnProtected = false` ve `spawnProtectionRemainingMs = 0` olarak anında düşer.
   - Bir oyuncu kendi takımının düşmüş bayrağına dokunarak **iade ettiğinde** (`dropped → at_base`) doğuş koruması düşmez (üs içi adil savunma).
3. **Teslim (Capture) Şartı:**
   - Oyuncu rakip bayrağını taşıyor (`enemyFlag.carrierId === player.id`) VE kendi üs kaidesine `<= 2.0 m` (`|player.y - ownBase.y| <= 1.8 m`) mesafeye ulaşıyor.
   - **Zorunlu Koşul:** Kendi takımının bayrağı **`at_base`** durumunda olmalıdır.
   - Kendi bayrağı `carried` veya `dropped` ise teslim gerçekleşmez; taşıyıcıya HUD'da `KENDİ BAYRAĞINI ÖNCE İADE ET` uyarısı gösterilir ve bayrağı teslim edebilmesi için kendi bayrağının üsse dönmesi beklenir. Kendi bayrağı üsse döndüğü anda taşıyıcı hâlâ kendi kaidesinin `2.0 m` yarıçapındaysa teslim o tick'te otomatik tamamlanır!
   - Teslim gerçekleştiğinde:
     - Taşıyıcı takımın bayrak skoru (`scoreRed` veya `scoreBlue`) `+1` artar (CTF'de `scoreRed`/`scoreBlue` bayrak teslim sayısıdır; öldürmeler `kills` istatistiğine yazılır, takım skorunu artırmaz!).
     - Taşıyıcının `flagCaptures += 1`.
     - **Her iki bayrak** (`red` ve `blue`) üs kaidelerine (`at_base`) sıfırlanır.
     - `match:ctf_event` (`kind: 'capture'`) yayınlanır.
     - Eğer `status === 'overtime'` (**ALTIN BAYRAK**) ise maç o anda teslim eden takım lehine `isOvertimeWin: true` ile biter.
     - Değilse ve takım skoru `targetFlags` (`3` veya `5`) değerine ulaştıysa maç `isOvertimeWin: false` ile biter.
4. **Düşürme (Drop) & Güvenli Zemin Konumu:**
   - Taşıyıcı öldüğünde (`applyKill`) veya odadan ayrıldığında (`removePlayer`) bayrak `dropped` durumuna geçer, `dropReturnRemainingMs = 20_000` başlatılır.
   - **Zemine Oturtma:** Bayrağın havada veya duvar içinde kalmaması için sunucu taşıyıcının `(x, y + 0.4, z)` noktasından aşağı yönlü `raycastMap` (`dir = (0, -1, 0)`, `maxDist = 30`) atar; çarpılan üst yüzey `groundY` (bulunamazsa `0`) alınır ve `(x, z)` harita `bounds` içine `0.6 m` iç marjla kenetlenir.
   - `match:ctf_event` (`kind: 'drop'`) yayınlanır.
5. **İade (Return):**
   - **Anında İade:** Bayrağın sahibi takımdan canlı, `awaitingDeploy === false` bir oyuncu düşen bayrağa `<= 2.0 m` (`|Δy| <= 1.8 m`) temas ettiğinde bayrak anında `at_base` konumuna döner, oyuncunun `flagReturns += 1` olur ve `match:ctf_event` (`kind: 'return'`, `autoReturn: false`) yayınlanır.
   - **20 sn Otomatik İade:** `dropReturnRemainingMs` `0`'a indiğinde bayrak üssüne döner (`match:ctf_event`, `kind: 'return'`, `autoReturn: true`, `actorId: null`).
6. **Taşıyıcı Hareket Hızı Çarpanı:**
   - Mevcut `getMoveSpeedMultiplier(player)` sonucu bayrak taşıyan oyuncu için `× 0.90` ile çarpılır (hem sunucu `MatchEngine` hem istemci `PredictionController` birebir aynı formülü kullanır — sıfır geri sarma / rubber-banding!):
     - `Sarsılmaz MPT-76` / `Beretta DT11`: `1.00 × 0.90 = 0.90` (`4.95 m/s`)
     - `Kwc M11 Uzi`: `1.10 × 0.90 = 0.99` (`5.445 m/s`)
     - `Barrett M82`: `0.72 × 0.90 = 0.648` (`3.564 m/s`)
     - `Tisaş M1911`: `1.08 × 0.90 = 0.972` (`5.346 m/s`)
     - `Taktik Bıçak`: `1.12 × 0.90 = 1.008` (`5.544 m/s` — bıçakla kaçış taktiği ödüllendirilir!)
   - ADS (`× 0.80`), yavaş yürüyüş (`× 0.70`) ve eğilme (`3.0 m/s` taban hızı da `× 0.90 = 2.70 m/s`) bu çarpanla uyumlu çalışır.
7. **Aynı Tick Çakışma Önceliği:**
   - Aynı tick'te birden fazla canlı oyuncu bir bayrağın `2.0 m` yarıçapındaysa 3D Öklid mesafesi en küçük olan oyuncu kazanır (eşitlikte `player.id` alfabetik sırası).
   - Düşen bir bayrağa aynı tick'te hem dost hem rakip oyuncu dokunuyorsa en yakın olan kazanır; mesafe eşitliğinde iade (savunma) önceliklidir.
8. **Süre Sonu & ALTIN BAYRAK Uzatması:**
   - Seçilen bitiş koşulunun süresi (`flags_3`: `900 sn`; `flags_5`: `1200 sn`) → `0` indiğinde:
     - `scoreRed > scoreBlue` → Kırmızı kazanır (`isOvertimeWin: false`).
     - `scoreBlue > scoreRed` → Mavi kazanır (`isOvertimeWin: false`).
     - `scoreRed === scoreBlue` → `status = 'overtime'`, `isOvertime = true`, `match:overtime` (`{ message: 'ALTIN BAYRAK', matchMode: 'capture_the_flag' }`) yayınlanır.
   - `overtime` süresince bayraklar mevcut konumlarını korur (sıfırlanmaz — o anki gerilim devam eder!). İlk bayrak teslimini yapan takım anında kazanır.

### 2.4 CTF Doğuş Havuzu, Base-Dışı Rastgele Doğuş ve Yeniden Doğuş Süresi

- **CTF yeniden doğuş süresi:** Ölümden sonra `12_000 ms` (12 sn). Bu kural yalnızca `matchMode === 'capture_the_flag'` için geçerlidir; TDM'nin mevcut `5_000 ms` süresi ve mevcut doğuş noktaları aynen korunur.
- **Kesin Base-Dışı, Base'e Yakın CTF Yeniden Doğuş Havuzu (`MapDefinition.ctfSpawnPoints`):**
  - Her 4 haritada takım başına **8** (toplam **64**) güvenli koordinat tanımlanır (`y = 0`).
  - **Maç içi tüm CTF yeniden doğuşları (respawn, 12 sn), intro sonrası geç katılımlar ve helikoptersiz `avm_food_court` maç başlangıcı** yalnızca bu **base dışındaki, base'e yakın** takım havuzunu kullanır; bu doğuşlarda base içi / spawn odası / `spawnZones` içinde doğuş kesinlikle yasaktır.
  - **Helikopterli haritalarda (`abandoned_port`, `desert`, `snow_base`) maç başlangıcı** ise CTF modunda da **eskisi gibi** standart `HELI_DROP_SLOTS` noktasında kalır (sıralı `0..7` slot, helikopterden dikey iniş, `landingSlot` override yok). TDM'de `mapDef.spawnPoints` ve `HELI_DROP_SLOTS` kullanılmaya devam eder.
- **Güvenlik, Açık Gökyüzü ve Erişilebilirlik:**
  - Tüm 64 CTF doğuş noktası: (a) aşağıdaki matematiksel **Base Dışı Kuralı**nı sağlamalı, (b) tüm engelleyici AABB collider'lara ve harita sınırlarına en az `0.50 m` (tasarımda `>= 1.20 m`) boşluk bırakmalı, (c) kendi takım bayrağına yatay en az `12.0 m` uzakta olmalı, (d) `NavGrid` üzerinde yürünebilir (`isWorldWalkable(x, z, 0)`) ve bayrak/oynanabilir hatlara BFS erişilebilir olmalı, (e) dış mekan haritalarında (`abandoned_port`, `desert`, `snow_base`) üzerinde tavan/çatı (`ceiling` / `catwalk`) bulunmayan **açık gökyüzü** konumları olmalıdır.
- **CTF Doğuş & Rastgele Yeniden Doğuş Kuralları (`MatchEngine.ts` — yalnızca `matchMode === 'capture_the_flag'`):**
  1. **Maç Başlangıcı:**
     - **Helikopterli haritalar (`abandoned_port`, `desert`, `snow_base`):** CTF modunda da oyunun ilk başında herkes **eskisi gibi** aynı standart `HELI_DROP_SLOTS` noktasına sıralı `0..7` slotlarda (`introSlotIndex = 0..7`) helikopterden dikey iner (`landingSlot` override ve maç başı shuffle uygulanmaz).
     - **Helikoptersiz harita (`avm_food_court`):** Her maç başlangıcında her takımın `ctfSpawnPoints[team]` indeksleri (`0 .. N-1`) Fisher-Yates algoritmasıyla karıştırılarak (`shuffledIndices`) oyunculara benzersiz dağıtılır ve oyuncunun `lastSpawnId` alanı bu ilk slotun `id`'sine ayarlanır.
  2. **Maç İçi Ölüm Sonrası Yeniden Doğuş & İntro Sonrası Geç Katılım (`pickSpawnPoint`):**
     - Tüm maç içi CTF respawn'ları (12 sn) ve intro sonrası geç katılımlar (veya bot ikamesi) yalnızca base dışındaki, base'e yakın `mapDef.ctfSpawnPoints[team]` (64 slot) havuzundan seçilir.
     - **Filtre 1 (Canlı Oyuncu Çakışma Koruması):** Herhangi bir canlı (dost veya düşman, `!awaitingDeploy`) oyuncuya yatay mesafesi `< 3.0 m` olan noktalar elenir.
     - **Filtre 2 (Canlı Düşman Güvenlik Mesafesi):** Herhangi bir canlı düşmana yatay mesafesi **`< 12.0 m`** (**AVM'de `< 8.0 m`**) olan noktalar elenir.
     - **Filtre 3 (Ardışık Tekrar Önleme):** Oyuncunun bir önceki doğduğu nokta (`lastSpawnId`), geriye en az 1 başka uygun aday kalıyorsa elenir.
     - **Uniform Rastgele Seçim:** Kalan uygun adaylar arasından uniform rastgele (`Math.floor(Math.random() * eligible.length)`) biri seçilir ve `player.lastSpawnId` güncellenir.
     - **Fallback:** Tüm adaylar Filtre 1–2 ile elenirse önce `< 3.0 m` canlı oyuncu çakışması olmayan (ve varsa `lastSpawnId` dışındaki) adaylardan canlı düşmanlara minimum mesafesi en yüksek olan güvenli alt küme (`maxMinEnemyDist - 2.0 m` bandı veya en uzak 2 aday) alınır ve içinden uniform rastgele seçilir; yine boşsa tüm havuzdan düşmana en uzak güvenli alt kümeden rastgele seçilir.
  3. **TDM Değişmezliği:** `matchMode === 'team_deathmatch'` iken mevcut TDM doğuş havuzu, deterministik doğuş sırası ve `HELI_DROP_SLOTS` hiç değiştirilmez.
- **Helikopter İntrosu (Standart İniş — `GameEngine.ts` ve `MatchEngine.ts`):**
  - Büyük haritalardaki (`abandoned_port`, `desert`, `snow_base`) `12.5 sn` intro, CTF bayrak etkileşim kilidi (`introRemainingMs > 0`) ve standart `HELI_DROP_SLOTS` dikey inişi **hem TDM hem CTF'de birebir aynı** şekilde korunur.
  - Frontend `GameEngine.ts` içinde CTF'ye özel `getHeliIntroLandingSlot` yardımcısı ve 5. parametre `landingSlot` kaldırılır; `evaluateHeliIntroPose(team, slotIndex, elapsedSec, mapId)` 4 parametreli standart haline döner (sunucu tarafında da `landingSlot` override geçirilmez).
  - Helikoptersiz `avm_food_court` haritasında intro yoktur; CTF oyuncusu maç başlangıcında doğrudan karıştırılmış base-dışı CTF slotunda başlar.
- **Death HUD:** CTF'de `respawnRemainingMs` 12 sn'den geri sayar; TDM arayüzü ve zamanlaması değişmez.

#### 2.4.1 Harita Bazlı Kesin Base-Dışı Kuralı ve 64 CTF Doğuş Koordinatı (`y = 0`)

| Harita (`MapId`) | Kesin Base-Dışı Kuralı (Otomatik Doğrulama Koşulu) | CTF Red Doğuş Noktaları `(x, z)` (8 Slot) · Blue Dönüşümü · Yaw | En Yakın Bayrak / Min Boşluk |
|---|---|---|---:|
| `avm_food_court` | **Red:** `z >= -18.0 && z <= -10.5` *(base duvarı `z ∈ [-19.5, -18.5]` dışı)*<br>**Blue:** `z <= 18.0 && z >= 10.5` | `(-16.8,-16.8), (-13.6,-16.6), (-10.4,-16.6), (-10.2,-12.0), (10.4,-16.6), (13.6,-16.6), (16.8,-16.8), (10.2,-12.0)`<br>Blue: `(x, z) → (x, -z)` · Yaw: Red `π`, Blue `0` | `12.082 m` (`12.1–17.8 m`) · min clr `1.20 m` |
| `abandoned_port` | **Red:** `z >= -44.5 && z <= -35.0` *(base duvarı `z ∈ [-46.8, -45.0]` & `spawnLines` dışı)*<br>**Blue:** `z <= 44.5 && z >= 35.0` | `(-43.0,-43.2), (-28.0,-39.5), (-15.0,-43.2), (-5.5,-39.5), (5.5,-39.5), (15.0,-43.2), (28.0,-39.5), (43.0,-43.2)`<br>Blue: `(x, z) → (x, -z)` · Yaw: Red `π`, Blue `0` | `15.742 m` (`15.7–44.4 m`) · min clr `1.80 m` |
| `desert` | **Red:** `!(x <= -22.0 && z <= -40.5) && x <= -12.0 && z <= -30.0` *(`DESERT_SPAWN_ZONES.red` dışı `>= 0.5 m`)*<br>**Blue:** `!(x >= 22.0 && z >= 40.5) && x >= 12.0 && z >= 30.0` | `(-49.5,-39.0), (-43.0,-39.0), (-35.5,-39.0), (-49.5,-33.5), (-27.5,-37.5), (-20.5,-61.0), (-20.5,-53.0), (-14.5,-49.5)`<br>Blue: `(x, z) → (-x, -z)` · Yaw: Red `-2.356`, Blue `0.785` | `14.142 m` (`14.1–23.3 m`) · min clr `1.80 m` |
| `snow_base` | **Red:** `!(x <= -22.0 && z <= -40.5) && x <= -12.0 && z <= -30.0` *(`SNOW_BASE_SPAWN_ZONES.red` dışı `>= 0.5 m`)*<br>**Blue:** `!(x >= 22.0 && z >= 40.5) && x >= 12.0 && z >= 30.0` | `(-49.5,-39.0), (-43.0,-39.0), (-35.5,-39.0), (-49.5,-34.5), (-27.5,-37.5), (-20.5,-61.0), (-20.5,-53.0), (-14.5,-49.5)`<br>Blue: `(x, z) → (-x, -z)` · Yaw: Red `-2.356`, Blue `0.785` | `14.142 m` (`14.1–23.3 m`) · min clr `1.80 m` |

Tüm 64 slot (`8 Red + 8 Blue × 4 harita`) gerçek AABB collider listeleriyle kontrol edilmiştir: `AVM` nokta-arası min `3.20 m` (batı/doğu giriş kiosk/kolon ve orta bölme duvarı korumalı, orta meydana doğrudan açık LOS yok), `Liman` nokta-arası min `10.20 m` (4 konteyner paravanı arkası + 4 dış avlu; eski kapalı bekçi kulübesi altındaki noktalar kaldırıldı → %100 açık gökyüzü), `Tarihi Kasaba` ve `Karlı Askeri Üs` nokta-arası min `5.50 m` / `4.50 m` (güney L-paravan koridoru + batı yaklaşım + güneydoğu dış cep + doğu S-paravan koridoru + doğu kanat cebi; %100 açık gökyüzü; `Snow` Red_4 `radar_wall_w` boşluğu için `z = -34.5` olarak ayarlanmıştır). Tüm 64 noktada `NavGrid` zemin yürünebilirliği ve bayraklara kesintisiz rota doğrulanmıştır.

---

## 3. 4 Harita Bayrak Yerleşim Koordinatları & Erişilebilirlik Doğrulaması

Tüm 4 haritada `spawnLines` / `spawnZones` yalnızca minimap görsel vurgusudur; düşmanların rakip üsse girip bayrak almasını engelleyen hiçbir fiziksel bariyer yoktur ve eklenmeyecektir. Bayrak koordinatları mevcut AABB collider listeleri, TDM `spawnPoints` dizileri ve `HELI_DROP_SLOTS` konumlarına karşı çakışmasızlık açısından doğrulanmıştır. Base-dışı 64 CTF doğuş slotu ve kesin dış-alan kuralları §2.4'te yer alır.

### 3.1 Özet Koordinat Tablosu (Tüm Haritalar — `radiusMeters: 2.0`)

| Harita (`MapId`) | Simetri | `flagRed` `(x, y, z)` | `flagBlue` `(x, y, z)` | Bayraklar Arası Mesafe | En Yakın Duvar/Collider | En Yakın TDM Respawn | En Yakın CTF Spawn (Base Dışı) | En Yakın Heli Slotu (Maç Başı) | Üs Kapı Sayısı |
|---|---|---|---|---|---|---|---:|---|---|
| `avm_food_court` | Z-Ayna | `(0.0, 0.0, -22.75)` | `(0.0, 0.0, +22.75)` | `45.5 m` | `3.25 m` (`shell_wall_n/s`) | `3.25 m` (`red_2/3`, `blue_2/3`) | `12.082 m` | Yok (kapalı harita) | 3× `3.6 m` kapı |
| `abandoned_port` | Z-Ayna | `(0.0, 0.0, -54.25)` | `(0.0, 0.0, +54.25)` | `108.5 m` | `3.25 m` (`port_shell_wall_n/s`) | `11.50 m` (`red_4/5`, `blue_4/5`) | `15.742 m` | `2.69 m` (`±1.3, ±51.9`) | 3× `4.4 m` iç + 4× `4.4 m` dış |
| `desert` | 180° Dönel | `(-37.5, 0.0, -53.0)` | `(+37.5, 0.0, +53.0)` | `129.8 m` | `10.80 m` (`base_s_wall_e`) | `7.57 m` (`red_7`, `blue_7`) | `14.142 m` | `2.69 m` (`red_heli_2/3/6/7`) | 2× `4.4 m` kemerli kapı |
| `snow_base` | 180° Dönel | `(-37.5, 0.0, -53.0)` | `(+37.5, 0.0, +53.0)` | `129.8 m` | `11.00 m` (`sb_base_s_e`) | `7.57 m` (`red_7`, `blue_7`) | `14.142 m` | `2.69 m` (`red_heli_2/3/6/7`) | 2× `4.6 m` zırhlı kapı |

### 3.2 Harita Bazlı Taktik Yerleşim ve Kaçış Hatları (`MapFutureObjectives.ctf`)

1. **AVM Food Court (`avm_food_court` — `36 × 52 m`, `Y: 0..6 m`)**
   - `flagRed`: `{ id: 'ctf_flag_red', x: 0.0, y: 0.0, z: -22.75, radiusMeters: 2.0 }`
   - `flagBlue`: `{ id: 'ctf_flag_blue', x: 0.0, y: 0.0, z: 22.75, radiusMeters: 2.0 }`
   - `escapeNorth`: `{ id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -17.5, widthMeters: 3.6, lengthMeters: 3.0 }`
   - `escapeSouth`: `{ id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 17.5, widthMeters: 3.6, lengthMeters: 3.0 }`
   - **Taktik Not:** Bayraklar Kırmızı/Mavi spawn odalarının merkez ekseninde, orta kapının (`X ∈ [-1.8, +1.8]`) tam karşısında durur. `spawn_baffle_mid_n/s` paravanı orta atriumdan bayrağa doğrudan sniper LOS'unu keser. 3 geniş çıkış (Batı Mağazalar, Orta Atrium, Doğu Food Court) sayesinde `1v1` ve `2v2`'de 8–10 sn'lik hızlı bayrak koşuları oluşur. Tavan `Y = 6.0 m` olduğundan 3D beacon ışığı `5.6 m` ile sınırlandırılır.

2. **Terk Edilmiş Liman (`abandoned_port` — `96 × 115 m`, `Y: 0..16 m`)**
   - `flagRed`: `{ id: 'ctf_flag_red', x: 0.0, y: 0.0, z: -54.25, radiusMeters: 2.0 }`
   - `flagBlue`: `{ id: 'ctf_flag_blue', x: 0.0, y: 0.0, z: 54.25, radiusMeters: 2.0 }`
   - `escapeNorth`: `{ id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -48.5, widthMeters: 3.4, lengthMeters: 32.0 }`
   - `escapeSouth`: `{ id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 48.5, widthMeters: 3.4, lengthMeters: 32.0 }`
   - **Taktik Not:** Bayraklar helikopter iniş avlusu merkezindedir (`PORT_HELI_INTRO_CONFIG.redHelipadCenter` / `blueHelipadCenter`). Hemen önünde `4.4 m` orta iç kapı (`X ∈ [-2.2, +2.2]`), yanlarda `X = ±27.5` yan iç kapılar ve `Z = ±45.9` hattında 4 geniş dış kapı bulunur. En yakın **TDM** respawn `11.5 m` uzaktadır; CTF maç başı helikopter inişi standart `HELI_DROP_SLOTS` avlusunda yapılır, maç içi CTF respawn ve intro sonrası geç katılımlar ise base-dışı CTF havuzunu (§2.4; dış duvar önündeki konteyner paravanları arkası ve dış avlular, `15.742 m .. 44.397 m`, %100 açık gökyüzü) kullanır. Taşıyıcılar zemin konteyner hatlarını veya `Y = 3.30 m` gökyüzü köprülerini kullanarak kaçabilir.

3. **Tarihi Kasaba (`desert` — `105 × 130 m`, `Y: 0..16 m`)**
   - Mevcut `DESERT_FUTURE_OBJECTIVES.ctf` birebir doğrulanmış ve onaylanmıştır:
     - `flagRed`: `{ id: 'ctf_flag_red', x: -37.5, y: 0.0, z: -53.0, radiusMeters: 2.0 }`
     - `flagBlue`: `{ id: 'ctf_flag_blue', x: 37.5, y: 0.0, z: 53.0, radiusMeters: 2.0 }`
     - `escapeNorth`: `{ id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -26.2, widthMeters: 3.9, lengthMeters: 33.6 }`
     - `escapeSouth`: `{ id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 26.2, widthMeters: 3.9, lengthMeters: 33.6 }`
   - **Taktik Not:** Kuzeybatı Kırmızı ve Güneydoğu Mavi köşe avlularının tam merkezinde (`10.8 m` duvar boşluğu, `7.57 m` en yakın TDM respawn). İki `4.4 m` kemerli kapı (Güney/Batı A hattı ve Doğu/Kuzey Bağlantı hattı) çift yönlü sızma ve kaçış imkânı verir; kemerli alt geçitler (`Z = ±26.2`) taşıyıcı için doğal kaçış tünelleridir. CTF maç başı helikopter inişi standart `HELI_DROP_SLOTS` noktasındadır; maç içi CTF respawn ve intro sonrası geç katılımlar §2.4 base-dışı havuzunu kullanır.

4. **Karlı Askeri Üs (`snow_base` — `105 × 130 m`, `Y: 0..22 m`)**
   - Yeni `SNOW_BASE_FUTURE_OBJECTIVES.ctf` eklenir:
     - `flagRed`: `{ id: 'ctf_flag_red', x: -37.5, y: 0.0, z: -53.0, radiusMeters: 2.0 }`
     - `flagBlue`: `{ id: 'ctf_flag_blue', x: 37.5, y: 0.0, z: 53.0, radiusMeters: 2.0 }`
     - `escapeNorth`: `{ id: 'ctf_escape_north', x: 0.0, y: 0.0, z: -31.5, widthMeters: 5.0, lengthMeters: 28.0 }`
     - `escapeSouth`: `{ id: 'ctf_escape_south', x: 0.0, y: 0.0, z: 31.5, widthMeters: 5.0, lengthMeters: 28.0 }`
   - **Taktik Not:** Çapraz köşe askeri üs avlularının tam merkezinde (`11.0 m` duvar boşluğu, `7.57 m` en yakın TDM respawn). Taşıyıcılar Batı Konteyner Labirenti + Helipad, Orta Çelik Köprü / Alt Hendek veya Doğu 8 Odalı Beton Sığınak üzerinden 3 farklı yüksek-risk/düşük-risk rotayla kaçabilir. CTF maç başı helikopter inişi standart `HELI_DROP_SLOTS` noktasındadır; maç içi CTF respawn ve intro sonrası geç katılımlar §2.4 base-dışı havuzunu kullanır.

---

## 4. 3D Sahne, Bayrak, Kaide & Sırt Bayrağı Tasarımı

### 4.1 Bayrak Kaidesi (`CtfFlagVisuals.ts` — Her İki Üs Noktasında Sabit)

- **Platform Tabanı (Çarpışmasız / Dekoratif):**
  - Sekizgen alçak beton/metal kaide: `CylinderGeometry(1.05, 1.22, 0.12, 8)`, merkez `y = 0.06` (üzerinden takılmadan geçilir; fizik collider'ı yoktur).
  - Üst kenar halkası: Takım renginde `0.06 m` parlak şerit (Kırmızı `#EF4444`, Mavi `#3B82F6`), merkezde `r = 0.11 m` koyu çelik direk soketi (`#1E293B`).
- **2.0 m Etkileşim Zemin Halkası:**
  - `RingGeometry(1.86, 2.00, 32)` yatay (`rotation.x = -Math.PI / 2`, `y = 0.032`), `polygonOffset` aktif.
  - Bayrak **`at_base`** iken: Canlı takım rengi, yavaş nabız (`opacity: 0.50..0.78`, `1.2 Hz`).
  - Bayrak **`carried`** veya **`dropped`** iken: Soluk/boş durum (`opacity: 0.20`, kehribar tonlu `#F59E0B` uyarı parıltısı — üs kaidesinin boş olduğunu bir bakışta anlatır).
- **Dikey Üs Beacon Sütunu:**
  - `CylinderGeometry(0.14, 0.22, beaconHeight, 12, 1, true)` (`beaconHeight = mapId === 'avm_food_court' ? 5.6 : 14.0`).
  - `MeshBasicMaterial({ color: teamHex, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })`.
  - Bayrak üste değilken sütun gizlenir (`visible = false`), böylece uzaktan bakıldığında bile bayrağın üste olup olmadığı anlaşılır.

### 4.2 Dalgalanan 3D Bayrak Direği (Üste & Yerde Düşmüş)

- **Direk:** `CylinderGeometry(0.036, 0.042, 2.85, 8)`, fırçalanmış koyu çelik (`#334155`, `metalness: 0.55`, `roughness: 0.35`).
- **Tepe Alemi:** `SphereGeometry(0.095, 10, 8)` altın/pirinç (`#FBBF24`, `metalness: 0.72`, `roughness: 0.24`, `emissive: 0x78350F`, `emissiveIntensity: 0.25`) + altında `0.04 m` takım halkası.
- **Bayrak Kumaşı (`CanvasTexture` 256×160):**
  - Geometri: `PlaneGeometry(1.18, 0.74, 10, 4)` (`DoubleSide`), direğe sol kenarından tutturulmuş (`offsetX = +0.59`, `y = 2.40`).
  - Desen:
    - **Kırmızı Bayrak:** Zemin `#DC2626` → `#991B1B` dikey geçiş, koyu şerit kenarlık `#450A0A`, altın ince çerçeve `#FDE68A`, merkezde beyaz keskin pixel-taktik çift şevron/kalkan amblemi.
    - **Mavi Bayrak:** Zemin `#2563EB` → `#1E3A8A` dikey geçiş, koyu şerit kenarlık `#172554`, açık buz çerçeve `#BFDBFE`, merkezde beyaz keskin pixel-taktik yıldız/kalkan amblemi.
  - **Dalgalanma Animasyonu (60 FPS, sıfır GC):** `position` attribute'unun Z bileşeni `sin(u * 4.8 - elapsed * 5.2) * (0.04 + u * 0.11)` formülüyle güncellenir (`u ∈ [0, 1]` direğe olan yatay uzaklık — direk kenarı sabit kalır, uç kısım canlı dalgalanır). `reducedMotion` açıksa dalgalanma statik hafif S-kıvrımında durur.
- **Yerde Düşmüş (`dropped`) Durum Görseli:**
  - Direk yere saplanmış gibi `20°` yana eğilir (`rotation.z = 0.35 rad`).
  - Etrafta nabızlı acil ışık sütunu (`r = 0.38 m`, yükseklik `mapId === 'avm_food_court' ? 5.2 : 8.5 m`, `opacity: 0.16..0.34`, `2.2 Hz`) ve zeminde **`2.0 m` geri sayım halkası** (kalan süre oranına göre `thetaLength = 2π × (dropReturnRemainingMs / 20_000)` azalır; son `5 sn`'de kehribar `#FBBF24` yanıp söner).

### 4.3 Taşıyıcı Sırt Bayrağı (`CharacterRig.ts` — `flagSocket`)

- **İskelet Soketi:** `this.upperRoot` altına eklenen `this.flagSocket = new THREE.Group()` (`name = 'flag-socket'`).
  - Lokal pozisyon: `(0.0, 0.42, +0.20)` (`+Z` karakterin sırtıdır; `headPivot` `y = 0.62`, `upperRoot` `y = 0` — böylece sırt yeleğiyle çakışmaz).
  - Lokal eğim: `rotation.set(-0.24, 0, 0)` (~14° geriye doğru taktik açı; eğilmede ve koşuda kafa/miğferle 0 kesişim).
  - Her iki görsel modda (`stylized` ve `classic`) birebir aynı soket ve koordinat çalışır.
- **Ölçüler & Görsel Renk:**
  - Direk: `CylinderGeometry(0.022, 0.026, 1.55, 8)`, merkez `y = +0.52` (sırtın ortasından başlayıp kafanın `~0.68 m` üzerine yükselir — alçak siper arkasından bile taşıyıcı seçilebilir).
  - Tepe alemi: `r = 0.055 m` altın küre (`#FBBF24`).
  - Kumaş: `PlaneGeometry(0.74, 0.46, 8, 3)` (`DoubleSide`), direk tepesinin altında dalgalanır; `speedHoriz` arttıkça dalga frekansı ve genliği (`amp = 0.03 + clamp(speedHoriz / 6, 0, 1) * 0.075`) hızlanır.
  - **Renk Kuralı (Kritik):** Taşıyıcının sırtındaki bayrak daima **çalınan rakip bayrağın rengindedir** (`carriedFlagTeam`: Kırmızı oyuncu Mavi bayrak taşır → Mavi kumaş; Mavi oyuncu Kırmızı bayrak taşır → Kırmızı kumaş).
  - API: `rig.setCarriedFlag(team: TeamId | null)` — `null` ise `flagSocket.visible = false`.
- **1P Yerel Oyuncu Görünürlüğü:**
  - Yerel oyuncunun kendi 3P modeli gizli olduğundan, bayrak taşırken kamera görüşünü engelleyen 3D parça eklenmez. Bunun yerine HUD taşıyıcı banner'ı + ekran alt-yanlarında çok hafif takım rengi parıltılı şerit (`opacity: 0.16`, nişangâh çevresi %100 temiz) ve `TESLİM ET` 3D hedef pin'i gösterilir.

### 4.4 Ekran-İçi 3D Yön & Mesafe İşaretçileri (`CtfWorldMarkers`)

`GameEngine` kamera projeksiyonuyla (React state kirliliği yaratmadan doğrudan DOM ref / CSS `transform: translate3d`) en fazla **2** işaretçi (Kırmızı Bayrak, Mavi Bayrak) günceller:

| Bayrak Durumu | Yerel Oyuncu Bakış Açısı | Etiket & İkon | Renk | Konum Kaynağı |
|---|---|---|---|---|
| Rakip bayrak `at_base` | Henüz taşınmıyor | `ELE GEÇİR · 64m` | Rakip rengi (`#EF4444` / `#3B82F6`) | Rakip bayrak kaidesi `(x, y + 2.6, z)` |
| Kendi bayrağın `at_base` | Yerel oyuncu rakip bayrağı **taşıyor** | **`TESLİM ET · 42m`** (büyük + nabızlı) | Yeşil-altın (`#22C55E` / `#FDE68A`) | Kendi bayrak kaidesi `(x, y + 2.6, z)` |
| Kendi bayrağın `at_base` | Normal (taşımıyorsun) | `ÜS · 18m` (küçük, `opacity: 0.45`) | Kendi takım rengin | Kendi bayrak kaidesi |
| Rakip bayrak `carried` | Takım arkadaşın taşıyor | `ESKORT · 19m` (canlı takip) | Dost takım rengi | Taşıyıcı `(x, y + 2.35, z)` |
| Kendi bayrağın `carried` | **Düşman taşıyor** | `SON KONUM · 28m` (**2 sn ping ile senkron!**) | Uyarı kırmızısı/kehribar | **Yalnızca son 2 sn ping koordinatı** (anti-wallhack; 1.4 sn görünür, 0.6 sn soluk bekler) |
| Kendi bayrağın `dropped` | Yerde düşmüş | `İADE ET · 14s` + dairesel 20 sn yayı | Kehribar-yeşil (`#FBBF24`) | Düşen bayrak `(x, y + 2.2, z)` |
| Rakip bayrak `dropped` | Yerde düşmüş | `BAYRAĞI AL · 14s` + dairesel 20 sn yayı | Rakip rengi + kehribar halka | Düşen bayrak `(x, y + 2.2, z)` |
| Kendi bayrağın üste değilken sen rakip bayrağı taşıyorsan | Kendi kaidende kilitli pin + kendi bayrağında öncelikli pin | Kaide: `KİLİTLİ` · Kendi bayrak: `ÖNCE İADE ET` | Kehribar `#F59E0B` | İlgili konumlar |

- **Nişangâh Koruma Kuralı (Anti-Clutter):** Herhangi bir işaretçi ekran merkezine (nişangâha) `< 64 px` yaklaşırsa opaklığı otomatik olarak `0.20`'ye iner ve etiketi gizlenip yalnızca küçük ikon kalır; nişan almayı asla bozmaz.
- **Ekran Dışı Kenetleme:** Kamera arkasında veya ekran dışındaki bayrak pin'i ekran kenarına (`48 px` iç marj) küçük yön oku ile kenetlenir.

---

## 5. Lobi, Oda, Ana Sayfa & Modal UI Akışları

Mevcut karbon-taktik görsel dil (`frontend/src/styles/global.css`) birebir korunur.

### 5.1 Oyun Modları Katalog Verisi (`frontend/src/data/gameModes.ts`)

- `ACTIVE_GAME_MODES` artık **2 aktif kart** içerir:
  1. **`team_deathmatch` — Takımlı Ölüm Maçı** (`AKTİF MOD`):
     - `VARYANTLAR` satırı güncellenir: `Standart, Pompalı Modu ve Sniper Modu`
  2. **`capture_the_flag` — Bayrak Taşıma** (`AKTİF MOD`):
     - `formats`: `MATCH_FORMATS` (`1v1`, `2v2`, `4v4`, `6v6`)
     - `formatNote`: `AVM Food Court: 1v1 ve 2v2 · Terk Edilmiş Liman, Tarihi Kasaba ve Karlı Askeri Üs: 4v4 ve 6v6`
     - `summary`: `Kırmızı vs Mavi · Rakip bayrağını üssüne taşıyarak skor yap`
     - `specs`:
       - `HEDEF`: `Rakip bayrağını kap ve kendi bayrağın üssündeyken kaidene teslim et`
       - `MAÇ BİTİŞİ`: `3 Bayrak · 15 dk / 5 Bayrak · 20 dk · Eşitlikte Altın Bayrak`
       - `VARYANTLAR`: `Standart, Pompalı Modu ve Sniper Modu`
     - **Kapak SVG (`home-mode-cover--ctf`):** `tdm` kartıyla aynı `320×140` keskin taktik vektör dilinde; sol tarafta Kırmızı bayrak direği + üs kaidesi, sağ tarafta Mavi bayrak direği + üs kaidesi, ortada zıt yönlü kesikli kaçış okları ve altın şevron bayrak amblemi.
     - **Alt CTA Butonları (v1.6.0 birleşik standart):**
       - Birincil: **`Lobi Oluştur`** → `CreateLobbyModal` açılır ve `initialMatchMode: 'capture_the_flag'` seçili gelir!
       - İkincil: **`Bot Maçı Başlat`** → `CreateBotMatchModal` açılır ve `initialMatchMode: 'capture_the_flag'` seçili gelir!
- `UPCOMING_GAME_MODES` artık yalnızca **1 kart** içerir: `bomb_defusal` (`Bomba Kurma`, `Çok yakında`).
- Alt bilgilendirme notu güncellenir: `Bomba Kurma modu sonraki güncellemelerde oynanabilir olacak.`

### 5.2 Lobi Oluştur (`CreateLobbyModal.tsx`) & Bot Maçı (`CreateBotMatchModal.tsx`)

1. **Props Güncellemesi:** Her iki modal `initialMatchMode?: MatchMode` alır (`HomePage` "Oyun Modları" sekmesinden tıklanınca ilgili mod seçili açılır).
2. **Oyun Modu Seçici:** `Takımlı Ölüm Maçı` (aktif), `Bayrak Taşıma` (aktif — yeni!), `Bomba Kurma` (kilitli `Çok yakında`).
3. **Maç Varyantı (3'lü `SegmentedControl`):**
   - Seçenekler: **`Standart`** | **`Pompalı Modu`** | **`Sniper Modu`**
   - Alt ipucu satırı seçili varyantın açıklamasını gösterir (`shotgun_only` ve `sniper_only` için vurgulu `.mode-desc-hint`).
4. **Maç Bitiş Koşulu (Dinamik Geçiş):**
   - `matchMode === 'team_deathmatch'` seçiliyken: Mevcut 10'lu öldürme/süre ızgarası (`1v1/2v2` ve `4v4/6v6` format kuralı korunur).
   - `matchMode === 'capture_the_flag'` seçiliyken: 2'li temiz `SegmentedControl` görünür:
     - **`3 Bayrak`** *(varsayılan)* | **`5 Bayrak`**
     - Alt bilgi satırı seçime göre değişir: `3 Bayrak: 15 dakika tavan` / `5 Bayrak: 20 dakika tavan`; her ikisinde de süre dolduğunda skor eşitse Altın Bayrak uzatması başlar (ilk bayrak teslimi kazanır).

### 5.3 Bekleme Lobisi (`WaitingLobbyView.tsx`)

1. **Üst Rozet Satırı (`.lobby-room-badges`):**
   - Sıralama: `[HARİTA ROZETİ]` `[OYUN MODU ROZETİ: Bayrak Taşıma iken "BAYRAK"]` `[FORMAT: 4v4]` `[BİTİŞ: 3 Bayrak]` `[VARYANT ROZETİ: Pompalı Modu / Sniper Modu]` `[BOT ZORLUĞU]`
2. **Sağ Sütun Host Kontrolleri:**
   - **OYUN MODLARI:** `Takımlı Ölüm Maçı` ve `Bayrak Taşıma` gerçek sunucu çağrısına (`handleSettingUpdate({ matchMode })`) bağlanır! (Önceki local state yerine `room.matchMode` kullanılır.)
   - **MAÇ VARYANTI:** 3'lü ızgara (`tactical-choice-grid--3`): `STANDART` | `POMPALI` | `SNİPER` (tooltip tam ad + açıklama gösterir).
   - **BİTİŞ:** `room.matchMode === 'capture_the_flag'` iken 2'li ızgara (`3 BAYRAK · 15 DK` | `5 BAYRAK · 20 DK`) + altında `Süre dolduğunda eşitlikte Altın Bayrak` ipucu; TDM iken mevcut 5×2 ızgara.
   - **Salt Okunur (Non-Host) Özet:** `OYUN MODU` satırı `room.matchMode` değerini (`Takımlı Ölüm Maçı` / `Bayrak Taşıma`) gösterir; `MAÇ VARYANTI` satırı `Standart` / `Pompalı Modu` / `Sniper Modu` gösterir.
3. **Oyuncu Kartı Silah Önizlemesi:** `room.gameMode === 'shotgun_only'` ise `'shotgun'`, `room.gameMode === 'sniper_only'` ise `'sniper'`, değilse `player.weaponId` gösterilir.

### 5.4 Açık Lobiler Listesi (`HomePage.tsx`)

Her `.open-room-item` kartının `.open-room-meta` satırında:
   - Harita rozeti (`AVM` / `LİMAN` / `KASABA` / `KARLI ÜS`)
- **Oyun Modu rozeti:** `room.matchMode === 'capture_the_flag'` ise altın/taktik **`BAYRAK`** rozeti (`.badge-mode-ctf is-compact`, title: `Bayrak Taşıma · 3 Bayrak 15 dk / 5 Bayrak 20 dk · Altın Bayrak`); TDM için mevcut sade görünüm korunur.
- Format (`4v4`) ve seçili Bitiş (`3 Bayrak · 15 dk` / `5 Bayrak · 20 dk` / TDM hedefi) çipleri
- **Maç Varyantı rozeti:** `shotgun_only` → **`Pompalı Modu`** (`.badge-variant-shotgun is-compact`), `sniper_only` → **`Sniper Modu`** (`.badge-variant-sniper is-compact`).

---

## 6. Maç İçi HUD, Minimap, Ses & Anons Tasarımı

### 6.1 Üst Skor Barı (`MatchHud.tsx` — CTF Düzeni)

`hud.matchMode === 'capture_the_flag'` iken `.hud-score-capsule` kompakt CTF düzenine geçer:

```text
┌────────────────────────────────────────────────────────────────────┐
│ [■] 2   │     07:42        │   1 [■] │   ← Üst ana skor & seçili 15/20 dk tavan saati
│         │  HEDEF: 3 BAYRAK │         │      (Uzatmada: ALTIN BAYRAK / İLK TESLİM KAZANIR)
├──────────────────┬───────────────────┤
│ [⚑] ÜSTE         │  TAŞINIYOR (Kaya) │   ← Alt kompakt bayrak durum hapları
└──────────────────┴───────────────────┘
```

- **Kırmızı Bayrak Hapı (Sol) & Mavi Bayrak Hapı (Sağ):**
  - `at_base`: Dolgun takım rengi bayrak ikonu + `ÜSTE`
  - `carried`: Nabızlı ikon + `TAŞINIYOR` (geniş ekranda parantezde kısaltılmış taşıyıcı adı, örn. `TAŞINIYOR · Kaya`; telefonda sadece `TAŞINIYOR`)
  - `dropped`: Kehribar nabızlı ikon + `DÜŞTÜ · 14s` (canlı saniye geri sayımı)
- **Uzatma Bandı (`.hud-overtime-banner`):**
  - TDM: `SON VURUŞ — İLK ÖLDÜRMEYİ ALAN TAKIM KAZANIR!`
  - CTF: `ALTIN BAYRAK — İLK BAYRAK TESLİMİNİ YAPAN TAKIM KAZANIR!`

### 6.2 Taşıyıcı Banner'ı & Teslim Uyarı Şeridi

Üst skor kapsülünün hemen altında (`gap: 8px`) yalnızca ilgili durumdayken görünür:
1. **Yerel oyuncu rakip bayrağını taşırken (kendi bayrağı üste):**
   - Parlak taktik şerit (`.hud-ctf-carrier-banner.is-deliverable`):
     `⚑ BAYRAĞI TAŞIYORSUN — KENDİ ÜSSÜNE GÖTÜR` + sağda canlı mesafe (`42m`) ve `%10 hız cezası` minik ikonu.
2. **Yerel oyuncu rakip bayrağını taşırken (kendi bayrağı üste DEĞİLSE):**
   - Kehribar uyarı şeridi (`.hud-ctf-carrier-banner.is-blocked`):
     `⚠ BAYRAĞI TAŞIYORSUN — TESLİM İÇİN ÖNCE KENDİ BAYRAĞINI İADE ET`
3. **Kendi kaidesine (`<= 2.5 m`) yaklaştığında kendi bayrağı üste değilse:**
   - Kısa nabızlı alt vurgu: `KENDİ BAYRAĞINI ÖNCE İADE ET!`

### 6.3 CTF Olay Anonsları (`.hud-ctf-announcement`)

Merkez üstte (nişangâhın `~110 px` üstünde, görüş hattını kapatmadan) `2.4 sn` süreyle görünen, `prefers-reduced-motion` uyumlu keskin taktik bildirim şeridi (en yeni olay eskisini değiştirir):

| Olay (`MatchCtfEvent.kind`) | Görüntülenen Metin (Yerel Oyuncu Takımına Göre) | Vurgu Rengi |
|---|---|---|
| `pickup` (dost aldı) | `Kaya MAVİ BAYRAĞI ALDI!` | Dost rengi |
| `pickup` (düşman aldı) | `DİKKAT: Mert KIRMIZI BAYRAĞINI ÇALDI!` | Uyarı kırmızısı / kehribar |
| `capture` (dost teslim) | `★ KIRMIZI TAKIM BAYRAK TESLİM ETTİ! (2 – 1)` | Altın + takım rengi |
| `capture` (düşman teslim) | `MAVİ TAKIM BAYRAK TESLİM ETTİ! (1 – 2)` | Rakip rengi |
| `drop` | `Mert KIRMIZI BAYRAĞI DÜŞÜRDÜ! (20s)` | Kehribar `#FBBF24` |
| `return` (manuel iade) | `Arda KIRMIZI BAYRAĞI ÜSSE İADE ETTİ!` | Zümrüt `#22C55E` |
| `return` (20 sn oto iade) | `KIRMIZI BAYRAK OTOMATİK OLARAK ÜSSE DÖNDÜ` | Nötr çelik `#CBD5E1` |
| `overtime` (`ALTIN BAYRAK`) | `★ ALTIN BAYRAK — İLK TESLİM KAZANIR! ★` | Altın `#FBBF24` |

### 6.4 Minimap Bayrak İkonları & 2 sn Düşman Taşıyıcı Ping'i (`MinimapRenderer.ts`)

`MinimapFrameState` üzerine `ctf?: MinimapCtfState` eklenir. Çizim katmanı oyuncunun kendi okunun hemen altında, duvarların üstünde yer alır:

1. **Üs Kaidesi Halkaları (Her zaman görünür):**
   - Kırmızı ve Mavi `flagRed` / `flagBlue` noktalarında küçük `r = 4.5 px` kesikli takım halkası (kendi kaidene teslim yapabiliyorsan altın-yeşil çift halka).
2. **Üstteki Bayrak (`at_base`):**
   - Kaide üzerinde `7×8 px` keskin pixel bayrak ikonu (koyu konturlu `#090B0F`, takım rengi flama). Harita radar menzili dışındaysa radar kenarına `clampToSquareBorder` ile kenetlenmiş küçük yön okulu bayrak pini olarak gösterilir!
3. **Yerde Düşmüş Bayrak (`dropped`):**
   - Her iki takım için canlı konumda yanıp sönen (`2 Hz`) bayrak ikonu + etrafında kalan 20 sn oranını gösteren kehribar (`#FBBF24`) yay. Radar dışındaysa kenara kenetlenir.
4. **Dost Taşıyıcı (`carried` — takım arkadaşın rakip bayrağı taşıyor):**
   - Dost oyuncunun blipi üzerine sürekli parlak rakip-rengi mini bayrak rozeti + yumuşak halka çizilir (sürekli gerçek zamanlı).
5. **Düşman Taşıyıcı (`carried` — düşman senin bayrağını taşıyor):**
   - **2 saniye aralıkla (`enemyCarrierPingIntervalMs: 2000`)** sunucudan güncellenen `carrierPingPos` koordinatında **`1.4 sn`** süren genişleyen nabız halkası (`r: 3 px → 13 px`, `opacity: 0.95 → 0`) + merkezde kırmızı/mavi bayrak ikonu çizilir.
   - Ping aralığındaki kalan `0.6 sn` boyunca konum yenilenmez (son ping soluklaşır) — böylece düşman taşıyıcıya nefes alma ve yön değiştirme alanı bırakılırken haritada tamamen kaybolması da engellenir.
   - Radar menzili dışındaysa kenarda nabız atan bayrak kenar göstergesi görünür.

### 6.5 Web Audio CTF Ses Tasarımı (`AudioEngine.ts`)

Tüm CTF sesleri mevcut `AudioEngine` altyapısında saf Web Audio prosedürel sentez ile (ek harici MP3/WAV indirme gerektirmeden, hem `realistic` hem `classic` ses modunda, master volume ve mute ayarlarına bağlı olarak) üretilir:

| Metot / Olay | Akustik Karakter (Web Audio Sentez) | Süre |
|---|---|---|
| `playCtfPickup(isFriendly)` | Dost: yükselen 2 notalı parlak taktik bip (`523 Hz → 784 Hz`, triangle + hafif sub). Düşman çaldı: alçalan alarm çift tonu (`620 Hz → 440 Hz`, sawtooth lowpass `1.6 kHz`) | `260 ms` |
| `playCtfDrop()` | Kısa metalik direk düşüş + tok zemin tınısı (`220 Hz → 110 Hz` pitch-drop + kısa bant geçiren gürültü darbesi) | `220 ms` |
| `playCtfReturn()` | Temiz teyit akoru (`587 Hz → 880 Hz`, sine + triangle yumuşak decay) | `280 ms` |
| `playCtfCapture(isFriendly)` | Dost: 3 notalı zafer fanfarı (`523 → 659 → 1046 Hz` + sıcak harmoni). Rakip: dramatik düşük pirinç düşüşü (`330 → 262 → 196 Hz`) | `520 ms` |
| `playCtfCarrierPing()` | Çok hafif, rahatsız etmeyen sonar tıkı (`1180 Hz`, `gain: 0.08`, `60 ms` — yalnızca düşman bayrağımızı taşırken her 2 sn ping'inde bir kez) | `60 ms` |
| `playCtfOvertime()` | Mevcut `SON VURUŞ` uzatma davul/boynuz darbesine ek yükselen altın harmoni (`220 Hz + 440 Hz + 660 Hz`) | `650 ms` |

---

## 7. Skor Tablosu, Maç Sonu & MVP Sistemi

### 7.1 Maç İçi Skor Tablosu (`ScoreboardOverlay.tsx`)

- **Üst Başlık:** CTF maçlarında `{room.name} · Bayrak Taşıma · {room.format} · {endCfg.label}` + varsa varyant rozeti (`Pompalı Modu` / `Sniper Modu`). Sağda kalan tavan süre (`Kalan: 07:42`) veya `ALTIN BAYRAK`.
- **Sütunlar:**
  - TDM (mevcut 5 sütun korunur): `Oyuncu | K | D | Hasar | Ping`
  - **CTF (7 sütun):** `Oyuncu | Bayrak | İade | K | D | Hasar | Ping`
    - `Bayrak`: Teslim edilen bayrak sayısı (`flagCaptures`, altın vurgulu `#FDE68A` if `> 0`)
    - `İade`: İade edilen bayrak sayısı (`flagReturns`, zümrüt vurgulu `#86EFAC` if `> 0`)
    - O an bayrak taşıyan oyuncunun adının yanında mini parlak bayrak ikonu (`⚑`) görünür!
- **CTF Sıralama:** `ctfScore` azalan → `flagCaptures` → `flagReturns` → `kills` → `damageDealt` → `deaths`.

### 7.2 Maç Sonu Özeti (`MatchEndOverlay.tsx`) & MVP Formülü

- **Uzatma Rozeti:**
  - TDM: `SON VURUŞ İLE ZAFER`
  - CTF: **`ALTIN BAYRAK İLE ZAFER`**
- **Skor Satırı Altı Meta:** `Maç Süresi: 06:48 · 4v4 · Bayrak Taşıma` + varsa `Pompalı Modu` / `Sniper Modu` rozeti.
- **CTF MVP Ağırlık Formülü (`MatchEngine.finishMatch`):**
  ```ts
  export function computeCtfMvpScore(stat: {
    flagCaptures: number;
    flagReturns: number;
    kills: number;
    deaths: number;
    damageDealt: number;
  }): number {
    return Math.round(
      stat.flagCaptures * 450 +
      stat.flagReturns * 150 +
      stat.kills * 100 +
      stat.damageDealt * 0.25 -
      stat.deaths * 15
    );
  }
  ```
  - **Deterministik Eşitlik Kırıcı (CTF):** `ctfScore ↓` → `flagCaptures ↓` → `flagReturns ↓` → `kills ↓` → `damageDealt ↓` → `deaths ↑` → `winnerTeam` → `nickname (tr)` → `id`.
  - **MVP Kartı Metrikleri (CTF):** `BAYRAK (altın)` | `İADE (zümrüt)` | `ÖLDÜRME` | `K/D` | `HASAR`.
  - **Takım Tabloları (CTF — 9 sütun):** `# | Oyuncu | Bayrak | İade | Öld. | Ölm. | K/D | Hasar | Ping`. (TDM'de mevcut 7 sütun hiç değişmez.)

---

## 8. Bot Yapay Zekâsı — CTF Rolleri & Sniper Modu Uyumu

### 8.1 CTF Dinamik Bot Rolleri (`BotController.ts`)

CTF maçlarında her takımın canlı botları `BotController` içinde 4 net öncelikli role dinamik olarak dağıtılır (`matchMode === 'capture_the_flag'` iken):

| Rol | Ne Zaman Atanır? | Hedef Konum & Davranış |
|---|---|---|
| **1. TAŞIYICI (`CARRIER`)** | Bot rakip bayrağını taşıyorsa (zorunlu) | - Kendi bayrağı `at_base` ise doğrudan kendi üs kaidesine A* (`NavGrid`) kaçış rotası çizer (mümkünse `escapeNorth`/`escapeSouth` yan koridorlarını tercih eder).<br>- Kendi bayrağı `dropped` ise ve `< 22 m` mesafedeyse önce kendi bayrağını iade etmeye yönelir; uzaktaysa kendi üs yakınında güvenli siperde bekler.<br>- Görüşte tehdit yoksa ve ağır silah (`sniper`) taşıyorsa kaçış hızı için `knife` slotuna (`1.12 × 0.90 = 1.008×`) geçebilir; düşman görünce anında `primary` çekip çatışır.<br>- Can `<= 55 HP` ise `Q` Can İğnesi kullanım önceliği `1.5×` artar. |
| **2. SAVUNMA / TAKİP (`DEFENDER_INTERCEPT`)** | Kendi bayrağımız `dropped` veya düşman tarafından `carried` ise (takımın en yakın 1–2 botu; `1v1`'de tek bot) | - Kendi bayrağımız `dropped` ise en yüksek öncelikle düşen bayrak noktasına koşup anında iade eder.<br>- Kendi bayrağımız düşman tarafından `carried` ise **yalnızca son 2 sn ping konumuna** (veya doğrudan görüş hattındaysa canlı konuma — bot hile yapmaz!) kesme/takip rotası çizer. |
| **3. ESKORT (`ESCORT`)** | Takım arkadaşımız (insan veya bot) rakip bayrağı taşıyorsa (`2v2`+'da en yakın 1 bot) | - Taşıyıcıya `4–8 m` mesafede eşlik eder; taşıyıcıya ateş eden veya yaklaşan rakipleri öncelikli hedef seçer. |
| **4. HÜCUM (`ATTACKER`)** | Varsayılan görev (kalan botlar) | - Rakip bayrak `dropped` ise düşen bayrağa, `at_base` ise rakip bayrak kaidesine farklı koridorlardan (`preferredLane` dağıtımıyla) sızar. |

- **Önemli Adalet Kuralı (Anti-Cheat Bot):** Botlar düşman bayrak taşıyıcısının duvar arkasındaki anlık konumunu okumaz; yalnızca herkesin minimapta gördüğü 2 sn'lik `carrierPingPos` bilgisini veya gerçek `hasLineOfSight` görüşünü kullanır!
- **NavGrid Uyumu:** 4 haritanın tamamında `flagRed` ve `flagBlue` noktaları yürünür hücrelere oturur ve `NavGrid` üzerinden tüm spawn/patrol düğümlerinden erişilebilirdir.

### 8.2 Sniper Modu (`sniper_only`) Bot Davranışı

- **Silah Ataması:** `RoomManager` `sniper_only` odasında tüm botlara `weaponId: 'sniper'` verir.
- **Ekipman Kısıtı:** `BotController` `isSlotAllowedInGameMode(gameMode, slot)` kontrolünü kullanır; `sniper_only` (ve `shotgun_only`) modunda asla `pistol` veya `grenade` kullanmaya çalışmaz.
- **ADS & Atış Disiplini:** `Barrett M82` yarı otomatik ve hip-fire dağılımı yüksek olduğundan (`baseSpreadRad: 0.045`, `adsSpreadRad: 0.0006`), `sniper` kullanan bot `>= 6 m` mesafede hedef gördüğünde `ads: true` açar, atış anında yatay strafe hızını yavaşlatarak isabetli tek atış yapar, ateş sonrası kısa siper/strafe adımı atar.
- **Yakın Mesafe Bıçak Refleksi:** Hedef `< 2.2 m` mesafedeyse ve şarjör dolduruluyorsa veya atış bekleme süresindeyse bot `knife` slotuna geçip yakın dövüş saldırısı yapabilir.

---

## 9. Erişilebilirlik, Performans & Regresyon Kısıtları

1. **Renk Körlüğü & Kontrast (WCAG AA):** Kırmızı ve Mavi bayrak durumları yalnızca renkle değil, farklı ikon şekli (şevron vs yıldız), metin etiketi (`KIRMIZI` / `MAVİ`, `ÜSTE` / `TAŞINIYOR` / `DÜŞTÜ`) ve konumla (sol Kırmızı, sağ Mavi) ayrılır.
2. **Reduced Motion:** `settings.reducedMotion` aktifken bayrak kumaşı dalgalanması, HUD anons kayması ve minimap ping dalgası statik/düşük hareketli moda geçer.
3. **Performans Bütçesi:**
   - 2 bayrak kaidesi + 2 bayrak direği + en fazla 2 sırt bayrağı = toplam `<= 12` ek draw call.
   - `MinimapRenderer` ve 3D ekran-içi işaretçiler `0` per-frame React re-render ve `0` heap allocation (önceden ayrılmış buffer'larla) çalışır.
4. **Klasik & Stilize Mod Uyumluluğu:** 3D bayrak/kaide ve sırt bayrağı her iki görsel modda (`stylized` ve `classic`) görünür ve canlı mod geçişinde (ESC Ayarlar) sahnede bozulmadan kalır.
5. **Eski Etiket Temizliği:** `Yıkıcı Mod` ifadesi kullanıcıya görünen tüm UI metinlerinden, katalog açıklamalarından, rozetlerden ve tooltip'lerden kaldırılıp **`Pompalı Modu`** ile değiştirilir (`shotgun_only` wire ID'si değişmez).
