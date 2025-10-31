import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirmation } from '../../contexts/ConfirmationContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { ContentItem } from '../../lib/content.service';
import { contentService } from '../../lib/content.service';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  FileText,
  Download,
  User,
  Calendar,
  Clock,
  Star,
  X,
  ExternalLink,
  Image as ImageIcon,
  Video,
  FileIcon,
  Tag,
  Trash2
} from 'lucide-react';

interface ContentViewerProps {
  content: ContentItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ContentViewer({ content, isOpen, onClose }: ContentViewerProps) {
  const { user, hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [imageError, setImageError] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [content]);

  const handleDelete = async () => {
    if (!content || !user) return;

    const confirmed = await confirm({
      title: 'Delete Content',
      message: 'Are you sure you want to delete this content? This action cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    try {
      await contentService.deleteContent(content.id);
      onClose();
      showSuccess('Content deleted successfully');
      // Optionally, you could emit an event or call a callback to refresh the content list
      window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error('Error deleting content:', error);
      showError('Failed to delete content. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const canDelete = () => {
    if (!user || !content) return false;

    // Can delete if user has content.delete permission OR is the creator
    return hasPermission('content.delete') || content.created_by === user.id;
  };

  if (!content) return null;

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'video': return Video;
      case 'image': return ImageIcon;
      case 'document': return FileText;
      default: return FileIcon;
    }
  };

  const getFileUrl = (content: ContentItem) => {
    if (content.content_url) {
      // Use content_url if available (external URL)
      return content.content_url;
    }
    if (content.file_data) {
      try {
        let uint8Array: Uint8Array;
        
        // Handle different data formats from server
        if (content.file_data instanceof ArrayBuffer) {
          uint8Array = new Uint8Array(content.file_data);
        } else if (content.file_data instanceof Uint8Array) {
          uint8Array = content.file_data;
        } else {
          // Handle Node.js Buffer object serialized as JSON or other formats
          const fileData = content.file_data as any;
          if (fileData && fileData.type === 'Buffer' && Array.isArray(fileData.data)) {
            uint8Array = new Uint8Array(fileData.data);
          } else if (Array.isArray(content.file_data)) {
            uint8Array = new Uint8Array(content.file_data as number[]);
          } else {
            console.error('Unrecognized file_data format:', typeof content.file_data, content.file_data);
            return '';
          }
        }
        
        const blob = new Blob([uint8Array as any], { type: content.mime_type || 'application/octet-stream' });
        return URL.createObjectURL(blob);
      } catch (error) {
        console.error('Error creating blob URL:', error, content.file_data);
        return '';
      }
    }
    return '';
  };

  const downloadFile = (content: ContentItem) => {
    if (content.file_data || content.content_url) {
      // Use the download API endpoint for better performance
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const downloadUrl = `${API_BASE}/content/${content.id}/download`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = content.file_name || `${content.title}.${content.file_type || 'file'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const canDownload = (type: string) => {
    return ['document', 'image', 'video', 'other'].includes(type);
  };

  const renderContent = () => {
    const ContentIcon = getContentIcon(content.type);

    switch (content.type) {
      case 'article':
        return (
          <div className="prose prose-sm max-w-none">
            <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
              {content.content_text || 'No content available.'}
            </div>
            {content.content_url && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <a 
                  href={content.content_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                >
                  <ExternalLink className="w-4 h-4" />
                  View External Resource
                </a>
              </div>
            )}
          </div>
        );

      case 'image':
        const imageUrl = getFileUrl(content);
        return (
          <div className="space-y-4">
            {imageUrl && !imageError ? (
              <div className="relative bg-gray-50 rounded-lg overflow-hidden">
                <img 
                  src={imageUrl}
                  alt={content.title}
                  className="w-full h-auto max-h-[60vh] sm:max-h-96 object-contain mx-auto"
                  onError={() => setImageError(true)}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 sm:h-64 bg-gray-100 rounded-lg">
                <div className="text-center text-gray-500">
                  <ImageIcon className="w-8 h-8 sm:w-12 sm:h-12 mx-auto mb-2" />
                  <p className="text-sm sm:text-base">Image could not be loaded</p>
                </div>
              </div>
            )}
            {content.description && (
              <p className="text-gray-600 text-sm">{content.description}</p>
            )}
          </div>
        );

      case 'video':
        const videoUrl = getFileUrl(content);
        return (
          <div className="space-y-4">
            {videoUrl ? (
              <div className="relative bg-black rounded-lg overflow-hidden">
                <video 
                  controls 
                  className="w-full h-auto max-h-[60vh] sm:max-h-96"
                  poster={content.content_url || undefined}
                  playsInline
                >
                  <source src={videoUrl} type={content.mime_type || 'video/mp4'} />
                  Your browser does not support the video tag.
                </video>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 sm:h-64 bg-gray-100 rounded-lg">
                <div className="text-center text-gray-500">
                  <Video className="w-8 h-8 sm:w-12 sm:h-12 mx-auto mb-2" />
                  <p className="text-sm sm:text-base">Video could not be loaded</p>
                </div>
              </div>
            )}
            {content.description && (
              <p className="text-gray-600 text-sm">{content.description}</p>
            )}
          </div>
        );

      case 'document':
      default:
        return (
          <div className="space-y-6">
            {/* Enhanced Document Preview Card */}
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center justify-center mb-4">
                <div className="bg-white rounded-full p-4 shadow-sm">
                  <ContentIcon className="w-8 h-8 text-gray-600" />
                </div>
              </div>
              
              <div className="text-center space-y-3">
                <h3 className="font-semibold text-lg text-gray-900 break-words">
                  {content.file_name || content.title}
                </h3>
                
                <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
                  {content.file_size && (
                    <div className="flex items-center gap-1">
                      <span className="font-medium">Size:</span>
                      <span>{(content.file_size / 1024).toFixed(1)} KB</span>
                    </div>
                  )}
                  {content.mime_type && (
                    <div className="flex items-center gap-1">
                      <span className="font-medium">Type:</span>
                      <span className="bg-gray-200 px-2 py-1 rounded text-xs">
                        {content.mime_type.split('/')[1]?.toUpperCase() || content.mime_type}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Description Section */}
            {content.description && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Description</h4>
                <p className="text-blue-800 text-sm leading-relaxed">{content.description}</p>
              </div>
            )}

            {/* Content Text Section */}
            {content.content_text && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Content Preview</h4>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                    {content.content_text}
                  </p>
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={content.title} size="large">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden">
        {/* Enhanced Header */}
        <div className="bg-gradient-to-r from-white to-gray-50 border-b border-gray-200">
          <div className="flex items-start justify-between p-4 sm:p-6">
            <div className="flex-1 pr-4">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3">
                <Badge 
                  className={`text-xs font-medium ${
                    content.type === 'article' ? 'bg-blue-100 text-blue-800' :
                    content.type === 'video' ? 'bg-purple-100 text-purple-800' :
                    content.type === 'image' ? 'bg-green-100 text-green-800' :
                    content.type === 'document' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-800'
                  }`}
                >
                  {content.type}
                </Badge>
                {content.featured && (
                  <Badge className="bg-yellow-100 text-yellow-800 text-xs font-medium">
                    <Star className="w-3 h-3 mr-1" />
                    Featured
                  </Badge>
                )}
                <Badge className="bg-purple-100 text-purple-800 text-xs font-medium">
                  Level {content.required_level}
                </Badge>
              </div>
              
              <h1 className="text-xl sm:text-3xl font-bold text-gray-900 mb-3 line-clamp-2 leading-tight">
                {content.title}
              </h1>
              
              {content.description && (
                <p className="text-sm sm:text-base text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                  {content.description}
                </p>
              )}
              
              {/* Enhanced Metadata */}
              <div className="flex flex-wrap gap-3 sm:gap-6 text-xs sm:text-sm text-gray-500">
                {content.creator_name && (
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="truncate max-w-24 sm:max-w-none font-medium">{content.creator_name}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">{new Date(content.created_at).toLocaleDateString()}</span>
                  <span className="sm:hidden">{new Date(content.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
                {content.estimated_read_time && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{content.estimated_read_time} min</span>
                  </div>
                )}
                {content.category && (
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="truncate max-w-20 sm:max-w-none">{content.category.name}</span>
                  </div>
                )}
              </div>
            </div>
            
            {/* Enhanced Actions */}
            <div className="flex items-center gap-2">
              {canDownload(content.type) && (
                <Button
                  onClick={() => downloadFile(content)}
                  size="sm"
                  className="flex items-center gap-1.5 text-xs sm:text-sm px-3 sm:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                >
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
              )}
              {canDelete() && (
                <Button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  size="sm"
                  className="flex items-center gap-1.5 text-xs sm:text-sm px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">{isDeleting ? 'Deleting...' : 'Delete'}</span>
                </Button>
              )}
              <Button
                onClick={onClose}
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Enhanced Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(95vh-250px)] sm:max-h-[calc(90vh-250px)] bg-white">
          <div className="max-w-none">
            {renderContent()}
          </div>
          
          {/* Tags Section */}
          {content.tags && content.tags.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {content.tags.map((tag, index) => (
                  <Badge key={index} className="bg-gray-100 text-gray-700 text-xs px-3 py-1 font-medium">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}