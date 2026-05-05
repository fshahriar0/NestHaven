import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [token, setToken]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('nhToken');
    const savedUser  = localStorage.getItem('nhUser');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persist(data);
    return data;
  };

  // Refresh token is now an httpOnly cookie — browser sends it automatically
  const logout = async () => {
    localStorage.removeItem('nhToken');
    localStorage.removeItem('nhUser');
    setToken(null);
    setUser(null);
    // Backend clears the httpOnly cookie and invalidates the DB token
    api.post('/auth/logout').catch(() => {});
  };

  const persist = (data) => {
    // Store only the access token + user profile; refresh token lives in httpOnly cookie
    localStorage.setItem('nhToken', data.token);
    localStorage.setItem('nhUser',  JSON.stringify(data));
    setToken(data.token);
    setUser(data);
  };

  const isAgent = user?.role === 'agent' || user?.role === 'seller' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, persist, isAgent, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
