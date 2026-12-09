import "server-only"

import { getPayPal } from "@/lib/paypal"
import { ticketConfig, type Ticket } from "@/lib/tickets"

const CACHE_MS = 5 * 60 * 1000

let cache: { tickets: Ticket[]; expires: number } | undefined

/** Tickets on sale: PayPal products that also have a price in ticketConfig. */
export async function getTickets(): Promise<Ticket[]> {
  if (cache && cache.expires > Date.now()) return cache.tickets

  const products = new Map(
    (await getPayPal().listProducts()).map((product) => [product.id, product])
  )
  const tickets = Object.entries(ticketConfig).flatMap(([id, config]) => {
    const product = products.get(id)
    if (!product) return []
    return [
      {
        ...config,
        id,
        name: product.name,
        description: product.description ?? "",
      },
    ]
  })
  cache = { tickets, expires: Date.now() + CACHE_MS }
  return tickets
}
