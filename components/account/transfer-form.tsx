"use client"

import { useActionState } from "react"

import { transferTickets } from "@/app/account/actions"
import { Button } from "@/components/ui/button"

type Props = { orderId: string; attendeeId: string }

function Hidden({ orderId, attendeeId }: Props) {
  return (
    <>
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="attendeeId" value={attendeeId} />
    </>
  )
}

export function TransferForm(props: Props) {
  const [state, action, pending] = useActionState(transferTickets, {})
  return (
    <form action={action} className="flex flex-col gap-2">
      <Hidden {...props} />
      <div className="flex items-end gap-2">
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Transfer to (email)
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            className="h-9 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
          />
        </label>
        <Button type="submit" variant="outline" disabled={pending}>
          Transfer
        </Button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  )
}

export function TakeBackForm(props: Props) {
  const [state, action, pending] = useActionState(transferTickets, {})
  return (
    <form action={action} className="flex flex-col gap-2">
      <Hidden {...props} />
      <Button
        type="submit"
        variant="outline"
        className="self-start"
        disabled={pending}
      >
        Take back
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  )
}
