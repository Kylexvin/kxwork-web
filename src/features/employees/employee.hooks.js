// src/features/employees/employee.hooks.js
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import {
  fetchEmployees,
  fetchDepartments,
  fetchPositions,
  fetchEmploymentTypes,
  fetchOrgBranches,
  fetchOrgMembers,
  getEmployee,
  getEmployeeHistory,
  createEmployee,
  updateEmployee,
  updateEmployeeBranches,
  linkEmployeeUser,
  inviteEmployee,
  activateEmployee,
  changeEmployeeState,
} from './employee.api'

// ============================================================
// Query key convention
// ============================================================

export const employeeKeys = {
  all: ['kxwork', 'employees'],
  lists: () => [...employeeKeys.all, 'list'],
  list: (orgId, filters) => [...employeeKeys.lists(), orgId, filters],
  details: () => [...employeeKeys.all, 'detail'],
  detail: (orgId, id) => [...employeeKeys.details(), orgId, id],
  histories: () => [...employeeKeys.all, 'history'],
  history: (orgId, id, params) => [
    ...employeeKeys.histories(),
    orgId,
    id,
    params,
  ],
}

export const departmentKeys = {
  all: ['kxwork', 'departments'],
  lists: () => [...departmentKeys.all, 'list'],
  list: (orgId, params) => [...departmentKeys.lists(), orgId, params],
}

export const positionKeys = {
  all: ['kxwork', 'positions'],
  lists: () => [...positionKeys.all, 'list'],
  list: (orgId, params) => [...positionKeys.lists(), orgId, params],
}

export const employmentTypeKeys = {
  all: ['kxwork', 'employmentTypes'],
  lists: () => [...employmentTypeKeys.all, 'list'],
  list: (orgId, params) => [...employmentTypeKeys.lists(), orgId, params],
}

// Platform-level branch data. Not kxwork-prefixed — it comes from
// Suite's branch endpoint. Kept under 'platform' so future cross-product
// invalidation (e.g. Suite admin renames a branch) can target it without
// touching KxWork caches.
export const branchKeys = {
  all: ['platform', 'branches'],
  list: (orgId) => [...branchKeys.all, 'list', orgId],
}

// Platform-level member data. Same rationale — Suite owns membership.
export const memberKeys = {
  all: ['platform', 'members'],
  list: (orgId) => [...memberKeys.all, 'list', orgId],
}

// ============================================================
// Employee queries
// ============================================================

export function useEmployees(orgId, params) {
  return useQuery({
    queryKey: employeeKeys.list(orgId, params),
    queryFn: () => fetchEmployees(orgId, params),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  })
}

export function useEmployee(orgId, employeeId) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: employeeKeys.detail(orgId, employeeId),
    queryFn: () => getEmployee(orgId, employeeId),
    enabled: !!orgId && !!employeeId,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    // Seed from any cached list page so the detail opens instantly
    placeholderData: () => {
      const lists = qc.getQueriesData({ queryKey: employeeKeys.lists() })
      for (const [key, data] of lists) {
        if (key[3] !== orgId) continue
        const hit = data?.items?.find((e) => e.id === employeeId)
        if (hit) return hit
      }
      return undefined
    },
  })
}

export function useEmployeeHistory(orgId, employeeId, params = {}) {
  return useQuery({
    queryKey: employeeKeys.history(orgId, employeeId, params),
    queryFn: () => getEmployeeHistory(orgId, employeeId, params),
    enabled: !!orgId && !!employeeId,
    staleTime: 60_000,
  })
}

// ============================================================
// Picker queries
// ============================================================

export function useDepartments(orgId, params) {
  return useQuery({
    queryKey: departmentKeys.list(orgId, params),
    queryFn: () => fetchDepartments(orgId, params),
    enabled: !!orgId,
    staleTime: 5 * 60_000,
  })
}

export function usePositions(orgId, params) {
  return useQuery({
    queryKey: positionKeys.list(orgId, params),
    queryFn: () => fetchPositions(orgId, params),
    enabled: !!orgId,
    staleTime: 5 * 60_000,
  })
}

export function useEmploymentTypes(orgId, params) {
  return useQuery({
    queryKey: employmentTypeKeys.list(orgId, params),
    queryFn: () => fetchEmploymentTypes(orgId, params),
    enabled: !!orgId,
    staleTime: 5 * 60_000,
  })
}

export function useOrgBranches(orgId) {
  return useQuery({
    queryKey: branchKeys.list(orgId),
    queryFn: () => fetchOrgBranches(orgId),
    enabled: !!orgId,
    staleTime: 5 * 60_000,
  })
}

export function useOrgMembers(orgId) {
  return useQuery({
    queryKey: memberKeys.list(orgId),
    queryFn: () => fetchOrgMembers(orgId),
    enabled: !!orgId,
    staleTime: 60_000,
  })
}

// ============================================================
// Mutations
//
// Every mutation invalidates the entire ['kxwork', 'employees']
// prefix on success. This is deliberately broad — the employee
// object shows in the list, the detail page, and every history
// entry's snapshot. One invalidate covers all three.
// ============================================================

export function useCreateEmployee(orgId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => createEmployee(orgId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useUpdateEmployee(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch) => updateEmployee(orgId, employeeId, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useUpdateEmployeeBranches(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (branchIds) =>
      updateEmployeeBranches(orgId, employeeId, branchIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useLinkEmployeeUser(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId) => linkEmployeeUser(orgId, employeeId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
      // A successful link might mean the user is no longer "available"
      // in the picker. Invalidate the linked-employees query too so
      // next open of the modal sees the fresh state.
      qc.invalidateQueries({ queryKey: employeeKeys.lists() })
    },
  })
}

export function useInviteEmployee(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => inviteEmployee(orgId, employeeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useActivateEmployee(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dateJoined) =>
      activateEmployee(orgId, employeeId, dateJoined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useChangeEmployeeState(orgId, employeeId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ employmentState, reason }) =>
      changeEmployeeState(orgId, employeeId, employmentState, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}