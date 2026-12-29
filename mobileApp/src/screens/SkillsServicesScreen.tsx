import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useQuery } from '@tanstack/react-query';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const NAVY = '#101F42';

function getExperience(joinedAt?: string | null) {
  if (!joinedAt) return 'Not available';
  const date = new Date(joinedAt);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return `Since ${date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;
}

const sectionIcons = {
  manager: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  service: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  vehicle: { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' },
} as const;

function DashboardCard({ title, icon, badge, badgeStatus = 'success', children }: PropsWithChildren<{ title: string; icon: keyof typeof sectionIcons; badge?: string; badgeStatus?: 'success' | 'warning' | 'info' }>) {
  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.cardHeader}>
        <SymbolView name={sectionIcons[icon]} tintColor={NAVY} size={22} />
        <AppText style={styles.cardTitle}>{title}</AppText>
        {badge ? <StatusPill label={badge} status={badgeStatus} /> : null}
      </View>
      {children}
    </SurfaceCard>
  );
}

function DetailRow({ icon, label, value }: { icon: { ios: string; android: string; web: string }; label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <SymbolView name={icon} tintColor="#6E7788" size={17} />
      <AppText style={styles.detailLabel}>{label}</AppText>
      <AppText numberOfLines={2} style={styles.detailValue}>{value}</AppText>
    </View>
  );
}

export default function SkillsServicesScreen() {
  const { draft } = useRegistrationDraft();
  const { data: profile, isLoading: profileLoading } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const unitManager = profile?.assigned_unit_manager;
  const managerInitials = unitManager?.full_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'UM';
  const experience = getExperience(profile?.user.joined_at);
  const vehicleType = profile?.vehicle?.vehicle_type || 'Not provided';
  const vehicleNumber = profile?.vehicle?.vehicle_number || 'Not provided';
  const vehicleStatus = profile?.vehicle?.status?.replaceAll('_', ' ') || (draft.rc ? 'RC added' : 'Not provided');

  return (
    <AppScreen backgroundColor="#F7F8FC" safeAreaColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={styles.scroll} contentStyle={styles.screen} fixedHeader={<DriverHeader title="Skills & Services" />}>
      <View style={styles.content}>
        <DashboardCard title="Manager Details" icon="manager" badge={unitManager ? 'Assigned' : profileLoading ? 'Loading' : 'Not assigned'} badgeStatus={unitManager ? 'info' : 'warning'}>
          <View style={styles.managerTop}>
            <View style={styles.managerAvatar}><AppText style={styles.managerInitials}>{managerInitials}</AppText></View>
            <View style={styles.managerIdentity}>
              <AppText numberOfLines={1} style={styles.managerName}>{unitManager?.full_name || (profileLoading ? 'Loading manager...' : 'Manager not assigned')}</AppText>
              <AppText style={styles.managerRole}>Unit Manager</AppText>
            </View>
            <View style={styles.managerCallIcon}><SymbolView name={{ ios: 'phone.fill', android: 'call', web: 'call' }} tintColor={NAVY} size={19} /></View>
          </View>
          <View style={styles.managerContacts}>
            <DetailRow icon={{ ios: 'phone.fill', android: 'call', web: 'call' }} label="Mobile" value={unitManager?.mobile_number || 'Not provided'} />
            <DetailRow icon={{ ios: 'envelope.fill', android: 'email', web: 'email' }} label="Email" value={unitManager?.email || 'Not provided'} />
          </View>
        </DashboardCard>

        <DashboardCard title="Service Details" icon="service">
          <View style={styles.detailList}>
            <DetailRow icon={{ ios: 'cube.box.fill', android: 'inventory_2', web: 'inventory_2' }} label="Driver ID" value={profile?.user.user_code || (profileLoading ? 'Loading...' : 'Not available')} />
            <DetailRow icon={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} label="Service Type" value="DMart" />
            <DetailRow icon={{ ios: 'clock.fill', android: 'schedule', web: 'schedule' }} label="Experience" value={experience} />
          </View>
        </DashboardCard>

        <DashboardCard title="Vehicle Details" icon="vehicle" badge={vehicleStatus} badgeStatus={profile?.vehicle ? 'success' : 'warning'}>
          <View style={styles.detailList}>
            <DetailRow icon={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }} label="Vehicle Type" value={vehicleType} />
            <DetailRow icon={{ ios: 'number', android: 'pin', web: 'pin' }} label="Vehicle Number" value={vehicleNumber} />
            <DetailRow icon={{ ios: 'person.fill', android: 'person', web: 'person' }} label="Driver" value={profile?.user.full_name || 'Driver'} />
          </View>
        </DashboardCard>
      </View>
    </AppScreen>
  );
}

const styles = {
  scroll: { flexGrow: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 12, backgroundColor: '#F7F8FC' },
  screen: { flexGrow: 1, maxWidth: 600, gap: 0, backgroundColor: '#F7F8FC' },
  content: { flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.md },
  card: { gap: spacing.xs, padding: spacing.sm, borderRadius: 16, borderColor: '#DCE0E8', backgroundColor: colors.white, elevation: 1 },
  cardHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  cardTitle: { flex: 1, color: NAVY, fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  managerTop: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, paddingBottom: 9, borderBottomWidth: 1, borderBottomColor: '#EDF0F4' },
  managerAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#E9EDF4' },
  managerInitials: { color: NAVY, fontSize: 15, fontWeight: '700' as const },
  managerIdentity: { flex: 1, minWidth: 0, gap: 2 },
  managerName: { color: '#1F2736', fontSize: 14, lineHeight: 18, fontWeight: '600' as const },
  managerRole: { color: '#6B7280', fontSize: 12 },
  managerCallIcon: { width: 36, height: 36, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 12, borderWidth: 1, borderColor: '#DDE2EA', backgroundColor: '#F9FAFC' },
  managerContacts: { gap: 2 },
  detailList: { gap: 2 },
  detailRow: { minHeight: 32, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  detailLabel: { width: 86, flexShrink: 0, color: '#687080', fontSize: 11, lineHeight: 15 },
  detailValue: { flex: 1, color: '#202632', fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
};
