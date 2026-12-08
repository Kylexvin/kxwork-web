// src/pages/dashboard/StatusPages.jsx
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useDashboard } from '../../context/DashboardContext'
import kxworkLogo from '../../assets/logos/kxwork.jpg'
import bgPhoto from '../../assets/login-bg.jpg'
import styles from './StatusPages.module.css'

const ICONS = {
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3l10 18H2L12 3z" />
      <path d="M12 10v5M12 18h.01" />
    </>
  ),
}

function StatusScreen({ loading = false, icon, tone = 'accent', title, message, children }) {
  return (
    <div className={styles.page}>
      <div
        className={styles.bg}
        style={{ backgroundImage: `url("${bgPhoto}")` }}
        aria-hidden="true"
      />
      <div className={styles.tint} aria-hidden="true" />
      <div className={styles.wash} aria-hidden="true" />

      <main
        className={styles.card}
        role={loading ? 'status' : undefined}
        aria-live={loading ? 'polite' : undefined}
      >
        <img src={kxworkLogo} alt="KxWork" className={styles.logo} />

        {loading ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : (
          <div className={`${styles.icon} ${styles[tone]}`}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ICONS[icon]}
            </svg>
          </div>
        )}

        <h1 className={styles.title}>{title}</h1>
        {message && <p className={styles.message}>{message}</p>}
        {children && <div className={styles.actions}>{children}</div>}
      </main>
    </div>
  )
}

function useCommonActions() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  return {
    switchOrg: () => navigate('/select-org'),
    signOut: async () => {
      await logout()
      navigate('/login', { replace: true })
    },
  }
}

export function DashboardLoading() {
  return (
    <StatusScreen
      loading
      title="Opening your workspace"
      message="Getting things ready…"
    />
  )
}

export function LoadError({ message, onRetry }) {
  const { switchOrg, signOut } = useCommonActions()
  return (
    <StatusScreen
      icon="alert"
      tone="danger"
      title="Couldn't load your workspace"
      message={message}
    >
      <button type="button" className={styles.primary} onClick={onRetry}>
        Try again
      </button>
      <button type="button" className={styles.ghost} onClick={switchOrg}>
        Switch organization
      </button>
      <button type="button" className={styles.linkBtn} onClick={signOut}>
        Log out
      </button>
    </StatusScreen>
  )
}

export function Pending() {
  const { message, reload } = useDashboard()
  const { switchOrg, signOut } = useCommonActions()
  return (
    <StatusScreen
      icon="clock"
      tone="accent"
      title="Almost there"
      message={message || 'Your profile is waiting for activation.'}
    >
      <button type="button" className={styles.primary} onClick={() => reload()}>
        Check again
      </button>
      <button type="button" className={styles.ghost} onClick={switchOrg}>
        Switch organization
      </button>
      <button type="button" className={styles.linkBtn} onClick={signOut}>
        Log out
      </button>
    </StatusScreen>
  )
}

export function NoAccess() {
  const { message } = useDashboard()
  const { switchOrg, signOut } = useCommonActions()
  return (
    <StatusScreen
      icon="lock"
      tone="danger"
      title="You can't open KxWork here"
      message={message || "You haven't been set up in KxWork yet."}
    >
      <button type="button" className={styles.primary} onClick={switchOrg}>
        Switch organization
      </button>
      <a
        className={styles.ghost}
        href="https://suite.kxbyte.co.ke/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Back to KXBYTE Suite
      </a>
      <button type="button" className={styles.linkBtn} onClick={signOut}>
        Log out
      </button>
    </StatusScreen>
  )
}

const SUBSCRIPTION_TITLES = {
  NO_SUBSCRIPTION: "KxWork isn't set up for this organization",
  SUBSCRIPTION_EXPIRED: 'Your KxWork subscription has expired',
  SUBSCRIPTION_CANCELLED: 'Your KxWork subscription was cancelled',
  SUBSCRIPTION_SUSPENDED: 'Your KxWork subscription is suspended',
  SUBSCRIPTION_GRACE_READONLY: 'KxWork is in read-only mode',
}

export function SubscriptionInactive({ error }) {
  const { reload } = useDashboard()
  const { switchOrg, signOut } = useCommonActions()
  return (
    <StatusScreen
      icon="alert"
      tone="warn"
      title={
        SUBSCRIPTION_TITLES[error?.code] ||
        "KxWork isn't active for this organization"
      }
      message={
        error?.message ||
        'Ask an organization admin to renew the subscription, or contact support.'
      }
    >
      <button type="button" className={styles.primary} onClick={() => reload()}>
        Check again
      </button>
      <button type="button" className={styles.ghost} onClick={switchOrg}>
        Switch organization
      </button>
      <button type="button" className={styles.linkBtn} onClick={signOut}>
        Log out
      </button>
    </StatusScreen>
  )
}