# 유리 재질과 움직임 (2026-12-02 사용자 결정 확장)

마진은 본문 면·큰 카드·목록 행·입력칸·원문/PDF·표를 종이처럼 불투명하고 조용하게 두고, **화면에 떠 있는 층**과 **조작 부품의 움직이는 부분·선택 표시**에 리퀴드 글라스(Liquid Glass)를 입힌다. 이 문서는 유리를 어디에 쓰고 어디에 쓰지 않는지, 토큰 값이 어디에 있는지를 적는다.

## 결정

- 2026-12-02 사용자가 Liquid Glass UI(v2.3.3, `liquidglass.onemorethink.dev`), Apple iOS 26 Liquid Glass, SEED, Montage를 참고해 **떠 있는 층 + 조작 부품의 움직이는 부분과 선택 표시**로 유리 재질을 확장하기로 했다.
- 본문 면·큰 카드·목록 행·입력칸·원문/PDF·표는 여전히 **불투명**이다.
- **원본을 도입하지 않고 CSS 우선으로 재구현했다.** WebGL2(`three` 의존)는 쓰지 않는다. CSS `backdrop-filter: blur() saturate()` + 위쪽 반사광(`specular`) + 2겹 안쪽 굴절 테두리(`rim`) + 스프링 `linear()` 곡선으로 만들고, 크로뮴 계열 SVG 변위 필터(`backdrop-filter: url(#ds-glass-refract)`)는 점진적 향상으로만 얹는다. 그래서 [외부 UI 라이브러리 도입 원칙](../../AGENTS.md)의 "원본 도입" 범위가 아니다.

## 쓰는 곳

### 1) 화면 위에 떠 있는 층 (화면당 큰 유리 면 최대 2개)

| 층 | 재질 | 부품 |
|---|---|---|
| 대화상자·확인창 | 두꺼움 | `ui/dialog.tsx`, `ConfirmDialog` |
| 메뉴·선택 목록·팝오버 | 보통 | `ui/dropdown-menu.tsx`, `experience.tsx` `Choice`, 모델 선택기 목록 |
| 글 선택 막대 | 보통 | `recording/SelectionPopover.tsx`(`.selection-toolbar`) |
| 떠 있는 버튼 묶음 | 보통 | `ui/button-group.tsx` `material="glass"` (묶음 전체 한 유리, 부풂 없음) |
| 떠 있는 면·상단 알약 | 세 단계 | `ui/glass.tsx` `GlassSurface`, 상단 탐색 알약 |

### 2) 조작 부품의 움직이는 부분과 선택 표시 (큰 유리 면 제한 개수에 세지 않음)

| 부품 | 재질·움직임 (패딩 절제 기준) | 파일 |
|---|---|---|
| 버튼 (`Button`) | 주 버튼: 불투명 브랜드 색 + 위쪽 빛(`specular`)·테두리 빛(`rim`) 광택. 보조·외곽선 버튼: 얇은 유리. 호버 부풂 1.02 이하(1.015), 누름 0.97 + 빛 퍼짐(스프링). pull·붙음 없음 | `ui/button.tsx`, `design/glass.css`, `ui/ds.css` |
| 액션 버튼 (`ActionButton`) | 오른쪽 물방울이 유리 방울로 분리·합침(대기→진행 합쳐짐→완료 1.035 부풂→실패 분리). **한 화면에 하나만** 둠 | `ui/action-button.tsx`, `ui/ds.css` |
| 버튼 묶음 (`ButtonGroup`) | 묶음 전체가 한 유리(`material="glass"`). 호버 전체 부풂 없음, 눌린 항목만 얇은 유리 렌즈 강조 | `ui/button-group.tsx`, `ui/ds.css` |
| 세그먼트 · 칩형 탭 (`SegmentedControl`, `Tabs`) | 선택 표시가 유리 렌즈로 미끄러져 이동(이동 중 부풀며 맑아짐), 렌즈 아래 글자 약한 확대(1.03, 1.04 이하). 길게 누르기 효과 없음 | `ui/segmented.tsx`, `ui/tabs.tsx`, `ui/ds.css` |
| 스위치 (`Switch`) | 손잡이가 유리 렌즈(누르는 동안 1.18×1.10 늘어남, 1.2배 이하, 놓으면 스프링 복귀 튐 0.1 이하). 켜짐 바탕은 브랜드 색 불투명 | `design/glass.css`, `SettingsPage.tsx` |
| 체크박스 (`Checkbox`) | 평소엔 Montage 원본 체크박스(유리 없음). 누를 때만 투명 덮개 유리가 잠깐 나타남(1.07배, 1.08배 이하) | `design/glass.css` |
| 슬라이더 (녹음 재생) | 잡을 때 손잡이가 넓은 유리 렌즈(26×18px)로 열림. 트랙 휨·속도 늘어남 없음 | `recording/RecordingAudioPlayer.tsx`, `design/glass.css` |
| 아코디언 · 펼치기 (`Accordion`, `Disclosure`) | 펼친 항목의 머리 줄만 얇은 유리 강조(본문 패널 불투명), 높이 변화 넘침 없음(`glide`), 화살표·기호 회전 스프링 | `ui/accordion.tsx`, `ui/disclosure.tsx`, `ui/ds.css` |
| 칩 (`Chip`) | 선택된 칩(`data-selected`)에 얇은 유리 광택과 누름 스프링 | `ui/chip.tsx`, `ui/ds.css` |
| 모델 선택기 | 유리 알약 버튼 + 열리는 유리 메뉴(WG-2 범위) | 연구 도우미 입력창 |

흐르는 빛(`Badge live`)은 한 화면에 하나만 둔다.

## 쓰지 않는 곳

본문 면, 큰 카드, 목록 행, 입력칸, 원문·PDF·녹취, 표, 체크박스의 평상시 상태.

## 값

모두 [`src/design/glass.css`](../../apps/home-preview/src/design/glass.css) 한 곳에 있고 Montage 토큰(`--semantic-*-rgb`, `--atomic-*`, `--opacity-*`)에서만 고른다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| `--glass-fill-thin` / `--glass-fill` / `--glass-fill-thick` | 배경 52 / 74 / 88% | coolNeutral-22 61 / 74 / 88% | 면 유리 3단계 |
| `--glass-blur-thin` / `--glass-blur` / `--glass-blur-thick` | 8 / 14 / 20px | 같음 | 배경 흐림 |
| `--glass-saturate` | 160% | 같음 | 뒤 색 번짐 |
| `--glass-rim` / `--glass-refract-rim` | 위 흰 빛 97% + 내부 글로우 43% + 아래 그늘 8% + 선 16% | 위 28% + 내부 12% + 아래 43% + 선 16% | 2겹 굴절 테두리 |
| `--glass-specular` | 180° 위 흰 빛 74%→22%→0→아래 16% | 22%→8%→0→8% | 평평한 바탕 위 반사광 |
| `--glass-specular-tinted` | 180° 위 흰 빛 35%→12%→0→아래 어둠 8% | 28%→8%→0→22% | 불투명 주 버튼·액션 버튼 광택 |
| `--glass-brand-solid` | `--semantic-surface-brand-primary` (#0066FF) | `--semantic-surface-brand-heavy` (#0066FF) | 주 버튼·액션 버튼 바탕(흰 글자 대비 4.83:1) |
| `--glass-rim-tinted` | 위 52% + 내부 22% + 아래 16% + 선 16% | 위 43% + 내부 16% + 아래 35% + 선 16% | 색 버튼 안쪽 테두리 빛 |
| `--glass-control-fill` / `-hover` | 배경 74% / 88% | coolNeutral-25 74% / 30 88% | 보조·외곽선 버튼, 아코디언 머리 |
| `--glass-control-blur` | 10px | 같음 | 조작 부품 얇은 유리 흐림 |
| `--glass-lens-fill` / `-active` | 흰색 88% / 52% | coolNeutral-30 88% / 40 61% | 이동·잡기 유리 렌즈 |
| `--glass-lens-blur` | 8px | 같음 | 렌즈 흐림 |
| `--glass-lens-rim` | 위 97% + 내부 52% + 아래 8% + 선 16% | 위 35% + 내부 16% + 아래 43% + 선 22% | 렌즈 가장자리 굴절 |
| `--glass-lens-magnify` | 1.03 | 같음 | 렌즈 아래 글자 확대(1.04 이하) |
| `--glass-droplet-fill` / `-rim` | 브랜드 88% + 위 61%·내부 28% | 브랜드(heavy) 88% + 위 52%·내부 22% | 액션 버튼 오른쪽 유리 물방울 |
| `--glass-hover-scale` / `--glass-press-scale` | 1.015 / 0.97 | 같음 | 버튼 호버(1.02 이하)·누름 |
| `--glass-press-bloom` | 방사형 흰 빛 43%→16%→0 | 28%→8%→0 | 버튼 누를 때 빛 퍼짐 |
| `--glass-cap-scale` | 1.07 | 같음 | 체크박스 누름 덮개(1.08 이하) |
| `--glass-switch-stretch` / `-swell-y` | 1.18 / 1.10 | 같음 | 스위치 손잡이 렌즈(1.2 이하) |

움직임 곡선(원본 스프링 → CSS `linear()`):

| 토큰 | 원본 ω/ζ | 시간 | 넘침 | 쓰는 곳 |
|---|---|---|---|---|
| `--motion-ease-slide` | 14 / 0.75 | 520ms | 2.8% | 세그먼트·탭 렌즈 이동 |
| `--motion-ease-switch` | 15 / 0.68 | 420ms | 5.5% | 스위치·슬라이더 손잡이(튐 0.1 이하) |
| `--motion-ease-spring` | 16 / 0.6 | 570ms | 9.5% | 버튼 누름·액션 완료·아코디언 화살표 |
| `--motion-ease-glide` | cubic-bezier(.645,.045,.355,1) | 450ms | 0 | 액션 물방울 합쳐짐·아코디언 높이 |

## 접근성

- `prefers-reduced-transparency: reduce`: 모든 유리 채움과 렌즈를 불투명 `--surface-raised`로 바꾸고 `blur` 0px·`saturate` 100%·반사광을 끈다.
- `prefers-reduced-motion: reduce`: 버튼 부풂·누름 확대, 스위치 손잡이 늘어남, 체크박스 덮개 확대, 렌즈 이동·확대, 액션 완료 부풂, 아코디언 화살표 회전 스프링을 모두 0초·변형 없음으로 바꾼다.
- 대비: 유리 위 글자와 주 버튼 글자 모두 WCAG AA 4.5:1 이상을 유지한다(주 버튼 라이트·다크 4.83:1, 보조 버튼·렌즈 primary 글자 12:1 이상).

## 원본과 다른 점

| 원본(Liquid Glass UI v2.3) | 패딩(마진) |
|---|---|
| 실시간 WebGL2 굴절·분산(`three` 의존) | CSS 흐림·채도·2겹 굴절 테두리·반사광 + 크로뮴 SVG 변위 점진적 향상 |
| 버튼 pull·인접 버튼 물방울 붙음 | 넣지 않음(호버 1.015 이하, 누름 0.97) |
| 스위치 손잡이 1.55배 부풂·튐 0.3 | 1.18×1.10(1.2배 이하)·튐 5.5%(0.1 이하) |
| 체크박스 항상 유리 덮개·1.18배 | 평소 Montage 원본, 누를 때만 덮개 유리(1.07배, 1.08배 이하) |
| 슬라이더 트랙 휨·속도 늘어남 | 잡을 때 손잡이 유리 렌즈만, 트랙 휨·늘어남 없음 |
| 탭·세그먼트 길게 누르기 유리 자람 | 이동 중 렌즈 부풂 + 아래 글자 1.03배 확대(1.04 이하), 길게 누르기 없음 |
| 아코디언 tiles 10% 넘침 | 펼친 머리 줄 얇은 유리, 높이 변화 넘침 없음(`glide`), 화살표만 스프링 |
| 버튼 묶음 호버 전체 부풂 | 묶음 전체 한 유리 유지, 호버 부풂 없음 |
| Badge 마키(글자가 흐름) | 빛만 흐름, 글자는 고정 |
