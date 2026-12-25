# 컴포넌트 목록 (2026-12-02)

이 디자인 시스템의 이름은 **패딩(Padding)**이다(2026-12-02 사용자 결정).

살아 있는 문서는 개발 서버의 **디자인 시스템 화면**이다.

```bash
npm --prefix apps/home-preview run dev
```

연 뒤 `http://127.0.0.1:5173/design-system.html`(포트는 실행 결과를 따름). 배포 빌드에도 들어가며(`vite.config.mjs`의 두 번째 입력), 운영 사이트에서는 소개 페이지 푸터 ‘도움말 › 디자인 시스템’으로 연다(2026-12-02).

화면 구성은 Montage 문서(montage.wanted.co.kr/docs)를 따른다: 제목 → 설명 → 대표 미리보기 → 구성 → 종류 → 크기 → 상태 → 쓰는 법(Do/Don't) → 마진에서 쓰는 곳 → 코드.

## 기초

| 이름 | 위치 | 비고 |
|---|---|---|
| Color · Typography · Spacing · Radius · Elevation | Montage 토큰 + `src/design/tokens.css` | 값을 새로 만들지 않음 |
| Material | `src/design/glass.css` | 새로. [유리 재질 규칙](glass.md) |
| Motion | `src/design/tokens.css`(기본 3단계) + `glass.css`(slide·spring·glide) | 원본 스프링을 `linear()`로 |
| Iconography | `src/components/icons.tsx` | 아이콘 이름 검색·복사, 16·20·24px 미리보기 |

## 컴포넌트

화면 연결의 파일 수는 2026-12-05에 다시 셌다(`src`에서 `design-system/`·`components/ui/`·테스트를 뺀 앱 파일 중 그 부품을 가져오는 파일 수, QA-23).

| 이름 | 파일 | 상태 | 화면 연결 |
|---|---|---|---|
| Button | `components/ui/button.tsx` | 유리 변형 `glass`·`glass-primary` 추가 | 103개 파일 |
| Action Button | `components/ui/action-button.tsx` | 새로 | 초대 링크 복사(`InviteLinkButton` → 설정·검토 요청) |
| Button Group | `components/ui/button-group.tsx` | 새로 | 시안. 글 선택 막대는 같은 재질로 CSS 적용 |
| Segmented Control | `components/ui/segmented.tsx` | 새로(Montage SegmentedControl 대체) | 6개 파일(`Segments` 쓰는 곳 18개 파일) |
| Tabs | `components/ui/tabs.tsx` | 그대로 | 7개 파일 |
| Badge | `components/ui/badge.tsx` | 새로(Montage ContentBadge 대체). 톤은 역할 이름만: `neutral`·`active`·`positive`·`cautionary`·`negative`(2026-12-05, 색 이름·보라 톤 없앰) | 7개 파일(`StatusBadge` 쓰는 곳 16개 파일) |
| Asset | `components/ui/asset.tsx` | 새로(토스 TDS Asset의 Frame·Content·Union) | 시안(목록 앞 파일·도우미 제안) |
| Glass Surface | `components/ui/glass.tsx` | 새로 | 시안(떠 있는 녹음기·답 막대) |
| Slide to Confirm | `components/SlideToConfirm.tsx` | 모양 개편(흰 원판 → 끄는 동안 유리 렌즈) | 연구 완전 삭제, 검토 공유 중지 |
| Accordion | `components/ui/accordion.tsx` | 새로(Base UI Accordion) | 시안. 공개 FAQ는 페이즈 6 작업 파일과 겹쳐 보류 |
| Dialog | `components/ui/dialog.tsx` | 면을 두꺼운 유리로 | 40개 파일 |
| Menu | `components/ui/dropdown-menu.tsx` | 면을 보통 유리로 | 17개 파일 |
| Select | `components/experience.tsx` `Choice` | 목록 면을 보통 유리로 | 24개 파일 |
| Checkbox · Switch | Montage | 평상시 그대로. 누름·손잡이 유리는 [glass.md](glass.md)가 기준 | |
| Input · Field | `components/ui/input.tsx`, `common.tsx` `Field` | 그대로 | |
| Tooltip | `components/ui/hint.tsx` | 그대로 | |
| Empty · Toast | `common.tsx` `EmptyState`, sonner | 그대로 | |
| Callout | `components/ui/callout.tsx` | 새로 | 1개 파일(`common.tsx` 안에서 감싸 씀). 적용 후보: 검토 링크 범위·만료 안내 |
| Chip · TagGroup | `components/ui/chip.tsx` | 새로 | 적용 후보: 할 일 필터·연구 키워드 |
| Skeleton · SkeletonText | `components/ui/skeleton.tsx` | 새로 | 4개 파일(자료 찾기·참고문헌). 적용 후보: 미팅 요약 불러오기 |
| Progress Circle | `components/ui/progress-circle.tsx` | 새로 | 적용 후보: 업로드·전사 진행 |
| Usage Meter · Usage Card | `components/ui/usage-meter.tsx` | 새로(Montage ProgressIndicator를 감쌈) | 설정 › 사용량의 AI 이번 주·이번 달과 저장 공간 막대(D-PRD-29). 8px 막대, 평소 브랜드 · 주의 cautionary · 다 씀 negative |
| Notification Badge | `components/ui/notification-badge.tsx` | 새로 | 적용 후보: 알림 버튼·읽지 않은 피드백 |

## 패턴

화면마다 반복되던 조각. 파일은 `components/ui/patterns.tsx`.

| 이름 | 쓰는 곳 |
|---|---|
| `Section` + `TextAction` | ‘제목 · 개수 · 모두 보기 ›’ 구역 머리 |
| `ListRow` (+ `ul.ds-list`) | 체크 · 제목/출처 · 기한 줄. 줄 사이 선 하나 |
| `Stepper` | 연구 흐름 5단계, 미팅 준비 → 미팅 → 기록 → 정리 |
| `DateTile`, `Meter` | 다음 미팅 날짜 칸, ‘2 / 3 준비’ |
| `Kbd`, `Avatar` | 단축키, 사람. 나는 마진이 색, 다른 사람은 무채색(D-DS-28). 크기 16·20·24·32·36·40·72 |

## 화면 시안 (페이즈 6)

디자인 시스템 화면의 ‘화면 시안’에서 1440 × 900으로 본다. `#/frame/<이름>`은 실제 크기 단독 보기.

| 시안 | 기준 | 핵심 |
|---|---|---|
| 홈 | HOM-01, 피그마 첫 시안 | ‘다음 미팅까지 2일’을 제목으로, 다음 미팅 한 면 안에 가져갈 것 · 지난번 말씀 |
| 미팅(진행 중) | 미팅 한 페이지, 인터뷰 장면 ① | 메모 칸 우선, 번호 7-1 자동, 떠 있는 유리 녹음기 |
| 원고 · 고칠 것 | WRT-07 | 본문 ①과 고칠 것 1을 같은 번호로, 유리 글 선택 막대 |
| 교수님께 보내기 | 보내기 한 곳, 인터뷰 장면 ② | 첫 장(지난번 말씀과 반영)이 함께 감, 결과는 버튼에서 |
| 교수님 화면 | 인터뷰 장면 ③ | 메뉴 없이 되짚기 → 바뀐 곳 → ‘네, 좋아요’ |

가상 데이터다. 실제 연결은 페이즈 6 통합 구현 계획(저장소 밖 문서 `문서_정리/margin-re-evaluation/2026-12-01_페이즈6_통합구현계획_v1/04-roadmap.md`)의 순서를 따른다.

## AI 티를 줄이는 규칙

이전 홈이 ‘AI가 만든 화면’처럼 보인 원인과 바꾼 규칙이다. 디자인 시스템 화면의 Do/Don't에 같은 예가 있다.

| 원인 | 규칙 |
|---|---|
| 줄마다 테두리 상자 + 제각각 색 아이콘 상자 + 반짝이 아이콘 | 줄과 선만. 아이콘 틀은 회색 `Asset` 하나로 통일(TDS Asset 방식), 상태는 모서리 표시로 |
| 카드 안에 카드 | 한 면을 선으로 나눔 |
| 출처·분류마다 다른 색 배지 | 출처는 회색. 색은 기한·상태 뜻에만 |
| 모든 제목이 같은 크기 | 화면에서 가장 중요한 한 줄만 크게(‘다음 미팅까지 2일’) |
| 가운데 캐릭터 + ‘아직 ~가 없어요’ 빈 화면 반복 | 이 자리에서 하는 일 + 첫 행동 하나 |
