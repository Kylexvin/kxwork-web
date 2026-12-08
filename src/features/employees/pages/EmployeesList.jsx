// src/features/employees/pages/EmployeesList.jsx
import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  MapPin,
  Hash,
  Users,
  Plus,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useEmployees, useDepartments, employeeKeys } from '../employee.hooks'
import { fetchEmployees } from '../employee.api'
import {
  EMPLOYMENT_STATE_LABELS,
  EMPLOYMENT_STATE_FILTERS,
  DEFAULT_LIMIT,
  DEPARTMENT_FETCH_LIMIT,
} from '../constants'
import EmployeeStateBadge from '../components/EmployeeStateBadge'
import EmployeeCreateModal from '../components/EmployeeCreateModal'
import UserAvatar from '../../../components/UserAvatar'
import styles from './EmployeesList.module.css'

const VIEW_KEY = 'kxwork:employees:view'

// Department colors derive from the id, so no extra data is needed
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

function initials(first, last) {
  return ((first?.[0] || '') + (last?.[0] || '')).toUpperCase() || '?'
}

function fullName(e) {
  return [e.firstName, e.lastName].filter(Boolean).join(' ') || 'Unnamed'
}

function deptSeed(emp) {
  return emp.departmentId ?? emp.department?.id ?? emp.department?.name ?? ''
}

function branchLabel(emp) {
  const list = Array.isArray(emp.branchAssignments) ? emp.branchAssignments : []
  const names = list
    .map((b) => b?.branch?.name ?? b?.branchName ?? b?.name)
    .filter(Boolean)
  if (names.length === 0) return null
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]
}

const countOf = (d) => d.employeeCount ?? d._count?.employees ?? null

function DeptPill({ emp }) {
  if (!emp.department?.name) {
    return (
      <span className={`${styles.deptPill} ${styles.deptPillMuted}`}>
        <span className={styles.deptDot} />
        No department
      </span>
    )
  }
  const color = colorFor(deptSeed(emp))
  return (
    <span className={styles.deptPill} style={{ '--tint': color }}>
      <span className={styles.deptDot} />
      {emp.department.name}
    </span>
  )
}

export default function EmployeesList() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { activeOrganization } = useAuth()
  const orgId = activeOrganization?.id

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [offset, setOffset] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)

  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
    } catch {
      return 'grid'
    }
  })

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    setOffset(0)
  }, [debouncedSearch, stateFilter, departmentId])

  const params = useMemo(
    () => ({
      limit: DEFAULT_LIMIT,
      offset,
      search: debouncedSearch || undefined,
      employmentState: stateFilter || undefined,
      departmentId: departmentId || undefined,
    }),
    [offset, debouncedSearch, stateFilter, departmentId]
  )

  const employeesQuery = useEmployees(orgId, params)
  const departmentsQuery = useDepartments(orgId, {
    isActive: true,
    limit: DEPARTMENT_FETCH_LIMIT,
  })

  const items = employeesQuery.data?.items ?? []
  const total = employeesQuery.data?.total ?? 0
  const departments = departmentsQuery.data?.items ?? []

  const pageStart = total === 0 ? 0 : offset + 1
  const pageEnd = Math.min(offset + items.length, total)
  const page = Math.floor(offset / DEFAULT_LIMIT) + 1
  const pages = Math.max(1, Math.ceil(total / DEFAULT_LIMIT))
  const canPrev = offset > 0
  const canNext = offset + DEFAULT_LIMIT < total

  // Warm the next page in the background so "Next" is instant
  useEffect(() => {
    if (!orgId || !canNext) return
    const next = { ...params, offset: offset + DEFAULT_LIMIT }
    queryClient.prefetchQuery({
      queryKey: employeeKeys.list(orgId, next),
      queryFn: () => fetchEmployees(orgId, next),
      staleTime: 5 * 60_000,
    })
  }, [orgId, canNext, offset, params, queryClient])

  const changeView = (next) => {
    setView(next)
    try {
      localStorage.setItem(VIEW_KEY, next)
    } catch {
      /* ignore */
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setStateFilter('')
    setDepartmentId('')
    setOffset(0)
  }

  const hasActiveFilters = !!debouncedSearch || !!stateFilter || !!departmentId
  const refreshing = employeesQuery.isFetching && !employeesQuery.isLoading

  if (employeesQuery.isError) {
    const status = employeesQuery.error?.response?.status
    const message =
      status === 403
        ? "You don't have permission to view employees."
        : employeesQuery.error?.response?.data?.error ||
          "Couldn't load employees. Try again."

    return (
      <div className={styles.page}>
        <div className={styles.errorState} role="alert">
          <p>{message}</p>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => employeesQuery.refetch()}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link to="/dashboard/admin">Admin</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Employees</span>
      </nav>

      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>Employees</h1>
          <span className={styles.count}>{total}</span>
          {refreshing && <span className={styles.spinner} aria-label="Updating" />}
        </div>

        <div className={styles.actions}>
          <div className={styles.viewToggle} role="group" aria-label="View">
            <button
              type="button"
              className={`${styles.viewBtn} ${view === 'grid' ? styles.viewActive : ''}`}
              onClick={() => changeView('grid')}
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
            >
              <LayoutGrid size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              className={`${styles.viewBtn} ${view === 'list' ? styles.viewActive : ''}`}
              onClick={() => changeView('list')}
              aria-label="List view"
              aria-pressed={view === 'list'}
            >
              <ListIcon size={16} strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={16} strokeWidth={2.4} />
            New employee
          </button>
        </div>
      </header>

      <div className={styles.filterBar}>
        <div className={styles.searchWrap}>
          <Search size={18} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by name, email or number"
            aria-label="Search employees"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className={styles.selectWrap}>
          <SlidersHorizontal
            size={16}
            className={styles.selectIcon}
            aria-hidden="true"
          />
          <select
            className={styles.select}
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter by employment state"
          >
            <option value="">All states</option>
            {EMPLOYMENT_STATE_FILTERS.map((s) => (
              <option key={s} value={s}>
                {EMPLOYMENT_STATE_LABELS[s]}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            strokeWidth={2.6}
            className={styles.selectChevron}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className={styles.chipRow} role="tablist" aria-label="Departments">
        <button
          type="button"
          role="tab"
          aria-selected={!departmentId}
          className={`${styles.chip} ${!departmentId ? styles.chipActive : ''}`}
          onClick={() => setDepartmentId('')}
        >
          All
          {!hasActiveFilters && <span className={styles.chipCount}>{total}</span>}
        </button>
        {departments.map((d) => {
          const count = countOf(d)
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={departmentId === d.id}
              className={`${styles.chip} ${departmentId === d.id ? styles.chipActive : ''}`}
              onClick={() => setDepartmentId(d.id)}
            >
              <span
                className={styles.chipDot}
                style={{ background: colorFor(d.id) }}
              />
              {d.name}
              {typeof count === 'number' && (
                <span className={styles.chipCount}>{count}</span>
              )}
            </button>
          )
        })}
      </div>

      {employeesQuery.isLoading ? (
        view === 'grid' ? (
          <div className={styles.grid} aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skelCard} style={{ '--i': i }}>
                <div className={`${styles.skel} ${styles.skelAvatar}`} />
                <div className={`${styles.skel} ${styles.skelLine}`} />
                <div className={`${styles.skel} ${styles.skelLineShort}`} />
                <div className={`${styles.skel} ${styles.skelPill}`} />
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.tableWrap} aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skelRow} style={{ '--i': i }}>
                <div className={`${styles.skel} ${styles.skelDot}`} />
                <div className={`${styles.skel} ${styles.skelLine}`} />
              </div>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>
            <Users size={26} strokeWidth={1.8} />
          </span>
          <p className={styles.emptyTitle}>
            {hasActiveFilters
              ? 'No employees match these filters'
              : 'No employees yet'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className={styles.ghostBtn}
              onClick={clearFilters}
            >
              Clear filters
            </button>
          ) : (
            <p className={styles.emptyHint}>
              Create your first employee to get started.
            </p>
          )}
        </div>
      ) : (
        <div className={`${styles.listArea} ${refreshing ? styles.fetching : ''}`}>
          {view === 'list' ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Employee #</th>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Position</th>
                    <th>State</th>
                    <th>Manager</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((emp) => {
                    const open = () =>
                      navigate(`/dashboard/admin/employees/${emp.id}`)
                    return (
                      <tr
                        key={emp.id}
                        className={styles.row}
                        tabIndex={0}
                        onClick={open}
                        onKeyDown={(e) => e.key === 'Enter' && open()}
                      >
                        <td className={styles.mono}>{emp.employeeNumber}</td>
                        <td>
                          <div className={styles.nameCell}>
                            <UserAvatar
                              userId={emp.userId}
                              initials={initials(emp.firstName, emp.lastName)}
                              background={avatarFor(emp.id)}
                              size={40}
                              className={styles.avatar}
                            />
                            <div className={styles.nameBlock}>
                              <span className={styles.name}>{fullName(emp)}</span>
                              <span className={styles.email}>{emp.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <DeptPill emp={emp} />
                        </td>
                        <td>{emp.position?.name || '—'}</td>
                        <td>
                          <EmployeeStateBadge state={emp.employmentState} />
                        </td>
                        <td>{emp.manager?.name || '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.grid}>
              {items.map((emp, i) => {
                const branch = branchLabel(emp)
                const typeName = emp.employmentType?.name
                return (
                  <Link
                    key={emp.id}
                    to={`/dashboard/admin/employees/${emp.id}`}
                    className={styles.card}
                    style={{
                      '--tint': colorFor(deptSeed(emp)),
                      '--i': Math.min(i, 14),
                    }}
                  >
                    <div className={styles.cardTop}>
                      <UserAvatar
                        userId={emp.userId}
                        initials={initials(emp.firstName, emp.lastName)}
                        background={avatarFor(emp.id)}
                        size={64}
                        className={styles.avatarLg}
                      />
                      <EmployeeStateBadge state={emp.employmentState} />
                    </div>

                    <div className={styles.cardName}>{fullName(emp)}</div>
                    <div className={styles.cardRole}>
                      {emp.position?.name || 'No position'}
                    </div>

                    <div className={styles.cardDept}>
                      <DeptPill emp={emp} />
                    </div>

                    <div className={styles.cardFoot}>
                      <span className={styles.footLeft}>
                        {branch ? (
                          <>
                            <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                            {branch}
                          </>
                        ) : (
                          <>
                            <Hash size={15} strokeWidth={2} aria-hidden="true" />
                            {emp.employeeNumber}
                          </>
                        )}
                      </span>
                      {typeName && <span className={styles.footRight}>{typeName}</span>}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}

      {total > 0 && (
        <footer className={styles.pagination}>
          <span className={styles.pageInfo}>
            {pageStart}–{pageEnd} of {total}
            {pages > 1 && ` · Page ${page} of ${pages}`}
          </span>
          <div className={styles.pageButtons}>
            <button
              type="button"
              className={styles.ghostBtn}
              disabled={!canPrev || employeesQuery.isFetching}
              onClick={() => setOffset((o) => Math.max(0, o - DEFAULT_LIMIT))}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
              Prev
            </button>
            <button
              type="button"
              className={styles.ghostBtn}
              disabled={!canNext || employeesQuery.isFetching}
              onClick={() => setOffset((o) => o + DEFAULT_LIMIT)}
              aria-label="Next page"
            >
              Next
              <ChevronRight size={16} strokeWidth={2.2} />
            </button>
          </div>
        </footer>
      )}

      <EmployeeCreateModal
        orgId={orgId}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  )
}