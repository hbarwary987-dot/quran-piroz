import React from 'react';

interface OrnateCardBorderProps {
  ignited?: boolean;
  wide?: boolean;
}

const CORNER_ROTATIONS = [
  { key: 'tl', pos: 'top-[2px] left-[2px]', rotate: 'rotate(0)' },
  { key: 'tr', pos: 'top-[2px] right-[2px]', rotate: 'scale(-1, 1)' },
  { key: 'bl', pos: 'bottom-[2px] left-[2px]', rotate: 'scale(1, -1)' },
  { key: 'br', pos: 'bottom-[2px] right-[2px]', rotate: 'scale(-1, -1)' },
] as const;

/**
 * High-Jewelry Emerald Crystal, 24K Gold, White Porcelain, Baguette Diamond & Pearl
 * Frame for all bottom topic cards — echoing the user's emerald-cut pavilion motif
 * strictly along the outermost perimeter so photos and text remain completely clear.
 */
export const OrnateCardBorder: React.FC<OrnateCardBorderProps> = React.memo(
  ({ ignited = false, wide = false }) => {
    const innerRadius = wide ? 'rounded-[17px]' : 'rounded-[15px]';
    const midRadius = wide ? 'rounded-[19px]' : 'rounded-[17px]';
    const gemCount = wide ? 9 : 5;

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-30 rounded-[inherit] overflow-hidden transition-opacity duration-200 ${
          ignited ? 'opacity-100' : 'opacity-95 group-hover:opacity-100'
        }`}
      >
        {/* Silky Diagonal Liquid-Gold Sunlight Sweep on Hover */}
        <span className="ornate-sheen-layer absolute inset-0" />

        {/* Tier 1: Outer Faceted Emerald-Crystal Recessed Channel */}
        <span
          className={`absolute inset-[2px] ${midRadius} border-[1.5px] transition-colors duration-200 ${
            ignited
              ? 'border-[#3ee6a2]/75 shadow-[inset_0_0_8px_rgba(32,188,126,0.38)]'
              : 'border-[#1d9868]/60 group-hover:border-[#36d496]/78'
          }`}
        />

        {/* Tier 2: Luminous White-Porcelain & 24K Gold Fine Inner Lip */}
        <span
          className={`absolute inset-[4.5px] ${innerRadius} border transition-colors duration-200 ${
            ignited
              ? 'border-[#fff7dc]/82 shadow-[0_0_0_0.5px_rgba(240,202,112,0.55)]'
              : 'border-[#faf4e4]/44 group-hover:border-[#fff4d0]/68'
          }`}
        />

        {/* Top & Bottom Continuous Micro-Pavé Diamond + 24K Gold Highlight Rails */}
        <span
          className="absolute inset-x-7 top-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(250,224,148,0.52) 15%, rgba(255,255,250,0.98) 50%, rgba(250,224,148,0.52) 85%, transparent 100%)',
          }}
        />
        <span
          className="absolute inset-x-7 bottom-0 h-[1.5px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(242,208,128,0.4) 20%, rgba(255,248,224,0.88) 50%, rgba(242,208,128,0.4) 80%, transparent 100%)',
          }}
        />

        {wide && (
          <>
            {/* Top Center Cardinal Emerald-Cut Gem Clasp Flanked by White Pearls & Pavé Diamonds */}
            <span className="absolute top-[0.5px] left-1/2 -translate-x-1/2 flex items-center gap-[3px]">
              {Array.from({ length: gemCount }).map((_, idx) => (
                <span
                  key={`td-l-${idx}`}
                  className="w-[2.5px] h-[2.5px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/80 shadow-[0_0_2px_rgba(255,255,255,0.9)]"
                />
              ))}
              {/* Flanking White Pearl Bead */}
              <span className="w-[4px] h-[4px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.65px] ring-[#e4c36a]" />
              {/* Rectangular Emerald-Cut Cardinal Gemstone in Raised 24K Gold Bezel */}
              <span className="inline-flex items-center justify-center w-[14px] h-[8.5px] rounded-[2px] p-[1px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                <span className="w-full h-full rounded-[1px] bg-[linear-gradient(135deg,#7ef6be_0%,#129660_42%,#04452b_100%)] border border-[#d6ffeb]/65 shadow-[inset_0_0.5px_0.5px_rgba(255,255,255,0.68)]" />
              </span>
              {/* Flanking White Pearl Bead */}
              <span className="w-[4px] h-[4px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.65px] ring-[#e4c36a]" />
              {Array.from({ length: gemCount }).map((_, idx) => (
                <span
                  key={`td-r-${idx}`}
                  className="w-[2.5px] h-[2.5px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/80 shadow-[0_0_2px_rgba(255,255,255,0.9)]"
                />
              ))}
            </span>

            {/* Bottom Center Cardinal Emerald-Cut Gem Clasp Flanked by Pearls */}
            <span className="absolute bottom-[0.5px] left-1/2 -translate-x-1/2 flex items-center gap-[3px]">
              <span className="w-[3px] h-[3px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/75" />
              <span className="w-[3.5px] h-[3.5px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.6px] ring-[#e4c36a]" />
              <span className="inline-flex items-center justify-center w-[12px] h-[7px] rounded-[1.5px] p-[0.8px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
                <span className="w-full h-full rounded-[0.8px] bg-[linear-gradient(135deg,#7ef6be_0%,#129660_42%,#04452b_100%)] border border-[#d6ffeb]/60" />
              </span>
              <span className="w-[3.5px] h-[3.5px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.6px] ring-[#e4c36a]" />
              <span className="w-[3px] h-[3px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/75" />
            </span>

            {/* Left & Right Midpoint Emerald-Cut Cabochons With Flanking Baguette Diamonds */}
            <span className="absolute top-1/2 left-[0.5px] -translate-y-1/2 flex flex-col items-center gap-[2.5px]">
              <span className="w-[2.5px] h-[5px] rounded-[0.6px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.5px] ring-[#d8b45c]/80" />
              <span className="inline-flex items-center justify-center w-[7.5px] h-[12px] rounded-[1.5px] p-[0.9px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
                <span className="w-full h-full rounded-[0.8px] bg-[linear-gradient(135deg,#7ef6be_0%,#129660_42%,#04452b_100%)] border border-[#d6ffeb]/60" />
              </span>
              <span className="w-[2.5px] h-[5px] rounded-[0.6px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.5px] ring-[#d8b45c]/80" />
            </span>
            <span className="absolute top-1/2 right-[0.5px] -translate-y-1/2 flex flex-col items-center gap-[2.5px]">
              <span className="w-[2.5px] h-[5px] rounded-[0.6px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.5px] ring-[#d8b45c]/80" />
              <span className="inline-flex items-center justify-center w-[7.5px] h-[12px] rounded-[1.5px] p-[0.9px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
                <span className="w-full h-full rounded-[0.8px] bg-[linear-gradient(135deg,#7ef6be_0%,#129660_42%,#04452b_100%)] border border-[#d6ffeb]/60" />
              </span>
              <span className="w-[2.5px] h-[5px] rounded-[0.6px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.5px] ring-[#d8b45c]/80" />
            </span>
          </>
        )}

        {/* 4 Geometric Gold Filigree Star Corners With Emerald Facet & Pearl Studs */}
        {CORNER_ROTATIONS.map((c) => (
          <svg
            key={c.key}
            viewBox="0 0 28 28"
            className={`absolute ${c.pos} ${wide ? 'w-7 h-7' : 'w-6 h-6'} opacity-95`}
            style={{ transform: c.rotate }}
            fill="none"
          >
            {/* Outer L-bevel stepped emerald-gold filigree corner */}
            <path
              d="M2 24 V11 C2 6.03 6.03 2 11 2 H24"
              stroke="#fff0be"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M5.5 18 V12 C5.5 8.41 8.41 5.5 12 5.5 H18"
              stroke="#32c98d"
              strokeWidth="0.95"
              strokeOpacity="0.88"
            />
            {/* Geometric star lattice corner lines */}
            <path d="M5.5 11.5 L11.5 5.5 M5.5 5.5 L11.5 11.5" stroke="#d8b45c" strokeWidth="0.65" strokeOpacity="0.85" />
            {/* Corner square emerald gem in gold bezel */}
            <rect
              x="6.2"
              y="6.2"
              width="4.4"
              height="4.4"
              rx="0.8"
              fill="#129660"
              stroke="#fff3c4"
              strokeWidth="0.7"
            />
            {/* Pearl terminal studs */}
            <circle cx="24" cy="2" r="1.4" fill="#fbf8f0" stroke="#c89e3c" strokeWidth="0.55" />
            <circle cx="2" cy="24" r="1.4" fill="#fbf8f0" stroke="#c89e3c" strokeWidth="0.55" />
          </svg>
        ))}

        {/* Domed Sapphire-Crystal Upper-Left Specular Wash */}
        <span
          className="absolute inset-0 rounded-[inherit]"
          style={{
            background:
              'linear-gradient(144deg, rgba(255,254,248,0.085) 0%, rgba(255,254,248,0.02) 26%, transparent 50%)',
          }}
        />
      </div>
    );
  }
);

OrnateCardBorder.displayName = 'OrnateCardBorder';
