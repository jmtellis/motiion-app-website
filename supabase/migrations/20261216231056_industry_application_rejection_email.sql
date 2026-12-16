-- Deploy the dispatcher with rejection support first. No historical reviews are sent.
alter table public.industry_approval_deliveries
  drop constraint industry_approval_deliveries_event_kind_check,
  add constraint industry_approval_deliveries_event_kind_check
  check (event_kind in ('approved','needs_information','submitted','rejected'));

create or replace function public.enqueue_industry_approval_delivery() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status in ('approved','needs_information','rejected') and old.status is distinct from new.status then
   insert into public.industry_approval_deliveries(user_id,application_version,event_kind,channel,destination)
   select new.user_id,new.version,new.status,'email',u.email from auth.users u
   where u.id=new.user_id and nullif(u.email,'') is not null
   on conflict do nothing;
   if new.status='approved' then
     insert into public.industry_approval_deliveries(user_id,application_version,event_kind,channel,destination)
     select new.user_id,new.version,'approved','push',d.apns_token from public.device_tokens d
     join public.profiles p on p.user_id=d.user_id
     where d.user_id=new.user_id and coalesce(p.notifications_enabled,true)
     on conflict do nothing;
   end if;
 end if;
 return new;
end;
$$;
revoke all on function public.enqueue_industry_approval_delivery() from public,anon,authenticated;
