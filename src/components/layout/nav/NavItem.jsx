// src/components/layout/nav/NavItem.jsx
import { NavLink } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { usePermissions } from '../../../context/PermissionsContext'
import styles from './NavItem.module.css'

export default function NavItem({ item }) {
  const { hasPermission } = usePermissions()
  const { to, label, icon: Icon, requires, soon, end, external } = item

  if (requires && !hasPermission(requires)) return null

  return (
    <NavLink
      to={to}
      end={end}
      title={external ? 'Switch to Employee view' : undefined}
      className={({ isActive }) =>
        `${styles.item} ${isActive ? styles.active : ''} ${
          soon ? styles.soon : ''
        }`
      }
    >
      <span className={styles.icon}>
        <Icon size={16} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className={styles.label}>{label}</span>
      {external && !soon && (
        <span className={styles.crossView} aria-hidden="true">
          <ArrowUpRight size={12} strokeWidth={2.2} />
        </span>
      )}
      {soon && <span className={styles.badge}>Soon</span>}
    </NavLink>
  )
}