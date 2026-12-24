"use client"

import { startTransition, useActionState } from "react"

import { saveProfile } from "@/app/account/actions"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Answers, Question } from "@/lib/registration"

const controlStyle =
  "h-10 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"

function ChoiceSelect({
  question: { id, title, description, choices = [] },
  defaultValue,
}: {
  question: Question
  defaultValue: string
}) {
  const items = [{ value: "", label: "Ask me each time" }, ...choices]
  const selectId = `profile-${id}`
  const descriptionId = `${selectId}-description`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={selectId} className="font-semibold">
        {title}
      </label>
      {description && (
        <span id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </span>
      )}
      <Select name={id} items={items} defaultValue={defaultValue}>
        <SelectTrigger
          id={selectId}
          aria-describedby={description && descriptionId}
          className="w-full text-base"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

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
        ) : question.choices ? (
          <ChoiceSelect
            key={question.id}
            question={question}
            defaultValue={value(question.id)}
          />
        ) : (
          <label key={question.id} className="flex flex-col gap-1">
            <span className="font-semibold">{question.title}</span>
            {question.description && (
              <span className="text-sm text-muted-foreground">
                {question.description}
              </span>
            )}
            <input
              type="text"
              name={question.id}
              defaultValue={value(question.id)}
              maxLength={question.maxLength}
              autoComplete="off"
              className={controlStyle}
            />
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
