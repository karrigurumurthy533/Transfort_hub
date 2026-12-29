import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useLegalAgreements, type LegalDocumentId } from '@/features/legal-agreements/legal-agreement-context';
import { LegalPage } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { submitDriverRegistration } from '@/features/registration/driver-registration-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const documentNames: { id: LegalDocumentId; title: string }[] = [
  { id: 'terms', title: 'Terms & Conditions' },
  { id: 'employment', title: 'Employment Agreement' },
  { id: 'policies', title: 'Driver Policies' },
  { id: 'privacy', title: 'Privacy Policy' },
];

export default function LegalConfirmationScreen() {
  const router = useRouter();
  const { draft } = useRegistrationDraft();
  const { accepted, allAccepted } = useLegalAgreements();
  const [typedName, setTypedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const submissionLock = useRef(false);
  const [confirmed, setConfirmed] = useState(false);
  const [paths, setPaths] = useState<string[]>([]);
  const [padSize, setPadSize] = useState({ width: 1, height: 1 });
  const hasSignature = paths.length > 0;
  const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const panResponder = useMemo(() => PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: ({ nativeEvent }) => {
        setPaths((current) => [...current, `M ${nativeEvent.locationX} ${nativeEvent.locationY}`]);
      },
      onPanResponderMove: ({ nativeEvent }) => {
        const point = ` L ${nativeEvent.locationX} ${nativeEvent.locationY}`;
        setPaths((current) => {
          if (current.length === 0) return current;
          const next = [...current];
          next[next.length - 1] += point;
          return next;
        });
      },
      onPanResponderRelease: () => undefined,
      onPanResponderTerminate: () => undefined,
  }), []);

  const canComplete = allAccepted && confirmed && (typedName.trim().length > 0 || hasSignature);
  const complete = async () => {
    if (!canComplete || submissionLock.current) return;
    submissionLock.current = true;
    setSubmitting(true);
    setSubmissionError(null);
    try {
      const signatureSvg = paths.length
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${padSize.width} ${padSize.height}">${paths.map((path) => `<path d="${path}" fill="none" stroke="#B7192B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`
        : '';
      await submitDriverRegistration(draft, allAccepted, typedName, signatureSvg);
      router.replace('/(auth)/registration-success');
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Registration could not be submitted. Please try again.');
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  };

  return <LegalPage title="Review & Confirm" subtitle="Confirm the documents and provide your signature to finish registration." eyebrow="FINAL STEP" onBack={() => { if (!submitting) router.back(); }} footer={<>
    <PrimaryButton brand title={submitting ? 'Submitting…' : 'Complete Registration'} disabled={!canComplete || submitting} onPress={() => void complete()} style={{ backgroundColor: colors.navy }} />
    <PrimaryButton secondary title="Review Documents" onPress={() => router.push({ pathname: '/(auth)/legal', params: { returnTo: 'confirmation' } })} style={{ borderColor: colors.orange }} labelStyle={{ color: colors.orange }} />
  </>}>
    <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>Agreement summary</AppText>
      {documentNames.map(({ id, title }) => <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <SymbolView name={{ ios: accepted[id] ? 'checkmark.circle.fill' : 'xmark.circle', android: accepted[id] ? 'check_circle' : 'cancel', web: accepted[id] ? 'check_circle' : 'cancel' }} tintColor={accepted[id] ? colors.success : colors.danger} size={19} />
        <AppText style={{ flex: 1 }}>{title}</AppText>
        <AppText variant="caption" style={{ color: accepted[id] ? colors.success : colors.danger, fontWeight: '700' }}>{accepted[id] ? 'Accepted' : 'Pending'}</AppText>
      </View>)}
    </View>

    <View style={{ gap: spacing.xs, padding: spacing.md, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <AppText variant="eyebrow" style={{ color: colors.blue }}>DRIVER DETAILS</AppText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}><AppText muted>Full name</AppText><AppText variant="label" style={{ flex: 1, textAlign: 'right' }}>{draft.fullName || 'Not provided'}</AppText></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}><AppText muted>Driver ID</AppText><AppText variant="label" style={{ flex: 1, textAlign: 'right' }}>Assigned after application review</AppText></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}><AppText muted>Confirmation date</AppText><AppText variant="label" style={{ flex: 1, textAlign: 'right' }}>{date}</AppText></View>
    </View>

    <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <View style={{ gap: spacing.xxs }}>
        <AppText variant="subtitle" style={{ color: colors.navy }}>Digital signature</AppText>
        <AppText variant="caption" muted>Sign in the box using your finger, or confirm by typing your full name below.</AppText>
      </View>
      <View onLayout={({ nativeEvent }) => setPadSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })} {...panResponder.panHandlers} style={{ height: 148, overflow: 'hidden', borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }}>
        <Svg pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${padSize.width} ${padSize.height}`}>
          {paths.map((path, index) => <Path key={`${index}-${path.length}`} d={path} stroke={colors.navy} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
        </Svg>
        {!hasSignature ? <View pointerEvents="none" style={{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: 30, alignItems: 'center' }}><AppText variant="caption" muted>Sign here</AppText></View> : null}
        <View pointerEvents="none" style={{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: 25, height: 1, backgroundColor: colors.border }} />
      </View>
      <Pressable accessibilityRole="button" onPress={() => setPaths([])} style={{ alignSelf: 'flex-start', paddingVertical: spacing.xs, paddingHorizontal: spacing.sm }}>
        <AppText variant="label" style={{ color: colors.orange }}>Clear signature</AppText>
      </Pressable>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="label">Typed full-name confirmation</AppText>
        <TextInput value={typedName} onChangeText={setTypedName} placeholder="Type your full name" autoCapitalize="words" autoCorrect={false} accessibilityLabel="Type your full name for confirmation" style={{ minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: spacing.md, color: colors.text, fontSize: 15 }} />
      </View>
    </View>

    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: confirmed }} onPress={() => setConfirmed((current) => !current)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs }}>
      <View style={{ width: 23, height: 23, borderRadius: 6, borderWidth: 1.5, borderColor: confirmed ? colors.orange : colors.border, backgroundColor: confirmed ? colors.orange : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{confirmed ? <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>✓</AppText> : null}</View>
      <AppText style={{ flex: 1 }}>I confirm that I have reviewed and voluntarily agreed to all the above documents.</AppText>
    </Pressable>
    {submissionError ? <View accessibilityRole="alert" style={{ padding: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: colors.danger, backgroundColor: '#FFF1F0' }}>
      <AppText style={{ color: colors.danger }}>{submissionError}</AppText>
    </View> : null}
  </LegalPage>;
}
