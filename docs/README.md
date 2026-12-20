# 문서

규칙끼리 어긋나면 [핵심 운영 원칙](core-operating-principles.md) §0의 권위 순서를 따른다. 날짜가 붙은 계획·보고서는 당시 기록이고, 그중 유효한 결정은 [결정 기록](decisions.md)에 옮겨진 것뿐이다.

## 판단과 검수 (모든 작업)

| 문서 | 책임 |
|---|---|
| [AGENTS.md](../AGENTS.md) | 제품 불변 조건·안전 규칙·작업 시작과 완료 |
| [핵심 운영 원칙](core-operating-principles.md) | 무엇을 중요하게 판단하는가(COP-01~13), 문서 권위 순서 |
| [결정 기록](decisions.md) | 사용자가 확정한 결정과 대체된 결정 |
| [작업 지침](working-guide.md) | 어떻게 일하는가(요청 해석·사실 확인·수정 반복·보고) |
| [검수 프로토콜](review-protocol.md) | 어떻게 검증하고 판정하는가(증거 등급, 변경 등급, 심각도, 판정, 병합 게이트, 상시 검수) |
| [코드 검수 기준](code-review-rubric.md) | 코드에서 무엇을 결함으로 보는가(CQ) |
| [화면 검수 기준](design/design-review-rubric.md) | 렌더링된 화면에서 무엇을 결함으로 보는가(DR) |
| [검수 기록 양식](qa/review-receipt-template.md) · [상시 검수 지시문](qa/dots-review-prompt.md) | 무엇을 검증했는지 남기는 형식, 상시 검수 에이전트에게 주는 지시 |

## 개발

- [처음 시작하는 사람을 위한 안내](start-here.md): 비개발자·AI 작업용. 브랜치·PR 개념과 AI에게 보낼 말
- [공동작업](../CONTRIBUTING.md): 브랜치·PR·검사 명령
- [개발](development.md): 실행·검사·폴더·브랜치 정리
- [구조와 권한](architecture.md): 저장·공유·서버 경계
- [배포](deployment.md): GitHub Actions, 환경변수, 복구
- [소개 사이트](../intro-site/README.md): margin-intro.pages.dev 정적 사이트의 구조·수정·영상(R2)·배포

## 제품

- [PRD](product/prd.md) · [기능 명세](product/functional-specification.md) · [흐름](product/user-flow.md) · [정보 구조](product/information-architecture.md) · [교수 수정 제안 명세](product/spec-professor-suggestions-2026-12-02.md)
- [정보 구조 개편(IA v2) 설계서](design/ia-v2/00-README.md): 로그인 후 화면 배치·메뉴·주소의 기준(2026-11-16 확정, 2026-11-19 구현)
- [연구 도우미 지침](ai/assistant-guidelines.md): AI가 작업마다 받는 내용, 공통 규칙, 작업별로 좋은 답과 하지 않는 것

## 디자인 (패딩)

- [패딩 규칙](design/padding-guidelines.md): 디자인 문서끼리 다르면 이 문서가 기준
- [디자인 기준](design/README.md): 토큰·테마·공통 UI·브랜드의 구조
- [화면 규칙](design/patterns.md): 색 역할·면·배치·간격·움직임 수치
- [유리 재질](design/glass.md) · [아이콘](design/icon-map.md) · [컴포넌트 목록](design/components.md) · [컴포넌트 현황](design/component-inventory-2026-12-03.md) · [Kokonut 매핑표](design/kokonut-map.md)
- [UX 라이팅](design/ux-writing.md) · [일본어 문구 기준](design/ux-writing-ja.md)
- [UI 품질 기준](design/ui-quality.md): 확인 범위·한국어 줄바꿈·검수 도구·되풀이된 문제
- [디자인 규칙 L1 검사](design/qa-l1.md): `npm run qa:l1`
- [마진이 캐릭터 만들기](design/majini/README.md): 소개 영상용 마진이 5종의 코드, 동작 예시, 만드는 방법

## 기록 (당시 기준, 결정은 결정 기록이 우선)

- [검수 프로토콜 시험 적용](qa/2026-12-04-protocol-trial.md): 과거 사례 6건의 판정 예시와 남은 사각지대
- [11차 QA 재검증](qa/2026-11-22-qa-11th-verification.md): 외부 QA 265건 대조와 오탐(U10-02) 사례
- [2026-11-09 검수](qa/2026-11-09-design-review.md) · [2026-11-10 QA 보고](qa/qa-report-2026-11-10.md) · [수정 보고](qa/fix-report-2026-11-10.md)
- [디자인 종합 계획](design/product-design-plan.md)(2026-11-10, 셸·메뉴·연구 도우미 자리는 IA v2로 대체) · [이전 기록](design/migration.md) · [패딩 개편 계획](design/padding-redesign-plan-2026-12-02.md) · [패딩 사이트 인계](design/padding-site-redesign-handoff-2026-12-02.md)

제품 문서는 설계 기준입니다. 실제 구현과 검사 여부는 소스·테스트·PR 및 [변경 내역](../CHANGELOG.md)으로 확인합니다. 과거 개인 인계·시각 참고 원본은 수업 폴더에서 보존하며 저장소에 반복 복사하지 않습니다.
