# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.6`)

Bu belge `breakshooter v0.6` kapsamındaki ekranların yerleşimini, bölgesel vuruş hasarlarını (`MPT-76 18/13/10`, `M11 UZI 15/10/8`, `Tisaş M1911 18/12/8`, Beretta `8×10`), silah kartı gösterimlerini (ateş hızı kartlarda görünmez), el bombasının doğuşta yenilenmesini ve artırılmış fırlatma hızını, `Shift` ile yavaş yürümeyi, yürüyüş kamera salınımını, genişletilmiş hedef artısını ve korunan pixel-art skor, dört slot, ADS, doğuş koruması ile ölüm animasyonu kazanımlarını geliştiricilerin uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.6`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.6] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + v0.6 Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · 12 Hedef + Bölgesel Kafa/Üst/Alt + M1911 + Bıçak + Bomba (patlayınca yenilenir)]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · En fazla 5 sn Ana Silah Seçimi · 3 sn Koruma Bilgisi]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Bölgesel Hasar & Kafa Vuruşu · Yürüyüş Kamerası · 4 Slot]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet]
    FALL -->|0.75 sn Tamamlandı| DEATH[Ölüm + Öldüren/Kaynak/KAFA + Ana Silah Seçimi · Kalan 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Ana Silah + M1911 7/14 + 3 sn Koruma + 1 El Bombası]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Pixel-Art Oyun İçi Skor Tablosu · 4v4 Uyumlu]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[ESC Duraklama / Ayarlar Menüsü · v0.6]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Pixel-Art Maç Sonu · Altın MVP Kartı + 8 Sütunlu Genel Tablo + 15 sn AFK]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (Breakball Düzeni · `#DA463E` / `#484141`)

Breakball iki sütunlu yerleşimi, sol panel Hızlı Maç (`1v1–4v4`) + Lobi Oluştur + Poligon Antrenman + Oda Kodu ve sağ sütun **sıfır-Poligon** Açık Odalar + altında **Nasıl Oynanır** kartı korunur; `v0.6`'te sürüm rozeti **`v0.6`** ve **Nasıl Oynanır** `Shift = Yürü` açıklaması güncellenir.

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.6]                          [ ● Bağlı · 22 ms ]     [ 🔊 Ses ]  |
+------------------------------------------------------------------------------------+
|                                                                                    |
|  +---------------------------------+   +----------------------------------------+  |
|  | OYUNCU KİMLİĞİ                  |   | AÇIK ODALAR (3)  [Tümü][Bekl][Şifresiz]|  |
|  | 3D Pixel-Art AVM arenasına gir. |   |                                        |  |
|  |                                 |   | +------------------------------------+ |  |
|  | Kullanıcı Adı              9/16 |   | | AVM Kapışma #1 [4v4][25 Öld] 6/8   | |  |
|  | [ Kaptan_99                   ] |   | | #A7K9P2 · Host: Kaptan  Bekl [Katıl]| |  |
|  | 2–16 karakter · kaydedildi      |   | +------------------------------------+ |  |
|  |                                 |   | | Gece Derbisi 🔒 [2v2][5 dk]  3/4   | |  |
|  | +-- HIZLI MAÇ ----------------+ |   | | #M4P8Q1 · Host: Mert    Bekl [Katıl]| |  |
|  | | HIZLI MAÇ   Uygun açık oda  | |   | +------------------------------------+ |  |
|  | | [1v1][●2v2][3v3][4v4]       | |   |                                        |  |
|  | | [      ⚡ Hızlı Maç       ] | |   +----------------------------------------+  |
|  | |   (#DA463E Primary CTA)     | |                                               |
|  | +-----------------------------+ |   +----------------------------------------+  |
|  |                                 |   | NASIL OYNANIR     Kontroller & kısayol |  |
|  | [       + Lobi Oluştur        ] |   |----------------------------------------|  |
|  | [     🎯 Poligon Antrenman    ] |   | Hareket          | Yürü                |  |
|  |                                 |   | [W][A][S][D]     | Normal yürüyüşten   |  |
|  | ----------- veya -------------- |   |                  | -%30 yavaş  [Shift] |  |
|  |                                 |   |------------------+---------------------|  |
|  | Oda Kodu ile Katıl              |   | Zıpla            | Eğil                |  |
|  | [ A7K9P2            ] [ Katıl ] |   | Havada dağılım   | [Ctrl] / [C]        |  |
|  +---------------------------------+   | [Space]          |                     |  |
|                                        |------------------+---------------------|  |
|                                        | Ateş / Vur / At  | Yakınlaştır         |  |
|                                        | Bomba: doğuşta 1 | 1.10x–1.25x · -%20  |  |
|                                        | [Sol Tık]        | [Sağ Tık]           |  |
|                                        |------------------+---------------------|  |
|                                        | Ekipman Değiştir | Şarjör              |  |
|                                        | Silah/M1911/Bıç/ | Yedek mermi sınırlı |  |
|                                        | Bomba   [Scroll] | [R]                 |  |
|                                        |----------------------------------------|  |
|                                        | [1][2][3][4] Slot · [Q] Hızlı Geçiş ·  |  |
|                                        | [Tab] Skor · [F] Tam Ekran · [M] Ses · |  |
|                                        | [Esc] Menü                             |  |
|                                        +----------------------------------------+  |
+------------------------------------------------------------------------------------+
```

### 2.2 `HowToPlayCard.tsx` Güncelleme Kuralları (`v0.6`, 2×4 Izgara)

1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
2. **Yürü**: `<kbd>Shift</kbd>` · alt not: **`Normal yürüyüşten -%30 yavaş`** *(v0.6 güncellemesi — hızlı koşma ve stamina kaldırıldı; tüm yönlerde sınırsız, ADS ile uyumlu)*
3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
4. **Eğil**: `<kbd>Ctrl</kbd> / <kbd>C</kbd>`
5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>` · alt not: `Her doğuşta 1 el bombası`
6. **Yakınlaştır**: `<kbd>Sağ Tık</kbd>` · alt not: `1.10x–1.25x · -%20 hareket hızı`
7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / M1911 / Bıçak / Bomba`
8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
- **Alt Kısayol Şeridi (`.how-to-play-shortcuts`)**:
  - `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Q</kbd> Hızlı Geçiş` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

---

## 3. Ekran 2 & 3 — Lobi Modalları, Bekleme Lobisi (`/room/:code`) ve `DeployOverlay`

- Lobi Oluştur (`1v1–4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`, opsiyonel şifre + IP rate limit) ve 3 sütunlu Bekleme Lobisi korunur.
- **`WeaponCardGrid` (Bekleme Lobisi, Maça Hazırlık, Ölüm Ekranı ve Poligon ESC)**: Kartlarda ateş hızı `/sn` hiç gösterilmez; alt satır yalnızca şarjör/yedek değeridir.
  - **Pompalı Tüfek — Beretta Superpoze**: `Hasar: 8×10 (Saçma)` · `Şarjör: 4 / 24` *(bölge ayrımı yok)*
  - **Tam Otomatik Tüfek — Sarsılmaz MPT-76**: **`Kafa 18 · Üst 13 · Alt 10`** · **`Şarjör: 30 / 90`**
  - **Hafif Makineli Tüfek — M11 UZI**: `Yakın-Orta · Çok Seri` · **`Kafa 15 · Üst 10 · Alt 8`** · **`Şarjör: 32 / 96`** *(oynanıştaki +%10 hareket hızı korunur, kartta yazılmaz)*
- **Başlangıç Silahın açıklaması (`WaitingLobbyView`)**: `Maç içinde yalnızca ölüm ekranında değiştirilebilir`
- **Tisaş M1911 sabit yan silahı**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (Kafa 18 · Üst 12 · Alt 8 · 7/14)`** ile başlar. `4.5/sn` mekanik ateş hızı korunur, kart alanında gösterilmez.
- **`DeployOverlay` alt notu**: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası verilir · Canlıyken ana silah değiştirilmez.`

---

## 4. Ekran 4 — Poligon Antrenman Modu (`v0.6`)

### 4.1 Keskin Pixel-Art Poligon Üst Barı (`.hud-poligon-capsule`)

```text
+================================================================================+
|  POLİGON ANTRENMAN     Yıkılan Hedef: 14     [Kafa -18]                        |
|  [1] Beretta  [2] MPT-76  [3] M11 UZI  [4] M1911  [5] Bıçak  [6] Bomba ×1      |
+================================================================================+
  ^ border-radius: 0 · 2px #120E0E · üst 3px #67CEFF · Kafa vuruşunda altın etiket
```

- **Bölgesel Vuruş Geri Bildirimi (`poligonLastDamageText`, `v0.6`)**:
  - `Sarsılmaz MPT-76`, `M11 UZI` ve `Tisaş M1911` ile hedef mankenlere yapılan atışlar aynı `classifyPlayerHitZone` + `calculateWeaponDamage` formülüyle hesaplanır ve bölge adını gösterir:
    - Kafa: **`Kafa -18`** / `Kafa -15` / `Kafa -18` (sırasıyla MPT-76 / UZI / M1911; altın `.hud-poligon-dmg.is-headshot` vurgusu + altın hitmarker + `★ KAFA` kayan hasar + kask tınısı)
    - Üst Gövde: **`Üst Gövde -13`** / `Üst Gövde -10` / `Üst Gövde -12`
    - Alt Gövde: **`Alt Gövde -10`** / `Alt Gövde -8` / `Alt Gövde -8`
  - `Beretta Superpoze`: mevcut toplam saçma hasarı gösterimi korunur (örn. `Beretta Superpoze -80`, kafa ayrımı yapılmaz).
- **6 Keskin Piksel Seçici Düğme**:
  - **`[1] Beretta Superpoze`**, **`[2] Sarsılmaz MPT-76`**, **`[3] M11 UZI`**: İlgili ana silahı seçip `primary` slota geçer; **ana silah + Tisaş M1911 (`7/14`) cephanesini tam yeniler**, el bombası stoğunu değiştirmez.
  - **`[4] M1911`**: `pistol` slotuna geçer (`Tisaş M1911`, `7/14`, yarı otomatik `4.5/sn`, **`18 / 12 / 8`** bölgesel hasar, `1.15x` ADS).
  - **`[5] Bıçak`**: `knife` slotuna geçer (`50` hasar).
  - **`[6] Bomba ×1`**: `grenade` slotuna geçer (`30` tam hasar; harcanınca `×0` sönük, yaşam içi süreli yenilenme yok; patlama bitince stok `×1` olur). Tooltip: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`.
  - **El Bombası Fırlatma (`GRENADE_CONFIG`)**: `throwSpeed: 21.0 m/s`, `throwUpwardBoost: 3.6 m/s`; çok oyunculuda her yeniden doğuşta `maxCarry: 1` stok verilir, Poligon'da patlama tamamlanınca `×1` yeniden hazır olur. Yaşam içinde zamanlı yenilenme ve yenilenme çubuğu yoktur.
- **Poligon Fizik & Hissiyat Eşitliği**: `stepPlayerPhysics` (`Shift` `-%30` yavaş yürüme + silah bazlı ADS `1.10x–1.25x` + `-%20` hız), genişletilmiş `DynamicCrosshair`, `evaluateWalkCameraBob` (`walk/slowWalk/crouch`) + `cameraLandingDip` yürüyüş kamerası, sol/sağ alternatifli ayak sesleri (`Shift` yavaş yürüyüşte `~%45` kısık) ve TurboDuty 1P fare/silah hissiyatı çok oyunculu ile birebir aynı çalışır.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Pixel-Art Skor Tabelası ve Kafa Vuruşu HUD (`v0.6`)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓                                                                                  ▓║ <- 4 Köşe Hasar Vinyeti
║  [🛡️ Doğuş Koruması 2.4s]    ╔══════╦═══════════╦══════╗    [● 60 FPS | 24 ms]    ║    (Ölümde 0.75 sn
║                              ║▌■ 14 ║   02:18   ║ 12 ■▐║    [⛶ Tam Ekran] [☰ Menü]║     koyu kırmızı düşüş)
║                              ║▌     ║ Hedef: 25 ║     ▐║                          ║
║                              ╚══════╩═══════════╩══════╝  Kaptan [M1911][KAFA] Mert║
║                               ^ 0px keskin pixel-art      Zeynep [El Bombası] Ege  ║
║                                 skor tabelası (4px gölge)                          ║
║                                         ╭─╮  (damage-arc-svg: 60° kırmızı yay)     ║
║                                       ╭──+──╮ ★ KAFA -18  (Altın Kafa Hasarı)      ║
║                                       ╰─────╯ (Altın #FBBF24 Kafa Hitmarker)       ║
║                                                                                    ║
║                                                                                    ║
║                                                                    ▄▄▄▄▄▄▄▄        ║
║                                                                   █████████▄       ║
║                                                                      7 / 14        ║
║   ♥ 100                                                      [1🔫][2🔫][3🔪][4💣×1]║
║                                                                     ↕ Scroll       ║
║▓                                                                                  ▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Sadece can      ^ Alt orta: Temiz (Stamina barı yok) ^ Sağ alt: 4 Slot + M1911
```

### 5.2 `v0.6` HUD Etkileşim & Durum Kuralları

1. **Üst Orta Pixel-Art Skor Tabelası (`.hud-score-capsule`)**:
   - `border-radius: 0`, `2px solid #120E0E`, `2px` iç bevel, `0 4px 0` sert piksel gölge; sol `4px` Kırmızı `#DA463E` kanat + kare piksel rozet + `--font-pixel` skor, orta `#191414` gömülü saat/hedef yuvası, sağ `4px` Mavi `#3B82F6` kanat + kare piksel rozet + `--font-pixel` skor. `SON VURUŞ` altın piksel çerçeve korunur.
2. **Kafa Vuruşu Görsel & Ses Akışı (`v0.6`)**:
   - `match:hit_confirm` (`hitZone`, `isHeadshot`) veya Poligon kafa isabeti geldiğinde:
     - **Hitmarker**: Öldürücü değilse `hitmarkerKind = 'headshot'` (`#FBBF24` altın-amber, `scale 1.14`); öldürücü kafa vuruşunda `hitmarkerKind = 'kill'` + `hitmarkerIsHeadshot = true` (`#FF5A52` iç X + güçlü altın `#FBBF24` dış parlama, `scale 1.28`).
     - **Kayan Hasar Sayısı**: `FloatingDamageEvent.isHeadshot === true` ise sağ üstte altın `★ KAFA -18` (MPT-76/M1911) veya `★ KAFA -15` (UZI) (öldürmede `#FF5A52` sayı + altın `★ KAFA` etiket ve dış parlama) süzülür.
     - **Kill Feed**: `item.isHeadshot === true` iken silah etiketinin hemen sağında keskin `0px` `[KAFA]` rozeti (`#261E11` / `#FBBF24` / `#FDE68A`) görünür (`Kaptan [M1911] [KAFA] → Mert`).
     - **`DeathOverlay`**: `lastDeath.isHeadshot === true` ise öldüren satırının yanında aynı `[KAFA]` rozeti yer alır (`"[Kaptan_99] seni [Tabanca] Tisaş M1911 ile vurdu. [KAFA]"`).
     - **Ses**: `AudioEngine.playHit(isKill, source, isHeadshot)` parlak metalik kask/kafa tınısını çalar.
3. **`Shift` ile Yavaş Yürüme & Stamina Barının Kaldırılması (`v0.6`)**:
   - Hızlı koşma (`7.8 m/s`), `3 sn` stamina sistemi, `YORGUN` durumu ve alt orta stamina barı (`.hud-stamina-wrap`, şimşek ikonu) tamamen kaldırılır; alt orta alan temiz kalır.
   - `Shift` basılı tutulduğunda karakter normal hareket hızından (`5.5 m/s`) tam **`-%30` daha yavaş** (`3.85 m/s`) yürür; tüm yönlerde sınırsız çalışır, eğilme (`3.0 m/s`) aktifken eğilme hızı önceliklidir ve ADS ile birlikte uyumludur (`3.08 m/s`).
4. **Genişletilmiş Hedef Artısı (`DynamicCrosshair`), Yürüyüş Kamerası & Ayak Sesi Senkronu (`v0.6`)**:
   - Tüm silahlarda ~%35–40 daha geniş, okunaklı `DynamicCrosshair`: `MPT-76` (`gap 8.5 -> 5.5`, `len 11.0 -> 9.0`, `stroke 2.2`, nokta `1.4`), `M11 UZI` (`gap 11.0 -> 7.5`, `len 9.0 -> 7.5`, `stroke 2.2`, nokta `1.4`), `Tisaş M1911` (`gap 7.0 -> 4.6`, `len 8.0 -> 6.5`, `stroke 2.0`, nokta `1.4`), `Beretta Superpoze` (`r 19.0 -> 16.2`, yarım kiriş `6.5`, `stroke 2.4`, nokta `1.6`), `Bıçak` (`tickOffset 12 -> 16`, çizgi `5 px`) ve `El Bombası` (`r = 14 px`). `Shift` yavaş yürüyüşte hareket dağılımı doğal olarak daha dardır.
   - `evaluateWalkCameraBob` normal yürüyüşte (`±0.024 m`), `Shift` yavaş yürüyüşte (`±0.014 m`) ve eğilmede (`±0.011 m`) çok hafif baş salınımı uygular; yere inişte `cameraLandingDip` (`max -0.055 m`) ve hafif iniş darbesi çalar; ADS'te **`%75` sönümlenir**; `prefers-reduced-motion: reduce` iken **`0`** olur. Sol/sağ alternatifli (`±6%` perde) yumuşak AVM ayak sesleri adım inişine kilitlenir ve `Shift` yavaş yürüyüşte **`~%45`** kısık + hıza orantılı seyrek çalınır.
5. **4 Slotlu Ekipman Döngüsü (`Scroll`, Klavye ve Slot Şeridi)**:
   - `primary → pistol → knife → grenade → primary` (`grenades === 0` iken `grenade` atlanır).
   - Çok oyunculu: `1` Ana Silah, `2` Tabanca (`Tisaş M1911`), `3` Taktik Bıçak, `4` El Bombası, `Q` hızlı geçiş. Poligon: `1/2/3` ana silahlar, `4` M1911, `5` Bıçak, `6` Bomba.
   - **Tisaş M1911**: Yarı otomatik (`4.5/sn`), **`18 / 12 / 8`** (Kafa/Üst/Alt) hasar, `damagePerPellet: 12`, `7/14` şarjör/yedek, `1.35 sn` 1P reload animasyonu.
6. **Silah Bazlı ADS (`1.10x–1.25x`, `-%20` Hız), `3 sn` Koruma & `0.75 sn` Ölüm Düşüşü**:
   - `Beretta 68.18° (1.10x)` · `Tisaş M1911 65.22° (1.15x)` · `M11 UZI 62.50° (1.20x)` · `MPT-76 60.00° (1.25x)`, ADS'te `× 0.80` hareket hızı (`Shift` yavaş yürüyüşle birlikte `3.08 m/s`) korunur.
   - Sol üst `3.0s` doğuş koruması ve ölümde `0.75 sn` 1P yere düşüş → `DeathOverlay` akışı korunur.
   - `DeathOverlay` alt notu: `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi ve el bombası (1 adet) yenilenir.`

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (`1024×768`) & Telefon (`390×844`)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844`) dokunmatik oyun katmanı kapalı ve `.phone-info-banner` görünürdür.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 2.4s]    ╔═════╦══════════╦═════╗  [📊 Skor]          [60 FPS] [⛶] [☰ Menü]   |
|              ║▌■14 ║  02:18   ║ 12■▐║                  Kaptan [M1911][KAFA] Mert   |
|              ╚═════╩══════════╩═════╝                                              |
|                                          +  ★ KAFA -18    (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|                                                                                    |
|                                                         [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     ╭───────╮                                                                      |
|     │  (●)  │  (Tam itiş = Normal hız · Hafif itiş = Analog yavaş) [⬇ Eğil] (🔥ATEŞ)|
|     ╰───────╯                                                             (76×76px)|
|                                                        [Silah][M1911][Bıçak][💣×1] |
|   ♥ 100                                                              ▄▄▄▄▄  7 / 14 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v0.6` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet 4'lü Dokunmatik Slot Şeridi & Analog Joystick Kuralı**:
   - `.touch-slot-strip` (`right: 24px; bottom: 98px;`, `[Silah]`, `[M1911]`, `[Bıçak]`, `[💣 ×1]`) sol joystick, sağ alt silah+sayaç ve sağ aksiyon kümesiyle **`0 px` çakışmasız** korunur (alt orta stamina barı kaldırıldığı için orta alt görüş alanı tamamen temizdir).
   - Sol joystick üst eşik otomatik koşu (`AUTO_SPRINT_THRESHOLD`, `autoSprinting`, `▲` sprint oku) **kaldırılır**; joystick tam itişte normal tam hızda (`5.5 m/s`), hafif itişte analog orantılı yavaş hızda hareket eder (`onMoveChange(forward, strafe, false)`). Kill Feed `[KAFA]` rozeti ve merkez `★ KAFA` kayan hasar sayısı sağ üst/merkez sınırları içinde taşmasız kalır.
2. **Tablet `↻ R` ve `⊕ Nişan` Güncellemesi**:
   - `canReload` ve `canAds` artık **`activeSlot === 'primary' || activeSlot === 'pistol'`** koşuluyla çalışır (`Tisaş M1911` elindeyken de `↻ R` şarjör doldurur ve `⊕ Nişan` basılı tutularak `1.15x` yakınlaştırır + `-%20` hız uygular).
   - `ATEŞ` tuşu `pistol` slotunda her dokunuşta 1 yarı otomatik atış yapar (fire-and-aim korunur).
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Üst pixel-art skor tabelası `grid-template-columns: minmax(64px, auto) minmax(90px, auto) minmax(64px, auto)` ile ortada taşmadan oturur.
   - Sağ alt `.hud-slot-strip` 4 kompakt öğe (`height: 21px`, `padding: 0 4px`, `gap: 3px`, toplam genişlik `~172px`) ile sol alt HP (`~105px`) arasında `>85px` boşluk bırakır.
   - Alt orta stamina barı kaldırıldığı için `.phone-info-banner`, sol alt HP ve sağ alt 4'lü slot şeridi arasında ekstra ferah boşluk ve `0 px` çakışma korunur.

---

## 7. Ekran 7 — Oyun İçi Pixel-Art `Tab` Skor Tablosu (`ScoreboardOverlay`)

```text
╔══════════════════════════════════════════════════════════════════════════════════╗
║  AVM Kapışma #1 · 4v4 · 25 Öldürme                             Kalan: 02:18      ║
╠════════════════════════════════════════╦═════════════════════════════════════════╣
║▌▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║▌▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║  ■ KIRMIZI TAKIM                   14  ║  ■ MAVİ TAKIM                       12  ║
║  Oyuncu             K   D  Hasar  Ping ║  Oyuncu              K   D  Hasar  Ping ║
║  ───────────────────────────────────── ║  ────────────────────────────────────── ║
║▌ ■ Kaptan_99 (Sen)  8   3    940  22ms ║  ■ Mert_07           6   4    720  31ms ║
║  ■ Zeynep           4   4    510  45ms ║  ✕ Ege (Doğuyor)     4   5    480  28ms ║
║  ✕ Arda (Doğuyor)   2   5    290  64ms ║  ■ Deniz             2   5    310  39ms ║
╠════════════════════════════════════════╩═════════════════════════════════════════╣
║  İzleyiciler: Selin                                                              ║
╚══════════════════════════════════════════════════════════════════════════════════╝
  ^ 0px keskin piksel çerçeve (#120E0E) · ■ canlı / ✕ ölü piksel simge · Silkscreen skor
```

- `Tab` basılı tutulduğunda (tablette üstteki `[📊 Skor]` toggle ile) açılır; `border-radius: 0`, `2px solid #120E0E`, iç bevel ve `0 6px 0` sert gölge kullanır.
- Canlı oyuncular `#4ADE80` `8×8px` kare piksel (`■`), ölü oyuncular `#FF9088` keskin `✕` ile ayrışır; yerel oyuncu satırında sol `4px` `#DA463E` şerit bulunur.

---

## 8. Ekran 8 & 9 — `ESC` Menüsü ve Pixel-Art Maç Sonu MVP + Genel Tablo (`MatchEndOverlay`)

- **`ESC` Menüsü (`EscSettingsModal`)**: Sürüm rozeti `[v0.6]`, Fare Hassasiyeti, Ses Düzeyi, Grafik Ölçeği, FPS/Ping toggle, Host/Non-Host `Lobiye Dön` akışı ve Poligon 3 ana silah seçici (`8×10 · 4/24`, `18/13/10 · 30/90`, `15/10/8 · 32/96`) korunur.

### 8.1 Pixel-Art Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 740px`, `v0.6` Pixel Sıra Numarası Düzeltmesi)

```text
╔══════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║                           ★ KIRMIZI TAKIM KAZANDI ★                              ║
║                             [ SON VURUŞ İLE ZAFER ]*                             ║
║                                   25   —   19                                    ║
║                            Maç Süresi: 03:42 · 4v4                               ║
║                                                                                  ║
║  ╔════════════════════════════════════════════════════════════════════════════╗  ║
║  ║▌ [👑 MAÇIN MVP'Sİ]                         ┌────┐ ┌────┐ ┌────┐ ┌──────┐  ║  ║
║  ║▌ Kaptan_99  [■ Kırmızı Takım] (Sen)        │ 14 │ │  5 │ │2.80│ │ 1640 │  ║  ║
║  ║▌                                           │ÖLD │ │ÖLME│ │ K/D│ │HASAR │  ║  ║
║  ║▌                                           └────┘ └────┘ └────┘ └──────┘  ║  ║
║  ╚════════════════════════════════════════════════════════════════════════════╝  ║
║    ^ 0px keskin altın piksel çerçeve (#FBBF24) + 6px sol altın şerit             ║
║                                                                                  ║
║  ┌────────────────────────────────────────────────────────────────────────────┐  ║
║  │  # │ Takım   │ Oyuncu                   │ Öldürme │ Ölme │  K/D │ Hasar │ Ping │
║  │────┼─────────┼──────────────────────────┼─────────┼──────┼──────┼───────┼──────│
║  │ 01 │ ■ Kırm. │ [MVP] 👑 Kaptan_99 (Sen) │      14 │    5 │ 2.80 │  1640 │ 22ms │
║  │ 02 │ ■ Mavi  │ Mert_07                  │      11 │    7 │ 1.57 │  1310 │ 31ms │
║  │ 03 │ ■ Kırm. │ Zeynep                   │       7 │    6 │ 1.17 │   890 │ 45ms │
║  │ 04 │ ■ Mavi  │ Ege                      │       5 │    8 │ 0.63 │   640 │ 28ms │
║  └────────────────────────────────────────────────────────────────────────────┘  ║
║                                                                                  ║
║  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]             ║
║                                                                                  ║
║  [ Odadan Çık ]                                    [ ↻ Tekrar Oyna (Lobiye Dön) ]║
╚══════════════════════════════════════════════════════════════════════════════════╝
```

### 8.2 Responsive Taşmasız Doğrulama Matrisi (`MatchEndOverlay`)

| Ekran Boyutu | MVP Kartı | 8 Sütunlu Genel Tablo | Yatay Taşma |
| :--- | :--- | :--- | :---: |
| **Masaüstü (`1280×800`)** | Yatay (kimlik sol, 4 gömülü piksel metrik kutusu sağ) | 8 sütun yatay kaydırmasız tek bakışta tam sığar (`max-width: 740px`) | **`0 px`** |
| **Tablet (`1024×768`)** | Yatay, `max-width: 740px` ortalanır | 8 sütun yatay kaydırmasız tam sığar (`4v4` 8 oyuncu temiz kaydırma) | **`0 px`** |
| **Telefon (`390×844`)** | Dikey yığın + `.mvp-metrics` `2×2` keskin piksel ızgara | `.match-end-table-wrap` iç yatay kaydırma (`overflow-x: auto`, `11px`, `padding: 6px 4px`, `white-space: nowrap`) — modal ve sayfa dışına taşma yok | **`0 px`** |

- **`v0.6` Sıra Numarası Font Kuralı**: `.scoreboard-table td.num.rank-cell` seçicisi `font-family: var(--font-pixel)` ile tanımlanarak `01`, `02`, `03`… sıra numaralarının tüm tarayıcılarda `Silkscreen` piksel fontuyla çizilmesi güvenceye alınır (`.is-first` `#FBBF24`).
