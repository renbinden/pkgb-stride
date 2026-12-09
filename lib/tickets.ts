export type Day = "fri" | "sat" | "sun"

type TicketConfig = {
  pricePence: number
  kind: "play" | "watch"
  days: Day[]
}

export type Ticket = TicketConfig & {
  id: string
  name: string
  description: string
}

export const MAX_PEOPLE = 10

// Keyed by PayPal catalogue product ID. PayPal supplies each ticket's name and
// description but has no prices. Only products listed here are sold, in this
// order.
export const ticketConfig: Record<string, TicketConfig> = {
  "STRIDE27-PLAY-FRI": { pricePence: 3000, kind: "play", days: ["fri"] },
  "STRIDE27-PLAY-SAT": { pricePence: 3000, kind: "play", days: ["sat"] },
  "STRIDE27-PLAY-SUN": { pricePence: 3000, kind: "play", days: ["sun"] },
  "STRIDE27-WATCH-FRI": { pricePence: 500, kind: "watch", days: ["fri"] },
  "STRIDE27-WATCH-SAT": { pricePence: 500, kind: "watch", days: ["sat"] },
  "STRIDE27-WATCH-SUN": { pricePence: 500, kind: "watch", days: ["sun"] },
  "STRIDE27-WATCH-ALL": {
    pricePence: 1000,
    kind: "watch",
    days: ["fri", "sat", "sun"],
  },
}

export function ticketsClash(a: Ticket, b: Ticket) {
  return a.id !== b.id && a.days.some((day) => b.days.includes(day))
}

export function validSelection(tickets: Ticket[]) {
  const days = tickets.flatMap((ticket) => ticket.days)
  return tickets.length > 0 && new Set(days).size === days.length
}

export function totalPence(tickets: { pricePence: number }[]) {
  return tickets.reduce((sum, ticket) => sum + ticket.pricePence, 0)
}

export function formatPrice(pence: number) {
  const pounds = pence / 100
  return `£${Number.isInteger(pounds) ? pounds : pounds.toFixed(2)}`
}
