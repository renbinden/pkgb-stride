import "server-only"

import { payPalMode, requireEnv, siteUrl } from "@/lib/config"
import type { Payment, PayPal, Product } from "@/lib/paypal/types"

type OrderResponse = {
  id: string
  status: string
  links?: { rel: string; href: string }[]
  payer?: {
    email_address?: string
    name?: { given_name?: string; surname?: string }
  }
  purchase_units?: {
    payments?: {
      captures?: {
        id: string
        status: string
        amount: { currency_code: string; value: string }
      }[]
    }
  }[]
}

class PayPalError extends Error {
  constructor(
    readonly status: number,
    readonly issue: string | undefined,
    debugId: string | null
  ) {
    super(`PayPal error ${status} ${issue ?? ""} (debug ID ${debugId})`)
  }
}

let token: { value: string; expires: number } | undefined

function baseUrl() {
  return payPalMode() === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com"
}

function send(path: string, init: RequestInit) {
  return fetch(baseUrl() + path, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  })
}

async function accessToken() {
  if (token && token.expires > Date.now()) return token.value

  const credentials = `${requireEnv("PAYPAL_CLIENT_ID")}:${requireEnv("PAYPAL_CLIENT_SECRET")}`
  const response = await send("/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(credentials).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  })
  if (!response.ok) {
    throw new PayPalError(
      response.status,
      "AUTHENTICATION",
      response.headers.get("paypal-debug-id")
    )
  }
  const body = await response.json()
  token = {
    value: body.access_token,
    expires: Date.now() + (body.expires_in - 60) * 1000,
  }
  return token.value
}

async function request<T>(
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
  retry = true
): Promise<T> {
  const response = await send(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...init.headers,
      Authorization: `Bearer ${await accessToken()}`,
    },
  })
  if (response.status === 401 && retry) {
    token = undefined
    return request(path, init, false)
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new PayPalError(
      response.status,
      body?.details?.[0]?.issue ?? body?.name,
      response.headers.get("paypal-debug-id")
    )
  }
  return response.json()
}

function toPayment(order: OrderResponse): Payment {
  const captures = order.purchase_units?.[0]?.payments?.captures ?? []
  const capture =
    captures.find(({ status }) => status === "COMPLETED") ?? captures.at(-1)
  const name = [order.payer?.name?.given_name, order.payer?.name?.surname]
    .filter(Boolean)
    .join(" ")

  let status: Payment["status"]
  if (!capture) {
    status = "not_approved"
  } else if (capture.status === "COMPLETED") {
    status = "completed"
  } else if (capture.status === "PENDING") {
    status = "pending"
  } else if (capture.status === "DECLINED" || capture.status === "FAILED") {
    status = "declined"
  } else {
    status = "other"
  }

  return {
    status,
    amountPence: capture && Math.round(Number(capture.amount.value) * 100),
    currency: capture?.amount.currency_code,
    captureId: capture?.id,
    payerName: name || undefined,
    payerEmail: order.payer?.email_address,
  }
}

function money(pence: number) {
  return { currency_code: "GBP", value: (pence / 100).toFixed(2) }
}

async function getOrder(paypalOrderId: string) {
  return toPayment(
    await request<OrderResponse>(
      `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`
    )
  )
}

export const payPalClient: PayPal = {
  async listProducts() {
    const products: Product[] = []
    for (let page = 1; ; page++) {
      const body = await request<{
        products?: Product[]
        total_pages?: number
      }>(`/v1/catalogs/products?page_size=20&page=${page}&total_required=true`)
      products.push(...(body.products ?? []))
      if (page >= (body.total_pages ?? 1)) return products
    }
  },

  async createOrder({ id, totalPence, items }) {
    const undiscountedPence = items.reduce(
      (sum, { pricePence, quantity }) => sum + pricePence * quantity,
      0
    )
    const order = await request<OrderResponse>("/v2/checkout/orders", {
      method: "POST",
      headers: { "PayPal-Request-Id": id },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            custom_id: id,
            description: "Stride 2027 tickets",
            amount: {
              ...money(totalPence),
              breakdown: {
                item_total: money(undiscountedPence),
                discount: money(undiscountedPence - totalPence),
              },
            },
            items: items.map((item) => ({
              name: item.name.slice(0, 127),
              sku: item.productId,
              quantity: String(item.quantity),
              unit_amount: money(item.pricePence),
              category: "DIGITAL_GOODS",
            })),
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: "Stride 2027",
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              return_url: siteUrl("/checkout/return"),
              cancel_url: siteUrl("/checkout/cancelled"),
            },
          },
        },
      }),
    })
    const approveUrl = order.links?.find(
      ({ rel }) => rel === "payer-action" || rel === "approve"
    )?.href
    if (!approveUrl) throw new Error("PayPal didn't return an approval link")
    return { paypalOrderId: order.id, approveUrl }
  },

  async captureOrder(paypalOrderId) {
    try {
      // No PayPal-Request-Id: an order can only ever be captured once, and a
      // fixed ID could replay a decline when the buyer tries another card.
      return toPayment(
        await request<OrderResponse>(
          `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
          { method: "POST", body: "{}" }
        )
      )
    } catch (error) {
      if (error instanceof PayPalError) {
        switch (error.issue) {
          case "ORDER_ALREADY_CAPTURED":
            return getOrder(paypalOrderId)
          case "INSTRUMENT_DECLINED":
            return { status: "declined" }
          case "ORDER_NOT_APPROVED":
          case "PAYER_ACTION_REQUIRED":
            return { status: "not_approved" }
        }
      }
      throw error
    }
  },

  getOrder,
}
