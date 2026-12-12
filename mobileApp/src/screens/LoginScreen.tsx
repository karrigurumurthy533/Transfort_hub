import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { AppleIcon, GoogleIcon, PhoneFieldIcon } from '@/shared/components/auth-provider-icons';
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

  return <AppScreen backgroundColor={colors.primaryDark} scrollContentStyle={{ paddingBottom: 0 }} contentStyle={styles.screen}>
    <StatusBar style="light" />
    <View style={styles.hero}>
      <View style={styles.heroCircleLarge} /><View style={styles.heroCircleSmall} />
      <View style={styles.heroTop}><View><AppText variant="heading" style={styles.brand}>TransportHub</AppText><AppText variant="caption" style={styles.tagline}>DRIVER PARTNER</AppText></View><View style={styles.onlineMark}><View style={styles.onlineDot} /></View></View>
      <View style={styles.heroBottom}><View style={styles.heroCopy}><AppText variant="eyebrow" style={styles.heroEyebrow}>DELIVERING TRUST</AppText><AppText variant="title" style={styles.heroTitle}>Your next trip{'\n'}starts here.</AppText><AppText variant="caption" style={styles.heroSub}>Ready for the road?</AppText></View><Image source={require('../../assets/images/driver-rider.png')} accessibilityLabel="TransportHub delivery rider" resizeMode="contain" style={styles.riderImage} /></View>
    </View>
    <View style={styles.body}>
      <View style={styles.welcome}><AppText variant="title" style={styles.welcomeTitle}>Welcome Back</AppText><AppText variant="caption" style={styles.welcomeText}>Sign in with your mobile number and a one-time code.</AppText></View>
      <View style={styles.form}>
        <View style={styles.mobileFieldGroup}><View style={[styles.inputPill, mobileFocused && styles.inputPillFocused]}><View style={styles.iconCircle}><PhoneFieldIcon /></View><TextInput accessibilityLabel="Mobile number" value={mobile} maxLength={10} onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setMobileError(''); }} onFocus={() => setMobileFocused(true)} onBlur={() => setMobileFocused(false)} placeholder="Mobile number" placeholderTextColor="#8B958C" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" style={styles.input} /></View>
        {mobileError ? <AppText style={styles.errorText}>{mobileError}</AppText> : null}</View>
        <PrimaryButton title={sendingOtp ? 'Sending code…' : 'Sign In'} disabled={sendingOtp} onPress={() => void continueToOtp()} style={styles.loginButton} />
      </View>
      <View style={styles.divider}><View style={styles.dividerLine} /><AppText variant="caption" style={styles.dividerLabel}>Or continue with</AppText><View style={styles.dividerLine} /></View>
      <View style={styles.socialRow}><Pressable accessibilityRole="button" onPress={() => showStaticProvider('Google')} style={styles.socialButton}><GoogleIcon /><AppText variant="label" style={styles.socialText}>Google</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => showStaticProvider('Apple')} style={styles.socialButton}><AppleIcon /><AppText variant="label" style={styles.socialText}>Apple</AppText></Pressable></View>
      <View style={styles.signupRow}><AppText variant="caption" style={styles.signupText}>Don&apos;t have an account </AppText><Pressable onPress={startSignup}><AppText variant="caption" style={styles.signupLink}>Register</AppText></Pressable></View>
    </View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'flex-start', gap: 0, paddingTop: 0, paddingBottom: 0 },
  body: { flexGrow: 1, backgroundColor: colors.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: spacing.lg, paddingTop: 1, paddingBottom: spacing.xxl, marginHorizontal: -spacing.lg, marginTop: -15 },
  hero: { height: 236, padding: spacing.lg, paddingTop: spacing.md, marginHorizontal: -spacing.lg, marginTop: -spacing.xs, backgroundColor: colors.primaryDark, overflow: 'hidden', justifyContent: 'space-between' },
  heroCircleLarge: { position: 'absolute', width: 230, height: 230, borderRadius: 120, backgroundColor: 'rgba(158, 171, 119, 0.48)', right: -45, top: -112 },
  heroCircleSmall: { position: 'absolute', width: 145, height: 145, borderRadius: 80, backgroundColor: 'rgba(205, 214, 177, 0.42)', right: -22, bottom: -86 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 },
  brand: { color: '#FFFFFF', fontWeight: '800', fontSize: 20, lineHeight: 24 },
  tagline: { color: '#FFFFFF', letterSpacing: 1.1, fontSize: 9, fontWeight: '700' },
  onlineMark: { width: 34, height: 34, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  onlineDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.goldSoft },
  heroBottom: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', zIndex: 1 },
  heroCopy: { flex: 1, paddingBottom: 3 },
  heroEyebrow: { color: '#FFFFFF', fontSize: 9, letterSpacing: 1.1 },
  heroTitle: { color: '#FFFFFF', fontSize: 25, lineHeight: 29, marginTop: 5 },
  heroSub: { color: '#FFFFFF', marginTop: 5 },
  riderImage: { width: 148, height: 164, marginRight: -12, marginBottom: -spacing.xs },
  welcome: { alignItems: 'center', marginTop: 22, marginBottom: 16 },
  welcomeTitle: { color: colors.text, fontSize: 23, lineHeight: 29 },
  welcomeText: { color: colors.textMuted, marginTop: 3, textAlign: 'center' },
  form: { gap: 16 },
  mobileFieldGroup: { gap: spacing.xs },
  inputPill: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderRadius: 28, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  inputPillFocused: { borderColor: colors.primary },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  iconCircle: { width: 30, height: 30, borderRadius: 16, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 11, color: colors.text, fontSize: 14 },
  loginButton: { backgroundColor: colors.primary, borderRadius: 28, minHeight: 49, marginTop: 1 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 24, marginBottom: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerLabel: { color: colors.textMuted, fontSize: 11 },
  socialRow: { flexDirection: 'row', gap: 10 },
  socialButton: { flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  socialText: { color: colors.text, fontSize: 12 },
  signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 'auto', paddingTop: spacing.lg },
  signupText: { color: colors.textMuted, fontSize: 16, fontWeight: '700' },
  signupLink: { color: colors.primary, fontSize: 16, fontWeight: '800' },
});








