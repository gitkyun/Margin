-- D20 보강(2026-12-14 독립 검수). 기존 행을 다시 쓰지 않는다.
-- 1) 연구 저장(rms_save_research)은 저장할 때마다 소유자 행을 rms_members에 on conflict do nothing으로 넣는다.
--    BEFORE INSERT 트리거는 충돌 판정 전에 돌므로, D20 이전에 소유자 본인을 같은 연구 검토의 교수로 지정해 둔
--    연구에서는 이미 있는 소유자 행 때문에 이름 바꾸기·보관·휴지통 복원이 모두 22023으로 막혔다.
--    이미 있는 (연구, 사용자) 행을 다시 넣는 INSERT는 새 참여를 만들지 않으므로 검사를 건너뛴다.
--    on conflict do update로 상태·역할이 바뀌는 경우는 UPDATE 트리거가 따로 검사한다.
-- 2) 만료된 초대를 '새 링크 만들기'(rms_project_invite_resend)로 되살리면 expires_at만 바뀌어 트리거가 돌지
--    않았다. 그래서 교수님으로 지정된 사람의 편집자 초대가 다시 열렸다. expires_at을 감시 열에 더한다.
-- 3) 검토 요청 미리 보기(rms_validate_reviewer)가 D20을 몰라, 편집자 이메일도 미리 보기를 통과한 뒤 만들 때에야
--    거절됐다. 만들 때 트리거가 막는 같은 조건을 미리 보기에서도 알린다.
create or replace function public.rms_check_review_role() returns trigger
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
    if tg_op='INSERT' and exists(select 1 from public.rms_members
       where research_id=new.research_id and user_id=new.user_id) then return new; end if;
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

drop trigger rms_check_invited_role on public.rms_project_invites;
create trigger rms_check_invited_role before insert or update of research_id,email,role,status,expires_at
  on public.rms_project_invites for each row execute function public.rms_check_review_role();

create or replace function public.rms_validate_reviewer(p_research_id uuid, p_email text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  account uuid;
  email_address text:=lower(btrim(p_email));
begin
  perform public.rms_assert_session();
  if not public.rms_can_edit_research(p_research_id) then
    raise exception '이 연구의 검토 요청을 준비할 수 없습니다.' using errcode='42501';
  end if;
  account:=public.rms_professor_id(p_email);
  if exists(select 1 from public.rms_researches where id=p_research_id and owner_id=account)
     or exists(select 1 from public.rms_members where research_id=p_research_id and user_id=account and status in ('active','pending'))
     or exists(select 1 from public.rms_project_invites where research_id=p_research_id and email=email_address
        and role='editor' and status='pending' and expires_at>now()) then
    raise exception '이 연구에 참여 중이거나 초대된 편집자는 교수님으로 지정할 수 없어요.' using errcode='22023';
  end if;
  return true;
end $$;
revoke all on function public.rms_validate_reviewer(uuid,text) from public,anon;
grant execute on function public.rms_validate_reviewer(uuid,text) to authenticated;
