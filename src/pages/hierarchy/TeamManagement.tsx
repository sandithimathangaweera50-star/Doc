import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Eye,
  Building2,
  MapPin
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  Team,
  Branch,
  UserProfileWithHierarchy,
  TeamHierarchyView,
  ORGANIZATIONAL_LEVEL_LABELS
} from '../../lib/hierarchy.types';

export function TeamManagement() {
  const { user, hasPermission } = useAuth();
  const { showSuccess, showError } = useNotifications();
  const { confirm } = useConfirmation();
  
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<TeamHierarchyView[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [users, setUsers] = useState<UserProfileWithHierarchy[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<TeamHierarchyView | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    team_leader_id: '',
    branch_id: ''
  });
  
  const [memberFormData, setMemberFormData] = useState({
    user_id: '',
    role: 'advisor' as 'advisor' | 'arsm' | 'assistant'
  });
  
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const canManage = hasPermission('hierarchy.manage_teams');
  const canView = hasPermission('hierarchy.view_branch_teams') || hasPermission('hierarchy.view_own_team');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [teamsData, branchesData, usersData] = await Promise.all([
        hierarchyService.getTeamHierarchy(),
        hierarchyService.getBranches(),
        hierarchyService.getUsersWithHierarchy()
      ]);

      setTeams(teamsData);
      setBranches(branchesData);
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load team data');
    }
    setLoading(false);
  };

  const loadTeamMembers = async (teamId: string) => {
    try {
      const members = await hierarchyService.getTeamMembers(teamId);
      setTeamMembers(members);
    } catch (error) {
      console.error('Error loading team members:', error);
      showError('Failed to load team members');
    }
  };

  const handleOpenModal = (team?: Team) => {
    if (team) {
      setEditingTeam(team);
      setFormData({
        name: team.name,
        description: team.description || '',
        team_leader_id: team.team_leader_id || '',
        branch_id: team.branch_id || ''
      });
    } else {
      setEditingTeam(null);
      setFormData({
        name: '',
        description: '',
        team_leader_id: '',
        branch_id: ''
      });
    }
    setErrors([]);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingTeam(null);
    setFormData({
      name: '',
      description: '',
      team_leader_id: '',
      branch_id: ''
    });
    setErrors([]);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setErrors(['Team name is required']);
      return;
    }

    setSubmitting(true);
    
    try {
      let response;
      
      if (editingTeam) {
        response = await hierarchyService.updateTeam(editingTeam.id, formData);
      } else {
        response = await hierarchyService.createTeam(formData);
      }

      if (response.success) {
        showSuccess(`Team ${editingTeam ? 'updated' : 'created'} successfully`);
        handleCloseModal();
        loadData();
      } else {
        setErrors([response.error || 'An error occurred']);
      }
    } catch (error) {
      setErrors(['An unexpected error occurred']);
      console.error('Error saving team:', error);
    }
    
    setSubmitting(false);
  };

  const handleDeleteTeam = async (team: TeamHierarchyView) => {
    const confirmed = await confirm({
      title: 'Delete Team',
      message: `Are you sure you want to delete the team "${team.team_name}"? This action cannot be undone.`,
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) return;

    try {
      const response = await hierarchyService.deleteTeam(team.team_id);
      if (response.success) {
        showSuccess('Team deleted successfully');
        loadData();
      } else {
        showError('Error deleting team: ' + response.error);
      }
    } catch (error) {
      showError('An unexpected error occurred while deleting the team');
      console.error('Error deleting team:', error);
    }
  };

  const handleViewTeam = async (team: TeamHierarchyView) => {
    setSelectedTeam(team);
    await loadTeamMembers(team.team_id);
  };

  const handleAddMember = async () => {
    if (!memberFormData.user_id || !selectedTeam) {
      setErrors(['Please select a user']);
      return;
    }

    try {
      const response = await hierarchyService.addTeamMember(
        selectedTeam.team_id,
        memberFormData.user_id,
        memberFormData.role
      );

      if (response.success) {
        showSuccess('Team member added successfully');
        setMemberModalOpen(false);
        setMemberFormData({ user_id: '', role: 'advisor' });
        await loadTeamMembers(selectedTeam.team_id);
      } else {
        showError('Failed to add team member');
      }
    } catch (error) {
      showError('Error adding team member');
    }
  };

  const handleRemoveMember = async (userId: string, userName: string) => {
    if (!selectedTeam) return;

    const confirmed = await confirm({
      title: 'Remove Team Member',
      message: `Are you sure you want to remove ${userName} from the team?`,
      variant: 'danger',
      confirmText: 'Remove',
      cancelText: 'Cancel'
    });

    if (!confirmed) return;

    try {
      const response = await hierarchyService.removeTeamMember(selectedTeam.team_id, userId);
      if (response.success) {
        showSuccess('Team member removed successfully');
        await loadTeamMembers(selectedTeam.team_id);
      } else {
        showError('Failed to remove team member');
      }
    } catch (error) {
      showError('Error removing team member');
    }
  };

  const getAvailableUsers = () => {
    const currentMemberIds = teamMembers.map(m => m.user_id);
    return users.filter(user => 
      !currentMemberIds.includes(user.id) && 
      user.status === 'active' &&
      ['advisor', 'arsm'].includes(user.organizational_level)
    );
  };

  const getAvailableTeamLeaders = () => {
    return users.filter(user => 
      user.status === 'active' &&
      ['team_leader', 'arsm'].includes(user.organizational_level)
    );
  };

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
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-2">
            Manage teams and team members in your organization
          </p>
        </div>
        {canManage && (
          <Button onClick={() => handleOpenModal()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Team
          </Button>
        )}
      </div>

      {/* Teams List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Teams Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {teams.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No teams found.</p>
              {canManage && (
                <Button onClick={() => handleOpenModal()}>
                  Create your first team
                </Button>
              )}
            </div>
          ) : (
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
                    <TableCell>
                      {team.team_leader_name ? (
                        <div>
                          <div className="font-medium">{team.team_leader_name}</div>
                          <div className="text-sm text-gray-500">{team.team_leader_email}</div>
                        </div>
                      ) : (
                        <Badge variant="outline">Not assigned</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {team.branch_name ? (
                        <div className="flex items-center">
                          <Building2 className="h-4 w-4 mr-1 text-gray-400" />
                          {team.branch_name}
                        </div>
                      ) : (
                        <Badge variant="outline">No branch</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {team.team_member_count} members
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewTeam(team)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenModal(team as any)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteTeam(team)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Team Details Modal */}
      {selectedTeam && (
        <Modal
          isOpen={!!selectedTeam}
          onClose={() => setSelectedTeam(null)}
          title={`Team: ${selectedTeam.team_name}`}
          size="lg"
        >
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Team Leader</label>
                <p className="text-sm text-gray-900">{selectedTeam.team_leader_name || 'Not assigned'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Branch</label>
                <p className="text-sm text-gray-900">{selectedTeam.branch_name || 'No branch'}</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium">Team Members</h3>
                {canManage && (
                  <Button
                    size="sm"
                    onClick={() => setMemberModalOpen(true)}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Member
                  </Button>
                )}
              </div>

              {teamMembers.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No team members</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Joined</TableHead>
                      {canManage && <TableHead>Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>{member.full_name}</TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {ORGANIZATIONAL_LEVEL_LABELS[member.role as keyof typeof ORGANIZATIONAL_LEVEL_LABELS]}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(member.joined_at).toLocaleDateString()}</TableCell>
                        {canManage && (
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRemoveMember(member.user_id, member.full_name)}
                            >
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Add/Edit Team Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={editingTeam ? 'Edit Team' : 'Add New Team'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <ul className="text-sm text-red-600 space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Team Name *
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter team name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter team description"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Team Leader
            </label>
            <MobileSelect
              value={formData.team_leader_id}
              onValueChange={(value) => setFormData({ ...formData, team_leader_id: value })}
              placeholder="Select team leader"
            >
              <option value="">No team leader</option>
              {getAvailableTeamLeaders().map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name} ({user.email})
                </option>
              ))}
            </MobileSelect>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch
            </label>
            <MobileSelect
              value={formData.branch_id}
              onValueChange={(value) => setFormData({ ...formData, branch_id: value })}
              placeholder="Select branch"
            >
              <option value="">No branch</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </MobileSelect>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal
        isOpen={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title="Add Team Member"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select User
            </label>
            <MobileSelect
              value={memberFormData.user_id}
              onValueChange={(value) => setMemberFormData({ ...memberFormData, user_id: value })}
              placeholder="Select user to add"
            >
              {getAvailableUsers().map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name} ({user.email}) - {ORGANIZATIONAL_LEVEL_LABELS[user.organizational_level]}
                </option>
              ))}
            </MobileSelect>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role in Team
            </label>
            <MobileSelect
              value={memberFormData.role}
              onValueChange={(value) => setMemberFormData({ ...memberFormData, role: value as any })}
            >
              <option value="advisor">Advisor</option>
              <option value="arsm">ARSM</option>
              <option value="assistant">Assistant</option>
            </MobileSelect>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setMemberModalOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleAddMember}>
              Add Member
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
