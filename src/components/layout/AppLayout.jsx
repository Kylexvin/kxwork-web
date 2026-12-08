// src/components/layout/AppLayout.jsx
import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useDashboard } from '../../context/DashboardContext'
import { DashboardGate } from '../../pages/dashboard/Guards'
import { pathForLanding } from '../../pages/dashboard/helpers'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import styles from './AppLayout.module.css'

const COLLAPSE_KEY = 'kxwork:sidebar:collapsed'

function Shell() {
  const { landing } = useDashboard()
  const { pathname } = useLocation()

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggleCollapsed = useCallback(() => {
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0')
    } catch {
      // ignore
    }
  }, [collapsed])

  // Close the drawer and reset scroll on every navigation
  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  // Drawer: Escape to close, lock body scroll while open
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [mobileOpen])

  // pending / no-access live outside the shell
  if (landing === 'pending' || landing === 'no-access') {
    return <Navigate to={pathForLanding(landing)} replace />
  }

  return (
    <div className={`${styles.shell} ${collapsed ? styles.collapsed : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {mobileOpen && (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className={styles.main}>
        <Topbar onOpenNav={() => setMobileOpen(true)} />
        <main className={styles.content}>
          <div key={pathname} className={styles.page}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default function AppLayout() {
  return (
    <DashboardGate>
      <Shell />
    </DashboardGate>
  )
}