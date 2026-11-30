import { useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { cartTotal, formatCents, MAX_QUANTITY, type CartLine } from '../lib/cart'

export type PlacedOrder = {
  id: string
  order_number: number
  total_cents: number
}

type Props = {
  lines: CartLine[]
  // Lives in App so it can be refilled when the customer changes an order.
  name: string
  onNameChange: (name: string) => void
  // The unpaid order this cart will replace, if the customer came back to change it.
  replacing: PlacedOrder | null
  onChangeQuantity: (key: string, quantity: number) => void
  onPlaced: (order: PlacedOrder) => void
}

export function Cart({
  lines,
  name,
  onNameChange,
  replacing,
  onChangeQuantity,
  onPlaced,
}: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (lines.length === 0) return null

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    // Send only ids and quantities. Prices come from the database,
    // so a tampered request can't change what the customer pays.
    const { data, error } = await supabase.rpc('create_order', {
      p_customer_name: name,
      p_items: lines.map((l) => ({
        product_id: l.product_id,
        quantity: l.quantity,
        option_ids: l.option_ids,
      })),
    })

    setSubmitting(false)
    if (error) {
      // create_order's `raise exception` text arrives here, e.g.
      // "Option 5 is not available for this drink".
      setError(error.message)
      return
    }
    onPlaced(data as PlacedOrder)
  }

  return (
    <form className="cart" onSubmit={placeOrder}>
      <h2>Your order</h2>
      <ul className="cart__lines">
        {lines.map((l) => (
          <li key={l.key} className="cart__line">
            <div>
              <div className="cart__name">{l.product_name}</div>
              {l.option_names.length > 0 && (
                <div className="cart__options">{l.option_names.join(', ')}</div>
              )}
            </div>
            <div className="stepper stepper--small">
              <button
                type="button"
                onClick={() => onChangeQuantity(l.key, l.quantity - 1)}
                aria-label={`Remove one ${l.product_name}`}
              >
                −
              </button>
              <span>{l.quantity}</span>
              <button
                type="button"
                disabled={l.quantity >= MAX_QUANTITY}
                onClick={() => onChangeQuantity(l.key, l.quantity + 1)}
                aria-label={`Add one ${l.product_name}`}
              >
                +
              </button>
            </div>
            <div className="cart__price">
              {formatCents(l.unit_price_cents * l.quantity)}
            </div>
          </li>
        ))}
      </ul>

      <div className="cart__total">
        <span>Total</span>
        <span>{formatCents(cartTotal(lines))}</span>
      </div>

      <label className="cart__field">
        <span>Name for the order</span>
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          maxLength={40}
          required
          autoComplete="given-name"
        />
      </label>

      {replacing && (
        <p className="notice">
          Changing order #{replacing.order_number}. Updating replaces it, so
          only pay for the new one.{' '}
          <Link to={`/order/${replacing.id}`} className="link">
            Keep the original
          </Link>
        </p>
      )}

      {error && <p className="error">{error}</p>}

      <button
        type="submit"
        className="primary primary--wide"
        disabled={submitting || name.trim() === ''}
      >
        {submitting
          ? 'Placing order…'
          : replacing
            ? 'Update order'
            : 'Place order'}
      </button>
    </form>
  )
}
