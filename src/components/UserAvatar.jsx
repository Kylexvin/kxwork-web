// src/components/UserAvatar.jsx
import { useState } from 'react'

const API_BASE =
  import.meta.env.VITE_API_URL || 'https://kxbyte.onrender.com/api/v1'

export default function UserAvatar({
  userId,
  initials = '?',
  background,
  size = 40,
  className = '',
}) {
  const [failed, setFailed] = useState(false)

  if (!userId || failed) {
    return (
      <span
        className={className}
        style={{
          background,
          width: size,
          height: size,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '50%',
          fontWeight: 700,
          fontSize: Math.round(size * 0.32),
          color: '#0a1130',
        }}
        aria-hidden="true"
      >
        {initials}
      </span>
    )
  }

  return (
    <img
      src={`${API_BASE}/users/${userId}/avatar`}
      alt=""
      width={size}
      height={size}
      className={className}
      style={{ borderRadius: '50%', objectFit: 'cover', display: 'block' }}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}