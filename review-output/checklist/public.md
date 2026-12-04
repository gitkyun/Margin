# 공개 화면 기능 체크리스트
- 기준 커밋: 320dbfc
- 범위: `/`(로그인 전·후), `/login`, `/signup`(미리보기 모드·연결 모드·초대 링크), `/join`(연구 초대 수락), `/features`, `/guide`, `/privacy`, `/pricing`, 알 수 없는 주소의 404(공개 틀·앱 안 두 가지), 공개 머리·바닥(언어·테마·맨 위로), 소개 체험 창(IntroDemo)·받아쓰기 체험(TranscriptionDemo)·버전 비교, 플랜 자세히 보기 창, 카카오·라인 로그인 버튼, 비밀번호 강도, 첫 로그인 초대 확인(InviteGate), `public/` 정적 파일(robots.txt, sitemap.xml, _redirects, _headers, theme-bootstrap.js)과 `index.html` 메타
- 표기: ‘미리보기 모드’ = Supabase 미연결(`configured=false`), ‘연결 모드’ = Supabase 연결. 외부 로그인은 (외부 로그인, 누르기만)으로 표시하고 실제 카카오·라인 계정으로 끝까지 진행하지 않는다. 마이크는 AGENTS.md에 따라 별도 요청 없이는 켜지 않는다(누르기만 표시).

## 공개 머리(헤더) (`모든 공개 주소` · `pages/PublicPages.tsx`)
- [~] PB-001 "본문으로 이동" — Tab 첫 이동 시 나타나는 건너뛰기 링크, 누르면 `#public-main`으로 이동 (`PublicPages.tsx:155`) ⟦링크 있음(#public-main), Tab 첫 이동은 안 봄⟧
- [x] PB-002 로고 링크(접근성 이름 "마진(Margin) 홈") — `/`로 이동 (`PublicPages.tsx:170`)
- [x] PB-003 머리 스크롤 상태 — 24px 넘게 스크롤하면 떠 있는 알약 모양(`data-floating`), 맨 위로 오면 평평한 막대로 복귀 (`PublicPages.tsx:136`) ⟦800px 스크롤에서 data-floating=true⟧
- [x] PB-004 "로그인"(로그인 전에만) — `/login`으로 이동 (`PublicPages.tsx:181`)
- [x] PB-005 "시작하기" / 로그인 후 "내 연구 열기" — 로그인 전 `/signup`, 로그인 후 `/r`로 이동 (`PublicPages.tsx:185`)
- [x] PB-006 메뉴 버튼(접근성 이름 "메뉴", 모바일 너비) — 열고 닫기, `aria-expanded` 바뀜, 아이콘 menu↔close (`PublicPages.tsx:191`) ⟦390: 40×40, 열면 '주요 기능'에 포커스, Esc로 닫히고 메뉴 버튼으로 복귀⟧
- [x] PB-007 메뉴 열림 시 포커스 — 열면 첫 "주요 기능" 트리거로 포커스 이동 (`PublicPages.tsx:133`) ⟦390: 40×40, 열면 '주요 기능'에 포커스, Esc로 닫히고 메뉴 버튼으로 복귀⟧
- [x] PB-008 메뉴 열린 상태에서 Esc — 메뉴 닫히고 메뉴 버튼으로 포커스 복귀(이미 처리된 Esc는 무시) (`PublicPages.tsx:162`) ⟦390: 40×40, 열면 '주요 기능'에 포커스, Esc로 닫히고 메뉴 버튼으로 복귀⟧
- [~] PB-009 "주요 기능" 트리거 — 마우스 올리기(100ms 지연)·클릭·Enter로 기능 패널 열기, `/features`에서 현재 표시(`data-current`) (`PublicNavigation.tsx:34`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-010 패널 링크 "미팅과 기록"(녹음·전사와 피드백 정리) — `/features?view=meeting`, 모바일 메뉴 닫힘 (`PublicNavigation.tsx:43`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-011 패널 링크 "AI와 수정 방법"(내 연구 기록으로 제안받기) — `/features?view=ai` (`PublicNavigation.tsx:43`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-012 패널 링크 "작성과 버전 비교"(버전별로 바뀐 문장 비교하기) — `/features?view=writing` (`PublicNavigation.tsx:43`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-013 패널 링크 "교수 검토"(항목마다 교수님 응답 받기) — `/features?view=review` (`PublicNavigation.tsx:43`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-014 패널 아래 "기능 둘러보기" — `/features`(view 없음 → 미팅 기록 단계) (`PublicNavigation.tsx:60`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-015 "사용 안내" — `/guide`, 해당 주소에서 활성 표시 (`PublicNavigation.tsx:68`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-016 "플랜" — `/pricing`, 해당 주소에서 활성 표시 (`PublicNavigation.tsx:78`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-017 "도움말" 트리거 — 도움말 패널 열기(호버·클릭·키보드) (`PublicNavigation.tsx:90`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-018 도움말 패널 "자주 묻는 질문" — `/guide#questions`로 이동 후 질문 구역으로 스크롤 (`PublicNavigation.tsx:94`, `PublicPages.tsx:142`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-019 도움말 패널 "자료와 개인정보" — `/privacy` (`PublicNavigation.tsx:100`) ⟦링크 목적지 확인, 패널 호버·키보드는 안 봄⟧
- [~] PB-020 탐색 메뉴 키보드 — Radix NavigationMenu: Tab/화살표로 트리거·링크 이동, Esc로 패널 닫기 (`PublicNavigation.tsx:26`)
- [~] PB-021 모바일 메뉴 안 언어 선택 "한국어"/"日本語" — PB-036과 같은 동작 (`PublicNavigation.tsx:110`) ⟦일본어 화면은 검수 제외(D-OPS-04)⟧
- [x] PB-022 모바일 메뉴 안 "로그인"(로그인 전에만) — `/login`, 메뉴 닫힘 (`PublicNavigation.tsx:112`) ⟦모바일 메뉴 50px⟧
- [x] PB-023 모바일 메뉴 안 "시작하기" / "내 연구 열기" — `/signup` 또는 `/r`, 메뉴 닫힘 (`PublicNavigation.tsx:116`) ⟦모바일 메뉴 50px⟧

## 공개 바닥(푸터) (`모든 공개 주소` · `pages/PublicPages.tsx`)
- [x] PB-024 푸터 로고 링크("마진(Margin) 홈") — `/` (`PublicPages.tsx:210`)
- [x] PB-025 푸터 "시작하기" / "내 연구 열기" — `/signup` 또는 `/r` (`PublicPages.tsx:219`)
- [x] PB-026 서비스 열 "서비스 소개" — `/` (`PublicPages.tsx:227`)
- [x] PB-027 서비스 열 "주요 기능" — `/features` (`PublicPages.tsx:228`)
- [x] PB-028 서비스 열 "플랜" — `/pricing` (`PublicPages.tsx:229`)
- [~] PB-029 서비스 열 "문의" — `mailto:admin@margin.com` 메일 앱 열기(외부, 누르기만) (`PublicPages.tsx:230`) ⟦mailto 링크 확인, 메일 앱 열기는 안 함⟧
- [x] PB-030 서비스 열 "로그인" / 로그인 후 "내 연구" — `/login` 또는 `/r` (`PublicPages.tsx:231`)
- [x] PB-031 기능 열 "미팅과 기록"·"AI와 수정 방법"·"작성과 버전 비교"·"교수 검토" — 각각 `/features?view=meeting|ai|writing|review` (`PublicPages.tsx:237-240`)
- [x] PB-032 도움말 열 "사용 안내"(`/guide`)·"자주 묻는 질문"(`/guide#questions`)·"자료와 개인정보"(`/privacy`) (`PublicPages.tsx:244-246`)
- [x] PB-033 도움말 열 "패딩 디자인 시스템" — 일반 링크 `/design-system.html`(라우터 밖 별도 페이지, 빌드 입력에 포함) (`PublicPages.tsx:248`, `vite.config.mjs:11`) ⟦/design-system로 열림⟧
- [x] PB-034 도움말 열 "가입하기"(연결 모드) / "가입 과정 미리보기"(미리보기 모드) — `/signup` (`PublicPages.tsx:249`)
- [x] PB-035 저작권 줄 "© {올해} 마진"과 슬로건 "흩어진 기록을 모아, 다음 연구가 되도록" 표시 (`PublicPages.tsx:255`)
- [~] PB-036 언어 선택(그룹 이름 "화면 언어") "🇰🇷 한국어" / "🇯🇵 日本語" — 누르면 `localStorage margin-lang` 저장 후 새로고침, 고른 쪽 `aria-pressed`; 같은 언어 다시 누르면 아무 일 없음 (`LanguageMenu.tsx:17`, `lib/i18n.ts:39`) ⟦버튼·aria-pressed만, 일본어 화면 검수 제외⟧
- [x] PB-037 테마 선택(그룹 이름 "화면 테마 선택") "라이트"/"다크"/"시스템"(각 접근성 이름 "{라이트} 테마") — 테마 즉시 바뀜, 쿠키 `margin-theme` 저장, 새로고침 후 유지, 고른 쪽 `aria-pressed` (`FooterControls.tsx:46`, `lib/theme.tsx:15`) ⟦다크 선택→쿠키 margin-theme=dark, 새로고침 후 유지⟧
- [~] PB-038 테마 전환 시 소개 구름 셰이더 색 — 다크/라이트에 따라 하늘·구름 색 바뀜 (`PublicPages.tsx:316`) ⟦장식⟧
- [x] PB-039 "맨 위로"(접근성 이름 "맨 위로 이동") — 페이지 맨 위로 스크롤(동작 줄이기면 즉시), 머리 로고로 포커스 이동 (`FooterControls.tsx:58`, `FooterControls.tsx:15`) ⟦맨 위로→scrollY 0, 로고 포커스⟧
- [~] PB-040 푸터 글리프 필드(호버 전용 장식) — 포인터를 움직이면 반응, 벗어나면 원래대로, 동작 줄이기·탭 숨김 시 멈춤, 조작 불가 장식(`aria-hidden`) (`FooterGlyphField.tsx:602`) ⟦장식⟧

## 소개(랜딩) (`/` · `pages/PublicPages.tsx`)
- [x] PB-041 문서 제목 — "흩어진 기록을 모아, 다음 연구가 되도록 · 마진" (`RmsApp.tsx:348`)
- [-] PB-042 로그인 전·후 분기 — 로그인 상태면 머리·본문·푸터의 "시작하기"가 "내 연구 열기"(`/r`)로, 머리 "로그인" 숨김 (`RmsApp.tsx:391`, `PublicPages.tsx:180`) ⟦로그인 후 확인 예정⟧
- [~] PB-043 히어로 제목 "흩어진 기록을 모아, / 다음 연구가 되도록" — 처음 보일 때 흐림→선명 등장(동작 줄이기면 즉시) (`TextEffects.tsx:5`) ⟦장식⟧
- [~] PB-044 히어로 제목 호버(호버 전용 장식) — "다음 연구가 되도록" 밑줄·꼬리 효과, 글자는 항상 선택 가능 (`TextEffects.tsx:27`, `public-site.css:1442`) ⟦장식⟧
- [~] PB-045 "예시로 둘러보기" — 체험 창(`#demo`)으로 스크롤하고 그 창에 포커스 (`PublicPages.tsx:301`)
- [x] PB-046 히어로 "시작하기" / "내 연구 열기" — `/signup` 또는 `/r`; 화면에 처음 보일 때 700ms 뒤 테두리 빛이 한 바퀴만 돌고 반복하지 않음(동작 줄이기면 안 돎) (`PublicPages.tsx:305`, `StartGlow.tsx:10`) ⟦목적지 확인⟧
- [x] PB-047 구름 셰이더 배경 — WebGL 그림, 화면 밖·탭 숨김·동작 줄이기에서 멈춤, WebGL 불가 시 캔버스 숨기고 그라데이션 배경만 (`CloudShader.tsx:270`, `CloudShader.tsx:431`) ⟦목적지 확인⟧
- [x] PB-048 "바뀐 문장 옆에 고친 이유가 남아요" 구역 "원고 작성 자세히 보기" — `/features?view=writing` (`PublicPages.tsx:339`) ⟦목적지 확인⟧
- [x] PB-049 "교수님께는 검토할 것만 보여요" 구역 "교수 검토 자세히 보기" — `/features?view=review` (`PublicPages.tsx:353`) ⟦목적지 확인⟧
- [x] PB-050 "내 기록과 AI는 이렇게 다뤄요" 구역 "자료와 개인정보 보기" — `/privacy` (`PublicPages.tsx:364`) ⟦목적지 확인⟧
- [x] PB-051 자주 묻는 질문 "사용 안내 보기" — `/guide` (`PublicPages.tsx:402`) ⟦목적지 확인⟧
- [x] PB-052 자주 묻는 질문 "플랜 보기"(id `plans`) — `/pricing` (`PublicPages.tsx:403`) ⟦목적지 확인⟧
- [x] PB-053 질문 접기·펼치기 "AI 없이도 사용할 수 있나요?" — 누르기·Enter·Space로 펼침/접힘, `aria-expanded` 바뀜 (`PublicPages.tsx:100`, `ui/disclosure.tsx:48`)
- [x] PB-054 질문 접기·펼치기 "교수님께는 어디까지 보이나요?" — 답에 교수 공개 범위 + "개인 메모, AI 대화, 선택하지 않은 AI 제안은 보이지 않아요." (`PublicPages.tsx:53`)
- [!] PB-055 질문 접기·펼치기 "어떻게 가입하나요?" — 연결 모드 "초대 없이 이메일이나 카카오로 가입할 수 있어요…", 미리보기 모드 "현재는 가입 과정을 미리 볼 수 있어요." (`PublicPages.tsx:57`) ⟦PUB-06⟧
- [-] PB-056 접힌 답 찾기 — 브라우저 페이지 내 검색(Ctrl+F)으로 접힌 답이 찾아지고 펼쳐짐(`hiddenUntilFound`) (`ui/disclosure.tsx:54`) ⟦브라우저 찾기(Ctrl+F) 자동화 불가⟧
- [x] PB-057 마지막 구역 "다음 미팅을 마진에서 준비해요" "시작하기" / "내 연구 열기" — `/signup` 또는 `/r` (`PublicPages.tsx:411`)
- [~] PB-058 주소 해시 이동 — `/#faq`처럼 해시가 있으면 그 구역으로 스크롤 (`PublicPages.tsx:142`)

## 소개 체험 창 (`/` `#demo` · `components/marketing/IntroDemo.tsx`)
- [x] PB-059 창 머리 "연구 도구 사용 경험" · "연구 예시 · 저장되지 않아요" 표시 — 서버·AI 호출·저장 없음 (`IntroDemo.tsx:476`)
- [x] PB-060 단계 탭 "1 미팅 기록"·"2 수정 방법"·"3 원고 작성"·"4 교수 검토" — 누르면 해당 장면, `aria-selected`, 선택된 탭만 Tab 정지 (`IntroDemo.tsx:451`)
- [x] PB-061 단계 탭 키보드 — ←/→ 순환 이동(끝에서 처음으로), Home 첫 탭, End 마지막 탭, 이동과 동시에 장면 바뀌고 포커스 이동 (`IntroDemo.tsx:434`)
- [x] PB-062 미팅 장면 "피드백을 눌러 보세요" 피드백 버튼 "피드백 · 02:14 비교 기준을 더 분명히 해볼까요?" — 누르면 선택(`aria-pressed`), 받아쓴 글 02:14 줄 강조 (`IntroDemo.tsx:149`)
- [x] PB-063 "이 피드백의 수정 방법 보기"(피드백 고른 뒤에만) — 수정 방법 장면으로 바꾸고 2번 탭에 포커스 (`IntroDemo.tsx:179`)
- [~] PB-064 할 일 만든 뒤 미팅 장면 피드백 버튼에 "연결된 할 일 · {할 일 이름}" 표시 (`IntroDemo.tsx:160`)
- [~] PB-065 받아쓴 글 "12월 2일 미팅 · 받아쓴 글" 3줄 표시(01:52 학생, 02:14 교수, 02:41 교수) (`IntroDemo.tsx:187`, `demo-case.ts:20`)
- [~] PB-066 수정 방법 장면 출처 칩 "12월 2일 미팅 · 02:14" — 누르면 미팅 장면으로 돌아가고 1번 탭 포커스 (`IntroDemo.tsx:220`, `IntroDemo.tsx:128`)
- [x] PB-067 방법 선택 "방법 1 비교표의 기준부터 정리하기" / "방법 2 서술 구조부터 정리하기" — 누르면 `aria-checked`, 오른쪽 "방법"·"확인할 가정"·"할 일 초안" 바뀜(등장 애니메이션) (`IntroDemo.tsx:226`)
- [?] PB-068 방법 선택 키보드 — role=radio 버튼이지만 화살표 키 처리 없이 각각 Tab 정지·Enter/Space 선택인지 확인 (`IntroDemo.tsx:225`) ⟦PUB-07⟧
- [x] PB-069 "준비된 예시예요. 실제 AI 결과가 아니에요." 안내 표시 (`IntroDemo.tsx:240`)
- [x] PB-070 "이 방법으로 할 일 만들기" — 할 일 카드(이름 · "피드백 · 12월 2일 미팅 · 02:14" · "할 일")로 바뀜, 피드백도 선택 상태가 됨; 다른 방법으로 바꾸면 다시 버튼이 나와 새로 만들 수 있음 (`IntroDemo.tsx:283`, `IntroDemo.tsx:84`)
- [~] PB-071 원고 작성 장면 — "연구 계획서 · 2. 선행연구 비교", "준비된 예시예요(실제 원고를 자동으로 고친 결과가 아니에요)", 고른 방법에 맞춘 v1/v2 비교 (`IntroDemo.tsx:294`)
- [~] PB-072 원고 작성 장면 출처 칩 "12월 2일 미팅 · 02:14" — 미팅 장면으로 이동 + 1번 탭 포커스 (`IntroDemo.tsx:321`)
- [x] PB-073 교수 검토 장면 보는 사람 전환 "학생 화면" / "교수 화면" — 세그먼트(←→ 키로 이동), 카드 내용 바뀜 (`IntroDemo.tsx:335`, `ui/segmented.tsx:137`)
- [x] PB-074 교수 화면 응답 "수정 내용 확인" / "추가 수정 필요" — 누르면 `aria-checked` 표시 (`IntroDemo.tsx:363`)
- [x] PB-075 "추가 수정 필요" 고르면 "추가로 고칠 이유" 입력 칸(자리표시 "예: 세 번째 기준을 고른 이유를 한 문장 더 적어 주세요.") 나타나고 입력 유지, 저장 안 됨 (`IntroDemo.tsx:382`)
- [x] PB-076 교수 화면 숨김 안내 "교수 화면에는 보이지 않아요: 개인 메모, 받아쓴 글, AI 대화, 선택하지 않은 제안" / 학생 화면 "교수님께는 이 항목과 설명, 파일만 보여요." (`IntroDemo.tsx:407`)
- [~] PB-077 학생 화면 출처 칩 "12월 2일 미팅 · 02:14" — 미팅 장면으로 이동(이 칩만 탭 포커스 이동 없음) (`IntroDemo.tsx:398`)
- [~] PB-078 학생 화면 안내 "링크를 만든 뒤 복사해서 교수님께 직접 전달해요. 자동으로 보내지지 않아요." 표시 (`IntroDemo.tsx:402`)
- [~] PB-079 장면 간 상태 공유 — 고른 방법·할 일·응답·이유가 탭을 오가도 유지, 새로고침하면 초기화 (`IntroDemo.tsx:58`)

## 받아쓰기 체험 (`/` `#ai-work` · `components/marketing/TranscriptionDemo.tsx`)
- [~] PB-080 "미팅에서 한 말이 글로 남아요" 예시 음성 재생기(그룹 이름 "논문 지도 미팅 예시 음성") 재생/"일시정지" — `/demo/meeting-ko.mp3` 재생, 첫 재생 시 "예시에서 받아쓴 글" 열림 (`TranscriptionDemo.tsx:58`, `RecordingAudioPlayer.tsx:254`) ⟦화면 표시만, 재생은 안 함⟧
- [~] PB-081 재생 중 받아쓴 글 따라 나옴 — 00:00·00:05·00:12 줄이 재생 시각에 맞춰 차례로 표시 (`TranscriptionDemo.tsx:75`) ⟦화면 표시만, 재생은 안 함⟧
- [~] PB-082 "재생 위치" 슬라이더 — 끌기·클릭·방향키로 이동, 읽기 값 "{n}초", 받아쓴 글도 위치에 맞게 바뀜, 재생 전 이동 시 위치 기억 (`RecordingAudioPlayer.tsx:272`) ⟦화면 표시만, 재생은 안 함⟧
- [~] PB-083 재생 속도 "1x"(접근성 이름 "재생 속도 1x") — 누를 때마다 1→1.25→1.5→2→1 (`RecordingAudioPlayer.tsx:299`) ⟦화면 표시만, 재생은 안 함⟧
- [~] PB-084 시간 표시 "00:00 / 00:17" — 재생에 따라 갱신, 끝나면 0으로 (`RecordingAudioPlayer.tsx:295`) ⟦화면 표시만, 재생은 안 함⟧
- [~] PB-085 재생 실패 — "이 브라우저에서 재생할 수 없는 음성 형식이에요." 또는 "음성을 재생하지 못했어요." 와 "음성 내려받기"(파일명 margin-demo-ko.mp3) (`RecordingAudioPlayer.tsx:308`) ⟦화면 표시만, 재생은 안 함⟧
- [-] PB-086 "내 목소리로 해보기" 접기·펼치기 — 지원 브라우저: "브라우저의 음성 인식 서비스가 마이크 음성을 처리할 수 있어요. 마진에는 음성이나 글을 저장하지 않아요." / 미지원: "이 브라우저에서는 실시간 받아쓰기를 지원하지 않아요. 위의 예시를 재생해 보세요." (`TranscriptionDemo.tsx:95`) ⟦마이크(자동화로 권한 허용 불가)⟧
- [-] PB-087 "마이크 켜기"(마이크 권한, 누르기만) — 예시 음성 멈추고 "받아쓴 글" 상태 "한국어로 말해 보세요." 표시, 버튼이 "받아쓰기 멈추기"로 바뀜 (`TranscriptionDemo.tsx:103`, `TranscriptionDemo.tsx:27`) ⟦마이크(자동화로 권한 허용 불가)⟧
- [-] PB-088 "받아쓰기 멈추기" — 받아쓰기 끝남, 상태 "받아쓰기를 마쳤어요." (`TranscriptionDemo.tsx:103`) ⟦마이크(자동화로 권한 허용 불가)⟧
- [-] PB-089 받아쓰기 중 "내 목소리로 해보기"를 접으면 받아쓰기 자동 종료 (`TranscriptionDemo.tsx:95`) ⟦마이크(자동화로 권한 허용 불가)⟧
- [-] PB-090 마이크 거부·오류 — "받아쓰기를 시작하거나 이어가지 못했어요. 마이크 권한과 인터넷 연결을 확인해 주세요." (`TranscriptionDemo.tsx:82`) ⟦마이크(자동화로 권한 허용 불가)⟧
- [-] PB-091 받아쓰기 중 예시 음성 재생 — 실시간 받아쓰기 종료하고 예시 모드로 전환 (`TranscriptionDemo.tsx:38`) ⟦마이크(자동화로 권한 허용 불가)⟧

## 수정 근거·교수 검토 구역 (`/` `#evidence` `#review` · `components/marketing/IntroDemo.tsx`)
- [~] PB-092 버전 비교 손잡이(데스크톱, 접근성 이름 "이전 버전과 수정 버전 비교") — 끌기·누르기로 좌우 비교, 처음 48% 위치 (`MarketingEffects.tsx:82`, `VersionCompareSlider.tsx:115`) ⟦표시만⟧
- [~] PB-093 버전 비교 키보드 — ←/→ 5%, Home 0%, End 100%, PageUp 왼쪽 10%, PageDown 오른쪽 10%, 읽기 값 "이전 버전 n% · 수정 버전 m% 보여요" (`VersionCompareSlider.tsx:104`) ⟦표시만⟧
- [~] PB-094 "가운데 화살표를 좌우로 움직여 비교하세요." 안내(데스크톱) (`MarketingEffects.tsx:89`) ⟦표시만⟧
- [~] PB-095 모바일(767px 이하) 비교 전환 "이전 버전" / "수정 버전" — 세그먼트로 한쪽만 보여 줌, 바뀐 내용 읽어 줌(`aria-live`) (`MarketingEffects.tsx:65`) ⟦표시만⟧
- [~] PB-096 "수정 방법" 세그먼트 "비교표의 기준부터 정리하기" / "서술 구조부터 정리하기" — 비교 문단·"바꾼 이유"가 바뀌고 체험 창의 방법 선택·교수 검토 구역 "수정 설명"과 함께 바뀜 (`IntroDemo.tsx:528`) ⟦표시만⟧
- [~] PB-097 "원래 발화 · 12월 2일 미팅 · 02:14" 인용 표시 (`IntroDemo.tsx:522`) ⟦표시만⟧
- [~] PB-098 교수 검토 구역 "학생이 보내는 것"/"교수님께 보이는 것" — 고른 방법의 수정 설명, "연구계획서_v2.pdf · 4~5쪽", 응답 칩 "수정 내용 확인"·"추가 수정 필요"(누를 수 없는 표시) (`IntroDemo.tsx:542`) ⟦표시만⟧

## 기능 둘러보기 (`/features` · `pages/PublicPages.tsx`)
- [x] PB-099 문서 제목 "기능 둘러보기 · 마진" (`RmsApp.tsx:341`) ⟦기능 전환·뒤로 가기⟧
- [x] PB-100 기능 선택 버튼(그룹 "둘러볼 기능 선택") "미팅 기록"·"수정 방법"·"원고 작성"·"교수 검토" — `?view=meeting|ai|writing|review`로 바뀌고 스크롤 유지, `aria-pressed`, 제목·설명·안내·단계·주의 문구 바뀜 (`PublicPages.tsx:505`) ⟦기능 전환·뒤로 가기⟧
- [x] PB-101 브라우저 뒤로 가기 — 기능 전환 기록이 쌓여 이전 기능으로 돌아감 (`PublicPages.tsx:510`) ⟦기능 전환·뒤로 가기⟧
- [~] PB-102 잘못된 `?view=` 값 — "미팅 기록"(교수님이 하신 말을 다시 찾아요)으로 표시 (`PublicPages.tsx:491`)
- [~] PB-103 "처음이라면 사용 안내 보기" — `/guide` (`PublicPages.tsx:521`)
- [~] PB-104 미팅 기록 단계 체험(단독) — 피드백 버튼 선택 가능, "결정 사항"·"질문" 항목은 누를 수 없는 표시, "이 피드백의 수정 방법 보기" 없음 (`IntroDemo.tsx:146`, `IntroDemo.tsx:179`)
- [~] PB-105 수정 방법 단계 체험(단독) — 방법 1/2 선택, "이 방법으로 할 일 만들기", 출처 칩은 누를 수 없는 표시 (`IntroDemo.tsx:220`)
- [~] PB-106 원고 작성 단계 체험(단독) — 버전 비교 손잡이/모바일 전환, 출처 칩 누를 수 없음 (`IntroDemo.tsx:294`)
- [~] PB-107 교수 검토 단계 체험(단독) — "학생 화면"/"교수 화면", 응답 선택, 이유 입력; 학생 화면 출처 칩 누를 수 없음 (`IntroDemo.tsx:327`)
- [~] PB-108 기능을 바꾸면 체험 상태 초기화(제공자 key 교체) (`PublicPages.tsx:531`)
- [~] PB-109 하단 "연구를 만들고 미팅 기록부터 시작하세요." "시작하기" / "내 연구 열기" — `/signup` 또는 `/r` (`PublicPages.tsx:556`)

## 플랜 (`/pricing` · `pages/PublicPages.tsx`, `components/SubscriptionPlans.tsx`)
- [x] PB-110 문서 제목 "플랜 · 마진", 제목 "연구 방식에 맞는 플랜", "지금은 Free 플랜만 제공해요. Pro와 Team은 출시 예정이에요." (`PublicPages.tsx:573`)
- [x] PB-111 Free 카드 "기본 플랜" "₩0 / 월" 버튼 — 로그인 전 연결 모드 "가입하기", 미리보기 모드 "가입 과정 미리보기"(둘 다 `/signup`), 로그인 후 "내 연구 열기"(`/r`) (`SubscriptionPlans.tsx:108`) ⟦연결 모드 '가입하기'→/signup⟧
- [x] PB-112 Pro "플랜 자세히 보기" — 창 "Pro 출시 예정", 설명 "AI를 더 많이 쓰고 싶을 때", 기능 4개 목록 (`SubscriptionPlans.tsx:124`, `SubscriptionPlans.tsx:146`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-113 Team "플랜 자세히 보기" — 창 "Team 출시 예정", "연구실 단위로 관리할 때", 기능 4개 목록 (`SubscriptionPlans.tsx:124`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-114 플랜 창 "닫기" 버튼 — 창 닫힘 (`SubscriptionPlans.tsx:170`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-115 플랜 창 오른쪽 위 닫기(X, 접근성 이름 "닫기")·Esc·바깥 누르기 — 창 닫힘, 포커스가 "플랜 자세히 보기"로 돌아옴 (`ui/dialog.tsx:152`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-116 플랜 창 안 Tab 포커스 가둠 — 창 안에서만 이동 (`ui/dialog.tsx:139`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-117 결제 없음 안내 "유료 플랜은 준비 중이에요. 지금은 결제되지 않고, 이용 권한도 바뀌지 않아요." — 결제·구매 버튼이 없어야 함(AGENTS: 결제 미연결) (`SubscriptionPlans.tsx:141`) ⟦창 열기·Esc 닫기·포커스 가둠·복귀, 결제 버튼 없음⟧
- [x] PB-118 "함께 쓰려면 Team 플랜이 필요한가요?" "자주 묻는 질문 보기" — `/#faq`로 이동 후 질문 구역으로 스크롤 (`PublicPages.tsx:588`)

## 사용 안내 (`/guide` · `pages/PublicPages.tsx`)
- [x] PB-119 문서 제목 "사용 안내 · 마진", 제목 "마진 사용 안내" (`RmsApp.tsx:343`, `PublicPages.tsx:795`)
- [x] PB-120 "← 서비스 소개" — `/` (`PublicPages.tsx:791`)
- [x] PB-121 안내 3구역 "미팅 기록하기"·"수정 방법 고르기"·"교수님께 검토 요청하기" 표시 (`PublicPages.tsx:856`)
- [x] PB-122 로그인 후에만 "처음 본 안내 다시 보기" 구역 표시(로그인 전 숨김) (`PublicPages.tsx:803`) ⟦로그인 전 숨김⟧
- [-] PB-123 "서비스 소개 다시 보기" — `/r/new?intro=1`로 이동 (`GuideReplay.tsx:20`) ⟦로그인 후⟧
- [-] PB-124 "화면 안내 다시 보기" — `localStorage margin-home-tour-requested=true` 저장 후 `/r`로 이동, 다음 연구 홈에서 안내 1회 (`GuideReplay.tsx:26`, `lib/tour.ts:19`) ⟦로그인 후⟧
- [x] PB-125 질문 구역(id `questions`) "동료와 함께 쓰려면 어떻게 하나요?" 접기·펼치기 (`PublicPages.tsx:67`)
- [x] PB-126 "AI 제안을 선택하면 할 일이 끝나나요?" 접기·펼치기 (`PublicPages.tsx:73`)
- [x] PB-127 "버전은 언제 생기나요?" 접기·펼치기 (`PublicPages.tsx:79`)
- [x] PB-128 "검토 링크를 만들면 교수님께 바로 가나요?" 접기·펼치기 (`PublicPages.tsx:85`)
- [x] PB-129 "다시 고치면 이전 검토는 사라지나요?" 접기·펼치기 (`PublicPages.tsx:89`)
- [x] PB-130 하단 "시작하기" / "내 연구 열기" — `/signup` 또는 `/r` (`PublicPages.tsx:887`)

## 자료와 개인정보 (`/privacy` · `pages/PublicPages.tsx`)
- [x] PB-131 문서 제목 "자료와 개인정보 · 마진", 머리말 "마진은 수업 시연을 위해 제한적으로 공개한 서비스예요…정식 이용약관이나 개인정보 처리방침을 대신하지 않아요." (`RmsApp.tsx:344`, `PublicPages.tsx:798`)
- [x] PB-132 "← 서비스 소개" — `/` (`PublicPages.tsx:791`)
- [x] PB-133 9구역 표시 "개인 기록과 공유"·"교수님께 보이는 기록"·"AI 처리"·"웹 검색"·"녹음과 받아쓰기"·"AI 받아쓰기와 다듬기"·"라인 로그인과 이메일"·"기록 저장"·"가입"(연결/미리보기 모드별 문구) (`PublicPages.tsx:805`)
- [x] PB-134 다시 보기 구역·질문 구역 없음(로그인 후에도) (`PublicPages.tsx:803`, `PublicPages.tsx:881`)
- [x] PB-135 하단 "시작하기" / "내 연구 열기" — `/signup` 또는 `/r` (`PublicPages.tsx:887`)

## 로그인 (`/login` · `pages/AuthPages.tsx`)
- [x] PB-136 문서 제목 "로그인 · 마진", 왼쪽 "지난 기록이 그대로 있어요" (`RmsApp.tsx:355`, `AuthPages.tsx:110`)
- [x] PB-137 안내 문구 — 기본 "가입한 이메일로 로그인하세요.", `?next=/reviews/…`면 "학생이 검토 요청에 지정한 교수 계정 이메일로 로그인해 주세요." (`AuthPages.tsx:124`)
- [x] PB-138 "이메일" 입력(자리표시 name@university.ac.kr, autocomplete username) — 입력하면 칸 오류 표시 해제 (`AuthPages.tsx:156`)
- [-] PB-139 "비밀번호" 입력(current-password) — 입력하면 칸 오류 표시 해제 (`AuthPages.tsx:174`) ⟦에이전트는 비밀번호 칸에 입력하지 않음⟧
- [x] PB-140 빈 칸 제출 — 브라우저 필수 입력 안내, 서버 호출 없음 (`AuthPages.tsx:168`) ⟦빈 칸·형식 오류 브라우저 안내⟧
- [x] PB-141 잘못된 이메일 형식 — 브라우저 이메일 형식 안내 (`AuthPages.tsx:158`) ⟦빈 칸·형식 오류 브라우저 안내⟧
- [-] PB-142 "로그인" 제출(서버 호출 `signInWithPassword`) — 중 "로그인 중"·칸과 버튼 잠김, 성공하면 `next`(없으면 `/r`, 대기 중인 초대면 `/join?…`)로 이동, 앞뒤 공백 이메일 처리 (`AuthPages.tsx:72`, `AuthPages.tsx:193`) ⟦비밀번호 입력 불가(사용자 로그인으로 대신 확인)⟧
- [-] PB-143 Enter로 제출 — 비밀번호 칸에서 Enter 시 로그인 시도 (`AuthPages.tsx:144`) ⟦비밀번호 입력 불가(사용자 로그인으로 대신 확인)⟧
- [-] PB-144 틀린 이메일·비밀번호 — "이메일과 비밀번호를 확인해 주세요." 경고, 두 칸 `aria-invalid`·오류 문구 연결, 포커스가 이메일 칸으로 이동 (`AuthPages.tsx:84`, `AuthPages.tsx:103`) ⟦비밀번호 입력 불가(사용자 로그인으로 대신 확인)⟧
- [-] PB-145 네트워크 실패 — "서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." 계열 경고, 칸은 오류 표시 안 함 (`AuthPages.tsx:89`, `lib/supabase.ts:33`) ⟦비밀번호 입력 불가(사용자 로그인으로 대신 확인)⟧
- [-] PB-146 `?next=` 안전 처리 — `/r`·`/reviews`·`/schedule`·`/join` 앱 주소만 허용, 바깥 주소(`//evil.com`, `https://…`)는 `/r`로 (`lib/social-login.ts:10`) ⟦로그인 필요⟧
- [-] PB-147 이미 로그인한 상태로 `/login` — "이미 로그인되어 있어요." 와 "내 연구 열기"(next가 `/r`) 또는 "계속하기"(그 외 next) (`AuthPages.tsx:130`)
- [-] PB-148 미리보기 모드 — "이 미리보기에서는 로그인할 수 없어요." "가상 기록 보기"(`/r`) 표시, 칸·버튼 잠김, 소셜 버튼·비밀번호 안내 없음 (`AuthPages.tsx:145`)
- [-] PB-149 "카카오로 시작하기"(외부 로그인, 누르기만) — 연결 모드·로그인 전만, 위에 "또는" 구분선, 누르면 "카카오로 이동하는 중" 후 카카오로 이동, 로그인 중엔 잠김 (`AuthPages.tsx:206`, `KakaoLoginButton.tsx:47`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-150 카카오 시작 실패 — 버튼 아래 경고(예: "카카오 로그인을 아직 쓸 수 없어요. 이메일로 로그인해 주세요.") 후 버튼 다시 켜짐 (`KakaoLoginButton.tsx:56`, `lib/social-login.ts:69`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-151 "라인으로 시작하기"(외부 로그인, 누르기만) — `VITE_LINE_LOGIN=1`일 때만, 누르면 "라인으로 이동하는 중", 이메일 범위 요청 (`AuthPages.tsx:211`, `LineLoginButton.tsx:49`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-152 라인 동의 문구 "라인으로 시작하면 라인 계정의 이메일 주소를 받아…동의하는 것으로 봐요." 버튼에 설명으로 연결, 안의 "자료와 개인정보" 링크 → `/privacy` (`LineLoginButton.tsx:60`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-153 라인 시작 실패 — 버튼 아래 경고 후 다시 켜짐 (`LineLoginButton.tsx:66`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-154 소셜 로그인에서 돌아온 오류 — 주소의 error를 지우고 로그인 화면에 한 번 표시(예: "카카오 로그인을 취소했어요. 다시 시도해 주세요.", "라인 계정의 이메일을 받지 못했어요…") (`lib/social-login.ts:117`, `AuthPages.tsx:60`) ⟦외부 로그인, 누르지 않음⟧
- [-] PB-155 소셜 로그인 성공 복귀 — 주소의 토큰으로 세션 설정 후 토큰 지움, 첫 로그인 계정은 허용 목록 등록(`rms_join`) 후 화면 표시 (`RmsApp.tsx:300`, `lib/social-login.ts:176`) ⟦외부 로그인, 누르지 않음⟧
- [x] PB-156 "계정이 없나요?" "가입하기"(연결) / "가입 과정 미리보기"(미리보기) — `/signup` (`AuthPages.tsx:222`)
- [x] PB-157 "비밀번호를 잊었나요?" "admin@margin.com으로 알려 주세요" — 연결 모드에서만, `mailto:` 메일 앱 열기(외부, 누르기만); 앱 안 비밀번호 재설정 흐름은 없음 (`AuthPages.tsx:226`)
- [x] PB-158 로그인 안 된 상태로 보호 주소(`/r`, `/r/…`, `/account`, `/reviews/…`, `/schedule/…`) 접근 — `/login?next=<원래 주소>`로 이동, 로그인 후 원래 주소로 복귀 (`RmsApp.tsx:443`) ⟦/r → /login?next=%2Fr⟧

## 가입 미리보기 (`/signup`, 미리보기 모드 · `pages/PublicPages.tsx`)
- [-] PB-159 문서 제목 "가입 과정 미리보기 · 마진", 표시 "가입 과정 미리보기", "계정은 만들어지지 않아요. 입력한 정보는 서버로 보내지 않아요." (`RmsApp.tsx:353`, `PublicPages.tsx:636`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-160 왼쪽 안내 "지난 미팅에서 다음 미팅까지" + 공개 범위 문구 (`PublicPages.tsx:599`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-161 "이름" 입력(최대 40자, 자리표시 "예: 홍길동") (`PublicPages.tsx:660`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-162 "이메일" 입력(자리표시 name@university.ac.kr) — 형식 검사 (`PublicPages.tsx:671`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-163 "비밀번호" 입력(자리표시 "8자 이상 입력해 주세요.") + "실제로 쓰는 비밀번호는 입력하지 마세요." (`PublicPages.tsx:682`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-164 비밀번호 강도 막대 — 비면 숨김, 8자 미만 "8자보다 짧아요", 사용 가능 "쓸 수 있어요. 숫자나 기호를 섞으면 더 안전해요", 12자 이상 또는 3종 섞음 "안전한 비밀번호예요" (`PasswordStrength.tsx:14`, `lib/password-policy.ts:18`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-165 "어떤 목적으로 사용하나요?" "학생"(내 연구 기록과 수정 관리) / "교수"(학생의 검토 요청 확인) — 라디오, 글자 눌러도 선택, 화살표 키 이동 (`PublicPages.tsx:701`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-166 빈 칸 제출 — 브라우저 필수 입력 안내 (`PublicPages.tsx:661`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-167 8자 미만 비밀번호 제출 — "8자 이상 입력해 주세요." 경고, 다음 단계로 안 넘어감 (`PublicPages.tsx:649`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-168 "가입 미리보기 마치기" — 서버 호출 없이 완료 화면 "{이름}님, 가입 미리보기를 마쳤어요", 이메일, "선택한 이용 목적: 학생|교수", "실제 계정은 만들어지지 않았고, 인증 메일도 보내지 않았어요." (AGENTS: 실제 계정·메일 발급처럼 보이지 않아야 함) (`PublicPages.tsx:732`, `PublicPages.tsx:743`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-169 완료 화면 "발급받은 계정으로 로그인" — `/login` (`PublicPages.tsx:762`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-170 완료 화면 "입력 화면으로 돌아가기" — 입력 화면 복귀, 이름·이메일·목적은 남고 비밀번호는 비워짐 (`PublicPages.tsx:766`, `PublicPages.tsx:654`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧
- [-] PB-171 "발급받은 계정이 있나요?" "로그인" — `/login` (`PublicPages.tsx:739`) ⟦배포본은 연결 모드(미리보기 화면 없음)⟧

## 가입 (`/signup`, 연결 모드 · `pages/InvitePages.tsx`)
- [x] PB-172 문서 제목 "가입 · 마진", 제목 "마진 시작하기", "계정을 만들면 바로 쓸 수 있어요." (초대 링크로 오면 "초대받은 링크로 들어왔어요…") (`RmsApp.tsx:351`, `InvitePages.tsx:216`)
- [x] PB-173 "이름"(최대 40자)·"이메일"(+ "검토 요청을 받는 교수님은 학생이 적은 이메일로 가입해 주세요.")·"비밀번호"(강도 막대) 입력 (`InvitePages.tsx:223`)
- [-] PB-174 8자 미만 비밀번호 — "8자 이상 입력해 주세요." 경고, 서버 호출 없음 (`InvitePages.tsx:121`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-175 "가입하기" 제출(서버 호출 `auth.signUp`, 확인 메일 돌아올 주소 `/login`) — 중 "가입하는 중"·칸 잠김 (`InvitePages.tsx:117`, `InvitePages.tsx:269`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-176 가입 성공(메일 확인 필요) — "확인 메일을 보냈어요", 이메일, "메일에 있는 링크를 누른 뒤 로그인하면 바로 시작할 수 있어요.", "로그인" → `/login`; 실제 계정·메일이 발급되므로 AGENTS ‘가입은 체험만’ 조건과 맞는지 확인 (`InvitePages.tsx:155`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-177 가입 성공(바로 세션) — `/r`로 이동 (`InvitePages.tsx:144`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-178 이미 가입한 이메일 — "이미 가입한 이메일이에요. 로그인해 주세요." (`InvitePages.tsx:141`, `lib/invites.ts:28`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-179 가입 오류 문구 — 요청 과다 "지금은 확인 메일을 더 보낼 수 없어요…", 잘못된 주소 "이 주소로는 확인 메일을 보낼 수 없어요…", 비밀번호 "비밀번호가 조건에 맞지 않아요.", 네트워크 "서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.", 기타 "가입하지 못했어요. 잠시 뒤 다시 시도해 주세요." (`lib/invites.ts:27`) ⟦실제 계정 생성(누르지 않음, N-PUB-01)⟧
- [-] PB-180 "카카오로 시작하기"(외부 로그인, 누르기만) — 돌아올 주소 `/r` (`InvitePages.tsx:274`) ⟦외부 로그인⟧
- [-] PB-181 "라인으로 시작하기"(외부 로그인, 누르기만, 설정 시) + 동의 문구 (`InvitePages.tsx:279`) ⟦외부 로그인⟧
- [x] PB-182 "이미 가입했나요?" "로그인" — `/login` (`InvitePages.tsx:287`)
- [-] PB-183 초대 링크 `/signup?invite=<32자 코드>` — "초대 링크를 확인하고 있어요" / "잠시만 기다려 주세요." 후 서버 확인(`rms_check_invite`) (`InvitePages.tsx:99`, `InvitePages.tsx:175`) ⟦초대 코드 없음⟧
- [-] PB-184 만료·잘못된 초대 — "초대 링크를 확인해 주세요" "이 초대 링크는 만료됐거나 올바르지 않아요…" (`InvitePages.tsx:183`) ⟦초대 코드 없음⟧
- [-] PB-185 초대 확인 네트워크 실패 — "초대 링크를 확인하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요." (`InvitePages.tsx:188`) ⟦초대 코드 없음⟧
- [-] PB-186 "받은 초대 링크" 입력 + "초대 링크 확인" — 링크 전체·코드만 모두 허용, 잘못되면 "초대 링크를 다시 확인해 주세요.", 맞으면 `/signup?invite=…`로 다시 확인 (`InvitePages.tsx:35`, `InvitePages.tsx:196`) ⟦초대 코드 없음⟧
- [-] PB-187 "초대 링크가 없나요?" "초대 없이 가입하기" — `/signup`(주소 교체) (`InvitePages.tsx:204`) ⟦초대 코드 없음⟧
- [-] PB-188 초대 화면 "이미 가입했나요?" "로그인" — `/login` (`InvitePages.tsx:209`) ⟦초대 코드 없음⟧
- [-] PB-189 로그인 상태 + 초대 링크로 `/signup` — 가입 대신 초대 적용 단계(InviteGate) 후 `/r` (`RmsApp.tsx:396`) ⟦초대 코드 없음⟧
- [-] PB-190 로그인 상태 + 초대 없이 `/signup` — 가입 화면이 그대로 보이는지 확인(이미 로그인 안내 없음) (`RmsApp.tsx:399`) ⟦초대 코드 없음⟧

## 첫 로그인 초대 확인 (`로그인 직후` · `pages/InvitePages.tsx`)
- [-] PB-191 초대 코드가 실린 계정 첫 로그인 — "초대를 확인하고 있어요" 후 서버 호출(`rms_redeem_invite`, 성공 시 계정의 코드 지움 `updateUser`) 후 기록 화면 (`InvitePages.tsx:310`, `RmsApp.tsx:455`) ⟦초대 코드 없음⟧
- [-] PB-192 초대 확인 실패 — "초대를 확인하지 못했어요" + 오류 문구 + "새 초대 링크를 받았다면 아래에 붙여 넣어 주세요." (`InvitePages.tsx:341`) ⟦초대 코드 없음⟧
- [-] PB-193 "받은 초대 링크" + "다시 확인" — 같은 코드도 다시 서버 확인 (`InvitePages.tsx:348`) ⟦초대 코드 없음⟧
- [-] PB-194 "다른 계정으로 들어가려면" "로그아웃" — 서버 로그아웃 후 로그인 화면 (`InvitePages.tsx:356`, `RmsApp.tsx:460`) ⟦초대 코드 없음⟧

## 연구 초대 수락 (`/join?token=…` · `pages/JoinPage.tsx`)
- [-] PB-195 문서 제목 "연구 초대 · 마진"; 미리보기 모드면 `/signup`으로 이동 (`RmsApp.tsx:357`, `RmsApp.tsx:411`) ⟦초대 코드 없음⟧
- [x] PB-196 토큰 없음·잘못됨 — "초대 링크를 확인해 주세요" + "마진으로 이동"(`/r`) (`JoinPage.tsx:178`, `JoinPage.tsx:49`) ⟦잘못된 토큰 화면(HTTP 404는 PUB-04)⟧
- [-] PB-197 확인 중 — "초대를 확인하고 있어요" / "잠시만 기다려 주세요."(서버 호출 `rms_project_invite_preview`) (`JoinPage.tsx:186`) ⟦초대 토큰 없음⟧
- [-] PB-198 확인 실패 — "초대를 확인하지 못했어요" + "서버에 연결하지 못했어요…" + "다시 불러오기" 버튼(재요청) (`JoinPage.tsx:193`) ⟦초대 토큰 없음⟧
- [-] PB-199 만료 "초대가 만료됐어요" / 취소 "취소된 초대예요" / 닫힘 "지금은 수락할 수 없는 초대예요" / 다른 사람이 수락 "이미 수락한 초대예요" — 각각 "마진으로 이동" (`JoinPage.tsx:212-249`) ⟦초대 토큰 없음⟧
- [-] PB-200 로그인 전 — 제목 "연구에 초대받았어요"(지도교수면 "지도교수로 초대받았어요"), 요약(연구·초대한 사람·역할·받는 이메일), 범위 안내, 유효 기한 (`JoinPage.tsx:414`) ⟦초대 토큰 없음⟧
- [-] PB-201 "로그인하고 수락" — 초대 기억 후 `/login?next=/join?token=…`로 이동, 로그인 뒤 돌아옴 (`JoinPage.tsx:426`) ⟦초대 토큰 없음⟧
- [-] PB-202 "처음이에요. 계정 만들기" — 가입 단계로 전환 (`JoinPage.tsx:435`) ⟦초대 토큰 없음⟧
- [-] PB-203 "계정 만들고 초대 수락하기" — "이름" 입력, "이메일"은 초대 이메일로 읽기 전용("초대받은 이메일로만 수락할 수 있어요."), "비밀번호"+강도 막대 (`JoinPage.tsx:349`) ⟦초대 토큰 없음⟧
- [-] PB-204 "가입하고 계속" 제출(서버 호출 `auth.signUp`) — 중 "가입하는 중", 실패 시 가입 오류 문구(PB-179와 같음) (`JoinPage.tsx:147`, `JoinPage.tsx:400`) ⟦초대 토큰 없음⟧
- [-] PB-205 가입 후 확인 메일 — "확인 메일을 보냈어요", "메일에 있는 링크를 누른 뒤 로그인하면 초대 수락 화면으로 돌아와요.", "로그인" → `/login?next=/join…` (`JoinPage.tsx:251`) ⟦초대 토큰 없음⟧
- [-] PB-206 가입 단계 "이미 가입했나요?" "로그인" — `/login?next=/join…` (`JoinPage.tsx:405`) ⟦초대 토큰 없음⟧
- [-] PB-207 다른 이메일로 로그인된 상태 — "다른 이메일로 로그인되어 있어요" 경고 + "로그아웃하고 다시 로그인"(이 기기만 로그아웃, 초대 기억) + "지금 계정으로 마진 열기"(`/r`) (`JoinPage.tsx:287`) ⟦초대 토큰 없음⟧
- [-] PB-208 맞는 이메일로 로그인 — "초대 수락"(이미 수락이면 "연구 열기") 서버 호출(`rms_project_invite_accept`) 중 "수락하는 중", 성공 알림 후 공동연구자는 `/r/<연구>`, 지도교수는 `/r` (`JoinPage.tsx:119`, `JoinPage.tsx:327`) ⟦초대 토큰 없음⟧
- [-] PB-209 수락 실패 — 오류 문구 표시 후 초대 상태 다시 확인 (`JoinPage.tsx:138`) ⟦초대 토큰 없음⟧

## 404 (`알 수 없는 주소` · `RmsApp.tsx`)
- [x] PB-210 공개 404(예: `/abc`, `/features/x`) — 공개 틀 안 "페이지를 찾을 수 없어요" "주소가 맞는지 확인해 주세요.", 문서 제목 "페이지를 찾을 수 없어요 · 마진" (`RmsApp.tsx:425`)
- [x] PB-211 공개 404 "첫 화면으로" — `/` (`RmsApp.tsx:436`)
- [-] PB-212 앱 안 404(앱 주소 모양이지만 없는 화면, 로그인 후·미리보기) — "404" "페이지를 찾을 수 없어요" "내 연구로 이동"(`/r`) (`RmsApp.tsx:271`) ⟦로그인 후⟧
- [!] PB-213 끝 슬래시 주소(`/features/`, `/pricing/`) — 공개 화면이 아닌 404로 가는지 확인(공개 주소 비교가 정확 일치) (`RmsApp.tsx:414`) ⟦PUB-05⟧

## 메타·정적 파일
- [x] PB-214 `index.html` `<html lang="ko">`, 기본 제목 "마진 · 흩어진 기록을 모아, 다음 연구가 되도록", theme-color #0066ff, 파비콘 `/favicon.svg` (`index.html:2-13`)
- [x] PB-215 `index.html` description "마진은 논문 지도 기록을 연구별로 모아 두는 도구예요…" (`index.html:9`)
- [x] PB-216 OG 메타 — og:type website, og:locale ko_KR, og:site_name 마진, og:title·og:description, og:url `https://margin-research.pages.dev/`, og:image `/brand/mascot/01_idle.png`(파일 있음) (`index.html:14-29`)
- [x] PB-217 Twitter 메타 — summary 카드, 제목·설명·이미지 (`index.html:30-42`)
- [x] PB-218 라우트별 제목 — 화면 이동 시 `{이름} · 마진`으로 바뀌는지(SPA 공유 미리보기는 index.html 값 고정) (`RmsApp.tsx:336`)
- [x] PB-219 `robots.txt` — 모두 허용, `/r` `/account` `/reviews/` `/schedule/` 차단, Sitemap 주소 표시; `/join`·`/login`·`/signup`은 차단 안 함 확인 (`public/robots.txt`)
- [x] PB-220 `sitemap.xml` — `/`, `/features`, `/guide`, `/pricing`, `/privacy` 5개 (`public/sitemap.xml`)
- [!] PB-221 `_redirects` — `/login` `/signup` `/features` `/guide` `/pricing` `/privacy` `/r` `/r/*` `/account` `/reviews/*` `/schedule/*` → index 200; `/join`이 목록에 없으므로 배포본에서 `/join?token=…` 직접 열기 확인 (`public/_redirects`) ⟦PUB-04⟧
- [x] PB-222 `_headers` — CSP(script-src 'self', connect-src supabase), X-Frame-Options DENY, `Permissions-Policy microphone=(self)`(받아쓰기 체험 마이크 허용), Referrer-Policy (`public/_headers`)
- [x] PB-223 `theme-bootstrap.js` — 첫 화면 전 쿠키 `margin-theme`로 테마 결정, 예전 `rms-theme` 값 한 번 옮김, 깜빡임 없음 (`public/theme-bootstrap.js`) ⟦새로고침 후 다크 유지⟧
- [x] PB-224 정적 자산 — `/demo/meeting-ko.mp3`, `/brand/symbol-blue.svg`, `/brand/wordmark-blue.svg`·`wordmark-white.svg`(테마별), `/brand/margin-glyph-field.webp`, `/brand/mascot/192/*.webp` 로드 (`PublicPages.tsx:420`, `Brand.tsx:8`, `Brand.tsx:27`) ⟦mp3·마스코트·파비콘 200⟧
- [x] PB-225 `/design-system.html` 배포 확인 — 푸터 링크 대상이 빌드 결과에 포함 (`vite.config.mjs:11`)

## 상태(빈/로딩/오류)
- [-] PB-226 앱 첫 로딩 — 세션 확인 전 보호 주소는 로딩 화면(연구 홈 주소면 홈 뼈대), 공개 주소는 바로 표시 (`RmsApp.tsx:442`, `RmsApp.tsx:118`)
- [-] PB-227 로그인 상태 공개 화면 — `/`·`/features`·`/pricing`·`/guide`·`/privacy`가 세션 확인 후 "내 연구 열기"로 바뀜(확인 전 잠깐 "시작하기" 보였다 바뀌는지 확인) (`RmsApp.tsx:391`) ⟦로그인 후⟧
- [-] PB-228 로그인 처리 중 — 버튼 "로그인 중", 칸·카카오·라인 버튼 잠김 (`AuthPages.tsx:169`, `AuthPages.tsx:209`) ⟦비밀번호 입력 불가⟧
- [-] PB-229 소셜 이동 중 — "카카오로 이동하는 중" / "라인으로 이동하는 중", 버튼 잠김 (`KakaoLoginButton.tsx:54`, `LineLoginButton.tsx:56`) ⟦비밀번호 입력 불가⟧
- [-] PB-230 로그인 서버 오류(네트워크 끊김) — 오류 문구 `role="alert"`로 읽힘, 다시 시도 가능 (`AuthPages.tsx:188`) ⟦비밀번호 입력 불가⟧
- [-] PB-231 연결 모드 기록 불러오기 실패(로그인 직후) — "기록을 불러오지 못했어요" + 다시 시도 + "인터넷 연결과 로그인한 계정을 확인해 주세요." + "다른 계정으로 로그인"(로그아웃) (`RmsApp.tsx:136`) ⟦비밀번호 입력 불가⟧
- [-] PB-232 받아쓰기 체험 미지원 브라우저 — "마이크 켜기" 없음, 안내 문구만 (`TranscriptionDemo.tsx:99`) ⟦자동화로 재현 불가⟧
- [-] PB-233 구름 셰이더 WebGL 컨텍스트 잃음·복구 — 캔버스 숨김 후 복구 시 다시 그림 (`CloudShader.tsx:398`) ⟦자동화로 재현 불가⟧
- [-] PB-234 일본어 화면 — 공개 화면 문구가 사전에 따라 일본어로, 사전에 없는 문구는 한국어 그대로(빈칸·열쇠 노출 없음); 브라우저 언어가 일본어면 처음부터 일본어 (`lib/i18n.ts:18`, `lib/i18n.ts:80`) ⟦일본어 화면 검수 제외(D-OPS-04)⟧
- [-] PB-235 저장소 차단(사생활 모드) — 언어·화면 안내 요청 저장 실패해도 화면 정상 (`lib/i18n.ts:41`, `lib/tour.ts:20`) ⟦브라우저 설정 바꾸기 불가⟧
- [-] PB-236 동작 줄이기 — 제목 등장·시작 버튼 빛·셰이더·글리프·탭 전환 애니메이션 멈춤, 맨 위로 즉시 이동 (`TextEffects.tsx:12`, `IntroDemo.tsx:488`, `FooterControls.tsx:16`) ⟦브라우저 설정 바꾸기 불가⟧

## 이 묶음에서 다룬 .tsx 파일
- `apps/home-preview/src/RmsApp.tsx` (공개 분기·404·문서 제목·로그인 리디렉션; 로그인 후 라우트 표는 범위 밖)
- `apps/home-preview/src/pages/PublicPages.tsx`
- `apps/home-preview/src/pages/AuthPages.tsx` (`LoginPage`만. `ResearchSelectPage`(`/r`)는 로그인 후 화면이라 제외)
- `apps/home-preview/src/pages/InvitePages.tsx` (연결 모드 `/signup`, `InviteGate`)
- `apps/home-preview/src/pages/JoinPage.tsx` (`/join`)
- `apps/home-preview/src/components/marketing/PublicNavigation.tsx`
- `apps/home-preview/src/components/marketing/FooterControls.tsx`
- `apps/home-preview/src/components/marketing/FooterGlyphField.tsx`
- `apps/home-preview/src/components/marketing/CloudShader.tsx`
- `apps/home-preview/src/components/marketing/IntroDemo.tsx` (+ `demo-case.ts`)
- `apps/home-preview/src/components/marketing/TranscriptionDemo.tsx`
- `apps/home-preview/src/components/marketing/MarketingEffects.tsx`
- `apps/home-preview/src/components/marketing/TextEffects.tsx`
- `apps/home-preview/src/components/SubscriptionPlans.tsx`
- `apps/home-preview/src/components/brand/Brand.tsx`
- `apps/home-preview/src/components/KakaoLoginButton.tsx`
- `apps/home-preview/src/components/LineLoginButton.tsx`
- `apps/home-preview/src/components/PasswordStrength.tsx`
- `apps/home-preview/src/components/StartGlow.tsx`
- `apps/home-preview/src/components/LanguageMenu.tsx`
- `apps/home-preview/src/components/GuideReplay.tsx`
- `apps/home-preview/src/components/VersionCompareSlider.tsx`
- `apps/home-preview/src/components/recording/RecordingAudioPlayer.tsx` (받아쓰기 체험에서 쓰는 부분)
- `apps/home-preview/src/components/ui/disclosure.tsx` (FAQ)
- `apps/home-preview/src/components/ui/dialog.tsx` (플랜 창 닫기·Esc)
- `apps/home-preview/src/components/ui/segmented.tsx` (체험 세그먼트 키보드)
- `apps/home-preview/src/lib/theme.tsx`
- `apps/home-preview/src/components/experience.tsx` (읽었으나 공개 화면에서 렌더되는 부품 없음: `Segments`·`Choice` 등은 로그인 후 화면에서만 씀 → 항목 없음)
