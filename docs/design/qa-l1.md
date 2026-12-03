# 디자인 규칙 L1 검사

`apps/home-preview`에서 실행합니다.

```bash
npm run qa:l1                       # 기준선 대비 새 위반만 FAIL
node scripts/qa/l1.mjs --update-baseline   # 일부러 받아들인 위반을 기준선에 기록
```

- 규칙: `scripts/qa/design-rules/rules.json` (정의되지 않은 CSS 변수, 색·그림자·모서리·z·시간 리터럴, `!important`, 다크 직접 분기, 인라인 스타일 리터럴, 직접 만든 버튼·입력, Kokonut 원본 해시)
- 기준선: `scripts/qa/design-rules/baseline.json`. 기존 위반은 BASELINE으로 두고, 같은 파일·규칙·값이 늘어나면 FAIL(종료 코드 1)입니다.
- 실행 중에 인라인 스타일로 넣는 변수(`--dock-height` 등)는 `runtime-vars.json`에 적으면 정의된 것으로 봅니다.
- Kokonut 원본과 해시가 다른 파일은 REVIEW로만 표시합니다(사람이 크기·간격을 확인).
- 테스트: `tests/qa-l1.test.ts`

2026-12-03 첫 실행에서 실제로 정의되지 않은 토큰 `--opacity-9`(대체값 없음, 패딩 문서 강조 미리보기)와 옛 이름 `--space-2/3`(AI 대기 표시)를 `--opacity-8`, `--spacing-8/12`로 고쳤습니다. 나머지 S-VAR-01 기준선 대부분은 화면에서 인라인으로 넣는 변수입니다.
