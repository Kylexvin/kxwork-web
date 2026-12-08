// src/features/employees/components/EmployeeInviteConfirmModal.jsx
import { useEffect, useRef, useState } from 'react'
import { X, Mail, Send, UserCheck, Link as LinkIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useInviteEmployee } from '../employee.hooks'
import styles from './EmployeeInviteConfirmModal.module.css'

const STEPS = [
  { icon: Mail, text: 'They receive an email invitation.' },
  { icon: UserCheck, text: 'They accept and sign in with their KXBYTE account.' },
  { icon: LinkIcon, text: 'Their account is linked to this employee record automatically.' },
]

const initialsOf = (e) =>
  ((e?.firstName?.[0] || '') + (e?.lastName?.[0] || '')).toUpperCase() || '?'

export default function EmployeeInviteConfirmModal({
  orgId,
  employee,
  open,
  onClose,
}) {
  const dialogRef = useRef(null)
  const inviteMutation = useInviteEmployee(orgId, employee?.id)

  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    inviteMutation.reset?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) dlg.showModal()
    else if (!open && dlg.open) dlg.close()
  }, [open])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      await inviteMutation.mutateAsync()
      toast.success(`Invitation sent to ${employee?.email || 'the employee'}`)
      onClose?.()
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Could not send invitation.'
      if (status === 409) {
        msg =
          data?.error ||
          'An invitation is already pending, or this employee is already linked.'
      } else if (status === 400) {
        msg = data?.error || 'The invitation could not be sent.'
      } else if (status === 403) {
        msg = "You don't have permission to send invitations."
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  if (!employee) return null

  const submitting = inviteMutation.isPending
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
            <Send size={22} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className={styles.titleBlock}>
            <h2 className={styles.title}>Send invitation</h2>
            <p className={styles.subtitle}>Invite {employee.firstName} to join</p>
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
          <div className={styles.recipient}>
            <span className={styles.avatar}>{initialsOf(employee)}</span>
            <span className={styles.recipientInfo}>
              <span className={styles.recipientName}>{fullName}</span>
              <span className={styles.recipientEmail}>
                {employee.email || 'No email on file'}
              </span>
            </span>
          </div>

          <p className={styles.text}>
            An invitation will be sent to{' '}
            <strong>
              {employee.email || 'the email on file for this employee'}
            </strong>
            .
          </p>

          <ol className={styles.steps}>
            {STEPS.map((step, i) => {
              const Icon = step.icon
              return (
                <li key={step.text} className={styles.step} style={{ '--i': i }}>
                  <span className={styles.stepIcon}>
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className={styles.stepText}>{step.text}</span>
                </li>
              )
            })}
          </ol>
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
            disabled={submitting}
          >
            {submitting && <span className={styles.spinner} aria-hidden="true" />}
            {submitting ? 'Sending…' : 'Send invitation'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}