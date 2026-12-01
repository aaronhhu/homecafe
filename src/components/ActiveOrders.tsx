import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { fetchOrder, type Order, type OrderStatus } from '../lib/order'
import { forgetOrder, isFinished, loadSavedOrders } from '../lib/savedOrders'

type Props = {
  excludeId?: string
}

const shortStatus: Record<OrderStatus, string> = {
  awaiting_payment: 'Waiting for payment',
  paid: 'Paid',
  preparing: 'Being made',
  ready: 'Ready to pick up',
  picked_up: 'Picked up',
  cancelled: 'Cancelled',
}

export function ActiveOrders({ excludeId }: Props) {
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => {
    let current = true
    const saved = loadSavedOrders()
    Promise.all(
      saved.map((s) =>
        fetchOrder(s.id)
          .then((o) => {
            if (!o || isFinished(o.status)) {
              forgetOrder(s.id)
              return null
            }
            return o
          })
          .catch(() => null),
      ),
    ).then((results) => {
      if (current) setOrders(results.filter((o): o is Order => o !== null))
    })
    return () => {
      current = false
    }
  }, [])

  const shown = orders.filter((o) => o.id !== excludeId)
  if (shown.length === 0) return null

  return (
    <section className="active-orders" aria-label="Your orders in progress">
      {shown.map((o) => (
        <Link key={o.id} to={`/order/${o.id}`} className="active-order">
          <span className="active-order__label">
            Order #{o.order_number} · {shortStatus[o.status]}
          </span>
          <span className="active-order__view">View</span>
        </Link>
      ))}
    </section>
  )
}
