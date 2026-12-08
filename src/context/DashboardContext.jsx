// src/context/DashboardContext.jsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import axios from 'axios'
import { useAuth } from './AuthContext'
import {
  isSubscriptionCode,
  readRemembered,
  writeRemembered,
} from '../pages/dashboard/helpers'

const DashboardContext = createContext(null)

const STALE_MS = 5 * 60 * 1000
const IDLE = { orgId: null, status: 'idle', data: null, error: null }

export function DashboardProvider({ children }) {
  const { user, activeOrganization, isAuthenticated } = useAuth()
  const orgId = activeOrganization?.id ?? null
  const userId = user?.id ?? null

  const [state, setState] = useState(IDLE)
  const [remembered, setRemembered] = useState(null)
  const requestId = useRef(0)
  const lastFetched = useRef(0)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated || !orgId) return
      const id = ++requestId.current
      if (!silent) {
        setState({ orgId, status: 'loading', data: null, error: null })
      }

      try {
        const res = await axios.get(
          `/organizations/${orgId}/kxwork/dashboard-context`
        )
        if (id !== requestId.current) return
        lastFetched.current = Date.now()
        setState({ orgId, status: 'ready', data: res.data, error: null })
      } catch (err) {
        if (id !== requestId.current) return
        const body = err?.response?.data

        if (err?.response?.status === 403 && isSubscriptionCode(body?.code)) {
          setState({
            orgId,
            status: 'subscription',
            data: null,
            error: { code: body.code, message: body.error },
          })
          return
        }

        // A failed background refresh keeps the last good data
        if (silent) return

        setState({
          orgId,
          status: 'error',
          data: null,
          error: {
            message:
              body?.error ||
              body?.message ||
              (err?.response
                ? 'Something went wrong on our side.'
                : "Can't reach the server. Check your connection."),
          },
        })
      }
    },
    [isAuthenticated, orgId]
  )

  // Resolve on login / org switch
  useEffect(() => {
    if (!isAuthenticated || !orgId) {
      requestId.current += 1
      setState(IDLE)
      setRemembered(null)
      return
    }
    setRemembered(readRemembered(userId, orgId))
    load()
  }, [isAuthenticated, orgId, userId, load])

  // Silent re-resolve when the tab regains focus after 5+ minutes
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastFetched.current > STALE_MS) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  const rememberView = useCallback(
    (view) => {
      writeRemembered(userId, orgId, view)
      setRemembered(view)
    },
    [userId, orgId]
  )

  // Ignore anything resolved for a previous org
  const current = state.orgId === orgId ? state : IDLE
  const data = current.data
  const available = useMemo(() => data?.available ?? [], [data])
  const landing = data
    ? available.includes(remembered)
      ? remembered
      : data.landing
    : null

  const value = useMemo(
    () => ({
      status: current.status,
      error: current.error,
      data,
      available,
      landing,
      banner: data?.banner ?? null,
      message: data?.message ?? null,
      rememberView,
      reload: load,
    }),
    [current.status, current.error, data, available, landing, rememberView, load]
  )

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    throw new Error('useDashboard must be used within a DashboardProvider')
  }
  return ctx
}