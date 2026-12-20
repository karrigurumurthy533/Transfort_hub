import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { AudioModule } from 'expo-audio';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type PermissionKey = 'notifications' | 'camera' | 'audio' | 'location';
type PermissionStatus = 'pending' | 'allowed' | 'denied';
type PermissionItem = { key: PermissionKey; title: string; detail: string; icon: SymbolViewProps['name'] };

const permissionItems: PermissionItem[] = [
  { key: 'notifications', title: 'Notifications', detail: 'Get delivery and account updates.', icon: { ios: 'bell.badge.fill', android: 'notifications', web: 'notifications' } },
  { key: 'camera', title: 'Camera', detail: 'Add pickup and delivery proof photos.', icon: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' } },
  { key: 'audio', title: 'Microphone & speaker', detail: 'Record voice notes; playback uses your speaker.', icon: { ios: 'mic.fill', android: 'mic', web: 'mic' } },
  { key: 'location', title: 'Maps & location', detail: 'Allow location while using and in the background during active deliveries.', icon: { ios: 'location.fill', android: 'location_on', web: 'location_on' } },
];

const initialStatus: Record<PermissionKey, PermissionStatus> = { notifications: 'pending', camera: 'pending', audio: 'pending', location: 'pending' };

export default function DriverPermissionsSetupScreen() {
  const [permissionStatus, setPermissionStatus] = useState(initialStatus);
  const [requesting, setRequesting] = useState<PermissionKey | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      Notifications.getPermissionsAsync().then((value) => value.granted).catch(() => false),
      ImagePicker.getCameraPermissionsAsync().then((value) => value.granted).catch(() => false),
      AudioModule.getRecordingPermissionsAsync().then((value) => value.granted).catch(() => false),
      Location.getForegroundPermissionsAsync().then((value) => value.granted).catch(() => false),
      Location.getBackgroundPermissionsAsync().then((value) => value.granted).catch(() => false),
    ]).then(([notifications, camera, audio, foregroundLocation, backgroundLocation]) => {
      if (!mounted) return;
      setPermissionStatus({
        notifications: notifications ? 'allowed' : 'pending',
        camera: camera ? 'allowed' : 'pending',
        audio: audio ? 'allowed' : 'pending',
        location: foregroundLocation && (Platform.OS === 'web' || backgroundLocation) ? 'allowed' : 'pending',
      });
    });
    return () => { mounted = false; };
  }, []);

  const requestPermission = async (key: PermissionKey) => {
    setRequesting(key);
    try {
      let granted = false;
      if (key === 'notifications') granted = (await Notifications.requestPermissionsAsync()).granted;
      if (key === 'camera') granted = (await ImagePicker.requestCameraPermissionsAsync()).granted;
      if (key === 'audio') granted = (await AudioModule.requestRecordingPermissionsAsync()).granted;
      if (key === 'location') {
        const foreground = await Location.requestForegroundPermissionsAsync();
        if (foreground.granted) {
          if (Platform.OS === 'web') granted = true;
          else granted = (await Location.requestBackgroundPermissionsAsync()).granted;
        }
      }
      setPermissionStatus((current) => ({ ...current, [key]: granted ? 'allowed' : 'denied' }));
    } catch {
      setPermissionStatus((current) => ({ ...current, [key]: 'denied' }));
      Alert.alert('Permission unavailable', 'You can enable this permission later in your device settings.');
    } finally {
      setRequesting(null);
    }
  };

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark, gap: spacing.xs }}>
        <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>ONE LAST STEP</AppText>
        <AppText variant="title" style={{ color: colors.white }}>Set up permissions</AppText>
        <AppText variant="caption" style={{ color: colors.goldSoft }}>Allow the features you need for deliveries.</AppText>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.sm }}>
        {permissionItems.map((item) => {
          const status = permissionStatus[item.key];
          const allowed = status === 'allowed';
          return (
            <SurfaceCard key={item.key} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderColor: allowed ? colors.gold : colors.border }}>
              <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}>
                <SymbolView name={item.icon} tintColor={colors.primary} size={21} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: colors.primaryDark }}>{item.title}</AppText>
                <AppText variant="caption" muted>{item.detail}</AppText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={"Allow " + item.title} disabled={requesting !== null || allowed} onPress={() => void requestPermission(item.key)} style={{ minWidth: 70, alignItems: 'center', paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: allowed ? colors.goldLight : colors.primary }}>
                <AppText variant="caption" style={{ color: allowed ? colors.primary : colors.white, fontWeight: '700' }}>{requesting === item.key ? '...' : allowed ? 'Allowed' : status === 'denied' ? 'Retry' : 'Allow'}</AppText>
              </Pressable>
            </SurfaceCard>
          );
        })}
        <AppText variant="caption" muted style={{ textAlign: 'center' }}>Speaker playback needs no permission. You can change permissions any time in device settings.</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(driver)/select-language')} style={({ pressed }) => ({ minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
          <AppText variant="label" style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>Continue to language</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
