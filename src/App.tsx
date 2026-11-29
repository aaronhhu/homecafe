import { useEffect, useState } from 'react'
import { menuQuery, type Product } from './lib/menu'
import { MAX_QUANTITY, type CartLine } from './lib/cart'
import { DrinkCard } from './components/DrinkCard'
import { Cart, type PlacedOrder } from './components/Cart'
import { Confirmation } from './components/Confirmation'

function App() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [cart, setCart] = useState<CartLine[]>([])
  const [order, setOrder] = useState<PlacedOrder | null>(null)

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

  if (order) {
    return (
      <main className="page">
        <Confirmation
          order={order}
          lines={cart}
          onNewOrder={() => {
            setOrder(null)
            setCart([])
          }}
        />
      </main>
    )
  }

  return (
    <main className="page">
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

      <Cart lines={cart} onChangeQuantity={changeQuantity} onPlaced={setOrder} />
    </main>
  )
}

export default App
