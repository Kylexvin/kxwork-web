// src/components/layout/nav/EmployeeNav.jsx
import { usePermissions } from '../../../context/PermissionsContext'
import { useDashboard } from '../../../context/DashboardContext'
import { useCurrentView } from '../../../hooks/useCurrentView'
import { EMPLOYEE_NAV, MANAGER_EXTRA_NAV } from './navItems'
import { filterSections } from './navUtils'
import NavSection from './NavSection'
import styles from './Nav.module.css'

// `external` marks shortcuts that leave the current view (shown with ↗)
const mark = (sections, external) =>
  sections.map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, external })),
  }))

export default function EmployeeNav({ collapsed = false }) {
  const { hasPermission, hasAnyOf } = usePermissions()
  const { available } = useDashboard()
  const view = useCurrentView()

  const isManagerView = view === 'manager'
  const showTeam = available.includes('manager')

  const employeeSections = mark(EMPLOYEE_NAV, isManagerView)
  const teamSections = showTeam ? mark(MANAGER_EXTRA_NAV, !isManagerView) : []

  const ordered = isManagerView
    ? [...teamSections, ...employeeSections]
    : [...employeeSections, ...teamSections]

  const sections = filterSections(ordered, { hasPermission, hasAnyOf }, view)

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
    <nav className={styles.nav} aria-label="Employee navigation">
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