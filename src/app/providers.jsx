// src/app/providers.jsx
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '../context/ThemeContext'
import { AuthProvider } from '../context/AuthContext'
import { PermissionsProvider } from '../context/PermissionsContext'
import { DashboardProvider } from '../context/DashboardContext'
import { Toaster } from 'sonner'
import { queryClient } from './queryClient'

export function Providers({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <PermissionsProvider>
            <DashboardProvider>
              {children}
              <Toaster
                position="top-right"
                theme="system"
                richColors
                closeButton
                style={{
                  '--normal-bg': 'var(--kx-bg-800)',
                  '--normal-text': 'var(--kx-text)',
                  '--normal-border': 'var(--kx-border-strong)',
                  fontFamily: 'var(--kx-font-sans)',
                }}
                toastOptions={{
                  style: {
                    borderRadius: 'var(--kx-radius-lg)',
                    fontSize: 'var(--kx-fs-base)',
                  },
                }}
              />
            </DashboardProvider>
          </PermissionsProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}