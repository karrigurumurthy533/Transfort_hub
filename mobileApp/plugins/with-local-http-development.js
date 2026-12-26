const { withAndroidManifest } = require('@expo/config-plugins');

function withLocalHttpDevelopment(config) {
  if (process.env.APP_ENV !== 'development') return config;

  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error('Could not find the Android application manifest entry for local HTTP development.');
    }

    application.$['android:usesCleartextTraffic'] = 'true';
    return modConfig;
  });
}

module.exports = withLocalHttpDevelopment;
