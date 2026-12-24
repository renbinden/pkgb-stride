import type { Day, Ticket } from "@/lib/tickets"

export type Answers = Record<string, string | string[]>

export type Question = {
  id: string
  title: string
  description?: string
  required: boolean
  type: "text" | "single" | "multiple" | "fields"
  /** Required questions need an answer from every group. */
  choices?: { value: string; label: string; group?: string }[]
  /** For "fields": several text answers on one page, each with its own ID. */
  fields?: { id: string; title: string; required?: boolean }[]
  maxLength?: number
}

const DEFAULT_MAX_LENGTH = 200

export const REQUIRED_NOTE = "Required fields are marked with *."

export const dayNames: Record<Day, string> = {
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
}

type Game = {
  name: string
  usernameRequired: boolean
  seeding: { id: string; title: string }[]
}

const games = {
  tetrio: {
    name: "TETR.IO",
    usernameRequired: true,
    seeding: [
      { id: "tetrio-tr", title: "What is your TETR.IO Season 2 TR?" },
      { id: "tetrio-40l", title: "What is your TETR.IO 40L time?" },
    ],
  },
  tec: {
    name: "Tetris Effect: Connected",
    usernameRequired: false,
    seeding: [
      {
        id: "tec-sr",
        title: "What is your Tetris Effect Connected Zone Battle SR?",
      },
      {
        id: "tec-sprint",
        title: "What is your Tetris Effect Connected Sprint time?",
      },
    ],
  },
  tetra: {
    name: "Tetra eSports",
    usernameRequired: true,
    seeding: [
      { id: "tetra-rating", title: "What is your Tetra eSports rating?" },
      { id: "tetra-sprint", title: "What is your Tetra eSports Sprint time?" },
    ],
  },
  ppt2: {
    name: "Puyo Puyo Tetris 2",
    usernameRequired: false,
    seeding: [
      {
        id: "ppt2-rating",
        title: "What is your PuyoPuyo Tetris 2 (PC) Puzzle League rating?",
      },
      {
        id: "ppt2-sprint",
        title: "What is your PuyoPuyo Tetris 2 (PC) Sprint time?",
      },
      {
        id: "ppt2-endless",
        title: "What is your PuyoPuyo Tetris 2 (PC) Endless Puyo score?",
      },
    ],
  },
} satisfies Record<string, Game>

export const tournaments: {
  id: string
  name: string
  day: Day
  game: keyof typeof games
}[] = [
  { id: "tec-zone", name: "TEC Zone Battle", day: "fri", game: "tec" },
  { id: "zenith", name: "TETR.IO Zenith Tower", day: "fri", game: "tetrio" },
  { id: "tetra", name: "Tetra eSports", day: "sat", game: "tetra" },
  { id: "ppt2-puyo", name: "PPT2 Puyo Versus", day: "sat", game: "ppt2" },
  { id: "tetrio-tl", name: "TETR.IO Season 2", day: "sun", game: "tetrio" },
  { id: "ppt2-mixed", name: "PPT2 Mixed Versus", day: "sun", game: "ppt2" },
]

export function tournamentNames(day: Day) {
  return tournaments
    .filter((tournament) => tournament.day === day)
    .map((tournament) => tournament.name)
}

function toChoices(values: string[]) {
  return values.map((value) => ({ value, label: value }))
}

/**
 * The questions one person needs to answer, given their tickets and their
 * answers so far. Used for both the form and the server's validation.
 */
export function questionsFor(tickets: Ticket[], answers: Answers): Question[] {
  const playingDays = tickets
    .filter((ticket) => ticket.kind === "play")
    .flatMap((ticket) => ticket.days)
  const playing = playingDays.length > 0

  const questions: Question[] = [
    {
      id: "about",
      title: "About you",
      description: REQUIRED_NOTE,
      type: "fields",
      required: true,
      maxLength: 60,
      fields: [
        {
          id: "badge-name",
          title: "What name would you like on your name badge?",
          required: true,
        },
        { id: "pronouns", title: "What are your pronouns?" },
        {
          id: "discord",
          title: "What is your Discord username?",
          required: playing,
        },
      ],
    },
  ]

  if (playing) {
    const available = tournaments.filter(({ day }) => playingDays.includes(day))
    questions.push({
      id: "tournaments",
      title: "Which tournaments are you playing in?",
      description: "Choose at least one for each day.",
      type: "multiple",
      required: true,
      choices: available.map(({ id, name, day }) => ({
        value: id,
        label: name,
        group: dayNames[day],
      })),
    })

    // A set, so each game's questions are only asked once
    const chosen = answers.tournaments ?? []
    const entered = new Set(
      available.filter(({ id }) => chosen.includes(id)).map(({ game }) => game)
    )
    for (const key of entered) {
      const game = games[key]
      questions.push({
        id: `game-${key}`,
        title: game.name,
        description: game.usernameRequired ? REQUIRED_NOTE : undefined,
        type: "fields",
        required: game.usernameRequired,
        fields: [
          {
            id: `username-${key}`,
            title: `What is your ${game.name} username?`,
            required: game.usernameRequired,
          },
          ...game.seeding,
        ],
      })
    }

    questions.push({
      id: "controller",
      title: "What will you be playing with?",
      type: "single",
      required: true,
      choices: toChoices(["Venue keyboard", "Own keyboard", "Own controller"]),
    })
  }

  questions.push(
    {
      id: "accessibility",
      title: "Do you have any accessibility needs?",
      description: "Only used to help us support you at the event.",
      type: "text",
      required: false,
      maxLength: 2000,
    },
    {
      id: "photography",
      title: "Are you happy to be photographed?",
      type: "single",
      required: true,
      choices: toChoices([
        "Yes",
        "No",
        "Yes, but my name badge must not be readable",
      ]),
    }
  )

  return questions.map((question) => ({
    maxLength: DEFAULT_MAX_LENGTH,
    ...question,
  }))
}

/** Groups of choices that still need an answer. */
export function missingGroups(question: Question, selected: string[]) {
  if (!question.required) return []
  const choices = question.choices ?? []
  const groups = new Set(choices.flatMap(({ group }) => group ?? []))
  for (const { value, group } of choices) {
    if (group && selected.includes(value)) groups.delete(group)
  }
  return [...groups]
}

/**
 * Returns only the answers to questions this person was asked, or null if
 * any are missing or invalid.
 */
export function validateAnswers(
  tickets: Ticket[],
  answers: Answers
): Answers | null {
  const result: Answers = {}
  const questions = questionsFor(tickets, answers).flatMap(
    ({ fields, ...question }) =>
      fields?.map((field) => ({ ...question, required: false, ...field })) ?? [
        question,
      ]
  )
  for (const question of questions) {
    const answer = answers[question.id]
    const allowed = question.choices?.map((choice) => choice.value)

    if (question.type === "multiple") {
      const values = Array.isArray(answer) ? [...new Set(answer)] : []
      if (!values.every((value) => allowed?.includes(value))) return null
      if (question.required && values.length === 0) return null
      if (missingGroups(question, values).length > 0) return null
      if (values.length > 0) result[question.id] = values
      continue
    }

    const value = typeof answer === "string" ? answer.trim() : ""
    if (!value) {
      if (question.required) return null
      continue
    }
    if (allowed && !allowed.includes(value)) return null
    if (question.maxLength && value.length > question.maxLength) return null
    result[question.id] = value
  }
  return result
}

/** Every question anyone can be asked, in order. */
function allQuestions() {
  const everything: Ticket = {
    id: "",
    name: "",
    description: "",
    pricePence: 0,
    kind: "play",
    days: ["fri", "sat", "sun"],
  }
  const allTournaments = { tournaments: tournaments.map(({ id }) => id) }
  return questionsFor([everything], allTournaments)
}

/** Every answer anyone can give, in the order the form asks for them. */
export function answerFields(): { id: string; title: string }[] {
  return allQuestions().flatMap(
    ({ id, title, fields }) => fields ?? [{ id, title }]
  )
}

/** What people can save to their account. Tournaments depend on tickets. */
export function profileQuestions() {
  return allQuestions().filter(({ id }) => id !== "tournaments")
}

/** Everything in a profile is optional. Returns null if any are invalid. */
export function validateProfile(input: Answers): Answers | null {
  const result: Answers = {}
  for (const question of profileQuestions()) {
    for (const { id } of question.fields ?? [question]) {
      const answer = input[id]
      const value = typeof answer === "string" ? answer.trim() : ""
      if (!value) continue
      if (question.choices && !question.choices.some((c) => c.value === value))
        return null
      if (question.maxLength && value.length > question.maxLength) return null
      result[id] = value
    }
  }
  return result
}

/** Drops tournaments that no longer match someone's tickets. */
export function pruneTournaments(tickets: Ticket[], answers: Answers): Answers {
  const { tournaments: chosen, ...rest } = answers
  const allowed = questionsFor(tickets, answers).find(
    ({ id }) => id === "tournaments"
  )?.choices
  const kept = [chosen ?? []]
    .flat()
    .filter((id) => allowed?.some(({ value }) => value === id))
  return kept.length > 0 ? { ...rest, tournaments: kept } : rest
}

/** Whether a profile answers enough of a question to not ask it again. */
export function profileAnswers(question: Question, profile: Answers) {
  if (question.type === "multiple") return false
  if (question.fields) {
    return (
      question.fields.some(({ id }) => profile[id]) &&
      question.fields.every(({ id, required }) => !required || profile[id])
    )
  }
  const answer = profile[question.id]
  return question.choices
    ? question.choices.some(({ value }) => value === answer)
    : Boolean(answer)
}
