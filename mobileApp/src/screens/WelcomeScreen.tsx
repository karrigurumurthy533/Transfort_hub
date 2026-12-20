import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const NAVY = '#101F42';
const ORANGE = '#EF9413';

export default function WelcomeScreen() {
  const router = useRouter();
  const { resetDraft } = useRegistrationDraft();
  const { resetAccepted } = useLegalAgreements();
  const { width, height } = useWindowDimensions();
  const startRegistration = () => {
    resetDraft();
    resetAccepted();
    router.push('/(auth)/legal');
  };

  return (
    <AppScreen backgroundColor={colors.white} contentStyle={styles.screen} scrollContentStyle={styles.scroll}>
      <StatusBar style="dark" />
      <View style={styles.brandRow}>
        <Image source={require('../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam app icon" resizeMode="contain" style={styles.appIcon} />
        <View style={styles.brandCopy}>
          <AppText style={styles.brand}>Srirangam</AppText>
          <AppText style={styles.brandTag}>Travels | Logistics | Transport</AppText>
        </View>
        <View style={styles.tools}>
          <View style={styles.gearCircle}><SymbolView name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }} tintColor="#FFFFFF" size={25} /></View>
          <AppText style={styles.toolsLabel}>Tools</AppText>
        </View>
      </View>

      <View style={styles.copy}>
        <AppText style={styles.title}>Deliver More.</AppText>
        <AppText style={styles.titleOrange}>Earn More.</AppText>
        <AppText style={styles.subtitle}>Join Srirangam Network{'\n'}and grow your earnings.</AppText>
      </View>

      <View style={[styles.artwork, { height: Math.min(height * 0.37, width * 0.88, 370) }]}>
        <Image source={require('../../assets/images/STARTED.png')} accessibilityLabel="Srirangam delivery partner illustration" resizeMode="contain" style={styles.heroImage} />
      </View>

      <View style={styles.actions}>
        <PrimaryButton title="Get Started" onPress={startRegistration} style={styles.getStarted} labelStyle={styles.buttonLabel} />
        <View style={styles.orRow}><View style={styles.rule} /><AppText style={styles.orText}>or</AppText><View style={styles.rule} /></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(auth)/login')} style={styles.loginButton}>
          <AppText style={styles.loginText}>Login</AppText>
          <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor={NAVY} size={20} />
        </Pressable>
      </View>
      <View style={styles.dots}><View style={styles.activeDot} /><View style={styles.secondDot} /><View style={styles.dot} /><View style={styles.dot} /></View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, minHeight: '100%', justifyContent: 'flex-start', paddingTop: spacing.sm, paddingBottom: spacing.md, gap: 0, backgroundColor: colors.white },
  scroll: { flexGrow: 1, paddingBottom: spacing.sm },
  brandRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: spacing.sm },
  appIcon: { width: 58, height: 58, borderRadius: 13 },
  brandCopy: { flex: 1 },
  brand: { color: NAVY, fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5 },
  brandTag: { color: '#343947', fontSize: 11, lineHeight: 16, fontWeight: '500' },
  tools: { width: 56, alignItems: 'center', gap: 2 },
  gearCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#A6A6A6', borderWidth: 4, borderColor: '#EEEEEE' },
  toolsLabel: { color: '#777777', fontSize: 10, lineHeight: 13, fontWeight: '600' },
  copy: { alignSelf: 'stretch', marginTop: Math.min(spacing.xl, 30), paddingHorizontal: 0 },
  title: { color: NAVY, fontSize: 36, lineHeight: 41, fontWeight: '800', letterSpacing: -1.2 },
  titleOrange: { color: ORANGE, fontSize: 36, lineHeight: 41, fontWeight: '800', letterSpacing: -1.2 },
  subtitle: { color: '#343947', fontSize: 16, lineHeight: 22, marginTop: 12 },
  artwork: { alignSelf: 'center', width: '108%', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md, marginLeft: '-4%' },
  heroImage: { width: '100%', height: '100%' },
  actions: { gap: spacing.sm, paddingHorizontal: 0, marginTop: spacing.md },
  getStarted: { minHeight: 58, borderRadius: 32, backgroundColor: NAVY, elevation: 3 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  rule: { flex: 1, height: 1, backgroundColor: '#E4E4E7' },
  orText: { color: '#727582', fontSize: 13 },
  loginButton: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: 30, borderWidth: 1.5, borderColor: NAVY, backgroundColor: colors.white },
  loginText: { color: NAVY, fontSize: 17, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, marginTop: 'auto', paddingTop: spacing.md },
  activeDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: NAVY },
  secondDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F2B818' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D7D8DF' },
});
