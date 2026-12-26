begin;
do $$
declare org_id uuid; person uuid; worker_id uuid; task jsonb; attachment jsonb; r text; snapshot jsonb;
begin
 insert into fs.org(name) values('Temporary workspace test') returning id into org_id;
 foreach r in array array['worker','supervisor','admin','operations','expert','other'] loop
  person:=gen_random_uuid();
  insert into auth.users(id,email,email_confirmed_at) values(person,person||'@example.invalid',now());
  insert into fs.members values(person,org_id,case when r='other' then 'worker' else r end);
  if r='worker' then worker_id:=person; end if;
 end loop;
 perform set_config('request.jwt.claim.sub',(select uid::text from fs.members where org=org_id and role='admin'),true);
 perform public.field_workspace('{"action":"publish","title":"Trial","steps":["Check"]}');
 snapshot:=public.field_workspace('{"action":"overview"}');
 if jsonb_array_length(snapshot->'templates')<>1 then raise exception 'publication'; end if;
 perform public.field_workspace(jsonb_build_object('action','archive','id',snapshot#>>'{templates,0,id}'));
 perform set_config('request.jwt.claim.sub',(select uid::text from fs.members where org=org_id and role='supervisor'),true);
 if jsonb_array_length(public.field_workspace('{"action":"overview"}')->'templates')<>0 then raise exception 'archive'; end if;
 task:=public.field_command(jsonb_build_object('action','create','worker',worker_id,'value','Trial','steps',array['[range:1:10] Check']));
 perform set_config('request.jwt.claim.sub',worker_id::text,true);
 attachment:=public.field_workspace(jsonb_build_object('action','attach','title','test.bin','task',task->>'id','version',0,'content','YWJj'));
 if public.field_workspace(attachment||'{"action":"download"}'::jsonb)->>'content'<>'YWJj' then raise exception 'bytes'; end if;
 task:=public.field_command(jsonb_build_object('action','save','step',1,'value','11','id',task->>'id','version',1));
 begin
  perform public.field_command(task||'{"action":"submit"}'::jsonb);
  raise exception 'range violation accepted';
 exception when sqlstate 'PT400' then null;end;
 task:=public.field_command(task||'{"action":"save","step":1,"value":"10"}'::jsonb);
 task:=public.field_command(task||'{"action":"submit"}'::jsonb);
 if task->>'state'<>'submitted' then raise exception 'valid value rejected';end if;
 begin perform public.field_workspace('{"action":"publish","title":"Trial","steps":["Check"]}');raise exception 'role leak';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',person::text,true);
 begin perform public.field_workspace(attachment||'{"action":"download"}'::jsonb);raise exception 'file leak';exception when insufficient_privilege then null;end;
 if jsonb_array_length(public.field_workspace('{"action":"overview"}')->'files')<>0 then raise exception 'metadata leak';end if;
end $$;
select 'passed' as workspace;
rollback;
