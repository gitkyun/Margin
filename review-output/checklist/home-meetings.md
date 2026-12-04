# 홈·미팅 기능 체크리스트
- 기준 커밋: 320dbfc
- 범위: `/r/:researchId`(연구 홈, HomePage), `/r/:researchId/meetings/:meetingId?`(미팅 목록·기록, MeetingsPage), `/r/:researchId/flow`(연구 흐름, PlanningPage), 미팅에서 이어지는 `/schedule/:pollId`(시간 조율, PlanningPage.tsx의 PollPage), 셸에서 뜨는 녹음 막대·시간 조율 만들기 창·결정·질문 창(`?panel=log`). 파일: pages/HomePage.tsx, pages/home/, pages/PlanningPage.tsx, pages/RoadmapDiagram.tsx, pages/planning/, pages/student/MeetingsPage.tsx·QuickPdfUpload.tsx, components/home/, components/meeting/, components/meetings/, components/recording/, components/RecordingPanel.tsx, components/SavedTranscript.tsx, components/log/
- 표기: "저장"은 서버(공유 기록)에 저장되는 동작, "새로고침 확인"은 새로고침(F5) 뒤 그대로 남는지 확인할 것. "주소"는 URL 검색어(?…). "이 브라우저만"은 localStorage·sessionStorage에만 남는 값.

## 연구 홈 머리 (`/r/:researchId` · `pages/HomePage.tsx`)
- [x] HM-001 연구 이름·설명 — 연구 이름(h1)과 설명이 보이고, 길면 마우스를 올렸을 때 전체 글이 title로 보임 (`HomePage.tsx:176`) ⟦h1과 title 속성 같은 전체 이름⟧
- [x] HM-002 "현재 단계 {title}" / "단계 정하기" 칩 — 누르면 `/flow?phase=<현재 단계 id>`(단계가 없으면 `/flow`)로 이동, 연구 흐름에서 그 단계 카드로 스크롤·초점 (`HomePage.tsx:182`) ⟦href /flow?phase=<현재 단계>⟧
- [x] HM-003 "투고까지 D-n" / "투고일 지남" 칩 — 연구에 투고 목표일이 있을 때만 보임, 누르면 `/flow`로 이동, 읽기 프로그램에 "투고 목표일까지 {label}. 일정 보기" 이름 (`SubmissionCountdown.tsx:20`) ⟦aria "투고 목표일까지 D-86. 일정 보기" → /flow⟧
- [ ] HM-004 "공동연구자 {count}명" 칩 — 소유자 외 활성 구성원이 있을 때만 보임, 누르면 `?settings=people`(설정 창 사람 탭)이 열림 (`HomePage.tsx:196`)
- [ ] HM-005 연구를 찾을 수 없음 — 없는 researchId면 "연구를 찾을 수 없어요" 빈 화면 (`HomePage.tsx:106`)
- [ ] HM-006 알림 줄(주 행동 안내) — "지금 녹음 중이에요." / "교수님이 ‘{title}’에 추가 수정 필요를 남겼어요." / "{month}월 {day}일 미팅 기록이 아직 없어요." / "지난 미팅에서 나온 할 일을 아직 정리하지 않았어요." 중 조건에 맞는 문구가 닫기 없이 보이고 조건이 사라지면 없어짐. 녹음 중일 때는 다음 미팅 카드 위, 그 밖에는 아래 (`HomePage.tsx:203`, `HomePage.tsx:213`, `HomePage.tsx:351`)
- [ ] HM-007 주 행동 버튼(파란 채움) — 상황별 문구 "기록으로 돌아가기"(녹음 중 미팅 `?tab=record#meeting-recording`) / "녹음 시작"(오늘 미팅) / "교수 응답 보기" / "지난 미팅 기록 남기기" / "기록 정리하기" / "미팅 준비하기"·"준비 이어하기" / "다음 미팅 잡기"(`/meetings?new=1`)로 이동 (`HomePage.tsx:331`)
- [ ] HM-008 보관한 연구에서 주 행동 버튼 — 꺼져 있고 마우스를 올리면 "보관한 연구예요. 복원하면 고칠 수 있어요." (`HomePage.tsx:322`)
- [ ] HM-009 알림 줄의 보조(테두리) 버튼 — 다음 미팅 카드가 있을 때 알림 줄 버튼은 테두리 버튼으로 같은 곳에 이동 (`HomePage.tsx:356`)

## 다음 미팅 카드 (`/r/:researchId` · `pages/HomePage.tsx`)
- [ ] HM-010 다음 미팅 없음 문구 — 기록이 있으면 "다음 미팅이 아직 없어요", 없으면 "아직 기록이 없어요." (`HomePage.tsx:408`)
- [ ] HM-011 미팅 주기 안내 — 연구에 미팅 주기가 있으면 "{rule} {time} 기준으로 {date}을 채워 둘게요." 표시 (`HomePage.tsx:411`)
- [ ] HM-012 "다음 미팅 잡기"(테두리) — 알림 줄이 있을 때 카드 안 버튼, `/meetings?new=1`로 가서 미팅 만들기 창이 열림 (`HomePage.tsx:430`)
- [ ] HM-013 "녹음 시작" 글자 링크 — 기록이 하나도 없을 때만, `/meetings?new=1&intent=record`로 가서 "기록할 미팅 만들기" 창이 열림 (`HomePage.tsx:435`)
- [ ] HM-014 "서면 피드백 붙여넣기" 글자 링크 — 기록이 없을 때만, `/meetings?new=1&intent=written`로 가서 서면 피드백 창이 열림 (`HomePage.tsx:439`)
- [ ] HM-015 시간 조율 줄 "‘{title}’ 조율 중 · {total}명 중 {answered}명 응답" — 열린 시간 조율이 있을 때, 누르면 `/meetings?type=poll` (`HomePage.tsx:537`)
- [x] HM-016 다음 미팅 날짜 타일·제목 링크 — 제목을 누르면 `/meetings/<id>?tab=prepare`로 준비 구획이 열림. 시각 문구는 "오늘 {time}" / "날짜 미정" / 날짜·상대일 (`HomePage.tsx:478`) ⟦제목 링크 → /meetings/<id>?tab=prepare, "12월 12일 (토) 14:00 · 7일 뒤"⟧
- [ ] HM-017 "미팅 목표" 줄 — 목표가 있을 때만 표시 (`HomePage.tsx:484`)
- [x] HM-018 준비 요약 "가져갈 할 일 {done}/{total} 끝냄 · 글·자료 {count}개 · 질문 {count}개" — 준비한 것이 없으면 "아직 준비한 내용이 없어요." (`HomePage.tsx:459`, `HomePage.tsx:505`) ⟦"가져갈 할 일 0/2 끝냄"⟧
- [x] HM-019 준비 할 일 체크박스(최대 3개) — 누르면 할 일 완료/완료 취소가 저장되고 "할 일을 완료했어요" 알림에 "되돌리기". 보관 연구에서는 꺼짐. 새로고침 확인 (`HomePage.tsx:493`) ⟦체크 → 1/2·토스트, 되돌리기 → 0/2⟧
- [x] HM-020 "기록 열기" — `/meetings/<id>`로 이동 (`HomePage.tsx:509`)
- [ ] HM-021 "미팅 준비하기" — 알림 줄이 있을 때 카드의 버튼, `/meetings/<id>?tab=prepare`로 이동 (`HomePage.tsx:515`)

## 홈 목록 탭 (`/r/:researchId?tab=` · `pages/HomePage.tsx`)
- [!] HM-022 탭 "할 일"·"알림"·"최근 미팅"·"최근 글·자료" — 누르면 주소 `?tab=`이 바뀌고 연구별로 마지막 탭을 이 브라우저에 기억(다시 들어오면 그 탭). 할 일·알림 탭에 개수 표시 (`HomePage.tsx:748`) ⟦탭 전환·주소 tab·새로고침 뒤 마지막 탭 기억. 탭 패널 연결 없음 → HM-D01⟧
- [ ] HM-023 탭 줄 가로 스크롤 — 좁은 화면에서 키보드로 탭에 초점이 가면 탭 줄이 그 탭이 보이게 스크롤 (`HomePage.tsx:736`)
- [ ] HM-024 "할 일 범위" 분할 버튼 "내 할 일"/"모두" — 공동연구일 때만, 나에게 맡긴·담당 없는 할 일만 또는 전체를 보여 줌(저장 안 함) (`HomePage.tsx:771`)
- [x] HM-025 "할 일 전체 보기" — `/tasks`로 이동 (`HomePage.tsx:782`)
- [x] HM-026 할 일 줄 — 다음 미팅에 가져간 할 일 먼저, "그 밖의 할 일" 소제목 아래 나머지, 합쳐 최대 8줄 (`HomePage.tsx:792`, `HomePage.tsx:795`) ⟦가져간 할 일 2개 먼저, "그 밖의 할 일" 아래 6개(합 8)⟧
- [ ] HM-027 할 일 줄 체크박스 — 완료/완료 취소 저장, 완료 직후 잠시 줄이 남았다가 사라짐, "되돌리기" 알림. 새로고침 확인 (`TaskRow.tsx:206` via `HomePage.tsx:713`)
- [ ] HM-028 할 일 줄 제목 누르기 — `?detail=task:<id>` 항목 상세가 열림 (`HomePage.tsx:713`)
- [ ] HM-029 할 일 줄 ⋯ 메뉴·오른쪽 클릭 메뉴 — "완료"/"완료 취소", "내일로 미루기", "다음 주로 미루기", "우선순위 높이기"/"우선순위 낮추기", "마감일·내용 고치기", "보관", "다음 미팅에 가져가기"(다음 미팅에 없을 때). 각 항목 저장 후 알림 문구 확인, 새로고침 확인 (`TaskRow.tsx:116` via `HomePage.tsx:713`)
- [ ] HM-030 할 일 줄 스와이프(767px 이하) — 오른쪽으로 밀면 완료, 왼쪽으로 밀면 "내일로 미루기"; 세로 스크롤은 그대로 (`TaskRow.tsx:189`, `RowActions.tsx:146`)
- [ ] HM-031 처리 전·진행 중 피드백 줄(최대 3개) — 아이콘·"피드백" 표시, 누르면 `?detail=feedback:<id>` 항목 상세 (`HomePage.tsx:804`)
- [ ] HM-032 할 일 탭 빈 상태 — "남은 할 일이 없어요." (`HomePage.tsx:820`)
- [ ] HM-033 "할 일 추가" — 누르면 빠른 입력 칸이 열림. 보관 연구에서는 꺼지고 title 안내 (`HomePage.tsx:825`)
- [ ] HM-034 빠른 입력 "할 일을 적고 Enter" — Enter로 저장(한글 조합 중 Enter 무시), 저장 후 "할 일을 추가했어요." 알림의 "되돌리기"로 삭제, Esc로 닫기, 실패하면 글이 남아 다시 Enter 가능. 새로고침 확인 (`TaskRow.tsx:292` via `HomePage.tsx:823`)
- [ ] HM-035 빠른 입력의 "할 일 세부 정보" — 적던 제목으로 할 일 만들기 창이 열림 (`TaskRow.tsx:329`)
- [ ] HM-036 알림 탭 "확인할 AI 제안 {count}개" — 대기 중 AI 제안이 있을 때, 누르면 `?panel=assistant&panelView=suggestions` (`HomePage.tsx:846`)
- [ ] HM-037 안 읽은 검토 응답 줄 — 제목·메시지, 누르면 알림 대상(검토 요청 등)으로 이동 (`HomePage.tsx:861`)
- [ ] HM-038 검토 응답 줄 "할 일 추가" — 추가 수정이 필요한 응답에만, 누르면 할 일이 저장되고 "할 일로 추가했어요." 알림. 알림은 읽음으로 바뀌지 않음. 진행 중·보관 연구에서는 꺼짐. 새로고침 확인 (`HomePage.tsx:866`)
- [ ] HM-039 활동 알림 줄 — "{actorName} · {title}" 과 날짜, 안 읽은 것은 점 표시·위로 정렬, 누르면 해당 주소로 이동 (`HomePage.tsx:881`)
- [x] HM-040 알림 탭 빈 상태 — "새 알림이 없어요." (`HomePage.tsx:896`) ⟦"새 알림이 없어요."⟧
- [x] HM-041 "알림 전체 보기" — `?tab=alerts&notifications=1`로 알림 창이 열림 (`HomePage.tsx:898`) ⟦href ?tab=alerts&notifications=1⟧
- [x] HM-042 최근 미팅 줄(최대 5개) — 제목·날짜·"남은 할 일 {count}개", 지난 미팅(서면 제외)은 `?tab=record`로, 그 밖은 기록 화면으로 이동 (`HomePage.tsx:923`) ⟦"지도 미팅 12월 12일 (토) · 남은 할 일 2개" → 기록 화면⟧
- [ ] HM-043 최근 미팅 빈 상태 "아직 기록이 없어요." + "미팅 만들기" — `/meetings?new=1` (`HomePage.tsx:942`)
- [x] HM-044 "미팅 전체 보기" — `/meetings`로 이동 (`HomePage.tsx:948`)
- [ ] HM-045 최근 글·자료 줄(최대 5개) — "글"/"링크"/"자료" · "{when} 저장" · "버전 {count}개" · (공동연구면) 작성자, 누르면 `/docs/w/<id>` 또는 `/docs/m/<id>` (`HomePage.tsx:961`)
- [x] HM-046 글·자료 빈 상태 "아직 글이나 자료가 없어요." + "글 만들기" — `/docs?new=doc` (`HomePage.tsx:980`) ⟦"아직 글이나 자료가 없어요." + 글 만들기 → /docs?new=doc⟧
- [x] HM-047 "원고 목록 보기" — `/docs?kind=writing` (`HomePage.tsx:987`)
- [x] HM-048 "자료 창 열기" — `?tab=docs&panel=materials`로 자료 창이 열림 (`HomePage.tsx:991`)

## 연구 흐름 카드·시작하기·바로가기 (`/r/:researchId` · `pages/HomePage.tsx`)
- [ ] HM-049 연구 흐름 "열기" — `/flow`로 이동 (`HomePage.tsx:231`)
- [ ] HM-050 단계 칩 줄 — 단계마다 번호(끝난 단계는 체크), 현재 단계 강조, 누르면 `/flow?phase=<id>` (`HomePage.tsx:249`)
- [ ] HM-051 "단계와 주요 목표 정하기" — 단계가 없을 때, `/flow`로 이동 (`HomePage.tsx:271`)
- [ ] HM-052 "다음 목표 · {title} · {date}" — 예정 주요 목표 중 가장 가까운 것 표시 (`HomePage.tsx:278`)
- [ ] HM-053 "시작하기 n / 4" 카드 — 소유자·보관 안 된 연구·미팅/글이 없을 때(또는 막 다 끝냈을 때)만 보임, 진행 막대 표시 (`HomePage.tsx:285`, `StartChecklist.tsx:156`)
- [ ] HM-054 시작하기 항목 "미팅 기록 남기기"·"피드백 한 건 정리하기"·"할 일 추가"·"원고나 자료 올리기" — 누르면 각 주소로 이동, 끝난 항목은 "끝냈어요"와 체크 선, 다음 항목 강조 (`StartChecklist.tsx:198`)
- [ ] HM-055 "시작하기 닫기"(X) — 카드가 사라지고 이 브라우저에 연구별로 기억(새로고침해도 안 보임, 서버 저장 없음) (`StartChecklist.tsx:180`)
- [ ] HM-056 시작하기 완료 — 마지막 항목을 끝내면 "시작하기를 모두 끝냈어요. 이제 이 카드는 접을게요." 뒤 카드가 접힘(동작 줄이기 설정이면 즉시) (`StartChecklist.tsx:190`)
- [ ] HM-057 휴대폰 바로가기 "결정·질문" — `?panel=log` 결정·질문 창 열림 (`HomePage.tsx:299`)
- [ ] HM-058 휴대폰 바로가기 "자료" — `?panel=materials` 자료 창 열림 (`HomePage.tsx:303`)

## 화면 안내 (`/r/:researchId?tour=1` · `components/home/HomeTour.tsx`)
- [ ] HM-059 화면 안내 열기 — 저절로 뜨지 않고 `?tour=1` 또는 계정 메뉴의 다시 보기 요청일 때만 홈이 자리 잡은 뒤(0.5초, 온보딩 전환 직후 3.2초) 열림 (`HomePage.tsx:84`)
- [ ] HM-060 안내 단계 — 화면에 실제로 보이는 자리만 "화면 안내 {current} / {total}"로 차례로 짚음(좁은 화면에서 숨은 항목 건너뜀), 짚을 자리가 없으면 바로 닫힘 (`HomeTour.tsx:65`, `HomeTour.tsx:101`)
- [ ] HM-061 "다음" / "이전" — 단계 이동, 고리가 다음 자리로 옮겨 가고 스크롤됨 (`HomeTour.tsx:201`, `HomeTour.tsx:210`)
- [ ] HM-062 "안내 끝내기" — 마지막 단계 전까지 보임, 누르면 닫히고 주소의 `tour`가 지워짐 (`HomeTour.tsx:196`)
- [ ] HM-063 "안내 마치기" — 마지막 단계에서 닫힘 (`HomeTour.tsx:215`)
- [ ] HM-064 안내 Esc — 닫힘, 초점이 원래 자리로 돌아감 (`HomeTour.tsx:135`)
- [ ] HM-065 안내 Tab 가두기 — 카드 안 버튼 사이에서만 초점이 돎(Shift+Tab 포함) (`HomeTour.tsx:140`)
- [ ] HM-066 창 크기 바꾸기·스크롤 — 고리와 카드가 대상 위치를 따라감 (`HomeTour.tsx:123`)

## 미팅 목록 (`/r/:researchId/meetings` · `components/meetings/RecordList.tsx`)
- [~] HM-067 "기록 추가 ▾" 메뉴 열기 (`RecordList.tsx:204`) ⟦메뉴 버튼 있음, 항목은 안 열어 봄⟧
- [ ] HM-068 메뉴 "녹음 시작" — `?new=1&intent=record`, "기록할 미팅 만들기" 창이 열림 (`RecordList.tsx:213`)
- [ ] HM-069 메뉴 "서면 피드백 붙여넣기" — `?new=written`, 서면 피드백 창이 열림 (`RecordList.tsx:219`)
- [ ] HM-070 메뉴 "파일에서 가져오기" — 파일 고르기(.txt·.md)가 열리고, 읽으면 서면 피드백 창이 내용과 함께 열림 (`RecordList.tsx:226`, `RecordList.tsx:263`)
- [ ] HM-071 메뉴 "다음 미팅 잡기" — `?new=1`, 미팅 만들기 창 (`RecordList.tsx:231`)
- [ ] HM-072 메뉴 "교수님께 검토 요청" — `?type=review&new=review`, 검토 요청 만들기 창 (`RecordList.tsx:237`)
- [ ] HM-073 메뉴 "시간 조율" — `?type=poll&new=poll`, 미팅 시간 조율 창 (`RecordList.tsx:243`)
- [ ] HM-074 "연구 달력 보기"(달력 아이콘) — `/flow?tab=calendar`로 이동 (`RecordList.tsx:255`)
- [~] HM-075 "기록에서 찾기" 검색 칸 — 입력하면 주소 `?q=`가 바뀌고 한글 초성·부분 일치로 목록이 걸러짐, 지우면 `q` 삭제 (`RecordList.tsx:274`) ⟦검색 칸 이름 "기록에서 찾기" 확인, 입력은 안 함⟧
- [x] HM-076 "기록 보기" 선택 "전체"/"할 일이 남은 기록"/"서면 피드백"/"검토 요청"/"시간 조율" — 주소 `?type=` 반영, 안 읽은 검토 응답이 있으면 "검토 요청 •" (`RecordList.tsx:283`) ⟦선택 상자 이름 "기록 보기, 전체"⟧
- [ ] HM-077 "보기 끄기"(X) — 전체가 아닐 때만, 누르면 `type` 삭제 (`RecordList.tsx:297`)
- [x] HM-078 묶음 머리 "지금"/"예정"/"지난 조율"/"{month}월"/"{year}년 {month}월" (`RecordList.tsx:63`, `RecordList.tsx:386`) ⟦"예정"·"12월"⟧
- [x] HM-079 미팅 줄 — 아이콘·제목·상태 문구("녹음 중" / "{date} · 취소" / "{date} · 기록 없음" / "{date} · 준비 중" / "날짜 미정 · 준비 중" / "{date} · 카톡|메일|…" / "{date} · 녹음|메모"), "다음" 꼬리표, 남은 할 일 수, 지금 연 기록은 선택 표시. 누르면 기록 화면 (`RecordList.tsx:593`) ⟦"12월 12일 (토) 14:00 · 준비 중 · 다음" 등⟧
- [ ] HM-080 검토 요청 줄 — "공유 중지"/"초안"/"공유 중 · 응답 {answered}/{total}", 안 읽은 응답 점, 누르면 `/reviews/<id>` (`RecordList.tsx:519`)
- [ ] HM-081 시간 조율 줄 — "조율 중 · {total}명 중 {answered}명 응답"/"확정"/"취소", 누르면 `/schedule/<id>` (`RecordList.tsx:542`)
- [x] HM-082 미팅 줄 ⋯ 메뉴 "{title} 메뉴" — 마우스를 올렸을 때 보이는 버튼(초점 시에도) (`RecordList.tsx:424`) ⟦⋯ 24×24⟧
- [ ] HM-083 미팅 줄 오른쪽 클릭(길게 누르기) 메뉴 — ⋯ 메뉴와 같은 항목 (`RecordList.tsx:407`)
- [~] HM-084 줄 메뉴 "열기" — 기록 화면으로 이동 (`RecordList.tsx:635`) ⟦항목 확인만⟧
- [ ] HM-085 줄 메뉴 "새 탭에서 열기" — 새 탭에서 기록 화면 (`RecordList.tsx:637`)
- [!] HM-086 줄 메뉴 "미팅 준비하기" — `?tab=prepare`로 준비 구획 (`RecordList.tsx:643`) ⟦서면 기록에도 나옴 → HM-D08⟧
- [ ] HM-087 줄 메뉴 "일정·정보 바꾸기" — `?edit=info`로 이동해 "미팅 정보 편집" 창이 열리고 주소의 edit가 지워짐 (`RecordList.tsx:649`, `MeetingsPage.tsx:418`)
- [!] HM-088 줄 메뉴 "보관" — 서버에서 보관, "보관했어요." 알림의 "되돌리기"로 복원, 연 기록이었으면 목록으로 이동. 새로고침 확인 (`RecordList.tsx:155`, `RecordList.tsx:656`) ⟦보관 정상, 되돌리기 무반응 → HM-D07⟧
- [x] HM-089 "보관한 기록 {count}개" — 보관한 미팅이 있을 때, 누르면 `?archived=1` 보관함 보기 (`RecordList.tsx:457`)
- [x] HM-090 보관함 "목록으로" — `archived` 삭제 (`RecordList.tsx:313`)
- [x] HM-091 보관함 줄 "복원" — 저장 후 "복원했어요.", 목록에 다시 보임. 새로고침 확인 (`RecordList.tsx:336`) ⟦"복원했어요." 목록 복귀⟧
- [x] HM-092 보관함 빈 상태 "보관한 기록이 없어요." (`RecordList.tsx:348`)
- [ ] HM-093 "취소한 미팅 보기" 체크박스 — 주소 `?cancelled=1`, 취소한 미팅이 목록에 흐리게 보임 (`RecordList.tsx:465`)
- [ ] HM-094 시간 조율 보기의 "시간 조율 시작" — `?type=poll&new=poll` (`RecordList.tsx:357`)
- [ ] HM-095 검토 요청 보기의 "검토 요청 보기" 분할 버튼 "전체"/"공유 중"/"공유 중지" — 주소 `?share=` 반영, 검토 요청 줄만 걸러짐 (`RecordList.tsx:368`)
- [ ] HM-096 목록 빈 상태 — 조건이 있으면 "조건에 맞는 기록이 없어요.", 없으면 "아직 기록이 없어요." + "미팅 만들기" (`RecordList.tsx:439`)
- [ ] HM-097 녹음 중인 미팅 줄 — 아이콘 대신 깜빡이는 표시, "녹음 중" (`RecordList.tsx:598`)
- [ ] HM-098 화면 어디에 파일 끌어 놓기 — 미팅 화면에 TXT·MD 파일을 놓으면 서면 피드백 창이 내용과 함께 열림 (`MeetingsPage.tsx:223`)
- [ ] HM-099 가져오기 실패 — PDF면 "PDF는 글·자료에 올린 뒤 연구 도우미에게 읽게 할 수 있어요." + "자료로 올리기"(→ `/docs?kind=material`), 형식 오류 "TXT, MD 파일만 가져올 수 있어요.", 인코딩 오류 "파일을 읽지 못했어요. UTF-8로 저장한 TXT·MD 파일인지 확인해 주세요.", 길이 "파일이 50,000자를 넘어요. 나눠서 넣어 주세요." (`MeetingsPage.tsx:115`)

## 수정 결과 구획 (`/r/:researchId/meetings?type=review` · `components/meetings/ResultsSection.tsx`)
- [ ] HM-100 "수정 결과 {count}개" 접기/펼치기 (`ResultsSection.tsx:62`)
- [ ] HM-101 "수정 결과 보기" 분할 버튼 "요청 전"/"요청에 포함"/"보관함" — 주소 `?results=` 반영(요청 전이면 삭제) (`ResultsSection.tsx:74`)
- [ ] HM-102 수정 결과 줄 — "피드백 {count}개"/"연결한 피드백 없음", 누르면 수정 결과 항목 상세가 열림 (`ResultsSection.tsx:98`)
- [ ] HM-103 보관함 줄 "복원" — 저장 후 "복원했어요." 새로고침 확인 (`ResultsSection.tsx:119`)
- [ ] HM-104 빈 상태 — "조건에 맞는 수정 결과가 없어요." / "보관한 수정 결과가 없어요." / "검토 요청에 담은 수정 결과가 없어요." / "아직 검토 요청 전인 수정 결과가 없어요." (`ResultsSection.tsx:131`)
- [ ] HM-105 "수정 결과 작성" — `?type=review&new=result` 수정 결과 작성 창 (`ResultsSection.tsx:143`)
- [ ] HM-106 "검토 요청 만들기" — `?type=review&new=review` (`ResultsSection.tsx:149`)

## 다음 미팅 미리보기·미팅 만들기·서면 피드백 (`/r/:researchId/meetings` · `pages/student/MeetingsPage.tsx`)
- [ ] HM-107 미리보기(기록을 고르지 않았을 때) 빈 상태 — 기록이 있으면 "다음 미팅이 아직 없어요"/"새 미팅을 잡거나 지난 기록을 열어 보세요.", 없으면 "아직 미팅 기록이 없어요"/"미팅을 준비하거나 녹음과 서면 피드백을 남길 수 있어요." (`NextMeetingPreview.tsx:50`)
- [ ] HM-108 미리보기 "미팅 만들기" — `?new=1` (`NextMeetingPreview.tsx:62`)
- [ ] HM-109 미리보기 "시간 조율" — `?type=poll&new=poll` (`NextMeetingPreview.tsx:65`)
- [ ] HM-110 미리보기 "녹음 시작"·"서면 피드백 붙여넣기" — 기록이 하나도 없을 때만 (`NextMeetingPreview.tsx:73`, `NextMeetingPreview.tsx:79`)
- [ ] HM-111 미리보기 "진행 중인 시간 조율: {title}" + "응답 보기" — `/schedule/<id>` (`NextMeetingPreview.tsx:93`, `NextMeetingPreview.tsx:158`)
- [ ] HM-112 미리보기 다음 미팅 — 시각·제목·"미팅 목표"·요약("가져갈 할 일 {done}/{total} 끝냄 · 보여 줄 글·자료 {count}개 · 질문 {count}개" / "가져갈 준비물이 없어요." / "아직 준비한 내용이 없어요.") (`NextMeetingPreview.tsx:128`)
- [ ] HM-113 미리보기 "미팅 준비하기"·"기록 열기" (`NextMeetingPreview.tsx:144`, `NextMeetingPreview.tsx:149`)
- [x] HM-114 "미팅 만들기" 창 — `?new=1`(또는 `&date=`)로 열리고 주소의 new·intent가 지워짐, 제목 "미팅 만들기"/"기록할 미팅 만들기"와 설명 (`MeetingsPage.tsx:149`, `MeetingsPage.tsx:267`) ⟦창 "미팅 만들기", 설명 "날짜는 나중에 정해도 돼요.", 주소 new 지워짐⟧
- [!] HM-115 "미팅 이름" 입력(예: 제6차 논문 지도) — 비우고 만들면 "미팅 이름을 입력해 주세요." (`MeetingsPage.tsx:286`, `MeetingsPage.tsx:191`) ⟦빈 이름 → 브라우저 기본 말풍선 → HM-D03⟧
- [~] HM-116 "날짜"·"시각" — 시각은 날짜가 있어야 켜짐, 미팅 주기가 있으면 미리 채우고 "미팅 주기 기준으로 미리 채웠어요. 직접 바꿀 수 있어요."(직접 바꾸면 사라짐). 달력에서 날짜를 눌러 왔으면 그 날짜 (`MeetingsPage.tsx:294`, `MeetingsPage.tsx:314`) ⟦날짜 2026.12.19·시각 15:30 키 입력 저장. 날짜 없을 때 시각 꺼짐은 처음 열 때 disabled=true로 확인⟧
- [ ] HM-117 "시간 같이 정하기" — 일반 만들기에서만, 창을 닫고 적은 제목과 함께 `?type=poll&new=poll&title=`로 시간 조율 창 (`MeetingsPage.tsx:321`)
- [x] HM-118 만들기 저장 "미팅 만들기" — 서버에 저장, "미팅을 만들었어요", 일반은 `?mode=prepare`, 녹음 의도면 `?mode=record#meeting-recording`으로 이동. 새로고침 확인 (`MeetingsPage.tsx:189`, `MeetingsPage.tsx:342`) ⟦"미팅을 만들었어요", ?mode=prepare 새 기록⟧
- [ ] HM-119 만들기 "취소"·X·Esc·바깥 클릭 — 입력한 것이 있으면 "저장하지 않고 닫을까요?" 확인("계속 작성"/"버리고 닫기"), 저장 중에는 닫히지 않음 (`shared.tsx:168`)
- [x] HM-120 "서면 피드백 붙여넣기" 창 — `?new=written` 또는 `?new=1&intent=written`으로 열림 (`MeetingsPage.tsx:137`, `WrittenFeedbackDialog.tsx:135`) ⟦?new=written⟧
- [x] HM-121 서면 "제목" — 기본값 "{month}월 {day}일 서면 피드백", 비우면 "제목을 적어 주세요." (`WrittenFeedbackDialog.tsx:146`) ⟦기본 제목 "12월 5일 서면 피드백"⟧
- [ ] HM-122 서면 "받은 날" — 바꾸면 제목을 직접 고치지 않은 경우 제목도 따라 바뀜 (`WrittenFeedbackDialog.tsx:156`)
- [~] HM-123 서면 "어디서 받았나요" 선택 "카톡"/"메일"/"문서 댓글"/"메모"/"기타"(파일에서 가져오면 "파일") (`WrittenFeedbackDialog.tsx:167`) ⟦기본 "카톡" 확인, 바꾸지 않음⟧
- [!] HM-124 서면 "내용" — 비우면 "받은 내용을 붙여 넣어 주세요.", "{count} / {max}자" 표시, 50,000자 넘으면 "50,000자까지 넣을 수 있어요. 나눠서 넣어 주세요." (`WrittenFeedbackDialog.tsx:193`) ⟦"37 / 50,000자" 표시, 빈 내용은 브라우저 기본 검증 → HM-D03⟧
- [ ] HM-125 서면 내용에 사진 붙여넣기 — "사진은 아직 넣을 수 없어요. 글자만 붙여 넣어 주세요." (`WrittenFeedbackDialog.tsx:182`)
- [ ] HM-126 서면 "공개 범위"(나만 보기/공동연구자와 공유) — 공동연구일 때만 (`WrittenFeedbackDialog.tsx:213`)
- [x] HM-127 서면 "저장" — 서면 기록(기록 완료 상태)으로 저장, "서면 피드백을 기록으로 남겼어요.", 그 기록으로 이동. 새로고침 확인 (`WrittenFeedbackDialog.tsx:93`) ⟦"서면 피드백을 기록으로 남겼어요." → 그 기록, 배지 "서면 피드백 · 카톡"⟧
- [ ] HM-128 기록 목록 토글 "기록 목록 ▾" — 기록을 연 상태(좁은 화면)에서 목록 팝오버를 열고 닫음, Esc·바깥 클릭·다른 기록 이동 시 닫힘 (`RecordListToggle.tsx:41`, `RecordListToggle.tsx:18`)
- [ ] HM-129 없는 미팅 — "미팅을 열 수 없어요" 빈 상태와 "미팅 목록" 뒤로 링크 (`MeetingsPage.tsx:251`)

## 기록 머리 (`/r/:researchId/meetings/:meetingId` · `components/meetings/RecordHeader.tsx`)
- [~] HM-130 "미팅" 뒤로 링크 — 미팅 목록으로 (`RecordHeader.tsx:126`) ⟦뒤로 링크 표시만⟧
- [!] HM-131 제목 "{title}, 이름 고치기" — 누르면 입력 칸, Enter·바깥 클릭으로 저장(200자), Esc 취소, 빈 값·같은 값은 저장 안 함. 새로고침 확인 (`RecordHeader.tsx:365`, `RecordHeader.tsx:381`) ⟦저장 정상, 초점 BODY → HM-D04⟧
- [x] HM-132 상태 배지 — 미팅 상태 또는 "서면 피드백 · {source}" (`RecordHeader.tsx:139`) ⟦준비 중/취소 배지⟧
- [ ] HM-133 날짜·시각 버튼 "날짜·시각 바꾸기, 지금 {when}" — 누르면 미팅 정보 편집 창 (`RecordHeader.tsx:150`)
- [ ] HM-134 공개 범위 선택(작게) — 공동연구일 때만, 바꾸면 바로 저장. 새로고침 확인 (`RecordHeader.tsx:159`)
- [ ] HM-135 준비 모드 "녹음 시작"(파란) — 기록 구획으로 옮기고 녹음 패널로 스크롤 (`RecordHeader.tsx:170`, `MeetingsPage.tsx:1233`)
- [ ] HM-136 준비 모드 "기록 남기기" — 기록 구획으로 (`RecordHeader.tsx:174`)
- [ ] HM-137 작성 중 모드 "녹음 시작"(테두리) (`RecordHeader.tsx:181`)
- [ ] HM-138 "기록 완료로 바꾸기" — 상태가 기록 완료로 저장, "기록 완료로 바꿨어요." 새로고침 확인 (`RecordHeader.tsx:185`)
- [x] HM-139 "기록 메뉴"(⋯) 열기 (`RecordHeader.tsx:197`)
- [ ] HM-140 메뉴 "기록 정보 편집" — 미팅 정보 편집 창 (`RecordHeader.tsx:208`)
- [ ] HM-141 메뉴 "홈의 다음 미팅으로 지정" — 준비 중·서면 아님·아직 지정 안 됨일 때, 연구에 저장 "홈의 다음 미팅으로 지정했어요", 홈 다음 미팅 카드가 바뀜. 새로고침 확인 (`RecordHeader.tsx:216`)
- [ ] HM-142 메뉴 "기록 보기"/"준비 내용 보기" — 구획 전환(서면 아님) (`RecordHeader.tsx:233`)
- [x] HM-143 메뉴 "미팅 취소" — 준비 중일 때, "미팅을 취소할까요?"/"기록과 준비한 내용은 그대로 남아요." 확인 → "미팅 취소" 누르면 저장, "미팅을 취소했어요."; 확인 창 취소·Esc면 그대로 (`RecordHeader.tsx:257`, `RecordHeader.tsx:99`) ⟦확인 "미팅을 취소할까요?"/"기록과 준비한 내용은 그대로 남아요." → 취소 저장⟧
- [x] HM-144 메뉴 "취소 되돌리기" — 취소한 미팅일 때, 준비 중으로 저장, "취소를 되돌렸어요." (`RecordHeader.tsx:244`) ⟦메뉴 "취소 되돌리기" → "취소를 되돌렸어요."⟧
- [!] HM-145 메뉴 "보관" — 보관 저장, "보관했어요." + "되돌리기". 새로고침 확인 (`RecordHeader.tsx:263`) ⟦보관 저장 정상, 되돌리기 무반응 → HM-D07⟧
- [ ] HM-146 띠 "녹음이 끝나지 않은 기록이에요." + "기록 완료로 바꾸기"/"준비 중으로 되돌리기" — 각각 저장 (`RecordHeader.tsx:296`)
- [!] HM-147 띠 "취소한 미팅이에요." + "취소 되돌리기" (`RecordHeader.tsx:318`) ⟦mode=prepare 주소에서 띠 안 나옴 → HM-D06⟧
- [ ] HM-148 띠 "미팅 날짜가 지났어요." + "기록 남기기" — 날짜가 지난 준비 중 미팅의 준비 보기에서 (`RecordHeader.tsx:341`)

## 기록 화면 구획·준비 (`/r/:researchId/meetings/:meetingId?mode=prepare` · `pages/student/MeetingsPage.tsx`)
- [ ] HM-149 구획 탭 "준비"(서면 제외)·"기록"·"정한 것·여쭤볼 것({열린 질문 수})" — 누르면 작성 중 메모를 먼저 저장하고 주소 `mode=`/`tab=questions` 반영, 해당 구획으로 부드럽게 스크롤 (`MeetingsPage.tsx:1245`, `MeetingsPage.tsx:944`)
- [ ] HM-150 주소로 들어오기 — `?tab=prepare|record|questions|decisions`, `?mode=prepare|record`, `?src=transcript`로 들어오면 해당 구획으로 스크롤(src=transcript는 저장된 받아쓴 글이 펼쳐짐) (`MeetingsPage.tsx:397`)
- [ ] HM-151 "준비한 내용 펼치기 · {목표 첫 줄}" + "할 일 {tasks} · 자료 {docs} · 질문 {questions}" — 접혀 있을 때 누르면 펼치고 제목에 초점 (`MeetingsPage.tsx:1477`)
- [x] HM-152 "준비 편집" — 미팅 준비 편집 창 (`MeetingsPage.tsx:1272`)
- [ ] HM-153 "접기" — 준비 중이 아닌 미팅에서만 (`MeetingsPage.tsx:1277`)
- [ ] HM-154 "이번 미팅에서 보여줄 결과" 제목 — 없으면 "아직 정하지 않았어요", 할 일·자료·질문 개수 (`MeetingsPage.tsx:1287`)
- [~] HM-155 "홈의 다음 미팅으로 지정"(준비 구획) — 다음 미팅이 아니고 취소 아님일 때, 저장 후 "홈의 다음 미팅으로 지정했어요" (`MeetingsPage.tsx:1311`) ⟦버튼 표시만⟧
- [x] HM-156 할 일 구획 "할 일 고르기" — 준비 편집 창 (`MeetingsPage.tsx:1335`)
- [~] HM-157 준비 할 일 줄 — 완료 표시·"기한 {date}"/"기한 미정"·상태 배지, 누르면 `/tasks/<id>`(뒤로 상태로 이 미팅 이름 기억) (`MeetingsPage.tsx:1351`) ⟦줄 표시(기한 미정·시작 전), 눌러 보지 않음⟧
- [ ] HM-158 준비 할 일 끌어 순서 바꾸기 — 손잡이를 끌어 놓으면 바로 저장, 실패하면 원래 순서로 돌아가고 "순서를 저장하지 못했어요. 현재 순서를 다시 확인해 주세요." 안내. 새로고침 확인 (`MeetingsPage.tsx:1344`, `SortableList.tsx:136`)
- [ ] HM-159 준비 할 일 "{name} 위로 옮기기"/"{name} 아래로 옮기기" 버튼 — 맨 위/아래에서 꺼짐, 옮긴 뒤 초점 유지, "{name}을(를) {position}번째로 옮겼어요." 읽기 안내 (`SortableList.tsx:86`)
- [ ] HM-160 준비 할 일 빈 상태 "이번 미팅에 고른 할 일이 없어요" + "할 일 고르기" (`MeetingsPage.tsx:1388`)
- [ ] HM-161 보여줄 자료 "자료 고르기" — 준비 편집 창 (`MeetingsPage.tsx:1401`)
- [ ] HM-162 보여줄 자료 줄 — 파일 이름·"파일 v{number}", 누르면 `/materials/<id>?version=` (예전 주소 → 새 주소로 이동되는지) (`MeetingsPage.tsx:1411`)
- [ ] HM-163 자료 빈 상태 "고른 자료가 없어요. 자료를 고르면 그 버전 그대로 준비에 추가돼요." (`MeetingsPage.tsx:1430`)
- [ ] HM-164 물어볼 질문 "질문 추가"(+) — 질문 추가 창 (`MeetingsPage.tsx:1439`)
- [ ] HM-165 물어볼 질문 끌어·버튼으로 순서 바꾸기 — 바로 저장, 새로고침 확인 (`MeetingsPage.tsx:1450`)
- [ ] HM-166 물어볼 질문 빈 상태 "물어볼 질문이 없어요." (`MeetingsPage.tsx:1468`)

## 미팅 준비 편집 창 (`MeetingsPage.tsx`)
- [x] HM-167 "미팅 준비 편집" 창 열기·설명 (`MeetingsPage.tsx:1993`) ⟦설명 "여기서 고르거나 빼도 기존 할 일과 자료는 바뀌지 않아요…"⟧
- [!] HM-168 "보여줄 결과 *" — 비우면 "이번 미팅에서 보여줄 결과를 적어 주세요." (`MeetingsPage.tsx:2010`, `MeetingsPage.tsx:1049`) ⟦비우고 저장 → 브라우저 기본 검증 → HM-D03⟧
- [?] HM-169 할 일 체크박스 목록 — 이 연구의 할 일, 상태·기한 표시 (`MeetingsPage.tsx:2023`) ⟦보관한 할 일도 섞여 나옴(TF-Q04와 같음)⟧
- [x] HM-170 새 할 일 입력 "준비에 추가할 새 할 일" + "새 할 일 추가"(+) — Enter로 추가(한글 조합 Enter 무시, 폼 제출 안 됨), "새 할 일 · 저장하면 만들어져요"로 체크된 채 추가 (`MeetingsPage.tsx:2063`, `MeetingsPage.tsx:2075`) ⟦Enter로 목록에 추가, 칸 비고 초점 유지⟧
- [ ] HM-171 새 할 일 체크 해제 — 저장 때 만들어지지 않음 (`MeetingsPage.tsx:2046`, `MeetingsPage.tsx:1081`)
- [x] HM-172 보여줄 자료 체크박스 — 이 연구의 파일 버전, 없으면 "아직 올린 파일이 없어요. 여기서 바로 PDF를 올릴 수 있어요." (`MeetingsPage.tsx:2091`, `MeetingsPage.tsx:2110`) ⟦"아직 올린 파일이 없어요. 여기서 바로 PDF를 올릴 수 있어요."⟧
- [ ] HM-173 "새 PDF 올리기" — 끌어 놓거나 고르는 칸이 열림("PDF 올리기"/"여기에 놓으면 이 PDF를 골라요", "PDF 파일 · 500MB 이하") (`QuickPdfUpload.tsx:138`, `QuickPdfUpload.tsx:151`)
- [ ] HM-174 PDF 올리기 "올릴 자료" 선택 "새 자료로 등록"/"{title}에 새 버전 추가" (`QuickPdfUpload.tsx:200`)
- [ ] HM-175 PDF "올리기" — 파일을 고르기 전엔 꺼지고 "PDF 파일을 고르면 올릴 수 있어요.", 진행 중 "파일 업로드 중"→"자료에 등록 중", 완료 "{fileName} v{number} 파일을 올리고 선택해 두었어요"와 함께 자동 체크. 새로고침 확인(자료 화면에 생김) (`QuickPdfUpload.tsx:229`, `QuickPdfUpload.tsx:101`)
- [ ] HM-176 PDF "업로드 중단" — "업로드를 중단했어요. 같은 파일로 다시 시도할 수 있어요." (`QuickPdfUpload.tsx:218`)
- [ ] HM-177 PDF 실패 "파일을 올리지 못했어요. 작성 중인 내용은 그대로 있어요." + 다시 시도, 고른 파일 빼기(X) (`QuickPdfUpload.tsx:130`, `QuickPdfUpload.tsx:173`)
- [ ] HM-178 PDF "닫기" (`QuickPdfUpload.tsx:239`)
- [ ] HM-179 물어볼 질문 체크박스 — 열린 질문과 이미 고른 질문 (`MeetingsPage.tsx:2131`)
- [x] HM-180 질문 입력 "준비에 추가할 질문" + "질문 추가"(+) — 빈 값이면 버튼 꺼짐, Enter로 추가(조합 Enter 무시) (`MeetingsPage.tsx:2145`, `MeetingsPage.tsx:2161`)
- [x] HM-181 "준비 저장" — 입력 칸에 남은 할 일·질문도 함께 넣고, 고른 새 할 일 먼저 만들고 준비 저장, "미팅 준비를 저장했어요". 기존 할 일·자료는 바뀌지 않음. 새로고침 확인 (`MeetingsPage.tsx:1047`, `MeetingsPage.tsx:2174`) ⟦칸에 남은 질문도 함께 저장, "미팅 준비를 저장했어요", 할 일 1개·질문 1개⟧
- [ ] HM-182 준비 편집 "취소"·닫기 — 입력이 있으면 버리기 확인, 저장 중엔 닫히지 않음 (`MeetingsPage.tsx:1996`)

## 지난 기록에서(준비 오른쪽 열) (`components/meetings/RecordSide.tsx` PrepareSide)
- [ ] HM-183 빈 상태 "지난 기록에서 넘어온 것이 없어요." (`RecordSide.tsx:607`)
- [~] HM-184 "넘어온 할 일 {count}개" + "모두 가져가기" — 이 미팅 할 일에 모두 넣어 저장, "넘어온 할 일을 모두 가져갔어요." 새로고침 확인 (`RecordSide.tsx:615`) ⟦"넘어온 할 일 2개" + 모두 가져가기 표시⟧
- [x] HM-185 넘어온 할 일 줄 "가져가기" — 하나만 저장, "가져갔어요.", 출처 미팅 이름 표시 (`RecordSide.tsx:639`) ⟦"가져갔어요.", 준비 할 일에 추가⟧
- [ ] HM-186 "열린 질문 {count}개" 줄 "가져가기" — 이 미팅 질문에 넣어 저장 (`RecordSide.tsx:663`)
- [ ] HM-187 "직전 기록" 제목·날짜·메모 일부 + "기록 열기" (`RecordSide.tsx:681`, `RecordSide.tsx:689`)

## 미팅 원문 메모 (`?mode=record` · `pages/student/MeetingsPage.tsx`)
- [x] HM-188 메모 제목 "미팅 원문 메모"/서면은 "받은 서면 피드백" + 안내 문구 (`MeetingsPage.tsx:1574`, `MeetingsPage.tsx:1592`)
- [x] HM-189 메모 입력 칸 — 입력 0.8초 뒤 자동 저장(한글 조합 중엔 기다림), 칸에서 나가면(blur) 바로 저장. 새로고침 확인 (`MeetingsPage.tsx:1642`, `MeetingsPage.tsx:691`) ⟦입력 뒤 작성 중→저장 중→저장됨, 원문 v1→v2, 새로고침 뒤 72자 유지⟧
- [x] HM-190 저장 상태 표시 "작성 중"/"저장 중"/"저장됨"(미리보기 "이 브라우저에 저장됨")/"저장 실패" — 고친 적 없으면 안 보임 (`MeetingsPage.tsx:1575`)
- [ ] HM-191 저장 전 임시본 — 저장 전에 새로고침하면 이 탭(sessionStorage)의 작성 내용이 살아남. 저장본과 같게 되돌리면 임시본 삭제 (`MeetingsPage.tsx:451`, `MeetingsPage.tsx:678`)
- [ ] HM-192 메모 저장 충돌 — 다른 창·공동연구자가 먼저 저장했으면 "다른 창이나 공동연구자가 메모를 먼저 저장했을 수 있어요…" 또는 "저장된 메모가 바뀌었어요…" 오류 (`MeetingsPage.tsx:587`, `MeetingsPage.tsx:656`)
- [ ] HM-193 충돌 "저장본과 비교하기 · 원문 v{revision}" 펼치기 — 저장본 글 표시 ("저장된 메모가 없어요.") (`MeetingsPage.tsx:1750`)
- [ ] HM-194 충돌 "저장본으로 바꾸기" — 내 작성 내용 버리고 저장본 표시 (`MeetingsPage.tsx:1761`)
- [ ] HM-195 충돌 "내 작성 내용으로 저장" — 덮어써 저장. 새로고침 확인 (`MeetingsPage.tsx:1764`)
- [ ] HM-196 저장 실패 "다시 저장" / "최신 저장본 확인" — 실패 문구 끝 "입력한 메모는 그대로 있어요." (`MeetingsPage.tsx:1775`, `MeetingsPage.tsx:1778`)
- [x] HM-197 "원문 v{revision} · {count}자" 표시 (`MeetingsPage.tsx:1799`) ⟦"원문 v2 · 72자"⟧
- [ ] HM-198 메모 50,000자 한도 — 받아쓴 글 추가로 넘으면 "메모는 50,000자까지 쓸 수 있어요. 필요한 부분만 붙여 넣어 주세요." (`MeetingsPage.tsx:1512`)
- [ ] HM-199 저장 안 된 메모로 다른 화면 이동 — "저장하지 않고 이동할까요?"(저장 중이면 "아직 저장하는 중이에요") 확인, "계속 편집"/"버리고 이동" (`MeetingsPage.tsx:696`, `navigation-guard.tsx:141`)
- [x] HM-200 메모에서 글 고르기 → 막대 "고른 메모로 만들기" 표시, Esc·바깥 클릭으로 닫힘 (`MeetingsPage.tsx:1705`, `SelectionPopover.tsx:241`) ⟦글 고르면 막대(형광펜·피드백·할 일·결정·질문) 표시⟧
- [ ] HM-201 막대 "형광펜" — 고른 곳을 칠하거나(겹치면 지움) 바로 저장(작성 중이면 메모 먼저 저장). 상한 넘으면 "형광펜은 {count}개까지 칠할 수 있어요." 새로고침 확인 (`MeetingsPage.tsx:1710`, `MeetingsPage.tsx:706`)
- [!] HM-202 막대 형광펜 ▾ "형광펜 종류 고르기" — "중요"/"다시 확인"/"인용할 곳" 중 골라 칠하거나 종류 변경, 지금 종류는 눌린 표시, "뒤로" 버튼 (`mark-kind-options.ts:9`, `SelectionPopover.tsx:182`, `SelectionPopover.tsx:195`) ⟦22×32 → HM-D02 (종류 고르기는 눌러 보지 않음)⟧
- [x] HM-203 막대 "피드백" — 고른 글(2~2,000자)로 피드백을 창 없이 저장, "피드백을 만들었어요." 알림 "보기"(항목 상세)/"되돌리기"(삭제). 원문 번호가 생기는지, 새로고침 확인 (`MeetingsPage.tsx:1721`, `MeetingsPage.tsx:811`) ⟦"피드백을 만들었어요."+되돌리기+보기, 오른쪽 열에 나옴, 새로고침 유지⟧
- [x] HM-204 막대 "할 일" — 같은 방식, 첫 줄 80자 제목, "할 일을 만들었어요." (`MeetingsPage.tsx:1727`) ⟦"할 일을 만들었어요."⟧
- [x] HM-205 막대 "결정" — "결정을 만들었어요." (`MeetingsPage.tsx:1733`) ⟦"결정을 만들었어요."⟧
- [x] HM-206 막대 "질문" — "질문을 만들었어요." (`MeetingsPage.tsx:1739`) ⟦"질문을 만들었어요."⟧
- [x] HM-207 고른 글 길이 오류 — 1자 이하·2,000자 초과면 "2자 이상 2,000자 이하로 골라 주세요." (`MeetingsPage.tsx:823`) ⟦1자 → "2자 이상 2,000자 이하로 골라 주세요."⟧
- [ ] HM-208 항목 없는 형광펜 안을 클릭 — 그 자리에 "형광펜" 막대(종류 바꾸기 + "형광펜 지우기"), 누르면 저장. 다른 키를 누르면 닫힘 (`MeetingsPage.tsx:1681`, `MeetingsPage.tsx:775`)
- [!] HM-209 원문 번호 "원문 {number}번 항목 열기" — 메모에서 만든 항목이 끝나는 자리 번호, 누르면 `?detail=<kind>:<id>` 항목 상세 열림·그 자리 강조 (`MeetingsPage.tsx:2492`, `MeetingsPage.tsx:508`) ⟦번호 1~4 버튼, 누르면 상세. 15×15 → HM-D02⟧
- [ ] HM-210 메모 스크롤 — 형광펜·번호 바탕이 글과 함께 스크롤 (`MeetingsPage.tsx:1644`)

## 녹음 패널 (`?mode=record#meeting-recording` · `components/RecordingPanel.tsx`)
- [ ] HM-211 서면 기록에는 녹음 패널이 없음 (`MeetingsPage.tsx:1505`)
- [ ] HM-212 상태 배지 "녹음 중"/"일시정지"/"마무리 중"/"음성 기록" (`RecordingPanel.tsx:418`)
- [ ] HM-213 다른 미팅에서 녹음 중 — "‘{title}’ 미팅에 진행 중인 녹음이 있어요. 저장하거나 버린 뒤 새로 시작해 주세요." + "미팅으로" (`RecordingPanel.tsx:437`, `RecordingPanel.tsx:448`)
- [ ] HM-214 "음성 파일 올리기" — M4A·MP4·WEBM·OGG 고르기, 올리는 중 "올리는 중", 성공 "파일을 올렸어요. ‘AI 받아쓰기’를 눌러 받아쓸 수 있어요."(25MB 넘으면 "…AI 받아쓰기는 25MB 이하 파일만 지원해요."), 저장된 녹음 목록에 생김. 새로고침 확인 (`RecordingPanel.tsx:478`, `RecordingPanel.tsx:272`)
- [ ] HM-215 음성 파일 형식 오류 — "M4A·MP4·WEBM·OGG 음성 파일만 올릴 수 있어요." (`RecordingPanel.tsx:286`)
- [ ] HM-216 음성 올리기 실패 — "음성 파일을 올리지 못했어요. 다시 시도해 주세요." + "다시 올리기", 올렸지만 등록 실패면 "음성은 올렸지만 녹음을 등록하지 못했어요." + "다시 등록"(파일은 다시 안 올림) (`RecordingPanel.tsx:333`, `RecordingPanel.tsx:502`)
- [ ] HM-217 음성 올리기 오류 "닫기" — 등록 안 된 파일이 있으면 "등록하지 않고 닫을까요?" 확인("그냥 닫기") (`RecordingPanel.tsx:513`, `RecordingPanel.tsx:259`)
- [ ] HM-218 등록 안 된 녹음 있는데 이동 — 이동 보호 확인 "등록하지 않은 녹음이 있어요." (`RecordingPanel.tsx:179`)
- [ ] HM-219 "녹음 시작"(패널) — "녹음을 시작할까요?" 동의 창 열기 (`RecordingPanel.tsx:486`)
- [ ] HM-220 동의 창 "실시간 받아쓰기 켜기" 체크박스 — 브라우저가 지원 안 하면 꺼지고 "이 브라우저에서는 음성만 녹음할 수 있어요." (`RecordingPanel.tsx:880`, `RecordingPanel.tsx:888`)
- [ ] HM-221 동의 창 "참석자에게 녹음(과 받아쓰기)을 알리고 동의를 받았어요." 체크박스 — 체크 전엔 "녹음 시작" 꺼짐과 "참석자 동의에 체크하면 시작할 수 있어요." (`RecordingPanel.tsx:896`, `RecordingPanel.tsx:167`)
- [ ] HM-222 동의 창 "녹음 시작" — 마이크 권한 요청 후 녹음 시작 (`RecordingPanel.tsx:917`)
- [ ] HM-223 동의 창 "취소"·Esc·X — 닫힘 (`RecordingPanel.tsx:914`)
- [ ] HM-224 마이크 권한 거부 — "마이크 권한이 꺼져 있어요. 브라우저의 사이트 설정에서 마이크를 허용한 뒤 다시 시도해 주세요." (`RecordingProvider.tsx:454`)
- [ ] HM-225 녹음 중 파형·경과 시간 표시 (`RecordingPanel.tsx:528`)
- [ ] HM-226 "일시정지"/"계속 녹음" (`RecordingPanel.tsx:546`)
- [ ] HM-227 "지금 표시" — 지금 순간을 표시, "표시 {count}개" (`RecordingPanel.tsx:557`)
- [ ] HM-228 "녹음 마치기" — "마이크 연결 중"/"마지막 문장 확인 중" 동안 꺼짐, 마치면 검토 화면 (`RecordingPanel.tsx:571`)
- [ ] HM-229 실시간 받아쓰기 상태 "음성만 녹음"/"받아쓰기 중단"/"일시정지"/"마무리 중"/"듣는 중"/"연결 중" (`RecordingPanel.tsx:582`)
- [ ] HM-230 실시간 받아쓴 글 — 확정/"받아쓰는 중", 불확실 구간 점선(마우스 올리면 "잘못 받아썼을 수 있어요"), 비어 있을 때 안내 (`RecordingPanel.tsx:596`)
- [ ] HM-231 "음성 인식 다시 연결" — 인식 오류일 때 (`RecordingPanel.tsx:643`)
- [ ] HM-232 무음·마이크 끊김 경고 — "10초 넘게 소리가 들리지 않아요…", "마이크 입력이 끊겼어요…", "마이크 연결이 끊겨 녹음이 멈췄어요…" (`RecordingAlert.tsx:6`)
- [ ] HM-233 녹음 오류 — "녹음이 중간에 멈췄어요. 남은 음성과 받아쓴 글을 확인하고 저장해 주세요." (`RecordingProvider.tsx:435`)
- [ ] HM-234 2시간 자동 정지 (`RecordingProvider.tsx:274`)
- [ ] HM-235 검토 화면 "방금 녹음한 내용" 재생기 (`RecordingPanel.tsx:657`)
- [ ] HM-236 검토 "받아쓴 글" 입력 칸 — 고칠 수 있음, 비어 있을 때 "받아쓴 글이 없어요. 녹음을 들으며 직접 적어 보세요." (`RecordingPanel.tsx:683`)
- [ ] HM-237 검토 "AI 다듬기" — 연결 모드에서만, 글이 있어야 켜짐, "AI로 다듬는 중" 동안 글 칸 읽기 전용, 성공 "AI가 글을 다듬었어요." 실패 "AI로 다듬지 못했어요. 다시 시도해 주세요." (`RecordingPanel.tsx:668`, `RecordingPanel.tsx:213`)
- [ ] HM-238 검토 안내 — 덜 끝난 문장·불확실 구간·끊김 안내 문구 (`RecordingPanel.tsx:712`)
- [ ] HM-239 검토 공개 범위 선택 + "음성을 공유해도 받아쓴 글은 나만 봐요." (`RecordingPanel.tsx:733`)
- [ ] HM-240 검토 "버리기" — "녹음을 버릴까요?"(이미 저장된 음성이 있으면 "받아쓴 글을 버릴까요?") 확인 → "버리기" (`RecordingPanel.tsx:750`, `RecordingPanel.tsx:246`)
- [ ] HM-241 검토 "TXT로 받기" — 글이 있어야 켜짐(없으면 "글을 적으면 TXT로 받을 수 있어요."), "미팅 녹음" 파일 내려받기 (`RecordingPanel.tsx:757`)
- [ ] HM-242 검토 "녹음 저장" — 음성이 없으면 꺼짐("녹음된 음성이 없어 저장할 수 없어요."), 진행 막대, 성공 "녹음과 받아쓴 글을 저장했어요"/"녹음을 저장했어요", 실패 후 "저장 다시 시도"(파일 다시 안 올림). 새로고침 확인 (`RecordingPanel.tsx:765`, `RecordingProvider.tsx:584`)
- [ ] HM-243 녹음 중 창 닫기·새로고침 — 브라우저 경고(앱 범위). 패널 범위면 화면 이동 시 이동 보호 창 (`RecordingProvider.tsx:258`, `RecordingProvider.tsx:116`)
- [ ] HM-244 녹음 중 다른 화면 이동 — 녹음이 이어지고 아래 녹음 막대가 보임. 패널이 화면 밖으로 스크롤돼도 녹음 막대 표시 (`RecordingPanel.tsx:193`)
- [ ] HM-245 저장된 녹음 줄 — 제목·길이·"음성 공유 중"/"음성 나만 보기" (`RecordingPanel.tsx:785`)
- [ ] HM-246 "음성 공유"/"음성 공유 중지" — 내가 만든 녹음만, "음성을 공유할까요?"/"음성 공유를 중지할까요?" 확인 후 저장, "변경 중", 성공 알림. 새로고침 확인 (`RecordingPanel.tsx:807`, `RecordingPanel.tsx:350`)
- [ ] HM-247 음성 공유 실패 "음성 공유 상태를 바꾸지 못했어요. 다시 시도해 주세요." + "다시 시도"(확인 없이) (`RecordingPanel.tsx:822`)

## 재생기·녹음 구간 (`components/recording/RecordingAudioPlayer.tsx`, `SourceAudioClip.tsx`)
- [ ] HM-248 "재생"/"일시정지" — 처음 누르면 음성을 불러옴("음성 불러오는 중") (`RecordingAudioPlayer.tsx:255`)
- [ ] HM-249 "재생 위치" 막대 — 끌어 이동(키보드 방향키 포함), 0.1초 단위 읽기 (`RecordingAudioPlayer.tsx:272`)
- [ ] HM-250 "재생 속도 {speed}x" — 1→1.25→1.5→2→1 순환 (`RecordingAudioPlayer.tsx:299`)
- [ ] HM-251 재생 불가 — "이 브라우저에서 재생할 수 없는 음성 형식이에요."/"음성을 재생하지 못했어요." + "음성 내려받기" (`RecordingAudioPlayer.tsx:117`, `RecordingAudioPlayer.tsx:315`)
- [ ] HM-252 녹음 구간(항목 상세의 피드백) — 구간 재생·양끝 손잡이로 자르기·되돌리기, "반복 재생" 켜고 끄기 (`SourceAudioClip.tsx:206`, `SourceAudioClip.tsx:229`)
- [ ] HM-253 녹음 구간 "전체 녹음으로 이동" — `?mode=record&src=transcript#audio-<id>`로 미팅 녹음 패널 (`SourceAudioClip.tsx:241`)
- [ ] HM-254 녹음 구간 없음 "재생할 수 있는 녹음이 없어요." / 재생 실패 "음성 내려받기" (`SourceAudioClip.tsx:200`, `SourceAudioClip.tsx:294`)

## 저장된 받아쓴 글 (`components/SavedTranscript.tsx`)
- [ ] HM-255 받아쓴 글 불러오기 — "받아쓴 글 불러오는 중", 실패 "받아쓴 글을 불러오지 못했어요." + "다시 불러오기" (`SavedTranscript.tsx:343`, `SavedTranscript.tsx:349`)
- [ ] HM-256 받아쓴 글이 없는 녹음 — "누가 언제 한 말인지 표시해요." + "AI 받아쓰기"(연결 모드), "AI 받아쓰는 중", 성공 "AI 받아쓰기를 마쳤어요.", 말이 없으면 "녹음에서 받아쓸 말을 찾지 못했어요." (`SavedTranscript.tsx:365`, `SavedTranscript.tsx:276`)
- [ ] HM-257 "받아쓴 글 · 나만 보기 · {count}자" 펼치기/접기 — 내가 만든 녹음에만 보임 (`SavedTranscript.tsx:544`, `RecordingPanel.tsx:843`)
- [ ] HM-258 받아쓴 글 읽기 칸에서 글 고르기 → "고른 글로 만들기" 막대 (`SavedTranscript.tsx:576`, `SavedTranscript.tsx:614`)
- [ ] HM-259 막대 "형광펜"/"형광펜 지우기"(단축키 H) — 바로 저장, 새로고침 확인 (`SavedTranscript.tsx:416`, `SavedTranscript.tsx:216`)
- [ ] HM-260 막대 형광펜 ▾ 종류 고르기 — 칠하거나 종류 변경 (`SavedTranscript.tsx:422`)
- [ ] HM-261 막대 "피드백"/"결정"/"질문" — 고른 글을 채운 창이 열림(설명 "고른 문장을 넣었어요. 확인하고 저장해 주세요.", "이 글로 만든 항목은 나만 볼 수 있어요.", 피드백이면 녹음 구간 연결 안내) (`SavedTranscript.tsx:452`, `MeetingsPage.tsx:1566`, `MeetingsPage.tsx:2334`)
- [ ] HM-262 막대 "할 일" — 창 없이 나만 보기 할 일 저장, "할 일을 만들었어요." + "보기"/"되돌리기" (`SavedTranscript.tsx:458`, `MeetingsPage.tsx:1521`)
- [ ] HM-263 "원문 보기" 펼치기 — 시간 정보가 있으면 재생과 함께 보는 줄(누르면 그 위치로 이동, 재생 위치 강조, "미확정"·"인식이 불확실해요"), 없으면 원문 문장·"미확정" 배지, 원문 없으면 "받아쓰기 원문이 없어요." (`SavedTranscript.tsx:672`, `SyncedTranscript.tsx:41`)
- [ ] HM-264 원문 줄 눌렀는데 재생 전 — "위의 ‘재생’을 먼저 눌러 주세요." (`SavedTranscript.tsx:148`)
- [ ] HM-265 "글 수정" — 편집 칸 열기 (`SavedTranscript.tsx:710`)
- [ ] HM-266 편집 칸 "글 수정" textarea (`SavedTranscript.tsx:620`)
- [ ] HM-267 "수정 취소" (`SavedTranscript.tsx:749`)
- [ ] HM-268 "글 저장" — 바뀐 게 없으면 꺼지고 "바뀐 내용이 없어요.", 성공 "받아쓴 글을 저장했어요.", 형광펜 일부가 사라지면 "글을 고쳐 일부 형광펜 표시가 사라졌어요." 새로고침 확인 (`SavedTranscript.tsx:761`, `SavedTranscript.tsx:190`)
- [ ] HM-269 받아쓴 글 저장 충돌 — "다른 창에서 이 글을 저장했어요." + "최신 저장본과 비교하기" 펼치기 + "내 작성 내용 유지" (`SavedTranscript.tsx:650`)
- [ ] HM-270 받아쓴 글 수정 중 이동 — 이동 보호 "수정 중인 받아쓴 글" (`SavedTranscript.tsx:182`)
- [ ] HM-271 "AI 다듬기"(저장된 글) — "AI로 다듬을까요?" 확인 → 수정문 교체(원문 남음), "AI가 글을 다듬었어요." (`SavedTranscript.tsx:723`, `SavedTranscript.tsx:226`)
- [ ] HM-272 "다시 받아쓰기" — "다시 받아쓸까요?" 확인 → AI 결과로 교체 (`SavedTranscript.tsx:736`, `SavedTranscript.tsx:278`)
- [ ] HM-273 "TXT 내려받기" (`SavedTranscript.tsx:771`)
- [ ] HM-274 "미팅 메모에 추가" — 수정 저장 전이면 꺼지고 "수정문을 저장하면 메모에 추가할 수 있어요.", 비면 "받아쓴 글이 비어 있어요." (`SavedTranscript.tsx:779`, `SavedTranscript.tsx:536`)
- [ ] HM-275 "받아쓴 글을 메모에 추가할까요?" 창 — 공유 메모면 "메모에 넣으면 공동연구자도 이 글을 볼 수 있어요." + "공동 메모에 추가", 아니면 "메모에 추가"; 메모 끝에 "‘{title}’에서 받아쓴 글" 머리와 함께 붙고 자동 저장, "미팅 메모에 추가했어요. 메모가 저장됐는지 확인해 주세요." / "취소" (`SavedTranscript.tsx:806`)
- [ ] HM-276 "수정본 v{revision} · {date}" 표시 (`SavedTranscript.tsx:800`)

## 오른쪽 열: 요약·피드백·할 일 (`components/meetings/RecordSide.tsx`, `OrganizeParts.tsx`)
- [~] HM-277 구획 머리 접기/펼치기 "요약"·"피드백·할 일 남은 {left} / 전체 {total}"·"결정 {count}"·"질문 {count}"·"형광펜 {count}"·"준비한 것" — 이 브라우저에 접힘 기억(새로고침 뒤 유지), 결정·질문 3개 초과·형광펜 5개 초과·준비한 것은 기본 접힘 (`RecordSide.tsx:93`) ⟦머리 "피드백·할 일 남은 2 / 전체 2"·"결정 1"·"질문 1" 표시. 접기는 안 봄⟧
- [x] HM-278 요약 없음 "요약이 아직 없어요." + "정리하기" — 메모나 내 녹음이 없으면 꺼짐("메모를 적거나 녹음하면 정리할 수 있어요."), 안내 "이 기록의 메모(와 내 전사문)로 정리해요." (`OrganizeParts.tsx:328`)
- [x] HM-279 "정리하기" 실행 — 메모를 먼저 저장한 뒤 AI 실행, "정리하고 있어요" 진행 표시 (`OrganizeParts.tsx:85`, `OrganizeParts.tsx:239`) ⟦AI 1회, 진행 표시("요청을 보냈어요 → 받은 결과를 정리해요", 지난 시간·보통 10~60초), 약 60~80초⟧
- [ ] HM-280 정리 "멈추기" — "멈췄어요." (`OrganizeParts.tsx:244`)
- [ ] HM-281 정리 불가 안내 — 미리보기 "미리보기에서는 연구 도우미를 실행할 수 없어요.", 미연결 "지금은 연구 도우미를 쓸 수 없어요. 직접 정리하고 저장할 수 있어요.", 모델 없음 "사용 가능한 모델을 확인한 뒤 다시 보내 주세요.", 연결 실패 문구 (`OrganizeParts.tsx:76`, `OrganizeParts.tsx:95`, `OrganizeParts.tsx:335`)
- [ ] HM-282 "원문에서 확인하지 못한 제안 {count}개는 뺐어요." (`OrganizeParts.tsx:345`)
- [x] HM-283 요약 제안 "AI 제안" + "요약 저장" — 공유 기록이면 "공동연구자도 이 요약을 볼 수 있어요." 확인 → "저장", 성공 "요약을 저장했어요.", 실패 "저장하지 못했어요. 다시 선택해 주세요." 새로고침 확인 (`OrganizeParts.tsx:253`, `OrganizeParts.tsx:175`) ⟦"요약 저장" → "요약을 저장했어요.", 새로고침 유지⟧
- [ ] HM-284 요약 제안 "제안 닫기" — 제안을 닫음(서버 저장) (`OrganizeParts.tsx:256`)
- [ ] HM-285 저장된 요약 "더 보기"/"접기" — 길 때만 (`OrganizeParts.tsx:292`)
- [ ] HM-286 저장된 요약 "편집" → 요약 칸 + "저장"/"취소" — 저장하면 "고침" 표시. 새로고침 확인 (`OrganizeParts.tsx:312`, `OrganizeParts.tsx:271`)
- [ ] HM-287 저장된 요약 "다시 정리하기" (`OrganizeParts.tsx:322`)
- [x] HM-288 요약 안내 "연구 도우미가 쓴 요약 · {date}", 원문이 바뀌면 "원문이 바뀌었어요. 요약은 바뀌기 전 내용 기준이에요." (`OrganizeParts.tsx:301`, `OrganizeParts.tsx:306`) ⟦"연구 도우미가 쓴 요약 · 12월 5일 (토)"⟧
- [ ] HM-289 AI 제안 줄 "AI 제안 · 피드백|결정|질문|할 일" + 근거 "메모"/"내 전사문" 인용 (`OrganizeParts.tsx:490`)
- [ ] HM-290 AI 제안 "선택" — 그 종류의 항목으로 저장(메모 인용이면 원문 위치 연결), 실패 "저장하지 못했어요. 다시 선택해 주세요." 새로고침 확인 (`OrganizeParts.tsx:504`, `OrganizeParts.tsx:383`)
- [ ] HM-291 AI 제안 "제안 닫기" (`OrganizeParts.tsx:512`)
- [ ] HM-292 AI 제안 "모두 선택" — 2개 이상일 때 (`OrganizeParts.tsx:476`)
- [ ] HM-293 AI 제안 "더 보기 ({count}개 더)"/"접기" — 5개 초과 시 (`OrganizeParts.tsx:525`)
- [x] HM-294 피드백 줄 — 제목·상태, 응답 배지, 누르면 `?detail=feedback:<id>`; 마우스를 올리거나 초점이 가면 메모의 원문 위치 강조, 원문 번호 표시 (`RecordSide.tsx:465`, `RecordSide.tsx:221`)
- [ ] HM-295 "{title}에 할 일 추가"(+) — 그 피드백 아래 빠른 입력, Enter 저장 "할 일을 추가했어요." + "되돌리기", Esc 닫기 (`RecordSide.tsx:482`, `RecordSide.tsx:135`)
- [ ] HM-296 오른쪽 열 할 일 줄 — 체크박스 완료, 메뉴·오른쪽 클릭·스와이프(HM-027~030과 같음) (`RecordSide.tsx:238`)
- [ ] HM-297 "그 밖의 할 일" 묶음, 빈 상태 "아직 피드백이나 할 일이 없어요." (`RecordSide.tsx:304`, `RecordSide.tsx:310`)
- [ ] HM-298 "피드백 추가" — "피드백 직접 추가" 창 (`RecordSide.tsx:324`)
- [ ] HM-299 "할 일 추가"(오른쪽 열) — 이 기록 출처의 빠른 입력, 저장 후 되돌리기 알림 (`RecordSide.tsx:328`, `RecordSide.tsx:313`)
- [x] HM-300 결정 줄 — 이유·"이전 결정 바꿈", 누르면 `?detail=decision:<id>`, 원문 위치 강조 (`RecordSide.tsx:344`) ⟦결정 줄 → ?detail=decision⟧
- [ ] HM-301 오른쪽 열 "결정 추가" — "결정 사항 추가" 창 (`RecordSide.tsx:359`)
- [ ] HM-302 질문 줄 원 버튼 "{text} 해결"/"{text} 다시 열기" — 바로 저장, 새로고침 확인 (`RecordSide.tsx:519`)
- [x] HM-303 질문 줄 누르기 — `?detail=question:<id>` (`RecordSide.tsx:539`) ⟦질문 → ?detail=question⟧
- [ ] HM-304 오른쪽 열 "질문 추가" — "질문 추가" 창 (`RecordSide.tsx:377`)
- [ ] HM-305 형광펜 줄 — 종류 이름·칠한 글, 누르면 메모 칸에서 그 자리를 골라 보여 줌(새 형광펜 안 만듦) (`RecordSide.tsx:389`, `MeetingsPage.tsx:1825`)
- [ ] HM-306 "준비한 것" — 목표("보여 줄 결과를 적지 않았어요.")·"가져간 할 일 {tasks}개 · 보여 준 글·자료 {docs}개 · 물어본 질문 {questions}개" + "준비 내용 보기"(준비 구획으로) (`RecordSide.tsx:409`, `RecordSide.tsx:425`)

## 정한 것·여쭤볼 것 (`?tab=questions` · `pages/student/MeetingsPage.tsx`)
- [~] HM-307 "정한 것 · {count}" + "결정 추가" — "결정 사항 추가" 창 (`MeetingsPage.tsx:1845`) ⟦버튼 확인⟧
- [ ] HM-308 결정 줄 — 내용·출처(직접/AI 등)·"이유: {reason}"·"이전 결정: {text}"·"이후 바뀜: {text}", 바뀐 결정은 흐리게 (`MeetingsPage.tsx:1855`)
- [ ] HM-309 결정 "편집" — "결정 사항 편집" 창(내용·이유·바꾸는 이전 결정 채움) (`MeetingsPage.tsx:1887`)
- [x] HM-310 결정 "할 일에 추가" — "할 일에 추가" 창 (`MeetingsPage.tsx:1894`) ⟦"할 일에 추가" 창⟧
- [ ] HM-311 결정 빈 상태 "기록한 결정 사항이 없어요" (`MeetingsPage.tsx:1904`)
- [ ] HM-312 "여쭤볼 것 · 미해결 {open} / 전체 {total}" + "질문 추가" (`MeetingsPage.tsx:1913`, `MeetingsPage.tsx:1926`)
- [x] HM-313 질문 상태 버튼 "질문 해결로 표시"/"질문 다시 열기" — 저장, 실패 시 "질문 상태를 바꾸지 못했어요. 다시 시도해 주세요." 새로고침 확인 (`MeetingsPage.tsx:1941`, `MeetingsPage.tsx:1197`) ⟦"질문 다시 열기"→"질문 해결로 표시", 28×28⟧
- [x] HM-314 질문 "다른 미팅 준비에 추가 →" — 열린 질문에만, 창 열기 (`MeetingsPage.tsx:1968`)
- [ ] HM-315 질문 빈 상태 "아직 질문이 없어요" (`MeetingsPage.tsx:1985`)
- [ ] HM-316 항목 추가 창 제목 "피드백 직접 추가"/"결정 사항 추가"/"결정 사항 편집"/"질문 추가", 설명 "메모에서 고른 문장을 채워 뒀어요. 확인하고 저장하세요."/"내용을 적고 저장하세요." — 메모에서 글을 고른 채 열면 그 글로 채움 (`MeetingsPage.tsx:2257`, `MeetingsPage.tsx:1111`)
- [ ] HM-317 피드백 "제목" + "내용 *" — 비우면 "제목과 피드백 내용을 입력해 주세요." (`MeetingsPage.tsx:2285`, `MeetingsPage.tsx:1137`)
- [ ] HM-318 결정·질문 "내용 *" — 비우면 "내용을 입력해 주세요." (`MeetingsPage.tsx:2296`)
- [ ] HM-319 결정 "이유" — 글자 수 제한, 자리 표시 "왜 이렇게 정했는지 한두 문장으로 적어요." (`MeetingsPage.tsx:2307`)
- [ ] HM-320 결정 "바꾸는 이전 결정" 선택 "없음"/이전 결정 — 바꿀 수 있는 결정이 있을 때만 (`MeetingsPage.tsx:2318`)
- [ ] HM-321 항목 "저장" — 피드백·결정은 저장, 질문은 이 미팅 준비 질문에도 넣어 저장, "저장했어요". 메모에서 왔으면 기록 공개 범위, 전사에서 왔으면 나만 보기, "직접 작성한 항목으로 저장돼요." 새로고침 확인 (`MeetingsPage.tsx:1135`, `MeetingsPage.tsx:2352`)
- [x] HM-322 "할 일에 추가" 창 "할 일 이름" — 결정 첫 줄 80자로 채움, 비우면 칸 아래 "할 일 이름을 적어 주세요."와 초점 (`MeetingsPage.tsx:2371`, `MeetingsPage.tsx:1023`) ⟦결정 문장으로 채움⟧
- [x] HM-323 "할 일에 추가" 저장 — 설명에 "{meeting} 결정 사항: {text}", "할 일을 추가했어요" + "열기"(→ 할 일). 새로고침 확인 (`MeetingsPage.tsx:1020`, `MeetingsPage.tsx:2387`) ⟦"할 일을 추가했어요"+열기⟧
- [x] HM-324 "다른 미팅 준비에 추가" 창 "추가할 미팅" 선택 — 이 미팅·취소 미팅 제외, 고르지 않으면 "미팅을 선택해 주세요." (`MeetingsPage.tsx:2428`, `MeetingsPage.tsx:2413`) ⟦이 미팅 제외 목록⟧
- [x] HM-325 "다른 미팅 준비에 추가" "추가" — 같은 질문을 그 미팅 준비에 넣어 저장, "선택한 미팅 준비에 질문을 추가했어요" 새로고침 확인 (`MeetingsPage.tsx:2406`) ⟦"선택한 미팅 준비에 질문을 추가했어요"⟧
- [ ] HM-326 각 창의 "취소"·X·Esc·바깥 클릭 — 입력이 있으면 "저장하지 않고 닫을까요?" 확인, 저장 중엔 닫기 막힘·"저장 중" 표시 (`shared.tsx:168`)

## 미팅 정보 편집 창 (`MeetingsPage.tsx`)
- [ ] HM-327 "미팅 정보 편집" — "미팅 이름"(비우면 "미팅 이름을 입력해 주세요.")·"날짜"·"시각"(날짜 없으면 꺼짐) (`MeetingsPage.tsx:2181`, `MeetingsPage.tsx:2206`)
- [ ] HM-328 "미팅 상태" 선택 — 준비 중/기록 완료/취소 등 (`MeetingsPage.tsx:2229`)
- [ ] HM-329 정보 "저장" — "미팅 정보를 저장했어요", 날짜를 지우면 시각도 지워짐, 할 일 기한은 안 바뀜. 새로고침 확인 (`MeetingsPage.tsx:2187`)

## 시간 조율 만들기 창 (어느 화면에서든 `?new=poll` · `components/meetings/PollCreate.tsx`)
- [ ] HM-330 `?new=poll`(및 `title=`)로 "미팅 시간 조율" 창이 열리고 주소에서 new·title이 지워짐 (`PollCreate.tsx:49`)
- [ ] HM-331 "미팅 제목" — 비우면 칸 아래 오류 (`PollCreate.tsx:153`)
- [ ] HM-332 "참석자 이메일"(쉼표로 구분해 입력) — 형식·개수(최대 20) 오류 칸 아래 (`PollCreate.tsx:171`)
- [ ] HM-333 "기준 시간대: {timeZone}" 표시 (`PollCreate.tsx:193`)
- [ ] HM-334 "후보 {n} 시작"/"후보 {n} 종료" 날짜·시각 — 잘못되면 후보별 오류 (`PollCreate.tsx:200`, `PollCreate.tsx:222`)
- [ ] HM-335 "후보 제거" — 후보가 2개 이상일 때 (`PollCreate.tsx:248`)
- [ ] HM-336 "후보 추가" — 상한에서 꺼지고 "후보 시간은 {count}개까지 넣을 수 있어요." (`PollCreate.tsx:266`)
- [ ] HM-337 "응답 요청 보내기" — "보내는 중", 서버에 조율 생성 후 `/schedule/<id>`로 이동, 실패 문구 표시 (`PollCreate.tsx:294`, `PollCreate.tsx:121`)
- [ ] HM-338 "취소"·Esc — 보내는 중엔 닫히지 않음 (`PollCreate.tsx:286`)

## 시간 조율 화면 (`/schedule/:pollId` · `pages/PlanningPage.tsx` PollPage)
- [ ] HM-339 조율을 열 수 없음 — "시간 조율을 열 수 없어요"/"초대받은 계정으로 로그인했는지 확인해 주세요." + "내 연구로 이동" (`PlanningPage.tsx:940`)
- [ ] HM-340 "돌아가기" — 연구 구성원이면 `/meetings?type=poll`, 아니면 `/r` (`PlanningPage.tsx:986`)
- [ ] HM-341 머리 설명 "가능한 시간을 모두 선택해 주세요."/"미팅 시간이 확정됐어요."/"시간 조율이 취소됐어요." + 배지 "조율 중"/"확정"/"취소" (`PlanningPage.tsx:996`)
- [ ] HM-342 "링크 복사" — 확정 권한자·조율 중일 때, "링크를 복사했어요."/"링크를 복사하지 못했어요." (`PlanningPage.tsx:1011`)
- [ ] HM-343 참여자가 아님 — "참석자로 초대된 사람만 가능한 시간을 고를 수 있어요." 그리고 선택 칸 꺼짐 (`PlanningPage.tsx:958`)
- [ ] HM-344 가능 시간 격자 칸 누르기 — 내 선택 켜고 끄기(저장 전), "{count}/{total}명 가능", 확정된 칸 표시 (`AvailabilityGrid.tsx:50`, `PlanningPage.tsx:1029`)
- [ ] HM-345 후보별 체크박스 — 격자와 같은 선택을 바꿈 (`PlanningPage.tsx:1047`)
- [ ] HM-346 후보별 참여자 응답 배지 "{name} · 가능", "확정된 시간" (`PlanningPage.tsx:1082`)
- [ ] HM-347 "이 시간으로 확정" — 확정 권한자만, 저장 "미팅 시간을 확정했어요" (`PlanningPage.tsx:1104`)
- [ ] HM-348 "시간 조율 취소" — 확정 권한자만, "시간 조율을 취소했어요" (`PlanningPage.tsx:1119`)
- [ ] HM-349 "가능한 시간 저장" — 참여자만, "가능한 시간을 저장했어요". 두 번 눌러도 한 번만 보냄. 새로고침 확인 (`PlanningPage.tsx:1128`, `PlanningPage.tsx:962`)
- [ ] HM-350 "확정한 미팅 열기" — 확정되어 미팅이 생겼을 때 (`PlanningPage.tsx:1137`)
- [ ] HM-351 조율 실패 문구 표시 (`PlanningPage.tsx:1026`)

## 녹음 막대 (모든 연구 화면 아래 · `components/recording/MiniRecorder.tsx`)
- [ ] HM-352 녹음 막대 표시 — 녹음 중 다른 화면이거나 패널이 화면 밖일 때, 파형/상태 글자("녹음 중"/"일시정지"/"마이크 연결 중"/"마무리 중"/"저장 중"/"저장 전 녹음")·경과 시간·미팅 제목 (`MiniRecorder.tsx:40`)
- [ ] HM-353 막대 "일시정지"/"계속 녹음" (`MiniRecorder.tsx:78`)
- [ ] HM-354 막대 "지금 표시"(마우스 올리면 "지금 표시 (⌘/Ctrl+Shift+Enter)", 개수) (`MiniRecorder.tsx:84`)
- [ ] HM-355 막대 "녹음 마치기" (`MiniRecorder.tsx:107`)
- [ ] HM-356 막대 "미팅으로"/"저장하러 가기" — 녹음 중인 미팅의 녹음 패널로 이동 (`MiniRecorder.tsx:115`)
- [ ] HM-357 막대 경고 — "미팅으로 돌아가 녹음 상태를 확인해 주세요." (`MiniRecorder.tsx:69`)

## 결정·질문 창 (`?panel=log` · `components/log/LogPanel.tsx`)
- [ ] HM-358 "결정·질문" 창 열기(홈 바로가기·오른쪽 줄)·"결정·질문 창 닫기"(X) (`LogPanel.tsx:63`, `LogPanel.tsx:74`)
- [ ] HM-359 "결정·질문 보기" 분할 "결정"/"질문({열린 질문 수})" — 바꾸면 추가 칸 닫힘 (`LogPanel.tsx:84`)
- [ ] HM-360 "결정 추가"/"질문 추가"(+) — 지금 보기의 추가 칸 열기 (`LogPanel.tsx:64`)
- [ ] HM-361 결정 추가 칸 "결정 내용"·"이유(선택)"·"나온 기록" 선택·"바꾸는 이전 결정(선택)" (`LogPanel.tsx:246`, `LogPanel.tsx:257`, `LogPanel.tsx:268`, `LogPanel.tsx:272`)
- [ ] HM-362 결정 "저장" — 내용 비면 무반응, 기록을 안 고르면 "나온 기록을 골라 주세요.", 성공 "결정을 남겼어요." 새로고침 확인 (`LogPanel.tsx:209`, `LogPanel.tsx:178`)
- [ ] HM-363 추가 칸 "취소"·Esc (`LogPanel.tsx:181`, `LogPanel.tsx:169`)
- [ ] HM-364 결정 줄 — 누르면 항목 상세, "이유"·"이전 결정"·"이후 바뀜", 빈 상태 "아직 기록한 결정이 없어요." (`LogPanel.tsx:297`, `LogPanel.tsx:335`)
- [ ] HM-365 "보관한 결정 {count}개" 펼치기 + "복원" — 저장, 새로고침 확인 (`LogPanel.tsx:338`, `LogPanel.tsx:584`)
- [ ] HM-366 질문 추가 칸 "질문 내용"·"나온 기록(선택)" + "저장" — "질문을 남겼어요." (`LogPanel.tsx:493`, `LogPanel.tsx:379`)
- [ ] HM-367 질문 원 버튼 "{text} 해결"/"{text} 다시 열기" — 저장 (`LogPanel.tsx:432`)
- [ ] HM-368 질문 줄 누르기 — 항목 상세 (`LogPanel.tsx:445`)
- [ ] HM-369 질문 "{text} 메뉴"(⋯) → "다음 미팅에 가져가기"/"다음 미팅에 가져가요" — 다음 미팅 없으면 "다음 미팅을 먼저 잡아 주세요.", 성공 "‘{title}’에 가져가요." 새로고침 확인 (`LogPanel.tsx:457`, `LogPanel.tsx:411`)
- [ ] HM-370 "열린 질문이 없어요." 빈 상태 (`LogPanel.tsx:518`)
- [ ] HM-371 "해결한 질문 {count}개" 펼치기/접기 (`LogPanel.tsx:523`)
- [ ] HM-372 "보관한 질문 {count}개" + "복원" (`LogPanel.tsx:542`)

## 연구 흐름 머리·보기 (`/r/:researchId/flow` · `pages/PlanningPage.tsx`)
- [~] HM-373 "홈" 뒤로 링크 (`PlanningPage.tsx:179`) ⟦링크 있음⟧
- [x] HM-374 설명 "투고 {label} · 연구 단계와 주요 목표를 확인하세요." / "연구 단계와 주요 목표를 확인하세요." (`PlanningPage.tsx:181`) ⟦"투고 D-86 · 연구 단계와 주요 목표를 확인하세요."⟧
- [x] HM-375 탭 "단계·주요 목표"/"달력" — 주소 `?tab=` (`PlanningPage.tsx:209`) ⟦?tab=calendar⟧
- [ ] HM-376 예전 `?tab=schedule` 주소 — 미팅의 시간 조율 보기로 옮겨지는지 (`RmsApp.tsx:217`)
- [ ] HM-377 "단계 추가" — 단계 탭에서, 빈 "연구 단계" 창 열기(단계가 없으면 테두리 버튼) (`PlanningPage.tsx:198`)
- [ ] HM-378 "미팅 만들기" — 달력 탭에서, `/meetings?new=1` (`PlanningPage.tsx:191`)
- [x] HM-379 "로드맵 보기" 분할 "시간순"/"월별"/"관계도" — 주소 `?view=` 반영, `phase` 삭제 (`PlanningPage.tsx:225`) ⟦?view=months / ?view=diagram⟧
- [ ] HM-380 "투고일로 계획 제안받기" — AI 쓸 수 있을 때, 제안 창 열기 (`PlanningPage.tsx:257`)
- [ ] HM-381 "균등 배분 초안" — AI를 못 쓸 때(이유 문구 "이 미리보기에서는 AI를 실행할 수 없어요."/"연구 도우미가 아직 연결되지 않아 계획을 제안받을 수 없어요." 함께), 단계 없으면 꺼짐 (`PlanningPage.tsx:244`, `PlanningPage.tsx:121`)
- [!] HM-382 현재 단계 배지("현재 단계 미정")·"단계와 목표의 날짜를 바꿔도 할 일 기한은 바뀌지 않아요." (`PlanningPage.tsx:278`) ⟦머리 "연구 설계"인데 카드는 "진행 중" → HM-D09⟧
- [ ] HM-383 단계 없음 빈 상태 "아직 연구 단계가 없어요" + "기본 단계로 시작" — 기본 단계 6개 저장. 새로고침 확인, 홈 단계 줄 반영 (`PlanningPage.tsx:291`, `PlanningPage.tsx:300`)
- [ ] HM-384 오류 문구 — 저장 실패 시 화면 위 문구와 알림 (`PlanningPage.tsx:274`, `PlanningPage.tsx:159`)

## 단계 카드(시간순) (`/flow?view=cards` · `pages/PlanningPage.tsx`)
- [x] HM-385 단계 카드 — 번호·이름·상태 배지("현재 단계"/"완료"/"진행 중"/"예정")·"{date} · 할 일 {count}개" (`PlanningPage.tsx:385`) ⟦번호·이름·배지·"날짜 미정 · 할 일 0개"⟧
- [ ] HM-386 `?phase=<id>`로 들어오면 그 카드로 스크롤·초점 (`PlanningPage.tsx:146`)
- [ ] HM-387 단계 손잡이 끌어 순서 바꾸기·Alt+↑/↓ — 놓으면 저장, 실패 시 원래 순서·다시 불러오기. 위/아래 버튼은 없음. 새로고침 확인 (`PlanningPage.tsx:367`, `SortableList.tsx:55`)
- [ ] HM-388 "{title} 단계 편집"(연필) — 단계 창 열기 (`PlanningPage.tsx:416`)
- [ ] HM-389 단계 카드 안 목표 버튼 — 목표 창 열기 (`PlanningPage.tsx:440`)
- [x] HM-390 "현재 단계로 설정" — 연구에 저장, "현재 단계를 바꿨어요", 홈 칩 반영. 새로고침 확인 (`PlanningPage.tsx:452`) ⟦"현재 단계를 바꿨어요", 04로 바꿨다가 03으로 되돌림⟧

## 월별·관계도 보기 (`/flow?view=months|diagram` · `pages/planning/RoadmapTimeline.tsx`, `pages/RoadmapDiagram.tsx`)
- [~] HM-391 월별 표 — 날짜가 맞는 단계 막대, 오늘 선, 목표 표시선, 키보드로 가로 스크롤(초점 가능) (`RoadmapTimeline.tsx:148`) ⟦월별 표 렌더·"날짜를 확인할 단계" 안내 확인, 막대·키보드 스크롤은 날짜 없는 단계라 못 봄⟧
- [ ] HM-392 월별 단계 이름 버튼 — 단계 창 열기 (`RoadmapTimeline.tsx:192`)
- [ ] HM-393 월별 범례 목표 "{label} · {date}" 버튼 — 목표 창 열기 (`RoadmapTimeline.tsx:229`)
- [~] HM-394 "날짜를 확인할 단계" 버튼들 — 날짜 없는·순서 틀린 단계, 누르면 단계 창 (`PlanningPage.tsx:339`) ⟦버튼 목록 표시만⟧
- [x] HM-395 관계도 로딩 — 불러오는 동안 로딩 표시, 오류면 구획 오류 경계 (`PlanningPage.tsx:353`) ⟦관계도 노드 6개⟧
- [ ] HM-396 관계도 단계 노드 끌어 옮기기 — 놓으면 위치 저장. 새로고침 확인 (`RoadmapDiagram.tsx:148`)
- [ ] HM-397 관계도 점끼리 잇기 — 먼저 할 단계 연결 저장(자기 자신 연결 무시) (`RoadmapDiagram.tsx:149`)
- [ ] HM-398 관계도 단계 두 번 누르기 — 단계 창 열기 (`RoadmapDiagram.tsx:147`)
- [ ] HM-399 관계도 선 두 번 누르기 — 연결 삭제 저장 (`RoadmapDiagram.tsx:157`)
- [!] HM-400 관계도 "확대"/"축소"/"전체 보기" 조절 버튼, 다크 모드 색 (`RoadmapDiagram.tsx:136`, `RoadmapDiagram.tsx:165`) ⟦조절 버튼 26×26 → HM-D02⟧

## 주요 목표 (`/flow` · `pages/PlanningPage.tsx`, `pages/planning/MilestoneTimeline.tsx`)
- [x] HM-401 "목표 추가" — 빈 "주요 목표" 창 (`PlanningPage.tsx:480`)
- [x] HM-402 목표 타임라인 카드 — "{count}일 남음"/"{count}일 지남"/"오늘"/"날짜 미정", 배지 "완료"/"기한 지남"/"예정", "오늘 · {date}" 줄, 누르면 목표 창 (`MilestoneTimeline.tsx:53`) ⟦"19일 남음", 배지 "예정"⟧
- [ ] HM-403 목표 빈 상태 "아직 주요 목표가 없어요." (`PlanningPage.tsx:507`)

## 단계·목표 창 (`pages/PlanningPage.tsx`)
- [ ] HM-404 "연구 단계" 창 — "단계 이름"(필수, 200자)·"시작일"·"목표일"·"진행 상태"(예정/진행 중/완료) (`PlanningPage.tsx:688`)
- [ ] HM-405 "단계 저장" — 시작일이 목표일보다 늦으면 "시작일이 목표일보다 늦어요.", 성공 시 닫힘. 새로고침 확인 (`PlanningPage.tsx:672`, `PlanningPage.tsx:763`)
- [ ] HM-406 "단계 보관" — 기존 단계만, 보관 저장 후 목록에서 사라짐 (`PlanningPage.tsx:739`)
- [ ] HM-407 단계 창 "취소"·Esc·바깥 클릭 — 저장 중엔 닫히지 않음 (`PlanningPage.tsx:656`, `PlanningPage.tsx:756`)
- [x] HM-408 "주요 목표" 창 — "목표 이름"(필수)·"기한"·"단계"(단계 미지정/단계)·"목표 상태"(예정/완료) (`PlanningPage.tsx:802`) ⟦창 필드 확인(목표 이름·기한·단계·목표 상태, 관련 할 일·문서)⟧
- [ ] HM-409 목표 "관련 할 일"·"관련 문서" 체크박스 (`PlanningPage.tsx:853`)
- [x] HM-410 "목표 저장" — 저장 후 닫힘. 새로고침 확인 (`PlanningPage.tsx:792`, `PlanningPage.tsx:915`) ⟦저장 후 닫히고 목록에 나옴⟧
- [ ] HM-411 "목표 삭제" — 기존 목표만, 보관 저장 "목표를 삭제했어요" (`PlanningPage.tsx:890`)
- [ ] HM-412 목표 창 "취소"·Esc (`PlanningPage.tsx:908`)

## 계획 제안 창 (`pages/planning/RoadmapProposal.tsx`)
- [ ] HM-413 창 제목 "투고일로 계획 제안받기"/"균등 배분 초안 만들기"와 상황별 설명(저장 전임을 안내) (`RoadmapProposal.tsx:317`)
- [ ] HM-414 "투고일" 입력 — 오류 "투고일을 넣어 주세요."/"투고일은 내일 이후로 넣어 주세요."/"투고일은 5년 안으로 넣어 주세요."/"투고일을 다시 확인해 주세요."/"끝나지 않은 단계가 없어 나눌 단계가 없어요." (`RoadmapProposal.tsx:347`, `RoadmapProposal.tsx:136`)
- [ ] HM-415 보내는 내용 안내 — AI: "연구 도우미에 보내는 내용"(…"미팅, 피드백, 원고 내용은 보내지 않아요."), 균등: "이렇게 나눠요"·"서버나 AI에 아무것도 보내지 않아요." (`RoadmapProposal.tsx:356`, `RoadmapProposal.tsx:371`)
- [ ] HM-416 "계획 제안받기"/"초안 만들기" — "계획을 만드는 중", 균등은 남은 날이 적으면 "남은 날이 단계 수보다 적어 나눌 수 없어요. 투고일을 늦춰 주세요.", 미연결 "연구 도우미가 아직 연결되지 않아 계획을 제안받을 수 없어요." (`RoadmapProposal.tsx:407`, `RoadmapProposal.tsx:189`)
- [ ] HM-417 실행 중 "중단" — AI 실행을 멈춤, 실패 "AI 실행을 멈추지 못했어요. 잠시 뒤 다시 확인해 주세요." (`RoadmapProposal.tsx:400`, `RoadmapProposal.tsx:235`)
- [ ] HM-418 제안 미리보기 — "자동 계산 초안"/"AI 제안" 배지, "투고일 {date} 기준", 월별 미리보기 표 (`RoadmapProposal.tsx:427`)
- [ ] HM-419 제안 단계별 "단계 이름"·"시작일"·"끝나는 날" 고치기 — 오류 "시작일과 끝나는 날을 넣어 주세요."/"끝나는 날이 시작일보다 빨라요."/"시작일이 오늘보다 빨라요."/"끝나는 날이 투고일보다 늦어요."/"단계 이름을 넣어 주세요.", "기존 단계"/"새 단계", "AI가 적은 이유: {reason}" (`RoadmapProposal.tsx:464`, `RoadmapProposal.tsx:75`)
- [ ] HM-420 "제안에서 빼기" (`RoadmapProposal.tsx:512`)
- [ ] HM-421 "확인할 가정" 목록 (`RoadmapProposal.tsx:536`)
- [ ] HM-422 "투고일을 주요 목표 ‘논문 투고’로 추가" 체크박스 (`RoadmapProposal.tsx:541`)
- [ ] HM-423 "다시 제안받기"/"투고일 다시 정하기" (`RoadmapProposal.tsx:564`)
- [ ] HM-424 "이 계획 적용" — 오류가 있으면 꺼짐("적용할 단계가 없어요."/"날짜나 이름에 고칠 곳이 있어요."), 단계 저장 + 연구 투고일 저장(홈 D-Day 반영) + 체크 시 목표 추가, "계획을 적용했어요". 일부 실패 시 "계획을 모두 적용하지 못했어요…" 새로고침 확인 (`RoadmapProposal.tsx:585`, `RoadmapProposal.tsx:261`)
- [ ] HM-425 제안 창 "취소"·Esc — 적용 중엔 닫히지 않음 (`RoadmapProposal.tsx:577`, `RoadmapProposal.tsx:309`)

## 달력 (`/flow?tab=calendar` · `pages/PlanningPage.tsx`)
- [x] HM-426 달력 첫 보기 — 넓은 화면 월 보기, 휴대폰 폭은 오늘부터 31일 목록 보기 (`PlanningPage.tsx:525`) ⟦넓은 화면 월 보기⟧
- [~] HM-427 "‹"/"›" 이전·다음, "오늘", 보기 전환(월/주/일정) (`PlanningPage.tsx:542`) ⟦이전·다음·오늘·월/주/일정 버튼 확인만⟧
- [~] HM-428 일정 색 — 미팅(브랜드)·할 일 마감(주황)·단계 목표·투고일(보라)·주요 목표(초록) (`PlanningPage.tsx:563`) ⟦미팅·할 일·서면·주요 목표 일정 표시. 색은 못 봄⟧
- [ ] HM-429 미팅 일정 누르기 — 기록 화면으로 이동 (`PlanningPage.tsx:629`)
- [x] HM-430 "할 일 · {title}" 누르기 — `?tab=calendar&detail=task:<id>` 항목 상세 (`PlanningPage.tsx:598`) ⟦?tab=calendar&detail=task:<id>⟧
- [ ] HM-431 "단계 목표 · {title}" 누르기 — 단계 창 (`PlanningPage.tsx:623`)
- [x] HM-432 주요 목표 일정 누르기 — 목표 창 (`PlanningPage.tsx:627`) ⟦목표 일정 → "주요 목표" 창⟧
- [ ] HM-433 "투고·제출 목표일" 누르기 — `?tab=calendar&settings=research` 연구 설정 창 (`PlanningPage.tsx:567`)
- [ ] HM-434 빈 날짜 칸 누르기 — `/meetings?new=1&date=<날짜>` 미팅 만들기 창에 그 날짜 채움 (`PlanningPage.tsx:631`)
- [ ] HM-435 목록 보기 빈 상태 "이 기간에는 일정이 없어요. ‹ 버튼으로 지난 일정을 볼 수 있어요." (`PlanningPage.tsx:558`)
- [ ] HM-436 "날짜 미정 미팅" 줄 → 기록 화면, 없으면 "날짜 미정인 미팅이 없어요." (`PlanningPage.tsx:641`, `PlanningPage.tsx:651`)

## 주간 띠 (`/r/:researchId/tasks`에서 사용 · `components/home/WeekStrip.tsx`)
- [ ] HM-437 주간 범위 제목 "{month}월 {day}일 – {end}" + 이번 주가 아니면 "오늘" (`WeekStrip.tsx:144`, `WeekStrip.tsx:146`)
- [ ] HM-438 "지난주"/"다음 주" (`WeekStrip.tsx:151`, `WeekStrip.tsx:157`)
- [ ] HM-439 날짜 버튼 — 미팅·마감 점(최대 3개), 오늘 표시. 할 일 화면에서는 눌러 그날로 거르고 같은 날 다시 누르면 풀림 (`WeekStrip.tsx:167`)
- [ ] HM-440 날짜 일정 목록(거르기 모드 아닐 때) — 미팅·마감 링크, 없으면 "이날은 미팅도 마감도 없어요." (`WeekStrip.tsx:197`)

## 상태(빈/로딩/오류)
- [ ] HM-441 첫 로딩 — 기록을 불러오는 동안 초기 로딩 화면 (`RmsApp.tsx:135`)
- [ ] HM-442 불러오기 실패 — "기록을 불러오지 못했어요" + 다시 시도 + "인터넷 연결과 로그인한 계정을 확인해 주세요." + "다른 계정으로 로그인" (`RmsApp.tsx:136`)
- [ ] HM-443 새로 불러오기 실패 띠 — "최신 기록을 불러오지 못했어요" + "다시 불러오기"(셸 밖 화면) (`RmsApp.tsx:154`)
- [ ] HM-444 미팅·연구 흐름 화면 지연 로딩 — 화면 코드를 받는 동안 로딩 표시 (`RmsApp.tsx:74`, `RmsApp.tsx:106`)
- [ ] HM-445 홈 빈 상태 묶음 — HM-005, HM-010, HM-032, HM-040, HM-043, HM-046 확인
- [ ] HM-446 미팅 빈 상태 묶음 — HM-092, HM-096, HM-104, HM-107, HM-129, HM-160, HM-163, HM-166, HM-183, HM-297, HM-311, HM-315 확인
- [ ] HM-447 녹음 상태 묶음 — 녹음 중·일시정지·마무리 중·저장 중·검토·다른 미팅 녹음 중(HM-212~HM-247) 각각 화면 확인
- [ ] HM-448 미리보기 모드 — 메모 저장 표시 "이 브라우저에 저장됨", AI 정리·계획 제안이 꺼지고 이유 표시 (`MeetingsPage.tsx:1580`, `OrganizeParts.tsx:77`, `PlanningPage.tsx:123`)
- [ ] HM-449 보관한 연구 — 홈 주 행동·할 일 추가·알림 할 일 추가가 꺼지고 "보관한 연구예요. 복원하면 고칠 수 있어요." (`HomePage.tsx:320`, `HomePage.tsx:825`)
- [ ] HM-450 연구 흐름 빈 상태 묶음 — HM-383, HM-403, HM-435, HM-436 확인

## 단축키·제스처
- [ ] HM-451 J / K — 홈 목록·미팅 기록 목록에 초점이 있을 때 다음/이전 줄로 이동(한글 자판에서도 같은 자리 키), 입력 칸 안에서는 무시 (`list-keys.ts`, `HomePage.tsx:732`, `RecordList.tsx:200`)
- [ ] HM-452 X — 목록 줄에서 그 줄 할 일 체크(완료) (`list-keys.ts`, `HomePage.tsx:732`)
- [ ] HM-453 Enter — 목록 줄 열기(링크 기본 동작)
- [ ] HM-454 ⌘/Ctrl+Shift+Enter — 녹음 중·일시정지 중 "지금 표시"(메모 칸 안에서도 동작) (`RecordingProvider.tsx:194`)
- [ ] HM-455 H — 받아쓴 글에서 글을 고른 상태에서 형광펜 칠하기/지우기 (`SavedTranscript.tsx:162`, `SavedTranscript.tsx:416`)
- [ ] HM-456 ↑/↓, Shift+↑/↓, Enter, Esc — 받아쓴 글 읽기 칸에서 문장 고르기·범위 넓히기·선택 막대 열기(첫 버튼에 초점)·고르기 취소 (`SavedTranscript.tsx:479`)
- [ ] HM-457 Esc — 선택 막대 닫기(메모·받아쓴 글), 막대 안 Esc는 글로 초점 복귀 (`SelectionPopover.tsx:170`, `SelectionPopover.tsx:241`, `SelectionPopover.tsx:379`)
- [ ] HM-458 Enter/Esc — 기록 제목 고치기 저장/취소 (`RecordHeader.tsx:389`)
- [ ] HM-459 Enter/Esc — 빠른 할 일 입력 저장/닫기(한글 조합 Enter 무시) (`TaskRow.tsx:292`)
- [ ] HM-460 Enter — 준비 편집의 새 할 일·새 질문 칸에서 추가(폼 제출 안 됨, 조합 Enter 무시) (`MeetingsPage.tsx:2068`, `MeetingsPage.tsx:2150`)
- [ ] HM-461 Esc — 결정·질문 창 추가 칸 닫기 (`LogPanel.tsx:169`)
- [ ] HM-462 Esc / Tab / Shift+Tab — 화면 안내 닫기·카드 안 초점 가두기 (`HomeTour.tsx:134`)
- [ ] HM-463 Esc — 기록 목록 팝오버 닫기(목록 버튼으로 초점 복귀) (`RecordListToggle.tsx:20`)
- [ ] HM-464 Alt+↑/↓ — 정렬 목록(준비 할 일·물어볼 질문·연구 단계) 줄 옮기기, 바로 저장 (`SortableList.tsx:55`)
- [ ] HM-465 끌어서 순서 바꾸기 — 정렬 목록 손잡이를 끌어 놓기(HM-158, HM-165, HM-387)
- [ ] HM-466 ←/→, PageUp/PageDown, Home/End — 주간 띠 날짜 이동(하루/한 주/주 처음·끝) (`WeekStrip.tsx:75`, `WeekStrip.tsx:133`)
- [ ] HM-467 오른쪽 클릭·길게 누르기 — 미팅 줄·할 일 줄 메뉴 (HM-029, HM-083)
- [ ] HM-468 스와이프(767px 이하) — 할 일 줄 오른쪽=완료, 왼쪽=내일로 미루기, 끈 직후 클릭은 열기로 이어지지 않음 (`RowActions.tsx:146`)
- [ ] HM-469 파일 끌어 놓기 — 미팅 화면(TXT·MD → 서면 피드백), 준비 편집 PDF 칸 (HM-098, HM-173)
- [ ] HM-470 관계도 끌기·잇기·두 번 누르기 (HM-396~HM-399)
- [ ] HM-471 마우스 올리기 — 오른쪽 열 피드백·결정·질문·할 일 줄에 올리면 메모 원문 위치 강조, 미팅 줄 ⋯ 메뉴 표시 (`RecordSide.tsx:221`, `RecordList.tsx:423`)

## 이 묶음에서 다룬 .tsx 파일
apps/home-preview/src/pages/HomePage.tsx
apps/home-preview/src/pages/PlanningPage.tsx
apps/home-preview/src/pages/RoadmapDiagram.tsx
apps/home-preview/src/pages/planning/MilestoneTimeline.tsx
apps/home-preview/src/pages/planning/RoadmapProposal.tsx
apps/home-preview/src/pages/planning/RoadmapTimeline.tsx
apps/home-preview/src/pages/student/MeetingsPage.tsx
apps/home-preview/src/pages/student/QuickPdfUpload.tsx
apps/home-preview/src/components/home/HomeTour.tsx
apps/home-preview/src/components/home/StartChecklist.tsx
apps/home-preview/src/components/home/SubmissionCountdown.tsx
apps/home-preview/src/components/home/WeekStrip.tsx
apps/home-preview/src/components/meeting/AvailabilityGrid.tsx
apps/home-preview/src/components/meeting/SortableList.tsx
apps/home-preview/src/components/meetings/NextMeetingPreview.tsx
apps/home-preview/src/components/meetings/OrganizeParts.tsx
apps/home-preview/src/components/meetings/PollCreate.tsx
apps/home-preview/src/components/meetings/RecordHeader.tsx
apps/home-preview/src/components/meetings/RecordList.tsx
apps/home-preview/src/components/meetings/RecordListToggle.tsx
apps/home-preview/src/components/meetings/RecordSide.tsx
apps/home-preview/src/components/meetings/ResultsSection.tsx
apps/home-preview/src/components/meetings/WrittenFeedbackDialog.tsx
apps/home-preview/src/components/recording/LiveWaveform.tsx
apps/home-preview/src/components/recording/MiniRecorder.tsx
apps/home-preview/src/components/recording/RecordingAlert.tsx
apps/home-preview/src/components/recording/RecordingAudioPlayer.tsx
apps/home-preview/src/components/recording/RecordingProvider.tsx
apps/home-preview/src/components/recording/SelectionPopover.tsx
apps/home-preview/src/components/recording/SourceAudioClip.tsx
apps/home-preview/src/components/recording/SyncedTranscript.tsx
apps/home-preview/src/components/RecordingPanel.tsx
apps/home-preview/src/components/SavedTranscript.tsx
apps/home-preview/src/components/log/LogPanel.tsx
