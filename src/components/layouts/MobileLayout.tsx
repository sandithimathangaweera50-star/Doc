import { ArrowLeft, Menu } from 'lucide-react';
import { MobileLayoutProps } from '../../lib/rbac.types';
import { BottomNavigation } from '../navigation/BottomNavigation';

export function MobileLayout({ 
  children, 
  title, 
  showBack = false, 
  onBack, 
  actions 
}: MobileLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {showBack && (
                <button
                  onClick={onBack}
                  className="p-2 -ml-2 rounded-lg hover:bg-gray-100 active:bg-gray-200"
                >
                  <ArrowLeft className="h-5 w-5 text-gray-700" />
                </button>
              )}
              <div>
                <h1 className="text-lg font-bold text-gray-900">{title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {actions}
            </div>
          </div>
        </div>
      </header>
      
      <main className="p-4 pb-20">
        {children}
      </main>
      
      <BottomNavigation />
    </div>
  );
}