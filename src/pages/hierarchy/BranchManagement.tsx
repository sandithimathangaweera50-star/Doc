import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { MobileSelect } from '../../components/ui/MobileSelect';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Building2, 
  MapPin,
  Eye
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import hierarchyService from '../../lib/hierarchy.service';
import {
  Branch,
  Zone,
  BranchHierarchyView
} from '../../lib/hierarchy.types';

export function BranchManagement() {
  const { user } = useAuth();
  const { showSuccess, showError } = useNotifications();
  const { confirm } = useConfirmation();
  
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<BranchHierarchyView[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    zone_id: ''
  });
  
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';

      // Load branches and zones using direct API calls
      const [branchesResponse, zonesResponse] = await Promise.all([
        fetch(`${API_BASE}/hierarchy/branches`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        }),
        fetch(`${API_BASE}/zones`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
        })
      ]);

      const branchesData = branchesResponse.ok ? (await branchesResponse.json()).data || [] : [];
      const zonesData = zonesResponse.ok ? (await zonesResponse.json()).data || [] : [];

      console.log('Branch Management loaded:', { branches: branchesData.length, zones: zonesData.length });

      setBranches(branchesData);
      setZones(zonesData);
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load branch data');
    }
    setLoading(false);
  };

  const handleOpenModal = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      setFormData({
        name: branch.name,
        code: branch.code || '',
        address: branch.address || '',
        zone_id: branch.zone_id || ''
      });
    } else {
      setEditingBranch(null);
      setFormData({
        name: '',
        code: '',
        address: '',
        zone_id: ''
      });
    }
    setErrors([]);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingBranch(null);
    setFormData({
      name: '',
      code: '',
      address: '',
      zone_id: ''
    });
    setErrors([]);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setErrors(['Branch name is required']);
      return;
    }

    if (!formData.zone_id) {
      setErrors(['Zone selection is required']);
      return;
    }

    setSubmitting(true);
    
    try {
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';

      const url = editingBranch 
        ? `${API_BASE}/hierarchy/branches/${editingBranch.id}`
        : `${API_BASE}/hierarchy/branches`;
      
      const method = editingBranch ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        showSuccess(`Branch ${editingBranch ? 'updated' : 'created'} successfully`);
        handleCloseModal();
        loadData();
      } else {
        const errorData = await response.json();
        setErrors([errorData.error || 'An error occurred']);
      }
    } catch (error) {
      setErrors(['An unexpected error occurred']);
      console.error('Error saving branch:', error);
    }
    
    setSubmitting(false);
  };

  const handleDeleteBranch = async (branch: BranchHierarchyView) => {
    const confirmed = await confirm({
      title: 'Delete Branch',
      message: `Are you sure you want to delete the branch "${branch.branch_name}"? This action cannot be undone.`,
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) return;

    try {
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';

      const response = await fetch(`${API_BASE}/hierarchy/branches/${branch.branch_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        showSuccess('Branch deleted successfully');
        loadData();
      } else {
        const errorData = await response.json();
        showError('Error deleting branch: ' + (errorData.error || 'Unknown error'));
      }
    } catch (error) {
      showError('An unexpected error occurred while deleting the branch');
      console.error('Error deleting branch:', error);
    }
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
          <h1 className="text-3xl font-bold text-gray-900">Branch Management</h1>
          <p className="text-gray-600 mt-2">
            Manage branches in your organization
          </p>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Branch
        </Button>
      </div>

      {/* Branches List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Building2 className="h-5 w-5 mr-2" />
            Branches Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {branches.length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No branches found.</p>
              <Button onClick={() => handleOpenModal()}>
                Create your first branch
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Zone</TableHead>
                  <TableHead>Teams</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branches.map((branch) => (
                  <TableRow key={branch.branch_id}>
                    <TableCell className="font-medium">
                      <div>
                        <div className="font-medium">{(branch as any).branch_name || (branch as any).name || 'Unnamed Branch'}</div>
                        {((branch as any).branch_address || (branch as any).address) && (
                          <div className="text-sm text-gray-500 flex items-center mt-1">
                            <MapPin className="h-3 w-3 mr-1" />
                            {(branch as any).branch_address || (branch as any).address}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {((branch as any).branch_code || (branch as any).code) ? (
                        <Badge variant="default">{(branch as any).branch_code || (branch as any).code}</Badge>
                      ) : (
                        <span className="text-gray-400">No code</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {branch.zone_name ? (
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1 text-gray-400" />
                          {branch.zone_name}
                        </div>
                      ) : (
                        <Badge variant="default">No zone</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">
                        {(branch as any).team_count || 0} teams
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="success">
                        {(branch as any).member_count || 0} members
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenModal(branch as any)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteBranch(branch)}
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

      {/* Add/Edit Branch Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={editingBranch ? 'Edit Branch' : 'Add New Branch'}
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
              Branch Name *
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter branch name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch Code
            </label>
            <Input
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="Enter branch code (e.g., BR001)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Enter branch address"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Zone
            </label>
            <select
              value={formData.zone_id}
              onChange={(e) => setFormData({ ...formData, zone_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No zone</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingBranch ? 'Update Branch' : 'Create Branch'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
