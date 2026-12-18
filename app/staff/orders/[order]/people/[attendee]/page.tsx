import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { editAnswers } from "@/app/staff/orders/actions"
import { AnswersEditor } from "@/components/tickets/answers-editor"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { requirePermission } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { boughtTickets } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Edit answers | Stride 2027",
  robots: { index: false },
}

export default async function EditAnswersPage({
  params,
}: PageProps<"/staff/orders/[order]/people/[attendee]">) {
  const { order: orderId, attendee: attendeeId } = await params
  const orderPage = `/staff/orders/${orderId}`
  const { permissions } = await requirePermission(
    "manage-orders",
    `${orderPage}/people/${attendeeId}`
  )
  const order = await getStore().getStaffOrder(orderId)
  const attendee = order?.attendees.find(({ id }) => id === attendeeId)
  if (!order || !attendee) notFound()

  const { accessibility, ...answers } = attendee.answers
  const hidden = accessibility && !permissions.includes("view-accessibility")

  return (
    <CheckoutShell title={`Edit answers: ${attendee.badgeName}`}>
      {hidden && (
        <p>
          They&apos;ve told us about accessibility needs, which you can&apos;t
          see. Leave that question blank to keep their answer.
        </p>
      )}
      <AnswersEditor
        tickets={boughtTickets(attendee.tickets)}
        initialAnswers={hidden ? answers : attendee.answers}
        save={editAnswers.bind(null, order.id, attendee.id)}
        returnTo={orderPage}
      />
      <Link
        href={orderPage}
        className={buttonVariants({ variant: "link", className: "self-start" })}
      >
        Back to the order
      </Link>
    </CheckoutShell>
  )
}
