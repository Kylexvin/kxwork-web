// src/features/employees/components/EmployeeCreateModal.jsx
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateEmployee } from '../employee.hooks'
import styles from './EmployeeCreateModal.module.css'

const EMPTY = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
}

export default function EmployeeCreateModal({ orgId, open, onClose }) {
  const dialogRef = useRef(null)
  const navigate = useNavigate()
  const createMutation = useCreateEmployee(orgId)

  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  // Open/close the native <dialog> when `open` changes
  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) {
      dlg.showModal()
    } else if (!open && dlg.open) {
      dlg.close()
    }
  }, [open])

  // Reset form each time the modal opens fresh
  useEffect(() => {
    if (open) {
      setForm(EMPTY)
      setError('')
      createMutation.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Handle native dialog close (ESC, backdrop)
  const handleNativeClose = () => {
    if (onClose) onClose()
  }

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const payload = {
      employeeNumber: form.employeeNumber.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
    }
    if (form.phone.trim()) payload.phone = form.phone.trim()

    // Basic client-side guards — backend still validates
    if (!payload.employeeNumber || !payload.firstName || !payload.lastName || !payload.email) {
      setError('All fields marked with * are required.')
      return
    }

    try {
      const employee = await createMutation.mutateAsync(payload)
      toast.success(`Employee ${employee.employeeNumber} created`)
      onClose?.()
      if (employee?.id) {
        navigate(`/dashboard/admin/employees/${employee.id}`)
      }
    } catch (err) {
      const data = err?.response?.data
      const status = err?.response?.status
      let msg = 'Could not create employee.'
      if (status === 400) {
        msg =
          data?.error ||
          data?.message ||
          'Some fields are invalid or missing.'
      } else if (status === 403) {
        msg = "You don't have permission to create employees."
      } else if (data?.error || data?.message) {
        msg = data.error || data.message
      }
      setError(msg)
    }
  }

  const submitting = createMutation.isPending

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onClose={handleNativeClose}
      onClick={(e) => {
        // Close only when clicking the backdrop (not the inner content)
        if (e.target === dialogRef.current && !submitting) {
          dialogRef.current?.close()
        }
      }}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <header className={styles.header}>
          <h2 className={styles.title}>New employee</h2>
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

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.body}>
          <label className={styles.field}>
            <span className={styles.label}>
              Employee number <span className={styles.req}>*</span>
            </span>
            <input
              className={styles.input}
              value={form.employeeNumber}
              onChange={(e) => setField('employeeNumber', e.target.value)}
              placeholder="e.g. EMP-003"
              required
              disabled={submitting}
              autoFocus
            />
          </label>

          <div className={styles.row}>
            <label className={styles.field}>
              <span className={styles.label}>
                First name <span className={styles.req}>*</span>
              </span>
              <input
                className={styles.input}
                value={form.firstName}
                onChange={(e) => setField('firstName', e.target.value)}
                required
                disabled={submitting}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>
                Last name <span className={styles.req}>*</span>
              </span>
              <input
                className={styles.input}
                value={form.lastName}
                onChange={(e) => setField('lastName', e.target.value)}
                required
                disabled={submitting}
              />
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>
              Email <span className={styles.req}>*</span>
            </span>
            <input
              className={styles.input}
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              required
              disabled={submitting}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Phone (optional)</span>
            <input
              className={styles.input}
              type="tel"
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              disabled={submitting}
            />
          </label>

          <p className={styles.hint}>
            The employee starts as <strong>Draft</strong>. Activate them from
            their detail page when they&apos;re ready to join.
          </p>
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
            {submitting ? 'Creating…' : 'Create employee'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}