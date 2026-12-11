/*
 * 마진 소개 페이지 미디어 목록
 * media/screens/ 의 화면은 Margin-repo 디자인 시스템 시안(#/frame/...)을 캡처한 것입니다.
 * ------------------------------------------------------------
 * 영상·이미지는 이 파일에서만 바꿉니다.
 * 1) 파일을 media/ 폴더에 넣습니다.
 * 2) 해당 항목의 src에 "media/파일이름"을 적습니다.
 *    .mp4 .webm .mov는 영상으로, 나머지는 이미지로 넣습니다.
 * 3) src가 비어 있으면 화면에 자리 표시(이름·권장 크기)가 보입니다.
 *
 * fit: "contain" 이면 이미지를 자르지 않고 여백을 둔 채 가운데에 놓습니다.
 * scrub: true 인 영상은 자동 재생하지 않고 스크롤 위치에 맞춰 재생됩니다.
 *        (짧은 영상 3~6초, 키프레임 간격을 짧게 인코딩하면 부드럽습니다.)
 */
/* 영상 주소 (2026-12-09)
 * 영상은 원본 화질(4K crf 16)이라 Cloudflare Pages의 파일당 25MiB를 넘습니다. 그래서 Cloudflare R2에 같은 경로(media/...)로 올려 두고,
 * 영상은 어디서 열든 R2 주소에서 불러옵니다(저장소에는 영상 파일을 넣지 않으므로 저장소만 받아도 영상이 나옵니다).
 * media/ 폴더에 영상 원본을 둔 컴퓨터에서 로컬 파일로 확인하려면 주소 끝에 ?local 을 붙입니다.
 * 사진·화면 이미지는 모두 25MiB보다 작아 사이트와 함께 둡니다. */
window.MARGIN_R2 = 'https://pub-70c7cda51f844db5acc65c84baf8db9a.r2.dev/'; // 버킷 margin-intro-media
window.MARGIN_VIDEO_BASE = /[?&]local\b/.test(location.search) ? '' : window.MARGIN_R2;

window.MARGIN_MEDIA = {
  /* 01 첫 화면 (2026-12-09 교체)
     introIdle: MiniMax 반복 영상을 Group 1(새 첫 장면 사진)에 위치·색을 맞추고 처음·끝을 Group 1로 이음(도구/loop_to_still.py).
     introFilm: Group 1에서 카메라가 돌아 모니터 정면으로 끝나는 영상(Topaz 4K). 사람은 48~60프레임에 투명해지며 사라짐.
     화면 위치는 scenes.js의 IMAC(프레임별 네 모서리)·SCREEN(마지막 프레임)입니다. 이전 영상은 intro-desk-v2.mp4, intro-idle-v2.mp4로 남아 있습니다. */
  introIdle: { src: "media/intro-idle-v3-4k-hq.mp4", small: "media/intro-idle-v3-1440p-hq.mp4", poster: "media/intro-film-v3-poster.jpg", hint: "스크롤 전 반복 영상 · Group 1에서 시작해 Group 1로 끝남(생성-준비/V2-반복영상_2026-12-08) · 3840×2160 24fps" },
  introFilm: { src: "media/intro-film-v3-4k-hq.mp4", small: "media/intro-film-v3-1440p-hq.mp4", poster: "media/intro-film-v3-poster.jpg", hint: "첫 장면 실사 영상 · Group 1에서 카메라가 돌아 모니터 정면으로 끝남 · 3840×2160 24fps 6.04초(Topaz 업스케일)", scrub: true },

  /* 02 모니터에서 빠져나온 데스크톱 화면 (16:9)
     2026-12-08: 1440×778 캡처는 좌우·아래가 잘려 1600×900(2배, 12월 7일 11:10 고정)으로 다시 찍음(도구/capture-desk-app-1600.mjs).
     이전 파일은 _백업/2026-12-08_앱화면-여백/ 에 있습니다. */
  deskHome:    { src: "media/screens/desk-home.png?v=20261208",    hint: "켜질 때 첫 화면 · 홈 · 3200×1800" },
  deskMeeting: { src: "media/screens/desk-meeting.png?v=20261208", hint: "아코디언 1 · 미팅 기록 · 3200×1800" },
  deskWriting: { src: "media/screens/desk-writing.png?v=20261208", hint: "아코디언 2 · 원고와 고칠 것 · 3200×1800" },
  deskSend:    { src: "media/screens/desk-send.png?v=20261208",    hint: "아코디언 3 · 교수님께 보내기 · 3200×1800" },
  toastA:  { src: "media/screens/toast-recap.png?v=20261207", fit: "contain", hint: "화면 위에 뜨는 알림 카드 · 1416×309" },

  /* 03 누구나 탄탄한 원고로: 카드 6장은 이미지 대신 index.html 안의 움직이는 UI(.ui)로 그립니다. */

  /* 04 매일 하는 원고 수정도 */
  dailyStill:  { src: "media/daily-still-v4.jpg", hint: "영상(v4) 첫 프레임(흰 바탕 위 책상) · 3840×2160" },
  dailyFilm:   { src: "media/daily-film-v4-4k-hq.mp4", small: "media/daily-film-v4-1440p-hq.mp4", hint: "흰 바탕의 책상에서 도서관으로, 책상 위 휴대폰으로 내려감 · 5.17초 24fps(ElevenLabs 생성, Topaz 업스케일) · 스크롤 재생 · 3840×2160(작은 화면은 2560×1440)", scrub: true },

  /* 05 할 일 · 다음 미팅 */
  phoneT1:   { src: "media/screens/phone-t1.png?v=20261207", hint: "휴대폰 화면 · 할 일 목록 · 1179×2556" },
  phoneT2:   { src: "media/screens/phone-t2.png?v=20261207", hint: "휴대폰 화면 · 다음 미팅 준비 · 1179×2556" },
  flyThumb:  { src: "media/fly-thumb.svg", hint: "날아드는 작은 이미지 · 프라이머리 바탕에 마진 심볼 흰색 · 480×480" },

  /* 06 원고 버전과 교수 검토 */
  version1: { src: "media/cards/version1.png", hint: "버전 카드 썸네일 · 480×480" },
  version2: { src: "media/cards/version2.png", hint: "버전 카드 썸네일 · 480×480" },
  version3: { src: "media/cards/version3.png", hint: "버전 카드 썸네일 · 480×480" },
  version4: { src: "media/cards/version4.png", hint: "버전 카드 썸네일 · 480×480" },
  version5: { src: "media/cards/version5.png", hint: "버전 카드 썸네일 · 480×480" },
  version6: { src: "media/cards/version6.png", hint: "버전 카드 썸네일 · 480×480" },
  reviewDash:   { src: "media/screens/review-dash.png?v=20261207", fit: "contain", hint: "검토 현황 카드 · 1040×640" },
  calendarCard: { src: "media/screens/calendar-card.png?v=20261208", fit: "contain", hint: "다음 미팅 일정 카드 · 1044×516(모서리 둥글림 60px=화면 20px)" },

  /* 07 연구 단계별 지도 방식 (가로로 흐르는 카드 8개) */
  mode1: { src: "media/cards/mode1.png", hint: "카드 이미지 · 560×640" },
  mode2: { src: "media/cards/mode2.png", hint: "카드 이미지 · 560×640" },
  mode3: { src: "media/cards/mode3.png", hint: "카드 이미지 · 560×640" },
  mode4: { src: "media/cards/mode4.png", hint: "카드 이미지 · 560×640" },
  mode5: { src: "media/cards/mode5.png", hint: "카드 이미지 · 560×640" },
  mode6: { src: "media/cards/mode6.png", hint: "카드 이미지 · 560×640" },
  mode7: { src: "media/cards/mode7.png", hint: "카드 이미지 · 560×640" },
  mode8: { src: "media/cards/mode8.png", hint: "카드 이미지 · 560×640" },

  /* 09 교수 검토 화면 */
  advisorScreen: { src: "media/screens/advisor-screen.png?v=20261209b", hint: "교수 검토 웹 화면 · 3040×1800 (브라우저 틀의 화면 칸 1.69:1에 맞춤, 도구/capture-advisor-1520.mjs)" },
  advisorModal:  { src: "media/screens/advisor-modal.png?v=20261209b", fit: "contain", hint: "검토 응답 팝업 · 640×760" },

  /* 10 경계 없이 (어두운 실사, 스크롤 재생) */
  studioFilm: { src: "media/studio-film-2d-v005-4k-hq.mp4", small: "media/studio-film-2d-v005-1440p-hq.mp4", hint: "밤 건물 8K 사진(업스케일 외벽) 위 카메라 이동 · 방 5개가 차례로 켜졌다 꺼지고 마지막에 전체가 밝아짐 · 13.6초 · 스크롤 재생 · 3840×2160 25fps(작은 화면은 2560×1440)", scrub: true },

  /* 11 마진이 바꾼 연구 일상 */
  life1:    { src: "media/life-petri.mp4", hint: "일상 사진 · 세로 3:4 · 600×800" },
  lifeMain: { src: "media/life-main-v3-4k-hq.mp4", small: "media/life-main-v3-1440p-hq.mp4", hint: "가운데 사진→전체 화면 확대 영상 · 파란 밤 창에서 지구로(처음 받은 영상을 Topaz 4K 60fps로 올린 뒤 반복 프레임 67장 제거, 300프레임 50fps 6초) · 스크롤 재생 · 3840×2160", scrub: true },
  life3:    { src: "media/life-pixel.mp4", hint: "일상 사진 · 세로 3:4 · 600×800" },
  life4:    { src: "media/life-flower.mp4", hint: "일상 사진 · 세로 3:4 · 600×800" },
  /* 위젯 카드(lifeW1~3)는 index.html 안의 HTML 위젯으로 바꿨습니다. */

  /* ===== 내부 페이지 (service/, lab/, newsroom.html) =====
     경로는 사이트 뿌리(이 파일이 있는 폴더) 기준으로 적습니다. 예: "media/inner/meet-hero.jpg"
     기능 설명 화면(meet01~03, manuTab1~3, manuWide, adv1~4)은 HTML 목업이 채웁니다(도구/mocks/, README "UI 목업").
     사진 16장은 media/inner/에 있습니다(2026-12-07, Sunburst·Nano Banana 생성본을 웹용 jpg로 변환). 더 읽어보기 카드도 각자 사진을 씁니다. */
  /* 미팅 기록 (service/meeting.html) */
  meetHero:  { alt: "연구실에서 교수님과 학생이 지도 미팅을 하는 모습", src: "media/inner/meet-hero.jpg", hint: "첫 화면 큰 카드 · 실사 사진 · 연구실 지도 미팅(교수님과 학생, 탁자 위 휴대폰) · 2400×1200 이상, 가로 2:1" },
  meetMore1: { src: "media/inner/meet-more-1.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },
  meetMore2: { src: "media/inner/meet-more-2.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },

  /* 원고 버전 (service/manuscript.html) */
  manuHero:  { alt: "책상 위 여러 장의 원고 버전을 양손으로 펼쳐 비교하는 모습", src: "media/inner/manu-hero-v2.jpg", hint: "첫 화면 큰 카드 · 실사 사진 · 책상 위 인쇄 원고 여러 버전을 펼쳐 비교하는 장면 · 2000×1000, 가로 2:1" },
  manuMore1: { src: "media/inner/manu-more-1.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },
  manuMore2: { src: "media/inner/manu-more-2.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },

  /* 교수 검토 (lab/advisor.html, 어두운 화면) */
  advHero:   { alt: "저녁 연구실에서 모니터로 원고를 검토하는 교수님", src: "media/inner/adv-hero.jpg", hint: "첫 화면 큰 카드 · 실사 사진 · 저녁 교수 연구실, 모니터로 검토하는 장면(어두운 톤) · 2400×1200 이상, 가로 2:1" },
  advMore1:  { src: "media/inner/adv-more-1.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },
  advMore2:  { src: "media/inner/adv-more-2.jpg", hint: "더 읽어보기 카드 사진 · 3:2" },

  /* 소식 (newsroom.html) */
  newsTop:   { alt: "마진 업데이트 소식 대표 이미지", src: "media/inner/news-top.jpg", hint: "맨 위 대표 소식 이미지 · 2400×1260" },
  news1:     { src: "media/inner/news-1.jpg", hint: "소식 썸네일 · 1200×800" },
  news2:     { src: "media/inner/news-2.jpg", hint: "소식 썸네일 · 1200×800" },
  news3:     { src: "media/inner/news-3.jpg", hint: "소식 썸네일 · 1200×800" },
  news4:     { src: "media/inner/news-4.jpg", hint: "소식 썸네일 · 1200×800" },
  news5:     { src: "media/inner/news-5.jpg", hint: "소식 썸네일 · 1200×800" },
  news6:     { src: "media/inner/news-6.jpg", hint: "소식 썸네일 · 1200×800" }
};

/* 일본어 페이지는 일본어로 다시 찍은 앱 화면(media/screens/ja/, tools/capture-app-ja.mjs)을 씁니다. */
if (window.MARGIN_LANG === 'ja' && window.MARGIN_JA_SCREEN) {
  for (const v of Object.values(window.MARGIN_MEDIA)) {
    if (typeof v.src === 'string') v.src = window.MARGIN_JA_SCREEN(v.src);
  }
}

/* same: "다른 항목"이면 그 항목의 파일을 그대로 씁니다. */
for (const v of Object.values(window.MARGIN_MEDIA)) {
  const o = v.same && window.MARGIN_MEDIA[v.same];
  if (o) { v.src = o.src; if (o.poster) v.poster = o.poster; if (o.fit) v.fit = o.fit; }
}
