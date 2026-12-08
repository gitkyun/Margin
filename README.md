# Margin

**흩어진 기록을 모아, 다음 연구가 되도록**

논문 지도 기록, 수정 작업, 원고 버전과 교수 검토를 이어 보는 대학원생용 연구 공간입니다.

[마진 열기](https://margin-research.pages.dev) · [처음이라면](docs/start-here.md) · [작업 규칙](CONTRIBUTING.md) · [변경 내역](CHANGELOG.md)

![Margin 홈 화면: 다음 미팅까지 남은 날, 할 일, 교수님께 보낸 것](intro-site/media/screens/desk-home.png)

## 무엇을 하나요

| 장면 | Margin이 하는 일 |
| --- | --- |
| 미팅이 끝난 뒤 | 녹음과 메모에서 교수님 말씀을 정리하고, 다음 미팅까지 할 일로 바꿔요. |
| 원고를 고칠 때 | 지난 말씀이 어느 문단에 반영됐는지, 무엇이 남았는지 이어서 보여 줘요. |
| 교수님 검토 | 수정한 부분만 모아 보내고, 교수님 답장을 같은 자리에서 받아요. |

자세한 소개는 [margin-research.pages.dev](https://margin-research.pages.dev) 첫 화면에서 볼 수 있어요.

## 이 저장소에 있는 것

| 폴더 | 내용 | 배포 주소 |
| --- | --- | --- |
| [`apps/home-preview`](apps/home-preview) | 서비스 앱(React, Supabase) | margin-research.pages.dev 의 `/login`, `/r/…` 등 |
| [`intro-site`](intro-site) | 소개 페이지(정적 HTML, [안내](intro-site/README.md)) | margin-research.pages.dev 의 첫 화면 `/`와 소개 페이지 |
| [`docs`](docs) | 제품·디자인·구조·배포 기준 문서 | [문서 목록](docs/README.md) |
| `scripts`, `.github` | 저장소 검사, 배포, PR·이슈 양식 | |

두 폴더는 한 주소로 함께 배포돼요. `main`에 합쳐지면 자동으로 올라가요.

## 함께 작업하기

코드를 몰라도 AI 도구로 고칠 수 있게 [처음 시작하는 사람을 위한 안내](docs/start-here.md)를 적어 두었어요. 원칙은 **작업 하나 = 브랜치 하나 = PR 하나**예요. `main`에 직접 고치지 않고, 검사와 동료 검토를 거쳐 합칩니다. DB·서버 함수 변경은 관리자가 검토해요.

AI 도구는 [AGENTS.md](AGENTS.md)(작업 규칙)를 먼저 읽어요.

## 개발자라면: 서비스 앱 실행

Node.js 22, npm을 사용합니다.

```sh
cd apps/home-preview
npm ci
cp .env.example .env.local
npm run dev
```

`.env.local`에는 관리자가 제공한 Supabase URL과 공개 키를 설정합니다. 비밀번호와 서버 키는 입력하지 않습니다. 실제 계정은 관리자가 별도로 공유합니다.

- `apps/home-preview/src`: React 앱과 공통 UI
- `apps/home-preview/public`: 브랜드·글꼴·공개 자산
- `apps/home-preview/supabase`: DB 마이그레이션, 서버 함수, 권한 테스트

React/Vite/TypeScript · Supabase Auth/DB/Storage/Edge Functions · Cloudflare Pages · Gemini. 자동 배포의 연결 조건은 [배포 안내](docs/deployment.md)를 확인하세요.

## 보안과 권리

- 보안 문제는 [SECURITY.md](SECURITY.md)의 방법으로 알려 주세요. 이슈에 공개로 적지 않습니다.
- 이 저장소는 공개되어 있지만 오픈소스가 아닙니다. 코드·디자인·문구의 권리는 Margin 팀에 있어요([LICENSE](LICENSE)). 서드파티 구성 요소는 각자의 라이선스를 따릅니다([목록](apps/home-preview/THIRD_PARTY_NOTICES.md)).

26-2 스튜디오 수업 프로젝트입니다.
