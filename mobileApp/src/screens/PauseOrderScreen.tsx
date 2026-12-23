import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch } from 'react-redux';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import type { AppDispatch } from '@/store';
import { pauseOrder } from '@/store/slices/order-flow-slice';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function PauseOrderScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = tripId || 'TH-1021';
  const dispatch = useDispatch<AppDispatch>();
  const [reason, setReason] = useState('');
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
        Alert.alert('Microphone access needed', 'Allow microphone access to record a pause reason.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch {
      Alert.alert('Could not record audio', 'Please try recording your pause reason again.');
    }
  };
  const pause = () => {
    if (recordingStatus.isRecording || (!reason.trim() && !audioUri)) return;
    dispatch(pauseOrder({ orderId, reason: reason.trim(), audioUri: audioUri ?? undefined }));
    router.back();
  };

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DELIVERY</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Pause order</AppText>
        </View>
        <SymbolView name={{ ios: 'pause.circle.fill', android: 'pause_circle', web: 'pause_circle' }} tintColor={colors.gold} size={25} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 20, fontWeight: '800' }}>Order details</AppText>
        <SurfaceCard style={{ gap: spacing.sm, padding: spacing.md, borderColor: colors.goldSoft }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.primary} size={22} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>Order #{orderId}</AppText>
              <AppText variant="caption" muted>Current delivery</AppText>
            </View>
            <AppText variant="caption" style={{ color: colors.warning, fontWeight: '700' }}>In progress</AppText>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ flex: 1, gap: 2 }}><AppText variant="caption" muted>Pickup</AppText><AppText variant="label" style={{ color: colors.primaryDark }}>Dmart, Madhapur</AppText></View>
            <View style={{ flex: 1, gap: 2 }}><AppText variant="caption" muted>Drop-off</AppText><AppText variant="label" style={{ color: colors.primaryDark }}>Kondapur, Hyderabad</AppText></View>
          </View>
        </SurfaceCard>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Why are you pausing?</AppText>
          <AppText variant="caption" muted>Tell us why this delivery needs to be paused.</AppText>
          <TextInput value={reason} onChangeText={setReason} multiline textAlignVertical="top" placeholder="Enter the reason for pausing" placeholderTextColor={colors.textMuted} accessibilityLabel="Reason for pausing order" style={{ minHeight: 120, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 15, lineHeight: 22 }} />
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
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: recordingStatus.isRecording || (!reason.trim() && !audioUri) }} disabled={recordingStatus.isRecording || (!reason.trim() && !audioUri)} onPress={pause} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 16, backgroundColor: recordingStatus.isRecording || (!reason.trim() && !audioUri) ? colors.goldSoft : pressed ? colors.primaryDark : colors.primary })}>
          <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={recordingStatus.isRecording || (!reason.trim() && !audioUri) ? colors.textMuted : colors.white} size={18} />
          <AppText variant="label" style={{ color: recordingStatus.isRecording || (!reason.trim() && !audioUri) ? colors.textMuted : colors.white, fontSize: 16, fontWeight: '700' }}>Send and pause</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
