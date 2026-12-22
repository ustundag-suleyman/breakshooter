# Proje: breakshooter (v0.1)

Tarayıcı tabanlı, **60+ FPS** performans odaklı, hızlı tempolu, gerçek zamanlı çok oyunculu **3D Pixel-Art FPS (Birinci Şahıs Nişancı)** oyunu.

---

## 1. Proje Kimliği ve Referanslar
- **Proje Adı:** `breakshooter`
- **İlk Sürüm:** `v0.1` (`APP_VERSION = 'v0.1'`, paket sürümü `0.1.0`)
- **Arayüz Dili:** Türkçe
- **Ortak Klasör:** `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **GitHub Deposu:** `ustundag-suleyman/breakshooter`
- **Canlı Altyapı:** Frontend Vercel, Backend Render (Frankfurt)
- **Oynanış Referansı:** TurboDuty tarzı indirmesiz, saniyeler içinde açılan, hızlı ve akıcı arcade FPS deneyimi (özgün renkli 3D pixel-art sanat diliyle).
- **Lobi ve Ana Sayfa Referansı:** Breakball (`/Users/suleymanustundag/OpenBot/Shared/arena-futbol`) lobi kurma, oda listesi, davet linki (`/room/:code`), şifreli oda, takım seçimi ve host devri akışı.

---

## 2. Görsel Tasarım, Sanat Dili ve Renk Sistemi
- **Sanat Tarzı:** Terraria esintili, canlı ve renkli arcade **3D Pixel-Art**. Tüm 3D yüzeylerde bulanıklaştırmasız keskin piksel dokular (`THREE.NearestFilter`, mipmap kapalı veya keskin piksel görünümü korunarak) kullanılır.
- **Karakter Oranları ve Animasyon:** Karakterler minik veya oyuncak ölçeğinde değil, **ortalama gerçek insan oranlarında (~1.80m ayakta, ~1.25m eğilirken)** eklemli 3D pixel-art modellerdir (kafa, gövde, kollar, bacaklar, elde tutulan silah modeli). Yürüme, koşma, eğilme ve zıplama görsel olarak anlaşılır.
- **Takım Renkleri:** Girişte/lobide **Kırmızı** veya **Mavi** takım seçilir; karakter kıyafeti seçilen takım rengini alır ve harita arka planından yüksek kontrastla ayrılır.
- **Site ve Genel Menü Renk Paleti:**
  - **Ana Marka / Vurgu Rengi:** `#DA463E`
  - **Ana Arka Plan Rengi:** `#484141`
  - Yüzey kartları, kenarlıklar, butonlar ve metinler bu iki temel tona uyumlu yüksek okunabilirlikli bir tasarım sistemiyle tanımlanır.

---

## 3. Oyun Modları, Lobi ve Maç Kuralları

### 3.1 Çok Oyunculu Mod (Team Deathmatch)
- **Formatlar:** `1v1`, `2v2`, `3v3` (yalnızca Takım Ölüm Maçı; botlar `v0.1` kapsamında yoktur).
- **Ana Ekran ve Lobi Akışı (Breakball Referanslı):**
  - Kullanıcı adı girişi (`2-16` karakter, doğrulamalı, `localStorage` ile hatırlanır).
  - Ana ekranda: **Lobi Oluştur**, **Oda Kodu ile Katıl**, **Poligon (Tek Kişilik Test)** ve **Açık/Şifreli Odalar Listesi**.
  - Host oda oluştururken: Oda adı, format (`1v1` / `2v2` / `3v3`), isteğe bağlı oda şifresi, **Maç Bitiş Koşulu** (**10 öldürme**, **25 öldürme**, **3 dakika** veya **5 dakika**).
  - Otomatik 6 karakterli **Oda Kodu** ve tek tıkla kopyalanabilir **Davet Linki** (`/room/:code`).
  - Lobi ekranında oyuncular **Kırmızı Takım**, **Mavi Takım** veya **İzleyici** sütunları arasında geçiş yapabilir. Host takımları düzenleyebilir, ayarları güncelleyebilir, oyuncu çıkarabilir (kick) ve maçı başlatabilir.
  - Spam ve XSS korumalı metin sohbeti; host ayrılırsa yetki otomatik sıradaki oyuncuya geçer; boş kalan odalar temizlenir.
- **Eşitlikte Uzatma ("Son Vuruş"):**
  - Süre bazlı maçta (3 dk veya 5 dk) süre dolduğunda iki takımın skoru eşitse **"Son Vuruş"** uzatması başlar; ilk öldürmeyi alan takım maçı kazanır.
- **Maç Sonu:**
  - Özet skor tablosu, kazanan takım vurgusu, **Tekrar Oyna (Lobiye Dön)** ve **Odadan Çık** seçenekleri.

### 3.2 Poligon Modu (Tek Kişilik Test / Isınma)
- Ana ekrandan tek tıkla girilir, sunucu eşleşmesi beklemeden yerel olarak başlar.
- Oyuncu aynı tek katlı kapalı AVM haritasında dolaşabilir, 3 silah arasında geçiş yapıp (`1`/`2`/`3` veya menü ile) sabit 100 HP piksel hedeflere (mankenlere) ateş ederek vuruş hissini, hasar dengesini, eğilme/zıplamayı ve 60+ FPS performansını test edebilir. (Vurulan hedefler 0 HP olunca yıkılma/parçacık efekti verir ve 3 sn sonra yeniden dikilir.)

### 3.3 Can, Hasar, Doğuş ve Silah Akışı
- **Can:** Her karakter **100 HP** ile başlar. **Can yenileme yoktur**; hasar alınca ölene kadar mevcut can korunur.
- **Vücut Hasarı:** **Kafa vuruşu (Headshot) ekstra hasar vermez**; arcade tutarlılığı için tüm vücut bölgeleri aynı hasarı alır.
- **Dost Ateşi (Friendly Fire):** Kapalıdır. Takım arkadaşına hasar verilmez.
- **Silah Seçimi:** Oyuncu maça girerken silahını seçer; canlıyken (maç esnasında) silah değiştiremez.
- **Yeniden Doğuş (5 Saniye):** Oyuncu öldüğünde **5 saniye** geri sayım başlar. Bu ekranda seni kimin hangi silahla vurduğu, kalan süre ve **3 silah seçim kartı** gösterilir; oyuncu bir sonraki yaşamı için silahını seçip değiştirebilir.
- **Doğuş Koruması (2 Saniye):** Oyuncu doğduğunda **2 saniye** boyunca hasar almaz (ekranda ve karakterde hafif koruma kalkanı vurgusu); oyuncu ilk ateş ettiği anda doğuş koruması hemen sona erer.

---

## 4. Silahlar ve Denge Tablosu
Tüm silahlarda yedek mermi **sınırsızdır**. Şarjör doldurma **`R`** tuşu ile (veya şarjör bittiğinde otomatik) yapılır.

| Silah ID | Görünen Ad (TR) | Hasar (100 Can Bazlı) | Atış Hızı | Şarjör | Doldurma Süresi | Hareket ve Menzil Özelliği |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `shotgun` | **12 Cal. Yarı Otomatik Tüfek** | 8 saçma x 14 (yakında 1-2 atış; mesafeyle düşüş) | ~1.4 atış/sn | 6 | ~1.6 sn | Yakın mesafede yıkıcı; orta/uzak mesafede saçma dağılımı ve hasar düşüşü |
| `rifle` | **Tam Otomatik Tüfek** | 24 / mermi (5 mermi) | ~9.5 mermi/sn | 30 | ~1.8 sn | Orta-uzun mesafede en tutarlı, kontrollü geri tepme |
| `smg` | **Hafif Makineli Tüfek** | 15 / mermi (7 mermi) | ~15 mermi/sn | 32 | ~1.4 sn | Çok seri ateş + **%10 hareket hızı bonusu**; uzakta dağılımı artar |

---

## 5. Kontroller, HUD ve Ayarlar
- **Kontroller:**
  - `WASD`: Yürüme
  - `Shift`: Koşma
  - `Space`: Zıplama
  - `Ctrl` veya `C`: Eğilme (kamera yüksekliği ve karakter çarpışma boyu alçalır, hareket hızı azalır, bel hizası siper arkasına gizlenme sağlar)
  - `Sol Tık`: Ateş (Sağ tık nişan yakınlaştırma `v0.1` sürümünde **yoktur**)
  - `R`: Şarjör doldurma
  - `Tab`: Oyun içi skor tablosu (basılı tutunca açılır)
  - `ESC`: Fare kilidini bırakır ve Duraklama / Ayarlar menüsünü açar
- **Oyun İçi HUD:**
  - Üst orta: Kırmızı vs Mavi canlı skor, maç hedefi (ör. `25`), kalan süre (uzatmada `SON VURUŞ`).
  - Sağ üst: **Canlı Öldürme Akışı (Kill Feed)** (son 4 öldürme, takım renkleri ve silah adıyla).
  - Sol/sağ alt: Can çubuğu (`100 HP`), mevcut silah adı ve şarjör (`30 / ∞`), eğilme ve doğuş koruması göstergesi.
  - İsteğe bağlı köşe göstergesi: Canlı **FPS + Ping (ms)**.
- **`ESC` Duraklama ve Ayarlar Menüsü (`localStorage` ile kalıcı):**
  - **Fare Hassasiyeti** kaydırıcısı
  - **Ses Düzeyi** (aç/kapa ve yüzde)
  - **Grafik Ölçeği:** `Standart` / `Performans` (pixel ratio kontrolü)
  - **FPS + Ping Göstergesi** aç/kapa
  - **Oyuna Dön** ve **Odadan Çık** butonları
- **Oyun İçi Skor Tablosu (`Tab`):**
  - Takımlara ayrılmış tablo: Oyuncu Adı, Öldürme (K), Ölme (D), Ping.

---

## 6. Vuruş Hissiyatı (Hit Feel) ve Ses Motoru
Oyuncunun rakibi vurduğunu ve isabet aldığını anında hissetmesi zorunludur:
1. **Hitmarker (İsabet Çarpısı):** Nişangah merkezinde vuruşta beyaz, öldürücü vuruşta kırmızı anlık çarpı.
2. **Web Audio API Ses Motoru:** Harici ağır ses dosyaları indirmeden prosedürel olarak üretilen 3 benzersiz silah atış sesi (12 Cal. tok patlama, Tam Otomatik keskin seri atış, Hafif Makineli hızlı tıkırtı), şarjör doldurma sesi, adım sesi, keskin isabet (hit) sesi ve öldürme sesi.
3. **Görsel Vuruş Geri Bildirimi:** Vurulan rakip kısa süreli parlar (hit flash) ve isabet noktasından piksel kıvılcım/parçacık saçılır.
4. **Silah Tepkisi ve Mermi İzi:** Birinci şahıs silah modelinde geri tepme (recoil) + şarjör animasyonu, namlu parlaması (muzzle flash) ve havada kısa süreli ince mermi izi (tracer).
5. **Hasar Yön Göstergesi:** Hasar yendiğinde saldırının geldiği yönü gösteren ekran kenarı kırmızı yay ve hafif ekran sarsıntısı.

---

## 7. Harita: Tek Katlı Kapalı AVM
- 4 duvar ve tavanla tamamen kapalı, **tek katlı** renkli pixel-art AVM haritası.
- **3 Koridorlu Dengeli Arena Düzeni:**
  - **Orta Meydan (Atrium):** Merkezi fıskiye/dekoratif stant ve çevresinde bel hizası siperler.
  - **Mağaza Koridoru (Batı):** Renkli vitrinler, tezgahlar ve yakın-orta mesafe çatışma hatları (12 Cal. ve Hafif Makineli için güçlü).
  - **Yemek/Kolon Koridoru (Doğu):** Sütunlar, oturma/tezgah siperleri ve daha uzun nişan hatları (Tam Otomatik Tüfek için güçlü).
- **Siper Yüksekliği:** Eğilme (`Ctrl`/`C`) mekaniğinin anlamlı olması için bel hizası (`~1.0m - 1.15m`) siperler ile tam boy (`2.2m+`) duvar/kolonların dengeli dağılımı.
- **Doğuş Alanları:** Kırmızı ve Mavi takım doğuş odaları haritanın iki ucunda yer alır ve spawn-kill önlemek için her birinin **en az 2-3 ayrı çıkışı** vardır.

---

## 8. Teknik Mimari, Performans ve Güvenlik
- **Monorepo:** npm workspaces (`shared/`, `backend/`, `frontend/`).
  - `shared/` (`@breakshooter/shared`): Ortak TypeScript tipleri, `APP_VERSION = 'v0.1'`, silah sabitleri, AVM harita AABB çarpışma kutuları + spawn noktaları, ortak 3D hareket/zıplama/eğilme/AABB kayma fiziği, ışın-kutu (ray-AABB) kesişim yardımcıları, Socket.IO olay sözleşmeleri ve girdi doğrulama.
  - `backend/` (`@breakshooter/backend`): Node.js + TypeScript + Express + Socket.IO; 60 Hz sunucu otoriteli oyun simülasyonu, geçmiş pozisyon tamponu ile gecikme telafili isabet kontrolü (lag-compensated hitscan), oda/lobi/şifre/host yönetimi, sohbet, rate-limit, güvenlik ve Vitest testleri.
  - `frontend/` (`@breakshooter/frontend`): React 19 + TypeScript + Vite + **saf Three.js** (React Three Fiber kullanılmaz). React yalnızca lobi, menü, HUD ve skor ekranını yönetir; 3D sahne, kamera, karakterler, silah viewmodel ve efektler saf Three.js oyun motoru katmanında çalışır.
- **60+ FPS Performans Kuralları:**
  - Statik AVM geometrisi malzeme gruplarına göre birleştirilir veya `InstancedMesh` ile çizilir (düşük draw call).
  - Küçük prosedürel piksel dokular (CanvasTexture + `THREE.NearestFilter`) ile anında açılış ve düşük VRAM kullanımı.
  - Ağır dinamik gerçek zamanlı gölge haritaları yerine hızlı ışıklandırma (HemisphereLight + DirectionalLight + hafif ortam kontrastı).
  - Mermi izi ve kıvılcım parçacıkları için **nesne havuzu (object pooling)**; `requestAnimationFrame` içinde gereksiz yeni nesne üretilmez.
  - Ayarlardan `Standart` (`Math.min(dpr, 1.5)`) ve `Performans` (`1.0`) grafik ölçeği.
- **Ağ ve Güvenlik:**
  - İstemcide **client-side prediction + server reconciliation** (kendi hareketin anında tepki verir), diğer oyuncular için **interpolation** (akıcı görünüm).
  - Sunucu tarafında ateş hızı, şarjör, reload süresi, hareket hızı, harita duvarı içi (line-of-sight) engellemesi ve doğuş koruması doğrulanır.
  - Oda şifreleri yalnızca sunucuda tutulur; kullanıcı/oda/sohbet metinleri doğrulanır ve XSS'e karşı güvenle işlenir.

---

## 9. Doğrulama ve Teslimat Kriterleri (v0.1)
1. Kökten `npm run dev` ile `shared`, `backend` ve `frontend` sorunsuz ayağa kalkar; `npm run typecheck`, `npm test` ve `npm run build` sıfır hatayla geçer.
2. En az 2 tarayıcı sekmesiyle 1v1/2v2/3v3 oda kurma, şifre/davet linki, Kırmızı/Mavi takım kıyafeti, silah seçimi, eğilme (`Ctrl`/`C`), vuruş hissiyatı, 5 sn yeniden doğuş + silah değişimi, 2 sn doğuş koruması, dost ateşi engeli, Kill Feed, `Tab` skor tablosu, `ESC` ayarları, Son Vuruş uzatması ve Poligon modu doğrulanır.
3. Tarayıcıda kararlı **60 FPS** performansı doğrulanır.
4. QA PASS sonrası GitHub `ustundag-suleyman/breakshooter` reposuna push edilir; Frontend Vercel'de, Backend Render Frankfurt'ta `v0.1` olarak canlıya alınıp `/health` ve canlı lobi bağlantısı doğrulanır.
