create table public.hosts (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.hosts enable row level security;

revoke all on public.hosts from anon, authenticated;

create or replace function public.is_host()
  returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (select 1 from public.hosts where user_id = auth.uid());
$$;

create or replace function public.list_active_orders()
  returns jsonb
  language plpgsql
  stable
  security definer
  set search_path = ''
as $$
begin
  if not public.is_host() then
    raise exception 'Not a host';
  end if;

  return coalesce((
    select jsonb_agg(public.get_order(o.id) order by o.order_number)
    from public.orders o
    where o.status in ('awaiting_payment', 'paid', 'preparing', 'ready')
  ), '[]'::jsonb);
end;
$$;

create or replace function public.set_order_status(
  p_order_id uuid,
  p_from     text,
  p_to       text
)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  if not public.is_host() then
    raise exception 'Not a host';
  end if;

  if (p_from, p_to) not in (
    ('awaiting_payment', 'paid'),
    ('awaiting_payment', 'cancelled'),
    ('paid', 'preparing'),
    ('preparing', 'ready'),
    ('ready', 'picked_up')
  ) then
    raise exception 'Can''t move an order from % to %', p_from, p_to;
  end if;

  update public.orders
  set status = p_to,
      paid_at = case when p_to = 'paid' then now() else paid_at end
  where id = p_order_id
    and status = p_from;

  if not found then
    raise exception 'This order changed. Refresh and try again.';
  end if;
end;
$$;

revoke execute on function public.is_host() from public;
revoke execute on function public.list_active_orders() from public;
revoke execute on function public.set_order_status(uuid, text, text) from public;
grant execute on function public.is_host() to authenticated;
grant execute on function public.list_active_orders() to authenticated;
grant execute on function public.set_order_status(uuid, text, text) to authenticated;
