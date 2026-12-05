export interface MuezzinOption {
  id: string;
  nameKu: string;
  locationKu: string;
  url: string;
  fallbackUrl: string;
}

export const MUEZZIN_LIST: MuezzinOption[] = [
  {
    id: 'ahmad-alnufais',
    nameKu: 'ئەحمەد ئەلنەفیس (أحمد النفيس)',
    locationKu: 'کوێت · دەنگەکێ زۆر ئارام و خۆشوع',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah936584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a7.mp3',
  },
  {
    id: 'mansoor-zahrani',
    nameKu: 'مەنسوور ئەلزەهرانی (منصور الزهراني)',
    locationKu: 'حیجاز · مەقامێ حیجازی یێ ناڤدار',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah536584.mp3',
    fallbackUrl: 'https://archive.org/download/tvquran.com01.athan_202003/TvQuran.com__01.athan.mp3',
  },
  {
    id: 'ali-mulla',
    nameKu: 'شێخ عەلی ئەحمەد مەللا (علي أحمد ملا)',
    locationKu: 'المسجد الحرام · بانگبێژێ دیرۆکیێ مەککێ',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/047--.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  },
  {
    id: 'alafasy',
    nameKu: 'میشاری ڕاشد ئەلعەفاسی',
    locationKu: 'مزگەفتا مەزن · کوێت',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah436584.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
  },
  {
    id: 'abdulbasit',
    nameKu: 'شێخ عەبدولباست عەبدوسەمەد',
    locationKu: 'مصر · دەنگێ زێڕین و خۆشوع',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/017-_-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
  },
  {
    id: 'suraihi',
    nameKu: 'عەبدولمەجید ئەلسورەیحی',
    locationKu: 'المسجد النبوي · مەدینە',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah236584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
  },
  {
    id: 'qatami',
    nameKu: 'ناسر ئەلقەتامی',
    locationKu: 'ڕیاز · مەقامەکێ نەرم و دلڤەکەر',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah636584.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
  },
  {
    id: 'makkah-fajr',
    nameKu: 'بانگێ مەککەیا پیرۆز (فەجر)',
    locationKu: 'المسجد الحرام · مەککە',
    url: 'https://archive.org/download/AdhanAlharamAlmakki/adhanalfajr22101435.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'madinah',
    nameKu: 'بانگێ مەدینەیا منەوەرە',
    locationKu: 'المسجد النبوي · مەدینە',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/018-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
  },
  {
    id: 'aqsa',
    nameKu: 'بانگێ مزگەفتا ئەقسا (ناجی قەزاز)',
    locationKu: 'المسجد الأقصى · قودس',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/045--.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a6.mp3',
  },
  {
    id: 'daghriri',
    nameKu: 'حەمەد ئەلدەغریری',
    locationKu: 'عەرەبستانا سعوودی · دەنگەکێ نەرم',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah136584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
  },
  {
    id: 'failakawi',
    nameKu: 'یاسر ئەلفەیلەکاوی',
    locationKu: 'کوێت · مەقامێ کورد / حیجاز',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah736584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a8.mp3',
  },
  {
    id: 'minshawi',
    nameKu: 'شێخ محەمەد سدیق ئەلمینشاوی',
    locationKu: 'مصر · دەنگێ پڕ خشوع',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/048-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
  },
  {
    id: 'hijazi',
    nameKu: 'مەحموود حەجازی',
    locationKu: 'قاهرە · تۆمارەکا زلال و جوان',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah836584.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Majed_al_Hamathani_Adhan.mp3',
  },
];

export const DUA_AFTER_ADHAN_AUDIO =
  'https://archive.org/download/adhan.notifications/Dua_after_Adhan.mp3';

export function formatTime12h(hhmm: string): string {
  const parts = hhmm.split(':');
  if (parts.length < 2) return hhmm;
  const h = Number(parts[0]);
  const mStr = parts[1].slice(0, 2);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}
