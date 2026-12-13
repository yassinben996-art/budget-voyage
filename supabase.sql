-- À coller dans Supabase > SQL Editor > Run
create table if not exists public.items(
  trip text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key(trip,id)
);
alter table public.items enable row level security;
revoke all on public.items from anon, authenticated;

create or replace function public.bv_pull(p_trip text, p_since timestamptz default 'epoch')
returns table(id text, data jsonb, updated_at timestamptz, deleted boolean)
language sql security definer set search_path=public as $$
  select i.id,i.data,i.updated_at,i.deleted from public.items i
  where i.trip=p_trip and length(p_trip)>=10 and i.updated_at>p_since order by i.updated_at
$$;

create or replace function public.bv_push(p_trip text, p_rows jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
  if length(p_trip)<10 then raise exception 'code trop court'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into public.items(trip,id,data,updated_at,deleted)
    values(p_trip,r->>'id',r->'data',now(),coalesce((r->>'deleted')::boolean,false))
    on conflict(trip,id) do update set data=excluded.data,updated_at=now(),deleted=excluded.deleted;
  end loop;
end $$;

grant execute on function public.bv_pull(text,timestamptz) to anon;
grant execute on function public.bv_push(text,jsonb) to anon;
