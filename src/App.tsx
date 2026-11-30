import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import { menuQuery, type Product } from './lib/menu'
import { MAX_QUANTITY, type CartLine } from './lib/cart'
import { DrinkCard } from './components/DrinkCard'
import { Cart, type PlacedOrder } from './components/Cart'
import { OrderPage } from './components/OrderPage'
import { cancelOrder, toCartLines, type Order } from './lib/order'

function App() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [cart, setCart] = useState<CartLine[]>([])
  const [name, setName] = useState('')
  // The latest unpaid order from this tab. If the customer comes back to the
  // menu (via "Change this order" or the back gesture) and orders again, the
  // new order replaces this one instead of leaving a duplicate behind.
  const [pendingOrder, setPendingOrder] = useState<PlacedOrder | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    menuQuery().then(({ data, error }) => {
      if (error) setLoadError(error.message)
      else setProducts(data)
    })
  }, [])

  const addLine = (line: CartLine) =>
    setCart((prev) => {
      const existing = prev.find((l) => l.key === line.key)
      if (!existing) return [...prev, line]
      return prev.map((l) =>
        l.key === line.key
          ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) }
          : l,
      )
    })

  // Quantity 0 removes the line.
  const changeQuantity = (key: string, quantity: number) =>
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, quantity } : l)),
    )

  // The cart is kept (not cleared) so the back gesture returns to it.
  const placed = (order: PlacedOrder) => {
    if (pendingOrder) {
      // Cancel only after the new order succeeded, so a failed order never
      // leaves the customer with nothing. If the cancel fails (say the host
      // already marked the old one paid), the old order is left as it is.
      cancelOrder(pendingOrder.id).catch(() => {})
    }
    setPendingOrder(order)
    navigate(`/order/${order.id}`)
  }

  // Refill the cart from the saved order, so this works after a refresh too.
  const editOrder = (order: Order) => {
    setCart(toCartLines(order))
    setName(order.customer_name)
    setPendingOrder({
      id: order.id,
      order_number: order.order_number,
      total_cents: order.total_cents,
    })
    navigate('/')
  }

  const newOrder = () => {
    setCart([])
    setPendingOrder(null)
    navigate('/')
  }

  const menu = (
    <>
      <header className="masthead">
        <h1>Home Cafe</h1>
        <p>Tap a drink to customize it.</p>
      </header>

      {loadError && <p className="error">Couldn't load the menu: {loadError}</p>}
      {!products && !loadError && <p className="muted">Loading menu…</p>}

      {products && (
        <ul className="menu">
          {products.map((p) => (
            <DrinkCard key={p.id} product={p} onAdd={addLine} />
          ))}
        </ul>
      )}

      <Cart
        lines={cart}
        name={name}
        onNameChange={setName}
        replacing={pendingOrder}
        onChangeQuantity={changeQuantity}
        onPlaced={placed}
      />
    </>
  )

  return (
    <main className="page">
      <Routes>
        <Route path="/" element={menu} />
        <Route
          path="/order/:id"
          element={<OrderPage onEdit={editOrder} onNewOrder={newOrder} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default App
