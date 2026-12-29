-- The signatures with observation supersede the earlier overloads.
-- Calls that omit the new arguments still use the same defaults.
drop function public.create_product_with_initial_stock(text, integer, date, text, text, integer);
drop function public.register_inventory_movement(uuid, text, integer, date, text, text);
drop function private.create_product_with_initial_stock(text, integer, date, text, text, integer);
drop function private.register_inventory_movement(uuid, text, integer, date, text, text);

alter function public.create_product_with_initial_stock(text, integer, date, text, text, integer, text) set schema private;
alter function public.register_inventory_movement(uuid, text, integer, date, text, text, text) set schema private;
alter function public.archive_inventory_product(uuid) set schema private;
alter function public.cancel_inventory_movement(uuid, text, text) set schema private;
alter function private.cancel_inventory_movement(uuid, text, text) set timezone to 'America/Fortaleza';
alter function private.correct_inventory_movement(uuid, integer, text, text) set timezone to 'America/Fortaleza';

create function public.create_product_with_initial_stock(
  p_description text, p_quantity integer, p_happened_on date, p_responsible text,
  p_invoice_number text default null, p_low_stock_limit integer default 10,
  p_observation text default null
) returns public.inventory_movements language sql security invoker set search_path = ''
as $$ select private.create_product_with_initial_stock($1,$2,$3,$4,$5,$6,$7) $$;

create function public.register_inventory_movement(
  p_product_id uuid, p_movement_type text, p_quantity integer, p_happened_on date,
  p_responsible text, p_invoice_number text default null, p_observation text default null
) returns public.inventory_movements language sql security invoker set search_path = ''
as $$ select private.register_inventory_movement($1,$2,$3,$4,$5,$6,$7) $$;

create function public.archive_inventory_product(p_product_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.archive_inventory_product($1) $$;

create function public.cancel_inventory_movement(p_movement_id uuid, p_reason text, p_responsible text)
returns public.inventory_movements language sql security invoker set search_path = ''
as $$ select private.cancel_inventory_movement($1,$2,$3) $$;

create function private.restore_inventory_product(p_product_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Autenticação obrigatória.'; end if;
  update public.products set archived_at = null
    where id = p_product_id and owner_id = auth.uid() and archived_at is not null;
  if not found then raise exception 'Produto arquivado não encontrado.'; end if;
end;
$$;
create function public.restore_inventory_product(p_product_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.restore_inventory_product($1) $$;

do $$
declare fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public','private') and p.proname in (
      'create_product_with_initial_stock','register_inventory_movement',
      'archive_inventory_product','restore_inventory_product',
      'cancel_inventory_movement','correct_inventory_movement'
    )
  loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
create index inventory_movements_related_idx on public.inventory_movements (related_movement_id);
create index inventory_movements_recent_idx on public.inventory_movements (owner_id, created_at desc, id desc);
notify pgrst, 'reload schema';
