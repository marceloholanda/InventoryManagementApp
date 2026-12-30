create table public.inventory_activity_check (
  id boolean primary key default true check (id)
);
alter table public.inventory_activity_check enable row level security;
revoke all on public.inventory_activity_check from public, anon, authenticated;
grant select on public.inventory_activity_check to anon;
create policy activity_check_read on public.inventory_activity_check for select to anon using (true);
insert into public.inventory_activity_check (id) values (true);
