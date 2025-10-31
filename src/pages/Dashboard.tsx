import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { PermissionGate } from '../components/PermissionGate';
import { DashboardOverview } from '../components/DashboardOverview';
import { RecentActivities } from '../components/RecentActivities';
import { formatUserLevelText } from '../lib/utils';
import { Shield, Users, Lock, Layers, TrendingUp } from 'lucide-react';

export function Dashboard() {
  const { profile, roles, level, permissions } = useAuth();

  const stats = [
    { name: 'Your Access Level', value: formatUserLevelText(level), icon: Layers, color: 'bg-blue-500' },
    { name: 'Assigned Roles', value: roles.length.toString(), icon: Shield, color: 'bg-green-500' },
    { name: 'Permissions', value: permissions.length.toString(), icon: Lock, color: 'bg-purple-500' },
  ];

  return (
    <div>
      {/* New Enhanced Dashboard Overview */}
      <DashboardOverview />

      {/* Recent Activities Section */}
      <div className="mt-8">
        <RecentActivities limit={6} isMobile={false} showViewAll={true} />
      </div>

      {/* Traditional Dashboard Sections */}
      <div className="mt-8 pt-8 border-t border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Account Information</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.name}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">{stat.name}</p>
                      <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                    </div>
                    <div className={`${stat.color} p-4 rounded-full`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Roles</CardTitle>
            </CardHeader>
            <CardContent>
              {roles.length === 0 ? (
                <p className="text-gray-500 text-sm">No roles assigned yet</p>
              ) : (
                <div className="space-y-3">
                  {roles.map((role) => (
                    <div
                      key={role.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{role.name}</p>
                        {role.role_level && (
                          <p className="text-sm text-gray-600">
                            {role.role_level === Number.MAX_SAFE_INTEGER 
                              ? 'Level ∞ Access' 
                              : `Level ${role.role_level} Access`
                            }
                          </p>
                        )}
                      </div>
                      <Badge variant="info">Active</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Access</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <PermissionGate permission="admin.manage">
                  <a
                    href="/admin/levels"
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Layers className="h-5 w-5 text-blue-600" />
                    <span className="font-medium">Manage Levels</span>
                  </a>
                </PermissionGate>

                <PermissionGate permission="admin.manage">
                  <a
                    href="/admin/roles"
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Lock className="h-5 w-5 text-green-600" />
                    <span className="font-medium">Manage Roles</span>
                  </a>
                </PermissionGate>

                <PermissionGate permission="users.manage">
                  <a
                    href="/admin/users"
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Users className="h-5 w-5 text-purple-600" />
                    <span className="font-medium">Manage Users</span>
                  </a>
                </PermissionGate>

                <a
                  href="/content"
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                  <span className="font-medium">Content Library</span>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        <PermissionGate permission="admin.manage">
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>System Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Account Status</p>
                  <p className="font-medium text-gray-900">
                    {profile?.status === 'active' ? 'Active' : profile?.status}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Last Login</p>
                  <p className="font-medium text-gray-900">
                    {profile?.last_login
                      ? new Date(profile.last_login).toLocaleString()
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Access Level</p>
                  <p className="font-medium text-gray-900">
                    {formatUserLevelText(level)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Total Permissions</p>
                  <p className="font-medium text-gray-900">{permissions.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </PermissionGate>
      </div>
    </div>
  );
}
