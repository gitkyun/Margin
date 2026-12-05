-- QA-32: 연구 편집자이면서 그 검토 요청의 받는 교수(겸직)인 사람은 공유가 중지되면
-- 요청·항목·차수를 받지 못해요. 그러면 화면이 그 수정 결과를 '아직 검토 요청 전'으로
-- 보고 [검토 요청 만들기]를 내밀어 다른 교수에게 다시 보낼 수 있었어요.
-- 이 함수는 그 사람이 지금 볼 수 없는 요청에 담긴 수정 결과의 id와 요청 상태만 알려 줘요.
-- 요청 제목·응답·댓글·파일은 돌려주지 않아요. 수정 결과 자체는 편집자가 이미 읽을 수 있는 기록이에요.
create or replace function public.rms_hidden_review_results() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,auth as $$
begin
 perform public.rms_assert_session();
 return (
  select coalesce(jsonb_agg(jsonb_build_object('resultId',i.result_id,'status',q.status) order by i.result_id),'[]')
  from public.rms_review_items i
  join public.rms_review_requests q on q.id=i.request_id
  where q.professor_id=auth.uid()
   and public.rms_can_edit_research(q.research_id)
   and not public.rms_can_read_request(q.id)
 );
end $$;
revoke all on function public.rms_hidden_review_results() from public, anon, authenticated;
grant execute on function public.rms_hidden_review_results() to authenticated, service_role;
