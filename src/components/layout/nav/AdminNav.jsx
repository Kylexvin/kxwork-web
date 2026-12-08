// src/components/layout/nav/AdminNav.jsx
import { usePermissions } from '../../../context/PermissionsContext'
import { useCurrentView } from '../../../hooks/useCurrentView'
import { ADMIN_NAV } from './navItems'
import { filterSections } from './navUtils'
import NavSection from './NavSection'
import styles from './Nav.module.css'

export default function AdminNav({ collapsed = false }) {
  const { hasPermission, hasAnyOf } = usePermissions()
  const view = useCurrentView() ?? 'org'

  const sections = filterSections(
    ADMIN_NAV,
    { hasPermission, hasAnyOf },
    view
  )

  if (sections.length === 0) {
    return (
      <div className={styles.empty}>
        {collapsed
          ? '—'
          : 'You don’t have access to any sections in this organization.'}
      </div>
    )
  }

  return (
    <nav className={styles.nav} aria-label="Admin navigation">
      {sections.map((section, i) => (
        <NavSection
          key={section.section}
          section={section}
          collapsed={collapsed}
          index={i}
        />
      ))}
    </nav>
  )
}