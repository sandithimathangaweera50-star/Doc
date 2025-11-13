import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { 
  ArrowLeft,
  Users, 
  Activity, 
  User,
  Calendar,
  Building2,
  MapPin,
  Plus,
  Edit,
  Trash2,
  UserPlus
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  TeamHierarchyView,
  ActivityLogWithHierarchy,
  UserProfileWithHierarchy,
  ORGANIZATIONAL_LEVEL_LABELS
} from '../../lib/hierarchy.types';

export function TeamDetails() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useNotifications();
  
  const teamId = searchParams.get('team');
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<TeamHierarchyView | null>(null);
  const [activities, setActivities] = useState<ActivityLogWithHierarchy[]>([]);
  const [members, setMembers] = useState<UserProfileWithHierarchy[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'activities' | 'members'>('overview');

  useEffect(() => {
    if (teamId) {
      loadTeamDetails();
    }
  }, [teamId]);

  const loadTeamDetails = async () => {
    if (!teamId) return;
    
    setLoading(true);
    try {
      const [teamsData, activitiesData, membersData] = await Promise.all([
        hierarchyService.getTeamHierarchy(),
        hierarchyService.getActivitiesWithHierarchy({ team_id: teamId }),
        hierarchyService.getUsersWithHierarchy({ team_id: teamId })
      ]);

      const teamData = teamsData.find(t => t.team_id === teamId);
      setTeam(teamData || null);
      setActivities(activitiesData);
      setMembers(membersData);
    } catch (error) {
      console.error('Error loading team details:', error);
      showError('Failed to load team details');
    }
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: 'default',
      pending: 'warning',
      approved: 'success',
      rejected: 'danger',
      active: 'success',
      inactive: 'default'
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

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<UserProfileWithHierarchy[]>([]);
  const [memberFormData, setMemberFormData] = useState({
    user_id: '',
    role: 'advisor' as 'advisor' | 'arsm' | 'leader'
  });

  const loadAvailableUsers = async () => {
    try {
      const usersData = await hierarchyService.getUsersWithHierarchy();
      // Filter out users who are already team members
      const memberIds = members.map(m => m.id);
      const available = usersData.filter(u => !memberIds.includes(u.id));
      setAvailableUsers(available);
    } catch (error) {
      console.error('Error loading available users:', error);
      showError('Failed to load available users');
    }
  };

  const handleAddMember = () => {
    loadAvailableUsers();
    setMemberFormData({ user_id: '', role: 'advisor' });
    setMemberModalOpen(true);
  };

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!memberFormData.user_id) {
      showError('Please select a user');
      return;
    }

    try {
      await hierarchyService.addTeamMember(teamId!, memberFormData.user_id, memberFormData.role);
      showSuccess('Team member added successfully');
      setMemberModalOpen(false);
      loadTeamDetails();
    } catch (error) {
      console.error('Error adding team member:', error);
      showError('Failed to add team member');
    }
  };

  const handleEditMember = (userId: string) => {
    // Navigate to user management to edit this member
    navigate(`/admin/users?action=edit&user=${userId}`);
  };

  const handleRemoveMember = async (memberId: string, userName: string) => {
    if (window.confirm(`Remove ${userName} from this team?`)) {
      try {
        await hierarchyService.removeTeamMember(teamId!, memberId);
        showSuccess(`${userName} removed from team`);
        loadTeamDetails(); // Reload data
      } catch (error) {
        console.error('Error removing team member:', error);
        showError('Failed to remove team member');
      }
    }
  };

  const handleAssignLeader = async (userId: string, userName: string) => {
    if (window.confirm(`Assign ${userName} as team leader?`)) {
      try {
        await hierarchyService.assignTeamLeader(teamId!, userId);
        showSuccess(`${userName} assigned as team leader`);
        loadTeamDetails();
      } catch (error) {
        console.error('Error assigning team leader:', error);
        showError('Failed to assign team leader');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="text-center py-12">
        <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 mb-4">Team not found.</p>
        <Button onClick={() => navigate('/hierarchy')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Hierarchy
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            onClick={() => navigate('/hierarchy')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{team.team_name}</h1>
            <p className="text-gray-600 mt-1">
              Team Details and Activities
            </p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handleAddMember}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add Member
          </Button>
          <Button variant="outline" onClick={() => navigate(`/hierarchy/teams?edit=${teamId}`)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Team
          </Button>
        </div>
      </div>

      {/* Team Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-600">{team.team_member_count}</div>
            <div className="text-sm text-gray-600">Team Members</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <Activity className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-600">{activities.length}</div>
            <div className="text-sm text-gray-600">Team Activities</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <Building2 className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-purple-600">{team.branch_name || 'No Branch'}</div>
            <div className="text-sm text-gray-600">Branch</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <User className="h-8 w-8 text-orange-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-orange-600">{team.team_leader_name || 'No Leader'}</div>
            <div className="text-sm text-gray-600">Team Leader</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('activities')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'activities'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Activities ({activities.length})
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'members'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Members ({members.length})
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Team Information */}
          <Card>
            <CardHeader>
              <CardTitle>Team Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Team Name</label>
                <p className="text-lg font-semibold">{team.team_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Description</label>
                <p className="text-gray-800">{team.team_description || 'No description available'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Team Leader</label>
                <p className="text-gray-800">{team.team_leader_name || 'Not assigned'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Branch</label>
                <div className="flex items-center">
                  <Building2 className="h-4 w-4 mr-2 text-gray-400" />
                  <span>{team.branch_name || 'No branch assigned'}</span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Zone</label>
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                  <span>{'No zone assigned'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activities */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Team Activities</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.slice(0, 5).length === 0 ? (
                <p className="text-gray-500 text-center py-4">No recent activities</p>
              ) : (
                <div className="space-y-3">
                  {activities.slice(0, 5).map((activity) => (
                    <div key={activity.id} className="border-l-4 border-blue-500 pl-4 py-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{activity.title}</h4>
                        {getCategoryBadge(activity.category)}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        by {activity.user_name} • {new Date(activity.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'activities' && (
        <Card>
          <CardHeader>
            <CardTitle>Team Activities</CardTitle>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No activities found for this team.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activities.map((activity) => (
                    <TableRow key={activity.id}>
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
                      <TableCell>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-2 text-gray-400" />
                          <div>
                            <div className="font-medium">{activity.user_name}</div>
                            <div className="text-xs text-gray-500">{activity.employee_code}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getCategoryBadge(activity.category)}</TableCell>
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
      )}

      {activeTab === 'members' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Team Members
              <Button size="sm" onClick={handleAddMember}>
                <Plus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No team members found.</p>
                <Button onClick={handleAddMember}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Member
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-2 text-gray-400" />
                          <div>
                            <div className="font-medium">{member.full_name}</div>
                            <div className="text-xs text-gray-500">{member.employee_code}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>
                        <Badge variant="info">
                          {ORGANIZATIONAL_LEVEL_LABELS[member.organizational_level]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={member.id === team?.team_leader_id ? 'success' : 'default'}>
                          {member.id === team?.team_leader_id ? 'Team Leader' : 'Member'}
                        </Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(member.status)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          {member.id !== team?.team_leader_id && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleAssignLeader(member.id || '', member.full_name || 'Unknown')}
                              title="Assign as Team Leader"
                            >
                              👑
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleEditMember(member.id)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleRemoveMember(member.id || '', member.full_name || 'Unknown')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Member Modal */}
      {memberModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold mb-4">Add Team Member</h2>
            
            <form onSubmit={handleAddMemberSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select User *
                </label>
                <select
                  value={memberFormData.user_id}
                  onChange={(e) => setMemberFormData({ ...memberFormData, user_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a user</option>
                  {availableUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.full_name} ({user.email}) - {ORGANIZATIONAL_LEVEL_LABELS[user.organizational_level]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  value={memberFormData.role}
                  onChange={(e) => setMemberFormData({ ...memberFormData, role: e.target.value as 'advisor' | 'arsm' | 'leader' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="advisor">Advisor</option>
                  <option value="arsm">ARSM</option>
                  <option value="leader">Leader</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setMemberModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Add Member
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
