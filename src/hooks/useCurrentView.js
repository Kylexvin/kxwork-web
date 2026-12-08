// src/hooks/useCurrentView.js
import { useLocation } from 'react-router-dom'
import { useDashboard } from '../context/DashboardContext'

// Derives the "current view" from the URL path, cross-checked
// against the dashboard-context `available` list.
//
//   /dashboard/admin/...    → 'admin'
//   /dashboard/org/...      → 'org'
//   /dashboard/manager/...  → 'manager'
//   /dashboard/employee/... → 'employee'
//   /dashboard              → falls back to `landing` from context
//   anything else           → falls back to `landing` from context
//
// Returns one of: 'admin' | 'org' | 'manager' | 'employee' | null
export function useCurrentView() {
  const { pathname } = useLocation()
  const { available, landing } = useDashboard()

  const fromPath = pathname.startsWith('/dashboard/')
    ? pathname.split('/')[2]
    : null

  if (fromPath && available.includes(fromPath)) return fromPath
  return landing ?? null
}