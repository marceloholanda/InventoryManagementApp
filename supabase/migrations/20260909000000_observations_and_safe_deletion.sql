-- Observations are part of the audit trail; deletion is expressed as a reversal,
-- so inventory quantities always remain reproducible.
alter table public.inventory_movements add column observation text;

alter table public.products add column archived_at timestamptz;

create or replace function public.create_product_with_initial_stock(
  p_description text, p_quantity integer, p_happened_on date, p_responsible text,
  p_invoice_number text default null, p_low_stock_limit integer default 10,
  p_observation text default null
)
returns public.inventory_movements language plpgsql security definer set search_path = '' as $$
declare v_owner_id uuid := auth.uid(); v_product public.products; v_movement public.inventory_movements;
begin
  if v_owner_id is null then raise exception 'Autenticação obrigatória.'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'A quantidade deve ser maior que zero.'; end if;
  if btrim(coalesce(p_description, '')) = '' or btrim(coalesce(p_responsible, '')) = '' then raise exception 'Descrição e responsável são obrigatórios.'; end if;
  if coalesce(p_low_stock_limit, 0) < 1 then raise exception 'O limite de estoque baixo deve ser maior que zero.'; end if;
  insert into public.products (owner_id, description, invoice_number, quantity, low_stock_limit, responsible, first_entry_date)
  values (v_owner_id, btrim(p_description), nullif(btrim(p_invoice_number), ''), p_quantity, p_low_stock_limit, btrim(p_responsible), p_happened_on) returning * into v_product;
  insert into public.inventory_movements (owner_id, product_id, movement_type, quantity, delta, happened_on, description_snapshot, invoice_number, responsible, observation)
  values (v_owner_id, v_product.id, 'entrada', p_quantity, p_quantity, p_happened_on, v_product.description, nullif(btrim(p_invoice_number), ''), btrim(p_responsible), nullif(btrim(p_observation), '')) returning * into v_movement;
  return v_movement;
end; $$;

create or replace function public.register_inventory_movement(
  p_product_id uuid, p_movement_type text, p_quantity integer, p_happened_on date,
  p_responsible text, p_invoice_number text default null, p_observation text default null
)
returns public.inventory_movements language plpgsql security definer set search_path = '' as $$
declare v_owner_id uuid := auth.uid(); v_product public.products; v_delta integer; v_new_quantity integer; v_movement public.inventory_movements;
begin
  if v_owner_id is null then raise exception 'Autenticação obrigatória.'; end if;
  if p_movement_type not in ('entrada', 'saida') then raise exception 'Tipo de movimentação inválido.'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'A quantidade deve ser maior que zero.'; end if;
  if btrim(coalesce(p_responsible, '')) = '' then raise exception 'O responsável é obrigatório.'; end if;
  select * into v_product from public.products where id = p_product_id and owner_id = v_owner_id and archived_at is null for update;
  if not found then raise exception 'Produto não encontrado.'; end if;
  v_delta := case when p_movement_type = 'entrada' then p_quantity else -p_quantity end;
  v_new_quantity := v_product.quantity + v_delta;
  if v_new_quantity < 0 then raise exception 'Estoque insuficiente. Disponível: %.', v_product.quantity; end if;
  update public.products set quantity = v_new_quantity, invoice_number = case when p_movement_type = 'entrada' and nullif(btrim(p_invoice_number), '') is not null then btrim(p_invoice_number) else invoice_number end, responsible = case when p_movement_type = 'entrada' then btrim(p_responsible) else responsible end, first_entry_date = case when p_movement_type = 'entrada' then least(coalesce(first_entry_date, p_happened_on), p_happened_on) else first_entry_date end where id = v_product.id;
  insert into public.inventory_movements (owner_id, product_id, movement_type, quantity, delta, happened_on, description_snapshot, invoice_number, responsible, observation)
  values (v_owner_id, v_product.id, p_movement_type, p_quantity, v_delta, p_happened_on, v_product.description, nullif(btrim(p_invoice_number), ''), btrim(p_responsible), nullif(btrim(p_observation), '')) returning * into v_movement;
  return v_movement;
end; $$;

create function public.cancel_inventory_movement(p_movement_id uuid, p_reason text, p_responsible text)
returns public.inventory_movements language plpgsql security definer set search_path = '' as $$
declare v_owner_id uuid := auth.uid(); v_original public.inventory_movements; v_product public.products; v_reversal public.inventory_movements; v_quantity integer;
begin
  if v_owner_id is null then raise exception 'Autenticação obrigatória.'; end if;
  if btrim(coalesce(p_reason, '')) = '' or btrim(coalesce(p_responsible, '')) = '' then raise exception 'Motivo e responsável são obrigatórios.'; end if;
  select * into v_original from public.inventory_movements where id = p_movement_id and owner_id = v_owner_id for update;
  if not found or v_original.movement_type = 'estorno' or v_original.corrected_at is not null then raise exception 'Esta movimentação não pode ser excluída.'; end if;
  select * into v_product from public.products where id = v_original.product_id and owner_id = v_owner_id for update;
  v_quantity := v_product.quantity - v_original.delta;
  if v_quantity < 0 then raise exception 'A exclusão deixaria o estoque negativo.'; end if;
  insert into public.inventory_movements (owner_id, product_id, movement_type, quantity, delta, happened_on, description_snapshot, invoice_number, responsible, reason, related_movement_id)
  values (v_owner_id, v_product.id, 'estorno', v_original.quantity, -v_original.delta, current_date, v_product.description, v_original.invoice_number, btrim(p_responsible), btrim(p_reason), v_original.id) returning * into v_reversal;
  update public.inventory_movements set corrected_at = now() where id = v_original.id;
  update public.products set quantity = v_quantity where id = v_product.id;
  return v_reversal;
end; $$;

create function public.archive_inventory_product(p_product_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Autenticação obrigatória.'; end if;
  update public.products set archived_at = now() where id = p_product_id and owner_id = auth.uid();
  if not found then raise exception 'Produto não encontrado.'; end if;
end; $$;

revoke all on function public.create_product_with_initial_stock(text, integer, date, text, text, integer, text) from public, anon;

revoke all on function public.register_inventory_movement(uuid, text, integer, date, text, text, text) from public, anon;

revoke all on function public.cancel_inventory_movement(uuid, text, text) from public, anon;

revoke all on function public.archive_inventory_product(uuid) from public, anon;

grant execute on function public.create_product_with_initial_stock(text, integer, date, text, text, integer, text) to authenticated;

grant execute on function public.register_inventory_movement(uuid, text, integer, date, text, text, text) to authenticated;

grant execute on function public.cancel_inventory_movement(uuid, text, text) to authenticated;

grant execute on function public.archive_inventory_product(uuid) to authenticated;
