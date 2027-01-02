import React from 'react';

const HERO_CORNERS = [
  { key: 'tl', pos: 'top-[2px] left-[2px]', transform: 'rotate(0)' },
  { key: 'tr', pos: 'top-[2px] right-[2px]', transform: 'scale(-1, 1)' },
  { key: 'bl', pos: 'bottom-[2px] left-[2px]', transform: 'scale(1, -1)' },
  { key: 'br', pos: 'bottom-[2px] right-[2px]', transform: 'scale(-1, -1)' },
] as const;

const PAVE_COUNT = 10;

/**
 * Grand High-Jewelry Emerald Crystal, 24K Gold, White Porcelain, Pavé & Baguette
 * Diamond, and Pearl Perimeter Frame strictly hugging the outer rim of the main
 * Hero card so the Masjid an-Nabawi sanctuary photograph stays 100% unobstructed.
 */
export const HeroOrnateBorder: React.FC = React.memo(() => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 rounded-[26px] overflow-hidden"
    >
      {/* Subtle animated liquid-gold glint strictly masked to the outer metallic frame */}
      <span className="hero-border-sheen absolute inset-0 rounded-[26px]" />

      {/* Tier 1: Outer Faceted Emerald-Crystal Recessed Channel */}
      <span className="absolute inset-[2.5px] rounded-[23px] border-[1.75px] border-[#22a872]/68 shadow-[inset_0_0_10px_rgba(24,168,112,0.3)]" />

      {/* Tier 2: Crisp White-Porcelain & 24K Gold Fine Inner Lip */}
      <span className="absolute inset-[5.5px] rounded-[20px] border border-[#faf4e4]/52 shadow-[0_0_0_0.5px_rgba(240,202,112,0.5)]" />

      {/* Top & Bottom Satin White-Gold Bevel Highlight Rails */}
      <span
        className="absolute inset-x-10 top-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(250,224,148,0.56) 16%, rgba(255,255,250,0.98) 50%, rgba(250,224,148,0.56) 84%, transparent 100%)',
        }}
      />
      <span
        className="absolute inset-x-10 bottom-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(242,208,128,0.48) 18%, rgba(255,248,224,0.92) 50%, rgba(242,208,128,0.48) 82%, transparent 100%)',
        }}
      />

      {/* Top Cardinal Emerald-Cut Clasp With Flanking Pearls & Micro-Pavé Diamonds */}
      <span className="absolute top-[1px] left-1/2 -translate-x-1/2 flex items-center gap-[3.5px]">
        {Array.from({ length: PAVE_COUNT }).map((_, idx) => (
          <span
            key={`h-td-l-${idx}`}
            className="w-[3px] h-[3px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.55px] ring-[#d8b45c]/85 shadow-[0_0_2.5px_rgba(255,255,255,0.92)]"
          />
        ))}
        <span className="w-[4.5px] h-[4.5px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.7px] ring-[#e4c36a]" />
        <span className="inline-flex items-center justify-center w-[16px] h-[9.5px] rounded-[2px] p-[1.1px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1.5px_5px_rgba(0,0,0,0.82)]">
          <span className="w-full h-full rounded-[1px] bg-[linear-gradient(135deg,#82f8c2_0%,#129660_44%,#04452b_100%)] border border-[#dcffef]/70 shadow-[inset_0_0.5px_0.8px_rgba(255,255,255,0.72)]" />
        </span>
        <span className="w-[4.5px] h-[4.5px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.7px] ring-[#e4c36a]" />
        {Array.from({ length: PAVE_COUNT }).map((_, idx) => (
          <span
            key={`h-td-r-${idx}`}
            className="w-[3px] h-[3px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.55px] ring-[#d8b45c]/85 shadow-[0_0_2.5px_rgba(255,255,255,0.92)]"
          />
        ))}
      </span>

      {/* Bottom Cardinal Emerald-Cut Clasp With Flanking Pearls & Micro-Pavé Diamonds */}
      <span className="absolute bottom-[1px] left-1/2 -translate-x-1/2 flex items-center gap-[3.5px]">
        {Array.from({ length: 6 }).map((_, idx) => (
          <span
            key={`h-bd-l-${idx}`}
            className="w-[2.6px] h-[2.6px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/80"
          />
        ))}
        <span className="w-[4px] h-[4px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.65px] ring-[#e4c36a]" />
        <span className="inline-flex items-center justify-center w-[14px] h-[8px] rounded-[2px] p-[1px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
          <span className="w-full h-full rounded-[1px] bg-[linear-gradient(135deg,#82f8c2_0%,#129660_44%,#04452b_100%)] border border-[#dcffef]/65" />
        </span>
        <span className="w-[4px] h-[4px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f2ece0_62%,#b8ad9c_100%)] ring-[0.65px] ring-[#e4c36a]" />
        {Array.from({ length: 6 }).map((_, idx) => (
          <span
            key={`h-bd-r-${idx}`}
            className="w-[2.6px] h-[2.6px] rounded-full bg-gradient-to-br from-white via-[#e6eef6] to-[#98a8b8] ring-[0.5px] ring-[#d8b45c]/80"
          />
        ))}
      </span>

      {/* Left & Right Cardinal Emerald-Cut Cabochons With Flanking Baguette Diamonds */}
      {(['left-[1px]', 'right-[1px]'] as const).map((side) => (
        <span
          key={side}
          className={`absolute top-1/2 ${side} -translate-y-1/2 flex flex-col items-center gap-[3px]`}
        >
          <span className="w-[3px] h-[7px] rounded-[0.8px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.55px] ring-[#d8b45c]/85" />
          <span className="w-[3px] h-[6px] rounded-[0.8px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.55px] ring-[#d8b45c]/85" />
          <span className="inline-flex items-center justify-center w-[9px] h-[15px] rounded-[2px] p-[1px] bg-gradient-to-br from-[#fff3c4] via-[#d8b45c] to-[#87631b] shadow-[0_1.5px_5px_rgba(0,0,0,0.8)]">
            <span className="w-full h-full rounded-[1px] bg-[linear-gradient(135deg,#82f8c2_0%,#129660_44%,#04452b_100%)] border border-[#dcffef]/65" />
          </span>
          <span className="w-[3px] h-[6px] rounded-[0.8px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.55px] ring-[#d8b45c]/85" />
          <span className="w-[3px] h-[7px] rounded-[0.8px] bg-[linear-gradient(180deg,#ffffff_0%,#dce7f2_55%,#a6b6c6_100%)] ring-[0.55px] ring-[#d8b45c]/85" />
        </span>
      ))}

      {/* 4 Royal Geometric Star-Filigree Corners With Square Emerald Gems & Pearl Studs */}
      {HERO_CORNERS.map((c) => (
        <svg
          key={c.key}
          viewBox="0 0 36 36"
          className={`absolute ${c.pos} w-9 h-9 opacity-98`}
          style={{ transform: c.transform }}
          fill="none"
        >
          <path
            d="M2.5 31 V13.5 C2.5 7.42 7.42 2.5 13.5 2.5 H31"
            stroke="#fff2c2"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M6.5 24 V14 C6.5 9.86 9.86 6.5 14 6.5 H24"
            stroke="#36d496"
            strokeWidth="1.05"
            strokeOpacity="0.92"
          />
          {/* Octagram star lattice filigree */}
          <path
            d="M6.8 14.5 L14.5 6.8 M6.8 6.8 L14.5 14.5"
            stroke="#e0bc64"
            strokeWidth="0.75"
            strokeOpacity="0.9"
          />
          {/* Square faceted emerald gem inside raised gold bezel */}
          <rect
            x="7.6"
            y="7.6"
            width="5.8"
            height="5.8"
            rx="1"
            fill="#129660"
            stroke="#fff3c4"
            strokeWidth="0.85"
          />
          <rect x="8.8" y="8.8" width="2" height="2" rx="0.4" fill="#9ffbd2" fillOpacity="0.58" />
          {/* Pearl terminal studs */}
          <circle cx="31" cy="2.5" r="1.7" fill="#fbf8f0" stroke="#c89e3c" strokeWidth="0.65" />
          <circle cx="2.5" cy="31" r="1.7" fill="#fbf8f0" stroke="#c89e3c" strokeWidth="0.65" />
        </svg>
      ))}
    </div>
  );
});

HeroOrnateBorder.displayName = 'HeroOrnateBorder';
