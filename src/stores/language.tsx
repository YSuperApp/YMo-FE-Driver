import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { type Language, parseLanguagePreference, translate } from '@/i18n/language';
import { readLanguagePreference, writeLanguagePreference } from '@/services/language-preference';

type AppLanguage = { language: Language; ready: boolean; setLanguage: (language: Language) => Promise<void>; t: (text: string) => string };
const LanguageContext = createContext<AppLanguage | null>(null);

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, updateLanguage] = useState<Language>('vi');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void readLanguagePreference().then(raw => { if (active) { updateLanguage(parseLanguagePreference(raw)); setReady(true); } });
    return () => { active = false; };
  }, []);
  const setLanguage = useCallback(async (next: Language) => {
    if (next !== 'vi' && next !== 'en') return;
    await writeLanguagePreference(JSON.stringify({ language: next }));
    updateLanguage(next);
  }, []);
  const t = useCallback((text: string) => translate(text, language), [language]);
  const value = useMemo(() => ({ language, ready, setLanguage, t }), [language, ready, setLanguage, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageProvider is required.');
  return context;
}
