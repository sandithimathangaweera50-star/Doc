import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { 
  Users, 
  Building2, 
  TrendingUp, 
  Activity,
  Eye
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  TeamHierarchyView,
  BranchHierarchyView,
  ActivityLogWithHierarchy,
  UserProfileWithHierarchy,
  OrganizationalLevel,
  ORGANIZATIONAL_LEVEL_LABELS,
  ORGANIZATIONAL_LEVELS
} from '../../lib/hierarchy.types';

interface DashboardStats {
  totalTeams: number;
  totalBranches: number;
  totalMembers: number;
  totalActivities: number;
}

export function HierarchyDashboard() {
  const { user } = useAuth();
  const { showError } = useNotifications();
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalTeams: 0,
    totalBranches: 0,
    totalMembers: 0,
    totalActivities: 0
  });
  
  const [teams, setTeams] = useState<TeamHierarchyView[]>([]);
  const [branches, setBranches] = useState<BranchHierarchyView[]>([]);
  const [recentActivities, setRecentActivities] = useState<ActivityLogWithHierarchy[]>([]);
  const [users, setUsers] = useState<UserProfileWithHierarchy[]>([]);
  
  const [selectedView, setSelectedView] = useState<'overview' | 'teams' | 'branches' | 'activities' | 'users'>('overview');
  const [filters] = useState({
    zone_id: '',
    branch_id: '',
    team_id: '',
    status: 'active' as 'active' | 'inactive'
  });

  const userLevel = (user as any)?.organizational_level as OrganizationalLevel || ORGANIZATIONAL_LEVELS.ADVISOR;

  useEffect(() => {
    loadDashboardData();
  }, [filters]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';

      // Load data using direct API calls
      const [teamsResponse, branchesResponse, activitiesResponse, usersResponse] = await Promise.all([
        fetch(`${API_BASE}/hierarchy/views/teams`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        }),
        fetch(`${API_BASE}/hierarchy/branches`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        }),
        fetch(`${API_BASE}/hierarchy/activities`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        }),
        fetch(`${API_BASE}/hierarchy/users`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        })
      ]);

      const teamsData = teamsResponse.ok ? (await teamsResponse.json()).data || [] : [];
      const branchesData = branchesResponse.ok ? (await branchesResponse.json()).data || [] : [];
      const activitiesData = activitiesResponse.ok ? (await activitiesResponse.json()).data || [] : [];
      const usersData = usersResponse.ok ? (await usersResponse.json()).data || [] : [];

      console.log('Dashboard API responses:', {
        teams: teamsData.length,
        branches: branchesData.length,
        activities: activitiesData.length,
        users: usersData.length
      });

      setTeams(teamsData);
      setBranches(branchesData);
      setRecentActivities(activitiesData.slice(0, 10)); // Latest 10 activities
      setUsers(usersData);

      // Calculate stats
      const totalMembers = usersData.length;
      const totalActivities = activitiesData.length;

      setStats({
        totalTeams: teamsData.length,
        totalBranches: branchesData.length,
        totalMembers,
        totalActivities
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      showError('Failed to load dashboard data');
    }
    setLoading(false);
  };

  const getLastWeekDate = () => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  };

  // Navigation functions for View Details buttons
  const handleViewTeamDetails = (teamId: string) => {
    // Navigate to team details page to show activities and members
    window.location.href = `/hierarchy/team-details?team=${teamId}`;
  };

  const handleViewBranchDetails = (branchId: string) => {
    // Navigate to branch management with specific branch selected
    window.location.href = `/hierarchy/branches?branch=${branchId}`;
  };

  const handleViewUserDetails = (userId: string) => {
    // Navigate to user management with specific user selected
    window.location.href = `/admin/users?user=${userId}`;
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: 'warning',
      approved: 'success',
      rejected: 'danger',
      active: 'success',
      inactive: 'default'
    } as const;

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Members</p>
                <p className="text-2xl font-bold">{stats.totalMembers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Teams</p>
                <p className="text-2xl font-bold">{stats.totalTeams}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Activity className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Activities</p>
                <p className="text-2xl font-bold">{stats.totalActivities}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Teams</p>
                <p className="text-2xl font-bold">{stats.totalTeams}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivities.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No recent activities</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentActivities.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell>{activity.user_name}</TableCell>
                    <TableCell className="max-w-xs truncate">{activity.title}</TableCell>
                    <TableCell>{activity.category}</TableCell>
                    <TableCell>{activity.team_name || 'N/A'}</TableCell>
                    <TableCell>{getStatusBadge(activity.status)}</TableCell>
                    <TableCell>{new Date(activity.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderTeams = () => (
    <Card>
      <CardHeader>
        <CardTitle>Team Hierarchy</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Team Name</TableHead>
              <TableHead>Team Leader</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Members</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teams.map((team) => (
              <TableRow key={team.team_id}>
                <TableCell className="font-medium">{team.team_name}</TableCell>
                <TableCell>{team.team_leader_name || 'Not assigned'}</TableCell>
                <TableCell>{team.branch_name || 'N/A'}</TableCell>
                <TableCell>{team.team_member_count}</TableCell>
                <TableCell>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => handleViewTeamDetails(team.team_id)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderBranches = () => (
    <Card>
      <CardHeader>
        <CardTitle>Branch Hierarchy</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Branch Name</TableHead>
              <TableHead>Branch Manager</TableHead>
              <TableHead>Zone</TableHead>
              <TableHead>Teams</TableHead>
              <TableHead>Total Members</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.map((branch) => (
              <TableRow key={branch.branch_id}>
                <TableCell className="font-medium">{branch.branch_name}</TableCell>
                <TableCell>{branch.branch_manager_name || 'Not assigned'}</TableCell>
                <TableCell>{branch.zone_name || 'N/A'}</TableCell>
                <TableCell>{branch.team_count}</TableCell>
                <TableCell>{branch.total_members}</TableCell>
                <TableCell>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => handleViewBranchDetails(branch.branch_id)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderUsers = () => (
    <Card>
      <CardHeader>
        <CardTitle>Organization Members</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Level</TableHead>
              <TableHead>Team</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.full_name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant="default">
                    {ORGANIZATIONAL_LEVEL_LABELS[user.organizational_level]}
                  </Badge>
                </TableCell>
                <TableCell>{user.team_name || 'N/A'}</TableCell>
                <TableCell>{user.branch_name || 'N/A'}</TableCell>
                <TableCell>{getStatusBadge(user.status)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Organizational Hierarchy</h1>
          <p className="text-gray-600 mt-2">
            Manage and view your organizational structure - {ORGANIZATIONAL_LEVEL_LABELS[userLevel]} Dashboard
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {[
          { key: 'overview', label: 'Overview', icon: TrendingUp },
          { key: 'teams', label: 'Teams', icon: Users },
          { key: 'branches', label: 'Branches', icon: Building2 },
          { key: 'users', label: 'Members', icon: Users }
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSelectedView(key as any)}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedView === key
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon className="h-4 w-4 mr-2" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {selectedView === 'overview' && renderOverview()}
      {selectedView === 'teams' && renderTeams()}
      {selectedView === 'branches' && renderBranches()}
      {selectedView === 'users' && renderUsers()}
    </div>
  );
}
