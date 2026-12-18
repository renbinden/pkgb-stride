import { buttonVariants } from "@/components/ui/button"
import type { Permission } from "@/lib/permissions"

const pages: { href: string; label: string; permission: Permission }[] = [
  { href: "/staff/responses", label: "Signups", permission: "view-signups" },
  { href: "/staff/check-in", label: "Check in", permission: "check-in" },
  { href: "/staff/orders", label: "Orders", permission: "manage-orders" },
]

export function StaffNav({ permissions }: { permissions: Permission[] }) {
  const allowed = pages.filter(({ permission }) =>
    permissions.includes(permission)
  )
  if (allowed.length === 0) return null
  return (
    <nav aria-label="Staff" className="flex flex-wrap gap-2">
      {allowed.map(({ href, label }) => (
        <a
          key={href}
          href={href}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {label}
        </a>
      ))}
    </nav>
  )
}
