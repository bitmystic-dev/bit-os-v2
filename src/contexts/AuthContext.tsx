import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getSession, onAuthChange, signIn as authSignIn, signOut as authSignOut, signUp as authSignUp, type BitUser } from "@/lib/auth";
import { useBitStore } from "@/lib/store";
import { useBitSys } from "@/lib/bitsys";
import { useRemoteConfig } from "@/lib/remoteConfig";

type Ctx = {
  user: BitUser | null;
  loading: boolean;
  signIn: (email: string, password: string, remember?: boolean) => Promise<BitUser>;
  signUp: (email: string, password: string, displayName?: string, remember?: boolean) => Promise<BitUser>;
  signOut: () => void;
};

const AuthContext = createContext<Ctx | null>(null);

/**
 * Boot flow:
 *   1. show splash (loading = true)
 *   2. initialize firebase auth + remote config
 *   3. hydrate stores (store + bitsys)
 *   4. wait until both stores report loaded=true
 *   5. hide splash → render BitOS UI
 *
 * Hard cap of 6s prevents an offline/broken-network boot from being stuck forever.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BitUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const finish = () => { if (!cancelled) setLoading(false); };

    const initial = getSession();
    setUser(initial);

    // Kick off all bootstrap work.
    useBitStore.getState().hydrate(initial?.id ?? null);
    void useBitSys.getState().loadConfigs();
    void useBitSys.getState().hydrate(initial?.id ?? null);
    useRemoteConfig.getState().start();

    // Anonymous user: no remote data to wait for.
    if (!initial) {
      finish();
    } else {
      const check = () => {
        if (useBitStore.getState().loaded && useBitSys.getState().loaded) finish();
      };
      const unsubA = useBitStore.subscribe(check);
      const unsubB = useBitSys.subscribe(check);
      check();
      // Safety: never block the UI longer than 6s.
      const hardCap = setTimeout(finish, 6000);
      const unsubAuth = onAuthChange((u) => {
        setUser(u);
        useBitStore.getState().hydrate(u?.id ?? null);
        void useBitSys.getState().hydrate(u?.id ?? null);
      });
      return () => {
        cancelled = true;
        clearTimeout(hardCap);
        unsubA(); unsubB(); unsubAuth();
      };
    }

    const unsubAuth = onAuthChange((u) => {
      setUser(u);
      useBitStore.getState().hydrate(u?.id ?? null);
      void useBitSys.getState().hydrate(u?.id ?? null);
    });
    return () => { cancelled = true; unsubAuth(); };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn: authSignIn, signUp: authSignUp, signOut: authSignOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
