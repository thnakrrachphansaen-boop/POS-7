import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thanakorn.pos7',
  appName: 'SMART POS',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
