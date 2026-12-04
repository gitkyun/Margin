# 홈·미팅 결함 영수증

- 배포본: https://margin-research.pages.dev (main `320dbfc`), 2026-12-05, 앱 안 브라우저, 학생 체험 계정
- 테스트 연구 "[QA 12-05] 전체 검수용 연구", 미팅 "지도 미팅"(`2ad10435-…`). 기준 연구는 건드리지 않음
- 너비·테마: 1440 다크(계정 테마 쿠키가 다크). 측정은 DOM 스크립트

## HM-D01 · P3 · 화면 안 탭에 탭 패널 연결이 없음(공용 Tabs) · DR-A11Y-01·HM-022
- 재현: 연구 홈 "할 일·알림·최근 미팅·최근 글·자료" 탭의 접근성 속성 확인
- 실제: `role=tab`(Base UI)인데 `aria-controls`가 없고, 내용 영역에 `role=tabpanel`이 없음. 화면 읽기 프로그램에서 탭과 내용이 이어지지 않음
- 원인: 공용 `components/ui/tabs.tsx`가 `TabsList`·`TabsTab`만 쓰고 `TabsPanel`을 두지 않음. 이 래퍼를 쓰는 7곳(미팅 기록 구획 탭 포함) 모두 같음
- 수정 방향: 래퍼에 패널 id를 받아 `aria-controls`를 붙이거나 내용 영역을 `TabsPanel`로 감쌈(원인 한 곳)

## HM-D02 · P3 · 미팅 메모의 작은 누르는 대상 · DR-AFF-01·HM-201·HM-209
- 실제(1440): 메모 안 "원문 {n}번 항목 열기" 번호 버튼 15×15, 글 고르기 막대의 "형광펜 종류 고르기" 22×32
- 기대: 모든 대상 24×24 이상

## HM-D03 · P3 · 미팅 만들기 창이 앱 오류 문구 대신 브라우저 기본 말풍선을 띄움 · DR-STATE-04·HM-115
- 재현: 미팅 → `?new=1` "미팅 만들기" 창 → 이름을 비운 채 "미팅 만들기"
- 실제: 칸에 `aria-invalid`와 초점은 가지만, 앱 문구 "미팅 이름을 입력해 주세요."는 나오지 않고 브라우저 기본 검증("이 입력란을 작성하세요.")이 먼저 막음
- 기대: 입력 오류는 칸 아래 + `aria-live`(DR-STATE-04), 앱 문구로
- 원인: `MeetingsPage.tsx:284` `<form onSubmit={create}>`에 `noValidate`가 없고 이름 칸이 `required`. 같은 파일의 항목 창(`:2282`)·피드백 직접 추가 창은 `noValidate`라 앱 문구가 나옴. 앱 전체 `<form>` 52곳 중 `noValidate` 6곳 — required 칸이 있는 다른 창도 같은지 다른 묶음에서 확인

## HM-D04 · P3 · 미팅 이름을 고치고 Enter 하면 초점이 사라짐 · DR-A11Y(초점 관리)·HM-131
- 재현: 기록 머리 "{제목}, 이름 고치기" → 고친 뒤 Enter
- 실제: 저장되고(버튼 이름 "[QA] 두 번째 미팅 이름 바꿈, 이름 고치기") `document.activeElement`가 BODY
- 기대: 제목 버튼으로 초점이 돌아옴

## HM-D05 · P3 · 동작 메뉴 항목이 모두 `menuitemradio`·`aria-checked=false`로 읽힘(공용) · DR-A11Y-06 (TF-Q02 확정)
- 재현: 기록 머리 "기록 메뉴", 할 일 줄 ⋯ 메뉴, 항목 상세 ⋯ 메뉴
- 실제: "기록 정보 편집"·"미팅 취소"·"보관"·"내일로 미루기" 등 모든 동작 항목이 `role=menuitemradio aria-checked=false`. 화면 읽기 프로그램이 "선택 안 됨 라디오 메뉴 항목"으로 읽음
- 원인: Montage `MenuItem` 기본(normal) 변형이 `role:"menuitemradio"`를 박아 둠(`@montage-ui/core/dist/components/menu/index.mjs:140`). 앱 래퍼 `components/ui/dropdown-menu.tsx` `DropdownMenuItem`(14곳 사용)이 그대로 씀. props가 뒤에 펼쳐지므로 래퍼에서 `role="menuitem"`과 `aria-checked` 제거로 고칠 수 있음(원본 수정 불필요)

## HM-D06 · P3 · 방금 만든 미팅을 그 자리에서 취소하면 취소 띠·되돌리기가 안 나오고 "녹음 시작"이 그대로 · CQ(상태 반영)·HM-143·HM-147
- 재현: 미팅 만들기 → 저장 직후 주소 `?mode=prepare` → "기록 메뉴" → "미팅 취소" → 확인
- 실제: 토스트 "미팅을 취소했어요.", 상태 배지 "취소". 그러나 "취소한 미팅이에요." 띠와 "취소 되돌리기" 버튼이 없고 머리에 "녹음 시작"·"기록 남기기"가 남음. 새로고침해도 주소에 `mode=prepare`가 있으면 같음. 되돌리기는 메뉴에서만 가능
- 원인: `lib/record-view.ts:113` `recordMode()`가 주소 `mode=prepare`를 상태보다 먼저 봐서 `cancelled`를 덮음(`record`는 끝난 기록이면 무시하는데 `prepare`는 무시하지 않음)

## HM-D07 · P2 · 미팅 "보관" 직후 토스트 "되돌리기"가 아무 일도 하지 않음 · CQ(되돌리기 약속)·D-PRD-04·HM-145
- 재현(2회, 테스트 연구 "[QA] 두 번째 미팅 이름 바꿈"):
  1. 기록 화면 "기록 메뉴" → "보관"
  2. 토스트 "보관했어요."가 뜨면 약 1초 뒤 "되돌리기"
  3. 새로고침
- 실제: 미팅이 계속 보관 상태(목록에서 빠지고 "보관한 기록 1개"). 되돌리기 뒤 성공·실패 토스트 모두 없음(토스트 관찰 결과 "보관했어요. 되돌리기" 하나뿐). 보관함의 "복원" 버튼으로는 정상 복원됨
- 원인 후보: `components/meetings/RecordHeader.tsx:90` 되돌리기가 보관 전 `meeting` 객체(낡은 값)로 `update({archivedAt: undefined})`를 부름. 서버 `rms_save_record`는 낡은 `updatedAt`이면 거부하거나 같은 내용이면 그대로 돌려줌. 다른 화면의 복원(`ItemDetail.tsx:172`, `RecordList.tsx:180`)은 최신 기록(`current`)을 다시 찾아 저장해서 정상. 수정 단계에서 미리보기 빌드로 확정
- 영향: D-PRD-04(버튼 + 되돌리기)의 되돌리기가 미팅에서 동작하지 않음
