// src/features/employees/components/EmployeeBranchesModal.jsx
//
// NOTE on hard-deleted branches: KxWorkEmployeeBranch.branchId has
// onDelete: Cascade. If a branch is hard-deleted at the platform level,
// the assignment row vanishes with no history entry. This modal cannot
// recover or display that. Assume soft-delete (isActive: false) only.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, MapPin, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useOrgBranches, useUpdateEmployeeBranches } from '../employee.hooks'
import styles from './EmployeeBranchesModal.module.css'

export default function EmployeeBranchesModal({
  orgId,
  employee,
  open,
  onClose,
}) {
  const dialogRef = useRef(null)
  // Only fetch while the modal is open (a null org disables the query)
  const branchesQuery = useOrgBranches(open ? orgId : null)
  const updateMutation = useUpdateEmployeeBranches(orgId, employee?.id)

  const [selected, setSelected] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  // Seed on open — IMPORTANT: includes inactive-assigned branch ids too,
  // so preserving them is the default. Only explicit Remove drops them.
  useEffect(() => {
    if (!open || !employee) return
    setSelected(new Set((employee.branchAssignments || []).map((ba) => ba.branchId)))
    setSearch('')
    setError('')
    updateMutation.reset?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employee?.id])

  // Native dialog open/close
  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) dlg.showModal()
    else if (!open && dlg.open) dlg.close()
  }, [open])

  // Original branch ids (for diff)
  const original = useMemo(
    () => new Set((employee?.branchAssignments || []).map((ba) => ba.branchId)),
    [employee]
  )

  const allBranches = useMemo(
    () => branchesQuery.data?.items ?? [],
    [branchesQuery.data]
  )

  const activeBranches = useMemo(
    () => allBranches.filter((b) => b.isActive !== false),
    [allBranches]
  )

  // Inactive branches the employee is currently assigned to. They are
  // preserved by default and only leave via the explicit Remove button.
  const inactiveAssigned = useMemo(
    () =>
      allBranches.filter(
        (b) => b.isActive === false && original.has(b.id)
      ),
    [allBranches, original]
  )

  const filteredActive = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return activeBranches
    return activeBranches.filter(
      (b) =>
        b.name?.toLowerCase().includes(q) || b.code?.toLowerCase().includes(q)
    )
  }, [activeBranches, search])

  const diff = useMemo(() => {
    let added = 0
    let removed = 0
    for (const id of selected) if (!original.has(id)) added += 1
    for (const id of original) if (!selected.has(id)) removed += 1
    return { added, removed, total: added + removed }
  }, [selected, original])

  const toggle = (branchId) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(branchId)) next.delete(branchId)
      else next.add(branchId)
      return next
    })
  }

  const removeInactive = (branchId) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(branchId)
      return next
    })
  }

  const restoreInactive = (branchId) => {
    setSelected((prev) => new Set(prev).add(branchId))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (diff.total === 0) return

    try {
      await updateMutation.mutateAsync([...selected])
      toast.success('Branch assignments updated')
      onClose?.()
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Could not update branch assignments.'
      if (status === 400) {
        msg = data?.error || data?.message || 'Some branches are invalid.'
      } else if (status === 403) {
        msg = "You don't have permission to manage branch assignments."
      } else if (status === 409) {
        msg = data?.error || 'This employee cannot be modified.'
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  if (!employee) return null

  const submitting = updateMutation.isPending
  const loading = branchesQuery.isLoading
  const hasAnyBranches = activeBranches.length > 0 || inactiveAssigned.length > 0
  const fullName =
    [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
    'Unnamed'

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
            <MapPin size={22} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>Branch assignments</h2>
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
            Select which branches {employee.firstName} is assigned to work at.
            Empty means no branch restriction — the employee is governed by
            organization-wide schedules.
          </p>

          {loading ? (
            <div className={styles.skelList} aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={styles.skelRow} style={{ '--i': i }}>
                  <div className={`${styles.skel} ${styles.skelBox}`} />
                  <div className={`${styles.skel} ${styles.skelLine}`} />
                </div>
              ))}
            </div>
          ) : !hasAnyBranches ? (
            <div className={styles.placeholder}>
              No active branches in this organization.
            </div>
          ) : (
            <>
              {inactiveAssigned.length > 0 && (
                <section className={styles.inactiveSection}>
                  <h3 className={styles.sectionTitle}>
                    Currently assigned (inactive)
                  </h3>
                  <p className={styles.inactiveHint}>
                    These branches are deactivated. They stay assigned unless
                    you remove them.
                  </p>
                  <ul className={styles.inactiveList}>
                    {inactiveAssigned.map((branch) => {
                      const pending = !selected.has(branch.id)
                      return (
                        <li
                          key={branch.id}
                          className={`${styles.inactiveRow} ${
                            pending ? styles.inactiveRowPending : ''
                          }`}
                        >
                          <span className={styles.branchIcon}>
                            <MapPin size={16} strokeWidth={2} />
                          </span>
                          <span className={styles.branchInfo}>
                            <span className={styles.branchName}>{branch.name}</span>
                            {branch.code && (
                              <span className={styles.branchCode}>{branch.code}</span>
                            )}
                          </span>
                          {pending ? (
                            <>
                              <span className={styles.pendingBadge}>
                                Will be removed
                              </span>
                              <button
                                type="button"
                                className={styles.undoBtn}
                                onClick={() => restoreInactive(branch.id)}
                                disabled={submitting}
                              >
                                <RotateCcw size={13} strokeWidth={2.2} />
                                Undo
                              </button>
                            </>
                          ) : (
                            <>
                              <span className={styles.inactiveBadge}>Inactive</span>
                              <button
                                type="button"
                                className={styles.removeBtn}
                                onClick={() => removeInactive(branch.id)}
                                disabled={submitting}
                                title="Remove assignment to this inactive branch"
                              >
                                <Trash2 size={13} strokeWidth={2} />
                                Remove
                              </button>
                            </>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              <section>
                {inactiveAssigned.length > 0 && activeBranches.length > 0 && (
                  <h3 className={styles.sectionTitle}>Available branches</h3>
                )}

                {activeBranches.length === 0 ? (
                  <div className={styles.placeholder}>
                    No active branches in this organization.
                  </div>
                ) : (
                  <>
                    {activeBranches.length > 6 && (
                      <div className={styles.searchWrap}>
                        <Search
                          size={16}
                          className={styles.searchIcon}
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          className={styles.searchInput}
                          placeholder="Search branches by name or code"
                          aria-label="Search branches"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          disabled={submitting}
                        />
                      </div>
                    )}

                    <div className={styles.branchList} role="group">
                      {filteredActive.length === 0 ? (
                        <div className={styles.placeholder}>
                          No branches match &ldquo;{search}&rdquo;
                        </div>
                      ) : (
                        filteredActive.map((branch, i) => {
                          const checked = selected.has(branch.id)
                          return (
                            <label
                              key={branch.id}
                              className={`${styles.branchRow} ${
                                checked ? styles.branchRowChecked : ''
                              }`}
                              style={{ '--i': Math.min(i, 10) }}
                            >
                              <input
                                type="checkbox"
                                className={styles.srOnly}
                                checked={checked}
                                onChange={() => toggle(branch.id)}
                                disabled={submitting}
                              />
                              <span className={styles.box} aria-hidden="true">
                                <Check size={14} strokeWidth={3.2} />
                              </span>
                              <span className={styles.branchIcon}>
                                <MapPin size={16} strokeWidth={2} />
                              </span>
                              <span className={styles.branchInfo}>
                                <span className={styles.branchName}>
                                  {branch.name}
                                </span>
                                {branch.code && (
                                  <span className={styles.branchCode}>
                                    {branch.code}
                                  </span>
                                )}
                              </span>
                              {branch.isDefault && (
                                <span className={styles.defaultBadge}>Default</span>
                              )}
                            </label>
                          )
                        })
                      )}
                    </div>
                  </>
                )}
              </section>

              <div className={styles.summary}>
                {selected.size} branch{selected.size === 1 ? '' : 'es'} selected
              </div>
            </>
          )}
        </div>

        <footer className={styles.footer}>
          <span className={styles.diffHint}>
            {diff.total === 0 ? (
              'No changes'
            ) : (
              <>
                {diff.added > 0 && (
                  <span className={styles.diffAdd}>+{diff.added}</span>
                )}
                {diff.removed > 0 && (
                  <span className={styles.diffRemove}>−{diff.removed}</span>
                )}
                pending
              </>
            )}
          </span>
          <div className={styles.footerButtons}>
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
              disabled={submitting || diff.total === 0 || loading}
            >
              {submitting && <span className={styles.spinner} aria-hidden="true" />}
              {submitting ? 'Saving…' : 'Save branches'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}