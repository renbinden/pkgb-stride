import type { Metadata } from "next"
import { connection } from "next/server"

import { Checkout } from "@/components/tickets/checkout"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { getSessionUser } from "@/lib/auth0"
import { getTickets } from "@/lib/catalogue"
import { getStore } from "@/lib/db"

export const metadata: Metadata = { title: "Checkout | Stride 2027" }

export default async function CheckoutPage() {
  await connection()
  const tickets = await getTickets().catch((error) => {
    console.error("Couldn't load tickets:", error)
    return null
  })
  const user = await getSessionUser()
  const profile =
    user &&
    (await getStore()
      .syncUser(user)
      .then((account) => account.profile)
      .catch((error) => {
        console.error("Couldn't load profile:", error)
        return null
      }))

  return (
    <CheckoutShell title="Checkout">
      {tickets ? (
        <Checkout
          tickets={tickets}
          defaultEmail={user?.email ?? ""}
          profile={profile ?? {}}
        />
      ) : (
        <p>Tickets are temporarily unavailable. Please try again later.</p>
      )}
    </CheckoutShell>
  )
}
