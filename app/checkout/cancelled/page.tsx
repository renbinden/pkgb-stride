import type { Metadata } from "next"
import Link from "next/link"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { getStore } from "@/lib/db"

export const metadata: Metadata = {
  title: "Payment not completed | Stride 2027",
}

export default async function CancelledPage({
  searchParams,
}: PageProps<"/checkout/cancelled">) {
  const { token, reason } = await searchParams
  const order =
    typeof token === "string"
      ? await getStore().getOrderByPayPalId(token)
      : null
  const unpaid = order?.status === "pending"

  return (
    <CheckoutShell title="Payment not completed">
      {order && !unpaid ? (
        <>
          <p>We already have a payment for this order.</p>
          <Link
            href={`/checkout/complete?order=${order.id}`}
            className={buttonVariants({ className: "self-start" })}
          >
            View order
          </Link>
        </>
      ) : (
        <>
          <p>
            {reason === "declined"
              ? "Your payment was declined. You can try again with a different payment method."
              : "You haven't been charged."}
            {unpaid && " We've kept your details so you can still pay."}
          </p>
          <div className="flex flex-wrap gap-2">
            {unpaid && order.approveUrl && (
              <a href={order.approveUrl} className={buttonVariants()}>
                Try PayPal again
              </a>
            )}
            <Link
              href="/#tickets"
              className={buttonVariants({ variant: "outline" })}
            >
              Start over
            </Link>
          </div>
        </>
      )}
    </CheckoutShell>
  )
}
