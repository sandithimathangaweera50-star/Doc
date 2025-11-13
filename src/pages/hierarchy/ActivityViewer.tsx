import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { MobileSelect } from '../../components/ui/MobileSelect';
import { 
  Activity, 
  Users, 
  Building2, 
  MapPin,
  Calendar,
  User,
  Filter
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  ActivityLogWithHierarchy,
  TeamHierarchyView,
  BranchHierarchyView,
  Zone,
  OrganizationalLevel,
  ORGANIZATIONAL_LEVEL_LABELS,
  ORGANIZATIONAL_LEVELS
} from '../../lib/hierarchy.types';

export function ActivityViewer() {
  const { user } = useAuth();
  const { showError } = useNotifications();
  
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityLogWithHierarchy[]>([]);
  const [teams, setTeams] = useState<TeamHierarchyView[]>([]);
  const [branches, setBranches] = useState<BranchHierarchyView[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  
  const [filters, setFilters] = useState({
    zone_id: '',
    branch_id: '',
    team_id: '',
    category: '',
    date_from: '',
    date_to: ''
  });

  const userLevel = (user as any)?.organizational_level as OrganizationalLevel || ORGANIZATIONAL_LEVELS.ADVISOR;

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [activitiesData, teamsData, branchesData, zonesData] = await Promise.all([
        hierarchyService.getActivitiesWithHierarchy(filters),
        hierarchyService.getTeamHierarchy(),
        hierarchyService.getBranchHierarchy(),
        hierarchyService.getZones()
      ]);

      setActivities(activitiesData);
      setTeams(teamsData);
      setBranches(branchesData);
      setZones(zonesData);
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load activity data');
    }
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: 'default',
      pending: 'warning',
      approved: 'success',
      rejected: 'danger'
    } as const;

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getCategoryBadge = (category: string) => {
    const variants = {
      new_business: 'success',
      recruitment: 'info',
      management: 'warning'
    } as const;

    const labels = {
      new_business: 'New Business',
      recruitment: 'Recruitment',
      management: 'Management'
    } as const;

    return (
      <Badge variant={variants[category as keyof typeof variants] || 'default'}>
        {labels[category as keyof typeof labels] || category}
      </Badge>
    );
  };

  const getVisibleActivities = () => {
    // Filter activities based on user's organizational level
    return activities.filter(activity => {
      const activityUser = activity.user_id;
      const activityTeam = activity.team_id;
      const activityBranch = activity.branch_id;
      const activityZone = activity.zone_id;

      switch (userLevel) {
        case ORGANIZATIONAL_LEVELS.GENERAL_MANAGER:
          return true; // Can see all activities
          
        case ORGANIZATIONAL_LEVELS.ZONAL_MANAGER:
          return activityZone === (user as any)?.zone_id;
          
        case ORGANIZATIONAL_LEVELS.REGIONAL_MANAGER:
          return activityBranch && branches.some(b => 
            b.branch_id === activityBranch && b.zone_id === (user as any)?.zone_id
          );
          
        case ORGANIZATIONAL_LEVELS.BRANCH_MANAGER:
          return activityBranch === (user as any)?.branch_id;
          
        case ORGANIZATIONAL_LEVELS.TEAM_LEADER:
          return activityTeam === (user as any)?.team_id;
          
        case ORGANIZATIONAL_LEVELS.ARSM:
        case ORGANIZATIONAL_LEVELS.ADVISOR:
          return activityUser === user?.id || activityTeam === (user as any)?.team_id;
          
        default:
          return activityUser === user?.id;
      }
    });
  };

  const visibleActivities = getVisibleActivities();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Activity Viewer</h1>
        <p className="text-gray-600 mt-2">
          View activities based on your organizational level - {ORGANIZATIONAL_LEVEL_LABELS[userLevel]}
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Zone</label>
              <MobileSelect
                value={filters.zone_id}
                onValueChange={(value: string) => setFilters({ ...filters, zone_id: value })}
                placeholder="All zones"
              >
                <option value="">All zones</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </MobileSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
              <MobileSelect
                value={filters.branch_id}
                onValueChange={(value: string) => setFilters({ ...filters, branch_id: value })}
                placeholder="All branches"
              >
                <option value="">All branches</option>
                {branches.map((branch) => (
                  <option key={branch.branch_id} value={branch.branch_id}>
                    {branch.branch_name}
                  </option>
                ))}
              </MobileSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team</label>
              <MobileSelect
                value={filters.team_id}
                onValueChange={(value: string) => setFilters({ ...filters, team_id: value })}
                placeholder="All teams"
              >
                <option value="">All teams</option>
                {teams.map((team) => (
                  <option key={team.team_id} value={team.team_id}>
                    {team.team_name}
                  </option>
                ))}
              </MobileSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <MobileSelect
                value={filters.category}
                onValueChange={(value: string) => setFilters({ ...filters, category: value })}
                placeholder="All categories"
              >
                <option value="">All categories</option>
                <option value="new_business">New Business</option>
                <option value="recruitment">Recruitment</option>
                <option value="management">Management</option>
              </MobileSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
              <input
                type="date"
                value={filters.date_from}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
              <input
                type="date"
                value={filters.date_to}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activities List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <Activity className="h-5 w-5 mr-2" />
              Activities ({visibleActivities.length})
            </div>
            <div className="text-sm text-gray-500">
              Viewing as: {ORGANIZATIONAL_LEVEL_LABELS[userLevel]}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {visibleActivities.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No activities found.</p>
              <p className="text-sm text-gray-400">
                Activities will appear here based on your organizational level.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleActivities.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-gray-400" />
                        <div>
                          <div className="font-medium">{activity.user_name || 'Unknown User'}</div>
                          {activity.employee_code && (
                            <div className="text-xs text-gray-500">{activity.employee_code}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{activity.title}</div>
                        {activity.description && (
                          <div className="text-sm text-gray-500 truncate max-w-xs">
                            {activity.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getCategoryBadge(activity.category)}</TableCell>
                    <TableCell>
                      {activity.team_name ? (
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-1 text-gray-400" />
                          {activity.team_name}
                        </div>
                      ) : (
                        <span className="text-gray-400">No team</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {activity.branch_name ? (
                        <div className="flex items-center">
                          <Building2 className="h-4 w-4 mr-1 text-gray-400" />
                          {activity.branch_name}
                        </div>
                      ) : (
                        <span className="text-gray-400">No branch</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(activity.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                        {new Date(activity.created_at).toLocaleDateString()}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-blue-600">{visibleActivities.length}</div>
            <div className="text-sm text-gray-600">Total Activities</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-green-600">
              {visibleActivities.filter(a => a.status === 'approved').length}
            </div>
            <div className="text-sm text-gray-600">Approved</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {visibleActivities.filter(a => a.status === 'pending').length}
            </div>
            <div className="text-sm text-gray-600">Pending</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {visibleActivities.filter(a => a.category === 'new_business').length}
            </div>
            <div className="text-sm text-gray-600">New Business</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
