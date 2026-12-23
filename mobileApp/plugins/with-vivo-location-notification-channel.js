const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod } = require('@expo/config-plugins');

const SERVICE_FILE = path.join(
  'node_modules',
  'expo-location',
  'android',
  'src',
  'main',
  'java',
  'expo',
  'modules',
  'location',
  'services',
  'LocationTaskService.kt'
);

function patchService(source) {
  if (source.includes('private fun prepareTransportHubChannel(): String')) return source;

  const originalBuilder = `    prepareChannel(mChannelId)\n    val builder = Notification.Builder(this, mChannelId)`;
  if (!source.includes(originalBuilder)) {
    throw new Error('expo-location LocationTaskService changed; refusing to apply an unknown patch.');
  }

  const patchedBuilder = `    val channelId = prepareTransportHubChannel()\n    val builder = Notification.Builder(this, channelId)`;
  source = source.replace(originalBuilder, patchedBuilder);

  const start = source.indexOf('  private fun prepareChannel(id: String?) {');
  const end = source.indexOf('\n  /**\n   * Returns the best available notification icon', start);
  if (start < 0 || end < 0) {
    throw new Error('Could not locate expo-location prepareChannel implementation.');
  }

  const replacement = `  private fun prepareTransportHubChannel(): String {
    val notificationManager = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager
      ?: return TRANSPORTHUB_LOCATION_CHANNEL_ID

    if (tryCreateTransportHubChannel(notificationManager, TRANSPORTHUB_LOCATION_CHANNEL_ID, "Delivery tracking")) {
      return TRANSPORTHUB_LOCATION_CHANNEL_ID
    }
    if (tryCreateTransportHubChannel(notificationManager, TRANSPORTHUB_LOCATION_FALLBACK_CHANNEL_ID, "Location tracking")) {
      return TRANSPORTHUB_LOCATION_FALLBACK_CHANNEL_ID
    }
    throw IllegalStateException("Android could not create a location tracking notification channel")
  }

  private fun tryCreateTransportHubChannel(
    notificationManager: NotificationManager,
    channelId: String,
    channelName: String
  ): Boolean {
    return try {
      if (notificationManager.getNotificationChannel(channelId) == null) {
        val channel = NotificationChannel(channelId, channelName, NotificationManager.IMPORTANCE_LOW)
        channel.description = "Background location notification channel"
        notificationManager.createNotificationChannel(channel)
      }
      true
    } catch (error: IllegalArgumentException) {
      Log.w(TAG, "Device rejected location notification channel '$channelId'; trying a fallback", error)
      false
    }
  }
`;

  source = source.slice(0, start) + replacement + source.slice(end);
  const companion = '    private const val TAG = "LocationTaskService"';
  if (!source.includes(companion)) throw new Error('Could not locate LocationTaskService constants.');
  return source.replace(
    companion,
    `${companion}\n    private const val TRANSPORTHUB_LOCATION_CHANNEL_ID = "transporthub_location"\n    private const val TRANSPORTHUB_LOCATION_FALLBACK_CHANNEL_ID = "transporthub_gps"`
  );
}

async function patchInstalledExpoLocation(projectRoot) {
  const file = path.join(projectRoot, SERVICE_FILE);
  const source = await fs.readFile(file, 'utf8');
  const patched = patchService(source);
  if (patched !== source) await fs.writeFile(file, patched);
}

module.exports = function withVivoLocationNotificationChannel(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      await patchInstalledExpoLocation(config.modRequest.projectRoot);
      return config;
    },
  ]);
};

module.exports.patchInstalledExpoLocation = patchInstalledExpoLocation;
