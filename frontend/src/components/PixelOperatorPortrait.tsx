import { DEFAULT_OPERATOR_ID, type OperatorId, type TeamId } from '@breakshooter/shared';

interface PixelOperatorPortraitProps {
  operatorId?: OperatorId;
  team?: TeamId;
  className?: string;
}

/**
 * v1.3.0 OPERATÖRLER sekmesi için yüksek detaylı dikey (3/4 boy — baştan dize kadar)
 * 40×52 piksel-art asker portresi (crispEdges SVG).
 * Küçük 44×44 `.pixel-operator-avatar` kuralından tamamen bağımsızdır.
 */
export function PixelOperatorPortrait({
  operatorId = DEFAULT_OPERATOR_ID,
  team = 'red',
  className,
}: PixelOperatorPortraitProps) {
  const isBlue = team === 'blue';
  const outline = '#090C11';

  const accent = isBlue ? '#3B82F6' : '#E03E36';
  const accentHi = isBlue ? '#93C5FD' : '#FF5A52';
  const accentDark = isBlue ? '#1D4ED8' : '#9C211C';

  const camoBase = isBlue ? '#2D3E43' : '#3C414A';
  const camoMid = isBlue ? '#3F555C' : '#4A505B';
  const camoHi = isBlue ? '#557078' : '#5A616E';
  const camoDark = isBlue ? '#1C282C' : '#2E323A';

  const vestBase = isBlue ? '#303F44' : '#383D46';
  const vestMid = isBlue ? '#41555B' : '#484E59';
  const vestHi = isBlue ? '#5B737A' : '#5E6573';
  const vestDark = isBlue ? '#1E292C' : '#2C3038';

  const helmetTop = isBlue ? '#39414C' : '#4E5460';
  const helmetBody = isBlue ? '#2B323C' : '#3C414A';
  const helmetHi = isBlue ? '#546070' : '#646C7A';
  const helmetPeak = isBlue ? '#707F94' : '#646C7A';

  const beretTop = isBlue ? '#2A313E' : '#383D46';
  const beretBody = isBlue ? '#1F2530' : '#323740';
  const beretHi = isBlue ? '#414B5E' : '#4A505C';
  const beretDroop = isBlue ? '#191E28' : '#292D34';

  const pauldronBase = isBlue ? '#2A313D' : '#383D46';
  const pauldronHi = isBlue ? '#5B677A' : '#4A505C';
  const pauldronMid = isBlue ? '#3B4554' : '#40454F';
  const cuffTrim = isBlue ? '#475569' : '#464C56';
  const wristTrim = isBlue ? '#3B4554' : '#464C56';

  const skin = '#E4A476';
  const skinHi = '#F4BE96';
  const skinMid = '#CE8B5E';
  const skinDark = '#A66942';

  const isKurt = operatorId === 'kurt';
  const isTilki = operatorId === 'tilki';
  const isSahin = operatorId === 'sahin';
  const isKaplan = operatorId === 'kaplan';

  return (
    <svg
      viewBox="0 0 40 52"
      preserveAspectRatio="xMidYMax meet"
      shapeRendering="crispEdges"
      data-operator-portrait={operatorId}
      className={className ? `operator-portrait-svg ${className}` : 'operator-portrait-svg'}
      aria-hidden="true"
    >
      {/* === 1. KURT: ARKADAN/YANDAN SARKAN BANDANA BAĞCIKLARI (ARKA KATMAN) === */}
      {isKurt && (
        <>
          <rect x="28" y="8" width="4" height="3" fill={outline} />
          <rect x="30" y="10" width="5" height="3" fill={outline} />
          <rect x="32" y="12" width="5" height="4" fill={outline} />
          <rect x="34" y="15" width="4" height="3" fill={outline} />
          <rect x="29" y="11" width="3" height="6" fill={outline} />
          <rect x="30" y="16" width="3" height="4" fill={outline} />
          {/* Üst uçuşan uzun bağcık */}
          <rect x="28" y="9" width="3" height="2" fill={accent} />
          <rect x="30" y="10" width="4" height="2" fill={accentHi} />
          <rect x="31" y="11" width="4" height="2" fill={accent} />
          <rect x="33" y="13" width="3" height="2" fill={accent} />
          <rect x="35" y="15" width="2" height="2" fill={accentDark} />
          {/* Alt sarkan ikinci bağcık */}
          <rect x="29" y="11" width="2" height="4" fill={accentDark} />
          <rect x="30" y="12" width="1" height="4" fill={accent} />
          <rect x="31" y="15" width="2" height="4" fill={accent} />
          <rect x="31" y="18" width="1" height="1" fill={accentDark} />
        </>
      )}

      {/* === 2. TİLKİ: OMUZ ARKASI TELSİZ ANTENİ === */}
      {isTilki && (
        <>
          <rect x="10" y="11" width="2" height="11" fill={outline} />
          <rect x="11" y="12" width="1" height="9" fill="#64748B" />
          <rect x="11" y="12" width="1" height="2" fill={accentHi} />
        </>
      )}

      {/* === 3. ALT GÖVDE: DİJİTAL KAMUFLAJ PANTOLON, KARGO CEP & DİZLİK (y: 40..52) === */}
      <rect x="11" y="40" width="18" height="12" fill={outline} />
      {/* Sol bacak */}
      <rect x="12" y="41" width="7" height="11" fill={camoBase} />
      <rect x="12" y="41" width="2" height="11" fill={camoDark} />
      <rect x="14" y="42" width="3" height="3" fill={camoMid} />
      <rect x="16" y="45" width="2" height="2" fill={camoHi} />
      <rect x="13" y="46" width="2" height="2" fill={camoDark} />
      {/* Sol kargo cep */}
      <rect x="11" y="43" width="2" height="5" fill={camoDark} />
      <rect x="11" y="44" width="1" height="3" fill={camoMid} />
      {/* Sol dizlik üstü */}
      <rect x="13" y="49" width="5" height="3" fill="#1C212A" />
      <rect x="14" y="50" width="3" height="2" fill="#3B4554" />
      <rect x="14" y="50" width="3" height="1" fill="#5A677A" />

      {/* Sağ bacak */}
      <rect x="21" y="41" width="7" height="11" fill={camoBase} />
      <rect x="26" y="41" width="2" height="11" fill={camoDark} />
      <rect x="22" y="42" width="3" height="3" fill={camoMid} />
      <rect x="24" y="46" width="2" height="2" fill={camoHi} />
      {/* Sağ uyluk kılıf & kayışları */}
      <rect x="21" y="44" width="7" height="1" fill="#141820" />
      <rect x="21" y="47" width="7" height="1" fill="#141820" />
      <rect x="26" y="43" width="3" height="6" fill="#171C24" />
      <rect x="27" y="44" width="2" height="4" fill="#2D3542" />
      <rect x="27" y="44" width="1" height="2" fill={accent} />
      {/* Sağ dizlik üstü */}
      <rect x="22" y="49" width="5" height="3" fill="#1C212A" />
      <rect x="23" y="50" width="3" height="2" fill="#3B4554" />
      <rect x="23" y="50" width="3" height="1" fill="#5A677A" />

      {/* Bacak arası ayrım */}
      <rect x="19" y="44" width="2" height="8" fill={outline} />

      {/* === 4. KOLLAR & OMUZLAR (OPERATÖRE GÖRE ÖZEL SİLÜET, y: 20..41) === */}
      {isKurt ? (
        <>
          {/* KURT: Kaslı açık komando kolları + pazubantı + bilek sargısı + parmaksız eldiven */}
          <rect x="5" y="21" width="7" height="20" fill={outline} />
          <rect x="28" y="21" width="7" height="20" fill={outline} />

          {/* Sol açık kaslı kol */}
          <rect x="6" y="22" width="6" height="14" fill={skin} />
          <rect x="6" y="23" width="1" height="13" fill={skinDark} />
          <rect x="7" y="23" width="2" height="5" fill={skinHi} />
          <rect x="9" y="27" width="2" height="3" fill={skinMid} />
          <rect x="7" y="30" width="2" height="4" fill={skinHi} />
          {/* Kırmızı pazubantı */}
          <rect x="6" y="26" width="6" height="2" fill={accent} />
          <rect x="7" y="26" width="3" height="1" fill={accentHi} />
          {/* Sol bilek sargısı & parmaksız eldiven */}
          <rect x="6" y="34" width="6" height="2" fill="#171B22" />
          <rect x="6" y="35" width="6" height="1" fill={accent} />
          <rect x="7" y="36" width="5" height="3" fill="#1F242D" />
          <rect x="8" y="37" width="3" height="1" fill="#475569" />
          <rect x="7" y="39" width="4" height="2" fill={skinMid} />

          {/* Sağ açık kaslı kol */}
          <rect x="28" y="22" width="6" height="14" fill={skin} />
          <rect x="33" y="23" width="1" height="13" fill={skinDark} />
          <rect x="30" y="23" width="2" height="5" fill={skinHi} />
          <rect x="29" y="27" width="2" height="3" fill={skinMid} />
          <rect x="31" y="30" width="2" height="4" fill={skinHi} />
          {/* Sağ bilek sargısı & parmaksız eldiven */}
          <rect x="28" y="34" width="6" height="2" fill="#171B22" />
          <rect x="28" y="35" width="6" height="1" fill={accent} />
          <rect x="28" y="36" width="5" height="3" fill="#1F242D" />
          <rect x="29" y="37" width="3" height="1" fill="#475569" />
          <rect x="29" y="39" width="4" height="2" fill={skinMid} />
        </>
      ) : isSahin ? (
        <>
          {/* ŞAHİN: Ekstra geniş ağır zırhlı omuzluklar + perçinli plakalar + kalın eldivenler */}
          <rect x="4" y="20" width="8" height="21" fill={outline} />
          <rect x="28" y="20" width="8" height="21" fill={outline} />

          {/* Sol ağır zırhlı omuzluk */}
          <rect x="5" y="21" width="7" height="8" fill={pauldronBase} />
          <rect x="5" y="21" width="7" height="2" fill={pauldronHi} />
          <rect x="6" y="23" width="5" height="4" fill={pauldronMid} />
          <rect x="6" y="24" width="1" height="1" fill="#CBD5E1" />
          <rect x="10" y="24" width="1" height="1" fill="#CBD5E1" />
          <rect x="5" y="27" width="7" height="2" fill={accent} />
          <rect x="6" y="27" width="5" height="1" fill={accentHi} />
          {/* Sol kol & ağır eldiven */}
          <rect x="6" y="29" width="6" height="7" fill={camoBase} />
          <rect x="7" y="30" width="3" height="3" fill={camoMid} />
          <rect x="6" y="34" width="6" height="2" fill={cuffTrim} />
          <rect x="7" y="36" width="5" height="4" fill="#161A22" />
          <rect x="8" y="37" width="3" height="2" fill="#333C4A" />

          {/* Sağ ağır zırhlı omuzluk */}
          <rect x="28" y="21" width="7" height="8" fill={pauldronBase} />
          <rect x="28" y="21" width="7" height="2" fill={pauldronHi} />
          <rect x="29" y="23" width="5" height="4" fill={pauldronMid} />
          <rect x="29" y="24" width="1" height="1" fill="#CBD5E1" />
          <rect x="33" y="24" width="1" height="1" fill="#CBD5E1" />
          <rect x="28" y="27" width="7" height="2" fill={accent} />
          <rect x="29" y="27" width="5" height="1" fill={accentHi} />
          {/* Sağ kol & ağır eldiven */}
          <rect x="28" y="29" width="6" height="7" fill={camoBase} />
          <rect x="30" y="30" width="3" height="3" fill={camoMid} />
          <rect x="28" y="34" width="6" height="2" fill={cuffTrim} />
          <rect x="28" y="36" width="5" height="4" fill="#161A22" />
          <rect x="29" y="37" width="3" height="2" fill="#333C4A" />
        </>
      ) : isTilki ? (
        <>
          {/* TİLKİ: Çevik keşif kolları, kıvrık manşet, taktik saat & hafif parmaksız eldiven */}
          <rect x="6" y="22" width="6" height="19" fill={outline} />
          <rect x="28" y="22" width="6" height="19" fill={outline} />

          {/* Sol kol (kıvrık kamuflaj + önkol + saat) */}
          <rect x="7" y="23" width="5" height="8" fill={camoBase} />
          <rect x="8" y="24" width="3" height="3" fill={camoMid} />
          <rect x="7" y="29" width="5" height="2" fill={camoDark} />
          <rect x="7" y="31" width="5" height="5" fill={skin} />
          <rect x="7" y="31" width="1" height="5" fill={skinDark} />
          <rect x="8" y="32" width="2" height="2" fill={skinHi} />
          {/* Taktik saat */}
          <rect x="7" y="34" width="5" height="2" fill="#171C24" />
          <rect x="8" y="34" width="2" height="2" fill="#38BDF8" />
          {/* Hafif eldiven */}
          <rect x="8" y="36" width="4" height="3" fill="#232934" />
          <rect x="8" y="39" width="3" height="1" fill={skinMid} />

          {/* Sağ kol (takım kol bandı + kıvrık önkol) */}
          <rect x="28" y="23" width="5" height="8" fill={camoBase} />
          <rect x="29" y="24" width="3" height="3" fill={camoMid} />
          <rect x="28" y="26" width="5" height="2" fill={accent} />
          <rect x="29" y="26" width="3" height="1" fill={accentHi} />
          <rect x="28" y="29" width="5" height="2" fill={camoDark} />
          <rect x="28" y="31" width="5" height="5" fill={skin} />
          <rect x="32" y="31" width="1" height="5" fill={skinDark} />
          <rect x="28" y="36" width="4" height="3" fill="#232934" />
          <rect x="29" y="39" width="3" height="1" fill={skinMid} />
        </>
      ) : (
        <>
          {/* KAPLAN: Dijital kamuflaj kollar, omuzluk, takım kol şeridi & tam siyah taktik eldiven */}
          <rect x="5" y="21" width="7" height="20" fill={outline} />
          <rect x="28" y="21" width="7" height="20" fill={outline} />

          {/* Sol omuz & kamuflaj kol */}
          <rect x="6" y="22" width="6" height="14" fill={camoBase} />
          <rect x="6" y="22" width="6" height="4" fill={camoMid} />
          <rect x="7" y="23" width="4" height="1" fill={camoHi} />
          <rect x="6" y="27" width="3" height="3" fill={camoDark} />
          <rect x="8" y="30" width="3" height="3" fill={camoMid} />
          <rect x="6" y="34" width="6" height="2" fill={wristTrim} />
          {/* Sol tam siyah eldiven */}
          <rect x="7" y="36" width="5" height="4" fill="#151921" />
          <rect x="8" y="37" width="3" height="1" fill={wristTrim} />

          {/* Sağ omuz & kamuflaj kol + yüksek görünürlüklü takım şeridi */}
          <rect x="28" y="22" width="6" height="14" fill={camoBase} />
          <rect x="28" y="22" width="6" height="4" fill={camoMid} />
          <rect x="29" y="23" width="4" height="1" fill={camoHi} />
          <rect x="28" y="26" width="6" height="3" fill={accent} />
          <rect x="29" y="26" width="4" height="1" fill={accentHi} />
          <rect x="29" y="30" width="3" height="3" fill={camoMid} />
          <rect x="28" y="34" width="6" height="2" fill={wristTrim} />
          {/* Sağ tam siyah eldiven */}
          <rect x="28" y="36" width="5" height="4" fill="#151921" />
          <rect x="29" y="37" width="3" height="1" fill={wristTrim} />
        </>
      )}

      {/* === 5. ÜST GÖVDE & 3'LÜ ŞARJÖR CEPLİ HÜCUM YELEĞİ (y: 20..41) === */}
      <rect x="11" y="20" width="18" height="21" fill={outline} />
      {/* İç kamuflaj veya atlet tabanı */}
      <rect x="12" y="21" width="16" height="18" fill={isKurt ? '#1B2028' : camoBase} />
      {!isKurt && (
        <>
          <rect x="12" y="21" width="4" height="3" fill={camoMid} />
          <rect x="24" y="21" width="4" height="3" fill={camoMid} />
        </>
      )}

      {/* Omuz yelek askıları & tokaları */}
      <rect x="13" y="21" width="4" height="4" fill={vestBase} />
      <rect x="23" y="21" width="4" height="4" fill={vestBase} />
      <rect x="14" y="22" width="2" height="2" fill={vestHi} />
      <rect x="24" y="22" width="2" height="2" fill={vestHi} />
      {isKaplan && (
        <>
          {/* Kaplan: boyun/yaka koruma zırhı */}
          <rect x="15" y="20" width="10" height="3" fill={vestDark} />
          <rect x="16" y="21" width="8" height="1" fill={vestHi} />
        </>
      )}
      {isKurt && (
        <>
          {/* Kurt: açık yaka ten + askeri künye */}
          <rect x="17" y="21" width="6" height="3" fill={skinMid} />
          <rect x="18" y="21" width="4" height="2" fill={skin} />
          <rect x="19" y="22" width="2" height="2" fill="#CBD5E1" />
          <rect x="19" y="22" width="1" height="1" fill="#F8FAFC" />
        </>
      )}

      {/* Göğüs ana zırh / plate carrier gövdesi */}
      <rect
        x={isTilki ? 14 : 13}
        y="24"
        width={isTilki ? 12 : 14}
        height="13"
        fill={vestBase}
      />
      <rect
        x={isTilki ? 15 : 14}
        y="25"
        width={isTilki ? 10 : 12}
        height="11"
        fill={vestDark}
      />

      {/* Göğüs MOLLE şeritleri & takım kimlik yaması */}
      <rect x="15" y="25" width="10" height="1" fill={vestHi} />
      <rect x="16" y="26" width="8" height="2" fill={accent} />
      <rect x="17" y="26" width="6" height="1" fill={accentHi} />
      <rect x="15" y="29" width="10" height="1" fill={vestMid} />
      {isSahin && (
        <>
          {/* Şahin: ağır zırhlı göğüs plakası perçinleri */}
          <rect x="14" y="25" width="1" height="1" fill="#94A3B8" />
          <rect x="25" y="25" width="1" height="1" fill="#94A3B8" />
          <rect x="14" y="29" width="1" height="1" fill="#94A3B8" />
          <rect x="25" y="29" width="1" height="1" fill="#94A3B8" />
        </>
      )}

      {/* 3'lü Şarjör Cepleri (derinlikli piksel gölgelendirme) */}
      {/* Cep 1 */}
      <rect x="13" y="30" width="4" height="6" fill={vestMid} />
      <rect x="13" y="30" width="4" height="2" fill={vestHi} />
      <rect x="14" y="32" width="2" height="1" fill={accent} />
      <rect x="13" y="35" width="4" height="1" fill={outline} />
      {/* Cep 2 */}
      <rect x="18" y="30" width="4" height="6" fill={vestMid} />
      <rect x="18" y="30" width="4" height="2" fill={vestHi} />
      <rect x="19" y="32" width="2" height="1" fill={accent} />
      <rect x="18" y="35" width="4" height="1" fill={outline} />
      {/* Cep 3 */}
      <rect x="23" y="30" width="4" height="6" fill={vestMid} />
      <rect x="23" y="30" width="4" height="2" fill={vestHi} />
      <rect x="24" y="32" width="2" height="1" fill={accent} />
      <rect x="23" y="35" width="4" height="1" fill={outline} />

      {/* Taktik Kemer, Metal Toka & Yan Cep (y: 37..41) */}
      <rect x="11" y="37" width="18" height="4" fill="#131720" />
      <rect x="12" y="38" width="16" height="2" fill="#262D3B" />
      {/* Metal kemer tokası */}
      <rect x="17" y="37" width="6" height="4" fill="#7C899E" />
      <rect x="18" y="38" width="4" height="2" fill="#131720" />
      <rect x="19" y="38" width="2" height="2" fill="#CBD5E1" />
      {/* Kemer sol yan cep */}
      <rect x="12" y="37" width="3" height="4" fill={vestMid} />
      <rect x="12" y="37" width="3" height="1" fill={vestHi} />

      {/* === 6. BOYUN & BAŞ TABANI (y: 8..22) === */}
      {/* Boyun */}
      <rect x="16" y="18" width="8" height="4" fill={outline} />
      <rect x="17" y="18" width="6" height="3" fill={skinMid} />
      <rect x="17" y="18" width="6" height="1" fill={skinDark} />

      {/* Yüz dış konturu */}
      <rect x="13" y="8" width="14" height="12" fill={outline} />
      {/* Yüz dolgu & gölgelendirme */}
      <rect x="14" y="9" width="12" height="10" fill={skin} />
      <rect x="14" y="9" width="2" height="10" fill={skinMid} />
      <rect x="24" y="9" width="2" height="10" fill={skinMid} />
      <rect x="15" y="10" width="2" height="4" fill={skinHi} />
      <rect x="15" y="18" width="10" height="1" fill={skinDark} />
      {/* Kulaklar */}
      <rect x="13" y="12" width="1" height="4" fill={skinMid} />
      <rect x="26" y="12" width="1" height="4" fill={skinMid} />

      {/* Gözler, Kaşlar, Burun, Ağız */}
      {/* Sert kaşlar */}
      <rect x="15" y="12" width="4" height="1" fill="#241812" />
      <rect x="21" y="12" width="4" height="1" fill="#241812" />
      {isKurt && (
        <>
          {/* Kurt: daha çatık sert komando kaşları + yanak savaş izi */}
          <rect x="18" y="13" width="1" height="1" fill="#241812" />
          <rect x="21" y="13" width="1" height="1" fill="#241812" />
          <rect x="15" y="15" width="3" height="1" fill="#9E5B38" />
        </>
      )}
      {/* Gözler (yüksek kontrast) */}
      <rect x="16" y="13" width="3" height="2" fill="#F8FAFC" />
      <rect x="21" y="13" width="3" height="2" fill="#F8FAFC" />
      <rect x="17" y="13" width="2" height="2" fill="#101318" />
      <rect x="21" y="13" width="2" height="2" fill="#101318" />
      {/* Burun */}
      <rect x="19" y="14" width="2" height="2" fill={skinMid} />
      <rect x="19" y="16" width="2" height="1" fill={skinDark} />
      {/* Kararlı ağız */}
      <rect x="17" y="17" width="6" height="1" fill="#8C4E32" />

      {/* === 7. OPERATÖRE ÖZEL BAŞLIK / SAÇ / AKSESUAR DETAYLARI === */}
      {isKaplan && (
        <>
          {/* KAPLAN: Büyük 3D Taktik Miğfer, NVG Aparatı, Vizör Gölgesi & Çene Kayışı */}
          <rect x="12" y="2" width="16" height="3" fill={outline} />
          <rect x="11" y="4" width="18" height="8" fill={outline} />
          {/* Miğfer kubbesi */}
          <rect x="13" y="3" width="14" height="3" fill={helmetTop} />
          <rect x="12" y="5" width="16" height="5" fill={helmetBody} />
          <rect x="14" y="3" width="9" height="2" fill={helmetHi} />
          <rect x="15" y="3" width="5" height="1" fill={helmetPeak} />
          {/* Takım rengi miğfer şeridi */}
          <rect x="12" y="8" width="16" height="2" fill={accent} />
          <rect x="14" y="8" width="12" height="1" fill={accentHi} />
          {/* NVG Alın Tutucu Aparatı */}
          <rect x="17" y="4" width="6" height="5" fill="#161A22" />
          <rect x="18" y="5" width="4" height="3" fill="#475569" />
          <rect x="19" y="6" width="2" height="2" fill="#94A3B8" />
          <rect x="19" y="4" width="2" height="1" fill={accent} />
          {/* Yan taktik raylar */}
          <rect x="11" y="7" width="2" height="4" fill="#4B5566" />
          <rect x="27" y="7" width="2" height="4" fill="#4B5566" />
          {/* Vizör kenarı & alın gölgesi */}
          <rect x="12" y="10" width="16" height="2" fill="#141820" />
          <rect x="14" y="11" width="12" height="1" fill="#8C5332" />
          {/* Çene kayışı (yanlardan çene altına) */}
          <rect x="13" y="12" width="1" height="7" fill="#151921" />
          <rect x="26" y="12" width="1" height="7" fill="#151921" />
          <rect x="14" y="18" width="12" height="2" fill="#151921" />
          <rect x="18" y="18" width="4" height="1" fill="#3B4554" />
        </>
      )}

      {isTilki && (
        <>
          {/* TİLKİ: Miğfersiz belirgin dik piksel saç + aktif kulaklık + boom mikrofon */}
          {/* Dik saç konturu & katmanları */}
          <rect x="13" y="2" width="3" height="4" fill={outline} />
          <rect x="16" y="1" width="5" height="4" fill={outline} />
          <rect x="21" y="2" width="4" height="4" fill={outline} />
          <rect x="24" y="3" width="3" height="4" fill={outline} />
          <rect x="12" y="4" width="16" height="7" fill={outline} />
          {/* Saç kütlesi */}
          <rect x="14" y="3" width="2" height="4" fill="#2A201B" />
          <rect x="17" y="2" width="3" height="5" fill="#2A201B" />
          <rect x="21" y="3" width="3" height="4" fill="#2A201B" />
          <rect x="13" y="5" width="14" height="5" fill="#2A201B" />
          {/* Saç ışık vurguları */}
          <rect x="17" y="3" width="2" height="2" fill="#523E34" />
          <rect x="15" y="5" width="5" height="2" fill="#46352C" />
          <rect x="21" y="5" width="3" height="2" fill="#3D2E26" />
          <rect x="13" y="9" width="3" height="2" fill="#2A201B" />
          <rect x="24" y="9" width="3" height="2" fill="#2A201B" />

          {/* Aktif Taktik Kulaklık Kafa Bandı & Kulak Kapakları */}
          <rect x="12" y="6" width="1" height="6" fill="#475569" />
          <rect x="27" y="6" width="1" height="6" fill="#475569" />
          {/* Sol kulaklık */}
          <rect x="10" y="10" width="4" height="7" fill={outline} />
          <rect x="11" y="11" width="3" height="5" fill="#252C38" />
          <rect x="11" y="12" width="1" height="3" fill={accent} />
          <rect x="12" y="12" width="1" height="1" fill="#94A3B8" />
          {/* Sağ kulaklık */}
          <rect x="26" y="10" width="4" height="7" fill={outline} />
          <rect x="26" y="11" width="3" height="5" fill="#252C38" />
          <rect x="28" y="12" width="1" height="3" fill={accent} />
          <rect x="27" y="12" width="1" height="1" fill="#94A3B8" />
          {/* Ağız önü telsiz boom mikrofonu */}
          <rect x="24" y="15" width="4" height="2" fill={outline} />
          <rect x="20" y="16" width="5" height="2" fill={outline} />
          <rect x="24" y="16" width="3" height="1" fill="#475569" />
          <rect x="21" y="17" width="4" height="1" fill="#64748B" />
          <rect x="19" y="16" width="2" height="2" fill="#1C222B" />
          <rect x="19" y="16" width="1" height="1" fill={accentHi} />
        </>
      )}

      {isKurt && (
        <>
          {/* KURT: Dağınık komando saçı + parlak kırmızı Rambo alın bandanası */}
          <rect x="13" y="3" width="14" height="5" fill={outline} />
          <rect x="14" y="4" width="12" height="4" fill="#1D1714" />
          <rect x="15" y="4" width="3" height="2" fill="#3B2F28" />
          <rect x="20" y="4" width="4" height="2" fill="#332822" />
          <rect x="16" y="3" width="2" height="1" fill="#1D1714" />
          <rect x="22" y="3" width="2" height="1" fill="#1D1714" />

          {/* Alnı saran kalın kırmızı bandana */}
          <rect x="12" y="7" width="16" height="5" fill={outline} />
          <rect x="13" y="8" width="14" height="3" fill={accent} />
          <rect x="14" y="8" width="12" height="1" fill={accentHi} />
          <rect x="13" y="10" width="14" height="1" fill={accentDark} />
          {/* Bandana kıvrım çizgisi & düğüm */}
          <rect x="16" y="9" width="7" height="1" fill={accentDark} />
          <rect x="27" y="8" width="2" height="3" fill={accentHi} />
          <rect x="28" y="9" width="1" height="2" fill={accentDark} />
        </>
      )}

      {isSahin && (
        <>
          {/* ŞAHİN: Yana yatık koyu taktik bere + altın rozet + gür sakal/bıyık */}
          <rect x="12" y="2" width="17" height="4" fill={outline} />
          <rect x="11" y="4" width="19" height="6" fill={outline} />
          <rect x="27" y="6" width="3" height="5" fill={outline} />
          {/* Bere gövdesi (sağa doğru hafif yatık) */}
          <rect x="13" y="3" width="15" height="3" fill={beretTop} />
          <rect x="12" y="5" width="17" height="4" fill={beretBody} />
          <rect x="15" y="3" width="9" height="2" fill={beretHi} />
          <rect x="27" y="6" width="2" height="4" fill={beretDroop} />
          {/* Bere alt kenar takım şeridi */}
          <rect x="12" y="9" width="16" height="1" fill={accent} />
          <rect x="14" y="9" width="10" height="1" fill={accentHi} />
          {/* Altın birlik rozeti */}
          <rect x="15" y="5" width="3" height="3" fill="#D97706" />
          <rect x="15" y="5" width="2" height="2" fill="#FBBF24" />
          <rect x="16" y="5" width="1" height="1" fill="#FEF08A" />

          {/* Gür piksel bıyık & dolgun sakal (çene ve boynu sarar) */}
          <rect x="13" y="15" width="14" height="7" fill={outline} />
          <rect x="14" y="15" width="12" height="6" fill="#3B2B20" />
          {/* Üst bıyık dolgunluğu */}
          <rect x="16" y="15" width="8" height="2" fill="#523D2E" />
          <rect x="18" y="17" width="4" height="1" fill="#251A13" />
          {/* Sakal katmanlı gölgelendirme & kıdemli kır çizgisi */}
          <rect x="15" y="18" width="10" height="3" fill="#473528" />
          <rect x="16" y="18" width="2" height="2" fill="#6E5A4B" />
          <rect x="22" y="18" width="2" height="2" fill="#6E5A4B" />
          <rect x="16" y="21" width="8" height="2" fill="#2E2118" />
          <rect x="17" y="21" width="6" height="1" fill="#473528" />
        </>
      )}
    </svg>
  );
}
