"use client"

import { useEffect, useRef, useState } from "react"

import {
  checkInAnyDay,
  correctTransfer,
  markPaid,
  scan,
  undoCheckIn,
  type DeskResult,
} from "@/app/staff/actions"
import { CorrectTransfer } from "@/components/staff/correct-transfer"
import { ResultMessage } from "@/components/staff/result-message"
import { Button } from "@/components/ui/button"
import type { DeskPerson } from "@/lib/db"
import { formatPrice } from "@/lib/tickets"

const RECENT = 10

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

export function CheckInDesk({
  initialPeople,
  canMarkPaid,
  canCorrect,
  canManage,
}: {
  initialPeople: DeskPerson[]
  canMarkPaid: boolean
  canCorrect: boolean
  canManage: boolean
}) {
  const [results, setResults] = useState<(DeskResult & { id: number })[]>([])
  const [pending, setPending] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const nextId = useRef(0)

  // Scanners type wherever the focus is, so it goes back to the input whenever
  // nothing else has it
  useEffect(() => {
    const focus = () => input.current?.focus()
    const onFocusOut = () =>
      setTimeout(() => {
        if (document.activeElement === document.body) focus()
      })
    focus()
    window.addEventListener("focus", focus)
    document.addEventListener("focusout", onFocusOut)
    return () => {
      window.removeEventListener("focus", focus)
      document.removeEventListener("focusout", onFocusOut)
    }
  }, [])

  async function run(action: () => Promise<DeskResult>) {
    input.current?.focus()
    setPending((count) => count + 1)
    let result: DeskResult
    try {
      result = await action()
    } catch {
      result = {
        ok: false,
        message: "Something went wrong. Please try that again.",
        people: [],
      }
    }
    const id = nextId.current++
    setResults((current) => [{ ...result, id }, ...current].slice(0, RECENT))
    setPending((count) => count - 1)
  }

  const [latest, ...older] = results
  const people = latest?.people ?? initialPeople

  return (
    <>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const query = input.current?.value ?? ""
          // Cleared straight away so the next scan can't be added to this one
          if (input.current) input.current.value = ""
          if (query.trim()) run(() => scan(query))
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          Scan a ticket, or search by name, email or order reference
          <input
            ref={input}
            type="text"
            maxLength={254}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 w-full min-w-0 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
          />
        </label>
        <Button type="submit">Go</Button>
      </form>

      <div aria-live="assertive" aria-busy={pending > 0}>
        {latest && (
          <ResultMessage
            key={latest.id}
            ok={latest.ok}
            message={latest.message}
          />
        )}
      </div>

      {people.length > 0 && (
        <ul className="flex flex-col gap-4">
          {people.map((person) => (
            <li key={person.id} className="flex flex-col gap-3 border p-4">
              <div>
                <p className="text-base font-semibold wrap-anywhere">
                  {person.badgeName}
                </p>
                <p className="text-sm wrap-anywhere text-muted-foreground">
                  {person.transferredTo ?? person.buyerEmail} ·{" "}
                  {person.paid ? "Paid" : "Not paid"} ·{" "}
                  {canManage ? (
                    <a
                      href={`/staff/orders/${person.orderId}`}
                      className="underline underline-offset-4"
                    >
                      Order {person.orderId}
                    </a>
                  ) : (
                    `Order ${person.orderId}`
                  )}
                </p>
                {person.transferredTo && (
                  <p className="text-sm wrap-anywhere text-muted-foreground">
                    Transferred by {person.buyerEmail}
                    {person.transferPending && " · No account yet"}
                  </p>
                )}
              </div>
              <ul className="flex flex-col gap-2">
                {person.tickets.map(({ code, name, checkedInAt }) => (
                  <li
                    key={code}
                    className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"
                  >
                    <span>
                      {name} · <span className="font-mono">{code}</span>
                      {checkedInAt && (
                        <span className="block text-sm text-muted-foreground">
                          Checked in {timeFormat.format(new Date(checkedInAt))}
                        </span>
                      )}
                    </span>
                    {checkedInAt ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending > 0}
                        aria-label={`Undo check-in for ${name}`}
                        onClick={() => run(() => undoCheckIn(code))}
                      >
                        Undo
                      </Button>
                    ) : (
                      person.paid && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={pending > 0}
                          aria-label={`Check in ${name}`}
                          onClick={() => run(() => checkInAnyDay(code))}
                        >
                          Check in
                        </Button>
                      )
                    )}
                  </li>
                ))}
              </ul>
              {canCorrect && person.transferredTo && (
                <CorrectTransfer
                  // Closed again once the tickets have moved
                  key={person.transferredTo}
                  from={person.transferredTo}
                  buyerEmail={person.buyerEmail}
                  disabled={pending > 0}
                  onCorrect={(email) =>
                    run(() => correctTransfer(person.id, person.orderId, email))
                  }
                />
              )}
              {canMarkPaid && !person.paid && (
                <Button
                  className="self-start"
                  disabled={pending > 0}
                  onClick={() => {
                    const total = formatPrice(person.orderTotalPence)
                    const question = `Has the whole order been paid (${total})? This emails the tickets.`
                    if (window.confirm(question)) {
                      run(() => markPaid(person.orderId))
                    }
                  }}
                >
                  Mark order as paid ({formatPrice(person.orderTotalPence)})
                </Button>
              )}
              {canMarkPaid && person.paid && !person.ticketsEmailed && (
                <Button
                  variant="outline"
                  className="self-start"
                  disabled={pending > 0}
                  onClick={() => run(() => markPaid(person.orderId))}
                >
                  Email tickets again
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {older.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Recent</h2>
          <ul className="text-sm text-muted-foreground">
            {older.map(({ id, message }) => (
              <li key={id} className="wrap-anywhere">
                {message}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
