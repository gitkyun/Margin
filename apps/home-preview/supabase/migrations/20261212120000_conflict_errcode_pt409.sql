-- 낙관적 잠금 충돌을 40001이 아니라 PT409로 알린다.
--
-- PostgREST는 SQLSTATE 40001을 직렬화 실패로 보고 같은 요청을 끝없이 다시 실행한다.
-- 2026-12-12 운영에서 이런 요청이 초당 약 500회씩 쌓였고, 학생 화면에는 충돌 안내 대신
-- 25초 뒤 "서버 응답이 늦어" 안내만 떴다. PT409는 PostgREST가 HTTP 409로 바로 돌려준다.
--
-- 대상: public 함수 본문에서 직접 쓴 `errcode='40001'`뿐이다(운영 기준 rms_save_record 3곳,
-- rms_restore_document_version 2곳, rms_respond·rms_save_preparation·rms_save_research 각 1곳).
-- Postgres가 스스로 내는 진짜 직렬화 실패는 건드리지 않는다.
-- 함수 본문을 다시 복사하지 않고 지금 정의를 읽어 그 부분만 바꾼다. CREATE OR REPLACE라서
-- 소유자·권한·SECURITY DEFINER·search_path 설정은 그대로 남는다.
do $$
declare
  fn record;
  def text;
begin
  for fn in
    select p.oid
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind = 'f'
      and p.prosrc ~ 'errcode\s*=\s*''40001'''
  loop
    def := pg_get_functiondef(fn.oid);
    def := regexp_replace(def, 'errcode\s*=\s*''40001''', 'errcode=''PT409''', 'g');
    execute def;
  end loop;

  if exists (
    select 1 from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prosrc ~ 'errcode\s*=\s*''40001'''
  ) then
    raise exception 'errcode 40001이 남아 있습니다.';
  end if;
end
$$;
