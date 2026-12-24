import { WarningIcon } from "@phosphor-icons/react/dist/ssr"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { correctTransfer, markPaid } from "@/app/staff/actions"
import {
  acceptPayment,
  cancelOrder,
  changeEmail,
  changeTicket,
  recheckPayment,
  resendTickets,
  restoreOrder,
  undoMarkPaid,
} from "@/app/staff/orders/actions"
import {
  Fixes,
  FixButton,
  FixForm,
  FixTransfer,
} from "@/components/staff/fixes"
import { formatDate, statusLabels } from "@/components/staff/order-status"
import { StaffNav } from "@/components/staff/staff-nav"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { requirePermission } from "@/lib/auth0"
import { getTickets } from "@/lib/catalogue"
import { getStore, type HeldTicket, type StaffOrder } from "@/lib/db"
import { orderProblems } from "@/lib/order-problems"
import { formatPrice, type Ticket } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Order | Stride 2027",
  robots: { index: false },
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t pt-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Facts({ order }: { order: StaffOrder }) {
  const account = {
    linked: `Yes${
      order.accountEmail?.toLowerCase() === order.email.toLowerCase()
        ? ""
        : ` (${order.accountEmail})`
    }`,
    unverified: "Yes, but the email isn't verified",
    none: "No",
  }[order.buyerAccount]
  const facts = [
    ["Status", statusLabels[order.status]],
    ["Total", formatPrice(order.totalPence)],
    ["Ordered", formatDate(order.createdAt)],
    ["Paid", order.paidAt && formatDate(order.paidAt)],
    ["Email", order.email],
    ["Has an account", account],
    ["Tickets emailed", order.emailSentAt && formatDate(order.emailSentAt)],
    ["PayPal order", order.payPalOrderId],
    [
      "PayPal payer",
      [order.payerName, order.payerEmail].filter(Boolean).join(", "),
    ],
    ["Reference", order.id],
  ].filter(([, value]) => value)
  return (
    <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
      {facts.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="mb-2 wrap-anywhere sm:mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ChangeTicket({
  order,
  ticket,
  onSale,
}: {
  order: StaffOrder
  ticket: HeldTicket
  onSale: Ticket[]
}) {
  const options = onSale.filter(
    ({ id, pricePence }) =>
      id !== ticket.productId &&
      (order.status === "pay_on_door" || pricePence === ticket.pricePence)
  )
  if (ticket.checkedInAt || options.length === 0) return null
  const items = options.map(({ id, name, pricePence }) => ({
    value: id,
    label: `${name} (${formatPrice(pricePence)})`,
  }))
  const selectId = `change-${ticket.code}`
  return (
    <FixForm
      key={ticket.productId}
      action={changeTicket.bind(null, order.id, ticket.code)}
      label="Change"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <label htmlFor={selectId}>Change {ticket.name} to</label>
        <Select name="ticket" items={items} defaultValue={items[0].value}>
          <SelectTrigger id={selectId} size="sm" className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </FixForm>
  )
}

export default async function OrderPage({
  params,
}: PageProps<"/staff/orders/[order]">) {
  const { order: id } = await params
  const { permissions } = await requirePermission(
    "manage-orders",
    `/staff/orders/${id}`
  )
  const store = getStore()
  const order = await store.getStaffOrder(id)
  if (!order) notFound()
  const [onSale, related] = await Promise.all([
    getTickets().catch((error) => {
      console.error("Couldn't load tickets:", error)
      return []
    }),
    store.searchOrders(order.email),
  ])
  const others = related.filter(
    ({ id, email }) =>
      id !== order.id && email.toLowerCase() === order.email.toLowerCase()
  )

  const problems = orderProblems(order)
  const { status } = order
  const active = status === "paid" || status === "pay_on_door"
  const canFixPayment = permissions.includes("mark-paid")
  const canCancel = permissions.includes("cancel-orders")
  const total = formatPrice(order.totalPence)

  return (
    <CheckoutShell title="Order">
      <StaffNav permissions={permissions} />
      <Fixes>
        {problems.length > 0 ? (
          <ul className="flex flex-col gap-2 border p-4">
            {problems.map((problem) => (
              <li key={problem} className="flex gap-3">
                <WarningIcon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-destructive"
                />
                <span className="min-w-0 wrap-anywhere">{problem}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No problems found with this order.</p>
        )}

        <Facts order={order} />

        <div className="flex flex-wrap gap-2">
          {status === "paid" && (
            <FixButton action={resendTickets.bind(null, order.id)}>
              Email tickets again
            </FixButton>
          )}
          {canFixPayment && status === "pay_on_door" && (
            <FixButton
              action={markPaid.bind(null, order.id)}
              confirm={`Has the whole order been paid (${total})? This emails the tickets.`}
            >
              Mark as paid ({total})
            </FixButton>
          )}
          {canFixPayment && status === "paid" && !order.payPalOrderId && (
            <FixButton
              action={undoMarkPaid.bind(null, order.id)}
              confirm="Make this order unpaid again? Its tickets won't work until it's paid."
            >
              Undo marking as paid
            </FixButton>
          )}
          {canFixPayment &&
            order.payPalOrderId &&
            status !== "paid" &&
            status !== "cancelled" && (
              <FixButton action={recheckPayment.bind(null, order.id)}>
                Recheck with PayPal
              </FixButton>
            )}
          {canFixPayment && status === "review" && (
            <FixButton
              action={acceptPayment.bind(null, order.id)}
              confirm="Accept this payment, even though it doesn't match? This emails the tickets."
            >
              Accept payment
            </FixButton>
          )}
          {canCancel && (active || status === "review") && (
            <FixButton
              action={cancelOrder.bind(null, order.id)}
              confirm={`Cancel the whole order? Nobody on it will be able to get in.${
                order.payPalOrderId
                  ? " This doesn't refund it: do that in PayPal."
                  : ""
              }`}
            >
              Cancel order
            </FixButton>
          )}
          {canCancel && status === "cancelled" && (
            <FixButton
              action={restoreOrder.bind(null, order.id)}
              confirm="Restore this order? Its tickets will work again."
            >
              Restore order
            </FixButton>
          )}
        </div>

        {status !== "cancelled" && (
          <Section title="Wrong email address">
            <p className="text-muted-foreground">
              Tickets the buyer still holds get new barcodes, and the old
              address loses them.
              {status === "paid" && " They're emailed to the new address."}
            </p>
            <FixForm
              key={order.email}
              action={changeEmail.bind(null, order.id)}
              label="Change"
              confirm={`Move this order away from ${order.email}?`}
            >
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                Correct email address
                <input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  autoComplete="off"
                  defaultValue={order.email}
                  className="h-9 w-full min-w-0 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
                />
              </label>
            </FixForm>
          </Section>
        )}

        <Section title="People">
          <ul className="flex flex-col gap-4">
            {order.attendees.map((attendee) => (
              <li key={attendee.id} className="flex flex-col gap-4 border p-4">
                <div>
                  <h3 className="text-base font-semibold wrap-anywhere">
                    {attendee.badgeName}
                  </h3>
                  {attendee.transferredTo && (
                    <p className="text-sm wrap-anywhere text-muted-foreground">
                      Transferred to {attendee.transferredTo}
                    </p>
                  )}
                  <ul className="text-sm">
                    {attendee.tickets.map(({ code, name, checkedInAt }) => (
                      <li key={code}>
                        {name} · <span className="font-mono">{code}</span>
                        {checkedInAt &&
                          ` · Checked in ${formatDate(new Date(checkedInAt))}`}
                      </li>
                    ))}
                  </ul>
                </div>
                {active && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`/staff/orders/${order.id}/people/${attendee.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Edit answers
                      </a>
                      {permissions.includes("check-in") && (
                        <a
                          href={`/staff/check-in?order=${order.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Check in or undo
                        </a>
                      )}
                    </div>
                    {attendee.tickets.map((ticket) => (
                      <ChangeTicket
                        key={ticket.code}
                        order={order}
                        ticket={ticket}
                        onSale={onSale}
                      />
                    ))}
                    {attendee.transferredTo &&
                      permissions.includes("correct-transfers") && (
                        <FixTransfer
                          from={attendee.transferredTo}
                          buyerEmail={order.email}
                          action={correctTransfer.bind(
                            null,
                            attendee.id,
                            order.id
                          )}
                        />
                      )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </Section>

        {others.length > 0 && (
          <Section title="Other orders with this email">
            <p className="text-muted-foreground">
              Check these in case someone ordered twice by mistake.
            </p>
            <ul className="flex flex-col gap-2">
              {others.map((other) => (
                <li key={other.id}>
                  <a
                    href={`/staff/orders/${other.id}`}
                    className="wrap-anywhere underline underline-offset-4"
                  >
                    {other.names.join(", ")} · {statusLabels[other.status]} ·{" "}
                    {formatPrice(other.totalPence)} ·{" "}
                    {formatDate(other.createdAt)}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Staff changes">
          {order.log.length === 0 ? (
            <p className="text-muted-foreground">None yet.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {order.log.map(({ action, staff, at }, index) => (
                <li key={index} className="wrap-anywhere">
                  {action}
                  <span className="block text-muted-foreground">
                    {staff ?? "Deleted account"} · {formatDate(at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Fixes>
    </CheckoutShell>
  )
}
