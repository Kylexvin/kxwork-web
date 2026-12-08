// src/features/employees/components/EmployeeStateBadge.jsx
import {
  EMPLOYMENT_STATE_LABELS,
  EMPLOYMENT_STATE_TONES,
} from '../constants'
import styles from './EmployeeStateBadge.module.css'

export default function EmployeeStateBadge({ state }) {
  if (!state) return null

  const label = EMPLOYMENT_STATE_LABELS[state] || state
  const tone = EMPLOYMENT_STATE_TONES[state] || 'neutral'

  return (
    <span className={`${styles.badge} ${styles[tone]}`}>{label}</span>
  )
}