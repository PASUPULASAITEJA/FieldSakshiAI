-- Extra workspace data stays in the private schema. Never return file bytes in lists.
create table fs.protocols (
 id uuid primary key default gen_random_uuid(), org uuid not null references fs.org,
 title text not null, steps text[] not null, author uuid not null references fs.members,
 published timestamptz not null default now(), archived boolean not null default false
);
create table fs.attachments (
 id uuid primary key default gen_random_uuid(), task uuid not null references fs.tasks,
 author uuid not null references fs.members, filename text not null, content bytea not null,
 uploaded timestamptz not null default now()
);
alter table fs.protocols enable row level security;
alter table fs.attachments enable row level security;
revoke all on fs.protocols,fs.attachments from public,anon,authenticated;

create function public.field_workspace(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 m fs.members; t fs.tasks; a text:=p->>'action'; title text:=trim(p->>'title');
 steps text[]; payload bytea; file_id uuid; u uuid:=auth.uid();
begin
 select b.* into m from fs.members b join auth.users h on h.id=b.uid
 where b.uid=u and h.email_confirmed_at is not null;
 if not found then raise insufficient_privilege; end if;
 if a='overview' then
  return jsonb_build_object(
   'templates',coalesce((select jsonb_agg(to_jsonb(z) order by published desc)
    from fs.protocols z where z.org=m.org and (not archived or m.role='admin')
    and m.role in ('admin','operations','supervisor')),'[]'),
   'files',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'task',f.task,'name',f.filename,
    'size',octet_length(f.content),'at',f.uploaded) order by uploaded desc)
    from fs.attachments f join fs.tasks x on x.id=f.task where x.org=m.org and
    (m.role in ('operations','supervisor') or x.worker=u or (m.role='expert' and x.state='escalated'))),'[]'),
   'audit',case when m.role='admin' then (select coalesce(jsonb_agg(z),'[]') from
    (select e.at_time,e.action,e.task,e.version,b.role from fs.events e join fs.tasks x on x.id=e.task
     join fs.members b on b.uid=e.actor where x.org=m.org order by e.at_time desc,e.id desc limit 200) z) end,
   'counts',case when m.role='admin' then (select jsonb_object_agg(state,n) from
    (select state,count(*) n from fs.tasks where org=m.org group by state) s) end);
 elsif a='publish' and m.role='admin' and length(title) between 1 and 120 then
  select array_agg(trim(value) order by n) into steps from jsonb_array_elements_text(p->'steps') with ordinality r(value,n);
  if cardinality(steps) between 1 and 40 and not exists(select from unnest(steps) x where x is null or length(x) not between 1 and 300) then
   insert into fs.protocols(org,title,steps,author) values(m.org,title,steps,u);
   return '{"ok":true}';
  end if;
 elsif a='archive' and m.role='admin' then
  update fs.protocols set archived=true where org=m.org and id=(p->>'id')::uuid and not archived;
  if found then return '{"ok":true}'; end if;
 elsif a='attach' and m.role='worker' and length(title) between 1 and 150 and length(p->>'content') between 4 and 2796204 then
  select * into t from fs.tasks where id=(p->>'task')::uuid and org=m.org and worker=u and state in ('assigned','active','returned') for update;
  if not found then raise insufficient_privilege; end if;
  if t.version is distinct from (p->>'version')::int then raise sqlstate 'PT409' using message='Refresh before attaching'; end if;
  payload:=decode(p->>'content','base64');
  if octet_length(payload)>2097152 or (select count(*) from fs.attachments where task=t.id)>=10 then raise exception 'Attachment limit'; end if;
  insert into fs.attachments(task,author,filename,content) values(t.id,u,title,payload) returning id into file_id;
  update fs.tasks set version=version+1,updated=now() where id=t.id;
  insert into fs.events(task,actor,action,note,version) values(t.id,u,'attach',title,t.version+1);
  return jsonb_build_object('id',file_id);
 elsif a='download' then
  select f.content into payload from fs.attachments f join fs.tasks x on x.id=f.task
   where f.id=(p->>'id')::uuid and x.org=m.org and (m.role in ('operations','supervisor') or x.worker=u or (m.role='expert' and x.state='escalated'));
  if found then return jsonb_build_object('content',encode(payload,'base64')); end if;
 end if;
 raise insufficient_privilege;
end $$;
revoke all on function public.field_workspace(jsonb) from public,anon;
grant execute on function public.field_workspace(jsonb) to authenticated;
