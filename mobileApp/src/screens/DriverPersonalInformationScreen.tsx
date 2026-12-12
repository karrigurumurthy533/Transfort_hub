import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { getDriverProfile, saveDriverPersonalInformation, type DriverPersonalInformationInput } from '@/features/driver-profile/driver-profile-api';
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

function formatJoinedOn(value?: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not available';
  const date = new Date(value);
  const day = Number(new Intl.DateTimeFormat('en-IN', { day: 'numeric', timeZone: 'Asia/Kolkata' }).format(date));
  const month = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' }).format(date);
  const year = new Intl.DateTimeFormat('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(date);
  const suffix = day % 100 >= 11 && day % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[day % 10] || 'th';
  return `${day}${suffix} ${month} ${year}`;
}

export default function DriverPersonalInformationScreen() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [form, setForm] = useState<DriverPersonalInformationInput>({ full_name: '', email: '', mobile_number: '', gender: '', date_of_birth: '', full_address: '' });
  const user = data?.user;
  const name = user?.full_name || 'Driver';
  const joinedOn = formatJoinedOn(user?.joined_at);
  const beginEdit = () => {
    if (!user) return;
    setForm({ full_name: user.full_name || '', email: user.email || '', mobile_number: user.mobile_number || '', gender: user.gender || '', date_of_birth: user.date_of_birth || '', full_address: user.full_address || '' });
    setSaveError('');
    setEditing(true);
  };
  const saveProfile = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await saveDriverPersonalInformation(form);
      await queryClient.invalidateQueries({ queryKey: ['driver-profile'] });
      await refetch();
      setEditing(false);
    } catch (saveFailure) {
      setSaveError(saveFailure instanceof Error ? saveFailure.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };
  const editField = (label: string, field: keyof DriverPersonalInformationInput, multiline = false) => (
    <View key={field} style={{ gap: spacing.xxs }}>
      <AppText variant="caption" muted>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        value={form[field]}
        onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
        autoCapitalize={field === 'email' ? 'none' : field === 'full_name' ? 'words' : 'sentences'}
        keyboardType={field === 'email' ? 'email-address' : field === 'mobile_number' ? 'phone-pad' : 'default'}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        style={{ minHeight: multiline ? 78 : 46, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, color: colors.primaryDark, backgroundColor: colors.surface, textAlignVertical: multiline ? 'top' : 'center' }}
      />
    </View>
  );
  return <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View><AppText variant="eyebrow" style={{ color: colors.goldSoft }}>PROFILE</AppText><AppText variant="title" style={{ color: colors.white }}>Personal Information</AppText></View>
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
      <SurfaceCard style={{ padding: spacing.md, borderRadius: 22, gap: spacing.md, borderColor: colors.goldSoft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ width: 74, height: 74, borderRadius: 37, overflow: 'hidden', borderWidth: 3, borderColor: colors.gold, backgroundColor: colors.goldLight }}>
            {user?.profile_photo_url ? <Image source={{ uri: user.profile_photo_url }} contentFit="cover" accessibilityLabel={`${name} profile photo`} style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.primary} size={30} /></View>}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
              <AppText variant="heading" numberOfLines={1} style={{ flexShrink: 1, color: colors.primaryDark, fontSize: 19 }}>{name}</AppText>
              <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.accent} size={18} />
            </View>
            <AppText variant="caption" muted>Driver</AppText>
          </View>
        </View>

        {!editing ? <>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <View style={{ gap: spacing.xxs }}><AppText variant="eyebrow" style={{ color: colors.primary }}>CONTACT DETAILS</AppText>
            <InfoRow label="Email address" value={user?.email || 'Not provided'} icon={{ ios: 'envelope.fill', android: 'email', web: 'email' }} />
            <InfoRow label="Mobile number" value={user?.mobile_number || 'Not provided'} icon={{ ios: 'phone.fill', android: 'call', web: 'call' }} last />
          </View>
        </> : null}

        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ gap: spacing.xxs }}><AppText variant="eyebrow" style={{ color: colors.primary }}>PERSONAL DETAILS</AppText>
          {editing ? <View style={{ gap: spacing.sm, paddingTop: spacing.xs }}>
            {editField('Full name', 'full_name')}
            {editField('Email address', 'email')}
            {editField('Mobile number', 'mobile_number')}
            {editField('Gender', 'gender')}
            {editField('Date of birth (YYYY-MM-DD)', 'date_of_birth')}
            {editField('Address', 'full_address', true)}
            {saveError ? <AppText variant="caption" style={{ color: colors.danger }}>{saveError}</AppText> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, paddingTop: spacing.xs }}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => { setEditing(false); setSaveError(''); }} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}><AppText variant="label" style={{ color: colors.primaryDark }}>Cancel</AppText></Pressable>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => void saveProfile()} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 12, backgroundColor: saving ? colors.textMuted : colors.primary }}><AppText variant="label" style={{ color: colors.white }}>{saving ? 'Saving…' : 'Save changes'}</AppText></Pressable>
            </View>
          </View> : <>
            <InfoRow label="Gender" value={user?.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'Not provided'} icon={{ ios: 'person.fill', android: 'person', web: 'person' }} />
            <InfoRow label="Date of birth" value={user?.date_of_birth || 'Not provided'} icon={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} />
            <InfoRow label="Address" value={user?.full_address || 'Not provided'} icon={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} last />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, padding: spacing.sm, borderRadius: 14, backgroundColor: colors.goldLight }}>
              <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surface }}><SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={colors.primary} size={18} /></View>
              <View style={{ gap: 2 }}><AppText variant="caption" muted>Joined on</AppText><AppText variant="label" style={{ color: colors.primaryDark }}>{joinedOn}</AppText></View>
            </View>
            <Pressable accessibilityRole="button" disabled={!user} onPress={beginEdit} style={{ width: '100%', minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: 14, backgroundColor: colors.primary }}><AppText variant="label" style={{ color: colors.white }}>Edit Profile</AppText></Pressable>
          </>}
        </View>
        {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {isError ? <View style={{ gap: spacing.sm }}><AppText style={{ color: colors.danger }}>{error instanceof Error ? error.message : 'Could not load driver profile.'}</AppText><Pressable accessibilityRole="button" onPress={() => void refetch()}><AppText variant="label" style={{ color: colors.primary }}>Retry</AppText></Pressable></View> : null}
      </SurfaceCard>
    </View>
  </AppScreen>;
}
