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
    url: 'https://archive.org/download/AdhaN_M_up-by-muslem/017-_-.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
    localUrl: '/audio/adhan/adhan_alnufais.mp3',
    androidChannelId: 'adhan_v2_alnufais',
    androidSound: 'adhan_alnufais.mp3',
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
  qatami: 'ahmad-alnufais',
  daghriri: 'ahmad-alnufais',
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
  return `${h12}:${mStr} ${suffix}`;
}
