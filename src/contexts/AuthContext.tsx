import React, { createContext, useContext, useEffect, useState } from 'react';

// API configuration
const API_BASE_URL =
  (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
    ? 'https://lolc-api.deltadevelops.com/api'
    : 'http://localhost:3001/api');

// User interface (replacing Supabase User)
interface User {
  id: string;
  email: string;
  full_name: string | null;
  status: string;
}

// Session interface (replacing Supabase Session)
interface Session {
  user: User;
  token: string;
}

interface UserProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  status: string;
  last_login: string | null;
}

interface UserRole {
  id: string;
  name: string;
  role_level: number | null;
}

interface Permission {
  id: string;
  name: string;
  description?: string;
  category: string;
}

interface AuthError {
  message: string;
  code?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  roles: UserRole[];
  permissions: Permission[];
  level: number;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  hasPermission: (permissionName: string) => boolean;
  hasLevel: (requiredLevel: number) => boolean;
  hasAnyPermission: (permissionNames: string[]) => boolean;
  refreshUserData: () => Promise<void>;
  isAdmin: () => boolean;
  isSuperAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [level, setLevel] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // API helper function
  const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const token = session?.token || localStorage.getItem('auth_token');
    
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Network error' }));
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }

    return response.json();
  };

  // Persist auth state to localStorage
  const saveAuthState = (authData: any) => {
    try {
      localStorage.setItem('authState', JSON.stringify(authData));
      if (authData.session?.token) {
        localStorage.setItem('auth_token', authData.session.token);
      }
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  };

  // Load auth state from localStorage
  const loadAuthState = () => {
    try {
      const savedState = localStorage.getItem('authState');
      const savedToken = localStorage.getItem('auth_token');
      
      if (savedState && savedToken) {
        const authData = JSON.parse(savedState);
        
        // Restore all state
        if (authData.user) setUser(authData.user);
        if (authData.session) setSession(authData.session);
        if (authData.profile) setProfile(authData.profile);
        if (authData.roles) setRoles(authData.roles);
        if (authData.permissions) setPermissions(authData.permissions);
        if (authData.level !== undefined) setLevel(authData.level);
        
        return true;
      }
    } catch (error) {
      console.error('Error loading auth state:', error);
      localStorage.removeItem('authState');
      localStorage.removeItem('auth_token');
    }
    return false;
  };

  // Clear auth state from localStorage
  const clearAuthState = () => {
    localStorage.removeItem('authState');
    localStorage.removeItem('auth_token');
  };

  // Load user permissions and roles
  const loadUserData = async (userId: string) => {
    try {
      // Get user roles
      const rolesResponse = await apiRequest(`/users/${userId}/roles`);
      if (rolesResponse.success) {
        setRoles(rolesResponse.data || []);
        
        // Calculate user level (highest role level)
        const maxLevel = rolesResponse.data?.reduce((max: number, role: UserRole) => 
          Math.max(max, role.role_level || 0), 0) || 0;
        setLevel(maxLevel);
      }

      // Get user permissions
      const permissionsResponse = await apiRequest(`/users/${userId}/permissions`);
      if (permissionsResponse.success) {
        setPermissions(permissionsResponse.data || []);
      }

      // Get user profile
      const profileResponse = await apiRequest(`/users/${userId}/profile`);
      if (profileResponse.success) {
        setProfile(profileResponse.data);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // Check if user is still authenticated on app start
  const checkAuthState = async () => {
    try {
      const hasLoadedState = loadAuthState();
      
      if (hasLoadedState && session?.token) {
        // Verify token is still valid
        try {
          const response = await apiRequest('/auth/verify');
          if (response.success && response.user) {
            // Token is valid, load fresh user data
            await loadUserData(response.user.id);
          } else {
            // Token invalid, clear state
            clearAuthState();
            setUser(null);
            setSession(null);
            setProfile(null);
            setRoles([]);
            setPermissions([]);
            setLevel(0);
          }
        } catch (error) {
          // Token verification failed, clear state
          clearAuthState();
          setUser(null);
          setSession(null);
          setProfile(null);
          setRoles([]);
          setPermissions([]);
          setLevel(0);
        }
      }
    } catch (error) {
      console.error('Error checking auth state:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthState();
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const response = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
        }),
      });

      if (response.success) {
        return { error: null };
      } else {
        return { error: { message: response.message || 'Registration failed' } };
      }
    } catch (error) {
      console.error('Error during signup:', error);
      return { error: { message: error instanceof Error ? error.message : 'Registration failed' } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (response.success && response.data && response.data.user && response.data.token) {
        const newUser = response.data.user;
        const newSession = {
          user: newUser,
          token: response.data.token,
        };

        // Set basic auth state
        setUser(newUser);
        setSession(newSession);

        // Set roles and permissions from login response
        let maxLevel = 0;
        let permissionObjects: Permission[] = [];

        if (response.data.roles) {
          setRoles(response.data.roles);
          
          // Calculate user level (highest role level)
          maxLevel = response.data.roles.reduce((max: number, role: any) => 
            Math.max(max, role.role_level || 0), 0);
          setLevel(maxLevel);
        }

        if (response.data.permissions) {
          permissionObjects = response.data.permissions.map((name: string) => ({
            id: name,
            name: name,
            description: `Permission: ${name}`,
            category: name.split('.')[0],
          }));
          setPermissions(permissionObjects);
        }

        // Set basic profile from user data
        const newProfile = {
          id: newUser.id,
          full_name: newUser.full_name,
          avatar_url: null,
          status: newUser.status,
          last_login: new Date().toISOString(),
        };
        setProfile(newProfile);

        // Save to localStorage for persistence
        const authData = {
          user: newUser,
          session: newSession,
          profile: newProfile,
          roles: response.data.roles || [],
          permissions: permissionObjects,
          level: maxLevel,
        };
        saveAuthState(authData);

        return { error: null };
      } else {
        return { error: { message: response.message || 'Login failed' } };
      }
    } catch (error) {
      console.error('Error during signin:', error);
      return { error: { message: error instanceof Error ? error.message : 'Login failed' } };
    }
  };

  const signOut = async () => {
    try {
      // Call logout endpoint if needed
      if (session?.token) {
        try {
          await apiRequest('/auth/logout', {
            method: 'POST',
          });
        } catch (error) {
          console.error('Error calling logout endpoint:', error);
        }
      }

      // Clear all state
      setUser(null);
      setSession(null);
      setProfile(null);
      setRoles([]);
      setPermissions([]);
      setLevel(0);
      clearAuthState();
    } catch (error) {
      console.error('Error during signout:', error);
    }
  };

  const refreshUserData = async () => {
    if (user) {
      await loadUserData(user.id);
    }
  };

  const hasPermission = (permissionName: string): boolean => {
    return permissions.some(p => p.name === permissionName);
  };

  const hasLevel = (requiredLevel: number): boolean => {
    return level >= requiredLevel;
  };

  const hasAnyPermission = (permissionNames: string[]): boolean => {
    return permissionNames.some(permissionName => hasPermission(permissionName));
  };

  const isAdmin = (): boolean => {
    return hasPermission('admin.manage') || hasPermission('users.manage') || level >= 8;
  };

  const isSuperAdmin = (): boolean => {
    return hasPermission('admin.manage') || level >= 10;
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    roles,
    permissions,
    level,
    loading,
    signUp,
    signIn,
    signOut,
    hasPermission,
    hasLevel,
    hasAnyPermission,
    refreshUserData,
    isAdmin,
    isSuperAdmin,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
