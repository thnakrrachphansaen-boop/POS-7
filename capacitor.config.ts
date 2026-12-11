import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thanakorn.pos7.test',
  appName: 'POS-7 ทดลอง',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
