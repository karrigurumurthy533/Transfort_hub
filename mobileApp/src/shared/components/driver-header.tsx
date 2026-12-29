import { Image, Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { AppText } from '@/shared/components/app-text';

type DriverHeaderProps = {
  mode?: 'back' | 'menu' | 'brand';
  rightAction?: 'tools' | 'notifications' | 'tools-and-notifications';
  onMenuPress?: () => void;
  onBack?: () => void;
  title?: string;
  rightAccessory?: ReactNode;
};

export function DriverHeader({ mode = 'back', rightAction = 'notifications', onMenuPress, onBack, title, rightAccessory }: DriverHeaderProps) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      {mode !== 'brand' ? <Pressable
        accessibilityRole="button"
        accessibilityLabel={mode === 'menu' ? 'Open menu' : 'Go back'}
        onPress={mode === 'menu' ? onMenuPress : onBack ?? (() => router.back())}
        style={styles.leadingButton}
      >
        <SymbolView name={mode === 'menu' ? { ios: 'line.3.horizontal', android: 'menu', web: 'menu' } : { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={NAVY} size={21} />
      </Pressable> : null}
      {title ? <AppText numberOfLines={1} style={styles.pageTitle}>{title}</AppText> : <Pressable accessibilityRole={mode === 'brand' ? 'button' : undefined} accessibilityLabel={mode === 'brand' ? 'Open menu' : undefined} onPress={mode === 'brand' ? onMenuPress : undefined} style={styles.brandPressable}>
        <Image source={require('../../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam app icon" resizeMode="contain" style={styles.logo} />
        <View style={styles.brandCopy}>
          <AppText style={styles.brandName}>Srirangam</AppText>
          <AppText numberOfLines={1} style={styles.brandTag}>Travels | Logistics | Transport</AppText>
        </View>
      </Pressable>}
      {rightAccessory ?? (rightAction === 'tools-and-notifications' ? <>
        <View style={styles.toolsPill}>
          <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor="#687080" size={16} />
          <AppText style={styles.toolsLabel}>Tools</AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => router.push('/(driver)/(tabs)/notifications')} style={styles.actionButton}>
          <SymbolView name={{ ios: 'bell', android: 'notifications', web: 'notifications' }} tintColor={NAVY} size={21} />
          <View style={styles.notificationDot} />
        </Pressable>
      </> : rightAction === 'notifications' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => router.push('/(driver)/(tabs)/notifications')} style={styles.actionButton}>
          <SymbolView name={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }} tintColor={NAVY} size={21} />
          <View style={styles.notificationDot} />
        </Pressable>
      ) : (
        <View style={styles.toolsPill}>
          <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor="#777777" size={17} />
          <AppText style={styles.toolsLabel}>Tools</AppText>
        </View>
      ))}
    </View>
  );
}

const NAVY = '#101F42';

const styles = StyleSheet.create({
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFFFFF', zIndex: 1, elevation: 1, shadowColor: '#101F42', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 3 } },
  leadingButton: { width: 38, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#E6E9EF', backgroundColor: '#F7F8FC' },
  logo: { width: 46, height: 46, borderRadius: 12 },
  brandPressable: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandCopy: { flex: 1, minWidth: 0 },
  brandName: { color: NAVY, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  brandTag: { color: '#343947', fontSize: 8, lineHeight: 12, fontWeight: '500' },
  pageTitle: { flex: 1, minWidth: 0, color: NAVY, fontSize: 19, lineHeight: 25, fontWeight: '600' },
  actionButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', position: 'relative', borderRadius: 13, borderWidth: 1, borderColor: '#E6E9EF', backgroundColor: '#F7F8FC' },
  notificationDot: { position: 'absolute', top: 7, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: '#E99413', borderWidth: 1, borderColor: '#FFFFFF' },
  toolsPill: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 8, borderRadius: 22, borderWidth: 1, borderColor: '#E7E7EA', backgroundColor: '#FFFFFF' },
  toolsLabel: { color: '#686868', fontSize: 11, fontWeight: '600' },
});
