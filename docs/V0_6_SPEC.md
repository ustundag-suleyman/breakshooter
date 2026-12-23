# breakshooter v0.6 Teknik ve Tasarım Kapsam Belgesi

Bu belge, kullanıcı tarafından istenen `v0.6` el bombası yeniden doğuş yenilemesi ve artırılmış fırlatma mesafesi, `Tisaş M1911` bölgesel hasar dengesi, başlangıç silahı bilgilendirme metni sadeleştirmesi ve silah kartlarındaki saniye (`/sn`) bilgisinin kaldırılması / `M11 UZI` alt başlığı güncellemesi için **Tasarımcı -> Backend -> Frontend -> QA/Reviewer -> Release/DevOps** ekiplerinin tek doğruluk kaynağıdır.

## 0. Sürüm Bilgisi
- **Uygulama Sürümü (`APP_VERSION`)**: `'v0.6'`
- **Paket Sürümleri (`package.json`)**: `0.6.0` (`root`, `shared`, `backend`, `frontend`)
- **Ortak Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **İş Akışı**: Tam ekip akışı geçerlidir (**Tasarımcı + Backend -> Frontend -> QA/Reviewer PASS -> Release/DevOps**). *(v0.5'teki QA muafiyeti yalnızca o sürüm içindi; v0.6'da bağımsız QA incelemesi zorunludur.)*
- **Korunan Canlı Güvenlik ve Özellikler**: `TRUST_PROXY=1`, `CLIENT_IP_HEADER=cf-connecting-ip,true-client-ip`, sıkı `CORS_ORIGIN` allowlist, IP bazlı oda şifre limiti, `v0.5` bölgesel vuruş hasarları (`MPT-76 18/13/10`, `UZI 15/10/8 @ 11.4/sn`, `Superpoze 8×10` sabit), `Shift` ile `-%30` yavaş yürüme (`3.85 m/s`, stamina çubuğu yok), yürüyüş kamera salınımı, genişletilmiş hedef artıları, silah bazlı ADS (`1.10x/1.15x/1.20x/1.25x`) & `-%20` hareket hızı, `3 sn` doğuş koruması, 1P/3P ölüm düşüşü, keskin pixel-art skor tabelaları ve MVP özellikleri korunur.

---

## 1. El Bombası: Her Öldüğünde Yeniden 1 Adet ve Artırılmış Fırlatma Mesafesi (#1)

### 1.1 Yeniden Doğuşta Bomba Yenilemesi (`refillOnRespawn: true`)
- **Ortak Sabitler (`shared/src/constants.ts` -> `GRENADE_CONFIG`)**:
  - `maxCarry: 1` (aynı yaşamda en fazla 1 adet taşınır; yaşam içinde süreyle kendi kendine yenilenmez, HUD'da yenilenme çubuğu eklenmez)
  - `refillOnRespawn: true` *(v0.5'te `false` idi)*
  - `poligonRegenSeconds: 0`
- **Çok Oyunculu Sunucu (`backend/src/match/MatchEngine.ts`)**:
  - Oyuncu maça `1` adet el bombasıyla başlar.
  - Bomba atıldığında stok `0` olur; aynı yaşam içinde tekrar atılamaz ve süreyle dolmaz.
  - Oyuncu öldüğünde ve yeniden doğduğunda (`spawnPlayer`), `GRENADE_CONFIG.refillOnRespawn === true` kuralıyla `player.grenades = GRENADE_CONFIG.maxCarry` (`1`) olarak yenilenir.
  - Oyuncu bombasını kullanmadan ölürse de yeniden doğuşta stok yine `1` kalır (`maxCarry = 1`, üst üste birikmez).
- **Poligon Antrenman (`frontend/src/game/GameEngine.ts`)**:
  - Poligon modunda oyuncu ölmediği için yeni bomba fırlatma mesafesinin rahatça test edilebilmesi amacıyla:
    - Atılan bomba patladığında (`detonatePoligonGrenade` sonunda) `poligonGrenadeStock` yeniden `GRENADE_CONFIG.maxCarry` (`1`) olarak yenilenir ve HUD güncellenir (`pushHudTelemetry()`).
    - Aynı anda havada en fazla 1 bomba olabilir; bomba havadayken stok `0` görünür ve ikinci bomba atılamaz; HUD'da herhangi bir yenilenme çubuğu gösterilmez.

### 1.2 Artırılmış Bomba Fırlatma Mesafesi
- **Ortak Sabitler (`shared/src/constants.ts` -> `GRENADE_CONFIG`)**:
  - `throwSpeed`: `15.5` -> **`21.0`** m/s (`+%35.5` fırlatma hızı)
  - `throwUpwardBoost`: `2.8` -> **`3.6`** m/s (`+%28.6` dikey kalkış desteği)
  - Korunan sabitler: `gravity: 18.0`, `fuseSeconds: 2.0`, `bounceRestitution: 0.42`, `groundFriction: 0.72`, `radiusMeters: 0.12`, `throwAnimMs: 250`, `maxDamage: 30`, `minDamage: 8`, `fullDamageRadiusMeters: 1.5`, `blastRadiusMeters: 5.0`.
- **Fiziksel Menzil Profili (AVM Haritası: `36 m × 52 m`, Tavan `6.0 m`)**:
  - Düz atış (`0°` eğim): ilk sekme `9.7 m -> 14.4 m`, `2.0 sn` toplam menzil `17.8 m -> 25.6 m` (`+%44`)
  - Hafif kavisli atış (`12°` eğim): ilk sekme `13.8 m -> 22.4 m`, toplam menzil `22.2 m -> 33.9 m` (`+%53`), tepe yüksekliği `3.48 m`
  - Yüksek kavisli atış (`20°` eğim): ilk sekme `16.2 m -> 27.1 m`, toplam menzil `24.3 m -> 36.2 m` (`+%49`), tepe yüksekliği `5.00 m` (`6.0 m` tavan altında güvenli; daha dik açılarda gerçekçi tavan sekmesi korunur)
- **Tünelleme ve Çarpışma Güvenliği (`shared/src/physics.ts`)**:
  - `stepGrenadePhysics` mesafe tabanlı alt adımlaması (`maxStepDist = radiusMeters * 0.5 = 0.06 m`, üst sınır `16`) `21.0 m/s` hızda ~7 alt adım kullanarak duvar/zemin/tavan ve düşman çarpışma doğruluğunu korur.

---

## 2. Tisaş M1911 Bölgesel Hasar Güncellemesi (#2)

- **Ortak Sabitler (`shared/src/constants.ts` -> `PISTOL_CONFIG`)**:

| Silah | ID | Kafa (`head`) | Üst Gövde (`upper`) | Alt Gövde (`lower`) | `damagePerPellet` | Diğer Özellikler |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Tisaş M1911** | `pistol` | **`18`** *(eski: 22)* | **`12`** *(eski: 16)* | **`8`** *(eski: 12)* | **`12`** *(eski: 16)* | `4.5/sn`, yarı otomatik, `7/14`, `1.35 sn` şarjör, `1.08x` hız, `1.15x` ADS, `18–42 m` düşüm (`min 0.72`) |

- Diğer üç ana silahın (`Beretta Superpoze 8×10`, `Sarsılmaz MPT-76 18/13/10 @ 9.5/sn`, `M11 UZI 15/10/8 @ 11.4/sn`) hasar ve atış hızı değerleri değiştirilmez.
- Mesafe hasar düşümü (`18–42 m`, `minDamageRatio: 0.72`) yeni taban değerlere otomatik uygulanır (`42 m+` uzaklıkta: kafa `13`, üst `9`, alt `6`).
- Hem çok oyunculu sunucu (`MatchEngine.ts`) hem de Poligon (`GameEngine.ts`) ortak `PISTOL_CONFIG` ve `calculateWeaponDamage` üzerinden aynı hasarları uygular.

---

## 3. Silah Kartları ve Başlangıç Silahı Bilgilendirme Metni (#3 & #4)

### 3.1 Silah Kartlarında Saniye (`/sn`) Bilgisinin Kaldırılması ve UZI Alt Başlığı (`frontend/src/components/WeaponCardGrid.tsx`)
- `WeaponCardGrid` içindeki silah kartlarında ateş hızı (`/sn`) bilgisi **gösterilmez**:
  - Alt istatistik satırı yalnızca şarjör bilgisini gösterir: `Şarjör: ${weapon.magazineSize} / ${weapon.reserveAmmo}`
  - Eski `1.4/sn · `, `9.5/sn · `, `11.4/sn · ` ön ekleri kaldırılır.
  - `compact` görünüm zaten `/sn` içermez (`${dmgStr} · ${weapon.magazineSize}/${weapon.reserveAmmo}`), korunur.
- `M11 UZI` rol / alt başlık satırı (`WEAPON_META.smg.role`):
  - Eski: `'Çok Seri · +%10 Hız'`
  - Yeni: **`'Yakın-Orta · Çok Seri'`** *(Diğer iki karttaki `'Yakın Mesafe · Yıkıcı'` ve `'Orta-Uzak · Dengeli'` ayracıyla tutarlı; oynanıştaki `moveSpeedMultiplier: 1.1` hareket hızı avantajı korunur.)*
- Tüm 3 kartın son metin düzeni:
  1. **Beretta Superpoze** (`POMPALI TÜFEK`):
     - `Yakın Mesafe · Yıkıcı`
     - `Hasar: 8×10 (Saçma)`
     - `Şarjör: 4 / 24`
  2. **Sarsılmaz MPT-76** (`TAM OTOMATİK TÜFEK`):
     - `Orta-Uzak · Dengeli`
     - `Kafa 18 · Üst 13 · Alt 10`
     - `Şarjör: 30 / 90`
  3. **M11 UZI** (`HAFİF MAKİNELİ TÜFEK`):
     - `Yakın-Orta · Çok Seri`
     - `Kafa 15 · Üst 10 · Alt 8`
     - `Şarjör: 32 / 96`

### 3.2 Başlangıç Silahı Bilgilendirme Yazısı (`frontend/src/components/WaitingLobbyView.tsx`)
- `BAŞLANGIÇ SİLAHIN` bölüm başlığının yanındaki/altındaki `.field-hint` metni birebir şu şekilde güncellenir:
  ```
  Maç içinde yalnızca ölüm ekranında değiştirilebilir
  ```
- Eski `· Yan silah: Tisaş M1911 (...) · El bombası maç başına 1 adettir` eki tamamen kaldırılır.

### 3.3 Diğer Ekranlarda Bomba Kuralı Metin Tutarlılığı
- `frontend/src/components/HowToPlayCard.tsx`:
  - `Ateş / Vur / At` satırı notu: `El bombası maç başına 1 adettir` -> **`Her doğuşta 1 el bombası`**
- `frontend/src/components/DeployOverlay.tsx`:
  - Alt bilgi metni: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası verilir · Canlıyken ana silah değiştirilmez.`
- `frontend/src/components/DeathOverlay.tsx`:
  - Alt bilgi metni: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi ve el bombası (1 adet) yenilenir.`
- `frontend/src/components/MatchHud.tsx`:
  - Poligon `[6]` bomba butonu `title`: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`

---

## 4. Doğrulama ve Kabul Kriterleri
- **Ortak Paket & Sunucu (`shared/` + `backend/`)**:
  - `APP_VERSION === 'v0.6'`, paket sürümleri `0.6.0`.
  - `GRENADE_CONFIG.refillOnRespawn === true`, `throwSpeed === 21.0`, `throwUpwardBoost === 3.6`, `maxCarry === 1`.
  - `PISTOL_CONFIG.damagePerPellet === 12`, `zoneDamage === { head: 18, upper: 12, lower: 8 }`.
  - Birim/entegrasyon testleri: oyuncu bomba attıktan sonra aynı yaşamda `0` stokta kalır, ölünce ve yeniden doğunca tekrar `1` adet el bombası alır (bombayı atmadan ölünce de `1` kalır, birikmez); artırılmış fırlatma hızıyla düz atış menzili belirgin biçimde uzundur (duvar/tavan tünellemesi yoktur); `Tisaş M1911` ayakta ve eğilirken kafa `18` / üst `12` / alt `8` hasar verir.
- **İstemci (`frontend/`)**:
  - Bekleme Lobisi `BAŞLANGIÇ SİLAHIN` alanında bilgilendirme yazısı tam olarak `"Maç içinde yalnızca ölüm ekranında değiştirilebilir"` görünür.
  - Tüm `WeaponCardGrid` kartlarında `/sn` ibaresi hiç görünmez; `M11 UZI` kartında `"Yakın-Orta · Çok Seri"` yazar.
  - `HowToPlayCard`, `DeployOverlay`, `DeathOverlay` ve `MatchHud` metinlerinde eski `"maç başına 1"` / `"Maçta 1 hak"` ifadesi kalmaz.
  - Poligon'da `M11 UZI` / `MPT-76` / `M1911` bölgesel vuruşları doğru hasarları (`M1911` için `Kafa -18`, `Üst Gövde -12`, `Alt Gövde -8`) verir; Poligon'da atılan bomba patladıktan sonra stok yeniden `1` olur ve yenilenme barı görünmez.
  - Çok oyunculu 1v1 canlı maçta bomba atılıp ölündükten sonra yeniden doğuşta stok `×1` olarak geri gelir.
  - Kökten `npm run typecheck`, `npm test`, `npm run build` sıfır hatayla geçer; masaüstü (`1280×800`), tablet (`1024×768`) ve telefon (`390×844`) görünümlerinde 0 konsol hatası ve 0 yatay taşma doğrulanır.
