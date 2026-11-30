insert into option_groups (name, min_select, max_select) values ('tea', 1, 1);

insert into options (group_id, name, price_cents)
select g.id, v.name, 0
from (values ('Red oolong'), ('Jasmine'), ('Chrysanthemum')) as v(name)
cross join option_groups g
where g.name = 'tea';

delete from product_option_groups pog
using products p, option_groups g
where pog.product_id = p.id and pog.group_id = g.id
  and p.name = 'Tofu tea' and g.name = 'milk';

insert into product_option_groups (product_id, group_id)
select p.id, g.id
from products p
cross join option_groups g
where p.name = 'Tofu tea' and g.name = 'tea';
