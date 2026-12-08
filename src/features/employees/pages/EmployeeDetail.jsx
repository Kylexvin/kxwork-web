// src/features/employees/pages/EmployeeDetail.jsx
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  User,
  Building2,
  Briefcase,
  Mail,
  Phone,
  Calendar,
  Link as LinkIcon,
  MapPin,
  Pencil,
  Clock,
  FileText,
  Network,
  Users,
  ShieldAlert,
  ChevronDown,
  Copy,
  Check,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { usePermissions } from '../../../context/PermissionsContext'
import { useEmployee } from '../employee.hooks'
import { ACTIONS_FOR_STATE } from '../constants'
import EmployeeStateBadge from '../components/EmployeeStateBadge'
import EmployeeActions from '../components/EmployeeActions'
import EmployeeTabs from '../components/EmployeeTabs'
import EmployeeHistory from '../components/EmployeeHistory'
import EmployeeAssignmentsModal from '../components/EmployeeAssignmentsModal'
import EmployeeBranchesModal from '../components/EmployeeBranchesModal'
import EmployeeLinkUserModal from '../components/EmployeeLinkUserModal'
import EmployeeInviteConfirmModal from '../components/EmployeeInviteConfirmModal'
import UserAvatar from '../../../components/UserAvatar'
import styles from './EmployeeDetail.module.css'

const EASE = [0.22, 0.61, 0.36, 1]

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
}

// Same palette + hashing as the list, so a person keeps their color
const DEPT_COLORS = [
  '#5BC0F8',
  '#34D3A6',
  '#FF8A65',
  '#FBBF24',
  '#F4A07A',
  '#9AA6CC',
  '#8EA2FF',
  '#F472B6',
]
const AVATAR_BGS = [
  '#E8C5B8',
  '#C9CFE8',
  '#E3CDBA',
  '#CFE8DC',
  '#E8DCC0',
  '#D5C9E8',
]

function hashOf(str = '') {
  let h = 0
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0
  }
  return h
}
const colorFor = (seed) => DEPT_COLORS[hashOf(String(seed)) % DEPT_COLORS.length]
const avatarFor = (seed) => AVATAR_BGS[hashOf(String(seed)) % AVATAR_BGS.length]
const tintOf = (e) =>
  colorFor(e.departmentId ?? e.department?.id ?? e.department?.name ?? '')

function initials(first, last) {
  return ((first?.[0] || '') + (last?.[0] || '')).toUpperCase() || '?'
}

function initialsOfName(name = '') {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?'
}

function fullName(e) {
  if (!e) return 'Employee'
  return [e.firstName, e.lastName].filter(Boolean).join(' ') || 'Unnamed'
}

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

function formatExpiry(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function tenure(iso) {
  if (!iso) return null
  const start = new Date(iso)
  if (Number.isNaN(start.getTime())) return null
  const now = new Date()
  let months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth())
  if (now.getDate() < start.getDate()) months -= 1
  if (months < 0) return null
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0 && m === 0) return 'Less than a month'
  const parts = []
  if (y) parts.push(`${y} yr${y > 1 ? 's' : ''}`)
  if (m) parts.push(`${m} mo${m > 1 ? 's' : ''}`)
  return parts.join(' ')
}

// ============================================================
// Page (remounts per employee so tab + modal state always resets)
// ============================================================

export default function EmployeeDetail() {
  const { id } = useParams()
  return <EmployeeDetailView key={id} id={id} />
}

function EmployeeDetailView({ id }) {
  const reduce = useReducedMotion()
  const { activeOrganization } = useAuth()
  const { hasPermission } = usePermissions()
  const orgId = activeOrganization?.id

  const [activeTab, setActiveTab] = useState('overview')
  const [assignmentsOpen, setAssignmentsOpen] = useState(false)
  const [branchesOpen, setBranchesOpen] = useState(false)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)

  const employeeQuery = useEmployee(orgId, id)
  const employee = employeeQuery.data
  // True while we only have the list row and the full record is loading
  const partial = employeeQuery.isPlaceholderData
  const syncing = employeeQuery.isFetching && !partial

  if (employeeQuery.isLoading) return <DetailSkeleton />

  if (employeeQuery.isError) {
    const status = employeeQuery.error?.response?.status
    const message =
      status === 404
        ? 'This employee was not found.'
        : status === 403
        ? "You don't have permission to view this employee."
        : employeeQuery.error?.response?.data?.error ||
          "Couldn't load employee."

    return (
      <div className={styles.page}>
        <Link
          to="/dashboard/admin/employees"
          className={styles.backBtn}
          aria-label="Back to employees"
        >
          <ArrowLeft size={18} strokeWidth={2.2} />
        </Link>
        <div className={styles.errorState} role="alert">
          <p>{message}</p>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={() => employeeQuery.refetch()}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!employee) return null

  const name = fullName(employee)
  const isArchived = employee.employmentState === 'ARCHIVED'
  const canEditAssignments =
    hasPermission('kxwork.employee.update') && !isArchived
  const canEditBranches =
    hasPermission('kxwork.employee.branches') && !isArchived
  const canLinkUser =
    hasPermission('kxwork.employee.linkUser') && !isArchived

  const tint = tintOf(employee)

  const branchNames = (employee.branchAssignments ?? [])
    .map((b) => b?.branch?.name)
    .filter(Boolean)
  const tenureText = tenure(employee.dateJoined)

  const eyebrow = [employee.department?.name, branchNames[0]]
    .filter(Boolean)
    .join(' · ')

  const stats = [
    {
      key: 'branch',
      icon: MapPin,
      label: 'Branch',
      value: branchNames[0] || '—',
      sub: branchNames.length > 1 ? `+${branchNames.length - 1} more` : null,
    },
    {
      key: 'contract',
      icon: FileText,
      label: 'Contract',
      value: employee.employmentType?.name || '—',
    },
    {
      key: 'started',
      icon: Calendar,
      label: 'Started',
      value: formatDate(employee.dateJoined),
      sub: tenureText,
    },
    {
      key: 'manager',
      icon: Network,
      label: 'Reports to',
      manager: employee.manager || null,
    },
  ]
  if (typeof employee.directReportsCount === 'number') {
    stats.push({
      key: 'reports',
      icon: Users,
      label: 'Direct reports',
      value:
        employee.directReportsCount > 0
          ? String(employee.directReportsCount)
          : 'None',
    })
  }

  return (
    <motion.div
      className={styles.page}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      {/* ---------- Top ---------- */}
      <header className={styles.top}>
        <Link
          to="/dashboard/admin/employees"
          className={styles.backBtn}
          aria-label="Back to employees"
        >
          <ArrowLeft size={18} strokeWidth={2.2} />
        </Link>

        <div className={styles.topText}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <Link to="/dashboard/admin/employees">Employees</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{name}</span>
          </nav>
          <div className={styles.titleRow}>
            <h1 className={styles.name}>{name}</h1>
            {syncing && (
              <span className={styles.spinner} aria-label="Updating" />
            )}
          </div>
        </div>

        <div className={styles.topActions}>
          {canEditAssignments && (
            <button
              type="button"
              className={styles.ghostBtn}
              onClick={() => setAssignmentsOpen(true)}
              disabled={partial}
            >
              <Pencil size={15} strokeWidth={2.2} />
              Edit
            </button>
          )}
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <motion.section
        className={styles.hero}
        style={{ '--tint': tint }}
        initial={reduce ? false : { opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE, delay: 0.05 }}
      >
        <div className={styles.heroMain}>
          <UserAvatar
            userId={employee.userId}
            initials={initials(employee.firstName, employee.lastName)}
            background={avatarFor(employee.id)}
            size={72}
            className={styles.avatar}
          />

          <div className={styles.heroBody}>
            {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
            <h2 className={styles.role}>
              {employee.position?.name || 'No position'}
            </h2>
            <p className={styles.sub}>
              <span className={styles.mono}>{employee.employeeNumber}</span>
              {tenureText && activeOrganization?.name
                ? ` · ${tenureText} at ${activeOrganization.name}`
                : ''}
            </p>

            <div className={styles.pills}>
              {employee.department?.name && (
                <span className={styles.deptPill}>
                  <span className={styles.deptDot} />
                  {employee.department.name}
                </span>
              )}
              <EmployeeStateBadge state={employee.employmentState} />
            </div>

            {(employee.email || employee.phone) && (
              <div className={styles.contactRow}>
                {employee.email && (
                  <span className={styles.contact}>
                    <Mail size={14} aria-hidden="true" /> {employee.email}
                  </span>
                )}
                {employee.phone && (
                  <span className={styles.contact}>
                    <Phone size={14} aria-hidden="true" /> {employee.phone}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <motion.div
          className={styles.stats}
          variants={container}
          initial={reduce ? false : 'hidden'}
          animate="show"
        >
          {stats.map((s) => {
            const Icon = s.icon
            return (
              <motion.div key={s.key} className={styles.stat} variants={item}>
                <span className={styles.statLabel}>
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                  {s.label}
                </span>
                {s.manager !== undefined ? (
                  s.manager ? (
                    <Link
                      to={`/dashboard/admin/employees/${s.manager.id}`}
                      className={styles.managerCell}
                    >
                      <UserAvatar
                        initials={initialsOfName(s.manager.name)}
                        size={28}
                        className={styles.miniAvatar}
                      />
                      <span className={styles.statValue}>{s.manager.name}</span>
                    </Link>
                  ) : (
                    <span className={styles.statValue}>—</span>
                  )
                ) : (
                  <>
                    <span className={styles.statValue}>{s.value}</span>
                    {s.sub && <span className={styles.statSub}>{s.sub}</span>}
                  </>
                )}
              </motion.div>
            )
          })}
        </motion.div>
      </motion.section>

      {/* ---------- Tabs ---------- */}
      <EmployeeTabs active={activeTab} onChange={setActiveTab} />

      <div
        className={styles.tabPanel}
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            {activeTab === 'overview' &&
              (partial ? (
                <PanelsSkeleton />
              ) : (
                <OverviewTab
                  orgId={orgId}
                  employee={employee}
                  reduce={reduce}
                  canEditAssignments={canEditAssignments}
                  canEditBranches={canEditBranches}
                  canLinkUser={canLinkUser}
                  onEditAssignments={() => setAssignmentsOpen(true)}
                  onEditBranches={() => setBranchesOpen(true)}
                  onLinkUser={() => setLinkModalOpen(true)}
                  onInviteUser={() => setInviteModalOpen(true)}
                />
              ))}
            {activeTab === 'history' && (
              <EmployeeHistory orgId={orgId} employeeId={id} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <EmployeeAssignmentsModal
        orgId={orgId}
        employee={employee}
        open={assignmentsOpen}
        onClose={() => setAssignmentsOpen(false)}
      />

      <EmployeeBranchesModal
        orgId={orgId}
        employee={employee}
        open={branchesOpen}
        onClose={() => setBranchesOpen(false)}
      />

      <EmployeeLinkUserModal
        orgId={orgId}
        employee={employee}
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
      />

      <EmployeeInviteConfirmModal
        orgId={orgId}
        employee={employee}
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
      />
    </motion.div>
  )
}

// ============================================================
// Overview building blocks
// ============================================================

function Card({ icon: Icon, title, tone = 'accent', action, wide, children }) {
  const toneClass =
    {
      accent: styles.toneAccent,
      info: styles.toneInfo,
      success: styles.toneSuccess,
      warning: styles.toneWarning,
    }[tone] || styles.toneAccent

  return (
    <motion.section
      className={`${styles.card} ${toneClass} ${wide ? styles.wide : ''}`}
      variants={item}
    >
      <header className={styles.cardHead}>
        <h2 className={styles.cardTitle}>
          <span className={styles.cardBadge}>
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          {title}
        </h2>
        {action}
      </header>
      {children}
    </motion.section>
  )
}

function EditButton({ onClick, label }) {
  return (
    <button
      type="button"
      className={styles.pencilBtn}
      onClick={onClick}
      title={label}
      aria-label={label}
    >
      <Pencil size={14} strokeWidth={2} />
    </button>
  )
}

function Tile({ icon: Icon, label, tint, children }) {
  return (
    <div className={styles.tile} style={tint ? { '--tint': tint } : undefined}>
      <span className={styles.tileIcon}>
        <Icon size={18} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className={styles.tileText}>
        <span className={styles.tileLabel}>{label}</span>
        <span className={styles.tileValue}>{children}</span>
      </span>
    </div>
  )
}

const NotSet = () => <span className={styles.tileEmpty}>Not set</span>

function CopyButton({ value, label }) {
  if (!value) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} copied`)
    } catch {
      toast.error("Couldn't copy")
    }
  }
  return (
    <button
      type="button"
      className={styles.copyBtn}
      onClick={copy}
      aria-label={`Copy ${label.toLowerCase()}`}
      title={`Copy ${label.toLowerCase()}`}
    >
      <Copy size={14} strokeWidth={2} />
    </button>
  )
}

function InfoRow({ icon: Icon, label, value, copy }) {
  return (
    <div className={styles.infoRow}>
      <span className={styles.infoIcon}>
        <Icon size={16} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className={styles.infoText}>
        <span className={styles.infoLabel}>{label}</span>
        <span className={styles.infoValue}>{value || '—'}</span>
      </span>
      {copy && value && <CopyButton value={value} label={label} />}
    </div>
  )
}

// ============================================================
// Overview
// ============================================================

function OverviewTab({
  orgId,
  employee,
  reduce,
  canEditAssignments,
  canEditBranches,
  canLinkUser,
  onEditAssignments,
  onEditBranches,
  onLinkUser,
  onInviteUser,
}) {
  const hasLinkedUser = !!employee.user
  const hasPendingInvite = !hasLinkedUser && !!employee.pendingInvitation
  const hasActions =
    (ACTIONS_FOR_STATE[employee.employmentState] ?? []).length > 0

  const tint = tintOf(employee)
  const linkedName = [employee.user?.firstName, employee.user?.lastName]
    .filter(Boolean)
    .join(' ')
  const branches = employee.branchAssignments ?? []

  return (
    <motion.div
      className={styles.overview}
      variants={container}
      initial={reduce ? false : 'hidden'}
      animate="show"
    >
      {/* ---------- Work ---------- */}
      <Card
        wide
        icon={Briefcase}
        title="Work"
        tone="accent"
        action={
          canEditAssignments ? (
            <EditButton onClick={onEditAssignments} label="Edit assignments" />
          ) : null
        }
      >
        <div className={styles.tiles}>
          <Tile
            icon={Building2}
            label="Department"
            tint={employee.department ? tint : undefined}
          >
            {employee.department?.name || <NotSet />}
          </Tile>

          <Tile icon={Briefcase} label="Position">
            {employee.position?.name || <NotSet />}
          </Tile>

          <Tile icon={FileText} label="Employment type">
            {employee.employmentType?.name || <NotSet />}
          </Tile>

          <Tile icon={Network} label="Manager">
            {employee.manager ? (
              <Link
                to={`/dashboard/admin/employees/${employee.manager.id}`}
                className={styles.managerLink}
              >
                <UserAvatar
                  initials={initialsOfName(employee.manager.name)}
                  size={24}
                  className={styles.miniAvatar}
                />
                {employee.manager.name}
              </Link>
            ) : (
              <NotSet />
            )}
          </Tile>
        </div>
      </Card>

      {/* ---------- Personal ---------- */}
      <Card icon={User} title="Personal" tone="info">
        <div className={styles.infoList}>
          <InfoRow icon={User} label="Full name" value={fullName(employee)} />
          <InfoRow icon={Mail} label="Email" value={employee.email} copy />
          <InfoRow icon={Phone} label="Phone" value={employee.phone} copy />
          <InfoRow
            icon={Calendar}
            label="Date joined"
            value={employee.dateJoined ? formatDate(employee.dateJoined) : null}
          />
        </div>
      </Card>

      {/* ---------- Branches ---------- */}
      <Card
        icon={MapPin}
        title="Branches"
        tone="success"
        action={
          canEditBranches ? (
            <EditButton
              onClick={onEditBranches}
              label="Edit branch assignments"
            />
          ) : null
        }
      >
        {branches.length > 0 ? (
          <ul className={styles.pills}>
            {branches.map((ba) => (
              <li key={ba.id} className={styles.branchPill}>
                <MapPin size={14} strokeWidth={2} aria-hidden="true" />
                {ba.branch?.name || ba.branchId}
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.emptyMini}>
            <span className={styles.emptyMiniTitle}>No branches assigned</span>
            <span className={styles.emptyMiniHint}>
              Governed by organization-wide schedules.
            </span>
          </div>
        )}
      </Card>

      {/* ---------- Linked account ---------- */}
      <Card
        icon={LinkIcon}
        title="Linked account"
        tone={hasPendingInvite ? 'warning' : 'info'}
      >
        {hasLinkedUser && (
          <div className={styles.account}>
            <UserAvatar
              userId={employee.userId}
              initials={
                linkedName
                  ? initialsOfName(linkedName)
                  : (employee.user.email?.[0] || '?').toUpperCase()
              }
              size={40}
              className={styles.accountAvatar}
            />
            <span className={styles.accountInfo}>
              <span className={styles.accountName}>{linkedName || '—'}</span>
              <span className={styles.accountEmail}>
                {employee.user.email || '—'}
              </span>
            </span>
            <span className={styles.linkedBadge}>
              <Check size={12} strokeWidth={3.2} aria-hidden="true" />
              Linked
            </span>
          </div>
        )}

        {hasPendingInvite && (
          <div className={styles.pending}>
            <span className={styles.pendingIcon}>
              <Clock size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className={styles.pendingBody}>
              <div className={styles.pendingTitle}>Invitation pending</div>
              <div className={styles.pendingEmail}>
                {employee.pendingInvitation.email}
              </div>
              <div className={styles.pendingMeta}>
                Expires {formatExpiry(employee.pendingInvitation.expiresAt)} ·
                waiting for the recipient to accept
              </div>
            </div>
          </div>
        )}

        {!hasLinkedUser && !hasPendingInvite && (
          <>
            <div className={styles.emptyMini}>
              <span className={styles.emptyMiniTitle}>Not linked</span>
              <span className={styles.emptyMiniHint}>
                This employee isn&apos;t connected to a platform user yet.
              </span>
            </div>
            {canLinkUser && (
              <div className={styles.linkActions}>
                <button
                  type="button"
                  className={styles.ghostBtn}
                  onClick={onLinkUser}
                >
                  Link existing user
                </button>
                <button
                  type="button"
                  className={styles.ghostBtn}
                  onClick={onInviteUser}
                >
                  Invite via email
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* ---------- Status & actions ---------- */}
      {hasActions && (
        <motion.div className={styles.zoneWrap} variants={item}>
          <StatusZone
            orgId={orgId}
            employee={employee}
            defaultOpen={employee.employmentState === 'DRAFT'}
          />
        </motion.div>
      )}
    </motion.div>
  )
}

// Destructive actions live here, collapsed and out of the way.
// Open by default only for DRAFT, so "Activate" stays reachable.
function StatusZone({ orgId, employee, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className={styles.zone}>
      <button
        type="button"
        className={styles.zoneHead}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="status-zone-body"
      >
        <span className={styles.zoneIcon}>
          <ShieldAlert size={18} strokeWidth={2} />
        </span>
        <span className={styles.zoneText}>
          <span className={styles.zoneTitle}>Status &amp; actions</span>
          <span className={styles.zoneHint}>
            Activate, suspend, terminate or archive this employee
          </span>
        </span>
        <ChevronDown
          size={18}
          strokeWidth={2.2}
          className={`${styles.zoneChevron} ${open ? styles.zoneChevronOpen : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="status-zone-body"
            className={styles.zoneClip}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <div className={styles.zoneBody}>
              <p className={styles.zoneNote}>
                These actions change what {employee.firstName || 'this employee'}{' '}
                can access. Each one asks you to confirm first.
              </p>
              <EmployeeActions orgId={orgId} employee={employee} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

// ============================================================
// Loading skeletons
// ============================================================

function PanelsSkeleton() {
  return (
    <div className={styles.overview} aria-busy="true">
      <div className={`${styles.card} ${styles.wide}`}>
        <div className={`${styles.skel} ${styles.skelTitle}`} />
        <div className={styles.tiles}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`${styles.skel} ${styles.skelTile}`} />
          ))}
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className={styles.card}>
          <div className={`${styles.skel} ${styles.skelTitle}`} />
          <div className={`${styles.skel} ${styles.skelLine}`} />
          <div className={`${styles.skel} ${styles.skelLine}`} />
          <div className={`${styles.skel} ${styles.skelLineShort}`} />
        </div>
      ))}
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className={styles.page} aria-busy="true">
      <div className={styles.top}>
        <div className={`${styles.skel} ${styles.skelBack}`} />
        <div className={styles.topText}>
          <div className={`${styles.skel} ${styles.skelCrumb}`} />
          <div className={`${styles.skel} ${styles.skelName}`} />
        </div>
      </div>

      <div className={styles.hero}>
        <div className={styles.heroMain}>
          <div className={`${styles.skel} ${styles.skelAvatar}`} />
          <div className={styles.heroBody}>
            <div className={`${styles.skel} ${styles.skelCrumb}`} />
            <div className={`${styles.skel} ${styles.skelRole}`} />
            <div className={`${styles.skel} ${styles.skelLineShort}`} />
            <div className={`${styles.skel} ${styles.skelPill}`} />
          </div>
        </div>
        <div className={styles.stats}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.stat}>
              <div className={`${styles.skel} ${styles.skelLineShort}`} />
              <div className={`${styles.skel} ${styles.skelLine}`} />
            </div>
          ))}
        </div>
      </div>

      <div className={`${styles.skel} ${styles.skelTabs}`} />
      <PanelsSkeleton />
    </div>
  )
}