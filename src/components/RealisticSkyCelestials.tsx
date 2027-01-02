import React from 'react';
import { MoonPhaseInfo, RealisticSkyState } from '../services/prayerApi';

interface RealisticMoonProps {
  moon: MoonPhaseInfo;
  skyOpacity: number;
  isDaytime?: boolean;
  className?: string;
}

/**
 * Advanced astronomical lunar phase renderer.
 * - Pure crescent (Hilal): renders ONLY the sharp glowing lit crescent with zero
 *   dark circle, outline, or earthshine backing sphere behind it.
 * - Full moon: crisp silver-pearl disc with delicate telescope-grade maria plains,
 *   soft limb darkening, and proportional atmospheric moonlight corona.
 * - New moon (محاق): completely invisible (renders null).
 */
export const RealisticMoon: React.FC<RealisticMoonProps> = ({
  moon,
  skyOpacity,
  isDaytime = false,
  className = '',
}) => {
  if (!moon.isVisible || skyOpacity <= 0.02) return null;

  const r = 20;
  const cx = 28;
  const cy = 28;
  const k = Math.cos(2 * Math.PI * moon.phase); // +1 new, 0 quarter, -1 full
  const rx = Math.abs(k) * r;
  const isFullDisc = moon.illumination >= 0.985;
  const isCrescent = moon.illumination < 0.44;

  // Natural astronomical sky tilt: sunlit belly faces downward toward the horizon sun
  // (waxing crescent bows down-right like 'ر'; waning crescent bows down-left toward dawn)
  const tiltFactor = Math.max(0, 1 - moon.illumination * 0.92);
  const tiltDeg = moon.isWaxing ? 24 * tiltFactor : -24 * tiltFactor;

  // Exact SVG terminator path (Y down: right side lit when waxing, left side lit when waning)
  let litPath = '';
  let outerArcPath = '';
  if (!isFullDisc) {
    if (moon.isWaxing) {
      const innerSweep = k > 0 ? 0 : 1; // crescent bows right (0), gibbous bows left (1)
      litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(3)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
      outerArcPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r}`;
    } else {
      const innerSweep = k < 0 ? 0 : 1; // gibbous bows right (0), crescent bows left (1)
      litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx.toFixed(3)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
      outerArcPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r}`;
    }
  }

  // Subtle silver-blue atmospheric glow centered softly on the lit lunar limb
  const haloOffsetPct = isFullDisc ? 50 : moon.isWaxing ? 58 : 42;
  const haloSize = isCrescent ? 46 : Math.round(52 + moon.illumination * 18);
  const haloAlpha = Math.min(0.45, skyOpacity * (isCrescent ? 0.28 : 0.2 + moon.illumination * 0.26));

  // Gradient center nudged slightly toward the lit limb for convincing spherical falloff
  const gradCx = isFullDisc ? '44%' : moon.isWaxing ? '78%' : '22%';
  const mariaOpacity = isDaytime ? 0.08 : isCrescent ? 0.09 : 0.2;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative flex items-center justify-center ${className}`}
      style={{
        opacity: skyOpacity,
        transform: `rotate(${tiltDeg.toFixed(1)}deg)`,
      }}
    >
      {/* Atmospheric moonlight corona centered strictly on the moon (never displaced by animation transforms) */}
      {!isDaytime && (
        <span
          className="pointer-events-none absolute rounded-full"
          style={{
            left: `${haloOffsetPct}%`,
            top: '50%',
            width: `${haloSize}px`,
            height: `${haloSize}px`,
            transform: 'translate(-50%, -50%)',
            opacity: haloAlpha,
            background:
              'radial-gradient(circle, rgba(235,244,255,0.52) 0%, rgba(186,214,248,0.16) 44%, transparent 72%)',
          }}
        />
      )}

      <svg
        viewBox="0 0 56 56"
        className={`relative w-12 h-12 sm:w-14 sm:h-14 ${
          isDaytime
            ? ''
            : isCrescent
            ? 'drop-shadow-[0_0_7px_rgba(255,247,214,0.78)]'
            : 'drop-shadow-[0_0_10px_rgba(255,249,224,0.58)]'
        }`}
        fill="none"
      >
        <defs>
          <radialGradient id="advMoonNightGrad" cx={gradCx} cy="40%" r="74%">
            <stop offset="0%" stopColor="#fffef8" />
            <stop offset="38%" stopColor="#f8f2de" />
            <stop offset="72%" stopColor="#e4dbc0" />
            <stop offset="93%" stopColor="#c7bea3" />
            <stop offset="100%" stopColor="#9e9680" />
          </radialGradient>
          <radialGradient id="advMoonDayGrad" cx={gradCx} cy="40%" r="72%">
            <stop offset="0%" stopColor="#f9fcff" stopOpacity="0.96" />
            <stop offset="68%" stopColor="#e4ecf5" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#cedbe9" stopOpacity="0.6" />
          </radialGradient>
          {/* Terminator softening gradient so shadow edge transitions organically */}
          <linearGradient
            id="advMoonLimbShade"
            x1={moon.isWaxing ? '1' : '0'}
            y1="0"
            x2={moon.isWaxing ? '0' : '1'}
            y2="0"
          >
            <stop offset="0%" stopColor="#fffdf2" stopOpacity="0.18" />
            <stop offset="58%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#0b1526" stopOpacity={isDaytime ? '0.06' : '0.28'} />
          </linearGradient>
          <clipPath id="advMoonLitClip">
            {isFullDisc ? (
              <circle cx={cx} cy={cy} r={r} />
            ) : (
              <path d={litPath} />
            )}
          </clipPath>
        </defs>

        {/* ONLY the illuminated lunar shape is drawn — zero backing sphere behind crescents */}
        <g clipPath="url(#advMoonLitClip)">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={isDaytime ? 'url(#advMoonDayGrad)' : 'url(#advMoonNightGrad)'}
          />

          {/* Telescope-inspired lunar maria plains (subtle basaltic regions) */}
          <ellipse cx="21" cy="21" rx="7.2" ry="5.1" fill="#8b8575" fillOpacity={mariaOpacity} transform="rotate(-18 21 21)" />
          <ellipse cx="33" cy="19" rx="5.2" ry="4.1" fill="#857f6f" fillOpacity={mariaOpacity * 0.9} transform="rotate(14 33 19)" />
          <ellipse cx="35" cy="28" rx="4.6" ry="3.2" fill="#8e8877" fillOpacity={mariaOpacity * 0.85} transform="rotate(-8 35 28)" />
          <ellipse cx="28" cy="34" rx="6.4" ry="4.3" fill="#8c8676" fillOpacity={mariaOpacity * 0.88} transform="rotate(12 28 34)" />
          <ellipse cx="18" cy="33" rx="4.1" ry="2.9" fill="#928c7b" fillOpacity={mariaOpacity * 0.7} />
          <ellipse cx="40" cy="22" rx="2.6" ry="2.1" fill="#7f796a" fillOpacity={mariaOpacity * 0.82} />

          {/* Delicate bright highland craters for authentic depth on gibbous/full phases */}
          {!isCrescent && (
            <>
              <circle cx="25" cy="40" r="1.5" fill="#fffdf6" fillOpacity={isDaytime ? '0.16' : '0.34'} />
              <circle cx="25" cy="40" r="3.4" fill="none" stroke="#fffdf4" strokeOpacity={isDaytime ? '0.06' : '0.12'} strokeWidth="0.6" strokeDasharray="1.5 1.8" />
              <circle cx="20" cy="28" r="1.0" fill="#fffef8" fillOpacity={isDaytime ? '0.12' : '0.26'} />
              <circle cx="33" cy="36" r="0.9" fill="#fffdf6" fillOpacity={isDaytime ? '0.1' : '0.22'} />
            </>
          )}

          {/* Soft directional shading toward the terminator */}
          {!isFullDisc && (
            <circle cx={cx} cy={cy} r={r} fill="url(#advMoonLimbShade)" />
          )}
        </g>

        {/* Razor-thin bright sunlit rim stroke strictly on the illuminated outer arc */}
        {isFullDisc ? (
          <circle
            cx={cx}
            cy={cy}
            r={r - 0.25}
            stroke="#fffdf2"
            strokeOpacity={isDaytime ? '0.22' : '0.42'}
            strokeWidth="0.7"
          />
        ) : (
          <path
            d={outerArcPath}
            stroke="#fffdf2"
            strokeOpacity={isDaytime ? '0.28' : '0.68'}
            strokeWidth="0.75"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
};

interface RealisticSunProps {
  stage: RealisticSkyState['stage'];
  opacity: number;
  x: number;
  y: number;
  className?: string;
}

/**
 * Physical solar disc moving along the daily prayer-time arc from sunrise
 * (east horizon) through midday zenith to sunset (west horizon).
 */
export const RealisticSun: React.FC<RealisticSunProps> = React.memo(({
  stage,
  opacity,
  x,
  y,
  className = '',
}) => {
  if (opacity <= 0.02) return null;

  const isHorizon = stage === 'sunrise' || stage === 'sunset' || stage === 'dawn';
  const isSunset = stage === 'sunset';

  const coreColor = isSunset
    ? 'radial-gradient(circle, #fff8de 0%, #ffc968 42%, #ea580c 84%, transparent 100%)'
    : isHorizon
    ? 'radial-gradient(circle, #fffef0 0%, #ffe6a3 46%, #f59e0b 86%, transparent 100%)'
    : 'radial-gradient(circle, #ffffff 0%, #fffbe6 52%, #fde68a 82%, transparent 100%)';

  const haloColor = isSunset
    ? 'radial-gradient(circle, rgba(251,146,60,0.68) 0%, rgba(220,38,38,0.22) 44%, transparent 74%)'
    : isHorizon
    ? 'radial-gradient(circle, rgba(253,210,120,0.66) 0%, rgba(245,158,11,0.22) 46%, transparent 74%)'
    : 'radial-gradient(circle, rgba(255,252,230,0.5) 0%, rgba(253,230,138,0.14) 48%, transparent 74%)';

  return (
    <div
      aria-hidden="true"
      style={{
        left: `${x.toFixed(2)}%`,
        top: `${y.toFixed(2)}%`,
        opacity,
      }}
      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-700 ${className}`}
    >
      {/* Wide atmospheric horizontal scatter band when sun sits near the distant skyline horizon */}
      {isHorizon && (
        <span
          className="absolute w-56 h-10 sm:w-64 sm:h-12 rounded-full blur-[2px]"
          style={{
            background: isSunset
              ? 'radial-gradient(ellipse, rgba(255,190,104,0.44) 0%, rgba(234,88,12,0.2) 46%, transparent 78%)'
              : 'radial-gradient(ellipse, rgba(255,222,148,0.42) 0%, rgba(245,158,11,0.18) 46%, transparent 78%)',
          }}
        />
      )}
      <span
        className={`rounded-full ${isHorizon ? 'w-36 h-36 sm:w-44 sm:h-44' : 'w-28 h-28 sm:w-32 sm:h-32'}`}
        style={{ background: haloColor }}
      />
      <span
        className={`absolute rounded-full ${isHorizon ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-8 h-8 sm:w-9 sm:h-9'} shadow-[0_0_26px_rgba(255,238,176,0.92)]`}
        style={{
          background: coreColor,
          transform: isHorizon ? 'scale(1.08, 0.92)' : undefined,
        }}
      />
    </div>
  );
});

RealisticSun.displayName = 'RealisticSun';
