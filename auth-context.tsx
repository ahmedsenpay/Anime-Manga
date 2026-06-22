'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from './api-client';
import { decodeAccessToken, isTokenExpired, DecodedAccessToken } from './decode-token';

const ACCESS_TOKEN_KEY = 'admin-auth:accessToken';
const REFRESH_TOKEN_KEY = 'admin-auth:refreshToken';

/**
 * مفاتيح localStorage مختلفة عن apps/web (admin-auth: بدل auth:)
 * عمدًا — طبقة حماية إضافية رخيصة لو شُغِّل التطبيقان مستقبلًا
 * بإعداد يشارك نفس origin. حاليًا يعملان على منافذ مختلفة (3000
 * و3001) فـ localStorage منفصل طبيعيًا أصلًا.
 */

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

interface AuthContextValue {
  user: DecodedAccessToken | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<DecodedAccessToken | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyTokens = useCallback((tokens: AuthTokens) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    setAccessToken(tokens.accessToken);
    setUser(decodeAccessToken(tokens.accessToken));
  }, []);

  const clearTokens = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const tryRefresh = useCallback(
    async (refreshToken: string) => {
      try {
        const tokens = await apiFetch<AuthTokens>('/auth/refresh', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
        applyTokens(tokens);
      } catch {
        clearTokens();
      }
    },
    [applyTokens, clearTokens],
  );

  useEffect(() => {
    const storedAccess = localStorage.getItem(ACCESS_TOKEN_KEY);
    const storedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (!storedAccess || !storedRefresh) {
      setIsLoading(false);
      return;
    }

    const decoded = decodeAccessToken(storedAccess);
    if (decoded && !isTokenExpired(decoded)) {
      setAccessToken(storedAccess);
      setUser(decoded);
      setIsLoading(false);
    } else {
      tryRefresh(storedRefresh).finally(() => setIsLoading(false));
    }
  }, [tryRefresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await apiFetch<AuthTokens>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      applyTokens(tokens);
    },
    [applyTokens],
  );

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (refreshToken && accessToken) {
      try {
        await apiFetch('/auth/logout', {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // تجاهل متعمَّد — راجع نفس قرار apps/web
      }
    }
    clearTokens();
  }, [accessToken, clearTokens]);

  return (
    <AuthContext.Provider value={{ user, accessToken, isLoading, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAdminAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return ctx;
}
