import "server-only"

import { createHash } from "node:crypto"
import { render } from "@react-email/render"
import { Resend } from "resend"

import { payPalMode, requireEnv, siteUrl } from "@/lib/config"

/**
 * Tells someone that tickets have been transferred to them, or returned to them
 * by staff.
 */
export async function sendTransfer({
  attendeeId,
  from,
  to,
}: {
  attendeeId: string
  /** Who transferred the tickets, or null if they're being returned. */
  from: string | null
  to: string
}) {
  const title = from
    ? "You've been sent Stride 2027 tickets"
    : "Your Stride 2027 tickets have been returned"
  // No ticket codes, as the address could be a typo. They only show once someone
  // has verified it.
  const email = (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif" }}>
        <h1>{title}</h1>
        {from ? (
          <p>{from} has transferred Stride 2027 tickets to you.</p>
        ) : (
          <p>
            Tickets you transferred are yours again. They have new barcodes, so
            any you were emailed before won&apos;t work.
          </p>
        )}
        <p>
          {from
            ? "To see them, log in or make an account using this email address:"
            : "To see them, log in to your account:"}{" "}
          <a href={siteUrl("/account")}>{siteUrl("/account")}</a>
        </p>
        {from && (
          <p>Please also check your details there, such as your badge name.</p>
        )}
      </body>
    </html>
  )
  const text = await render(email, { plainText: true })

  if (payPalMode() === "stub" && !process.env.RESEND_API_KEY) {
    console.log(`[Stub email to ${to}]\n${text}`)
    return
  }
  const recipient = createHash("sha256").update(to).digest("hex").slice(0, 32)
  const { error } = await new Resend(requireEnv("RESEND_API_KEY")).emails.send(
    {
      from: requireEnv("EMAIL_FROM"),
      to,
      subject: title,
      html: await render(email),
      text,
    },
    // Stops repeated transfers being used to flood someone's inbox
    {
      idempotencyKey: `${from ? "transfer" : "return"}-${attendeeId}-${recipient}`,
    }
  )
  if (error) throw new Error(`Resend: ${error.message}`)
}
