"use client"

import { useActionState } from "react"

import { transferTickets } from "@/app/account/actions"
import { Button } from "@/components/ui/button"

export function TransferControls({
  orderId,
  attendeeId,
  transferredTo,
  transferPending,
}: {
  orderId: string
  attendeeId: string
  transferredTo: string | null
  transferPending: boolean
}) {
  const [state, action, pending] = useActionState(transferTickets, {})
  return (
    <form
      action={action}
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        const email = new FormData(event.currentTarget).get("email")
        const question = `Transfer these tickets to ${email}? This is permanent: you can't take them back, and your barcodes for them will stop working.`
        if (!window.confirm(question)) event.preventDefault()
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="attendeeId" value={attendeeId} />
      {transferredTo ? (
        <p className="text-sm break-words">
          Transferred to {transferredTo}
          {transferPending && " (waiting for them to make an account)"}
        </p>
      ) : (
        <div className="flex items-end gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            Transfer to (email)
            <input
              type="email"
              name="email"
              required
              maxLength={254}
              className="h-9 w-full min-w-0 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
            />
          </label>
          <Button type="submit" variant="outline" disabled={pending}>
            Transfer
          </Button>
        </div>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  )
}
