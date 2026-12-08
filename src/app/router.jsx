// src/app/router.jsx
import { createBrowserRouter, Navigate } from 'react-router-dom'
import RequireAuth from '../components/Auth/RequireAuth'
import AppLayout from '../components/layout/AppLayout'

import Login from '../pages/auth/Login'
import OAuthCallback from '../pages/auth/OAuthCallback'
import OrganizationSelect from '../pages/auth/OrganizationSelect'

import { DashboardRedirect, ViewGuard } from '../pages/dashboard/Guards'
import { Pending, NoAccess } from '../pages/dashboard/StatusPages'
import {
  AdminDashboard,
  OrgDashboard,
  ManagerDashboard,
  EmployeeDashboard,
} from '../pages/dashboard/DashboardViewss'
import EmployeeDetail from '../features/employees/pages/EmployeeDetail'
import ComingSoon from '../pages/dashboard/ComingSoon'

import EmployeesList from '../features/employees/pages/EmployeesList'

export const router = createBrowserRouter([
  // ---- public ----
  { path: '/login', element: <Login /> },
  { path: '/kx/kxwork/oauth/callback', element: <OAuthCallback /> },
  { path: '/select-org', element: <OrganizationSelect /> },

  // ---- dashboard shell: topbar + sidebar + <Outlet /> ----
  {
    path: '/dashboard',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardRedirect /> },

      // ---- admin ----
      {
        path: 'admin',
        element: (
          <ViewGuard view="admin">
            <AdminDashboard />
          </ViewGuard>
        ),
      },

      // real admin routes — MUST come before 'admin/:section'
      {
        path: 'admin/employees',
        element: (
          <ViewGuard view="admin">
            <EmployeesList />
          </ViewGuard>
        ),
      },
      {
        path: 'admin/employees/:id',
        element: (
          <ViewGuard view="admin">
            <EmployeeDetail /> 
          </ViewGuard>
        ),
      },

      // wildcard for not-yet-built admin sections
      {
        path: 'admin/:section',
        element: (
          <ViewGuard view="admin">
            <ComingSoon />
          </ViewGuard>
        ),
      },

      // ---- org ----
      {
        path: 'org',
        element: (
          <ViewGuard view="org">
            <OrgDashboard />
          </ViewGuard>
        ),
      },
      {
        path: 'org/:section',
        element: (
          <ViewGuard view="org">
            <ComingSoon />
          </ViewGuard>
        ),
      },

      // ---- manager ----
      {
        path: 'manager',
        element: (
          <ViewGuard view="manager">
            <ManagerDashboard />
          </ViewGuard>
        ),
      },
      {
        path: 'manager/:section',
        element: (
          <ViewGuard view="manager">
            <ComingSoon />
          </ViewGuard>
        ),
      },
      {
        path: 'manager/:section/:sub',
        element: (
          <ViewGuard view="manager">
            <ComingSoon />
          </ViewGuard>
        ),
      },

      // ---- employee ----
      {
        path: 'employee',
        element: (
          <ViewGuard view="employee">
            <EmployeeDashboard />
          </ViewGuard>
        ),
      },
      {
        path: 'employee/:section',
        element: (
          <ViewGuard view="employee">
            <ComingSoon />
          </ViewGuard>
        ),
      },
    ],
  },

  // ---- full-screen status pages (no shell) ----
  {
    path: '/pending',
    element: (
      <RequireAuth>
        <ViewGuard view="pending">
          <Pending />
        </ViewGuard>
      </RequireAuth>
    ),
  },
  {
    path: '/no-access',
    element: (
      <RequireAuth>
        <ViewGuard view="no-access">
          <NoAccess />
        </ViewGuard>
      </RequireAuth>
    ),
  },

  // ---- fallbacks ----
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])