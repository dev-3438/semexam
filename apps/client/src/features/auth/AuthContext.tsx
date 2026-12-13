import axios from 'axios';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../../lib/api';
import { isUnauthorized } from '../../lib/errors';
import type { AuthUser, LoginInput, StudentRegistrationInput } from '../../types/auth';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'error';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: StudentRegistrationInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const refreshUser = useCallback(async () => {
    setStatus('loading');
    try {
      const currentUser = await authApi.me();
      setUser(currentUser);
      setStatus('authenticated');
    } catch (error) {
      setUser(null);
      if (isUnauthorized(error)) {
        setStatus('anonymous');
      } else {
        setStatus('error');
      }
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const signIn = useCallback(async (input: LoginInput) => {
    const currentUser = await authApi.login(input);
    setUser(currentUser);
    setStatus('authenticated');
  }, []);

  const signUp = useCallback(async (input: StudentRegistrationInput) => {
    const currentUser = await authApi.register(input);
    setUser(currentUser);
    setStatus('authenticated');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Clear the local authenticated view even if the API is temporarily unreachable.
      if (!axios.isAxiosError(error)) throw error;
    } finally {
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, signIn, signUp, signOut, refreshUser }),
    [user, status, signIn, signUp, signOut, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
