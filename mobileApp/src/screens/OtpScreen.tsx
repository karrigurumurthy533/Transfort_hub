import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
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
  const { mobile, previewOtp } = useLocalSearchParams<{ mobile?: string; previewOtp?: string }>();
  const { setToken } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previewCode, setPreviewCode] = useState(previewOtp || '');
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
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Code verification failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || !mobile) return;
    setBusy(true);
    setError('');
    try {
      const result = await sendDriverLoginOtp(mobile);
      setPreviewCode(result.preview_otp || '');
      setCode('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not resend the code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <AppScreen backgroundColor={colors.primaryDark} scrollContentStyle={{ paddingBottom: 0 }} contentStyle={styles.screen}>
    <StatusBar style="light" />
    <View style={styles.hero}>
      <View style={styles.brandRow}><AppText style={styles.brand}>TransportHub</AppText><AppText style={styles.brandLabel}>DRIVER PARTNER</AppText></View>
      <View style={styles.heroContent}>
        <View style={styles.heroCopy}><AppText variant="eyebrow" style={styles.eyebrow}>SECURE SIGN IN</AppText><AppText variant="title" style={styles.heroTitle}>Verify your{ '\n' }mobile number</AppText><AppText style={styles.heroSubtitle}>One quick step and you’re ready to go.</AppText></View>
        <Image source={require('../../assets/images/otp.png')} accessibilityLabel="Driver verifying a one-time code" resizeMode="contain" style={styles.otpImage} />
      </View>
    </View>
    <View style={styles.body}>
      <AppText muted>Enter the one-time code sent to {mobile || 'your mobile number'}.</AppText>
      <View style={styles.formCard}>
        <AppText variant="heading">Enter verification code</AppText>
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
        {previewCode ? <AppText variant="caption" muted>Development preview code: {previewCode}</AppText> : null}
        {error ? <AppText style={styles.errorText}>{error}</AppText> : null}
        <PrimaryButton title={busy ? 'Please wait…' : 'Verify & continue'} disabled={code.length !== 6 || busy} onPress={() => void verify()} />
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void resend()}><AppText variant="label" style={styles.resend}>Resend code</AppText></Pressable>
      </View>
    </View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'flex-start', gap: 0, paddingTop: 0, paddingBottom: 0 },
  hero: { minHeight: 280, backgroundColor: colors.primaryDark, marginHorizontal: -spacing.lg, marginTop: -spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, justifyContent: 'space-between', overflow: 'hidden' },
  brandRow: { gap: 2 },
  brand: { color: colors.white, fontSize: 20, fontWeight: '800' },
  brandLabel: { color: '#D4D0B4', fontSize: 9, fontWeight: '700', letterSpacing: 1.7 },
  heroContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  heroCopy: { flex: 1, gap: spacing.xs },
  eyebrow: { color: '#D4D0B4', fontSize: 9, letterSpacing: 1.6 },
  heroTitle: { color: colors.white, fontSize: 24, lineHeight: 29 },
  heroSubtitle: { color: '#F7F4E8', fontSize: 12, lineHeight: 17, maxWidth: 190 },
  otpImage: { width: 150, height: 170, marginRight: -8 },
  body: { flexGrow: 1, backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, marginHorizontal: -spacing.lg, marginTop: -spacing.md, gap: spacing.md },
  formCard: { gap: spacing.md },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  resend: { color: colors.primary, textAlign: 'center', paddingVertical: spacing.xs },
  otpBoxes: { flexDirection: 'row', gap: spacing.xs, position: 'relative' },
  otpBox: { flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface },
  otpBoxActive: { borderWidth: 2, borderColor: colors.primary },
  otpDigit: { color: colors.primaryDark, fontSize: 22, fontWeight: '700' },
  otpInput: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.01, color: 'transparent' },
});






