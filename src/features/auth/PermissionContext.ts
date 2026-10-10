import { createContext, useContext } from 'react'

export const PermissionContext = createContext<string[]>([])
export const usePermissions = () => {
  const permissions = useContext(PermissionContext)
  return (code: string) => permissions.includes(code)
}
