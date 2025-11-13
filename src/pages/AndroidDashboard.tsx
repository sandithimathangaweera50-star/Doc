import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { PermissionGate } from '../components/PermissionGate';
import { BottomNavigation } from '../components/navigation/BottomNavigation';
import { DashboardOverview } from '../components/DashboardOverview';
import { RecentActivities } from '../components/RecentActivities';
import { formatUserLevel, formatUserLevelText } from '../lib/utils';
import { Shield, Users, Lock, FileText, Layers, Activity, Settings, Building2, UserCheck } from 'lucide-react';

export function AndroidDashboard() {
  const { profile, roles, level } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">LOLC RBAC System</h1>
              <p className="text-xs text-gray-500">Mobile Access</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {/* Enhanced Dashboard Overview */}
        <DashboardOverview isMobile={true} />

        {/* Recent Activities Section */}
        <RecentActivities limit={5} isMobile={true} showViewAll={true} />

        {/* Traditional Android Dashboard Sections */}
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              Welcome, {profile?.full_name || 'User'}!
            </h2>
            <p className="text-sm text-gray-600">Access Level: {formatUserLevelText(level)}</p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="bg-blue-100 p-4 rounded-full inline-flex mb-3">
                <Layers className="h-8 w-8 text-blue-600" />
              </div>
              <p className="text-sm text-gray-600 mb-1">Access Level</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatUserLevel(level)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 text-center">
              <div className="bg-green-100 p-4 rounded-full inline-flex mb-3">
                <Shield className="h-8 w-8 text-green-600" />
              </div>
              <p className="text-sm text-gray-600 mb-1">Roles</p>
              <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-gray-900 mb-3">Your Roles</h3>
            {roles.length === 0 ? (
              <p className="text-sm text-gray-500">No roles assigned</p>
            ) : (
              <div className="space-y-2">
                {roles.map((role) => (
                  <div
                    key={role.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {role.name}
                      </p>
                      {role.role_level && (
                        <p className="text-xs text-gray-600">
                          {role.role_level === Number.MAX_SAFE_INTEGER 
                            ? 'Level ∞' 
                            : `Level ${role.role_level}`
                          }
                        </p>
                      )}
                    </div>
                    <Badge variant="info" className="text-xs">
                      Active
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <h3 className="font-semibold text-gray-900 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/android/content')}
                className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg active:from-blue-600 active:to-blue-700"
              >
                <FileText className="h-5 w-5" />
                <span className="font-medium">View Content Library</span>
              </button>

              <button
                onClick={() => navigate('/android/activity-log')}
                className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg active:from-green-600 active:to-green-700"
              >
                <Activity className="h-5 w-5" />
                <span className="font-medium">View Activity Log</span>
              </button>

              <button
                onClick={() => navigate('/android/hierarchy')}
                className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-lg active:from-indigo-600 active:to-indigo-700"
              >
                <Building2 className="h-5 w-5" />
                <span className="font-medium">Organization Hierarchy</span>
              </button>

              <button
                onClick={() => navigate('/android/hierarchy/teams')}
                className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-lg active:from-teal-600 active:to-teal-700"
              >
                <UserCheck className="h-5 w-5" />
                <span className="font-medium">Team Management</span>
              </button>

              <PermissionGate permission="admin.manage">
                <button
                  onClick={() => navigate('/android/activity-settings')}
                  className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg active:from-orange-600 active:to-orange-700"
                >
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">Activity Settings</span>
                </button>
              </PermissionGate>

              <PermissionGate permission="zones.manage">
                <button
                  onClick={() => navigate('/android/settings')}
                  className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg active:from-purple-600 active:to-purple-700"
                >
                  <Lock className="h-5 w-5" />
                  <span className="font-medium">Settings</span>
                </button>
              </PermissionGate>

              <PermissionGate permission="admin.manage">
                <button
                  onClick={() => navigate('/android/admin/roles')}
                  className="w-full flex items-center gap-3 p-4 bg-gray-100 rounded-lg active:bg-gray-200"
                >
                  <Lock className="h-5 w-5 text-gray-700" />
                  <span className="font-medium text-gray-900">
                    Manage Roles
                  </span>
                </button>
              </PermissionGate>

              <PermissionGate permission="admin.manage">
                <button
                  onClick={() => navigate('/android/admin/users')}
                  className="w-full flex items-center gap-3 p-4 bg-gray-100 rounded-lg active:bg-gray-200"
                >
                  <Users className="h-5 w-5 text-gray-700" />
                  <span className="font-medium text-gray-900">
                    Manage Users
                  </span>
                </button>
              </PermissionGate>
            </div>
          </CardContent>
        </Card>
      </main>

      <BottomNavigation />
    </div>
  );
}
