const config = {
  appId: 'com.quransanctuary.app',
  appName: 'قورئانا پیرۆز',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: 'never',
    preferredContentMode: 'mobile',
    backgroundColor: '#04110e',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#04110e',
      overlaysWebView: false,
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#04110e',
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_quran',
      iconColor: '#EFD077',
      sound: 'adhan_alnufais.mp3',
    },
  },
};

export default config;
