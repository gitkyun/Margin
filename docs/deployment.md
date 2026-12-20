# 배포

`main`에 병합하면 검사 → 필요한 DB/서버 변경 → Cloudflare Pages 순서로 배포합니다. PR에는 배포 권한을 제공하지 않습니다. 실패하면 새 프런트엔드를 배포하지 않습니다. Actions의 **Checks and deployment**에서 결과와 커밋을 확인합니다.

## 관리자 설정

GitHub **Settings → Secrets and variables → Actions**에 설정합니다. 실제 값은 문서·이슈·PR에 붙여 넣지 않습니다.

| 종류 | 이름 | 용도 |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | 해당 계정의 Pages Write 전용 토큰 |
| Secret | `SUPABASE_ACCESS_TOKEN` | 관리자의 Supabase CLI 접근 토큰 |
| Secret | `SUPABASE_DB_PASSWORD` | 현재 프로젝트 DB 비밀번호. 서비스 로그인 비밀번호와 다름 |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | Pages 계정 |
| Variable | `CLOUDFLARE_PAGES_PROJECT` | `margin-research` |
| Variable | `SUPABASE_PROJECT_ID` | 현재 Supabase 프로젝트 ref |
| Variable | `VITE_SUPABASE_URL` | 브라우저용 API URL |
| Variable | `VITE_SUPABASE_PUBLISHABLE_KEY` | 브라우저용 공개 키 |
| Variable | `BACKEND_BASELINE_COMMIT` | 예비 기준. 배포 기록을 읽지 못할 때만 쓰는, 관리자가 실제 DB·함수 적용을 확인한 40자 커밋 |

마진은 메일을 보내지 않습니다(2026-12-12). 연구 초대와 검토 요청은 링크를 만들어 사용자가 직접 전합니다. 그래서 Resend 같은 메일 발송 Secrets는 필요 없습니다. 예전에 넣어 둔 `RESEND_API_KEY`·`RESEND_FROM_EMAIL`은 쓰는 코드가 없으니 콘솔에서 지워도 됩니다.

배포는 함수를 올리기만 하고 지우지 않습니다. 저장소와 배포 목록에서 뺀 함수는 운영에 남아 있으므로, 그 변경이 배포된 뒤 관리자가 직접 지웁니다. 2026-12-12에 뺀 `review-notify`(검토 알림 메일)와 `file-copy-to-r2`(한 번 쓴 파일 옮기기)가 여기에 해당합니다. `file-copy-to-r2`는 JWT 검사 없이 누구나 부를 수 있고 서버 키로 모든 파일을 읽어 R2로 복사하는 함수라, 화면이 부르지 않으므로 바로 지웁니다. `review-notify`는 그 전 화면이 부르므로 새 화면이 배포된 뒤에 지웁니다. 지운 뒤 함수 목록에 `ai-assist`·`delete-research`·`project-invite`·`scholar` 네 개만 남았는지 확인합니다. 저장소에 없는 함수가 더 보이면 누가 왜 올렸는지 확인한 뒤 정리합니다.

```sh
supabase functions delete file-copy-to-r2 --project-ref <SUPABASE_PROJECT_ID>
supabase functions delete review-notify --project-ref <SUPABASE_PROJECT_ID>
supabase functions list --project-ref <SUPABASE_PROJECT_ID>
```

초대 링크용 서버 Secrets(Supabase **Edge Functions → Secrets**):

| 이름 | 용도 |
| --- | --- |
| `APP_URL` | 초대 링크에 넣을 사이트 주소(선택). 비워 두면 초대를 만든 화면의 주소를 씁니다 |

가입 확인 메일은 끕니다. 비밀번호를 잊은 사용자는 로그인 화면의 문의 주소(rlgus801@kookmin.ac.kr)로 알려 주고, 관리자가 콘솔에서 처리합니다.

Gemini 키와 `ALLOWED_ORIGINS`는 Supabase 서버 Secrets에서 관리합니다. GitHub 빌드나 브라우저에 Gemini 키를 주입하지 않습니다. 일반 배포는 Auth 정책·계정·서버 Secrets를 덮어쓰지 않습니다.

연구 도우미의 모델 목록은 `ai-assist/models.ts`에서 관리합니다. Gemini 4 Neon(기본 추천)·Hydrogen·Carbon·Argon과 Gemini 3.8 Flash를 허용하며, `GEMINI_MODEL`에 설정한 기존 기본 모델을 목록 맨 앞에 둡니다(미설정 시 `gemini-4-neon`). 모델마다 지원하는 생각 수준(`minimal`~`xhigh`)이 달라 서버(`models.ts`·`tuning.ts`)와 화면이 허용 값을 함께 검증하고, Vertex AI REST 요청에는 대문자 열거형(`MINIMAL`~`XHIGH`)으로 전달합니다. API 키가 없으면 모델 목록은 비어 있습니다. 목록 변경은 `ai-assist` 함수만 배포하면 기존 화면에 반영됩니다.

Google Cloud 일반 프로젝트는 서버 Secrets에 `GEMINI_PROVIDER=vertex`와 `GEMINI_PROJECT_ID`를 설정합니다. 서비스 계정에 연결된 기존 API 키로 `projects/{project}/locations/global` 경로를 호출합니다(생성 `:generateContent` 및 `gemini-embedding-2:embedContent`). 프로젝트 설정이 없으면 기존 Express 경로를 유지합니다. Express 가입 지역은 전역 호스트를 호출해도 그대로 쓰이므로 카본·네온이 지원되지 않는 지역에서는 404가 발생할 수 있습니다.

### AI 크레딧 운영

- 정책(시범): 개인별 월 20,000크레딧, 1크레딧 = 모델 비용 0.001달러, 매월 1일 UTC(한국시간 오전 9시) 초기화, 월 지급분 이월 없음. 운영 추가 지급분(`rms_ai_credit_grant`)은 따로 남고 달이 바뀌어도 유지됩니다. 구매·결제는 없습니다.
- 단가는 `ai-assist/models.ts`에 있고, 2026년 12월 1일부터 Carbon·Argon, 2027년 1월 1일부터 Flash 3.8 가격이 바뀝니다(공식 Model Garden 가격 페이지 기준, 프로모션 청구 크레딧 반환은 계산에 넣지 않음).
- 서버는 제공사 호출 전에 최대 비용을 예약하고, 실제 사용량을 받으면 출력 해석 전에 정산합니다. 제공사가 거절한 요청만 전액 반환합니다.
- 시간 초과·연결 끊김·사용량 누락처럼 처리 여부를 알 수 없는 요청은 예약이 그대로 남습니다. 사용자 화면의 % 막대에는 들어가지 않고(정산한 값만 보임) 설정 › 사용량에 ‘진행 중인 요청은 끝나면 반영돼요’로만 보이며, 잔액에서는 빠져 있어 그만큼 새 요청을 막습니다. 운영자는 service role로 `select * from rms_ai_credit_unresolved();`(기본 15분 이상 지난 예약)을 조회해 제공사 청구 내역과 대조합니다. 청구됐으면 `rms_ai_settle_credits(실행 번호, 금액, 사용량, false)`로 확정하고, 처리되지 않은 것이 확실할 때만 `rms_ai_settle_credits(실행 번호, 0, '{}', true)`로 반환합니다. 토큰 수를 추측해 적지 않습니다.
- 확정·반환은 실행마다 한 번만 반영되고, 이후 호출은 `false`를 돌려줍니다. 월 경계를 넘긴 예약은 새 달 잔액을 건드리지 않고 이전 달 몫만 정리됩니다.

## DB와 서버 배포

마이그레이션은 파일명 버전 그대로 적용합니다. 원격에 적용된 SQL을 수정하지 않습니다. 현재 이력에 맞춘 14개 파일은 현재 DB 이력과 맞춘 상태입니다. 이력 충돌이 발생하면 자동 repair/reset하지 않고 중단합니다.

서버 변경을 비교하는 기준은 `main`에서 마지막으로 성공한 배포 실행의 커밋입니다(`scripts/deployment-preflight.mjs`가 Actions 기록에서 읽어요). 실패하거나 건너뛴 배포는 기준이 되지 않으므로, 그때 빠진 서버 변경은 다음 배포에서 다시 적용됩니다. 기록을 읽지 못하면 `BACKEND_BASELINE_COMMIT`을 씁니다.

기준 커밋 이후 서버 변경이 있으면 Supabase 접근 토큰·DB 비밀번호가 모두 필요합니다. 연결 전에는 서버 변경 배포가 실패하며, 현재 웹앱은 유지됩니다. 기준 커밋은 배포를 우회하려고 변경하면 안 됩니다. 관리자가 원격 적용 및 검증을 확인한 뒤에만 새 성공 커밋으로 갱신합니다.

`config.toml`의 Auth 값은 로컬 개발 기준입니다. 호스팅 Auth 최소 길이 8자는 콘솔에서 별도로 확인합니다. 호스팅의 공개 가입은 켜 둡니다(2026-11-13부터 누구나 가입, `rms_join`). 가입 확인 메일은 끕니다. `functions`의 JWT 옵션은 배포에 반영합니다. 네 함수(`ai-assist`, `delete-research`, `project-invite`, `scholar`) 모두 내부에서 실제 사용자와 접근 권한을 검사합니다.

`config.toml`은 CI가 고정한 Supabase CLI(현재 2.54.11)로 읽을 수 있어야 합니다. 읽지 못하면 `supabase link`에서 서버 배포가 멈추고, 그 뒤의 웹앱 배포도 진행되지 않습니다(2026-11-10 `[auth.email] enabled` 키로 실패). 이 파일을 바꾸면 같은 버전 CLI로 `supabase status --workdir apps/home-preview`를 실행해 `failed to parse config`가 나오지 않는지 확인합니다(Docker 연결 오류는 무관).

## 복구와 확인

프런트엔드는 Cloudflare에서 이전 성공 배포로 되돌릴 수 있습니다. DB는 자동 롤백하지 않으므로 이전 앱과 호환되는 추가 마이그레이션을 우선합니다. 서버 변경 전 관리자가 백업 방법과 영향 데이터를 확인합니다.

자동 검사는 코드·의존성 취약점·DB 격리 테스트·빌드·E2E(실제 서버 없이 미리보기와 가로챈 응답으로 실행)·공개 진입 주소 응답을 확인합니다. 실제 메일 발송과 실제 계정으로 하는 초대 수락은 자동 검사에 없습니다. 실제 사용자 브라우저, 마이크, Gemini 호출, 공동 편집·교수 검토는 별도로 확인합니다. 성공한 빌드만으로 실제 AI 검증 완료라고 기록하지 않습니다.

공식 안내: [Cloudflare CI 업로드](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/), [Supabase 환경 배포](https://supabase.com/docs/guides/deployment/managing-environments).
