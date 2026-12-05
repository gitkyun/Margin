# 웹앱 작업

저장소 루트 `AGENTS.md`와 `docs/design/README.md`(Montage 기준)를 따릅니다. 화면 구현은 `src`에 두고 제품 권한·저장·실패 처리를 함께 확인합니다.

빌드는 `dist/client`를 생성합니다. `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, `tests/sites-worker.test.mjs`는 Sites 호환용이므로 유지합니다. 실제 배포는 Cloudflare Pages입니다.

시각 검수와 검수 규칙은 루트 `AGENTS.md`·[결정 기록](../../docs/decisions.md)을 따릅니다. 시각 검수는 검수 에이전트가 실제 렌더링 캡처·측정으로 판정하고 사용자가 최종 확인합니다(D-OPS-01, 2026-12-04가 2026-11-16 ‘사용자가 시각 검증 담당’을 대체). 수행한 코드 검사·HTTP 검사와 실제 브라우저·마이크·AI 검증을 구분하세요.

## Kokonut 부품

2026-12-02부터 Kokonut 원본 유지 예외는 해제됐습니다(D-DS-04). Kokonut 부품도 패딩 토큰·부품 규칙으로 흡수하고, 출처·라이선스 표기([THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md))는 유지합니다. 새 외부 UI 라이브러리를 들일 때는 루트 `AGENTS.md`의 **외부 UI 라이브러리 도입 원칙**을 따릅니다. 도입 당시 기록은 [Kokonut 매핑표](../../docs/design/kokonut-map.md)에 있습니다.
