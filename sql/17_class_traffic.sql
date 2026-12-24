-- 12A5 v1.3. Run once after v1.1. All dates use Vietnam time.
create table alumni_private.traffic_totals (
 day date not null, kind text not null, label text not null, hits bigint not null default 1,
 primary key(day,kind,label));
create index traffic_by_kind on alumni_private.traffic_totals(kind,day);
create table alumni_private.traffic_presence(
 token uuid primary key, seen timestamptz not null, last_hit timestamptz, counted date);
create index traffic_seen on alumni_private.traffic_presence(seen);
create table alumni_private.traffic_options(singleton boolean primary key check(singleton), visible boolean not null default false);
insert into alumni_private.traffic_options(singleton) values(true);
alter table alumni_private.traffic_totals enable row level security;
alter table alumni_private.traffic_presence enable row level security;
alter table alumni_private.traffic_options enable row level security;
revoke all on alumni_private.traffic_totals,alumni_private.traffic_presence,alumni_private.traffic_options from public,anon,authenticated;

create function public.ap13_visit(p_token uuid,p_kind text,p_page text,p_device text,p_source text,p_album uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date:=(now() at time zone 'Asia/Ho_Chi_Minh')::date;
 v alumni_private.traffic_presence%rowtype;
 k text; l text;
begin
 if p_token is null or p_kind is null or p_kind not in ('page','pulse','album','film') then return null;end if;
 if p_kind='page' and (p_page is null or p_page not in ('home','teachers','memories','timeline','birthdays','letters','profile','members','funds','messages','contact','events','faq','media')
 or p_device is null or p_device not in ('mobile','tablet','desktop') or p_source is null or p_source not in ('Google','Facebook','Zalo','other','direct')) then return null;end if;
 insert into alumni_private.traffic_presence(token,seen) values(p_token,now()) on conflict do nothing;
 select * into v from alumni_private.traffic_presence where token=p_token for update;
 if p_kind='pulse' and v.seen>now()-interval '30 seconds' then return null;end if;
 if p_kind<>'pulse' and v.last_hit>now()-interval '250 milliseconds' then return null;end if;
 update alumni_private.traffic_presence set seen=now(),last_hit=case when p_kind='pulse' then last_hit else now() end,
 counted=case when p_kind='page' then d else counted end where token=p_token;
 if p_kind='page' then
  for k,l in select * from (values ('page',p_page),('device',p_device),('source',p_source),('unique','browser')) as x(cat,val)
  loop
   if k='unique' and v.counted=d then continue;end if;
   insert into alumni_private.traffic_totals as t(day,kind,label) values(d,k,l) on conflict(day,kind,label) do update set hits=t.hits+1;
  end loop;
  delete from alumni_private.traffic_presence where seen<now()-interval '26 hours';
 elsif p_kind='film' or (p_kind='album' and exists(select 1 from public.ap_albums where id=p_album and (visibility='public' or (visibility='members' and alumni_private.has_role(array['admin','member','editor','treasurer']))))) then
  insert into alumni_private.traffic_totals as t(day,kind,label) values(d,p_kind,case when p_kind='film' then 'recap' else p_album::text end) on conflict(day,kind,label) do update set hits=t.hits+1;
 end if;
 if (select visible from alumni_private.traffic_options) then
  return jsonb_build_object('online',(select count(*) from alumni_private.traffic_presence where seen>now()-interval '2 minutes'),'total',(select coalesce(sum(hits),0) from alumni_private.traffic_totals where kind='page'));
 end if;
 return null;
end $$;
create function public.ap13_report(p_public boolean default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
 if not alumni_private.has_role(array['admin']) then raise exception 'forbidden' using errcode='42501';end if;
 if p_public is not null then update alumni_private.traffic_options set visible=p_public;end if;
 return jsonb_build_object(
 'today',d,'visible',(select visible from alumni_private.traffic_options),
 'online',(select count(*) from alumni_private.traffic_presence where seen>now()-interval '2 minutes'),
 'total',(select coalesce(sum(hits),0) from alumni_private.traffic_totals where kind='page'),
 'years',(select jsonb_object_agg(y,n) from (select extract(year from day)::int y,sum(hits) n from alumni_private.traffic_totals where kind='page' group by 1) x),
 'rows',(select jsonb_agg(jsonb_build_array(t.day,t.kind,case when t.kind='album' then coalesce(a.title,'Album đã gỡ') else t.label end,t.hits)) from alumni_private.traffic_totals t left join public.ap_albums a on t.kind='album' and t.label=a.id::text where t.day>=date_trunc('year',d)::date-interval '1 year'),
 'accounts',(select jsonb_agg(jsonb_build_array(coalesce(m.display_name,'Ban quản trị'),to_char(u.last_sign_in_at at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD HH24:MI')) order by u.last_sign_in_at desc nulls last) from alumni_private.accounts ac join auth.users u on u.id=ac.user_id left join public.ap_members m on m.id=ac.member_id where ac.active)
 );
end $$;
revoke all on function public.ap13_visit(uuid,text,text,text,text,uuid),public.ap13_report(boolean) from public,anon,authenticated;
grant execute on function public.ap13_visit(uuid,text,text,text,text,uuid) to anon,authenticated;
grant execute on function public.ap13_report(boolean) to authenticated;
notify pgrst,'reload schema';