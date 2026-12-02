import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useAuth } from '@/core/auth/auth-provider';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

function InfoRow({ label, value, icon, last = false }: { label: string; value: string; icon: ComponentProps<typeof SymbolView>['name']; last?: boolean }) {
  return <View style={{ minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.goldLight }}><SymbolView name={icon} tintColor={colors.primary} size={17} /></View>
    <View style={{ flex: 1, gap: 2 }}><AppText variant="caption" muted>{label}</AppText><AppText variant="label" numberOfLines={2} style={{ color: colors.primaryDark }}>{value || 'Not provided'}</AppText></View>
  </View>;
}

export default function DriverPersonalInformationScreen() {
  const { draft } = useRegistrationDraft();
  const { demoDriverName } = useAuth();
  const name = draft.fullName || demoDriverName || 'Rahul Kumar';
  const email = draft.email || 'rahul.kumar@example.com';
  const mobile = draft.mobile || '+91 90000 00000';
  const gender = draft.gender || 'Male';
  const dateOfBirth = draft.dateOfBirth || '12/08/1998';
  const address = draft.address || 'Madhapur, Hyderabad, Telangana';
  return <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View><AppText variant="eyebrow" style={{ color: colors.goldSoft }}>PROFILE</AppText><AppText variant="title" style={{ color: colors.white }}>Personal Information</AppText></View>
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
      <SurfaceCard style={{ padding: spacing.md, borderRadius: 22, gap: spacing.md, borderColor: colors.goldSoft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ width: 74, height: 74, borderRadius: 37, overflow: 'hidden', borderWidth: 3, borderColor: colors.gold, backgroundColor: colors.goldLight }}>
            <Image source={draft.photoUri ? { uri: draft.photoUri } : require('../../assets/images/driver.png')} contentFit="cover" accessibilityLabel={`${name} profile photo`} style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
              <AppText variant="heading" numberOfLines={1} style={{ flexShrink: 1, color: colors.primaryDark, fontSize: 19 }}>{name}</AppText>
              <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.accent} size={18} />
            </View>
            <AppText variant="caption" muted>Delivery Partner</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <SymbolView name={{ ios: 'person.text.rectangle.fill', android: 'account_box', web: 'account_box' }} tintColor={colors.primary} size={14} />
              <AppText variant="caption" style={{ color: colors.primary, fontWeight: '700' }}>PERSONAL PROFILE</AppText>
            </View>
          </View>
        </View>

        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ gap: spacing.xxs }}><AppText variant="eyebrow" style={{ color: colors.primary }}>CONTACT DETAILS</AppText>
          <InfoRow label="Email address" value={email} icon={{ ios: 'envelope.fill', android: 'email', web: 'email' }} />
          <InfoRow label="Mobile number" value={mobile} icon={{ ios: 'phone.fill', android: 'call', web: 'call' }} last />
        </View>

        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ gap: spacing.xxs }}><AppText variant="eyebrow" style={{ color: colors.primary }}>PERSONAL DETAILS</AppText>
          <InfoRow label="Gender" value={gender} icon={{ ios: 'person.fill', android: 'person', web: 'person' }} />
          <InfoRow label="Date of birth" value={dateOfBirth} icon={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} />
          <InfoRow label="Address" value={address} icon={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} last />
        </View>
      </SurfaceCard>
    </View>
  </AppScreen>;
}
