// src/pages/auth/Login.jsx
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import kxworkLogo from '../../assets/logos/kxwork.jpg'
import kxbyteLogo from '../../assets/logos/logo.png'
import bgPhoto from '../../assets/login-bg.jpg'
import styles from './Login.module.css'

const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_BASE_URL || 'https://auth.kxbyte.co.ke'

const CLIENT_ID = 'kxwork'
const REDIRECT_URI = `${window.location.origin}/kx/kxwork/oauth/callback`

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login, isLoading, error, isAuthenticated, setAuthData } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')

  // Surface OAuth errors coming back through the URL (?error=...)
  useEffect(() => {
    const oauthError = searchParams.get('error')
    if (!oauthError) return
    if (oauthError === 'invalid_credentials') {
      setLocalError('Invalid email or password')
    } else if (oauthError === 'email_not_verified') {
      const e = searchParams.get('email')
      if (e) setEmail(e)
      setLocalError('Email not verified. Please check your inbox.')
    } else {
      setLocalError('Login failed')
    }
  }, [searchParams])

  // If already authenticated, bounce to org selection
  if (isAuthenticated) {
    navigate('/select-org', { replace: true })
    return null
  }

  const buildAuthUrl = (path) => {
    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
    })
    const state = searchParams.get('state')
    if (state) params.append('state', state)
    return `${AUTH_BASE_URL}/api/v1/auth/${path}?${params}`
  }

  const openPopup = (url) => {
    const w = 480
    const h = 640
    const left = window.screenX + (window.outerWidth - w) / 2
    const top = window.screenY + (window.outerHeight - h) / 2
    const popup = window.open(
      url,
      'KXBYTE Login',
      `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no,scrollbars=yes`
    )
    if (!popup) {
      window.location.href = url
      return
    }
    window._kxbytePopup = popup
  }

  // Listen for popup postMessage
  useEffect(() => {
    const handler = (event) => {
      if (event.data?.type === 'KXBYTE_LOGIN_SUCCESS') {
        const { data } = event.data
        setAuthData(
          data.user,
          data.accessToken,
          data.refreshToken,
          data.organizations || []
        )
        if (window._kxbytePopup && !window._kxbytePopup.closed) {
          window._kxbytePopup.close()
        }
        navigate('/select-org')
      }
      if (event.data?.type === 'KXBYTE_LOGIN_ERROR') {
        setLocalError(event.data.error || 'Login failed')
        if (window._kxbytePopup && !window._kxbytePopup.closed) {
          window._kxbytePopup.close()
        }
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [navigate, setAuthData])

  const handleKxbyteLogin = () =>
    openPopup(buildAuthUrl('oauth/authorize'))
  const handleRegister = () => openPopup(buildAuthUrl('register'))
  const handleForgotPassword = () =>
    openPopup(buildAuthUrl('forgot-password'))
  const handleSocialLogin = (provider) => openPopup(buildAuthUrl(provider))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    setSubmitting(true)
    try {
      const { hasOrganizations } = await login(email, password)
      if (hasOrganizations) {
        navigate('/select-org')
      } else {
        // No orgs — select-org shows the create form
        navigate('/select-org')
      }
    } catch {
      // error surfaced through context `error`
    } finally {
      setSubmitting(false)
    }
  }

  const busy = submitting || isLoading
  const shownError = localError || error

  return (
    <div className={styles.page}>
      <div
        className={styles.bg}
        style={{ backgroundImage: `url("${bgPhoto}")` }}
        aria-hidden="true"
      />
      <div className={styles.tint} aria-hidden="true" />
      <div className={styles.wash} aria-hidden="true" />

      <div className={styles.shell}>
        {/* Brand panel */}
        <section className={styles.brand}>
          <img
            src={kxworkLogo}
            alt="KxWork"
            className={styles.kxworkLogo}
          />

          <div className={styles.copy}>
            <h2 className={styles.headline}>
              Where teams
              <br />
              get work done.
            </h2>
            <p className={styles.sub}>
              Pick up tasks, clock in, check your shifts and request leave.
              Managers plan and keep things moving. Everyone else gets on
              with the work.
            </p>

            <ul className={styles.points}>
              <li>
                <span className={styles.dot} />
                <span>
                  <strong>Teammates:</strong> tasks, attendance, shifts and
                  leave
                </span>
              </li>
              <li>
                <span className={styles.dot} />
                <span>
                  <strong>Team leads:</strong> assign work and track progress
                </span>
              </li>
              <li>
                <span className={styles.dot} />
                <span>
                  <strong>Managers:</strong> people, projects and approvals
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Glass card */}
        <section className={styles.card}>
          <header className={styles.cardHead}>
            <h1 className={styles.title}>Sign in to KxWork</h1>
            <p className={styles.hint}>
              Welcome back. Sign in to see your work for today.
            </p>
          </header>

          {shownError && (
            <div className={styles.error} role="alert">
              {shownError}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@company.com"
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <div className={styles.labelRow}>
                <label htmlFor="password" className={styles.label}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className={styles.linkBtn}
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                className={styles.input}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className={styles.primary}
            >
              {busy && <span className={styles.spinner} aria-hidden="true" />}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>

            <div className={styles.divider}>
              <span>or</span>
            </div>

            <div className={styles.socialRow}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => handleSocialLogin('google')}
                disabled={busy}
              >
                Google
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
                  <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
                  <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
                  <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
                </svg>
              </button>

              <button
                type="button"
                className={styles.secondary}
                onClick={() => handleSocialLogin('github')}
                disabled={busy}
              >
                GitHub
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.15 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.62.24 2.85.12 3.15.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              className={styles.secondary}
              onClick={(e) => {
                if (!email && !password) {
                  e.preventDefault()
                  handleKxbyteLogin()
                }
              }}
            >
              <img
                src={kxbyteLogo}
                alt=""
                className={styles.kxbyteLogo}
              />
              Login with KXBYTE
            </button>
          </form>

          <p className={styles.footer}>
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={handleRegister}
              className={styles.linkBtn}
            >
              Sign up
            </button>
          </p>
        </section>
      </div>
    </div>
  )
}