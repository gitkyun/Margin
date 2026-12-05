-- 교수 수정 제안의 처리 상태 답글은 검토를 보낸 쪽만 남긴다(QA-66). 추가만 합니다: 함수 하나와 트리거 하나.
-- 처리 상태는 제안 댓글의 답글 본문 첫머리 꼬리표(`[suggest-status:applied|declined]`)로 저장한다
-- (docs/product/spec-professor-suggestions-2026-12-02.md 7절). 지금까지는 꼬리표만 맞으면 지정 교수도
-- 같은 답글을 남겨 학생 처리 상태를 바꿀 수 있었다.
-- 보낸 쪽 = 그 연구의 소유자·활성 멤버이면서 이 요청의 지정 교수가 아닌 사람(rms_recheck·rms_set_sharing과 같은 기준).
-- 새 답글(rms_comment)과 본문 고치기(rms_update_comment) 둘 다 막는다. 삭제는 본문을 '(삭제한 댓글)'로 바꾸므로 걸리지 않는다.
create or replace function public.rms_guard_suggestion_status() returns trigger language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v_request public.rms_review_requests;
begin
 if new.body !~ '^\s*\[suggest-status:(applied|declined)\]' then return new; end if;
 select q.* into v_request from public.rms_review_rounds r join public.rms_review_requests q on q.id=r.request_id where r.id=new.round_id;
 if new.parent_id is null
  or v_request.id is null
  or v_request.professor_id is not distinct from new.user_id
  or not public.rms_member_access(v_request.research_id,new.user_id) then
  raise exception '수정 제안의 처리 상태는 검토를 보낸 쪽만 남길 수 있어요.' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function public.rms_guard_suggestion_status() from public,anon,authenticated;
create trigger rms_review_comments_suggestion_status before insert or update of body on public.rms_review_comments for each row execute function public.rms_guard_suggestion_status();
