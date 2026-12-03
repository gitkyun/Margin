-- 교수님께 보내기에 붙이는 인용 점검 요약(기획서 5.C·7.5).
-- 학생이 켠 경우에만 요약 숫자와 학생이 고른 항목을 검토 요청에 함께 둡니다. 문서·점검 id는 받지 않습니다.
alter table public.rms_review_requests add column if not exists citation_summary jsonb
 check (citation_summary is null or (jsonb_typeof(citation_summary)='object' and pg_column_size(citation_summary)<=65536));

create or replace function public.rms_citation_summary(p jsonb) returns jsonb language plpgsql immutable set search_path=pg_catalog,public as $$
declare v_counts jsonb:='{}'::jsonb; v_key text; v_count numeric; v_rows jsonb:='[]'::jsonb; v_row jsonb;
begin
 if p is null or jsonb_typeof(p)='null' then return null; end if;
 if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'counts') is distinct from 'object' then
  raise exception '인용 점검 요약을 확인해 주세요.' using errcode='22023';
 end if;
 foreach v_key in array array['match','mismatch','not-found','excluded','unverified'] loop
  if jsonb_typeof(p->'counts'->v_key) is distinct from 'number' then raise exception '인용 점검 요약을 확인해 주세요.' using errcode='22023'; end if;
  v_count:=(p->'counts'->>v_key)::numeric;
  if v_count<0 or v_count>1000 or v_count<>trunc(v_count) then raise exception '인용 점검 요약을 확인해 주세요.' using errcode='22023'; end if;
  v_counts:=v_counts||jsonb_build_object(v_key,v_count::integer);
 end loop;
 if p ? 'rows' then
  if jsonb_typeof(p->'rows') is distinct from 'array' or jsonb_array_length(p->'rows')>50 then raise exception '인용 점검 요약을 확인해 주세요.' using errcode='22023'; end if;
  for v_row in select value from jsonb_array_elements(p->'rows') loop
   if jsonb_typeof(v_row->'entry') is distinct from 'string' or btrim(v_row->>'entry')=''
      or coalesce(v_row->>'verdict','') not in ('mismatch','not-found','unverified') then
    raise exception '인용 점검 요약을 확인해 주세요.' using errcode='22023';
   end if;
   v_rows:=v_rows||jsonb_build_array(jsonb_build_object('entry',left(btrim(v_row->>'entry'),1000),'verdict',v_row->>'verdict'));
  end loop;
 end if;
 return jsonb_build_object(
  'documentTitle',left(coalesce(btrim(p->>'documentTitle'),''),200),
  'checkedAt',case when coalesce(p->>'checkedAt','') ~ '^\d{4}-\d{2}-\d{2}T' then left(p->>'checkedAt',40) else '' end,
  'counts',v_counts,'rows',v_rows);
end $$;
revoke all on function public.rms_citation_summary(jsonb) from public, anon, authenticated;

create or replace function public.rms_create_review(p_input jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v_uid uuid:=public.rms_assert_session(); v_research uuid:=(p_input->>'researchId')::uuid; v_prof uuid; v_request public.rms_review_requests; v_id text; v_result jsonb; v_item uuid; v_snapshot jsonb; v_cached jsonb; v_summary jsonb;
begin
 v_cached:=public.rms_idempotency_read('create_review',p_input); if v_cached is not null then return v_cached; end if;
 if not public.rms_can_edit_research(v_research) then raise exception '이 연구를 공유할 수 없습니다.' using errcode='42501'; end if;
 perform public.rms_required_text(p_input,'title',200); v_prof:=public.rms_professor_id(public.rms_required_text(p_input,'professorEmail',320));
 if jsonb_typeof(p_input->'resultIds') is distinct from 'array' or jsonb_array_length(p_input->'resultIds') not between 1 and 30 then raise exception '검토할 수정 결과를 선택해 주세요.' using errcode='22023'; end if;
 if (select count(*) from jsonb_array_elements_text(p_input->'resultIds'))<>(select count(distinct x) from jsonb_array_elements_text(p_input->'resultIds') x) then raise exception '같은 수정 결과를 중복 선택할 수 없습니다.' using errcode='22023'; end if;
 v_summary:=public.rms_citation_summary(p_input->'citationSummary');
 insert into public.rms_review_requests(research_id,owner_id,professor_id,professor_email,title,citation_summary) values(v_research,v_uid,v_prof,lower(btrim(p_input->>'professorEmail')),btrim(p_input->>'title'),v_summary) returning * into v_request;
 for v_id in select jsonb_array_elements_text(p_input->'resultIds') loop
  v_result:=public.rms_require_record(v_id::uuid,v_research,'results'); v_snapshot:=public.rms_build_snapshot(v_id::uuid,v_research);
  insert into public.rms_review_items(request_id,result_id,title) values(v_request.id,v_id::uuid,v_result->>'title') returning id into v_item;
  insert into public.rms_review_rounds(request_id,item_id,number,snapshot) values(v_request.id,v_item,1,v_snapshot);
 end loop;
 perform public.rms_idempotency_write('create_review',p_input,public.rms_request_json(v_request));
 return public.rms_request_json(v_request);
end $$;

create or replace function public.rms_request_json(p_row public.rms_review_requests)
returns jsonb language sql stable set search_path=pg_catalog,public as $$
 select jsonb_build_object(
  'id',p_row.id,'researchId',p_row.research_id,'title',p_row.title,
  'professorEmail',p_row.professor_email,'professorId',p_row.professor_id,
  'status',p_row.status,'createdAt',p_row.created_at,'updatedAt',p_row.updated_at)
 || case when p_row.citation_summary is null then '{}'::jsonb
    else jsonb_build_object('citationSummary',p_row.citation_summary) end
 || coalesce((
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
  from public.rms_researches r where r.id=p_row.research_id),'{}'::jsonb)
$$;
