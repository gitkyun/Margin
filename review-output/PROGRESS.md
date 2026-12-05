# 전체 검수 진행 기록

- 시작: 2026-12-04 21:49 KST
- 기준 커밋(main HEAD): `320dbfcf7b32e312f8635b4cb4c1ba4d862515b1`
- 대상: https://margin-research.pages.dev (배포본 = main)
- 기준 문서: AGENTS.md, docs/core-operating-principles.md(COP v1.0), docs/decisions.md, docs/review-protocol.md(v1.0), docs/code-review-rubric.md, docs/design/design-review-rubric.md
- 제외: 기존 결정과 같은 모양, Q-01~Q-16(알려진 쟁점), 태블릿 폭, 일본어 화면
- 비교 기준 연구(건드리지 않음): '대학원생 연구 기록 경험'
- 표시: [x] 통과 · [!] 확정 결함 · [?] 의심 · [~] 일부만 봄 · [-] 못 봄(이유)

## 작업 환경 제약

- GitHub 푸시: 처음 세션에서는 거부됐고, 12-05에 다른 세션에서 올림(#215 수정, #216 검수 기록).
- 로그인: 에이전트는 비밀번호를 입력하지 않음. 사용자가 앱 안 브라우저에서 직접 로그인.

## 단계

| 단계 | 상태 |
|---|---|
| 1. 기능 인벤토리(7묶음) | 완료 — 2,204항목 |
| 2. .tsx 목록 대조 | 완료(아래) |
| 3. 실제 사이트 검수 | 공개 화면 끝. 학생 계정으로 할 일·홈·미팅 핵심 흐름, 셸·목록 수명 주기, 연구 도우미 1회, 글 만들기·버전까지(12-05 05:00). 교수 검토·일정 조율은 교수 계정 로그인 필요 |
| 4. P0~P2 교차 검증 | 별도 에이전트 2회: TF-D04·D01·D06·D09·D05 재현·원인 확정, HM-D07은 연결 모드 흉내에서 재현(토스트 유무만 차이). 남은 P2: PUB-01·PUB-03·TF-D07·SH-D02·HM-D02(측정값 기반, 결정 필요 쪽) |
| 5. 근본 원인별 수정·PR | TF-D04 고침(#215). 나머지는 #216 본문 "6-1" 순서대로 |
| 6. 배포 후 재확인 | TF-D04 통과(12-05, 할 일 보기·홈·옆 창. receipts/tasks-feedback-results.md) |
| 7. REPORT.md | 대기 |

## 묶음별 진행

| 묶음 | 파일 | 인벤토리 | 검수 | 마지막 위치 |
|---|---|---|---|---|
| 홈·미팅 | checklist/home-meetings.md | 471 | 진행 중 — [x]78 [!]13 [?]1 [~]16, 남은 363. 다음: 녹음 패널·받아쓴 글(마이크는 [-]), 미팅 정보 편집 창, 형광펜, 결정·질문 창(?panel=log), 계획 제안(AI 1회), 휴대폰 390 | receipts/home-meetings.md (HM-D01~D09) |
| 할 일·피드백·결과 | checklist/tasks-feedback-results.md | 283 | 진행 중 — [x]87 [!]15 [?]2 [~]18, 남은 161(12-05 재확인 반영). 다음: 할 일 상세 나머지(TF-141~158), 녹음 구간(TF-223~228), 수정 결과 파일 올리기(TF-233~243), 교수 응답 구획(교수 계정 응답 뒤) | receipts/tasks-feedback-results.md (TF-D01~D10, TF-Q01~Q05, N-DS-01) |
| 글·자료·인용 | checklist/docs-materials-citations.md | 367 | 시작 — [x]6 [~]3, 남은 358. 다음: 글 목록·폴더, 자료 올리기(파일 고르기는 자동화로 못 할 수 있음), 인용·참고문헌, 문장 점검(AI 1회) | receipts/docs-materials-citations.md (DM-D01) |
| 옆 창·연구 도우미 | checklist/sidepanel-assistant.md | 258 | 시작 — [x]2 [~]2, 남은 254. 다음: 대화 기록·새 대화·명령(/), 창 크기 버튼, 휴대폰 층 | receipts/sidepanel-assistant.md (SA-D01) |
| 셸·설정·계정·목록 | checklist/shell-settings-account.md | 341 | 진행 중 — [x]18 [~]5 [-]2, 남은 316. 다음: 설정 각 탭, 알림 시트, 의견 보내기(실제 전송은 확인 후), 레일 키보드, 초대 | receipts/shell-settings-account.md (SH-D01~D02) |
| 교수 검토·일정 조율 | checklist/professor-review-schedule.md | 248 | 대기 — 교수 체험 계정 로그인이 필요(사용자가 직접) | — |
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
- 학생 체험 계정 브라우저 테마 쿠키: 공개 화면 시험 중 '다크', 12-05 05:00 설정 › 화면에서 '라이트'로 바꿈(라이트 검수용). 끝나면 '시스템'으로 되돌린다.
- 테스트 연구 안에 만든 것: 할 일 10여 개(일부 보관), 피드백 "[QA] 직접 쓴 피드백", 수정 결과 "[QA] 서론 연구 질문 정리", 미팅 "[QA] 두 번째 미팅 이름 바꿈"(12-19), 서면 피드백 "12월 5일 서면 피드백", 주요 목표 "[QA] 설문지 확정"(12-24), 글 "[QA] 서론 초안"(버전 1). AI 실행: 수정 방법 제안 1, 미팅 정리 1, 연구 도우미 질문 1
