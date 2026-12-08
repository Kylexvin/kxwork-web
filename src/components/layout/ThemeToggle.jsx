// src/components/layout/ThemeToggle.jsx
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext' // ADAPT

export default function ThemeToggle({ className }) {
  // ADAPT: change these two names if your ThemeContext exports different ones
  const { theme, toggleTheme } = useTheme()
  const isLight = theme === 'light'

  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Dark theme' : 'Light theme'}
    >
      {isLight ? (
        <Moon size={18} strokeWidth={2} />
      ) : (
        <Sun size={18} strokeWidth={2} />
      )}
    </button>
  )
}