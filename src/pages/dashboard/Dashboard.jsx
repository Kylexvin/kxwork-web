// src/pages/dashboard/Dashboard.jsx
import { useAuth } from '../../context/AuthContext'

export default function Dashboard() {
  const { user, activeOrganization, logout } = useAuth()

  return (
    <div style={{ padding: 24 }}>
      <h1>Dashboard</h1>
      <p style={{ color: 'var(--kx-text-muted)' }}>
        Welcome, {user?.firstName || user?.email || 'user'}.
      </p>
      <p style={{ color: 'var(--kx-text-dim)' }}>
        Org: {activeOrganization?.name || 'none selected'}
      </p>
      <button onClick={logout} style={{ marginTop: 16 }}>
        Log out
      </button>
    </div>
  )
}