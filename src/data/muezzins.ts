export interface MuezzinOption {
  id: string;
  nameKu: string;
  locationKu: string;
  url: string;
  fallbackUrl: string;
  localUrl: string;
  androidChannelId: string;
  androidSound: string;
}

export const MUEZZIN_LIST: MuezzinOption[] = [
  {
    id: 'ahmad-alnufais',
    nameKu: 'ئەحمەد ئەلنەفیس (أحمد النفيس)',
    locationKu: 'کوێت · دەنگەکێ زۆر ئارام و خۆشوع',
    url: '/audio/adhan/adhan_alnufais.mp3',
    fallbackUrl: 'https://www.haii3alslah.com/audio/526/haii3alslah936584.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
  },
  {
    id: 'mansoor-zahrani',
    nameKu: 'مەنسوور ئەلزەهرانی (منصور الزهراني)',
    locationKu: 'حیجاز · مەقامێ حیجازی یێ ناڤدار',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah536584.mp3',
    fallbackUrl: 'https://archive.org/download/tvquran.com01.athan_202003/TvQuran.com__01.athan.mp3',
    localUrl: '/audio/adhan/adhan_makkah.mp3',
    androidChannelId: 'adhan_v2_makkah',
    androidSound: 'adhan_makkah.mp3',
  },
  {
    id: 'ali-mulla',
    nameKu: 'شێخ عەلی ئەحمەد مەللا (علي أحمد ملا)',
    locationKu: 'المسجد الحرام · بانگبێژێ دیرۆکیێ مەککێ',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/047--.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
    localUrl: '/audio/adhan/adhan_makkah.mp3',
    androidChannelId: 'adhan_v2_makkah',
    androidSound: 'adhan_makkah.mp3',
  },
  {
    id: 'alafasy',
    nameKu: 'میشاری ڕاشد ئەلعەفاسی',
    locationKu: 'مزگەفتا مەزن · کوێت',
    url: '/audio/adhan/adhan_alafasy.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
    localUrl: '/audio/adhan/adhan_alafasy.mp3',
    androidChannelId: 'adhan_v2_alafasy',
    androidSound: 'adhan_alafasy.mp3',
  },
  {
    id: 'abdulbasit',
    nameKu: 'شێخ عەبدولباست عەبدوسەمەد',
    locationKu: 'مصر · دەنگێ زێڕین و خۆشوع',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/017-_-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
  },
  {
    id: 'suraihi',
    nameKu: 'عەبدولمەجید ئەلسورەیحی',
    locationKu: 'المسجد النبوي · مەدینە',
    url: '/audio/adhan/adhan_madinah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    localUrl: '/audio/adhan/adhan_madinah.mp3',
    androidChannelId: 'adhan_v2_madinah',
    androidSound: 'adhan_madinah.mp3',
  },
  {
    id: 'qatami',
    nameKu: 'ناسر ئەلقەتامی',
    locationKu: 'ڕیاز · مەقامەکێ نەرم و دلڤەکەر',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah636584.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
  },
  {
    id: 'makkah-fajr',
    nameKu: 'بانگێ مەککەیا پیرۆز (فەجر)',
    locationKu: 'المسجد الحرام · مەککە',
    url: '/audio/adhan/adhan_makkah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    localUrl: '/audio/adhan/adhan_makkah.mp3',
    androidChannelId: 'adhan_v2_makkah',
    androidSound: 'adhan_makkah.mp3',
  },
  {
    id: 'madinah',
    nameKu: 'بانگێ مەدینەیا منەوەرە',
    locationKu: 'المسجد النبوي · مەدینە',
    url: '/audio/adhan/adhan_madinah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    localUrl: '/audio/adhan/adhan_madinah.mp3',
    androidChannelId: 'adhan_v2_madinah',
    androidSound: 'adhan_madinah.mp3',
  },
  {
    id: 'aqsa',
    nameKu: 'بانگێ مزگەفتا ئەقسا (ناجی قەزاز)',
    locationKu: 'المسجد الأقصى · قودس',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/045--.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a6.mp3',
    localUrl: '/audio/adhan/adhan_makkah.mp3',
    androidChannelId: 'adhan_v2_makkah',
    androidSound: 'adhan_makkah.mp3',
  },
  {
    id: 'daghriri',
    nameKu: 'حەمەد ئەلدەغریری',
    locationKu: 'عەرەبستانا سعوودی · دەنگەکێ نەرم',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah136584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
  },
  {
    id: 'failakawi',
    nameKu: 'یاسر ئەلفەیلەکاوی',
    locationKu: 'کوێت · مەقامێ کورد / حیجاز',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah736584.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a8.mp3',
    localUrl: '/audio/adhan/adhan_alafasy.mp3',
    androidChannelId: 'adhan_v2_alafasy',
    androidSound: 'adhan_alafasy.mp3',
  },
  {
    id: 'minshawi',
    nameKu: 'شێخ محەمەد سدیق ئەلمینشاوی',
    locationKu: 'مصر · دەنگێ پڕ خشوع',
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/048-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
    localUrl: '/audio/adhan/adhan_madinah.mp3',
    androidChannelId: 'adhan_v2_madinah',
    androidSound: 'adhan_madinah.mp3',
  },
  {
    id: 'hijazi',
    nameKu: 'مەحموود حەجازی',
    locationKu: 'قاهرە · تۆمارەکا زلال و جوان',
    url: 'https://www.haii3alslah.com/audio/526/haii3alslah836584.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Majed_al_Hamathani_Adhan.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
  },
];

export const DUA_AFTER_ADHAN_AUDIO = '/audio/adhan/dua_after_adhan.mp3';

export type PrayerAdhanKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type PerPrayerMuezzins = Partial<Record<PrayerAdhanKey, string>>;

const PRAYER_MUEZZIN_MAP_KEY = 'quran_prayer_muezzins';

export function getPrayerMuezzinMap(): PerPrayerMuezzins {
  try {
    const raw = localStorage.getItem(PRAYER_MUEZZIN_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: PerPrayerMuezzins = {};
    (['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).forEach((k) => {
      const val = parsed[k];
      if (typeof val === 'string' && MUEZZIN_LIST.some((m) => m.id === val)) {
        clean[k] = val;
      }
    });
    return clean;
  } catch {
    return {};
  }
}

export function savePrayerMuezzinMap(map: PerPrayerMuezzins): void {
  try {
    localStorage.setItem(PRAYER_MUEZZIN_MAP_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event('adhan-settings-updated'));
  } catch {
    // ignore
  }
}

export function getMuezzinForPrayer(
  prayerKey: PrayerAdhanKey,
  defaultMuezzinId?: string
): MuezzinOption {
  const customMap = getPrayerMuezzinMap();
  let primaryId = defaultMuezzinId;
  if (!primaryId) {
    try {
      primaryId = localStorage.getItem('quran_muezzin') || MUEZZIN_LIST[0].id;
    } catch {
      primaryId = MUEZZIN_LIST[0].id;
    }
  }
  const resolvedId = customMap[prayerKey] || primaryId;
  return MUEZZIN_LIST.find((m) => m.id === resolvedId) ?? MUEZZIN_LIST[0];
}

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
