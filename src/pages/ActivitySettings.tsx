/**
 * Activity Settings Page
 * Manage activity categories and sub-tasks
 */

import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useConfirmation } from '../contexts/ConfirmationContext';
import { useNotifications } from '../contexts/NotificationContext';
import { Plus, Edit2, Trash2, Save, X, Settings } from 'lucide-react';

interface ActivityCategory {
  id: string;
  name: string;
  description: string;
  created_at?: string;
  updated_at?: string;
}

interface SubTask {
  id: string;
  category_id: string;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export const ActivitySettings: React.FC = () => {
  const { hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [categories, setCategories] = useState<ActivityCategory[]>([]);
  const [subTasks, setSubTasks] = useState<SubTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'subtasks'>('categories');
  
  // Category form state
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ActivityCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });

  // SubTask form state
  const [showSubTaskForm, setShowSubTaskForm] = useState(false);
  const [editingSubTask, setEditingSubTask] = useState<SubTask | null>(null);
  const [subTaskForm, setSubTaskForm] = useState({ category_id: '', name: '', description: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const [categoriesRes, subTasksRes] = await Promise.all([
        fetch(`${API_BASE}/activity-categories`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
          }
        }),
        fetch(`${API_BASE}/activity-subtasks`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
          }
        })
      ]);

      if (categoriesRes.ok) {
        const catData = await categoriesRes.json();
        setCategories(catData.data || []);
      }

      if (subTasksRes.ok) {
        const subData = await subTasksRes.json();
        setSubTasks(subData.data || []);
      }
    } catch (error) {
      console.error('Error loading activity settings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Category management
  const handleCreateCategory = () => {
    setCategoryForm({ name: '', description: '' });
    setEditingCategory(null);
    setShowCategoryForm(true);
  };

  const handleEditCategory = (category: ActivityCategory) => {
    setCategoryForm({ name: category.name, description: category.description });
    setEditingCategory(category);
    setShowCategoryForm(true);
  };

  const handleSaveCategory = async () => {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const url = editingCategory
        ? `${API_BASE}/activity-categories/${editingCategory.id}`
        : `${API_BASE}/activity-categories`;
      
      const response = await fetch(url, {
        method: editingCategory ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(categoryForm)
      });

      if (response.ok) {
        setShowCategoryForm(false);
        await loadData();
        showSuccess('Category saved successfully');
      } else {
        showError('Failed to save category');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      showError('Failed to save category');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const confirmed = await confirm({
      title: 'Delete Category',
      message: 'Are you sure you want to delete this category? All associated sub-tasks will also be deleted.',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activity-categories/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        await loadData();
        showSuccess('Category deleted successfully');
      } else {
        showError('Failed to delete category');
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      showError('Failed to delete category');
    }
  };

  // SubTask management
  const handleCreateSubTask = () => {
    setSubTaskForm({ category_id: '', name: '', description: '' });
    setEditingSubTask(null);
    setShowSubTaskForm(true);
  };

  const handleEditSubTask = (subTask: SubTask) => {
    setSubTaskForm({
      category_id: subTask.category_id,
      name: subTask.name,
      description: subTask.description || ''
    });
    setEditingSubTask(subTask);
    setShowSubTaskForm(true);
  };

  const handleSaveSubTask = async () => {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const url = editingSubTask
        ? `${API_BASE}/activity-subtasks/${editingSubTask.id}`
        : `${API_BASE}/activity-subtasks`;
      
      const response = await fetch(url, {
        method: editingSubTask ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(subTaskForm)
      });

      if (response.ok) {
        setShowSubTaskForm(false);
        await loadData();
        showSuccess('Sub-task saved successfully');
      } else {
        showError('Failed to save sub-task');
      }
    } catch (error) {
      console.error('Error saving sub-task:', error);
      showError('Failed to save sub-task');
    }
  };

  const handleDeleteSubTask = async (id: string) => {
    const confirmed = await confirm({
      title: 'Delete Sub-task',
      message: 'Are you sure you want to delete this sub-task?',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activity-subtasks/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        await loadData();
        showSuccess('Sub-task deleted successfully');
      } else {
        showError('Failed to delete sub-task');
      }
    } catch (error) {
      console.error('Error deleting sub-task:', error);
      showError('Failed to delete sub-task');
    }
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || 'Unknown';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Settings className="w-6 h-6" />
            Activity Settings
          </h1>
          <p className="text-gray-600 mt-1">
            Manage activity categories and sub-tasks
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
            Categories
          </button>
          <button
            onClick={() => setActiveTab('subtasks')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'subtasks'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Sub-Tasks
          </button>
        </nav>
      </div>

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Activity Categories</h2>
            <Button onClick={handleCreateCategory} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Category
            </Button>
          </div>

          {/* Category Form */}
          {showCategoryForm && (
            <Card className="p-4 bg-blue-50 border-blue-200">
              <h3 className="font-medium text-gray-900 mb-4">
                {editingCategory ? 'Edit Category' : 'New Category'}
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category Name *
                  </label>
                  <Input
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    placeholder="e.g., New Business, Recruitment"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Input
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    placeholder="Brief description of this category"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setShowCategoryForm(false)}
                    className="flex items-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveCategory}
                    disabled={!categoryForm.name}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Categories List */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Card key={category.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{category.name}</h3>
                    {category.description && (
                      <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      ID: {category.id}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditCategory(category)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(category.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {categories.length === 0 && (
            <Card className="p-8 text-center">
              <p className="text-gray-500">No categories found. Click "Add Category" to create one.</p>
            </Card>
          )}
        </div>
      )}

      {/* Sub-Tasks Tab */}
      {activeTab === 'subtasks' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Activity Sub-Tasks</h2>
            <Button onClick={handleCreateSubTask} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Sub-Task
            </Button>
          </div>

          {/* SubTask Form */}
          {showSubTaskForm && (
            <Card className="p-4 bg-blue-50 border-blue-200">
              <h3 className="font-medium text-gray-900 mb-4">
                {editingSubTask ? 'Edit Sub-Task' : 'New Sub-Task'}
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={subTaskForm.category_id}
                    onChange={(e) => setSubTaskForm({ ...subTaskForm, category_id: e.target.value })}
                    className="w-full border rounded p-2"
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sub-Task Name *
                  </label>
                  <Input
                    value={subTaskForm.name}
                    onChange={(e) => setSubTaskForm({ ...subTaskForm, name: e.target.value })}
                    placeholder="e.g., Prospecting, Appointment, Follow-up"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Input
                    value={subTaskForm.description}
                    onChange={(e) => setSubTaskForm({ ...subTaskForm, description: e.target.value })}
                    placeholder="Brief description of this sub-task"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setShowSubTaskForm(false)}
                    className="flex items-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveSubTask}
                    disabled={!subTaskForm.category_id || !subTaskForm.name}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Sub-Tasks List */}
          <div className="space-y-4">
            {categories.map((category) => {
              const categorySubTasks = subTasks.filter(st => st.category_id === category.id);
              if (categorySubTasks.length === 0) return null;

              return (
                <div key={category.id}>
                  <h3 className="font-semibold text-gray-900 mb-3">{category.name}</h3>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {categorySubTasks.map((subTask) => (
                      <Card key={subTask.id} className="p-3 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{subTask.name}</h4>
                            {subTask.description && (
                              <p className="text-sm text-gray-600 mt-1">{subTask.description}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditSubTask(subTask)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubTask(subTask.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {subTasks.length === 0 && (
            <Card className="p-8 text-center">
              <p className="text-gray-500">No sub-tasks found. Click "Add Sub-Task" to create one.</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default ActivitySettings;






