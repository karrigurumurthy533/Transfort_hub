import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Image, Platform, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft, type RegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import type { TfliteModel } from 'react-native-fast-tflite';
import { validateDriverPhotoOnDevice } from '@/features/registration/driver-photo-validation';

type PhotoTarget = 'profile' | 'aadhaar' | 'pan';
const supportedPhotoTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'image/heif']);
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const driverCaptureSteps = [
  'Choose a plain, uncluttered background.',
  'Only capture the registered driver’s own photo. Face the camera directly and keep your head and shoulders in frame.',
  'Stand in bright, even light so your face is easy to see.',
  'Remove your helmet, sunglasses and face coverings.',
  'Do not use filters or beauty effects. Check the preview for blur, darkness or cropping.',
];

const driverIncorrectExamples = [] as const;

const documentCaptureSteps = [
  'Place the document flat on a plain, uncluttered background.',
  'Hold the camera directly above it and keep all four edges in frame.',
  'Use bright, even light and move the camera to avoid glare or shadows.',
  'Make sure all text and the photo are readable before capturing.',
  'Retake the image if it is dark, blurred or cropped.',
];

const aadhaarAllowed = [
  'Upload a clear and readable Aadhaar card.',
  'A masked Aadhaar is accepted; keep only the last 4/8 digits visible.',
  'Accepted formats: JPG, JPEG, PNG or PDF.',
  'Maximum file size: 2 MB.',
];

const aadhaarAvoid = [
  'Do not upload fake or edited Aadhaar cards.',
  'Do not upload blurred or damaged documents.',
  'Do not upload another person’s Aadhaar.',
  'Never share Aadhaar OTP or biometric details.',
];

const panAllowed = [
  'Upload a clear and readable PAN card.',
  'Make sure the card and its details belong to you.',
  'Accepted formats: JPG, JPEG, PNG or PDF.',
  'Maximum file size: 2 MB.',
];

const panAvoid = [
  'Do not upload fake or edited PAN cards.',
  'Do not upload blurred or damaged documents.',
  'Do not upload another person’s PAN card.',
  'Keep your PAN details private and secure.',
];

function validateProfilePhoto(asset: ImagePicker.ImagePickerAsset) {
  if (asset.type && asset.type !== 'image') return 'Choose a photo image file.';
  const mimeType = asset.mimeType?.toLowerCase();
  if (mimeType && !supportedPhotoTypes.has(mimeType)) return 'Use a JPEG, PNG or HEIC photo.';
  if (!asset.width || !asset.height) return 'We could not verify the photo dimensions. Please take it again.';
  if (asset.width < 300 || asset.height < 400) return 'Photo must be at least 300 × 400 pixels. Move closer and take it again.';
  if (asset.fileSize != null && asset.fileSize <= 0) return 'We could not verify the photo file. Please take it again.';
  if (asset.fileSize != null && asset.fileSize > 5 * 1024 * 1024) return 'Photo must be 5 MB or smaller. Retake it with the camera.';
  return null;
}

export default function PhotoCaptureGuideScreen() {
  const router = useRouter();
  const { target: targetParam, autoOpen } = useLocalSearchParams<{ target?: string; autoOpen?: string }>();
  const target: PhotoTarget = targetParam === 'aadhaar' || targetParam === 'pan' ? targetParam : 'profile';
  const { updateDraft } = useRegistrationDraft();
  const [previewAsset, setPreviewAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [validationBusy, setValidationBusy] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [documentScanBusy, setDocumentScanBusy] = useState(false);
  const scanProgress = useRef(new Animated.Value(0)).current;
  const [directLaunch, setDirectLaunch] = useState(autoOpen === '1');
  const [photoModel, setPhotoModel] = useState<TfliteModel | null>(null);
  const [photoModelFailed, setPhotoModelFailed] = useState(isExpoGo);
  const photoModelRef = useRef<TfliteModel | null>(null);
  const photoModelPromise = useRef<Promise<TfliteModel | null> | null>(null);
  const targetTitle = target === 'profile' ? 'Driver profile photo' : target === 'aadhaar' ? 'Aadhaar card photo' : 'PAN card photo';
  const step = target === 'profile' ? 4 : 5;
  useEffect(() => {
    if (target !== 'profile' || Platform.OS === 'web') return;
    if (isExpoGo) return;
    let active = true;
    // Metro needs a static asset require for a bundled TFLite model.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const bundledModel = require('../../assets/models/chc_s_wo_fiqa_float32.tflite');
    photoModelPromise.current = import('react-native-fast-tflite')
      .then(({ loadTensorflowModel }) => loadTensorflowModel(bundledModel, []))
      .then((model) => {
        photoModelRef.current = model;
        if (active) setPhotoModel(model);
        return model;
      })
      .catch(() => {
        if (active) setPhotoModelFailed(true);
        return null;
      });
    return () => { active = false; };
  }, [target]);
  const isDriverPhoto = target === 'profile';
  const isScanning = validationBusy || documentScanBusy;
  const captureSteps = isDriverPhoto ? driverCaptureSteps : documentCaptureSteps;
  const incorrectExamples = driverIncorrectExamples;

  useEffect(() => {
    if (!isScanning) {
      scanProgress.setValue(0);
      return;
    }
    const scanAnimation = Animated.loop(Animated.sequence([
      Animated.timing(scanProgress, { toValue: 1, duration: 1100, useNativeDriver: true }),
      Animated.timing(scanProgress, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    scanAnimation.start();
    return () => scanAnimation.stop();
  }, [isScanning, scanProgress]);

  const openCamera = useCallback(async () => {
    setCameraBusy(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Camera permission needed', 'Allow camera access to take this photo.');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.85,
        cameraType: target === 'profile' ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
      };
      if (target === 'profile') {
        options.allowsEditing = true;
        options.aspect = [3, 4];
      }
      const result = await ImagePicker.launchCameraAsync(options);
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setPreviewAsset(asset);
      setPreviewError(null);
      if (target !== 'profile') {
        setDocumentScanBusy(true);
        setTimeout(() => setDocumentScanBusy(false), 1100);
      }
    } catch {
      Alert.alert('Could not open camera', 'Please try taking the photo again.');
    } finally {
      setCameraBusy(false);
      setDirectLaunch(false);
    }
  }, [target]);

  useEffect(() => {
    if (autoOpen !== '1') return;
    const frame = requestAnimationFrame(() => void openCamera());
    return () => cancelAnimationFrame(frame);
  }, [autoOpen, openCamera]);

  const handlePreviewNext = async () => {
    if (!previewAsset || validationBusy) return;
    setValidationBusy(true);
    setPreviewError(null);
    try {
      if (target === 'profile') {
        let validationError = validateProfilePhoto(previewAsset);
        if (!validationError) {
          const model = photoModelRef.current ?? await photoModelPromise.current;
          if (model) {
            validationError = await validateDriverPhotoOnDevice(previewAsset.uri, model);
          } else {
            validationError = isExpoGo
              ? 'Install the Srirangam Logistics development APK to run the required on-device photo checks.'
              : 'On-device photo checks could not load. Please restart the app and try again.';
          }
        }
        if (validationError) {
          setPreviewError(validationError);
          return;
        }
      }
    } catch (error) {
      console.error('[DriverPhotoValidation] Check failed:', error);
      const detail = error instanceof Error ? error.message.trim() : '';
      setPreviewError(detail ? `Photo check failed: ${detail}` : 'Photo check failed unexpectedly. Please retake the photo and try again.');
      return;
    } finally {
      setValidationBusy(false);
    }

    if (target === 'profile') {
      updateDraft({ photoUri: previewAsset.uri });
    } else {
      const file = {
        name: previewAsset.fileName || `${target}-photo.jpg`,
        size: previewAsset.fileSize,
        uri: previewAsset.uri,
        mimeType: 'image/jpeg',
      };
      updateDraft({ [target]: file } as Pick<RegistrationDraft, 'aadhaar' | 'pan'>);
    }
    router.back();
  };

  if (previewAsset) {
    return <RegistrationPage step={step} title="Photo preview" accentColor={colors.navy} footer={<>
      <PrimaryButton secondary title="Retake" disabled={cameraBusy || validationBusy} onPress={() => void openCamera()} style={{ borderColor: colors.blue }} labelStyle={{ color: colors.navy }} />
      <PrimaryButton title={validationBusy ? 'Checking photo…' : 'Next'} disabled={cameraBusy || validationBusy} onPress={() => void handlePreviewNext()} style={{ backgroundColor: colors.navy }} />
    </>}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>{targetTitle}</AppText>
      <View style={{ width: '100%', height: 380, maxHeight: 500, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 20, backgroundColor: colors.navy }}>
        <Image source={{ uri: previewAsset.uri }} accessibilityLabel={`${targetTitle} preview`} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
        {isScanning ? <>
          <Animated.View style={{ position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: colors.yellow, shadowColor: colors.orange, shadowOpacity: 0.9, shadowRadius: 8, transform: [{ translateY: scanProgress.interpolate({ inputRange: [0, 1], outputRange: [-185, 185] }) }] }} />
          <View style={{ position: 'absolute', left: spacing.sm, right: spacing.sm, bottom: spacing.sm, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: 12, backgroundColor: colors.navy }}>
            <AppText variant="label" style={{ color: colors.white }}>{isDriverPhoto ? 'Scanning photo…' : 'Scanning document…'}</AppText>
          </View>
        </> : null}
      </View>
      {previewError ? <View accessibilityRole="alert" style={{ gap: spacing.xxs, padding: spacing.md, borderWidth: 1, borderColor: colors.orange, borderRadius: 14, backgroundColor: colors.bluePale }}>
        <AppText variant="label" style={{ color: colors.navy }}>Photo needs attention</AppText>
        <AppText style={{ color: colors.text }}>{previewError}</AppText>
      </View> : null}
      <AppText muted style={{ textAlign: 'center' }}>Check that the image is clear and shows the correct photo before using it.</AppText>
    </RegistrationPage>;
  }

  if (directLaunch && !previewAsset) return <>
    <Stack.Screen options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
    <View pointerEvents="none" style={{ flex: 1, backgroundColor: 'transparent' }} />
  </>;

  return <RegistrationPage step={step} title="Photo Capture Guide" accentColor={colors.navy} footer={<PrimaryButton title="Got It – Open Camera" disabled={cameraBusy || (target === 'profile' && !photoModel && !photoModelFailed)} onPress={() => void openCamera()} style={{ backgroundColor: colors.navy }} />}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
      <AppText variant="subtitle" style={{ flex: 1, color: colors.navy }}>{targetTitle}</AppText>
      <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.bluePale }}><AppText variant="caption" style={{ color: colors.navy, fontWeight: '700' }}>Required</AppText></View>
    </View>
    <AppText muted>Use this guide to capture a clear photo. You can review and retake it before returning to registration.</AppText>
    {isDriverPhoto && <AppText muted>{photoModel ? 'Your profile photo is checked on this device before it can be used.' : isExpoGo ? 'Install the Srirangam Logistics development APK to enable on-device photo checks.' : photoModelFailed ? 'On-device checks could not load. Restart the app to continue.' : 'Preparing on-device photo checks...'}</AppText>}

    <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.success} size={20} />
        <AppText variant="subtitle" style={{ color: colors.navy }}>{isDriverPhoto ? 'Good driver photo example' : target === 'aadhaar' ? 'Good Aadhaar example' : 'Good PAN example'}</AppText>
      </View>
      <View style={{ width: '100%', maxWidth: isDriverPhoto ? undefined : 375, height: isDriverPhoto ? 250 : undefined, aspectRatio: isDriverPhoto ? undefined : 1.5, alignSelf: isDriverPhoto ? undefined : 'center', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 15, borderWidth: 2, borderColor: colors.orange, backgroundColor: '#FFFFFF' }}>
        {isDriverPhoto ? <Image source={require('../../assets/images/photo.png')} accessibilityLabel="Example of a clearly visible driver facing the camera" resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : target === 'aadhaar' ? <Image source={require('../../assets/images/ADHAR.png')} accessibilityLabel="Good Aadhaar document example" resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : target === 'pan' ? <Image source={require('../../assets/images/PAN.png')} accessibilityLabel="Good PAN document example" resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <View style={{ width: '78%', height: 220, justifyContent: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}><SymbolView name={{ ios: 'doc.text', android: 'description', web: 'description' }} tintColor={colors.orange} size={26} /><AppText variant="label" style={{ color: colors.navy }}>Document fully in frame</AppText></View>
          <View style={{ gap: spacing.sm }}><View style={{ height: 8, width: '82%', borderRadius: 4, backgroundColor: colors.border }} /><View style={{ height: 8, width: '100%', borderRadius: 4, backgroundColor: colors.border }} /><View style={{ height: 8, width: '68%', borderRadius: 4, backgroundColor: colors.border }} /></View>
        </View>}
      </View>
      <AppText variant="caption" muted>{isDriverPhoto ? 'Face forward, evenly lit and fully visible against a simple background.' : target === 'aadhaar' ? 'Use a clear, readable Aadhaar image in the frame.' : target === 'pan' ? 'Use a clear, readable PAN image in the frame.' : 'All edges are visible, with even light and readable details.'}</AppText>
    </View>

    <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>How to capture a good photo</AppText>
      {captureSteps.map((instruction, index) => <View key={instruction} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <View style={{ width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.yellow }}><AppText variant="caption" style={{ color: colors.navy, fontWeight: '800' }}>{index + 1}</AppText></View>
        <AppText muted style={{ flex: 1 }}>{instruction}</AppText>
      </View>)}
    </View>

    {target === 'aadhaar' || target === 'pan' ? <View style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: '#9AD7A3', backgroundColor: '#F0FFF2' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor="#159447" size={22} />
          <AppText variant="subtitle" style={{ color: '#146B32' }}>Good / Allowed</AppText>
        </View>
        {(target === 'aadhaar' ? aadhaarAllowed : panAllowed).map((rule) => <View key={rule} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
          <AppText style={{ color: '#159447', fontWeight: '800' }}>✓</AppText>
          <AppText muted style={{ flex: 1 }}>{rule}</AppText>
        </View>)}
      </View>
      <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.orange, backgroundColor: colors.bluePale }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <SymbolView name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }} tintColor={colors.orange} size={22} />
          <AppText variant="subtitle" style={{ color: colors.navy }}>Avoid / Not Allowed</AppText>
        </View>
        {(target === 'aadhaar' ? aadhaarAvoid : panAvoid).map((rule) => <View key={rule} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
          <AppText style={{ color: colors.orange, fontWeight: '800' }}>×</AppText>
          <AppText muted style={{ flex: 1 }}>{rule}</AppText>
        </View>)}
      </View>
    </View> : null}

    {isDriverPhoto ? <View style={{ gap: spacing.sm }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>Avoid these photo issues</AppText>
      <Image source={require('../../assets/images/avoid.png')} accessibilityLabel="Examples of photos to avoid" resizeMode="contain" style={{ width: '100%', height: 220, borderRadius: 16, backgroundColor: colors.bluePale }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {incorrectExamples.map((example) => <View key={example.title} style={{ width: '48%', minHeight: 122, flexGrow: 1, gap: spacing.xs, padding: spacing.sm, borderRadius: 16, borderWidth: 1, borderColor: colors.orange, backgroundColor: colors.bluePale }}>
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.yellow }}><SymbolView name={example.icon} tintColor={colors.navy} size={21} /></View>
          <AppText variant="label" style={{ color: colors.navy }}>{example.title}</AppText>
          <AppText variant="caption" muted>{example.detail}</AppText>
        </View>)}
      </View>
    </View> : null}
  </RegistrationPage>;
}
