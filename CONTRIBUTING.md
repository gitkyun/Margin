# 공동작업

## 브랜치와 PR

- `main`: 배포 기준. 직접 push하지 않습니다.
- `feat/기능`, `fix/문제`, `chore/정리`: 목적 하나에 브랜치 하나.
- 작업 전 최신 main을 받고, 완료 후 PR을 엽니다. 검사 통과와 다른 한 명의 검토를 확인하고 squash merge합니다.
- 병합한 브랜치는 삭제합니다. 장기 develop 브랜치는 두지 않습니다.

저장소는 공개(public)로 바뀌어 지금 요금제에서도 `main` 보호 규칙(ruleset)을 걸 수 있습니다. 다만 아직 걸려 있지 않으면 PR·동료 검토는 팀 규칙일 뿐 서버가 강제하지 않습니다. 설정은 관리자가 합니다. 권장 규칙:

- `main`에 직접 push·강제 push·삭제 금지, 병합은 PR로만
- 필수 검사: `checks`, `e2e`(워크플로 `Checks and deployment`)가 통과해야 병합
- 승인 1명 이상, PR 작성자 본인의 승인은 세지 않음(마지막 push 뒤 다른 사람 승인 필요)
- 새 커밋이 올라오면 이전 승인 무효

## 역할

`gitkyun`: 저장소·Supabase·Cloudflare 관리. `hyouka0508`, `dydtjr54`: 앱 개발·동료 검토. GitHub는 각자 계정을 사용합니다. 서비스 체험용 학생·교수 계정은 별개이며 `AGENTS.md`의 ‘체험 계정’에 있습니다. 저장소가 공개된 지금 이 구역을 그대로 둘지, 비밀번호를 바꾸고 따로 전달할지는 관리자가 정합니다(결정 대기).

## 변경 기록

매 작업에 `CHANGELOG.md` Unreleased를 갱신합니다. PR에는 문제/변경 이유, 영향 화면·권한·데이터, 실제 검사, 남은 제한을 적습니다. 빌드 산출물·개인 보고서·스크린샷을 무조건 추가하지 않습니다.

## 검사

```sh
python3 scripts/check_repository.py
cd apps/home-preview
npm run typecheck
npm test
npm run test:backend
npm run test:sites
npm run build
npm run qa:l1
```

`qa:l1`은 디자인 규칙 L1 검사입니다. 기준선(`scripts/qa/design-rules/baseline.json`)보다 위반이 늘면(FAIL), 고쳤는데 기준선에 남아 있으면(STALE) 실패합니다. 고쳤다면 `npm run qa:l1 -- --update-baseline`으로 기준선을 줄여 함께 커밋합니다. 새 규칙을 넣을 때만 `--rebuild-baseline`을 쓰고, PR에서 기준선 diff를 검토받습니다.

DB는 기존 마이그레이션을 수정하지 않고 새 파일을 추가합니다. 데이터 삭제·계정 조작은 테스트 프로젝트에서만 명시적으로 실행합니다. 운영 계정 변경과 비밀값은 PR/이슈/로그에 남기지 않습니다.
