import { createContext, useContext, useState, useEffect } from 'react';
import api, { setAccessToken, getAccessToken } from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On app mount: silently attempt to restore the session from the httpOnly
  // refresh cookie. If the cookie is valid, the backend returns a fresh access
  // token + user profile. No localStorage read required.
  useEffect(() => {
    api.post('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(data.token);
        setUser(data.user);
      })
      .catch(() => { /* no valid cookie — stay unauthenticated */ })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    // When the email already exists the backend returns 200 with a message but
    // no token — avoid calling persist in that case.
    if (data.token) persist(data);
    return data;
  };

  const logout = async () => {
    setAccessToken(null);
    setUser(null);
    // Backend clears the httpOnly cookie and invalidates the DB token.
    // Fire-and-forget: we've already cleared local state.
    api.post('/auth/logout').catch(() => {});
  };

  // Stores the access token in the axios module (memory only) and the user
  // profile in React state. Never touches localStorage or sessionStorage.
  const persist = (data) => {
    if (data.token) setAccessToken(data.token);
    const { token: _, ...userData } = data;
    setUser(userData);
  };

  // Update only profile fields without touching the access token.
  // Used by Profile.jsx after a successful PUT /auth/profile.
  const updateUser = (partialUser) => {
    setUser((prev) => ({ ...prev, ...partialUser }));
  };

  const isAgent = user?.role === 'agent' || user?.role === 'seller' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, persist, updateUser, isAgent, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
