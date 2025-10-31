// Browser-compatible authentication service
// This makes API calls to a backend instead of handling auth directly

// Types for browser auth
export interface User {
  id: string;
  email: string;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
  last_sign_in_at?: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  avatar_url?: string;
  status: 'active' | 'suspended' | 'inactive';
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  level_id?: string;
  is_system_role: boolean;
  role_level?: number;
}

export interface Permission {
  id: string;
  name: string;
  description?: string;
  category: string;
}

export interface AuthSession {
  user: User;
  profile: UserProfile;
  roles: Role[];
  permissions: string[];
  level: number;
  token: string;
}

// Mock data for development
const MOCK_USER: User = {
  id: 'mock-user-id',
  email: 'admin@example.com',
  email_verified: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  last_sign_in_at: new Date().toISOString()
};

const MOCK_PROFILE: UserProfile = {
  id: 'mock-user-id',
  full_name: 'System Administrator',
  status: 'active',
  last_login: new Date().toISOString(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};

const MOCK_ROLES: Role[] = [
  {
    id: 'mock-admin-role',
    name: 'Super Administrator',
    description: 'Full system access',
    is_system_role: true,
    role_level: 5
  }
];

const MOCK_PERMISSIONS = [
  'view_users', 'create_users', 'edit_users', 'delete_users', 'manage_user_roles',
  'view_roles', 'create_roles', 'edit_roles', 'delete_roles', 'manage_permissions',
  'view_content', 'create_content', 'edit_content', 'delete_content', 'publish_content',
  'access_admin_dashboard', 'access_manager_dashboard', 'access_user_dashboard'
];

// Browser-compatible Auth Service
export class AuthService {
  private static readonly TOKEN_KEY = 'auth_token';
  private static readonly SESSION_KEY = 'auth_session';

  // Get stored session from localStorage
  static getStoredSession(): AuthSession | null {
    try {
      const sessionData = localStorage.getItem(this.SESSION_KEY);
      if (sessionData) {
        return JSON.parse(sessionData);
      }
    } catch (error) {
      console.error('Error parsing stored session:', error);
      this.clearSession();
    }
    return null;
  }

  // Store session in localStorage
  static storeSession(session: AuthSession): void {
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(this.TOKEN_KEY, session.token);
  }

  // Clear session from localStorage
  static clearSession(): void {
    localStorage.removeItem(this.SESSION_KEY);
    localStorage.removeItem(this.TOKEN_KEY);
  }

  // Sign up new user (mock implementation)
  static async signUp(email: string, password: string, fullName: string): Promise<AuthSession> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // For development, return mock session
    
    const mockSession: AuthSession = {
      user: { ...MOCK_USER, email },
      profile: { ...MOCK_PROFILE, full_name: fullName },
      roles: MOCK_ROLES,
      permissions: MOCK_PERMISSIONS,
      level: 5,
      token: 'mock-jwt-token-' + Date.now()
    };

    this.storeSession(mockSession);
    return mockSession;
  }

  // Sign in user (mock implementation)
  static async signIn(email: string, password: string): Promise<AuthSession> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // For development, accept admin@example.com / admin1234 (matching AuthContext)
    if (email === 'admin@example.com' && password === 'admin1234') {
      const mockSession: AuthSession = {
        user: { ...MOCK_USER, email },
        profile: MOCK_PROFILE,
        roles: MOCK_ROLES,
        permissions: MOCK_PERMISSIONS,
        level: 5,
        token: 'mock-jwt-token-' + Date.now()
      };

      this.storeSession(mockSession);
      return mockSession;
    }

    throw new Error('Invalid credentials');
  }

  // Verify JWT token (mock implementation)
  static async verifyToken(token: string): Promise<AuthSession | null> {
    try {
      // For development, if token exists and is recent, consider it valid
      if (token && token.startsWith('mock-jwt-token-')) {
        const session = this.getStoredSession();
        if (session && session.token === token) {
          return session;
        }
      }
      return null;
    } catch (error) {
      console.error('Token verification error:', error);
      return null;
    }
  }

  // Sign out user
  static async signOut(): Promise<void> {
    this.clearSession();
  }

  // Get current user from session
  static getCurrentUser(): AuthSession | null {
    return this.getStoredSession();
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    const session = this.getStoredSession();
    return !!session && !!session.token;
  }

  // Get user permissions
  static getUserPermissions(): string[] {
    const session = this.getStoredSession();
    return session?.permissions || [];
  }

  // Check if user has specific permission
  static hasPermission(permission: string): boolean {
    const permissions = this.getUserPermissions();
    return permissions.includes(permission);
  }

  // Get user level
  static getUserLevel(): number {
    const session = this.getStoredSession();
    return session?.level || 1;
  }

  // Refresh session (mock implementation)
  static async refreshSession(): Promise<AuthSession | null> {
    const currentSession = this.getStoredSession();
    if (currentSession) {
      // In a real implementation, this would make an API call to refresh the token
      return currentSession;
    }
    return null;
  }
}

export default AuthService;