import React from 'react';
import { MoonPhaseInfo, RealisticSkyState } from '../services/prayerApi';
import { RamadanHeroTheme } from '../data/ramadanHeroes';
import { RealisticMoon, RealisticSun } from './RealisticSkyCelestials';

interface RamadanHeroSceneProps {
  theme: RamadanHeroTheme;
  realisticSky: RealisticSkyState;
  moonPhaseInfo: MoonPhaseInfo;
  isHeroDayMode: boolean;
  alt: string;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function getGlowGradient(color: 'amber' | 'gold' | 'emerald', alpha: number): string {
  if (color === 'emerald') {
    return `radial-gradient(ellipse 64% 58% at 50% 60%, rgba(52,211,153,${alpha.toFixed(2)}) 0%, rgba(245,214,132,${(alpha * 0.35).toFixed(2)}) 50%, transparent 80%)`;
  }
  if (color === 'gold') {
    return `radial-gradient(ellipse 52% 84% at 50% 70%, rgba(255,228,160,${alpha.toFixed(2)}) 0%, rgba(251,188,76,${(alpha * 0.35).toFixed(2)}) 50%, transparent 84%)`;
  }
  return `radial-gradient(ellipse 60% 54% at 50% 62%, rgba(255,214,132,${alpha.toFixed(2)}) 0%, rgba(235,176,84,${(alpha * 0.38).toFixed(2)}) 50%, transparent 80%)`;
}

/**
 * Automated Day -> Sunrise -> Midday -> Sunset -> Night Ramadan Quran Hero Renderer.
 * Strictly keeps ALL mosque, minaret, city, and lantern lights OFF during sunrise, day,
 * and pre-Maghrib sunset; smoothly ignites lamps after Maghrib while sun vanishes at sunset.
 */
export const RamadanHeroScene: React.FC<RamadanHeroSceneProps> = React.memo(
  ({ theme, realisticSky, moonPhaseInfo, isHeroDayMode, alt }) => {
    // Normalize horizontal solar arc (0..1) cleanly inside each card's arch/sky window
    const rawT = clamp01((realisticSky.sunX - 9.5) / (92.5 - 9.5));
    const sunX = theme.sunArc.xMin + rawT * (theme.sunArc.xMax - theme.sunArc.xMin);
    const localHorizonY =
      theme.sunArc.horizonYRight !== undefined
        ? theme.sunArc.horizonY + (theme.sunArc.horizonYRight - theme.sunArc.horizonY) * rawT
        : theme.sunArc.horizonY;
    const arcPower = theme.sunArc.arcPower ?? 0.82;
    const sunY =
      localHorizonY -
      Math.pow(Math.sin(rawT * Math.PI), arcPower) * (localHorizonY - theme.sunArc.peakY);

    // When a pixel-exact mountain + minaret + arch clipPath physically occludes the sun,
    // keep full realistic brightness right down behind both mountain ridges; strictly hide at Maghrib.
    const hasSkyMask = Boolean(theme.skyMaskImg);
    const horizonVisibility =
      hasSkyMask || theme.sunArc.usePhysicalOcclusion
        ? 1
        : realisticSky.stage === 'sunrise' || realisticSky.stage === 'sunset'
        ? clamp01(Math.sin(rawT * Math.PI) * 3.1)
        : 1;
    const effectiveSunOpacity = realisticSky.sunOpacity * horizonVisibility;

    const showLiveMoon =
      !theme.hasBakedMoon &&
      moonPhaseInfo.isVisible &&
      realisticSky.sunOpacity <= 0.02 &&
      realisticSky.moonSkyOpacity > 0.04;

    const skyMaskStyle: React.CSSProperties | undefined = theme.skyMaskImg
      ? {
          WebkitMaskImage: `url(${theme.skyMaskImg})`,
          maskImage: `url(${theme.skyMaskImg})`,
          WebkitMaskSize: 'cover',
          maskSize: 'cover',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
        }
      : undefined;

    const activeBackdrop = isHeroDayMode ? theme.dayImg : theme.nightImg;

    return (
      <>
        {/* Desktop Wide Ambient Blurred Sanctuary Backdrop */}
        <img
          src={activeBackdrop}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={`hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 blur-md select-none transition-opacity duration-700 ${
            isHeroDayMode
              ? 'brightness-[0.4] saturate-[1.08]'
              : 'brightness-[0.3] saturate-[1.15]'
          }`}
        />
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#02120d]/92 via-transparent to-[#02120d]/92"
        />

        {/* Crisp Pixel-Locked 3:4 Window Portal — Full Architecture, City & Open Quran Unobstructed */}
        <div className="relative z-10 w-full aspect-[3/4] sm:w-[424px] lg:w-[454px] sm:mx-auto sm:border-x sm:border-[#fae39c]/36 sm:shadow-[0_0_72px_rgba(0,0,0,0.94)] overflow-hidden">
          {/* Base Unlit Day Photograph (Stays Pure Unlit Until After Maghrib So All Lamps Stay OFF All Day) */}
          <div
            className="absolute inset-0 transition-[filter,opacity] duration-1000 contrast-[1.03] saturate-[1.06]"
            style={{
              filter:
                realisticSky.lanternOpacity <= 0.02 && realisticSky.dayOpacity < 0.98
                  ? `brightness(${(0.58 + realisticSky.dayOpacity * 0.42).toFixed(2)}) saturate(${(
                      1.18 - realisticSky.dayOpacity * 0.12
                    ).toFixed(2)})`
                  : undefined,
            }}
          >
            <img
              src={theme.dayImg}
              alt={realisticSky.lanternOpacity > 0.5 ? '' : alt}
              aria-hidden={realisticSky.lanternOpacity > 0.5}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none"
            />
          </div>

          {/* Natural Pre-Maghrib Twilight Darkening Veil (Smooth Fade Out As Lights Turn On After Maghrib) */}
          {realisticSky.dayOpacity < 0.96 && realisticSky.lanternOpacity < 0.45 && (
            <div
              aria-hidden="true"
              style={{
                opacity:
                  Math.max(0, Math.min(0.68, (1 - realisticSky.dayOpacity) * 0.78)) *
                  Math.max(0, 1 - realisticSky.lanternOpacity * 2.4),
                background:
                  'linear-gradient(180deg, rgba(12,34,58,0.86) 0%, rgba(34,48,72,0.52) 34%, rgba(148,68,46,0.22) 50%, rgba(14,26,30,0.52) 74%, rgba(6,18,16,0.68) 100%)',
              }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Crossfaded Illuminated Night Photograph (Strictly Turns ON After Maghrib) */}
          {realisticSky.lanternOpacity > 0.02 && (
            <div
              className="absolute inset-0 transition-opacity duration-1000 contrast-[1.03] saturate-[1.06]"
              style={{ opacity: realisticSky.lanternOpacity }}
            >
              <img
                src={theme.nightImg}
                alt={alt}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover select-none"
              />
            </div>
          )}

          {/* Soft Golden Morning / Midday Sunbeam Wash */}
          {realisticSky.dayOpacity > 0.15 && (
            <div
              aria-hidden="true"
              style={{
                opacity: realisticSky.dayOpacity * 0.24,
                background:
                  'linear-gradient(128deg, rgba(255,232,164,0.32) 0%, rgba(250,204,92,0.1) 34%, transparent 64%)',
              }}
              className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
            />
          )}

          {/* Pixel-Exact Sky-Masked Celestial & Atmospheric Layers (Strictly Behind Every Minaret, Dome, Mountain, Lantern & Arch) */}
          <div
            aria-hidden="true"
            style={skyMaskStyle}
            className="pointer-events-none absolute inset-0"
          >
            {/* Realistic Sunrise Atmospheric Horizon Scattering */}
            {realisticSky.sunriseGlow > 0.02 && (
              <div
                style={{
                  opacity: realisticSky.sunriseGlow * 0.85,
                  clipPath: !hasSkyMask && theme.sunArc.usePhysicalOcclusion ? theme.sunArc.clipPath : undefined,
                  background: `radial-gradient(ellipse 76% 42% at 30% ${theme.horizonGlowY}%, rgba(255,220,142,0.48) 0%, rgba(251,146,60,0.22) 45%, transparent 80%)`,
                }}
                className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
              />
            )}

            {/* Realistic Sunset Saffron-Crimson Horizon Scattering */}
            {realisticSky.sunsetGlow > 0.02 && (
              <div
                style={{
                  opacity: realisticSky.sunsetGlow * 0.88,
                  clipPath: !hasSkyMask && theme.sunArc.usePhysicalOcclusion ? theme.sunArc.clipPath : undefined,
                  background: `radial-gradient(ellipse 78% 44% at 78% ${theme.horizonGlowY}%, rgba(255,190,94,0.52) 0%, rgba(234,88,12,0.28) 44%, rgba(153,27,76,0.14) 70%, transparent 86%)`,
                }}
                className="mix-blend-screen pointer-events-none absolute inset-0 transition-opacity duration-1000"
              />
            )}

            {/* Live Astronomical Sun Strictly Masked Behind Arch, Mountains, Domes & Minaret Spires */}
            {effectiveSunOpacity > 0.02 && (
              <div
                style={{ clipPath: hasSkyMask ? undefined : theme.sunArc.clipPath }}
                className="pointer-events-none absolute inset-0"
              >
                <RealisticSun
                  stage={realisticSky.stage}
                  opacity={effectiveSunOpacity}
                  x={sunX}
                  y={sunY}
                />
              </div>
            )}

            {/* Delicate Twinkling Pinpoint Night Stars Strictly in Clear Sky */}
            {realisticSky.starOpacity > 0.04 && (
              <div
                style={{
                  opacity: realisticSky.starOpacity * 0.72,
                  clipPath: !hasSkyMask && theme.sunArc.usePhysicalOcclusion ? theme.sunArc.clipPath : undefined,
                }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
              >
                {theme.stars.map((star, idx) => (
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
                        <span className="absolute w-3 h-[0.6px] bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                        <span className="absolute h-3 w-[0.6px] bg-gradient-to-b from-transparent via-white/55 to-transparent" />
                      </>
                    )}
                  </span>
                ))}
              </div>
            )}

            {/* Live Astronomical Moon Synced to Tonight's True Lunar Phase (Only When Night Photo Has No Baked Moon) */}
            {showLiveMoon && (
              <div
                style={{ left: theme.moonPos.left, top: theme.moonPos.top }}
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

          {/* Photorealistic Pixel-Locked Mosque Uplighting & Hanging/Street Lanterns (Strictly After Maghrib) */}
          {realisticSky.lanternOpacity > 0.04 && (
            <div
              aria-hidden="true"
              style={{ opacity: realisticSky.lanternOpacity * 0.72 }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            >
              {theme.mosqueGlows.map((glow, idx) => (
                <span
                  key={`mg-${idx}`}
                  style={{
                    left: glow.left,
                    top: glow.top,
                    animationDelay: glow.delay,
                    background: getGlowGradient(glow.color, glow.alpha),
                  }}
                  className={`mix-blend-screen mosque-uplight-breath absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${glow.w} ${glow.h}`}
                />
              ))}

              {theme.galleryRings?.map((ring, idx) => (
                <span
                  key={`gr-${idx}`}
                  style={{
                    left: ring.left,
                    top: ring.top,
                    animationDelay: ring.delay,
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,234,178,0.74) 28%, rgba(255,248,218,0.88) 50%, rgba(255,234,178,0.74) 72%, transparent 100%)',
                    boxShadow: '0 0 5px rgba(255,208,112,0.44)',
                  }}
                  className={`mix-blend-screen mosque-wall-lamp absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${ring.w}`}
                />
              ))}

              {theme.lanterns.map((lamp, idx) => (
                <div
                  key={`ln-${idx}`}
                  style={{ left: lamp.left, top: lamp.top }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                >
                  <div
                    style={{
                      animationDelay: lamp.delay,
                      background:
                        'radial-gradient(ellipse 65% 75% at 50% 42%, rgba(255,206,104,0.34) 0%, rgba(245,146,24,0.12) 54%, transparent 82%)',
                    }}
                    className={`mix-blend-screen royal-lantern-light rounded-full ${lamp.halo}`}
                  />
                  <div
                    style={{
                      animationDelay: lamp.delay,
                      background:
                        'radial-gradient(circle, rgba(255,246,210,0.72) 0%, rgba(251,182,48,0.22) 58%, transparent 82%)',
                    }}
                    className={`royal-candle-core absolute rounded-full ${lamp.core}`}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Warm Reverent Glow Lifting the Open Gilded Quran (Strictly Night / After Maghrib) */}
          {realisticSky.lanternOpacity > 0.04 && (
            <div
              aria-hidden="true"
              style={{
                left: theme.quranGlow.left,
                top: theme.quranGlow.top,
                opacity: realisticSky.lanternOpacity * 0.85,
                background:
                  'radial-gradient(ellipse, rgba(255,236,158,0.34) 0%, rgba(217,119,6,0.11) 48%, transparent 76%)',
              }}
              className="mix-blend-screen mosque-uplight-breath pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-40 sm:w-48 h-24 rounded-full transition-opacity duration-1000"
            />
          )}

          {/* Serene Floating Golden Motes Rising Over the Open Mushaf */}
          {realisticSky.lanternOpacity > 0.08 &&
            theme.motes.map((mote, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                style={{
                  left: mote.left,
                  top: mote.top,
                  animationDelay: mote.delay,
                  opacity: realisticSky.lanternOpacity * 0.82,
                }}
                className={`royal-mote pointer-events-none absolute ${mote.size} rounded-full bg-[#fff8dc] shadow-[0_0_10px_#fae39c]`}
              />
            ))}

          {/* Subtle Inner Vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_30px_rgba(0,0,0,0.34)]"
          />

          {/* Soft Bottom Melt Seamless Fade Under the Emerald Marble Sill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#02120d] via-[#02120d]/55 to-transparent z-10"
          />
        </div>
      </>
    );
  }
);

RamadanHeroScene.displayName = 'RamadanHeroScene';
