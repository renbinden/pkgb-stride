import "server-only"

import { createHash, randomUUID } from "node:crypto"
import { render } from "@react-email/render"
import { Resend } from "resend"

import { barcodePng } from "@/lib/barcode"
import { payPalMode, requireEnv } from "@/lib/config"
import { getStore, type Order } from "@/lib/db"
import { TicketEmail } from "@/lib/email/ticket-email"
import { formatPrice } from "@/lib/tickets"

/** Emails a paid order's tickets, unless they've already been sent. */
export async function sendTickets(order: Order, { again = false } = {}) {
  if (payPalMode() === "demo") throw new Error("Demo mode never emails tickets")
  if (order.emailSentAt && !again) return
  // The buyer mustn't get the new codes of tickets they've transferred
  const attendees = order.attendees.filter(({ transferred }) => !transferred)
  if (attendees.length === 0) return

  const email = (
    <TicketEmail
      reference={order.id}
      total={formatPrice(order.totalPence)}
      attendees={attendees}
    />
  )
  const text = await render(email, { plainText: true })
  // Covers the contents, as Resend rejects a reused key if they've changed
  const contents = createHash("sha256")
    .update(order.email + text)
    .digest("hex")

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
        attachments: await Promise.all(
          attendees
            .flatMap(({ tickets }) => tickets)
            .map(async ({ code }) => ({
              filename: `${code}.png`,
              contentType: "image/png",
              contentId: code,
              content: await barcodePng(code),
            }))
        ),
      },
      // Stops Resend sending twice if the buyer loads the return page twice
      {
        idempotencyKey: `tickets-${order.id}-${again ? randomUUID() : contents}`,
      }
    )
    if (error) throw new Error(`Resend: ${error.message}`)
  }

  await getStore().setEmailSent(order.id)
}
