import React from 'react';
import { MoonPhaseInfo, RealisticSkyState } from '../services/prayerApi';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';

const eidMihrabImg = '/app-assets/images/hero_eid_mihrab_1798288495080.jpg';

const RAMADAN_MIHRAB_IMG = '/assets/aistudio/1797693397800_98880ae6.jpg';

interface SeasonalMihrabHeroProps {
  theme: 'ramadan' | 'eid';
  realisticSky: RealisticSkyState;
  moonPhaseInfo: MoonPhaseInfo;
  crownLabel: string;
  alt: string;
}

/**
 * Clean 3:4 Ramadan & Eid Mihrab Hero driven by the single emerald-marble
 * Mihrab photograph with continuous realistic Day/Night lighting, arched
 * window-masked sky/sun/moon/stars, 3 glowing brass lanterns, and warm Quran aura.
 */
export const SeasonalMihrabHero: React.FC<SeasonalMihrabHeroProps> = React.memo(({
  theme,
  realisticSky,
  moonPhaseInfo,
  crownLabel,
  alt,
}) => {
  const isRamadan = theme === 'ramadan';
  const activeMihrabImg = isRamadan ? RAMADAN_MIHRAB_IMG : eidMihrabImg;
  const isDayMode = realisticSky.dayOpacity >= 0.52;
  const nightAmt = Math.max(0, Math.min(1, 1 - realisticSky.dayOpacity));

  // Smooth per-theme image color grading so Day feels luminous and Night stays crisp & readable
  const brightness = isRamadan
    ? 0.48 + realisticSky.dayOpacity * 0.5
    : 0.54 + realisticSky.dayOpacity * 0.52;
  const contrast = isRamadan
    ? 1.09 - realisticSky.dayOpacity * 0.05
    : 1.08 - realisticSky.dayOpacity * 0.03;
  const saturate = isRamadan
    ? 0.88 + realisticSky.dayOpacity * 0.16
    : 0.96 + realisticSky.dayOpacity * 0.16;

  // Distinct seasonal atmosphere accents
  const nightGlazeBg = isRamadan
    ? 'radial-gradient(ellipse 90% 80% at 50% 35%, rgba(11,36,54,0.44) 0%, rgba(4,20,30,0.72) 72%, rgba(2,12,18,0.82) 100%)'
    : 'radial-gradient(ellipse 90% 80% at 50% 35%, rgba(18,38,44,0.34) 0%, rgba(8,22,20,0.62) 72%, rgba(4,14,12,0.74) 100%)';

  const frameBorderClass = isRamadan
    ? 'sm:border-[#8ed8cc]/40'
    : 'sm:border-[#ffe599]/48';

  const bottomPlinthColor = isRamadan ? 'from-[#041718] via-[#041718]/44' : 'from-[#0b1912] via-[#0b1912]/44';

  const hangingLanterns = [
    { left: '15.2%', top: '8.4%', halo: 'w-24 h-28 sm:w-28 sm:h-32', core: 'w-6 h-9 sm:w-7 sm:h-10', delay: '-0.8s' },
    { left: '50%', top: '14.5%', halo: 'w-32 h-36 sm:w-40 sm:h-44', core: 'w-8 h-12 sm:w-9 sm:h-14', delay: '0s' },
    { left: '84.8%', top: '8.4%', halo: 'w-24 h-28 sm:w-28 sm:h-32', core: 'w-6 h-9 sm:w-7 sm:h-10', delay: '-1.9s' },
  ];

  // Window sky tint shifts organically from cool night -> warm peach sunrise -> bright day -> amber sunset
  const windowNightTint = isRamadan
    ? 'linear-gradient(180deg, rgba(6,18,44,0.88) 0%, rgba(10,30,62,0.74) 55%, rgba(16,42,66,0.52) 100%)'
    : 'linear-gradient(180deg, rgba(9,20,46,0.82) 0%, rgba(14,34,62,0.68) 55%, rgba(24,48,68,0.46) 100%)';

  return (
    <div className="relative w-full aspect-[3/4] max-h-[468px] sm:aspect-auto sm:max-h-none sm:h-[476px] lg:h-[520px] overflow-hidden bg-[#020a08]">
      {/* Desktop Wide Ambient Blurred Backdrop (Zero Harsh Black Bars) */}
      <img
        src={activeMihrabImg}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{
          filter: `brightness(${(brightness * 0.42).toFixed(3)}) saturate(${(saturate * 1.1).toFixed(3)})`,
        }}
        className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 blur-md select-none transition-opacity duration-700"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020c09]/92 via-transparent to-[#020c09]/92"
      />

      {/* Crisp Centered 3:4 Mihrab Portrait Frame (Edge-to-Edge Mobile, Gold/Teal Framed Desktop) */}
      <div
        className={`relative w-full h-full sm:w-auto sm:aspect-[3/4] sm:mx-auto sm:border-x ${frameBorderClass} sm:shadow-[0_0_64px_rgba(0,0,0,0.92)] overflow-hidden`}
      >
        {/* Base Single Mihrab Photograph With Continuous Realistic Day/Night Color Grading */}
        <img
          src={activeMihrabImg}
          alt={alt}
          decoding="async"
          referrerPolicy="no-referrer"
          style={{
            filter: `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)}) saturate(${saturate.toFixed(3)})${
              isRamadan && nightAmt > 0.25 ? ` hue-rotate(${(-6 * nightAmt).toFixed(1)}deg)` : ''
            }`,
          }}
          className="absolute inset-0 w-full h-full object-cover object-[50%_54%] select-none transition-[filter] duration-700"
        />

        {/* Nocturnal Ambient Glaze (Smoothly Darkens Walls & Marble At Dusk/Night Without Losing Detail) */}
        {nightAmt > 0.02 && (
          <div
            aria-hidden="true"
            style={{
              opacity: nightAmt * (isRamadan ? 0.72 : 0.62),
              background: nightGlazeBg,
            }}
            className="mix-blend-multiply pointer-events-none absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* Arched Window Mask: LEFT Window (Nocturnal Sky + Stars + Rising Sunrise Sun) */}
        <div
          aria-hidden="true"
          style={{
            left: '0%',
            top: '20%',
            width: '13.5%',
            height: '44%',
            borderRadius: '0 100% 0 0 / 0 36% 0 0',
          }}
          className="pointer-events-none absolute overflow-hidden"
        >
          {/* Deep Night Sky Tint Keeping Palm/Minaret Silhouettes Visible */}
          {nightAmt > 0.04 && (
            <div
              style={{ opacity: nightAmt, background: windowNightTint }}
              className="absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Warm Sunrise Glow Pouring Through Left Window */}
          {realisticSky.sunriseGlow > 0.02 && (
            <div
              style={{
                opacity: realisticSky.sunriseGlow,
                background:
                  'radial-gradient(ellipse at 35% 70%, rgba(255,220,142,0.82) 0%, rgba(251,146,60,0.46) 46%, transparent 82%)',
              }}
              className="mix-blend-screen absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Rising Sun Inside Left Arched Window During Dawn/Sunrise/Morning */}
          {(realisticSky.stage === 'dawn' || realisticSky.stage === 'sunrise') && (
            <div className="scale-[0.55] origin-center absolute inset-0">
              <RealisticSun
                stage={realisticSky.stage}
                opacity={Math.min(0.92, realisticSky.sunOpacity)}
                x={42}
                y={realisticSky.stage === 'dawn' ? 68 : 48}
              />
            </div>
          )}

          {/* Delicate Twinkling Stars Inside Left Window */}
          {realisticSky.starOpacity > 0.06 && (
            <div
              style={{ opacity: realisticSky.starOpacity }}
              className="absolute inset-0 transition-opacity duration-1000"
            >
              {[
                { left: '28%', top: '26%', size: 'w-1 h-1', delay: '0s' },
                { left: '62%', top: '34%', size: 'w-1 h-1', delay: '-1.4s' },
                { left: '42%', top: '48%', size: 'w-[3px] h-[3px]', delay: '-2.6s' },
                { left: '24%', top: '58%', size: 'w-[3px] h-[3px]', delay: '-0.7s' },
              ].map((st, idx) => (
                <span
                  key={idx}
                  style={{ left: st.left, top: st.top, animationDelay: st.delay }}
                  className={`prayer-star-twinkle absolute ${st.size} rounded-full bg-[#fffef5] shadow-[0_0_6px_rgba(255,248,214,0.92)]`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Arched Window Mask: RIGHT Window (Nocturnal Sky + Moon + Stars + Setting Sunset Sun) */}
        <div
          aria-hidden="true"
          style={{
            right: '0%',
            top: '20%',
            width: '13.5%',
            height: '44%',
            borderRadius: '100% 0 0 0 / 36% 0 0 0',
          }}
          className="pointer-events-none absolute overflow-hidden"
        >
          {/* Deep Night Sky Tint Keeping Palm/Minaret Silhouettes Visible */}
          {nightAmt > 0.04 && (
            <div
              style={{ opacity: nightAmt, background: windowNightTint }}
              className="absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Warm Amber-Crimson Sunset Glow Through Right Window */}
          {realisticSky.sunsetGlow > 0.02 && (
            <div
              style={{
                opacity: realisticSky.sunsetGlow,
                background:
                  'radial-gradient(ellipse at 65% 68%, rgba(255,198,108,0.84) 0%, rgba(234,88,12,0.48) 46%, rgba(153,27,76,0.22) 72%, transparent 90%)',
              }}
              className="mix-blend-screen absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Midday & Setting Sun Inside Right Arched Window */}
          {(realisticSky.stage === 'day' || realisticSky.stage === 'sunset') && (
            <div className="scale-[0.52] origin-center absolute inset-0">
              <RealisticSun
                stage={realisticSky.stage}
                opacity={Math.min(0.88, realisticSky.sunOpacity)}
                x={54}
                y={realisticSky.stage === 'day' ? 30 : 62}
              />
            </div>
          )}

          {/* Twinkling Stars Inside Right Window */}
          {realisticSky.starOpacity > 0.06 && (
            <div
              style={{ opacity: realisticSky.starOpacity }}
              className="absolute inset-0 transition-opacity duration-1000"
            >
              {[
                { left: '68%', top: '22%', s: 1.4, c: '#fffdf5', delay: '-0.5s', dur: '5.8s' },
                { left: '34%', top: '54%', s: 1.1, c: '#e0f2fe', delay: '-1.8s', dur: '4.9s' },
                { left: '62%', top: '62%', s: 1.0, c: '#fff8e7', delay: '-2.9s', dur: '6.4s' },
                { left: '26%', top: '29%', s: 1.0, c: '#dbeafe', delay: '-1.1s', dur: '5.3s' },
                { left: '74%', top: '44%', s: 1.2, c: '#f8fafc', delay: '-3.4s', dur: '6.1s' },
              ].map((st, idx) => (
                <span
                  key={idx}
                  style={{
                    left: st.left,
                    top: st.top,
                    width: `${st.s}px`,
                    height: `${st.s}px`,
                    backgroundColor: st.c,
                    boxShadow: `0 0 2.5px ${st.c}aa`,
                    animationDelay: st.delay,
                    animationDuration: st.dur,
                  }}
                  className="hero-real-star absolute rounded-full"
                />
              ))}
            </div>
          )}

          {/* Exact Astronomical Moon Phase Shining Inside Right Window (Hidden in Daytime & New Moon) */}
          {!isDayMode && realisticSky.moonSkyOpacity > 0.02 && (
            <div
              style={{ left: '54%', top: '35%' }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 scale-[0.58] sm:scale-[0.62]"
            >
              <RealisticMoon
                moon={moonPhaseInfo}
                skyOpacity={realisticSky.moonSkyOpacity}
                isDaytime={false}
              />
            </div>
          )}
        </div>

        {/* Diagonal Sunbeam Wash Sweeping Into the Mihrab During Sunrise / Day / Sunset */}
        {realisticSky.sunriseGlow > 0.04 && (
          <div
            aria-hidden="true"
            style={{
              opacity: realisticSky.sunriseGlow * 0.65,
              background:
                'linear-gradient(122deg, rgba(255,222,140,0.44) 0%, rgba(251,146,60,0.18) 28%, transparent 56%)',
            }}
            className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
          />
        )}
        {realisticSky.sunsetGlow > 0.04 && (
          <div
            aria-hidden="true"
            style={{
              opacity: realisticSky.sunsetGlow * 0.68,
              background:
                'linear-gradient(238deg, rgba(255,196,98,0.46) 0%, rgba(234,88,12,0.2) 30%, transparent 58%)',
            }}
            className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
          />
        )}
        {isDayMode && !isRamadan && (
          <div
            aria-hidden="true"
            style={{
              opacity: realisticSky.dayOpacity * 0.28,
              background:
                'radial-gradient(ellipse 75% 55% at 80% 44%, rgba(255,244,196,0.42) 0%, rgba(250,204,92,0.12) 48%, transparent 74%)',
            }}
            className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* 3 Hanging Brass Lanterns With Subtle Natural Glass-Chamber Shimmer (Strictly Off in Daylight) */}
        {realisticSky.lanternOpacity > 0.04 &&
          hangingLanterns.map((lantern, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              style={{
                left: lantern.left,
                top: lantern.top,
                opacity: realisticSky.lanternOpacity * 0.56,
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-1000"
            >
              <div
                style={{
                  animationDelay: lantern.delay,
                  background: isRamadan
                    ? 'radial-gradient(circle, rgba(255,220,132,0.34) 0%, rgba(245,158,11,0.12) 48%, transparent 74%)'
                    : 'radial-gradient(circle, rgba(255,232,154,0.36) 0%, rgba(245,180,58,0.14) 48%, transparent 74%)',
                }}
                className={`royal-lantern-light rounded-full ${lantern.halo}`}
              />
              <div
                style={{
                  animationDelay: lantern.delay,
                  background:
                    'radial-gradient(circle, rgba(255,246,205,0.42) 0%, rgba(251,191,36,0.16) 52%, transparent 78%)',
                }}
                className={`royal-candle-core absolute rounded-full ${lantern.core}`}
              />
            </div>
          ))}

        {/* Warm Reverent Aura Illuminating the Open Quran on the Carved Wooden Rehal */}
        <div
          aria-hidden="true"
          style={{
            left: '49.5%',
            top: '80.5%',
            background: isRamadan
              ? 'radial-gradient(ellipse, rgba(255,238,168,0.42) 0%, rgba(45,212,191,0.12) 48%, transparent 74%)'
              : 'radial-gradient(ellipse, rgba(255,244,186,0.48) 0%, rgba(250,204,92,0.18) 50%, transparent 76%)',
            opacity: isDayMode ? 0.55 : 0.96,
          }}
          className="royal-emblem-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-44 sm:w-52 h-24 rounded-full transition-opacity duration-700"
        />

        {/* Delicate Floating Golden Motes Rising Over the Quran & Beneath the Main Lantern */}
        {[
          { left: '42%', top: '71%', delay: '0s', size: 'w-1.5 h-1.5' },
          { left: '51%', top: '63%', delay: '-1.3s', size: 'w-1.5 h-1.5' },
          { left: '58%', top: '70%', delay: '-2.6s', size: 'w-1 h-1' },
          { left: '46%', top: '42%', delay: '-1.8s', size: 'w-1 h-1' },
          { left: '55%', top: '34%', delay: '-3.1s', size: 'w-1.5 h-1.5' },
        ].map((mote, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }}
            className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full ${
              isRamadan
                ? 'bg-[#e6fffb] shadow-[0_0_10px_#fae39c]'
                : 'bg-[#fff8dc] shadow-[0_0_10px_#fae39c]'
            } ${isDayMode ? 'opacity-45' : 'opacity-88'}`}
          />
        ))}

        {/* Subtle Inner Frame Vignette Keeping Center Mihrab & Quran Razor-Sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.38)]"
        />
      </div>

      {/* Soft Top Scrim for Crisp Unboxed Hijri / Ramadan / Eid Crown Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#020c09]/80 via-[#020c09]/34 to-transparent z-10"
      />

      {/* Smooth Bottom Edge Blend Into Emerald Marble Plinth */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t ${bottomPlinthColor} to-transparent z-10`}
      />

      {/* Unboxed Centered Seasonal Hijri Crown + Live Sky Stage (Zero Manual Buttons) */}
      <div className="pointer-events-none absolute inset-x-0 top-3.5 flex flex-col items-center justify-center gap-0.5 z-20 px-6 text-center">
        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#fff7dc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.96)]">
          <span
            className="h-px w-4 sm:w-8 bg-gradient-to-l from-[#fae39c]/90 to-transparent shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{crownLabel}</span>
          <span
            className="h-px w-4 sm:w-8 bg-gradient-to-r from-[#fae39c]/90 to-transparent shrink-0"
            aria-hidden="true"
          />
        </div>
        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#f2e2b5]/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
          <span>{realisticSky.stageLabelKu}</span>
          {realisticSky.moonSkyOpacity > 0.08 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{moonPhaseInfo.labelKu}</span>
              {moonPhaseInfo.isVisible && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num tabular-nums">
                    {Math.round(moonPhaseInfo.illumination * 100)}٪
                  </span>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
});

SeasonalMihrabHero.displayName = 'SeasonalMihrabHero';
