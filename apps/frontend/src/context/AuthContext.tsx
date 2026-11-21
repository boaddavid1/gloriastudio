import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole, LoginRequest, RegisterRequest } from '@elearning/shared';
import { AuthService } from '../services/authService';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<UserProfile>;
  register: (payload: RegisterRequest) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = async () => {
    setIsLoading(true);
    try {
      const currentProfile = await AuthService.me();
      setUser(currentProfile);
    } catch {
      // Unauthenticated or expired session cookie
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Restore session from HTTP-only cookie on app mount
  useEffect(() => {
    refreshSession();
  }, []);

  const login = async (payload: LoginRequest): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      const session = await AuthService.login(payload);
      setUser(session.user);
      return session.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterRequest): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      const session = await AuthService.register(payload);
      setUser(session.user);
      return session.user;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await AuthService.logout();
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


