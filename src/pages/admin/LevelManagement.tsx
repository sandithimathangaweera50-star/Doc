import { useState, useEffect } from 'react';
import { levelService } from '../../lib/rbac.service';
import { RoleLevelWithPermissions, ApiResponse } from '../../lib/rbac.types';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Plus, Edit, Trash2, Layers, Users, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import { useNotifications } from '../../contexts/NotificationContext';

export function LevelManagement() {
  const { hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [levels, setLevels] = useState<RoleLevelWithPermissions[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<RoleLevelWithPermissions | null>(null);
  const [formData, setFormData] = useState({
    level_number: '',
    name: '',
    description: '',
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const canManage = hasPermission('admin.manage');

  const loadLevels = async () => {
    setLoading(true);
    try {
      const data = await levelService.getLevels(true);
      setLevels(data);
    } catch (error) {
      console.error('Error loading levels:', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLevels();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: string[] = [];

    if (!formData.level_number || parseInt(formData.level_number) < 1) {
      newErrors.push('Level number must be a positive integer');
    }

    if (!formData.name.trim()) {
      newErrors.push('Level name is required');
    }

    // Check for duplicate level numbers
    const levelNumber = parseInt(formData.level_number);
    const existingLevel = levels.find(l => 
      l.level_number === levelNumber && l.id !== editingLevel?.id
    );
    if (existingLevel) {
      newErrors.push(`Level ${levelNumber} already exists`);
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleOpenModal = (level?: RoleLevelWithPermissions) => {
    if (level) {
      setEditingLevel(level);
      setFormData({
        level_number: level.level_number.toString(),
        name: level.name,
        description: level.description || '',
      });
    } else {
      setEditingLevel(null);
      setFormData({ level_number: '', name: '', description: '' });
    }
    setErrors([]);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingLevel(null);
    setFormData({ level_number: '', name: '', description: '' });
    setErrors([]);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    
    try {
      let response: ApiResponse;
      
      if (editingLevel) {
        response = await levelService.updateLevel(editingLevel.id, {
          level_number: parseInt(formData.level_number),
          name: formData.name.trim(),
          description: formData.description.trim() || null,
        });
      } else {
        response = await levelService.createLevel({
          level_number: parseInt(formData.level_number),
          name: formData.name.trim(),
          description: formData.description.trim() || null,
        });
      }

      if (response.success) {
        handleCloseModal();
        loadLevels();
      } else {
        setErrors([response.error || 'An error occurred']);
      }
    } catch (error) {
      setErrors(['An unexpected error occurred']);
      console.error('Error saving level:', error);
    }
    
    setSubmitting(false);
  };

  const handleDelete = async (level: RoleLevelWithPermissions) => {
    const roleCount = level.role_count || 0;
    
    let confirmMessage = `Are you sure you want to delete Level ${level.level_number} (${level.name})?`;
    if (roleCount > 0) {
      confirmMessage += `\n\nThis will affect ${roleCount} role(s) associated with this level.`;
    }
    
    const confirmed = await confirm({
      title: 'Delete Level',
      message: confirmMessage,
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      const response = await levelService.deleteLevel(level.id);
      if (response.success) {
        loadLevels();
        showSuccess('Level deleted successfully');
      } else {
        showError('Error deleting level: ' + response.error);
      }
    } catch (error) {
      showError('An unexpected error occurred while deleting the level');
      console.error('Error deleting level:', error);
    }
  };

  const getRoleCount = (level: RoleLevelWithPermissions): number => {
    return level.role_count || 0;
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Level Management</h1>
        <p className="text-gray-600 mt-2">
          Manage hierarchical access levels in your system. Higher levels inherit permissions from lower levels.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Layers className="h-6 w-6 text-blue-600" />
              <CardTitle>Access Levels</CardTitle>
            </div>
            {canManage && (
              <Button onClick={() => handleOpenModal()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Level
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading levels...</p>
            </div>
          ) : levels.length === 0 ? (
            <div className="text-center py-12">
              <Layers className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No levels found.</p>
              {canManage && (
                <Button onClick={() => handleOpenModal()}>
                  Create your first level
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Level</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Created</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {levels.map((level) => (
                  <TableRow key={level.id}>
                    <TableCell>
                      <Badge variant="info" className="font-mono">
                        Level {level.level_number}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{level.name}</TableCell>
                    <TableCell className="text-gray-600 max-w-md">
                      {level.description ? (
                        <span className="truncate block">{level.description}</span>
                      ) : (
                        <span className="text-gray-400 italic">No description</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {getRoleCount(level)} role{getRoleCount(level) !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {new Date(level.created_at).toLocaleDateString()}
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenModal(level)}
                            title="Edit level"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(level)}
                            title="Delete level"
                            disabled={getRoleCount(level) > 0}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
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
            <span>{editingLevel ? 'Edit Level' : 'Create New Level'}</span>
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
                editingLevel ? 'Update' : 'Create'
              )}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            type="number"
            label="Level Number"
            placeholder="1"
            value={formData.level_number}
            onChange={(e) =>
              setFormData({ ...formData, level_number: e.target.value })
            }
            required
            min="1"
            disabled={submitting}
          />
          
          <Input
            type="text"
            label="Level Name"
            placeholder="Basic Access"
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
              rows={3}
              placeholder="Describe this access level and what permissions it grants..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              disabled={submitting}
            />
          </div>
          
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded">
            <div className="text-sm">
              <strong>Level Hierarchy:</strong> Users with higher levels automatically inherit 
              permissions from all lower levels. For example, Level 3 users have access to 
              Level 1, 2, and 3 content.
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
