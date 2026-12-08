// src/components/layout/nav/navItems.js
import {
  Users,
  Building2,
  Briefcase,
  FileText,
  UsersRound,
  CalendarClock,
  Clock,
  CalendarOff,
  FolderKanban,
  ListChecks,
  BarChart3,
  Settings,
  User,
  CalendarDays,
  History,
} from 'lucide-react'

// Route prefix — single source of truth. If we ever move from
// /dashboard/* to /kxwork/*, this is the one line that changes.
const ADMIN = '/dashboard/admin'
const EMPLOYEE = '/dashboard/employee'
const MANAGER = '/dashboard/manager'

// ============================================================
// ADMIN NAV (used by 'admin' AND 'org' views)
// Items are grouped by section. Each item may carry:
//   requires  — permission string; item hidden if missing
//   soon      — no route yet; clicking goes to the wildcard placeholder
// ============================================================

export const ADMIN_NAV = [
  {
    section: 'People',
    items: [
      {
        to: `${ADMIN}/employees`,
        label: 'Employees',
        icon: Users,
        requires: 'kxwork.employee.view',
      },
      {
        to: `${ADMIN}/departments`,
        label: 'Departments',
        icon: Building2,
        requires: 'kxwork.department.view',
      },
      {
        to: `${ADMIN}/positions`,
        label: 'Positions',
        icon: Briefcase,
        requires: 'kxwork.position.view',
      },
      {
        to: `${ADMIN}/employment-types`,
        label: 'Employment Types',
        icon: FileText,
        requires: 'kxwork.employmentType.view',
      },
      {
        to: `${ADMIN}/workforce-groups`,
        label: 'Workforce Groups',
        icon: UsersRound,
        requires: 'kxwork.workforceGroup.view',
      },
    ],
  },
  {
    section: 'Operations',
    items: [
      {
        to: `${ADMIN}/schedules`,
        label: 'Schedules',
        icon: CalendarClock,
        requires: 'kxwork.schedule.view',
      },
      {
        to: `${ADMIN}/attendance`,
        label: 'Attendance',
        icon: Clock,
        soon: true,
      },
      {
        to: `${ADMIN}/leave`,
        label: 'Leave',
        icon: CalendarOff,
        soon: true,
      },
    ],
  },
  {
    section: 'Work',
    items: [
      {
        to: `${ADMIN}/projects`,
        label: 'Projects',
        icon: FolderKanban,
        soon: true,
      },
      {
        to: `${ADMIN}/tasks`,
        label: 'Tasks',
        icon: ListChecks,
        soon: true,
      },
    ],
  },
  {
    section: 'Reports',
    items: [
      {
        to: `${ADMIN}/reports`,
        label: 'Reports',
        icon: BarChart3,
        soon: true,
      },
    ],
  },
  {
    section: 'Settings',
    items: [
      {
        to: `${ADMIN}/settings`,
        label: 'Settings',
        icon: Settings,
        soon: true,
      },
    ],
  },
]

// ============================================================
// EMPLOYEE NAV (used by 'employee' AND 'manager' views)
// Manager view adds the "My team" section when directReportsCount > 0.
// ============================================================

export const EMPLOYEE_NAV = [
  {
    section: 'Me',
    items: [
      {
        to: EMPLOYEE,
        label: 'My Profile',
        icon: User,
        end: true, // exact match for the root of the section
      },
      {
        to: `${EMPLOYEE}/schedule`,
        label: 'My Schedule',
        icon: CalendarDays,
        soon: true,
      },
      {
        to: `${EMPLOYEE}/history`,
        label: 'My History',
        icon: History,
        soon: true,
      },
      {
        to: `${EMPLOYEE}/leave`,
        label: 'My Leave',
        icon: CalendarOff,
        soon: true,
      },
      {
        to: `${EMPLOYEE}/tasks`,
        label: 'My Tasks',
        icon: ListChecks,
        soon: true,
      },
      {
        to: `${EMPLOYEE}/timesheets`,
        label: 'My Timesheets',
        icon: Clock,
        soon: true,
      },
    ],
  },
]

// Manager additions — appended to EMPLOYEE_NAV only when the user
// is in the manager view (or has direct reports and is in employee).
export const MANAGER_EXTRA_NAV = [
  {
    section: 'My team',
    items: [
      {
        to: `${MANAGER}/team`,
        label: 'My Team',
        icon: Users,
      },
      {
        to: `${MANAGER}/team/schedules`,
        label: 'Team Schedules',
        icon: CalendarClock,
        soon: true,
      },
      {
        to: `${MANAGER}/team/attendance`,
        label: 'Team Attendance',
        icon: Clock,
        soon: true,
      },
      {
        to: `${MANAGER}/team/leave`,
        label: 'Team Leave',
        icon: CalendarOff,
        soon: true,
      },
    ],
  },
]

// ============================================================
// Labels for the ComingSoon placeholder, keyed by the last URL
// segment. Used by <ComingSoon /> when rendering the wildcard route.
// ============================================================

export const COMING_SOON_LABELS = {
  // admin
  attendance: 'Attendance',
  leave: 'Leave',
  projects: 'Projects',
  tasks: 'Tasks',
  reports: 'Reports',
  settings: 'Settings',
  // employee
  schedule: 'My Schedule',
  history: 'My History',
  timesheets: 'My Timesheets',
  // manager (matched under the /team/ segment)
  schedules: 'Team Schedules',
  // 'attendance' and 'leave' already defined above
}