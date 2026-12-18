import type { Metadata } from "next"

import { CheckInDesk } from "@/components/staff/check-in-desk"
import { StaffNav } from "@/components/staff/staff-nav"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { requirePermission } from "@/lib/auth0"
import { getStore } from "@/lib/db"

export const metadata: Metadata = {
  title: "Check in | Stride 2027",
  robots: { index: false },
}

export default async function CheckInPage({
  searchParams,
}: PageProps<"/staff/check-in">) {
  const { permissions } = await requirePermission("check-in", "/staff/check-in")
  const { order } = await searchParams
  const people =
    typeof order === "string" && order
      ? await getStore().searchAttendees(order)
      : []

  return (
    <CheckoutShell title="Check in">
      <StaffNav permissions={permissions} />
      <CheckInDesk
        initialPeople={people}
        canMarkPaid={permissions.includes("mark-paid")}
        canManage={permissions.includes("manage-orders")}
        canCorrect={permissions.includes("correct-transfers")}
      />
    </CheckoutShell>
  )
}
