# breakshooter (`v0.1`)

Tarayıcıda indirme veya eklenti gerektirmeden çalışan, **60+ FPS** performans odaklı, hızlı tempolu, gerçek zamanlı çok oyunculu **3D Pixel-Art FPS** oyunu.

## Özellikler
- **Oyun Modları:** `1v1`, `2v2`, `3v3` Team Deathmatch (Takım Ölüm Maçı) ve tek kişilik **Poligon** test/ısınma modu.
- **Harita:** 4 duvarlı, tavanlı, tek katlı kapalı **AVM** haritası (`36m × 52m × 6m`, 3 koridorlu arena ve spawn-kill önleyen 3'er çıkışlı doğuş odaları).
- **Silahlar (Sınırsız yedek mermi, `R` ile şarjör):**
  - **12 Cal. Yarı Otomatik Tüfek** (6 şarjör, yakın mesafe yüksek etki)
  - **Tam Otomatik Tüfek** (30 şarjör, dengeli orta-uzun mesafe)
  - **Hafif Makineli Tüfek** (32 şarjör, yüksek atış hızı ve +%10 hareket hızı)
- **Oynanış Kuralları:** 100 can (can yenileme yok, kafa vuruşu ekstra hasar yok), dost ateşi kapalı, 2 sn doğuş koruması (ilk ateşle sona erer), 5 sn yeniden doğuş + silah seçimi, `10/25 öldürme` veya `3/5 dakika` bitiş koşulu ve eşitlikte **Son Vuruş** uzatması.
- **Lobi & Ayarlar:** Şifreli/açık oda oluşturma, `/room/:code` davet bağlantısı, Kırmızı/Mavi takım seçimi, sohbet, canlı Kill Feed, `Tab` skor tablosu ve tarayıcıda hatırlanan `ESC` ayarlar menüsü (fare hassasiyeti, ses, Standart/Performans grafik ölçeği, FPS + Ping).

## Kontroller
- `WASD`: Yürüme | `Shift`: Koşma | `Space`: Zıplama | `Ctrl` / `C`: Eğilme
- `Sol Tık`: Ateş | `R`: Şarjör Doldurma | `Tab`: Skor Tablosu | `ESC`: Ayarlar Menüsü

## Proje Yapısı
- `shared/` (`@breakshooter/shared`): Ortak tipler, silah sabitleri, AVM haritası çarpışma verisi, 3D hareket/raycast fiziği ve Socket.IO olay sözleşmeleri.
- `backend/` (`@breakshooter/backend`): Node.js, Express ve Socket.IO tabanlı 60 Hz sunucu otoriteli çok oyunculu sunucu.
- `frontend/` (`@breakshooter/frontend`): React, TypeScript, Vite ve saf Three.js tabanlı 3D istemci + Web Audio API ses motoru.
- `design/`: Tasarım sistemi, ekran akışları ve AVM harita ölçü dokümanları.
- `docs/`: Teknik kapsam belgesi ([PROJECT_SPEC.md](docs/PROJECT_SPEC.md)).

## Kurulum ve Çalıştırma
Gereksinim: Node.js `>= 20`

```bash
npm install
npm run dev
```

Varsayılan yerel adresler:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001` (`/health`, `/api/rooms`)

## Doğrulama Komutları
```bash
npm run typecheck
npm test
npm run build
```

## Ortam Değişkenleri (Canlı Yayın)
- **Backend (Render Frankfurt):**
  - `PORT` (varsayılan `3001`)
  - `CORS_ORIGIN` (izinli frontend adresi veya virgülle ayrılmış adresler)
- **Frontend (Vercel):**
  - `VITE_BACKEND_URL` (canlı backend adresi)

## Sürüm ve Geri Alma (`v0.1`)
- **Sürüm:** `v0.1` etiketi, `main` dalındaki ilk sürüm commit'ini işaret eder (`git show v0.1 --stat`).
- **Frontend (Vercel):** Vercel panelinde `breakshooter` projesi → **Deployments** → önceki bir **Ready** production dağıtımı → **Promote to Production** (veya **Rollback**). Alternatif: sorunlu değişikliği `git revert <commit>` ile geri alıp `main` dalına push etmek yeni bir otomatik dağıtım başlatır.
- **Backend (Render):** Render panelinde `breakshooter-backend` servisi → **Deploys** → önceki bir **Live** dağıtım → **Rollback to this deploy**. Ortam değişkenleri sonraki dağıtımda devreye girer; `CORS_ORIGIN` değişirse yeniden deploy gerekir.
- **Dikkat:** `CORS_ORIGIN` canlı frontend adresiyle (`https://breakshooter.vercel.app`) eşleşmelidir; alan adı değişirse Render'da güncellenmelidir. Render ücretsiz planı hareketsizlikte uyur; ilk istek soğuk başlangıç nedeniyle gecikebilir.
