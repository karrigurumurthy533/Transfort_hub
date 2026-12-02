import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

function CameraIcon() {
  return <Svg width={26} height={26} viewBox="0 0 24 24"><Path d="M4 7.5h3l1.5-2h7l1.5 2h3A1.5 1.5 0 0 1 21.5 9v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z" fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinejoin="round"/><Path d="M16.5 12.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" fill="none" stroke="#FFFFFF" strokeWidth={1.8}/></Svg>;
}

export default function PhotoScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useRegistrationDraft();
  const [takingPhoto, setTakingPhoto] = useState(false);

  const takePhoto = async () => {
    setTakingPhoto(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Camera permission needed', 'Allow camera access to take your driver profile photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 0.85 });
      if (!result.canceled && result.assets[0]) updateDraft({ photoUri: result.assets[0].uri });
    } catch {
      Alert.alert('Could not open camera', 'Please try taking your photo again.');
    } finally {
      setTakingPhoto(false);
    }
  };

  return <RegistrationPage step={4} title="Take your profile photo">
    <AppText muted>Use your camera to add a clear photo of yourself.</AppText>
    <View style={styles.photoSection}>
      <View style={styles.photoFrame}>
        {draft.photoUri ? <Image source={{ uri: draft.photoUri }} resizeMode="cover" style={styles.photo} /> : <View style={styles.photoPlaceholder}><AppText variant="subtitle" muted>Your photo</AppText></View>}
        <Pressable accessibilityRole="button" accessibilityLabel={draft.photoUri ? 'Retake profile photo' : 'Take profile photo'} accessibilityState={{ disabled: takingPhoto }} onPress={() => void takePhoto()} disabled={takingPhoto} style={[styles.cameraButton, takingPhoto && styles.cameraButtonDisabled]}>
          <CameraIcon />
        </Pressable>
      </View>
      <AppText variant="caption" muted style={{ textAlign: 'center' }}>{draft.photoUri ? 'Tap the camera icon to retake your photo.' : 'Tap the camera icon to take your photo.'}</AppText>
    </View>
    <PrimaryButton title="Next" onPress={() => router.push('/(auth)/documents')} disabled={!draft.photoUri} />
  </RegistrationPage>;
}

const styles = StyleSheet.create({
  photoSection: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  photoFrame: { width: 220, height: 270, position: 'relative', borderRadius: 20 },
  photo: { width: '100%', height: '100%', borderRadius: 20 },
  photoPlaceholder: { flex: 1, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  cameraButton: { position: 'absolute', right: -10, bottom: -10, width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  cameraButtonDisabled: { opacity: 0.55 },
});
