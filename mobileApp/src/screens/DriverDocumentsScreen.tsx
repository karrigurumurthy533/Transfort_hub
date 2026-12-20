import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { getDriverProfile, type DriverProfileDocument } from '@/features/driver-profile/driver-profile-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

function getDownloadUrl(url: string) {
  return url.includes('/upload/') ? url.replace('/upload/', '/upload/fl_attachment/') : url;
}

export default function DriverDocumentsScreen() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const documents = data?.documents_by_type;
  const items = [
    { title: 'Identity document', detail: 'Aadhaar / national ID', file: documents?.aadhaar, icon: { ios: 'person.text.rectangle.fill', android: 'badge', web: 'badge' } },
    { title: 'Tax document', detail: 'PAN card', file: documents?.pan, icon: { ios: 'doc.text.fill', android: 'description', web: 'description' } },
    { title: 'Vehicle registration', detail: 'Registration certificate', file: documents?.vehicle_rc ?? (data?.vehicle?.rc_document_url ? { id: 'vehicle-rc', document_type: 'vehicle_rc', file_name: data.vehicle.rc_file_name ?? null, mime_type: data.vehicle.rc_mime_type ?? null, url: data.vehicle.rc_document_url, verification_status: 'PENDING', rejection_reason: null } satisfies DriverProfileDocument : undefined), icon: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' } },
  ] as const;
  const uploadedCount = items.filter((item) => Boolean(item.file)).length;

  const previewDocument = async (document: DriverProfileDocument) => {
    if (!document.url) return;
    try { await Linking.openURL(document.url); } catch { /* The document remains available through its preview link. */ }
  };

  const downloadDocument = async (document: DriverProfileDocument) => {
    if (!document.url) return;
    try { await Linking.openURL(getDownloadUrl(document.url)); } catch { /* Linking reports unsupported URLs through the system. */ }
  };

  return (
    <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Documents</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Your verification files</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'doc.text.fill', android: 'folder', web: 'folder' }} tintColor={colors.white} size={23} />
        </View>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
            <SymbolView name={{ ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' }} tintColor={colors.brandRed} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#252A38' }}>Verification documents</AppText>
            <AppText variant="caption" muted>{isLoading ? 'Loading documents…' : `${uploadedCount} of 3 documents uploaded`}</AppText>
          </View>
          <StatusPill label={uploadedCount === 3 ? 'Complete' : 'In progress'} status={uploadedCount === 3 ? 'success' : 'warning'} />
        </SurfaceCard>

        <View accessibilityLabel={`${uploadedCount} of 3 documents uploaded`} style={{ height: 5, overflow: 'hidden', borderRadius: 5, backgroundColor: '#E7E9EE' }}>
          <View style={{ width: `${(uploadedCount / 3) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: colors.brandRed }} />
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Required documents</AppText>
          <AppText variant="caption" muted>Check the upload status for each item.</AppText>
        </View>
        {items.map((item) => {
          const verification = item.file?.verification_status?.toUpperCase();
          const pillStatus: 'success' | 'danger' | 'warning' = verification === 'APPROVED' || verification === 'VERIFIED' ? 'success' : verification === 'REJECTED' || verification === 'NEEDS_CORRECTION' ? 'danger' : 'warning';
          const pillLabel = item.file ? (verification?.replaceAll('_', ' ') || 'Uploaded') : 'Missing';
          const file = item.file;
          const isImage = Boolean(file?.mime_type?.startsWith('image/'));
          return <SurfaceCard key={item.title} style={{ gap: spacing.sm, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
                <SymbolView name={item.icon} tintColor={colors.brandRed} size={23} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: '#252A38' }}>{item.title}</AppText>
                <AppText variant="caption" muted numberOfLines={1}>{file?.file_name || item.detail}</AppText>
              </View>
              <StatusPill label={pillLabel} status={pillStatus} />
            </View>
            {file?.url && isImage ? <Image source={{ uri: file.url }} contentFit="contain" accessibilityLabel={`${item.title} preview`} style={{ width: '100%', height: 180, borderRadius: 12, backgroundColor: '#F5F6F8' }} /> : null}
            {file?.url ? <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Pressable accessibilityRole="button" onPress={() => void previewDocument(file)} style={{ flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 12, borderWidth: 1, borderColor: colors.brandRed }}>
                <SymbolView name={{ ios: 'eye', android: 'visibility', web: 'visibility' }} tintColor={colors.brandRed} size={17} />
                <AppText variant="label" style={{ color: colors.brandRed }}>Preview</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => void downloadDocument(file)} style={{ flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 12, backgroundColor: colors.brandRed }}>
                <SymbolView name={{ ios: 'arrow.down.to.line', android: 'download', web: 'download' }} tintColor={colors.white} size={17} />
                <AppText variant="label" style={{ color: colors.white }}>Download</AppText>
              </Pressable>
            </View> : null}
          </SurfaceCard>;
        })}
        {isLoading ? <ActivityIndicator color={colors.brandRed} /> : null}
        {isError ? <View style={{ gap: spacing.sm }}><AppText style={{ color: colors.danger }}>{error instanceof Error ? error.message : 'Could not load driver documents.'}</AppText><Pressable accessibilityRole="button" onPress={() => void refetch()}><AppText variant="label" style={{ color: colors.brandRed }}>Retry</AppText></Pressable></View> : null}
      </View>
    </AppScreen>
  );
}
