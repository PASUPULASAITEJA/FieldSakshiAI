begin;
do $$
declare o uuid; u uuid; w uuid; job jsonb; x text;
begin
 insert into fs.org(name) values('test') returning id into o;
 foreach x in array array['worker','supervisor','expert','operations','admin','other'] loop
 u:=gen_random_uuid();
 insert into auth.users(id,email,email_confirmed_at) values(u,u||'@example.invalid',now());
 insert into fs.invites values(u||'@example.invalid',o,case when x='other' then 'worker' else x end);
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform public.field_command('{"action":"load"}');
 if x='worker' then w:=u; end if;
 end loop;
 perform set_config('request.jwt.claim.sub',(select uid::text from fs.members where org=o and role='admin'),true);
 perform public.field_command('{"action":"invite","value":"pilot@example.invalid","role":"worker"}');
 if jsonb_array_length(public.field_command('{"action":"load"}')->'team')<>7 then raise exception 'team'; end if;
 perform public.field_command('{"action":"cancel_invite","value":"pilot@example.invalid"}');
 if jsonb_array_length(public.field_command('{"action":"load"}')->'team')<>6 then raise exception 'cancel'; end if;
  perform set_config('request.jwt.claim.sub',(select uid::text from fs.members where org=o and role='operations'),true);
 if public.field_command('{"action":"load"}')->>'team' is not null then raise exception 'team leak'; end if;
 foreach x in array array['Shipment handover','Equipment inspection','Address verification'] loop
 job:=public.field_command(jsonb_build_object('action','create','value',x,'worker',w,'steps',array['Reference',x]));
 end loop;
 job:=public.field_command(jsonb_build_object('action','create','value','Test','worker',w,'steps',array['Observation']));
 perform set_config('request.jwt.claim.sub',u::text,true);
 if public.field_command('{"action":"load"}')->'tasks'<>'[]'::jsonb then raise exception 'leak'; end if;
 begin perform public.field_command(job||'{"action":"save","step":1,"value":"bad"}'::jsonb);raise exception 'leak'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',w::text,true);
 begin perform public.field_command(job||'{"action":"submit"}'::jsonb);raise exception 'bad'; exception when others then if sqlerrm<>'Incomplete task' then raise; end if; end;
 job:=public.field_command(job||'{"action":"save","step":1,"value":"first"}'::jsonb);
 begin perform public.field_command(job||'{"action":"submit","version":0}'::jsonb);raise exception 'stale'; exception when sqlstate 'PT409' then null; end;
 foreach x in array array['submit','return','save','submit','escalate','review','close'] loop
 perform set_config('request.jwt.claim.sub',case when x in ('save','submit') then w::text else (select uid::text from fs.members where org=o and role=case when x='review' then 'expert' else 'supervisor' end) end,true);
 job:=public.field_command(job||jsonb_build_object('action',x,'value','note','step',1));
 end loop;
 if job->>'state'<>'closed' or (select count(*) from fs.events where task=(job->>'id')::uuid)<>9 then raise exception 'failed'; end if;
end $$;
select 'passed' as workflow;
rollback;
