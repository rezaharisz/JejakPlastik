// APP_ENV picks the build flavor: staging (default) or prod. It is set by the npm scripts
// (npm run android:setup:<staging|prod>, then npm run android), like scwms-app.
//   staging -> com.rezadev.jejakplastikbeta, "JejakPlastik Beta", icon with a BETA badge
//   prod    -> com.rezadev.jejakplastik,     "JejakPlastik"
// Icons are rendered from src/assets/app-icons/logo-mark.js with `npm run icons`.
const APP_ENV = process.env.APP_ENV ?? 'staging';
const ICONS = './src/assets/app-icons';

const FLAVORS = {
  staging: {
    name: 'JejakPlastik Beta',
    bundleId: 'com.rezadev.jejakplastikbeta',
    scheme: 'jejakplastikbeta',
    icon: `${ICONS}/icon-staging.png`,
    adaptiveIcon: `${ICONS}/adaptive-foreground-staging.png`,
  },
  prod: {
    name: 'JejakPlastik',
    bundleId: 'com.rezadev.jejakplastik',
    scheme: 'jejakplastik',
    icon: `${ICONS}/icon-prod.png`,
    adaptiveIcon: `${ICONS}/adaptive-foreground-prod.png`,
  },
};

const flavor = FLAVORS[APP_ENV];
if (!flavor) {
  throw new Error(`Unknown APP_ENV "${APP_ENV}". Expected one of: ${Object.keys(FLAVORS).join(', ')}`);
}

const BRAND_GREEN = '#1E7F55';

module.exports = {
  expo: {
    name: flavor.name,
    slug: 'jejakplastik',
    scheme: flavor.scheme,
    version: '1.0.0',
    orientation: 'portrait',
    icon: flavor.icon,
    userInterfaceStyle: 'light',
    ios: {
      supportsTablet: false,
      bundleIdentifier: flavor.bundleId,
    },
    android: {
      package: flavor.bundleId,
      icon: flavor.icon,
      adaptiveIcon: {
        foregroundImage: flavor.adaptiveIcon,
        backgroundImage: `${ICONS}/adaptive-background.png`,
        backgroundColor: BRAND_GREEN,
        monochromeImage: `${ICONS}/adaptive-monochrome.png`,
      },
      permissions: ['android.permission.CAMERA'],
    },
    web: {
      favicon: `${ICONS}/favicon.png`,
    },
    plugins: [
      'expo-font',
      'expo-localization',
      'expo-secure-store',
      ['expo-camera', { cameraPermission: 'JejakPlastik memakai kamera untuk memindai kode QR.' }],
      [
        'expo-splash-screen',
        { image: `${ICONS}/splash.png`, imageWidth: 180, resizeMode: 'contain', backgroundColor: BRAND_GREEN },
      ],
      ['./plugins/withCmakeVersion', { version: '3.31.6' }],
      './plugins/withWindowBackground',
    ],
    extra: {
      appEnv: APP_ENV,
    },
  },
};
