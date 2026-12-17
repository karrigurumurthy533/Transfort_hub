import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const NAVY = '#101F42';
const ORANGE = '#F2A51A';
const PALE_ORANGE = '#FFF3DF';
const PAGE = '#F6F7FB';
const BORDER = '#DDE2E9';

const payslips = [
  { id: 'SL-2026-12', month: 'December 2026', period: '1 - 15 Dec', trips: 22, salary: 21200, incentives: 4250, bonuses: 3000, paidOn: '31 Dec 2026' },
  { id: 'SL-2026-11', month: 'November 2026', period: '1 - 30 Nov', trips: 48, salary: 28000, incentives: 6800, bonuses: 8000, paidOn: '30 Nov 2026' },
  { id: 'SL-2026-10', month: 'October 2026', period: '1 - 31 Oct', trips: 45, salary: 26000, incentives: 5500, bonuses: 8000, paidOn: '31 Oct 2026' },
] as const;

const formatAmount = (amount: number) => `Rs. ${amount.toLocaleString('en-IN')}`;

function createPayslipHtml(payslip: (typeof payslips)[number], driverName: string, driverCode: string) {
  const total = payslip.salary + payslip.incentives + payslip.bonuses;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#101f42;margin:0;padding:36px;background:#fff}
    .brand{color:#101f42;font-size:13px;font-weight:700;letter-spacing:1px}.title{font-size:28px;margin:28px 0 4px}.muted{color:#71798a;font-size:13px}
    .meta{display:flex;justify-content:space-between;gap:20px;margin:28px 0;padding:18px;background:#f6f7fb;border-radius:12px}
    .meta strong{display:block;margin-top:5px}.table{width:100%;border-collapse:collapse;margin-top:24px}.table th,.table td{text-align:left;padding:15px 10px;border-bottom:1px solid #dde2e9}.table th:last-child,.table td:last-child{text-align:right}
    .total{display:flex;justify-content:space-between;margin-top:24px;padding:20px;background:#101f42;border-radius:12px;font-size:18px;font-weight:700;color:#f2a51a}.note{margin-top:32px;padding-top:16px;border-top:1px solid #dde2e9;color:#71798a;font-size:11px}
    @media print{body{padding:20px}}
  </style></head><body>
    <div class="brand">SRIRANGAM LOGISTICS</div><h1 class="title">Monthly payslip</h1><div class="muted">${payslip.month}</div>
    <div class="meta"><div><span class="muted">Driver</span><strong>${driverName || 'Driver'}</strong></div><div><span class="muted">Driver ID</span><strong>${driverCode || '—'}</strong></div><div><span class="muted">Payslip ID</span><strong>${payslip.id}</strong></div></div>
    <table class="table"><thead><tr><th>Earnings</th><th>Amount</th></tr></thead><tbody>
      <tr><td>Base pay</td><td>${formatAmount(payslip.salary)}</td></tr><tr><td>Incentives</td><td>${formatAmount(payslip.incentives)}</td></tr><tr><td>Bonuses</td><td>${formatAmount(payslip.bonuses)}</td></tr>
    </tbody></table><div class="total"><span>Total earnings</span><span>${formatAmount(total)}</span></div>
    <div class="note">Paid on ${payslip.paidOn}.</div>
  </body></html>`;
}

export default function EarningsScreen() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const { data: profile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const current = payslips[0];
  const total = current.salary + current.incentives + current.bonuses;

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
    <AppScreen backgroundColor={PAGE} safeAreaColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: PAGE }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: PAGE }} fixedHeader={<DriverHeader title="Earnings" />}>
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: PAGE, gap: spacing.lg }}>

        <SurfaceCard style={{ gap: spacing.sm, padding: spacing.sm, borderColor: '#26385B', backgroundColor: NAVY, shadowColor: NAVY, shadowOpacity: 0.16, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <SymbolView name={{ ios: 'banknote.fill', android: 'savings', web: 'savings' }} tintColor={ORANGE} size={22} />
            <AppText variant="label" style={{ flex: 1, color: colors.white, fontSize: 14 }}>TOTAL EARNINGS (LAST MONTH)</AppText>
            <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 18, backgroundColor: '#243454' }}>
              <AppText variant="caption" style={{ color: '#C5CDDB' }}>Updated Today</AppText>
            </View>
          </View>
          <View style={{ gap: 1 }}>
            <AppText variant="heading" style={{ color: ORANGE, fontSize: 34, lineHeight: 40 }}>{formatAmount(total)}</AppText>
            <AppText variant="caption" style={{ color: '#B8C1D1' }}>Net payout</AppText>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {[
              { label: 'Base Pay', value: current.salary, highlight: true },
              { label: 'Incentives', value: current.incentives, highlight: false },

            ].map((item) => (
              <View key={item.label} style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 22, borderWidth: 1, borderColor: item.highlight ? '#9B773A' : '#40506D', backgroundColor: item.highlight ? '#3C3529' : '#243454' }}>
                <AppText variant="caption" style={{ color: item.highlight ? '#F5CF7A' : '#C5CDDB', fontSize: 10 }}>{item.label}:</AppText>
                <AppText variant="caption" style={{ color: colors.white, fontWeight: '700', fontSize: 10 }}>{formatAmount(item.value)}</AppText>
              </View>
            ))}
          </View>
          <View style={{ height: 1, backgroundColor: '#344462' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor="#26A269" size={18} />
            <AppText variant="caption" style={{ flex: 1, color: '#B8C1D1' }}>Bank Account: State Bank of India (ending 4521)</AppText>
          </View>
        </SurfaceCard>

        <View style={{ gap: 3, marginTop: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: NAVY, fontSize: 20 }}>Monthly Payslips</AppText>

        </View>

        {payslips.map((payslip) => {
          const amount = payslip.salary + payslip.incentives + payslip.bonuses;
          const isDownloading = downloading === payslip.id;
          return (
            <SurfaceCard key={payslip.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderColor: BORDER, backgroundColor: colors.white, shadowColor: NAVY, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}>
              <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: PALE_ORANGE }}>
                <SymbolView name={{ ios: payslip.id.endsWith('12') ? 'calendar' : 'doc.text', android: payslip.id.endsWith('12') ? 'calendar_month' : 'description', web: payslip.id.endsWith('12') ? 'calendar_month' : 'description' }} tintColor="#C58920" size={24} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <AppText variant="label" numberOfLines={1} style={{ color: NAVY }}>{payslip.month}</AppText>
                <AppText variant="caption" numberOfLines={2} muted>{payslip.period}{'\n'}{payslip.trips} trips completed</AppText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 3 }}>
                <AppText variant="label" style={{ color: NAVY, fontSize: 16 }}>{formatAmount(amount)}</AppText>
                <View style={{ paddingHorizontal: 9, paddingVertical: 2, borderRadius: 12, backgroundColor: '#E3F6EC' }}>
                  <AppText variant="caption" style={{ color: '#187345', fontWeight: '700' }}>Paid</AppText>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Download ${payslip.month} PDF`} accessibilityState={{ disabled: isDownloading }} disabled={isDownloading} onPress={() => void downloadPayslip(payslip)} style={({ pressed }) => ({ minWidth: 64, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 9, borderRadius: 12, backgroundColor: pressed ? '#243454' : NAVY, opacity: isDownloading ? 0.7 : 1 })}>
                {isDownloading ? <ActivityIndicator color={ORANGE} size="small" /> : <>
                  <AppText variant="label" style={{ color: ORANGE }}>PDF</AppText>
                  <SymbolView name={{ ios: 'arrow.down.to.line', android: 'download', web: 'download' }} tintColor={ORANGE} size={17} />
                </>}
              </Pressable>
            </SurfaceCard>
          );
        })}

      </View>
    </AppScreen>
  );
}