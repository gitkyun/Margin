# 유리 재질과 움직임 (2026-12-02 사용자 결정)

마진은 본문을 종이처럼 조용하게 두고, 그 위에 떠서 일을 돕는 층만 유리로 만든다. 이 문서는 유리를 **어디에 쓰고 어디에 쓰지 않는지**, 값이 어디에 있는지를 적는다.

## 결정

- 2026-12-02 사용자가 Liquid Glass UI(v2.3.3, `liquidglass.onemorethink.dev`) 화면을 보고 "느낌을 살려 우리 토큰에 맞게, 절제해서 필요한 곳에" 넣기로 했다.
- 이 결정은 2026-11-04 "유리 효과 제거"와 [README §3](README.md#3-브랜드)의 "로그인 후 유리를 쓰지 않음"을 **떠 있는 층에 한해** 바꾼다. 본문·목록·입력칸에는 여전히 쓰지 않는다.
- **원본을 도입하지 않고 참고해 다시 만들었다.** 원본은 WebGL 굴절 엔진(`engine.ts` 147KB, `three` 의존)이다. 마진은 CSS(흐림·채도·안쪽 빛)로 재질을 만들고, 원본의 스프링 수치만 CSS `linear()` 곡선으로 옮겼다. 원본 코드는 저장소에 넣지 않았다. 그래서 [외부 UI 라이브러리 도입 원칙](../../AGENTS.md)의 "원본 도입" 범위가 아니다.

## 쓰는 곳

| 층 | 재질 | 부품 |
|---|---|---|
| 대화상자 | 두꺼움 | `ui/dialog.tsx`(Montage Modal 면을 `design/montage.css`에서 덮음) |
| 메뉴·선택 목록 | 보통 | `ui/dropdown-menu.tsx`, `experience.tsx` `Choice`(Montage popper 면) |
| 글 선택 막대 | 보통 | `recording/SelectionPopover.tsx`(`.selection-toolbar`) |
| 떠 있는 버튼 묶음 | 보통 | `ui/button-group.tsx` `material="glass"` |
| 떠 있는 면 | 세 단계 | `ui/glass.tsx` `GlassSurface` |
| 움직이는 표시 | 얇음 | 보기 전환 렌즈(`ui/segmented.tsx`), 밀어서 확인 손잡이(끄는 동안) |
| 그림 위 행동 | 보통 | `Button variant="glass" \| "glass-primary"` |

**한 화면에 유리 면은 많아야 두 개.** 흐르는 빛(`Badge live`)은 한 화면에 하나.

## 쓰지 않는 곳

본문 카드, 목록 행, 입력칸, 원문·PDF·녹취, 표, 체크박스·스위치(목록에 수십 개가 함께 그려짐). 뒤에 흐릴 것이 없는 자리의 유리는 탁한 회색일 뿐이다.

## 값

모두 [`src/design/glass.css`](../../apps/home-preview/src/design/glass.css) 한 곳에 있고 Montage 토큰(`--semantic-*-rgb`, `--opacity-*`)에서 고른다.

| 토큰 | 라이트 | 다크 |
|---|---|---|
| `--glass-fill-thin` / `--glass-fill` / `--glass-fill-thick` | 배경 52 / 74 / 88% | coolNeutral-22 같은 비율 |
| `--glass-blur-thin` / `--glass-blur` / `--glass-blur-thick` | 6 / 12 / 20px | 같음 |
| `--glass-saturate` | 150% | 같음 |
| `--glass-rim` | 위 흰 빛 88%, 아래 그늘 5%, 둘레 선 12% | 위 16%, 아래 28%, 둘레 8% |
| `--glass-sheen` | 160° 흰 빛 35% → 0 | 8% → 0 |

움직임 곡선(원본 스프링 → `linear()`):

| 토큰 | 원본 ω/ζ | 시간 | 넘침 | 쓰는 곳 |
|---|---|---|---|---|
| `--motion-ease-slide` | 14 / 0.75 | 520ms | 2.8% | 렌즈·손잡이 이동 |
| `--motion-ease-spring` | 16 / 0.6 | 570ms | 9.5% | 누름·부풂·물방울 합쳐짐 |
| `--motion-ease-glide` | cubic-bezier(.645,.045,.355,1) | 450ms | 0 | 알약 → 카드 |

## 접근성

- `prefers-reduced-transparency: reduce`: 유리 대신 불투명한 `--surface-raised`.
- `prefers-reduced-motion: reduce`: 렌즈·물방울·아코디언 이동이 바로 끝나고, 흐르는 빛·글자 빛이 멈춘다.
- 유리 위 글자는 primary·secondary만 쓴다.

## 원본과 다른 점

| 원본 | 마진 |
|---|---|
| 실시간 굴절·분산·빛 따라가기(WebGL) | 흐림·채도·안쪽 빛(CSS) |
| 알약 모양(pill) 버튼 | Montage 모서리 눈금(8·10·12) 유지 |
| 손잡이를 잡아당기면 늘어남(pull) | 넣지 않음(과한 상호작용) |
| 렌즈가 이동 중 너비 +12%·높이 +35% | 절반(+6%·+16%) |
| Badge 마키(글자가 흐름) | 빛만 흐름, 글자는 고정 |
