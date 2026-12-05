import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Compass,
  Loader2,
  MapPin,
  Moon,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Sun,
  Volume2,
} from 'lucide-react';
import { CityPreset, PrayerTimesData, UILanguage } from '../types/quran';
import { Translations } from '../data/i18n';
import {
  CITY_PRESETS,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  fetchPrayerTimesByCity,
  fetchPrayerTimesByCoords,
} from '../services/prayerApi';

import {
  DUA_AFTER_ADHAN_AUDIO,
  MUEZZIN_LIST,
  MuezzinOption,
  formatTime12h,
} from '../data/muezzins';

interface PrayerQiblaViewProps {
  lang: UILanguage;
  t: Translations;
  onTriggerTestAdhan?: (prayerLabel: string, muezzinId: string) => void;
}

function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = ((h * 60 + m + minutesToAdd) % (24 * 60) + 24 * 60) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function computeNightMilestones(maghrib: string, fajr: string) {
  const [mh, mm] = maghrib.split(':').map(Number);
  const [fh, fm] = fajr.split(':').map(Number);
  if (Number.isNaN(mh) || Number.isNaN(fh)) return null;

  const maghribMins = mh * 60 + mm;
  const fajrMins = fh * 60 + fm + 24 * 60;
  const nightDuration = fajrMins - maghribMins;

  const formatMins = (total: number) => {
    const normalized = ((Math.round(total) % (24 * 60)) + 24 * 60) % (24 * 60);
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return {
    midnight: formatMins(maghribMins + nightDuration / 2),
    lastThird: formatMins(fajrMins - nightDuration / 3),
  };
}

export const PrayerQiblaView: React.FC<PrayerQiblaViewProps> = ({
  lang,
  t,
  onTriggerTestAdhan,
}) => {
  const [selectedCity, setSelectedCity] = useState<CityPreset>(CITY_PRESETS[0]);
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const [selectedMuezzinId, setSelectedMuezzinId] = useState<string>(() => {
    try {
      return localStorage.getItem('quran_muezzin') || MUEZZIN_LIST[0].id;
    } catch {
      return MUEZZIN_LIST[0].id;
    }
  });
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanBuffering, setAdhanBuffering] = useState(false);
  const [adhanError, setAdhanError] = useState(false);
  const [duaPlaying, setDuaPlaying] = useState(false);
  const [autoAdhanEnabled, setAutoAdhanEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('quran_auto_adhan');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const triedFallbackRef = useRef(false);

  const selectedMuezzin = useMemo(
    () => MUEZZIN_LIST.find((m) => m.id === selectedMuezzinId) ?? MUEZZIN_LIST[0],
    [selectedMuezzinId]
  );

  useEffect(() => {
    try {
      localStorage.setItem('quran_muezzin', selectedMuezzinId);
      window.dispatchEvent(new Event('adhan-settings-updated'));
    } catch {
      // ignore
    }
  }, [selectedMuezzinId]);

  useEffect(() => {
    try {
      localStorage.setItem('quran_auto_adhan', String(autoAdhanEnabled));
      window.dispatchEvent(new Event('adhan-settings-updated'));
    } catch {
      // ignore
    }
  }, [autoAdhanEnabled]);

  const loadByCity = async (preset: CityPreset) => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchPrayerTimesByCity(preset);
      setPrayerData(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadByCity(selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stopDuaAudio = () => {
    if (duaAudioRef.current) {
      duaAudioRef.current.pause();
      setDuaPlaying(false);
    }
  };

  const stopAdhanAudio = () => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
    }
    setAdhanPlaying(false);
    setAdhanBuffering(false);
  };

  const playMuezzin = async (muezzin: MuezzinOption) => {
    stopDuaAudio();
    const audio = adhanAudioRef.current;
    if (!audio) return;

    triedFallbackRef.current = false;
    setAdhanError(false);
    setAdhanBuffering(true);
    audio.src = muezzin.url;
    audio.load();
    try {
      await audio.play();
      setAdhanPlaying(true);
      setAdhanBuffering(false);
    } catch {
      // Try fallback immediately
      triedFallbackRef.current = true;
      audio.src = muezzin.fallbackUrl;
      audio.load();
      try {
        await audio.play();
        setAdhanPlaying(true);
        setAdhanBuffering(false);
      } catch {
        setAdhanPlaying(false);
        setAdhanBuffering(false);
        setAdhanError(true);
      }
    }
  };

  const toggleAdhanPreview = () => {
    if (adhanPlaying) {
      stopAdhanAudio();
    } else {
      playMuezzin(selectedMuezzin);
    }
  };

  const toggleDuaAfterAdhan = async () => {
    stopAdhanAudio();
    const audio = duaAudioRef.current;
    if (!audio) return;
    if (duaPlaying) {
      audio.pause();
      setDuaPlaying(false);
      return;
    }
    audio.src = DUA_AFTER_ADHAN_AUDIO;
    audio.load();
    try {
      await audio.play();
      setDuaPlaying(true);
    } catch {
      setDuaPlaying(false);
    }
  };

  const handleToggleAutoAdhan = async () => {
    const next = !autoAdhanEnabled;
    setAutoAdhanEnabled(next);
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        setNotifStatus(res);
      } catch {
        // ignore
      }
    }
  };

  const handleTestAdhanAndNotif = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        setNotifStatus(res);
      } catch {
        // ignore
      }
    }
    const label = nextPrayerInfo?.label ?? 'نڤێژ';
    if (onTriggerTestAdhan) {
      stopAdhanAudio();
      onTriggerTestAdhan(label, selectedMuezzin.id);
    } else {
      playMuezzin(selectedMuezzin);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    setError(false);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await fetchPrayerTimesByCoords(
            pos.coords.latitude,
            pos.coords.longitude,
            'GPS'
          );
          setPrayerData(data);
        } catch {
          setError(true);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
      }
    );
  };

  const handleEnableCompass = async () => {
    const devOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (devOrient && typeof devOrient.requestPermission === 'function') {
      try {
        const state = await devOrient.requestPermission();
        if (state !== 'granted') return;
      } catch {
        return;
      }
    }

    const listener = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as unknown as { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number') {
        setDeviceHeading(webkitHeading);
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading(360 - event.alpha);
      }
    };

    window.addEventListener('deviceorientation', listener, true);
    setCompassActive(true);
  };

  const qiblaBearing = useMemo(() => {
    const lat = prayerData?.latitude ?? selectedCity.lat;
    const lng = prayerData?.longitude ?? selectedCity.lng;
    return calculateQiblaBearing(lat, lng);
  }, [prayerData, selectedCity]);

  const distanceKm = useMemo(() => {
    const lat = prayerData?.latitude ?? selectedCity.lat;
    const lng = prayerData?.longitude ?? selectedCity.lng;
    return calculateDistanceToKaabaKm(lat, lng);
  }, [prayerData, selectedCity]);

  const prayerRows = useMemo(() => {
    if (!prayerData) return [];
    return [
      { key: 'Fajr', label: t.fajr, time: prayerData.timings.Fajr },
      { key: 'Sunrise', label: t.sunrise, time: prayerData.timings.Sunrise },
      { key: 'Dhuhr', label: t.dhuhr, time: prayerData.timings.Dhuhr },
      { key: 'Asr', label: t.asr, time: prayerData.timings.Asr },
      { key: 'Maghrib', label: t.maghrib, time: prayerData.timings.Maghrib },
      { key: 'Isha', label: t.isha, time: prayerData.timings.Isha },
    ];
  }, [prayerData, t]);

  const nightMilestones = useMemo(() => {
    if (!prayerData) return null;
    return computeNightMilestones(prayerData.timings.Maghrib, prayerData.timings.Fajr);
  }, [prayerData]);

  const duhaStartTime = useMemo(() => {
    if (!prayerData) return null;
    return addMinutesToTime(prayerData.timings.Sunrise, 15);
  }, [prayerData]);

  const nextPrayerInfo = useMemo(() => {
    if (!prayerRows.length) return null;
    const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const obligatory = prayerRows.filter((r) => r.key !== 'Sunrise');

    for (let i = 0; i < obligatory.length; i++) {
      const row = obligatory[i];
      const [h, m] = row.time.split(':').map(Number);
      const targetSecs = h * 3600 + m * 60;
      if (targetSecs > nowSecs) {
        const prevRow = i > 0 ? obligatory[i - 1] : obligatory[obligatory.length - 1];
        const [ph, pm] = prevRow.time.split(':').map(Number);
        let prevSecs = ph * 3600 + pm * 60;
        if (i === 0) prevSecs -= 24 * 3600;
        const totalWindow = Math.max(1, targetSecs - prevSecs);
        const progressPct = Math.min(100, Math.max(0, Math.round(((nowSecs - prevSecs) / totalWindow) * 100)));

        const diff = targetSecs - nowSecs;
        const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const secs = String(diff % 60).padStart(2, '0');
        return { label: row.label, time: row.time, countdown: `${hrs}:${mins}:${secs}`, progressPct };
      }
    }

    const fajr = obligatory[0];
    const isha = obligatory[obligatory.length - 1];
    const [fh, fm] = fajr.time.split(':').map(Number);
    const [ih, im] = isha.time.split(':').map(Number);
    const fajrNextSecs = fh * 3600 + fm * 60 + 24 * 3600;
    const ishaSecs = ih * 3600 + im * 60;
    const diff = fajrNextSecs - nowSecs;
    const totalWindow = Math.max(1, fajrNextSecs - ishaSecs);
    const progressPct = Math.min(100, Math.max(0, Math.round(((nowSecs - ishaSecs) / totalWindow) * 100)));
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    return { label: fajr.label, time: fajr.time, countdown: `${hrs}:${mins}:${secs}`, progressPct };
  }, [now, prayerRows]);

  const compassRotation = deviceHeading !== null ? qiblaBearing - deviceHeading : qiblaBearing;
  const isAlignedToQibla =
    deviceHeading !== null &&
    Math.abs(((qiblaBearing - deviceHeading + 540) % 360) - 180) <= 6;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 space-y-6">
      {/* Real DOM Audio Elements for Reliable Mobile/Web Playback */}
      <audio
        ref={adhanAudioRef}
        preload="none"
        onPlaying={() => {
          setAdhanPlaying(true);
          setAdhanBuffering(false);
          setAdhanError(false);
        }}
        onEnded={() => {
          setAdhanPlaying(false);
          setAdhanBuffering(false);
        }}
        onError={() => {
          const audio = adhanAudioRef.current;
          if (audio && !triedFallbackRef.current) {
            triedFallbackRef.current = true;
            audio.src = selectedMuezzin.fallbackUrl;
            audio.load();
            audio.play().catch(() => {
              setAdhanPlaying(false);
              setAdhanBuffering(false);
              setAdhanError(true);
            });
          } else {
            setAdhanPlaying(false);
            setAdhanBuffering(false);
            setAdhanError(true);
          }
        }}
      />
      <audio
        ref={duaAudioRef}
        preload="none"
        onEnded={() => setDuaPlaying(false)}
        onError={() => setDuaPlaying(false)}
      />

      {/* Header + Location Controls */}
      <div className="emerald-card-featured rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-white">{t.prayerTitle}</h1>
          <p className="text-xs sm:text-sm text-[#c8d4cc]">{t.prayerSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCity.id}
            onChange={(e) => {
              const found = CITY_PRESETS.find((c) => c.id === e.target.value);
              if (found) setSelectedCity(found);
            }}
            aria-label={t.selectCity}
            className="px-3.5 py-2 rounded-full border border-[#c8a951]/35 bg-[#09160e] text-xs sm:text-sm text-white"
          >
            {CITY_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ku' ? c.nameKu : lang === 'ar' ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs sm:text-sm font-bold cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>{t.detectLocation}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAutoAdhan}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border cursor-pointer ${
              autoAdhanEnabled
                ? 'gold-cta border-transparent'
                : 'emerald-card border-[#c8a951]/35 text-[#c8d4cc]'
            }`}
          >
            {autoAdhanEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            <span>
              {autoAdhanEnabled
                ? `بانگ و ئیشعار چالاکە${notifStatus === 'granted' ? ' ✓' : ''}`
                : 'بانگ و ئیشعار'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleTestAdhanAndNotif}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#153122] border border-[#c8a951]/40 text-xs font-semibold text-[#efd077] hover:border-[#efd077] cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>تاقیکرنا ئیشعار و بانگی</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout: Prayer Times + Qibla Compass */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Mosque Visual & Daily Prayer Schedule */}
        <div className="lg:col-span-7 emerald-card rounded-3xl overflow-hidden flex flex-col">
          <div className="relative h-48 sm:h-56 bg-[#09160e]">
            {!bannerError ? (
              <img
                src="/src/assets/images/masjid_arch_banner_1796425006399.jpg"
                alt="Historic mosque marble courtyard arches at twilight"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-950 to-[#07140d]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#07140d] via-black/45 to-transparent p-5 sm:p-6 flex flex-col justify-end text-white space-y-2.5">
              {prayerData && (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#efd077]">
                        {prayerData.hijriDate} · {prayerData.dateReadable}
                      </p>
                      <p className="text-xl font-bold mt-1">
                        {nextPrayerInfo ? `${t.nextPrayer}: ${nextPrayerInfo.label}` : prayerData.city}
                      </p>
                    </div>
                    {nextPrayerInfo && (
                      <div className="px-4 py-2 rounded-2xl gold-cta text-center">
                        <p className="text-[10px] font-bold">{t.timeRemaining}</p>
                        <p className="font-mono-num text-xl sm:text-2xl font-bold tabular-nums">
                          {nextPrayerInfo.countdown}
                        </p>
                      </div>
                    )}
                  </div>

                  {nextPrayerInfo && (
                    <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-[#efd077] transition-all duration-500"
                        style={{ width: `${nextPrayerInfo.progressPct}%` }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 space-y-5">
            {loading ? (
              <div className="py-12 text-center">
                <div className="w-6 h-6 border-2 border-[#efd077] border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : error ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#c8d4cc]">{t.errorLoading}</p>
                <button
                  type="button"
                  onClick={() => loadByCity(selectedCity)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full gold-cta text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.retry}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#c8a951]/15">
                  {prayerRows.map((row) => {
                    const isNext = nextPrayerInfo?.label === row.label;
                    return (
                      <div
                        key={row.key}
                        className={`py-3.5 px-3.5 rounded-xl flex items-center justify-between ${
                          isNext ? 'bg-[#e4ba5a]/15 border border-[#e4ba5a]/50' : ''
                        }`}
                      >
                        <span
                          className={`text-sm font-medium ${
                            isNext ? 'text-[#f3d77f] font-bold' : 'text-[#e8e4d8]'
                          }`}
                        >
                          {row.label}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono-num text-base font-semibold text-white tabular-nums"
                        >
                          {formatTime12h(row.time)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Duha, Midnight & Last Third of Night (12-Hour Format) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                  {duhaStartTime && (
                    <div className="p-3 rounded-2xl bg-[#09160e] border border-[#c8a951]/25 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-[#c8d4cc]">
                        <Sun className="w-4 h-4 text-amber-300" />
                        <span>نڤێژا چاشتێ</span>
                      </div>
                      <span
                        dir="ltr"
                        className="font-mono-num text-xs sm:text-sm font-bold text-[#efd077] tabular-nums"
                      >
                        {formatTime12h(duhaStartTime)}
                      </span>
                    </div>
                  )}

                  {nightMilestones && (
                    <>
                      <div className="p-3 rounded-2xl bg-[#09160e] border border-[#c8a951]/25 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[#c8d4cc]">
                          <Moon className="w-4 h-4 text-sky-300" />
                          <span>نیڤا شەڤێ</span>
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono-num text-xs sm:text-sm font-bold text-[#efd077] tabular-nums"
                        >
                          {formatTime12h(nightMilestones.midnight)}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#09160e] border border-[#c8a951]/25 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[#c8d4cc]">
                          <Moon className="w-4 h-4 text-[#efd077]" />
                          <span>ثلثێ دویماهیێ</span>
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono-num text-xs sm:text-sm font-bold text-[#efd077] tabular-nums"
                        >
                          {formatTime12h(nightMilestones.lastThird)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Qibla Compass */}
        <div className="lg:col-span-5 emerald-card rounded-3xl p-6 flex flex-col justify-between items-center text-center space-y-5">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center justify-center gap-2">
              <Compass className="w-5 h-5 text-[#efd077]" />
              <span>{t.qiblaTitle}</span>
            </h2>
            <p className="text-xs text-[#9eb2a5]">{prayerData?.city ?? selectedCity.nameEn}</p>
            {isAlignedToQibla && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-xs font-bold text-emerald-300 mt-1">
                <Check className="w-3.5 h-3.5" />
                <span>ڕوو ب قیبلێ یە!</span>
              </span>
            )}
          </div>

          <div className="relative w-60 h-60 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full">
              <circle
                cx="110"
                cy="110"
                r="102"
                fill="none"
                stroke={isAlignedToQibla ? '#4ade80' : '#c8a951'}
                strokeOpacity={isAlignedToQibla ? '0.85' : '0.4'}
                strokeWidth="2"
              />
              <circle
                cx="110"
                cy="110"
                r="82"
                fill="none"
                stroke="#c8a951"
                strokeOpacity="0.25"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              <text x="110" y="22" textAnchor="middle" className="fill-[#efd077] text-[11px] font-bold">
                باکور (N)
              </text>
              <text x="110" y="206" textAnchor="middle" className="fill-[#9eb2a5] text-[11px]">
                باشوور (S)
              </text>
              <text x="196" y="114" textAnchor="middle" className="fill-[#9eb2a5] text-[10px]">
                E
              </text>
              <text x="24" y="114" textAnchor="middle" className="fill-[#9eb2a5] text-[10px]">
                W
              </text>

              <g
                style={{
                  transform: `rotate(${compassRotation}deg)`,
                  transformOrigin: '110px 110px',
                  transition: 'transform 220ms ease-out',
                }}
              >
                <polygon points="110,28 118,110 102,110" className="fill-[#f3d77f]" />
                <polygon points="110,192 116,110 104,110" className="fill-[#1c3e2a]" />
                <circle cx="110" cy="110" r="8" className="fill-[#dca842]" />
              </g>
            </svg>
          </div>

          <div className="w-full grid grid-cols-2 gap-3 pt-2 border-t border-[#c8a951]/20">
            <div>
              <p className="text-xs text-[#9eb2a5]">{t.qiblaBearing}</p>
              <p className="font-mono-num text-lg font-bold text-[#efd077] tabular-nums">
                {qiblaBearing.toFixed(1)}°
              </p>
            </div>
            <div>
              <p className="text-xs text-[#9eb2a5]">{t.distanceToKaaba}</p>
              <p className="font-mono-num text-lg font-bold text-white tabular-nums">
                {distanceKm.toLocaleString()} km
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableCompass}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              compassActive
                ? 'gold-cta'
                : 'bg-[#153122] border border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>{compassActive ? t.compassActive : t.enableCompass}</span>
          </button>
        </div>
      </div>

      {/* Muezzin Selector Section (لیستا بانگ هەڵدێران) */}
      <section className="emerald-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-[#efd077]" />
              <span>دەنگێ بانگی و لیستا بانگ هەڵدێران ({MUEZZIN_LIST.length})</span>
            </h2>
            <p className="text-xs text-[#9eb2a5] mt-0.5">
              دەنگێ بانگ هەڵدێرەکێ هەلبژێرە و گوهداری بکە یان بۆ بانگێ خۆکار دیار بکە
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAdhanPreview}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer ${
              adhanPlaying ? 'gold-cta' : 'bg-[#153122] border border-[#e4ba5a]/50 text-[#efd077]'
            }`}
          >
            {adhanBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : adhanPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>
              {adhanBuffering
                ? 'باردبیت...'
                : adhanPlaying
                ? `ڕاوەستاندن (${selectedMuezzin.nameKu})`
                : 'لێدانا بانگێ هەلبژارتی'}
            </span>
          </button>
        </div>

        {adhanError && (
          <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-4 py-2.5">
            پەیوەندیا ئینتەرنێتێ بۆ دەنگی لاوازە؛ بانگ هەڵدێرەکێ دی تاقی بکە یان دووبارە کلیک بکە.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MUEZZIN_LIST.map((m) => {
            const isSelected = m.id === selectedMuezzinId;
            const isThisPlaying = isSelected && adhanPlaying;

            return (
              <div
                key={m.id}
                className={`rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#1b412b] border-[#efd077]'
                    : 'bg-[#09160e]/80 border-[#c8a951]/20 hover:border-[#c8a951]/55'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white leading-snug">{m.nameKu}</span>
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#efd077] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#9eb2a5]">{m.locationKu}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMuezzinId(m.id);
                      if (isThisPlaying) {
                        stopAdhanAudio();
                      } else {
                        playMuezzin(m);
                      }
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      isThisPlaying
                        ? 'gold-cta'
                        : 'bg-[#153122] border border-[#c8a951]/35 text-[#efd077] hover:border-[#efd077]'
                    }`}
                  >
                    {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isThisPlaying ? 'ڕاوەستینە' : 'گوهداری'}</span>
                  </button>

                  {!isSelected && (
                    <button
                      type="button"
                      onClick={() => setSelectedMuezzinId(m.id)}
                      className="px-3 py-1.5 rounded-full bg-[#07140d] border border-white/10 text-[11px] text-[#c8d4cc] hover:text-white cursor-pointer"
                    >
                      هەلبژێرە
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Dua After Adhan */}
        <div className="rounded-2xl bg-[#09160e] border border-[#c8a951]/25 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-[#efd077]">
              دوعایا پشتی بانگی (اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ)
            </span>
            <button
              type="button"
              onClick={toggleDuaAfterAdhan}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                duaPlaying ? 'gold-cta' : 'bg-[#153122] border border-[#c8a951]/35 text-[#efd077]'
              }`}
            >
              {duaPlaying ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{duaPlaying ? 'ڕاوەستینە' : 'گوهداریا دوعایێ'}</span>
            </button>
          </div>
          <p dir="rtl" className="font-quran text-xl sm:text-2xl text-white leading-loose">
            اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ
          </p>
          <p className="text-xs text-[#c8d4cc] leading-relaxed">
            هەچیێ پشتی بانگی ڤێ دوعایێ بێژیت، شەفاعەتا پێغەمبەری ﷺ د ڕۆژا قیامەتێ دا بۆ وی حەلال دبیت (صحيح البخاري).
          </p>
        </div>
      </section>
    </div>
  );
};
