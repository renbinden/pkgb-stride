import type { Metadata } from "next"

import { formatDate, statusLabels } from "@/components/staff/order-status"
import { StaffNav } from "@/components/staff/staff-nav"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { Button } from "@/components/ui/button"
import { requirePermission } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { formatPrice } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Orders | Stride 2027",
  robots: { index: false },
}

export default async function OrdersPage({
  searchParams,
}: PageProps<"/staff/orders">) {
  const { permissions } = await requirePermission(
    "manage-orders",
    "/staff/orders"
  )
  const { q } = await searchParams
  const query = typeof q === "string" ? q.trim().slice(0, 254) : ""
  const orders = await getStore().searchOrders(query || null)

  return (
    <CheckoutShell title="Orders">
      <StaffNav permissions={permissions} />
      <form className="flex items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          Search by name, email, ticket code, or order or PayPal reference
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={254}
            autoComplete="off"
            className="h-11 w-full min-w-0 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
          />
        </label>
        <Button type="submit">Search</Button>
      </form>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          {query ? `Results for “${query}”` : "Needs attention"}
        </h2>
        {orders.length === 0 ? (
          <p className="text-muted-foreground">
            {query
              ? "No orders found. Try part of the email address, in case it was mistyped."
              : "No payments are stuck, and every paid order's tickets have been emailed."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <a
                  href={`/staff/orders/${order.id}`}
                  className="flex flex-col gap-1 border p-4 hover:bg-muted/50"
                >
                  <span className="font-semibold wrap-anywhere">
                    {order.names.join(", ")}
                  </span>
                  <span className="text-sm wrap-anywhere text-muted-foreground">
                    {order.email} · {statusLabels[order.status]} ·{" "}
                    {formatPrice(order.totalPence)} ·{" "}
                    {formatDate(order.createdAt)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {orders.length === 50 && (
          <p className="text-muted-foreground">
            Only the newest 50 are shown. Search for something more specific.
          </p>
        )}
      </section>
    </CheckoutShell>
  )
}
