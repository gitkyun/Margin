create function public.rms_restore_document_version(p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.rms_assert_session();
  v_document public.rms_records;
  v_source jsonb;
  v_latest jsonb;
  v_before jsonb;
  v_saved jsonb;
  v_backup_id uuid := gen_random_uuid();
  v_stamp timestamptz := clock_timestamp();
  v_visibility text;
begin
  if nullif(p_input->>'requestKey', '') is null then
    raise exception '복원 요청 번호가 필요합니다.' using errcode = '22023';
  end if;

  select * into v_document from public.rms_records
    where id = (p_input->>'documentId')::uuid and kind = 'documents' for update;
  if not found or nullif(v_document.data->>'archivedAt', '') is not null
    or not public.rms_can_edit_research(v_document.research_id)
    or not public.rms_can_read_record(v_document.id) then
    raise exception '이 문서를 복원할 수 없습니다.' using errcode = '42501';
  end if;
  v_source := public.rms_require_record(
    (p_input->>'versionId')::uuid, v_document.research_id, 'documentVersions');
  if v_source->>'documentId' is distinct from v_document.id::text then
    raise exception '이 문서의 버전을 선택해 주세요.' using errcode = '22023';
  end if;

  if public.rms_idempotency_read('restore_document_version', p_input) is not null then
    return v_document.data;
  end if;
  if p_input->>'baseUpdatedAt' is distinct from v_document.data->>'updatedAt' then
    raise exception '다른 창에서 문서가 바뀌었습니다.' using errcode = '40001';
  end if;
  v_visibility := coalesce(v_document.data->>'visibility', 'private');
  v_before := coalesce(p_input->'draft', v_document.data);
  if p_input ? 'draft' then
    if v_before->>'visibility' is distinct from v_visibility then
      raise exception '공개 범위를 저장한 뒤 복원해 주세요.' using errcode = '40001';
    end if;
    perform public.rms_required_text(v_before, 'title', 300);
    perform public.rms_optional_text(v_before, 'text', 150000);
    if jsonb_typeof(v_before->'content') is distinct from 'object'
      or jsonb_typeof(v_before->'text') is distinct from 'string' then
      raise exception '문서 형식을 확인해 주세요.' using errcode = '22023';
    end if;
  end if;

  -- Use the same numbering lock as ordinary document version saves.
  perform pg_advisory_xact_lock(hashtextextended(
    v_document.research_id::text || ':doc:' || v_document.id::text, 0));
  select data into v_latest from public.rms_records
    where kind = 'documentVersions' and research_id = v_document.research_id
      and data->>'documentId' = v_document.id::text
    order by (data->>'number')::integer desc limit 1;
  if v_latest is null
    or v_latest->'title' is distinct from v_before->'title'
    or v_latest->'content' is distinct from v_before->'content'
    or v_latest->'text' is distinct from v_before->'text'
    or coalesce(v_latest->>'snapshotVisibility', v_visibility) <> v_visibility then
    v_before := jsonb_build_object(
      'id', v_backup_id, 'researchId', v_document.research_id,
      'documentId', v_document.id, 'number', coalesce((v_latest->>'number')::integer, 0) + 1,
      'title', v_before->'title', 'content', v_before->'content', 'text', v_before->'text',
      'visibility', v_visibility, 'snapshotVisibility', v_visibility,
      'createdBy', v_user, 'updatedBy', v_user, 'createdAt', v_stamp, 'updatedAt', v_stamp);
    if octet_length(v_before::text) > 1048576 then
      raise exception '기록 용량이 너무 큽니다.' using errcode = '22023';
    end if;
    insert into public.rms_records(id, research_id, kind, data, created_at, updated_at)
      values (v_backup_id, v_document.research_id, 'documentVersions', v_before, v_stamp, v_stamp);
  end if;

  v_saved := public.rms_save_record('documents', v_document.data || jsonb_build_object(
    'title', v_source->'title', 'content', v_source->'content', 'text', v_source->'text'));
  perform public.rms_save_record('documentVersions', jsonb_build_object(
    'id', gen_random_uuid(), 'researchId', v_document.research_id, 'documentId', v_document.id,
    'title', v_saved->'title', 'content', v_saved->'content', 'text', v_saved->'text',
    'visibility', v_visibility, 'snapshotVisibility', v_visibility));

  perform public.rms_idempotency_write('restore_document_version', p_input, 'true'::jsonb);
  return v_saved;
end;
$$;

revoke all on function public.rms_restore_document_version(jsonb) from public, anon, authenticated;
grant execute on function public.rms_restore_document_version(jsonb) to authenticated;
