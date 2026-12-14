-- 첫 원고의 다음 차수 검토(07 최종 기획안 3-2, 04 결정안 2절).
-- 학생은 같은 검토 항목에 고친 PDF와 바뀐 곳(설명·먼저 볼 위치)을 붙여 다음 차수를 만든다.
-- 서버는 같은 연구의 PDF인지, 같은 항목의 최신 차수에서 이어 가는지 확인한다. 지난 차수의 파일·이유·응답은 그대로 둔다.
-- 링크는 그대로다. 학생이 같은 링크를 다시 전하면 교수님은 최신 차수로 들어온다.
create function public.rms_recheck_manuscript(p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare
  v_request public.rms_review_requests;
  v_item public.rms_review_items;
  v_latest public.rms_review_rounds;
  v_round public.rms_review_rounds;
  v_file jsonb;
  v_material jsonb;
  v_description text;
  v_location text;
  v_cached jsonb;
  v_response jsonb;
begin
  perform public.rms_assert_session();
  select * into v_request from public.rms_review_requests where id=(p_input->>'requestId')::uuid for update;
  if v_request.id is null or v_request.professor_id=auth.uid() or not public.rms_can_edit_research(v_request.research_id) then
    raise exception '이 검토를 변경할 수 없습니다.' using errcode='42501';
  end if;
  v_cached:=public.rms_idempotency_read('recheck_manuscript',p_input);
  if v_cached is not null then return v_cached; end if;
  if v_request.status<>'shared' then
    raise exception '공유 중인 검토에서 재확인을 요청해 주세요.' using errcode='22023';
  end if;
  -- 첫 원고 항목(수정 결과 없음)만 받는다. 수정 결과 항목은 rms_recheck가 맡는다.
  select * into v_item from public.rms_review_items
    where id=(p_input->>'itemId')::uuid and request_id=v_request.id and result_id is null for update;
  if v_item.id is null then
    raise exception '첫 원고 항목에서 다시 검토를 요청해 주세요.' using errcode='22023';
  end if;
  -- 학생이 보고 있던 차수가 최신이어야 한다. 다른 창에서 이미 다음 차수를 만들었으면 멈춘다.
  select * into v_latest from public.rms_review_rounds where item_id=v_item.id order by number desc limit 1;
  if v_latest.id is distinct from (p_input->>'afterRoundId')::uuid then
    raise exception '새 검토 차수가 있어요. 새로고침한 뒤 다시 시도해 주세요.' using errcode='PT409';
  end if;
  if jsonb_typeof(p_input->'description') is distinct from 'string' or btrim(p_input->>'description')='' then
    raise exception '바뀐 곳을 적어 주세요.' using errcode='22023';
  end if;
  v_description:=btrim(p_input->>'description');
  if length(v_description)>2000 then
    raise exception '바뀐 곳은 2000자까지 적을 수 있어요.' using errcode='22023';
  end if;
  v_location:=btrim(public.rms_optional_text(p_input,'location',200));
  v_file:=public.rms_require_record((p_input->>'versionId')::uuid,v_request.research_id,'versions');
  v_material:=public.rms_require_record((v_file->>'materialId')::uuid,v_request.research_id,'materials');
  if nullif(v_material->>'archivedAt','') is not null or nullif(v_file->>'archivedAt','') is not null
     or lower(v_file->>'mimeType') is distinct from 'application/pdf'
     or not public.rms_file_exists('research-files',v_file->>'storagePath',null,null) then
    raise exception '근거 파일을 찾을 수 없습니다. 파일을 확인해 주세요.' using errcode='22023';
  end if;
  if v_file->>'id' is not distinct from v_latest.snapshot->>'versionId' then
    raise exception '지난 차수와 같은 파일이에요. 고친 PDF를 골라 주세요.' using errcode='22023';
  end if;
  insert into public.rms_review_rounds(request_id,item_id,number,snapshot) values(v_request.id,v_item.id,v_latest.number+1,
    jsonb_build_object('title',v_item.title,'description',v_description,'feedbackExcerpt','','location',v_location,
      'versionId',v_file->>'id','fileName',v_file->>'fileName','storagePath',v_file->>'storagePath',
      'version',jsonb_build_object('id',v_file->'id','materialId',v_file->'materialId',
        'researchId',v_request.research_id,'number',v_file->'number','fileName',v_file->'fileName',
        'storagePath',v_file->'storagePath','mimeType',v_file->'mimeType','size',v_file->'size',
        'createdAt',v_file->'createdAt','updatedAt',v_file->'updatedAt')))
    returning * into v_round;
  update public.rms_review_requests set updated_at=clock_timestamp() where id=v_request.id;
  v_response:=(v_round.snapshot-'version')||jsonb_build_object('id',v_round.id,'requestId',v_round.request_id,
    'itemId',v_round.item_id,'number',v_round.number,'createdAt',v_round.created_at);
  perform public.rms_idempotency_write('recheck_manuscript',p_input,v_response);
  return v_response;
end $$;

revoke all on function public.rms_recheck_manuscript(jsonb) from public, anon, authenticated;
grant execute on function public.rms_recheck_manuscript(jsonb) to authenticated, service_role;
