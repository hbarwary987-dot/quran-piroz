import React, { useMemo } from 'react';
import {
  getMoonPhaseInfo,
  getRealisticSkyState,
} from '../services/prayerApi';
import { PrayerTimesData } from '../types/quran';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';
const terraceDayImg = '/app-assets/images/ramadan_terrace_v4_day_1798722474431.jpg';
const terraceNightImg = '/app-assets/images/ramadan_terrace_v4_night_1798722475235.jpg';

interface RamadanBalconyHeroSceneProps {
  timings:
    | Pick<PrayerTimesData['timings'], 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Maghrib' | 'Isha'>
    | null
    | undefined;
  now: Date;
  alt: string;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function hhmmToMinutes(hhmm: string | undefined, fallback: number): number {
  if (!hhmm) return fallback;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h * 60 + m;
}

// Pinpoint astronomical stars strictly inside the unobstructed right/center-upper night sky
const TERRACE_SKY_STARS = [
  { left: '34.5%', top: '12.0%', s: 1.2, c: '#eef6ff', delay: '-0.4s', dur: '5.5s', glint: false },
  { left: '42.0%', top: '18.5%', s: 1.5, c: '#fff8e7', delay: '-1.6s', dur: '6.2s', glint: true },
  { left: '48.2%', top: '10.5%', s: 1.2, c: '#e0f2fe', delay: '-2.3s', dur: '5.1s', glint: false },
  { left: '56.5%', top: '20.0%', s: 1.4, c: '#fffdf5', delay: '-0.9s', dur: '5.8s', glint: true },
  { left: '63.0%', top: '11.5%', s: 1.1, c: '#dbeafe', delay: '-2.9s', dur: '5.3s', glint: false },
  { left: '74.5%', top: '14.5%', s: 1.3, c: '#fffaf0', delay: '-1.8s', dur: '6.5s', glint: false },
  { left: '83.0%', top: '22.0%', s: 1.5, c: '#fff8e7', delay: '-0.7s', dur: '6.0s', glint: true },
  { left: '91.5%', top: '13.0%', s: 1.2, c: '#e0f2fe', delay: '-2.1s', dur: '5.7s', glint: false },
] as const;

// Exact pixel-aligned coordinates for all 4 brass lanterns (2 terrace floor + 2 marble table)
const TERRACE_BRASS_LANTERNS = [
  {
    left: '13.3%',
    top: '62.0%',
    halo: 'w-12 h-16 sm:w-14 sm:h-20',
    core: 'w-2.5 h-4 sm:w-3 sm:h-4.5',
    reflectionTop: null,
    delay: '-0.3s',
  },
  {
    left: '16.2%',
    top: '60.8%',
    halo: 'w-13 h-18 sm:w-16 sm:h-22',
    core: 'w-3 h-4 sm:w-3.5 sm:h-5',
    reflectionTop: null,
    delay: '-1.4s',
  },
  {
    left: '54.6%',
    top: '63.8%',
    halo: 'w-16 h-22 sm:w-20 sm:h-26',
    core: 'w-3.5 h-5 sm:w-4.5 sm:h-6',
    reflectionTop: '76.5%',
    delay: '0s',
  },
  {
    left: '60.4%',
    top: '66.8%',
    halo: 'w-18 h-24 sm:w-22 sm:h-28',
    core: 'w-4 h-5.5 sm:w-5 sm:h-6.5',
    reflectionTop: '80.5%',
    delay: '-1.1s',
  },
] as const;

// Exact scanned Grand Mosque architectural uplighting nodes (1376x768)
const GRAND_MOSQUE_MINARET_BEAMS = [
  { left: '41.6%', top: '34.8%', delay: '0s' },
  { left: '54.8%', top: '34.8%', delay: '-2.8s' },
] as const;

const GRAND_MOSQUE_GALLERY_RINGS = [
  { left: '41.7%', top: '33.7%', w: 'w-2.5 h-[2px]', delay: '-0.4s' },
  { left: '41.6%', top: '36.9%', w: 'w-3 h-[2px]', delay: '-1.9s' },
  { left: '54.8%', top: '33.2%', w: 'w-2.5 h-[2px]', delay: '-1.2s' },
  { left: '54.8%', top: '36.8%', w: 'w-3 h-[2px]', delay: '-3.1s' },
] as const;

const GRAND_MOSQUE_ARCH_WASHES = [
  { left: '45.2%', top: '43.9%', w: 'w-6 h-6', delay: '-0.7s' },
  { left: '48.5%', top: '43.7%', w: 'w-8 h-7', delay: '-2.1s' },
  { left: '51.8%', top: '43.9%', w: 'w-6 h-6', delay: '-1.4s' },
] as const;

// House emerald-glass pavilion interior lights + soffit downlights
const PAVILION_HOUSE_LIGHTS = [
  { left: '5.5%', top: '41.0%', size: 'w-24 h-28 sm:w-32 sm:h-36', opacity: 0.42 },
  { left: '19.0%', top: '30.5%', size: 'w-20 h-24 sm:w-28 sm:h-32', opacity: 0.36 },
  { left: '25.3%', top: '24.0%', size: 'w-4 h-4', opacity: 0.72 },
  { left: '31.0%', top: '28.8%', size: 'w-3.5 h-3.5', opacity: 0.65 },
] as const;

// Distant city skyline twilight lights across right horizon
const SKYLINE_LIGHTS = [
  { left: '72.0%', top: '44.6%', delay: '-0.2s' },
  { left: '77.8%', top: '45.5%', delay: '-1.4s' },
  { left: '84.5%', top: '46.2%', delay: '-2.1s' },
  { left: '91.0%', top: '45.8%', delay: '-0.9s' },
] as const;

export const RamadanBalconyHeroScene: React.FC<RamadanBalconyHeroSceneProps> = React.memo(
  ({ timings, now, alt }) => {
    const realisticSky = useMemo(
      () => getRealisticSkyState(timings, now, 'auto'),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [timings, now.getHours(), now.getMinutes()]
    );

    const moonPhaseInfo = useMemo(
      () => getMoonPhaseInfo(now, 'auto'),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()]
    );

    // Astronomical solar trajectory mapped cleanly across the open sky down to the distant horizon
    const terraceSunX = 32 + ((realisticSky.sunX - 13) / 78) * 58;
    const terraceSunY = Math.min(48, Math.max(10, realisticSky.sunY));

    // Continuous realistic Day -> Sunset -> Illuminated Night (mosque & lanterns strictly ON only after Maghrib)
    const nightPhotoOpacity = clamp01(realisticSky.lanternOpacity);

    // Lanterns, pavilion house rooms, and Grand Mosque ignite strictly after Maghrib and turn off in daylight
    const lightsStrength = clamp01(realisticSky.lanternOpacity);

    const showMoon =
      moonPhaseInfo.isVisible &&
      realisticSky.sunOpacity <= 0.02 &&
      realisticSky.moonSkyOpacity > 0.04;

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#041611]">
        {/* Base Daylight Layer: Open Modern Terrace, Jade-Gold Tasbih, Open Mushaf, Carafe, Dates & Unlit Lanterns */}
        <img
          src={terraceDayImg}
          alt={alt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none contrast-[1.02] saturate-[1.04] transition-transform duration-700 ease-out group-hover:scale-[1.015]"
        />

        {/* Crossfaded Night Layer: Illuminated House Interior, Lit Grand Mosque, Glowing Brass Lanterns & Starry Sky */}
        {nightPhotoOpacity > 0.01 && (
          <img
            src={terraceNightImg}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            style={{ opacity: nightPhotoOpacity }}
            className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none contrast-[1.03] saturate-[1.07] transition-[opacity,transform] duration-1000 ease-out group-hover:scale-[1.015]"
          />
        )}

        {/* Warm Daylight Morning Sunbeam Across Limestone Pavilion, Crystal Carafe & Jade Table */}
        {realisticSky.dayOpacity > 0.15 && (
          <div
            aria-hidden="true"
            style={{
              opacity: realisticSky.dayOpacity * 0.2,
              background:
                'linear-gradient(124deg, rgba(255,244,206,0.34) 0%, rgba(250,204,92,0.12) 34%, transparent 64%)',
            }}
            className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* Pixel-Exact Sky-Masked Celestial & Horizon Glow Layers (Strictly Behind Roof Overhang, Minarets, Dome & Skyline) */}
        <div
          aria-hidden="true"
          style={{
            WebkitMaskImage: "url('/app-assets/masks/sky_mask_terrace.png')",
            maskImage: "url('/app-assets/masks/sky_mask_terrace.png')",
            WebkitMaskSize: 'cover',
            maskSize: 'cover',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }}
          className="pointer-events-none absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.015]"
        >
          {/* Fajr Dawn / Sunrise Atmospheric Horizon Glow */}
          {realisticSky.sunriseGlow > 0.02 && (
            <div
              style={{
                opacity: realisticSky.sunriseGlow,
                background:
                  'radial-gradient(ellipse 84% 46% at 38% 42%, rgba(255,214,132,0.48) 0%, rgba(251,146,60,0.24) 44%, transparent 82%), linear-gradient(180deg, rgba(190,210,255,0.12) 0%, rgba(251,146,60,0.14) 36%, transparent 56%)',
              }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Maghrib / Iftar Sunset Saffron & Amber Horizon Glow */}
          {realisticSky.sunsetGlow > 0.02 && (
            <div
              style={{
                opacity: realisticSky.sunsetGlow,
                background:
                  'radial-gradient(ellipse 86% 48% at 62% 43%, rgba(255,186,88,0.54) 0%, rgba(234,88,12,0.3) 40%, rgba(153,27,76,0.14) 68%, transparent 88%), linear-gradient(180deg, rgba(234,88,12,0.16) 0%, rgba(251,146,60,0.16) 34%, transparent 56%)',
              }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Live Astronomical Sun Strictly Behind Mosque Minarets, Dome & Distant Skyline */}
          <RealisticSun
            stage={realisticSky.stage}
            opacity={realisticSky.sunOpacity}
            x={terraceSunX}
            y={terraceSunY}
          />

          {/* Twinkling Astronomical Stars Across Open Midnight Sky */}
          {realisticSky.starOpacity > 0.04 && (
            <div
              style={{ opacity: realisticSky.starOpacity * 0.72 }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            >
              {TERRACE_SKY_STARS.map((star, idx) => (
                <span
                  key={idx}
                  style={{
                    left: star.left,
                    top: star.top,
                    width: `${star.s}px`,
                    height: `${star.s}px`,
                    backgroundColor: star.c,
                    boxShadow: star.glint
                      ? `0 0 4px ${star.c}cc, 0 0 9px rgba(219,234,254,0.42)`
                      : `0 0 2px ${star.c}aa`,
                    animationDelay: star.delay,
                    animationDuration: star.dur,
                  }}
                  className="hero-real-star absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center"
                >
                  {star.glint && (
                    <>
                      <span className="absolute w-3 h-[0.6px] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                      <span className="absolute h-3 w-[0.6px] bg-gradient-to-b from-transparent via-white/60 to-transparent" />
                    </>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Live Astronomical Moon Synced to Tonight's True Lunar Phase (Zero Backing Spot) */}
          {showMoon && (
            <div
              style={{ left: '66.7%', top: '24.8%' }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <RealisticMoon
                moon={moonPhaseInfo}
                skyOpacity={realisticSky.moonSkyOpacity}
                isDaytime={false}
              />
            </div>
          )}
        </div>

        {/* Ultra-Advanced Night Lighting: Emerald-Glass House Interior & Recessed Soffit Glow */}
        {lightsStrength > 0.05 && (
          <div
            aria-hidden="true"
            style={{ opacity: lightsStrength }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
          >
            {PAVILION_HOUSE_LIGHTS.map((light, idx) => (
              <span
                key={idx}
                style={{
                  left: light.left,
                  top: light.top,
                  opacity: light.opacity,
                  background:
                    'radial-gradient(circle, rgba(255,222,148,0.55) 0%, rgba(245,158,11,0.2) 48%, transparent 78%)',
                }}
                className={`mix-blend-screen absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${light.size}`}
              />
            ))}
            {/* Warm Interior Spill Pooling Softly Across the Emerald-Glass Terrace Tiles */}
            <span
              style={{
                left: '14%',
                top: '62%',
                background:
                  'radial-gradient(ellipse 65% 45% at 50% 50%, rgba(255,204,112,0.22) 0%, rgba(16,185,129,0.08) 55%, transparent 80%)',
              }}
              className="mix-blend-screen absolute -translate-x-1/2 -translate-y-1/2 w-44 h-28 sm:w-56 sm:h-36 rounded-full"
            />
          </div>
        )}

        {/* Photorealistic Distant Grand Mosque Uplighting (Feathered Optical Falloff, Zero Hard Edges) */}
        {lightsStrength > 0.06 && (
          <div
            aria-hidden="true"
            style={{ opacity: lightsStrength * 0.72 }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
          >
            {/* Wide Atmospheric 2700K Light Scatter Halo Blending Mosque Into Night Air */}
            <span
              style={{
                left: '48.2%',
                top: '41.2%',
                background:
                  'radial-gradient(ellipse 62% 50% at 50% 62%, rgba(255,210,126,0.18) 0%, rgba(235,168,72,0.07) 48%, transparent 80%)',
              }}
              className="mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 w-44 h-28 sm:w-56 sm:h-36 rounded-full"
            />
            {/* Soft Main Dome Drum Uplight Wash */}
            <span
              style={{
                left: '48.1%',
                top: '40.5%',
                background:
                  'radial-gradient(ellipse 64% 72% at 50% 72%, rgba(255,224,148,0.24) 0%, rgba(248,186,84,0.09) 50%, transparent 82%)',
              }}
              className="mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 w-14 h-9 sm:w-16 sm:h-10 rounded-full"
            />
            {/* Soft Feathered Minaret Shaft Uplights (Zero Hard Polygon Cutouts) */}
            {GRAND_MOSQUE_MINARET_BEAMS.map((beam, idx) => (
              <span
                key={`beam-${idx}`}
                style={{
                  left: beam.left,
                  top: beam.top,
                  animationDelay: beam.delay,
                  background:
                    'radial-gradient(ellipse 52% 84% at 50% 68%, rgba(255,228,158,0.26) 0%, rgba(251,188,76,0.09) 50%, transparent 84%)',
                }}
                className="mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 w-5 h-14 sm:w-6 sm:h-16 rounded-full"
              />
            ))}
            {/* Exact Pixel-Aligned Linear Balcony Gallery Rings (Real Sherefe Fixtures) */}
            {GRAND_MOSQUE_GALLERY_RINGS.map((ring, idx) => (
              <span
                key={`ring-${idx}`}
                style={{
                  left: ring.left,
                  top: ring.top,
                  animationDelay: ring.delay,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,234,178,0.74) 28%, rgba(255,248,218,0.86) 50%, rgba(255,234,178,0.74) 72%, transparent 100%)',
                  boxShadow: '0 0 5px rgba(255,208,112,0.44)',
                }}
                className={`mix-blend-screen mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${ring.w}`}
              />
            ))}
            {/* Soft Arched Courtyard Facade Uplight Washes */}
            {GRAND_MOSQUE_ARCH_WASHES.map((arch, idx) => (
              <span
                key={`arch-${idx}`}
                style={{
                  left: arch.left,
                  top: arch.top,
                  animationDelay: arch.delay,
                  background:
                    'radial-gradient(ellipse 64% 72% at 50% 72%, rgba(255,226,154,0.22) 0%, rgba(248,184,78,0.08) 54%, transparent 84%)',
                }}
                className={`mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${arch.w}`}
              />
            ))}
            {/* Subtle Distant City Horizon Lights */}
            {SKYLINE_LIGHTS.map((city, idx) => (
              <span
                key={idx}
                style={{
                  left: city.left,
                  top: city.top,
                  animationDelay: city.delay,
                  background:
                    'radial-gradient(circle, rgba(255,236,184,0.76) 0%, rgba(245,168,46,0.2) 52%, transparent 82%)',
                }}
                className="mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1 rounded-full"
              />
            ))}
          </div>
        )}

        {/* Living Brass Lantern Flames, Golden Filigree Glow & Marble Tabletop Amber Reflections */}
        {lightsStrength > 0.05 && (
          <div
            aria-hidden="true"
            style={{ opacity: lightsStrength * 0.84 }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
          >
            {TERRACE_BRASS_LANTERNS.map((lantern, idx) => (
              <React.Fragment key={idx}>
                <div
                  style={{ left: lantern.left, top: lantern.top }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                >
                  <div
                    style={{
                      animationDelay: lantern.delay,
                      background:
                        'radial-gradient(circle, rgba(255,214,112,0.46) 0%, rgba(245,158,11,0.18) 46%, transparent 76%)',
                    }}
                    className={`mix-blend-screen royal-lantern-light rounded-full ${lantern.halo}`}
                  />
                  <div
                    style={{
                      animationDelay: lantern.delay,
                      background:
                        'radial-gradient(circle, rgba(255,248,214,0.72) 0%, rgba(251,191,36,0.26) 54%, transparent 78%)',
                    }}
                    className={`royal-candle-core absolute rounded-full ${lantern.core}`}
                  />
                </div>
                {lantern.reflectionTop && (
                  <span
                    style={{
                      left: lantern.left,
                      top: lantern.reflectionTop,
                      animationDelay: lantern.delay,
                      background:
                        'radial-gradient(ellipse 65% 42% at 50% 50%, rgba(255,204,102,0.34) 0%, rgba(245,158,11,0.12) 55%, transparent 80%)',
                    }}
                    className="mix-blend-screen royal-lantern-light absolute -translate-x-1/2 -translate-y-1/2 w-8 h-12 sm:w-10 sm:h-14 rounded-full"
                  />
                )}
              </React.Fragment>
            ))}

            {/* Warm Specular Caustic Highlight on Crystal Carafe & Jade-Gold Tasbih Tassel */}
            <span
              style={{
                left: '39.7%',
                top: '58.2%',
                background:
                  'radial-gradient(circle, rgba(255,235,180,0.28) 0%, transparent 70%)',
              }}
              className="mix-blend-screen absolute -translate-x-1/2 -translate-y-1/2 w-10 h-12 rounded-full"
            />
            <span
              style={{
                left: '31.5%',
                top: '86.5%',
                background:
                  'radial-gradient(circle, rgba(250,214,120,0.22) 0%, transparent 70%)',
              }}
              className="mix-blend-screen absolute -translate-x-1/2 -translate-y-1/2 w-12 h-8 rounded-full"
            />
          </div>
        )}

        {/* Seamless Bottom Emerald Plinth Blend Only (100% Open Top & Horizon) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#03130e]/92 via-[#03130e]/38 to-transparent"
        />
      </div>
    );
  }
);

RamadanBalconyHeroScene.displayName = 'RamadanBalconyHeroScene';
