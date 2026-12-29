import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { AudioModule } from 'expo-audio';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type DevicePermission = 'location' | 'notifications' | 'camera' | 'microphone';
const permissionCards: { key: DevicePermission; title: string; detail: string; icon: SymbolViewProps['name'] }[] = [
  { key: 'location', title: 'Location', detail: 'Used for driver trip services while using the app.', icon: { ios: 'location.fill', android: 'location_on', web: 'location_on' } },
  { key: 'notifications', title: 'Notifications', detail: 'Receive important trip and account updates.', icon: { ios: 'bell.badge.fill', android: 'notifications', web: 'notifications' } },
  { key: 'camera', title: 'Camera', detail: 'Take pickup and delivery proof photos.', icon: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' } },
  { key: 'microphone', title: 'Microphone', detail: 'Record voice notes and audio updates.', icon: { ios: 'mic.fill', android: 'mic', web: 'mic' } },
] as const;

export default function PermissionsScreen() {
  const router = useRouter();
  const { mobile, returnToLogin } = useLocalSearchParams<{ mobile?: string; returnToLogin?: string }>();
  const [permissionStatus, setPermissionStatus] = useState<Record<DevicePermission, boolean>>({ location: false, notifications: false, camera: false, microphone: false });
  const [requesting, setRequesting] = useState<DevicePermission | null>(null);
  useEffect(() => {
    let mounted = true;
    void Promise.all([
      Location.getForegroundPermissionsAsync(),
      Notifications.getPermissionsAsync(),
      ImagePicker.getCameraPermissionsAsync(),
      AudioModule.getRecordingPermissionsAsync(),
    ])
      .then(([foreground, notifications, camera, microphone]) => {
        if (mounted) setPermissionStatus({
          location: foreground.granted,
          notifications: notifications.granted,
          camera: camera.granted,
          microphone: microphone.granted,
        });
      })
      .catch(() => undefined);
    return () => { mounted = false; };
  }, []);
  const requestPermission = async (key: DevicePermission) => {
    if (requesting) return;
    setRequesting(key);
    try {
      let granted = false;
      if (key === 'notifications') {
        await Notifications.requestPermissionsAsync();
        granted = (await Notifications.getPermissionsAsync()).granted;
      }
      if (key === 'camera') {
        await ImagePicker.requestCameraPermissionsAsync();
        granted = (await ImagePicker.getCameraPermissionsAsync()).granted;
      }
      if (key === 'microphone') {
        await AudioModule.requestRecordingPermissionsAsync();
        granted = (await AudioModule.getRecordingPermissionsAsync()).granted;
      }
      if (key === 'location') {
        await Location.requestForegroundPermissionsAsync();
        granted = (await Location.getForegroundPermissionsAsync()).granted;
      }
      setPermissionStatus((current) => ({ ...current, [key]: granted }));
    } catch {
      Alert.alert('Permission unavailable', 'You can enable this permission later in device settings.');
    } finally {
      setRequesting(null);
    }
  };
  const continueSetup = () => {
    if (returnToLogin === 'true') router.replace('/(auth)/login');
    else router.push({ pathname: '/(auth)/documents', params: { mobile: mobile ?? '' } });
  };

  return (
    <AppScreen backgroundColor={colors.navy} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.white }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xs, backgroundColor: colors.navy }}>
        <AppText variant="title" style={{ color: colors.white }}>Allow permissions</AppText>
        <AppText variant="caption" style={{ color: '#F2F5FC' }}>These settings support trip updates and location-based driver services.</AppText>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.sm, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.white }}>
        {permissionCards.map((item) => (
          <SurfaceCard key={item.title} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 0, shadowColor: colors.white, shadowOpacity: 0.8, shadowRadius: 7, shadowOffset: { width: 0, height: 2 }, elevation: 3, backgroundColor: colors.white }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3D8' }}>
              <SymbolView name={item.icon} tintColor={colors.navy} size={22} />
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="subtitle" style={{ color: colors.navy }}>{item.title}</AppText>
              <AppText variant="caption" muted>{item.detail}</AppText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Allow ${item.title}`} accessibilityState={{ disabled: permissionStatus[item.key] || requesting !== null }} disabled={permissionStatus[item.key] || requesting !== null} onPress={() => void requestPermission(item.key)} style={{ minWidth: 70, alignItems: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 999, backgroundColor: permissionStatus[item.key] ? '#FFF3D8' : colors.navy }}>
              <AppText variant="caption" style={{ color: permissionStatus[item.key] ? colors.navy : colors.white, fontWeight: '700' }}>{requesting === item.key ? '...' : permissionStatus[item.key] ? 'Allowed' : 'Allow'}</AppText>
            </Pressable>
          </SurfaceCard>
        ))}
        <Pressable accessibilityRole="button" onPress={continueSetup} style={({ pressed }) => ({ minHeight: 54, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? '#D97F00' : colors.orange })}>
          <AppText variant="label" style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>Allow & continue</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
