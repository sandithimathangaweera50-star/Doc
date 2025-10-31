import { useAuth } from '../contexts/AuthContext';
import { Lock } from 'lucide-react';

interface PermissionGateProps {
  permission?: string;
  level?: number;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionGate({ permission, level, fallback, children }: PermissionGateProps) {
  const { hasPermission, hasLevel, loading } = useAuth();

  if (loading) {
    return null;
  }

  const hasAccess =
    (permission ? hasPermission(permission) : true) &&
    (level !== undefined ? hasLevel(level) : true);

  if (!hasAccess) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }

    return (
      <div className="flex items-center gap-2 text-gray-400">
        <Lock className="h-4 w-4" />
        <span className="text-sm">Access Restricted</span>
      </div>
    );
  }

  return <>{children}</>;
}
