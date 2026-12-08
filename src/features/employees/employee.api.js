// src/features/employees/employee.api.js
import axios from 'axios'
import { DEFAULT_LIMIT, DEFAULT_OFFSET, DEPARTMENT_FETCH_LIMIT } from './constants'

// ============================================================
// Employees — list
// GET /organizations/:orgId/kxwork/employees
// ============================================================

export async function fetchEmployees(orgId, params = {}) {
  if (!orgId) throw new Error('orgId is required')

  const query = {
    limit: params.limit ?? DEFAULT_LIMIT,
    offset: params.offset ?? DEFAULT_OFFSET,
  }

  if (params.search) query.search = params.search
  if (params.departmentId) query.departmentId = params.departmentId
  if (params.employmentState) query.employmentState = params.employmentState

  if (params.positionId) query.positionId = params.positionId
  if (params.employmentTypeId) query.employmentTypeId = params.employmentTypeId
  if (params.managerId) query.managerId = params.managerId
  if (params.branchId) query.branchId = params.branchId
  if (typeof params.isLinked === 'boolean') query.isLinked = params.isLinked
  if (typeof params.includeDeleted === 'boolean') {
    query.includeDeleted = params.includeDeleted
  }

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/employees`,
    { params: query }
  )
  return data
}

// ============================================================
// Departments
// GET /organizations/:orgId/kxwork/departments
//
// Optional params:
//   isActive  bool  — filter to active-only (recommended for pickers)
//   limit     int   — default DEPARTMENT_FETCH_LIMIT (200)
//   offset    int   — default 0
//   search    string
//   parentId  uuid
// ============================================================

export async function fetchDepartments(orgId, params = {}) {
  if (!orgId) throw new Error('orgId is required')

  const query = {
    limit: params.limit ?? DEPARTMENT_FETCH_LIMIT,
    offset: params.offset ?? 0,
  }

  if (typeof params.isActive === 'boolean') query.isActive = params.isActive
  if (params.search) query.search = params.search
  if (params.parentId) query.parentId = params.parentId

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/departments`,
    { params: query }
  )
  return data
}

// ============================================================
// Positions
// GET /organizations/:orgId/kxwork/positions
//
// Response: { items, total, limit, offset }
// Each item: { id, organizationId, name, code, description,
//              departmentId, grade, isActive, createdAt, updatedAt,
//              deletedAt, department: { id, name } | null,
//              _count: { employees } }
// ============================================================

export async function fetchPositions(orgId, params = {}) {
  if (!orgId) throw new Error('orgId is required')

  const query = {
    limit: params.limit ?? DEPARTMENT_FETCH_LIMIT,
    offset: params.offset ?? 0,
  }

  if (typeof params.isActive === 'boolean') query.isActive = params.isActive
  if (params.departmentId) query.departmentId = params.departmentId
  if (params.search) query.search = params.search

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/positions`,
    { params: query }
  )
  return data
}

// ============================================================
// Employment Types
// GET /organizations/:orgId/kxwork/employment-types
//
// Response: { items, total, limit, offset }
// Each item: { id, organizationId, name, description, isActive,
//              createdAt, updatedAt, deletedAt, _count: { employees } }
// ============================================================

export async function fetchEmploymentTypes(orgId, params = {}) {
  if (!orgId) throw new Error('orgId is required')

  const query = {
    limit: params.limit ?? DEPARTMENT_FETCH_LIMIT,
    offset: params.offset ?? 0,
  }

  if (typeof params.isActive === 'boolean') query.isActive = params.isActive
  if (params.search) query.search = params.search

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/employment-types`,
    { params: query }
  )
  return data
}

// ============================================================
// Employee — detail
// GET /organizations/:orgId/kxwork/employees/:id
// Response wrapper: { employee: {...} } — unwrapped below.
// ============================================================

export async function getEmployee(orgId, employeeId) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/employees/${employeeId}`
  )
  return data.employee
}

// ============================================================
// Employee — history
// GET /organizations/:orgId/kxwork/employees/:id/history
// ============================================================

export async function getEmployeeHistory(orgId, employeeId, params = {}) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')

  const query = {
    limit: params.limit ?? DEFAULT_LIMIT,
    offset: params.offset ?? DEFAULT_OFFSET,
  }

  const { data } = await axios.get(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/history`,
    { params: query }
  )
  return data
}

// ============================================================
// Employee — create
// POST /organizations/:orgId/kxwork/employees
// Body: { employeeNumber, firstName, lastName, email, phone? }
// ============================================================

export async function createEmployee(orgId, payload) {
  if (!orgId) throw new Error('orgId is required')
  if (!payload) throw new Error('payload is required')

  const { data } = await axios.post(
    `/organizations/${orgId}/kxwork/employees`,
    payload
  )
  return data.employee
}

// ============================================================
// Employee — partial update
// PATCH /organizations/:orgId/kxwork/employees/:id
//
// Accepted fields (anything else → 400 "Unsupported fields"):
//   PROFILE: firstName, lastName, email, phone
//   TRACKED: departmentId, positionId, managerId, employmentTypeId
//   FLAG:    isPromotion (boolean)
//
// Not accepted: dateJoined, employmentState, employeeNumber, userId, branches.
// Caller sends only changed fields — this function does not diff.
// ============================================================

export async function updateEmployee(orgId, employeeId, patch) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')
  if (!patch || Object.keys(patch).length === 0) {
    throw new Error('patch object is empty')
  }

  const { data } = await axios.patch(
    `/organizations/${orgId}/kxwork/employees/${employeeId}`,
    patch
  )
  return data.employee
}

// ============================================================
// Employee — activate (DRAFT → ACTIVE)
// POST /organizations/:orgId/kxwork/employees/:id/activate
// ============================================================

export async function activateEmployee(orgId, employeeId, dateJoined) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')
  if (!dateJoined) throw new Error('dateJoined is required')

  const { data } = await axios.post(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/activate`,
    { dateJoined }
  )
  return data.employee
}

// ============================================================
// Employee — state change
// PATCH /organizations/:orgId/kxwork/employees/:id/state
// Body: { employmentState, reason? }
// Note: DRAFT → ACTIVE must use /activate, not this endpoint.
// ============================================================

export async function changeEmployeeState(orgId, employeeId, employmentState, reason) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')
  if (!employmentState) throw new Error('employmentState is required')

  const body = { employmentState }
  if (reason) body.reason = reason

  const { data } = await axios.patch(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/state`,
    body
  )
  return data.employee
}

// ============================================================
// Organization branches (platform endpoint — not kxwork-prefixed)
// GET /organizations/:orgId/branches
//
// Returns the full branch list for the org. Used to populate the
// employee-branch picker. The backend returns all branches including
// inactive — the picker filters isActive: true client-side.
//
// Response: { items: [{ id, name, code, isActive, isDefault, ... }], total }
// ============================================================

export async function fetchOrgBranches(orgId) {
  if (!orgId) throw new Error('orgId is required')

  const { data } = await axios.get(`/organizations/${orgId}/branches`, {
    params: { limit: 200, offset: 0 },
  })
  return data
}

// ============================================================
// Employee — replace branch assignments
// PUT /organizations/:orgId/kxwork/employees/:id/branches
//
// Body: { branchIds: [...] }
// Replace semantics — the array becomes the complete set.
//   [] removes all branch assignments.
//   Ids omitted from the array are removed (BRANCH_REMOVED history).
//   Ids added are assigned (BRANCH_ASSIGNED history).
// Atomic — one transaction.
//
// Response: { employee: { ... } } — unwrapped below.
// ============================================================

export async function updateEmployeeBranches(orgId, employeeId, branchIds) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')
  if (!Array.isArray(branchIds)) {
    throw new Error('branchIds must be an array')
  }

  const { data } = await axios.put(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/branches`,
    { branchIds }
  )
  return data.employee
}

// ============================================================
// Organization members
// GET /organizations/:orgId/members
//
// Response: { members: [{ id, userId, organizationId, roleId,
//   isActive, joinedAt, hasAllBranches,
//   user: { id, email, firstName, lastName } }] }
//
// NOT paginated — returns all members in one payload.
// Flat `members` array, not wrapped in `items`.
// ============================================================

export async function fetchOrgMembers(orgId) {
  if (!orgId) throw new Error('orgId is required')
  const { data } = await axios.get(`/organizations/${orgId}/members`)
  return data.members ?? []
}

// ============================================================
// Employee — link existing Suite user
// PUT /organizations/:orgId/kxwork/employees/:id/linkUser
// Body: { userId }
// Response: { employee: { ... } }
// ============================================================

export async function linkEmployeeUser(orgId, employeeId, userId) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')
  if (!userId) throw new Error('userId is required')

  const { data } = await axios.put(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/linkUser`,
    { userId }
  )
  return data.employee
}

// ============================================================
// Employee — invite via email
// POST /organizations/:orgId/kxwork/employees/:id/invite
// Body: {} (role and branches deferred to post-accept)
// Response: { invitation: { ... } }
// ============================================================

export async function inviteEmployee(orgId, employeeId) {
  if (!orgId) throw new Error('orgId is required')
  if (!employeeId) throw new Error('employeeId is required')

  const { data } = await axios.post(
    `/organizations/${orgId}/kxwork/employees/${employeeId}/invite`,
    {}
  )
  return data.invitation
}