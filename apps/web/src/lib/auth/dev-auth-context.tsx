"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { DevAuthCredentials } from "@/lib/api/types";
import {
  clearDevAuthStorage,
  isDevAuthAvailable,
  readDevAuthFromStorage,
  writeDevAuthToStorage,
  buildDevAuthEmail,
  normalizeDevAuthCredentials,
} from "@/lib/auth/dev-auth";

interface DevAuthContextValue {
  isDevMode: boolean;
  credentials: DevAuthCredentials | null;
  setCredentials: (credentials: DevAuthCredentials) => void;
  clearCredentials: () => void;
}

const DevAuthContext = createContext<DevAuthContextValue | null>(null);

export function DevAuthProvider({ children }: { children: ReactNode }) {
  const isDevMode = isDevAuthAvailable();
  const [credentials, setCredentialsState] =
    useState<DevAuthCredentials | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (isDevMode) {
      const stored = readDevAuthFromStorage();
      if (stored) {
        const normalized = normalizeDevAuthCredentials(stored);
        if (normalized.email !== stored.email) {
          writeDevAuthToStorage(normalized);
        }
        setCredentialsState(normalized);
      }
    }
    setHydrated(true);
  }, [isDevMode]);

  const setCredentials = useCallback((next: DevAuthCredentials) => {
    writeDevAuthToStorage(next);
    setCredentialsState(next);
  }, []);

  const clearCredentials = useCallback(() => {
    clearDevAuthStorage();
    setCredentialsState(null);
  }, []);

  const value = useMemo(
    () => ({
      isDevMode,
      credentials: hydrated ? credentials : null,
      setCredentials,
      clearCredentials,
    }),
    [isDevMode, credentials, hydrated, setCredentials, clearCredentials],
  );

  return (
    <DevAuthContext.Provider value={value}>{children}</DevAuthContext.Provider>
  );
}

export function useDevAuth(): DevAuthContextValue {
  const context = useContext(DevAuthContext);
  if (!context) {
    throw new Error("useDevAuth must be used within DevAuthProvider");
  }
  return context;
}

export function useOptionalDevAuth(): DevAuthContextValue | null {
  return useContext(DevAuthContext);
}
