"use client"

import { startTransition, useActionState } from "react"

import { saveProfile } from "@/app/account/actions"
import { Button } from "@/components/ui/button"
import type { Answers, Question } from "@/lib/registration"

const controlStyle =
  "h-10 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"

export function ProfileForm({
  questions,
  profile,
}: {
  questions: Question[]
  profile: Answers
}) {
  const [state, action, pending] = useActionState(saveProfile, {})

  function value(id: string) {
    return String(profile[id] ?? "")
  }

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        // The action prop would reset the form, losing edits after an error
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        startTransition(() => action(form))
      }}
    >
      {questions.map((question) =>
        question.fields ? (
          <fieldset key={question.id} className="flex flex-col gap-4">
            <legend className="mb-3 font-semibold">{question.title}</legend>
            {question.fields.map(({ id, title }) => (
              <label key={id} className="flex flex-col gap-1">
                {title}
                <input
                  type="text"
                  name={id}
                  defaultValue={value(id)}
                  maxLength={question.maxLength}
                  autoComplete="off"
                  className={controlStyle}
                />
              </label>
            ))}
          </fieldset>
        ) : (
          <label key={question.id} className="flex flex-col gap-1">
            <span className="font-semibold">{question.title}</span>
            {question.description && (
              <span className="text-sm text-muted-foreground">
                {question.description}
              </span>
            )}
            {question.choices ? (
              <select
                name={question.id}
                defaultValue={value(question.id)}
                className={`${controlStyle} bg-card`}
              >
                <option value="">Ask me each time</option>
                {question.choices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                name={question.id}
                defaultValue={value(question.id)}
                maxLength={question.maxLength}
                autoComplete="off"
                className={controlStyle}
              />
            )}
          </label>
        )
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
        <p role="status" className={state.error ? "text-destructive" : ""}>
          {!pending && (state.error ?? (state.saved && "Profile saved."))}
        </p>
      </div>
    </form>
  )
}
