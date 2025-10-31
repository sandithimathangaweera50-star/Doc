// MySQL Migration Complete - Supabase client removed
// This file now throws errors to prevent any accidental Supabase usage

interface DisabledSupabaseClient {
  auth: {
    signInWithPassword: () => Promise<never>;
    signUp: () => Promise<never>;
    signOut: () => Promise<never>;
    getSession: () => Promise<never>;
    onAuthStateChange: () => never;
  };
  from: () => never;
}

// Disabled Supabase client that throws errors
const disabledSupabase: DisabledSupabaseClient = {
  auth: {
    signInWithPassword: async () => {
      throw new Error('Supabase client disabled - migrated to MySQL');
    },
    signUp: async () => {
      throw new Error('Supabase client disabled - migrated to MySQL');
    },
    signOut: async () => {
      throw new Error('Supabase client disabled - migrated to MySQL');
    },
    getSession: async () => {
      throw new Error('Supabase client disabled - migrated to MySQL');
    },
    onAuthStateChange: () => {
      throw new Error('Supabase client disabled - migrated to MySQL');
    }
  },
  from: () => {
    throw new Error('Supabase client disabled - migrated to MySQL');
  }
};

export const supabase = disabledSupabase;
export default disabledSupabase;