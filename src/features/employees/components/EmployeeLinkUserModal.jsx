// src/features/employees/components/EmployeeLinkUserModal.jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Search, User as UserIcon, Check, Link as LinkIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  useOrgMembers,
  useEmployees,
  useLinkEmployeeUser,
} from '../employee.hooks'
import styles from './EmployeeLinkUserModal.module.css'

const AVATAR_BGS = ['#E8C5B8', '#C9CFE8', '#E3CDBA', '#CFE8DC', '#E8DCC0', '#D5C9E8']

function avatarFor(seed = '') {
  let h = 0
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_BGS[h % AVATAR_BGS.length]
}

function memberLabel(member) {
  const u = member.user || {}
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || 'User'
}

function memberInitials(member) {
  const u = member.user || {}
  return (
    ((u.firstName?.[0] || '') + (u.lastName?.[0] || '')).toUpperCase() ||
    u.email?.[0]?.toUpperCase() ||
    '?'
  )
}

export default function EmployeeLinkUserModal({
  orgId,
  employee,
  open,
  onClose,
}) {
  const dialogRef = useRef(null)

  // Only fetch while the modal is open (a null org disables the queries)
  const pickerOrg = open ? orgId : null

  // All org members (potential link targets)
  const membersQuery = useOrgMembers(pickerOrg)
  // All employees that already have a linked user — to exclude those members
  const linkedEmployeesQuery = useEmployees(pickerOrg, {
    isLinked: true,
    limit: 1000,
    offset: 0,
  })

  const linkMutation = useLinkEmployeeUser(orgId, employee?.id)

  const [search, setSearch] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState(null)
  const [error, setError] = useState('')

  // Reset on open
  useEffect(() => {
    if (!open) return
    setSearch('')
    setSelectedMemberId(null)
    setError('')
    linkMutation.reset?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Native dialog
  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) dlg.showModal()
    else if (!open && dlg.open) dlg.close()
  }, [open])

  // Available members: active + has userId + not already linked to any employee
  const availableMembers = useMemo(() => {
    const members = membersQuery.data ?? []
    const linkedEmployees = linkedEmployeesQuery.data?.items ?? []
    const linkedUserIds = new Set(
      linkedEmployees.map((e) => e.userId).filter(Boolean)
    )
    // Also exclude the current employee's userId (defensive — shouldn't be
    // here since State 2 guarantees !employee.user, but belt-and-braces)
    if (employee?.userId) linkedUserIds.add(employee.userId)

    return members.filter(
      (m) => m.isActive !== false && m.userId && !linkedUserIds.has(m.userId)
    )
  }, [membersQuery.data, linkedEmployeesQuery.data, employee?.userId])

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return availableMembers
    return availableMembers.filter((m) => {
      const u = m.user || {}
      const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase()
      const email = (u.email || '').toLowerCase()
      return name.includes(q) || email.includes(q)
    })
  }, [availableMembers, search])

  const selectedMember = useMemo(
    () => availableMembers.find((m) => m.id === selectedMemberId) || null,
    [availableMembers, selectedMemberId]
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!selectedMember?.userId) {
      setError('Select a member to link.')
      return
    }

    try {
      await linkMutation.mutateAsync(selectedMember.userId)
      toast.success(`Linked to ${memberLabel(selectedMember)}`)
      onClose?.()
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Could not link user.'
      if (status === 404) {
        msg = data?.error || 'Employee not found.'
      } else if (status === 400) {
        msg = data?.error || 'User is not a member of this organization.'
      } else if (status === 409) {
        msg =
          data?.error ||
          'This user is already linked to another employee in this organization.'
      } else if (status === 403) {
        msg = "You don't have permission to link Suite identities."
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  if (!employee) return null

  const submitting = linkMutation.isPending
  const loading = membersQuery.isLoading || linkedEmployeesQuery.isLoading
  const loadFailed = membersQuery.isError || linkedEmployeesQuery.isError
  const showSearch = availableMembers.length > 6
  const fullName =
    [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
    'Unnamed'

  const retry = () => {
    if (membersQuery.isError) membersQuery.refetch()
    if (linkedEmployeesQuery.isError) linkedEmployeesQuery.refetch()
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onClose={() => onClose?.()}
      onCancel={(e) => {
        if (submitting) e.preventDefault()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !submitting) {
          dialogRef.current?.close()
        }
      }}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <header className={styles.header}>
          <span className={styles.iconWrap}>
            <LinkIcon size={22} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>Link existing user</h2>
            <p className={styles.subtitle}>
              {fullName}
              {employee.employeeNumber && (
                <>
                  {' · '}
                  <span className={styles.mono}>{employee.employeeNumber}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => dialogRef.current?.close()}
            disabled={submitting}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <div className={styles.body}>
          <p className={styles.intro}>
            Choose an organization member to link to {employee.firstName}&apos;s
            employee record. Only members who aren&apos;t already linked to an
            employee are shown.
          </p>

          {loading ? (
            <div className={styles.skelList} aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={styles.skelRow} style={{ '--i': i }}>
                  <div className={`${styles.skel} ${styles.skelAvatar}`} />
                  <div className={styles.skelLines}>
                    <div className={`${styles.skel} ${styles.skelLine}`} />
                    <div className={`${styles.skel} ${styles.skelLineShort}`} />
                  </div>
                </div>
              ))}
            </div>
          ) : loadFailed ? (
            <div className={styles.emptyState}>
              <UserIcon size={26} strokeWidth={1.8} />
              <p className={styles.emptyTitle}>Couldn&apos;t load members</p>
              <button type="button" className={styles.ghostBtn} onClick={retry}>
                Retry
              </button>
            </div>
          ) : availableMembers.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>
                <UserIcon size={24} strokeWidth={1.8} />
              </span>
              <p className={styles.emptyTitle}>No available members</p>
              <p className={styles.emptyHint}>
                All organization members are already linked to employees. Send
                an invitation instead, or add a new member to the organization.
              </p>
            </div>
          ) : (
            <>
              {showSearch && (
                <div className={styles.searchWrap}>
                  <Search
                    size={16}
                    className={styles.searchIcon}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    className={styles.searchInput}
                    placeholder="Search members by name or email"
                    aria-label="Search members"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    disabled={submitting}
                  />
                </div>
              )}

              <div className={styles.memberList} role="radiogroup">
                {filteredMembers.length === 0 ? (
                  <div className={styles.placeholder}>
                    No members match &ldquo;{search}&rdquo;
                  </div>
                ) : (
                  filteredMembers.map((member, i) => {
                    const isSelected = selectedMemberId === member.id
                    const u = member.user || {}
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`${styles.memberRow} ${
                          isSelected ? styles.memberRowSelected : ''
                        }`}
                        style={{ '--i': Math.min(i, 10) }}
                        onClick={() => setSelectedMemberId(member.id)}
                        disabled={submitting}
                      >
                        <span
                          className={styles.avatar}
                          style={{ background: avatarFor(member.id) }}
                        >
                          {memberInitials(member)}
                        </span>
                        <span className={styles.memberInfo}>
                          <span className={styles.memberName}>
                            {memberLabel(member)}
                          </span>
                          {u.email && (
                            <span className={styles.memberEmail}>{u.email}</span>
                          )}
                        </span>
                        <span className={styles.radio} aria-hidden="true">
                          {isSelected && <Check size={12} strokeWidth={3.4} />}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>

              <div className={styles.summary}>
                {availableMembers.length} available member
                {availableMembers.length === 1 ? '' : 's'}
              </div>
            </>
          )}
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={() => dialogRef.current?.close()}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.primaryBtn}
            disabled={submitting || !selectedMember || loading}
          >
            {submitting && <span className={styles.spinner} aria-hidden="true" />}
            {submitting ? 'Linking…' : 'Link user'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}