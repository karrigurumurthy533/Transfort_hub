import { useRef, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const DEMO_OTP = '111111';

export default function OtpScreen() {
  const { mobile } = useLocalSearchParams<{ mobile?: string }>();
  const router = useRouter();
  const { completeDemoRegistration } = useAuth();
  const [code, setCode] = useState('');
  const otpInputRef = useRef<TextInput>(null);

  const verify = () => {
    if (code !== DEMO_OTP) {
      Alert.alert('Incorrect code', 'Check the one-time code and try again.');
      return;
    }
    completeDemoRegistration('Driver');
    router.replace('/(driver)/setup-permissions');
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
        <AppText variant="caption" muted>Local preview code: 111111. SMS verification is not connected.</AppText>
        <PrimaryButton title="Verify & continue" disabled={code.length !== 6} onPress={verify} />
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
  otpBoxes: { flexDirection: 'row', gap: spacing.xs, position: 'relative' },
  otpBox: { flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface },
  otpBoxActive: { borderWidth: 2, borderColor: colors.primary },
  otpDigit: { color: colors.primaryDark, fontSize: 22, fontWeight: '700' },
  otpInput: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.01, color: 'transparent' },
});






