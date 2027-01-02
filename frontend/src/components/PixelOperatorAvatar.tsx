import { DEFAULT_OPERATOR_ID, type OperatorId, type TeamId } from '@breakshooter/shared';

/**
 * DESIGN_SYSTEM.md §5.3 B — 4 seçilebilir piksel-art operatör portresi (24×24 integer pixel grid):
 * - kaplan: 3D taktik miğfer, vizör kenarı, çene kayışı, ağır hücum yeleği
 * - tilki: Miğfersiz kısa dik piksel saç, aktif kulaklık & ağız önü boom mikrofonu, hafif yelek
 * - kurt: Takım renginde alın bandanası, arkadan sarkan 2 bağcık ucu, açık kaslı omuz/kol
 * - sahin: Yana yatık koyu taktik bere + metalik rozet, gür sakal/bıyık, ağır zırhlı omuzluk
 */
export function PixelOperatorAvatar({
  operatorId = DEFAULT_OPERATOR_ID,
  team = 'red',
  size = 44,
  className,
}: {
  operatorId?: OperatorId;
  team?: TeamId;
  size?: number;
  className?: string;
}) {
  const isBlue = team === 'blue';
  const accent = isBlue ? '#3B82F6' : '#E03E36';
  const accentHi = isBlue ? '#93C5FD' : '#FF5A52';
  const accentDark = isBlue ? '#1D4ED8' : '#9C211C';
  const camoBase = isBlue ? '#2B383B' : '#3C414A';
  const camoMid = isBlue ? '#3A4C52' : '#4A505B';
  const camoDark = isBlue ? '#1D272A' : '#2E323A';
  const vestBase = isBlue ? '#2E3B3E' : '#383D46';
  const vestDark = isBlue ? '#1F2A2D' : '#2C3038';
  const vestHi = isBlue ? '#485A5E' : '#5E6573';
  const helmetTop = isBlue ? '#3B4248' : '#4E5460';
  const helmetBody = isBlue ? '#2B3136' : '#3C414A';
  const helmetHi = isBlue ? '#5B656E' : '#646C7A';
  const beretTop = isBlue ? '#2A303B' : '#383D46';
  const beretBody = isBlue ? '#20252E' : '#323740';
  const beretHi = isBlue ? '#3E4756' : '#4A505C';
  const beretDroop = isBlue ? '#1A1E26' : '#292D34';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      data-operator-avatar={operatorId}
      className={className ? `pixel-operator-avatar ${className}` : 'pixel-operator-avatar'}
      aria-hidden="true"
    >
      {/* Koyu endüstriyel karbon arka plan + ince köşe çerçevesi */}
      <rect x="0" y="0" width="24" height="24" fill="#0A0D13" />
      <rect x="1" y="1" width="22" height="22" fill="#131823" />
      <rect x="1" y="1" width="22" height="1" fill="#1C2333" />
      <rect x="2" y="18" width="20" height="5" fill="#0F141D" />

      {/* Omuzlar & Üst Gövde (operatöre göre farklı katman) */}
      {operatorId === 'kurt' ? (
        <>
          {/* Kurt: açık kaslı kollar/omuzlar + koyu atlet/taktik yelek */}
          <rect x="3" y="16" width="4" height="7" fill="#E3A373" />
          <rect x="3" y="17" width="1" height="6" fill="#BA7B4F" />
          <rect x="5" y="18" width="1" height="4" fill="#F0B98C" />
          <rect x="17" y="16" width="4" height="7" fill="#E3A373" />
          <rect x="20" y="17" width="1" height="6" fill="#BA7B4F" />
          <rect x="18" y="18" width="1" height="4" fill="#F0B98C" />
          {/* Kol üstünde takım bandı */}
          <rect x="3" y="20" width="4" height="1" fill={accent} />
          <rect x="17" y="20" width="4" height="1" fill={accent} />
          {/* Gövde taktik yelek */}
          <rect x="7" y="15" width="10" height="8" fill={vestBase} />
          <rect x="8" y="16" width="8" height="7" fill={vestDark} />
          <rect x="8" y="18" width="2" height="4" fill={vestHi} />
          <rect x="11" y="18" width="2" height="4" fill={vestHi} />
          <rect x="14" y="18" width="2" height="4" fill={vestHi} />
          <rect x="7" y="15" width="2" height="2" fill={camoMid} />
          <rect x="15" y="15" width="2" height="2" fill={camoMid} />
        </>
      ) : operatorId === 'sahin' ? (
        <>
          {/* Şahin: ekstra kalın ağır zırhlı omuzluklar + ağır göğüs plakası */}
          <rect x="2" y="15" width="5" height="8" fill={camoDark} />
          <rect x="2" y="15" width="5" height="4" fill={camoMid} />
          <rect x="3" y="16" width="3" height="1" fill="#64748B" />
          <rect x="17" y="15" width="5" height="8" fill={camoDark} />
          <rect x="17" y="15" width="5" height="4" fill={camoMid} />
          <rect x="18" y="16" width="3" height="1" fill="#64748B" />
          {/* Takım omuz şeritleri */}
          <rect x="2" y="19" width="4" height="2" fill={accent} />
          <rect x="18" y="19" width="4" height="2" fill={accent} />
          <rect x="18" y="19" width="4" height="1" fill={accentHi} />
          {/* Ağır zırhlı göğüs plakası */}
          <rect x="7" y="15" width="10" height="8" fill={vestBase} />
          <rect x="8" y="16" width="8" height="6" fill={vestDark} />
          <rect x="8" y="17" width="8" height="1" fill={vestHi} />
          <rect x="8" y="19" width="2" height="3" fill="#475569" />
          <rect x="11" y="19" width="2" height="3" fill="#475569" />
          <rect x="14" y="19" width="2" height="3" fill="#475569" />
        </>
      ) : operatorId === 'tilki' ? (
        <>
          {/* Tilki: çevik hafif keşif yeleği & ince omuzluk */}
          <rect x="4" y="16" width="4" height="7" fill={camoBase} />
          <rect x="5" y="17" width="2" height="2" fill={camoMid} />
          <rect x="16" y="16" width="4" height="7" fill={camoBase} />
          <rect x="17" y="17" width="2" height="2" fill={camoMid} />
          <rect x="17" y="19" width="3" height="2" fill={accent} />
          <rect x="7" y="15" width="10" height="8" fill={camoBase} />
          <rect x="8" y="16" width="8" height="7" fill={vestBase} />
          <rect x="9" y="17" width="6" height="4" fill={vestDark} />
          <rect x="9" y="18" width="2" height="3" fill={vestHi} />
          <rect x="13" y="18" width="2" height="3" fill={vestHi} />
          <rect x="11" y="16" width="2" height="1" fill={accent} />
        </>
      ) : (
        <>
          {/* Kaplan: dijital kamuflaj + ağır hücum yeleği + 3'lü şarjör cebi */}
          <rect x="3" y="16" width="4" height="7" fill={camoBase} />
          <rect x="3" y="16" width="3" height="3" fill={camoMid} />
          <rect x="4" y="20" width="2" height="2" fill={camoDark} />
          <rect x="17" y="16" width="4" height="7" fill={camoBase} />
          <rect x="18" y="16" width="3" height="3" fill={camoMid} />
          <rect x="18" y="19" width="3" height="2" fill={accent} />
          <rect x="18" y="19" width="3" height="1" fill={accentHi} />
          <rect x="7" y="15" width="10" height="8" fill={vestBase} />
          <rect x="8" y="16" width="8" height="7" fill={vestDark} />
          <rect x="8" y="18" width="2" height="4" fill={vestHi} />
          <rect x="11" y="18" width="2" height="4" fill={vestHi} />
          <rect x="14" y="18" width="2" height="4" fill={vestHi} />
          <rect x="8" y="16" width="1" height="2" fill="#64748B" />
          <rect x="15" y="16" width="1" height="2" fill="#64748B" />
        </>
      )}

      {/* Boyun */}
      <rect x="10" y="14" width="4" height="2" fill="#C78355" />
      <rect x="10" y="14" width="4" height="1" fill="#A66A42" />

      {/* Yüz Tabanı */}
      <rect x="7" y="7" width="10" height="7" fill="#E3A373" />
      <rect x="7" y="7" width="1" height="7" fill="#BA7B4F" />
      <rect x="16" y="7" width="1" height="7" fill="#BA7B4F" />
      <rect x="8" y="13" width="8" height="1" fill="#C78355" />

      {/* Gözler, Kaşlar ve Burun */}
      <rect x="8" y="9" width="3" height="1" fill="#2A1D17" />
      <rect x="13" y="9" width="3" height="1" fill="#2A1D17" />
      <rect x="9" y="10" width="2" height="1" fill="#120E0E" />
      <rect x="13" y="10" width="2" height="1" fill="#120E0E" />
      <rect x="11" y="11" width="2" height="1" fill="#C78355" />
      <rect x="10" y="12" width="4" height="1" fill="#9E623D" />

      {/* Operatöre Özel Baş / Yüz Aksesuarları */}
      {operatorId === 'kaplan' && (
        <>
          {/* 3D Taktik Miğfer + Vizör + Yan Raylar + Çene Kayışı */}
          <rect x="7" y="2" width="10" height="2" fill={helmetTop} />
          <rect x="6" y="3" width="12" height="4" fill={helmetBody} />
          <rect x="8" y="3" width="7" height="1" fill={helmetHi} />
          {/* Takım rengi kask şeridi */}
          <rect x="6" y="5" width="12" height="1" fill={accent} />
          {/* Vizör kenarı & NVG tutucu */}
          <rect x="6" y="6" width="12" height="2" fill="#181C20" />
          <rect x="10" y="4" width="4" height="2" fill="#475569" />
          {/* Çene altı siyah kask kayışı */}
          <rect x="6" y="8" width="1" height="5" fill="#181C20" />
          <rect x="17" y="8" width="1" height="5" fill="#181C20" />
          <rect x="7" y="13" width="10" height="1" fill="#181C20" />
        </>
      )}

      {operatorId === 'tilki' && (
        <>
          {/* Miğfersiz kısa dik piksel saç */}
          <rect x="8" y="3" width="2" height="2" fill="#2A221E" />
          <rect x="11" y="2" width="3" height="3" fill="#2A221E" />
          <rect x="15" y="3" width="2" height="2" fill="#2A221E" />
          <rect x="7" y="4" width="10" height="3" fill="#2A221E" />
          <rect x="9" y="4" width="5" height="1" fill="#4A3B33" />
          <rect x="7" y="6" width="10" height="2" fill="#352B25" />
          {/* Aktif taktik kulaklık + kafa bandı + ağız önü boom mikrofon */}
          <rect x="6" y="5" width="1" height="4" fill="#334155" />
          <rect x="17" y="5" width="1" height="4" fill="#334155" />
          <rect x="5" y="8" width="2" height="4" fill="#1E242E" />
          <rect x="5" y="9" width="1" height="2" fill={accent} />
          <rect x="17" y="8" width="2" height="4" fill="#1E242E" />
          <rect x="18" y="9" width="1" height="2" fill={accent} />
          {/* Ağız önü telsiz mikrofon çubuğu */}
          <rect x="15" y="11" width="3" height="1" fill="#141820" />
          <rect x="12" y="12" width="4" height="1" fill="#1E242E" />
          <rect x="11" y="12" width="1" height="1" fill="#64748B" />
        </>
      )}

      {operatorId === 'kurt' && (
        <>
          {/* Üstten taşan dağınık komando saçı */}
          <rect x="7" y="3" width="10" height="3" fill="#1F1916" />
          <rect x="9" y="3" width="4" height="1" fill="#382D28" />
          <rect x="14" y="4" width="2" height="1" fill="#382D28" />
          {/* Alnı saran parlak takım rengi bandana */}
          <rect x="6" y="6" width="12" height="2" fill={accent} />
          <rect x="7" y="6" width="10" height="1" fill={accentHi} />
          <rect x="6" y="7" width="12" height="1" fill={accentDark} />
          {/* Arkadan/sağdan sarkan 2 adet bandana bağcığı */}
          <rect x="18" y="7" width="2" height="1" fill={accent} />
          <rect x="19" y="8" width="2" height="2" fill={accent} />
          <rect x="20" y="10" width="2" height="2" fill={accentDark} />
          <rect x="18" y="9" width="1" height="3" fill={accentHi} />
          {/* Sert çatık komando kaşları */}
          <rect x="8" y="8" width="3" height="1" fill="#1E1410" />
          <rect x="13" y="8" width="3" height="1" fill="#1E1410" />
        </>
      )}

      {operatorId === 'sahin' && (
        <>
          {/* Hafif yana yatık 3D taktik bere + takım şeridi + metalik rozet */}
          <rect x="7" y="2" width="11" height="2" fill={beretTop} />
          <rect x="6" y="3" width="13" height="3" fill={beretBody} />
          <rect x="8" y="3" width="8" height="1" fill={beretHi} />
          <rect x="18" y="4" width="1" height="3" fill={beretDroop} />
          {/* Bere şeridi ve metalik rozet */}
          <rect x="6" y="6" width="12" height="1" fill={accent} />
          <rect x="9" y="4" width="2" height="2" fill="#FBBF24" />
          <rect x="10" y="4" width="1" height="1" fill="#FEF08A" />
          {/* Gür koyu kahve piksel bıyık ve sakal */}
          <rect x="7" y="11" width="10" height="3" fill="#3A2C22" />
          <rect x="8" y="11" width="8" height="1" fill="#524034" />
          <rect x="9" y="12" width="6" height="1" fill="#2B2018" />
          <rect x="8" y="14" width="8" height="2" fill="#3A2C22" />
          <rect x="9" y="14" width="6" height="1" fill="#524034" />
          <rect x="10" y="15" width="4" height="1" fill="#2B2018" />
        </>
      )}
    </svg>
  );
}

export function RankChevronGlyph({
  width = 28,
  height = 32,
  className,
}: {
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 28 32"
      fill="none"
      className={className ? `rank-chevron-glyph ${className}` : 'rank-chevron-glyph'}
      aria-hidden="true"
    >
      {/* Arka koyu kalkan */}
      <path
        d="M3 3h22v17.5L14 29 3 20.5V3Z"
        fill="#141923"
        stroke="rgba(226,232,240,0.22)"
        strokeWidth="1.2"
      />
      {/* 1. üst çelik şerit */}
      <path
        d="M6.5 7.5 14 12.2l7.5-4.7v3.2L14 15.4l-7.5-4.7V7.5Z"
        fill="#E2E8F0"
      />
      {/* 2. orta çelik şerit */}
      <path
        d="M6.5 13 14 17.7l7.5-4.7v3.2L14 20.9l-7.5-4.7V13Z"
        fill="#B6C2D2"
      />
      {/* 3. alt çelik şerit */}
      <path
        d="M6.5 18.5 14 23.2l7.5-4.7v3.2L14 26.4l-7.5-4.7v-3.2Z"
        fill="#8796AB"
      />
    </svg>
  );
}
