import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
export function FeatureIcon({ symbol, size = 46 }: { symbol: string; size?: number }) { return <View style={[styles.icon, { width: size, height: size, borderRadius: Math.max(12, size * 0.28) }]}><AppText variant="heading" style={{ color: colors.primaryDark, fontSize: size * 0.43 }}>{symbol}</AppText></View>; }
const styles = StyleSheet.create({ icon: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldLight, borderWidth: 1, borderColor: colors.goldSoft } });