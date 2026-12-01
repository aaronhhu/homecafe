create or replace function public.broadcast_order_status()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('status', new.status),
    'status',
    'order:' || new.id::text,
    false
  );
  return null;
end;
$$;

revoke execute on function public.broadcast_order_status() from public;

create trigger orders_broadcast_status
  after update of status on public.orders
  for each row
  when (old.status is distinct from new.status)
  execute function public.broadcast_order_status();
