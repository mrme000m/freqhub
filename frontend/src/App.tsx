/*
 * FreqHub - Multi-bot dashboard for Freqtrade
 * Copyright (C) 2025 - 2026  FreqHub Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { config } from './config/env.js';
import { AuthProvider } from './contexts/AuthContext.js';
import { ToastProvider } from './contexts/ToastContext.js';
import { ProtectedLayout } from './components/ProtectedLayout.js';
import { PrivateRoute } from './components/PrivateRoute.js';
import { Spinner } from './components/ui/Spinner.js';

const Dashboard = lazy(() => import('./pages/Dashboard.js').then((m) => ({ default: m.Dashboard })));
const DashboardMock = lazy(() => import('./pages/DashboardMock.js').then((m) => ({ default: m.DashboardMock })));
const BotManagement = lazy(() => import('./pages/BotManagement.js').then((m) => ({ default: m.BotManagement })));
const BotDetail = lazy(() => import('./pages/BotDetail.js').then((m) => ({ default: m.BotDetail })));
const BotComparison = lazy(() => import('./pages/BotComparison.js').then((m) => ({ default: m.BotComparison })));
const ConfigManagement = lazy(() => import('./pages/ConfigManagement.js').then((m) => ({ default: m.ConfigManagement })));
const Login = lazy(() => import('./pages/Login.js').then((m) => ({ default: m.Login })));
const AuditLogs = lazy(() => import('./pages/AuditLogs.js').then((m) => ({ default: m.AuditLogs })));
const Profile = lazy(() => import('./pages/Profile.js').then((m) => ({ default: m.Profile })));
const UserManagement = lazy(() => import('./pages/UserManagement.js').then((m) => ({ default: m.UserManagement })));

function AppRoutes() {
  return (
    <BrowserRouter basename={config.basePath}>
      <Suspense
        fallback={
          <div className="min-h-dvh bg-background text-foreground">
            <div className="mx-auto flex min-h-dvh max-w-7xl items-center justify-center px-4">
              <Spinner />
            </div>
          </div>
        }
      >
        <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedLayout />}>
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Navigate to="/dashboard" replace />
              </PrivateRoute>
            }
          />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/mock" element={<DashboardMock />} />
          <Route path="/bots" element={<BotManagement />} />
          <Route path="/bots/:id" element={<BotDetail />} />
          <Route path="/compare" element={<BotComparison />} />
          <Route path="/configs" element={<ConfigManagement />} />
          <Route
            path="/audit"
            element={
              <PrivateRoute requiredRole="auditor">
                <AuditLogs />
              </PrivateRoute>
            }
          />
          <Route path="/profile" element={<Profile />} />
          <Route
            path="/users"
            element={
              <PrivateRoute requiredRole="superadmin">
                <UserManagement />
              </PrivateRoute>
            }
          />

          <Route path="*" element={<div>404 - Not Found</div>} />
        </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
