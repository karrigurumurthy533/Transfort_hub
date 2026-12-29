import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

const INACTIVE = '#687080';

const tabIcons = {
  index: { ios: 'house.fill', android: 'home', web: 'home' },
  earnings: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  trips: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
} as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <View style={{ height: 34, width: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: focused ? '#101F42' : 'transparent' }}>
            <SymbolView
              name={tabIcons[route.name as keyof typeof tabIcons] ?? tabIcons.index}
              tintColor={focused ? '#E99413' : INACTIVE}
              size={22}
            />
          </View>
        ),
        tabBarActiveTintColor: '#E99413',
        tabBarInactiveTintColor: INACTIVE,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: {
          height: 68,
          paddingTop: 6,
          paddingBottom: 8,
          borderTopColor: '#E4E7ED',
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          overflow: 'hidden',
        },
        tabBarItemStyle: { gap: 0 },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings' }} />
      <Tabs.Screen name="trips" options={{ title: 'Orders' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="ratings-reviews" options={{ href: null }} />
      <Tabs.Screen name="bank-details" options={{ href: null }} />
      <Tabs.Screen name="skills-services" options={{ href: null }} />
      <Tabs.Screen name="personal-information" options={{ href: null }} />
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
      <Tabs.Screen name="destination-photos" options={{ href: null }} />
      <Tabs.Screen name="trip-details" options={{ href: null }} />
    </Tabs>
  );
}
