import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { GoogleIcon, PhoneFieldIcon } from '@/shared/components/auth-provider-icons';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { spacing } from '@/theme/spacing';
import { colors } from '@/theme/colors';
import { sendDriverLoginOtp } from '@/features/authentication/data/driver-otp-api';

export default function LoginScreen() {
  const router = useRouter();
  const { resetDraft } = useRegistrationDraft();
  const { resetAccepted } = useLegalAgreements();
  const [mobile, setMobile] = useState('');
  const [mobileFocused, setMobileFocused] = useState(false);
  const [mobileError, setMobileError] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);

  const continueToOtp = async () => {
    if (sendingOtp) return;
    if (mobile.length !== 10) {
      setMobileError(mobile.length === 0 ? 'Mobile number is required.' : 'Enter exactly 10 digits.');
      return;
    }
    setMobileError('');
    setSendingOtp(true);
    try {
      const result = await sendDriverLoginOtp(mobile);
      router.push({ pathname: '/(auth)/otp', params: { mobile, previewOtp: result.preview_otp ?? '' } });
    } catch (error) {
      setMobileError(error instanceof Error ? error.message : 'Could not send a verification code. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };
  const startSignup = () => {
    resetDraft();
    resetAccepted();
    router.push('/(auth)/legal');
  };
  const showStaticProvider = (provider: string) => Alert.alert(`${provider} sign-in`, 'This option is shown for the static design preview and is not connected.');

  return <AppScreen backgroundColor={colors.white} scrollContentStyle={{ flexGrow: 1, paddingBottom: 0, backgroundColor: colors.white }} contentStyle={styles.screen}>
    <StatusBar style="dark" />
    <View style={styles.brandHeader}>
      <Image source={require('../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam Logistics app icon" resizeMode="contain" style={styles.appIcon} />
      
    </View>
    <View style={styles.body}>
      <View style={styles.welcome}><AppText variant="title" style={styles.welcomeTitle}>Welcome Back!</AppText><AppText variant="caption" style={styles.welcomeText}>Login to continue your journey</AppText></View>
      <View style={styles.form}>
        <View style={styles.mobileFieldGroup}><View style={[styles.inputPill, mobileFocused && styles.inputPillFocused]}><View style={styles.iconCircle}><PhoneFieldIcon /></View><AppText style={styles.countryCode}>+91</AppText><View style={styles.countryDivider} /><TextInput accessibilityLabel="Mobile number" value={mobile} maxLength={10} onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setMobileError(''); }} onFocus={() => setMobileFocused(true)} onBlur={() => setMobileFocused(false)} placeholder="Mobile Number" placeholderTextColor="#8B958C" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" style={styles.input} /></View>
        {mobileError ? <AppText style={styles.errorText}>{mobileError}</AppText> : null}</View>
        <PrimaryButton title={sendingOtp ? 'Sending code...' : 'Send OTP'} disabled={sendingOtp} onPress={() => void continueToOtp()} style={styles.loginButton} labelStyle={styles.loginLabel} />
      </View>
      <View style={styles.divider}><View style={styles.dividerLine} /><AppText variant="caption" style={styles.dividerLabel}>or</AppText><View style={styles.dividerLine} /></View>
      <View style={styles.socialRow}><Pressable accessibilityRole="button" onPress={() => showStaticProvider('Google')} style={styles.socialButton}><GoogleIcon /><AppText variant="label" style={styles.socialText}>Continue with Google</AppText></Pressable></View>
      <View style={styles.signupRow}><AppText variant="caption" style={styles.signupText}>Don&apos;t have an account? </AppText><Pressable onPress={startSignup}><AppText variant="caption" style={styles.signupLink}>Register</AppText></Pressable></View>
    </View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'flex-start', gap: 0, paddingTop: spacing.xl, paddingBottom: spacing.lg, backgroundColor: colors.white },
  brandHeader: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.xxl, marginBottom: spacing.xxl },
  body: { flexGrow: 1, backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, marginHorizontal: 0, marginTop: 0 },
  hero: { display: 'none' },
  heroCircleLarge: { position: 'absolute', width: 230, height: 230, borderRadius: 120, backgroundColor: 'rgba(242, 29, 43, 0.10)', right: -45, top: -112 },
  heroCircleSmall: { position: 'absolute', width: 145, height: 145, borderRadius: 80, backgroundColor: 'rgba(242, 29, 43, 0.08)', right: -22, bottom: -86 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 },
  brandText: { alignItems: 'center' },
  brand: { fontWeight: '800', fontSize: 25, lineHeight: 30, letterSpacing: 1 },
  brandPrimary: { color: '#111827', fontWeight: '800' },
  brandAccent: { color: colors.brandRedDark, fontWeight: '800', fontSize: 20, lineHeight: 24, fontStyle: 'italic' },
  onlineMark: { width: 34, height: 34, borderRadius: 18, backgroundColor: colors.brandRedSoft, alignItems: 'center', justifyContent: 'center' },
  onlineDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.goldSoft },
  heroBottom: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', zIndex: 1 },
  heroCopy: { flex: 1, paddingBottom: 3 },
  heroEyebrow: { color: colors.brandRedDark, fontSize: 9, letterSpacing: 1.1 },
  heroTitle: { color: colors.text, fontSize: 29, lineHeight: 29, marginTop: 5 },
  heroSub: { color: colors.textMuted, marginTop: 5 },
  appIcon: { width: 80, height: 80, borderRadius: 16, backgroundColor: colors.white },
  countryCode: { color: '#454A59', fontSize: 15, fontWeight: '700' },
  countryDivider: { width: 1, height: 24, backgroundColor: '#E6E6EC', marginRight: spacing.xs },
  loginLabel: { fontSize: 19, fontWeight: '800' },
  riderImage: { display: 'none' },
  welcome: { alignItems: 'center', marginTop: 0, marginBottom: spacing.xl, gap: spacing.xxs },
  welcomeTitle: { color: '#111827', fontSize: 25, lineHeight: 32, fontWeight: '800' },
  welcomeText: { color: '#555B6B', marginTop: 1, textAlign: 'center', fontSize: 14 },
  form: { gap: spacing.md },
  mobileFieldGroup: { gap: spacing.xs },
  inputPill: { minHeight: 58, marginHorizontal: -spacing.xs, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: '#E6E6EC', backgroundColor: colors.white, elevation: 2 },
  inputPillFocused: { borderColor: colors.brandRed },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  iconCircle: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 11, color: colors.text, fontSize: 15 },
  loginButton: { backgroundColor: colors.brandRed, borderRadius: 30, minHeight: 56, marginTop: spacing.xs, marginHorizontal: -spacing.xs, elevation: 3 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: spacing.md, marginBottom: spacing.sm },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerLabel: { color: colors.textMuted, fontSize: 11 },
  socialRow: { flexDirection: 'row', gap: 10 },
  socialButton: { flex: 1, minHeight: 52, marginHorizontal: -spacing.xs, borderRadius: 26, borderWidth: 1, borderColor: '#E8E8EE', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, elevation: 1 },
  socialText: { color: '#202333', fontSize: 14, fontWeight: '600' },
  signupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 'auto', marginBottom: spacing.sm, paddingTop: spacing.xxl },
  signupText: { color: '#555B6B', fontSize: 15, fontWeight: '500' },
  signupLink: { color: colors.brandRedDark, fontSize: 17, lineHeight: 24, fontWeight: '800', textDecorationLine: 'underline' },
});








