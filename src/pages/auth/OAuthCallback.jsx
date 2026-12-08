// src/pages/auth/OAuthCallback.jsx
//kxwork OAuth callback page. This page is used to handle the OAuth callback from the KXBYTE platform. It exchanges the authorization code for an access token and refresh token, and then sets the authentication data in the AuthContext. If the OAuth flow was initiated from a popup window, it will post a message back to the opener window with the authentication data or an error message. If the flow was initiated from a regular navigation, it will redirect the user to the appropriate page based on the authentication result.
import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../../context/AuthContext'

export default function OAuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { setAuthData } = useAuth()
  const hasRun = useRef(false)

  useEffect(() => {
    if (hasRun.current) return
    hasRun.current = true

    const code = searchParams.get('code')
    const error = searchParams.get('error')
    const origin = window.location.origin

    const postToOpener = (payload) => {
      if (!window.opener) return false
      try {
        window.opener.postMessage(payload, origin)
        return true
      } catch {
        return false
      }
    }

    const closeSoon = () => setTimeout(() => window.close(), 100)

    if (error) {
      if (!postToOpener({ type: 'KXBYTE_LOGIN_ERROR', error })) {
        navigate(`/login?error=${encodeURIComponent(error)}`)
      } else {
        closeSoon()
      }
      return
    }

    if (!code) {
      const msg = 'No authorization code provided'
      if (!postToOpener({ type: 'KXBYTE_LOGIN_ERROR', error: msg })) {
        navigate('/login')
      } else {
        closeSoon()
      }
      return
    }

    axios
      .post(
        '/auth/oauth/token',
        { code, client_id: 'kxwork' },
        { skipAuth: true }
      )
      .then((response) => {
        const {
          access_token,
          refresh_token,
          user,
          organizations,
        } = response.data || {}

        if (!access_token) {
          const msg = 'Token exchange failed'
          if (!postToOpener({ type: 'KXBYTE_LOGIN_ERROR', error: msg })) {
            navigate(`/login?error=${encodeURIComponent(msg)}`)
          } else {
            closeSoon()
          }
          return
        }

        setAuthData(user, access_token, refresh_token, organizations || [])

        if (window.opener) {
          const delivered = postToOpener({
            type: 'KXBYTE_LOGIN_SUCCESS',
            data: {
              accessToken: access_token,
              refreshToken: refresh_token,
              user,
              organizations: organizations || [],
            },
          })
          if (delivered) closeSoon()
          else navigate('/select-org')
        } else {
          navigate('/select-org')
        }
      })
      .catch((err) => {
        const raw =
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message
        const msg =
          typeof raw === 'string' && raw.trim() ? raw : 'Token exchange failed'
        if (!postToOpener({ type: 'KXBYTE_LOGIN_ERROR', error: msg })) {
          navigate(`/login?error=${encodeURIComponent(msg)}`)
        } else {
          closeSoon()
        }
      })
  }, [searchParams, navigate, setAuthData])

  return (
    <div style={{ padding: 48, textAlign: 'center' }}>
      <p>Completing sign-in…</p>
    </div>
  )
}