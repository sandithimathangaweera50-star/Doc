import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Badge } from './ui/Badge';
import { contentService, ContentItem, ContentStats } from '../lib/content.service';
import { activityService } from '../lib/activity.service';
import { ActivityStats } from '../lib/activity.types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import {
  TrendingUp,
  FileText,
  Eye,
  Activity,
  Star,
  Clock,
  BarChart3,
  PieChart as PieChartIcon
} from 'lucide-react';

interface DashboardOverviewProps {
  isMobile?: boolean;
}

export function DashboardOverview({ isMobile = false }: DashboardOverviewProps) {
  const { profile, level } = useAuth();
  const [recentContent, setRecentContent] = useState<ContentItem[]>([]);
  const [contentStats, setContentStats] = useState<ContentStats | null>(null);
  const [activityStats, setActivityStats] = useState<ActivityStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [level]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load recent content
      const content = await contentService.getContent({}, level);
      setRecentContent(content.slice(0, 10)); // Most recent 10 items
      
      // Load content statistics
      const stats = await contentService.getContentStats(level);
      setContentStats(stats);
      
      // Load activity statistics if user has profile
      if (profile?.id) {
        const activityResponse = await activityService.getActivityStats(profile.id, {
          from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // Last 30 days
          to: new Date().toISOString()
        });
        if (activityResponse.success && activityResponse.data) {
          setActivityStats(activityResponse.data);
        }
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
          <div className="h-96 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    );
  }

  // Prepare chart data
  const contentByTypeData = contentStats ? Object.entries(contentStats.by_type).map(([type, count]) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    value: count,
    count
  })) : [];

  const contentByCategoryData = contentStats ? Object.entries(contentStats.by_category).map(([category, count]) => ({
    name: category.length > 15 ? category.substring(0, 15) + '...' : category,
    count
  })) : [];

  // Activity chart data
  const activityData = activityStats ? [
    { name: 'Pending', value: activityStats.pending_activities, color: '#f59e0b' },
    { name: 'Approved', value: activityStats.approved_activities, color: '#10b981' },
    { name: 'Rejected', value: activityStats.rejected_activities, color: '#ef4444' }
  ] : [];

  // Recent content activity (simulated daily data for the last 7 days)
  const recentActivityData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      content: Math.floor(Math.random() * 5) + 1,
      views: Math.floor(Math.random() * 20) + 5
    };
  });

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const StatCard = ({ title, value, icon: Icon, color, subtitle }: {
    title: string;
    value: string | number;
    icon: any;
    color: string;
    subtitle?: string;
  }) => (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          </div>
          <div className={`${color} p-3 rounded-full`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Welcome back, {profile?.full_name || 'User'}!
        </h1>
        <p className="text-gray-600 mt-2">Here's what's happening with your content and activities</p>
      </div>

      {/* Stats Cards */}
      <div className={`grid grid-cols-2 ${isMobile ? 'lg:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-4'} gap-4`}>
        <StatCard
          title="Total Content"
          value={contentStats?.total || 0}
          icon={FileText}
          color="bg-blue-500"
          subtitle="Available items"
        />
        <StatCard
          title="Accessible"
          value={contentStats?.accessible || 0}
          icon={Eye}
          color="bg-green-500"
          subtitle="Your level access"
        />
        <StatCard
          title="Featured"
          value={contentStats?.featured || 0}
          icon={Star}
          color="bg-yellow-500"
          subtitle="Highlighted content"
        />
        <StatCard
          title="Activities"
          value={activityStats?.total_activities || 0}
          icon={Activity}
          color="bg-purple-500"
          subtitle="Last 30 days"
        />
      </div>

      {/* Charts Section */}
      <div className={`grid grid-cols-1 ${isMobile ? 'gap-6' : 'lg:grid-cols-2 gap-6'}`}>
        {/* Content by Type Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5" />
              Content by Type
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={contentByTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {contentByTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Activity Status Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Activity Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Categories and Recent Activity */}
      <div className={`grid grid-cols-1 ${isMobile ? 'gap-6' : 'lg:grid-cols-2 gap-6'}`}>
        {/* Content by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Content by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={contentByCategoryData} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Recent Activity Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={recentActivityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="content" stroke="#3b82f6" name="Content Added" />
                  <Line type="monotone" dataKey="views" stroke="#10b981" name="Views" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Content Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Content
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-2 font-medium text-gray-900">Title</th>
                  {!isMobile && <th className="text-left py-3 px-2 font-medium text-gray-900">Type</th>}
                  {!isMobile && <th className="text-left py-3 px-2 font-medium text-gray-900">Category</th>}
                  <th className="text-left py-3 px-2 font-medium text-gray-900">Status</th>
                  {!isMobile && <th className="text-left py-3 px-2 font-medium text-gray-900">Created</th>}
                </tr>
              </thead>
              <tbody>
                {recentContent.length === 0 ? (
                  <tr>
                    <td colSpan={isMobile ? 3 : 5} className="text-center py-8 text-gray-500">
                      No content available
                    </td>
                  </tr>
                ) : (
                  recentContent.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-2">
                        <div>
                          <p className="font-medium text-gray-900 truncate max-w-xs" title={item.title}>
                            {item.title}
                          </p>
                          {isMobile && (
                            <p className="text-xs text-gray-500">
                              {item.type} • {item.category?.name || 'No category'}
                            </p>
                          )}
                        </div>
                      </td>
                      {!isMobile && (
                        <td className="py-3 px-2">
                          <Badge variant="default">
                            {item.type}
                          </Badge>
                        </td>
                      )}
                      {!isMobile && (
                        <td className="py-3 px-2 text-gray-600">
                          {item.category?.name || 'No category'}
                        </td>
                      )}
                      <td className="py-3 px-2">
                        <Badge 
                          variant={item.status === 'published' ? 'success' : 
                                 item.status === 'draft' ? 'warning' : 'default'}
                        >
                          {item.status}
                        </Badge>
                        {item.featured && (
                          <Star className="h-3 w-3 text-yellow-500 inline ml-1" />
                        )}
                      </td>
                      {!isMobile && (
                        <td className="py-3 px-2 text-gray-600 text-sm">
                          {new Date(item.created_at).toLocaleDateString()}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {recentContent.length > 0 && (
            <div className="mt-4 text-center">
              <a 
                href="/content" 
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                View all content →
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}