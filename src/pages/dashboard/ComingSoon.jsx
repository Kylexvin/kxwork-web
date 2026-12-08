// src/pages/dashboard/ComingSoon.jsx
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Construction } from 'lucide-react'
import { useCurrentView } from '../../hooks/useCurrentView'
import { COMING_SOON_LABELS } from '../../components/layout/nav/navItems'
import { VIEW_META } from './helpers'
import styles from './ComingSoon.module.css'

export default function ComingSoon() {
  const { section } = useParams()
  const view = useCurrentView()

  const label =
    COMING_SOON_LABELS[section] ||
    // Fallback: turn the slug into a label (e.g. 'employment-types' → 'Employment types')
    (section
      ? section.charAt(0).toUpperCase() + section.slice(1).replace(/-/g, ' ')
      : 'This page')

  const backTo = VIEW_META[view]?.path || '/dashboard'

  return (
    <div className={styles.page}>
      <div className={styles.iconWrap}>
        <Construction size={28} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h1 className={styles.title}>{label} is coming soon</h1>
      <p className={styles.message}>
        We&rsquo;re working on this. It&rsquo;ll appear here as soon as it&rsquo;s ready.
      </p>
      <Link to={backTo} className={styles.back}>
        <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
        Back to {VIEW_META[view]?.label || 'dashboard'}
      </Link>
    </div>
  )
}