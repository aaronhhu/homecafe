import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import { menuQuery, type Product } from './lib/menu'
import { type CartLine } from './lib/cart'
import { DrinkCard } from './components/DrinkCard'
import { Cart, type PlacedOrder } from './components/Cart'
import { OrderPage } from './components/OrderPage'
import { HostPage } from './components/HostPage'
import { ActiveOrders } from './components/ActiveOrders'
import { cancelOrder, toCartLines, type Order } from './lib/order'
import { forgetOrder, saveOrder } from './lib/savedOrders'

function App() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [cart, setCart] = useState<CartLine[]>([])
  const [name, setName] = useState('')
  const [pendingOrder, setPendingOrder] = useState<PlacedOrder | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    menuQuery().then(({ data, error }) => {
      if (error) setLoadError(error.message)
      else setProducts(data)
    })
  }, [])

  const addLine = (line: CartLine) => setCart([{ ...line, quantity: 1 }])

  const removeLine = () => setCart([])

  const placed = (order: PlacedOrder) => {
    if (pendingOrder) {
      cancelOrder(pendingOrder.id).catch(() => {})
      forgetOrder(pendingOrder.id)
    }
    saveOrder(order)
    setPendingOrder(order)
    navigate(`/order/${order.id}`)
  }

  const editOrder = (order: Order) => {
    setCart(toCartLines(order).slice(0, 1).map((l) => ({ ...l, quantity: 1 })))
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

      <ActiveOrders excludeId={pendingOrder?.id} />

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
        onRemove={removeLine}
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
        <Route path="/host" element={<HostPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default App
