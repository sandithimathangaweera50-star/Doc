import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { contentService, ContentCategory, ContentType } from '../../lib/content.service';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Settings,
  Tag,
  Folder,
  FileType,
  Save,
  X
} from 'lucide-react';

export function ContentManagement() {
  const { hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [activeTab, setActiveTab] = useState<'categories' | 'types'>('categories');
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Category management
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ContentCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });

  // Content type management  
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingType, setEditingType] = useState<ContentType | null>(null);
  const [typeForm, setTypeForm] = useState({ value: '', label: '', description: '', icon: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [categoriesData, contentTypesData] = await Promise.all([
        contentService.getCategories(),
        contentService.getContentTypes(),
      ]);
      
      setCategories(categoriesData);
      setContentTypes(contentTypesData);
    } catch (error) {
      console.error('Error loading management data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Category management functions
  const handleCreateCategory = () => {
    setCategoryForm({ name: '', description: '' });
    setEditingCategory(null);
    setShowCategoryModal(true);
  };

  const handleEditCategory = (category: ContentCategory) => {
    setCategoryForm({ name: category.name, description: category.description || '' });
    setEditingCategory(category);
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async () => {
    try {
      if (editingCategory) {
        await contentService.updateCategory(editingCategory.id, categoryForm.name, categoryForm.description);
      } else {
        await contentService.createCategory(categoryForm.name, categoryForm.description);
      }
      
      setShowCategoryModal(false);
      await loadData();
    } catch (error) {
      console.error('Error saving category:', error);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const confirmed = await confirm({
      title: 'Delete Category',
      message: 'Are you sure you want to delete this category?',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      await contentService.deleteCategory(id);
      await loadData();
      showSuccess('Category deleted successfully');
    } catch (error) {
      console.error('Error deleting category:', error);
      showError('Failed to delete category');
    }
  };

  // Content type management functions
  const handleCreateType = () => {
    setTypeForm({ value: '', label: '', description: '', icon: '' });
    setEditingType(null);
    setShowTypeModal(true);
  };

  const handleEditType = (type: ContentType) => {
    setTypeForm({ 
      value: type.value, 
      label: type.label, 
      description: type.description || '', 
      icon: type.icon || '' 
    });
    setEditingType(type);
    setShowTypeModal(true);
  };

  const handleSaveType = () => {
    // For now, this would just update the local state
    // In a real implementation, you'd save to database
    setShowTypeModal(false);
    // Reload data if this was saving to database
  };

  if (!hasPermission('content.manage')) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">You don't have permission to manage content settings.</p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Content Management</h2>
          <p className="text-gray-600 mt-1">
            Manage content categories and types for the content library
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('categories')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'categories'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Folder className="h-4 w-4 inline mr-2" />
            Categories
          </button>
          <button
            onClick={() => setActiveTab('types')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'types'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FileType className="h-4 w-4 inline mr-2" />
            Content Types
          </button>
        </nav>
      </div>

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">Content Categories</h3>
            <Button onClick={handleCreateCategory}>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>

          <div className="grid gap-4">
            {categories.map((category) => (
              <Card key={category.id}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Tag className="h-4 w-4 text-blue-600" />
                        <h4 className="font-medium text-gray-900">{category.name}</h4>
                      </div>
                      {category.description && (
                        <p className="text-sm text-gray-600">{category.description}</p>
                      )}
                      <div className="mt-2 text-xs text-gray-500">
                        Created: {new Date(category.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditCategory(category)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteCategory(category.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {categories.length === 0 && (
              <Card>
                <CardContent className="pt-12 pb-12 text-center">
                  <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No categories yet</h3>
                  <p className="text-gray-600 mb-4">
                    Create your first content category to organize your content.
                  </p>
                  <Button onClick={handleCreateCategory}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Category
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Content Types Tab */}
      {activeTab === 'types' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">Content Types</h3>
            <div className="text-sm text-gray-500">
              Content types are system-defined and cannot be modified
            </div>
          </div>

          <div className="grid gap-4">
            {contentTypes.map((type) => (
              <Card key={type.value}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <FileType className="h-4 w-4 text-green-600" />
                        <h4 className="font-medium text-gray-900">{type.label}</h4>
                        <Badge variant="default" className="text-xs">
                          {type.value}
                        </Badge>
                      </div>
                      {type.description && (
                        <p className="text-sm text-gray-600">{type.description}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Category Modal */}
      <Modal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category Name *
            </label>
            <Input
              value={categoryForm.name}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter category name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              value={categoryForm.description}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter category description"
            />
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowCategoryModal(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleSaveCategory}
              disabled={!categoryForm.name.trim()}
            >
              <Save className="h-4 w-4 mr-2" />
              {editingCategory ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Content Type Modal */}
      <Modal
        isOpen={showTypeModal}
        onClose={() => setShowTypeModal(false)}
        title={editingType ? 'Edit Content Type' : 'Create Content Type'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type Value *
            </label>
            <Input
              value={typeForm.value}
              onChange={(e) => setTypeForm(prev => ({ ...prev, value: e.target.value }))}
              placeholder="e.g., document, video"
              disabled={!!editingType}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Label *
            </label>
            <Input
              value={typeForm.label}
              onChange={(e) => setTypeForm(prev => ({ ...prev, label: e.target.value }))}
              placeholder="e.g., Document, Video"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <Input
              value={typeForm.description}
              onChange={(e) => setTypeForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter type description"
            />
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowTypeModal(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleSaveType}
              disabled={!typeForm.value.trim() || !typeForm.label.trim()}
            >
              <Save className="h-4 w-4 mr-2" />
              {editingType ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}