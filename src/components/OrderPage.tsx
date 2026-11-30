import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchOrder, type Order } from '../lib/order'
import { Confirmation } from './Confirmation'

type Props = {
  onEdit: (order: Order) => void
  onNewOrder: () => void
}

// /order/:id — the order is loaded from the database by its id, so this page
// survives a refresh, and the phone's back gesture returns to the menu.
export function OrderPage({ onEdit, onNewOrder }: Props) {
  const { id } = useParams()
  // undefined = still loading, null = not found
  const [order, setOrder] = useState<Order | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    // Coming from the bottom of a long menu, start at the top.
    window.scrollTo(0, 0)
    if (!id) return
    // If the id changes before the request finishes, ignore the stale answer.
    let current = true
    fetchOrder(id)
      .then((o) => current && setOrder(o))
      .catch((e: Error) => current && setLoadError(e.message))
    return () => {
      current = false
    }
  }, [id])

  if (loadError) {
    return <p className="error">Couldn't load your order: {loadError}</p>
  }
  if (order === undefined) return <p className="muted">Loading your order…</p>
  if (order === null) {
    return (
      <section className="confirmation">
        <p>We couldn't find that order.</p>
        <Link to="/" className="link">
          Back to the menu
        </Link>
      </section>
    )
  }

  // The page doesn't live-update, so the host may have marked this order paid
  // since it loaded. Check again before editing: editing a paid order would
  // leave the customer with a second order to pay for. If it moved on, show
  // the latest status instead (that hides the "Change this order" button).
  const editIfStillUnpaid = async () => {
    try {
      const latest = await fetchOrder(order.id)
      if (latest?.status === 'awaiting_payment') onEdit(latest)
      else setOrder(latest)
    } catch (e) {
      setLoadError((e as Error).message)
    }
  }

  return (
    <Confirmation
      order={order}
      onEdit={editIfStillUnpaid}
      onNewOrder={onNewOrder}
    />
  )
}
