import { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentOrganization,
  loginOrganization,
  logoutOrganization,
  registerOrganization,
} from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(() => {
    const saved = localStorage.getItem('organization');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  // Persist and verify session on page refresh
  useEffect(() => {
    let active = true;

    async function loadSession() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetchCurrentOrganization();
        if (active && res.data?.organization) {
          setOrganization(res.data.organization);
          localStorage.setItem(
            'organization',
            JSON.stringify(res.data.organization)
          );
        }
      } catch {
        if (active) {
          localStorage.removeItem('token');
          localStorage.removeItem('organization');
          setToken(null);
          setOrganization(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [token]);

  function saveSession(nextToken, nextOrg) {
    localStorage.setItem('token', nextToken);
    localStorage.setItem('organization', JSON.stringify(nextOrg));
    setToken(nextToken);
    setOrganization(nextOrg);
  }

  async function login(credentials) {
    const res = await loginOrganization(credentials);
    saveSession(res.data.token, res.data.organization);
    return res;
  }

  async function register(formData) {
    const res = await registerOrganization(formData);
    saveSession(res.data.token, res.data.organization);
    return res;
  }

  async function logout() {
    try {
      if (token) {
        await logoutOrganization();
      }
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('organization');
      setToken(null);
      setOrganization(null);
    }
  }

  const value = {
    organization,
    token,
    loading,
    isAuthenticated: Boolean(token && organization),
    login,
    register,
    logout,
    setSession: saveSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
