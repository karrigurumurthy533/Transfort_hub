import type { PropsWithChildren } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const sectionIcons = {
  manager: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  service: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  vehicle: { ios: 'scooter', android: 'two_wheeler', web: 'two_wheeler' },
} as const;

function SectionCard({ title, subtitle, icon, badge, children }: PropsWithChildren<{ title: string; subtitle: string; icon: keyof typeof sectionIcons; badge: string }>) {
  return <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, borderRadius: 21, borderColor: colors.goldSoft, elevation: 1 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.goldLight }}><SymbolView name={sectionIcons[icon]} tintColor={colors.primary} size={21} /></View>
      <View style={{ flex: 1, gap: 2 }}><AppText variant="label" style={{ color: colors.primaryDark, fontSize: 16 }}>{title}</AppText><AppText variant="caption" muted>{subtitle}</AppText></View>
      <StatusPill label={badge} status="success" />
    </View>
    {children}
  </SurfaceCard>;
}

export default function SkillsServicesScreen() {
  const { draft } = useRegistrationDraft();
  return <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View><AppText variant="eyebrow" style={{ color: colors.goldSoft }}>PROFILE</AppText><AppText variant="title" style={{ color: colors.white }}>Skills & Services</AppText></View>
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
      <AppText variant="caption" muted>Your assigned team, delivery area and vehicle.</AppText>
      <SectionCard title="Manager details" subtitle="Your delivery support contact" icon="manager" badge="Assigned">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 15, backgroundColor: colors.goldLight }}>
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.primaryDark }}><AppText variant="label" style={{ color: colors.white, fontWeight: '700' }}>OM</AppText></View>
          <View style={{ flex: 1, gap: 2 }}><AppText variant="label" style={{ color: colors.primaryDark }}>Operations Manager</AppText><AppText variant="caption" muted>Hyderabad Delivery Team</AppText></View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primary} size={17} />
        </View>
      </SectionCard>
      <SectionCard title="Service details" subtitle="Local delivery" icon="service" badge="Active">
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" muted>SKILLS</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {['Grocery delivery', 'Parcel delivery'].map((skill) => <View key={skill} style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 999, backgroundColor: colors.goldLight }}><AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '600' }}>{skill}</AppText></View>)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1, minHeight: 68, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: 15, backgroundColor: colors.surfaceMuted, gap: 3 }}><AppText variant="caption" muted>PICKUP AREA</AppText><AppText variant="label" style={{ color: colors.primaryDark }}>Madhapur</AppText></View>
          <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor={colors.primary} size={17} />
          <View style={{ flex: 1, minHeight: 68, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: 15, backgroundColor: colors.surfaceMuted, gap: 3 }}><AppText variant="caption" muted>DELIVERY AREA</AppText><AppText variant="label" style={{ color: colors.primaryDark }}>Kondapur</AppText></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}><SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor={colors.primary} size={15} /><AppText variant="caption" muted>Hyderabad, Telangana</AppText></View>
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
