// src/features/employees/constants.js

// ============================================================
// Employment states — matches Prisma KxWorkEmploymentState enum.
// ============================================================

export const EMPLOYMENT_STATES = [
  'DRAFT',
  'ACTIVE',
  'SUSPENDED',
  'RESIGNED',
  'TERMINATED',
  'ARCHIVED',
]

export const EMPLOYMENT_STATE_LABELS = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  RESIGNED: 'Resigned',
  TERMINATED: 'Terminated',
  ARCHIVED: 'Archived',
}

export const EMPLOYMENT_STATE_FILTERS = ['DRAFT', 'ACTIVE', 'SUSPENDED']

export const EMPLOYMENT_STATE_TONES = {
  DRAFT: 'warning',
  ACTIVE: 'success',
  SUSPENDED: 'danger',
  RESIGNED: 'neutral',
  TERMINATED: 'neutral',
  ARCHIVED: 'neutral',
}

// ============================================================
// Pagination defaults
// ============================================================

export const DEFAULT_LIMIT = 50
export const DEFAULT_OFFSET = 0
export const DEPARTMENT_FETCH_LIMIT = 200

// ============================================================
// History change types — matches Prisma KxWorkEmploymentChangeType.
//
// Only the types we've confirmed from real data are listed here. If
// the backend emits a type not in this map, the timeline component
// falls back to the raw value with a neutral tone — never crashes.
// ============================================================

export const CHANGE_TYPE_LABELS = {
  CREATED: 'Created',
  HIRED: 'Hired',
  STATE_CHANGED: 'State changed',
  DEPARTMENT_CHANGED: 'Department changed',
  BRANCH_ASSIGNED: 'Branch assigned',
  BRANCH_REMOVED: 'Branch removed',
  POSITION_CHANGED: 'Position changed',
  PROMOTED: 'Promoted',
  MANAGER_CHANGED: 'Manager changed',
  EMPLOYMENT_TYPE_CHANGED: 'Employment type changed',
  SALARY_CHANGED: 'Salary changed',
}

// Timeline dot + label tone. Groups similar events visually:
//   success = positive life events (created, hired, promoted)
//   info    = structural changes (dept, position, manager, type)
//   warning = attention (suspended via state change)
//   neutral = everything else, and unknown types
export const CHANGE_TYPE_TONES = {
  CREATED: 'info',
  HIRED: 'success',
  PROMOTED: 'success',
  STATE_CHANGED: 'warning',
  DEPARTMENT_CHANGED: 'info',
  POSITION_CHANGED: 'info',
  MANAGER_CHANGED: 'info',
  EMPLOYMENT_TYPE_CHANGED: 'info',
  BRANCH_ASSIGNED: 'info',
  BRANCH_REMOVED: 'info',
  SALARY_CHANGED: 'neutral',
}

// ============================================================
// Actions available per current employment state.
//
// State machine (from backend):
//   DRAFT      → ACTIVE (via /activate), TERMINATED, ARCHIVED
//   ACTIVE     → SUSPENDED, RESIGNED (self-service only, not admin),
//                TERMINATED, ARCHIVED
//   SUSPENDED  → ACTIVE (via /state), RESIGNED, TERMINATED, ARCHIVED
//   RESIGNED   → ARCHIVED
//   TERMINATED → ARCHIVED
//   ARCHIVED   → (terminal, no actions)
//
// "modal" drives which variant of EmployeeActionModal opens:
//   'activate'   → asks for dateJoined
//   'state'      → asks for optional reason (suspend, generic state)
//   'confirm'    → just confirms, no fields (re-activate)
//   'terminate'  → asks for optional reason, for-cause copy
//   'archive'    → asks for optional reason, terminal warning copy
//
// "tone" drives button color: 'primary' | 'danger'
//
// States not present as keys have no actions — terminal states.
// ============================================================

export const ACTIONS_FOR_STATE = {
  DRAFT: [
    {
      key: 'activate',
      label: 'Activate',
      tone: 'primary',
      modal: 'activate',
    },
    {
      key: 'terminate',
      label: 'Terminate',
      tone: 'danger',
      modal: 'terminate',
      payload: { employmentState: 'TERMINATED' },
    },
    {
      key: 'archive',
      label: 'Archive',
      tone: 'danger',
      modal: 'archive',
      payload: { employmentState: 'ARCHIVED' },
    },
  ],
  ACTIVE: [
    {
      key: 'suspend',
      label: 'Suspend',
      tone: 'danger',
      modal: 'state',
      payload: { employmentState: 'SUSPENDED' },
    },
    {
      key: 'terminate',
      label: 'Terminate',
      tone: 'danger',
      modal: 'terminate',
      payload: { employmentState: 'TERMINATED' },
    },
    {
      key: 'archive',
      label: 'Archive',
      tone: 'danger',
      modal: 'archive',
      payload: { employmentState: 'ARCHIVED' },
    },
  ],
  SUSPENDED: [
    {
      key: 'reactivate',
      label: 'Re-activate',
      tone: 'primary',
      modal: 'confirm',
      payload: { employmentState: 'ACTIVE' },
    },
    {
      key: 'terminate',
      label: 'Terminate',
      tone: 'danger',
      modal: 'terminate',
      payload: { employmentState: 'TERMINATED' },
    },
    {
      key: 'archive',
      label: 'Archive',
      tone: 'danger',
      modal: 'archive',
      payload: { employmentState: 'ARCHIVED' },
    },
  ],
  RESIGNED: [
    {
      key: 'archive',
      label: 'Archive',
      tone: 'danger',
      modal: 'archive',
      payload: { employmentState: 'ARCHIVED' },
    },
  ],
  TERMINATED: [
    {
      key: 'archive',
      label: 'Archive',
      tone: 'danger',
      modal: 'archive',
      payload: { employmentState: 'ARCHIVED' },
    },
  ],
  // ARCHIVED: no entry — terminal state, no actions.
}