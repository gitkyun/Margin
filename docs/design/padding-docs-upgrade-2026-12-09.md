# 패딩 디자인 시스템 문서 끌어올리기 (2026-12-09)

## 목표
마진 서비스 주소(https://margin-research.pages.dev)의 첫 화면이 새 소개 페이지가 되었다. 같은 주소의 디자인 시스템 문서(`/design-system`)를 소개 페이지와 같은 완성도로 올리고 두 곳을 서로 잇는다. 기준은 당근 SEED 문서(seed-design.io/components/action-button)와 토스 TDS 문서다.

## 지금 상태 (2026-12-09 로컬 빌드에서 직접 확인)
- 첫 화면: 3D `pd` 영상, 원칙 3개 전·후 비교, 파운데이션 18개 카드. 틀은 갖춰져 있다.
- 컴포넌트 문서(`pages/components.tsx`, 22쪽): 미리보기 칸이 거의 흰 배경이고 부품이 작다. Button 첫 미리보기는 흐린 그라데이션 위 글자라서 깨져 보인다. 구성(Anatomy)·속성·가이드라인 순서가 쪽마다 다르고, 많은 쪽이 미리보기 + 코드 한 덩어리로 끝난다.
- 업무 패턴 문서(`pages/work-patterns.tsx`, 8쪽): "쓰는 화면" 파일 경로 목록과 관련 링크뿐이다. 그림이 없다.
- 연결: 새 소개 페이지(intro-site)에서 디자인 시스템으로 가는 링크가 없다. 디자인 시스템 하단의 "마진 홈으로"는 `/`(이제 소개 페이지)로 간다.

## 확정 기준 (이전 사용자 결정, 바꾸지 않음)
- 이름 패딩(Padding), Montage 4.2.0 원본 토큰, 유리는 떠 있는 층과 조작 부품의 움직이는 부분에만, 본문·카드·목록은 불투명.
- 화면 문구는 해요체, 확정 용어(받아쓰기·받아쓴 글·올리기 등). 한국어만 검수.
- 새 페이지에만 '신규' 배지.

## SEED 컴포넌트 문서 구성 (참고로 확인한 순서)
제목 · 한 줄 설명 → 큰 미리보기 무대(회색 바탕, 부품을 실제 크기보다 크게) → 구성(Anatomy: 부품 그림 + 번호 설명) → 속성(크기 · 레이아웃 · 변형 · 상태 · 너비: 각 항목마다 짧은 설명 + 나란히 놓은 예시) → 가이드라인(위계 표: 강조 단계 · 변형 · 화면 안 개수 · 쓰임 / 해도 되는 것 · 하지 말 것 카드 / 조합 · 배치) → 관련 부품.

## 할 일과 담당 (파일이 겹치지 않게 나눔)

### A. 문서 틀 + 핵심 컴포넌트 10쪽 — 작업자 W1 (Neon xhigh)
파일: `src/design-system/doc.tsx`, `src/design-system/catalog.css`, `src/design-system/pages/components.tsx`
1. `Preview` 무대를 SEED식으로: 밝은 회색 바탕(라이트 `--semantic-background-normal-alternative` 계열, 다크 원본 표면), 모서리 20~24px, 최소 높이 280px, 가운데 정렬, 부품 확대 옵션 `scale`(기본 1, 핵심 미리보기는 1.25). 흐린 그라데이션 배경(BackdropArt)은 기본값에서 빼고 유리 부품 쪽에만 남긴다.
2. 새 공용 조각: `PropertyBlock`(제목·설명·예시 줄, 예시마다 아래에 이름표), `HierarchyTable`(강조 단계·변형·화면 안 개수·쓰임 4열). 기존 `Anatomy`, `DoDont`, `RelatedDocs`는 살려서 쓴다.
3. 다음 10쪽을 SEED 순서로 다시 쓴다: Button, Chip, Badge, Tabs, Segmented Control, Input & Field, Checkbox & Switch, Dialog, Callout, Empty & Toast. 각 쪽: 큰 미리보기 → 구성 → 속성(실제 있는 크기·변형·상태만, 지어내지 않는다) → 가이드라인(위계 표 또는 해도 되는 것·하지 말 것 2쌍 이상, 마진 실제 장면 예시: 미팅·원고·교수님께 보내기) → 접근성 요점 → 관련 부품.
4. 예시는 실제 `src/components/ui/*` 부품을 렌더한다. 새 부품을 만들지 않는다.

### B. 업무 패턴 8쪽에 실제 화면 예시 — 작업자 W2 (Neon xhigh)
파일: `src/design-system/pages/work-patterns.tsx`, `src/design-system/pages/patterns.tsx`, 새 파일 `src/design-system/pages/work-patterns.css`
1. 각 쪽 맨 위에 실제 앱 부품으로 만든 예시 화면(가상 데이터, 실제 연구 자료 아님)을 회색 무대 위에 놓는다. 이미 있는 데모/목업(`src/design-system/mockups/`, `public/demo/`)을 먼저 찾아 쓴다.
2. 순서: 예시 화면 → 흐름(단계 3~5개, 번호와 한 줄) → 언제 쓰나·쓰지 않나 → 쓰는 부품(컴포넌트 문서 링크) → 쓰는 화면(지금의 파일 경로 목록은 맨 아래로).
3. 대상: 미팅 기록, 검토 요청, 파일 올리기 흐름, PDF 보기, 검토 의견, 교수 수정 제안 카드, 원고 버전, 연구 도우미 입력창.

### C. 연결과 마무리 — 주 에이전트(Claude)
- intro-site 하단 '마진' 열과 GNB 휴대폰 메뉴에 '디자인 시스템'(`/design-system`) 링크.
- 디자인 시스템 상단 왼쪽에 '마진' 홈 링크가 보이는지 확인, 하단 문구 정리.
- 라이트·다크, 1440·390 폭 화면 확인. 자동 검사(typecheck, vitest, qa:l1, build, test:sites).

## 완료 기준
- 위 10쪽 + 8쪽이 SEED 구성 순서를 따르고, 모든 쪽 첫 화면에 부품·화면이 크게 보인다.
- 콘솔 오류 0, typecheck·vitest·qa:l1·build·test:sites 통과.
- 소개 페이지 ↔ 디자인 시스템 링크가 양쪽에서 동작한다.
- main에 병합되어 margin-research.pages.dev/design-system 에 반영된다.

## 사용량
Neon(Gemini) 5시간 한도와 주간 한도를 작업 묶음마다 `agy -p "/usage"`로 확인한다. 5시간 한도가 20% 아래면 B를 멈추고 주 에이전트가 이어서 한다.
