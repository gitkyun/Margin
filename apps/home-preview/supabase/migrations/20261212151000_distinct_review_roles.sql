-- D20. 기존 행을 다시 쓰지 않는다. 두 방향의 변경은 같은 연구 행에서 직렬화한다.
create function public.rms_check_review_role() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  rid uuid;
  account uuid;
  email_address text;
  assigning_reviewer boolean := false;
begin
  if tg_table_name='rms_researches' then
    if new.owner_id is not distinct from old.owner_id then return new; end if;
    rid:=new.id;
    account:=new.owner_id;
  elsif tg_table_name='rms_members' then
    if new.status='revoked' then return new; end if;
    if tg_op='UPDATE' and (new.user_id,new.research_id,new.status,new.role)
       is not distinct from (old.user_id,old.research_id,old.status,old.role) then return new; end if;
    rid:=new.research_id;
    account:=new.user_id;
  elsif tg_table_name='rms_project_invites' then
    if new.status='revoked' then return new; end if;
    rid:=new.research_id;
    email_address:=lower(btrim(new.email));
    assigning_reviewer:=new.role='advisor';
  else
    if tg_op='UPDATE' and (new.research_id,new.professor_id,new.professor_email)
       is not distinct from (old.research_id,old.professor_id,old.professor_email) then return new; end if;
    rid:=new.research_id;
    account:=new.professor_id;
    email_address:=lower(btrim(new.professor_email));
    assigning_reviewer:=true;
  end if;

  perform 1 from public.rms_researches where id=rid for update;
  if account is null then
    select id into account from auth.users where lower(email)=email_address;
  elsif email_address is null then
    select lower(email) into email_address from auth.users where id=account;
  end if;

  if assigning_reviewer then
    if exists(select 1 from public.rms_researches where id=rid and owner_id=account)
       or exists(select 1 from public.rms_members where research_id=rid and user_id=account and status in ('active','pending'))
       or exists(select 1 from public.rms_project_invites where research_id=rid and email=email_address
          and role='editor' and status='pending' and expires_at>now()) then
      raise exception '이 연구에 참여 중이거나 초대된 편집자는 교수님으로 지정할 수 없어요.' using errcode='22023';
    end if;
  elsif exists(select 1 from public.rms_review_requests where research_id=rid
      and (professor_id=account or professor_email=email_address))
    or exists(select 1 from public.rms_project_invites where research_id=rid and email=email_address
      and role='advisor' and (status='accepted' or (status='pending' and expires_at>now()))) then
    raise exception '검토를 요청한 교수님은 같은 연구의 편집자나 소유자가 될 수 없어요.' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function public.rms_check_review_role() from public,anon,authenticated;
create trigger rms_check_reviewer before insert or update of research_id,professor_id,professor_email
  on public.rms_review_requests for each row execute function public.rms_check_review_role();
create trigger rms_check_member before insert or update of research_id,user_id,status,role
  on public.rms_members for each row execute function public.rms_check_review_role();
create trigger rms_check_invited_role before insert or update of research_id,email,role,status
  on public.rms_project_invites for each row execute function public.rms_check_review_role();
create trigger rms_check_new_owner before update of owner_id
  on public.rms_researches for each row execute function public.rms_check_review_role();
