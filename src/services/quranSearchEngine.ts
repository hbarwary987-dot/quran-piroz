import { SURAHS } from '../data/surahs';
import { getAllCachedMushafPagesFromIDB } from './offlineStorage';

export type QuranSearchMode = 'smart' | 'exact' | 'contains';
export type QuranSearchSort = 'mushaf' | 'relevance';
export type QuranRevelationFilter = 'all' | 'Meccan' | 'Medinan';

export interface QuranSearchOptions {
  mode: QuranSearchMode;
  matchDiacritics?: boolean;
  surahNumber?: number | null;
  juzNumber?: number | null;
  revelation?: QuranRevelationFilter;
  sort?: QuranSearchSort;
}

export interface QuranSearchResult {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  surahNumber: number;
  surahNameAr: string;
  surahNameKu: string;
  surahNameEn: string;
  revelationType: 'Meccan' | 'Medinan';
  page: number;
  juz: number;
  textUthmani: string;
  textSimple: string;
  matchCount: number;
  score: number;
  matchType: 'exact_phrase' | 'exact_word' | 'prefix_word' | 'all_words' | 'partial';
}

export interface SurahBreakdownItem {
  surahNumber: number;
  nameAr: string;
  nameKu: string;
  verseCount: number;
  occurrenceCount: number;
}

export interface QuranQuickJump {
  type: 'ayah' | 'surah';
  surahNumber: number;
  ayahNumber: number;
  page: number;
  surahNameAr: string;
  surahNameKu: string;
  previewAr?: string;
}

export interface QuranSearchResponse {
  results: QuranSearchResult[];
  totalVerses: number;
  totalOccurrences: number;
  surahBreakdown: SurahBreakdownItem[];
  quickJump: QuranQuickJump | null;
  elapsedMs: number;
  normalizedQuery: string;
}

type RawCorpusTuple = [
  number, // globalNum
  number, // surahNum
  number, // ayahInSurah
  number, // page
  number, // juz
  string, // uthmani
  string, // simpleClean
];

interface IndexedAyah {
  number: number;
  surahNumber: number;
  numberInSurah: number;
  page: number;
  juz: number;
  revelationType: 'Meccan' | 'Medinan';
  surahNameAr: string;
  surahNameKu: string;
  surahNameEn: string;
  textUthmani: string;
  textSimple: string;
  normSimple: string;
  normUthmani: string;
  normSimpleTokens: string[];
  normUthmaniTokens: string[];
  tashkeelText: string;
  tashkeelTokens: string[];
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0610-\u061A\u06D6-\u06ED\u0640\u06E5\u06E6\u06DF-\u06E8\u06EA-\u06ED\u08D4-\u08FF]/g;
const QURAN_STOP_MARKS_RE = /[\u06D6-\u06DC\u06DE\u06E9\u0600-\u0605۝۞﴿﴾]/g;
const INVISIBLE_CHARS_RE = /[\uFEFF\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
const TASHKEEL_KEEP_RE = /[\u064B-\u0655]/;

// Common Arabic spelling aliases -> canonical normalized form (for matching everyday typing against Quran orthography)
const ORTHOGRAPHIC_ALIASES: Array<[RegExp, string]> = [
  [/صلو[هة]/g, 'صلاه'],
  [/زكو[هة]/g, 'زكاه'],
  [/حيو[هة]/g, 'حياه'],
  [/غدو[هة]/g, 'غداه'],
  [/ربوا/g, 'ربا'],
  [/رحمان/g, 'رحمن'],
  [/سماوات/g, 'سموات'],
  [/ابراهيم/g, 'ابرهيم'],
  [/اسماعيل/g, 'اسمعيل'],
  [/اسحاق/g, 'اسحق'],
  [/سليمان/g, 'سليمن'],
  [/هارون/g, 'هرون'],
  [/داوود/g, 'داود'],
  [/هؤلاء/g, 'هولا'],
  [/اولئك/g, 'اوليك'],
  [/القران/g, 'قران'],
];

// Pre-strip Uthmani joined vocatives (يَٰٓأَيُّهَا -> يا أيها, وَيَٰقَوْمِ -> ويا قوم, يَٰمُوسَىٰ -> يا موسى)
// Verified across all 6,236 ayahs: 100% of words starting with ([وف]?)يَٰ are vocatives!
const UTHMANI_PREFIX_VOCATIVE_RE = /(^|\s)([وف])[\u064B-\u0652]?ي[\u064E]?[\u0670][\u0653]?/g;
const UTHMANI_VOCATIVE_RE = /(^|\s)ي[\u064E]?[\u0670][\u0653]?/g;

// Fallback map for already-stripped joined vocative tokens (no \b — JS \b fails on Arabic letters!)
const JOINED_VOCATIVE_TOKENS: Record<string, string> = {
  يايها: 'يا ايها',
  ياايها: 'يا ايها',
  يايتها: 'يا ايتها',
  ياايتها: 'يا ايتها',
  يايه: 'يا ايه',
  ياهل: 'يا اهل',
  يااهل: 'يا اهل',
  يابت: 'يا ابت',
  يابانا: 'يا ابانا',
  ياولي: 'يا اولي',
  يادم: 'يا ادم',
  ياادم: 'يا ادم',
  ويادم: 'ويا ادم',
  يابرهيم: 'يا ابرهيم',
  ياابرهيم: 'يا ابرهيم',
  يابراهيم: 'يا ابرهيم',
  يابليس: 'يا ابليس',
  يارض: 'يا ارض',
  ياسفي: 'يا اسفي',
  ياخت: 'يا اخت',
  يابني: 'يا بني',
  ياقوم: 'يا قوم',
  ياموسي: 'يا موسي',
  ياعيسي: 'يا عيسي',
  يانوح: 'يا نوح',
  يايحيي: 'يا يحيي',
  يازكريا: 'يا زكريا',
  يامريم: 'يا مريم',
  ياداوود: 'يا داود',
  ياداود: 'يا داود',
  ياصاحبي: 'يا صاحبي',
};

function splitJoinedVocativeTokens(text: string): string {
  if (!text) return text;
  const parts = text.split(' ');
  let changed = false;
  for (let i = 0; i < parts.length; i++) {
    const rep = JOINED_VOCATIVE_TOKENS[parts[i]];
    if (rep) {
      parts[i] = rep;
      changed = true;
    }
  }
  return changed ? parts.join(' ') : text;
}

// Common Arabic attached possessive/object suffixes for Smart mode (e.g., كرسي -> كرسيه)
const SMART_SUFFIXES = ['ه', 'ها', 'هم', 'هما', 'هن', 'ك', 'كم', 'كما', 'كن', 'نا', 'ي', 'ني', 'ا'];

// Single-word prefix variants commonly attached in Arabic Quran text (e.g., بالصبر, والرحمة, فاصبر, لله)
const PREFIXES = [
  '',
  'و',
  'ف',
  'ب',
  'ل',
  'ك',
  'ال',
  'وال',
  'فال',
  'بال',
  'كال',
  'لل',
  'ولل',
  'فلل',
  'أو',
  'أف',
  'وب',
  'فب',
  'ول',
  'فل',
  'س',
  'وس',
  'فس',
];

function convertIndicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function normalizeForTashkeelMatch(text: string): string {
  return text
    .replace(INVISIBLE_CHARS_RE, '')
    .replace(QURAN_STOP_MARKS_RE, ' ')
    .replace(/[\u0640\u0670\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/ی/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ە/g, 'ه')
    .replace(/ھ/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeArabicQuery(text: string, applyAliases = true): string {
  // Split Uthmani يَٰ vocatives BEFORE stripping dagger alef (\u0670)
  const preSplit = applyAliases
    ? text
        .replace(INVISIBLE_CHARS_RE, '')
        .replace(QURAN_STOP_MARKS_RE, ' ')
        .replace(UTHMANI_PREFIX_VOCATIVE_RE, '$1$2يا ')
        .replace(UTHMANI_VOCATIVE_RE, '$1يا ')
    : text.replace(INVISIBLE_CHARS_RE, '').replace(QURAN_STOP_MARKS_RE, ' ');

  let out = preSplit
    // Remove Uthmani combining vowel/annotation marks, keep base letters
    .replace(ARABIC_DIACRITICS_RE, '')
    // Normalize Alef family (including Alef Wasla ٱ & small high hamza carrier ٳ ٲ)
    .replace(/[أإآٱٲٳ]/g, 'ا')
    // Normalize Ya / Alef Maqsura / Kurdish Ye / Persian Ye / Hamzated Ya
    .replace(/[ىيیئېێ]/g, 'ي')
    // Normalize Waw with hamza
    .replace(/[ؤۆ]/g, 'و')
    // Normalize Ta Marbuta & Kurdish/Persian Heh
    .replace(/[ةهەھ]/g, 'ه')
    // Normalize Kaf (Arabic & Kurdish/Persian)
    .replace(/[كک]/g, 'ك')
    // Normalize standalone hamza in Uthmani words like ءَامَنُوا -> امنوا, ءَادَم -> ادم, ءَايَٰت -> ايات
    .replace(/ءا/g, 'ا')
    .replace(/ـ/g, '')
    .replace(/[،؛؟.!,;:"'()\[\]{}«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (applyAliases) {
    for (const [re, replacement] of ORTHOGRAPHIC_ALIASES) {
      out = out.replace(re, replacement);
    }
    out = splitJoinedVocativeTokens(out);
    // Re-collapse spaces in case an alias touched boundaries
    out = out.replace(/\s+/g, ' ').trim();
  }

  return out;
}

/**
 * Generates normalized search variants for a single query word to bridge
 * everyday Arabic spelling and Uthmani script (e.g., الله -> لله when prefixed,
 * ال + word, صلاة <-> صلوة).
 */
function buildTokenForms(word: string): {
  exact: Set<string>;
  prefixed: Set<string>;
  baseStem: string;
} {
  const norm = normalizeArabicQuery(word, true);
  const exact = new Set<string>([norm]);
  const rawNoAlias = normalizeArabicQuery(word, false);
  exact.add(rawNoAlias);

  // Special case: الله <-> لله (when ل joins الله)
  if (norm === 'الله') {
    exact.add('لله');
  } else if (norm === 'لله') {
    exact.add('الله');
  }

  // Handle Uthmani dropped alef in common words (e.g. الرحمن vs الرحمان already aliased)
  const baseNoAl = norm.startsWith('ال') && norm.length > 3 ? norm.slice(2) : norm;

  // Build prefixed forms for Smart mode
  const prefixed = new Set<string>();
  const seeds = [norm];
  if (baseNoAl !== norm) seeds.push(baseNoAl);

  // Allow matching `الله` with exact divine-name variants ONLY (excluding اللهو / اللهب / للهدى / يضلله!)
  if (norm === 'الله' || norm === 'لله') {
    ['الله', 'والله', 'فالله', 'بالله', 'تالله', 'وتالله', 'ابالله', 'لله', 'ولله', 'فلله'].forEach(
      (f) => prefixed.add(f)
    );
  } else if (norm === 'الرحمن' || norm === 'رحمن') {
    ['الرحمن', 'والرحمن', 'فالرحمن', 'بالرحمن', 'للرحمن', 'وللرحمن', 'فللرحمن', 'رحمن'].forEach(
      (f) => prefixed.add(f)
    );
  } else if (norm === 'اله') {
    ['اله', 'واله', 'باله', 'لاله', 'فالاله', 'والاله', 'الاله'].forEach((f) => prefixed.add(f));
  } else {
    for (const seed of seeds) {
      for (const p of PREFIXES) {
        if (!p) {
          prefixed.add(seed);
          continue;
        }
        const normP = normalizeArabicQuery(p, false);
        // Avoid double 'الال'
        if (normP.endsWith('ال') && seed.startsWith('ال')) continue;
        // Avoid 'ال' + 'ل' when seed already starts with ال
        if (normP === 'ل' && seed.startsWith('ال')) {
          prefixed.add('ل' + seed.slice(1)); // لل...
          continue;
        }
        prefixed.add(normP + seed);
      }
    }
  }

  // Also add bare 'ال' + word if user omitted 'ال' (e.g., searching رحمة matches الرحمة)
  if (!norm.startsWith('ال')) {
    exact.add('ال' + norm);
    prefixed.add('ال' + norm);
  }

  // Add attached Arabic possessive/tanween suffix variants for non-divine words >= 3 chars (e.g., الكرسي -> كرسيه, صبر -> صبرا)
  if (norm !== 'الله' && norm !== 'لله' && norm !== 'الرحمن' && norm !== 'رحمن' && baseNoAl.length >= 3) {
    const withSuffixes = new Set<string>();
    const suffixSeeds = [baseNoAl];
    // For bare base + common single prefixes (و/ف/ب/ل/ك)
    for (const p of ['', 'و', 'ف', 'ب', 'ل', 'ك']) {
      const candidate = p + baseNoAl;
      for (const sfx of SMART_SUFFIXES) {
        // Skip adding 'ا' to words already ending in 'ا', 'ه', or 'ي' maqsura
        if (sfx === 'ا' && (baseNoAl.endsWith('ا') || baseNoAl.endsWith('ه') || baseNoAl.endsWith('ي'))) {
          continue;
        }
        withSuffixes.add(candidate + sfx);
      }
    }
    if (norm.startsWith('ال')) {
      withSuffixes.add(baseNoAl);
    }
    for (const s of suffixSeeds) {
      if (s.length >= 3 && !s.endsWith('ا') && !s.endsWith('ه')) {
        withSuffixes.add(s + 'ا');
      }
    }
    withSuffixes.forEach((f) => prefixed.add(f));
  }

  return { exact, prefixed, baseStem: baseNoAl };
}

function hasTashkeel(str: string): boolean {
  return TASHKEEL_KEEP_RE.test(str);
}

/**
 * Normalizes a single Uthmani display token for highlighting, bridging
 * Uthmani dagger alefs & special glyphs (صلوة, زكوة, حيوة, ياأيها).
 */
export function normalizeUthmaniDisplayWord(word: string): string {
  // Split Uthmani يَٰ vocatives first and preserve dagger alef semantics
  let cleaned = word
    .replace(INVISIBLE_CHARS_RE, '')
    .replace(QURAN_STOP_MARKS_RE, '')
    .replace(UTHMANI_PREFIX_VOCATIVE_RE, '$1$2يا ')
    .replace(UTHMANI_VOCATIVE_RE, '$1يا ')
    .replace(/\u0640/g, '')
    // Uthmani small alef on waw represents alef (صَلَوٰة -> صلاة, زَكَوٰة -> زكاة, حَيَوٰة -> حياة)
    .replace(/و[\u0670]/g, 'ا')
    // Dagger alef on alef maqsura (مُوسَىٰ, عِيسَىٰ) is a vowel mark, NOT an extra letter!
    .replace(/ى[\u0670]/g, 'ى')
    // Other dagger alefs inside words (ٱلرَّحْمَٰنِ, إِبْرَٰهِيمُ, هَٰذَا) -> alef
    .replace(/[\u0670]/g, 'ا')
    .replace(/([\u064B-\u065F\u06D6-\u06ED\u06DF-\u06E8\u06EA-\u06ED\u08D4-\u08FF])/g, '')
    .replace(/[أإآٱٲٳ]/g, 'ا')
    .replace(/[ىيیئېێ]/g, 'ي')
    .replace(/[ؤۆ]/g, 'و')
    .replace(/[ةهەھ]/g, 'ه')
    .replace(/[كک]/g, 'ك')
    .replace(/ءا/g, 'ا')
    // Collapse accidental double alef created by dagger alif conversion
    .replace(/ا{2,}/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [re, replacement] of ORTHOGRAPHIC_ALIASES) {
    cleaned = cleaned.replace(re, replacement);
  }
  return splitJoinedVocativeTokens(cleaned);
}

// Memoized in-memory index across the whole session
let corpusPromise: Promise<IndexedAyah[]> | null = null;
let cachedCorpus: IndexedAyah[] | null = null;

function buildIndex(tuples: RawCorpusTuple[]): IndexedAyah[] {
  const surahMap = new Map(SURAHS.map((s) => [s.number, s]));
  return tuples.map((row) => {
    const [number, surahNumber, numberInSurah, page, juz, textUthmani, textSimple] = row;
    const meta = surahMap.get(surahNumber);
    const normSimple = normalizeArabicQuery(textSimple, true);
    const normUthmani = normalizeArabicQuery(textUthmani, true);
    const normSimpleTokens = normSimple ? normSimple.split(' ').filter(Boolean) : [];
    const normUthmaniTokens = normUthmani ? normUthmani.split(' ').filter(Boolean) : [];
    const tashkeelText = normalizeForTashkeelMatch(textUthmani);
    const tashkeelTokens = tashkeelText ? tashkeelText.split(' ').filter(Boolean) : [];

    return {
      number,
      surahNumber,
      numberInSurah,
      page,
      juz,
      revelationType: meta?.revelationType ?? 'Meccan',
      surahNameAr: meta?.nameAr ?? '',
      surahNameKu: meta?.nameKu ?? '',
      surahNameEn: meta?.nameEn ?? '',
      textUthmani,
      textSimple,
      normSimple,
      normUthmani,
      normSimpleTokens,
      normUthmaniTokens,
      tashkeelText,
      tashkeelTokens,
    };
  });
}

async function fetchCorpusFromFallback(): Promise<IndexedAyah[]> {
  // Fallback 1: live API
  try {
    const [uRes, sRes] = await Promise.all([
      fetch('https://api.alquran.cloud/v1/quran/quran-uthmani'),
      fetch('https://api.alquran.cloud/v1/quran/quran-simple-clean'),
    ]);
    if (uRes.ok && sRes.ok) {
      const [uJson, sJson] = await Promise.all([uRes.json(), sRes.json()]);
      const uList = (uJson.data?.surahs ?? []).flatMap(
        (s: {
          number: number;
          ayahs: Array<{ number: number; numberInSurah: number; page: number; juz: number; text: string }>;
        }) =>
          s.ayahs.map((a) => ({
            n: a.number,
            s: s.number,
            a: a.numberInSurah,
            p: a.page,
            j: a.juz,
            t: a.text.replace(/^\uFEFF/, ''),
          }))
      );
      const sList = (sJson.data?.surahs ?? []).flatMap(
        (s: { ayahs: Array<{ text: string }> }) => s.ayahs.map((a) => a.text.replace(/^\uFEFF/, ''))
      );
      if (uList.length === 6236 && sList.length === 6236) {
        const tuples: RawCorpusTuple[] = uList.map(
          (u: { n: number; s: number; a: number; p: number; j: number; t: string }, i: number) => [
            u.n,
            u.s,
            u.a,
            u.p,
            u.j,
            u.t,
            sList[i],
          ]
        );
        return buildIndex(tuples);
      }
    }
  } catch {
    // ignore & fall through to IDB
  }

  // Fallback 2: locally cached Mushaf pages in IndexedDB
  const pages = await getAllCachedMushafPagesFromIDB();
  const seen = new Set<number>();
  const tuples: RawCorpusTuple[] = [];
  for (const pg of pages) {
    for (const a of pg.ayahs) {
      if (seen.has(a.number)) continue;
      seen.add(a.number);
      tuples.push([
        a.number,
        a.surahNumber,
        a.numberInSurah,
        a.page,
        a.juz,
        a.textAr,
        a.textAr,
      ]);
    }
  }
  tuples.sort((a, b) => a[0] - b[0]);
  if (tuples.length === 0) {
    throw new Error('CORPUS_UNAVAILABLE');
  }
  return buildIndex(tuples);
}

export function loadQuranSearchCorpus(): Promise<IndexedAyah[]> {
  if (cachedCorpus) return Promise.resolve(cachedCorpus);
  if (corpusPromise) return corpusPromise;

  corpusPromise = (async () => {
    try {
      const res = await fetch('/data/quran_search.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const tuples = (await res.json()) as RawCorpusTuple[];
      if (!Array.isArray(tuples) || tuples.length < 6000) {
        throw new Error('Invalid corpus');
      }
      const indexed = buildIndex(tuples);
      cachedCorpus = indexed;
      return indexed;
    } catch {
      const fallback = await fetchCorpusFromFallback();
      if (fallback.length >= 6000) {
        cachedCorpus = fallback;
      } else {
        corpusPromise = null;
      }
      return fallback;
    }
  })();

  return corpusPromise;
}

export function isQuranCorpusLoaded(): boolean {
  return cachedCorpus !== null;
}

function resolveQuickJump(rawQuery: string, corpus: IndexedAyah[]): QuranQuickJump | null {
  const converted = convertIndicDigits(rawQuery).trim();

  // Pattern 1: "2:255" or "2/255" or "2 255"
  const refMatch = converted.match(/^(\d{1,3})\s*[:/\-\s]\s*(\d{1,3})$/);
  if (refMatch) {
    const sNum = Number(refMatch[1]);
    const aNum = Number(refMatch[2]);
    const meta = SURAHS.find((s) => s.number === sNum);
    if (meta && aNum >= 1 && aNum <= meta.ayahCount) {
      const found = corpus.find((x) => x.surahNumber === sNum && x.numberInSurah === aNum);
      return {
        type: 'ayah',
        surahNumber: sNum,
        ayahNumber: aNum,
        page: found?.page ?? meta.startPage,
        surahNameAr: meta.nameAr,
        surahNameKu: meta.nameKu,
        previewAr: found?.textUthmani,
      };
    }
  }

  // Pattern 2: single surah number like "36" or "18"
  const numOnly = converted.match(/^(\d{1,3})$/);
  if (numOnly) {
    const sNum = Number(numOnly[1]);
    const meta = SURAHS.find((s) => s.number === sNum);
    if (meta) {
      return {
        type: 'surah',
        surahNumber: meta.number,
        ayahNumber: 1,
        page: meta.startPage,
        surahNameAr: meta.nameAr,
        surahNameKu: meta.nameKu,
      };
    }
  }

  // Pattern 3: Surah name (e.g. "سورة الكهف", "الكهف", "يس", "الفاتحة")
  const norm = normalizeArabicQuery(rawQuery.replace(/^سورة|^سوره|^سوورەتا|^سوورەت/, '').trim(), false);
  if (norm.length >= 2) {
    const normNoAl = norm.startsWith('ال') ? norm.slice(2) : norm;
    const hit = SURAHS.find((s) => {
      const sAr = normalizeArabicQuery(s.nameAr, false);
      const sArNoAl = sAr.startsWith('ال') ? sAr.slice(2) : sAr;
      const sKu = normalizeArabicQuery(s.nameKu, false);
      return sAr === norm || sArNoAl === normNoAl || sKu === norm;
    });
    if (hit) {
      return {
        type: 'surah',
        surahNumber: hit.number,
        ayahNumber: 1,
        page: hit.startPage,
        surahNameAr: hit.nameAr,
        surahNameKu: hit.nameKu,
      };
    }
  }

  return null;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count++;
    pos += needle.length;
  }
  return count;
}

function countPhraseTokens(hayTokens: string[], needleTokens: string[]): number {
  if (needleTokens.length === 0 || hayTokens.length < needleTokens.length) return 0;
  let hits = 0;
  for (let i = 0; i <= hayTokens.length - needleTokens.length; i++) {
    let ok = true;
    for (let j = 0; j < needleTokens.length; j++) {
      if (hayTokens[i + j] !== needleTokens[j]) {
        ok = false;
        break;
      }
    }
    if (ok) hits++;
  }
  return hits;
}

export async function searchQuranAccurate(
  rawQuery: string,
  options: QuranSearchOptions
): Promise<QuranSearchResponse> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trimmed = rawQuery.trim();
  const corpus = await loadQuranSearchCorpus();

  const quickJump = resolveQuickJump(trimmed, corpus);
  const normQuery = normalizeArabicQuery(trimmed, true);
  if (!normQuery && !quickJump) {
    return {
      results: [],
      totalVerses: 0,
      totalOccurrences: 0,
      surahBreakdown: [],
      quickJump: null,
      elapsedMs: 0,
      normalizedQuery: '',
    };
  }

  const useTashkeel = Boolean(options.matchDiacritics && hasTashkeel(trimmed));
  const queryTashkeel = useTashkeel ? normalizeForTashkeelMatch(trimmed) : '';
  const queryTashkeelTokens = queryTashkeel ? queryTashkeel.split(' ').filter(Boolean) : [];
  const queryWords = normQuery ? normQuery.split(' ').filter(Boolean) : [];
  const rawQueryNoAlias = normalizeArabicQuery(trimmed, false);
  const tokenForms = queryWords.map((w) => buildTokenForms(w));

  const results: QuranSearchResult[] = [];
  const surahStats = new Map<number, { verseCount: number; occurrenceCount: number; nameAr: string; nameKu: string }>();
  let totalOccurrences = 0;

  if (queryWords.length > 0) {
    const isPhrase = queryWords.length > 1;
    const phraseRe = new RegExp(`(?:^| )${normQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?: |$)`);
    const rawPhraseRe =
      rawQueryNoAlias && rawQueryNoAlias !== normQuery
        ? new RegExp(`(?:^| )${rawQueryNoAlias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?: |$)`)
        : null;

    for (let i = 0; i < corpus.length; i++) {
      const ayah = corpus[i];

      // Filters
      if (options.surahNumber && ayah.surahNumber !== options.surahNumber) continue;
      if (options.juzNumber && ayah.juz !== options.juzNumber) continue;
      if (options.revelation && options.revelation !== 'all' && ayah.revelationType !== options.revelation) {
        continue;
      }

      let matched = false;
      let score = 0;
      let matchCount = 0;
      let matchType: QuranSearchResult['matchType'] = 'partial';

      if (useTashkeel) {
        // Strict diacritics mode
        if (options.mode === 'contains') {
          const c = countOccurrences(ayah.tashkeelText, queryTashkeel);
          if (c > 0) {
            matched = true;
            matchCount = c;
            score = 80 + Math.min(c, 10);
            matchType = 'partial';
          }
        } else {
          const c = countPhraseTokens(ayah.tashkeelTokens, queryTashkeelTokens);
          if (c > 0) {
            matched = true;
            matchCount = c;
            score = 100 + Math.min(c, 10);
            matchType = isPhrase ? 'exact_phrase' : 'exact_word';
          }
        }
      } else if (options.mode === 'exact') {
        // Strict word-boundary / exact phrase match (with orthographic alias equivalence)
        if (isPhrase) {
          const c1 = countPhraseTokens(ayah.normSimpleTokens, queryWords);
          const c2 = rawPhraseRe ? countPhraseTokens(ayah.normSimpleTokens, rawQueryNoAlias.split(' ')) : 0;
          const c3 = countPhraseTokens(ayah.normUthmaniTokens, queryWords);
          const best = Math.max(c1, c2, c3);
          if (best > 0) {
            matched = true;
            matchCount = best;
            score = 110 + Math.min(best, 10);
            matchType = 'exact_phrase';
          }
        } else {
          const forms = tokenForms[0].exact;
          let hits = 0;
          for (const tok of ayah.normSimpleTokens) {
            if (forms.has(tok)) hits++;
          }
          if (hits === 0) {
            for (const tok of ayah.normUthmaniTokens) {
              if (forms.has(tok)) hits++;
            }
          }
          if (hits > 0) {
            matched = true;
            matchCount = hits;
            score = 100 + Math.min(hits, 10);
            matchType = 'exact_word';
          }
        }
      } else if (options.mode === 'contains') {
        // Substring match inside either normalized simple or normalized uthmani
        const c1 = countOccurrences(ayah.normSimple, normQuery);
        const c2 = rawQueryNoAlias !== normQuery ? countOccurrences(ayah.normSimple, rawQueryNoAlias) : 0;
        const c3 = countOccurrences(ayah.normUthmani, normQuery);
        const best = Math.max(c1, c2, c3);
        if (best > 0) {
          matched = true;
          matchCount = best;
          const isExactBoundary =
            phraseRe.test(ayah.normSimple) || (rawPhraseRe ? rawPhraseRe.test(ayah.normSimple) : false);
          score = (isExactBoundary ? 95 : 55) + Math.min(best, 10);
          matchType = isExactBoundary ? (isPhrase ? 'exact_phrase' : 'exact_word') : 'partial';
        }
      } else {
        // SMART mode (Default): Exact phrase > Exact word > Prefixed Arabic word > All terms in verse
        if (isPhrase) {
          const exactHits = Math.max(
            countPhraseTokens(ayah.normSimpleTokens, queryWords),
            countPhraseTokens(ayah.normUthmaniTokens, queryWords)
          );
          if (exactHits > 0) {
            matched = true;
            matchCount = exactHits;
            score = 120 + Math.min(exactHits, 10);
            matchType = 'exact_phrase';
          } else {
            // Check contiguous phrase substring (handles يا أيها / joined clitics)
            const subHits = Math.max(
              countOccurrences(ayah.normSimple, normQuery),
              rawQueryNoAlias !== normQuery ? countOccurrences(ayah.normSimple, rawQueryNoAlias) : 0,
              countOccurrences(ayah.normUthmani, normQuery)
            );
            if (subHits > 0) {
              matched = true;
              matchCount = subHits;
              score = 96 + Math.min(subHits, 10);
              matchType = 'exact_phrase';
            } else {
              // Check ALL query words present in the same verse (allowing Arabic prefixes)
              let totalWordHits = 0;
              let allPresent = true;
              let exactTerms = 0;
              for (let wIdx = 0; wIdx < tokenForms.length; wIdx++) {
                const { exact, prefixed } = tokenForms[wIdx];
                let wHits = 0;
                let wExact = false;
                for (const tok of ayah.normSimpleTokens) {
                  if (exact.has(tok)) {
                    wHits++;
                    wExact = true;
                  } else if (prefixed.has(tok)) {
                    wHits++;
                  }
                }
                if (wHits === 0) {
                  for (const tok of ayah.normUthmaniTokens) {
                    if (exact.has(tok)) {
                      wHits++;
                      wExact = true;
                    } else if (prefixed.has(tok)) {
                      wHits++;
                    }
                  }
                }
                if (wHits === 0) {
                  allPresent = false;
                  break;
                }
                if (wExact) exactTerms++;
                totalWordHits += wHits;
              }
              if (allPresent) {
                matched = true;
                matchCount = totalWordHits;
                score = 62 + exactTerms * 6 + Math.min(totalWordHits, 8);
                matchType = 'all_words';
              }
            }
          }
        } else {
          // Single-word SMART match: exact word OR Arabic-prefixed form (و/ف/ب/ل/ك/ال/وال/بال/لل + tanween)
          const { exact, prefixed } = tokenForms[0];
          let exactHits = 0;
          let prefixHits = 0;
          for (const tok of ayah.normSimpleTokens) {
            if (exact.has(tok)) exactHits++;
            else if (prefixed.has(tok)) prefixHits++;
          }
          if (exactHits === 0 && prefixHits === 0) {
            for (const tok of ayah.normUthmaniTokens) {
              if (exact.has(tok)) exactHits++;
              else if (prefixed.has(tok)) prefixHits++;
            }
          }
          if (exactHits > 0 || prefixHits > 0) {
            matched = true;
            matchCount = exactHits + prefixHits;
            score = (exactHits > 0 ? 105 : 82) + Math.min(exactHits * 2 + prefixHits, 12);
            matchType = exactHits > 0 ? 'exact_word' : 'prefix_word';
          }
        }
      }

      if (matched) {
        totalOccurrences += matchCount;
        const existingStat = surahStats.get(ayah.surahNumber);
        if (existingStat) {
          existingStat.verseCount++;
          existingStat.occurrenceCount += matchCount;
        } else {
          surahStats.set(ayah.surahNumber, {
            verseCount: 1,
            occurrenceCount: matchCount,
            nameAr: ayah.surahNameAr,
            nameKu: ayah.surahNameKu,
          });
        }

        results.push({
          number: ayah.number,
          numberInSurah: ayah.numberInSurah,
          surahNumber: ayah.surahNumber,
          surahNameAr: ayah.surahNameAr,
          surahNameKu: ayah.surahNameKu,
          surahNameEn: ayah.surahNameEn,
          revelationType: ayah.revelationType,
          page: ayah.page,
          juz: ayah.juz,
          textUthmani: ayah.textUthmani,
          textSimple: ayah.textSimple,
          matchCount,
          score,
          matchType,
        });
      }
    }
  }

  // Sort
  if ((options.sort ?? 'relevance') === 'relevance') {
    results.sort((a, b) => b.score - a.score || a.number - b.number);
  } else {
    results.sort((a, b) => a.number - b.number);
  }

  const surahBreakdown: SurahBreakdownItem[] = Array.from(surahStats.entries())
    .map(([surahNumber, st]) => ({
      surahNumber,
      nameAr: st.nameAr,
      nameKu: st.nameKu,
      verseCount: st.verseCount,
      occurrenceCount: st.occurrenceCount,
    }))
    .sort((a, b) => b.verseCount - a.verseCount || a.surahNumber - b.surahNumber);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    results,
    totalVerses: results.length,
    totalOccurrences,
    surahBreakdown,
    quickJump,
    elapsedMs: Math.max(0, Math.round(t1 - t0)),
    normalizedQuery: normQuery,
  };
}

/**
 * Splits an Uthmani verse into token descriptors marking which exact display words
 * match the user's Arabic query — preserving full Quranic ligatures & diacritics.
 */
export function tokenizeUthmaniWithHighlights(
  textUthmani: string,
  rawQuery: string,
  mode: QuranSearchMode,
  matchDiacritics = false
): Array<{ text: string; isMatch: boolean }> {
  const parts = textUthmani.split(/(\s+)/);
  const trimmed = rawQuery.trim();
  if (!trimmed) return parts.map((text) => ({ text, isMatch: false }));

  const useTashkeel = matchDiacritics && hasTashkeel(trimmed);
  if (useTashkeel) {
    const qTokens = new Set(
      normalizeForTashkeelMatch(trimmed).split(' ').filter(Boolean)
    );
    const qRaw = normalizeForTashkeelMatch(trimmed);
    return parts.map((part) => {
      if (!part.trim()) return { text: part, isMatch: false };
      const cleaned = normalizeForTashkeelMatch(part);
      const isMatch =
        mode === 'contains'
          ? Boolean(qRaw && cleaned.includes(qRaw))
          : qTokens.has(cleaned);
      return { text: part, isMatch };
    });
  }

  const normQ = normalizeArabicQuery(trimmed, true);
  const queryWords = normQ ? normQ.split(' ').filter(Boolean) : [];
  if (queryWords.length === 0) return parts.map((text) => ({ text, isMatch: false }));

  const tokenForms = queryWords.map((w) => buildTokenForms(w));
  const rawQueryWords = normalizeArabicQuery(trimmed, false).split(' ').filter(Boolean);

  return parts.map((part) => {
    if (!part.trim()) return { text: part, isMatch: false };
    const wNorm1 = normalizeUthmaniDisplayWord(part);
    const wNorm2 = normalizeArabicQuery(part, true);
    if (!wNorm1 && !wNorm2) return { text: part, isMatch: false };

    const splitJoined = Array.from(
      new Set([
        ...wNorm1.split(/\s+/).filter(Boolean),
        ...wNorm2.split(/\s+/).filter(Boolean),
      ])
    );

    let isMatch = false;
    if (mode === 'contains') {
      for (const qw of [...queryWords, ...rawQueryWords]) {
        if (qw && (wNorm1.includes(qw) || wNorm2.includes(qw))) {
          isMatch = true;
          break;
        }
      }
    } else if (mode === 'exact') {
      for (const { exact } of tokenForms) {
        if (
          exact.has(wNorm1) ||
          exact.has(wNorm2) ||
          splitJoined.some((sj) => exact.has(sj))
        ) {
          isMatch = true;
          break;
        }
      }
    } else {
      // Smart mode: match exact or Arabic-prefixed/suffixed forms (including split Uthmani ياأيها / ياموسى / وياقوم)
      for (let i = 0; i < tokenForms.length; i++) {
        const { exact, prefixed } = tokenForms[i];
        if (
          exact.has(wNorm1) ||
          exact.has(wNorm2) ||
          prefixed.has(wNorm1) ||
          prefixed.has(wNorm2) ||
          splitJoined.some((sj) => exact.has(sj) || prefixed.has(sj))
        ) {
          isMatch = true;
          break;
        }
        // Check vocative Uthmani join like يَٰٓأَيُّهَا or وَيَٰقَوْمِ when searching يا / ايها / قوم
        if (
          queryWords[i] === 'يا' &&
          (splitJoined[0] === 'يا' || splitJoined[0] === 'ويا' || splitJoined[0] === 'فيا')
        ) {
          isMatch = true;
          break;
        }
      }
    }

    return { text: part, isMatch };
  });
}
