# 셸·설정·계정·목록 기능 체크리스트
- 기준 커밋: 320dbfc
- 범위:
  - 라우트(`apps/home-preview/src/RmsApp.tsx`): `/r`(내 연구 목록 · 진행 중/완료/보관함/휴지통), `/r/new`(연구 만들기·서비스 소개), `/account`(예전 주소), `/r/:id/settings|writing|materials|planning|folders|questions|decisions|assistant|feedback|tasks/:id|results|reviews`(LegacyRedirect·LegacyOr), `/signup?invite=`(초대 가입·InviteGate), `/join?token=`(연구 초대 수락), `*`(찾을 수 없음 2종), 로그인 전 이동·초기 로딩·불러오기 실패
  - 셸: `components/WorkspaceShell.tsx`, `components/shell/*`(TopBar·SideRail·BottomDock·MobileTabBar·MobileLayerHead·ProductFeedbackDialog·shell-menus), 알림 시트, 띠(배너), ⌘K 팔레트, ? 단축키 도움말, G 단축키, ] 키
  - 계정·설정: `components/AccountMenuPanel.tsx`, `components/settings/*`, `pages/SettingsPage.tsx`, `pages/settings/*`, ThemeSwitch·LanguageSwitch·LanguageMenu·HourStyleSwitch·SubscriptionPlans·AIModelSelector(설정 안)
  - 목록: `pages/AuthPages.tsx`의 `ResearchSelectPage`, `ResearchCardMenu.tsx`, `PermanentResearchDelete.tsx`, `SlideToConfirm.tsx`, `lib/research-card-actions.ts`
  - 온보딩: `pages/OnboardingPage.tsx`, `components/onboarding/*`
  - 초대: `pages/InvitePages.tsx`, `pages/JoinPage.tsx`, `InviteLinkButton.tsx`, `EmailChips.tsx`, `TagChips.tsx`, `pages/settings/ProjectInvites.tsx`
  - 공용: `ConfirmDialog.tsx`, `GuideReplay.tsx`, `AppCrash.tsx`, `SectionBoundary.tsx`, `pages/student/shared.tsx`(FormDialog·BackLink·SearchInput)
- 표기: 서버 저장 = Supabase에 기록됨(새로고침 후 유지 확인), 브라우저 저장 = 쿠키·localStorage(같은 브라우저에서만 유지), 저장 안 함 = 화면 상태만
- 비교 기준 연구 '대학원생 연구 기록 경험'은 건드리지 않음. 상태를 바꾸는 항목(완료·보관·휴지통·삭제·초대)은 검수용 연구로만 시험.

## 진입·라우팅 (`RmsApp.tsx` · `App`/`WorkspaceRoutes`)
- [ ] SH-001 로그인 전 연구 주소 접근 — `/r` 등 앱 주소를 로그아웃 상태로 열면 `/login?next=<원래 주소>`로 replace 이동, 로그인 후 원래 주소로 돌아오는지 (`RmsApp.tsx:443`)
- [ ] SH-002 초기 로딩 — 세션 확인 전·허용 목록 등록(admit) 전 `InitialLoading`; 연구 홈 진입이면 홈 뼈대(`연구 홈을 불러오는 중`), 그 외 `불러오는 중` 스피너 (`RmsApp.tsx:118`, `RmsApp.tsx:463`)
- [ ] SH-003 "기록을 불러오지 못했어요" 전체 오류 화면 — 워크스페이스 첫 불러오기 실패 시 자물쇠 아이콘·오류 문구·"인터넷 연결과 로그인한 계정을 확인해 주세요." 표시 (`RmsApp.tsx:136`)
- [ ] SH-004 "다시 불러오기"(전체 오류 화면의 ErrorNotice) — refresh() 재시도, 성공 시 정상 화면 (`RmsApp.tsx:141`)
- [ ] SH-005 "다른 계정으로 로그인" — supabase signOut 후 로그인 화면으로 (`RmsApp.tsx:143`)
- [ ] SH-006 "최신 기록을 불러오지 못했어요"(틀 밖 화면 알림) — `/r/new` 등 셸 밖 화면에서 새로 불러오기 실패 시 상단 alert + "다시 불러오기" 버튼; 셸 안에서는 이 알림 대신 셸 띠만 보여야 함(중복 없음) (`RmsApp.tsx:155`)
- [ ] SH-007 "페이지를 찾을 수 없어요"(앱 안 404) — 셸 라우트에 안 맞는 로그인 후 주소(예: `/schedule` 단독 등 정규식 통과 후 미매칭) → `404` + "주소가 맞는지 확인해 주세요." + "내 연구로 이동" 링크(`/r`) (`RmsApp.tsx:271`)
- [ ] SH-008 "페이지를 찾을 수 없어요"(공개 틀 404) — 앱 주소 정규식에 안 맞는 주소(예: `/abc`) → 공개 틀 안 검색 아이콘 + "첫 화면으로" 링크(`/`) (`RmsApp.tsx:425`)
- [ ] SH-009 `/account` 예전 주소 — `/r?settings=profile`로 replace 이동해 설정 창 프로필 칸이 열림; `?tab=appearance|notifications|ai|usage|shortcuts` → `settings=display|notifications|assistant|usage|shortcuts` (`RmsApp.tsx:188`, `settings-sections.ts:91`)
- [ ] SH-010 `/r/:id/settings?tab=…` 예전 주소 — `basic→research`, `members→people`, `schedule→schedule`, `lifecycle→danger`로 `/r/:id?settings=`가 열림, 다른 쿼리는 유지 (`settings-sections.ts:91`)
- [ ] SH-011 `/r/:id/settings?tab=phases` 예전 주소 — `/r/:id/flow`로 이동 (`settings-sections.ts:101`)
- [ ] SH-012 LegacyRedirect: `/r/:id/writing[/:doc]` → `/r/:id/docs?kind=writing` 또는 `/docs/w/:doc` (`legacy-routes.ts:25`)
- [ ] SH-013 LegacyRedirect: `/r/:id/materials[/:m]` → `/docs?kind=material` 또는 `/docs/m/:m` (`legacy-routes.ts:30`)
- [ ] SH-014 LegacyRedirect: `/r/:id/planning` → `/flow`, `?tab=schedule`이면 `/meetings?type=poll`; `/flow?tab=schedule`도 같은 곳(LegacyOr) (`legacy-routes.ts:35`, `RmsApp.tsx:217`)
- [ ] SH-015 LegacyRedirect: `/r/:id/folders/:f` → `/docs?folder=f` (`legacy-routes.ts:42`)
- [ ] SH-016 LegacyRedirect: `/r/:id/questions/:q`·`/decisions/:d` → `/r/:id?detail=question:q|decision:d` (`legacy-routes.ts:47`, `legacy-routes.ts:105`)
- [ ] SH-017 LegacyRedirect: `/r/:id/tasks/:t[?full=1]` → `/tasks?detail=task:t`; `/tasks?new=1` → `/tasks?new=task`(LegacyOr) (`legacy-routes.ts:54`)
- [ ] SH-018 LegacyRedirect: `/r/:id/feedback[/:f]` → `/tasks?view=feedback[&detail=feedback:f]`, `?new=1` → `/r/:id?new=feedback` (`legacy-routes.ts:67`)
- [ ] SH-019 LegacyRedirect: `/r/:id/results[/:r]` → `/meetings?type=review[&detail=result:r]`, `?new=1` → `new=result` (`legacy-routes.ts:79`)
- [ ] SH-020 LegacyRedirect: `/r/:id/reviews[?new=1|result=]` → `/meetings?type=review[&new=review]` (`legacy-routes.ts:87`)
- [ ] SH-021 LegacyRedirect: `/r/:id/assistant[?document=&tab=overview]` → `?panel=assistant[&panelView=suggestions]`, document가 있으면 그 글(`/docs/w/:doc`) 위에서 (`legacy-routes.ts:96`)
- [ ] SH-022 LegacyRedirect 대상 없음 — 규칙에 안 맞는 예전 주소는 `/r`로 replace (`RmsApp.tsx:51`)
- [ ] SH-023 없는/휴지통/권한 없는 연구 주소 — `/r/:없는id`(예전 주소 포함) → "이 연구를 열 수 없어요" + "휴지통에 있거나 접근 권한이 없는 연구예요." + "내 연구로 돌아가기"(`/r`) (`WorkspaceShell.tsx:596`)
- [ ] SH-024 탭 제목(document.title) — 셸 화면은 `{화면} · {연구 이름} · 마진`, `/r`은 `내 연구 · 마진`, `/r?view=trash`는 `휴지통 · 마진`, `/r/new`는 `연구 만들기 · 마진`, `/join`은 `연구 초대 · 마진`, 404는 `페이지를 찾을 수 없어요 · 마진` (`WorkspaceShell.tsx:571`, `RmsApp.tsx:336`)
- [ ] SH-025 AppCrash "화면을 표시하지 못했어요" — 라우터 errorElement; 흰 화면 대신 안내 + "새로고침"(location.reload) (`AppCrash.tsx:22`, `AppCrash.tsx:28`)
- [ ] SH-026 AppCrash "내 연구로 이동" — `/r`로 전체 이동 (`AppCrash.tsx:29`)
- [ ] SH-027 SectionBoundary "이 부분을 표시하지 못했어요. 저장한 내용은 그대로 있어요." — 부분 오류(PDF 뷰어·원고 편집기·로드맵 등) + "다시 불러오기"로 그 부분만 다시 그림; 다른 문서로 옮기면(resetKeys) 자동 복구 (`SectionBoundary.tsx:29`)

## 상단 줄 (모든 셸 화면 · `components/shell/TopBar.tsx`)
- [ ] SH-028 "본문으로 이동" 건너뛰기 링크 — Tab 첫 초점에서 보이고 Enter 시 `#main-content`로 이동 (`WorkspaceShell.tsx:647`)
- [ ] SH-029 로고(aria "마진 홈" / 교수 계정은 "마진 받은 검토 요청") — 연구 안이면 `/r/:id`, 밖이면 `/r` (`TopBar.tsx:60`)
- [ ] SH-030 연구 전환 버튼(연구 이름 + ▾, title=연구 이름) — 연구 안에서만 보임, 누르면 "연구 전환" 메뉴 (`TopBar.tsx:162`)
- [ ] SH-031 연구 전환 메뉴 항목(연구 이름들) — 휴지통 제외, 보관 연구는 지금 연구일 때만 표시, 지금 연구에 선택 표시, 고르면 `/r/:id` (`TopBar.tsx:171`)
- [ ] SH-032 연구 전환 "새 연구 만들기" — `/r/new` (`TopBar.tsx:183`)
- [ ] SH-033 연구 전환 "모든 연구 보기" — `/r` (`TopBar.tsx:190`)
- [ ] SH-034 연구 전환 메뉴 키보드·Esc — ↑↓ 이동, Enter 선택, Esc 닫고 버튼으로 초점 복귀, 긴 이름 말줄임 + title (`TopBar.tsx:168`)
- [ ] SH-035 주요 메뉴 "홈" — `/r/:id`, `/flow`·`/planning`에서도 켜짐 (`TopBar.tsx:94`, `shell-menus.ts:23`)
- [ ] SH-036 주요 메뉴 "미팅" — `/r/:id/meetings`, `/results`·`/reviews`에서도 켜짐; 안 읽은 교수 응답이 있으면 점(sr "새 응답 있음") (`TopBar.tsx:101`)
- [ ] SH-037 주요 메뉴 "원고" — `/r/:id/docs?kind=writing`, `/writing`·`/materials`에서도 켜짐 (`shell-menus.ts:51`)
- [ ] SH-038 주요 메뉴에 "할 일" 없음 — 데스크톱 상단 메뉴는 홈·미팅·원고 셋(할 일은 아래 탭·옆 창), 교수 전용 계정이면 메뉴 자체 숨김 (`TopBar.tsx:77`)
- [ ] SH-039 주요 메뉴 마우스 올림 말풍선(hover 전용) — 이름 + 미리보기 한 줄(navPreview) + 단축키(G H/G M/G W…) 표시 (`TopBar.tsx:88`)
- [ ] SH-040 찾기 아이콘(aria "이 연구에서 찾기"/"연구 찾기"/"검토 요청 찾기") — ⌘K 팔레트 열기, 말풍선에 ⌘K (`TopBar.tsx:114`)
- [ ] SH-041 알림 종(aria "새 알림 {count}개 보기") — 알림 시트 열기; 안 읽은 것 있으면 빨간 점, 말풍선 "새 알림 {count}개"/"새 알림이 없어요." (`TopBar.tsx:125`)
- [ ] SH-042 계정 아바타(aria "계정 메뉴") — 계정 메뉴 열기·닫기(aria-expanded), 이름 첫 글자 표시 (`AccountMenuPanel.tsx:137`)

## 계정 메뉴 (`components/AccountMenuPanel.tsx` · `WorkspaceShell.tsx` AccountMenu)
- [ ] SH-043 머리 — 아바타·이름·이메일·요금제 "Free"(교수 전용 계정은 요금제 없음) (`AccountMenuPanel.tsx:162`, `WorkspaceShell.tsx:190`)
- [ ] SH-044 "설정" — 지금 주소에 `?settings=profile` 붙여 설정 창(프로필) 열기, 뒤로 가기로 닫힘 (`WorkspaceShell.tsx:194`)
- [ ] SH-045 "사용 안내" — `/guide` (`WorkspaceShell.tsx:199`)
- [ ] SH-046 "마진에 의견 보내기" — 의견 보내기 창 열기 (`WorkspaceShell.tsx:204`)
- [ ] SH-047 "자료·개인정보 안내"(휴대폰 폭에서만) — `/privacy`; 데스크톱 메뉴에는 없음 (`WorkspaceShell.tsx:210`)
- [x] SH-048 "화면 테마" 라이트/다크/시스템(아이콘 셋, menuitemradio) — 즉시 테마 변경, 쿠키 `margin-theme`에 브라우저 저장(새로고침 유지, 서버 저장 아님), 설정 창 화면 칸과 동기화 (`AccountMenuPanel.tsx:206`) ⟦라이트/다크/시스템 menuitemradio, aria-checked 반영(라이트 true)⟧
- [ ] SH-049 "로그아웃" 길게 누르기 — 1초 누르면 로그아웃, 누르는 동안 "계속 누르세요", 놓으면 "길게 누르기"로 취소; 마우스·터치·Enter/Space 길게 모두 동작, 포인터가 벗어나거나 초점 잃으면 취소 (`AccountMenuPanel.tsx:245`)
- [ ] SH-050 로그아웃 시 저장 중 — 편집 저장 중이면 토스트 "아직 저장하는 중이에요" 후 로그아웃 안 함 (`WorkspaceShell.tsx:159`)
- [ ] SH-051 로그아웃 확인 "로그아웃할까요?" — 저장 안 한 입력이 있으면 "저장하지 않은 내용은 사라져요." + "취소"/"로그아웃"(빨강); 취소 시 그대로 (`WorkspaceShell.tsx:163`)
- [ ] SH-052 로그아웃 완료 — signOut 후 `/login`으로, 실패 시 오류 토스트, 메뉴 다시 그려 아바타로 초점 복귀 (`WorkspaceShell.tsx:170`)
- [x] SH-053 계정 메뉴 키보드 — 열면 첫 항목 초점, ↑↓/Home/End 이동(테마 셋은 한 줄로 취급), ←→ 테마 즉시 바꿈, Esc 닫고 아바타로 초점, Tab은 메뉴 닫기 (`AccountMenuPanel.tsx:91`) ⟦키보드 Enter로 열면 첫 항목 "설정"에 초점, Esc로 닫히고 초점이 계정 메뉴로⟧
- [ ] SH-054 계정 메뉴 바깥 누르기 — 닫힘, 창 크기 바꾸면 위치 다시 계산 (`AccountMenuPanel.tsx:77`)

## 마진에 의견 보내기 창 (`components/shell/ProductFeedbackDialog.tsx`)
- [ ] SH-055 "평점" 1~5 선택 — 고르면 메일 본문 첫 줄 "평점 n/5" (`ProductFeedbackDialog.tsx:64`)
- [ ] SH-056 "의견 유형" "불편해요"/"제안해요"/"오류예요" 선택 (`ProductFeedbackDialog.tsx:77`)
- [ ] SH-057 "의견" 입력(최대 600자) — 비어 있으면 "메일 작성 열기" 꺼짐 (`ProductFeedbackDialog.tsx:90`)
- [ ] SH-058 "화면 경로와 창 너비도 보내기" 체크 — 켜면 본문에 `경로 · 너비px` 추가 (`ProductFeedbackDialog.tsx:98`)
- [ ] SH-059 "메일 작성 열기" — `mailto:admin@margin.com?subject=마진에 의견 보내기&body=…` 열기(서버 저장 없음) (`ProductFeedbackDialog.tsx:109`)
- [ ] SH-060 "닫기"·Esc·× — 창 닫기; 바깥 누르기로는 닫히지 않음(disableOutsideClickClose) (`ProductFeedbackDialog.tsx:106`, `ProductFeedbackDialog.tsx:53`)

## 알림 시트 (`WorkspaceShell.tsx` 알림 Sheet)
- [ ] SH-061 "알림" 시트 열기·닫기 — 종 버튼, `?notifications=1` 주소로도 열리고 주소에서 값이 지워짐; Esc·바깥 누르기·×로 닫힘 (`WorkspaceShell.tsx:276`, `WorkspaceShell.tsx:893`)
- [ ] SH-062 설명 문구 — 연구 없는 계정 "검토 요청과 댓글, 미팅 시간 조율 알림을 확인하세요.", 그 외 "교수 응답과 댓글, 담당 할 일, 미팅 일정, 공동연구 알림을 확인하세요." (`WorkspaceShell.tsx:897`)
- [ ] SH-063 "알림 필터" "읽지 않음"(개수)/"전체" 세그먼트 — 목록 걸러 보기(저장 안 함) (`WorkspaceShell.tsx:907`)
- [ ] SH-064 "검토 알림 빼고 모두 읽음" — 활동 알림 전체 읽음 처리(서버 저장), 새로고침 후 읽음 유지·종 점 사라짐 확인, 실패 시 오류 토스트 (`WorkspaceShell.tsx:920`)
- [ ] SH-065 활동 알림 한 줄 — 누르면 시트 닫고 해당 주소로 이동 + 그 알림 읽음(서버 저장); 제목 번역("새 기록을 추가했어요" 등)·"· 읽음" 표시 (`WorkspaceShell.tsx:933`)
- [ ] SH-066 검토 알림 한 줄(교수 응답·댓글·차수) — `/reviews/:id?item=&round=`로 이동, "{round}차 검토" 표시, 인용문 표시 (`WorkspaceShell.tsx:970`)
- [ ] SH-067 알림 설정 반영 — 설정 › 알림에서 끈 종류(검토/할 일/미팅/공동연구)는 활동 알림 목록·개수에서 빠짐 (`WorkspaceShell.tsx:283`)
- [ ] SH-068 "확인할 새 알림이 없어요." 빈 상태 (`WorkspaceShell.tsx:1004`)

## 띠(배너) (`WorkspaceShell.tsx` ShellBanners)
- [ ] SH-069 새로 불러오기 실패 띠 "최신 기록을 불러오지 못했어요. 지금 화면과 작성 중인 내용은 그대로 있어요." + "다시 불러오기" — 가장 먼저 표시, 다른 띠 숨김 (`WorkspaceShell.tsx:1051`)
- [ ] SH-070 연결 끊김 띠 "인터넷 연결이 끊겼어요. 연결되면 다시 저장해 주세요." — 브라우저 오프라인 전환 시 즉시, 온라인 복귀 시 사라짐 (`WorkspaceShell.tsx:1065`)
- [ ] SH-071 미리보기 띠 "미리보기 · 이 브라우저에만 저장돼요." + "로그인 화면으로" 링크(`/login`) — 미리보기 모드에서만 (`WorkspaceShell.tsx:1074`)
- [ ] SH-072 보관 연구 띠 "보관한 연구예요. 기록과 공유 중인 검토 요청은 그대로예요." + "연구 복원하기" — 누르면 `?settings=danger`(보관·삭제 칸) 열림 (`WorkspaceShell.tsx:1084`)

## 아이콘 줄(사이드 레일) (`components/shell/SideRail.tsx` · 연구 안 데스크톱)
- [ ] SH-073 "사이드 창 펼치기"/"사이드 창 접기"(≫/≪) — 마지막 연 탭으로 열기/닫기, 열림 상태 기억(새로고침 후 유지, 브라우저 저장) (`SideRail.tsx:112`, `WorkspaceShell.tsx:855`)
- [ ] SH-074 "도우미"(연구 도우미) — 옆 창 연구 도우미 탭 열기, 다시 누르면 닫기(aria-pressed) (`SideRail.tsx:143`)
- [ ] SH-075 문맥 탭(논문 번역·인용) — 원고 편집 화면/열린 PDF가 있을 때만 나타나고 누르면 그 탭 열기 (`SideRail.tsx:150`)
- [ ] SH-076 "할 일" — 옆 창 할 일 탭; 홈·할 일 화면에 들어오면 자동으로 도우미/결정·질문으로 바뀜 (`SideRail.tsx:160`, `WorkspaceShell.tsx:432`)
- [ ] SH-077 "결정·질문" — 옆 창 로그 탭 (`SideRail.tsx:166`)
- [ ] SH-078 "자료"(aria "글·자료") — 옆 창 자료 탭 (`SideRail.tsx:172`)
- [ ] SH-079 "의견"(aria "의견 보내기") — 마진에 의견 보내기 창 (`SideRail.tsx:182`)
- [ ] SH-080 "화면 배치" 메뉴 — "사이드 창 위치" 라벨 + "오른쪽"/"왼쪽": 즉시 틀에 반영, 연결 모드면 계정 preferences에 서버 저장(새로고침 후 유지), 실패 시 원래 위치로 되돌리고 오류 토스트 (`SideRail.tsx:282`)
- [ ] SH-081 "기본 너비로" — 사람이 끌어 바꾼 너비가 있을 때만 보임, 누르면 기본 너비 (`SideRail.tsx:329`)
- [ ] SH-082 "화면 설정 모두 보기" — `?settings=display` 설정 창 (`SideRail.tsx:335`)
- [ ] SH-083 "설정" 톱니 — `?settings=research`(연구 정보) 열기, 설정 창 열린 동안 켜짐 표시 (`SideRail.tsx:205`)
- [ ] SH-084 레일 키보드 — Tab 순서엔 하나만(로빙), ↑↓로 버튼 사이 이동, 마지막 초점 기억 (`SideRail.tsx:92`)
- [ ] SH-085 옆 창 너비 조절 손잡이(aria "패널 너비 조절") — 끌어서 너비, ←→ 키로 조절, Home·두 번 누르기로 기본 너비, 넓은 화면(원고·자료)은 별도 너비 기억 (`WorkspaceShell.tsx:696`, `PanelResizer.tsx:113`)
- [ ] SH-086 좁은 화면(1199px 이하) 겹친 옆 창 — 바깥 누르면 닫힘, 다른 화면으로 가면 닫힘 (`WorkspaceShell.tsx:422`, `WorkspaceShell.tsx:545`)
- [ ] SH-087 넓게/집중 모드에서 Esc — 팝업·메뉴가 열려 있지 않을 때 Esc 한 번에 기본 모드로 돌아감(같은 Esc로 팝업과 옆 창이 함께 바뀌지 않음) (`WorkspaceShell.tsx:385`)
- [ ] SH-088 `?panel=assistant|tasks|log|materials` 주소 — 해당 옆 창 탭이 열리고 주소에서 값 제거, 열림 기억 (`WorkspaceShell.tsx:509`)
- [ ] SH-089 화면 아래 바닥글 — "마진" · "문의 admin@margin.com"(mailto) · "자료·개인정보 안내"(`/privacy`); 휴대폰에서는 숨김 (`WorkspaceShell.tsx:681`)

## 휴대폰 아래 탭·층 (`components/shell/MobileTabBar.tsx` · `MobileLayerHead.tsx` · `BottomDock.tsx`)
- [~] SH-090 아래 탭 "홈" — `/r/:id`, 선택 표시(aria-current) (`MobileTabBar.tsx:25`) ⟦360에서 62×50, aria-current=page 확인. 눌러 보지는 않음⟧
- [~] SH-091 아래 탭 "미팅" — `/r/:id/meetings` (`MobileTabBar.tsx:25`) ⟦같음⟧
- [~] SH-092 아래 탭 "할 일" — `/r/:id/tasks` (휴대폰에서만 메뉴로 노출) (`MobileTabBar.tsx:25`) ⟦같음⟧
- [~] SH-093 아래 탭 "원고" — `/r/:id/docs?kind=writing` (`MobileTabBar.tsx:25`) ⟦같음⟧
- [ ] SH-094 아래 탭 "연구 도우미" — 화면 이동 없이 층(옆 창) 열기, 주소 한 칸 쌓음; 다시 누르면 닫기; 열린 동안 이 칸만 선택 표시 (`MobileTabBar.tsx:41`, `WorkspaceShell.tsx:483`)
- [ ] SH-095 휴대폰 층 뒤로 가기 — 브라우저 뒤로 가기로 층이 닫히고 원래 화면 유지 (`WorkspaceShell.tsx:475`)
- [ ] SH-096 층 머리 "옆 창 보기" 탭: 문맥 탭 · "연구 도우미" · "결정·질문" · "자료" — 고른 세그먼트로 전환, 마지막 세그먼트 기억 (`MobileLayerHead.tsx:29`)
- [ ] SH-097 아래 묶음(BottomDock) — 녹음 미니 줄 + 아래 탭이 쌓이고 본문·옆 창이 그 높이만큼 비켜 섬(가려지는 버튼 없음) (`BottomDock.tsx:7`)
- [ ] SH-098 교수 전용 계정·연구 밖 — 아래 탭 줄 안 보임 (`WorkspaceShell.tsx:875`)

## ⌘K 명령 팔레트 (`components/CommandPalette.tsx`)
- [x] SH-099 ⌘K / Ctrl+K — 어디서든 팔레트 열기·닫기 토글 (`WorkspaceShell.tsx:561`) ⟦Ctrl+K로 열림⟧
- [x] SH-100 "명령 팔레트" 입력칸 — 자동 초점, 안내문: 연구 안 "기록 제목, 메모·피드백·댓글 본문, 화면을 찾아요" / 밖 "연구 이름이나 화면을 찾아요" / 교수 "받은 검토 요청 제목이나 연구 이름을 찾아요" (`CommandPalette.tsx:96`) ⟦자동 초점, 안내문 "기록 제목, 메모·피드백·댓글 본문, 화면을 찾아요"⟧
- [x] SH-101 빈 입력 묶음 — "최근 기록"·"만들기"·"이동"·"다른 연구로"(연구 밖은 "연구") (`command-items.ts:515`) ⟦최근 기록·만들기·이동·다른 연구로⟧
- [ ] SH-102 "만들기" › "미팅 만들기" — `/r/:id/meetings?new=1` (`command-items.ts:303`)
- [ ] SH-103 "만들기" › "피드백 추가" — 지금 화면 위 `?new=feedback` 창 (`command-items.ts:310`)
- [ ] SH-104 "만들기" › "할 일 추가" — `/tasks?new=task` (`command-items.ts:318`)
- [ ] SH-105 "만들기" › "수정 결과 작성" — `?new=result` 창 (`command-items.ts:325`)
- [ ] SH-106 "만들기" › "검토 요청 만들기" — `?new=review` 창 (`command-items.ts:333`)
- [ ] SH-107 "만들기" › "글 새로 쓰기" — `/r/:id/writing?new=1`(예전 주소 → 원고 이동) (`command-items.ts:341`)
- [ ] SH-108 "만들기" › "새 연구 만들기" — `/r?new=1` → `/r/new`로 이어짐 (`command-items.ts:293`)
- [ ] SH-109 "이동" › "홈"·"미팅"·"글·자료"·"연구 흐름"·"할 일" — 각 화면으로, 오른쪽에 단축키(G H/G M/G D/G P/G T) 표시 (`command-items.ts:376`)
- [ ] SH-110 "이동" › "연구 도우미"(G A) — `?panel=assistant` 옆 창 (`command-items.ts:390`)
- [ ] SH-111 "이동" › "설정"(G S) — `?settings=research` (`command-items.ts:401`)
- [ ] SH-112 "이동" › "내 연구" — `/r` (`command-items.ts:354`)
- [ ] SH-113 "이동" › "계정 설정" — `?settings=profile` (`command-items.ts:361`)
- [ ] SH-114 "이동" › "사용 안내" — `/guide` (`command-items.ts:367`)
- [ ] SH-115 "다른 연구로"/"연구" 항목 — 휴지통·보관·지금 연구 제외한 연구로 이동 (`command-items.ts:413`)
- [ ] SH-116 입력 시 "기록"·"본문에서 찾음" 묶음 — 기록 제목 + 미팅 메모·피드백·댓글 본문 일치(발췌·강조 mark) (`CommandPalette.tsx:124`)
- [ ] SH-117 초성·덜 친 글자 검색 — "ㅁㅌ"→미팅, 한글 조합 중 Enter 무시 (`CommandPalette.tsx:93`)
- [ ] SH-118 "‘{query}’와 맞는 항목이 없어요." 빈 결과 (`CommandPalette.tsx:111`)
- [ ] SH-119 항목 선택(Enter/클릭) — 팔레트 닫고 이동, 지금 화면을 '돌아올 곳'으로 넘겨 상세의 뒤로 링크가 지금 화면 이름을 보여 줌 (`CommandPalette.tsx:77`)
- [ ] SH-120 ↑↓ 순환 이동·Esc 닫기 — 닫으면 입력 초기화 (`CommandPalette.tsx:70`)
- [ ] SH-121 교수 전용 계정 팔레트 — "받은 검토 요청"(각 요청) + "이동"(받은 검토 요청·계정 설정·사용 안내)만 (`command-items.ts:456`)

## 단축키 도움말 (`components/ShortcutHelp.tsx`)
- [ ] SH-122 `?`(Shift+/) — "키보드 단축키" 창 열기; 입력칸·편집기 안·한글 조합 중에는 열리지 않음 (`ShortcutHelp.tsx:72`)
- [ ] SH-123 단축키 표 — ⌘K, G H/M/D/W/T/F/R/A/P/S, ], J K, X, H, ⌘⇧Enter, ⌘Z, ? 행이 실제 동작과 일치 (`ShortcutHelp.tsx:18`)
- [ ] SH-124 "닫기"·Esc·× — 창 닫기 (`ShortcutHelp.tsx:92`)

## 설정 창 틀 (`?settings=` · `components/settings/SettingsDialog.tsx`)
- [ ] SH-125 설정 창 열기 — `?settings=<칸>`이 있으면 열림, 앱 안에서 연 경우 닫기는 뒤로 가기, 주소로 바로 연 경우 닫기는 값 제거(replace) (`SettingsDialog.tsx:114`)
- [ ] SH-126 잘못된 값 `?settings=xxx` — 주소에서 지우고 창 안 열림 (`SettingsDialog.tsx:80`)
- [ ] SH-127 연구 밖에서 연구 칸(`?settings=research` 등) — 프로필 칸으로 바뀜 (`settings-sections.ts:67`)
- [ ] SH-128 교수 전용 계정 — "연구 도우미"·"사용량·플랜" 칸 숨김, 해당 주소는 프로필로 (`SettingsDialog.tsx:69`)
- [ ] SH-129 "내 계정" 칸 목록: "프로필"·"화면"·"알림"·"연구 도우미"·"사용량·플랜"·"단축키" — 누르면 replace로 칸 전환(뒤로 가기 한 번에 창 닫힘), 지금 칸 aria-current (`SettingsDialog.tsx:221`)
- [ ] SH-130 "이 연구" 칸 목록(연구 안에서만): "연구 정보"·"함께하는 사람"·"미팅 주기"·"보관·삭제" (`SettingsDialog.tsx:227`)
- [ ] SH-131 칸 목록 ↑↓ 키 이동 (`SettingsDialog.tsx:182`)
- [ ] SH-132 창 아래 "사용 안내"(`/guide`) · "자료와 개인정보"(`/privacy`) 링크 (`SettingsDialog.tsx:228`)
- [ ] SH-133 닫기 ×(aria "닫기")·Esc·바깥 누르기 — 한 번만 뒤로 가기(중복 닫기 방지) (`SettingsDialog.tsx:143`)
- [ ] SH-134 휴대폰 "‹ 설정" 뒤로 — 칸 내용에서 칸 목록으로 (`SettingsDialog.tsx:152`)
- [ ] SH-135 저장 안 한 입력 + 닫기/칸 이동/다른 화면 — 이동 가드 "저장하지 않고 이동할까요?"("저장하지 않은 내용은 사라져요.") + "계속 편집"/"버리고 이동"; 저장 중이면 "아직 저장하는 중이에요"; 새로고침·탭 닫기는 브라우저 경고(beforeunload) (`navigation-guard.tsx:141`, `SettingsPage.tsx:249`, `SettingsPage.tsx:624`)

## 설정 › 프로필 (`?settings=profile` · `pages/SettingsPage.tsx` AccountPage)
- [ ] SH-136 "내 프로필" 머리 — 아바타 첫 글자, 상태 배지 "연결됨"/"미리보기", 이메일 표시 (`SettingsPage.tsx:347`)
- [ ] SH-137 "표시 이름" 입력(최대 40자, 필수) — 바꾸면 "저장" 켜짐 (`SettingsPage.tsx:384`)
- [ ] SH-138 표시 이름 "저장" — auth user_metadata.name 서버 저장, 토스트 "표시 이름을 저장했어요.", 새로고침 후 계정 메뉴·프로필에 반영; 미리보기는 "미리보기에서는 이름을 저장할 수 없어요."; 검수 뒤 원래 이름으로 되돌릴 것 (`SettingsPage.tsx:361`)
- [ ] SH-139 표시 이름 "저장" 꺼짐 이유 "바뀐 내용이 없어요." (`SettingsPage.tsx:255`)
- [ ] SH-140 표시 이름 "취소" — 원래 이름으로 되돌림 (`SettingsPage.tsx:399`)
- [x] SH-141 "로그인 이메일" 읽기 전용 + "로그인 이메일은 여기서 바꿀 수 없어요." (건드리지 않음 — 계정 정보 변경 금지) (`SettingsPage.tsx:392`) ⟦읽기 전용 + "로그인 이메일은 여기서 바꿀 수 없어요."⟧
- [~] SH-142 "비밀번호 변경" 구역 표시 분기 — 이메일 계정만 입력 폼, 소셜 계정 "소셜 로그인 계정은 여기서 비밀번호를 바꾸지 않아요.", 미리보기 "미리보기에서는 비밀번호를 바꿀 수 없어요." (표시만 확인) (`SettingsPage.tsx:1261`) ⟦이메일 계정이라 입력 폼 표시. 비밀번호는 바꾸지 않음(지시)⟧
- [-] SH-143 "현재 비밀번호"·"새 비밀번호"·"새 비밀번호 확인" 입력 + 비밀번호 강도 표시 (건드리지 않음 — 계정 정보 변경 금지) (`SettingsPage.tsx:1320`) ⟦체험 계정 비밀번호를 바꾸지 말라는 지시로 입력하지 않음⟧
- [~] SH-144 "비밀번호 변경" 버튼 — 세 칸 비면 꺼짐("세 칸을 모두 입력하면 비밀번호를 바꿀 수 있어요."), 8자 미만·확인 불일치·현재와 같음 오류, 성공 "비밀번호를 바꿨어요." (건드리지 않음 — 계정 정보 변경 금지) (`SettingsPage.tsx:1286`) ⟦안내 "세 칸을 모두 입력하면…" 표시만⟧
- [ ] SH-145 안내 "이름을 바꿔도 연구 소유권과 교수 검토 권한은 그대로예요." (`SettingsPage.tsx:418`)

## 설정 › 화면 (`?settings=display`)
- [x] SH-146 "화면 테마" 라이트/다크/시스템 세그먼트 — 즉시 바뀌고 쿠키에 브라우저 저장(서버 아님), 계정 메뉴 테마와 같은 값 (`ThemeSwitch.tsx:16`, `SettingsPage.tsx:307`) ⟦라이트 누르면 바로 바뀌고 쿠키 margin-theme=light, data-theme=light⟧
- [ ] SH-147 "화면 언어" 세그먼트(국기+언어) — 고르면 localStorage 저장 후 화면 새로 불러옴(새로고침 유지, 기록·교수 응답은 원문) (`LanguageSwitch.tsx:7`, `SettingsPage.tsx:321`)
- [ ] SH-148 "시각 표기" "24시간제"/"12시간제"/"기기 설정 따르기" — 브라우저 저장, 예시 카드 "제6차 논문 지도"·안내 "지금은 오후 2시 30분을 ‘{time}’으로 보여 줘요." 즉시 바뀜, 앱 전체 시각 표기 반영 (`HourStyleSwitch.tsx:32`, `HourStyleSwitch.tsx:59`)
- [ ] SH-149 "효과음 켜기" 스위치 — 브라우저 저장(기본 꺼짐), 켜는 순간 복사음 한 번 재생 (`SoundSetting.tsx:23`)
- [ ] SH-150 "사이드 창 위치" "오른쪽"/"왼쪽" — 즉시 틀 반영 + 계정 preferences 서버 저장(새로고침·다른 기기 유지), 실패 시 되돌리고 오류 문구; 미리보기는 "미리보기에서는 이 화면에서만 바뀌고 저장되지 않아요." (`PanelSideSetting.tsx:41`)

## 설정 › 알림 (`?settings=notifications`)
- [~] SH-151 "검토 요청·응답·댓글" 스위치 — 즉시 서버 저장(user_metadata.preferences.review), 토스트 "설정을 저장했어요.", 실패 시 스위치 원위치 + 오류, 새로고침 후 유지 (`SettingsPage.tsx:520`) ⟦스위치 4개 표시. 서버 저장은 공용 체험 계정 설정이라 바꾸지 않음⟧
- [ ] SH-152 "할 일 변경" 스위치 — 같은 방식(assignment) (`SettingsPage.tsx:521`)
- [ ] SH-153 "미팅 일정과 조율" 스위치 — 같은 방식(schedule) (`SettingsPage.tsx:522`)
- [ ] SH-154 "공동연구 변경" 스위치 — 같은 방식(collaboration) (`SettingsPage.tsx:523`)
- [ ] SH-155 불러오기 전 저장 차단 — 설정을 다 불러오기 전 누르면 "설정을 불러온 뒤 다시 저장해 주세요." (`use-preferences.ts:50`)

## 설정 › 연구 도우미 (`?settings=assistant` · AI 기본 설정 + AgentSettings)
- [ ] SH-156 "기본 모델" 모델 선택기 — 모델·생각 깊이 고르기(목록 아래로 열림), 쓸 수 없는 모델은 비활성 (`SettingsPage.tsx:481`)
- [ ] SH-157 모델 불러오기 상태 — "모델 불러오는 중"/"모델을 불러오지 못했어요"/"선택 가능한 모델이 없어요" 버튼(비활성) (`AIModelSelector.tsx:38`)
- [ ] SH-158 "모델 다시 불러오기" — 모델 목록 오류 시 재요청 (`SettingsPage.tsx:506`)
- [ ] SH-159 AI 기본 설정 "저장" — 모델·생각 깊이를 preferences에 서버 저장, "설정을 저장했어요.", 모델 미선택 시 "모델 목록을 불러온 뒤 다시 저장해 주세요."; 새로고침 후 유지 (`SettingsPage.tsx:458`)
- [ ] SH-160 미리보기 안내 "미리보기에서는 서버에 연결되지 않아 모델을 불러오거나 저장할 수 없어요." (`SettingsPage.tsx:492`)
- [ ] SH-161 "나만의 연구 도우미" "이름" 입력(선택·글자 제한, 예: 콩이) (`AgentSettings.tsx:86`)
- [ ] SH-162 "말투" "기본"/"간결하게"/"친절하게"/"격식 있게" 세그먼트 (`AgentSettings.tsx:95`)
- [ ] SH-163 "개인 지침" 입력(글자 수 카운터 "{count} / {max}자 · 제품 규칙보다 우선하지 않아요.") (`AgentSettings.tsx:113`)
- [ ] SH-164 도우미 "취소" — 저장된 값으로 되돌림(바뀐 것 없으면 꺼짐) (`AgentSettings.tsx:124`)
- [ ] SH-165 도우미 "저장" — preferences 서버 저장, "나만의 연구 도우미를 저장했어요.", 실패 "도우미 설정을 저장하지 못했어요. 다시 시도해 주세요."; AI 기본 모델 값을 지우지 않는지(조각 저장) 새로고침으로 확인; 꺼짐 이유("바뀐 내용이 없어요."/"설정을 불러오는 중이에요."/미리보기) (`AgentSettings.tsx:132`, `use-preferences.ts:44`)

## 설정 › 사용량·플랜 (`?settings=usage`)
- [x] SH-166 "내 AI 크레딧" 요약 — 지금 쓸 수 있는/추가 지급 잔액/월 기본분 사용/사용 예약 중, 사용 비율 막대, 월 지급 크레딧·다음 지급일·사용 범위 (`SettingsPage.tsx:114`) ⟦지금 쓸 수 있는 19,291 · 추가 0 · 월 기본분 사용 709 · 예약 0⟧
- [ ] SH-167 크레딧 상태 — 불러오는 중 "사용량을 불러오는 중", 오류 "크레딧 정보를 불러오지 못했어요." + "다시 불러오기", 서버 미제공 "서버에서 크레딧 정보를 아직 제공하지 않아요.", 미리보기 안내 (`SettingsPage.tsx:155`)
- [ ] SH-168 "크레딧 이력" 펼치기(Disclosure) — 최근순 표(구분·크레딧), 없으면 "아직 크레딧 이력이 없어요." (`SettingsPage.tsx:189`)
- [ ] SH-169 "이번 달 AI 사용량" — 실행 요청/성공/실패 수, 미리보기 안내 (`UsageMeters.tsx:31`)
- [ ] SH-170 "저장 공간" — 파일 크기 합·개수·500MB 눈금 막대, 없으면 "아직 올린 파일이 없어요." (`UsageMeters.tsx:65`)
- [ ] SH-171 "플랜" 비교 — Free "내 연구로 돌아가기"(`/r`) 버튼 (`SubscriptionPlans.tsx:108`)
- [ ] SH-172 Pro·Team "플랜 자세히 보기" — "{name} 출시 예정" 창, "닫기"/Esc로 닫힘(결제 없음) (`SubscriptionPlans.tsx:124`, `SubscriptionPlans.tsx:147`)

## 설정 › 단축키 (`?settings=shortcuts`)
- [x] SH-173 "단축키" 표 — ? 도움말과 같은 표 (`SettingsDialog.tsx:244`) ⟦단축키 표⟧

## 설정 › 연구 정보 (`?settings=research` · ResearchSettingsPage basic)
- [ ] SH-174 "연구 이름" 입력(최대 120자, 필수) — 비우면 칸 아래 "연구 이름을 입력해 주세요."와 저장 꺼짐 (`SettingsPage.tsx:754`)
- [ ] SH-175 "설명" 입력(선택, 3000자) (`SettingsPage.tsx:767`)
- [x] SH-176 "연구 목적" 입력(선택) (`SettingsPage.tsx:782`) ⟦연구 목적 고쳐 저장 → "연구 정보를 저장했어요.", 새로고침 유지⟧
- [ ] SH-177 "계획서에서 가져오기" — 목적이 비어 있고 계획서 글이 있을 때만 보임, 누르면 목적 칸 채움(저장 전) (`SettingsPage.tsx:801`)
- [ ] SH-178 "연구 질문" 입력(한 줄에 하나, 5개까지) (`SettingsPage.tsx:819`)
- [ ] SH-179 "투고·제출 목표일" 날짜 — 바꿀 때 오늘~5년 밖이면 "오늘 뒤 5년 안의 날짜만 저장해요."와 저장 꺼짐; 연구 홈 D-Day 반영 (`SettingsPage.tsx:836`)
- [ ] SH-180 "연구 키워드" 칩 입력 — Enter·쉼표·세미콜론·줄바꿈으로 칩, 붙여넣기 나눔, 빈 칸 ⌫로 마지막 칩 삭제, 칩 ×("{email} 빼기"), 최대 개수 도달 시 "키워드는 {count}개까지 적을 수 있어요."; 칩 전 입력도 저장에 포함 (`ResearchProfileFields.tsx:53`, `TagChips.tsx:101`)
- [ ] SH-181 "목표 학회 인용 양식" 선택 (`ResearchProfileFields.tsx:80`)
- [ ] SH-182 기본 정보 "취소" — 모든 칸을 저장된 값으로 (`SettingsPage.tsx:864`)
- [x] SH-183 기본 정보 "저장" — saveResearch 서버 저장, "연구 정보를 저장했어요.", 상단 연구 이름·전환 메뉴·탭 제목 즉시 반영, 새로고침 후 유지; 꺼짐 이유 "바뀐 내용이 없어요."; 실패 시 상단 오류 문구 (`SettingsPage.tsx:726`, `SettingsPage.tsx:884`)
- [ ] SH-184 "지도교수" 이메일 칩 — Enter·쉼표·띄어쓰기·붙여넣기로 추가, 형식 오류 "이메일 주소 형식을 확인해 주세요.", 넣거나 빼면 바로 서버 저장("지도교수 목록을 저장했어요."), 최대 인원 시 "지도교수는 {max}명까지 등록할 수 있어요."; 저장 중 칩 잠금 (`AdvisorSettings.tsx:44`, `EmailChips.tsx:23`)
- [ ] SH-185 지도교수 읽기 전용 — 편집 권한 없는 사람은 목록만 또는 "아직 등록한 지도교수가 없어요." (`AdvisorSettings.tsx:62`)
- [ ] SH-186 "초대 링크 복사"(지도교수 구역) — rms_create_invite로 가입 초대 코드 생성(서버) 후 클립보드 복사, 버튼 위 "복사했어요", 토스트 "초대 링크를 복사했어요. 14일 동안 쓸 수 있어요."; 클립보드 불가 시 링크를 토스트로 표시 (`InviteLinkButton.tsx:23`, `AdvisorSettings.tsx:79`)

## 설정 › 함께하는 사람 (`?settings=people` · members + `pages/settings/ProjectInvites.tsx`)
- [ ] SH-187 구성원 목록 — 이름·이메일·배지 "소유자"/"수락 대기"/"편집자" (`SettingsPage.tsx:931`)
- [ ] SH-188 "초대 취소"(수락 대기 구성원, 소유자만) — 확인 "{name}님의 초대를 취소할까요?" → rms_member_action remove 서버 반영 (`SettingsPage.tsx:954`)
- [ ] SH-189 "접근 해제"(활성 구성원, 소유자만) — 확인 "{name}님의 연구 접근을 해제할까요? 작성한 공동 기록은 그대로 남아요." → 서버 반영, 새로고침 후 목록에서 빠짐 (`SettingsPage.tsx:954`)
- [ ] SH-190 "이메일로 초대" › "초대할 역할" "공동연구자"/"지도교수" — 소유자는 둘 다, 활성 참여자는 지도교수만(세그먼트 숨김), 역할별 안내 문구 (`ProjectInvites.tsx:169`)
- [ ] SH-191 "초대할 이메일" 입력 — 입력하면 메일 미리보기 카드(보내는 이·받는 사람·제목 "마진 연구 초대"·본문) 나타남, 형식 틀리면 보내기 꺼짐 (`ProjectInvites.tsx:188`, `ProjectInvites.tsx:203`)
- [ ] SH-192 "초대 메일 보내기" — 5초 카운트다운("{seconds}초 뒤 메일 발송을 요청해요") 후 실제 발송(서버 초대 생성 + 메일), 성공 토스트 "{email}로 초대 메일 발송을 요청했어요."; 실패 시 칸 오류 (`ProjectInvites.tsx:204`)
- [ ] SH-193 초대 메일 "되돌리기"(5초 안) — 발송 취소, 서버에 초대가 생기지 않는지 확인 (`ai-send.tsx:250`)
- [ ] SH-194 발송 결과 상자 + "초대 링크 복사" — 성공/실패 안내와 링크 복사(클립보드 불가 시 토스트에 링크) (`ProjectInvites.tsx:228`)
- [ ] SH-195 "보낸 초대" 목록 상태 — "초대 목록을 불러오고 있어요." / 오류 + "다시 불러오기" / "아직 보낸 초대가 없어요." (`ProjectInvites.tsx:267`)
- [ ] SH-196 보낸 초대 한 줄 — 이메일·역할·"{name}님이 {when}에 초대"·메일 상태(발송 요청함/보내지 못함/보내는 중)·만료 시각, 배지 "수락 대기"/"수락함"/"만료됨"/"취소함" (`ProjectInvites.tsx:282`)
- [ ] SH-197 "다시 보내기"(대기·만료, 관리 권한) — 재발송 서버 요청, 버튼 "보내는 중", 결과 토스트 (`ProjectInvites.tsx:322`)
- [ ] SH-198 "초대 취소"(보낸 초대) — 확인 "{email}님의 초대를 취소할까요? 이미 보낸 링크는 쓸 수 없게 돼요." → 서버 취소, "초대를 취소했어요.", 배지 "취소함" (`ProjectInvites.tsx:337`)
- [ ] SH-199 미리보기 모드 초대 — "공동연구자 이메일" + "초대하기"(소유자), 꺼짐 이유 "이메일을 입력하면 초대할 수 있어요." (`SettingsPage.tsx:1007`)

## 설정 › 미팅 주기 (`?settings=schedule` · `pages/settings/MeetingCadenceSection.tsx`)
- [ ] SH-200 "정해진 미팅 요일이 있어요" 스위치 — 켜면 기본(수요일 14:00 매주) 서버 저장, 끄면 주기 삭제; 새로고침 후 유지 (`MeetingCadenceSection.tsx:91`)
- [ ] SH-201 "요일" 선택(월~일) — 바로 서버 저장 (`MeetingCadenceSection.tsx:104`)
- [ ] SH-202 "시각" 입력 — 바로 서버 저장, 시각 표기 설정 따름 (`MeetingCadenceSection.tsx:117`)
- [ ] SH-203 "간격" "매주"/"{count}주마다"(2~4) — 바로 서버 저장 (`MeetingCadenceSection.tsx:126`)
- [ ] SH-204 "다음 차례: {date} {time}" — 값 바꾸면 즉시 갱신, 미팅 '다음 미팅 잡기' 기본값에 반영 (`MeetingCadenceSection.tsx:139`)
- [ ] SH-205 읽기 전용 안내 — 보관 연구 "보관한 연구는 미팅 주기를 바꿀 수 없어요.", 미리보기, 권한 없음 문구와 모든 칸 비활성; 저장 실패 오류 문구 (`MeetingCadenceSection.tsx:82`)

## 설정 › 보관·삭제 (`?settings=danger` · lifecycle)
- [ ] SH-206 "연구 보관"/"연구 복원" 버튼 — 소유자만(아니면 꺼짐 + "연구 소유자만 보관하거나 휴지통으로 옮길 수 있어요."), 확인 창 열기 (`SettingsPage.tsx:1101`)
- [ ] SH-207 "연구를 보관할까요?" 확인 "보관"(진행 중 "보관하는 중") — 서버 저장 후 `/r?view=archived`로, 보관함에 표시 (`SettingsPage.tsx:1168`)
- [ ] SH-208 "연구를 복원할까요?" 확인 "복원" — archivedAt 해제 후 `/r` (`SettingsPage.tsx:1168`)
- [ ] SH-209 "휴지통으로 옮기기" 버튼(빨강, 소유자만) — 확인 창 열기 (`SettingsPage.tsx:1121`)
- [ ] SH-210 "연구를 휴지통으로 옮길까요?" 확인 "휴지통으로 옮기기"("옮기는 중") — 서버 저장, `/r?view=trash`로, 토스트 "휴지통으로 옮겼어요. 공유 중이던 검토 요청은 중지됐어요." (`SettingsPage.tsx:1174`)
- [ ] SH-211 보관·휴지통 확인 창 "취소"·Esc — 저장 중이 아니면 닫힘 (`SettingsPage.tsx:1161`)

## 내 연구 목록 (`/r` · `pages/AuthPages.tsx` ResearchSelectPage)
- [ ] SH-212 첫 진입 자동 이동 — 연구·초대·조율·받은 검토 요청이 하나도 없으면 `/r/new`로; `/r?new=1`도 `/r/new`로 (`AuthPages.tsx:349`)
- [x] SH-213 제목 — "내 연구"(휴지통 보기는 "휴지통", 교수 전용 계정은 "받은 검토 요청" + 설명 "학생이 요청한 검토를 열어 항목마다 응답을 남겨 주세요.") (`AuthPages.tsx:352`) ⟦"내 연구"⟧
- [ ] SH-214 "연구 만들기"(머리) — `/r/new`; 교수 전용 계정은 없음 (`AuthPages.tsx:367`)
- [ ] SH-215 "받은 검토 요청" 줄 — 제목·학생·연구·"검토 항목 {count}개"·날짜, 배지 "응답 전 {count}개"/"모두 응답함"/"새 알림 {count}개", 누르면 `/reviews/:id` (`AuthPages.tsx:374`)
- [ ] SH-216 "받은 초대" › "초대 수락" — rms_member_action accept 서버 반영 후 `/r/:id`; 진행 중 버튼 잠금, 실패 토스트 (`AuthPages.tsx:438`)
- [ ] SH-217 미팅 시간 조율 줄("미팅에 참석할 수 있는 시간을 골라 주세요.") — `/schedule/:pollId` (`AuthPages.tsx:464`)
- [x] SH-218 "연구 목록" 탭 "진행 중인 연구" — 개수 표시, 주소 `?view` 제거 (`AuthPages.tsx:483`) ⟦"진행 중인 연구8", view 없음⟧
- [x] SH-219 탭 "완료된 연구" — `?view=completed`, 새로고침 후 같은 탭 (`AuthPages.tsx:490`) ⟦?view=completed⟧
- [x] SH-220 탭 "보관함" — `?view=archived` (`AuthPages.tsx:497`) ⟦?view=archived⟧
- [ ] SH-221 탭 "휴지통" — `?view=trash`, 제목이 "휴지통"으로 (`AuthPages.tsx:504`)
- [ ] SH-222 잘못된 `?view=` 값 — 진행 중으로 표시 (`research-card-actions.ts:56`)
- [~] SH-223 연구 카드 본문 — 아이콘·상태 배지("진행 중"/"완료"/"보관됨"/"휴지통")·이름·설명("설명이 없어요.")·"미팅 {meetings}개 · 남은 할 일 {tasks}개"·"투고 D-n"; 긴 이름·설명 말줄임 + title (`AuthPages.tsx:528`) ⟦상태 배지·이름·설명 표시⟧
- [ ] SH-224 카드 누르기 — `/r/:id`로 열기; 휴지통 카드는 열리지 않고 Tab 초점도 안 받음 + "복원하면 기록을 다시 볼 수 있어요." (`AuthPages.tsx:533`)
- [ ] SH-225 카드 "연구 설정" 버튼(휴지통 제외) — `/r/:id?settings=research` (`AuthPages.tsx:598`)
- [x] SH-226 카드 "복원"(보관함, 소유자) — 보관 해제 서버 저장, 토스트 "진행 중인 연구로 복원했어요."/"완료된 연구로 복원했어요.", 원래 탭으로 이동 (`AuthPages.tsx:604`) ⟦보관함 "복원" → "완료된 연구로 복원했어요."⟧
- [ ] SH-227 카드 "복원"(휴지통, 소유자) — deletedAt·archivedAt 해제, 토스트 "연구를 복원했어요. 검토 요청 공유는 직접 다시 시작해 주세요.", 진행 중/완료 탭에 다시 표시 (`AuthPages.tsx:589`)
- [x] SH-228 카드 ⋯(aria "{name} 더보기") — 휴지통 외 탭에서 동작 메뉴 열기, 처리 중이면 꺼짐 (`ResearchCardMenu.tsx:75`, `AuthPages.tsx:619`) ⟦⋯ 32×32, 메뉴 열림(항목 role=menuitemradio → HM-D05)⟧
- [ ] SH-229 ⋯/우클릭 "열기" — `/r/:id` (`research-card-actions.ts:75`)
- [ ] SH-230 ⋯/우클릭 "새 탭에서 열기" — 새 탭(noopener)으로 연구 열기 (`research-card-actions.ts:76`)
- [ ] SH-231 ⋯/우클릭 "연구 설정" — `/r/:id?settings=research` (`research-card-actions.ts:77`)
- [x] SH-232 ⋯/우클릭 "완료로 표시"(진행 중, 소유자) — completedAt 서버 저장, 토스트 "연구를 완료로 표시했어요. 완료된 연구에서 볼 수 있어요.", 완료 탭으로 옮겨짐 (`research-card-actions.ts:84`, `AuthPages.tsx:320`) ⟦"연구를 완료로 표시했어요. 완료된 연구에서 볼 수 있어요."⟧
- [x] SH-233 ⋯/우클릭 "진행 중으로 되돌리기"(완료, 소유자) — completedAt 해제, "진행 중인 연구로 되돌렸어요." (`research-card-actions.ts:93`) ⟦"진행 중인 연구로 되돌렸어요."⟧
- [x] SH-234 ⋯/우클릭 "보관"(진행 중·완료, 소유자) — archivedAt 서버 저장, "연구를 보관했어요. 보관함에서 복원할 수 있어요." (`research-card-actions.ts:111`) ⟦"연구를 보관했어요. 보관함에서 복원할 수 있어요."⟧
- [ ] SH-235 ⋯/우클릭 "진행 중으로 복원"/"완료된 연구로 복원"(보관함, 소유자) — 보관 해제 (`research-card-actions.ts:105`)
- [x] SH-236 ⋯/우클릭 "휴지통으로 옮기기"(빨강, 소유자) — 확인 창 열기 (`research-card-actions.ts:116`) ⟦확인 창 열림⟧
- [ ] SH-237 소유자 아닌 연구 — 메뉴에 열기·새 탭·연구 설정만, 휴지통·보관함의 복원/삭제 버튼 없음 (`research-card-actions.ts:79`)
- [ ] SH-238 카드 우클릭(데스크톱)·길게 누르기(터치) 메뉴 — ⋯과 같은 항목; 휴지통 탭은 소유자에게 "복원"만, 동작 없으면 브라우저 기본 메뉴; 처리 중엔 열리지 않음 (`ResearchCardMenu.tsx:29`)
- [x] SH-239 "연구를 휴지통으로 옮길까요?"(목록) — 설명 + 연구 이름, "취소"/"휴지통으로 옮기기"(제출 중 잠금, Esc·바깥으로 안 닫힘) (`AuthPages.tsx:672`) ⟦설명 + 연구 이름, 취소/휴지통으로 옮기기⟧
- [x] SH-240 휴지통 이동 토스트 "되돌리기"(6초) — 누르면 deletedAt 해제 + "연구를 복원했어요. 검토 요청 공유는 직접 다시 시작해 주세요." (`research-card-actions.ts:15`) ⟦되돌리기 → "연구를 복원했어요. 검토 요청 공유는 직접 다시 시작해 주세요.", 진행 중 8개로 복귀⟧
- [-] SH-241 "완전히 삭제"(휴지통, 소유자) — "연구를 완전히 삭제할까요?" 창 열기 (`PermanentResearchDelete.tsx:85`) ⟦완전 삭제는 되돌릴 수 없어 시험하지 않음(테스트 연구를 남겨야 함)⟧
- [-] SH-242 "밀어서 완전히 삭제" 슬라이드 — 끝까지 밀어야 delete-research 함수 호출(연구 이름 확인값 전송), 중간에 놓으면 처음으로; 진행 중 "삭제 중", 성공 토스트 "연구와 올린 파일을 완전히 삭제했어요."·목록에서 사라짐; 실패 시 창 안 오류(서버 문구 번역) (`PermanentResearchDelete.tsx:117`, `PermanentResearchDelete.tsx:40`) ⟦같은 이유⟧
- [ ] SH-243 슬라이드 키보드 — Enter/Space 길게 누르면 채워져 실행, 놓으면 취소; →/End 키로 끝까지 옮기면 실행; 초점 잃으면 취소 (`SlideToConfirm.tsx:146`)
- [ ] SH-244 완전 삭제 창 "취소"·×·Esc·바깥 — 삭제 중에는 모두 막힘(× 숨김) (`PermanentResearchDelete.tsx:95`, `PermanentResearchDelete.tsx:131`)
- [ ] SH-245 미리보기 완전 삭제 — "미리보기에서는 완전히 삭제할 수 없어요." 오류 (`PermanentResearchDelete.tsx:46`)
- [ ] SH-246 "파일 삭제가 남은 연구"(휴지통 아래) — 남은 작업 목록 + "삭제 마무리"(같은 슬라이드 창), 불러오기 실패 "파일 삭제가 남은 연구를 불러오지 못했어요." + "다시 불러오기" (`PermanentResearchDelete.tsx:145`, `PermanentResearchDelete.tsx:158`)
- [ ] SH-247 연속 누르기 방지 — 상태 저장 중에는 다른 카드 동작·버튼이 잠기고 두 번 저장되지 않음 (`AuthPages.tsx:290`)

## 연구 만들기·서비스 소개 (`/r/new` · `pages/OnboardingPage.tsx`)
- [ ] SH-248 "내 연구로 돌아가기"(상단) — 연구가 하나라도 있을 때만 보임, `/r` (`OnboardingPage.tsx:326`)
- [ ] SH-249 서비스 소개 표시 조건 — 연구가 없고 아직 안 본 사람, 또는 `?intro=1`; 끝나면 다시 안 뜸(브라우저 저장) (`OnboardingPage.tsx:149`)
- [ ] SH-250 소개 단계 막대(aria "{number}단계 · 지난/지금/다음 단계") — 누르면 그 장으로, 자동 넘김 남은 시간 표시 (`StepMeter.tsx:49`, `ServiceIntro.tsx:107`)
- [ ] SH-251 "자동 넘김 멈추기"/"자동 넘김 켜기" — 소개 자동 넘김 토글(마지막 장에서는 숨김); 동작 줄이기 설정이면 처음부터 꺼짐 (`ServiceIntro.tsx:116`)
- [ ] SH-252 둘째 장 흐름 단계 "미팅"·"피드백"·"할 일"·"수정 결과"·"검토 요청" — 누르기/초점 시 그 단계 장면, 그 장 자동 넘김 멈춤; 마우스 올리는 동안 일시 정지(hover) (`ServiceIntro.tsx:171`)
- [ ] SH-253 "다음"/(마지막 장) "연구 만들기" — 다음 장, 마지막은 질문 화면으로 (`ServiceIntro.tsx:213`)
- [ ] SH-254 "이전" — 앞 장 (`ServiceIntro.tsx:222`)
- [ ] SH-255 "소개 건너뛰기" — 바로 질문 화면, 주소의 `intro=1` 제거 (`ServiceIntro.tsx:231`, `OnboardingPage.tsx:165`)
- [ ] SH-256 질문 단계 막대(4개, aria=질문) — 앞으로 건너뛰면 이름 필수 검사·지난 질문은 '나중에'로 채움, 뒤로는 바로 (`OnboardingPage.tsx:386`)
- [ ] SH-257 답한 내용 요약 줄 "고치기" — 누르면 그 질문으로 돌아감 (`OnboardingPage.tsx:359`)
- [ ] SH-258 1/4 "연구 이름"(필수, 120자) — 비우고 "계속" 시 "연구 이름을 입력해 주세요."·초점 이동 (`OnboardingPage.tsx:425`)
- [ ] SH-259 1/4 "한 줄 설명" — 오른쪽 미리보기 즉시 반영 (`OnboardingPage.tsx:445`)
- [ ] SH-260 1/4 "지도교수 이메일" 칩 — Enter·쉼표·띄어쓰기로 추가, 칩 전 입력도 저장 포함, 미리보기 "지도교수 {count}명" (`OnboardingPage.tsx:457`)
- [ ] SH-261 2/4 "지금 어느 단계인가요?" 라디오 6단계 + "나중에 정할게요" — ↑↓ 키로 바로 선택 (`OnboardingPage.tsx:473`, `OnboardingPage.tsx:71`)
- [ ] SH-262 3/4 "날짜를 정했어요"/"아직 안 잡혔어요"/"방금 미팅을 마쳤어요" 라디오 (`OnboardingPage.tsx:521`)
- [ ] SH-263 3/4 "날짜"·"시각" 입력 — '날짜를 정했어요'일 때만, 시각은 날짜 입력 뒤 켜짐 (`OnboardingPage.tsx:551`)
- [ ] SH-264 3/4 "투고·제출 목표일" — 범위 밖이면 "오늘 뒤 5년 안의 날짜만 저장해요."(저장 시 빠짐) (`OnboardingPage.tsx:568`)
- [ ] SH-265 4/4 "연구 목적"·"연구 질문" 입력 (`OnboardingPage.tsx:594`)
- [ ] SH-266 "계속" — 다음 질문(Enter 제출 포함) (`OnboardingPage.tsx:629`)
- [ ] SH-267 확인 단계 "이렇게 시작할게요" + "내 연구 홈으로" — 연구·단계 6개·미팅을 서버 저장("만드는 중"), 미리보기가 커지며 `/r/:id`로; 새로고침 후 연구·현재 단계·미팅 존재 확인 (`OnboardingPage.tsx:623`, `OnboardingPage.tsx:229`)
- [ ] SH-268 "건너뛰고 빈 연구로 시작" — 이름만으로 연구 저장(단계·미팅 없이) 후 홈 (`OnboardingPage.tsx:635`)
- [ ] SH-269 저장 실패 재시도 — 오류 토스트 후 입력 유지, 다시 누르면 이미 만든 연구·단계를 중복 생성하지 않음 (`OnboardingPage.tsx:295`)
- [ ] SH-270 오른쪽 미리보기 — 이름·단계·다음 미팅·지도교수 수가 답할 때마다 반영, 소개 중엔 예시 장면("예시 그림이에요. 실제 기록이 아니에요.") (`OnboardingPage.tsx:656`)

## 초대 가입·초대 확인 (`/signup?invite=` · `pages/InvitePages.tsx`)
- [ ] SH-271 초대 링크 확인 중 "초대 링크를 확인하고 있어요" (`InvitePages.tsx:175`)
- [ ] SH-272 만료·잘못된 링크 "초대 링크를 확인해 주세요" — 서버 미도달/만료 문구 분기 (`InvitePages.tsx:183`)
- [ ] SH-273 "받은 초대 링크" 입력 + "초대 링크 확인" — 링크에서 코드 추출, 틀리면 "초대 링크를 다시 확인해 주세요.", 맞으면 `/signup?invite=코드` (`InvitePages.tsx:57`, `InvitePages.tsx:196`)
- [ ] SH-274 "초대 없이 가입하기"·"로그인" 링크 (`InvitePages.tsx:204`)
- [ ] SH-275 "마진 시작하기" 가입 폼 "이름"·"이메일"·"비밀번호"(강도 표시, 최소 길이 직접 검사) + "가입하기" — 새 계정 생성(서버, 실제 검수 시 시험 계정만) (`InvitePages.tsx:222`)
- [ ] SH-276 "확인 메일을 보냈어요" 완료 화면 + "로그인" (`InvitePages.tsx:155`)
- [ ] SH-277 "카카오로 시작하기"/"라인으로 시작하기"(설정 시) (`InvitePages.tsx:274`)
- [ ] SH-278 로그인한 계정이 초대 링크 열기 — 새로 가입하지 않고 InviteGate로 초대 적용 후 `/r` (`RmsApp.tsx:396`)
- [ ] SH-279 InviteGate "초대를 확인하고 있어요" — 첫 로그인 시 계정에 실린 코드 사용(rms_redeem_invite), 성공 시 앱 진입 (`InvitePages.tsx:333`)
- [ ] SH-280 InviteGate 실패 "초대를 확인하지 못했어요" + 링크 다시 붙여넣기 "다시 확인" (`InvitePages.tsx:341`)
- [ ] SH-281 InviteGate "로그아웃" 링크 버튼 (`InvitePages.tsx:356`)

## 연구 초대 수락 (`/join?token=` · `pages/JoinPage.tsx`)
- [ ] SH-282 토큰 없음/잘못됨 "초대 링크를 확인해 주세요" + "마진으로 이동"(`/r`) (`JoinPage.tsx:178`, `JoinPage.tsx:48`)
- [ ] SH-283 확인 중 "초대를 확인하고 있어요" (`JoinPage.tsx:186`)
- [ ] SH-284 서버 미도달 "초대를 확인하지 못했어요" + "다시 불러오기" (`JoinPage.tsx:193`)
- [ ] SH-285 상태별 닫힘 화면 — "초대가 만료됐어요"/"취소된 초대예요"/"지금은 수락할 수 없는 초대예요"/"이미 수락한 초대예요" (`JoinPage.tsx:212`)
- [ ] SH-286 초대 요약 — "연구"·"초대한 사람"·"역할"·"받는 이메일" (`JoinPage.tsx:59`)
- [ ] SH-287 다른 이메일로 로그인됨 — "다른 이메일로 로그인되어 있어요" + "로그아웃하고 다시 로그인"(이 초대 기억) + "지금 계정으로 마진 열기" (`JoinPage.tsx:287`)
- [ ] SH-288 "초대 수락"/"연구 열기"(로그인·이메일 일치) — 수락 서버 반영("수락하는 중"), 공동연구자는 `/r/:id`, 지도교수는 `/r`; 토스트 역할별; 실패 시 오류 + 상태 다시 확인 (`JoinPage.tsx:327`, `JoinPage.tsx:119`)
- [ ] SH-289 로그인 전 "로그인하고 수락" — `/login?next=/join?token=…`, 초대 기억 (`JoinPage.tsx:426`)
- [ ] SH-290 로그인 전 "처음이에요. 계정 만들기" — 가입 폼 열기 (`JoinPage.tsx:435`)
- [ ] SH-291 "계정 만들고 초대 수락하기" 폼 "이름"·"이메일"(읽기 전용)·"비밀번호" + "가입하고 계속" — 계정 생성(시험 계정만), 확인 메일 화면 + "로그인" (`JoinPage.tsx:349`, `JoinPage.tsx:251`)
- [ ] SH-292 설정 안 된 환경 `/join` — `/signup`으로 이동 (`RmsApp.tsx:411`)

## 공용 창·입력 부품
- [ ] SH-293 확인 창(ConfirmAlert) — "취소"/동사 버튼, 위험 동작은 빨강, Esc·바깥은 취소, 닫힌 뒤 원래 버튼으로 초점 복귀 (`ConfirmDialog.tsx:34`)
- [ ] SH-294 FormDialog 닫기 확인 — 입력이 바뀐 상태에서 ×·Esc·바깥·"취소" → "저장하지 않고 닫을까요?"("입력한 내용은 사라져요.") + "계속 작성"/"버리고 닫기"; 저장 중엔 닫기 막힘 (`shared.tsx:145`, `shared.tsx:205`)
- [ ] SH-295 BackLink — 팔레트·다른 화면에서 넘어오면 '돌아올 곳' 이름과 주소로, 앱 밖 주소는 무시 (`shared.tsx:396`)
- [ ] SH-296 SearchInput "이름으로 찾기" 기본 검색칸 (`shared.tsx:355`)
- [ ] SH-297 TagChips 형식 오류 — 틀린 글자는 칸에 남고 칸 흔들림 + 오류 문구, 한글 조합 중 Enter 무시 (`TagChips.tsx:68`, `TagChips.tsx:101`)
- [ ] SH-298 LanguageMenu(공개 헤더·푸터·공개 메뉴) "화면 언어" 버튼 — 고르면 저장 후 새로 불러옴, 선택 aria-pressed (`LanguageMenu.tsx:17`)
- [ ] SH-299 GuideReplay(`/guide`, 로그인 시) "서비스 소개 다시 보기" — `/r/new?intro=1`로 소개부터 (`GuideReplay.tsx:20`)
- [ ] SH-300 GuideReplay "화면 안내 다시 보기" — 화면 안내 요청 기록 후 `/r`, 연구 홈을 열면 안내가 다시 뜸 (`GuideReplay.tsx:26`)

## 상태(빈/로딩/오류)
- [ ] SH-301 진행 중 빈 상태 "진행 중인 연구가 없어요" + "연구를 만들거나 보관함의 연구를 복원하세요." + "연구 만들기" (`AuthPages.tsx:643`)
- [ ] SH-302 완료 빈 상태 "완료된 연구가 없어요" + "진행 중인 연구의 ⋯ 메뉴에서 ‘완료로 표시’를 고르면 여기에 모여요." (`AuthPages.tsx:642`)
- [ ] SH-303 보관함 빈 상태 "보관한 연구가 없어요" + "연구 설정에서 보관한 연구가 여기에 표시돼요." (`AuthPages.tsx:640`)
- [ ] SH-304 휴지통 빈 상태 "휴지통이 비어 있어요" + 안내 + "내 연구로 돌아가기"(진행 중 탭) (`AuthPages.tsx:638`, `AuthPages.tsx:660`)
- [ ] SH-305 셸 본문 로딩 — 화면 코드 불러오는 동안 "불러오는 중" 스피너(Suspense) (`WorkspaceShell.tsx:675`)
- [ ] SH-306 `/r/new` 로딩 — Suspense "불러오는 중" (`RmsApp.tsx:180`)
- [ ] SH-307 첫 로딩 실패 전체 화면 — SH-003~005 (`RmsApp.tsx:136`)
- [ ] SH-308 새로 불러오기 실패 — 셸 안 띠(SH-069) / 셸 밖 알림(SH-006), 작성 중 입력 유지 확인 (`WorkspaceShell.tsx:1051`)
- [ ] SH-309 오프라인 — 띠(SH-070), 이 상태에서 설정 저장·카드 동작 시 오류 토스트/문구가 뜨고 화면 값이 원래대로 남는지 (`WorkspaceShell.tsx:1065`)
- [ ] SH-310 미리보기 모드 — 띠(SH-071), 프로필 이름·비밀번호·AI·알림·도우미·완전 삭제가 각각 미리보기 안내로 막히는지 (`SettingsPage.tsx:367`)
- [ ] SH-311 알림 빈 상태 "확인할 새 알림이 없어요." (`WorkspaceShell.tsx:1004`)
- [ ] SH-312 보낸 초대 로딩·오류·빈 상태 — SH-195 (`ProjectInvites.tsx:267`)
- [ ] SH-313 크레딧·모델 불러오기 오류 — SH-158, SH-167 (`SettingsPage.tsx:159`)
- [ ] SH-314 설정 불러오기 오류 — preferences 읽기 실패 시 오류 문구(알림·화면 칸) (`use-preferences.ts:29`)
- [ ] SH-315 파일 삭제 남은 연구 불러오기 오류 — SH-246 (`PermanentResearchDelete.tsx:158`)
- [ ] SH-316 연구 설정 대상 없음 "이 연구를 열 수 없어요." + "내 연구로 돌아가기" (`SettingsPage.tsx:630`)
- [ ] SH-317 지도교수 없음 "아직 등록한 지도교수가 없어요."(편집 권한 없을 때) (`AdvisorSettings.tsx:76`)

## 단축키·제스처
- [ ] SH-318 ⌘K / Ctrl+K — 팔레트 토글(입력칸 안에서도 동작) (`WorkspaceShell.tsx:561`)
- [ ] SH-319 `?` — 단축키 도움말(입력칸·조합 중 제외) (`ShortcutHelp.tsx:72`)
- [ ] SH-320 G H — 연구 홈 (연구 안에서만, G 뒤 1초 안, 한글 자판도 같은 자리) (`go-shortcuts.ts:17`, `use-go-shortcuts.ts:15`)
- [ ] SH-321 G M — 미팅 (`go-shortcuts.ts:18`)
- [ ] SH-322 G D — 글·자료 (`go-shortcuts.ts:19`)
- [ ] SH-323 G W — 글(`docs?kind=writing`) (`go-shortcuts.ts:20`)
- [ ] SH-324 G T — 할 일 (`go-shortcuts.ts:21`)
- [ ] SH-325 G F — 할 일 화면의 피드백 보기(`tasks?view=feedback`) (`go-shortcuts.ts:22`)
- [ ] SH-326 G R — 미팅의 검토 요청 보기(`meetings?type=review`) (`go-shortcuts.ts:23`)
- [ ] SH-327 G A — 옆 창 연구 도우미(`?panel=assistant`, 화면 이동 없음) (`go-shortcuts.ts:24`)
- [ ] SH-328 G P — 연구 흐름(`flow`) (`go-shortcuts.ts:25`)
- [ ] SH-329 G S — 설정 창(`?settings=research`), 닫으면 뒤로 가기로 원래 화면 (`go-shortcuts.ts:26`)
- [ ] SH-330 G 단축키 비활성 — `/r` 목록·연구 밖, 입력칸·편집기 안, 한글 조합 중에는 동작 안 함 (`use-go-shortcuts.ts:26`)
- [ ] SH-331 `]` — 옆 창 열기·닫기(마지막 탭), 연구 안에서만, 입력칸·조합 키와 함께일 때 제외 (`WorkspaceShell.tsx:400`)
- [ ] SH-332 Esc — 넓게/집중 옆 창 → 기본 모드(팝업 열려 있으면 팝업만 닫힘) (`WorkspaceShell.tsx:385`)
- [ ] SH-333 J/K·X — 목록 줄 이동·체크(홈·할 일·미팅 목록 전용, `/r` 연구 카드 목록에서는 동작하지 않음을 확인) (`ShortcutHelp.tsx:34`)
- [ ] SH-334 레일 ↑↓, 설정 칸 목록 ↑↓, 계정 메뉴 ↑↓/Home/End/←→/Esc/Tab (`SideRail.tsx:92`, `SettingsDialog.tsx:182`, `AccountMenuPanel.tsx:91`)
- [ ] SH-335 온보딩 라디오 ↑↓ 즉시 선택 (`OnboardingPage.tsx:71`)
- [ ] SH-336 로그아웃 1초 길게 누르기(마우스·터치·Enter/Space) (`AccountMenuPanel.tsx:245`)
- [ ] SH-337 슬라이드 확인 끌기·Enter 길게·→/End (`SlideToConfirm.tsx:146`)
- [ ] SH-338 연구 카드 우클릭·터치 길게 누르기 메뉴 (`ResearchCardMenu.tsx:29`)
- [ ] SH-339 옆 창 너비 끌기·두 번 누르기·←→/Home (`PanelResizer.tsx:113`)
- [ ] SH-340 휴대폰 뒤로 가기로 층 닫기 (`WorkspaceShell.tsx:475`)
- [ ] SH-341 마우스 올림 전용 — 상단 메뉴 미리보기 말풍선, 찾기·알림·레일 말풍선, 소개 흐름 단계 일시정지 (`TopBar.tsx:88`, `ServiceIntro.tsx:185`)

## 이 묶음에서 다룬 .tsx 파일
- `apps/home-preview/src/RmsApp.tsx`
- `apps/home-preview/src/components/WorkspaceShell.tsx`
- `apps/home-preview/src/components/shell/TopBar.tsx`
- `apps/home-preview/src/components/shell/SideRail.tsx`
- `apps/home-preview/src/components/shell/BottomDock.tsx`
- `apps/home-preview/src/components/shell/MobileTabBar.tsx`
- `apps/home-preview/src/components/shell/MobileLayerHead.tsx`
- `apps/home-preview/src/components/shell/ProductFeedbackDialog.tsx`
- `apps/home-preview/src/components/AccountMenuPanel.tsx`
- `apps/home-preview/src/components/CommandPalette.tsx`
- `apps/home-preview/src/components/ShortcutHelp.tsx`
- `apps/home-preview/src/components/LanguageMenu.tsx`
- `apps/home-preview/src/components/LanguageSwitch.tsx`
- `apps/home-preview/src/components/ThemeSwitch.tsx`
- `apps/home-preview/src/components/HourStyleSwitch.tsx`
- `apps/home-preview/src/components/ResearchCardMenu.tsx`
- `apps/home-preview/src/components/PermanentResearchDelete.tsx`
- `apps/home-preview/src/components/SlideToConfirm.tsx`
- `apps/home-preview/src/components/GuideReplay.tsx`
- `apps/home-preview/src/components/AppCrash.tsx`
- `apps/home-preview/src/components/SectionBoundary.tsx`
- `apps/home-preview/src/components/InviteLinkButton.tsx`
- `apps/home-preview/src/components/EmailChips.tsx`
- `apps/home-preview/src/components/TagChips.tsx`
- `apps/home-preview/src/components/ConfirmDialog.tsx`
- `apps/home-preview/src/components/SubscriptionPlans.tsx`
- `apps/home-preview/src/components/settings/SettingsDialog.tsx`
- `apps/home-preview/src/pages/SettingsPage.tsx`
- `apps/home-preview/src/pages/settings/AdvisorSettings.tsx`
- `apps/home-preview/src/pages/settings/AgentSettings.tsx`
- `apps/home-preview/src/pages/settings/MeetingCadenceSection.tsx`
- `apps/home-preview/src/pages/settings/PanelSideSetting.tsx`
- `apps/home-preview/src/pages/settings/ProjectInvites.tsx`
- `apps/home-preview/src/pages/settings/ResearchProfileFields.tsx`
- `apps/home-preview/src/pages/settings/SoundSetting.tsx`
- `apps/home-preview/src/pages/settings/UsageMeters.tsx`
- `apps/home-preview/src/pages/AuthPages.tsx` (ResearchSelectPage만, LoginPage 제외)
- `apps/home-preview/src/pages/OnboardingPage.tsx`
- `apps/home-preview/src/components/onboarding/ServiceIntro.tsx`
- `apps/home-preview/src/components/onboarding/IntroStage.tsx` (조작 없음, 장면만)
- `apps/home-preview/src/components/onboarding/HomePreview.tsx` (조작 없음, 미리보기만)
- `apps/home-preview/src/components/onboarding/StepMeter.tsx`
- `apps/home-preview/src/components/onboarding/AutoHeight.tsx` (조작 없음, 높이 애니메이션)
- `apps/home-preview/src/pages/InvitePages.tsx`
- `apps/home-preview/src/pages/JoinPage.tsx`
- `apps/home-preview/src/pages/student/shared.tsx` (FormDialog·BackLink·SearchInput·LabeledInput)
- 참고로 함께 읽은 비 .tsx: `lib/legacy-routes.ts`, `lib/research-card-actions.ts`, `lib/command-items.ts`, `lib/go-shortcuts.ts`, `lib/use-go-shortcuts.ts`, `components/settings/settings-sections.ts`, `components/shell/shell-menus.ts`, `pages/settings/use-preferences.ts`, `lib/theme.tsx`

### 이 묶음 범위에서 뺀 .tsx
- `pages/student/MeetingsPage.tsx`, `MaterialsPage.tsx`, `AIWorkbench.tsx`, `DecisionLog.tsx`, `MaterialUploadField.tsx`, `QuickPdfUpload.tsx`, `ResultEditorDialog.tsx`, `RevisionSuggestions.tsx`, `SmartSuggestionCard.tsx`, `index.tsx` — 미팅(홈·미팅 묶음), 자료(글·자료·인용 묶음), 수정 결과·피드백(할 일·피드백·결과 묶음), 원고 검토(글·자료 묶음) 화면이라 해당 묶음에서 다룸
- 셸이 그리지만 다른 묶음 소관: `MiniRecorder`(녹음), `UploadQueueTray`(자료 업로드), 옆 창 내용(`AssistantSidePanel`·`TasksPanel`·`LogPanel`·`MaterialsPanel`·`PaperTranslateSidePanel`·`CitationPanel`·`ItemDetail`), `ResultCreateHost`·`ReviewCreateHost`·`FeedbackCreateHost`·`PollCreateHost`, `PanelResizer` 세부(옆 창 묶음)
- `pages/AuthPages.tsx`의 `LoginPage`, `PublicPages.tsx` — 공개 화면 묶음
