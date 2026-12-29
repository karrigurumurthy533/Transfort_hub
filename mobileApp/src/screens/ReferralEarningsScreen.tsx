import { Alert, Pressable, ScrollView, Share, View, useWindowDimensions } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const summary = [
  { value: '12', label: 'Referrals', tint: '#101F42', icon: { ios: 'person.2.fill', android: 'group', web: 'group' } },
  { value: '8', label: 'Successful', tint: '#101F42', icon: { ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' } },
  { value: '12.5K', label: 'Earned', tint: '#101F42', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
] as const;

const referrals = [
  { name: 'Ravi Kumar', initials: 'RK', detail: 'Driver joined', amount: '1,500', status: 'Qualified' },
  { name: 'Sandeep Perera', initials: 'SP', detail: 'Profile in review', amount: '0', status: 'Pending' },
  { name: 'Meena Silva', initials: 'MS', detail: 'Driver joined', amount: '2,000', status: 'Qualified' },
] as const;

const referralBanners = [
  { source: require('../../assets/images/banner1.png'), label: 'Banner 1' },
  { source: require('../../assets/images/banner2.png'), label: 'Banner 2' },
  { source: require('../../assets/images/banner3.png'), label: 'Banner 3' },
] as const;

export default function ReferralEarningsScreen() {
  const { width } = useWindowDimensions();
  const bannerWidth = Math.min(width, 600) - spacing.md * 2;
  const bannerRef = useRef<ScrollView>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setBannerIndex((current) => {
        const next = (current + 1) % referralBanners.length;
        bannerRef.current?.scrollTo({ x: next * bannerWidth, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [bannerWidth]);

  const shareReferralLink = async () => {
    const code = 'TFH-4829';
    const link = `mobileapp://invite/${code}`;
    try {
      await Share.share(
        {
          title: 'Invite to Srirangam Logistics',
          message: `Join me on Srirangam Logistics. Use my referral code ${code}: ${link}`,
        },
        { dialogTitle: 'Send referral link' },
      );
    } catch {
      Alert.alert('Unable to share', 'Please try sharing the referral link again.');
    }
  };

  return (
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader title="Referral & Earnings" />}
    >
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <ScrollView
            ref={bannerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => setBannerIndex(Math.round(event.nativeEvent.contentOffset.x / bannerWidth))}
            style={{ width: bannerWidth, borderRadius: 18 }}
          >
            {referralBanners.map((banner) => <Image key={banner.label} source={banner.source} contentFit="cover" accessibilityLabel={banner.label} style={{ width: bannerWidth, height: 190, borderRadius: 18, backgroundColor: '#EAF0F7' }} />)}
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {referralBanners.map((banner, index) => <View key={banner.label} style={{ width: index === bannerIndex ? 17 : 6, height: 6, borderRadius: 3, backgroundColor: index === bannerIndex ? '#101F42' : '#CBD2DE' }} />)}
          </View>
        </View>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF3DF' }}>
            <SymbolView name={{ ios: 'person.2.fill', android: 'group', web: 'group' }} tintColor={'#101F42'} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" muted>Your referral code</AppText>
            <AppText variant="heading" style={{ color: '#101F42', letterSpacing: 1 }}>TFH-4829</AppText>
          </View>
          <AppText variant="caption" style={{ color: colors.success, fontWeight: '700' }}>Active</AppText>
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {summary.map((item) => (
            <SurfaceCard key={item.label} style={{ flex: 1, alignItems: 'center', gap: spacing.xxs, padding: spacing.sm, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={20} />
              <AppText variant="subtitle" style={{ color: item.tint, textAlign: 'center', fontSize: 18 }}>{item.value}</AppText>
              <AppText variant="caption" muted style={{ textAlign: 'center', fontSize: 10 }}>{item.label}</AppText>
            </SurfaceCard>
          ))}
        </View>

        <SurfaceCard style={{ padding: 0, overflow: 'hidden', borderColor: '#DDE2E9', backgroundColor: colors.white }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: '#DDE2E9' }}>
            <SymbolView name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }} tintColor={'#101F42'} size={20} />
            <AppText variant="subtitle" style={{ color: '#101F42' }}>Recent referrals</AppText>
          </View>
          {referrals.map((referral, index) => (
            <View key={referral.initials} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderBottomWidth: index < referrals.length - 1 ? 1 : 0, borderBottomColor: '#DDE2E9' }}>
              <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3DF' }}>
                <AppText variant="caption" style={{ color: '#F2A51A', fontWeight: '700' }}>{referral.initials}</AppText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: '#101F42' }}>{referral.name}</AppText>
                <AppText variant="caption" muted>{referral.detail}</AppText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <AppText variant="caption" style={{ color: '#101F42', fontWeight: '700' }}>{referral.amount}</AppText>
                <AppText variant="caption" style={{ color: referral.status === 'Qualified' ? '#21834D' : '#B7791F', fontWeight: '700' }}>{referral.status}</AppText>
              </View>
            </View>
          ))}
        </SurfaceCard>

        <Pressable
          accessibilityRole="button"
          onPress={() => void shareReferralLink()}
          style={({ pressed }) => ({
            minHeight: 52,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            borderRadius: 16,
            backgroundColor: pressed ? '#0B1732' : '#101F42',
          })}
        >
          <SymbolView name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} tintColor={colors.white} size={19} />
          <AppText variant="label" style={{ color: colors.white }}>Send referral link to a friend</AppText>
        </Pressable>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF3DF' }}>
            <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={'#101F42'} size={23} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#101F42' }}>Refer a friend</AppText>
            <AppText variant="caption" muted>Get rewarded for sharing Srirangam Logistics</AppText>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 1 }}>
            <AppText variant="caption" muted>Reward</AppText>
            <AppText variant="heading" style={{ color: '#F2A51A', fontSize: 20 }}>{String.fromCharCode(0x20B9)}200</AppText>
          </View>
        </SurfaceCard>
      </View>
    </AppScreen>
  );
}
