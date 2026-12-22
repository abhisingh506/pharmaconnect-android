import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.pharmaconnect.app',
  appName: 'PharmaConnect',
  webDir: 'dist',
  backgroundColor: '#eef2f3',
  plugins: { SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' } },
  // The app's pages load from https://localhost, so that address is in the API's Cors:Origins.
  server: { androidScheme: 'https', hostname: 'localhost' },
};

export default config;
