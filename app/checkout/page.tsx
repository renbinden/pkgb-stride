import type { Metadata } from "next"
import { connection } from "next/server"

import { Checkout } from "@/components/tickets/checkout"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { getTickets } from "@/lib/catalogue"

export const metadata: Metadata = { title: "Checkout | Stride 2027" }

export default async function CheckoutPage() {
  await connection()
  const tickets = await getTickets().catch((error) => {
    console.error("Couldn't load tickets:", error)
    return null
  })

  return (
    <CheckoutShell title="Checkout">
      {tickets ? (
        <Checkout tickets={tickets} />
      ) : (
        <p>Tickets are temporarily unavailable. Please try again later.</p>
      )}
    </CheckoutShell>
  )
}
