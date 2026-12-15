import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useAuth } from '@/core/auth/auth-provider';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { resumeActiveTracking } from '@/services/tracking-service';
import { NewOrderAssignmentDrawer } from '@/features/tracking/new-order-assignment-drawer';

const splashBackground = '#FFFFFF';
const riderImage = require('../assets/images/driver-rider.png');
const appLogo = require('../assets/images/AppIcon.png');
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function BrandedSplash({ onRiderLoaded, onLogoLoaded, active }: { onRiderLoaded: () => void; onLogoLoaded: () => void; active: boolean }) {
  const { width, height } = useWindowDimensions();
  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleIn = useRef(new Animated.Value(0.94)).current;
  useEffect(() => {
    if (!active) return;
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.spring(scaleIn, { toValue: 1, damping: 17, stiffness: 105, mass: 0.9, useNativeDriver: true }),
    ]).start();
  }, [active, fadeIn, scaleIn]);
  return <View style={styles.splash}>
    
    <View style={styles.brandLockup}><View style={styles.logoFrame}><Image source={appLogo} resizeMode="contain" style={styles.logo} onLoad={onLogoLoaded} onError={onLogoLoaded} /></View><View style={styles.brandCopy}><AppText style={styles.brandName}>Srirangam Logistics</AppText><AppText style={styles.brandSubtitle}>DRIVER PARTNER</AppText></View></View>
    <Animated.View style={[styles.riderWrap, { opacity: fadeIn, transform: [{ scale: scaleIn }] }]}><Image source={riderImage} resizeMode="contain" accessibilityLabel="Srirangam Logistics delivery rider" onLoad={onRiderLoaded} onError={onRiderLoaded} style={{ width: Math.min(width * 0.88, 420), height: Math.min(height * 0.57, 480) }} /></Animated.View>
    <View style={styles.footer}><View style={styles.footerRule} /><AppText style={styles.footerText}>DELIVERING TRUST, EVERY MILE</AppText></View>
  </View>;
}

export function AppRoot() {
  const { isReady, accessToken } = useAuth();
  useEffect(() => {
    if (isReady && accessToken) void resumeActiveTracking();
  }, [accessToken, isReady]);
  const [riderLoaded, setRiderLoaded] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashAnimationStarted, setSplashAnimationStarted] = useState(false);
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const assetsReady = riderLoaded && logoLoaded;
  useEffect(() => {
    if (!assetsReady || !isReady || !splashVisible) return;
    let active = true;
    void SplashScreen.hideAsync().catch(() => undefined).then(() => {
      if (!active) return;
      setSplashAnimationStarted(true);
      Animated.sequence([Animated.delay(1_000), Animated.timing(splashOpacity, { toValue: 0, duration: 420, useNativeDriver: true })]).start(({ finished }) => {
        if (finished) setSplashVisible(false);
      });
    });
    return () => { active = false; splashOpacity.stopAnimation(); };
  }, [assetsReady, isReady, splashOpacity, splashVisible]);
  return <View style={[styles.appRoot, { backgroundColor: splashVisible ? splashBackground : colors.canvas }]}>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.canvas } }} />
    <NewOrderAssignmentDrawer enabled={isReady && Boolean(accessToken) && !splashVisible} />
    {splashVisible ? <Animated.View style={[StyleSheet.absoluteFill, { opacity: splashOpacity }]}><BrandedSplash active={splashAnimationStarted} onRiderLoaded={() => setRiderLoaded(true)} onLogoLoaded={() => setLogoLoaded(true)} /></Animated.View> : null}
  </View>;
}

const styles = StyleSheet.create({
  appRoot: { flex: 1 },
  splash: { ...StyleSheet.absoluteFill, backgroundColor: splashBackground, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  brandLockup: { position: 'absolute', top: 68, flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoFrame: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 0, borderColor: 'transparent' },
  logo: { width: 38, height: 38 },
  brandCopy: { gap: 3 },
  brandName: { color: '#111827', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
  brandSubtitle: { color: '#B7192B', fontSize: 9, fontWeight: '700', letterSpacing: 2.1 },
  riderWrap: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingTop: 25 },
  footer: { position: 'absolute', bottom: 48, alignItems: 'center', gap: 14 },
  footerRule: { width: 38, height: 2, borderRadius: 1, backgroundColor: '#B7192B' },
  footerText: { color: '#68715D', fontSize: 9, fontWeight: '600', letterSpacing: 2 },
});
