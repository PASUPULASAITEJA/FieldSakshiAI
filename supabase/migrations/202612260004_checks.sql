-- Rules travel with a task's checklist snapshot. Plain labels stay unrestricted.
create function fs.validate_submission() returns trigger language plpgsql set search_path='' as $$
declare i int; label text; v text; ref int; bounds text[];
begin
 if new.state <> 'submitted' or old.state='submitted' then return new; end if;
 for i in 1..cardinality(new.steps) loop
  label:=new.steps[i];v:=trim(coalesce(new.answers->>i::text,''));
  if v='' then raise sqlstate 'PT400' using message='Missing observation'; end if;
  if v ~ '^EXCEPTION: .{10,}' then continue; end if;
  if label like '[evidence] %' and not exists(select from fs.attachments where task=new.id) then
   raise sqlstate 'PT400' using message='Evidence required';
  end if;
  if label like '[number] %' and v !~ '^-?[0-9]+([.][0-9]+)?$' then raise sqlstate 'PT400' using message='Number required'; end if;
  bounds:=regexp_match(label,'^\[range:(-?[0-9]+[.]?[0-9]*):(-?[0-9]+[.]?[0-9]*)\] ');
  if bounds is not null then
   if v !~ '^-?[0-9]+([.][0-9]+)?$' then raise sqlstate 'PT400' using message='Number required'; end if;
   if v::numeric not between bounds[1]::numeric and bounds[2]::numeric then raise sqlstate 'PT400' using message='Out of range'; end if;
  end if;
  ref:=(regexp_match(label,'^\[match:([0-9]{1,2})\] '))[1]::int;
  if ref is not null and (ref<1 or ref>=i or v is distinct from trim(new.answers->>ref::text)) then
   raise sqlstate 'PT400' using message='Reference mismatch';
  end if;
 end loop;
 return new;
end $$;
create trigger field_submission_rules before update of state on fs.tasks for each row execute function fs.validate_submission();

