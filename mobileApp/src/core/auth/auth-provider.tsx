import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { setApiAccessToken } from '@/core/api/api-client';
import { deleteAccessToken, readAccessToken, writeAccessToken } from '@/infrastructure/storage/secure-token-storage';
import { store, type AppDispatch, type RootState } from '@/store';
import { clearDemoDriverName, setAccessToken, setDemoDriverName } from '@/store/slices/session-slice';
interface AuthContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  demoDriverName: string | null;
  setToken(token: string, nextRoute?: '/(driver)/(tabs)' | '/(driver)/vehicle-registration'): Promise<void>;
  nextAuthenticatedRoute: '/(driver)/(tabs)' | '/(driver)/vehicle-registration';
  clearToken(): Promise<void>;
  completeDemoRegistration(name: string): void;
}
const AuthContext = createContext<AuthContextValue | null>(null);
function AuthStateProvider({ children }: React.PropsWithChildren) {
  const dispatch = useDispatch<AppDispatch>();
  const { accessToken, demoDriverName } = useSelector((state: RootState) => state.session);
  const [isReady, setIsReady] = useState(false);
  const [nextAuthenticatedRoute, setNextAuthenticatedRoute] = useState<AuthContextValue['nextAuthenticatedRoute']>('/(driver)/(tabs)');
  useEffect(() => {
    let active = true;
    void readAccessToken().catch(() => null).then((token) => {
      if (!active) return;
      dispatch(setAccessToken(token));
      setApiAccessToken(token);
      setIsReady(true);
    });
    return () => { active = false; };
  }, [dispatch]);
  const setToken = useCallback(async (token: string, nextRoute: AuthContextValue['nextAuthenticatedRoute'] = '/(driver)/(tabs)') => {
    await writeAccessToken(token);
    setNextAuthenticatedRoute(nextRoute);
    setApiAccessToken(token);
    dispatch(clearDemoDriverName());
    dispatch(setAccessToken(token));
  }, [dispatch]);
  const clearToken = useCallback(async () => {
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
    clearToken,
    completeDemoRegistration,
  }), [accessToken, clearToken, completeDemoRegistration, demoDriverName, isReady, nextAuthenticatedRoute, setToken]);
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
