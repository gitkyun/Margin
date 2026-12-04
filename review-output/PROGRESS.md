# 전체 검수 진행 기록

- 시작: 2026-12-04 21:49 KST
- 기준 커밋(main HEAD): `320dbfcf7b32e312f8635b4cb4c1ba4d862515b1`
- 대상: https://margin-research.pages.dev (배포본 = main)
- 기준 문서: AGENTS.md, docs/core-operating-principles.md(COP v1.0), docs/decisions.md, docs/review-protocol.md(v1.0), docs/code-review-rubric.md, docs/design/design-review-rubric.md
- 제외: 기존 결정과 같은 모양, Q-01~Q-16(알려진 쟁점), 태블릿 폭, 일본어 화면
- 비교 기준 연구(건드리지 않음): '대학원생 연구 기록 경험'
- 표시: [x] 통과 · [!] 확정 결함 · [?] 의심 · [~] 일부만 봄 · [-] 못 봄(이유)

## 작업 환경 제약

- GitHub 푸시: 이 세션에서 거부됨(Claude GitHub 앱 미연결). 연결 전까지 PR 보류.
- 로그인: 에이전트는 비밀번호를 입력하지 않음. 사용자가 앱 안 브라우저에서 직접 로그인.

## 단계

| 단계 | 상태 |
|---|---|
| 1. 기능 인벤토리(7묶음) | 완료 — 2,204항목 |
| 2. .tsx 목록 대조 | 완료(아래) |
| 3. 실제 사이트 검수 | 공개 화면 끝. 할 일·피드백·결과 진행 중(학생 계정 로그인됨, 12-05) |
| 4. P0~P2 교차 검증 | 대기 |
| 5. 근본 원인별 수정·PR | 대기(푸시 권한 필요) |
| 6. 배포 후 재확인 | 대기 |
| 7. REPORT.md | 대기 |

## 묶음별 진행

| 묶음 | 파일 | 인벤토리 | 검수 | 마지막 위치 |
|---|---|---|---|---|
| 홈·미팅 | checklist/home-meetings.md | 471 | 대기 | — |
| 할 일·피드백·결과 | checklist/tasks-feedback-results.md | 283 | 진행 중 — [x]76 [!]17 [?]2 [~]15, 남은 173. 다음: 옆 창 할 일(TF-111~119), 할 일 상세 나머지(TF-141~158), 결정·질문·녹음 구간(TF-218~228, 미팅 기록 필요), 수정 결과 파일 올리기(TF-233~243), 라이트 테마 | receipts/tasks-feedback-results.md (TF-D01~D10, TF-Q01~Q05, N-DS-01) |
| 글·자료·인용 | checklist/docs-materials-citations.md | 367 | 대기 | — |
| 옆 창·연구 도우미 | checklist/sidepanel-assistant.md | 258 | 대기 | — |
| 셸·설정·계정·목록 | checklist/shell-settings-account.md | 341 | 대기 | — |
| 교수 검토·일정 조율 | checklist/professor-review-schedule.md | 248 | 대기 | — |
| 공개 화면 | checklist/public.md | 236 | 끝 — [x]97 [!]3 [?]1 [~]51 [-]84 | receipts/public.md (PUB-01~07, N-PUB-01) |

## .tsx 목록 대조 (2026-12-04)

`pages/`·`components/`의 테스트 아닌 .tsx 234개 중 체크리스트에 이름이 나오지 않는 32개를 확인했다.

- 공용 부품 `components/ui/*`(accordion, action-button, asset, badge, button, button-group, callout, chip, compact-select, date-field, glass, hint, input, notification-badge, progress-circle, segmented-control, sheet, skeleton, spinner, tabs, patterns): 각 화면 항목 안에서 함께 검수한다.
- 소비하는 화면 쪽 항목으로 검수: `DrawnCheck`(할 일·자료·글 화면), `OverflowActions`(교수 검토 상세), `common.tsx`, `icons.tsx`.
- 어느 화면에서도 쓰지 않음(검수 대상 아님): `AnimatedList`, `FilterMenu`, `ResearchDirection`, `kokonut/ai-context-meter`, `kokonut/ai-input-search`, `kokonut/profile-dropdown`(디자인 시스템 시연만), `RollingNumber`(디자인 시스템 문서만).
- 결론: 화면에 나오는 .tsx 중 빠진 것은 없다.

## 기준 자동 검사 (main `320dbfc`, 로컬)

- `typecheck` 통과, `test` 212개 파일·1115개 통과(E2).

## 배치 측정 `layout-probe.mjs` (로컬 미리보기 모드, main `320dbfc`, E3)

- 화면 17개 × 360·390·1280·1440 × 라이트·다크, `--stress --check`.
- 가로 스크롤: 전부 0. `--stress`(글자 3배)에서 화면 밖·겹친 글자 0. 달력의 요일 칸만 3배 글자에서 넘침 표시(실제 글자 길이에서는 해당 없음, 결함 아님).
- `--check` FAIL 14화면은 h1 크기·위치 기준(patterns §2-2) 차이다. 홈(Q-11), 미팅·검토 목록(IA v2 목록·상세 배치로 h1 없음), 글·자료 편집 머리(IA v2 05 §3.1), 내 연구 목록 가운데 정렬(Q-02) 등 알려진 쟁점·설계와 겹쳐 결함으로 올리지 않는다. 화면별 검수 때 설계서와 대조해 따로 판정한다.

## 테스트 데이터

- 검수용 연구: "[QA 12-05] 전체 검수용 연구" (`/r/d08811ef-ae03-4673-94e8-d4010f26a45a`), 2026-12-05 04:1x 학생 계정으로 `/r/new`에서 만듦(단계 3 연구 설계, 다음 미팅 12-12 14:00, 목표일 2027-03-01). 지우기·크게 바꾸기 시험은 여기서만 한다.
- 학생 체험 계정 브라우저 테마 쿠키를 공개 화면 시험 중 '다크'로 바꿨다. 끝나면 '시스템'으로 되돌린다.
