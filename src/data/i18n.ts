import { UILanguage } from '../types/quran';

export const MUSHAF_BISMILLAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ';

export interface Translations {
  brand: string;
  navQuran: string;
  navSearch: string;
  navKhatma: string;
  navPrayer: string;
  navAdhkar: string;
  continueReading: string;
  surahTab: string;
  juzTab: string;
  pageTab: string;
  filterAll: string;
  filterMeccan: string;
  filterMedinan: string;
  searchPlaceholder: string;
  meccan: string;
  medinan: string;
  ayahsLabel: string;
  pageLabel: string;
  juzLabel: string;
  surahIndexBtn: string;
  verseMode: string;
  mushafMode: string;
  reciterLabel: string;
  showKurdish: string;
  showEnglish: string;
  showTafsir: string;
  tafsirTitle: string;
  tafsirBadiniLabel: string;
  playSurah: string;
  playFromHere: string;
  pauseAudio: string;
  copyAyah: string;
  copied: string;
  bookmarkAyah: string;
  bookmarked: string;
  shareCard: string;
  addNote: string;
  saveNote: string;
  notePlaceholder: string;
  prevSurah: string;
  nextSurah: string;
  prevPage: string;
  nextPage: string;
  goToPage: string;
  loadingSurah: string;
  errorLoading: string;
  retry: string;
  bismillah: string;
  listenVerse: string;
  openSurah: string;
  // Audio player
  nowPlaying: string;
  speed: string;
  repeatAyah: string;
  repeatOff: string;
  hifzLoopTitle: string;
  // Search
  searchTitle: string;
  searchHint: string;
  searchInArabic: string;
  searchInKurdish: string;
  searchInEnglish: string;
  searchBtn: string;
  searching: string;
  noResults: string;
  resultsCount: string;
  // Khatma & Bookmarks
  khatmaTitle: string;
  khatmaSubtitle: string;
  juzCompleted: string;
  targetDaysLabel: string;
  dailyGoalLabel: string;
  pagesPerDay: string;
  resetKhatma: string;
  bookmarksTitle: string;
  noBookmarks: string;
  deleteBookmark: string;
  // Prayer & Qibla
  prayerTitle: string;
  prayerSubtitle: string;
  detectLocation: string;
  selectCity: string;
  nextPrayer: string;
  timeRemaining: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  qiblaTitle: string;
  qiblaBearing: string;
  distanceToKaaba: string;
  enableCompass: string;
  compassActive: string;
  // Adhkar & Tasbih
  adhkarTitle: string;
  tasbihTab: string;
  duasTab: string;
  morningEveningTab: string;
  tapToCount: string;
  resetCounter: string;
  totalCount: string;
  targetLabel: string;
  downloadCard: string;
  close: string;
  themeLabel: string;
  themeLight: string;
  themeSepia: string;
  themeDark: string;
  sajdaVerse: string;
  selectAyahHint: string;
  languageLabel: string;
}

export const I18N: Record<UILanguage, Translations> = {
  ku: {
    brand: 'قورئانا پیرۆز',
    navQuran: 'موسحەف',
    navSearch: 'لێگەڕیان',
    navKhatma: 'خەتمە و نیشانە',
    navPrayer: 'نڤێژ و قیبلە',
    navAdhkar: 'زیکر و دوعا',
    continueReading: 'دەستپێکرنا خاندنێ',
    surahTab: 'سوورەت (١١٤)',
    juzTab: 'جوزئـ (٣٠)',
    pageTab: 'لاپەڕە (٦٠٤)',
    filterAll: 'هەمی',
    filterMeccan: 'مەککی',
    filterMedinan: 'مەدەنی',
    searchPlaceholder: 'ل ناڤێ سوورەتێ یان ژمارێ بگەڕێ...',
    meccan: 'مەککی',
    medinan: 'مەدەنی',
    ayahsLabel: 'ئایەت',
    pageLabel: 'لاپەڕە',
    juzLabel: 'جوزئـ',
    surahIndexBtn: 'لیستا سوورەتان',
    verseMode: 'ئایەت ب ئایەت',
    mushafMode: 'موسحەف',
    reciterLabel: 'قورئان خوین',
    showKurdish: 'تەفسیرا بادینی',
    showEnglish: 'ئینگلیزی',
    showTafsir: 'تەفسیرا عەرەبی',
    tafsirTitle: 'تەفسیرا مویەسەر (عەرەبی)',
    tafsirBadiniLabel: 'تەفسیرا بادینی (م. تەحسین دوسکی)',
    playSurah: 'خاندنا سوورەتێ',
    playFromHere: 'ژ ڤێ ئایەتێ بخوینە',
    pauseAudio: 'ڕاوەستاندن',
    copyAyah: 'کۆپی',
    copied: 'هاتە کۆپیکرن',
    bookmarkAyah: 'نیشانە',
    bookmarked: 'نیشانەکری',
    shareCard: 'وێنەیێ ئایەتێ',
    addNote: 'تێبینی بنڤیسە',
    saveNote: 'پاشەکەوت بکە',
    notePlaceholder: 'تێبینی یان ڕامانا خۆ ل سەر ڤێ ئایەتێ بنڤیسە...',
    prevSurah: 'سوورەتا بەری نوکە',
    nextSurah: 'سوورەتا پشتی ڤێ',
    prevPage: 'لاپەڕێ بەری نوکە',
    nextPage: 'لاپەڕێ پشتی ڤێ',
    goToPage: 'بەرپەڕ',
    loadingSurah: 'لاپەڕێ موسحەفێ دهێتە بارکرن...',
    errorLoading: 'کێشەیەک د ئینانا داتایان دا هەبوو، ژ کەرەما خۆ دوبارە هەولبدە.',
    retry: 'دوبارە هەولبدە',
    bismillah: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ',
    listenVerse: 'گوهداری بکە',
    openSurah: 'د موسحەفێ دا ڤەکە',
    nowPlaying: 'نوکە دهێتە خاندن',
    speed: 'لەزاتی',
    repeatAyah: 'دوبارەکرن',
    repeatOff: '١×',
    hifzLoopTitle: 'دوبارەکرنا ژبەرکرنێ',
    searchTitle: 'لێگەڕیانا پێشکەفتی د قورئانا پیرۆز دا',
    searchHint: 'پەیڤ، ڕستە، ناڤێ سوورەتێ یان ژمارە (٢:٢٥٥) بنڤیسە — ب تنێ د دەقێ قورئانێ دا.',
    searchInArabic: 'دەقێ قورئانێ (عەرەبی)',
    searchInKurdish: 'تەفسیرا بادینی',
    searchInEnglish: 'ئینگلیزی',
    searchBtn: 'بگەڕێ',
    searching: 'د لێگەڕیانێ دا یە...',
    noResults: 'چ ئەنجام نەهاتنە دیتن.',
    resultsCount: 'ئەنجام هاتنە دیتن',
    khatmaTitle: 'خەتمەیا قورئانێ و ئایەتێن نیشانکری',
    khatmaSubtitle: 'دویڤچوونا خاندنا ٣٠ جوزئێن قورئانێ بکە و تێبینیێن خۆ بپارێزە.',
    juzCompleted: 'جوزئـ تەمام بووینە',
    targetDaysLabel: 'ئارمانجا تەمامکرنێ (ڕۆژ)',
    dailyGoalLabel: 'پێدڤیا ڕۆژانە',
    pagesPerDay: 'لاپەڕە / ڕۆژ',
    resetKhatma: 'سفرکرنا خەتمەیێ',
    bookmarksTitle: 'ئایەتێن نیشانکری و تێبینی',
    noBookmarks: 'هێشتا چ ئایەت نەهاتینە نیشانکرن. ل دەمێ خاندنێ نیشانا پەڕان کلیک بکە.',
    deleteBookmark: 'ژێببە',
    prayerTitle: 'دەمێن نڤێژێ و ئاراستەیێ قیبلێ',
    prayerSubtitle: 'دەمێن نڤێژێ یێن ڕاستەوخۆ و حەسابکرنا ئاراستەیێ کەعبەیا پیرۆز.',
    detectLocation: 'جهێ من دیاربکە (GPS)',
    selectCity: 'باژێڕەکێ هەلبژێرە',
    nextPrayer: 'نڤێژا بهێت',
    timeRemaining: 'دەمێ مای',
    fajr: 'سپێدە (الفجر)',
    sunrise: 'هەلاتنا ڕۆژێ',
    dhuhr: 'نیڤرۆ (الظهر)',
    asr: 'ئێڤاری (العصر)',
    maghrib: 'مەغرەب (المغرب)',
    isha: 'عەیشا (العشاء)',
    qiblaTitle: 'قیبلە',
    qiblaBearing: 'گۆشەیا قیبلێ',
    distanceToKaaba: 'دووری ژ کەعبەیێ',
    enableCompass: 'کاراکرنا هەستەوەرێ قیبلێ',
    compassActive: 'قیبلە یا کارا یە',
    adhkarTitle: 'تەسبیح، زیکرێن ڕۆژانە و دوعایێن قورئانی',
    tasbihTab: 'تەسبیح',
    duasTab: 'دوعایێن قورئانی',
    morningEveningTab: 'زیکرێن سپێدێ و ئێڤاری',
    tapToCount: 'کلیک بکە بۆ تەسبیحێ',
    resetCounter: 'سفرکرن',
    totalCount: 'کۆمێ گشتی',
    targetLabel: 'ئارمانج',
    downloadCard: 'داگرتنا وێنەی',
    close: 'گرتن',
    themeLabel: 'پەڕێ موسحەفێ',
    themeLight: 'سپی',
    themeSepia: 'موسحەفا کلاسیک',
    themeDark: 'شەڤ',
    sajdaVerse: 'ئایەتا سوجدێ',
    selectAyahHint: 'ل سەر هەر ئایەتەکا ناڤ موسحەفێ کلیک بکە بۆ دیتنا تەفسیرا بادینی و گوهداریکرنێ.',
    languageLabel: 'زمان',
  },
  ar: {
    brand: 'القرآن الكريم',
    navQuran: 'المصحف',
    navSearch: 'البحث',
    navKhatma: 'الختمة والعلامات',
    navPrayer: 'الصلاة والقبلة',
    navAdhkar: 'الأذكار والتسبيح',
    continueReading: 'متابعة القراءة',
    surahTab: 'السور (١١٤)',
    juzTab: 'الأجزاء (٣٠)',
    pageTab: 'الصفحات (٦٠٤)',
    filterAll: 'الكل',
    filterMeccan: 'مكية',
    filterMedinan: 'مدنية',
    searchPlaceholder: 'ابحث باسم السورة أو رقمها...',
    meccan: 'مكية',
    medinan: 'مدنية',
    ayahsLabel: 'آية',
    pageLabel: 'صفحة',
    juzLabel: 'جزء',
    surahIndexBtn: 'فهرس السور والأجزاء',
    verseMode: 'آية بآية',
    mushafMode: 'المصحف',
    reciterLabel: 'القارئ',
    showKurdish: 'التفسير الباديني',
    showEnglish: 'الإنجليزية',
    showTafsir: 'التفسير الميسر',
    tafsirTitle: 'التفسير الميسر',
    tafsirBadiniLabel: 'تفسير سناهي — م. تحسين دوسكي (باديني)',
    playSurah: 'تلاوة السورة',
    playFromHere: 'تلاوة من هذه الآية',
    pauseAudio: 'إيقاف مؤقت',
    copyAyah: 'نسخ',
    copied: 'تم النسخ',
    bookmarkAyah: 'حفظ علامة',
    bookmarked: 'محفوظة',
    shareCard: 'بطاقة الآية',
    addNote: 'أضف خاطرة',
    saveNote: 'حفظ',
    notePlaceholder: 'اكتب تأملاتك أو ملاحظاتك حول هذه الآية...',
    prevSurah: 'السورة السابقة',
    nextSurah: 'السورة التالية',
    prevPage: 'الصفحة السابقة',
    nextPage: 'الصفحة التالية',
    goToPage: 'انتقل',
    loadingSurah: 'جاري تحميل صفحة المصحف...',
    errorLoading: 'تعذر تحميل البيانات، يرجى المحاولة مرة أخرى.',
    retry: 'إعادة المحاولة',
    bismillah: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ',
    listenVerse: 'استمع للآية',
    openSurah: 'افتح في المصحف',
    nowPlaying: 'يُتلى الآن',
    speed: 'السرعة',
    repeatAyah: 'تكرار',
    repeatOff: '١×',
    hifzLoopTitle: 'تكرار للحفظ',
    searchTitle: 'البحث المتقدم في القرآن الكريم',
    searchHint: 'اكتب كلمة أو آية أو اسم سورة أو مرجعاً (2:255) — في نص القرآن فقط.',
    searchInArabic: 'نص القرآن الكريم',
    searchInKurdish: 'التفسير الباديني',
    searchInEnglish: 'الإنجليزية',
    searchBtn: 'بحث',
    searching: 'جاري البحث...',
    noResults: 'لم يتم العثور على نتائج مطابقة.',
    resultsCount: 'نتيجة مطابقة',
    khatmaTitle: 'متابعة الختمة والعلامات المرجعية',
    khatmaSubtitle: 'تابع إنجازك في قراءة الأجزاء الثلاثين واحتفظ بملاحظاتك.',
    juzCompleted: 'أجزاء مكتملة',
    targetDaysLabel: 'مدة الختمة المستهدفة (أيام)',
    dailyGoalLabel: 'الورد اليومي المطلوب',
    pagesPerDay: 'صفحة / يوم',
    resetKhatma: 'إعادة ضبط الختمة',
    bookmarksTitle: 'الآيات المحفوظة والتأملات',
    noBookmarks: 'لا توجد آيات محفوظة بعد. اضغط على أيقونة العلامة بجانب أي آية لحفظها.',
    deleteBookmark: 'حذف',
    prayerTitle: 'مواقيت الصلاة واتجاه القبلة',
    prayerSubtitle: 'مواقيت دقيقة حسب مدينتك وحساب اتجاه الكعبة المشرفة.',
    detectLocation: 'تحديد موقعي (GPS)',
    selectCity: 'اختر المدينة',
    nextPrayer: 'الصلاة القادمة',
    timeRemaining: 'الوقت المتبقي',
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
    qiblaTitle: 'بوصلة القبلة',
    qiblaBearing: 'زاوية القبلة',
    distanceToKaaba: 'المسافة إلى الكعبة',
    enableCompass: 'تفعيل مستشعر البوصلة',
    compassActive: 'البوصلة مفعّلة',
    adhkarTitle: 'المسبحة الإلكترونية والأذكار والأدعية القرآنية',
    tasbihTab: 'المسبحة',
    duasTab: 'أدعية قرآنية',
    morningEveningTab: 'أذكار الصباح والمساء',
    tapToCount: 'اضغط للتسبيح',
    resetCounter: 'تصفير',
    totalCount: 'المجموع الكلي',
    targetLabel: 'الهدف',
    downloadCard: 'تحميل البطاقة',
    close: 'إغلاق',
    themeLabel: 'ورق المصحف',
    themeLight: 'نهاري',
    themeSepia: 'مصحف كلاسيكي',
    themeDark: 'ليلي',
    sajdaVerse: 'آية سجدة',
    selectAyahHint: 'اضغط على أي آية داخل صفحة المصحف لعرض التفسير وتلاوتها.',
    languageLabel: 'اللغة',
  },
  en: {
    brand: 'Al-Quran Mushaf',
    navQuran: 'Mushaf',
    navSearch: 'Search',
    navKhatma: 'Khatma & Notes',
    navPrayer: 'Prayer & Qibla',
    navAdhkar: 'Adhkar & Tasbih',
    continueReading: 'Resume Reading',
    surahTab: 'Surahs (114)',
    juzTab: 'Juz (30)',
    pageTab: 'Pages (604)',
    filterAll: 'All',
    filterMeccan: 'Meccan',
    filterMedinan: 'Medinan',
    searchPlaceholder: 'Filter by Surah name or number...',
    meccan: 'Meccan',
    medinan: 'Medinan',
    ayahsLabel: 'Ayahs',
    pageLabel: 'Page',
    juzLabel: 'Juz',
    surahIndexBtn: 'Surah & Juz Index',
    verseMode: 'Verse Study',
    mushafMode: 'Mushaf',
    reciterLabel: 'Reciter',
    showKurdish: 'Badini Tafsir',
    showEnglish: 'English',
    showTafsir: 'Arabic Tafsir',
    tafsirTitle: 'Tafsir Al-Muyassar',
    tafsirBadiniLabel: 'Tafsira Sanahi — Mamosta Tahsin Doski',
    playSurah: 'Play Surah',
    playFromHere: 'Recite from this Ayah',
    pauseAudio: 'Pause',
    copyAyah: 'Copy',
    copied: 'Copied',
    bookmarkAyah: 'Bookmark',
    bookmarked: 'Bookmarked',
    shareCard: 'Verse Card',
    addNote: 'Add Note',
    saveNote: 'Save Note',
    notePlaceholder: 'Write a personal reflection on this verse...',
    prevSurah: 'Previous Surah',
    nextSurah: 'Next Surah',
    prevPage: 'Previous Page',
    nextPage: 'Next Page',
    goToPage: 'Go',
    loadingSurah: 'Loading Mushaf page...',
    errorLoading: 'Could not load Quran data. Please check your connection and try again.',
    retry: 'Retry',
    bismillah: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ',
    listenVerse: 'Listen',
    openSurah: 'Open in Mushaf',
    nowPlaying: 'Now Reciting',
    speed: 'Speed',
    repeatAyah: 'Repeat',
    repeatOff: '1x',
    hifzLoopTitle: 'Hifz Memorization Repeat',
    searchTitle: 'Advanced Quran Search',
    searchHint: 'Enter an Arabic word, phrase, Surah name, or ref (2:255) — Quran text only.',
    searchInArabic: 'Quran Text (Arabic)',
    searchInKurdish: 'Badini Tafsir',
    searchInEnglish: 'English',
    searchBtn: 'Search',
    searching: 'Searching...',
    noResults: 'No matching verses were found.',
    resultsCount: 'matching verses',
    khatmaTitle: 'Khatma Planner & Saved Verses',
    khatmaSubtitle: 'Track your completion across all 30 Juz and revisit your personal reflections.',
    juzCompleted: 'Juz completed',
    targetDaysLabel: 'Target Days',
    dailyGoalLabel: 'Daily Pace Needed',
    pagesPerDay: 'pages / day',
    resetKhatma: 'Reset Khatma',
    bookmarksTitle: 'Bookmarked Verses & Reflections',
    noBookmarks: 'No bookmarked verses yet. Bookmark any verse while reading to save it here.',
    deleteBookmark: 'Remove',
    prayerTitle: 'Prayer Times & Qibla Compass',
    prayerSubtitle: 'Accurate daily prayer schedule and exact bearing to the Kaaba.',
    detectLocation: 'Use My Location (GPS)',
    selectCity: 'Select City',
    nextPrayer: 'Next Prayer',
    timeRemaining: 'Time Remaining',
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
    qiblaTitle: 'Qibla Direction',
    qiblaBearing: 'Qibla Bearing',
    distanceToKaaba: 'Distance to Makkah',
    enableCompass: 'Enable Live Compass',
    compassActive: 'Live Compass Active',
    adhkarTitle: 'Digital Tasbih, Daily Adhkar & Quranic Duas',
    tasbihTab: 'Tasbih',
    duasTab: 'Quranic Duas',
    morningEveningTab: 'Morning & Evening',
    tapToCount: 'Tap to Count',
    resetCounter: 'Reset',
    totalCount: 'Lifetime Total',
    targetLabel: 'Target',
    downloadCard: 'Download PNG',
    close: 'Close',
    themeLabel: 'Mushaf Paper',
    themeLight: 'Light',
    themeSepia: 'Classic Parchment',
    themeDark: 'Night',
    sajdaVerse: 'Sajda Verse',
    selectAyahHint: 'Tap any verse on the Mushaf page to read its Badini Tafsir and listen.',
    languageLabel: 'Language',
  },
};
