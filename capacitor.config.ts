import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.shishusneh.app',
  appName: 'Shishu-Sneh',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;