import { useState, useEffect, useCallback } from 'react';
import type { AxiosRequestConfig } from 'axios';
import api from '../../../shared/services';
import type { IUser, AuthState } from '../types';
import { AuthContext } from './useAuthContext';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // Listen for forced logout events (dispatched by the api interceptor when refresh fails)
  useEffect(() => {
    const handleForcedLogout = () => {
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    };

    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        // _skipRefresh: true — if this fails with 401, do NOT attempt token refresh.
        // This is the initial auth check: if the access token is expired and refresh
        // also fails, we simply land on the login page. The interceptor will handle
        // refresh for all OTHER requests during the session.
        const response = await api.get('/auth/me', {
          _skipRefresh: true,
        } as AxiosRequestConfig & { _skipRefresh?: boolean });
        setState({
          user: response.data,
          token: null,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch {
        setState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    };

    initAuth();
  }, []);

  const login = useCallback((user: IUser) => {
    setState({
      user,
      token: null,
      isAuthenticated: true,
      isLoading: false,
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if backend logout fails, clear local state
    }
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
