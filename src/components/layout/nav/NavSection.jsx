// src/components/layout/nav/NavSection.jsx
import { NavLink } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import styles from './NavSection.module.css'

export default function NavSection({ section, collapsed = false, index = 0 }) {
  return (
    <div
      className={`${styles.section} ${collapsed ? styles.collapsed : ''}`}
      style={{ '--s': index }}
    >
      <p className={styles.label}>{section.section}</p>

      <ul className={styles.list}>
        {section.items.map((item, i) => {
          const Icon = item.icon
          return (
             <li key={item.key ?? item.to} className={styles.item} style={{ '--i': i }}>
              <NavLink
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `${styles.link} ${isActive ? styles.active : ''}`
                }
              >
                {Icon && (
                  <Icon
                    size={20}
                    strokeWidth={1.9}
                    className={styles.icon}
                    aria-hidden="true"
                  />
                )}
                <span className={styles.text}>{item.label}</span>
                {item.soon && <span className={styles.soon}>Soon</span>}
                {item.external && (
                  <ArrowUpRight
                    size={14}
                    strokeWidth={2.2}
                    className={styles.ext}
                    aria-hidden="true"
                  />
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </div>
  )
}