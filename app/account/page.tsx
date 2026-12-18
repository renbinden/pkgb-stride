import type { Metadata } from "next"

import { ProfileForm } from "@/components/account/profile-form"
import { TransferControls } from "@/components/account/transfer-controls"
import { StaffNav } from "@/components/staff/staff-nav"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { requireAccount } from "@/lib/auth0"
import { barcodeSvg } from "@/lib/barcode"
import { getStore, type HeldTicket, type OrderStatus } from "@/lib/db"
import { profileQuestions } from "@/lib/registration"

export const metadata: Metadata = {
  title: "Your account | Stride 2027",
  robots: { index: false },
}

const statusNotes: Partial<Record<OrderStatus, string>> = {
  capturing: "Payment in progress",
  payment_pending: "Payment pending",
  pay_on_door: "Unpaid: pay on the door",
  cancelled: "Cancelled",
  review: "There was a problem with this payment. Please contact us.",
}

function TicketList({
  tickets,
  showCodes,
}: {
  tickets: { code: string; name: string }[]
  showCodes: boolean
}) {
  return (
    <ul className="text-sm text-muted-foreground">
      {tickets.map((ticket) => (
        <li key={ticket.code}>
          {ticket.name}
          {showCodes && (
            <>
              {" "}
              · <span className="font-mono">{ticket.code}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

function Barcodes({ tickets }: { tickets: HeldTicket[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {tickets.map(({ code, name, checkedInAt }) => (
        <li key={code} className="flex flex-col gap-2">
          <p>
            {name}
            {checkedInAt && " · Checked in"}
          </p>
          <div
            aria-hidden="true"
            className="max-w-md bg-white [&>svg]:block [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: barcodeSvg(code) }}
          />
          <p className="font-mono text-sm">{code}</p>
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
        <div className="flex flex-wrap gap-2">
          <a
            href="/auth/logout"
            className={buttonVariants({ variant: "outline" })}
          >
            Log out
          </a>
        </div>
      </div>

      <StaffNav permissions={sessionUser.permissions} />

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
              <li key={attendee.id} className="flex flex-col gap-3">
                <p className="font-semibold">{attendee.badgeName}</p>
                {attendee.transferredToYou && (
                  <div className="flex flex-col items-start gap-2">
                    {!attendee.holderAnswers && (
                      <p className="text-sm">
                        These tickets still use the buyer&apos;s answers. Please
                        add your own.
                      </p>
                    )}
                    <a
                      href={`/account/tickets/${attendee.id}`}
                      className={buttonVariants({
                        variant: attendee.holderAnswers ? "outline" : "default",
                        size: "sm",
                      })}
                    >
                      {attendee.holderAnswers
                        ? "Edit your details"
                        : "Add your details"}
                    </a>
                  </div>
                )}
                <Barcodes tickets={attendee.tickets} />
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
                    <TicketList
                      tickets={attendee.tickets}
                      // Once transferred, the codes are only for the new holder
                      showCodes={
                        attendee.transferredTo === null &&
                        order.status !== "cancelled"
                      }
                    />
                    {order.status === "paid" && (
                      <TransferControls
                        orderId={order.id}
                        attendeeId={attendee.id}
                        transferredTo={attendee.transferredTo}
                        transferPending={attendee.transferPending}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your profile</h2>
        <p className="text-muted-foreground">
          Everything here is optional. Anything you save is filled in for you at
          checkout. Changes don&apos;t affect tickets you already have.
        </p>
        <ProfileForm questions={profileQuestions()} profile={user.profile} />
      </section>
    </CheckoutShell>
  )
}
