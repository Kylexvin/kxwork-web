// src/pages/dashboard/dashboardViews.js

export const VIEW_META = {
  admin: {
    label: 'Admin',
    hint: 'Setup and configuration',
    path: '/dashboard/admin',
  },
  org: {
    label: 'Organization',
    hint: 'People operations',
    path: '/dashboard/org',
  },
  manager: {
    label: 'My team',
    hint: 'Your direct reports',
    path: '/dashboard/manager',
  },
  employee: {
    label: 'My work',
    hint: 'Your profile and schedule',
    path: '/dashboard/employee',
  },
}

export const pathForLanding = (landing) =>
  VIEW_META[landing]?.path ??
  (landing === 'pending' ? '/pending' : '/no-access')

export const isSubscriptionCode = (code) =>
  typeof code === 'string' &&
  (code === 'NO_SUBSCRIPTION' || code.startsWith('SUBSCRIPTION_'))

const rememberedKey = (userId, orgId) => `kxwork:view:${userId}:${orgId}`

export function readRemembered(userId, orgId) {
  if (!userId || !orgId) return null
  try {
    return localStorage.getItem(rememberedKey(userId, orgId))
  } catch {
    return null
  }
}

export function writeRemembered(userId, orgId, view) {
  if (!userId || !orgId) return
  try {
    localStorage.setItem(rememberedKey(userId, orgId), view)
  } catch {
    // ignore
  }
}