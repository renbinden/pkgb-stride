"use client"

import { Questionnaire as QuestionnairePrimitive } from "@shadcn/react/questionnaire"
import { cn } from "cn"
import { useState, type ReactNode } from "react"

import { RequiredMark } from "@/components/tickets/required-mark"
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/ui/questionnaire"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  missingGroups,
  profileAnswers,
  questionsFor,
  type Answers,
  type Question,
} from "@/lib/registration"
import type { Ticket } from "@/lib/tickets"

const listFormat = new Intl.ListFormat("en-GB")

function missingFields(question: Question, answers: Answers) {
  return (question.fields ?? []).filter(
    ({ id, required }) => required && !String(answers[id] ?? "").trim()
  )
}

function errorMessage(question: Question, missing: string[]) {
  if (missing.length > 0) {
    return `Choose at least one for ${listFormat.format(missing)}.`
  }
  if (question.fields?.some(({ required }) => required)) {
    return "Fill in the required fields to continue."
  }
  const action = question.choices ? "Choose" : "Enter"
  return question.required
    ? `${action} an answer to continue.`
    : `${action} an answer, or skip this question.`
}

function RadioQuestion({
  question,
  value,
  onChange,
}: {
  question: Question
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <RadioGroup
        aria-label={question.title}
        value={value}
        onValueChange={(next) => onChange(String(next))}
        onKeyDown={(event) => {
          // Otherwise the questionnaire would also change question
          if (event.key.startsWith("Arrow")) event.stopPropagation()
        }}
      >
        {question.choices?.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-11 cursor-pointer items-start gap-3 border border-input p-4 hover:bg-muted/50 has-data-checked:border-primary/20 has-data-checked:bg-primary/10"
          >
            <RadioGroupItem value={choice.value} />
            {choice.label}
          </label>
        ))}
      </RadioGroup>
      {/* Tells the questionnaire whether this has been answered */}
      <QuestionnairePrimitive.Input hidden readOnly value={value} />
    </div>
  )
}

function FieldsQuestion({
  question,
  answers,
  showMissing,
  onAnswer,
}: {
  question: Question
  answers: Answers
  showMissing: boolean
  onAnswer: (id: string, answer: string) => void
}) {
  const missing = missingFields(question, answers)
  return (
    <div
      className="flex flex-col gap-5"
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.metaKey || event.ctrlKey) return
        // Enter goes through the fields before moving to the next question
        const inputs = [...event.currentTarget.querySelectorAll("input")]
        const next = inputs[inputs.findIndex((i) => i === event.target) + 1]
        if (!next) return
        event.preventDefault()
        next.focus()
      }}
    >
      {question.fields?.map(({ id, title, required }) => (
        <label key={id} className="flex flex-col gap-1">
          <span>
            {title}
            {required && <RequiredMark />}
          </span>
          <QuestionnaireInput
            autoComplete="off"
            className={cn(
              !(showMissing && missing.some((field) => field.id === id)) &&
                "aria-invalid:border-b-input dark:aria-invalid:border-b-input"
            )}
            maxLength={question.maxLength}
            value={String(answers[id] ?? "")}
            onChange={(event) => onAnswer(id, event.target.value)}
          />
        </label>
      ))}
    </div>
  )
}

export function PersonQuestionnaire({
  tickets,
  answers,
  profile,
  onAnswer,
  onDone,
  children,
}: {
  tickets: Ticket[]
  answers: Answers
  /** Questions this already answers are left out. */
  profile?: Answers
  onAnswer: (id: string, answer: string | string[]) => void
  onDone: () => void
  children?: ReactNode
}) {
  const [attempted, setAttempted] = useState(false)
  const allQuestions = questionsFor(tickets, answers)
  const questions = profile
    ? allQuestions.filter((question) => !profileAnswers(question, profile))
    : allQuestions

  function partlyAnswered(question: Question) {
    if (question.fields) {
      const filled = question.fields.some(({ id }) =>
        String(answers[id] ?? "").trim()
      )
      return filled && missingFields(question, answers).length > 0
    }
    const answer = answers[question.id]
    return (
      Array.isArray(answer) &&
      answer.length > 0 &&
      missingGroups(question, answer).length > 0
    )
  }

  // Being partly answered blocks Next straight away, but shouldn't look like a
  // mistake until they've tried to continue
  function noteAttempt() {
    if (questions.some(partlyAnswered)) setAttempted(true)
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <p>Your profile already answers everything for these tickets.</p>
        <Button className="self-end" onClick={onDone}>
          Continue
        </Button>
        {children}
      </div>
    )
  }

  return (
    <Questionnaire
      onKeyDownCapture={(event) => {
        if (event.key === "Enter" || event.key === "ArrowRight") noteAttempt()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        onDone()
      }}
    >
      <QuestionnaireProgress />
      {questions.map((question) => {
        const answer = answers[question.id]
        const selected = Array.isArray(answer) ? answer : []
        const missing = missingGroups(question, selected)
        const groups = [...new Set(question.choices?.map((c) => c.group))]
        return (
          <QuestionnaireItem
            key={question.id}
            name={question.id}
            required={question.required}
            multiple={
              question.type === "multiple" || question.type === "fields"
            }
            invalid={partlyAnswered(question)}
            onStatusChange={(status) => {
              if (status !== "skipped") return
              for (const { id } of question.fields ?? [question]) {
                onAnswer(id, "")
              }
            }}
          >
            <QuestionnaireTitle>
              {question.title}
              {/* Questions with several fields mark each one instead */}
              {question.required && !question.fields && <RequiredMark />}
            </QuestionnaireTitle>
            {question.description && (
              <QuestionnaireDescription>
                {question.description}
              </QuestionnaireDescription>
            )}
            {question.type === "single" ? (
              <RadioQuestion
                question={question}
                value={typeof answer === "string" ? answer : ""}
                onChange={(value) => onAnswer(question.id, value)}
              />
            ) : question.fields ? (
              <FieldsQuestion
                question={question}
                answers={answers}
                showMissing={attempted || !partlyAnswered(question)}
                onAnswer={onAnswer}
              />
            ) : question.choices ? (
              <QuestionnaireChoices>
                {groups.map((group) => (
                  <div
                    key={group ?? ""}
                    role={group && "group"}
                    aria-label={group}
                    className="grid gap-3 not-first:mt-3"
                  >
                    {group && (
                      <p aria-hidden="true" className="font-semibold">
                        {group}
                      </p>
                    )}
                    {question.choices
                      ?.filter((choice) => choice.group === group)
                      .map(({ value, label }) => (
                        <QuestionnaireChoice
                          key={value}
                          value={value}
                          className={cn(
                            partlyAnswered(question) &&
                              !(
                                attempted &&
                                group &&
                                missing.includes(group)
                              ) &&
                              "data-invalid:border-input"
                          )}
                          checked={selected.includes(value)}
                          onChange={(event) =>
                            onAnswer(
                              question.id,
                              event.target.checked
                                ? [...selected, value]
                                : selected.filter((other) => other !== value)
                            )
                          }
                        >
                          {label}
                        </QuestionnaireChoice>
                      ))}
                  </div>
                ))}
              </QuestionnaireChoices>
            ) : (
              <QuestionnaireInput
                aria-label={question.title}
                autoComplete="off"
                maxLength={question.maxLength}
                value={typeof answer === "string" ? answer : ""}
                onChange={(event) => onAnswer(question.id, event.target.value)}
              />
            )}
            {(attempted || !partlyAnswered(question)) && (
              <QuestionnaireError>
                {errorMessage(question, missing)}
              </QuestionnaireError>
            )}
          </QuestionnaireItem>
        )
      })}
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext onClick={noteAttempt} />
        <QuestionnaireSubmit>Continue</QuestionnaireSubmit>
      </QuestionnaireActions>
      {children}
    </Questionnaire>
  )
}
