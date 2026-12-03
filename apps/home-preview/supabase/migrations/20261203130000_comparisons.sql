-- 선행연구 비교표(기획서 5.D, 7단계). 작성자만 보는 비공개 기록 'comparisons'.
-- 20261203001000_citation_checks.sql의 함수 정의를 그대로 옮기고 종류 목록에 comparisons만 더했습니다.
alter table public.rms_records drop constraint rms_records_kind_check;
alter table public.rms_records add constraint rms_records_kind_check check(kind in ('meetings','feedback','plans','tasks','questions','decisions','materials','versions','results','documents','documentVersions','folders','phases','milestones','recordings','conversations','attachments','aiCandidates','privateNotes','citationChecks','comparisons'));

create or replace function public.rms_record_access(p_id uuid,p_user uuid) returns boolean language plpgsql stable security definer set search_path=pg_catalog,public,auth as $$
declare r public.rms_records;
begin
 select * into r from public.rms_records where id=p_id;
 if r.id is null or not public.rms_member_access(r.research_id,p_user) then return false; end if;
 if r.kind='versions' then return public.rms_record_access((r.data->>'materialId')::uuid,p_user); end if;
 if r.kind='documentVersions' then return public.rms_record_access((r.data->>'documentId')::uuid,p_user); end if;
 if r.kind='comparisons' then return r.data->>'createdBy'=p_user::text; end if;
 if r.kind='citationChecks' then
  return r.data->>'createdBy'=p_user::text and public.rms_record_access((r.data->>'documentId')::uuid,p_user);
 end if;
 return r.data->>'createdBy'=p_user::text or (r.kind not in ('conversations','aiCandidates','attachments','privateNotes') and r.data->>'visibility'='shared');
end $$;

create or replace function public.rms_save_record(p_kind text,p_value jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth,storage as $$
declare v_uid uuid:=public.rms_assert_session(); v_id uuid; v_research uuid; v_old public.rms_records; v jsonb; v_link jsonb; v_memo jsonb; v_quote text; v_stamp timestamptz:=clock_timestamp(); v_path text; v_position integer; v_author uuid; v_visibility text; v_note text; v_parent jsonb;
begin
 if p_kind not in ('meetings','feedback','plans','tasks','questions','decisions','materials','versions','results','documents','documentVersions','folders','phases','milestones','recordings','conversations','attachments','aiCandidates','privateNotes','citationChecks','comparisons') then raise exception '기록 유형을 확인해 주세요.' using errcode='22023'; end if;
 if jsonb_typeof(p_value) is distinct from 'object' then raise exception '기록 입력을 확인해 주세요.' using errcode='22023'; end if;
 v_id:=(p_value->>'id')::uuid; v_research:=(p_value->>'researchId')::uuid;
 if v_id is null or not public.rms_can_edit_research(v_research) then raise exception '이 기록을 변경할 수 없습니다.' using errcode='42501'; end if;
 -- Retries for the same new version must wait before testing whether it exists.
 if p_kind='versions' then perform pg_advisory_xact_lock(hashtextextended(v_research::text||':version:'||v_id::text,0)); end if;
 select * into v_old from public.rms_records where id=v_id for update;
 if found then
  if not public.rms_can_read_record(v_id) then raise exception '이 기록에 접근할 수 없습니다.' using errcode='42501'; end if;
  if v_old.research_id<>v_research or v_old.kind<>p_kind then raise exception '다른 연구의 기록으로 바꿀 수 없습니다.' using errcode='42501'; end if;
  if p_kind in ('versions','documentVersions') then
   if (p_value-'createdAt'-'updatedAt'-'number'-'createdBy'-'updatedBy'-'visibility')=(v_old.data-'createdAt'-'updatedAt'-'number'-'createdBy'-'updatedBy'-'visibility') then return v_old.data; end if;
   raise exception '보존 파일은 덮어쓸 수 없습니다. 새 버전을 추가해 주세요.' using errcode='22023';
  end if;
  if p_kind<>'feedback' and (p_value-'createdAt'-'updatedAt'-'memoRevision'-'sourceStart'-'sourceEnd')=(v_old.data-'createdAt'-'updatedAt'-'memoRevision'-'sourceStart'-'sourceEnd') then return v_old.data; end if;
  if p_value->>'updatedAt' is distinct from v_old.data->>'updatedAt' then raise exception '다른 창에서 기록이 변경되었습니다. 작성 내용을 유지하고 새로 불러와 주세요.' using errcode='40001'; end if;
 end if;

 v_author:=coalesce((v_old.data->>'createdBy')::uuid,v_uid);
 v_visibility:=coalesce(p_value->>'visibility',v_old.data->>'visibility',case when p_kind in ('meetings','plans','documents','materials','recordings','conversations','attachments','aiCandidates','privateNotes','citationChecks','comparisons') then 'private' else 'shared' end);
 if v_visibility not in ('private','shared') then raise exception '공개 범위를 확인해 주세요.' using errcode='22023'; end if;
 if p_kind in ('conversations','attachments','aiCandidates','privateNotes','citationChecks','comparisons') then v_visibility:='private'; end if;
 if v_old.id is not null and v_author<>v_uid and v_visibility is distinct from v_old.data->>'visibility' then raise exception '작성자만 공개 범위를 변경할 수 있습니다.' using errcode='42501'; end if;
 v:=(p_value-'createdAt'-'updatedAt'-'createdBy'-'updatedBy')||jsonb_build_object('createdBy',v_author,'updatedBy',v_uid,'visibility',v_visibility);
 if p_kind='feedback' then v_note:=public.rms_optional_text(v,'notes',20000); v:=jsonb_set(v,'{notes}','""'); end if;
 if p_kind='tasks' and nullif(v->>'assigneeId','') is not null and not public.rms_member_access(v_research,(v->>'assigneeId')::uuid) then raise exception '참여 중인 연구자를 담당자로 선택해 주세요.' using errcode='22023'; end if;
 if p_kind='materials' and nullif(v->>'folderId','') is not null then perform public.rms_require_record((v->>'folderId')::uuid,v_research,'folders'); end if;

 case p_kind
 when 'meetings' then
  perform public.rms_required_text(v,'title',200); perform public.rms_optional_text(v,'memo',50000); perform public.rms_optional_text(v,'goal',5000);
  if v->>'status' not in ('preparing','recording','recorded','cancelled') or v->>'status' is null then raise exception '미팅 상태를 확인해 주세요.' using errcode='22023'; end if;
  if nullif(v->>'date','') is not null then if v->>'date' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception '미팅 날짜를 확인해 주세요.' using errcode='22023'; end if; perform (v->>'date')::date; end if;
  if nullif(v->>'time','') is not null and (nullif(v->>'date','') is null or v->>'time' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then raise exception '미팅 시각을 확인해 주세요.' using errcode='22023'; end if;
  perform public.rms_validate_refs(v,'taskIds',v_research,'tasks'); perform public.rms_validate_refs(v,'versionIds',v_research,'versions'); perform public.rms_validate_refs(v,'questionIds',v_research,'questions');
  v:=v||jsonb_build_object('memoRevision',case when v_old.id is null then 1 when coalesce(v_old.data->>'memo','') is distinct from coalesce(v->>'memo','') then coalesce((v_old.data->>'memoRevision')::integer,1)+1 else coalesce((v_old.data->>'memoRevision')::integer,1) end);
 when 'feedback' then
  perform public.rms_required_text(v,'title',200); perform public.rms_required_text(v,'body',20000); perform public.rms_optional_text(v,'notes',20000);
  if v->>'status' not in ('unprocessed','in_progress','recorded','held','unchanged') or v->>'status' is null then raise exception '피드백 처리 상태를 확인해 주세요.' using errcode='22023'; end if;
  if nullif(v->>'meetingId','') is not null then v_memo:=public.rms_require_record((v->>'meetingId')::uuid,v_research,'meetings'); end if;
  v_quote:=public.rms_optional_text(v,'sourceQuote',20000);
  if v_old.id is not null and nullif(v_old.data->>'sourceQuote','') is not null then
   v:=v-'sourceQuote'-'sourceStart'-'sourceEnd'-'sourceMemoRevision'-'meetingId';
   v:=v||jsonb_build_object('sourceQuote',v_old.data->'sourceQuote','sourceStart',v_old.data->'sourceStart','sourceEnd',v_old.data->'sourceEnd','sourceMemoRevision',v_old.data->'sourceMemoRevision','meetingId',v_old.data->'meetingId');
  elsif v_quote<>'' then
   if v_memo is null or strpos(v_memo->>'memo',v_quote)=0 or (v->>'sourceMemoRevision')::integer is distinct from (v_memo->>'memoRevision')::integer then raise exception '원문이 변경되었거나 발췌를 찾을 수 없습니다. 원문을 다시 선택해 주세요.' using errcode='40001'; end if;
   v_position:=public.rms_utf16_length(substr(v_memo->>'memo',1,strpos(v_memo->>'memo',v_quote)-1));
   v:=v||jsonb_build_object('sourceStart',v_position,'sourceEnd',v_position+public.rms_utf16_length(v_quote));
  end if;
 when 'plans' then
  v_link:=public.rms_require_record((v->>'feedbackId')::uuid,v_research,'feedback');
  perform public.rms_required_text(v,'title',200); perform public.rms_required_text(v,'method',20000); perform public.rms_optional_text(v,'expectedResult',10000); perform public.rms_optional_text(v,'assumptions',10000); perform public.rms_optional_text(v,'requiredMaterials',10000);
  if v->>'status' not in ('suggested','saved','cancelled') or v->>'status' is null or jsonb_typeof(v->'suggestedTasks') is distinct from 'array' then raise exception '수정 방안 입력을 확인해 주세요.' using errcode='22023'; end if;
  v_quote:=public.rms_optional_text(v,'sourceQuote',20000); if v_quote<>'' and strpos(coalesce(v_link->>'body',''),v_quote)=0 and strpos(coalesce(v_link->>'sourceQuote',''),v_quote)=0 then raise exception '방안의 원문 발췌를 확인해 주세요.' using errcode='22023'; end if;
 when 'tasks' then
  perform public.rms_required_text(v,'title',300); perform public.rms_optional_text(v,'description',20000);
  if v->>'status' not in ('todo','doing','done') or v->>'status' is null or v->>'priority' not in ('high','normal','low') or v->>'priority' is null then raise exception '작업 상태·우선순위를 확인해 주세요.' using errcode='22023'; end if;
  if nullif(v->>'dueDate','') is not null then if v->>'dueDate' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception '작업 기한을 확인해 주세요.' using errcode='22023'; end if; perform (v->>'dueDate')::date; end if;
  perform public.rms_validate_refs(v,'feedbackIds',v_research,'feedback'); if nullif(v->>'planId','') is not null then perform public.rms_require_record((v->>'planId')::uuid,v_research,'plans'); end if;
 when 'questions' then
  perform public.rms_required_text(v,'text',10000); if v->>'status' not in ('open','resolved') or v->>'status' is null then raise exception '질문 상태를 확인해 주세요.' using errcode='22023'; end if;
  if nullif(v->>'meetingId','') is not null then perform public.rms_require_record((v->>'meetingId')::uuid,v_research,'meetings'); end if;
 when 'decisions' then perform public.rms_required_text(v,'text',10000); perform public.rms_require_record((v->>'meetingId')::uuid,v_research,'meetings');
 when 'materials' then
  perform public.rms_required_text(v,'title',300); if v->>'type' not in ('draft','reference','analysis','other') or v->>'type' is null then raise exception '자료 유형을 확인해 주세요.' using errcode='22023'; end if;
  if nullif(v->>'externalUrl','') is not null and (length(v->>'externalUrl')>3000 or v->>'externalUrl' !~* '^https?://[^[:space:]]+$') then raise exception 'http 또는 https 외부 주소를 입력해 주세요.' using errcode='22023'; end if;
 when 'versions' then
  perform public.rms_require_record((v->>'materialId')::uuid,v_research,'materials'); perform public.rms_required_text(v,'fileName',300);
  -- Serialize per material, so stale clients cannot reuse the same version label.
  perform pg_advisory_xact_lock(hashtextextended(v_research::text||':'||(v->>'materialId'),0));
  v:=v||jsonb_build_object('number',(select coalesce(max((r.data->>'number')::integer),0)+1 from public.rms_records r where r.kind='versions' and r.research_id=v_research and r.data->>'materialId'=v->>'materialId'));
  if v->>'mimeType' is distinct from 'application/pdf' or lower(v->>'fileName') !~ '\.pdf$' or (v->>'number')::integer is null or (v->>'number')::integer<1 or (v->>'size')::bigint is null or (v->>'size')::bigint not between 1 and 524288000 then raise exception '500MB 이하의 PDF 파일을 등록해 주세요.' using errcode='22023'; end if;
  v_path:=v_uid::text||'/'||v_research::text||'/'||v_id::text||'.pdf'; if v->>'storagePath' is distinct from v_path then raise exception '파일 경로를 확인해 주세요.' using errcode='22023'; end if;
  if not public.rms_file_exists('research-files',v_path,(v->>'size')::bigint,'application/pdf') then raise exception '파일 업로드를 완료한 뒤 연결해 주세요.' using errcode='22023'; end if;
 when 'results' then
  perform public.rms_required_text(v,'title',300); perform public.rms_required_text(v,'description',20000); perform public.rms_optional_text(v,'location',1000);
  if v->>'kind' not in ('document','other') or v->>'kind' is null then raise exception '수정 결과 유형을 확인해 주세요.' using errcode='22023'; end if;
  perform public.rms_validate_refs(v,'feedbackIds',v_research,'feedback'); perform public.rms_validate_refs(v,'taskIds',v_research,'tasks');
  if nullif(v->>'versionId','') is not null then perform public.rms_require_record((v->>'versionId')::uuid,v_research,'versions'); end if;

 when 'documents' then
  perform public.rms_required_text(v,'title',300); perform public.rms_optional_text(v,'text',150000);
  if v->>'type' not in ('plan','manuscript','note') or jsonb_typeof(v->'content') is distinct from 'object' then raise exception '문서 형식을 확인해 주세요.' using errcode='22023'; end if;
  v:=v||jsonb_build_object('revision',coalesce((v_old.data->>'revision')::integer,0)+1);
 when 'documentVersions' then
  v_parent:=public.rms_require_record((v->>'documentId')::uuid,v_research,'documents');
  perform pg_advisory_xact_lock(hashtextextended(v_research::text||':doc:'||(v->>'documentId'),0));
  perform public.rms_required_text(v,'title',300);
  if v->'content' is distinct from v_parent->'content' or v->>'text' is distinct from v_parent->>'text' then raise exception '저장한 현재 문서로 버전을 만들어 주세요.' using errcode='40001'; end if;
  v:=v||jsonb_build_object('number',(select coalesce(max((data->>'number')::integer),0)+1 from public.rms_records where kind='documentVersions' and data->>'documentId'=v->>'documentId'));
 when 'folders' then
  perform public.rms_required_text(v,'title',120);
  if nullif(v->>'parentId','') is not null then
   if v->>'parentId'=v_id::text then raise exception '자기 안으로 이동할 수 없습니다.' using errcode='22023'; end if;
   perform public.rms_require_record((v->>'parentId')::uuid,v_research,'folders');
   if exists(with recursive ancestors as(select id,data->>'parentId' parent from public.rms_records where id=(v->>'parentId')::uuid union all select r.id,r.data->>'parentId' from public.rms_records r join ancestors a on r.id::text=a.parent where r.kind='folders') select 1 from ancestors where id=v_id) then raise exception '폴더 연결에 순환이 생깁니다.' using errcode='22023'; end if;
  end if;
 when 'phases' then
  perform public.rms_required_text(v,'title',200);
  if v->>'status' not in ('planned','active','done') or (v->>'order')::integer is null then raise exception '단계 상태·순서를 확인해 주세요.' using errcode='22023'; end if;
  perform public.rms_validate_refs(v,'dependsOn',v_research,'phases');
  if v->'dependsOn' ? v_id::text then raise exception '자기 단계에 연결할 수 없습니다.' using errcode='22023'; end if;
 when 'milestones' then
  perform public.rms_required_text(v,'title',200); perform public.rms_validate_refs(v,'taskIds',v_research,'tasks'); perform public.rms_validate_refs(v,'documentIds',v_research,'documents');
  if v->>'status' not in ('planned','done') then raise exception '목표 상태를 확인해 주세요.' using errcode='22023'; end if;
 when 'recordings' then
  perform public.rms_require_record((v->>'meetingId')::uuid,v_research,'meetings'); perform public.rms_required_text(v,'title',300);
  if (v->>'duration')::numeric not between 0 and 7200 or nullif(v->>'consentAt','') is null then raise exception '녹음 시간과 동의를 확인해 주세요.' using errcode='22023'; end if;
  if v->>'mimeType' not in ('audio/webm','audio/mp4','audio/ogg') then raise exception '지원하는 음성 형식을 사용해 주세요.' using errcode='22023'; end if;
 when 'conversations' then
  perform public.rms_required_text(v,'title',200);
  if jsonb_typeof(v->'messages') is distinct from 'array' or jsonb_array_length(v->'messages')>100 or jsonb_typeof(v->'contexts') is distinct from 'array' then raise exception '대화 형식을 확인해 주세요.' using errcode='22023'; end if;
 when 'attachments' then
  perform public.rms_required_text(v,'title',300); perform public.rms_optional_text(v,'text',80000);
  if v->>'mimeType' not in ('application/pdf','text/plain','text/markdown') then raise exception 'PDF·TXT·MD를 첨부해 주세요.' using errcode='22023'; end if;
 when 'aiCandidates' then
  perform public.rms_required_text(v,'title',300);
  if v->>'status' not in ('pending','adopted','dismissed') or not exists(select 1 from public.rms_ai_runs where id=(v->>'runId')::uuid and user_id=v_uid and research_id=v_research) then raise exception 'AI 실행 출처를 확인해 주세요.' using errcode='22023'; end if;
 when 'citationChecks' then
  v_parent:=public.rms_require_record((v->>'documentId')::uuid,v_research,'documents');
  if v->>'versionId' is not null then
   v_link:=public.rms_require_record((v->>'versionId')::uuid,v_research,'documentVersions');
   if v_link->>'documentId' is distinct from v->>'documentId' then raise exception '같은 글의 버전을 선택해 주세요.' using errcode='22023'; end if;
  end if;
  perform public.rms_required_text(v,'entryText',150000);
  perform public.rms_required_text(v,'entryHash',32);
  if coalesce((v->>'entryIndex')::integer,-1)<0 or nullif(v->>'checkedAt','') is null or
    jsonb_typeof(v->'bib'->'fields') is distinct from 'array' or
    coalesce(v->'bib'->>'verdict','') not in ('match','mismatch','not-found','excluded','unverified')
  then raise exception '인용 점검 결과를 확인해 주세요.' using errcode='22023'; end if;
  perform (v->>'checkedAt')::timestamptz;
 when 'comparisons' then
  perform public.rms_required_text(v,'title',200);
  if jsonb_typeof(v->'columns') is distinct from 'array' or jsonb_array_length(v->'columns') not between 1 and 12 or
    jsonb_typeof(v->'rows') is distinct from 'array' or jsonb_array_length(v->'rows')>20
  then raise exception '비교표 형식을 확인해 주세요.' using errcode='22023'; end if;
 when 'privateNotes' then perform public.rms_optional_text(v,'body',20000);
 end case;

 if p_kind in ('recordings','attachments') then
  if split_part(v->>'storagePath','/',1)<>v_uid::text or split_part(v->>'storagePath','/',2)<>v_research::text or split_part(split_part(v->>'storagePath','/',3),'.',1)<>v_id::text or (v->>'size')::bigint not between 1 and 524288000 then raise exception '업로드 경로·용량을 확인해 주세요.' using errcode='22023'; end if;
  if not public.rms_file_exists('research-private',v->>'storagePath',(v->>'size')::bigint,v->>'mimeType') then raise exception '파일 저장을 먼저 완료해 주세요.' using errcode='22023'; end if;
 end if;
 if p_kind='tasks' and nullif(v->>'phaseId','') is not null then perform public.rms_require_record((v->>'phaseId')::uuid,v_research,'phases'); end if;
 if p_kind='milestones' and nullif(v->>'phaseId','') is not null then perform public.rms_require_record((v->>'phaseId')::uuid,v_research,'phases'); end if;
 if octet_length(v::text)>1048576 then raise exception '기록 용량이 너무 큽니다.' using errcode='22023'; end if;
 v:=v||jsonb_build_object('id',v_id,'researchId',v_research,'createdAt',coalesce(v_old.created_at,v_stamp),'updatedAt',v_stamp);
 insert into public.rms_records(id,research_id,kind,data,created_at,updated_at) values(v_id,v_research,p_kind,v,coalesce(v_old.created_at,v_stamp),v_stamp) on conflict(id) do update set data=excluded.data,updated_at=excluded.updated_at;

 if p_kind='feedback' then
  insert into public.rms_records(id,research_id,kind,data) values(md5(v_uid::text||v_id::text)::uuid,v_research,'privateNotes',jsonb_build_object('id',md5(v_uid::text||v_id::text)::uuid,'researchId',v_research,'recordId',v_id,'body',coalesce(v_note,''),'createdBy',v_uid,'updatedBy',v_uid,'visibility','private','createdAt',v_stamp,'updatedAt',v_stamp)) on conflict(id) do update set data=excluded.data;
  v:=jsonb_set(v,'{notes}',to_jsonb(coalesce(v_note,'')));
 end if;
 if p_kind not in ('privateNotes','conversations','attachments','aiCandidates','citationChecks','comparisons') then perform public.rms_emit(v_research,v_id,case when v_old.id is null then '새 기록이 추가되었습니다' else '연구 기록이 변경되었습니다' end,coalesce(v->>'title',v->>'text',''),'/r/'||v_research::text||'/'||case when p_kind='documents' then 'writing' when p_kind in ('phases','milestones') then 'planning' when p_kind='versions' then 'materials' else p_kind end||case when p_kind not in ('phases','milestones') then '/'||case when p_kind='versions' then v->>'materialId' else v_id::text end else '' end,'record'); end if;
 return v;
end $$;

create or replace function public.rms_bootstrap() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,auth as $$
declare v jsonb; k text;
begin
 perform public.rms_assert_session();
 v:=jsonb_build_object('researches',(select coalesce(jsonb_agg(data order by updated_at desc),'[]') from public.rms_researches where owner_id=auth.uid() or public.rms_can_edit_research(id)));
 foreach k in array array['meetings','feedback','plans','tasks','questions','decisions','materials','versions','results','documents','documentVersions','folders','phases','milestones','recordings','conversations','attachments','aiCandidates','citationChecks','comparisons'] loop
  v:=v||jsonb_build_object(k,(select coalesce(jsonb_agg(case when k='feedback' then r.data||jsonb_build_object('notes',coalesce((select n.data->>'body' from public.rms_records n where n.kind='privateNotes' and n.data->>'recordId'=r.id::text and n.data->>'createdBy'=auth.uid()::text),'')) else r.data end order by r.created_at),'[]') from public.rms_records r where r.kind=k and public.rms_can_read_record(r.id)));
 end loop;
 v:=jsonb_set(v,'{versions}',(v->'versions')||(select coalesce(jsonb_agg(distinct rr.snapshot->'version'),'[]') from public.rms_review_rounds rr join public.rms_review_requests q on q.id=rr.request_id where q.professor_id=auth.uid() and q.status='shared' and public.rms_can_read_request(q.id) and rr.snapshot->'version' is not null));
 return v||jsonb_build_object(
 'members',(select coalesce(jsonb_agg(jsonb_build_object('researchId',m.research_id,'userId',m.user_id,'role',m.role,'status',m.status,'name',coalesce(u.raw_user_meta_data->>'name',split_part(u.email,'@',1)),'email',u.email,'invitedBy',m.invited_by)),'[]') from public.rms_members m join auth.users u on u.id=m.user_id where m.status<>'revoked' and (m.user_id=auth.uid() or public.rms_can_edit_research(m.research_id))),
 'polls',(select coalesce(jsonb_agg(public.rms_poll_json(p.id)),'[]') from public.rms_polls p where not exists(select 1 from public.rms_researches r where r.id=p.research_id and nullif(r.data->>'deletedAt','') is not null) and (public.rms_can_edit_research(p.research_id) or exists(select 1 from public.rms_poll_participants pp where pp.poll_id=p.id and pp.user_id=auth.uid()))),
 'events',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',e.id,'researchId',e.research_id,'actorId',e.actor_id,'actorName',coalesce(u.raw_user_meta_data->>'name',split_part(u.email,'@',1)),'title',e.title,'message',e.message,'href',e.href,'kind',e.kind,'createdAt',e.created_at,'readAt',e.read_at)) order by e.created_at desc),'[]') from public.rms_events e join auth.users u on u.id=e.actor_id where e.recipient_id=auth.uid() and (public.rms_can_edit_research(e.research_id) or (e.kind='invite' and exists(select 1 from public.rms_members m where m.research_id=e.research_id and m.user_id=auth.uid() and m.status='pending')) or(e.kind='schedule' and exists(select 1 from public.rms_polls p join public.rms_poll_participants pp on pp.poll_id=p.id join public.rms_researches r on r.id=p.research_id where p.research_id=e.research_id and pp.user_id=auth.uid() and nullif(r.data->>'deletedAt','') is null))) and (e.record_id is null or public.rms_can_read_record(e.record_id))),
 'aiRuns',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',id,'researchId',research_id,'userId',user_id,'mode',mode,'model',model,'thinking',thinking,'status',status,'createdAt',created_at,'completedAt',completed_at,'error',error)) order by created_at desc),'[]') from public.rms_ai_runs where user_id=auth.uid() and public.rms_can_edit_research(research_id)),
 'reviews',(select coalesce(jsonb_agg(public.rms_request_json(r) order by r.updated_at desc),'[]') from public.rms_review_requests r where public.rms_can_read_request(r.id)),
 'reviewItems',(select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'requestId',i.request_id,'resultId',i.result_id,'title',i.title)),'[]') from public.rms_review_items i where public.rms_can_read_request(i.request_id)),
 'rounds',(select coalesce(jsonb_agg((rr.snapshot-'version')||jsonb_build_object('id',rr.id,'requestId',rr.request_id,'itemId',rr.item_id,'number',rr.number,'createdAt',rr.created_at,'createdBy',rr.created_by,'createdByName',(select coalesce(u.raw_user_meta_data->>'name',split_part(u.email,'@',1)) from auth.users u where u.id=rr.created_by)) order by rr.number),'[]') from public.rms_review_rounds rr where public.rms_can_read_request(rr.request_id)),
 'responses',(select coalesce(jsonb_agg(public.rms_response_json(r)),'[]') from public.rms_review_responses r where public.rms_can_read_round(r.round_id)),
 'comments',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',c.id,'roundId',c.round_id,'userId',c.user_id,'authorName',c.author_name,'body',c.body,'parentId',c.parent_id,'resolved',c.resolved,'createdAt',c.created_at,'editedAt',c.edited_at,'deletedAt',c.deleted_at)) order by c.created_at),'[]') from public.rms_review_comments c where public.rms_can_read_round(c.round_id)),
 'reads',(select coalesce(jsonb_agg(jsonb_build_object('roundId',r.round_id,'userId',r.user_id,'lastSeenAt',r.last_seen_at)),'[]') from public.rms_review_reads r where r.user_id=auth.uid() and public.rms_can_read_round(r.round_id)));
end $$;
