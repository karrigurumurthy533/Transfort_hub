import { Stack } from 'expo-router';
import { AuthGuard } from '@/core/auth/auth-guard';
export default function DriverLayout() { return <AuthGuard mode="driver"><Stack screenOptions={{ headerShown: false }} /></AuthGuard>; }