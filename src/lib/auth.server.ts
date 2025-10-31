import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { executeQuery, executeQuerySingle, executeInsert, executeUpdate } from './mysql';

// Types
export interface User {
  id: string;
  email: string;
  password_hash?: string;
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

// JWT Configuration
const JWT_SECRET = import.meta.env.VITE_JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = import.meta.env.VITE_JWT_EXPIRES_IN || '7d';

// Auth Service Class
export class AuthService {
  // Sign up new user
  static async signUp(email: string, password: string, fullName: string): Promise<AuthSession> {
    try {
      // Check if user already exists
      const existingUser = await executeQuerySingle<User>(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Hash password with argon2id (faster/safer defaults). Keep bcrypt for legacy only.
      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
        timeCost: 2,
        memoryCost: 19456, // ~19 MB
        parallelism: 1
      });

      // Create user
      await executeInsert(
        'INSERT INTO users (id, email, password_hash, email_verified) VALUES (UUID(), ?, ?, ?)',
        [email, passwordHash, true]
      );

      // Get the created user
      const user = await executeQuerySingle<User>(
        'SELECT * FROM users WHERE id = (SELECT id FROM users WHERE email = ?)',
        [email]
      );

      if (!user) {
        throw new Error('Failed to create user');
      }

      // Create user profile
      await executeInsert(
        'INSERT INTO user_profiles (id, full_name, status) VALUES (?, ?, ?)',
        [user.id, fullName, 'active']
      );

      // Assign default User role
      const defaultRole = await executeQuerySingle<Role>(
        'SELECT id FROM roles WHERE name = ? AND is_system_role = ?',
        ['User', true]
      );

      if (defaultRole) {
        await executeInsert(
          'INSERT INTO user_roles (id, user_id, role_id) VALUES (UUID(), ?, ?)',
          [user.id, defaultRole.id]
        );
      }

      // Create session
      return await this.createSession(user);
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  }

  // Sign in user
  static async signIn(email: string, password: string): Promise<AuthSession> {
    try {
      // Get user
      const user = await executeQuerySingle<User>(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Verify password (argon2 only)
      const hash = (user.password_hash || '') as string;
      if (!hash.startsWith('$argon2')) {
        throw new Error('Invalid credentials');
      }
      const isValidPassword = await argon2.verify(hash, password);
      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      // Update last sign in
      await executeUpdate(
        'UPDATE users SET last_sign_in_at = CURRENT_TIMESTAMP WHERE id = ?',
        [user.id]
      );

      // Create session
      return await this.createSession(user);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  }

  // Verify JWT token and get session
  static async verifyToken(token: string): Promise<AuthSession | null> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      
      const user = await executeQuerySingle<User>(
        'SELECT * FROM users WHERE id = ?',
        [decoded.userId]
      );

      if (!user) {
        return null;
      }

      return await this.createSession(user, token);
    } catch (error) {
      console.error('Token verification error:', error);
      return null;
    }
  }

  // Create user session with profile, roles, and permissions
  private static async createSession(user: User, existingToken?: string): Promise<AuthSession> {
    try {
      // Get user profile
      const profile = await executeQuerySingle<UserProfile>(
        'SELECT * FROM user_profiles WHERE id = ?',
        [user.id]
      );

      if (!profile) {
        throw new Error('User profile not found');
      }

      // Get user roles with level information
      const roles = await executeQuery<Role & { role_level: number }>(
        `SELECT r.*, rl.level_number as role_level 
         FROM roles r
         JOIN user_roles ur ON r.id = ur.role_id
         LEFT JOIN role_levels rl ON r.level_id = rl.id
         WHERE ur.user_id = ?`,
        [user.id]
      );

      // Get user permissions
      const permissionResults = await executeQuery<{ name: string }>(
        `SELECT DISTINCT p.name
         FROM permissions p
         JOIN role_permissions rp ON p.id = rp.permission_id
         JOIN user_roles ur ON rp.role_id = ur.role_id
         WHERE ur.user_id = ?`,
        [user.id]
      );

      const permissions = permissionResults.map(p => p.name);

      // Calculate highest level
      const level = roles.length > 0 
        ? Math.max(...roles.map(r => r.role_level || 1))
        : 1;

      // Generate JWT token if not provided
      const token = existingToken || jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      return {
        user,
        profile,
        roles,
        permissions,
        level,
        token
      };
    } catch (error) {
      console.error('Create session error:', error);
      throw error;
    }
  }

  // Admin: Create user
  static async createUser(
    email: string, 
    password: string, 
    fullName: string, 
    roleIds: string[],
    createdBy: string
  ): Promise<User> {
    try {
      // Check if user already exists
      const existingUser = await executeQuerySingle<User>(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Hash password with argon2
      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
        timeCost: 2,
        memoryCost: 19456,
        parallelism: 1
      });

      // Create user
      await executeInsert(
        'INSERT INTO users (id, email, password_hash, email_verified) VALUES (UUID(), ?, ?, ?)',
        [email, passwordHash, true]
      );

      // Get the created user
      const user = await executeQuerySingle<User>(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );

      if (!user) {
        throw new Error('Failed to create user');
      }

      // Create user profile
      await executeInsert(
        'INSERT INTO user_profiles (id, full_name, status) VALUES (?, ?, ?)',
        [user.id, fullName, 'active']
      );

      // Assign roles
      for (const roleId of roleIds) {
        await executeInsert(
          'INSERT INTO user_roles (id, user_id, role_id, assigned_by) VALUES (UUID(), ?, ?, ?)',
          [user.id, roleId, createdBy]
        );
      }

      return user;
    } catch (error) {
      console.error('Create user error:', error);
      throw error;
    }
  }

  // Get all users with roles
  static async getUsers(): Promise<any[]> {
    return await executeQuery(
      `SELECT u.id, u.email, u.created_at, u.last_sign_in_at,
              up.full_name, up.status,
              JSON_ARRAYAGG(
                JSON_OBJECT(
                  'role_id', r.id,
                  'role_name', r.name,
                  'role_level', rl.level_number
                )
              ) as user_roles
       FROM users u
       LEFT JOIN user_profiles up ON u.id = up.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.id
       LEFT JOIN role_levels rl ON r.level_id = rl.id
       GROUP BY u.id, u.email, u.created_at, u.last_sign_in_at, up.full_name, up.status`
    );
  }

  // Get all roles
  static async getRoles(): Promise<Role[]> {
    return await executeQuery<Role>(
      `SELECT r.*, rl.level_number as role_level
       FROM roles r
       LEFT JOIN role_levels rl ON r.level_id = rl.id
       ORDER BY rl.level_number DESC, r.name`
    );
  }

  // Get all permissions
  static async getPermissions(): Promise<Permission[]> {
    return await executeQuery<Permission>(
      'SELECT * FROM permissions ORDER BY category, name'
    );
  }

  // Change password
  static async changePassword(userId: string, newPassword: string): Promise<void> {
    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });
    
    await executeUpdate(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [passwordHash, userId]
    );
  }
}

export default AuthService;