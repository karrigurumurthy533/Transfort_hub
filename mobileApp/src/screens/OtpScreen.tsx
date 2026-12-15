import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { sendDriverLoginOtp, verifyDriverLoginOtp } from '@/features/authentication/data/driver-otp-api';

export default function OtpScreen() {
  const { mobile } = useLocalSearchParams<{ mobile?: string }>();
  const router = useRouter();
  const { setToken } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resendSeconds, setResendSeconds] = useState(30);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const otpInputRef = useRef<TextInputInstance | null>(null);

  const verify = async () => {
    if (busy || code.length !== 6 || !mobile) return;
    setBusy(true);
    setError('');
    try {
      const session = await verifyDriverLoginOtp(mobile, code);
      const needsVehicleDetails = session.user.kyc_status === 'PENDING' &&
        !['VEHICLE_REGISTERED', 'COMPLETE'].includes(session.user.registration_step ?? '');
      await setToken(
        session.access_token,
        needsVehicleDetails ? '/(driver)/vehicle-registration' : '/(driver)/(tabs)',
        mobile,
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Code verification failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || !mobile || resendSeconds > 0) return;
    setBusy(true);
    setError('');
    try {
      await sendDriverLoginOtp(mobile);

      setCode('');
      setResendSeconds(30);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not resend the code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <AppScreen backgroundColor={colors.white} scrollContentStyle={{ paddingBottom: spacing.lg }} contentStyle={styles.screen}>
    <StatusBar style="dark" />
    <Pressable accessibilityRole="button" accessibilityLabel="Go back to login" onPress={() => router.back()} style={styles.back}>
      <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.text} size={21} />
    </Pressable>
    <Image source={require('../../assets/images/otp.png')} accessibilityLabel="Mobile OTP verification illustration" resizeMode="contain" style={styles.otpIllustration} />
    <View style={styles.heading}>
      <AppText style={styles.otpTitle}>Verify Your Mobile</AppText>
      <AppText style={styles.otpSubtitle}>Enter the 6-digit code sent to</AppText>
      <AppText style={styles.mobileNumber}>+91 {mobile || 'your mobile number'}</AppText>
    </View>
    <View style={styles.formCard}>
      <Pressable accessibilityRole="button" accessibilityLabel="Enter 6-digit verification code" onPress={() => otpInputRef.current?.focus()}>
        <View style={styles.otpBoxes}>
          {Array.from({ length: 6 }, (_, index) => (
            <View key={index} style={[styles.otpBox, index === code.length && code.length < 6 && styles.otpBoxActive]}>
              <AppText variant="heading" style={styles.otpDigit}>{code[index] || ''}</AppText>
            </View>
          ))}
          <TextInput ref={otpInputRef} accessibilityLabel="6-digit verification code" autoComplete="sms-otp" textContentType="oneTimeCode" keyboardType="number-pad" maxLength={6} value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} caretHidden style={styles.otpInput} />
        </View>
      </Pressable>

      {error ? <AppText style={styles.errorText}>{error}</AppText> : null}
      <PrimaryButton title={busy ? 'Please wait...' : 'Verify OTP'} disabled={code.length !== 6 || busy} onPress={() => void verify()} style={styles.verifyButton} />
      <Pressable accessibilityRole="button" disabled={busy || resendSeconds > 0} onPress={() => void resend()} style={styles.resendRow}>
        <AppText style={styles.resendLabel}>Didn&apos;t receive the code?</AppText>
        <AppText style={styles.resend}>Resend</AppText>
        {resendSeconds > 0 ? <AppText style={styles.resendTimer}>{'00:' + String(resendSeconds).padStart(2, '0')}</AppText> : null}
      </Pressable>
    </View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'flex-start', gap: 0, paddingTop: 0, paddingBottom: 0 },
  hero: { minHeight: 120, backgroundColor: colors.white, marginHorizontal: -spacing.lg, marginTop: -spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, justifyContent: 'space-between', overflow: 'hidden' },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.xs },
  brandIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandRed },
  brand: { color: colors.text, fontSize: 20, fontWeight: '800' },
  brandLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.7 },
  heroContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  heroCopy: { flex: 1, gap: spacing.xs },
  eyebrow: { color: colors.brandRedDark, fontSize: 9, letterSpacing: 1.6 },
  heroTitle: { color: colors.text, fontSize: 24, lineHeight: 29 },
  heroSubtitle: { color: colors.textMuted, fontSize: 12, lineHeight: 17, maxWidth: 190 },
  otpImage: { width: 0, height: 0 },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.brandRedPale },
  otpArt: { width: 190, height: 190, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderRadius: 100, backgroundColor: colors.brandRedPale, marginTop: spacing.md },
  otpIllustration: { width: '82%', maxWidth: 300, height: 170, alignSelf: 'center', marginTop: spacing.md },
  heading: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.lg },
  otpTitle: { color: colors.text, fontSize: 25, fontWeight: '800' },
  otpSubtitle: { color: colors.textMuted, textAlign: 'center' },
  mobileNumber: { color: colors.text, fontSize: 18, fontWeight: '800' },
  body: { flexGrow: 1, backgroundColor: colors.white, padding: spacing.lg, marginHorizontal: -spacing.lg, gap: spacing.md },
  formCard: { gap: spacing.lg, marginTop: spacing.xl },
  verifyButton: { minHeight: 58, borderRadius: 30, backgroundColor: colors.brandRed },
  resendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  resendLabel: { color: colors.textMuted, fontSize: 14 },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  resend: { color: colors.brandRedDark, fontSize: 14, fontWeight: '800' },
  resendTimer: { color: colors.textMuted, fontSize: 14, fontWeight: '700' },
  otpBoxes: { flexDirection: 'row', gap: spacing.xs, position: 'relative' },
  otpBox: { flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.white },
  otpBoxActive: { borderWidth: 2, borderColor: colors.brandRed },
  otpDigit: { color: colors.text, fontSize: 22, fontWeight: '700' },
  otpInput: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.01, color: 'transparent' },
});






