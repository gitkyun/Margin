-- AI 사용량을 주간·월간 % 막대로 보여 주기(D-PRD-29). 읽기 전용 필드만 더합니다.
-- 추가만 합니다. 예약·정산·지급 함수(rms_ai_reserve_credits·rms_ai_settle_credits·rms_ai_credit_grant 등)와
-- 월 한도 규칙은 그대로이고, 주간 제한은 만들지 않습니다(주간 막대는 월 한도 ÷ 4를 기준으로 한 안내).
--
-- rms_ai_credit_summary가 돌려주는 값에 다섯을 더합니다. rms_ai_usage()가 이 함수를 그대로 부르므로 브라우저에도 같이 갑니다.
--  * monthlyReserved: 예약 중 월 기본분에서 잡은 몫. 기존 reserved는 추가 지급분 예약까지 합친 값이라
--    월 막대(used + monthlyReserved) / allowance에는 이 값을 씁니다.
--  * weekStart: 이번 주 시작(UTC 월요일 0시 = 한국 시간 월요일 오전 9시). 월 초기화(매월 1일 UTC)와 같은 시각에 맞춥니다.
--    weekResetsAt: 다음 주 시작(weekStart + 7일).
--  * weekUsed: 이번 주에 시작한 실행 중 정산한 금액(반환한 실행은 0). 사용량은 정산한 값만 보이므로(AGENTS.md)
--    아직 정산하지 않은 예약은 weekReserved로 따로 돌려줍니다.
--    월 기본분과 추가 지급분을 가리지 않은 전체 사용량이고, 실행 시작(예약) 시각으로 주를 정합니다.
--    지난달에 시작해 이번 주에 걸친 실행도 이번 주에 셉니다(달이 바뀌어도 주는 그대로).
-- 기존 필드(balance·allowance·reserved·used·grant·resetsAt·ledger)는 그대로입니다.

create or replace function public.rms_ai_credit_summary(p_user_id uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,auth
as $$
declare v_period timestamptz:=public.rms_ai_credit_period(); b public.rms_ai_credit_balances; v_allow numeric:=public.rms_ai_credit_allowance();
 v_used numeric:=0; v_mres numeric:=0; v_ledger jsonb;
 v_week timestamptz:=date_trunc('week',clock_timestamp() at time zone 'UTC') at time zone 'UTC'; v_week_used numeric:=0; v_week_res numeric:=0;
begin
 select * into b from public.rms_ai_credit_balances where user_id=p_user_id;
 if found and b.period_start>=v_period then v_used:=b.monthly_used; v_mres:=b.monthly_reserved; end if;
 select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',id,'createdAt',created_at,'amount',amount,'kind',kind,'model',model,'runId',run_id)) order by created_at desc,id desc),'[]') into v_ledger
 from (select * from public.rms_ai_credit_ledger where user_id=p_user_id and kind<>'reserve' order by created_at desc,id desc limit 50) l;
 select coalesce(sum(case when h.status='settled' then coalesce(h.charged,0) else 0 end),0),
        coalesce(sum(case when h.status='reserved' then h.reserved else 0 end),0) into v_week_used,v_week_res
 from public.rms_ai_credit_holds h where h.user_id=p_user_id and h.created_at>=v_week;
 return jsonb_build_object('balance',v_allow-v_used-v_mres+coalesce(b.grant_balance-b.grant_reserved,0),'allowance',v_allow,'reserved',v_mres+coalesce(b.grant_reserved,0),'used',v_used,
  'grant',coalesce(b.grant_balance,0),'resetsAt',(date_trunc('month',v_period at time zone 'UTC')+interval '1 month') at time zone 'UTC','ledger',v_ledger,
  'monthlyReserved',v_mres,'weekUsed',v_week_used,'weekReserved',v_week_res,'weekStart',v_week,'weekResetsAt',v_week+interval '7 days');
end $$;

-- create or replace는 권한을 그대로 두지만, 원래 파일과 같은 경계를 한 번 더 적어 둡니다(브라우저는 rms_ai_usage()로만 읽음).
revoke all on function public.rms_ai_credit_summary(uuid) from public,anon,authenticated;
