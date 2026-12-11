import { Stack } from 'expo-router';
import { AuthGuard } from '@/core/auth/auth-guard';
export default function AuthLayout() { return <AuthGuard mode="guest"><Stack screenOptions={{ headerShown: false }} /></AuthGuard>; }
