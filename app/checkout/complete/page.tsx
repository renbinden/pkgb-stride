import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { ClearBasket } from "@/components/tickets/clear-basket"
import { buttonVariants } from "@/components/ui/button"
import { getStore } from "@/lib/db"
import { formatPrice } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Your order | Stride 2027",
  robots: { index: false },
  referrer: "no-referrer",
}

export default async function CompletePage({
  searchParams,
}: PageProps<"/checkout/complete">) {
  const { order: id, retry } = await searchParams
  const order = typeof id === "string" ? await getStore().getOrder(id) : null
  if (!order) notFound()

  const paid = order.status === "paid"
  const payOnDoor = order.status === "pay_on_door"
  let title = "Checking your payment"
  let message =
    "We couldn't confirm your payment yet. Please don't pay again; check again in a moment."
  if (paid) {
    title = "Thank you!"
    message = order.emailSentAt
      ? "Your payment is complete. You should receive an email containing your tickets shortly."
      : "Your payment is complete, but we couldn't email your tickets."
  } else if (order.status === "payment_pending") {
    title = "Payment pending"
    message =
      "PayPal is still processing your payment. Save this page and check again later to get your tickets."
  } else if (payOnDoor) {
    title = "Order received"
    message = `Your order is unpaid. Please pay ${formatPrice(order.totalPence)} on the door. Save this page, as you'll need the reference below.`
  } else if (order.status === "cancelled") {
    title = "Order cancelled"
    message =
      "This order has been cancelled. If you weren't expecting that, contact us with the reference below."
  } else if (order.status === "review") {
    message =
      "There was a problem with your payment. Please don't pay again; contact us with the reference below."
  }

  return (
    <CheckoutShell title={title}>
      {order.status !== "pending" && <ClearBasket />}
      <p role="status">{message}</p>
      {typeof retry === "string" &&
        order.status !== "review" &&
        order.status !== "cancelled" &&
        !payOnDoor &&
        !order.emailSentAt && (
          // A plain link, because this route must not be prefetched
          <a
            href={`/checkout/return?token=${encodeURIComponent(retry)}`}
            className={buttonVariants({ className: "self-start" })}
          >
            {paid ? "Resend email" : "Check again"}
          </a>
        )}
      <ul className="flex flex-col gap-4">
        {order.attendees.map((attendee, index) => (
          <li key={index}>
            <p className="font-semibold">Person {index + 1}</p>
            {attendee.tickets.map((ticket) => (
              <p key={ticket.code} className="flex justify-between gap-4">
                <span>{ticket.name}</span>
                <span>{formatPrice(ticket.pricePence)}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t pt-4 font-semibold">
        <span>{payOnDoor ? "To pay on the door" : "Total"}</span>
        <span>{formatPrice(order.totalPence)}</span>
      </p>
      <p className="break-all text-muted-foreground">Reference: {order.id}</p>
      {(paid || payOnDoor || order.status === "payment_pending") && (
        <Link href="/" className={buttonVariants({ className: "self-start" })}>
          Back to homepage
        </Link>
      )}
    </CheckoutShell>
  )
}
