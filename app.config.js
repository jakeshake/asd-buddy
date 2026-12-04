// Dynamic Expo config. APP_VARIANT=play builds the Google Play edition ("ASD Companion", its own package id).
const play = process.env.APP_VARIANT === 'play' || process.env.EXPO_PUBLIC_EDITION === 'play';

module.exports = ({ config }) => ({
  ...config,
  name: play ? 'ASD Companion' : config.name,
  slug: config.slug,
  scheme: play ? 'asdcompanion' : config.scheme,
  ios: { ...config.ios, bundleIdentifier: play ? 'com.jakeshake.asdcompanion' : config.ios.bundleIdentifier },
  android: {
    ...config.android,
    package: play ? 'com.jakeshake.asdcompanion' : config.android.package,
    ...(play
      ? {
          versionCode: Number(process.env.VERSION_CODE || 1),
          // not needed by a local tracker; keeps the Play permission list minimal
          blockedPermissions: [
            'android.permission.INTERNET',
            'android.permission.POST_NOTIFICATIONS',
            'android.permission.RECEIVE_BOOT_COMPLETED',
            'android.permission.SYSTEM_ALERT_WINDOW',
            'android.permission.READ_EXTERNAL_STORAGE',
            'android.permission.WRITE_EXTERNAL_STORAGE',
          ],
        }
      : {}),
  },
  // the full edition may sync with a home server on the local network over plain http
  plugins: play ? config.plugins : [...config.plugins, ['expo-build-properties', { android: { usesCleartextTraffic: true } }]],
});
