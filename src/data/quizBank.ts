import { ADULT_QUIZ_QUESTIONS, AdultQuizQuestion, QuizDifficulty } from './newSections';
import { CURATED_EXTRA_QUIZ_QUESTIONS } from './quizCuratedExtra';
import { JUZ_LIST, SURAHS } from './surahs';
import {
  DAILY_AYAH_QUOTES,
  HIJRI_MONTHS_AND_OCCASIONS,
  ISLAMIC_BLESSED_OCCASIONS,
  NAMES_OF_ALLAH,
  SAHIH_HADITHS,
  SEERAH_TIMELINE,
  TAJWEED_QUIZ,
} from './islamicModules';
import { QURAN_DUAS } from './adhkar';
import { PRAYER_RAKATS_TABLE } from './newSections';

const EXISTING_SOURCES: Record<string, string> = {
  qz1: 'صحیح مسلم',
  qz2: 'قورئانا پیرۆز · التوبة / النمل: ٣٠',
  qz3: 'قورئانا پیرۆز · البقرة: ٢٨٢',
  qz4: 'قورئانا پیرۆز · المجادلة',
  qz5: 'قورئانا پیرۆز · الأحزاب: ٣٧',
  qz6: 'تەفسیرا ساناهی · الحديد، الحشر، الصف، الجمعة، التغابن، الأعلى',
  qz7: 'صحیح البخاري',
  qz8: 'قورئانا پیرۆز · چاپی مەدینێ',
  qz9: 'جامع الترمذي و سنن النسائي',
  qz10: 'الدرر البهية (الإمام الشوكاني)',
  qz11: 'متفق عليه (البخاري و مسلم)',
  qz12: 'تفسير ابن كثير · الكهف: ١١٠',
  qz13: 'سنن أبي داود · الدرر البهية',
  qz14: 'متفق عليه (البخاري و مسلم)',
  qz15: 'صحیح مسلم',
  qz16: 'الرحيق المختوم · قورئانا پیرۆز (الأنفال)',
  qz17: 'قورئانا پیرۆز · التوبة: ٤٠',
  qz18: 'قورئانا پیرۆز · الفتح: ١',
  qz19: 'البداية والنهاية (ابن كثير)',
  qz20: 'سيرة ابن هشام · الرحيق المختوم',
  qz21: 'البداية والنهاية (ابن كثير)',
  qz22: 'العقيدة الواسطية / الأصول الثلاثة',
  qz23: 'صحیح مسلم (فەرموودا جبریلێ)',
  qz24: 'زانستێن فەرموودێ (الكتب الستة)',
  qz25: 'قورئانا پیرۆز · الأحزاب: ٧ / الشورى: ١٣',
  qz26: 'متفق عليه (البخاري و مسلم)',
  qz27: 'صحیح البخاري · تەفسیرا ساناهی',
  qz28: 'صحیح مسلم',
  qz29: 'البداية والنهاية (ابن كثير)',
  qz30: 'سنن أبي داود و المستدرك (صحیح)',
};

/** Deterministic PRNG (Mulberry32) so question IDs and shuffled options stay stable across reloads. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildOptionsWithCorrect(
  correct: string,
  candidates: string[],
  rng: () => number
): { optionsKu: string[]; correctIndex: number } {
  const seen = new Set<string>([correct.trim()]);
  const pool: string[] = [];
  for (const c of candidates) {
    const trimmed = c.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    pool.push(trimmed);
  }
  // Fisher-Yates pick 3 unique distractors
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const finalOptions = [correct.trim(), ...pool.slice(0, 3)];
  for (let i = finalOptions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [finalOptions[i], finalOptions[j]] = [finalOptions[j], finalOptions[i]];
  }
  return {
    optionsKu: finalOptions,
    correctIndex: finalOptions.indexOf(correct.trim()),
  };
}

function makeNumericDistractors(correct: number, min: number, max: number, rng: () => number): string[] {
  const deltas = [-12, -10, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 10, 12];
  const out: number[] = [];
  for (const d of deltas) {
    const v = correct + d;
    if (v >= min && v <= max && v !== correct) {
      out.push(v);
    }
  }
  // Fallback if range is tight
  for (let v = min; v <= max && out.length < 6; v++) {
    if (v !== correct && !out.includes(v)) out.push(v);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.map((n) => `${n} ئایەت`);
}

function getSurahDifficulty(surahNum: number): QuizDifficulty {
  if (surahNum === 1 || surahNum === 2 || surahNum === 18 || surahNum === 36 || surahNum === 55 || surahNum === 67 || surahNum >= 93) {
    return 'easy';
  }
  if (surahNum <= 30 || surahNum >= 78) {
    return 'medium';
  }
  return 'hard';
}

function buildAllQuizQuestions(): AdultQuizQuestion[] {
  const rng = makeRng(20261448);
  const items: AdultQuizQuestion[] = [];
  const surahByNum = new Map(SURAHS.map((s) => [s.number, s]));

  // 1. Existing 30 adult quiz questions enriched with verified source citations
  for (const q of ADULT_QUIZ_QUESTIONS) {
    items.push({
      ...q,
      sourceKu: q.sourceKu ?? EXISTING_SOURCES[q.id] ?? 'قورئان و سوننەتا صحیح',
    });
  }

  // 2. 200 curated canonical scholarly questions
  items.push(...CURATED_EXTRA_QUIZ_QUESTIONS);

  // 3. All 114 Surahs -> Badini meaning (Tafsira Sanahi)
  const allMeanings = SURAHS.map((s) => s.meaningKu);
  for (const s of SURAHS) {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(s.meaningKu, allMeanings, rng);
    if (optionsKu.length < 4) continue;
    const revLabel = s.revelationType === 'Meccan' ? 'مەککی' : 'مەدەنی';
    items.push({
      id: `sm_${s.number}`,
      category: 'quran',
      difficulty: getSurahDifficulty(s.number),
      questionKu: `مانا ناڤێ سوورەتا «${s.nameAr}» د قورئانا پیرۆز دا ب کوردی چییە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (هەژمار ${s.number}) مانا ناڤێ وێ «${s.meaningKu}» یە، سوورەتەکا ${revLabel} یە و ژ ${s.ayahCount} ئایەتان پێکدهێت.`,
      sourceKu: 'قورئانا پیرۆز · تەفسیرا ساناهی (التفسير الميسر)',
    });
  }

  // 4. Reverse: Unique Badini meaning -> Surah name
  const meaningFreq = new Map<string, number>();
  for (const s of SURAHS) {
    const key = s.meaningKu.trim();
    meaningFreq.set(key, (meaningFreq.get(key) ?? 0) + 1);
  }
  const allSurahNames = SURAHS.map((s) => `سوورەتا ${s.nameAr}`);
  for (const s of SURAHS) {
    if ((meaningFreq.get(s.meaningKu.trim()) ?? 0) !== 1) continue;
    const correct = `سوورەتا ${s.nameAr}`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allSurahNames, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `ms_${s.number}`,
      category: 'quran',
      difficulty: s.number <= 10 || s.number >= 100 ? 'easy' : 'medium',
      questionKu: `ناڤێ کیژ سوورەتا قورئانێ ب مانا «${s.meaningKu}» دهێت؟`,
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (سوورەتا ${s.number}، د جوزئێ ${s.startJuz} دا) مانا ناڤێ وێ «${s.meaningKu}» یە.`,
      sourceKu: 'قورئانا پیرۆز · تەفسیرا ساناهی (التفسير الميسر)',
    });
  }

  // 5. All 114 Surahs -> Exact Ayah count (Madinah Mushaf)
  for (const s of SURAHS) {
    const correct = `${s.ayahCount} ئایەت`;
    const distractors = makeNumericDistractors(s.ayahCount, 3, 290, rng);
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, distractors, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `sa_${s.number}`,
      category: 'quran',
      difficulty:
        s.number === 1 || s.number === 2 || s.number === 36 || s.number === 67 || s.number >= 103
          ? 'easy'
          : s.number >= 78
          ? 'medium'
          : 'hard',
      questionKu: `سوورەتا «${s.nameAr}» ب هژمارتنا چاپی مەدینێ ژ چەند ئایەتان پێکدهێت؟`,
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (ڕیزا ${s.number} د موسحەفێ دا) ژ ${s.ayahCount} ئایەتان پێکدهێت و ژ لاپەڕا ${s.startPage} دەستپێدکەت.`,
      sourceKu: 'قورئانا پیرۆز · چاپی مەدینێ (مصحف المدينة)',
    });
  }

  // 6. All 113 Surah sequence pairs (half "after", half "before")
  for (let i = 0; i < SURAHS.length - 1; i++) {
    const prev = SURAHS[i];
    const next = SURAHS[i + 1];
    if (i % 2 === 0) {
      const correct = `سوورەتا ${next.nameAr}`;
      const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allSurahNames, rng);
      items.push({
        id: `seq_a_${prev.number}`,
        category: 'quran',
        difficulty: prev.number <= 10 || prev.number >= 93 ? 'easy' : prev.number >= 70 ? 'medium' : 'hard',
        questionKu: `کیژ سوورەت ڕاست پشتی سوورەتا «${prev.nameAr}» دهێت د ڕیزبەندییا موسحەفێ دا؟`,
        optionsKu,
        correctIndex,
        explanationKu: `د موسحەفێ دا سوورەتا ${prev.nameAr} (${prev.number}) ڕاست بەرێ سوورەتا ${next.nameAr} (${next.number}) دهێت.`,
        sourceKu: 'قورئانا پیرۆز · ڕیزبەندییا موسحەفێ',
      });
    } else {
      const correct = `سوورەتا ${prev.nameAr}`;
      const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allSurahNames, rng);
      items.push({
        id: `seq_b_${next.number}`,
        category: 'quran',
        difficulty: next.number <= 10 || next.number >= 93 ? 'easy' : next.number >= 70 ? 'medium' : 'hard',
        questionKu: `کیژ سوورەت ڕاست بەری سوورەتا «${next.nameAr}» دهێت د ڕیزبەندییا موسحەفێ دا؟`,
        optionsKu,
        correctIndex,
        explanationKu: `د موسحەفێ دا سوورەتا ${prev.nameAr} (${prev.number}) ڕاست بەری سوورەتا ${next.nameAr} (${next.number}) یە.`,
        sourceKu: 'قورئانا پیرۆز · ڕیزبەندییا موسحەفێ',
      });
    }
  }

  // 7. Meccan vs Medinan classification MCQs (30 "Which is Medinan?" + 30 "Which is Meccan?")
  const meccanSurahs = SURAHS.filter((s) => s.revelationType === 'Meccan');
  const medinanSurahs = SURAHS.filter((s) => s.revelationType === 'Medinan');
  const meccanNames = meccanSurahs.map((s) => `سوورەتا ${s.nameAr}`);
  const medinanNames = medinanSurahs.map((s) => `سوورەتا ${s.nameAr}`);

  // All 28 Medinan Surahs (1 Medinan + 3 Meccan distractors)
  for (const s of medinanSurahs) {
    const correct = `سوورەتا ${s.nameAr}`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, meccanNames, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `rev_md_${s.number}`,
      category: 'quran',
      difficulty: s.number <= 9 || s.number === 110 ? 'easy' : 'medium',
      questionKu: 'کیژ ژ ڤان سوورەتان سوورەتەکا «مەدەنی» یە (پشتی کۆچا مەدینێ هاتیە خوارێ)؟',
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (${s.meaningKu}، هەژمار ${s.number}) سوورەتەکا مەدەنی یە، بەلێ هەر سێ یێن دی مەککی نە.`,
      sourceKu: 'قورئانا پیرۆز · زانستێن قورئانێ (المكي والمدني)',
    });
  }

  // 30 representative Meccan Surahs (1 Meccan + 3 Medinan distractors)
  const meccanStep = Math.max(1, Math.floor(meccanSurahs.length / 30));
  for (let i = 0; i < meccanSurahs.length && i < 30 * meccanStep; i += meccanStep) {
    const s = meccanSurahs[i];
    const correct = `سوورەتا ${s.nameAr}`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, medinanNames, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `rev_mk_${s.number}`,
      category: 'quran',
      difficulty: s.number <= 20 || s.number >= 90 ? 'easy' : 'medium',
      questionKu: 'کیژ ژ ڤان سوورەتان سوورەتەکا «مەککی» یە (بەری کۆچا مەدینێ هاتیە خوارێ)؟',
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (${s.meaningKu}، هەژمار ${s.number}) سوورەتەکا مەککی یە، بەلێ هەر سێ یێن دی مەدەنی نە.`,
      sourceKu: 'قورئانا پیرۆز · زانستێن قورئانێ (المكي والمدني)',
    });
  }

  // 8. All 30 Juz start Surah & Ayah
  const allJuzStarts = JUZ_LIST.map((j) => {
    const st = surahByNum.get(j.startSurah);
    return `${st ? st.nameAr : `سوورەتا ${j.startSurah}`} (ئایەتا ${j.startAyah})`;
  });
  for (let i = 0; i < JUZ_LIST.length; i++) {
    const j = JUZ_LIST[i];
    const st = surahByNum.get(j.startSurah);
    const correct = `${st ? st.nameAr : `سوورەتا ${j.startSurah}`} (ئایەتا ${j.startAyah})`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allJuzStarts, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `jz_st_${j.number}`,
      category: 'quran',
      difficulty: j.number <= 3 || j.number >= 28 ? 'easy' : j.number % 2 === 0 ? 'medium' : 'hard',
      questionKu: `جوزئێ ${j.number} (${j.nameAr}) ب کیژ سوورەتێ و ئایەتێ دەستپێدکەت؟`,
      optionsKu,
      correctIndex,
      explanationKu: `جوزئێ ${j.number} ل لاپەڕا ${j.startPage} ژ سوورەتا ${st?.nameAr ?? j.startSurah} ئایەتا ${j.startAyah} دەستپێدکەت.`,
      sourceKu: 'قورئانا پیرۆز · دابەشکرنا ٣٠ جوزئان (چاپی مەدینێ)',
    });
  }

  // 9. 30 Surah -> Starting Juz
  const pickedJuzSurahs: typeof SURAHS = [];
  for (let j = 1; j <= 30; j++) {
    const candidate = SURAHS.find((s) => s.startJuz === j);
    if (candidate) pickedJuzSurahs.push(candidate);
  }
  const allJuzLabels = Array.from({ length: 30 }, (_, idx) => `جوزئێ ${idx + 1}`);
  for (const s of pickedJuzSurahs) {
    const correct = `جوزئێ ${s.startJuz}`;
    const nearbyJuz = allJuzLabels.filter((lbl) => lbl !== correct);
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, nearbyJuz, rng);
    items.push({
      id: `sj_${s.number}`,
      category: 'quran',
      difficulty: s.startJuz <= 3 || s.startJuz >= 28 ? 'easy' : 'hard',
      questionKu: `دەستپێکا سوورەتا «${s.nameAr}» د کیژ جوزئێ قورئانا پیرۆز دا یە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `سوورەتا ${s.nameAr} (${s.meaningKu}) د جوزئێ ${s.startJuz} دا ژ لاپەڕا ${s.startPage} دەستپێدکەت.`,
      sourceKu: 'قورئانا پیرۆز · چاپی مەدینێ',
    });
  }

  // 10. 50 Authentic Ayah -> Surah (from DAILY_AYAH_QUOTES)
  DAILY_AYAH_QUOTES.forEach((aq, idx) => {
    const st = surahByNum.get(aq.surah);
    if (!st) return;
    const correct = `سوورەتا ${st.nameAr}`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allSurahNames, rng);
    items.push({
      id: `ay_${idx + 1}`,
      category: 'quran',
      difficulty: idx % 3 === 0 ? 'easy' : idx % 3 === 1 ? 'medium' : 'hard',
      questionKu: `ئەڤ ئایەتا پیرۆزە «${aq.arabic}» د کیژ سوورەتا قورئانێ دا هاتیە؟`,
      optionsKu,
      correctIndex,
      explanationKu: aq.badini,
      sourceKu: `قورئانا پیرۆز · ${aq.refKu} (تەفسیرا ساناهی)`,
    });
  });

  // 11. 12 Authentic Quranic Duas -> Surah
  QURAN_DUAS.forEach((d, idx) => {
    const st = surahByNum.get(d.surah);
    if (!st) return;
    const correct = `سوورەتا ${st.nameAr}`;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(correct, allSurahNames, rng);
    items.push({
      id: `qd_${idx + 1}`,
      category: 'quran',
      difficulty: 'medium',
      questionKu: `ئەڤ دوعایا قورئانی «${d.arabic}» د کیژ سوورەتێ دا هاتیە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `${d.kurdish} (${st.nameAr}: ${d.ayah}).`,
      sourceKu: `قورئانا پیرۆز · ${st.nameAr}: ${d.ayah}`,
    });
  });

  // 12. 99 Names of Allah -> Badini meaning
  const allNameMeanings = NAMES_OF_ALLAH.map((n) => n.badini);
  for (const n of NAMES_OF_ALLAH) {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(n.badini, allNameMeanings, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `nm_${n.number}`,
      category: 'aqidah',
      difficulty: n.number <= 25 ? 'easy' : n.number <= 65 ? 'medium' : 'hard',
      questionKu: `مانا ناڤێ پیرۆزێ خودێ «${n.arabic}» ب بادینی چییە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `ناڤێ «${n.arabic}» (ژ ٩٩ ناڤێن خودێ) مانا وێ: ${n.badini}.`,
      sourceKu: 'أسماء الله الحسنى · صحیح البخاري و مسلم',
    });
  }

  // 13. Reverse: Unique Badini meaning -> Name of Allah
  const nameMeaningFreq = new Map<string, number>();
  for (const n of NAMES_OF_ALLAH) {
    const k = n.badini.trim();
    nameMeaningFreq.set(k, (nameMeaningFreq.get(k) ?? 0) + 1);
  }
  const allAllahNames = NAMES_OF_ALLAH.map((n) => n.arabic);
  for (const n of NAMES_OF_ALLAH) {
    if ((nameMeaningFreq.get(n.badini.trim()) ?? 0) !== 1) continue;
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(n.arabic, allAllahNames, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `mn_${n.number}`,
      category: 'aqidah',
      difficulty: n.number <= 25 ? 'easy' : 'medium',
      questionKu: `کیژ ژ ناڤێن پیرۆزێن خودێ مانا «${n.badini}» ددەت؟`,
      optionsKu,
      correctIndex,
      explanationKu: `«${n.arabic}» مانا وێ: ${n.badini}.`,
      sourceKu: 'أسماء الله الحسنى · تەفسیرا ناڤێن خودێ',
    });
  }

  // 14. 25 Authentic Sahih Hadiths -> Meaning/Lesson match
  const allHadithLessons = SAHIH_HADITHS.map((h) => h.badini);
  for (const h of SAHIH_HADITHS) {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(h.badini, allHadithLessons, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `hd_${h.id}`,
      category: 'aqidah',
      difficulty: h.id <= 10 ? 'easy' : 'medium',
      questionKu: `مانا ڕاست یا ڤێ فەرموودا صحیح چییە: «${h.arabic}»؟`,
      optionsKu,
      correctIndex,
      explanationKu: `${h.wisdomKu}`,
      sourceKu: h.source,
    });
  }

  // 15. 12 Hijri Months order
  const allHijriMonthNames = HIJRI_MONTHS_AND_OCCASIONS.map((m) => m.nameKu);
  for (const m of HIJRI_MONTHS_AND_OCCASIONS) {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(m.nameKu, allHijriMonthNames, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `hm_${m.month}`,
      category: 'seerah',
      difficulty: m.month === 1 || m.month === 9 || m.month === 10 || m.month === 12 ? 'easy' : 'medium',
      questionKu: `هەیڤا هەژمار ${m.month} د سالنامەیا کۆچی (ئیسلامی) دا کیژکە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `هەیڤا ${m.month}: ${m.nameKu} (${m.nameAr}). ${m.occasionKu}.`,
      sourceKu: 'سالنامەیا کۆچی · ئوم ئولقورا',
    });
  }

  // 16. 11 Blessed Islamic Occasions -> Exact Hijri date
  const allOccasionDates = ISLAMIC_BLESSED_OCCASIONS.map((o) => o.hijriLabelKu);
  ISLAMIC_BLESSED_OCCASIONS.forEach((o, idx) => {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(o.hijriLabelKu, allOccasionDates, rng);
    if (optionsKu.length < 4) return;
    items.push({
      id: `occ_${idx + 1}`,
      category: 'seerah',
      difficulty: 'medium',
      questionKu: `بۆنەیا پیرۆز یا «${o.titleKu}» ل کیژ ڕۆژا سالنامەیا کۆچی دهێتە زاندن؟`,
      optionsKu,
      correctIndex,
      explanationKu: `${o.titleKu} (${o.hijriLabelKu}): ${o.virtueKu}.`,
      sourceKu: 'سالنامەیا کۆچی · مێژوویا ئیسلامێ',
    });
  });

  // 17. 8 Core Seerah Timeline dates
  const allSeerahYears = SEERAH_TIMELINE.map((e) => e.year);
  SEERAH_TIMELINE.forEach((e, idx) => {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(e.year, allSeerahYears, rng);
    if (optionsKu.length < 4) return;
    items.push({
      id: `st_${idx + 1}`,
      category: 'seerah',
      difficulty: idx < 4 ? 'easy' : 'medium',
      questionKu: `ڕوودانا مێژوویی یا «${e.titleKu}» ل چ سالەکێ بوو؟`,
      optionsKu,
      correctIndex,
      explanationKu: e.summaryKu,
      sourceKu: 'الرحيق المختوم (المباركفوري) · سيرة ابن هشام',
    });
  });

  // 18. 5 Tajweed Rules Quiz
  for (const tq of TAJWEED_QUIZ) {
    items.push({
      id: `tj_${tq.id}`,
      category: 'quran',
      difficulty: 'medium',
      questionKu: `${tq.questionKu} (${tq.arabicSnippet})`,
      optionsKu: tq.options,
      correctIndex: tq.correctIndex,
      explanationKu: tq.explanationKu,
      sourceKu: 'زانستێ تەجویدێ (أحكام التجويد)',
    });
  }

  // 19. 5 Prayer Rakats Timing/Structure
  const allPrayerTimings = PRAYER_RAKATS_TABLE.map((p) => p.timeNoteKu);
  for (const p of PRAYER_RAKATS_TABLE) {
    const { optionsKu, correctIndex } = buildOptionsWithCorrect(p.timeNoteKu, allPrayerTimings, rng);
    if (optionsKu.length < 4) continue;
    items.push({
      id: `pr_${p.id}`,
      category: 'fiqh',
      difficulty: 'easy',
      questionKu: `دەمێ شەرعی یێ «${p.nameKu}» کیژکە؟`,
      optionsKu,
      correctIndex,
      explanationKu: `${p.nameKu}: فەرز ${p.fard} · سوننەتا بەری وێ: ${p.sunnahBefore} · پشتی وێ: ${p.sunnahAfter}.`,
      sourceKu: 'الدرر البهية (الإمام الشوكاني) · صحیح مسلم',
    });
  }

  return items;
}

export const ALL_QUIZ_QUESTIONS: AdultQuizQuestion[] = buildAllQuizQuestions();
export const TOTAL_QUIZ_COUNT: number = ALL_QUIZ_QUESTIONS.length;
