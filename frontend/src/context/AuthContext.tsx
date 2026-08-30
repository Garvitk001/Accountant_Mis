import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  registerPractice: (data: {
    firm_name: string;
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    designation?: string;
  }) => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  loginWithPhone: (phone: string, pass: string) => Promise<void>;
  loginWithOtp: (identifier: string, otp: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  isCoManager: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('user');
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    const savedToken = localStorage.getItem('token');
    return savedToken && savedToken !== 'undefined' ? savedToken : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken && savedToken !== 'undefined' && savedToken !== 'null') {
        try {
          const profile = await authApi.getMe();
          setUser(profile);
          localStorage.setItem('user', JSON.stringify(profile));
        } catch (err) {
          console.error('Session expired or invalid:', err);
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          setUser(null);
          setToken(null);
        }
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const registerPractice = async (data: {
    firm_name: string;
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    designation?: string;
  }) => {
    const res = await authApi.registerPractice(data);
    localStorage.setItem('token', res.access_token);
    if (res.refresh_token) localStorage.setItem('refreshToken', res.refresh_token);
    localStorage.setItem('user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const login = async (email: string, pass: string) => {
    const res = await authApi.login(email, pass);
    localStorage.setItem('token', res.access_token);
    if (res.refresh_token) localStorage.setItem('refreshToken', res.refresh_token);
    localStorage.setItem('user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const loginWithPhone = async (phone: string, pass: string) => {
    const res = await authApi.loginWithPhone(phone, pass);
    localStorage.setItem('token', res.access_token);
    if (res.refresh_token) localStorage.setItem('refreshToken', res.refresh_token);
    localStorage.setItem('user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const loginWithOtp = async (identifier: string, otp: string) => {
    const res = await authApi.verifyOtp(identifier, otp);
    localStorage.setItem('token', res.access_token);
    if (res.refresh_token) localStorage.setItem('refreshToken', res.refresh_token);
    localStorage.setItem('user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);
  };

  const logout = () => {
    // Notify server to record LOGOUT audit trail
    authApi.logout().catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        registerPractice,
        login,
        loginWithPhone,
        loginWithOtp,
        logout,
        updateUser,
        isAdmin: user?.role === 'admin' || user?.role === 'co_manager',
        isPrimaryAdmin: user?.role === 'admin',
        isCoManager: user?.role === 'co_manager',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
