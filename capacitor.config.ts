const config = {
  appId: 'com.quransanctuary.app',
  appName: 'قورئانا پیرۆز',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_quran',
      iconColor: '#EFD077',
      sound: 'adhan_alnufais.mp3',
    },
  },
};

export default config;
