import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { formatCents } from '../lib/cart'
import type { Order } from '../lib/order'
import {
  listActiveOrders,
  nextStep,
  setOrderStatus,
  signIn,
  signOut,
  statusLabel,
  type ActiveStatus,
} from '../lib/host'

const POLL_MS = 5000

export function HostPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="muted">Loading…</p>
  if (!session) return <HostLogin />
  return <HostOrders />
}

function HostLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signIn(username, password)
    } catch (err) {
      setError((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <form className="cart" onSubmit={submit}>
      <h2>Host sign in</h2>
      <label className="cart__field">
        Username
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </label>
      <label className="cart__field">
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" className="primary primary--wide" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

function HostOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setOrders(await listActiveOrders())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => {
      if (!document.hidden) refresh()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [refresh])

  const move = async (order: Order, to: Order['status']) => {
    if (to === 'cancelled' && !window.confirm(`Cancel order #${order.order_number}?`)) {
      return
    }
    setBusyId(order.id)
    try {
      await setOrderStatus(order, to)
    } catch (e) {
      window.alert((e as Error).message)
    }
    await refresh()
    setBusyId(null)
  }

  return (
    <>
      <header className="masthead host__header">
        <h1>Orders</h1>
        <button type="button" className="link" onClick={signOut}>
          Sign out
        </button>
      </header>

      {error === 'Not a host' ? (
        <p className="error">This account isn't set up as a host.</p>
      ) : (
        error && <p className="error">Couldn't load orders: {error}</p>
      )}
      {!orders && !error && <p className="muted">Loading orders…</p>}
      {orders?.length === 0 && <p className="muted">No open orders.</p>}

      <ul className="menu">
        {orders?.map((o) => {
          const status = o.status as ActiveStatus
          const step = nextStep[status]
          const busy = busyId === o.id
          return (
            <li key={o.id} className={`drink host__order host__order--${status}`}>
              <div className="host__top">
                <span className="host__number">#{o.order_number}</span>
                <span className="host__name">{o.customer_name}</span>
                <span className="host__status">{statusLabel[status]}</span>
              </div>
              <ul className="host__items">
                {o.items.map((i, idx) => (
                  <li key={idx}>
                    <strong>{i.quantity}x</strong> {i.product_name}
                    {i.options.length > 0 && (
                      <span className="cart__options">
                        {' '}
                        · {i.options.map((opt) => opt.name).join(', ')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <div className="drink__actions">
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() => move(o, step.to)}
                >
                  {step.label}
                  {status === 'awaiting_payment' && ` · ${formatCents(o.total_cents)}`}
                </button>
                {status === 'awaiting_payment' && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    onClick={() => move(o, 'cancelled')}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
