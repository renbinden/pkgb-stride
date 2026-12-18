"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { PersonQuestionnaire } from "@/components/tickets/person-questionnaire"
import type { Answers } from "@/lib/registration"
import type { Ticket } from "@/lib/tickets"

/** Edits the answers for tickets that have already been bought. */
export function AnswersEditor({
  tickets,
  initialAnswers,
  save,
  returnTo,
}: {
  tickets: Ticket[]
  initialAnswers: Answers
  save: (answers: Answers) => Promise<{ error?: string }>
  returnTo: string
}) {
  const router = useRouter()
  const [answers, setAnswers] = useState(initialAnswers)
  const [error, setError] = useState("")

  async function submit() {
    setError("")
    const result = await save(answers).catch(() => ({
      error: "Something went wrong. Please try again.",
    }))
    if (result.error) setError(result.error)
    else router.push(returnTo)
  }

  return (
    <PersonQuestionnaire
      tickets={tickets}
      answers={answers}
      onAnswer={(id, answer) =>
        setAnswers((current) => ({ ...current, [id]: answer }))
      }
      onDone={submit}
    >
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </PersonQuestionnaire>
  )
}
