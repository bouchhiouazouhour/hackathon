// Préférences disponibles dans tous les écrans (langue, proche, onboarding).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ecrirePrefs, lirePrefs, type Prefs } from "./stockage";

type Ctx = { prefs: Prefs | null; maj: (p: Partial<Prefs>) => Promise<void> };
const PrefsCtx = createContext<Ctx>({ prefs: null, maj: async () => {} });

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  useEffect(() => {
    lirePrefs().then(setPrefs);
  }, []);
  const maj = async (p: Partial<Prefs>) => setPrefs(await ecrirePrefs(p));
  return <PrefsCtx.Provider value={{ prefs, maj }}>{children}</PrefsCtx.Provider>;
}

export const usePrefs = () => useContext(PrefsCtx);
