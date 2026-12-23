import "server-only"

import { randomUUID } from "node:crypto"
import { Pool, type PoolClient } from "pg"

import { payPalMode, requireEnv } from "@/lib/config"
import type { Payment } from "@/lib/paypal/types"
import type { Answers } from "@/lib/registration"
import { ticketCode } from "@/lib/ticket-code"

export type OrderStatus =
  | "pending"
  | "capturing"
  | "payment_pending"
  | "paid"
  | "review"
  | "pay_on_door"
  | "cancelled"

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

export type HeldTicket = Ticket & { checkedInAt: string | null }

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
  attendees: (Omit<Attendee, "answers"> & { transferred: boolean })[]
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
  saveProfile(userId: string, profile: Answers): Promise<void>
  listHeldAttendees(userId: string): Promise<Holding[]>
  /** Only works for someone the tickets were transferred to. */
  saveHolderAnswers(
    attendeeId: string,
    userId: string,
    answers: Answers
  ): Promise<boolean>
  /**
   * Also gives the tickets new codes. Permanent: false if they've already been
   * transferred.
   */
  transferAttendee(transfer: {
    orderId: string
    attendeeId: string
    ownerId: string
    email: string
  }): Promise<boolean>
  /** Everyone on orders that are paid or will be paid on the door. */
  listResponses(): Promise<Response[]>

  /**
   * For staff to fix a transfer. Gives the tickets new codes again. A null
   * email returns them to the buyer. False if they weren't transferred.
   */
  correctTransfer(correction: {
    attendeeId: string
    email: string | null
    staffId: string
  }): Promise<boolean>

  /** Matches a ticket code, old or current, name, email or the start of an order reference. */
  searchAttendees(query: string): Promise<DeskPerson[]>
  /** False if it's unpaid or already checked in. */
  checkInTicket(code: string, staffId: string): Promise<boolean>
  undoCheckIn(code: string): Promise<boolean>
  /** False unless the order was going to be paid on the door. */
  markOrderPaid(orderId: string, staffId: string): Promise<boolean>

  /** Finds orders in any state. A null query finds ones needing attention. */
  searchOrders(query: string | null): Promise<OrderSummary[]>
  getStaffOrder(id: string): Promise<StaffOrder | null>
  logStaffAction(entry: {
    orderId: string
    staffId: string
    action: string
  }): Promise<void>
  /**
   * Also moves the order to the new email's account, and replaces the codes of
   * tickets the buyer still holds, as the old address may have received them.
   */
  changeOrderEmail(orderId: string, email: string): Promise<boolean>
  /** Replaces whichever answers are in use: the holder's, or the buyer's. */
  setAnswers(attendeeId: string, answers: Answers): Promise<boolean>
  /** Also updates the order's total. False if the ticket is checked in. */
  changeTicket(
    code: string,
    ticket: Pick<Ticket, "productId" | "name" | "pricePence">,
    otherPricesByCode: Map<string, number>
  ): Promise<boolean>
  /**
   * Only for orders staff marked as paid, and not once any of the tickets have
   * been transferred or checked in.
   */
  undoMarkPaid(orderId: string): Promise<boolean>
  cancelOrder(orderId: string): Promise<boolean>
  restoreOrder(orderId: string): Promise<boolean>
}

export type OrderSummary = {
  id: string
  status: OrderStatus
  email: string
  totalPence: number
  createdAt: Date
  names: string[]
}

/** Whether an email address has an account its tickets can show up in. */
export type AccountState = "linked" | "unverified" | "none"

export type StaffAttendee = HeldAttendee & {
  answers: Answers
  transferredTo: string | null
  holderAccount: AccountState
}

export type StaffOrder = {
  id: string
  status: OrderStatus
  email: string
  /** The linked account's email, which can differ from the order's. */
  accountEmail: string | null
  buyerAccount: AccountState
  totalPence: number
  createdAt: Date
  paidAt: Date | null
  emailSentAt: Date | null
  payPalOrderId: string | null
  payerName: string | null
  payerEmail: string | null
  attendees: StaffAttendee[]
  log: { action: string; staff: string | null; at: Date }[]
}

export type Login = {
  sub: string
  email: string | null
  emailVerified: boolean
}

export type User = {
  id: string
  email: string | null
  emailVerified: boolean
  profile: Answers
}

export type HeldAttendee = {
  id: string
  orderId: string
  badgeName: string
  tickets: HeldTicket[]
}

export type Holding = HeldAttendee & {
  transferredToYou: boolean
  /** Only ever the holder's own answers, not the buyer's. */
  holderAnswers: Answers | null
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
  tickets: HeldTicket[]
}

export type DeskPerson = HeldAttendee & {
  paid: boolean
  orderTotalPence: number
  ticketsEmailed: boolean
  buyerEmail: string
  transferredTo: string | null
  transferPending: boolean
}

type MemoryAttendee = Omit<Attendee, "tickets"> & {
  id: string
  tickets: (HeldTicket & { oldCodes: string[] })[]
  holderAnswers: Answers | null
  holderEmail: string | null
  holderUserId: string | null
}

type MemoryOrder = Omit<Order, "attendees"> & {
  paypalId?: string
  userId: string | null
  createdAt: Date
  paidAt: Date | null
  payment?: Payment
  cancelledFrom?: OrderStatus
  log: StaffOrder["log"]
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
            a.holder_email,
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
      transferred: row.holder_email !== null,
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

async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await pool().connect()
  try {
    await client.query("BEGIN")
    const result = await run(client)
    await client.query("COMMIT")
    return result
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

async function replaceCodes(client: PoolClient, attendeeId: string) {
  const { rows } = await client.query(
    "SELECT code FROM tickets WHERE attendee_id = $1 FOR UPDATE",
    [attendeeId]
  )
  for (const { code } of rows) {
    await client.query(
      `UPDATE tickets SET code = $2, old_codes = old_codes || code
       WHERE code = $1`,
      [code, ticketCode()]
    )
  }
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
       WHERE id = $1 AND status NOT IN ('paid', 'cancelled')`,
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
       RETURNING id, profile`,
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
    return { id, email, emailVerified, profile: rows[0].profile }
  },

  async saveProfile(userId, profile) {
    await pool().query("UPDATE users SET profile = $2 WHERE id = $1", [
      userId,
      JSON.stringify(profile),
    ])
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
      `SELECT ${ATTENDEE_COLUMNS}, a.holder_email, a.holder_answers
       FROM orders o JOIN attendees a ON a.order_id = o.id
       WHERE o.status = 'paid'
         AND (a.holder_user_id = $1
              OR (a.holder_email IS NULL AND o.user_id = $1))
       ORDER BY o.created_at, a.id`,
      [userId]
    )
    return rows.map((row) => ({
      ...heldAttendee(row),
      transferredToYou: row.holder_email !== null,
      holderAnswers: row.holder_answers,
    }))
  },

  async saveHolderAnswers(attendeeId, userId, answers) {
    const { rowCount } = await pool().query(
      `UPDATE attendees a SET holder_answers = $3
       FROM orders o
       WHERE a.id = $1 AND a.holder_user_id = $2
         AND o.id = a.order_id AND o.status = 'paid'`,
      [attendeeId, userId, JSON.stringify(answers)]
    )
    return rowCount === 1
  },

  async transferAttendee({ orderId, attendeeId, ownerId, email }) {
    return transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE attendees a SET
           holder_email = $4,
           holder_user_id = (
             SELECT id FROM users
             WHERE email_verified AND lower(email) = lower($4)
             ORDER BY created_at LIMIT 1
           )
         FROM orders o
         WHERE a.id = $2 AND a.order_id = $1 AND o.id = a.order_id
           AND o.user_id = $3 AND o.status = 'paid'
           AND a.holder_email IS NULL`,
        [orderId, attendeeId, ownerId, email]
      )
      if (rowCount !== 1) return false
      await replaceCodes(client, attendeeId)
      return true
    })
  },

  async correctTransfer({ attendeeId, email, staffId }) {
    return transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE attendees SET
           holder_email = $2,
           holder_user_id = (
             SELECT id FROM users
             WHERE email_verified AND lower(email) = lower($2)
             ORDER BY created_at LIMIT 1
           ),
           holder_answers = NULL,
           corrected_at = now(),
           corrected_by = $3
         WHERE id = $1 AND holder_email IS NOT NULL`,
        [attendeeId, email, staffId]
      )
      if (rowCount !== 1) return false
      await replaceCodes(client, attendeeId)
      return true
    })
  },

  async listResponses() {
    const { rows } = await pool().query(
      `SELECT o.email AS buyer_email, o.status, a.holder_email,
              COALESCE(a.holder_answers, a.answers) AS answers, ${ATTENDEE_COLUMNS}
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

  async searchAttendees(query) {
    const { rows } = await pool().query(
      `SELECT o.status, o.total_pence, o.email AS buyer_email, o.email_sent_at,
              a.holder_email, a.holder_user_id, ${ATTENDEE_COLUMNS}
       FROM orders o JOIN attendees a ON a.order_id = o.id
       WHERE o.status IN ('paid', 'pay_on_door')
         AND (position(lower($1) IN lower(${BADGE_NAME})) > 0
              OR starts_with(o.id::text, lower($1))
              OR lower($1) IN (lower(o.email), lower(a.holder_email))
              OR EXISTS (SELECT FROM tickets t
                         WHERE t.attendee_id = a.id
                           AND upper($1) = ANY (t.old_codes || t.code)))
       ORDER BY lower(${BADGE_NAME}), a.id
       LIMIT 50`,
      [query]
    )
    return rows.map((row) => ({
      ...heldAttendee(row),
      paid: row.status === "paid",
      orderTotalPence: row.total_pence,
      ticketsEmailed: row.email_sent_at !== null,
      buyerEmail: row.buyer_email,
      transferredTo: row.holder_email,
      transferPending: row.holder_email !== null && !row.holder_user_id,
    }))
  },

  async checkInTicket(code, staffId) {
    const { rowCount } = await pool().query(
      `UPDATE tickets t SET checked_in_at = now(), checked_in_by = $2
       FROM attendees a JOIN orders o ON o.id = a.order_id
       WHERE t.code = $1 AND a.id = t.attendee_id
         AND o.status = 'paid' AND t.checked_in_at IS NULL`,
      [code, staffId]
    )
    return rowCount === 1
  },

  async undoCheckIn(code) {
    const { rowCount } = await pool().query(
      `UPDATE tickets SET checked_in_at = NULL, checked_in_by = NULL
       WHERE code = $1 AND checked_in_at IS NOT NULL`,
      [code]
    )
    return rowCount === 1
  },

  async markOrderPaid(orderId, staffId) {
    const { rowCount } = await pool().query(
      `UPDATE orders SET status = 'paid', paid_at = now(), marked_paid_by = $2
       WHERE id = $1 AND status = 'pay_on_door'`,
      [orderId, staffId]
    )
    return rowCount === 1
  },

  async searchOrders(query) {
    const condition =
      query === null
        ? `o.status IN ('payment_pending', 'review')
           OR (o.status = 'capturing'
               AND o.created_at < now() - interval '${STUCK_MINUTES} minutes')
           OR (o.status = 'paid' AND o.email_sent_at IS NULL
               AND EXISTS (SELECT FROM attendees a
                           WHERE a.order_id = o.id AND a.holder_email IS NULL))`
        : `starts_with(o.id::text, lower($1))
           OR position(lower($1) IN lower(o.email)) > 0
           OR lower($1) IN (lower(o.payer_email), lower(o.paypal_order_id),
                            lower(o.capture_id))
           OR EXISTS (
             SELECT FROM attendees a
             WHERE a.order_id = o.id
               AND (position(lower($1) IN lower(${BADGE_NAME})) > 0
                    OR position(lower($1) IN lower(a.holder_email)) > 0
                    OR EXISTS (SELECT FROM tickets t
                               WHERE t.attendee_id = a.id
                                 AND upper($1) = ANY (t.old_codes || t.code))))`
    const { rows } = await pool().query(
      `SELECT o.id, o.status, o.email, o.total_pence, o.created_at,
              ARRAY(SELECT ${BADGE_NAME} FROM attendees a
                    WHERE a.order_id = o.id ORDER BY a.id) AS names
       FROM orders o
       WHERE ${condition}
       ORDER BY o.created_at DESC
       LIMIT 50`,
      query === null ? [] : [query]
    )
    return rows.map((row) => ({
      id: row.id,
      status: row.status,
      email: row.email,
      totalPence: row.total_pence,
      createdAt: row.created_at,
      names: row.names,
    }))
  },

  async getStaffOrder(id) {
    const { rows } = await pool().query(
      `SELECT o.*, u.email AS account_email,
              ${accountState("o.user_id", "o.email")} AS buyer_account
       FROM orders o LEFT JOIN users u ON u.id = o.user_id
       WHERE o.id::text = $1`,
      [id]
    )
    if (rows.length === 0) return null
    const [order] = rows
    const [attendees, log] = await Promise.all([
      pool().query(
        `SELECT ${ATTENDEE_COLUMNS}, a.holder_email,
                COALESCE(a.holder_answers, a.answers) AS answers,
                ${accountState("a.holder_user_id", "a.holder_email")} AS holder_account
         FROM attendees a WHERE a.order_id = $1 ORDER BY a.id`,
        [id]
      ),
      pool().query(
        `SELECT l.action, l.created_at, u.email AS staff
         FROM staff_log l LEFT JOIN users u ON u.id = l.staff_id
         WHERE l.order_id = $1 ORDER BY l.id DESC`,
        [id]
      ),
    ])
    return {
      id: order.id,
      status: order.status,
      email: order.email,
      accountEmail: order.account_email,
      buyerAccount: order.buyer_account,
      totalPence: order.total_pence,
      createdAt: order.created_at,
      paidAt: order.paid_at,
      emailSentAt: order.email_sent_at,
      payPalOrderId: order.paypal_order_id,
      payerName: order.payer_name,
      payerEmail: order.payer_email,
      attendees: attendees.rows.map((row) => ({
        ...heldAttendee(row),
        answers: row.answers,
        transferredTo: row.holder_email,
        holderAccount: row.holder_account,
      })),
      log: log.rows.map(({ action, staff, created_at }) => ({
        action,
        staff,
        at: created_at,
      })),
    }
  },

  async logStaffAction({ orderId, staffId, action }) {
    await pool().query(
      "INSERT INTO staff_log (order_id, staff_id, action) VALUES ($1, $2, $3)",
      [orderId, staffId, action]
    )
  },

  async changeOrderEmail(orderId, email) {
    return transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE orders SET
           email = $2,
           email_sent_at = NULL,
           user_id = (
             SELECT id FROM users
             WHERE email_verified AND lower(email) = lower($2)
             ORDER BY created_at LIMIT 1
           )
         WHERE id = $1 AND status <> 'cancelled'`,
        [orderId, email]
      )
      if (rowCount !== 1) return false
      const { rows } = await client.query(
        "SELECT id FROM attendees WHERE order_id = $1 AND holder_email IS NULL",
        [orderId]
      )
      for (const { id } of rows) await replaceCodes(client, id)
      return true
    })
  },

  async setAnswers(attendeeId, answers) {
    const { rowCount } = await pool().query(
      `UPDATE attendees SET
         holder_answers = CASE WHEN holder_answers IS NOT NULL THEN $2::jsonb END,
         answers = CASE WHEN holder_answers IS NULL THEN $2::jsonb ELSE answers END,
         badge_name = CASE WHEN holder_answers IS NULL THEN $3 ELSE badge_name END
       WHERE id = $1`,
      [attendeeId, JSON.stringify(answers), answers["badge-name"]]
    )
    return rowCount === 1
  },

  async changeTicket(code, { productId, name, pricePence }, otherPricesByCode) {
    return transaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE tickets t SET product_id = $2, name = $3, price_pence = $4
         FROM attendees a
         WHERE t.code = $1 AND t.checked_in_at IS NULL AND a.id = t.attendee_id
         RETURNING a.order_id`,
        [code, productId, name, pricePence]
      )
      if (rows.length !== 1) return false
      for (const [otherCode, price] of otherPricesByCode) {
        await client.query(
          "UPDATE tickets SET price_pence = $2 WHERE code = $1",
          [otherCode, price]
        )
      }
      await client.query(
        `UPDATE orders SET total_pence = (
           SELECT sum(t.price_pence) FROM tickets t
           JOIN attendees a ON a.id = t.attendee_id WHERE a.order_id = $1
         ) WHERE id = $1`,
        [rows[0].order_id]
      )
      return true
    })
  },

  async undoMarkPaid(orderId) {
    const { rowCount } = await pool().query(
      `UPDATE orders o SET
         status = 'pay_on_door', paid_at = NULL, marked_paid_by = NULL
       WHERE o.id = $1 AND o.status = 'paid' AND o.paypal_order_id IS NULL
         AND NOT EXISTS (
           SELECT FROM attendees a JOIN tickets t ON t.attendee_id = a.id
           WHERE a.order_id = o.id
             AND (a.holder_email IS NOT NULL OR t.checked_in_at IS NOT NULL)
         )`,
      [orderId]
    )
    return rowCount === 1
  },

  async cancelOrder(orderId) {
    const { rowCount } = await pool().query(
      `UPDATE orders SET cancelled_from = status, status = 'cancelled'
       WHERE id = $1 AND status IN ('paid', 'pay_on_door', 'review')`,
      [orderId]
    )
    return rowCount === 1
  },

  async restoreOrder(orderId) {
    const { rowCount } = await pool().query(
      `UPDATE orders SET status = cancelled_from, cancelled_from = NULL
       WHERE id = $1 AND status = 'cancelled' AND cancelled_from IS NOT NULL`,
      [orderId]
    )
    return rowCount === 1
  },
}

/** How long a payment normally has to finish before it counts as stuck. */
const STUCK_MINUTES = 10

function accountState(userId: string, email: string) {
  return `CASE
    WHEN ${userId} IS NOT NULL THEN 'linked'
    WHEN EXISTS (SELECT FROM users WHERE lower(email) = lower(${email}))
      THEN 'unverified'
    ELSE 'none' END`
}

const BADGE_NAME = "COALESCE(a.holder_answers->>'badge-name', a.badge_name)"

const ATTENDEE_COLUMNS = `
  a.id::text AS attendee_id, a.order_id,
  ${BADGE_NAME} AS badge_name,
  (SELECT json_agg(json_build_object(
            'code', t.code, 'productId', t.product_id,
            'name', t.name, 'pricePence', t.price_pence,
            'checkedInAt', t.checked_in_at
          ) ORDER BY t.product_id)
   FROM tickets t WHERE t.attendee_id = a.id) AS tickets`

function heldAttendee(row: Record<string, unknown>): HeldAttendee {
  return {
    id: row.attendee_id as string,
    orderId: row.order_id as string,
    badgeName: row.badge_name as string,
    tickets: (row.tickets as HeldTicket[] | null) ?? [],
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
  const { id, holderAnswers, tickets } = attendee
  const badgeName = String(holderAnswers?.["badge-name"] ?? attendee.badgeName)
  return {
    id,
    orderId: order.id,
    badgeName,
    tickets: tickets.map((ticket) => ({ ...ticket })),
  }
}

function memoryOrder(order: MemoryOrder | undefined): Order | null {
  if (!order) return null
  return {
    ...order,
    attendees: order.attendees.map((attendee) => ({
      ...attendee,
      transferred: attendee.holderEmail !== null,
    })),
  }
}

function memoryReplaceCodes({ tickets }: MemoryAttendee) {
  for (const ticket of tickets) {
    ticket.oldCodes.push(ticket.code)
    ticket.code = ticketCode()
  }
}

function memoryVerifiedUser(email: string | null) {
  return (
    memoryUsers.find((u) => u.emailVerified && sameEmail(u.email, email))?.id ??
    null
  )
}

function memoryAccountState(
  userId: string | null,
  email: string | null
): AccountState {
  if (userId) return "linked"
  return memoryUsers.some((u) => sameEmail(u.email, email))
    ? "unverified"
    : "none"
}

function memorySetHolder(attendee: MemoryAttendee, email: string | null) {
  attendee.holderEmail = email
  attendee.holderAnswers = null
  attendee.holderUserId = memoryVerifiedUser(email)
  memoryReplaceCodes(attendee)
}

function memoryTicket(code: string) {
  for (const order of memoryOrders.values()) {
    for (const { tickets } of order.attendees) {
      const ticket = tickets.find((t) => t.code === code)
      if (ticket) return { order, ticket }
    }
  }
}

const memoryStore: Store = {
  async createOrder({ userId, ...order }) {
    memoryOrders.set(order.id, {
      ...order,
      userId: userId ?? null,
      createdAt: new Date(),
      paidAt: null,
      log: [],
      approveUrl: null,
      emailSentAt: null,
      attendees: order.attendees.map((attendee) => ({
        ...attendee,
        id: String(++memoryAttendeeId),
        tickets: attendee.tickets.map((ticket) => ({
          ...ticket,
          checkedInAt: null,
          oldCodes: [],
        })),
        holderAnswers: null,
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
    return memoryOrder(memoryOrders.get(id))
  },
  async getOrderByPayPalId(id) {
    return memoryOrder(
      [...memoryOrders.values()].find((o) => o.paypalId === id)
    )
  },
  async setStatus(id, status, payment) {
    const order = memoryOrders.get(id)
    if (!order || order.status === "paid" || order.status === "cancelled") {
      return
    }
    order.status = status
    order.paidAt = status === "paid" ? new Date() : null
    order.payment = payment ?? order.payment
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
        profile: {},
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
    return { id: user.id, email, emailVerified, profile: user.profile }
  },

  async saveProfile(userId, profile) {
    const user = memoryUsers.find(({ id }) => id === userId)
    if (user) user.profile = profile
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
          .map((attendee) => ({
            ...memoryHeld(order, attendee),
            transferredToYou: attendee.holderEmail !== null,
            holderAnswers: attendee.holderAnswers,
          }))
      )
  },

  async saveHolderAnswers(attendeeId, userId, answers) {
    const attendee = [...memoryOrders.values()]
      .filter(({ status }) => status === "paid")
      .flatMap(({ attendees }) => attendees)
      .find(({ id }) => id === attendeeId)
    if (!attendee || attendee.holderUserId !== userId) return false
    attendee.holderAnswers = answers
    return true
  },

  async transferAttendee({ orderId, attendeeId, ownerId, email }) {
    const order = memoryOrders.get(orderId)
    const attendee = order?.attendees.find((a) => a.id === attendeeId)
    if (!order || !attendee) return false
    if (order.userId !== ownerId || order.status !== "paid") return false
    if (attendee.holderEmail !== null) return false
    memorySetHolder(attendee, email)
    return true
  },

  async correctTransfer({ attendeeId, email }) {
    const attendee = [...memoryOrders.values()]
      .flatMap(({ attendees }) => attendees)
      .find(({ id }) => id === attendeeId)
    if (!attendee?.holderEmail) return false
    memorySetHolder(attendee, email)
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
          badgeName: memoryHeld(order, attendee).badgeName,
          answers: attendee.holderAnswers ?? attendee.answers,
          tickets: attendee.tickets,
        }))
      )
  },

  async searchAttendees(query) {
    const text = query.toLowerCase()
    return [...memoryOrders.values()]
      .filter(({ status }) => status === "paid" || status === "pay_on_door")
      .flatMap((order) =>
        order.attendees.map((attendee) => ({
          ...memoryHeld(order, attendee),
          tickets: attendee.tickets,
          paid: order.status === "paid",
          orderTotalPence: order.totalPence,
          ticketsEmailed: order.emailSentAt !== null,
          buyerEmail: order.email,
          transferredTo: attendee.holderEmail,
          transferPending:
            attendee.holderEmail !== null && attendee.holderUserId === null,
        }))
      )
      .filter(
        (person) =>
          person.badgeName.toLowerCase().includes(text) ||
          person.orderId.startsWith(text) ||
          sameEmail(person.buyerEmail, query) ||
          sameEmail(person.transferredTo, query) ||
          person.tickets.some(({ code, oldCodes }) =>
            [code, ...oldCodes].includes(query.toUpperCase())
          )
      )
      .sort((a, b) => a.badgeName.localeCompare(b.badgeName))
      .slice(0, 50)
  },

  async checkInTicket(code) {
    const found = memoryTicket(code)
    if (found?.order.status !== "paid" || found.ticket.checkedInAt) return false
    found.ticket.checkedInAt = new Date().toISOString()
    return true
  },

  async undoCheckIn(code) {
    const found = memoryTicket(code)
    if (!found?.ticket.checkedInAt) return false
    found.ticket.checkedInAt = null
    return true
  },

  async markOrderPaid(orderId) {
    const order = memoryOrders.get(orderId)
    if (order?.status !== "pay_on_door") return false
    order.status = "paid"
    order.paidAt = new Date()
    return true
  },

  async searchOrders(query) {
    const text = query?.toLowerCase() ?? ""
    const stuckBefore = Date.now() - STUCK_MINUTES * 60_000
    return [...memoryOrders.values()]
      .filter((order) =>
        query === null
          ? ["payment_pending", "review"].includes(order.status) ||
            (order.status === "capturing" &&
              order.createdAt.getTime() < stuckBefore) ||
            (order.status === "paid" &&
              !order.emailSentAt &&
              order.attendees.some(({ holderEmail }) => !holderEmail))
          : order.id.startsWith(text) ||
            order.email.toLowerCase().includes(text) ||
            sameEmail(order.payment?.payerEmail ?? null, text) ||
            order.paypalId?.toLowerCase() === text ||
            order.attendees.some(
              (attendee) =>
                memoryHeld(order, attendee)
                  .badgeName.toLowerCase()
                  .includes(text) ||
                attendee.holderEmail?.toLowerCase().includes(text) ||
                attendee.tickets.some(({ code, oldCodes }) =>
                  [code, ...oldCodes].includes(query.toUpperCase())
                )
            )
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 50)
      .map((order) => ({
        id: order.id,
        status: order.status,
        email: order.email,
        totalPence: order.totalPence,
        createdAt: order.createdAt,
        names: order.attendees.map((a) => memoryHeld(order, a).badgeName),
      }))
  },

  async getStaffOrder(id) {
    const order = memoryOrders.get(id)
    if (!order) return null
    return {
      id: order.id,
      status: order.status,
      email: order.email,
      accountEmail:
        memoryUsers.find((user) => user.id === order.userId)?.email ?? null,
      buyerAccount: memoryAccountState(order.userId, order.email),
      totalPence: order.totalPence,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      emailSentAt: order.emailSentAt,
      payPalOrderId: order.paypalId ?? null,
      payerName: order.payment?.payerName ?? null,
      payerEmail: order.payment?.payerEmail ?? null,
      attendees: order.attendees.map((attendee) => ({
        ...memoryHeld(order, attendee),
        answers: attendee.holderAnswers ?? attendee.answers,
        transferredTo: attendee.holderEmail,
        holderAccount: memoryAccountState(
          attendee.holderUserId,
          attendee.holderEmail
        ),
      })),
      log: order.log.toReversed(),
    }
  },

  async logStaffAction({ orderId, staffId, action }) {
    const staff = memoryUsers.find(({ id }) => id === staffId)?.email ?? null
    memoryOrders.get(orderId)?.log.push({ action, staff, at: new Date() })
  },

  async changeOrderEmail(orderId, email) {
    const order = memoryOrders.get(orderId)
    if (!order || order.status === "cancelled") return false
    order.email = email
    order.emailSentAt = null
    order.userId = memoryVerifiedUser(email)
    order.attendees
      .filter(({ holderEmail }) => holderEmail === null)
      .forEach(memoryReplaceCodes)
    return true
  },

  async setAnswers(attendeeId, answers) {
    const attendee = [...memoryOrders.values()]
      .flatMap(({ attendees }) => attendees)
      .find(({ id }) => id === attendeeId)
    if (!attendee) return false
    if (attendee.holderAnswers) attendee.holderAnswers = answers
    else {
      attendee.answers = answers
      attendee.badgeName = String(answers["badge-name"])
    }
    return true
  },

  async changeTicket(code, change, otherPricesByCode) {
    const found = memoryTicket(code)
    if (!found || found.ticket.checkedInAt) return false
    Object.assign(found.ticket, change)
    for (const [otherCode, pricePence] of otherPricesByCode) {
      const other = memoryTicket(otherCode)
      if (other) other.ticket.pricePence = pricePence
    }
    found.order.totalPence = found.order.attendees
      .flatMap(({ tickets }) => tickets)
      .reduce((sum, { pricePence }) => sum + pricePence, 0)
    return true
  },

  async undoMarkPaid(orderId) {
    const order = memoryOrders.get(orderId)
    if (order?.status !== "paid" || order.paypalId) return false
    const used = order.attendees.some(
      ({ holderEmail, tickets }) =>
        holderEmail !== null || tickets.some(({ checkedInAt }) => checkedInAt)
    )
    if (used) return false
    order.status = "pay_on_door"
    order.paidAt = null
    return true
  },

  async cancelOrder(orderId) {
    const order = memoryOrders.get(orderId)
    if (!order || !["paid", "pay_on_door", "review"].includes(order.status)) {
      return false
    }
    order.cancelledFrom = order.status
    order.status = "cancelled"
    return true
  },

  async restoreOrder(orderId) {
    const order = memoryOrders.get(orderId)
    if (order?.status !== "cancelled" || !order.cancelledFrom) return false
    order.status = order.cancelledFrom
    order.cancelledFrom = undefined
    return true
  },
}

export function getStore(): Store {
  if (payPalMode() === "demo") throw new Error("Demo mode has no order store")
  return payPalMode() === "stub" && !process.env.DATABASE_URL
    ? memoryStore
    : postgresStore
}
