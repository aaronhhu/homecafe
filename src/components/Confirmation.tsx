import { formatCents, type CartLine } from '../lib/cart'
import { toCartLines, type Order, type OrderStatus } from '../lib/order'

type Props = {
  order: Order
  onEdit: () => void
  onNewOrder: () => void
}

const statusText: Record<Exclude<OrderStatus, 'awaiting_payment' | 'cancelled'>, string> = {
  paid: 'Paid. Thanks! Your drink is up next.',
  preparing: 'Your drink is being made.',
  ready: 'Your drink is ready!',
  picked_up: 'Picked up. Enjoy!',
}

const venmoUser = import.meta.env.VITE_VENMO_USERNAME

const noteLabel = (l: CartLine) => {
  if (l.product_name.startsWith('Build your own')) {
    return l.option_names.length > 0
      ? `${l.product_name} (${l.option_names.join(', ')})`
      : l.product_name
  }
  if (l.product_name === 'Tofu tea' && l.option_names.length > 0) {
    return `${l.product_name} (${l.option_names.join(', ').toLowerCase()})`
  }
  if (l.option_names.includes('Soy milk')) return `${l.product_name} (soy milk)`
  return l.product_name
}

const venmoNote = (orderNumber: number, lines: CartLine[]) => {
  const counts = new Map<string, number>()
  for (const l of lines) {
    const label = noteLabel(l)
    counts.set(label, (counts.get(label) ?? 0) + l.quantity)
  }
  const items = [...counts].map(([name, qty]) => `${qty}x ${name}`)
  return `Order ${orderNumber}: ${items.join(', ')}`
}

const venmoParams = (order: Order, lines: CartLine[]) => {
  const amount = (order.total_cents / 100).toFixed(2)
  const note = encodeURIComponent(venmoNote(order.order_number, lines))
  return `txn=pay&amount=${amount}&note=${note}`
}

const venmoAppLink = (order: Order, lines: CartLine[]) =>
  `venmo://paycharge?recipients=${encodeURIComponent(venmoUser ?? '')}&${venmoParams(order, lines)}`

const venmoWebLink = (order: Order, lines: CartLine[]) =>
  `https://venmo.com/${encodeURIComponent(venmoUser ?? '')}?${venmoParams(order, lines)}`

const openVenmo = (order: Order, lines: CartLine[]) => {
  window.location.href = venmoAppLink(order, lines)
  setTimeout(() => {
    if (!document.hidden) window.location.href = venmoWebLink(order, lines)
  }, 1500)
}

export function Confirmation({ order, onEdit, onNewOrder }: Props) {
  if (order.status === 'cancelled') {
    return (
      <section className="confirmation">
        <p className="confirmation__label">Order #{order.order_number}</p>
        <p className="confirmation__hint">This order was cancelled.</p>
        <button type="button" className="link" onClick={onNewOrder}>
          Back to the menu
        </button>
      </section>
    )
  }

  const lines = toCartLines(order)
  const awaitingPayment = order.status === 'awaiting_payment'

  return (
    <section className="confirmation">
      <p className="confirmation__label">Order number</p>
      <p className="confirmation__number">#{order.order_number}</p>
      <p className="confirmation__total">
        Total {formatCents(order.total_cents)}
      </p>

      {order.status !== 'awaiting_payment' ? (
        <p className="confirmation__hint">{statusText[order.status]}</p>
      ) : venmoUser ? (
        <button
          type="button"
          className="primary primary--wide venmo"
          onClick={() => openVenmo(order, lines)}
        >
          Pay {formatCents(order.total_cents)} with Venmo
        </button>
      ) : (
        <p className="error">Venmo isn't set up yet. Ask the host how to pay.</p>
      )}

      {awaitingPayment && (
        <p className="confirmation__hint">
          Your drink gets made once the host sees your payment.
        </p>
      )}

      <div className="confirmation__actions">
        {awaitingPayment && (
          <button type="button" className="link" onClick={onEdit}>
            Change this order
          </button>
        )}
        <button type="button" className="link" onClick={onNewOrder}>
          Start another order
        </button>
      </div>
    </section>
  )
}
