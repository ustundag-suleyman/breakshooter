import type { WeaponId } from '@breakshooter/shared';

interface WeaponPixelSpriteProps {
  weaponId: WeaponId;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * 3 silaha özel 64×24 keskin pixel-art profil SVG'si (namlu sola -X bakar).
 * Kaynak: design/DESIGN_SYSTEM.md §3.3 B
 */
export function WeaponPixelSprite({
  weaponId,
  width = 128,
  height = 48,
  className,
}: WeaponPixelSpriteProps) {
  if (weaponId === 'shotgun') {
    // Pompalı Tüfek — Beretta Superpoze (üst üste çift namlu, çelik baskül, ceviz kundak, pirinç arpacık)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Pirinç arpacık & üst nişangah bandı */}
        <rect x="4" y="6" width="2" height="1" fill="#FBBF24" />
        <rect x="6" y="6" width="28" height="1" fill="#4A5260" />
        {/* Üst namlu */}
        <rect x="2" y="7" width="32" height="2" fill="#2C323B" />
        <rect x="3" y="7" width="30" height="1" fill="#4A5260" />
        {/* İki namlu arası koyu kanal */}
        <rect x="3" y="9" width="31" height="1" fill="#171A20" />
        {/* Alt namlu */}
        <rect x="2" y="10" width="32" height="2" fill="#2C323B" />
        <rect x="16" y="10" width="18" height="1" fill="#3D4552" />
        {/* Ceviz el kundağı + koyu tırtık */}
        <rect x="16" y="11" width="18" height="3" fill="#9A5A32" />
        <rect x="19" y="12" width="11" height="2" fill="#6E3D1E" />
        {/* Üst kırma mandalı */}
        <rect x="42" y="6" width="3" height="1" fill="#525B69" />
        {/* İşlemeli gümüş-çelik baskül */}
        <rect x="34" y="7" width="10" height="6" fill="#B6C0CC" />
        <rect x="35" y="9" width="8" height="2" fill="#8A95A5" />
        <rect x="36" y="8" width="2" height="1" fill="#DCE3EC" />
        <rect x="41" y="8" width="2" height="1" fill="#DCE3EC" />
        {/* Tetik korkuluğu & tetik */}
        <rect x="40" y="13" width="5" height="1" fill="#3C434F" />
        <rect x="40" y="14" width="1" height="2" fill="#3C434F" />
        <rect x="44" y="14" width="1" height="2" fill="#3C434F" />
        <rect x="40" y="16" width="5" height="1" fill="#3C434F" />
        <rect x="42" y="14" width="1" height="2" fill="#B6C0CC" />
        {/* Ceviz kabza boynu & eğimli dipçik */}
        <rect x="44" y="9" width="4" height="5" fill="#754120" />
        <rect x="46" y="10" width="6" height="6" fill="#9A5A32" />
        <rect x="50" y="11" width="6" height="7" fill="#844A26" />
        <rect x="54" y="12" width="6" height="7" fill="#9A5A32" />
        <rect x="52" y="13" width="7" height="2" fill="#6E3D1E" />
        {/* Siyah dipçik tabanı */}
        <rect x="60" y="12" width="2" height="8" fill="#232020" />
      </svg>
    );
  }

  if (weaponId === 'rifle') {
    // Tam Otomatik Tüfek — Sarsılmaz MPT-76 (Picatinny ray, ön/arka nişangah, soğutma yarıklı el kundağı, 7.62 şarjör)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Ön ve arka nişangah blokları */}
        <rect x="15" y="4" width="2" height="2" fill="#22262E" />
        <rect x="15" y="4" width="1" height="1" fill="#FBBF24" />
        <rect x="43" y="4" width="3" height="2" fill="#22262E" />
        <rect x="44" y="4" width="1" height="1" fill="#FAF7F5" />
        {/* Tam boy Picatinny üst ray */}
        <rect x="14" y="6" width="33" height="1" fill="#7A8290" />
        <rect x="16" y="6" width="1" height="1" fill="#353B45" />
        <rect x="20" y="6" width="1" height="1" fill="#353B45" />
        <rect x="24" y="6" width="1" height="1" fill="#353B45" />
        <rect x="28" y="6" width="1" height="1" fill="#353B45" />
        <rect x="34" y="6" width="1" height="1" fill="#353B45" />
        <rect x="38" y="6" width="1" height="1" fill="#353B45" />
        <rect x="42" y="6" width="1" height="1" fill="#353B45" />
        {/* Alev gizleyen ve namlu */}
        <rect x="2" y="8" width="4" height="4" fill="#1A1D24" />
        <rect x="3" y="9" width="2" height="1" fill="#4B5360" />
        <rect x="6" y="9" width="8" height="2" fill="#22262E" />
        {/* Taktik el kundağı + 3 soğutma yarığı */}
        <rect x="14" y="7" width="18" height="6" fill="#4B5360" />
        <rect x="14" y="7" width="18" height="1" fill="#636C7B" />
        <rect x="16" y="9" width="3" height="2" fill="#1C2027" />
        <rect x="21" y="9" width="3" height="2" fill="#1C2027" />
        <rect x="26" y="9" width="3" height="2" fill="#1C2027" />
        {/* Üst ve alt gövde */}
        <rect x="32" y="7" width="15" height="6" fill="#353B45" />
        <rect x="34" y="8" width="5" height="2" fill="#22262E" />
        <rect x="45" y="7" width="3" height="2" fill="#7A8290" />
        {/* Dikdörtgen 7.62 şarjör */}
        <rect x="33" y="13" width="6" height="8" fill="#22262E" />
        <rect x="35" y="14" width="2" height="6" fill="#353B45" />
        {/* Tetik & eğimli kabza */}
        <rect x="39" y="13" width="4" height="2" fill="#2A2F38" />
        <rect x="42" y="13" width="4" height="7" fill="#22262E" />
        <rect x="43" y="14" width="3" height="6" fill="#303642" />
        {/* Ayarlanabilir MPT-76 dipçik */}
        <rect x="47" y="7" width="15" height="4" fill="#353B45" />
        <rect x="52" y="11" width="10" height="4" fill="#2A2F38" />
        <rect x="60" y="7" width="2" height="9" fill="#1B1E24" />
        <rect x="50" y="8" width="8" height="1" fill="#525B69" />
      </svg>
    );
  }

  // Hafif Makineli Tüfek — M11 UZI (kutu gövde, üst kurma kolu, kabza içi uzun dikey şarjör, açık tel dipçik)
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 24"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Ön & arka yan kulakçıklı nişangahlar */}
      <rect x="20" y="5" width="2" height="2" fill="#353B45" />
      <rect x="20" y="5" width="1" height="1" fill="#67CEFF" />
      <rect x="43" y="5" width="2" height="2" fill="#353B45" />
      {/* Üst çıkıntılı kurma kolu */}
      <rect x="27" y="5" width="5" height="2" fill="#707988" />
      <rect x="28" y="5" width="3" height="1" fill="#98A2B3" />
      {/* Kısa namlu & tırtıklı namlu somunu */}
      <rect x="10" y="9" width="6" height="2" fill="#1A1D23" />
      <rect x="16" y="8" width="3" height="4" fill="#505866" />
      <rect x="17" y="8" width="1" height="4" fill="#282C34" />
      {/* Kömür kutu gövde */}
      <rect x="19" y="7" width="27" height="6" fill="#282C34" />
      <rect x="20" y="8" width="25" height="1" fill="#505866" />
      <rect x="21" y="10" width="22" height="1" fill="#3E4654" />
      <rect x="23" y="12" width="6" height="2" fill="#1C2026" />
      {/* Kabza & kabza içi uzun dikey şarjör */}
      <rect x="29" y="13" width="7" height="6" fill="#1E2128" />
      <rect x="30" y="14" width="5" height="4" fill="#2E333D" />
      <rect x="31" y="19" width="4" height="5" fill="#3E4654" />
      <rect x="32" y="19" width="1" height="5" fill="#5E6878" />
      {/* Açık tel katlanır dipçik (ortası boş çerçeve) */}
      <rect x="46" y="8" width="13" height="1" fill="#858E9C" />
      <rect x="46" y="13" width="13" height="1" fill="#858E9C" />
      <rect x="52" y="9" width="1" height="4" fill="#636B78" />
      <rect x="58" y="8" width="2" height="7" fill="#565E6B" />
    </svg>
  );
}
