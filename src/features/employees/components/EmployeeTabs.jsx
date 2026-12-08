// src/features/employees/components/EmployeeTabs.jsx
import { motion, useReducedMotion } from 'framer-motion'
import { User, History } from 'lucide-react'
import styles from './EmployeeTabs.module.css'

const TABS = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'history', label: 'History', icon: History },
]

export default function EmployeeTabs({ active, onChange }) {
  const reduce = useReducedMotion()

  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === active)
    let next = null
    if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length]
    if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length]
    if (!next) return
    e.preventDefault()
    onChange(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  return (
    <div className={styles.bar} role="tablist" aria-label="Employee sections">
      {TABS.map((tab) => {
        const Icon = tab.icon
        const isActive = tab.id === active
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            className={`${styles.tab} ${isActive ? styles.active : ''}`}
            onClick={() => onChange(tab.id)}
            onKeyDown={onKeyDown}
          >
            {isActive && (
              <motion.span
                layoutId="employee-tab-pill"
                className={styles.pill}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 34 }
                }
              />
            )}
            <span className={styles.label}>
              <Icon size={16} strokeWidth={2.1} aria-hidden="true" />
              {tab.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}