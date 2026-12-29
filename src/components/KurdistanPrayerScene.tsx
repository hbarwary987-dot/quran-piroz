import React, { useMemo } from 'react';
import {
  PrayerSkyPhase,
  getMoonPhaseInfo,
  getRealisticSkyState,
} from '../services/prayerApi';
import { PrayerTimesData } from '../types/quran';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';
import prayerHorizonImg from '../assets/images/kurdistan_prayer_maghrib_1798290090397.jpg';
import prayerSkyFajrImg from '../assets/images/kurdistan_prayer_fajr_1798290090488.jpg';
import prayerSkyDayImg from '../assets/images/kurdistan_prayer_day_1798290091991.jpg';
import prayerSkyNightImg from '../assets/images/kurdistan_prayer_night_1798290072029.jpg';

interface KurdistanPrayerSceneProps {
  timings: Pick<PrayerTimesData['timings'], 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Maghrib' | 'Isha'> | null | undefined;
  now: Date;
  skyPhase: PrayerSkyPhase;
  alt: string;
  hasError?: boolean;
  onImageError?: () => void;
  /** Optional scale/offset class when mounted inside panoramic containers */
  frameClassName?: string;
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

/**
 * Computes continuous 16:9 Kurdistan stone mosque & Zagros valley sun coordinates.
 * Rises on the left of the open mountain valley (x ≈ 46%, y ≈ 51%, clear of the stone
 * minarets on the left), arcs high across the open sky at midday (x ≈ 68%, y ≈ 15%),
 * and descends smoothly behind the far-right Zagros mountain ridge (x ≈ 91.5%, y ≈ 52%).
 */
function getKurdistanValleySunPosition(
  timings: Pick<PrayerTimesData['timings'], 'Sunrise' | 'Maghrib'> | null | undefined,
  now: Date
): { x: number; y: number } {
  const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const sunrise = hhmmToMinutes(timings?.Sunrise, 7 * 60);
  const maghrib = hhmmToMinutes(timings?.Maghrib, 17 * 60);
  const sunStart = sunrise - 12;
  const sunEnd = maghrib + 8;
  const t = clamp01((mins - sunStart) / Math.max(1, sunEnd - sunStart));
  const inv = 1 - t;

  const x =
    inv * inv * inv * 46 +
    3 * inv * inv * t * 55 +
    3 * inv * t * t * 80 +
    t * t * t * 91.5;

  const y =
    inv * inv * inv * 51 +
    3 * inv * inv * t * 11 +
    3 * inv * t * t * 11 +
    t * t * t * 52;

  return { x, y };
}

// Pinpoint astronomical stars placed strictly in open mountain sky (clear of minarets & ridges)
const VALLEY_STARS = [
  { left: '8.5%', top: '14%', s: 1.2, c: '#dbeafe', delay: '-0.4s', dur: '5.4s', glint: false },
  { left: '13.5%', top: '24%', s: 1.4, c: '#ffffff', delay: '-2.1s', dur: '4.8s', glint: false },
  { left: '26.5%', top: '16%', s: 1.8, c: '#fff8e7', delay: '-1.1s', dur: '6.1s', glint: true },
  { left: '31.5%', top: '23%', s: 1.1, c: '#e0f2fe', delay: '-3.0s', dur: '4.5s', glint: false },
  { left: '41.5%', top: '13%', s: 1.5, c: '#fffdf5', delay: '-0.7s', dur: '5.9s', glint: false },
  { left: '47.0%', top: '26%', s: 1.3, c: '#f8fafc', delay: '-2.5s', dur: '5.0s', glint: false },
  { left: '53.5%', top: '15%', s: 1.9, c: '#fffbf0', delay: '-1.6s', dur: '6.4s', glint: true },
  { left: '58.5%', top: '31%', s: 1.2, c: '#dbeafe', delay: '-0.9s', dur: '4.7s', glint: false },
  { left: '63.8%', top: '19%', s: 1.4, c: '#fff7e6', delay: '-2.8s', dur: '5.2s', glint: false },
  { left: '69.2%', top: '34%', s: 1.1, c: '#e0f2fe', delay: '-1.3s', dur: '5.6s', glint: false },
  { left: '72.0%', top: '11%', s: 1.6, c: '#ffffff', delay: '-3.4s', dur: '6.0s', glint: false },
  { left: '84.5%', top: '14%', s: 1.8, c: '#fffaf0', delay: '-1.9s', dur: '6.2s', glint: true },
  { left: '88.8%', top: '27%', s: 1.3, c: '#dbeafe', delay: '-0.5s', dur: '4.9s', glint: false },
  { left: '93.5%', top: '19%', s: 1.2, c: '#fff8e7', delay: '-2.3s', dur: '5.3s', glint: false },
] as const;

// Pixel-aligned stone mosque & Duhok valley lights on the 1376x768 photography
const MOSQUE_BEACONS = [
  // Minaret upper lantern balcony rings
  { left: '19.0%', top: '27.6%', size: 'lg' as const, delay: '0s' },
  { left: '34.7%', top: '35.8%', size: 'md' as const, delay: '-1.1s' },
  // Minaret lower stone uplights
  { left: '19.0%', top: '50.6%', size: 'md' as const, delay: '-0.5s' },
  { left: '34.7%', top: '52.6%', size: 'md' as const, delay: '-1.7s' },
  // Dome drum arched windows
  { left: '22.6%', top: '48.0%', size: 'xs' as const, delay: '-0.8s' },
  { left: '26.2%', top: '48.2%', size: 'xs' as const, delay: '-2.2s' },
  // Mosque portico & arched stone hall windows
  { left: '10.6%', top: '56.5%', size: 'xs' as const, delay: '-1.4s' },
  { left: '13.8%', top: '56.5%', size: 'xs' as const, delay: '-0.3s' },
  { left: '22.2%', top: '62.2%', size: 'md' as const, delay: '-1.9s' },
  { left: '24.4%', top: '62.2%', size: 'md' as const, delay: '-0.7s' },
  { left: '28.7%', top: '60.5%', size: 'md' as const, delay: '-2.4s' },
  { left: '31.1%', top: '62.0%', size: 'sm' as const, delay: '-1.2s' },
  { left: '33.3%', top: '59.5%', size: 'sm' as const, delay: '-0.2s' },
  // Courtyard terrace balustrade lamp posts
  { left: '17.4%', top: '64.0%', size: 'xs' as const, delay: '-1.6s' },
  { left: '24.7%', top: '64.8%', size: 'xs' as const, delay: '-0.9s' },
  { left: '36.5%', top: '64.0%', size: 'xs' as const, delay: '-2.1s' },
  { left: '39.0%', top: '62.8%', size: 'xs' as const, delay: '-0.4s' },
  { left: '41.2%', top: '60.5%', size: 'xs' as const, delay: '-1.3s' },
] as const;

const VALLEY_TOWN_SPARKLES = [
  { left: '47.6%', top: '67.6%', delay: '-0.3s' },
  { left: '50.8%', top: '69.2%', delay: '-1.4s' },
  { left: '53.6%', top: '71.2%', delay: '-2.2s' },
  { left: '60.6%', top: '76.2%', delay: '-0.9s' },
] as const;

export const KurdistanPrayerScene: React.FC<KurdistanPrayerSceneProps> = React.memo(({
  timings,
  now,
  alt,
  hasError = false,
  onImageError,
  frameClassName = 'relative w-full h-full',
}) => {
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

  const valleySun = useMemo(
    () => getKurdistanValleySunPosition(timings, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timings, now.getHours(), now.getMinutes()]
  );

  // Seamless 4-layer photography blend across all 24h astronomical stages
  const dayPhotoOpacity =
    realisticSky.stage === 'day'
      ? 1
      : realisticSky.stage === 'sunrise'
      ? clamp01((realisticSky.dayOpacity - 0.34) / 0.66)
      : realisticSky.stage === 'sunset'
      ? clamp01((realisticSky.dayOpacity - 0.18) / 0.82)
      : 0;

  const fajrPhotoOpacity =
    realisticSky.stage === 'dawn'
      ? clamp01(realisticSky.dayOpacity / 0.34)
      : realisticSky.stage === 'sunrise'
      ? 1
      : 0;

  const maghribPhotoOpacity =
    realisticSky.stage === 'sunset'
      ? 1
      : realisticSky.stage === 'dusk'
      ? clamp01(realisticSky.sunsetGlow / 0.52)
      : 0;

  const showMoon =
    moonPhaseInfo.isVisible &&
    realisticSky.sunOpacity <= 0.02 &&
    realisticSky.moonSkyOpacity > 0.02;

  return (
    <div className={frameClassName}>
      {hasError ? (
        <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-[#092018] to-[#04120e]" />
      ) : (
        <div className="prayer-hero-kenburns relative w-full h-full">
          {/* Layer 1: Starlit Kurdistan Night Base */}
          <img
            src={prayerSkyNightImg}
            alt={alt}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={onImageError}
            className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.04] saturate-[1.06]"
          />

          {/* Layer 2: Fajr Dawn Slate & Peach Horizon */}
          {fajrPhotoOpacity > 0.01 && (
            <img
              src={prayerSkyFajrImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{ opacity: fajrPhotoOpacity }}
              className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.04] saturate-[1.07] transition-opacity duration-1000"
            />
          )}

          {/* Layer 3: Maghrib Saffron Dusk Over Zagros Ridges */}
          {maghribPhotoOpacity > 0.01 && (
            <img
              src={prayerHorizonImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{ opacity: maghribPhotoOpacity }}
              className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.04] saturate-[1.08] transition-opacity duration-1000"
            />
          )}

          {/* Layer 4: Sunlit Crisp Morning / Midday Daylight */}
          {dayPhotoOpacity > 0.01 && (
            <img
              src={prayerSkyDayImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{ opacity: dayPhotoOpacity }}
              className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.03] saturate-[1.06] transition-opacity duration-1000"
            />
          )}
        </div>
      )}

      {/* Living Valley Atmosphere, Mist, Stars & Celestial Layers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Warm Morning Sunbeam Wash Across Valley During Daylight */}
        {realisticSky.dayOpacity > 0.2 && (
          <div
            style={{
              opacity: realisticSky.dayOpacity * 0.28,
              background:
                'linear-gradient(126deg, rgba(255,240,192,0.28) 0%, rgba(250,204,92,0.09) 34%, transparent 64%)',
            }}
            className="mix-blend-screen absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* Sunrise Peach-Gold Valley Wash */}
        {realisticSky.sunriseGlow > 0.02 && (
          <div
            style={{
              opacity: realisticSky.sunriseGlow * 0.85,
              background:
                'radial-gradient(ellipse 68% 48% at 54% 48%, rgba(253,204,132,0.34) 0%, rgba(251,146,60,0.14) 44%, transparent 78%)',
            }}
            className="prayer-horizon-breath absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* Sunset Amber-Crimson Zagros Wash */}
        {realisticSky.sunsetGlow > 0.02 && (
          <div
            style={{
              opacity: realisticSky.sunsetGlow * 0.88,
              background:
                'radial-gradient(ellipse 72% 48% at 88% 48%, rgba(251,168,88,0.42) 0%, rgba(234,88,12,0.2) 42%, transparent 78%)',
            }}
            className="prayer-horizon-breath absolute inset-0 transition-opacity duration-1000"
          />
        )}

        {/* Slow-Drifting Mountain Valley Mist */}
        <div
          className="prayer-cloud-drift absolute top-[41%] left-[44%] w-[48%] h-[18%]"
          style={{
            opacity: realisticSky.stage === 'night' ? 0.34 : 0.46,
            background:
              realisticSky.sunsetGlow > 0.3
                ? 'radial-gradient(ellipse at center, rgba(254,215,170,0.22) 0%, rgba(251,146,60,0.08) 48%, transparent 74%)'
                : realisticSky.sunriseGlow > 0.3
                ? 'radial-gradient(ellipse at center, rgba(255,236,196,0.24) 0%, rgba(248,180,120,0.08) 48%, transparent 74%)'
                : 'radial-gradient(ellipse at center, rgba(226,242,252,0.18) 0%, rgba(196,220,240,0.05) 50%, transparent 76%)',
          }}
        />
        <div
          className="prayer-cloud-drift-slow absolute top-[49%] left-[58%] w-[38%] h-[14%]"
          style={{
            opacity: 0.36,
            background:
              'radial-gradient(ellipse at center, rgba(248,250,252,0.18) 0%, rgba(203,213,225,0.05) 50%, transparent 76%)',
          }}
        />

        {/* Solar Disc Gliding Left -> Right Over Duhok Valley & Dipping Behind Far Right Zagros Ridge */}
        <div
          style={{
            WebkitMaskImage:
              'linear-gradient(180deg, #000 0%, #000 44%, rgba(0,0,0,0.45) 49.5%, transparent 54%)',
            maskImage:
              'linear-gradient(180deg, #000 0%, #000 44%, rgba(0,0,0,0.45) 49.5%, transparent 54%)',
          }}
          className="absolute inset-0"
        >
          <RealisticSun
            stage={realisticSky.stage}
            opacity={realisticSky.sunOpacity}
            x={valleySun.x}
            y={valleySun.y}
          />
        </div>

        {/* Astronomical Pinpoint Stars (Smooth fade-out before Dawn ends) */}
        {realisticSky.starOpacity > 0.04 && (
          <div
            style={{ opacity: realisticSky.starOpacity }}
            className="absolute inset-0 transition-opacity duration-1000"
          >
            {VALLEY_STARS.map((star, idx) => (
              <span
                key={idx}
                style={{
                  left: star.left,
                  top: star.top,
                  width: `${star.s}px`,
                  height: `${star.s}px`,
                  backgroundColor: star.c,
                  boxShadow: star.glint
                    ? `0 0 4px ${star.c}cc, 0 0 9px rgba(219,234,254,0.35)`
                    : `0 0 2px ${star.c}99`,
                  animationDelay: star.delay,
                  animationDuration: star.dur,
                }}
                className="hero-real-star absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center"
              >
                {star.glint && (
                  <>
                    <span className="absolute w-3 h-[0.6px] bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                    <span className="absolute h-3 w-[0.6px] bg-gradient-to-b from-transparent via-white/55 to-transparent" />
                  </>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Real Astronomical Lunar Phase in Open Right Sky (Strictly Hidden While Sun Is Up) */}
        {showMoon && (
          <div
            style={{ left: '77%', top: '20.5%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <RealisticMoon
              moon={moonPhaseInfo}
              skyOpacity={realisticSky.moonSkyOpacity}
              isDaytime={false}
              className="scale-[0.86] sm:scale-[0.98]"
            />
          </div>
        )}

        {/* Pixel-Locked Kurdistan Stone Mosque & Duhok Valley Warm Lights */}
        {realisticSky.lanternOpacity > 0.08 && (
          <div
            style={{ opacity: realisticSky.lanternOpacity }}
            className="absolute inset-0 transition-opacity duration-1000"
          >
            {MOSQUE_BEACONS.map((lamp, idx) => (
              <div
                key={`kurd-lamp-${idx}`}
                style={{ left: lamp.left, top: lamp.top, animationDelay: lamp.delay }}
                className="mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
              >
                <div
                  className={`rounded-full ${
                    lamp.size === 'lg'
                      ? 'w-7 h-9 sm:w-9 sm:h-11'
                      : lamp.size === 'md'
                      ? 'w-5 h-6 sm:w-6 sm:h-7.5'
                      : lamp.size === 'sm'
                      ? 'w-3.5 h-4.5 sm:w-4.5 sm:h-5.5'
                      : 'w-2.5 h-3 sm:w-3.5 sm:h-4'
                  }`}
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,226,138,0.72) 0%, rgba(245,158,11,0.28) 46%, transparent 76%)',
                  }}
                />
                {lamp.size !== 'xs' && (
                  <span className="absolute w-1 h-1 rounded-full bg-[#fff7d8]/90" />
                )}
              </div>
            ))}

            {VALLEY_TOWN_SPARKLES.map((pt, idx) => (
              <span
                key={`valley-town-${idx}`}
                style={{ left: pt.left, top: pt.top, animationDelay: pt.delay }}
                className="mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
              >
                <span
                  className="block w-full h-full rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,222,135,0.68) 0%, rgba(245,158,11,0.22) 52%, transparent 80%)',
                  }}
                />
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

KurdistanPrayerScene.displayName = 'KurdistanPrayerScene';
