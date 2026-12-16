import "server-only"

import { randomUUID } from "node:crypto"
import { Pool } from "pg"

import { payPalMode, requireEnv } from "@/lib/config"
import type { Payment } from "@/lib/paypal/types"
import type { Answers } from "@/lib/registration"

export type OrderStatus =
  | "pending"
  | "capturing"
  | "payment_pending"
  | "paid"
  | "review"
  | "pay_on_door"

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

type Ticket = Attendee["tickets"][number]

export type NewOrder = {
  id: string
  totalPence: number
  email: string
  userId?: string | null
  status: "pending" | "pay_on_door"
  attendees: Attendee[]
}

/** Leaves out attendees' answers, which only staff can read. */
export type Order = Omit<NewOrder, "attendees" | "userId" | "status"> & {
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
  /** Abandoned orders can contain sensitive answers, so they aren't kept. */
  deleteAbandonedOrders(): Promise<void>

  /**
   * Records a login. With a verified email, it also claims the orders bought
   * and the tickets transferred to that email before the account existed.
   */
  syncUser(login: Login): Promise<User>
  listOrdersForUser(userId: string): Promise<AccountOrder[]>
  listHeldAttendees(userId: string): Promise<HeldAttendee[]>
  /** A null email gives the tickets back to the buyer. */
  transferAttendee(transfer: {
    orderId: string
    attendeeId: string
    ownerId: string
    email: string | null
  }): Promise<boolean>
  /** Everyone on orders that are paid or will be paid on the door. */
  listResponses(): Promise<Response[]>
}

export type Login = {
  sub: string
  email: string | null
  emailVerified: boolean
}

export type User = { id: string; email: string | null; emailVerified: boolean }

export type HeldAttendee = {
  id: string
  orderId: string
  badgeName: string
  tickets: Ticket[]
}

export type AccountAttendee = HeldAttendee & {
  transferredTo: string | null
  transferPending: boolean
}

export type AccountOrder = {
  id: string
  status: OrderStatus
  createdAt: Date
  attendees: AccountAttendee[]
}

export type Response = {
  orderId: string
  paid: boolean
  buyerEmail: string
  transferredTo: string | null
  badgeName: string
  answers: Answers
  tickets: Ticket[]
}

type MemoryAttendee = Attendee & {
  id: string
  holderEmail: string | null
  holderUserId: string | null
}

type MemoryOrder = Omit<Order, "attendees"> & {
  paypalId?: string
  userId: string | null
  createdAt: Date
  attendees: MemoryAttendee[]
}

type MemoryUser = User & { sub: string; createdAt: Date }

const globals = globalThis as typeof globalThis & {
  pgPool?: Pool
  memoryOrders?: Map<string, MemoryOrder>
  memoryUsers?: MemoryUser[]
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
        `INSERT INTO orders (id, total_pence, email, user_id, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          order.id,
          order.totalPence,
          order.email,
          order.userId ?? null,
          order.status,
        ]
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

  async syncUser({ sub, email, emailVerified }) {
    const { rows } = await pool().query(
      `INSERT INTO users (auth0_sub, email, email_verified) VALUES ($1, $2, $3)
       ON CONFLICT (auth0_sub) DO UPDATE
         SET email = EXCLUDED.email, email_verified = EXCLUDED.email_verified
       RETURNING id`,
      [sub, email, emailVerified]
    )
    const id: string = rows[0].id
    if (email && emailVerified) {
      await pool().query(
        `UPDATE orders SET user_id = $1
         WHERE user_id IS NULL AND lower(email) = lower($2)`,
        [id, email]
      )
      await pool().query(
        `UPDATE attendees SET holder_user_id = $1
         WHERE holder_user_id IS NULL AND lower(holder_email) = lower($2)`,
        [id, email]
      )
    }
    return { id, email, emailVerified }
  },

  async listOrdersForUser(userId) {
    const { rows } = await pool().query(
      `SELECT o.id AS order_id, o.status, o.created_at, ${ATTENDEE_COLUMNS},
              a.holder_email, a.holder_user_id
       FROM orders o JOIN attendees a ON a.order_id = o.id
       WHERE o.user_id = $1 AND o.status <> 'pending'
       ORDER BY o.created_at DESC, a.id`,
      [userId]
    )
    const orders = new Map<string, AccountOrder>()
    for (const row of rows) {
      const order: AccountOrder = orders.get(row.order_id) ?? {
        id: row.order_id,
        status: row.status,
        createdAt: row.created_at,
        attendees: [],
      }
      order.attendees.push({
        ...heldAttendee(row),
        transferredTo: row.holder_email,
        transferPending: row.holder_email !== null && !row.holder_user_id,
      })
      orders.set(order.id, order)
    }
    return [...orders.values()]
  },

  async listHeldAttendees(userId) {
    const { rows } = await pool().query(
      `SELECT ${ATTENDEE_COLUMNS}
       FROM orders o JOIN attendees a ON a.order_id = o.id
       WHERE o.status = 'paid'
         AND (a.holder_user_id = $1
              OR (a.holder_email IS NULL AND o.user_id = $1))
       ORDER BY o.created_at, a.id`,
      [userId]
    )
    return rows.map(heldAttendee)
  },

  async transferAttendee({ orderId, attendeeId, ownerId, email }) {
    const { rowCount } = await pool().query(
      `UPDATE attendees a SET
         holder_email = $4,
         holder_user_id = (
           SELECT id FROM users
           WHERE email_verified AND lower(email) = lower($4)
           ORDER BY created_at LIMIT 1
         )
       FROM orders o
       WHERE a.id = $2 AND a.order_id = $1 AND o.id = a.order_id
         AND o.user_id = $3 AND o.status = 'paid'`,
      [orderId, attendeeId, ownerId, email]
    )
    return rowCount === 1
  },

  async listResponses() {
    const { rows } = await pool().query(
      `SELECT o.email AS buyer_email, o.status, a.answers, a.holder_email, ${ATTENDEE_COLUMNS}
       FROM orders o JOIN attendees a ON a.order_id = o.id
       WHERE o.status IN ('paid', 'pay_on_door')
       ORDER BY COALESCE(o.paid_at, o.created_at), a.id`
    )
    return rows.map((row) => {
      const { orderId, badgeName, tickets } = heldAttendee(row)
      return {
        orderId,
        paid: row.status === "paid",
        badgeName,
        tickets,
        buyerEmail: row.buyer_email,
        transferredTo: row.holder_email,
        answers: row.answers,
      }
    })
  },
}

const ATTENDEE_COLUMNS = `
  a.id::text AS attendee_id, a.order_id, a.badge_name,
  (SELECT json_agg(json_build_object(
            'code', t.code, 'productId', t.product_id,
            'name', t.name, 'pricePence', t.price_pence
          ) ORDER BY t.product_id)
   FROM tickets t WHERE t.attendee_id = a.id) AS tickets`

function heldAttendee(row: Record<string, unknown>): HeldAttendee {
  return {
    id: row.attendee_id as string,
    orderId: row.order_id as string,
    badgeName: row.badge_name as string,
    tickets: (row.tickets as Ticket[] | null) ?? [],
  }
}

const memoryOrders: Map<string, MemoryOrder> = (globals.memoryOrders ??=
  new Map())
const memoryUsers: MemoryUser[] = (globals.memoryUsers ??= [])
let memoryAttendeeId = 0

function sameEmail(a: string | null, b: string | null) {
  return a !== null && b !== null && a.toLowerCase() === b.toLowerCase()
}

function memoryHeld(order: MemoryOrder, attendee: MemoryAttendee) {
  const { id, badgeName, tickets } = attendee
  return { id, orderId: order.id, badgeName, tickets }
}

const memoryStore: Store = {
  async createOrder({ userId, ...order }) {
    memoryOrders.set(order.id, {
      ...order,
      userId: userId ?? null,
      createdAt: new Date(),
      approveUrl: null,
      emailSentAt: null,
      attendees: order.attendees.map((attendee) => ({
        ...attendee,
        id: String(++memoryAttendeeId),
        holderEmail: null,
        holderUserId: null,
      })),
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

  async syncUser({ sub, email, emailVerified }) {
    let user = memoryUsers.find((u) => u.sub === sub)
    if (user) Object.assign(user, { email, emailVerified })
    else {
      user = {
        id: randomUUID(),
        sub,
        email,
        emailVerified,
        createdAt: new Date(),
      }
      memoryUsers.push(user)
    }
    if (email && emailVerified) {
      for (const order of memoryOrders.values()) {
        if (order.userId === null && sameEmail(order.email, email)) {
          order.userId = user.id
        }
        for (const attendee of order.attendees) {
          if (
            attendee.holderUserId === null &&
            sameEmail(attendee.holderEmail, email)
          ) {
            attendee.holderUserId = user.id
          }
        }
      }
    }
    return { id: user.id, email, emailVerified }
  },

  async listOrdersForUser(userId) {
    return [...memoryOrders.values()]
      .filter((o) => o.userId === userId && o.status !== "pending")
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((order) => ({
        id: order.id,
        status: order.status,
        createdAt: order.createdAt,
        attendees: order.attendees.map((attendee) => ({
          ...memoryHeld(order, attendee),
          transferredTo: attendee.holderEmail,
          transferPending:
            attendee.holderEmail !== null && attendee.holderUserId === null,
        })),
      }))
  },

  async listHeldAttendees(userId) {
    return [...memoryOrders.values()]
      .filter((order) => order.status === "paid")
      .flatMap((order) =>
        order.attendees
          .filter((attendee) =>
            attendee.holderEmail === null
              ? order.userId === userId
              : attendee.holderUserId === userId
          )
          .map((attendee) => memoryHeld(order, attendee))
      )
  },

  async transferAttendee({ orderId, attendeeId, ownerId, email }) {
    const order = memoryOrders.get(orderId)
    const attendee = order?.attendees.find((a) => a.id === attendeeId)
    if (!order || !attendee) return false
    if (order.userId !== ownerId || order.status !== "paid") return false
    attendee.holderEmail = email
    attendee.holderUserId =
      memoryUsers.find((u) => u.emailVerified && sameEmail(u.email, email))
        ?.id ?? null
    return true
  },

  async listResponses() {
    return [...memoryOrders.values()]
      .filter(({ status }) => status === "paid" || status === "pay_on_door")
      .flatMap((order) =>
        order.attendees.map((attendee) => ({
          orderId: order.id,
          paid: order.status === "paid",
          buyerEmail: order.email,
          transferredTo: attendee.holderEmail,
          badgeName: attendee.badgeName,
          answers: attendee.answers,
          tickets: attendee.tickets,
        }))
      )
  },
}

export function getStore(): Store {
  if (payPalMode() === "demo") throw new Error("Demo mode has no order store")
  return payPalMode() === "stub" && !process.env.DATABASE_URL
    ? memoryStore
    : postgresStore
}
