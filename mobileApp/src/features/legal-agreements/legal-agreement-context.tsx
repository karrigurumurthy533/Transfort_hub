import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type LegalDocumentId = 'terms' | 'employment' | 'policies' | 'privacy';
export type LegalAcceptance = Record<LegalDocumentId, boolean>;

const initialAcceptance: LegalAcceptance = {
  terms: false,
  employment: false,
  policies: false,
  privacy: false,
};

type LegalAgreementContextValue = {
  accepted: LegalAcceptance;
  setAccepted: (document: LegalDocumentId, value: boolean) => void;
  resetAccepted: () => void;
  allAccepted: boolean;
};

const LegalAgreementContext = createContext<LegalAgreementContextValue | null>(null);

export function LegalAgreementProvider({ children }: PropsWithChildren) {
  const [accepted, setAcceptedState] = useState(initialAcceptance);
  const setAccepted = useCallback((document: LegalDocumentId, value: boolean) => {
    setAcceptedState((current) => ({ ...current, [document]: value }));
  }, []);
  const resetAccepted = useCallback(() => setAcceptedState(initialAcceptance), []);
  const allAccepted = Object.values(accepted).every(Boolean);
  const value = useMemo(() => ({ accepted, setAccepted, resetAccepted, allAccepted }), [accepted, setAccepted, resetAccepted, allAccepted]);
  return <LegalAgreementContext.Provider value={value}>{children}</LegalAgreementContext.Provider>;
}

export function useLegalAgreements() {
  const context = useContext(LegalAgreementContext);
  if (!context) throw new Error('useLegalAgreements must be used within LegalAgreementProvider.');
  return context;
}
