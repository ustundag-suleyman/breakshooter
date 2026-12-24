# breakshooter — Ekranlar, HUD ve Kullanıcı Akışları (`v0.7.3`)

Bu belge `breakshooter v0.7.3` kapsamındaki ekranların yerleşimini, 2× ölçekte arkaplansız çapraz pixel-art şırınga + sade `E` HUD'unu, Kill Feed silah ikonlarını, güncel `Beretta DT11` hızını ve `KWC M11 Uzi` adını, MPT-76'nın tam hızda `~23.0 px` hedef artısını ve korunan v0.7 kararlarını geliştiricilerin uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı (`v0.7.3`)

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.7.3 + Canlı Çevrimiçi Sayaç] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Hızlı Maç 1v1–4v4| QM{Uygun Açık Oda Var mı?}
    QM -->|Evet: En dolu + en eski| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + v0.7.3 Silah Kartları]
    QM -->|Hayır: NO_AVAILABLE_ROOM| QMERR[Hızlı Maç Kutu İçi Uyarı]
    QMERR --> HOME

    HOME -->|Poligon Antrenman| RANGE[Poligon Antrenman · 12 Hedef + Bölgesel Hasar + MPT-76 Yürüyüş Dağılımı + M1911 + Bıçak + Bomba + Can İğnesi E]
    RANGE -->|ESC -> Lobiye Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · 1v1–4v4 / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı · IP Rate Limit]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| DEPLOY[Maça Hazırlık · En fazla 5 sn Ana Silah Seçimi · 3 sn Koruma + 1 Bomba + 1 Can İğnesi]
    DEPLOY -->|Maça Gir / Süre Doldu| MATCH[Canlı Maç · Bölgesel Hasar · C Eğil Toggle · Arkaplansız Şırınga HUD E +30 HP · 4 Slot]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|E Tuşu · Can < 100 · Hak 1| HEAL[0.60 sn 1P Can İğnesi Animasyonu · +30 HP · Yeşil Parıltı]
    HEAL --> MATCH

    MATCH -->|Ölüm 0 HP| FALL[0.75 sn 1P Yere Düşme Animasyonu · Koyu Kırmızı Vinyet]
    FALL -->|0.75 sn Tamamlandı| DEATH[Ölüm + Öldüren/Kaynak/KAFA + Ana Silah Seçimi · Kalan 5 sn Sayaç]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş · Ana Silah + M1911 7/21 + 3 sn Koruma + 1 Bomba + 1 Can İğnesi]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut / Tablet Toggle| SCORE[Pixel-Art Oyun İçi Skor Tablosu · 4v4 Uyumlu]
    MATCH -->|ESC / Sağ Üst Menü| ESCMENU[ESC Duraklama / Ayarlar Menüsü · v0.7.3]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Host: Lobiye Dön| LOBBY
    ESCMENU -->|Host: Odadan Çık / Non-Host: Lobiye Dön| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Pixel-Art Maç Sonu · Altın MVP + Yan Yana Kırmızı/Mavi Tablolar + 15 sn AFK]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Host: Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`) (Breakball Düzeni · `#DA463E` / `#484141`)

Breakball iki sütunlu yerleşimi, sol panel Hızlı Maç (`1v1–4v4`) + Lobi Oluştur + Poligon Antrenman + Oda Kodu ve sağ sütun **sıfır-Poligon** Açık Odalar + altında **Nasıl Oynanır** kartı korunur. `v0.7.3`'de sürüm rozeti **`v0.7.3`** olur; üst çubuktaki Breakball tarzı canlı çevrimiçi oyuncu sayacı (`.badge-online`) ve **Nasıl Oynanır** kartındaki **`C aç/kapa · Ctrl basılı tut`** ile **`Can İğnesi [E]`** korunur.

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`, `max-width: 1240px`, `grid-template-columns: 380px minmax(0, 1fr)`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.7.3]       [ ● Bağlı · 22 ms ]  [ 👥 12 çevrimiçi ]  [ 🔊 Ses ] |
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
|  | [ A7K9P2            ] [ Katıl ] |   | Havada dağılım   | C aç/kapa · Ctrl    |  |
|  +---------------------------------+   | [Space]          | basılı tut [C]/[Ctrl]|  |
|                                        |------------------+---------------------|  |
|                                        | Ateş / Vur / At  | Yakınlaştır         |  |
|                                        | Her doğuşta 1    | 1.10x–1.25x · -%20  |  |
|                                        | el bombası [Sol] | [Sağ Tık]           |  |
|                                        |------------------+---------------------|  |
|                                        | Ekipman Değiştir | Şarjör              |  |
|                                        | Silah/M1911/Bıç/ | Yedek mermi sınırlı |  |
|                                        | Bomba   [Scroll] | [R]                 |  |
|                                        |----------------------------------------|  |
|                                        | Can İğnesi  +30 HP · Her doğuşta 1 kez |  |
|                                        |                                    [E] |  |
|                                        |----------------------------------------|  |
|                                        | [1][2][3][4] Slot · [Q] Hızlı Geçiş ·  |  |
|                                        | [Tab] Skor · [F] Tam Ekran · [M] Ses · |  |
|                                        | [Esc] Menü                             |  |
|                                        +----------------------------------------+  |
+------------------------------------------------------------------------------------+
```

### 2.2 Ana Sayfa Üst Çubuk Çevrimiçi Oyuncu Rozeti (`.top-header-right`, `v0.7` #1)

- **Konum**: `.top-header-right` içinde `Bağlı · X ms` rozetinin hemen sağına, ses kapatma (`🔊`) butonunun soluna yerleşir.
- **Görünürlük Koşulu**: Yalnızca `connectionStatus === 'connected' && onlineCount !== null` iken render edilir (`disconnect` / `connect_error` durumunda `onlineCount` sıfırlanıp gizlenir; sahte veya donuk sayı gösterilmez).
- **Bileşen & Erişilebilirlik**:
  - `className="badge badge-online tabular-nums"`
  - `<UsersIcon size={12} className="badge-online-icon" />` + `{onlineCount} çevrimiçi`
  - `title="Şu an {onlineCount} çevrimiçi oyuncu"` ve `aria-label="Şu an {onlineCount} çevrimiçi oyuncu"`
- **Responsive Doğrulama**: `1280×800` ve `1024×768` tek satırda sağa hizalı; `390×844` telefon genişliğinde kompakt üst çubuk (`.top-header` `flex-wrap: wrap`, `.brand-wordmark` `16px`, `.badge` `10.5px` `padding: 0 6px`, `.icon-btn` `30×30px`) ile **`0 px` yatay taşma**.

### 2.3 `HowToPlayCard.tsx` Güncelleme Kuralları (`v0.7.3`, 2×4 Izgara + Tam Genişlikli Can İğnesi Satırı)

1. **Hareket**: `<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>`
2. **Yürü**: `<kbd>Shift</kbd>` · alt not: `Normal yürüyüşten -%30 yavaş` *(hızlı koşma ve stamina yok; tüm yönlerde sınırsız, ADS ile uyumlu)*
3. **Zıpla**: `<kbd>Space</kbd>` · alt not: `Havada dağılım artar`
4. **Eğil** *(Güncellendi `v0.7` #2)*: `<kbd>C</kbd> / <kbd>Ctrl</kbd>` · alt not: **`C aç/kapa · Ctrl basılı tut`**
5. **Ateş / Vur / At**: `<kbd>Sol Tık</kbd>` · alt not: `Her doğuşta 1 el bombası`
6. **Yakınlaştır**: `<kbd>Sağ Tık</kbd>` · alt not: `1.10x–1.25x · -%20 hareket hızı`
7. **Ekipman Değiştir**: `<kbd>Scroll</kbd>` · alt not: `Silah / M1911 / Bıçak / Bomba`
8. **Şarjör**: `<kbd>R</kbd>` · alt not: `Yedek mermi sınırlı`
9. **Can İğnesi** *(YENİ `v0.7` #6, `grid-column: 1 / -1` tam genişlikli satır — 2 sütunlu ızgara simetrisini bozmaz)*: `<kbd>E</kbd>` · alt not: **`+30 HP · Her doğuşta 1 kez`** (sol kenarda ince zümrüt `#4ADE80` vurgu şeridiyle hemen seçilir)
- **Alt Kısayol Şeridi (`.how-to-play-shortcuts`)**:
  - `<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> Slot` · `<kbd>Q</kbd> Hızlı Geçiş` · `<kbd>Tab</kbd> Skor` · `<kbd>F</kbd> Tam Ekran` · `<kbd>M</kbd> Ses` · `<kbd>Esc</kbd> Menü`
- **Açık Odalar (Sıfır Poligon Kuralı Korunur)**: Boş ve çevrimdışı durumlarda hiçbir Poligon butonu/metni gösterilmez.

---

## 3. Ekran 2 & 3 — Lobi Modalları, Bekleme Lobisi (`/room/:code`) ve `DeployOverlay`

- Lobi Oluştur (`1v1–4v4`, `10 Öldürme | 25 Öldürme | 3 Dakika | 5 Dakika`, opsiyonel şifre + IP rate limit) ve 3 sütunlu Bekleme Lobisi korunur.
- **`WeaponCardGrid` (`v0.7.3` — Bekleme Lobisi, Maça Hazırlık, Ölüm Ekranı ve Poligon ESC)**: Kartlarda ateş hızı `/sn` HİÇ gösterilmez; alt satır yalnızca güncel şarjör/yedek değeridir:
  - **Pompalı Tüfek — Beretta DT11**: `Hasar: 8×10 (Saçma)` · **`Şarjör: 6 / 30`** *(bölge ayrımı yok; etkili menzil `10–23 m`, `min 0.35`, `baseSpreadRad: 0.058`)*
  - **Tam Otomatik Tüfek — Sarsılmaz MPT-76**: **`Kafa 19 · Üst 14 · Alt 11`** · **`Şarjör: 25 / 125`** *(oynanış atış hızı `9.0/sn` ve yürüyüş dağılımı kartta yazılmaz)*
  - **Hafif Makineli Tüfek — KWC M11 Uzi**: alt başlık **`Yakın-Orta · Çok Seri`** · **`Kafa 16 · Üst 12 · Alt 10`** · **`Şarjör: 32 / 160`** *(oynanıştaki `+%10` hareket hızı korunur, kartta yazılmaz)*
- **Başlangıç Silahın açıklaması (`WaitingLobbyView`, korunur)**: birebir `Maç içinde yalnızca ölüm ekranında değiştirilebilir`
- **Tisaş M1911 sabit yan silahı**: Tüm oyuncular seçtikleri ana silaha ek olarak Slot #2'de **`Tisaş M1911 (Kafa 16 · Üst 12 · Alt 10 · 7/21)`** ile başlar (`4.5/sn` mekanik ateş hızı korunur, kart alanında gösterilmez).
- **`DeployOverlay` alt notu (`v0.7.3`)**: `Doğuşta 3 saniye hasar koruması aktif olur · Her doğuşta 1 el bombası ve 1 can iğnesi ([E] +30 HP) verilir · Canlıyken ana silah değiştirilmez.`

---

## 4. Ekran 4 — Poligon Antrenman Modu (`v0.7.3`)

### 4.1 Keskin Pixel-Art Poligon Üst Barı (`.hud-poligon-capsule`)

```text
+================================================================================+
|  POLİGON ANTRENMAN     Yıkılan Hedef: 14     [Kafa -19]                        |
|  [1] Beretta  [2] MPT-76  [3] KWC M11 Uzi  [4] M1911  [5] Bıçak  [6] Bomba ×1      |
+================================================================================+
  ^ border-radius: 0 · 2px #120E0E · üst 3px #67CEFF · Kafa vuruşunda altın etiket
```

- **Bölgesel Vuruş Geri Bildirimi & MPT-76 Yürüyüş Dağılımı (`poligonLastDamageText`, `v0.7.3`)**:
  - `Sarsılmaz MPT-76`, `KWC M11 Uzi` ve `Tisaş M1911` ile hedef mankenlere yapılan atışlar aynı `classifyPlayerHitZone` + `calculateWeaponDamage` formülüyle hesaplanır ve bölge adını gösterir:
    - Kafa: **`Kafa -19`** / **`Kafa -16`** / **`Kafa -16`** (sırasıyla MPT-76 / UZI / M1911; altın `.hud-poligon-dmg.is-headshot` vurgusu + altın hitmarker + `★ KAFA` kayan hasar + kask tınısı)
    - Üst Gövde: **`Üst Gövde -14`** / **`Üst Gövde -12`** / **`Üst Gövde -12`**
    - Alt Gövde: **`Alt Gövde -11`** / **`Alt Gövde -10`** / **`Alt Gövde -10`**
  - Poligon'da `Sarsılmaz MPT-76` ile yürürken `GameEngine.ts` yatay hızı (`Math.hypot(vx, vz)`) `generatePelletDirections`'a aktarır; hedef artısı boşluğu tam hızda `gap = 8.5 + spreadPx × 1.03 = 8.5 + (10.8 × 1.3) × 1.03 = 22.96 px ≈ 23.0 px` olur; fizik spread `0.009 → 0.0117 rad` olur.
  - `Beretta DT11`: `8×10` saçma hasarı, **`1.75/sn` atış hızı (`1.4/sn`'den `+%25`)**, `6 / 30` şarjör, `10–23 m` falloff, `1–6` fişek doldurma (örn. `Beretta DT11 -80`).
- **6 Keskin Piksel Seçici Düğme**:
  - **`[1] Beretta DT11`** (`6/30`), **`[2] Sarsılmaz MPT-76`** (`25/125`), **`[3] KWC M11 Uzi`** (`32/160`): İlgili ana silahı seçip `primary` slota geçer; **ana silah + Tisaş M1911 (`7/21`) cephanesini tam yeniler**, el bombası ve can iğnesi stoğunu değiştirmez.
  - **`[4] M1911`**: `pistol` slotuna geçer (`Tisaş M1911`, **`7/21`**, yarı otomatik `4.5/sn`, **`16 / 12 / 10`** bölgesel hasar, `1.15x` ADS).
  - **`[5] Bıçak`**: `knife` slotuna geçer (`50` hasar).
  - **`[6] Bomba ×1`**: `grenade` slotuna geçer (`30` tam hasar; **`24.5 m/s`** fırlatma, düz atış ilk düşüş **`~17.0 m`**; harcanınca `×0` sönük, patlama bitince `×1` yeniden hazır). Tooltip: `Patlayıcı — El Bombası (Her doğuşta 1 adet, 30 Tam Hasar)`.
- **Poligon Can Yenileme İğnesi Testi (`v0.7.3`)**:
  - Oyuncu `poligonHealCharges = 1` ile başlar. Poligon'da **`E`** tuşuna (veya tablette `İğne` butonuna) basıldığında can `100` olsa bile `600 ms` 1P şırınga vurma animasyonu, başlangıç/tamamlanma sesleri, sol alt HP üstündeki arkaplansız çapraz şırınga + `E` altında minimal `3 px` yeşil ilerleme çizgisi, yeşil köşe parıltısı (`.heal-corner-vignette`) ve şırınganın üstünden yükselen `+30 HP` bildirimi eksiksiz oynar; tamamlandıktan **`2.0 sn`** (`poligonResetDelayMs`) sonra şırınga otomatik tekrar canlı zümrüt hazır duruma döner.
- **Poligon Pointer-Lock İpucu (`GameView.tsx`)**: `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · E can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · 1-3 silah · 4 M1911 · 5 bıçak · 6 bomba · ESC menü`.

---

## 5. Ekran 5 — Canlı Maç Ekranı, Pixel-Art Skor Tabelası, Hasar Vinyeti ve Arkaplansız Şırınga HUD (`v0.7.3`)

### 5.1 Masaüstü HUD Yerleşim İskeleti (`1280×800`, `100vw × 100vh`)

```text
╔════════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓                                                                              ▓▓▓║ <- Belirgin 4 Köşe Hasar Vinyeti
║▓ [🛡️ Doğuş Koruması 2.4s]    ╔══════╦═══════════╦══════╗    [● 60 FPS | 24 ms]   ▓║    (48% 48% + inset kenar derinliği;
║                              ║▌■ 14 ║   02:18   ║ 12 ■▐║    [⛶ Tam Ekran] [☰ Menü]║     merkez nişangah %100 şeffaf)
║                              ║▌     ║ Hedef: 25 ║     ▐║                          ║
║                              ╚══════╩═══════════╩══════╝  Kaptan [M1911][KAFA] Mert║
║                               ^ 0px keskin pixel-art      Zeynep [El Bombası] Ege  ║
║                                 skor tabelası (4px gölge)                          ║
║                                         ╭─╮  (damage-arc-svg: 60° kırmızı yay)     ║
║                                       ╭──+──╮ ★ KAFA -19  (Altın Kafa Hasarı)      ║
║                                       ╰─────╯ (Altın #FBBF24 Kafa Hitmarker)       ║
║                                                                                    ║
║   +30 HP  (şırınganın 8 px üstünden yükselir)                      ▄▄▄▄▄▄▄▄        ║
║   ↗💉 E   (arkaplansız 45° çapraz şırınga + sade E)               █████████▄       ║
║   ♥ 100 HP                                                         25 / 125        ║
║▓                                                            [1🔫][2🔫][3🔪][4💣×1]▓║
║▓▓▓                                                                 ↕ Scroll     ▓▓▓║
╚════════════════════════════════════════════════════════════════════════════════════╝
  ^ Sol alt: Üstte arkaplansız çapraz şırınga + E,   ^ Alt orta: Temiz  ^ Sağ alt: 4 Slot
    altta kutusuz ♥ 100 HP (0 kutu, 0 arkaplan)       (Stamina yok)
```

### 5.2 `v0.7.3` HUD Etkileşim & Durum Kuralları

1. **Sol Alt Dikey Can & Arkaplansız 45° Çapraz Şırınga HUD'u (`.hud-vitals-cluster` & `.hud-heal-slot`, `v0.7.3` #1)**:
   - `.hud-vitals-cluster` dikey düzenlidir (`flex-direction: column; align-items: flex-start; gap: 6px;`): üstte **tamamen arkaplansız, çerçevesiz, kutusuz** 45° çapraz `PixelSyringeGlyph` (`56×56` masaüstü / `48×48` tablet / `40×40` telefon) + hemen sağında sade **`E`** harfi (`[E]` köşeli parantez, kutu, `×1` veya `+30` yok); altında mevcut kutusuz **`♥ 100 HP`**. İkon ve E, önceki HUD ölçülerinin iki katına çıkar; telefonda ikon+E bloğu yaklaşık `70 px` genişlikte kalır, HP kümesi (~`112 px`) genişliği belirler.
   - `4` görsel durum keskin piksel `drop-shadow` / `text-shadow` ile doğrudan sahne üstünde ayrışır:
     - **(a) Hazır + Hasarlı** (`healCharges > 0 && hp < maxHp`): canlı zümrüt yeşil serum + parlak `#FAF7F5` `E` (`hp <= 50` iken hafif yeşil `drop-shadow` nefesi).
     - **(b) Hazır + 100 HP**: net ama sakin görünüm (`opacity: 0.78`, dış parlama yok).
     - **(c) Uygulanıyor (`600 ms`)**: parlak yeşil parıltılı şırınga + `#86EFAC` `E` + altında arkaplansız/minimal **`3 px`** yeşil ilerleme çizgisi.
     - **(d) Tükendi**: soluk gri çapraz şırınga + soluk gri `E` (`opacity: 0.35`, `grayscale(0.85)`).
   - Çok oyunculuda **`E`** tuşuna basıldığında yalnızca `healCharges > 0 && hp < 100 && !isHealing` (ve canlı, izleyici değil, ölüm/bomba kilidi yok) iken sunucuya `player:heal` gönderilir ve 0 ms gecikmeyle yerel `0.60 sn` 1P şırınga vurma animasyonu + `playHealInjectStart()` başlar. `100 HP` iken iğne boşa harcanmaz.
   - `600 ms` boyunca oyuncu yürüyebilir, eğilebilir ve zıplayabilir; ancak ateş, bıçak, bomba, şarjör doldurma ve slot değişimi kilitlidir (devam eden reload/ADS iptal edilir).
   - `600 ms` tamamlandığında (oyuncu hâlâ canlıysa) `match:heal` (`phase: 'complete'`) gelir: can `+30 HP` (tavan `100 HP`) artar, `playHealComplete()` çalar, **`0.42 sn`** yumuşak yeşil köşe parıltısı (`.heal-corner-vignette`) ve `.hud-vitals-cluster` üst kenarından (`bottom: calc(100% + 8px)` — çapraz şırınganın **`8 px` üstünden**, sıfır çakışmayla) yükselen **`+30 HP`** bildirimi görünür. Enjeksiyon bitmeden ölünürse can eklenmez; sonraki doğuşta `healCharges` tekrar **`1`** olur.
   - **2× HUD Ölçeği:** Masaüstü `56×56` şırınga + `36 px E`, tablet `48×48` + `30 px E`, telefon `40×40` + `26 px E`; 24×24 viewBox diyagonal SVG bozulmadan ölçeklenir. Telefonda toplam ikon/E genişliği yaklaşık `70 px`, HP kümesi yaklaşık `112 px` olduğundan sola yaslı blok `390 px` ekranı taşırmaz.
2. **Sağ Üst Kill Feed Silah Simgeleri**: `.kill-feed-weapon-icon` her satırda silah adının yerini alır; Beretta DT11, MPT-76, KWC M11 Uzi, M1911, bıçak ve bomba için küçük pixel-art sprite kullanılır. Masaüstü/tablet `24×9 px`, telefon `21×8 px` (8:3 kaynak sprite oranı korunur); silah adı yalnızca erişilebilir `aria-label` olarak bulunur. Silah ikonundan sonra varsa keskin `KAFA` rozeti görünür.
3. **Belirginleştirilmiş 4 Köşe Hasar Vinyeti (korunur)**:
   - Hasar alındığında ekranın 4 köşesinde **`48% 48%`** elipsler + `inset 0 0 68px` kenar derinliğiyle (`--hud-damage-corner` `0.94`, `--hud-damage-corner-mid` `0.56`) belirgin kırmızı parlama oluşur (`computeDamageCornerPeak`: `11 HP → 0.637`, `14 HP → 0.669`, `19 HP → 0.723`, `30 HP → 0.840`, `45+ HP → 1.000`; sönüm `0.46 / 0.56 / 0.68 sn`); `<= 30 HP` iken `36% 36%` elipslerle `0.20..0.44` nefes ritmi sürer. **Merkez nişangah ve orta ekran `%100` şeffaf kalır**, `damage-arc-svg` (`z-index: 4`) net seçilir.
4. **`C` Eğilme Aç/Kapa (Toggle) & `Ctrl` Basılı Tutma (korunur)**:
   - Masaüstünde `KeyC` (`!e.repeat`) eğilmeyi açar/kapatır (`keyup` kapatmaz); `ControlLeft`/`ControlRight` (`Ctrl`) basılı tutma yedeği korunur (`resolveDesktopCrouchInput(crouchToggled, ctrlHeld)`).
   - Ölüm (`startLocalDeathFall` veya canlı->ölü), yeniden doğuş, `awaitingDeploy`, `setInputBlocked(true)`, pointer-lock çıkışı (`!locked`), pencere `blur` ve `setTouchMode(true)` anlarında `crouchToggled = false` sıfırlanır.
   - Alçak engel altında `C` ile kapatıldığında `canStandUp` kontrolü üst boşluk açılana kadar eğili tutup boşluk açılınca otomatik ayağa kaldırır.
   - Çok oyunculu pointer-lock ipucu (`GameView.tsx`): `WASD yürü · Shift yavaş yürü (-%30) · C eğil (aç/kapa) · E can iğnesi (+30 HP) · Sağ tık yakınlaştır · Scroll ekipman · R şarjör · Tab skor · ESC menü`.
5. **Üst Orta Pixel-Art Skor Tabelası, Silah Dengesi (`v0.7.3`), Kafa Vuruşu, `Shift` Yavaş Yürüme, 4 Slot & Silah Bazlı ADS**:
   - `Beretta DT11` (`1.75/sn`, `+%25`; `6/30`, `1–6` fişek doldurma, `1.10x`), **`Sarsılmaz MPT-76` (`25/125`, `19/14/11`, `9.0/sn`, tam hızda `~23.0 px`, hareket spread payı `×1.3`, `1.25x`)**, `KWC M11 Uzi` (`32/160`, `16/12/10`, `1.20x`), **`Tisaş M1911` (`7/21`, `16/12/10`, `1.15x`)**, `Bıçak` (`50`), **`El Bombası` (`30`, her doğuşta `1` adet, `24.5 m/s` / `4.1 m/s`, ilk düşüş `~17.0 m`)**, genişletilmiş `DynamicCrosshair`, `Shift` `-%30` yavaş yürüme (stamina barı yok), `evaluateWalkCameraBob`, `3.0s` doğuş koruması ve `0.75 sn` 1P ölüm düşüşü uygulanır.
   - `DeathOverlay` alt notu (`v0.7.3`): `Yeniden doğuşta 3 saniye hasar koruması aktif olur; ana silah, Tisaş M1911 cephanesi, el bombası (1 adet) ve 1 can iğnesi ([E] +30 HP) yenilenir.`
   - Kill Feed'de silah adının yerine `.kill-feed-weapon-icon` kullanılır (`24×9px`; telefonda `21×8px` (8:3 kaynak oranı)); tam silah adı `aria-label` olarak korunur ve varsa `KAFA` rozeti ikondan sonra gelir.

---

## 6. Ekran 5B — Tablet Dokunmatik Oynanış Katmanı (`1024×768`) & Telefon (`390×844`)

Tablet tespiti (`hasTouch && Math.min(window.innerWidth, window.innerHeight) >= 600`) korunur; telefonlarda (`390×844`) dokunmatik oyun katmanı kapalı ve `.phone-info-banner` görünürdür.

### 6.1 Yatay Tablet Yerleşim Krokisi (`1024×768`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ 2.4s]    ╔═════╦══════════╦═════╗  [📊 Skor]          [60 FPS] [⛶] [☰ Menü]   |
|              ║▌■14 ║  02:18   ║ 12■▐║                  Kaptan [M1911][KAFA] Mert   |
|              ╚═════╩══════════╩═════╝                                              |
|                                          +  ★ KAFA -19    (Sağ Boş Alan:           |
|                                                           Dokunmatik Bakış/Nişan)  |
|                                                                                    |
|                                                         [↻ R]  [⊕ Nişan] [⬆ Zıpla] |
|     ╭───────╮                                                                      |
|     │  (●)  │  (Tam itiş = Normal hız ·     [↗💉 İğne ×1] [⬇ Eğil]     (🔥 ATEŞ)   |
|     ╰───────╯   Hafif itiş = Yavaş)           (54×54px)   (54×54px)    (76×76px)   |
|                                                        [Silah][M1911][Bıçak][💣×1] |
|   ↗💉 E                                                                            |
|   ♥ 100 HP   (28 px dikey boşluk → joystick)                        ▄▄▄▄▄ 25 / 125 |
+------------------------------------------------------------------------------------+
```

### 6.2 `v0.7.3` Tablet & Telefon Çakışmasızlık Ölçüleri
1. **Tablet Sol Alt Şırınga HUD + Sağ Alt `İğne` Dokunmatik Butonu (`1024×768`)**:
   - Sağ alt `.touch-action-cluster` (`right: 24px; bottom: 150px;`) alt satırındaki **`54×54px`** dokunmatik Can İğnesi butonu (`.touch-btn.touch-btn-sm.touch-btn-heal`) aynen korunur ve aynı yeni 45° çapraz `PixelSyringeGlyph` (`20×20`) + `×1`/`×0` etiketini gösterir (`aria-label="Can İğnesi (+30 HP)"`).
   - Sol alt `.hud-layer.is-tablet .hud-vitals-cluster` dikey düzenlidir (`left: 24px; bottom: 20px; flex-direction: column; align-items: flex-start; gap: 5px;`): üstte arkaplansız `48×48` çapraz şırınga + `30px` `E`, altta `36px` `.hud-pixel-hp-num` (`♥ 100 HP`).
   - **Çakışmasızlık Hesabı (`1024×768`)**:
     - Alt aksiyon satırı genişliği: `54 + 12 + 54 + 12 + 76 = 208px` (`x = 792..1000`); sol joystick (`x = 28..160`) ile arada **`632 px`** yatay boşluk.
     - Aksiyon kümesi tabanı `bottom: 150px`, 4'lü `.touch-slot-strip` (`bottom: 98px`, `height: 40px` → `98..138`) ile arada **`12 px`** dikey boşluk.
     - Sol alt `.hud-vitals-cluster` toplam yüksekliği yaklaşık **`95.3 px`** (`bottom: 20..115.3px`); joystick bounds `x: 28..160, y: 524..656` ile kutu seviyesinde `~2.5 px` örtüşme olur. Görünür glif aralığı en az `1.2 px`, E ile joystick `6.45 px`; glifleri joystick hit alanından uzak tut (`+30 HP` toast `pointer-events: none`, `700 ms` yukarı süzülür).
     - **Toplam**: **`0 px` çakışma**.
2. **Tablet `↻ R`, `⊕ Nişan`, `⬇ Eğil` ve Analog Joystick (korunur)**:
   - `↻ R` ve `⊕ Nişan` hem `primary` hem `pistol` slotunda çalışır; `⬇ Eğil` toggle çalışır; sol joystick otomatik koşu olmadan tam itişte normal hız, hafif itişte analog yavaş hız üretir.
3. **Telefon Görünümü (`390×844`, Dokunmatik Oynanış Kapalı)**:
   - Ana sayfa üst çubuğu (`Bağlı · X ms` + `{N} çevrimiçi` + `Ses`) kompakt + `flex-wrap` emniyetiyle `0 px` yatay taşma.
   - Oyun içi HUD: Üst pixel-art skor tabelası `minmax(64px, auto) minmax(90px, auto) minmax(64px, auto)` ortada taşmaz; sol alt `.hud-layer.is-phone .hud-vitals-cluster` (`left: 12px; bottom: 72px; flex-direction: column; gap: 3px;`, eski `column-reverse` kaldırılır) üstte arkaplansız `40×40` çapraz şırınga + `26px` `E`, altta `30px` `♥ 100 HP` (toplam `~112×52px`, `x = 12..124px`) ile sağ alt 4'lü `.hud-slot-strip` (`x = 206..378px`) arasında **`82 px`** yatay boşluk ve alttaki `.phone-info-banner` (`bottom: 10..58px`) ile **`14 px`** dikey boşluk — **`0 px` çakışma ve `0 px` yatay taşma**.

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

## 8. Ekran 8 & 9 — `ESC` Menüsü ve Yan Yana Takım Tablolu Pixel-Art Maç Sonu (`MatchEndOverlay`, `v0.7.3`)

- **`ESC` Menüsü (`EscSettingsModal`)**: Sürüm rozeti **`[v0.7.3]`**, Fare Hassasiyeti, Ses Düzeyi, Grafik Ölçeği, FPS/Ping toggle, Host/Non-Host `Lobiye Dön` akışı ve Poligon 3 ana silah seçici (**`8×10 · 6/30`**, **`19/14/11 · 25/125`**, **`16/12/10 · 32/160`** — kartta `/sn` yok) güncellenir.

### 8.1 Yan Yana Ayrı Takım Tablolu Pixel-Art Maç Sonu Ekranı (`MatchEndOverlay`, `max-width: 960px`, korunur)

```text
╔══════════════════════════════════════════════════════════════════════════════════════════╗
║▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓║
║                              ★ KIRMIZI TAKIM KAZANDI ★                                   ║
║                                [ SON VURUŞ İLE ZAFER ]*                                  ║
║                                      25   —   19                                         ║
║                               Maç Süresi: 03:42 · 4v4                                    ║
║                                                                                          ║
║  ╔════════════════════════════════════════════════════════════════════════════════════╗  ║
║  ║▌ [👑 MAÇIN MVP'Sİ]                             ┌────┐ ┌────┐ ┌────┐ ┌──────┐      ║  ║
║  ║▌ Kaptan_99  [■ Kırmızı Takım] (Sen)            │ 14 │ │  5 │ │2.80│ │ 1640 │      ║  ║
║  ║▌                                               │ÖLD │ │ÖLME│ │ K/D│ │HASAR │      ║  ║
║  ║▌                                               └────┘ └────┘ └────┘ └──────┘      ║  ║
║  ╚════════════════════════════════════════════════════════════════════════════════════╝  ║
║    ^ 0px keskin altın piksel çerçeve (#FBBF24) + 6px sol altın şerit                     ║
║                                                                                          ║
║  ┌──────────────────────────────────────────┐ ┌────────────────────────────────────────┐ ║
║  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ ║
║  │ ■ KIRMIZI TAKIM [KAZANAN]             25 │ │ ■ MAVİ TAKIM                        19 │ ║
║  │──────────────────────────────────────────│ │────────────────────────────────────────│ ║
║  │ #  │ Oyuncu          │Öld.│Ölm.│K/D │Hsr │P│ │ #  │ Oyuncu         │Öld.│Ölm.│K/D │Hsr│P│ ║
║  │────┼─────────────────┼────┼────┼────┼────┼─│ │────┼────────────────┼────┼────┼────┼───┼─│ ║
║  │ 01 │ [MVP]👑Kaptan(S)│ 14 │  5 │2.80│1640│22│ │ 01 │ Mert_07        │ 11 │  7 │1.57│1310│31│ ║
║  │ 02 │ Zeynep          │  7 │  6 │1.17│ 890│45│ │ 02 │ Ege            │  5 │  8 │0.63│ 640│28│ ║
║  │ 03 │ Arda            │  4 │  8 │0.50│ 510│64│ │ 03 │ Deniz          │  3 │ 10 │0.30│ 420│39│ ║
║  └──────────────────────────────────────────┘ └────────────────────────────────────────┘ ║
║   ^ Sol: Kırmızı Takım (7 sütun, Silkscreen #)  ^ Sağ: Mavi Takım (boşsa: "Oyuncu yok")  ║
║                                                                                          ║
║  [ ℹ️ 14 sn işlem yapılmazsa host yetkisi sıradaki oyuncuya geçer. ]                     ║
║                                                                                          ║
║  [ Odadan Çık ]                                            [ ↻ Tekrar Oyna (Lobiye Dön) ]║
╚══════════════════════════════════════════════════════════════════════════════════════════╝
```

### 8.2 Responsive Taşmasız Doğrulama Matrisi (`MatchEndOverlay`, `v0.7.3`)

| Ekran Boyutu | MVP Kartı | Ayrı Takım Tabloları (`.match-end-teams`, 7 Sütun) | Yatay Taşma |
| :--- | :--- | :--- | :---: |
| **Masaüstü (`1280×800`)** | Yatay (kimlik sol, 4 gömülü piksel metrik kutusu sağ) | `max-width: 960px`; `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı (`~450px`) & Sağ Mavi (`~450px`), 7 sütun (`#`, `Oyuncu`, `Öld.`, `Ölm.`, `K/D`, `Hasar`, `Ping`) kaydırmasız tam sığar | **`0 px`** |
| **Tablet (`1024×768`, `>= 768px`)** | Yatay, `width: min(960px, calc(100vw - 24px))` ortalanır | `repeat(2, minmax(0, 1fr))` yan yana Sol Kırmızı & Sağ Mavi; 7 kompakt sütun kaydırmasız tam sığar, boş takımda `"Oyuncu yok"` satırı görsel dengeyi korur | **`0 px`** |
| **Telefon (`390×844`, `< 768px`)** | Dikey yığın + `.mvp-metrics` `2×2` keskin piksel ızgara | `grid-template-columns: 1fr` üst üste (önce Kırmızı Takım, altında Mavi Takım); `.match-end-table-wrap` `overflow-x: auto`, `11px`, `padding: 6px 4px`, `white-space: nowrap` — modal ve sayfa dışına taşma yok | **`0 px`** |

- **Sıra Numarası & MVP/Boş Takım Kuralları**:
  - `.scoreboard-table td.num.rank-cell` `font-family: var(--font-pixel)` (`Silkscreen`) ile her takımın kendi içinde `01`, `02`, `03`… sıralamasını çizer (backend'in deterministik sıralaması korunur; `.is-first` `#FBBF24`).
  - Kazanan takım başlığında keskin `0px` **`KAZANAN`** mini piksel etiketi gösterilir.
  - Bir takımda hiç oyuncu kalmadıysa (`teamStats.length === 0`) tablo gövdesinde tek satırlık `<td colSpan={7}>Oyuncu yok</td>` görünür.
