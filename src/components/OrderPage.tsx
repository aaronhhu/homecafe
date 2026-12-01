import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchOrder, type Order } from '../lib/order'
import { supabase } from '../lib/supabase'
import { forgetOrder, isFinished, saveOrder } from '../lib/savedOrders'
import { Confirmation } from './Confirmation'

type Props = {
  onEdit: (order: Order) => void
  onNewOrder: () => void
}

const remember = (id: string, order: Order | null) => {
  if (!order || isFinished(order.status)) forgetOrder(id)
  else saveOrder(order)
}

export function OrderPage({ onEdit, onNewOrder }: Props) {
  const { id } = useParams()
  const [order, setOrder] = useState<Order | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    if (!id) return
    let current = true

    const refresh = () =>
      fetchOrder(id)
        .then((o) => {
          if (!current) return
          remember(id, o)
          setOrder(o)
          setLoadError(null)
        })
        .catch((e: Error) => current && setLoadError(e.message))

    refresh()

    const channel = supabase
      .channel(`order:${id}`)
      .on('broadcast', { event: 'status' }, refresh)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') refresh()
      })

    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      current = false
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [id])

  if (loadError && !order) {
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
