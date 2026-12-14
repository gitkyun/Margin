# Margin 서버

학생의 개인 기록과 지정 교수에게 공개한 검토를 분리한다. 연구 소유자와 활성 공동 편집자의 공동 기록, 작성자별 개인 기록은 `rms_researches`·`rms_records`에 독립 행으로 저장하고, 공개한 항목·차수·응답·댓글은 별도 테이블에 저장한다. React의 역할 선택값은 접근 권한으로 사용하지 않는다.

## 연결 준비

새 Supabase 시연 프로젝트를 사용한다. 기존 프로젝트에 적용할 경우 기존 정책·테이블과 겹치지 않는지 먼저 확인한다. 이 절은 새 프로젝트의 준비 방법이다. 현재 프로젝트의 적용 상태는 맨 아래 2026-11-05 절에 기록한다.

1. Supabase CLI에 사용자 본인이 로그인한다. 비밀번호·접근 토큰·service-role key는 채팅이나 저장소에 남기지 않는다.
2. 프로젝트를 연결하고 마이그레이션을 적용한다.

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

DB 비밀번호가 필요하면 사용자 본인이 입력하거나 로컬 비공개 환경에서 설정한다. 명령줄 인자에 실제 비밀번호를 기록하지 않는다. `supabase/config.toml`은 로컬 Auth의 공개 가입을 비활성화한다. 호스팅 프로젝트는 2026-11-10부터 초대 링크 가입을 위해 **Authentication → Sign In / Providers → Allow new users to sign up**을 켜 둔다. 가입만으로는 아무 기록도 읽거나 쓸 수 없고, 초대 코드(`rms_redeem_invite`)를 쓴 계정만 허용 목록 `rms_demo_accounts`에 들어간다. 가입 확인 메일은 2026-11-11부터 끈다(**Confirm email** 끔, Site URL `https://margin-research.pages.dev`). 호스팅 기본 메일은 팀 구성원 주소로만 시간당 2통 보내서 연구실 사람이 확인을 마칠 수 없었다. 확인을 끄면 메일 주인 확인이 없으므로, 공개 출시 전에는 SMTP를 연결하고 다시 켠다. 비밀번호 재설정 메일도 SMTP 연결 뒤에 만든다.

3. 학생·교수 계정을 미리 발급하고 허용 목록에 등록한다. 관리 콘솔에서 생성한 확인 완료 계정의 UUID를 `rms_demo_accounts.user_id`에 추가할 수도 있다. 자동 준비를 원하면 `.env.provision.example`을 Git에서 제외되는 `.env.provision.local`로 복사해 로컬에서만 값을 넣는다.

```bash
node --env-file=supabase/.env.provision.local supabase/scripts/provision-demo.mjs
node --env-file=supabase/.env.provision.local supabase/scripts/provision-demo.mjs --apply
```

스크립트는 기존 계정의 비밀번호를 바꾸지 않는다. 실제로 생성·등록하는 두 번째 실행 뒤 브라우저에서 로그인해야 확인이 끝난다. 계정은 학생과 교수에 서로 다른 이메일을 사용하고, 비밀번호는 8자 이상으로 설정한다.

4. `.env.functions.example`을 `.env.functions.local`로 복사해 Gemini 키, 모델, 허용 웹앱 주소를 넣는다. 다음 명령은 파일 값을 Supabase의 서버 비밀 설정에 저장한다.

```bash
npx supabase secrets set --env-file supabase/.env.functions.local
npx supabase functions deploy ai-assist
```

`SUPABASE_URL`·`SUPABASE_ANON_KEY`·`SUPABASE_SERVICE_ROLE_KEY`는 Edge 환경이 제공한다. service-role key를 프런트엔드에 넣지 않는다. 프런트엔드에는 Supabase URL과 publishable/anon key만 제공한다. `ALLOWED_ORIGINS`는 로컬 주소와 실제 Cloudflare 배포 주소를 정확히 지정한다. 임의의 전체 와일드카드는 사용하지 않는다.

## 연구 초대

`functions/project-invite`가 초대를 만들고 수락 링크를 돌려준다. 메일은 보내지 않는다(2026-12-12). 서버 비밀 설정: `APP_URL`(선택). 값은 [배포 문서](../../../docs/deployment.md)를 따른다.

- `project-invite` 함수 입력: `{action:"send",researchId,email,role}` 또는 `{action:"resend",inviteId}`. `role`은 `editor`(공동연구자) 또는 `advisor`(지도교수). 응답: `{invite,link}`. `resend`는 같은 초대의 링크를 새로 만들고, 전에 만든 링크는 더 열리지 않는다.
- `rms_project_invite_list(p_research)` → 초대 목록. `status`는 `pending`·`accepted`·`expired`·`revoked`. `emailStatus`·`sendCount` 열은 메일을 보내던 때 남은 값이라 화면에서 쓰지 않는다.
- `rms_project_invite_revoke(p_id)` → 취소한 초대. 초대한 사람과 연구 소유자만 부를 수 있다.
- `rms_project_invite_preview(p_token)` → 수락 화면에 보일 내용. 로그인 전에도 부른다. 토큰을 모르면 `null`.
- `rms_project_invite_accept(p_token)` → `{researchId,role,already}`. 초대받은 이메일로 로그인한 계정만 통과한다. 여러 번 불러도 결과가 같다.
- `rms_project_invite_create`·`rms_project_invite_resend`는 토큰 해시를 받으므로 서버 함수만 부른다. `rms_project_invite_email_result`는 service role 전용이다.

## RPC 계약

- `rms_bootstrap()` → `WorkspaceData`. 학생은 자신의 연구 기록, 교수는 공유 중인 지정 요청의 스냅샷·파일 메타데이터·대화만 받는다.
- `rms_save_research(p_value)`·`rms_save_record(p_kind,p_value)` → 서버 저장 값. 업데이트 시 **이전에 저장된 `updatedAt`을 그대로 보내야 한다**. 서버가 시각을 변경한다. 다른 창의 변경과 충돌하면 SQLSTATE `PT409`(HTTP 409, 2026-12-12 전에는 `40001`)로 거부하고 입력을 유지한다.
- `rms_save_preparation(p_meeting,p_questions)` → 저장한 Meeting. 질문 저장과 연결을 한 트랜잭션으로 처리한다. 질문을 준비 목록에서 빼도 질문 원본은 삭제하지 않는다.
- `rms_delete_record(p_kind,p_id)` → 편집 가능한 기록을 보관한다. 보존 파일/문서 버전은 삭제하지 않는다.
- `rms_create_review(p_input)` → ReviewRequest. 입력은 `{researchId,title,professorEmail,resultIds,requestKey?}`. 교수 이메일은 확인 완료된 허용 계정과 일치해야 한다.
- `rms_recheck(p_input)` → 새 ReviewRound. 입력은 `{requestId,itemId,resultId,requestKey?}`. 같은 요청의 같은 항목에 새 차수를 추가한다.
- 생성·재확인 폼의 `requestKey`는 UUID다. 응답을 못 받아 같은 작업을 재시도할 때 같은 키를 재사용한다. 내용이 바뀌면 새 키를 만든다. 같은 키·내용은 같은 결과를 반환하고 같은 키를 다른 내용에 재사용하면 거부한다.
- `rms_respond(p_input)` → ReviewResponse. 입력은 `{roundId,result,comment}`. `changes_requested`에는 이유가 필요하다. 현재 지정된 교수만 최신 차수에 응답한다. 이전 응답은 변경 이력으로 보존한다.
- `rms_response_history(p_round_id)` → 이전 ReviewResponse 배열. 작성자·시각을 보존한다. 교수 계정 변경 뒤 새 교수가 응답하면 새 작성자로 기록한다.
- `rms_comment(p_input)`·`rms_resolve_comment(p_id,p_resolved)` → 댓글 작성·해결. 다른 차수의 댓글에 답글을 달 수 없다.
- `rms_set_sharing(p_input)` → ReviewRequest. `{requestId,status,professorEmail?}`. 연구 소유자·활성 공동 편집자가 수행한다.
- `rms_mark_read(p_round_id)` → 현재 계정의 읽음만 저장한다. 교수 결과·학생 처리·작업 완료·대화 해결을 바꾸지 않는다.

## 파일

파일은 Cloudflare R2 버킷 `margin-files`에 저장하고, 브라우저는 Worker `margin-files`(`file-worker/`)를 거쳐서만 읽고 쓴다. 키는 `research-files/사용자UUID/연구UUID/버전UUID.pdf`, `research-private/사용자UUID/연구UUID/기록UUID.확장자`다. 최대 500MB, 20MB 조각 업로드(R2 multipart).

- 권한: Worker는 요청의 Supabase 로그인 토큰으로 `rms_file_can_upload(bucket,path)`(올리기)·`rms_can_read_file(path)`(읽기)를 부른다. 학생은 편집 가능한 연구에만 올리고, 교수는 현재 공유된 차수에 첨부된 파일만 읽는다. 공개 URL은 만들지 않는다. 같은 경로는 다시 올릴 수 없다(덮어쓰기 없음).
- 기록: 업로드가 끝나면 Worker가 공유 비밀값으로 `rms_file_register`를 불러 `rms_file_objects`에 남긴다. `versions`·`recordings`·`attachments` 저장과 검토 스냅샷은 `rms_file_exists`로 R2 기록 또는 기존 Storage 객체를 확인한다.
- 기존 파일: Supabase Storage 버킷 `research-files`·`research-private`는 지우지 않는다. 일회성 함수 `file-copy-to-r2`가 복사만 했고(SHA-256 확인) 복사가 끝나 2026-12-12에 지웠다. 앱은 R2에 없으면 Storage에서 읽는다.
- 완전 삭제: `delete-research`가 Storage 원본을 지운 뒤 Worker `/purge`를 불러 해당 삭제 작업에 기록된 R2 파일만 지운다.
- 비밀값: `FILE_SERVICE_SECRET`은 Worker 비밀값에만 두고 DB에는 SHA-256(`rms_file_service`)만 둔다.

## AI

`ai-assist`는 POST `AIInput`을 받고 `AIResult`를 반환한다. `organize_meeting`은 저장된 `memo`·`memoRevision`, `suggest_revisions`는 저장된 `feedback.body`와 요청의 원문을 비교한다. 임의의 다른 연구·변경된 원문은 처리하지 않는다.

`verify_jwt=false`는 Supabase 게이트웨이의 구형 키 검증을 사용하지 않는 설정이다. **함수 자체는 모든 실행에서 Auth `/user`로 Bearer 토큰을 검증하며, 확인된 허용 계정과 연구/선택 자료 접근 권한도 검사한다.** service key나 클라이언트 역할 값만으로 실행할 수 없다.

Gemini에는 가상 자료만 보낸다. 90초 시간 제한, 계정당 분당 6회·24시간 100회, 같은 입력의 실행 중 중복 차단을 둔다. 이는 서비스 자체의 시연 상한이며 Google 프로젝트의 실제 무료 한도와 별개다. 무료 한도 소진 시 유료 모델로 자동 전환하지 않는다. 중단·한도·실패 시 AI 결과를 실제 저장 완료로 표시하지 않는다. 서버는 발췌의 실제 존재와 위치를 다시 검사하지만 제안 내용의 학술적 정확성을 보장하지 않는다.

오류는 `{error:{code,message}}` 형태다. 대표 코드는 `UNAUTHENTICATED`, `FORBIDDEN`, `SOURCE_CHANGED`, `RATE_LIMITED`, `ALREADY_RUNNING`, `TIMEOUT`, `CANCELLED`, `UNVERIFIED_QUOTE`, `INVALID_OUTPUT`, `MODEL_UNAVAILABLE`, `NOT_CONFIGURED`다. 자동으로 무한 재시도하지 않는다.

## 검증

```bash
node --test supabase/tests/backend.test.mjs
npx vitest run supabase/functions/ai-assist/validation.test.ts
```

DB 테스트는 PGlite의 실제 PostgreSQL·RLS·PL/pgSQL로 마이그레이션과 RPC를 실행한다. Auth·Storage의 테이블/역할은 격리된 테스트 대체물이다. 이 검사는 호스팅 Supabase Auth 로그인·Storage 바이너리 전송·실제 Gemini 호출·Cloudflare 배포가 완료되었다는 의미가 아니다. 그 항목은 실제 배포 주소에서 별도로 확인해야 한다.

## 2026-11-05 확장과 실제 적용

프로젝트 `uudfezdytzwjabxmnwfa`에 experience_expansion·ai_workflow·atomic_adoption·execution_audit를 적용했고 `ai-assist` v5를 배포했다. 기존 프로젝트에 다시 초기화하지 않는다.

- `rms_member_action`: 등록된 허용 계정 초대·수락·해제. 초대 수락 전 연구 읽기 금지.
- `rms_poll_action`: 후보 생성·응답·확정·취소. 확정은 원자적이며 미팅 중복 방지.
- `rms_adopt_candidate`: 본인 미채택 후보의 실제 개인 기록 생성과 채택 상태를 한 트랜잭션으로 저장. 재시도는 같은 결과.
- `rms_cancel_ai`: 본인 실행만 중단. 실행 시작 전 취소도 보존하고 늦은 결과를 거부.
- `research-private`: 녹음/개인 첨부 비공개 버킷, 50MB. 작성자 외 다운로드 금지. `research-files`는 보존 PDF 공유 버킷, 20MB.
- GET `ai-assist`: 허용 모델·생각 수준. POST는 선택 원문·버전·범위를 서버에서 다시 검사. 개인 AI 대화와 결과 후보는 작성자만 접근.

실제 로그인·파일·검토·시간 조율 검사는 `scripts/check-experience.mjs`, Edge 경계 검사는 `scripts/check-edge.mjs`다. 로컬 환경의 가상 계정만 사용한다. 상세 한계는 [개발 검사 안내](../../../docs/development.md)을 따른다.
