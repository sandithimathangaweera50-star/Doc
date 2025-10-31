/**
 * Notification System - Handle activity-related notifications and alerts
 */

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/Alerts';
import { useAuth } from '../contexts/AuthContext';
import { activityService } from '../lib/activity.service';
import {
  NotificationData,
  ActivityStatus,
  ACTIVITY_CATEGORY_LABELS
} from '../lib/activity.types';
import { 
  Bell, 
  Check, 
  X, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  User,
  Calendar
} from 'lucide-react';

interface NotificationCenterProps {
  isMobile?: boolean;
  onNotificationCount?: (count: number) => void;
}

export const NotificationCenter = ({ 
  isMobile = false, 
  onNotificationCount 
}: NotificationCenterProps) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Report unread count to parent component
    const unreadCount = notifications.filter(n => !n.read).length;
    onNotificationCount?.(unreadCount);
  }, [notifications, onNotificationCount]);

  const loadNotifications = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await activityService.getNotifications(user.id);
      
      if (response.success && response.data) {
        setNotifications(response.data);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    if (markingRead.has(notificationId)) return;

    try {
      setMarkingRead(prev => new Set(prev).add(notificationId));
      
      const response = await activityService.markNotificationRead(notificationId);
      
      if (response.success) {
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === notificationId 
              ? { ...notification, read: true }
              : notification
          )
        );
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    } finally {
      setMarkingRead(prev => {
        const updated = new Set(prev);
        updated.delete(notificationId);
        return updated;
      });
    }
  };

  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.read);
    
    try {
      await Promise.all(
        unreadNotifications.map(notification => 
          activityService.markNotificationRead(notification.id)
        )
      );
      
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true }))
      );
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  const getNotificationIcon = (type: string, status?: ActivityStatus) => {
    switch (type) {
      case 'activity_approved':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'activity_rejected':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'activity_submitted':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'approval_required':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      default:
        return <Bell className="w-5 h-5 text-gray-600" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'activity_approved':
        return 'border-l-green-500 bg-green-50';
      case 'activity_rejected':
        return 'border-l-red-500 bg-red-50';
      case 'activity_submitted':
        return 'border-l-blue-500 bg-blue-50';
      case 'approval_required':
        return 'border-l-yellow-500 bg-yellow-50';
      default:
        return 'border-l-gray-500 bg-gray-50';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${isMobile ? 'p-4' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-gray-600" />
          <h2 className={`font-semibold text-gray-900 ${isMobile ? 'text-lg' : 'text-xl'}`}>
            Notifications
          </h2>
          {unreadCount > 0 && (
            <Badge variant="danger" className="text-xs">
              {unreadCount}
            </Badge>
          )}
        </div>
        
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={markAllAsRead}
            className="text-sm"
          >
            <Check className="w-4 h-4 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <Card className="p-8 text-center">
          <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
          <p className="text-gray-600">
            You'll see activity updates and approvals here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card 
              key={notification.id} 
              className={`border-l-4 ${getNotificationColor(notification.type)} ${
                !notification.read ? 'shadow-md' : 'opacity-75'
              }`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.type, notification.activity_status)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className={`text-sm font-medium text-gray-900 ${
                          !notification.read ? 'font-semibold' : ''
                        }`}>
                          {notification.title}
                        </h4>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-700 mb-2">
                        {notification.message}
                      </p>
                      
                      {notification.activity_title && (
                        <div className="bg-white bg-opacity-50 rounded px-2 py-1 mb-2">
                          <p className="text-xs font-medium text-gray-600">
                            Activity: {notification.activity_title}
                          </p>
                          {notification.activity_category && (
                            <p className="text-xs text-gray-500">
                              {ACTIVITY_CATEGORY_LABELS[notification.activity_category]}
                            </p>
                          )}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        <span>{formatTimeAgo(notification.created_at)}</span>
                        {notification.sender_name && (
                          <>
                            <span>•</span>
                            <User className="w-3 h-3" />
                            <span>{notification.sender_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {!notification.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(notification.id)}
                      disabled={markingRead.has(notification.id)}
                      className="flex-shrink-0 ml-2"
                    >
                      {markingRead.has(notification.id) ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Bell Icon Component for Navbar
interface NotificationBellProps {
  onClick: () => void;
  unreadCount?: number;
  className?: string;
}

export const NotificationBell = ({ 
  onClick, 
  unreadCount = 0, 
  className = '' 
}: NotificationBellProps) => {
  return (
    <button
      onClick={onClick}
      className={`relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors ${className}`}
    >
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
          {unreadCount > 99 ? '99+' : unreadCount}
        </div>
      )}
    </button>
  );
};