// src/components/layout/Topbar.jsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeftRight,
  Bell,
  BellOff,
  LogOut,
  Menu,
  Search,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDashboard } from '../../context/DashboardContext'
import { useDismiss } from '../../hooks/useDismiss'
import ViewSwitcher from '../../pages/dashboard/ViewSwitcher'
import ThemeToggle from './ThemeToggle'
import UserAvatar from '../UserAvatar'
import styles from './Topbar.module.css'

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

export default function Topbar({ onOpenNav }) {
  const { user, logout } = useAuth()
  const { available } = useDashboard()
  const navigate = useNavigate()

  const [open, setOpen] = useState(null) // 'bell' | 'user' | null
  const bellRef = useRef(null)
  const userRef = useRef(null)
  const searchRef = useRef(null)

  const closeMenus = useCallback(() => setOpen(null), [])
  useDismiss(bellRef, open === 'bell', closeMenus)
  useDismiss(userRef, open === 'user', closeMenus)

  // ⌘K / Ctrl+K focuses search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    'User'

  const initials = (
    (user?.firstName?.[0] || '') + (user?.lastName?.[0] || '') ||
    user?.email?.[0] ||
    '?'
  ).toUpperCase()

  const hasProfile = available.includes('employee')

  const handleSearch = (e) => {
    e.preventDefault()
    toast.info('Search is coming soon')
  }

  const handleLogout = async () => {
    setOpen(null)
    await logout()
    toast.success('Signed out')
    navigate('/login', { replace: true })
  }

  return (
    <header className={styles.topbar}>
      <button
        type="button"
        className={`${styles.iconBtn} ${styles.menuBtn}`}
        onClick={onOpenNav}
        aria-label="Open menu"
      >
        <Menu size={20} strokeWidth={2} />
      </button>

      <form className={styles.search} onSubmit={handleSearch} role="search">
        <Search
          size={18}
          strokeWidth={2}
          className={styles.searchIcon}
          aria-hidden="true"
        />
        <input
          ref={searchRef}
          type="search"
          className={styles.searchInput}
          placeholder="Search"
          aria-label="Search"
          onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        />
        <kbd className={styles.kbd}>{IS_MAC ? '⌘ K' : 'Ctrl K'}</kbd>
      </form>

      <div className={styles.spacer} />

      <div className={styles.actions}>
        <ViewSwitcher />

        <ThemeToggle className={styles.iconBtn} />

        <div className={styles.pop} ref={bellRef}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setOpen((o) => (o === 'bell' ? null : 'bell'))}
            aria-label="Notifications"
            aria-haspopup="menu"
            aria-expanded={open === 'bell'}
          >
            <Bell size={18} strokeWidth={2} />
          </button>

          {open === 'bell' && (
            <div className={`${styles.menu} ${styles.bellMenu}`} role="menu">
              <div className={styles.menuHeader}>
                <span className={styles.menuName}>Notifications</span>
              </div>
              <div className={styles.emptyState}>
                <BellOff size={22} strokeWidth={1.8} aria-hidden="true" />
                <p>You&rsquo;re all caught up</p>
              </div>
            </div>
          )}
        </div>

        <div className={styles.pop} ref={userRef}>
          <button
            type="button"
            className={styles.userBtn}
            onClick={() => setOpen((o) => (o === 'user' ? null : 'user'))}
            aria-label="Account menu"
            aria-haspopup="menu"
            aria-expanded={open === 'user'}
            title={displayName}
          >
            <UserAvatar
              userId={user?.id}
              initials={initials}
              size={32}
              className={styles.avatar}
            />
          </button>

          {open === 'user' && (
            <div className={styles.menu} role="menu">
              <div className={styles.menuHeader}>
                <span className={styles.menuName}>{displayName}</span>
                {user?.email && (
                  <span className={styles.menuEmail}>{user.email}</span>
                )}
              </div>

              {hasProfile && (
                <button
                  type="button"
                  role="menuitem"
                  className={styles.menuItem}
                  onClick={() => {
                    setOpen(null)
                    navigate('/dashboard/employee')
                  }}
                >
                  <UserIcon size={16} strokeWidth={2} aria-hidden="true" />
                  My profile
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                className={styles.menuItem}
                onClick={() => {
                  setOpen(null)
                  navigate('/select-org')
                }}
              >
                <ArrowLeftRight size={16} strokeWidth={2} aria-hidden="true" />
                Switch organization
              </button>

              <div className={styles.menuDivider} />

              <button
                type="button"
                role="menuitem"
                className={`${styles.menuItem} ${styles.menuItemDanger}`}
                onClick={handleLogout}
              >
                <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}