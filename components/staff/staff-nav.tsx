import { buttonVariants } from "@/components/ui/button"
import type { Permission } from "@/lib/permissions"
import { staffPagesFor } from "@/lib/staff-pages"

export function StaffNav({ permissions }: { permissions: Permission[] }) {
  const allowed = staffPagesFor(permissions)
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
