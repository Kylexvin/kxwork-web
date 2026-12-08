// src/features/employees/components/EmployeeHistory.jsx
import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Briefcase,
  Building2,
  CircleDot,
  FileText,
  History as HistoryIcon,
  MapPin,
  Network,
  Repeat,
  TrendingUp,
  UserCheck,
  UserPlus,
  Wallet,
} from 'lucide-react'
import {
  employeeKeys,
  useDepartments,
  useEmployeeHistory,
  useEmploymentTypes,
  useOrgBranches,
  usePositions,
} from '../employee.hooks'
import {
  CHANGE_TYPE_LABELS,
  CHANGE_TYPE_TONES,
  DEPARTMENT_FETCH_LIMIT,
  EMPLOYMENT_STATE_LABELS,
} from '../constants'
import styles from './EmployeeHistory.module.css'

const EASE = [0.22, 0.61, 0.36, 1]

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}
const entryAnim = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.34, ease: EASE } },
}

const ICONS = {
  CREATED: UserPlus,
  HIRED: UserCheck,
  STATE_CHANGED: Repeat,
  DEPARTMENT_CHANGED: Building2,
  BRANCH_ASSIGNED: MapPin,
  BRANCH_REMOVED: MapPin,
  POSITION_CHANGED: Briefcase,
  PROMOTED: TrendingUp,
  MANAGER_CHANGED: Network,
  EMPLOYMENT_TYPE_CHANGED: FileText,
  SALARY_CHANGED: Wallet,
}

// Types written together when someone saves the assignments form
const ASSIGNMENT_TYPES = new Set([
  'DEPARTMENT_CHANGED',
  'POSITION_CHANGED',
  'MANAGER_CHANGED',
  'EMPLOYMENT_TYPE_CHANGED',
  'BRANCH_ASSIGNED',
  'BRANCH_REMOVED',
])

const listOf = (data) =>
  Array.isArray(data) ? data : data?.items ?? data?.branches ?? []

function toMap(data) {
  const map = new Map()
  for (const row of listOf(data)) {
    const label = row?.name ?? row?.title
    if (row?.id && label) map.set(row.id, label)
  }
  return map
}

function safeDate(iso, options) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(undefined, options)
  } catch {
    return ''
  }
}

const formatDay = (iso) =>
  safeDate(iso, { year: 'numeric', month: 'short', day: 'numeric' })
const formatTime = (iso) =>
  safeDate(iso, { hour: '2-digit', minute: '2-digit' })

function actorName(actor) {
  if (!actor) return 'System'
  return (
    [actor.firstName, actor.lastName].filter(Boolean).join(' ') || 'Unknown'
  )
}

// One save can write several rows with the same timestamp and actor.
// Show those as a single entry with one line per change.
function buildGroups(items) {
  const sorted = [...items].sort(
    (a, b) =>
      new Date(b.effectiveFrom) - new Date(a.effectiveFrom) ||
      new Date(b.createdAt) - new Date(a.createdAt)
  )
  const map = new Map()
  for (const event of sorted) {
    const key = `${event.effectiveFrom}|${event.actorId ?? ''}`
    if (!map.has(key)) {
      map.set(key, { key, at: event.effectiveFrom, actor: event.actor, events: [] })
    }
    map.get(key).events.push(event)
  }
  return [...map.values()]
}

function groupMeta(group) {
  if (group.events.length === 1) {
    const type = group.events[0].changeType
    return {
      title: CHANGE_TYPE_LABELS[type] || type,
      tone: CHANGE_TYPE_TONES[type] || 'neutral',
      Icon: ICONS[type] || CircleDot,
    }
  }
  const allAssignments = group.events.every((e) =>
    ASSIGNMENT_TYPES.has(e.changeType)
  )
  return {
    title: allAssignments ? 'Assignments updated' : `${group.events.length} changes`,
    tone: 'info',
    Icon: allAssignments ? Briefcase : HistoryIcon,
  }
}

export default function EmployeeHistory({ orgId, employeeId }) {
  const reduce = useReducedMotion()
  const qc = useQueryClient()
  const historyQuery = useEmployeeHistory(orgId, employeeId)
  const items = historyQuery.data?.items ?? []
  const total = historyQuery.data?.total ?? items.length

  // Rows carry ids only. Resolve names from the picker caches, and only
  // fetch the lists this history actually references (null org = disabled).
  const needs = useMemo(
    () => ({
      dept: items.some((e) => e.departmentId),
      position: items.some((e) => e.positionId),
      type: items.some((e) => e.employmentTypeId),
      branch: items.some((e) => e.branchId),
    }),
    [items]
  )

  const deptQuery = useDepartments(needs.dept ? orgId : null, {
    isActive: true,
    limit: DEPARTMENT_FETCH_LIMIT,
  })
  const positionQuery = usePositions(needs.position ? orgId : null, {
    limit: DEPARTMENT_FETCH_LIMIT,
  })
  const typeQuery = useEmploymentTypes(needs.type ? orgId : null, {
    limit: DEPARTMENT_FETCH_LIMIT,
  })
  const branchQuery = useOrgBranches(needs.branch ? orgId : null)

  const depts = useMemo(() => toMap(deptQuery.data), [deptQuery.data])
  const positions = useMemo(() => toMap(positionQuery.data), [positionQuery.data])
  const types = useMemo(() => toMap(typeQuery.data), [typeQuery.data])
  const branches = useMemo(() => toMap(branchQuery.data), [branchQuery.data])

  // Manager names come from the employee caches only, never a new request
  const managerName = (id) => {
    if (!id) return null
    const name = (e) => [e?.firstName, e?.lastName].filter(Boolean).join(' ')
    const detail = qc.getQueryData(employeeKeys.detail(orgId, id))
    if (detail && name(detail)) return name(detail)
    for (const [, data] of qc.getQueriesData({ queryKey: employeeKeys.lists() })) {
      const hit = data?.items?.find((e) => e.id === id)
      if (hit && name(hit)) return name(hit)
    }
    return null
  }

  const summaryFor = (event) => {
    const state =
      EMPLOYMENT_STATE_LABELS[event.employmentState] || event.employmentState
    const named = (label, value) =>
      value ? `${label} set to ${value}` : `${label} changed`

    switch (event.changeType) {
      case 'CREATED':
        return `Created as ${state}`
      case 'HIRED':
        return `Hired as ${state}`
      case 'STATE_CHANGED':
        return `State changed to ${state}`
      case 'DEPARTMENT_CHANGED':
        return named('Department', depts.get(event.departmentId))
      case 'POSITION_CHANGED':
        return named('Position', positions.get(event.positionId))
      case 'EMPLOYMENT_TYPE_CHANGED':
        return named('Employment type', types.get(event.employmentTypeId))
      case 'MANAGER_CHANGED':
        return named('Manager', managerName(event.managerId))
      case 'BRANCH_ASSIGNED': {
        const n = branches.get(event.branchId)
        return n ? `Assigned to ${n}` : 'Branch assigned'
      }
      case 'BRANCH_REMOVED': {
        const n = branches.get(event.branchId)
        return n ? `Removed from ${n}` : 'Branch removed'
      }
      case 'PROMOTED':
        return 'Promoted'
      case 'SALARY_CHANGED':
        return 'Salary changed'
      default:
        return CHANGE_TYPE_LABELS[event.changeType] || event.changeType
    }
  }

  const groups = useMemo(() => buildGroups(items), [items])

  if (historyQuery.isLoading) return <HistorySkeleton />

  if (historyQuery.isError) {
    const status = historyQuery.error?.response?.status
    const message =
      status === 403
        ? "You don't have permission to view history."
        : historyQuery.error?.response?.data?.error || "Couldn't load history."

    return (
      <div className={styles.errorState} role="alert">
        <p>{message}</p>
        <button
          type="button"
          className={styles.ghostBtn}
          onClick={() => historyQuery.refetch()}
        >
          Retry
        </button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <span className={styles.emptyIcon}>
          <HistoryIcon size={24} strokeWidth={1.8} />
        </span>
        <p className={styles.emptyTitle}>No history recorded yet</p>
        <p className={styles.emptyHint}>
          Changes to this employee will show up here.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.wrap}>
      <motion.span
        className={styles.rail}
        aria-hidden="true"
        initial={reduce ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      />

      <motion.ol
        className={styles.timeline}
        variants={container}
        initial={reduce ? false : 'hidden'}
        animate="show"
      >
        {groups.map((group) => {
          const { title, tone, Icon } = groupMeta(group)
          const reasons = [
            ...new Set(group.events.map((e) => e.reason).filter(Boolean)),
          ]

          return (
            <motion.li
              key={group.key}
              className={`${styles.entry} ${styles[tone]}`}
              variants={entryAnim}
            >
              <span className={styles.node}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </span>

              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <h3 className={styles.cardTitle}>{title}</h3>
                  <time className={styles.time} dateTime={group.at}>
                    {formatDay(group.at)}
                    <span className={styles.timeSep}>·</span>
                    {formatTime(group.at)}
                  </time>
                </div>

                <ul className={styles.lines}>
                  {group.events.map((event) => {
                    const LineIcon = ICONS[event.changeType] || CircleDot
                    return (
                      <li key={event.id} className={styles.line}>
                        <LineIcon
                          size={14}
                          strokeWidth={2}
                          className={styles.lineIcon}
                          aria-hidden="true"
                        />
                        {summaryFor(event)}
                      </li>
                    )
                  })}
                </ul>

                {reasons.map((r) => (
                  <p key={r} className={styles.reason}>
                    <strong>Reason:</strong> {r}
                  </p>
                ))}

                <p className={styles.by}>by {actorName(group.actor)}</p>
              </div>
            </motion.li>
          )
        })}
      </motion.ol>

      {total > items.length && (
        <p className={styles.note}>
          Showing the latest {items.length} of {total} events.
        </p>
      )}
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div className={styles.wrap} aria-busy="true">
      <ol className={styles.timeline}>
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i} className={styles.entry} style={{ '--i': i }}>
            <span className={`${styles.skel} ${styles.skelNode}`} />
            <div className={styles.card}>
              <div className={`${styles.skel} ${styles.skelTitle}`} />
              <div className={`${styles.skel} ${styles.skelLine}`} />
              <div className={`${styles.skel} ${styles.skelLineShort}`} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}