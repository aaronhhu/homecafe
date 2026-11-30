import type { QueryData } from '@supabase/supabase-js'
import { supabase } from './supabase'

export const menuQuery = () =>
  supabase
    .from('products')
    .select(
      'id, name, base_price_cents, available, product_option_groups(option_groups(id, name, min_select, max_select, options(id, name, price_cents, available)))',
    )
    .order('sort_order')

export type Product = QueryData<ReturnType<typeof menuQuery>>[number]
export type OptionGroup =
  Product['product_option_groups'][number]['option_groups']
export type Option = OptionGroup['options'][number]

export const groupsFor = (product: Product): OptionGroup[] =>
  product.product_option_groups
    .map((pog) => ({
      ...pog.option_groups,
      options: [...pog.option_groups.options].sort((a, b) => a.id - b.id),
    }))
    .sort((a, b) => a.id - b.id)
