import { useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft, type RegistrationDraft, type RegistrationFile } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type DocumentKey = 'aadhaar' | 'pan';
const requiredDocuments: { key: DocumentKey; title: string; description: string; rules: string[] }[] = [
  { key: 'aadhaar', title: 'Aadhaar card', description: 'Capture a clear photo or choose a PDF copy.', rules: ['Keep the document flat and all edges in frame.', 'Make sure the text and photo are readable.', 'Avoid glare, shadows and blur.'] },
  { key: 'pan', title: 'PAN card', description: 'Capture a clear photo or choose a PDF copy.', rules: ['Keep the full card inside the frame.', 'Make sure the text and photo are readable.', 'Avoid glare, shadows and blur.'] },
];

function isImageFile(file: RegistrationFile) {
  return /\.(jpe?g|png|heic|heif)(?:$|\?)/i.test(file.name) || /\.(jpe?g|png|heic|heif)(?:$|\?)/i.test(file.uri);
}

export default function DocumentsScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useRegistrationDraft();
  const [busyDocument, setBusyDocument] = useState<DocumentKey | null>(null);

  const openPhotoGuide = (target: DocumentKey) => router.push({ pathname: '/(auth)/photo-guide', params: { target } });
  const takePhoto = (target: DocumentKey) => router.push({ pathname: '/(auth)/photo-guide', params: { target, autoOpen: '1' } });

  const chooseDocument = async (key: DocumentKey) => {
    setBusyDocument(key);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true, multiple: false });
      if (!result.canceled && result.assets[0]) {
        const { name, size, uri, mimeType } = result.assets[0];
        const file = { name, size, uri, mimeType };
        updateDraft({ [key]: file } as Pick<RegistrationDraft, DocumentKey>);
      }
    } catch {
      Alert.alert('Could not select document', 'Please try choosing the file again.');
    } finally {
      setBusyDocument(null);
    }
  };

  const next = () => {
    if (!draft.aadhaar || !draft.pan) {
      Alert.alert('Documents required', 'Add your Aadhaar and PAN to continue.');
      return;
    }
    router.push('/(auth)/bank-details');
  };

  return <RegistrationPage step={5} title="Upload your documents" footer={<PrimaryButton brand title="Next" onPress={next} disabled={!draft.aadhaar || !draft.pan} />}>
    <AppText muted>Capture a clear photo or choose a document file for each required item.</AppText>
    {requiredDocuments.map(({ key, title, description, rules }) => {
      const file = draft[key];
      const imageFile = file ? isImageFile(file) : false;
      return <View key={key} style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ flex: 1, color: '#111827' }}>{title}</AppText>
          <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.brandRedSoft }}><AppText variant="caption" style={{ color: colors.brandRedDark, fontWeight: '700' }}>Required</AppText></View>
        </View>
        <AppText variant="caption" muted>{file ? file.name : description}</AppText>
        {file && imageFile ? <Image source={{ uri: file.uri }} accessibilityLabel={`${title} photo preview`} resizeMode="cover" style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: colors.white }} /> : <View style={{ minHeight: 126, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, borderRadius: 14, backgroundColor: colors.white }}>
          <SymbolView name={{ ios: file ? 'doc.text' : 'camera', android: file ? 'description' : 'photo_camera', web: file ? 'description' : 'photo_camera' }} tintColor={colors.textMuted} size={30} />
          <AppText variant="caption" muted>{file ? 'Document selected' : 'Photo placeholder'}</AppText>
        </View>}
        <Pressable accessibilityRole="button" onPress={() => takePhoto(key)} style={({ pressed }) => ({ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, backgroundColor: pressed ? colors.brandRedDark : colors.brandRed })}>
          <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.white} size={18} />
          <AppText variant="label" style={{ color: colors.white }}>{file ? 'Retake Photo' : 'Take Photo'}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => void chooseDocument(key)} disabled={busyDocument !== null} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.brandRed, backgroundColor: colors.surface }}>
          <AppText variant="label" style={{ color: colors.brandRed }}>{busyDocument === key ? 'Opening files…' : file ? 'Choose another file' : `Choose ${title} file`}</AppText>
        </Pressable>
        <View style={{ gap: spacing.xxs }}>
          <AppText variant="label" style={{ color: colors.brandRedDark }}>Photo rules</AppText>
          {rules.map((rule) => <View key={rule} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}><AppText style={{ color: colors.brandRed, fontWeight: '800' }}>•</AppText><AppText variant="caption" muted style={{ flex: 1 }}>{rule}</AppText></View>)}
        </View>
        <Pressable accessibilityRole="link" onPress={() => openPhotoGuide(key)} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <AppText variant="label" style={{ color: colors.brandRed, textDecorationLine: 'underline' }}>View Photo Guidelines</AppText>
          <SymbolView name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }} tintColor={colors.brandRed} size={15} />
        </Pressable>
      </View>;
    })}
    <AppText variant="caption" muted>Your Aadhaar and PAN will be uploaded when you complete registration.</AppText>
  </RegistrationPage>;
}
