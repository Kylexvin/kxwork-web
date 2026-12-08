// src/pages/auth/OrganizationSelect.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import kxworkLogo from '../../assets/logos/kxwork.jpg'
import bgPhoto from '../../assets/login-bg.jpg'
import styles from './OrganizationSelect.module.css'

const COUNTRIES = [
  { code: 'KE', name: 'Kenya', dial: '+254' },
  { code: 'UG', name: 'Uganda', dial: '+256' },
  { code: 'TZ', name: 'Tanzania', dial: '+255' },
  { code: 'RW', name: 'Rwanda', dial: '+250' },
  { code: 'NG', name: 'Nigeria', dial: '+234' },
  { code: 'ZA', name: 'South Africa', dial: '+27' },
]
const DEFAULT_COUNTRY = 'KE'
const getCountry = (code) =>
  COUNTRIES.find((c) => c.code === code) || COUNTRIES[0]
const digitsOnly = (v) => (v || '').replace(/\D/g, '')
const initialOf = (s) => (s || '?').trim().charAt(0).toUpperCase()

function Spinner({ className = '' }) {
  return (
    <span className={`${styles.spinner} ${className}`} aria-hidden="true" />
  )
}

export default function OrganizationSelect() {
  const navigate = useNavigate()
  const {
    user,
    organizations,
    setActiveOrganization,
    addOrganization,
    logout,
    isAuthenticated,
    isLoading,
  } = useAuth()

  const [pendingInvites, setPendingInvites] = useState([])
  const [archivedOrgs, setArchivedOrgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [redirecting, setRedirecting] = useState(false)
  const [openingName, setOpeningName] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    country: DEFAULT_COUNTRY,
    phoneLocal: '',
  })

  // Auth guard
  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  // Load orgs + invites + archived
  useEffect(() => {
    if (!user) return
    let mounted = true

    ;(async () => {
      try {
        setLoading(true)
        const [orgsRes, invitesRes, archivedRes] = await Promise.all([
          axios.get('/organizations').catch(() => ({ data: { organizations: [] } })),
          axios.get('/invitations/my').catch(() => ({ data: { invitations: [] } })),
          axios.get('/organizations/archived').catch(() => ({ data: { organizations: [] } })),
        ])
        if (!mounted) return

        const invites = (invitesRes.data.invitations || []).filter(
          (i) => i.status === 'PENDING'
        )
        const orgs = orgsRes.data.organizations || []

        setPendingInvites(invites)
        setArchivedOrgs(archivedRes.data.organizations || [])

        if (orgs.length === 0 && invites.length === 0) {
          setShowCreateForm(true)
        }
      } catch (err) {
        if (err?.response?.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        toast.error('Could not load your organizations')
        setShowCreateForm(true)
      } finally {
        if (mounted) setLoading(false)
      }
    })()

    return () => {
      mounted = false
    }
  }, [user, navigate])

  const handleSelect = useCallback(
    async (orgId, orgName) => {
      setError('')
      setOpeningName(orgName || '')
      setRedirecting(true)
      try {
        await setActiveOrganization(orgId, false)
        navigate('/dashboard')
      } catch (err) {
        setError(err?.message || 'Failed to open organization')
        setRedirecting(false)
      }
    },
    [setActiveOrganization, navigate]
  )

  const handleCreateChange = (e) => {
    const { name, value } = e.target
    if (name === 'phoneLocal') {
      setFormData((p) => ({ ...p, phoneLocal: digitsOnly(value).slice(0, 14) }))
      return
    }
    setFormData((p) => ({ ...p, [name]: value }))
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const name = formData.name.trim()
    if (name.length < 2) {
      setError('Organization name must be at least 2 characters.')
      return
    }
    if (
      formData.phoneLocal.length < 6 ||
      formData.phoneLocal.length > 12
    ) {
      setError('Enter a valid phone number.')
      return
    }
    setCreating(true)
    try {
      const dial = getCountry(formData.country).dial
      const res = await axios.post('/organizations', {
        name,
        country: formData.country,
        phone: `${dial}${formData.phoneLocal}`,
      })
      const { organization } = res.data
      addOrganization(organization)
      toast.success(`"${organization.name}" created`)
      setOpeningName(organization.name)
      setRedirecting(true)
      await setActiveOrganization(organization.id, false, organization)
      navigate('/dashboard')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create organization')
      setCreating(false)
      setRedirecting(false)
    }
  }

  const handleAccept = async (token) => {
    setBusyKey(`accept:${token}`)
    try {
      await axios.post('/invitations/accept', { token })
      setPendingInvites((prev) => prev.filter((i) => i.token !== token))
      const res = await axios.get('/organizations')
      ;(res.data.organizations || []).forEach((o) => addOrganization(o))
      toast.success('Invitation accepted')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to accept invitation')
    } finally {
      setBusyKey('')
    }
  }

  const handleReject = async (token) => {
    setBusyKey(`reject:${token}`)
    try {
      await axios.post('/invitations/reject', { token })
      setPendingInvites((prev) => prev.filter((i) => i.token !== token))
      toast.info('Invitation declined')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to decline invitation')
    } finally {
      setBusyKey('')
    }
  }

  const handleRestore = async (orgId) => {
    setBusyKey(`restore:${orgId}`)
    try {
      await axios.patch(`/organizations/${orgId}/restore`)
      setArchivedOrgs((prev) => prev.filter((o) => o.id !== orgId))
      toast.success('Organization restored')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to restore organization')
    } finally {
      setBusyKey('')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const displayName =
    user?.firstName || user?.name || user?.email || 'user'
  const hasOtherViews = organizations.length > 0 || pendingInvites.length > 0

  return (
    <div className={styles.page}>
      <div
        className={styles.bg}
        style={{ backgroundImage: `url("${bgPhoto}")` }}
        aria-hidden="true"
      />
      <div className={styles.tint} aria-hidden="true" />
      <div className={styles.wash} aria-hidden="true" />

      <main className={styles.card}>
        {/* Redirect overlay */}
        {redirecting && (
          <div className={styles.overlay} role="status" aria-live="polite">
            <Spinner className={styles.spinnerLg} />
            <p className={styles.overlayTitle}>
              {openingName ? `Opening ${openingName}` : 'Opening organization'}
            </p>
            <p className={styles.overlaySub}>Getting your workspace ready…</p>
          </div>
        )}

        <header className={styles.head}>
          <img src={kxworkLogo} alt="KxWork" className={styles.logo} />
          <div className={styles.userChip}>
            <span className={styles.avatar}>{initialOf(displayName)}</span>
            <span className={styles.userName}>{displayName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className={styles.logout}
            >
              Log out
            </button>
          </div>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {/* ---------- Loading skeleton ---------- */}
        {loading ? (
          <div className={styles.body} aria-busy="true">
            <div className={styles.titleBlock}>
              <div className={`${styles.skel} ${styles.skelTitle}`} />
              <div className={`${styles.skel} ${styles.skelSub}`} />
            </div>
            <div className={styles.list}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={styles.skelRow}
                  style={{ '--i': i }}
                >
                  <div className={`${styles.skel} ${styles.skelAvatar}`} />
                  <div className={styles.skelLines}>
                    <div className={`${styles.skel} ${styles.skelLine}`} />
                    <div className={`${styles.skel} ${styles.skelLineShort}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : showCreateForm ? (
          /* ---------- Create form ---------- */
          <div className={styles.body} key="create">
            <div className={styles.titleBlock}>
              <h1 className={styles.title}>Launch an organization</h1>
              <p className={styles.sub}>
                Set up your workspace. You can invite your team next.
              </p>
            </div>

            <form onSubmit={handleCreateSubmit} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="org-name" className={styles.label}>
                  Name
                </label>
                <input
                  id="org-name"
                  name="name"
                  value={formData.name}
                  onChange={handleCreateChange}
                  placeholder="e.g. Kamau Supermarket"
                  required
                  disabled={creating}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="org-country" className={styles.label}>
                  Country
                </label>
                <select
                  id="org-country"
                  name="country"
                  value={formData.country}
                  onChange={handleCreateChange}
                  disabled={creating}
                  className={`${styles.input} ${styles.select}`}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="org-phone" className={styles.label}>
                  Phone
                </label>
                <div className={styles.phoneRow}>
                  <span className={styles.dial}>
                    {getCountry(formData.country).dial}
                  </span>
                  <input
                    id="org-phone"
                    name="phoneLocal"
                    value={formData.phoneLocal}
                    onChange={handleCreateChange}
                    inputMode="numeric"
                    placeholder="712345678"
                    required
                    disabled={creating}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.actions}>
                <button
                  type="submit"
                  disabled={creating}
                  className={styles.primary}
                >
                  {creating && <Spinner />}
                  {creating ? 'Creating…' : 'Launch organization'}
                </button>
                {hasOtherViews && (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    disabled={creating}
                    className={styles.ghost}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        ) : (
          /* ---------- Org list ---------- */
          <div className={styles.body} key="list">
            <div className={styles.titleBlock}>
              <h1 className={styles.title}>Choose an organization</h1>
              <p className={styles.sub}>
                Pick a workspace to continue as {displayName}.
              </p>
            </div>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Your organizations</h2>
                <span className={styles.count}>{organizations.length}</span>
              </div>

              {organizations.length === 0 ? (
                <div className={styles.empty}>
                  <p>No organizations yet.</p>
                </div>
              ) : (
                <ul className={styles.list}>
                  {organizations.map((org, i) => (
                    <li
                      key={org.id}
                      className={styles.item}
                      style={{ '--i': i }}
                    >
                      <button
                        type="button"
                        className={styles.orgBtn}
                        onClick={() => handleSelect(org.id, org.name)}
                      >
                        <span className={styles.orgAvatar}>
                          {initialOf(org.name)}
                        </span>
                        <span className={styles.orgInfo}>
                          <span className={styles.orgName}>{org.name}</span>
                          <span className={styles.role}>
                            {org.role || 'MEMBER'}
                          </span>
                        </span>
                        <svg
                          className={styles.arrow}
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className={styles.newBtn}
              >
                <span className={styles.plus}>+</span>
                New organization
              </button>
            </section>

            {pendingInvites.length > 0 && (
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Pending invitations</h2>
                  <span className={`${styles.count} ${styles.countAccent}`}>
                    {pendingInvites.length}
                  </span>
                </div>
                <ul className={styles.list}>
                  {pendingInvites.map((inv, i) => {
                    const accepting = busyKey === `accept:${inv.token}`
                    const rejecting = busyKey === `reject:${inv.token}`
                    const rowBusy = accepting || rejecting
                    return (
                      <li
                        key={inv.id}
                        className={`${styles.item} ${styles.inviteRow}`}
                        style={{ '--i': i }}
                      >
                        <span className={styles.orgAvatar}>
                          {initialOf(inv.organization.name)}
                        </span>
                        <span className={styles.orgInfo}>
                          <span className={styles.orgName}>
                            {inv.organization.name}
                          </span>
                          <span className={styles.meta}>
                            Invited by {inv.invitedBy?.firstName || 'someone'}
                          </span>
                        </span>
                        <span className={styles.inviteActions}>
                          <button
                            type="button"
                            onClick={() => handleAccept(inv.token)}
                            disabled={rowBusy}
                            className={styles.accept}
                          >
                            {accepting && <Spinner />}
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(inv.token)}
                            disabled={rowBusy}
                            className={styles.decline}
                          >
                            {rejecting && <Spinner />}
                            Decline
                          </button>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {archivedOrgs.length > 0 && (
              <details className={styles.archived}>
                <summary className={styles.archivedSummary}>
                  <span className={styles.sectionTitle}>Archived</span>
                  <span className={styles.count}>{archivedOrgs.length}</span>
                </summary>
                <ul className={styles.list}>
                  {archivedOrgs.map((org) => {
                    const restoring = busyKey === `restore:${org.id}`
                    return (
                      <li
                        key={org.id}
                        className={`${styles.item} ${styles.inviteRow}`}
                      >
                        <span
                          className={`${styles.orgAvatar} ${styles.avatarMuted}`}
                        >
                          {initialOf(org.name)}
                        </span>
                        <span className={styles.orgInfo}>
                          <span className={styles.orgName}>{org.name}</span>
                          <span className={styles.meta}>Archived</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRestore(org.id)}
                          disabled={restoring}
                          className={styles.decline}
                        >
                          {restoring && <Spinner />}
                          Restore
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </details>
            )}
          </div>
        )}
      </main>
    </div>
  )
}