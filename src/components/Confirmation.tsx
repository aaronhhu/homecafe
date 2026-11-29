import { formatCents, type CartLine } from '../lib/cart'
import type { PlacedOrder } from './Cart'

type Props = {
  order: PlacedOrder
  lines: CartLine[]
  onNewOrder: () => void
}

const venmoUser = import.meta.env.VITE_VENMO_USERNAME

// What a line is called in the Venmo note:
// - Build your own: every option they picked, "Build your own matcha (Soy milk, Cream top)"
// - Any other drink with soy: "Tofu tea (soy milk)"
// - Any other drink with whole milk (the default): just the name
const noteLabel = (l: CartLine) => {
  if (l.product_name.startsWith('Build your own')) {
    return l.option_names.length > 0
      ? `${l.product_name} (${l.option_names.join(', ')})`
      : l.product_name
  }
  if (l.option_names.includes('Soy milk')) return `${l.product_name} (soy milk)`
  return l.product_name
}

// "Order 12: 2x Tofu tea, 1x Tofu tea (soy milk)"
// Lines are grouped by label, so identical drinks still collapse into "2x".
const venmoNote = (orderNumber: number, lines: CartLine[]) => {
  const counts = new Map<string, number>()
  for (const l of lines) {
    const label = noteLabel(l)
    counts.set(label, (counts.get(label) ?? 0) + l.quantity)
  }
  const items = [...counts].map(([name, qty]) => `${qty}x ${name}`)
  return `Order ${orderNumber}: ${items.join(', ')}`
}

// Two links to the same payment. The note is %20-encoded in both, but
// Venmo's web page re-encodes spaces as "+" when it hands off to the app,
// so the app deep link (venmo://) is tried first and the web link is the
// fallback for phones without the app.
const venmoParams = (order: PlacedOrder, lines: CartLine[]) => {
  const amount = (order.total_cents / 100).toFixed(2)
  const note = encodeURIComponent(venmoNote(order.order_number, lines))
  return `txn=pay&amount=${amount}&note=${note}`
}

const venmoAppLink = (order: PlacedOrder, lines: CartLine[]) =>
  `venmo://paycharge?recipients=${encodeURIComponent(venmoUser ?? '')}&${venmoParams(order, lines)}`

const venmoWebLink = (order: PlacedOrder, lines: CartLine[]) =>
  `https://venmo.com/${encodeURIComponent(venmoUser ?? '')}?${venmoParams(order, lines)}`

// If the app opened, the page goes to the background (document.hidden).
// If it's still visible after 1.5s, the app isn't installed: use the web link.
const openVenmo = (order: PlacedOrder, lines: CartLine[]) => {
  window.location.href = venmoAppLink(order, lines)
  setTimeout(() => {
    if (!document.hidden) window.location.href = venmoWebLink(order, lines)
  }, 1500)
}

export function Confirmation({ order, lines, onNewOrder }: Props) {
  return (
    <section className="confirmation">
      <p className="confirmation__label">Order number</p>
      <p className="confirmation__number">#{order.order_number}</p>
      <p className="confirmation__total">
        Total {formatCents(order.total_cents)}
      </p>

      {venmoUser ? (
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

      <p className="confirmation__hint">
        Your drink gets made once the host sees your payment.
      </p>

      <button type="button" className="link" onClick={onNewOrder}>
        Start a new order
      </button>
    </section>
  )
}
