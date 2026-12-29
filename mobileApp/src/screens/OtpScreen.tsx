import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type TextInputInstance } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { sendDriverLoginOtp, verifyDriverLoginOtp } from '@/features/authentication/data/driver-otp-api';

const NAVY = '#101F42';
const ORANGE = '#E99A15';

export default function OtpScreen() {
  const { mobile } = useLocalSearchParams<{ mobile?: string }>();
  const router = useRouter();
  const { setToken } = useAuth();
  const { width } = useWindowDimensions();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resendSeconds, setResendSeconds] = useState(45);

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
      await setToken(session.access_token, needsVehicleDetails ? '/(driver)/vehicle-registration' : '/(driver)/(tabs)', mobile);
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
      setResendSeconds(45);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not resend the code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const formattedMobile = mobile ? `+91 ${mobile}` : 'your mobile number';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.brandHeader}>
        <Image source={require('../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam app icon" resizeMode="contain" style={styles.appIcon} />
        <View style={styles.brandCopy}><AppText style={styles.brand}>Srirangam</AppText><AppText style={styles.brandTag}>Travels | Logistics | Transport</AppText></View>
      </View>

      <View style={styles.content}>
        <View style={styles.heading}>
          <AppText style={styles.otpTitle}>Verify OTP</AppText>
          <AppText style={styles.otpSubtitle}>We sent a 6-digit verification code to</AppText>
          <View style={styles.phoneRow}>
            <AppText style={styles.mobileNumber}>{formattedMobile}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Edit mobile number" onPress={() => router.replace('/(auth)/login')} hitSlop={8}>
              <SymbolView name={{ ios: 'pencil', android: 'edit', web: 'edit' }} tintColor={ORANGE} size={18} />
            </Pressable>
          </View>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Enter 6-digit verification code" onPress={() => otpInputRef.current?.focus()} style={styles.otpPressable}>
          <View style={[styles.otpBoxes, { gap: Math.max(8, Math.min(14, width * 0.018)) }]}>
            {Array.from({ length: 6 }, (_, index) => (
              <View key={index} style={[styles.otpBox, index === code.length && code.length < 6 && styles.otpBoxActive]}>
                <AppText style={styles.otpDigit}>{code[index] || ''}</AppText>
              </View>
            ))}
            <TextInput ref={otpInputRef} accessibilityLabel="6-digit verification code" autoComplete="sms-otp" textContentType="oneTimeCode" keyboardType="number-pad" maxLength={6} value={code} onChangeText={(value) => { setCode(value.replace(/\D/g, '').slice(0, 6)); setError(''); }} caretHidden style={styles.otpInput} />
          </View>
        </Pressable>

        <View style={styles.resendBlock}>
          <View style={styles.resendInfo}>
            <AppText style={styles.resendLabel}>Didn&apos;t receive the code? Resend in</AppText>
            <AppText style={styles.resendTimer}>{`00:${String(resendSeconds).padStart(2, '0')}`}</AppText>
          </View>
          <Pressable accessibilityRole="button" disabled={busy || resendSeconds > 0} onPress={() => void resend()}>
            <AppText style={[styles.resendAction, (busy || resendSeconds > 0) && styles.resendDisabled]}>Resend OTP</AppText>
          </Pressable>
        </View>

        {error ? <AppText style={styles.errorText}>{error}</AppText> : null}
      </View>

      <View style={styles.dots}><View style={styles.activeDot} /><View style={styles.secondDot} /><View style={styles.dot} /><View style={styles.dot} /></View>
        </View>
      </ScrollView>
      <View style={styles.fixedActions}>
        <PrimaryButton title={busy ? 'Please wait...' : 'Verify & Continue'} disabled={code.length !== 6 || busy} onPress={() => void verify()} style={styles.verifyButton} labelStyle={styles.verifyLabel} />
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(auth)/login')} style={styles.backToLogin}>
          <SymbolView name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={NAVY} size={21} />
          <AppText style={styles.backLabel}>Back to Login</AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: spacing.md, backgroundColor: colors.white },
  screen: { flexGrow: 1, minHeight: '100%', justifyContent: 'flex-start', gap: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: colors.white },
  brandHeader: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: spacing.md },
  appIcon: { width: 58, height: 58, borderRadius: 13 },
  brandCopy: { flex: 1 },
  brand: { color: NAVY, fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5, paddingHorizontal: 3 },
  brandTag: { color: '#343947', fontSize: 11, lineHeight: 16, fontWeight: '500', paddingHorizontal: 3 },
  content: { flex: 1, paddingTop: 0, marginTop: 43 },
  heading: { alignItems: 'flex-start', gap: 7 },
  otpTitle: { color: NAVY, fontSize: 31, lineHeight: 39, fontWeight: '600', letterSpacing: -0.6, paddingHorizontal: 3 },
  otpSubtitle: { color: '#515866', fontSize: 16, lineHeight: 23, paddingHorizontal: 3 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mobileNumber: { color: '#D88622', fontSize: 17, lineHeight: 25, fontWeight: '700', paddingHorizontal: 3 },
  otpPressable: { marginTop: 40 },
  otpBoxes: { flexDirection: 'row', position: 'relative' },
  otpBox: { flex: 1, minWidth: 0, height: 52, paddingHorizontal: 4, paddingVertical: 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#C9C9CD', borderRadius: 10, backgroundColor: colors.white },
  otpBoxActive: { borderWidth: 2, borderColor: '#E1B92E', shadowColor: '#E1B92E', shadowOpacity: 0.22, shadowRadius: 5, elevation: 2 },
  otpDigit: { color: NAVY, fontSize: 29, lineHeight: 36, fontWeight: '700', paddingHorizontal: 2 },
  otpInput: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.01, color: 'transparent' },
  resendBlock: { alignItems: 'center', gap: 10, marginTop: 38 },
  resendInfo: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 5 },
  resendLabel: { color: '#515866', fontSize: 14, paddingHorizontal: 3 },
  resendTimer: { color: '#D8AA22', fontSize: 14, fontWeight: '700', paddingHorizontal: 3 },
  resendAction: { color: '#D9A91E', fontSize: 15, fontWeight: '700', paddingHorizontal: 3 },
  resendDisabled: { color: '#A7A9AF' },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 12, paddingHorizontal: 3 },
  safeArea: { flex: 1, backgroundColor: colors.white },
  fixedActions: { paddingHorizontal: spacing.lg, paddingTop: 28, paddingBottom: 216, backgroundColor: colors.white, alignItems: 'stretch' },
  verifyButton: { minHeight: 58, borderRadius: 32, backgroundColor: NAVY, elevation: 3 },
  verifyLabel: { fontSize: 17, fontWeight: '700', paddingHorizontal: 3 },
  backToLogin: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 22 },
  backLabel: { color: NAVY, fontSize: 16, fontWeight: '700', paddingHorizontal: 3 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9, paddingTop: 15 },
  activeDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: NAVY },
  secondDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F2B818' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D7D8DF' },
});
