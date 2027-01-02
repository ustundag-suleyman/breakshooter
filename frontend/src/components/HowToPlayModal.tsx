import { Modal } from './Modal.tsx';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  return (
    <Modal
      open={open}
      title="Nasıl Oynanır"
      size="wide"
      variant="carbon"
      onClose={onClose}
      headerRight={<span className="how-to-play-subtitle">Kontroller ve kısayollar</span>}
      footer={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onClose}
          autoFocus
        >
          Anladım
        </button>
      }
    >
      <div className="how-to-play-modal-body" aria-label="Nasıl oynanır ve oyun kontrolleri">
        <div className="how-to-play-grid">
          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Hareket</span>
              <span className="how-to-play-note">4 yön + çapraz hareket</span>
            </div>
            <span className="control-keys">
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Hızlı Koş</span>
              <span className="how-to-play-note">
                Her yöne +%25 hız · 6 sn koşu / 4 sn dolum · Ateş/ADS keser
              </span>
            </div>
            <span className="control-keys">
              <kbd>Shift</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Kayma (Slide)</span>
              <span className="how-to-play-note">
                Koşarken uzun, yürürken kısa her yöne kay · Space / C ile kes · Ateş &amp; ADS serbest
              </span>
            </div>
            <span className="control-keys">
              <kbd>C</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Eğil (Sessiz)</span>
              <span className="how-to-play-note">
                Aç/kapa · Tek sessiz hareket · Shift/Space ile kalk
              </span>
            </div>
            <span className="control-keys">
              <kbd>Ctrl</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Zıpla</span>
              <span className="how-to-play-note">Havada dağılım artar · Kayarken Slide-Jump</span>
            </div>
            <span className="control-keys">
              <kbd>Space</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Ateş / Vur / At</span>
              <span className="how-to-play-note">Her doğuşta 1 el bombası</span>
            </div>
            <span className="control-keys">
              <kbd>Sol Tık</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Yakınlaştır / Dürbün</span>
              <span className="how-to-play-note">
                1.10x–3.20x (Barrett M82 Tam Ekran Dürbün) · -%20 hız
              </span>
            </div>
            <span className="control-keys">
              <kbd>Sağ Tık</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">El Bombası</span>
              <span className="how-to-play-note">
                Hızlı ele al / tekrar basınca önceki silaha dön
              </span>
            </div>
            <span className="control-keys">
              <kbd>G</kbd>
              <span className="control-sep">/</span>
              <kbd>4</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Ekipman Değiştir</span>
              <span className="how-to-play-note">Silah / M1911 / Bıçak / Bomba</span>
            </div>
            <span className="control-keys">
              <kbd>Scroll</kbd>
            </span>
          </div>

          <div className="how-to-play-item">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Şarjör</span>
              <span className="how-to-play-note">Yedek mermi sınırlı</span>
            </div>
            <span className="control-keys">
              <kbd>R</kbd>
            </span>
          </div>

          <div className="how-to-play-item how-to-play-item-full how-to-play-item-heal">
            <div className="how-to-play-item-head">
              <span className="how-to-play-label">Can İğnesi</span>
              <span className="how-to-play-note">
                Tam Dolum (100 HP) · 30 sn&apos;de bir yenilenir · Doğuşta hazır
              </span>
            </div>
            <span className="control-keys">
              <kbd>Q</kbd>
            </span>
          </div>
        </div>

        <div className="how-to-play-shortcuts" aria-label="Maç içi kısayollar">
          <span className="how-to-play-shortcut">
            <span className="control-keys">
              <kbd>1</kbd>
              <kbd>2</kbd>
              <kbd>3</kbd>
              <kbd>4</kbd>
            </span>
            <span>Slot</span>
          </span>
          <span className="how-to-play-shortcut">
            <kbd>G</kbd>
            <span>Bomba</span>
          </span>
          <span className="how-to-play-shortcut">
            <kbd>Tab</kbd>
            <span>Skor</span>
          </span>
          <span className="how-to-play-shortcut">
            <kbd>F</kbd>
            <span>Tam Ekran</span>
          </span>
          <span className="how-to-play-shortcut">
            <kbd>M</kbd>
            <span>Ses</span>
          </span>
          <span className="how-to-play-shortcut">
            <kbd>Esc</kbd>
            <span>Menü</span>
          </span>
        </div>

        <div className="how-to-play-modes-note" aria-label="Oyun modları ve maç varyantları">
          <strong>Modlar:</strong> Takımlı Ölüm Maçı · Bayrak Taşıma (3 Bayrak · 15 dk / 5 Bayrak · 20 dk · Altın Bayrak)
          {' · '}
          <strong>Varyantlar:</strong> Standart · Pompalı Modu · Sniper Modu
        </div>
      </div>
    </Modal>
  );
}
