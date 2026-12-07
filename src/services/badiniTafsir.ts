import { SURAHS } from '../data/surahs';

const SURAH_GLOBAL_OFFSETS: Record<number, number> = (() => {
  const map: Record<number, number> = {};
  let offset = 0;
  for (const s of SURAHS) {
    map[s.number] = offset;
    offset += s.ayahCount;
  }
  return map;
})();

let cachedBadiniLines: string[] | null = null;
let badiniLinesPromise: Promise<string[]> | null = null;

/**
 * Loads all 6,236 lines of Tafsira Sanahi (Badini Kurdish Tafsir by Mamosta Tahsin Ibrahim Doski)
 * from the bundled lazy chunk (automatically precached offline by PWA Workbox).
 */
export async function loadBadiniTafsirLines(): Promise<string[]> {
  if (cachedBadiniLines && cachedBadiniLines.length >= 6236) {
    return cachedBadiniLines;
  }
  if (!badiniLinesPromise) {
    badiniLinesPromise = import('../data/tafsira_sanahi.txt?raw')
      .then((mod) => {
        const raw = typeof mod.default === 'string' ? mod.default : '';
        const lines = raw.split(/\r?\n/);
        if (lines.length < 6236) {
          throw new Error('Incomplete Badini Tafsir dataset');
        }
        cachedBadiniLines = lines;
        return lines;
      })
      .catch((err) => {
        badiniLinesPromise = null;
        throw err;
      });
  }
  return badiniLinesPromise;
}

export function getGlobalAyahIndex(
  surahNumber: number,
  numberInSurah: number,
  fallbackGlobalNumber?: number
): number {
  const offset = SURAH_GLOBAL_OFFSETS[surahNumber];
  if (typeof offset === 'number' && numberInSurah > 0) {
    return offset + numberInSurah;
  }
  return fallbackGlobalNumber ?? 1;
}

export function getBadiniTafsirForAyah(
  lines: string[],
  surahNumber: number,
  numberInSurah: number,
  fallbackGlobalNumber?: number
): string {
  const globalIdx = getGlobalAyahIndex(surahNumber, numberInSurah, fallbackGlobalNumber);
  return lines[globalIdx - 1]?.trim() ?? '';
}
