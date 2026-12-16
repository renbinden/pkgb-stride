import { z } from "zod"

const demoOrderSchema = z.object({
  email: z.string().max(254),
  totalPence: z.number().int().nonnegative(),
  payOnDoor: z.boolean(),
  attendees: z
    .array(
      z.object({
        badgeName: z.string().max(60),
        tickets: z
          .array(
            z.object({
              name: z.string().max(100),
              pricePence: z.number().int().nonnegative(),
            })
          )
          .max(10),
      })
    )
    .min(1)
    .max(10),
})

export type DemoOrder = z.infer<typeof demoOrderSchema>

export function encodeDemoOrder(order: DemoOrder) {
  return Buffer.from(JSON.stringify(order)).toString("base64url")
}

export function decodeDemoOrder(value: unknown): DemoOrder | null {
  if (typeof value !== "string") return null
  try {
    const json = JSON.parse(Buffer.from(value, "base64url").toString())
    return demoOrderSchema.parse(json)
  } catch {
    return null
  }
}
