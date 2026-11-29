import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

// Temporary: dump the raw menu JSON to confirm the query shape
// before building real UI on top of it.
function App() {
  const [menu, setMenu] = useState<unknown>(null)

  useEffect(() => {
    supabase
      .from('products')
      .select(
        'id, name, base_price_cents, available, product_option_groups(option_groups(id, name, min_select, max_select, options(id, name, price_cents, available)))',
      )
      .order('sort_order')
      .then(({ data, error }) => setMenu(error ?? data))
  }, [])

  return <pre>{JSON.stringify(menu, null, 2)}</pre>
}

export default App
