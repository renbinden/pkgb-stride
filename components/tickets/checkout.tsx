"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { startCheckout } from "@/app/checkout/actions"
import { parseBasket, useStoredBasket } from "@/components/tickets/basket"
import { PersonQuestionnaire } from "@/components/tickets/person-questionnaire"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Answers } from "@/lib/registration"
import {
  formatPrice,
  MAX_PEOPLE,
  totalPence,
  validSelection,
  type Ticket,
} from "@/lib/tickets"

export function Checkout({
  tickets,
  defaultEmail = "",
}: {
  tickets: Ticket[]
  defaultEmail?: string
}) {
  const stored = useStoredBasket()
  if (stored === null) return <p>Loading…</p>

  const people = parseBasket(stored).map((ids) =>
    tickets.filter(({ id }) => ids.includes(id))
  )
  if (
    people.length === 0 ||
    people.length > MAX_PEOPLE ||
    !people.every(validSelection)
  ) {
    return (
      <>
        <p>You haven&apos;t chosen any tickets yet.</p>
        <Link
          href="/#tickets"
          className={buttonVariants({ className: "self-start" })}
        >
          Choose tickets
        </Link>
      </>
    )
  }
  return <CheckoutSteps people={people} defaultEmail={defaultEmail} />
}

// Steps: email address, then one per person, then review
function CheckoutSteps({
  people: initialPeople,
  defaultEmail,
}: {
  people: Ticket[][]
  defaultEmail: string
}) {
  const [people] = useState(initialPeople)
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState(defaultEmail)
  const [answers, setAnswers] = useState<Answers[]>(() =>
    people.map(() => ({}))
  )
  const [reviewed, setReviewed] = useState(false)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  const reviewStep = people.length + 1

  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    // Coming back from PayPal with the browser's back button
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSubmitting(false)
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [])

  /** Once everything's been filled in, edits go straight back to the review. */
  function advance(next: number) {
    if (next === reviewStep) setReviewed(true)
    setStep(reviewed ? reviewStep : next)
  }

  function personName(index: number) {
    const name = answers[index]["badge-name"]
    return step === reviewStep && name ? String(name) : `Person ${index + 1}`
  }

  async function pay() {
    setSubmitting(true)
    setError("")
    try {
      const result = await startCheckout({
        email: email.trim(),
        people: people.map((tickets, index) => ({
          ticketIds: tickets.map(({ id }) => id),
          answers: answers[index],
        })),
      })
      if ("url" in result) {
        window.location.assign(result.url)
        return
      }
      setError(result.error)
    } catch {
      setError("Something went wrong. You haven't been charged.")
    }
    setSubmitting(false)
  }

  let title = "Review your order"
  if (step === 0) title = "Where should we send your tickets?"
  else if (step < reviewStep) {
    title = `${personName(step - 1)}: ${people[step - 1].map(({ name }) => name).join(", ")}`
  }

  return (
    <>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-heading text-base font-semibold outline-none"
      >
        {title}
      </h2>

      <form
        hidden={step !== 0}
        className={step === 0 ? "flex flex-col gap-6" : undefined}
        onSubmit={(event) => {
          event.preventDefault()
          advance(1)
        }}
      >
        <label className="flex flex-col gap-2">
          Email address
          <input
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className="h-11 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <Button type="submit" className="self-end">
          Continue
        </Button>
      </form>

      {/* Kept mounted so that going back doesn't lose progress */}
      {people.map((tickets, index) => (
        <div key={index} hidden={step !== index + 1}>
          <PersonQuestionnaire
            tickets={tickets}
            answers={answers[index]}
            onAnswer={(id, answer) =>
              setAnswers((current) =>
                current.map((person, i) =>
                  i === index ? { ...person, [id]: answer } : person
                )
              )
            }
            onDone={() => advance(index + 2)}
          >
            <Button
              variant="link"
              className="self-start px-0 text-muted-foreground"
              onClick={() => setStep(index)}
            >
              {index === 0 ? "Back to email" : `Back to person ${index}`}
            </Button>
          </PersonQuestionnaire>
        </div>
      ))}

      {step === reviewStep && (
        <>
          <p className="break-words">Tickets will be emailed to {email}.</p>
          <ul className="flex flex-col gap-4">
            {people.map((tickets, index) => (
              <li key={index}>
                <div className="flex items-center justify-between gap-4">
                  <span className="min-w-0 font-semibold break-words">
                    {personName(index)}
                  </span>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={submitting}
                    aria-label={`Edit ${personName(index)}`}
                    onClick={() => setStep(index + 1)}
                  >
                    Edit
                  </Button>
                </div>
                {tickets.map((ticket) => (
                  <p key={ticket.id} className="flex justify-between gap-4">
                    <span>{ticket.name}</span>
                    <span>{formatPrice(ticket.pricePence)}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t pt-4 text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(totalPence(people.flat()))}</span>
          </p>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setStep(0)}
            >
              Change email
            </Button>
            <Button disabled={submitting} onClick={pay}>
              {submitting ? "Please wait…" : "Pay with PayPal"}
            </Button>
          </div>
        </>
      )}
    </>
  )
}
