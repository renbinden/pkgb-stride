"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getSessionUser } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { sendTransfer } from "@/lib/email/send-transfer"
import {
  profileQuestions,
  validateAnswers,
  validateProfile,
  type Answers,
} from "@/lib/registration"
import { boughtTickets } from "@/lib/tickets"

const transferSchema = z.object({
  orderId: z.uuid(),
  attendeeId: z.string().regex(/^\d+$/),
  email: z.email().max(254),
})

export type TransferState = { error?: string }

export async function transferTickets(
  _previous: TransferState,
  form: FormData
): Promise<TransferState> {
  const parsed = transferSchema.safeParse({
    orderId: form.get("orderId"),
    attendeeId: form.get("attendeeId"),
    email: String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
  })
  if (!parsed.success) return { error: "Please enter a valid email address." }

  const sessionUser = await getSessionUser()
  if (!sessionUser) return { error: "Please log in again." }
  const store = getStore()
  const user = await store.syncUser(sessionUser)

  const { email } = parsed.data
  if (email === user.email?.toLowerCase()) {
    return { error: "These tickets are already yours." }
  }
  const changed = await store.transferAttendee({
    orderId: parsed.data.orderId,
    attendeeId: parsed.data.attendeeId,
    ownerId: user.id,
    email,
  })
  if (!changed) return { error: "These tickets can't be transferred." }
  revalidatePath("/account")

  const from = user.email
  if (from) {
    try {
      await sendTransfer({
        attendeeId: parsed.data.attendeeId,
        from,
        to: email,
      })
    } catch (error) {
      console.error("Couldn't email about a transfer:", error)
      return {
        error: "Transferred, but we couldn't email them. Please let them know.",
      }
    }
  }
  return {}
}

export type ProfileState = { error?: string; saved?: boolean }

export async function saveProfile(
  _previous: ProfileState,
  form: FormData
): Promise<ProfileState> {
  const input: Answers = {}
  for (const { id, fields } of profileQuestions()) {
    for (const field of fields ?? [{ id }]) {
      input[field.id] = String(form.get(field.id) ?? "")
    }
  }
  const profile = validateProfile(input)
  if (!profile) return { error: "Some of your details aren't valid." }

  const sessionUser = await getSessionUser()
  if (!sessionUser) return { error: "Please log in again." }
  const store = getStore()
  const user = await store.syncUser(sessionUser)
  await store.saveProfile(user.id, profile)
  revalidatePath("/account")
  return { saved: true }
}

const holderSchema = z.object({
  attendeeId: z.string().regex(/^\d+$/),
  answers: z.record(
    z.string().max(50),
    z.union([z.string().max(2000), z.array(z.string().max(50)).max(20)])
  ),
})

export async function saveHolderAnswers(
  attendeeId: string,
  input: Answers
): Promise<{ error?: string }> {
  const parsed = holderSchema.safeParse({ attendeeId, answers: input })
  if (!parsed.success) return { error: "Some of your details aren't valid." }

  const sessionUser = await getSessionUser()
  if (!sessionUser) return { error: "Please log in again." }
  const store = getStore()
  const user = await store.syncUser(sessionUser)
  const holding = (await store.listHeldAttendees(user.id)).find(
    ({ id, transferredToYou }) => id === attendeeId && transferredToYou
  )
  if (!holding) return { error: "You no longer hold these tickets." }

  const answers = validateAnswers(
    boughtTickets(holding.tickets),
    parsed.data.answers
  )
  if (!answers) return { error: "Some questions still need a valid answer." }
  if (!(await store.saveHolderAnswers(attendeeId, user.id, answers))) {
    return { error: "You no longer hold these tickets." }
  }
  revalidatePath("/account")
  return {}
}
