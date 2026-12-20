import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type RegistrationFile = { name: string; uri: string; size?: number; mimeType?: string | null };
export type RegistrationDraft = {
  termsAccepted: boolean;
  fullName: string;
  email: string;
  mobile: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  photoUri: string | null;
  aadhaar: RegistrationFile | null;
  pan: RegistrationFile | null;
  rc: RegistrationFile | null;
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
  branch: string;
};

const initialDraft: RegistrationDraft = {
  termsAccepted: false,
  fullName: '', email: '', mobile: '', gender: '', dateOfBirth: '', address: '',
  photoUri: null, aadhaar: null, pan: null, rc: null,
  accountHolder: '', accountNumber: '', ifsc: '', bankName: '', branch: '',
};

type RegistrationContextValue = {
  draft: RegistrationDraft;
  updateDraft: (changes: Partial<RegistrationDraft>) => void;
  resetDraft: () => void;
};

const RegistrationContext = createContext<RegistrationContextValue | null>(null);

export function RegistrationProvider({ children }: PropsWithChildren) {
  const [draft, setDraft] = useState(initialDraft);
  const updateDraft = useCallback((changes: Partial<RegistrationDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  }, []);
  const resetDraft = useCallback(() => setDraft(initialDraft), []);
  const value = useMemo(() => ({ draft, updateDraft, resetDraft }), [draft, updateDraft, resetDraft]);
  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistrationDraft() {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error('useRegistrationDraft must be used within RegistrationProvider.');
  return context;
}
