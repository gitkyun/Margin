# 패딩(Padding) 디자인 시스템 사이트 개편 인계 문서

- 작성일: 2026-12-02
- 작업 경로(워크트리): `Margin-phase6` (브랜치: `fix/mobile-dark-polish`)
- 대상 앱: `apps/home-preview` (진입점: `apps/home-preview/design-system.html`)
- 가정: 이 문서를 받는 에이전트에는 별도 스킬이나 플러그인이 없다고 가정하고, 이 문서만으로 즉시 구현과 검증을 마칠 수 있도록 작성함.

---

## 1. 목표

1. 패딩 디자인 시스템 소개 페이지(`/design-system.html`의 홈)를 `https://seed-design.io` 수준의 인터랙션 완성도로 개편한다.
2. 디자인 시스템 로고와 파비콘을 기존 바람개비 심볼에서 인트로 영상의 **`pd` 결합 캘리퍼 심볼**로 전면 교체한다.
3. 내부 문서 페이지에 `seed-design.io` 비교 분석과 이전 검토에서 도출된 추가사항(3열 TOC 셸, `미리보기/코드` 탭, 파운데이션 전수 복원, 누락 Montage 컴포넌트 문서 10종)을 반영한다.
4. `Margin-phase6`(`fix/mobile-dark-polish`)에 이미 적용된 미머지 커밋 2건(`ef6190c`, `b963228`)과 작업 트리 11개 파일의 셸 레이아웃 수정분을 보존·통합한다.

---

## 2. 확정 결정

- **영상 자산**: 히어로 영역에 **`padding-intro.webm` / `padding-intro.mp4` 1개만** 사용한다. 두 파일은 이미 `apps/home-preview/public/brand/`에 복사 완료되어 있으며, 런타임 경로는 `/brand/padding-intro.webm`, `/brand/padding-intro.mp4`이다.
- **로고**: `PaddingMark`와 `public/brand/padding-mark.svg`를 영상 속 `pd` 대칭 결합 심볼로 교체한다. 워드마크(`PaddingWordmark`, `public/brand/padding-wordmark.svg`)는 기존 벡터를 유지한다.
- **랜딩 인터랙션 방향**: 영상은 히어로 1곳에만 두고, 나머지 섹션은 정적·인터랙티브 React/CSS 컴포넌트로 구성한다.
- **작업 범위**: 1차 범위는 **디자인 시스템 사이트(`apps/home-preview/src/design-system/**`, `public/brand/**`, `design-system.html`) 개편 + 기존 `fix/mobile-dark-polish` 수정분 유지**로 한정한다. 앱 본체 90여 개 화면의 Montage 일괄 교체는 회귀 방지를 위해 별도 후속 작업으로 분리한다.

---

## 3. 금지 사항

- `git commit`, `git push`, 브랜치 히스토리 수정 금지(사용자가 명시적으로 요청할 때만 수행).
- `apps/home-preview/src/components/kokonut/` 수정 금지(Kokonut 원본 유지 정책).
- `Margin-phase6` 작업 트리에 이미 수정되어 있는 11개 앱 파일(`TopBar.tsx`, `shell.css`, `HomePage.tsx`, `home.css`, `ResearchAssistant.tsx`, `assistant.css`, `assistant-side-panel.css`, `ai-prompt.tsx`, `public-site.css`, `i18n/ja/*`)을 되돌리거나 삭제하지 말 것.
- `docs/` 문서 안에 저장소 외부 경로를 마크다운 링크(`[text](file://...)`)로 작성하지 말 것(저장소 검사 실패 원인).
- 원본 영상 파일(`/Users/kyun/Downloads/padding-intro-remotion/out/padding-intro.*`) 삭제 금지.
- 직접 실행하지 않은 검증을 통과했다고 보고하지 말 것.
- 디자인 시스템 문서 내부에 임의 hex 색상을 남발하지 말고 `@montage-ui/core`의 `--semantic-*`, `--typography-*`, `--spacing-*`, `--radius-*`, `--dimension-*` 토큰을 우선 사용할 것.

---

## 4. 주요 파일 위치

### 이미 배치 완료된 영상 자산
- `apps/home-preview/public/brand/padding-intro.webm` (4.9 MB)
- `apps/home-preview/public/brand/padding-intro.mp4` (5.2 MB)

### 수정 대상 파일 (`apps/home-preview/` 기준)
- 로고·파비콘:
  - `src/design-system/PaddingMark.tsx`
  - `public/brand/padding-mark.svg`
  - `design-system.html`
- 디자인 시스템 앱·랜딩·문서 셸:
  - `src/design-system/App.tsx` (상단 바, 검색 모달, 라우팅, 3열 셸, 이전/다음 문서 카드)
  - `src/design-system/home.tsx` (6단 랜딩 인터랙션 구현)
  - `src/design-system/home.css`
  - `src/design-system/catalog.css`
  - `src/design-system/doc.tsx` (`Preview`에 `미리보기 / 코드` 탭 및 복사 버튼, TOC 연동)
- 내부 문서 페이지:
  - `src/design-system/pages/foundations.tsx`
  - `src/design-system/pages/components.tsx`
  - `src/design-system/pages/patterns.tsx`
- 토큰 원본 참조(읽기 전용):
  - `node_modules/@montage-ui/core/dist/theme.css` (19단계 타이포, 19단계 spacing, 12단계 radius, 13단계 dimension, 12단계 elevation, atomic/semantic 색상 원본)
  - `src/design/tokens.css`, `src/design/glass.css`, `src/design/montage.css`

---

## 5. `pd` 결합 심볼 정확한 기하 규격

영상 원본(`padding-intro-remotion/src/components/PaddingAnchor.tsx` 및 `geometry.ts`)에서 추출한 정지 상태 대칭 `pd` 모노그램 규격이다.

- 중심 기준 좌표계: `viewBox="-64 -64 128 128"` (또는 `viewBox="-82 -82 164 164"`, 여백에 맞춰 조정)
- 외곽 원(bowl): `rxOut = 36.78`, `ryOut = 36.54` (`73.56 × 73.08`)
- 내부 구멍(counter): `rxIn = 21.12`, `ryIn = 21.72` (`42.24 × 43.44`)
- 수직 줄기 두께: `stemW = 16.2`
- 대칭 상하 돌출 높이: `symReach = 53.64`
- 구성 요소 (`fill="currentColor"` 단일 톤, `mask`로 내부 counter ellipse를 파냄):
  1. 외곽 링 (`fillRule="evenodd"`):
     `M 36.78 0 A 36.78 36.54 0 1 0 -36.78 0 A 36.78 36.54 0 1 0 36.78 0 Z M 21.12 0 A 21.12 21.72 0 1 1 -21.12 0 A 21.12 21.72 0 1 1 21.12 0 Z`
  2. 좌측 하향 `p` 줄기 (`x = -36.78`, `y = 0`에서 `y = 53.64`까지, 폭 `16.2`):
     `M -36.78 0 H -20.58 V 53.64 H -36.78 Z` (끝단 라운드 필요 시 `r` 적용, 기본은 flat end)
  3. 우측 상향 `d` 줄기 (`x = 20.58`, `y = 0`에서 `y = -53.64`까지, 폭 `16.2`):
     `M 20.58 0 V -53.64 H 36.78 V 0 Z`
- 파비콘(`public/brand/padding-mark.svg`)은 라이트/다크 대응 또는 브랜드 블루(`#0066FF`) 배경 위 흰색 `pd` 심볼로 선명하게 제작한다.

---

## 6. `seed-design.io` 실측 인터랙션 명세 (구현 기준)

직접 브라우저로 조작·검증한 `seed-design.io`의 핵심 패턴을 패딩에 맞춰 이식한다.

1. **상단 내비게이션 모핑 (`76px` 높이)**:
   - 최상단(`scrollY <= 24`)에서는 전체 폭 7-트랙 그리드(`0fr auto 1fr auto 1fr auto 0fr`)로 펼쳐지고, 스크롤 시 `600ms cubic-bezier(0.22, 1, 0.36, 1)`로 트랙이 `1fr auto 0fr auto 0fr auto 1fr`로 수축하며 중앙 플로팅 유리 알약으로 전환된다.
   - 어두운 섹션 위를 지날 때 전경색이 자동으로 밝은 톤으로 전환되도록 섹션 IntersectionObserver 또는 스크롤 위치를 연동한다.
2. **히어로 영상 (`110dvh`, `sticky top-0 h-dvh`, `z-10`)**:
   - `/brand/padding-intro.webm`(우선) + `/brand/padding-intro.mp4`(폴백) 자동 재생(`autoPlay`, `muted`, `loop`, `playsInline`).
   - 우측 상단에 접근성 라벨(`동영상 일시정지` / `동영상 재생`, `aria-pressed`)이 있는 일시정지 토글 버튼 배치.
   - 스크롤 진행도(`0 -> 1`)에 따라 프레임 바깥 `padding`이 `0px -> 24px`, `border-radius`가 `0px -> 20px`로 수축하며 다음 섹션이 위로 덮어 올라온다. `prefers-reduced-motion: reduce` 시 자동 재생 정지 및 수축 생략.
3. **인터랙티브 벤토 그리드 (`z-20`, `rounded-b-[20px]`, 4열 × 3행)**:
   - 스크롤 진입 시 타일별 스태거 등장(`translate3d` + `scale` + `opacity`).
   - 6개 타일을 사용자가 직접 드래그·조작할 수 있는 마진 부품으로 구성한다:
     - 타일 1(세로 2칸): 포인터 드래그로 끌고 놓으면 스프링 복귀하는 칩/배지 타일(`D-2`, `반영`, `7-1`, `교수님께 보내기`).
     - 타일 2(가로 2칸): 문장을 클릭해 형광펜을 토글하고 떠 있는 유리 `ButtonGroup`을 조작할 수 있는 원고 타일.
     - 타일 3: `pd` 캘리퍼 심볼 + 치수 그리드(호버/포인터 위치에 반응하는 정밀 눈금).
     - 타일 4: 실제 `SlideToConfirm` 또는 인터랙티브 슬라이더/스위치 조작 타일.
     - 타일 5: 배경 블롭 위 실시간 유리 `Menu` 타일(항목 선택 반응).
     - 타일 6(우측 세로 3칸): 아이콘 `Asset` 격자(클릭 시 상태 토글 또는 관련 문서 이동).
4. **소개 선언문 + 디자인 원칙 3단 (어두운 톤 `#121212` 커튼 구간, `z-25`)**:
   - 선언문 섹션: 좌측 대형 헤드라인 + 우측 설명 + 하단 대형 `pd` 심볼, 스크롤 진행도에 따른 단어 마스크 리빌.
   - 디자인 원칙 3단: 좌측 제목 `sticky`, 우측에 마진 3원칙(조용한 본문 / 떠 있는 유리 / 의미 있는 색과 숫자)을 직접 눌러 비교해 볼 수 있는 라이브 인터랙티브 카드 3장 배치.
5. **파운데이션 2줄 마키 (`z-30`)**:
   - 2개 트랙이 반대 방향으로 부드럽게 흐르며, 마우스 드래그로 직접 좌우 스크럽(drag-to-scrub)도 가능하게 구현한다.
   - 카드 호버 시 커서를 따라다니는 `더보기 →` 플로팅 필(`pointer-events: none`)을 표시하고, 클릭 시 해당 Foundation 문서로 이동한다.
6. **커튼형 브랜드 푸터 (`position: fixed; inset-x: 0; bottom: 0; z-0`, `#0066FF`)**:
   - 마지막 다크 섹션(`rounded-b-[20px]`, `z-40`) 아래에 고정 배치해 스크롤 끝에서 커튼이 열리듯 드러난다.
   - 메뉴 링크, 마진 홈 링크, 대형 흰색 `pd` + `padding` 락업을 배치한다. (모바일에서는 일반 흐름으로 폴백해 겹침 방지.)

---

## 7. 남은 일 (작업 순서)

1. **`pd` 로고 전면 교체**: `PaddingMark.tsx`, `public/brand/padding-mark.svg`, `design-system.html` 파비콘 및 홈/상단 바/푸터 반영.
2. **랜딩 6단 인터랙션 구현**: `home.tsx`, `home.css`, `App.tsx`(상단 바 다크 구간 전환 및 푸터 커튼 레이아웃) 구현.
3. **내부 문서 셸 3열 업그레이드**:
   - `App.tsx` / `catalog.css`: 본문 우측 실시간 목차(TOC 스크롤스파이, `DocSection`의 `id` 기반), 문서 하단 이전/다음 문서 이동 카드 추가.
   - `App.tsx`: `⌘K` 검색 모달에 구역 필터 탭(`전체 · 기초 · 컴포넌트 · 패턴 · 화면 시안`) 및 설명/키워드 검색 추가.
   - `doc.tsx`: `Preview`에 선택적 `code` prop을 지원해 `미리보기 / 코드` 전환 탭과 원클릭 복사 버튼(`복사됨` 상태 피드백) 제공.
4. **파운데이션 문서 전수 복원 (`pages/foundations.tsx`)**:
   - `TypographyPage`: Montage 원본 19단계 전체(`display1`~`caption2`, Reading 변형 포함) 표시 및 클릭 시 CSS 변수 복사.
   - `ColorPage`: `Roles`(시맨틱) / `Palette`(Atomic CoolNeutral·Blue·Green·Amber·Red·Violet 행렬) 하위 탭 분리 및 클릭 복사.
   - `LayoutPage`: `--spacing-*` 19단계, `--radius-*` 12단계, `--dimension-*` 13단계 전수 표기.
   - `ElevationPage`: `normal` 5단계 + `drop` 5단계 + `spread` 2단계 표기.
5. **누락 핵심 컴포넌트 문서 10종 추가 (`pages/components.tsx` + `App.tsx` 라우트)**:
   - `SearchField`, `RadioGroup`, `Slider`, `Popover`, `Alert`, `Avatar`, `Divider`, `Table`, `Loading`, `Category`(ChipTabs), `SectionMessage` 문서를 Montage 원본 부품 기반 인터랙티브 예제와 함께 추가한다.

---

## 8. 완료 기준

- `/design-system.html` 첫 화면에서 `/brand/padding-intro.webm`(또는 `.mp4`)이 정상 재생·일시정지되고, 스크롤 시 6단 커튼과 푸터가 겹침·잘림 없이 동작한다.
- 헤더, 파비콘, 랜딩, 푸터 어디에도 구형 바람개비 심볼이 남아 있지 않고 모두 `pd` 결합 심볼로 표시된다.
- 내부 문서 페이지에서 우측 TOC 스크롤스파이, 이전/다음 문서 이동, `미리보기/코드` 탭 및 복사, `⌘K` 구역 필터 검색이 정상 동작한다.
- `Typography` 19단계, `Color` Roles/Palette 탭, `Spacing/Radius/Dimension` 전수 눈금, 추가 컴포넌트 10종이 라이트·다크 모드 모두에서 깨짐 없이 렌더링된다.
- `390px`(모바일), `768px`(태블릿), `1440px`(데스크톱) 뷰포트에서 가로 넘침(`scrollWidth > clientWidth`)이 없다.

---

## 9. 써야 할 도구 및 검증 명령

`apps/home-preview` 디렉터리에서 아래 순서로 검증한다.

```bash
npm run typecheck
npm run test
node scripts/i18n-scan.mjs
npm run build
```

- **브라우저 시각·인터랙션 검증**: Vite dev 서버에서는 `ResearchAssistant` 관련 `Invalid hook call` 이슈가 보고된 바 있으므로, 반드시 `npm run build` 후 `npm run preview`로 띄운 서버에서 `/design-system.html`의 라이트·다크 모드와 `390px`·`768px`·`1440px` 화면, 스크롤·드래그·TOC·검색 모달을 직접 확인한다.
- E2E 테스트가 필요하면 `npm run test:sites` 또는 Playwright로 디자인 시스템 라우트를 확인한다.
