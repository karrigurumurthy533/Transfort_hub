import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function DriverDocumentsScreen() {
  const { draft } = useRegistrationDraft();
  const items = [
    { title: 'Identity document', detail: 'Aadhaar / national ID', file: draft.aadhaar, icon: { ios: 'person.text.rectangle.fill', android: 'badge', web: 'badge' } },
    { title: 'Tax document', detail: 'PAN card', file: draft.pan, icon: { ios: 'doc.text.fill', android: 'description', web: 'description' } },
    { title: 'Vehicle registration', detail: 'Registration certificate', file: draft.rc, icon: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' } },
  ] as const;
  const uploadedCount = items.filter((item) => Boolean(item.file)).length;

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>ACCOUNT</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Documents</AppText>
        </View>
        <SymbolView name={{ ios: 'doc.text.fill', android: 'folder', web: 'folder' }} tintColor={colors.gold} size={23} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' }} tintColor={colors.goldSoft} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>Verification documents</AppText>
            <AppText variant="caption" muted>{uploadedCount} of 3 documents uploaded</AppText>
          </View>
          <StatusPill label={uploadedCount === 3 ? 'Complete' : 'In progress'} status={uploadedCount === 3 ? 'success' : 'warning'} />
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Required documents</AppText>
          <AppText variant="caption" muted>Check the upload status for each item.</AppText>
        </View>
        {items.map((item) => (
          <SurfaceCard key={item.title} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md }}>
            <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.goldLight }}>
              <SymbolView name={item.icon} tintColor={colors.primary} size={23} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{item.title}</AppText>
              <AppText variant="caption" muted numberOfLines={1}>{item.file?.name || item.detail}</AppText>
            </View>
            <StatusPill label={item.file ? 'Uploaded' : 'Pending'} status={item.file ? 'success' : 'warning'} />
          </SurfaceCard>
        ))}
        <AppText variant="caption" muted style={{ textAlign: 'center', marginTop: spacing.xs }}>Document updates are stored locally in this preview.</AppText>
      </View>
    </AppScreen>
  );
}
