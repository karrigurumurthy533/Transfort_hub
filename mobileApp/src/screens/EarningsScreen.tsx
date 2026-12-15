import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const payslips = [
  { id: 'SL-2026-12', month: 'December 2026', salary: 18000, allowance: 6000, incentives: 2400, paidOn: '31 Dec 2026' },
  { id: 'SL-2026-11', month: 'November 2026', salary: 18000, allowance: 6000, incentives: 1800, paidOn: '30 Nov 2026' },
] as const;

const formatAmount = (amount: number) => `Rs. ${amount.toLocaleString('en-IN')}`;

function createPayslipHtml(payslip: (typeof payslips)[number], driverName: string, driverCode: string) {
  const total = payslip.salary + payslip.allowance + payslip.incentives;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#202330;margin:0;padding:36px;background:#fff}
    .brand{color:#d92738;font-size:13px;font-weight:700;letter-spacing:1px}.title{font-size:28px;margin:28px 0 4px}.muted{color:#71798a;font-size:13px}
    .meta{display:flex;justify-content:space-between;gap:20px;margin:28px 0;padding:18px;background:#f5f6f8;border-radius:12px}
    .meta strong{display:block;margin-top:5px}.table{width:100%;border-collapse:collapse;margin-top:24px}.table th,.table td{text-align:left;padding:15px 10px;border-bottom:1px solid #e7e9ee}.table th:last-child,.table td:last-child{text-align:right}
    .total{display:flex;justify-content:space-between;margin-top:24px;padding:20px;background:#fff0f3;border-radius:12px;font-size:18px;font-weight:700;color:#b82030}.note{margin-top:32px;padding-top:16px;border-top:1px solid #e7e9ee;color:#71798a;font-size:11px}
    @media print{body{padding:20px}}
  </style></head><body>
    <div class="brand">SRIRANGAM LOGISTICS</div><h1 class="title">Monthly payslip</h1><div class="muted">${payslip.month} · Sample preview</div>
    <div class="meta"><div><span class="muted">Driver</span><strong>${driverName || 'Driver'}</strong></div><div><span class="muted">Driver ID</span><strong>${driverCode || '—'}</strong></div><div><span class="muted">Payslip ID</span><strong>${payslip.id}</strong></div></div>
    <table class="table"><thead><tr><th>Earnings</th><th>Amount</th></tr></thead><tbody>
      <tr><td>Monthly salary</td><td>${formatAmount(payslip.salary)}</td></tr><tr><td>Food allowance</td><td>${formatAmount(payslip.allowance)}</td></tr><tr><td>Incentives</td><td>${formatAmount(payslip.incentives)}</td></tr>
    </tbody></table><div class="total"><span>Total earnings</span><span>${formatAmount(total)}</span></div>
    <div class="note">Sample preview only. This document is not an official payroll statement. Paid on ${payslip.paidOn}.</div>
  </body></html>`;
}

export default function EarningsScreen() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const { data: profile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const current = payslips[0];
  const total = current.salary + current.allowance + current.incentives;

  const downloadPayslip = async (payslip: (typeof payslips)[number]) => {
    setDownloading(payslip.id);
    try {
      const html = createPayslipHtml(payslip, profile?.user.full_name ?? '', profile?.user.user_code ?? '');
      const Print = await import('expo-print');
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        return;
      }
      const file = await Print.printToFileAsync({ html });
      const Sharing = await import('expo-sharing');
      if (!await Sharing.isAvailableAsync()) {
        Alert.alert('Payslip created', `PDF saved to ${file.uri}, but sharing is unavailable on this device.`);
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Download ${payslip.month} payslip`,
        UTI: 'com.adobe.pdf',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again.';
      Alert.alert(
        'Could not create payslip',
        message.includes('ExpoPrint') ? 'Rebuild the Android development app to enable PDF downloads, then try again.' : message,
      );
    } finally {
      setDownloading(null);
    }
  };

  return (
    <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Earnings</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Salary, incentives and payslips</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'banknote.fill', android: 'payments', web: 'payments' }} tintColor={colors.white} size={23} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: '#FFF0F3' }}>
          <SymbolView name={{ ios: 'info.circle.fill', android: 'info', web: 'info' }} tintColor={colors.brandRed} size={14} />
          <AppText variant="caption" style={{ color: colors.brandRedDark, fontWeight: '700' }}>Sample payroll preview</AppText>
        </View>

        <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <AppText variant="caption" muted>Monthly earnings</AppText>
              <AppText variant="subtitle" style={{ color: '#252A38' }}>{current.month}</AppText>
            </View>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF0F3' }}>
              <SymbolView name={{ ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }} tintColor={colors.brandRed} size={22} />
            </View>
          </View>
          <AppText variant="heading" style={{ color: '#202330', fontSize: 30, lineHeight: 36 }}>{formatAmount(total)}</AppText>
          <View style={{ height: 1, backgroundColor: '#E7E9EE' }} />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="caption" muted>Monthly salary</AppText>
              <AppText variant="label" style={{ color: '#252A38' }}>{formatAmount(current.salary)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="caption" muted>Food allowance</AppText>
              <AppText variant="label" style={{ color: '#252A38' }}>{formatAmount(current.allowance)}</AppText>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="caption" muted>Incentives</AppText>
              <AppText variant="label" style={{ color: colors.brandRedDark }}>{formatAmount(current.incentives)}</AppText>
            </View>
          </View>
        </SurfaceCard>

        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Payslips</AppText>
          <AppText variant="caption" muted>Download a PDF copy for your records.</AppText>
        </View>
        {payslips.map((payslip) => {
          const amount = payslip.salary + payslip.allowance + payslip.incentives;
          const isDownloading = downloading === payslip.id;
          return (
            <SurfaceCard key={payslip.id} style={{ gap: spacing.sm, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
                  <SymbolView name={{ ios: 'doc.text.fill', android: 'description', web: 'description' }} tintColor={colors.brandRed} size={21} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" style={{ color: '#252A38' }}>{payslip.month}</AppText>
                  <AppText variant="caption" muted>Paid {payslip.paidOn} · {formatAmount(amount)}</AppText>
                </View>
                <StatusPill label="Ready" status="success" />
              </View>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: isDownloading }} disabled={isDownloading} onPress={() => void downloadPayslip(payslip)} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, backgroundColor: pressed ? colors.brandRedDark : colors.brandRed, opacity: isDownloading ? 0.7 : 1 })}>
                {isDownloading ? <ActivityIndicator color={colors.white} size="small" /> : <SymbolView name={{ ios: 'arrow.down.to.line', android: 'download', web: 'download' }} tintColor={colors.white} size={17} />}
                <AppText variant="label" style={{ color: colors.white }}>{isDownloading ? 'Preparing PDF...' : 'Download payslip'}</AppText>
              </Pressable>
            </SurfaceCard>
          );
        })}
        <AppText variant="caption" muted style={{ lineHeight: 17 }}>These sample figures are for preview only and are not official payroll records.</AppText>
      </View>
    </AppScreen>
  );
}
