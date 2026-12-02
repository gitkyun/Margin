-- Assigned reviewers keep only the recipient permissions, even when they edit the research.
create or replace function public.rms_can_read_request(p_id uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public,auth as $$
 select public.rms_is_allowed() and exists (
  select 1 from public.rms_review_requests q
  join public.rms_researches r on r.id=q.research_id
  where q.id=p_id and nullif(r.data->>'deletedAt','') is null
  and case
   when q.professor_id=auth.uid() then q.status='shared'
   else public.rms_can_edit_research(q.research_id)
  end
 )
$$;

create or replace function public.rms_recheck(p_input jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v_request public.rms_review_requests; v_item public.rms_review_items; v_result uuid:=(p_input->>'resultId')::uuid; v_number integer; v_round public.rms_review_rounds; v_cached jsonb; v_response jsonb;
begin
 perform public.rms_assert_session();
 select * into v_request from public.rms_review_requests where id=(p_input->>'requestId')::uuid for update;
 if v_request.id is null or v_request.professor_id=auth.uid() or not public.rms_can_edit_research(v_request.research_id) then
  raise exception '이 검토를 변경할 수 없습니다.' using errcode='42501';
 end if;
 v_cached:=public.rms_idempotency_read('recheck',p_input);
 if v_cached is not null then return v_cached; end if;
 if v_request.status<>'shared' then raise exception '공유 중인 검토에서 재확인을 요청해 주세요.' using errcode='22023'; end if;
 select * into v_item from public.rms_review_items where id=(p_input->>'itemId')::uuid and request_id=v_request.id for update;
 if v_item.id is null or v_item.result_id is distinct from v_result then raise exception '같은 항목의 수정 결과를 선택해 주세요.' using errcode='22023'; end if;
 select coalesce(max(number),0)+1 into v_number from public.rms_review_rounds where item_id=v_item.id;
 insert into public.rms_review_rounds(request_id,item_id,number,snapshot) values(v_request.id,v_item.id,v_number,public.rms_build_snapshot(v_result,v_request.research_id)) returning * into v_round;
 update public.rms_review_requests set updated_at=clock_timestamp() where id=v_request.id;
 v_response:=(v_round.snapshot-'version')||jsonb_build_object('id',v_round.id,'requestId',v_round.request_id,'itemId',v_round.item_id,'number',v_round.number,'createdAt',v_round.created_at);
 perform public.rms_idempotency_write('recheck',p_input,v_response);
 return v_response;
end $$;

create or replace function public.rms_set_sharing(p_input jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v public.rms_review_requests; v_prof uuid;
begin
 perform public.rms_assert_session();
 select * into v from public.rms_review_requests where id=(p_input->>'requestId')::uuid for update;
 if v.id is null or v.professor_id=auth.uid() or not public.rms_can_edit_research(v.research_id) then
  raise exception '공유 설정을 변경할 수 없습니다.' using errcode='42501';
 end if;
 if p_input->>'status' not in ('shared','stopped') or p_input->>'status' is null then raise exception '공유 상태를 확인해 주세요.' using errcode='22023'; end if;
 v_prof:=v.professor_id;
 if nullif(btrim(p_input->>'professorEmail'),'') is not null and lower(btrim(p_input->>'professorEmail'))<>v.professor_email then v_prof:=public.rms_professor_id(p_input->>'professorEmail'); end if;
 update public.rms_review_requests set status=p_input->>'status',professor_id=v_prof,professor_email=case when v_prof<>v.professor_id then lower(btrim(p_input->>'professorEmail')) else v.professor_email end,updated_at=clock_timestamp() where id=v.id returning * into v;
 return public.rms_request_json(v);
end $$;
