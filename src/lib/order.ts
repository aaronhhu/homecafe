import { supabase } from './supabase'
import { lineKey, type CartLine } from './cart'

export type OrderStatus =
  | 'awaiting_payment'
  | 'paid'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'cancelled'

export type OrderItem = {
  product_id: number
  product_name: string
  quantity: number
  // Includes the price of the options (create_order adds them in).
  unit_price_cents: number
  options: { id: number; name: string }[]
}

// Shape returned by the get_order function.
export type Order = {
  id: string
  order_number: number
  customer_name: string
  status: OrderStatus
  total_cents: number
  items: OrderItem[]
}

// null means "no such order". A malformed id in the URL makes Postgres reject
// the uuid (error code 22P02); that's also just "no such order", not a crash.
export const fetchOrder = async (id: string): Promise<Order | null> => {
  const { data, error } = await supabase.rpc('get_order', { p_order_id: id })
  if (error) {
    if (error.code === '22P02') return null
    throw new Error(error.message)
  }
  return data as Order | null
}

export const cancelOrder = async (id: string) => {
  const { error } = await supabase.rpc('cancel_order', { p_order_id: id })
  if (error) throw new Error(error.message)
}

// Turn a saved order back into cart lines. Used to build the Venmo note after
// a refresh (when the in-memory cart is gone) and to refill the cart when the
// customer goes back to change their order.
export const toCartLines = (order: Order): CartLine[] =>
  order.items.map((item) => {
    const optionIds = item.options.map((o) => o.id)
    return {
      key: lineKey(item.product_id, optionIds),
      product_id: item.product_id,
      product_name: item.product_name,
      option_ids: optionIds,
      option_names: item.options.map((o) => o.name),
      unit_price_cents: item.unit_price_cents,
      quantity: item.quantity,
    }
  })
