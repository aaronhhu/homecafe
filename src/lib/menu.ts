import type { QueryData } from '@supabase/supabase-js'
import { supabase } from './supabase'

// A function, not a constant: each call builds a fresh query.
// Supabase follows the foreign keys, so the whole menu comes back
// as one nested tree: product -> option groups -> options.
export const menuQuery = () =>
  supabase
    .from('products')
    .select(
      'id, name, base_price_cents, available, product_option_groups(option_groups(id, name, min_select, max_select, options(id, name, price_cents, available)))',
    )
    .order('sort_order')

// Types derived from the query itself, so they can't drift from it.
export type Product = QueryData<ReturnType<typeof menuQuery>>[number]
export type OptionGroup =
  Product['product_option_groups'][number]['option_groups']
export type Option = OptionGroup['options'][number]

// Postgres doesn't promise row order for nested results, so sort by id
// (milk was seeded first, so it shows first).
export const groupsFor = (product: Product): OptionGroup[] =>
  product.product_option_groups
    .map((pog) => ({
      ...pog.option_groups,
      options: [...pog.option_groups.options].sort((a, b) => a.id - b.id),
    }))
    .sort((a, b) => a.id - b.id)
