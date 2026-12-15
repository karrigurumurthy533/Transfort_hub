import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { colors } from '@/theme/colors';

const tabIcons = {
  index: { ios: 'house.fill', android: 'home', web: 'home' },
  earnings: { ios: 'banknote.fill', android: 'payments', web: 'payments' },
  trips: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
} as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <SymbolView
            name={tabIcons[route.name as keyof typeof tabIcons] ?? tabIcons.index}
            tintColor={focused ? colors.brandRed : colors.textMuted}
            size={22}
          />
        ),
        tabBarActiveTintColor: colors.brandRed,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: {
          height: 68,
          paddingTop: 6,
          paddingBottom: 8,
          borderTopColor: '#ECEEF3',
          backgroundColor: colors.surface,
        },
        tabBarItemStyle: { gap: 0 },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings' }} />
      <Tabs.Screen name="trips" options={{ title: 'Orders' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="attendance" options={{ href: null }} />
      <Tabs.Screen name="expenses" options={{ href: null }} />
      <Tabs.Screen name="others" options={{ href: null }} />
      <Tabs.Screen name="incentives" options={{ href: null }} />
      <Tabs.Screen name="referral-earnings" options={{ href: null }} />
      <Tabs.Screen name="documents" options={{ href: null }} />
      <Tabs.Screen name="leaves" options={{ href: null }} />
      <Tabs.Screen name="add-leave" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="support" options={{ href: null }} />
      <Tabs.Screen name="live-tracking" options={{ href: null }} />
      <Tabs.Screen name="trip-details" options={{ href: null }} />
    </Tabs>
  );
}