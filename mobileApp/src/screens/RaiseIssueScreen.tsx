import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch } from 'react-redux';
import { SymbolView } from 'expo-symbols';
import type { AppDispatch } from '@/store';
import { raiseOrderIssue } from '@/store/slices/order-flow-slice';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const issueTypes = ['Delivery delay', 'Customer issue', 'Vehicle issue', 'App issue', 'Other'] as const;

export default function RaiseIssueScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = tripId || 'TH-1021';
  const dispatch = useDispatch<AppDispatch>();
  const [selectedIssue, setSelectedIssue] = useState<(typeof issueTypes)[number] | null>(null);
  const [note, setNote] = useState('');
  const [audioUri, setAudioUri] = useState<string | null>(null);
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

  const submitIssue = () => {
    if (!selectedIssue || (!note.trim() && !audioUri) || recordingStatus.isRecording) return;
    dispatch(raiseOrderIssue({ orderId, issue: selectedIssue, note: note.trim(), audioUri: audioUri ?? undefined }));
    Alert.alert('Issue submitted', 'Your issue for order ' + orderId + ' has been saved.', [{ text: 'Done', onPress: () => router.back() }]);
  };

  const submitDisabled = !selectedIssue || (!note.trim() && !audioUri) || recordingStatus.isRecording;

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER HELP</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Raise an issue</AppText>
        </View>
        <SymbolView name={{ ios: 'exclamationmark.bubble.fill', android: 'feedback', web: 'feedback' }} tintColor={colors.gold} size={24} />
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.primary} size={22} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>Order #{orderId}</AppText>
            <AppText variant="caption" muted>Dmart, Madhapur to Kondapur, Hyderabad</AppText>
          </View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primaryDark} size={16} />
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 18, fontWeight: '800' }}>What is the issue?</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {issueTypes.map((issue) => {
              const selected = selectedIssue === issue;
              return (
                <Pressable key={issue} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSelectedIssue(issue)} style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 999, borderWidth: 1, borderColor: selected ? colors.primary : colors.goldSoft, backgroundColor: selected ? colors.primary : colors.surface }}>
                  <AppText variant="caption" style={{ color: selected ? colors.white : colors.primaryDark, fontWeight: '700' }}>{issue}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 18, fontWeight: '800' }}>Add a note</AppText>
          <TextInput value={note} onChangeText={setNote} multiline textAlignVertical="top" placeholder="Describe what happened" placeholderTextColor={colors.textMuted} accessibilityLabel="Issue note" style={{ minHeight: 112, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 15, lineHeight: 22 }} />
        </View>

        <SurfaceCard style={{ gap: spacing.sm, padding: spacing.md, borderColor: colors.goldSoft }}>
          <AppText variant="label" style={{ color: colors.primaryDark }}>Voice note (optional)</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable accessibilityRole="button" onPress={() => void toggleRecording()} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, backgroundColor: recordingStatus.isRecording ? colors.danger : pressed ? colors.goldSoft : colors.goldLight })}>
              <SymbolView name={{ ios: recordingStatus.isRecording ? 'stop.fill' : 'mic.fill', android: recordingStatus.isRecording ? 'stop' : 'mic', web: recordingStatus.isRecording ? 'stop' : 'mic' }} tintColor={recordingStatus.isRecording ? colors.white : colors.primary} size={18} />
              <AppText variant="label" style={{ color: recordingStatus.isRecording ? colors.white : colors.primary, fontWeight: '700' }}>{recordingStatus.isRecording ? 'Stop recording' : audioUri ? 'Record again' : 'Record audio'}</AppText>
            </Pressable>
            {audioUri && !recordingStatus.isRecording ? (
              <Pressable accessibilityRole="button" onPress={() => playerStatus.playing ? audioPlayer.pause() : audioPlayer.play()} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, borderWidth: 1, borderColor: colors.goldSoft, backgroundColor: pressed ? colors.goldLight : colors.surface })}>
                <SymbolView name={{ ios: playerStatus.playing ? 'pause.fill' : 'play.fill', android: playerStatus.playing ? 'pause' : 'play_arrow', web: playerStatus.playing ? 'pause' : 'play_arrow' }} tintColor={colors.primary} size={18} />
                <AppText variant="label" style={{ color: colors.primary, fontWeight: '700' }}>{playerStatus.playing ? 'Pause audio' : 'Play audio'}</AppText>
              </Pressable>
            ) : null}
          </View>
          {recordingStatus.isRecording ? <AppText variant="caption" style={{ color: colors.danger, fontWeight: '700' }}>Recording {Math.floor(recordingStatus.durationMillis / 1000)} sec</AppText> : audioUri ? <AppText variant="caption" style={{ color: colors.success }}>Voice note attached</AppText> : null}
        </SurfaceCard>

        <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitDisabled }} disabled={submitDisabled} onPress={submitIssue} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 16, backgroundColor: submitDisabled ? colors.goldSoft : pressed ? colors.primaryDark : colors.primary })}>
          <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={submitDisabled ? colors.textMuted : colors.white} size={18} />
          <AppText variant="label" style={{ color: submitDisabled ? colors.textMuted : colors.white, fontSize: 16, fontWeight: '700' }}>Submit issue</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
