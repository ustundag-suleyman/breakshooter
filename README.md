# breakshooter (`v0.2`)

Tarayıcıda indirme veya eklenti gerektirmeden çalışan, **60+ FPS** performans odaklı, hızlı tempolu, gerçek zamanlı çok oyunculu **3D Pixel-Art FPS** oyunu.

## Özellikler
- **Oyun Modları & Hızlı Maç:** `1v1`, `2v2`, `3v3` ve `4v4` Team Deathmatch (Takım Ölüm Maçı), format seçicili **Hızlı Maç** ve tek kişilik **Poligon Antrenman** modu.
- **Harita:** 4 duvarlı, tavanlı, tek katlı kapalı **AVM** haritası (`36m × 52m × 6m`, 3 koridorlu arena, 4v4 uyumlu 8 güvenli doğuş noktası ve zıplanabilir orta meydan nesneleri).
- **Silahlar (Sonlu yedek mermi, her doğuşta yenilenir, `R` ile şarjör):**
  - **Pompalı Tüfek — Beretta Superpoze** (`8×11` hasar, `6 / 24` mermi)
  - **Tam Otomatik Tüfek — Sarsılmaz MPT-76** (`19` hasar, `30 / 90` mermi)
  - **Hafif Makineli Tüfek — M11 UZI** (`12` hasar, `32 / 128` mermi, +%10 hareket hızı)
- **Oynanış Kuralları:** 100 can, sınırlı koşu dayanıklılığı (stamina), havada artan atış dağılımı ve dinamik nişangah, dost ateşi kapalı, 2 sn doğuş koruması, 5 sn yeniden doğuş + silah seçimi, `10/25 öldürme` veya `3/5 dakika` bitiş koşulu, eşitlikte **Son Vuruş** uzatması ve maç sonu 15 sn AFK host devri.
- **HUD, Ses & Tablet:** Kutusuz pixel-art HUD, hedef artısı sağ üstünde kayan hasar sayıları, merkez dairesel şarjör halkası, sağ üst **Tam Ekran (`F`) / Menü** butonları, ESC **Lobiye Dön**, düşük gecikmeli çok katmanlı ses motoru (ayrışan oyuncu/duvar isabeti ve kuru tetik) ve yalnızca tabletlere özel dokunmatik oynanış katmanı.
- **Lobi & Güvenlik:** Şifreli/açık oda oluşturma, `/room/:code` davet bağlantısı, Kırmızı/Mavi takım seçimi, sohbet, canlı Kill Feed, `Tab` skor tablosu, IP + proxy korumalı şifre deneme limiti ve `ESC` ayarlar menüsü.

## Kontroller
- **Masaüstü:** `WASD`: Yürüme | `Shift`: Koşma (Dayanıklılık) | `Space`: Zıplama | `Ctrl` / `C`: Eğilme | `Sol Tık`: Ateş | `R`: Şarjör | `Tab`: Skor | `F`: Tam Ekran | `M`: Ses | `ESC`: Menü
- **Tablet:** Sol sanal joystick (tam ileri itişte koşu), sağ sürüklemeli nişan, `Ateş / Zıpla / Eğil / Şarjör / Skor` dokunmatik tuşları (telefon ekranlarında dokunmatik oyun katmanı kapalıdır).

## Proje Yapısı
- `shared/` (`@breakshooter/shared`): Ortak tipler, silah sabitleri, AVM haritası çarpışma verisi, 3D hareket/dayanıklılık/raycast fiziği ve Socket.IO olay sözleşmeleri.
- `backend/` (`@breakshooter/backend`): Node.js, Express ve Socket.IO tabanlı 60 Hz sunucu otoriteli çok oyunculu sunucu.
- `frontend/` (`@breakshooter/frontend`): React, TypeScript, Vite ve saf Three.js tabanlı 3D istemci + düşük gecikmeli Web Audio API ses motoru.
- `design/`: Tasarım sistemi, ekran akışları ve AVM harita ölçü dokümanları.
- `docs/`: Teknik kapsam belgeleri ([PROJECT_SPEC.md](docs/PROJECT_SPEC.md), [V0_2_SPEC.md](docs/V0_2_SPEC.md)).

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
  - `NODE_ENV=production`
  - `TRUST_PROXY=1` (Render tek hop reverse proxy arkasında gerçek istemci IP'si ve XFF spoofing koruması için)
  - `CORS_ORIGIN` (izinli frontend adresi, örn. `https://breakshooter.vercel.app`)
- **Frontend (Vercel):**
  - `VITE_BACKEND_URL` (canlı backend adresi, örn. `https://breakshooter-backend.onrender.com`)

## Sürüm ve Geri Alma (`v0.2`)
- **Sürüm Geçmişi:** `v0.1` ilk sürüm etiketi; `v0.2` güncel canlı sürüm etiketidir (`git show v0.2 --stat`).
- **Frontend (Vercel):** Vercel panelinde `breakshooter` projesi -> **Deployments** -> önceki **Ready** production dağıtımı (`v0.1`) -> **Promote to Production** (veya **Rollback**). Alternatif: sorunlu commit `git revert <commit>` ile geri alınıp `main` dalına push edilebilir.
- **Backend (Render):** Render panelinde `breakshooter-backend` servisi -> **Deploys** -> önceki **Live** dağıtım (`v0.1`) -> **Rollback to this deploy**. Ortam değişkenleri sonraki dağıtımda devreye girer; `CORS_ORIGIN` veya `TRUST_PROXY` değişirse yeniden deploy gerekir.
- **Dikkat:** `CORS_ORIGIN` canlı frontend adresiyle (`https://breakshooter.vercel.app`) eşleşmeli ve Render ortamında `TRUST_PROXY=1` tanımlı olmalıdır. Render ücretsiz planı hareketsizlikte uyur; ilk istek soğuk başlangıç nedeniyle gecikebilir.

## Müzik Lisansı
- **Ana Sayfa Müziği:** Makai Symphony - Dragon Castle (`frontend/public/audio/menu-theme.mp3`)
- **Lisans:** Creative Commons BY-NC 3.0 ([creativecommons.org/licenses/by-nc/3.0](https://creativecommons.org/licenses/by-nc/3.0/)) — yalnızca ticari olmayan kullanım için atıf şartıyla.
- **Kaynak:** Music powered by BreakingCopyright ([youtu.be/9gBTKiVqprE](https://youtu.be/9gBTKiVqprE))
