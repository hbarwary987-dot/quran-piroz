import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowRight,
  BookOpen,
  BookText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Eye,
  FileUp,
  List,
  Moon,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FIQH_QA_ITEMS, type FiqhCategory } from '../data/newSections';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const FIQH_BOOK_URL = '/assets/aistudio/_____________dc3bfdbc.pdf';
const TOTAL_PAGES = 192;
const PAGE_STORAGE_KEY = 'quran_fiqh_book_page';
const THEME_STORAGE_KEY = 'quran_fiqh_book_theme';
const INK_ENHANCE_KEY = 'quran_fiqh_ink_enhance';
const TEXT_SIZE_KEY = 'quran_fiqh_text_size';
const READER_MODE_KEY = 'quran_fiqh_reader_mode';
const FONT_MODE_KEY = 'quran_fiqh_font_mode_v2';
const BLANK_LEAF_PAGES = new Set([2, 4]);

const IDB_NAME = 'quran_fiqh_pdf_db';
const IDB_STORE = 'pdf_files';
const IDB_KEY = 'fiqh_book_main';

type PaperTheme = 'ivory' | 'warm' | 'night';
type ReaderMode = 'book' | 'text';
type TextScale = 'sm' | 'md' | 'lg' | 'xl';
type FontRenderMode = 'paths' | 'webfont' | 'system';

const FONT_MODE_LABELS: Record<FontRenderMode, string> = {
  paths: 'فۆنتێ ڕەسەن',
  webfont: 'وێب فۆنت',
  system: 'فۆنتێ ئامیری',
};

interface FiqhChapter {
  page: number;
  title: string;
  arabicTitle?: string;
}

const FIQH_CHAPTERS: FiqhChapter[] = [
  { page: 1, title: 'بەرگێ کتێبێ' },
  { page: 5, title: 'پێشگۆتن' },
  { page: 7, title: 'کتێبا ئێکێ: پاقژی', arabicTitle: 'كتاب الطهارة' },
  { page: 33, title: 'کتێبا دووێ: نڤێژ', arabicTitle: 'كتاب الصلاة' },
  { page: 63, title: 'کتێبا سێیێ: جەنازە', arabicTitle: 'كتاب الجنائز' },
  { page: 71, title: 'کتێبا چارێ: زەکات', arabicTitle: 'كتاب الزكاة' },
  { page: 81, title: 'کتێبا پێنجێ: خومس', arabicTitle: 'كتاب الخمس' },
  { page: 83, title: 'کتێبا شەشێ: ڕۆژی', arabicTitle: 'كتاب الصوم' },
  { page: 91, title: 'کتێبا حەفتێ: حەج', arabicTitle: 'كتاب الحج' },
  { page: 101, title: 'کتێبا هەشتێ: ژنئینان', arabicTitle: 'كتاب النكاح' },
  { page: 108, title: 'کتێبا نەهێ: ژنبەردان', arabicTitle: 'كتاب الطلاق' },
  { page: 122, title: 'کتێبا دەهێ: فرۆتن', arabicTitle: 'كتاب البيع' },
  { page: 147, title: 'کتێبا یازدێ: سویندان', arabicTitle: 'كتاب الأيمان' },
  { page: 149, title: 'کتێبا دوازدێ: نەزران', arabicTitle: 'كتاب النذر' },
  { page: 151, title: 'کتێبا سێزدێ: خوارنان', arabicTitle: 'كتاب الأطعمة' },
  { page: 156, title: 'کتێبا چاردێ: ڤەخوارنان', arabicTitle: 'كتاب الأشربة' },
  { page: 158, title: 'کتێبا پازدێ: جلکان', arabicTitle: 'كتاب اللباس' },
  { page: 159, title: 'کتێبا شازدێ: قوربانان', arabicTitle: 'كتاب الأضحية' },
  { page: 162, title: 'کتێبا هەڤدێ: دختۆریێ', arabicTitle: 'كتاب الطب' },
  { page: 163, title: 'کتێبا هەژدێ: وەکالەتێ', arabicTitle: 'كتاب الوكالة' },
  { page: 164, title: 'کتێبا نۆزدێ: دەمان و کەفالەتێ', arabicTitle: 'كتاب الضمانة والكفالة' },
  { page: 165, title: 'کتێبا بیستێ: پێکهاتنێ', arabicTitle: 'كتاب الصلح' },
  { page: 166, title: 'کتێبا بیست و ئێکێ: حەوالێ', arabicTitle: 'كتاب الحوالة' },
  { page: 167, title: 'کتێبا بیست و دووێ: موفلسی', arabicTitle: 'كتاب المفلس' },
  { page: 168, title: 'کتێبا بیست و سێیێ: تشتێ بەرزە', arabicTitle: 'كتاب اللقطة' },
  { page: 169, title: 'کتێبا بیست و چارێ: قەزایێ', arabicTitle: 'كتاب القضاء' },
  { page: 171, title: 'کتێبا بیست و پێنجێ: هەڤڕکی', arabicTitle: 'كتاب الخصومة' },
  { page: 173, title: 'کتێبا بیست و شەشێ: حەدودان', arabicTitle: 'كتاب الحدود' },
  { page: 179, title: 'کتێبا بیست و حەفتێ: قیساس (تۆلستاندن)', arabicTitle: 'كتاب القصاص' },
  { page: 181, title: 'کتێبا بیست و هەشتێ: دیەت و برینان', arabicTitle: 'كتاب الديات' },
  { page: 184, title: 'کتێبا بیست و نەهێ: وەسیەت', arabicTitle: 'كتاب الوصية' },
  { page: 185, title: 'کتێبا سیهێ: میرات', arabicTitle: 'كتاب المواريث' },
  { page: 187, title: 'کتێبا سیهـ و ئێکێ: جیهاد', arabicTitle: 'كتاب الجهاد والسير' },
  { page: 192, title: 'ناڤەڕۆک' },
];

const FIQH_CATEGORIES: Array<{ id: 'all' | FiqhCategory; labelKu: string }> = [
  { id: 'all', labelKu: 'هەمی بابەت' },
  { id: 'taharah', labelKu: 'پاقژی و دەستنڤێژ' },
  { id: 'salah', labelKu: 'نڤێژ' },
  { id: 'sawm', labelKu: 'ڕۆژی' },
  { id: 'zakah', labelKu: 'زەکات و خێر' },
  { id: 'aqidah', labelKu: 'عەقیدە' },
  { id: 'muamalat', labelKu: 'ژیان و مامەڵە' },
];

const ZOOM_PRESETS = [0.85, 1, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9, 2.05, 2.2] as const;
const DEFAULT_ZOOM_INDEX = 1;

const ZOOM_WIDTH_CLASSES: readonly string[] = [
  'w-[85%]',
  'w-full',
  'w-[115%]',
  'w-[130%]',
  'w-[145%]',
  'w-[160%]',
  'w-[175%]',
  'w-[190%]',
  'w-[205%]',
  'w-[220%]',
];

const PROGRESS_WIDTH_CLASSES: Record<number, string> = {
  0: 'w-[0%]',
  5: 'w-[5%]',
  10: 'w-[10%]',
  15: 'w-[15%]',
  20: 'w-[20%]',
  25: 'w-[25%]',
  30: 'w-[30%]',
  35: 'w-[35%]',
  40: 'w-[40%]',
  45: 'w-[45%]',
  50: 'w-[50%]',
  55: 'w-[55%]',
  60: 'w-[60%]',
  65: 'w-[65%]',
  70: 'w-[70%]',
  75: 'w-[75%]',
  80: 'w-[80%]',
  85: 'w-[85%]',
  90: 'w-[90%]',
  95: 'w-[95%]',
  100: 'w-full',
};

const TEXT_QUESTION_SIZE_CLASSES: Record<TextScale, string> = {
  sm: 'text-[16px] sm:text-[17px]',
  md: 'text-[18px] sm:text-[19px]',
  lg: 'text-[20px] sm:text-[22px]',
  xl: 'text-[22px] sm:text-[24px]',
};

const TEXT_ANSWER_SIZE_CLASSES: Record<TextScale, string> = {
  sm: 'text-[15.5px] sm:text-[16.5px] leading-[2]',
  md: 'text-[17px] sm:text-[18px] leading-[2.08]',
  lg: 'text-[19px] sm:text-[20.5px] leading-[2.14]',
  xl: 'text-[21px] sm:text-[22.5px] leading-[2.18]',
};

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)] ?? digit);
}

function parseUserPageInput(raw: string): number | null {
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^\d]/g, '');

  if (!normalized) return null;
  const parsed = Number.parseInt(normalized, 10);
  if (Number.isNaN(parsed)) return null;
  return Math.min(TOTAL_PAGES, Math.max(1, parsed));
}

function clampPage(page: number, maxPages = TOTAL_PAGES): number {
  return Math.min(maxPages, Math.max(1, Math.round(page)));
}

function readStoredPage(): number {
  try {
    const saved = localStorage.getItem(PAGE_STORAGE_KEY);
    if (!saved) return 1;
    const num = Number.parseInt(saved, 10);
    if (Number.isNaN(num)) return 1;
    return clampPage(num);
  } catch {
    return 1;
  }
}

function readStoredTheme(): PaperTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'ivory' || saved === 'warm' || saved === 'night') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'ivory';
}

function readStoredInkEnhance(): boolean {
  try {
    const saved = localStorage.getItem(INK_ENHANCE_KEY);
    if (saved === '0') return false;
  } catch {
    // ignore
  }
  return true;
}

function readStoredTextScale(): TextScale {
  try {
    const saved = localStorage.getItem(TEXT_SIZE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg' || saved === 'xl') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'md';
}

function readStoredReaderMode(): ReaderMode {
  try {
    const saved = localStorage.getItem(READER_MODE_KEY);
    if (saved === 'text' || saved === 'book') return saved;
  } catch {
    // ignore
  }
  return 'book';
}

function readStoredFontMode(): FontRenderMode {
  try {
    const saved = localStorage.getItem(FONT_MODE_KEY);
    if (saved === 'paths' || saved === 'webfont' || saved === 'system') return saved;
  } catch {
    // ignore
  }
  return 'paths';
}

function getActiveChapter(page: number): FiqhChapter {
  let active = FIQH_CHAPTERS[0];
  for (const chapter of FIQH_CHAPTERS) {
    if (chapter.page <= page) {
      active = chapter;
    } else {
      break;
    }
  }
  return active;
}

function isPdfSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function openPdfDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function loadStoredPdfBytes(): Promise<{ bytes: Uint8Array; name: string } | null> {
  const db = await openPdfDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result as { buffer?: ArrayBuffer; name?: string } | undefined;
        if (val?.buffer && val.buffer.byteLength > 0) {
          const bytes = new Uint8Array(val.buffer);
          if (isPdfSignature(bytes)) {
            resolve({ bytes, name: val.name || 'فقهێ ئیسلامێ.pdf' });
            return;
          }
        }
        resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveStoredPdfBytes(buffer: ArrayBuffer, name: string): Promise<void> {
  const db = await openPdfDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ buffer, name }, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function clearStoredPdfBytes(): Promise<void> {
  const db = await openPdfDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Enhances Arabic / Badini book text legibility on interior PDF pages:
 * Deepens anti-aliased grey ink strokes into crisp, dark charcoal-black ink
 * and lifts faint background noise to clean paper tone without eroding thin harakat.
 */
function sharpenInkCanvas(canvas: HTMLCanvasElement, paperTheme: PaperTheme): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  if (w < 4 || h < 4) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const totalPixels = w * h;

  const paperR = paperTheme === 'warm' ? 243 : 252;
  const paperG = paperTheme === 'warm' ? 231 : 247;
  const paperB = paperTheme === 'warm' ? 202 : 237;

  // Build 256-entry lookup table for ultra-fast smooth tonal enhancement
  const lutR = new Uint8ClampedArray(256);
  const lutG = new Uint8ClampedArray(256);
  const lutB = new Uint8ClampedArray(256);

  for (let v = 0; v < 256; v++) {
    if (v >= 232) {
      lutR[v] = paperR;
      lutG[v] = paperG;
      lutB[v] = paperB;
    } else if (v <= 168) {
      // Rich, dark ink curve: strengthens hairline Arabic/Kurdish strokes while preserving glyph shape
      const norm = v / 168;
      const ink = Math.round(Math.pow(norm, 1.85) * 68);
      lutR[v] = ink;
      lutG[v] = ink;
      lutB[v] = ink;
    } else {
      const t = (v - 168) / (232 - 168);
      const s = t * t * (3 - 2 * t);
      const baseInk = 68;
      lutR[v] = Math.round(baseInk + (paperR - baseInk) * s);
      lutG[v] = Math.round(baseInk + (paperG - baseInk) * s);
      lutB[v] = Math.round(baseInk + (paperB - baseInk) * s);
    }
  }

  for (let i = 0, p = 0; i < totalPixels; i++, p += 4) {
    const lum = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    data[p] = lutR[lum];
    data[p + 1] = lutG[lum];
    data[p + 2] = lutB[lum];
  }

  ctx.putImageData(imgData, 0, 0);
}

function isReadableArabicLines(lines: string[]): boolean {
  const joined = lines.join(' ').replace(/\s+/g, '');
  if (joined.length < 25) return false;

  const arabicMatches = joined.match(
    /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g,
  );
  const mojibakeMatches = joined.match(
    /[\u00C0-\u024F\u0400-\u04FF]|&|\/|\\|\$/g,
  );

  const arabicCount = arabicMatches ? arabicMatches.length : 0;
  const mojibakeCount = mojibakeMatches ? mojibakeMatches.length : 0;

  // Reject custom glyph-encoded PDFs whose ToUnicode CMap outputs Latin-Extended / Cyrillic gibberish
  return (
    arabicCount >= 25 &&
    arabicCount / joined.length >= 0.65 &&
    mojibakeCount / joined.length < 0.08
  );
}

function groupPdfTextItemsIntoLines(items: Array<unknown>): string[] {
  interface RawItem {
    str: string;
    x: number;
    y: number;
  }

  const parsed: RawItem[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as { str?: unknown; transform?: unknown };
    if (typeof rec.str !== 'string' || !rec.str.trim()) continue;
    const tr = Array.isArray(rec.transform) ? rec.transform : [1, 0, 0, 1, 0, 0];
    const x = typeof tr[4] === 'number' ? tr[4] : 0;
    const y = typeof tr[5] === 'number' ? tr[5] : 0;
    parsed.push({ str: rec.str, x, y });
  }

  if (parsed.length === 0) return [];

  // Sort top-to-bottom (higher PDF Y first), then right-to-left (higher X first for RTL)
  parsed.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 6) return b.y - a.y;
    return b.x - a.x;
  });

  const lines: RawItem[][] = [];
  for (const item of parsed) {
    const lastLine = lines[lines.length - 1];
    if (!lastLine || Math.abs(lastLine[0].y - item.y) > 8) {
      lines.push([item]);
    } else {
      lastLine.push(item);
    }
  }

  return lines
    .map((line) =>
      line
        .slice()
        .sort((a, b) => b.x - a.x)
        .map((w) => w.str.trim())
        .filter(Boolean)
        .join(' '),
    )
    .filter((l) => l.length > 0);
}

export const FiqhBookReaderView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [readerMode, setReaderMode] = useState<ReaderMode>(readStoredReaderMode);
  const [fontRenderMode, setFontRenderMode] = useState<FontRenderMode>(readStoredFontMode);
  const [currentPage, setCurrentPage] = useState<number>(readStoredPage);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>(readStoredTheme);
  const [inkEnhance, setInkEnhance] = useState<boolean>(readStoredInkEnhance);
  const [textScale, setTextScale] = useState<TextScale>(readStoredTextScale);
  const [zoomIndex, setZoomIndex] = useState<number>(DEFAULT_ZOOM_INDEX);
  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next');
  const [pageInput, setPageInput] = useState<string>(() => toArabicDigits(readStoredPage()));

  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [tocSearch, setTocSearch] = useState<string>('');

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfNumPages, setPdfNumPages] = useState<number>(TOTAL_PAGES);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [pdfLoading, setPdfLoading] = useState<boolean>(true);
  const [pdfAvailable, setPdfAvailable] = useState<boolean>(false);
  const [pdfSourceName, setPdfSourceName] = useState<string | null>(null);
  const [localPdfLoaded, setLocalPdfLoaded] = useState<boolean>(false);
  const [devMode, setDevMode] = useState<boolean>(false);
  const [serverPdfExists, setServerPdfExists] = useState<boolean>(false);
  const [serverSaving, setServerSaving] = useState<boolean>(false);
  const [serverSaveMsg, setServerSaveMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [pageRendering, setPageRendering] = useState<boolean>(false);
  const [extractedPageLines, setExtractedPageLines] = useState<string[]>([]);
  const [showExtractedText, setShowExtractedText] = useState<boolean>(false);
  const [stageWidth, setStageWidth] = useState<number>(680);

  // Structured Text Reader filters
  const [qaCategory, setQaCategory] = useState<'all' | FiqhCategory>('all');
  const [qaSearch, setQaSearch] = useState<string>('');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const renderSeqRef = useRef<number>(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const effectiveTotalPages = Math.max(1, pdfNumPages || TOTAL_PAGES);
  const activeChapter = useMemo(() => getActiveChapter(currentPage), [currentPage]);
  const zoomScale = ZOOM_PRESETS[zoomIndex] ?? 1;
  const zoomPercentLabel = `${toArabicDigits(Math.round(zoomScale * 100))}٪`;
  const zoomWidthClass = ZOOM_WIDTH_CLASSES[zoomIndex] ?? 'w-full';

  const quantizedProgress = useMemo(() => {
    const rawPct = (currentPage / effectiveTotalPages) * 100;
    const stepped = Math.min(100, Math.max(5, Math.round(rawPct / 5) * 5));
    return PROGRESS_WIDTH_CLASSES[stepped] ?? 'w-full';
  }, [currentPage, effectiveTotalPages]);

  const filteredChapters = useMemo(() => {
    const query = tocSearch.trim().toLowerCase();
    if (!query) return FIQH_CHAPTERS;
    const numericTarget = parseUserPageInput(query);
    return FIQH_CHAPTERS.filter((ch) => {
      if (ch.title.toLowerCase().includes(query)) return true;
      if (ch.arabicTitle && ch.arabicTitle.toLowerCase().includes(query)) return true;
      if (numericTarget !== null && String(ch.page).includes(String(numericTarget))) return true;
      return false;
    });
  }, [tocSearch]);

  const filteredQaItems = useMemo(() => {
    const q = qaSearch.trim().toLowerCase();
    return FIQH_QA_ITEMS.filter((item) => {
      if (qaCategory !== 'all' && item.category !== qaCategory) return false;
      if (!q) return true;
      return (
        item.questionKu.toLowerCase().includes(q) ||
        item.answerKu.toLowerCase().includes(q) ||
        item.dalilKu.toLowerCase().includes(q) ||
        item.categoryKu.toLowerCase().includes(q)
      );
    });
  }, [qaCategory, qaSearch]);

  // Persist user preferences
  useEffect(() => {
    setPageInput(toArabicDigits(currentPage));
    try {
      localStorage.setItem(PAGE_STORAGE_KEY, String(currentPage));
    } catch {
      // ignore
    }
  }, [currentPage]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, paperTheme);
    } catch {
      // ignore
    }
  }, [paperTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(INK_ENHANCE_KEY, inkEnhance ? '1' : '0');
    } catch {
      // ignore
    }
  }, [inkEnhance]);

  useEffect(() => {
    try {
      localStorage.setItem(TEXT_SIZE_KEY, textScale);
    } catch {
      // ignore
    }
  }, [textScale]);

  useEffect(() => {
    try {
      localStorage.setItem(READER_MODE_KEY, readerMode);
    } catch {
      // ignore
    }
  }, [readerMode]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_MODE_KEY, fontRenderMode);
    } catch {
      // ignore
    }
  }, [fontRenderMode]);

  useEffect(() => {
    let active = true;
    fetch('/api/dev/fiqh-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { devMode?: boolean; serverPdfExists?: boolean } | null) => {
        if (!active || !data) return;
        setDevMode(Boolean(data.devMode));
        setServerPdfExists(Boolean(data.serverPdfExists));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  // Measure reading stage width responsively
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;

    const updateWidth = () => {
      const measured = Math.max(280, Math.floor(node.clientWidth - 16));
      setStageWidth((prev) => (Math.abs(prev - measured) > 4 ? measured : prev));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Load PDF cleanly from IndexedDB first, then server URL (validating %PDF- header so HTML fallback never triggers error screen)
  useEffect(() => {
    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const initPdf = async () => {
      setPdfLoading(true);
      setLoadProgress(0);
      setUploadError(null);

      try {
        // 1) Check IndexedDB for a user-saved local PDF
        const stored = await loadStoredPdfBytes();
        if (cancelled) return;

        let pdfData: Uint8Array | null = null;
        if (stored) {
          pdfData = stored.bytes;
          setLocalPdfLoaded(true);
          setPdfSourceName(stored.name);
        } else {
          setLocalPdfLoaded(false);
          setPdfSourceName(null);

          // 2) Safely probe & fetch bundled/server PDF
          const response = await fetch(FIQH_BOOK_URL, { cache: 'default' });
          if (cancelled) return;

          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (response.ok && !contentType.includes('text/html')) {
            const buffer = await response.arrayBuffer();
            if (cancelled) return;
            const bytes = new Uint8Array(buffer);
            if (isPdfSignature(bytes)) {
              pdfData = bytes;
              setPdfSourceName('شڕۆڤەکرنا فقهێ ئیسلامێ');
            }
          }
        }

        if (!pdfData) {
          setPdfDoc(null);
          setPdfAvailable(false);
          setPdfLoading(false);
          setReaderMode('text');
          return;
        }

        activeTask = pdfjsLib.getDocument({
          data: pdfData,
          disableAutoFetch: false,
          disableStream: false,
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          wasmUrl: '/pdfjs/wasm/',
          isOffscreenCanvasSupported: false,
          disableFontFace: fontRenderMode === 'paths',
          useSystemFonts: fontRenderMode === 'system',
        });

        activeTask.onProgress = (progressData: { loaded: number; total?: number }) => {
          if (cancelled) return;
          if (progressData.total && progressData.total > 0) {
            setLoadProgress(Math.min(100, Math.round((progressData.loaded / progressData.total) * 100)));
          }
        };

        const doc = await activeTask.promise;
        if (cancelled) {
          doc.cleanup().catch(() => {});
          activeTask.destroy().catch(() => {});
          return;
        }

        loadedDoc = doc;
        setPdfDoc(doc);
        setPdfNumPages(doc.numPages || TOTAL_PAGES);
        setPdfAvailable(true);
        setLoadProgress(100);
        setPdfLoading(false);
      } catch {
        if (cancelled) return;
        setPdfDoc(null);
        setPdfAvailable(false);
        setPdfLoading(false);
        setReaderMode('text');
      }
    };

    void initPdf();

    return () => {
      cancelled = true;
      if (loadedDoc) {
        loadedDoc.cleanup().catch(() => {});
      }
      if (activeTask) {
        activeTask.destroy().catch(() => {});
      }
    };
  }, [reloadNonce, fontRenderMode]);

  const goToPage = useCallback(
    (target: number) => {
      const next = clampPage(target, effectiveTotalPages);
      setCurrentPage((prev) => {
        if (next === prev) return prev;
        setNavDirection(next > prev ? 'next' : 'prev');
        return next;
      });
    },
    [effectiveTotalPages],
  );

  // Render active PDF page at ultra-crisp Retina DPR + apply ink sharpening + inspect embedded text
  useEffect(() => {
    if (readerMode !== 'book' || !pdfDoc || !canvasRef.current) return;

    const seq = ++renderSeqRef.current;
    let active = true;

    const renderPage = async () => {
      setPageRendering(true);
      setExtractedPageLines([]);

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
          await renderTaskRef.current.promise.catch(() => {});
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }

      if (!active || renderSeqRef.current !== seq) return;

      try {
        const page = await pdfDoc.getPage(currentPage);
        if (!active || renderSeqRef.current !== seq || !canvasRef.current) return;

        // Extract text only when PDF embeds genuine Unicode Arabic/Kurdish characters (never mojibake)
        page
          .getTextContent()
          .then((textContent) => {
            if (!active || renderSeqRef.current !== seq) return;
            const lines = groupPdfTextItemsIntoLines(textContent.items as Array<unknown>);
            if (isReadableArabicLines(lines)) {
              setExtractedPageLines(lines);
            } else {
              setExtractedPageLines([]);
              setShowExtractedText(false);
            }
          })
          .catch(() => {});

        const baseViewport = page.getViewport({ scale: 1 });
        const dpr = Math.max(2, Math.min(window.devicePixelRatio || 2, 3));
        const cssTargetWidth = Math.min(stageWidth, 920) * zoomScale;
        const desiredPixelWidth = Math.min(2400, Math.max(1400, Math.round(cssTargetWidth * dpr)));
        const renderScale = Math.max(2.2, desiredPixelWidth / baseViewport.width);
        const scaledViewport = page.getViewport({ scale: renderScale });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
        if (!context) return;

        canvas.width = Math.floor(scaledViewport.width);
        canvas.height = Math.floor(scaledViewport.height);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';

        const task = page.render({
          canvas,
          canvasContext: context,
          viewport: scaledViewport,
          intent: 'display',
        });
        renderTaskRef.current = task;

        await task.promise;
        if (!active || renderSeqRef.current !== seq) return;

        // Apply crisp ink sharpening & background cleanup on interior pages when enabled
        if (inkEnhance && currentPage > 1) {
          sharpenInkCanvas(canvas, paperTheme);
        }

        renderTaskRef.current = null;
        setPageRendering(false);

        const neighbors = [currentPage + 1, currentPage - 1].filter(
          (p) => p >= 1 && p <= effectiveTotalPages,
        );
        for (const neighbor of neighbors) {
          pdfDoc.getPage(neighbor).catch(() => {});
        }
      } catch (err: unknown) {
        if (!active || renderSeqRef.current !== seq) return;
        const name = (err as { name?: string } | null)?.name;
        if (name !== 'RenderingCancelledException') {
          setPageRendering(false);
        }
      }
    };

    void renderPage();

    return () => {
      active = false;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, readerMode, currentPage, stageWidth, zoomScale, effectiveTotalPages, inkEnhance, paperTheme]);

  // Keyboard navigation in PDF book mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === 'Escape' && tocOpen) {
        setTocOpen(false);
        return;
      }

      if (isTyping || readerMode !== 'book' || !pdfAvailable) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(currentPage - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, tocOpen, readerMode, pdfAvailable, goToPage]);

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseUserPageInput(pageInput);
    if (parsed !== null) {
      goToPage(parsed);
      setPageInput(toArabicDigits(parsed));
    } else {
      setPageInput(toArabicDigits(currentPage));
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (readerMode !== 'book' || zoomScale > 1.05 || e.touches.length !== 1) {
      swipeStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || readerMode !== 'book' || zoomScale > 1.05 || e.changedTouches.length !== 1) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) {
        goToPage(currentPage + 1);
      } else {
        goToPage(currentPage - 1);
      }
    }
  };

  const pushBufferToDevServer = useCallback(async (buffer: ArrayBuffer): Promise<boolean> => {
    setServerSaving(true);
    setUploadError(null);
    setServerSaveMsg(null);
    try {
      const res = await fetch('/api/dev/save-fiqh-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-Fiqh-Pdf-Upload': '1',
        },
        body: buffer,
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; sizeMB?: number; error?: string } | null;
      if (!res.ok || !json?.ok) {
        setUploadError(json?.error || 'نەشیا د ناڤ سێرڤەری دا بهێتە خەزنکرن');
        return false;
      }
      setServerPdfExists(true);
      setServerSaveMsg(
        `✓ فایلا کتێبێ (${toArabicDigits(json.sizeMB ?? '')} MB) د ناڤ سێرڤەری دا هاتە خەزنکرن — نوکە بۆ هەمی خواندەڤانان بەردەستە!`,
      );
      return true;
    } catch {
      setUploadError('پەیوەندی ب سێرڤەری نەچوو، دووبارە هەولبدە.');
      return false;
    } finally {
      setServerSaving(false);
    }
  }, []);

  const handleSaveIndexedDbPdfToServer = async () => {
    const stored = await loadStoredPdfBytes();
    if (!stored) {
      setUploadError('چ فایلا PDF د موبایلێ دا نەهاتە دیتن.');
      return;
    }
    const copy = new Uint8Array(stored.bytes).buffer;
    await pushBufferToDevServer(copy);
  };

  const handlePdfFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setServerSaveMsg(null);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!isPdfSignature(bytes)) {
        setUploadError('ئەڤ فایلە PDF یا دروست نینە. تکایە فایلا کتێبێ (.pdf) هەلبژێرە.');
        return;
      }
      await saveStoredPdfBytes(buffer, file.name);
      if (devMode) {
        await pushBufferToDevServer(buffer);
      }
      setReaderMode('book');
      setReloadNonce((n) => n + 1);
    } catch {
      setUploadError('نەشیا فایلا PDF بهێتە پاراستن، تکایە دووبارە هەولبدە.');
    }
  };

  const handleRemoveLocalPdf = async () => {
    await clearStoredPdfBytes();
    setLocalPdfLoaded(false);
    setReloadNonce((n) => n + 1);
  };

  const frameThemeClasses =
    paperTheme === 'night'
      ? 'bg-[#081611] border-amber-400/25'
      : paperTheme === 'warm'
        ? 'bg-[#efe2c4] border-amber-700/25'
        : 'bg-[#faf6ec] border-amber-600/25';

  const paperCardClasses =
    paperTheme === 'night'
      ? 'bg-[#0c2119] border-amber-400/20 text-[#f9f4e8]'
      : paperTheme === 'warm'
        ? 'bg-[#f6ebd0] border-amber-700/25 text-[#1d1409]'
        : 'bg-[#fffdf8] border-amber-600/20 text-[#111815]';

  const paperMutedTextClasses =
    paperTheme === 'night'
      ? 'text-amber-200/80'
      : paperTheme === 'warm'
        ? 'text-amber-900/80'
        : 'text-emerald-900/80';

  const paperDalilBoxClasses =
    paperTheme === 'night'
      ? 'bg-emerald-950/80 border-amber-400/25 text-amber-100'
      : paperTheme === 'warm'
        ? 'bg-[#ead9b2]/75 border-amber-800/20 text-[#2c1d0a]'
        : 'bg-emerald-50/90 border-emerald-700/15 text-emerald-950';

  const canvasFilterClasses =
    paperTheme === 'night'
      ? currentPage === 1
        ? 'brightness-[0.95] contrast-[1.06]'
        : 'invert-[.94] hue-rotate-180 contrast-[1.16]'
      : paperTheme === 'warm'
        ? inkEnhance
          ? 'contrast-[1.06]'
          : 'sepia-[.2] contrast-[1.12]'
        : inkEnhance
          ? 'contrast-[1.05]'
          : 'contrast-[1.12]';

  const isBlankLeaf = BLANK_LEAF_PAGES.has(currentPage);

  return (
    <div dir="rtl" className="max-w-4xl mx-auto px-0.5 sm:px-5 pb-28 pt-2 space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handlePdfFileSelected}
        className="hidden"
      />

      {/* Header Banner */}
      <section className="emerald-card-featured rounded-3xl p-4 sm:p-5 text-white shadow-xl border border-amber-300/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-[0.98] transition text-amber-100 text-sm font-semibold whitespace-nowrap border border-white/15"
          >
            <ArrowRight className="w-4 h-4" />
            <span>سەرەکی</span>
          </button>

          <div className="flex-1 min-w-[200px] text-right sm:text-center">
            <div className="inline-flex items-center gap-2 text-amber-200/95 text-xs font-medium">
              <BookOpen className="w-3.5 h-3.5" />
              <span>فقهێ ئیسلامێ ب زمانێ بادینی · زەلال و ڕوون</span>
            </div>
            <h1 className="text-base sm:text-xl font-bold text-white mt-0.5 leading-snug">
              شڕۆڤەکرنا بابەتێن فقهێ و حوکمێن شەرعی
            </h1>
            <p className="text-xs text-emerald-100/75 mt-0.5">
              {pdfAvailable && readerMode === 'book'
                ? `${pdfSourceName || 'کتێبا فقهێ'} · ${toArabicDigits(effectiveTotalPages)} لاپەڕە`
                : 'دەقێ ڕوون یێ خواندنێ · پاقژی، نڤێژ، ڕۆژی، زەکات و مامەڵە'}
            </p>
          </div>

          {pdfAvailable && readerMode === 'book' ? (
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              className="min-h-[44px] gold-cta inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-emerald-950 font-bold text-sm whitespace-nowrap shadow-md active:scale-[0.98] transition"
            >
              <List className="w-4 h-4" />
              <span>ناڤەڕۆک</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] gold-cta inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-emerald-950 font-bold text-xs sm:text-sm whitespace-nowrap shadow-md active:scale-[0.98] transition"
            >
              <FileUp className="w-4 h-4" />
              <span>کتێبا PDF</span>
            </button>
          )}
        </div>

        {/* Mode Switcher Tabs + Progress */}
        <div className="mt-4 pt-3 border-t border-white/15 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 bg-black/30 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setReaderMode('text')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                  readerMode === 'text'
                    ? 'gold-cta text-emerald-950 shadow-sm'
                    : 'text-emerald-100/85 hover:text-white'
                }`}
              >
                <BookText className="w-3.5 h-3.5" />
                <span>دەقێ ڕوون یێ خواندنێ</span>
              </button>

              {pdfAvailable && (
                <button
                  type="button"
                  onClick={() => setReaderMode('book')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                    readerMode === 'book'
                      ? 'gold-cta text-emerald-950 shadow-sm'
                      : 'text-emerald-100/85 hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>لاپەڕێن کتێبێ (PDF)</span>
                </button>
              )}
            </div>

            {readerMode === 'book' && pdfAvailable ? (
              <span className="text-amber-200 font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap">
                لاپەڕە {toArabicDigits(currentPage)} ژ {toArabicDigits(effectiveTotalPages)}
              </span>
            ) : (
              <span className="text-amber-200/90 font-semibold text-xs tabular-nums whitespace-nowrap">
                {toArabicDigits(filteredQaItems.length)} بابەتێن زەلال
              </span>
            )}
          </div>

          {readerMode === 'book' && pdfAvailable && (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-amber-100 font-semibold truncate">
                  {activeChapter.title}
                  {activeChapter.arabicTitle ? (
                    <span className="text-emerald-200/80 font-normal mr-2">
                      ({activeChapter.arabicTitle})
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-black/30 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-l from-amber-300 via-amber-400 to-amber-500 transition-all duration-300 ${quantizedProgress}`}
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* Reader Controls Toolbar */}
      <section className="emerald-card rounded-2xl p-2.5 sm:p-3 border border-amber-300/15 flex flex-wrap items-center justify-between gap-2.5">
        {/* Paper Theme Switcher */}
        <div className="flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setPaperTheme('ivory')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
              paperTheme === 'ivory'
                ? 'bg-[#faf6ec] text-emerald-950 shadow-sm'
                : 'text-emerald-100/80 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>ئاڤۆری</span>
          </button>
          <button
            type="button"
            onClick={() => setPaperTheme('warm')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
              paperTheme === 'warm'
                ? 'bg-[#efe2c4] text-amber-950 shadow-sm'
                : 'text-emerald-100/80 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>گەرم</span>
          </button>
          <button
            type="button"
            onClick={() => setPaperTheme('night')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
              paperTheme === 'night'
                ? 'bg-emerald-950 text-amber-200 border border-amber-400/35 shadow-sm'
                : 'text-emerald-100/80 hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>شەڤ</span>
          </button>
        </div>

        {readerMode === 'book' && pdfAvailable ? (
          <>
            {/* Crisp Ink Sharpening Toggle + Zoom */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setInkEnhance((v) => !v)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap border transition ${
                  inkEnhance
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                    : 'bg-white/5 border-white/15 text-emerald-100/75 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>زەلالکرنا خەتی</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFontRenderMode((m) =>
                    m === 'paths' ? 'webfont' : m === 'webfont' ? 'system' : 'paths',
                  )
                }
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap border bg-white/10 border-white/15 text-amber-100 hover:bg-white/15 transition"
              >
                <Type className="w-3.5 h-3.5" />
                <span>فۆنت: {FONT_MODE_LABELS[fontRenderMode]}</span>
              </button>

              {extractedPageLines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowExtractedText((v) => !v)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap border transition ${
                    showExtractedText
                      ? 'gold-cta text-emerald-950 border-amber-200'
                      : 'bg-white/10 border-white/15 text-amber-100 hover:bg-white/15'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>{showExtractedText ? 'وێنەیێ لاپەڕی' : 'دەقێ ڕوون'}</span>
                </button>
              )}

              <div className="flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                  disabled={zoomIndex <= 0}
                  aria-label="بچووککرن"
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-emerald-100 hover:bg-white/10 disabled:opacity-40 transition"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomIndex(DEFAULT_ZOOM_INDEX)}
                  className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold text-amber-200 hover:bg-white/10 tabular-nums whitespace-nowrap transition"
                >
                  {zoomPercentLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.min(ZOOM_PRESETS.length - 1, z + 1))}
                  disabled={zoomIndex >= ZOOM_PRESETS.length - 1}
                  aria-label="مەزنکرن"
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-emerald-100 hover:bg-white/10 disabled:opacity-40 transition"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Direct Page Jump */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <form onSubmit={handlePageJumpSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  aria-label="ژمارا لاپەڕی"
                  className="w-16 min-h-[38px] rounded-xl bg-black/30 border border-white/15 px-2 text-center text-sm font-bold text-amber-100 tabular-nums focus:outline-none focus:border-amber-300/60"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-amber-100 border border-white/10 whitespace-nowrap transition"
                >
                  بچە
                </button>
              </form>

              <button
                type="button"
                onClick={() => goToPage(1)}
                className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-emerald-100/90 border border-white/10 whitespace-nowrap transition"
              >
                بەرگ ١
              </button>
            </div>
          </>
        ) : (
          /* Typography Font Size Controls for Crisp Text Reader */
          <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl border border-white/10">
            <span className="text-[11px] font-semibold text-emerald-100/75 px-2 whitespace-nowrap">
              قەبارێ خەتی:
            </span>
            {(
              [
                { id: 'sm', label: 'بچووک' },
                { id: 'md', label: 'ناڤنجی' },
                { id: 'lg', label: 'مەزن' },
                { id: 'xl', label: 'زۆر مەزن' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTextScale(opt.id)}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                  textScale === opt.id
                    ? 'gold-cta text-emerald-950 shadow-sm'
                    : 'text-emerald-100/80 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Reader Stage */}
      {pdfLoading ? (
        <section
          className={`rounded-3xl border-2 p-6 shadow-2xl min-h-[360px] flex flex-col items-center justify-center gap-4 text-center ${frameThemeClasses}`}
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-900/15 border border-amber-500/30 flex items-center justify-center animate-pulse">
            <BookOpen className="w-6 h-6 text-amber-600" />
          </div>
          <div className="space-y-1">
            <p
              className={`text-sm font-bold ${
                paperTheme === 'night' ? 'text-amber-100' : 'text-emerald-950'
              }`}
            >
              ئامادەکرنا بەشێ فقهێ... {toArabicDigits(loadProgress)}٪
            </p>
            <p
              className={`text-xs ${
                paperTheme === 'night' ? 'text-emerald-200/70' : 'text-emerald-800/75'
              }`}
            >
              ب زەلالترین شێواز دهێتە بارکرن
            </p>
          </div>
        </section>
      ) : readerMode === 'book' && pdfAvailable ? (
        <>
          {devMode && (!serverPdfExists || serverSaveMsg) && (
            <div className="emerald-card rounded-2xl p-3.5 border border-amber-300/35 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                {serverSaveMsg ? (
                  <p className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{serverSaveMsg}</span>
                  </p>
                ) : (
                  <>
                    <p className="text-xs sm:text-sm font-bold text-amber-100">
                      دا ئەڤ ١٩٢ لاپەڕە بۆ هەمی خواندەڤانان بمینیت (ب بێی تۆکن):
                    </p>
                    <p className="text-[11px] text-emerald-100/80">
                      فایلا تە یا PDF د موبایلێ دا ئامادەیە — ل سەر دوگمێ کلک بکە دا ئێکسەر د ناڤ سێرڤەرێ ئەپێ دا بهێتە خەزنکرن.
                    </p>
                  </>
                )}
                {uploadError && (
                  <p className="text-xs font-semibold text-red-300">{uploadError}</p>
                )}
              </div>

              {!serverPdfExists && (
                <button
                  type="button"
                  disabled={serverSaving}
                  onClick={handleSaveIndexedDbPdfToServer}
                  className="min-h-[42px] px-4 py-2 rounded-xl gold-cta text-emerald-950 font-bold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shadow disabled:opacity-60 active:scale-[0.98] transition"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{serverSaving ? 'دهێتە خەزنکرن...' : 'خەزنکرن د سێرڤەری دا'}</span>
                </button>
              )}
            </div>
          )}

          <section
            ref={stageRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`relative rounded-2xl sm:rounded-3xl border-2 p-0.5 sm:p-3.5 shadow-2xl transition-colors duration-300 ${frameThemeClasses}`}
          >
            {showExtractedText && extractedPageLines.length > 0 ? (
              <div
                className={`rounded-2xl border p-5 sm:p-8 space-y-3 ${paperCardClasses}`}
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-current/15">
                  <span className="text-xs font-bold opacity-80">
                    دەقێ ڕوون یێ لاپەڕە {toArabicDigits(currentPage)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExtractedText(false)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-xs font-bold hover:bg-amber-500/30 transition"
                  >
                    نیشاندانا لاپەڕا ئەسلی
                  </button>
                </div>
                <div className={`font-amiri space-y-3 ${TEXT_ANSWER_SIZE_CLASSES[textScale]}`}>
                  {extractedPageLines.map((line, idx) => (
                    <p key={idx} className="leading-[2.15]">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="relative w-full overflow-x-auto no-scrollbar rounded-2xl">
                <div
                  key={`${currentPage}-${navDirection}`}
                  className={`mx-auto ${zoomWidthClass} relative transition-opacity duration-200`}
                >
                  <canvas
                    ref={canvasRef}
                    className={`w-full h-auto block max-w-none rounded-xl shadow-md transition-[filter] duration-200 ${canvasFilterClasses}`}
                  />

                  {isBlankLeaf && (
                    <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
                      <div
                        className={`pointer-events-auto max-w-sm w-full rounded-2xl p-5 text-center border shadow-lg backdrop-blur-sm space-y-3 ${
                          paperTheme === 'night'
                            ? 'bg-emerald-950/90 border-amber-400/30 text-amber-100'
                            : 'bg-white/90 border-amber-600/25 text-emerald-950'
                        }`}
                      >
                        <p className="text-sm font-semibold leading-relaxed">
                          ئەڤ لاپەڕە د چاپا ڕەسەن دا ڤاڵایە · بەردەوام بە بۆ لاپەڕێ پاشتر
                        </p>
                        <button
                          type="button"
                          onClick={() => goToPage(currentPage + 1)}
                          className="min-h-[44px] gold-cta inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-emerald-950 font-bold text-xs whitespace-nowrap shadow"
                        >
                          <span>بچە لاپەڕێ {toArabicDigits(currentPage + 1)}</span>
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {pageRendering && (
                    <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-emerald-950/85 text-amber-200 text-xs font-semibold backdrop-blur-sm border border-amber-300/20">
                      ڕوون دکەت...
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Bottom Page-Turn Bar */}
          <section className="emerald-card rounded-2xl p-3 border border-amber-300/15 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 text-amber-100 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap border border-white/10 active:scale-[0.98] transition"
            >
              <ChevronRight className="w-4 h-4" />
              <span>لاپەڕا پێشتر</span>
            </button>

            <div className="text-center min-w-0 px-2">
              <div className="text-xs sm:text-sm font-bold text-amber-200 tabular-nums">
                {toArabicDigits(currentPage)} / {toArabicDigits(effectiveTotalPages)}
              </div>
              <div className="text-[11px] text-emerald-100/75 truncate max-w-[170px] sm:max-w-[280px]">
                {activeChapter.title}
              </div>
            </div>

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= effectiveTotalPages}
              className="min-h-[44px] gold-cta px-3.5 sm:px-4 py-2 rounded-xl disabled:opacity-35 text-emerald-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shadow active:scale-[0.98] transition"
            >
              <span>لاپەڕا پاشتر</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </section>
        </>
      ) : (
        /* Crystal-Clear Vector Text Reading Stage (Auto-opens cleanly when PDF isn't bundled or user picks Clear Text Mode) */
        <section className="space-y-3">
          {/* Compact PDF File Option Card (non-error, emerald-gold styling) */}
          <div className="emerald-card rounded-2xl p-3.5 border border-amber-300/20 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-amber-100">
                {localPdfLoaded
                  ? `فایلا کتێبێ یا پاراستی: ${pdfSourceName || 'PDF'}`
                  : 'تە فایلا کتێبا «فقهێ ئیسلامێ.pdf» د موبایلا خۆ دا هەیە؟'}
              </p>
              <p className="text-[11px] sm:text-xs text-emerald-100/75">
                {localPdfLoaded
                  ? 'دشێی هەر دەمێ بڤێت بچیتە سەر لاپەڕێن کتێبێ یان ڤێرێ ب خەتەکێ زەلال بخوینی.'
                  : 'دشێی ئێکسەر ژ موبایلا خۆ هەلبژێری دا هەمی لاپەڕە د ناڤ ئەپێ دا بهێنە خەزنکرن، یان ل خوارێ بابەتان ب خەتەکێ زۆر ڕوون بخوینە.'}
              </p>
              {uploadError && (
                <p className="text-xs font-semibold text-red-300 pt-1">{uploadError}</p>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl gold-cta text-emerald-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow active:scale-[0.98] transition"
              >
                <FileUp className="w-4 h-4" />
                <span>{localPdfLoaded ? 'گۆهۆڕینا PDF' : 'هەلبژارتنا فایلا PDF'}</span>
              </button>

              {localPdfLoaded && (
                <button
                  type="button"
                  onClick={handleRemoveLocalPdf}
                  aria-label="ژێبرنا فایلا PDF"
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-amber-100 text-xs font-semibold inline-flex items-center gap-1.5 border border-white/10 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>لادان</span>
                </button>
              )}

              {!pdfAvailable && (
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  aria-label="پشکنینا کتێبێ"
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 text-xs font-semibold inline-flex items-center gap-1.5 border border-white/10 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>نویژەنکرن</span>
                </button>
              )}
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="emerald-card rounded-2xl p-3 sm:p-4 border border-amber-300/15 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-amber-200/75 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={qaSearch}
                onChange={(e) => setQaSearch(e.target.value)}
                placeholder="ل گەرەیا پسیار یان حوکمەکێ فقهی (وەک: دەستنڤێژ، نڤێژ، ڕۆژی، زەکات)..."
                className="w-full min-h-[44px] rounded-xl bg-black/30 border border-white/15 pr-10 pl-4 text-sm text-white placeholder:text-emerald-100/50 focus:outline-none focus:border-amber-300/60"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {FIQH_CATEGORIES.map((cat) => {
                const active = qaCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setQaCategory(cat.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                      active
                        ? 'gold-cta text-emerald-950 border-amber-200 shadow-sm'
                        : 'bg-white/5 hover:bg-white/10 text-emerald-100/85 border-white/10'
                    }`}
                  >
                    {cat.labelKu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* High-Contrast Crisp Reading Cards */}
          <div className={`rounded-3xl border-2 p-2.5 sm:p-4 shadow-2xl space-y-3.5 ${frameThemeClasses}`}>
            {filteredQaItems.length === 0 ? (
              <div className={`rounded-2xl border p-8 text-center ${paperCardClasses}`}>
                <p className="text-base font-bold">چ بابەت ب ڤێ گەرەیانێ نەهاتنە دیتن</p>
              </div>
            ) : (
              filteredQaItems.map((item, idx) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 sm:p-6 shadow-sm space-y-3.5 ${paperCardClasses}`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-current/10 pb-2.5">
                    <span className={`text-xs font-bold tracking-wide ${paperMutedTextClasses}`}>
                      {item.categoryKu}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-600/25 text-xs font-bold tabular-nums">
                      #{toArabicDigits(idx + 1)}
                    </span>
                  </div>

                  <h2 className={`font-bold leading-relaxed ${TEXT_QUESTION_SIZE_CLASSES[textScale]}`}>
                    {item.questionKu}
                  </h2>

                  <p className={`font-medium ${TEXT_ANSWER_SIZE_CLASSES[textScale]}`}>
                    {item.answerKu}
                  </p>

                  <div className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${paperDalilBoxClasses}`}>
                    <span className="font-bold ml-1.5">بەلگە و ژێدەر:</span>
                    <span>{item.dalilKu}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* Slide-in Table of Contents Sheet (PDF Book Mode) */}
      {tocOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setTocOpen(false)}
        >
          <div
            className="mushaf-sheet-enter w-full sm:max-w-xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#0a2219] border border-amber-300/25 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">ناڤەڕۆکا کتێبێ</h2>
                <p className="text-xs text-amber-200/80">
                  ٣٤ بەش و پشکێن فقهی · ل سەر هەر بەشەکی کلیک بکە
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                aria-label="گرتن"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/15 text-amber-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-white/10">
              <div className="relative">
                <Search className="w-4 h-4 text-amber-200/70 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tocSearch}
                  onChange={(e) => setTocSearch(e.target.value)}
                  placeholder="ل گەرەیا ناڤێ کتێبێ یان ژمارا لاپەڕی..."
                  className="w-full min-h-[44px] rounded-2xl bg-black/30 border border-white/15 pr-10 pl-4 text-sm text-white placeholder:text-emerald-100/45 focus:outline-none focus:border-amber-300/50"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {filteredChapters.length === 0 ? (
                <p className="text-center text-sm text-emerald-100/70 py-10">
                  چ بەش ب ڤی ناڤی نەهاتنە دیتن
                </p>
              ) : (
                filteredChapters.map((chapter) => {
                  const isActive = activeChapter.page === chapter.page;
                  return (
                    <button
                      key={`${chapter.page}-${chapter.title}`}
                      type="button"
                      onClick={() => {
                        goToPage(chapter.page);
                        setTocOpen(false);
                      }}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-right transition border ${
                        isActive
                          ? 'bg-amber-400/20 border-amber-300/50 text-amber-100'
                          : 'bg-white/5 hover:bg-white/10 border-white/5 text-emerald-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold leading-snug">{chapter.title}</div>
                        {chapter.arabicTitle ? (
                          <div className="text-xs text-emerald-200/75 mt-0.5">
                            {chapter.arabicTitle}
                          </div>
                        ) : null}
                      </div>
                      <span className="text-xs font-bold text-amber-200 tabular-nums whitespace-nowrap bg-black/25 px-2.5 py-1 rounded-lg border border-amber-300/20">
                        ل {toArabicDigits(chapter.page)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
