import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '@/lib/api';

export type Role = 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isInactiveAccount: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  signup: (payload: SignupPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: { name: string }) => Promise<AuthUser>;
  clearInactiveFlag: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isInactiveAccount, setIsInactiveAccount] = useState(false);

  const meQuery = useQuery<AuthUser | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await apiRequest<AuthUser>('/api/v1/auth/me');
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.code === 'ACCOUNT_INACTIVE') {
            setIsInactiveAccount(true);
            return null;
          }
          if (err.status === 401) {
            return null;
          }
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const login = useCallback(
    async (payload: LoginPayload) => {
      setIsInactiveAccount(false);
      try {
        const user = await apiRequest<AuthUser>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        queryClient.setQueryData(['auth', 'me'], user);
        return user;
      } catch (err) {
        if (err instanceof ApiError && err.code === 'ACCOUNT_INACTIVE') {
          setIsInactiveAccount(true);
        }
        throw err;
      }
    },
    [queryClient],
  );

  const signup = useCallback(
    async (payload: SignupPayload) => {
      setIsInactiveAccount(false);
      const user = await apiRequest<AuthUser>('/api/v1/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      queryClient.setQueryData(['auth', 'me'], user);
      return user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await apiRequest<void>('/api/v1/auth/logout', { method: 'POST' });
    setIsInactiveAccount(false);
    queryClient.setQueryData(['auth', 'me'], null);
  }, [queryClient]);

  const updateProfile = useCallback(
    async (payload: { name: string }) => {
      const updated = await apiRequest<AuthUser>('/api/v1/auth/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      queryClient.setQueryData(['auth', 'me'], updated);
      return updated;
    },
    [queryClient],
  );

  const clearInactiveFlag = useCallback(() => {
    setIsInactiveAccount(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: meQuery.data ?? null,
        isLoading: meQuery.isLoading,
        isInactiveAccount,
        login,
        signup,
        logout,
        updateProfile,
        clearInactiveFlag,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
