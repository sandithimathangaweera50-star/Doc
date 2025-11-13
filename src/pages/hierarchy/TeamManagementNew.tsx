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
  Building2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  TeamHierarchyView,
  Branch
} from '../../lib/hierarchy.types';

export function TeamManagement() {
  const { user } = useAuth();
  const { showSuccess, showError } = useNotifications();
  
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<TeamHierarchyView[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamHierarchyView | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    branch_id: ''
  });
  
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [teamsData, branchesData] = await Promise.all([
        hierarchyService.getTeamHierarchy(),
        hierarchyService.getBranches()
      ]);

      setTeams(teamsData);
      setBranches(branchesData);
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load team data');
    }
    setLoading(false);
  };

  const handleOpenModal = (team?: TeamHierarchyView) => {
    if (team) {
      setEditingTeam(team);
      setFormData({
        name: team.team_name,
        description: team.team_description || '',
        branch_id: team.branch_id || ''
      });
    } else {
      setEditingTeam(null);
      setFormData({
        name: '',
        description: '',
        branch_id: ''
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingTeam(null);
    setFormData({
      name: '',
      description: '',
      branch_id: ''
    });
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      showError('Team name is required');
      return;
    }

    setSubmitting(true);
    
    try {
      const teamData = {
        name: formData.name,
        description: formData.description,
        branch_id: formData.branch_id || undefined,
        status: 'active' as const
      };

      if (editingTeam) {
        await hierarchyService.updateTeam(editingTeam.team_id, teamData);
        showSuccess('Team updated successfully');
      } else {
        await hierarchyService.createTeam(teamData);
        showSuccess('Team created successfully');
      }
      
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error saving team:', error);
      showError('Failed to save team');
    }
    setSubmitting(false);
  };

  const handleDelete = async (team: TeamHierarchyView) => {
    if (window.confirm(`Are you sure you want to delete "${team.team_name}"? This action cannot be undone.`)) {
      try {
        await hierarchyService.deleteTeam(team.team_id);
        showSuccess('Team deleted successfully');
        loadData();
      } catch (error) {
        console.error('Error deleting team:', error);
        showError('Failed to delete team');
      }
    }
  };

  const handleViewDetails = (team: TeamHierarchyView) => {
    window.location.href = `/hierarchy/team-details?team=${team.team_id}`;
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-2">
            Manage teams, members, and assignments
          </p>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Team
        </Button>
      </div>

      {/* Teams List */}
      <Card>
        <CardHeader>
          <CardTitle>Teams ({teams.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {teams.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No teams found.</p>
              <Button onClick={() => handleOpenModal()}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Team
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Leader</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teams.map((team) => (
                  <TableRow key={team.team_id}>
                    <TableCell className="font-medium">{team.team_name}</TableCell>
                    <TableCell>
                      <div className="max-w-xs truncate">
                        {team.team_description || 'No description'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {team.branch_name ? (
                        <div className="flex items-center">
                          <Building2 className="h-4 w-4 mr-1 text-gray-400" />
                          {team.branch_name}
                        </div>
                      ) : (
                        <Badge variant="default">No branch</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">
                        {team.team_member_count} members
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {team.team_leader_name || 'No leader assigned'}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleViewDetails(team)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleOpenModal(team)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDelete(team)}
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

      {/* Add/Edit Team Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold mb-4">
              {editingTeam ? 'Edit Team' : 'Add New Team'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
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
                  Branch
                </label>
                <select
                  value={formData.branch_id}
                  onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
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
          </div>
        </div>
      )}
    </div>
  );
}
