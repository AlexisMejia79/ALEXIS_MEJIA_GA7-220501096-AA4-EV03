import { useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../api/services';
import { ApiError, clearSession, getCachedProfile, saveSession, saveUserProfile } from '../api/client';
import { AuthContext } from './authContext';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService.me()
      .then((response) => {
        if (active) {
          saveUserProfile(response.data);
          setUser(response.data);
        }
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) clearSession();
        if (active) {
          setUser(error instanceof ApiError && error.status === 0 ? getCachedProfile() : null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => setUser(null);
    window.addEventListener('venterapp:session-expired', handleExpiredSession);
    return () => window.removeEventListener('venterapp:session-expired', handleExpiredSession);
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    saveSession(response.data, response.data.user);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const register = useCallback(async (details) => {
    await authService.register(details);
    return login({ email: details.email, password: details.password });
  }, [login]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    isLoading,
    login,
    register,
    logout
  }), [user, isLoading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
