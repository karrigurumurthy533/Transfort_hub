import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { SurfaceCard } from '@/shared/components/surface-card';
import { useRegistrationDraft, type RegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type DocumentKey = 'aadhaar' | 'pan' | 'rc';
const requiredDocuments: { key: DocumentKey; title: string; description: string }[] = [
  { key: 'aadhaar', title: 'Aadhaar card', description: 'Upload the front/back or a PDF copy.' },
  { key: 'pan', title: 'PAN card', description: 'Upload a clear image or a PDF copy.' },
  { key: 'rc', title: 'Vehicle RC', description: 'Upload your vehicle registration certificate.' },
];

export default function DocumentsScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useRegistrationDraft();
  const [busyDocument, setBusyDocument] = useState<DocumentKey | null>(null);

  const chooseDocument = async (key: DocumentKey) => {
    setBusyDocument(key);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true, multiple: false });
      if (!result.canceled && result.assets[0]) {
        const { name, size, uri } = result.assets[0];
        const file = { name, size, uri };
        updateDraft({ [key]: file } as Pick<RegistrationDraft, DocumentKey>);
      }
    } catch {
      Alert.alert('Could not select document', 'Please try choosing the file again.');
    } finally {
      setBusyDocument(null);
    }
  };

  const next = () => {
    if (!draft.aadhaar || !draft.pan || !draft.rc) {
      Alert.alert('Documents required', 'Add your Aadhaar, PAN and vehicle RC to continue.');
      return;
    }
    router.push('/(auth)/bank-details');
  };

  return <RegistrationPage step={5} title="Upload your documents">
        
    <AppText muted>Select a photo or PDF for each required document.</AppText>
    {requiredDocuments.map(({ key, title, description }) => {
      const file = draft[key];
      return <SurfaceCard key={key} style={{ gap: spacing.sm }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle">{title}</AppText>
          <AppText variant="caption" muted>{file ? file.name : description}</AppText>
        </View>
        <Pressable accessibilityRole="button" onPress={() => void chooseDocument(key)} disabled={busyDocument !== null} style={{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" style={{ color: colors.primary }}>{busyDocument === key ? 'Opening files…' : file ? 'Replace file' : `Choose ${title}`}</AppText>
        </Pressable>
      </SurfaceCard>;
    })}
    <AppText variant="caption" muted>Selected files stay on this device in this preview; server upload is not connected.</AppText>
    <PrimaryButton title="Next" onPress={next} disabled={!draft.aadhaar || !draft.pan || !draft.rc} />
  </RegistrationPage>;
}



