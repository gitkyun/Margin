# 할 일·피드백·결과 기능 체크리스트
- 기준 커밋: 320dbfc
- 범위: `/r/:researchId/tasks`, `/r/:researchId/tasks/:taskId`(→ 항목 상세로 이동), `/r/:researchId/feedback/:feedbackId?`(→ 할 일 화면 피드백 보기·항목 상세), `/r/:researchId/results/:resultId?`(→ 미팅 목록 `type=review`의 수정 결과 구획·항목 상세). 할 일 창(사이드 창), 항목 상세(`?detail=task|feedback|result|decision|question:<id>`), `?new=task|feedback|result` 창.
- 파일: `pages/tasks/TasksHome.tsx`, `components/tasks/*`, `components/feedback/FeedbackCreateHost.tsx`, `components/item-detail/*`, `components/TaskRowFrame.tsx`, `components/task-row-motion.ts`, `components/row-actions/*`, `pages/student/ResultEditorDialog.tsx`, `pages/student/QuickPdfUpload.tsx`, `pages/student/RevisionSuggestions.tsx`, `pages/student/SmartSuggestionCard.tsx`, `components/meetings/ResultsSection.tsx`(미팅 묶음과 겹침), `components/home/WeekStrip.tsx`(할 일 화면 거르기 모드만), `components/recording/SourceAudioClip.tsx`, 보조 로직 `lib/legacy-routes.ts`, `lib/list-keys.ts`, `lib/use-task-completion.ts`, `lib/item-detail.ts`
- 경로 표기: 파일 이름은 `apps/home-preview/src` 기준. 줄 번호는 기준 커밋 기준.
- "새로고침 확인" = 저장 후 브라우저 새로고침해도 값이 남는지(서버 저장 여부) 확인.

## 예전 주소 이동 (`/r/:researchId/tasks|feedback|results…` · `RmsApp.tsx`, `lib/legacy-routes.ts`)
- [x] TF-001 `/r/:id/tasks/:taskId` 진입 — 할 일 화면 + `?detail=task:<id>` 항목 상세로 replace 이동(뒤로 가기에 예전 주소가 남지 않음) (`RmsApp.tsx:244`, `legacy-routes.ts:54`) ⟦tasks/:taskId → tasks?detail=task:id⟧
- [x] TF-002 `/r/:id/tasks/:taskId?full=1` 진입 — `full` 값이 지워지고 같은 항목 상세로 열림 (`legacy-routes.ts:55`) ⟦full=1 지워지고 상세⟧
- [~] TF-003 `/r/:id/tasks?new=1` 진입 — `?new=task`로 바뀌어 할 일 보기의 빠른 추가 줄이 열림 (`legacy-routes.ts:57`) ⟦빠른 추가 줄 열림·초점. 주소는 new=task가 아니라 비워짐⟧
- [x] TF-004 `/r/:id/tasks?new=1&feedback=<id>` 진입 — 빠른 추가 줄 아래 "‘{title}’ 피드백에 연결해요." 안내, 추가한 할 일이 그 피드백에 연결됨(새로고침 뒤 상세 '연결된 피드백' 확인) (`TasksHome.tsx:69`, `TasksHome.tsx:176`) ⟦안내 "‘[QA] 직접 쓴 피드백’ 피드백에 연결해요.", 저장 뒤 피드백 상세 할 일에 나옴(새로고침)⟧
- [ ] TF-005 `/r/:id/feedback` 진입 — 할 일 화면 `?view=feedback`(피드백 탭)으로 이동 (`legacy-routes.ts:67`)
- [x] TF-006 `/r/:id/feedback/:feedbackId` (및 `?full=1`) 진입 — 피드백 탭 + `?detail=feedback:<id>` 상세 (`legacy-routes.ts:72`) ⟦feedback/:id → view=feedback&detail=feedback:id⟧
- [x] TF-007 `/r/:id/feedback?new=1` 진입 — 연구 홈 위에 '피드백 직접 추가' 창(`new=feedback`)이 열림 (`legacy-routes.ts:69`) ⟦연구 홈 위 '피드백 직접 추가' 창⟧
- [x] TF-008 `/r/:id/results` 진입 — 미팅 목록 `?type=review`(수정 결과 구획)로 이동 (`legacy-routes.ts:79`) ⟦meetings?type=review⟧
- [x] TF-009 `/r/:id/results/:resultId` (및 `?full=1`) 진입 — 미팅 검토 보기 위 `?detail=result:<id>` 상세 (`legacy-routes.ts:82`) ⟦results/:id?full=1 → meetings?type=review&detail=result:id⟧
- [ ] TF-010 `/r/:id/results?new=1&version=<v>` 진입 — 미팅 검토 보기 위 '수정 결과 작성' 창, 파일 칸에 그 버전이 미리 골라짐 (`legacy-routes.ts:83`, `ResultCreateHost.tsx:46`)
- [x] TF-011 존재하지 않는/다른 연구의 id로 위 주소 진입 — 상세에 "이 항목을 열 수 없어요." 표시(오류 화면·빈 화면 아님) (`ItemDetail.tsx:245`) ⟦없는 id → "이 항목을 열 수 없어요."⟧
- [x] TF-012 `?detail=` 값이 틀린 형식(종류 오타, 특수문자 id) — 조용히 무시되고 상세가 열리지 않음 (`lib/item-detail.ts:31`) ⟦detail=tsk:abc → 상세 안 열림⟧

## 할 일 화면 머리·보기 탭 (`/r/:researchId/tasks` · `TasksHome.tsx`)
- [x] TF-013 페이지 제목 "할 일" 표시 (`TasksHome.tsx:116`)
- [x] TF-014 "할 일 추가"(넓은 화면 버튼) — `view=tasks`로 바꾸고 빠른 추가 줄을 엶 (`TasksHome.tsx:121`) ⟦빠른 추가 줄 열림, 자동 초점(새 할 일 제목, 200자). 다시 누르면 초점 안 감 → TF-D05⟧
- [~] TF-015 "할 일 추가"(좁은 화면 + 아이콘 버튼, aria-label) — 지금 보기(모두/할 일) 그대로 빠른 추가 줄을 엶 (`TasksHome.tsx:130`) ⟦390에서 + 아이콘 버튼 보임(캡처), 눌러 보지는 않음⟧
- [x] TF-016 "피드백 추가"(피드백 탭에서만 보이는 버튼) — `?view=feedback&new=feedback`로 이동해 '피드백 직접 추가' 창이 열림. 기존 `q`·`fstatus` 등 다른 검색값이 사라지는지 확인 (`TasksHome.tsx:141`) ⟦피드백 탭 "피드백 추가" → new=feedback 창, 주소에서 new 지워짐⟧
- [ ] TF-017 보기 탭 "모두" — 남은 할 일 + 남은 피드백(시작 전·진행 중) 합계 숫자, 누르면 `view` 지움(상태 필터가 있으면 `view=all`) (`TasksHome.tsx:156`)
- [x] TF-018 보기 탭 "할 일" — 완료 아닌·보관 안 한 할 일 수, `?view=tasks` (`TasksHome.tsx:157`) ⟦숫자 2→4, 완료·보관 뒤 맞음⟧
- [x] TF-019 보기 탭 "피드백" — 남은 피드백 수, `?view=feedback`, 머리 버튼이 "피드백 추가"로 바뀜 (`TasksHome.tsx:159`)
- [ ] TF-020 `?status=` 값이 있고 `view`가 없으면 기본 보기가 "할 일" (`TasksHome.tsx:54`)
- [ ] TF-021 탭 숫자 — 할 일 완료/보관 직후 즉시 줄어드는지, 새로고침 뒤 같은지 (`TasksHome.tsx:156`)

## 할 일 보기 — 주간 띠 (`/r/:researchId/tasks` · `WeekStrip.tsx`)
- [x] TF-022 주 범위 제목 "{month}월 {day}일 – {end}" 표시 (`WeekStrip.tsx:144`) ⟦11월 29일 – 12월 5일⟧
- [!] TF-023 "지난주" 아이콘 버튼 — 7일 앞으로 이동(거르기 날짜는 그대로) (`WeekStrip.tsx:151`) ⟦이동 정상, 버튼 28×28 → TF-D07⟧
- [!] TF-024 "다음 주" 아이콘 버튼 — 7일 뒤로 이동 (`WeekStrip.tsx:157`) ⟦12월 6일 – 12일, 버튼 28×28 → TF-D07⟧
- [x] TF-025 "오늘" 링크 버튼 — 오늘이 없는 주를 볼 때만 보이고, 누르면 이번 주로 돌아옴 (`WeekStrip.tsx:146`) ⟦다른 주에서만 보이고 누르면 이번 주. 25×28 → TF-D07⟧
- [x] TF-026 날짜 버튼 누르기 — 그날 기한인 할 일만 거름(aria-pressed=true), 피드백 묶음은 숨김 (`WeekStrip.tsx:181`, `TasksHome.tsx:256`) ⟦12월 10일 → 그날 기한 1건만, aria-pressed=true⟧
- [x] TF-027 같은 날짜 다시 누르기 — 날짜 거르기 풀림 (`WeekStrip.tsx:183`) ⟦다시 누르면 풀림, 3줄⟧
- [~] TF-028 날짜 버튼 점(미팅 파랑·마감 주황, 최대 3개)과 aria-label "{month}월 {day}일 {weekday}, 미팅 n개, 마감 n개 / 일정 없음" (`WeekStrip.tsx:180`) ⟦aria-label "12월 6일 일요일, 마감 1개"·"12월 12일 토요일, 미팅 1개" 확인. 점 색은 안 봄⟧
- [ ] TF-029 날짜 버튼에서 ←/→/PageUp/PageDown/Home/End — 초점 날짜만 옮기고 거르기는 바뀌지 않음(Enter/Space로 확정) (`WeekStrip.tsx:133`)
- [x] TF-030 날짜 거르기 안내 "기한이 {month}월 {day}일인 할 일" + 미팅 있으면 "이날 미팅이 있어요." (`TasksHome.tsx:399`) ⟦"기한이 12월 10일인 할 일"⟧
- [ ] TF-031 "날짜 풀기" 링크 버튼 — 날짜 거르기 해제 (`TasksHome.tsx:404`)

## 할 일 보기 — 상태·찾기·필터 (`/r/:researchId/tasks` · `TasksHome.tsx`)
- [x] TF-032 상태 세그먼트 "남은 할 일"(기본) — 완료 아닌 할 일 + 방금 체크해 되돌리기 시간 중인 줄, `status` 지움 (`TasksHome.tsx:339`)
- [!] TF-033 상태 세그먼트 "완료" — 완료된 할 일만, `?status=done` (`TasksHome.tsx:340`) ⟦빈 상태 문구가 "남은 할 일이 없어요." → TF-D02⟧
- [~] TF-034 상태 세그먼트 "전체" — 보관 안 한 모든 할 일, `?status=all` (`TasksHome.tsx:341`) ⟦390에서 "전체" 칸 보임. 눌러 보지는 않음⟧
- [!] TF-035 상태 세그먼트 "보관함" — 보관한 할 일만, `?status=archived`. 줄의 체크박스 비활성·⋯ 메뉴 없음(복원은 상세 "복원"으로만) (`TasksHome.tsx:342`, `TaskRow.tsx:116`) ⟦390에서 "보관함" 칸 잘림 → TF-D10⟧
- [ ] TF-036 "모두" 보기에서 상태를 "남은 할 일" 외로 바꾸면 피드백 묶음이 사라짐 (`TasksHome.tsx:256`)
- [x] TF-037 찾기 칸 "할 일에서 찾기" — 제목·설명으로 거름, 주소 `q`에 남아 새로고침해도 유지. "모두" 보기의 피드백도 제목·본문으로 거름 (`TasksHome.tsx:345`) ⟦"두 번째" → 1건, q 주소 유지, 지우기 버튼으로 해제⟧
- [!] TF-038 필터 "우선순위" 선택(전체/높음/보통/낮음) — 거름. 새로고침하면 "전체"로 돌아감(주소에 없음) (`TasksHome.tsx:354`) ⟦높음 → 2건, 새로고침 뒤 전체. 접근성 이름 "전체, 전체" → TF-D06⟧
- [!] TF-039 필터 "기록" 선택 "모든 기록"/"직접 추가"/미팅 제목 — 출처 기록으로 거름(취소·보관 미팅은 목록에 없음) (`TasksHome.tsx:369`) ⟦옵션 모든 기록/직접 추가/지도 미팅, 직접 추가로 거름. 이름 "모든 기록, 모든 기록" → TF-D06. 출처 판단은 TF-D01 영향⟧
- [ ] TF-040 필터 "담당자"(공동 연구자가 있을 때만) "전체"/"내 할 일"/"담당자 없음"/멤버 이름 (`TasksHome.tsx:383`)
- [ ] TF-041 우선순위·담당자·날짜 필터를 걸면 "모두" 보기의 피드백 묶음이 숨겨짐 (`TasksHome.tsx:256`)

## 빠른 추가 줄·할 일 세부 정보 창 (`/r/:researchId/tasks`, 할 일 창 · `TaskRow.tsx`, `TaskCreateDialog.tsx`)
- [x] TF-042 빠른 추가 입력 "할 일을 적고 Enter"(aria "새 할 일 제목") — 열리면 자동 초점, 최대 200자 (`TaskRow.tsx:317`)
- [!] TF-043 Enter — 할 일 저장(서버), 칸 비우고 이어 쓰기, 토스트 "할 일을 추가했어요." 새로고침 뒤 목록에 남는지 (`TaskRow.tsx:300`, `TasksHome.tsx:86`) ⟦저장·토스트·새로고침 정상, 저장 뒤 초점 BODY → TF-D05⟧
- [x] TF-044 빈 칸/공백만 Enter — 아무 일도 없음 (`TaskRow.tsx:303`) ⟦공백+Enter 아무 일 없음⟧
- [~] TF-045 한글 조합 중 Enter — 저장하지 않음(마지막 글자 중복·잘림 없는지) (`TaskRow.tsx:293`) ⟦한글 제목 잘림·중복 없음(입력 도구 조합은 자동화로 재현 못 함)⟧
- [ ] TF-046 저장 중 입력칸 비활성, 연속 Enter로 두 건 생기지 않음 (`TaskRow.tsx:321`)
- [ ] TF-047 저장 실패 — 오류 토스트, 적은 글이 남아 다시 Enter 가능 (`TaskRow.tsx:308`)
- [ ] TF-048 Esc — 빠른 추가 줄 닫힘(항목 상세 등 다른 Esc 동작으로 번지지 않음) (`TaskRow.tsx:294`)
- [?] TF-049 추가 토스트의 "되돌리기" — 방금 만든 할 일 삭제(서버), 새로고침 뒤 없는지 (`TasksHome.tsx:102`) ⟦목록에서 빠지고 새로고침 뒤 남은 할 일에 없음. 다만 삭제가 아니라 보관함으로 감 → TF-Q03⟧
- [x] TF-050 "할 일 세부 정보" 버튼 — 적던 제목을 채운 '할 일 추가' 창 열기 (`TaskRow.tsx:329`) ⟦적던 제목이 채워진 창⟧
- [x] TF-051 창 "제목" 입력(필수, 200자에서 잘림) (`TaskCreateDialog.tsx:115`)
- [x] TF-052 창 "기한" 날짜 입력 (`TaskCreateDialog.tsx:122`) ⟦2026.12.20(키 입력) 저장⟧
- [x] TF-053 창 "우선순위" 선택(높음/보통/낮음, 기본 보통) (`TaskCreateDialog.tsx:130`) ⟦낮음 저장⟧
- [ ] TF-054 창 "담당자" 선택(멤버 2명 이상일 때만, "고르지 않음" 포함) (`TaskCreateDialog.tsx:142`)
- [x] TF-055 창 "출처 기록" 선택(미팅이 있고 원고 인용이 없을 때만) (`TaskCreateDialog.tsx:159`) ⟦지도 미팅 저장 → 상세 "나온 기록: 지도 미팅"⟧
- [ ] TF-056 창 "고칠 글" 선택(글이 있을 때만; 원고 화면 할 일 창에서 열면 그 글이 미리 골라짐) (`TaskCreateDialog.tsx:173`)
- [ ] TF-057 창 안내 "‘{title}’ 피드백에 연결해요."(피드백에서 연 경우) (`TaskCreateDialog.tsx:189`)
- [x] TF-058 창 "저장"/"저장 중" — 서버 저장, 토스트 "할 일을 추가했어요."+"되돌리기", 창과 빠른 추가 줄 모두 닫힘. 제목 비면 비활성. 새로고침 뒤 기한·우선순위·담당자·출처·글이 남는지 (`TaskCreateDialog.tsx:202`, `TaskCreateDialog.tsx:59`) ⟦저장·토스트·창과 빠른 추가 줄 닫힘, 새로고침 뒤 기한·우선순위·출처 유지⟧
- [ ] TF-059 창 저장 실패 — 창 안 오류 문구, 재시도해도 같은 id로 한 건만 생김 (`TaskCreateDialog.tsx:91`)
- [ ] TF-060 창 "취소" — 창만 닫힘(빠른 추가 줄과 적던 제목은 남음). 입력이 있어도 확인 없이 닫히는지 확인 (`TaskCreateDialog.tsx:194`)
- [x] TF-061 창 닫기(X)·Esc·바깥 클릭 — 입력이 바뀌었으면 "저장하지 않고 닫을까요?" 확인, 저장 중이면 닫히지 않음 (`shared.tsx:168`) ⟦Esc → "저장하지 않고 닫을까요?"(계속 작성/버리고 닫기)⟧

## 할 일 줄 (`/r/:researchId/tasks`, 할 일 창 · `TaskRow.tsx`, `TaskRowFrame.tsx`, `RowActions.tsx`)
- [ ] TF-062 묶음 머리(기한 지남/오늘/이번 주/나중/기한 없음)와 개수 표시 (`TasksHome.tsx:425`)
- [~] TF-063 체크박스 "{title} 완료" 체크 — 서버 저장, 효과음, 줄 그은 채 잠시 머문 뒤 접혀 빠짐, 토스트 "할 일을 완료했어요"+"되돌리기"(6초). 새로고침 뒤 완료 유지 (`TaskRow.tsx:204`, `use-task-completion.ts:175`) ⟦완료 저장·오늘 끝낸 줄로 이동 확인. 효과음은 확인 못 함⟧
- [ ] TF-064 완료한 할 일 체크 해제 — 이전 상태(시작 전/진행 중)로 돌아감(세션 기억 없으면 "진행 중"), 새로고침 확인 (`use-task-completion.ts:178`)
- [ ] TF-065 체크박스 비활성 조건 — 편집 권한 없음/보관한 할 일/저장 중 (`TaskRow.tsx:207`)
- [ ] TF-066 줄 안 "되돌리기" 버튼("{title} 완료 되돌리기", 남은 시간 막대) — 완료 취소 서버 저장, 6초 뒤 사라짐 (`TaskRowFrame.tsx:129`)
- [ ] TF-067 완료 토스트 "되돌리기" — 같은 되돌리기, 실패 시 "되돌리지 못했어요."+"다시 시도" (`use-task-completion.ts:148`)
- [x] TF-068 제목 링크 누르기 — `?detail=task:<id>` 항목 상세 열기, 닫으면 초점이 그 줄로 돌아옴 (`TaskRow.tsx:212`, `ItemDetail.tsx:117`)
- [!] TF-069 줄 표시 — 높은 우선순위 점("우선순위 높음"), 기한 글자(오늘/내일/n일 지남은 빨강/월일), 출처(미팅 제목/"직접 추가") (`TaskRow.tsx:219`) ⟦가져간 뒤 출처가 미팅 제목으로 바뀜 → TF-D01⟧
- [ ] TF-070 넓은 화면(≥960px) 열 표시 — 출처·"높음"·기한 열 (`TaskRow.tsx:242`)
- [x] TF-071 ⋯ 버튼 "{title} 메뉴"(마우스 기기에서는 줄에 올리거나 초점이 있을 때만 보임) — 동작 메뉴 열기 (`TaskRow.tsx:257`, `tasks.css:28`) ⟦⋯ 메뉴 열림(항목 role=menuitemradio → TF-Q02)⟧
- [~] TF-072 우클릭(데스크톱)·길게 누르기(터치)·Shift+F10 — ⋯와 같은 메뉴. 동작이 없으면(보관·권한 없음) 브라우저 기본 메뉴 (`RowActions.tsx:56`) ⟦우클릭 열림. Shift+F10은 자동화 키 입력이 contextmenu 이벤트를 만들지 않아 못 봄. 길게 누르기 못 봄⟧
- [ ] TF-073 메뉴 "완료"/"완료 취소" — 체크박스와 같은 동작 (`TaskRow.tsx:121`)
- [x] TF-074 메뉴 "내일로 미루기"(완료 전만) — 기한=오늘+1 서버 저장, 토스트 "기한을 내일로 바꿨어요."+"되돌리기"(원래 기한 복구), 새로고침 확인 (`TaskRow.tsx:130`) ⟦12-05 #215 배포 뒤 재확인: 유령 줄 없음(TF-D04 고침)⟧
- [x] TF-075 메뉴 "다음 주로 미루기"(완료 전만) — 기한=오늘+7, 토스트 "다음 주로 미뤘어요."+"되돌리기" (`TaskRow.tsx:136`) ⟦12-05 #215 배포 뒤 재확인: 유령 줄 없음(TF-D04 고침)⟧
- [x] TF-076 메뉴 "우선순위 높이기"/"우선순위 낮추기" — 높음↔보통 저장, 토스트 "우선순위를 높였어요."/"우선순위를 낮췄어요."+"되돌리기" (`TaskRow.tsx:143`) ⟦높이기 → "높음" 표시·토스트 "우선순위를 높였어요.", 메뉴 다음엔 "우선순위 낮추기"⟧
- [ ] TF-077 메뉴 "마감일·내용 고치기" — 그 할 일 항목 상세 열기 (`TaskRow.tsx:159`)
- [x] TF-078 메뉴 "보관" — archivedAt 저장, 목록에서 빠짐, 토스트 "보관했어요."+"되돌리기"(보관 취소). 새로고침 뒤 "보관함"에 있는지 (`TaskRow.tsx:169`) ⟦12-05 #215 배포 뒤 재확인: 보관 줄 1초 안에 빠짐(TF-D04 고침)⟧
- [ ] TF-079 메뉴 "다음 미팅에 가져가기"(다음 미팅이 있고 아직 안 가져갔을 때만) — 미팅 taskIds에 추가 저장, 토스트 "이 미팅에 가져갔어요." 다시 열면 메뉴에서 사라짐 (`TaskRow.tsx:177`)
- [ ] TF-080 메뉴 동작 중복 실행 방지 — 저장 중 다시 눌러도 한 번만 저장 (`TaskRow.tsx:80`)
- [x] TF-081 휴대폰(≤767px) 오른쪽으로 밀기 — 완료/완료 취소(힌트 "완료"/"완료 취소"), 폭 30%(최소 88px) 또는 빠른 튕김 (`TaskRowFrame.tsx:86`) ⟦오른쪽 밀기로 완료·토스트, 되돌리기 정상⟧
- [x] TF-082 휴대폰 왼쪽으로 밀기 — "내일로 미루기"(완료 전만; 완료된 줄은 왼쪽 밀기 없음) (`TaskRowFrame.tsx:92`, `TaskRow.tsx:194`) ⟦왼쪽 밀기로 기한 내일·토스트⟧
- [x] TF-083 밀다가 놓은 손이 제목 링크 열기로 이어지지 않음, 세로 스크롤은 방해받지 않음 (`TaskRowFrame.tsx:98`) ⟦밀고 놓아도 상세 안 열림(주소 그대로). 세로 스크롤 방해는 못 봄⟧
- [x] TF-084 데스크톱(>767px)에서는 끌기 없음 (`TaskRowFrame.tsx:45`, `TasksHome.tsx:235`) ⟦1440에서 끌기 없음(스와이프 클래스 없음)⟧
- [ ] TF-085 동작 줄이기 설정 — 줄이 접히는 애니메이션 없이 바로 빠짐 (`task-row-motion.ts:29`)

## 할 일 보기 — 오늘 끝낸 할 일·피드백 묶음 (`/r/:researchId/tasks` · `TasksHome.tsx`)
- [x] TF-086 "오늘 끝낸 할 일 {count}개" 펼침 버튼(남은 할 일 상태에서만) — 펼치고 접기, aria-expanded (`TasksHome.tsx:472`) ⟦오늘 끝낸 할 일 1개, aria-expanded false→true⟧
- [x] TF-087 펼친 오늘 끝낸 줄의 체크 해제 — 다시 남은 할 일로 돌아옴(스와이프는 없음) (`TasksHome.tsx:486`) ⟦체크 해제 → 기한 없음 묶음으로 복귀⟧
- [ ] TF-088 "모두" 보기의 "피드백" 묶음 — 남은 피드백 줄(제목, 상태 · "할 일 {done}/{total}", 교수 응답 배지) (`TasksHome.tsx:446`, `TasksHome.tsx:689`)
- [ ] TF-089 피드백 줄 누르기 — `?detail=feedback:<id>` 상세 열기 (`TasksHome.tsx:689`)

## 피드백 보기 (`/r/:researchId/tasks?view=feedback` · `TasksHome.tsx`)
- [x] TF-090 상태 칩 "시작 전" 토글(기본 켜짐) — `fstatus`에 반영, 새로고침 유지 (`TasksHome.tsx:586`) ⟦끄면 fstatus 반영⟧
- [x] TF-091 상태 칩 "진행 중" 토글(기본 켜짐) (`TasksHome.tsx:586`)
- [ ] TF-092 상태 칩 "수정 결과 있음" 토글 (`TasksHome.tsx:586`)
- [ ] TF-093 상태 칩 "보류" 토글 (`TasksHome.tsx:586`)
- [ ] TF-094 상태 칩 "고치지 않음" 토글 (`TasksHome.tsx:586`)
- [!] TF-095 칩을 모두 끄기 — `fstatus=none`, 목록 비고 빈 상태 표시 (`TasksHome.tsx:575`) ⟦fstatus=none에서 "남은 피드백이 없어요." → TF-D02⟧
- [x] TF-096 칩 "보관함" 토글 — 보관한 피드백만(다른 칩은 꺼진 모양), 다시 누르면 기본으로 (`TasksHome.tsx:597`) ⟦보관함만 켜지고 다시 누르면 기본⟧
- [ ] TF-097 찾기 칸 "피드백에서 찾기" — 제목·본문으로 거름, `q` 유지(할 일 보기와 같은 `q` 공유) (`TasksHome.tsx:606`)
- [ ] TF-098 필터 "기록" — "모든 기록"/미팅 제목(이 보기는 보관·취소 미팅도 나옴) (`TasksHome.tsx:615`)
- [x] TF-099 미팅별 묶음 + "기록 없이 추가한 피드백" 묶음, 개수 (`TasksHome.tsx:559`) ⟦"기록 없이 추가한 피드백 1"⟧
- [ ] TF-100 피드백 줄 누르기 — 항목 상세 열기 (`TasksHome.tsx:689`)

## 피드백 직접 추가 창 (`?new=feedback` 어느 연구 화면이든 · `FeedbackCreateHost.tsx`)
- [x] TF-101 `?new=feedback` 진입 — 창 "피드백 직접 추가"(설명 "직접 작성한 피드백으로 저장돼요.")가 열리고 주소에서 `new`가 지워짐(다른 값 유지) (`FeedbackCreateHost.tsx:52`) ⟦설명 "직접 작성한 피드백으로 저장돼요."⟧
- [x] TF-102 "제목" 입력(필수) (`FeedbackCreateHost.tsx:104`)
- [x] TF-103 "피드백 내용" 글 칸(필수) (`FeedbackCreateHost.tsx:110`)
- [ ] TF-104 "출처 기록" 선택(미팅이 있을 때만, "고르지 않음") (`FeedbackCreateHost.tsx:116`)
- [~] TF-105 "서면 피드백 붙여넣기" 링크(제목·내용이 비었을 때만) — 창 닫고 미팅 `?new=written`으로 이동 (`FeedbackCreateHost.tsx:126`) ⟦칸을 채우면 링크가 사라짐 확인, 눌러 보지는 않음⟧
- [x] TF-106 "저장" 빈 칸 — "제목과 피드백 내용을 입력해 주세요." 오류 (`FeedbackCreateHost.tsx:82`) ⟦"제목과 피드백 내용을 입력해 주세요."(role=alert)⟧
- [x] TF-107 "저장"/"저장 중" — 서버 저장(상태 시작 전), 창 닫힘, 그 피드백 상세가 열림, 토스트 "피드백을 저장했어요". 새로고침 뒤 피드백 탭에 있는지 (`FeedbackCreateHost.tsx:86`) ⟦저장 → 상세 열림, 토스트 "피드백을 저장했어요", 새로고침 유지⟧
- [ ] TF-108 저장 실패 후 재시도 — 같은 id로 한 건만 생김 (`FeedbackCreateHost.tsx:87`)
- [ ] TF-109 "취소" — 창 닫힘 (`FeedbackCreateHost.tsx:135`)
- [ ] TF-110 X·Esc·바깥 클릭 — 입력이 있으면 "저장하지 않고 닫을까요?" 확인 (`shared.tsx:168`)

## 할 일 창(사이드 창) (`연구 화면의 사이드 창 · 할 일 탭` · `TasksPanel.tsx`)
- [x] TF-111 창 제목 "할 일" (`TasksPanel.tsx:109`)
- [!] TF-112 "할 일 추가" + 아이콘 — 빠른 추가 줄 열기(원고 화면이면 그 글에 연결되어 저장) (`TasksPanel.tsx:110`, `TasksPanel.tsx:80`) ⟦빠른 추가 열림·저장·토스트, 저장 뒤 초점 BODY → TF-D05. 머리 버튼 28×28 → TF-D07⟧
- [x] TF-113 "할 일 화면에서 보기" 아이콘 링크 — `/r/:id/tasks`로 이동 (`TasksPanel.tsx:118`) ⟦링크 href /r/:id/tasks⟧
- [ ] TF-114 창 크기 버튼 "넓게 보기"/"원래 크기로", "크게 보기"/"돌아가기", "뒤로"(PanelModeActions) (`TasksPanel.tsx:123`)
- [~] TF-115 "할 일 창 닫기" X — 사이드 창 닫힘 (`TasksPanel.tsx:124`) ⟦1440에서 "할 일 창 닫기"가 0×0으로 숨겨져 있음. 레일 "할 일" 다시 누르면 닫힘⟧
- [ ] TF-116 원고(`/docs/w/:id`) 화면에서 "이 원고의 할 일" 묶음과 개수 (`TasksPanel.tsx:139`)
- [ ] TF-117 "피드백 가져오기" 링크 — 지금 화면 위 '피드백 직접 추가' 창 열기 (`TasksPanel.tsx:143`)
- [ ] TF-118 기한 지남/오늘/이번 주 묶음의 할 일 줄 — 체크·⋯·우클릭·상세 열기(TaskRow와 같음, 스와이프 없음) (`TasksPanel.tsx:154`)
- [x] TF-119 "그 뒤 {count}개" 펼침 버튼 — 나중·기한 없음 할 일 펼치기/접기 (`TasksPanel.tsx:167`) ⟦"그 뒤 7개" aria-expanded false→true, 7줄⟧

## 항목 상세 공통 (`?detail=<종류>:<id>` · `ItemDetail.tsx`)
- [x] TF-120 상세가 열리면 머리 제목(할 일/피드백/결정/질문/수정 결과)으로 초점 이동 (`ItemDetail.tsx:140`) ⟦상세 열리면 h2 "할 일"에 초점⟧
- [x] TF-121 "상세 닫고 돌아가기" ← 버튼 — 앱 안에서 n번 이어 열었으면 n단계 뒤로, 주소로 들어왔으면 `detail`만 지움 (`ItemDetail.tsx:191`, `lib/item-detail.ts:120`) ⟦질문 상세 닫으면 앞서 연 결정 상세로 돌아감(앱 안 연속 열기 n단계)⟧
- [ ] TF-122 "{label} 닫기" X 버튼 — 같은 닫기 (`ItemDetail.tsx:227`)
- [x] TF-123 Esc — 상세 닫기(열린 창·메뉴가 있으면 그것만 닫힘) (`ItemDetail.tsx:144`) ⟦Esc로 닫힘⟧
- [x] TF-124 닫은 뒤 상세를 연 줄로 초점·스크롤 복귀 (`ItemDetail.tsx:117`) ⟦초점이 그 줄 제목 링크로 복귀⟧
- [x] TF-125 ⋯ "{label} 메뉴" 버튼 (`ItemDetail.tsx:203`) ⟦상세 메뉴 열림(항목 role=menuitemradio → TF-Q02)⟧
- [ ] TF-126 메뉴 "링크 복사" — `?detail=` 포함 주소 복사, 토스트 "링크를 복사했어요."/실패 "링크를 복사하지 못했어요." 복사한 주소로 새 탭 진입 시 같은 상세 (`ItemDetail.tsx:214`)
- [x] TF-127 메뉴 "보관"(보관 안 한 것만) — 서버 보관(remove), 토스트 "보관했어요."+"되돌리기"(복원). 새로고침 뒤 보관 상태·되돌리기 후 복원 상태 확인 (`ItemDetail.tsx:219`, `ItemDetail.tsx:156`) ⟦상세 보관 → 새로고침 뒤 보관함에 있음⟧
- [x] TF-128 보관한 항목 띠 "보관한 항목이에요." + "복원" — archivedAt 지움 서버 저장, 띠 사라짐, 새로고침 확인 (`ItemDetail.tsx:256`) ⟦띠 "복원" → 새로고침 뒤 남은 할 일로 복귀⟧
- [ ] TF-129 상세 안 다른 항목 줄(DetailRow) 누르기 — 주소를 쌓아 그 항목 상세로, 뒤로 가기로 앞 항목 복귀 (`ItemDetail.tsx:537`)
- [ ] TF-130 제목 칸(할 일·피드백·수정 결과) — 고친 뒤 Enter 또는 칸 밖 클릭 시 서버 저장, 실패 시 오류 토스트. 새로고침 확인 (`ItemDetail.tsx:426`)
- [ ] TF-131 제목 칸 Esc — 원래 제목으로 되돌림(상세는 닫히지 않음) (`ItemDetail.tsx:453`)
- [ ] TF-132 제목 칸 비우고 나가기 — 저장 안 하고 원래 제목 복구, 최대 200자 (`ItemDetail.tsx:439`)
- [ ] TF-133 긴 글 칸(설명·내용·개인 메모·질문) "편집" — 글 칸과 "취소" "저장" 표시, 자동 초점 (`ItemDetail.tsx:365`)
- [ ] TF-134 긴 글 칸 "저장"/"저장 중" — 서버 저장 후 읽기 모드, 실패 시 오류 토스트하고 편집 유지. 새로고침 확인 (`ItemDetail.tsx:380`)
- [ ] TF-135 긴 글 칸 "취소" — 편집 버리고 읽기 모드 (`ItemDetail.tsx:402`)
- [ ] TF-136 긴 글 편집 중 다른 화면 이동 — "저장하지 않고 이동할까요?" 창("계속 편집"/"버리고 이동"), 저장 중이면 "아직 저장하는 중이에요" (`ItemDetail.tsx:359`, `navigation-guard.tsx:141`)
- [ ] TF-137 원문 구획 "원문" 인용 + "기록에서 보기" 링크 — 미팅 `?tab=record`로 이동 (`ItemDetail.tsx:486`)
- [ ] TF-138 원문 미팅이 없거나 보관됨 — "기록을 열 수 없어요." (`ItemDetail.tsx:479`)
- [!] TF-139 "나온 기록" 구획 미팅 줄 링크 — 미팅 화면으로 이동; 보관 미팅이면 "보관한 원문이에요. 미팅을 복원하면 다시 열 수 있어요." (`ItemDetail.tsx:502`) ⟦가져가기만 해도 "나온 기록"이 생김 → TF-D01⟧

## 항목 상세 — 할 일 (`?detail=task:<id>` · `ItemDetail.tsx` TaskBody)
- [x] TF-140 머리 체크박스 "완료" — 완료/완료 취소 서버 저장, 되돌리기 토스트·⌘Z (`ItemDetail.tsx:684`) ⟦완료/완료 취소 저장, 취소 시 이전 상태(시작 전)로(D-PRD-05)⟧
- [ ] TF-141 "할 일 제목" 칸 — TF-130과 같이 저장 (`ItemDetail.tsx:691`)
- [x] TF-142 "상태" 선택(시작 전/진행 중/완료) — 서버 저장, 완료로 바꾸면 완료 토스트 (`ItemDetail.tsx:700`) ⟦상태 진행 중 저장·새로고침 확인⟧
- [x] TF-143 "우선순위" 선택(높음/보통/낮음) — 바로 저장, 새로고침 확인 (`ItemDetail.tsx:716`) ⟦우선순위 높음 저장·새로고침 확인⟧
- [~] TF-144 "기한" 날짜 칸 — 바로 저장, 지우면 기한 없음. 목록 묶음 이동 확인 (`ItemDetail.tsx:735`) ⟦기한 2026.12.10 저장 확인(키 입력). 지우기·묶음 이동은 아직. 달력 버튼 이름 영어 → TF-D03⟧
- [~] TF-145 "설명" 긴 글 칸 — 비었으면 "아직 설명이 없어요." (`ItemDetail.tsx:754`) ⟦설명 저장·새로고침 확인. 빈 상태 문구는 아직⟧
- [x] TF-146 "고칠 글" 구획 "글" 고르기(검색형, "고르지 않음", 없는 글이면 "찾을 수 없는 글") — 바로 저장, 위치 초기화 (`ItemDetail.tsx:902`) ⟦검색형 고르기(찾기 칸·고르지 않음·[QA] 서론 초안) → 저장, "위치: 글 맨 위" 나타남⟧
- [ ] TF-147 "위치" 고르기(글 제목 목록, "글 맨 위", 사라진 제목은 "찾을 수 없는 제목 · {title}") — 바로 저장 (`ItemDetail.tsx:925`)
- [x] TF-148 "글 열기" 링크 — 그 글(위치가 있으면 `?at=`)로 이동 (`ItemDetail.tsx:957`) ⟦"글 열기" → /docs/w/<id>⟧
- [ ] TF-149 "연결된 피드백" 줄 누르기 — 그 피드백 상세 (`ItemDetail.tsx:766`)
- [ ] TF-150 "‘{title}’ 연결 빼기" X — feedbackIds에서 빼서 바로 저장, 새로고침 확인 (`ItemDetail.tsx:770`)
- [ ] TF-151 "피드백 잇기" 고르기(placeholder "고르기") — 그 피드백 연결 바로 저장 (`ItemDetail.tsx:792`)
- [ ] TF-152 "수정 방법" 구획(계획에서 만든 할 일만) — 제목/"제목 없는 수정 방법", "선택 취소됨" (`ItemDetail.tsx:812`)
- [~] TF-153 "가져간 미팅" 미팅 줄 링크 — 미팅 화면으로 (`ItemDetail.tsx:827`) ⟦"가져간 미팅" 줄 표시(두 번째 미팅), 눌러 보지 않음⟧
- [!] TF-154 "다음 미팅에 가져가기" — 다음 미팅 taskIds에 추가 저장, 토스트 "‘{title}’에 가져가요.", 버튼 사라짐 (`ItemDetail.tsx:843`) ⟦저장·버튼 사라짐은 정상, 출처까지 바뀜 → TF-D01⟧
- [ ] TF-155 "수정 결과" 줄 누르기 — 그 수정 결과 상세 (`ItemDetail.tsx:855`)
- [ ] TF-156 "수정 결과 추가" — 이 할 일이 미리 체크된 '수정 결과 작성' 창 (`ItemDetail.tsx:863`)
- [x] TF-157 안내 "할 일 완료는 수정 결과 작성이나 교수 검토와 별개예요." (`ItemDetail.tsx:878`)
- [ ] TF-158 권한 없는 사용자(보관한 연구 등)에서 상세 편집 칸이 막히는지 확인(목록 줄은 막히지만 상세에는 권한 검사 없음) (`ItemDetail.tsx:633`, `TaskRow.tsx:70`)

## 항목 상세 — 피드백 (`?detail=feedback:<id>` · `ItemDetail.tsx` FeedbackBody)
- [ ] TF-159 "피드백 제목" 칸 — 바로 저장 (`ItemDetail.tsx:1094`)
- [x] TF-160 "상태" 선택(시작 전/진행 중/수정 결과 있음/보류/고치지 않음) — 바로 저장, 피드백 탭 칩 필터 결과 변화 확인 (`ItemDetail.tsx:1102`) ⟦진행 중 저장, 새로고침 유지⟧
- [ ] TF-161 "진행" 단계 표시(받은 피드백·수정 방법 n개·할 일 완료 n/n·수정 결과 n건·교수 확인 "요청 전/응답 기다리는 중/추가 수정 필요/수정 내용 확인") (`ItemDetail.tsx:1120`)
- [ ] TF-162 "원문" 인용·녹음 구간(전사문에서 만든 피드백) (`ItemDetail.tsx:1135`)
- [ ] TF-163 "내용" 긴 글 칸 — 비워 저장하면 "피드백 내용을 입력해 주세요." 오류 토스트 (`ItemDetail.tsx:1145`)
- [ ] TF-164 "고칠 글" 구획 줄 링크(연결된 할 일의 글·위치), 사라진 제목 안내 "제목을 찾을 수 없어요. 연결된 할 일에서 위치를 다시 골라 주세요." (`ItemDetail.tsx:1155`)
- [ ] TF-165 "할 일" 구획 줄 체크박스 "{title} 완료" — 완료 저장·되돌리기 (`ItemDetail.tsx:562`)
- [ ] TF-166 "할 일" 구획 줄 제목 누르기 — 그 할 일 상세 (`ItemDetail.tsx:570`)
- [x] TF-167 "할 일" 구획 "할 일 추가" — 피드백 제목(80자)으로 연결된 할 일 즉시 저장(원고 화면이면 그 글 연결), 토스트+"되돌리기"(삭제) (`ItemDetail.tsx:1184`, `ItemDetail.tsx:598`) ⟦피드백 제목으로 연결된 할 일 저장, 새로고침 유지⟧
- [ ] TF-168 "수정 결과" 줄 누르기 — 수정 결과 상세 (`ItemDetail.tsx:1193`)
- [ ] TF-169 수정 결과 없을 때 문구 — 할 일 모두 끝냈으면 "할 일을 모두 끝냈어요. 어떻게 고쳤는지 수정 결과로 남길 수 있어요." (`ItemDetail.tsx:1200`)
- [ ] TF-170 "수정 결과 추가" — 이 피드백이 미리 체크된 '수정 결과 작성' 창 (`ItemDetail.tsx:1207`)
- [ ] TF-171 "교수 응답" 구획 응답 배지("수정 내용 확인"/"추가 수정 필요"/"응답 전")와 코멘트 앞 160자 (`ItemDetail.tsx:1003`)
- [ ] TF-172 "검토 열기" 링크 — `/reviews/<요청>?item=&round=`로 이동 (`ItemDetail.tsx:1017`)
- [ ] TF-173 교수 코멘트가 있을 때 "할 일 추가" — 코멘트로 할 일 만들기(피드백 연결) (`ItemDetail.tsx:1021`)
- [ ] TF-174 검토 전 "검토 요청 만들기" — 수정 결과가 있으면 `?new=review&result=` 창, 없으면 비활성 + "수정 결과를 먼저 남겨 주세요." / "아직 검토 요청에 담지 않았어요." (`ItemDetail.tsx:1036`)
- [x] TF-175 "개인 메모" 긴 글 칸 — 안내 "나만 보는 메모예요. 교수·공동연구자에게 보이지 않아요.", 저장 확인 (`ItemDetail.tsx:1229`) ⟦메모 저장·새로고침 유지, 안내 문구 확인⟧
- [ ] TF-176 "나온 기록" 미팅 링크 (`ItemDetail.tsx:1238`)

## 수정 방법 (항목 상세 피드백 안 · `FeedbackPlans.tsx`)
- [x] TF-177 저장한 방법 카드 "방법 {number}"(· "AI 제안"), 제목·방법·"예상 결과"·"필요한 자료·준비할 것"·"확인이 필요한 가정", "할 일 {count}개" (`FeedbackPlans.tsx:131`) ⟦방법 1 카드 제목·방법 표시⟧
- [ ] TF-178 방법 편집 아이콘 "{title} 편집" — '수정 방법 편집' 창 열기 (`FeedbackPlans.tsx:156`)
- [x] TF-179 "선택 취소" — 상태 cancelled 저장, 토스트 "선택을 취소했어요. 만든 할 일은 그대로 있어요."+"되돌리기", 새로고침 확인 (`FeedbackPlans.tsx:168`) ⟦토스트 "선택을 취소했어요. 만든 할 일은 그대로 있어요."+되돌리기⟧
- [x] TF-180 방법 "할 일 추가" — 방법에서 할 일 즉시 저장, 토스트+"되돌리기", "할 일 n개" 증가 (`FeedbackPlans.tsx:176`) ⟦할 일 1개로 늘고 토스트⟧
- [x] TF-181 빈 문구 "아직 정한 수정 방법이 없어요." (`FeedbackPlans.tsx:190`)
- [x] TF-182 "직접 쓰기" — 빈 '수정 방법 작성' 창 열기 (`FeedbackPlans.tsx:195`) ⟦빈 '수정 방법 작성' 창⟧
- [x] TF-183 "연구 도우미에게 제안받기" — 제안 패널 열기/닫기(aria-expanded), 원문이 바뀌었으면 새 입력으로 다시 엶 (`FeedbackPlans.tsx:206`) ⟦제안 패널 열림 aria-expanded=true⟧
- [~] TF-184 "선택 취소한 방법 {count}개" 펼침 (`FeedbackPlans.tsx:240`) ⟦"선택 취소한 방법 1개" 표시, aria-expanded=false인데 안의 "다시 선택"이 DOM에 있음(눌러짐). 펼치기 동작은 따로 안 봄⟧
- [x] TF-185 취소한 방법 "다시 선택" — 상태 saved 저장, 토스트 "방법을 다시 선택했어요" (`FeedbackPlans.tsx:250`) ⟦토스트 "방법을 다시 선택했어요"⟧
- [x] TF-186 방법 창 "제목"(필수) 입력 (`FeedbackPlans.tsx:302`)
- [x] TF-187 방법 창 "어떻게 고칠지"(필수) 글 칸 (`FeedbackPlans.tsx:310`)
- [ ] TF-188 방법 창 "예상 결과" 글 칸 (`FeedbackPlans.tsx:318`)
- [ ] TF-189 방법 창 "필요한 자료·준비할 것" 글 칸 (`FeedbackPlans.tsx:326`)
- [ ] TF-190 방법 창 "확인이 필요한 가정" 글 칸 (`FeedbackPlans.tsx:334`)
- [~] TF-191 방법 창 "저장" — 필수 비면 "제목과 ‘어떻게 고칠지’를 입력해 주세요.", 성공 시 서버 저장·토스트 "수정 방법을 저장했어요"·창 닫힘, 새로고침 확인 (`FeedbackPlans.tsx:282`) ⟦저장 성공(토스트 "수정 방법을 저장했어요"). 빈 칸 저장 시 오류 문구는 확인 못 함(alert 없음, 창은 닫히지 않음)⟧
- [ ] TF-192 방법 창 "취소"·X·Esc — 닫힘(입력 있으면 X·Esc는 버림 확인) (`FeedbackPlans.tsx:346`)
- [ ] TF-193 방법 창 제목 — "수정 방법 편집"/"AI 제안 고쳐서 쓰기"(설명 "고친 뒤 저장해야 기록에 남아요. 닫으면 저장되지 않아요.")/"수정 방법 작성" (`FeedbackPlans.tsx:268`)

## 수정 방법 제안(AI) (항목 상세 피드백 안 · `RevisionSuggestions.tsx`, `SmartSuggestionCard.tsx`)
- [~] TF-194 패널 "수정 방법 제안" 머리, "근거 · 이 피드백의 내용 · {count}자" (`RevisionSuggestions.tsx:216`) ⟦머리 "수정 방법 제안" 확인. 구분점(·)은 글자로 안 보여 캡처 확인 필요⟧
- [ ] TF-195 "이번 실행 설정" 펼침 (`RevisionSuggestions.tsx:227`)
- [ ] TF-196 "AI 모델" 선택(실행·저장 중 비활성) (`RevisionSuggestions.tsx:239`)
- [ ] TF-197 "답변 깊이" 선택 + 힌트(모델이 지원할 때만) (`RevisionSuggestions.tsx:253`)
- [?] TF-198 "제안받기" — AI 실행, 진행 표시 "제안을 저장하기 전에는 기록이 바뀌지 않아요." (기록은 안 바뀜) (`RevisionSuggestions.tsx:302`) ⟦1회 실행, 제안 0개 → TF-Q05⟧
- [ ] TF-199 "제안받기" 비활성 — 미리보기("이 미리보기에서는 AI를 실행할 수 없어요.")/AI 미설정/원문 비어 있음("원문이 비어 있어 제안받을 수 없어요.") (`RevisionSuggestions.tsx:304`)
- [ ] TF-200 "중단" — 실행 취소, "제안받기를 중단했어요. 기록은 바뀌지 않았어요." (`RevisionSuggestions.tsx:293`)
- [ ] TF-201 "다시 제안받기" — 남은 제안이 있으면 확인 창 "지금 보이는 AI 제안을 새 제안으로 바꿀까요? …"("다시 제안받기"/취소) (`RevisionSuggestions.tsx:114`)
- [ ] TF-202 원문 바뀜 안내 + "바뀐 원문 불러오기" — 새 원문으로 다시 준비, 기존 카드는 선택 불가 (`RevisionSuggestions.tsx:284`, `RevisionSuggestions.tsx:297`)
- [ ] TF-203 결과 요약 "AI 제안 {count}개를 확인해 주세요." / "남은 AI 제안이 없어요. 선택한 방법만 기록에 남았어요." (`RevisionSuggestions.tsx:327`)
- [ ] TF-204 카드 "AI 제안 {number} 닫기" X — 카드 숨김(저장 없음) (`SmartSuggestionCard.tsx:55`)
- [ ] TF-205 카드 "이 방법 선택"/"저장 중" — 방법 저장(서버), 토스트 "이 방법을 선택했어요. 수정 방법에서 할 일에 추가할 수 있어요.", 카드 "선택함" 표시, 새로고침 뒤 방법 목록에 있는지 (`SmartSuggestionCard.tsx:99`, `FeedbackPlans.tsx:224`)
- [ ] TF-206 카드 "고쳐서 쓰기" — 제안으로 채운 'AI 제안 고쳐서 쓰기' 창(저장해야 남음) (`SmartSuggestionCard.tsx:109`)
- [ ] TF-207 오류 — "AI 제안을 받지 못했어요. 다시 시도하거나 직접 작성해 주세요." 등, "응답한 AI 모델 · {model}" 표시 (`RevisionSuggestions.tsx:149`, `RevisionSuggestions.tsx:351`)

## 항목 상세 — 수정 결과 (`?detail=result:<id>` · `ItemDetail.tsx` ResultBody)
- [~] TF-208 "수정 결과 제목" 칸 — 바로 저장 (`ItemDetail.tsx:1373`) ⟦상세 제목 표시 확인, 고치기는 아직⟧
- [x] TF-209 "편집" — 지금 값으로 '수정 결과 편집' 창 열기 (`ItemDetail.tsx:1379`) ⟦"수정 결과 편집" 창이 지금 값으로 열림⟧
- [x] TF-210 "수정한 내용" 표시/"아직 적지 않았어요." (`ItemDetail.tsx:1388`)
- [ ] TF-211 "교수님이 볼 파일" 줄 링크(파일명·"파일 버전 v{number}"·볼 위치/"볼 위치 없음") — 자료 화면 그 버전으로 (`ItemDetail.tsx:1397`)
- [x] TF-212 파일 없음 문구 — "연결한 파일 버전을 열 수 없어요."/"아직 파일을 연결하지 않았어요."/"문서 외 수정이라 파일 없이 위에 적은 설명만 보여요." + "문서 수정에는 파일과 볼 위치가 필요해요. 편집에서 추가해 주세요." (`ItemDetail.tsx:1411`) ⟦"아직 파일을 연결하지 않았어요." + 파일·볼 위치 안내⟧
- [~] TF-213 "연결된 피드백·할 일" 피드백 줄 → 상세, 할 일 줄 체크·상세 / "연결된 항목이 없어요." (`ItemDetail.tsx:1427`) ⟦연결한 할 일 줄 표시 확인, 눌러 보지는 않음⟧
- [ ] TF-214 "교수 응답"(검토 항목이 있을 때) 요청 제목·응답 상태·"{number}차"/"차수 없음"·코멘트·"해결됨" 댓글 (`ItemDetail.tsx:1442`)
- [ ] TF-215 "{number}차에 보낸 내용" 링크(차수별) — 검토 화면 그 차수로 (`ItemDetail.tsx:1485`)
- [ ] TF-216 코멘트 "할 일 추가" — 코멘트로 할 일 만들기(결과의 피드백 연결) (`ItemDetail.tsx:1492`)
- [!] TF-217 검토 항목 없음 — "검토 요청 만들기"(파일·위치 빠진 문서 수정이면 비활성) (`ItemDetail.tsx:1504`) ⟦비활성 "검토 요청 만들기"와 "수정 결과를 먼저 남겨 주세요." → TF-D08⟧

## 항목 상세 — 결정·질문 (`?detail=decision|question:<id>` · `ItemDetail.tsx`)
- [~] TF-218 결정 본문·"이유"·"바꾼 이전 결정" 줄(→ 이전 결정 상세) (`ItemDetail.tsx:1256`) ⟦결정 본문·"나온 기록" 표시. 이유·이전 결정은 데이터 없어 못 봄⟧
- [x] TF-219 결정 "할 일 추가" — 결정 문장으로 할 일 저장, 토스트+"되돌리기" (`ItemDetail.tsx:1271`) ⟦결정 "할 일 추가" → 토스트 "할 일을 추가했어요."+되돌리기⟧
- [ ] TF-220 질문 "질문" 긴 글 칸(편집 권한 있을 때만, 10000자) — 비우면 "질문을 적어 주세요.", 저장 시 토스트 "질문을 고쳤어요."+"되돌리기"(이전 글 복구) (`ItemDetail.tsx:1300`)
- [x] TF-221 질문 "해결했어요" 체크 — open↔resolved 바로 저장(권한 없으면 비활성) (`ItemDetail.tsx:1317`) ⟦"해결했어요" 체크 저장⟧
- [ ] TF-222 질문 "가져간 미팅" 링크 (`ItemDetail.tsx:1334`)

## 원문 녹음 구간 (항목 상세 원문 · `SourceAudioClip.tsx`, `clip-trimmer.tsx`)
- [ ] TF-223 "녹음 구간 재생"/"녹음 구간 정지" — 그 구간만 재생 (`clip-trimmer.tsx:333`)
- [ ] TF-224 "시작 위치"/"끝 위치" 손잡이 끌기·방향키 — 재생 범위 조정(저장 없음) (`clip-trimmer.tsx:424`)
- [ ] TF-225 "구간 초기화" (`clip-trimmer.tsx:518`)
- [ ] TF-226 "반복 재생" 토글(aria-pressed) (`SourceAudioClip.tsx:228`)
- [ ] TF-227 "전체 녹음으로 이동" 링크 — 미팅 전사문 녹음 위치로 (`SourceAudioClip.tsx:240`)
- [ ] TF-228 재생 실패 오류 + "음성 내려받기"; 녹음 없으면 "재생할 수 있는 녹음이 없어요." (`SourceAudioClip.tsx:290`, `SourceAudioClip.tsx:201`)

## 수정 결과 작성·편집 창 (상세·`?new=result` · `ResultEditorDialog.tsx`, `QuickPdfUpload.tsx`, `ResultCreateHost.tsx`)
- [ ] TF-229 `?new=result&feedback=&task=&version=` — 창 "수정 결과 작성"이 미리 채워 열리고 주소에서 그 값이 지워짐(다른 연구 id는 무시) (`ResultCreateHost.tsx:46`)
- [x] TF-230 창 제목 "수정 결과 작성"/"수정 결과 편집", 설명 "저장해도 교수님께 공개되지 않아요."; 넓은 화면에서 연 버튼 자리에서 커지며 열림(동작 줄이기면 없음) (`ResultEditorDialog.tsx:139`, `ResultEditorDialog.tsx:48`) ⟦"수정 결과 작성"/"수정 결과 편집", "저장해도 교수님께 공개되지 않아요."⟧
- [x] TF-231 "제목"(필수) 입력 (`ResultEditorDialog.tsx:179`)
- [x] TF-232 "실제로 수정한 내용"/"실제로 한 일"(필수, 5줄, 예시 placeholder) 글 칸 (`ResultEditorDialog.tsx:190`) ⟦예시 placeholder 확인⟧
- [ ] TF-233 "수정 종류" 선택 "문서 수정"/"문서 외 수정" — 문서 외면 파일·볼 위치 칸 숨김 (`ResultEditorDialog.tsx:213`)
- [ ] TF-234 "파일" 선택("나중에 선택", 파일명 · v번호) + 안내 "문서 수정을 검토 요청에 넣으려면 파일과 볼 위치가 필요해요." (`ResultEditorDialog.tsx:235`)
- [ ] TF-235 "새 PDF 올리기" — 올리기 영역 펼침 (`QuickPdfUpload.tsx:138`)
- [ ] TF-236 "PDF 올리기" 영역 누르기/끌어 놓기("여기에 놓으면 이 PDF를 골라요") — PDF가 아니거나 500MB 넘으면 오류 (`QuickPdfUpload.tsx:150`)
- [ ] TF-237 고른 파일 줄 "선택됨"/"파일 업로드 중"(%)/"자료에 등록 중", 제거(X) (`QuickPdfUpload.tsx:168`)
- [ ] TF-238 "올릴 자료" 선택 "새 자료로 등록"/"{title}에 새 버전 추가" (`QuickPdfUpload.tsx:201`)
- [ ] TF-239 "올리기" — 업로드·자료 등록(서버), 토스트 "{fileName} v{number} 파일을 올리고 선택해 두었어요", 파일 칸에 자동 선택. 파일 없으면 비활성("PDF 파일을 고르면 올릴 수 있어요.") (`QuickPdfUpload.tsx:229`)
- [ ] TF-240 "업로드 중단" — "업로드를 중단했어요. 같은 파일로 다시 시도할 수 있어요." (`QuickPdfUpload.tsx:218`)
- [ ] TF-241 업로드 실패 행의 다시 시도, 등록만 실패 시 안내 "파일은 올렸지만 자료에 등록하지 못했어요. …" (`QuickPdfUpload.tsx:109`)
- [ ] TF-242 올리기 영역 "닫기" (`QuickPdfUpload.tsx:239`)
- [ ] TF-243 "볼 위치" 입력(예시 placeholder, 안내 "교수님이 먼저 볼 위치예요. 검토 요청에는 파일 전체가 공개돼요.") (`ResultEditorDialog.tsx:274`)
- [!] TF-244 "연결할 피드백" 체크박스 목록(이 연구의 모든 피드백, 보관 포함) (`ResultEditorDialog.tsx:290`) ⟦글자 클릭으로 체크 안 됨 → TF-D09. 보관 항목 섞임 → TF-Q04⟧
- [!] TF-245 "연결할 할 일" 체크박스 목록 (`ResultEditorDialog.tsx:317`) ⟦같음 → TF-D09⟧
- [ ] TF-246 "수정 결과 저장" 빈 필수 — "제목을 입력해 주세요."/"실제로 수정한 내용을 적어 주세요." 표시·흔들림·첫 빈 칸 초점 (`ResultEditorDialog.tsx:152`)
- [ ] TF-247 "수정 결과 저장"/"저장 중" — 서버 저장, 토스트 "수정 결과를 저장했어요", 창 닫힘. `?new=result`에서 열었으면 그 결과 상세가 열림, `continue=review`면 검토 요청 만들기 창으로 이어짐. 새로고침 뒤 연결 피드백·할 일·파일 확인 (`ResultEditorDialog.tsx:163`, `ResultCreateHost.tsx:75`)
- [ ] TF-248 "취소" — 창 닫힘 (`ResultEditorDialog.tsx:347`)
- [ ] TF-249 X·Esc·바깥 클릭 — 입력 있으면 "저장하지 않고 닫을까요?"("계속 작성"/"버리고 닫기"), 저장 중이면 닫기 막힘 (`shared.tsx:206`)

## 수정 결과 구획 (`/r/:researchId/meetings?type=review` · `ResultsSection.tsx`, 미팅 묶음과 겹침)
- [ ] TF-250 "수정 결과 {count}개" 접기/펼치기(aria-expanded) (`ResultsSection.tsx:62`)
- [ ] TF-251 세그먼트 "요청 전"(기본)/"요청에 포함"/"보관함" — 주소 `results=`에 반영 (`ResultsSection.tsx:74`)
- [ ] TF-252 결과 줄 누르기(요청 전·요청에 포함) — 수정 결과 상세, 부제 "피드백 {count}개"/"연결한 피드백 없음" (`ResultsSection.tsx:98`)
- [ ] TF-253 보관함 줄 "복원" — archivedAt 지움 서버 저장, 토스트 "복원했어요.", 새로고침 확인 (`ResultsSection.tsx:119`)
- [ ] TF-254 목록 찾기(`q`, 한글 초성 검색) 적용 (`ResultsSection.tsx:32`)
- [ ] TF-255 "수정 결과 작성" 링크 — `?type=review&new=result` 작성 창 (`ResultsSection.tsx:143`)
- [ ] TF-256 "검토 요청 만들기" 링크 — `?type=review&new=review` 창 (`ResultsSection.tsx:149`)

## 상태(빈/로딩/오류)
- [ ] TF-257 할 일 화면 로딩 — 지연 로드 중 LoadingState, 연구를 찾지 못하면 빈 화면(null) (`RmsApp.tsx:110`, `TasksHome.tsx:112`)
- [ ] TF-258 할 일 빈 상태 "남은 할 일이 없어요." + "할 일 추가"(추가 줄이 닫혀 있을 때) (`TasksHome.tsx:459`)
- [ ] TF-259 할 일 빈 상태(필터) "조건에 맞는 할 일이 없어요." + "필터 해제"(우선순위·기록·담당자·날짜·찾기 모두 초기화) (`TasksHome.tsx:456`, `TasksHome.tsx:463`)
- [ ] TF-260 할 일 빈 상태(보관함) "보관한 할 일이 없어요." (버튼 없음) (`TasksHome.tsx:458`)
- [ ] TF-261 피드백 빈 상태 "남은 피드백이 없어요." / "조건에 맞는 피드백이 없어요." (상태 칩만 바꿨을 때도 앞 문구인지 확인) (`TasksHome.tsx:651`)
- [ ] TF-262 할 일 창 빈 상태 "남은 할 일이 없어요." / "이 원고에 연결된 할 일이 없어요." (`TasksPanel.tsx:184`, `TasksPanel.tsx:150`)
- [ ] TF-263 항목 상세 로딩 뼈대(aria-busy) (`ItemDetail.tsx:239`)
- [ ] TF-264 항목 상세 없음 "이 항목을 열 수 없어요." + "닫기" (`ItemDetail.tsx:245`)
- [ ] TF-265 상세 구획 빈 문구 — "연결된 피드백이 없어요."/"아직 미팅에 가져가지 않았어요."/"아직 수정 결과가 없어요."/"아직 할 일이 없어요."/"아직 내용이 없어요."/"아직 메모가 없어요." (`ItemDetail.tsx:786`)
- [ ] TF-266 즉시 저장 실패(제목·상태·우선순위·기한·연결) — 오류 토스트, 화면 값이 서버 값으로 되돌아오는지 (`ItemDetail.tsx:281`)
- [ ] TF-267 할 일 완료 저장 실패 — "할 일 상태를 저장하지 못했어요. 다시 시도해 주세요." 또는 서버 메시지 토스트, 체크 원상태 (`use-task-completion.ts:197`)
- [ ] TF-268 메뉴 동작(미루기·우선순위·보관·가져가기) 실패 — 오류 토스트 (`TaskRow.tsx:93`)
- [ ] TF-269 수정 결과 구획 빈 문구 — "조건에 맞는 수정 결과가 없어요."/"보관한 수정 결과가 없어요."/"검토 요청에 담은 수정 결과가 없어요."/"아직 검토 요청 전인 수정 결과가 없어요." (`ResultsSection.tsx:131`)
- [ ] TF-270 창 저장 오류(피드백·수정 방법·수정 결과) — 창 안 오류 문구, 입력 유지 (`shared.tsx:417`)

## 단축키·제스처
- [ ] TF-271 J — 할 일/피드백 목록에서 다음 줄로 초점(입력 칸·조합 키 중에는 무시, 한글 자판에서도 같은 자리) (`list-keys.ts:31`, `TasksHome.tsx:418`)
- [ ] TF-272 K — 이전 줄로(처음이면 마지막 줄) (`list-keys.ts:55`)
- [ ] TF-273 Enter — 초점 줄 열기(항목 상세) (`list-keys.ts:4`)
- [ ] TF-274 X — 초점 줄의 할 일 체크(피드백 줄·비활성 체크박스는 무시) (`list-keys.ts:46`)
- [ ] TF-275 ⌘Z / Ctrl+Z — 방금 완료한 할 일 되돌리기(6초 안, 입력 칸 안에서는 글자 되돌리기) (`use-task-completion.ts:79`)
- [ ] TF-276 Esc — 빠른 추가 줄 닫기 / 제목 칸 되돌리기 / 항목 상세 닫기(창·메뉴가 먼저) (`TaskRow.tsx:294`, `ItemDetail.tsx:453`, `ItemDetail.tsx:146`)
- [ ] TF-277 Enter(제목 칸) — 저장(칸 밖으로) (`ItemDetail.tsx:452`)
- [ ] TF-278 Shift+F10 / 우클릭 / 길게 누르기 — 할 일 줄 동작 메뉴 (`RowActions.tsx:56`)
- [ ] TF-279 주간 띠 ←/→/PageUp/PageDown/Home/End (`WeekStrip.tsx:75`)
- [ ] TF-280 녹음 구간 손잡이 ←↓/→↑ (`clip-trimmer.tsx:266`)
- [ ] TF-281 휴대폰 할 일 줄 오른쪽 밀기=완료/완료 취소, 왼쪽 밀기=내일로 미루기 (`TaskRowFrame.tsx:86`)
- [ ] TF-282 SwipeRow(공용 스와이프 줄: start/end 동작, 30%·최소 88px 또는 튕김) — 이 묶음 화면에서는 쓰지 않음, 다른 묶음 목록에서 확인 (`RowActions.tsx:147`, `swipe.ts:12`)
- [ ] TF-283 ⌘K "할 일 추가"(`/tasks?new=task`)·"피드백 추가"(`?new=feedback`)·"수정 결과 작성"(`?new=result`) 진입 — 각각 이 묶음의 줄/창이 열림 (`lib/command-items.ts:309`)

## 이 묶음에서 다룬 .tsx 파일
- `pages/tasks/TasksHome.tsx`
- `components/tasks/TaskRow.tsx`
- `components/tasks/TasksPanel.tsx`
- `components/tasks/TaskCreateDialog.tsx`
- `components/feedback/FeedbackCreateHost.tsx`
- `components/item-detail/ItemDetail.tsx`
- `components/item-detail/FeedbackPlans.tsx`
- `components/item-detail/ResultCreateHost.tsx`
- `components/TaskRowFrame.tsx`
- `components/row-actions/RowActions.tsx`
- `pages/student/ResultEditorDialog.tsx`
- `pages/student/QuickPdfUpload.tsx`
- `pages/student/RevisionSuggestions.tsx`
- `pages/student/SmartSuggestionCard.tsx`
- `components/meetings/ResultsSection.tsx` (미팅 묶음과 겹침)
- `components/home/WeekStrip.tsx` (할 일 화면 거르기 모드만; 홈 일정 목록 모드는 홈 묶음)
- `components/recording/SourceAudioClip.tsx`
- `components/kokonut/clip-trimmer.tsx` (녹음 구간 조작만)
- 참고(.ts·공용): `components/task-row-motion.ts`, `components/row-actions/swipe.ts`, `lib/list-keys.ts`, `lib/use-task-completion.ts`, `lib/item-detail.ts`, `lib/legacy-routes.ts`, `lib/navigation-guard.tsx`, `pages/student/shared.tsx`(FormDialog·SaveActions·SearchInput), `components/margin-panel/PanelModeActions.tsx`(창 크기 버튼만)
