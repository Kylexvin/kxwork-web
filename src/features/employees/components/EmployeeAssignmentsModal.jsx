// src/features/employees/components/EmployeeAssignmentsModal.jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Briefcase,
  Building2,
  ChevronDown,
  FileText,
  Network,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  useDepartments,
  usePositions,
  useEmploymentTypes,
  useEmployees,
  useUpdateEmployee,
} from '../employee.hooks'
import styles from './EmployeeAssignmentsModal.module.css'

const nameOf = (p) =>
  p?.name || [p?.firstName, p?.lastName].filter(Boolean).join(' ') || 'Unnamed'

function initialsOf(p) {
  const parts = nameOf(p).trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?'
}

function SelectField({ icon: Icon, label, value, onChange, options, fallback, disabled }) {
  const list = [...options]
  // Keep the current value visible even if it is no longer in the active list
  if (value && !list.some((o) => o.id === value) && fallback?.name) {
    list.unshift({ id: value, name: `${fallback.name} (inactive)` })
  }
  return (
    <label className={styles.field}>
      <span className={styles.label}>
        <Icon size={14} strokeWidth={2} aria-hidden="true" />
        {label}
      </span>
      <span className={styles.selectWrap}>
        <select
          className={styles.select}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || null)}
          disabled={disabled}
        >
          <option value="">None</option>
          {list.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          strokeWidth={2.4}
          className={styles.selectChevron}
          aria-hidden="true"
        />
      </span>
    </label>
  )
}

function ManagerPicker({ options, selected, onChange, disabled }) {
  const wrapRef = useRef(null)
  const listRef = useRef(null)
  const [q, setQ] = useState('')
  const [listOpen, setListOpen] = useState(false)
  const [active, setActive] = useState(0)

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const base = s
      ? options.filter(
          (e) =>
            nameOf(e).toLowerCase().includes(s) ||
            (e.employeeNumber || '').toLowerCase().includes(s) ||
            (e.email || '').toLowerCase().includes(s)
        )
      : options
    return base.slice(0, 50)
  }, [options, q])

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, listOpen])

  const pick = (emp) => {
    onChange(emp.id)
    setQ('')
    setListOpen(false)
  }

  if (selected) {
    return (
      <div className={styles.managerCard}>
        <span className={styles.miniAvatar}>{initialsOf(selected)}</span>
        <span className={styles.managerInfo}>
          <span className={styles.managerName}>{nameOf(selected)}</span>
          {selected.employeeNumber && (
            <span className={styles.managerMeta}>{selected.employeeNumber}</span>
          )}
        </span>
        <button
          type="button"
          className={styles.clearBtn}
          onClick={() => onChange(null)}
          disabled={disabled}
          aria-label="Remove manager"
        >
          <X size={15} strokeWidth={2.2} />
        </button>
      </div>
    )
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setListOpen(true)
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && listOpen && results[active]) {
      e.preventDefault()
      pick(results[active])
    } else if (e.key === 'Escape' && listOpen) {
      // Close the list, not the whole dialog
      e.preventDefault()
      setListOpen(false)
    }
  }

  return (
    <div
      ref={wrapRef}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget)) setListOpen(false)
      }}
    >
      <div className={styles.searchWrap}>
        <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          className={styles.searchInput}
          role="combobox"
          aria-expanded={listOpen}
          aria-controls="kxwork-manager-list"
          aria-autocomplete="list"
          placeholder="Search active employees"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
            setListOpen(true)
          }}
          onFocus={() => setListOpen(true)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          autoComplete="off"
        />
      </div>

      {listOpen && (
        <ul
          id="kxwork-manager-list"
          ref={listRef}
          className={styles.pickerList}
          role="listbox"
        >
          {results.length === 0 ? (
            <li className={styles.pickerEmpty}>No active employees match</li>
          ) : (
            results.map((emp, i) => (
              <li
                key={emp.id}
                role="option"
                aria-selected={i === active}
                className={`${styles.option} ${i === active ? styles.optionActive : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(emp)
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span className={styles.miniAvatar}>{initialsOf(emp)}</span>
                <span className={styles.managerInfo}>
                  <span className={styles.managerName}>{nameOf(emp)}</span>
                  <span className={styles.managerMeta}>{emp.employeeNumber}</span>
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

function FormSkeleton() {
  return (
    <div className={styles.skelWrap} aria-busy="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={styles.skelField} style={{ '--i': i }}>
          <div className={`${styles.skel} ${styles.skelLabel}`} />
          <div className={`${styles.skel} ${styles.skelInput}`} />
        </div>
      ))}
    </div>
  )
}

export default function EmployeeAssignmentsModal({
  orgId,
  employee,
  open,
  onClose,
}) {
  const dialogRef = useRef(null)

  // Pickers only fetch while the modal is open (a null org disables the query)
  const pickerOrg = open ? orgId : null

  const departmentsQuery = useDepartments(pickerOrg, { isActive: true, limit: 200 })
  const positionsQuery = usePositions(pickerOrg, { isActive: true, limit: 200 })
  const employmentTypesQuery = useEmploymentTypes(pickerOrg, {
    isActive: true,
    limit: 200,
  })
  const managersQuery = useEmployees(pickerOrg, {
    employmentState: 'ACTIVE',
    limit: 1000,
    offset: 0,
  })

  const updateMutation = useUpdateEmployee(orgId, employee?.id)

  const [form, setForm] = useState({
    departmentId: null,
    positionId: null,
    employmentTypeId: null,
    managerId: null,
    isPromotion: false,
  })
  const [error, setError] = useState('')

  // Seed form when the modal opens
  useEffect(() => {
    if (!open || !employee) return
    setForm({
      departmentId: employee.departmentId ?? null,
      positionId: employee.positionId ?? null,
      employmentTypeId: employee.employmentTypeId ?? null,
      managerId: employee.managerId ?? null,
      isPromotion: false,
    })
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

  const departments = departmentsQuery.data?.items ?? []
  const positions = positionsQuery.data?.items ?? []
  const employmentTypes = employmentTypesQuery.data?.items ?? []

  // Manager options: exclude self. No descendant filtering — backend
  // rejects cycles with a clear 400, which is acceptable UX.
  const managerOptions = useMemo(() => {
    const items = managersQuery.data?.items ?? []
    if (!employee?.id) return items
    return items.filter((e) => e.id !== employee.id)
  }, [managersQuery.data, employee?.id])

  const selectedManager = useMemo(() => {
    if (!form.managerId) return null
    const hit = managerOptions.find((e) => e.id === form.managerId)
    if (hit) return hit
    if (employee?.manager && employee.managerId === form.managerId) {
      return employee.manager
    }
    return { id: form.managerId, name: 'Selected manager' }
  }, [form.managerId, managerOptions, employee?.manager, employee?.managerId])

  // Diff + patch builder
  const patch = useMemo(() => {
    if (!employee) return {}
    const p = {}

    if (form.departmentId !== (employee.departmentId ?? null)) {
      p.departmentId = form.departmentId
    }
    if (form.positionId !== (employee.positionId ?? null)) {
      p.positionId = form.positionId
    }
    if (form.employmentTypeId !== (employee.employmentTypeId ?? null)) {
      p.employmentTypeId = form.employmentTypeId
    }
    if (form.managerId !== (employee.managerId ?? null)) {
      p.managerId = form.managerId
    }

    // Promotion flag: only when position is actually changing to a non-null value
    if (
      p.positionId !== undefined &&
      p.positionId !== null &&
      form.isPromotion
    ) {
      p.isPromotion = true
    }

    return p
  }, [form, employee])

  const changeCount = Object.keys(patch).length
  const hasChanges = changeCount > 0
  const submitting = updateMutation.isPending

  // Position changed to a non-null value → show promotion toggle
  const positionChanged =
    employee?.positionId !== undefined &&
    form.positionId !== (employee.positionId ?? null) &&
    form.positionId !== null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!hasChanges) return

    try {
      await updateMutation.mutateAsync(patch)
      toast.success('Assignments updated')
      onClose?.()
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Could not update assignments.'
      if (status === 400) {
        msg = data?.error || data?.message || 'Some fields are invalid.'
      } else if (status === 403) {
        msg = "You don't have permission to update this employee."
      } else if (status === 409) {
        msg = data?.error || 'This employee cannot be modified.'
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  if (!employee) return null

  const loadingPickers =
    departmentsQuery.isLoading ||
    positionsQuery.isLoading ||
    employmentTypesQuery.isLoading ||
    managersQuery.isLoading
  const pickersFailed =
    departmentsQuery.isError ||
    positionsQuery.isError ||
    employmentTypesQuery.isError ||
    managersQuery.isError

  const retryPickers = () => {
    ;[departmentsQuery, positionsQuery, employmentTypesQuery, managersQuery]
      .filter((q) => q.isError)
      .forEach((q) => q.refetch())
  }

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
            <SlidersHorizontal size={22} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>Edit assignments</h2>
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
          {loadingPickers ? (
            <FormSkeleton />
          ) : (
            <>
              {pickersFailed && (
                <div className={styles.error} role="alert">
                  Couldn&apos;t load some options.{' '}
                  <button
                    type="button"
                    className={styles.inlineLink}
                    onClick={retryPickers}
                  >
                    Retry
                  </button>
                </div>
              )}

              <p className={styles.intro}>
                Update where {employee.firstName} sits in the organization. Only
                changed fields are saved.
              </p>

              <SelectField
                icon={Building2}
                label="Department"
                value={form.departmentId}
                fallback={employee.department}
                options={departments}
                disabled={submitting}
                onChange={(v) => setForm((f) => ({ ...f, departmentId: v }))}
              />

              <SelectField
                icon={Briefcase}
                label="Position"
                value={form.positionId}
                fallback={employee.position}
                options={positions}
                disabled={submitting}
                onChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    positionId: v,
                    // clear promotion flag if position is being cleared
                    isPromotion: v ? f.isPromotion : false,
                  }))
                }
              />

              {positionChanged && (
                <label
                  className={`${styles.toggleRow} ${
                    form.isPromotion ? styles.toggleOn : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    className={styles.srOnly}
                    checked={form.isPromotion}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isPromotion: e.target.checked }))
                    }
                    disabled={submitting}
                  />
                  <span className={styles.toggleIcon}>
                    <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className={styles.toggleText}>
                    <span className={styles.toggleTitle}>Mark as promotion</span>
                    <span className={styles.toggleHint}>
                      Recorded as a promotion in their history.
                    </span>
                  </span>
                  <span className={styles.switchTrack} aria-hidden="true">
                    <span className={styles.switchKnob} />
                  </span>
                </label>
              )}

              <SelectField
                icon={FileText}
                label="Employment type"
                value={form.employmentTypeId}
                fallback={employee.employmentType}
                options={employmentTypes}
                disabled={submitting}
                onChange={(v) => setForm((f) => ({ ...f, employmentTypeId: v }))}
              />

              <div className={styles.field}>
                <span className={styles.label}>
                  <Network size={14} strokeWidth={2} aria-hidden="true" />
                  Manager
                </span>
                <ManagerPicker
                  options={managerOptions}
                  selected={selectedManager}
                  onChange={(id) => setForm((f) => ({ ...f, managerId: id }))}
                  disabled={submitting}
                />
                <span className={styles.hint}>
                  Leave empty for no manager. Only active employees are listed.
                </span>
              </div>
            </>
          )}
        </div>

        <footer className={styles.footer}>
          <span className={styles.diffHint}>
            {hasChanges && <span className={styles.diffDot} />}
            {hasChanges
              ? `${changeCount} change${changeCount === 1 ? '' : 's'} pending`
              : 'No changes'}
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
              disabled={submitting || !hasChanges}
            >
              {submitting && <span className={styles.spinner} aria-hidden="true" />}
              {submitting ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}