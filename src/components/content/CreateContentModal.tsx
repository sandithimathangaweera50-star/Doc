import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { MobileSelect } from '../ui/MobileSelect';
import { contentService, ContentCategory, CreateContentData, ContentType } from '../../lib/content.service';
import { zoneService, Zone } from '../../lib/zone.service';
import { useAuth } from '../../contexts/AuthContext';
import { X, Link as LinkIcon, FileText, Video, Image, FileSpreadsheet, Tag, Upload, File } from 'lucide-react';

interface CreateContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// Icon mapping for content types
const TYPE_ICONS: Record<string, any> = {
  document: FileText,
  video: Video,
  article: FileText,
  report: FileSpreadsheet,
  image: Image,
  link: LinkIcon,
  other: File,
};

export function CreateContentModal({ isOpen, onClose, onSuccess }: CreateContentModalProps) {
  const { level, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [userZones, setUserZones] = useState<Zone[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState<CreateContentData>({
    title: '',
    description: '',
    content_text: '',
    content_url: '',
    type: 'document' as any, // Allow all types including 'link'
    category_id: '',
    zone_id: '', // Keep for backward compatibility
    zone_ids: [], // New field for multiple zones
    required_level: level,
    featured: false,
    status: 'published',
    tags: [],
    estimated_read_time: undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      loadCategories();
      loadContentTypes();
      loadUserZones();
      setFormData(prev => ({ ...prev, required_level: level }));
    }
  }, [isOpen, level, user?.id]);

  const loadCategories = async () => {
    try {
      const data = await contentService.getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadContentTypes = async () => {
    try {
      const data = await contentService.getContentTypes();
      setContentTypes(data);
    } catch (error) {
      console.error('Error loading content types:', error);
    }
  };

  const loadUserZones = async () => {
    try {
      if (!user?.id) return;
      
      const userZonesData = await zoneService.getUserOwnZones(user.id);
      setUserZones(userZonesData);
      setZones(userZonesData); // Use user zones for content creation
      
      // Set default zones if user has zones
      if (userZonesData.length > 0) {
        setFormData(prev => ({
          ...prev,
          zone_id: userZonesData[0].id, // Set first zone as default for backward compatibility
          zone_ids: [userZonesData[0].id] // Set first zone as default in array
        }));
      }
    } catch (error) {
      console.error('Error loading user zones:', error);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.description?.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.zone_ids || formData.zone_ids.length === 0) {
      if (userZones.length === 0) {
        newErrors.zone_id = 'You must be assigned to at least one zone to create content';
      } else {
        newErrors.zone_id = 'At least one zone selection is required';
      }
    }

    if (formData.type === 'link' && !formData.content_url?.trim()) {
      newErrors.content_url = 'URL is required for link content';
    }

    // For content types with file uploads, require either file, content text, or URL
    // For 'other' type, we expect file uploads, but allow text content as fallback
    if (formData.type !== 'link' && formData.type !== 'other' && !selectedFile && !formData.content_text?.trim() && !formData.content_url?.trim()) {
      newErrors.content = 'Either file upload, content text, or URL is required';
    }

    // File size validation (4GB limit)
    if (selectedFile && selectedFile.size > 4 * 1024 * 1024 * 1024) {
      newErrors.file = 'File size cannot exceed 4GB';
    }

    if (formData.required_level < 1 || formData.required_level > level) {
      newErrors.required_level = `Level must be between 1 and ${level}`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      await contentService.createContent(formData, selectedFile || undefined, user?.id);
      onSuccess();
      handleClose();
    } catch (error) {
      console.error('Error creating content:', error);
      setErrors({ general: 'Failed to create content. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      description: '',
      content_text: '',
      content_url: '',
      type: 'document',
      category_id: '',
      zone_id: '',
      zone_ids: [], // Reset zone_ids array
      required_level: level,
      featured: false,
      status: 'published',
      tags: [],
      estimated_read_time: undefined,
    });
    setErrors({});
    setTagInput('');
    setSelectedFile(null);
    onClose();
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags?.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...(prev.tags || []), tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove) || []
    }));
  };

  const selectedType = contentTypes.find(t => t.value === formData.type);
  const Icon = TYPE_ICONS[selectedType?.value || 'document'] || FileText;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Content">
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {errors.general && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {errors.general}
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Title *
          </label>
          <Input
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Enter content title"
            error={errors.title}
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Description *
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Brief description of the content"
            rows={3}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.description ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600">{errors.description}</p>
          )}
        </div>

        {/* Type, Category and Zone */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <MobileSelect
              label="Content Type *"
              value={formData.type}
              onChange={(value) => setFormData(prev => ({ ...prev, type: value as any }))}
              options={contentTypes.map(type => ({
                value: type.value,
                label: type.label
              }))}
            />
          </div>

          <div>
            <MobileSelect
              label="Category"
              value={formData.category_id || ''}
              onChange={(value) => setFormData(prev => ({ ...prev, category_id: value || undefined }))}
              options={[
                { value: '', label: 'No Category' },
                ...categories.map(cat => ({
                  value: cat.id,
                  label: cat.name
                }))
              ]}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Zones * {userZones.length > 1 && "(Select multiple zones)"}
            </label>
            <div className="border border-gray-300 rounded-md p-3 max-h-32 overflow-y-auto bg-white">
              {userZones.length === 0 ? (
                <p className="text-sm text-red-600">
                  No zones assigned to you. Contact an administrator.
                </p>
              ) : (
                <div className="space-y-2">
                  {userZones.map((zone) => (
                    <label key={zone.id} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.zone_ids?.includes(zone.id) || false}
                        onChange={(e) => {
                          const currentZones = formData.zone_ids || [];
                          let newZones;
                          if (e.target.checked) {
                            newZones = [...currentZones, zone.id];
                          } else {
                            newZones = currentZones.filter(id => id !== zone.id);
                          }
                          setFormData(prev => ({ 
                            ...prev, 
                            zone_ids: newZones,
                            zone_id: newZones[0] || '' // Keep first zone for backward compatibility
                          }));
                        }}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        disabled={userZones.length === 0}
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
              )}
            </div>
            {userZones.length === 0 && (
              <p className="text-sm text-red-600 mt-1">
                You need to be assigned to at least one zone to create content. Contact an administrator.
              </p>
            )}
            {userZones.length === 1 && (
              <p className="text-sm text-gray-600 mt-1">
                Content will be visible to users in the "{userZones[0].name}" zone.
              </p>
            )}
            {userZones.length > 1 && formData.zone_ids && formData.zone_ids.length > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                Content will be visible to users in {formData.zone_ids.length} selected zone{formData.zone_ids.length > 1 ? 's' : ''}.
              </p>
            )}
          </div>
        </div>

        {/* Content */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            <Icon className="inline h-4 w-4 mr-1" />
            {(formData.type as string) === 'link' ? 'URL *' : 'Content / Attachment'}
          </label>
          
          {(formData.type as string) === 'link' ? (
            <Input
              type="url"
              value={formData.content_url || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, content_url: e.target.value }))}
              placeholder="https://example.com"
              error={errors.content_url}
            />
          ) : (
            <div className="space-y-4">
              {/* File Upload */}
              {(formData.type as string) !== 'link' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    <Upload className="inline h-4 w-4 mr-1" />
                    Attach File (up to 4GB)
                  </label>
                  <input
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    accept="*/*"
                  />
                  {selectedFile && (
                    <p className="mt-1 text-sm text-gray-600">
                      Selected: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </p>
                  )}
                  {errors.file && (
                    <p className="mt-1 text-sm text-red-600">{errors.file}</p>
                  )}
                </div>
              )}
              
              {/* Text Content */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                  Content Text {formData.type === 'other' ? '(optional)' : ''}
                </label>
                <textarea
                  value={formData.content_text || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, content_text: e.target.value }))}
                  placeholder="Enter content text..."
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* URL as Alternative */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                  URL (optional)
                </label>
                <Input
                  type="url"
                  value={formData.content_url || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, content_url: e.target.value }))}
                  placeholder="https://example.com (optional)"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Alternative link to external content
                </p>
              </div>
            </div>
          )}
          
          {errors.content && (
            <p className="mt-1 text-sm text-red-600">{errors.content}</p>
          )}
        </div>

        {/* Level and Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              Required Level *
            </label>
            <Input
              type="number"
              min={1}
              max={level}
              value={formData.required_level}
              onChange={(e) => setFormData(prev => ({ ...prev, required_level: parseInt(e.target.value) || 1 }))}
              error={errors.required_level}
            />
            <p className="mt-1 text-xs text-gray-500">
              Max level you can set: {level}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              Read Time (min)
            </label>
            <Input
              type="number"
              min={1}
              value={formData.estimated_read_time || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, estimated_read_time: parseInt(e.target.value) || undefined }))}
              placeholder="5"
            />
          </div>

          <div>
            <MobileSelect
              label="Status"
              value={formData.status || 'published'}
              onChange={(value) => setFormData(prev => ({ ...prev, status: value as any }))}
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'published', label: 'Published' },
              ]}
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Tags
          </label>
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add tag"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <Button type="button" onClick={addTag} variant="outline" size="sm">
                <Tag className="h-4 w-4" />
              </Button>
            </div>
            
            {formData.tags && formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-blue-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Featured */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="featured"
            checked={formData.featured}
            onChange={(e) => setFormData(prev => ({ ...prev, featured: e.target.checked }))}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="featured" className="text-sm font-medium text-gray-700">
            Mark as featured content
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Create Content
          </Button>
        </div>
      </form>
    </Modal>
  );
}
