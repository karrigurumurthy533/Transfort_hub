import type { Href } from 'expo-router';
import { Link } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
export default function NotFound() { return <AppScreen><AppText variant="title">Page not found</AppText><Link href={'/' as Href}>Return to sign in</Link></AppScreen>; }
