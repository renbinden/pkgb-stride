import "server-only"

import { Pool } from "pg"

import { payPalMode, requireEnv } from "@/lib/config"
import type { Payment } from "@/lib/paypal/types"
import type { Answers } from "@/lib/registration"

export type OrderStatus =
  "pending" | "capturing" | "payment_pending" | "paid" | "review"

export type Attendee = {
  badgeName: string
  answers: Answers
  tickets: {
    code: string
    productId: string
    name: string
    pricePence: number
  }[]
}

export type NewOrder = {
  id: string
  totalPence: number
  email: string
  attendees: Attendee[]
}

/** Leaves out attendees' answers, which are only ever written. */
export type Order = Omit<NewOrder, "attendees"> & {
  approveUrl: string | null
  status: OrderStatus
  emailSentAt: Date | null
  attendees: Omit<Attendee, "answers">[]
}

interface Store {
  createOrder(order: NewOrder): Promise<void>
  deleteOrder(id: string): Promise<void>
  setPayPalOrder(id: string, paypalId: string, url: string): Promise<void>
  getOrder(id: string): Promise<Order | null>
  getOrderByPayPalId(paypalId: string): Promise<Order | null>
  /** Never changes an order that's already paid. */
  setStatus(id: string, status: OrderStatus, payment?: Payment): Promise<void>
  setEmailSent(id: string): Promise<void>
  /** Unpaid orders can contain sensitive answers, so they aren't kept. */
  deleteAbandonedOrders(): Promise<void>
}

const globals = globalThis as typeof globalThis & {
  pgPool?: Pool
  memoryOrders?: Map<string, Order & { paypalId?: string }>
}

function pool() {
  if (!globals.pgPool) {
    globals.pgPool = new Pool({ connectionString: requireEnv("DATABASE_URL") })
    // Without a listener, a dropped idle connection would crash the server
    globals.pgPool.on("error", (error) => console.error("Postgres:", error))
  }
  return globals.pgPool
}

async function findOrder(column: "id" | "paypal_order_id", value: string) {
  const { rows } = await pool().query(
    `SELECT o.id, o.approve_url, o.status, o.total_pence, o.email,
            o.email_sent_at, a.id AS attendee_id, a.badge_name,
            t.code, t.product_id, t.name, t.price_pence
     FROM orders o
     JOIN attendees a ON a.order_id = o.id
     JOIN tickets t ON t.attendee_id = a.id
     WHERE o.${column}::text = $1
     ORDER BY a.id, t.product_id`,
    [value]
  )
  if (rows.length === 0) return null

  const attendees = new Map<string, Order["attendees"][number]>()
  for (const row of rows) {
    const attendee: Order["attendees"][number] = attendees.get(
      row.attendee_id
    ) ?? {
      badgeName: row.badge_name,
      tickets: [],
    }
    attendee.tickets.push({
      code: row.code,
      productId: row.product_id,
      name: row.name,
      pricePence: row.price_pence,
    })
    attendees.set(row.attendee_id, attendee)
  }
  const [row] = rows
  return {
    id: row.id,
    approveUrl: row.approve_url,
    status: row.status,
    totalPence: row.total_pence,
    email: row.email,
    emailSentAt: row.email_sent_at,
    attendees: [...attendees.values()],
  } satisfies Order
}

const postgresStore: Store = {
  async createOrder(order) {
    const client = await pool().connect()
    try {
      await client.query("BEGIN")
      await client.query(
        "INSERT INTO orders (id, total_pence, email) VALUES ($1, $2, $3)",
        [order.id, order.totalPence, order.email]
      )
      for (const attendee of order.attendees) {
        const { rows } = await client.query(
          `INSERT INTO attendees (order_id, badge_name, answers)
           VALUES ($1, $2, $3) RETURNING id`,
          [order.id, attendee.badgeName, JSON.stringify(attendee.answers)]
        )
        for (const ticket of attendee.tickets) {
          await client.query(
            `INSERT INTO tickets (code, attendee_id, product_id, name, price_pence)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              ticket.code,
              rows[0].id,
              ticket.productId,
              ticket.name,
              ticket.pricePence,
            ]
          )
        }
      }
      await client.query("COMMIT")
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {})
      throw error
    } finally {
      client.release()
    }
  },

  async deleteOrder(id) {
    await pool().query(
      "DELETE FROM orders WHERE id = $1 AND status = 'pending'",
      [id]
    )
  },

  async setPayPalOrder(id, paypalId, url) {
    await pool().query(
      "UPDATE orders SET paypal_order_id = $2, approve_url = $3 WHERE id = $1",
      [id, paypalId, url]
    )
  },

  getOrder: (id) => findOrder("id", id),
  getOrderByPayPalId: (id) => findOrder("paypal_order_id", id),

  async setStatus(id, status, payment) {
    await pool().query(
      `UPDATE orders SET
         status = $2,
         paid_at = CASE WHEN $2 = 'paid' THEN now() END,
         capture_id = COALESCE($3, capture_id),
         payer_name = COALESCE($4, payer_name),
         payer_email = COALESCE($5, payer_email)
       WHERE id = $1 AND status <> 'paid'`,
      [
        id,
        status,
        payment?.captureId ?? null,
        payment?.payerName ?? null,
        payment?.payerEmail ?? null,
      ]
    )
  },

  async setEmailSent(id) {
    await pool().query(
      "UPDATE orders SET email_sent_at = now() WHERE id = $1",
      [id]
    )
  },

  async deleteAbandonedOrders() {
    await pool().query(
      `DELETE FROM orders
       WHERE status = 'pending' AND created_at < now() - interval '7 days'`
    )
  },
}

const memoryOrders = (globals.memoryOrders ??= new Map())

const memoryStore: Store = {
  async createOrder(order) {
    memoryOrders.set(order.id, {
      ...order,
      approveUrl: null,
      status: "pending",
      emailSentAt: null,
    })
  },
  async deleteOrder(id) {
    memoryOrders.delete(id)
  },
  async setPayPalOrder(id, paypalId, approveUrl) {
    const order = memoryOrders.get(id)
    if (order) Object.assign(order, { paypalId, approveUrl })
  },
  async getOrder(id) {
    return memoryOrders.get(id) ?? null
  },
  async getOrderByPayPalId(id) {
    return [...memoryOrders.values()].find((o) => o.paypalId === id) ?? null
  },
  async setStatus(id, status) {
    const order = memoryOrders.get(id)
    if (order && order.status !== "paid") order.status = status
  },
  async setEmailSent(id) {
    const order = memoryOrders.get(id)
    if (order) order.emailSentAt = new Date()
  },
  async deleteAbandonedOrders() {},
}

export function getStore(): Store {
  return payPalMode() === "stub" && !process.env.DATABASE_URL
    ? memoryStore
    : postgresStore
}
