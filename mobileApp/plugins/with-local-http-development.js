const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withLocalHttpDevelopment(config) {
  if (process.env.APP_ENV !== 'development') return config;

  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error('Could not find the Android application manifest entry.');
    }

    application.$ ??= {};
    application.$['android:usesCleartextTraffic'] = 'true';
    return config;
  });
};
