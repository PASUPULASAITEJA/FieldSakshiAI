create or replace function public.field_command(p jsonb) returns jsonb language plpgsql security definer
set search_path='' as $$
declare
 u uuid := auth.uid(); m fs.members; t fs.tasks; a text:=p->>'action';
 val text:=regexp_replace(coalesce(p->>'value',''),'^[[:space:]]+|[[:space:]]+$','','g'); mail text; prompts text[];
begin
 select lower(email) into mail from auth.users where id=u and email_confirmed_at is not null;
 if mail is null then raise insufficient_privilege; end if;
 if a='load' then
   with claimed as (delete from fs.invites where email=mail
     and not exists(select from fs.members where uid=u) returning org,role)
   insert into fs.members select u,org,role from claimed;
 end if;
 select * into m from fs.members where uid=u;
 if not found then raise insufficient_privilege using message='Membership required'; end if;
 if a='load' then
   return jsonb_build_object('role',m.role,'org',(select name from fs.org where id=m.org),
    'team',case when m.role='admin' then (select jsonb_agg(z order by z.email) from (
      select i.email,i.role,true pending from fs.invites i where i.org=m.org
      union all select h.email,b.role,false from fs.members b join auth.users h on h.id=b.uid where b.org=m.org
    ) z) end,
    'workers',(select coalesce(jsonb_agg(jsonb_build_object('uid',b.uid,'email',h.email)),'[]')
     from fs.members b join auth.users h on h.id=b.uid where b.org=m.org and b.role='worker'
     and m.role in ('operations','supervisor')),
    'tasks',(select coalesce(jsonb_agg(to_jsonb(x)||jsonb_build_object('history',
      (select jsonb_agg(to_jsonb(e) order by version) from fs.events e where e.task=x.id))
      order by x.updated desc),'[]') from fs.tasks x where x.org=m.org and
      (m.role in ('operations','supervisor') or (m.role='worker' and x.worker=u)
      or (m.role='expert' and x.state='escalated'))));
 elsif a='cancel_invite' and m.role='admin' then
    delete from fs.invites where email=lower(val) and org=m.org and role<>'admin';
    if not found then raise sqlstate 'PT409' using message='Invitation changed'; end if;
    return '{"ok":true}';
 elsif a='invite' and m.role='admin' and p->>'role' in ('operations','supervisor','expert','worker')
    and val ~ '^[^ @]+@[^ @]+[.][^ @]+$' and length(val)<=254 then
    if exists(select from fs.members b join auth.users h on h.id=b.uid where lower(h.email)=lower(val)) then
      raise sqlstate 'PT409' using message='Already assigned';
    end if;
    insert into fs.invites values(lower(val),m.org,p->>'role');
    return '{"ok":true}';
 elsif a='create' and m.role in ('operations','supervisor') and length(val) between 1 and 160
  and exists(select from fs.members where uid=(p->>'worker')::uuid and org=m.org and role='worker') then
   select array_agg(regexp_replace(s,'^[[:space:]]+|[[:space:]]+$','','g') order by n) into prompts from jsonb_array_elements_text(p->'steps') with ordinality f(s,n);
   if cardinality(prompts) is null or cardinality(prompts) not between 1 and 40
    or exists(select from unnest(prompts) s where s is null or length(s) not between 1 and 300)
    then raise exception 'Invalid checkpoints'; end if;
   insert into fs.tasks(org,worker,title,steps) values(m.org,(p->>'worker')::uuid,val,prompts) returning * into t;
 else
   select * into t from fs.tasks where id=(p->>'id')::uuid and org=m.org for update;
   if not found or length(val)>4000 then raise insufficient_privilege; end if;
   if t.version is distinct from (p->>'version')::int then raise sqlstate 'PT409' using message='Refresh task'; end if;
   if m.role='worker' and t.worker=u and t.state in ('assigned','active','returned') then
     if a='save' and length(val)>0 and (p->>'step')::int between 1 and cardinality(t.steps) then
       t.answers:=jsonb_set(t.answers,array[((p->>'step')::int)::text],to_jsonb(val));
       t.state:='active';
     elsif a='submit' and t.state='active' and not exists(select from generate_subscripts(t.steps,1) i
        where not (t.answers ? i::text)) then t.state:='submitted';
     else raise exception 'Incomplete task'; end if;
   elsif m.role='supervisor' and t.state in ('submitted','reviewed') and length(val)>0 and a in ('return','escalate','close') then
     t.state:=case a when 'return' then 'returned' when 'escalate' then 'escalated' else 'closed' end;
   elsif m.role='expert' and t.state='escalated' and a='review' and length(val)>0 then t.state:='reviewed';
   else raise insufficient_privilege; end if;
   update fs.tasks set state=t.state,answers=t.answers,updated=now(),version=version+1 where id=t.id returning * into t;
 end if;
 insert into fs.events(task,actor,action,note,version) values(t.id,u,a,case when a='save' then (p->>'step')||'. '||val else val end,t.version);
 return jsonb_build_object('id',t.id,'version',t.version,'state',t.state);
end $$;
revoke all on function public.field_command(jsonb) from public,anon;
grant execute on function public.field_command(jsonb) to authenticated;
