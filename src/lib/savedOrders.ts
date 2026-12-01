import type { OrderStatus } from './order'

export type SavedOrder = {
  id: string
  order_number: number
  saved_at: number
}

const KEY = 'homecafe.orders'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export const isFinished = (status: OrderStatus) =>
  status === 'picked_up' || status === 'cancelled'

const read = (): SavedOrder[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const write = (orders: SavedOrder[]) => {
  try {
    if (orders.length === 0) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(orders))
  } catch {
    return
  }
}

export const loadSavedOrders = (): SavedOrder[] => {
  const all = read()
  const fresh = all.filter((o) => Date.now() - o.saved_at < MAX_AGE_MS)
  if (fresh.length !== all.length) write(fresh)
  return fresh
}

export const saveOrder = (order: { id: string; order_number: number }) => {
  const others = loadSavedOrders().filter((o) => o.id !== order.id)
  const existing = read().find((o) => o.id === order.id)
  write([
    ...others,
    {
      id: order.id,
      order_number: order.order_number,
      saved_at: existing?.saved_at ?? Date.now(),
    },
  ])
}

export const forgetOrder = (id: string) =>
  write(read().filter((o) => o.id !== id))
