import type { CapacitorConfig } from "@capacitor/cli";

// Set CAPACITOR_SERVER_URL to your deployed web app URL (e.g. the Vercel
// production URL) to point the native shell at the live backend. This keeps a
// single codebase with all server features (API + database) intact.
const remoteUrl = process.env.CAPACITOR_SERVER_URL ?? "";

const config: CapacitorConfig = {
  appId: "io.estatepulse.app",
  appName: "EstatePulse",
  webDir: "www",
  server: {
    ...(remoteUrl ? { url: remoteUrl, cleartext: false } : {}),
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#020617",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
  },
};

export default config;
