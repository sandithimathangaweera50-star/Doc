import { useState, useEffect } from 'react';
import { roleService, levelService, permissionService } from '../../lib/rbac.service';
import { RoleWithPermissions, RoleLevelWithPermissions, PermissionCategory, ApiResponse } from '../../lib/rbac.types';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { MobileSelect } from '../../components/ui/MobileSelect';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Plus, Edit, Trash2, Lock, Users, Shield, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import { useNotifications } from '../../contexts/NotificationContext';

export function RoleManagement() {
  const { hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [roles, setRoles] = useState<RoleWithPermissions[]>([]);
  const [levels, setLevels] = useState<RoleLevelWithPermissions[]>([]);
  const [permissionCategories, setPermissionCategories] = useState<PermissionCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleWithPermissions | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    level_id: '',
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const canManage = hasPermission('admin.manage') || hasPermission('roles.manage');
  const canCreate = hasPermission('admin.manage') || hasPermission('roles.create');
  const canDelete = hasPermission('admin.manage') || hasPermission('roles.delete');

  const loadData = async () => {
    setLoading(true);
    try {
      const [rolesData, levelsData, permissionsData] = await Promise.all([
        roleService.getRoles(),
        levelService.getLevels(),
        permissionService.getPermissions(),
      ]);

      setRoles(rolesData);
      setLevels(levelsData);
      
      // Group permissions by category
      const groupedPermissions: PermissionCategory[] = [];
      if (Array.isArray(permissionsData)) {
        const permissionsByCategory = permissionsData.reduce((acc: { [key: string]: any[] }, permission: any) => {
          const category = permission.category || 'Other';
          if (!acc[category]) {
            acc[category] = [];
          }
          acc[category].push(permission);
          return acc;
        }, {});

        Object.entries(permissionsByCategory).forEach(([categoryName, permissions]) => {
          groupedPermissions.push({
            name: categoryName,
            permissions: permissions
          });
        });
      }
      
      setPermissionCategories(groupedPermissions);
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: string[] = [];

    if (!formData.name.trim()) {
      newErrors.push('Role name is required');
    }

    // Check for duplicate role names
    const existingRole = roles.find(r => 
      r.name.toLowerCase() === formData.name.trim().toLowerCase() && 
      r.id !== editingRole?.id
    );
    if (existingRole) {
      newErrors.push(`Role with name "${formData.name}" already exists`);
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleOpenModal = async (role?: RoleWithPermissions) => {
    if (role) {
      setEditingRole(role);
      setFormData({
        name: role.name,
        description: role.description || '',
        level_id: role.level_id || '',
      });
      
      // Fetch the actual permissions for this role
      try {
        const rolePermissions = await roleService.getRolePermissions(role.id);
        setSelectedPermissions(rolePermissions.map(p => p.id));
      } catch (error) {
        console.error('Error loading role permissions:', error);
        setSelectedPermissions([]);
      }
    } else {
      setEditingRole(null);
      setFormData({ name: '', description: '', level_id: '' });
      setSelectedPermissions([]);
    }
    setErrors([]);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingRole(null);
    setFormData({ name: '', description: '', level_id: '' });
    setSelectedPermissions([]);
    setErrors([]);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    
    try {
      let response: ApiResponse;
      
      const roleData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        level_id: formData.level_id || null,
        is_system_role: false,
      };

      if (editingRole) {
        response = await roleService.updateRole(
          editingRole.id, 
          roleData, 
          selectedPermissions
        );
      } else {
        response = await roleService.createRole(roleData, selectedPermissions);
      }

      if (response.success) {
        handleCloseModal();
        loadData();
      } else {
        setErrors([response.error || 'An error occurred']);
      }
    } catch (error) {
      setErrors(['An unexpected error occurred']);
      console.error('Error saving role:', error);
    }
    
    setSubmitting(false);
  };

  const handleDelete = async (role: RoleWithPermissions) => {
    if (role.is_system_role) {
      showError('System roles cannot be deleted');
      return;
    }

    const userCount = role.user_count || 0;
    
    let confirmMessage = `Are you sure you want to delete the role "${role.name}"?`;
    if (userCount > 0) {
      confirmMessage += `\n\nThis role is assigned to ${userCount} user(s). Deleting it will remove this role from all users.`;
    }
    
    const confirmed = await confirm({
      title: 'Delete Role',
      message: confirmMessage,
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      const response = await roleService.deleteRole(role.id);
      if (response.success) {
        loadData();
        showSuccess('Role deleted successfully');
      } else {
        showError('Error deleting role: ' + response.error);
      }
    } catch (error) {
      showError('An unexpected error occurred while deleting the role');
      console.error('Error deleting role:', error);
    }
  };

  const togglePermission = (permId: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permId)
        ? prev.filter((id) => id !== permId)
        : [...prev, permId]
    );
  };

  const selectAllInCategory = (categoryPerms: any[]) => {
    const categoryPermIds = categoryPerms.map(p => p.id);
    const allSelected = categoryPermIds.every(id => selectedPermissions.includes(id));
    
    if (allSelected) {
      setSelectedPermissions(prev => prev.filter(id => !categoryPermIds.includes(id)));
    } else {
      setSelectedPermissions(prev => [
        ...prev.filter(id => !categoryPermIds.includes(id)),
        ...categoryPermIds
      ]);
    }
  };

  const getLevelBadgeColor = (levelNumber: number | undefined): 'default' | 'success' | 'warning' | 'danger' | 'info' => {
    if (!levelNumber) return 'default';
    switch (levelNumber) {
      case 1: return 'success';
      case 2: return 'warning';
      case 3: return 'danger';
      default: return 'info';
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Role Management</h1>
        <p className="text-gray-600 mt-2">
          Create and manage roles with specific permissions and access levels
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Lock className="h-6 w-6 text-blue-600" />
              <CardTitle>Roles</CardTitle>
            </div>
            {canCreate && (
              <Button onClick={() => handleOpenModal()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Role
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading roles...</p>
            </div>
          ) : roles.length === 0 ? (
            <div className="text-center py-12">
              <Lock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No roles found.</p>
              {canCreate && (
                <Button onClick={() => handleOpenModal()}>
                  Create your first role
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Access Level</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Users</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell className="text-gray-600 max-w-md">
                      {role.description ? (
                        <span className="truncate block">{role.description}</span>
                      ) : (
                        <span className="text-gray-400 italic">No description</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {role.role_level ? (
                        <Badge variant={getLevelBadgeColor(role.role_level)}>
                          Level {role.role_level}
                        </Badge>
                      ) : (
                        <span className="text-gray-400">No level</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Shield className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {role.permission_count || 0} permission{(role.permission_count || 0) !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {role.is_system_role ? (
                        <Badge variant="warning">System</Badge>
                      ) : (
                        <Badge variant="default">Custom</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {role.user_count || 0} user{(role.user_count || 0) !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex gap-2">
                          {role.role_level !== 999999 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenModal(role)}
                              title="Edit role"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && !role.is_system_role && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(role)}
                              title="Delete role"
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-blue-600" />
            <span>{editingRole ? 'Edit Role' : 'Create New Role'}</span>
          </div>
        }
        footer={
          <>
            <Button variant="outline" onClick={handleCloseModal} disabled={submitting}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={submitting}
              className="min-w-20"
            >
              {submitting ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                editingRole ? 'Update' : 'Create'
              )}
            </Button>
          </>
        }
        size="large"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              <div className="text-sm font-medium">Please fix the following errors:</div>
              <ul className="text-sm mt-1 space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}
          
          <Input
            type="text"
            label="Role Name"
            placeholder="Manager"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            disabled={submitting}
          />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              rows={2}
              placeholder="Describe this role and its responsibilities..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              disabled={submitting}
            />
          </div>
          
          <MobileSelect
            label="Access Level"
            options={[
              { value: '', label: 'No Level' },
              ...levels.map((level) => ({
                value: level.id,
                label: `Level ${level.level_number} - ${level.name}`,
              })),
            ]}
            value={formData.level_id}
            onChange={(value) =>
              setFormData({ ...formData, level_id: value })
            }
            disabled={submitting}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Permissions ({selectedPermissions.length} selected)
            </label>
            <div className="space-y-4 max-h-80 overflow-y-auto border border-gray-200 rounded-lg p-4">
              {(permissionCategories || []).map((category) => {
                const categoryPermIds = category.permissions.map(p => p.id);
                const allSelected = categoryPermIds.every(id => selectedPermissions.includes(id));
                const someSelected = categoryPermIds.some(id => selectedPermissions.includes(id));
                
                return (
                  <div key={category.name} className="border-b border-gray-100 pb-4 last:border-b-0">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900">{category.name}</h4>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => selectAllInCategory(category.permissions)}
                        disabled={submitting}
                        className="text-xs"
                      >
                        {allSelected ? (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Deselect All
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Select All
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {category.permissions.map((perm) => (
                        <label
                          key={perm.id}
                          className="flex items-start gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                        >
                          <input
                            type="checkbox"
                            className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            checked={selectedPermissions.includes(perm.id)}
                            onChange={() => togglePermission(perm.id)}
                            disabled={submitting}
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {perm.name}
                            </p>
                            {perm.description && (
                              <p className="text-xs text-gray-500 mt-1">
                                {perm.description}
                              </p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          {editingRole?.is_system_role && (
            <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded">
              <div className="text-sm">
                <strong>System Role:</strong> This is a system-defined role. Changes to permissions 
                may be overridden during system updates.
              </div>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
