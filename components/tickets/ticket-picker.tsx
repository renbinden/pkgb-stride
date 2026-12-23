"use client"

import { ArrowRightIcon, PlusIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { saveBasket, type Basket } from "@/components/tickets/basket"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  formatPrice,
  MAX_PEOPLE,
  applyAllDaysSpectatorPrice,
  ticketsClash,
  totalPence,
  type Ticket,
} from "@/lib/tickets"

// The browser scrolls to the hash before the tickets stream in and push the
// sections below them down.
function realignToHash() {
  document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
}

export function TicketPicker({ tickets }: { tickets: Ticket[] }) {
  const router = useRouter()
  const [people, setPeople] = useState<{ key: number; ids: string[] }[]>([
    { key: 0, ids: [] },
  ])

  useEffect(realignToHash, [])

  const find = (ids: string[]) => tickets.filter(({ id }) => ids.includes(id))
  const total = totalPence(
    people.flatMap(({ ids }) => applyAllDaysSpectatorPrice(find(ids)))
  )
  const ready = people.every(({ ids }) => ids.length > 0)

  function toggle(key: number, id: string) {
    setPeople((current) =>
      current.map((person) =>
        person.key !== key
          ? person
          : {
              key,
              ids: person.ids.includes(id)
                ? person.ids.filter((other) => other !== id)
                : [...person.ids, id],
            }
      )
    )
  }

  function checkout() {
    const basket: Basket = people.map(({ ids }) => ids)
    saveBasket(basket)
    router.push("/checkout")
  }

  const groups = (["play", "watch"] as const)
    .map((kind) => ({
      kind,
      label: kind === "play" ? "Participant" : "Spectator",
      tickets: tickets.filter((ticket) => ticket.kind === kind),
    }))
    .filter((group) => group.tickets.length > 0)

  function addPerson() {
    setPeople([
      ...people,
      { key: Math.max(...people.map((p) => p.key)) + 1, ids: [] },
    ])
  }

  return (
    <div className="flex flex-col gap-6">
      {people.map(({ key, ids }, index) => (
        <fieldset key={key} className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">Tickets for person {index + 1}</legend>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold" aria-hidden="true">
              Person {index + 1}
            </span>
            <div className="flex gap-1">
              {people.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove person ${index + 1}`}
                  onClick={() =>
                    setPeople(people.filter((person) => person.key !== key))
                  }
                >
                  Remove
                </Button>
              )}
              {index === people.length - 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={people.length >= MAX_PEOPLE}
                  onClick={addPerson}
                >
                  <PlusIcon aria-hidden="true" />
                  Add person
                </Button>
              )}
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.kind} className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                {group.label}
              </span>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.tickets.map((ticket) => {
                  const checked = ids.includes(ticket.id)
                  const clash = find(ids).some((t) => ticketsClash(t, ticket))
                  return (
                    <label
                      key={ticket.id}
                      className="flex cursor-pointer gap-3 border border-input p-3 hover:bg-muted/50 has-checked:border-foreground has-checked:bg-muted/50 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
                    >
                      <Checkbox
                        className="mt-0.5"
                        checked={checked}
                        disabled={clash && !checked}
                        onCheckedChange={() => toggle(key, ticket.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between gap-2 font-semibold">
                          <span>{ticket.name}</span>
                          <span className="font-mono">
                            {formatPrice(ticket.pricePence)}
                          </span>
                        </span>
                        <span className="block text-muted-foreground">
                          {ticket.description.includes("\n")
                            ? ticket.description.split("\n").map((line) => (
                                <span
                                  key={line}
                                  className="ml-4 list-item list-disc"
                                >
                                  {line}
                                </span>
                              ))
                            : ticket.description}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </fieldset>
      ))}
      <p className="text-muted-foreground">
        Each person can have one ticket per day.
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-4">
        <div aria-live="polite">
          <span className="block text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Total
          </span>
          <span className="font-mono text-2xl font-semibold">
            {formatPrice(total)}
          </span>
        </div>
        <Button size="lg" disabled={!ready} onClick={checkout}>
          Checkout
          <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
