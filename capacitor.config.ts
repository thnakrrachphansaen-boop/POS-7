import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thanakorn.pos7.release2',
  appName: 'POS-7',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
