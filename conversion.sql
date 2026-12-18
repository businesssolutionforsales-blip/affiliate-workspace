create schema affios_v6;
revoke all on schema affios_v6 from public, anon, authenticated;
create table affios_v6.pages(
 id uuid primary key, owner_hash bytea not null, config jsonb not null,
 rev integer not null default 1, live boolean not null default true,
 created timestamptz default now(),updated timestamptz default now(),
 check (octet_length(config::text)<=100000)
);
create index on affios_v6.pages(created);
create table affios_v6.sessions(
 page uuid not null references affios_v6.pages(id) on delete cascade,
 sid uuid not null, variant uuid not null, rev integer not null,
 created timestamptz not null default now(), country text,device text,source text,
 outbound boolean not null default false,
 primary key(page,sid)
);
create index on affios_v6.sessions(page,created);
alter table affios_v6.pages enable row level security;
alter table affios_v6.sessions enable row level security;
revoke all on all tables in schema affios_v6 from public,anon,authenticated;
create function public.affios_v6(payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 pid uuid:=(payload->>'id')::uuid;
 act text:=payload->>'op';
 secret text:=payload->>'secret';
 hashed bytea:=sha256(convert_to(secret,'UTF8'));
 pgrow affios_v6.pages%rowtype;
 data jsonb:=payload->'config';
 visitor uuid;
 chosen uuid;
 result jsonb;
begin
 if pid is null then raise exception 'invalid id'; end if;
 if act='save' then
  if secret is null or secret !~ '^[0-9a-f]{64}$' or jsonb_typeof(data->'variants') is distinct from 'array' or jsonb_array_length(data->'variants') not between 1 and 8 or octet_length(data::text)>100000 then raise exception 'bad config'; end if;
  if coalesce((payload->>'rev')::int,0)=0 then
    if (select count(*) from affios_v6.pages where created>now()-interval '1 hour')>=120 then raise exception 'capacity'; end if;
    insert into affios_v6.pages(id,owner_hash,config) values(pid,hashed,data) returning * into pgrow;
  else
    update affios_v6.pages set config=data,live=true,rev=rev+1,updated=now()
      where id=pid and owner_hash=hashed and rev=(payload->>'rev')::int returning * into pgrow;
    if not found then raise exception 'conflict'; end if;
  end if;
  return jsonb_build_object('rev',pgrow.rev,'live',true);
 end if;
 select * into pgrow from affios_v6.pages where id=pid;
 if not found then raise exception 'missing'; end if;
 if act in ('stats','pause') then
  if hashed is distinct from pgrow.owner_hash then raise exception 'denied';end if;
  if act='pause' then
   update affios_v6.pages set live=false,updated=now() where id=pid and owner_hash=hashed;
   return jsonb_build_object('rev',pgrow.rev,'live',false);
  end if;
  select coalesce(jsonb_agg(to_jsonb(a)),'[]'::jsonb) into result from (
    select (created at time zone 'UTC')::date as date,extract(hour from created at time zone 'UTC')::int as hour,variant,rev,country,device,source,count(*) as visits,count(*) filter(where outbound) as outs
    from affios_v6.sessions where page=pid and created>=now()-interval '90 days'
    group by 1,2,3,4,5,6,7 order by 1 desc,2 desc limit 10001
  ) a;
  return jsonb_build_object('events',result,'rev',pgrow.rev,'live',pgrow.live);
 end if;
 if not pgrow.live then raise exception 'paused'; end if;
 if act='read' then return jsonb_build_object('config',pgrow.config,'rev',pgrow.rev);end if;
 visitor:=(payload->>'sid')::uuid;
 chosen:=(payload->>'variant')::uuid;
 if visitor is null or chosen is null or pgrow.rev is distinct from (payload->>'rev')::integer or not exists(select 1 from jsonb_array_elements(pgrow.config->'variants') a where a->>'id'=chosen::text) then raise exception 'invalid'; end if;
 if act in ('visit','out') then
   if random()<0.02 then delete from affios_v6.sessions where page=pid and created<now()-interval '90 days'; end if;
   insert into affios_v6.sessions as s(page,sid,variant,rev,country,device,source,outbound)
    values(pid,visitor,chosen,pgrow.rev,left(payload->>'country',2),left(payload->>'device',12),left(payload->>'source',80),act='out')
    on conflict(page,sid) do update set outbound=s.outbound or excluded.outbound where s.variant=excluded.variant and s.rev=excluded.rev;
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'unknown action';
end $fn$;
revoke all on function public.affios_v6(jsonb) from public,authenticated;
grant execute on function public.affios_v6(jsonb) to anon;
