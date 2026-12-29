import { Image, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const photoRules = [
  'Face clearly visible and looking at the camera.',
  'Plain background with enough light.',
  'No helmet, sunglasses, face coverings, filters or beauty effects.',
  'Photo must be clear, not dark, blurred or cropped.',
  'Only capture the registered driver’s own photo.',
];

export default function PhotoScreen() {
  const router = useRouter();
  const { draft } = useRegistrationDraft();
  const openGuide = () => router.push({ pathname: '/(auth)/photo-guide', params: { target: 'profile' } });
  const takePhoto = () => router.push({ pathname: '/(auth)/photo-guide', params: { target: 'profile', autoOpen: '1' } });

  return <RegistrationPage step={4} title="Driver profile photo" accentColor={colors.navy} onBack={() => router.back()} footer={<PrimaryButton title="Next" disabled={!draft.photoUri} onPress={() => router.push('/(auth)/documents')} style={{ backgroundColor: colors.navy }} />}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>Profile photo</AppText>
      <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.bluePale }}><AppText variant="caption" style={{ color: colors.navy, fontWeight: '700' }}>Required</AppText></View>
    </View>
    <AppText muted>Use a clear photo of the registered driver. Your photo is shown here after you capture and use it.</AppText>
    <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface }}>
      {draft.photoUri ? <Image source={{ uri: draft.photoUri }} accessibilityLabel="Captured driver profile photo" resizeMode="cover" style={{ width: 190, height: 225, borderRadius: 17 }} /> : <View style={{ width: 190, height: 225, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, borderRadius: 17, backgroundColor: colors.white }}>
        <SymbolView name={{ ios: 'person.crop.rectangle', android: 'account_box', web: 'account_box' }} tintColor={colors.textMuted} size={42} />
        <AppText variant="caption" muted>Photo placeholder</AppText>
      </View>}
      <Pressable accessibilityRole="button" onPress={takePhoto} style={({ pressed }) => ({ minHeight: 48, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, backgroundColor: pressed ? colors.navy : colors.orange })}>
        <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.white} size={19} />
        <AppText variant="label" style={{ color: colors.white }}>{draft.photoUri ? 'Retake Photo' : 'Take Photo'}</AppText>
      </Pressable>
    </View>
    <View style={{ gap: spacing.xs, padding: spacing.md, borderRadius: 15, backgroundColor: colors.bluePale }}>
      <AppText variant="label" style={{ color: colors.navy }}>Photo rules</AppText>
      {photoRules.map((rule) => <View key={rule} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}><AppText style={{ color: colors.orange, fontWeight: '800' }}>•</AppText><AppText variant="caption" muted style={{ flex: 1 }}>{rule}</AppText></View>)}
    </View>
    <Pressable accessibilityRole="link" onPress={openGuide} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <AppText variant="label" style={{ color: colors.orange, textDecorationLine: 'underline' }}>View Photo Guidelines</AppText>
      <SymbolView name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }} tintColor={colors.orange} size={15} />
    </Pressable>
  </RegistrationPage>;
}
