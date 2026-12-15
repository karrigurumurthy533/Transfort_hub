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
        <Image source={require('../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam Logistics app icon" resizeMode="contain" style={styles.appIcon} />
        <View><AppText style={styles.brand}>Srirangam Logistics</AppText><AppText style={styles.brandTag}>Bulk Orders. Deliver Smarter.</AppText></View>
      </View>
      <View style={styles.copy}>
        <AppText style={styles.title}>Deliver More.</AppText>
        <AppText style={styles.titleRed}>Earn More.</AppText>
        <AppText style={styles.subtitle}>Join Srirangam Logistics Network{ '\n' }and grow your earnings.</AppText>
      </View>
      <View style={[styles.artwork, { height: Math.min(height * 0.38, width * 0.82, 330) }]}>
        
        <Image source={require('../../assets/images/STARTED.png')} accessibilityLabel="Srirangam Logistics delivery partner on a red scooter" resizeMode="contain" style={{ width: Math.min(width * 0.9, 390), height: '95%', backgroundColor: colors.white }} />
        
      </View>
      <View style={styles.actions}>
        <PrimaryButton title="Get Started" onPress={startRegistration} style={styles.getStarted} />
        <View style={styles.orRow}><View style={styles.rule} /><AppText style={styles.orText}>or</AppText><View style={styles.rule} /></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(auth)/login')} style={styles.loginButton}>
          
          <AppText style={styles.loginText}>Login</AppText>
          <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor={colors.brandRed} size={17} />
        </Pressable>
      </View>
      <View style={styles.dots}><View style={styles.activeDot} /><View style={styles.dot} /><View style={styles.dot} /><View style={styles.dot} /></View>
      
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, minHeight: '100%', justifyContent: 'flex-start', paddingTop: spacing.lg, paddingBottom: spacing.md, gap: 0, overflow: 'hidden', backgroundColor: colors.white },
  scroll: { flexGrow: 1, paddingBottom: spacing.sm },
  glowTop: { position: 'absolute', width: 190, height: 190, borderRadius: 100, right: -80, top: -120, backgroundColor: colors.brandRedSoft },
  glowBottom: { position: 'absolute', width: 300, height: 100, borderTopLeftRadius: 150, borderTopRightRadius: 150, left: -45, bottom: -78, backgroundColor: colors.brandRedPale },
  appIcon: { width: 48, height: 48 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.md },
  brand: { color: '#111827', fontSize: 21, lineHeight: 26, fontWeight: '800', letterSpacing: -0.5 },
  brandTag: { color: colors.brandRedDark, fontSize: 10, fontWeight: '600', fontStyle: 'italic', letterSpacing: 0.1 },
  copy: { alignSelf: 'stretch', marginTop: spacing.xl, paddingHorizontal: spacing.xs },
  title: { color: '#111827', fontSize: 35, lineHeight: 39, fontWeight: '800', letterSpacing: -1.1 },
  titleRed: { color: colors.brandRed, fontSize: 35, lineHeight: 39, fontWeight: '800', letterSpacing: -1.1 },
  subtitle: { color: '#34394A', fontSize: 15, lineHeight: 20, marginTop: spacing.xs },
  artwork: { alignSelf: 'center', width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs, overflow: 'hidden', backgroundColor: colors.white },
  cityGlow: { position: 'absolute', width: '94%', height: '40%', bottom: 0, borderTopLeftRadius: 120, borderTopRightRadius: 120, backgroundColor: colors.brandRedPale },
  pin: { position: 'absolute', right: '10%', top: '20%', width: 40, height: 40, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandRed, borderWidth: 3, borderColor: colors.white, elevation: 4 },
  actions: { gap: spacing.sm, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  getStarted: { minHeight: 52, borderRadius: 28, backgroundColor: colors.brandRed, elevation: 3 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  rule: { flex: 1, height: 1, backgroundColor: '#E9E9EE' },
  orText: { color: '#646979', fontSize: 13 },
  loginButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 26, borderWidth: 1.5, borderColor: colors.brandRed, backgroundColor: colors.white },
  loginText: { color: colors.brandRedDark, fontSize: 15, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, marginTop: 'auto', paddingTop: spacing.md },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brandRed },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D7D8DF' },
});
