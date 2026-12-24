import type { Permission } from "@/lib/permissions"

export type StaffPage = { href: string; label: string; permission: Permission }

const staffPages: StaffPage[] = [
  { href: "/staff/responses", label: "Signups", permission: "view-signups" },
  { href: "/staff/check-in", label: "Check in", permission: "check-in" },
  { href: "/staff/orders", label: "Orders", permission: "manage-orders" },
]

export function staffPagesFor(permissions: Permission[]): StaffPage[] {
  return staffPages.filter(({ permission }) => permissions.includes(permission))
}
