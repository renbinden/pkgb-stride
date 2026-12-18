import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { saveHolderAnswers } from "@/app/account/actions"
import { AnswersEditor } from "@/components/tickets/answers-editor"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { requireAccount } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { boughtTickets } from "@/lib/tickets"

export const metadata: Metadata = {
  title: "Your details | Stride 2027",
  robots: { index: false },
}

export default async function HolderDetailsPage({
  params,
}: PageProps<"/account/tickets/[attendee]">) {
  const { attendee: id } = await params
  const { user } = await requireAccount(`/account/tickets/${id}`)
  const holding = (await getStore().listHeldAttendees(user.id)).find(
    (held) => held.id === id && held.transferredToYou
  )
  if (!holding) notFound()

  return (
    <CheckoutShell title="Your details">
      <p className="text-muted-foreground">
        These replace the answers given by whoever bought your tickets.
      </p>
      <AnswersEditor
        save={saveHolderAnswers.bind(null, holding.id)}
        returnTo="/account"
        tickets={boughtTickets(holding.tickets)}
        initialAnswers={holding.holderAnswers ?? user.profile}
      />
      <Link
        href="/account"
        className={buttonVariants({ variant: "link", className: "self-start" })}
      >
        Back to your account
      </Link>
    </CheckoutShell>
  )
}
