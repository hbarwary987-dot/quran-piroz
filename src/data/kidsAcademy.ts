export type HarakatMode = 'plain' | 'fatha' | 'kasra' | 'damma' | 'sukun' | 'shadda' | 'tanwin' | 'madd';

export type MakhrajRegionId =
  | 'halq'
  | 'aqsa_lisan'
  | 'wasat_lisan'
  | 'taraf_lisan'
  | 'shafatan';

export interface MakhrajRegionMeta {
  id: MakhrajRegionId;
  titleKu: string;
  titleAr: string;
  descKu: string;
  badgeClass: string;
}

export const MAKHARIJ_REGIONS: Record<MakhrajRegionId, MakhrajRegionMeta> = {
  halq: {
    id: 'halq',
    titleKu: 'گەروو',
    titleAr: 'الحَلْق',
    descKu: 'دەنگ ژ بنێ، ناڤەڕاستێ، یان سەریێ گەروویێ دەردکەڤیت.',
    badgeClass: 'bg-amber-500/18 text-amber-200 border-amber-400/50',
  },
  aqsa_lisan: {
    id: 'aqsa_lisan',
    titleKu: 'پشتا زمانی',
    titleAr: 'أَقْصَى اللِّسَان',
    descKu: 'پشتا زمانی ب مەڵاشۆکا سەری دکەڤیت.',
    badgeClass: 'bg-rose-500/18 text-rose-200 border-rose-400/50',
  },
  wasat_lisan: {
    id: 'wasat_lisan',
    titleKu: 'ناڤەڕاست و تەنشتا زمانی',
    titleAr: 'وَسَط وَحَافَة اللِّسَان',
    descKu: 'ناڤەڕاست یان تەنشتا زمانی ب مەڵاشۆک و ددانێن سەری دکەڤیت.',
    badgeClass: 'bg-sky-500/18 text-sky-200 border-sky-400/50',
  },
  taraf_lisan: {
    id: 'taraf_lisan',
    titleKu: 'سەرێ زمانی و ددانان',
    titleAr: 'طَرَف اللِّسَان',
    descKu: 'سەرێ زمانی ب ددانێن سەری یان خوارێ یان ئەزمانێ ددانان دکەڤیت.',
    badgeClass: 'bg-emerald-500/18 text-emerald-200 border-emerald-400/50',
  },
  shafatan: {
    id: 'shafatan',
    titleKu: 'هەردو لێڤان',
    titleAr: 'الشَّفَتَان',
    descKu: 'دەنگ ب گرتن، خڕکرن، یان لێکدانا لێڤان دەردکەڤیت.',
    badgeClass: 'bg-violet-500/18 text-violet-200 border-violet-400/50',
  },
};

export interface ArabicLetterItem {
  index: number;
  letter: string;
  name: string;
  soundHint: string;
  makhrajKu: string;
  makhrajRegion: MakhrajRegionId;
  tajweedTraitsKu: string[];
  isHeavy: boolean;
  joinsNext: boolean;
  exampleWord: string;
  exampleSurah: string;
  initialSample: string;
  medialSample: string;
  finalSample: string;
  syllableKu: string;
}

export const ARABIC_LETTERS: ArabicLetterItem[] = [
  {
    index: 1,
    letter: 'أ',
    name: 'ئەلف',
    soundHint: 'ئە / ئی / ئو',
    makhrajKu: 'هەمزە ژ بنێ گەروویێ خوارێ، و ئەلفا مەدێ ژ ڤالاهیا دەڤی',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['ب هێز و ڕوون (جهر و شدة)', 'نەرم (ترقيق)'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'أَحَدٌ',
    exampleSurah: 'الإخلاص',
    initialSample: 'أَحَدٌ',
    medialSample: 'يَأْكُلُ',
    finalSample: 'نَبَأٌ',
    syllableKu: 'ئـ',
  },
  {
    index: 2,
    letter: 'ب',
    name: 'با',
    soundHint: 'بە / بی / بو',
    makhrajKu: 'ژ گرتنا هەردو لێڤان پێکڤە',
    makhrajRegion: 'shafatan',
    tajweedTraitsKu: ['قەلقەلە (قطب جد)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'بِسۡمِ',
    exampleSurah: 'الفاتحة',
    initialSample: 'بِسۡمِ',
    medialSample: 'نَعْبُدُ',
    finalSample: 'كَسَبَ',
    syllableKu: 'ب',
  },
  {
    index: 3,
    letter: 'ت',
    name: 'تا',
    soundHint: 'تە / تی / تو',
    makhrajKu: 'سەرێ زمانی ل بنیێ ددانێن سەری',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['هەمس (با دگەل دەردکەڤیت)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'تَبَّتْ',
    exampleSurah: 'المسد',
    initialSample: 'تَبَّتْ',
    medialSample: 'يَتْلُو',
    finalSample: 'بَيْتٍ',
    syllableKu: 'ت',
  },
  {
    index: 4,
    letter: 'ث',
    name: 'ثا',
    soundHint: 'ثە / ثی / ثو (زمان د ناڤ ددانان دا)',
    makhrajKu: 'سەرێ زمانی د ناڤبەرا ددانێن سەری و خوارێ',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['پیتا د ناڤ ددانان (لثوية)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'ثُمَّ',
    exampleSurah: 'التكاثر',
    initialSample: 'ثُمَّ',
    medialSample: 'كَثِيرًا',
    finalSample: 'بَعَثَ',
    syllableKu: 'ث',
  },
  {
    index: 5,
    letter: 'ج',
    name: 'جیم',
    soundHint: 'جە / جی / جو',
    makhrajKu: 'ناڤەڕاستا زمانی دگەل مەڵاشۆکا سەری',
    makhrajRegion: 'wasat_lisan',
    tajweedTraitsKu: ['قەلقەلە (قطب جد)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'جَنَّةٍ',
    exampleSurah: 'القدر',
    initialSample: 'جَنَّةٍ',
    medialSample: 'يَجْعَلْ',
    finalSample: 'حَجَّ',
    syllableKu: 'ج',
  },
  {
    index: 6,
    letter: 'ح',
    name: 'حا',
    soundHint: 'حە / حی / حو (پاقژ ژ گەروویێ)',
    makhrajKu: 'ژ ناڤەڕاستا گەروویێ (بێ خشەخش)',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['پاقژ ژ گەروویێ', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'حَامِيَةٌ',
    exampleSurah: 'القارعة',
    initialSample: 'حَامِيَةٌ',
    medialSample: 'يَحْسَبُ',
    finalSample: 'فَسَبِّحْ',
    syllableKu: 'ح',
  },
  {
    index: 7,
    letter: 'خ',
    name: 'خا',
    soundHint: 'خە / خی / خو (قەڵەو)',
    makhrajKu: 'ژ سەریێ گەروویێ (نێزیکی دەڤی)',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['قەڵەو (خص ضغط قظ)', 'ژ گەروویێ سەری'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'خَلَقَ',
    exampleSurah: 'العلق',
    initialSample: 'خَلَقَ',
    medialSample: 'يَخْشَىٰ',
    finalSample: 'نَنْسَخْ',
    syllableKu: 'خ',
  },
  {
    index: 8,
    letter: 'د',
    name: 'دال',
    soundHint: 'دە / دی / دو',
    makhrajKu: 'سەرێ زمانی ل بنیێ ددانێن سەری',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['قەلقەلە (قطب جد)', 'نەرم'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'دِينِ',
    exampleSurah: 'الفاتحة',
    initialSample: 'دِينِ',
    medialSample: 'يَدْعُ',
    finalSample: 'أَحَدٌ',
    syllableKu: 'د',
  },
  {
    index: 9,
    letter: 'ذ',
    name: 'ذال',
    soundHint: 'ذە / ذی / ذو (زمان د ناڤ ددانان دا)',
    makhrajKu: 'سەرێ زمانی د ناڤبەرا ددانێن سەری و خوارێ',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['پیتا د ناڤ ددانان (لثوية)', 'نەرم'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'ذِكْرَ',
    exampleSurah: 'الشرح',
    initialSample: 'ذِكْرَ',
    medialSample: 'يَذْكُرُ',
    finalSample: 'أَخَذَ',
    syllableKu: 'ذ',
  },
  {
    index: 10,
    letter: 'ر',
    name: 'را',
    soundHint: 'ڕە / ری / ڕو',
    makhrajKu: 'سەرێ زمانی ل ئەزمانێ ددانێن سەری',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['د فەتحە و زەممێ دا قەڵەوە', 'د کەسرێ دا نەرمە'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'رَبِّ',
    exampleSurah: 'الفاتحة',
    initialSample: 'رَبِّ',
    medialSample: 'مَرْيَمَ',
    finalSample: 'شَرِّ',
    syllableKu: 'ڕ',
  },
  {
    index: 11,
    letter: 'ز',
    name: 'زای',
    soundHint: 'زە / زی / زو',
    makhrajKu: 'سەرێ زمانی دگەل ددانێن خوارێ',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['فیتە (صفير)', 'نەرم'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'زُلْزِلَتِ',
    exampleSurah: 'الزلزلة',
    initialSample: 'زُلْزِلَتِ',
    medialSample: 'يَزِيدُ',
    finalSample: 'عَزِيزٌ',
    syllableKu: 'ز',
  },
  {
    index: 12,
    letter: 'س',
    name: 'سین',
    soundHint: 'سە / سی / سو',
    makhrajKu: 'سەرێ زمانی دگەل ددانێن خوارێ (فیتە)',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['فیتە (صفير)', 'هەمس و نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'سَلَامٌ',
    exampleSurah: 'القدر',
    initialSample: 'سَلَامٌ',
    medialSample: 'بِسۡمِ',
    finalSample: 'عَبَسَ',
    syllableKu: 'س',
  },
  {
    index: 13,
    letter: 'ش',
    name: 'شین',
    soundHint: 'شە / شی / شو',
    makhrajKu: 'ناڤەڕاستا زمانی دگەل مەڵاشۆکا سەری',
    makhrajRegion: 'wasat_lisan',
    tajweedTraitsKu: ['بەڵاڤبوونا بای (تفشّي)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'شَرِّ',
    exampleSurah: 'الفلق',
    initialSample: 'شَرِّ',
    medialSample: 'يَشْهَدُ',
    finalSample: 'قُرَيْشٍ',
    syllableKu: 'ش',
  },
  {
    index: 14,
    letter: 'ص',
    name: 'صاد',
    soundHint: 'صە / صی / صو (قەڵەو)',
    makhrajKu: 'سەرێ زمانی دگەل ددانێن خوارێ ب قەڵەوی',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'فیتە (صفير)'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'صَمَدُ',
    exampleSurah: 'الإخلاص',
    initialSample: 'صَمَدُ',
    medialSample: 'نَصْرُ',
    finalSample: 'نَقْصٍ',
    syllableKu: 'ص',
  },
  {
    index: 15,
    letter: 'ض',
    name: 'ضاد',
    soundHint: 'ضە / ضی / ضو (قەڵەو)',
    makhrajKu: 'تەنشتێ زمانی ل گەل ددانێن کورسی یێن سەری',
    makhrajRegion: 'wasat_lisan',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'درێژبوونا مەخرەجی'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'ضَالِّينَ',
    exampleSurah: 'الفاتحة',
    initialSample: 'ضُحَىٰ',
    medialSample: 'يَضْرِبُ',
    finalSample: 'بَعْضٍ',
    syllableKu: 'ض',
  },
  {
    index: 16,
    letter: 'ط',
    name: 'طا',
    soundHint: 'طە / طی / طو (قەڵەو)',
    makhrajKu: 'سەرێ زمانی ل بنیێ ددانێن سەری ب قەڵەوی',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'قەلقەلە (قطب جد)'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'طَيْرًا',
    exampleSurah: 'الفيل',
    initialSample: 'طَيْرًا',
    medialSample: 'يَطْغَىٰ',
    finalSample: 'مُحِيطٌ',
    syllableKu: 'ط',
  },
  {
    index: 17,
    letter: 'ظ',
    name: 'ظا',
    soundHint: 'ظە / ظی / ظو (قەڵەو د ناڤ ددانان دا)',
    makhrajKu: 'سەرێ زمانی د ناڤ ددانان دا ب قەڵەوی',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'پیتا د ناڤ ددانان'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'ظَلَمَ',
    exampleSurah: 'الكهف',
    initialSample: 'ظَلَمَ',
    medialSample: 'يَنْظُرُ',
    finalSample: 'حَفِظَ',
    syllableKu: 'ظ',
  },
  {
    index: 18,
    letter: 'ع',
    name: 'عەین',
    soundHint: 'عە / عی / عو (ژ ناڤەڕاستا گەروویێ)',
    makhrajKu: 'ژ ناڤەڕاستا گەروویێ ب ڕوونی',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['ناڤەڕاستا گەروویێ', 'نەرم (ترقيق)'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'عَلَقٍ',
    exampleSurah: 'العلق',
    initialSample: 'عَلَقٍ',
    medialSample: 'نَعْبُدُ',
    finalSample: 'جَمَعَ',
    syllableKu: 'ع',
  },
  {
    index: 19,
    letter: 'غ',
    name: 'غەین',
    soundHint: 'غە / غی / غو (قەڵەو)',
    makhrajKu: 'ژ سەریێ گەروویێ ب نەرمی و قەڵەوی',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'گەروویێ سەری'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'غَيْرِ',
    exampleSurah: 'الفاتحة',
    initialSample: 'غَيْرِ',
    medialSample: 'يَغْفِرُ',
    finalSample: 'بَلَغَ',
    syllableKu: 'غ',
  },
  {
    index: 20,
    letter: 'ف',
    name: 'فا',
    soundHint: 'فە / فی / فو',
    makhrajKu: 'ناڤا لێڤا خوارێ دگەل سەرێ ددانێن سەری',
    makhrajRegion: 'shafatan',
    tajweedTraitsKu: ['هەمس (با دگەل دچیت)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'فَلَقِ',
    exampleSurah: 'الفلق',
    initialSample: 'فَلَقِ',
    medialSample: 'يَفْعَلُ',
    finalSample: 'صَيْفِ',
    syllableKu: 'ف',
  },
  {
    index: 21,
    letter: 'ق',
    name: 'قاف',
    soundHint: 'قە / قی / قو (قەڵەو)',
    makhrajKu: 'پشتا زمانی دگەل مەڵاشۆکا نەرم (قەڵەو)',
    makhrajRegion: 'aqsa_lisan',
    tajweedTraitsKu: ['قەڵەو (تفخيم)', 'قەلقەلە (قطب جد)'],
    isHeavy: true,
    joinsNext: true,
    exampleWord: 'قُلْ',
    exampleSurah: 'الإخلاص',
    initialSample: 'قُلْ',
    medialSample: 'يَقْرَأُ',
    finalSample: 'فَلَقِ',
    syllableKu: 'ق',
  },
  {
    index: 22,
    letter: 'ك',
    name: 'کاف',
    soundHint: 'کە / کی / کو',
    makhrajKu: 'پشتا زمانی دگەل مەڵاشۆکا ڕەق و نەرم',
    makhrajRegion: 'aqsa_lisan',
    tajweedTraitsKu: ['هەمس (ب تایبەتی د سوکوونێ دا)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'كَوْثَرَ',
    exampleSurah: 'الكوثر',
    initialSample: 'كَوْثَرَ',
    medialSample: 'يَكْتُبُ',
    finalSample: 'مَالِكِ',
    syllableKu: 'ک',
  },
  {
    index: 23,
    letter: 'ل',
    name: 'لام',
    soundHint: 'لە / لی / لو',
    makhrajKu: 'لێڤێ زمانی دگەل پێشیا مەڵاشۆکا سەری',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['نەرم (ترقيق)', 'ب تنێ ل ناڤێ اللّٰه دقەڵەویت'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'لَيْلَةِ',
    exampleSurah: 'القدر',
    initialSample: 'لَيْلَةِ',
    medialSample: 'خَلَقَ',
    finalSample: 'قُلْ',
    syllableKu: 'ل',
  },
  {
    index: 24,
    letter: 'م',
    name: 'میم',
    soundHint: 'مە / می / مو',
    makhrajKu: 'ژ لێڤان دگەل غوننەیا دفنێ',
    makhrajRegion: 'shafatan',
    tajweedTraitsKu: ['غوننە ژ دفنێ (الخيشوم)', 'لێڤان'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'مَالِكِ',
    exampleSurah: 'الفاتحة',
    initialSample: 'مَالِكِ',
    medialSample: 'الْحَمْدُ',
    finalSample: 'رَحِيمِ',
    syllableKu: 'م',
  },
  {
    index: 25,
    letter: 'ن',
    name: 'نوون',
    soundHint: 'نە / نی / نو',
    makhrajKu: 'سەرێ زمانی دگەل غوننەیا دفنێ',
    makhrajRegion: 'taraf_lisan',
    tajweedTraitsKu: ['غوننە ژ دفنێ (الخيشوم)', 'نەرم'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'نَاسِ',
    exampleSurah: 'الناس',
    initialSample: 'نَصْرُ',
    medialSample: 'جَنَّةٍ',
    finalSample: 'دِينِ',
    syllableKu: 'ن',
  },
  {
    index: 26,
    letter: 'ه',
    name: 'ها',
    soundHint: 'هە / هی / هو',
    makhrajKu: 'ژ قووڵاهیا گەروویێ خوارێ',
    makhrajRegion: 'halq',
    tajweedTraitsKu: ['گەروویێ خوارێ', 'نەرم و بهێن'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'هُوَ',
    exampleSurah: 'الإخلاص',
    initialSample: 'هُوَ',
    medialSample: 'يَهْدِي',
    finalSample: 'اللَّهِ',
    syllableKu: 'ه',
  },
  {
    index: 27,
    letter: 'و',
    name: 'واو',
    soundHint: 'وە / وی / وو',
    makhrajKu: 'ژ خڕکرنا هەردو لێڤان بێ گرتن',
    makhrajRegion: 'shafatan',
    tajweedTraitsKu: ['خڕکرنا لێڤان', 'پیتا مەد و لینێ'],
    isHeavy: false,
    joinsNext: false,
    exampleWord: 'وَالْعَصْرِ',
    exampleSurah: 'العصر',
    initialSample: 'وَالْعَصْرِ',
    medialSample: 'كَوْثَرَ',
    finalSample: 'يَتْلُو',
    syllableKu: 'و',
  },
  {
    index: 28,
    letter: 'ي',
    name: 'یا',
    soundHint: 'یە / یی / یو',
    makhrajKu: 'ناڤەڕاستا زمانی دگەل مەڵاشۆکێ',
    makhrajRegion: 'wasat_lisan',
    tajweedTraitsKu: ['ناڤەڕاستا زمانی', 'پیتا مەد و لینێ'],
    isHeavy: false,
    joinsNext: true,
    exampleWord: 'يَوْمِ',
    exampleSurah: 'الفاتحة',
    initialSample: 'يَوْمِ',
    medialSample: 'رَحِيمِ',
    finalSample: 'فِي',
    syllableKu: 'ی',
  },
];

export const HARAKAT_META: Array<{
  id: HarakatMode;
  label: string;
  shortLabel: string;
  descKu: string;
}> = [
  { id: 'plain', label: 'ناڤێ پیتێ (ب)', shortLabel: 'سادە', descKu: 'ناڤێ سەرەکیێ پیتێ' },
  { id: 'fatha', label: 'فەتحە (بَ)', shortLabel: 'فەتحە ـَ', descKu: 'دەڤی دڤەکەت بەرەڤ سەری (ـە)' },
  { id: 'kasra', label: 'کەسرە (بِ)', shortLabel: 'کەسرە ـِ', descKu: 'دەنگ بەرەڤ خوارێ دچیت (ـی)' },
  { id: 'damma', label: 'زەممە (بُ)', shortLabel: 'زەممە ـُ', descKu: 'لێڤ خڕ دبنەڤە (ـو)' },
  { id: 'sukun', label: 'سوکوون (أَبْ)', shortLabel: 'سوکوون ـْ', descKu: 'پیتێ ل سەر جهێ وێ رادگریت' },
  { id: 'shadda', label: 'شەددە (أَبَّ)', shortLabel: 'شەددە ـّ', descKu: 'پیتێ د شدینیت و دوو جاران دهێتە خاندن' },
  { id: 'tanwin', label: 'تەنوین (بًا)', shortLabel: 'تەنوین ـً', descKu: 'دەنگێ نوونەکا سڤک ل دوماهیێ' },
  { id: 'madd', label: 'مەد (بَا)', shortLabel: 'مەد ا', descKu: 'دەنگ دوو حرەکەتان دهێتە کێشان' },
];

export function formatLetterWithHarakat(letter: string, mode: HarakatMode): string {
  if (mode === 'fatha') return `${letter}\u064E`;
  if (mode === 'kasra') return letter === 'أ' ? 'إِ' : `${letter}\u0650`;
  if (mode === 'damma') return `${letter}\u064F`;
  if (mode === 'sukun') return letter === 'أ' ? 'بَأ\u06E1' : `أَ${letter}\u06E1`;
  if (mode === 'shadda') return letter === 'أ' ? 'بَأَّ' : `أَ${letter}\u0651\u064E`;
  if (mode === 'tanwin') return letter === 'أ' ? 'أً' : `${letter}\u064B\u0627`;
  if (mode === 'madd') return letter === 'أ' ? 'آ' : `${letter}\u064E\u0627`;
  return letter;
}

export function getHarakatPhoneticKu(item: ArabicLetterItem, mode: HarakatMode): string {
  const base = item.syllableKu;
  if (mode === 'plain') return item.name;
  if (mode === 'fatha') return item.letter === 'أ' ? 'ئە' : `${base}ە`;
  if (mode === 'kasra') return item.letter === 'أ' ? 'ئی' : `${base}ی`;
  if (mode === 'damma') return item.letter === 'أ' ? 'ئو' : `${base}و`;
  if (mode === 'sukun') return item.letter === 'أ' ? 'بەئـ' : `ئە${base}`;
  if (mode === 'shadda') return item.letter === 'أ' ? 'بەئئە' : `ئە${base}${base}ە`;
  if (mode === 'tanwin') return item.letter === 'أ' ? 'ئەن' : `${base}ەن`;
  if (mode === 'madd') return item.letter === 'أ' ? 'ئاا' : `${base}اا`;
  return item.name;
}

export function getLetterAudioUrl(letterIndex1Based: number, mode: HarakatMode): string {
  const padded = String(letterIndex1Based).padStart(2, '0');
  if (mode === 'plain') {
    return `/audio/letters/${padded}.mp3?v=2`;
  }
  return `/audio/harakat/${padded}_${mode}.mp3?v=2`;
}

export function getExampleWordAudioUrl(letterIndex1Based: number): string {
  const padded = String(letterIndex1Based).padStart(2, '0');
  return `/audio/examples/${padded}.mp3?v=2`;
}

function hAudio(letter: string, mode: HarakatMode): string {
  const found = ARABIC_LETTERS.find((l) => l.letter === letter);
  const idx = found ? found.index : 1;
  return getLetterAudioUrl(idx, mode);
}

export interface QaidaSyllable {
  text: string;
  hintKu: string;
  audioUrl: string;
}

export interface QaidaWordLessonItem {
  id: string;
  wordAr: string;
  meaningKu: string;
  surahRef: string;
  audioUrl: string;
  syllables: QaidaSyllable[];
}

export interface QaidaLessonGroup {
  id: 'fatha_words' | 'mixed_harakat' | 'sukun_madd' | 'shadda_tanwin';
  titleKu: string;
  subtitleKu: string;
  words: QaidaWordLessonItem[];
}

export const QAIDA_LESSONS: QaidaLessonGroup[] = [
  {
    id: 'fatha_words',
    titleKu: 'قۆناغا ١ · پەیڤێن ب فەتحە',
    subtitleKu: 'هەر سێ پیت ب دەنگێ فەتحێ (ـە) پێکڤە گرێبدە',
    words: [
      {
        id: 'kataba',
        wordAr: 'كَتَبَ',
        meaningKu: 'نڤێسی',
        surahRef: 'القرآن',
        audioUrl: '/audio/qaida/kataba.mp3',
        syllables: [
          { text: 'كَ', hintKu: 'کە', audioUrl: hAudio('ك', 'fatha') },
          { text: 'تَ', hintKu: 'تە', audioUrl: hAudio('ت', 'fatha') },
          { text: 'بَ', hintKu: 'بە', audioUrl: hAudio('ب', 'fatha') },
        ],
      },
      {
        id: 'khalaqa',
        wordAr: 'خَلَقَ',
        meaningKu: 'ئافراند',
        surahRef: 'العلق',
        audioUrl: '/audio/qaida/khalaqa.mp3',
        syllables: [
          { text: 'خَ', hintKu: 'خە', audioUrl: hAudio('خ', 'fatha') },
          { text: 'لَ', hintKu: 'لە', audioUrl: hAudio('ل', 'fatha') },
          { text: 'قَ', hintKu: 'قە', audioUrl: hAudio('ق', 'fatha') },
        ],
      },
      {
        id: 'dhahaba',
        wordAr: 'ذَهَبَ',
        meaningKu: 'چوو',
        surahRef: 'البقرة',
        audioUrl: '/audio/qaida/dhahaba.mp3',
        syllables: [
          { text: 'ذَ', hintKu: 'ذە', audioUrl: hAudio('ذ', 'fatha') },
          { text: 'هَ', hintKu: 'هە', audioUrl: hAudio('ه', 'fatha') },
          { text: 'بَ', hintKu: 'بە', audioUrl: hAudio('ب', 'fatha') },
        ],
      },
      {
        id: 'sajada',
        wordAr: 'سَجَدَ',
        meaningKu: 'سوجدە بر',
        surahRef: 'الأعراف',
        audioUrl: '/audio/qaida/sajada.mp3',
        syllables: [
          { text: 'سَ', hintKu: 'سە', audioUrl: hAudio('س', 'fatha') },
          { text: 'جَ', hintKu: 'جە', audioUrl: hAudio('ج', 'fatha') },
          { text: 'دَ', hintKu: 'دە', audioUrl: hAudio('د', 'fatha') },
        ],
      },
      {
        id: 'qaraa',
        wordAr: 'قَرَأَ',
        meaningKu: 'خواند',
        surahRef: 'العلق',
        audioUrl: '/audio/qaida/qaraa.mp3',
        syllables: [
          { text: 'قَ', hintKu: 'قە', audioUrl: hAudio('ق', 'fatha') },
          { text: 'رَ', hintKu: 'ڕە', audioUrl: hAudio('ر', 'fatha') },
          { text: 'أَ', hintKu: 'ئە', audioUrl: hAudio('أ', 'fatha') },
        ],
      },
      {
        id: 'nazala',
        wordAr: 'نَزَلَ',
        meaningKu: 'هاتە خوارێ',
        surahRef: 'الشعراء',
        audioUrl: '/audio/qaida/nazala.mp3',
        syllables: [
          { text: 'نَ', hintKu: 'نە', audioUrl: hAudio('ن', 'fatha') },
          { text: 'زَ', hintKu: 'زە', audioUrl: hAudio('ز', 'fatha') },
          { text: 'لَ', hintKu: 'لە', audioUrl: hAudio('ل', 'fatha') },
        ],
      },
    ],
  },
  {
    id: 'mixed_harakat',
    titleKu: 'قۆناغا ٢ · فەتحە، کەسرە و زەممە',
    subtitleKu: 'جیاوازیا دەنگێ هەرسێ حەرەکەتان د ناڤ ئێک پەیڤێ دا',
    words: [
      {
        id: 'hamida',
        wordAr: 'حَمِدَ',
        meaningKu: 'سوپاسی کر',
        surahRef: 'الحمد',
        audioUrl: '/audio/qaida/hamida.mp3',
        syllables: [
          { text: 'حَ', hintKu: 'حە', audioUrl: hAudio('ح', 'fatha') },
          { text: 'مِ', hintKu: 'می', audioUrl: hAudio('م', 'kasra') },
          { text: 'دَ', hintKu: 'دە', audioUrl: hAudio('د', 'fatha') },
        ],
      },
      {
        id: 'amila',
        wordAr: 'عَمِلَ',
        meaningKu: 'کار کر',
        surahRef: 'الزلزلة',
        audioUrl: '/audio/qaida/amila.mp3',
        syllables: [
          { text: 'عَ', hintKu: 'عە', audioUrl: hAudio('ع', 'fatha') },
          { text: 'مِ', hintKu: 'می', audioUrl: hAudio('م', 'kasra') },
          { text: 'لَ', hintKu: 'لە', audioUrl: hAudio('ل', 'fatha') },
        ],
      },
      {
        id: 'kutiba',
        wordAr: 'كُتِبَ',
        meaningKu: 'هاتە نڤێسین',
        surahRef: 'البقرة',
        audioUrl: '/audio/qaida/kutiba.mp3',
        syllables: [
          { text: 'كُ', hintKu: 'کو', audioUrl: hAudio('ك', 'damma') },
          { text: 'تِ', hintKu: 'تی', audioUrl: hAudio('ت', 'kasra') },
          { text: 'بَ', hintKu: 'بە', audioUrl: hAudio('ب', 'fatha') },
        ],
      },
      {
        id: 'ruziqa',
        wordAr: 'رُزِقَ',
        meaningKu: 'ڕزق پێ هاتە دان',
        surahRef: 'البقرة',
        audioUrl: '/audio/qaida/ruziqa.mp3',
        syllables: [
          { text: 'رُ', hintKu: 'ڕو', audioUrl: hAudio('ر', 'damma') },
          { text: 'زِ', hintKu: 'زی', audioUrl: hAudio('ز', 'kasra') },
          { text: 'قَ', hintKu: 'قە', audioUrl: hAudio('ق', 'fatha') },
        ],
      },
      {
        id: 'khuliqa',
        wordAr: 'خُلِقَ',
        meaningKu: 'هاتە ئافراندن',
        surahRef: 'الطارق',
        audioUrl: '/audio/qaida/khuliqa.mp3',
        syllables: [
          { text: 'خُ', hintKu: 'خو', audioUrl: hAudio('خ', 'damma') },
          { text: 'لِ', hintKu: 'لی', audioUrl: hAudio('ل', 'kasra') },
          { text: 'قَ', hintKu: 'قە', audioUrl: hAudio('ق', 'fatha') },
        ],
      },
      {
        id: 'shahida',
        wordAr: 'شَهِدَ',
        meaningKu: 'شەهدە دا',
        surahRef: 'آل عمران',
        audioUrl: '/audio/qaida/shahida.mp3',
        syllables: [
          { text: 'شَ', hintKu: 'شە', audioUrl: hAudio('ش', 'fatha') },
          { text: 'هِ', hintKu: 'هی', audioUrl: hAudio('ه', 'kasra') },
          { text: 'دَ', hintKu: 'دە', audioUrl: hAudio('د', 'fatha') },
        ],
      },
    ],
  },
  {
    id: 'sukun_madd',
    titleKu: 'قۆناغا ٣ · سوکوون و مەد',
    subtitleKu: 'راوەستان ل سەر پیتا سوکوون (ـْ) و کێشانا مەدێ',
    words: [
      {
        id: 'bismi',
        wordAr: 'بِسۡمِ',
        meaningKu: 'ب ناڤێ',
        surahRef: 'الفاتحة',
        audioUrl: '/audio/qaida/bismi.mp3',
        syllables: [
          { text: 'بِسۡ', hintKu: 'بیس', audioUrl: '/audio/qaida/syl_bis.mp3' },
          { text: 'مِ', hintKu: 'می', audioUrl: hAudio('م', 'kasra') },
        ],
      },
      {
        id: 'qul',
        wordAr: 'قُلْ',
        meaningKu: 'بێژە',
        surahRef: 'الإخلاص',
        audioUrl: '/audio/qaida/qul.mp3',
        syllables: [
          { text: 'قُ', hintKu: 'قو', audioUrl: hAudio('ق', 'damma') },
          { text: 'قُلْ', hintKu: 'قول', audioUrl: '/audio/qaida/qul.mp3' },
        ],
      },
      {
        id: 'yadu',
        wordAr: 'يَدْعُ',
        meaningKu: 'دخوازیت',
        surahRef: 'العلق',
        audioUrl: '/audio/qaida/yadu.mp3',
        syllables: [
          { text: 'يَدْ', hintKu: 'یەد (قەلقەلە)', audioUrl: '/audio/qaida/syl_yad.mp3' },
          { text: 'عُ', hintKu: 'عو', audioUrl: hAudio('ع', 'damma') },
        ],
      },
      {
        id: 'salamun',
        wordAr: 'سَلَامٌ',
        meaningKu: 'ئاشتی و سڵاڤ',
        surahRef: 'القدر',
        audioUrl: '/audio/qaida/salamun.mp3',
        syllables: [
          { text: 'سَ', hintKu: 'سە', audioUrl: hAudio('س', 'fatha') },
          { text: 'لَا', hintKu: 'لاا (مەد)', audioUrl: hAudio('ل', 'madd') },
          { text: 'مٌ', hintKu: 'مون', audioUrl: '/audio/qaida/syl_mun.mp3' },
        ],
      },
      {
        id: 'maliki',
        wordAr: 'مَالِكِ',
        meaningKu: 'خودانێ',
        surahRef: 'الفاتحة',
        audioUrl: '/audio/qaida/maliki.mp3',
        syllables: [
          { text: 'مَا', hintKu: 'ماا (مەد)', audioUrl: hAudio('م', 'madd') },
          { text: 'لِ', hintKu: 'لی', audioUrl: hAudio('ل', 'kasra') },
          { text: 'كِ', hintKu: 'کی', audioUrl: hAudio('ك', 'kasra') },
        ],
      },
      {
        id: 'nurun',
        wordAr: 'نُورٌ',
        meaningKu: 'ڕۆناهی',
        surahRef: 'النور',
        audioUrl: '/audio/qaida/nurun.mp3',
        syllables: [
          { text: 'نُو', hintKu: 'نوو (مەد)', audioUrl: '/audio/qaida/syl_nuu.mp3' },
          { text: 'رٌ', hintKu: 'ڕون', audioUrl: '/audio/qaida/syl_run.mp3' },
        ],
      },
    ],
  },
  {
    id: 'shadda_tanwin',
    titleKu: 'قۆناغا ٤ · شەددە و تەنوین',
    subtitleKu: 'دوو جاران خاندنا پیتێ (ـّ) و دەنگێ تەنوینێ',
    words: [
      {
        id: 'rabbi',
        wordAr: 'رَبِّ',
        meaningKu: 'خودانێ من',
        surahRef: 'الفاتحة',
        audioUrl: '/audio/qaida/rabbi.mp3',
        syllables: [
          { text: 'رَبْ', hintKu: 'ڕەبـ', audioUrl: '/audio/qaida/syl_rab.mp3' },
          { text: 'بِ', hintKu: 'بی', audioUrl: hAudio('ب', 'kasra') },
        ],
      },
      {
        id: 'tabbat',
        wordAr: 'تَبَّتْ',
        meaningKu: 'شکەست',
        surahRef: 'المسد',
        audioUrl: '/audio/qaida/tabbat.mp3',
        syllables: [
          { text: 'تَبْ', hintKu: 'تەبـ', audioUrl: '/audio/qaida/syl_tab.mp3' },
          { text: 'بَتْ', hintKu: 'بەت', audioUrl: '/audio/qaida/syl_bat.mp3' },
        ],
      },
      {
        id: 'thumma',
        wordAr: 'ثُمَّ',
        meaningKu: 'پاشی',
        surahRef: 'التكاثر',
        audioUrl: '/audio/qaida/thumma.mp3',
        syllables: [
          { text: 'ثُمْ', hintKu: 'ثوم', audioUrl: '/audio/qaida/syl_thum.mp3' },
          { text: 'مَ', hintKu: 'مە', audioUrl: hAudio('م', 'fatha') },
        ],
      },
      {
        id: 'ahadun',
        wordAr: 'أَحَدٌ',
        meaningKu: 'ئێک و تاقانە',
        surahRef: 'الإخلاص',
        audioUrl: '/audio/qaida/ahadun.mp3',
        syllables: [
          { text: 'أَ', hintKu: 'ئە', audioUrl: hAudio('أ', 'fatha') },
          { text: 'حَ', hintKu: 'حە', audioUrl: hAudio('ح', 'fatha') },
          { text: 'دٌ', hintKu: 'دون', audioUrl: '/audio/qaida/syl_dun.mp3' },
        ],
      },
      {
        id: 'haqqan',
        wordAr: 'حَقًّا',
        meaningKu: 'ب ڕاستی',
        surahRef: 'الأنفال',
        audioUrl: '/audio/qaida/haqqan.mp3',
        syllables: [
          { text: 'حَقْ', hintKu: 'حەقـ', audioUrl: '/audio/qaida/syl_haq.mp3' },
          { text: 'قًا', hintKu: 'قەن', audioUrl: '/audio/qaida/syl_qan.mp3' },
        ],
      },
      {
        id: 'jannatin',
        wordAr: 'جَنَّةٍ',
        meaningKu: 'بەحەشت',
        surahRef: 'القدر',
        audioUrl: '/audio/qaida/jannatin.mp3',
        syllables: [
          { text: 'جَنْ', hintKu: 'جەن', audioUrl: '/audio/qaida/syl_jan.mp3' },
          { text: 'نَ', hintKu: 'نە', audioUrl: hAudio('ن', 'fatha') },
          { text: 'تٍ', hintKu: 'تین', audioUrl: '/audio/qaida/syl_tin.mp3' },
        ],
      },
    ],
  },
];

export interface KidsDuaItem {
  id: string;
  titleKu: string;
  occasionKu: string;
  reciterKu: string;
  arabic: string;
  meaningKu: string;
}

export const KIDS_DUAS: KidsDuaItem[] = [
  {
    id: 'before_eat',
    titleKu: 'بەری خارن و ڤەخارنێ',
    occasionKu: 'ب دەستێ ڕاستێ بێژە:',
    reciterKu: 'ب دەنگێ سروشتیێ مرۆڤی',
    arabic: 'بِسۡمِ اللَّهِ',
    meaningKu: 'ب ناڤێ خودێ (دەست ب خارنێ دکەم).',
  },
  {
    id: 'after_eat',
    titleKu: 'پشتی خارنێ',
    occasionKu: 'سوپاسییا خودێ بکە:',
    reciterKu: 'حەمەد الدریهم (حصن المسلم)',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا، وَرَزَقَنِيهِ، مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    meaningKu: 'سوپاس بۆ وی خودایێ ئەڤ خارنە دایە من و ب ڕزقێ من کری، بێ هێز و شیانا من.',
  },
  {
    id: 'parents',
    titleKu: 'دوعا بۆ دایک و بابان',
    occasionKu: 'د هەر نڤێژەکێ دا بخوینە:',
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'وَقُل رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    meaningKu: 'بێژە: خودایێ من، دلۆڤانیێ پێ ببە هەر وەکی وان ب بچووکی ئەز خودان کریم.',
  },
  {
    id: 'knowledge',
    titleKu: 'دوعا زانین و زیرەکیێ',
    occasionKu: 'بەری خاندنا قوتابخانێ و قورئانێ:',
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    meaningKu: 'خودایێ من، زانین و تێگەهشتنا من زێدە بکە.',
  },
  {
    id: 'sleep',
    titleKu: 'بەری نڤستنێ',
    occasionKu: 'دەمێ دچیە سەر جهێ نڤستنێ:',
    reciterKu: 'حەمەد الدریهم (حصن المسلم)',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    meaningKu: 'خودایێ من، ب ناڤێ تە دمرم (دنڤم) و ب ناڤێ تە ساخ دبمەڤە.',
  },
  {
    id: 'wake_up',
    titleKu: 'ل دەمێ هشیاربوونێ',
    occasionKu: 'هەر سپێدێ دەمێ ژ خەو ڕادبی:',
    reciterKu: 'حەمەد الدریهم (حصن المسلم)',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    meaningKu: 'سوپاس بۆ وی خودایێ ئەم ساخ کرینەڤە پشتی مراندنا مە (خەوێ) و زڤڕین بۆ لایێ وی یە.',
  },
  {
    id: 'leave_home',
    titleKu: 'دەمێ دەرکەفتنێ ژ مالێ',
    occasionKu: 'بۆ پاراستنێ د ڕێکێ دا:',
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'بِسۡمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    meaningKu: 'ب ناڤێ خودێ، من پشت ب خودێ گەرم کر، چ هێز و شیان نینن ژبلی ب خودێ.',
  },
  {
    id: 'enter_home',
    titleKu: 'دەمێ چوونا ناڤ مالێ',
    occasionKu: 'ب گرنژین و سڵاڤ ڤە بچە ژوور:',
    reciterKu: 'حەمەد الدریهم (حصن المسلم)',
    arabic: 'بِسۡمِ اللَّهِ وَلَجْنَا، وَبِسۡمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا',
    meaningKu: 'ب ناڤێ خودێ چووینە ژوور، و ب ناڤێ خودێ دەرکەفتین، و مە پشت ب خودایێ خۆ گەرم کر.',
  },
  {
    id: 'riding',
    titleKu: 'ل دەمێ سواربوونا ترۆمبێلێ',
    occasionKu: 'دەمێ ب سەفەر یان بۆ قوتابخانێ دچی:',
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ',
    meaningKu: 'پاکی بۆ وی خودایێ ئەڤە بۆ مە ڕام کری و مە ب خۆ شیانێن وێ نەبوون.',
  },
  {
    id: 'greeting',
    titleKu: 'سڵاڤا موسلمانان',
    occasionKu: 'ل گەل دایک، باب، مامۆستا و هەڤاڵان:',
    reciterKu: 'ب دەنگێ سروشتیێ مرۆڤی',
    arabic: 'السَّلَامُ عَلَيْكُمْ',
    meaningKu: 'ئاشتی و سەلامەتییا خودێ ل سەر هەوە بیت.',
  },
];

export type QuizCategory = 'all' | 'quran' | 'prophets' | 'worship';

export interface KidsQuizQuestion {
  id: number;
  category: Exclude<QuizCategory, 'all'>;
  questionKu: string;
  arabicSnippet?: string;
  options: string[];
  correctIndex: number;
  explanationKu: string;
}

export const KIDS_QUIZ: KidsQuizQuestion[] = [
  {
    id: 1,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتا پیرۆز د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    options: ['سوورەتا الناس', 'سوورەتا الإخلاص', 'سوورەتا الفلق'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! ئەڤە ئایەتا ئێکێ یا سوورەتا الإخلاصە کو خێرا وێ وەک سێیەکا قورئانێ یە.',
  },
  {
    id: 2,
    category: 'quran',
    questionKu: 'کورتترین سوورەت د هەمی قورئانا پیرۆز دا کیژکە؟',
    options: ['سوورەتا الكوثر', 'سوورەتا العصر', 'سوورەتا الفاتحة'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! سوورەتا الكوثر ب تنێ ٣ ئایەتن و کورتترین سوورەتا قورئانێ یە.',
  },
  {
    id: 3,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    options: ['سوورەتا النصر', 'سوورەتا التين', 'سوورەتا الفاتحة'],
    correctIndex: 2,
    explanationKu: 'زۆر جوانە! ئەڤە د سوورەتا الفاتحة دایە کو د هەر ڕکاتەکا نڤێژێ دا دهێتە خاندن.',
  },
  {
    id: 4,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە بەحسا کیژ شەڤا پیرۆز دکەت؟',
    arabicSnippet: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ',
    options: ['شەڤا ئەینیێ', 'شەڤا قەدرێ (القدر)', 'ڕۆژا جەژنێ'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! شەڤا قەدرێ ژ هزار هەیڤان ب خێرترە.',
  },
  {
    id: 5,
    category: 'worship',
    questionKu: 'پێغەمبەرێ مە ﷺ د بەری هەر کارەکی دا چ دگۆت؟',
    options: ['پاشان', 'سڵاڤ', 'بِسۡمِ اللَّهِ'],
    correctIndex: 2,
    explanationKu: 'بژیت! ب گۆتنا بِسۡمِ اللَّهِ خودێ بەرەکەتێ دئێخیتە کارێ مە.',
  },
  {
    id: 6,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    options: ['سوورەتا الناس', 'سوورەتا قريش', 'سوورەتا الفلق'],
    correctIndex: 0,
    explanationKu: 'ڕاستە! سوورەتا الناس دویماهی سوورەتا قورئانا پیرۆزە (١١٤).',
  },
  {
    id: 7,
    category: 'quran',
    questionKu: 'هەژمارا هەمی جوزئێن قورئانا پیرۆز چەندە؟',
    options: ['٣٠ جوزئـ', '٦٠ جوزئـ', '١٠ جوزئـ'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! قورئان ژ ٣٠ جوزئان و ١١٤ سوورەتان پێکدهێت.',
  },
  {
    id: 8,
    category: 'quran',
    questionKu: 'کیژ حەرەکەت دەنگێ (ئە / َ) ددەتە پیتێ؟',
    options: ['زەممە (ـُ)', 'کەسرە (ـِ)', 'فەتحە (ـَ)'],
    correctIndex: 2,
    explanationKu: 'ئافەرین! فەتحە ل سەر پیتێ دهێت و دەنگێ (ـە / ا) ددەت.',
  },
  {
    id: 9,
    category: 'worship',
    questionKu: 'هژمارا نڤێژێن فەرز د هەر ڕۆژەکێ دا چەندن؟',
    options: ['٧ نڤێژ', '٥ نڤێژ', '٣ نڤێژ'],
    correctIndex: 1,
    explanationKu: 'زۆر ڕاستە! سپێدە، نیڤڕۆ، ئێڤار، مەغرەب، عەیشا.',
  },
  {
    id: 10,
    category: 'quran',
    questionKu: 'سوورەتا «الفيل» بەحسا کیژ گیانەوەری دکەت کو خودێ کەعبە پێ پاراست؟',
    options: ['کۆتر', 'هەسپ', 'فیل (الأصحاب الفيل)'],
    correctIndex: 2,
    explanationKu: 'ئافەرین پاڵەوان! سوورەتا الفيل بەحسا پاراستنا کەعبا پیرۆز دکەت.',
  },
  {
    id: 11,
    category: 'quran',
    questionKu: 'ئێکەم ئایەتا قورئانێ یا هاتیە خوارێ بۆ پێغەمبەری ﷺ کیژ بوو؟',
    arabicSnippet: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    options: ['سوورەتا العصر', 'سوورەتا العلق', 'سوورەتا الفاتحة'],
    correctIndex: 1,
    explanationKu: 'زۆر باشە! ئێکەم پەیڤا هاتییە خوارێ (اقْرَأْ - بخوینە) بوو د سوورەتا العلق دا.',
  },
  {
    id: 12,
    category: 'quran',
    questionKu: 'درێژترین سوورەتا قورئانا پیرۆز کیژکە؟',
    options: ['سوورەتا النساء', 'سوورەتا آل عمران', 'سوورەتا البقرة'],
    correctIndex: 2,
    explanationKu: 'بژیت! سوورەتا البقرة ٢٨٦ ئایەتن و درێژترین سوورەتا قورئانێ یە.',
  },
  {
    id: 13,
    category: 'quran',
    questionKu: 'پێغەمبەری ﷺ کیژ سوورەت ب «دایکا قورئانێ» (أم القرآن) ناڤ کریە؟',
    options: ['سوورەتا الفاتحة', 'سوورەتا الملك', 'سوورەتا يس'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! سوورەتا الفاتحة کلیلا قورئانێ و دایکا کتێبێ یە.',
  },
  {
    id: 14,
    category: 'quran',
    questionKu: 'کیژ سوورەت بێی «بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ» دەست پێدکەت؟',
    options: ['سوورەتا التوبة', 'سوورەتا الكهف', 'سوورەتا الأنفال'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! سوورەتا التوبة ب تنێ بێ بسملة دەست پێدکەت.',
  },
  {
    id: 15,
    category: 'quran',
    questionKu: 'د کیژ سوورەتێ دا دوو جاران «بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ» هاتییە؟',
    options: ['سوورەتا يوسف', 'سوورەتا المائدة', 'سوورەتا النمل'],
    correctIndex: 2,
    explanationKu: 'زیرەکە! جارەکێ ل دەستپێکا سوورەتێ و جارەکێ د ناما سولەیمانی (ع.س) دا ل ئایەتا ٣٠.',
  },
  {
    id: 16,
    category: 'quran',
    questionKu: 'خێرا خاندنا ئایەتێ «آية الكرسي» پشتی هەر نڤێژەکا فەرز چییە؟',
    arabicSnippet: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    options: ['ب تنێ ١ خێر هەیە', 'چ تشت ڕێگریێ ل چوونا بەحەشتێ ناکەت ژبلی مرنێ', 'تەنێ بۆ ڕەمەزانێ یە'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! آية الكرسي مەزنترین ئایەتا قورئانێ یە (البقرة: ٢٥٥).',
  },
  {
    id: 17,
    category: 'quran',
    questionKu: 'ڕۆژا ئەینیێ خاندنا کیژ سوورەتێ نور و ڕۆناهیێ ددەتە د ناڤبەرا دوو ئەینیان؟',
    options: ['سوورەتا العاديات', 'سوورەتا الكهف', 'سوورەتا القدر'],
    correctIndex: 1,
    explanationKu: 'دەستخۆش! سوورەتا الكهف سوننەتە ل ڕۆژا ئەینیێ بهێتە خاندن.',
  },
  {
    id: 18,
    category: 'quran',
    questionKu: 'کیژ حەرەکەت دەنگێ (ئو / ُ) ددەتە پیتا عەرەبی؟',
    options: ['فەتحە (ـَ)', 'زەممە (ـُ)', 'کەسرە (ـِ)'],
    correctIndex: 1,
    explanationKu: 'ڕاستە! زەممە ل سەر پیتێ وەک واوەکا بچووک دهێت.',
  },
  {
    id: 19,
    category: 'quran',
    questionKu: 'قورئانا پیرۆز ژ چەند سوورەتان پێکدهێت؟',
    options: ['١١٤ سوورەت', '١٠٠ سوورەت', '٩٩ سوورەت'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! ژ الفاتحة (١) هەتا الناس (١١٤).',
  },
  {
    id: 20,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ',
    options: ['سوورەتا التكاثر', 'سوورەتا العصر', 'سوورەتا الهمزة'],
    correctIndex: 1,
    explanationKu: 'زۆر باشە! سوورەتا العصر بەحسا قیمەتێ دەمی و ئیمان و کارێ چاک دکەت.',
  },
  {
    id: 21,
    category: 'quran',
    questionKu: 'سوورەتێن «المُعَوِّذَتَيْن» بۆ پاراستنێ کیژ دوو سوورەتن؟',
    options: ['الضحى و الشرح', 'الكوثر و الماعون', 'الفلق و الناس'],
    correctIndex: 2,
    explanationKu: 'دەستخۆش! الفلق و الناس سپێدێ و ئێڤاریان و بەری نڤستنێ دهێنە خاندن.',
  },
  {
    id: 22,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ',
    options: ['سوورەتا الملك', 'سوورەتا الرحمن', 'سوورەتا الواقعة'],
    correctIndex: 1,
    explanationKu: 'بژیت! ئەڤ ئایەتە ٣١ جاران د سوورەتا الرحمن دا هاتییە بۆ بیرئینانا نیعمەتێن خودێ.',
  },
  {
    id: 23,
    category: 'quran',
    questionKu: 'هەر کەسێ پیتەکێ ژ قورئانێ بخوینیت چەند خێر بۆ وی دهێنە نڤیسین؟',
    options: ['٢ خێر', '٥ خێر', '١٠ خێر'],
    correctIndex: 2,
    explanationKu: 'ئافەرین! هەر پیتەک خێرەکە و هەر خێرەک ب دەهـ بەرامبەرە.',
  },
  {
    id: 24,
    category: 'prophets',
    questionKu: 'دویماهی پێغەمبەرێ خودێ یێ هاتییە شاندن بۆ هەمی مرۆڤایەتیێ کێ یە؟',
    options: ['پێغەمبەر عیسا (ع.س)', 'پێغەمبەر موحەممەد ﷺ', 'پێغەمبەر مووسا (ع.س)'],
    correctIndex: 1,
    explanationKu: 'اللهم صل على محمد ﷺ! ئەو خاتەم و دویماهییا هەمی پێغەمبەرانە.',
  },
  {
    id: 25,
    category: 'prophets',
    questionKu: 'پێغەمبەر موحەممەد ﷺ ل کیژ باژێڕێ پیرۆز ژدایک بوو؟',
    options: ['مەککەیا پیرۆز', 'مەدینە', 'قودس'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! پێغەمبەر ﷺ ل سالا ٥٧١ ز (سالا فیلی) ل مەککێ ژدایک بوو.',
  },
  {
    id: 26,
    category: 'prophets',
    questionKu: 'ناڤێ باب و دایکا پێغەمبەرێ مە ﷺ چ بوو؟',
    options: ['ئەبوبەکر و عائیشە', 'ئیبراهیم و سارە', 'عەبدوللا و ئامینە'],
    correctIndex: 2,
    explanationKu: 'ئافەرین! عەبدوللایێ کوڕێ عەبدولموتەلیبی و ئامینا کچا وەهبی.',
  },
  {
    id: 27,
    category: 'prophets',
    questionKu: 'کیژ فریشتە وەحی و قورئانا پیرۆز ژ لایێ خودێ ڤە دئینا بۆ پێغەمبەری ﷺ؟',
    options: ['میکائیل (ع.س)', 'ئیسرافیل (ع.س)', 'جبریل (ع.س)'],
    correctIndex: 2,
    explanationKu: 'زۆر ڕاستە! جبریل (الروح الأمین) قورئان گەهاندە دڵێ پێغەمبەری ﷺ.',
  },
  {
    id: 28,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەری پاپۆڕا مەزن دروست کر بۆ پاراستنا باوەرداران ژ تۆفانێ؟',
    options: ['پێغەمبەر نووح (ع.س)', 'پێغەمبەر داوود (ع.س)', 'پێغەمبەر سولەیمان (ع.س)'],
    correctIndex: 0,
    explanationKu: 'بژیت! پاپۆڕا نووح پێغەمبەری ل سەر چیایێ جودی سەکنى.',
  },
  {
    id: 29,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەر خودێ ژ زکێ نەهەنگی (ماسیێ مەزن) دەرخست و ڕزگار کر؟',
    options: ['پێغەمبەر یوونس (ع.س)', 'پێغەمبەر ئەیووب (ع.س)', 'پێغەمبەر یوسف (ع.س)'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! د زکێ ماسی دا گۆت: لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ.',
  },
  {
    id: 30,
    category: 'prophets',
    questionKu: 'پێغەمبەر ئیبراهیم و کوڕێ وی ئیسماعیل (ع.س) چ ئاڤا کرن؟',
    options: ['مەسجیدا نەبەوی', 'قەسرێ سەلەمان', 'کەعبا پیرۆز (بیت الله)'],
    correctIndex: 2,
    explanationKu: 'زۆر جوانە! وان بناغێ کەعبا پیرۆز ل مەککێ بلند کر.',
  },
  {
    id: 31,
    category: 'prophets',
    questionKu: 'د هەوارا ئەشکەفتا سەورێ دا دەمێ کۆچێ بۆ مەدینێ کێ دگەل پێغەمبەری ﷺ بوو؟',
    options: ['عەلیێ کوڕێ ئەبوتالبی (ر.ض)', 'عومەرێ کوڕێ خەتابی (ر.ض)', 'ئەبوبەکرێ سدیق (ر.ض)'],
    correctIndex: 2,
    explanationKu: 'دەستخۆش! قورئان بەحسا وێ دکەت: إِذْ يَقُولُ لِصَاحِبِهِ لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا.',
  },
  {
    id: 32,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەر خودێ فێری ئاخفتنێ دگەل بالندە و مێریان کربوو؟',
    options: ['پێغەمبەر هوود (ع.س)', 'پێغەمبەر زەکەریا (ع.س)', 'پێغەمبەر سولەیمان (ع.س)'],
    correctIndex: 2,
    explanationKu: 'ئافەرین! پێغەمبەر سولەیمان (ع.س) سوپاسیا خودێ دکر ل سەر وێ نیعمەتێ.',
  },
  {
    id: 33,
    category: 'prophets',
    questionKu: 'لەقەبێ پێغەمبەرێ مە ﷺ بەری هاتنا ئیسلامێ ل ناڤ خەلکێ مەککێ چ بوو؟',
    options: ['الصادق الأمين (ڕاستگۆیێ ئەمین)', 'شاعیر', 'بازرگان'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! هەمی خەلکی ئەمانەتێن خۆ ل دەڤ وی ددانان.',
  },
  {
    id: 34,
    category: 'prophets',
    questionKu: 'ناڤێ کچا خۆشتڤی یا پێغەمبەری ﷺ کو دایکا حەسەن و حوسەینی بوو کێ بوو؟',
    options: ['فاتیمە (ر.ض)', 'ئاسیا', 'سارە'],
    correctIndex: 0,
    explanationKu: 'بژیت! سەییدە فاتیمەیا زەهرا (خودێ ژێ ڕازی بیت).',
  },
  {
    id: 35,
    category: 'worship',
    questionKu: 'ستوینێن ئیسلامێ (أركان الإسلام) چەندن؟',
    options: ['٣ ستوین', '٦ ستوین', '٥ ستوین'],
    correctIndex: 2,
    explanationKu: 'شەهادەت، نڤێژ، زەکات، ڕۆژیا ڕەمەزانێ، حەجا مالا خودێ.',
  },
  {
    id: 36,
    category: 'worship',
    questionKu: 'بەری دەستپێکرنا نڤێژێ پێدڤییە مرۆڤێ موسلمان چ بکەت؟',
    options: ['بخەو بچیت', 'دەستنڤێژێ (الوضوء) بگریت', 'ب تنێ دەستێ خۆ بشۆت'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! پاقژی و دەستنڤێژ کلیلا قەبوولبوونا نڤێژێ یە.',
  },
  {
    id: 37,
    category: 'worship',
    questionKu: 'دەمێ موسلمان نڤێژێ دکەن ڕویێ خۆ ددەنە کیژ ئالی؟',
    options: ['ئالیێ کەعبا پیرۆز (قیبلە)', 'هەر ئالیەکی', 'ئالیێ باکووری'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! کەعبا پیرۆز ل مەککێ قیبلەیا هەمی موسلمانانە.',
  },
  {
    id: 38,
    category: 'worship',
    questionKu: 'ل کیژ هەیڤا پیرۆز موسلمان ژ سپێدێ هەتا مەغرەبێ ب ڕۆژی دبن؟',
    options: ['هەیڤا ڕەمەزانێ', 'هەیڤا شەعبانێ', 'هەیڤا موحەرەمێ'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! قورئان ژی د هەیڤا ڕەمەزانێ دا هاتییە خوارێ.',
  },
  {
    id: 39,
    category: 'worship',
    questionKu: 'ل دەمێ پشمینێ (العطاس) موسلمان چ دبێژیت و یێ بەرامبەر چ بەرسڤێ ددەت؟',
    options: ['الْحَمْدُ لِلَّهِ — يَرْحَمُكَ اللَّهُ', 'ب تنێ سڵاڤ', 'بێدەنگ دمینیت'],
    correctIndex: 0,
    explanationKu: 'جوانە! یێ دپشمیت دبێژیت الحمد لله، و هەڤالێ وی دبێژیت يرحمك الله.',
  },
  {
    id: 40,
    category: 'worship',
    questionKu: 'بۆ خارن و ڤەخارن و سڵاڤکرنێ پێدڤییە زارۆک کیژ دەستێ خۆ بکاربینیت؟',
    options: ['دەستێ چەپێ', 'دەستێ ڕاستێ', 'کەیفا خۆ'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! پێغەمبەری ﷺ هەردەم ب دەستێ ڕاستێ خارن و ڤەخارن دکر.',
  },
  {
    id: 41,
    category: 'worship',
    questionKu: 'ئەگەر تە گوهـ ل سڵاڤا «السَّلَامُ عَلَيْكُمْ» بوو، باشترین بەرسڤ چییە؟',
    options: ['وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ', 'ب تنێ هێلو', 'بێ دەنگی'],
    correctIndex: 0,
    explanationKu: 'زۆر باشە! سڵاڤکرن حەزژێکرن و ئاشتیێ د ناڤبەرا موسلمانان دا زێدە دکەت.',
  },
  {
    id: 42,
    category: 'worship',
    questionKu: 'دەمێ گوهلێبوونا بانگێ نڤێژێ چ پێدڤییە بکەین؟',
    options: ['تەنێ بچینە دەرڤە', 'وەک بانگدەری پەیڤان دووبارە بکەین و پاشی دوعایا بانگی بێژین', 'دەنگێ تەلەفۆنێ بلند بکەین'],
    correctIndex: 1,
    explanationKu: 'ئافەرین! ل پەیڤا (حي على الصلاة/الفلاح) ژی دبێژین (لا حول ولا قوة إلا بالله).',
  },
  {
    id: 43,
    category: 'worship',
    questionKu: 'باشترین کار پشتی باوەریا ب خودێ بۆ چوونا بەحەشتێ د ڕەفتارێن مالێ دا کیژکە؟',
    options: ['شەڕکرن دگەل خوشک و برایان', 'گوهداریکرن و خزمەتکرنا دایک و بابان', 'تووڕەبوون'],
    correctIndex: 1,
    explanationKu: 'زۆر ڕاستە! بەحەشت ل بن پێیێن دایکێن هەوەیە و خودێ فەرمانا قەنجیێ دگەل دایک و بابان کریە.',
  },
  {
    id: 44,
    category: 'worship',
    questionKu: 'د هەر ئێک ژ پێنج نڤێژان دا کیژ نڤێژ ب تنێ ٢ ڕکاتە؟',
    options: ['نڤێژا نیڤڕۆیێ', 'نڤێژا سپێدێ (الفجر)', 'نڤێژا مەغرەبێ'],
    correctIndex: 1,
    explanationKu: 'دەستخۆش! سپێدە ٢ ڕکاتە، مەغرەب ٣ ڕکاتە، نیڤڕۆ و ئێڤار و عەیشا ٤ ڕکاتن.',
  },
  {
    id: 45,
    category: 'worship',
    questionKu: 'کەسێ پێغەمبەری ﷺ د شەڤ و ڕۆژێ دا د خەما هەمی موسلمانان دا بوو و دوعا بۆ دکرن؛ ناڤێ وی چییە؟',
    options: ['ئەبرەهە', 'قاروون', 'موحەممەد ڕەسولوللا ﷺ'],
    correctIndex: 2,
    explanationKu: 'اللهم صل وسلم على نبينا محمد ﷺ! ئەو دلۆڤانییا خودێ یە بۆ هەمی جیهانێ.',
  },
];
