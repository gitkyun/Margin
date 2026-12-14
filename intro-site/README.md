# 마진 소개 사이트

마진 서비스를 소개하는 정적 사이트예요. 토스 홈처럼 스크롤에 맞춰 장면이 바뀌는 홈과 내부 페이지 5개로 이뤄져 있어요.

- 운영 주소: **https://margin-research.pages.dev** 의 첫 화면(`/`)과 소개 페이지들. 서비스 앱과 같은 주소에서 함께 배포돼요.
- 서비스 앱은 같은 주소의 `/login`, `/signup`, `/r/…`에 있어요. “시작하기”는 처음 온 사람은 `/signup`, 로그인해 둔 사람은 `/r`로 보내요(`site.js`의 `APP`).
- 예전 주소 https://margin-intro.pages.dev 는 새 주소로 넘겨요.
- 빌드 도구 없음: HTML·CSS·JS 파일을 그대로 올려요. 외부 라이브러리는 `vendor/`의 Lenis(부드러운 스크롤)와 Motion 두 개뿐이에요.

## 페이지

| 주소 | 파일 | 내용 |
| --- | --- | --- |
| `/` | `index.html` | 홈. 장면 11개(첫 화면 영상 → 연구 기록 → 원고 도움 → 원고 수정 → 할 일 → 원고 버전 → 연구 흐름 → 교수 검토 → 경계 없이 → 이야기) |
| `/service/meeting` | `service/meeting.html` | 미팅 기록 |
| `/service/manuscript` | `service/manuscript.html` | 원고 버전(탭 3개, `#s1`~`#s3`로 바로 열림) |
| `/lab/advisor` | `lab/advisor.html` | 교수 검토(어두운 페이지) |
| `/newsroom` | `newsroom.html` | 소식 |
| `/terms` | `terms.html` | 이용약관(토스 약관 페이지 구성, 시범 운영 기준) |
| `/privacy` | (서비스 앱) | 개인정보는 서비스 앱의 '자료와 개인정보' 화면을 써요. 하단 링크가 그쪽으로 가요. |

배포 서버는 주소에서 `.html`을 떼요(`/service/meeting.html` → `/service/meeting`). 스크립트에서 주소를 비교할 때는 둘 다 같은 모양으로 맞춰야 해요.

## 폴더

```
index.html, newsroom.html, terms.html
service/, lab/          내부 페이지
style.css               홈과 공통(상단 바·하단). 끝의 v7·v8·v9 블록이 최신 규칙
inner.css               내부 페이지
padding.css, mock.css   화면 목업용 디자인 시스템(패딩) CSS
lang.js                 화면 언어 정하기(<head>에서 먼저)
i18n.js, i18n-ja.js     일본어 화면: 번역기와 사전
site.js                 모든 페이지 공통: 상단 바·메가 메뉴·휴대폰 메뉴·하단·Lenis·같은 페이지 링크
scenes.js               홈 장면 연출(스크롤 진행도 p 0~1에 따라 움직임)
inner.js                내부 페이지: 탭·숫자·목차·소식 분류
mock.js                 목업 안의 움직임(커서·클릭·체크)
media.js                사진·영상 목록(여기 한 곳만 고치면 바뀜)
conf.js                 홈 '원고 도움' 카드 3장(그래프·구체)
glyph-field.js          하단·밤하늘 점 무늬와 마스코트
vendor/                 Lenis 1.3.30, Motion(각 라이선스 포함)
intro-assets/           로고, 글꼴, 마스코트, 공유 미리보기(og.png)
media/                  사진과 화면 캡처(영상은 R2, 아래 참고)
tools/                  목업 생성·영상 인코딩·캡처·점검 스크립트
docs/                   기획 정리와 작업 기록
```

## 로컬에서 보기

```sh
cd intro-site
python3 -m http.server 4804 --bind 127.0.0.1
```

http://localhost:4804 를 열어요. 영상은 어디서 열든 R2에서 받아요. 영상 원본을 `media/`에 둔 컴퓨터에서 로컬 파일로 보려면 주소 끝에 `?local`을 붙여요.

## 일본어

한국어가 원문이고, 일본어는 같은 페이지에서 사전으로 바꿔 보여 줘요(주소는 그대로).

- 언어 고르기: 상단 바 `KOR ▾`(휴대폰은 메뉴 맨 아래). 고른 값은 서비스 앱과 같은 열쇠(`margin-lang`)로 이 브라우저에 남아요. 고른 적이 없으면 브라우저 언어가 일본어일 때 일본어로 열려요. 주소에 `?lang=ja`·`?lang=ko`를 붙이면 그 언어로 열고 기억해요.
- `lang.js`: `<head>`에서 먼저 읽어 언어를 정하고, 일본어면 번역이 끝날 때까지 본문을 숨겨요(한국어가 번쩍이지 않게, 최대 2.5초).
- `i18n-ja.js`: 사전. 열쇠는 한국어 원문 그대로, 값은 일본어예요. 안쪽 태그는 번호표로 적어요: 내용이 있는 태그는 `<0>…</0>`, 줄바꿈·아이콘은 `<1/>`. 일본어 값에도 같은 번호표를 한 번씩 넣어야 해요(순서는 바꿔도 됨).
- `i18n.js`: 다른 스크립트보다 먼저(defer 순서) 페이지 글을 사전으로 바꿔요. 스크립트 안 문구는 `window.MT('한국어')`로 감싸요.
- 이름 바꾸기: 화면 목업 속 한국 사람 이름은 일본 이름으로, 카톡은 LINE으로 옮겼어요. 사진·영상에는 글자가 없어요(첫 영상의 모니터 화면은 앱 화면 이미지로 덮어요).
- 앱 화면 이미지: `media/screens/*.png`의 일본어판이 `media/screens/ja/`에 있어요. 일본어면 `lang.js`가 페이지를 읽는 동안 `<img>` 주소를, `media.js`가 `data-media` 주소를 일본어판으로 바꿔요(`window.MARGIN_JA_SCREEN`, 다시 찍으면 그 안의 `?v=` 값만 올림).
- 일본어 줄바꿈: 띄어쓰기가 없어 `keep-all`과 띄어쓰기 단어 나누기를 쓰면 한 줄로 넘쳐요. 일본어는 `style.css` 끝의 `:lang(ja)` 규칙과 `MARGIN_WORDS`(Intl.Segmenter 낱말 나누기)를 써요. 조사(を·に·の)는 앞 낱말에 붙여 줄 머리에 오지 않게 해요. 글자를 쪼개지 않는 큰 제목(h1~h4)은 `i18n.js`가 낱말 경계마다 보이지 않는 줄바꿈 자리(U+200B)를 넣고 `.ja-phrase`로 그 자리에서만 줄을 바꿔요(Safari 포함).
- 약관 일본어는 참고 번역이고 한국어 원문이 우선이라는 안내가 붙어요(`terms.html`의 `data-ja-note`).

**한국어 문구를 고치면 일본어 사전도 함께 고쳐야 해요.** 열쇠가 원문이라, 원문이 바뀌면 그 자리는 한국어로 남아요. 빠진 곳은 점검 스크립트로 찾아요:

```sh
node tools/qa/i18n.mjs http://localhost:4804/            # 페이지마다 빠진 열쇠·남은 한글·가로 넘침
node tools/qa/i18n.mjs http://localhost:4804/ 빠진.json  # 빠진 열쇠를 파일로
```

## 고치는 곳

| 바꾸려는 것 | 파일 |
| --- | --- |
| 문구 | 각 HTML. 해요체, 마진 슬로건 ‘흩어진 기록을 모아, 다음 연구가 되도록’은 바꾸지 않아요. 고치면 `i18n-ja.js`의 같은 열쇠도 함께(위 ‘일본어’) |
| 상단 메뉴·하단 링크·문의 메일·시작하기 주소 | `site.js` 맨 위 `MENU`, `CONTACT`, `APP` |
| 사진·영상 | `media.js`(`src`, `alt`). 바꾼 파일은 `?v=` 값을 올려 캐시를 비워요 |
| 장면 타이밍 | `scenes.js`의 각 장면 함수. `seg(p, 시작, 끝)` 숫자만 고치면 돼요 |
| 스크롤 속도 | 홈의 휠 이동량과 감속은 `site.js`의 `wheelMultiplier`와 `lerp`로 조정해요. 휴대폰 터치는 기본 스크롤을 쓰고 장면 길이로 속도를 맞춰요. 첫 화면의 `introIdle`은 스크롤 전까지 반복해요. |
| 장면 길이 | `index.html`의 `--len`은 PC 높이, `--phone-len`은 768px 미만 화면 높이(svh 단위 숫자). 첫 기능 링크는 첫 장면의 스크롤 진행률 71%에 맞춰요. |
| 진행 막대·메뉴로 들어올 때 멈출 자리 | `scenes.js`의 `LAND`(장면 진행도) |
| 화면 목업 | `tools/mocks/*.html`을 고친 뒤 `python3 tools/build-mocks.py`로 HTML에 다시 넣어요 |
| 교수 검토 장면 이미지 | `python3 tools/fix_advisor_images.py`(원본은 `media/screens/_원본/`에 보관, 저장소에는 올리지 않음) |
| 앱 화면 이미지 일본어판(`media/screens/ja/`) | 저장소 맨 위에서 `git apply intro-site/tools/capture-desk-app.patch` → `python3 intro-site/tools/capture-ja-data.py`(예시 데이터를 일본어로) → 앱 미리보기를 5230번으로 띄움 → `node intro-site/tools/capture-app-ja.mjs <폴더>` → `python3 intro-site/tools/finish-ja-screens.py <폴더>` → `git checkout apps/home-preview`로 앱을 되돌려요. 자세한 것은 `capture-app-ja.mjs` 맨 위 |

CSS·JS를 바꾸면 모든 HTML의 `?v=20261209f` 같은 버전 값을 함께 올려야 방문자 브라우저가 새 파일을 받아요.

## 영상(R2)

영상은 용량이 커서 저장소에 넣지 않고 Cloudflare R2 공개 버킷 `margin-intro-media`에 둬요.
주소: `https://pub-70c7cda51f844db5acc65c84baf8db9a.r2.dev/media/파일이름`

| 파일 | 쓰는 곳 |
| --- | --- |
| `intro-idle-v3-{1440p,4k}-hq.mp4`, `intro-film-v3-{1440p,4k}-hq.mp4` | 첫 화면 대기 반복, 스크롤 재생 |
| `daily-film-v4-{1440p,4k}-hq.mp4` | 원고 수정 장면 |
| `studio-film-2d-v005-{1440p,4k}-hq.mp4` | 경계 없이 장면 |
| `life-main-v3-{1440p,4k}-hq.mp4`, `life-petri.mp4`, `life-pixel.mp4`, `life-flower.mp4` | 이야기 장면 |

- 화면이 작은 기기는 1440p, 큰 화면은 4K를 받아요(`media.js`의 `small`).
- 스크롤 재생 영상은 키프레임 4장마다, B프레임 없이 인코딩해야 거꾸로 스크롤해도 끊기지 않아요(`tools/encode_hq.sh`).
- 올리기: `wrangler r2 object put margin-intro-media/media/파일이름 --file 파일 --remote`
- 서비스의 원고·녹음 버킷 `margin-files`는 절대 공개하지 않아요. 소개 사이트 영상은 반드시 `margin-intro-media`에만 올려요.

## 배포

`main`에 병합하면 서비스 앱과 함께 **자동 배포**돼요(GitHub Actions → Cloudflare Pages 프로젝트 `margin-research`). 따로 올릴 것이 없어요.

어떻게 합쳐지나요(`apps/home-preview/scripts/prepare-public-pages.mjs`):

- 앱을 빌드한 뒤, 앱 틀 `index.html`을 `app.html`로 옮기고 이 폴더의 페이지·이미지를 사이트 뿌리에 복사해요. 그래서 `/`는 이 폴더의 `index.html`이에요.
- `tools/`, `docs/`, `*.md`, 영상(`*.mp4`)은 복사하지 않아요. 영상은 R2에서 받아요.
- 앱 주소(`/login`, `/r/*` …)는 `apps/home-preview/public/_redirects`가 `/app`(= `app.html`)으로 다시 써요.
- 앱 빌드 결과와 파일 이름이 겹치면 빌드가 멈춰요. 그래서 로고·글꼴 폴더 이름이 `assets/`가 아니라 `intro-assets/`예요(`/assets/`는 앱이 1년 캐시로 쓰는 자리).
- 보안 정책(CSP)은 `apps/home-preview/public/_headers` 한 곳이에요. R2 영상 주소가 `media-src`와 `connect-src`에 들어 있어요. 영상 버킷 주소를 바꾸면 여기도 바꿔요.

로컬에서 실제 배포와 같은 모양으로 보려면:

```sh
cd apps/home-preview
npm run build
npx wrangler pages dev dist/client --port 8792
```

배포 뒤 확인할 것: 소개 페이지와 앱 주소가 200인지, 콘솔 오류가 없는지(`node tools/qa/smoke.mjs https://margin-research.pages.dev/`), 홈 영상이 재생되는지.

## 점검 스크립트

`tools/qa/`에 있어요. 저장소의 `apps/home-preview`에 설치된 Playwright를 써요(`cd apps/home-preview && npm ci` 한 번).

- `smoke.mjs [주소]`: 7개 페이지를 데스크톱·휴대폰 크기로 열고 끝까지 스크롤하며 오류를 모아요.
- `i18n.mjs [주소] [json]`: 6개 페이지를 일본어·한국어로 열어 빠진 번역, 남은 한글, 가로 넘침, 오류를 모아요. 스크립트가 나중에 쓰는 문구(공유 알림, 메뉴 닫기 이름표, 목업 반복 문구)는 화면 대신 파일에서 사전과 맞춰 봐요.
- `inter.mjs [주소]`: 키보드로 메가 메뉴 돌기, 태블릿 터치, 어두운 페이지 휴대폰 메뉴, 진행 막대 착지, 상단 바 밝기를 확인해요.

## 지켜 온 기준

- 토스는 장면 순서·스크롤 연출·상단 바 수치(높이 64/휴대폰 56px, 좌우 여백 160/128/108/48px, 흐림 20·30px)만 참고했어요. 토스의 코드·이미지·영상·문구는 가져오지 않았어요.
- 상단 바: 데스크톱은 내리면 숨고 올리면 나타나요. 휴대폰은 숨기지 않아요. 상단 바 밝기는 바로 아래 장면을 따라요(첫 화면은 영상이 밝아 밝은 상단 바).
- 부드러운 스크롤(Lenis)은 마우스·트랙패드가 있는 데스크톱에서만, ‘동작 줄이기’ 설정이면 끔.
- 투명해진 링크·버튼은 클릭과 키보드 초점을 받지 않게 숨겨요(`visibility`).

## 기록과 남은 일

- [기획 정리(2026-12-06)](docs/기획정리_2026-12-06.md): 토스 페이지 구조 분석과 장면 설계
- [작업 기록(2026-12-05~06)](docs/작업기록_2026-12-05~06.md): 첫 장면, 카드, 목업을 만든 과정
- 2026-12-09: Neon 적대적 검토 4건(스크롤 엔진·상단 바와 접근성·내부 페이지·디자인과 문구)을 반영했어요.

남은 일

- 문의 메일은 `rlgus801@kookmin.ac.kr`이에요(2026-12-12 결정). 바꿀 때는 `site.js`의 `CONTACT`와 HTML의 `mailto:` 기본값을 함께 바꿔요.
- 개인정보 처리방침·이용약관은 시범 운영 기준 안내문이에요. 정식 서비스 전에 법률 검토가 필요해요.
- 소식 기사 7건은 상세 글이 없어 링크 없이 보여 줘요.
