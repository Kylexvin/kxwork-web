// src/context/AuthContext.jsx
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react'
import axios from 'axios'

export const AuthContext = createContext(null)

function safeLocalStorageGet(key, defaultValue) {
  if (typeof window === 'undefined') return defaultValue
  const stored = localStorage.getItem(key)
  if (!stored || stored === 'undefined' || stored === 'null') return defaultValue

  if (typeof defaultValue === 'string') {
    return stored
  }

  try {
    const parsed = JSON.parse(stored)
    return parsed !== null && parsed !== undefined ? parsed : defaultValue
  } catch {
    return stored
  }
}

// Purge per-org caches on real logout / session failure.
function purgeSessionCaches() {
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('permissions:')) {
        localStorage.removeItem(key)
      }
    })
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => safeLocalStorageGet('user', null))
  const [accessToken, setAccessToken] = useState(() =>
    safeLocalStorageGet('accessToken', null)
  )
  const [refreshToken, setRefreshToken] = useState(() =>
    safeLocalStorageGet('refreshToken', null)
  )
  const [organizations, setOrganizations] = useState(() =>
    safeLocalStorageGet('organizations', [])
  )
  const [branches, setBranches] = useState(() =>
    safeLocalStorageGet('branches', [])
  )
  const [activeOrganization, setActiveOrganizationState] = useState(() =>
    safeLocalStorageGet('activeOrganization', null)
  )
  const [activeBranch, setActiveBranchState] = useState(() =>
    safeLocalStorageGet('activeBranch', null)
  )
  const [isLoading, setIsLoading] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)
  const [error, setError] = useState(null)
  const [isOffline, setIsOffline] = useState(false)
  const authInitialized = useRef(false)

  // Keep axios bearer header in sync with token state.
  useEffect(() => {
    if (accessToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [accessToken])

  // Load Branches for an organization
  const loadBranches = useCallback(async (orgId) => {
    try {
      const response = await axios.get(`/organizations/${orgId}/branches/my`)
      const fetchedBranches = response.data.branches || []
      setBranches(fetchedBranches)
      localStorage.setItem('branches', JSON.stringify(fetchedBranches))
      return fetchedBranches
    } catch (err) {
      console.error('Failed to load branches:', err)
      throw err
    }
  }, [])

  // Set Active Organization
  const setActiveOrganization = useCallback(
    async (orgId, isLogin = false, orgOverride = null) => {
      setIsLoading(true)
      setIsSwitching(true)
      setError(null)

      try {
        const org = orgOverride || organizations.find((o) => o.id === orgId)
        if (!org) {
          throw new Error('Organization not found')
        }

        setActiveOrganizationState(org)
        localStorage.setItem('activeOrganization', JSON.stringify(org))

        const response = await axios.get(`/organizations/${orgId}/branches/my`)
        const fetchedBranches = response.data.branches || []

        setBranches(fetchedBranches)
        localStorage.setItem('branches', JSON.stringify(fetchedBranches))

        if (fetchedBranches.length > 0) {
          const active =
            fetchedBranches.find((b) => b.isActive !== false) ||
            fetchedBranches[0]
          setActiveBranchState(active)
          localStorage.setItem('activeBranch', JSON.stringify(active))
        } else {
          setActiveBranchState(null)
          localStorage.removeItem('activeBranch')
        }

        return fetchedBranches
      } catch (err) {
        const message =
          err.response?.data?.message || 'Failed to load organization'
        setError(message)
        throw new Error(message)
      } finally {
        setIsLoading(false)
        setIsSwitching(false)
      }
    },
    [organizations]
  )

  // Set Active Branch
  const setActiveBranch = useCallback(
    async (branch) => {
      if (!branch) {
        setActiveBranchState(null)
        localStorage.removeItem('activeBranch')
        return
      }

      const hasAccess = branches.some((b) => b.id === branch.id)
      if (!hasAccess) {
        console.warn('User does not have access to branch:', branch.id)
        return
      }

      setActiveBranchState(branch)
      localStorage.setItem('activeBranch', JSON.stringify(branch))
    },
    [branches]
  )

  // Append a newly created organization to the local list
  const addOrganization = useCallback((org) => {
    if (!org?.id) return
    setOrganizations((prev) => {
      if (prev.some((o) => o.id === org.id)) return prev
      const next = [...prev, org]
      localStorage.setItem('organizations', JSON.stringify(next))
      return next
    })
  }, [])

  // Login
  const login = useCallback(
    async (email, password) => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await axios.post('/auth/login', { email, password })
        const { user, accessToken, refreshToken, organizations } =
          response.data

        setUser(user)
        setAccessToken(accessToken)
        setRefreshToken(refreshToken)
        setOrganizations(organizations || [])

        localStorage.setItem('user', JSON.stringify(user))
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem(
          'organizations',
          JSON.stringify(organizations || [])
        )

        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`

        if (organizations && organizations.length === 1) {
          await setActiveOrganization(organizations[0].id, true)
        }

        setIsOffline(false)
        return { hasOrganizations: organizations && organizations.length > 0 }
      } catch (err) {
        const message =
          err.response?.data?.error ||
          err.response?.data?.message ||
          'Login failed'
        setError(message)
        throw new Error(message)
      } finally {
        setIsLoading(false)
      }
    },
    [setActiveOrganization]
  )

  // Logout
  const handleLogout = useCallback(async () => {
    try {
      if (refreshToken) {
        await axios.post('/auth/logout', { refreshToken })
      }
    } catch {
      // ignore
    } finally {
      setUser(null)
      setAccessToken(null)
      setRefreshToken(null)
      setOrganizations([])
      setBranches([])
      setActiveOrganizationState(null)
      setActiveBranchState(null)
      setError(null)
      setIsOffline(false)

      localStorage.removeItem('user')
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('organizations')
      localStorage.removeItem('branches')
      localStorage.removeItem('activeOrganization')
      localStorage.removeItem('activeBranch')

      purgeSessionCaches()

      delete axios.defaults.headers.common['Authorization']
    }
  }, [refreshToken])

  // Set auth data (used by OAuth callback)
  const setAuthData = useCallback(
    (user, accessToken, refreshToken, organizations) => {
      setUser(user)
      setAccessToken(accessToken)
      setRefreshToken(refreshToken)
      setOrganizations(organizations || [])

      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
      localStorage.setItem('organizations', JSON.stringify(organizations || []))

      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
      setIsOffline(false)
    },
    []
  )

  // Refresh current user profile
  const refreshUser = useCallback(async () => {
    try {
      const response = await axios.get('/auth/me')
      const freshUser = response.data
      setUser(freshUser)
      localStorage.setItem('user', JSON.stringify(freshUser))
      return freshUser
    } catch (err) {
      console.error('Failed to refresh user:', err)
      throw err
    }
  }, [])

  // Log out of all devices, then clear local state
  const logoutAllDevices = useCallback(async () => {
    try {
      await axios.post('/auth/logout-all')
    } catch {
      // ignore
    } finally {
      await handleLogout()
    }
  }, [handleLogout])

  // Session validation on mount
  useEffect(() => {
    if (authInitialized.current) return
    authInitialized.current = true

    const validateSession = async () => {
      const token = localStorage.getItem('accessToken')
      const refresh = localStorage.getItem('refreshToken')

      if (!token || !refresh) return

      try {
        await axios.get('/auth/me', { timeout: 5000 })
        setIsOffline(false)
      } catch (error) {
        if (!error.response) {
          console.warn('Session check failed — offline, keeping session as-is')
          setIsOffline(true)
          return
        }

        if (error.response?.status === 401 || error.response?.status === 403) {
          try {
            const response = await axios.post('/auth/refresh', {
              refreshToken: refresh,
            })
            const { accessToken: newToken } = response.data
            localStorage.setItem('accessToken', newToken)
            setAccessToken(newToken)
            axios.defaults.headers.common['Authorization'] =
              `Bearer ${newToken}`
            setIsOffline(false)
          } catch (refreshError) {
            if (!refreshError.response) {
              console.warn(
                'Token refresh failed — offline, keeping session as-is'
              )
              setIsOffline(true)
              return
            }
            handleLogout()
          }
        } else {
          console.warn('Session validation error:', error.message)
          setIsOffline(true)
        }
      }
    }

    const storedUser = localStorage.getItem('user')
    const storedToken = localStorage.getItem('accessToken')
    const storedRefresh = localStorage.getItem('refreshToken')
    const storedOrgs = localStorage.getItem('organizations')
    const storedBranches = localStorage.getItem('branches')
    const storedActive = localStorage.getItem('activeOrganization')
    const storedActiveBranch = localStorage.getItem('activeBranch')

    if (storedToken) setAccessToken(storedToken)
    if (storedRefresh) setRefreshToken(storedRefresh)
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch {
        /* ignore */
      }
    }
    if (storedOrgs) {
      try {
        setOrganizations(JSON.parse(storedOrgs))
      } catch {
        /* ignore */
      }
    }
    if (storedBranches) {
      try {
        setBranches(JSON.parse(storedBranches))
      } catch {
        /* ignore */
      }
    }
    if (storedActive) {
      try {
        setActiveOrganizationState(JSON.parse(storedActive))
      } catch {
        /* ignore */
      }
    }
    if (storedActiveBranch) {
      try {
        setActiveBranchState(JSON.parse(storedActiveBranch))
      } catch {
        /* ignore */
      }
    }

    if (storedToken) {
      validateSession()
    }
  }, [handleLogout])

  const clearError = useCallback(() => setError(null), [])

  const isAuthenticated = !!user && !!accessToken

  const value = useMemo(
    () => ({
      user,
      accessToken,
      refreshToken,
      organizations,
      branches,
      activeOrganization,
      activeBranch,
      isLoading,
      isSwitching,
      error,
      isOffline,
      isAuthenticated,
      login,
      logout: handleLogout,
      logoutAllDevices,
      refreshUser,
      setAuthData,
      setActiveOrganization,
      setActiveBranch,
      setBranches,
      loadBranches,
      addOrganization,
      clearError,
      setIsOffline,
    }),
    [
      user,
      accessToken,
      refreshToken,
      organizations,
      branches,
      activeOrganization,
      activeBranch,
      isLoading,
      isSwitching,
      error,
      isOffline,
      isAuthenticated,
      login,
      handleLogout,
      logoutAllDevices,
      refreshUser,
      setAuthData,
      setActiveOrganization,
      setActiveBranch,
      loadBranches,
      addOrganization,
      clearError,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}