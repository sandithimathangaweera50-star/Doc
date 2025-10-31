/**
 * Development Authentication Helper
 * Provides hardcoded credentials for testing LOLC platform
 */


export interface HardcodedUser {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: string;
  branch: string;
  zone: string;
}

// Hardcoded test users with full organizational hierarchy
export const HARDCODED_USERS: HardcodedUser[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'superadmin@lolc.com',
    password: 'SuperAdmin123!',
    full_name: 'LOLC Super Admin',
    role: 'Super Admin',
    branch: 'Head Office',
    zone: 'All Zones'
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'zm1@lolc.com',
    password: 'SuperAdmin123!',
    full_name: 'John Perera',
    role: 'Zonal Manager',
    branch: 'Colombo Zone',
    zone: 'Western Zone'
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'bm1@lolc.com',
    password: 'SuperAdmin123!',
    full_name: 'Sarah Silva',
    role: 'Branch Manager',
    branch: 'Colombo Branch',
    zone: 'Western Zone'
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    email: 'leader1@lolc.com',
    password: 'SuperAdmin123!',
    full_name: 'Ravi Fernando',
    role: 'Leader',
    branch: 'Colombo Branch',
    zone: 'Western Zone'
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    email: 'advisor1@lolc.com',
    password: 'SuperAdmin123!',
    full_name: 'Priya Mendis',
    role: 'Advisor',
    branch: 'Colombo Branch',
    zone: 'Western Zone'
  }
];

/**
 * Authenticate using hardcoded credentials
 */
export const authenticateHardcodedUser = async (email: string, password: string) => {
  const user = HARDCODED_USERS.find(u => u.email === email && u.password === password);

  if (!user) {
    return { success: false, error: 'Invalid credentials' };
  }

  // Create mock session for hardcoded users
  const mockSession = {
    access_token: `mock_token_${user.id}`,
    refresh_token: `mock_refresh_${user.id}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: user.id,
      email: user.email,
      user_metadata: {
        full_name: user.full_name
      },
      app_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  };

  return {
    success: true,
    user: mockSession.user,
    session: mockSession
  };
};

/**
 * Get user profile with role information
 */
export const getHardcodedUserProfile = async (userId: string) => {
  const user = HARDCODED_USERS.find(u => u.id === userId);

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  // Return mock profile data for hardcoded users
  const mockProfile = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    branch: user.branch,
    zone: user.zone,
    avatar_url: null,
    status: 'active',
    last_login: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_roles: [{
      role: {
        id: 'hardcoded-role',
        name: user.role,
        description: `Hardcoded ${user.role} role`,
        level_id: 'hardcoded-level'
      }
    }]
  };

  return { success: true, data: mockProfile };
};

/**
 * Check if email is a hardcoded test account
 */
export const isHardcodedUser = (email: string): boolean => {
  return HARDCODED_USERS.some(u => u.email === email);
};

/**
 * Get hardcoded user by email
 */
export const getHardcodedUser = (email: string): HardcodedUser | undefined => {
  return HARDCODED_USERS.find(u => u.email === email);
};