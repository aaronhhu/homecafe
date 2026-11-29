export type CartLine = {
  // Same drink + same options = same key, so adding it again bumps quantity
  // instead of creating a duplicate line.
  key: string
  product_id: number
  product_name: string
  option_ids: number[]
  option_names: string[]
  // Display only. The server recalculates the real price in create_order.
  unit_price_cents: number
  quantity: number
}

export const MAX_QUANTITY = 20 // matches order_items_quantity_check

export const lineKey = (productId: number, optionIds: number[]) =>
  `${productId}:${[...optionIds].sort((a, b) => a - b).join(',')}`

export const formatCents = (cents: number) => `$${(cents / 100).toFixed(2)}`

export const cartTotal = (lines: CartLine[]) =>
  lines.reduce((sum, l) => sum + l.unit_price_cents * l.quantity, 0)
