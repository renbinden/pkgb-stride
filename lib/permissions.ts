export type Permission =
  | "view-signups"
  | "view-accessibility"
  | "export-signups"
  | "mark-paid"
  | "check-in"
  | "correct-transfers"
  | "manage-orders"
  | "cancel-orders"

export const ROLES_CLAIM = "https://puzzlekingdom.co.uk/roles"

/** Keyed by the role's name in Auth0. */
const rolePermissions = new Map<string, Permission[]>([
  [
    "admin",
    [
      "view-signups",
      "view-accessibility",
      "export-signups",
      "mark-paid",
      "check-in",
      "correct-transfers",
      "manage-orders",
      "cancel-orders",
    ],
  ],
])

export function permissionsFor(roles: string[]): Permission[] {
  return [...new Set(roles.flatMap((role) => rolePermissions.get(role) ?? []))]
}
