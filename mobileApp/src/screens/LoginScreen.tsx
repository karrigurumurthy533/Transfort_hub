import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { PhoneFieldIcon } from '@/shared/components/auth-provider-icons';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { spacing } from '@/theme/spacing';
import { colors } from '@/theme/colors';
import { sendDriverLoginOtp } from '@/features/authentication/data/driver-otp-api';

const NAVY = '#101F42';
const ORANGE = '#E99A15';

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

  return (
    <AppScreen backgroundColor={colors.white} scrollContentStyle={styles.scroll} contentStyle={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.brandHeader}>
        <Image source={require('../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam app icon" resizeMode="contain" style={styles.appIcon} />
        <View style={styles.brandCopy}>
          <AppText style={styles.brand}>Srirangam</AppText>
          <AppText style={styles.brandTag}>Travels | Logistics | Transport</AppText>
        </View>
        <View style={styles.toolsPill}>
          <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor="#777777" size={19} />
          <AppText style={styles.toolsLabel}>Tools</AppText>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.welcome}>
          <AppText style={styles.welcomeTitle}>Welcome Back</AppText>
          <AppText style={styles.welcomeText}>Sign in to manage your bulk deliveries</AppText>
        </View>

        <View style={styles.form}>
          <View style={styles.mobileFieldGroup}>
            <AppText style={styles.fieldLabel}>Phone Number</AppText>
            <View style={[styles.inputBox, mobileFocused && styles.inputBoxFocused]}>
              <View style={styles.phoneIcon}><PhoneFieldIcon /></View>
              <AppText style={styles.countryCode}>+91</AppText>
              <View style={styles.countryDivider} />
              <TextInput
                accessibilityLabel="Mobile number"
                value={mobile}
                maxLength={10}
                onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setMobileError(''); }}
                onFocus={() => setMobileFocused(true)}
                onBlur={() => setMobileFocused(false)}
                placeholder="Enter your phone number"
                placeholderTextColor="#858B95"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                style={styles.input}
              />
            </View>
            {mobileError ? <AppText style={styles.errorText}>{mobileError}</AppText> : null}
          </View>
          <PrimaryButton title={sendingOtp ? 'Sending code...' : 'Login with OTP'} disabled={sendingOtp} onPress={() => void continueToOtp()} style={styles.loginButton} labelStyle={styles.loginLabel} />
        </View>
        <View style={styles.signupRow}>
          <AppText style={styles.signupText}>Don&apos;t have an account? </AppText>
          <Pressable accessibilityRole="button" onPress={startSignup}><AppText style={styles.signupLink}>Register</AppText></Pressable>
        </View>
      </View>
      <View style={styles.dots}><View style={styles.activeDot} /><View style={styles.secondDot} /><View style={styles.dot} /><View style={styles.dot} /></View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: spacing.md, backgroundColor: colors.white },
  screen: { flexGrow: 1, justifyContent: 'flex-start', gap: 0, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: colors.white },
  brandHeader: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: spacing.md },
  appIcon: { width: 58, height: 58, borderRadius: 13 },
  brandCopy: { flex: 1 },
  brand: { color: NAVY, fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5 },
  brandTag: { color: '#343947', fontSize: 11, lineHeight: 16, fontWeight: '500' },
  toolsPill: { minHeight: 40, minWidth: 86, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 12, borderRadius: 24, borderWidth: 1, borderColor: '#E7E7EA', backgroundColor: colors.white, elevation: 1 },
  toolsLabel: { color: '#686868', fontSize: 13, fontWeight: '600' },
  body: { flex: 1, paddingTop: 0, marginTop: 44 },
  welcome: { alignItems: 'flex-start', marginBottom: 38, gap: 6 },
  welcomeTitle: { color: NAVY, fontSize: 31, lineHeight: 39, fontWeight: '600', letterSpacing: -0.6 },
  welcomeText: { color: '#515866', fontSize: 16, lineHeight: 23 },
  form: { gap: 19 },
  mobileFieldGroup: { gap: 9 },
  fieldLabel: { color: '#18233B', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  inputBox: { minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: '#C9C9CD', backgroundColor: colors.white },
  inputBoxFocused: { borderColor: NAVY, borderWidth: 1.4 },
  phoneIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  countryCode: { color: '#454A59', fontSize: 14, fontWeight: '600', marginLeft: 7 },
  countryDivider: { width: 1, height: 24, backgroundColor: '#E1E1E5', marginHorizontal: 10 },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, color: NAVY, fontSize: 15, fontWeight: '700' },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  loginButton: { minHeight: 58, marginTop: 3, borderRadius: 32, backgroundColor: NAVY, elevation: 3 },
  loginLabel: { fontSize: 17, fontWeight: '700' },
  signupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 34 },
  signupText: { color: '#515866', fontSize: 15 },
  signupLink: { color: ORANGE, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, paddingTop: 15 },
  activeDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: NAVY },
  secondDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F2B818' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D7D8DF' },
});
