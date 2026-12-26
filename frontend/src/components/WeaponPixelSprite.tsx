import type { CombatSourceId } from '@breakshooter/shared';

interface WeaponPixelSpriteProps {
  weaponId: CombatSourceId;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * 3 ana silah + Tisaş M1911 + Taktik Bıçak + El Bombası için 64×24 keskin pixel-art profil SVG'si.
 * Kaynak: design/DESIGN_SYSTEM.md §4.2 E
 */
export function WeaponPixelSprite({
  weaponId,
  width = 128,
  height = 48,
  className,
}: WeaponPixelSpriteProps) {
  if (weaponId === 'pistol') {
    // Tabanca — Tisaş M1911 (64×24, namlu sola -X bakar)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Arpacık & Gez */}
        <rect x="16" y="4" width="2" height="1" fill="#FBBF24" />
        <rect x="16" y="5" width="2" height="1" fill="#1F242C" />
        <rect x="40" y="4" width="3" height="2" fill="#1F242C" />
        <rect x="41" y="4" width="1" height="1" fill="#FAF7F5" />
        {/* Namlu ağzı (barrel bushing) */}
        <rect x="13" y="7" width="2" height="3" fill="#8C96A6" />
        {/* Koyu çelik sürgü (slide) + üst parlama */}
        <rect x="15" y="6" width="29" height="5" fill="#252A33" />
        <rect x="16" y="6" width="26" height="1" fill="#4A5363" />
        {/* Boşaltma penceresi */}
        <rect x="26" y="6" width="6" height="2" fill="#6E7785" />
        <rect x="27" y="7" width="4" height="1" fill="#8C96A6" />
        {/* Arka çekme yivleri */}
        <rect x="36" y="7" width="1" height="3" fill="#171A21" />
        <rect x="38" y="7" width="1" height="3" fill="#171A21" />
        <rect x="40" y="7" width="1" height="3" fill="#171A21" />
        {/* Horoz & Beavertail */}
        <rect x="44" y="6" width="3" height="2" fill="#757F8F" />
        <rect x="45" y="8" width="2" height="1" fill="#525B69" />
        <rect x="44" y="10" width="4" height="2" fill="#353C48" />
        {/* Alt şasi & toz kapağı */}
        <rect x="16" y="11" width="28" height="2" fill="#353C48" />
        <rect x="18" y="12" width="16" height="1" fill="#22262E" />
        {/* Tetik korkuluğu & tetik */}
        <rect x="27" y="13" width="1" height="4" fill="#2B303A" />
        <rect x="27" y="16" width="9" height="1" fill="#2B303A" />
        <rect x="32" y="13" width="2" height="3" fill="#B6C0CC" />
        {/* Eğimli kabza & ceviz ahşap panel */}
        <rect x="36" y="13" width="8" height="3" fill="#242830" />
        <rect x="37" y="16" width="8" height="3" fill="#242830" />
        <rect x="38" y="19" width="8" height="3" fill="#242830" />
        <rect x="38" y="13" width="5" height="3" fill="#8C4E28" />
        <rect x="39" y="16" width="5" height="3" fill="#8C4E28" />
        <rect x="40" y="19" width="5" height="2" fill="#8C4E28" />
        <rect x="39" y="14" width="3" height="1" fill="#A66238" />
        <rect x="40" y="17" width="3" height="1" fill="#5E3218" />
        <rect x="41" y="19" width="3" height="1" fill="#5E3218" />
        {/* 7'lik şarjör tabanı */}
        <rect x="39" y="22" width="8" height="1" fill="#4B5463" />
        <rect x="40" y="23" width="6" height="1" fill="#1B1F26" />
      </svg>
    );
  }

  if (weaponId === 'knife') {
    // Taktik Bıçak (64×24, uç sola -X bakar)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="14" y="8" width="24" height="1" fill="#647082" />
        <rect x="6" y="10" width="4" height="2" fill="#C9D3DF" />
        <rect x="10" y="9" width="28" height="4" fill="#C9D3DF" />
        <rect x="8" y="12" width="30" height="1" fill="#F4F8FC" />
        <rect x="18" y="10" width="16" height="1" fill="#475161" />
        <rect x="38" y="6" width="3" height="11" fill="#2B303A" />
        <rect x="39" y="7" width="1" height="9" fill="#4A5260" />
        <rect x="41" y="9" width="14" height="5" fill="#22252C" />
        <rect x="43" y="9" width="2" height="5" fill="#DA463E" />
        <rect x="47" y="10" width="6" height="1" fill="#323742" />
        <rect x="55" y="8" width="3" height="7" fill="#525B69" />
        <rect x="57" y="9" width="1" height="5" fill="#7A8494" />
      </svg>
    );
  }

  if (weaponId === 'grenade') {
    // El Bombası (64×24, ortalanmış x:22..44)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="31" y="3" width="2" height="1" fill="#DA463E" />
        <rect x="29" y="4" width="6" height="3" fill="#7A8290" />
        <rect x="30" y="4" width="2" height="2" fill="#9AA4B4" />
        <rect x="22" y="4" width="4" height="1" fill="#E2E8F0" />
        <rect x="22" y="7" width="4" height="1" fill="#E2E8F0" />
        <rect x="22" y="5" width="1" height="2" fill="#E2E8F0" />
        <rect x="25" y="5" width="1" height="2" fill="#E2E8F0" />
        <rect x="26" y="5" width="3" height="1" fill="#CBD5E1" />
        <rect x="35" y="5" width="7" height="2" fill="#586170" />
        <rect x="39" y="5" width="3" height="11" fill="#586170" />
        <rect x="40" y="6" width="1" height="9" fill="#788294" />
        <rect x="26" y="7" width="12" height="13" fill="#4A6642" />
        <rect x="24" y="9" width="16" height="9" fill="#4A6642" />
        <rect x="25" y="10" width="14" height="1" fill="#384E32" />
        <rect x="25" y="15" width="14" height="1" fill="#384E32" />
        <rect x="31" y="8" width="2" height="11" fill="#384E32" />
        <rect x="24" y="12" width="16" height="2" fill="#FBBF24" />
        <rect x="26" y="12" width="4" height="1" fill="#FDE68A" />
      </svg>
    );
  }

  if (weaponId === 'shotgun') {
    // Pompalı Tüfek — Beretta DT11
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="4" y="6" width="2" height="1" fill="#FBBF24" />
        <rect x="6" y="6" width="28" height="1" fill="#4A5260" />
        <rect x="2" y="7" width="32" height="2" fill="#2C323B" />
        <rect x="3" y="7" width="30" height="1" fill="#4A5260" />
        <rect x="3" y="9" width="31" height="1" fill="#171A20" />
        <rect x="2" y="10" width="32" height="2" fill="#2C323B" />
        <rect x="16" y="10" width="18" height="1" fill="#3D4552" />
        <rect x="16" y="11" width="18" height="3" fill="#9A5A32" />
        <rect x="19" y="12" width="11" height="2" fill="#6E3D1E" />
        <rect x="42" y="6" width="3" height="1" fill="#525B69" />
        <rect x="34" y="7" width="10" height="6" fill="#B6C0CC" />
        <rect x="35" y="9" width="8" height="2" fill="#8A95A5" />
        <rect x="36" y="8" width="2" height="1" fill="#DCE3EC" />
        <rect x="41" y="8" width="2" height="1" fill="#DCE3EC" />
        <rect x="40" y="13" width="5" height="1" fill="#3C434F" />
        <rect x="40" y="14" width="1" height="2" fill="#3C434F" />
        <rect x="44" y="14" width="1" height="2" fill="#3C434F" />
        <rect x="40" y="16" width="5" height="1" fill="#3C434F" />
        <rect x="42" y="14" width="1" height="2" fill="#B6C0CC" />
        <rect x="44" y="9" width="4" height="5" fill="#754120" />
        <rect x="46" y="10" width="6" height="6" fill="#9A5A32" />
        <rect x="50" y="11" width="6" height="7" fill="#844A26" />
        <rect x="54" y="12" width="6" height="7" fill="#9A5A32" />
        <rect x="52" y="13" width="7" height="2" fill="#6E3D1E" />
        <rect x="60" y="12" width="2" height="8" fill="#232020" />
      </svg>
    );
  }

  if (weaponId === 'rifle') {
    // Tam Otomatik Tüfek — Sarsılmaz MPT-76
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        <rect x="15" y="4" width="2" height="2" fill="#22262E" />
        <rect x="15" y="4" width="1" height="1" fill="#FBBF24" />
        <rect x="43" y="4" width="3" height="2" fill="#22262E" />
        <rect x="44" y="4" width="1" height="1" fill="#FAF7F5" />
        <rect x="14" y="6" width="33" height="1" fill="#7A8290" />
        <rect x="16" y="6" width="1" height="1" fill="#353B45" />
        <rect x="20" y="6" width="1" height="1" fill="#353B45" />
        <rect x="24" y="6" width="1" height="1" fill="#353B45" />
        <rect x="28" y="6" width="1" height="1" fill="#353B45" />
        <rect x="34" y="6" width="1" height="1" fill="#353B45" />
        <rect x="38" y="6" width="1" height="1" fill="#353B45" />
        <rect x="42" y="6" width="1" height="1" fill="#353B45" />
        <rect x="2" y="8" width="4" height="4" fill="#1A1D24" />
        <rect x="3" y="9" width="2" height="1" fill="#4B5360" />
        <rect x="6" y="9" width="8" height="2" fill="#22262E" />
        <rect x="14" y="7" width="18" height="6" fill="#4B5360" />
        <rect x="14" y="7" width="18" height="1" fill="#636C7B" />
        <rect x="16" y="9" width="3" height="2" fill="#1C2027" />
        <rect x="21" y="9" width="3" height="2" fill="#1C2027" />
        <rect x="26" y="9" width="3" height="2" fill="#1C2027" />
        <rect x="32" y="7" width="15" height="6" fill="#353B45" />
        <rect x="34" y="8" width="5" height="2" fill="#22262E" />
        <rect x="45" y="7" width="3" height="2" fill="#7A8290" />
        <rect x="33" y="13" width="6" height="8" fill="#22262E" />
        <rect x="35" y="14" width="2" height="6" fill="#353B45" />
        <rect x="39" y="13" width="4" height="2" fill="#2A2F38" />
        <rect x="42" y="13" width="4" height="7" fill="#22262E" />
        <rect x="43" y="14" width="3" height="6" fill="#303642" />
        <rect x="47" y="7" width="15" height="4" fill="#353B45" />
        <rect x="52" y="11" width="10" height="4" fill="#2A2F38" />
        <rect x="60" y="7" width="2" height="9" fill="#1B1E24" />
        <rect x="50" y="8" width="8" height="1" fill="#525B69" />
      </svg>
    );
  }

  if (weaponId === 'sniper') {
    // Keskin Nişancı Tüfeği — Barrett M82 (DESIGN_SYSTEM.md §4.2 E, 64×24, namlu sola -X)
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 24"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className={className}
        aria-hidden="true"
      >
        {/* Büyük kare namlu ağzı freni + iç yarıklar */}
        <rect x="1" y="8" width="7" height="5" fill="#2B313C" />
        <rect x="1" y="8" width="7" height="1" fill="#586375" />
        <rect x="2" y="9" width="2" height="3" fill="#0D1016" />
        <rect x="5" y="9" width="1" height="3" fill="#0D1016" />
        {/* Uzun ağır oluklu namlu */}
        <rect x="8" y="9" width="19" height="3" fill="#252A33" />
        <rect x="8" y="9" width="19" height="1" fill="#4E5869" />
        {/* Katlı ön çatal ayak (bipod) */}
        <rect x="19" y="12" width="8" height="2" fill="#1B2028" />
        <rect x="25" y="11" width="2" height="2" fill="#3C4452" />
        {/* Üst optik dürbün & ayaklar */}
        <rect x="31" y="7" width="2" height="2" fill="#1C2028" />
        <rect x="41" y="7" width="2" height="2" fill="#1C2028" />
        <rect x="27" y="4" width="19" height="3" fill="#1F242D" />
        <rect x="24" y="3" width="4" height="5" fill="#2D3542" />
        <rect x="24" y="4" width="1" height="3" fill="#38BDF8" />
        <rect x="45" y="3" width="3" height="4" fill="#2D3542" />
        {/* Ağır üst/alt çelik gövde + sürgü kolu */}
        <rect x="27" y="8" width="24" height="6" fill="#2C323D" />
        <rect x="27" y="8" width="22" height="1" fill="#525C6E" />
        <rect x="44" y="10" width="3" height="2" fill="#8C96A6" />
        {/* 5'lik ağır kutu şarjör */}
        <rect x="33" y="14" width="8" height="7" fill="#1D222B" />
        <rect x="35" y="15" width="1" height="5" fill="#3A4250" />
        <rect x="38" y="15" width="1" height="5" fill="#3A4250" />
        <rect x="33" y="20" width="8" height="1" fill="#4E5869" />
        {/* Kabza, tetik & ağır dipçik */}
        <rect x="41" y="14" width="3" height="3" fill="#2F3642" />
        <rect x="44" y="14" width="4" height="6" fill="#1A1E26" />
        <rect x="51" y="8" width="12" height="7" fill="#252A33" />
        <rect x="53" y="7" width="6" height="1" fill="#4A5363" />
        <rect x="61" y="8" width="2" height="8" fill="#14171D" />
      </svg>
    );
  }

  // Hafif Makineli Tüfek — Kwc M11 Uzi
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 24"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="20" y="5" width="2" height="2" fill="#353B45" />
      <rect x="20" y="5" width="1" height="1" fill="#67CEFF" />
      <rect x="43" y="5" width="2" height="2" fill="#353B45" />
      <rect x="27" y="5" width="5" height="2" fill="#707988" />
      <rect x="28" y="5" width="3" height="1" fill="#98A2B3" />
      <rect x="10" y="9" width="6" height="2" fill="#1A1D23" />
      <rect x="16" y="8" width="3" height="4" fill="#505866" />
      <rect x="17" y="8" width="1" height="4" fill="#282C34" />
      <rect x="19" y="7" width="27" height="6" fill="#282C34" />
      <rect x="20" y="8" width="25" height="1" fill="#505866" />
      <rect x="21" y="10" width="22" height="1" fill="#3E4654" />
      <rect x="23" y="12" width="6" height="2" fill="#1C2026" />
      <rect x="29" y="13" width="7" height="6" fill="#1E2128" />
      <rect x="30" y="14" width="5" height="4" fill="#2E333D" />
      <rect x="31" y="19" width="4" height="5" fill="#3E4654" />
      <rect x="32" y="19" width="1" height="5" fill="#5E6878" />
      <rect x="46" y="8" width="13" height="1" fill="#858E9C" />
      <rect x="46" y="13" width="13" height="1" fill="#858E9C" />
      <rect x="52" y="9" width="1" height="4" fill="#636B78" />
      <rect x="58" y="8" width="2" height="7" fill="#565E6B" />
    </svg>
  );
}
