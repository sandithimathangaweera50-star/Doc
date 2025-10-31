import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useConfirmation } from '../contexts/ConfirmationContext';
import { useNotifications } from '../contexts/NotificationContext';
import { zoneService, type Zone } from '../lib/zone.service';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Plus, Edit, Trash2, Users, FileText } from 'lucide-react';
import { PermissionGate } from '../components/PermissionGate';

export function Settings() {
  const { user } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadZones();
  }, []);

  const loadZones = async () => {
    try {
      const data = await zoneService.getZones();
      setZones(data);
    } catch (error) {
      console.error('Failed to load zones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateZone = async () => {
    if (!formData.name.trim()) return;

    setSubmitting(true);
    try {
      await zoneService.createZone(formData.name.trim(), formData.description.trim());
      setShowCreateModal(false);
      setFormData({ name: '', description: '' });
      loadZones();
    } catch (error) {
      console.error('Failed to create zone:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateZone = async () => {
    if (!editingZone || !formData.name.trim()) return;

    setSubmitting(true);
    try {
      await zoneService.updateZone(editingZone.id, formData.name.trim(), formData.description.trim());
      setEditingZone(null);
      setFormData({ name: '', description: '' });
      loadZones();
    } catch (error) {
      console.error('Failed to update zone:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    const confirmed = await confirm({
      title: 'Delete Zone',
      message: 'Are you sure you want to delete this zone? This action cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      await zoneService.deleteZone(zoneId);
      loadZones();
      showSuccess('Zone deleted successfully');
    } catch (error) {
      console.error('Failed to delete zone:', error);
      showError('Failed to delete zone. It may be in use by users or content.');
    }
  };

  const openEditModal = (zone: Zone) => {
    setEditingZone(zone);
    setFormData({ name: zone.name, description: zone.description || '' });
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingZone(null);
    setFormData({ name: '', description: '' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading zones...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Manage zones and system settings</p>
        </div>
        <PermissionGate permission="zones.manage">
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Zone
          </Button>
        </PermissionGate>
      </div>

      <div className="grid gap-6">
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Zone Management</h2>
            <p className="text-gray-600 mb-6">
              Zones control content access. Users can only see content assigned to zones they belong to.
            </p>

            {zones.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No zones created yet. Create your first zone to get started.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {zones.map((zone) => (
                  <div key={zone.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{zone.name}</h3>
                      <PermissionGate permission="zones.manage">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(zone)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteZone(zone.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </PermissionGate>
                    </div>
                    {zone.description && (
                      <p className="text-sm text-gray-600 mb-3">{zone.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        Users assigned
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        Content items
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Create Zone Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title="Create New Zone"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Zone Name *
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter zone name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter zone description (optional)"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button onClick={handleCreateZone} disabled={submitting || !formData.name.trim()}>
              {submitting ? 'Creating...' : 'Create Zone'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Zone Modal */}
      <Modal
        isOpen={!!editingZone}
        onClose={closeModals}
        title="Edit Zone"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Zone Name *
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter zone name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter zone description (optional)"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button onClick={handleUpdateZone} disabled={submitting || !formData.name.trim()}>
              {submitting ? 'Updating...' : 'Update Zone'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}