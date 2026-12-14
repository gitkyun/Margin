# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

이 저장소의 작업 기준은 [AGENTS.md](AGENTS.md)에 있다. 먼저 그것을 읽고 따른다.

- 처음 쓰는 사람 안내와 요청 문구: [docs/start-here.md](docs/start-here.md)
- 판단 기준은 [핵심 운영 원칙](docs/core-operating-principles.md), 사용자 결정은 [결정 기록](docs/decisions.md). 검수를 맡으면 [검수 프로토콜](docs/review-protocol.md)과 [코드](docs/code-review-rubric.md)·[화면](docs/design/design-review-rubric.md) 검수 기준을 따르고, 자기가 구현한 PR은 최종 검수하지 않는다.
- 작업 하나 = 브랜치 하나 = PR 하나. main에 직접 고치지 않는다. main 병합이 곧 운영 배포(DB 마이그레이션 적용 포함)이므로 사용자 승인 없이 병합하지 않는다.
- 사용자는 개발자가 아닐 수 있다. 전문 용어는 한 번 풀어 쓰고, commit·push·PR은 요청이 있을 때만 한다.

## 명령

앱 명령은 `apps/home-preview`에서 실행한다. CI는 Node 22를 쓴다.

```sh
npm ci
npm run dev            # Vite. VITE_SUPABASE_URL 없이 띄우면 미리보기 모드(체험 데이터, 이 브라우저에만 저장)
npm run typecheck
npm test               # Vitest(jsdom). 파일 하나: npm test -- tests/side-rail.test.tsx · 이름으로: npm test -- -t "이름"
npm run test:backend   # PGlite로 마이그레이션·RPC 권한을 검사한다. 운영 DB를 건드리지 않는다
npm run test:sites
npm run build          # tsc + vite build → dist/client
npm run qa:l1          # 디자인 정적 규칙(CI 차단). 기준선 대비 FAIL이나 STALE이 하나라도 있으면 실패한다
node scripts/i18n-scan.mjs   # 감싸지 않은 한국어 문구와 일본어 사전 누락
npm run test:e2e       # Playwright. 미리보기 모드와 가짜 서버 모드(처음 한 번 npx playwright install chromium)
```

저장소 루트에서는 `python3 scripts/check_repository.py`, `python3 scripts/check_git_hygiene.py`, `git diff --check`를 실행한다. CI(`.github/workflows/repository-checks.yml`)는 이 검사와 `scripts/audit-check.mjs`, 위의 앱 검사, 빌드, E2E를 모두 돌린다. `npm run test:live`와 `supabase/scripts/check-*.mjs`는 운영에 데이터를 만들 수 있으므로 요청이 없으면 실행하지 않는다.

미리보기 모드에서는 `/login`의 "가상 기록 보기"(`/r`)로 들어가 연구 카드를 연다. 로그인, 서버 저장, AI 호출은 없다.

## 구조

- 브라우저 React 앱이 Supabase Auth와 권한 검사 RPC를 거쳐 DB와 비공개 Storage를 쓴다. AI는 인증된 Edge Function `ai-assist`가 Gemini를 부르고, 키는 서버 Secrets에만 있다. 권한은 화면에서 숨겨서 대신하지 않고 서버가 검사한다([구조와 권한](docs/architecture.md)).
- `src/lib/supabase.ts`와 `src/lib/repository.ts`가 연결 모드와 미리보기 모드를 가른다. 미리보기 데이터는 `src/lib/demo.ts`에 있다.
- 화면 골격은 `src/RmsApp.tsx`(주소)에서 `src/components/WorkspaceShell.tsx`와 `src/components/shell/`(상단 홈·미팅·원고, 오른쪽 아이콘 레일과 옆 창)로 이어진다. 옆 창의 도구 순서, 폭(기본 304·넓게 440), 겹침 규칙은 `src/lib/side-panel.ts`와 `src/lib/panel-mode.ts`가 정한다. 화면은 `src/pages`, 부품은 `src/components`, API·상태·권한 연결은 `src/lib`에 둔다.
- 디자인 시스템 **패딩**은 Montage 4.2.0 원본을 `src/components/ui/*`로 이식한 것이다. 색과 치수는 `src/design/tokens.css`(별칭·큰 화면 배율)와 `src/design/toss-theme.css`(토스증권 값, D-DS-14·16)의 토큰만 쓴다. `scripts/qa/l1.mjs`가 `scripts/qa/design-rules/rules.json`과 `baseline.json`을 기준으로 화면 CSS의 색 리터럴, 다크 분기, 공용 부품을 거치지 않은 `<button>`·`<input>` 등을 잡는다. 기준선은 고친 항목을 빼기만 하고(`--update-baseline`) 새 위반을 더하지 않는다.
- 화면 문구는 한국어 원문을 열쇠로 `t("한국어")`로 쓰고, 일본어는 `src/i18n/ja` 사전에 함께 넣는다.
- 서버 쪽은 `supabase/migrations`(추가만 한다. 적용된 SQL 수정·repair·reset 금지), `supabase/functions`(ai-assist·delete-research·project-invite·scholar), `supabase/tests`(PGlite 테스트)다. 파일 전달은 `file-worker/`가 맡는다. `worker/`와 `scripts/prepare-sites-build.mjs`는 Sites 호환용이므로 지우지 않는다.
- `intro-site/`는 정적 소개 페이지이고 앱과 같은 Cloudflare Pages 프로젝트(`margin-research`)의 `/`로 함께 배포된다.
- PR에서는 checks와 e2e만 돈다. main에 push되면 `Deploy main`이 마지막 성공 배포 이후 `supabase/migrations`나 `functions`가 바뀐 경우에만 `supabase db push`와 함수 배포를 하고, 그다음 빌드해 Pages에 올린다([배포](docs/deployment.md)). 운영 주소는 https://margin-research.pages.dev 다.
