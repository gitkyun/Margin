# 글·자료·인용 결함 영수증

- 배포본: https://margin-research.pages.dev (main `320dbfc`), 2026-12-05, 앱 안 브라우저, 학생 체험 계정, 1440 라이트
- 테스트 글 "[QA] 서론 초안"(`631f9069-…`)을 테스트 연구에 만들어 시험

## DM-D01 · P3 · 글 화면 "버전" 메뉴의 접근성 이름이 영어 "Select menu" · DR-A11Y-01 (TF-D03와 같은 원인 묶음)
- 재현: 글 편집 화면 머리 "버전" → 열린 목록의 `role=dialog` 이름
- 실제: `aria-label="Select menu"`(Montage `Select` 원본 하드코딩). 안의 항목은 "지금 버전 남기기"(menuitemradio)·"비교할 버전" 목록
- 원인: Montage 원본 컴포넌트의 영어 aria-label. 날짜 칸 "Toggle date picker" 등(TF-D03)과 같은 뿌리 — 앱 래퍼에서 한국어 이름을 넘기거나 덮어써야 함
