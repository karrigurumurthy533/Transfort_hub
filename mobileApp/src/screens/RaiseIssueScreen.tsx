import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { createDriverIssue } from '@/features/trips/driver-issue-api';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const NAVY = '#101F42';
const ORANGE = '#F2A51A';
const PALE_ORANGE = '#FFF3DF';
const BORDER = '#DDE2E9';

const issueTypes = ['Orders & delivery', 'Earnings & payouts', 'Account & documents', 'App support', 'Delivery delay', 'Customer issue', 'Vehicle issue', 'App issue', 'Other'] as const;

export default function RaiseIssueScreen() {
  const { tripId, issueType } = useLocalSearchParams<{ tripId?: string; issueType?: string }>();
  const orderId = tripId || 'General';
  const isSupportComplaint = Boolean(issueType);
  const initialIssue = issueTypes.find((issue) => issue === issueType) ?? null;
  const [selectedIssue, setSelectedIssue] = useState<(typeof issueTypes)[number] | null>(initialIssue);
  const [note, setNote] = useState('');
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recordingStatus = useAudioRecorderState(audioRecorder, 250);
  const audioPlayer = useAudioPlayer(audioUri ?? undefined);
  const playerStatus = useAudioPlayerStatus(audioPlayer);

  const toggleRecording = async () => {
    try {
      if (recordingStatus.isRecording) {
        await audioRecorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        setAudioUri(audioRecorder.uri ?? null);
        return;
      }
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microphone access needed', 'Allow microphone access to record an issue voice note.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch {
      Alert.alert('Could not record audio', 'Please try recording your issue again.');
    }
  };

  const submitIssue = async () => {
    if (!selectedIssue || (!note.trim() && !audioUri) || recordingStatus.isRecording || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await createDriverIssue({
        issueType: selectedIssue,
        note: note.trim(),
        orderId: tripId ? orderId : undefined,
        audio: audioUri ? { uri: audioUri, name: 'issue-voice-note.m4a', mimeType: 'audio/mp4' } : undefined,
      });
      Alert.alert(isSupportComplaint ? 'Complaint submitted' : 'Issue submitted', tripId ? 'Your issue for order ' + orderId + ' has been submitted.' : isSupportComplaint ? 'Your complaint has been submitted.' : 'Your issue has been submitted.', [{ text: 'Done', onPress: () => router.back() }]);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not submit your issue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitDisabled = !selectedIssue || (!note.trim() && !audioUri) || recordingStatus.isRecording || isSubmitting;

  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader title={isSupportComplaint ? 'Submit Complaint' : 'Add an Issue'} />}>
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
{tripId ? (
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: PALE_ORANGE, borderColor: BORDER }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#F6F7FB' }}>
            <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={NAVY} size={22} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: NAVY }}>Order #{orderId}</AppText>
            <AppText variant="caption" muted>Dmart, Madhapur to Kondapur, Hyderabad</AppText>
          </View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={NAVY} size={16} />
        </SurfaceCard>
        ) : null}

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: NAVY, fontSize: 18, fontWeight: '800' }}>What is the issue?</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {issueTypes.map((issue) => {
              const selected = selectedIssue === issue;
              return (
                <Pressable key={issue} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSelectedIssue(issue)} style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 999, borderWidth: 1, borderColor: selected ? NAVY : BORDER, backgroundColor: selected ? NAVY : '#F6F7FB' }}>
                  <AppText variant="caption" style={{ color: selected ? colors.white : NAVY, fontWeight: '700' }}>{issue}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: NAVY, fontSize: 18, fontWeight: '800' }}>Add a note</AppText>
          <TextInput value={note} onChangeText={setNote} multiline textAlignVertical="top" placeholder="Describe what happened" placeholderTextColor={colors.textMuted} accessibilityLabel="Issue note" style={{ minHeight: 112, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderColor: BORDER, backgroundColor: '#F6F7FB', color: colors.text, fontSize: 15, lineHeight: 22 }} />
        </View>

        <SurfaceCard style={{ gap: spacing.sm, padding: spacing.md, borderColor: BORDER }}>
          <AppText variant="label" style={{ color: NAVY }}>Voice note (optional)</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable accessibilityRole="button" onPress={() => void toggleRecording()} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, backgroundColor: recordingStatus.isRecording ? colors.danger : pressed ? BORDER : PALE_ORANGE })}>
              <SymbolView name={{ ios: recordingStatus.isRecording ? 'stop.fill' : 'mic.fill', android: recordingStatus.isRecording ? 'stop' : 'mic', web: recordingStatus.isRecording ? 'stop' : 'mic' }} tintColor={recordingStatus.isRecording ? colors.white : NAVY} size={18} />
              <AppText variant="label" style={{ color: recordingStatus.isRecording ? colors.white : NAVY, fontWeight: '700' }}>{recordingStatus.isRecording ? 'Stop recording' : audioUri ? 'Record again' : 'Record audio'}</AppText>
            </Pressable>
            {audioUri && !recordingStatus.isRecording ? (
              <Pressable accessibilityRole="button" onPress={() => playerStatus.playing ? audioPlayer.pause() : audioPlayer.play()} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, borderWidth: 1, borderColor: BORDER, backgroundColor: pressed ? PALE_ORANGE : '#F6F7FB' })}>
                <SymbolView name={{ ios: playerStatus.playing ? 'pause.fill' : 'play.fill', android: playerStatus.playing ? 'pause' : 'play_arrow', web: playerStatus.playing ? 'pause' : 'play_arrow' }} tintColor={NAVY} size={18} />
                <AppText variant="label" style={{ color: NAVY, fontWeight: '700' }}>{playerStatus.playing ? 'Pause audio' : 'Play audio'}</AppText>
              </Pressable>
            ) : null}
          </View>
          {recordingStatus.isRecording ? <AppText variant="caption" style={{ color: colors.danger, fontWeight: '700' }}>Recording {Math.floor(recordingStatus.durationMillis / 1000)} sec</AppText> : audioUri ? <AppText variant="caption" style={{ color: colors.success }}>Voice note attached</AppText> : null}
        </SurfaceCard>

        {submitError ? <AppText style={{ color: colors.danger, fontSize: 13 }}>{submitError}</AppText> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitDisabled }} disabled={submitDisabled} onPress={() => void submitIssue()} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 16, backgroundColor: submitDisabled ? BORDER : pressed ? NAVY : NAVY })}>
          <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={submitDisabled ? colors.textMuted : colors.white} size={18} />
          <AppText variant="label" style={{ color: submitDisabled ? colors.textMuted : colors.white, fontSize: 16, fontWeight: '700' }}>{isSubmitting ? 'Submitting...' : isSupportComplaint ? 'Submit complaint' : 'Submit issue'}</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
