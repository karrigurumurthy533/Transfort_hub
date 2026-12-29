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

  return <RegistrationPage step={4} title="Driver profile photo" showContentCard={false} progressColor={colors.orange} footer={<PrimaryButton brand title="Next" disabled={!draft.photoUri} onPress={() => router.push('/(auth)/documents')} />}>
    <View style={{ gap: spacing.xxs }}>
      <AppText variant="subtitle" style={{ color: '#111827' }}>Profile photo</AppText>
      <AppText muted>Capture a clear photo in good lighting.</AppText>
    </View>
    <View style={{ gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface }}>
      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        {draft.photoUri ? <Image source={{ uri: draft.photoUri }} accessibilityLabel="Captured driver profile photo" resizeMode="cover" style={{ width: 156, height: 156, borderRadius: 78, borderWidth: 3, borderColor: colors.yellow }} /> : <View style={{ width: 156, height: 156, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.navy, borderRadius: 78, backgroundColor: colors.yellowSoft }}>
          <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.navy} size={38} />
          <AppText variant="caption" style={{ color: colors.navyDark, fontWeight: '600' }}>Add a clear photo</AppText>
        </View>}
        <AppText variant="caption" muted>Keep your face centered and clearly visible.</AppText>
      </View>
      <Pressable accessibilityRole="button" onPress={takePhoto} style={({ pressed }) => ({ minHeight: 50, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 15, borderWidth: 1.5, borderColor: colors.navy, backgroundColor: pressed ? colors.yellowSoft : colors.white })}>
        <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.navy} size={19} />
        <AppText variant="label" style={{ color: colors.navy }}>{draft.photoUri ? 'Retake Photo' : 'Take Photo'}</AppText>
      </Pressable>
    </View>
    <View style={{ gap: spacing.xs, padding: spacing.md, borderRadius: 15, backgroundColor: colors.yellowSoft }}>
      <AppText variant="label" style={{ color: colors.navyDark }}>Photo rules</AppText>
      {photoRules.map((rule) => <View key={rule} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}><AppText style={{ color: colors.navy, fontWeight: '800' }}>•</AppText><AppText variant="caption" muted style={{ flex: 1 }}>{rule}</AppText></View>)}
    </View>
    <Pressable accessibilityRole="link" onPress={openGuide} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <AppText variant="label" style={{ color: colors.navy, textDecorationLine: 'underline' }}>View Photo Guidelines</AppText>
      <SymbolView name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }} tintColor={colors.navy} size={15} />
    </Pressable>
  </RegistrationPage>;
}
