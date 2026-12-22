# breakshooter — Ekranlar ve Kullanıcı Akışları (`v0.1`)

Bu belge `breakshooter v0.1` kapsamındaki tüm ekranların yerleşimini, etkileşimlerini, durumlarını (boş, yükleniyor, hata, sınır durumlar) ve kullanıcı yolculuklarını geliştiricilerin doğrudan uygulayabileceği netlikte tanımlar.

---

## 1. Uçtan Uca Kullanıcı Akışı

```mermaid
flowchart TD
    HOME[Ana Ekran / · breakshooter v0.1] -->|Nick yok/geçersiz| VAL[Inline Doğrulama + Odak]
    VAL --> HOME

    INV[Davet Linki /room/:code] -->|Nick yok| QN[Hızlı Kullanıcı Adı Modalı]
    QN --> PWCHK{Oda Şifreli mi?}
    INV -->|Nick var| PWCHK

    HOME -->|Poligon Tek Kişilik| RANGE[Poligon Modu · Yerel AVM + 12 Hedef Manken]
    RANGE -->|ESC -> Ana Sayfaya Dön| HOME

    HOME -->|Lobi Oluştur| CREATE[Lobi Oluştur Modalı · Format / Bitiş / Şifre]
    CREATE -->|Oluşturuldu| LOBBY[Bekleme Lobisi · Kırmızı / İzleyici / Mavi + Silah Seçimi]

    HOME -->|Kodla Katıl / Açık Odadan Seç| PWCHK
    PWCHK -->|Evet| PW[Şifreli Odaya Giriş Modalı]
    PW -->|Doğru Şifre| LOBBY
    PW -->|Yanlış Şifre| PW
    PWCHK -->|Hayır| LOBBY
    PWCHK -->|Yok / Dolu| ERR[Hata Bildirimi]

    LOBBY -->|Host: Maçı Başlat| MATCH[Canlı Maç · 3D AVM + HUD]
    LOBBY -->|Maç Devam Ediyorsa Katılım| MATCH

    MATCH -->|Ölüm 0 HP| DEATH[5 sn Ölüm + Öldüren + 3 Silah Seçimi]
    DEATH -->|5 sn Doldu| SPAWN[Yeniden Doğuş + 2 sn Doğuş Koruması]
    SPAWN --> MATCH

    MATCH -->|Tab Basılı Tut| SCORE[Oyun İçi Skor Tablosu]
    MATCH -->|ESC| ESCMENU[ESC Duraklama / Ayarlar Menüsü]
    ESCMENU -->|Oyuna Dön| MATCH
    ESCMENU -->|Odadan Çık| HOME

    MATCH -->|Hedef Öldürmeye Ulaşıldı| END[Maç Sonu Ekranı]
    MATCH -->|Süre Bitti + Fark Var| END
    MATCH -->|Süre Bitti + Eşitlik| OT[SON VURUŞ Uzatması]
    OT -->|İlk Öldürme| END

    END -->|Tekrar Oyna / Lobiye Dön| LOBBY
    END -->|Odadan Çık| HOME
    LOBBY -->|Odadan Çık / Kick| HOME
```

---

## 2. Ekran 1 — Ana Ekran (`/`)

Breakball lobi giriş düzeni referans alınarak FPS ihtiyaçlarına göre sadeleştirilmiştir. Arka plan `#484141`, ana kartlar `#332D2D`, vurgu `#DA463E`.

### 2.1 Masaüstü Yerleşim İskeleti (`>= 1024px`)

```text
+------------------------------------------------------------------------------------+
|  breakshooter▪ [v0.1]                          [ ● Bağlı · 22 ms ]     [ 🔊 Ses ]  |
+------------------------------------------------------------------------------------+
|                                                                                    |
|  +---------------------------------+   +----------------------------------------+  |
|  | OYUNCU KİMLİĞİ                  |   | AÇIK ODALAR (3)  [Tümü][Bekl][Şifresiz]|  |
|  |                                 |   |                                        |  |
|  | Kullanıcı Adı              9/16 |   | +------------------------------------+ |  |
|  | [ Kaptan_99                   ] |   | | AVM Kapışma #1 [2v2][25 Öld] 3/4   | |  |
|  | 2–16 karakter · kaydedildi      |   | | #A7K9P2 · Host: Kaptan  Bekl [Katıl]| |  |
|  |                                 |   | +------------------------------------+ |  |
|  | [       + Lobi Oluştur        ] |   | | Gece Derbisi 🔒 [3v3][5 dk]  4/6   | |  |
|  |   (#DA463E Primary CTA)         |   | | #M4P8Q1 · Host: Mert    Bekl [Katıl]| |  |
|  |                                 |   | +------------------------------------+ |  |
|  | [   🎯 Poligon (Tek Kişilik)  ] |   | | 1v1 Düello     [1v1][10 Öld] 2/2   | |  |
|  |   (Yerel AVM · Anında Başla)    |   | | #K2T9L5 · Host: Ege   Oyunda [İzle]| |  |
|  |                                 |   | +------------------------------------+ |  |
|  | ----------- veya -------------- |   |                                        |  |
|  |                                 |   |                                        |  |
|  | Oda Kodu ile Katıl              |   |                                        |  |
|  | [ A7K9P2            ] [ Katıl ] |   |                                        |  |
|  +---------------------------------+   +----------------------------------------+  |
|                                                                                    |
+------------------------------------------------------------------------------------+
| KONTROLLER: [WASD] Yürü · [Shift] Koş · [Space] Zıpla · [Ctrl]/[C] Eğil ·          |
|             [Sol Tık] Ateş · [R] Şarjör · [Tab] Skor · [ESC] Ayarlar               |
+------------------------------------------------------------------------------------+
```

### 2.2 Bileşen ve Durum Kuralları
- **Üst Bar (`60px`)**: Sol `breakshooter▪ [v0.1]`; sağ sunucu bağlantı rozeti (`Bağlı · XX ms` / `Bağlanıyor...` / `Çevrimdışı`) + global ses aç/kapa butonu.
- **Sol Panel (`380px`)**:
  - **Kullanıcı Adı**: `2–16` karakter (`localStorage: breakshooter_nickname`). Geçersizse Lobi Oluştur / Katıl aksiyonu engellenir, inline kırmızı hata gösterilir ve odak inputa alınır. *(Poligon modu kullanıcı adı veya sunucu bağlantısı beklemeden her zaman açılır!)*
  - **Lobi Oluştur (`Primary`, `#DA463E`)**: `CreateLobbyModal`'ı açar.
  - **Poligon (Tek Kişilik Test)** (`Info/Secondary` vurgulu): Sunucu beklemeden yerel AVM 3D poligon ekranını açar.
  - **Oda Kodu ile Katıl**: 6 karakterli büyük harf monospace input + `Katıl` butonu. Yapıştırılan `/room/A7K9P2` linkinden 6 karakteri otomatik ayıklar.
- **Sağ Panel — Açık Odalar**:
  - Filtre pilleri: `Tümü`, `Bekliyor`, `Şifresiz`.
  - Her oda satırı: Oda adı, şifreliyse `🔒`, format rozeti (`1v1`/`2v2`/`3v3`), **maç bitiş koşulu rozeti** (`10 Öldürme`, `25 Öldürme`, `3 dk`, `5 dk`), oda kodu `#A7K9P2`, host adı, kapasite (`3/4`, `tabular-nums`), durum (`Bekliyor` / `Oyunda`) ve aksiyon (`Katıl` veya dolu/oyundaysa `İzle`).
  - **Boş Durum**: `"Şu an açık oda yok. Yeni bir lobi kur veya Poligon'da ısın."` + hızlı `Lobi Oluştur` / `Poligon` aksiyonu.
  - **Yükleniyor**: 4 iskelet (shimmer) satır.
  - **Bağlantı Hatası**: `"Sunucuya bağlanılamadı."` + `Tekrar Dene` butonu (Poligon butonu çevrimdışıyken bile aktif kalır).
- **Alt Sabit Kontrol Özeti (`52px`)**: Tüm 8 temel tuş kısayolu `<kbd>` rozetleriyle tek bakışta görünür. (Sağ tık yakınlaştırma olmadığı için listelenmez.)

---

## 3. Ekran 2 — Lobi Oluştur, Hızlı İsim ve Şifre Modalları

### 3.1 Lobi Oluştur Modalı (`480px`)

```text
+------------------------------------------------------+
| Lobi Oluştur                                     [X] |
+------------------------------------------------------+
| Oda Adı *                                       14/32|
| [ AVM Kapışma #1                                   ] |
|                                                      |
| Maç Formatı (Takım Ölüm Maçı)                        |
| [   1v1   ]     [ ● 2v2 ]     [   3v3   ]            |
|  2v2 · Toplam 4 oyuncu (Kırmızı vs Mavi)             |
|                                                      |
| Maç Bitiş Koşulu                                     |
| [ 10 Öldürme ] [ ● 25 Öldürme ] [ 3 Dakika ] [ 5 Dk ]|
|  Süre bazlı maçlarda eşitlik olursa Son Vuruş başlar.|
|                                                      |
| Oda Şifresi                            (İsteğe bağlı)|
| [ ••••••••                                      👁 ] |
| Boş bırakırsan oda herkese açık listelenir.          |
+------------------------------------------------------+
|                           [ İptal ] [ Lobi Oluştur ] |
+------------------------------------------------------+
```

- **Varsayılanlar**: Format `2v2`, Maç Bitiş Koşulu `25 Öldürme` (`kills_25`), Şifre boş (açık oda).
- **Doğrulama**: Oda adı `2–32` karakter; şifre `0` veya `1–32` karakter. Şifre yalnızca sunucuya gönderilir, `localStorage` veya URL'e yazılmaz.

### 3.2 Doğrudan Davet Linki (`/room/:code`) & Şifreli Odaya Giriş (`400px`)
- Linkle gelen oyuncunun `localStorage`'da geçerli kullanıcı adı yoksa önce `"Odaya Katıl (#A7K9P2)"` hızlı isim modalı açılır.
- Oda şifreliyse Şifre Modalı (`Oda Adı`, format, `#KOD`, `type="password"` + göz ikonu, `#DA463E` **Odaya Gir**) açılır.

### 3.3 Katılım ve Oda Hata Matrisi

| Hata Kodu | Görünüm | Türkçe Kullanıcı Mesajı |
| :--- | :--- | :--- |
| `INVALID_PASSWORD` | Modal açık kalır, kırmızı kenarlık + `220ms` sallanma | `"Oda şifresi hatalı, lütfen tekrar dene."` |
| `ROOM_NOT_FOUND` | Modal kapanır, tost uyarısı + ana ekrana dön | `"Bu oda bulunamadı veya kapatıldı."` |
| `ROOM_FULL` / `TEAM_FULL` | Uyarı tostu / izleyici teklifi | `"Bu takım dolu. Diğer takıma geçebilir veya izleyici olarak katılabilirsin."` |
| `INVALID_NICKNAME` | Input altı inline `role="alert"` | `"Kullanıcı adı 2–16 karakter arasında olmalıdır."` |
| `RATE_LIMITED` | Uyarı bandı + kısa bekleme | `"Çok fazla deneme yaptın. Birkaç saniye sonra tekrar dene."` |
| `KICKED` | Ana ekrana yönlendirme + tost | `"Oda yöneticisi tarafından odadan çıkarıldın."` |

---

## 4. Ekran 3 — Bekleme Lobisi (`/room/:code`)

### 4.1 Masaüstü Yerleşim İskeleti (`>= 1280px`)

```text
+------------------------------------------------------------------------------------+
| [← Çık] breakshooter▪ [v0.1] | AVM Kapışma #1 🔒 [2v2] [25 Öld]  [#A7K9P2] [🔗 Davet]|
+------------------------------------------------------------------------------------+
| +----------------------+ +----------------+ +----------------------+ +-----------+ |
| | 🔴 KIRMIZI TAKIM 2/2 | | İZLEYİCİ (1)   | | 🔵 MAVİ TAKIM    1/2 | | SOHBET    | |
| |----------------------| |----------------| |----------------------| |-----------| |
| | 👑 Kaptan_99 (Sen)   | | • İzleyici_01  | | • Mert_TR            | | Sistem:   | |
| |   Tam Otomatik Tüfek | |   [→K][→M][✕]  | |   12 Cal. Yarı Oto.  | | Mert Mavi | |
| |   [Maviye Al][İzle]  | |                | |   [Kırmızı][İzle][✕] | | takıma    | |
| | • Zeynep             | |                | | +------------------+ | | katıldı.  | |
| |   Hafif Makineli     | |                | | |    Boş Slot      | | |           | |
| |   [Maviye Al][İzle][✕]| |               | | +------------------+ | | Kaptan:   | |
| |                      | |                | |                      | | Hazır     | |
| |                      | |                | |                      | | mıyız?    | |
| | [ Bu Takımdasın ]    | | [ İzleyici Ol ]| | [ Takım Değiştir ]   | |-----------| |
| +----------------------+ +----------------+ +----------------------+ | [Mesaj..] | |
|                                                                      +-----------+ |
| BAŞLANGIÇ SİLAHIN (Maç içinde yalnızca ölüm ekranında değiştirilebilir):           |
| [ 12 Cal. Yarı Otomatik Tüfek ] [ ● Tam Otomatik Tüfek ] [ Hafif Makineli Tüfek ]  |
+------------------------------------------------------------------------------------+
| AYARLAR (Host): Format [1v1|●2v2|3v3] Bitiş [10|●25|3dk|5dk]    [ ▶ Maçı Başlat ] |
+------------------------------------------------------------------------------------+
```

### 4.2 Lobi Kuralları
- **3 Sütun (Kırmızı / İzleyici / Mavi)**:
  - Her oyuncu satırında: Host tacı (`👑`), oyuncu adı (`(Sen)` etiketi), seçili başlangıç silahı alt satırda.
  - Host satır içi aksiyonları (`.mini-action-btn`, taşmasız `flex-wrap`): Aktif takımdaki oyuncu için karşı takıma geçiş (`Takım Değiştir`), izleyiciye alma (`İzle`) ve kendi dışındakiler için atma (`✕` — kısa onay veya anında kick); izleyiciler için `→ Kırmızı`, `→ Mavi`, `✕`.
  - Sütun alt butonu: Aynı takımdaysa `Bu Takımdasın` (`disabled`), hedef doluysa `Takım Dolu` (`disabled`), karşı takımdaysa `Takım Değiştir`, izleyicideyse `Kırmızıya Katıl` / `Maviye Katıl`.
- **Başlangıç Silahı Seçim Şeridi**:
  - 3 kompakt kart/buton yan yana (`role="radiogroup"`):
    1. **`12 Cal. Yarı Otomatik Tüfek`** — `8×14 Hasar · 6 Şarjör · Yakın Mesafe`
    2. **`Tam Otomatik Tüfek`** *(varsayılan)* — `24 Hasar · 30 Şarjör · Dengeli`
    3. **`Hafif Makineli Tüfek`** — `15 Hasar · 32 Şarjör · +%10 Hız`
  - Oyuncu lobi içindeyken istediği an değiştirir; seçim sunucuda oyuncu profilinde saklanır ve maça o silahla başlar.
- **Sohbet**: Spam (rate-limit) ve XSS korumalı (düz metin render, `max 200` karakter), sistem olayları (`Host yetkisi Zeynep'e geçti`, `Maç hedefi 3 Dakika olarak güncellendi`) mavi-gri italik satırla düşer.
- **Host Ayarları ve Maçı Başlat**:
  - Host `Format` ve `Maç Bitiş Koşulu`'nu canlı güncelleyebilir; diğer oyuncular bu değerleri salt okunur rozet olarak görür.
  - `Maçı Başlat` (`Primary`, `#DA463E`): Hem Kırmızı hem Mavi takımda en az `1` oyuncu olduğunda aktiftir; aksi halde `disabled` + ipucu (`"Başlamak için her iki takımda en az 1 oyuncu gerekir."`).
  - Host çıkarsa yetki otomatik odadaki en eski sonraki oyuncuya geçer; tüm oyuncular çıkarsa oda sunucuda temizlenir.

---

## 5. Ekran 4 — Poligon Modu (Tek Kişilik Yerel Test / Isınma)

- **Giriş**: Ana ekrandaki `Poligon (Tek Kişilik)` butonuna tıklanınca sunucu bağlantısı olmadan anında aynı tek katlı kapalı AVM 3D haritası yüklenir; oyuncu Orta Meydan kuzey girişinde (`0, 0, -13.5`) doğar ve önünde 7 hedef mankeni anında görür.
- **Oynanış & HUD Farkları**:
  - Üst orta bantta skor yerine **`POLİGON · TEK KİŞİLİK TEST`** bilgi kapsülü: vurulan/yıkılan hedef sayısı, son isabet hasarı (ör. `Son Hasar: 24 HP` veya `8×14 = 112 HP`), ve **`[1] 12 Cal. · [2] Tam Otomatik · [3] Hafif Makineli`** canlı silah değiştirme göstergesi.
  - **`1` / `2` / `3` tuşlarıyla** (veya `ESC` menüsünden) canlıyken anında silah değiştirilir (şarjör tam gelir).
  - **12 Sabit 100 HP Piksel Hedef Manken**: Üzerlerinde ince bir `100 HP` can çubuğu vardır; isabet aldıklarında hit flash + piksel kıvılcım + hitmarker + hasar sesi üretirler; `0 HP`'ye düşünce parçacık patlamasıyla yıkılır ve **`3 sn`** sonra otomatik olarak yeniden dikilirler.
  - Can çubuğu (`100 HP` sabit), şarjör (`R` veya otomatik dolum), eğilme (`Ctrl`/`C`), zıplama (`Space`), `FPS` göstergesi (ping yerine `Yerel` yazar) birebir çok oyunculu fizik ve render motorunu kullanır.
  - `ESC` menüsünde `Odadan Çık` yerine **`Ana Sayfaya Dön`** görünür.

---

## 6. Ekran 5 — Canlı Maç Ekranı ve Oyun İçi HUD

### 6.1 Tam Ekran Yerleşim İskeleti (`100vw × 100vh`)

```text
+------------------------------------------------------------------------------------+
| [🛡️ DOĞUŞ KORUMASI 1.6s]     +---------------------------+     [● 60 FPS | 24 ms]  |
|                              | 🔴 14   02:18   12 🔵     |                         |
|                              |       Hedef: 25           |  Kaptan [Tam Oto.] Mert |
|                              +---------------------------+  Zeynep [12 Cal.]  Ege  |
|                                                             Mert   [Hafif M.] Kaptan|
|                                                                                    |
|                                         ╭─╮  (Hasar Yön Yayı - yalnızca hasarda)   |
|                                         │+│  (Dinamik Nişangah + Hitmarker ×)      |
|                                                                                    |
|                                                                                    |
|                                                                                    |
| +-----------------------+                               +------------------------+ |
| | ❤ 100 HP              |                               | Tam Otomatik Tüfek     | |
| | [███████████████████] |                               |  30 / ∞   [R] Doldur   | |
| | Duruş: Ayakta / Eğil  |                               | [████████████░░░]      | |
| +-----------------------+                               +------------------------+ |
+------------------------------------------------------------------------------------+
```

### 6.2 HUD Öğeleri ve Davranış Kuralları
1. **Pointer Lock Başlama / Geri Alma Katmanı**: Maç başladığında (veya tarayıcı fare kilidini bıraktığında) ESC açık değilse ortada hafif şeffaf çağrı (`"Nişan almak için ekrana tıkla"`). Tıklanınca `requestPointerLock()` aktifleşir.
2. **Üst Orta Skor Tabelası (`--bg-glass`, `radius-lg`)**:
   - Sol: Kırmızı skor (`--team-red-text`, `28px Mono 700`).
   - Orta: Süre bazlı modda `MM:SS` geri sayım (`tabular-nums`), öldürme limitli modda geçen süre veya doğrudan `Hedef: 10` / `Hedef: 25` etiketi.
   - Sağ: Mavi skor (`--team-blue-text`, `28px Mono 700`).
   - **Son Vuruş Durumu**: Süre `00:00` ve skor eşitse orta alan **`SON VURUŞ`** (`#FBBF24` sarı kenarlık + hafif nabız) ve alt satır **`İLK ÖLDÜRME KAZANIR`** olarak dönüşür.
3. **Sağ Üst — FPS + Ping Kapsülü & Canlı Kill Feed**:
   - **FPS + Ping** (Ayarlarda açıksa görünür): `● 60 FPS | ● 24 ms` (`tabular-nums`, `min-width` sabitli). Renk: FPS `>=55` yeşil, `40–54` sarı, `<40` kırmızı; Ping `<60ms` yeşil, `60–120ms` sarı, `>120ms` kırmızı.
   - **Kill Feed**: Sağ üstte FPS kapsülünün hemen altında en fazla **4 satır** (`pointer-events: none`). Format: `[Öldüren (takım rengi)] · [Silah Adı (kompakt)] → [Ölen (takım rengi)]`. Yerel oyuncunun dahil olduğu satırda ince `#FAF7F5` kenarlık vurgusu bulunur. Her satır `5 sn` sonra yumuşakça kaybolur.
4. **Sol Üst / Üst Alt — 2 Saniye Doğuş Koruması Göstergesi**:
   - Doğuş anında `2.0 sn` geri sayan mavi kalkan kapsülü (`--status-info-tint`, `--status-info`): `🛡️ Doğuş Koruması · 1.8s` + ince azalan süre çubuğu.
   - Oyuncu ilk kez ateş ettiğinde (veya `2.0 sn` dolduğunda) anında kaybolur.
5. **Merkez — Nişangah, Hitmarker ve Hasar Yön Göstergesi**:
   - **Nişangah**: Seçili silaha göre şekillenir (`12 Cal.` geniş dairesel yay, `Tam Otomatik` net 4 çizgi artı, `Hafif Makineli` kompakt 4 çizgi). Hareket/atışla hafif açılır, eğilince daralır. Sağ tık yakınlaştırma yoktur.
   - **Hitmarker**: İsabet anında beyaz `×` (`120 ms`), öldürücü vuruşta kırmızı `×` (`220 ms`).
   - **Hasar Yön Göstergesi**: Hasar alındığında saldırı yönüne dönük kırmızı yay (`#DA463E`, `550 ms` sönümleme).
6. **Sol Alt — Can (`100 HP`) ve Duruş**:
   - Can barı yenilenmez. Renk eşikleri: `61–100 HP` `#4ADE80`, `31–60 HP` `#FBBF24`, `1–30 HP` `#FF9088` (düşük can nabız vurgusu).
   - Altında küçük duruş rozeti: `Ayakta` veya eğilirken vurgulu **`Eğiliyor (Ctrl/C)`**.
7. **Sağ Alt — Silah Adı ve Şarjör (`R`, Yedek ∞)**:
   - Aktif silahın tam Türkçe adı (`12 Cal. Yarı Otomatik Tüfek`, `Tam Otomatik Tüfek`, `Hafif Makineli Tüfek`).
   - Büyük rakam: kalan mermi / `∞` (`30 / ∞`). Kalan mermi `<= %25` olduğunda rakam `#FBBF24`, `0` olduğunda `#FF9088` olur ve `[R] Şarjör Doldur` ipucu çıkar.
   - Doldurma sırasında yatay dolum çubuğu (`Dolduruluyor...`) ve kalan süre akışı görünür.
8. **İzleyici Modu HUD'u**: İzleyici olarak maça giren oyuncularda alt sol/sağ can ve silah panelleri gizlenir; alt ortada küçük kapsül: `İzleyici Modu · [Sol/Sağ Tık] Oyuncu Değiştir · [ESC] Menü`.

---

## 7. Ekran 6 — 5 Saniyelik Ölüm ve Silah Seçim Ekranı

Oyuncu `0 HP`'ye düştüğünde anında açılır; fare kilidi otomatik serbest bırakılır (tıklama ve `1`/`2`/`3` tuşlarıyla anında silah seçilebilir).

```text
+------------------------------------------------------------------------------------+
|                           (Yarı saydam koyu arka plan)                             |
|                                                                                    |
|                        ELENDİN · YENİDEN DOĞUŞ: 4.2 sn                             |
|               [Kaptan_99] seni [Tam Otomatik Tüfek] ile vurdu.                     |
|                                                                                    |
|  BİR SONRAKİ YAŞAM İÇİN SİLAHINI SEÇ ([1] [2] [3] veya tıkla):                     |
|  +-----------------------+  +-----------------------+  +-----------------------+   |
|  | [1]                   |  | [2]          ✓ SEÇİLİ |  | [3]                   |   |
|  | 12 Cal. Yarı Otomatik |  | Tam Otomatik Tüfek    |  | Hafif Makineli Tüfek  |   |
|  | Tüfek                 |  |                       |  |                       |   |
|  | Yakın Mesafe · Yıkıcı |  | Orta-Uzak · Dengeli   |  | Çok Seri · +%10 Hız   |   |
|  | Hasar: 8×14 · Şarj: 6 |  | Hasar: 24 · Şarj: 30  |  | Hasar: 15 · Şarj: 32  |   |
|  +-----------------------+  +-----------------------+  +-----------------------+   |
|                                                                                    |
|                 Doğuşta 2 saniye boyunca hasar koruması aktif olur.                |
+------------------------------------------------------------------------------------+
```

- **Kurallar**:
  - Geri sayım sunucu zamanıyla senkronize `5.0 → 0.0 sn` (`tabular-nums`) akar.
  - Varsayılan olarak oyuncunun mevcut silahı seçili gelir (`border: 2px solid #DA463E`, `--accent-tint`, `✓ SEÇİLİ`).
  - Oyuncu başka bir karta tıkladığında veya `1`/`2`/`3` tuşuna bastığında anında sunucuya `player:select_weapon` gönderilir ve kart vurgusu güncellenir.
  - `0.0 sn` olduğunda ekran otomatik kapanır, oyuncu kendi takım spawn odasında seçtiği silah + tam `100 HP` + tam şarjör + `2 sn` doğuş korumasıyla doğar (fare tıklamayla veya otomatik pointer lock geri alınır).
  - Ölüm ekranındayken `Tab` veya `ESC` yine çalışır.

---

## 8. Ekran 7 — `Tab` Oyun İçi Skor Tablosu

`Tab` tuşu basılı tutulduğu sürece ekranın merkezinde (`--z-scoreboard: 35`, `pointer-events: none`) görünür, tuş bırakılınca anında kapanır.

```text
+----------------------------------------------------------------------------+
| AVM Kapışma #1 · 2v2 · Hedef: 25 Öldürme                       Süre: 02:18 |
+-------------------------------------+--------------------------------------+
| 🔴 KIRMIZI TAKIM              14    | 🔵 MAVİ TAKIM                    12  |
|-------------------------------------|--------------------------------------|
| Oyuncu              K    D    Ping  | Oyuncu              K    D    Ping   |
|-------------------------------------|--------------------------------------|
| ★ Kaptan_99 (Sen)   9    4    24 ms | ● Mert_TR           7    6    31 ms  |
| ● Zeynep            5    8    28 ms | ✕ Ege (Doğuyor)     5    8    42 ms  |
+-------------------------------------+--------------------------------------+
```

- **Kurallar**:
  - Sütunlar: `Oyuncu Adı` (canlı `●`, ölü `✕`, yerel satır hafif `#DA463E` tint + sol `3px` şerit), `K` (Öldürme), `D` (Ölme), `Ping` (`ms`, renk kodlu).
  - Takım içinde yüksek öldürmeye (`K`), eşitlikte düşük ölmeye (`D`) göre sıralanır.
  - İzleyiciler varsa tablo altında tek satır: `İzleyiciler: İzleyici_01`.

---

## 9. Ekran 8 — `ESC` Duraklama ve Ayarlar Menüsü

`ESC` tuşuna basıldığında (veya pointer lock bırakıldığında kullanıcı isterse) açılır; tüm ayarlar **`localStorage` (`breakshooter_settings_v1`)** ile anında kalıcı olarak kaydedilir ve sahneye gerçek zamanlı uygulanır.

```text
+------------------------------------------------------+
| AYARLAR                                     [v0.1]   |
+------------------------------------------------------+
| Fare Hassasiyeti                              1.00   |
| [========●=============================]  0.2 - 3.0  |
|                                                      |
| Ses Düzeyi                          [ 🔊 Açık ] %70  |
| [======================●===============]  0% - 100%  |
|                                                      |
| Grafik Ölçeği                                        |
| [ ● Standart (Net) ]   [ Performans (Maks. FPS) ]    |
|  Standart: 1.5x tavan piksel oranı · Performans: 1.0 |
|                                                      |
| FPS + Ping Göstergesi                      [ ● Açık ]|
+------------------------------------------------------+
| [        ▶ Oyuna Dön        ]   [    Odadan Çık    ] |
+------------------------------------------------------+
```

- **Ayar Aralıkları ve Varsayılanlar**:
  - **Fare Hassasiyeti**: `0.20` – `3.00`, adım `0.05`, varsayılan `1.00`.
  - **Ses Düzeyi**: Aç/Kapa düğmesi + `0%` – `100%` kaydırıcı, varsayılan `%70` (`muted: false`).
  - **Grafik Ölçeği**: `Standart` (`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))`, varsayılan) / `Performans` (`renderer.setPixelRatio(1.0)`).
  - **FPS + Ping Göstergesi**: Açık / Kapalı switch (varsayılan `Açık`).
- **Aksiyonlar**:
  - **Oyuna Dön (`Primary`, `#DA463E`)**: Menüyü kapatır ve doğrudan `requestPointerLock()` çağırır.
  - **Odadan Çık (`Danger/Secondary`)**: Çok oyunculuda odadan ayrılıp ana ekrana (`/`) döner (Poligon'da buton adı **`Ana Sayfaya Dön`** olur).
  - *(Not: Çok oyunculu maçta ESC açıldığında maç sunucuda durmaz; altta küçük not: `"Çok oyunculu maç arka planda devam ediyor."`)*

---

## 10. Ekran 9 — "Son Vuruş" Uzatması ve Maç Sonu Ekranı

### 10.1 "Son Vuruş" Uzatma Akışı
- Yalnızca süre bazlı maçlarda (`3 Dakika` veya `5 Dakika`), süre `00:00`'a indiğinde Kırmızı ve Mavi skorları eşitse tetiklenir.
- Oyun kesilmez; ekranın üst-orta bölümünde `1.8 sn` süren parlak sarı-kırmızı duyuru belirir: **`SON VURUŞ — İLK ÖLDÜRMEYİ ALAN TAKIM KAZANIR!`**.
- Üst skor tabelası kronometresi **`SON VURUŞ`** rozetine döner.
- Uzatma sırasında herhangi bir öldürme gerçekleştiği anda skor güncellenir ve maç anında biter.

### 10.2 Maç Sonu Ekranı (`580px` modal kart)

```text
+-------------------------------------------------------------------+
|                     ★ KIRMIZI TAKIM KAZANDI ★                     |
|                   (varsa: SON VURUŞ İLE ZAFER)                    |
|                                                                   |
|                    🔴 25       —       19 🔵                      |
|                     Maç Süresi: 03:42 · 2v2                       |
|-------------------------------------------------------------------|
| Takım  | Oyuncu              | Öldürme (K) | Ölme (D) | Ping      |
|--------|---------------------|-------------|----------|-----------|
| 🔴     | 👑 Kaptan_99 (Sen)  |     15      |    8     |  24 ms    |
| 🔴     | Zeynep              |     10      |   11     |  28 ms    |
| 🔵     | Mert_TR             |     12      |   13     |  31 ms    |
| 🔵     | Ege                 |      7      |   12     |  40 ms    |
|-------------------------------------------------------------------|
|     [ ↻ Tekrar Oyna (Lobiye Dön) ]          [  Odadan Çık  ]      |
+-------------------------------------------------------------------+
```

- **Kurallar**:
  - Fare kilidi otomatik bırakılır.
  - Kazanan takım başlığı kendi takım renginde (`--team-red-text` veya `--team-blue-text`) vurgulanır.
  - **Tekrar Oyna (Lobiye Dön)** (`Primary`, `#DA463E`):
    - Host tıkladığında oda durumu `finished → waiting` olur ve odadaki herkes doğrudan Bekleme Lobisine (aynı takımlar ve ayarlarla) döner.
    - Host olmayan oyuncu için bilgi etiketi (`"Host yeni maçı başlattığında lobiye dönülür"`) veya bireysel lobiye geçiş butonu; Host `15 sn` işlem yapmazsa veya odadan çıkarsa yetki otomatik sıradaki oyuncuya devredilir ve buton anında aktifleşir.
  - **Odadan Çık (`Ghost/Secondary`)**: Her oyuncu istediği an odadan ayrılıp ana ekrana (`/`) dönebilir.
