import { notFound, redirect } from "next/navigation"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { Button } from "@/components/ui/button"
import { payPalMode } from "@/lib/config"
import { approveStubOrder, getStubOrder } from "@/lib/paypal/stub"
import { formatPrice } from "@/lib/tickets"

/** Stands in for PayPal's own payment page in stub mode. */
export default async function StubPayPalPage({
  searchParams,
}: PageProps<"/checkout/stub-paypal">) {
  if (process.env.NODE_ENV === "production" || payPalMode() !== "stub") {
    notFound()
  }
  const { token } = await searchParams
  const order = typeof token === "string" ? getStubOrder(token) : undefined
  if (typeof token !== "string" || !order) notFound()

  async function approve(id: string) {
    "use server"
    if (payPalMode() !== "stub") notFound()
    approveStubOrder(id)
    redirect(`/checkout/return?token=${id}`)
  }

  async function cancel(id: string) {
    "use server"
    redirect(`/checkout/cancelled?token=${encodeURIComponent(id)}`)
  }

  return (
    <CheckoutShell title="Fake PayPal">
      <p>
        This is a test payment of {formatPrice(order.totalPence)}. No money will
        be taken.
      </p>
      <form className="flex gap-2">
        <Button type="submit" formAction={approve.bind(null, token)}>
          Approve
        </Button>
        <Button
          type="submit"
          variant="outline"
          formAction={cancel.bind(null, token)}
        >
          Cancel
        </Button>
      </form>
    </CheckoutShell>
  )
}
