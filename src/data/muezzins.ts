export interface MuezzinOption {
  id: string;
  nameKu: string;
  locationKu: string;
  url: string;
  fallbackUrl: string;
  localUrl: string;
  androidChannelId: string;
  androidSound: string;
  isFajr?: boolean;
}

export const DEFAULT_MAIN_MUEZZIN_ID = 'ahmad-alnufais';
export const DEFAULT_FAJR_MUEZZIN_ID = 'fajr-alafasy';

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
    id: 'alafasy',
    nameKu: 'میشاری ڕاشد ئەلعەفاسی',
    locationKu: 'مزگەفتا مەزن · کوێت',
    url: '/audio/adhan/adhan_alafasy.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
    localUrl: '/audio/adhan/adhan_alafasy.mp3',
    androidChannelId: 'adhan_v2_alafasy',
    androidSound: 'adhan_alafasy.mp3',
  },
  {
    id: 'makkah',
    nameKu: 'بانگێ مەککەیا پیرۆز (شێخ عەلی مەللا)',
    locationKu: 'المسجد الحرام · مەککە',
    url: '/audio/adhan/adhan_makkah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    localUrl: '/audio/adhan/adhan_makkah.mp3',
    androidChannelId: 'adhan_v2_makkah',
    androidSound: 'adhan_makkah.mp3',
  },
  {
    id: 'madinah',
    nameKu: 'بانگێ مەدینەیا منەوەرە (عەبدولمەجید ئەلسورەیحی)',
    locationKu: 'المسجد النبوي · مەدینە',
    url: '/audio/adhan/adhan_madinah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    localUrl: '/audio/adhan/adhan_madinah.mp3',
    androidChannelId: 'adhan_v2_madinah',
    androidSound: 'adhan_madinah.mp3',
  },
  {
    id: 'abdulbasit',
    nameKu: 'شێخ عەبدولباست عەبدوسەمەد',
    locationKu: 'مصر · دەنگێ زێڕین و خۆشوع',
    url: '/audio/adhan/adhan_abdulbasit.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
    localUrl: '/audio/adhan/adhan_abdulbasit.mp3',
    androidChannelId: 'adhan_v2_abdulbasit',
    androidSound: 'adhan_abdulbasit.mp3',
  },
  {
    id: 'qatami',
    nameKu: 'شێخ ناصر القطامي',
    locationKu: 'سعودیە · دەنگەکێ زۆر کاریگەر و خۆشوع',
    url: '/audio/adhan/adhan_qatami.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
    localUrl: '/audio/adhan/adhan_qatami.mp3',
    androidChannelId: 'adhan_v2_qatami',
    androidSound: 'adhan_qatami.mp3',
  },
  {
    id: 'sobhi',
    nameKu: 'إسلام صبحي',
    locationKu: 'مصر · دەنگەکێ نەرم و دڵئارام',
    url: '/audio/adhan/adhan_sobhi.mp3',
    fallbackUrl: 'https://archive.org/download/a.s.i.s.1/Adhan_Sheikh-Islam-Sobhi.mp3',
    localUrl: '/audio/adhan/adhan_sobhi.mp3',
    androidChannelId: 'adhan_v2_sobhi',
    androidSound: 'adhan_sobhi.mp3',
  },
  {
    id: 'deghreri',
    nameKu: 'شێخ حمد الدغريري',
    locationKu: 'سعودیە · دەنگەکێ سافی و خۆش',
    url: '/audio/adhan/adhan_deghreri.mp3',
    fallbackUrl: 'https://archive.org/download/adhan_by_sheikh_muhammad_bin_majid_hakim_fajr/adzan_hamad_degheri.mp3',
    localUrl: '/audio/adhan/adhan_deghreri.mp3',
    androidChannelId: 'adhan_v2_deghreri',
    androidSound: 'adhan_deghreri.mp3',
  },
  {
    id: 'fajr-alafasy',
    nameKu: 'بانگێ سپێدێ: میشاری ئەلعەفاسی',
    locationKu: 'الصلاة خير من النوم · کوێت',
    url: '/audio/adhan/adhan_fajr_alafasy.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
    localUrl: '/audio/adhan/adhan_fajr_alafasy.mp3',
    androidChannelId: 'adhan_v2_fajr_alafasy',
    androidSound: 'adhan_fajr_alafasy.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-makkah',
    nameKu: 'بانگێ سپێدێ: مەککەیا پیرۆز',
    locationKu: 'الصلاة خير من النوم · المسجد الحرام',
    url: '/audio/adhan/adhan_fajr_makkah.mp3',
    fallbackUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/033--.mp3',
    localUrl: '/audio/adhan/adhan_fajr_makkah.mp3',
    androidChannelId: 'adhan_v2_fajr_makkah',
    androidSound: 'adhan_fajr_makkah.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-madinah',
    nameKu: 'بانگێ سپێدێ: مەدینەیا منەوەرە',
    locationKu: 'الصلاة خير من النوم · المسجد النبوي',
    url: '/audio/adhan/adhan_fajr_madinah.mp3',
    fallbackUrl: 'https://archive.org/download/AdhaN_M_up-by-muslem/034--.mp3',
    localUrl: '/audio/adhan/adhan_fajr_madinah.mp3',
    androidChannelId: 'adhan_v2_fajr_madinah',
    androidSound: 'adhan_fajr_madinah.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-qatami',
    nameKu: 'بانگێ سپێدێ: ناصر القطامي',
    locationKu: 'الصلاة خير من النوم · دەنگێ خۆشوع',
    url: '/audio/adhan/adhan_fajr_qatami.mp3',
    fallbackUrl: 'https://archive.org/download/f_mahdy_bn_yousf/%D8%A3%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%81%D8%AC%D8%B1%20%D8%A8%D8%B5%D9%88%D8%AA%20%D9%86%D8%A7%D8%B5%D8%B1%20%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A.mp3',
    localUrl: '/audio/adhan/adhan_fajr_qatami.mp3',
    androidChannelId: 'adhan_v2_fajr_qatami',
    androidSound: 'adhan_fajr_qatami.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-salimi',
    nameKu: 'بانگێ سپێدێ: منصور السالمي',
    locationKu: 'الصلاة خير من النوم · دەنگێ نەرم و ئارام',
    url: '/audio/adhan/adhan_fajr_salimi.mp3',
    fallbackUrl: 'https://archive.org/download/f_mahdy_bn_yousf/%D8%A3%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%81%D8%AC%D8%B1%20%D8%A8%D8%B5%D9%88%D8%AA%20%D9%85%D9%86%D8%B5%D9%88%D8%B1%20%D8%A7%D9%84%D8%B3%D8%A7%D9%84%D9%85%D9%8A.mp3',
    localUrl: '/audio/adhan/adhan_fajr_salimi.mp3',
    androidChannelId: 'adhan_v2_fajr_salimi',
    androidSound: 'adhan_fajr_salimi.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-abdulbasit',
    nameKu: 'بانگێ سپێدێ: عەبدولباست عەبدوسەمەد',
    locationKu: 'الصلاة خير من النوم · دەنگێ زێڕین',
    url: '/audio/adhan/adhan_fajr_abdulbasit.mp3',
    fallbackUrl: 'https://archive.org/download/f_mahdy_bn_yousf/f_abd_el_basset.mp3',
    localUrl: '/audio/adhan/adhan_fajr_abdulbasit.mp3',
    androidChannelId: 'adhan_v2_fajr_abdulbasit',
    androidSound: 'adhan_fajr_abdulbasit.mp3',
    isFajr: true,
  },
  {
    id: 'fajr-yamani',
    nameKu: 'بانگێ سپێدێ: وديع اليمني',
    locationKu: 'الصلاة خير من النوم · دەنگێ سۆزدار',
    url: '/audio/adhan/adhan_fajr_yamani.mp3',
    fallbackUrl: 'https://archive.org/download/f_mahdy_bn_yousf/f_wadea_yamany.mp3',
    localUrl: '/audio/adhan/adhan_fajr_yamani.mp3',
    androidChannelId: 'adhan_v2_fajr_yamani',
    androidSound: 'adhan_fajr_yamani.mp3',
    isFajr: true,
  },
];

export const MAIN_MUEZZINS: MuezzinOption[] = MUEZZIN_LIST.filter((m) => !m.isFajr);
export const FAJR_MUEZZINS: MuezzinOption[] = MUEZZIN_LIST.filter((m) => m.isFajr);

export const DUA_AFTER_ADHAN_AUDIO = '/audio/adhan/dua_after_adhan.mp3';

export type PrayerAdhanKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type PerPrayerMuezzins = Partial<Record<PrayerAdhanKey, string>>;

const PRAYER_MUEZZIN_MAP_KEY = 'quran_prayer_muezzins';

const LEGACY_MUEZZIN_MAP: Record<string, string> = {
  'makkah-fajr': 'fajr-makkah',
  'ali-mulla': 'makkah',
  'mansoor-zahrani': 'makkah',
  aqsa: 'makkah',
  suraihi: 'madinah',
  minshawi: 'madinah',
  daghriri: 'deghreri',
  hijazi: 'ahmad-alnufais',
  failakawi: 'alafasy',
};

export function normalizeMuezzinId(
  id: string | null | undefined,
  fallback = DEFAULT_MAIN_MUEZZIN_ID
): string {
  if (!id) return fallback;
  const mapped = LEGACY_MUEZZIN_MAP[id] ?? id;
  if (MUEZZIN_LIST.some((m) => m.id === mapped)) {
    return mapped;
  }
  return fallback;
}

export function getMuezzinById(id: string | null | undefined): MuezzinOption {
  const normalized = normalizeMuezzinId(id);
  return MUEZZIN_LIST.find((m) => m.id === normalized) ?? MUEZZIN_LIST[0];
}

export function getAutoFajrMuezzinId(mainMuezzinId?: string): string {
  const normalizedMain = normalizeMuezzinId(mainMuezzinId);
  if (normalizedMain === 'makkah') return 'fajr-makkah';
  if (normalizedMain === 'madinah') return 'fajr-madinah';
  if (normalizedMain === 'qatami') return 'fajr-qatami';
  if (normalizedMain === 'abdulbasit') return 'fajr-abdulbasit';
  return DEFAULT_FAJR_MUEZZIN_ID;
}

export function getPrayerMuezzinMap(): PerPrayerMuezzins {
  try {
    const raw = localStorage.getItem(PRAYER_MUEZZIN_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: PerPrayerMuezzins = {};
    (['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).forEach((k) => {
      const val = parsed[k];
      if (typeof val === 'string') {
        const normalized = normalizeMuezzinId(val, '');
        if (normalized) {
          clean[k] = normalized;
        }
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
  let primaryRaw = defaultMuezzinId;
  if (!primaryRaw) {
    try {
      primaryRaw = localStorage.getItem('quran_muezzin') || DEFAULT_MAIN_MUEZZIN_ID;
    } catch {
      primaryRaw = DEFAULT_MAIN_MUEZZIN_ID;
    }
  }
  const primaryId = normalizeMuezzinId(primaryRaw);

  if (prayerKey === 'Fajr') {
    const fajrId = customMap.Fajr
      ? normalizeMuezzinId(customMap.Fajr, DEFAULT_FAJR_MUEZZIN_ID)
      : getAutoFajrMuezzinId(primaryId);
    return MUEZZIN_LIST.find((m) => m.id === fajrId) ?? getMuezzinById(DEFAULT_FAJR_MUEZZIN_ID);
  }

  const resolvedId = customMap[prayerKey]
    ? normalizeMuezzinId(customMap[prayerKey], primaryId)
    : primaryId;
  return getMuezzinById(resolvedId);
}

export function formatTime12h(hhmm: string): string {
  const parts = hhmm.split(':');
  if (parts.length < 2) return hhmm;
  const h = Number(parts[0]);
  const mStr = parts[1].slice(0, 2);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `\u2066${h12}:${mStr} ${suffix}\u2069`;
}
