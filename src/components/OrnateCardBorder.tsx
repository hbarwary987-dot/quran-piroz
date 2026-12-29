import React from 'react';

interface OrnateCardBorderProps {
  ignited?: boolean;
  wide?: boolean;
}

/**
 * Pure Machined Solid-Gold & Domed Sapphire Glass Rim — Zero Engraving.
 * Physical light reflections along top, left, right, and bottom edges create
 * the illusion of a solid gold watch bezel inlaid with emerald lacquer & sapphire glass.
 */
export const OrnateCardBorder: React.FC<OrnateCardBorderProps> = React.memo(
  ({ ignited = false, wide = false }) => {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-30 rounded-[inherit] overflow-hidden transition-opacity duration-200 ${
          ignited ? 'opacity-100' : 'opacity-92 group-hover:opacity-100'
        }`}
      >
        {/* Silky Diagonal Liquid-Gold Sunlight Sweep on Hover */}
        <span className="ornate-sheen-layer absolute inset-0" />

        {/* Primary Top Satin White-Gold Bevel Flare */}
        <span
          className="absolute inset-x-4 top-0 h-[1.5px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(240,208,136,0.46) 14%, rgba(255,255,248,0.98) 50%, rgba(240,208,136,0.46) 86%, transparent 100%)',
          }}
        />

        {/* Vertical Brushed-Gold Left & Right Side Edge Reflections */}
        <span
          className="absolute top-5 left-0 w-px h-2/3"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,252,236,0.68) 0%, rgba(232,196,118,0.28) 48%, transparent 100%)',
          }}
        />
        <span
          className="absolute top-5 right-0 w-px h-2/3"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,252,236,0.52) 0%, rgba(232,196,118,0.22) 48%, transparent 100%)',
          }}
        />

        {/* Bottom Warm Champagne Bounce Reflection */}
        <span
          className="absolute inset-x-8 bottom-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(228,194,120,0.28) 22%, rgba(255,244,204,0.82) 50%, rgba(228,194,120,0.28) 78%, transparent 100%)',
          }}
        />

        {/* Recessed Optical Sapphire Inner Chamfer */}
        <span
          className={`absolute inset-[2.5px] ${
            wide ? 'rounded-[19px]' : 'rounded-[17px]'
          } border transition-colors duration-200 ${
            ignited
              ? 'border-[#fff6d6]/48'
              : 'border-[#f7e2aa]/18 group-hover:border-[#fceab8]/36'
          }`}
        />

        {/* Domed Sapphire Upper-Left Crystal Wash */}
        <span
          className="absolute inset-0 rounded-[inherit]"
          style={{
            background:
              'linear-gradient(144deg, rgba(255,254,248,0.095) 0%, rgba(255,254,248,0.025) 26%, transparent 50%)',
          }}
        />
      </div>
    );
  }
);

OrnateCardBorder.displayName = 'OrnateCardBorder';
