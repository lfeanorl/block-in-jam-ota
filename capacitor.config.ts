import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.feanorgames.blockinjam',
  appName: 'Block In Jam',
  webDir: 'dist',
  server: {
    url: 'https://lfeanorl.github.io/block-in-jam-ota/',
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: ['lfeanorl.github.io'],
  },
};

export default config;
