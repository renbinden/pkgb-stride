import { render } from "@react-email/render"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { ClearBasket } from "@/components/tickets/clear-basket"
import { buttonVariants } from "@/components/ui/button"
import { isDemo } from "@/lib/config"
import { decodeDemoOrder } from "@/lib/demo"
import { TicketEmail } from "@/lib/email/ticket-email"
import { formatPrice } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Demo complete | Stride 2027",
  robots: { index: false },
}

export default async function DemoCompletePage({
  searchParams,
}: PageProps<"/checkout/demo/complete">) {
  if (!isDemo()) notFound()
  const order = decodeDemoOrder((await searchParams).order)
  if (!order) notFound()

  let count = 0
  const emailHtml = await render(
    <TicketEmail
      reference="DEMO"
      total={formatPrice(order.totalPence)}
      attendees={order.attendees.map((attendee) => ({
        badgeName: attendee.badgeName,
        tickets: attendee.tickets.map((ticket) => ({
          name: ticket.name,
          code: `S27-DEMO${String(++count).padStart(6, "0")}`,
        })),
      }))}
    />
  )

  return (
    <CheckoutShell title="Demo complete">
      <ClearBasket />
      <p role="status" className="break-words">
        {order.payOnDoor
          ? "On the real site, your order would now be recorded as unpaid, to pay on the door. This was a demo: nothing was recorded."
          : `On the real site, tickets would now be emailed to ${order.email}. This was a demo: no payment was taken and no tickets were issued.`}
      </p>
      <ul className="flex flex-col gap-4">
        {order.attendees.map((attendee, index) => (
          <li key={index}>
            <p className="font-semibold break-words">{attendee.badgeName}</p>
            {attendee.tickets.map((ticket, i) => (
              <p key={i} className="flex justify-between gap-4">
                <span>{ticket.name}</span>
                <span>{formatPrice(ticket.pricePence)}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t pt-4 font-semibold">
        <span>{order.payOnDoor ? "To pay on the door" : "Total"}</span>
        <span>{formatPrice(order.totalPence)}</span>
      </p>
      {!order.payOnDoor && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Preview of the ticket email</h2>
          <iframe
            title="Ticket email preview"
            srcDoc={emailHtml}
            sandbox=""
            className="h-96 w-full rounded-md bg-white"
          />
        </section>
      )}
      <Link href="/" className={buttonVariants({ className: "self-start" })}>
        Back to homepage
      </Link>
    </CheckoutShell>
  )
}
