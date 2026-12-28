import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setUnreadNotifications(0);
      setLoading(false);
      return null;
    }
    try {
      const data = await apiRequest('/api/users/me');
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications || 0);
      return data.user;
    } catch {
      setToken(null);
      setUser(null);
      setUnreadNotifications(0);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setUser(null);
          setUnreadNotifications(0);
          setLoading(false);
        }
        return;
      }
      try {
        const data = await apiRequest('/api/users/me');
        if (!cancelled) {
          setUser(data.user);
          setUnreadNotifications(data.unreadNotifications || 0);
        }
      } catch {
        setToken(null);
        if (!cancelled) {
          setUser(null);
          setUnreadNotifications(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (credentials) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials,
    });
    setToken(data.token);
    setUser(data.user);
    refreshUser();
    return data;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setToken(null);
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        unreadNotifications,
        setUnreadNotifications,
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
