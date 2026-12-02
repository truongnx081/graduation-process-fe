import type { ReactElement, ReactNode } from 'react'
import { render } from '@testing-library/react'
import { UIProvider } from '@/components/ui/UIProvider'
import { PermissionContext } from '@/features/auth/PermissionContext'

export interface RenderOptions {
  /** Permission codes granted to the rendered tree, consumed via usePermissions(). */
  permissions?: string[]
}

function AllProviders({ children, permissions = [] }: { children: ReactNode; permissions?: string[] }) {
  return (
    <UIProvider>
      <PermissionContext.Provider value={permissions}>{children}</PermissionContext.Provider>
    </UIProvider>
  )
}

export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  return render(ui, {
    wrapper: ({ children }) => <AllProviders permissions={options.permissions}>{children}</AllProviders>,
  })
}

export * from '@testing-library/react'
