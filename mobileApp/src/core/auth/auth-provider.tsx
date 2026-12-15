import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { router, type Href } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { setApiAccessToken } from '@/core/api/api-client';
import {
  FIRST_LOGIN_SETUP_COMPLETED_PREFIX,
  FIRST_LOGIN_SETUP_DESTINATION_KEY,
  FIRST_LOGIN_SETUP_LANGUAGE_PREFIX,
  FIRST_LOGIN_SETUP_PENDING_MOBILE_KEY,
  LAST_AUTHENTICATED_MOBILE_KEY,
} from '@/core/constants/storage';
import { deleteAccessToken, readAccessToken, writeAccessToken } from '@/infrastructure/storage/secure-token-storage';
import { suspendTracking } from '@/services/tracking-service';
import { store, type AppDispatch, type RootState } from '@/store';
import { clearDemoDriverName, setAccessToken, setDemoDriverName, setLanguage } from '@/store/slices/session-slice';

type DriverDestination = '/(driver)/(tabs)' | '/(driver)/vehicle-registration';
type AuthenticatedRoute = DriverDestination | '/(driver)/setup-permissions' | '/(driver)/select-language';
interface AuthContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  demoDriverName: string | null;
  setToken(token: string, nextRoute?: DriverDestination, mobileNumber?: string): Promise<void>;
  completeFirstLoginSetup(language: string): Promise<DriverDestination>;
  nextAuthenticatedRoute: AuthenticatedRoute;
  clearToken(): Promise<void>;
  completeDemoRegistration(name: string): void;
}
const AuthContext = createContext<AuthContextValue | null>(null);
function AuthStateProvider({ children }: React.PropsWithChildren) {
  const dispatch = useDispatch<AppDispatch>();
  const { accessToken, demoDriverName } = useSelector((state: RootState) => state.session);
  const [isReady, setIsReady] = useState(false);
  const [nextAuthenticatedRoute, setNextAuthenticatedRoute] = useState<AuthenticatedRoute>('/(driver)/(tabs)');

  useEffect(() => {
    let active = true;
    void (async () => {
      const token = await readAccessToken().catch(() => null);
      const mobile = await SecureStore.getItemAsync(LAST_AUTHENTICATED_MOBILE_KEY).catch(() => null);
      if (!active) return;
      dispatch(setAccessToken(token));
      setApiAccessToken(token);
      if (token && mobile) {
        const completed = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_COMPLETED_PREFIX + mobile).catch(() => null);
        if (!active) return;
        if (completed !== 'true') {
          setNextAuthenticatedRoute('/(driver)/setup-permissions');
        } else {
          const savedLanguage = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_LANGUAGE_PREFIX + mobile).catch(() => null);
          if (savedLanguage) dispatch(setLanguage(savedLanguage));
        }
      }
      if (active) setIsReady(true);
    })();
    return () => { active = false; };
  }, [dispatch]);

  const setToken = useCallback(async (
    token: string,
    nextRoute: DriverDestination = '/(driver)/(tabs)',
    mobileNumber?: string,
  ) => {
    let route: AuthenticatedRoute = nextRoute;
    const normalizedMobile = mobileNumber?.replace(/\D/g, '');
    if (normalizedMobile) {
      await SecureStore.setItemAsync(LAST_AUTHENTICATED_MOBILE_KEY, normalizedMobile);
      const completed = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_COMPLETED_PREFIX + normalizedMobile);
      if (completed !== 'true') {
        await SecureStore.setItemAsync(FIRST_LOGIN_SETUP_PENDING_MOBILE_KEY, normalizedMobile);
        await SecureStore.setItemAsync(FIRST_LOGIN_SETUP_DESTINATION_KEY, nextRoute);
        route = '/(driver)/setup-permissions';
      } else {
        const savedLanguage = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_LANGUAGE_PREFIX + normalizedMobile);
        if (savedLanguage) dispatch(setLanguage(savedLanguage));
      }
    }
    await writeAccessToken(token);
    setNextAuthenticatedRoute(route);
    setApiAccessToken(token);
    router.replace(route as Href);
    dispatch(clearDemoDriverName());
    dispatch(setAccessToken(token));
  }, [dispatch]);

  const completeFirstLoginSetup = useCallback(async (language: string): Promise<DriverDestination> => {
    const mobile = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_PENDING_MOBILE_KEY);
    const savedDestination = await SecureStore.getItemAsync(FIRST_LOGIN_SETUP_DESTINATION_KEY);
    const destination: DriverDestination = savedDestination === '/(driver)/vehicle-registration'
      ? '/(driver)/vehicle-registration'
      : '/(driver)/(tabs)';
    if (mobile) {
      await SecureStore.setItemAsync(FIRST_LOGIN_SETUP_LANGUAGE_PREFIX + mobile, language);
      await SecureStore.setItemAsync(FIRST_LOGIN_SETUP_COMPLETED_PREFIX + mobile, 'true');
      await SecureStore.deleteItemAsync(FIRST_LOGIN_SETUP_PENDING_MOBILE_KEY);
      await SecureStore.deleteItemAsync(FIRST_LOGIN_SETUP_DESTINATION_KEY);
    }
    dispatch(setLanguage(language));
    setNextAuthenticatedRoute(destination);
    return destination;
  }, [dispatch]);

  const clearToken = useCallback(async () => {
    await suspendTracking();
    await deleteAccessToken();
    setNextAuthenticatedRoute('/(driver)/(tabs)');
    setApiAccessToken(null);
    dispatch(setAccessToken(null));
    dispatch(clearDemoDriverName());
  }, [dispatch]);
  const completeDemoRegistration = useCallback((name: string) => {
    dispatch(setDemoDriverName(name));
  }, [dispatch]);
  const value = useMemo<AuthContextValue>(() => ({
    isReady,
    isAuthenticated: Boolean(accessToken || demoDriverName),
    nextAuthenticatedRoute,
    accessToken,
    demoDriverName,
    setToken,
    completeFirstLoginSetup,
    clearToken,
    completeDemoRegistration,
  }), [accessToken, clearToken, completeDemoRegistration, completeFirstLoginSetup, demoDriverName, isReady, nextAuthenticatedRoute, setToken]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function AuthProvider({ children }: React.PropsWithChildren) {
  return <Provider store={store}><AuthStateProvider>{children}</AuthStateProvider></Provider>;
}
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
