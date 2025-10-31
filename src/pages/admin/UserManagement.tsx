import React, { useState, useEffect } from 'react';
import { Table } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { MobileSelect } from '../../components/ui/MobileSelect';
import { Modal } from '../../components/ui/Modal';
import { Alert } from '../../components/ui/Alerts';
import { zoneService, type Zone, type UserWithZones } from '../../lib/zone.service';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import { useNotifications } from '../../contexts/NotificationContext';

interface User {
  id: string;
  email: string;
  full_name: string;
  level: number;
  level_name?: string;
  created_at: string;
  roles: string[] | string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  level_id?: string;
  role_level?: number;
  level_name?: string;
}

interface UserFormData {
  email: string;
  full_name: string;
  password: string;
  role: string; // Level is automatically determined by role
}

const API_BASE =
  (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
    ? 'https://lolc-api.deltadevelops.com/api'
    : 'http://localhost:3001/api');

export default function UserManagement() {
  const { isSuperAdmin, hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [userZones, setUserZones] = useState<UserWithZones[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedUserForZones, setSelectedUserForZones] = useState<UserWithZones | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    email: '',
    full_name: '',
    password: '',
    role: '' // Level is automatically determined by role
  });
  const [selectedZoneIds, setSelectedZoneIds] = useState<string[]>([]);
  const [alert, setAlert] = useState<{ type: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);

  const showAlert = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${API_BASE}/users`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        setUsers(result.data || result);
      } else {
        showAlert('error', 'Failed to fetch users');
      }
    } catch (error) {
      showAlert('error', 'Error fetching users: ' + error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await fetch(`${API_BASE}/roles`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        setRoles(result.data || result);
      } else {
        showAlert('error', 'Failed to fetch roles');
      }
    } catch (error) {
      showAlert('error', 'Error fetching roles: ' + error);
    }
  };

  const fetchZones = async () => {
    try {
      const zonesData = await zoneService.getZones();
      setZones(zonesData);
    } catch (error) {
      console.error('Error fetching zones:', error);
    }
  };

  const fetchUserZones = async () => {
    try {
      const userZonesData = await zoneService.getUsersWithZones();
      setUserZones(userZonesData);
    } catch (error) {
      console.error('Error fetching user zones:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchUsers(), fetchRoles(), fetchZones(), fetchUserZones()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const resetForm = () => {
    setFormData({
      email: '',
      full_name: '',
      password: '',
      role: '' // Level is automatically determined by role
    });
    setEditingUser(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if trying to assign Super Admin role
    const superAdminRole = roles.find(role => role.name === 'Super Admin');
    const isAssigningSupperAdmin = superAdminRole && formData.role === superAdminRole.id;
    
    // If creating new user or editing existing user to have Super Admin role
    if (isAssigningSupperAdmin && !editingUser) {
      // Check if Super Admin already exists
      const existingSuperAdmin = users.find(user => 
        Array.isArray(user.roles) 
          ? user.roles.includes('Super Admin')
          : user.roles === 'Super Admin'
      );
      
      if (existingSuperAdmin) {
        showAlert('error', 'Only one Super Admin user is allowed in the system.');
        return;
      }
    }
    
    // If editing existing user, prevent removing Super Admin role from the last Super Admin
    if (editingUser && !isAssigningSupperAdmin) {
      const userRoles = Array.isArray(editingUser.roles) ? editingUser.roles : [editingUser.roles];
      const wasSupperAdmin = userRoles.includes('Super Admin');
      
      if (wasSupperAdmin) {
        const superAdminCount = users.filter(user => 
          Array.isArray(user.roles) 
            ? user.roles.includes('Super Admin')
            : user.roles === 'Super Admin'
        ).length;
        
        if (superAdminCount <= 1) {
          showAlert('error', 'Cannot remove Super Admin role from the last Super Admin user.');
          return;
        }
      }
    }
    
    try {
      const url = editingUser 
        ? `${API_BASE}/users/${editingUser.id}`
        : `${API_BASE}/users`;
      
      const method = editingUser ? 'PUT' : 'POST';
      
      const body = editingUser 
        ? { ...formData, password: formData.password || undefined }
        : formData;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        showAlert('success', `User ${editingUser ? 'updated' : 'created'} successfully`);
        setShowModal(false);
        resetForm();
        fetchUsers();
      } else {
        const error = await response.text();
        showAlert('error', `Failed to ${editingUser ? 'update' : 'create'} user: ${error}`);
      }
    } catch (error) {
      showAlert('error', `Error ${editingUser ? 'updating' : 'creating'} user: ${error}`);
    }
  };

  const handleEdit = (user: User) => {
    try {
      setEditingUser(user);
      
      // Get the first role (since we now only support one role per user)
      const userRoleArray = Array.isArray(user.roles) ? user.roles : (user.roles ? [user.roles] : []);
      const firstRoleName = userRoleArray[0] || '';
      const firstRole = roles.find(r => r.name === firstRoleName);
      
      setFormData({
        email: user.email || '',
        full_name: user.full_name || '',
        password: '',
        role: firstRole ? firstRole.id : '' // Level is automatically determined by role
      });
      setShowModal(true);
    } catch (error) {
      console.error('Error setting up edit form:', error);
      showAlert('error', 'Error opening edit form');
    }
  };

  const handleDelete = async (userId: string) => {
    // Find the user being deleted
    const userToDelete = users.find(user => user.id === userId);
    if (!userToDelete) return;
    
    // Check if this user is a Super Admin
    const userRoles = Array.isArray(userToDelete.roles) ? userToDelete.roles : [userToDelete.roles];
    const isSupperAdmin = userRoles.includes('Super Admin');
    
    if (isSupperAdmin) {
      // Count total Super Admins
      const superAdminCount = users.filter(user => 
        Array.isArray(user.roles) 
          ? user.roles.includes('Super Admin')
          : user.roles === 'Super Admin'
      ).length;
      
      if (superAdminCount <= 1) {
        showAlert('error', 'Cannot delete the last Super Admin user. The system must have at least one Super Admin.');
        return;
      }
      
      const confirmed = await confirm({
        title: 'Delete Super Admin',
        message: 'Are you sure you want to delete this Super Admin user? This action cannot be undone.',
        variant: 'danger',
        confirmText: 'Delete',
        cancelText: 'Cancel'
      });

      if (!confirmed) {
        return;
      }
    } else {
      const confirmed = await confirm({
        title: 'Delete User',
        message: 'Are you sure you want to delete this user?',
        variant: 'danger',
        confirmText: 'Delete',
        cancelText: 'Cancel'
      });

      if (!confirmed) {
        return;
      }
    }

    try {
      const response = await fetch(`${API_BASE}/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        showAlert('success', 'User deleted successfully');
        fetchUsers();
      } else {
        const error = await response.text();
        showAlert('error', 'Failed to delete user: ' + error);
      }
    } catch (error) {
      showAlert('error', 'Error deleting user: ' + error);
    }
  };

  const handleRoleChange = (roleId: string) => {
    setFormData(prev => ({
      ...prev,
      role: roleId
      // Level is automatically determined by the selected role - no need to set it
    }));
  };

  const handleManageZones = (user: User) => {
    const userZoneData = userZones.find(uz => uz.id === user.id);
    if (userZoneData) {
      setSelectedUserForZones(userZoneData);
      setSelectedZoneIds(userZoneData.zones.map(z => z.id));
      setShowZoneModal(true);
    }
  };

  const handleZoneAssignment = async () => {
    if (!selectedUserForZones) return;

    try {
      await zoneService.assignUserToZones(selectedUserForZones.id, selectedZoneIds);
      showAlert('success', 'User zones updated successfully');
      setShowZoneModal(false);
      setSelectedUserForZones(null);
      setSelectedZoneIds([]);
      fetchUserZones();
    } catch (error) {
      showAlert('error', 'Failed to update user zones');
    }
  };

  const getUserZonesDisplay = (userId: string) => {
    const userZoneData = userZones.find(uz => uz.id === userId);
    if (!userZoneData || userZoneData.zones.length === 0) {
      return <span className="text-gray-500 text-xs">No zones</span>;
    }

    return (
      <div className="flex flex-wrap gap-1">
        {userZoneData.zones.slice(0, 2).map(zone => (
          <span key={zone.id} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
            {zone.name}
          </span>
        ))}
        {userZoneData.zones.length > 2 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
            +{userZoneData.zones.length - 2} more
          </span>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {alert && (
        <Alert 
          type={alert.type} 
          message={alert.message}
          closable
          onClose={() => setAlert(null)}
        />
      )}
      
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Button 
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Add User
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table>
          <thead>
            <tr className="border-b">
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Full Name</th>
              <th className="px-4 py-3 text-left">Level</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Zones</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(users) && users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3">{user.full_name}</td>
                <td className="px-4 py-3">
                  {(() => {
                    // Handle Super Admin special case
                    if (user.roles?.toString().includes('Super Admin')) {
                      return 'Super Admin Level';
                    }
                    // Handle regular levels
                    if (user.level_name && !user.level_name.includes('Super Admin')) {
                      return user.level_name;
                    } else if (user.level) {
                      return `Level ${user.level}`;
                    } else {
                      return 'N/A';
                    }
                  })()}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {Array.isArray(user.roles) && user.roles.length > 0 ? (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {user.roles[0]} {/* Show first role only since we now support single role */}
                      </span>
                    ) : user.roles && typeof user.roles === 'string' ? (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {user.roles}
                      </span>
                    ) : (
                      <span className="text-gray-500 text-xs">No role</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {getUserZonesDisplay(user.id)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {/* Always allow editing (with restrictions inside the modal) */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(user)}
                    >
                      Edit
                    </Button>
                    {/* Show zone management button if user has zones.manage permission */}
                    {hasPermission('zones.manage') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleManageZones(user)}
                        className="text-green-600 border-green-600 hover:bg-green-50"
                      >
                        Zones
                      </Button>
                    )}
                    {/* Never allow deletion of Super Admin users */}
                    {!user.roles?.toString().includes('Super Admin') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 border-red-600 hover:bg-red-50"
                        onClick={() => handleDelete(user.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingUser ? 'Edit User' : 'Add User'}
        size="large"
      >
        <form onSubmit={handleSubmit} className="space-y-4 max-h-96 overflow-y-auto">
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            required
          />
          
          <Input
            label="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
            required
          />
          
          <Input
            label={editingUser ? "New Password (leave blank to keep current)" : "Password"}
            type="password"
            value={formData.password}
            onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
            required={!editingUser}
          />
          
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Level</label>
            <div className="px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700">
              {(() => {
                if (!formData.role) {
                  return 'Select a role first';
                }
                const selectedRole = roles.find(role => role.id === formData.role);
                if (selectedRole) {
                  // For Super Admin, show special level display
                  if (selectedRole.name === 'Super Admin') {
                    return 'Super Admin Level';
                  }
                  // For other roles, show the level_name from role_levels table
                  else if (selectedRole.level_name && selectedRole.level_name !== selectedRole.name) {
                    return selectedRole.level_name;
                  }
                  // Fallback to level number
                  else if (selectedRole.role_level) {
                    return `Level ${selectedRole.role_level}`;
                  }
                }
                return 'Level not defined';
              })()}
            </div>
            <p className="text-xs text-gray-500">Level is automatically assigned based on the selected role</p>
          </div>

          <MobileSelect
            label="Role"
            value={formData.role}
            onChange={(value) => handleRoleChange(value)}
            options={[
              { value: '', label: 'Select Role' },
              ...roles.map(role => {
                const isSuperAdminRole = role.name === 'Super Admin';
                const canModifySuperAdmin = isSuperAdmin();
                const userHasSuperAdmin = editingUser && (
                  Array.isArray(editingUser.roles) 
                    ? editingUser.roles.includes('Super Admin')
                    : editingUser.roles === 'Super Admin'
                );
                
                return {
                  value: role.id,
                  label: `${role.name}${role.description ? ` - ${role.description}` : ''}${
                    isSuperAdminRole && !canModifySuperAdmin ? ' (Super Admin only)' : ''
                  }${
                    isSuperAdminRole && userHasSuperAdmin ? ' (Locked)' : ''
                  }`
                };
              }).filter(option => {
                // Filter out disabled options for dropdown
                const role = roles.find(r => r.id === option.value);
                if (!role) return true;
                const isSuperAdminRole = role.name === 'Super Admin';
                const canModifySuperAdmin = isSuperAdmin();
                const userHasSuperAdmin = editingUser && (
                  Array.isArray(editingUser.roles) 
                    ? editingUser.roles.includes('Super Admin')
                    : editingUser.roles === 'Super Admin'
                );
                
                // Hide Super Admin role option if user can't assign it and it's not already selected
                if (isSuperAdminRole && !canModifySuperAdmin && !userHasSuperAdmin) {
                  return false;
                }
                return true;
              })
            ]}
          />

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              {editingUser ? 'Update' : 'Create'} User
            </Button>
          </div>
        </form>
      </Modal>

      {/* Zone Assignment Modal */}
      <Modal
        isOpen={showZoneModal}
        onClose={() => {
          setShowZoneModal(false);
          setSelectedUserForZones(null);
          setSelectedZoneIds([]);
        }}
        title={`Manage Zones for ${selectedUserForZones?.full_name || selectedUserForZones?.email}`}
        size="large"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Select the zones this user should have access to. Users can only see content assigned to their zones.
          </p>

          <div className="border border-gray-200 rounded-lg p-4 max-h-60 overflow-y-auto">
            <div className="space-y-3">
              {zones.map((zone) => (
                <label key={zone.id} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedZoneIds.includes(zone.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedZoneIds(prev => [...prev, zone.id]);
                      } else {
                        setSelectedZoneIds(prev => prev.filter(id => id !== zone.id));
                      }
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <div className="font-medium text-gray-900">{zone.name}</div>
                    {zone.description && (
                      <div className="text-sm text-gray-600">{zone.description}</div>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowZoneModal(false);
                setSelectedUserForZones(null);
                setSelectedZoneIds([]);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleZoneAssignment} className="bg-blue-600 hover:bg-blue-700">
              Update Zones
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
