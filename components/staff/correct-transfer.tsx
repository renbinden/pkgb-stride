"use client"

import { Button } from "@/components/ui/button"

export function CorrectTransfer({
  from,
  buyerEmail,
  disabled,
  onCorrect,
}: {
  from: string
  buyerEmail: string
  disabled: boolean
  onCorrect: (email: string | null) => void
}) {
  function confirmed(to: string) {
    return window.confirm(
      `Move these tickets from ${from} to ${to}? ${from} will lose them, and the current barcodes will stop working.`
    )
  }

  return (
    <details>
      <summary className="cursor-pointer text-sm underline underline-offset-4">
        Correct this transfer
      </summary>
      <form
        className="mt-3 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const email = String(form.get("email")).trim()
          if (confirmed(email)) onCorrect(email)
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          Correct email address
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="off"
            className="h-9 w-full border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline" size="sm" disabled={disabled}>
            Move tickets
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              if (confirmed(buyerEmail)) onCorrect(null)
            }}
          >
            Return to buyer
          </Button>
        </div>
      </form>
    </details>
  )
}
