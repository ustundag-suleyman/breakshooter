# breakshooter - Proje Çalışma Kuralları

## Proje Adı ve Sürüm
- **Proje / Oyun Adı**: `breakshooter` (arayüzde, sayfa başlığında, dokümantasyonda ve paket meta verilerinde `breakshooter` adı kullanılır)
- **Aktif Sürüm Hedefi**: `v1.9.1` (`package.json` sürümü `1.9.1`, uygulamada görünen `APP_VERSION = 'v1.9.1'`)

## Ortak Kök Klasör ve Depo
- **Kök Klasör**: `/Users/suleymanustundag/OpenBot/Shared/breakshooter`
- **GitHub Deposu**: `ustundag-suleyman/breakshooter`
- **Canlı Yayın**: Frontend Vercel, Backend Oracle Cloud (`https://breakshooter.92-6-42-32.sslip.io`)

## Klasör Sahipliği
- `design/`: **Tasarımcı** (UX/UI tasarım sistemi, ekran akışları, 3D pixel-art stil/karakter/silah rehberi, tek katlı kapalı AVM harita ölçü/koordinat krokisi ve Frontend/Backend teslimat ayrımı)
- `shared/`: **Backend** (ilk sözleşme, ortak tipler, silah sabitleri, AVM harita AABB çarpışma verisi, ortak hareket/eğilme/zıplama fiziği, Socket.IO olay sözleşmeleri) ve **Frontend** (tüketici; değişiklik gerekirse Backend ve CTO ile mutabakat)
- `backend/`: **Backend** (Node.js + TypeScript + Express + Socket.IO, 60 Hz sunucu otoriteli FPS simülasyonu, gecikme telafili hitscan vuruş doğrulaması, oda/lobi/şifre/host yönetimi, sohbet, güvenlik ve otomatik birim/entegrasyon testleri)
- `frontend/`: **Frontend** (React + TypeScript + Vite + saf Three.js 3D motoru, prosedürel keskin pixel-art dokular, Web Audio API ses motoru, vuruş hissiyatı efektleri, Poligon modu, lobi/HUD/ESC ayarlar/Tab skor tablosu)
- `docs/`: **CTO** ve ekip dokümantasyonu (`docs/PROJECT_SPEC.md` tek doğruluk kaynağıdır)

## Temiz Kod ve Mühendislik İlkeleri
- **Çöp kod yasağı**: Kullanılmayan dosya, ölü kod, geçici debug logu, kopyala-yapıştır blokları veya gereksiz bağımlılık bırakılmaz.
- **Katman ayrımı**: React yalnızca lobi, menü, HUD, ölüm/silah seçim ekranı ve skor tablosunu yönetir; 3D render ve oyun döngüsü saf Three.js modülleri içinde çalışır.
- **Ortak tek kaynak**: Harita geometrisi/çarpışma kutuları, silah istatistikleri, karakter boyutları ve fizik sabitleri yalnızca `shared/` içinde tanımlanır; backend ve frontend birebir aynı veriyi tüketir.
- **60+ FPS disiplini**: Düşük draw call (birleştirilmiş statik harita veya InstancedMesh), `THREE.NearestFilter` keskin küçük dokular, nesne havuzlu (object pooling) parçacık/mermi izi efektleri ve oyun döngüsünde gereksiz nesne tahsisinden (GC baskısından) kaçınma zorunludur.
- **Güvenlik**: Şifreler istemciye asla gönderilmez; kullanıcı/oda/sohbet girdileri doğrulanır; ateş hızı, şarjör, hasar ve hareket sunucuda doğrulanır.

## İş Akışı
1. **Tasarımcı** `design/` altında tasarım sistemini, ekran akışlarını, AVM harita krokisini ve Frontend/Backend sorumluluk ayrımını tamamlar ve CTO'ya bildirir.
2. **CTO** koordinasyonunda **Backend** monorepo iskeletini, `shared/` sözleşmesini, `backend/` sunucusunu ve otomatik testlerini tamamlar.
3. **Frontend**, `design/` teslimatını ve `shared/` sözleşmesini kullanarak `frontend/` istemcisini geliştirir, backend ile entegre eder ve Poligon + çok oyunculu akışları doğrular.
4. **QA/Reviewer** tüm kodu, temiz kod standartlarını, güvenliği, çoklu sekme 1v1/2v2/3v3 akışlarını, vuruş hissiyatını, 60 FPS performansını ve otomatik testleri bağımsız doğrular; bulgu varsa ilgili geliştiriciye iletir.
5. **Release/DevOps** QA PASS onayı sonrası (veya kullanıcının bu sürüm için açıkça QA muafiyeti verdiği durumlarda) commit, aktif sürüm etiketi (`v1.9.1`), GitHub `ustundag-suleyman/breakshooter` gönderimi ve Vercel + Oracle Cloud canlı yayın & sağlık kontrollerini tamamlar.

## Doğrulama Komutları (Kurulum Sonrası)
- Kökten tek komutla yerel geliştirme: `npm run dev`
- Tip kontrolü: `npm run typecheck`
- Otomatik testler: `npm test`
- Tam derleme: `npm run build`

## Kalıcı Release Onayı
- Kullanıcı 2026-12-31 tarihinde, QA PASS alan Breakshooter geliştirmelerinde commit, sürüm etiketi, GitHub push ve production dağıtımı için kalıcı ön onay verdi. Release/DevOps bu adımları kullanıcıdan yeniden onay istemeden yürütebilir; QA PASS, güvenlik ve sağlık kontrolleri zorunludur.
