# breakshooter — Geliştirici Teslimat ve Sorumluluk Ayrımı (`v0.1`)

Bu belge `design/` spesifikasyonlarının `shared/`, `backend/` ve `frontend/` katmanlarına nasıl bölündüğünü, ortak veri sözleşmesi beklentilerini ve doğrulama ölçütlerini tanımlar.

---

## 1. Paket ve Sorumluluk Matrisi

| Paket | Sorumlu | Temel Kapsam |
| :--- | :--- | :--- |
| **`shared/` (`@breakshooter/shared`)** | **Backend** (oluşturur ve korur) · **Frontend** (tüketir) | `APP_VERSION = 'v0.1'`, tüm ortak TS tipleri, 3 silah istatistiği, oyuncu ölçü/hareket fiziği, `AVM_MAP_COLLIDERS` (`58` AABB), `SPAWN_POINTS` (`6`), `POLIGON_SPAWN` + `POLIGON_TARGETS` (`12`), ortak AABB kayma + zıplama + eğilme adım fonksiyonu, `rayIntersectsAABB` yardımcıları, Socket.IO olay sözleşmeleri ve girdi doğrulama şemaları. |
| **`backend/` (`@breakshooter/backend`)** | **Backend** | Express + Socket.IO sunucusu, `/health` uç noktası, oda/lobi/şifre/host devri/kick/sohbet yönetimi, 60 Hz sunucu otoriteli FPS simülasyonu, geçmiş pozisyon tamponu (`~200 ms`) ile lag-compensated hitscan isabet kontrolü, dost ateşi engeli, 5 sn yeniden doğuş + 2 sn doğuş koruması, maç bitişi + `Son Vuruş` uzatması, rate-limit, XSS/girdi güvenliği ve Vitest birim/entegrasyon testleri. |
| **`frontend/` (`@breakshooter/frontend`)** | **Frontend** | React 19 + Vite UI katmanı (Ana Ekran, Lobi, Modallar, HUD, Kill Feed, 5 sn Ölüm + Silah Seçimi, `Tab` Skor, `ESC` Ayarlar, Maç Sonu) + **saf Three.js** 3D motoru (14 birleştirilmiş AVM piksel materyal mesh'i, `THREE.NearestFilter` prosedürel dokular, gerçek insan oranlı eklemli Kırmızı/Mavi karakterler, 3 silah 1P viewmodel + 3P model, pooled tracer & kıvılcım parçacıkları, Web Audio API prosedürel ses motoru, client-side prediction + reconciliation + interpolation, yerel Poligon modu). |

---

## 2. Ortak `shared/` Veri Sözleşmesi Beklentileri

### 2.1 Sabitler ve Temel Tipler (`shared/src/constants.ts`, `types.ts`)

```ts
export const APP_VERSION = 'v0.1' as const;

export type TeamId = 'red' | 'blue';
export type LobbyRole = TeamId | 'spectator';
export type MatchFormat = '1v1' | '2v2' | '3v3';
export type MatchEndCondition = 'kills_10' | 'kills_25' | 'time_180' | 'time_300';
export type RoomStatus = 'waiting' | 'playing' | 'overtime' | 'finished';
export type WeaponId = 'shotgun' | 'rifle' | 'smg';

export interface WeaponConfig {
  id: WeaponId;
  name: string;               // '12 Cal. Yarı Otomatik Tüfek' | 'Tam Otomatik Tüfek' | 'Hafif Makineli Tüfek'
  shortName: string;          // Kill Feed kompakt adı: '12 Cal.' | 'Tam Otomatik' | 'Hafif Makineli'
  damagePerPellet: number;    // shotgun: 14, rifle: 24, smg: 15
  pellets: number;            // shotgun: 8, rifle: 1, smg: 1
  fireRatePerSec: number;     // shotgun: 1.4, rifle: 9.5, smg: 15.0
  magazineSize: number;       // shotgun: 6, rifle: 30, smg: 32
  reloadSeconds: number;      // shotgun: 1.6, rifle: 1.8, smg: 1.4
  moveSpeedMultiplier: number;// shotgun: 1.0, rifle: 1.0, smg: 1.10 (+%10 hız)
  baseSpreadRad: number;      // shotgun: 0.065, rifle: 0.006, smg: 0.014
  falloffStartMeters: number; // shotgun: 7, rifle: 30, smg: 16
  falloffEndMeters: number;   // shotgun: 18, rifle: 55, smg: 34
  minDamageRatio: number;     // shotgun: 0.30, rifle: 0.85, smg: 0.75
  maxRangeMeters: number;     // 65 (AVM diyagonali ~63.2m)
}

export const PLAYER_PHYSICS = {
  maxHp: 100,
  halfWidth: 0.35,            // 0.70m x 0.70m taban
  standingHeight: 1.80,
  standingEyeHeight: 1.62,
  crouchingHeight: 1.25,
  crouchingEyeHeight: 1.06,
  walkSpeed: 5.5,             // m/s
  sprintSpeed: 7.8,           // m/s (eğilirken koşma uygulanmaz)
  crouchSpeed: 3.0,           // m/s
  jumpVelocity: 6.2,          // m/s (maks zıplama ~1.07m -> 1.00m bank üstüne çıkılır, 1.15m tezgaha çıkılmaz)
  gravity: 18.0,              // m/s^2
  respawnSeconds: 5.0,
  spawnProtectionSeconds: 2.0,
  poligonTargetRespawnSeconds: 3.0,
} as const;
```

### 2.2 Harita ve Fizik Fonksiyonları (`shared/src/map.ts`, `physics.ts`)
- `AVM_MAP_COLLIDERS`: `AVM_MAP_SPEC.md §5` içindeki birebir `58` kutu (`id`, `zone`, `category`, `material`, `minX`, `maxX`, `minY`, `maxY`, `minZ`, `maxZ`).
- `SPAWN_POINTS`: `AVM_MAP_SPEC.md §6` içindeki `6` takım doğuş noktası.
- `POLIGON_SPAWN` ve `POLIGON_TARGETS`: `AVM_MAP_SPEC.md §7` içindeki başlangıç ve `12` hedef manken.
- `stepPlayerPhysics(state, input, dt, colliders)`: Hem sunucu (60 Hz otorite) hem istemci (client-side prediction + Poligon) birebir aynı fonksiyonu çalıştırır:
  - `forward = (-Math.sin(yaw), 0, -Math.cos(yaw))`, `right = (Math.cos(yaw), 0, -Math.sin(yaw))`.
  - Eğilmeden ayağa kalkarken üst tavan/engel boşluğu (`1.25m → 1.80m`) kontrol edilir.
  - Eksen bazlı AABB kayma (`X`, `Z`, `Y`) ile duvar köşelerinde takılma önlenir.
- `raycastAABB(origin, dir, maxDist, box)` ve `raycastMap(origin, dir, maxDist, colliders)`: Hitscan atışlarında duvar arkası isabeti engeller.

### 2.3 Socket.IO Olay Sözleşmesi (`shared/src/protocol.ts`)

**İstemci → Sunucu (`ClientToServerEvents`)**:
- `room:list` → açık/şifreli oda özet listesi (`password` asla dönmez, yalnızca `hasPassword: boolean`).
- `room:create` `{ nickname, roomName, format, endCondition, password? }` → oda kurar, `code` döner.
- `room:join` `{ nickname, code, password? }` → odaya katılır; şifreli ve şifresiz ayrımında `INVALID_PASSWORD` / `ROOM_NOT_FOUND` / `ROOM_FULL` döner.
- `room:leave` → odadan ayrılır (host devri / boş oda temizliği).
- `lobby:set_role` `{ role: 'red' | 'blue' | 'spectator', targetPlayerId? }` → oyuncu kendi rolünü, host başka oyuncunun rolünü değiştirir.
- `lobby:select_weapon` `{ weaponId }` → lobi başlangıç silahı seçimi.
- `lobby:update_settings` `{ format?, endCondition? }` → yalnızca host.
- `lobby:kick` `{ targetPlayerId }` → yalnızca host.
- `lobby:chat` `{ message }` → `1–200` karakter, rate-limited, düz metin.
- `match:start` → yalnızca host (her iki takımda en az 1 oyuncu şartı).
- `match:return_lobby` → yalnızca host (`finished → waiting`).
- `player:input` `{ seq, dt, forward, strafe, sprint, crouch, jump, yaw, pitch }` → hareket girdisi.
- `player:shoot` `{ seq, clientTimeMs, yaw, pitch }` → sunucu ateş hızı, şarjör, reload, doğuş koruması iptali ve lag-compensated hitscan doğrular.
- `player:reload` → şarjör doldurma başlatır.
- `player:select_weapon` `{ weaponId }` → yalnızca oyuncu ölüyken (`isAlive === false`) sonraki doğuş için silah seçer.
- `net:ping` `{ sentAt }` → pong ile canlı RTT (`ms`) ölçümü.

**Sunucu → İstemci (`ServerToClientEvents`)**:
- `rooms:update` `RoomSummary[]`
- `room:state` `RoomState` (oda ayarları, oyuncular, roller, hostId, sohbet, durum)
- `room:kicked` `{ reason }`
- `match:snapshot` `{ serverTimeMs, status, scoreRed, scoreBlue, remainingSeconds, isOvertime, players: PlayerNetState[] }` (20–30 Hz yayın; `PlayerNetState` içinde `id, team, x, y, z, vx, vy, vz, yaw, pitch, hp, isAlive, isCrouching, weaponId, ammo, isReloading, reloadRemainingMs, spawnProtected, respawnRemainingMs, kills, deaths, ping, lastProcessedSeq`)
- `match:shot` `{ shooterId, weaponId, origin, hits: Array<{ endPoint, hitPlayerId?, hitWall }> }` (3P namlu parlaması, mermi izi ve kıvılcım için)
- `match:hit_confirm` `{ targetId, damage, isKill }` (yalnızca ateş edene: beyaz/kırmızı hitmarker + ses)
- `match:damage_taken` `{ attackerId, attackerX, attackerZ, damage, newHp }` (yalnızca vurulana: hasar yön göstergesi + ekran sarsıntısı)
- `match:kill_feed` `{ killerId, killerName, killerTeam, victimId, victimName, victimTeam, weaponId, timestamp }`
- `match:overtime` `{ message: 'SON VURUŞ' }`
- `match:ended` `{ winnerTeam, isOvertimeWin, scoreRed, scoreBlue, durationSeconds, stats: PlayerMatchStat[] }`

---

## 3. Backend Uygulama Kontrol Listesi

1. **Monorepo & `shared/`**: Kök `package.json` npm workspaces (`shared`, `backend`, `frontend`), `dev` / `typecheck` / `test` / `build` betikleri.
2. **60 Hz Otoriteli Simülasyon**: `PLAYER_PHYSICS`, `WEAPONS` ve `AVM_MAP_COLLIDERS` üzerinde sunucu otoriteli hareket doğrulaması (hız/teleport sınırlaması), mermi/şarjör/reload/ateş hızı kontrolü.
3. **Lag-Compensated Hitscan**: Oyuncu pozisyon geçmişini `200 ms` tamponda tutup atış zamanına geri sararak `raycastAABB` ile duvar ve oyuncu kutusu kesişimini kontrol etme (headshot çarpanı yok, dost ateşi kapalı, doğuş koruması aktifse `0` hasar, ilk ateşle doğuş koruması anında biter).
4. **Maç Akışı & Güvenlik**: `kills_10`, `kills_25`, `time_180`, `time_300` + eşitlikte `Son Vuruş` uzatması; 5 sn ölüm süresi ve ölüm ekranında `player:select_weapon`; şifrelerin istemciye hiç gönderilmemesi; sohbet ve şifre deneme rate-limit; Vitest testleri (fizik, hitscan, duvar arkası engel, dost ateşi, doğuş koruması, Son Vuruş, şifre/host devri).

---

## 4. Frontend Uygulama Kontrol Listesi

1. **Tasarım Sistemi (`DESIGN_SYSTEM.md`)**: `tokens.css` (`#484141` arka plan, `#332D2D` yüzey, `#DA463E` vurgu), WCAG AA kontrast kuralları, `breakshooter` + `APP_VERSION` (`v0.1`) rozeti.
2. **Katman Ayrımı**: React yalnızca Ana Ekran, Lobi, Modallar, HUD, Kill Feed, 5 sn Ölüm + 3 Silah Seçimi, `Tab` Skor, `ESC` Ayarlar (`localStorage`) ve Maç Sonu ekranlarını yönetir; 3D sahne saf Three.js modüllerinde çalışır (React Three Fiber **kullanılmaz**).
3. **3D AVM Sahnesi & 60+ FPS**:
   - `AVM_MAP_COLLIDERS` (`58` AABB) kutularını `material` grubuna göre birleştirerek en fazla `14` statik mesh üret (`BufferGeometry` merge).
   - `14` prosedürel `CanvasTexture` + `THREE.NearestFilter` + `generateMipmaps = false`.
   - `HemisphereLight` + `2× DirectionalLight` (`castShadow = false`).
   - Mermi izi (tracer) ve piksel kıvılcım parçacıkları için sabit boyutlu nesne havuzu (object pool); `requestAnimationFrame` döngüsünde yeni `Vector3`/mesh tahsisi yapma.
   - Ayarlardan `Standart` (`Math.min(dpr, 1.5)`) / `Performans` (`1.0`) `renderer.setPixelRatio` geçişi.
4. **Karakterler, Silahlar ve Hissiyat**:
   - Gerçek insan oranlı (`1.80m` / `1.25m`) eklemli Kırmızı/Mavi 3D karakterler, yürüyüş/koşma/eğilme/zıplama animasyonu, `2 sn` yarı saydam kalkan, `90 ms` hit flash.
   - 3 silahın (`12 Cal. Yarı Otomatik Tüfek`, `Tam Otomatik Tüfek`, `Hafif Makineli Tüfek`) 1P viewmodel + 3P el modeli, geri tepme, şarjör animasyonu, namlu parlaması, dinamik nişangah (sağ tık yakınlaştırma YOK).
   - Web Audio API prosedürel ses motoru (3 benzersiz silah sesi, reload, adım, isabet, öldürme, Son Vuruş).
5. **Ağ ve Poligon**:
   - Çok oyunculuda `stepPlayerPhysics` ile client-side prediction + server reconciliation, diğer oyuncularda `100 ms` bufferlı pürüzsüz interpolation.
   - Yerel Poligon modu: aynı Three.js sahnesi + `POLIGON_SPAWN` + `12` hedef manken (`100 HP`, yıkılma parçacığı, `3 sn` yeniden dikilme, `1/2/3` anlık silah değişimi).
