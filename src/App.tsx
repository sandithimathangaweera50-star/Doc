import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ConfirmationProvider } from './contexts/ConfirmationContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './components/layouts/DashboardLayout';
import { AndroidPageWrapper } from './components/AndroidPageWrapper';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { ContentLibrary } from './pages/ContentLibrary';
import { LevelManagement } from './pages/admin/LevelManagement';
import { RoleManagement } from './pages/admin/RoleManagement';
import UserManagement from './pages/admin/UserManagement';
import { AndroidDashboard } from './pages/AndroidDashboard';
import { ActivityLogging } from './pages/ActivityLogging';
import { ActivityLog } from './pages/ActivityLog';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { MobileActivity } from './pages/MobileActivity';
import { Settings } from './pages/Settings';
import { ActivitySettings } from './pages/ActivitySettings';
import { Unauthorized } from './pages/Unauthorized';
import { HierarchyDashboard } from './pages/hierarchy/HierarchyDashboard';
import { TeamManagement } from './pages/hierarchy/TeamManagementNew';
import { TeamDetails } from './pages/hierarchy/TeamDetails';
import { BranchManagement } from './pages/hierarchy/BranchManagement';
import { ActivityViewer } from './pages/hierarchy/ActivityViewer';
import { TestHierarchy } from './pages/hierarchy/TestHierarchy';
import ReportsModule from './components/reports/ReportsModuleNew.jsx';
import AttendanceModule from './components/Attendance/AttendanceModule.jsx';

function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <ConfirmationProvider>
          <AuthProvider>
            <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Mobile Activity Interface */}
          <Route path="/mobile/activity" element={
            <ProtectedRoute>
              <MobileActivity />
            </ProtectedRoute>
          } />

          {/* Android WebView Routes */}
          <Route path="/android" element={
            <ProtectedRoute>
              <AndroidDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/android/content" element={
            <ProtectedRoute>
              <AndroidPageWrapper title="Content Library">
                <ContentLibrary />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />
          
          <Route path="/android/activities" element={
            <ProtectedRoute>
              <AndroidPageWrapper title="Activity Logging">
                <ActivityLogging />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/activity-log" element={
            <ProtectedRoute>
              <AndroidPageWrapper title="Activity Log">
                <ActivityLog isMobile={true} />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />
          
          <Route path="/android/manager" element={
            <ProtectedRoute permission="activities.approve">
              <AndroidPageWrapper title="Manager Dashboard">
                <ManagerDashboard />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />
          
          <Route path="/android/admin/levels" element={
            <ProtectedRoute permission="admin.manage">
              <AndroidPageWrapper title="Level Management">
                <LevelManagement />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />
          
          <Route path="/android/admin/roles" element={
            <ProtectedRoute permission="admin.manage">
              <AndroidPageWrapper title="Role Management">
                <RoleManagement />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />
          
          <Route path="/android/admin/users" element={
            <ProtectedRoute permission="admin.manage">
              <AndroidPageWrapper title="User Management">
                <UserManagement />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/settings" element={
            <ProtectedRoute permission="zones.manage">
              <AndroidPageWrapper title="Settings">
                <Settings />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/activity-settings" element={
            <ProtectedRoute permission="admin.manage">
              <AndroidPageWrapper title="Activity Settings">
                <ActivitySettings />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/hierarchy" element={
            <ProtectedRoute>
              <AndroidPageWrapper title="Organization Hierarchy">
                <HierarchyDashboard />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/hierarchy/teams" element={
            <ProtectedRoute>
              <AndroidPageWrapper title="Team Management">
                <TeamManagement />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/reports" element={
            <ProtectedRoute permission="reports.view_own">
              <AndroidPageWrapper title="Reports">
                <ReportsModule />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          <Route path="/android/attendance" element={
            <ProtectedRoute permission="see_attendance">
              <AndroidPageWrapper title="Attendance">
                <AttendanceModule />
              </AndroidPageWrapper>
            </ProtectedRoute>
          } />

          {/* Desktop/Web Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Dashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/activities"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ActivityLogging />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/activity-log"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ActivityLog />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/manager"
            element={
              <ProtectedRoute permission="activities.approve">
                <DashboardLayout>
                  <ManagerDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/content"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ContentLibrary />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/levels"
            element={
              <ProtectedRoute permission="admin.manage">
                <DashboardLayout>
                  <LevelManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/roles"
            element={
              <ProtectedRoute permission="admin.manage">
                <DashboardLayout>
                  <RoleManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/users"
            element={
              <ProtectedRoute permission="admin.manage">
                <DashboardLayout>
                  <UserManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute permission="zones.manage">
                <DashboardLayout>
                  <Settings />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/activity-settings"
            element={
              <ProtectedRoute permission="admin.manage">
                <DashboardLayout>
                  <ActivitySettings />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <HierarchyDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy/teams"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <TeamManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy/team-details"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <TeamDetails />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy/branches"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <BranchManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy/activities"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ActivityViewer />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/hierarchy/test"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <TestHierarchy />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute permission="reports.view_own">
                <DashboardLayout>
                  <ReportsModule />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/attendance"
            element={
              <ProtectedRoute permission="see_attendance">
                <DashboardLayout>
                  <AttendanceModule />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AuthProvider>
        </ConfirmationProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}

export default App;
