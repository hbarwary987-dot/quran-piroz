import React, { useMemo } from 'react';
import {
  PrayerSkyPhase,
  getMoonPhaseInfo,
  getRealisticSkyState,
} from '../services/prayerApi';
import { PrayerTimesData } from '../types/quran';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';
const prayerHorizonImg = '/app-assets/images/kurdistan_prayer_maghrib_1798290090397.jpg';
const prayerSkyFajrImg = '/app-assets/images/kurdistan_prayer_fajr_1798290090488.jpg';
const prayerSkyDayImg = '/app-assets/images/kurdistan_prayer_day_1798290091991.jpg';
const prayerSkyNightImg = '/app-assets/images/kurdistan_prayer_night_1798290072029.jpg';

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
 * Rises gently from behind the open left valley gap (x ≈ 44%, y ≈ 51%, clear of the stone
 * minarets on the left), peaks high over the valley at noon (x ≈ 67%, y ≈ 14%),
 * and sinks smoothly behind the far-right Zagros mountain crest (x ≈ 87.5%, y ≈ 55%)
 * during pre-Maghrib sunset — matching the visual rhythm of the main hero card.
 */
function getKurdistanValleySunPosition(
  timings: Pick<PrayerTimesData['timings'], 'Sunrise' | 'Maghrib'> | null | undefined,
  now: Date
): { x: number; y: number } {
  const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const sunrise = hhmmToMinutes(timings?.Sunrise, 7 * 60);
  const maghrib = hhmmToMinutes(timings?.Maghrib, 17 * 60);
  const sunStart = sunrise - 12;
  const sunEnd = maghrib + 2;
  const t = clamp01((mins - sunStart) / Math.max(1, sunEnd - sunStart));

  const x = 44 + t * (87.5 - 44);
  const horizonBaseY = 50.5 + t * (55.0 - 50.5);
  const y =
    horizonBaseY -
    Math.pow(Math.sin(t * Math.PI), 1.38) * (horizonBaseY - 14.0);

  return { x, y };
}

// Minimal delicate pinpoint night twinkles complementing the real photographed Kurdistan starfield
const VALLEY_STARS = [
  { left: '12.5%', top: '16%', s: 1.0, c: '#eef6ff', delay: '-0.4s', dur: '5.6s' },
  { left: '28.5%', top: '18%', s: 1.1, c: '#fffaf0', delay: '-1.5s', dur: '6.2s' },
  { left: '43.0%', top: '14%', s: 1.0, c: '#e8f2ff', delay: '-2.7s', dur: '5.4s' },
  { left: '54.5%', top: '17%', s: 1.2, c: '#fffbf2', delay: '-1.2s', dur: '6.8s' },
  { left: '66.0%', top: '21%', s: 1.0, c: '#e6f0ff', delay: '-3.1s', dur: '5.8s' },
  { left: '74.5%', top: '12%', s: 1.1, c: '#ffffff', delay: '-0.9s', dur: '6.0s' },
  { left: '85.5%', top: '15%', s: 1.1, c: '#fff9ed', delay: '-2.2s', dur: '6.4s' },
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

  // Mosque & street lights stay strictly OFF during sunrise, day, and pre-Maghrib sunset.
  const lightsOn = realisticSky.lanternOpacity;
  const dayPhotoOpacity =
    realisticSky.stage === 'day' || realisticSky.stage === 'sunrise'
      ? 1
      : realisticSky.stage === 'sunset'
      ? clamp01(1 - lightsOn)
      : realisticSky.stage === 'dawn'
      ? clamp01(1 - lightsOn)
      : 0;

  const fajrPhotoOpacity =
    realisticSky.stage === 'dawn' ? clamp01(lightsOn) : 0;

  const maghribPhotoOpacity =
    realisticSky.stage === 'sunset'
      ? clamp01(lightsOn)
      : realisticSky.stage === 'dusk'
      ? clamp01(realisticSky.sunsetGlow / 0.56)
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

          {/* Layer 4: Sunlit Unlit Mosque & Village (Remains Unlit During Sunrise, Day & Pre-Maghrib Sunset) */}
          {dayPhotoOpacity > 0.01 && (
            <img
              src={prayerSkyDayImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                opacity: dayPhotoOpacity,
                filter:
                  lightsOn <= 0.02 && realisticSky.dayOpacity < 0.98
                    ? `brightness(${(0.58 + realisticSky.dayOpacity * 0.42).toFixed(2)}) saturate(${(
                        1.18 - realisticSky.dayOpacity * 0.12
                      ).toFixed(2)})`
                    : undefined,
              }}
              className="absolute inset-0 w-full h-full object-cover select-none contrast-[1.03] saturate-[1.06] transition-[opacity,filter] duration-1000"
            />
          )}

          {/* Pixel-Exact Sky-Masked Celestial & Horizon Glow Layers (Locked Inside Ken Burns Container Behind Minarets, Dome & Zagros Ridges) */}
          <div
            aria-hidden="true"
            style={{
              WebkitMaskImage: "url('/app-assets/masks/sky_mask_kurdistan.png')",
              maskImage: "url('/app-assets/masks/sky_mask_kurdistan.png')",
              WebkitMaskSize: 'cover',
              maskSize: 'cover',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
            className="pointer-events-none absolute inset-0"
          >
            {/* Atmospheric Sunrise Horizon Wash Behind Left Zagros Gap */}
            {realisticSky.sunriseGlow > 0.02 && (
              <div
                style={{
                  opacity: realisticSky.sunriseGlow * 0.92,
                  background:
                    'radial-gradient(ellipse 88% 58% at 44% 48%, rgba(255,214,130,0.56) 0%, rgba(251,146,60,0.28) 44%, rgba(190,108,132,0.12) 72%, transparent 92%), linear-gradient(180deg, rgba(253,186,116,0.14) 0%, rgba(251,146,60,0.18) 38%, transparent 60%)',
                }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
              />
            )}

            {/* Atmospheric Sunset Saffron-Amber Horizon Wash Behind Right Zagros Ridge */}
            {realisticSky.sunsetGlow > 0.02 && (
              <div
                style={{
                  opacity: realisticSky.sunsetGlow * 0.95,
                  background:
                    'radial-gradient(ellipse 90% 60% at 86% 49%, rgba(255,190,92,0.6) 0%, rgba(234,88,12,0.36) 42%, rgba(153,27,76,0.18) 68%, transparent 92%), linear-gradient(180deg, rgba(234,88,12,0.18) 0%, rgba(251,146,60,0.22) 42%, transparent 62%)',
                }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
              />
            )}

            {/* Solar Disc Gliding Left -> Right Over Duhok Valley & Setting Smoothly Behind Far Right Zagros Ridge */}
            <RealisticSun
              stage={realisticSky.stage}
              opacity={realisticSky.sunOpacity}
              x={valleySun.x}
              y={valleySun.y}
              className="scale-[0.72] sm:scale-[0.86]"
            />

            {/* Subtle Pinpoint Night Twinkles Blending With the Real Sky */}
            {realisticSky.starOpacity > 0.04 && (
              <div
                style={{ opacity: realisticSky.starOpacity * 0.55 }}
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
                      boxShadow: `0 0 2px ${star.c}88`,
                      animationDelay: star.delay,
                      animationDuration: star.dur,
                    }}
                    className="hero-real-star absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                  />
                ))}
              </div>
            )}

            {/* Real Astronomical Lunar Phase in Open Right Sky (Strictly Hidden While Sun Is Up) */}
            {showMoon && (
              <div
                style={{ left: '78%', top: '28%' }}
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
          </div>
        </div>
      )}

      {/* Living Valley Atmosphere & Architectural Uplighting */}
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

        {/* Clear Unobstructed Zagros Mountain Ridges — Zero Artificial Mist or Horizon Haze */}

        {/* Photorealistic Stone Mosque Architectural Uplighting (Pixel-Locked & Feathered, Strictly After Maghrib) */}
        {realisticSky.lanternOpacity > 0.04 && (
          <div
            style={{ opacity: realisticSky.lanternOpacity * 0.7 }}
            className="absolute inset-0 transition-opacity duration-1000"
          >
            {/* Subtle Valley Mist Scattering Around the Illuminated Stone Mosque */}
            <span
              style={{
                left: '27.5%',
                top: '48.5%',
                background:
                  'radial-gradient(ellipse 64% 52% at 50% 62%, rgba(255,196,108,0.16) 0%, rgba(235,148,48,0.05) 52%, transparent 80%)',
              }}
              className="mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 w-64 h-40 rounded-full"
            />
            {/* Soft Feathered Upward Stone-Minaret Floodlight Washes (Zero Hard Polygon Edges) */}
            {[
              { left: '19.5%', top: '26.5%', w: 'w-6 h-12', delay: '0s' },
              { left: '19.2%', top: '47.5%', w: 'w-8 h-14', delay: '-2.1s' },
              { left: '34.9%', top: '34.8%', w: 'w-5.5 h-10', delay: '-1.1s' },
              { left: '35.0%', top: '49.2%', w: 'w-7 h-12', delay: '-2.9s' },
            ].map((beam, idx) => (
              <span
                key={`k-beam-${idx}`}
                style={{
                  left: beam.left,
                  top: beam.top,
                  animationDelay: beam.delay,
                  background:
                    'radial-gradient(ellipse 52% 88% at 50% 78%, rgba(255,212,130,0.28) 0%, rgba(242,158,52,0.1) 48%, transparent 82%)',
                }}
                className={`mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${beam.w}`}
              />
            ))}
            {/* Exact Pixel-Aligned Sherefe Gallery Ring Highlights */}
            {[
              { left: '19.5%', top: '27.8%', w: 'w-3 h-[2px]', delay: '-0.6s' },
              { left: '34.9%', top: '36.0%', w: 'w-2.5 h-[2px]', delay: '-1.9s' },
            ].map((ring, idx) => (
              <span
                key={`k-ring-${idx}`}
                style={{
                  left: ring.left,
                  top: ring.top,
                  animationDelay: ring.delay,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,228,170,0.72) 28%, rgba(255,244,206,0.84) 50%, rgba(255,228,170,0.72) 72%, transparent 100%)',
                  boxShadow: '0 0 5px rgba(255,192,88,0.42)',
                }}
                className={`mix-blend-screen mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${ring.w}`}
              />
            ))}
            {/* Exact Pixel-Aligned Porch Arch Lamps & Prayer-Hall Window Spills */}
            {[
              { left: '30.0%', top: '51.4%', size: 'w-5 h-5', delay: '-0.4s' },
              { left: '34.1%', top: '52.8%', size: 'w-5.5 h-5.5', delay: '-1.7s' },
              { left: '22.0%', top: '61.2%', size: 'w-3.5 h-5', delay: '-1.0s' },
              { left: '24.7%', top: '64.0%', size: 'w-3.5 h-5', delay: '-2.2s' },
              { left: '29.4%', top: '63.0%', size: 'w-3.5 h-5', delay: '-0.8s' },
            ].map((pool, idx) => (
              <span
                key={`k-pool-${idx}`}
                style={{
                  left: pool.left,
                  top: pool.top,
                  animationDelay: pool.delay,
                  background:
                    'radial-gradient(ellipse, rgba(255,216,138,0.28) 0%, rgba(235,146,44,0.09) 55%, transparent 82%)',
                }}
                className={`mix-blend-screen mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${pool.size}`}
              />
            ))}
            {/* Exact Pixel-Aligned Minaret Base Floodlight Cores */}
            {[
              { left: '19.2%', top: '51.2%', delay: '-0.5s' },
              { left: '35.0%', top: '52.9%', delay: '-1.8s' },
            ].map((base, idx) => (
              <span
                key={`k-base-${idx}`}
                style={{
                  left: base.left,
                  top: base.top,
                  animationDelay: base.delay,
                  background:
                    'radial-gradient(circle, rgba(255,242,196,0.72) 0%, rgba(245,168,46,0.18) 54%, transparent 82%)',
                }}
                className="mix-blend-screen mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

KurdistanPrayerScene.displayName = 'KurdistanPrayerScene';
