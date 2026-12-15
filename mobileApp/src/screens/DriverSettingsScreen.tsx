import { useState, type ComponentProps } from 'react';
import { Alert, Modal, Pressable, Switch, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const languages = ['Telugu', 'Hindi', 'English', 'Odiya'] as const;

export default function DriverSettingsScreen() {
  const { draft, updateDraft } = useRegistrationDraft();
  const [language, setLanguage] = useState<(typeof languages)[number]>('English');
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [emailEditorOpen, setEmailEditorOpen] = useState(false);
  const [email, setEmail] = useState(draft.email);
  const [tripAlerts, setTripAlerts] = useState(true);
  const [payoutAlerts, setPayoutAlerts] = useState(true);
  const [offers, setOffers] = useState(false);

  const toggles = [
    { title: 'Trip updates', detail: 'Assignments and trip status', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, value: tripAlerts, onValueChange: setTripAlerts },
    { title: 'Payout updates', detail: 'Payments and earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, value: payoutAlerts, onValueChange: setPayoutAlerts },
    { title: 'Offers and incentives', detail: 'Rewards and promotions', icon: { ios: 'gift.fill', android: 'redeem', web: 'redeem' }, value: offers, onValueChange: setOffers },
  ] as const;

  const saveEmail = () => {
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      Alert.alert('Check your email', 'Enter a valid email address to continue.');
      return;
    }
    updateDraft({ email: normalizedEmail });
    setEmailEditorOpen(false);
  };

  const showDeleteAccountInfo = () => {
    Alert.alert('Delete account', 'Account deletion is not available in this preview. Please contact support to continue.');
  };

  const SettingRow = ({ icon, title, detail, onPress, destructive = false }: { icon: ComponentProps<typeof SymbolView>['name']; title: string; detail: string; onPress: () => void; destructive?: boolean }) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderColor: destructive ? '#F0D8D8' : colors.border }}>
        <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: destructive ? '#FFF1F1' : '#FFF0F3' }}>
          <SymbolView name={icon} tintColor={destructive ? colors.danger : colors.brandRed} size={21} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" style={{ color: destructive ? colors.danger : '#252A38' }}>{title}</AppText>
          <AppText variant="caption" muted numberOfLines={1}>{detail}</AppText>
        </View>
        <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={destructive ? colors.danger : colors.textMuted} size={17} />
      </SurfaceCard>
    </Pressable>
  );

  return (
    <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Settings</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Manage your account preferences</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }} tintColor={colors.white} size={23} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderColor: '#E7E9EE' }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
            <SymbolView name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }} tintColor={colors.brandRed} size={23} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#252A38' }}>Account preferences</AppText>
            <AppText variant="caption" muted>Manage language, notifications and account details.</AppText>
          </View>
        </SurfaceCard>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Preferences</AppText>
          <SettingRow icon={{ ios: 'globe', android: 'language', web: 'language' }} title="Language Settings" detail={language} onPress={() => setLanguagePickerOpen(true)} />
          <SettingRow icon={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }} title="Notifications Settings" detail="Trip, payout and offer alerts" onPress={() => Alert.alert('Notifications Settings', 'Use the switches below to choose which notifications you receive.')} />
          <SettingRow icon={{ ios: 'envelope.fill', android: 'email', web: 'email' }} title="Change Email" detail={draft.email || 'Add an email address'} onPress={() => { setEmail(draft.email); setEmailEditorOpen(true); }} />
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Notification options</AppText>
          {toggles.map((item) => (
            <SurfaceCard key={item.title} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
              <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
                <SymbolView name={item.icon} tintColor={colors.brandRed} size={21} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: '#252A38' }}>{item.title}</AppText>
                <AppText variant="caption" muted>{item.detail}</AppText>
              </View>
              <Switch accessibilityLabel={item.title} value={item.value} onValueChange={item.onValueChange} trackColor={{ false: colors.border, true: colors.brandRed }} thumbColor={colors.white} />
            </SurfaceCard>
          ))}
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Account</AppText>
          <SettingRow destructive icon={{ ios: 'trash.fill', android: 'delete', web: 'delete' }} title="Delete Account" detail="Permanently remove your account" onPress={showDeleteAccountInfo} />
        </View>
      </View>

      <Modal visible={languagePickerOpen} transparent animationType="fade" onRequestClose={() => setLanguagePickerOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,25,15,0.55)' }}>
          <SurfaceCard style={{ gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white }}>
            <AppText variant="subtitle" style={{ color: '#202330' }}>Choose language</AppText>
            {languages.map((option) => (
              <Pressable key={option} accessibilityRole="button" onPress={() => { setLanguage(option); setLanguagePickerOpen(false); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderRadius: 12, backgroundColor: language === option ? '#FFF0F3' : '#F5F6F8' }}>
                <AppText variant="label" style={{ color: '#252A38' }}>{option}</AppText>
                {language === option ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.brandRed} size={19} /> : null}
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => setLanguagePickerOpen(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
              <AppText variant="label" style={{ color: colors.brandRed }}>Cancel</AppText>
            </Pressable>
          </SurfaceCard>
        </View>
      </Modal>

      <Modal visible={emailEditorOpen} transparent animationType="fade" onRequestClose={() => setEmailEditorOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,25,15,0.55)' }}>
          <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, backgroundColor: colors.white }}>
            <View style={{ gap: spacing.xxs }}>
              <AppText variant="subtitle" style={{ color: '#202330' }}>Change email</AppText>
              <AppText variant="caption" muted>Enter the email address linked to your account.</AppText>
            </View>
            <TextInput value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={{ minHeight: 48, paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: '#E7E9EE', borderRadius: 12, color: colors.text, backgroundColor: '#F5F6F8' }} />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm }}>
              <Pressable accessibilityRole="button" onPress={() => setEmailEditorOpen(false)} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
                <AppText variant="label" style={{ color: colors.textMuted }}>Cancel</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={saveEmail} style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 10, backgroundColor: colors.brandRed }}>
                <AppText variant="label" style={{ color: colors.white }}>Save email</AppText>
              </Pressable>
            </View>
          </SurfaceCard>
        </View>
      </Modal>
    </AppScreen>
  );
}
