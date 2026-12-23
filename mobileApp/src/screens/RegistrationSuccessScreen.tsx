import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';

export default function RegistrationSuccessScreen() {
  const router = useRouter();
  const { resetDraft } = useRegistrationDraft();
  const { width, height } = useWindowDimensions();
  const [imageOpacity] = useState(() => new Animated.Value(0));
  const [imageOffset] = useState(() => new Animated.Value(28));
  const [titleOpacity] = useState(() => new Animated.Value(0));
  const [titleOffset] = useState(() => new Animated.Value(12));
  const [buttonOpacity] = useState(() => new Animated.Value(0));
  const [buttonOffset] = useState(() => new Animated.Value(10));
  const [starSpinOne] = useState(() => new Animated.Value(0));
  const [starSpinTwo] = useState(() => new Animated.Value(0));
  const [starSpinThree] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.stagger(130, [
      Animated.parallel([
        Animated.timing(imageOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(imageOffset, { toValue: 0, damping: 16, stiffness: 100, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(titleOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
        Animated.spring(titleOffset, { toValue: 0, damping: 18, stiffness: 120, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(buttonOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
        Animated.spring(buttonOffset, { toValue: 0, damping: 18, stiffness: 120, useNativeDriver: true }),
      ]),
    ]).start();
    const starAnimations = [starSpinOne, starSpinTwo, starSpinThree].map((value, index) => Animated.loop(Animated.timing(value, {
      toValue: 1,
      duration: 6500 + index * 1400,
      useNativeDriver: true,
    })));
    starAnimations.forEach((animation) => animation.start());
    return () => starAnimations.forEach((animation) => animation.stop());
  }, [imageOpacity, imageOffset, titleOpacity, titleOffset, buttonOpacity, buttonOffset, starSpinOne, starSpinTwo, starSpinThree]);

  const goToSignIn = () => {
    resetDraft();
    router.replace('/(auth)/login');
  };

  return <AppScreen backgroundColor="#FFFFFF" contentStyle={styles.content}>
    <Animated.View style={{ opacity: imageOpacity, transform: [{ translateY: imageOffset }] }}>
      <View style={{ width: Math.min(width * 0.68, 300), height: Math.min(height * 0.32, 250), alignItems: 'center', justifyContent: 'center' }}>
        <Image source={require('../../assets/images/STARTED.png')} resizeMode="contain" accessibilityLabel="Delivery driver" style={{ width: Math.min(width * 0.48, 220), height: Math.min(height * 0.28, 220) }} />
        <Animated.View style={[styles.star, styles.starTopLeft, { transform: [{ rotate: starSpinOne.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
          <Text style={[styles.starGlyph, { color: '#F3A7B2', fontSize: 22 }]}>✦</Text>
        </Animated.View>
        <Animated.View style={[styles.star, styles.starTopRight, { transform: [{ rotate: starSpinTwo.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] }) }] }]}>
          <Text style={[styles.starGlyph, { color: '#D91F32', fontSize: 17 }]}>✧</Text>
        </Animated.View>
        <Animated.View style={[styles.star, styles.starBottomRight, { transform: [{ rotate: starSpinThree.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
          <Text style={[styles.starGlyph, { color: '#B7192B', fontSize: 14 }]}>✦</Text>
        </Animated.View>
      </View>
    </Animated.View>
    <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleOffset }] }}>
      <AppText style={styles.title}>Registration Completed</AppText>
    </Animated.View>
    <Animated.View style={[styles.buttonWrap, { opacity: buttonOpacity, transform: [{ translateY: buttonOffset }] }]}>
      <PrimaryButton brand title="Go to Sign In" onPress={goToSignIn} />
    </Animated.View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF' },
  title: { color: '#1F2937', fontSize: 18, lineHeight: 24, fontWeight: '800', textAlign: 'center' },
  buttonWrap: { width: '100%', maxWidth: 340, marginTop: 12 },
  star: { position: 'absolute' },
  starGlyph: { fontWeight: '700', textAlign: 'center' },
  starTopLeft: { top: 34, left: 24 },
  starTopRight: { top: 20, right: 34 },
  starBottomRight: { right: 18, bottom: 30 },
});

