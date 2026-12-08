// src/context/PermissionsContext.jsx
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

const PermissionsContext = createContext(null)

const STALE_MS = 5 * 60 * 1000
const IDLE = {
  orgId: null,
  status: 'idle',
  data: null,
  error: null,
}

// localStorage key — aligned with AuthContext.purgeSessionCaches(),
// which clears any key starting with "permissions:" on logout.
const cacheKey = (orgId) => `permissions:${orgId}`

function readCache(orgId) {
  if (!orgId) return null
  try {
    const raw = localStorage.getItem(cacheKey(orgId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (!Array.isArray(parsed.permissions)) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(orgId, payload) {
  if (!orgId) return
  try {
    localStorage.setItem(cacheKey(orgId), JSON.stringify(payload))
  } catch {
    // ignore — quota, private mode
  }
}

function clearCache(orgId) {
  if (!orgId) return
  try {
    localStorage.removeItem(cacheKey(orgId))
  } catch {
    // ignore
  }
}

export function PermissionsProvider({ children }) {
  const { user, activeOrganization, isAuthenticated } = useAuth()
  const orgId = activeOrganization?.id ?? null
  const userId = user?.id ?? null

  const [state, setState] = useState(IDLE)
  const requestId = useRef(0)
  const lastFetched = useRef(0)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated || !orgId) return

      const id = ++requestId.current

      if (!silent) {
        const cached = readCache(orgId)
        setState({
          orgId,
          status: cached ? 'ready' : 'loading',
          data: cached,
          error: null,
        })
      }

      try {
        const res = await axios.get('/auth/me/dashboard', {
          params: { organizationId: orgId },
        })
        if (id !== requestId.current) return

        lastFetched.current = Date.now()
        const data = res.data || {}

        // Normalize the shape we expose; tolerate missing optional fields.
        const payload = {
          permissions: Array.isArray(data.permissions) ? data.permissions : [],
          membership: data.membership ?? null,
          branches: Array.isArray(data.branches) ? data.branches : [],
          products: Array.isArray(data.products) ? data.products : [],
          user: data.user ?? null,
          organization: data.organization ?? null,
        }

        writeCache(orgId, payload)
        setState({ orgId, status: 'ready', data: payload, error: null })
      } catch (err) {
        if (id !== requestId.current) return

        // Silent refresh must not wipe already-loaded data.
        if (silent) return

        // 401/403 on this endpoint means the session or membership is
        // no longer valid. The axios response interceptor already handles
        // the 401 → refresh → /login path, so we just surface an error.
        const body = err?.response?.data
        setState({
          orgId,
          status: 'error',
          data: null,
          error: {
            status: err?.response?.status ?? null,
            message:
              body?.error ||
              body?.message ||
              (err?.response
                ? 'Could not load your permissions.'
                : "Can't reach the server. Check your connection."),
          },
        })
      }
    },
    [isAuthenticated, orgId]
  )

  // Resolve on login / org switch. Clear stale cache on user change.
  useEffect(() => {
    if (!isAuthenticated || !orgId) {
      requestId.current += 1
      setState(IDLE)
      return
    }
    load()
  }, [isAuthenticated, orgId, userId, load])

  // Clear cache for the *previous* org when the org changes, so a
  // departed-org's permission set can't be reused if the user returns.
  const prevOrgIdRef = useRef(null)
  useEffect(() => {
    if (prevOrgIdRef.current && prevOrgIdRef.current !== orgId) {
      clearCache(prevOrgIdRef.current)
    }
    prevOrgIdRef.current = orgId
  }, [orgId])

  // Silent re-resolve on tab focus after staleness.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastFetched.current > STALE_MS) load({ silent: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () =>
      document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  // Ignore anything resolved for a previous org.
  const current = state.orgId === orgId ? state : IDLE
  const data = current.data
  const permissions = useMemo(
    () => data?.permissions ?? [],
    [data]
  )

  const hasPermission = useCallback(
    (perm) => {
      if (!perm) return false
      if (permissions.includes('*')) return true
      return permissions.includes(perm)
    },
    [permissions]
  )

  const hasAnyOf = useCallback(
    (perms) => {
      if (!Array.isArray(perms) || perms.length === 0) return false
      if (permissions.includes('*')) return true
      return perms.some((p) => permissions.includes(p))
    },
    [permissions]
  )

  const hasAllOf = useCallback(
    (perms) => {
      if (!Array.isArray(perms) || perms.length === 0) return false
      if (permissions.includes('*')) return true
      return perms.every((p) => permissions.includes(p))
    },
    [permissions]
  )

  const value = useMemo(
    () => ({
      status: current.status,
      error: current.error,
      loading:
        current.status === 'loading' || current.status === 'idle',
      data,
      permissions,
      membership: data?.membership ?? null,
      branches: data?.branches ?? [],
      products: data?.products ?? [],
      hasPermission,
      hasAnyOf,
      hasAllOf,
      reload: load,
    }),
    [
      current.status,
      current.error,
      data,
      permissions,
      hasPermission,
      hasAnyOf,
      hasAllOf,
      load,
    ]
  )

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  )
}

export function usePermissions() {
  const ctx = useContext(PermissionsContext)
  if (!ctx) {
    throw new Error('usePermissions must be used within a PermissionsProvider')
  }
  return ctx
}