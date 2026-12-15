import type { PropsWithChildren } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

function getExperience(joinedAt?: string | null) {
  if (!joinedAt) return 'Not available';
  const date = new Date(joinedAt);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return `Since ${date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;
}

const sectionIcons = {
  manager: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  service: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  vehicle: { ios: 'scooter', android: 'two_wheeler', web: 'two_wheeler' },
} as const;

function SectionCard({ title, subtitle, icon, badge, badgeStatus = 'success', children }: PropsWithChildren<{ title: string; subtitle: string; icon: keyof typeof sectionIcons; badge?: string; badgeStatus?: 'success' | 'warning' }>) {
  return <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, borderRadius: 20, borderColor: '#E7E9EE', backgroundColor: colors.white, elevation: 2 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}><SymbolView name={sectionIcons[icon]} tintColor={colors.brandRed} size={21} /></View>
      <View style={{ flex: 1, gap: 2 }}><AppText variant="label" style={{ color: '#252A38', fontSize: 15 }}>{title}</AppText><AppText variant="caption" muted>{subtitle}</AppText></View>
      {badge ? <StatusPill label={badge} status={badgeStatus} /> : null}
    </View>
    {children}
  </SurfaceCard>;
}

export default function SkillsServicesScreen() {
  const { draft } = useRegistrationDraft();
  const { data: profile, isLoading: profileLoading } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const unitManager = profile?.assigned_unit_manager;
  const managerInitials = unitManager?.full_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'UM';
  const experience = getExperience(profile?.user.joined_at);
  return <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View style={{ flex: 1, gap: 2 }}><AppText variant="title" style={{ color: colors.white }}>Skills & Services</AppText><AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Your delivery assignment</AppText></View>
      <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}><SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.white} size={22} /></View>
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E7E9EE' }}>
        <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#FFF0F3' }}><SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.brandRed} size={20} /></View>
        <View style={{ flex: 1, gap: 2 }}><AppText variant="label" style={{ color: '#252A38' }}>Your work profile</AppText><AppText variant="caption" muted>Team, service and vehicle details</AppText></View>
      </View>
      <SectionCard title="Unit Manager" subtitle="Your assigned team contact" icon="manager" badge={unitManager ? 'Assigned' : profileLoading ? 'Loading' : 'Not assigned'} badgeStatus={unitManager ? 'success' : 'warning'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 15, backgroundColor: '#F5F6F8' }}>
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.brandRed }}><AppText variant="label" style={{ color: colors.white, fontWeight: '700' }}>{managerInitials}</AppText></View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#252A38' }}>{unitManager?.full_name || (profileLoading ? 'Loading manager...' : 'Unit manager not assigned')}</AppText>
            {unitManager ? <AppText variant="caption" muted>Unit Manager · {unitManager.user_code}{unitManager.mobile_number ? ` · ${unitManager.mobile_number}` : ''}</AppText> : <AppText variant="caption" muted>Manager contact details</AppText>}
          </View>
        </View>
      </SectionCard>
      <SectionCard title="Service details" subtitle="Driver ID, service and experience" icon="service">
        <View style={{ gap: spacing.sm }}>
          <View style={{ gap: 4 }}>
            <AppText variant="label" style={{ color: '#202330' }}>Driver ID</AppText>
            <AppText variant="caption" style={{ color: colors.brandRedDark }} numberOfLines={1}>{profile?.user.user_code || (profileLoading ? 'Loading...' : 'Not available')}</AppText>
          </View>
          <View style={{ gap: 4 }}>
            <AppText variant="label" style={{ color: '#202330' }}>Service</AppText>
            <AppText variant="caption" style={{ color: colors.brandRedDark }}>DMart</AppText>
          </View>
          <View style={{ gap: 4 }}>
            <AppText variant="label" style={{ color: '#202330' }}>Experience</AppText>
            <AppText variant="caption" numberOfLines={2} style={{ color: colors.brandRedDark }}>{experience}</AppText>
          </View>
        </View>
      </SectionCard>
      <SectionCard title="Vehicle details" subtitle="Registered delivery vehicle" icon="vehicle" badge={draft.rc ? 'RC added' : 'RC verified'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1 }}><AppText variant="label" style={{ color: colors.primaryDark }}>Honda Activa</AppText><AppText variant="caption" muted>TS09 EA 4521 · Petrol</AppText></View>
          <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.success} size={20} />
        </View>
      </SectionCard>
    </View>
  </AppScreen>;
}
