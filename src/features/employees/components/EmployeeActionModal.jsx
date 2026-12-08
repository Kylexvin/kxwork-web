// src/features/employees/components/EmployeeActionModal.jsx
import { useEffect, useRef, useState } from 'react'
import {
  Archive,
  Pause,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  useActivateEmployee,
  useChangeEmployeeState,
} from '../employee.hooks'
import { EMPLOYMENT_STATE_LABELS } from '../constants'
import styles from './EmployeeActionModal.module.css'

function todayISO() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function fullName(e) {
  return [e?.firstName, e?.lastName].filter(Boolean).join(' ')
}

const normalize = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase()

function iconFor(modal, payloadState) {
  if (modal === 'activate') return UserCheck
  if (modal === 'confirm') return RotateCcw
  if (modal === 'terminate') return UserX
  if (modal === 'archive') return Archive
  if (modal === 'state' && payloadState === 'SUSPENDED') return Pause
  return ShieldAlert
}

function leadFor(modal, payloadState) {
  if (modal === 'terminate') return 'This ends their employment with cause.'
  if (modal === 'archive') return 'Archiving makes this record permanent and read-only.'
  if (modal === 'state' && payloadState === 'SUSPENDED')
    return 'Suspending revokes their access until they are re-activated.'
  return 'This changes the employee state.'
}

function consequencesFor(modal, payloadState) {
  if (modal === 'state' && payloadState === 'SUSPENDED') {
    return [
      'Access is revoked until you re-activate them',
      'Their record and history are kept',
    ]
  }
  if (modal === 'terminate') {
    return [
      'Recorded separately from a resignation',
      'They cannot be re-activated, only archived afterward',
      'History and audit records are kept',
    ]
  }
  if (modal === 'archive') {
    return [
      'The record becomes read-only and hidden from active views',
      'All assignments are frozen',
      'This cannot be undone',
      'History and audit records are kept',
    ]
  }
  return []
}

function getTitle(modal, employee, action) {
  const name = employee?.firstName || 'employee'
  if (modal === 'activate') return `Activate ${name}`
  if (modal === 'terminate') return `Terminate ${name}`
  if (modal === 'archive') return `Archive ${name}`
  return `${action.label} ${name}`
}

export default function EmployeeActionModal({
  orgId,
  employee,
  action,
  open,
  onClose,
}) {
  const dialogRef = useRef(null)

  const activateMutation = useActivateEmployee(orgId, employee?.id)
  const stateMutation = useChangeEmployeeState(orgId, employee?.id)

  const [dateJoined, setDateJoined] = useState('')
  const [reason, setReason] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [error, setError] = useState('')

  const modal = action?.modal
  const payloadState = action?.payload?.employmentState
  const isActivate = modal === 'activate'
  const isConfirm = modal === 'confirm'
  // terminate and archive share the state endpoint with suspend, but use
  // distinct copy. They are all "state mutations with an optional reason".
  const isStateLike =
    modal === 'state' || modal === 'terminate' || modal === 'archive'

  // Irreversible or for-cause actions require typing the employee's name
  const needsConfirm = modal === 'terminate' || modal === 'archive'
  const phrase = fullName(employee) || employee?.employeeNumber || ''
  const confirmed = !needsConfirm || normalize(confirmText) === normalize(phrase)

  // Reset when opened
  useEffect(() => {
    if (open) {
      setDateJoined(todayISO())
      setReason('')
      setConfirmText('')
      setError('')
      activateMutation.reset?.()
      stateMutation.reset?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Show / hide native dialog
  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) dlg.showModal()
    else if (!open && dlg.open) dlg.close()
  }, [open])

  const submitting = activateMutation.isPending || stateMutation.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!action) return

    if (needsConfirm && !confirmed) {
      setError('Type the name exactly as shown to confirm.')
      return
    }

    try {
      if (isActivate) {
        if (!dateJoined) {
          setError('Date joined is required.')
          return
        }
        await activateMutation.mutateAsync(dateJoined)
        toast.success(`${employee?.firstName || 'Employee'} activated`)
      } else if (isConfirm || isStateLike) {
        const employmentState = action.payload?.employmentState
        if (!employmentState) {
          setError('Action is misconfigured.')
          return
        }
        await stateMutation.mutateAsync({
          employmentState,
          reason: reason.trim() || undefined,
        })
        toast.success(
          `${employee?.firstName || 'Employee'} is now ${
            EMPLOYMENT_STATE_LABELS[employmentState] || employmentState
          }`
        )
      }
      onClose?.()
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Action failed.'
      if (status === 400) {
        msg = data?.error || data?.message || 'Action rejected by the server.'
      } else if (status === 403) {
        msg = "You don't have permission for this action."
      } else if (status === 409) {
        msg = data?.error || 'This action is not allowed from the current state.'
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  if (!action) return null

  const danger = action.tone === 'danger'
  const Icon = iconFor(modal, payloadState)
  const consequences = consequencesFor(modal, payloadState)
  const showMatch = needsConfirm && confirmText.trim().length > 0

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
      <form
        className={`${styles.form} ${danger ? styles.toneDanger : ''}`}
        onSubmit={handleSubmit}
        noValidate
      >
        <header className={styles.header}>
          <span
            className={`${styles.iconWrap} ${
              danger ? styles.iconDanger : styles.iconPrimary
            }`}
          >
            <Icon size={22} strokeWidth={2} aria-hidden="true" />
          </span>

          <div className={styles.titleBlock}>
            <h2 className={styles.title}>{getTitle(modal, employee, action)}</h2>
            <p className={styles.subtitle}>
              {fullName(employee) || 'Unnamed'}
              {employee?.employeeNumber && (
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
          {isActivate && (
            <>
              <p className={styles.text}>
                Activating moves this employee from <strong>Draft</strong> to{' '}
                <strong>Active</strong>. Confirm the date they joined.
              </p>
              <label className={styles.field}>
                <span className={styles.label}>
                  Date joined <span className={styles.req}>*</span>
                </span>
                <input
                  type="date"
                  className={styles.input}
                  value={dateJoined}
                  onChange={(e) => setDateJoined(e.target.value)}
                  required
                  disabled={submitting}
                  autoFocus
                />
              </label>
            </>
          )}

          {isConfirm && (
            <p className={styles.text}>
              Re-activate this employee? Their access will be restored
              immediately.
            </p>
          )}

          {isStateLike && (
            <>
              <div className={styles.callout}>
                <p className={styles.calloutLead}>
                  {leadFor(modal, payloadState)}
                </p>
                {consequences.length > 0 && (
                  <ul className={styles.list}>
                    {consequences.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>

              <label className={styles.field}>
                <span className={styles.label}>Reason (optional)</span>
                <textarea
                  className={styles.textarea}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  disabled={submitting}
                  placeholder="e.g. Under review pending investigation"
                />
              </label>

              {needsConfirm && (
                <label className={styles.field}>
                  <span className={styles.label}>
                    Type <span className={styles.phrase}>{phrase}</span> to
                    confirm
                  </span>
                  <input
                    className={`${styles.input} ${
                      showMatch
                        ? confirmed
                          ? styles.inputOk
                          : styles.inputBad
                        : ''
                    }`}
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    disabled={submitting}
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                  />
                </label>
              )}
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
            className={danger ? styles.dangerBtn : styles.primaryBtn}
            disabled={submitting || !confirmed}
          >
            {submitting && <span className={styles.spinner} aria-hidden="true" />}
            {submitting ? 'Working…' : action.label}
          </button>
        </footer>
      </form>
    </dialog>
  )
}