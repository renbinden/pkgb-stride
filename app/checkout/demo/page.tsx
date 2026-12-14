import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { isDemo } from "@/lib/config"
import { decodeDemoOrder } from "@/lib/demo"
import { formatPrice } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Demo payment | Stride 2027",
  robots: { index: false },
}

/** Stands in for PayPal's payment page in demo mode. */
export default async function DemoPaymentPage({
  searchParams,
}: PageProps<"/checkout/demo">) {
  if (!isDemo()) notFound()
  const { order: encoded } = await searchParams
  const order = decodeDemoOrder(encoded)
  if (!order) notFound()

  return (
    <CheckoutShell title="Demo payment">
      <p>
        On the real site, this is where PayPal would take a payment of{" "}
        {formatPrice(order.totalPence)}. This is a demo, so no money will be
        taken and no tickets will be issued.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/checkout/demo/complete?order=${encoded}`}
          className={buttonVariants()}
        >
          Approve
        </Link>
        <Link
          href="/checkout"
          className={buttonVariants({ variant: "outline" })}
        >
          Cancel
        </Link>
      </div>
    </CheckoutShell>
  )
}
