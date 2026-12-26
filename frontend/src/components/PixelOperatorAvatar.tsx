/**
 * DESIGN_SYSTEM.md §2.10 C — 16×16 pixel-art operatör avatarı ve
 * 3 kademeli çelik rütbe şeridi (v1.2.0 OYUNCU KİMLİĞİ kartı).
 */
export function PixelOperatorAvatar({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `pixel-operator-avatar ${className}` : 'pixel-operator-avatar'}
      aria-hidden="true"
    >
      {/* Koyu karbon arka plan */}
      <rect x="0" y="0" width="16" height="16" fill="#0B0E14" />
      <rect x="1" y="1" width="14" height="14" fill="#131924" />
      {/* Taktik kask */}
      <rect x="4" y="1" width="8" height="2" fill="#3B4248" />
      <rect x="3" y="2" width="10" height="3" fill="#2B3136" />
      <rect x="5" y="2" width="5" height="1" fill="#5B656E" />
      <rect x="3" y="4" width="10" height="1" fill="#181C20" />
      {/* Kask vizör / NVG tutucu */}
      <rect x="6" y="3" width="4" height="1" fill="#475569" />
      {/* Yüz ve kaşlar */}
      <rect x="4" y="5" width="8" height="5" fill="#E3A373" />
      <rect x="4" y="5" width="1" height="5" fill="#BA7B4F" />
      <rect x="11" y="5" width="1" height="4" fill="#BA7B4F" />
      <rect x="5" y="6" width="2" height="1" fill="#2A1D17" />
      <rect x="9" y="6" width="2" height="1" fill="#2A1D17" />
      <rect x="5" y="7" width="2" height="1" fill="#120E0E" />
      <rect x="9" y="7" width="2" height="1" fill="#120E0E" />
      <rect x="7" y="8" width="2" height="1" fill="#C78355" />
      <rect x="6" y="9" width="4" height="1" fill="#9E623D" />
      {/* Kulaklık mikrofonu */}
      <rect x="11" y="7" width="2" height="2" fill="#1F242B" />
      <rect x="10" y="9" width="2" height="1" fill="#1F242B" />
      {/* Taktik yaka ve zırhlı yelek */}
      <rect x="3" y="10" width="10" height="5" fill="#344032" />
      <rect x="2" y="11" width="2" height="4" fill="#2A332A" />
      <rect x="12" y="11" width="2" height="4" fill="#2A332A" />
      <rect x="5" y="10" width="6" height="5" fill="#465441" />
      <rect x="6" y="11" width="4" height="3" fill="#262E25" />
      {/* Kırmızı taktik omuz şeridi */}
      <rect x="12" y="12" width="1" height="2" fill="#DA463E" />
      {/* Yelek tokaları */}
      <rect x="5" y="12" width="1" height="2" fill="#64748B" />
      <rect x="10" y="12" width="1" height="2" fill="#64748B" />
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
