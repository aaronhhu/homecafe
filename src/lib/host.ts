import { supabase } from './supabase'
import type { Order, OrderStatus } from './order'

export type ActiveStatus = Extract<
  OrderStatus,
  'awaiting_payment' | 'paid' | 'preparing' | 'ready'
>

export const nextStep: Record<ActiveStatus, { to: OrderStatus; label: string }> = {
  awaiting_payment: { to: 'paid', label: 'Mark paid' },
  paid: { to: 'preparing', label: 'Start making' },
  preparing: { to: 'ready', label: 'Mark ready' },
  ready: { to: 'picked_up', label: 'Picked up' },
}

export const statusLabel: Record<ActiveStatus, string> = {
  awaiting_payment: 'Waiting for Venmo',
  paid: 'Paid',
  preparing: 'Making',
  ready: 'Ready',
}

const HOST_EMAIL_DOMAIN = 'homecafe.local'

export const hostEmail = (username: string) =>
  `${username.trim().toLowerCase()}@${HOST_EMAIL_DOMAIN}`

export const signIn = async (username: string, password: string) => {
  const { error } = await supabase.auth.signInWithPassword({
    email: hostEmail(username),
    password,
  })
  if (error) {
    throw new Error(
      error.message === 'Invalid login credentials'
        ? 'Wrong username or password'
        : error.message,
    )
  }
}

export const signOut = () => supabase.auth.signOut()

export const listActiveOrders = async (): Promise<Order[]> => {
  const { data, error } = await supabase.rpc('list_active_orders')
  if (error) throw new Error(error.message)
  return data as Order[]
}

export const setOrderStatus = async (
  order: Order,
  to: OrderStatus,
) => {
  const { error } = await supabase.rpc('set_order_status', {
    p_order_id: order.id,
    p_from: order.status,
    p_to: to,
  })
  if (error) throw new Error(error.message)
}
