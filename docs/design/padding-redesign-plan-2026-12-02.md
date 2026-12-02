# 패딩 재개편 계획 (2026-12-02)

패딩은 마진의 디자인 시스템이다. 이 문서는 Montage 원본 이식, 아이콘 체계, 패딩 문서 사이트 재개편, 밀린 수정 배포를 한 계획으로 묶는다. 참고 체계는 원티드 Montage, 당근 SEED, 토스 TDS다.

## 1. 확인한 사실

| 항목 | 지금 상태 | 근거 |
| --- | --- | --- |
| 폰트 | Montage 원본과 같은 Pretendard Variable | `node_modules/@montage-ui/core/dist/global.css`, `src/styles.css` |
| 토큰 값 | 원본 그대로 들어와 있음. 다크 바탕만 1~2단계 밝게 덮어씀 | `src/design/tokens.css:94-104` |
| 파운데이션 문서 | 원본 대비 일부만 보임. 타이포 19단계 중 7, 간격 18 중 4, 모서리 12 중 0, 시맨틱 색 162 중 8 | `src/design-system/pages/foundations.tsx` |
| 부품 | Button·Dialog·Input·DropdownMenu는 이미 Montage 감싸기. Badge·SegmentedControl·Tabs·Accordion·확인창·안내문·Chip은 자체 재구현 | 기준표 `padding-port-plan.md` |
| 카탈로그 전용 부품 | `src/components/ui/` 10개 파일이 앱에서 쓰이지 않음 | 같은 기준표 |
| 아이콘 | 앱은 `disarto-icons-react` 71개를 씀. Montage 아이콘(361개: line 기본, Fill 86, Thick 20, Color 12)은 설치만 되어 있음 | `src/components/icons.tsx:66`, `node_modules/@montage-ui/icon` |
| 글자 크기 | caption1(12px) 439곳, label2(13px) 297곳에 몰려 있어 Montage 본문 기준보다 작음 | CSS 집계 |
| 숫자로 적은 값 | 간격 3,261개 중 935개, 글자 크기 64개, hex 색 41개가 토큰 없이 숫자 | CSS 집계 |
| 밀린 수정 | `fix/mobile-dark-polish`에 커밋 3개(모바일·다크 결함, 옅은 토큰 대비·액션 버튼 모션·체크박스, 셸 레이아웃). 검사 통과, 아직 배포 안 됨 | `git log` |

## 2. 사용자가 정한 것

- Montage 원본을 제대로 이식하고, SEED·TDS로 빈 곳을 채워 하나로 합친다. 쓰는 부품은 최대한 많이, 안 쓰는 부품은 만들지 않는다.
- 다크 모드 바탕은 Montage 원본(#0F0F10 / #1B1C1E / #212225)으로 되돌린다.
- 대화상자·메뉴·선택 목록의 유리 재질은 유지한다.
- 화면 글자는 Montage 본문 기준으로 키운다(본문·목록 body2 15px·label1 14px, 보조 정보만 caption).
- 아이콘은 fill·line 변형을 써서 요소의 상태와 의미가 드러나게 한다.
- 패딩 소개 페이지와 문서 사이트를 SEED 수준으로 다시 짠다.
- 작업자는 Codex와 Antigravity(agy)를 함께 쓰고, Claude가 나누고 검증한다.

## 3. 추가로 정한 것 (2026-12-02 사용자 확인)

1. 로고는 A안 바람개비 틀에서 소개 영상의 `pd` 결합 심볼로 바꾼다. 규격은 `docs/design/padding-site-redesign-handoff-2026-12-02.md` 5절.
2. 소개 페이지 첫 화면에 소개 영상(`public/brand/padding-intro.webm`·`.mp4`)을 넣는다. 소리가 없으므로 일시정지 버튼만 둔다. 모바일도 SEED처럼 같은 영상을 재생한다. 동작 줄이기 설정에서는 정지 화면을 보여 준다.
3. 배포는 내부 작업(W1~W9)을 모두 마친 뒤 한 번에 한다.
4. 유리 재질을 조작 부품까지 넓힌다. 본문 면·카드·목록·입력칸·체크박스는 불투명으로 두고, 스위치 손잡이·세그먼트와 탭의 선택 렌즈·버튼 광택과 눌림·액션 버튼 물방울·모델 선택기·아코디언 펼친 머리를 유리로 만든다(iOS 26 Liquid Glass 방식, CSS 우선, SVG 굴절은 점진적 향상). 묶음 WG로 진행한다(W1 뒤, W3·W5에서 해당 부품을 넘겨받음).

## 4. 목표와 완료 기준

- 앱 화면의 같은 역할 부품은 모두 같은 Montage 부품으로 그려진다. 공용 진입점(`src/components/ui/*.tsx`) 밖에서 버튼·배지·탭을 직접 그린 곳이 남지 않는다.
- 파운데이션 문서가 Montage 원본 체계 전부를 보여 준다. 값은 `theme.css`에서 읽어 표시하고 손으로 적지 않는다.
- 아이콘은 Montage 아이콘 한 벌로 통일되고, fill·line 사용 규칙이 문서와 코드(`Icon`의 `variant`) 양쪽에 있다.
- 패딩 사이트는 첫 화면, 파운데이션, 컴포넌트, 패턴, 화면 시안, 업데이트로 나뉘고, 문서 페이지마다 같은 틀(소개 → 미리보기·코드 → 구성 → 변형·상태 → 사용 규칙 → 속성 표 → 접근성)을 쓴다.
- 360·768·1440px, 라이트·다크에서 가로 넘침 0, 콘솔 오류 0. 타입 검사, i18n 검사, 단위 테스트, e2e, 저장소 검사를 통과한다.

## 5. 작업 묶음

| 묶음 | 내용 | 고칠 범위 | 작업자 | 선행 |
| --- | --- | --- | --- | --- |
| W0 최종 배포 | 통합 브랜치 `fix/mobile-dark-polish` 전체(이미 있는 커밋 3개 포함)를 PR로 올려 배포 | 없음 | Claude | W1~W9 |
| W1 파운데이션 정렬 | 다크 바탕 원본 복귀, `Pretendard Variable` 별칭, 모서리 토큰 연결, z-index 토큰, 글자 크기 단계 재배치(본문 body2·label1로) | `src/design/*`, `src/styles.css`, `src/main.tsx`, 화면 CSS의 font-size 줄 | Codex | W0 |
| W2 표시·피드백 부품 | Badge→ContentBadge, NotificationBadge→PushBadge, Callout·ErrorNotice→SectionMessage, Chip, Skeleton, ProgressCircle | `src/components/ui/{badge,chip,notification-badge,callout,skeleton,progress-circle}.tsx`, `ds.css`, `common.tsx`, `TagChips`, `FilterMenu` | agy Neon high | W1 |
| W3 전환·목록 부품 | SegmentedControl, Tab, Accordion·Disclosure, SectionHeader·TextButton·ListCell·Stepper·Avatar | `src/components/ui/{segmented,tabs,accordion,disclosure,patterns}.tsx`, `coss/*`와 사용 화면 | Codex | W1 |
| W4 오버레이 | ConfirmDialog→Alert, Popover, Divider, Sheet·DropdownMenu 접근성 점검(유리 유지) | `dialog`, `sheet`, `dropdown-menu`, `hint`, `ConfirmDialog`, 메뉴 사용 화면 | agy Neon high | W1 |
| W5 입력·폼 | SearchField, FormControl, RadioGroup·Checkbox 직접 마크업 정리, Slider, ProgressStepIndicator | `input`, `textarea`, `date-field`, `compact-select`, 온보딩·녹음 화면 | Codex | W1 |
| W6 아이콘 체계 | `disarto-icons-react` → `@montage-ui/icon`. `Icon`에 `variant="line" | "fill"`과 `active`(켜짐이면 fill) 추가. SEED 규칙 적용(아래 6절) | `src/components/icons.tsx`와 아이콘을 쓰는 화면 | agy Hydrogen medium(치환) + Claude 검수 | W1 |
| W7 셸·내비 | 상단 알림 점→PushBadge, 모바일 머리·하단 탭→TopNavigation·BottomNavigation, 배너→SectionMessage | `src/components/shell/*`, `WorkspaceShell.tsx`, `ReviewDetailPage.tsx` | Codex | W2~W6 |
| W8 패딩 사이트 재개편 | 7절의 구조로 소개 페이지와 문서 전체를 다시 짬 | `src/design-system/**`, `public/brand/**`, `design-system.html` | agy Neon high(첫 화면·셸) + Codex(문서 페이지 생성) | W2~W6(실제 부품을 보여 주므로) |
| W9 마감 점검 | 앱·사이트 전 화면 캡처 대조, 숫자 값 남은 곳 정리, 문서·CHANGELOG | 전체(읽기), 남은 CSS | 다른 작업자 1명이 교차 검토 | W7·W8 |

- 같은 시간에 두 작업자가 같은 파일을 고치지 않게, 묶음마다 별도 작업 폴더(git worktree)와 브랜치를 쓴다.
- W2·W3·W4·W5·W6은 고치는 파일이 겹치지 않아 W1 뒤에 함께 돌린다. 처음에는 두 개만 돌려 속도와 사용량을 보고 늘린다.
- 각 묶음은 PR 하나로 올리고, 검사 통과를 확인한 뒤 병합한다.

## 6. 아이콘 사용 규칙 (SEED 규칙을 패딩에 맞춤)

| 상황 | 변형 | 예 |
| --- | --- | --- |
| 기본, 설명이 필요한 자리 | line | 목록 앞 아이콘, 상단 막대 버튼 |
| 켜짐·선택됨 | fill | 고정한 연구, 선택한 탭, 완료한 할 일 |
| 꺼짐 | line + 사선 | 알림 끔, 마이크 끔 |
| 하단 탭(모바일) | 선택 탭 fill, 나머지 line | 홈·미팅·할 일·원고·도우미 |
| 버튼·칩 안 | fill | `교수님께 보내기`, 필터 칩 |
| 16px 이하 | fill | 배지 앞 점 아이콘, 작은 상태 표시 |
| 굵은 글자 옆 / 얇은 글자 옆 | fill / line | 카드 제목 옆 / 보조 설명 옆 |
| 방향 화살표 강조 | Thick | `시작하기 →` |

- 크기 단계는 16·20·24px로 둔다. 아이콘만 있는 버튼의 누름 영역은 최소 32px, 터치 화면은 40px.
- 색은 글자색을 따르고, 의미 색(초록·빨강)은 상태 표시에만 쓴다.

## 7. 패딩 사이트 구조

### 7.1 상단 구역
시작하기 · 파운데이션 · 컴포넌트 · 패턴 · 화면 시안 · 업데이트. 맨 위에서는 평평한 막대, 스크롤하면 가운데 유리 알약(지금 방식 유지). ⌘K 찾기는 구역 필터(전체·파운데이션·컴포넌트·패턴·화면 시안)를 둔다.

### 7.2 첫 화면
1. 히어로: 패딩 심볼 그래픽(또는 3절 2번이 정해지면 소개 영상) + 한 줄 소개 + `시작하기`·`컴포넌트 보기`.
2. 부품 진열 칸(지금 bento를 실제 Montage 부품으로 교체, 칸마다 직접 눌러 볼 수 있게).
3. 원칙 3개: 조용한 본문 / 떠 있는 유리 / 의미 있는 색과 숫자. 누르면 같은 화면을 원칙 적용 전·후로 비교.
4. 파운데이션 바로가기 띠: 색·타이포·아이콘·간격·모서리·그림자·움직임 카드.
5. 바닥글: 마진 홈 링크, 업데이트, 언어.

### 7.3 파운데이션 (SEED 순서를 따르되 쓰는 것만)
개요 · 디자인 토큰 · 색(역할 / 팔레트) · 타이포그래피 · 아이콘 · 그림자·층위 · 레이아웃·그리드 · 간격 · 모서리 · 움직임 · 상태 · 문구(용어·말투: 받아쓰기 등 확정 용어 포함) · 접근성.

페이지 틀(SEED): 한두 줄 소개 → 개념 → 토큰 표(이름·값·미리보기, 눌러서 복사) → 사용 규칙(Do / Don't) → 예시 → 관련 문서 카드. 우측 목차, 하단 이전·다음.

- 타이포: 19단계 전부, 단계마다 굵기 변형, 실제 마진 문장으로 예시.
- 색: 역할(시맨틱 162)과 팔레트(원자 332)를 탭으로 나눔. 라이트·다크 나란히.
- 아이콘: 개요(변형·크기) → 사용 규칙(6절 표) → 라이브러리(361개, 검색·fill/line 전환·16/20/24 미리보기·이름 복사).

### 7.4 컴포넌트
Montage 7분류로 묶는다: 행동 · 내용 · 피드백 · 불러오기 · 이동 · 표현 · 선택과 입력.

페이지 틀(Montage + TDS + SEED): 한 줄 정의 → 미리보기·코드 탭(복사) → 구성(anatomy) → 변형·크기·상태 → 사용 규칙(Do / Don't, 위계) → 속성 표(이름·기본값·타입·설명) → 접근성(키보드·스크린리더) → 사양(슬롯별 토큰) → 쓰는 화면(마진 실제 화면 링크).

### 7.5 패턴·화면 시안
패턴: 빈 상태, 목록 행, 폼 하단 버튼 줄, 확인창, 하단 고정 행동 막대, 사이드 창. 화면 시안: 지금 5종(홈·미팅·원고·보내기·교수 응답)을 실제 부품으로 다시 그림.

### 7.6 외부 컴포넌트 확장 검토 반영 (2026-12-02)

다른 에이전트가 낸 후보 96개(`마진_패딩_컴포넌트_확장검토.md`, 사용자 내려받기 폴더)를 통합 브랜치 코드와 대조했다. 그 검토는 코드를 보지 않고 썼다고 밝히고 있고, '표에 없음·우선'으로 적은 것 중 다수가 이미 앱에 있다. 명령 팔레트(`CommandPalette.tsx`), 업로드 대기열(`UploadQueueTray`), PDF 보기, 원문 연결 피드백(`ReviewDetailPage`), 원고 비교(`CompareView`), 녹음 파형(`MiniRecorder`), 제목 바꾸기, 되돌리기, 자동저장 표시, 시작 체크리스트, 둘러보기(`lib/tour.ts`)가 그 예다.

판단 기준: 이번 일은 새 제품 기능이 아니라 디자인 시스템 재구성이다. 앱에서 **이미 쓰는데 화면마다 따로 만든 것**만 공용 부품·패턴으로 묶고 문서에 올린다. 앱에 없는 기능(언급, 찾아 바꾸기, 수정 제안 수락·거절, 마이크 점검, 음성 대화, 칸반, 달력, 동시 접속 표시, AI 작업 단계 등)은 기능을 정할 때 다룬다.

| 받아들인 것 | 근거 | 넣을 곳 |
| --- | --- | --- |
| 파일 올리기 패턴(놓는 칸 + 파일 행 + 진행 상태)을 하나로 | 올리기 UI가 5곳에 따로 있음: `ResearchAssistant`, `MaterialUploadField`, `DocsPage`, `QuickPdfUpload`, `MaterialsPanel`·`UploadQueueTray` | W10(새 묶음, W4·W5·W7m 뒤) |
| 메타 정보 목록(이름-값) 공용 부품 | `<dl>`을 5곳에서 각자 다른 클래스로 씀: `JoinPage`, `PublicPages`, `CompareView`, `WritingPage`, `SmartSuggestionCard` | W3 |
| 문서 틀에 '긴 한국어 · 좁은 폭 · 모바일' 상태 칸 | 7.4 틀에 없던 항목. 실제로 모바일 간격 결함이 사용자 화면에서 나옴 | W8 나머지 |
| 문서를 세 층으로: 컴포넌트 / 공통 패턴 / 마진 업무 패턴 | 지금 사이트의 컴포넌트·패턴·화면 시안 구역과 같은 방향. 패턴 안을 공통과 마진 업무로 나눈다 | W8 나머지 |
| 문서 틀을 성격이 다른 여섯 부품으로 먼저 검증 | 전부 만든 뒤 틀이 맞지 않으면 다시 만들어야 함. Button, Select(초성 검색), 파일 올리기, PDF 보기, 검토 의견, 도우미 입력창 | W8 나머지 첫 단계 |

| 받아들이지 않은 것 | 이유 |
| --- | --- |
| Thumbnail 제외 재검토 | 앱 목록에 썸네일 자리가 없다. 넣으면 새 기능이다 |
| '표에 없음·우선' 대부분(명령 팔레트, 업로드 큐, PDF 도구, 원문 댓글, 버전, 파형 등) | 이미 있다. 위 W8 문서에 '쓰는 화면'으로 올리면 된다 |
| AI 연구 도우미 21개, 음성 11개, 일정·칸반 | 도우미 입력·인용은 Kokonut 원본 예외 부품이고, 나머지는 앱에 없는 기능이다 |
| 다중 선택 작업 막대 공용화 | 일괄 선택이 도우미 패널 한 곳뿐이다 |

## 8. 순서

1. W1 파운데이션 정렬과 W8 앞부분(로고 교체·첫 화면 영상·문서 셸·파운데이션 문서)을 함께 시작한다. 고치는 파일이 겹치지 않는다.
2. W2~W6 병렬(처음 두 개, 이후 늘림). 묶음마다 별도 브랜치로 만들고 통합 브랜치 `fix/mobile-dark-polish`에 합친다.
3. W7 셸·내비, W8 나머지(컴포넌트 문서·화면 시안).
4. W9 마감 점검.
5. W0: 통합 브랜치 전체를 PR 하나로 올려 배포하고 운영을 확인한다.

## 9. 검증 방법

- 자동: `npx tsc -b --noEmit`, `node scripts/i18n-scan.mjs`, `npx vitest run`, `npx playwright test`(합친 뒤 한 번에), `npm run build`, `python3 scripts/check_repository.py`.
- 화면: 묶음마다 전·후 캡처(360·768·1440, 라이트·다크)와 측정값(가로 넘침, 콘솔 오류, 대비). 작업자의 캡처는 Claude가 직접 열어 확인한다.
- 운영: 배포 뒤 `margin-research.pages.dev`의 `/`, `/design-system`, 로그인 뒤 홈을 확인한다.

## 10. 위험과 대응

- 글자 크기를 키우면 줄바꿈·잘림이 생긴다 → W1에서 화면별 캡처로 확인하고, 좁은 자리는 말줄임 규칙을 둔다.
- 다크 바탕을 원본으로 되돌리면 유리 재질이 바탕과 덜 구분될 수 있다 → 유리 토큰(`--glass-*`)의 다크 값을 함께 조정한다.
- 아이콘 교체는 모양이 바뀌는 곳이 많다 → 이름 대응표를 먼저 만들고, 대응이 없는 아이콘은 목록으로 남겨 Claude가 정한다.
- 병렬 작업 충돌 → 묶음별 작업 폴더·브랜치, 파일 범위를 지시서에 못박는다.
