import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { MobileSelect } from '../components/ui/MobileSelect';
import { Badge } from '../components/ui/Badge';
import { PermissionGate } from '../components/PermissionGate';
import { CreateContentModal } from '../components/content/CreateContentModal';
import { ContentManagement } from '../components/content/ContentManagement';
import { ContentViewer } from '../components/content/ContentViewer';
import { formatUserLevelText } from '../lib/utils';
import { contentService, ContentItem, ContentCategory, ContentStats } from '../lib/content.service';
import { 
  FileText, 
  Lock, 
  Unlock, 
  Star, 
  Clock, 
  Eye,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  BookOpen,
  Video,
  Image,
  PieChart,
  Search,
  Filter,
  Plus,
  ExternalLink,
  Link as LinkIcon,
  Settings,
  Library,
  User
} from 'lucide-react';

export function ContentLibrary() {
  const { level, user, isSuperAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'library' | 'management'>('library');
  const [content, setContent] = useState<ContentItem[]>([]);
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [stats, setStats] = useState<ContentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBlacklisted, setShowBlacklisted] = useState(false);
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [showViewer, setShowViewer] = useState(false);

  const contentTypes = [
    { value: 'document', label: 'Document', icon: FileText },
    { value: 'video', label: 'Video', icon: Video },
    { value: 'article', label: 'Article', icon: BookOpen },
    { value: 'report', label: 'Report', icon: PieChart },
    { value: 'image', label: 'Image', icon: Image },
    { value: 'link', label: 'Link', icon: LinkIcon },
    { value: 'other', label: 'Other', icon: FileText }, // Added 'Other' option
  ];

  useEffect(() => {
    loadData();
  }, [level]);

  // Reload data when filters change
  useEffect(() => {
    loadData();
  }, [searchTerm, selectedType, selectedCategory, dateFrom, dateTo, showBlacklisted, user?.id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [contentData, categoriesData, statsData] = await Promise.all([
        contentService.getUserContent({
          search: searchTerm || undefined,
          type: selectedType as ContentItem['type'] || undefined,
          category_id: selectedCategory || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }, level, user?.id, showBlacklisted && isSuperAdmin()), // Pass user ID for zone filtering
        contentService.getCategories(),
        contentService.getContentStats(level),
      ]);

      setContent(contentData);
      setCategories(categoriesData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadData();
  };

  const handleViewContent = async (contentId: string) => {
    try {
      // Find content in the current list
      const contentItem = content.find(item => item.id === contentId);
      if (contentItem) {
        setSelectedContent(contentItem);
        setShowViewer(true);
        // Record view
        await contentService.recordView(contentId);
      }
    } catch (error) {
      console.error('Error viewing content:', error);
    }
  };

  const handleCloseViewer = () => {
    setShowViewer(false);
    setSelectedContent(null);
  };

  const getTypeIcon = (type: string) => {
    const contentType = contentTypes.find(ct => ct.value === type);
    return contentType?.icon || FileText;
  };

  const getAccessibilityInfo = (requiredLevel: number) => {
    if (level >= requiredLevel) {
      return {
        accessible: true,
        icon: Unlock,
        text: 'Accessible',
        className: 'text-green-600'
      };
    } else {
      return {
        accessible: false,
        icon: Lock,
        text: `Requires Level ${requiredLevel}`,
        className: 'text-red-600'
      };
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Header with Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Content Library</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Access level-appropriate content and resources based on your permissions
          </p>
        </div>
        <div className="flex-shrink-0">
          <PermissionGate permission="content.create">
            <Button 
              onClick={() => setShowCreateModal(true)} 
              className="w-full sm:w-auto flex items-center justify-center gap-2 h-11 px-4 text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>Create Content</span>
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-4 md:space-x-8 overflow-x-auto">
          <button
            onClick={() => setActiveTab('library')}
            className={`py-3 px-2 border-b-2 font-medium text-sm whitespace-nowrap ${
              activeTab === 'library'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Library className="h-4 w-4 inline mr-2" />
            Content Library
          </button>
          
          <PermissionGate permission="content.manage">
            <button
              onClick={() => setActiveTab('management')}
              className={`py-3 px-2 border-b-2 font-medium text-sm whitespace-nowrap ${
                activeTab === 'management'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Settings className="h-4 w-4 inline mr-2" />
              Management
            </button>
          </PermissionGate>
        </nav>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'library' ? (
        <div className="space-y-6">
      {/* Access Level Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4 md:mb-6">
        <Card>
          <CardContent className="pt-4 md:pt-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="mb-2 md:mb-0">
                <p className="text-xs md:text-sm font-medium text-gray-600">Access Level</p>
                <p className="text-lg md:text-2xl font-bold text-blue-600">
                  {formatUserLevelText(level)}
                </p>
              </div>
              <div className="p-2 md:p-3 bg-blue-100 rounded-full self-start md:self-auto">
                <Star className="h-4 w-4 md:h-6 md:w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="mb-2 md:mb-0">
                <p className="text-xs md:text-sm font-medium text-gray-600">Accessible</p>
                <p className="text-lg md:text-2xl font-bold text-green-600">{stats?.accessible || 0}</p>
                <p className="text-xs text-gray-500">of {stats?.total || 0} total</p>
              </div>
              <div className="p-2 md:p-3 bg-green-100 rounded-full self-start md:self-auto">
                <CheckCircle className="h-4 w-4 md:h-6 md:w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="mb-2 md:mb-0">
                <p className="text-xs md:text-sm font-medium text-gray-600">Featured</p>
                <p className="text-lg md:text-2xl font-bold text-orange-600">{stats?.featured || 0}</p>
              </div>
              <div className="p-2 md:p-3 bg-orange-100 rounded-full self-start md:self-auto">
                <Star className="h-4 w-4 md:h-6 md:w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="mb-2 md:mb-0">
                <p className="text-xs md:text-sm font-medium text-gray-600">Categories</p>
                <p className="text-lg md:text-2xl font-bold text-purple-600">{categories.length}</p>
              </div>
              <div className="p-2 md:p-3 bg-purple-100 rounded-full self-start md:self-auto">
                <Filter className="h-4 w-4 md:h-6 md:w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4 md:space-y-0 md:grid md:grid-cols-1 lg:grid-cols-4 md:gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 text-base"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
            </div>
            
            <div className="w-full">
              <MobileSelect
                value={selectedType}
                onChange={setSelectedType}
                placeholder="All Types"
                options={[
                  { value: '', label: 'All Types' },
                  ...contentTypes.map(type => ({
                    value: type.value,
                    label: type.label
                  }))
                ]}
              />
            </div>
            
            <div className="w-full">
              <MobileSelect
                value={selectedCategory}
                onChange={setSelectedCategory}
                placeholder="All Categories"
                options={[
                  { value: '', label: 'All Categories' },
                  ...categories.map(cat => ({
                    value: cat.id,
                    label: cat.name
                  }))
                ]}
              />
            </div>

            {/* Date Filters */}
            <div className="w-full">
              <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="text-sm"
              />
            </div>
            
            <div className="w-full">
              <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>
          
          <div className="mt-4 flex justify-end">
            <Button 
              onClick={handleSearch} 
              variant="outline" 
              className="h-11 px-4 text-sm md:text-base w-full sm:w-auto"
            >
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {content.map((item) => {
          const TypeIcon = getTypeIcon(item.type);
          const accessInfo = getAccessibilityInfo(item.required_level);
          const AccessIcon = accessInfo.icon;
          
          return (
            <Card 
              key={item.id} 
              className={`hover:shadow-lg transition-shadow cursor-pointer ${
                !accessInfo.accessible ? 'opacity-60' : ''
              }`}
              onClick={() => accessInfo.accessible && handleViewContent(item.id)}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TypeIcon className="h-5 w-5 text-blue-600" />
                    <Badge variant="default" className="text-xs">
                      {item.type}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.featured && (
                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                    )}
                    <AccessIcon className={`h-4 w-4 ${accessInfo.className}`} />
                  </div>
                </div>
                
                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                  {item.title}
                </h3>
                
                <p className="text-sm text-gray-600 mb-3 line-clamp-3">
                  {item.description}
                </p>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-4">
                    <span className={accessInfo.className}>
                      {accessInfo.text}
                    </span>
                    {item.estimated_read_time && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.estimated_read_time}m
                      </div>
                    )}
                  </div>
                  {item.content_url && (
                    <ExternalLink className="h-3 w-3" />
                  )}
                </div>
                
                {/* Creator and Date Info */}
                <div className="flex items-center justify-between text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>{item.creator_name || 'System'}</span>
                  </div>
                  <span>{new Date(item.created_at).toLocaleDateString()}</span>
                </div>
                
                {item.tags && item.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                    {item.tags.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                        +{item.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {content.length === 0 && !loading && (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No content found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search criteria or check back later for new content.
            </p>
            <PermissionGate permission="content.create">
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Content
              </Button>
            </PermissionGate>
          </CardContent>
        </Card>
      )}
        </div>
      ) : (
        <ContentManagement />
      )}

      {/* Create Content Modal */}
      <CreateContentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={loadData}
      />

      {/* Content Viewer Modal */}
      <ContentViewer
        content={selectedContent}
        isOpen={showViewer}
        onClose={handleCloseViewer}
      />
    </div>
  );
}