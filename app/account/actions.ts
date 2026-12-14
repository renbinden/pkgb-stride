"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getSessionUser } from "@/lib/auth0"
import { getStore } from "@/lib/db"

const transferSchema = z.object({
  orderId: z.uuid(),
  attendeeId: z.string().regex(/^\d+$/),
  email: z.email().max(254).nullable(),
})

export type TransferState = { error?: string }

export async function transferTickets(
  _previous: TransferState,
  form: FormData
): Promise<TransferState> {
  const parsed = transferSchema.safeParse({
    orderId: form.get("orderId"),
    attendeeId: form.get("attendeeId"),
    email: form.has("email")
      ? String(form.get("email")).trim().toLowerCase()
      : null,
  })
  if (!parsed.success) return { error: "Please enter a valid email address." }

  const sessionUser = await getSessionUser()
  if (!sessionUser) return { error: "Please log in again." }
  const store = getStore()
  const user = await store.syncUser(sessionUser)

  let { email } = parsed.data
  if (email === user.email?.toLowerCase()) email = null
  const changed = await store.transferAttendee({
    orderId: parsed.data.orderId,
    attendeeId: parsed.data.attendeeId,
    ownerId: user.id,
    email,
  })
  if (!changed) return { error: "These tickets can't be transferred." }
  revalidatePath("/account")
  return {}
}
