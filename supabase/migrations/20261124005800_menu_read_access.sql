revoke truncate, trigger, references, maintain
  on public.products, public.option_groups, public.options,
     public.product_option_groups, public.orders,
     public.order_items, public.order_item_options
  from anon, authenticated;

grant select
  on public.products, public.option_groups, public.options,
     public.product_option_groups
  to anon, authenticated;

create policy "menu readable by everyone"
  on public.products for select to anon, authenticated using (true);
create policy "menu readable by everyone"
  on public.option_groups for select to anon, authenticated using (true);
create policy "menu readable by everyone"
  on public.options for select to anon, authenticated using (true);
create policy "menu readable by everyone"
  on public.product_option_groups for select to anon, authenticated using (true);

revoke execute on function public.create_order(text, jsonb) from public;
grant execute on function public.create_order(text, jsonb) to anon, authenticated;
