import "server-only"

import { siteUrl } from "@/lib/config"
import type { Payment, PayPal } from "@/lib/paypal/types"
import { tournamentNames } from "@/lib/registration"
import type { Day } from "@/lib/tickets"

type StubOrder = {
  totalPence: number
  state: "created" | "approved" | "captured"
}

// On globalThis so that orders survive hot reloads
const globals = globalThis as typeof globalThis & {
  stubPayPalOrders?: Map<string, StubOrder>
}
const orders = (globals.stubPayPalOrders ??= new Map())

function payment(order: StubOrder | undefined): Payment {
  if (order?.state !== "captured") return { status: "not_approved" }
  return {
    status: "completed",
    amountPence: order.totalPence,
    currency: "GBP",
    captureId: "STUB-CAPTURE",
    payerName: "Test Buyer",
    payerEmail: "buyer@example.com",
  }
}

export function getStubOrder(id: string) {
  return orders.get(id)
}

export function approveStubOrder(id: string) {
  const order = orders.get(id)
  if (order?.state === "created") order.state = "approved"
}

export const payPalStub: PayPal = {
  async listProducts() {
    const days: [Day, string][] = [
      ["fri", "Friday"],
      ["sat", "Saturday"],
      ["sun", "Sunday"],
    ]
    return [
      ...days.map(([id, day]) => ({
        id: `STRIDE27-PLAY-${id.toUpperCase()}`,
        name: `${day} player`,
        description: tournamentNames(id).join("\n"),
      })),
      ...days.map(([id, day]) => ({
        id: `STRIDE27-WATCH-${id.toUpperCase()}`,
        name: `${day} spectator`,
        description: `Watch ${day}'s tournaments`,
      })),
    ]
  },

  async createOrder({ totalPence }) {
    const paypalOrderId = `STUB-${crypto.randomUUID()}`
    orders.set(paypalOrderId, { totalPence, state: "created" })
    return {
      paypalOrderId,
      approveUrl: siteUrl(`/checkout/stub-paypal?token=${paypalOrderId}`),
    }
  },

  async captureOrder(id) {
    const order = orders.get(id)
    if (order?.state === "approved") order.state = "captured"
    return payment(order)
  },

  async getOrder(id) {
    return payment(orders.get(id))
  },
}
