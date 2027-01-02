import { setHeroThemePreference } from './prayerApi';

export const RAMADAN_TEST_STORAGE_KEY = 'quran_ramadan_test_mode';
export const RAMADAN_TEST_EVENT = 'ramadan-test-mode-updated';
export const RAMADAN_DATA_EVENT = 'ramadan-data-updated';

export const RAMADAN_WORK_MODE_KEY = 'quran_ramadan_auto_mode_v4';

export type RamadanTestModeKind = 'auto' | 'countdown' | 'active';

export interface RamadanTestState {
  enabled: boolean;
  mode: RamadanTestModeKind;
  day: number; // 1..30 when mode === 'active'
  daysUntil: number; // 1..30 when mode === 'countdown'
}

const DEFAULT_TEST_STATE: RamadanTestState = {
  enabled: false,
  mode: 'auto',
  day: 1,
  daysUntil: 15,
};

function ensureWorkModeMigration(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (!localStorage.getItem(RAMADAN_WORK_MODE_KEY)) {
      localStorage.setItem(RAMADAN_WORK_MODE_KEY, '1');
      localStorage.setItem(RAMADAN_TEST_STORAGE_KEY, JSON.stringify(DEFAULT_TEST_STATE));
      setHeroThemePreference('auto');
    }
  } catch {
    // ignore storage errors
  }
}

export function getRamadanTestState(): RamadanTestState {
  ensureWorkModeMigration();
  try {
    const raw = localStorage.getItem(RAMADAN_TEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RamadanTestState>;
      const enabled = Boolean(parsed.enabled);
      const mode: RamadanTestModeKind = !enabled
        ? 'auto'
        : parsed.mode === 'countdown'
        ? 'countdown'
        : 'active';
      const day =
        typeof parsed.day === 'number' && parsed.day >= 1 && parsed.day <= 30
          ? Math.round(parsed.day)
          : 21;
      const daysUntil =
        typeof parsed.daysUntil === 'number' && parsed.daysUntil >= 1 && parsed.daysUntil <= 30
          ? Math.round(parsed.daysUntil)
          : 15;
      return { enabled, mode, day, daysUntil };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_TEST_STATE };
}

export function setRamadanTestState(
  enabled: boolean,
  day?: number,
  mode?: RamadanTestModeKind,
  daysUntil?: number
): RamadanTestState {
  const prev = getRamadanTestState();
  const nextMode: RamadanTestModeKind = !enabled
    ? 'auto'
    : mode ?? (prev.mode === 'auto' ? 'active' : prev.mode);
  const next: RamadanTestState = {
    enabled,
    mode: nextMode,
    day:
      typeof day === 'number' && day >= 1 && day <= 30
        ? Math.round(day)
        : prev.day,
    daysUntil:
      typeof daysUntil === 'number' && daysUntil >= 1 && daysUntil <= 30
        ? Math.round(daysUntil)
        : prev.daysUntil,
  };
  try {
    localStorage.setItem(RAMADAN_WORK_MODE_KEY, '1');
    localStorage.setItem(RAMADAN_TEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  setHeroThemePreference(next.enabled && next.mode === 'active' ? 'ramadan' : 'auto');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAMADAN_TEST_EVENT));
  }
  return next;
}

export function toggleRamadanTestMode(): RamadanTestState {
  const cur = getRamadanTestState();
  if (cur.enabled && cur.mode === 'active') {
    return setRamadanTestState(true, cur.day, 'countdown', cur.daysUntil || 15);
  }
  if (cur.enabled && cur.mode === 'countdown') {
    return setRamadanTestState(false, cur.day, 'auto', cur.daysUntil);
  }
  return setRamadanTestState(true, cur.day || 21, 'active', cur.daysUntil);
}

// ==========================================
// 1. Daily Worship Tracker (keyed by Hijri Year)
// ==========================================
export type WorshipDeedKey =
  | 'fasting'
  | 'fardPrayers'
  | 'taraweeh'
  | 'quran'
  | 'adhkar'
  | 'charity'
  | 'iftarDua';

export const WORSHIP_DEEDS: Array<{ key: WorshipDeedKey; label: string }> = [
  { key: 'fasting', label: 'ڕۆژی' },
  { key: 'fardPrayers', label: '٥ نڤێژێن فەرز' },
  { key: 'taraweeh', label: 'تەراویح' },
  { key: 'quran', label: 'خاندنا قورئانێ' },
  { key: 'adhkar', label: 'زکرێن سپێدە و ئێڤار' },
  { key: 'charity', label: 'سەدەقە / کارێ خێرێ' },
  { key: 'iftarDua', label: 'دوعا بەری فتارێ' },
];

export type DayWorshipMap = Partial<Record<WorshipDeedKey, boolean>>;
export type YearWorshipStore = Record<string, DayWorshipMap>;

function worshipStorageKey(hijriYear: number): string {
  return `quran_ramadan_worship_${hijriYear}`;
}

export function loadWorshipStore(hijriYear: number): YearWorshipStore {
  try {
    const raw = localStorage.getItem(worshipStorageKey(hijriYear));
    if (raw) return JSON.parse(raw) as YearWorshipStore;
  } catch {
    // ignore storage errors
  }
  return {};
}

export function toggleWorshipDeed(
  hijriYear: number,
  day: number,
  deed: WorshipDeedKey
): YearWorshipStore {
  const store = loadWorshipStore(hijriYear);
  const k = String(day);
  const dayMap: DayWorshipMap = { ...(store[k] ?? {}) };
  dayMap[deed] = !dayMap[deed];
  const next: YearWorshipStore = { ...store, [k]: dayMap };
  try {
    localStorage.setItem(worshipStorageKey(hijriYear), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAMADAN_DATA_EVENT));
  }
  return next;
}

export function countDayDeeds(dayMap?: DayWorshipMap): number {
  if (!dayMap) return 0;
  return WORSHIP_DEEDS.reduce((acc, d) => acc + (dayMap[d.key] ? 1 : 0), 0);
}

// ==========================================
// 2. Last 10 Nights & Laylat al-Qadr
// ==========================================
export type QadrDeedKey = 'qiyam' | 'quran' | 'duaAfw' | 'istighfar' | 'sadaqah';

export const QADR_DEEDS: Array<{ key: QadrDeedKey; label: string }> = [
  { key: 'qiyam', label: 'شەڤنڤێژ (قیام)' },
  { key: 'quran', label: 'تێڕامان و خاندنا قورئانێ' },
  { key: 'duaAfw', label: 'دوعایا شەڤا قەدری' },
  { key: 'istighfar', label: 'ئیستغفار و صەلەوات' },
  { key: 'sadaqah', label: 'سەدەقەیا ڤێ شەڤێ' },
];

export interface NightQadrState {
  tasbih: number;
  deeds: Partial<Record<QadrDeedKey, boolean>>;
}

export type YearQadrStore = Record<string, NightQadrState>;

function qadrStorageKey(hijriYear: number): string {
  return `quran_ramadan_qadr_${hijriYear}`;
}

export function loadQadrStore(hijriYear: number): YearQadrStore {
  try {
    const raw = localStorage.getItem(qadrStorageKey(hijriYear));
    if (raw) return JSON.parse(raw) as YearQadrStore;
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveQadrNight(
  hijriYear: number,
  night: number,
  updater: (prev: NightQadrState) => NightQadrState
): YearQadrStore {
  const store = loadQadrStore(hijriYear);
  const k = String(night);
  const prev: NightQadrState = store[k] ?? { tasbih: 0, deeds: {} };
  const next: YearQadrStore = { ...store, [k]: updater(prev) };
  try {
    localStorage.setItem(qadrStorageKey(hijriYear), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAMADAN_DATA_EVENT));
  }
  return next;
}

// ==========================================
// 3. 5-Prayer Ramadan Khatma (4 pages per prayer)
// ==========================================
export type PrayerSlotKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const FIVE_PRAYER_SLOTS: Array<{ key: PrayerSlotKey; label: string }> = [
  { key: 'fajr', label: 'سپێدە' },
  { key: 'dhuhr', label: 'نیڤرۆ' },
  { key: 'asr', label: 'ئێڤار' },
  { key: 'maghrib', label: 'مەغرەب' },
  { key: 'isha', label: 'عیشا' },
];

export interface PrayerPageRange {
  slot: PrayerSlotKey;
  label: string;
  startPage: number;
  endPage: number;
}

/**
 * Distributes all 604 Mushaf pages evenly across 30 days × 5 prayers (~4 pages per prayer).
 */
export function getDayPrayerPagePlan(day: number): PrayerPageRange[] {
  const safeDay = Math.min(30, Math.max(1, Math.round(day)));
  const dayStart = Math.floor(((safeDay - 1) * 604) / 30) + 1;
  const dayEnd = safeDay === 30 ? 604 : Math.floor((safeDay * 604) / 30);
  const totalDayPages = Math.max(5, dayEnd - dayStart + 1);
  const result: PrayerPageRange[] = [];
  let cursor = dayStart;
  FIVE_PRAYER_SLOTS.forEach((slot, idx) => {
    const remainingSlots = 5 - idx;
    const remainingPages = dayEnd - cursor + 1;
    const take = idx === 4 ? remainingPages : Math.max(1, Math.round(remainingPages / remainingSlots));
    const end = Math.min(dayEnd, cursor + take - 1);
    result.push({
      slot: slot.key,
      label: slot.label,
      startPage: Math.min(604, cursor),
      endPage: Math.min(604, Math.max(cursor, end)),
    });
    cursor = end + 1;
  });
  void totalDayPages;
  return result;
}

export type YearPrayerKhatmaStore = Record<string, Partial<Record<PrayerSlotKey, boolean>>>;

function prayerKhatmaStorageKey(hijriYear: number): string {
  return `quran_ramadan_5p_khatma_${hijriYear}`;
}

export function loadFivePrayerKhatma(hijriYear: number): YearPrayerKhatmaStore {
  try {
    const raw = localStorage.getItem(prayerKhatmaStorageKey(hijriYear));
    if (raw) return JSON.parse(raw) as YearPrayerKhatmaStore;
  } catch {
    // ignore storage errors
  }
  return {};
}

export function toggleFivePrayerSlot(
  hijriYear: number,
  day: number,
  slot: PrayerSlotKey
): YearPrayerKhatmaStore {
  const store = loadFivePrayerKhatma(hijriYear);
  const k = String(day);
  const dayMap = { ...(store[k] ?? {}) };
  dayMap[slot] = !dayMap[slot];
  const next = { ...store, [k]: dayMap };
  try {
    localStorage.setItem(prayerKhatmaStorageKey(hijriYear), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAMADAN_DATA_EVENT));
  }
  return next;
}

// ==========================================
// 4. Kids Ramadan Star Tracker & Stories
// ==========================================
export type KidsStarLevel = 0 | 1 | 2; // 0: empty, 1: half-fast/good deed, 2: full fast

export interface KidsRamadanStore {
  stars: Record<string, KidsStarLevel>;
  readStories: string[];
}

function kidsStorageKey(hijriYear: number): string {
  return `quran_ramadan_kids_${hijriYear}`;
}

export function loadKidsRamadanStore(hijriYear: number): KidsRamadanStore {
  try {
    const raw = localStorage.getItem(kidsStorageKey(hijriYear));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KidsRamadanStore>;
      return {
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
        readStories: Array.isArray(parsed.readStories) ? parsed.readStories : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { stars: {}, readStories: [] };
}

export function cycleKidsDayStar(hijriYear: number, day: number): KidsRamadanStore {
  const store = loadKidsRamadanStore(hijriYear);
  const k = String(day);
  const cur = store.stars[k] ?? 0;
  const nextLevel: KidsStarLevel = cur === 0 ? 1 : cur === 1 ? 2 : 0;
  const next: KidsRamadanStore = {
    ...store,
    stars: { ...store.stars, [k]: nextLevel },
  };
  try {
    localStorage.setItem(kidsStorageKey(hijriYear), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function markKidsStoryRead(hijriYear: number, storyId: string): KidsRamadanStore {
  const store = loadKidsRamadanStore(hijriYear);
  if (store.readStories.includes(storyId)) return store;
  const next: KidsRamadanStore = {
    ...store,
    readStories: [...store.readStories, storyId],
  };
  try {
    localStorage.setItem(kidsStorageKey(hijriYear), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

// ==========================================
// 5. Zakat al-Fitr & Fidya Calculator Preferences
// ==========================================
export interface FitrPrefs {
  mode: 'fitr' | 'fidya';
  method: 'money' | 'food';
  currency: 'IQD' | 'USD';
  peopleCount: number;
  amountPerPersonIQD: number;
  amountPerPersonUSD: number;
  fidyaDays: number;
  fidyaPerDayIQD: number;
  fidyaPerDayUSD: number;
}

const FITR_STORAGE_KEY = 'quran_ramadan_fitr_prefs';

export const DEFAULT_FITR_PREFS: FitrPrefs = {
  mode: 'fitr',
  method: 'money',
  currency: 'IQD',
  peopleCount: 4,
  amountPerPersonIQD: 4000,
  amountPerPersonUSD: 3,
  fidyaDays: 1,
  fidyaPerDayIQD: 5000,
  fidyaPerDayUSD: 4,
};

export function loadFitrPrefs(): FitrPrefs {
  try {
    const raw = localStorage.getItem(FITR_STORAGE_KEY);
    if (raw) return { ...DEFAULT_FITR_PREFS, ...(JSON.parse(raw) as Partial<FitrPrefs>) };
  } catch {
    // ignore storage errors
  }
  return DEFAULT_FITR_PREFS;
}

export function saveFitrPrefs(prefs: FitrPrefs): void {
  try {
    localStorage.setItem(FITR_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

// ==========================================
// 6. Optional Suhoor & Iftar Pre-Alert Preferences
// ==========================================
export interface RamadanAlertPrefs {
  suhoorEnabled: boolean;
  suhoorMinutesBefore: number;
  iftarEnabled: boolean;
  iftarMinutesBefore: number;
}

const RAMADAN_ALERT_KEY = 'quran_ramadan_alert_prefs';

export const DEFAULT_RAMADAN_ALERTS: RamadanAlertPrefs = {
  suhoorEnabled: true,
  suhoorMinutesBefore: 30,
  iftarEnabled: true,
  iftarMinutesBefore: 15,
};

export function loadRamadanAlertPrefs(): RamadanAlertPrefs {
  try {
    const raw = localStorage.getItem(RAMADAN_ALERT_KEY);
    if (raw) {
      return { ...DEFAULT_RAMADAN_ALERTS, ...(JSON.parse(raw) as Partial<RamadanAlertPrefs>) };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RAMADAN_ALERTS;
}

export function saveRamadanAlertPrefs(prefs: RamadanAlertPrefs): void {
  try {
    localStorage.setItem(RAMADAN_ALERT_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

// ==========================================
// 7. Authentic Fasting Rulings & Arabic Sources
// ==========================================
export interface FastingRulingItem {
  id: string;
  breaksFast: boolean;
  titleKu: string;
  pointsKu: string[];
  evidenceAr: string;
  sourceRef: string;
}

export const AUTHENTIC_FASTING_RULINGS: FastingRulingItem[] = [
  {
    id: 'r-forget',
    breaksFast: false,
    titleKu: 'خوارن و ڤەخوارن ژ بیرکرنێ ڤە',
    pointsKu: [
      'ئەگەر ب شاشی و ژ بیرکرنێ تە خوار یان ڤەخوار، ڕۆژیا تە یا دروستە و ناشکێت.',
      'چ قەزا ل سەر نینە، بەلێ هەرگاڤا بیر هات دڤێت ئێکسەر خوارنێ ژ دەڤێ خۆ بینیتە دەر و بەردەوام بیت.',
    ],
    evidenceAr:
      '«مَنْ نَسِيَ وَهُوَ صَائِمٌ فَأَكَلَ أَوْ شَرِبَ فَلْيُتِمَّ صَوْمَهُ، فَإِنَّمَا أَطْعَمَهُ اللَّهُ وَسَقَاهُ»',
    sourceRef: 'متفق عليه — صحيح البخاري (١٩٣٣) وصحيح مسلم (١١٥٥)',
  },
  {
    id: 'r-miswak',
    breaksFast: false,
    titleKu: 'مسواک و پاقژکرنا ددانان (فرچە و مەعجوون)',
    pointsKu: [
      'بکارئینانا مسواکی ل هەموو دەمێن ڕۆژییێ سوننەتە و ڕۆژیێ ناشکێنیت.',
      'شویشتنا ددانان ب فرچە و مەعجوونی دروستە ب مەرجێ کو چ ئاڤ و تام نەچیتە حەفکێ.',
    ],
    evidenceAr: '«رَأَيْتُ النَّبِيَّ ﷺ مَا لَا أُحْصِي يَتَسَوَّكُ وَهُوَ صَائِمٌ»',
    sourceRef: 'صحيح البخاري (باب السواك للصائم) · سنن أبي داود (٢٣٦٤) والترمذي (٧٢٥)',
  },
  {
    id: 'r-drops-shower',
    breaksFast: false,
    titleKu: 'سەرشویشتن، ئاڤوەردان و قەترا چاڤی',
    pointsKu: [
      'سەرشویشتن بۆ فێنکبوونێ و ئاڤوەردانا دەڤ و دفنێ د دەستنڤێژێ دا بێ زێدەڕۆیی ڕۆژیێ ناشکێنن.',
      'قەترا چاڤ و گوهی ڕۆژیێ ناشکێنیت ئەگەر ب مەبەست نەگەهیتە گەروویێ.',
    ],
    evidenceAr:
      '«كَانَ رَسُولُ اللَّهِ ﷺ يَصُبُّ عَلَى رَأْسِهِ الْمَاءَ وَهُوَ صَائِمٌ مِنَ الْعَطَشِ أَوْ مِنَ الْحَرِّ» · «وَبَالِغْ فِي الِاسْتِنْشَاقِ إِلَّا أَنْ تَكُونَ صَائِمًا»',
    sourceRef: 'سنن أبي داود (٢٣٦٥، ١٤٢) وصحيح البخاري (باب اغتسال الصائم)',
  },
  {
    id: 'r-injections',
    breaksFast: false,
    titleKu: 'پشکنینا خوینێ و دەرزییێن چارەسەریێ',
    pointsKu: [
      'دەرزییا عادی یا ماسولکە و ژێر پێستی، دەرزییا ئەنسولین، و ڤاکسین ڕۆژیێ ناشکێنن.',
      'دەرئینانا خوینێ ب ڕێژەکا کێم بۆ پشکنینا نۆشداری ڕۆژیێ ناشکێنیت.',
    ],
    evidenceAr:
      '«الْحُقَنُ الْعِلَاجِيَّةُ الْجِلْدِيَّةُ أَوِ الْعَضَلِيَّةُ أَوِ الْوَرِيدِيَّةُ (غَيْرُ الْمُغَذِّيَةِ) وَأَخْذُ عَيِّنَةِ الدَّمِ لِلتَّحْلِيلِ لَا تُفْطِرُ الصَّائِمَ»',
    sourceRef: 'قرار مجمع الفقه الإسلامي الدولي رقم ٩٣ (١/١٠)',
  },
  {
    id: 'r-saliva',
    breaksFast: false,
    titleKu: 'تفا سروشتی و تۆزا هەوایی',
    pointsKu: [
      'قووتدانا تفا ئاسایی یا ناڤ دەڤی چ گۆمان تێدا نینە و ڕۆژیێ ناشکێنیت.',
      'تۆزا جاددێ یان بۆهرا خوارنێ یا ب نەچاری دچیتە مرۆڤی ڕۆژیێ ناشکێنیت.',
    ],
    evidenceAr:
      '«لَا حَرَجَ فِي بَلْعِ الرِّيقِ الْمُعْتَادِ وَغُبَارِ الطَّرِيقِ مَا لَمْ يَتَعَمَّدْ» — ﴿وَمَا جَعَلَ عَلَيْكُمْ فِي الدِّينِ مِنْ حَرَجٍ﴾',
    sourceRef: 'سورة الحج (٧٨) · المجموع للنووي (٦/٣١٧) والمغني لابن قدامة',
  },
  {
    id: 'r-unintentional-vomit',
    breaksFast: false,
    titleKu: 'ڤەڕشیانا ب نەچاری (بێ ئیرادە)',
    pointsKu: [
      'ئەگەر مرۆڤ ب نەچاری و بێی کو دەستێ خۆ بێخیتێ بڤەڕشیێت، ڕۆژیا وی ناشکێت.',
      'چ قەزا ل سەر نینە و ڕۆژییا خۆ تا مەغرەبێ تەمام دکەت.',
    ],
    evidenceAr:
      '«مَنْ ذَرَعَهُ الْقَيْءُ فَلَيْسَ عَلَيْهِ قَضَاءٌ، وَمَنِ اسْتَقَاءَ عَمْدًا فَلْيَقْضِ»',
    sourceRef: 'حديث صحيح — سنن أبي داود (٢٣٨٠) وسنن الترمذي (٧٢٠)',
  },
  {
    id: 'r-intentional-eat',
    breaksFast: true,
    titleKu: 'خوارن و ڤەخوارن ب مەبەست',
    pointsKu: [
      'هەر خوارن یان ڤەخوارنەکا ب زانین و مەبەست د ناڤبەرا بانگێ سپێدێ تا مەغرەبێ دا ڕۆژیێ دشکێنیت.',
      'قەزاکرنا وێ ڕۆژێ پشتی ڕەمەزانێ واجب دبیت.',
    ],
    evidenceAr:
      '﴿وَكُلُوا وَاشْرَبُوا حَتَّىٰ يَتَبَيَّنَ لَكُمُ الْخَيْطُ الْأَبْيَضُ مِنَ الْخَيْطِ الْأَسْوَدِ مِنَ الْفَجْرِ ۖ ثُمَّ أَتِمُّوا الصِّيَامَ إِلَى اللَّيْلِ﴾',
    sourceRef: 'سورة البقرة (١٨٧) · إجماع الفقهاء',
  },
  {
    id: 'r-iv-nutrition',
    breaksFast: true,
    titleKu: 'موغەزی و دەرزییێن خۆراکی',
    pointsKu: [
      'موغەزی و هەر ماددەکێ خۆراکی کو ب ڕێکا دەمارێ هێز و تێربوونێ بدەتە لەشی ڕۆژیێ دشکێنیت.',
      'وەرگرتنا خوینێ (نقل الدم) ژی ڕۆژیێ دشکێنیت و قەزا پێدڤییە.',
    ],
    evidenceAr:
      '«الْحُقَنُ الْمُغَذِّيَةُ وَنَقْلُ الدَّمِ وَالسَّوَائِلُ الْوَرِيدِيَّةُ الَّتِي تَقُومُ مَقَامَ الطَّعَامِ وَالشَّرَابِ تُفْطِرُ الصَّائِمَ»',
    sourceRef: 'قرار مجمع الفقه الإسلامي الدولي رقم ٩٣ (١/١٠)',
  },
  {
    id: 'r-intentional-vomit',
    breaksFast: true,
    titleKu: 'ڤەڕشیانا ب دەستێ خۆ (ب مەبەست)',
    pointsKu: [
      'هەر کەسێ ب دەست یان ب مەبەست خۆ بڤەڕشینیت، ڕۆژیا وی ئێکسەر دشکێت.',
      'پێدڤییە پشتی ڕەمەزانێ وێ ڕۆژێ قەزا بکەتەڤە.',
    ],
    evidenceAr:
      '«مَنْ ذَرَعَهُ الْقَيْءُ فَلَيْسَ عَلَيْهِ قَضَاءٌ، وَمَنِ اسْتَقَاءَ عَمْدًا فَلْيَقْضِ»',
    sourceRef: 'حديث صحيح — سنن أبي داود (٢٣٨٠) وسنن الترمذي (٧٢٠)',
  },
  {
    id: 'r-smoke',
    breaksFast: true,
    titleKu: 'جگارە، نەرگیلە و ڤەیپ',
    pointsKu: [
      'کێشانا جگارە، نەرگیلە و ڤەیپێ ماددە و دۆکێلێ دگەهینیتە ناڤ لەشی و ڕۆژیێ دشکێنیت.',
      'قەزاکرنا وێ ڕۆژێ دگەل تەوبەکرنێ ل سەر مرۆڤی پێدڤی دبیت.',
    ],
    evidenceAr:
      '«التَّدْخِينُ وَالشِّيشَةُ وَالسَّجَائِرُ الْإِلِكْتُرُونِيَّةُ تُفْطِرُ الصَّائِمَ لِوُصُولِ الدُّخَانِ وَالْمَوَادِّ إِلَى الْجَوْفِ عَمْدًا»',
    sourceRef: 'قرارات المجامع الفقهية المعاصرة · سورة البقرة (١٨٧)',
  },
  {
    id: 'r-menses',
    breaksFast: true,
    titleKu: 'خوینا حەیز و نیفاسێ ل دەڤ ئافرەتان',
    pointsKu: [
      'ئەگەر حەیز یان نیفاس بەری بانگێ مەغرەبێ بێخێتە ڕۆژییێ، ڕۆژیا وێ ڕۆژێ دهێتە شکاندن.',
      'د وان ڕۆژان دا ڕۆژیگرتن دروست نینە و پشتی ڕەمەزانێ ب هەمان ژمارە قەزا دکەتەڤە.',
    ],
    evidenceAr:
      '«أَلَيْسَ إِذَا حَاضَتْ لَمْ تُصَلِّ وَلَمْ تَصُمْ؟» · «كُنَّا نُؤْمَرُ بِقَضَاءِ الصَّوْمِ وَلَا نُؤْمَرُ بِقَضَاءِ الصَّلَاةِ»',
    sourceRef: 'صحيح البخاري (١٩٥١، ٣٢١) وصحيح مسلم (٣٣٥)',
  },
  {
    id: 'r-intercourse',
    breaksFast: true,
    titleKu: 'جوتبوونا هەڤژینان د ڕۆژا ڕەمەزانێ دا',
    pointsKu: [
      'جوتبوون د ناڤبەرا سپێدێ تا مەغرەبێ دا ل ڕەمەزانێ حەرامە و ڕۆژیێ دشکێنیت.',
      'ل سەر وێ چەندێ هەردوو قەزاکرنا وێ ڕۆژێ و کەفارەتا گران واجب دبن.',
    ],
    evidenceAr:
      '«أَعْتِقْ رَقَبَةً ... فَهَلْ تَسْتَطِيعُ أَنْ تَصُومَ شَهْرَيْنِ مُتَتَابِعَيْنِ ... فَأَطْعِمْ سِتِّينَ مِسْكِينًا»',
    sourceRef: 'متفق عليه — صحيح البخاري (١٩٣٦) وصحيح مسلم (١١١١)',
  },
];

// Shared authentic Ramadan duas & Qunut
export const RAMADAN_DUAS = {
  iftarAr: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
  iftarKu: 'تێهنیاتی چوو و دەمار تەر بوون، و پاداشت ب ئانەهیا خودێ جێگیر بوو.',
  iftarRef: 'سنن أبي داود ٢٣٥٧ (حسن صحيح)',
  suhoorAr: 'وَبِصَوْمِ غَدٍ نَوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
  suhoorKu: 'من نییەت ئینا ڕۆژییا سبەهی ژ هەیڤا ڕەمەزانێ بگرم.',
  qadrAr: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
  qadrKu: 'ئەی خودایێ من، تو لێبۆرێنی و حەز ژ لێبۆرینێ دکەی، ڤێجا ل من ببۆرە.',
  qadrRef: 'سنن الترمذي ٣٥١٣ (صحيح)',
  qunutAr:
    'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَنْ أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ',
  qunutKu:
    'ئەی خودێ، ڕێنیشاندەرییا من بکە د ناڤ وان دا یێن تە هیدایەت داین، و ساخلەمی و عافیەتێ بدە من د ناڤ وان دا یێن تە عافیەت داین، و سەرپەرشتیا من بکە د ناڤ وان دا یێن تە کرییە دۆستێن خۆ، و بەرەکەتێ بێخە ناڤ وی تشتی دا یێ تە دایە من، و من بپارێزە ژ شەڕێ وێ چەندێ یا تە حوکم ل سەر کری؛ ب ڕاستی تو حوکمى دکەی و کەس حوکمى ل سەر تە ناکەت، ئەوێ تە پەنا بدەتێ ڕیسوا نابیت و ئەوێ دژمناتیا تە بکەت سەربەرز نابیت، ئەی پەروەردگارێ مە، تو یێ موبارەک و بلند و مەزن ی.',
  qunutRef: 'سنن أبي داود ١٤٢٥ · سنن الترمذي ٤٦٤ · سنن النسائي ١٧٤٥ (صحيح)',
  witrTasbihAr: 'سُبْحَانَ الْمَلِكِ الْقُدُّوسِ (٣ جاران) — رَبِّ الْمَلَائِكَةِ وَالرُّوحِ',
  witrTasbihKu:
    'پاکی و بێعەیبی بۆ خودایێ شاهـ و پاقژ یێ فریشتان و جبرائیلی (پشتی سەلاما وەترێ ٣ جاران دهێتە گۆتن).',
  witrTasbihRef: 'سنن أبي داود ١٤٣٠ · سنن النسائي ١٧٣٥ (صحيح)',
  guestIftarAr:
    'أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ، وَأَكَلَ طَعَامَكُمُ الْأَبْرَارُ، وَصَلَّتْ عَلَيْكُمُ الْمَلَائِكَةُ',
  guestIftarKu:
    'ڕۆژیگران ل دەڤ هەوە فتارە کر، و کەسێن چاک خوارنا هەوە خوار، و فریشتەیان دوعایا خێرێ و ڕەحمەتێ بۆ هەوە کر.',
  guestIftarRef: 'سنن أبي داود ٣٨٥٤ (صحيح)',
} as const;

// ==========================================
// 8. Authentic Sunnahs of Fasting & I'tikaf Guide
// ==========================================
export interface RamadanGuideItem {
  id: string;
  titleKu: string;
  pointsKu: string[];
  evidenceAr: string;
  sourceRef: string;
}

export const AUTHENTIC_FASTING_SUNNAHS: RamadanGuideItem[] = [
  {
    id: 's-suhoor',
    titleKu: 'پاشێڤ خوارن و گیرۆکرنا وێ',
    pointsKu: [
      'خوارنا پاشێڤێ سوننەتەکا ب بەرەکەتە، خۆ ئەگەر ب قومەکا ئاڤێ یان قەسبەکێ ژی بیت.',
      'سوننەتە پاشێڤ بهێتە گیرۆکرن بۆ نێزیکی بانگێ سپێدێ، تا بەری بانگی دەمێ خاندنا نێزیکی ٥٠ ئایەتان بمینیت.',
    ],
    evidenceAr: '«تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً»',
    sourceRef: 'متفق عليه — صحيح البخاري (١٩٢٣) وصحيح مسلم (١٠٩٥)',
  },
  {
    id: 's-hasten-iftar',
    titleKu: 'لەزکرن د فتارەکرنێ دا',
    pointsKu: [
      'هەرگاڤا ڕۆژ ئاڤا بوو و بانگێ مەغرەبێ هاتە دان، سوننەتە بێ گیرۆبوون فتارە بهێتە کرن.',
      'پێغەمبەر ﷺ بەری نڤێژا مەغرەبێ ڕۆژییا خۆ دشکاند و پاشی نڤێژ دکر.',
    ],
    evidenceAr: '«لَا يَزَالُ النَّاسُ بِخَيْرٍ مَا عَجَّلُوا الْفِطْرَ»',
    sourceRef: 'متفق عليه — صحيح البخاري (١٩٥٧) وصحيح مسلم (١٠٩٨)',
  },
  {
    id: 's-dates-water',
    titleKu: 'فتارەکرن ب قەسبان یان ئاڤێ',
    pointsKu: [
      'سوننەتە فتارە ب خورمەیا تەر (رُطَب) بهێتە کرن؛ ئەگەر نەبوو ب قەسبێن هشک (تَمر) و ب ژمارەکا تاک.',
      'ئەگەر قەسب ژی نەبوون، ب چەند قومێن ئاڤا پاقژ ڕۆژیا خۆ دشکێنیت.',
    ],
    evidenceAr:
      '«كَانَ رَسُولُ اللَّهِ ﷺ يُفْطِرُ عَلَى رُطَبَاتٍ قَبْلَ أَنْ يُصَلِّيَ، فَإِنْ لَمْ تَكُنْ رُطَبَاتٌ فَعَلَى تَمَرَاتٍ، فَإِنْ لَمْ تَكُنْ حَسَا حَسَوَاتٍ مِنْ مَاءٍ»',
    sourceRef: 'سنن أبي داود (٢٣٥٦) وسنن الترمذي (٦٩٦) — حديث حسن صحيح',
  },
  {
    id: 's-dua',
    titleKu: 'زێدەکرنا دوعایان ل دەمێ ڕۆژیێ و فتارێ',
    pointsKu: [
      'دەمێ ڕۆژیگری دەرفەتەکا مەزنە بۆ قەبیلکرنا دوعایان، ب تایبەت بەری بانگێ مەغرەبێ.',
      'ل دەمێ فتارێ دوعایا سوننەتێ دهێتە گۆتن: «ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ».',
    ],
    evidenceAr:
      '«ثَلَاثُ دَعَوَاتٍ لَا تُرَدُّ: دَعْوَةُ الْوَالِدِ، وَدَعْوَةُ الصَّائِمِ، وَدَعْوَةُ الْمُسَافِرِ»',
    sourceRef: 'السنن الكبرى للبيهقي (٣/٣٤٥) وصححه الألباني · سنن أبي داود (٢٣٥٧)',
  },
  {
    id: 's-tongue',
    titleKu: 'پاراستنا ئەزمان و دل و چاڤان',
    pointsKu: [
      'ڕۆژییا تەمام ئەوە کو مرۆڤ خۆ ژ درەو، غەیبەت، تۆمەت و ئاخفتنێن نەجوان دوور بێخیت.',
      'ئەگەر کەسەکی شەڕ یان جنێو ل تە کرن، خۆ ڕابگرە و بێژە: «ئەز ب ڕۆژی مە».',
    ],
    evidenceAr:
      '«مَنْ لَمْ يَدَعْ قَوْلَ الزُّورِ وَالْعَمَلَ بِهِ، فَلَيْسَ لِلَّهِ حَاجَةٌ فِي أَنْ يَدَعَ طَعَامَهُ وَشَرَابَهُ» · «فَإِنْ سَابَّهُ أَحَدٌ أَوْ قَاتَلَهُ فَلْيَقُلْ: إِنِّي امْرُؤٌ صَائِمٌ»',
    sourceRef: 'صحيح البخاري (١٩٠٣، ١٩٠٤) وصحيح مسلم (١١٥١)',
  },
  {
    id: 's-quran-generosity',
    titleKu: 'بەخشندەیی و خاندنا قورئانێ',
    pointsKu: [
      'پێغەمبەر ﷺ د هەیڤا ڕەمەزانێ دا ژ هەر دەمەکێ دی بەخشندەتر بوو دەمێ جبرائیل (عليه السلام) قورئان دگەل وی دخاند.',
      'سوننەتە سەدەقە، قورئان خاندن، پێکڤەژیان و سەرەدانا مرۆڤان د ڕەمەزانێ دا زێدە ببن.',
    ],
    evidenceAr:
      '«كَانَ رَسُولُ اللَّهِ ﷺ أَجْوَدَ النَّاسِ، وَكَانَ أَجْوَدُ مَا يَكُونُ فِي رَمَضَانَ حِينَ يَلْقَاهُ جِبْرِيلُ فَيُدَارِسُهُ الْقُرْآنَ»',
    sourceRef: 'متفق عليه — صحيح البخاري (٦) وصحيح مسلم (٢٣٠٨)',
  },
  {
    id: 's-feed-fasting',
    titleKu: 'دانا فتارێ بۆ ڕۆژیگرەکی',
    pointsKu: [
      'دانا فتارێ بۆ ڕۆژیگرەکی — خۆ ئەگەر ب قەسبەکێ یان قومەکا ئاڤێ بیت — پاداشتێ وەک ڕۆژیا وی بۆ تە دهێتە نڤێسین.',
      'د ڤی پاداشتی دا چ تشت ژ خێرا وی ڕۆژیگری کێم نابیت.',
    ],
    evidenceAr:
      '«مَنْ فَطَّرَ صَائِمًا كَانَ لَهُ مِثْلُ أَجْرِهِ، غَيْرَ أَنَّهُ لَا يَنْقُصُ مِنْ أَجْرِ الصَّائِمِ شَيْئًا»',
    sourceRef: 'سنن الترمذي (٨٠٧) وسنن ابن ماجه (١٧٤٦) — حديث صحيح',
  },
];

export const AUTHENTIC_ITIKAF_GUIDE: RamadanGuideItem[] = [
  {
    id: 'i-meaning',
    titleKu: 'ڕامان و حوکمێ ئعتیکافێ',
    pointsKu: [
      'ئعتیکاف یانی مانەوە د ناڤ مزگەفتێ دا ب نییەتا پەرستن و تێکەلبوونا دل و گیانی دگەل خودێ.',
      'سوننەتەکا جەختلێکری (سنة مؤكدة) یە، ب تایبەت د دەهـ شەڤێن دووماهیێ یێن ڕەمەزانێ دا بۆ لێگەڕیانا شەڤا قەدری.',
    ],
    evidenceAr:
      '«أَنَّ النَّبِيَّ ﷺ كَانَ يَعْتَكِفُ الْعَشْرَ الْأَوَاخِرَ مِنْ رَمَضَانَ حَتَّى تَوَفَّاهُ اللَّهُ، ثُمَّ اعْتَكَفَ أَزْوَاجُهُ مِنْ بَعْدِهِ»',
    sourceRef: 'متفق عليه — صحيح البخاري (٢٠٢٦) وصحيح مسلم (١١٧٢)',
  },
  {
    id: 'i-timing',
    titleKu: 'دەمێ دەستپێکرن و دەرکەفتنێ',
    pointsKu: [
      'بۆ ئعتیکافا دەهـ ڕۆژێن دووماهیێ: بەری ئاڤابوونا ڕۆژا ٢٠ی ڕەمەزانێ (شەڤا ٢١ێ) ب نییەت دهێتە د مزگەفتێ دا.',
      'دگەل ئاڤابوونا ڕۆژا دووماهیێ یا ڕەمەزانێ (شەڤا جەژنێ) تەمام دبیت، و زۆربەیا زانایان باشتر دبینن تا سپێدەیا نڤێژا جەژنێ بمینیت.',
    ],
    evidenceAr: '«مَنْ كَانَ اعْتَكَفَ مَعِي فَلْيَعْتَكِفِ الْعَشْرَ الْأَوَاخِرَ»',
    sourceRef: 'صحيح البخاري (٢٠٢٧) وصحيح مسلم (١١٦٧) · المجموع للنووي (٦/٤٨٢)',
  },
  {
    id: 'i-conditions',
    titleKu: 'مەرجێن دروستبوونا ئعتیکافێ',
    pointsKu: [
      'نییەتا پاقژ ژ بەر خودێ، موسلمانبوون و عاقلبوون.',
      'مانەوە د مزگەفتەکێ دا کو نڤێژێن جماعەت لێ دهێنە کرن، دگەل پاقژبوون ژ جەنابەت و حەیز و نیفاسێ.',
    ],
    evidenceAr: '﴿وَلَا تُبَاشِرُوهُنَّ وَأَنتُمْ عَاكِفُونَ فِي الْمَسَاجِدِ﴾',
    sourceRef: 'سورة البقرة (١٨٧) · فقه السنة والمغني لابن قدامة',
  },
  {
    id: 'i-etiquette',
    titleKu: 'پەرستن و ئادابێن د ناڤ ئعتیکافێ دا',
    pointsKu: [
      'تەرخانکرنا دەمی بۆ نڤێژ، خاندنا قورئانێ ب تێڕامان، زکر، ئیستغفار و دوعایا شەڤا قەدری.',
      'کێمکرنا ئاخفتنێن دنیایی و دوورکەفتن ژ مۆبایل و تۆڕێن جڤاکی بێ پێدڤی، دا دل ب ئارامی و خشوع بمینیت.',
    ],
    evidenceAr:
      '«كَانَ رَسُولُ اللَّهِ ﷺ إِذَا دَخَلَ الْعَشْرُ شَدَّ مِئْزَرَهُ، وَأَحْيَا لَيْلَهُ، وَأَيْقَظَ أَهْلَهُ»',
    sourceRef: 'متفق عليه — صحيح البخاري (٢٠٢٤) وصحيح مسلم (١١٧٤)',
  },
  {
    id: 'i-exits',
    titleKu: 'دەرکەفتنا ڕێپێدای ژ مزگەفتێ',
    pointsKu: [
      'دەرکەفتن بۆ پێدڤییا سروشتی (ئاڤدەست، دەستنڤێژ، سەرشوشتنا فەرز)، یان بۆ ئینانا خوارن و دەرمانان ئەگەر کەس نەبیت.',
      'چوون بۆ نڤێژا ئەینیێ ئەگەر د مزگەفتا ئعتیکافێ دا ئەینی نەهێتە کرن، ب مەرجێ ئێکسەر ڤەگەڕیێتەڤە.',
    ],
    evidenceAr: '«كَانَ النَّبِيُّ ﷺ لَا يَدْخُلُ الْبَيْتَ إِلَّا لِحَاجَةٍ إِذَا كَانَ مُعْتَكِفًا»',
    sourceRef: 'متفق عليه — صحيح البخاري (٢٠٢٩) وصحيح مسلم (٢٩٧)',
  },
  {
    id: 'i-nullifiers',
    titleKu: 'تشتێن ئعتیکافێ بەتال دکەن',
    pointsKu: [
      'دەرکەفتن ژ مزگەفتێ ب مەبەست و بێ عوزر و پێدڤییا شەرعی.',
      'جوتبوونا هەڤژینان د شەڤ یان ڕۆژێن ئعتیکافێ دا؛ هەروەسا هاتنا حەیز یان نیفاسێ ل دەڤ ئافرەتان.',
    ],
    evidenceAr: '﴿تِلْكَ حُدُودُ اللَّهِ فَلَا تَقْرَبُوهَا﴾',
    sourceRef: 'سورة البقرة (١٨٧) · إجماع الفقهاء',
  },
];

