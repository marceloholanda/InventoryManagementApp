grant update (observation) on table public.inventory_movements to authenticated;

create policy movements_update_observation_own
on public.inventory_movements for update
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = owner_id);
