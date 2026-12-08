// src/features/employees/components/EmployeeActions.jsx
import { useState } from 'react'
import { Archive, Pause, RotateCcw, UserCheck, UserX } from 'lucide-react'
import { ACTIONS_FOR_STATE } from '../constants'
import EmployeeActionModal from './EmployeeActionModal'
import styles from './EmployeeActions.module.css'

const META = {
  activate: {
    icon: UserCheck,
    hint: 'Move from Draft to Active and set the date they joined.',
  },
  reactivate: {
    icon: RotateCcw,
    hint: 'Restore their access immediately.',
  },
  suspend: {
    icon: Pause,
    hint: 'Pause access. You can re-activate them later.',
  },
  terminate: {
    icon: UserX,
    hint: 'End employment with cause. They can only be archived afterward.',
  },
  archive: {
    icon: Archive,
    hint: 'Make the record read-only. This cannot be undone.',
  },
}

export default function EmployeeActions({ orgId, employee }) {
  const [openAction, setOpenAction] = useState(null)

  const actions = ACTIONS_FOR_STATE[employee?.employmentState] || []

  if (actions.length === 0) {
    return <span className={styles.noActions}>No actions available</span>
  }

  // Safe actions first, destructive ones after
  const ordered = [...actions].sort(
    (a, b) => (a.tone === 'danger') - (b.tone === 'danger')
  )

  return (
    <>
      <ul className={styles.group}>
        {ordered.map((action) => {
          const danger = action.tone === 'danger'
          const meta = META[action.key]
          const Icon = meta?.icon
          return (
            <li
              key={action.key}
              className={`${styles.row} ${danger ? styles.rowDanger : styles.rowPrimary}`}
            >
              {Icon && (
                <span className={styles.icon}>
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </span>
              )}
              <span className={styles.text}>
                <span className={styles.label}>{action.label}</span>
                {meta?.hint && <span className={styles.hint}>{meta.hint}</span>}
              </span>
              <button
                type="button"
                className={danger ? styles.dangerBtn : styles.primaryBtn}
                onClick={() => setOpenAction(action)}
              >
                {action.label}
              </button>
            </li>
          )
        })}
      </ul>

      <EmployeeActionModal
        orgId={orgId}
        employee={employee}
        action={openAction}
        open={!!openAction}
        onClose={() => setOpenAction(null)}
      />
    </>
  )
}