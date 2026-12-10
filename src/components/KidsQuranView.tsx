import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Baby,
  BookOpen,
  Check,
  CheckCircle2,
  Heart,
  Pause,
  PenTool,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { SURAHS } from '../data/surahs';
import { AyahData, WordToken } from '../types/quran';
import {
  fetchMushafPageWords,
  fetchSurahWithTranslations,
  getAudioUrl,
  toArabicIndicNumber,
} from '../services/quranApi';

export interface KidsQuranViewProps {
  playingGlobalAyah: number | null;
  isAudioPlaying: boolean;
  onPlayQueue: (ayahs: AyahData[], startIndex: number) => void;
  onTogglePlayPause: () => void;
}

type AcademyTab = 'surahs' | 'alphabet' | 'kids_duas' | 'quiz';
type SurahFilter = 'all' | 'easy' | 'medium' | 'memorized';
type HarakatMode = 'plain' | 'fatha' | 'kasra' | 'damma';

interface ArabicLetterItem {
  letter: string;
  name: string;
  soundHint: string;
  exampleWord: string;
  exampleSurah: string;
}

const ARABIC_LETTERS: ArabicLetterItem[] = [
  { letter: 'أ', name: 'ئەلف', soundHint: 'ئە / ئا', exampleWord: 'أَحَدٌ', exampleSurah: 'الإخلاص' },
  { letter: 'ب', name: 'با', soundHint: 'بە / بی / بو', exampleWord: 'بِسْمِ', exampleSurah: 'الفاتحة' },
  { letter: 'ت', name: 'تا', soundHint: 'تە / تی / تو', exampleWord: 'تَبَّتْ', exampleSurah: 'المسد' },
  { letter: 'ث', name: 'ثا', soundHint: 'سە (زمان د ناڤ ددانان دا)', exampleWord: 'ثُمَّ', exampleSurah: 'التكاثر' },
  { letter: 'ج', name: 'جیم', soundHint: 'جە / جی / جو', exampleWord: 'جَنَّةٍ', exampleSurah: 'القدر' },
  { letter: 'ح', name: 'حا', soundHint: 'حە (ژ گەریێ)', exampleWord: 'حَامِيَةٌ', exampleSurah: 'القارعة' },
  { letter: 'خ', name: 'خا', soundHint: 'خە / خی / خو', exampleWord: 'خَلَقَ', exampleSurah: 'العلق' },
  { letter: 'د', name: 'دال', soundHint: 'دە / دی / دو', exampleWord: 'دِينِ', exampleSurah: 'الفاتحة' },
  { letter: 'ذ', name: 'ذال', soundHint: 'زە (زمان د ناڤ ددانان دا)', exampleWord: 'ذِكْرَ', exampleSurah: 'الشرح' },
  { letter: 'ر', name: 'را', soundHint: 'ڕە / ڕی / ڕو', exampleWord: 'رَبِّ', exampleSurah: 'الفاتحة' },
  { letter: 'ز', name: 'زای', soundHint: 'زە / زی / زو', exampleWord: 'زُلْزِلَتِ', exampleSurah: 'الزلزلة' },
  { letter: 'س', name: 'سین', soundHint: 'سە / سی / سو', exampleWord: 'سَلَامٌ', exampleSurah: 'القدر' },
  { letter: 'ش', name: 'شین', soundHint: 'شە / شی / شو', exampleWord: 'شَرِّ', exampleSurah: 'الفلق' },
  { letter: 'ص', name: 'صاد', soundHint: 'سە (قەڵەو)', exampleWord: 'صَمَدُ', exampleSurah: 'الإخلاص' },
  { letter: 'ض', name: 'ضاد', soundHint: 'دە (قەڵەو)', exampleWord: 'ضَالِّينَ', exampleSurah: 'الفاتحة' },
  { letter: 'ط', name: 'طا', soundHint: 'تە (قەڵەو)', exampleWord: 'طَيْرًا', exampleSurah: 'الفيل' },
  { letter: 'ظ', name: 'ظا', soundHint: 'زە (قەڵەو)', exampleWord: 'ظَلَمَ', exampleSurah: 'قورئان' },
  { letter: 'ع', name: 'عەین', soundHint: 'عە (ژ گەریێ)', exampleWord: 'عَلَقٍ', exampleSurah: 'العلق' },
  { letter: 'غ', name: 'غەین', soundHint: 'غە / غی / غو', exampleWord: 'غَيْرِ', exampleSurah: 'الفاتحة' },
  { letter: 'ف', name: 'فا', soundHint: 'فە / فی / فو', exampleWord: 'فَلَقِ', exampleSurah: 'الفلق' },
  { letter: 'ق', name: 'قاف', soundHint: 'قە (قەڵەو)', exampleWord: 'قُلْ', exampleSurah: 'الإخلاص' },
  { letter: 'ك', name: 'کاف', soundHint: 'کە / کی / کو', exampleWord: 'كَوْثَرَ', exampleSurah: 'الكوثر' },
  { letter: 'ل', name: 'لام', soundHint: 'لە / لی / لو', exampleWord: 'لَيْلَةِ', exampleSurah: 'القدر' },
  { letter: 'م', name: 'میم', soundHint: 'مە / می / مو', exampleWord: 'مَالِكِ', exampleSurah: 'الفاتحة' },
  { letter: 'ن', name: 'نوون', soundHint: 'نە / نی / نو', exampleWord: 'نَاسِ', exampleSurah: 'الناس' },
  { letter: 'ه', name: 'ها', soundHint: 'هە / هی / هو', exampleWord: 'هُوَ', exampleSurah: 'الإخلاص' },
  { letter: 'و', name: 'واو', soundHint: 'وە / وی / وو', exampleWord: 'وَالْعَصْرِ', exampleSurah: 'العصر' },
  { letter: 'ي', name: 'یا', soundHint: 'یە / یی / یو', exampleWord: 'يَوْمِ', exampleSurah: 'الفاتحة' },
];

interface KidsDuaItem {
  id: string;
  titleKu: string;
  occasionKu: string;
  reciterKu: string;
  arabic: string;
  meaningKu: string;
}

const KIDS_DUAS: KidsDuaItem[] = [
  {
    id: 'before_eat',
    titleKu: 'بەری خارن و ڤەخارنێ',
    occasionKu: 'ب دەستێ ڕاستێ بێژە:',
    reciterKu: 'ب دەنگێ سروشتیێ مرۆڤی',
    arabic: 'بِسْمِ اللَّهِ',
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
    occasionKu: 'بەری خواندنا قوتابخانێ و قورئانێ:',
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
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    meaningKu: 'سوپاس بۆ وی خودایێ ئەم ساخ کرینەڤە پشتی مراندنا مە (خەوێ) و زڤڕین بۆ لایێ وی یە.',
  },
  {
    id: 'leave_home',
    titleKu: 'دەمێ دەرکەفتنێ ژ مالێ',
    occasionKu: 'بۆ پاراستنێ د ڕێکێ دا:',
    reciterKu: 'مشاری ڕاشد العفاسی',
    arabic: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    meaningKu: 'ب ناڤێ خودێ، من پشت ب خودێ گەرم کر، چ هێز و شیان نینن ژبلی ب خودێ.',
  },
  {
    id: 'enter_home',
    titleKu: 'دەمێ چوونا ناڤ مالێ',
    occasionKu: 'ب گرنژین و سڵاڤ ڤە بچە ژوور:',
    reciterKu: 'حەمەد الدریهم (حصن المسلم)',
    arabic: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا',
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

type QuizCategory = 'all' | 'quran' | 'prophets' | 'worship';

interface KidsQuizQuestion {
  id: number;
  category: Exclude<QuizCategory, 'all'>;
  questionKu: string;
  arabicSnippet?: string;
  options: string[];
  correctIndex: number;
  explanationKu: string;
}

const KIDS_QUIZ: KidsQuizQuestion[] = [
  {
    id: 1,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتا پیرۆز د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    options: ['سوورەتا الإخلاص', 'سوورەتا الفلق', 'سوورەتا الناس'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! ئەڤە ئایەتا ئێکێ یا سوورەتا الإخلاصە کو خێرا وێ وەک سێیەکا قورئانێ یە.',
  },
  {
    id: 2,
    category: 'quran',
    questionKu: 'کورتترین سوورەت د هەمی قورئانا پیرۆز دا کیژکە؟',
    options: ['سوورەتا الفاتحة', 'سوورەتا الكوثر', 'سوورەتا العصر'],
    correctIndex: 1,
    explanationKu: 'دەستخۆش! سوورەتا الكوثر ب تنێ ٣ ئایەتن و کورتترین سوورەتا قورئانێ یە.',
  },
  {
    id: 3,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    options: ['سوورەتا النصر', 'سوورەتا الفاتحة', 'سوورەتا التين'],
    correctIndex: 1,
    explanationKu: 'زۆر جوانە! ئەڤە د سوورەتا الفاتحة دایە کو د هەر ڕکاتەکا نڤێژێ دا دهێتە خواندن.',
  },
  {
    id: 4,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە بەحسا کیژ شەڤا پیرۆز دکەت؟',
    arabicSnippet: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ',
    options: ['شەڤا قەدرێ (القدر)', 'شەڤا ئەینیێ', 'ڕۆژا جەژنێ'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! شەڤا قەدرێ ژ هزار هەیڤان ب خێرترە.',
  },
  {
    id: 5,
    category: 'worship',
    questionKu: 'پێغەمبەرێ مە ﷺ د بەری هەر کارەکی دا چ دگۆت؟',
    options: ['بِسْمِ اللَّهِ', 'سڵاڤ', 'پاشان'],
    correctIndex: 0,
    explanationKu: 'بژیت! ب گۆتنا بِسْمِ اللَّهِ خودێ بەرەکەتێ دئێخیتە کارێ مە.',
  },
  {
    id: 6,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    options: ['سوورەتا الفلق', 'سوورەتا الناس', 'سوورەتا قريش'],
    correctIndex: 1,
    explanationKu: 'ڕاستە! سوورەتا الناس دویماهی سوورەتا قورئانا پیرۆزە (١١٤).',
  },
  {
    id: 7,
    category: 'quran',
    questionKu: 'هەژمارا هەمی جوزئێن قورئانا پیرۆز چەندە؟',
    options: ['١٠ جوزئـ', '٣٠ جوزئـ', '٦٠ جوزئـ'],
    correctIndex: 1,
    explanationKu: 'دەستخۆش! قورئان ژ ٣٠ جوزئان و ١١٤ سوورەتان پێکدهێت.',
  },
  {
    id: 8,
    category: 'quran',
    questionKu: 'کیژ حەرەکەت دەنگێ (ئە / َ) ددەتە پیتێ؟',
    options: ['فەتحە (ـَ)', 'کەسرە (ـِ)', 'زەممە (ـُ)'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! فەتحە ل سەر پیتێ دهێت و دەنگێ (ـە / ا) ددەت.',
  },
  {
    id: 9,
    category: 'worship',
    questionKu: 'هژمارا نڤێژێن فەرز د هەر ڕۆژەکێ دا چەندن؟',
    options: ['٣ نڤێژ', '٥ نڤێژ', '٧ نڤێژ'],
    correctIndex: 1,
    explanationKu: 'زۆر ڕاستە! سپێدە، نیڤڕۆ، ئێڤار، مەغرەب، عیشا.',
  },
  {
    id: 10,
    category: 'quran',
    questionKu: 'سوورەتا «الفيل» بەحسا کیژ گیانەوەری دکەت کو خودێ کەعبە پێ پاراست؟',
    options: ['فیل (الأصحاب الفيل)', 'هەسپ', 'کۆتر'],
    correctIndex: 0,
    explanationKu: 'ئافەرین پاڵەوان! سوورەتا الفيل بەحسا پاراستنا کەعبا پیرۆز دکەت.',
  },
  {
    id: 11,
    category: 'quran',
    questionKu: 'ئێکەم ئایەتا قورئانێ یا هاتیە خوارێ بۆ پێغەمبەری ﷺ کیژ بوو؟',
    arabicSnippet: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    options: ['سوورەتا العلق', 'سوورەتا الفاتحة', 'سوورەتا العصر'],
    correctIndex: 0,
    explanationKu: 'زۆر باشە! ئێکەم پەیڤا هاتییە خوارێ (اقْرَأْ - بخوینە) بوو د سوورەتا العلق دا.',
  },
  {
    id: 12,
    category: 'quran',
    questionKu: 'درێژترین سوورەتا قورئانا پیرۆز کیژکە؟',
    options: ['سوورەتا البقرة', 'سوورەتا آل عمران', 'سوورەتا النساء'],
    correctIndex: 0,
    explanationKu: 'بژیت! سوورەتا البقرة ٢٨٦ ئایەتن و درێژترین سوورەتا قورئانێ یە.',
  },
  {
    id: 13,
    category: 'quran',
    questionKu: 'پێغەمبەری ﷺ کیژ سوورەت ب «دایکا قورئانێ» (أم القرآن) ناڤ کریە؟',
    options: ['سوورەتا الفاتحة', 'سوورەتا يس', 'سوورەتا الملك'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! سوورەتا الفاتحة کلیلا قورئانێ و دایکا کتێبێ یە.',
  },
  {
    id: 14,
    category: 'quran',
    questionKu: 'کیژ سوورەت بێی «بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ» دەست پێدکەت؟',
    options: ['سوورەتا التوبة', 'سوورەتا الأنفال', 'سوورەتا الكهف'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! سوورەتا التوبة ب تنێ بێ بسملة دەست پێدکەت.',
  },
  {
    id: 15,
    category: 'quran',
    questionKu: 'د کیژ سوورەتێ دا دوو جاران «بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ» هاتییە؟',
    options: ['سوورەتا النمل', 'سوورەتا المائدة', 'سوورەتا يوسف'],
    correctIndex: 0,
    explanationKu: 'زیرەکە! جارەکێ ل دەستپێکا سوورەتێ و جارەکێ د ناما سولەیمانی (ع.س) دا ل ئایەتا ٣٠.',
  },
  {
    id: 16,
    category: 'quran',
    questionKu: 'خێرا خواندنا ئایەتێ «آية الكرسي» پشتی هەر نڤێژەکا فەرز چییە؟',
    arabicSnippet: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    options: ['چ تشت ڕێگریێ ل چوونا بەحەشتێ ناکەت ژبلی مرنێ', 'ب تنێ ١ خێر هەیە', 'تەنێ بۆ ڕەمەزانێ یە'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! آية الكرسي مەزنترین ئایەتا قورئانێ یە (البقرة: ٢٥٥).',
  },
  {
    id: 17,
    category: 'quran',
    questionKu: 'ڕۆژا ئەینیێ خواندنا کیژ سوورەتێ نور و ڕۆناهیێ ددەتە د ناڤبەرا دوو ئەینیان؟',
    options: ['سوورەتا الكهف', 'سوورەتا القدر', 'سوورەتا العاديات'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! سوورەتا الكهف سوننەتە ل ڕۆژا ئەینیێ بهێتە خواندن.',
  },
  {
    id: 18,
    category: 'quran',
    questionKu: 'کیژ حەرەکەت دەنگێ (ئو / ُ) ددەتە پیتا عەرەبی؟',
    options: ['زەممە (ـُ)', 'فەتحە (ـَ)', 'کەسرە (ـِ)'],
    correctIndex: 0,
    explanationKu: 'ڕاستە! زەممە ل سەر پیتێ وەک واوەکا بچووک دهێت.',
  },
  {
    id: 19,
    category: 'quran',
    questionKu: 'قورئانا پیرۆز ژ چەند سوورەتان پێکدهێت؟',
    options: ['١٠٠ سوورەت', '١١٤ سوورەت', '٩٩ سوورەت'],
    correctIndex: 1,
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
    options: ['الفلق و الناس', 'الكوثر و الماعون', 'الضحى و الشرح'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! الفلق و الناس سپێدێ و ئێڤاریان و بەری نڤستنێ دهێنە خواندن.',
  },
  {
    id: 22,
    category: 'quran',
    questionKu: 'ئەڤ ئایەتە د کیژ سوورەتێ دایە؟',
    arabicSnippet: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ',
    options: ['سوورەتا الرحمن', 'سوورەتا الواقعة', 'سوورەتا الملك'],
    correctIndex: 0,
    explanationKu: 'بژیت! ئەڤ ئایەتە ٣١ جاران د سوورەتا الرحمن دا هاتییە بۆ بیرئینانا نیعمەتێن خودێ.',
  },
  {
    id: 23,
    category: 'quran',
    questionKu: 'هەر کەسێ پیتەکێ ژ قورئانێ بخوینیت چەند خێر بۆ وی دهێنە نڤیسین؟',
    options: ['١٠ خێر', '٢ خێر', '٥ خێر'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! هەر پیتەک خێرەکە و هەر خێرەک ب دەهـ بەرامبەرە.',
  },
  {
    id: 24,
    category: 'prophets',
    questionKu: 'دویماهی پێغەمبەرێ خودێ یێ هاتییە شاندن بۆ هەمی مرۆڤایەتیێ کێ یە؟',
    options: ['پێغەمبەر موحەممەد ﷺ', 'پێغەمبەر عیسا (ع.س)', 'پێغەمبەر مووسا (ع.س)'],
    correctIndex: 0,
    explanationKu: 'اللهم صل على محمد ﷺ! ئەو خاتەم و دویماهییا هەمی پێغەمبەرانە.',
  },
  {
    id: 25,
    category: 'prophets',
    questionKu: 'پێغەمبەر موحەممەد ﷺ ل کیژ باژێڕێ پیرۆز ژدایک بوو؟',
    options: ['مەککەیا پیرۆز', 'قودس', 'مەدینە'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! پێغەمبەر ﷺ ل سالا ٥٧١ ز (سالا فیلی) ل مەککێ ژدایک بوو.',
  },
  {
    id: 26,
    category: 'prophets',
    questionKu: 'ناڤێ باب و دایکا پێغەمبەرێ مە ﷺ چ بوو؟',
    options: ['عەبدوللا و ئامینە', 'ئەبوبەکر و عائیشە', 'ئیبراهیم و سارە'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! عەبدوللایێ کوڕێ عەبدولموتەلیبی و ئامینا کچا وەهبی.',
  },
  {
    id: 27,
    category: 'prophets',
    questionKu: 'کیژ فریشتە وەحی و قورئانا پیرۆز ژ لایێ خودێ ڤە دئینا بۆ پێغەمبەری ﷺ؟',
    options: ['جبریل (ع.س)', 'میکائیل (ع.س)', 'ئیسرافیل (ع.س)'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! جبریل (الروح الأمین) قورئان گەهاندە دڵێ پێغەمبەری ﷺ.',
  },
  {
    id: 28,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەری پاپۆڕا مەزن دروست کر بۆ پاراستنا باوەرداران ژ تۆفانێ؟',
    options: ['پێغەمبەر نووح (ع.س)', 'پێغەمبەر سولەیمان (ع.س)', 'پێغەمبەر داوود (ع.س)'],
    correctIndex: 0,
    explanationKu: 'بژیت! پاپۆڕا نووح پێغەمبەری ل سەر چیایێ جودی سەکنى.',
  },
  {
    id: 29,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەر خودێ ژ زکێ نەهەنگی (ماسیێ مەزن) دەرخست و ڕزگار کر؟',
    options: ['پێغەمبەر یوونس (ع.س)', 'پێغەمبەر یوسف (ع.س)', 'پێغەمبەر ئەیووب (ع.س)'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! د زکێ ماسی دا گۆت: لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ.',
  },
  {
    id: 30,
    category: 'prophets',
    questionKu: 'پێغەمبەر ئیبراهیم و کوڕێ وی ئیسماعیل (ع.س) چ ئاڤا کرن؟',
    options: ['کەعبا پیرۆز (بیت الله)', 'مەسجیدا نەبەوی', 'قەسرێ سەلەمان'],
    correctIndex: 0,
    explanationKu: 'زۆر جوانە! وان بناغێ کەعبا پیرۆز ل مەککێ بلند کر.',
  },
  {
    id: 31,
    category: 'prophets',
    questionKu: 'د هەوارا ئەشکەفتا سەورێ دا دەمێ کۆچێ بۆ مەدینێ کێ دگەل پێغەمبەری ﷺ بوو؟',
    options: ['ئەبوبەکرێ سدیق (ر.ض)', 'عومەرێ کوڕێ خەتابی (ر.ض)', 'عەلیێ کوڕێ ئەبوتالبی (ر.ض)'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! قورئان بەحسا وێ دکەت: إِذْ يَقُولُ لِصَاحِبِهِ لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا.',
  },
  {
    id: 32,
    category: 'prophets',
    questionKu: 'کیژ پێغەمبەر خودێ فێری ئاخفتنێ دگەل بالندە و مێریان کربوو؟',
    options: ['پێغەمبەر سولەیمان (ع.س)', 'پێغەمبەر زەکەریا (ع.س)', 'پێغەمبەر هوود (ع.س)'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! پێغەمبەر سولەیمان (ع.س) سوپاسیا خودێ دکر ل سەر وێ نیعمەتێ.',
  },
  {
    id: 33,
    category: 'prophets',
    questionKu: 'لەقەبێ پێغەمبەرێ مە ﷺ بەری هاتنا ئیسلامێ ل ناڤ خەلکێ مەککێ چ بوو؟',
    options: ['الصادق الأمين (ڕاستگۆیێ ئەمین)', 'بازرگان', 'شاعیر'],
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
    options: ['٣ ستوین', '٥ ستوین', '٦ ستوین'],
    correctIndex: 1,
    explanationKu: 'شەهادەت، نڤێژ، زەکات، ڕۆژیا ڕەمەزانێ، حەجا مالا خودێ.',
  },
  {
    id: 36,
    category: 'worship',
    questionKu: 'بەری دەستپێکرنا نڤێژێ پێدڤییە مرۆڤێ موسلمان چ بکەت؟',
    options: ['دەستنڤێژێ (الوضوء) بگریت', 'بخەو بچیت', 'تەنێ دەستێ خۆ بشۆت'],
    correctIndex: 0,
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
    options: ['هەیڤا ڕەمەزانێ', 'هەیڤا موحەرەمێ', 'هەیڤا شەعبانێ'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! قورئان ژی د هەیڤا ڕەمەزانێ دا هاتییە خوارێ.',
  },
  {
    id: 39,
    category: 'worship',
    questionKu: 'ل دەمێ پشمینێ (العطاس) موسلمان چ دبێژیت و یێ بەرامبەر چ بەرسڤێ ددەت؟',
    options: ['الْحَمْدُ لِلَّهِ — يَرْحَمُكَ اللَّهُ', 'بێدەنگ دمینیت', 'ب تنێ سڵاڤ'],
    correctIndex: 0,
    explanationKu: 'جوانە! یێ دپشمیت دبێژیت الحمد لله، و هەڤالێ وی دبێژیت يرحمك الله.',
  },
  {
    id: 40,
    category: 'worship',
    questionKu: 'بۆ خارن و ڤەخارن و سڵاڤکرنێ پێدڤییە زارۆک کیژ دەستێ خۆ بکاربینیت؟',
    options: ['دەستێ ڕاستێ', 'دەستێ چەپێ', 'کەیفا خۆ'],
    correctIndex: 0,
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
    options: ['وەک بانگدەری پەیڤان دووبارە بکەین و پاشی دوعایا بانگی بێژین', 'دەنگێ تەلەفۆنێ بلند بکەین', 'تەنێ بچینە دەرڤە'],
    correctIndex: 0,
    explanationKu: 'ئافەرین! ل پەیڤا (حي على الصلاة/الفلاح) ژی دبێژین (لا حول ولا قوة إلا بالله).',
  },
  {
    id: 43,
    category: 'worship',
    questionKu: 'باشترین کار پشتی باوەریا ب خودێ بۆ چوونا بەحەشتێ د ڕەفتارێن مالێ دا کیژکە؟',
    options: ['گوهداریکرن و خزمەتکرنا دایک و بابان', 'شەرکردن دگەل خوشک و برایان', 'تووڕەبوون'],
    correctIndex: 0,
    explanationKu: 'زۆر ڕاستە! بەحەشت ل بن پێیێن دایکێن هەوەیە و خودێ فەرمانا قەنجیێ دگەل دایک و بابان کریە.',
  },
  {
    id: 44,
    category: 'worship',
    questionKu: 'د هەر ئێک ژ پێنج نڤێژان دا کیژ نڤێژ ب تنێ ٢ ڕکاتە؟',
    options: ['نڤێژا سپێدێ (الفجر)', 'نڤێژا مەغرەبێ', 'نڤێژا نیڤڕۆیێ'],
    correctIndex: 0,
    explanationKu: 'دەستخۆش! سپێدە ٢ ڕکاتە، مەغرەب ٣ ڕکاتە، نیڤڕۆ و ئێڤار و عیشا ٤ ڕکاتن.',
  },
  {
    id: 45,
    category: 'worship',
    questionKu: 'کەسێ پێغەمبەری ﷺ د شەڤ و ڕۆژێ دا د خەما هەمی موسلمانان دا بوو و دوعا بۆ دکرن؛ ناڤێ وی چییە؟',
    options: ['موحەممەد ڕەسولوللا ﷺ', 'قاروون', 'ئەبرەهە'],
    correctIndex: 0,
    explanationKu: 'اللهم صل وسلم على نبينا محمد ﷺ! ئەو دلۆڤانییا خودێ یە بۆ هەمی جیهانێ.',
  },
];

function playSoftChime(freq = 660) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio context errors
  }
}

export const KidsQuranView: React.FC<KidsQuranViewProps> = ({
  playingGlobalAyah,
  isAudioPlaying,
  onPlayQueue,
  onTogglePlayPause,
}) => {
  const juzAmmaSurahs = useMemo(
    () => SURAHS.filter((s) => s.number >= 78 || s.number === 1),
    []
  );

  const [academyTab, setAcademyTab] = useState<AcademyTab>('surahs');
  const [surahFilter, setSurahFilter] = useState<SurahFilter>('all');
  const [surahQuery, setSurahQuery] = useState('');

  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [ayahs, setAyahs] = useState<AyahData[]>([]);
  const [wordsMap, setWordsMap] = useState<Record<string, WordToken[]>>({});
  const [activeWord, setActiveWord] = useState<WordToken | null>(null);
  const [loading, setLoading] = useState(false);

  // Hifz repeat playback state inside selected surah
  const [repeatTarget, setRepeatTarget] = useState<1 | 3 | 5>(3);
  const [repeatingAyahNum, setRepeatingAyahNum] = useState<number | null>(null);
  const [repeatProgress, setRepeatProgress] = useState(0);
  const repeatCounterRef = useRef<{ ayah: number; current: number; max: number }>({
    ayah: 0,
    current: 0,
    max: 1,
  });
  const hifzAudioRef = useRef<HTMLAudioElement | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const letterAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingDuaId, setPlayingDuaId] = useState<string | null>(null);

  // Persistent kid academy progress
  const [memorized, setMemorized] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_kids_memorized') || '[]');
    } catch {
      return [];
    }
  });
  const [practicedLetters, setPracticedLetters] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_kids_letters') || '[]');
    } catch {
      return [];
    }
  });
  const [completedDuas, setCompletedDuas] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_kids_duas') || '[]');
    } catch {
      return [];
    }
  });
  const [quizCorrectIds, setQuizCorrectIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quran_kids_quiz_ids') || '[]');
    } catch {
      return [];
    }
  });

  // Alphabet & Quiz UI state
  const [harakatMode, setHarakatMode] = useState<HarakatMode>('fatha');
  const [selectedLetter, setSelectedLetter] = useState<ArabicLetterItem>(ARABIC_LETTERS[0]);
  const [quizCategory, setQuizCategory] = useState<QuizCategory>('all');
  const [quizShuffleSeed, setQuizShuffleSeed] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('quran_kids_memorized', JSON.stringify(memorized));
  }, [memorized]);

  useEffect(() => {
    localStorage.setItem('quran_kids_letters', JSON.stringify(practicedLetters));
  }, [practicedLetters]);

  useEffect(() => {
    localStorage.setItem('quran_kids_duas', JSON.stringify(completedDuas));
  }, [completedDuas]);

  useEffect(() => {
    localStorage.setItem('quran_kids_quiz_ids', JSON.stringify(quizCorrectIds));
  }, [quizCorrectIds]);

  useEffect(() => {
    if (!selectedSurah) {
      stopHifzRepeat();
      setActiveWord(null);
      return;
    }
    setLoading(true);
    setActiveWord(null);
    fetchSurahWithTranslations(selectedSurah)
      .then(async (data) => {
        setAyahs(data);
        const pages = Array.from(new Set(data.map((a) => a.page)));
        const maps = await Promise.all(
          pages.map((pg) => fetchMushafPageWords(pg).catch(() => ({})))
        );
        const merged: Record<string, WordToken[]> = {};
        for (const m of maps) Object.assign(merged, m);
        setWordsMap(merged);
      })
      .finally(() => setLoading(false));
  }, [selectedSurah]);

  const totalStars =
    memorized.length * 5 +
    completedDuas.length +
    Math.floor(practicedLetters.length / 3) +
    quizCorrectIds.length * 2;

  const levelInfo = useMemo(() => {
    if (totalStars >= 100)
      return { level: 5, title: 'حافزێ بچووک', nextTarget: 150, progress: 100 };
    if (totalStars >= 60)
      return {
        level: 4,
        title: 'پاڵەوانێ جزء عمّ',
        nextTarget: 100,
        progress: Math.round(((totalStars - 60) / 40) * 100),
      };
    if (totalStars >= 30)
      return {
        level: 3,
        title: 'خوێندەکارێ زیرەک',
        nextTarget: 60,
        progress: Math.round(((totalStars - 30) / 30) * 100),
      };
    if (totalStars >= 10)
      return {
        level: 2,
        title: 'دۆستێ قورئانێ',
        nextTarget: 30,
        progress: Math.round(((totalStars - 10) / 20) * 100),
      };
    return {
      level: 1,
      title: 'دەستپێکا گەش',
      nextTarget: 10,
      progress: Math.round((totalStars / 10) * 100),
    };
  }, [totalStars]);

  const badges = [
    {
      id: 'start',
      title: 'ئەستێرا دەستپێکێ',
      unlocked: memorized.length >= 1 || totalStars >= 5,
    },
    {
      id: 'letters',
      title: 'شارەزایێ پیتان',
      unlocked: practicedLetters.length >= 10,
    },
    {
      id: 'duas',
      title: 'دوعاخوانێ بچووک',
      unlocked: completedDuas.length >= 5,
    },
    {
      id: 'quiz',
      title: 'پاڵەوانێ تاقیکرنێ',
      unlocked: quizCorrectIds.length >= 6,
    },
    {
      id: 'hafiz',
      title: 'حافزێ قورئانێ',
      unlocked: memorized.length >= 10,
    },
  ];

  const stopHifzRepeat = () => {
    if (hifzAudioRef.current) {
      hifzAudioRef.current.pause();
      hifzAudioRef.current.currentTime = 0;
    }
    setRepeatingAyahNum(null);
    setRepeatProgress(0);
    repeatCounterRef.current = { ayah: 0, current: 0, max: 1 };
  };

  const startHifzRepeat = (ayah: AyahData) => {
    if (repeatingAyahNum === ayah.number) {
      stopHifzRepeat();
      return;
    }
    const url = getAudioUrl(
      'Alafasy_128kbps',
      ayah.number,
      ayah.surahNumber,
      ayah.numberInSurah
    );
    const el = hifzAudioRef.current;
    if (!el) return;

    repeatCounterRef.current = { ayah: ayah.number, current: 1, max: repeatTarget };
    setRepeatingAyahNum(ayah.number);
    setRepeatProgress(1);
    el.src = url;
    el.load();
    el.play().catch(() => stopHifzRepeat());
  };

  const handleHifzAudioEnded = () => {
    const state = repeatCounterRef.current;
    if (state.ayah && state.current < state.max) {
      state.current += 1;
      setRepeatProgress(state.current);
      if (hifzAudioRef.current) {
        hifzAudioRef.current.currentTime = 0;
        hifzAudioRef.current.play().catch(() => stopHifzRepeat());
      }
    } else {
      stopHifzRepeat();
    }
  };

  const toggleMemorized = (surahNum: number) => {
    setMemorized((prev) => {
      const adding = !prev.includes(surahNum);
      if (adding) playSoftChime(880);
      return adding ? [...prev, surahNum] : prev.filter((n) => n !== surahNum);
    });
  };

  const playWord = (word: WordToken) => {
    setActiveWord(word);
    const el = wordAudioRef.current;
    if (!word.audioUrl || !el) return;

    let triedFallback = false;
    el.onerror = () => {
      if (!triedFallback && word.fallbackAudioUrl) {
        triedFallback = true;
        el.src = word.fallbackAudioUrl;
        el.load();
        el.play().catch(() => null);
      }
    };
    el.src = word.audioUrl;
    el.load();
    el.play().catch(() => null);
  };

  const formatLetterWithHarakat = (letter: string, mode: HarakatMode): string => {
    if (mode === 'fatha') return `${letter}\u064E`;
    if (mode === 'kasra') return `${letter}\u0650`;
    if (mode === 'damma') return `${letter}\u064F`;
    return letter;
  };

  const stopDuaAndLetterAudio = () => {
    if (duaAudioRef.current) {
      duaAudioRef.current.pause();
      duaAudioRef.current.currentTime = 0;
    }
    if (letterAudioRef.current) {
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
    }
    setPlayingDuaId(null);
  };

  useEffect(() => {
    stopDuaAndLetterAudio();
  }, [academyTab, selectedSurah]);

  const togglePlayDua = (duaId: string) => {
    const el = duaAudioRef.current;
    if (!el) return;

    if (playingDuaId === duaId && !el.paused) {
      el.pause();
      el.currentTime = 0;
      setPlayingDuaId(null);
      return;
    }

    if (letterAudioRef.current) {
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
    }

    setPlayingDuaId(duaId);
    el.src = `/audio/duas/${duaId}.mp3`;
    el.load();
    el.play().catch(() => {
      setPlayingDuaId(null);
    });
  };

  const handleLetterClick = (item: ArabicLetterItem) => {
    setSelectedLetter(item);
    setPracticedLetters((prev) =>
      prev.includes(item.letter) ? prev : [...prev, item.letter]
    );

    const idx = ARABIC_LETTERS.findIndex((l) => l.letter === item.letter);
    const el = letterAudioRef.current;
    if (el && idx >= 0) {
      if (duaAudioRef.current) {
        duaAudioRef.current.pause();
        duaAudioRef.current.currentTime = 0;
        setPlayingDuaId(null);
      }
      const padded = String(idx + 1).padStart(2, '0');
      el.src = `/audio/letters/${padded}.mp3`;
      el.load();
      el.play().catch(() => null);
    }
  };

  const toggleDuaDone = (id: string) => {
    setCompletedDuas((prev) => {
      const adding = !prev.includes(id);
      if (adding) playSoftChime(784);
      return adding ? [...prev, id] : prev.filter((x) => x !== id);
    });
  };

  const filteredSurahs = useMemo(() => {
    return juzAmmaSurahs.filter((s) => {
      if (surahFilter === 'easy' && s.ayahCount > 10) return false;
      if (surahFilter === 'medium' && (s.ayahCount <= 10 || s.ayahCount > 25)) return false;
      if (surahFilter === 'memorized' && !memorized.includes(s.number)) return false;
      if (surahQuery.trim()) {
        const q = surahQuery.trim().toLowerCase();
        return (
          s.nameAr.includes(q) ||
          s.nameKu.toLowerCase().includes(q) ||
          s.meaningKu.toLowerCase().includes(q) ||
          String(s.number) === q
        );
      }
      return true;
    });
  }, [juzAmmaSurahs, surahFilter, surahQuery, memorized]);

  const filteredQuiz = useMemo(() => {
    const base =
      quizCategory === 'all'
        ? [...KIDS_QUIZ]
        : KIDS_QUIZ.filter((q) => q.category === quizCategory);
    if (quizShuffleSeed === 0) return base;
    const arr = [...base];
    let s = quizShuffleSeed * 9301 + 49297;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [quizCategory, quizShuffleSeed]);

  // Inside selected Surah reader
  if (selectedSurah !== null) {
    const meta = SURAHS.find((s) => s.number === selectedSurah)!;
    const isMem = memorized.includes(selectedSurah);

    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-28 space-y-5">
        <audio
          ref={hifzAudioRef}
          preload="none"
          onEnded={handleHifzAudioEnded}
          className="hidden"
        />
        <audio ref={wordAudioRef} preload="none" className="hidden" />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedSurah(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl emerald-card text-xs font-bold text-[#f4f1e8] hover:border-[#efd077]/60 cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 text-[#efd077]" />
            <span>زڤڕین بۆ ئەکادیمیا</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleMemorized(selectedSurah)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                isMem ? 'gold-cta' : 'emerald-card text-[#f4f1e8] hover:border-[#efd077]/60'
              }`}
            >
              <Star className="w-3.5 h-3.5" fill={isMem ? 'currentColor' : 'none'} />
              <span>{isMem ? 'من ژبەرکر (+٥ ★)' : 'نیشانا ژبەرکرنێ (+٥ ★)'}</span>
            </button>

            {ayahs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopHifzRepeat();
                  const isPlayingThis =
                    isAudioPlaying && ayahs.some((a) => a.number === playingGlobalAyah);
                  if (isPlayingThis) onTogglePlayPause();
                  else onPlayQueue(ayahs, 0);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {isAudioPlaying && ayahs.some((a) => a.number === playingGlobalAyah) ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>گوهداریکرنا تەمام</span>
              </button>
            )}
          </div>
        </div>

        {/* Illuminated Kids Surah Stage & Hifz Repeat Controller */}
        <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#efd077]">
                سوورەتا {meta.number} · {toArabicIndicNumber(meta.ayahCount)} ئایەت · {meta.meaningKu}
              </p>
              <h2 className="font-amiri text-3xl sm:text-4xl font-bold text-white">
                سورة {meta.nameAr}
              </h2>
              <p className="text-xs text-[#c8d4cc] flex items-center gap-1.5 pt-0.5">
                <PenTool className="w-3.5 h-3.5 text-[#efd077] shrink-0" />
                <span>ل سەر هەر پەیڤەکێ بدە دا قەلەمێ خواندنێ بۆ تە بخوینیت</span>
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 bg-[#071812]/85 border border-[#c8a951]/25 rounded-2xl p-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#efd077]">
                <Repeat className="w-3.5 h-3.5" />
                دوبارەکرنا ژبەرکرنێ
              </span>
              <div className="flex items-center gap-1.5">
                {([1, 3, 5] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setRepeatTarget(cnt)}
                    className={`min-w-[44px] py-1.5 px-3 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      repeatTarget === cnt
                        ? 'gold-cta'
                        : 'bg-[#0c231a] text-[#c8d4cc] border border-[#234f36] hover:border-[#efd077]/50'
                    }`}
                  >
                    ×{toArabicIndicNumber(cnt)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Word Reading Pen Spotlight */}
        {activeWord && (
          <div className="emerald-card rounded-2xl p-4 border-[#efd077]/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl gold-cta flex items-center justify-center shrink-0">
                <PenTool className="w-5 h-5 text-[#1c1405]" />
              </div>
              <div>
                <p className="text-[11px] text-[#9eb2a5]">
                  قەلەمێ خواندنێ
                  {activeWord.transliteration ? ` · ${activeWord.transliteration}` : ''}
                </p>
                <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-[#efd077]">
                  {activeWord.textUthmani}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => playWord(activeWord)}
              className="px-4 py-2.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              <span>دوبارە بێژە</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="space-y-4">
            {ayahs.map((ayah, idx) => {
              const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
              const words = wordsMap[key];
              const isPlaying = playingGlobalAyah === ayah.number;
              const isRepeating = repeatingAyahNum === ayah.number;

              return (
                <div
                  key={ayah.number}
                  className={`emerald-card rounded-3xl p-5 sm:p-6 space-y-4 transition-colors ${
                    isPlaying || isRepeating ? 'border-[#efd077] bg-[#0d281e]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c8a951]/15">
                    <span className="text-xs font-bold text-[#efd077] tabular-nums">
                      ئایەتا {toArabicIndicNumber(ayah.numberInSurah)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startHifzRepeat(ayah)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                          isRepeating
                            ? 'gold-cta'
                            : 'bg-[#091c15] text-[#efd077] border border-[#234f36] hover:border-[#efd077]/60'
                        }`}
                      >
                        {isRepeating ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span className="tabular-nums">
                              دوبارەبوون {toArabicIndicNumber(repeatProgress)} /{' '}
                              {toArabicIndicNumber(repeatTarget)}
                            </span>
                          </>
                        ) : (
                          <>
                            <Repeat className="w-3.5 h-3.5" />
                            <span>ژبەرکرن (×{toArabicIndicNumber(repeatTarget)})</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          stopHifzRepeat();
                          onPlayQueue(ayahs, idx);
                        }}
                        className="w-9 h-9 rounded-xl gold-cta flex items-center justify-center cursor-pointer"
                        title="گوهداریکرن"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p dir="rtl" className="font-quran text-3xl sm:text-4xl text-white leading-[2.45]">
                    {words && words.some((w) => w.charType === 'word')
                      ? words
                          .filter((w) => w.charType === 'word')
                          .map((w) => (
                            <span
                              key={w.id}
                              onClick={() => playWord(w)}
                              className={`cursor-pointer rounded-xl px-1.5 py-0.5 inline-block transition-colors ${
                                activeWord?.id === w.id
                                  ? 'bg-[#e4ba5a] text-[#1a1306]'
                                  : 'hover:bg-[#e4ba5a]/25'
                              }`}
                            >
                              {w.textUthmani}{' '}
                            </span>
                          ))
                      : ayah.textAr}{' '}
                    <span className="font-amiri text-[#efd077]">
                      ﴿{toArabicIndicNumber(ayah.numberInSurah)}﴾
                    </span>
                  </p>

                  {ayah.textKu && (
                    <p dir="rtl" className="text-sm text-[#c8d4cc] leading-relaxed">
                      {ayah.textKu}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const currentQuestion = filteredQuiz[quizIndex % filteredQuiz.length] ?? KIDS_QUIZ[0];

  const harakatColors: Record<HarakatMode, { chip: string; glow: string }> = {
    plain: {
      chip: 'bg-[#112c22] text-[#e7efe9] border-[#c8a951]/45',
      glow: 'text-[#f2d289]',
    },
    fatha: {
      chip: 'bg-amber-500/20 text-amber-200 border-amber-400/60',
      glow: 'text-amber-300',
    },
    kasra: {
      chip: 'bg-sky-500/20 text-sky-200 border-sky-400/60',
      glow: 'text-sky-300',
    },
    damma: {
      chip: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60',
      glow: 'text-emerald-300',
    },
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28 space-y-6">
      <audio
        ref={duaAudioRef}
        preload="none"
        onEnded={() => setPlayingDuaId(null)}
        onError={() => setPlayingDuaId(null)}
        className="hidden"
      />
      <audio ref={letterAudioRef} preload="none" className="hidden" />

      {/* Starlight Kids Academy Sanctuary Banner */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 space-y-5 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#215946] to-[#0a231b] border border-[#f2d289]/55 flex items-center justify-center shrink-0 shadow-lg">
              <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
                <path
                  d="M23 7a11 11 0 1 0 10 15.6A9.5 9.5 0 0 1 23 7Z"
                  fill="#f3d67d"
                />
                <polygon
                  points="29,9 30.8,13 35,13.5 31.8,16.2 32.7,20.5 29,18.2 25.3,20.5 26.2,16.2 23,13.5 27.2,13"
                  fill="#fae8ab"
                />
              </svg>
            </div>
            <div>
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#f4d787]">
                ئەکادیمیا قورئانێ بۆ زارۆکان
              </h1>
              <p className="text-xs sm:text-sm text-[#c8d4cc] mt-0.5">
                جوزئێ عمّ ب قەلەمێ خواندنێ · پیت و حەرەکات · دوعایێن زارۆکان · پێشبڕکێ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-center">
            <div className="text-center px-3">
              <p className="text-[11px] text-[#9eb2a5]">سوورەتێن ژبەرکری</p>
              <p className="text-lg font-bold text-white tabular-nums">
                {memorized.length} / {juzAmmaSurahs.length}
              </p>
            </div>
            <div className="h-8 w-px bg-[#c8a951]/25" aria-hidden="true" />
            <div className="px-4 py-2 rounded-2xl gold-cta text-center min-w-[96px]">
              <p className="text-[10px] text-[#1c1405]/85 font-bold">ئەستێرێن من</p>
              <p className="text-lg font-extrabold text-[#1c1405] tabular-nums">
                ★ {totalStars}
              </p>
            </div>
          </div>
        </div>

        {/* Kids Level Progress & Achievement Medal Row */}
        <div className="rounded-2xl bg-[#071812]/80 border border-[#c8a951]/25 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#efd077]">
              <Trophy className="w-4 h-4" />
              ئاستێ {toArabicIndicNumber(levelInfo.level)}: {levelInfo.title}
            </span>
            <span className="text-[#c8d4cc] tabular-nums font-medium">
              {totalStars} / {levelInfo.nextTarget} ئەستێرە
            </span>
          </div>

          <progress
            value={Math.min(100, Math.max(6, levelInfo.progress))}
            max={100}
            aria-label="پێشکەفتنا زارۆکان"
            className="w-full h-2.5 rounded-full overflow-hidden appearance-none bg-[#04110d] [&::-webkit-progress-bar]:bg-[#04110d] [&::-webkit-progress-value]:bg-gradient-to-l [&::-webkit-progress-value]:from-[#fae6a2] [&::-webkit-progress-value]:to-[#c99230] [&::-moz-progress-bar]:bg-[#e4ba5a]"
          />

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] font-bold transition-colors ${
                  b.unlocked
                    ? 'bg-[#efd077]/15 text-[#f4d787] border-[#efd077]/50'
                    : 'bg-[#081b14]/70 text-[#728c7e] border-[#1c4232]'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate flex-1">{b.title}</span>
                {b.unlocked && <Check className="w-3 h-3 shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Kids Sanctuary Subject Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(
          [
            { id: 'surahs', label: 'سوورەتێن جوزئێ عمّ', icon: BookOpen },
            { id: 'alphabet', label: 'پیتێن عەرەبی و حەرەکات', icon: Sparkles },
            { id: 'kids_duas', label: 'دوعا و ڕەوشتێن زارۆکان', icon: Heart },
            { id: 'quiz', label: 'پێشبڕکێ و تاقیکرنەوە', icon: Trophy },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = academyTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAcademyTab(tab.id)}
              className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap ${
                active ? 'gold-cta' : 'emerald-card text-[#f4f1e8] hover:border-[#efd077]/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: JUZ AMMA SURAHS */}
      {academyTab === 'surahs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#071812] border border-[#c8a951]/25">
              {(
                [
                  { id: 'all', label: `هەمی (${juzAmmaSurahs.length})` },
                  { id: 'easy', label: 'کورت (≤ ١٠ ئایەت)' },
                  { id: 'medium', label: 'ناڤنجی' },
                  { id: 'memorized', label: `ژبەرکری (${memorized.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSurahFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    surahFilter === f.id
                      ? 'gold-cta'
                      : 'text-[#c8d4cc] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#efd077] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
              <input
                type="text"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="لێگەڕیان ب ناڤێ سوورەتێ..."
                className="w-full pr-10 pl-3.5 py-2.5 rounded-2xl bg-[#071812] border border-[#c8a951]/30 text-xs text-white placeholder-[#7f9688] focus:outline-none focus:border-[#efd077]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredSurahs.map((s) => {
              const isMem = memorized.includes(s.number);
              const difficulty =
                s.ayahCount <= 10 ? 'ئاسان' : s.ayahCount <= 25 ? 'ناڤنجی' : 'درێژتر';
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSelectedSurah(s.number)}
                  className={`rounded-2xl p-4 text-start transition-colors space-y-2.5 cursor-pointer ${
                    isMem
                      ? 'emerald-card-featured border-[#efd077]/70'
                      : 'emerald-card hover:border-[#efd077]/65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#0a2319] border border-[#c8a951]/35 text-xs font-bold text-[#efd077] flex items-center justify-center tabular-nums">
                      {s.number}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9eb2a5]">
                      <span>{difficulty}</span>
                      {isMem && (
                        <Star className="w-4 h-4 text-[#efd077]" fill="currentColor" />
                      )}
                    </div>
                  </div>
                  <p className="font-amiri text-2xl text-white font-bold">{s.nameAr}</p>
                  <p className="text-xs text-[#b7c8be] truncate">
                    {s.meaningKu} · {toArabicIndicNumber(s.ayahCount)} ئایەت
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: JEWELED ARABIC ALPHABET & HARAKAT CONSOLE */}
      {academyTab === 'alphabet' && (
        <div className="space-y-5">
          <div className="emerald-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'plain', label: 'پیتا سادە (ب)' },
                  { id: 'fatha', label: 'فەتحە (بَ)' },
                  { id: 'kasra', label: 'کەسرە (بِ)' },
                  { id: 'damma', label: 'زەممە (بُ)' },
                ] as const
              ).map((h) => {
                const active = harakatMode === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHarakatMode(h.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? harakatColors[h.id].chip
                        : 'bg-[#071812] border-[#1d4534] text-[#b4c6bc] hover:text-white'
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-bold text-[#efd077] tabular-nums">
              پیتێن فێربوویی: {practicedLetters.length} / {ARABIC_LETTERS.length}
            </span>
          </div>

          {/* Chalkboard Letter Stage */}
          <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-3xl bg-[#071812] border-2 border-[#efd077]/80 flex items-center justify-center shadow-inner shrink-0">
                <span
                  className={`font-amiri text-5xl sm:text-6xl font-bold ${harakatColors[harakatMode].glow}`}
                >
                  {formatLetterWithHarakat(selectedLetter.letter, harakatMode)}
                </span>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  پیتا {selectedLetter.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#c8d4cc]">
                  دەنگێ خواندنێ: {selectedLetter.soundHint}
                </p>
                <p className="text-xs text-[#efd077]">
                  نموونە ژ قورئانێ:{' '}
                  <span className="font-quran text-2xl text-white mx-1.5">
                    {selectedLetter.exampleWord}
                  </span>
                  <span className="text-[#9eb2a5]">({selectedLetter.exampleSurah})</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1.5">
                {(['fatha', 'kasra', 'damma'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setHarakatMode(m);
                      handleLetterClick(selectedLetter);
                    }}
                    className={`w-12 h-12 rounded-2xl border font-amiri text-2xl font-bold cursor-pointer transition-colors ${
                      harakatMode === m
                        ? harakatColors[m].chip
                        : 'bg-[#071812] border-[#234f36] text-white hover:border-[#efd077]'
                    }`}
                  >
                    {formatLetterWithHarakat(selectedLetter.letter, m)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleLetterClick(selectedLetter)}
                className="px-5 py-3.5 rounded-2xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4" />
                <span>بێژە</span>
              </button>
            </div>
          </div>

          <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
            {ARABIC_LETTERS.map((item) => {
              const isSelected = selectedLetter.letter === item.letter;
              const isPracticed = practicedLetters.includes(item.letter);
              return (
                <button
                  key={item.letter}
                  type="button"
                  onClick={() => handleLetterClick(item)}
                  className={`rounded-2xl p-3 text-center transition-all cursor-pointer border ${
                    isSelected
                      ? 'gold-cta border-[#efd077]'
                      : 'emerald-card border-[#1f4830] hover:border-[#efd077]/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className={isSelected ? 'text-[#1c1405] font-bold' : 'text-[#9eb2a5]'}>
                      {item.name}
                    </span>
                    {isPracticed && (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-[#1c1405]' : 'text-emerald-400'
                        }`}
                      />
                    )}
                  </div>
                  <p
                    className={`font-amiri text-4xl font-bold py-1 ${
                      isSelected ? 'text-[#1c1405]' : harakatColors[harakatMode].glow
                    }`}
                  >
                    {formatLetterWithHarakat(item.letter, harakatMode)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: KIDS DAILY DUAS & MANNERS */}
      {academyTab === 'kids_duas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {KIDS_DUAS.map((dua) => {
            const done = completedDuas.includes(dua.id);
            const isPlayingThisDua = playingDuaId === dua.id;
            return (
              <div
                key={dua.id}
                className={`emerald-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 border transition-colors ${
                  isPlayingThisDua
                    ? 'border-[#efd077] bg-[#103024]'
                    : done
                      ? 'border-emerald-400/60'
                      : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#f4d787]">{dua.titleKu}</h3>
                      <p className="text-xs text-[#9eb2a5] mt-0.5">
                        {dua.occasionKu} · {dua.reciterKu}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlayDua(dua.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                        isPlayingThisDua
                          ? 'gold-cta'
                          : 'bg-[#071812] border border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                      }`}
                      title={isPlayingThisDua ? 'راوەستاندن' : 'گوهداریکرن'}
                    >
                      {isPlayingThisDua ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>راوەستاندن</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" />
                          <span>گوهداری</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p dir="rtl" className="font-amiri text-2xl sm:text-3xl text-white leading-[2]">
                    {dua.arabic}
                  </p>

                  <p className="text-xs sm:text-sm text-[#c8d4cc] leading-relaxed">{dua.meaningKu}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleDuaDone(dua.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    done
                      ? 'gold-cta'
                      : 'bg-[#071812] text-[#efd077] border border-[#234f36] hover:border-[#efd077]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{done ? 'من ئەڤ دوعایە گۆت (+١ ★)' : 'من گۆت (+١ ★)'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: INTERACTIVE KIDS QUIZ ARENA */}
      {academyTab === 'quiz' && (
        <div className="emerald-card-featured rounded-3xl p-5 sm:p-7 space-y-5 max-w-2xl mx-auto">
          {/* Category Filters & Shuffle Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#c8a951]/20">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `هەمی (${toArabicIndicNumber(KIDS_QUIZ.length)})` },
                  { id: 'quran', label: 'ئایەت و سوورەت' },
                  { id: 'prophets', label: 'پێغەمبەر و سیرەت' },
                  { id: 'worship', label: 'نڤێژ و ڕەوشت' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setQuizCategory(cat.id);
                    setQuizIndex(0);
                    setSelectedOption(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    quizCategory === cat.id
                      ? 'gold-cta'
                      : 'bg-[#071812] text-[#c8d4cc] border border-[#234f36] hover:border-[#efd077]/60'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setQuizShuffleSeed((s) => s + 1);
                setQuizIndex(0);
                setSelectedOption(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a2319] border border-[#efd077]/40 text-xs font-bold text-[#efd077] hover:border-[#efd077] cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>تێکەلکرن</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-[#efd077]">
              پرسیارا {toArabicIndicNumber((quizIndex % filteredQuiz.length) + 1)} ژ{' '}
              {toArabicIndicNumber(filteredQuiz.length)}
            </span>
            <span className="text-[#c8d4cc]">
              بەرسڤێن ڕاست: {quizCorrectIds.length} / {KIDS_QUIZ.length}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            {currentQuestion.questionKu}
          </h2>

          {currentQuestion.arabicSnippet && (
            <div className="rounded-2xl bg-[#071812] border border-[#c8a951]/35 p-4 text-center">
              <p dir="rtl" className="font-quran text-2xl sm:text-3xl text-[#f4d787]">
                ﴿ {currentQuestion.arabicSnippet} ﴾
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isPicked = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              let btnStyle = 'bg-[#071812] text-white border-[#234f36] hover:border-[#efd077]/60';
              if (selectedOption !== null) {
                if (isCorrect) btnStyle = 'bg-emerald-600/30 text-emerald-200 border-emerald-400';
                else if (isPicked) btnStyle = 'bg-rose-600/30 text-rose-200 border-rose-400';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => {
                    setSelectedOption(idx);
                    if (idx === currentQuestion.correctIndex) {
                      playSoftChime(920);
                      setQuizCorrectIds((prev) =>
                        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
                      );
                    } else {
                      playSoftChime(320);
                    }
                  }}
                  className={`w-full min-h-[48px] text-start px-4 py-3.5 rounded-2xl border text-sm font-bold transition-colors cursor-pointer ${btnStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="rounded-2xl bg-[#071812] border border-[#efd077]/45 p-4 space-y-3">
              <p className="text-xs sm:text-sm text-[#e6e1d3] leading-relaxed">
                {selectedOption === currentQuestion.correctIndex ? '★ ' : ''}
                {currentQuestion.explanationKu}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizCorrectIds([]);
                    setQuizIndex(0);
                    setSelectedOption(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d271d] border border-[#234f36] text-xs font-bold text-[#c8d4cc] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ژ نوکە دەستپێبکەڤە</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOption(null);
                    setQuizIndex((prev) => (prev + 1) % filteredQuiz.length);
                  }}
                  className="px-5 py-2 rounded-xl gold-cta text-xs font-bold cursor-pointer"
                >
                  {(quizIndex % filteredQuiz.length) + 1 < filteredQuiz.length
                    ? 'پرسیارا بهێت ←'
                    : 'زڤڕین بۆ ئێکەم پرسیار'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
