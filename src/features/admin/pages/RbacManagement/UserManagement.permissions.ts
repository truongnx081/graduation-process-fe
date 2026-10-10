/** Screen capabilities must match the backend permission catalogue. */
export const userPermissions = {
  "view": "VIEW_USERS",
  "create": "USERS_CREATE",
  "update": "USERS_UPDATE",
  "assignRole": "USERS_ASSIGN_ROLE"
} as const
