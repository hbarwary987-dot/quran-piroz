import { AyahData, MushafPageData, WordToken } from '../types/quran';
import { SURAHS } from '../data/surahs';
import {
  getBadiniTafsirForAyah,
  getGlobalAyahIndex,
  loadBadiniTafsirLines,
} from './badiniTafsir';
import {
  clearAllNativeAudioFiles,
  deleteNativeAudioFile,
  getCachedNativeAudioUrlSync,
  getNativeAudioStorageBytes,
  hasNativeAudioFile,
  isNativeFilesystemAvailable,
  resolveNativeAudioUrl,
  saveNativeAudioBlob,
} from './nativeFilesystem';

const DB_NAME = 'quran_offline_db';
const DB_VERSION = 1;
const STORE_PAGES = 'mushafPages';
const STORE_WORDS = 'pageWords';
const STORE_TAFSIR = 'tafsirText';
const AUDIO_CACHE_NAME = 'quran-audio-offline-v1';
const OFFLINE_AUDIO_MAP_KEY = 'quran_offline_audio_map';
const OFFLINE_WORDPEN_SURAHS_KEY = 'quran_offline_wordpen_surahs';
const OFFLINE_JUZ_DONE_KEY = 'quran_offline_juz_done_v1';

function getOfflineDoneJuzSet(): Set<number> {
  try {
    const raw = localStorage.getItem(OFFLINE_JUZ_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 30)
      );
    }
  } catch {
    // ignore corrupted storage
  }
  return new Set();
}

function saveOfflineDoneJuzSet(set: Set<number>): void {
  try {
    const sorted = Array.from(set).sort((a, b) => a - b);
    localStorage.setItem(OFFLINE_JUZ_DONE_KEY, JSON.stringify(sorted));
  } catch {
    // ignore storage quota errors
  }
}

const LEGACY_RECITER_MAP: Record<string, string> = {
  'ar.alafasy': 'Alafasy_128kbps',
  'ar.husary': 'Husary_128kbps',
  'ar.minshawi': 'Minshawy_Murattal_128kbps',
  'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
  'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps',
};

export function normalizeOfflineReciterId(reciterId: string): string {
  return LEGACY_RECITER_MAP[reciterId] ?? reciterId;
}

let dbPromise: Promise<IDBDatabase> | null = null;
const activeBlobUrls = new Map<string, string>();

function openOfflineDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PAGES)) {
          db.createObjectStore(STORE_PAGES, { keyPath: 'pageNumber' });
        }
        if (!db.objectStoreNames.contains(STORE_WORDS)) {
          db.createObjectStore(STORE_WORDS);
        }
        if (!db.objectStoreNames.contains(STORE_TAFSIR)) {
          db.createObjectStore(STORE_TAFSIR);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

export async function getBadiniTafsirFromIDB(): Promise<string[] | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_TAFSIR, 'readonly');
      const req = tx.objectStore(STORE_TAFSIR).get('badini');
      req.onsuccess = () => resolve((req.result as string[] | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveBadiniTafsirToIDB(lines: string[]): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TAFSIR, 'readwrite');
      tx.objectStore(STORE_TAFSIR).put(lines, 'badini');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage quota errors silently
  }
}

export async function getMushafPageFromIDB(
  pageNumber: number
): Promise<MushafPageData | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const req = tx.objectStore(STORE_PAGES).get(pageNumber);
      req.onsuccess = () => resolve((req.result as MushafPageData | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveMushafPageToIDB(data: MushafPageData): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, 'readwrite');
      tx.objectStore(STORE_PAGES).put(data);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getAllCachedMushafPagesFromIDB(): Promise<MushafPageData[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const req = tx.objectStore(STORE_PAGES).getAll();
      req.onsuccess = () => resolve((req.result as MushafPageData[]) ?? []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function getAllKeysFromStore(storeName: string): Promise<Set<number>> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAllKeys();
      req.onsuccess = () =>
        resolve(new Set((req.result as number[] | undefined) ?? []));
      req.onerror = () => resolve(new Set());
    });
  } catch {
    return new Set();
  }
}

export async function getPageWordsFromIDB(
  pageNumber: number
): Promise<Record<string, WordToken[]> | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_WORDS, 'readonly');
      const req = tx.objectStore(STORE_WORDS).get(pageNumber);
      req.onsuccess = () =>
        resolve((req.result as Record<string, WordToken[]> | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function savePageWordsToIDB(
  pageNumber: number,
  wordsMap: Record<string, WordToken[]>
): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_WORDS, 'readwrite');
      tx.objectStore(STORE_WORDS).put(wordsMap, pageNumber);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getCachedMushafStats(): Promise<{
  pagesCount: number;
  wordsCount: number;
  storageUsedMB: number | null;
}> {
  let pagesCount = 0;
  let wordsCount = 0;
  try {
    const db = await openOfflineDb();
    pagesCount = await new Promise((resolve) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const req = tx.objectStore(STORE_PAGES).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
    wordsCount = await new Promise((resolve) => {
      const tx = db.transaction(STORE_WORDS, 'readonly');
      const req = tx.objectStore(STORE_WORDS).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    // ignore
  }

  let storageUsedMB: number | null = null;
  let totalBytes = 0;
  let hasAnySize = false;
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        totalBytes += est.usage;
        hasAnySize = true;
      }
    }
  } catch {
    // ignore
  }

  try {
    if (isNativeFilesystemAvailable()) {
      const nativeBytes = getNativeAudioStorageBytes();
      if (nativeBytes > 0) {
        totalBytes += nativeBytes;
        hasAnySize = true;
      }
    }
  } catch {
    // ignore
  }

  if (hasAnySize) {
    storageUsedMB = Math.round((totalBytes / (1024 * 1024)) * 10) / 10;
  }

  return { pagesCount, wordsCount, storageUsedMB };
}

function stripBismillahLocal(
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
    if (ch === '\u0671') ch = 'ا';
    if (ch === target[tIdx]) {
      tIdx++;
      i++;
    } else if (target[tIdx] === ' ' && /\s/.test(ch)) {
      tIdx++;
      i++;
    } else {
      return text;
    }
  }
  if (tIdx < target.length) return text;
  while (i < text.length) {
    const code = text.charCodeAt(i);
    const isMark =
      (code >= 0x064b && code <= 0x065f) ||
      code === 0x0670 ||
      code === 0x0640 ||
      (code >= 0x06d6 && code <= 0x06ed);
    if (isMark || /\s/.test(text[i])) i++;
    else break;
  }
  return text.slice(i).trim();
}

async function fetchJsonWithRetry<T>(
  url: string,
  signal?: AbortSignal,
  retries = 3,
  timeoutMs = 22000
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), timeoutMs);
    const onExternalAbort = () => timeoutController.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const res = await fetch(url, { signal: timeoutController.signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      lastErr = err;
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }
  throw lastErr;
}

const SURAH_GLOBAL_OFFSETS: Record<number, number> = (() => {
  const map: Record<number, number> = {};
  let offset = 0;
  for (const s of SURAHS) {
    map[s.number] = offset;
    offset += s.ayahCount;
  }
  return map;
})();

export async function downloadFullMushafOffline(
  onProgress: (percent: number, labelKu: string) => void,
  signal?: AbortSignal
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('OFFLINE_NOW');
  }
  try {
    navigator.storage?.persist?.().catch(() => false);
  } catch {
    // ignore
  }

  onProgress(4, 'بارکرنا تەفسیرا بادینی و عەرەبی...');
  const badiniLines = await loadBadiniTafsirLines();
  await saveBadiniTafsirToIDB(badiniLines);

  const existingPages = await getAllKeysFromStore(STORE_PAGES);
  const existingWords = await getAllKeysFromStore(STORE_WORDS);
  const doneJuzSet = existingWords.size === 0 ? new Set<number>() : getOfflineDoneJuzSet();
  if (existingWords.size === 0) {
    saveOfflineDoneJuzSet(doneJuzSet);
  }

  let needsBadiniRepair = false;
  let needsArabicTafsirRepair = false;
  if (existingPages.size > 0) {
    try {
      const scanDb = await openOfflineDb();
      await new Promise<void>((resolve) => {
        const tx = scanDb.transaction(STORE_PAGES, 'readonly');
        const req = tx.objectStore(STORE_PAGES).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor || (needsBadiniRepair && needsArabicTafsirRepair)) {
            resolve();
            return;
          }
          const pg = cursor.value as MushafPageData | undefined;
          if (pg?.ayahs) {
            if (!needsBadiniRepair && pg.ayahs.some((a) => !a.textKu || !a.textKu.trim())) {
              needsBadiniRepair = true;
            }
            if (!needsArabicTafsirRepair && pg.ayahs.some((a) => !a.tafsirAr || !a.tafsirAr.trim())) {
              needsArabicTafsirRepair = true;
            }
          }
          cursor.continue();
        };
        req.onerror = () => resolve();
      });
    } catch {
      const samplePage = await getMushafPageFromIDB(Array.from(existingPages)[0]);
      if (samplePage) {
        needsBadiniRepair = samplePage.ayahs.some((a) => !a.textKu || !a.textKu.trim());
        needsArabicTafsirRepair = samplePage.ayahs.some((a) => !a.tafsirAr || !a.tafsirAr.trim());
      }
    }
  }

  let hasAllTextPages = existingPages.size >= 604;

  // Fetch Arabic Tafsir (التفسير الميسر) once if needed for fresh download or repair
  const arTafsirByGlobal = new Map<number, string>();
  if (!hasAllTextPages || needsArabicTafsirRepair) {
    try {
      const arTafsirJson = await fetchJsonWithRetry<{
        data?: {
          surahs?: Array<{
            ayahs?: Array<{
              number: number;
              text: string;
            }>;
          }>;
        };
      }>('https://api.alquran.cloud/v1/quran/ar.muyassar', signal, 2, 25000);
      for (const s of arTafsirJson.data?.surahs ?? []) {
        for (const a of s.ayahs ?? []) {
          if (a.number && a.text) {
            arTafsirByGlobal.set(a.number, a.text);
          }
        }
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      // Non-fatal: continue with Badini Tafsir & Quran text if Arabic Tafsir CDN fails
    }
  }

  // Repair already-cached pages missing Badini or Arabic Tafsir
  if (existingPages.size > 0 && (needsBadiniRepair || (needsArabicTafsirRepair && arTafsirByGlobal.size > 0))) {
    const allPages = await getAllCachedMushafPagesFromIDB();
    const dbRepair = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = dbRepair.transaction(STORE_PAGES, 'readwrite');
      const store = tx.objectStore(STORE_PAGES);
      for (const pg of allPages) {
        if (pg.ayahs.some((a) => !a.textKu?.trim() || !a.tafsirAr?.trim())) {
          store.put({
            ...pg,
            ayahs: pg.ayahs.map((a) => ({
              ...a,
              textKu:
                a.textKu && a.textKu.trim()
                  ? a.textKu
                  : getBadiniTafsirForAyah(badiniLines, a.surahNumber, a.numberInSurah, a.number),
              tafsirAr:
                a.tafsirAr && a.tafsirAr.trim()
                  ? a.tafsirAr
                  : arTafsirByGlobal.get(a.number) ?? '',
            })),
          } satisfies MushafPageData);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  if (!hasAllTextPages) {
    onProgress(12, 'دابەزاندنا دەقێ ھەمی ٦٠٤ لاپەڕێن قورئانێ...');
    try {
      const arJson = await fetchJsonWithRetry<{
        data?: {
          surahs?: Array<{
            number: number;
            name?: string;
            englishName?: string;
            ayahs?: Array<{
              number: number;
              numberInSurah: number;
              text: string;
              page: number;
              juz: number;
              hizbQuarter: number;
              sajda: boolean | Record<string, unknown>;
            }>;
          }>;
        };
      }>('https://api.alquran.cloud/v1/quran/quran-uthmani', signal, 2, 25000);

      const pagesMap = new Map<number, AyahData[]>();
      for (const s of arJson.data?.surahs ?? []) {
        const sNum = Number(s.number);
        for (const a of s.ayahs ?? []) {
          const pageNum = Number(a.page);
          if (!pagesMap.has(pageNum)) pagesMap.set(pageNum, []);
          const cleanAr = stripBismillahLocal(a.text, sNum, a.numberInSurah);
          pagesMap.get(pageNum)!.push({
            number: a.number,
            numberInSurah: a.numberInSurah,
            surahNumber: sNum,
            surahNameAr: s.name ?? '',
            surahNameEn: s.englishName ?? '',
            textAr: cleanAr || a.text,
            textKu: getBadiniTafsirForAyah(badiniLines, sNum, a.numberInSurah, a.number),
            textEn: '',
            tafsirAr: arTafsirByGlobal.get(a.number) ?? '',
            page: pageNum,
            juz: a.juz,
            hizbQuarter: a.hizbQuarter,
            sajda: Boolean(a.sajda),
          });
        }
      }

      if (pagesMap.size >= 604) {
        onProgress(22, 'خەزنکرنا دەقێ ٦٠٤ لاپەڕان و تەفسیرێ...');
        const db = await openOfflineDb();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_PAGES, 'readwrite');
          const store = tx.objectStore(STORE_PAGES);
          pagesMap.forEach((ayahs, pageNumber) => {
            store.put({ pageNumber, ayahs } satisfies MushafPageData);
            existingPages.add(pageNumber);
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        hasAllTextPages = true;
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      // Fallback gracefully: pagesMap will be saved incrementally from Juz word-by-word API below!
      hasAllTextPages = false;
    }
  }

  // Fetch 15-line Mushaf layout & Tajweed words across all 30 Juz, saving incrementally per Juz
  let completedJuz = 0;
  const db = await openOfflineDb();

  const fetchAndSaveJuz = async (juz: number) => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (doneJuzSet.has(juz) && existingWords.size > 0) {
      completedJuz += 1;
      const pct = 24 + Math.round((completedJuz / 30) * 76);
      onProgress(pct, `دابەزاندنا رێزێن موسحەفێ و تەجویدی (جزئـ ${completedJuz}/٣٠)...`);
      return;
    }

    const pageWordsForJuz = new Map<number, Record<string, WordToken[]>>();
    const fallbackPagesForJuz = new Map<number, AyahData[]>();
    let pageParam = 1;

    while (pageParam) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const url = `https://api.quran.com/api/v4/verses/by_juz/${juz}?words=true&per_page=600&page=${pageParam}&word_fields=text_qpc_hafs,text_uthmani,text_uthmani_tajweed,line_number,page_number`;
      const json = await fetchJsonWithRetry<{
        verses?: Array<{
          verse_key: string;
          page_number?: number;
          juz_number?: number;
          rub_el_hizb_number?: number;
          sajdah_number?: number | null;
          words?: Array<{
            id: number;
            position: number;
            char_type_name: string;
            text_qpc_hafs?: string;
            text_uthmani: string;
            text_uthmani_tajweed?: string;
            line_number?: number;
            page_number?: number;
            transliteration?: { text?: string };
            translation?: { text?: string };
          }>;
        }>;
        pagination?: { next_page?: number | null };
      }>(url, signal, 3, 25000);

      for (const v of json.verses ?? []) {
        const [sNumRaw, aNumRaw] = v.verse_key.split(':').map(Number);
        const sNum = sNumRaw || 1;
        const aNum = aNumRaw || 1;
        const sPad = String(sNum).padStart(3, '0');
        const aPad = String(aNum).padStart(3, '0');
        const versePage = v.page_number ?? v.words?.[0]?.page_number ?? 1;

        if (!pageWordsForJuz.has(versePage)) {
          pageWordsForJuz.set(versePage, {});
        }
        const pageEntry = pageWordsForJuz.get(versePage)!;

        let seqWordIdx = 0;
        const verseTextParts: string[] = [];
        pageEntry[v.verse_key] = (v.words ?? [])
          .filter((w) => w.char_type_name === 'word' || w.char_type_name === 'end')
          .map((w) => {
            let resolvedAudioUrl: string | null = null;
            let fallbackAudioUrl: string | null = null;
            const qpcWord = w.text_qpc_hafs || w.text_uthmani;
            if (w.char_type_name === 'word') {
              seqWordIdx += 1;
              verseTextParts.push(qpcWord);
              const wPad = String(seqWordIdx).padStart(3, '0');
              resolvedAudioUrl = `https://audios.quranwbw.com/words/${sNum}/${sPad}_${aPad}_${wPad}.mp3`;
              fallbackAudioUrl = `https://audio.qurancdn.com/wbw/${sPad}_${aPad}_${wPad}.mp3`;
            }
            return {
              id: w.id,
              position: w.position,
              textUthmani: qpcWord,
              textTajweed: w.text_uthmani_tajweed ?? qpcWord,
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

        if (!hasAllTextPages && !existingPages.has(versePage)) {
          if (!fallbackPagesForJuz.has(versePage)) {
            fallbackPagesForJuz.set(versePage, []);
          }
          const globalNum = getGlobalAyahIndex(sNum, aNum, (SURAH_GLOBAL_OFFSETS[sNum] ?? 0) + aNum);
          const surahMeta = SURAHS.find((item) => item.number === sNum);
          fallbackPagesForJuz.get(versePage)!.push({
            number: globalNum,
            numberInSurah: aNum,
            surahNumber: sNum,
            surahNameAr: surahMeta ? `سُورَةُ ${surahMeta.nameAr}` : '',
            surahNameEn: surahMeta?.nameEn ?? '',
            textAr: verseTextParts.join(' '),
            textKu: getBadiniTafsirForAyah(badiniLines, sNum, aNum, globalNum),
            textEn: '',
            tafsirAr: arTafsirByGlobal.get(globalNum) ?? '',
            page: versePage,
            juz: v.juz_number ?? juz,
            hizbQuarter: v.rub_el_hizb_number ?? 1,
            sajda: Boolean(v.sajdah_number),
          });
        }
      }

      pageParam = json.pagination?.next_page ?? 0;
    }

    // Merge and save incrementally into IndexedDB (handles pages spanning two Juz!)
    for (const [pageNum, wordsMap] of pageWordsForJuz.entries()) {
      const prevWords = await getPageWordsFromIDB(pageNum);
      const mergedWords = prevWords ? { ...prevWords, ...wordsMap } : wordsMap;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_WORDS, 'readwrite');
        tx.objectStore(STORE_WORDS).put(mergedWords, pageNum);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      existingWords.add(pageNum);
    }

    if (!hasAllTextPages && fallbackPagesForJuz.size > 0) {
      for (const [pageNum, ayahs] of fallbackPagesForJuz.entries()) {
        const prevPg = await getMushafPageFromIDB(pageNum);
        const byGlobal = new Map<number, AyahData>();
        (prevPg?.ayahs ?? []).forEach((a) => byGlobal.set(a.number, a));
        ayahs.forEach((a) => byGlobal.set(a.number, a));
        const mergedAyahs = Array.from(byGlobal.values()).sort((a, b) => a.number - b.number);
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_PAGES, 'readwrite');
          tx.objectStore(STORE_PAGES).put({ pageNumber: pageNum, ayahs: mergedAyahs });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
    }

    doneJuzSet.add(juz);
    saveOfflineDoneJuzSet(doneJuzSet);

    completedJuz += 1;
    const pct = 24 + Math.round((completedJuz / 30) * 76);
    onProgress(pct, `دابەزاندنا رێزێن موسحەفێ و تەجویدی (جزئـ ${completedJuz}/٣٠)...`);
  };

  for (let start = 1; start <= 30; start += 2) {
    const batch = [start, start + 1].filter((j) => j <= 30);
    await Promise.all(batch.map((j) => fetchAndSaveJuz(j)));
  }

  onProgress(100, 'ھەمی ٦٠٤ لاپەڕێن موسحەفێ بێ ئینتەرنێت ئامادەنە');
}

// ============================================================================
// Offline Audio Cache (Cache API)
// ============================================================================

export function getOfflineAudioMap(): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(OFFLINE_AUDIO_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

function saveOfflineAudioMap(map: Record<string, number[]>): void {
  try {
    localStorage.setItem(OFFLINE_AUDIO_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getOfflineWordPenSurahs(): number[] {
  try {
    const raw = localStorage.getItem(OFFLINE_WORDPEN_SURAHS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as number[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineWordPenSurahs(surahs: number[]): void {
  try {
    localStorage.setItem(OFFLINE_WORDPEN_SURAHS_KEY, JSON.stringify(surahs));
  } catch {
    // ignore
  }
}

function markWordPenSurahDownloaded(surahNumber: number): void {
  const list = new Set(getOfflineWordPenSurahs());
  list.add(surahNumber);
  saveOfflineWordPenSurahs(Array.from(list).sort((a, b) => a - b));
}

export function isSurahAudioDownloaded(surahNumber: number, reciterId: string): boolean {
  const folder = normalizeOfflineReciterId(reciterId);
  const map = getOfflineAudioMap();
  return Boolean(map[folder]?.includes(surahNumber));
}

export function getSurahAudioUrls(surahNumber: number, reciterId: string): string[] {
  const folder = LEGACY_RECITER_MAP[reciterId] ?? reciterId;
  const surah = SURAHS.find((s) => s.number === surahNumber);
  if (!surah) return [];
  const sPad = String(surahNumber).padStart(3, '0');
  const urls: string[] = [];
  for (let a = 1; a <= surah.ayahCount; a++) {
    const aPad = String(a).padStart(3, '0');
    urls.push(`https://everyayah.com/data/${folder}/${sPad}${aPad}.mp3`);
  }
  return urls;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    (typeof e.message === 'string' && /quota/i.test(e.message))
  );
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  signal: AbortSignal | undefined,
  worker: (item: T, index: number, innerSignal: AbortSignal) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let nextIdx = 0;
  let firstErr: unknown = null;
  let hasErr = false;
  const innerController = new AbortController();
  const onExternalAbort = () => {
    if (!hasErr) {
      hasErr = true;
      firstErr = new DOMException('Aborted', 'AbortError');
    }
    innerController.abort();
  };
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  signal?.addEventListener('abort', onExternalAbort, { once: true });
  const workerCount = Math.max(1, Math.min(concurrency, items.length));

  const runWorker = async () => {
    while (!hasErr) {
      if (innerController.signal.aborted) {
        if (!hasErr) {
          hasErr = true;
          firstErr = new DOMException('Aborted', 'AbortError');
        }
        return;
      }
      const current = nextIdx++;
      if (current >= items.length) return;
      try {
        await worker(items[current], current, innerController.signal);
      } catch (err) {
        if (!hasErr) {
          hasErr = true;
          firstErr = err;
          innerController.abort();
        }
        return;
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  } finally {
    signal?.removeEventListener('abort', onExternalAbort);
  }
  if (hasErr) throw firstErr;
}

async function fetchAndCacheAudioWithRetry(
  cache: Cache | null,
  url: string,
  signal?: AbortSignal,
  retries = 2,
  timeoutMs = 14000
): Promise<void> {
  const useNative = isNativeFilesystemAvailable();
  if (useNative && (await hasNativeAudioFile(url))) return;
  if (cache) {
    const existing = await cache.match(url);
    if (existing) {
      if (useNative) {
        try {
          const blob = await existing.blob();
          if (blob.size >= 100) {
            await saveNativeAudioBlob(url, blob);
          }
        } catch {
          // re-fetch below if migration fails
        }
        if (await hasNativeAudioFile(url)) return;
      } else {
        return;
      }
    }
  }

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), timeoutMs);
    const onExternalAbort = () => timeoutController.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const res = await fetch(url, { mode: 'cors', signal: timeoutController.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (blob.size < 100) throw new Error('Empty audio payload');
      if (useNative) {
        const saved = await saveNativeAudioBlob(url, blob);
        if (saved) return;
        if (cache) {
          await cache.put(
            url,
            new Response(blob, {
              status: 200,
              headers: {
                'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
              },
            })
          );
          return;
        }
        throw new Error('Failed to save audio to native Directory.Data');
      }
      if (cache) {
        await cache.put(
          url,
          new Response(blob, {
            status: 200,
            headers: {
              'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
            },
          })
        );
        return;
      }
      throw new Error('Audio storage unavailable');
    } catch (err) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (isQuotaExceededError(err)) throw err;
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }
  throw lastErr;
}

async function getSurahWordPenEntries(
  surahNumber: number,
  signal?: AbortSignal
): Promise<Array<{ primary: string; fallback?: string | null }>> {
  const surah = SURAHS.find((s) => s.number === surahNumber);
  if (!surah) return [];
  const nextSurah = SURAHS.find((s) => s.number === surahNumber + 1);
  const surahEndPage = nextSurah ? nextSurah.startPage : 604;

  const byPrimary = new Map<string, string | null | undefined>();
  for (let pg = surah.startPage; pg <= surahEndPage; pg++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const wordsMap = await getPageWordsFromIDB(pg);
    if (wordsMap) {
      Object.values(wordsMap).forEach((tokens) => {
        tokens.forEach((tok) => {
          if (tok.surahNumber === surahNumber && tok.audioUrl) {
            byPrimary.set(tok.audioUrl, tok.fallbackAudioUrl);
          }
        });
      });
    } else {
      try {
        const json = await fetchJsonWithRetry<{
          verses?: Array<{
            verse_key: string;
            words?: Array<{ char_type_name: string }>;
          }>;
        }>(
          `https://api.quran.com/api/v4/verses/by_page/${pg}?words=true&word_fields=text_uthmani,line_number`,
          signal,
          2,
          15000
        );
        for (const v of json.verses ?? []) {
          const [sN, aN] = v.verse_key.split(':').map(Number);
          if (sN !== surahNumber) continue;
          let idx = 0;
          const sPad = String(sN).padStart(3, '0');
          const aPad = String(aN).padStart(3, '0');
          for (const w of v.words ?? []) {
            if (w.char_type_name === 'word') {
              idx += 1;
              const wPad = String(idx).padStart(3, '0');
              byPrimary.set(
                `https://audios.quranwbw.com/words/${sN}/${sPad}_${aPad}_${wPad}.mp3`,
                `https://audio.qurancdn.com/wbw/${sPad}_${aPad}_${wPad}.mp3`
              );
            }
          }
        }
      } catch (err) {
        if (signal?.aborted) throw err;
        // ignore optional word fetch error for missing page
      }
    }
  }

  return Array.from(byPrimary.entries()).map(([primary, fallback]) => ({ primary, fallback }));
}

async function cacheWordPenEntryBestEffort(
  cache: Cache | null,
  entry: { primary: string; fallback?: string | null },
  signal?: AbortSignal
): Promise<boolean> {
  const useNative = isNativeFilesystemAvailable();
  if (useNative && (await hasNativeAudioFile(entry.primary))) return true;
  if (cache && (await cache.match(entry.primary))) return true;
  try {
    await fetchAndCacheAudioWithRetry(cache, entry.primary, signal, 1, 9000);
    return true;
  } catch (err) {
    if (signal?.aborted) throw err;
    if (isQuotaExceededError(err)) throw err;
    if (entry.fallback) {
      if (useNative && (await hasNativeAudioFile(entry.fallback))) return true;
      if (cache && (await cache.match(entry.fallback))) return true;
      try {
        await fetchAndCacheAudioWithRetry(cache, entry.fallback, signal, 1, 9000);
        return true;
      } catch (fbErr) {
        if (signal?.aborted) throw fbErr;
        if (isQuotaExceededError(fbErr)) throw fbErr;
      }
    }
    return false;
  }
}

export async function downloadSurahAudioOffline(
  surahNumber: number,
  reciterId: string,
  includeWordPenAudio: boolean,
  onProgress: (percent: number, doneCount: number, totalCount: number) => void,
  signal?: AbortSignal
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('OFFLINE_NOW');
  }
  const useNative = isNativeFilesystemAvailable();
  if (!useNative && typeof caches === 'undefined') {
    throw new Error('Cache API unavailable');
  }
  try {
    navigator.storage?.persist?.().catch(() => false);
  } catch {
    // ignore
  }
  const cache = typeof caches !== 'undefined' ? await caches.open(AUDIO_CACHE_NAME) : null;
  const ayahUrls = getSurahAudioUrls(surahNumber, reciterId);
  const wordEntries = includeWordPenAudio
    ? await getSurahWordPenEntries(surahNumber, signal)
    : [];

  const total = ayahUrls.length + wordEntries.length;
  let completed = 0;
  let lastEmit = 0;
  const emitProgress = (force = false) => {
    const now = Date.now();
    if (force || now - lastEmit >= 120 || completed >= total) {
      lastEmit = now;
      onProgress(Math.round((completed / Math.max(1, total)) * 100), completed, total);
    }
  };
  emitProgress(true);

  const failedAyahUrls: string[] = [];
  await runWithConcurrency(ayahUrls, 8, signal, async (url, _idx, innerSignal) => {
    try {
      await fetchAndCacheAudioWithRetry(cache, url, innerSignal, 2, 14000);
      completed += 1;
      emitProgress();
    } catch (err) {
      if (innerSignal.aborted || signal?.aborted || isQuotaExceededError(err)) throw err;
      failedAyahUrls.push(url);
    }
  });

  if (failedAyahUrls.length > 0) {
    const stillFailed: string[] = [];
    let lastRetryErr: unknown = null;
    await runWithConcurrency(failedAyahUrls, 4, signal, async (url, _idx, innerSignal) => {
      try {
        await fetchAndCacheAudioWithRetry(cache, url, innerSignal, 2, 18000);
        completed += 1;
        emitProgress();
      } catch (err) {
        if (innerSignal.aborted || signal?.aborted || isQuotaExceededError(err)) throw err;
        lastRetryErr = err;
        stillFailed.push(url);
      }
    });
    if (stillFailed.length > 0) {
      throw lastRetryErr ?? new Error('Incomplete surah audio download');
    }
  }

  const folder = normalizeOfflineReciterId(reciterId);
  const map = getOfflineAudioMap();
  const list = new Set(map[folder] ?? []);
  list.add(surahNumber);
  map[folder] = Array.from(list).sort((a, b) => a - b);
  saveOfflineAudioMap(map);

  if (includeWordPenAudio && wordEntries.length > 0) {
    await runWithConcurrency(wordEntries, 12, signal, async (entry, _idx, innerSignal) => {
      await cacheWordPenEntryBestEffort(cache, entry, innerSignal);
      completed += 1;
      emitProgress();
    });
    markWordPenSurahDownloaded(surahNumber);
  }
  emitProgress(true);
}

export interface BatchOfflineAudioProgress {
  percent: number;
  phase: 'audio' | 'wordpen';
  surahNumber: number;
  surahNameAr: string;
  doneSurahs: number;
  totalSurahs: number;
  itemDone?: number;
  itemTotal?: number;
}

export async function downloadAllSurahsForReciterOffline(
  reciterId: string,
  includeWordPenAudio: boolean,
  onProgress: (progress: BatchOfflineAudioProgress) => void,
  signal?: AbortSignal,
  onSurahCommitted?: () => void
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('OFFLINE_NOW');
  }
  const useNative = isNativeFilesystemAvailable();
  if (!useNative && typeof caches === 'undefined') {
    throw new Error('Cache API unavailable');
  }
  try {
    navigator.storage?.persist?.().catch(() => false);
  } catch {
    // ignore
  }

  const cache = typeof caches !== 'undefined' ? await caches.open(AUDIO_CACHE_NAME) : null;
  const folder = normalizeOfflineReciterId(reciterId);
  const existingAudioMap = getOfflineAudioMap();
  const downloadedAudioSet = new Set<number>(existingAudioMap[folder] ?? []);

  const totalAyahFiles = SURAHS.reduce((sum, s) => sum + s.ayahCount, 0);
  let completedAyahFiles = SURAHS.reduce(
    (sum, s) => sum + (downloadedAudioSet.has(s.number) ? s.ayahCount : 0),
    0
  );

  const audioWeight = includeWordPenAudio ? 55 : 100;
  const wordPenWeight = includeWordPenAudio ? 45 : 0;
  let maxPct = 0;
  let lastEmit = 0;
  const emitThrottled = (payload: BatchOfflineAudioProgress, force = false) => {
    const safePct = Math.min(100, Math.max(maxPct, payload.percent));
    maxPct = safePct;
    const now = Date.now();
    if (force || now - lastEmit >= 120 || safePct === 100) {
      lastEmit = now;
      onProgress({ ...payload, percent: safePct });
    }
  };

  // Stage 1: Download Ayah recitations for all 114 Surahs first (fast & unlocks full 114-surah playback)
  for (let idx = 0; idx < SURAHS.length; idx++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const surah = SURAHS[idx];
    if (downloadedAudioSet.has(surah.number)) {
      const pct = Math.round((completedAyahFiles / totalAyahFiles) * audioWeight);
      emitThrottled(
        {
          percent: pct,
          phase: 'audio',
          surahNumber: surah.number,
          surahNameAr: surah.nameAr,
          doneSurahs: idx + 1,
          totalSurahs: SURAHS.length,
        },
        idx === SURAHS.length - 1
      );
      continue;
    }

    const ayahUrls = getSurahAudioUrls(surah.number, reciterId);
    const failedUrls: string[] = [];
    let surahDone = 0;

    await runWithConcurrency(ayahUrls, 10, signal, async (url, _i, innerSignal) => {
      try {
        await fetchAndCacheAudioWithRetry(cache, url, innerSignal, 2, 14000);
        completedAyahFiles += 1;
        surahDone += 1;
        const pct = Math.min(
          audioWeight,
          Math.round((completedAyahFiles / totalAyahFiles) * audioWeight)
        );
        emitThrottled({
          percent: pct,
          phase: 'audio',
          surahNumber: surah.number,
          surahNameAr: surah.nameAr,
          doneSurahs: idx,
          totalSurahs: SURAHS.length,
          itemDone: surahDone,
          itemTotal: ayahUrls.length,
        });
      } catch (err) {
        if (innerSignal.aborted || signal?.aborted || isQuotaExceededError(err)) throw err;
        failedUrls.push(url);
      }
    });

    const stillFailedUrls: string[] = [];
    let lastRetryErr: unknown = null;
    if (failedUrls.length > 0) {
      await runWithConcurrency(failedUrls, 4, signal, async (url, _i, innerSignal) => {
        try {
          await fetchAndCacheAudioWithRetry(cache, url, innerSignal, 2, 18000);
          completedAyahFiles += 1;
          surahDone += 1;
          const pct = Math.min(
            audioWeight,
            Math.round((completedAyahFiles / totalAyahFiles) * audioWeight)
          );
          emitThrottled({
            percent: pct,
            phase: 'audio',
            surahNumber: surah.number,
            surahNameAr: surah.nameAr,
            doneSurahs: idx,
            totalSurahs: SURAHS.length,
            itemDone: surahDone,
            itemTotal: ayahUrls.length,
          });
        } catch (err) {
          if (innerSignal.aborted || signal?.aborted || isQuotaExceededError(err)) throw err;
          lastRetryErr = err;
          stillFailedUrls.push(url);
        }
      });
    }

    if (stillFailedUrls.length > 0) {
      const wentOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      // Stop if network dropped or multiple ayahs failed; skip only rare 1-2 stubborn ayahs while online
      if (wentOffline || stillFailedUrls.length > 2 || stillFailedUrls.length >= ayahUrls.length) {
        throw lastRetryErr ?? new Error('Incomplete surah audio download');
      }
      continue;
    }

    downloadedAudioSet.add(surah.number);
    const freshMap = getOfflineAudioMap();
    const freshList = new Set(freshMap[folder] ?? []);
    freshList.add(surah.number);
    freshMap[folder] = Array.from(freshList).sort((a, b) => a - b);
    saveOfflineAudioMap(freshMap);
    onSurahCommitted?.();
  }

  // Stage 2: Optional Word-Pen audio across all 114 Surahs (resumable per Surah, weighted by Ayah count so big Surahs move smoothly)
  if (includeWordPenAudio) {
    const wordPenDoneSet = new Set<number>(getOfflineWordPenSurahs());
    const surahWeights = SURAHS.map((s) => Math.max(1, s.ayahCount));
    const totalWeight = surahWeights.reduce((sum, w) => sum + w, 0);
    let completedWeight = SURAHS.reduce(
      (sum, s, i) => sum + (wordPenDoneSet.has(s.number) ? surahWeights[i] : 0),
      0
    );

    for (let idx = 0; idx < SURAHS.length; idx++) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const surah = SURAHS[idx];
      const thisWeight = surahWeights[idx];
      if (wordPenDoneSet.has(surah.number)) {
        const pct = audioWeight + Math.round((completedWeight / totalWeight) * wordPenWeight);
        emitThrottled(
          {
            percent: Math.min(100, pct),
            phase: 'wordpen',
            surahNumber: surah.number,
            surahNameAr: surah.nameAr,
            doneSurahs: idx + 1,
            totalSurahs: SURAHS.length,
          },
          idx === SURAHS.length - 1
        );
        continue;
      }

      const entries = await getSurahWordPenEntries(surah.number, signal);
      let wordDone = 0;
      const wordTotal = entries.length;

      emitThrottled(
        {
          percent: audioWeight + Math.round((completedWeight / totalWeight) * wordPenWeight),
          phase: 'wordpen',
          surahNumber: surah.number,
          surahNameAr: surah.nameAr,
          doneSurahs: idx,
          totalSurahs: SURAHS.length,
          itemDone: 0,
          itemTotal: wordTotal,
        },
        true
      );

      await runWithConcurrency(entries, 12, signal, async (entry, _i, innerSignal) => {
        await cacheWordPenEntryBestEffort(cache, entry, innerSignal);
        wordDone += 1;
        const subProgress = wordTotal > 0 ? wordDone / wordTotal : 1;
        const pct =
          audioWeight +
          Math.round(((completedWeight + subProgress * thisWeight) / totalWeight) * wordPenWeight);
        emitThrottled({
          percent: Math.min(99, pct),
          phase: 'wordpen',
          surahNumber: surah.number,
          surahNameAr: surah.nameAr,
          doneSurahs: idx,
          totalSurahs: SURAHS.length,
          itemDone: wordDone,
          itemTotal: wordTotal,
        });
      });

      completedWeight += thisWeight;
      wordPenDoneSet.add(surah.number);
      markWordPenSurahDownloaded(surah.number);
      emitThrottled(
        {
          percent: audioWeight + Math.round((completedWeight / totalWeight) * wordPenWeight),
          phase: 'wordpen',
          surahNumber: surah.number,
          surahNameAr: surah.nameAr,
          doneSurahs: idx + 1,
          totalSurahs: SURAHS.length,
          itemDone: wordTotal,
          itemTotal: wordTotal,
        },
        true
      );
      onSurahCommitted?.();
    }
  }

  onProgress({
    percent: 100,
    phase: includeWordPenAudio ? 'wordpen' : 'audio',
    surahNumber: 114,
    surahNameAr: 'الناس',
    doneSurahs: 114,
    totalSurahs: 114,
  });
}

export async function deleteSurahAudioOffline(
  surahNumber: number,
  reciterId: string
): Promise<void> {
  const urls = getSurahAudioUrls(surahNumber, reciterId);
  if (isNativeFilesystemAvailable()) {
    await Promise.all(urls.map((u) => deleteNativeAudioFile(u)));
  }
  if (typeof caches !== 'undefined') {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    await Promise.all(urls.map((u) => cache.delete(u)));
  }
  const folder = normalizeOfflineReciterId(reciterId);
  const map = getOfflineAudioMap();
  if (map[folder]) {
    map[folder] = map[folder].filter((n) => n !== surahNumber);
    saveOfflineAudioMap(map);
  }
}

export async function clearAllOfflineAudio(): Promise<void> {
  if (isNativeFilesystemAvailable()) {
    await clearAllNativeAudioFiles();
  }
  if (typeof caches !== 'undefined') {
    await caches.delete(AUDIO_CACHE_NAME);
  }
  saveOfflineAudioMap({});
  saveOfflineWordPenSurahs([]);
  activeBlobUrls.forEach((blobUrl) => URL.revokeObjectURL(blobUrl));
  activeBlobUrls.clear();
}

export async function cacheSingleAudioInBackground(url: string): Promise<void> {
  try {
    if (isNativeFilesystemAvailable()) {
      if (await hasNativeAudioFile(url)) return;
      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        await saveNativeAudioBlob(url, blob);
      }
      return;
    }
    if (typeof caches === 'undefined') return;
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return;
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) await cache.put(url, res);
  } catch {
    // ignore CORS or network issues for background Muezzin caching
  }
}

/**
 * Synchronous lookup for already-resolved native file URIs or Blob URLs so user-gesture
 * audio playback never loses browser gesture activation waiting on async storage.
 */
export function getCachedAudioBlobUrlSync(url: string): string | null {
  return getCachedNativeAudioUrlSync(url) ?? activeBlobUrls.get(url) ?? null;
}

/**
 * Checks native Directory.Data first on Android/iOS, then CacheStorage on web;
 * if the audio file was downloaded offline, returns a local playable URL so <audio>
 * plays seamlessly with zero internet. Otherwise returns the original HTTPS URL.
 */
export async function resolvePlayableAudioUrl(url: string): Promise<string> {
  if (isNativeFilesystemAvailable()) {
    const nativeUrl = await resolveNativeAudioUrl(url);
    if (nativeUrl) return nativeUrl;
  }

  const existingBlob = activeBlobUrls.get(url);
  if (existingBlob) return existingBlob;

  try {
    if (typeof caches === 'undefined') return url;
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const matched = await cache.match(url);
    if (!matched) return url;

    const blob = await matched.blob();
    const blobUrl = URL.createObjectURL(blob);

    // Keep cache bounded to avoid excessive memory usage across long listening sessions
    if (activeBlobUrls.size > 40) {
      const oldestKey = activeBlobUrls.keys().next().value;
      if (oldestKey) {
        const oldUrl = activeBlobUrls.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        activeBlobUrls.delete(oldestKey);
      }
    }
    activeBlobUrls.set(url, blobUrl);
    return blobUrl;
  } catch {
    return url;
  }
}
