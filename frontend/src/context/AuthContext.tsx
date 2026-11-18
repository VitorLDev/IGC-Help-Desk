import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authApi, clearAuthTokens, getAccessToken } from '../services/api';
import type { User, Role, RoleName } from '../types';

interface AuthContextType {
  user: User | null;
  roles: Role[];
  permissions: string[];
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasRole: (role: RoleName) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractPermissions(roles: Role[]): string[] {
  return roles.flatMap(r => r.permissions.map(rp => rp.permission.name));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await authApi.me();
      const userData = response.data;
      setUser(userData);
      setRoles(userData.userRoles.map((ur: any) => ur.role));
      setPermissions(extractPermissions(userData.userRoles.map((ur: any) => ur.role)));
    } catch (error) {
      clearAuthTokens();
      setUser(null);
      setRoles([]);
      setPermissions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    const { user: userData, accessToken } = response.data;
    // Backend já seta o refreshToken via cookie httpOnly
    // Salvamos apenas o accessToken no localStorage
    localStorage.setItem('accessToken', accessToken);
    setUser(userData);
    setRoles(userData.userRoles.map((ur: any) => ur.role));
    setPermissions(extractPermissions(userData.userRoles.map((ur: any) => ur.role)));
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuthTokens();
      setUser(null);
      setRoles([]);
      setPermissions([]);
      window.location.href = '/login';
    }
  };

  const hasPermission = (permission: string) => permissions.includes(permission);
  const hasAnyPermission = (perms: string[]) => perms.some(p => permissions.includes(p));
  const hasRole = (role: RoleName) => roles.some(r => r.name === role);

  return (
    <AuthContext.Provider value={{
      user,
      roles,
      permissions,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
      hasRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}