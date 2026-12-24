import React, { useId } from 'react';

export type PrayerIconKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha' | 'Imsak';

interface PrayerIconProps {
  prayer: PrayerIconKey;
  className?: string;
  active?: boolean;
}

/**
 * Bespoke emerald-and-aged-gold SVG icons tailored for each of the 5 daily prayers
 * plus Imsak/Sunrise with crisp mobile legibility.
 */
const PrayerIconBase: React.FC<PrayerIconProps> = ({
  prayer,
  className = 'w-5 h-5',
  active = false,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');
  const gGold = `pi-${uid}-g`;
  const gGlow = `pi-${uid}-glow`;

  const mainStroke = active ? '#fffdf2' : `url(#${gGold})`;

  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gGold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf4" />
          <stop offset="52%" stopColor="#f6e4b2" />
          <stop offset="100%" stopColor="#d4aa56" />
        </linearGradient>
        <radialGradient id={gGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8dc" stopOpacity={active ? '0.68' : '0.34'} />
          <stop offset="60%" stopColor="#58d5b2" stopOpacity={active ? '0.18' : '0.12'} />
          <stop offset="100%" stopColor="#0f4739" stopOpacity="0" />
        </radialGradient>
      </defs>

      {prayer === 'Fajr' && (
        <>
          <circle cx="14" cy="17" r="9" fill={`url(#${gGlow})`} />
          <path d="M5 19.5H23" stroke={mainStroke} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M8.5 19.5C8.5 16.46 10.96 14 14 14C17.04 14 19.5 16.46 19.5 19.5" stroke={mainStroke} strokeWidth="1.8" strokeLinecap="round" fill={active ? '#fae39c' : '#e5b95b'} fillOpacity="0.28" />
          <path d="M14 7.5V10.5M9.2 10.2L10.8 11.9M18.8 10.2L17.2 11.9" stroke={mainStroke} strokeWidth="1.75" strokeLinecap="round" />
          <path d="M9.5 22.8H18.5" stroke={mainStroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </>
      )}

      {prayer === 'Imsak' && (
        <>
          <circle cx="14" cy="14" r="9.5" fill={`url(#${gGlow})`} />
          <path
            d="M17.8 8.2C14.1 8.4 11.2 11.4 11.2 15.1C11.2 18.8 14.1 21.8 17.8 22C16.7 22.6 15.5 22.9 14.1 22.9C9.3 22.9 5.5 19.1 5.5 14.3C5.5 9.5 9.3 5.7 14.1 5.7C15.5 5.7 16.7 6 17.8 6.6"
            stroke={mainStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={active ? '#fff3c4' : '#e5b95b'}
            fillOpacity="0.25"
          />
          <circle cx="20.2" cy="10.2" r="1.35" fill={active ? '#fff8dc' : '#fae39c'} />
        </>
      )}

      {prayer === 'Sunrise' && (
        <>
          <circle cx="14" cy="16.5" r="9" fill={`url(#${gGlow})`} />
          <path d="M5 19.5H23" stroke={mainStroke} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M8.5 19.5C8.5 16.46 10.96 14 14 14C17.04 14 19.5 16.46 19.5 19.5" fill={active ? '#fff3c4' : '#f0c869'} fillOpacity="0.35" stroke={mainStroke} strokeWidth="1.8" />
          <path d="M14 10.5V6.5M14 6.5L11.6 8.9M14 6.5L16.4 8.9" stroke={mainStroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {prayer === 'Dhuhr' && (
        <>
          <circle cx="14" cy="14" r="10" fill={`url(#${gGlow})`} />
          <circle cx="14" cy="14" r="4.8" fill={active ? '#fff8dc' : '#f0c869'} fillOpacity={active ? '0.45' : '0.32'} stroke={mainStroke} strokeWidth="1.9" />
          <path
            d="M14 4.2V6.6M14 21.4V23.8M4.2 14H6.6M21.4 14H23.8M7.1 7.1L8.8 8.8M19.2 19.2L20.9 20.9M20.9 7.1L19.2 8.8M8.8 19.2L7.1 20.9"
            stroke={mainStroke}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
        </>
      )}

      {prayer === 'Asr' && (
        <>
          <circle cx="15" cy="13.5" r="9.5" fill={`url(#${gGlow})`} />
          <circle cx="15" cy="12.5" r="4.3" fill={active ? '#fff3c4' : '#e5b95b'} fillOpacity="0.3" stroke={mainStroke} strokeWidth="1.85" />
          <path d="M15 4.8V6.4M20.5 7L19.3 8.2M22.7 12.5H21.1M9.5 7L10.7 8.2" stroke={mainStroke} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M4.8 19.8H23.2" stroke={mainStroke} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M7.5 19.8L10.8 16.5L14 19.8" stroke={mainStroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
        </>
      )}

      {prayer === 'Maghrib' && (
        <>
          <circle cx="14" cy="17.5" r="9.5" fill={`url(#${gGlow})`} />
          <path d="M8.4 17.5C8.4 14.41 10.91 11.9 14 11.9C17.09 11.9 19.6 14.41 19.6 17.5" fill={active ? '#ffe79e' : '#e89d42'} fillOpacity="0.38" stroke={mainStroke} strokeWidth="1.85" />
          <path d="M4.5 17.5H23.5" stroke={mainStroke} strokeWidth="1.95" strokeLinecap="round" />
          <path d="M7.5 21H20.5M10.5 24H17.5" stroke={mainStroke} strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
          <path d="M14 6.2V8.7M8.5 9.6L9.9 11M19.5 9.6L18.1 11" stroke={mainStroke} strokeWidth="1.6" strokeLinecap="round" opacity="0.88" />
        </>
      )}

      {prayer === 'Isha' && (
        <>
          <circle cx="13.5" cy="14" r="9.5" fill={`url(#${gGlow})`} />
          <path
            d="M19.6 16.8C18.5 17.3 17.2 17.6 15.9 17.6C11.6 17.6 8.2 14.2 8.2 9.9C8.2 8.5 8.5 7.2 9.1 6.1C6.6 7.5 4.9 10.2 4.9 13.3C4.9 17.9 8.6 21.6 13.2 21.6C16.1 21.6 18.6 20.1 20.1 17.8C19.9 17.5 19.7 17.1 19.6 16.8Z"
            fill={active ? '#fff8dc' : '#f0c869'}
            fillOpacity="0.32"
            stroke={mainStroke}
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          <path d="M20.2 6.2L20.8 7.8L22.4 8.4L20.8 9L20.2 10.6L19.6 9L18 8.4L19.6 7.8Z" fill={active ? '#fff8dc' : '#fae39c'} />
          <circle cx="15.8" cy="11.2" r="1.05" fill={active ? '#fff8dc' : '#fae39c'} />
        </>
      )}
    </svg>
  );
};

export const PrayerIcon = React.memo(PrayerIconBase);
PrayerIcon.displayName = 'PrayerIcon';
