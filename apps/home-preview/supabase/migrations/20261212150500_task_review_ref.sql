-- 교수님 의견에서 옮긴 할 일(07 최종 기획안 3-1의 10). 할 일의 reviewRef는 같은 연구의 검토 요청·차수·응답을
-- 함께 가리켜야 한다. 남의 연구 검토나 서로 맞지 않는 차수·응답을 가리키는 값은 저장하지 않는다.
-- 이미 저장된 값은 다시 검사하지 않고, 이번 저장에서 바뀐 값만 검사한다. 추가만 하는 마이그레이션이다.

create or replace function public.rms_check_task_review_ref()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare
  v_ref jsonb:=new.data->'reviewRef';
  v_uuid constant text:='^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  if new.kind<>'tasks' or v_ref is null or jsonb_typeof(v_ref)='null' then return new; end if;
  if tg_op='UPDATE' and old.data->'reviewRef' is not distinct from v_ref then return new; end if;
  if jsonb_typeof(v_ref)<>'object' or (v_ref-'requestId'-'roundId'-'responseId'-'page')<>'{}'::jsonb
     or coalesce(v_ref->>'requestId','')!~v_uuid or coalesce(v_ref->>'roundId','')!~v_uuid
     or coalesce(v_ref->>'responseId','')!~v_uuid then
    raise exception '연결할 검토 의견을 확인해 주세요.' using errcode='22023';
  end if;
  if v_ref ? 'page' and (jsonb_typeof(v_ref->'page')<>'number' or (v_ref->>'page')!~'^[0-9]{1,6}$'
     or (v_ref->>'page')::integer not between 1 and 100000) then
    raise exception '쪽 번호를 확인해 주세요.' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.rms_review_requests q
    join public.rms_review_rounds r on r.request_id=q.id
    join public.rms_review_responses s on s.round_id=r.id
    where q.id=(v_ref->>'requestId')::uuid and r.id=(v_ref->>'roundId')::uuid
      and s.id=(v_ref->>'responseId')::uuid and q.research_id=new.research_id
  ) then
    raise exception '연결할 검토 의견을 찾을 수 없습니다.' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function public.rms_check_task_review_ref() from public, anon, authenticated;

create trigger rms_task_review_ref before insert or update of data on public.rms_records
  for each row execute function public.rms_check_task_review_ref();
