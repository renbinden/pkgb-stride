import type { Metadata } from "next"

import { TakeBackForm, TransferForm } from "@/components/account/transfer-form"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { requireAccount } from "@/lib/auth0"
import { getStore, type OrderStatus } from "@/lib/db"

export const metadata: Metadata = {
  title: "Your account | Stride 2027",
  robots: { index: false },
}

const statusNotes: Partial<Record<OrderStatus, string>> = {
  capturing: "Payment in progress",
  payment_pending: "Payment pending",
  pay_on_door: "Unpaid: pay on the door",
  review: "There was a problem with this payment. Please contact us.",
}

function TicketList({
  tickets,
}: {
  tickets: { code: string; name: string }[]
}) {
  return (
    <ul className="text-sm text-muted-foreground">
      {tickets.map((ticket) => (
        <li key={ticket.code}>
          {ticket.name} · <span className="font-mono">{ticket.code}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function AccountPage() {
  const { sessionUser, user } = await requireAccount("/account")
  const store = getStore()
  const [held, orders] = await Promise.all([
    store.listHeldAttendees(user.id),
    store.listOrdersForUser(user.id),
  ])

  return (
    <CheckoutShell title="Your account">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="break-words">
          Logged in as {sessionUser.name ?? sessionUser.email}
        </p>
        <div className="flex gap-2">
          {sessionUser.isStaff && (
            <a
              href="/staff/responses"
              className={buttonVariants({ variant: "outline" })}
            >
              Staff
            </a>
          )}
          <a
            href="/auth/logout"
            className={buttonVariants({ variant: "outline" })}
          >
            Log out
          </a>
        </div>
      </div>

      {!user.emailVerified && (
        <p role="status" className="text-sm">
          Verify your email address to see tickets bought or transferred to it
          before you made your account.
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your tickets</h2>
        {held.length === 0 ? (
          <p className="text-muted-foreground">
            You don&apos;t hold any tickets yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {held.map((attendee) => (
              <li key={attendee.id}>
                <p className="font-semibold">{attendee.badgeName}</p>
                <TicketList tickets={attendee.tickets} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {orders.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Your orders</h2>
          {orders.map((order) => (
            <div key={order.id} className="flex flex-col gap-4 border-t pt-3">
              <p className="text-sm text-muted-foreground">
                Ordered {order.createdAt.toLocaleDateString("en-GB")} ·{" "}
                <span className="font-mono">{order.id}</span>
              </p>
              {statusNotes[order.status] && (
                <p role="status" className="text-sm">
                  {statusNotes[order.status]}
                </p>
              )}
              <ul className="flex flex-col gap-4">
                {order.attendees.map((attendee) => (
                  <li key={attendee.id} className="flex flex-col gap-2">
                    <p className="font-semibold">{attendee.badgeName}</p>
                    <TicketList tickets={attendee.tickets} />
                    {order.status === "paid" &&
                      (attendee.transferredTo ? (
                        <>
                          <p className="text-sm break-words">
                            Transferred to {attendee.transferredTo}
                            {attendee.transferPending &&
                              " (waiting for them to make an account)"}
                          </p>
                          <TakeBackForm
                            orderId={order.id}
                            attendeeId={attendee.id}
                          />
                        </>
                      ) : (
                        <TransferForm
                          orderId={order.id}
                          attendeeId={attendee.id}
                        />
                      ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Player profile</h2>
        <p className="text-muted-foreground">
          Your tournament history and seeding will appear here.
        </p>
      </section>
    </CheckoutShell>
  )
}
