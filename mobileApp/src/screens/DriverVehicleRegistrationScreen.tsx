import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { submitDriverVehicle, type VehicleRcFile } from '@/features/registration/driver-vehicle-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function DriverVehicleRegistrationScreen() {
  const router = useRouter();
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [rcFile, setRcFile] = useState<VehicleRcFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const chooseRc = async () => {
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/jpeg', 'image/png', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      setRcFile({
        name: file.name,
        uri: file.uri,
        mimeType: file.mimeType || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        size: file.size,
      });
    } catch {
      setError('Could not open your files. Please try again.');
    }
  };

  const submit = async () => {
    if (busy) return;
    setError('');
    if (!/^[A-Z0-9-]{4,20}$/.test(vehicleNumber.trim().toUpperCase().replace(/\s+/g, ''))) {
      setError('Enter a valid vehicle number (4 to 20 letters, numbers, or hyphens).');
      return;
    }
    if (!rcFile) {
      setError('Upload your vehicle RC to continue.');
      return;
    }
    setBusy(true);
    try {
      await submitDriverVehicle(vehicleNumber, vehicleType, rcFile);
      router.replace('/(driver)/(tabs)');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Vehicle details could not be submitted. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <AppScreen backgroundColor={colors.primaryDark} scrollContentStyle={{ backgroundColor: colors.surface }} contentStyle={styles.content}>
    <View style={styles.header}>
      <AppText variant="eyebrow" style={styles.eyebrow}>DRIVER VERIFICATION</AppText>
      <AppText variant="title" style={styles.title}>Vehicle details</AppText>
      <AppText style={styles.subtitle}>Your profile is under verification. Add your vehicle number and RC so the team can review them together.</AppText>
    </View>

    <View style={styles.form}>
      <View style={styles.field}>
        <AppText variant="label">Vehicle registration number *</AppText>
        <TextInput value={vehicleNumber} onChangeText={(value) => setVehicleNumber(value.toUpperCase())} placeholder="e.g. KA01AB1234" autoCapitalize="characters" autoCorrect={false} maxLength={20} style={styles.input} />
      </View>
      <View style={styles.field}>
        <AppText variant="label">Vehicle type</AppText>
        <TextInput value={vehicleType} onChangeText={setVehicleType} placeholder="e.g. Two wheeler" maxLength={60} style={styles.input} />
      </View>

      <View style={styles.field}>
        <AppText variant="label">Vehicle RC *</AppText>
        <AppText variant="caption" muted>Upload a clear JPG, PNG, or PDF. Maximum 5 MB.</AppText>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void chooseRc()} style={styles.fileButton}>
          <AppText variant="label" style={styles.fileButtonText}>{rcFile ? 'Replace RC document' : 'Choose RC document'}</AppText>
        </Pressable>
        {rcFile ? <AppText variant="caption" style={styles.fileName}>{rcFile.name}</AppText> : null}
      </View>

      {error ? <AppText accessibilityRole="alert" style={styles.error}>{error}</AppText> : null}
      <PrimaryButton title={busy ? 'Submitting…' : 'Submit vehicle details'} disabled={busy} onPress={() => void submit()} />
    </View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.lg, paddingTop: spacing.xl },
  header: { gap: spacing.xs, padding: spacing.lg, borderRadius: 22, backgroundColor: colors.primaryDark },
  eyebrow: { color: colors.goldSoft, letterSpacing: 1.5 },
  title: { color: colors.white },
  subtitle: { color: colors.goldSoft, lineHeight: 21 },
  form: { gap: spacing.lg, padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  field: { gap: spacing.xs },
  input: { minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: spacing.md, color: colors.text, fontSize: 15 },
  fileButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.goldLight },
  fileButtonText: { color: colors.primaryDark },
  fileName: { color: colors.primary, fontWeight: '600' },
  error: { color: colors.danger, fontWeight: '600' },
});
