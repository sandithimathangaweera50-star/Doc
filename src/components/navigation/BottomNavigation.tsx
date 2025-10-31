import { useNavigate, useLocation } from 'react-router-dom';
import { Home, FileText, Activity, Menu, Users, Lock, Layers, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useState } from 'react';

interface BottomNavigationProps {
  onMoreClick?: () => void;
}

export function BottomNavigation({ onMoreClick }: BottomNavigationProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleMoreClick = () => {
    if (onMoreClick) {
      onMoreClick();
    } else {
      setMenuOpen(true);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const adminMenuItems = [
    { name: 'Activity Settings', path: '/android/activity-settings', icon: Settings, permission: 'admin.manage' },
    { name: 'Settings', path: '/android/settings', icon: Lock, permission: 'zones.manage' },
    { name: 'Levels', path: '/android/admin/levels', icon: Layers, permission: 'admin.manage' },
    { name: 'Roles', path: '/android/admin/roles', icon: Lock, permission: 'admin.manage' },
    { name: 'Users', path: '/android/admin/users', icon: Users, permission: 'admin.manage' },
  ].filter(item => hasPermission(item.permission));

  return (
    <>
      {/* Menu Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="absolute bottom-20 right-4 bg-white rounded-lg shadow-lg py-2 min-w-48"
            onClick={(e) => e.stopPropagation()}
          >
            {adminMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
                >
                  <Icon className="h-5 w-5 text-gray-600" />
                  <span className="font-medium text-gray-900">{item.name}</span>
                </button>
              );
            })}
            
            {adminMenuItems.length > 0 && (
              <div className="border-t border-gray-200 my-2" />
            )}
            
            <button
              onClick={() => {
                handleSignOut();
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 text-red-600"
            >
              <LogOut className="h-5 w-5" />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area-inset-bottom z-50">
        <div className="grid grid-cols-4 gap-1 p-2">
          <button
            onClick={() => navigate('/android')}
            className={`flex flex-col items-center gap-1 py-2 px-2 rounded-lg ${
              isActive('/android')
                ? 'text-blue-600 bg-blue-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Home className="h-4 w-4" />
            <span className="text-xs font-medium">Home</span>
          </button>

          <button
            onClick={() => navigate('/android/activity-log')}
            className={`flex flex-col items-center gap-1 py-2 px-2 rounded-lg ${
              isActive('/android/activity-log')
                ? 'text-blue-600 bg-blue-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span className="text-xs font-medium">Activity</span>
          </button>

          <button
            onClick={() => navigate('/android/content')}
            className={`flex flex-col items-center gap-1 py-2 px-2 rounded-lg ${
              isActive('/android/content')
                ? 'text-blue-600 bg-blue-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span className="text-xs font-medium">Content</span>
          </button>

          <button
            onClick={handleMoreClick}
            className={`flex flex-col items-center gap-1 py-2 px-2 rounded-lg ${
              location.pathname.includes('/android/admin') || menuOpen
                ? 'text-blue-600 bg-blue-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span className="text-xs font-medium">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}