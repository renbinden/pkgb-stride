import { connection } from "next/server"

import { TicketPicker } from "@/components/tickets/ticket-picker"
import { getTickets } from "@/lib/catalogue"

export async function Tickets() {
  await connection()
  const tickets = await getTickets().catch((error) => {
    console.error("Couldn't load tickets:", error)
    return []
  })
  if (tickets.length === 0) {
    return <p>Tickets are temporarily unavailable. Please try again later.</p>
  }
  return <TicketPicker tickets={tickets} />
}
