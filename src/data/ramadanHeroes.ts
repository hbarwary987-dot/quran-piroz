export interface HeroPoint {
  left: string;
  top: string;
}

export interface HeroStar extends HeroPoint {
  s: number;
  c: string;
  delay: string;
  dur: string;
  glint?: boolean;
}

export interface HeroLantern extends HeroPoint {
  halo: string;
  core: string;
  delay: string;
}

export interface HeroMosqueGlow extends HeroPoint {
  w: string;
  h: string;
  color: 'amber' | 'gold' | 'emerald';
  alpha: number;
  delay: string;
}

export interface RamadanHeroTheme {
  id: string;
  index: number;
  labelKu: string;
  dayImg: string;
  nightImg: string;
  /** Pixel-exact RGBA alpha mask (white opaque = open sky) keeping sun, moon, glows & stars behind every minaret, dome, mountain & arch */
  skyMaskImg?: string;
  /** True when the night photograph already contains a baked crescent moon (avoids duplicate moon) */
  hasBakedMoon: boolean;
  /** Open sky placement for live astronomical moon when hasBakedMoon is false */
  moonPos: HeroPoint;
  /** Solar arc bounds strictly inside the open sky arch/horizon (%) */
  sunArc: {
    xMin: number;
    xMax: number;
    horizonY: number;
    horizonYRight?: number;
    peakY: number;
    arcPower?: number;
    usePhysicalOcclusion?: boolean;
    clipPath: string;
  };
  horizonGlowY: number;
  stars: readonly HeroStar[];
  mosqueGlows: readonly HeroMosqueGlow[];
  lanterns: readonly HeroLantern[];
  galleryRings?: readonly { left: string; top: string; w: string; delay: string }[];
  quranGlow: HeroPoint;
  motes: readonly { left: string; top: string; delay: string; size: string }[];
}

export const RAMADAN_HERO_STORAGE_KEY = 'quran_ramadan_hero_theme_v2';

export const RAMADAN_HERO_THEMES: readonly RamadanHeroTheme[] = [
  {
    id: 'cappadocia',
    index: 22,
    labelKu: 'کەپادۆکیا',
    dayImg: '/app-assets/images/ramadan_22_cappadocia_day.jpg',
    nightImg: '/app-assets/images/ramadan_22_cappadocia_night.jpg',
    skyMaskImg: '/app-assets/masks/sky_mask_cappadocia.png',
    hasBakedMoon: false,
    moonPos: { left: '69.0%', top: '18.5%' },
    sunArc: {
      xMin: 24.0,
      xMax: 86.0,
      horizonY: 39.8,
      horizonYRight: 36.8,
      peakY: 13.5,
      arcPower: 1.65,
      usePhysicalOcclusion: true,
      clipPath:
        'polygon(22.1% 34.1%, 25.0% 22.2%, 27.5% 17.5%, 30.0% 14.7%, 32.5% 12.2%, 35.0% 10.3%, 37.5% 8.8%, 40.0% 7.5%, 42.5% 6.6%, 45.0% 5.6%, 47.5% 5.0%, 50.0% 4.4%, 52.5% 4.1%, 55.0% 3.8%, 57.5% 3.4%, 60.0% 3.4%, 62.5% 3.8%, 65.0% 4.1%, 67.5% 4.7%, 70.0% 5.0%, 72.5% 5.9%, 75.0% 6.9%, 77.5% 7.8%, 80.0% 9.4%, 82.5% 10.9%, 85.0% 13.1%, 87.5% 15.3%, 90.0% 18.8%, 92.5% 23.1%, 93.8% 27.5%, 93.8% 30.0%, 92.5% 31.9%, 90.0% 32.2%, 87.5% 32.5%, 85.0% 32.8%, 82.5% 33.1%, 80.0% 33.4%, 77.5% 33.4%, 75.0% 34.1%, 72.5% 35.3%, 70.0% 36.6%, 67.5% 37.2%, 65.0% 38.1%, 62.5% 38.8%, 60.0% 39.4%, 57.5% 39.4%, 55.0% 38.8%, 54.4% 38.5%, 53.8% 37.5%, 53.4% 35.6%, 53.0% 35.6%, 52.7% 37.5%, 52.3% 38.1%, 50.0% 37.5%, 47.5% 37.2%, 45.0% 36.9%, 42.5% 37.2%, 40.0% 37.2%, 37.5% 37.2%, 35.0% 37.2%, 32.5% 37.2%, 30.0% 37.2%, 27.5% 37.2%, 25.0% 37.5%, 22.1% 37.5%)',
    },
    horizonGlowY: 36,
    stars: [
      { left: '41%', top: '16%', s: 1.2, c: '#eef6ff', delay: '-0.5s', dur: '5.8s' },
      { left: '53%', top: '11%', s: 1.4, c: '#fff8e7', delay: '-1.7s', dur: '6.3s', glint: true },
      { left: '62%', top: '23%', s: 1.1, c: '#e0f2fe', delay: '-2.3s', dur: '5.3s' },
      { left: '34%', top: '26%', s: 1.1, c: '#dbeafe', delay: '-1.1s', dur: '5.7s' },
      { left: '78%', top: '21%', s: 1.2, c: '#fffdf5', delay: '-2.9s', dur: '6.0s' },
      { left: '47%', top: '25%', s: 1.0, c: '#eef6ff', delay: '-0.8s', dur: '5.4s' },
    ],
    mosqueGlows: [
      { left: '58.6%', top: '57.1%', w: 'w-28', h: 'h-16', color: 'amber', alpha: 0.17, delay: '-0.4s' },
      { left: '60.0%', top: '53.5%', w: 'w-20', h: 'h-11', color: 'gold', alpha: 0.11, delay: '-1.8s' },
      { left: '53.2%', top: '49.6%', w: 'w-7', h: 'h-14', color: 'gold', alpha: 0.22, delay: '-1.1s' },
      { left: '81.5%', top: '61.2%', w: 'w-8', h: 'h-6', color: 'amber', alpha: 0.16, delay: '-2.4s' },
    ],
    galleryRings: [
      { left: '53.2%', top: '45.5%', w: 'w-4 h-[2px]', delay: '-0.7s' },
    ],
    lanterns: [
      { left: '12.3%', top: '66.7%', halo: 'w-11 h-14', core: 'w-2.5 h-3.5', delay: '-0.2s' },
      { left: '71.7%', top: '72.9%', halo: 'w-10 h-13', core: 'w-2 h-3', delay: '-1.5s' },
    ],
    quranGlow: { left: '52.5%', top: '68.5%' },
    motes: [
      { left: '47%', top: '63%', delay: '-0.3s', size: 'w-1 h-1' },
      { left: '54%', top: '61%', delay: '-1.8s', size: 'w-1.5 h-1.5' },
      { left: '60%', top: '65%', delay: '-2.9s', size: 'w-1 h-1' },
    ],
  },
  {
    id: 'istanbul',
    index: 2,
    labelKu: 'ئیستانبۆل',
    dayImg: '/app-assets/images/ramadan_hero_02_istanbul_day.jpg',
    nightImg: '/app-assets/images/ramadan_hero_02_istanbul_night.jpg',
    skyMaskImg: '/app-assets/masks/sky_mask_istanbul.png',
    hasBakedMoon: false,
    moonPos: { left: '34.0%', top: '14.5%' },
    sunArc: {
      xMin: 23,
      xMax: 77,
      horizonY: 43,
      peakY: 13,
      usePhysicalOcclusion: true,
      clipPath: 'inset(0% 18% 55% 18%)',
    },
    horizonGlowY: 43,
    stars: [
      { left: '48%', top: '14%', s: 1.2, c: '#eef6ff', delay: '-0.6s', dur: '5.8s' },
      { left: '62%', top: '19%', s: 1.4, c: '#fff8e7', delay: '-1.8s', dur: '6.3s', glint: true },
      { left: '70%', top: '12%', s: 1.1, c: '#dbeafe', delay: '-2.4s', dur: '5.3s' },
      { left: '28%', top: '24%', s: 1.2, c: '#fffdf5', delay: '-1.1s', dur: '5.6s' },
    ],
    mosqueGlows: [
      { left: '37.1%', top: '43.2%', w: 'w-28', h: 'h-16', color: 'amber', alpha: 0.16, delay: '-0.4s' },
      { left: '66.8%', top: '44.8%', w: 'w-32', h: 'h-18', color: 'amber', alpha: 0.18, delay: '-1.7s' },
      { left: '55.0%', top: '42.8%', w: 'w-8', h: 'h-12', color: 'gold', alpha: 0.22, delay: '-0.9s' },
      { left: '74.0%', top: '45.5%', w: 'w-8', h: 'h-12', color: 'gold', alpha: 0.22, delay: '-2.3s' },
    ],
    lanterns: [
      { left: '7.2%', top: '30.2%', halo: 'w-8 h-10', core: 'w-2 h-2.5', delay: '-0.3s' },
      { left: '16.2%', top: '33.6%', halo: 'w-7 h-9', core: 'w-1.5 h-2', delay: '-1.4s' },
      { left: '22.2%', top: '35.5%', halo: 'w-6 h-8', core: 'w-1.5 h-2', delay: '-2.1s' },
      { left: '93.1%', top: '30.3%', halo: 'w-8 h-10', core: 'w-2 h-2.5', delay: '-0.8s' },
      { left: '83.8%', top: '33.7%', halo: 'w-7 h-9', core: 'w-1.5 h-2', delay: '-1.9s' },
      { left: '78.2%', top: '35.5%', halo: 'w-6 h-8', core: 'w-1.5 h-2', delay: '-2.7s' },
    ],
    quranGlow: { left: '50%', top: '66%' },
    motes: [
      { left: '44%', top: '62%', delay: '0s', size: 'w-1 h-1' },
      { left: '52%', top: '59%', delay: '-1.6s', size: 'w-1.5 h-1.5' },
      { left: '57%', top: '63%', delay: '-2.9s', size: 'w-1 h-1' },
    ],
  },
  {
    id: 'old_cairo',
    index: 4,
    labelKu: 'قاهیرە',
    dayImg: '/app-assets/images/ramadan_hero_04_cairo_day.jpg',
    nightImg: '/app-assets/images/ramadan_hero_04_cairo_night.jpg',
    skyMaskImg: '/app-assets/masks/sky_mask_cairo.png',
    hasBakedMoon: false,
    moonPos: { left: '70.5%', top: '13.0%' },
    sunArc: {
      xMin: 24,
      xMax: 84,
      horizonY: 50,
      peakY: 16,
      usePhysicalOcclusion: true,
      clipPath: 'inset(0% 10% 48% 16%)',
    },
    horizonGlowY: 48,
    stars: [
      { left: '42%', top: '16%', s: 1.2, c: '#eef6ff', delay: '-0.3s', dur: '5.7s' },
      { left: '54%', top: '12%', s: 1.4, c: '#fff8e7', delay: '-1.6s', dur: '6.2s', glint: true },
      { left: '63%', top: '21%', s: 1.1, c: '#e0f2fe', delay: '-2.5s', dur: '5.1s' },
    ],
    mosqueGlows: [
      { left: '40.6%', top: '65.1%', w: 'w-28', h: 'h-18', color: 'amber', alpha: 0.16, delay: '-0.6s' },
      { left: '57.0%', top: '64.0%', w: 'w-20', h: 'h-14', color: 'amber', alpha: 0.15, delay: '-1.4s' },
      { left: '60.4%', top: '53.0%', w: 'w-6', h: 'h-12', color: 'gold', alpha: 0.2, delay: '-1.9s' },
      { left: '30.8%', top: '47.1%', w: 'w-6', h: 'h-14', color: 'gold', alpha: 0.2, delay: '-1.0s' },
    ],
    lanterns: [
      { left: '8.9%', top: '20.1%', halo: 'w-11 h-14', core: 'w-2.5 h-3.5', delay: '0s' },
      { left: '27.2%', top: '28.8%', halo: 'w-9 h-12', core: 'w-2 h-2.5', delay: '-1.3s' },
      { left: '72.6%', top: '81.9%', halo: 'w-12 h-15', core: 'w-3 h-3.5', delay: '-2.1s' },
    ],
    quranGlow: { left: '50%', top: '79%' },
    motes: [
      { left: '46%', top: '74%', delay: '-0.2s', size: 'w-1 h-1' },
      { left: '54%', top: '72%', delay: '-1.7s', size: 'w-1.5 h-1.5' },
      { left: '61%', top: '76%', delay: '-2.8s', size: 'w-1 h-1' },
    ],
  },
];
