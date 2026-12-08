// src/pages/dashboard/Guards.jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard } from '../../context/DashboardContext'
import { pathForLanding } from './helpers'
import {
  DashboardLoading,
  LoadError,
  SubscriptionInactive,
} from './StatusPages'

// Handles loading, error and subscription states for everything below it
export function DashboardGate({ children }) {
  const { activeOrganization } = useAuth()
  const { status, error, reload } = useDashboard()

  if (!activeOrganization) return <Navigate to="/select-org" replace />

  if (status === 'idle' || status === 'loading') return <DashboardLoading />
  if (status === 'subscription') return <SubscriptionInactive error={error} />
  if (status === 'error') {
    return <LoadError message={error?.message} onRetry={() => reload()} />
  }

  return children
}

function ViewCheck({ view, children }) {
  const { available, landing } = useDashboard()

  const allowed =
    view === 'pending' || view === 'no-access'
      ? landing === view
      : available.includes(view)

  if (!allowed) return <Navigate to={pathForLanding(landing)} replace />
  return children
}

// view: 'admin' | 'org' | 'manager' | 'employee' | 'pending' | 'no-access'
export function ViewGuard({ view, children }) {
  return (
    <DashboardGate>
      <ViewCheck view={view}>{children}</ViewCheck>
    </DashboardGate>
  )
}

// Route for /dashboard
function RedirectToLanding() {
  const { landing } = useDashboard()
  return <Navigate to={pathForLanding(landing)} replace />
}

export function DashboardRedirect() {
  return (
    <DashboardGate>
      <RedirectToLanding />
    </DashboardGate>
  )
}