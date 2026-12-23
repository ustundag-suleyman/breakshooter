# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.3`)

Bu belge `docs/V0_3_SPEC.md`, `design/DESIGN_SYSTEM.md` ve `design/SCREENS_AND_FLOWS.md` spesifikasyonlarının **`shared/`**, **`backend/`** ve **`frontend/`** katmanlarına net bölünmesini, `v0.3` ortak veri/protokol sözleşmelerini, animasyon/ses gereksinimlerini ve doğrulama ölçütlerini tanımlar.

---

## 1. Paket ve Sorumluluk Matrisi (`v0.3`)

| Paket | Sorumlu | `v0.3` Teslimat Sınırı |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (uygular & test eder) · **Frontend** (tüketir) | `APP_VERSION = 'v0.3'`, `package.json` `0.3.0`; `PLAYER_PHYSICS` 3 sn koşu / 10 sn dolum / `%20` yorgunluk sabitleri + `stepPlayerPhysics` güncellemesi; `ADS_ZOOM_FACTOR = 1.25`; `WEAPONS` `v0.3` dengesi (`Beretta 8×10 · 4/24`, `MPT-76 17 · 30/90`, `UZI 11 · 32/96`); `EquipmentSlot`, `CombatSourceId`, `KNIFE_CONFIG`, `GRENADE_CONFIG`, `GrenadeNetState`, `MatchMvpInfo`, güncel `PlayerMatchStat` (`damageDealt`, `kdRatio`), güncel `PlayerNetState` (`damageDealt`, `activeSlot`, `grenades`), `MatchSnapshot.grenades`, `MatchEndedEvent.mvp`; paylaşımlı deterministik `stepGrenadePhysics`; yeni protokol olayları (`player:switch_slot`, `player:melee`, `player:throw_grenade`, `match:melee`, `match:grenade_explode`, `MatchHitConfirmEvent.source`). |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | `package.json` `0.3.0`; 60 Hz sunucu otoriteli yeni stamina fiziği; `player:switch_slot` (reload iptali + 3P senkronu); `player:melee` (`50` hasar, `2.3 m`, `625 ms` cooldown, `~22°` tarama konisi, `raycastMap` duvar engeli, dost ateşi yok, spawn protection engeli, `match:melee` yayını); `player:throw_grenade` (doğuşta `1` adet, `0` iken sessiz rate-limited ret, `stepGrenadePhysics` 60 Hz simülasyon, `2.0 sn` fünye, `1.5 m` tam `30` / `5.0 m` → `8` doğrusal düşüş, `y+0.15m` duvar görüş hattı kontrolü, kendi bombası ve dost ateşi hasar vermez, `match:grenade_explode` yayını); bıçak eldeyken `+12%` hız çarpanı; gerçek can hasarı (`damageDealt`) takibi + deterministik genel sıralama ve MVP hesabı; korunan canlı güvenlik ayarları (`TRUST_PROXY`, `CLIENT_IP_HEADER`, `CORS_ORIGIN`, IP şifre rate limiter); kapsamlı `v0.3` Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | `package.json` `0.3.0`, `[v0.3]` rozeti; alt orta bağımsız kutusuz pixel stamina barı (normal / dolum / `%20` yorgun, `1280×800`, `1024×768`, `390×844` çakışmasız); 4 köşe yumuşak kırmızı hasar vinyeti (`damage` eğrisi + `<= 30 HP` köşe nefesi + `damage-arc-svg` uyumu); sağ tık `1.25x` hold-to-ADS (`75° → 60°`, `~110 ms`, `0.80×` hassasiyet, nişangah daralması, 1P ortalama, otomatik kapanma + tablet `Nişan` butonu); 1P gerçekçi şarjör animasyonları (Beretta Superpoze kırma + eksik fişek kadar `1..4` **kırmızı 12 cal pixel-art fişek**, MPT-76 ve UZI şarjör+kurma kolu) ve faz-kilitli ses katmanları (`AudioEngine.ts`); silah patlamasından anında ayrışan belirgin rakip isabeti & kill sesi; 1P/3P pixel-art Taktik Bıçak + El Bombası 3D modelleri + havada/yerde seken canlı bomba + `EffectsPool` patlama/duman/kıvılcım efektleri; Scroll (`85 ms` debounce, `0` bomba atlama) & klavye (`1/2/3/Q`, Poligon `1/2/3/4/5`) & tablet dokunmatik slot şeridi; sağ alt kutusuz ekipman sprite + sayaç + slot şeridi + Poligon `4.0 sn` bomba yenilenme göstergesi; `MatchEndOverlay` altın MVP kartı + 8 sütunlu responsive genel tablo; Ana Sayfa `HowToPlayCard` (`Sağ Tık`, `Scroll`, `3sn/10sn` stamina) ve `v0.3` dinamik silah kartları. |

---

## 2. `v0.3` Özellik Bazlı Net İş Ayrımı Tablosu

| # | Özellik | `shared/` & `backend/` Sorumluluğu | `frontend/` Sorumluluğu |
| :---: | :--- | :--- | :--- |
| **1** | **Sürüm & Güvenlik** | `APP_VERSION = 'v0.3'`, `root`/`shared`/`backend` `package.json` `0.3.0`. `TRUST_PROXY=1`, `CLIENT_IP_HEADER`, sıkı `CORS_ORIGIN`, IP rate limiter korunur. | `frontend/package.json` `0.3.0`, `[v0.3]` rozetleri, `v0.2` tablet/telefon uyumluluğu korunur. |
| **2** | **Stamina (3 sn / 10 sn / %20) & Alt Orta Bar** | `staminaDrainPerSec = 100 / 3`, `staminaRegenPerSec = 10`, `staminaRegenDelaySec = 0`, `staminaExhaustedRecoveryThreshold = 20`; `stepPlayerPhysics` ve sunucu simülasyonu. | Sol alttan çıkarılıp alt ortaya taşınan kutusuz pixel stamina barı (hazır/koşuyor/düşük/doluyor/yorgun `%20` çentiği); masaüstü, `1024×768` tablet ve `390×844` telefon konumları. |
| **3** | **Hasar Köşe Vinyeti** | Mevcut `match:damage_taken` (`damage`, `newHp`, `attackerX/Z`, `source`) yeterlidir (`weaponId` → `CombatSourceId` genişler). | 4 köşede yumuşak kırmızı radyal parlama (`damage` orantılı eğri), `<= 30 HP` düşük ritimli köşe nefesi, `damage-arc-svg` ile çakışmasız katmanlama. |
| **4** | **Sağ Tık 1.25x ADS** | `ADS_ZOOM_FACTOR = 1.25` sabiti (`shared/src/constants.ts`). Sunucu ateş doğrulaması ek olay gerektirmez. | Sağ tık bas/bırak (`contextmenu` engelli), `75° → 60°` (`~110 ms`), `0.80×` hassasiyet, nişangah daralması, 1P ortalama, otomatik kapanma, tablet `⊕ Nişan` basılı tutma tuşu. |
| **5** | **Silah Dengesi (-%10), 4 Fişek Superpoze, 96 Yedek UZI** | `WEAPONS`: `shotgun` (`8×10`, `4/24`), `rifle` (`17`, `30/90`), `smg` (`11`, `32/96`). Kısmi doldurma ve yeniden doğuş mantığı yeni kapasitelere uyar. | Tüm ekranlar (`WeaponCardGrid`, `DeployOverlay`, `DeathOverlay`, Poligon, HUD) `WEAPONS`'tan güncel değerleri gösterir. |
| **6** | **Gerçekçi 1P Şarjör Animasyonları + Kırmızı 12 Cal Fişek** | Mevcut `isReloading`, `reloadRemainingMs` ve başlangıç `ammo`/`reserveAmmo` yeterlidir. | `WeaponModels.ts` (`reloadShellCount = min(4 - ammo, reserveAmmo)` ile kırmızı 12 cal pixel-art fişek tek tek yükleme + MPT-76 & UZI fazları) + `AudioEngine.ts` faz-kilitli reload sesleri & `cancelReload()`. |
| **7** | **Belirgin Rakip İsabet Sesi** | `MatchHitConfirmEvent` içine opsiyonel `source?: CombatSourceId` eklenir (silah / bıçak / bomba ayrımı). | `AudioEngine.ts`: silah sesini delen yüksek tınılı isabet onayı (`2450 Hz` + `165 Hz` darbe), belirgin çift tınılı kill (`C6 + G6`) ve tamamen ayrı kuru duvar isabeti. |
| **8** | **Taktik Bıçak (`50` Hasar)** | `KNIFE_CONFIG`, `player:melee` doğrulaması (cooldown `625 ms`, `2.3 m`, `~22°` tarama konisi, `raycastMap` engel, spawn protection, `damageDealt` kaydı), `+12%` hız çarpanı, `match:melee` yayını. | 1P/3P 8 kutulu pixel-art bıçak, `340 ms` 1P çapraz savurma + `280 ms` 3P kol savurma, `64×24` HUD SVG, bıçak nişangahı, savurma + kesme darbe sesleri, Poligon yakın dövüş vuruşu. |
| **9** | **El Bombası (`30` Tam Hasar, `1` Adet)** | `GRENADE_CONFIG`, paylaşımlı `stepGrenadePhysics`, sunucu `grenades: 0 \| 1` stoğu, `player:throw_grenade`, `MatchSnapshot.grenades`, `2.0 sn` fünye, `1.5m→30` / `5.0m→8` doğrusal düşüş + duvar LOS engeli, dost/kendi hasarı yok, `match:grenade_explode`. | 1P/3P/dünya 8 kutulu pixel-art bomba (hızlanan kırmızı LED), `250 ms` fırlatma animasyonu + otomatik `primary` dönüşü, `EffectsPool` havuzlu patlama flaşı/şarapnel/duman, patlama sesi, Poligon `4.0 sn` yenilenme + yerel `stepGrenadePhysics`. |
| **10** | **Scroll & Kısayol Ekipman Geçişi + Slot Şeridi** | `player:switch_slot` (reload iptali, `activeSlot` güncellemesi, `grenades === 0` iken `grenade` reddi, `moveSpeedMultiplier` bıçak `+12%` uygulaması). | `wheel` (`85 ms` debounce, `0` bomba atlama), klavye (`1/2/3/Q`, Poligon `1/2/3/4/5`), sağ alt kutusuz slot şeridi (`Ana Silah \| Bıçak \| Bomba ×1`) + Poligon `4 sn` dolum barı + tablet dokunmatik `.touch-slot-strip`. |
| **11** | **Maç Sonu Genel Tablo & MVP** | Maç boyunca gerçek `damageDealt` toplamı (`Math.min(damage, victim.hp)`), `PlayerMatchStat` (`damageDealt`, `kdRatio`), deterministik 5 aşamalı sıralama & `MatchEndedEvent.mvp`. | `MatchEndOverlay.tsx`: Kazanan takım altında altın `MAÇIN MVP'Sİ` kartı + 8 sütunlu sıralı Genel Tablo (`#`, `Takım`, `Oyuncu`, `Öldürme`, `Ölme`, `K/D`, `Hasar`, `Ping`), MVP/Host/`(Sen)` rozetleri, taşmasız responsive düzen. |
| **12** | **Ana Sayfa Nasıl Oynanır** | — | `HowToPlayCard.tsx`: `Sağ Tık` (1.25x Yakınlaştır), `Scroll` (Silah/Bıçak/Bomba), `3 sn / 10 sn` Koşu notu ve `1/2/3` Slot + `Q` Hızlı Geçiş kısayolları. |

---

## 3. Ortak `shared/` Veri ve Protokol Sözleşmesi (`v0.3`)

### 3.1 Sabitler (`shared/src/constants.ts`)

```ts
export const APP_VERSION = 'v0.3' as const;
export const ADS_ZOOM_FACTOR = 1.25;

export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'primary',
  'knife',
  'grenade',
] as const;

export const WEAPONS: Readonly<Record<WeaponId, WeaponConfig>> = {
  shotgun: {
    id: 'shotgun',
    typeLabel: 'Pompalı Tüfek',
    name: 'Beretta Superpoze',
    shortName: 'Beretta Superpoze',
    damagePerPellet: 10,     // 8 × 10 = 80 (-%10 v0.3)
    pellets: 8,
    fireRatePerSec: 1.4,
    magazineSize: 4,         // v0.3: 4 fişek
    reserveAmmo: 24,         // Toplam 28
    reloadSeconds: 1.6,
    moveSpeedMultiplier: 1.0,
    baseSpreadRad: 0.065,
    airSpreadMultiplier: 1.45,
    falloffStartMeters: 7,
    falloffEndMeters: 18,
    minDamageRatio: 0.3,
    maxRangeMeters: 65,
  },
  rifle: {
    id: 'rifle',
    typeLabel: 'Tam Otomatik Tüfek',
    name: 'Sarsılmaz MPT-76',
    shortName: 'Sarsılmaz MPT-76',
    damagePerPellet: 17,     // -%10 v0.3
    pellets: 1,
    fireRatePerSec: 9.5,
    magazineSize: 30,
    reserveAmmo: 90,         // Toplam 120
    reloadSeconds: 1.8,
    moveSpeedMultiplier: 1.0,
    baseSpreadRad: 0.006,
    airSpreadMultiplier: 4.5,
    falloffStartMeters: 30,
    falloffEndMeters: 55,
    minDamageRatio: 0.85,
    maxRangeMeters: 65,
  },
  smg: {
    id: 'smg',
    typeLabel: 'Hafif Makineli Tüfek',
    name: 'M11 UZI',
    shortName: 'M11 UZI',
    damagePerPellet: 11,     // -%10 v0.3
    pellets: 1,
    fireRatePerSec: 15.0,
    magazineSize: 32,
    reserveAmmo: 96,         // v0.3: 96 yedek (Toplam 128)
    reloadSeconds: 1.4,
    moveSpeedMultiplier: 1.1,
    baseSpreadRad: 0.014,
    airSpreadMultiplier: 2.8,
    falloffStartMeters: 16,
    falloffEndMeters: 34,
    minDamageRatio: 0.75,
    maxRangeMeters: 65,
  },
} as const;

export const KNIFE_CONFIG = {
  id: 'knife' as const,
  typeLabel: 'Yakın Dövüş',
  name: 'Taktik Bıçak',
  shortName: 'Bıçak',
  damage: 50,
  rangeMeters: 2.3,
  cooldownMs: 625,                // 1.6 darbe/sn
  coneHalfAngleRad: (22 * Math.PI) / 180,
  moveSpeedMultiplier: 1.12,      // +%12 hız
} as const;

export const GRENADE_CONFIG = {
  id: 'grenade' as const,
  typeLabel: 'Patlayıcı',
  name: 'El Bombası',
  shortName: 'El Bombası',
  maxCarry: 1,
  poligonRegenSeconds: 4.0,
  maxDamage: 30,
  minDamage: 8,
  fullDamageRadiusMeters: 1.5,
  blastRadiusMeters: 5.0,
  fuseSeconds: 2.0,
  throwSpeed: 15.5,
  throwUpwardBoost: 2.8,
  gravity: 18.0,
  bounceRestitution: 0.42,
  groundFriction: 0.72,
  radiusMeters: 0.12,
  throwAnimMs: 250,
} as const;

export const PLAYER_PHYSICS = {
  // ... önceki sabitler korunur
  maxStamina: 100,
  staminaDrainPerSec: 100 / 3,        // 3.0 sn tam koşu (33.333.../sn)
  staminaRegenPerSec: 10,             // 10.0 sn sıfırdan tam dolum
  staminaRegenDelaySec: 0,            // Koşmayı bırakınca anında dolum başlar
  staminaExhaustedRecoveryThreshold: 20, // %20 (2.0 sn) toparlanma kilidi
} as const;
```

### 3.2 Yeni ve Genişletilmiş Tipler (`shared/src/types.ts`)

```ts
export type EquipmentSlot = 'primary' | 'knife' | 'grenade';
export type CombatSourceId = WeaponId | 'knife' | 'grenade';

export interface GrenadeNetState {
  id: string;
  ownerId: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseRemainingMs: number;
}

export interface PlayerDeathInfo {
  killerId: string;
  killerName: string;
  killerTeam: TeamId;
  weaponId: CombatSourceId; // Geriye dönük alan adı korunarak bıçak/bomba desteklenir
}

// PlayerNetState ek alanları:
// activeSlot: EquipmentSlot;
// grenades: number;          // 0 | 1
// damageDealt: number;

// MatchSnapshot ek alanı:
// grenades: GrenadeNetState[];

export interface MatchHitConfirmEvent {
  targetId: string;
  damage: number;
  isKill: boolean;
  source?: CombatSourceId;
}

export interface MatchMeleeEvent {
  attackerId: string;
  team: TeamId;
  origin: Vec3;
  yaw: number;
  pitch: number;
  hitPlayerId?: string;
}

export interface MatchGrenadeExplodeEvent {
  id: string;
  ownerId: string;
  team: TeamId;
  position: Vec3;
  radius: number;
}

export interface MatchMvpInfo {
  playerId: string;
  nickname: string;
  team: TeamId;
  kills: number;
  deaths: number;
  damageDealt: number;
  kdRatio: number;
}

export interface PlayerMatchStat {
  id: string;
  nickname: string;
  team: TeamId;
  kills: number;
  deaths: number;
  damageDealt: number;
  kdRatio: number;
  ping: number;
}

export interface MatchEndedEvent {
  winnerTeam: TeamId;
  isOvertimeWin: boolean;
  scoreRed: number;
  scoreBlue: number;
  durationSeconds: number;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  mvp: MatchMvpInfo | null;
  stats: PlayerMatchStat[]; // Deterministik genel sıralı
  afkHostTimeoutSeconds: number;
}
```

> **Not (`CombatSourceId` & `kdRatio`)**: `MatchDamageTakenEvent.weaponId` ve `MatchKillFeedEvent.weaponId` de `CombatSourceId` tipine genişletilir (alan adı korunarak mevcut çağrılar minimum kırılımla güncellenir). `kdRatio` hesabı: `deaths === 0 ? kills : Number((kills / deaths).toFixed(2))`.

### 3.3 Ağ Protokolü Ekleri (`shared/src/protocol.ts`)

- **Client → Server**:
  - `'player:switch_slot'`: `(payload: { slot: EquipmentSlot }, ack?: AckCallback<{ slot: EquipmentSlot }>) => void`
  - `'player:melee'`: `(payload: PlayerShootPacket) => void`
  - `'player:throw_grenade'`: `(payload: PlayerShootPacket) => void`
- **Server → Client**:
  - `'match:melee'`: `(event: MatchMeleeEvent) => void`
  - `'match:grenade_explode'`: `(event: MatchGrenadeExplodeEvent) => void`

---

## 4. `v0.3` Kabul ve Doğrulama Kontrol Listesi

### Backend & Shared (`npm run typecheck`, `npm test`, `npm run build`)
- `PLAYER_PHYSICS`: tam koşu `3.0 sn`, sıfırdan tam dolum `10.0 sn` (`0 sn` gecikme), `%20` (`2.0 sn`) `sprintExhausted` kilidi birim testleri.
- `WEAPONS`: `shotgun` (`8×10`, `4/24`), `rifle` (`17`, `30/90`), `smg` (`11`, `32/96`) hasar ve kısmi şarjör doldurma testleri.
- Bıçak: `50` hasar (2 darbede ölüm), `2.3 m` menzil, `625 ms` cooldown, duvar arkası engel (`raycastMap`), spawn protection engeli, dost ateşi engeli, `+12%` hız çarpanı testleri.
- El Bombası: doğuşta `1` adet, `0` iken atma reddi, yeniden doğuşta `1`'e yenilenme, `stepGrenadePhysics` sekme + `2.0 sn` fünye, `<= 1.5 m` tam `30` hasar, `1.5–5.0 m` doğrusal düşüş (`>= 8`), duvar arkası engel, kendi bombası / dost ateşi hasar vermez.
- Slot geçişi: `player:switch_slot` aktif şarjör doldurmayı iptal eder; `grenades === 0` iken `grenade` slotuna geçmeyi engeller.
- Maç sonu: `damageDealt` yalnızca uygulanan gerçek can hasarını toplar; 5 kademeli deterministik genel sıralama + `mvp` objesi doğru üretilir.

### Frontend & Headless E2E Doğrulama (`1280×800`, `1024×768`, `390×844`)
- 0 konsol hatası, 0 sayfa hatası, `npm run typecheck` ve `npm run build` temiz.
- **Masaüstü (`1280×800`)**: Alt orta stamina barı görünür ve sol alttan ayrılmış; hasar alınca 4 köşe kırmızı vinyet + `damage-arc-svg` uyumu; sağ tık `1.25x` (`75° → 60°`) ADS aç/kapa ve bağlam menüsü kapalı; Beretta Superpoze şarjörde eksik fişek kadar kırmızı 12 cal pixel-art fişek animasyonu; Scroll (`primary ↔ knife ↔ grenade`) + slot şeridi; Poligon `4.0 sn` bomba yenilenme; Ana Sayfa `HowToPlayCard` güncel; Maç Sonu altın MVP kartı + 8 sütunlu genel tablo taşmasız.
- **Tablet (`1024×768`)**: Dokunmatik katman aktif; alt orta stamina barı, sağ `⊕ Nişan` (hold-to-ADS), sağ alt dokunmatik slot şeridi ve joystick arasında `0 px` çakışma; Maç Sonu MVP + genel tablo taşmasız.
- **Telefon (`390×844`)**: Dokunmatik oyun katmanı kapalı, `.phone-info-banner` görünür; alt orta stamina barı (`bottom: 164px`) HP, silah+slot ve banner ile çakışmaz; Maç Sonu MVP `2×2` kart + yatay taşmasız genel tablo.
