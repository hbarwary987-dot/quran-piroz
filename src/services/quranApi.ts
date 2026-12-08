import { AyahData, MushafPageData, SearchMatch, WordToken } from '../types/quran';
import { SURAHS } from '../data/surahs';
import {
  getAllCachedMushafPagesFromIDB,
  getMushafPageFromIDB,
  getPageWordsFromIDB,
  saveMushafPageToIDB,
  savePageWordsToIDB,
} from './offlineStorage';
import {
  getBadiniTafsirForAyah,
  loadBadiniTafsirLines,
} from './badiniTafsir';

export { loadBadiniTafsirLines };

const API_BASE = 'https://api.alquran.cloud/v1';

const surahCache = new Map<number, AyahData[]>();
const pageCache = new Map<number, MushafPageData>();

async function enrichPageWithBadini(page: MushafPageData): Promise<MushafPageData> {
  const needsBadini = page.ayahs.some((a) => !a.textKu || !a.textKu.trim());
  if (!needsBadini) return page;

  try {
    const badiniLines = await loadBadiniTafsirLines();
    let changed = false;
    const enrichedAyahs = page.ayahs.map((a) => {
      if (a.textKu && a.textKu.trim()) return a;
      const ku = getBadiniTafsirForAyah(badiniLines, a.surahNumber, a.numberInSurah, a.number);
      if (ku) {
        changed = true;
        return { ...a, textKu: ku };
      }
      return a;
    });
    if (!changed) return page;
    const updated: MushafPageData = { ...page, ayahs: enrichedAyahs };
    pageCache.set(page.pageNumber, updated);
    saveMushafPageToIDB(updated).catch(() => null);
    return updated;
  } catch {
    return page;
  }
}

/**
 * Unicode-aware Bismillah stripper: cleanly removes the prepended Bismillah from Ayah 1
 * of Surahs 2..114 (except Surah 9 At-Tawbah) regardless of diacritic/shadda ordering,
 * while leaving Surah 1 (Al-Fatiha) and Surah 27:30 intact.
 */
export function stripBismillahFromAyah1(
  text: string,
  surahNumber: number,
  numberInSurah: number
): string {
  if (surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) {
    return text;
  }

  const target = 'بسم الله الرحمن الرحيم';
  let tIdx = 0;
  let i = 0;

  while (i < text.length && tIdx < target.length) {
    const code = text.charCodeAt(i);
    const isMark =
      (code >= 0x064b && code <= 0x065f) ||
      code === 0x0670 ||
      code === 0x0640 ||
      (code >= 0x06d6 && code <= 0x06ed);

    if (isMark) {
      i++;
      continue;
    }

    let ch = text[i];
    if (ch === '\u0671') ch = 'ا'; // Alef Wasla -> Alef

    if (ch === target[tIdx]) {
      tIdx++;
      i++;
    } else if (target[tIdx] === ' ' && /\s/.test(ch)) {
      tIdx++;
      i++;
    } else {
      return text; // Mismatch -> leave untouched
    }
  }

  if (tIdx < target.length) return text;

  // Consume any trailing marks/spaces right after الرحيم
  while (i < text.length) {
    const code = text.charCodeAt(i);
    const isMark =
      (code >= 0x064b && code <= 0x065f) ||
      code === 0x0670 ||
      code === 0x0640 ||
      (code >= 0x06d6 && code <= 0x06ed);
    if (isMark || /\s/.test(text[i])) {
      i++;
    } else {
      break;
    }
  }

  return text.slice(i).trim();
}

interface RawApiAyah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
  surah?: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface RawEditionResponse {
  data: Array<{
    ayahs: RawApiAyah[];
    number?: number;
    name?: string;
    englishName?: string;
  }>;
}

const LEGACY_RECITER_MAP: Record<string, string> = {
  'ar.alafasy': 'Alafasy_128kbps',
  'ar.husary': 'Husary_128kbps',
  'ar.minshawi': 'Minshawy_Murattal_128kbps',
  'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
  'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps',
};

export function getAudioUrl(
  reciterId: string,
  globalAyahNumber: number,
  surahNumber?: number,
  ayahNumberInSurah?: number
): string {
  const folder = LEGACY_RECITER_MAP[reciterId] ?? reciterId;
  let sNum = surahNumber;
  let aNum = ayahNumberInSurah;
  if (!sNum || !aNum) {
    const resolved = resolveGlobalAyah(globalAyahNumber);
    sNum = resolved.surahNumber;
    aNum = resolved.numberInSurah;
  }
  const sPad = String(sNum).padStart(3, '0');
  const aPad = String(aNum).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${sPad}${aPad}.mp3`;
}

export function toArabicIndicNumber(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((d) => digits[Number(d)] ?? d)
    .join('');
}

export async function fetchSurahWithTranslations(surahNumber: number): Promise<AyahData[]> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;

  const sMeta = SURAHS.find((s) => s.number === surahNumber);
  const nextSMeta = SURAHS.find((s) => s.number === surahNumber + 1);
  const sEndPage = nextSMeta ? nextSMeta.startPage : 604;
  const tryLoadSurahFromIDB = async (): Promise<AyahData[] | null> => {
    if (!sMeta) return null;
    const collected: AyahData[] = [];
    for (let pg = sMeta.startPage; pg <= sEndPage; pg++) {
      const idbPg = pageCache.get(pg) ?? (await getMushafPageFromIDB(pg));
      if (!idbPg) return null;
      collected.push(...idbPg.ayahs.filter((a) => a.surahNumber === surahNumber));
    }
    return collected.length >= sMeta.ayahCount ? collected : null;
  };

  try {
    const editions = 'quran-uthmani,en.sahih';
    const [res, badiniLines] = await Promise.all([
      fetch(`${API_BASE}/surah/${surahNumber}/editions/${editions}`),
      loadBadiniTafsirLines().catch(() => [] as string[]),
    ]);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json: RawEditionResponse = await res.json();
    if (!json.data || json.data.length < 2) {
      throw new Error('Incomplete Surah editions data');
    }

    const [arEd, enEd] = json.data;
    const ayahs: AyahData[] = arEd.ayahs.map((arAyah, idx) => {
      const cleanArabic = stripBismillahFromAyah1(
        arAyah.text,
        surahNumber,
        arAyah.numberInSurah
      );
      const badiniText = getBadiniTafsirForAyah(
        badiniLines,
        surahNumber,
        arAyah.numberInSurah,
        arAyah.number
      );

      return {
        number: arAyah.number,
        numberInSurah: arAyah.numberInSurah,
        surahNumber,
        surahNameAr: arEd.name,
        surahNameEn: arEd.englishName,
        textAr: cleanArabic || arAyah.text,
        textKu: badiniText,
        textEn: enEd.ayahs[idx]?.text ?? '',
        tafsirAr: '',
        page: arAyah.page,
        juz: arAyah.juz,
        hizbQuarter: arAyah.hizbQuarter,
        sajda: Boolean(arAyah.sajda),
      };
    });

    surahCache.set(surahNumber, ayahs);
    return ayahs;
  } catch (err) {
    const offlineSurah = await tryLoadSurahFromIDB();
    if (offlineSurah) {
      const badiniLines = await loadBadiniTafsirLines().catch(() => [] as string[]);
      const healedSurah =
        badiniLines.length >= 6236
          ? offlineSurah.map((a) =>
              a.textKu && a.textKu.trim()
                ? a
                : {
                    ...a,
                    textKu: getBadiniTafsirForAyah(
                      badiniLines,
                      a.surahNumber,
                      a.numberInSurah,
                      a.number
                    ),
                  }
            )
          : offlineSurah;
      surahCache.set(surahNumber, healedSurah);
      return healedSurah;
    }
    throw err;
  }
}

const arTafsirPageCache = new Map<number, Map<number, string>>();

export async function fetchPageArabicTafsir(
  pageNumber: number
): Promise<Map<number, string>> {
  const cached = arTafsirPageCache.get(pageNumber);
  if (cached) return cached;

  const res = await fetch(`${API_BASE}/page/${pageNumber}/ar.muyassar`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const ayahs: RawApiAyah[] = json.data?.ayahs ?? [];
  const map = new Map<number, string>();
  for (const a of ayahs) {
    if (a.text) map.set(a.number, a.text);
  }
  arTafsirPageCache.set(pageNumber, map);
  return map;
}

export async function enrichPageWithArabicTafsir(
  page: MushafPageData
): Promise<MushafPageData> {
  const needsAr = page.ayahs.some((a) => !a.tafsirAr || !a.tafsirAr.trim());
  if (!needsAr) return page;

  try {
    const arMap = await fetchPageArabicTafsir(page.pageNumber);
    if (arMap.size === 0) return page;
    let changed = false;
    const enrichedAyahs = page.ayahs.map((a) => {
      if (a.tafsirAr && a.tafsirAr.trim()) return a;
      const tafsir = arMap.get(a.number) ?? '';
      if (tafsir) {
        changed = true;
        return { ...a, tafsirAr: tafsir };
      }
      return a;
    });
    if (!changed) return page;
    const updated: MushafPageData = { ...page, ayahs: enrichedAyahs };
    pageCache.set(page.pageNumber, updated);
    saveMushafPageToIDB(updated).catch(() => null);
    return updated;
  } catch {
    return page;
  }
}

export async function fetchMushafPage(pageNumber: number): Promise<MushafPageData> {
  const cached = pageCache.get(pageNumber);
  if (cached) return enrichPageWithBadini(cached);

  const idbCached = await getMushafPageFromIDB(pageNumber);
  if (idbCached && idbCached.ayahs.length > 0) {
    const enriched = await enrichPageWithBadini(idbCached);
    pageCache.set(pageNumber, enriched);
    return enriched;
  }

  const [arRes, enRes, arTafsirMap, badiniLines] = await Promise.all([
    fetch(`${API_BASE}/page/${pageNumber}/quran-uthmani`),
    fetch(`${API_BASE}/page/${pageNumber}/en.sahih`).catch(() => null),
    fetchPageArabicTafsir(pageNumber).catch(() => new Map<number, string>()),
    loadBadiniTafsirLines().catch(() => [] as string[]),
  ]);

  if (!arRes.ok) throw new Error(`HTTP ${arRes.status}`);

  const arJson = await arRes.json();
  const enJson = enRes && enRes.ok ? await enRes.json() : null;

  const arAyahs: RawApiAyah[] = arJson.data?.ayahs ?? [];
  const enAyahs: RawApiAyah[] = enJson?.data?.ayahs ?? [];

  const ayahs: AyahData[] = arAyahs.map((arAyah, idx) => {
    const sNum = arAyah.surah?.number ?? 1;
    const cleanArabic = stripBismillahFromAyah1(
      arAyah.text,
      sNum,
      arAyah.numberInSurah
    );
    const badiniText = getBadiniTafsirForAyah(
      badiniLines,
      sNum,
      arAyah.numberInSurah,
      arAyah.number
    );

    return {
      number: arAyah.number,
      numberInSurah: arAyah.numberInSurah,
      surahNumber: sNum,
      surahNameAr: arAyah.surah?.name ?? '',
      surahNameEn: arAyah.surah?.englishName ?? '',
      textAr: cleanArabic || arAyah.text,
      textKu: badiniText,
      textEn: enAyahs[idx]?.text ?? '',
      tafsirAr: arTafsirMap.get(arAyah.number) ?? '',
      page: arAyah.page,
      juz: arAyah.juz,
      hizbQuarter: arAyah.hizbQuarter,
      sajda: Boolean(arAyah.sajda),
    };
  });

  const result: MushafPageData = { pageNumber, ayahs };
  pageCache.set(pageNumber, result);
  saveMushafPageToIDB(result).catch(() => null);
  return result;
}

const pageWordsCache = new Map<number, Record<string, WordToken[]>>();

/**
 * Fetches word-by-word Uthmani + Tajweed tokens, 15-line Mushaf line numbers, end markers,
 * and exact 1-to-1 aligned word audio URLs for every verse on a Mushaf page.
 */
export async function fetchMushafPageWords(
  pageNumber: number
): Promise<Record<string, WordToken[]>> {
  const cached = pageWordsCache.get(pageNumber);
  if (cached) return cached;

  const idbWords = await getPageWordsFromIDB(pageNumber);
  if (idbWords && Object.keys(idbWords).length > 0) {
    pageWordsCache.set(pageNumber, idbWords);
    return idbWords;
  }

  const res = await fetch(
    `https://api.quran.com/api/v4/verses/by_page/${pageNumber}?words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number,page_number`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const verses: Array<{
    verse_key: string;
    words: Array<{
      id: number;
      position: number;
      audio_url: string | null;
      char_type_name: string;
      text_uthmani: string;
      text_uthmani_tajweed?: string;
      line_number?: number;
      transliteration?: { text?: string };
      translation?: { text?: string };
    }>;
  }> = json.verses ?? [];

  const map: Record<string, WordToken[]> = {};
  for (const v of verses) {
    const [sNumRaw, aNumRaw] = v.verse_key.split(':').map(Number);
    const sNum = sNumRaw || 1;
    const aNum = aNumRaw || 1;
    const sPad = String(sNum).padStart(3, '0');
    const aPad = String(aNum).padStart(3, '0');

    let sequentialWordIndex = 0;

    map[v.verse_key] = (v.words ?? [])
      .filter((w) => w.char_type_name === 'word' || w.char_type_name === 'end')
      .map((w) => {
        let resolvedAudioUrl: string | null = null;
        let fallbackAudioUrl: string | null = null;
        if (w.char_type_name === 'word') {
          sequentialWordIndex += 1;
          const wPad = String(sequentialWordIndex).padStart(3, '0');
          resolvedAudioUrl = `https://audios.quranwbw.com/words/${sNum}/${sPad}_${aPad}_${wPad}.mp3`;
          fallbackAudioUrl = `https://audio.qurancdn.com/wbw/${sPad}_${aPad}_${wPad}.mp3`;
        }

        return {
          id: w.id,
          position: w.position,
          textUthmani: w.text_uthmani,
          textTajweed: w.text_uthmani_tajweed ?? w.text_uthmani,
          audioUrl: resolvedAudioUrl,
          fallbackAudioUrl,
          transliteration: w.transliteration?.text ?? '',
          translationEn: w.translation?.text ?? '',
          charType: w.char_type_name,
          lineNumber: w.line_number ?? 1,
          verseKey: v.verse_key,
          surahNumber: sNum,
          ayahNumberInSurah: aNum,
        };
      });
  }

  pageWordsCache.set(pageNumber, map);
  savePageWordsToIDB(pageNumber, map).catch(() => null);
  return map;
}

/**
 * Maps a 1-indexed global Ayah number (1..6236) to its Surah & numberInSurah.
 */
function resolveGlobalAyah(globalNumber: number): {
  surahNumber: number;
  numberInSurah: number;
} {
  let remaining = globalNumber;
  for (const s of SURAHS) {
    if (remaining <= s.ayahCount) {
      return { surahNumber: s.number, numberInSurah: remaining };
    }
    remaining -= s.ayahCount;
  }
  return { surahNumber: 1, numberInSurah: 1 };
}

function normalizeKurdishSearch(text: string): string {
  return text
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ه‌/g, 'ە')
    .replace(/ه‍/g, 'ە')
    .replace(/\u200c/g, '')
    .toLowerCase();
}

export async function fetchAyahPageNumber(
  surahNumber: number,
  ayahNumber: number
): Promise<number> {
  if (ayahNumber <= 1) {
    return SURAHS.find((s) => s.number === surahNumber)?.startPage ?? 1;
  }
  const sMeta = SURAHS.find((s) => s.number === surahNumber);
  const nextSMeta = SURAHS.find((s) => s.number === surahNumber + 1);
  const sEndPage = nextSMeta ? nextSMeta.startPage : 604;
  if (sMeta) {
    for (let pg = sMeta.startPage; pg <= sEndPage; pg++) {
      const cached = pageCache.get(pg) ?? (await getMushafPageFromIDB(pg));
      if (cached) {
        const hit = cached.ayahs.find(
          (a) => a.surahNumber === surahNumber && a.numberInSurah === ayahNumber
        );
        if (hit) return hit.page;
      }
    }
  }
  try {
    const res = await fetch(`${API_BASE}/ayah/${surahNumber}:${ayahNumber}/quran-uthmani`);
    if (!res.ok) throw new Error('Ayah lookup failed');
    const json = await res.json();
    return json.data?.page ?? sMeta?.startPage ?? 1;
  } catch {
    return sMeta?.startPage ?? 1;
  }
}

function stripArabicDiacriticsForSearch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export async function searchQuranText(
  query: string,
  editionKey: 'ar' | 'ku' | 'en'
): Promise<SearchMatch[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  // Search directly in local Tafsira Sanahi (Badini) when Kurdish is selected
  if (editionKey === 'ku') {
    const lines = await loadBadiniTafsirLines();
    const normQuery = normalizeKurdishSearch(trimmed);
    const results: SearchMatch[] = [];
    for (let i = 0; i < lines.length && results.length < 60; i++) {
      const line = lines[i];
      if (line && normalizeKurdishSearch(line).includes(normQuery)) {
        const globalNum = i + 1;
        const { surahNumber, numberInSurah } = resolveGlobalAyah(globalNum);
        const surah = SURAHS.find((s) => s.number === surahNumber);
        results.push({
          number: globalNum,
          numberInSurah,
          surahNumber,
          surahNameAr: surah?.nameAr ?? '',
          surahNameEn: surah?.nameEn ?? '',
          text: line,
          edition: 'ku',
        });
      }
    }
    return results;
  }

  const editionMap = {
    ar: 'quran-simple-clean',
    en: 'en.sahih',
  };

  try {
    const res = await fetch(
      `${API_BASE}/search/${encodeURIComponent(trimmed)}/all/${editionMap[editionKey]}`
    );
    if (!res.ok) {
      if (res.status === 404) return [];
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    const matches = json.data?.matches ?? [];

    return matches.slice(0, 60).map((m: {
      number: number;
      numberInSurah: number;
      text: string;
      surah: { number: number; name: string; englishName: string };
    }) => ({
      number: m.number,
      numberInSurah: m.numberInSurah,
      surahNumber: m.surah.number,
      surahNameAr: m.surah.name,
      surahNameEn: m.surah.englishName,
      text: m.text,
      edition: editionKey,
    }));
  } catch (err) {
    // Offline fallback search across IndexedDB cached Mushaf pages
    if (editionKey === 'ar') {
      const cachedPages = await getAllCachedMushafPagesFromIDB();
      if (cachedPages.length > 0) {
        const normQ = stripArabicDiacriticsForSearch(trimmed);
        const results: SearchMatch[] = [];
        for (const pg of cachedPages) {
          for (const a of pg.ayahs) {
            if (stripArabicDiacriticsForSearch(a.textAr).includes(normQ)) {
              const s = SURAHS.find((item) => item.number === a.surahNumber);
              results.push({
                number: a.number,
                numberInSurah: a.numberInSurah,
                surahNumber: a.surahNumber,
                surahNameAr: a.surahNameAr || s?.nameAr || '',
                surahNameEn: a.surahNameEn || s?.nameEn || '',
                text: a.textAr,
                edition: 'ar',
              });
              if (results.length >= 60) return results;
            }
          }
        }
        return results;
      }
    }
    throw err;
  }
}
