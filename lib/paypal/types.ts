export type Product = { id: string; name: string; description?: string }

export type CreateOrder = {
  /** Our own order ID */
  id: string
  totalPence: number
  items: {
    productId: string
    name: string
    pricePence: number
    quantity: number
  }[]
}

export type Payment = {
  status: "completed" | "pending" | "declined" | "not_approved" | "other"
  amountPence?: number
  currency?: string
  captureId?: string
  payerName?: string
  payerEmail?: string
}

export interface PayPal {
  listProducts(): Promise<Product[]>
  createOrder(
    order: CreateOrder
  ): Promise<{ paypalOrderId: string; approveUrl: string }>
  captureOrder(paypalOrderId: string): Promise<Payment>
  getOrder(paypalOrderId: string): Promise<Payment>
}
