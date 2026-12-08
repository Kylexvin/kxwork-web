// src/components/layout/Sidebar.jsx
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, ChevronsLeft, ChevronsRight, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { usePermissions } from '../../context/PermissionsContext'
import { useCurrentView } from '../../hooks/useCurrentView'
import kxworkLogo from '../../assets/logos/kxwork.jpg'
import AdminNav from './nav/AdminNav'
import EmployeeNav from './nav/EmployeeNav'
import styles from './Sidebar.module.css'

export default function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onCloseMobile,
}) {
  const navigate = useNavigate()
  const { activeOrganization } = useAuth()
  const { status, reload } = usePermissions()
  const view = useCurrentView()

  const isAdminShaped = view === 'admin' || view === 'org'
  const orgName = activeOrganization?.name || 'Organization'

  let body
  if (status === 'idle' || status === 'loading') {
    body = (
      <div className={styles.skeleton} aria-busy="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className={styles.skeletonRow} style={{ '--i': i }} />
        ))}
      </div>
    )
  } else if (status === 'error') {
    body = (
      <div className={styles.error}>
        <p>Navigation unavailable</p>
        <button type="button" onClick={() => reload()}>
          Retry
        </button>
      </div>
    )
  } else {
    body = isAdminShaped ? (
      <AdminNav collapsed={collapsed} />
    ) : (
      <EmployeeNav collapsed={collapsed} />
    )
  }

  return (
    <aside
      className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''} ${
        mobileOpen ? styles.open : ''
      }`}
      aria-label="Main navigation"
    >
      <div className={styles.head}>
        <div className={styles.brand}>
          <img src={kxworkLogo} alt="" className={styles.logo} />
          <span className={styles.brandName}>KxWork</span>
        </div>

        <button
          type="button"
          className={styles.toggle}
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronsRight size={18} strokeWidth={2.2} />
          ) : (
            <ChevronsLeft size={18} strokeWidth={2.2} />
          )}
        </button>

        <button
          type="button"
          className={styles.close}
          onClick={onCloseMobile}
          aria-label="Close menu"
        >
          <X size={18} strokeWidth={2.2} />
        </button>
      </div>

      <div className={styles.scroll}>{body}</div>

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.org}
          onClick={() => navigate('/select-org')}
          title="Switch organization"
        >
          {activeOrganization?.logo ? (
            <img
              src={activeOrganization.logo}
              alt=""
              className={styles.orgLogo}
            />
          ) : (
            <span className={styles.orgAvatar}>
              {orgName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className={styles.orgText}>
            <span className={styles.orgName}>{orgName}</span>
            <span className={styles.orgHint}>Switch organization</span>
          </span>
          <ArrowLeftRight
            size={16}
            strokeWidth={2}
            className={styles.orgIcon}
            aria-hidden="true"
          />
        </button>
      </div>
    </aside>
  )
}