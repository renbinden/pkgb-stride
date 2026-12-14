import "server-only"

import { render } from "@react-email/render"
import { Resend } from "resend"

import { payPalMode, requireEnv } from "@/lib/config"
import { getStore, type Order } from "@/lib/db"
import { TicketEmail } from "@/lib/email/ticket-email"
import { formatPrice } from "@/lib/tickets"

/** Emails a paid order's tickets, unless they've already been sent. */
export async function sendTickets(order: Order) {
  if (payPalMode() === "demo") throw new Error("Demo mode never emails tickets")
  if (order.emailSentAt) return

  const email = (
    <TicketEmail
      reference={order.id}
      total={formatPrice(order.totalPence)}
      attendees={order.attendees}
    />
  )
  const text = await render(email, { plainText: true })

  if (payPalMode() === "stub" && !process.env.RESEND_API_KEY) {
    console.log(`[Stub email to ${order.email}]\n${text}`)
  } else {
    const resend = new Resend(requireEnv("RESEND_API_KEY"))
    const { error } = await resend.emails.send(
      {
        from: requireEnv("EMAIL_FROM"),
        to: order.email,
        subject: "Your Stride 2027 tickets",
        html: await render(email),
        text,
      },
      // Stops Resend sending twice if the buyer loads the return page twice
      { idempotencyKey: `tickets-${order.id}` }
    )
    if (error) throw new Error(`Resend: ${error.message}`)
  }

  await getStore().setEmailSent(order.id)
}
