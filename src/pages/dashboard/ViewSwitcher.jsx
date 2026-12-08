// src/pages/dashboard/ViewSwitcher.jsx
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDashboard } from '../../context/DashboardContext'
import { VIEW_META } from './helpers'
import styles from './ViewSwitcher.module.css'

export default function ViewSwitcher() {
  const { available, landing, rememberView } = useDashboard()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (available.length < 2) return null

  const fromPath = pathname.startsWith('/dashboard/')
    ? pathname.split('/')[2]
    : null
  const current = available.includes(fromPath) ? fromPath : landing

  const pick = (view) => {
    rememberView(view)
    setOpen(false)
    navigate(VIEW_META[view].path)
  }

  return (
    <div className={styles.root} ref={ref}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className={styles.dot} />
        {VIEW_META[current]?.label}
        <svg
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          {available.map((view) => (
            <button
              key={view}
              type="button"
              role="menuitemradio"
              aria-checked={view === current}
              className={`${styles.item} ${view === current ? styles.active : ''}`}
              onClick={() => pick(view)}
            >
              <span className={styles.radio} />
              <span className={styles.itemText}>
                <span className={styles.itemLabel}>{VIEW_META[view].label}</span>
                <span className={styles.itemHint}>{VIEW_META[view].hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}