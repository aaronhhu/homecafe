import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchOrder, type Order } from '../lib/order'
import { Confirmation } from './Confirmation'

type Props = {
  onEdit: (order: Order) => void
  onNewOrder: () => void
}

export function OrderPage({ onEdit, onNewOrder }: Props) {
  const { id } = useParams()
  const [order, setOrder] = useState<Order | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    if (!id) return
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
