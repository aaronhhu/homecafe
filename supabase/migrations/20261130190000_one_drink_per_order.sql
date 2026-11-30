CREATE OR REPLACE FUNCTION public.create_order (
  p_customer_name text,
  p_items         jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_order_id uuid;
  v_order_number bigint;
  v_item jsonb;
  v_product_id bigint;
  v_quantity int;
  v_base_price int;
  v_product_name text;
  v_total int := 0;
  v_option_ids bigint[];
  v_option_id bigint;
  v_option_price int;
  v_unit_price int;
  v_order_item_id bigint;
  v_group record;
begin
  if p_customer_name is null or trim(p_customer_name) = '' then
    raise exception 'Name is required';
  end if;

  if char_length(trim(p_customer_name)) > 40 then
    raise exception 'Name must be 40 characters or less';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must have at least one drink';
  end if;

  if jsonb_array_length(p_items) > 1
     or coalesce((p_items->0->>'quantity')::int, 0) <> 1 then
    raise exception 'Orders are limited to one drink';
  end if;

  insert into public.orders (customer_name, total_cents)
  values (trim(p_customer_name), 0)
  returning id, order_number into v_order_id, v_order_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::bigint;
    v_quantity := (v_item->>'quantity')::int;

    select base_price_cents, name into v_base_price, v_product_name
    from public.products
    where id = v_product_id and available;

    if not found then
      raise exception 'Product % is not available', v_product_id;
    end if;

    v_option_ids := array(
      select jsonb_array_elements_text(v_item->'option_ids')::bigint
    );

    if cardinality(v_option_ids) <>
       (select count(distinct x) from unnest(v_option_ids) as x) then
      raise exception 'A drink cannot have the same option twice';
    end if;

    v_unit_price := v_base_price;

    foreach v_option_id in array v_option_ids loop
      select o.price_cents into v_option_price
      from public.options o
      join public.product_option_groups pog
        on pog.group_id = o.group_id
       and pog.product_id = v_product_id
      where o.id = v_option_id and o.available;

      if not found then
        raise exception 'Option % is not available for this drink', v_option_id;
      end if;

      v_unit_price := v_unit_price + v_option_price;
    end loop;

    for v_group in
      select g.name,
             g.min_select,
             g.max_select,
             (select count(*)
              from public.options o
              where o.group_id = g.id
                and o.id = any(v_option_ids)) as picked
      from public.product_option_groups pog
      join public.option_groups g on g.id = pog.group_id
      where pog.product_id = v_product_id
    loop
      if v_group.picked < v_group.min_select then
        raise exception 'Choose a % for %', v_group.name, v_product_name;
      end if;

      if v_group.picked > v_group.max_select then
        raise exception 'Only % % allowed per drink', v_group.max_select, v_group.name;
      end if;
    end loop;

    insert into public.order_items
      (order_id, product_id, product_name, quantity, unit_price_cents)
    values
      (v_order_id, v_product_id, v_product_name, v_quantity, v_unit_price)
    returning id into v_order_item_id;

    insert into public.order_item_options
      (order_item_id, option_id, option_name, price_cents)
    select v_order_item_id, o.id, o.name, o.price_cents
    from public.options o
    where o.id = any(v_option_ids);

    v_total := v_total + v_unit_price * v_quantity;
  end loop;

  update public.orders
  set total_cents = v_total
  where id = v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_total
  );
end;
$function$;
