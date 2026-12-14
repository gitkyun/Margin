-- 첫 원고 검토(07 최종 기획안 3-1·4절, D-PRD-12).
-- 학생은 수정 결과 없이 PDF 한 개로 검토를 요청한다. 교수님은 학생이 적은 이메일로 가입하거나 로그인한 뒤에만
-- 원고·첨부·댓글·응답에 닿는다. 앱은 메일을 보내지 않으므로 링크는 학생이 직접 전한다.
-- 기존 요청의 수신자·보존본·응답은 그대로 둔다.

alter table public.rms_review_requests
  add column first_manuscript boolean not null default false,
  alter column professor_id drop not null,
  -- 아직 가입하지 않은 받는 분은 professor_id 없이 이메일만 둔다(첫 원고만).
  add constraint rms_pending_recipient check (professor_id is not null or first_manuscript);
alter table public.rms_review_items alter column result_id drop not null;
-- 첫 원고 요청의 항목은 하나다. 가짜 수정 결과를 만들지 않는다(04 결정안 2절).
create unique index rms_one_manuscript_per_request
  on public.rms_review_items(request_id) where result_id is null;

-- 교수님이 의견을 남길 때 읽던 쪽(3-1의 9). 학생 화면의 "교수님이 4쪽에 의견을 남겼어요"가 이 값을 쓴다.
alter table public.rms_review_responses
  add column page integer check (page between 1 and 100000);

create or replace function public.rms_response_json(p_row public.rms_review_responses)
returns jsonb language sql immutable set search_path=pg_catalog,public as $$
  select jsonb_build_object(
    'id',p_row.id,'roundId',p_row.round_id,'userId',p_row.user_id,'result',p_row.result,
    'comment',p_row.comment,'createdAt',p_row.created_at,'updatedAt',p_row.updated_at)
  || case when p_row.page is null then '{}'::jsonb else jsonb_build_object('page',p_row.page) end
$$;

-- 첫 원고에는 연구 이름·목적·질문을 붙이지 않는다. 교수님께 보이는 것은 제목과 고른 PDF뿐이다.
create or replace function public.rms_request_json(p_row public.rms_review_requests)
returns jsonb language sql stable set search_path=pg_catalog,public as $$
  select jsonb_build_object(
    'id',p_row.id,'researchId',p_row.research_id,'title',p_row.title,
    'professorEmail',p_row.professor_email,'professorId',p_row.professor_id,
    'status',p_row.status,'createdAt',p_row.created_at,'updatedAt',p_row.updated_at)
  || case when p_row.citation_summary is null then '{}'::jsonb
     else jsonb_build_object('citationSummary',p_row.citation_summary) end
  || case when p_row.first_manuscript then jsonb_build_object('firstManuscript',true)
     else coalesce((
       select jsonb_strip_nulls(jsonb_build_object(
         'researchName',nullif(btrim(r.data->>'name'),''),
         'researchPurpose',case when jsonb_typeof(r.data->'purpose')='string'
           then nullif(left(btrim(r.data->>'purpose'),1000),'') end,
         'researchQuestions',(
           select jsonb_agg(q.body order by q.n)
           from (
             select left(btrim(e.value#>>'{}'),500) body, e.n
             from jsonb_array_elements(case when jsonb_typeof(r.data->'questions')='array'
               then r.data->'questions' else '[]'::jsonb end) with ordinality e(value,n)
             where jsonb_typeof(e.value)='string' and btrim(e.value#>>'{}')<>''
             order by e.n limit 5
           ) q)))
       from public.rms_researches r where r.id=p_row.research_id),'{}'::jsonb) end
$$;

-- 첫 원고는 지정 계정이면서 지금 로그인한 계정의 이메일이 받는 이메일과 같아야 읽는다.
create or replace function public.rms_can_read_request(p_id uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public,auth as $$
  select public.rms_is_allowed() and exists (
    select 1 from public.rms_review_requests q
    join public.rms_researches r on r.id=q.research_id
    where q.id=p_id and nullif(r.data->>'deletedAt','') is null
    and case
      when q.professor_id=auth.uid() then q.status='shared'
        and (not q.first_manuscript or exists (
          select 1 from auth.users u where u.id=auth.uid() and lower(u.email)=q.professor_email))
      else public.rms_can_edit_research(q.research_id)
    end
  )
$$;

-- 응답: 아직 가입하지 않은 받는 분(professor_id 없음)과 보낸 쪽은 응답하지 못한다. 읽던 쪽(page)을 함께 남긴다.
create or replace function public.rms_respond(p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  v_round public.rms_review_rounds;
  v_request public.rms_review_requests;
  v_old public.rms_review_responses;
  v_response public.rms_review_responses;
  v_comment text;
  v_page integer;
begin
  perform public.rms_assert_session();
  select * into v_round from public.rms_review_rounds where id=(p_input->>'roundId')::uuid;
  if v_round.id is null then
    raise exception '이 검토에 응답할 수 없습니다.' using errcode='42501';
  end if;
  select * into v_request from public.rms_review_requests where id=v_round.request_id for update;
  if not public.rms_can_read_request(v_request.id) or v_request.status<>'shared'
     or v_request.professor_id is distinct from auth.uid() then
    raise exception '지정된 교수 계정만 응답할 수 있습니다.' using errcode='42501';
  end if;
  if v_round.number<>(select max(number) from public.rms_review_rounds where item_id=v_round.item_id) then
    raise exception '새 검토 차수가 있습니다. 최신 차수에서 응답해 주세요.' using errcode='PT409';
  end if;
  if p_input->>'result' is null or p_input->>'result' not in ('confirmed','changes_requested') then
    raise exception '검토 결과를 선택해 주세요.' using errcode='22023';
  end if;
  v_comment:=btrim(public.rms_optional_text(p_input,'comment',10000));
  if p_input->>'result'='changes_requested' and v_comment='' then
    if v_request.first_manuscript and v_round.number=1 then
      raise exception '어떤 부분을 어떻게 고치면 좋을지 적어 주세요.' using errcode='22023';
    end if;
    raise exception '추가로 수정할 내용을 댓글로 적어 주세요.' using errcode='22023';
  end if;
  if p_input ? 'page' and jsonb_typeof(p_input->'page')<>'null' then
    if jsonb_typeof(p_input->'page')<>'number' or (p_input->>'page')!~'^[0-9]{1,6}$'
       or (p_input->>'page')::integer not between 1 and 100000 then
      raise exception '쪽 번호를 확인해 주세요.' using errcode='22023';
    end if;
    v_page:=(p_input->>'page')::integer;
  end if;
  select * into v_old from public.rms_review_responses where round_id=v_round.id for update;
  if found then
    if v_old.user_id=auth.uid() and v_old.result=p_input->>'result' and v_old.comment=v_comment
       and v_old.page is not distinct from v_page then
      return public.rms_response_json(v_old);
    end if;
    insert into public.rms_response_history(response_id,round_id,data)
      values(v_old.id,v_round.id,public.rms_response_json(v_old));
    update public.rms_review_responses set
      result=p_input->>'result',comment=v_comment,page=v_page,user_id=auth.uid(),
      created_at=case when user_id=auth.uid() then created_at else clock_timestamp() end,
      updated_at=clock_timestamp()
    where id=v_old.id returning * into v_response;
  else
    insert into public.rms_review_responses(round_id,user_id,result,comment,page)
      values(v_round.id,auth.uid(),p_input->>'result',v_comment,v_page) returning * into v_response;
  end if;
  return public.rms_response_json(v_response);
end $$;

-- 공유 설정: 첫 원고는 아직 가입하지 않은 주소로도 받는 분을 바꿀 수 있다(그 주소로 가입하면 연결된다).
create or replace function public.rms_set_sharing(p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  v public.rms_review_requests;
  v_prof uuid;
  v_email text;
begin
  perform public.rms_assert_session();
  select * into v from public.rms_review_requests where id=(p_input->>'requestId')::uuid for update;
  if v.id is null or v.professor_id=auth.uid() or not public.rms_can_edit_research(v.research_id) then
    raise exception '공유 설정을 변경할 수 없습니다.' using errcode='42501';
  end if;
  if p_input->>'status' is null or p_input->>'status' not in ('shared','stopped') then
    raise exception '공유 상태를 확인해 주세요.' using errcode='22023';
  end if;
  v_prof:=v.professor_id;
  v_email:=v.professor_email;
  if nullif(btrim(p_input->>'professorEmail'),'') is not null
     and lower(btrim(p_input->>'professorEmail'))<>v.professor_email then
    v_email:=lower(btrim(p_input->>'professorEmail'));
    if v.first_manuscript then
      if length(v_email)>254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then
        raise exception '이메일 주소를 확인해 주세요.' using errcode='22023';
      end if;
      select id into v_prof from auth.users where lower(email)=v_email;
      if v_prof=auth.uid() then
        raise exception '본인 계정을 검토 대상으로 지정할 수 없습니다.' using errcode='22023';
      end if;
    else
      v_prof:=public.rms_professor_id(v_email);
    end if;
  end if;
  if v.first_manuscript and v_prof is not null and public.rms_member_access(v.research_id,v_prof) then
    raise exception '이 연구의 편집자는 교수님으로 지정할 수 없어요.' using errcode='22023';
  end if;
  update public.rms_review_requests set
    status=p_input->>'status',professor_id=v_prof,professor_email=v_email,updated_at=clock_timestamp()
  where id=v.id returning * into v;
  return public.rms_request_json(v);
end $$;

-- 첫 원고의 2차 요청은 고친 PDF로 따로 만든다(2단계). 수정 결과용 재확인에는 넣지 않는다.
create or replace function public.rms_recheck(p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  v_request public.rms_review_requests;
  v_item public.rms_review_items;
  v_result uuid:=(p_input->>'resultId')::uuid;
  v_number integer;
  v_round public.rms_review_rounds;
  v_cached jsonb;
  v_response jsonb;
begin
  perform public.rms_assert_session();
  select * into v_request from public.rms_review_requests where id=(p_input->>'requestId')::uuid for update;
  if v_request.id is null or v_request.professor_id=auth.uid() or not public.rms_can_edit_research(v_request.research_id) then
    raise exception '이 검토를 변경할 수 없습니다.' using errcode='42501';
  end if;
  v_cached:=public.rms_idempotency_read('recheck',p_input);
  if v_cached is not null then return v_cached; end if;
  if v_request.status<>'shared' then
    raise exception '공유 중인 검토에서 재확인을 요청해 주세요.' using errcode='22023';
  end if;
  select * into v_item from public.rms_review_items where id=(p_input->>'itemId')::uuid and request_id=v_request.id for update;
  if v_item.id is not null and v_item.result_id is null then
    raise exception '첫 원고는 고친 PDF를 골라 다시 검토를 요청해 주세요.' using errcode='22023';
  end if;
  if v_item.id is null or v_item.result_id is distinct from v_result then
    raise exception '같은 항목의 수정 결과를 선택해 주세요.' using errcode='22023';
  end if;
  select coalesce(max(number),0)+1 into v_number from public.rms_review_rounds where item_id=v_item.id;
  insert into public.rms_review_rounds(request_id,item_id,number,snapshot)
    values(v_request.id,v_item.id,v_number,public.rms_build_snapshot(v_result,v_request.research_id))
    returning * into v_round;
  update public.rms_review_requests set updated_at=clock_timestamp() where id=v_request.id;
  v_response:=(v_round.snapshot-'version')||jsonb_build_object('id',v_round.id,'requestId',v_round.request_id,
    'itemId',v_round.item_id,'number',v_round.number,'createdAt',v_round.created_at);
  perform public.rms_idempotency_write('recheck',p_input,v_response);
  return v_response;
end $$;

-- 첫 원고 요청 만들기. 같은 요청 키로 다시 부르면 같은 요청을 돌려준다.
create function public.rms_create_manuscript(p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  sender uuid := public.rms_assert_session();
  research uuid := (p_input->>'researchId')::uuid;
  recipient text := lower(btrim(public.rms_required_text(p_input,'professorEmail',254)));
  reviewer uuid;
  file jsonb;
  manuscript jsonb;
  q public.rms_review_requests;
  item uuid;
  cached jsonb;
begin
  if not public.rms_can_edit_research(research) then
    raise exception '이 연구를 공유할 수 없습니다.' using errcode='42501';
  end if;
  cached := public.rms_idempotency_read('create_manuscript',p_input);
  if cached is not null then return cached; end if;
  if recipient !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then
    raise exception '이메일 주소를 확인해 주세요.' using errcode='22023';
  end if;
  select id into reviewer from auth.users where lower(email)=recipient;
  if reviewer=sender then
    raise exception '본인 계정을 검토 대상으로 지정할 수 없습니다.' using errcode='22023';
  end if;
  if public.rms_member_access(research,reviewer) then
    raise exception '이 연구의 편집자는 교수님으로 지정할 수 없어요.' using errcode='22023';
  end if;
  file := public.rms_require_record((p_input->>'versionId')::uuid,research,'versions');
  manuscript := public.rms_require_record((file->>'materialId')::uuid,research,'materials');
  if nullif(manuscript->>'archivedAt','') is not null or nullif(file->>'archivedAt','') is not null
     or lower(file->>'mimeType') is distinct from 'application/pdf'
     or not public.rms_file_exists('research-files',file->>'storagePath',null,null) then
    raise exception '근거 파일을 찾을 수 없습니다. 파일을 확인해 주세요.' using errcode='22023';
  end if;
  insert into public.rms_review_requests(research_id,owner_id,professor_id,professor_email,title,first_manuscript)
    values(research,sender,reviewer,recipient,file->>'fileName',true) returning * into q;
  insert into public.rms_review_items(request_id,result_id,title)
    values(q.id,null,q.title) returning id into item;
  insert into public.rms_review_rounds(request_id,item_id,number,snapshot) values(q.id,item,1,
    jsonb_build_object('title',q.title,'description','','feedbackExcerpt','','location','',
      'versionId',file->>'id','fileName',q.title,'storagePath',file->>'storagePath',
      'version',jsonb_build_object('id',file->'id','materialId',file->'materialId',
        'researchId',research,'number',file->'number','fileName',q.title,'storagePath',file->'storagePath',
        'mimeType',file->'mimeType','size',file->'size','createdAt',file->'createdAt','updatedAt',file->'updatedAt')));
  perform public.rms_idempotency_write('create_manuscript',p_input,public.rms_request_json(q));
  return public.rms_request_json(q);
end $$;

-- 링크를 연 계정을 받는 분으로 연결한다(3-1의 6~8). 주소만으로 권한을 만들지 않는다.
-- 돌려주는 값: claimed(연결됨·이미 연결됨), mismatch(로그인한 이메일이 받는 이메일과 다름), unavailable(그 밖).
-- 원고·연구 정보는 돌려주지 않는다.
create function public.rms_claim_manuscript(p_request_id uuid)
returns text language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  caller uuid := public.rms_assert_session();
  caller_email text;
  q public.rms_review_requests;
begin
  select lower(email) into caller_email from auth.users where id=caller;
  select * into q from public.rms_review_requests where id=p_request_id for update;
  if q.id is null or not q.first_manuscript or q.status<>'shared'
     or not exists(select 1 from public.rms_researches r
       where r.id=q.research_id and nullif(r.data->>'deletedAt','') is null) then
    return 'unavailable';
  end if;
  if q.professor_email is distinct from caller_email then return 'mismatch'; end if;
  if q.professor_id=caller then return 'claimed'; end if;
  if q.professor_id is not null or public.rms_member_access(q.research_id,caller)
     or not exists(select 1 from public.rms_demo_accounts a where a.user_id=caller and a.active) then
    return 'unavailable';
  end if;
  update public.rms_review_requests set professor_id=caller where id=q.id;
  return 'claimed';
end $$;

-- 로그인·가입 화면에 보여 줄 받는 주소 힌트(예: k•••@example.ac.kr). 링크를 가진 사람에게만 의미가 있고
-- 전체 주소·파일 이름·연구 이름은 돌려주지 않는다. 공유 중인 첫 원고가 아니면 null.
create function public.rms_manuscript_hint(p_request_id uuid)
returns text language sql stable security definer set search_path=pg_catalog,public as $$
  select left(q.professor_email,1) || '•••@' || split_part(q.professor_email,'@',2)
  from public.rms_review_requests q
  join public.rms_researches r on r.id=q.research_id
  where q.id=p_request_id and q.first_manuscript and q.status='shared'
    and nullif(r.data->>'deletedAt','') is null
$$;

revoke all on function public.rms_create_manuscript(jsonb), public.rms_claim_manuscript(uuid),
  public.rms_manuscript_hint(uuid) from public, anon, authenticated;
grant execute on function public.rms_create_manuscript(jsonb), public.rms_claim_manuscript(uuid)
  to authenticated, service_role;
grant execute on function public.rms_manuscript_hint(uuid) to anon, authenticated, service_role;
