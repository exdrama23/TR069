import { useState, useEffect, useCallback } from 'react';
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
        // Checagem inicial de autenticação. Sem _skipRefresh: se o access token
        // (15min) expirou, o interceptor tenta renovar via refresh token (cookie
        // httpOnly de 7 dias com "Lembrar de mim"). Se a renovação falhar, o
        // interceptor dispara 'auth:logout' e caímos no catch — login.
        const response = await api.get('/auth/me');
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
