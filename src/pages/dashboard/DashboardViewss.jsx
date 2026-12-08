// src/pages/dashboard/DashboardViews.jsx
import { useDashboard } from '../../context/DashboardContext'
import styles from './DashboardViews.module.css'

function ViewStub({ title, description }) {
  const { banner } = useDashboard()
  return (
    <section className={styles.wrap}>
      {banner && (
        <div className={styles.banner} role="status">
          {banner}
        </div>
      )}
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.sub}>{description}</p>
    </section>
  )
}

export const AdminDashboard = () => (
  <ViewStub
    title="Admin"
    description="Setup and configuration: departments, positions, employment types, workforce groups and schedules."
  />
)

export const OrgDashboard = () => (
  <ViewStub
    title="Organization"
    description="People operations: employees, activations and invitations."
  />
)

export const ManagerDashboard = () => (
  <ViewStub title="My team" description="Your direct reports." />
)

export const EmployeeDashboard = () => (
  <ViewStub title="My work" description="Your profile and schedule." />
)