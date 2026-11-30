-- Let a customer reload their own order and cancel it before paying.
--
-- Customers can't SELECT from orders (no policy), and we don't want to add
-- one: it would let anyone list every order and customer name. Instead these
-- functions run as their owner (security definer) and only ever touch the one
-- order whose id is passed in. The id is a random uuid that only the customer
-- who placed the order has (it's in their URL), so it acts like a ticket.

-- Returns the order with its items, or null if the id doesn't exist.
-- Options are ordered by group then id, the same order the menu shows them,
-- so the Venmo note reads the same before and after a refresh.
create or replace function public.get_order(p_order_id uuid)
  returns jsonb
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select jsonb_build_object(
    'id',            o.id,
    'order_number',  o.order_number,
    'customer_name', o.customer_name,
    'status',        o.status,
    'total_cents',   o.total_cents,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_id',       i.product_id,
        'product_name',     i.product_name,
        'quantity',         i.quantity,
        'unit_price_cents', i.unit_price_cents,
        'options', coalesce((
          select jsonb_agg(
            jsonb_build_object('id', io.option_id, 'name', io.option_name)
            order by opt.group_id, io.option_id)
          from public.order_item_options io
          join public.options opt on opt.id = io.option_id
          where io.order_item_id = i.id
        ), '[]'::jsonb)
      ) order by i.id)
      from public.order_items i
      where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_order_id;
$$;

-- Cancels an order only while it's still awaiting payment. Once the host
-- marks it paid, the customer can't cancel it from their phone.
create or replace function public.cancel_order(p_order_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  update public.orders
  set status = 'cancelled'
  where id = p_order_id
    and status = 'awaiting_payment';

  if not found then
    raise exception 'This order can''t be cancelled anymore';
  end if;
end;
$$;

-- New functions are executable by PUBLIC by default. Make access explicit,
-- same as create_order.
revoke execute on function public.get_order(uuid) from public;
revoke execute on function public.cancel_order(uuid) from public;
grant execute on function public.get_order(uuid) to anon, authenticated;
grant execute on function public.cancel_order(uuid) to anon, authenticated;
